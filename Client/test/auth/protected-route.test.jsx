import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../src/context/AuthContext';
import { GuestRoute, ProtectedRoute } from '../../src/components/ProtectedRoute';



function renderProtectedRoute(path = '/private') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/private" element={<p>Private workspace</p>} />
          </Route>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<p>Login screen</p>} />
          </Route>
          <Route path="/dashboard" element={<p>Dashboard screen</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('protected and guest routes', () => {
  it('redirects unauthenticated users away from private pages', () => {
    renderProtectedRoute();

    expect(screen.getByText('Login screen')).toBeInTheDocument();
    expect(screen.queryByText('Private workspace')).not.toBeInTheDocument();
  });

  it('allows a user with a stored token to access private pages', () => {
    localStorage.setItem('accessToken', 'valid-session-token');

    renderProtectedRoute();

    expect(screen.getByText('Private workspace')).toBeInTheDocument();
  });

  it('redirects authenticated users away from guest-only routes', () => {
    localStorage.setItem('accessToken', 'valid-session-token');

    renderProtectedRoute('/login');

    expect(screen.getByText('Dashboard screen')).toBeInTheDocument();
    expect(screen.queryByText('Login screen')).not.toBeInTheDocument();
  });
});
