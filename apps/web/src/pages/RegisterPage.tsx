import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';
import { AuthLayout, FormError, errorMessage } from '../components/ui';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<UserRole>('CUSTOMER');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const data = new FormData(e.currentTarget);
    try {
      await register(role, {
        firstName: String(data.get('firstName')),
        lastName: String(data.get('lastName')),
        email: String(data.get('email')),
        phone: String(data.get('phone') ?? ''),
        password: String(data.get('password')),
        businessName: role === 'ARTISAN' ? String(data.get('businessName') ?? '') : undefined,
        bio: role === 'ARTISAN' ? String(data.get('bio') ?? '') : undefined,
      });
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const isArtisan = role === 'ARTISAN';

  return (
    <AuthLayout
      title="Create your account"
      footer={
        <>
          Already have an account?{' '}
          <Link className="text-blue-600 hover:underline" to="/login">
            Sign in
          </Link>
        </>
      }
    >
      <div className="mb-4 flex rounded border border-gray-300">
        {(['CUSTOMER', 'ARTISAN'] as UserRole[]).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`flex-1 px-4 py-2 text-sm font-medium ${
              role === r ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
            }`}
          >
            {r === 'CUSTOMER' ? 'Customer' : 'Artisan'}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">First name</label>
            <input name="firstName" required className="mt-1 w-full rounded border px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Last name</label>
            <input name="lastName" required className="mt-1 w-full rounded border px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input name="email" type="email" required className="mt-1 w-full rounded border px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Phone</label>
          <input name="phone" className="mt-1 w-full rounded border px-3 py-2" />
        </div>
        {isArtisan && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700">Business name</label>
              <input name="businessName" className="mt-1 w-full rounded border px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Bio</label>
              <textarea name="bio" rows={2} className="mt-1 w-full rounded border px-3 py-2" />
            </div>
          </>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Password (min 8, upper, lower, number, special)
          </label>
          <input
            name="password"
            type="password"
            required
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </div>
        <FormError message={error ?? undefined} />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}