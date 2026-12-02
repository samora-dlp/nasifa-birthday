import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Heart,
  ImagePlus,
  Images,
  KeyRound,
  ListMusic,
  RefreshCw,
  Send,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { BirthdayCMSContent } from '../../data/birthdayContent';
import type {
  HeartGalleryMetaState,
  HeartPlaylistItem,
  HeartSongItem,
  PrivatePhotoItem,
} from '../../types/heartGallery';
import { MyHeartGallerySection } from '../MyHeartGallerySection';
import { SecurePrivateImage } from '../SecurePrivateImage';
import { HeartMusicManagerSubpanel } from './HeartMusicManagerSubpanel';

export type HeartGalleryAdminPhoto = PrivatePhotoItem;

type HeartSubTab = 'photos' | 'music' | 'security' | 'display';

interface MyHeartGalleryManagerPanelProps {
  draft: BirthdayCMSContent;
  authToken: string;
  images: PrivatePhotoItem[];
  songs: HeartSongItem[];
  playlists: HeartPlaylistItem[];
  defaultPlaylistId: string;
  meta: HeartGalleryMetaState;
  onUpdateContent: (updater: (prev: BirthdayCMSContent) => BirthdayCMSContent) => void;
  onUpdateImages: (updater: (prev: PrivatePhotoItem[]) => PrivatePhotoItem[]) => void;
  onUpdateSongs: (updater: (prev: HeartSongItem[]) => HeartSongItem[]) => void;
  onUpdatePlaylists: (updater: (prev: HeartPlaylistItem[]) => HeartPlaylistItem[]) => void;
  onSetDefaultPlaylistId: (id: string) => void;
  onMetaUpdated: (next: Partial<HeartGalleryMetaState>) => void;
  onPublishAll: () => Promise<void>;
  saving: boolean;
}

