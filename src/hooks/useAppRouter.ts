import { useCallback, useEffect, useRef, useState } from 'react';
import type { CampaignId, NavTarget } from '../types/journal';
import {
  type AppRoute,
  type ModalHash,
  getRouteTitle,
  parseModalHash,
  resolveAppPath,
  routeToPath,
  stripBasePath,
  toBrowserUrl,
} from '../utils/router';

interface InitialRouterState {
  route: AppRoute;
  modal: ModalHash | null;
  redirected: boolean;
}

function computeInitialRouterState(
  getSavedCurrent: (id: CampaignId) => NavTarget | null
): InitialRouterState {
  if (typeof window === 'undefined') {
    return { route: { kind: 'home', campaignId: 'avalon' }, modal: null, redirected: false };
  }
  const appPath = stripBasePath(window.location.pathname);
  const modal = parseModalHash(window.location.hash);
  const resolved = resolveAppPath(appPath, {
    isInitialLoad: true,
    getSavedCurrent,
  });
  return {
    route: resolved.route,
    modal,
    redirected: resolved.redirected,
  };
}

export function useAppRouter(getSavedCurrent: (id: CampaignId) => NavTarget | null) {
  const initialRef = useRef<InitialRouterState | null>(null);
  if (!initialRef.current) {
    initialRef.current = computeInitialRouterState(getSavedCurrent);
    if (typeof window !== 'undefined') {
      document.title = getRouteTitle(initialRef.current.route);
      if (initialRef.current.redirected) {
        const targetUrl = toBrowserUrl(
          routeToPath(initialRef.current.route),
          initialRef.current.modal
        );
        window.history.replaceState(window.history.state, '', targetUrl);
      }
    }
  }

  const [route, setRoute] = useState<AppRoute>(initialRef.current.route);
  const [modal, setModal] = useState<ModalHash | null>(initialRef.current.modal);

  const routeRef = useRef(route);
  routeRef.current = route;
  const modalRef = useRef(modal);
  modalRef.current = modal;

  useEffect(() => {
    document.title = getRouteTitle(route);
  }, [route]);

  useEffect(() => {
    const syncFromBrowserLocation = () => {
      const appPath = stripBasePath(window.location.pathname);
      const nextModal = parseModalHash(window.location.hash);
      const resolved = resolveAppPath(appPath, {
        isInitialLoad: false,
        getSavedCurrent: () => null,
      });

      if (resolved.redirected) {
        const canonicalUrl = toBrowserUrl(routeToPath(resolved.route), nextModal);
        window.history.replaceState(window.history.state, '', canonicalUrl);
      }

      setRoute(resolved.route);
      setModal(nextModal);
    };

    const onHashChange = () => {
      setModal(parseModalHash(window.location.hash));
    };

    window.addEventListener('popstate', syncFromBrowserLocation);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', syncFromBrowserLocation);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const navigateRoute = useCallback(
    (nextRoute: AppRoute, options?: { replace?: boolean; preserveModal?: boolean }) => {
      const resolved = resolveAppPath(routeToPath(nextRoute), {
        isInitialLoad: false,
        getSavedCurrent: () => null,
      });
      const nextModal = options?.preserveModal ? modalRef.current : null;
      const targetUrl = toBrowserUrl(routeToPath(resolved.route), nextModal);
      const currentUrl = `${window.location.pathname}${window.location.hash}`;

      if (targetUrl !== currentUrl) {
        if (options?.replace) {
          window.history.replaceState(null, '', targetUrl);
        } else {
          window.history.pushState(null, '', targetUrl);
        }
      }

      setRoute(resolved.route);
      setModal(nextModal);
    },
    []
  );

  const openModal = useCallback((nextModal: ModalHash) => {
    if (modalRef.current === nextModal) return;
    const targetUrl = toBrowserUrl(routeToPath(routeRef.current), nextModal);
    window.history.pushState({ modalHash: nextModal }, '', targetUrl);
    setModal(nextModal);
  }, []);

  const closeModal = useCallback(() => {
    const active = modalRef.current;
    if (!active) return;
    if (
      window.history.state &&
      (window.history.state as { modalHash?: string }).modalHash === active
    ) {
      window.history.back();
      return;
    }
    const targetUrl = toBrowserUrl(routeToPath(routeRef.current), null);
    window.history.pushState(null, '', targetUrl);
    setModal(null);
  }, []);

  return {
    route,
    modal,
    navigateRoute,
    openModal,
    closeModal,
  };
}
