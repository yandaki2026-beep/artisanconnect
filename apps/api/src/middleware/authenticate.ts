import { Request } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler';

export interface AuthUser {
  id: string;
  role: UserRole;
  isEmailVerified: boolean;
  isActive: boolean;
  email: string;
}

export interface AuthRequest extends Request {
  user: AuthUser;
}

interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  type: 'access';
}

export function signAccessToken(userId: string, role: UserRole): string {
  const payload: AccessTokenPayload = { sub: userId, role, type: 'access' };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export const authenticate = asyncHandler(async (req: Request, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
  }
  const token = header.slice('Bearer '.length).trim();

  let payload: AccessTokenPayload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired access token');
  }

  if (payload.type !== 'access' || !payload.sub) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid access token');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, isActive: true, isEmailVerified: true, email: true },
  });

  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Account not found');
  }
  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Account is disabled');
  }

  (req as AuthRequest).user = {
    id: user.id,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    isActive: user.isActive,
    email: user.email,
  };

  next();
});