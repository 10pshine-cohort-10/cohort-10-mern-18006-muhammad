import { getNotes } from '../../src/api/notes';

describe('notes API query construction', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ data: [] }),
    });
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('encodes search values and preserves false-valued filters', async () => {
    await getNotes({ search: 'term&isPinned=true', status: '', isPinned: false });

    expect(global.fetch.mock.calls[0][0]).toBe(
      '/api/notes?search=term%26isPinned%3Dtrue&isPinned=false'
    );
  });
});
