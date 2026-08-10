import { Router } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import { listArtisanReviews } from '../services/review.service';

const idSchema = z.object({ id: z.string().uuid() });

const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: { message: 'Too many requests, please try again later.', code: 'RATE_LIMITED' },
  },
});

const router = Router();
router.use(publicLimiter);

const summarySelect = {
  id: true,
  firstName: true,
  lastName: true,
  businessName: true,
  avatarUrl: true,
  hourlyRate: true,
  isVerified: true,
  averageRating: true,
  totalReviews: true,
  categories: { select: { category: { select: { id: true, name: true } } } },
  serviceAreas: {
    select: { city: { select: { id: true, name: true, state: { select: { name: true } } } } },
  },
} as const;

function toSummary(a: {
  id: string;
  firstName: string;
  lastName: string;
  businessName: string | null;
  avatarUrl: string | null;
  hourlyRate: number | null;
  isVerified: boolean;
  averageRating: number;
  totalReviews: number;
  categories: { category: { id: string; name: string } }[];
  serviceAreas: { city: { id: string; name: string; state: { name: string } } }[];
}) {
  return {
    id: a.id,
    firstName: a.firstName,
    lastName: a.lastName,
    businessName: a.businessName,
    avatarUrl: a.avatarUrl,
    hourlyRate: a.hourlyRate,
    isVerified: a.isVerified,
    averageRating: a.averageRating,
    totalReviews: a.totalReviews,
    category: a.categories[0]?.category ?? null,
    serviceAreas: a.serviceAreas.map((s) => ({
      cityId: s.city.id,
      city: s.city.name,
      state: s.city.state.name,
    })),
  };
}

router.get(
  '/artisans',
  asyncHandler(async (_req, res) => {
    const artisans = await prisma.artisanProfile.findMany({
      where: { user: { isActive: true }, onboardingCompleted: true },
      select: summarySelect,
      orderBy: [{ isVerified: 'desc' }, { averageRating: 'desc' }],
      take: 50,
    });
    res.status(200).json({ data: { artisans: artisans.map(toSummary) } });
  })
);

router.get(
  '/artisans/:id',
  asyncHandler(async (req, res) => {
    const parsed = idSchema.safeParse(req.params);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid artisan id');
    }
    const artisan = await prisma.artisanProfile.findFirst({
      where: { id: parsed.data.id, user: { isActive: true } },
      select: {
        ...summarySelect,
        bio: true,
        skills: { select: { skill: { select: { id: true, name: true } } } },
        portfolio: { select: { id: true, title: true, description: true, imageUrl: true } },
      },
    });
    if (!artisan) {
      throw new AppError(404, 'NOT_FOUND', 'Artisan not found');
    }
    const s = toSummary(artisan);
    res.status(200).json({
      data: {
        artisan: {
          ...s,
          bio: artisan.bio,
          skills: artisan.skills.map((k) => k.skill),
          portfolio: artisan.portfolio,
        },
      },
    });
  })
);

router.get(
  '/artisans/:id/reviews',
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        id: z.string().uuid(),
        page: z.coerce.number().int().min(1).optional().default(1),
        pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
      })
      .safeParse({ ...req.params, ...req.query });
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request');
    }
    const artisan = await prisma.artisanProfile.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });
    if (!artisan) {
      throw new AppError(404, 'NOT_FOUND', 'Artisan not found');
    }
    const result = await listArtisanReviews(parsed.data.id, {
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
    res.status(200).json({ data: result });
  })
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        iconUrl: true,
        skills: { where: { isActive: true }, select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
    });
    res.status(200).json({ data: { categories } });
  })
);

router.get(
  '/locations',
  asyncHandler(async (_req, res) => {
    const states = await prisma.state.findMany({
      select: {
        id: true,
        name: true,
        cities: { select: { id: true, name: true }, orderBy: { name: 'asc' } },
      },
      orderBy: { name: 'asc' },
    });
    res.status(200).json({ data: { states } });
  })
);

router.get(
  '/locations/states',
  asyncHandler(async (_req, res) => {
    const states = await prisma.state.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    res.status(200).json({ data: { states } });
  })
);

router.get(
  '/locations/states/:stateId/lgas',
  asyncHandler(async (req, res) => {
    const parsed = z.object({ stateId: z.string().uuid() }).safeParse(req.params);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid state id');
    }
    const state = await prisma.state.findUnique({
      where: { id: parsed.data.stateId },
      select: { id: true },
    });
    if (!state) {
      throw new AppError(404, 'NOT_FOUND', 'State not found');
    }
    const lgas = await prisma.city.findMany({
      where: { stateId: state.id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    res.status(200).json({ data: { stateId: state.id, lgas } });
  })
);

export default router;