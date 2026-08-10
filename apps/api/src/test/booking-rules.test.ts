import { describe, it, expect } from 'vitest';
import { BookingStatus, UserRole } from '@prisma/client';
import {
  assertAllowedFrom,
  assertReason,
  assertViewAccess,
  notificationMessage,
  notificationTitle,
  DISPUTE_WINDOW_HOURS,
  TRANSITIONS,
  type BookingActor,
} from '../services/booking.service';
import { AppError } from '../errors';

function actor(role: UserRole, extra: Partial<BookingActor> = {}): BookingActor {
  const base: BookingActor = { role, userId: 'u-1' };
  if (role === UserRole.CUSTOMER && !extra.customerProfileId) base.customerProfileId = 'c-1';
  if (role === UserRole.ARTISAN && !extra.artisanProfileId) base.artisanProfileId = 'a-1';
  return { ...base, ...extra };
}

function booking(status: BookingStatus, customerId = 'c-1', artisanId = 'a-1') {
  return { status, customerId, artisanId };
}

function expectError(fn: () => void, code: string): void {
  try {
    fn();
    expect.unreachable('Expected an AppError to be thrown');
  } catch (err) {
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe(code);
  }
}

describe('booking transition matrix (RULE-BOOK-003)', () => {
  it('defines a transition for every action with a target status', () => {
    const actions = ['accept', 'reject', 'cancel', 'start', 'complete', 'dispute'];
    for (const action of actions) {
      expect(TRANSITIONS[action as keyof typeof TRANSITIONS]).toBeDefined();
      expect(TRANSITIONS[action as keyof typeof TRANSITIONS].to).toBeTruthy();
    }
  });

  it('never permits a transition from a terminal or unrelated status', () => {
    // e.g. accept is only allowed from PENDING.
    expectError(() => assertAllowedFrom(booking(BookingStatus.ACCEPTED), 'accept', actor(UserRole.ARTISAN)), 'INVALID_TRANSITION');
    expectError(() => assertAllowedFrom(booking(BookingStatus.COMPLETED), 'complete', actor(UserRole.ARTISAN)), 'INVALID_TRANSITION');
    expectError(() => assertAllowedFrom(booking(BookingStatus.REJECTED), 'reject', actor(UserRole.ARTISAN)), 'INVALID_TRANSITION');
  });

  it('allows the documented PENDING -> ACCEPTED by artisan and admin', () => {
    expect(() => assertAllowedFrom(booking(BookingStatus.PENDING), 'accept', actor(UserRole.ARTISAN))).not.toThrow();
    expect(() => assertAllowedFrom(booking(BookingStatus.PENDING), 'accept', actor(UserRole.ADMIN))).not.toThrow();
  });

  it('forbids a customer from accepting or rejecting a booking', () => {
    expectError(() => assertAllowedFrom(booking(BookingStatus.PENDING), 'accept', actor(UserRole.CUSTOMER)), 'INVALID_TRANSITION');
    expectError(() => assertAllowedFrom(booking(BookingStatus.PENDING), 'reject', actor(UserRole.CUSTOMER)), 'INVALID_TRANSITION');
  });

  it('enforces ownership on customer and artisan transitions', () => {
    const wrongCustomer = actor(UserRole.CUSTOMER, { customerProfileId: 'someone-else' });
    expectError(
      () => assertAllowedFrom(booking(BookingStatus.PENDING, 'c-1', 'a-1'), 'cancel', wrongCustomer),
      'FORBIDDEN'
    );

    const wrongArtisan = actor(UserRole.ARTISAN, { artisanProfileId: 'someone-else' });
    expectError(
      () => assertAllowedFrom(booking(BookingStatus.PENDING, 'c-1', 'a-1'), 'accept', wrongArtisan),
      'FORBIDDEN'
    );
  });

  it('grants admin the FR-BOOK-017 non-terminal cancel even when the role table is narrower', () => {
    // cancel from IN_PROGRESS is admin-only.
    expect(() => assertAllowedFrom(booking(BookingStatus.IN_PROGRESS), 'cancel', actor(UserRole.ADMIN))).not.toThrow();
    expectError(() => assertAllowedFrom(booking(BookingStatus.IN_PROGRESS), 'cancel', actor(UserRole.CUSTOMER)), 'INVALID_TRANSITION');
  });

  it('allows customer dispute from COMPLETED (within window) and anyone from IN_PROGRESS', () => {
    expect(() => assertAllowedFrom(booking(BookingStatus.IN_PROGRESS), 'dispute', actor(UserRole.CUSTOMER))).not.toThrow();
    expect(() => assertAllowedFrom(booking(BookingStatus.IN_PROGRESS), 'dispute', actor(UserRole.ARTISAN))).not.toThrow();
    expect(() => assertAllowedFrom(booking(BookingStatus.COMPLETED), 'dispute', actor(UserRole.CUSTOMER))).not.toThrow();
  });

  it('restricts COMPLETED disputes to customers only', () => {
    expectError(() => assertAllowedFrom(booking(BookingStatus.COMPLETED), 'dispute', actor(UserRole.ARTISAN)), 'INVALID_TRANSITION');
  });
});

