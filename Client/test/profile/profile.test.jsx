import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Profile from '../../src/pages/Profile';
import { AuthProvider } from '../../src/context/AuthContext';

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(data),
  };
}

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <AuthProvider>
        <Routes>
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<p>Login screen</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('profile page', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'profile-session-token');
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('loads profile data and persists edited fields for the signed-in user', async () => {
    const user = userEvent.setup();
    global.fetch
      .mockResolvedValueOnce(
        jsonResponse({
          user: {
            name: 'Morgan Lee',
            email: 'morgan@example.com',
            avatar: null,
            profile: {
              bio: 'Existing bio',
              phone: '',
              location: '',
              website: '',
            },
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            name: 'Morgan Lee',
            email: 'morgan@example.com',
            profile: { bio: 'Updated bio' },
          },
        })
      );

    renderProfile();

    const nameInput = await screen.findByLabelText('Full name');
    expect(nameInput).toHaveValue('Morgan Lee');
    expect(screen.getByLabelText('About you')).toHaveValue('Existing bio');

    await user.clear(screen.getByLabelText('About you'));
    await user.type(screen.getByLabelText('About you'), 'Updated bio');
    await user.type(screen.getByLabelText('Location'), 'London');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your profile has been saved.'
    );
    const [url, options] = global.fetch.mock.calls[1];
    expect(url).toBe('/api/auth/profile');
    expect(options.method).toBe('PUT');
    expect(options.headers.get('Authorization')).toBe(
      'Bearer profile-session-token'
    );
    expect(JSON.parse(options.body)).toMatchObject({
      name: 'Morgan Lee',
      profile: {
        bio: 'Updated bio',
        location: 'London',
      },
    });
  });

  it('shows save failures and keeps the editor available', async () => {
    const user = userEvent.setup();
    global.fetch
      .mockResolvedValueOnce(
        jsonResponse({
          user: {
            name: 'Morgan Lee',
            email: 'morgan@example.com',
            profile: {},
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({ message: 'Website must be a valid HTTP or HTTPS URL' }, 400)
      );

    renderProfile();
    await screen.findByLabelText('Full name');
    fireEvent.change(screen.getByLabelText('Website'), {
      target: { value: 'https://example.com' },
    });
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Website must be a valid HTTP or HTTPS URL'
    );
    expect(screen.getByLabelText('Full name')).toBeEnabled();
  });
});
