import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

interface MusicPlayerProps {
  trackTitle: string;
  enabled: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  volume: number;
  onVolumeChange: (val: number) => void;
}

/**
 * Plays the configured `audioSrc` (e.g., an uploaded MP3 such as "Tomake Chai" or `/assets/music/romantic.mp3`).
 * If no valid audio file exists or `audioSrc` is empty, gracefully falls back to a warm Web Audio API
 * romantic ambient piano/harp progression so controls always work seamlessly.
 */
export const useRomanticAudio = (
  audioSrc: string,
  enabled: boolean,
  isPlaying: boolean,
  volume: number
) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [useSynthFallback, setUseSynthFallback] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const schedulerRef = useRef<number | null>(null);

  useEffect(() => {
    setUseSynthFallback(false);

    if (!audioSrc || !audioSrc.trim()) {
      setUseSynthFallback(true);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      return;
    }

    const audio = new Audio(audioSrc);
    audio.loop = true;
    audio.preload = 'none';
    audio.volume = volume;

    const handleError = () => {
      setUseSynthFallback(true);
    };

    audio.addEventListener('error', handleError);
    audioRef.current = audio;

    fetch(audioSrc, { method: 'HEAD' })
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html')) {
          setUseSynthFallback(true);
        }
      })
      .catch(() => {
        setUseSynthFallback(true);
      });

    return () => {
      audio.removeEventListener('error', handleError);
      audio.pause();
      audioRef.current = null;
    };
  }, [audioSrc]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        volume * 0.16,
        audioCtxRef.current.currentTime,
        0.08
      );
    }
  }, [volume]);

  useEffect(() => {
    const stopSynth = () => {
      if (schedulerRef.current !== null) {
        window.clearInterval(schedulerRef.current);
        schedulerRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
        audioCtxRef.current.suspend().catch(() => {});
      }
    };

    if (!isPlaying || !enabled) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      stopSynth();
      return;
    }

    if (!useSynthFallback && audioRef.current) {
      audioRef.current.play().catch(() => {
        setUseSynthFallback(true);
      });
      return;
    }

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioCtxRef.current) {
      const ctx = new AudioContextClass();
      const master = ctx.createGain();
      master.gain.value = volume * 0.16;
      master.connect(ctx.destination);
      audioCtxRef.current = ctx;
      masterGainRef.current = master;
    }

    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const progression = [
      [174.61, 220.0, 261.63, 329.63, 440.0],
      [146.83, 220.0, 261.63, 329.63, 392.0],
      [116.54, 174.61, 220.0, 293.66, 349.23],
      [130.81, 174.61, 261.63, 293.66, 392.0],
    ];

    let step = 0;

    const playSoftNote = (freq: number, startOffset: number, duration: number) => {
      if (!ctx || !master) return;
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.08;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.32, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      env.connect(master);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.05);
      overtone.stop(now + duration + 0.05);
    };

    const triggerBar = () => {
      const chord = progression[step % progression.length];
      chord.forEach((freq, idx) => {
        playSoftNote(freq, idx * 0.48, 2.8);
      });
      step += 1;
    };

    triggerBar();
    schedulerRef.current = window.setInterval(triggerBar, 2800);

    return () => {
      stopSynth();
    };
  }, [isPlaying, enabled, useSynthFallback, audioSrc]);

  useEffect(() => {
    return () => {
      if (schedulerRef.current !== null) {
        window.clearInterval(schedulerRef.current);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);
};

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  trackTitle,
  enabled,
  isPlaying,
  onTogglePlay,
  volume,
  onVolumeChange,
}) => {
  const [showVolume, setShowVolume] = useState(false);

  if (!enabled) return null;

  return (
    <div className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#C6A46A]/45 bg-[#FFFEFA] px-3.5 py-1.5 text-xs font-medium text-[#493C32] shadow-xs transition-colors duration-200 hover:border-[#C6A46A] hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] whitespace-nowrap shrink-0"
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
        ) : (
          <Play className="h-3.5 w-3.5 text-[#96763E]" aria-hidden="true" />
        )}
        <span>{isPlaying ? 'Music On' : 'Play Music'}</span>
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setShowVolume((prev) => !prev)}
          aria-label="Adjust music volume"
          aria-expanded={showVolume}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[#C6A46A]/35 bg-[#FFFEFA] text-[#493C32] transition-colors duration-200 hover:border-[#C6A46A] hover:bg-[#F3EBDD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E]"
        >
          {volume === 0 ? (
            <VolumeX className="h-4 w-4 text-[#726155]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#96763E]" aria-hidden="true" />
          )}
        </button>

        {showVolume && (
          <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-[#C6A46A]/40 bg-[#FFFEFA] p-3.5 shadow-lg">
            {trackTitle && (
              <p className="mb-2.5 truncate border-b border-[#C6A46A]/20 pb-2 text-xs font-medium text-[#493C32]">
                {trackTitle}
              </p>
            )}
            <div className="mb-1.5 flex items-center justify-between text-xs text-[#726155]">
              <span>Volume</span>
              <span className="tabular-nums">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label="Music volume slider"
              className="h-1.5 w-full cursor-pointer accent-[#C6A46A]"
            />
          </div>
        )}
      </div>
    </div>
  );
};
