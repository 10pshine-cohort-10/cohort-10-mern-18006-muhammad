import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../Alert';
import Button from '../Button';
import NoteCard from './NoteCard';
import * as foldersApi from '../../api/folders';
import * as notesApi from '../../api/notes';
import { ROUTES, noteEditPath } from '../../routes/AppRoutes';

const FOLDER_COLORS = [
  '#6366F1',
  '#A855F7',
  '#22D3EE',
  '#34D399',
  '#FBBF24',
  '#F97316',
  '#F87171',
];

export default function NotesSection({ onAuthError }) {
  const navigate = useNavigate();

  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    archived: 0,
    trash: 0,
    pinned: 0,
  });

  const [activeView, setActiveView] = useState('all');
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [busyNoteId, setBusyNoteId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showFolderForm, setShowFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#6366F1');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const [statsRes, foldersRes] = await Promise.all([
        notesApi.getNoteStats(),
        foldersApi.getFolders(),
      ]);
      if (statsRes?.data) setStats(statsRes.data);
      if (foldersRes?.data) setFolders(foldersRes.data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError?.();
      }
    }
  }, [onAuthError]);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        status:
          activeView === 'archived'
            ? 'archived'
            : activeView === 'trash'
              ? 'trash'
              : 'active',
        search: search.trim(),
        folderId: selectedFolderId,
      };
      if (activeView === 'pinned' && !selectedFolderId) {
        params.isPinned = 'true';
      }
      const res = await notesApi.getNotes(params);
      setNotes(res.data || []);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError?.();
        return;
      }
      setError(err.message || 'Failed to load your notes.');
    } finally {
      setLoading(false);
    }
  }, [activeView, selectedFolderId, search, onAuthError]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadNotes();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadNotes]);

  const runAction = async (id, fn, successMessage) => {
    setBusyNoteId(id);
    setError('');
    setSuccess('');
    try {
      await fn();
      if (successMessage) setSuccess(successMessage);
      await Promise.all([loadNotes(), loadMeta()]);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError?.();
        return;
      }
      setError(err.message || 'Operation failed.');
    } finally {
      setBusyNoteId(null);
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    setError('');
    try {
      await foldersApi.createFolder({
        name: newFolderName.trim(),
        color: newFolderColor,
      });
      setNewFolderName('');
      setShowFolderForm(false);
      await loadMeta();
      setSuccess('Folder created.');
    } catch (err) {
      setError(err.message || 'Failed to create folder.');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleDeleteFolder = async (folderId) => {
    setError('');
    try {
      await foldersApi.deleteFolder(folderId);
      if (selectedFolderId === folderId) setSelectedFolderId('');
      await Promise.all([loadMeta(), loadNotes()]);
      setSuccess('Folder deleted. Its notes were kept.');
    } catch (err) {
      setError(err.message || 'Failed to delete folder.');
    }
  };

  const viewItems = [
    { id: 'all', label: 'All Notes', count: stats.active },
    { id: 'pinned', label: 'Pinned', count: stats.pinned },
    { id: 'archived', label: 'Archived', count: stats.archived },
    { id: 'trash', label: 'Trash', count: stats.trash },
  ];

  const activeHeading = useMemo(() => {
    if (selectedFolderId === 'none') return 'Uncategorized Notes';
    if (selectedFolderId) {
      const folder = folders.find((f) => f._id === selectedFolderId);
      return folder ? `Folder: ${folder.name}` : 'Folder Notes';
    }
    const labels = {
      all: 'All Notes',
      pinned: 'Pinned Notes',
      archived: 'Archived Notes',
      trash: 'Trash',
    };
    return labels[activeView] || 'Your Notes';
  }, [activeView, selectedFolderId, folders]);

  const splitPinned =
    activeView === 'all' && !selectedFolderId && !search.trim();
  const pinnedNotes = splitPinned ? notes.filter((n) => n.isPinned) : [];
  const regularNotes = splitPinned ? notes.filter((n) => !n.isPinned) : notes;

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Left Sidebar: Views & Folders */}
      <aside className="glass-strong rounded-[var(--radius-2xl)] p-5 w-full lg:w-68 shrink-0 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-2 mb-2">
            Views
          </p>
          <ul className="space-y-1">
            {viewItems.map((item) => {
              const selected = activeView === item.id && !selectedFolderId;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setSelectedFolderId('');
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[var(--radius-md)] text-sm cursor-pointer transition ${
                      selected
                        ? 'bg-indigo-500/25 text-white border border-indigo-400/40'
                        : 'text-[var(--text-secondary)] hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-[var(--text-muted)]">
                      {item.count ?? 0}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Folders
            </p>
            <button
              type="button"
              onClick={() => setShowFolderForm((prev) => !prev)}
              className="text-xs text-[var(--text-link)] hover:text-white cursor-pointer px-1.5 py-0.5 rounded hover:bg-white/10"
            >
              {showFolderForm ? 'Close' : '+ New'}
            </button>
          </div>

          {showFolderForm && (
            <form
              onSubmit={handleCreateFolder}
              className="mb-3 space-y-2 p-2.5 rounded-[var(--radius-md)] bg-white/5 border border-white/10"
            >
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                maxLength={80}
                required
                className="glass-input w-full rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {FOLDER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewFolderColor(c)}
                      className={`w-4 h-4 rounded-full cursor-pointer border ${
                        newFolderColor === c
                          ? 'border-white scale-110'
                          : 'border-transparent opacity-70'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Folder color ${c}`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={creatingFolder}
                  className="glass-btn rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer"
                >
                  {creatingFolder ? '...' : 'Save'}
                </button>
              </div>
            </form>
          )}

          <ul className="space-y-1 max-h-56 overflow-y-auto pr-1">
            <li>
              <button
                type="button"
                onClick={() => {
                  setActiveView('all');
                  setSelectedFolderId((prev) =>
                    prev === 'none' ? '' : 'none'
                  );
                }}
                className={`w-full text-left px-3 py-1.5 rounded-[var(--radius-md)] text-sm cursor-pointer transition ${
                  selectedFolderId === 'none'
                    ? 'bg-indigo-500/25 text-white border border-indigo-400/40'
                    : 'text-[var(--text-secondary)] hover:bg-white/5 border border-transparent'
                }`}
              >
                Uncategorized
              </button>
            </li>
            {folders.map((folder) => {
              const selected = selectedFolderId === folder._id;
              return (
                <li
                  key={folder._id}
                  className={`group flex items-center justify-between rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm transition ${
                    selected
                      ? 'bg-indigo-500/25 text-white border border-indigo-400/40'
                      : 'text-[var(--text-secondary)] hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('all');
                      setSelectedFolderId((prev) =>
                        prev === folder._id ? '' : folder._id
                      );
                    }}
                    className="flex-1 flex items-center gap-2 text-left truncate cursor-pointer"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: folder.color || '#F97316' }}
                    />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs text-[var(--text-muted)]">
                      {folder.noteCount ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFolder(folder._id)}
                      className="opacity-0 group-hover:opacity-100 text-xs text-red-400 hover:text-red-300 cursor-pointer px-1"
                      title="Delete folder"
                    >
                      ×
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>

      {/* Main Notes Workspace */}
      <section className="flex-1 w-full glass-strong rounded-[var(--radius-2xl)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold">
              {activeHeading}
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              {loading
                ? 'Loading notes...'
                : `${notes.length} note${notes.length === 1 ? '' : 's'} found`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="glass-input rounded-[var(--radius-md)] px-4 py-2 text-sm sm:w-56"
            />
            <Button
              type="button"
              size="sm"
              fullWidth={false}
              onClick={() =>
                navigate(ROUTES.NOTE_NEW, {
                  state: {
                    folderId:
                      selectedFolderId && selectedFolderId !== 'none'
                        ? selectedFolderId
                        : '',
                  },
                })
              }
            >
              + New Note
            </Button>
          </div>
        </div>

        {(selectedFolderId || search) && (
          <div>
            <Button
              size="sm"
              variant="outline"
              fullWidth={false}
              onClick={() => {
                setSelectedFolderId('');
                setSearch('');
              }}
            >
              Clear filters
            </Button>
          </div>
        )}

        <Alert type="error" message={error} />
        <Alert type="success" message={success} />

        {loading && notes.length === 0 ? (
          <div className="glass rounded-[var(--radius-lg)] p-8 text-center text-[var(--text-muted)]">
            Loading your notes...
          </div>
        ) : notes.length === 0 ? (
          <div className="glass rounded-[var(--radius-lg)] p-10 text-center space-y-4">
            <p className="text-base font-medium">
              {activeView === 'trash'
                ? 'Trash is empty.'
                : search.trim() || selectedFolderId
                  ? 'No matching notes found.'
                  : 'You have not created any notes yet.'}
            </p>
            {activeView !== 'trash' && (
              <Button
                type="button"
                fullWidth={false}
                onClick={() => navigate(ROUTES.NOTE_NEW)}
              >
                + Create Your First Note
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {pinnedNotes.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Pinned Notes
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pinnedNotes.map((note) => (
                    <NoteCard
                      key={note._id}
                      note={note}
                      folders={folders}
                      busy={busyNoteId === note._id}
                      onOpenEditor={(noteId) => navigate(noteEditPath(noteId))}
                      onTogglePin={(noteId) =>
                        runAction(noteId, () => notesApi.togglePinNote(noteId))
                      }
                      onToggleArchive={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.toggleArchiveNote(noteId),
                          'Archive status updated.'
                        )
                      }
                      onMoveToFolder={(noteId, folderId) =>
                        runAction(
                          noteId,
                          () => notesApi.moveNoteToFolder(noteId, folderId),
                          folderId
                            ? 'Note moved to folder.'
                            : 'Note removed from folder.'
                        )
                      }
                      onDelete={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.deleteNote(noteId),
                          'Note moved to trash.'
                        )
                      }
                      onRestore={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.restoreNote(noteId),
                          'Note restored.'
                        )
                      }
                      onPermanentDelete={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.permanentDeleteNote(noteId),
                          'Note permanently deleted.'
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {regularNotes.length > 0 && (
              <div className="space-y-3">
                {pinnedNotes.length > 0 && (
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Other Notes
                  </h3>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {regularNotes.map((note) => (
                    <NoteCard
                      key={note._id}
                      note={note}
                      folders={folders}
                      busy={busyNoteId === note._id}
                      onOpenEditor={(noteId) => navigate(noteEditPath(noteId))}
                      onTogglePin={(noteId) =>
                        runAction(noteId, () => notesApi.togglePinNote(noteId))
                      }
                      onToggleArchive={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.toggleArchiveNote(noteId),
                          'Archive status updated.'
                        )
                      }
                      onMoveToFolder={(noteId, folderId) =>
                        runAction(
                          noteId,
                          () => notesApi.moveNoteToFolder(noteId, folderId),
                          folderId
                            ? 'Note moved to folder.'
                            : 'Note removed from folder.'
                        )
                      }
                      onDelete={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.deleteNote(noteId),
                          'Note moved to trash.'
                        )
                      }
                      onRestore={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.restoreNote(noteId),
                          'Note restored.'
                        )
                      }
                      onPermanentDelete={(noteId) =>
                        runAction(
                          noteId,
                          () => notesApi.permanentDeleteNote(noteId),
                          'Note permanently deleted.'
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
