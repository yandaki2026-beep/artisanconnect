/**
 * Resolve a storage-relative media URL (e.g. "/media/avatar/<uuid>.png")
 * returned by the API into a URL the browser can fetch from this origin.
 *
 * The API stores public avatar/portfolio URLs relative to its own root and
 * streams them under VITE_API_BASE_URL (i.e. /api/v1/media/...). In local and
 * deployed setups the web origin differs from the API origin, so relative
 * paths must be prefixed with the API base. Absolute URLs (e.g. seeded
 * placeholder images) pass through unchanged.
 */
export function resolveMediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/media/')) {
    const base = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
    if (base) {
      return `${base.replace(/\/$/, '')}${url}`;
    }
    return url;
  }
  return url;
}