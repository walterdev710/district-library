import { createLoanStore, LOANS_KEY } from '../../src/js/services/loans.js';
import { memoryStorage } from '../helpers.js';

describe('createLoanStore', () => {
  test('starts empty', () => {
    const loans = createLoanStore(memoryStorage());
    expect(loans.list()).toEqual([]);
    expect(loans.count()).toBe(0);
    expect(loans.find('b01')).toBeNull();
  });

  test('ignores stored data that is not a list', () => {
    const storage = memoryStorage();
    storage.setItem(LOANS_KEY, '{"a":1}');
    expect(createLoanStore(storage).list()).toEqual([]);
  });

  test('adds, finds and removes loans', () => {
    const loans = createLoanStore(memoryStorage());
    expect(loans.add({ bookId: 'b01', start: '2027-01-13', end: '2027-01-27' })).toBe(true);
    expect(loans.add({ bookId: 'b02', start: '2027-01-13', end: '2027-01-20' })).toBe(true);
    expect(loans.count()).toBe(2);
    expect(loans.find('b01')).toMatchObject({ bookId: 'b01', end: '2027-01-27', createdAt: expect.any(String) });
    expect(loans.remove('b01')).toBe(true);
    expect(loans.list().map((l) => l.bookId)).toEqual(['b02']);
  });
});
