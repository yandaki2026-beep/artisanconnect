import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { AuthLayout } from '../components/ui';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setStatus('error');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [searchParams]);

  return (
    <AuthLayout
      title="Email verification"
      footer={
        <Link className="text-blue-600 hover:underline" to="/login">
          Back to sign in
        </Link>
      }
    >
      {status === 'verifying' && <p>Verifying your email address…</p>}
      {status === 'success' && (
        <p className="text-green-600">Your email has been verified. You can now sign in.</p>
      )}
      {status === 'error' && (
        <p className="text-red-600">
          This verification link is invalid or has expired. Please sign in and request a new one.
        </p>
      )}
    </AuthLayout>
  );
}