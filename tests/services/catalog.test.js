import {
  SORTS, AVAILABILITY, bookStatus, matchesSearch, filterBooks, sortBooks,
  normalizeCatalogQuery, catalogQueryFromState, dueSoon,
} from '../../src/js/services/catalog.js';

const now = new Date(2027, 0, 13);
const books = [
  { id: 'a', subject: 'fiction', title: 'Beta', author: 'Zed', year: 1990, callNumber: '800 ZED' },
  { id: 'b', subject: 'history', title: 'alpha', author: 'Young', year: -400, callNumber: '930 YOU', dueInDays: 5 },
  { id: 'c', subject: 'fiction', title: 'Gamma', author: 'Young', year: 2010, callNumber: '800 YOU', dueInDays: 2 },
  { id: 'd', subject: 'history', title: 'Delta', author: 'Xu', year: 1950, callNumber: '940 XU' },
  { id: 'e', subject: 'fiction', title: 'Epsilon', author: 'Wu', year: 1960, callNumber: '800 WU', dueInDays: 5 },
];
const loans = [{ bookId: 'd', start: '2027-01-13', end: '2027-01-20' }];
const statusOf = (book) => bookStatus(book, loans, now);
const ids = (list) => list.map((b) => b.id);

describe('bookStatus', () => {
  test('available', () => {
    expect(bookStatus(books[0], [], now)).toEqual({ state: 'available' });
  });

  test('lent to another reader, due in N days', () => {
    expect(bookStatus(books[1], [], now)).toEqual({ state: 'loaned', due: new Date(2027, 0, 18) });
  });

  test('borrowed by this reader', () => {
    expect(bookStatus(books[3], loans, now)).toEqual({ state: 'mine', start: new Date(2027, 0, 13), due: new Date(2027, 0, 20) });
  });

  test('uses today when no date is given', () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 13, 10) });
    expect(bookStatus(books[2], []).due).toEqual(new Date(2027, 0, 15));
    jest.useRealTimers();
  });
});

describe('matchesSearch', () => {
  test('empty search matches everything', () => {
    expect(matchesSearch(books[0], '  ')).toBe(true);
  });

  test('title, author and call number, any case', () => {
    expect(matchesSearch(books[0], 'BETA')).toBe(true);
    expect(matchesSearch(books[0], 'zed')).toBe(true);
    expect(matchesSearch(books[0], '800')).toBe(true);
    expect(matchesSearch(books[0], 'gamma')).toBe(false);
  });
});

describe('filterBooks', () => {
  const all = { subject: 'all', availability: 'all', search: '' };

  test('no filters', () => {
    expect(filterBooks(books, all, statusOf)).toHaveLength(5);
  });

  test('by subject', () => {
    expect(ids(filterBooks(books, { ...all, subject: 'history' }, statusOf))).toEqual(['b', 'd']);
  });

  test('on the shelf only', () => {
    expect(ids(filterBooks(books, { ...all, availability: 'available' }, statusOf))).toEqual(['a']);
  });

  test('on loan only (including the reader\'s own)', () => {
    expect(ids(filterBooks(books, { ...all, availability: 'loaned' }, statusOf))).toEqual(['b', 'c', 'd', 'e']);
  });

  test('by search', () => {
    expect(ids(filterBooks(books, { ...all, search: 'young' }, statusOf))).toEqual(['b', 'c']);
  });
});

describe('sortBooks', () => {
  test('lists the sort options and availability options', () => {
    expect(SORTS.map((s) => s.id)).toEqual(['title', 'author', 'year-new', 'year-old', 'due']);
    expect(AVAILABILITY.map((a) => a.id)).toEqual(['all', 'available', 'loaned']);
  });

  test('by title, ignoring case; the input is not changed', () => {
    const copy = [...books];
    expect(ids(sortBooks(books, 'title', statusOf))).toEqual(['b', 'a', 'd', 'e', 'c']);
    expect(books).toEqual(copy);
  });

  test('by author, then title', () => {
    expect(ids(sortBooks(books, 'author', statusOf))).toEqual(['e', 'd', 'b', 'c', 'a']);
  });

  test('by year', () => {
    expect(ids(sortBooks(books, 'year-new', statusOf))).toEqual(['c', 'a', 'e', 'd', 'b']);
    expect(ids(sortBooks(books, 'year-old', statusOf))).toEqual(['b', 'd', 'e', 'a', 'c']);
  });

  test('by due date: soonest first, ties by title, books on the shelf last', () => {
    const shelf = { id: 'f', subject: 'fiction', title: 'Aaa', author: 'V', year: 2000, callNumber: '1' };
    expect(ids(sortBooks([...books, shelf], 'due', statusOf))).toEqual(['c', 'b', 'e', 'd', 'f', 'a']);
  });

  test('unknown sort falls back to title', () => {
    expect(ids(sortBooks(books, 'nope', statusOf))).toEqual(['b', 'a', 'd', 'e', 'c']);
  });
});

describe('catalog query <-> state', () => {
  const subjects = [{ id: 'fiction' }, { id: 'history' }];

  test('valid query', () => {
    expect(normalizeCatalogQuery({ subject: 'history', show: 'loaned', sort: 'due', q: 'war', page: '3' }, subjects))
      .toEqual({ subject: 'history', availability: 'loaned', sort: 'due', search: 'war', page: 3 });
  });

  test('invalid values fall back to defaults', () => {
    expect(normalizeCatalogQuery({ subject: 'x', show: 'x', sort: 'x', page: '-2' }, subjects))
      .toEqual({ subject: 'all', availability: 'all', sort: 'title', search: '', page: 1 });
  });

  test('default state gives an empty query', () => {
    expect(catalogQueryFromState({ subject: 'all', availability: 'all', sort: 'title', search: ' ', page: 1 }))
      .toEqual({ subject: undefined, show: undefined, sort: undefined, q: undefined, page: undefined });
  });

  test('other values are kept', () => {
    expect(catalogQueryFromState({ subject: 'history', availability: 'available', sort: 'due', search: 'war ', page: 2 }))
      .toEqual({ subject: 'history', show: 'available', sort: 'due', q: 'war', page: '2' });
  });
});

describe('dueSoon', () => {
  test('books lent to others, soonest first, limited', () => {
    expect(ids(dueSoon(books, statusOf, 2))).toEqual(['c', 'b']);
  });
});
