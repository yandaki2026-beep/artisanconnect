import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { env } from '../config/env';
import { generateRandomToken, hashToken } from '../utils/crypto';
import { signAccessToken } from '../middleware/authenticate';
import { logAudit } from './audit.service';
import { getEmailAdapter } from './email.service';
import { signRefreshToken, decodeRefreshToken } from '../utils/refreshTokens';

const MINUTES_MS = 60 * 1000;
const DAYS_MS = 24 * 60 * 60 * 1000;

function minutesFromNow(minutes: number): Date {
  return new Date(Date.now() + minutes * MINUTES_MS);
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAYS_MS);
}

export interface NewUserInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface CurrentUser {
  id: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  isActive: boolean;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: CurrentUser;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toCurrentUser(row: {
  id: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  isActive: boolean;
}): CurrentUser {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    isEmailVerified: row.isEmailVerified,
    isActive: row.isActive,
  };
}

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  role: true,
  isEmailVerified: true,
  isActive: true,
} as const;

export async function register(
  input: NewUserInput,
  role: UserRole,
  profile: { businessName?: string; bio?: string } | null
): Promise<CurrentUser> {
  const email = normalizeEmail(input.email);
  const passwordHash = await argon2.hash(input.password);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
  }

  const user = await prisma.user.create({
    data: {
      email,
      phone: input.phone ?? null,
      passwordHash,
      role,
      isActive: true,
      isEmailVerified: false,
      customerProfile:
        role === UserRole.CUSTOMER
          ? { create: { firstName: input.firstName, lastName: input.lastName } }
          : undefined,
      artisanProfile:
        role === UserRole.ARTISAN
          ? {
              create: {
                firstName: input.firstName,
                lastName: input.lastName,
                businessName: profile?.businessName ?? null,
                bio: profile?.bio ?? null,
              },
            }
          : undefined,
    },
    select: PUBLIC_USER_SELECT,
  });

  await issueVerificationEmail(user.id, user.email);
  await logAudit({ action: 'USER.REGISTER', userId: user.id });
  return toCurrentUser(user);
}

async function createSession(
  userId: string,
  ip?: string,
  userAgent?: string
): Promise<string> {
  const sessionId = randomUUID();
  const refreshToken = signRefreshToken(userId, sessionId);
  await prisma.userSession.create({
    data: {
      id: sessionId,
      userId,
      refreshToken: hashToken(refreshToken),
      expiresAt: daysFromNow(env.REFRESH_TOKEN_TTL_DAYS),
      ipAddress: ip ?? null,
      userAgent: userAgent ?? null,
    },
  });
  return refreshToken;
}

export async function login(
  email: string,
  password: string,
  meta: { ip?: string; userAgent?: string }
): Promise<AuthResult> {
  const normalized = normalizeEmail(email);
  const user = await prisma.user.findUnique({
    where: { email: normalized },
    select: {
      id: true,
      email: true,
      role: true,
      isEmailVerified: true,
      isActive: true,
      passwordHash: true,
    },
  });

  const valid = user ? await argon2.verify(user.passwordHash, password) : false;

  if (!user || !valid) {
    await logAudit({ action: 'LOGIN_FAILED', userId: user?.id, ip: meta.ip });
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  if (!user.isActive) {
    await logAudit({ action: 'LOGIN_BLOCKED', userId: user.id, ip: meta.ip });
    throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been disabled');
  }

  const refreshToken = await createSession(user.id, meta.ip, meta.userAgent);
  const accessToken = signAccessToken(user.id, user.role);
  await logAudit({ action: 'LOGIN_SUCCESS', userId: user.id, ip: meta.ip });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      isActive: user.isActive,
    },
  };
}

export async function refreshSession(
  presentedRefreshToken: string,
  meta: { ip?: string; userAgent?: string }
): Promise<AuthResult> {
  let payload;
  try {
    payload = decodeRefreshToken(presentedRefreshToken);
  } catch {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid or expired refresh token');
  }

  const session = await prisma.userSession.findUnique({
    where: { id: payload.sid },
    select: { id: true, userId: true, expiresAt: true, refreshToken: true },
  });

  if (session && session.expiresAt < new Date()) {
    await prisma.userSession.delete({ where: { id: session.id } });
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token has expired');
  }

  if (!session) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session not found');
  }

  const storedHash = session.refreshToken;
  const presentedHash = hashToken(presentedRefreshToken);

  if (storedHash !== presentedHash) {
    // The presented token does not match the session's current token:
    // a rotated token was replayed. Revoke the whole token family.
    await prisma.userSession.deleteMany({ where: { userId: session.userId } });
    await logAudit({ action: 'REFRESH_TOKEN_REUSE', userId: session.userId, ip: meta.ip });
    throw new AppError(401, 'REUSED_REFRESH_TOKEN', 'Refresh token reuse detected');
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: PUBLIC_USER_SELECT,
  });
  if (!user) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session user not found');
  }
  if (!user.isActive) {
    await prisma.userSession.deleteMany({ where: { userId: user.id } });
    throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been disabled');
  }

  const nextRefreshToken = signRefreshToken(user.id, session.id);
  await prisma.userSession.update({
    where: { id: session.id },
    data: { refreshToken: hashToken(nextRefreshToken), expiresAt: daysFromNow(env.REFRESH_TOKEN_TTL_DAYS) },
  });

  await logAudit({ action: 'REFRESH_TOKEN_ROTATED', userId: user.id, ip: meta.ip });

  return {
    accessToken: signAccessToken(user.id, user.role),
    refreshToken: nextRefreshToken,
    user: toCurrentUser(user),
  };
}

