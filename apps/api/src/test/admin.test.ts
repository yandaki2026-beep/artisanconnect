import { describe, it, expect } from 'vitest';
import { createApp, request, createUserDirect, prisma } from './helpers';

const app = createApp();

async function createAdminToken() {
  const admin = await createUserDirect({
    email: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'ADMIN',
  });
  const res = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: 'Password123!' });
  return res.body.data.accessToken as string;
}

async function createCustomer(role: 'CUSTOMER' | 'ARTISAN' = 'CUSTOMER') {
  const user = await createUserDirect({
    email: `adm-cust-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role,
  });
  if (role === 'ARTISAN') {
    await prisma.artisanProfile.create({
      data: { userId: user.id, firstName: 'Ade', lastName: 'Bello', onboardingCompleted: true },
    });
  } else {
    await prisma.customerProfile.create({
      data: { userId: user.id, firstName: 'Grace', lastName: 'Okafor' },
    });
  }
  return user;
}

async function loginToken(email: string) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: 'Password123!' });
  return res.body.data.accessToken as string;
}

describe('Admin authorization (FR-ADMIN-001)', () => {
  it('rejects non-admin roles from admin endpoints', async () => {
    const customer = await createCustomer('CUSTOMER');
    const token = await loginToken(customer.email);
    const res = await request(app).get('/api/v1/admin/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('requires authentication on admin endpoints', async () => {
    const res = await request(app).get('/api/v1/admin/users');
    expect(res.status).toBe(401);
  });
});

describe('User management (FR-ADMIN-002..005)', () => {
  it('lists users with pagination and filters', async () => {
    const token = await createAdminToken();
    await createCustomer('CUSTOMER');
    await createCustomer('ARTISAN');

    const res = await request(app)
      .get('/api/v1/admin/users?role=CUSTOMER&pageSize=5')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(1);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.users[0]).not.toHaveProperty('passwordHash');
  });

  it('returns the full profile of a user without secrets', async () => {
    const token = await createAdminToken();
    const customer = await createCustomer();
    const detail = await request(app)
      .get(`/api/v1/admin/users/${customer.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.user.email).toBe(customer.email);
    expect(detail.body.data.user.passwordHash).toBeUndefined();
  });

  it('suspends and reactivates a user; suspended user gets 403 on protected routes', async () => {
    const token = await createAdminToken();
    const customer = await createCustomer();
    const custToken = await loginToken(customer.email);

    const before = await request(app).get('/api/v1/bookings/customer/bookings').set('Authorization', `Bearer ${custToken}`);
    expect(before.status).toBe(200);

    const suspend = await request(app)
      .post(`/api/v1/admin/users/${customer.id}/suspend`)
      .set('Authorization', `Bearer ${token}`);
    expect(suspend.status).toBe(200);
    expect(suspend.body.data.user.isActive).toBe(false);

    const blocked = await request(app).get('/api/v1/bookings/customer/bookings').set('Authorization', `Bearer ${custToken}`);
    expect(blocked.status).toBe(403);

    const reactivate = await request(app)
      .post(`/api/v1/admin/users/${customer.id}/reactivate`)
      .set('Authorization', `Bearer ${token}`);
    expect(reactivate.status).toBe(200);
    const fresh = await loginToken(customer.email);
    const after = await request(app).get('/api/v1/bookings/customer/bookings').set('Authorization', `Bearer ${fresh}`);
    expect(after.status).toBe(200);
  });

  it('cannot suspend your own account', async () => {
    const admin = await createUserDirect({
      email: `adm-self-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
      role: 'ADMIN',
    });
    const token = await loginToken(admin.email);
    const res = await request(app)
      .post(`/api/v1/admin/users/${admin.id}/suspend`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
  });
});

describe('Categories & skills (FR-ADMIN-012/013)', () => {
  it('creates, updates, and deactivates a category', async () => {
    const token = await createAdminToken();
    const create = await request(app)
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Tailoring', description: 'Clothing and repairs' });
    expect(create.status).toBe(201);
    const categoryId = create.body.data.category.id;

    const deactivate = await request(app)
      .patch(`/api/v1/admin/categories/${categoryId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.category.isActive).toBe(false);

    const list = await request(app)
      .get('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${token}`);
    expect(list.body.data.categories.some((c: { id: string }) => c.id === categoryId)).toBe(false);
    const listAll = await request(app)
      .get('/api/v1/admin/categories?includeInactive=true')
      .set('Authorization', `Bearer ${token}`);
    expect(listAll.body.data.categories.some((c: { id: string }) => c.id === categoryId)).toBe(true);
  });

  it('creates and deactivates a skill within a category', async () => {
    const token = await createAdminToken();
    const category = await prisma.category.create({ data: { name: `Home-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` } });
    const create = await request(app)
      .post('/api/v1/admin/skills')
      .set('Authorization', `Bearer ${token}`)
      .send({ categoryId: category.id, name: 'Fan Repair' });
    expect(create.status).toBe(201);
    const skillId = create.body.data.skill.id;

    const deactivate = await request(app)
      .patch(`/api/v1/admin/skills/${skillId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
  });
});

describe('Audit log & stats (FR-ADMIN-009/015)', () => {
  it('lists audit entries with filters', async () => {
    const token = await createAdminToken();
    const customer = await createCustomer();
    await request(app).post(`/api/v1/admin/users/${customer.id}/suspend`).set('Authorization', `Bearer ${token}`);

    const res = await request(app)
      .get('/api/v1/admin/audit?action=ADMIN.USER')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.logs.length).toBeGreaterThan(0);
    expect(res.body.data.logs[0].action).toBe('ADMIN.USER.SUSPEND');
  });

  it('returns platform summary statistics without secrets', async () => {
    const token = await createAdminToken();
    const res = await request(app).get('/api/v1/admin/stats').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users).toBeGreaterThanOrEqual(0);
    expect(typeof res.body.data.artisans).toBe('number');
    expect(typeof res.body.data.bookings).toBe('number');
  });

  it('reads and updates the review edit window setting', async () => {
    const token = await createAdminToken();
    const list = await request(app).get('/api/v1/admin/settings').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.settings.find((s: { key: string }) => s.key === 'REVIEW_EDIT_WINDOW_HOURS')).toBeTruthy();

    const update = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ key: 'REVIEW_EDIT_WINDOW_HOURS', value: '24' });
    expect(update.status).toBe(200);
    expect(update.body.data.setting.value).toBe('24');
  });
});