import { apiRequest } from './client';

const BASE = '/api/notes';

export function getNotes(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return apiRequest(`${BASE}${qs ? `?${qs}` : ''}`, { method: 'GET' });
}

export function createNote(payload) {
  return apiRequest(BASE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateNote(id, payload) {
  return apiRequest(`${BASE}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteNote(id) {
  return apiRequest(`${BASE}/${id}`, { method: 'DELETE' });
}

