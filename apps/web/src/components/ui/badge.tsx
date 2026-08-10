import { ReactNode } from 'react';

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-50 text-brand-700 border border-brand-100',
  success: 'bg-green-50 text-green-700 border border-green-100',
  warning: 'bg-amber-50 text-amber-700 border border-amber-100',
  danger: 'bg-red-50 text-red-700 border border-red-100',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function VerifiedBadge() {
  return (
    <Badge tone="success">
      <svg
        aria-hidden="true"
        className="h-3 w-3"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M8.6 3.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 0 1.4.6h.8a2 2 0 0 1 2 2v.8c0 .5.2 1 .6 1.4l.6.6a2 2 0 0 1 0 2.8l-.6.6a2 2 0 0 0-.6 1.4v.8a2 2 0 0 1-2 2h-.8a2 2 0 0 0-1.4.6l-.6.6a2 2 0 0 1-2.8 0l-.6-.6a2 2 0 0 0-1.4-.6h-.8a2 2 0 0 1-2-2v-.8c0-.5-.2-1-.6-1.4l-.6-.6a2 2 0 0 1 0-2.8l.6-.6c.4-.4.6-.9.6-1.4v-.8a2 2 0 0 1 2-2h.8c.5 0 1-.2 1.4-.6l.6-.6Z"
          clipRule="evenodd"
        />
        <path
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m9 12.2 2 2 4-4.4"
          fill="none"
        />
      </svg>
      Verified
    </Badge>
  );
}