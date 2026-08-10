import { api } from './api';

export interface ServiceArea {
  cityId: string;
  city: string;
  state: string;
}

export interface ArtisanSummary {
  id: string;
  firstName: string;
  lastName: string;
  businessName: string | null;
  avatarUrl: string | null;
  hourlyRate: number | null;
  isVerified: boolean;
  averageRating: number;
  totalReviews: number;
  category: { id: string; name: string } | null;
  serviceAreas: ServiceArea[];
}

export interface ArtisanProfile extends ArtisanSummary {
  bio: string | null;
  skills: { id: string; name: string }[];
  portfolio: { id: string; title: string; description: string | null; imageUrl: string }[];
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  skills: { id: string; name: string }[];
}

export interface DiscoveryItem {
  id: string;
  firstName: string;
  lastName: string;
  businessName: string | null;
  tagline: string | null;
  avatarUrl: string | null;
  hourlyRate: number | null;
  minimumCharge: number | null;
  maxChargeRate: number | null;
  yearsOfExperience: number | null;
  isVerified: boolean;
  averageRating: number;
  totalReviews: number;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  category: { id: string; name: string } | null;
  skills: { id: string; name: string }[];
  serviceAreas: { cityId: string; city: string; stateId: string; state: string }[];
}

export interface DiscoveryParams {
  q?: string;
  categoryId?: string;
  skillId?: string;
  stateId?: string;
  cityId?: string;
  minRating?: number;
  verified?: boolean;
  availability?: 'AVAILABLE' | 'UNAVAILABLE';
  minExperience?: number;
  maxCharge?: number;
  sort?: 'relevance' | 'rating' | 'reviews' | 'experience' | 'newest';
  page?: number;
  limit?: number;
}

export interface DiscoveryResult {
  items: DiscoveryItem[];
  sortApplied: string;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

export async function searchArtisans(params: DiscoveryParams): Promise<DiscoveryResult> {
  const search = new URLSearchParams();
  const set = (key: string, value: string | number | boolean | undefined) => {
    if (value === undefined || value === '' || value === null) return;
    search.set(key, String(value));
  };
  set('q', params.q);
  set('categoryId', params.categoryId);
  set('skillId', params.skillId);
  set('stateId', params.stateId);
  set('cityId', params.cityId);
  set('minRating', params.minRating);
  set('verified', params.verified);
  set('availability', params.availability);
  set('minExperience', params.minExperience);
  set('maxCharge', params.maxCharge);
  set('sort', params.sort);
  set('page', params.page);
  set('limit', params.limit);
  const query = search.toString();
  const res = await api.get<{ data: DiscoveryResult }>(`/search/artisans${query ? `?${query}` : ''}`);
  return res.data.data;
}

export async function getArtisans(): Promise<ArtisanSummary[]> {
  const res = await api.get<{ data: { artisans: ArtisanSummary[] } }>('/artisans');
  return res.data.data.artisans;
}

export interface City {
  id: string;
  name: string;
}

export interface State {
  id: string;
  name: string;
  cities: City[];
}

export async function getLocations(): Promise<State[]> {
  const res = await api.get<{ data: { states: State[] } }>('/locations');
  return res.data.data.states;
}

export interface Lga {
  id: string;
  name: string;
}

export async function getStates(): Promise<{ id: string; name: string }[]> {
  const res = await api.get<{ data: { states: { id: string; name: string }[] } }>('/locations/states');
  return res.data.data.states;
}

export async function getLgas(stateId: string): Promise<Lga[]> {
  const res = await api.get<{ data: { stateId: string; lgas: Lga[] } }>(`/locations/states/${stateId}/lgas`);
  return res.data.data.lgas;
}

export async function getArtisan(id: string): Promise<ArtisanProfile> {
  const res = await api.get<{ data: { artisan: ArtisanProfile } }>(`/artisans/${id}`);
  return res.data.data.artisan;
}

export async function getCategories(): Promise<Category[]> {
  const res = await api.get<{ data: { categories: Category[] } }>('/categories');
  return res.data.data.categories;
}

export function formatRate(minorUnits: number | null): string {
  if (minorUnits === null || minorUnits === 0) return 'By quote';
  return `₦${(minorUnits / 100).toLocaleString()}/hr`;
}

export function initials(a: ArtisanSummary): string {
  return `${a.firstName[0] ?? ''}${a.lastName[0] ?? ''}`.toUpperCase();
}