// Loan rules: date validation for a new loan and the "days left" note.

import { today, addDays, parseISO, daysBetween, formatLong, plural } from '../core/dates.js';

// Returns one error message per field ("start", "end", "form").
// An empty object means the loan is valid.
export function validateLoan({ start, end }, policy, activeLoans, now = today()) {
  const errors = {};
  const latestStart = addDays(now, policy.maxStartAheadDays);
  const startDate = parseISO(start);
  const endDate = parseISO(end);

  if (!start) {
    errors.start = 'Choose the first day of the loan.';
  } else if (!startDate) {
    errors.start = 'Enter a real date, for example 2027-01-15.';
  } else if (startDate < now) {
    errors.start = 'The loan cannot start in the past. Choose today or a later day.';
  } else if (startDate > latestStart) {
    errors.start = `A loan can start at most ${policy.maxStartAheadDays} days ahead, by ${formatLong(latestStart)}.`;
  }

  if (!end) {
    errors.end = 'Choose the day you will return the book.';
  } else if (!endDate) {
    errors.end = 'Enter a real date, for example 2027-01-29.';
  } else if (!errors.start) {
    const length = daysBetween(startDate, endDate);
    if (length < 1) {
      errors.end = 'The return date must be after the first day of the loan.';
    } else if (length > policy.maxDays) {
      errors.end = `A loan lasts at most ${policy.maxDays} days. Return by ${formatLong(addDays(startDate, policy.maxDays))} at the latest.`;
    }
  }

  if (activeLoans >= policy.maxActiveLoans) {
    errors.form = `You already have ${policy.maxActiveLoans} books on loan. Return one before you borrow another.`;
  }

  return errors;
}

// How long until a loan starts or ends, from the reader's point of view.
export function timeLeft(start, end, now = today()) {
  if (start > now) return { text: `Starts in ${plural(daysBetween(now, start), 'day')}`, late: false };
  const left = daysBetween(now, end);
  if (left > 0) return { text: `Due in ${plural(left, 'day')}`, late: false };
  if (left === 0) return { text: 'Due today', late: false };
  return { text: `Overdue by ${plural(-left, 'day')}`, late: true };
}
