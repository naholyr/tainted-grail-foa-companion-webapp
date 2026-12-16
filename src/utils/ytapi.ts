import { use } from "react";

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  loadPlaylist: (opts: {
    list: string;
    listType: "playlist";
    index?: number;
  }) => void;
  cuePlaylist: (opts: {
    list: string;
    listType: "playlist";
    index?: number;
  }) => void;
  setShuffle: (shufflePlaylist: boolean) => void;
  setLoop: (loopPlaylists: boolean) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  getVideoData?: () => { video_id?: string; title?: string; author?: string };
  getPlaylist?: () => string[] | null;
  getPlaylistIndex?: () => number;
  destroy: () => void;
}

export interface YTNamespace {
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
    },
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

let ytApiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeIframeApi(): Promise<YTNamespace> {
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
        reject(new Error("YouTube IFrame API indisponible."));
      }
    };

    const existing = document.getElementById("yt-iframe-api-script");
    if (!existing) {
      const script = document.createElement("script");
      script.id = "yt-iframe-api-script";
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error("Impossible de charger YouTube."));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

let sharedPlayer: YTPlayerInstance | null = null;

export function getSharedYTPlayer() {
  return sharedPlayer;
}

export function initSharedYTPlayer(instance: YTPlayerInstance) {
  if (sharedPlayer) {
    throw new Error("You cannot set YTPlayer instance twice");
  }
  sharedPlayer = instance;
}
