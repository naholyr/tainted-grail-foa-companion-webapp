import { CAMPAIGNS } from '../data/campaigns';
import type { CampaignId, NavTarget } from '../types/journal';
import { APP_BASE } from './basePath';

export type ModalHash = 'statuses' | 'notes' | 'music';

export type AppRoute =
  | { kind: 'home'; campaignId: CampaignId }
  | { kind: 'index'; campaignId: CampaignId }
  | { kind: 'location'; campaignId: CampaignId; locationId: string; sectionId: string | null }
  | { kind: 'secret'; campaignId: CampaignId; secretId: string };

export function parseModalHash(hash: string): ModalHash | null {
  const clean = hash.replace(/^#/, '').trim().toLowerCase();
  if (clean === 'statuses' || clean === 'notes' || clean === 'music') {
    return clean;
  }
  return null;
}

export function parseCampaignFromAppPath(rawAppPath: string): {
  campaignId: CampaignId;
  subPath: string;
} {
  const clean = rawAppPath.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
  if (clean === '/lk') {
    return { campaignId: 'lk', subPath: '/' };
  }
  if (clean.startsWith('/lk/')) {
    return { campaignId: 'lk', subPath: clean.slice(3) || '/' };
  }
  if (clean === '/aol') {
    return { campaignId: 'aol', subPath: '/' };
  }
  if (clean.startsWith('/aol/')) {
    return { campaignId: 'aol', subPath: clean.slice(4) || '/' };
  }
  if (clean === '/rd') {
    return { campaignId: 'rd', subPath: '/' };
  }
  if (clean.startsWith('/rd/')) {
    return { campaignId: 'rd', subPath: clean.slice(3) || '/' };
  }
  return { campaignId: 'avalon', subPath: clean };
}

export function targetToRoute(
  target: NavTarget | null,
  campaignId: CampaignId = 'avalon'
): AppRoute {
  if (!target) return { kind: 'home', campaignId };
  if (target.kind === 'secret') {
    return { kind: 'secret', campaignId, secretId: target.secretId };
  }
  return {
    kind: 'location',
    campaignId,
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
  const prefix = CAMPAIGNS[route.campaignId].urlPrefix;
  switch (route.kind) {
    case 'home':
      return prefix || '/';
    case 'index':
      return `${prefix}/locations`;
    case 'secret':
      return `${prefix}/secret/${encodeURIComponent(route.secretId)}`;
    case 'location':
      return route.sectionId !== null
        ? `${prefix}/location/${encodeURIComponent(route.locationId)}/${encodeURIComponent(route.sectionId)}`
        : `${prefix}/location/${encodeURIComponent(route.locationId)}`;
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

function validateTarget(
  target: NavTarget,
  campaignId: CampaignId
): { route: AppRoute; adjusted: boolean } {
  const data = CAMPAIGNS[campaignId].data;

  if (target.kind === 'location') {
    const loc = data.locations[target.locationId];
    if (!loc) return { route: { kind: 'home', campaignId }, adjusted: true };
    if (target.sectionId !== null && !loc.sections[target.sectionId]) {
      return {
        route: { kind: 'location', campaignId, locationId: loc.id, sectionId: null },
        adjusted: true,
      };
    }
    return {
      route: { kind: 'location', campaignId, locationId: loc.id, sectionId: target.sectionId },
      adjusted: false,
    };
  }

  const normalized = /^\d+$/.test(target.secretId)
    ? String(Number.parseInt(target.secretId, 10))
    : target.secretId;
  const resolvedId = data.secrets[normalized]
    ? normalized
    : data.secrets[target.secretId]
      ? target.secretId
      : null;
  if (!resolvedId) return { route: { kind: 'home', campaignId }, adjusted: true };
  return {
    route: { kind: 'secret', campaignId, secretId: resolvedId },
    adjusted: resolvedId !== target.secretId,
  };
}

export function resolveAppPath(
  rawAppPath: string,
  options: {
    isInitialLoad: boolean;
    getSavedCurrent: (id: CampaignId) => NavTarget | null;
  }
): { route: AppRoute; redirected: boolean } {
  const { campaignId, subPath } = parseCampaignFromAppPath(rawAppPath);
  const data = CAMPAIGNS[campaignId].data;

  if (subPath === '/') {
    const savedCurrent = options.isInitialLoad ? options.getSavedCurrent(campaignId) : null;
    if (savedCurrent) {
      const validated = validateTarget(savedCurrent, campaignId);
      if (validated.route.kind !== 'home') {
        return { route: validated.route, redirected: true };
      }
    }
    return { route: { kind: 'home', campaignId }, redirected: false };
  }

  if (subPath === '/locations') {
    return { route: { kind: 'index', campaignId }, redirected: false };
  }

  const segs = subPath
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
      const loc = data.locations[segs[1]];
      if (!loc) return { route: { kind: 'home', campaignId }, redirected: true };
      return {
        route: { kind: 'location', campaignId, locationId: loc.id, sectionId: null },
        redirected: false,
      };
    }
    if (segs.length === 3) {
      const loc = data.locations[segs[1]];
      if (!loc) return { route: { kind: 'home', campaignId }, redirected: true };
      if (!loc.sections[segs[2]]) {
        return {
          route: { kind: 'location', campaignId, locationId: loc.id, sectionId: null },
          redirected: true,
        };
      }
      return {
        route: { kind: 'location', campaignId, locationId: loc.id, sectionId: segs[2] },
        redirected: false,
      };
    }
    return { route: { kind: 'home', campaignId }, redirected: true };
  }

  if (segs[0] === 'secret' && segs.length === 2) {
    const rawId = segs[1];
    const normalized = /^\d+$/.test(rawId) ? String(Number.parseInt(rawId, 10)) : rawId;
    const resolvedId = data.secrets[normalized]
      ? normalized
      : data.secrets[rawId]
        ? rawId
        : null;
    if (!resolvedId) return { route: { kind: 'home', campaignId }, redirected: true };
    return {
      route: { kind: 'secret', campaignId, secretId: resolvedId },
      redirected: resolvedId !== rawId,
    };
  }

  return { route: { kind: 'home', campaignId }, redirected: true };
}

export function getRouteTitle(route: AppRoute): string {
  const campaign = CAMPAIGNS[route.campaignId];
  switch (route.kind) {
    case 'home':
      return campaign.headerTitle;
    case 'index':
      return `Index des lieux — ${campaign.pageTitleShort}`;
    case 'secret':
      return `Secret ${route.secretId} — ${campaign.pageTitleShort}`;
    case 'location': {
      const loc = campaign.data.locations[route.locationId];
      if (!loc) return campaign.headerTitle;
      return route.sectionId !== null
        ? `${loc.id} ${loc.name} (Entrée ${route.sectionId}) — ${campaign.pageTitleShort}`
        : `${loc.id} ${loc.name} — ${campaign.pageTitleShort}`;
    }
  }
}
