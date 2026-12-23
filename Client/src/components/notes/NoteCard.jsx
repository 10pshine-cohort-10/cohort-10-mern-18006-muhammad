import { htmlToPlainText, sanitizeHtml } from '../../utils/sanitizeHtml';

export default function NoteCard({
  note,
  folders = [],
  busy,
  onOpenEditor,
  onTogglePin,
  onToggleArchive,
  onMoveToFolder,
  onDelete,
  onRestore,
  onPermanentDelete,
}) {
  const accentColor =
    note.color && note.color.toUpperCase() !== '#FFFFFF'
      ? note.color
      : '#6366F1';

  const isTrash = note.status === 'trash';
  const isArchived = note.status === 'archived';
  const sanitizedHtml = sanitizeHtml(note.content || '');
  const hasContent = Boolean(
    htmlToPlainText(sanitizedHtml) || /<img\b/i.test(sanitizedHtml)
  );
  const currentFolderId = note.notebookId?._id || note.notebookId || '';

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
        className="p-5 flex-1 cursor-pointer space-y-2.5"
        onClick={() => !isTrash && onOpenEditor(note._id)}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-[var(--text-primary)] line-clamp-1">
            {note.title || 'Untitled Note'}
          </h3>
          <div
            className="flex items-center gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {!isTrash && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onTogglePin(note._id)}
                className={`text-xs px-2 py-0.5 rounded-full border cursor-pointer transition ${
                  note.isPinned
                    ? 'bg-indigo-500/30 text-indigo-200 border-indigo-400/40'
                    : 'bg-white/5 text-[var(--text-muted)] border-white/10 hover:text-white'
                }`}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
              >
                {note.isPinned ? 'Pinned' : 'Pin'}
              </button>
            )}
          </div>
        </div>

        {hasContent ? (
          <div
            className="rich-preview text-sm text-[var(--text-secondary)] line-clamp-4 min-h-[3.5rem] overflow-hidden"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        ) : (
          <p className="text-sm text-[var(--text-muted)] min-h-[3.5rem]">
            No content yet...
          </p>
        )}

        {/* Folder & Status badges */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {note.notebookId && (
            <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-md bg-white/10 text-[var(--text-primary)] border border-white/15">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: note.notebookId.color || '#F97316' }}
              />
              {note.notebookId.name}
            </span>
          )}
          {isArchived && (
            <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/30">
              Archived
            </span>
          )}
        </div>
      </div>

      {/* Move to folder bar */}
      {!isTrash && (
        <div className="px-5 py-2 border-t border-white/10 bg-black/5 flex items-center justify-between gap-2">
          <label
            htmlFor={`move-folder-${note._id}`}
            className="text-xs text-[var(--text-muted)] shrink-0"
          >
            Folder:
          </label>
          <select
            id={`move-folder-${note._id}`}
            value={currentFolderId}
            disabled={busy}
            onChange={(e) => onMoveToFolder(note._id, e.target.value || null)}
            className="glass-input rounded-[var(--radius-sm)] px-2 py-1 text-xs bg-[#1e1b4b] max-w-[165px]"
          >
            <option value="">Uncategorized</option>
            {folders.map((folder) => (
              <option key={folder._id} value={folder._id}>
                {folder.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Card actions */}
      <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between gap-2 bg-black/15">
        <span className="text-xs text-[var(--text-muted)]">{formattedDate}</span>

        <div className="flex items-center gap-1.5">
          {isTrash ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRestore(note._id)}
                className="text-xs px-2.5 py-1 rounded-[var(--radius-sm)] bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-400/30 cursor-pointer"
              >
                Restore
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onPermanentDelete(note._id)}
                className="text-xs px-2.5 py-1 rounded-[var(--radius-sm)] bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-400/30 cursor-pointer"
              >
                Delete Forever
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onOpenEditor(note._id)}
                className="text-xs px-2 py-1 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggleArchive(note._id)}
                className="text-xs px-2 py-1 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                {isArchived ? 'Unarchive' : 'Archive'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDelete(note._id)}
                className="text-xs px-2 py-1 rounded-[var(--radius-sm)] text-red-300 hover:text-red-200 hover:bg-red-500/15 cursor-pointer disabled:opacity-50"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
