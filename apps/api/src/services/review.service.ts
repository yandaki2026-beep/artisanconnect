import { BookingStatus, UserRole, type Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import type { BookingActor } from './booking.service';
import { getSettingInt } from './settings.service';

const RATING_MIN = 1;
const RATING_MAX = 5;
const COMMENT_MIN = 10;
const COMMENT_MAX = 2000;

export interface ReviewInput {
  rating: number;
  comment: string;
}

export interface ReviewPagination {
  page?: number;
  pageSize?: number;
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
  customer: { firstName: string };
}

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function assertReviewPayload(input: ReviewInput): void {
  if (!Number.isInteger(input.rating) || input.rating < RATING_MIN || input.rating > RATING_MAX) {
    throw new AppError(422, 'INVALID_RATING', `Rating must be an integer between ${RATING_MIN} and ${RATING_MAX}`);
  }
  const comment = input.comment.trim();
  if (comment.length < COMMENT_MIN) {
    throw new AppError(
      422,
      'INVALID_RATING',
      `Comment must be at least ${COMMENT_MIN} characters`
    );
  }
  if (comment.length > COMMENT_MAX) {
    throw new AppError(422, 'INVALID_RATING', `Comment must be at most ${COMMENT_MAX} characters`);
  }
}

async function recalculateRating(tx: Prisma.TransactionClient, artisanId: string): Promise<void> {
  const { _avg, _count } = await tx.review.aggregate({
    where: { artisanId, isHidden: false },
    _avg: { rating: true },
    _count: true,
  });
  const average = _avg.rating === null ? 0 : Number((_avg.rating as number).toFixed(2));
  await tx.artisanProfile.update({
    where: { id: artisanId },
    data: { averageRating: average, totalReviews: _count },
  });
}

/**
 * RULE-REV-001 owner / 002 completed / 003 one review / 004 rating / 005 aggregate.
 * RULE-REV-005: aggregate is derived strictly from visible reviews.
 */
export async function submitReview(
  actor: BookingActor,
  bookingId: string,
  input: ReviewInput
): Promise<unknown> {
  assertReviewPayload(input);

  if (actor.role !== UserRole.CUSTOMER || !actor.customerProfileId) {
    throw new AppError(403, 'NOT_REVIEW_OWNER', 'Only customers may submit reviews');
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, status: true, customerId: true, artisanId: true, review: { select: { id: true } } },
  });
  if (!booking) {
    throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  }
  if (booking.customerId !== actor.customerProfileId) {
    throw new AppError(403, 'NOT_REVIEW_OWNER', 'Only the customer who booked this service may review it');
  }
  if (booking.status !== BookingStatus.COMPLETED) {
    throw new AppError(422, 'BOOKING_NOT_COMPLETED', 'Reviews can only be submitted for completed bookings');
  }
  if (booking.review) {
    throw new AppError(409, 'REVIEW_ALREADY_EXISTS', 'This booking has already been reviewed');
  }

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        bookingId: booking.id,
        customerId: actor.customerProfileId!,
        artisanId: booking.artisanId,
        rating: input.rating,
        comment: input.comment.trim(),
      },
    });
    await recalculateRating(tx, booking.artisanId);
    return created;
  });

  return review;
}

/**
 * A customer may edit their own review inside the configurable window
 * (ApplicationSetting REVIEW_EDIT_WINDOW_HOURS). RULE-REV-001.
 */
export async function updateReview(
  actor: BookingActor,
  reviewId: string,
  input: ReviewInput
): Promise<unknown> {
  assertReviewPayload(input);

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: { customer: { select: { userId: true } } },
  });
  if (!review) {
    throw new AppError(404, 'NOT_FOUND', 'Review not found');
  }
  if (review.customer.userId !== actor.userId) {
    throw new AppError(403, 'NOT_REVIEW_OWNER', 'You may only edit your own review');
  }
  if (review.isHidden) {
    throw new AppError(409, 'REVIEW_HIDDEN', 'This review has been removed and cannot be edited');
  }

  const editWindowHours = await getSettingInt('REVIEW_EDIT_WINDOW_HOURS', 168);
  const deadline = new Date(review.createdAt.getTime() + editWindowHours * 60 * 60 * 1000);
  if (Date.now() > deadline.getTime()) {
    throw new AppError(422, 'REVIEW_EDIT_EXPIRED', 'The review editing window has closed');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.review.update({
      where: { id: review.id },
      data: { rating: input.rating, comment: input.comment.trim(), editedAt: new Date() },
    });
    if (result.rating !== review.rating) {
      await recalculateRating(tx, review.artisanId);
    }
    return result;
  });
  return updated;
}

