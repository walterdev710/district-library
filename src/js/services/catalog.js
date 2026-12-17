// Catalog logic with no DOM: book status, search, filter and sort.

import { today, addDays, parseISO } from '../core/dates.js';

export const SORTS = [
  { id: 'title', label: 'Title (A to Z)' },
  { id: 'author', label: 'Author (A to Z)' },
  { id: 'year-new', label: 'Year (newest first)' },
  { id: 'year-old', label: 'Year (oldest first)' },
  { id: 'due', label: 'Due date (soonest first)' },
];

export const AVAILABILITY = [
  { id: 'all', label: 'All books' },
  { id: 'available', label: 'On the shelf' },
  { id: 'loaned', label: 'On loan' },
];

// Status of one book, combining the catalog data with the reader's own loans.
//   { state: 'available' }
//   { state: 'loaned', due: Date }              lent to another reader
//   { state: 'mine', start: Date, due: Date }   borrowed by this reader
export function bookStatus(book, loans, now = today()) {
  const mine = loans.find((loan) => loan.bookId === book.id);
  if (mine) return { state: 'mine', start: parseISO(mine.start), due: parseISO(mine.end) };
  if (typeof book.dueInDays === 'number') return { state: 'loaned', due: addDays(now, book.dueInDays) };
  return { state: 'available' };
}

export function matchesSearch(book, search) {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return `${book.title} ${book.author} ${book.callNumber}`.toLowerCase().includes(needle);
}

// options: { subject, availability, search }; statusOf(book) -> bookStatus.
export function filterBooks(books, { subject, availability, search }, statusOf) {
  return books.filter((book) => {
    if (subject !== 'all' && book.subject !== subject) return false;
    if (availability !== 'all') {
      const onShelf = statusOf(book).state === 'available';
      if (onShelf !== (availability === 'available')) return false;
    }
    return matchesSearch(book, search);
  });
}

const byText = (field) => (a, b) => a[field].localeCompare(b[field], 'en', { sensitivity: 'base' });

// Books on loan first, soonest due date first; books on the shelf after them by title.
function byDue(statusOf) {
  return (a, b) => {
    const dueA = statusOf(a).due;
    const dueB = statusOf(b).due;
    if (dueA && dueB) return dueA - dueB || byText('title')(a, b);
    if (dueA || dueB) return dueA ? -1 : 1;
    return byText('title')(a, b);
  };
}

const COMPARATORS = {
  title: () => byText('title'),
  author: () => (a, b) => byText('author')(a, b) || byText('title')(a, b),
  'year-new': () => (a, b) => b.year - a.year,
  'year-old': () => (a, b) => a.year - b.year,
  due: byDue,
};

// Returns a new sorted array; the input is left as it is.
export function sortBooks(books, sort, statusOf) {
  const make = COMPARATORS[sort] || COMPARATORS.title;
  return [...books].sort(make(statusOf));
}

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

// Turns the URL query into a valid catalog state; unknown values fall back to defaults.
export function normalizeCatalogQuery(query, subjects) {
  const page = Number.parseInt(query.page, 10);
  return {
    subject: pick(query.subject, subjects.map((s) => s.id), 'all'),
    availability: pick(query.show, AVAILABILITY.map((a) => a.id), 'all'),
    sort: pick(query.sort, SORTS.map((s) => s.id), 'title'),
    search: typeof query.q === 'string' ? query.q : '',
    page: page > 0 ? page : 1,
  };
}

// The reverse: only non-default values go into the URL.
export function catalogQueryFromState(state) {
  return {
    subject: state.subject === 'all' ? undefined : state.subject,
    show: state.availability === 'all' ? undefined : state.availability,
    sort: state.sort === 'title' ? undefined : state.sort,
    q: state.search.trim() || undefined,
    page: state.page > 1 ? String(state.page) : undefined,
  };
}

// The few books due back soonest, for the home page.
export function dueSoon(books, statusOf, limit) {
  return sortBooks(books.filter((book) => statusOf(book).state === 'loaned'), 'due', statusOf).slice(0, limit);
}
