declare global {
  interface Window {
    umami?: {
      track: (
        eventNameOrPayload?: string | Record<string, unknown>,
        data?: Record<string, unknown>
      ) => void;
    };
  }
}

export function trackEvent(eventName: string, data?: Record<string, unknown>): void {
  try {
    if (typeof window !== 'undefined' && typeof window.umami?.track === 'function') {
      if (data) {
        window.umami.track(eventName, data);
      } else {
        window.umami.track(eventName);
      }
    }
  } catch {
    // Analytics must never interrupt user experience
  }
}
