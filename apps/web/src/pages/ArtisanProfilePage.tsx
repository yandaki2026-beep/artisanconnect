import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getArtisan, formatRate } from '../lib/publicApi';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { Card, Badge, VerifiedBadge, Spinner, ErrorState } from '../components/ui/index';
import { Button } from '../components/ui/button';
import { ReviewsSection } from '../components/review/ReviewsSection';
import { resolveMediaUrl } from '../lib/media';

export default function ArtisanProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const artisan = useAsync(() => getArtisan(id ?? ''), [id]);
  const bookHref = useMemo(
    () => `/app/customer/bookings/new?artisanId=${encodeURIComponent(id ?? '')}`,
    [id]
  );

  return (
    <div className="container-page py-8">
      {artisan.loading && <Spinner />}
      {artisan.error && (
        <ErrorState
          title="Artisan not found"
          description="This profile may have been removed or the link is wrong."
          action={
            <Link
              to="/browse"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Browse artisans
            </Link>
          }
        />
      )}
      {artisan.data && (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div
                aria-hidden="true"
                className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-2xl font-bold text-brand-700"
              >
                {(artisan.data.firstName[0] ?? '').toUpperCase()}
                {(artisan.data.lastName[0] ?? '').toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-ink-900">
                    {artisan.data.businessName || `${artisan.data.firstName} ${artisan.data.lastName}`}
                  </h1>
                  {artisan.data.isVerified && <VerifiedBadge />}
                </div>
                <p className="mt-1 text-ink-500">
                  {artisan.data.category?.name ?? 'Artisan'} • {formatRate(artisan.data.hourlyRate)}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {artisan.data.serviceAreas.map((a) => (
                    <Badge key={a.cityId} tone="brand">
                      {a.city}, {a.state}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-surface px-4 py-3 text-center">
                <p className="text-2xl font-bold text-ink-900">
                  {artisan.data.averageRating.toFixed(1)}
                </p>
                <p className="text-xs text-ink-500">{artisan.data.totalReviews} reviews</p>
              </div>
            </div>
            {user?.role === 'CUSTOMER' && (
              <Link to={bookHref} className="mt-3 inline-block">
                <Button>Request this artisan</Button>
              </Link>
            )}
          </Card>

          {artisan.data.bio && (
            <Card>
              <h2 className="mb-2 text-base font-semibold text-ink-900">About</h2>
              <p className="text-sm text-ink-700">{artisan.data.bio}</p>
            </Card>
          )}

          {artisan.data.skills.length > 0 && (
            <Card>
              <h2 className="mb-3 text-base font-semibold text-ink-900">Skills</h2>
              <div className="flex flex-wrap gap-1">
                {artisan.data.skills.map((s) => (
                  <Badge key={s.id}>{s.name}</Badge>
                ))}
              </div>
            </Card>
          )}

          <ReviewsSection artisanId={artisan.data.id} />

          {artisan.data.portfolio.length > 0 ? (
            <section aria-labelledby="portfolio-heading">
              <h2 id="portfolio-heading" className="mb-3 text-base font-semibold text-ink-900">
                Portfolio
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {artisan.data.portfolio.map((item) => (
                  <li key={item.id}>
                    <figure className="overflow-hidden rounded-xl border border-line">
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={item.title}
                        className="h-40 w-full object-cover"
                        loading="lazy"
                      />
                      <figcaption className="p-3 text-sm font-medium text-ink-900">
                        {item.title}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="text-sm text-ink-400">No portfolio items yet.</p>
          )}
        </div>
      )}
    </div>
  );
}