import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Home,
  FileText,
  CheckSquare,
  Star,
  Archive,
  Trash2,
  LogOut,
  User,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import Alert from './Alert';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import * as notesApi from '../api/notes';
import * as tagsApi from '../api/tags';
import * as tasksApi from '../api/tasks';

const TAG_COLORS = [
  '#3B82F6',
  '#16835D',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#F97316',
  '#14B8A6',
];

export default function WorkspaceLayout({
  children,
  sectionLabel,
  description,
  actions,
  displayName: displayNameOverride,
  activeView,
  onSelectView,
  selectedTagId = '',
  onSelectTag,
  stats: statsProp,
  tags: tagsProp,
  onCreateTag,
  onDeleteTag,
  openTasksCount: openTasksCountProp,
  searchQuery,
  onSearchChange,
  hideHeader = false,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, logoutAll } = useAuth();
  const {
    notifications,
    unreadCount,
    notify,
    markAllRead,
    clearNotifications,
  } = useNotifications();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [localSearch, setLocalSearch] = useState('');

  // Fallback counts/tags when rendered outside Dashboard (e.g. /tasks, /profile, /notes/new)
  const [fallbackStats, setFallbackStats] = useState(null);
  const [fallbackTags, setFallbackTags] = useState([]);
  const [fallbackOpenTasks, setFallbackOpenTasks] = useState(null);

  const [showTagForm, setShowTagForm] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#16835D');
  const [creatingTag, setCreatingTag] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const stats = statsProp ?? fallbackStats;
  const tags = tagsProp ?? fallbackTags;
  const openTasksCount = openTasksCountProp ?? fallbackOpenTasks;

  const displayName =
    displayNameOverride ||
    user?.name ||
    user?.username ||
    user?.email?.split('@')[0] ||
    'User';

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    if (
      statsProp !== undefined &&
      tagsProp !== undefined &&
      openTasksCountProp !== undefined
    ) {
      return;
    }
    if (!user) return;
    let cancelled = false;

    async function loadSidebarData() {
      try {
        const [statsRes, tagsRes, tasksRes] = await Promise.all([
          statsProp === undefined ? notesApi.getNoteStats() : Promise.resolve(null),
          tagsProp === undefined ? tagsApi.getTags() : Promise.resolve(null),
          openTasksCountProp === undefined
            ? tasksApi.getTasks({ limit: 100 })
            : Promise.resolve(null),
        ]);
        if (cancelled) return;
        if (statsRes?.data) setFallbackStats(statsRes.data);
        if (tagsRes?.data) setFallbackTags(tagsRes.data);
        if (tasksRes?.data) {
          setFallbackOpenTasks(
            tasksRes.data.filter((t) => t.status !== 'completed').length
          );
        }
      } catch {
        // Ignore silent sidebar refresh errors
      }
    }

    loadSidebarData();
    return () => {
      cancelled = true;
    };
  }, [user, pathname, statsProp, tagsProp, openTasksCountProp]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    if (profileOpen || notifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileOpen, notifOpen]);

  const handleLogout = async () => {
    setLogoutError('');
    setProfileOpen(false);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error.message || 'Unable to log out.');
    }
  };

  const handleLogoutAll = async () => {
    setLogoutError('');
    setProfileOpen(false);
    try {
      await logoutAll();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error.message || 'Unable to sign out from all devices.');
    }
  };

  const handleSearchInput = (e) => {
    const val = e.target.value;
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!onSearchChange && localSearch.trim()) {
      navigate(`/dashboard?q=${encodeURIComponent(localSearch.trim())}`);
    }
  };

  const handleNavView = (viewId) => {
    if (onSelectView && pathname === '/dashboard') {
      onSelectView(viewId);
      onSelectTag?.('');
    } else {
      navigate(`/dashboard?view=${viewId}`);
    }
  };

  const handleTagClick = (tagId) => {
    if (onSelectTag && pathname === '/dashboard') {
      onSelectView?.('all');
      onSelectTag(tagId === 'none' ? '' : tagId);
    } else {
      navigate(`/dashboard?tag=${encodeURIComponent(tagId)}`);
    }
  };

  const handleCreateTagSubmit = async (e) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    setCreatingTag(true);
    try {
      const payload = {
        name: newTagName.trim(),
        color: newTagColor,
      };
      if (onCreateTag) {
        const ok = await onCreateTag(payload);
        if (ok === false) return;
      } else {
        const res = await tagsApi.createTag(payload);
        if (res?.data) {
          setFallbackTags((prev) => [...prev, res.data]);
        }
        notify(`Tag "${payload.name}" created.`);
      }
      setNewTagName('');
      setShowTagForm(false);
    } catch (err) {
      notify(err.message || 'Failed to create tag.', 'error');
    } finally {
      setCreatingTag(false);
    }
  };

  const handleDeleteTagClick = async (tagId) => {
    if (onDeleteTag) {
      await onDeleteTag(tagId);
      return;
    }
    try {
      await tagsApi.deleteTag(tagId);
      setFallbackTags((prev) => prev.filter((t) => t._id !== tagId));
      notify('Tag deleted.');
    } catch (err) {
      notify(err.message || 'Failed to delete tag.', 'error');
    }
  };

  const isDashboard = pathname === '/dashboard';
  const currentSearch = onSearchChange ? searchQuery || '' : localSearch;

  const navItems = [
    {
      id: 'home',
      label: 'Home',
      icon: <Home className="h-4 w-4" />,
      active: isDashboard && activeView === 'home' && !selectedTagId,
      onClick: () => handleNavView('home'),
    },
    {
      id: 'all',
      label: 'Notes',
      icon: <FileText className="h-4 w-4" />,
      count: (stats?.active ?? 0) + (stats?.archived ?? 0),
      active: isDashboard && activeView === 'all' && !selectedTagId,
      onClick: () => handleNavView('all'),
    },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: <CheckSquare className="h-4 w-4" />,
      count: openTasksCount ?? 0,
      active: pathname === '/tasks',
      to: '/tasks',
    },
    {
      id: 'pinned',
      label: 'Favorites',
      icon: <Star className="h-4 w-4" />,
      count: stats?.pinned ?? 0,
      active: isDashboard && activeView === 'pinned' && !selectedTagId,
      onClick: () => handleNavView('pinned'),
    },
    {
      id: 'archived',
      label: 'Archive',
      icon: <Archive className="h-4 w-4" />,
      count: stats?.archived ?? 0,
      active: isDashboard && activeView === 'archived' && !selectedTagId,
      onClick: () => handleNavView('archived'),
    },
    {
      id: 'trash',
      label: 'Trash',
      icon: <Trash2 className="h-4 w-4" />,
      count: stats?.trash ?? 0,
      active: isDashboard && activeView === 'trash' && !selectedTagId,
      onClick: () => handleNavView('trash'),
    },
  ];

  const formatNotifTime = (iso) => {
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="workspace-shell">
      {/* Top Navbar */}
      <header className="workspace-topbar">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            to="/dashboard"
            onClick={() => onSelectView?.('home')}
            className="flex items-center gap-2.5 text-[var(--text-primary)] no-underline"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--color-primary)] text-white text-base font-bold shadow-md">
              N
            </span>
            <span className="hidden sm:block leading-tight">
              <span className="block text-base font-black tracking-tight text-[var(--text-primary)]">
                Notify
              </span>
              <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                Smart Workspace
              </span>
            </span>
          </Link>
        </div>

        {/* Center Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-md mx-2"
          role="search"
        >
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="search"
              value={currentSearch}
              onChange={handleSearchInput}
              placeholder="Search notes, tasks, and tags..."
              className="glass-input w-full rounded-lg pl-9 pr-3 py-1.5 text-sm"
            />
          </div>
        </form>

        {/* Right Controls */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Notification Bell & Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => {
                  const next = !prev;
                  if (next && unreadCount > 0) markAllRead();
                  return next;
                });
                setProfileOpen(false);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--glass-border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--text-primary)] transition cursor-pointer relative"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 grid place-items-center rounded-full bg-[var(--color-primary)] text-[10px] font-bold text-white ring-2 ring-[var(--surface)]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[var(--glass-border-strong)] bg-[var(--surface)] p-4 shadow-xl z-50">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--glass-border)]">
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Notifications ({notifications.length})
                  </h2>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border-0 p-0"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                    No notifications yet.
                  </p>
                ) : (
                  <ul className="max-h-72 overflow-y-auto divide-y divide-[var(--glass-border)] list-none m-0 p-0">
                    {notifications.map((item) => (
                      <li
                        key={item.id}
                        className="py-2.5 flex items-start gap-2.5 text-xs"
                      >
                        {item.type === 'error' ? (
                          <AlertCircle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-[var(--text-primary)] leading-snug">
                            {item.message}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {formatNotifTime(item.createdAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <ThemeToggle compact />

          {/* Profile Icon & Popover */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-full p-0.5 pr-2 border border-[var(--glass-border-strong)] bg-[var(--surface)] hover:border-[var(--color-primary)] transition cursor-pointer"
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
              title="Profile & account"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--color-accent)] text-xs font-bold text-[var(--color-primary-dark)]">
                  {initials}
                </span>
              )}
              <span className="hidden md:inline text-sm font-bold text-[var(--text-primary)] max-w-[110px] truncate">
                {displayName}
              </span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[var(--glass-border-strong)] bg-[var(--surface)] p-5 shadow-xl z-50">
                <div className="flex items-center gap-3.5 pb-4 border-b border-[var(--glass-border)]">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={displayName}
                      className="h-14 w-14 rounded-full object-cover shrink-0 ring-2 ring-[var(--color-primary)]/20"
                    />
                  ) : (
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[var(--color-accent)] text-lg font-bold text-[var(--color-primary-dark)]">
                      {initials}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold text-[var(--text-primary)] truncate">
                      {displayName}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <div className="py-3.5 space-y-2 text-xs text-[var(--text-secondary)] border-b border-[var(--glass-border)]">
                  {user?.profile?.bio ? (
                    <p className="text-[var(--text-primary)] leading-relaxed">
                      {user.profile.bio}
                    </p>
                  ) : (
                    <p className="italic text-[var(--text-muted)]">
                      No bio added yet.
                    </p>
                  )}
                  {user?.profile?.location && (
                    <p className="flex items-center gap-2">
                      <span className="text-[var(--text-muted)]">Location:</span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {user.profile.location}
                      </span>
                    </p>
                  )}
                  {user?.profile?.phone && (
                    <p className="flex items-center gap-2">
                      <span className="text-[var(--text-muted)]">Phone:</span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {user.profile.phone}
                      </span>
                    </p>
                  )}
                  {user?.profile?.website && (
                    <p className="flex items-center gap-2 truncate">
                      <span className="text-[var(--text-muted)]">Website:</span>
                      <span className="font-medium text-[var(--text-link)] truncate">
                        {user.profile.website}
                      </span>
                    </p>
                  )}
                </div>

                <div className="pt-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-center text-sm font-semibold text-white hover:opacity-95 transition cursor-pointer"
                  >
                    <User className="h-4 w-4" />
                    Edit Profile
                  </button>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[var(--glass-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                    <button
                      type="button"
                      onClick={handleLogoutAll}
                      className="flex-1 rounded-lg border border-[var(--glass-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                    >
                      Sign out all
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div
        className={`workspace-layout ${
          sidebarOpen ? '' : 'workspace-layout--collapsed'
        }`}
      >
        {sidebarOpen && (
          <aside className="workspace-sidebar">
            <nav className="space-y-1" aria-label="Main navigation">
              {navItems.map((item) =>
                item.to ? (
                  <Link
                    key={item.id}
                    to={item.to}
                    className={`workspace-sidebar-link ${
                      item.active ? 'workspace-sidebar-link--active' : ''
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-[var(--text-muted)]">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {item.count}
                      </span>
                    )}
                  </Link>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className={`workspace-sidebar-link ${
                      item.active ? 'workspace-sidebar-link--active' : ''
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-[var(--text-muted)]">{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {item.count}
                      </span>
                    )}
                  </button>
                )
              )}
            </nav>

            {/* Tags Section in Side Panel */}
            <div className="mt-6 pt-5 border-t border-[var(--glass-border)]">
              <div className="flex items-center justify-between px-2 mb-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Tags ({tags.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowTagForm((prev) => !prev)}
                  className="h-6 w-6 grid place-items-center rounded-md text-sm font-bold text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] cursor-pointer transition"
                  title={showTagForm ? 'Close' : 'Create new tag'}
                >
                  {showTagForm ? '×' : '+'}
                </button>
              </div>

              {showTagForm && (
                <form
                  onSubmit={handleCreateTagSubmit}
                  className="mb-3 space-y-2 rounded-xl border border-[var(--glass-border)] bg-[var(--surface)] p-2.5 shadow-sm"
                >
                  <input
                    type="text"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder="New tag name..."
                    maxLength={40}
                    required
                    autoFocus
                    className="glass-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {TAG_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewTagColor(c)}
                          className={`h-3.5 w-3.5 rounded-full cursor-pointer border ${
                            newTagColor === c
                              ? 'border-[var(--text-primary)] scale-110'
                              : 'border-transparent opacity-70'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Color ${c}`}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={creatingTag}
                      className="rounded-md bg-[var(--color-primary)] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                    >
                      {creatingTag ? '...' : 'Add'}
                    </button>
                  </div>
                </form>
              )}

              {tags.length === 0 ? (
                <div className="px-2 py-3 text-xs text-[var(--text-muted)] italic">
                  No tags yet
                </div>
              ) : (
                <ul className="space-y-0.5 list-none m-0 p-0">
                  <li>
                    <button
                      type="button"
                      onClick={() => handleTagClick('none')}
                      className={`workspace-sidebar-link text-xs py-1.5 ${
                        selectedTagId === 'none'
                          ? 'workspace-sidebar-link--active'
                          : ''
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="h-2 w-2 rounded-full bg-[var(--text-muted)] shrink-0" />
                        <span className="truncate">Untagged</span>
                      </span>
                    </button>
                  </li>
                  {tags.map((tag) => {
                    const selected = selectedTagId === tag._id;
                    return (
                      <li
                        key={tag._id}
                        className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                          selected
                            ? 'bg-[var(--surface)] text-[var(--text-primary)] font-semibold border border-[var(--glass-border)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface)]/70 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTagClick(tag._id)}
                          className="flex-1 flex items-center gap-2 text-left truncate cursor-pointer bg-transparent border-0 p-0 text-inherit"
                        >
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: tag.color || '#F97316',
                            }}
                          />
                          <span className="truncate">{tag.name}</span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)] bg-[var(--surface-muted)] px-1.5 py-0.5 rounded-md">
                            {tag.noteCount ?? 0}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteTagClick(tag._id)}
                            className="opacity-0 group-hover:opacity-100 text-xs text-red-500 hover:text-red-600 cursor-pointer px-1 bg-transparent border-0"
                            title="Delete tag"
                          >
                            ×
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="workspace-sidebar-profile">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] transition cursor-pointer bg-transparent border-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        )}

        <main className="workspace-main">
          <div className="workspace-content">
            {!hideHeader && sectionLabel && (
              <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-primary)]">
                    Hello, {displayName}
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl text-[var(--text-primary)]">
                    {sectionLabel}
                  </h1>
                  {description && (
                    <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-secondary)]">
                      {description}
                    </p>
                  )}
                </div>
                {actions && (
                  <div className="flex flex-wrap items-center gap-2">
                    {actions}
                  </div>
                )}
              </header>
            )}
            <Alert type="error" message={logoutError} />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
