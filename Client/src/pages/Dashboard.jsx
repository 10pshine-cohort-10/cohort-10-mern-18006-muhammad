import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import NotesSection from '../components/notes/NotesSection';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    user,
    fetchMe,
    refreshAccessToken,
    clearSession,
    logout,
    logoutAll,
  } = useAuth();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  const handleAuthFailure = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      setLoading(true);
      setError('');

      try {
        await fetchMe();
      } catch (err) {
        if (err.status && err.status !== 401 && err.status !== 403) {
          if (!cancelled) {
            setError(err.message || 'Unable to load your profile.');
          }
          return;
        }

        try {
          const newToken = await refreshAccessToken();
          await fetchMe(newToken);
        } catch (refreshErr) {
          if (!cancelled) {
            if (
              refreshErr.status === 401 ||
              refreshErr.status === 403 ||
              refreshErr.status === 404
            ) {
              clearSession();
              navigate('/login', { replace: true });
            } else {
              setError(
                refreshErr.message || 'Session expired. Please login again.'
              );
            }
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadUser();
    return () => {
      cancelled = true;
    };
  }, [fetchMe, refreshAccessToken, clearSession, navigate]);

  const handleLogout = async () => {
    setActionLoading('logout');
    setError('');
    setSuccess('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Logout failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleLogoutAll = async () => {
    setActionLoading('logoutAll');
    setError('');
    setSuccess('');
    try {
      await logoutAll();
      setSuccess('Logged out from all devices.');
      setTimeout(() => navigate('/login', { replace: true }), 1200);
    } catch (err) {
      setError(err.message || 'Logout failed');
    } finally {
      setActionLoading('');
    }
  };

  return (
    <div className="relative min-h-screen p-4 sm:p-8">
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg__orb auth-bg__orb--1" />
        <div className="auth-bg__orb auth-bg__orb--2" />
        <div className="auth-bg__orb auth-bg__orb--3" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        <header className="glass-strong rounded-[var(--radius-xl)] px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              to="/"
              className="text-xl font-bold bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent"
            >
              NoteCraft
            </Link>
            <p className="text-[var(--text-muted)] text-xs sm:text-sm mt-0.5">
              {user
                ? `Signed in as ${user.username || user.name} (${user.email})`
                : 'Protected workspace'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              variant="outline"
              fullWidth={false}
              disabled={actionLoading !== ''}
              onClick={handleLogout}
            >
              {actionLoading === 'logout' ? 'Logging out...' : 'Logout'}
            </Button>
            <Button
              size="sm"
              fullWidth={false}
              disabled={actionLoading !== ''}
              onClick={handleLogoutAll}
            >
              {actionLoading === 'logoutAll'
                ? 'Logging out...'
                : 'Logout All Devices'}
            </Button>
          </div>
        </header>

        <Alert type="error" message={error} />
        <Alert type="success" message={success} />

        {loading ? (
          <div className="glass-strong rounded-[var(--radius-2xl)] p-10 text-center text-[var(--text-muted)]">
            Loading your workspace...
          </div>
        ) : user ? (
          <NotesSection onAuthError={handleAuthFailure} />
        ) : null}
      </div>
    </div>
  );
}
