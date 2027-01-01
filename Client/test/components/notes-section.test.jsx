import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import * as foldersApi from '../../src/api/folders';
import * as notesApi from '../../src/api/notes';
import NotesSection from '../../src/components/notes/NotesSection';

jest.mock('../../src/api/folders', () => ({
  getFolders: jest.fn(),
  createFolder: jest.fn(),
  deleteFolder: jest.fn(),
}));

jest.mock('../../src/api/notes', () => ({
  getNoteStats: jest.fn(),
  getNotes: jest.fn(),
  updateNote: jest.fn(),
  togglePinNote: jest.fn(),
  toggleArchiveNote: jest.fn(),
  moveNoteToFolder: jest.fn(),
  deleteNote: jest.fn(),
  restoreNote: jest.fn(),
  permanentDeleteNote: jest.fn(),
}));

function LocationProbe() {
  const location = useLocation();
  return <p>Current route: {location.pathname}</p>;
}

function renderNotesSection(onAuthError = jest.fn()) {
  return {
    onAuthError,
    ...render(
      <MemoryRouter initialEntries={['/workspace']}>
        <Routes>
          <Route
            path="/workspace"
            element={<NotesSection onAuthError={onAuthError} />}
          />
          <Route path="/notes/new" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    ),
  };
}

describe('notes workspace', () => {
  beforeEach(() => {
    foldersApi.getFolders.mockResolvedValue({ data: [] });
    foldersApi.createFolder.mockResolvedValue({ data: { _id: 'folder-1' } });
    foldersApi.deleteFolder.mockResolvedValue({ success: true });
    notesApi.getNoteStats.mockResolvedValue({
      data: { total: 1, active: 1, archived: 0, trash: 0, pinned: 0 },
    });
    notesApi.getNotes.mockResolvedValue({
      data: [
        {
          _id: 'note-1',
          title: 'Project notes',
          content: '<p>Planning notes</p>',
          status: 'active',
          isPinned: false,
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    notesApi.toggleArchiveNote.mockResolvedValue({ success: true });
  });

  it('loads notes, changes views, and archives a note', async () => {
    const user = userEvent.setup();
    renderNotesSection();

    expect(await screen.findByText('Project notes')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Archived/ }));
    await waitFor(() => {
      expect(notesApi.getNotes).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'archived' })
      );
    });

    await user.click(screen.getByRole('button', { name: /All Notes/ }));
    await screen.findByText('Project notes');
    await user.click(screen.getByRole('button', { name: 'Archive' }));

    expect(await screen.findByText('Archive status updated.')).toBeInTheDocument();
    expect(notesApi.toggleArchiveNote).toHaveBeenCalledWith('note-1');
  });

  it('navigates to the new-note route from the empty state', async () => {
    const user = userEvent.setup();
    notesApi.getNotes.mockResolvedValue({ data: [] });
    renderNotesSection();

    await screen.findByText('You have not created any notes yet.');
    await user.click(screen.getByRole('button', { name: '+ New Note' }));

    expect(await screen.findByText('Current route: /notes/new')).toBeInTheDocument();
  });

  it('notifies the parent when note loading loses authorization', async () => {
    const onAuthError = jest.fn();
    const error = new Error('Session expired');
    error.status = 401;
    notesApi.getNotes.mockRejectedValue(error);
    renderNotesSection(onAuthError);

    await waitFor(() => expect(onAuthError).toHaveBeenCalled());
  });
});
