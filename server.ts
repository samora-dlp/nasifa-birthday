import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { imageSize } from 'image-size';
import multer from 'multer';
import { birthdayContent } from './src/data/birthdayContent.ts';
import type { BirthdayCMSContent } from './src/data/birthdayContent.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PRIVATE_UPLOADS_DIR = path.join(DATA_DIR, 'private-uploads');
const PRIVATE_AUDIO_DIR = path.join(DATA_DIR, 'heart-audio');
const CONTENT_FILE = path.join(DATA_DIR, 'cms-content.json');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const HEART_GALLERY_FILE = path.join(DATA_DIR, 'heart-gallery-store.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_AUDIO_DIR, { recursive: true });

const SESSION_SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function loadOrCreateSessionSecret(): string {
  const envSecret = normalizeEnvSecret(process.env.ADMIN_SESSION_SECRET);
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  try {
    if (fs.existsSync(SESSION_SECRET_FILE)) {
      const existing = fs.readFileSync(SESSION_SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) {
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SESSION_SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

function normalizeEnvSecret(raw: string | undefined): string | null {
  if (typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  if (!trimmed) return null;
  if (
    /^(MY_|YOUR_|CHANGE_ME|PLACEHOLDER|EXAMPLE|REPLACE_|NULL$|UNDEFINED$|ADMIN_PASSWORD$|HEART_GALLERY_PASSWORD$|PASSWORD$|SECRET$)/i.test(
      trimmed
    ) ||
    /^\$\{.*\}$/.test(trimmed) ||
    /^<.*>$/.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

const SESSION_SECRET = loadOrCreateSessionSecret();

const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes for Admin CMS
const DEFAULT_HEART_SESSION_MINUTES = 60;
const MIN_HEART_SESSION_MINUTES = 5;
const MAX_HEART_SESSION_MINUTES = 1440;
const DEFAULT_HEART_PASSWORD =
  normalizeEnvSecret(process.env.DEFAULT_HEART_GALLERY_PASSWORD) || '2303';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

interface StoredAuth {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredCMS {
  published: BirthdayCMSContent;
  draft: BirthdayCMSContent;
  updatedAt: string;
}

interface PrivateGalleryImageRecord {
  id: string;
  filename: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
  aspectLabel?: string;
}

interface HeartSongRecord {
  id: string;
  title: string;
  artist: string;
  audioFilename: string;
  artworkFilename: string | null;
  createdAt: string;
}

interface HeartPlaylistRecord {
  id: string;
  name: string;
  songIds: string[];
}

interface HeartGalleryPrivateStore {
  rahatBirthdayDate: string;
  nasifaBirthdayDate: string;
  passwordSalt: string | null;
  passwordHash: string | null;
  sessionTtlMinutes: number;
  publishedImages: PrivateGalleryImageRecord[];
  draftImages: PrivateGalleryImageRecord[];
  songs: HeartSongRecord[];
  playlists: HeartPlaylistRecord[];
  defaultPlaylistId: string;
  updatedAt: string;
}

interface LoginRateRecord {
  failures: number[];
  lockedUntil: number;
}

const loginAttempts = new Map<string, LoginRateRecord>();
const heartLoginAttempts = new Map<string, LoginRateRecord>();
const revokedTokens = new Set<string>();

function atomicWriteJson(filePath: string, payload: unknown): void {
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

function cloneDefaultContent(): BirthdayCMSContent {
  return JSON.parse(JSON.stringify(birthdayContent)) as BirthdayCMSContent;
}

function mergeWithDefaults(partial: Partial<BirthdayCMSContent> | undefined): BirthdayCMSContent {
  const base = cloneDefaultContent();
  if (!partial || typeof partial !== 'object') return base;

  return {
    global: { ...base.global, ...(partial.global || {}) },
    sectionVisibility: {
      ...base.sectionVisibility,
      ...(partial.sectionVisibility || {}),
    },
    recipient: { ...base.recipient, ...(partial.recipient || {}) },
    sender: { ...base.sender, ...(partial.sender || {}) },
    music: { ...base.music, ...(partial.music || {}) },
    welcome: { ...base.welcome, ...(partial.welcome || {}) },
    hero: {
      ...base.hero,
      ...(partial.hero || {}),
      wishCard: {
        ...base.hero.wishCard,
        ...((partial.hero && partial.hero.wishCard) || {}),
      },
    },
    story: {
      ...base.story,
      ...(partial.story || {}),
      chapters: Array.isArray(partial.story?.chapters)
        ? partial.story.chapters
        : base.story.chapters,
    },
    memories: {
      ...base.memories,
      ...(partial.memories || {}),
      items: Array.isArray(partial.memories?.items)
        ? partial.memories.items
        : base.memories.items,
    },
    gallery: {
      ...base.gallery,
      ...(partial.gallery || {}),
      images: Array.isArray(partial.gallery?.images)
        ? partial.gallery.images
        : base.gallery.images,
    },
    myHeartGallery: {
      ...base.myHeartGallery,
      ...(partial.myHeartGallery || {}),
    },
    letter: {
      ...base.letter,
      ...(partial.letter || {}),
      paragraphs: Array.isArray(partial.letter?.paragraphs)
        ? partial.letter.paragraphs
        : base.letter.paragraphs,
    },
    celebration: { ...base.celebration, ...(partial.celebration || {}) },
    finalSurprise: {
      ...base.finalSurprise,
      ...(partial.finalSurprise || {}),
      messageLines: Array.isArray(partial.finalSurprise?.messageLines)
        ? partial.finalSurprise.messageLines
        : base.finalSurprise.messageLines,
    },
  };
}

function readCMSStore(): StoredCMS {
  if (!fs.existsSync(CONTENT_FILE)) {
    const initial: StoredCMS = {
      published: cloneDefaultContent(),
      draft: cloneDefaultContent(),
      updatedAt: new Date().toISOString(),
    };
    atomicWriteJson(CONTENT_FILE, initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(CONTENT_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredCMS>;
    return {
      published: mergeWithDefaults(parsed.published),
      draft: mergeWithDefaults(parsed.draft ?? parsed.published),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    const fallback: StoredCMS = {
      published: cloneDefaultContent(),
      draft: cloneDefaultContent(),
      updatedAt: new Date().toISOString(),
    };
    atomicWriteJson(CONTENT_FILE, fallback);
    return fallback;
  }
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatAspectLabel(width: number, height: number): string {
  if (!width || !height) return 'Auto';
  const ratio = width / height;
  const knownRatios: Array<[number, string]> = [
    [1, '1:1'],
    [4 / 3, '4:3'],
    [3 / 4, '3:4'],
    [16 / 9, '16:9'],
    [9 / 16, '9:16'],
    [3 / 2, '3:2'],
    [2 / 3, '2:3'],
    [5 / 4, '5:4'],
    [4 / 5, '4:5'],
    [21 / 9, '21:9'],
  ];
  for (const [target, label] of knownRatios) {
    if (Math.abs(ratio - target) <= 0.025) {
      return label;
    }
  }
  const divisor = gcd(width, height);
  const w = Math.round(width / divisor);
  const h = Math.round(height / divisor);
  if (w <= 30 && h <= 30) {
    return `${w}:${h}`;
  }
  return `${Number(ratio.toFixed(2))}:1`;
}

function extractImageMetadata(filePath: string): {
  width?: number;
  height?: number;
  aspectRatio?: number;
  aspectLabel?: string;
} {
  try {
    if (!fs.existsSync(filePath)) return {};
    const buf = fs.readFileSync(filePath);
    const info = imageSize(buf);
    if (!info.width || !info.height) return {};
    const swap = typeof info.orientation === 'number' && info.orientation >= 5 && info.orientation <= 8;
    const width = swap ? info.height : info.width;
    const height = swap ? info.width : info.height;
    const aspectRatio = Number((width / height).toFixed(4));
    const aspectLabel = formatAspectLabel(width, height);
    return { width, height, aspectRatio, aspectLabel };
  } catch {
    return {};
  }
}

function clampSessionMinutes(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return DEFAULT_HEART_SESSION_MINUTES;
  return Math.max(MIN_HEART_SESSION_MINUTES, Math.min(MAX_HEART_SESSION_MINUTES, Math.round(num)));
}

function enrichImageRecord(rec: PrivateGalleryImageRecord): PrivateGalleryImageRecord {
  if (rec.width && rec.height && rec.aspectRatio && rec.aspectLabel) {
    return rec;
  }
  const resolved = path.resolve(PRIVATE_UPLOADS_DIR, rec.filename);
  if (!resolved.startsWith(PRIVATE_UPLOADS_DIR + path.sep)) return rec;
  const meta = extractImageMetadata(resolved);
  return {
    ...rec,
    width: meta.width ?? rec.width,
    height: meta.height ?? rec.height,
    aspectRatio: meta.aspectRatio ?? rec.aspectRatio,
    aspectLabel: meta.aspectLabel ?? rec.aspectLabel,
  };
}

function formatImageResponse(img: PrivateGalleryImageRecord) {
  const enriched = enrichImageRecord(img);
  return {
    id: enriched.id,
    filename: enriched.filename,
    mediaUrl: `/api/heart-gallery/media/${enriched.filename}`,
    width: enriched.width ?? null,
    height: enriched.height ?? null,
    aspectRatio: enriched.aspectRatio ?? null,
    aspectLabel: enriched.aspectLabel ?? null,
  };
}

function formatSongResponse(song: HeartSongRecord) {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    audioFilename: song.audioFilename,
    audioUrl: `/api/heart-gallery/audio/${song.audioFilename}`,
    artworkFilename: song.artworkFilename,
    artworkUrl: song.artworkFilename ? `/api/heart-gallery/media/${song.artworkFilename}` : null,
    createdAt: song.createdAt,
  };
}

function readHeartStore(): HeartGalleryPrivateStore {
  const defaultPlaylists: HeartPlaylistRecord[] = [
    { id: 'playlist-default', name: 'Our Heartbeat', songIds: [] },
  ];

  if (!fs.existsSync(HEART_GALLERY_FILE)) {
    const { salt, hash } = hashPassword(DEFAULT_HEART_PASSWORD);
    const initial: HeartGalleryPrivateStore = {
      rahatBirthdayDate: '',
      nasifaBirthdayDate: '',
      passwordSalt: salt,
      passwordHash: hash,
      sessionTtlMinutes: DEFAULT_HEART_SESSION_MINUTES,
      publishedImages: [],
      draftImages: [],
      songs: [],
      playlists: defaultPlaylists,
      defaultPlaylistId: 'playlist-default',
      updatedAt: new Date().toISOString(),
    };
    atomicWriteJson(HEART_GALLERY_FILE, initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(HEART_GALLERY_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<HeartGalleryPrivateStore>;
    let needsSave = false;

    let passwordSalt = typeof parsed.passwordSalt === 'string' ? parsed.passwordSalt : null;
    let passwordHash = typeof parsed.passwordHash === 'string' ? parsed.passwordHash : null;

    // Server-side initialization of default private gallery password (2303) if unset
    if (!passwordSalt || !passwordHash) {
      const generated = hashPassword(DEFAULT_HEART_PASSWORD);
      passwordSalt = generated.salt;
      passwordHash = generated.hash;
      needsSave = true;
    }

    const playlists =
      Array.isArray(parsed.playlists) && parsed.playlists.length > 0
        ? parsed.playlists
        : defaultPlaylists;
    const defaultPlaylistId =
      typeof parsed.defaultPlaylistId === 'string' &&
      playlists.some((p) => p.id === parsed.defaultPlaylistId)
        ? parsed.defaultPlaylistId
        : playlists[0].id;

    const store: HeartGalleryPrivateStore = {
      rahatBirthdayDate:
        typeof parsed.rahatBirthdayDate === 'string' ? parsed.rahatBirthdayDate : '',
      nasifaBirthdayDate:
        typeof parsed.nasifaBirthdayDate === 'string' ? parsed.nasifaBirthdayDate : '',
      passwordSalt,
      passwordHash,
      sessionTtlMinutes: clampSessionMinutes(parsed.sessionTtlMinutes),
      publishedImages: Array.isArray(parsed.publishedImages)
        ? parsed.publishedImages.map(enrichImageRecord)
        : [],
      draftImages: Array.isArray(parsed.draftImages)
        ? parsed.draftImages.map(enrichImageRecord)
        : [],
      songs: Array.isArray(parsed.songs) ? parsed.songs : [],
      playlists,
      defaultPlaylistId,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };

    if (needsSave) {
      atomicWriteJson(HEART_GALLERY_FILE, store);
    }
    return store;
  } catch {
    const { salt, hash } = hashPassword(DEFAULT_HEART_PASSWORD);
    const fallback: HeartGalleryPrivateStore = {
      rahatBirthdayDate: '',
      nasifaBirthdayDate: '',
      passwordSalt: salt,
      passwordHash: hash,
      sessionTtlMinutes: DEFAULT_HEART_SESSION_MINUTES,
      publishedImages: [],
      draftImages: [],
      songs: [],
      playlists: defaultPlaylists,
      defaultPlaylistId: 'playlist-default',
      updatedAt: new Date().toISOString(),
    };
    atomicWriteJson(HEART_GALLERY_FILE, fallback);
    return fallback;
  }
}

function readAuthStore(): StoredAuth | null {
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getEnvAdminPassword(): string | null {
  return normalizeEnvSecret(process.env.ADMIN_PASSWORD);
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordAgainstHash(password: string, salt: string, storedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifyEnvPassword(input: string, envPass: string): boolean {
  const h1 = crypto.createHash('sha256').update(input).digest();
  const h2 = crypto.createHash('sha256').update(envPass).digest();
  return crypto.timingSafeEqual(h1, h2);
}

interface SessionPayload {
  role: 'admin' | 'heart_gallery';
  jti: string;
  iat: number;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(
  token: string,
  allowedRoles: Array<'admin' | 'heart_gallery'>
): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (
      !allowedRoles.includes(parsed.role) ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now() ||
      revokedTokens.has(parsed.jti)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  authSession?: SessionPayload;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

function extractHeartToken(req: Request): string | null {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;
  const cookies = parseCookies(req.headers.cookie);
  return cookies.heart_session || null;
}

function isRequestHttps(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return false;
}

function setHeartSessionCookie(req: Request, res: Response, token: string, ttlMs: number): void {
  const maxAgeSec = Math.max(60, Math.floor(ttlMs / 1000));
  const encoded = encodeURIComponent(token);
  const https = isRequestHttps(req);
  const attrs = https
    ? `Path=/api/heart-gallery; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`
    : `Path=/api/heart-gallery; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax`;
  res.setHeader('Set-Cookie', `heart_session=${encoded}; ${attrs}`);
}

function clearHeartSessionCookie(req: Request, res: Response): void {
  const https = isRequestHttps(req);
  const attrs = https
    ? 'Path=/api/heart-gallery; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=None; Partitioned'
    : 'Path=/api/heart-gallery; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax';
  res.setHeader('Set-Cookie', `heart_session=; ${attrs}`);
}

function verifyMutationOriginOrHeader(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest' || extractBearerToken(req)) {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = verifyToken(token, ['admin']);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.authSession = session;
  next();
}

function requireHeartOrAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractHeartToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authorization required to access My Heart Gallery.' });
    return;
  }
  const session = verifyToken(token, ['heart_gallery', 'admin']);
  if (!session) {
    res.status(401).json({ error: 'Private gallery session expired. Please unlock again.' });
    return;
  }
  req.authSession = session;
  next();
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

const IMAGE_MIME_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const AUDIO_MIME_MAP: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
};

const uploadPublic = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const extFromMime = IMAGE_MIME_MAP[file.mimetype] || AUDIO_MIME_MAP[file.mimetype];
      const extFromName = path.extname(file.originalname).toLowerCase();
      const allowedExts = new Set([
        '.jpg',
        '.jpeg',
        '.png',
        '.webp',
        '.gif',
        '.mp3',
        '.wav',
        '.ogg',
        '.m4a',
      ]);
      const safeExt = extFromMime || (allowedExts.has(extFromName) ? extFromName : '');
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isAllowedImage =
      Boolean(IMAGE_MIME_MAP[file.mimetype]) ||
      ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext);
    const isAllowedAudio =
      Boolean(AUDIO_MIME_MAP[file.mimetype]) || ['.mp3', '.wav', '.ogg', '.m4a'].includes(ext);
    if (isAllowedImage || isAllowedAudio) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type.'));
    }
  },
});

const uploadPrivateImages = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRIVATE_UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const extFromMime = IMAGE_MIME_MAP[file.mimetype];
      const extFromName = path.extname(file.originalname).toLowerCase();
      const allowedExts = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
      const safeExt = extFromMime || (allowedExts.has(extFromName) ? extFromName : '.jpg');
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isAllowedImage =
      Boolean(IMAGE_MIME_MAP[file.mimetype]) ||
      ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext);
    if (isAllowedImage) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WebP, GIF) are allowed in My Heart Gallery.'));
    }
  },
});

const uploadPrivateAudio = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRIVATE_AUDIO_DIR),
    filename: (_req, file, cb) => {
      const extFromMime = AUDIO_MIME_MAP[file.mimetype];
      const extFromName = path.extname(file.originalname).toLowerCase();
      const allowedExts = new Set(['.mp3', '.wav', '.ogg', '.m4a']);
      const safeExt = extFromMime || (allowedExts.has(extFromName) ? extFromName : '.mp3');
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isAllowedAudio =
      Boolean(AUDIO_MIME_MAP[file.mimetype]) || ['.mp3', '.wav', '.ogg', '.m4a'].includes(ext);
    if (isAllowedAudio) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files (MP3, WAV, OGG, M4A) are allowed.'));
    }
  },
});

function sanitizeImageRecords(input: unknown): PrivateGalleryImageRecord[] {
  if (!Array.isArray(input)) return [];
  const result: PrivateGalleryImageRecord[] = [];
  for (const item of input) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as PrivateGalleryImageRecord).id === 'string' &&
      typeof (item as PrivateGalleryImageRecord).filename === 'string' &&
      /^[a-zA-Z0-9._-]+$/.test((item as PrivateGalleryImageRecord).filename)
    ) {
      const rec = item as PrivateGalleryImageRecord;
      result.push(
        enrichImageRecord({
          id: rec.id,
          filename: rec.filename,
          width: typeof rec.width === 'number' && rec.width > 0 ? rec.width : undefined,
          height: typeof rec.height === 'number' && rec.height > 0 ? rec.height : undefined,
          aspectRatio:
            typeof rec.aspectRatio === 'number' && rec.aspectRatio > 0
              ? rec.aspectRatio
              : undefined,
          aspectLabel: typeof rec.aspectLabel === 'string' ? rec.aspectLabel : undefined,
        })
      );
    }
  }
  return result;
}

