import { readJSON, writeJSON, createMemoryStorage, getStorage } from '../../src/js/core/storage.js';

const broken = {
  getItem() {
    throw new Error('blocked');
  },
  setItem() {
    throw new Error('quota');
  },
};

describe('readJSON / writeJSON', () => {
  test('round trip', () => {
    const storage = createMemoryStorage();
    expect(writeJSON(storage, 'k', { a: 1 })).toBe(true);
    expect(readJSON(storage, 'k', null)).toEqual({ a: 1 });
  });

  test('missing key gives the fallback', () => {
    expect(readJSON(createMemoryStorage(), 'k', [])).toEqual([]);
  });

  test('broken JSON or storage gives the fallback', () => {
    const storage = createMemoryStorage();
    storage.setItem('k', '{oops');
    expect(readJSON(storage, 'k', 'fallback')).toBe('fallback');
    expect(readJSON(broken, 'k', 'fallback')).toBe('fallback');
  });

  test('writeJSON returns false when the browser refuses', () => {
    expect(writeJSON(broken, 'k', 1)).toBe(false);
  });
});

describe('createMemoryStorage', () => {
  test('stores strings and removes them', () => {
    const storage = createMemoryStorage();
    expect(storage.getItem('a')).toBeNull();
    storage.setItem('a', 5);
    expect(storage.getItem('a')).toBe('5');
    storage.removeItem('a');
    expect(storage.getItem('a')).toBeNull();
  });
});

describe('getStorage', () => {
  test('returns localStorage when it is available', () => {
    expect(getStorage(window)).toBe(window.localStorage);
  });

  test('falls back to memory when reading localStorage throws', () => {
    const win = {};
    Object.defineProperty(win, 'localStorage', {
      get() {
        throw new Error('SecurityError');
      },
    });
    const storage = getStorage(win);
    storage.setItem('x', 'y');
    expect(storage.getItem('x')).toBe('y');
  });
});
