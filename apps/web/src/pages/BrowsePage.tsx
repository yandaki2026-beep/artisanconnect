import { useEffect, useMemo, useState, FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  searchArtisans,
  getCategories,
  DiscoveryItem,
  DiscoveryParams,
  Category,
} from '../lib/publicApi';
import { useAsync } from '../hooks/useAsync';
import { ArtisanCard } from '../components/artisan/ArtisanCard';
import { Spinner, ErrorState, EmptyState, Button } from '../components/ui/index';
import { LocationSelector } from '../components/location/LocationSelector';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'rating', label: 'Rating' },
  { value: 'reviews', label: 'Most reviewed' },
  { value: 'experience', label: 'Most experienced' },
  { value: 'newest', label: 'Newest' },
] as const;

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: A) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function ArtisanCardAdapter({ item }: { item: DiscoveryItem }) {
  const card = {
    id: item.id,
    firstName: item.firstName,
    lastName: item.lastName,
    businessName: item.businessName,
    avatarUrl: item.avatarUrl,
    hourlyRate: item.hourlyRate,
    isVerified: item.isVerified,
    averageRating: item.averageRating,
    totalReviews: item.totalReviews,
    category: item.category,
    serviceAreas: item.serviceAreas.map((s) => ({
      cityId: s.cityId,
      city: s.city,
      state: s.state,
    })),
  };
  return <ArtisanCard artisan={card} />;
}

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();

  const initial = useMemo(() => {
    const get = (key: string) => params.get(key) ?? '';
    return {
      q: get('q'),
      categoryId: get('categoryId'),
      skillId: get('skillId'),
      stateId: get('stateId'),
      cityId: get('cityId'),
      minRating: get('minRating'),
      verified: get('verified'),
      availability: get('availability'),
      sort: get('sort') || 'relevance',
    };
  }, [params]);

  // Local input state is decoupled from URL to support debouncing.
  const [keyword, setKeyword] = useState(initial.q);

  const cats = useAsync(getCategories, []);

  const filter = useMemo<DiscoveryParams>(
    () => ({
      q: initial.q || undefined,
      categoryId: initial.categoryId || undefined,
      skillId: initial.skillId || undefined,
      stateId: initial.stateId || undefined,
      cityId: initial.cityId || undefined,
      minRating: initial.minRating ? Number(initial.minRating) : undefined,
      verified: initial.verified ? initial.verified === 'true' : undefined,
      availability: (initial.availability as 'AVAILABLE' | 'UNAVAILABLE') || undefined,
      sort: (initial.sort as DiscoveryParams['sort']) ?? 'relevance',
      page: Number(params.get('page') ?? 1),
      limit: 12,
    }),
    [initial, params]
  );

  const results = useAsync(() => searchArtisans(filter), [
    filter.q,
    filter.categoryId,
    filter.skillId,
    filter.stateId,
    filter.cityId,
    filter.minRating,
    filter.verified,
    filter.availability,
    filter.sort,
    filter.page,
  ]);

  const activeFilterCount = useMemo(
    () =>
      [initial.categoryId, initial.skillId, initial.stateId, initial.cityId, initial.minRating, initial.verified, initial.availability].filter(Boolean)
        .length,
    [initial]
  );

  // Keep the keyword input in sync with the URL (e.g. back button, clear).
  useEffect(() => {
    setKeyword(initial.q);
  }, [initial.q]);

  // Debounced keyword pushes back to the URL so searches are shareable and
  // server-side; other filters apply instantly.
  const pushKeyword = useMemo(
    () =>
      debounce((value: string) => {
        const next = new URLSearchParams(params);
        if (value.trim()) next.set('q', value.trim());
        else next.delete('q');
        next.delete('page');
        setParams(next, { replace: true });
      }, 400),
    [params, setParams]
  );

  function onKeywordChange(value: string) {
    setKeyword(value);
    pushKeyword(value);
  }

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }

  function setSort(value: string) {
    const next = new URLSearchParams(params);
    next.set('sort', value);
    next.delete('page');
    setParams(next);
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next);
  }

  function clearAll() {
    setParams(new URLSearchParams());
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    // Force an immediate search on Enter even while debounce is pending.
    const next = new URLSearchParams(params);
    if (keyword.trim()) next.set('q', keyword.trim());
    else next.delete('q');
    next.delete('page');
    setParams(next);
  }

  const selectedCategory = cats.data?.find((c) => c.id === initial.categoryId);
  const selectedSkills = selectedCategory?.skills ?? [];

  const resultData = results.data;

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Find an artisan</h1>
          <p className="mt-1 text-ink-500">
{resultData
            ? `${resultData.pagination.total} artisan${resultData.pagination.total === 1 ? '' : 's'} found`
            : 'Search across verified artisans near you.'}
          </p>
        </div>
        {activeFilterCount > 0 && (
          <Button variant="outline" onClick={clearAll} type="button">
            Clear all filters ({activeFilterCount})
          </Button>
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-6 rounded-xl border border-line bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label htmlFor="browse-q" className="block sm:col-span-2 lg:col-span-1">
            <span className="mb-1 block text-sm font-medium">Search</span>
            <input
              id="browse-q"
              type="search"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="By name, business, skill or trade…"
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            />
          </label>

          <label htmlFor="browse-cat" className="block">
            <span className="mb-1 block text-sm font-medium">Category</span>
            <select
              id="browse-cat"
              value={initial.categoryId}
              onChange={(e) => {
                setFilter('categoryId', e.target.value);
                setFilter('skillId', '');
              }}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            >
              <option value="">All categories</option>
              {cats.data?.map((c: Category) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label htmlFor="browse-skill" className="block">
            <span className="mb-1 block text-sm font-medium">Skill</span>
            <select
              id="browse-skill"
              value={initial.skillId}
              onChange={(e) => setFilter('skillId', e.target.value)}
              disabled={!selectedCategory}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="">{selectedCategory ? 'All skills' : 'Select a category first'}</option>
              {selectedSkills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <div className="block lg:col-span-1">
            <span className="mb-1 block text-sm font-medium">Location</span>
            <LocationSelector
              stateId={initial.stateId}
              cityId={initial.cityId}
              onStateChange={(stateId) => {
                setFilter('stateId', stateId);
                setFilter('cityId', '');
              }}
              onCityChange={(cityId) => setFilter('cityId', cityId)}
              statePlaceholder="All states"
              cityPlaceholder="All cities"
            />
          </div>

          <label htmlFor="browse-min-rating" className="block">
            <span className="mb-1 block text-sm font-medium">Minimum rating</span>
            <select
              id="browse-min-rating"
              value={initial.minRating}
              onChange={(e) => setFilter('minRating', e.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            >
              <option value="">Any rating</option>
              <option value="4.5">4.5+</option>
              <option value="4.0">4.0+</option>
              <option value="3.5">3.5+</option>
              <option value="3.0">3.0+</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label htmlFor="browse-verified" className="block">
              <span className="mb-1 block text-sm font-medium">Verified</span>
              <select
                id="browse-verified"
                value={initial.verified}
                onChange={(e) => setFilter('verified', e.target.value)}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
              >
                <option value="">Any</option>
                <option value="true">Verified only</option>
                <option value="false">Unverified</option>
              </select>
            </label>

            <label htmlFor="browse-availability" className="block">
              <span className="mb-1 block text-sm font-medium">Available</span>
              <select
                id="browse-availability"
                value={initial.availability}
                onChange={(e) => setFilter('availability', e.target.value)}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
              >
                <option value="">Any</option>
                <option value="AVAILABLE">Available now</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-500" aria-live="polite">
            {activeFilterCount > 0 && (
              <span className="font-medium text-ink-700">{activeFilterCount} filter{activeFilterCount === 1 ? '' : 's'} active</span>
            )}
            {results.data?.sortApplied && <span className="ml-2 hidden lg:inline">· {resultData?.sortApplied}</span>}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="browse-sort" className="shrink-0 text-sm font-medium">
              Sort
            </label>
            <select
              id="browse-sort"
              value={initial.sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      {results.loading ? (
        <div className="mt-8 flex justify-center py-16" role="status">
          <Spinner />
          <span className="sr-only">Loading artisans…</span>
        </div>
      ) : results.error ? (
        <div className="mt-8">
          <ErrorState title="Could not load artisans" />
        </div>
      ) : !resultData || resultData.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No artisans match"
            description="Try a different search term, broaden the filters, or clear everything."
            action={
              <Button variant="outline" onClick={clearAll} type="button">
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resultData.items.map((a) => (
              <li key={a.id}>
                <ArtisanCardAdapter item={a} />
              </li>
            ))}
          </ul>

          {resultData.pagination.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                type="button"
                disabled={resultData.pagination.page <= 1}
                onClick={() => goToPage(resultData.pagination.page - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-ink-600" aria-live="polite">
                Page {resultData.pagination.page} of {resultData.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                type="button"
                disabled={!resultData.pagination.hasNextPage}
                onClick={() => goToPage(resultData.pagination.page + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}