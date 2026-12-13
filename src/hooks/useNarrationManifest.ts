import { useEffect, useState } from 'react';
import type { SpecialBox } from '../types/journal';
import { assetUrl } from '../utils/assetUrl';

export interface NarrationTrackEntry {
  file: string;
  duration?: number;
  engine?: string;
  voice?: string;
}

interface NarrationManifest {
  version: number;
  tracks: Record<string, NarrationTrackEntry>;
}

let cachedManifest: NarrationManifest | null = null;
let manifestPromise: Promise<NarrationManifest> | null = null;

function fetchManifest(): Promise<NarrationManifest> {
  if (cachedManifest) return Promise.resolve(cachedManifest);
  if (manifestPromise) return manifestPromise;

  manifestPromise = fetch(assetUrl('journal-assets/audio/manifest.json'))
    .then((res) => {
      if (!res.ok) throw new Error('Manifest audio indisponible');
      return res.json() as Promise<NarrationManifest>;
    })
    .then((data) => {
      cachedManifest = {
        version: data?.version ?? 1,
        tracks: data?.tracks && typeof data.tracks === 'object' ? data.tracks : {},
      };
      return cachedManifest;
    })
    .catch(() => {
      cachedManifest = { version: 1, tracks: {} };
      return cachedManifest;
    });

  return manifestPromise;
}

export function useNarrationManifest() {
  const [manifest, setManifest] = useState<NarrationManifest | null>(cachedManifest);

  useEffect(() => {
    let mounted = true;
    fetchManifest().then((m) => {
      if (mounted) setManifest(m);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const getTrack = (trackId: string | null): NarrationTrackEntry | null => {
    if (!trackId || !manifest) return null;
    return manifest.tracks[trackId] ?? null;
  };

  return { getTrack };
}

export function introTrackId(locationId: string): string {
  return `loc-${locationId}-intro`;
}

export function sectionTrackId(locationId: string, sectionId: string): string {
  return `loc-${locationId}-sec-${sectionId}`;
}

export function boxTrackId(
  locationId: string,
  type: SpecialBox['type'],
  occurrenceIndex = 0
): string {
  const slug =
    type === 'RÊVE'
      ? 'reve'
      : type === 'CAUCHEMAR'
        ? 'cauchemar'
        : type === 'RÊVE_ET_CAUCHEMAR'
          ? 'reve_et_cauchemar'
          : 'menhir';
  return `loc-${locationId}-box-${slug}-${occurrenceIndex}`;
}

export function secretTrackId(secretId: string): string {
  return `secret-${secretId}`;
}
