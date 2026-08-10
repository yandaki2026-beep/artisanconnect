import { describe, it, expect } from 'vitest';
import { createApp, request, createUserDirect, prisma } from '../test/helpers';

const app = createApp();

let categoryPlumbingId: string;
let categoryElectricId: string;
let skillLeakId: string;
let skillWiringId: string;
let stateLagosId: string;
let stateAbujaId: string;
let cityIkejaId: string;
let cityWuseId: string;

const seeded: Array<{
  email: string;
  profile: {
    businessName: string;
    bio: string;
    minimumCharge: number;
    yearsOfExperience: number;
    isVerified: boolean;
    averageRating: number;
    totalReviews: number;
    availability: 'AVAILABLE' | 'UNAVAILABLE';
    active: boolean;
    onboardingCompleted: boolean;
  };
}> = [
  {
    email: 'disc.a@example.com',
    profile: {
      businessName: 'Ade Plumbing',
      bio: 'Expert pipe fitting and leak detection',
      minimumCharge: 20000,
      yearsOfExperience: 10,
      isVerified: true,
      averageRating: 4.8,
      totalReviews: 40,
      availability: 'AVAILABLE',
      active: true,
      onboardingCompleted: true,
    },
  },
  {
    email: 'disc.b@example.com',
    profile: {
      businessName: 'Ben Electric',
      bio: 'Wiring and generator repairs',
      minimumCharge: 15000,
      yearsOfExperience: 3,
      isVerified: false,
      averageRating: 3.5,
      totalReviews: 5,
      availability: 'AVAILABLE',
      active: true,
      onboardingCompleted: true,
    },
  },
  {
    email: 'disc.c@example.com',
    profile: {
      businessName: 'Chi Plumbing & Electrical',
      bio: 'Both plumbing and electrical',
      minimumCharge: 50000,
      yearsOfExperience: 7,
      isVerified: true,
      averageRating: 4.5,
      totalReviews: 60,
      availability: 'UNAVAILABLE',
      active: true,
      onboardingCompleted: true,
    },
  },
  {
    email: 'disc.d@example.com',
    profile: {
      businessName: 'Dan the Handyman',
      bio: 'Barely onboarded profile',
      minimumCharge: 5000,
      yearsOfExperience: 1,
      isVerified: false,
      averageRating: 0,
      totalReviews: 0,
      availability: 'AVAILABLE',
      active: true,
      onboardingCompleted: false,
    },
  },
  {
    email: 'disc.e@example.com',
    profile: {
      businessName: 'Eve Plumber',
      bio: 'Suspended account',
      minimumCharge: 30000,
      yearsOfExperience: 5,
      isVerified: true,
      averageRating: 4.9,
      totalReviews: 100,
      availability: 'AVAILABLE',
      active: false,
      onboardingCompleted: true,
    },
  },
];

async function seedOnce() {
  const states = await Promise.all([
    prisma.state.create({ data: { name: `Lagos-${Date.now()}-${Math.random()}`, cities: { create: [{ name: 'Ikeja' }, { name: 'Lekki' }] } }, include: { cities: true } }),
    prisma.state.create({ data: { name: `Abuja-${Date.now()}-${Math.random()}`, cities: { create: [{ name: 'Wuse' }] } }, include: { cities: true } }),
  ]);
  stateLagosId = states[0].id;
  cityIkejaId = states[0].cities.find((c) => c.name === 'Ikeja')!.id;
  stateAbujaId = states[1].id;
  cityWuseId = states[1].cities[0].id;

  const categories = await Promise.all([
    prisma.category.create({ data: { name: `Plumbing-${Date.now()}`, skills: { create: [{ name: 'Leak Detection' }] } }, include: { skills: true } }),
    prisma.category.create({ data: { name: `Electrical-${Date.now()}`, skills: { create: [{ name: 'Wiring' }] } }, include: { skills: true } }),
  ]);
  categoryPlumbingId = categories[0].id;
  skillLeakId = categories[0].skills[0].id;
  categoryElectricId = categories[1].id;
  skillWiringId = categories[1].skills[0].id;
}

