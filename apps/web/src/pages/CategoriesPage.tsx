import { Link } from 'react-router-dom';
import { getCategories } from '../lib/publicApi';
import { useAsync } from '../hooks/useAsync';
import { Card, Badge, Spinner, ErrorState } from '../components/ui/index';

export default function CategoriesPage() {
  const cats = useAsync(getCategories, []);
  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-bold text-ink-900">Browse by category</h1>
      <p className="mt-1 text-ink-500">Each category includes the skills our artisans offer.</p>

      {cats.loading ? (
        <div className="mt-8"><Spinner /></div>
      ) : cats.error ? (
        <div className="mt-8"><ErrorState title="Could not load categories" /></div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cats.data?.map((c) => (
            <li key={c.id}>
              <Card className="h-full">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-ink-900">{c.name}</h2>
                  <Link
                    to={`/browse?category=${encodeURIComponent(c.name)}`}
                    className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
                  >
                    View artisans
                  </Link>
                </div>
                {c.description && <p className="mt-2 text-sm text-ink-500">{c.description}</p>}
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.skills.map((s) => (
                    <Badge key={s.id} tone="neutral">
                      {s.name}
                    </Badge>
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}