import { ReactNode, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Button,
  Card,
  CardHeader,
  Spinner,
  useToast,
  Field,
  Input,
  Textarea,
  Badge,
  Alert,
} from '../components/ui/index';
import {
  getBookings,
  getBooking,
  transitionBooking,
  type BookingSummary,
  type BookingDetail,
} from '../lib/bookings';
import { submitReview, updateReview } from '../lib/reviews';
import {
  BookingStatusBadge,
  BookingTimeline,
  BookingActionButtons,
  EmptyBookings,
  formatMoney,
  formatDate,
} from '../components/booking/BookingComponents';
import {
  ReviewFormDialog,
  reviewErrorOf,
} from '../components/review/ReviewFormDialog';
import {
  getCustomerDashboard,
  getArtisanDashboard,
  updateCustomerProfile,
  updateArtisanAvailability,
  updateArtisanProfile,
  markNotificationRead,
  markAllNotificationsRead,
  dashboardErrorOf,
  money,
  type NotificationRow,
  type CustomerDashboardData,
  type ArtisanDashboardData,
} from '../lib/dashboardApi';

// ============================================================================
// Shared shell
// ============================================================================

function Dashboard({ title, children }: { title: string; children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between bg-blue-600 px-6 py-4 text-white">
        <h1 className="text-lg font-bold">ArtisanConnect — {title}</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm">
            {user?.email} ({user?.role.toLowerCase()})
          </span>
          <button
            onClick={onLogout}
            className="rounded bg-white/20 px-3 py-1 text-sm hover:bg-white/30"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">{children}</main>
    </div>
  );
}

function Tabs<Id extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: Id; label: string }[];
  active: Id;
  onChange: (id: Id) => void;
}) {
  return (
    <nav className="mb-6 flex gap-1 border-b border-line" aria-label="Dashboard sections">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          aria-current={active === t.id ? 'page' : undefined}
          className={
            active === t.id
              ? 'border-b-2 border-brand-600 px-4 py-2 text-sm font-semibold text-brand-700'
              : 'px-4 py-2 text-sm text-ink-500 hover:text-ink-800'
          }
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-ink-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-500">{hint}</p>}
    </Card>
  );
}

// ============================================================================
// Notifications panel
// ============================================================================

