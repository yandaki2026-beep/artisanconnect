import { api } from './api';

export type AdminUser = {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'ARTISAN' | 'ADMIN';
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  customerProfile?: { id: string; firstName: string; lastName: string } | null;
  artisanProfile?: {
    id: string;
    firstName: string;
    lastName: string;
    businessName: string | null;
    isVerified: boolean;
  } | null;
};

export interface UsersResult {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminCategory {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  isActive: boolean;
  skills: { id: string; name: string; isActive: boolean }[];
}

export interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  isHidden: boolean;
  hiddenReason: string | null;
  hiddenAt: string | null;
  createdAt: string;
  customer: { firstName: string; lastName: string };
  artisan: { id: string; firstName: string; lastName: string; businessName: string | null };
}

export interface AdminReviewsResult {
  reviews: AdminReview[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuditEntry {
  id: string;
  action: string;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; email: string } | null;
}

export interface AdminStats {
  users: number;
  customers: number;
  artisans: number;
  admins: number;
  bookings: number;
  reviews: number;
  pendingVerifications: number;
}

export interface SettingRow {
  key: string;
  description: string;
  value: string;
}

export interface AdminRow {
  key: string;
  description: string;
  value: string;
}

export async function getUsers(params: {
  role?: string;
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<UsersResult> {
  const p = new URLSearchParams();
  if (params.role) p.set('role', params.role);
  if (params.status) p.set('status', params.status);
  if (params.search) p.set('search', params.search);
  p.set('page', String(params.page ?? 1));
  p.set('pageSize', String(params.pageSize ?? 10));
  const res = await api.get<{ data: UsersResult }>(`/admin/users?${p}`);
  return res.data.data;
}

export async function setUserActive(userId: string, active: boolean) {
  const res = await api.post<{ data: { user: { id: string; isActive: boolean } } }>(
    `/admin/users/${userId}/${active ? 'reactivate' : 'suspend'}`
  );
  return res.data.data.user;
}

export async function getCategories(includeInactive = true): Promise<AdminCategory[]> {
  const res = await api.get<{ data: { categories: AdminCategory[] } }>(
    `/admin/categories${includeInactive ? '?includeInactive=true' : ''}`
  );
  return res.data.data.categories;
}

export async function createCategory(input: { name: string; description?: string; iconUrl?: string }) {
  const res = await api.post<{ data: { category: AdminCategory } }>('/admin/categories', input);
  return res.data.data.category;
}

export async function updateCategory(id: string, input: { name?: string; isActive?: boolean; description?: string | null }) {
  const res = await api.patch<{ data: { category: AdminCategory } }>(`/admin/categories/${id}`, input);
  return res.data.data.category;
}

export async function createSkill(input: { categoryId: string; name: string }) {
  const res = await api.post<{ data: { skill: { id: string; name: string; isActive: boolean } } }>('/admin/skills', input);
  return res.data.data.skill;
}

export async function updateSkill(id: string, input: { name?: string; isActive?: boolean }) {
  const res = await api.patch<{ data: { skill: { id: string; name: string; isActive: boolean } } }>(`/admin/skills/${id}`, input);
  return res.data.data.skill;
}

export async function getReviews(params: {
  isHidden?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<AdminReviewsResult> {
  const p = new URLSearchParams();
  if (params.isHidden !== undefined) p.set('isHidden', String(params.isHidden));
  p.set('page', String(params.page ?? 1));
  p.set('pageSize', String(params.pageSize ?? 10));
  const res = await api.get<{ data: AdminReviewsResult }>(`/admin/reviews?${p}`);
  return res.data.data;
}

export async function hideReview(reviewId: string, reason: string) {
  const res = await api.post<{ data: { success: boolean } }>(`/admin/reviews/${reviewId}/hide`, { reason });
  return res.data.data;
}

export async function unhideReview(reviewId: string) {
  const res = await api.post<{ data: { success: boolean } }>(`/admin/reviews/${reviewId}/unhide`);
  return res.data.data;
}

export async function getAudit(params: {
  action?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ logs: AuditEntry[]; total: number; page: number; pageSize: number }> {
  const p = new URLSearchParams();
  if (params.action) p.set('action', params.action);
  p.set('page', String(params.page ?? 1));
  p.set('pageSize', String(params.pageSize ?? 10));
  const res = await api.get<{ data: { logs: AuditEntry[]; total: number; page: number; pageSize: number } }>(`/admin/audit?${p}`);
  return res.data.data;
}

export async function getStats(): Promise<AdminStats> {
  const res = await api.get<{ data: AdminStats }>('/admin/stats');
  return res.data.data;
}

export async function getSettings(): Promise<AdminRow[]> {
  const res = await api.get<{ data: { settings: AdminRow[] } }>('/admin/settings');
  return res.data.data.settings;
}

export async function updateSetting(key: string, value: string) {
  const res = await api.patch<{ data: { setting: { key: string; value: string } } }>('/admin/settings', { key, value });
  return res.data.data.setting;
}

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminVerificationDocument {
  id: string;
  type: 'ID_CARD' | 'PASSPORT' | 'CERTIFICATE' | 'UTILITY_BILL';
  documentUrl: string;
  createdAt: string;
}

export interface AdminVerificationRequest {
  id: string;
  artisanId: string;
  status: VerificationStatus;
  reviewerNotes: string | null;
  createdAt: string;
  updatedAt: string;
  artisan: {
    id: string;
    firstName: string;
    lastName: string;
    businessName: string | null;
    stateId: string | null;
  };
  _count: { documents: number };
}

export interface AdminVerificationDetail {
  id: string;
  artisanId: string;
  status: VerificationStatus;
  reviewerNotes: string | null;
  createdAt: string;
  updatedAt: string;
  artisan: {
    id: string;
    firstName: string;
    lastName: string;
    businessName: string | null;
    bio: string | null;
    phone: string | null;
    averageRating: number;
    totalReviews: number;
    yearsOfExperience: number | null;
    user: { email: string };
    categories: { category: { id: string; name: string } }[];
    serviceAreas: { city: { name: string; state: { name: string } } }[];
    bookings: { id: string }[];
  };
  documents: AdminVerificationDocument[];
}

export async function getVerifications(
  status?: VerificationStatus
): Promise<AdminVerificationRequest[]> {
  const p = status ? `?status=${status}` : '';
  const res = await api.get<{ data: { requests: AdminVerificationRequest[] } }>(
    `/admin/verifications${p}`
  );
  return res.data.data.requests;
}

export async function getVerificationDetail(id: string): Promise<AdminVerificationDetail> {
  const res = await api.get<{ data: { request: AdminVerificationDetail } }>(
    `/admin/verifications/${id}`
  );
  return res.data.data.request;
}

export async function approveVerification(id: string, notes?: string) {
  const res = await api.post<{ data: { request: { id: string; status: VerificationStatus } } }>(
    `/admin/verifications/${id}/approve`,
    notes ? { notes } : {}
  );
  return res.data.data.request;
}

export async function rejectVerification(id: string, reason: string) {
  const res = await api.post<{ data: { request: { id: string; status: VerificationStatus } } }>(
    `/admin/verifications/${id}/reject`,
    { notes: reason }
  );
  return res.data.data.request;
}

export function adminErrorOf(e: unknown): string {
  const err = e as { response?: { data?: { error?: { message?: string } } } };
  return err?.response?.data?.error?.message ?? 'Request failed.';
}