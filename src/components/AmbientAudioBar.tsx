import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ListMusic, Pause, Play, RotateCcw, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { AMBIENT_PRESETS, type AmbientPreset, type AmbientTrack } from '../data/ambientPlaylist';
import { trackEvent } from '../utils/analytics';
import { NARRATION_DUCK_EVENT } from './NarrationPlayer';

const AUDIO_PREFS_KEY = 'tainted-grail-audio-v1';

interface AudioPrefs {
  shuffle: boolean;
  volume: number;
  muted: boolean;
  presetId: string;
  customUrl: string;
}

type CustomSource =
  | { kind: 'playlist'; listId: string }
  | { kind: 'video'; videoId: string };

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  loadPlaylist: (opts: { list: string; listType: 'playlist'; index?: number }) => void;
  cuePlaylist: (opts: { list: string; listType: 'playlist'; index?: number }) => void;
  setShuffle: (shufflePlaylist: boolean) => void;
  setLoop: (loopPlaylists: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getVideoData?: () => { video_id?: string; title?: string; author?: string };
  getPlaylist?: () => string[] | null;
  getPlaylistIndex?: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      width?: number | string;
      height?: number | string;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { shuffle: true, volume: 65, muted: false, presetId: 'curated', customUrl: '' };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    const presetId =
      typeof parsed.presetId === 'string' && AMBIENT_PRESETS.some((p) => p.id === parsed.presetId)
        ? parsed.presetId
        : 'curated';
    return {
      shuffle: typeof parsed.shuffle === 'boolean' ? parsed.shuffle : true,
      volume:
        typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 100
          ? Math.round(parsed.volume)
          : 65,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      presetId,
      customUrl: typeof parsed.customUrl === 'string' ? parsed.customUrl : '',
    };
  } catch {
    return { shuffle: true, volume: 65, muted: false, presetId: 'curated', customUrl: '' };
  }
}

function buildShuffledIndices(count: number, keepFirst?: number, avoidFirst?: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (keepFirst !== undefined && keepFirst >= 0 && keepFirst < count) {
    const idx = arr.indexOf(keepFirst);
    if (idx > 0) {
      [arr[0], arr[idx]] = [arr[idx], arr[0]];
    }
  } else if (avoidFirst !== undefined && count > 1 && arr[0] === avoidFirst) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function parseYouTubeUrl(input: string): CustomSource | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return { kind: 'video', videoId: trimmed };
  }
  if (/^(?:PL|UU|FL|RD|OLAK5uy_)[A-Za-z0-9_-]{10,}$/.test(trimmed)) {
    return { kind: 'playlist', listId: trimmed };
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const list = url.searchParams.get('list');
    if (list && /^[A-Za-z0-9_-]{10,}$/.test(list)) {
      return { kind: 'playlist', listId: list };
    }
    if (url.hostname === 'youtu.be' || url.hostname.endsWith('.youtu.be')) {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      if (/^[A-Za-z0-9_-]{11}$/.test(id)) return { kind: 'video', videoId: id };
    }
    const v = url.searchParams.get('v');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) {
      return { kind: 'video', videoId: v };
    }
    const segMatch = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
    if (segMatch) {
      return { kind: 'video', videoId: segMatch[1] };
    }
  } catch {
    return null;
  }

  return null;
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error('YouTube IFrame API indisponible.'));
      }
    };

    const existing = document.getElementById('yt-iframe-api-script');
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'yt-iframe-api-script';
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Impossible de charger YouTube.'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function findMatchingPresetBySource(source: CustomSource | null): AmbientPreset | null {
  if (!source) return null;
  const rawId = source.kind === 'playlist' ? source.listId : source.videoId;
  return AMBIENT_PRESETS.find((p) => p.legacySourceIds?.includes(rawId)) ?? null;
}

interface AmbientAudioBarProps {
  drawerOpen?: boolean;
  onOpenDrawer?: () => void;
  onCloseDrawer?: () => void;
}

