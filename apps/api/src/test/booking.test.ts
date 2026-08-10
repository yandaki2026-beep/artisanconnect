import { describe, it, expect } from 'vitest';
import { NotificationType } from '@prisma/client';
import { createApp, request, createUserDirect, prisma } from '../test/helpers';

const app = createApp();

async function createCustomer() {
  const user = await createUserDirect({
    email: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'CUSTOMER',
  });
  const profile = await prisma.customerProfile.create({
    data: { userId: user.id, firstName: 'Grace', lastName: 'Adele' },
  });
  return { user, profile };
}

async function createArtisan(overrides: { availability?: 'AVAILABLE' | 'UNAVAILABLE'; onboardingCompleted?: boolean } = {}) {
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
      bio: 'Expert plumber',
      availability: 'AVAILABLE',
      onboardingCompleted: true,
      ...overrides,
    },
  });
  return { user, profile };
}

async function seedLocation() {
  const state = await prisma.state.create({ data: { name: `Lagos-${Math.random().toString(36).slice(2, 7)}` } });
  const city = await prisma.city.create({ data: { name: 'Ikeja', stateId: state.id } });
  return { state, city };
}

async function login(email: string, password = 'Password123!') {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body.data.accessToken as string;
}

function bookingPayload(artisanId: string, cityId: string, stateId: string) {
  return {
    artisanId,
    description: 'I need a plumber to fix a leaky sink',
    scheduledStart: new Date(Date.now() + 86400000).toISOString(),
    notes: 'Please come before noon',
    estimatedCost: 200000,
    address: { street: '12 Main Street', cityId, stateId },
  };
}

async function createPendingBooking(customerToken: string, artisanId: string, cityId: string, stateId: string) {
  const res = await request(app)
    .post('/api/v1/bookings/customer/bookings')
    .set('Authorization', `Bearer ${customerToken}`)
    .send(bookingPayload(artisanId, cityId, stateId));
  expect(res.status).toBe(201);
  return res.body.data as {
    booking: { id: string; status: string; reference: string; version: number };
    statusHistory: Array<{ fromStatus: string | null; toStatus: string; actorRole: string | null }>;
  };
}

async function transition(token: string, bookingId: string, action: string, extra: Record<string, unknown> = {}) {
  return request(app)
    .post(`/api/v1/bookings/transition/${bookingId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ action, ...extra });
}

describe('Booking creation', () => {
  it('creates a booking with payment reference and pending history', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);

    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send(bookingPayload(artisan.profile.id, city.id, city.stateId));

    expect(res.status).toBe(201);
    expect(res.body.data.booking.status).toBe('PENDING');
    expect(res.body.data.booking.reference).toMatch(/^AC-/);
    expect(res.body.data.statusHistory).toHaveLength(1);
    expect(res.body.data.statusHistory[0].toStatus).toBe('PENDING');
    expect(res.body.data.statusHistory[0].actorRole).toBe('CUSTOMER');
  });

  it('notifies the artisan and records an audit log', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);

    await createPendingBooking(token, artisan.profile.id, city.id, city.stateId);

    const notification = await prisma.notification.findFirst({
      where: { userId: artisan.user.id, type: NotificationType.BOOKING_UPDATE },
    });
    expect(notification).toBeTruthy();
    const audit = await prisma.auditLog.findFirst({
      where: { action: 'BOOKING.CREATE', userId: customer.user.id },
    });
    expect(audit).toBeTruthy();
  });

  it('allows a customer to book a verified and available artisan (201)', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send(bookingPayload(artisan.profile.id, city.id, city.stateId));
    expect(res.status).toBe(201);
  });

  it('rejects booking when city and state do not match (400)', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { state } = await seedLocation();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send(bookingPayload(artisan.profile.id, city.id, state.id));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 401 when the token is missing', async () => {
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .send(bookingPayload(artisan.profile.id, city.id, city.stateId));
    expect(res.status).toBe(401);
  });

  it('returns 403 when an artisan tries to create a booking as customer', async () => {
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(artisan.user.email);
    // artisans cannot access the customer create route
    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send(bookingPayload(artisan.profile.id, city.id, city.stateId));
    expect(res.status).toBe(403);
  });

  it('rejects a customer creating a booking for themselves (SELF_BOOKING)', async () => {
    const user = await createUserDirect({
      email: `self-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
      role: 'CUSTOMER',
    });
    await prisma.customerProfile.create({
      data: { userId: user.id, firstName: 'Self', lastName: 'Same' },
    });
    const artisanProfile = await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        firstName: 'Self',
        lastName: 'Same',
        businessName: 'Self Plumber',
        availability: 'AVAILABLE',
        onboardingCompleted: true,
      },
    });
    const { city } = await seedLocation();
    const token = await login(user.email);
    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send(bookingPayload(artisanProfile.id, city.id, city.stateId));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SELF_BOOKING');
  });

  it('rejects booking an UNAVAILABLE artisan', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan({ availability: 'UNAVAILABLE' });
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    const res = await request(app)
      .post('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send(bookingPayload(artisan.profile.id, city.id, city.stateId));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('UNAVAILABLE_ARTISAN');
  });
});

