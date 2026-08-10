/**
 * Database smoke check (Prompt 11).
 *
 * Verifies, against the isolated test database:
 *   1. Formal Prisma migrations apply cleanly (`prisma migrate deploy`).
 *   2. The demonstration seed runs to completion.
 *   3. The seeded data set matches the documented expectations (counts).
 *
 * Abuse: run via `pnpm --filter api run test:smoke:db`. Exits non-zero on any
 * failure or expectation mismatch so CI/scripts can gate on it.
 */
import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';
import { TEST_DATABASE_URL } from './testDbUrl';

const prisma = new PrismaClient({ datasources: { db: { url: TEST_DATABASE_URL } } });

let failures = 0;

function check(label: string, actual: number, expected: number): void {
  const ok = actual === expected;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}: expected ${expected}, got ${actual}`);
  if (!ok) failures += 1;
}

function run(cmd: string): void {
  console.log(`$ ${cmd}`);
  execSync(cmd, { stdio: 'inherit', env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL } });
}

async function main(): Promise<void> {
  console.log(`Using test database: ${TEST_DATABASE_URL}`);

  run('pnpm exec prisma migrate deploy');
  run('pnpm exec prisma db seed');

  const users = await prisma.user.count();
  const categories = await prisma.category.count();
  const skills = await prisma.skill.count();
  const states = await prisma.state.count();
  const cities = await prisma.city.count();
  const artisans = await prisma.artisanProfile.count();
  const customers = await prisma.customerProfile.count();
  const bookings = await prisma.booking.count();
  const reviews = await prisma.review.count();
  const verifications = await prisma.verificationRequest.count();
  const settings = await prisma.applicationSetting.count();
  const notifications = await prisma.notification.count();

  check('users (1 admin + 5 customers + 10 artisans)', users, 16);
  check('categories', categories, 6);
  check('skills', skills, 18);
  check('states (36 + FCT)', states, 37);
  check('cities (all LGAs)', cities, 768);
  check('customer profiles', customers, 5);
  check('artisan profiles', artisans, 10);
  check('bookings (15 completed + 6 variety)', bookings, 21);
  check('reviews (one per completed booking)', reviews, 15);
  check('verification requests (1 pending sample)', verifications, 1);
  check('application settings', settings, 1);
  check('notifications', notifications, 1);

  await prisma.$disconnect();

  if (failures > 0) {
    console.error(`DB smoke check FAILED with ${failures} mismatch(es).`);
    process.exit(1);
  }
  console.log('DB smoke check PASSED.');
}

main().catch((err) => {
  console.error('DB smoke check errored:', err);
  process.exit(1);
});