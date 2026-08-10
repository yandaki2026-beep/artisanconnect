import { useEffect, useState, FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Field, Input, Select, Textarea, Spinner, useToast, Alert } from '../components/ui/index';
import { createBooking } from '../lib/bookings';
import { getArtisans } from '../lib/publicApi';
import { LocationSelector } from '../components/location/LocationSelector';

export default function CreateBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [artisans, setArtisans] = useState<{ id: string; businessName: string | null; firstName: string; lastName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [artisanId, setArtisanId] = useState(searchParams.get('artisanId') ?? '');
  const [description, setDescription] = useState('');
  const [scheduledStart, setScheduledStart] = useState('');
  const [notes, setNotes] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [street, setStreet] = useState('');
  const [stateId, setStateId] = useState('');
  const [cityId, setCityId] = useState('');
  const [postalCode, setPostalCode] = useState('');

  useEffect(() => {
    getArtisans()
      .then(setArtisans)
      .catch(() => setError('Could not load required form data.'))
      .finally(() => setLoading(false));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createBooking({
        artisanId,
        description,
        scheduledStart: new Date(scheduledStart).toISOString(),
        notes: notes || undefined,
        estimatedCost: estimatedCost ? Number(estimatedCost) : undefined,
        address: { street, cityId, stateId, postalCode: postalCode || undefined },
      });
      toast({ title: 'Booking request sent.', variant: 'success' });
      navigate('/app/customer');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message ?? 'Could not create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Card>
          <div className="border-b border-line px-5 py-4">
            <h1 className="text-lg font-bold text-ink-900">New booking request</h1>
          </div>
          <form onSubmit={onSubmit} className="space-y-5 px-5 py-5">
            {error && <Alert tone="danger">{error}</Alert>}
            {loading ? (
              <div className="flex justify-center py-10"><Spinner /></div>
            ) : (
              <>
                <Field label="Artisan">
                  <Select value={artisanId} onChange={(e) => setArtisanId(e.target.value)} required>
                    <option value="">Select an artisan…</option>
                    {artisans.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.businessName ?? `${a.firstName} ${a.lastName}`}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Describe the work">
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    required
                    minLength={5}
                    placeholder="e.g. Fix a leaking kitchen tap and replace the washers"
                  />
                </Field>

                <Field label="Preferred date and time">
                  <Input
                    type="datetime-local"
                    value={scheduledStart}
                    onChange={(e) => setScheduledStart(e.target.value)}
                    required
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Estimated cost (₦, whole naira)">
                    <Input
                      type="number"
                      min={0}
                      value={estimatedCost}
                      onChange={(e) => setEstimatedCost(e.target.value)}
                      placeholder="e.g. 50000"
                    />
                  </Field>
                  <Field label="Notes (optional)">
                    <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </Field>
                </div>

                <div className="rounded-lg border border-line p-4">
                  <h2 className="mb-3 text-sm font-semibold text-ink-900">Service address</h2>
                  <Field label="Street address">
                    <Input value={street} onChange={(e) => setStreet(e.target.value)} required minLength={3} placeholder="12, Adeniran Street" />
                  </Field>
                  <div className="mt-4 grid grid-cols-1 gap-4">
                    <Field label="State / Area">
                      <LocationSelector
                        stateId={stateId}
                        cityId={cityId}
                        onStateChange={(next) => {
                          setStateId(next);
                          setCityId('');
                        }}
                        onCityChange={setCityId}
                        statePlaceholder="Select…"
                        cityPlaceholder="Select…"
                      />
                    </Field>
                  </div>
                  <div className="mt-4">
                    <Field label="Postal code (optional)">
                      <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} maxLength={20} />
                    </Field>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Sending…' : 'Send booking request'}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => navigate('/app/customer')}>
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}