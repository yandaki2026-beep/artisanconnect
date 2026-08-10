import { execSync } from 'child_process';
import path from 'path';

/**
 * Bootstraps the API database for E2E runs.
 * - Resets the isolated TEST_DATABASE_URL schema.
 * - Applies formal Prisma migrations.
 * - Runs the demonstration seed so the main user journeys have data.
 *
 * The API and web servers are launched by the Playwright `webServer` blocks
 * in playwright.config.ts.
 */
export default function globalSetup(): void {
  const databaseUrl =
    process.env.TEST_DATABASE_URL ??
    'postgresql://postgres:postgres@localhost:5432/artisan_connect_test?schema=public';

  console.log(`[e2e] Preparing database: ${databaseUrl}`);
  execSync('pnpm exec prisma migrate reset --force', {
    cwd: path.join(process.cwd(), 'apps/api'),
    env: { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'test' },
    stdio: 'inherit',
  });
}