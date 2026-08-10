import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { decodeRefreshToken, signRefreshToken } from '../utils/refreshTokens';

const userId = '00000000-0000-4000-8000-000000000001';
const sessionId = '00000000-0000-4000-8000-000000000002';

describe('refresh token UTC helpers', () => {
  it('signs a token carrying sub, sid, jti and typ=refresh', () => {
    const token = signRefreshToken(userId, sessionId);
    const decoded = jwt.decode(token) as jwt.JwtPayload | null;
    expect(decoded).toBeTruthy();
    expect(decoded?.sub).toBe(userId);
    expect(decoded?.sid).toBe(sessionId);
    expect(decoded?.typ).toBe('refresh');
    expect(decoded?.jti).toBeTruthy();
  });

  it('creates a fresh jti on every issue', () => {
    const t1 = decodeRefreshToken(signRefreshToken(userId, sessionId));
    const t2 = decodeRefreshToken(signRefreshToken(userId, sessionId));
    expect(t1.jti).not.toBe(t2.jti);
  });

  it('decodes a valid refresh token back to its payload', () => {
    const token = signRefreshToken(userId, sessionId);
    expect(decodeRefreshToken(token)).toEqual({
      sub: userId,
      sid: sessionId,
      jti: expect.any(String),
      typ: 'refresh',
    });
  });

  it('rejects tokens that are not marked as refresh', () => {
    const accessLike = jwt.sign({ sub: userId, typ: 'access' }, env.REFRESH_SECRET, { algorithm: 'HS256' });
    expect(() => decodeRefreshToken(accessLike)).toThrow('Invalid refresh token');
  });

  it('rejects tokens missing required claims', () => {
    const bare = jwt.sign({ typ: 'refresh' }, env.REFRESH_SECRET, { algorithm: 'HS256' });
    expect(() => decodeRefreshToken(bare)).toThrow('Invalid refresh token');
  });

  it('rejects a token signed with the wrong secret', () => {
    const forged = jwt.sign({ sub: userId, sid: sessionId, jti: 'x', typ: 'refresh' }, 'not-the-refresh-secret', {
      algorithm: 'HS256',
    });
    expect(() => decodeRefreshToken(forged)).toThrow();
  });
});