describe('Booking lifecycle transitions', () => {
  async function setup() {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const customerToken = await login(customer.user.email);
    const artisanToken = await login(artisan.user.email);
    const data = await createPendingBooking(customerToken, artisan.profile.id, city.id, city.stateId);
    return { customer, artisan, customerToken, artisanToken, bookingId: data.booking.id, booking: data.booking };
  }

  it('allows the artisan to accept a PENDING booking (PENDING -> ACCEPTED)', async () => {
    const ctx = await setup();
    const res = await transition(ctx.artisanToken, ctx.bookingId, 'accept');
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('ACCEPTED');
    expect(res.body.data.booking.version).toBe(2);
    const last = res.body.data.statusHistory.at(-1);
    expect(last).toMatchObject({ fromStatus: 'PENDING', toStatus: 'ACCEPTED', actorRole: 'ARTISAN' });
  });

  it('prevents a CUSTOMER from accepting a booking (INVALID_TRANSITION)', async () => {
    const ctx = await setup();
    const res = await transition(ctx.customerToken, ctx.bookingId, 'accept');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_TRANSITION');
  });

  it('a customer cannot transition a booking they do not own (403)', async () => {
    const ctx = await setup();
    const outsider = await createCustomer();
    const outsiderToken = await login(outsider.user.email);
    const res = await transition(outsiderToken, ctx.bookingId, 'cancel');
    expect(res.status).toBe(403);
  });

  it('rejects with all requested details does not run (REASON_REQUIRED)', async () => {
    const ctx = await setup();
    // Rejecting PENDING without a reason should still require one
    const res = await transition(ctx.artisanToken, ctx.bookingId, 'reject');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('REASON_REQUIRED');
    // with a reason of sufficient length it succeeds
    const ok = await transition(ctx.artisanToken, ctx.bookingId, 'reject', { reason: 'I am unable to take this job this week' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.booking.status).toBe('REJECTED');
  });

  it('lets the customer cancel a PENDING booking', async () => {
    const ctx = await setup();
    const res = await transition(ctx.customerToken, ctx.bookingId, 'cancel');
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('CANCELLED');
  });

  it('lets the customer cancel an ACCEPTED booking', async () => {
    const ctx = await setup();
    await transition(ctx.artisanToken, ctx.bookingId, 'accept');
    const res = await transition(ctx.customerToken, ctx.bookingId, 'cancel');
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('CANCELLED');
  });

  it('runs accept -> start -> complete with finalCost', async () => {
    const ctx = await setup();
    await transition(ctx.artisanToken, ctx.bookingId, 'accept');
    const start = await transition(ctx.artisanToken, ctx.bookingId, 'start');
    expect(start.body.data.booking.status).toBe('IN_PROGRESS');
    const complete = await transition(ctx.artisanToken, ctx.bookingId, 'complete', { finalCost: 250000 });
    expect(complete.status).toBe(200);
    expect(complete.body.data.booking.status).toBe('COMPLETED');
    expect(complete.body.data.booking.finalCost).toBe(250000);
  });

  it('allows a customer to dispute an in-progress booking', async () => {
    const ctx = await setup();
    await transition(ctx.artisanToken, ctx.bookingId, 'accept');
    await transition(ctx.artisanToken, ctx.bookingId, 'start');
    const res = await transition(ctx.customerToken, ctx.bookingId, 'dispute');
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('DISPUTED');
  });

  it('blocks invalid transitions with INVALID_TRANSITION', async () => {
    const ctx = await setup();
    // PENDING -> complete is not allowed
    const res = await transition(ctx.artisanToken, ctx.bookingId, 'complete');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_TRANSITION');
  });

  it('allows the customer to dispute a completed booking within 48h', async () => {
    const ctx = await setup();
    await transition(ctx.artisanToken, ctx.bookingId, 'accept');
    await transition(ctx.artisanToken, ctx.bookingId, 'start');
    await transition(ctx.artisanToken, ctx.bookingId, 'complete');
    const res = await transition(ctx.customerToken, ctx.bookingId, 'dispute');
    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('DISPUTED');
  });

  it('rejects disputing an old completed booking after 48h (DISPUTE_WINDOW_EXPIRED)', async () => {
    const ctx = await setup();
    await transition(ctx.artisanToken, ctx.bookingId, 'accept');
    await transition(ctx.artisanToken, ctx.bookingId, 'start');
    await transition(ctx.artisanToken, ctx.bookingId, 'complete');
    await prisma.bookingStatusHistory.updateMany({
      where: { bookingId: ctx.bookingId, toStatus: 'COMPLETED' },
      data: { createdAt: new Date(Date.now() - 49 * 60 * 60 * 1000) },
    });
    const res = await transition(ctx.customerToken, ctx.bookingId, 'dispute');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('DISPUTE_WINDOW_EXPIRED');
  });

  it('prevents duplicate acceptances through the version lock', async () => {
    const ctx = await setup();
    const first = transition(ctx.artisanToken, ctx.bookingId, 'accept');
    const second = transition(ctx.artisanToken, ctx.bookingId, 'accept');
    const results = await Promise.allSettled([first, second]);
    const statuses = results.map((r) => (r.status === 'fulfilled' ? r.value.status : 0));
    // Exactly one write wins; the runner-up is rejected (409 when the version
    // is observed concurrently, or 422 when it reads the committed status).
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409 || s === 422)).toHaveLength(1);
    const final = await request(app)
      .get(`/api/v1/bookings/artisan/bookings/${ctx.bookingId}`)
      .set('Authorization', `Bearer ${ctx.artisanToken}`);
    expect(final.body.data.booking.status).toBe('ACCEPTED');
  });
});

