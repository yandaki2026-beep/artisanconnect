import { test, expect } from '@playwright/test';

test.describe('Public discovery journey', () => {
  test('home page loads categories and featured artisans', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Find the right artisan/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Browse by category' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Featured artisans' })).toBeVisible();
    // Seeded categories should render (e.g. Electrician, Plumber).
    await expect(page.getByText('Electrician', { exact: true })).toBeVisible();
  });

  test('category card navigates to a filtered browse page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Plumber' }).click();
    await expect(page).toHaveURL(/\/browse\?category=Plumber/);
    await expect(page.getByRole('heading', { name: /Find an artisan/ })).toBeVisible();
  });

  test('hero search navigates to browse with the query', async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder(/Search artisans/).fill('electrician');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/\/browse\?q=electrician/);
  });

  test('browse page lists seeded artisans and supports server-side filters', async ({ page }) => {
    await page.goto('/browse');
    // Server-side search for a known seed trade. The keyword input debounces the
    // query into the URL itself; there is no separate search button.
    await page.getByPlaceholder(/By name, business, skill or trade/).fill('plumber');
    await expect(page).toHaveURL(/\/browse\?q=plumber/);
    await expect(page.locator('a[href^="/artisans/"]').first()).toBeVisible();
    // The results header shows a count.
    await expect(page.locator('text=/result|artisan/i').first()).toBeVisible();
  });

  test('artisan profile page shows name, rating and service areas', async ({ page }) => {
    await page.goto('/browse');
    const profileLink = page.locator('a[href^="/artisans/"]').first();
    await profileLink.waitFor();
    const href = await profileLink.getAttribute('href');
    await page.goto(href!);
    await expect(page.getByRole('heading', { name: /Artisan \d+ Services/ })).toBeVisible();
    await expect(page.getByText(/₦/)).toBeVisible();
    await expect(page.getByText(/reviews/)).toBeVisible();
  });

  test('unknown artisan id shows a friendly not-found state', async ({ page }) => {
    await page.goto('/artisans/00000000-0000-4000-8000-00000000dead');
    await expect(page.getByText('Artisan not found')).toBeVisible();
  });
});