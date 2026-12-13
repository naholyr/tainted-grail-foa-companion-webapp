import { APP_BASE } from './basePath';

export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const clean = path.replace(/^\/+/, '');
  return `${APP_BASE}/${clean}`;
}
