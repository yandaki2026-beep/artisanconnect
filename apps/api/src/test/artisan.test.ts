import { describe, it, expect } from 'vitest';
import { createApp, request, createUserDirect, prisma } from '../test/helpers';

const PASSWORD = 'Password123!';
const app = createApp();

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

async function tokenFor(email: string) {
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password: PASSWORD });
  expect(login.status).toBe(200);
  return login.body.data.accessToken as string;
}

async function makeTaxonomy() {
  const state = await prisma.state.create({
    data: { name: `Lagos-${Date.now()}`, cities: { create: { name: 'Ikeja' } } },
    include: { cities: true },
  });
  const category = await prisma.category.create({
    data: { name: `Electrical-${Date.now()}`, skills: { create: { name: 'Wiring' } } },
    include: { skills: true },
  });
  return {
    stateId: state.id,
    cityId: state.cities[0].id,
    categoryId: category.id,
    skillId: category.skills[0].id,
  };
}

async function makeArtisanUser(email: string) {
  const user = await createUserDirect({ email, role: 'ARTISAN' });
  const profile = await prisma.artisanProfile.create({
    data: {
      userId: user.id,
      firstName: 'Grace',
      lastName: 'Ade',
      businessName: 'Grace Electricals',
      bio: 'Residential wiring specialist',
    },
  });
  return { userId: user.id, artisanId: profile.id };
}

describe('Artisan onboarding profile', () => {
  it('returns own profile via /me and rejects unauthenticated', async () => {
    const user = await makeArtisanUser('artisan.me@example.com');
    const token = await tokenFor('artisan.me@example.com');

    const unauth = await request(app).get('/api/v1/artisan/me');
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .get('/api/v1/artisan/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.profile.userId).toBe(user.userId);
  });

  it('rejects customers from /artisan routes (403)', async () => {
    await createUserDirect({ email: 'customer.block@example.com', role: 'CUSTOMER' });
    const token = await tokenFor('customer.block@example.com');
    const res = await request(app)
      .get('/api/v1/artisan/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('updates onboarding fields, sets relations and completes onboarding', async () => {
    await makeArtisanUser('artisan.update@example.com');
    const token = await tokenFor('artisan.update@example.com');
    const { stateId, cityId, categoryId, skillId } = await makeTaxonomy();

    const res = await request(app)
      .patch('/api/v1/artisan/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        yearsOfExperience: 6,
        hourlyRate: 5000,
        minimumCharge: 10000,
        maxChargeRate: 30000,
        stateId,
        categoryIds: [categoryId],
        skillIds: [skillId],
        cityIds: [cityId],
      });
    expect(res.status).toBe(200);
    expect(res.body.data.profile.yearsOfExperience).toBe(6);
    expect(res.body.data.profile.categories[0].category.id).toBe(categoryId);
    expect(res.body.data.profile.skills[0].skill.id).toBe(skillId);
    expect(res.body.data.profile.serviceAreas[0].city.id).toBe(cityId);
    expect(res.body.data.profile.onboardingCompleted).toBe(true);
  });

  it('rejects unknown category ids (400)', async () => {
    await makeArtisanUser('artisan.badcat@example.com');
    const token = await tokenFor('artisan.badcat@example.com');
    const res = await request(app)
      .patch('/api/v1/artisan/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ categoryIds: ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'] });
    expect(res.status).toBe(400);
  });
});

