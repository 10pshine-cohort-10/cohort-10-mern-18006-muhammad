import { useEffect, useRef } from 'react';
import { htmlToPlainText, sanitizeHtml } from '../../utils/sanitizeHtml';

const TOOLBAR_ACTIONS = [
  { label: 'H1', title: 'Heading 1', command: 'formatBlock', value: 'H1' },
  { label: 'H2', title: 'Heading 2', command: 'formatBlock', value: 'H2' },
  { label: 'P', title: 'Paragraph', command: 'formatBlock', value: 'P' },
  { label: 'B', title: 'Bold', command: 'bold', className: 'font-bold' },
  { label: 'I', title: 'Italic', command: 'italic', className: 'italic' },
  { label: 'U', title: 'Underline', command: 'underline', className: 'underline' },
  { label: 'S', title: 'Strikethrough', command: 'strikeThrough', className: 'line-through' },
  { label: '• List', title: 'Bullet list', command: 'insertUnorderedList' },
  { label: '1. List', title: 'Numbered list', command: 'insertOrderedList' },
  { label: '“ Quote', title: 'Blockquote', command: 'formatBlock', value: 'BLOCKQUOTE' },
  { label: 'Clear', title: 'Clear formatting', command: 'removeFormat' },
];

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Start writing your rich text note...',
}) {
  const editorRef = useRef(null);
  const lastHtmlRef = useRef('');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeHtml(value || '');
    if (sanitized !== lastHtmlRef.current && el.innerHTML !== sanitized) {
      el.innerHTML = sanitized;
      lastHtmlRef.current = sanitized;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const cleaned = sanitizeHtml(el.innerHTML);
    lastHtmlRef.current = cleaned;
    onChange(cleaned);
  };

  const applyFormat = (command, arg = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const html = e.clipboardData?.getData('text/html');
    const text = e.clipboardData?.getData('text/plain') || '';
    if (html) {
      document.execCommand('insertHTML', false, sanitizeHtml(html));
    } else {
      document.execCommand('insertText', false, text);
    }
    emitChange();
  };

  const plainText = htmlToPlainText(value);
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;

  return (
    <div className="glass-input rounded-[var(--radius-lg)] overflow-hidden">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2.5 border-b border-white/15 bg-white/5">
        {TOOLBAR_ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            title={action.title}
            onMouseDown={(e) => {
              e.preventDefault();
              applyFormat(action.command, action.value ?? null);
            }}
            className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs text-[var(--text-secondary)] hover:text-white hover:bg-white/15 border border-white/10 cursor-pointer transition ${
              action.className || ''
            }`}
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Editable Surface */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        className="rich-editor-content min-h-[260px] max-h-[55vh] overflow-y-auto px-4 py-3 text-sm sm:text-base text-[var(--text-primary)] focus:outline-none"
      />

      {/* Footer stats */}
      <div className="px-4 py-2 border-t border-white/10 bg-black/15 flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>Rich text formatting enabled</span>
        <span>
          {wordCount} word{wordCount === 1 ? '' : 's'} · {plainText.length} chars
        </span>
      </div>
    </div>
  );
}