async function seedArtisan(index: number) {
  const s = seeded[index];
  const user = await createUserDirect({ email: s.email, role: 'ARTISAN', isActive: s.profile.active });
  const p = s.profile;
  const plumbingCity = cityIkejaId;
  const electricCity = cityWuseId;
  return prisma.artisanProfile.create({
    data: {
      userId: user.id,
      firstName: `Disc${index}`,
      lastName: 'Tester',
      businessName: p.businessName,
      bio: p.bio,
      minimumCharge: p.minimumCharge,
      maxChargeRate: p.minimumCharge * 3,
      hourlyRate: p.minimumCharge,
      yearsOfExperience: p.yearsOfExperience,
      isVerified: p.isVerified,
      averageRating: p.averageRating,
      totalReviews: p.totalReviews,
      availability: p.availability,
      onboardingCompleted: p.onboardingCompleted,
      stateId: index % 2 === 0 ? stateLagosId : stateAbujaId,
      categories: {
        create: [
          { categoryId: index % 2 === 0 ? categoryPlumbingId : categoryElectricId },
          ...(index === 2 ? [{ categoryId: categoryElectricId as string }] : []),
        ],
      },
      skills: {
        create: [{ skillId: index % 2 === 0 ? skillLeakId : skillWiringId }],
      },
      serviceAreas: {
        create: [{ cityId: index % 2 === 0 ? plumbingCity : electricCity }],
      },
    },
  });
}

async function seedAll() {
  await seedOnce();
  for (let i = 0; i < seeded.length; i++) {
    await seedArtisan(i);
  }
}

