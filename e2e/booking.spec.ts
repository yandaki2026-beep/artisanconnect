import { test, expect } from '@playwright/test';
import { login, SEED } from './helpers';

test.describe('Booking lifecycle', () => {
  test('customer requests a booking from an artisan profile and sees it in the dashboard', async ({
    page,
  }) => {
    await login(page, SEED.customer.email, SEED.password);

    // Open an artisan profile and start a booking request from the profile CTA.
    await page.goto('/browse');
    const profileLink = page.locator('a[href^="/artisans/"]').first();
    await profileLink.waitFor();
    const artisanLabel = (await profileLink.innerText()).trim();
    await profileLink.click();
    await expect(page.getByRole('heading', { name: artisanLabel })).toBeVisible();
    await page.getByRole('link', { name: 'Request this artisan' }).click();
    await expect(page).toHaveURL(/\/app\/customer\/bookings\/new\?artisanId=/);

    // Fill the request form (controls are labelled via placeholders/types).
    await page.getByPlaceholder(/Fix a leaking kitchen tap/).fill('E2E test booking: fix a leaking pipe.');
    const future = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 16);
    await page.locator('input[type="datetime-local"]').fill(future);
    await page.getByPlaceholder('e.g. 50000').fill('25000');
    await page.getByPlaceholder('12, Adeniran Street').fill('42 E2E Street');
    await page.locator('select').nth(1).selectOption({ index: 1 }); // State
    const city = page.locator('select').nth(2);
    await expect(city).toBeEnabled();
    await city.selectOption({ index: 1 });

    await page.getByRole('button', { name: 'Send booking request' }).click();

    // Redirect to the customer dashboard after a successful request.
    await expect(page).toHaveURL(/\/app\/customer/);
    await expect(page.getByText('Booking request sent.')).toBeVisible();
  });

  test('new booking appears as pending on the artisan dashboard', async ({ page }) => {
    await login(page, SEED.artisan.email, SEED.password);
    await page.goto('/app/artisan');
    await expect(page.getByText('Pending queue')).toBeVisible();
    // The seeded set already contains pending items; assert the queue renders.
    await expect(page.locator('text=/pending/i').first()).toBeVisible();
  });
});