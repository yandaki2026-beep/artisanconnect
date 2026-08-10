import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ToastProvider } from '../components/ui/toast';
import { VerificationsTab } from './AdminDashboard';
import {
  getVerifications,
  getVerificationDetail,
  approveVerification,
  rejectVerification,
  type AdminVerificationRequest,
  type AdminVerificationDetail,
} from '../lib/adminApi';

vi.mock('../lib/adminApi', () => ({
  getVerifications: vi.fn(),
  getVerificationDetail: vi.fn(),
  approveVerification: vi.fn(),
  rejectVerification: vi.fn(),
  adminErrorOf: () => 'Request failed.',
}));

const pendingRequest: AdminVerificationRequest = {
  id: 'req-1',
  artisanId: 'art-1',
  status: 'PENDING',
  reviewerNotes: null,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  artisan: {
    id: 'art-1',
    firstName: 'John',
    lastName: 'Doe',
    businessName: 'JD Plumbing',
    stateId: null,
  },
  _count: { documents: 2 },
};

const approvedRequest: AdminVerificationRequest = {
  ...pendingRequest,
  id: 'req-2',
  status: 'APPROVED',
};

const detail: AdminVerificationDetail = {
  id: 'req-1',
  artisanId: 'art-1',
  status: 'PENDING',
  reviewerNotes: null,
  createdAt: '2026-08-01T00:00:00.000Z',
  updatedAt: '2026-08-01T00:00:00.000Z',
  artisan: {
    id: 'art-1',
    firstName: 'John',
    lastName: 'Doe',
    businessName: 'JD Plumbing',
    bio: 'Plumbing expert',
    phone: null,
    averageRating: 4.5,
    totalReviews: 3,
    yearsOfExperience: 6,
    user: { email: 'john@example.com' },
    categories: [{ category: { id: 'c1', name: 'Plumbing' } }],
    serviceAreas: [{ city: { name: 'Ikeja', state: { name: 'Lagos' } } }],
    bookings: [{ id: 'b1' }, { id: 'b2' }],
  },
  documents: [
    { id: 'd1', type: 'ID_CARD', documentUrl: 'https://example.com/id.png', createdAt: '2026-08-01T00:00:00.000Z' },
    { id: 'd2', type: 'UTILITY_BILL', documentUrl: 'https://example.com/ub.png', createdAt: '2026-08-01T00:00:00.000Z' },
  ],
};

const mockedGetVerifications = vi.mocked(getVerifications);
const mockedGetDetail = vi.mocked(getVerificationDetail);
const mockedApprove = vi.mocked(approveVerification);
const mockedReject = vi.mocked(rejectVerification);

function renderTab() {
  return render(
    <ToastProvider>
      <VerificationsTab />
    </ToastProvider>,
  );
}

describe('VerificationsTab (admin)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetVerifications.mockResolvedValue([pendingRequest]);
    mockedGetDetail.mockResolvedValue(detail);
    mockedApprove.mockResolvedValue({ id: 'req-1', status: 'APPROVED' });
    mockedReject.mockResolvedValue({ id: 'req-1', status: 'REJECTED' });
  });

  it('loads requests filtered to PENDING by default', async () => {
    renderTab();

    expect(await screen.findByText('JD Plumbing')).toBeInTheDocument();
    expect(mockedGetVerifications).toHaveBeenCalledWith('PENDING');

    const filter = screen.getByLabelText('Verification status');
    expect(filter).toHaveValue('PENDING');
  });

  it('inspects the submitted verification details', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('JD Plumbing');
    await user.click(screen.getByRole('button', { name: 'Inspect' }));

    expect(await screen.findByText('john@example.com')).toBeInTheDocument();
    expect(screen.getByText('Plumbing expert')).toBeInTheDocument();
    expect(screen.getByText('Ikeja, Lagos')).toBeInTheDocument();
    expect(screen.getByText('ID card')).toBeInTheDocument();
    expect(screen.getByText('Utility bill')).toBeInTheDocument();
    expect(mockedGetDetail).toHaveBeenCalledWith('req-1');
  });

  it('approves a pending request', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('JD Plumbing');
    await user.click(screen.getByRole('button', { name: 'Approve' }));

    await screen.findByText('Verification approved. The artisan is now verified.');
    expect(mockedApprove).toHaveBeenCalledWith('req-1');
    expect(mockedGetVerifications).toHaveBeenCalledTimes(2);
  });

  it('rejects a pending request only after a reason is provided', async () => {
    const user = userEvent.setup();
    renderTab();

    await screen.findByText('JD Plumbing');
    await user.click(screen.getByRole('button', { name: 'Reject' }));

    const dialog = await screen.findByRole('dialog');
    const submit = within(dialog).getByRole('button', { name: 'Reject request' });
    expect(submit).toBeDisabled();

    const reasonInput = within(dialog).getByLabelText('Reason for rejection');
    await user.type(reasonInput, 'a');
    expect(submit).toBeDisabled();
    await user.type(reasonInput, 'b');
    expect(submit).toBeDisabled();
    await user.type(reasonInput, 'c');
    expect(submit).toBeEnabled();

    await user.click(submit);
    await screen.findByText('Verification rejected.');
    expect(mockedReject).toHaveBeenCalledWith('req-1', 'abc');
  });

  it('keeps non-pending requests inspectable without approve/reject actions', async () => {
    mockedGetVerifications.mockResolvedValue([approvedRequest]);
    renderTab();

    const row = (await screen.findByText('JD Plumbing')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText('Approved')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
  });
});
