import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import WorkspaceLayout from '../components/WorkspaceLayout';
import { useAuth } from '../context/AuthContext';
import * as tasksApi from '../api/tasks';

const COLUMNS = [
  { id: 'pending', label: 'To do', tone: 'task-column--todo' },
  { id: 'in-progress', label: 'In progress', tone: 'task-column--progress' },
  { id: 'completed', label: 'Completed', tone: 'task-column--done' },
];

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const emptyForm = { title: '', description: '', priority: 'medium' };

export default function TaskBoard() {
  const navigate = useNavigate();
  const { clearSession } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const handleRequestError = useCallback((requestError) => {
    if (requestError.status === 401 || requestError.status === 403) {
      clearSession();
      navigate('/login', { replace: true });
      return;
    }
    setError(requestError.message || 'Unable to complete the task action.');
  }, [clearSession, navigate]);

  const loadTasks = useCallback(async () => {
    try {
      const response = await tasksApi.getTasks({ limit: 100, sort: 'updated' });
      setTasks(response.data || []);
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setLoading(false);
    }
  }, [handleRequestError]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return tasks;
    return tasks.filter((task) =>
      `${task.title} ${task.description || ''}`.toLowerCase().includes(query)
    );
  }, [search, tasks]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId('');
    setShowForm(false);
  };

  const openEditForm = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'medium',
    });
    setShowForm(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
      };
      if (editingId) {
        await tasksApi.updateTask(editingId, payload);
      } else {
        await tasksApi.createTask(payload);
      }
      resetForm();
      await loadTasks();
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (task, status) => {
    setBusyId(task._id);
    setError('');
    try {
      const response = await tasksApi.updateTask(task._id, { status });
      setTasks((current) =>
        current.map((item) => item._id === task._id ? response.data : item)
      );
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setBusyId('');
    }
  };

  const removeTask = async (task) => {
    setBusyId(task._id);
    setError('');
    try {
      await tasksApi.deleteTask(task._id);
      setTasks((current) => current.filter((item) => item._id !== task._id));
    } catch (requestError) {
      handleRequestError(requestError);
    } finally {
      setBusyId('');
    }
  };

  const taskActions = (
    <Button
      type="button"
      size="sm"
      fullWidth={false}
      onClick={() => {
        setForm(emptyForm);
        setEditingId('');
        setShowForm((current) => !current);
      }}
    >
      {showForm && !editingId ? 'Close' : '+ New task'}
    </Button>
  );

  return (
    <WorkspaceLayout
      sectionLabel="Tasks"
      description="Plan your next steps and move each task forward."
      actions={taskActions}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {COLUMNS.map((column) => (
            <span key={column.id} className={`task-summary ${column.tone}`}>
              {column.label}
              <strong>{tasks.filter((task) => task.status === column.id).length}</strong>
            </span>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search tasks..."
          aria-label="Search tasks"
          className="glass-input w-full rounded-[var(--radius-md)] px-4 py-2 text-sm sm:w-64"
        />
      </div>

      {error && <Alert type="error" message={error} />}

      {showForm && (
        <form className="task-form mb-6" onSubmit={handleSubmit}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {editingId ? 'Edit task' : 'Add a task'}
            </h2>
            <button type="button" className="text-sm text-[var(--text-muted)]" onClick={resetForm}>
              Cancel
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="task-field sm:col-span-2">
              Task name
              <input
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="What needs to get done?"
                maxLength={150}
                required
              />
            </label>
            <label className="task-field">
              Description
              <textarea
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="Add details or a few helpful notes..."
                rows={3}
                maxLength={2000}
              />
            </label>
            <label className="task-field">
              Priority
              <select
                value={form.priority}
                onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority[0].toUpperCase() + priority.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="submit" size="sm" fullWidth={false} disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create task'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="task-empty">Loading your tasks...</div>
      ) : (
        <div className="task-board">
          {COLUMNS.map((column) => {
            const columnTasks = visibleTasks.filter((task) => task.status === column.id);
            return (
              <section className={`task-column ${column.tone}`} key={column.id}>
                <header className="task-column__header">
                  <div className="flex items-center gap-2">
                    <span className="task-column__dot" />
                    <h2>{column.label}</h2>
                  </div>
                  <span className="task-column__count">{columnTasks.length}</span>
                </header>
                <div className="task-column__body">
                  {columnTasks.length === 0 ? (
                    <p className="task-column__empty">
                      {search ? 'No matching tasks' : 'Nothing here yet'}
                    </p>
                  ) : columnTasks.map((task) => (
                    <article className="task-card" key={task._id}>
                      <div className="flex items-start justify-between gap-3">
                        <h3>{task.title}</h3>
                        <span className={`task-priority task-priority--${task.priority || 'medium'}`}>
                          {task.priority || 'medium'}
                        </span>
                      </div>
                      {task.description && <p className="task-card__description">{task.description}</p>}
                      <footer className="task-card__footer">
                        <select
                          aria-label={`Move ${task.title}`}
                          value={task.status}
                          disabled={busyId === task._id}
                          onChange={(event) => updateStatus(task, event.target.value)}
                        >
                          {COLUMNS.map((item) => (
                            <option key={item.id} value={item.id}>{item.label}</option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => openEditForm(task)}>Edit</button>
                          <button
                            type="button"
                            className="task-delete"
                            disabled={busyId === task._id}
                            onClick={() => removeTask(task)}
                          >
                            Delete
                          </button>
                        </div>
                      </footer>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </WorkspaceLayout>
  );
}
