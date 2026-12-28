import { Star } from 'lucide-react';
import { htmlToPlainText, sanitizeHtml } from '../../utils/sanitizeHtml';

export default function NoteCard({
  note,
  tags = [],
  busy,
  onOpenEditor,
  onTogglePin,
  onToggleArchive,
  onUpdateTags,
  onDelete,
  onRestore,
  onPermanentDelete,
  compact = false,
  layout = 'grid',
}) {
  const accentColor =
    note.color && note.color.toUpperCase() !== '#FFFFFF'
      ? note.color
      : null;

  const isTrash = note.status === 'trash';
  const isArchived = note.status === 'archived';
  const isRow = layout === 'list';
  const sanitizedHtml = sanitizeHtml(note.content || '');
  const hasContent = Boolean(
    htmlToPlainText(sanitizedHtml) || /<img\b/i.test(sanitizedHtml)
  );

  const noteTags = Array.isArray(note.tags) ? note.tags : [];
  const noteTagIds = noteTags.map((t) => String(t._id || t));
  const availableTags = tags.filter((t) => !noteTagIds.includes(String(t._id)));

  const handleAddTag = (tagId) => {
    if (!tagId || !onUpdateTags) return;
    if (noteTagIds.includes(String(tagId))) return;
    onUpdateTags(note._id, [...noteTagIds, tagId]);
  };

  const handleRemoveTag = (tagId) => {
    if (!onUpdateTags) return;
    onUpdateTags(
      note._id,
      noteTagIds.filter((id) => id !== String(tagId))
    );
  };

  const renderTagPills = () =>
    (noteTags.length > 0 || isArchived) && (
      <div
        className="flex flex-wrap items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {noteTags.map((tag) => {
          const id = String(tag._id || tag);
          const name = tag.name || 'Tag';
          const color = tag.color || '#F97316';
          return (
            <span
              key={id}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--surface-muted)] text-[var(--text-secondary)] border border-[var(--glass-border)]"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className="truncate max-w-[100px]">{name}</span>
              {!isTrash && onUpdateTags && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRemoveTag(id)}
                  className="text-[var(--text-muted)] hover:text-red-500 cursor-pointer bg-transparent border-0 p-0 leading-none ml-0.5"
                  title={`Remove tag ${name}`}
                  aria-label={`Remove tag ${name}`}
                >
                  ×
                </button>
              )}
            </span>
          );
        })}
        {isArchived && (
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
            Archived
          </span>
        )}
      </div>
    );

  const renderTagSelect = () =>
    !isTrash && !compact && onUpdateTags ? (
      <select
        id={`add-tag-${note._id}`}
        value=""
        disabled={busy || availableTags.length === 0}
        onChange={(e) => handleAddTag(e.target.value)}
        className="glass-input rounded-md px-2 py-1 text-xs max-w-[140px] truncate cursor-pointer disabled:opacity-50"
        aria-label="Add tag to note"
      >
        <option value="">
          {tags.length === 0
            ? 'No tags yet'
            : availableTags.length === 0
              ? 'No more tags'
              : '+ Add tag'}
        </option>
        {availableTags.map((tag) => (
          <option key={tag._id} value={tag._id}>
            {tag.name}
          </option>
        ))}
      </select>
    ) : null;

  const renderActions = () => (
    <div className="flex items-center gap-2 text-xs font-medium shrink-0">
      {isTrash ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRestore(note._id)}
            className="px-2 py-1 rounded-md text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer bg-transparent border-0"
          >
            Restore
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPermanentDelete(note._id)}
            className="px-2 py-1 rounded-md text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer bg-transparent border-0"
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
            className="px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] cursor-pointer bg-transparent border-0 transition"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleArchive(note._id)}
            className="px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] cursor-pointer bg-transparent border-0 transition"
          >
            {isArchived ? 'Unarchive' : 'Archive'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(note._id)}
            className="px-2 py-1 rounded-md text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer disabled:opacity-50 bg-transparent border-0 transition"
          >
            Trash
          </button>
        </>
      )}
    </div>
  );

  // Full-row horizontal layout
  if (isRow) {
    return (
      <article
        className="w-full min-h-[88px] rounded-xl border border-[var(--glass-border)] bg-[var(--surface)] shadow-xs overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition hover:border-[var(--glass-border-strong)] hover:shadow-md"
        style={
          accentColor ? { borderLeft: `4px solid ${accentColor}` } : undefined
        }
      >
        <div
          className="flex-1 min-w-0 cursor-pointer space-y-1.5"
          onClick={() => !isTrash && onOpenEditor(note._id)}
        >
          <div className="flex items-center gap-2">
            {!isTrash && (
              <button
                type="button"
                disabled={busy}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(note._id);
                }}
                className={`shrink-0 p-0.5 rounded-md cursor-pointer transition bg-transparent border-0 ${
                  note.isPinned
                    ? 'text-amber-500'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
              >
                <Star
                  className={`h-4 w-4 ${note.isPinned ? 'fill-amber-500' : ''}`}
                />
              </button>
            )}
            <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
              {note.title || 'Untitled Note'}
            </h3>
          </div>

          {hasContent ? (
            <div
              className="rich-preview text-sm text-[var(--text-secondary)] line-clamp-1 overflow-hidden"
              dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />
          ) : (
            <p className="text-sm text-[var(--text-muted)] truncate">
              No content yet...
            </p>
          )}

          {renderTagPills()}
        </div>

        <div
          className="flex flex-wrap items-center gap-3 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-[var(--glass-border)]"
          onClick={(e) => e.stopPropagation()}
        >
          {renderTagSelect()}
          {renderActions()}
        </div>
      </article>
    );
  }

  // Uniform Grid Box layout
  return (
    <article
      className="w-full rounded-xl border border-[var(--glass-border)] bg-[var(--surface)] shadow-xs overflow-hidden flex flex-col justify-between transition hover:border-[var(--glass-border-strong)] hover:shadow-md min-h-[210px]"
      style={accentColor ? { borderTop: `3px solid ${accentColor}` } : undefined}
    >
      <div
        className="p-4 sm:p-5 flex-1 cursor-pointer flex flex-col gap-2.5"
        onClick={() => !isTrash && onOpenEditor(note._id)}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-[var(--text-primary)] line-clamp-1 line-clamp-3">
            {note.title || 'Untitled Note'}
          </h3>
          {!isTrash && (
            <button
              type="button"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(note._id);
              }}
              className={`shrink-0 p-1 rounded-md cursor-pointer transition bg-transparent border-0 ${
                note.isPinned
                  ? 'text-amber-500'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title={note.isPinned ? 'Unpin note' : 'Pin note'}
              aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
            >
              <Star
                className={`h-4 w-4 ${note.isPinned ? 'fill-amber-500' : ''}`}
              />
            </button>
          )}
        </div>

        {hasContent ? (
          <div
            className="rich-preview text-sm text-[var(--text-secondary)] flex-1 overflow-hidden line-clamp-3"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        ) : (
          <p className="text-sm text-[var(--text-muted)] flex-1">
            No content yet...
          </p>
        )}

        <div className="pt-1">{renderTagPills()}</div>
      </div>

      {/* Footer: Tag selector + Actions */}
      <div
        className="px-4 sm:px-5 py-3 border-t border-[var(--glass-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-muted)]/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {renderTagSelect()}
        </div>
        {renderActions()}
      </div>
    </article>
  );
}
