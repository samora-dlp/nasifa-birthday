import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  ListMusic,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { HeartPlaylistItem, HeartSongItem } from '../types/heartGallery';
import { SecurePrivateImage } from './SecurePrivateImage';

type RepeatMode = 'all' | 'one' | 'off';

interface HeartMusicPlayerProps {
  songs: HeartSongItem[];
  playlists: HeartPlaylistItem[];
  defaultPlaylistId: string;
  token?: string | null;
  onUserPlayStart?: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const HeartMusicPlayer: React.FC<HeartMusicPlayerProps> = ({
  songs,
  playlists,
  defaultPlaylistId,
  token,
  onUserPlayStart,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedUrlRef = useRef<string | null>(null);
  const errorStreakRef = useRef<number>(0);

  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(defaultPlaylistId);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false); // Never autoplay before user interaction
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [volume, setVolume] = useState<number>(0.65);
  const [muted, setMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [showPlaylistDrawer, setShowPlaylistDrawer] = useState<boolean>(true);
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [loadingAudio, setLoadingAudio] = useState<boolean>(false);
  const [playerNotice, setPlayerNotice] = useState<string | null>(null);

  useEffect(() => {
    if (playlists.some((p) => p.id === defaultPlaylistId)) {
      setSelectedPlaylistId(defaultPlaylistId);
    } else if (playlists[0]) {
      setSelectedPlaylistId(playlists[0].id);
    }
  }, [defaultPlaylistId, playlists]);

  const songMap = useMemo(() => {
    const map = new Map<string, HeartSongItem>();
    for (const s of songs) {
      map.set(s.id, s);
    }
    return map;
  }, [songs]);

  const activePlaylist = useMemo(() => {
    return playlists.find((p) => p.id === selectedPlaylistId) || playlists[0] || null;
  }, [playlists, selectedPlaylistId]);

  const activeTracks = useMemo(() => {
    if (!activePlaylist) return songs;
    const mapped = activePlaylist.songIds
      .map((id) => songMap.get(id))
      .filter((s): s is HeartSongItem => Boolean(s));
    return mapped.length > 0 ? mapped : activePlaylist.songIds.length === 0 ? [] : mapped;
  }, [activePlaylist, songMap, songs]);

  useEffect(() => {
    if (currentTrackIndex >= activeTracks.length) {
      setCurrentTrackIndex(0);
    }
  }, [activeTracks.length, currentTrackIndex]);

  const currentSong = activeTracks[currentTrackIndex] || null;

  // Fetch audio securely into a revocable Blob URL whenever currentSong changes
  useEffect(() => {
    let active = true;
    if (loadedUrlRef.current) {
      URL.revokeObjectURL(loadedUrlRef.current);
      loadedUrlRef.current = null;
    }
    setAudioBlobUrl(null);
    setCurrentTime(0);
    setDuration(0);

    if (!currentSong) return;

    setLoadingAudio(true);
    const headers: Record<string, string> = {};
    if (token && token !== 'cookie-session') {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch(currentSong.audioUrl, {
      headers,
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Audio unavailable');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        const url = URL.createObjectURL(blob);
        loadedUrlRef.current = url;
        setAudioBlobUrl(url);
        setLoadingAudio(false);
        setPlayerNotice(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadingAudio(false);
        handleTrackFailure(currentSong.title);
      });

    return () => {
      active = false;
      if (loadedUrlRef.current) {
        URL.revokeObjectURL(loadedUrlRef.current);
        loadedUrlRef.current = null;
      }
    };
  }, [currentSong?.id, currentSong?.audioUrl, token]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioBlobUrl) return;
    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, audioBlobUrl]);

  const handleTrackFailure = (songTitle: string) => {
    errorStreakRef.current += 1;
    if (activeTracks.length > 1 && errorStreakRef.current < activeTracks.length) {
      setPlayerNotice(`Could not load "${songTitle}". Skipping to next song.`);
      window.setTimeout(() => {
        setCurrentTrackIndex((prev) => (prev + 1) % activeTracks.length);
      }, 900);
    } else {
      setPlayerNotice(`Unable to play "${songTitle}" right now.`);
      setIsPlaying(false);
    }
  };

  const handleSelectPlaylist = (playlistId: string) => {
    setSelectedPlaylistId(playlistId);
    setCurrentTrackIndex(0);
    setCurrentTime(0);
    setPlayerNotice(null);
    errorStreakRef.current = 0;
  };

  const pickNextIndex = (direction: 1 | -1): number => {
    if (activeTracks.length === 0) return 0;
    if (activeTracks.length === 1) return 0;
    if (shuffle) {
      let next = Math.floor(Math.random() * activeTracks.length);
      if (next === currentTrackIndex) {
        next = (currentTrackIndex + 1) % activeTracks.length;
      }
      return next;
    }
    return (currentTrackIndex + direction + activeTracks.length) % activeTracks.length;
  };

  const handleNext = (fromEnded = false) => {
    if (activeTracks.length === 0) return;
    errorStreakRef.current = 0;
    if (fromEnded && repeatMode === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      return;
    }
    if (fromEnded && repeatMode === 'off' && !shuffle && currentTrackIndex === activeTracks.length - 1) {
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }
    setCurrentTrackIndex(pickNextIndex(1));
  };

  const handlePrevious = () => {
    if (activeTracks.length === 0) return;
    errorStreakRef.current = 0;
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    setCurrentTrackIndex(pickNextIndex(-1));
  };

  const handleTogglePlay = () => {
    if (!currentSong) return;
    errorStreakRef.current = 0;
    if (!isPlaying) {
      onUserPlayStart?.();
    }
    setIsPlaying((prev) => !prev);
  };

  const handleSelectTrack = (idx: number) => {
    errorStreakRef.current = 0;
    setPlayerNotice(null);
    onUserPlayStart?.();
    if (idx === currentTrackIndex) {
      setIsPlaying((prev) => !prev);
    } else {
      setCurrentTrackIndex(idx);
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const cycleRepeatMode = () => {
    setRepeatMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'));
  };

  if (songs.length === 0) {
    return null;
  }

  return (
    <div className="mx-auto mb-10 max-w-4xl overflow-hidden rounded-2xl border border-[#C6A46A]/45 bg-[#FFFEFA] shadow-sm">
      {audioBlobUrl && (
        <audio
          ref={audioRef}
          src={audioBlobUrl}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            errorStreakRef.current = 0;
            setDuration(e.currentTarget.duration || 0);
          }}
          onEnded={() => handleNext(true)}
          onError={() => currentSong && handleTrackFailure(currentSong.title)}
          className="hidden"
        />
      )}

      {/* Playlist Selector Bar */}
      {playlists.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C6A46A]/25 bg-[#FAF7F0]/80 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <ListMusic className="h-4 w-4 text-[#96763E]" aria-hidden="true" />
            <span className="text-xs font-medium tracking-wider text-[#726155] uppercase">
              Playlists:
            </span>
            {playlists.map((pl) => {
              const active = activePlaylist?.id === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleSelectPlaylist(pl.id)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#493C32] text-[#FAF7F0]'
                      : 'border border-[#C6A46A]/40 bg-[#FFFEFA] text-[#493C32] hover:bg-[#F3EBDD]'
                  }`}
                >
                  {pl.name} ({pl.songIds.filter((id) => songMap.has(id)).length})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowPlaylistDrawer((prev) => !prev)}
            className="text-xs font-medium text-[#96763E] underline-offset-2 hover:underline"
          >
            {showPlaylistDrawer ? 'Hide Tracks' : `Show Tracks (${activeTracks.length})`}
          </button>
        </div>
      )}

      {/* Main Player Controls */}
      <div className="p-5 sm:p-6">
        {currentSong ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* Album Artwork */}
            <div className="mx-auto flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#C6A46A]/45 bg-[#F3EBDD] shadow-xs sm:mx-0">
              {currentSong.artworkUrl ? (
                <SecurePrivateImage
                  mediaUrl={currentSong.artworkUrl}
                  token={token}
                  alt={currentSong.title}
                  loading="eager"
                  className="max-h-full max-w-full"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <Disc3
                  className={`h-10 w-10 text-[#96763E] ${isPlaying ? 'animate-spin' : ''}`}
                  style={isPlaying ? { animationDuration: '6s' } : undefined}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Song Details, Progress & Controls */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-center sm:text-left">
                <div className="min-w-0 flex-1">
                  <h4 className="truncate font-serif text-xl font-medium text-[#493C32]">
                    {currentSong.title}
                  </h4>
                  <p className="truncate text-xs text-[#726155]">
                    {currentSong.artist || 'Our Private Playlist'}
                    {loadingAudio ? ' · Preparing audio...' : ''}
                  </p>
                </div>
                <span className="mx-auto text-xs text-[#726155] tabular-nums sm:mx-0">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-3">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={handleSeek}
                  disabled={!duration}
                  aria-label="Song progress"
                  className="h-1.5 w-full cursor-pointer accent-[#C6A46A]"
                />
              </div>

              {/* Controls Row */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShuffle((prev) => !prev)}
                    aria-label="Toggle shuffle"
                    aria-pressed={shuffle}
                    title={shuffle ? 'Shuffle On' : 'Shuffle Off'}
                    className={`inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border transition-colors ${
                      shuffle
                        ? 'border-[#96763E] bg-[#F3EBDD] text-[#493C32]'
                        : 'border-transparent text-[#726155] hover:bg-[#FAF7F0]'
                    }`}
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handlePrevious}
                    aria-label="Previous song"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
                  >
                    <SkipBack className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause song' : 'Play song'}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#493C32] text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#3A2F27]"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNext(false)}
                    aria-label="Next song"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-[#493C32] transition-colors hover:bg-[#F3EBDD]"
                  >
                    <SkipForward className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleRepeatMode}
                    aria-label={`Repeat mode: ${repeatMode}`}
                    title={
                      repeatMode === 'one'
                        ? 'Repeat One'
                        : repeatMode === 'all'
                          ? 'Repeat All'
                          : 'Repeat Off'
                    }
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
                      repeatMode !== 'off'
                        ? 'border-[#96763E] bg-[#F3EBDD] text-[#493C32]'
                        : 'border-transparent text-[#726155] hover:bg-[#FAF7F0]'
                    }`}
                  >
                    {repeatMode === 'one' ? (
                      <Repeat1 className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
                    ) : (
                      <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {repeatMode === 'one' ? 'One' : repeatMode === 'all' ? 'All' : 'Off'}
                    </span>
                  </button>
                </div>

                {/* Volume Slider */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#726155] hover:bg-[#FAF7F0]"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-[#96763E]" aria-hidden="true" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setMuted(false);
                      setVolume(parseFloat(e.target.value));
                    }}
                    aria-label="Playlist volume"
                    className="h-1.5 w-20 cursor-pointer accent-[#C6A46A] sm:w-24"
                  />
                </div>
              </div>

              {playerNotice && (
                <p role="status" className="mt-2.5 text-xs text-[#96763E]">
                  {playerNotice}
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="py-3 text-center text-sm italic text-[#726155]">
            This playlist does not have any songs yet.
          </p>
        )}
      </div>

      {/* Playlist Tracklist Display */}
      {showPlaylistDrawer && activeTracks.length > 0 && (
        <div className="max-h-60 divide-y divide-[#C6A46A]/15 overflow-y-auto border-t border-[#C6A46A]/25 bg-[#FAF7F0]/55">
          {activeTracks.map((song, idx) => {
            const active = idx === currentTrackIndex;
            return (
              <button
                key={`${song.id}-${idx}`}
                type="button"
                onClick={() => handleSelectTrack(idx)}
                className={`flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors ${
                  active ? 'bg-[#F3EBDD]/90 text-[#493C32]' : 'text-[#493C32]/85 hover:bg-[#F3EBDD]/45'
                }`}
              >
                <span className="w-5 shrink-0 text-center text-xs text-[#96763E] tabular-nums">
                  {active && isPlaying ? '♪' : idx + 1}
                </span>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#C6A46A]/35 bg-[#FFFEFA]">
                  {song.artworkUrl ? (
                    <SecurePrivateImage
                      mediaUrl={song.artworkUrl}
                      token={token}
                      alt={song.title}
                      className="max-h-full max-w-full"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <Music className="h-4 w-4 text-[#96763E]" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${active ? 'font-semibold' : 'font-medium'}`}>
                    {song.title}
                  </p>
                  {song.artist && <p className="truncate text-xs text-[#726155]">{song.artist}</p>}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
