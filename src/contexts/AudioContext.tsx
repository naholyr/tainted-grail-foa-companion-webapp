import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface AudioContextValue {
  activeNarrationId: string | null;
  isNarrationPlaying: boolean;
  claimNarration: (instanceId: string) => void;
  releaseNarration: (instanceId: string) => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [activeNarrationId, setActiveNarrationId] = useState<string | null>(null);

  const claimNarration = useCallback((instanceId: string) => {
    setActiveNarrationId(instanceId);
  }, []);

  const releaseNarration = useCallback((instanceId: string) => {
    setActiveNarrationId((prev) => (prev === instanceId ? null : prev));
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({
      activeNarrationId,
      isNarrationPlaying: activeNarrationId !== null,
      claimNarration,
      releaseNarration,
    }),
    [activeNarrationId, claimNarration, releaseNarration]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudioContext(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudioContext must be used within an AudioProvider');
  }
  return ctx;
}