describe('GET /api/v1/search/artisans — discovery', () => {
  it('returns only eligible (active + onboarded) artisans by default', async () => {
    await seedAll();
    const res = await request(app).get('/api/v1/search/artisans');
    expect(res.status).toBe(200);
    const ids = res.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(ids).toContain('Ade Plumbing');
    expect(ids).toContain('Ben Electric');
    expect(ids).toContain('Chi Plumbing & Electrical');
    expect(ids).not.toContain('Dan the Handyman'); // incomplete
    expect(ids).not.toContain('Eve Plumber'); // suspended
    expect(res.body.data.pagination.total).toBe(3);
  });

  it('filters by category, skill, state and city', async () => {
    await seedAll();
    const byCat = await request(app).get(`/api/v1/search/artisans?categoryId=${categoryPlumbingId}`);
    const catNames = byCat.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(catNames).toEqual(expect.arrayContaining(['Ade Plumbing']));
    expect(catNames).not.toContain('Ben Electric');

    const bySkill = await request(app).get(`/api/v1/search/artisans?skillId=${skillWiringId}`);
    const skillNames = bySkill.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(skillNames).toEqual(expect.arrayContaining(['Ben Electric']));
    expect(skillNames).not.toContain('Ade Plumbing');

    const byCity = await request(app).get(`/api/v1/search/artisans?cityId=${cityWuseId}`);
    expect(byCity.body.data.items.map((x: { businessName: string }) => x.businessName)).toEqual(['Ben Electric']);

    const byState = await request(app).get(`/api/v1/search/artisans?stateId=${stateLagosId}`);
    const stateNames = byState.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(stateNames).toEqual(expect.arrayContaining(['Ade Plumbing', 'Chi Plumbing & Electrical']));
    expect(stateNames).not.toContain('Ben Electric');
  });

  it('filters by minimum rating, verified, availability and charge', async () => {
    await seedAll();
    const byRating = await request(app).get('/api/v1/search/artisans?minRating=4.6');
    const ratingNames = byRating.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(ratingNames).toEqual(expect.arrayContaining(['Ade Plumbing']));
    expect(ratingNames).not.toContain('Ben Electric');

    const verifiedOnly = await request(app).get('/api/v1/search/artisans?verified=true');
    const verifiedNames = verifiedOnly.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(verifiedNames).toEqual(expect.arrayContaining(['Ade Plumbing', 'Chi Plumbing & Electrical']));
    expect(verifiedNames).not.toContain('Ben Electric');

    const available = await request(app).get('/api/v1/search/artisans?availability=AVAILABLE');
    const availNames = available.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(availNames).toEqual(expect.arrayContaining(['Ade Plumbing', 'Ben Electric']));
    expect(availNames).not.toContain('Chi Plumbing & Electrical');

    const budget = await request(app).get('/api/v1/search/artisans?maxCharge=17000');
    expect(budget.body.data.items.map((x: { businessName: string }) => x.businessName)).toEqual(['Ben Electric']);

    const experience = await request(app).get('/api/v1/search/artisans?minExperience=5');
    const expNames = experience.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(expNames).toEqual(expect.arrayContaining(['Ade Plumbing', 'Chi Plumbing & Electrical']));
    expect(expNames).not.toContain('Ben Electric');
  });

  it('performs keyword search across name, bio, category and skill', async () => {
    await seedAll();
    const byKeyword = await request(app).get('/api/v1/search/artisans?q=plumbing');
    const kwNames = byKeyword.body.data.items.map((x: { businessName: string }) => x.businessName);
    expect(kwNames).toEqual(expect.arrayContaining(['Ade Plumbing', 'Chi Plumbing & Electrical']));
    expect(kwNames).not.toContain('Ben Electric');
  });

  it('sorts by allowlisted values', async () => {
    await seedAll();
    const byRating = await request(app).get('/api/v1/search/artisans?sort=rating');
    const ratings = byRating.body.data.items.map((x: { averageRating: number }) => x.averageRating);
    expect(ratings).toEqual([...ratings].sort((a, b) => b - a));

    const byExperience = await request(app).get('/api/v1/search/artisans?sort=experience');
    const exps = byExperience.body.data.items.map((x: { yearsOfExperience: number }) => x.yearsOfExperience);
    expect(exps).toEqual([...exps].sort((a, b) => b - a));
    expect(byExperience.body.data.sortApplied).toBe('sort=experience');
  });

  it('rejects invalid sort with 400', async () => {
    await seedAll();
    const res = await request(app).get('/api/v1/search/artisans?sort=alpha');
    expect(res.status).toBe(400);
  });

  it('paginates and reports boundaries', async () => {
    await seedAll();
    const page1 = await request(app).get('/api/v1/search/artisans?limit=2&page=1');
    expect(page1.body.data.items.length).toBe(2);
    expect(page1.body.data.pagination.total).toBe(3);
    expect(page1.body.data.pagination.totalPages).toBe(2);
    expect(page1.body.data.pagination.hasNextPage).toBe(true);

    const page2 = await request(app).get('/api/v1/search/artisans?limit=2&page=2');
    expect(page2.body.data.items.length).toBe(1);
    expect(page2.body.data.pagination.hasNextPage).toBe(false);

    const beyond = await request(app).get('/api/v1/search/artisans?limit=2&page=5');
    expect(beyond.body.data.items.length).toBe(0);
    expect(beyond.body.data.pagination.hasNextPage).toBe(false);
  });

  it('rejects invalid pagination and query values with 400', async () => {
    await seedAll();
    const badPage = await request(app).get('/api/v1/search/artisans?page=0');
    expect(badPage.status).toBe(400);

    const badLimit = await request(app).get('/api/v1/search/artisans?limit=500');
    expect(badLimit.status).toBe(400);

    const badRating = await request(app).get('/api/v1/search/artisans?minRating=99');
    expect(badRating.status).toBe(400);

    const badId = await request(app).get('/api/v1/search/artisans?categoryId=not-a-uuid');
    expect(badId.status).toBe(400);

    const invertedBudget = await request(app).get('/api/v1/search/artisans?minCharge=50000&maxCharge=10000');
    expect(invertedBudget.status).toBe(400);
  });

  it('never leaks private fields in search results', async () => {
    await seedAll();
    const res = await request(app).get('/api/v1/search/artisans');
    const item = res.body.data.items[0];
    expect(item).not.toHaveProperty('phone');
    expect(item).not.toHaveProperty('email');
    expect(item).not.toHaveProperty('userId');
    expect(item).not.toHaveProperty('preferredContact');
  });
});