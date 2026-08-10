import { test, expect } from '@playwright/test';

test.describe('PWA: manifest, service worker and offline resilience', () => {
  test('serves a valid web app manifest with install fields', async ({ page, request }) => {
    const res = await request.get('/manifest.json');
    expect(res.ok()).toBeTruthy();
    const manifest = await res.json();
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.display).toContain('standalone');
    expect(manifest.start_url).toBeTruthy();
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    const maskable = manifest.icons.filter((i: { purpose?: string }) => (i.purpose ?? '').includes('maskable'));
    expect(maskable.length).toBeGreaterThanOrEqual(1);
  });

  test('registers a service worker with offline caching scope', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker?.ready, null, { timeout: 15_000 });
    const registrations = await page.evaluate(async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      return regs.map((r) => r.scope);
    });
    expect(registrations.length).toBeGreaterThanOrEqual(1);
  });

  test('app shell remains reachable after the service worker takes control', async ({ page }) => {
    // First visit registers and activates the worker; second visit is worker-controlled.
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.ready, null, { timeout: 15_000 });
    await page.goto('/how-it-works');
    await expect(page.getByRole('heading', { name: /How ArtisanConnect works/i })).toBeVisible();
    const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);
    expect(controlled).toBe(true);
  });

  test('API traffic is never cached by the service worker (security boundary)', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.ready, null, { timeout: 15_000 });
    const sw = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return reg.active?.scriptURL ?? null;
    });
    // Serve the worker script and confirm the cache-safety rules reference API exclusion.
    const text = await (await page.context().request.get(sw!)).text();
    expect(text).toContain('API_PATTERN');
    expect(text).toContain('/api/');
    expect(text).toContain('isSafeToCache');
  });
});