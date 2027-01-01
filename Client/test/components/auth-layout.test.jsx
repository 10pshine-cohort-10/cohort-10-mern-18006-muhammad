import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AuthLayout from '../../src/components/AuthLayout';

describe('authentication layout', () => {
  it('uses Notify branding in the full-page split layout', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthLayout title="Create account">
          <form aria-label="Registration form" />
        </AuthLayout>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Notify/ })).toHaveAttribute(
      'href',
      '/'
    );
    expect(container.querySelector('main.auth-shell')).toBeInTheDocument();
    expect(screen.getByLabelText('Registration form')).toBeInTheDocument();
  });
});
