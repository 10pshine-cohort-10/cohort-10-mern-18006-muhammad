const TOKEN_KEY = 'accessToken';

export async function apiRequest(url, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const fallbackMessage =
      response.status >= 500
        ? 'Unable to reach the server. Please make sure the backend is running.'
        : 'Request failed';
    const error = new Error(data.message || fallbackMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

