import { Router } from 'express';
import { z } from 'zod';
import { BookingStatus, UserRole, VerificationStatus } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/authenticate';
import { requireRoles } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../errors';
import { prisma } from '../lib/prisma';
import { logAudit } from '../services/audit.service';
import { hideReview, unhideReview, listAdminReviews } from '../services/review.service';
import {
  adminListBookings,
  getBookingDetail,
  performTransition,
  resolveActor,
  type BookingAction,
} from '../services/booking.service';
import {
  listUsers,
  getUserDetail,
  setUserActive,
  listAuditLogs,
  listCategories,
  createCategory,
  updateCategory,
  createSkill,
  updateSkill,
  getStats,
  listSettings,
  updateSetting,
} from '../services/admin.service';

const router = Router();

router.use(authenticate, requireRoles('ADMIN'));

const bookingIdSchema = z.object({ id: z.string().uuid() });
const bookingListQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
  customerId: z.string().uuid().optional(),
  artisanId: z.string().uuid().optional(),
});

router.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const parsed = bookingListQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking filters');
    const bookings = await adminListBookings(parsed.data);
    res.status(200).json({ data: { bookings } });
  })
);

router.get(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking id');
    const actor = await resolveActor((req as AuthRequest).user.id, 'ADMIN');
    const detail = await getBookingDetail(parsed.data.id, actor);
    res.status(200).json({ data: detail });
  })
);

const adminTransitionSchema = z.object({
  action: z.enum(['accept', 'reject', 'cancel', 'start', 'complete', 'dispute']),
  reason: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(2000).optional(),
  finalCost: z.number().int().min(0).optional(),
});

router.post(
  '/bookings/:id/transition',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsedId = bookingIdSchema.safeParse(req.params);
    if (!parsedId.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid booking id');
    const body = adminTransitionSchema.safeParse(req.body);
    if (!body.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid transition payload');
    const actor = await resolveActor(auth.user.id, 'ADMIN');
    const detail = await performTransition(parsedId.data.id, body.data.action as BookingAction, actor, {
      reason: body.data.reason,
      notes: body.data.notes,
      finalCost: body.data.finalCost,
      ip: req.ip,
    });
    await logAudit({
      action: `ADMIN.BOOKING.${body.data.action.toUpperCase()}`,
      userId: auth.user.id,
      ip: req.ip,
      details: { bookingId: parsedId.data.id },
    });
    res.status(200).json({ data: detail });
  })
);

router.get(
  '/verifications',
  asyncHandler(async (req, res) => {
    const status = (req.query.status as string | undefined) as VerificationStatus | undefined;
    if (status && !Object.values(VerificationStatus).includes(status)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid status filter');
    }
    const requests = await prisma.verificationRequest.findMany({
      where: status ? { status } : {},
      include: {
        artisan: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            businessName: true,
            stateId: true,
          },
        },
        _count: { select: { documents: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ data: { requests } });
  })
);

router.get(
  '/verifications/:id',
  asyncHandler(async (req, res) => {
    const request = await prisma.verificationRequest.findUnique({
      where: { id: req.params.id },
      include: {
        artisan: {
          include: {
            user: { select: { email: true } },
            categories: { include: { category: true } },
            serviceAreas: { include: { city: { include: { state: true } } } },
            bookings: { where: { status: 'COMPLETED' }, select: { id: true } },
          },
        },
        documents: true,
      },
    });
    if (!request) throw new AppError(404, 'NOT_FOUND', 'Verification request not found');
    res.status(200).json({ data: { request } });
  })
);

const reviewSchema = z.object({
  notes: z.string().trim().max(1000).optional(),
});

router.post(
  '/verifications/:id/approve',
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const result = await prisma.$transaction(async (tx) => {
      const request = await tx.verificationRequest.findUnique({ where: { id: req.params.id } });
      if (!request) throw new AppError(404, 'NOT_FOUND', 'Verification request not found');
      if (request.status !== 'PENDING') {
        throw new AppError(409, 'CONFLICT', 'This request has already been reviewed');
      }
      const updated = await tx.verificationRequest.update({
        where: { id: request.id },
        data: { status: 'APPROVED', reviewerNotes: req.body.notes ?? null },
      });
      await tx.artisanProfile.update({
        where: { id: request.artisanId },
        data: { isVerified: true },
      });
      return updated;
    });
    await logAudit({
      action: 'ADMIN.VERIFICATION.APPROVE',
      userId: auth.user.id,
      ip: req.ip,
      details: { requestId: req.params.id },
    });
    res.status(200).json({ data: { request: result } });
  })
);

router.post(
  '/verifications/:id/reject',
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const result = await prisma.$transaction(async (tx) => {
      const request = await tx.verificationRequest.findUnique({ where: { id: req.params.id } });
      if (!request) throw new AppError(404, 'NOT_FOUND', 'Verification request not found');
      if (request.status !== 'PENDING') {
        throw new AppError(409, 'CONFLICT', 'This request has already been reviewed');
      }
      if (!req.body.notes) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Rejection requires a note explaining the reason');
      }
      const updated = await tx.verificationRequest.update({
        where: { id: request.id },
        data: { status: 'REJECTED', reviewerNotes: req.body.notes },
      });
      await tx.artisanProfile.update({
        where: { id: request.artisanId },
        data: { isVerified: false },
      });
      return updated;
    });
    await logAudit({
      userId: auth.user.id,
      ip: req.ip,
      action: 'ADMIN.VERIFICATION.REJECT',
      details: { requestId: req.params.id },
    });
    res.status(200).json({ data: { request: result } });
  })
);

// ---------------------------------------------------------------------------
// Dashboard statistics (FR-ADMIN-015)
// ---------------------------------------------------------------------------
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const stats = await getStats();
    res.status(200).json({ data: stats });
  })
);

