// Shared test helpers: the real API data, a fake API, a page context and
// a way to let pending promises settle.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', 'src');

export function readJSONFile(name) {
  return JSON.parse(readFileSync(join(root, 'api', name), 'utf8'));
}

export function readIndexBody() {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  return html.slice(html.indexOf('<body'), html.lastIndexOf('</body>') + 7);
}

export const data = {
  library: readJSONFile('library.json'),
  catalog: readJSONFile('books.json'),
  slides: readJSONFile('slides.json'),
  gallery: readJSONFile('gallery.json'),
  contacts: readJSONFile('contacts.json'),
};

export function fakeApi(overrides = {}) {
  return {
    getLibrary: jest.fn(() => Promise.resolve(data.library)),
    getCatalog: jest.fn(() => Promise.resolve(data.catalog)),
    getSlides: jest.fn(() => Promise.resolve(data.slides)),
    getGallery: jest.fn(() => Promise.resolve(data.gallery)),
    getContacts: jest.fn(() => Promise.resolve(data.contacts)),
    ...overrides,
  };
}

// Wednesday 13 January 2027, 12:00 local time.
export const NOW = new Date(2027, 0, 13, 12, 0);

export function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

export function makeCtx(overrides = {}) {
  const view = document.createElement('main');
  document.body.append(view);
  let loans = [];
  return {
    view,
    path: '/x',
    query: {},
    loans: {
      list: () => loans,
      set: (next) => {
        loans = next;
      },
    },
    toast: jest.fn(),
    outbox: { send: jest.fn(() => Promise.resolve({})) },
    openLightbox: jest.fn(),
    now: () => new Date(NOW),
    navigate: jest.fn(),
    replaceQuery: jest.fn(),
    setTrail: jest.fn(),
    scrollToTop: jest.fn(),
    borrow: jest.fn(),
    returnBook: jest.fn(),
    ...overrides,
  };
}

// Lets chains of resolved promises run to the end.
export async function flush() {
  for (let i = 0; i < 30; i += 1) {
    await Promise.resolve();
  }
}

export function click(element) {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

export function setValue(element, value, type = 'input') {
  element.value = value;
  element.dispatchEvent(new Event(type, { bubbles: true }));
}