export function AmbientAudioBar({
  drawerOpen: controlledDrawerOpen,
  onOpenDrawer,
  onCloseDrawer,
}: AmbientAudioBarProps = {}) {
  const initialPrefs = useMemo(loadPrefs, []);
  const initialParsedUrl = useMemo(
    () => parseYouTubeUrl(initialPrefs.customUrl),
    [initialPrefs.customUrl]
  );
  const migratedPreset = useMemo(
    () => findMatchingPresetBySource(initialParsedUrl),
    [initialParsedUrl]
  );
  const initialPresetId = migratedPreset ? migratedPreset.id : initialPrefs.presetId;
  const initialPreset =
    AMBIENT_PRESETS.find((p) => p.id === initialPresetId) ?? AMBIENT_PRESETS[0];
  const initialCustom = migratedPreset ? null : initialParsedUrl;

  const [shuffle, setShuffle] = useState(initialPrefs.shuffle);
  const [volume, setVolume] = useState(initialPrefs.volume);
  const [muted, setMuted] = useState(initialPrefs.muted);
  const [activePresetId, setActivePresetId] = useState(initialPreset.id);
  const [customUrl, setCustomUrl] = useState(initialCustom ? initialPrefs.customUrl : '');
  const [customDraft, setCustomDraft] = useState(initialCustom ? initialPrefs.customUrl : '');
  const [customSource, setCustomSource] = useState<CustomSource | null>(initialCustom);

  const activePreset = useMemo(
    () => AMBIENT_PRESETS.find((p) => p.id === activePresetId) ?? AMBIENT_PRESETS[0],
    [activePresetId]
  );
  const activeTracks = activePreset.tracks;

  const [queue, setQueue] = useState<number[]>(() =>
    initialPrefs.shuffle
      ? buildShuffledIndices(initialPreset.tracks.length)
      : Array.from({ length: initialPreset.tracks.length }, (_, i) => i)
  );
  const [queuePos, setQueuePos] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [uncontrolledDrawerOpen, setUncontrolledDrawerOpen] = useState(false);
  const isControlledDrawer = controlledDrawerOpen !== undefined;
  const drawerOpen = isControlledDrawer ? controlledDrawerOpen : uncontrolledDrawerOpen;
  const closeDrawer = useCallback(() => {
    if (isControlledDrawer) {
      onCloseDrawer?.();
    } else {
      setUncontrolledDrawerOpen(false);
    }
  }, [isControlledDrawer, onCloseDrawer]);
  const toggleDrawer = useCallback(() => {
    if (isControlledDrawer) {
      if (controlledDrawerOpen) {
        onCloseDrawer?.();
      } else {
        onOpenDrawer?.();
      }
    } else {
      setUncontrolledDrawerOpen((v) => {
        if (!v) trackEvent('music-playlist-open');
        return !v;
      });
    }
  }, [isControlledDrawer, controlledDrawerOpen, onCloseDrawer, onOpenDrawer]);
  const [errorMsg, setErrorMsg] = useState('');
  const [customDraftError, setCustomDraftError] = useState('');
  const [liveCustomTitle, setLiveCustomTitle] = useState('');
  const [liveCustomPos, setLiveCustomPos] = useState<{ index: number; total: number } | null>(null);

  const ytHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const playerReadyRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const consecutiveErrorsRef = useRef(0);
  const duckedRef = useRef(false);

  // Refs synced for event callbacks inside YT.Player
  const stateRef = useRef({
    shuffle,
    tracks: activeTracks,
    queue,
    queuePos,
    customSource,
    volume,
    muted,
  });
  stateRef.current = { shuffle, tracks: activeTracks, queue, queuePos, customSource, volume, muted };

  const currentTrackIndex = queue[queuePos] ?? 0;
  const currentTrack = activeTracks[currentTrackIndex] ?? activeTracks[0];

  useEffect(() => {
    try {
      const next: AudioPrefs = { shuffle, volume, muted, presetId: activePresetId, customUrl };
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [shuffle, volume, muted, activePresetId, customUrl]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, closeDrawer]);

  useEffect(() => {
    const onDuck = (e: Event) => {
      const active = Boolean((e as CustomEvent<{ active: boolean }>).detail?.active);
      duckedRef.current = active;
      const player = playerRef.current;
      if (!player || !playerReadyRef.current || stateRef.current.muted) return;
      const targetVol = active
        ? Math.max(5, Math.round(stateRef.current.volume * 0.25))
        : stateRef.current.volume;
      player.setVolume(targetVol);
    };
    window.addEventListener(NARRATION_DUCK_EVENT, onDuck);
    return () => window.removeEventListener(NARRATION_DUCK_EVENT, onDuck);
  }, []);

  const playPresetTrackAt = useCallback(
    (trackIdx: number, autoStart: boolean, tracksOverride?: AmbientTrack[]) => {
      const list = tracksOverride ?? stateRef.current.tracks;
      const track = list[trackIdx];
      const player = playerRef.current;
      if (!track || !player || !playerReadyRef.current) return;
      setErrorMsg('');
      if (autoStart) {
        setIsBuffering(true);
        player.loadVideoById(track.id);
      } else {
        player.cueVideoById(track.id);
      }
    },
    []
  );

  const advanceNext = useCallback(
    (autoStart: boolean) => {
      const s = stateRef.current;
      if (s.customSource) {
        const player = playerRef.current;
        if (!player || !playerReadyRef.current) return;
        if (s.customSource.kind === 'playlist') {
          if (autoStart) setIsBuffering(true);
          player.nextVideo();
        } else {
          player.loadVideoById(s.customSource.videoId);
        }
        return;
      }

      if (s.queuePos + 1 < s.queue.length) {
        const nextPos = s.queuePos + 1;
        setQueuePos(nextPos);
        playPresetTrackAt(s.queue[nextPos], autoStart, s.tracks);
      } else {
        const lastIdx = s.queue[s.queuePos];
        const nextQueue = s.shuffle
          ? buildShuffledIndices(s.tracks.length, undefined, lastIdx)
          : Array.from({ length: s.tracks.length }, (_, i) => i);
        setQueue(nextQueue);
        setQueuePos(0);
        playPresetTrackAt(nextQueue[0], autoStart, s.tracks);
      }
    },
    [playPresetTrackAt]
  );

  const stepPrevious = useCallback(() => {
    trackEvent('music-prev');
    const s = stateRef.current;
    if (s.customSource) {
      const player = playerRef.current;
      if (!player || !playerReadyRef.current) return;
      if (s.customSource.kind === 'playlist') {
        player.previousVideo();
      } else {
        player.loadVideoById(s.customSource.videoId);
      }
      return;
    }

    const prevPos = s.queuePos > 0 ? s.queuePos - 1 : s.queue.length - 1;
    setQueuePos(prevPos);
    playPresetTrackAt(s.queue[prevPos], isPlaying || isBuffering, s.tracks);
  }, [isPlaying, isBuffering, playPresetTrackAt]);

  // Mount hidden YouTube audio engine once
  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current || playerRef.current) return;

        const initSource = stateRef.current.customSource;
        const initialVideoId =
          initSource?.kind === 'video'
            ? initSource.videoId
            : stateRef.current.tracks[stateRef.current.queue[stateRef.current.queuePos] ?? 0]?.id;

        const playerVars: Record<string, string | number> = {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
        };
        if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
          playerVars.origin = window.location.origin;
        }

        const player = new YT.Player(ytHostRef.current, {
          width: 200,
          height: 200,
          videoId: initialVideoId,
          playerVars,
          events: {
            onReady: () => {
              if (cancelled) return;
              playerReadyRef.current = true;
              player.setVolume(stateRef.current.volume);
              if (stateRef.current.muted) {
                player.mute();
              } else {
                player.unMute();
              }

              const src = stateRef.current.customSource;
              if (src?.kind === 'playlist') {
                player.cuePlaylist({ list: src.listId, listType: 'playlist' });
                player.setLoop(true);
                player.setShuffle(stateRef.current.shuffle);
              }

              if (pendingPlayRef.current) {
                pendingPlayRef.current = false;
                setIsBuffering(true);
                player.playVideo();
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const PS = YT.PlayerState;
              if (ev.data === PS.PLAYING) {
                consecutiveErrorsRef.current = 0;
                setIsPlaying(true);
                setIsBuffering(false);
                setErrorMsg('');

                if (stateRef.current.customSource) {
                  const info = player.getVideoData?.();
                  if (info?.title) setLiveCustomTitle(info.title);
                  const pl = player.getPlaylist?.();
                  const idx = player.getPlaylistIndex?.();
                  if (Array.isArray(pl) && typeof idx === 'number' && idx >= 0) {
                    setLiveCustomPos({ index: idx + 1, total: pl.length });
                  }
                }
              } else if (ev.data === PS.PAUSED || ev.data === PS.CUED) {
                setIsPlaying(false);
                setIsBuffering(false);
                if (ev.data === PS.CUED && stateRef.current.customSource?.kind === 'playlist') {
                  player.setLoop(true);
                  player.setShuffle(stateRef.current.shuffle);
                }
              } else if (ev.data === PS.BUFFERING) {
                setIsBuffering(true);
              } else if (ev.data === PS.ENDED) {
                const src = stateRef.current.customSource;
                if (src?.kind === 'video') {
                  player.playVideo();
                } else if (src?.kind === 'playlist') {
                  // YouTube playlist natively advances to next track (and loops via setLoop(true))
                } else {
                  advanceNext(true);
                }
              }
            },
            onError: () => {
              if (cancelled) return;
              consecutiveErrorsRef.current += 1;
              if (stateRef.current.customSource) {
                setIsPlaying(false);
                setIsBuffering(false);
                setErrorMsg('Piste ou playlist YouTube impossible à lire.');
                return;
              }
              if (consecutiveErrorsRef.current >= 5) {
                setIsPlaying(false);
                setIsBuffering(false);
                setErrorMsg('Lecture YouTube indisponible pour le moment.');
                return;
              }
              advanceNext(true);
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('Lecture YouTube indisponible (hors ligne ou bloquée).');
        }
      });

    return () => {
      cancelled = true;
      playerReadyRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      playerRef.current = null;
    };
  }, [advanceNext]);

  const handleTogglePlay = () => {
    trackEvent(isPlaying ? 'music-pause' : 'music-play', {
      source: customSource ? customSource.kind : activePresetId,
    });
    setErrorMsg('');
    const player = playerRef.current;
    if (!player || !playerReadyRef.current) {
      pendingPlayRef.current = !pendingPlayRef.current;
      setIsBuffering(pendingPlayRef.current);
      return;
    }
    if (isPlaying) {
      player.pauseVideo();
    } else {
      setIsBuffering(true);
      player.playVideo();
    }
  };

  const handleToggleShuffle = () => {
    const nextShuffle = !shuffle;
    trackEvent('music-shuffle', { enabled: nextShuffle });
    setShuffle(nextShuffle);

    if (customSource?.kind === 'playlist') {
      if (playerRef.current && playerReadyRef.current) {
        playerRef.current.setShuffle(nextShuffle);
      }
      return;
    }

    const activeIdx = queue[queuePos] ?? 0;
    if (nextShuffle) {
      setQueue(buildShuffledIndices(activeTracks.length, activeIdx));
      setQueuePos(0);
    } else {
      setQueue(Array.from({ length: activeTracks.length }, (_, i) => i));
      setQueuePos(activeIdx);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    if (nextVol > 0 && muted) setMuted(false);
    const player = playerRef.current;
    if (player && playerReadyRef.current) {
      const effectiveVol = duckedRef.current ? Math.max(5, Math.round(nextVol * 0.25)) : nextVol;
      player.setVolume(effectiveVol);
      if (nextVol > 0) player.unMute();
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    trackEvent('music-mute', { muted: nextMuted });
    setMuted(nextMuted);
    const player = playerRef.current;
    if (player && playerReadyRef.current) {
      if (nextMuted) {
        player.mute();
      } else {
        const targetVol = duckedRef.current
          ? Math.max(5, Math.round(stateRef.current.volume * 0.25))
          : stateRef.current.volume;
        player.setVolume(targetVol);
        player.unMute();
      }
    }
  };

  const handleSelectTrack = (trackIdx: number) => {
    trackEvent('music-track-select', {
      presetId: activePresetId,
      trackTitle: activeTracks[trackIdx]?.title || String(trackIdx + 1),
    });
    setErrorMsg('');
    if (customSource) {
      setCustomSource(null);
      setCustomUrl('');
      setCustomDraft('');
      setLiveCustomTitle('');
      setLiveCustomPos(null);
    }

    const nextQueue = shuffle
      ? buildShuffledIndices(activeTracks.length, trackIdx)
      : Array.from({ length: activeTracks.length }, (_, i) => i);
    const nextPos = shuffle ? 0 : trackIdx;
    setQueue(nextQueue);
    setQueuePos(nextPos);
    playPresetTrackAt(trackIdx, true, activeTracks);
  };

  const handleSelectPreset = (preset: AmbientPreset) => {
    trackEvent('music-preset-select', { presetId: preset.id });
    setCustomDraftError('');
    setErrorMsg('');
    setCustomSource(null);
    setCustomUrl('');
    setCustomDraft('');
    setLiveCustomTitle('');
    setLiveCustomPos(null);
    setActivePresetId(preset.id);

    const nextQueue = shuffle
      ? buildShuffledIndices(preset.tracks.length)
      : Array.from({ length: preset.tracks.length }, (_, i) => i);
    setQueue(nextQueue);
    setQueuePos(0);

    if (playerReadyRef.current) {
      playPresetTrackAt(nextQueue[0], true, preset.tracks);
    } else {
      pendingPlayRef.current = true;
      setIsBuffering(true);
    }
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeUrl(customDraft);
    if (!parsed) {
      setCustomDraftError('Collez une URL ou un identifiant de playlist ou vidéo YouTube valide.');
      return;
    }
    const matchedPreset = findMatchingPresetBySource(parsed);
    if (matchedPreset) {
      handleSelectPreset(matchedPreset);
      return;
    }

    trackEvent('music-custom-url', { kind: parsed.kind });
    setCustomDraftError('');
    setErrorMsg('');
    setCustomSource(parsed);
    setCustomUrl(customDraft.trim());
    setLiveCustomTitle('');
    setLiveCustomPos(null);

    const player = playerRef.current;
    if (player && playerReadyRef.current) {
      setIsBuffering(true);
      if (parsed.kind === 'playlist') {
        player.loadPlaylist({ list: parsed.listId, listType: 'playlist' });
        player.setLoop(true);
        player.setShuffle(shuffle);
      } else {
        player.loadVideoById(parsed.videoId);
      }
    }
  };

  const handleResetBuiltin = () => {
    trackEvent('music-reset-default');
    const defaultPreset = AMBIENT_PRESETS[0];
    setCustomDraftError('');
    setErrorMsg('');
    setCustomSource(null);
    setCustomUrl('');
    setCustomDraft('');
    setLiveCustomTitle('');
    setLiveCustomPos(null);
    setActivePresetId(defaultPreset.id);

    const nextQueue = shuffle
      ? buildShuffledIndices(defaultPreset.tracks.length)
      : Array.from({ length: defaultPreset.tracks.length }, (_, i) => i);
    setQueue(nextQueue);
    setQueuePos(0);
    playPresetTrackAt(nextQueue[0], isPlaying, defaultPreset.tracks);
  };

  const displayTitle = customSource
    ? liveCustomTitle ||
      (customSource.kind === 'playlist' ? 'Playlist YouTube personnalisée' : 'Piste YouTube')
    : currentTrack.title;

  const displayMeta = customSource
    ? liveCustomPos
      ? `${liveCustomPos.index}/${liveCustomPos.total}`
      : 'YouTube'
    : `${currentTrack.artist} · ${queuePos + 1}/${activeTracks.length}`;

  return (
    <>
      {/* Hidden YouTube audio engine (200x200 off-visual opacity keeps browser audio decoding active) */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 right-0 w-[200px] h-[200px] opacity-[0.001] pointer-events-none -z-10 overflow-hidden"
      >
        <div ref={ytHostRef} />
      </div>

      {/* Expandable Playlist Drawer */}
      {drawerOpen && (
        <div className="sticky bottom-[52px] z-30 pointer-events-none">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 flex justify-end">
            <section
              aria-label="Liste de lecture d’ambiance"
              className="pointer-events-auto w-full max-h-[75vh] flex flex-col rounded-t-lg border border-b-0 border-white/15 bg-[#181b21] shadow-2xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-[#f3ede2] truncate">
                    Musique d’ambiance
                  </h2>
                  <p className="text-xs text-[#a8a095] font-mono-num truncate">
                    {customSource
                      ? 'Source YouTube personnalisée'
                      : `${activePreset.label} · ${activePreset.subtitle}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="p-1.5 rounded text-[#a8a095] hover:text-[#ede7dc] hover:bg-white/5 cursor-pointer"
                  aria-label="Fermer la liste de lecture"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 divide-y divide-white/10">
                {/* Preset Ambient Playlists */}
                <div className="px-4 py-3 space-y-2 bg-[#15181e]">
                  <p className="text-xs text-[#b8b0a4]">
                    Ambiances proposées
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {AMBIENT_PRESETS.map((preset) => {
                      const selected = !customSource && activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          aria-pressed={selected}
                          className={`w-full px-3 py-2 rounded-md border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#d4a359]/60 bg-[#d4a359]/12'
                              : 'border-white/10 bg-[#111317]/70 hover:border-white/25 hover:bg-white/4'
                          }`}
                        >
                          <div className="min-w-0 flex-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                            <span
                              className={`text-xs font-medium ${
                                selected ? 'text-[#e2b874]' : 'text-[#ede7dc]'
                              }`}
                            >
                              {preset.label}
                            </span>
                            <span className="text-[11px] text-[#9c9489]">
                              {preset.subtitle}
                            </span>
                          </div>
                          {selected && (
                            <Check className="w-3.5 h-3.5 text-[#e2b874] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom YouTube URL input */}
                <form
                  onSubmit={handleApplyCustomUrl}
                  className="px-4 py-3 bg-[#14161b]/70 space-y-2"
                >
                  <label
                    htmlFor="custom-yt-url"
                    className="block text-xs text-[#b8b0a4]"
                  >
                    Ou coller une autre playlist / vidéo YouTube
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="custom-yt-url"
                      type="text"
                      value={customDraft}
                      onChange={(e) => {
                        setCustomDraft(e.target.value);
                        if (customDraftError) setCustomDraftError('');
                      }}
                      placeholder="https://youtube.com/playlist?list=..."
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-md bg-[#111317] border border-white/15 text-xs text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Charger
                    </button>
                    {customSource && (
                      <button
                        type="button"
                        onClick={handleResetBuiltin}
                        title="Rétablir la sélection Tainted Grail (38 pistes)"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 bg-[#1f2229] text-xs text-[#ede7dc] hover:border-[#d4a359]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Défaut</span>
                      </button>
                    )}
                  </div>
                  {customDraftError && (
                    <p className="text-xs text-[#e5897d]">{customDraftError}</p>
                  )}
                </form>

                {/* Track List (uniform for all presets) or Active Custom URL Track */}
                {!customSource ? (
                  <ul className="max-h-56 overflow-y-auto divide-y divide-white/6">
                    {activeTracks.map((track, idx) => {
                      const active = idx === currentTrackIndex;
                      return (
                        <li key={track.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectTrack(idx)}
                            className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#d4a359]/12 text-[#f3ede2]'
                                : 'hover:bg-white/5 text-[#d7d0c4]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div
                                className={`text-xs font-medium truncate ${
                                  active ? 'text-[#e2b874]' : 'text-[#ede7dc]'
                                }`}
                              >
                                {track.title}
                              </div>
                              <div className="text-[11px] text-[#9c9489] truncate">
                                {track.artist}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono-num text-[#8d857b] shrink-0">
                              {idx + 1}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="px-4 py-3 text-xs text-[#b8b0a4]">
                    <p>
                      Piste en cours :{' '}
                      <span className="text-[#ede7dc] font-medium">{displayTitle}</span>
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Slim Sticky Audio-Only Control Bar */}
      <aside
        aria-label="Lecteur audio d’ambiance"
        className="sticky bottom-0 z-30 border-t border-white/12 bg-[#14161b]/95 backdrop-blur-sm"
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-[52px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Playback Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={stepPrevious}
              className="p-2 rounded-md text-[#b8b0a4] hover:text-[#ede7dc] hover:bg-white/6 transition-colors cursor-pointer"
              aria-label="Piste précédente"
              title="Piste précédente"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isPlaying
                  ? 'bg-[#d4a359] text-[#14161a] hover:bg-[#e2b874]'
                  : 'border border-white/15 bg-[#1f2229] text-[#ede7dc] hover:border-[#d4a359]/60 hover:text-[#e2b874]'
              }`}
              aria-label={isPlaying ? 'Mettre en pause' : 'Lire la musique d’ambiance'}
              title={isPlaying ? 'Pause' : 'Lecture'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                trackEvent('music-next');
                advanceNext(isPlaying || isBuffering);
              }}
              className="p-2 rounded-md text-[#b8b0a4] hover:text-[#ede7dc] hover:bg-white/6 transition-colors cursor-pointer"
              aria-label="Piste suivante"
              title="Piste suivante"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleShuffle}
              aria-pressed={shuffle}
              className={`p-2 rounded-md transition-colors cursor-pointer ${
                shuffle
                  ? 'text-[#e2b874] bg-[#d4a359]/12 hover:bg-[#d4a359]/20'
                  : 'text-[#8d857b] hover:text-[#ede7dc] hover:bg-white/6'
              }`}
              aria-label={shuffle ? 'Mode aléatoire activé' : 'Activer le mode aléatoire'}
              title={shuffle ? 'Aléatoire activé' : 'Aléatoire désactivé'}
            >
              <Shuffle className="w-4 h-4" />
            </button>
          </div>

          {/* Current Track Info (unboxed clean typography) */}
          <div className="min-w-0 flex-1 flex items-center gap-2 text-xs">
            <span className="font-medium text-[#ede7dc] truncate">
              {errorMsg ? errorMsg : displayTitle}
            </span>
            {!errorMsg && (
              <span className="hidden md:inline text-[#9c9489] font-mono-num truncate">
                {isBuffering && !isPlaying ? 'Chargement…' : displayMeta}
              </span>
            )}
          </div>

          {/* Volume & Playlist Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMute}
                className="p-2 rounded-md text-[#b8b0a4] hover:text-[#ede7dc] hover:bg-white/6 transition-colors cursor-pointer"
                aria-label={muted || volume === 0 ? 'Réactiver le son' : 'Couper le son'}
                title={muted || volume === 0 ? 'Réactiver le son' : 'Muet'}
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#8d857b]" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                onPointerUp={() => trackEvent('music-volume', { volume: muted ? 0 : volume })}
                onKeyUp={() => trackEvent('music-volume', { volume: muted ? 0 : volume })}
                aria-label="Volume de la musique"
                className="hidden sm:block w-20 accent-[#d4a359] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={toggleDrawer}
              aria-expanded={drawerOpen}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                drawerOpen
                  ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#e2b874]'
                  : 'border-white/12 bg-[#181b21] text-[#d7d0c4] hover:border-[#d4a359]/55 hover:text-[#ede7dc]'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Playlist</span>
              {drawerOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
