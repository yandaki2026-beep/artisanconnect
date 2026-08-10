import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import { resolveActor } from '../services/booking.service';
import { submitReview, updateReview } from '../services/review.service';

const router = Router();

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(2000),
});

router.use(authenticate);

router.post(
  '/',
  requireRoles('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = z
      .object({ bookingId: z.string().uuid() })
      .merge(reviewSchema)
      .safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review payload');
    }
    const actor = await resolveActor(auth.user.id, 'CUSTOMER');
    const review = await submitReview(actor, parsed.data.bookingId, {
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });
    res.status(201).json({ data: { review } });
  })
);

router.put(
  '/:id',
  requireRoles('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsedId = z.object({ id: z.string().uuid() }).safeParse(req.params);
    if (!parsedId.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review id');
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review payload');
    const actor = await resolveActor(auth.user.id, 'CUSTOMER');
    const review = await updateReview(actor, parsedId.data.id, parsed.data);
    res.status(200).json({ data: { review } });
  })
);

export default router;