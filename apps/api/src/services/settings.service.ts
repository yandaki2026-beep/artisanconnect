import { prisma } from '../lib/prisma';

const DEFAULTS: Record<string, string> = {
  REVIEW_EDIT_WINDOW_HOURS: '168',
};

export async function getSetting(key: string): Promise<string> {
  const row = await prisma.applicationSetting.findUnique({ where: { key } });
  return row?.value ?? DEFAULTS[key] ?? '';
}

export async function getSettingInt(key: string, fallback = 0): Promise<number> {
  const raw = await getSetting(key);
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function upsertSetting(
  key: string,
  value: string,
  description?: string
): Promise<void> {
  await prisma.applicationSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value, description: description ?? null },
  });
}

export function listKnownSettings(): Array<{ key: string; description: string }> {
  return [
    { key: 'REVIEW_EDIT_WINDOW_HOURS', description: 'Hours a customer may edit their own review after submission.' },
  ];
}