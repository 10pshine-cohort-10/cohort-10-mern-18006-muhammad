import { apiRequest } from './client';

export function uploadNoteImage(file) {
  const formData = new FormData();
  formData.append('image', file);

  return apiRequest('/api/uploads', {
    method: 'POST',
    body: formData,
  });
}
