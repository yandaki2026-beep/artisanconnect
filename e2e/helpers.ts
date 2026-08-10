import { expect, Page } from '@playwright/test';

export const SEED = {
  password: 'Password123!',
  customer: { email: 'customer1@artisanconnect.test', role: 'CUSTOMER' },
  artisan: { email: 'artisan1@artisanconnect.test', role: 'ARTISAN' },
  admin: { email: 'admin@artisanconnect.test', role: 'ADMIN' },
} as const;

export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  // The login form uses un-labelled controls; target them by input type.
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  // Wait for the login POST to complete so the refresh cookie is committed and the
  // in-memory access token is set before any subsequent navigation (hard page.goto
  // after login relies on the refresh-cookie session restore).
  const loginResponse = page.waitForResponse(
    (r) => r.url().includes('/api/v1/auth/login'),
    { timeout: 15_000 },
  );
  await page.getByRole('button', { name: 'Sign in' }).click();
  await loginResponse;
}

/** Dismiss the PWA install prompt if the browser surfaces one. */
export async function dismissInstallPrompt(page: Page): Promise<void> {
  const dialog = page.locator('[class*="beforeinstallprompt"]');
  if (await dialog.isVisible().catch(() => false)) {
    await dialog.press('Escape');
  }
}

export async function expectDashboard(page: Page, role: string): Promise<void> {
  const expected = {
    CUSTOMER: '/app/customer',
    ARTISAN: '/app/artisan',
    ADMIN: '/app/admin',
  }[role];
  await expect(page).toHaveURL(new RegExp(expected!));
}