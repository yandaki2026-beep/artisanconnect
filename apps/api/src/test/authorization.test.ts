import { describe, it, expect } from 'vitest';
import express from 'express';
import { UserRole } from '@prisma/client';
import { createApp, request, createUserDirect } from '../test/helpers';
import { requireRoles, assertOwner } from '../middleware/authorize';
import { authenticate } from '../middleware/authenticate';
import { errorHandler } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import type { AuthRequest } from '../middleware/authenticate';

const PASSWORD = 'Password123!';
const app = createApp();

function buildProtectedApp() {
  const protectedApp = express();
  protectedApp.use(express.json());

  protectedApp.get(
    '/admin',
    authenticate,
    requireRoles(UserRole.ADMIN),
    (req, res) => {
      res.json({ role: (req as AuthRequest).user.role });
    }
  );

  protectedApp.get(
    '/authed',
    authenticate,
    requireRoles(UserRole.CUSTOMER, UserRole.ARTISAN, UserRole.ADMIN),
    (req, res) => {
      res.json({ role: (req as AuthRequest).user.role });
    }
  );

  protectedApp.get(
    '/owner/:id',
    authenticate,
    asyncHandler(async (req, res) => {
      const auth = req as AuthRequest;
      assertOwner(req.params.id, auth.user);
      res.json({ owned: true });
    })
  );

  protectedApp.use(errorHandler);
  return protectedApp;
}

const protectedApp = buildProtectedApp();

async function tokenFor(email: string) {
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password: PASSWORD });
  return res.body.data.accessToken as string;
}

describe('Role and ownership authorization', () => {
  it('rejects unauthenticated access to a protected route', async () => {
    const res = await request(protectedApp).get('/admin');
    expect(res.status).toBe(401);
  });

  it('rejects a CUSTOMER from an ADMIN-only route (403)', async () => {
    await createUserDirect({ email: 'customer.gate@example.com', role: 'CUSTOMER' });
    const token = await tokenFor('customer.gate@example.com');
    const res = await request(protectedApp)
      .get('/admin')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an ADMIN on an ADMIN-only route (200)', async () => {
    await createUserDirect({ email: 'admin.gate@example.com', role: 'ADMIN' });
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin.gate@example.com', password: PASSWORD });
    const token = login.body.data.accessToken as string;

    const res = await request(protectedApp)
      .get('/admin')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.role).toBe(UserRole.ADMIN);
  });

  it('allows access to a route accepting the caller role', async () => {
    await createUserDirect({ email: 'anyrole.gate@example.com', role: 'CUSTOMER' });
    const token = await tokenFor('anyrole.gate@example.com');
    const res = await request(protectedApp)
      .get('/authed')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('forbids a user from accessing a resource they do not own (403)', async () => {
    const other = await createUserDirect({ email: 'owner.b@example.com', role: 'CUSTOMER' });
    await createUserDirect({ email: 'owner.a@example.com', role: 'CUSTOMER' });
    const token = await tokenFor('owner.a@example.com');

    const res = await request(protectedApp)
      .get(`/owner/${other.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows a user to access their own resource', async () => {
    const owner = await createUserDirect({ email: 'owner.self@example.com', role: 'CUSTOMER' });
    const token = await tokenFor('owner.self@example.com');

    const res = await request(protectedApp)
      .get(`/owner/${owner.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});