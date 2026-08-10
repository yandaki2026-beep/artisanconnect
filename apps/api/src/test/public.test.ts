import { describe, it, expect } from 'vitest';
import { UserRole } from '@prisma/client';
import { createApp, request } from '../test/helpers';
import { prisma } from '../lib/prisma';
import * as argon2 from 'argon2';

const app = createApp();
const PASSWORD = 'Password123!';

async function seedArtisan(opts: { email: string; verified?: boolean; active?: boolean; onboarded?: boolean }) {
  const state = await prisma.state.create({ data: { name: `State-${opts.email}` } });
  const city = await prisma.city.create({ data: { name: `City-${opts.email}`, stateId: state.id } });
  const category = await prisma.category.create({
    data: { name: `Category-${opts.email}`, description: 'demo' },
  });
  const skill = await prisma.skill.create({
    data: { name: `Skill-${opts.email}`, categoryId: category.id },
  });

  const user = await prisma.user.create({
    data: {
      email: opts.email,
      passwordHash: await argon2.hash(PASSWORD),
      role: UserRole.ARTISAN,
      isActive: opts.active ?? true,
      isEmailVerified: true,
      artisanProfile: {
        create: {
          firstName: `First-${opts.email}`,
          lastName: 'Last',
          businessName: `${opts.email} Works`,
          bio: 'Demo bio',
          hourlyRate: 500000,
          isVerified: opts.verified ?? true,
          averageRating: 4.7,
          totalReviews: 8,
          onboardingCompleted: opts.onboarded ?? true,
          categories: { create: [{ categoryId: category.id }] },
          skills: { create: [{ skillId: skill.id }] },
          serviceAreas: { create: [{ cityId: city.id }] },
        },
      },
    },
    include: { artisanProfile: true },
  });

  return { user, category, city };
}

describe('GET /api/v1/artisans (public listing)', () => {
  it('returns only active, public-safe artisan summaries', async () => {
    await seedArtisan({ email: 'pub.a@example.com', verified: true });
    await seedArtisan({ email: 'pub.b@example.com', verified: false });

    const res = await request(app).get('/api/v1/artisans');

    expect(res.status).toBe(200);
    const artisans = res.body.data.artisans;
    expect(artisans.length).toBeGreaterThan(0);

    for (const a of artisans) {
      expect(a).not.toHaveProperty('email');
      expect(a).not.toHaveProperty('phone');
      expect(a).not.toHaveProperty('passwordHash');
      expect(a).not.toHaveProperty('userId');
      expect(a).toHaveProperty('isVerified');
    }
    // Sorted: verified first
    expect(artisans[0].isVerified).toBe(true);
  });

  it('hides inactive artisans', async () => {
    await seedArtisan({ email: 'pub.c@example.com', active: false, verified: true });
    const res = await request(app).get('/api/v1/artisans');
    const emails = res.body.data.artisans.map((a: { id: string }) => a.id);
    const inactive = await prisma.artisanProfile.findFirst({
      where: { user: { email: 'pub.c@example.com' } },
    });
    expect(emails).not.toContain(inactive?.id);
  });

  it('hides artisans whose onboarding is incomplete (RULE-ART-001)', async () => {
    const { user } = await seedArtisan({
      email: 'pub.incomplete@example.com',
      onboarded: false,
      verified: true,
    });
    const res = await request(app).get('/api/v1/artisans');
    const ids = res.body.data.artisans.map((a: { id: string }) => a.id);
    expect(ids).not.toContain(user.artisanProfile!.id);
  });
});

describe('GET /api/v1/artisans/:id (public profile)', () => {
  it('returns a full public profile', async () => {
    const { user } = await seedArtisan({ email: 'pub.profile@example.com', verified: true });
    const id = user.artisanProfile!.id;

    const res = await request(app).get(`/api/v1/artisans/${id}`);

    expect(res.status).toBe(200);
    const a = res.body.data.artisan;
    expect(a.id).toBe(id);
    expect(a.bio).toBe('Demo bio');
    expect(a.skills.length).toBeGreaterThan(0);
    expect(a.portfolio).toEqual([]);
    expect(a).not.toHaveProperty('email');
  });

  it('returns 404 for an unknown artisan id', async () => {
    const res = await request(app).get(
      '/api/v1/artisans/11111111-1111-4111-8111-111111111111'
    );
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/v1/artisans/not-a-uuid');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/v1/categories (public)', () => {
  it('returns categories with skills', async () => {
    await seedArtisan({ email: 'pub.cat@example.com', verified: true });
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.categories.length).toBeGreaterThan(0);
    const first = res.body.data.categories[0];
    expect(first).toHaveProperty('name');
    expect(first).toHaveProperty('skills');
  });
});

describe('GET /api/v1/locations/states', () => {
  it('returns all states sorted alphabetically', async () => {
    const s1 = await prisma.state.create({ data: { name: 'Zebra State' } });
    const s2 = await prisma.state.create({ data: { name: 'Alpha State' } });
    const res = await request(app).get('/api/v1/locations/states');
    expect(res.status).toBe(200);
    const states = res.body.data.states;
    expect(Array.isArray(states)).toBe(true);
    expect(states.length).toBeGreaterThan(0);
    const ids = states.map((s: { id: string }) => s.id);
    expect(ids).toContain(s1.id);
    expect(ids).toContain(s2.id);
    const names = states.map((s: { name: string }) => s.name);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names);
  });

  it('returns 404 for LGAs of an unknown state', async () => {
    const res = await request(app).get(
      '/api/v1/locations/states/11111111-1111-4111-8111-111111111111/lgas'
    );
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 for a malformed state id', async () => {
    const res = await request(app).get('/api/v1/locations/states/not-a-uuid/lgas');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/v1/locations/states/:stateId/lgas', () => {
  it('returns the LGAs for a state, sorted alphabetically', async () => {
    const { city } = await seedArtisan({ email: 'pub.lga@example.com', verified: true });
    const res = await request(app).get(`/api/v1/locations/states/${city.stateId}/lgas`);
    expect(res.status).toBe(200);
    expect(res.body.data.stateId).toBe(city.stateId);
    const lgas = res.body.data.lgas;
    expect(Array.isArray(lgas)).toBe(true);
    expect(lgas.length).toBeGreaterThan(0);
    expect(lgas[0]).toHaveProperty('name');
    const names = lgas.map((l: { name: string }) => l.name);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names);
  });
});