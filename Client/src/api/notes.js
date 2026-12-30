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

export function getNoteStats() {
  return apiRequest(`${BASE}/stats`, { method: 'GET' });
}

export function getNoteById(id) {
  return apiRequest(`${BASE}/${id}`, { method: 'GET' });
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

export function togglePinNote(id) {
  return apiRequest(`${BASE}/${id}/pin`, { method: 'PATCH' });
}

export function toggleArchiveNote(id) {
  return apiRequest(`${BASE}/${id}/archive`, { method: 'PATCH' });
}

export function moveNoteToFolder(id, folderId) {
  return apiRequest(`${BASE}/${id}/move`, {
    method: 'PATCH',
    body: JSON.stringify({ folderId: folderId || null }),
  });
}

export function restoreNote(id) {
  return apiRequest(`${BASE}/${id}/restore`, { method: 'PATCH' });
}

export function deleteNote(id) {
  return apiRequest(`${BASE}/${id}`, { method: 'DELETE' });
}

export function permanentDeleteNote(id) {
  return apiRequest(`${BASE}/${id}/permanent`, { method: 'DELETE' });
}
