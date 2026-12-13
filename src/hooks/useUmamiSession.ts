import { useEffect, useRef } from 'react';
import type { NavTarget } from '../types/journal';
import { trackEvent } from '../utils/analytics';

function formatNavTargetKey(target: NavTarget | null): string {
  if (!target) return 'home';
  if (target.kind === 'secret') return `secret:${target.secretId}`;
  return `location:${target.locationId}${target.sectionId ? `#${target.sectionId}` : ''}`;
}

export function useUmamiSession(tab: string, current: NavTarget | null) {
  const initialTabRef = useRef(true);
  const initialNavRef = useRef(true);
  const prevNavKeyRef = useRef<string>(formatNavTargetKey(current));
  const prevLocationIdRef = useRef<string | null>(
    current?.kind === 'location' ? current.locationId : null
  );

  useEffect(() => {
    if (initialTabRef.current) {
      initialTabRef.current = false;
      return;
    }
    trackEvent('tab-change', { tab });
  }, [tab]);

  useEffect(() => {
    const nextKey = formatNavTargetKey(current);
    if (initialNavRef.current) {
      initialNavRef.current = false;
      prevNavKeyRef.current = nextKey;
      prevLocationIdRef.current = current?.kind === 'location' ? current.locationId : null;
      return;
    }
    if (nextKey === prevNavKeyRef.current) return;
    prevNavKeyRef.current = nextKey;

    if (!current) {
      prevLocationIdRef.current = null;
      trackEvent('exploration-finish');
    } else if (current.kind === 'secret') {
      prevLocationIdRef.current = null;
      trackEvent('enter-secret', { secretId: current.secretId });
    } else {
      const enteringNewLocation = prevLocationIdRef.current !== current.locationId;
      prevLocationIdRef.current = current.locationId;
      if (enteringNewLocation) {
        trackEvent('enter-location', { locationId: current.locationId });
      }
      if (current.sectionId !== null) {
        trackEvent('enter-location-section', {
          locationId: current.locationId,
          sectionId: current.sectionId,
        });
      } else if (!enteringNewLocation) {
        trackEvent('enter-location-section', {
          locationId: current.locationId,
          sectionId: 'intro',
        });
      }
    }
  }, [current]);

  useEffect(() => {
    let visibleSince: number | null = document.visibilityState === 'visible' ? Date.now() : null;
    let accumulatedMs = 0;
    let lastReportedTotalMs = 0;
    let hiddenAlreadyReported = false;

    const flushDuration = () => {
      if (hiddenAlreadyReported) return;
      const now = Date.now();
      if (visibleSince !== null) {
        accumulatedMs += Math.max(0, now - visibleSince);
        visibleSince = null;
      }

      const deltaSinceLastReport = accumulatedMs - lastReportedTotalMs;
      if (accumulatedMs >= 5000 && deltaSinceLastReport >= 5000) {
        lastReportedTotalMs = accumulatedMs;
        hiddenAlreadyReported = true;
        trackEvent('visit-duration', {
          seconds: Math.round(accumulatedMs / 1000),
        });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDuration();
      } else if (document.visibilityState === 'visible') {
        hiddenAlreadyReported = false;
        visibleSince = Date.now();
      }
    };

    const handlePageHide = () => {
      flushDuration();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);
}
