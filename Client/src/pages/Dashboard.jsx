import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  Star,
  FileText,
  CheckSquare,
  Tag,
  LayoutGrid,
  Rows,
  ChevronRight,
} from 'lucide-react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import NoteCard from '../components/notes/NoteCard';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import * as tagsApi from '../api/tags';
import * as notesApi from '../api/notes';
import * as tasksApi from '../api/tasks';
import { ROUTES, noteEditPath } from '../routes/AppRoutes';

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, fetchMe, refreshAccessToken, clearSession } = useAuth();
  const { notify } = useNotifications();

  const [authLoading, setAuthLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeView, setActiveView] = useState(
    () => searchParams.get('view') || 'home'
  );
  const [selectedTagId, setSelectedTagId] = useState(
    () => searchParams.get('tag') || ''
  );
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [layoutMode, setLayoutMode] = useState('grid');

  const [notes, setNotes] = useState([]);
  const [tags, setTags] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    archived: 0,
    trash: 0,
    pinned: 0,
  });

  const [notesLoading, setNotesLoading] = useState(true);
  const [busyNoteId, setBusyNoteId] = useState(null);
  const [busyTaskId, setBusyTaskId] = useState(null);

  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);

  const handleAuthFailure = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  useEffect(() => {
    const viewParam = searchParams.get('view');
    const tagParam = searchParams.get('tag');
    const qParam = searchParams.get('q');
    if (tagParam) {
      setActiveView('all');
      setSelectedTagId(tagParam);
    } else if (viewParam) {
      setActiveView(viewParam);
      setSelectedTagId('');
    }
    if (qParam !== null) {
      setSearch(qParam);
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    async function loadUser() {
      setAuthLoading(true);
      setError('');
      try {
        await fetchMe();
      } catch (err) {
        if (err.status && err.status !== 401 && err.status !== 403) {
          if (!cancelled) setError(err.message || 'Unable to load your profile.');
          return;
        }
        try {
          const newToken = await refreshAccessToken();
          await fetchMe(newToken);
        } catch (refreshErr) {
          if (!cancelled) {
            if (refreshErr.status === 401 || refreshErr.status === 403 || refreshErr.status === 404) {
              clearSession();
              navigate('/login', { replace: true });
            } else {
              setError(refreshErr.message || 'Session expired. Please login again.');
            }
          }
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    loadUser();
    return () => { cancelled = true; };
  }, [fetchMe, refreshAccessToken, clearSession, navigate]);

  const loadMeta = useCallback(async () => {
    if (!user) return;
    try {
      const [statsRes, tagsRes, tasksRes] = await Promise.all([
        notesApi.getNoteStats(),
        tagsApi.getTags(),
        tasksApi.getTasks({ limit: 50, sort: 'updated' }),
      ]);
      if (statsRes?.data) setStats(statsRes.data);
      if (tagsRes?.data) setTags(tagsRes.data);
      if (tasksRes?.data) setTasks(tasksRes.data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) handleAuthFailure();
    }
  }, [user, handleAuthFailure]);

  const loadNotes = useCallback(async () => {
    if (!user) return;
    setNotesLoading(true);
    setError('');
    try {
      const params = {
        status: activeView === 'archived' ? 'archived' : activeView === 'trash' ? 'trash' : 'active',
        search: search.trim(),
        tagId: selectedTagId,
      };
      if (activeView === 'pinned' && !selectedTagId) params.isPinned = 'true';
      const res = await notesApi.getNotes(params);
      setNotes(res.data || []);
    } catch (err) {
      if (err.status === 401 || err.status === 403) { handleAuthFailure(); return; }
      setError(err.message || 'Failed to load your notes.');
    } finally {
      setNotesLoading(false);
    }
  }, [user, activeView, selectedTagId, search, handleAuthFailure]);

  useEffect(() => { loadMeta(); }, [loadMeta, activeView, selectedTagId]);
  useEffect(() => {
    const timer = setTimeout(() => { loadNotes(); }, 150);
    return () => clearTimeout(timer);
  }, [loadNotes]);

  const runNoteAction = async (id, fn, successMessage) => {
    setBusyNoteId(id);
    setError('');
    try {
      await fn();
      if (successMessage) notify(successMessage);
      await Promise.all([loadNotes(), loadMeta()]);
    } catch (err) {
      if (err.status === 401 || err.status === 403) { handleAuthFailure(); return; }
      notify(err.message || 'Operation failed.', 'error');
    } finally {
      setBusyNoteId(null);
    }
  };

  const handleCreateTag = async (payload) => {
    setError('');
    try {
      await tagsApi.createTag(payload);
      await loadMeta();
      notify(`Tag "${payload.name}" created.`);
      return true;
    } catch (err) {
      notify(err.message || 'Failed to create tag.', 'error');
      return false;
    }
  };

  const handleDeleteTag = async (tagId) => {
    setError('');
    try {
      await tagsApi.deleteTag(tagId);
      if (selectedTagId === tagId) setSelectedTagId('');
      await Promise.all([loadMeta(), loadNotes()]);
      notify('Tag deleted.');
    } catch (err) {
      notify(err.message || 'Failed to delete tag.', 'error');
    }
  };

  const handleToggleTaskStatus = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setBusyTaskId(task._id);
    setError('');
    try {
      const response = await tasksApi.updateTask(task._id, { status: nextStatus });
      setTasks((prev) => prev.map((item) => (item._id === task._id ? response.data : item)));
      notify(nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.');
    } catch (err) {
      if (err.status === 401 || err.status === 403) { handleAuthFailure(); return; }
      notify(err.message || 'Failed to update task.', 'error');
    } finally { setBusyTaskId(null); }
  };

  const handleQuickTaskSubmit = async (e) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    setCreatingTask(true);
    setError('');
    try {
      const title = quickTaskTitle.trim();
      await tasksApi.createTask({ title });
      setQuickTaskTitle('');
      await loadMeta();
      notify(`Task "${title}" added.`);
    } catch (err) {
      if (err.status === 401 || err.status === 403) handleAuthFailure();
      else notify(err.message || 'Failed to create task.', 'error');
    } finally { setCreatingTask(false); }
  };

  const openTasks = useMemo(() => tasks.filter((t) => t.status !== 'completed'), [tasks]);
  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = query ? tasks.filter((t) => `${t.title} ${t.description || ''}`.toLowerCase().includes(query)) : tasks;
    return list.slice(0, 6);
  }, [tasks, search]);

  const activeHeading = useMemo(() => {
    if (selectedTagId === 'none') return 'Untagged Notes';
    if (selectedTagId) {
      const tag = tags.find((t) => t._id === selectedTagId);
      return tag ? `Tag: ${tag.name}` : 'Tagged Notes';
    }
    const labels = { home: 'Workspace Overview', all: 'All Notes', pinned: 'Favorite & Pinned Notes', archived: 'Archived Notes', trash: 'Trash' };
    return labels[activeView] || 'Workspace Overview';
  }, [activeView, selectedTagId, tags]);

  const isOverview = activeView === 'home' && !selectedTagId && !search.trim();
  const todayFormatted = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const displayName = user?.name || user?.username || user?.email?.split('@')[0] || 'there';

  const splitPinned = activeView === 'all' && !selectedTagId && !search.trim();
  const pinnedNotes = splitPinned ? notes.filter((n) => n.isPinned) : [];
  const regularNotes = splitPinned ? notes.filter((n) => !n.isPinned) : notes;

  const renderNoteCard = (note, cardLayout = 'grid') => (
    <NoteCard
      key={note._id}
      note={note}
      tags={tags}
      busy={busyNoteId === note._id}
      layout={cardLayout}
      onOpenEditor={(noteId) => navigate(noteEditPath(noteId))}
      onTogglePin={(noteId) => runNoteAction(noteId, () => notesApi.togglePinNote(noteId), 'Pin status updated.')}
      onToggleArchive={(noteId) => runNoteAction(noteId, () => notesApi.toggleArchiveNote(noteId), 'Archive status updated.')}
      onUpdateTags={(noteId, nextTags) => runNoteAction(noteId, () => notesApi.updateNote(noteId, { tags: nextTags }), 'Note tags updated.')}
      onDelete={(noteId) => runNoteAction(noteId, () => notesApi.deleteNote(noteId), 'Note moved to Trash.')}
      onRestore={(noteId) => runNoteAction(noteId, () => notesApi.restoreNote(noteId), 'Note restored.')}
      onPermanentDelete={(noteId) => runNoteAction(noteId, () => notesApi.permanentDeleteNote(noteId), 'Note permanently deleted.')}
    />
  );

  return (
    <WorkspaceLayout
      hideHeader
      activeView={activeView}
      onSelectView={setActiveView}
      selectedTagId={selectedTagId}
      onSelectTag={setSelectedTagId}
      stats={stats}
      tags={tags}
      onCreateTag={handleCreateTag}
      onDeleteTag={handleDeleteTag}
      openTasksCount={openTasks.length}
      searchQuery={search}
      onSearchChange={setSearch}
    >
      <Alert type="error" message={error} />

      {authLoading ? (
        <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-10 text-center text-[var(--text-muted)]">Loading your workspace...</div>
      ) : user ? (
        <div className="space-y-8">
          {/* Page Header */}
          <div className="space-y-3">
            {/* Row 1: Heading + New Note Button */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[var(--text-primary)]">
                {activeHeading}
              </h1>
              <Link
                to={ROUTES.NOTE_NEW}
                state={{
                  tagId:
                    selectedTagId && selectedTagId !== 'none'
                      ? selectedTagId
                      : '',
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white no-underline hover:opacity-95 transition shadow-sm cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>New Note</span>
              </Link>
            </div>

            {/* Row 2: Welcome User + Date */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-lg font-semibold text-[var(--text-muted)]">
                Welcome back,{' '}
                <span className="text-[var(--color-primary)] font-black text-xl">
                  {displayName}
                </span>
              </p>
              <div className="flex items-center gap-3">
                {(selectedTagId || search.trim()) && (
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth={false}
                    onClick={() => {
                      setSelectedTagId('');
                      setSearch('');
                    }}
                  >
                    Clear filters
                  </Button>
                )}
                <span className="text-sm font-bold text-[var(--text-muted)] bg-[var(--surface)] px-3 py-1.5 rounded-lg border border-[var(--glass-border)] shadow-sm">
                  {todayFormatted}
                </span>
              </div>
            </div>
          </div>

          {isOverview ? (
            <>
              {/* Stat Cards */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Notes', count: stats.active + stats.archived, onClick: () => setActiveView('all'), icon: <FileText className="h-4 w-4" /> },
                  { label: 'Open Tasks', count: openTasks.length, to: '/tasks', icon: <CheckSquare className="h-4 w-4" /> },
                  { label: 'Pinned Notes', count: stats.pinned, onClick: () => setActiveView('pinned'), icon: <Star className="h-4 w-4" /> },
                  { label: 'Tags', count: tags.length, onClick: () => setActiveView('all'), icon: <Tag className="h-4 w-4" /> },
                ].map((stat, idx) => (
                  stat.to ? (
                    <Link key={idx} to={stat.to} className="block rounded-xl border border-[var(--glass-border)] bg-[var(--surface)] p-5 shadow-xs hover:border-[var(--color-primary)] transition no-underline group">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-[var(--text-muted)] group-hover:text-[var(--color-primary)] transition">{stat.label}</p>
                        <span className="text-[var(--text-muted)] opacity-50 group-hover:opacity-100 group-hover:text-[var(--color-primary)] transition">{stat.icon}</span>
                      </div>
                      <p className="text-3xl font-black text-[var(--text-primary)]">{stat.count ?? 0}</p>
                    </Link>
                  ) : (
                    <button key={idx} type="button" onClick={stat.onClick} className="text-left rounded-xl border border-[var(--glass-border)] bg-[var(--surface)] p-5 shadow-xs hover:border-[var(--color-primary)] transition cursor-pointer group">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-[var(--text-muted)] group-hover:text-[var(--color-primary)] transition">{stat.label}</p>
                        <span className="text-[var(--text-muted)] opacity-50 group-hover:opacity-100 group-hover:text-[var(--color-primary)] transition">{stat.icon}</span>
                      </div>
                      <p className="text-3xl font-black text-[var(--text-primary)]">{stat.count ?? 0}</p>
                    </button>
                  )
                ))}
              </section>

              {/* Main Content Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-8 items-start">
                {/* Recent Notes Column */}
                <section className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-[var(--text-primary)]">Recent Notes</h2>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded-xl border border-[var(--glass-border-strong)] bg-[var(--surface)] p-1 shadow-sm">
                        <button type="button" onClick={() => setLayoutMode('grid')} className={`p-1.5 rounded-lg cursor-pointer transition ${layoutMode === 'grid' ? 'bg-[var(--color-primary)] text-white shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`} title="Grid Box View">
                          <LayoutGrid className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setLayoutMode('list')} className={`p-1.5 rounded-lg cursor-pointer transition ${layoutMode === 'list' ? 'bg-[var(--color-primary)] text-white shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`} title="Full Row View">
                          <Rows className="h-4 w-4" />
                        </button>
                      </div>
                      <button type="button" onClick={() => setActiveView('all')} className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer bg-transparent border-0">
                        View All <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {notesLoading && notes.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-12 text-center text-sm text-[var(--text-muted)]">Loading your notes...</div>
                  ) : notes.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-14 text-center space-y-4">
                      <p className="text-base font-bold text-[var(--text-secondary)]">You have not created any notes yet.</p>
                      <Button type="button" fullWidth={false} onClick={() => navigate(ROUTES.NOTE_NEW)}>+ Create Your First Note</Button>
                    </div>
                  ) : (
                    <div className={layoutMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch' : 'flex flex-col gap-3'}>
                      {notes.slice(0, 6).map((note) => renderNoteCard(note, layoutMode))}
                    </div>
                  )}
                </section>

                {/* Task Column */}
                <aside className="space-y-6">
                  {/* Priority Tasks Card */}
                  <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-6 shadow-sm space-y-5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-black text-[var(--text-primary)]">Priority Tasks</h2>
                      <Link to="/tasks" className="text-xs font-bold text-[var(--text-link)] no-underline hover:underline flex items-center gap-1">
                        View all <ChevronRight className="h-3 w-3" />
                      </Link>
                    </div>

                    {visibleTasks.length === 0 ? (
                      <div className="py-8 text-center space-y-3">
                        <p className="text-xs font-medium text-[var(--text-muted)]">No tasks yet.</p>
                        <Link to="/tasks" className="inline-block text-xs font-bold text-[var(--color-primary)] no-underline hover:underline">+ Add Task</Link>
                      </div>
                    ) : (
                      <ul className="divide-y divide-[var(--glass-border)] list-none m-0 p-0">
                        {visibleTasks.map((task) => {
                          const isDone = task.status === 'completed';
                          return (
                            <li key={task._id} className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group">
                              <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                                <input type="checkbox" checked={isDone} disabled={busyTaskId === task._id} onChange={() => handleToggleTaskStatus(task)} className="h-4.5 w-4.5 rounded-md accent-[var(--color-primary)] cursor-pointer shrink-0" />
                                <span className={`text-sm truncate font-semibold ${isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>{task.title}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Add Quick Task Form */}
                  <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-black text-[var(--text-primary)]">Add Quick Task</h2>
                    <form onSubmit={handleQuickTaskSubmit} className="space-y-3">
                      <div className="relative flex items-center">
                        <Plus className="absolute left-3 h-4 w-4 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          value={quickTaskTitle}
                          onChange={(e) => setQuickTaskTitle(e.target.value)}
                          placeholder="What needs to be done?"
                          className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm font-medium"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={creatingTask || !quickTaskTitle.trim()}
                        className="w-full rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
                      >
                        {creatingTask ? 'Adding...' : 'Add Task'}
                      </button>
                    </form>
                  </div>
                </aside>
              </div>
            </>
          ) : (
            /* Filtered View */
            <section className="space-y-6">
              {notesLoading && notes.length === 0 ? (
                <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-12 text-center text-sm text-[var(--text-muted)]">Loading your notes...</div>
              ) : notes.length === 0 ? (
                <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--surface)] p-14 text-center space-y-4">
                  <p className="text-lg font-bold text-[var(--text-secondary)]">No notes in this view yet.</p>
                  <Button type="button" fullWidth={false} onClick={() => navigate(ROUTES.NOTE_NEW)}>+ New Note</Button>
                </div>
              ) : (
                <div className="space-y-8">
                  {pinnedNotes.length > 0 && (
                    <div className="space-y-4">
                      <h2 className="text-sm font-black uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-2"><Star className="h-4 w-4 text-amber-500 fill-amber-500" /> Pinned Notes</h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">{pinnedNotes.map((note) => renderNoteCard(note, 'grid'))}</div>
                    </div>
                  )}
                  {regularNotes.length > 0 && (
                    <div className="space-y-4">
                      {pinnedNotes.length > 0 && <h2 className="text-sm font-black uppercase tracking-wider text-[var(--text-muted)]">Notes</h2>}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">{regularNotes.map((note) => renderNoteCard(note, 'grid'))}</div>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      ) : null}
    </WorkspaceLayout>
  );
}
