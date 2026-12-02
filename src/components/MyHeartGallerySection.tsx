import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  LayoutGrid,
  Lock,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BirthdayCMSContent } from '../data/birthdayContent';
import type {
  HeartPlaylistItem,
  HeartSongItem,
  PrivatePhotoItem,
} from '../types/heartGallery';
import { HeartMusicPlayer } from './HeartMusicPlayer';
import { SecurePrivateImage } from './SecurePrivateImage';

interface MyHeartGallerySectionProps {
  content: BirthdayCMSContent;
  isPreview?: boolean;
  previewToken?: string;
  previewPhotos?: PrivatePhotoItem[];
  previewSongs?: HeartSongItem[];
  previewPlaylists?: HeartPlaylistItem[];
  previewDefaultPlaylistId?: string;
  onUserMusicPlay?: () => void;
}

const UNLOCK_PETALS = [
  { id: 1, x: -95, y: -60, color: '#D9B8B0' },
  { id: 2, x: -45, y: -95, color: '#C6A46A' },
  { id: 3, x: 0, y: -110, color: '#D9B8B0' },
  { id: 4, x: 50, y: -92, color: '#C6A46A' },
  { id: 5, x: 96, y: -58, color: '#D9B8B0' },
];

const HEART_SESSION_STORAGE_KEY = 'nasifa_heart_session_token';

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    const text = await res.text();
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const MyHeartGallerySection: React.FC<MyHeartGallerySectionProps> = ({
  content,
  isPreview = false,
  previewToken,
  previewPhotos,
  previewSongs,
  previewPlaylists,
  previewDefaultPlaylistId,
  onUserMusicPlay,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(!isPreview);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  const [heartToken, setHeartToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [photos, setPhotos] = useState<PrivatePhotoItem[]>(previewPhotos || []);
  const [songs, setSongs] = useState<HeartSongItem[]>(previewSongs || []);
  const [playlists, setPlaylists] = useState<HeartPlaylistItem[]>(previewPlaylists || []);
  const [defaultPlaylistId, setDefaultPlaylistId] = useState<string>(
    previewDefaultPlaylistId || 'playlist-default'
  );

  const [justUnlocked, setJustUnlocked] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);

  const activeToken = isPreview && previewToken ? previewToken : heartToken;
  const isUnlocked = Boolean(activeToken);

  // Restore remembered private session if HttpOnly cookie or sessionStorage token is valid on the server
  useEffect(() => {
    if (isPreview) {
      setCheckingSession(false);
      return;
    }
    let active = true;
    let savedToken: string | null = null;
    try {
      savedToken = window.sessionStorage.getItem(HEART_SESSION_STORAGE_KEY);
    } catch {
      savedToken = null;
    }

    const headers: Record<string, string> = {};
    if (savedToken) {
      headers.Authorization = `Bearer ${savedToken}`;
    }

    fetch('/api/heart-gallery/session', {
      credentials: 'include',
      cache: 'no-store',
      headers,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.unlocked) {
          const resolvedToken = (data.token as string) || savedToken || 'cookie-session';
          setHeartToken(resolvedToken);
          if (data.token) {
            try {
              window.sessionStorage.setItem(HEART_SESSION_STORAGE_KEY, String(data.token));
            } catch {
              // Ignore storage quota / privacy mode errors
            }
          }
          setExpiresAt(data.expiresAt || null);
          setPhotos(data.images || []);
          setSongs(data.songs || []);
          setPlaylists(data.playlists || []);
          setDefaultPlaylistId(data.defaultPlaylistId || 'playlist-default');
        } else {
          try {
            window.sessionStorage.removeItem(HEART_SESSION_STORAGE_KEY);
          } catch {
            // Ignore
          }
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [isPreview]);

  // Keep preview photos and playlists synced with Admin Dashboard draft state
  useEffect(() => {
    if (!isPreview || !previewToken) return;
    if (previewPhotos) setPhotos(previewPhotos);
    if (previewSongs) setSongs(previewSongs);
    if (previewPlaylists) setPlaylists(previewPlaylists);
    if (previewDefaultPlaylistId) setDefaultPlaylistId(previewDefaultPlaylistId);
    if (!previewPhotos) {
      fetch('/api/heart-gallery/photos', {
        headers: { Authorization: `Bearer ${previewToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.images) setPhotos(data.images);
          if (data?.songs) setSongs(data.songs);
          if (data?.playlists) setPlaylists(data.playlists);
          if (data?.defaultPlaylistId) setDefaultPlaylistId(data.defaultPlaylistId);
        })
        .catch(() => {});
    }
  }, [
    isPreview,
    previewToken,
    previewPhotos,
    previewSongs,
    previewPlaylists,
    previewDefaultPlaylistId,
  ]);

  // Automatic session expiration lock
  useEffect(() => {
    if (!expiresAt || isPreview) return;
    const interval = window.setInterval(() => {
      if (Date.now() >= expiresAt) {
        try {
          window.sessionStorage.removeItem(HEART_SESSION_STORAGE_KEY);
        } catch {
          // Ignore
        }
        setHeartToken(null);
        setExpiresAt(null);
        setPhotos([]);
        setSongs([]);
        setPlaylists([]);
        setSelectedIndex(null);
        setZoomScale(1);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [expiresAt, isPreview]);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  // Reset zoom whenever user navigates to a different photo in Full Image Viewer
  useEffect(() => {
    setZoomScale(1);
  }, [selectedIndex]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight' && photos.length > 0) {
        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      } else if (e.key === 'ArrowLeft' && photos.length > 0) {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length
        );
      } else if (e.key === '+' || e.key === '=') {
        setZoomScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))));
      } else if (e.key === '-') {
        setZoomScale((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIndex, photos.length]);

  if (!content.sectionVisibility.myHeartGallery) {
    return null;
  }

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || lockoutSeconds > 0) return;
    setError(null);

    if (!password.trim()) {
      setError("Oops! That's not our special password. Try again, Pakhi ❤️");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/heart-gallery/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: password.trim() }),
      });

      const data = await parseJsonSafe(res);
      if (!res.ok) {
        if (res.status === 429 && typeof data.retryAfterSeconds === 'number') {
          setLockoutSeconds(data.retryAfterSeconds);
        }
        setError(
          (typeof data.error === 'string' && data.error) ||
            "Oops! That's not our special password. Try again, Pakhi ❤️"
        );
        setSubmitting(false);
        return;
      }

      const token = typeof data.token === 'string' ? data.token : 'cookie-session';
      if (typeof data.token === 'string') {
        try {
          window.sessionStorage.setItem(HEART_SESSION_STORAGE_KEY, data.token);
        } catch {
          // Ignore
        }
      }
      setHeartToken(token);
      setExpiresAt(typeof data.expiresAt === 'number' ? data.expiresAt : null);
      setPhotos(Array.isArray(data.images) ? (data.images as PrivatePhotoItem[]) : []);
      setSongs(Array.isArray(data.songs) ? (data.songs as HeartSongItem[]) : []);
      setPlaylists(Array.isArray(data.playlists) ? (data.playlists as HeartPlaylistItem[]) : []);
      setDefaultPlaylistId(
        typeof data.defaultPlaylistId === 'string' ? data.defaultPlaylistId : 'playlist-default'
      );
      setPassword('');
      setJustUnlocked(true);
      setSubmitting(false);
    } catch {
      setError('Unable to verify password right now. Please try again.');
      setSubmitting(false);
    }
  };

  const handleLockAlbum = async () => {
    try {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (heartToken && heartToken !== 'cookie-session') {
        headers.Authorization = `Bearer ${heartToken}`;
      }
      await fetch('/api/heart-gallery/logout', {
        method: 'POST',
        headers,
        credentials: 'include',
      });
    } catch {
      // Lock client view immediately regardless of network jitter
    }
    try {
      window.sessionStorage.removeItem(HEART_SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setHeartToken(null);
    setExpiresAt(null);
    setPhotos([]);
    setSongs([]);
    setPlaylists([]);
    setSelectedIndex(null);
    setZoomScale(1);
    setJustUnlocked(false);
  };

  const activePhoto = selectedIndex !== null ? photos[selectedIndex] : null;
  const remainingMinutes = expiresAt
    ? Math.max(1, Math.ceil((expiresAt - Date.now()) / 60000))
    : null;

  return (
    <section
      id="heart-gallery"
      className="relative overflow-hidden border-b border-[#C6A46A]/25 bg-gradient-to-b from-[#F3EBDD]/50 via-[#FAF7F0] to-[#F3EBDD]/45 py-16 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(217,184,176,0.22)_0%,rgba(250,247,240,0)_70%)]"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.24em] text-[#96763E] uppercase">
            <Heart className="h-3.5 w-3.5 text-[#D9B8B0]" aria-hidden="true" />
            <span>Private Keepsake Album</span>
          </div>

          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#493C32] sm:text-4xl md:text-5xl">
            {content.myHeartGallery.title}
          </h2>

          <p
            className="mt-2.5 text-2xl text-[#96763E] sm:text-3xl"
            style={{ fontFamily: 'var(--font-handwritten)' }}
          >
            {content.myHeartGallery.subtitle}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-[#726155] sm:text-base">
            {content.myHeartGallery.description}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {checkingSession ? (
            <motion.div
              key="heart-checking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-12 max-w-md rounded-2xl border border-[#C6A46A]/35 bg-[#FFFEFA] p-10 text-center"
            >
              <p className="font-serif text-lg italic text-[#726155]">
                Checking our private key...
              </p>
            </motion.div>
          ) : !isUnlocked ? (
            /* Password Lock Screen */
            <motion.div
              key="heart-locked"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-12 max-w-md rounded-2xl border border-[#C6A46A]/50 bg-[#FFFEFA] p-7 text-center shadow-sm sm:p-10"
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#C6A46A]/45 bg-[#FAF7F0]">
                <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
                  <path
                    d="M24 39C24 39 9 29.2 9 19.3C9 14.8 12.6 11.4 16.9 11.4C19.8 11.4 22.3 12.9 24 15.2C25.7 12.9 28.2 11.4 31.1 11.4C35.4 11.4 39 14.8 39 19.3C39 29.2 24 39 24 39Z"
                    fill="#D9B8B0"
                    fillOpacity="0.45"
                    stroke="#C6A46A"
                    strokeWidth="1.5"
                  />
                  <circle cx="24" cy="23" r="2.2" fill="#96763E" />
                </svg>
              </div>

              <h3 className="font-serif text-2xl font-medium text-[#493C32] sm:text-3xl">
                {content.myHeartGallery.passwordHeading}
              </h3>
              <p className="mt-1.5 text-sm italic text-[#726155]">
                {content.myHeartGallery.passwordSubtitle}
              </p>

              <form onSubmit={handleUnlock} className="mt-7 space-y-4">
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    autoComplete="current-password"
                    disabled={submitting || lockoutSeconds > 0}
                    aria-label="My Heart Gallery special password"
                    placeholder="Enter our special password"
                    className="w-full rounded-full border border-[#C6A46A]/45 bg-[#FAF7F0] py-3 pr-12 pl-5 text-center text-sm tracking-widest text-[#493C32] placeholder:tracking-normal placeholder:text-[#726155]/60 focus:border-[#96763E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 inline-flex min-h-[36px] min-w-[36px] -translate-y-1/2 items-center justify-center rounded-full text-[#726155] transition-colors hover:text-[#493C32]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#D9B8B0] bg-[#FDF6F4] px-4 py-2.5 text-xs leading-relaxed text-[#7F2D2D]"
                  >
                    {error}
                    {lockoutSeconds > 0 && (
                      <span className="mt-1 block font-medium tabular-nums">
                        Try again in {Math.floor(lockoutSeconds / 60)}:
                        {String(lockoutSeconds % 60).padStart(2, '0')}
                      </span>
                    )}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || lockoutSeconds > 0}
                  className="inline-flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#493C32] px-7 py-3 text-sm font-medium tracking-wide text-[#FAF7F0] shadow-sm transition-colors duration-200 hover:bg-[#3A2F27] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E] disabled:opacity-60"
                >
                  {submitting ? 'Unlocking...' : content.myHeartGallery.unlockButton}
                </button>
              </form>
            </motion.div>
          ) : (
            /* Unlocked Private Album, Music Player & Natural Ratio Gallery */
            <motion.div
              key="heart-unlocked"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-10"
            >
              {justUnlocked && !shouldReduceMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-1/2 z-20"
                >
                  {UNLOCK_PETALS.map((p, idx) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                      animate={{
                        opacity: [0, 0.9, 0],
                        x: p.x,
                        y: p.y,
                        scale: 1,
                      }}
                      transition={{ duration: 2.1, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute h-3 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                  ))}
                </div>
              )}

              {/* Shared Caption + Display Mode Switcher + Lock Control */}
              <div className="mx-auto mb-8 flex max-w-4xl flex-col items-center gap-4 text-center">
                {content.myHeartGallery.sharedCaption && (
                  <p className="max-w-2xl text-base italic leading-relaxed text-[#493C32]/90 sm:text-lg">
                    {content.myHeartGallery.sharedCaption}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {photos.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedIndex(null)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                          selectedIndex === null
                            ? 'border-[#493C32] bg-[#493C32] text-[#FAF7F0]'
                            : 'border-[#C6A46A]/50 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD]'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Natural Gallery</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedIndex(0)}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                          selectedIndex !== null
                            ? 'border-[#493C32] bg-[#493C32] text-[#FAF7F0]'
                            : 'border-[#C6A46A]/50 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD]'
                        }`}
                      >
                        <Maximize2 className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                        <span>Full Image Viewer</span>
                      </button>
                    </>
                  )}

                  {!isPreview && (
                    <button
                      type="button"
                      onClick={() => void handleLockAlbum()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C6A46A]/50 bg-[#FFFEFA] px-4 py-1.5 text-xs font-medium text-[#726155] transition-colors hover:bg-[#F3EBDD] hover:text-[#493C32]"
                    >
                      <Lock className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                      <span>
                        Lock Album{remainingMinutes ? ` (${remainingMinutes}m)` : ''}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Multiple Music & Playlist Player inside My Heart Gallery */}
              {songs.length > 0 && (
                <HeartMusicPlayer
                  songs={songs}
                  playlists={playlists}
                  defaultPlaylistId={defaultPlaylistId}
                  token={activeToken}
                  onUserPlayStart={onUserMusicPlay}
                />
              )}

              {/* Natural Aspect Ratio Uncropped Gallery */}
              {photos.length === 0 ? (
                <div className="mx-auto max-w-lg rounded-2xl border border-[#C6A46A]/35 bg-[#FFFEFA] px-6 py-12 text-center shadow-xs">
                  <p className="font-serif text-xl italic text-[#726155]">
                    This quiet space is ready for your private moments.
                  </p>
                </div>
              ) : (
                <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
                  {photos.map((photo, idx) => (
                    <motion.button
                      key={photo.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        delay: shouldReduceMotion ? 0 : Math.min(idx * 0.05, 0.45),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      aria-label={`Open full viewer for photograph ${idx + 1} of ${photos.length}`}
                      className="group block w-full break-inside-avoid overflow-hidden rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-2.5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C6A46A]/75 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#96763E]"
                    >
                      <div
                        className="w-full overflow-hidden rounded-xl bg-[#FAF7F0]"
                        style={
                          photo.width && photo.height
                            ? { aspectRatio: `${photo.width} / ${photo.height}` }
                            : undefined
                        }
                      >
                        <SecurePrivateImage
                          mediaUrl={photo.mediaUrl}
                          token={activeToken}
                          width={photo.width}
                          height={photo.height}
                          loading="lazy"
                          alt={`${content.myHeartGallery.title} ${idx + 1}`}
                          style={{
                            width: '100%',
                            height: 'auto',
                            objectFit: 'contain',
                          }}
                          className="transition-transform duration-500 group-hover:scale-[1.015]"
                        />
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Full Image Viewer Lightbox with Zoom Controls & Complete Uncropped Framing */}
      <AnimatePresence>
        {activePhoto && selectedIndex !== null && activeToken && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label={`${content.myHeartGallery.title} Full Image Viewer`}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#1B1613]/95 p-4 backdrop-blur-md sm:p-6"
            onClick={() => setSelectedIndex(null)}
          >
            {/* Top Bar: Title, Counter, Dimensions, Zoom Controls & Close */}
            <div
              className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 text-[#FAF7F0]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-serif text-lg font-medium">
                  {content.myHeartGallery.title}
                </span>
                <span className="text-xs tracking-wider text-[#D9B8B0] tabular-nums">
                  {selectedIndex + 1} / {photos.length}
                </span>
                {activePhoto.width && activePhoto.height && (
                  <span className="hidden text-xs text-[#FAF7F0]/65 tabular-nums sm:inline">
                    {activePhoto.width} × {activePhoto.height}
                    {activePhoto.aspectLabel ? ` · ${activePhoto.aspectLabel}` : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setZoomScale((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))))
                  }
                  disabled={zoomScale <= 0.5}
                  aria-label="Zoom out"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20 disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[52px] text-center text-xs font-medium text-[#FAF7F0] tabular-nums">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoomScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))))
                  }
                  disabled={zoomScale >= 3}
                  aria-label="Zoom in"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20 disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </button>
                {zoomScale !== 1 && (
                  <button
                    type="button"
                    onClick={() => setZoomScale(1)}
                    aria-label="Reset zoom"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="Close full image viewer"
                  className="ml-1 inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Center Full Original Uncropped Photograph */}
            <div
              className="relative mx-auto my-auto flex max-h-[75vh] w-full max-w-6xl flex-1 items-center justify-center overflow-auto py-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-center transition-transform duration-200"
                style={{
                  transform: `scale(${zoomScale})`,
                  transformOrigin: 'center center',
                }}
              >
                <SecurePrivateImage
                  mediaUrl={activePhoto.mediaUrl}
                  token={activeToken}
                  width={activePhoto.width}
                  height={activePhoto.height}
                  loading="eager"
                  alt={`${content.myHeartGallery.title} ${selectedIndex + 1}`}
                  style={{
                    width: 'auto',
                    height: 'auto',
                    maxWidth: '92vw',
                    maxHeight: '72vh',
                    objectFit: 'contain',
                  }}
                  className="rounded-xl shadow-2xl"
                />
              </div>
            </div>

            {/* Bottom Caption + Previous/Next Controls */}
            <div
              className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-center text-sm text-[#FAF7F0]/85 sm:text-left">
                {content.myHeartGallery.sharedCaption}
              </p>
              {photos.length > 1 && (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((selectedIndex - 1 + photos.length) % photos.length)
                    }
                    aria-label="Previous private photo"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex((selectedIndex + 1) % photos.length)}
                    aria-label="Next private photo"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#FAF7F0]/25 bg-[#FAF7F0]/10 text-[#FAF7F0] transition-colors hover:bg-[#FAF7F0]/20"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
