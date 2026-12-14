import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Tiptap from '../components/textEditor/Tiptap';
import * as foldersApi from '../api/folders';
import * as notesApi from '../api/notes';

const NOTE_COLORS = [
  '#FFFFFF',
  '#6366F1',
  '#A855F7',
  '#22D3EE',
  '#34D399',
  '#FBBF24',
  '#F97316',
  '#F87171',
];

export default function NoteEditor() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [folderId, setFolderId] = useState(location.state?.folderId || '');
  const [color, setColor] = useState('#FFFFFF');
  const [isPinned, setIsPinned] = useState(false);
  const [status, setStatus] = useState('active');

  const [folders, setFolders] = useState([]);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadEditorData() {
      setLoading(true);
      setError('');
      try {
        const foldersRes = await foldersApi.getFolders();
        if (!cancelled) {
          setFolders(foldersRes.data || []);
        }

        if (isEditMode) {
          const noteRes = await notesApi.getNoteById(id);
          const note = noteRes.data;
          if (!cancelled && note) {
            setTitle(note.title || '');
            setContent(note.content || '');
            setFolderId(note.notebookId?._id || note.notebookId || '');
            setColor(note.color || '#FFFFFF');
            setIsPinned(Boolean(note.isPinned));
            setStatus(note.status || 'active');
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load note editor');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEditorData();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = {
        title: title.trim() || 'Untitled Note',
        content,
        notebookId: folderId || null,
        color,
        isPinned,
      };

      if (isEditMode) {
        await notesApi.updateNote(id, payload);
        setSuccess('Note saved.');
      } else {
        const res = await notesApi.createNote(payload);
        setSuccess('Note created.');
        if (res.data?._id) {
          navigate(`/notes/${res.data._id}`, { replace: true });
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    setError('');
    try {
      const res = await foldersApi.createFolder({ name: newFolderName.trim() });
      const created = res.data;
      setFolders((prev) => [created, ...prev]);
      setFolderId(created._id);
      setNewFolderName('');
      setShowNewFolder(false);
    } catch (err) {
      setError(err.message || 'Failed to create folder');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!isEditMode) return;
    setError('');
    try {
      const res = await notesApi.toggleArchiveNote(id);
      setStatus(res.data?.status || (status === 'archived' ? 'active' : 'archived'));
      setSuccess(
        res.data?.status === 'archived' ? 'Note archived.' : 'Note unarchived.'
      );
    } catch (err) {
      setError(err.message || 'Failed to update archive status');
    }
  };

  const handleDelete = async () => {
    if (!isEditMode) return;
    setError('');
    try {
      await notesApi.deleteNote(id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete note');
    }
  };

  return (
    <div className="relative min-h-screen p-4 sm:p-8">
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg__orb auth-bg__orb--1" />
        <div className="auth-bg__orb auth-bg__orb--2" />
        <div className="auth-bg__orb auth-bg__orb--3" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto space-y-6">
        <header className="glass-strong rounded-[var(--radius-xl)] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="glass-btn-outline rounded-[var(--radius-md)] px-3 py-1.5 text-sm"
            >
              ← Back to Notes
            </Link>
            <span className="text-sm text-[var(--text-muted)]">
              {isEditMode ? 'Edit Note' : 'New Note'}
              {status === 'archived' && ' · Archived'}
            </span>
          </div>

          {isEditMode && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                fullWidth={false}
                onClick={handleToggleArchive}
              >
                {status === 'archived' ? 'Unarchive' : 'Archive'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                fullWidth={false}
                className="text-red-300 border-red-400/35 hover:bg-red-500/15"
                onClick={handleDelete}
              >
                Delete Note
              </Button>
            </div>
          )}
        </header>

        <Alert type="error" message={error} />
        <Alert type="success" message={success} />

        {loading ? (
          <div className="glass-strong rounded-[var(--radius-2xl)] p-12 text-center text-[var(--text-muted)]">
            Loading note editor...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="glass-strong rounded-[var(--radius-2xl)] p-6 sm:p-8 space-y-6"
          >
            {/* Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="editor-title"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Note Title
              </label>
              <input
                id="editor-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter note title..."
                maxLength={200}
                required
                className="glass-input w-full rounded-[var(--radius-md)] px-4 py-3 text-lg font-semibold"
              />
            </div>

            {/* Folder, Color & Pin */}
            <div className="grid md:grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="editor-folder"
                    className="block text-sm font-medium text-[var(--text-secondary)]"
                  >
                    Folder
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewFolder((prev) => !prev)}
                    className="text-xs text-[var(--text-link)] hover:text-white cursor-pointer"
                  >
                    {showNewFolder ? 'Cancel' : '+ New Folder'}
                  </button>
                </div>

                {showNewFolder ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Folder name..."
                      maxLength={80}
                      className="glass-input flex-1 rounded-[var(--radius-md)] px-3 py-2 text-sm"
                    />
                    <Button
                      size="sm"
                      fullWidth={false}
                      disabled={creatingFolder}
                      onClick={handleCreateFolder}
                    >
                      {creatingFolder ? '...' : 'Add'}
                    </Button>
                  </div>
                ) : (
                  <select
                    id="editor-folder"
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className="glass-input w-full rounded-[var(--radius-md)] px-3 py-2.5 text-sm bg-[#1e1b4b]"
                  >
                    <option value="">No Folder (Uncategorized)</option>
                    {folders.map((folder) => (
                      <option key={folder._id} value={folder._id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-[var(--text-secondary)]">
                  Accent Color
                </span>
                <div className="flex flex-wrap items-center gap-2 py-1.5">
                  {NOTE_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setColor(swatch)}
                      className={`w-6 h-6 rounded-full cursor-pointer border-2 transition ${color === swatch
                          ? 'border-white scale-110'
                          : 'border-white/20 opacity-80 hover:opacity-100'
                        }`}
                      style={{ backgroundColor: swatch }}
                      aria-label={`Select color ${swatch}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-start md:justify-end pb-1.5">
                <label className="inline-flex items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer px-3 py-2 rounded-[var(--radius-md)] glass">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="accent-indigo-500 w-4 h-4"
                  />
                  <span>Pin important note</span>
                </label>
              </div>
            </div>

            {/* Rich Text Content */}
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[var(--text-secondary)]">
                Content (Tiptap Rich Text)
              </span>
              <Tiptap value={content} onChange={setContent} />
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                fullWidth={false}
                onClick={() => navigate('/dashboard')}
              >
                Cancel
              </Button>
              <Button type="submit" fullWidth={false} disabled={saving}>
                {saving
                  ? 'Saving...'
                  : isEditMode
                    ? 'Save Note'
                    : 'Create Note'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

