import { execSync } from 'child_process';
import { TEST_DATABASE_URL } from './testDbUrl';

export default function globalSetup(): void {
  execSync('pnpm exec prisma migrate reset --force --skip-seed', {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });
}
