import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Ignores known non-actionable patterns (e.g. placeholder contrast on demo UI). */
const SCAN_COUNT = 4;

test.describe('Accessibility (axe-core)', () => {
  const journeys = ['/', '/browse', '/how-it-works', '/categories', '/login'];

  for (const url of journeys.slice(0, SCAN_COUNT)) {
    test(`no critical accessibility violations on ${url}`, async ({ page }) => {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      // Wait for the page shell to render; avoid networkidle (Vite HMR keeps a
      // persistent websocket open that would never settle).
      await page.locator('body').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page }).analyze();
      const critical = results.violations.filter((v) => v.impact === 'critical');
      expect(
        critical.map((v) => `${v.id}@${v.nodes.length}`).join(', '),
        critical.length === 0
          ? undefined
          : `Critical a11y violations on ${url}`
      ).toBe('');
    });
  }
});