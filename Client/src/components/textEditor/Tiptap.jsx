import {
  EditorContent,
  EditorContext,
  useCurrentEditor,
  useEditor,
  useEditorState,
} from '@tiptap/react';
import { BubbleMenu, FloatingMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extensions';
import { useEffect, useMemo, useRef, useState } from 'react';
import { htmlToPlainText } from '../../utils/sanitizeHtml';
import { uploadNoteImage } from '../../api/uploads';

function ToolbarButton({ active, disabled, onClick, title, children }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs border transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
        active
          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
          : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--glass-border-strong)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)]'
      }`}
    >
      {children}
    </button>
  );
}

function TiptapToolbar({ onImageSelected, imageUploading }) {
  const { editor } = useCurrentEditor();
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const imageInputRef = useRef(null);

  const editorState = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      return {
        isEditable: instance.isEditable,
        isParagraph: instance.isActive('paragraph'),
        isH1: instance.isActive('heading', { level: 1 }),
        isH2: instance.isActive('heading', { level: 2 }),
        isH3: instance.isActive('heading', { level: 3 }),
        isBold: instance.isActive('bold'),
        isItalic: instance.isActive('italic'),
        isUnderline: instance.isActive('underline'),
        isStrike: instance.isActive('strike'),
        isCode: instance.isActive('code'),
        isCodeBlock: instance.isActive('codeBlock'),
        isBulletList: instance.isActive('bulletList'),
        isOrderedList: instance.isActive('orderedList'),
        isBlockquote: instance.isActive('blockquote'),
        isLink: instance.isActive('link'),
        canUndo: instance.can().chain().focus().undo().run(),
        canRedo: instance.can().chain().focus().redo().run(),
      };
    },
  });

  if (!editor || !editorState) return null;

  const handleToggleLink = () => {
    if (editorState.isLink) {
      editor.chain().focus().unsetLink().run();
      setLinkInputOpen(false);
      setLinkUrl('');
      return;
    }
    const existingHref = editor.getAttributes('link').href || '';
    setLinkUrl(existingHref);
    setLinkInputOpen((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
    } else {
      const normalized = /^https?:\/\/|^mailto:|^\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: normalized })
        .run();
    }
    setLinkInputOpen(false);
    setLinkUrl('');
  };

  return (
    <div className="border-b border-[var(--glass-border)] bg-[var(--surface-muted)] px-3 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {/* History */}
        <ToolbarButton
          title="Undo (Ctrl+Z)"
          disabled={!editorState.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          ↺ Undo
        </ToolbarButton>
        <ToolbarButton
          title="Redo (Ctrl+Y)"
          disabled={!editorState.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          ↻ Redo
        </ToolbarButton>

        <span className="h-4 w-px bg-[var(--glass-border-strong)] mx-0.5" aria-hidden="true" />

        {/* Headings & Paragraph */}
        <ToolbarButton
          title="Paragraph"
          active={editorState.isParagraph}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          P
        </ToolbarButton>
        <ToolbarButton
          title="Heading 1"
          active={editorState.isH1}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          H1
        </ToolbarButton>
        <ToolbarButton
          title="Heading 2"
          active={editorState.isH2}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </ToolbarButton>
        <ToolbarButton
          title="Heading 3"
          active={editorState.isH3}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          H3
        </ToolbarButton>

        <span className="h-4 w-px bg-[var(--glass-border-strong)] mx-0.5" aria-hidden="true" />

        {/* Inline marks */}
        <ToolbarButton
          title="Bold (Ctrl+B)"
          active={editorState.isBold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <span className="font-bold">B</span>
        </ToolbarButton>
        <ToolbarButton
          title="Italic (Ctrl+I)"
          active={editorState.isItalic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <span className="italic">I</span>
        </ToolbarButton>
        <ToolbarButton
          title="Underline (Ctrl+U)"
          active={editorState.isUnderline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <span className="underline">U</span>
        </ToolbarButton>
        <ToolbarButton
          title="Strikethrough"
          active={editorState.isStrike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <span className="line-through">S</span>
        </ToolbarButton>
        <ToolbarButton
          title="Inline Code"
          active={editorState.isCode}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          {'</>'}
        </ToolbarButton>
        <ToolbarButton
          title={editorState.isLink ? 'Remove Link' : 'Add Link'}
          active={editorState.isLink || linkInputOpen}
          onClick={handleToggleLink}
        >
          🔗 Link
        </ToolbarButton>

        <span className="h-4 w-px bg-[var(--glass-border-strong)] mx-0.5" aria-hidden="true" />

        {/* Lists & Blocks */}
        <ToolbarButton
          title="Bullet List"
          active={editorState.isBulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          • List
        </ToolbarButton>
        <ToolbarButton
          title="Numbered List"
          active={editorState.isOrderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1. List
        </ToolbarButton>
        <ToolbarButton
          title="Blockquote"
          active={editorState.isBlockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          “ Quote
        </ToolbarButton>
        <ToolbarButton
          title="Code Block"
          active={editorState.isCodeBlock}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          {'{ } Code Block'}
        </ToolbarButton>
        <ToolbarButton
          title="Horizontal Divider"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          ― Divider
        </ToolbarButton>
        <ToolbarButton
          title="Insert image"
          disabled={imageUploading}
          onClick={() => imageInputRef.current?.click()}
        >
          {imageUploading ? 'Uploading image…' : '▧ Image'}
        </ToolbarButton>
        <ToolbarButton
          title="Line Break"
          onClick={() => editor.chain().focus().setHardBreak().run()}
        >
          ↵ Break
        </ToolbarButton>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          className="hidden"
          aria-label="Choose an image to insert"
          onChange={(event) => {
            const [file] = event.target.files || [];
            if (file) onImageSelected(file);
            event.target.value = '';
          }}
        />

        <span className="h-4 w-px bg-[var(--glass-border-strong)] mx-0.5" aria-hidden="true" />

        {/* Clear formatting */}
        <ToolbarButton
          title="Clear text marks"
          onClick={() => editor.chain().focus().unsetAllMarks().run()}
        >
          Clear Marks
        </ToolbarButton>
        <ToolbarButton
          title="Reset block to paragraph"
          onClick={() => editor.chain().focus().clearNodes().run()}
        >
          Reset Block
        </ToolbarButton>
      </div>

      {linkInputOpen && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              }
            }}
            className="glass-input flex-1 min-w-[200px] rounded-[var(--radius-sm)] px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={applyLink}
            className="glass-btn rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            Apply Link
          </button>
          <button
            type="button"
            onClick={() => {
              setLinkInputOpen(false);
              setLinkUrl('');
            }}
            className="glass-btn-outline rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function EditorStatusBar() {
  const { editor } = useCurrentEditor();
  const [showJsonPreview, setShowJsonPreview] = useState(false);

  const editorState = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      const html = instance.getHTML();
      const plain = htmlToPlainText(html);
      const words = plain ? plain.split(/\s+/).length : 0;
      return {
        isEditable: instance.isEditable,
        words,
        chars: plain.length,
        currentContent: showJsonPreview ? instance.getJSON() : null,
      };
    },
  });

  if (!editor || !editorState) return null;

  return (
    <div className="border-t border-[var(--glass-border)] bg-[var(--surface-muted)]">
      <div className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          <span>Tiptap StarterKit · Headless Editor</span>
          <button
            type="button"
            onClick={() => setShowJsonPreview((prev) => !prev)}
            className="text-[var(--text-link)] hover:text-[var(--text-primary)] cursor-pointer underline bg-transparent border-0 p-0"
          >
            {showJsonPreview ? 'Hide JSON' : 'Inspect JSON'}
          </button>
        </div>
        <span>
          {editorState.words} word{editorState.words === 1 ? '' : 's'} ·{' '}
          {editorState.chars} chars
        </span>
      </div>

      {showJsonPreview && (
        <pre className="px-4 py-3 text-xs text-[var(--text-primary)] bg-[var(--surface)] border-t border-[var(--glass-border)] max-h-48 overflow-auto">
          {JSON.stringify(editorState.currentContent, null, 2)}
        </pre>
      )}
    </div>
  );
}

export default function Tiptap({
  value = '',
  onChange,
  placeholder = 'Start writing your note...',
}) {
  const lastHtmlRef = useRef(value || '');
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
        },
      }),
      Image.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class:
          'rich-editor-content tiptap min-h-[280px] max-h-[55vh] overflow-y-auto px-5 py-4 text-sm sm:text-base text-[var(--text-primary)]',
      },
    },
    onUpdate: ({ editor: instance }) => {
      const html = instance.getHTML();
      lastHtmlRef.current = html;
      onChange?.(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const incoming = value || '';
    if (incoming !== lastHtmlRef.current && editor.getHTML() !== incoming) {
      editor.commands.setContent(incoming, { emitUpdate: false });
      lastHtmlRef.current = incoming;
    }
  }, [editor, value]);

  const handleImageSelected = async (file) => {
    setImageError('');
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Choose an image smaller than 5 MB.');
      return;
    }

    setImageUploading(true);
    try {
      const response = await uploadNoteImage(file);
      const src = response.data?.url;
      if (!src) throw new Error('The server did not return an image URL.');
      if (!editor || editor.isDestroyed) return;

      editor
        .chain()
        .focus()
        .setImage({ src, alt: file.name })
        .run();
    } catch (error) {
      setImageError(error.message || 'Image upload failed.');
    } finally {
      setImageUploading(false);
    }
  };

  const providerValue = useMemo(() => ({ editor }), [editor]);

  return (
    <EditorContext.Provider value={providerValue}>
      <div className="glass-input rounded-[var(--radius-lg)] overflow-hidden">
        <TiptapToolbar
          onImageSelected={handleImageSelected}
          imageUploading={imageUploading}
        />
        {imageError && (
          <p className="px-4 py-2 text-sm text-red-300" role="alert">
            {imageError}
          </p>
        )}

        {editor && (
          <>
            <BubbleMenu
              editor={editor}
              className="rounded-[var(--radius-md)] p-1.5 flex items-center gap-1 bg-[var(--surface)] border border-[var(--glass-border-strong)] shadow-lg"
            >
              <ToolbarButton
                title="Bold"
                active={editor.isActive('bold')}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <span className="font-bold">B</span>
              </ToolbarButton>
              <ToolbarButton
                title="Italic"
                active={editor.isActive('italic')}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <span className="italic">I</span>
              </ToolbarButton>
              <ToolbarButton
                title="Underline"
                active={editor.isActive('underline')}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              >
                <span className="underline">U</span>
              </ToolbarButton>
              <ToolbarButton
                title="Strike"
                active={editor.isActive('strike')}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <span className="line-through">S</span>
              </ToolbarButton>
              <ToolbarButton
                title="Code"
                active={editor.isActive('code')}
                onClick={() => editor.chain().focus().toggleCode().run()}
              >
                {'</>'}
              </ToolbarButton>
              <ToolbarButton
                title="Heading 2"
                active={editor.isActive('heading', { level: 2 })}
                onClick={() =>
                  editor.chain().focus().toggleHeading({ level: 2 }).run()
                }
              >
                H2
              </ToolbarButton>
            </BubbleMenu>

            <FloatingMenu
              editor={editor}
              className="rounded-[var(--radius-md)] p-1.5 flex flex-wrap items-center gap-1 bg-[var(--surface)] border border-[var(--glass-border-strong)] shadow-lg"
            >
              <ToolbarButton
                title="Heading 1"
                active={editor.isActive('heading', { level: 1 })}
                onClick={() =>
                  editor.chain().focus().toggleHeading({ level: 1 }).run()
                }
              >
                H1
              </ToolbarButton>
              <ToolbarButton
                title="Heading 2"
                active={editor.isActive('heading', { level: 2 })}
                onClick={() =>
                  editor.chain().focus().toggleHeading({ level: 2 }).run()
                }
              >
                H2
              </ToolbarButton>
              <ToolbarButton
                title="Bullet List"
                active={editor.isActive('bulletList')}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                • List
              </ToolbarButton>
              <ToolbarButton
                title="Ordered List"
                active={editor.isActive('orderedList')}
                onClick={() =>
                  editor.chain().focus().toggleOrderedList().run()
                }
              >
                1. List
              </ToolbarButton>
              <ToolbarButton
                title="Quote"
                active={editor.isActive('blockquote')}
                onClick={() =>
                  editor.chain().focus().toggleBlockquote().run()
                }
              >
                Quote
              </ToolbarButton>
              <ToolbarButton
                title="Code Block"
                active={editor.isActive('codeBlock')}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                Code
              </ToolbarButton>
              <ToolbarButton
                title="Divider"
                onClick={() =>
                  editor.chain().focus().setHorizontalRule().run()
                }
              >
                Divider
              </ToolbarButton>
            </FloatingMenu>
          </>
        )}

        <EditorContent editor={editor} />

        <EditorStatusBar />
      </div>
    </EditorContext.Provider>
  );
}