describe('Booking listing and access control', () => {
  it('lists only the customer\u2019s own bookings', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    await createPendingBooking(token, artisan.profile.id, city.id, city.stateId);

    const outsider = await createCustomer();
    const outsiderToken = await login(outsider.user.email);
    await request(app)
      .get('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${outsiderToken}`);
    const res = await request(app)
      .get('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.bookings).toHaveLength(0);

    const own = await request(app)
      .get('/api/v1/bookings/customer/bookings')
      .set('Authorization', `Bearer ${token}`);
    expect(own.body.data.bookings).toHaveLength(1);
  });

  it('lists assigned bookings for an artisan', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    await createPendingBooking(token, artisan.profile.id, city.id, city.stateId);

    const artisanToken = await login(artisan.user.email);
    const res = await request(app)
      .get('/api/v1/bookings/artisan/bookings')
      .set('Authorization', `Bearer ${artisanToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.bookings).toHaveLength(1);
    expect(res.body.data.bookings[0].customer.firstName).toBe('Grace');
  });

  it('returns a booking detail to participants', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    const data = await createPendingBooking(token, artisan.profile.id, city.id, city.stateId);

    const res = await request(app)
      .get(`/api/v1/bookings/customer/bookings/${data.booking.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.booking.id).toBe(data.booking.id);
    expect(res.body.data.statusHistory).toHaveLength(1);
  });

  it('blocks participants from viewing a third party booking (403)', async () => {
    const customer = await createCustomer();
    const artisan = await createArtisan();
    const { city } = await seedLocation();
    const token = await login(customer.user.email);
    const data = await createPendingBooking(token, artisan.profile.id, city.id, city.stateId);

    const outsider = await createCustomer();
    const outsiderToken = await login(outsider.user.email);
    const res = await request(app)
      .get(`/api/v1/bookings/customer/bookings/${data.booking.id}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(res.status).toBe(403);
  });
});