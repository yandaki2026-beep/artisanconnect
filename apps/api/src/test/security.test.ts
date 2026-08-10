import { describe, it, expect } from 'vitest';
import { createApp, request, createUserDirect, prisma } from '../test/helpers';

const app = createApp();
const PASSWORD = 'Password123!';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

async function createArtisan() {
  const user = await createUserDirect({
    email: `art-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'ARTISAN',
  });
  await prisma.artisanProfile.create({
    data: { userId: user.id, firstName: 'Ade', lastName: 'Bello' },
  });
  return user.email;
}

async function login(email: string) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  return res.body.data.accessToken as string;
}

describe('Security hardening', () => {
  it('does not leak the framework version (x-powered-by)', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('sends security headers via helmet', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toMatch(/DENY|SAMEORIGIN/);
    expect(res.headers['content-security-policy']).toBeTruthy();
  });

  it('echoes the correlation id as x-request-id and generates one otherwise', async () => {
    const withCorr = await request(app)
      .get('/api/v1/health')
      .set('x-correlation-id', 'corr-12345');
    expect(withCorr.headers['x-request-id']).toBe('corr-12345');

    const withoutCorr = await request(app).get('/api/v1/health');
    expect(withoutCorr.headers['x-request-id']).toBeTruthy();
  });

  it('enforces a body size limit (413 for oversized payloads)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ email: 'a@b.c', password: 'x'.repeat(400 * 1024) }));
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": broken');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_JSON');
  });

  it('rejects disguised executables and archives during uploads (magic-byte sniffing)', async () => {
    const email = await createArtisan();
    const token = await login(email);

    const zipPolyglot = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.from('fake zip content'),
    ]);
    const res = await request(app)
      .post('/api/v1/artisan/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', zipPolyglot, { filename: 'evil.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE');

    const scriptLike = Buffer.from('<script>alert(1)</script>');
    const res2 = await request(app)
      .post('/api/v1/artisan/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', scriptLike, { filename: 'x.png', contentType: 'image/png' });
    expect(res2.status).toBe(400);
    expect(res2.body.error.code).toBe('INVALID_FILE');
  });

  it('still accepts genuine PNG uploads', async () => {
    const email = await createArtisan();
    const token = await login(email);
    const res = await request(app)
      .post('/api/v1/artisan/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', PNG, { filename: 'ok.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body.data.avatarUrl).toMatch(/^\/media\/avatar\//);
  });

  it('sets CORS headers for the configured origin with credentials', async () => {
    const res = await request(app)
      .options('/api/v1/health')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });
});