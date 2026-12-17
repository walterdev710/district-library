// Safe JSON access to Web Storage. Private browsing or a full quota makes
// localStorage throw; the app keeps working and reports the failure instead.

export function readJSON(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Storage that lives only in memory, for browsers that block localStorage.
export function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

// Reading window.localStorage itself throws when site data is blocked.
export function getStorage(win) {
  try {
    return win.localStorage;
  } catch {
    return createMemoryStorage();
  }
}
