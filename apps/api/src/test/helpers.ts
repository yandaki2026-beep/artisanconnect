import request from 'supertest';
import argon2 from 'argon2';
import { prisma } from '../lib/prisma';
import { createApp } from '../app';

export function extractCookie(
  res: request.Response,
  name: string
): string | null {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  if (!cookies) return null;
  const line = cookies.find((c) => c.startsWith(`${name}=`));
  return line ? line.split(';')[0] : null;
}

export function cookieHeader(cookie: string): { Cookie: string } {
  return { Cookie: cookie };
}

export async function createUserDirect(opts: {
  email: string;
  role: 'CUSTOMER' | 'ARTISAN' | 'ADMIN';
  password?: string;
  isActive?: boolean;
  isEmailVerified?: boolean;
  phone?: string;
}) {
  const password = opts.password ?? 'Password123!';
  const passwordHash = await argon2.hash(password);
  return prisma.user.create({
    data: {
      email: opts.email,
      passwordHash,
      role: opts.role,
      isActive: opts.isActive ?? true,
      isEmailVerified: opts.isEmailVerified ?? true,
      phone: opts.phone ?? null,
    },
  });
}

export { request, argon2, prisma, createApp };