export async function logout(presentedRefreshToken: string): Promise<void> {
  let payload;
  try {
    payload = decodeRefreshToken(presentedRefreshToken);
  } catch {
    return;
  }
  await prisma.userSession.deleteMany({ where: { id: payload.sid } });
}

export async function logoutAll(userId: string): Promise<void> {
  await prisma.userSession.deleteMany({ where: { userId } });
}

export async function getCurrentUser(userId: string): Promise<CurrentUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
  });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return toCurrentUser(user);
}

export async function resendVerificationEmail(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true },
  });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  await issueVerificationEmail(user.id, user.email);
}

async function issueVerificationEmail(userId: string, email: string): Promise<void> {
  const token = generateRandomToken(24);
  const expiresAt = minutesFromNow(env.EMAIL_VERIFY_TOKEN_TTL_MIN);
  await prisma.emailVerificationToken.create({
    data: { userId, token: hashToken(token), expiresAt },
  });
  const url = `${env.FRONTEND_URL}/verify-email?token=${token}`;
  await getEmailAdapter().send({
    to: email,
    subject: 'Verify your ArtisanConnect email',
    text: `Verify your email by visiting: ${url}`,
    html: `<p>Click <a href="${url}">here</a> to verify your ArtisanConnect email.</p>`,
  });
}

export async function verifyEmail(token: string): Promise<void> {
  const tokenHash = hashToken(token);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { token: tokenHash },
    select: { id: true, userId: true, expiresAt: true },
  });
  if (!record || record.expiresAt < new Date()) {
    throw new AppError(400, 'INVALID_EMAIL_TOKEN', 'Invalid or expired verification token');
  }
  await prisma.$transaction([
    prisma.emailVerificationToken.delete({ where: { id: record.id } }),
    prisma.user.update({ where: { id: record.userId }, data: { isEmailVerified: true } }),
  ]);
  await logAudit({ action: 'EMAIL_VERIFIED', userId: record.userId });
}

export async function forgotPassword(email: string, ip?: string): Promise<void> {
  const normalized = normalizeEmail(email);
  const user = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true, email: true },
  });
  if (!user) return; // anti-enumeration
  const token = generateRandomToken(24);
  const expiresAt = minutesFromNow(env.PASSWORD_RESET_TOKEN_TTL_MIN);
  await prisma.passwordResetToken.create({
    data: { userId: user.id, token: hashToken(token), expiresAt },
  });
  const url = `${env.FRONTEND_URL}/reset-password?token=${token}`;
  await getEmailAdapter().send({
    to: user.email,
    subject: 'Reset your ArtisanConnect password',
    text: `Reset your password by visiting: ${url}`,
    html: `<p>Click <a href="${url}">here</a> to reset your ArtisanConnect password.</p>`,
  });
  await logAudit({ action: 'PASSWORD_RESET_REQUESTED', userId: user.id, ip });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const tokenHash = hashToken(token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { token: tokenHash },
    select: { id: true, userId: true, expiresAt: true },
  });
  if (!record || record.expiresAt < new Date()) {
    throw new AppError(400, 'INVALID_PASSWORD_RESET_TOKEN', 'Invalid or expired reset token');
  }
  const passwordHash = await argon2.hash(newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.userSession.deleteMany({ where: { userId: record.userId } }),
    prisma.passwordResetToken.delete({ where: { id: record.id } }),
  ]);
  await logAudit({ action: 'PASSWORD_RESET_COMPLETED', userId: record.userId });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  ip?: string
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');

  const valid = await argon2.verify(user.passwordHash, currentPassword);
  if (!valid) throw new AppError(400, 'INVALID_CREDENTIALS', 'Current password is incorrect');
  if (await argon2.verify(user.passwordHash, newPassword)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'New password must differ from current password');
  }

  const passwordHash = await argon2.hash(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  await logAudit({ action: 'PASSWORD_CHANGED', userId, ip });
}