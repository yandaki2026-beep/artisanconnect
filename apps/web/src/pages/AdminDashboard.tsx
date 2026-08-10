import { ReactNode, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Button,
  Card,
  CardHeader,
  Spinner,
  Table,
  TableRow,
  Input,
  Select,
  Textarea,
  Dialog,
  Field,
  useToast,
  Badge,
} from '../components/ui/index';
import {
  getUsers,
  setUserActive,
  getReviews,
  hideReview,
  unhideReview,
  getCategories,
  createCategory,
  updateCategory,
  createSkill,
  updateSkill,
  getAudit,
  getStats,
  getSettings,
  updateSetting,
  getVerifications,
  getVerificationDetail,
  approveVerification,
  rejectVerification,
  adminErrorOf,
  type AdminUser,
  type AdminCategory,
  type AdminReview,
  type AuditEntry,
  type AdminStats,
  type AdminVerificationRequest,
  type AdminVerificationDetail,
  type VerificationStatus,
} from '../lib/adminApi';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'verifications', label: 'Verifications' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'categories', label: 'Categories' },
  { id: 'audit', label: 'Audit log' },
  { id: 'settings', label: 'Settings' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function AdminShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between bg-blue-600 px-6 py-4 text-white">
        <h1 className="text-lg font-bold">ArtisanConnect — Admin</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm">{user?.email} (admin)</span>
          <button onClick={onLogout} className="rounded bg-white/20 px-3 py-1 text-sm hover:bg-white/30">
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">{children}</main>
    </div>
  );
}

function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-sm text-ink-500">Page {page} of {totalPages}</span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  );
}

function OverviewTab() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  useEffect(() => {
    getStats().then(setStats).catch(() => undefined);
  }, []);
  if (!stats) return <div className="py-16 text-center"><Spinner /></div>;
  const cards = [
    { label: 'Total users', value: stats.users },
    { label: 'Customers', value: stats.customers },
    { label: 'Artisans', value: stats.artisans },
    { label: 'Admins', value: stats.admins },
    { label: 'Bookings', value: stats.bookings },
    { label: 'Reviews', value: stats.reviews },
    { label: 'Pending verifications', value: stats.pendingVerifications },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {cards.map((c) => (
        <Card key={c.label}>
          <p className="text-3xl font-bold text-ink-900">{c.value}</p>
          <p className="mt-1 text-sm text-ink-500">{c.label}</p>
        </Card>
      ))}
    </div>
  );
}

function userDisplayName(u: AdminUser): string {
  if (u.artisanProfile?.businessName) return u.artisanProfile.businessName;
  const cp = u.customerProfile;
  const ap = u.artisanProfile;
  const first = cp?.firstName ?? ap?.firstName ?? '';
  const last = cp?.lastName ?? ap?.lastName ?? '';
  return `${first} ${last}`.trim() || u.email;
}

