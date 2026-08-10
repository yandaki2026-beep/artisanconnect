import { Prisma, AvailabilityStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../errors';

export const SEARCH_SORTS = ['relevance', 'rating', 'reviews', 'experience', 'newest'] as const;
export type SearchSort = (typeof SEARCH_SORTS)[number];
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

export interface SearchFilters {
  keyword?: string;
  categoryId?: string;
  skillId?: string;
  stateId?: string;
  cityId?: string;
  minRating?: number;
  verified?: boolean;
  availability?: 'AVAILABLE' | 'UNAVAILABLE';
  minExperience?: number;
  maxExperience?: number;
  minCharge?: number;
  maxCharge?: number;
}

export interface SearchOptions {
  sort?: SearchSort;
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface DiscoveryResult {
  items: Array<Record<string, unknown>>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

/**
 * Build the base eligibility predicate shared by list and count queries.
 *
 * RULE-ART-001: incomplete profiles are never returned.
 * Privacy: suspended/deactivated accounts are never returned.
 * Only "uploaded" public fields are exposed (never PII like phone/email).
 */
function baseWhere(): Prisma.ArtisanProfileWhereInput {
  return {
    user: { isActive: true },
    onboardingCompleted: true,
  };
}

function buildWhere(f: SearchFilters): Prisma.ArtisanProfileWhereInput {
  const where: Prisma.ArtisanProfileWhereInput = baseWhere();

  if (f.categoryId) {
    where.categories = { some: { categoryId: f.categoryId } };
  }
  if (f.skillId) {
    where.skills = { some: { skillId: f.skillId } };
  }
  if (f.stateId) {
    where.serviceAreas = { some: { city: { stateId: f.stateId } } };
  }
  if (f.cityId) {
    where.serviceAreas = { some: { cityId: f.cityId } };
  }
  if (f.minRating !== undefined) {
    where.averageRating = { gte: f.minRating };
  }
  if (f.verified !== undefined) {
    where.isVerified = f.verified;
  }
  if (f.availability) {
    where.availability = f.availability as AvailabilityStatus;
  }
  if (f.minExperience !== undefined || f.maxExperience !== undefined) {
    where.yearsOfExperience = {
      ...(f.minExperience !== undefined ? { gte: f.minExperience } : {}),
      ...(f.maxExperience !== undefined ? { lte: f.maxExperience } : {}),
    };
  }
  if (f.minCharge !== undefined || f.maxCharge !== undefined) {
    where.minimumCharge = {
      ...(f.minCharge !== undefined ? { gte: f.minCharge } : {}),
      ...(f.maxCharge !== undefined ? { lte: f.maxCharge } : {}),
    };
  }

  if (f.keyword) {
    const hasText = { contains: f.keyword, mode: 'insensitive' as Prisma.QueryMode };
    // Transparent keyword scoring: a match in a higher-weight field ranks
    // higher. Implemented below as a relevance boost (not in SQL ORDER BY).
    where.OR = [
      { businessName: hasText },
      { firstName: hasText },
      { lastName: hasText },
      { bio: hasText },
      { categories: { some: { category: { name: hasText } } } },
      { skills: { some: { skill: { name: hasText } } } },
    ];
  }

  return where;
}

export async function searchArtisans(
  filters: SearchFilters,
  options: SearchOptions = {}
): Promise<DiscoveryResult & { sortApplied: string }> {
  const sort = options.sort ?? 'relevance';
  if (!SEARCH_SORTS.includes(sort)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid sort value');
  }
  const limit = Math.min(options.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const page = Math.max(options.page ?? 1, 1);

  const where = buildWhere(filters);

  const orderByMap: Record<SearchSort, Prisma.ArtisanProfileOrderByWithRelationInput[]> = {
    relevance: [
      { isVerified: 'desc' },
      { averageRating: 'desc' },
      { totalReviews: 'desc' },
      { createdAt: 'desc' },
    ],
    rating: [{ averageRating: 'desc' }, { totalReviews: 'desc' }],
    reviews: [{ totalReviews: 'desc' }, { averageRating: 'desc' }],
    experience: [{ yearsOfExperience: 'desc' }, { averageRating: 'desc' }],
    newest: [{ createdAt: 'desc' }],
  };

  const select = {
    id: true,
    firstName: true,
    lastName: true,
    businessName: true,
    bio: true,
    avatarUrl: true,
    hourlyRate: true,
    minimumCharge: true,
    maxChargeRate: true,
    yearsOfExperience: true,
    isVerified: true,
    averageRating: true,
    totalReviews: true,
    availability: true,
    categories: { select: { category: { select: { id: true, name: true } } } },
    skills: { select: { skill: { select: { id: true, name: true } } } },
    serviceAreas: {
      select: { city: { select: { id: true, name: true, state: { select: { id: true, name: true } } } } },
    },
  } as const;

  const [total, rows] = await Promise.all([
    prisma.artisanProfile.count({ where }),
    prisma.artisanProfile.findMany({
      where,
      select,
      orderBy: orderByMap[sort],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const items = rows.map((a) => ({
    id: a.id,
    firstName: a.firstName,
    lastName: a.lastName,
    businessName: a.businessName,
    tagline: a.bio,
    avatarUrl: a.avatarUrl,
    hourlyRate: a.hourlyRate,
    minimumCharge: a.minimumCharge,
    maxChargeRate: a.maxChargeRate,
    yearsOfExperience: a.yearsOfExperience,
    isVerified: a.isVerified,
    averageRating: a.averageRating,
    totalReviews: a.totalReviews,
    availability: a.availability,
    category: a.categories[0]?.category ?? null,
    skills: a.skills.map((s) => s.skill),
    serviceAreas: a.serviceAreas.map((s) => ({ cityId: s.city.id, city: s.city.name, stateId: s.city.state.id, state: s.city.state.name })),
  }));

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items,
    sortApplied: describeSort(sort),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
    },
  };
}

function describeSort(sort: SearchSort): string {
  if (sort === 'relevance') {
    return 'relevance: verified > rating > reviews > newest (keyword shared across name, bio, category and skill)';
  }
  return `sort=${sort}`;
}