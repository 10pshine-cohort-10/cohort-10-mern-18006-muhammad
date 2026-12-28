import { Link } from 'react-router-dom';
import Button from '../components/Button';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg__orb auth-bg__orb--1" />
        <div className="auth-bg__orb auth-bg__orb--2" />
        <div className="auth-bg__orb auth-bg__orb--3" />
      </div>

      <div className="relative z-10 w-full max-w-2xl text-center">
        <div className="glass-strong rounded-[var(--radius-2xl)] p-10 sm:p-14">
          <div className="mb-8 flex justify-end">
            <ThemeToggle />
          </div>
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--color-primary)] mb-4">
            A calmer place to think
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-[var(--text-primary)]">
            Your ideas, all in one place.
          </h1>
          <p className="text-[var(--text-secondary)] text-base sm:text-lg mb-10 max-w-lg mx-auto">
            Save the thoughts you want to keep, organize them into folders, and
            find them whenever you need them.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {isAuthenticated ? (
              <Link to="/dashboard" className="w-full sm:w-auto sm:min-w-[220px]">
                <Button type="button">Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/register" className="flex-1 max-w-xs mx-auto sm:mx-0">
                  <Button type="button">Create your account</Button>
                </Link>
                <Link to="/login" className="flex-1 max-w-xs mx-auto sm:mx-0">
                  <Button type="button" variant="outline">
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="mt-10 pt-8 border-t border-[var(--glass-border)] flex flex-wrap justify-center gap-6 text-sm">
            {isAuthenticated ? (
              <Link to="/dashboard" className="auth-link">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="auth-link">
                  Create account
                </Link>
                <Link to="/login" className="auth-link">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
