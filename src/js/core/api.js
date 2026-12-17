// The one place that talks to the server. Every piece of site data (library
// information, books, slides, gallery, contacts) is loaded through this module.
// The "server" is the static JSON in src/api, so the site needs no back end.

export class ApiError extends Error {
  constructor(message, { status, url, cause }) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status; // HTTP status, 0 when the server was not reached
    this.url = url;
  }
}

export function createApi({ baseUrl, fetchImpl, timeout }) {
  const cache = new Map();

  async function request(path) {
    const url = `${baseUrl}${path}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    let response;

    try {
      response = await fetchImpl(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
    } catch (error) {
      const message = error.name === 'AbortError'
        ? `The request for ${url} took longer than ${timeout / 1000} s.`
        : `Could not reach ${url}.`;
      throw new ApiError(message, { status: 0, url, cause: error });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      throw new ApiError(`The server answered ${response.status} for ${url}.`, { status: response.status, url });
    }

    try {
      return await response.json();
    } catch (error) {
      throw new ApiError(`The data at ${url} is not valid JSON.`, { status: response.status, url, cause: error });
    }
  }

  // Successful answers are cached for the session; failed ones are not, so
  // a retry asks the server again.
  function get(path) {
    if (!cache.has(path)) {
      const pending = request(path).catch((error) => {
        cache.delete(path);
        throw error;
      });
      cache.set(path, pending);
    }
    return cache.get(path);
  }

  return {
    request,
    getLibrary: () => get('library.json'),
    getCatalog: () => get('books.json'),
    getSlides: () => get('slides.json'),
    getGallery: () => get('gallery.json'),
    getContacts: () => get('contacts.json'),
  };
}
