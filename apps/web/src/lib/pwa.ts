export const SW_PATH = '/sw.js';

export function isPwaSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
}

/**
 * Register the service worker for app-shell caching + offline support.
 * Skips registration in SSR/hobby environments and when service workers are
 * unavailable. Vite dev server supports SW, but production use is the target.
 */
export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isPwaSupported()) {
    return Promise.resolve(null);
  }

  return navigator.serviceWorker.register(SW_PATH, { scope: '/' }).catch((error: unknown) => {
    // Registration failures must not crash the app — log and continue.
    if (typeof console !== 'undefined') {
      console.error('Service worker registration failed:', error);
    }
    return null;
  });
}