function sanitizeSongs(input: unknown): HeartSongRecord[] {
  if (!Array.isArray(input)) return [];
  const result: HeartSongRecord[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<HeartSongRecord>;
    if (
      typeof raw.id !== 'string' ||
      typeof raw.audioFilename !== 'string' ||
      !/^[a-zA-Z0-9._-]+$/.test(raw.audioFilename)
    ) {
      continue;
    }
    const artworkFilename =
      typeof raw.artworkFilename === 'string' && /^[a-zA-Z0-9._-]+$/.test(raw.artworkFilename)
        ? raw.artworkFilename
        : null;
    result.push({
      id: raw.id,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled Track',
      artist: typeof raw.artist === 'string' ? raw.artist.trim() : '',
      audioFilename: raw.audioFilename,
      artworkFilename,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    });
  }
  return result;
}

function sanitizePlaylists(input: unknown, validSongIds: Set<string>): HeartPlaylistRecord[] {
  if (!Array.isArray(input) || input.length === 0) {
    return [{ id: 'playlist-default', name: 'Our Heartbeat', songIds: [] }];
  }
  const result: HeartPlaylistRecord[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<HeartPlaylistRecord>;
    if (typeof raw.id !== 'string' || !raw.id.trim()) continue;
    const songIds = Array.isArray(raw.songIds)
      ? raw.songIds.filter((sid): sid is string => typeof sid === 'string' && validSongIds.has(sid))
      : [];
    result.push({
      id: raw.id.trim(),
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Playlist',
      songIds,
    });
  }
  return result.length > 0
    ? result
    : [{ id: 'playlist-default', name: 'Our Heartbeat', songIds: [] }];
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Public uploaded media route with strict path confinement
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = req.params.filename;
    if (!rawName || typeof rawName !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(resolved);
  });

  // Public content endpoint (never leaks private images, birthday dates, or passwords)
  app.get('/api/content', (_req: Request, res: Response) => {
    const store = readCMSStore();
    res.json({
      content: store.published,
      updatedAt: store.updatedAt,
    });
  });

  // =========================================================================
  // MY HEART GALLERY — PUBLIC PASSWORD VALIDATION, SESSIONS & PRIVATE MEDIA
  // =========================================================================

  app.get('/api/heart-gallery/session', (req: Request, res: Response) => {
    const cms = readCMSStore();
    if (!cms.published.sectionVisibility.myHeartGallery) {
      res.json({ unlocked: false });
      return;
    }
    const token = extractHeartToken(req);
    const session = token ? verifyToken(token, ['heart_gallery', 'admin']) : null;
    if (!session) {
      if (req.headers.cookie?.includes('heart_session=')) {
        clearHeartSessionCookie(req, res);
      }
      res.json({ unlocked: false });
      return;
    }

    const heartStore = readHeartStore();
    res.json({
      unlocked: true,
      token,
      expiresAt: session.exp,
      sessionTtlMinutes: heartStore.sessionTtlMinutes,
      images: heartStore.publishedImages.map(formatImageResponse),
      songs: heartStore.songs.map(formatSongResponse),
      playlists: heartStore.playlists,
      defaultPlaylistId: heartStore.defaultPlaylistId,
    });
  });

  app.post('/api/heart-gallery/unlock', (req: Request, res: Response) => {
    const cms = readCMSStore();
    if (!cms.published.sectionVisibility.myHeartGallery) {
      res.status(404).json({ error: 'Gallery is not currently active.' });
      return;
    }

    const heartStore = readHeartStore();

    if (!heartStore.passwordSalt || !heartStore.passwordHash) {
      res.status(403).json({
        error: 'Our private gallery password has not been configured yet.',
      });
      return;
    }

    const clientKey = getClientKey(req);
    const now = Date.now();
    const existingRecord = heartLoginAttempts.get(clientKey);
    if (existingRecord && existingRecord.lockedUntil > 0 && existingRecord.lockedUntil <= now) {
      heartLoginAttempts.delete(clientKey);
    }
    const record = heartLoginAttempts.get(clientKey) || { failures: [], lockedUntil: 0 };

    if (record.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      res.status(429).json({
        error: `Too many tries, Pakhi. Please wait ${Math.ceil(retryAfterSeconds / 60)} minute(s) before trying again.`,
        retryAfterSeconds,
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const valid = verifyPasswordAgainstHash(
      password,
      heartStore.passwordSalt,
      heartStore.passwordHash
    );

    if (!valid) {
      const recentFailures = record.failures.filter((ts) => now - ts < ATTEMPT_WINDOW_MS);
      recentFailures.push(now);
      const nextLockedUntil =
        recentFailures.length >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;

      heartLoginAttempts.set(clientKey, {
        failures: recentFailures,
        lockedUntil: nextLockedUntil,
      });

      if (nextLockedUntil > now) {
        const retryAfterSeconds = Math.ceil(LOCKOUT_DURATION_MS / 1000);
        res.status(429).json({
          error: 'Too many incorrect attempts. Please pause for 10 minutes before trying again.',
          retryAfterSeconds,
        });
        return;
      }

      res.status(401).json({
        error: "Oops! That's not our special password. Try again, Pakhi ❤️",
      });
      return;
    }

    heartLoginAttempts.delete(clientKey);
    const ttlMs = clampSessionMinutes(heartStore.sessionTtlMinutes) * 60 * 1000;
    const exp = now + ttlMs;
    const token = signToken({
      role: 'heart_gallery',
      jti: crypto.randomUUID(),
      iat: now,
      exp,
    });

    setHeartSessionCookie(req, res, token, ttlMs);

    res.json({
      token,
      expiresAt: exp,
      sessionTtlMinutes: heartStore.sessionTtlMinutes,
      images: heartStore.publishedImages.map(formatImageResponse),
      songs: heartStore.songs.map(formatSongResponse),
      playlists: heartStore.playlists,
      defaultPlaylistId: heartStore.defaultPlaylistId,
    });
  });

  app.post('/api/heart-gallery/logout', (req: Request, res: Response) => {
    if (!verifyMutationOriginOrHeader(req)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const token = extractHeartToken(req);
    if (token) {
      const session = verifyToken(token, ['heart_gallery', 'admin']);
      if (session) {
        revokedTokens.add(session.jti);
      }
    }
    clearHeartSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/heart-gallery/photos', requireHeartOrAdminAuth, (_req: AuthedRequest, res: Response) => {
    const heartStore = readHeartStore();
    res.json({
      images: heartStore.publishedImages.map(formatImageResponse),
      songs: heartStore.songs.map(formatSongResponse),
      playlists: heartStore.playlists,
      defaultPlaylistId: heartStore.defaultPlaylistId,
    });
  });

  app.get(
    '/api/heart-gallery/media/:filename',
    requireHeartOrAdminAuth,
    (req: AuthedRequest, res: Response) => {
      const rawName = req.params.filename;
      if (!rawName || typeof rawName !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }

      const resolved = path.resolve(PRIVATE_UPLOADS_DIR, rawName);
      if (!resolved.startsWith(PRIVATE_UPLOADS_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      if (!fs.existsSync(resolved)) {
        res.status(404).json({ error: 'File not found' });
        return;
      }

      res.setHeader('Cache-Control', 'private, no-store');
      res.sendFile(resolved);
    }
  );

  app.get(
    '/api/heart-gallery/audio/:filename',
    requireHeartOrAdminAuth,
    (req: AuthedRequest, res: Response) => {
      const rawName = req.params.filename;
      if (!rawName || typeof rawName !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }

      const resolved = path.resolve(PRIVATE_AUDIO_DIR, rawName);
      if (!resolved.startsWith(PRIVATE_AUDIO_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      if (!fs.existsSync(resolved)) {
        res.status(404).json({ error: 'Audio file not found' });
        return;
      }

      res.setHeader('Cache-Control', 'private, no-store');
      res.sendFile(resolved);
    }
  );

  // =========================================================================
  // HIDDEN ADMIN AUTHENTICATION & CMS ROUTES
  // =========================================================================

  app.get('/api/admin/auth/status', (req: Request, res: Response) => {
    const envPass = getEnvAdminPassword();
    const storedAuth = readAuthStore();
    const configured = Boolean(envPass) || Boolean(storedAuth);

    const token = extractBearerToken(req);
    const session = token ? verifyToken(token, ['admin']) : null;

    res.json({
      configured,
      envControlled: Boolean(envPass),
      authenticated: Boolean(session),
      expiresAt: session ? session.exp : null,
    });
  });

  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    const envPass = getEnvAdminPassword();
    const existingAuth = readAuthStore();
    if (envPass || existingAuth) {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    atomicWriteJson(AUTH_FILE, {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    } satisfies StoredAuth);

    const now = Date.now();
    const exp = now + SESSION_TTL_MS;
    const token = signToken({
      role: 'admin',
      jti: crypto.randomUUID(),
      iat: now,
      exp,
    });

    res.status(201).json({ token, expiresAt: exp });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const envPass = getEnvAdminPassword();
    const storedAuth = readAuthStore();

    if (!envPass && !storedAuth) {
      res.status(400).json({ error: 'Admin password has not been set up yet.' });
      return;
    }

    const clientKey = getClientKey(req);
    const now = Date.now();
    const existingRecord = loginAttempts.get(clientKey);
    if (existingRecord && existingRecord.lockedUntil > 0 && existingRecord.lockedUntil <= now) {
      loginAttempts.delete(clientKey);
    }
    const record = loginAttempts.get(clientKey) || { failures: [], lockedUntil: 0 };

    if (record.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
      res.status(429).json({
        error: `Too many failed login attempts. Please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
        retryAfterSeconds,
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    let valid = false;

    if (envPass) {
      valid = verifyEnvPassword(password, envPass);
    } else if (storedAuth) {
      valid = verifyPasswordAgainstHash(password, storedAuth.salt, storedAuth.hash);
    }

    if (!valid) {
      const recentFailures = record.failures.filter((ts) => now - ts < ATTEMPT_WINDOW_MS);
      recentFailures.push(now);
      const nextLockedUntil = recentFailures.length >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;

      loginAttempts.set(clientKey, {
        failures: recentFailures,
        lockedUntil: nextLockedUntil,
      });

      if (nextLockedUntil > now) {
        const retryAfterSeconds = Math.ceil(LOCKOUT_DURATION_MS / 1000);
        res.status(429).json({
          error: 'Too many incorrect attempts. Login temporarily locked for 10 minutes.',
          retryAfterSeconds,
        });
        return;
      }

      const remaining = MAX_LOGIN_ATTEMPTS - recentFailures.length;
      res.status(401).json({
        error: `Incorrect password. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      });
      return;
    }

    loginAttempts.delete(clientKey);
    const exp = now + SESSION_TTL_MS;
    const token = signToken({
      role: 'admin',
      jti: crypto.randomUUID(),
      iat: now,
      exp,
    });

    res.json({
      token,
      expiresAt: exp,
      envControlled: Boolean(envPass),
    });
  });

  app.post('/api/admin/logout', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    if (req.authSession) {
      revokedTokens.add(req.authSession.jti);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const envPass = getEnvAdminPassword();
    if (envPass) {
      res.status(400).json({
        error:
          'Password is currently managed via the ADMIN_PASSWORD environment secret. Update ADMIN_PASSWORD in your environment settings to change it.',
      });
      return;
    }

    const storedAuth = readAuthStore();
    if (!storedAuth) {
      res.status(400).json({ error: 'No stored admin password found.' });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verifyPasswordAgainstHash(currentPassword, storedAuth.salt, storedAuth.hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    atomicWriteJson(AUTH_FILE, {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    } satisfies StoredAuth);

    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.get('/api/admin/content', requireAdminAuth, (_req: AuthedRequest, res: Response) => {
    const store = readCMSStore();
    res.json(store);
  });

  app.put('/api/admin/content', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const current = readCMSStore();
    const incomingDraft = req.body?.draft as Partial<BirthdayCMSContent> | undefined;
    const shouldPublish = Boolean(req.body?.publish);

    if (!incomingDraft || typeof incomingDraft !== 'object') {
      res.status(400).json({ error: 'Invalid content payload.' });
      return;
    }

    const mergedDraft = mergeWithDefaults(incomingDraft);
    const nextStore: StoredCMS = {
      published: shouldPublish ? mergedDraft : current.published,
      draft: mergedDraft,
      updatedAt: new Date().toISOString(),
    };

    atomicWriteJson(CONTENT_FILE, nextStore);
    res.json(nextStore);
  });

  // Public media upload for Hero / Story / Memories / Public Gallery / Music
  app.post('/api/admin/upload', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    uploadPublic.array('files')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'File upload failed';
        res.status(400).json({ error: message });
        return;
      }

      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({ error: 'No files provided.' });
        return;
      }

      const uploaded = files.map((file) => ({
        url: `/uploads/${file.filename}`,
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      }));

      res.status(201).json({ files: uploaded });
    });
  });

  app.delete('/api/admin/upload/:filename', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const rawName = req.params.filename;
    if (!rawName || typeof rawName !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }

    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }

    res.json({ ok: true });
  });

  // =========================================================================
  // MY HEART GALLERY — ADMIN PRIVATE STORAGE, MUSIC & PASSWORD MANAGEMENT
  // =========================================================================

  app.get('/api/admin/heart-gallery', requireAdminAuth, (_req: AuthedRequest, res: Response) => {
    const heartStore = readHeartStore();
    res.json({
      configured: Boolean(heartStore.passwordHash),
      envControlled: false,
      sessionTtlMinutes: heartStore.sessionTtlMinutes,
      rahatBirthdayDate: heartStore.rahatBirthdayDate,
      nasifaBirthdayDate: heartStore.nasifaBirthdayDate,
      publishedImages: heartStore.publishedImages.map(formatImageResponse),
      draftImages: heartStore.draftImages.map(formatImageResponse),
      songs: heartStore.songs.map(formatSongResponse),
      playlists: heartStore.playlists,
      defaultPlaylistId: heartStore.defaultPlaylistId,
      updatedAt: heartStore.updatedAt,
    });
  });

  app.post('/api/admin/heart-gallery/password', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const current = readHeartStore();

    const hasSessionUpdate = req.body?.sessionTtlMinutes !== undefined;
    const nextSessionMinutes = hasSessionUpdate
      ? clampSessionMinutes(req.body.sessionTtlMinutes)
      : current.sessionTtlMinutes;

    const rahatBirthdayDate =
      typeof req.body?.rahatBirthdayDate === 'string' ? req.body.rahatBirthdayDate.trim() : '';
    const nasifaBirthdayDate =
      typeof req.body?.nasifaBirthdayDate === 'string' ? req.body.nasifaBirthdayDate.trim() : '';
    const customPassword =
      typeof req.body?.customPassword === 'string' ? req.body.customPassword.trim() : '';

    const combinedFromDates =
      rahatBirthdayDate && nasifaBirthdayDate ? `${rahatBirthdayDate}${nasifaBirthdayDate}` : '';
    const finalPassword = customPassword || combinedFromDates;

    if (!finalPassword && !hasSessionUpdate) {
      res.status(400).json({
        error: 'Enter a new password or birthday dates to update.',
      });
      return;
    }

    let passwordSalt = current.passwordSalt;
    let passwordHash = current.passwordHash;
    if (finalPassword) {
      const hashed = hashPassword(finalPassword);
      passwordSalt = hashed.salt;
      passwordHash = hashed.hash;
    }

    const nextStore: HeartGalleryPrivateStore = {
      ...current,
      rahatBirthdayDate: finalPassword ? rahatBirthdayDate : current.rahatBirthdayDate,
      nasifaBirthdayDate: finalPassword ? nasifaBirthdayDate : current.nasifaBirthdayDate,
      passwordSalt,
      passwordHash,
      sessionTtlMinutes: nextSessionMinutes,
      updatedAt: new Date().toISOString(),
    };

    atomicWriteJson(HEART_GALLERY_FILE, nextStore);
    res.json({
      ok: true,
      configured: true,
      sessionTtlMinutes: nextStore.sessionTtlMinutes,
      rahatBirthdayDate: nextStore.rahatBirthdayDate,
      nasifaBirthdayDate: nextStore.nasifaBirthdayDate,
    });
  });

  app.post('/api/admin/heart-gallery/upload', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    uploadPrivateImages.array('files')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Private upload failed';
        res.status(400).json({ error: message });
        return;
      }

      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({ error: 'No image files provided.' });
        return;
      }

      const uploaded = files.map((file) => {
        const meta = extractImageMetadata(file.path);
        return {
          id: `heart-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
          filename: file.filename,
          mediaUrl: `/api/heart-gallery/media/${file.filename}`,
          width: meta.width ?? null,
          height: meta.height ?? null,
          aspectRatio: meta.aspectRatio ?? null,
          aspectLabel: meta.aspectLabel ?? null,
        };
      });

      res.status(201).json({ files: uploaded });
    });
  });

  app.post(
    '/api/admin/heart-gallery/artwork/upload',
    requireAdminAuth,
    (req: AuthedRequest, res: Response) => {
      uploadPrivateImages.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'Artwork upload failed';
          res.status(400).json({ error: message });
          return;
        }
        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'No artwork image provided.' });
          return;
        }
        res.status(201).json({
          artworkFilename: file.filename,
          artworkUrl: `/api/heart-gallery/media/${file.filename}`,
        });
      });
    }
  );

  app.post(
    '/api/admin/heart-gallery/audio/upload',
    requireAdminAuth,
    (req: AuthedRequest, res: Response) => {
      uploadPrivateAudio.array('files', 25)(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'Audio upload failed';
          res.status(400).json({ error: message });
          return;
        }

        const files = (req.files as Express.Multer.File[]) || [];
        if (files.length === 0) {
          res.status(400).json({ error: 'No audio files provided.' });
          return;
        }

        const uploaded = files.map((file) => {
          const cleanTitle = path
            .basename(file.originalname, path.extname(file.originalname))
            .replace(/[_-]+/g, ' ')
            .trim();
          return {
            id: `song-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
            title: cleanTitle || 'Untitled Track',
            artist: '',
            audioFilename: file.filename,
            audioUrl: `/api/heart-gallery/audio/${file.filename}`,
            artworkFilename: null,
            artworkUrl: null,
            createdAt: new Date().toISOString(),
          };
        });

        res.status(201).json({ files: uploaded });
      });
    }
  );

  app.put('/api/admin/heart-gallery/images', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const current = readHeartStore();
    const draftImages = sanitizeImageRecords(req.body?.draftImages);
    const shouldPublish = Boolean(req.body?.publish);

    const nextStore: HeartGalleryPrivateStore = {
      ...current,
      draftImages,
      publishedImages: shouldPublish ? draftImages : current.publishedImages,
      updatedAt: new Date().toISOString(),
    };

    atomicWriteJson(HEART_GALLERY_FILE, nextStore);
    res.json({
      publishedImages: nextStore.publishedImages.map(formatImageResponse),
      draftImages: nextStore.draftImages.map(formatImageResponse),
      updatedAt: nextStore.updatedAt,
    });
  });

  app.put('/api/admin/heart-gallery/music', requireAdminAuth, (req: AuthedRequest, res: Response) => {
    const current = readHeartStore();
    const songs = sanitizeSongs(req.body?.songs);
    const validSongIds = new Set(songs.map((s) => s.id));
    const playlists = sanitizePlaylists(req.body?.playlists, validSongIds);
    const requestedDefault =
      typeof req.body?.defaultPlaylistId === 'string' ? req.body.defaultPlaylistId.trim() : '';
    const defaultPlaylistId = playlists.some((p) => p.id === requestedDefault)
      ? requestedDefault
      : playlists[0].id;

    const nextStore: HeartGalleryPrivateStore = {
      ...current,
      songs,
      playlists,
      defaultPlaylistId,
      updatedAt: new Date().toISOString(),
    };

    atomicWriteJson(HEART_GALLERY_FILE, nextStore);
    res.json({
      songs: nextStore.songs.map(formatSongResponse),
      playlists: nextStore.playlists,
      defaultPlaylistId: nextStore.defaultPlaylistId,
      updatedAt: nextStore.updatedAt,
    });
  });

  app.delete(
    '/api/admin/heart-gallery/media/:filename',
    requireAdminAuth,
    (req: AuthedRequest, res: Response) => {
      const rawName = req.params.filename;
      if (!rawName || typeof rawName !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }

      const resolved = path.resolve(PRIVATE_UPLOADS_DIR, rawName);
      if (!resolved.startsWith(PRIVATE_UPLOADS_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      if (fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }

      res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/heart-gallery/audio/:filename',
    requireAdminAuth,
    (req: AuthedRequest, res: Response) => {
      const rawName = req.params.filename;
      if (!rawName || typeof rawName !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(rawName)) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }

      const resolved = path.resolve(PRIVATE_AUDIO_DIR, rawName);
      if (!resolved.startsWith(PRIVATE_AUDIO_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      if (fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }

      res.json({ ok: true });
    }
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
