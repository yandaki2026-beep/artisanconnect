import { useEffect, useState } from 'react';
import { Card, Button } from '../ui/index';
import { StarRating } from './StarRating';
import {
  getArtisanReviews,
  formatReviewDate,
  type ArtisanReviewsResult,
} from '../../lib/reviews';

export function ReviewsSection({ artisanId }: { artisanId: string }) {
  const [data, setData] = useState<ArtisanReviewsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await getArtisanReviews(artisanId, page, 10);
        if (!cancelled) setData(result);
      } catch {
        if (!cancelled) setError('Could not load reviews.');
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [artisanId, page]);

  if (error) {
    return (
      <Card>
        <p className="text-sm text-ink-500">{error}</p>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <div className="h-24 animate-pulse rounded bg-surface" />
      </Card>
    );
  }

  const { summary, reviews } = data;
  const hasReviews = summary.totalReviews > 0;

  return (
    <section aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="mb-3 text-lg font-semibold text-ink-900">
        Reviews
      </h2>

      {!hasReviews ? (
        <Card>
          <p className="text-sm text-ink-500">No reviews yet.</p>
        </Card>
      ) : (
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-ink-900">
                {summary.averageRating.toFixed(1)}
              </p>
              <StarRating rating={summary.averageRating} />
              <p className="mt-1 text-xs text-ink-500">{summary.totalReviews} review(s)</p>
            </div>
            <div className="flex-1 space-y-1">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const count = summary.distribution[star] ?? 0;
                const pct = summary.totalReviews === 0 ? 0 : (count / summary.totalReviews) * 100;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs text-ink-600">
                    <span className="w-6">{star}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded bg-surface">
                      <div
                        className="h-full rounded bg-brand-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-4 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-lg border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StarRating rating={r.rating} />
                    <span className="text-sm font-medium text-ink-900">
                      {r.customer.firstName}
                    </span>
                  </div>
                  <time className="text-xs text-ink-400">{formatReviewDate(r.createdAt)}</time>
                </div>
                {r.comment && <p className="mt-2 text-sm text-ink-700">{r.comment}</p>}
              </article>
            ))}
          </div>

          <div className="mt-4 flex gap-3">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page * 10 >= data.total} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </Card>
      )}
    </section>
  );
}