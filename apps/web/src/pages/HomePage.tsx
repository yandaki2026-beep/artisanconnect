import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCategories, getArtisans, Category } from '../lib/publicApi';
import { useAsync } from '../hooks/useAsync';
import { ArtisanCard } from '../components/artisan/ArtisanCard';
import { Spinner, ErrorState, Badge, VerifiedBadge } from '../components/ui/index';

const workflow = [
  {
    title: 'Describe what you need',
    text: 'Tell us the job and your location. We match you with skilled artisans nearby.',
  },
  {
    title: 'Compare trusted professionals',
    text: 'Browse profiles, verified badges, ratings and reviews to pick the right person.',
  },
  {
    title: 'Book and track',
    text: 'Request a booking, agree a time, and follow progress from start to finish.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const cats = useAsync<Category[]>(getCategories, []);
  const artisans = useAsync(getArtisans, []);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    navigate(query.trim() ? `/browse?q=${encodeURIComponent(query.trim())}` : '/browse');
  }

  const featured =
    artisans.data?.filter((a) => a.isVerified).slice(0, 6) ??
    (artisans.data?.slice(0, 6) ?? []);

  return (
    <div>
      {/* Hero + search */}
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="container-page py-16 text-center sm:py-20">
          <Badge tone="brand">Trusted artisans across Nigeria</Badge>
          <h1 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-ink-900 sm:text-5xl">
            Find the right artisan, the right way.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink-500">
            Search verified electricians, plumbers, carpenters and more near you.
          </p>
          <form
            onSubmit={onSearch}
            className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row"
            role="search"
          >
            <label htmlFor="home-search" className="sr-only">
              Search artisans by name or trade
            </label>
            <input
              id="home-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search artisans, e.g. plumber, electrician…"
              className="flex-1 rounded-lg border border-line bg-white px-4 py-3 text-sm shadow-card focus:ring-2 focus:ring-brand-600"
            />
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Categories */}
      <section aria-labelledby="categories-heading" className="border-y border-line bg-surface">
        <div className="container-page py-12">
          <div className="flex items-end justify-between">
            <div>
              <h2 id="categories-heading" className="text-2xl font-bold text-ink-900">
                Browse by category
              </h2>
              <p className="mt-1 text-ink-500">Skilled trades you can book in minutes.</p>
            </div>
            <Link to="/categories" className="text-sm font-medium text-brand-700 hover:underline">
              All categories
            </Link>
          </div>

          {cats.loading && <div className="mt-6"><Spinner /></div>}
          {cats.error && (
            <div className="mt-6">
              <ErrorState title="Could not load categories" />
            </div>
          )}
          {cats.data && (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {cats.data.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/browse?category=${encodeURIComponent(c.name)}`}
                    className="flex items-center gap-3 rounded-xl border border-line bg-white p-4 transition-shadow hover:shadow-card"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700"
                    >
                      {c.name.slice(0, 1)}
                    </span>
                    <span className="text-sm font-semibold text-ink-900">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Featured verified artisans */}
      <section aria-labelledby="featured-heading" className="bg-surface">
        <div className="container-page py-12">
          <div className="flex items-end justify-between">
            <div>
              <h2 id="featured-heading" className="text-2xl font-bold text-ink-900">
                Featured artisans
              </h2>
              <p className="mt-1 text-ink-500">Top-rated, verified professionals.</p>
            </div>
            <Link to="/browse" className="text-sm font-medium text-brand-700 hover:underline">
              See all
            </Link>
          </div>
          {artisans.loading ? (
            <div className="mt-6"><Spinner /></div>
          ) : artisans.error ? (
            <div className="mt-6"><ErrorState title="Could not load artisans" /></div>
          ) : featured.length === 0 ? (
            <p className="mt-6 text-ink-500">No artisans to display yet.</p>
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((a) => (
                <li key={a.id}>
                  <ArtisanCard artisan={a} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Workflow */}
      <section aria-labelledby="workflow-heading" className="bg-white">
        <div className="container-page py-14">
          <h2 id="workflow-heading" className="text-center text-2xl font-bold text-ink-900">
            How ArtisanConnect works
          </h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {workflow.map((step, i) => (
              <li key={step.title} className="text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-ink-900">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-500">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust */}
      <section aria-labelledby="trust-heading" className="bg-surface">
        <div className="container-page gap-8 py-12 sm:flex">
          <div className="flex-1">
            <h2 id="trust-heading" className="text-2xl font-bold text-ink-900">
              Built for trust
            </h2>
            <ul className="mt-4 space-y-3 text-ink-700">
              <li className="flex items-center gap-2">
                <VerifiedBadge />Identity-verified artisans
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="brand">Ratings &amp; reviews</Badge> Real customer feedback
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="success">Transparent pricing</Badge> No hidden fees
              </li>
            </ul>
          </div>
          <div className="mt-8 flex-1 sm:mt-0">
            <h3 className="text-base font-semibold text-ink-900">What artisans say</h3>
            <blockquote className="mt-3 rounded-xl border-l-4 border-brand-600 bg-white p-4 shadow-card">
              <p className="text-ink-700">
                “ArtisanConnect helped me grow my client base. Bookings come to me.”
              </p>
              <footer className="mt-2 text-sm text-ink-500">
                — Demo testimonial, verified artisan
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      {/* Artisan CTA */}
      <section className="bg-brand-600">
        <div className="container-page flex flex-col items-center gap-4 py-14 text-center">
          <h2 className="text-2xl font-bold text-white">Are you an artisan?</h2>
          <p className="max-w-xl text-brand-50">
            Create a profile, get verified and start receiving booking requests today.
          </p>
          <div className="flex gap-3">
            <Link
              to="/register"
              className="rounded-lg bg-white px-6 py-3 text-sm font-medium text-brand-700 hover:bg-brand-50"
            >
              Join as an artisan
            </Link>
            <Link
              to="/how-it-works"
              className="rounded-lg border border-white/40 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700"
            >
              Learn more
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}