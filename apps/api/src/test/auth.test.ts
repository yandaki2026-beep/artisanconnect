import { describe, it, expect } from 'vitest';
import { UserRole } from '@prisma/client';
import { createApp, request, createUserDirect, extractCookie, cookieHeader } from '../test/helpers';
import { prisma } from '../lib/prisma';
import { hashToken } from '../utils/crypto';
import { REFRESH_COOKIE_NAME } from '../utils/cookies';

const app = createApp();
const PASSWORD = 'Password123!';

const payload = (email: string, extra: Record<string, unknown> = {}) => ({
  firstName: 'Alex',
  lastName: 'Ace',
  email,
  password: PASSWORD,
  ...extra,
});

describe('POST /api/v1/auth/register/customer', () => {
  it('registers a customer (201)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/customer')
      .send(payload('ada@example.com'));

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('ada@example.com');
    expect(res.body.data.user.role).toBe(UserRole.CUSTOMER);
    expect(res.body.data.user.isEmailVerified).toBe(false);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app)
      .post('/api/v1/auth/register/customer')
      .send(payload('dup@example.com'));

    const res = await request(app)
      .post('/api/v1/auth/register/customer')
      .send(payload('dup@example.com'));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('rejects a weak password with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/customer')
      .send(payload('weak@example.com', { password: 'weakpass' }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('normalizes email (trim + lowercase)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/customer')
      .send(payload('  Ada@Example.COM '));

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('ada@example.com');
  });
});

describe('POST /api/v1/auth/register/artisan', () => {
  it('registers an artisan with 201', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register/artisan')
      .send(payload('dan@example.com', { businessName: 'Dan Plumb Works', bio: 'Plumber' }));

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe(UserRole.ARTISAN);

    const artisan = await prisma.artisanProfile.findUnique({
      where: { userId: res.body.data.user.id },
    });
    expect(artisan?.businessName).toBe('Dan Plumb Works');
  });
});

describe('POST /api/v1/auth/login', () => {
  it('logs in successfully and sets an httpOnly refresh cookie', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('login@example.com'));

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe('login@example.com');

    const cookie = extractCookie(res, REFRESH_COOKIE_NAME);
    expect(cookie).not.toBeNull();
    const rawCookies = (res.headers['set-cookie'] as unknown as string[]) ?? [];
    expect(rawCookies.some((c) => c.includes('HttpOnly'))).toBe(true);
  });

  it('rejects an invalid password with 401', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('fail@example.com'));

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'fail@example.com', password: 'WrongPass1!' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects an unknown email with 401 (no enumeration)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ghost@example.com', password: PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('blocks a disabled account with 403', async () => {
    const user = await createUserDirect({
      email: 'suspended@example.com',
      role: 'CUSTOMER',
      isActive: false,
    });
    void user;

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'suspended@example.com', password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
  });
});

describe('GET /api/v1/auth/me', () => {
  async function login(email: string) {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD });
    return res.body.data.accessToken as string;
  }

  it('returns the current user with a valid token', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('me@example.com'));
    const token = await login('me@example.com');

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@example.com');
  });

  it('rejects a missing token with 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects a garbage token with 401', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });
});

describe('Refresh rotation and reuse detection', () => {
  it('rotates the refresh token and reuses give 401', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('rot@example.com'));
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'rot@example.com', password: PASSWORD });
    const cookie1 = extractCookie(loginRes, REFRESH_COOKIE_NAME)!;

    // First refresh: rotates token
    const ref1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set(cookieHeader(cookie1!));
    expect(ref1.status).toBe(200);
    expect(ref1.body.data.accessToken).toBeTruthy();
    const cookie2 = extractCookie(ref1, REFRESH_COOKIE_NAME)!;
    expect(cookie2.split('=')[1]).not.toBe(cookie1.split('=')[1]);

    // Second refresh with the fresh token succeeds
    const ref2 = await request(app)
      .post('/api/v1/auth/refresh')
      .set(cookieHeader(cookie2!));
    expect(ref2.status).toBe(200);

    // Reusing the now-old cookie1 is detected and revokes the family
    const reused = await request(app)
      .post('/api/v1/auth/refresh')
      .set(cookieHeader(cookie1!));
    expect(reused.status).toBe(401);
    expect(reused.body.error.code).toBe('REUSED_REFRESH_TOKEN');

    // Even the previously valid rotated token is now revoked
    const postReuse = await request(app)
      .post('/api/v1/auth/refresh')
      .set(cookieHeader(cookie2!));
    expect(postReuse.status).toBe(401);

    const sessions = await prisma.userSession.count();
    expect(sessions).toBe(0);
  });
});

