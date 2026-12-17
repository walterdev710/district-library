import { validateLoan, timeLeft } from '../../src/js/services/loan-rules.js';

const policy = { maxDays: 28, maxStartAheadDays: 7, defaultDays: 14, maxActiveLoans: 5 };
const now = new Date(2027, 0, 13);
const check = (start, end, active = 0) => validateLoan({ start, end }, policy, active, now);

describe('validateLoan', () => {
  test('a valid loan has no errors', () => {
    expect(check('2027-01-13', '2027-01-27')).toEqual({});
  });

  test('missing dates', () => {
    expect(check('', '')).toEqual({ start: 'Choose the first day of the loan.', end: 'Choose the day you will return the book.' });
  });

  test('dates that are not real', () => {
    const errors = check('2027-13-01', '2027-02-30');
    expect(errors.start).toMatch(/real date/);
    expect(errors.end).toMatch(/real date/);
  });

  test('start in the past', () => {
    expect(check('2027-01-12', '2027-01-20').start).toMatch(/cannot start in the past/);
  });

  test('start too far ahead', () => {
    expect(check('2027-01-21', '2027-01-25').start).toBe('A loan can start at most 7 days ahead, by 20 January 2027.');
  });

  test('end is not checked against an invalid start', () => {
    expect(check('2027-01-12', '2027-01-11').end).toBeUndefined();
  });

  test('end on or before start', () => {
    expect(check('2027-01-15', '2027-01-15').end).toMatch(/after the first day/);
  });

  test('loan too long', () => {
    expect(check('2027-01-13', '2027-02-11').end).toBe('A loan lasts at most 28 days. Return by 10 February 2027 at the latest.');
  });

  test('too many active loans', () => {
    expect(check('2027-01-13', '2027-01-20', 5).form).toMatch(/already have 5 books/);
  });

  test('uses today when no date is given', () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 13, 9) });
    expect(validateLoan({ start: '2027-01-13', end: '2027-01-14' }, policy, 0)).toEqual({});
    jest.useRealTimers();
  });
});

describe('timeLeft', () => {
  const d = (day) => new Date(2027, 0, day);

  test('future loan', () => {
    expect(timeLeft(d(15), d(20), d(13))).toEqual({ text: 'Starts in 2 days', late: false });
  });

  test('running loan', () => {
    expect(timeLeft(d(10), d(20), d(13))).toEqual({ text: 'Due in 7 days', late: false });
  });

  test('due today', () => {
    expect(timeLeft(d(10), d(13), d(13))).toEqual({ text: 'Due today', late: false });
  });

  test('overdue', () => {
    expect(timeLeft(d(1), d(12), d(13))).toEqual({ text: 'Overdue by 1 day', late: true });
  });

  test('uses today when no date is given', () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 13, 9) });
    expect(timeLeft(d(1), d(14)).text).toBe('Due in 1 day');
    jest.useRealTimers();
  });
});