function UsersTab() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const result = await getUsers({ role: role || undefined, status: status || undefined, search: search || undefined, page });
      setUsers(result.users);
      setTotal(result.total);
    } catch (e) {
      toast({ title: adminErrorOf(e), variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [page]);

  async function onToggleActive(u: AdminUser) {
    setBusyId(u.id);
    try {
      await setUserActive(u.id, !u.isActive);
      toast({ title: u.isActive ? 'User suspended.' : 'User reactivated.', variant: 'success' });
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusyId(null);
    }
  }

  function applyFilters() {
    setPage(1);
    load();
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-28">
            <Field label="Role">
              <Select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">All</option>
                <option value="CUSTOMER">Customer</option>
                <option value="ARTISAN">Artisan</option>
                <option value="ADMIN">Admin</option>
              </Select>
            </Field>
          </div>
          <div className="w-32">
            <Field label="Status">
              <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </Select>
            </Field>
          </div>
          <div className="w-64">
            <Field label="Search">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="email or name" />
            </Field>
          </div>
          <Button variant="secondary" onClick={applyFilters}>Apply</Button>
        </div>
      </Card>
      {loading ? (
        <div className="py-16 text-center"><Spinner /></div>
      ) : (
        <Card>
          <Table headers={['User', 'Role', 'Status', 'Verified', 'Created', 'Actions']}>
            {users.map((u) => (
              <TableRow
                key={u.id}
                cells={[
                  <div key="u">
                    <p className="font-medium">{userDisplayName(u)}</p>
                    <p className="text-xs text-ink-400">{u.email}</p>
                  </div>,
                  <Badge key="r" tone={u.role === 'ADMIN' ? 'danger' : u.role === 'ARTISAN' ? 'brand' : 'neutral'}>{u.role}</Badge>,
                  <Badge key="s" tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Suspended'}</Badge>,
                  <span key="v">{u.isEmailVerified ? 'Verified' : 'Unverified'}</span>,
                  <span key="c">{new Date(u.createdAt).toLocaleDateString()}</span>,
                  <Button
                    key="a"
                    size="sm"
                    variant={u.isActive ? 'danger' : 'secondary'}
                    disabled={busyId === u.id || u.role === 'ADMIN'}
                    onClick={() => onToggleActive(u)}
                  >
                    {busyId === u.id ? '...' : u.isActive ? 'Suspend' : 'Reactivate'}
                  </Button>,
                ]}
              />
            ))}
          </Table>
          <Pagination page={page} totalPages={Math.ceil(total / 10)} onPage={setPage} />
        </Card>
      )}
    </div>
  );
}

function ReviewsTab() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hideTarget, setHideTarget] = useState<AdminReview | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const result = await getReviews({
        isHidden: filter === 'hidden' ? true : filter === 'visible' ? false : undefined,
        page,
      });
      setReviews(result.reviews);
      setTotal(result.total);
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [page, filter]);

  async function confirmHide() {
    if (!hideTarget) return;
    setBusy(true);
    try {
      await hideReview(hideTarget.id, reason);
      toast({ title: 'Review hidden.', variant: 'success' });
      setHideTarget(null);
      setReason('');
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function onUnhide(reviewId: string) {
    try {
      await unhideReview(reviewId);
      toast({ title: 'Review restored.', variant: 'success' });
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-44">
          <Field label="Filter">
            <Select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
              <option value="">All</option>
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
            </Select>
          </Field>
        </div>
      </div>
      {loading ? (
        <div className="py-16 text-center"><Spinner /></div>
      ) : (
        <Card>
          <Table headers={['Customer', 'Rating', 'Comment', 'Artisan', 'Status', 'Actions']}>
            {reviews.map((r) => (
              <TableRow
                key={r.id}
                cells={[
                  <span key="c">{r.customer.firstName} {r.customer.lastName}</span>,
                  <span key="rating">{'★'.repeat(r.rating)}</span>,
                  <div key="com" className="max-w-sm">
                    <p>{r.comment ?? '—'}</p>
                    {r.hiddenReason && <p className="mt-1 text-xs text-ink-400">Reason: {r.hiddenReason}</p>}
                  </div>,
                  <span key="art">{r.artisan.businessName ?? `${r.artisan.firstName} ${r.artisan.lastName}`}</span>,
                  <Badge key="st" tone={r.isHidden ? 'danger' : 'success'}>{r.isHidden ? 'Hidden' : 'Visible'}</Badge>,
                  <div key="act" className="flex gap-2">
                    {r.isHidden ? (
                      <Button size="sm" variant="outline" onClick={() => onUnhide(r.id)}>Restore</Button>
                    ) : (
                      <Button size="sm" variant="danger" onClick={() => setHideTarget(r)}>Hide</Button>
                    )}
                  </div>,
                ]}
              />
            ))}
          </Table>
          <Pagination page={page} totalPages={Math.ceil(total / 10)} onPage={setPage} />
        </Card>
      )}

      <Dialog open={hideTarget !== null} onClose={() => setHideTarget(null)} title="Hide review">
        <div className="space-y-4">
          <Field label="Reason for hiding" hint="This is recorded in the audit log and shown to moderators.">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Harassment, spam, off-topic" />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setHideTarget(null)}>Cancel</Button>
            <Button variant="danger" disabled={busy || reason.trim().length < 3} onClick={confirmHide}>
              {busy ? 'Hiding...' : 'Hide review'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

const DOC_TYPE_LABELS: Record<string, string> = {
  ID_CARD: 'ID card',
  PASSPORT: 'Passport',
  CERTIFICATE: 'Certificate',
  UTILITY_BILL: 'Utility bill',
};

const STATUS_META: Record<VerificationStatus, { label: string; tone: 'warning' | 'success' | 'danger' }> = {
  PENDING: { label: 'Pending', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

export function VerificationsTab() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<AdminVerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<VerificationStatus | ''>('PENDING');
  const [detail, setDetail] = useState<AdminVerificationDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<{ id: string } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setRequests(await getVerifications(status || undefined));
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [status]);

  async function openDetail(r: AdminVerificationRequest) {
    setLoadingDetail(true);
    setDetail(null);
    try {
      setDetail(await getVerificationDetail(r.id));
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setLoadingDetail(false);
    }
  }

  async function onApprove(id: string) {
    setBusy(true);
    try {
      await approveVerification(id);
      toast({ title: 'Verification approved. The artisan is now verified.', variant: 'success' });
      setDetail(null);
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function confirmReject() {
    if (!rejectTarget) return;
    setBusy(true);
    try {
      await rejectVerification(rejectTarget.id, reason.trim());
      toast({ title: 'Verification rejected.', variant: 'success' });
      setRejectTarget(null);
      setReason('');
      setDetail(null);
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const detailName = detail
    ? detail.artisan.businessName ?? `${detail.artisan.firstName} ${detail.artisan.lastName}`
    : '';

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-44">
          <Field label="Verification status" htmlFor="verification-status-filter">
            <Select
              id="verification-status-filter"
              value={status}
              onChange={(e) => setStatus(e.target.value as VerificationStatus | '')}
            >
              <option value="PENDING">Pending</option>
              <option value="">All</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </Select>
          </Field>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center"><Spinner /></div>
      ) : requests.length === 0 ? (
        <Card>
          <p className="px-5 py-10 text-center text-ink-500">
            No verification requests{status ? ` with status “${STATUS_META[status].label}”` : ''}.
          </p>
        </Card>
      ) : (
        <Card>
          <Table headers={['Artisan', 'Submitted', 'Documents', 'Status', 'Actions']}>
            {requests.map((r) => {
              const meta = STATUS_META[r.status];
              const name = r.artisan.businessName ?? `${r.artisan.firstName} ${r.artisan.lastName}`;
              return (
                <TableRow
                  key={r.id}
                  cells={[
                    <div key="n">
                      <p className="font-medium">{name}</p>
                      <p className="text-xs text-ink-400">{r.artisan.firstName} {r.artisan.lastName}</p>
                    </div>,
                    <span key="d">{new Date(r.createdAt).toLocaleDateString()}</span>,
                    <span key="c">{r._count.documents}</span>,
                    <Badge key="s" tone={meta.tone}>{meta.label}</Badge>,
                    <div key="act" className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openDetail(r)}>Inspect</Button>
                      {r.status === 'PENDING' && (
                        <>
                          <Button size="sm" variant="secondary" disabled={busy} onClick={() => onApprove(r.id)}>
                            Approve
                          </Button>
                          <Button size="sm" variant="danger" disabled={busy} onClick={() => setRejectTarget({ id: r.id })}>
                            Reject
                          </Button>
                        </>
                      )}
                    </div>,
                  ]}
                />
              );
            })}
          </Table>
        </Card>
      )}

      <Dialog open={detail !== null} onClose={() => setDetail(null)} title="Verification request">
        {loadingDetail ? (
          <div className="py-8 text-center"><Spinner /></div>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-base font-semibold text-ink-900">{detailName}</p>
                <p className="text-sm text-ink-500">{detail.artisan.user.email}</p>
                {detail.artisan.bio && <p className="mt-1 text-sm text-ink-600">{detail.artisan.bio}</p>}
              </div>
              <Badge tone={STATUS_META[detail.status].tone}>{STATUS_META[detail.status].label}</Badge>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-ink-500">Service areas</dt>
                <dd className="text-ink-900">
                  {detail.artisan.serviceAreas.length
                    ? detail.artisan.serviceAreas
                        .map((sa) => `${sa.city.name}, ${sa.city.state.name}`)
                        .join(', ')
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Categories</dt>
                <dd className="text-ink-900">
                  {detail.artisan.categories.length
                    ? detail.artisan.categories.map((c) => c.category.name).join(', ')
                    : '—'}
                </dd>
              </div>
              {detail.artisan.yearsOfExperience != null && (
                <div>
                  <dt className="text-xs text-ink-500">Years of experience</dt>
                  <dd className="text-ink-900">{detail.artisan.yearsOfExperience}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-ink-500">Completed bookings</dt>
                <dd className="text-ink-900">{detail.artisan.bookings.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Average rating</dt>
                <dd className="text-ink-900">{detail.artisan.totalReviews ? detail.artisan.averageRating.toFixed(1) : 'No rating yet'}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Submitted</dt>
                <dd className="text-ink-900">{new Date(detail.createdAt).toLocaleString()}</dd>
              </div>
            </dl>

            <div>
              <p className="mb-2 text-xs text-ink-500">Submitted documents</p>
              {detail.documents.length ? (
                <ul className="space-y-1">
                  {detail.documents.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                      <span className="text-ink-900">{DOC_TYPE_LABELS[doc.type] ?? doc.type}</span>
                      <a
                        className="text-brand-600 hover:underline"
                        href={doc.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        View
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-500">No documents attached.</p>
              )}
            </div>

            {detail.reviewerNotes && (
              <div className="rounded-lg bg-surface px-3 py-2 text-sm text-ink-700">
                <span className="font-medium">Reviewer notes:</span> {detail.reviewerNotes}
              </div>
            )}

            {detail.status === 'PENDING' && (
              <div className="flex justify-end gap-3 border-t border-line pt-4">
                <Button variant="danger" disabled={busy} onClick={() => setRejectTarget({ id: detail.id })}>
                  Reject
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => onApprove(detail.id)}>
                  Approve
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </Dialog>

      <Dialog open={rejectTarget !== null} onClose={() => setRejectTarget(null)} title="Reject verification">
        <div className="space-y-4">
          <Field
            label="Reason for rejection"
            htmlFor="rejection-reason"
            hint="This is required, recorded in the audit log and communicated to the artisan."
          >
            <Textarea
              id="rejection-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. ID document unreadable, information does not match, certificate expired"
            />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" disabled={busy || reason.trim().length < 3} onClick={confirmReject}>
              {busy ? 'Rejecting...' : 'Reject request'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function CategoriesTab() {
  const { toast } = useToast();
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [busyCat, setBusyCat] = useState(false);
  const [busySkill, setBusySkill] = useState<string | null>(null);
  const [skillNames, setSkillNames] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    try {
      setCats(await getCategories(true));
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreateCategory() {
    setBusyCat(true);
    try {
      await createCategory({ name: newName, description: newDesc || undefined });
      toast({ title: 'Category created.', variant: 'success' });
      setNewName('');
      setNewDesc('');
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusyCat(false);
    }
  }

  async function toggleCategory(c: AdminCategory) {
    try {
      await updateCategory(c.id, { isActive: !c.isActive });
      toast({ title: c.isActive ? 'Category deactivated.' : 'Category activated.', variant: 'success' });
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    }
  }

  async function addSkill(c: AdminCategory) {
    const name = (skillNames[c.id] ?? '').trim();
    if (!name) return;
    setBusySkill(c.id);
    try {
      await createSkill({ categoryId: c.id, name });
      toast({ title: 'Skill added.', variant: 'success' });
      setSkillNames((s) => ({ ...s, [c.id]: '' }));
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusySkill(null);
    }
  }

  async function toggleSkill(skill: { id: string; name: string; isActive: boolean }) {
    try {
      await updateSkill(skill.id, { isActive: !skill.isActive });
      toast({ title: 'Skill updated.', variant: 'success' });
      load();
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="mb-3 text-sm font-semibold text-ink-900">New category</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64"><Field label="Name"><Input value={newName} onChange={(e) => setNewName(e.target.value)} /></Field></div>
          <div className="w-80"><Field label="Description"><Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} /></Field></div>
          <Button disabled={busyCat || newName.trim().length < 2} onClick={onCreateCategory}>
            {busyCat ? 'Saving...' : 'Add category'}
          </Button>
        </div>
      </Card>
      {loading ? (
        <div className="py-16 text-center"><Spinner /></div>
      ) : (
        cats.map((c) => (
          <Card key={c.id}>
            <CardHeader
              title={
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-base font-semibold">{c.name}</span>
                  <Badge tone={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                  <Button size="sm" variant="outline" onClick={() => toggleCategory(c)}>
                    {c.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              }
              subtitle={c.description ?? undefined}
            />
            <div className="px-5 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                {c.skills.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSkill(s)}
                    className="rounded-lg border border-line px-3 py-1 text-xs hover:bg-surface"
                    title={s.isActive ? 'Deactivate skill' : 'Activate skill'}
                  >
                    {s.name} {s.isActive ? '' : '(off)'}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Input
                  className="max-w-xs"
                  value={skillNames[c.id] ?? ''}
                  onChange={(e) => setSkillNames((s) => ({ ...s, [c.id]: e.target.value }))}
                  placeholder={`Add skill to ${c.name}`}
                  onKeyDown={(e) => { if (e.key === 'Enter') addSkill(c); }}
                />
                <Button size="sm" variant="outline" disabled={busySkill === c.id} onClick={() => addSkill(c)}>
                  Add
                </Button>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

function AuditTab() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const result = await getAudit({ action: action || undefined, page });
      setLogs(result.logs);
      setTotal(result.total);
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [page, action]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-64">
          <Field label="Event">
            <Input value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} placeholder="e.g. ADMIN.USER" />
          </Field>
        </div>
        <Button variant="secondary" onClick={load}>Filter</Button>
      </div>
      {loading ? (
        <div className="py-16 text-center"><Spinner /></div>
      ) : (
        <Card>
          <Table headers={['Time', 'Action', 'Actor', 'Details']}>
            {logs.map((l) => (
              <TableRow
                key={l.id}
                cells={[
                  <span key="time">{new Date(l.createdAt).toLocaleString()}</span>,
                  <code key="act" className="rounded bg-surface px-2 py-0.5 text-xs">{l.action}</code>,
                  <span key="actor">{l.user?.email ?? 'system'}</span>,
                  <pre key="det" className="whitespace-pre-wrap text-xs text-ink-600">{l.details ? JSON.stringify(l.details) : '—'}</pre>,
                ]}
              />
            ))}
          </Table>
          <Pagination page={page} totalPages={Math.ceil(total / 10)} onPage={setPage} />
        </Card>
      )}
    </div>
  );
}

function SettingsTab() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<{ key: string; description: string; value: string }[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    getSettings().then((s) => {
      setSettings(s);
      setValues(Object.fromEntries(s.map((x) => [x.key, x.value])));
    });
  }, []);

  async function save(key: string) {
    setBusyKey(key);
    try {
      await updateSetting(key, values[key]);
      toast({ title: 'Setting saved.', variant: 'success' });
    } catch (e) {
      toast({ title: adminError(e), variant: 'error' });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-4">
      {settings.map((s) => (
        <Card key={s.key}>
          <p className="font-mono text-sm text-ink-900">{s.key}</p>
          <p className="text-xs text-ink-500">{s.description}</p>
          <div className="mt-2 flex items-center gap-3">
            <Input
              value={values[s.key] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))}
              className="max-w-xs"
            />
            <Button size="sm" variant="secondary" disabled={busyKey === s.key} onClick={() => save(s.key)}>
              {busyKey === s.key ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function adminError(e: unknown): string {
  const err = e as { response?: { data?: { error?: { message?: string } } } };
  return err?.response?.data?.error?.message ?? 'Request failed.';
}

export function AdminDashboard() {
  const [tab, setTab] = useState<TabId>('overview');
  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === t.id ? 'bg-brand-600 text-white' : 'bg-white text-ink-700 hover:bg-surface'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'overview' && <OverviewTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'verifications' && <VerificationsTab />}
      {tab === 'reviews' && <ReviewsTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'audit' && <AuditTab />}
      {tab === 'settings' && <SettingsTab />}
    </AdminShell>
  );
}