describe('Artisan uploads', () => {
  it('rejects a non-image avatar (400)', async () => {
    await makeArtisanUser('artisan.avatarbad@example.com');
    const token = await tokenFor('artisan.avatarbad@example.com');
    const res = await request(app)
      .post('/api/v1/artisan/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('not an image'), {
        filename: 'avatar.txt',
        contentType: 'text/plain',
      });
    expect(res.status).toBe(400);
  });

  it('accepts a valid avatar image', async () => {
    await makeArtisanUser('artisan.avatargood@example.com');
    const token = await tokenFor('artisan.avatargood@example.com');
    const res = await request(app)
      .post('/api/v1/artisan/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', PNG, { filename: 'av.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(res.body.data.avatarUrl).toMatch(/^\/media\/avatar\//);
  });

  it('creates and deletes a portfolio item with an image', async () => {
    await makeArtisanUser('artisan.portfolio@example.com');
    const token = await tokenFor('artisan.portfolio@example.com');
    const created = await request(app)
      .post('/api/v1/artisan/portfolio')
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'Panel upgrade')
      .attach('image', PNG, { filename: 'work.png', contentType: 'image/png' });
    expect(created.status).toBe(201);
    const id = created.body.data.item.id;

    const list = await request(app)
      .get('/api/v1/artisan/portfolio')
      .set('Authorization', `Bearer ${token}`);
    expect(list.body.data.portfolio.length).toBeGreaterThan(0);
    expect(list.body.data.portfolio[0].imageUrl).toMatch(/^\/media\/portfolio\//);

    const deleted = await request(app)
      .delete(`/api/v1/artisan/portfolio/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
  });

  it('toggles availability', async () => {
    await makeArtisanUser('artisan.avail@example.com');
    const token = await tokenFor('artisan.avail@example.com');
    const res = await request(app)
      .patch('/api/v1/artisan/availability')
      .set('Authorization', `Bearer ${token}`)
      .send({ availability: 'UNAVAILABLE' });
    expect(res.status).toBe(200);
    expect(res.body.data.availability).toBe('UNAVAILABLE');
  });
});

describe('Verification lifecycle', () => {
  it('rejects submission with no documents (400)', async () => {
    await makeArtisanUser('artisan.vno@example.com');
    const token = await tokenFor('artisan.vno@example.com');
    const res = await request(app)
      .post('/api/v1/artisan/verification/submit')
      .set('Authorization', `Bearer ${token}`)
      .field('types', 'ID_CARD');
    expect(res.status).toBe(400);
  });

  it('submits documents and creates a pending request', async () => {
    await makeArtisanUser('artisan.vsub@example.com');
    const token = await tokenFor('artisan.vsub@example.com');
    const res = await request(app)
      .post('/api/v1/artisan/verification/submit')
      .set('Authorization', `Bearer ${token}`)
      .field('types', 'ID_CARD')
      .attach('documents', PNG, { filename: 'id.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data.request.status).toBe('PENDING');
    expect(res.body.data.request.documents[0].documentUrl).toMatch(/^\/media\/verification\//);

    const owned = await request(app)
      .get('/api/v1/artisan/verification')
      .set('Authorization', `Bearer ${token}`);
    expect(owned.body.data.latest.status).toBe('PENDING');
  });

  it('blocks a second pending submission (409)', async () => {
    const user = await makeArtisanUser('artisan.vdup@example.com');
    const token = await tokenFor('artisan.vdup@example.com');
    await prisma.verificationRequest.create({
      data: { artisanId: user.artisanId, status: 'PENDING', documents: { create: [] } },
    });
    const res = await request(app)
      .post('/api/v1/artisan/verification/submit')
      .set('Authorization', `Bearer ${token}`)
      .field('types', 'PASSPORT')
      .attach('documents', PNG, { filename: 'pp.png', contentType: 'image/png' });
    expect(res.status).toBe(409);
  });

  it('rejects CUSTOMER from admin verification routes (403)', async () => {
    await createUserDirect({ email: 'customer.vadmin@example.com', role: 'CUSTOMER' });
    const token = await tokenFor('customer.vadmin@example.com');
    const res = await request(app)
      .get('/api/v1/admin/verifications')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('lets an admin list, approve the pending request and verify the artisan', async () => {
    const artisan = await makeArtisanUser('artisan.vflow@example.com');
    const artisanToken = await tokenFor('artisan.vflow@example.com');
    const admin = await createUserDirect({ email: 'admin.vflow@example.com', role: 'ADMIN' });
    void admin;
    const adminToken = await tokenFor('admin.vflow@example.com');

    await prisma.verificationRequest.create({
      data: {
        artisanId: artisan.artisanId,
        status: 'PENDING',
        documents: { create: [{ type: 'ID_CARD', documentUrl: '/media/verification/x.png' }] },
      },
    });

    const list = await request(app)
      .get('/api/v1/admin/verifications')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data.requests.length).toBe(1);
    const id = list.body.data.requests[0].id;

    const detail = await request(app)
      .get(`/api/v1/admin/verifications/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(detail.status).toBe(200);

    const approve = await request(app)
      .post(`/api/v1/admin/verifications/${id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ notes: 'Looks good' });
    expect(approve.status).toBe(200);
    expect(approve.body.data.request.status).toBe('APPROVED');

    const me = await request(app)
      .get('/api/v1/artisan/me')
      .set('Authorization', `Bearer ${artisanToken}`);
    expect(me.body.data.profile.isVerified).toBe(true);

    const reapprove = await request(app)
      .post(`/api/v1/admin/verifications/${id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ notes: 'again' });
    expect(reapprove.status).toBe(409);
  });

  it('requires a note when rejecting (400)', async () => {
    const artisan = await makeArtisanUser('artisan.vreject@example.com');
    const admin = await createUserDirect({ email: 'admin.vreject@example.com', role: 'ADMIN' });
    void admin;
    const adminToken = await tokenFor('admin.vreject@example.com');
    const req = await prisma.verificationRequest.create({
      data: { artisanId: artisan.artisanId, status: 'PENDING' },
    });
    const res = await request(app)
      .post(`/api/v1/admin/verifications/${req.id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(res.status).toBe(400);
  });
});