import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MessageCircleIcon, MessageCircleOff, Pause, Play, Volume2 } from 'lucide-react';
import { useAudioContext } from '../contexts/AudioContext';
import { useCompanionState } from '../hooks/useCompanionState';
import type { NarrationTrackEntry } from '../hooks/useNarrationManifest';
import { trackEvent } from '../utils/analytics';
import { assetUrl } from '../utils/assetUrl';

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
  const autoPlayBtnRef = useRef<HTMLButtonElement | null>(null);
  const playAttemptRef = useRef(0);

  const {
    campaignId,
    campaign,
    state: { narrationAutoPlay: autoPlay, narrationSpeed: speed },
    setNarrationAutoPlay: setAutoPlay,
    setNarrationSpeed: setSpeed,
  } = useCompanionState();
  const { activeNarrationId, claimNarration, releaseNarration } = useAudioContext();

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(track?.duration ?? 0);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [waitingForGesture, setWaitingForGesture] = useState(false);

  const speedRef = useRef(speed);
  speedRef.current = speed;
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;

  const trackErrorKey = `${campaignId}:${trackId}`;
  const loadError = errorKey === trackErrorKey;
  const audioBase = campaign.audioBasePath.replace(/^\/+|\/+$/g, '');
  const audioSrc = track ? assetUrl(`${audioBase}/${track.file}`) : undefined;

  const handleCycleSpeed = useCallback(() => {
    const speedIdx = SPEED_STEPS.findIndex((step) => speed <= step);
    const nextSpeedIdx = (speedIdx + 1) % SPEED_STEPS.length;
    const nextSpeed = SPEED_STEPS[nextSpeedIdx];
    setSpeed(nextSpeed);
  }, [speed, setSpeed]);

  const stopPlayback = useCallback(() => {
    playAttemptRef.current += 1;
    setWaitingForGesture(false);
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setIsPlaying(false);
    releaseNarration(instanceId);
  }, [instanceId, releaseNarration]);

  const startPlayback = useCallback(
    (auto = false) => {
      const audio = audioRef.current;
      if (!audio) return;

      const attemptId = ++playAttemptRef.current;
      setWaitingForGesture(false);
      claimNarration(instanceId);
      audio.playbackRate = speedRef.current;

      audio
        .play()
        .then(() => {
          if (playAttemptRef.current !== attemptId) {
            if (!audio.paused) audio.pause();
            return;
          }
          trackEvent('narration-play', {
            campaign: campaignId,
            trackId,
            ...(auto ? { auto: true } : {}),
          });
        })
        .catch((err) => {
          if (playAttemptRef.current !== attemptId) return;
          if (err?.name === 'AbortError') return;
          releaseNarration(instanceId);
          setIsPlaying(false);
          if (err?.name === 'NotAllowedError') {
            setWaitingForGesture(true);
          } else {
            setErrorKey(trackErrorKey);
          }
        });
    },
    [instanceId, campaignId, trackId, trackErrorKey, claimNarration, releaseNarration]
  );

  const handlePlayPause = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback(false);
    }
  }, [isPlaying, stopPlayback, startPlayback]);

  const handleToggleAutoPlay = useCallback(() => {
    const nextAutoPlay = !autoPlay;
    setAutoPlay(nextAutoPlay);
    if (!nextAutoPlay) {
      setWaitingForGesture(false);
    } else if (!isPlaying) {
      startPlayback(true);
    }
  }, [autoPlay, setAutoPlay, isPlaying, startPlayback]);

  // Reset and optionally auto-play when track or campaign audio source changes
  useEffect(() => {
    const audio = audioRef.current;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(track?.duration ?? 0);
    setWaitingForGesture(false);

    if (!track || loadError || !audio) {
      releaseNarration(instanceId);
      return;
    }

    audio.playbackRate = speedRef.current;

    if (autoPlayRef.current) {
      startPlayback(true);
    } else {
      releaseNarration(instanceId);
    }

    return () => {
      playAttemptRef.current += 1;
      if (!audio.paused) {
        audio.pause();
      }
      releaseNarration(instanceId);
    };
  }, [trackId, track?.file, audioSrc, loadError, instanceId, startPlayback, releaseNarration]);

  // Pause this player if another NarrationPlayer claims active playback
  useEffect(() => {
    if (activeNarrationId !== instanceId) {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        playAttemptRef.current += 1;
        audio.pause();
      }
      setIsPlaying(false);
      setWaitingForGesture(false);
    }
  }, [activeNarrationId, instanceId]);

  // If browser blocked initial autoplay before first gesture, start on next page click
  useEffect(() => {
    if (!waitingForGesture || !autoPlay) return;
    const onFirstGesture = (e: Event) => {
      const target = e.target as Node | null;
      if (
        playPauseBtnRef.current?.contains(target) ||
        autoPlayBtnRef.current?.contains(target)
      ) {
        return;
      }
      setWaitingForGesture(false);
      startPlayback(true);
    };
    document.addEventListener('click', onFirstGesture, { once: true });
    return () => {
      document.removeEventListener('click', onFirstGesture);
    };
  }, [waitingForGesture, autoPlay, startPlayback]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  if (!track || loadError) {
    return null;
  }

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
        key={trackErrorKey}
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setIsPlaying(true);
          setWaitingForGesture(false);
          claimNarration(instanceId);
        }}
        onEnded={() => {
          playAttemptRef.current += 1;
          setIsPlaying(false);
          setCurrentTime(0);
          releaseNarration(instanceId);
        }}
        onPause={() => {
          setIsPlaying(false);
          releaseNarration(instanceId);
        }}
        onError={() => {
          playAttemptRef.current += 1;
          setIsPlaying(false);
          setWaitingForGesture(false);
          releaseNarration(instanceId);
          setErrorKey(trackErrorKey);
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
        ref={autoPlayBtnRef}
        onClick={handleToggleAutoPlay}
        aria-pressed={autoPlay}
        title={autoPlay ? 'Lecture automatique activée' : 'Lecture automatique désactivée'}
        aria-label={`Lecture auto: ${autoPlay ? 'activée' : 'désactivée'}`}
        className={`px-2 py-1 rounded border text-[11px] font-mono-num transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          autoPlay
            ? 'border-[#d4a359]/50 bg-[#d4a359]/12 text-[#e2b874] hover:bg-[#d4a359]/20'
            : 'border-white/12 bg-[#1a1d24] text-[#8d857b] hover:border-white/25 hover:text-[#d7d0c4]'
        }`}
      >
        {autoPlay ? <MessageCircleIcon size={17} /> : <MessageCircleOff size={17} />}
      </button>
    </div>
  );
}
