import { describe, it, expect } from 'vitest';
import { createApp, request, createUserDirect, prisma } from '../test/helpers';

const app = createApp();
const PASSWORD = 'Password123!';

async function createCustomer(name = 'Ada') {
  const user = await createUserDirect({
    email: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'CUSTOMER',
    phone: `+23480${Math.floor(Math.random() * 100000000)}`,
  });
  const profile = await prisma.customerProfile.create({
    data: { userId: user.id, firstName: name, lastName: 'Obi' },
  });
  return { user, profile };
}

async function createArtisan(onboarded = true) {
  const user = await createUserDirect({
    email: `art-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'ARTISAN',
  });
  const profile = await prisma.artisanProfile.create({
    data: {
      userId: user.id,
      firstName: 'Ade',
      lastName: 'Bello',
      businessName: 'Ade Plumbing',
      availability: 'AVAILABLE',
      onboardingCompleted: onboarded,
      hourlyRate: 50000,
      minimumCharge: 100000,
    },
  });
  return { user, profile };
}

async function seedLocation() {
  const state = await prisma.state.create({ data: { name: `Lagos-${Math.random().toString(36).slice(2, 7)}` } });
  const city = await prisma.city.create({ data: { name: 'Ikeja', stateId: state.id } });
  return { state, city };
}

async function login(email: string) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return res.body.data.accessToken as string;
}

describe('Role-by-role dashboard access', () => {
  it('rejects non-customers from the customer dashboard (403)', async () => {
    const artisan = await createArtisan();
    const token = await login(artisan.user.email);
    const res = await request(app)
      .get('/api/v1/dashboard/customer')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('rejects non-artisans from the artisan dashboard (403)', async () => {
    const customer = await createCustomer();
    const token = await login(customer.user.email);
    const res = await request(app)
      .get('/api/v1/dashboard/artisan')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated access (401)', async () => {
    const res = await request(app).get('/api/v1/dashboard/customer');
    expect(res.status).toBe(401);
  });
});

describe('Customer dashboard', () => {
  async function seedCompletedBooking() {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const customerToken = await login(customer.user.email);
    const artisanToken = await login(artisan.user.email);
    const createRes = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        artisanId: artisan.profile.id,
        description: 'Fix a leaking tap',
        scheduledStart: new Date(Date.now() + 86400000).toISOString(),
        estimatedCost: 80000,
        address: { street: '1 Test Rd', cityId: city.id, stateId: city.stateId },
      });
    expect(createRes.status).toBe(201);
    const bookingId = createRes.body.data.booking.id as string;
    await request(app)
      .post(`/api/v1/bookings/transition/${bookingId}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({ action: 'accept' });
    await request(app)
      .post(`/api/v1/bookings/transition/${bookingId}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({ action: 'start' });
    await request(app)
      .post(`/api/v1/bookings/transition/${bookingId}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({ action: 'complete', finalCost: 80000 });
    return { customer, customerToken, bookingId };
  }

  it('returns profile plus stats, reminders and notifications scoped to the caller', async () => {
    const { customer, customerToken } = await seedCompletedBooking();
    const res = await request(app)
      .get('/api/v1/dashboard/customer')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);

    const dash = res.body.data.dashboard;
    expect(dash.profile.firstName).toBe(customer.profile.firstName);
    expect(dash.profile.email).toBe(customer.user.email);
    expect(dash.stats.totalBookings).toBe(1);
    expect(dash.stats.completed).toBe(1);
    // Completed booking without a review is surfaced as a reminder.
    expect(dash.stats.reviewReminders).toBe(1);
    expect(dash.recentBookings[0].status).toBe('COMPLETED');
    expect(dash.unreadCount).toBeGreaterThan(0);
    expect(
      dash.notifications.some((n: { message: string }) =>
        n.message.toLowerCase().includes('accepted')
      )
    ).toBe(true);
  });

  it('enforces strict isolation: another account sees none of the data', async () => {
    await seedCompletedBooking();
    const other = await createCustomer('Zina');
    const otherToken = await login(other.user.email);
    const res = await request(app)
      .get('/api/v1/dashboard/customer')
      .set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(200);
    const dash = res.body.data.dashboard;
    expect(dash.profile.firstName).toBe('Zina');
    expect(dash.stats.totalBookings).toBe(0);
    expect(dash.stats.reviewReminders).toBe(0);
    expect(dash.recentBookings).toHaveLength(0);
  });
});

describe('Artisan dashboard', () => {
  async function seedArtisanWork() {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const customerToken = await login(customer.user.email);
    const artisanToken = await login(artisan.user.email);
    const createRes = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        artisanId: artisan.profile.id,
        description: 'Install a kitchen sink',
        scheduledStart: new Date(Date.now() + 86400000).toISOString(),
        estimatedCost: 150000,
        address: { street: '2 Broad St', cityId: city.id, stateId: city.stateId },
      });
    const bookingId = createRes.body.data.booking.id as string;
    await request(app)
      .post(`/api/v1/bookings/transition/${bookingId}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({ action: 'accept' });
    await request(app)
      .post(`/api/v1/bookings/transition/${bookingId}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({ action: 'start' });
    await request(app)
      .post(`/api/v1/bookings/transition/${bookingId}`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({ action: 'complete', finalCost: 140000 });
    await prisma.review.create({
      data: {
        bookingId,
        customerId: customer.profile.id,
        artisanId: artisan.profile.id,
        rating: 5,
        comment: 'Great work',
      },
    });
    return { artisan, artisanToken, customer };
  }

  it('returns profile metrics, earnings, ratings and notifications owned by the artisan', async () => {
    const { artisan, artisanToken } = await seedArtisanWork();
    const res = await request(app)
      .get('/api/v1/dashboard/artisan')
      .set('Authorization', `Bearer ${artisanToken}`);
    expect(res.status).toBe(200);
    const dash = res.body.data.dashboard;
    expect(dash.profile.id).toBe(artisan.profile.id);
    expect(dash.profile.isVerified).toBe(false);
    expect(dash.profile.verificationStatus).toBe('NOT_SUBMITTED');
    expect(dash.stats.completed).toBe(1);
    expect(dash.stats.totalEarnings).toBe(140000);
    expect(dash.stats.averageRating).toBe(5);
    expect(dash.stats.totalReviews).toBe(1);
    expect(dash.stats.pendingQueue).toBe(0);
    expect(dash.completeness.completed).toBeGreaterThan(0);
    expect(dash.unreadCount).toBeGreaterThan(0);
  });

  it('artisan dashboard data is isolated from other dashboards decorators', async () => {
    const { artisanToken } = await seedArtisanWork();
    const other = await createArtisan();
    const otherToken = await login(other.user.email);
    const mine = await request(app)
      .get('/api/v1/dashboard/artisan')
      .set('Authorization', `Bearer ${artisanToken}`);
    const theirs = await request(app)
      .get('/api/v1/dashboard/artisan')
      .set('Authorization', `Bearer ${otherToken}`);
    expect(mine.body.data.dashboard.stats.totalBookings).toBe(1);
    expect(theirs.body.data.dashboard.stats.totalBookings).toBe(0);
    expect(theirs.body.data.dashboard.recentBookings).toHaveLength(0);
  });
});