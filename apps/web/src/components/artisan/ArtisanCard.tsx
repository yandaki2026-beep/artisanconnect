import { Link } from 'react-router-dom';
import { Card, Badge, VerifiedBadge } from '../ui/index';
import { ArtisanSummary, formatRate, initials } from '../../lib/publicApi';

function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span
      className="inline-flex items-center gap-0.5 text-amber-500"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          className={`h-4 w-4 ${i < full ? 'text-amber-400' : 'text-slate-300'}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M9.05 2.93c.3-.92 1.6-.92 1.9 0l1.07 3.29a1 1 0 0 0 .95.69h3.46c.97 0 1.37 1.24.59 1.81l-2.8 2.03a1 1 0 0 0-.36 1.12l1.07 3.28c.3.92-.75 1.69-1.54 1.12l-2.8-2.03a1 1 0 0 0-1.18 0l-2.8 2.03c-.79.57-1.84-.2-1.54-1.12l1.07-3.28a1 1 0 0 0-.36-1.12L2.98 8.72c-.78-.57-.38-1.81.59-1.81h3.46a1 1 0 0 0 .95-.69l1.07-3.29Z" />
        </svg>
      ))}
    </span>
  );
}

export function ArtisanCard({ artisan }: { artisan: ArtisanSummary }) {
  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-pop">
      <div className="flex items-start gap-4">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700"
          aria-hidden="true"
        >
          {initials(artisan)}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              to={`/artisans/${artisan.id}`}
              className="truncate text-base font-semibold text-ink-900 hover:text-brand-700"
            >
              {artisan.businessName || `${artisan.firstName} ${artisan.lastName}`}
            </Link>
            {artisan.isVerified && <VerifiedBadge />}
          </div>
          <p className="text-sm text-ink-500">{artisan.category?.name ?? 'Artisan'}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Stars rating={artisan.averageRating} />
        <span className="text-sm text-ink-500">
          {artisan.averageRating.toFixed(1)} ({artisan.totalReviews} reviews)
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {artisan.serviceAreas.slice(0, 2).map((a) => (
          <Badge key={a.cityId} tone="neutral">
            {a.city}
          </Badge>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="text-sm font-semibold text-ink-900">{formatRate(artisan.hourlyRate)}</span>
        <Link
          to={`/artisans/${artisan.id}`}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          View profile
        </Link>
      </div>
    </Card>
  );
}