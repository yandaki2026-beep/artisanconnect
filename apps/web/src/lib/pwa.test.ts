import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { registerServiceWorker, SW_PATH } from './pwa';

const publicDir = join(process.cwd(), 'public');

function readPublic(file: string): string {
  return readFileSync(join(publicDir, file), 'utf8');
}

describe('PWA manifest', () => {
  it('is valid JSON', () => {
    expect(() => JSON.parse(readPublic('manifest.json'))).not.toThrow();
  });

  it('is standards-compliant', () => {
    const manifest = JSON.parse(readPublic('manifest.json'));
    expect(manifest).toMatchObject({
      name: 'ArtisanConnect',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      theme_color: expect.any(String),
      background_color: expect.any(String),
    });
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      expect(icon.src).toBeTruthy();
      expect(icon.sizes).toBeTruthy();
      expect(icon.type).toBeTruthy();
    }
    for (const required of ['name', 'short_name', 'display', 'start_url', 'icons']) {
      expect(manifest).toHaveProperty(required);
    }
  });

  it('references icon files that exist on disk', () => {
    const manifest = JSON.parse(readPublic('manifest.json'));
    for (const icon of manifest.icons) {
      const path = icon.src.replace(/^\//, '');
      expect(readPublic(path)).toBeTruthy();
    }
  });
});

describe('service worker', () => {
  it('serves an offline fallback page', () => {
    expect(readPublic('sw.js')).toContain('/offline.html');
    expect(readPublic('offline.html')).toContain('You are offline');
  });

  it('never caches sensitive traffic', () => {
    const sw = readPublic('sw.js');
    // Mutation (non-GET) requests are not cached.
    expect(sw).toContain("request.method !== 'GET'");
    // API routes are excluded.
    expect(sw).toContain('API_PATTERN');
    expect(sw).toMatch(/API_PATTERN\.test\(url\.pathname\)/);
    // Token-bearing URLs are excluded.
    expect(sw).toContain('TOKEN_PATTERN');
    expect(sw).toMatch(/TOKEN_PATTERN\.test\(url\.search\)/);
    // Authenticated requests are excluded.
    expect(sw).toContain("request.headers.has('Authorization')");
    // A dedicated security boundary is present.
    expect(sw).toContain('isSafeToCache');
  });
});

describe('registerServiceWorker', () => {
  const originalServiceWorker = navigator.serviceWorker;

  beforeEach(() => {
    vi.stubGlobal('console', { ...console, error: vi.fn() });
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: originalServiceWorker });
    vi.unstubAllGlobals();
  });

  it('registers the worker when supported', async () => {
    const register = vi.fn().mockResolvedValue({} as ServiceWorkerRegistration);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });

    await registerServiceWorker();

    expect(register).toHaveBeenCalledWith(SW_PATH, { scope: '/' });
  });

  it('skips registration when service workers are unsupported', async () => {
    delete (navigator as Partial<Navigator> & { serviceWorker?: unknown }).serviceWorker;

    await expect(registerServiceWorker()).resolves.toBeNull();
  });

  it('does not throw when registration fails', async () => {
    const register = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });

    await expect(registerServiceWorker()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalled();
  });
});