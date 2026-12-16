import { useCallback, useEffect, useState } from 'react';
import Alert from '../Alert';
import Button from '../Button';
import NoteCard from './NoteCard';
import NoteModal from './NoteModal';
import * as notesApi from '../../api/notes';

export default function NotesSection({ onAuthError }) {
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notesApi.getNotes({ search: search.trim() });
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
  }, [search, onAuthError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadNotes();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadNotes]);

  const handleOpenCreate = () => {
    setEditingNote(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (note) => {
    setEditingNote(note);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setError('');
    setSuccess('');
    if (editingNote) {
      await notesApi.updateNote(editingNote._id, payload);
      setSuccess('Note updated successfully.');
    } else {
      await notesApi.createNote(payload);
      setSuccess('Note created successfully.');
    }
    await loadNotes();
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError('');
    setSuccess('');
    try {
      await notesApi.deleteNote(id);
      setNotes((prev) => prev.filter((item) => item._id !== id));
      setSuccess('Note deleted successfully.');
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError?.();
        return;
      }
      setError(err.message || 'Failed to delete note.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="glass-strong rounded-[var(--radius-2xl)] p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold">Your Notes</h2>
          <p className="text-sm text-[var(--text-muted)]">
            {loading
              ? 'Loading your notes...'
              : `${notes.length} note${notes.length === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your notes..."
            className="glass-input rounded-[var(--radius-md)] px-4 py-2 text-sm sm:w-56"
          />
          <Button
            type="button"
            size="sm"
            fullWidth={false}
            onClick={handleOpenCreate}
          >
            + New Note
          </Button>
        </div>
      </div>

      <Alert type="error" message={error} />
      <Alert type="success" message={success} />

      {loading && notes.length === 0 ? (
        <div className="glass rounded-[var(--radius-lg)] p-8 text-center text-[var(--text-muted)]">
          Loading your notes...
        </div>
      ) : notes.length === 0 ? (
        <div className="glass rounded-[var(--radius-lg)] p-10 text-center space-y-4">
          <p className="text-base font-medium">
            {search.trim()
              ? 'No matching notes found.'
              : 'You have not created any notes yet.'}
          </p>
          {!search.trim() && (
            <Button type="button" fullWidth={false} onClick={handleOpenCreate}>
              + Create Your First Note
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {notes.map((note) => (
            <NoteCard
              key={note._id}
              note={note}
              deleting={deletingId === note._id}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <NoteModal
        isOpen={modalOpen}
        note={editingNote}
        onClose={() => {
          setModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSave}
      />
    </section>
  );
}

