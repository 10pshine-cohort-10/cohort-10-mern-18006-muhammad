import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as foldersApi from '../../src/api/folders';
import * as notesApi from '../../src/api/notes';
import NoteEditor from '../../src/pages/NoteEditor';
import { AuthProvider } from '../../src/context/AuthContext';

jest.mock('../../src/api/folders', () => ({
  getFolders: jest.fn(),
  createFolder: jest.fn(),
}));

jest.mock('../../src/api/notes', () => ({
  getNoteById: jest.fn(),
  createNote: jest.fn(),
  updateNote: jest.fn(),
  toggleArchiveNote: jest.fn(),
  deleteNote: jest.fn(),
}));

jest.mock('../../src/components/textEditor/Tiptap', () => ({
  __esModule: true,
  default: ({ value, onChange }) =>
    require('react').createElement('textarea', {
      'aria-label': 'Editor content',
      value,
      onChange: (event) => onChange(event.target.value),
    }),
}));

function renderEditor(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/notes/new" element={<NoteEditor />} />
          <Route path="/notes/:id" element={<NoteEditor />} />
          <Route path="/dashboard" element={<p>Notes dashboard</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('note editor', () => {
  beforeEach(() => {
    foldersApi.getFolders.mockResolvedValue({ data: [] });
    foldersApi.createFolder.mockResolvedValue({ data: { _id: 'folder-1' } });
    notesApi.createNote.mockResolvedValue({ data: { _id: 'note-1' } });
    notesApi.updateNote.mockResolvedValue({ success: true });
    notesApi.toggleArchiveNote.mockResolvedValue({ data: { status: 'archived' } });
    notesApi.deleteNote.mockResolvedValue({ success: true });
  });

  it('creates a note, includes editor state, and navigates to the saved note', async () => {
    const user = userEvent.setup();
    notesApi.getNoteById.mockResolvedValue({
      data: {
        _id: 'note-1',
        title: 'Release plan',
        content: 'Ready for review',
        notebookId: null,
        color: '#FFFFFF',
        isPinned: true,
        status: 'active',
      },
    });
    renderEditor('/notes/new');

    await user.type(await screen.findByLabelText('Note Title'), 'Release plan');
    await user.type(screen.getByLabelText('Editor content'), 'Ready for review');
    await user.click(screen.getByLabelText('Pin important note'));
    await user.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Edit note')).toBeInTheDocument();
    expect(notesApi.getNoteById).toHaveBeenCalledWith('note-1');
    expect(notesApi.createNote).toHaveBeenCalledWith({
      title: 'Release plan',
      content: 'Ready for review',
      notebookId: null,
      color: '#FFFFFF',
      isPinned: true,
    });
  });

  it('loads an existing note and saves edits through the update endpoint', async () => {
    const user = userEvent.setup();
    notesApi.getNoteById.mockResolvedValue({
      data: {
        _id: 'note-2',
        title: 'Draft',
        content: '<p>Original</p>',
        notebookId: null,
        color: '#FFFFFF',
        isPinned: false,
        status: 'active',
      },
    });
    renderEditor('/notes/note-2');

    const titleInput = await screen.findByLabelText('Note Title');
    expect(titleInput).toHaveValue('Draft');
    await user.clear(titleInput);
    await user.type(titleInput, 'Final draft');
    await user.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Note saved.')).toBeInTheDocument();
    expect(notesApi.updateNote).toHaveBeenCalledWith('note-2', {
      title: 'Final draft',
      content: '<p>Original</p>',
      notebookId: null,
      color: '#FFFFFF',
      isPinned: false,
    });
  });

  it('displays save errors without leaving the editor', async () => {
    const user = userEvent.setup();
    notesApi.createNote.mockRejectedValue(new Error('Server rejected note'));
    renderEditor('/notes/new');

    await user.type(await screen.findByLabelText('Note Title'), 'Unsaved');
    await user.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Server rejected note'
    );
    expect(screen.getByLabelText('Note Title')).toBeInTheDocument();
  });
});
