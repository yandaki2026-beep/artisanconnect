import { describe, it, expect, vi } from 'vitest';
import type { Response } from 'express';
import { setRefreshCookie, clearRefreshCookie, REFRESH_COOKIE_NAME } from '../utils/cookies';
import { env } from '../config/env';

function mockRes(): { res: Response; calls: { name: string; opts?: Record<string, unknown> }[] } {
  const calls: { name: string; opts?: Record<string, unknown> }[] = [];
  const res = {
    cookie: vi.fn((name: string, _value: string, opts: Record<string, unknown>) => {
      calls.push({ name, opts });
    }),
    clearCookie: vi.fn((name: string, opts: Record<string, unknown>) => {
      calls.push({ name, opts });
    }),
  } as unknown as Response;
  return { res, calls };
}

describe('refresh cookie helpers', () => {
  it('sets a cookie with the configured name and HttpOnly path', () => {
    const { res, calls } = mockRes();
    setRefreshCookie(res, 'token-value');
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe(REFRESH_COOKIE_NAME);
    expect(REFRESH_COOKIE_NAME).toBe(env.COOKIE_NAME);
    expect(calls[0].opts?.httpOnly).toBe(true);
    expect(calls[0].opts?.path).toBe('/api/v1/auth');
    expect(calls[0].opts?.maxAge).toBe(env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  });

it('propagates COOKIE_SECURE and COOKIE_SAME_SITE from env', () => {
    const { res, calls } = mockRes();
    setRefreshCookie(res, 'tok');
    expect(calls[0].opts?.secure).toBe(env.COOKIE_SECURE);
    expect(calls[0].opts?.sameSite).toBe(env.COOKIE_SAME_SITE);
  });

  it('clears the cookie on the same path', () => {
    const { res, calls } = mockRes();
    clearRefreshCookie(res);
    expect(calls).toHaveLength(1);
    expect(calls[0].name).toBe(REFRESH_COOKIE_NAME);
    expect(calls[0].opts?.path).toBe('/api/v1/auth');
  });
});