describe('POST /api/v1/auth/logout', () => {
  it('invalidates the session and clears the cookie', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('out@example.com'));
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'out@example.com', password: PASSWORD });
    const cookie = extractCookie(loginRes, REFRESH_COOKIE_NAME)!;

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set(cookieHeader(cookie!));
    expect(res.status).toBe(204);

    const after = await request(app)
      .post('/api/v1/auth/refresh')
      .set(cookieHeader(cookie!));
    expect(after.status).toBe(401);
  });
});

describe('Password change and reset', () => {
  it('changes password successfully after verifying current password', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('cp@example.com'));
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cp@example.com', password: PASSWORD });
    const token = loginRes.body.data.accessToken as string;
    const cookie = extractCookie(loginRes, REFRESH_COOKIE_NAME)!;

    const res = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .set(cookieHeader(cookie!))
      .send({ currentPassword: PASSWORD, newPassword: 'NewPassword9!' });

    expect(res.status).toBe(200);
    expect(res.body.data.changed).toBe(true);

    const loginNew = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cp@example.com', password: 'NewPassword9!' });
    expect(loginNew.status).toBe(200);

    const loginOld = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cp@example.com', password: PASSWORD });
    expect(loginOld.status).toBe(401);
  });

  it('rejects a wrong current password', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('cpw@example.com'));
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cpw@example.com', password: PASSWORD });
    const token = loginRes.body.data.accessToken as string;

    const res = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPass1!', newPassword: 'NewPassword9!' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('resets password via a valid reset token and revokes sessions', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('rp@example.com'));
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'rp@example.com' } });

    // Create an accepted reset token with a full login session first
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'rp@example.com', password: PASSWORD });
    expect(loginRes.status).toBe(200);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: hashToken('reset-token-fixed'),
        expiresAt: new Date(Date.now() + 1000 * 60 * 30),
      },
    });

    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'reset-token-fixed', newPassword: 'ResetPassword9!' });
    expect(res.status).toBe(200);

    // old sessions revoked
    expect(await prisma.userSession.count()).toBe(0);

    const loginNew = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'rp@example.com', password: 'ResetPassword9!' });
    expect(loginNew.status).toBe(200);
  });

  it('rejects an invalid reset token with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ token: 'nope', newPassword: 'NewPassword9!' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_PASSWORD_RESET_TOKEN');
  });

  it('forgot-password returns sent for both known and unknown emails (anti-enumeration)', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('fp@example.com'));

    const known = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'fp@example.com' });
    expect(known.status).toBe(200);

    const unknown = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'doesnotexist@example.com' });
    expect(unknown.status).toBe(200);
  });
});

describe('Email verification', () => {
  it('verifies an email with a valid token', async () => {
    await request(app).post('/api/v1/auth/register/customer').send(payload('ev@example.com'));
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'ev@example.com' } });

    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token: hashToken('verify-token-fixed'),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      },
    });

    const res = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: 'verify-token-fixed' });
    expect(res.status).toBe(200);

    const refreshed = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(refreshed.isEmailVerified).toBe(true);
  });

  it('rejects an invalid email token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: 'bad-token' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_EMAIL_TOKEN');
  });
});