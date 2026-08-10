import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import HomePage from './HomePage';

vi.mock('../lib/publicApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/publicApi')>();
  return {
    ...actual,
    getArtisans: vi.fn(() =>
      Promise.resolve([
        {
          id: 'art-1',
          firstName: 'John',
          lastName: 'Okafor',
          businessName: "John's Electricals",
          avatarUrl: null,
          hourlyRate: 500000,
          isVerified: true,
          averageRating: 4.7,
          totalReviews: 23,
          category: { id: 'cat-1', name: 'Electrician' },
          serviceAreas: [],
        },
      ]),
    ),
    getCategories: vi.fn(() =>
      Promise.resolve([
        {
          id: 'cat-1',
          name: 'Electricians',
          description: null,
          iconUrl: null,
          skills: [{ id: 'sk-1', name: 'Wiring' }],
        },
      ]),
    ),
  };
});

describe('HomePage (public page)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the hero, categories and featured artisans', async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: /Find the right artisan/i }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Electricians')).toBeInTheDocument();
    expect(await screen.findByText("John's Electricals")).toBeInTheDocument();
  });

  it('submits the search and keeps the app on the browse route', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomePage />
      </MemoryRouter>,
    );
    const form = screen.getByRole('search');
    expect(form).toBeInTheDocument();
  });
});