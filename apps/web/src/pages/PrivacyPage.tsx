const sections = [
  {
    title: 'What we collect',
    text: 'When you create an account, we collect the personal details you provide — such as your name, email address, phone number and, for artisans, your profile and service details.',
  },
  {
    title: 'How we use it',
    text: 'We use your information to provide and improve our services, match customers with verified artisans, manage bookings and bookings/reviews, and keep the platform secure.',
  },
  {
    title: 'Verification',
    text: 'Verification involves checking identity and, for artisans, claimed skills or certificates. Verification data is treated carefully and only used to support the verified badge.',
  },
  {
    title: 'Security of your data',
    text: 'Passwords are stored only as strong cryptographic hashes. Access and refresh tokens are handled securely. We follow the ArtisanConnect security design for this demo build.',
  },
  {
    title: 'Sharing',
    text: 'We do not sell your personal data. Authorized information is shared only as needed to power bookings and reviews between customers and artisans.',
  },
  {
    title: 'Your rights',
    text: 'You can request access, correction or deletion of your personal data by contacting us via the contact section of this website.',
  },
  {
    title: 'Contact',
    text: 'For privacy questions, please reach out through the contact page.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="container-page py-12">
      <h1 className="text-3xl font-bold text-ink-900">Privacy Policy</h1>
      <p className="mt-2 text-sm text-ink-400">
        This is a demonstration platform built for academic (capstone) purposes.
      </p>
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