import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as profileApi from '../api/profile';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useAuth } from '../context/AuthContext';

const emptyProfile = {
  bio: '',
  phone: '',
  location: '',
  website: '',
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateProfile, clearSession } = useAuth();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [details, setDetails] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const response = await profileApi.getProfile();
        const loadedUser = response.user || response.data;
        if (!loadedUser) {
          throw new Error('The server returned no profile data.');
        }
        if (!cancelled) {
          setName(loadedUser.name || '');
          setAvatar(loadedUser.avatar || '');
          setDetails({ ...emptyProfile, ...(loadedUser.profile || {}) });
        }
      } catch (err) {
        if (!cancelled) {
          if (err.status === 401 || err.status === 403) {
            clearSession();
            navigate('/login', { replace: true });
            return;
          }
          setError(err.message || 'Unable to load your profile.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [clearSession, navigate]);

  const updateDetail = (field) => (event) => {
    setDetails((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      await updateProfile({
        name: name.trim(),
        avatar: avatar.trim() || null,
        profile: details,
      });
      setSuccess('Your profile has been saved.');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        clearSession();
        navigate('/login', { replace: true });
        return;
      }
      setError(err.message || 'Unable to save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="relative min-h-screen p-4 sm:p-8">
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg__orb auth-bg__orb--1" />
        <div className="auth-bg__orb auth-bg__orb--2" />
        <div className="auth-bg__orb auth-bg__orb--3" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl space-y-6">
        <header className="glass-strong flex items-center justify-between gap-4 rounded-[var(--radius-xl)] px-6 py-4">
          <div>
            <Link
              to="/dashboard"
              className="text-xl font-bold bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent"
            >
              NoteCraft
            </Link>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Manage your account details
            </p>
          </div>
          <Link to="/dashboard" className="auth-link text-sm font-medium">
            Back to dashboard
          </Link>
        </header>

        <section className="glass-strong space-y-6 rounded-[var(--radius-2xl)] p-6 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold">Your profile</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Add details to personalize your account. Changes are saved to your account.
            </p>
          </div>

          <Alert type="error" message={error} />
          <Alert type="success" message={success} />

          {loading ? (
            <p className="py-8 text-center text-[var(--text-muted)]">
              Loading your profile...
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <FormInput
                label="Full name"
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                required
                maxLength={60}
                autoComplete="name"
              />

              <FormInput
                label="Email address"
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                autoComplete="email"
              />
              <p className="-mt-4 text-xs text-[var(--text-muted)]">
                Email address cannot be changed here.
              </p>

              <FormInput
                label="Avatar image URL"
                id="profile-avatar"
                type="url"
                value={avatar}
                onChange={(event) => setAvatar(event.target.value)}
                placeholder="https://example.com/photo.jpg"
                maxLength={2048}
              />

              <div className="space-y-2">
                <label
                  htmlFor="profile-bio"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  About you
                </label>
                <textarea
                  id="profile-bio"
                  value={details.bio}
                  onChange={updateDetail('bio')}
                  placeholder="A short introduction..."
                  maxLength={500}
                  rows={4}
                  className="glass-input w-full resize-y rounded-[var(--radius-md)] px-4 py-3 text-sm sm:text-base"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormInput
                  label="Phone"
                  id="profile-phone"
                  type="tel"
                  value={details.phone}
                  onChange={updateDetail('phone')}
                  placeholder="Your phone number"
                  maxLength={30}
                  autoComplete="tel"
                />
                <FormInput
                  label="Location"
                  id="profile-location"
                  value={details.location}
                  onChange={updateDetail('location')}
                  placeholder="City, country"
                  maxLength={100}
                  autoComplete="address-level2"
                />
              </div>

              <FormInput
                label="Website"
                id="profile-website"
                type="url"
                value={details.website}
                onChange={updateDetail('website')}
                placeholder="https://example.com"
                maxLength={2048}
                autoComplete="url"
              />

              <Button type="submit" disabled={saving}>
                {saving ? 'Saving profile...' : 'Save profile'}
              </Button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
