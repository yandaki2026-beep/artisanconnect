import { useState, FormEvent } from 'react';
import { Spinner, Alert } from '../components/ui/index';

export default function ContactPage() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    window.setTimeout(() => setStatus('sent'), 900);
  }

  return (
    <div className="container-page py-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-ink-900">Contact us</h1>
        <p className="mt-3 text-ink-500">
          Questions about the platform? Send us a message and the team will get back to you.
        </p>

        {status === 'sent' ? (
          <div className="mt-8">
            <Alert tone="success">Thanks! Your message has been received. (Demo build — no real email is sent.)</Alert>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium">
                Your name
              </label>
              <input
                id="name"
                name="name"
                required
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="message" className="mb-1 block text-sm font-medium">
                Message
              </label>
              <textarea
                id="message"
                name="message"
                rows={5}
                required
                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {status === 'submitting' ? <Spinner className="text-white" /> : 'Send message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}