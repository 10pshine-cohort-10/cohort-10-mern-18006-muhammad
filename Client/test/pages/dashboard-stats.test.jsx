import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../../src/pages/Dashboard';
import * as notesApi from '../../src/api/notes';
import * as tagsApi from '../../src/api/tags';
import * as tasksApi from '../../src/api/tasks';
import { useAuth } from '../../src/context/AuthContext';
import { useNotifications } from '../../src/context/NotificationContext';

jest.mock('../../src/api/notes', () => ({
  getNoteStats: jest.fn(),
  getNotes: jest.fn(),
  togglePinNote: jest.fn(),
  toggleArchiveNote: jest.fn(),
  updateNote: jest.fn(),
  deleteNote: jest.fn(),
  restoreNote: jest.fn(),
  permanentDeleteNote: jest.fn(),
}));

jest.mock('../../src/api/tags', () => ({
  getTags: jest.fn(),
  createTag: jest.fn(),
  deleteTag: jest.fn(),
}));

jest.mock('../../src/api/tasks', () => ({
  getTasks: jest.fn(),
  getTaskStats: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
}));

jest.mock('../../src/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../src/context/NotificationContext', () => ({
  useNotifications: jest.fn(),
}));

jest.mock('../../src/components/WorkspaceLayout', () => ({
  __esModule: true,
  default: ({ children, onCreateTag, onDeleteTag }) => (
    <div>
      <button
        type="button"
        onClick={() => onCreateTag({ name: 'New tag', color: '#16835D' })}
      >
        Create test tag
      </button>
      <button type="button" onClick={() => onDeleteTag('tag-1')}>
        Delete test tag
      </button>
      {children}
    </div>
  ),
}));

const noteStats = (active, pinned = 0) => ({
  total: active,
  active,
  archived: 0,
  trash: 0,
  pinned,
});

const taskStats = (pendingTasks = 0, inProgressTasks = 0) => ({
  pendingTasks,
  inProgressTasks,
  completedTasks: 0,
});

function renderDashboard(initialEntry = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Dashboard />
    </MemoryRouter>
  );
}

function findStatCard(label, role = 'button') {
  return screen.findByRole(role, { name: new RegExp(label) });
}

