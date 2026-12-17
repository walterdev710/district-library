// Date helpers. Loan dates are plain calendar days stored as "YYYY-MM-DD",
// always read in local time so a date never shifts across time zones.

const DAY_MS = 24 * 60 * 60 * 1000;

export function today() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseISO(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  // Reject dates like 2027-02-31 that JavaScript would roll over.
  if (date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Whole days from a to b (b later = positive). Rounding absorbs DST shifts.
export function daysBetween(a, b) {
  return Math.round((b - a) / DAY_MS);
}

const longFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const shortFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function formatLong(date) {
  return longFormat.format(date);
}

export function formatShort(date) {
  return shortFormat.format(date);
}

export function formatYear(year) {
  return year < 0 ? `c. ${-year} BC` : String(year);
}

export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
