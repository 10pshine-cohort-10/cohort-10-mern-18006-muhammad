import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import WorkspaceLayout from '../../src/components/WorkspaceLayout';

jest.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Test User' },
    logout: jest.fn(),
    logoutAll: jest.fn(),
  }),
}));

jest.mock('../../src/context/NotificationContext', () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    notify: jest.fn(),
    markAllRead: jest.fn(),
    clearNotifications: jest.fn(),
  }),
}));

describe('workspace sidebar navigation', () => {
  it('omits counts from Notes, Tasks, Favorites, Archive, and Trash', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <WorkspaceLayout
                activeView="home"
                stats={{ active: 3, archived: 2, pinned: 1, trash: 4 }}
                tags={[]}
                openTasksCount={5}
              >
                <p>Workspace content</p>
              </WorkspaceLayout>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    const navigation = screen.getByRole('navigation', {
      name: 'Main navigation',
    });
    const navigationItems = [
      ['Notes', 'button'],
      ['Tasks', 'link'],
      ['Favorites', 'button'],
      ['Archive', 'button'],
      ['Trash', 'button'],
    ];

    for (const [label, role] of navigationItems) {
      expect(
        within(navigation).getByRole(role, { name: label })
      ).not.toHaveTextContent(/\b\d+\b/);
    }

    expect(screen.getByText('Tags (0)')).toBeInTheDocument();
  });
});
