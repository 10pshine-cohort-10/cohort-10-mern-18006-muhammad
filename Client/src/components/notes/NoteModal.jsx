import { useEffect, useState } from 'react';
import Alert from '../Alert';
import Button from '../Button';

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

export default function NoteModal({ isOpen, note, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState('#FFFFFF');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (note) {
      setTitle(note.title || '');
      setContent(note.content || '');
      setColor(note.color || '#FFFFFF');
      setIsPinned(Boolean(note.isPinned));
    } else {
      setTitle('');
      setContent('');
      setColor('#FFFFFF');
      setIsPinned(false);
    }
  }, [isOpen, note]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({
        title: title.trim() || 'Untitled Note',
        content,
        color,
        isPinned,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
    >
      <div className="glass-strong rounded-[var(--radius-2xl)] w-full max-w-xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 id="note-modal-title" className="text-xl font-semibold">
            {note ? 'Edit Note' : 'Create New Note'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-white text-xl leading-none px-2 py-1 rounded hover:bg-white/10 cursor-pointer"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Alert type="error" message={error} />

          <div className="space-y-1.5">
            <label
              htmlFor="note-title"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Title
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter note title..."
              maxLength={200}
              required
              className="glass-input w-full rounded-[var(--radius-md)] px-4 py-2.5 text-sm sm:text-base"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="note-content"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Content
            </label>
            <textarea
              id="note-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note here..."
              className="glass-input w-full rounded-[var(--radius-md)] px-4 py-3 text-sm sm:text-base resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[var(--text-secondary)]">
                Color
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {NOTE_COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    className={`w-6 h-6 rounded-full cursor-pointer border-2 transition ${
                      color === swatch
                        ? 'border-white scale-110'
                        : 'border-white/20 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Select color ${swatch}`}
                  />
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer pt-5">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="accent-indigo-500 w-4 h-4"
              />
              <span>Pin note</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              fullWidth={false}
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" fullWidth={false} disabled={saving}>
              {saving ? 'Saving...' : note ? 'Save Changes' : 'Create Note'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

