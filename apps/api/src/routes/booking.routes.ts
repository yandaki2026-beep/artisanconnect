import { Router } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import {
  createBooking,
  getBookingDetail,
  getCustomerBookings,
  getArtisanBookings,
  performTransition,
  resolveActor,
} from '../services/booking.service';

const router = Router();

const idParams = z.object({ id: z.string().uuid() });

const createBookingSchema = z.object({
  artisanId: z.string().uuid(),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
  scheduledStart: z.coerce.date(),
  notes: z.string().trim().max(2000).optional(),
  estimatedCost: z.number().int().min(0).optional(),
  address: z.object({
    street: z.string().trim().min(3, 'Street address is required').max(200),
    cityId: z.string().uuid(),
    stateId: z.string().uuid(),
    postalCode: z.string().trim().max(20).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  }),
});

const transitionSchema = z.object({
  action: z.enum(['accept', 'reject', 'cancel', 'start', 'complete', 'dispute']),
  reason: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(2000).optional(),
  finalCost: z.number().int().min(0).optional(),
});

// ---------------------------------------------------------------------------
// All booking endpoints require an authenticated role.
// ---------------------------------------------------------------------------
router.use(authenticate);

// ---------------------------------------------------------------------------
// CUSTOMER booking area
// ---------------------------------------------------------------------------
router.get(
  '/customer/bookings',
  requireRoles('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const actor = await resolveActor(auth.user.id, 'CUSTOMER');
    const bookings = await getCustomerBookings(actor.customerProfileId!);
    res.status(200).json({ data: { bookings } });
  })
);

router.post(
  '/customer/bookings',
  requireRoles('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const actor = await resolveActor(auth.user.id, 'CUSTOMER');
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking payload');
    }
    const detail = await createBooking({ ...parsed.data, ip: req.ip }, actor);
    res.status(201).json({ data: detail });
  })
);

router.get(
  '/customer/bookings/:id',
  requireRoles('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const actor = await resolveActor(auth.user.id, 'CUSTOMER');
    const parsed = idParams.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking id');
    const detail = await getBookingDetail(parsed.data.id, actor);
    res.status(200).json({ data: detail });
  })
);

// ---------------------------------------------------------------------------
// ARTISAN booking area
// ---------------------------------------------------------------------------
router.get(
  '/artisan/bookings',
  requireRoles('ARTISAN'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const actor = await resolveActor(auth.user.id, 'ARTISAN');
    const bookings = await getArtisanBookings(actor.artisanProfileId!);
    res.status(200).json({ data: { bookings } });
  })
);

router.get(
  '/artisan/bookings/:id',
  requireRoles('ARTISAN'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const actor = await resolveActor(auth.user.id, 'ARTISAN');
    const parsed = idParams.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking id');
    const detail = await getBookingDetail(parsed.data.id, actor);
    res.status(200).json({ data: detail });
  })
);

// ---------------------------------------------------------------------------
// Shared transition endpoint (any authenticated participant)
// ---------------------------------------------------------------------------
router.post(
  '/transition/:id',
  requireRoles('CUSTOMER', 'ARTISAN'),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = idParams.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking id');
    const body = transitionSchema.safeParse(req.body);
    if (!body.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid transition payload');

    const actor = await resolveActor(auth.user.id, auth.user.role);
    const detail = await performTransition(parsed.data.id, body.data.action, actor, {
      reason: body.data.reason,
      notes: body.data.notes,
      finalCost: body.data.finalCost,
      ip: req.ip,
    });
    res.status(200).json({ data: detail });
  })
);

export default router;