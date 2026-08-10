import { api } from './api';

export type PublicReview = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  customer: { firstName: string };
};

export type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
};

export interface ArtisanReviewsResult {
  summary: ReviewSummary;
  reviews: PublicReview[];
  total: number;
  page: number;
  pageSize: number;
}

export async function getArtisanReviews(
  artisanId: string,
  page = 1,
  pageSize = 10
): Promise<ArtisanReviewsResult> {
  const res = await api.get<{ data: ArtisanReviewsResult }>(
    `/artisans/${artisanId}/reviews?page=${page}&pageSize=${pageSize}`
  );
  return res.data.data;
}

export interface ReviewInput {
  rating: number;
  comment: string;
}

export async function submitReview(bookingId: string, input: ReviewInput) {
  const res = await api.post<{ data: { review: unknown } }>('/reviews', { bookingId, ...input });
  return res.data.data.review;
}

export async function updateReview(reviewId: string, input: ReviewInput) {
  const res = await api.put<{ data: { review: unknown } }>(`/reviews/${reviewId}`, input);
  return res.data.data.review;
}

export function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Renders "★★★★☆"-style stars for a numeric rating. */
export function starString(rating: number): string {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  return '★'.repeat(clamped) + '☆'.repeat(5 - clamped);
}