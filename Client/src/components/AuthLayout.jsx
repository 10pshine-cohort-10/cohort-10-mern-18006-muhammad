import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';

export default function AuthLayout({ children, title, subtitle }) {
  const { pathname } = useLocation();

  return (
    <main className="auth-shell">
      <section className="auth-aside">
        <Link to="/" className="flex items-center gap-3 text-white no-underline">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-lg">
            ✳
          </span>
          <span className="text-xl font-bold tracking-tight">Leafnote</span>
        </Link>
        <div className="auth-aside__copy">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
            A little more clarity
          </p>
          <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">
            Notes that grow with you.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-emerald-100/80">
            Capture your thoughts, keep ideas organized, and make room for what
            matters.
          </p>
          <div className="auth-aside__note" aria-hidden="true">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Today&apos;s thoughts
            </span>
            <div className="auth-aside__note-line" />
            <div className="auth-aside__note-line" />
            <div className="auth-aside__note-line" />
            <p className="mt-5 text-2xl text-emerald-700">✓</p>
          </div>
        </div>
        <p className="text-xs text-emerald-100/60">
          A calm place for everything on your mind.
        </p>
      </section>

      <section className="auth-panel">
        <div className="auth-panel__inner">
          <div className="mb-5 flex justify-end">
            <ThemeToggle />
          </div>
          <nav
            aria-label="Account"
            className="mb-9 grid grid-cols-2 border-b border-[var(--glass-border)]"
          >
            <Link
              to="/login"
              className={`auth-tab ${pathname === '/login' ? 'auth-tab--active' : ''}`}
              aria-current={pathname === '/login' ? 'page' : undefined}
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className={`auth-tab ${pathname === '/register' ? 'auth-tab--active' : ''}`}
              aria-current={pathname === '/register' ? 'page' : undefined}
            >
              Create account
            </Link>
          </nav>
          <div className="mb-7">
            <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mb-2">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[var(--text-secondary)] text-sm sm:text-base">
                {subtitle}
              </p>
            )}
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}