export const MyHeartGalleryManagerPanel: React.FC<MyHeartGalleryManagerPanelProps> = ({
  draft,
  authToken,
  images,
  songs,
  playlists,
  defaultPlaylistId,
  meta,
  onUpdateContent,
  onUpdateImages,
  onUpdateSongs,
  onUpdatePlaylists,
  onSetDefaultPlaylistId,
  onMetaUpdated,
  onPublishAll,
  saving,
}) => {
  const multiUploadRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const [subTab, setSubTab] = useState<HeartSubTab>('photos');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dropzoneActive, setDropzoneActive] = useState(false);
  const [showGalleryPreview, setShowGalleryPreview] = useState(false);

  // Password & Session Duration Settings State
  const [rahatDate, setRahatDate] = useState(meta.rahatBirthdayDate);
  const [nasifaDate, setNasifaDate] = useState(meta.nasifaBirthdayDate);
  const [customPassword, setCustomPassword] = useState('');
  const [sessionMinutes, setSessionMinutes] = useState<number>(meta.sessionTtlMinutes || 60);
  const [showPasswordPreview, setShowPasswordPreview] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const combinedPreview = customPassword.trim() || `${rahatDate.trim()}${nasifaDate.trim()}`;

  const uploadPrivateFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return [];

    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const res = await fetch('/api/admin/heart-gallery/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to upload private images.');
    }
    return (data.files || []) as PrivatePhotoItem[];
  };

  const handleMultiUpload = async (fileList: FileList | File[]) => {
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded = await uploadPrivateFiles(fileList);
      if (uploaded.length > 0) {
        onUpdateImages((prev) => [...prev, ...uploaded]);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Private upload failed.');
    } finally {
      setUploading(false);
      if (multiUploadRef.current) {
        multiUploadRef.current.value = '';
      }
    }
  };

  const handleReplaceFile = async (file: File) => {
    if (!replaceTargetId) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded = await uploadPrivateFiles([file]);
      const nextItem = uploaded[0];
      if (nextItem) {
        const oldItem = images.find((i) => i.id === replaceTargetId);
        if (oldItem?.filename) {
          fetch(`/api/admin/heart-gallery/media/${encodeURIComponent(oldItem.filename)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` },
          }).catch(() => {});
        }
        onUpdateImages((prev) =>
          prev.map((item) =>
            item.id === replaceTargetId
              ? {
                  id: item.id,
                  filename: nextItem.filename,
                  mediaUrl: nextItem.mediaUrl,
                  width: nextItem.width,
                  height: nextItem.height,
                  aspectRatio: nextItem.aspectRatio,
                  aspectLabel: nextItem.aspectLabel,
                }
              : item
          )
        );
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Replace upload failed.');
    } finally {
      setUploading(false);
      setReplaceTargetId(null);
      if (replaceInputRef.current) {
        replaceInputRef.current.value = '';
      }
    }
  };

  const handleDeleteImage = (item: PrivatePhotoItem) => {
    if (item.filename) {
      fetch(`/api/admin/heart-gallery/media/${encodeURIComponent(item.filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    onUpdateImages((prev) => prev.filter((img) => img.id !== item.id));
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= images.length ||
      toIndex >= images.length
    ) {
      return;
    }
    onUpdateImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleSavePasswordAndSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    setSavingPassword(true);

    try {
      const res = await fetch('/api/admin/heart-gallery/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rahatBirthdayDate: rahatDate.trim(),
          nasifaBirthdayDate: nasifaDate.trim(),
          customPassword: customPassword.trim(),
          sessionTtlMinutes: sessionMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordStatus({
          type: 'err',
          text: data.error || 'Could not update private gallery settings.',
        });
      } else {
        onMetaUpdated({
          configured: true,
          sessionTtlMinutes: data.sessionTtlMinutes ?? sessionMinutes,
          rahatBirthdayDate: data.rahatBirthdayDate ?? rahatDate.trim(),
          nasifaBirthdayDate: data.nasifaBirthdayDate ?? nasifaDate.trim(),
        });
        setCustomPassword('');
        setPasswordStatus({
          type: 'ok',
          text: 'Private gallery password & session duration saved securely on the server.',
        });
      }
    } catch {
      setPasswordStatus({
        type: 'err',
        text: 'Network error while saving private settings.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Studio Header & Sub-Navigation */}
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C6A46A]/25 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-[#96763E] uppercase">
              <Heart className="h-3.5 w-3.5 text-[#D9B8B0]" aria-hidden="true" />
              <span>Private Password-Protected Album</span>
            </div>
            <h2 className="mt-1 font-serif text-2xl font-medium text-[#493C32]">
              My Heart Gallery Manager
            </h2>
            <p className="mt-1 text-sm text-[#726155]">
              Uncropped original-ratio photography, multi-playlist music library, and server-verified
              private access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#493C32]">
              <input
                type="checkbox"
                checked={draft.sectionVisibility.myHeartGallery}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    sectionVisibility: {
                      ...prev.sectionVisibility,
                      myHeartGallery: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#96763E]"
              />
              <span>Private Gallery Enabled</span>
            </label>

            <button
              type="button"
              onClick={() => setShowGalleryPreview(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FAF7F0] px-4 py-1.5 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
            >
              <Eye className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
              <span>Preview Gallery</span>
            </button>

            <button
              type="button"
              onClick={() => void onPublishAll()}
              disabled={saving}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#493C32] px-4 py-1.5 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'photos', label: `Photos & Ratios (${images.length})`, icon: Images },
              {
                id: 'music',
                label: `Music & Playlists (${songs.length})`,
                icon: ListMusic,
              },
              { id: 'security', label: 'Password & Session', icon: KeyRound },
              { id: 'display', label: 'Title & Caption', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#493C32] bg-[#493C32] text-[#FAF7F0]'
                    : 'border-[#C6A46A]/45 bg-[#FAF7F0] text-[#493C32] hover:bg-[#F3EBDD]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Tab 1: Photos & Smart Original Aspect Ratio Manager */}
      {subTab === 'photos' && (
        <div className="space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDropzoneActive(true);
            }}
            onDragLeave={() => setDropzoneActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDropzoneActive(false);
              if (e.dataTransfer.files?.length) {
                void handleMultiUpload(e.dataTransfer.files);
              }
            }}
            className={`rounded-2xl border border-dashed p-8 text-center transition-colors ${
              dropzoneActive
                ? 'border-[#96763E] bg-[#F3EBDD]/70'
                : 'border-[#C6A46A]/55 bg-[#FFFEFA]'
            }`}
          >
            <input
              ref={multiUploadRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void handleMultiUpload(e.target.files);
              }}
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleReplaceFile(file);
              }}
            />

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FAF7F0] text-[#96763E]">
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-serif text-xl font-medium text-[#493C32]">
              Upload Private Photos (Original Dimensions Preserved)
            </h3>
            <p className="mx-auto mt-1 max-w-xl text-sm text-[#726155]">
              Upload multiple square, portrait (9:16, 3:4, 2:3), or landscape (4:3, 16:9, 3:2)
              photos at once. Original files and aspect ratios are preserved without cropping.
            </p>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => multiUploadRef.current?.click()}
                disabled={uploading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#493C32] px-6 py-2.5 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>{uploading ? 'Uploading Private Photos...' : 'Upload Private Photos'}</span>
              </button>
            </div>

            {uploadError && <p className="mt-3 text-xs text-[#7F2D2D]">{uploadError}</p>}
          </div>

          <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C6A46A]/20 pb-4">
              <h3 className="font-serif text-xl font-medium text-[#493C32]">
                Private Photos ({images.length})
              </h3>
              <span className="text-xs text-[#726155]">
                Uncropped previews · Drag cards to reorder · Save &amp; Publish to update live
              </span>
            </div>

            {images.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-serif text-lg italic text-[#726155]">
                  No private photos uploaded yet. Add photos above for My Heart Gallery.
                </p>
              </div>
            ) : (
              <div className="mt-5 columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
                {images.map((item, idx) => {
                  const isDropTarget = dragOverIndex === idx && dragIndex !== idx;
                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIndex(idx);
                      }}
                      onDragLeave={() => setDragOverIndex(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null) {
                          moveImage(dragIndex, idx);
                        }
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={`group flex break-inside-avoid flex-col overflow-hidden rounded-xl border bg-[#FAF7F0] p-2.5 transition-all ${
                        isDropTarget
                          ? 'border-[#96763E] ring-2 ring-[#C6A46A]/50'
                          : 'border-[#C6A46A]/35'
                      }`}
                    >
                      <div
                        className="relative w-full overflow-hidden rounded-lg bg-[#FFFEFA]"
                        style={
                          item.width && item.height
                            ? { aspectRatio: `${item.width} / ${item.height}` }
                            : undefined
                        }
                      >
                        <SecurePrivateImage
                          mediaUrl={item.mediaUrl}
                          token={authToken}
                          width={item.width}
                          height={item.height}
                          alt={`Private photo ${idx + 1}`}
                          style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
                        />
                        <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#493C32]/80 px-2.5 py-1 text-[11px] font-medium text-[#FAF7F0]">
                          <GripVertical className="h-3 w-3" aria-hidden="true" />
                          <span className="tabular-nums">#{idx + 1}</span>
                        </div>
                      </div>

                      {/* Image Dimensions & Original Aspect Ratio Display */}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#726155] tabular-nums">
                        <span>
                          {item.width && item.height
                            ? `${item.width} × ${item.height} px`
                            : 'Original Dimensions'}
                        </span>
                        <span className="font-medium text-[#96763E]">
                          Ratio:{' '}
                          {item.aspectLabel
                            ? `${item.aspectLabel}${item.aspectRatio ? ` (${item.aspectRatio})` : ''}`
                            : 'Auto'}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, idx - 1)}
                            disabled={idx === 0}
                            aria-label="Move photo earlier"
                            className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, idx + 1)}
                            disabled={idx === images.length - 1}
                            aria-label="Move photo later"
                            className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                          >
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setReplaceTargetId(item.id);
                              replaceInputRef.current?.click();
                            }}
                            disabled={uploading}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] px-3 py-1 text-xs font-medium text-[#493C32] hover:bg-[#F3EBDD]"
                          >
                            <RefreshCw className="h-3 w-3 text-[#96763E]" aria-hidden="true" />
                            <span>Replace</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteImage(item)}
                            aria-label="Delete private photo"
                            className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Multiple Music & Playlists */}
      {subTab === 'music' && (
        <HeartMusicManagerSubpanel
          authToken={authToken}
          songs={songs}
          playlists={playlists}
          defaultPlaylistId={defaultPlaylistId}
          onUpdateSongs={onUpdateSongs}
          onUpdatePlaylists={onUpdatePlaylists}
          onSetDefaultPlaylistId={onSetDefaultPlaylistId}
        />
      )}

      {/* Sub-Tab 3: Password & Configurable Session Duration */}
      {subTab === 'security' && (
        <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6A46A]/25 pb-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#96763E]" aria-hidden="true" />
              <div>
                <h3 className="font-serif text-xl font-medium text-[#493C32]">
                  Private Gallery Password &amp; Session Duration
                </h3>
                <p className="text-xs text-[#726155]">
                  Server-side scrypt verification with rate limiting and remembered session lifetime.
                </p>
              </div>
            </div>

            <span
              className={`text-xs font-medium tracking-wider uppercase ${
                meta.configured ? 'text-[#3C6A46]' : 'text-[#96763E]'
              }`}
            >
              {meta.configured ? 'Password Active' : 'Needs Setup'}
            </span>
          </div>

          <form onSubmit={handleSavePasswordAndSession} className="mt-5 space-y-5">
            {meta.envControlled ? (
              <div className="rounded-xl border border-[#C6A46A]/35 bg-[#FAF7F0] p-4 text-sm text-[#493C32]">
                The private password is currently managed via the{' '}
                <code className="font-mono text-xs">HEART_GALLERY_PASSWORD</code> environment secret.
                You can still adjust the remembered session duration below.
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                    New Private Gallery Password (leave empty to keep current password)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showPasswordPreview ? 'text' : 'password'}
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Enter new password (or combine birthday dates below)"
                      className="w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] py-2.5 pr-11 pl-3.5 text-sm text-[#493C32]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordPreview((prev) => !prev)}
                      aria-label={showPasswordPreview ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2 -translate-y-1/2 p-1.5 text-[#726155]"
                    >
                      {showPasswordPreview ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Optional: Rahat Birthday Date
                    </label>
                    <input
                      type="text"
                      value={rahatDate}
                      onChange={(e) => setRahatDate(e.target.value)}
                      placeholder="e.g. DDMMYYYY"
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                      Optional: Nasifa Birthday Date
                    </label>
                    <input
                      type="text"
                      value={nasifaDate}
                      onChange={(e) => setNasifaDate(e.target.value)}
                      placeholder="e.g. DDMMYYYY"
                      className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
                    />
                  </div>
                </div>

                {combinedPreview && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6A46A]/30 bg-[#FAF7F0] px-4 py-2.5 text-xs text-[#726155]">
                    <span>
                      Pending New Password:{' '}
                      <strong className="font-mono text-[#493C32]">
                        {showPasswordPreview
                          ? combinedPreview
                          : '•'.repeat(Math.min(combinedPreview.length, 20))}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPasswordPreview((prev) => !prev)}
                      className="font-medium text-[#96763E] underline-offset-2 hover:underline"
                    >
                      {showPasswordPreview ? 'Hide' : 'Reveal'}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Configurable Session Persistence Duration */}
            <div className="border-t border-[#C6A46A]/20 pt-4">
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Remember Unlocked Session Duration (Minutes: 5–1440)
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={5}
                  max={1440}
                  value={sessionMinutes}
                  onChange={(e) =>
                    setSessionMinutes(
                      Math.max(5, Math.min(1440, Number(e.target.value) || 60))
                    )
                  }
                  className="w-32 rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2 text-sm text-[#493C32] tabular-nums"
                />
                {[15, 30, 60, 180, 1440].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSessionMinutes(preset)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      sessionMinutes === preset
                        ? 'border-[#493C32] bg-[#493C32] text-[#FAF7F0]'
                        : 'border-[#C6A46A]/40 bg-[#FAF7F0] text-[#493C32] hover:bg-[#F3EBDD]'
                    }`}
                  >
                    {preset >= 60 ? `${preset / 60}h` : `${preset}m`}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-[#726155]">
                Once unlocked, Pakhi stays signed in cleanly across refreshes for this duration
                unless she clicks &ldquo;Lock Album&rdquo;.
              </p>
            </div>

            {passwordStatus && (
              <p
                className={`flex items-center gap-1.5 text-xs font-medium ${
                  passwordStatus.type === 'ok' ? 'text-[#3C6A46]' : 'text-[#7F2D2D]'
                }`}
              >
                {passwordStatus.type === 'ok' && (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{passwordStatus.text}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#493C32] px-6 py-2 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{savingPassword ? 'Saving...' : 'Save Password & Session'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Sub-Tab 4: Display Title & Shared Caption */}
      {subTab === 'display' && (
        <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
          <h3 className="font-serif text-xl font-medium text-[#493C32]">
            Gallery Headings &amp; Shared Caption
          </h3>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Gallery Title
              </label>
              <input
                type="text"
                value={draft.myHeartGallery.title}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, title: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Romantic Subtitle
              </label>
              <input
                type="text"
                value={draft.myHeartGallery.subtitle}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, subtitle: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Private Gallery Description
              </label>
              <input
                type="text"
                value={draft.myHeartGallery.description}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, description: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Common Private Caption (Shown once unlocked)
              </label>
              <textarea
                rows={2}
                value={draft.myHeartGallery.sharedCaption}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, sharedCaption: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Password Prompt Heading
              </label>
              <input
                type="text"
                value={draft.myHeartGallery.passwordHeading}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, passwordHeading: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Password Prompt Subtitle
              </label>
              <input
                type="text"
                value={draft.myHeartGallery.passwordSubtitle}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, passwordSubtitle: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
                Unlock Button Label
              </label>
              <input
                type="text"
                value={draft.myHeartGallery.unlockButton}
                onChange={(e) =>
                  onUpdateContent((prev) => ({
                    ...prev,
                    myHeartGallery: { ...prev.myHeartGallery, unlockButton: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#493C32]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Private Gallery Preview Modal */}
      {showGalleryPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="My Heart Gallery Preview"
          className="fixed inset-0 z-50 flex flex-col bg-[#FAF7F0]"
        >
          <div className="flex items-center justify-between border-b border-[#C6A46A]/40 bg-[#FFFEFA] px-5 py-3 shadow-xs">
            <span className="font-serif text-lg font-medium text-[#493C32]">
              My Heart Gallery Preview (Unlocked Admin View)
            </span>
            <button
              type="button"
              onClick={() => setShowGalleryPreview(false)}
              aria-label="Close gallery preview"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[#C6A46A]/40 text-[#493C32] hover:bg-[#F3EBDD]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <MyHeartGallerySection
              content={{
                ...draft,
                sectionVisibility: { ...draft.sectionVisibility, myHeartGallery: true },
              }}
              isPreview
              previewToken={authToken}
              previewPhotos={images}
              previewSongs={songs}
              previewPlaylists={playlists}
              previewDefaultPlaylistId={defaultPlaylistId}
            />
          </div>
        </div>
      )}
    </div>
  );
};
