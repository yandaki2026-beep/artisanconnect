import { describe, it, expect } from 'vitest';
import { NotificationType } from '@prisma/client';
import { createApp, request, createUserDirect, prisma } from '../test/helpers';

const app = createApp();
const PASSWORD = 'Password123!';

async function createCustomer() {
  const user = await createUserDirect({
    email: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'CUSTOMER',
  });
  const profile = await prisma.customerProfile.create({
    data: { userId: user.id, firstName: 'Ada', lastName: 'Obi' },
  });
  return { user, profile };
}

async function login(email: string) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  return res.body.data.accessToken as string;
}

async function seedNotifications(userId: string, count: number) {
  await prisma.notification.createMany({
    data: Array.from({ length: count }, (_, i) => ({
      userId,
      type: NotificationType.SYSTEM,
      title: `Notice ${i + 1}`,
      message: `System notification ${i + 1}`,
      isRead: false,
    })),
  });
}

describe('Notifications API', () => {
  it('lists notifications with pagination and unread count', async () => {
    const customer = await createCustomer();
    await seedNotifications(customer.user.id, 5);
    const token = await login(customer.user.email);

    const res = await request(app)
      .get('/api/v1/notifications?page=1&pageSize=2')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(2);
    expect(res.body.data.total).toBe(5);
    expect(res.body.data.unreadCount).toBe(5);
    expect(res.body.data.totalPages).toBe(3);
  });

  it('only returns the calling user notifications (isolation)', async () => {
    const owner = await createCustomer();
    const outsider = await createCustomer();
    await seedNotifications(owner.user.id, 3);
    await seedNotifications(outsider.user.id, 9);

    const token = await login(owner.user.email);
    const res = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(3);
  });

  it('marks a single notification as read (ownership enforced)', async () => {
    const owner = await createCustomer();
    const outsider = await createCustomer();
    const item = await prisma.notification.create({
      data: {
        userId: owner.user.id,
        type: NotificationType.ACCOUNT_ALERT,
        title: 'Code',
        message: 'Verification code expires soon',
      },
    });

    const outsiderToken = await login(outsider.user.email);
    const denied = await request(app)
      .patch(`/api/v1/notifications/${item.id}/read`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(denied.status).toBe(403);

    const ownerToken = await login(owner.user.email);
    const res = await request(app)
      .patch(`/api/v1/notifications/${item.id}/read`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.notification.isRead).toBe(true);

    await expect(
      request(app)
        .patch(`/api/v1/notifications/${item.id}/read`)
        .set('Authorization', `Bearer ${outsiderToken}`)
    ).resolves.toMatchObject({ status: 403 });
  });

  it('marks all notifications read and returns updated count', async () => {
    const customer = await createCustomer();
    await seedNotifications(customer.user.id, 4);
    const token = await login(customer.user.email);

    const res = await request(app)
      .post('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(4);

    const after = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token}`);
    expect(after.body.data.unreadCount).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/v1/notifications');
    expect(res.status).toBe(401);
  });
});

describe('Customer profile', () => {
  it('gets and updates the customer profile (name and phone)', async () => {
    const customer = await createCustomer();
    const token = await login(customer.user.email);

    const gotten = await request(app)
      .get('/api/v1/customer/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(gotten.status).toBe(200);
    expect(gotten.body.data.profile.firstName).toBe('Ada');

    const updated = await request(app)
      .patch('/api/v1/customer/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'Janet', lastName: 'Okoro', phone: '+2348100000000' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.firstName).toBe('Janet');
    expect(updated.body.data.profile.lastName).toBe('Okoro');
    expect(updated.body.data.profile.user.phone).toBe('+2348100000000');
  });

  it('blocks a non-customer from the customer profile endpoints', async () => {
    const user = await createUserDirect({
      email: `art-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
      role: 'ARTISAN',
    });
    const token = await login(user.email);
    const res = await request(app)
      .get('/api/v1/customer/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});