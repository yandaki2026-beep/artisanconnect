import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-surface'
  }`;

const links = [
  { to: '/', label: 'Home' },
  { to: '/browse', label: 'Find artisans' },
  { to: '/categories', label: 'Categories' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" aria-label="ArtisanConnect home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            AC
          </span>
          <span className="text-lg font-bold text-ink-900">ArtisanConnect</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={navLinkClass} end={l.to === '/'}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link to="/login" className="rounded-md px-3 py-2 text-sm font-medium text-ink-700 hover:bg-surface">
            Sign in
          </Link>
          <Link to="/register" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Join free
          </Link>
        </div>

        <button
          type="button"
          className="rounded-md p-2 text-ink-700 hover:bg-surface lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="border-t border-line bg-white lg:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col gap-1 py-3">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navLinkClass} end={l.to === '/'} onClick={() => setOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex gap-2 border-t border-line pt-3">
              <Link to="/login" className="flex-1 rounded-lg border border-line px-3 py-2 text-center text-sm font-medium text-ink-700 hover:bg-surface">
                Sign in
              </Link>
              <Link to="/register" className="flex-1 rounded-lg bg-brand-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-brand-700">
                Join free
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

const footerLinks = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/about', label: 'About us' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-page flex flex-col items-start justify-between gap-6 py-10 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-ink-900">ArtisanConnect</p>
          <p className="mt-1 max-w-xs text-sm text-ink-500">
            Find trusted, verified artisans near you across Nigeria.
          </p>
        </div>
        <nav className="flex flex-wrap gap-4" aria-label="Footer">
          {footerLinks.map((l) => (
            <Link key={l.to} to={l.to} className="text-sm text-ink-500 hover:text-brand-700">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="container-page py-4 text-xs text-ink-400">
          © {new Date().getFullYear()} ArtisanConnect by Mustapha Ibrahim. Capstone demonstration project.
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}