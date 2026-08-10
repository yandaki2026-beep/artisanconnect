import { api } from './api';
import type { BookingSummary } from './bookings';

// ============================================================================
// Customer dashboard (GET /dashboard/customer)
// ============================================================================

export interface NotificationRow {
  id: string;
  type: 'SYSTEM' | 'BOOKING_UPDATE' | 'ACCOUNT_ALERT';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface CustomerDashboardData {
  profile: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    email: string;
    phone: string | null;
    isEmailVerified: boolean;
  };
  stats: {
    totalBookings: number;
    pending: number;
    upcoming: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    disputed: number;
    reviewReminders: number;
  };
  recentBookings: BookingSummary[];
  notifications: NotificationRow[];
  unreadCount: number;
}

export async function getCustomerDashboard(): Promise<CustomerDashboardData> {
  const res = await api.get<{ data: { dashboard: CustomerDashboardData } }>('/dashboard/customer');
  return res.data.data.dashboard;
}

// ============================================================================
// Artisan dashboard (GET /dashboard/artisan)
// ============================================================================

export interface ArtisanDashboardData {
  profile: {
    id: string;
    firstName: string;
    lastName: string;
    businessName: string | null;
    avatarUrl: string | null;
    isVerified: boolean;
    onboardingCompleted: boolean;
    availability: 'AVAILABLE' | 'UNAVAILABLE';
    hourlyRate: number | null;
    minimumCharge: number | null;
    maxChargeRate: number | null;
    phone: string | null;
    email: string;
    isEmailVerified: boolean;
    verificationStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  };
  stats: {
    pendingQueue: number;
    upcoming: number;
    inProgress: number;
    completed: number;
    totalBookings: number;
    totalEarnings: number;
    averageRating: number;
    totalReviews: number;
    portfolioCount: number;
  };
  completeness: {
    completed: number;
    total: number;
  };
  recentBookings: BookingSummary[];
  notifications: NotificationRow[];
  unreadCount: number;
}

export async function getArtisanDashboard(): Promise<ArtisanDashboardData> {
  const res = await api.get<{ data: { dashboard: ArtisanDashboardData } }>('/dashboard/artisan');
  return res.data.data.dashboard;
}

// ============================================================================
// Customer profile
// ============================================================================

export interface CustomerProfile {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  user: {
    id: string;
    email: string;
    phone: string | null;
    isEmailVerified: boolean;
  };
}

export interface CustomerProfileUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
}

export async function getCustomerProfile(): Promise<CustomerProfile> {
  const res = await api.get<{ data: { profile: CustomerProfile } }>('/customer/profile');
  return res.data.data.profile;
}

export async function updateCustomerProfile(
  input: CustomerProfileUpdate
): Promise<CustomerProfile> {
  const res = await api.patch<{ data: { profile: CustomerProfile } }>('/customer/profile', input);
  return res.data.data.profile;
}

// ============================================================================
// Notifications
// ============================================================================

export interface NotificationsResult {
  notifications: NotificationRow[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getNotifications(params?: {
  page?: number;
  pageSize?: number;
}): Promise<NotificationsResult> {
  const p = new URLSearchParams();
  p.set('page', String(params?.page ?? 1));
  p.set('pageSize', String(params?.pageSize ?? 20));
  const res = await api.get<{ data: NotificationsResult }>(`/notifications?${p}`);
  return res.data.data;
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const res = await api.patch<{ data: { notification: Notification } }>(`/notifications/${id}/read`);
  return res.data.data.notification;
}

export async function markAllNotificationsRead(): Promise<{ updated: number }> {
  const res = await api.post<{ data: { updated: number } }>('/notifications/read-all');
  return res.data.data;
}

// ============================================================================
// Artisan profile & availability (used by the artisan dashboard)
// ============================================================================

export interface ArtisanProfile {
  id: string;
  businessName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  hourlyRate: number | null;
  isVerified: boolean;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  phone: string | null;
  onboardingCompleted: boolean;
}

export async function getArtisanMe(): Promise<ArtisanProfile> {
  const res = await api.get<{ data: { profile: ArtisanProfile & { user?: unknown } } }>(
    '/artisan/me'
  );
  return res.data.data.profile;
}

export async function updateArtisanAvailability(
  availability: 'AVAILABLE' | 'UNAVAILABLE'
): Promise<{ availability: 'AVAILABLE' | 'UNAVAILABLE' }> {
  const res = await api.patch<{ data: { availability: 'AVAILABLE' | 'UNAVAILABLE' } }>(
    '/artisan/availability',
    { availability }
  );
  return res.data.data;
}

export async function updateArtisanProfile(input: {
  businessName?: string;
  bio?: string;
  phone?: string | null;
  hourlyRate?: number;
  minimumCharge?: number;
}): Promise<ArtisanProfile> {
  const res = await api.patch<{ data: { profile: ArtisanProfile } }>('/artisan/profile', input);
  return res.data.data.profile;
}

export function dashboardErrorOf(e: unknown): string {
  const err = e as { response?: { data?: { error?: { message?: string } } } };
  return err?.response?.data?.error?.message ?? 'Something went wrong.';
}

export function money(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `₦${(value / 100).toLocaleString('en-NG', { minimumFractionDigits: 0 })}`;
}