function NotificationsPanel({
  items,
  unreadCount,
  onRefresh,
}: {
  items: NotificationRow[];
  unreadCount: number;
  onRefresh: () => void | Promise<void>;
}) {
  const { toast } = useToast();

  async function markRead(id: string) {
    try {
      await markNotificationRead(id);
      await onRefresh();
    } catch (e) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    }
  }

  async function markAll() {
    try {
      await markAllNotificationsRead();
      await onRefresh();
    } catch (e) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    }
  }

  return (
    <Card>
      <CardHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
        action={
          unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={markAll}>
              Mark all read
            </Button>
          ) : undefined
        }
      />
      {items.length === 0 ? (
        <p className="text-sm text-ink-500">No notifications yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className={`text-sm ${n.isRead ? 'text-ink-600' : 'font-semibold text-ink-900'}`}>
                  {n.title}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">{n.message}</p>
                <p className="mt-0.5 text-xs text-ink-400">{formatDate(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                  Mark read
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ============================================================================
// Bookings list (shared behaviour between customer and artisan)
// ============================================================================

function useBookings(role: 'CUSTOMER' | 'ARTISAN') {
  const [bookings, setBookings] = useState<BookingSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const refresh = useCallback(async () => {
    try {
      const items = await getBookings(role);
      setBookings(items);
      setError(null);
    } catch (e) {
      setError('Could not load bookings.');
      toast({ title: 'Could not load bookings.', variant: 'error' });
    }
  }, [role, toast]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { bookings, error, refresh };
}

function CustomerBookingsPanel() {
  const navigate = useNavigate();
  const { bookings, refresh } = useBookings('CUSTOMER');
  const { toast } = useToast();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, BookingDetail['statusHistory']>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<BookingSummary | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);

  async function toggleDetail(id: string) {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    try {
      const detail = await getBooking('CUSTOMER', id);
      setHistory((h) => ({ ...h, [id]: detail.statusHistory }));
    } catch {
      toast({ title: 'Could not load booking details.', variant: 'error' });
    }
  }

  async function onAction(id: string, action: string) {
    setBusyId(id);
    try {
      await transitionBooking(id, action as never);
      toast({ title: 'Booking updated.', variant: 'success' });
      refresh();
    } catch (e: unknown) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    } finally {
      setBusyId(null);
    }
  }

  async function saveReview(input: { rating: number; comment: string }) {
    if (!reviewTarget) return;
    setReviewBusy(true);
    try {
      if (reviewTarget.review) {
        await updateReview(reviewTarget.review.id, input);
        toast({ title: 'Review updated.', variant: 'success' });
      } else {
        await submitReview(reviewTarget.id, input);
        toast({ title: 'Thanks for your review!', variant: 'success' });
      }
      setReviewTarget(null);
      refresh();
    } catch (e: unknown) {
      toast({ title: reviewErrorOf(e), variant: 'error' });
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink-900">My bookings</h2>
        <Button onClick={() => navigate('/app/customer/bookings/new')}>New booking</Button>
      </div>

      {bookings === null ? (
        <div className="flex items-center justify-center py-16">
          <Spinner />
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-6">
          <EmptyBookings role="CUSTOMER" />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <Card key={b.id}>
              <CardHeader
                title={
                  <div className="flex flex-wrap items-center gap-3">
                    <BookingStatusBadge status={b.status} />
                    <span className="text-sm text-ink-700">
                      {b.artisan?.businessName ?? `${b.artisan?.firstName} ${b.artisan?.lastName}`}
                    </span>
                    <span className="text-xs text-ink-500">{formatDate(b.scheduledStart)}</span>
                  </div>
                }
                subtitle={b.description}
              />
              <div className="px-5 pb-4 text-sm text-ink-600">
                {b.estimatedCost !== null && (
                  <p>Estimated cost: {formatMoney(b.estimatedCost)}</p>
                )}
                {b.address?.city && (
                  <p>
                    {b.address.street}, {b.address.city.name}
                    {b.address.city.state ? `, ${b.address.city.state.name}` : ''}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <BookingActionButtons
                    status={b.status}
                    actorRole="CUSTOMER"
                    busy={busyId === b.id}
                    onAction={(a) => onAction(b.id, a)}
                  />
                  {b.status === 'COMPLETED' && (
                    <Button
                      variant={b.review ? 'outline' : 'secondary'}
                      size="sm"
                      onClick={() => setReviewTarget(b)}
                    >
                      {b.review ? 'Edit review' : 'Write a review'}
                    </Button>
                  )}
                </div>
                <button
                  onClick={() => toggleDetail(b.id)}
                  className="mt-3 text-sm font-medium text-brand-700 hover:underline"
                >
                  {expanded === b.id ? 'Hide history' : 'Show history'}
                </button>
                {expanded === b.id && history[b.id] && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-4">
                    <BookingTimeline history={history[b.id]} />
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <ReviewFormDialog
        open={reviewTarget !== null}
        title={reviewTarget?.review ? 'Edit your review' : 'Write a review'}
        mode={reviewTarget?.review ? 'edit' : 'create'}
        initialRating={reviewTarget?.review?.rating ?? 5}
        initialComment={''}
        busy={reviewBusy}
        onSubmit={saveReview}
        onClose={() => setReviewTarget(null)}
      />
    </>
  );
}

function ArtisanBookingsPanel() {
  const { bookings, refresh } = useBookings('ARTISAN');
  const { toast } = useToast();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, BookingDetail['statusHistory']>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleDetail(id: string) {
    if (expanded === id) {
      setExpanded(null);
      return;
    }
    setExpanded(id);
    try {
      const detail = await getBooking('ARTISAN', id);
      setHistory((h) => ({ ...h, [id]: detail.statusHistory }));
    } catch {
      toast({ title: 'Could not load booking details.', variant: 'error' });
    }
  }

  async function onAction(id: string, action: string) {
    setBusyId(id);
    try {
      await transitionBooking(id, action as never);
      toast({ title: 'Booking updated.', variant: 'success' });
      refresh();
    } catch (e: unknown) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink-900">Assigned bookings</h2>
      </div>
      {bookings === null ? (
        <div className="flex items-center justify-center py-16">
          <Spinner />
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-6">
          <EmptyBookings role="ARTISAN" />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <Card key={b.id}>
              <CardHeader
                title={
                  <div className="flex flex-wrap items-center gap-3">
                    <BookingStatusBadge status={b.status} />
                    <strong className="text-sm text-ink-900">{b.reference}</strong>
                    <span className="text-xs text-ink-500">{formatDate(b.scheduledStart)}</span>
                  </div>
                }
                subtitle={`${b.customer?.firstName ?? ''} ${b.customer?.lastName ?? ''} — ${b.description}`}
              />
              <div className="px-5 pb-4 text-sm text-ink-600">
                {b.estimatedCost !== null && <span>Estimated: {formatMoney(b.estimatedCost)}</span>}
                {b.finalCost !== null && <p>Final: {formatMoney(b.finalCost)}</p>}
                {b.address?.street && (
                  <p>
                    {b.address.street}, {b.address.city?.name}
                    {b.address.city?.state ? `, ${b.address.city.state.name}` : ''}
                  </p>
                )}
                <div className="mt-3">
                  <BookingActionButtons
                    status={b.status}
                    actorRole="ARTISAN"
                    busy={busyId === b.id}
                    onAction={(a) => onAction(b.id, a)}
                  />
                </div>
                <button
                  onClick={() => toggleDetail(b.id)}
                  className="mt-3 text-sm font-medium text-brand-700 hover:underline"
                >
                  {expanded === b.id ? 'Hide history' : 'Show history'}
                </button>
                {expanded === b.id && history[b.id] && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-4">
                    <BookingTimeline history={history[b.id]} />
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

// ============================================================================
// Customer dashboard
// ============================================================================

function CustomerOverview({
  summary,
  onRefresh,
  goBookings,
  onCreate,
}: {
  summary: CustomerDashboardData | null;
  onRefresh: () => void | Promise<void>;
  goBookings: () => void;
  onCreate: () => void;
}) {
  if (!summary) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }
  const s = summary.stats;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <MetricCard label="Bookings" value={s.totalBookings} />
        <MetricCard label="Pending" value={s.pending} />
        <MetricCard label="Upcoming" value={s.upcoming} />
        <MetricCard label="In progress" value={s.inProgress} />
        <MetricCard label="Completed" value={s.completed} />
        <MetricCard label="Cancelled / rejected" value={s.cancelled} />
        <MetricCard label="Disputed" value={s.disputed} />
        <MetricCard
          label="Review reminders"
          value={s.reviewReminders}
          hint={s.reviewReminders > 0 ? 'Completed work awaiting your feedback' : undefined}
        />
      </div>

      {s.reviewReminders > 0 && (
        <Alert tone="info">
          You have {s.reviewReminders} completed booking{s.reviewReminders > 1 ? 's' : ''} awaiting
          your review.{' '}
          <button onClick={goBookings} className="font-medium text-brand-700 underline">
            Review now
          </button>
        </Alert>
      )}

      <NotificationsPanel
        items={summary.notifications}
        unreadCount={summary.unreadCount}
        onRefresh={onRefresh}
      />

      <Card>
        <CardHeader
          title="Recent bookings"
          subtitle={s.totalBookings > 0 ? 'Your latest bookings' : 'Start your first booking'}
          action={
            <Button variant="outline" size="sm" onClick={onCreate}>
              New booking
            </Button>
          }
        />
        {summary.recentBookings.length === 0 ? (
          <p className="text-sm text-ink-500">No bookings yet. Find an artisan to get started.</p>
        ) : (
          <ul className="divide-y divide-line">
            {summary.recentBookings.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium text-ink-900">{b.reference}</p>
                  <p className="text-xs text-ink-500">{formatDate(b.scheduledStart)}</p>
                </div>
                <BookingStatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function CustomerProfilePanel({
  summary,
  onSaved,
  goVerify,
}: {
  summary: CustomerDashboardData | null;
  onSaved: () => void | Promise<void>;
  goVerify: () => void;
}) {
  const { toast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (summary) {
      setFirstName(summary.profile.firstName);
      setLastName(summary.profile.lastName);
      setPhone(summary.profile.phone ?? '');
    }
  }, [summary]);

  if (!summary) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  async function submit() {
    setBusy(true);
    try {
      await updateCustomerProfile({ firstName, lastName, phone: phone || null });
      toast({ title: 'Profile updated.', variant: 'success' });
      await onSaved();
    } catch (e) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Account" />
        <p className="text-sm text-ink-600">
          {summary.profile.email}{' '}
          {summary.profile.isEmailVerified ? (
            <Badge tone="success">Verified</Badge>
          ) : (
            <Badge tone="warning">Email not verified</Badge>
          )}
        </p>
        {!summary.profile.isEmailVerified && (
          <p className="mt-2 text-xs text-ink-500">
            Verify your email to secure your account and receive booking update emails.
          </p>
        )}
      </Card>

      <Card>
        <CardHeader title="Personal details" />
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="c-first">
              <Input
                id="c-first"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </Field>
            <Field label="Last name" htmlFor="c-last">
              <Input
                id="c-last"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Phone" hint="Used for booking communication" htmlFor="c-phone">
            <Input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Button onClick={submit} disabled={busy}>
              Save changes
            </Button>
            <Button variant="ghost" onClick={goVerify}>
              Verify email
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function CustomerDashboard() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'bookings' | 'profile'>('overview');
  const [summary, setSummary] = useState<CustomerDashboardData | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await getCustomerDashboard());
      setSummaryError(null);
    } catch (e) {
      setSummaryError(dashboardErrorOf(e));
      toast({ title: 'Could not load your dashboard.', variant: 'error' });
    }
  }, [toast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <Dashboard title="Customer Dashboard">
      <Tabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'bookings', label: 'Bookings' },
          { id: 'profile', label: 'Profile' },
        ]}
        active={tab}
        onChange={(t) => setTab(t)}
      />

      {summaryError && <Alert tone="danger">{summaryError}</Alert>}

      {tab === 'overview' && (
        <CustomerOverview
          summary={summary}
          onRefresh={loadSummary}
          goBookings={() => setTab('bookings')}
          onCreate={() => navigate('/app/customer/bookings/new')}
        />
      )}
      {tab === 'bookings' && <CustomerBookingsPanel />}
      {tab === 'profile' && (
        <CustomerProfilePanel
          summary={summary}
          onSaved={loadSummary}
          goVerify={() => toast({ title: 'Email verification link sent.', variant: 'success' })}
        />
      )}
    </Dashboard>
  );
}

// ============================================================================
// Artisan dashboard
// ============================================================================

const VERIFICATION_LABEL: Record<string, { label: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }> = {
  NOT_SUBMITTED: { label: 'Not submitted', tone: 'neutral' },
  PENDING: { label: 'Pending review', tone: 'warning' },
  APPROVED: { label: 'Verified', tone: 'success' },
  REJECTED: { label: 'Needs resubmission', tone: 'danger' },
};

function ArtisanOverview({
  summary,
  onRefresh,
}: {
  summary: ArtisanDashboardData | null;
  onRefresh: () => void | Promise<void>;
}) {
  const { toast } = useToast();
  const [busyAvailability, setBusyAvailability] = useState(false);

  if (!summary) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }
  const p = summary.profile;
  const s = summary.stats;
  const v = VERIFICATION_LABEL[p.verificationStatus] ?? VERIFICATION_LABEL.NOT_SUBMITTED;

  async function toggleAvailability() {
    const next = p.availability === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE';
    setBusyAvailability(true);
    try {
      await updateArtisanAvailability(next);
      toast({ title: appearanceMessage(next), variant: 'success' });
      await onRefresh();
    } catch (e) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    } finally {
      setBusyAvailability(false);
    }
  }

  function appearanceMessage(next: 'AVAILABLE' | 'UNAVAILABLE') {
    return next === 'AVAILABLE' ? 'You are now accepting new bookings.' : 'You are now unavailable for new bookings.';
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <MetricCard label="Pending queue" value={s.pendingQueue} />
        <MetricCard label="Awaiting start" value={s.upcoming} />
        <MetricCard label="In progress" value={s.inProgress} />
        <MetricCard label="Completed" value={s.completed} />
        <MetricCard label="Total bookings" value={s.totalBookings} />
        <MetricCard label="Total earnings" value={money(s.totalEarnings)} hint="Completed jobs" />
        <MetricCard label="Average rating" value={s.averageRating.toFixed(1)} hint={`${s.totalReviews} reviews`} />
        <MetricCard label="Portfolio items" value={s.portfolioCount} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                Availability <Badge tone={p.availability === 'AVAILABLE' ? 'success' : 'neutral'}>{p.availability}</Badge>
              </span>
            }
            subtitle="Control whether you accept new booking requests"
            action={
              <Button
                variant={p.availability === 'AVAILABLE' ? 'outline' : 'secondary'}
                size="sm"
                disabled={busyAvailability}
                onClick={toggleAvailability}
              >
                {p.availability === 'AVAILABLE' ? 'Go unavailable' : 'Go available'}
              </Button>
            }
          />
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">Business</dt>
              <dd className="font-medium text-ink-900">{p.businessName ?? 'Not set'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Hourly rate</dt>
              <dd className="font-medium text-ink-900">{money(p.hourlyRate)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Minimum charge</dt>
              <dd className="font-medium text-ink-900">{money(p.minimumCharge)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Email</dt>
              <dd className="font-medium text-ink-900">{p.email}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                Verification <Badge tone={v.tone}>{v.label}</Badge>
              </span>
            }
            subtitle={
              p.verificationStatus === 'APPROVED'
                ? 'Your identity documents are verified'
                : 'Verified artisans appear to more customers'
            }
          />
          {summary.completeness.completed < summary.completeness.total && (
            <>
              <p className="mb-2 text-sm text-ink-500">
                Profile completeness: {summary.completeness.completed}/{summary.completeness.total}
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-brand-600"
                  style={{ width: `${(summary.completeness.completed / summary.completeness.total) * 100}%` }}
                />
              </div>
            </>
          )}
          {p.onboardingCompleted ? (
            <p className="mt-3 text-sm text-green-700">
              Onboarding complete — you can accept bookings.
            </p>
          ) : (
            <p className="mt-3 text-sm text-amber-700">
              Complete onboarding (business identity, pricing, categories, skills and service areas)
              to start accepting bookings.
            </p>
          )}
        </Card>
      </div>

      <NotificationsPanel
        items={summary.notifications}
        unreadCount={summary.unreadCount}
        onRefresh={onRefresh}
      />
    </div>
  );
}

function ArtisanProfilePanel({
  summary,
  onSaved,
}: {
  summary: ArtisanDashboardData | null;
  onSaved: () => void | Promise<void>;
}) {
  const { toast } = useToast();
  const [businessName, setBusinessName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [minimumCharge, setMinimumCharge] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (summary) {
      setBusinessName(summary.profile.businessName ?? '');
      setBio('');
      setPhone(summary.profile.phone ?? '');
      setHourlyRate(summary.profile.hourlyRate != null ? String(summary.profile.hourlyRate / 100) : '');
      setMinimumCharge(summary.profile.minimumCharge != null ? String(summary.profile.minimumCharge / 100) : '');
    }
  }, [summary]);

  if (!summary) {
    return (
      <div className="flex items-center justify-center py-16">
        <Spinner />
      </div>
    );
  }

  async function submit() {
    setBusy(true);
    try {
      await updateArtisanProfile({
        businessName: businessName || undefined,
        bio: bio || undefined,
        phone: phone || null,
        hourlyRate: hourlyRate ? Math.round(parseFloat(hourlyRate) * 100) : undefined,
        minimumCharge: minimumCharge ? Math.round(parseFloat(minimumCharge) * 100) : undefined,
      });
      toast({ title: 'Profile updated.', variant: 'success' });
      await onSaved();
    } catch (e) {
      toast({ title: dashboardErrorOf(e), variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Business details" />
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Business name" htmlFor="a-business">
              <Input
                id="a-business"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </Field>
            <Field label="Phone" htmlFor="a-phone">
              <Input id="a-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          </div>
          <Field label="Bio" htmlFor="a-bio">
            <Textarea id="a-bio" value={bio} onChange={(e) => setBio(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Hourly rate (₦)" htmlFor="a-hourly">
              <Input
                id="a-hourly"
                type="number"
                min={0}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
              />
            </Field>
            <Field label="Minimum charge (₦)" htmlFor="a-min">
              <Input
                id="a-min"
                type="number"
                min={0}
                value={minimumCharge}
                onChange={(e) => setMinimumCharge(e.target.value)}
              />
            </Field>
          </div>
          <Button onClick={submit} disabled={busy}>
            Save changes
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function ArtisanDashboard() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'overview' | 'bookings' | 'profile'>('overview');
  const [summary, setSummary] = useState<ArtisanDashboardData | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await getArtisanDashboard());
      setSummaryError(null);
    } catch (e) {
      setSummaryError(dashboardErrorOf(e));
      toast({ title: 'Could not load your dashboard.', variant: 'error' });
    }
  }, [toast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <Dashboard title="Artisan Dashboard">
      <Tabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'bookings', label: 'Bookings' },
          { id: 'profile', label: 'Profile' },
        ]}
        active={tab}
        onChange={(t) => setTab(t)}
      />

      {summaryError && <Alert tone="danger">{summaryError}</Alert>}

      {tab === 'overview' && <ArtisanOverview summary={summary} onRefresh={loadSummary} />}
      {tab === 'bookings' && <ArtisanBookingsPanel />}
      {tab === 'profile' && <ArtisanProfilePanel summary={summary} onSaved={loadSummary} />}
    </Dashboard>
  );
}