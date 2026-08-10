import { Badge } from '../components/ui/index';

const values = [
  {
    title: 'Trust first',
    text: 'Verification and honest reviews keep quality high for everyone.',
  },
  {
    title: 'Supporting Nigerian artisans',
    text: 'We help skilled professionals reach customers and grow their work.',
  },
  {
    title: 'Transparent pricing',
    text: 'Rates are visible up front — no surprises at the end of a job.',
  },
];

export default function AboutPage() {
  return (
    <div className="container-page py-12">
      <div className="max-w-2xl">
        <Badge tone="brand">Our story</Badge>
        <h1 className="mt-3 text-3xl font-bold text-ink-900">
          Connecting Nigeria with its best artisans
        </h1>
        <p className="mt-3 text-ink-600">
          ArtisanConnect is a capstone project created by Mustapha Ibrahim for the 3MTT Nigeria programme. It was built to
          make it easier for people to find and book reliable, verified artisans — from plumbers
          and electricians to carpenters and painters.
        </p>
        <p className="mt-3 text-ink-600">
          Every artisan profile includes ratings, reviews and verified skills, so customers can
          book with confidence and artisans can grow their reputation.
        </p>
      </div>

      <h2 className="mt-12 text-2xl font-bold text-ink-900">What we stand for</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {values.map((v) => (
          <li key={v.title} className="rounded-xl border border-line bg-white p-5 shadow-card">
            <h3 className="font-semibold text-ink-900">{v.title}</h3>
            <p className="mt-1 text-sm text-ink-500">{v.text}</p>
          </li>
        ))}
      </ul>

      <p className="mt-12 text-sm text-ink-400">
        This is a demonstration platform built for academic purposes.
      </p>
    </div>
  );
}