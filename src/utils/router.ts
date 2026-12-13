import { JOURNAL_DATA } from '../data/journalData.js';
import type { NavTarget } from '../types/journal';
import { APP_BASE } from './basePath';

export type ModalHash = 'statuses' | 'notes' | 'music';

export type AppRoute =
  | { kind: 'home' }
  | { kind: 'index' }
  | { kind: 'location'; locationId: string; sectionId: string | null }
  | { kind: 'secret'; secretId: string };

export function parseModalHash(hash: string): ModalHash | null {
  const clean = hash.replace(/^#/, '').trim().toLowerCase();
  if (clean === 'statuses' || clean === 'notes' || clean === 'music') {
    return clean;
  }
  return null;
}

export function targetToRoute(target: NavTarget | null): AppRoute {
  if (!target) return { kind: 'home' };
  if (target.kind === 'secret') {
    return { kind: 'secret', secretId: target.secretId };
  }
  return {
    kind: 'location',
    locationId: target.locationId,
    sectionId: target.sectionId,
  };
}

export function routeToTarget(route: AppRoute): NavTarget | null {
  if (route.kind === 'location') {
    return {
      kind: 'location',
      locationId: route.locationId,
      sectionId: route.sectionId,
    };
  }
  if (route.kind === 'secret') {
    return { kind: 'secret', secretId: route.secretId };
  }
  return null;
}

export function routeToPath(route: AppRoute): string {
  switch (route.kind) {
    case 'home':
      return '/';
    case 'index':
      return '/locations';
    case 'secret':
      return `/secret/${encodeURIComponent(route.secretId)}`;
    case 'location':
      return route.sectionId !== null
        ? `/location/${encodeURIComponent(route.locationId)}/${encodeURIComponent(route.sectionId)}`
        : `/location/${encodeURIComponent(route.locationId)}`;
  }
}

export function toBrowserUrl(appPath: string, modal: ModalHash | null): string {
  const cleanAppPath = appPath === '/' ? '/' : appPath.replace(/\/+$/, '');
  const fullPath = APP_BASE
    ? cleanAppPath === '/'
      ? `${APP_BASE}/`
      : `${APP_BASE}${cleanAppPath}`
    : cleanAppPath;
  return `${fullPath}${modal ? `#${modal}` : ''}`;
}

export function stripBasePath(pathname: string): string {
  const norm = pathname || '/';
  if (APP_BASE && norm.startsWith(APP_BASE)) {
    const rest = norm.slice(APP_BASE.length);
    if (!rest) return '/';
    return rest.startsWith('/') ? rest : `/${rest}`;
  }
  return norm;
}

function validateTarget(target: NavTarget): { route: AppRoute; adjusted: boolean } {
  if (target.kind === 'location') {
    const loc = JOURNAL_DATA.locations[target.locationId];
    if (!loc) return { route: { kind: 'home' }, adjusted: true };
    if (target.sectionId !== null && !loc.sections[target.sectionId]) {
      return {
        route: { kind: 'location', locationId: loc.id, sectionId: null },
        adjusted: true,
      };
    }
    return {
      route: { kind: 'location', locationId: loc.id, sectionId: target.sectionId },
      adjusted: false,
    };
  }

  const normalized = /^\d+$/.test(target.secretId)
    ? String(Number.parseInt(target.secretId, 10))
    : target.secretId;
  const resolvedId = JOURNAL_DATA.secrets[normalized]
    ? normalized
    : JOURNAL_DATA.secrets[target.secretId]
      ? target.secretId
      : null;
  if (!resolvedId) return { route: { kind: 'home' }, adjusted: true };
  return {
    route: { kind: 'secret', secretId: resolvedId },
    adjusted: resolvedId !== target.secretId,
  };
}

export function resolveAppPath(
  rawAppPath: string,
  options: { isInitialLoad: boolean; savedCurrent: NavTarget | null }
): { route: AppRoute; redirected: boolean } {
  const clean = rawAppPath.replace(/\/+/g, '/').replace(/\/$/, '') || '/';

  if (clean === '/') {
    if (options.isInitialLoad && options.savedCurrent) {
      const validated = validateTarget(options.savedCurrent);
      if (validated.route.kind !== 'home') {
        return { route: validated.route, redirected: true };
      }
    }
    return { route: { kind: 'home' }, redirected: false };
  }

  if (clean === '/locations') {
    return { route: { kind: 'index' }, redirected: false };
  }

  const segs = clean
    .slice(1)
    .split('/')
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });

  if (segs[0] === 'location') {
    if (segs.length === 2) {
      const loc = JOURNAL_DATA.locations[segs[1]];
      if (!loc) return { route: { kind: 'home' }, redirected: true };
      return {
        route: { kind: 'location', locationId: loc.id, sectionId: null },
        redirected: false,
      };
    }
    if (segs.length === 3) {
      const loc = JOURNAL_DATA.locations[segs[1]];
      if (!loc) return { route: { kind: 'home' }, redirected: true };
      if (!loc.sections[segs[2]]) {
        return {
          route: { kind: 'location', locationId: loc.id, sectionId: null },
          redirected: true,
        };
      }
      return {
        route: { kind: 'location', locationId: loc.id, sectionId: segs[2] },
        redirected: false,
      };
    }
    return { route: { kind: 'home' }, redirected: true };
  }

  if (segs[0] === 'secret' && segs.length === 2) {
    const rawId = segs[1];
    const normalized = /^\d+$/.test(rawId) ? String(Number.parseInt(rawId, 10)) : rawId;
    const resolvedId = JOURNAL_DATA.secrets[normalized]
      ? normalized
      : JOURNAL_DATA.secrets[rawId]
        ? rawId
        : null;
    if (!resolvedId) return { route: { kind: 'home' }, redirected: true };
    return {
      route: { kind: 'secret', secretId: resolvedId },
      redirected: resolvedId !== rawId,
    };
  }

  return { route: { kind: 'home' }, redirected: true };
}

export function getRouteTitle(route: AppRoute): string {
  switch (route.kind) {
    case 'home':
      return "Tainted Grail - Chute d'Avalon - Compagnon";
    case 'index':
      return "Index des lieux — Tainted Grail - Chute d'Avalon";
    case 'secret':
      return `Secret ${route.secretId} — Tainted Grail - Chute d'Avalon`;
    case 'location': {
      const loc = JOURNAL_DATA.locations[route.locationId];
      if (!loc) return "Tainted Grail - Chute d'Avalon - Compagnon";
      return route.sectionId !== null
        ? `${loc.id} ${loc.name} (Entrée ${route.sectionId}) — Tainted Grail`
        : `${loc.id} ${loc.name} — Tainted Grail`;
    }
  }
}
