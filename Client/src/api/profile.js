import { apiRequest } from './client';

export function getProfile() {
  return apiRequest('/api/auth/profile');
}

export function updateProfile(payload) {
  return apiRequest('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
