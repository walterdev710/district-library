import { createApi, ApiError } from '../../src/js/core/api.js';

const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });

function makeApi(fetchImpl) {
  return createApi({ baseUrl: 'api/', fetchImpl, timeout: 1000 });
}

describe('ApiError', () => {
  test('keeps status, url and cause', () => {
    const cause = new Error('x');
    const error = new ApiError('msg', { status: 500, url: 'u', cause });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error.status).toBe(500);
    expect(error.url).toBe('u');
    expect(error.cause).toBe(cause);
  });
});

describe('request', () => {
  test('fetches JSON from the base URL with an Accept header', async () => {
    const fetchImpl = jest.fn(() => ok({ a: 1 }));
    await expect(makeApi(fetchImpl).request('x.json')).resolves.toEqual({ a: 1 });
    expect(fetchImpl).toHaveBeenCalledWith('api/x.json', expect.objectContaining({ headers: { Accept: 'application/json' } }));
  });

  test('an HTTP error status becomes an ApiError with that status', async () => {
    const api = makeApi(() => Promise.resolve({ ok: false, status: 404 }));
    await expect(api.request('x.json')).rejects.toMatchObject({ name: 'ApiError', status: 404, url: 'api/x.json' });
  });

  test('a network failure becomes an ApiError with status 0', async () => {
    const api = makeApi(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.request('x.json')).rejects.toMatchObject({ status: 0, message: 'Could not reach api/x.json.' });
  });

  test('a slow answer is aborted after the timeout', async () => {
    jest.useFakeTimers();
    const fetchImpl = (url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    });
    const pending = makeApi(fetchImpl).request('x.json');
    jest.advanceTimersByTime(1000);
    await expect(pending).rejects.toMatchObject({ status: 0, message: 'The request for api/x.json took longer than 1 s.' });
    jest.useRealTimers();
  });

  test('invalid JSON becomes an ApiError', async () => {
    const api = makeApi(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.reject(new SyntaxError('bad')) }));
    await expect(api.request('x.json')).rejects.toMatchObject({ status: 200, message: 'The data at api/x.json is not valid JSON.' });
  });
});

describe('endpoints', () => {
  test('each endpoint loads its JSON file', async () => {
    const fetchImpl = jest.fn((url) => ok(url));
    const api = makeApi(fetchImpl);
    await expect(api.getLibrary()).resolves.toBe('api/library.json');
    await expect(api.getCatalog()).resolves.toBe('api/books.json');
    await expect(api.getSlides()).resolves.toBe('api/slides.json');
    await expect(api.getGallery()).resolves.toBe('api/gallery.json');
    await expect(api.getContacts()).resolves.toBe('api/contacts.json');
  });

  test('successful answers are cached', async () => {
    const fetchImpl = jest.fn(() => ok([]));
    const api = makeApi(fetchImpl);
    await api.getSlides();
    await api.getSlides();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test('failed answers are not cached, so a retry asks again', async () => {
    const fetchImpl = jest.fn()
      .mockImplementationOnce(() => Promise.reject(new TypeError('offline')))
      .mockImplementationOnce(() => ok(['slide']));
    const api = makeApi(fetchImpl);
    await expect(api.getSlides()).rejects.toBeInstanceOf(ApiError);
    await expect(api.getSlides()).resolves.toEqual(['slide']);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
