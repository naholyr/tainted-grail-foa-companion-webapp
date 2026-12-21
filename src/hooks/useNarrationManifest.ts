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

const manifestCache = new Map<string, NarrationManifest>();
const manifestPromises = new Map<string, Promise<NarrationManifest>>();

function normalizeBasePath(audioBasePath: string): string {
  return audioBasePath.replace(/^\/+|\/+$/g, '') || 'journal-assets/audio';
}

function fetchManifest(audioBasePath: string): Promise<NarrationManifest> {
  const base = normalizeBasePath(audioBasePath);
  const cached = manifestCache.get(base);
  if (cached) return Promise.resolve(cached);

  const pending = manifestPromises.get(base);
  if (pending) return pending;

  const promise = fetch(assetUrl(`${base}/manifest.json`))
    .then((res) => {
      if (!res.ok) throw new Error('Manifest audio indisponible');
      return res.json() as Promise<NarrationManifest>;
    })
    .then((data) => {
      const resolved: NarrationManifest = {
        version: data?.version ?? 1,
        tracks: data?.tracks && typeof data.tracks === 'object' ? data.tracks : {},
      };
      manifestCache.set(base, resolved);
      return resolved;
    })
    .catch(() => {
      const empty: NarrationManifest = { version: 1, tracks: {} };
      manifestCache.set(base, empty);
      return empty;
    });

  manifestPromises.set(base, promise);
  return promise;
}

export function useNarrationManifest(audioBasePath = 'journal-assets/audio') {
  const normalizedBase = normalizeBasePath(audioBasePath);
  const [manifest, setManifest] = useState<NarrationManifest | null>(
    () => manifestCache.get(normalizedBase) ?? null
  );

  useEffect(() => {
    let mounted = true;
    setManifest(manifestCache.get(normalizedBase) ?? null);
    fetchManifest(normalizedBase).then((m) => {
      if (mounted) setManifest(m);
    });
    return () => {
      mounted = false;
    };
  }, [normalizedBase]);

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
          : type === 'DANSE_MACABRE'
            ? 'danse_macabre'
            : 'menhir';
  return `loc-${locationId}-box-${slug}-${occurrenceIndex}`;
}

export function secretTrackId(secretId: string): string {
  return `secret-${secretId}`;
}
