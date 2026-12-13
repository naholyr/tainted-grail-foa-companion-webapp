function detectAppBase(): string {
  if (typeof window === 'undefined') return '';
  try {
    const pathname = new URL(import.meta.url).pathname;
    const assetsIdx = pathname.indexOf('/assets/');
    if (assetsIdx !== -1) {
      return pathname.slice(0, assetsIdx);
    }
    const srcIdx = pathname.indexOf('/src/');
    if (srcIdx !== -1) {
      return pathname.slice(0, srcIdx);
    }
  } catch {
    // Fallback to root
  }
  return '';
}

export const APP_BASE = detectAppBase();
