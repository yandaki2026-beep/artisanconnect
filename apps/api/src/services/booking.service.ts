import { randomBytes } from 'crypto';
import {
  BookingStatus,
  NotificationType,
  UserRole,
  type Prisma,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';
import { sendEmail } from './email.service';

// ============================================================================
// State machine (RULE-BOOK-003)
// ============================================================================

export type BookingAction = 'accept' | 'reject' | 'cancel' | 'start' | 'complete' | 'dispute';

export interface BookingActor {
  role: UserRole;
  userId: string;
  customerProfileId?: string;
  artisanProfileId?: string;
}

export interface TransitionOptions {
  reason?: string;
  notes?: string;
  finalCost?: number;
  ip?: string;
}

/** Who may perform each transition, keyed by source status. */
export const TRANSITIONS: Record<BookingAction, { to: BookingStatus; from: Record<string, UserRole[]> }> = {
  accept: {
    to: BookingStatus.ACCEPTED,
    from: { [BookingStatus.PENDING]: [UserRole.ARTISAN, UserRole.ADMIN] },
  },
  reject: {
    to: BookingStatus.REJECTED,
    from: { [BookingStatus.PENDING]: [UserRole.ARTISAN, UserRole.ADMIN] },
  },
  cancel: {
    to: BookingStatus.CANCELLED,
    from: {
      [BookingStatus.PENDING]: [UserRole.CUSTOMER, UserRole.ADMIN],
      [BookingStatus.ACCEPTED]: [UserRole.CUSTOMER, UserRole.ARTISAN, UserRole.ADMIN],
      [BookingStatus.IN_PROGRESS]: [UserRole.ADMIN], // FR-BOOK-017 non-terminal
    },
  },
  start: {
    to: BookingStatus.IN_PROGRESS,
    from: { [BookingStatus.ACCEPTED]: [UserRole.ARTISAN, UserRole.ADMIN] },
  },
  complete: {
    to: BookingStatus.COMPLETED,
    from: { [BookingStatus.IN_PROGRESS]: [UserRole.ARTISAN, UserRole.ADMIN] },
  },
  dispute: {
    to: BookingStatus.DISPUTED,
    from: {
      [BookingStatus.IN_PROGRESS]: [UserRole.CUSTOMER, UserRole.ARTISAN, UserRole.ADMIN],
      [BookingStatus.COMPLETED]: [UserRole.CUSTOMER], // within dispute window
    },
  },
};

const ACTION_LABEL: Record<BookingAction, string> = {
  accept: 'accept',
  reject: 'reject',
  cancel: 'cancel',
  start: 'start',
  complete: 'complete',
  dispute: 'dispute',
};

const ACTION_PAST: Record<BookingAction, string> = {
  accept: 'accepted',
  reject: 'rejected',
  cancel: 'cancelled',
  start: 'started',
  complete: 'completed',
  dispute: 'disputed',
};

const REASON_MIN = 10;
const REASON_MAX = 500;
export const DISPUTE_WINDOW_HOURS = 48;

// ============================================================================
// References
// ============================================================================

function generateReference(): string {
  const part = randomBytes(3).toString('hex').toUpperCase().slice(0, 6);
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `AC-${date}-${part}`;
}

// ============================================================================
// Actor resolution
// ============================================================================

export async function resolveActor(userId: string, role: UserRole): Promise<BookingActor> {
  if (role === UserRole.CUSTOMER) {
    const profile = await prisma.customerProfile.findUnique({ where: { userId } });
    if (!profile) throw new AppError(403, 'FORBIDDEN', 'Customer profile not found');
    return { role, userId, customerProfileId: profile.id };
  }
  if (role === UserRole.ARTISAN) {
    const profile = await prisma.artisanProfile.findUnique({ where: { userId } });
    if (!profile) throw new AppError(403, 'FORBIDDEN', 'Artisan profile not found');
    return { role, userId, artisanProfileId: profile.id };
  }
  return { role, userId };
}

// ============================================================================
// Public shapes
// ============================================================================

export interface BookingDetail {
  booking: {
    id: string;
    reference: string;
    status: BookingStatus;
    description: string;
    scheduledStart: Date;
    scheduledEnd: Date | null;
    notes: string | null;
    estimatedCost: number | null;
    finalCost: number | null;
    version: number;
    createdAt: Date;
    updatedAt: Date;
    address: unknown;
    customer: unknown;
    artisan: unknown;
    review: unknown;
  };
  statusHistory: Array<{
    id: string;
    fromStatus: BookingStatus | null;
    toStatus: BookingStatus;
    actorId: string | null;
    actorRole: UserRole | null;
    reason: string | null;
    notes: string | null;
    createdAt: Date;
  }>;
}

const DETAIL_INCLUDE = {
  address: { include: { city: { include: { state: true } } } },
  customer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
  artisan: {
    select: {
      id: true,
      businessName: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      isVerified: true,
      averageRating: true,
    },
  },
  review: { select: { id: true, rating: true, comment: true } },
} satisfies Prisma.BookingInclude;

async function buildDetail(
  booking: {
    id: string;
    reference: string;
    status: BookingStatus;
    description: string;
    scheduledStart: Date;
    scheduledEnd: Date | null;
    notes: string | null;
    estimatedCost: number | null;
    finalCost: number | null;
    version: number;
    createdAt: Date;
    updatedAt: Date;
    address: unknown;
    customer: unknown;
    artisan: unknown;
    review: unknown;
  },
  tx?: Prisma.TransactionClient
): Promise<BookingDetail> {
  const db = tx ?? prisma;
  const statusHistory = await db.bookingStatusHistory.findMany({
    where: { bookingId: booking.id },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      actorId: true,
      actorRole: true,
      reason: true,
      notes: true,
      createdAt: true,
    },
  });
  return {
    booking: {
      id: booking.id,
      reference: booking.reference,
      status: booking.status,
      description: booking.description,
      scheduledStart: booking.scheduledStart,
      scheduledEnd: booking.scheduledEnd,
      notes: booking.notes,
      estimatedCost: booking.estimatedCost,
      finalCost: booking.finalCost,
      version: booking.version,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      address: booking.address,
      customer: booking.customer,
      artisan: booking.artisan,
      review: booking.review,
    },
    statusHistory,
  };
}

