import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TaskBoard from '../../src/pages/TaskBoard';
import * as tasksApi from '../../src/api/tasks';
import { AuthProvider } from '../../src/context/AuthContext';

jest.mock('../../src/api/tasks', () => ({
  getTasks: jest.fn(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  deleteTask: jest.fn(),
}));

function renderBoard() {
  return render(
    <MemoryRouter initialEntries={['/tasks']}>
      <AuthProvider>
        <Routes>
          <Route path="/tasks" element={<TaskBoard />} />
          <Route path="/login" element={<p>Sign-in page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('task board', () => {
  beforeEach(() => {
    tasksApi.getTasks.mockResolvedValue({ data: [] });
    tasksApi.createTask.mockResolvedValue({
      data: { _id: 'task-1', title: 'Review design', status: 'pending' },
    });
    tasksApi.updateTask.mockResolvedValue({
      data: { _id: 'task-1', title: 'Review design', status: 'in-progress' },
    });
  });

  it('creates a task and shows the workflow columns', async () => {
    const user = userEvent.setup();
    renderBoard();

    expect(await screen.findByRole('heading', { name: 'To do' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'In progress' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Completed' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ New task' }));
    await user.type(screen.getByLabelText('Task name'), 'Review design');
    await user.click(screen.getByRole('button', { name: 'Create task' }));

    await waitFor(() =>
      expect(tasksApi.createTask).toHaveBeenCalledWith({
        title: 'Review design',
        description: '',
        priority: 'medium',
      })
    );
  });

  it('moves tasks between workflow states', async () => {
    const user = userEvent.setup();
    tasksApi.getTasks.mockResolvedValue({
      data: [{ _id: 'task-1', title: 'Review design', status: 'pending', priority: 'high' }],
    });
    renderBoard();

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Move Review design' }),
      'in-progress'
    );

    expect(tasksApi.updateTask).toHaveBeenCalledWith('task-1', {
      status: 'in-progress',
    });
  });
});
