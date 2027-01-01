import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Register from '../../src/pages/Register';
import { AuthProvider } from '../../src/context/AuthContext';

describe('registration page', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('creates an account and opens the workspace without OTP verification', async () => {
    const user = userEvent.setup();
    global.fetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: jest.fn().mockResolvedValue({
        accessToken: 'new-account-token',
        user: { username: 'Jordan Lee', email: 'jordan@example.com' },
      }),
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<p>Workspace loaded</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Username'), 'Jordan Lee');
    await user.type(screen.getByLabelText('Email'), 'jordan@example.com');
    await user.type(screen.getByLabelText('Password'), 'strong-password');
    await user.type(screen.getByLabelText('Confirm Password'), 'strong-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Workspace loaded')).toBeInTheDocument();
    expect(localStorage.getItem('accessToken')).toBe('new-account-token');
    expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({
      username: 'Jordan Lee',
      email: 'jordan@example.com',
      password: 'strong-password',
    });
  });
});
