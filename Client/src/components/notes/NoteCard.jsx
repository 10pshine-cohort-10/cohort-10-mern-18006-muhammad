export default function NoteCard({ note, onEdit, onDelete, deleting }) {
  const accentColor =
    note.color && note.color.toUpperCase() !== '#FFFFFF'
      ? note.color
      : '#6366F1';

  const formattedDate = note.updatedAt
    ? new Date(note.updatedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <article
      className="glass rounded-[var(--radius-xl)] overflow-hidden flex flex-col justify-between transition hover:border-white/30"
      style={{ borderTop: `3px solid ${accentColor}` }}
    >
      <div
        className="p-5 flex-1 cursor-pointer"
        onClick={() => onEdit(note)}
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-base font-semibold text-[var(--text-primary)] line-clamp-1">
            {note.title || 'Untitled Note'}
          </h3>
          {note.isPinned && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/35 shrink-0">
              Pinned
            </span>
          )}
        </div>

        <p className="text-sm text-[var(--text-secondary)] whitespace-pre-line line-clamp-4 min-h-[3.5rem]">
          {note.content?.trim() ? note.content : 'No content yet...'}
        </p>
      </div>

      <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between gap-2 bg-black/10">
        <span className="text-xs text-[var(--text-muted)]">{formattedDate}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={() => onEdit(note)}
            className="text-xs px-2.5 py-1 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onDelete(note._id)}
            className="text-xs px-2.5 py-1 rounded-[var(--radius-sm)] text-red-300 hover:text-red-200 hover:bg-red-500/15 cursor-pointer disabled:opacity-50"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </article>
  );
}

