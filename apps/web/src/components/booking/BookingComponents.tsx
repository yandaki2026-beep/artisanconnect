import { ReactNode } from 'react';
import { Badge, Button } from '../ui/index';
import type { BookingStatus } from '../../lib/bookings';

export type BookingActionName = 'accept' | 'reject' | 'cancel' | 'start' | 'complete' | 'dispute';

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

const STATUS_TONE: Record<BookingStatus, Tone> = {
  PENDING: 'warning',
  ACCEPTED: 'brand',
  REJECTED: 'danger',
  IN_PROGRESS: 'brand',
  COMPLETED: 'success',
  DISPUTED: 'danger',
  CANCELLED: 'neutral',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{status.replace('_', ' ')}</Badge>;
}

export function formatMoney(value: number | null): string {
  if (value === null) return '—';
  return `₦${(value / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface TimelineEntry {
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actorRole: 'CUSTOMER' | 'ARTISAN' | 'ADMIN' | null;
  reason: string | null;
  notes: string | null;
  createdAt: string;
}

export function BookingTimeline({ history }: { history: TimelineEntry[] }) {
  return (
    <ol className="space-y-3">
      {history.map((entry, idx) => (
        <li key={idx} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
            {idx < history.length - 1 && <span className="min-h-4 w-px flex-1 bg-gray-200" />}
          </div>
          <div className="pb-2">
            <p className="text-sm font-medium text-ink-900">
              {entry.fromStatus ? `${entry.fromStatus.replace('_', ' ')} → ` : ''}
              {entry.toStatus.replace('_', ' ')}
              <span className="ml-2 text-xs font-normal text-ink-500">{formatDate(entry.createdAt)}</span>
            </p>
            <p className="text-xs text-ink-500">
              by {entry.actorRole ? entry.actorRole.toLowerCase() : 'the system'}
            </p>
            {entry.reason && <p className="mt-1 text-xs text-ink-600">Reason: {entry.reason}</p>}
            {entry.notes && <p className="mt-1 text-xs text-ink-600">{entry.notes}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function BookingActionButtons({
  status,
  actorRole,
  busy,
  onAction,
}: {
  status: BookingStatus;
  actorRole: 'CUSTOMER' | 'ARTISAN';
  busy?: boolean;
  onAction: (action: BookingActionName) => void;
}) {
  const actions: Array<{
    label: string;
    action: BookingActionName;
    variant: 'primary' | 'outline' | 'danger';
  }> = [];

  if (actorRole === 'ARTISAN') {
    if (status === 'PENDING') {
      actions.push({ label: 'Accept', action: 'accept', variant: 'primary' });
      actions.push({ label: 'Reject', action: 'reject', variant: 'danger' });
    }
    if (status === 'ACCEPTED') {
      actions.push({ label: 'Start job', action: 'start', variant: 'primary' });
      actions.push({ label: 'Cancel', action: 'cancel', variant: 'outline' });
    }
    if (status === 'IN_PROGRESS') {
      actions.push({ label: 'Complete', action: 'complete', variant: 'primary' });
      actions.push({ label: 'Dispute', action: 'dispute', variant: 'danger' });
    }
  } else {
    if (status === 'PENDING' || status === 'ACCEPTED') {
      actions.push({ label: 'Cancel booking', action: 'cancel', variant: 'outline' });
    }
    if (status === 'IN_PROGRESS' || status === 'COMPLETED') {
      actions.push({ label: 'Raise dispute', action: 'dispute', variant: 'danger' });
    }
  }

  if (actions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map(({ label, action, variant }) => (
        <Button key={action} size="sm" variant={variant} disabled={busy} onClick={() => onAction(action)}>
          {label}
        </Button>
      ))}
    </div>
  );
}

export function EmptyBookings({ role }: { role: 'CUSTOMER' | 'ARTISAN' }) {
  return (
    <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-ink-500">
      {role === 'CUSTOMER'
        ? 'You have not made any booking requests yet.'
        : 'You have no assigned bookings yet. New requests will appear here.'}
    </div>
  );
}

export function BookingLink({ to, reference }: { to: string; reference: string }) {
  return (
    <a href={to} className="font-medium text-brand-700 hover:underline">
      {reference}
    </a>
  );
}

export type { ReactNode };