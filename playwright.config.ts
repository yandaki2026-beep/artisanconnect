import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const root = process.cwd();

export default defineConfig({
  testDir: path.join(root, 'e2e'),
  globalSetup: path.join(root, 'e2e/global-setup.ts'),
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list']],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter api exec tsx src/index.ts',
      url: 'http://localhost:4000/api/v1/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: '4000',
        DATABASE_URL:
          process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/artisan_connect_test?schema=public',
        CORS_ORIGIN: 'http://localhost:5173',
      },
    },
    {
      command: 'pnpm --filter web exec vite --port 5173 --strictPort',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ...process.env,
        VITE_API_BASE_URL: 'http://localhost:4000/api/v1',
      },
    },
  ],
});