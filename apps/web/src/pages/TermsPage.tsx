const sections = [
  {
    title: 'Acceptance of terms',
    text: 'By using ArtisanConnect, you agree to these terms. This is a demonstration platform built for academic purposes.',
  },
  {
    title: 'Using the platform',
    text: 'You agree to provide accurate information, use the platform lawfully, and not misuse, disrupt or attempt to gain unauthorized access to the service.',
  },
  {
    title: 'Artisan verification',
    text: 'The verified badge reflects checks performed at the time of review. ArtisanConnect makes reasonable efforts to verify information but cannot guarantee every certificate or claim.',
  },
  {
    title: 'Bookings and reviews',
    text: 'Bookings are managed according to the status lifecycle (pending, accepted, rejected, cancelled, in progress, completed, disputed). Reviews should be honest and relate to real completed work.',
  },
  {
    title: 'No warranty',
    text: 'This demo is provided "as is" without warranties of any kind. We are not responsible for the results of any booking or work performed through the platform.',
  },
  {
    title: 'Limitation of liability',
    text: 'To the extent permitted by law, ArtisanConnect is not liable for indirect or consequential losses arising from use of the platform.',
  },
  {
    title: 'Changes',
    text: 'We may update these terms from time to time. Continued use after changes indicates acceptance of the updated terms.',
  },
];

export default function TermsPage() {
  return (
    <div className="container-page py-12">
      <h1 className="text-3xl font-bold text-ink-900">Terms of Service</h1>
      <p className="mt-2 text-sm text-ink-400">Last updated: this demonstration build.</p>
      <div className="mt-8 space-y-6">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-lg font-semibold text-ink-900">{s.title}</h2>
            <p className="mt-1 text-ink-600">{s.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}