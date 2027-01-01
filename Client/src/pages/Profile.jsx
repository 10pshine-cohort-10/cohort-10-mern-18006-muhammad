import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as profileApi from '../api/profile';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

const emptyProfile = {
  bio: '',
  phone: '',
  location: '',
  website: '',
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateProfile, clearSession } = useAuth();
  const { notify } = useNotifications();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [details, setDetails] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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
    setSaving(true);

    try {
      await updateProfile({
        name: name.trim(),
        avatar: avatar.trim() || null,
        profile: details,
      });
      notify('Your profile has been saved.');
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
    <WorkspaceLayout
      sectionLabel="Your profile"
      description="Personalize how your account appears."
      displayName={name}
    >
        <section className="glass-strong mx-auto max-w-3xl space-y-6 rounded-[var(--radius-2xl)] p-6 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold">Your profile</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Add details to personalize your account. Changes are saved to your account.
            </p>
          </div>

          <Alert type="error" message={error} />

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
    </WorkspaceLayout>
  );
}
