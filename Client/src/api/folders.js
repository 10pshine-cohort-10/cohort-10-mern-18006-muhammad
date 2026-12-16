import { apiRequest } from './client';

const BASE = '/api/folders';

export function getFolders() {
  return apiRequest(BASE, { method: 'GET' });
}

export function createFolder(payload) {
  return apiRequest(BASE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteFolder(id) {
  return apiRequest(`${BASE}/${id}`, { method: 'DELETE' });
}

