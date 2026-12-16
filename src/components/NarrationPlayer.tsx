import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MessageCircleIcon, MessageCircleOff, Pause, Play, Volume2 } from 'lucide-react';
import type { NarrationTrackEntry } from '../hooks/useNarrationManifest';
import { trackEvent } from '../utils/analytics';
import { assetUrl } from '../utils/assetUrl';
import { useCompanionState } from '../hooks/useCompanionState';
import { getSharedYTPlayer } from '../utils/ytapi';

const NARRATION_CLAIM_EVENT = 'tg-narration-claim';
export const NARRATION_DUCK_EVENT = 'tg-narration-duck';

const activePlayers = new Set<string>();

function notifyDuck(playerId: string, active: boolean) {
  if (typeof window === 'undefined') return;
  if (active) activePlayers.add(playerId);
  else activePlayers.delete(playerId);

  window.dispatchEvent(
    new CustomEvent(NARRATION_DUCK_EVENT, {
      detail: { active: activePlayers.size > 0 },
    })
  );
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface NarrationPlayerProps {
  trackId: string;
  track: NarrationTrackEntry | null;
  label?: string;
}

const SPEED_STEPS = [1, 1.15, 1.3, 1.5, 2] as const;

export function NarrationPlayer({ trackId, track, label = 'Narration' }: NarrationPlayerProps) {
  const instanceId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playPauseBtnRef = useRef<HTMLButtonElement | null>(null);
  const {
    state: { narrationAutoPlay: autoPlay, narrationSpeed: speed },
    setNarrationAutoPlay: setAutoPlay,
    setNarrationSpeed: setSpeed,
  } = useCompanionState()

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(track?.duration ?? 0);
  const [loadError, setLoadError] = useState(false);

  const handleCycleSpeed = useCallback(() => {
    const speedIdx = SPEED_STEPS.findIndex((step) => speed <= step);
    const nextSpeedIdx = (speedIdx + 1) % SPEED_STEPS.length;
    const nextSpeed = SPEED_STEPS[nextSpeedIdx];
    setSpeed(nextSpeed);
  }, [speed, setSpeed]);

  // Lower ambient volume during audio narration
  const [originalAmbientVolume, setOriginalAmbientVolume] = useState<number | null>(null)
  useEffect(() => {
    // Reset ambient volume when changing trackId to follow changes from user
    // TODO this is not ideally set and we should better follow user interactions
    setOriginalAmbientVolume(null)
  }, [trackId])
  useEffect(() => {
    const ytPlayer = getSharedYTPlayer()
    if (!ytPlayer) return;
    setOriginalAmbientVolume(prev => prev === null ? ytPlayer.getVolume() : prev);
    if (isPlaying) {
      ytPlayer.setVolume(Math.max(ytPlayer.getVolume(), 25));
    } else {
      ytPlayer.setVolume(Math.min(originalAmbientVolume, 100));
    }
  }, [isPlaying]);

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    setIsPlaying(false);
    notifyDuck(instanceId, false);
  }, [instanceId]);

  const handlePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      stopPlayback();
      return;
    }

    window.dispatchEvent(new CustomEvent(NARRATION_CLAIM_EVENT, { detail: { id: instanceId } }));
    audio.playbackRate = speed;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        notifyDuck(instanceId, true);
        trackEvent('narration-play', { trackId });
      })
      .catch((err) => {
        setIsPlaying(false);
        if (err.name === 'NotAllowedError') {
          // Happens when trying to play while user has not interacted yet
          // Defer to first click anywhere
          document.addEventListener('click', () => {
            if (!isPlaying) {
              handlePlayPause();
            }
          }, { once: true })
        } else {
          notifyDuck(instanceId, false);
          setLoadError(true);
        }
      });
  };

  const startAutoPlay = () => {
    if (!isPlaying) {
      handlePlayPause();
    }
  }

  const handleToggleAutoPlay = useCallback(() => {
    setAutoPlay(!autoPlay);
    if (!autoPlay && !isPlaying) {
      handlePlayPause()
    }
  }, [autoPlay, setAutoPlay, isPlaying, setIsPlaying])

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(track?.duration ?? 0);
    setLoadError(false);
    notifyDuck(instanceId, false);
  }, [trackId, track?.duration, instanceId]);

  useEffect(() => {
    const onClaim = (e: Event) => {
      const detail = (e as CustomEvent<{ id: string }>).detail;
      if (detail?.id && detail.id !== instanceId && isPlaying) {
        stopPlayback();
      }
    };
    window.addEventListener(NARRATION_CLAIM_EVENT, onClaim);
    return () => {
      window.removeEventListener(NARRATION_CLAIM_EVENT, onClaim);
      notifyDuck(instanceId, false);
    };
  }, [instanceId, isPlaying, stopPlayback]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  if (!track || loadError) {
    return null;
  }

  const audioSrc = assetUrl(`journal-assets/audio/${track.file}`);

  const handleSeek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const effectiveDuration = duration > 0 ? duration : 0;

  return (
    <div className="rounded-md border border-white/12 bg-[#14161b] px-3 py-2 flex items-center gap-3">
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        onCanPlay={() => {
          if (autoPlay) {
            startAutoPlay()
          }
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          notifyDuck(instanceId, false);
        }}
        onPause={() => {
          setIsPlaying(false);
          notifyDuck(instanceId, false);
        }}
        onError={() => {
          setIsPlaying(false);
          notifyDuck(instanceId, false);
          setLoadError(true);
        }}
      />

      <button
        type="button"
        ref={playPauseBtnRef}
        onClick={handlePlayPause}
        aria-label={isPlaying ? `Mettre en pause — ${label}` : `Écouter — ${label}`}
        className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
          isPlaying
            ? 'bg-[#d4a359] text-[#14161a] hover:bg-[#e2b874]'
            : 'border border-white/15 bg-[#1f2229] text-[#e2b874] hover:border-[#d4a359]'
        }`}
      >
        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>

      <div className="min-w-0 flex-1 flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ede7dc] whitespace-nowrap shrink-0">
          <Volume2 className="w-3.5 h-3.5 text-[#d4a359]" />
          <span>{label}</span>
        </span>

        <input
          type="range"
          min={0}
          max={effectiveDuration || 1}
          step={0.1}
          value={Math.min(currentTime, effectiveDuration || 1)}
          disabled={effectiveDuration === 0}
          onChange={(e) => handleSeek(Number(e.target.value))}
          aria-label="Position dans la narration"
          className="flex-1 min-w-0 accent-[#d4a359] cursor-pointer disabled:opacity-40"
        />

        <span className="text-[11px] font-mono-num text-[#9c9489] whitespace-nowrap shrink-0">
          {formatTime(currentTime)}
          {effectiveDuration > 0 ? ` / ${formatTime(effectiveDuration)}` : ''}
        </span>
      </div>

      <button
        type="button"
        onClick={handleCycleSpeed}
        title="Vitesse de lecture"
        aria-label={`Vitesse de lecture ${speed}x`}
        className="px-2 py-1 rounded border border-white/12 bg-[#1a1d24] text-[11px] font-mono-num text-[#d7d0c4] hover:border-[#d4a359]/60 hover:text-[#ede7dc] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {speed}×
      </button>
  
      <button
        type="button"
        onClick={handleToggleAutoPlay}
        title="Lecture auto"
        aria-label={`Lecture auto: ${autoPlay ? 'activée' : 'désactivée'}`}
        className="px-2 py-1 rounded border border-white/12 bg-[#1a1d24] text-[11px] font-mono-num text-[#d7d0c4] hover:border-[#d4a359]/60 hover:text-[#ede7dc] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {autoPlay ? <MessageCircleIcon size={17} /> : <MessageCircleOff size={17} />}
      </button>
    </div>
  );
}
