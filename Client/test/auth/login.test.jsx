import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Login from '../../src/pages/Login';
import { AuthProvider } from '../../src/context/AuthContext';

function VerificationProbe() {
  const location = useLocation();
  return <p>Verify account for: {location.state?.email}</p>;
}

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<p>Dashboard loaded</p>} />
          <Route path="/verify-otp" element={<VerificationProbe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('login page', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('signs in, stores the session, and navigates to the dashboard', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        accessToken: 'new-session-token',
        user: { name: 'Avery', email: 'avery@example.com' },
      }),
    });
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'avery@example.com');
    await user.type(screen.getByLabelText('Password'), 'strong-password');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Dashboard loaded')).toBeInTheDocument();
    expect(localStorage.getItem('accessToken')).toBe('new-session-token');
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('/api/auth/login');
    expect(JSON.parse(options.body)).toEqual({
      email: 'avery@example.com',
      password: 'strong-password',
    });
  });

  it('shows an authentication error without storing a session', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: jest.fn().mockResolvedValue({ message: 'Invalid email or password' }),
    });
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'bad@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password'
    );
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(screen.queryByText('Dashboard loaded')).not.toBeInTheDocument();
  });

  it('routes unverified accounts to OTP verification with their email', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 403,
      json: jest.fn().mockResolvedValue({
        message: 'Please verify your email before logging in',
      }),
    });
    renderLogin();

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'pending@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form'));

    expect(
      await screen.findByText('Verify account for: pending@example.com')
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(sessionStorage.getItem('pendingEmail')).toBe('pending@example.com')
    );
  });
});
