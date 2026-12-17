// The reader's own loans live in localStorage, so they survive a reload.
// Each loan: { bookId, start: "YYYY-MM-DD", end: "YYYY-MM-DD", createdAt }

import { readJSON, writeJSON } from '../core/storage.js';

export const LOANS_KEY = 'larch-hill-library:loans';

export function createLoanStore(storage) {
  function list() {
    const loans = readJSON(storage, LOANS_KEY, []);
    return Array.isArray(loans) ? loans : [];
  }

  return {
    list,
    count: () => list().length,
    find: (bookId) => list().find((loan) => loan.bookId === bookId) || null,
    // Returns false when the browser refused to save.
    add(loan) {
      return writeJSON(storage, LOANS_KEY, [...list(), { ...loan, createdAt: new Date().toISOString() }]);
    },
    remove(bookId) {
      return writeJSON(storage, LOANS_KEY, list().filter((loan) => loan.bookId !== bookId));
    },
  };
}
