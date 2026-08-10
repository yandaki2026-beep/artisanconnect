import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { env } from '../config/env';

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  jti: string;
  typ: 'refresh';
}

export function signRefreshToken(userId: string, sessionId: string): string {
  const payload: RefreshTokenPayload = {
    sub: userId,
    sid: sessionId,
    jti: randomUUID(),
    typ: 'refresh',
  };
  return jwt.sign(payload, env.REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d`,
    algorithm: 'HS256',
  });
}

export function decodeRefreshToken(token: string): RefreshTokenPayload {
  const payload = jwt.verify(token, env.REFRESH_SECRET, { algorithms: ['HS256'] }) as
    | RefreshTokenPayload
    | string;

  if (
    typeof payload === 'string' ||
    payload.typ !== 'refresh' ||
    !payload.sub ||
    !payload.sid ||
    !payload.jti
  ) {
    throw new Error('Invalid refresh token');
  }
  return { sub: payload.sub, sid: payload.sid, jti: payload.jti, typ: 'refresh' };
}