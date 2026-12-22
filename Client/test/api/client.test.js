import { apiRequest } from '../../src/api/client';

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(data),
  };
}

describe('shared API client', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('attaches the saved bearer token and JSON content type', async () => {
    localStorage.setItem('accessToken', 'session-token');
    global.fetch.mockResolvedValue(jsonResponse({ success: true }));

    await apiRequest('/api/notes');

    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('/api/notes');
    expect(options.credentials).toBe('include');
    expect(options.headers.get('Authorization')).toBe('Bearer session-token');
    expect(options.headers.get('Content-Type')).toBe('application/json');
  });

  it('does not set a content type for multipart uploads', async () => {
    const formData = new FormData();
    formData.append('image', new File(['image'], 'note.png', { type: 'image/png' }));
    global.fetch.mockResolvedValue(jsonResponse({ success: true }));

    await apiRequest('/api/uploads', { method: 'POST', body: formData });

    const [, options] = global.fetch.mock.calls[0];
    expect(options.body).toBe(formData);
    expect(options.headers.has('Content-Type')).toBe(false);
    expect(options.headers.has('Authorization')).toBe(false);
  });

  it('surfaces server errors with their status and response data', async () => {
    global.fetch.mockResolvedValue(
      jsonResponse({ message: 'Not allowed', reason: 'inactive' }, 403)
    );

    await expect(apiRequest('/api/private')).rejects.toMatchObject({
      message: 'Not allowed',
      status: 403,
      data: { reason: 'inactive' },
    });
  });

  it('uses a safe fallback for non-JSON server errors', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 503,
      json: jest.fn().mockRejectedValue(new Error('invalid JSON')),
    });

    await expect(apiRequest('/api/private')).rejects.toMatchObject({
      message: 'Unable to reach the server. Please make sure the backend is running.',
      status: 503,
      data: {},
    });
  });
});