/** FR-REV-007/008: public review listing with aggregate summary and distribution. */
export async function listArtisanReviews(
  artisanId: string,
  { page = 1, pageSize = 10 }: ReviewPagination = {}
): Promise<{ summary: ReviewSummary; reviews: PublicReview[]; total: number; page: number; pageSize: number }> {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(50, Math.max(1, pageSize));

  const where = { artisanId, isHidden: false };
  const [aggregate, distribution, reviews] = await Promise.all([
    prisma.review.aggregate({ where, _avg: { rating: true }, _count: true }),
    prisma.review.groupBy({
      by: ['rating'],
      where,
      _count: { _all: true },
    }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * safeSize,
      take: safeSize,
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        customer: { select: { firstName: true } },
      },
    }),
  ]);

  const total = aggregate._count;
  const averageRating = aggregate._avg.rating === null ? 0 : Number((aggregate._avg.rating as number).toFixed(2));
  const stars = new Map<1 | 2 | 3 | 4 | 5, number>();
  for (let r = 1; r <= 5; r++) stars.set(r as 1 | 2 | 3 | 4 | 5, 0);
  for (const d of distribution) {
    stars.set(d.rating as 1 | 2 | 3 | 4 | 5, d._count._all);
  }

  return {
    summary: {
      averageRating,
      totalReviews: total,
      distribution: Object.fromEntries(stars) as ReviewSummary['distribution'],
    },
    reviews,
    total,
    page: safePage,
    pageSize: safeSize,
  };
}

export async function getReviewSummary(artisanId: string): Promise<ReviewSummary & { totalReviews: number }> {
  const result = await listArtisanReviews(artisanId, { page: 1, pageSize: 1 });
  return { ...result.summary, totalReviews: result.total };
}

/** Admin moderation: hide a policy-violating review, keeping history (FR-ADMIN-011, FR-REV-009). */
export async function hideReview(reviewId: string, adminUserId: string, reason: string): Promise<void> {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw new AppError(404, 'NOT_FOUND', 'Review not found');
  if (review.isHidden) throw new AppError(409, 'REVIEW_HIDDEN', 'Review is already hidden');

  await prisma.$transaction(async (tx) => {
    await tx.review.update({
      where: { id: review.id },
      data: { isHidden: true, hiddenById: adminUserId, hiddenAt: new Date(), hiddenReason: reason.trim() || 'Removed by moderator' },
    });
    await recalculateRating(tx, review.artisanId);
  });
}

export async function unhideReview(reviewId: string, _adminUserId: string): Promise<void> {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw new AppError(404, 'NOT_FOUND', 'Review not found');
  if (!review.isHidden) throw new AppError(409, 'REVIEW_HIDDEN', 'Review is already visible');

  await prisma.$transaction(async (tx) => {
    await tx.review.update({
      where: { id: review.id },
      data: { isHidden: false, hiddenById: null, hiddenAt: null, hiddenReason: null },
    });
    await recalculateRating(tx, review.artisanId);
  });
}

export async function listAdminReviews(filter: { isHidden?: boolean; page?: number; pageSize?: number }) {
  const where = filter.isHidden === undefined ? {} : { isHidden: filter.isHidden };
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filter.pageSize ?? 10));
  const [total, items] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        rating: true,
        comment: true,
        isHidden: true,
        hiddenReason: true,
        hiddenAt: true,
        createdAt: true,
        customer: { select: { firstName: true, lastName: true } },
        artisan: {
          select: { id: true, firstName: true, lastName: true, businessName: true },
        },
      },
    }),
  ]);
  return { reviews: items, total, page, pageSize };
}