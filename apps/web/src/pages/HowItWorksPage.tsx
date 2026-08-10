import { Link } from 'react-router-dom';

const steps = [
  {
    title: '1. Create a profile',
    text: 'Sign up as an artisan or customer. Artisans add their trade, skills, areas and portfolio.',
  },
  {
    title: '2. Get verified',
    text: 'Verify your identity and certificates to earn a trusted verified badge on your profile.',
  },
  {
    title: '3. Search and compare',
    text: 'Browse artisans by trade, category or location and compare ratings, reviews and pricing.',
  },
  {
    title: '4. Book a service',
    text: 'Request a booking, agree on timing and pricing, and manage it all from one place.',
  },
  {
    title: '5. Rate your experience',
    text: 'Leave a review after a completed job so the community always knows who to trust.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="container-page py-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-ink-900">How ArtisanConnect works</h1>
        <p className="mt-3 text-ink-500">
          A simple, transparent way to find trusted artisans and book services with confidence.
        </p>
      </div>

      <ol className="mt-10 space-y-6">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white">
              {i + 1}
            </span>
            <div>
              <h2 className="text-lg font-semibold text-ink-900">{step.title}</h2>
              <p className="mt-1 text-ink-600">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row">
        <Link
          to="/register"
          className="rounded-lg bg-brand-600 px-6 py-3 text-center text-sm font-medium text-white hover:bg-brand-700"
        >
          Get started for free
        </Link>
        <Link
          to="/browse"
          className="rounded-lg border border-line px-6 py-3 text-center text-sm font-medium text-ink-700 hover:bg-surface"
        >
          Browse artisans
        </Link>
      </div>
    </div>
  );
}