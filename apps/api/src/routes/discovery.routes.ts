import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import { searchArtisans, SEARCH_SORTS } from '../services/discovery.service';

const router = Router();

const searchQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  categoryId: z.string().uuid().optional(),
  skillId: z.string().uuid().optional(),
  stateId: z.string().uuid().optional(),
  cityId: z.string().uuid().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  verified: z.enum(['true', 'false']).optional(),
  availability: z.enum(['AVAILABLE', 'UNAVAILABLE']).optional(),
  minExperience: z.coerce.number().int().min(0).max(60).optional(),
  maxExperience: z.coerce.number().int().min(0).max(60).optional(),
  minCharge: z.coerce.number().int().min(0).optional(),
  maxCharge: z.coerce.number().int().min(0).optional(),
  sort: z.enum(SEARCH_SORTS).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

function boolToOptional(value: 'true' | 'false' | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  return value === 'true';
}router.get(
  '/artisans',
  asyncHandler(async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid search query');
    }
    const q = parsed.data;

    if (q.minCharge !== undefined && q.maxCharge !== undefined && q.minCharge > q.maxCharge) {
      throw new AppError(400, 'VALIDATION_ERROR', 'minCharge cannot exceed maxCharge');
    }
    if (q.minExperience !== undefined && q.maxExperience !== undefined && q.minExperience > q.maxExperience) {
      throw new AppError(400, 'VALIDATION_ERROR', 'minExperience cannot exceed maxExperience');
    }

    const result = await searchArtisans(
      {
        keyword: q.q,
        categoryId: q.categoryId,
        skillId: q.skillId,
        stateId: q.stateId,
        cityId: q.cityId,
        minRating: q.minRating,
        verified: boolToOptional(q.verified),
        availability: q.availability,
        minExperience: q.minExperience,
        maxExperience: q.maxExperience,
        minCharge: q.minCharge,
        maxCharge: q.maxCharge,
      },
      {
        sort: q.sort,
        page: q.page,
        limit: q.limit,
      }
    );

    res.status(200).json({
      data: {
        items: result.items,
        sortApplied: result.sortApplied,
        pagination: result.pagination,
      },
    });
  })
);

export default router;