describe('dashboard statistics', () => {
  const notify = jest.fn();

  beforeEach(() => {
    useAuth.mockReturnValue({
      user: { _id: 'user-1', name: 'Test User' },
      fetchMe: jest.fn().mockResolvedValue({}),
      refreshAccessToken: jest.fn(),
      clearSession: jest.fn(),
    });
    useNotifications.mockReturnValue({ notify });

    notesApi.getNoteStats.mockResolvedValue({ data: noteStats(0) });
    notesApi.getNotes.mockResolvedValue({ data: [] });
    notesApi.togglePinNote.mockResolvedValue({ success: true });
    notesApi.deleteNote.mockResolvedValue({ success: true });
    tagsApi.getTags.mockResolvedValue({ data: [] });
    tagsApi.createTag.mockResolvedValue({
      data: { _id: 'tag-1', name: 'New tag' },
    });
    tagsApi.deleteTag.mockResolvedValue({ success: true });
    tasksApi.getTasks.mockResolvedValue({ data: [] });
    tasksApi.getTaskStats.mockResolvedValue({ data: taskStats() });
    tasksApi.createTask.mockResolvedValue({ success: true });
    tasksApi.updateTask.mockResolvedValue({
      data: { _id: 'task-1', title: 'Review design', status: 'completed' },
    });
  });

  it('loads active notes, open tasks, pinned notes, and unique tags from APIs', async () => {
    notesApi.getNoteStats.mockResolvedValue({
      data: { ...noteStats(3, 2), archived: 4, trash: 5, total: 12 },
    });
    tasksApi.getTaskStats.mockResolvedValue({ data: taskStats(2, 1) });
    tagsApi.getTags.mockResolvedValue({
      data: [
        { _id: 'tag-1', name: 'Work' },
        { _id: 'tag-2', name: 'Personal' },
      ],
    });
    renderDashboard();

    const totalNotesCard = await findStatCard('Total Notes');
    const openTasksCard = await findStatCard('Open Tasks', 'link');
    const pinnedNotesCard = await findStatCard('Pinned Notes');
    const tagsCard = await findStatCard('Tags');

    expect(within(totalNotesCard).getByText('3')).toBeInTheDocument();
    expect(
      within(openTasksCard).getByText('3')
    ).toBeInTheDocument();
    expect(
      within(pinnedNotesCard).getByText('2')
    ).toBeInTheDocument();
    expect(within(tagsCard).getByText('2')).toBeInTheDocument();
    expect(tasksApi.getTaskStats).toHaveBeenCalledTimes(1);
  });

  it('keeps successful statistics visible when another statistics request fails', async () => {
    notesApi.getNoteStats.mockResolvedValue({ data: noteStats(4, 1) });
    tagsApi.getTags.mockResolvedValue({
      data: [{ _id: 'tag-1', name: 'Work' }],
    });
    tasksApi.getTaskStats.mockRejectedValue(new Error('Task stats unavailable'));
    renderDashboard();

    const totalNotesCard = await findStatCard('Total Notes');
    const openTasksCard = await findStatCard('Open Tasks', 'link');
    const pinnedNotesCard = await findStatCard('Pinned Notes');
    const tagsCard = await findStatCard('Tags');

    expect(within(totalNotesCard).getByText('4')).toBeInTheDocument();
    expect(within(pinnedNotesCard).getByText('1')).toBeInTheDocument();
    expect(within(tagsCard).getByText('1')).toBeInTheDocument();
    expect(within(openTasksCard).getByText('—')).toBeInTheDocument();
    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(
        expect.stringContaining('Unable to load task statistics'),
        'error'
      )
    );
  });

  it('updates the open-task count after task creation and completion', async () => {
    const user = userEvent.setup();
    tasksApi.getTasks
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValue({
        data: [{ _id: 'task-1', title: 'Review design', status: 'pending' }],
      });
    tasksApi.getTaskStats
      .mockResolvedValueOnce({ data: taskStats() })
      .mockResolvedValueOnce({ data: taskStats(1) })
      .mockResolvedValueOnce({ data: taskStats() });
    renderDashboard();

    const openTasksCard = await findStatCard('Open Tasks', 'link');
    expect(within(openTasksCard).getByText('0')).toBeInTheDocument();
    await user.type(
      screen.getByPlaceholderText('What needs to be done?'),
      'Review design'
    );
    await user.click(screen.getByRole('button', { name: 'Add Task' }));
    expect(await within(openTasksCard).findByText('1')).toBeInTheDocument();

    await user.click(await screen.findByRole('checkbox'));

    await waitFor(() =>
      expect(within(openTasksCard).getByText('0')).toBeInTheDocument()
    );
    expect(tasksApi.createTask).toHaveBeenCalledWith({ title: 'Review design' });
    expect(tasksApi.updateTask).toHaveBeenCalledWith('task-1', {
      status: 'completed',
    });
  });

  it('decrements active notes when a note is moved to Trash', async () => {
    const user = userEvent.setup();
    notesApi.getNotes.mockResolvedValue({
      data: [
        {
          _id: 'note-1',
          title: 'Project note',
          content: '<p>Planning</p>',
          status: 'active',
          isPinned: false,
          tags: [],
        },
      ],
    });
    notesApi.getNoteStats
      .mockResolvedValueOnce({ data: noteStats(1) })
      .mockResolvedValueOnce({
        data: { ...noteStats(0), trash: 1, total: 0 },
      });
    renderDashboard();

    const totalNotesCard = await findStatCard('Total Notes');
    expect(await within(totalNotesCard).findByText('1')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Trash' }));

    await waitFor(() =>
      expect(within(totalNotesCard).getByText('0')).toBeInTheDocument()
    );
    expect(notesApi.deleteNote).toHaveBeenCalledWith('note-1');
  });

  it('refreshes the pinned-note count after pinning a note', async () => {
    const user = userEvent.setup();
    notesApi.getNotes.mockResolvedValue({
      data: [
        {
          _id: 'note-1',
          title: 'Project note',
          content: '<p>Planning</p>',
          status: 'active',
          isPinned: false,
          tags: [],
        },
      ],
    });
    notesApi.getNoteStats
      .mockResolvedValueOnce({ data: noteStats(1) })
      .mockResolvedValueOnce({ data: noteStats(1, 1) });
    renderDashboard();

    const pinnedCard = await findStatCard('Pinned Notes');
    expect(await within(pinnedCard).findByText('0')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Pin note' }));

    await waitFor(() =>
      expect(within(pinnedCard).getByText('1')).toBeInTheDocument()
    );
    expect(notesApi.togglePinNote).toHaveBeenCalledWith('note-1');
  });

  it('uses the separate favorite field for the Favorites view and star action', async () => {
    const user = userEvent.setup();
    notesApi.getNotes.mockResolvedValue({
      data: [
        {
          _id: 'note-1',
          title: 'Favorite note',
          content: '<p>Planning</p>',
          status: 'active',
          isFavorite: true,
          isPinned: false,
          tags: [],
        },
      ],
    });
    renderDashboard('/dashboard?view=favorites');

    expect(await screen.findByText('Favorite note')).toBeInTheDocument();
    expect(notesApi.getNotes).toHaveBeenCalledWith(
      expect.objectContaining({ isFavorite: 'true' })
    );
    await user.click(
      screen.getByRole('button', { name: 'Remove from favorites' })
    );

    expect(notesApi.updateNote).toHaveBeenCalledWith('note-1', {
      isFavorite: false,
    });
  });

  it('updates the tag count immediately on creation and deletion', async () => {
    const user = userEvent.setup();
    tagsApi.getTags
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({
        data: [{ _id: 'tag-1', name: 'New tag', noteCount: 0 }],
      })
      .mockResolvedValueOnce({ data: [] });
    renderDashboard();

    const tagsCard = await findStatCard('Tags');
    expect(await within(tagsCard).findByText('0')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create test tag' }));
    await waitFor(() =>
      expect(within(tagsCard).getByText('1')).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: 'Delete test tag' }));
    await waitFor(() =>
      expect(within(tagsCard).getByText('0')).toBeInTheDocument()
    );
    expect(tagsApi.createTag).toHaveBeenCalledTimes(1);
    expect(tagsApi.deleteTag).toHaveBeenCalledWith('tag-1');
  });
});
