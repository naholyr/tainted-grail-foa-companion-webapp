import { useEffect, useRef } from 'react';
import { trackEvent } from '../utils/analytics';
import { type AppRoute, type ModalHash, routeToPath } from '../utils/router';

export function useUmamiSession(route: AppRoute, modal: ModalHash | null) {
  const initialRouteRef = useRef(true);
  const prevPathRef = useRef<string>(routeToPath(route));
  const prevTabRef = useRef<'exploration' | 'index'>(
    route.kind === 'index' ? 'index' : 'exploration'
  );
  const prevLocationIdRef = useRef<string | null>(
    route.kind === 'location' ? route.locationId : null
  );
  const prevModalRef = useRef<ModalHash | null>(null);

  useEffect(() => {
    const nextTab = route.kind === 'index' ? 'index' : 'exploration';
    const nextPath = routeToPath(route);

    if (initialRouteRef.current) {
      initialRouteRef.current = false;
      prevPathRef.current = nextPath;
      prevTabRef.current = nextTab;
      prevLocationIdRef.current = route.kind === 'location' ? route.locationId : null;
      return;
    }

    if (nextTab !== prevTabRef.current) {
      prevTabRef.current = nextTab;
      trackEvent('tab-change', { tab: nextTab });
    }

    if (nextPath === prevPathRef.current) return;
    prevPathRef.current = nextPath;

    if (route.kind === 'index') {
      return;
    }

    if (route.kind === 'home') {
      prevLocationIdRef.current = null;
      trackEvent('exploration-finish');
      return;
    }

    if (route.kind === 'secret') {
      prevLocationIdRef.current = null;
      trackEvent('enter-secret', { secretId: route.secretId });
      return;
    }

    const enteringNewLocation = prevLocationIdRef.current !== route.locationId;
    prevLocationIdRef.current = route.locationId;
    if (enteringNewLocation) {
      trackEvent('enter-location', { locationId: route.locationId });
    }
    if (route.sectionId !== null) {
      trackEvent('enter-location-section', {
        locationId: route.locationId,
        sectionId: route.sectionId,
      });
    } else if (!enteringNewLocation) {
      trackEvent('enter-location-section', {
        locationId: route.locationId,
        sectionId: 'intro',
      });
    }
  }, [route]);

  useEffect(() => {
    const prev = prevModalRef.current;
    prevModalRef.current = modal;
    if (!modal || modal === prev) return;
    if (modal === 'notes') {
      trackEvent('notes-open');
    } else if (modal === 'statuses') {
      trackEvent('statuses-open');
    } else if (modal === 'music') {
      trackEvent('music-playlist-open');
    }
  }, [modal]);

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
