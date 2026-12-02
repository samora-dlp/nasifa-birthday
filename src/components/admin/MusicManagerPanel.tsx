import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Trash2, Upload, Volume2 } from 'lucide-react';
import type { BirthdayCMSContent } from '../../data/birthdayContent';

interface MusicManagerPanelProps {
  draft: BirthdayCMSContent;
  authToken: string;
  onUpdate: (updater: (prev: BirthdayCMSContent) => BirthdayCMSContent) => void;
}

export const MusicManagerPanel: React.FC<MusicManagerPanelProps> = ({
  draft,
  authToken,
  onUpdate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const isCustomUploaded = draft.music.audioSrc.startsWith('/uploads/');

  useEffect(() => {
    setPreviewPlaying(false);
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.load();
    }
  }, [draft.music.audioSrc]);

  useEffect(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = draft.music.defaultVolume;
    }
  }, [draft.music.defaultVolume]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  const handleAudioUpload = async (file: File) => {
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('files', file);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Failed to upload audio file.');
        setUploading(false);
        return;
      }

      const uploaded = data.files?.[0];
      if (uploaded?.url) {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        onUpdate((prev) => ({
          ...prev,
          music: {
            ...prev.music,
            enabled: true,
            audioSrc: uploaded.url,
            trackTitle: cleanTitle || prev.music.trackTitle,
          },
        }));
      }
    } catch {
      setUploadError('Network error while uploading audio file.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteTrack = async () => {
    const oldSrc = draft.music.audioSrc;
    setPreviewPlaying(false);
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }

    if (oldSrc.startsWith('/uploads/')) {
      const filename = oldSrc.replace('/uploads/', '');
      fetch(`/api/admin/upload/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }

    onUpdate((prev) => ({
      ...prev,
      music: {
        ...prev.music,
        audioSrc: '',
        trackTitle: 'Built-in Soft Romantic Instrumental',
      },
    }));
  };

  const togglePreview = () => {
    const el = previewAudioRef.current;
    if (!el || !draft.music.audioSrc) return;

    if (previewPlaying) {
      el.pause();
      setPreviewPlaying(false);
    } else {
      el.volume = draft.music.defaultVolume;
      el.play()
        .then(() => setPreviewPlaying(true))
        .catch(() => {
          setUploadError(
            'No external audio file found at this path yet. Upload an MP3 file above to preview it here.'
          );
        });
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C6A46A]/25 pb-5">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#493C32]">
              Background Music Manager
            </h2>
            <p className="mt-1 text-sm text-[#726155]">
              Upload a personal MP3 track (such as your own copy of &ldquo;Tomake Chai&rdquo;) to set
              as the default background music. Visitors always control playback after their first tap.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#493C32]">
            <input
              type="checkbox"
              checked={draft.music.enabled}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  music: { ...prev.music, enabled: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-[#96763E]"
            />
            <span>Show Music Player</span>
          </label>
        </div>

        {/* Active Track Banner */}
        <div className="mt-6 rounded-xl border border-[#C6A46A]/35 bg-[#FAF7F0] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] text-[#96763E]">
                <Music className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] tracking-wider text-[#96763E] uppercase">
                  Current Default Track
                </p>
                <p className="truncate font-serif text-xl font-medium text-[#493C32]">
                  {draft.music.trackTitle || 'Untitled Track'}
                </p>
                <p className="truncate text-xs text-[#726155]">
                  {isCustomUploaded
                    ? 'Custom uploaded audio stored on server'
                    : draft.music.audioSrc
                      ? `Path: ${draft.music.audioSrc} (built-in instrumental fallback if empty)`
                      : 'Using built-in soft romantic instrumental fallback'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {draft.music.audioSrc && (
                <button
                  type="button"
                  onClick={togglePreview}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#C6A46A]/55 bg-[#FFFEFA] px-4 py-2 text-xs font-medium text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
                >
                  {previewPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                      <span>Pause Preview</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                      <span>Preview Track</span>
                    </>
                  )}
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleAudioUpload(file);
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#493C32] px-5 py-2 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {uploading
                    ? 'Uploading...'
                    : draft.music.audioSrc
                      ? 'Replace MP3'
                      : 'Upload MP3'}
                </span>
              </button>

              {draft.music.audioSrc && (
                <button
                  type="button"
                  onClick={handleDeleteTrack}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] px-4 py-2 text-xs font-medium text-[#7F2D2D] transition-colors hover:bg-[#FAEAEA]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete Music</span>
                </button>
              )}
            </div>
          </div>

          {draft.music.audioSrc && (
            <audio
              ref={previewAudioRef}
              src={draft.music.audioSrc}
              onEnded={() => setPreviewPlaying(false)}
              onError={() => setPreviewPlaying(false)}
              className="hidden"
            />
          )}

          {uploadError && (
            <p className="mt-3 text-xs text-[#7F2D2D]">{uploadError}</p>
          )}
        </div>

        {/* Track Title & Default Volume Controls */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium tracking-wider text-[#726155] uppercase">
              Display Track Name
            </label>
            <input
              type="text"
              value={draft.music.trackTitle}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  music: { ...prev.music, trackTitle: e.target.value },
                }))
              }
              placeholder="e.g. Tomake Chai"
              className="mt-2 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FAF7F0] px-4 py-2.5 text-sm text-[#493C32] focus:border-[#96763E] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#726155] uppercase">
                <Volume2 className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                <span>Default Volume</span>
              </label>
              <span className="text-xs font-medium text-[#493C32] tabular-nums">
                {Math.round(draft.music.defaultVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.music.defaultVolume}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  music: { ...prev.music, defaultVolume: parseFloat(e.target.value) },
                }))
              }
              className="mt-4 h-2 w-full cursor-pointer accent-[#C6A46A]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