// ---------------------------------------------------------------------------
// Users management (FR-ADMIN-002..005)
// ---------------------------------------------------------------------------
const userListQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const parsed = userListQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid user query');
    const result = await listUsers(parsed.data);
    res.status(200).json({ data: result });
  })
);

router.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid user id');
    const user = await getUserDetail(parsed.data.id);
    res.status(200).json({ data: { user } });
  })
);

router.post(
  '/users/:id/suspend',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid user id');
    const user = await setUserActive(parsed.data.id, false, auth.user.id);
    await logAudit({
      action: 'ADMIN.USER.SUSPEND',
      userId: auth.user.id,
      ip: req.ip,
      details: { targetUserId: parsed.data.id },
    });
    res.status(200).json({ data: { user } });
  })
);

router.post(
  '/users/:id/reactivate',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid user id');
    const user = await setUserActive(parsed.data.id, true, auth.user.id);
    await logAudit({
      action: 'ADMIN.USER.REACTIVATE',
      userId: auth.user.id,
      ip: req.ip,
      details: { targetUserId: parsed.data.id },
    });
    res.status(200).json({ data: { user } });
  })
);

// ---------------------------------------------------------------------------
// Categories & skills (FR-ADMIN-012, FR-ADMIN-013)
// ---------------------------------------------------------------------------
const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  iconUrl: z.string().url().optional(),
});

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await listCategories(includeInactive);
    res.status(200).json({ data: { categories } });
  })
);

router.post(
  '/categories',
  validate(categoryCreateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const category = await createCategory(req.body);
    await logAudit({
      action: 'ADMIN.CATEGORY.CREATE',
      userId: auth.user.id,
      ip: req.ip,
      details: { categoryId: category.id, name: category.name },
    });
    res.status(201).json({ data: { category } });
  })
);

const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  iconUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

router.patch(
  '/categories/:id',
  validate(categoryUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid category id');
    const category = await updateCategory(parsed.data.id, req.body);
    await logAudit({
      action: 'ADMIN.CATEGORY.UPDATE',
      userId: auth.user.id,
      ip: req.ip,
      details: { categoryId: category.id },
    });
    res.status(200).json({ data: { category } });
  })
);

const skillCreateSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
});

router.post(
  '/skills',
  validate(skillCreateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const skill = await createSkill(req.body);
    await logAudit({
      action: 'ADMIN.SKILL.CREATE',
      userId: auth.user.id,
      ip: req.ip,
      details: { skillId: skill.id, categoryId: skill.categoryId, name: skill.name },
    });
    res.status(201).json({ data: { skill } });
  })
);

const skillUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  isActive: z.boolean().optional(),
});

router.patch(
  '/skills/:id',
  validate(skillUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid skill id');
    const skill = await updateSkill(parsed.data.id, req.body);
    await logAudit({
      action: 'ADMIN.SKILL.UPDATE',
      userId: auth.user.id,
      ip: req.ip,
      details: { skillId: skill.id },
    });
    res.status(200).json({ data: { skill } });
  })
);

// ---------------------------------------------------------------------------
// Reviews moderation (FR-ADMIN-011, FR-ADMIN-012 review list)
// ---------------------------------------------------------------------------
const reviewListQuerySchema = z.object({
  isHidden: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

router.get(
  '/reviews',
  asyncHandler(async (req, res) => {
    const parsed = reviewListQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review filters');
    const result = await listAdminReviews(parsed.data);
    res.status(200).json({ data: result });
  })
);

const hideReviewSchema = z.object({ reason: z.string().trim().min(3).max(500) });

router.post(
  '/reviews/:id/hide',
  validate(hideReviewSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review id');
    await hideReview(parsed.data.id, auth.user.id, req.body.reason);
    await logAudit({
      action: 'ADMIN.REVIEW.HIDE',
      userId: auth.user.id,
      ip: req.ip,
      details: { reviewId: parsed.data.id, reason: req.body.reason },
    });
    res.status(200).json({ data: { success: true } });
  })
);

router.post(
  '/reviews/:id/unhide',
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const parsed = bookingIdSchema.safeParse(req.params);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid review id');
    await unhideReview(parsed.data.id, auth.user.id);
    await logAudit({
      action: 'ADMIN.REVIEW.UNHIDE',
      userId: auth.user.id,
      ip: req.ip,
      details: { reviewId: parsed.data.id },
    });
    res.status(200).json({ data: { success: true } });
  })
);

// ---------------------------------------------------------------------------
// Audit log (FR-ADMIN-009)
// ---------------------------------------------------------------------------
const auditQuerySchema = z.object({
  action: z.string().trim().max(100).optional(),
  userId: z.string().uuid().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

router.get(
  '/audit',
  asyncHandler(async (req, res) => {
    const parsed = auditQuerySchema.safeParse(req.query);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid audit filters');
    const result = await listAuditLogs(parsed.data);
    res.status(200).json({ data: result });
  })
);

// ---------------------------------------------------------------------------
// Settings (FR-ADMIN settings page)
// ---------------------------------------------------------------------------
router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const settings = await listSettings();
    res.status(200).json({ data: { settings } });
  })
);

const settingUpdateSchema = z.object({
  key: z.string().trim().min(1).max(100),
  value: z.string().trim().max(2000),
});

router.patch(
  '/settings',
  validate(settingUpdateSchema),
  asyncHandler(async (req, res) => {
    const auth = req as AuthRequest;
    const setting = await updateSetting(req.body.key, req.body.value);
    await logAudit({
      action: 'ADMIN.SETTING.UPDATE',
      userId: auth.user.id,
      ip: req.ip,
      details: { key: req.body.key },
    });
    res.status(200).json({ data: { setting } });
  })
);

export default router;