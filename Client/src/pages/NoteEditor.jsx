import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import WorkspaceLayout from '../components/WorkspaceLayout';
import Tiptap from '../components/textEditor/Tiptap';
import { useNotifications } from '../context/NotificationContext';
import * as tagsApi from '../api/tags';
import * as notesApi from '../api/notes';

const NOTE_COLORS = [
  '#FFFFFF',
  '#16835D',
  '#247E68',
  '#48A889',
  '#34D399',
  '#FBBF24',
  '#F97316',
  '#F87171',
];

const TAG_COLORS = [
  '#3B82F6',
  '#16835D',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#F97316',
  '#14B8A6',
];

export default function NoteEditor() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotifications();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState(() =>
    location.state?.tagId ? [location.state.tagId] : []
  );
  const [color, setColor] = useState('#FFFFFF');
  const [isPinned, setIsPinned] = useState(false);
  const [status, setStatus] = useState('active');

  const [tags, setTags] = useState([]);
  const [showNewTag, setShowNewTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#3B82F6');
  const [creatingTag, setCreatingTag] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadEditorData() {
      setLoading(true);
      setError('');
      try {
        const tagsRes = await tagsApi.getTags();
        if (!cancelled) {
          setTags(tagsRes.data || []);
        }

        if (isEditMode) {
          const noteRes = await notesApi.getNoteById(id);
          const note = noteRes.data;
          if (!cancelled && note) {
            setTitle(note.title || '');
            setContent(note.content || '');
            setSelectedTagIds(
              Array.isArray(note.tags)
                ? note.tags.map((t) => t._id || t)
                : []
            );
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

  const toggleTag = (tagId) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((item) => item !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const plainContent = content.replace(/<[^>]*>/g, '').trim();
    if (!plainContent) {
      setError('Please add content/body to the note before saving.');
      notify('Please add content/body to the note before saving.', 'error');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        title: title.trim() || 'Untitled Note',
        content,
        tags: selectedTagIds,
        color,
        isPinned,
      };

      if (isEditMode) {
        await notesApi.updateNote(id, payload);
        notify(`Note "${payload.title}" saved successfully.`);
      } else {
        await notesApi.createNote(payload);
        notify(`Note "${payload.title}" created successfully.`);
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to save note');
      notify(err.message || 'Failed to save note', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    setCreatingTag(true);
    setError('');
    try {
      const res = await tagsApi.createTag({
        name: newTagName.trim(),
        color: newTagColor,
      });
      const created = res.data;
      setTags((prev) => [created, ...prev]);
      setSelectedTagIds((prev) => [...prev, created._id]);
      setNewTagName('');
      setShowNewTag(false);
      notify(`Tag "${created.name}" created.`);
    } catch (err) {
      notify(err.message || 'Failed to create tag', 'error');
      setError(err.message || 'Failed to create tag');
    } finally {
      setCreatingTag(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!isEditMode) return;
    setError('');
    try {
      const res = await notesApi.toggleArchiveNote(id);
      const nextStatus =
        res.data?.status || (status === 'archived' ? 'active' : 'archived');
      setStatus(nextStatus);
      notify(nextStatus === 'archived' ? 'Note archived.' : 'Note unarchived.');
    } catch (err) {
      setError(err.message || 'Failed to update archive status');
    }
  };

  const handleDelete = async () => {
    if (!isEditMode) return;
    setError('');
    try {
      await notesApi.deleteNote(id);
      notify('Note moved to Trash.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to delete note');
    }
  };

  return (
    <WorkspaceLayout
      sectionLabel={isEditMode ? 'Edit note' : 'Create a note'}
      description="Put your thoughts down. You can organize and style them as you go."
      actions={
        <>
          <Button
            type="button"
            size="sm"
            variant="outline"
            fullWidth={false}
            onClick={() => navigate('/dashboard')}
          >
            Cancel
          </Button>
          {isEditMode && (
            <>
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
                className="text-red-500 border-red-300/40 hover:bg-red-500/10"
                onClick={handleDelete}
              >
                Delete
              </Button>
            </>
          )}
          <Button
            type="submit"
            form="note-editor-form"
            size="sm"
            fullWidth={false}
            disabled={saving || loading}
          >
            {saving ? 'Saving...' : 'Save note'}
          </Button>
        </>
      }
    >
      <Alert type="error" message={error} />

      {loading ? (
        <div className="glass-strong rounded-[var(--radius-2xl)] p-12 text-center text-[var(--text-muted)]">
          Loading note editor...
        </div>
      ) : (
        <form
          id="note-editor-form"
          onSubmit={handleSave}
          className="glass-strong space-y-6 rounded-[var(--radius-2xl)] p-5 sm:p-8"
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

          {/* Tags, Color & Pin */}
          <div className="grid md:grid-cols-3 gap-4 items-start">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="block text-sm font-medium text-[var(--text-secondary)]">
                  Tags
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewTag((prev) => !prev)}
                  className="text-xs text-[var(--text-link)] hover:text-[var(--color-primary-dark)] cursor-pointer bg-transparent border-0 p-0"
                >
                  {showNewTag ? 'Cancel' : '+ New Tag'}
                </button>
              </div>

              {showNewTag && (
                <div className="space-y-2 rounded-xl border border-[var(--glass-border)] bg-[var(--surface-muted)] p-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateTag();
                        }
                      }}
                      placeholder="Tag name..."
                      maxLength={40}
                      className="glass-input flex-1 rounded-[var(--radius-md)] px-3 py-1.5 text-sm"
                    />
                    <Button
                      type="button"
                      size="sm"
                      fullWidth={false}
                      disabled={creatingTag || !newTagName.trim()}
                      onClick={handleCreateTag}
                    >
                      {creatingTag ? '...' : 'Add'}
                    </Button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {TAG_COLORS.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setNewTagColor(swatch)}
                        className={`h-4 w-4 rounded-full cursor-pointer border ${
                          newTagColor === swatch
                            ? 'border-[var(--text-primary)] scale-110'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: swatch }}
                        aria-label={`Tag color ${swatch}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {tags.length === 0 ? (
                  <span className="text-xs text-[var(--text-muted)]">
                    No tags yet. Create one above.
                  </span>
                ) : (
                  tags.map((tag) => {
                    const active = selectedTagIds.includes(tag._id);
                    return (
                      <button
                        key={tag._id}
                        type="button"
                        onClick={() => toggleTag(tag._id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium border cursor-pointer transition ${
                          active
                            ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                            : 'bg-[var(--surface-muted)] text-[var(--text-secondary)] border-[var(--glass-border)] hover:border-[var(--color-primary)]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: active
                              ? '#ffffff'
                              : tag.color || '#F97316',
                          }}
                        />
                        <span>{tag.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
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
                    className={`w-6 h-6 rounded-full cursor-pointer border-2 transition ${
                      color === swatch
                        ? 'border-emerald-800 ring-2 ring-emerald-200 scale-110'
                        : 'border-slate-300 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Select color ${swatch}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-start md:justify-end pt-5">
              <label className="inline-flex items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer px-3 py-2 rounded-[var(--radius-md)] glass">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="accent-[var(--color-primary)] w-4 h-4"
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
        </form>
      )}
    </WorkspaceLayout>
  );
}
