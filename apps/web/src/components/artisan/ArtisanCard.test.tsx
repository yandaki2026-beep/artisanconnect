import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { ArtisanCard } from './ArtisanCard';
import { ArtisanSummary } from '../../lib/publicApi';

function sampleArtisan(overrides: Partial<ArtisanSummary> = {}): ArtisanSummary {
  return {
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
    serviceAreas: [{ cityId: 'city-1', city: 'Lagos', state: 'Lagos' }],
    ...overrides,
  };
}

function renderCard(artisan: ArtisanSummary) {
  return render(
    <MemoryRouter>
      <ul>
        <ArtisanCard artisan={artisan} />
      </ul>
    </MemoryRouter>,
  );
}

describe('ArtisanCard', () => {
  it('shows the business name, category, rating and reviews', () => {
    renderCard(sampleArtisan());

    expect(screen.getByText("John's Electricals")).toBeInTheDocument();
    expect(screen.getByText('Electrician')).toBeInTheDocument();
    expect(screen.getByLabelText(/Rated 4.7 out of 5/)).toBeInTheDocument();
    expect(screen.getByText(/23 reviews\)\s*$/)).toBeInTheDocument();
  });

  it('shows the verified badge when the artisan is verified', () => {
    renderCard(sampleArtisan({ isVerified: true }));
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('does not show the verified badge for unverified artisans', () => {
    renderCard(sampleArtisan({ isVerified: false }));
    expect(screen.queryByText('Verified')).not.toBeInTheDocument();
  });

  it('formats the hourly rate in naira', () => {
    renderCard(sampleArtisan({ hourlyRate: 350000 }));
    expect(screen.getByText('₦3,500/hr')).toBeInTheDocument();
  });

  it('falls back to the personal name when there is no business name', () => {
    renderCard(sampleArtisan({ businessName: null }));
    expect(screen.getByText('John Okafor')).toBeInTheDocument();
  });

  it('links to the artisan profile page', () => {
    renderCard(sampleArtisan());
    expect(screen.getByRole('link', { name: "John's Electricals" })).toHaveAttribute(
      'href',
      '/artisans/art-1',
    );
  });
});