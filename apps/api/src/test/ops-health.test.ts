import { describe, it, expect } from 'vitest';
import { createApp, request } from '../test/helpers';

const app = createApp();

describe('Ops endpoints: liveness & readiness', () => {
  it('GET /api/v1/health returns 200 with status ok and a timestamp', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(new Date(res.body.timestamp).getTime()).not.toBeNaN();
  });

  it('GET /api/v1/health leaks no secrets or environment values', async () => {
    const res = await request(app).get('/api/v1/health');
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/DATABASE_URL/i);
    expect(text).not.toMatch(/JWT_SECRET|REFRESH_SECRET/i);
    expect(text).not.toMatch(/password/i);
    expect(text).not.toMatch(/token/i);
    // No stack traces, no error detail.
    expect(text).not.toMatch(/stack|at /i);
  });

  it('GET /api/v1/ready reports database connectivity when the DB is reachable', async () => {
    const res = await request(app).get('/api/v1/ready');
    expect([200, 503]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body.status).toBe('ready');
      expect(res.body.database).toBe('connected');
    } else {
      expect(res.body.status).toBe('unavailable');
      expect(res.body.database).toBe('disconnected');
    }
  });

  it('GET /api/v1/healthy read-only endpoints are public (no auth challenge)', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
  });

  it('liveness/readiness are stable under a missing DB flag-free (no secret error body)', async () => {
    const res = await request(app).get('/api/v1/ready');
    // Whether 200 or 503, the payload must not leak the underlying query error.
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/SELECT/i);
    expect(text).not.toContain('stack');
    expect(text).not.toMatch(/connection (string|refused|error)/i);
  });
});