import {
  today, parseISO, toISO, addDays, daysBetween, formatLong, formatShort, formatYear, plural,
} from '../../src/js/core/dates.js';

describe('dates', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(2027, 0, 13, 15, 30) }));
  afterEach(() => jest.useRealTimers());

  test('today() is midnight of the current day', () => {
    expect(today()).toEqual(new Date(2027, 0, 13));
  });

  test('parseISO reads YYYY-MM-DD in local time', () => {
    expect(parseISO('2027-02-01')).toEqual(new Date(2027, 1, 1));
  });

  test('parseISO rejects other formats, empty values and dates that do not exist', () => {
    expect(parseISO('01/02/2027')).toBeNull();
    expect(parseISO('')).toBeNull();
    expect(parseISO(undefined)).toBeNull();
    expect(parseISO('2027-02-31')).toBeNull();
  });

  test('toISO pads month and day', () => {
    expect(toISO(new Date(2027, 2, 5))).toBe('2027-03-05');
  });

  test('addDays moves across months', () => {
    expect(addDays(new Date(2027, 0, 30), 3)).toEqual(new Date(2027, 1, 2));
  });

  test('daysBetween counts whole days, negative when b is earlier', () => {
    expect(daysBetween(new Date(2027, 0, 1), new Date(2027, 0, 15))).toBe(14);
    expect(daysBetween(new Date(2027, 0, 15), new Date(2027, 0, 1))).toBe(-14);
  });

  test('formatLong and formatShort', () => {
    expect(formatLong(new Date(2027, 0, 5))).toBe('5 January 2027');
    expect(formatShort(new Date(2027, 0, 5))).toBe('5 Jan 2027');
  });

  test('formatYear writes BC years', () => {
    expect(formatYear(1813)).toBe('1813');
    expect(formatYear(-430)).toBe('c. 430 BC');
  });

  test('plural', () => {
    expect(plural(1, 'day')).toBe('1 day');
    expect(plural(3, 'day')).toBe('3 days');
  });
});
