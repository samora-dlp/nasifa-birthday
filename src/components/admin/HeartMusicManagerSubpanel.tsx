import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Image as ImageIcon,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type { HeartPlaylistItem, HeartSongItem } from '../../types/heartGallery';
import { SecurePrivateImage } from '../SecurePrivateImage';

interface HeartMusicManagerSubpanelProps {
  authToken: string;
  songs: HeartSongItem[];
  playlists: HeartPlaylistItem[];
  defaultPlaylistId: string;
  onUpdateSongs: (updater: (prev: HeartSongItem[]) => HeartSongItem[]) => void;
  onUpdatePlaylists: (updater: (prev: HeartPlaylistItem[]) => HeartPlaylistItem[]) => void;
  onSetDefaultPlaylistId: (id: string) => void;
}

export const HeartMusicManagerSubpanel: React.FC<HeartMusicManagerSubpanelProps> = ({
  authToken,
  songs,
  playlists,
  defaultPlaylistId,
  onUpdateSongs,
  onUpdatePlaylists,
  onSetDefaultPlaylistId,
}) => {
  const multiAudioRef = useRef<HTMLInputElement | null>(null);
  const replaceAudioRef = useRef<HTMLInputElement | null>(null);
  const artworkUploadRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewBlobRef = useRef<string | null>(null);

  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [dropzoneActive, setDropzoneActive] = useState(false);

  const [replaceTargetSongId, setReplaceTargetSongId] = useState<string | null>(null);
  const [artworkTargetSongId, setArtworkTargetSongId] = useState<string | null>(null);

  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(defaultPlaylistId);
  const [newPlaylistName, setNewPlaylistName] = useState<string>('');
  const [selectedLibrarySongIds, setSelectedLibrarySongIds] = useState<string[]>([]);
  const [dragTrackIdx, setDragTrackIdx] = useState<number | null>(null);
  const [dragOverTrackIdx, setDragOverTrackIdx] = useState<number | null>(null);

  const [previewingSongId, setPreviewingSongId] = useState<string | null>(null);

  useEffect(() => {
    if (!playlists.some((p) => p.id === selectedPlaylistId) && playlists[0]) {
      setSelectedPlaylistId(playlists[0].id);
    }
  }, [playlists, selectedPlaylistId]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) previewAudioRef.current.pause();
      if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
    };
  }, []);

  const songMap = useMemo(() => {
    const m = new Map<string, HeartSongItem>();
    for (const s of songs) m.set(s.id, s);
    return m;
  }, [songs]);

  const activePlaylist =
    playlists.find((p) => p.id === selectedPlaylistId) || playlists[0] || null;

  const uploadAudioFilesToServer = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return [];

    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));

    const res = await fetch('/api/admin/heart-gallery/audio/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to upload audio files.');
    }
    return (data.files || []) as HeartSongItem[];
  };

  const handleMultiAudioUpload = async (fileList: FileList | File[]) => {
    setAudioError(null);
    setUploadingAudio(true);
    try {
      const uploaded = await uploadAudioFilesToServer(fileList);
      if (uploaded.length > 0) {
        onUpdateSongs((prev) => [...prev, ...uploaded]);
        // Automatically add newly uploaded songs to the active playlist for convenience
        if (activePlaylist) {
          const addedIds = uploaded.map((s) => s.id);
          onUpdatePlaylists((prev) =>
            prev.map((pl) =>
              pl.id === activePlaylist.id
                ? { ...pl, songIds: [...pl.songIds, ...addedIds] }
                : pl
            )
          );
        }
      }
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingAudio(false);
      if (multiAudioRef.current) multiAudioRef.current.value = '';
    }
  };

  const handleReplaceSongAudio = async (file: File) => {
    if (!replaceTargetSongId) return;
    setAudioError(null);
    setUploadingAudio(true);
    try {
      const uploaded = await uploadAudioFilesToServer([file]);
      const next = uploaded[0];
      if (next) {
        const oldSong = songs.find((s) => s.id === replaceTargetSongId);
        if (oldSong?.audioFilename) {
          fetch(`/api/admin/heart-gallery/audio/${encodeURIComponent(oldSong.audioFilename)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` },
          }).catch(() => {});
        }
        onUpdateSongs((prev) =>
          prev.map((s) =>
            s.id === replaceTargetSongId
              ? { ...s, audioFilename: next.audioFilename, audioUrl: next.audioUrl }
              : s
          )
        );
      }
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Failed to replace audio file.');
    } finally {
      setUploadingAudio(false);
      setReplaceTargetSongId(null);
      if (replaceAudioRef.current) replaceAudioRef.current.value = '';
    }
  };

  const handleUploadArtwork = async (file: File) => {
    if (!artworkTargetSongId) return;
    setAudioError(null);
    setUploadingAudio(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/heart-gallery/artwork/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Artwork upload failed.');
      }

      const oldSong = songs.find((s) => s.id === artworkTargetSongId);
      if (oldSong?.artworkFilename) {
        fetch(`/api/admin/heart-gallery/media/${encodeURIComponent(oldSong.artworkFilename)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        }).catch(() => {});
      }

      onUpdateSongs((prev) =>
        prev.map((s) =>
          s.id === artworkTargetSongId
            ? {
                ...s,
                artworkFilename: data.artworkFilename,
                artworkUrl: data.artworkUrl,
              }
            : s
        )
      );
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Artwork upload failed.');
    } finally {
      setUploadingAudio(false);
      setArtworkTargetSongId(null);
      if (artworkUploadRef.current) artworkUploadRef.current.value = '';
    }
  };

  const handleDeleteSong = (song: HeartSongItem) => {
    if (previewingSongId === song.id && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingSongId(null);
    }
    if (song.audioFilename) {
      fetch(`/api/admin/heart-gallery/audio/${encodeURIComponent(song.audioFilename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    if (song.artworkFilename) {
      fetch(`/api/admin/heart-gallery/media/${encodeURIComponent(song.artworkFilename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }

    onUpdateSongs((prev) => prev.filter((s) => s.id !== song.id));
    onUpdatePlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        songIds: pl.songIds.filter((id) => id !== song.id),
      }))
    );
    setSelectedLibrarySongIds((prev) => prev.filter((id) => id !== song.id));
  };

  const handleToggleSongPreview = async (song: HeartSongItem) => {
    if (previewingSongId === song.id && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingSongId(null);
      return;
    }

    setAudioError(null);
    if (previewAudioRef.current) previewAudioRef.current.pause();
    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current);
      previewBlobRef.current = null;
    }

    try {
      const res = await fetch(song.audioUrl, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Audio unavailable');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      previewBlobRef.current = url;
      const audio = new Audio(url);
      audio.onended = () => setPreviewingSongId(null);
      audio.onerror = () => {
        setPreviewingSongId(null);
        setAudioError(`Could not preview "${song.title}".`);
      };
      previewAudioRef.current = audio;
      await audio.play();
      setPreviewingSongId(song.id);
    } catch {
      setAudioError(`Could not preview "${song.title}".`);
      setPreviewingSongId(null);
    }
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    const id = `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onUpdatePlaylists((prev) => [...prev, { id, name: trimmed, songIds: [] }]);
    setSelectedPlaylistId(id);
    setNewPlaylistName('');
  };

  const handleDeletePlaylist = (playlistId: string) => {
    if (playlists.length <= 1) return;
    const remaining = playlists.filter((p) => p.id !== playlistId);
    onUpdatePlaylists(() => remaining);
    if (defaultPlaylistId === playlistId && remaining[0]) {
      onSetDefaultPlaylistId(remaining[0].id);
    }
    if (selectedPlaylistId === playlistId && remaining[0]) {
      setSelectedPlaylistId(remaining[0].id);
    }
  };

  const handleAddSelectedSongsToPlaylist = () => {
    if (!activePlaylist || selectedLibrarySongIds.length === 0) return;
    onUpdatePlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== activePlaylist.id) return pl;
        const existing = new Set(pl.songIds);
        const toAdd = selectedLibrarySongIds.filter((id) => !existing.has(id));
        return { ...pl, songIds: [...pl.songIds, ...toAdd] };
      })
    );
    setSelectedLibrarySongIds([]);
  };

  const movePlaylistTrack = (fromIdx: number, toIdx: number) => {
    if (!activePlaylist) return;
    const len = activePlaylist.songIds.length;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= len || toIdx >= len) return;

    onUpdatePlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== activePlaylist.id) return pl;
        const next = [...pl.songIds];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return { ...pl, songIds: next };
      })
    );
  };

  return (
    <div className="space-y-6">
      <input
        ref={multiAudioRef}
        type="file"
        multiple
        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleMultiAudioUpload(e.target.files);
        }}
      />
      <input
        ref={replaceAudioRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleReplaceSongAudio(file);
        }}
      />
      <input
        ref={artworkUploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadArtwork(file);
        }}
      />

      {/* Upload Multiple Songs Dropzone */}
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
            void handleMultiAudioUpload(e.dataTransfer.files);
          }
        }}
        className={`rounded-2xl border border-dashed p-7 text-center transition-colors ${
          dropzoneActive
            ? 'border-[#96763E] bg-[#F3EBDD]/70'
            : 'border-[#C6A46A]/55 bg-[#FFFEFA]'
        }`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FAF7F0] text-[#96763E]">
          <Upload className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 font-serif text-xl font-medium text-[#493C32]">
          Upload Songs to My Heart Gallery
        </h3>
        <p className="mx-auto mt-1 max-w-xl text-sm text-[#726155]">
          Select or drag multiple MP3, WAV, OGG, or M4A files at once. Please upload only personal
          or licensed music files you are legally entitled to use.
        </p>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => multiAudioRef.current?.click()}
            disabled={uploadingAudio}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#493C32] px-6 py-2.5 text-xs font-medium text-[#FAF7F0] transition-colors hover:bg-[#3A2F27] disabled:opacity-60"
          >
            <Music className="h-4 w-4" aria-hidden="true" />
            <span>{uploadingAudio ? 'Uploading Songs...' : 'Upload Multiple Songs'}</span>
          </button>
        </div>

        {audioError && <p className="mt-3 text-xs text-[#7F2D2D]">{audioError}</p>}
      </div>

      {/* Playlists Manager */}
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6A46A]/25 pb-4">
          <div className="flex items-center gap-2">
            <ListMusic className="h-5 w-5 text-[#96763E]" aria-hidden="true" />
            <div>
              <h3 className="font-serif text-xl font-medium text-[#493C32]">
                Playlists ({playlists.length})
              </h3>
              <p className="text-xs text-[#726155]">
                Create multiple playlists, rename or delete them, pick the default playlist, and
                reorder tracks.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreatePlaylist} className="flex items-center gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name"
              className="rounded-full border border-[#C6A46A]/45 bg-[#FAF7F0] px-3.5 py-2 text-xs text-[#493C32]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#493C32] px-4 py-1.5 text-xs font-medium text-[#FAF7F0] hover:bg-[#3A2F27]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create</span>
            </button>
          </form>
        </div>

        {/* Playlist Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {playlists.map((pl) => {
            const isSelected = activePlaylist?.id === pl.id;
            const isDefault = defaultPlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => setSelectedPlaylistId(pl.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-[#493C32] bg-[#493C32] text-[#FAF7F0]'
                    : 'border-[#C6A46A]/45 bg-[#FAF7F0] text-[#493C32] hover:bg-[#F3EBDD]'
                }`}
              >
                {isDefault && <Star className="h-3 w-3 text-[#C6A46A]" aria-hidden="true" />}
                <span>{pl.name}</span>
                <span className="opacity-75">
                  ({pl.songIds.filter((id) => songMap.has(id)).length})
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Playlist Editor */}
        {activePlaylist && (
          <div className="mt-5 rounded-xl border border-[#C6A46A]/30 bg-[#FAF7F0] p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#C6A46A]/20 pb-4">
              <div className="min-w-[220px] flex-1">
                <label className="block text-[11px] font-medium tracking-wider text-[#726155] uppercase">
                  Playlist Name
                </label>
                <input
                  type="text"
                  value={activePlaylist.name}
                  onChange={(e) =>
                    onUpdatePlaylists((prev) =>
                      prev.map((pl) =>
                        pl.id === activePlaylist.id ? { ...pl, name: e.target.value } : pl
                      )
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-[#C6A46A]/40 bg-[#FFFEFA] px-3.5 py-2 text-sm text-[#493C32]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {defaultPlaylistId === activePlaylist.id ? (
                  <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FFFEFA] px-3.5 py-1.5 text-xs font-medium text-[#96763E]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Default Playlist</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSetDefaultPlaylistId(activePlaylist.id)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#C6A46A]/55 bg-[#FFFEFA] px-3.5 py-1.5 text-xs font-medium text-[#493C32] hover:bg-[#F3EBDD]"
                  >
                    <Star className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                    <span>Set as Default</span>
                  </button>
                )}

                {playlists.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeletePlaylist(activePlaylist.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] px-3.5 py-1.5 text-xs font-medium text-[#7F2D2D] hover:bg-[#FAEAEA]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete Playlist</span>
                  </button>
                )}
              </div>
            </div>

            {/* Playlist Tracks (Reorderable) */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium tracking-wider text-[#726155] uppercase">
                Tracks in &ldquo;{activePlaylist.name}&rdquo; (drag or use arrows to reorder)
              </p>

              {activePlaylist.songIds.filter((id) => songMap.has(id)).length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#C6A46A]/35 bg-[#FFFEFA] py-6 text-center text-xs italic text-[#726155]">
                  No tracks in this playlist yet. Select songs from the Music Library below to add
                  them.
                </p>
              ) : (
                <div className="space-y-2">
                  {activePlaylist.songIds.map((songId, idx) => {
                    const song = songMap.get(songId);
                    if (!song) return null;
                    const isDropTarget = dragOverTrackIdx === idx && dragTrackIdx !== idx;
                    return (
                      <div
                        key={`${songId}-${idx}`}
                        draggable
                        onDragStart={() => setDragTrackIdx(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverTrackIdx(idx);
                        }}
                        onDragLeave={() => setDragOverTrackIdx(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragTrackIdx !== null) movePlaylistTrack(dragTrackIdx, idx);
                          setDragTrackIdx(null);
                          setDragOverTrackIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragTrackIdx(null);
                          setDragOverTrackIdx(null);
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl border bg-[#FFFEFA] px-3 py-2 ${
                          isDropTarget
                            ? 'border-[#96763E] ring-2 ring-[#C6A46A]/45'
                            : 'border-[#C6A46A]/30'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <GripVertical
                            className="h-4 w-4 shrink-0 text-[#96763E]"
                            aria-hidden="true"
                          />
                          <span className="w-5 shrink-0 text-xs text-[#726155] tabular-nums">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#493C32]">
                              {song.title}
                            </p>
                            {song.artist && (
                              <p className="truncate text-xs text-[#726155]">{song.artist}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePlaylistTrack(idx, idx - 1)}
                            aria-label="Move track up"
                            className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-full border border-[#C6A46A]/35 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activePlaylist.songIds.length - 1}
                            onClick={() => movePlaylistTrack(idx, idx + 1)}
                            aria-label="Move track down"
                            className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-full border border-[#C6A46A]/35 text-[#493C32] hover:bg-[#F3EBDD] disabled:opacity-40"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePlaylists((prev) =>
                                prev.map((pl) =>
                                  pl.id === activePlaylist.id
                                    ? {
                                        ...pl,
                                        songIds: pl.songIds.filter((_, i) => i !== idx),
                                      }
                                    : pl
                                )
                              )
                            }
                            aria-label="Remove from playlist"
                            className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Music Library: Edit Title, Artist, Artwork, Replace Audio, Multi-Add to Playlist */}
      <div className="rounded-2xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6A46A]/20 pb-4">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#493C32]">
              Music Library ({songs.length})
            </h3>
            <p className="text-xs text-[#726155]">
              Edit song titles, artist names, album artwork, replace audio files, or select multiple
              songs to add to the active playlist.
            </p>
          </div>

          {activePlaylist && selectedLibrarySongIds.length > 0 && (
            <button
              type="button"
              onClick={handleAddSelectedSongsToPlaylist}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#493C32] px-4 py-1.5 text-xs font-medium text-[#FAF7F0] hover:bg-[#3A2F27]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Add {selectedLibrarySongIds.length} to &ldquo;{activePlaylist.name}&rdquo;
              </span>
            </button>
          )}
        </div>

        {songs.length === 0 ? (
          <div className="py-10 text-center">
            <p className="font-serif text-lg italic text-[#726155]">
              No songs uploaded yet. Upload MP3 or audio files above to build your playlists.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {songs.map((song) => {
              const isChecked = selectedLibrarySongIds.includes(song.id);
              const inActivePlaylist = activePlaylist?.songIds.includes(song.id) ?? false;
              const isPreviewing = previewingSongId === song.id;

              return (
                <div
                  key={song.id}
                  className="flex flex-col gap-4 rounded-xl border border-[#C6A46A]/35 bg-[#FAF7F0] p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedLibrarySongIds((prev) => [...prev, song.id]);
                        } else {
                          setSelectedLibrarySongIds((prev) => prev.filter((id) => id !== song.id));
                        }
                      }}
                      aria-label={`Select ${song.title}`}
                      className="h-4 w-4 accent-[#96763E]"
                    />

                    {/* Album Artwork Thumbnail */}
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#C6A46A]/40 bg-[#FFFEFA]">
                      {song.artworkUrl ? (
                        <SecurePrivateImage
                          mediaUrl={song.artworkUrl}
                          token={authToken}
                          alt={song.title}
                          className="max-h-full max-w-full"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <Music className="h-6 w-6 text-[#96763E]" aria-hidden="true" />
                      )}
                    </div>
                  </div>

                  {/* Title & Artist Fields */}
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-medium tracking-wider text-[#726155] uppercase">
                        Song Title
                      </label>
                      <input
                        type="text"
                        value={song.title}
                        onChange={(e) =>
                          onUpdateSongs((prev) =>
                            prev.map((s) =>
                              s.id === song.id ? { ...s, title: e.target.value } : s
                            )
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-[#C6A46A]/40 bg-[#FFFEFA] px-3 py-1.5 text-sm text-[#493C32]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium tracking-wider text-[#726155] uppercase">
                        Artist Name
                      </label>
                      <input
                        type="text"
                        value={song.artist}
                        onChange={(e) =>
                          onUpdateSongs((prev) =>
                            prev.map((s) =>
                              s.id === song.id ? { ...s, artist: e.target.value } : s
                            )
                          )
                        }
                        placeholder="Artist name"
                        className="mt-1 w-full rounded-lg border border-[#C6A46A]/40 bg-[#FFFEFA] px-3 py-1.5 text-sm text-[#493C32]"
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleSongPreview(song)}
                      aria-label={isPreviewing ? `Pause ${song.title}` : `Preview ${song.title}`}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD]"
                    >
                      {isPreviewing ? (
                        <Pause className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setArtworkTargetSongId(song.id);
                        artworkUploadRef.current?.click();
                      }}
                      disabled={uploadingAudio}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] px-3 py-1 text-xs font-medium text-[#493C32] hover:bg-[#F3EBDD]"
                    >
                      <ImageIcon className="h-3 w-3 text-[#96763E]" aria-hidden="true" />
                      <span>Artwork</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setReplaceTargetSongId(song.id);
                        replaceAudioRef.current?.click();
                      }}
                      disabled={uploadingAudio}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] px-3 py-1 text-xs font-medium text-[#493C32] hover:bg-[#F3EBDD]"
                    >
                      <RefreshCw className="h-3 w-3 text-[#96763E]" aria-hidden="true" />
                      <span>Replace Audio</span>
                    </button>

                    {activePlaylist && !inActivePlaylist && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePlaylists((prev) =>
                            prev.map((pl) =>
                              pl.id === activePlaylist.id
                                ? { ...pl, songIds: [...pl.songIds, song.id] }
                                : pl
                            )
                          )
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] px-3 py-1 text-xs font-medium text-[#493C32] hover:bg-[#F3EBDD]"
                      >
                        <Plus className="h-3 w-3 text-[#96763E]" aria-hidden="true" />
                        <span>Add to Playlist</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteSong(song)}
                      aria-label={`Delete ${song.title}`}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[#B95B5B]/35 bg-[#FDF4F4] text-[#7F2D2D] hover:bg-[#FAEAEA]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
