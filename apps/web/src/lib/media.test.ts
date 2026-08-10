import { describe, it, expect, vi, afterEach } from 'vitest';
import { resolveMediaUrl } from './media';

describe('resolveMediaUrl', () => {
  const base = 'http://localhost:4000/api/v1';

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('passes absolute URLs through unchanged', () => {
    expect(resolveMediaUrl('https://placehold.co/600x400')).toBe('https://placehold.co/600x400');
    expect(resolveMediaUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
  });

  it('prefixes storage-relative /media paths with the API base', () => {
    vi.stubEnv('VITE_API_BASE_URL', base);
    expect(resolveMediaUrl('/media/avatar/abc.png')).toBe(`${base}/media/avatar/abc.png`);
    expect(resolveMediaUrl('/media/portfolio/x.jpg')).toBe(`${base}/media/portfolio/x.jpg`);
  });

  it('strips a trailing slash from the API base before prefixing', () => {
    vi.stubEnv('VITE_API_BASE_URL', `${base}/`);
    expect(resolveMediaUrl('/media/avatar/a.png')).toBe(`${base}/media/avatar/a.png`);
  });

  it('returns the relative path unchanged when no API base is configured', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    expect(resolveMediaUrl('/media/avatar/a.png')).toBe('/media/avatar/a.png');
  });

  it('returns undefined for nullish input', () => {
    expect(resolveMediaUrl(null)).toBeUndefined();
    expect(resolveMediaUrl(undefined)).toBeUndefined();
  });
});
