import { test, expect } from '@playwright/test';
import { login, SEED, expectDashboard } from './helpers';

test.describe('Authentication journeys', () => {
  test('customer can sign in and reach the customer dashboard', async ({ page }) => {
    await login(page, SEED.customer.email, SEED.password);
    await expectDashboard(page, SEED.customer.role);
    await expect(page.getByRole('button', { name: 'Bookings' })).toBeVisible();
  });

  test('artisan can sign in and reach the artisan dashboard', async ({ page }) => {
    await login(page, SEED.artisan.email, SEED.password);
    await expectDashboard(page, SEED.artisan.role);
  });

  test('admin can sign in and reach the admin dashboard', async ({ page }) => {
    await login(page, SEED.admin.email, SEED.password);
    await expectDashboard(page, SEED.admin.role);
  });

  test('wrong password shows an error and stays logged out', async ({ page }) => {
    await login(page, SEED.customer.email, 'WrongPass123!');
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('role guards redirect cross-role access to the user dashboard', async ({ page }) => {
    // An artisan who somehow lands on the customer route is redirected to their own dashboard.
    await login(page, SEED.artisan.email, SEED.password);
    await page.goto('/app/customer');
    await expect(page).toHaveURL(/\/app\/artisan/);
  });

  test('seed users are completed onboards and can sign out', async ({ page }) => {
    await login(page, SEED.customer.email, SEED.password);
    await expectDashboard(page, SEED.customer.role);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});