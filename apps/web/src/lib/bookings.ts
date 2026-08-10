import { api } from './api';

export type UserRole = 'CUSTOMER' | 'ARTISAN';

export type BookingStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'CANCELLED';

export type BookingAction = 'accept' | 'reject' | 'cancel' | 'start' | 'complete' | 'dispute';

export interface BookingSummary {
  id: string;
  reference: string;
  status: BookingStatus;
  description: string;
  scheduledStart: string;
  scheduledEnd: string | null;
  notes: string | null;
  estimatedCost: number | null;
  finalCost: number | null;
  createdAt: string;
  artisan?: {
    id: string;
    businessName: string | null;
    firstName: string;
    lastName: string;
  };
  customer?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  address?: {
    street: string;
    city?: { id: string; name: string; state?: { id: string; name: string } } | null;
  } | null;
  review?: { id: string; rating: number; createdAt: string } | null;
}

export interface StatusHistoryEntry {
  id: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actorId: string | null;
  actorRole: 'CUSTOMER' | 'ARTISAN' | 'ADMIN' | null;
  reason: string | null;
  notes: string | null;
  createdAt: string;
}

export interface BookingDetail {
  booking: BookingSummary & {
    version: number;
  };
  statusHistory: StatusHistoryEntry[];
}

export interface CreateBookingInput {
  artisanId: string;
  description: string;
  scheduledStart: string;
  notes?: string;
  estimatedCost?: number;
  address?: {
    street: string;
    cityId: string;
    stateId: string;
    postalCode?: string;
  };
}

const listPath = (role: UserRole) =>
  role === 'ARTISAN' ? '/bookings/artisan/bookings' : '/bookings/customer/bookings';

const detailPath = (role: UserRole, id: string) =>
  role === 'ARTISAN' ? `/bookings/artisan/bookings/${id}` : `/bookings/customer/bookings/${id}`;

export async function getBookings(role: UserRole): Promise<BookingSummary[]> {
  const res = await api.get<{ data: { bookings: BookingSummary[] } }>(listPath(role));
  return res.data.data.bookings;
}

export async function getBooking(role: UserRole, id: string): Promise<BookingDetail> {
  const res = await api.get<{ data: BookingDetail }>(detailPath(role, id));
  return res.data.data;
}

export async function createBooking(input: CreateBookingInput): Promise<BookingDetail> {
  const res = await api.post<{ data: BookingDetail }>('/bookings/customer/bookings', input);
  return res.data.data;
}

export async function transitionBooking(
  id: string,
  action: BookingAction,
  opts: { reason?: string; notes?: string; finalCost?: number } = {}
): Promise<BookingDetail> {
  const res = await api.post<{ data: BookingDetail }>(`/bookings/transition/${id}`, {
    action,
    ...opts,
  });
  return res.data.data;
}