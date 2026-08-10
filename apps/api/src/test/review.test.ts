import { describe, it, expect } from 'vitest';
import { BookingStatus } from '@prisma/client';
import { createApp, request, createUserDirect, prisma } from './helpers';

const app = createApp();

async function createCustomer() {
  const user = await createUserDirect({
    email: `rev-cust-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'CUSTOMER',
  });
  const profile = await prisma.customerProfile.create({
    data: { userId: user.id, firstName: 'Tara', lastName: 'Ojo' },
  });
  return { user, profile };
}

async function createArtisan() {
  const user = await createUserDirect({
    email: `rev-art-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
    role: 'ARTISAN',
  });
  const profile = await prisma.artisanProfile.create({
    data: {
      userId: user.id,
      firstName: 'Mike',
      lastName: 'Nwosu',
      businessName: 'Mike & Build',
      onboardingCompleted: true,
      isVerified: true,
    },
  });
  return { user, profile };
}

async function createBookingInDb(status: BookingStatus) {
  const customer = await createCustomer();
  const artisan = await createArtisan();
  const state = await prisma.state.create({ data: { name: `RL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` } });
  const city = await prisma.city.create({ data: { name: 'Ikeja', stateId: state.id } });
  const address = await prisma.address.create({ data: { street: '1 Rev Street', cityId: city.id, stateId: state.id } });
  const booking = await prisma.booking.create({
    data: {
      reference: `REV-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerId: customer.profile.id,
      artisanId: artisan.profile.id,
      addressId: address.id,
      status,
      description: 'Need a review test booking',
      scheduledStart: new Date(Date.now() - 10000000),
    },
  });
  return { customer, artisan, booking };
}

async function login(email: string) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: 'Password123!' });
  return res.body.data.accessToken as string;
}

function reviewPayload(rating = 5, comment = 'Great work, very reliable.') {
  return { rating, comment };
}

async function submitReview(authToken: string, bookingId: string, payload = reviewPayload()) {
  return request(app).post('/api/v1/reviews').set('Authorization', `Bearer ${authToken}`).send({ bookingId, ...payload });
}

describe('Review submission rules (RULE-REV)', () => {
  it('submits a review for a COMPLETED booking and recalculates the artisan aggregate', async () => {
    const { customer, artisan, booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const token = await login(customer.user.email);
    const res = await submitReview(token, booking.id, reviewPayload(4, 'Perfect service, would hire again.'));
    expect(res.status).toBe(201);

    const profile = await prisma.artisanProfile.findUniqueOrThrow({ where: { id: artisan.profile.id } });
    expect(profile.totalReviews).toBe(1);
    expect(profile.averageRating).toBeCloseTo(4, 2);

    const review = await prisma.review.findUniqueOrThrow({ where: { bookingId: booking.id } });
    expect(review.rating).toBe(4);
  });

  it('rejects a review when the booking is not COMPLETED (RULE-REV-002)', async () => {
    const { customer, booking } = await createBookingInDb(BookingStatus.PENDING);
    const token = await login(customer.user.email);
    const res = await submitReview(token, booking.id);
    expect(res.status).toBe(422);
  });

  it('rejects a review when the caller is not the booking customer (RULE-REV-001)', async () => {
    const { booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const other = await createCustomer();
    const token = await login(other.user.email);
    const res = await submitReview(token, booking.id);
    expect(res.status).toBe(403);
  });

  it('rejects a second review for the same booking (RULE-REV-003)', async () => {
    const { customer, booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const token = await login(customer.user.email);
    await submitReview(token, booking.id);
    const second = await submitReview(token, booking.id, reviewPayload(3, 'An attempt to leave a second review now.'));
    expect(second.status).toBe(409);
  });

  it('validates stars are integers 1-5 (RULE-REV-004) and comment length', async () => {
    const { customer, booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const token = await login(customer.user.email);
    const bad = await submitReview(token, booking.id, reviewPayload(6, 'Invalid six star rating entry here.'));
    expect(bad.status).toBe(400);
    const short = await submitReview(token, booking.id, reviewPayload(5, 'short'));
    expect(short.status).toBe(400);
  });

  it('blocks an ARTISAN from submitting a review; a customer can then review', async () => {
    const { customer, booking, artisan } = await createBookingInDb(BookingStatus.COMPLETED);
    const artToken = await login(artisan.user.email);
    const blocked = await submitReview(artToken, booking.id);
    expect(blocked.status).toBe(403);

    const custToken = await login(customer.user.email);
    const ok = await submitReview(custToken, booking.id);
    expect(ok.status).toBe(201);
  });

  it('allows editing within the window and recalculates aggregates', async () => {
    const { customer, artisan, booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const token = await login(customer.user.email);
    const created = await submitReview(token, booking.id, reviewPayload(5, 'An initial excellent review comment.'));
    expect(created.status).toBe(201);
    const reviewId = created.body.data.review.id;

    const edited = await request(app)
      .put(`/api/v1/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${token}`)
      .send(reviewPayload(2, 'On reflection I have changed my view to two stars.'));
    expect(edited.status).toBe(200);

    const profile = await prisma.artisanProfile.findUniqueOrThrow({ where: { id: artisan.profile.id } });
    expect(profile.averageRating).toBeCloseTo(2, 2);
    expect(profile.totalReviews).toBe(1);
  });
});

describe('Public review listing (FR-REV-007/008)', () => {
  it('returns visible reviews with safe reviewer identity and distribution', async () => {
    const { customer, artisan, booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const token = await login(customer.user.email);
    await submitReview(token, booking.id, reviewPayload(5, 'Superb work, delivered on schedule.'));

    const secondCustomer = await createCustomer();
    const state = await prisma.state.create({ data: { name: `RL2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` } });
    const city = await prisma.city.create({ data: { name: 'Yaba', stateId: state.id } });
    const address = await prisma.address.create({ data: { street: '2 Rev Street', cityId: city.id, stateId: state.id } });
    const secondBooking = await prisma.booking.create({
      data: {
        reference: `REV2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        customerId: secondCustomer.profile.id,
        artisanId: artisan.profile.id,
        addressId: address.id,
        status: BookingStatus.COMPLETED,
        description: 'second booking for reviews',
        scheduledStart: new Date(Date.now() - 10000000),
      },
    });
    const token2 = await login(secondCustomer.user.email);
    const second = await submitReview(token2, secondBooking.id, reviewPayload(3, 'It was acceptable but not outstanding service.'));
    expect(second.status).toBe(201);

    const res = await request(app).get(`/api/v1/artisans/${artisan.profile.id}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalReviews).toBe(2);
    expect(res.body.data.summary.distribution['5']).toBe(1);
    expect(res.body.data.summary.distribution['3']).toBe(1);
    expect(res.body.data.reviews).toHaveLength(2);
    for (const r of res.body.data.reviews) {
      expect(r.customer.firstName).toBeTruthy();
      expect(r.customer).not.toHaveProperty('lastName');
      expect(r.customer).not.toHaveProperty('email');
    }
  });
});

describe('Hidden reviews and admin moderation (FR-REV-009, FR-ADMIN-011)', () => {
  async function createAdmin() {
    const admin = await createUserDirect({
      email: `rev-admin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`,
      role: 'ADMIN',
    });
    return { user: admin, token: await login(admin.email) };
  }

  it('hides the review, excludes it from aggregates, and restores on unhide', async () => {
    const { customer, artisan, booking } = await createBookingInDb(BookingStatus.COMPLETED);
    const token = await login(customer.user.email);
    await submitReview(token, booking.id, reviewPayload(5, 'Full five star experience recorded here.'));
    const review = await prisma.review.findUniqueOrThrow({ where: { bookingId: booking.id } });

    const { token: adminToken } = await createAdmin();
    const hide = await request(app)
      .post(`/api/v1/admin/reviews/${review.id}/hide`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Policy violation: abusive content' });
    expect(hide.status).toBe(200);

    const profile = await prisma.artisanProfile.findUniqueOrThrow({ where: { id: artisan.profile.id } });
    expect(profile.totalReviews).toBe(0);
    expect(profile.averageRating).toBe(0);

    const publicList = await request(app).get(`/api/v1/artisans/${artisan.profile.id}/reviews`);
    expect(publicList.body.data.summary.totalReviews).toBe(0);

    const unhide = await request(app)
      .post(`/api/v1/admin/reviews/${review.id}/unhide`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(unhide.status).toBe(200);
    const restored = await prisma.artisanProfile.findUniqueOrThrow({ where: { id: artisan.profile.id } });
    expect(restored.totalReviews).toBe(1);
  });

  it('blocks normal users from moderating reviews', async () => {
    const otherColleague = await createCustomer();
    const token = await login(otherColleague.user.email);
    const res = await request(app)
      .post('/api/v1/admin/reviews/00000000-0000-0000-0000-000000000000/hide')
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'nope' });
    expect(res.status).toBe(403);
  });
});