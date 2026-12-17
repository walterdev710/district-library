import { hoursFor, toMinutes, openingStatus } from '../../src/js/services/hours.js';
import { data } from '../helpers.js';

const { hours } = data.library; // Mon-Fri open, Sat 09:00-14:00, Sun closed
const at = (day, h, m = 0) => new Date(2027, 0, day, h, m); // 11 Jan 2027 is a Monday

describe('hours', () => {
  test('hoursFor maps JavaScript days (Sunday = 0) to the Monday-first list', () => {
    expect(hoursFor(hours, 0).day).toBe('Sunday');
    expect(hoursFor(hours, 1).day).toBe('Monday');
  });

  test('toMinutes', () => {
    expect(toMinutes('09:30')).toBe(570);
  });

  test('before opening time', () => {
    expect(openingStatus(hours, at(11, 8))).toEqual({ open: false, text: 'Closed now. Opens today at 10:00.' });
  });

  test('open now', () => {
    expect(openingStatus(hours, at(12, 19, 59))).toEqual({ open: true, text: 'Open now until 20:00.' });
  });

  test('after closing time opens tomorrow', () => {
    expect(openingStatus(hours, at(11, 18))).toEqual({ open: false, text: 'Closed now. Opens tomorrow at 10:00.' });
  });

  test('on a closed day it names the next open day', () => {
    expect(openingStatus(hours, at(16, 15))).toEqual({ open: false, text: 'Closed now. Opens on Monday at 10:00.' });
    expect(openingStatus(hours, at(17, 12))).toEqual({ open: false, text: 'Closed now. Opens tomorrow at 10:00.' });
  });

  test('a library that never opens', () => {
    const closed = hours.map((h) => ({ day: h.day, open: null, close: null }));
    expect(openingStatus(closed, at(11, 12))).toEqual({ open: false, text: 'Closed.' });
  });
});