describe('reason rules (RULE-BOOK reason constraints)', () => {
  it('requires a reason of at least 10 characters when rejecting', () => {
    expectError(() => assertReason('reject', UserRole.ARTISAN, 'Too short'), 'REASON_REQUIRED');
    expectError(() => assertReason('reject', UserRole.ARTISAN, undefined), 'REASON_REQUIRED');
    expect(() => assertReason('reject', UserRole.ARTISAN, 'This is a sufficiently long reason')).not.toThrow();
  });

  it('rejects overlong reasons', () => {
    expectError(() => assertReason('reject', UserRole.ARTISAN, 'x'.repeat(501)), 'REASON_TOO_LONG');
  });

  it('requires a reason when an artisan cancels, but not for a customer cancel', () => {
    expectError(() => assertReason('cancel', UserRole.ARTISAN, 'short'), 'REASON_REQUIRED');
    expect(() => assertReason('cancel', UserRole.CUSTOMER, undefined)).not.toThrow();
    expect(() => assertReason('cancel', UserRole.ADMIN, undefined)).not.toThrow();
  });

  it('does not require a reason for other actions', () => {
    expect(() => assertReason('accept', UserRole.ARTISAN, undefined)).not.toThrow();
    expect(() => assertReason('start', UserRole.ARTISAN, undefined)).not.toThrow();
    expect(() => assertReason('complete', UserRole.ARTISAN, undefined)).not.toThrow();
    expect(() => assertReason('dispute', UserRole.CUSTOMER, undefined)).not.toThrow();
  });
});

describe('view access (ownership)', () => {
  it('allows admin to view any booking', () => {
    expect(() => assertViewAccess(booking(BookingStatus.PENDING, 'c-9', 'a-9'), actor(UserRole.ADMIN))).not.toThrow();
  });

  it('allows the participating customer and artisan', () => {
    expect(() =>
      assertViewAccess(booking(BookingStatus.PENDING, 'c-1', 'a-1'), actor(UserRole.CUSTOMER, { customerProfileId: 'c-1' }))
    ).not.toThrow();
    expect(() =>
      assertViewAccess(booking(BookingStatus.PENDING, 'c-1', 'a-1'), actor(UserRole.ARTISAN, { artisanProfileId: 'a-1' }))
    ).not.toThrow();
  });

  it('forbids non-participants', () => {
    expectError(() =>
      assertViewAccess(booking(BookingStatus.PENDING, 'c-1', 'a-1'), actor(UserRole.CUSTOMER, { customerProfileId: 'c-2' })),
      'FORBIDDEN'
    );
    expectError(() =>
      assertViewAccess(booking(BookingStatus.PENDING, 'c-1', 'a-1'), actor(UserRole.ARTISAN, { artisanProfileId: 'a-2' })),
      'FORBIDDEN'
    );
  });
});

describe('notification copy helpers', () => {
  it('builds titles that identify the acting role', () => {
    expect(notificationTitle(actor(UserRole.CUSTOMER), 'accept')).toContain('The customer');
    expect(notificationTitle(actor(UserRole.ARTISAN), 'start')).toContain('The artisan');
    expect(notificationTitle(actor(UserRole.ADMIN), 'cancel')).toContain('An administrator');
  });

  it('builds messages with the booking reference and past-tense action', () => {
    expect(notificationMessage(actor(UserRole.ARTISAN), 'complete', 'AC-000001-001')).toContain('AC-000001-001');
    expect(notificationMessage(actor(UserRole.ADMIN), 'reject', 'AC-000001-002')).toContain('by an administrator');
  });
});

describe('dispute window constant', () => {
  it('is 48 hours per business rule', () => {
    expect(DISPUTE_WINDOW_HOURS).toBe(48);
  });
});