// ============================================================================
// Queries
// ============================================================================

export async function getCustomerBookings(customerProfileId: string) {
  return prisma.booking.findMany({
    where: { customerId: customerProfileId },
    select: {
      id: true,
      reference: true,
      status: true,
      description: true,
      scheduledStart: true,
      scheduledEnd: true,
      estimatedCost: true,
      finalCost: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      artisan: {
        select: { id: true, businessName: true, firstName: true, lastName: true, avatarUrl: true },
      },
      address: {
        include: { city: { select: { name: true, state: { select: { name: true } } } } },
      },
      review: { select: { id: true, rating: true, createdAt: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getArtisanBookings(artisanProfileId: string) {
  return prisma.booking.findMany({
    where: { artisanId: artisanProfileId },
    select: {
      id: true,
      reference: true,
      status: true,
      description: true,
      scheduledStart: true,
      scheduledEnd: true,
      estimatedCost: true,
      finalCost: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      customer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      address: {
        include: { city: { select: { name: true, state: { select: { name: true } } } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function adminListBookings(filters: {
  status?: BookingStatus;
  customerId?: string;
  artisanId?: string;
}) {
  return prisma.booking.findMany({
    where: {
      status: filters.status ?? undefined,
      customerId: filters.customerId ?? undefined,
      artisanId: filters.artisanId ?? undefined,
    },
    select: {
      id: true,
      reference: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      customer: { select: { id: true, firstName: true, lastName: true } },
      artisan: { select: { id: true, businessName: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getBookingDetail(bookingId: string, actor: BookingActor): Promise<BookingDetail> {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: DETAIL_INCLUDE });
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  assertViewAccess(booking, actor);
  return buildDetail(booking);
}

export function assertViewAccess(
  booking: { customerId: string; artisanId: string },
  actor: BookingActor
): void {
  if (actor.role === UserRole.ADMIN) return;
  const owns =
    (actor.role === UserRole.CUSTOMER && booking.customerId === actor.customerProfileId) ||
    (actor.role === UserRole.ARTISAN && booking.artisanId === actor.artisanProfileId);
  if (!owns) throw new AppError(403, 'FORBIDDEN', 'You do not have access to this booking');
}

// ============================================================================
// Business rules that apply only while CREATING (RULE-BOOK-002, RULE-ART-001,
// RULE-BOOK-022 "active/unavailable" decision)
// ============================================================================

export interface CreateBookingInput {
  artisanId: string;
  description: string;
  scheduledStart: Date;
  notes?: string;
  estimatedCost?: number;
  ip?: string;
  address: {
    street: string;
    cityId: string;
    stateId: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
  };
}

export async function createBooking(input: CreateBookingInput, actor: BookingActor): Promise<BookingDetail> {
  if (actor.role !== UserRole.CUSTOMER || !actor.customerProfileId) {
    throw new AppError(403, 'FORBIDDEN', 'Only customers can create bookings');
  }

  const artisan = await prisma.artisanProfile.findUnique({
    where: { id: input.artisanId },
    include: { user: { select: { id: true, isActive: true } } },
  });
  if (!artisan) throw new AppError(400, 'VALIDATION_ERROR', 'Unknown artisan');
  if (!artisan.user.isActive) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This artisan is not accepting bookings');
  }
  if (!artisan.onboardingCompleted) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This artisan has not completed onboarding');
  }
  if (artisan.userId === actor.userId) {
    throw new AppError(400, 'SELF_BOOKING', 'You cannot book yourself');
  }
  // Decision (Prompt 8): block UNAVAILABLE artisans, do not allow warn-and-proceed.
  if (artisan.availability === 'UNAVAILABLE') {
    throw new AppError(422, 'UNAVAILABLE_ARTISAN', 'This artisan is currently unavailable for new bookings');
  }

  const city = await prisma.city.findUnique({ where: { id: input.address.cityId } });
  if (!city || city.stateId !== input.address.stateId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid service address city/state');
  }

  const reference = generateReference();

  const created = await prisma.$transaction(async (tx) => {
    const address = await tx.address.create({
      data: {
        street: input.address.street,
        cityId: input.address.cityId,
        stateId: input.address.stateId,
        postalCode: input.address.postalCode ?? null,
        latitude: input.address.latitude ?? null,
        longitude: input.address.longitude ?? null,
      },
    });

    const booking = await tx.booking.create({
      data: {
        reference,
        customerId: actor.customerProfileId!,
        artisanId: input.artisanId,
        addressId: address.id,
        status: BookingStatus.PENDING,
        description: input.description,
        scheduledStart: input.scheduledStart,
        scheduledEnd: null,
        notes: input.notes ?? null,
        estimatedCost: input.estimatedCost ?? null,
        finalCost: null,
        version: 1,
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: BookingStatus.PENDING,
            actorId: actor.userId,
            actorRole: UserRole.CUSTOMER,
            reason: null,
            notes: 'Booking request submitted',
          },
        },
      },
      include: DETAIL_INCLUDE,
    });

    await tx.auditLog.create({
      data: {
        action: 'BOOKING.CREATE',
        userId: actor.userId,
        details: { bookingId: booking.id, reference },
        ipAddress: input.ip,
      },
    });

    await tx.notification.create({
      data: {
        userId: artisan.userId,
        type: NotificationType.BOOKING_UPDATE,
        title: 'New booking request',
        message: `A customer sent you a booking request (${reference}).`,
      },
    });

    return booking;
  });

  void sendBookingEventEmail(
    artisan.userId,
    'New booking request',
    `A customer has requested a booking (${reference}). Log in to respond.`
  );

  return buildDetail(created);
}

// ============================================================================
// Transition engine
// ============================================================================

async function mostRecentCompletedAt(
  tx: Prisma.TransactionClient,
  bookingId: string
): Promise<Date | null> {
  const row = await tx.bookingStatusHistory.findFirst({
    where: { bookingId, toStatus: BookingStatus.COMPLETED },
    orderBy: { createdAt: 'desc' },
  });
  return row?.createdAt ?? null;
}

export function assertReason(action: BookingAction, actorRole: UserRole, reason: string | undefined): void {
  const needsReason =
    (action === 'reject' && (actorRole === UserRole.ARTISAN || actorRole === UserRole.ADMIN)) ||
    (action === 'cancel' && actorRole === UserRole.ARTISAN);
  if (!needsReason) return;
  if (!reason || reason.trim().length < REASON_MIN) {
    throw new AppError(422, 'REASON_REQUIRED', `A reason of at least ${REASON_MIN} characters is required`);
  }
  if (reason.length > REASON_MAX) {
    throw new AppError(422, 'REASON_TOO_LONG', `Reason must be at most ${REASON_MAX} characters`);
  }
}

export function assertAllowedFrom(
  booking: { status: BookingStatus; customerId: string; artisanId: string },
  action: BookingAction,
  actor: BookingActor
): void {
  const allowed = TRANSITIONS[action].from[booking.status] ?? [];

  if (actor.role === UserRole.ADMIN) {
    // RULE-BOOK-003 grants ADMIN the role-owned transitions; FR-BOOK-017
    // additionally allows ADMIN to cancel any non-terminal (IN_PROGRESS) booking.
    const adminOk =
      allowed.includes(UserRole.ADMIN) ||
      (action === 'cancel' && booking.status === BookingStatus.IN_PROGRESS);
    if (!adminOk) {
      throw new AppError(
        422,
        'INVALID_TRANSITION',
        `Cannot ${ACTION_LABEL[action]} a booking that is ${booking.status}`
      );
    }
    return;
  }

  if (!allowed.includes(actor.role)) {
    throw new AppError(
      422,
      'INVALID_TRANSITION',
      `Cannot ${ACTION_LABEL[action]} a booking that is ${booking.status}`
    );
  }
  if (actor.role === UserRole.CUSTOMER && booking.customerId !== actor.customerProfileId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this booking');
  }
  if (actor.role === UserRole.ARTISAN && booking.artisanId !== actor.artisanProfileId) {
    throw new AppError(403, 'FORBIDDEN', 'This booking is assigned to another artisan');
  }
}

async function notificationTargets(
  tx: Prisma.TransactionClient,
  actor: BookingActor,
  booking: { customerId: string; artisanId: string }
): Promise<string[]> {
  const targets: string[] = [];
  if (actor.role === UserRole.CUSTOMER) targets.push(booking.artisanId);
  if (actor.role === UserRole.ARTISAN) targets.push(booking.customerId);
  if (actor.role === UserRole.ADMIN) {
    targets.push(booking.customerId);
    targets.push(booking.artisanId);
  }

  const [customer, artisan] = await Promise.all([
    tx.customerProfile.findUnique({
      where: { id: booking.customerId },
      select: { userId: true },
    }),
    tx.artisanProfile.findUnique({
      where: { id: booking.artisanId },
      select: { userId: true },
    }),
  ]);

  // Resolve profile identifiers to the user accounts that own them so the
  // notification FK (Notification.userId -> User) is always satisfied.
  const resolved: Set<string> = new Set();
  for (const target of targets) {
    if (target === booking.customerId && customer) resolved.add(customer.userId);
    if (target === booking.artisanId && artisan) resolved.add(artisan.userId);
  }
  return [...resolved];
}

export function notificationTitle(actor: BookingActor, action: BookingAction): string {
  const who =
    actor.role === UserRole.ADMIN
      ? 'An administrator'
      : actor.role === UserRole.ARTISAN
      ? 'The artisan'
      : 'The customer';
  return `${who} ${ACTION_PAST[action]} your booking`;
}

export function notificationMessage(actor: BookingActor, action: BookingAction, reference: string): string {
  return `Booking ${reference} was ${ACTION_PAST[action]}${
    actor.role === UserRole.ADMIN ? ' by an administrator' : ''
  }.`;
}

export async function performTransition(
  bookingId: string,
  action: BookingAction,
  actor: BookingActor,
  opts: TransitionOptions = {}
): Promise<BookingDetail> {
  const toStatus = TRANSITIONS[action].to;

  const updated = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new AppError(404, 'NOT_FOUND', 'Booking not found');

    assertAllowedFrom(booking, action, actor);
    assertReason(action, actor.role, opts.reason);

    if (action === 'dispute' && booking.status === BookingStatus.COMPLETED) {
      const completedAt = await mostRecentCompletedAt(tx, booking.id);
      if (!completedAt) throw new AppError(409, 'CONFLICT', 'Unable to verify completion time');
      const windowMs = DISPUTE_WINDOW_HOURS * 60 * 60 * 1000;
      if (Date.now() - completedAt.getTime() > windowMs) {
        throw new AppError(422, 'DISPUTE_WINDOW_EXPIRED', 'The 48-hour dispute window has passed');
      }
    }

    const data: Prisma.BookingUpdateManyMutationInput = {
      status: toStatus,
      version: { increment: 1 },
    };
    if (action === 'complete' && opts.finalCost !== undefined) {
      if (opts.finalCost < 0) throw new AppError(400, 'VALIDATION_ERROR', 'finalCost cannot be negative');
      data.finalCost = opts.finalCost;
    }

    // Optimistic lock: only the writer holding the current version/status wins.
    const result = await tx.booking.updateMany({
      where: { id: booking.id, status: booking.status, version: booking.version },
      data,
    });
    if (result.count !== 1) {
      throw new AppError(409, 'CONFLICT', 'This booking was updated concurrently; please retry');
    }

    await tx.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus,
        actorId: actor.userId,
        actorRole: actor.role,
        reason: opts.reason ?? null,
        notes: opts.notes ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        action: `BOOKING.${ACTION_LABEL[action].toUpperCase()}`,
        userId: actor.userId,
        details: { bookingId: booking.id, fromStatus: booking.status, toStatus },
        ipAddress: opts.ip ?? null,
      },
    });

    for (const userId of await notificationTargets(tx, actor, booking)) {
      await tx.notification.create({
        data: {
          userId,
          type: NotificationType.BOOKING_UPDATE,
          title: notificationTitle(actor, action),
          message: notificationMessage(actor, action, booking.reference),
        },
      });
    }

    return booking;
  });

  const fresh = await prisma.booking.findUniqueOrThrow({
    where: { id: updated.id },
    include: DETAIL_INCLUDE,
  });
  return buildDetail(fresh);
}

// ============================================================================
// Email dispatch (best-effort: local adapter logs, smtp delivers)
// ============================================================================

async function sendBookingEventEmail(userId: string, subject: string, text: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return;
  try {
    await sendEmail({ to: user.email, subject, text });
  } catch (err) {
    console.error('Booking email dispatch failed:', err);
  }
}