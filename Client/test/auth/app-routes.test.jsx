import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../src/context/AuthContext';
import AppRoutes from '../../src/routes/AppRoutes';

jest.mock('../../src/pages/Dashboard', () => ({
  __esModule: true,
  default: () => 'Dashboard route',
}));
jest.mock('../../src/pages/Home', () => ({
  __esModule: true,
  default: () => 'Home route',
}));
jest.mock('../../src/pages/Login', () => ({
  __esModule: true,
  default: () => 'Login route',
}));
jest.mock('../../src/pages/NoteEditor', () => ({
  __esModule: true,
  default: () => 'Note editor route',
}));
jest.mock('../../src/pages/Profile', () => ({
  __esModule: true,
  default: () => 'Profile route',
}));
jest.mock('../../src/pages/TaskBoard', () => ({
  __esModule: true,
  default: () => 'Task board route',
}));
jest.mock('../../src/pages/Register', () => ({
  __esModule: true,
  default: () => 'Register route',
}));
function renderAppRoute(path, authenticated = false) {
  if (authenticated) {
    localStorage.setItem('accessToken', 'route-test-token');
  }

  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('application route table', () => {
  it.each([
    ['/', 'Home route'],
    ['/login', 'Login route'],
    ['/register', 'Register route'],
  ])('renders public or guest route %s', (path, label) => {
    renderAppRoute(path);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each([
    ['/dashboard', 'Dashboard route'],
    ['/profile', 'Profile route'],
    ['/tasks', 'Task board route'],
    ['/notes/new', 'Note editor route'],
    ['/notes/64b000000000000000000002', 'Note editor route'],
  ])('renders protected route %s for an authenticated user', (path, label) => {
    renderAppRoute(path, true);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each(['/login', '/register'])(
    'redirects an authenticated user away from guest route %s',
    (path) => {
      renderAppRoute(path, true);

      expect(screen.getByText('Dashboard route')).toBeInTheDocument();
    }
  );

  it('redirects unknown routes to the public home page', () => {
    renderAppRoute('/route-that-does-not-exist');

    expect(screen.getByText('Home route')).toBeInTheDocument();
  });

  it('does not expose the removed OTP verification page', () => {
    renderAppRoute('/verify-otp');

    expect(screen.getByText('Home route')).toBeInTheDocument();
  });
});
