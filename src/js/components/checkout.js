// Checkout dialog: choose the first and the last day of a loan, with validation.

import { today, addDays, parseISO, toISO, daysBetween, formatLong, formatYear, plural } from '../core/dates.js';
import { escapeHTML, showFieldErrors } from '../core/dom.js';
import { validateLoan } from '../services/loan-rules.js';
import { openModal, closeModal, bindModalClose } from './modal.js';

const FIELDS = ['start', 'end', 'form'];

export function initCheckout({ dialog, getActiveLoans, onConfirm }) {
  const form = dialog.querySelector('form');
  const bookBox = dialog.querySelector('[data-checkout-book]');
  const lengthNote = dialog.querySelector('[data-loan-length]');
  const { start: startInput, end: endInput } = form.elements;
  let current = null; // { book, policy }
  let triedSubmit = false;

  bindModalClose(dialog);

  function check() {
    const errors = validateLoan({ start: startInput.value, end: endInput.value }, current.policy, getActiveLoans());
    showFieldErrors(form, FIELDS, errors);
    return errors;
  }

  function updateLength() {
    const days = daysBetween(parseISO(startInput.value), parseISO(endInput.value));
    lengthNote.textContent = days > 0 ? `${plural(days, 'day')}, due back ${formatLong(parseISO(endInput.value))}` : '';
  }

  form.addEventListener('input', () => {
    if (parseISO(startInput.value) && parseISO(endInput.value)) updateLength();
    else lengthNote.textContent = '';
    if (triedSubmit) check();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    triedSubmit = true;
    const errors = check();
    if (Object.keys(errors).length) {
      if (errors.start) startInput.focus();
      else if (errors.end) endInput.focus();
      return;
    }
    closeModal(dialog);
    onConfirm({ bookId: current.book.id, start: startInput.value, end: endInput.value });
  });

  return function open(book, policy) {
    current = { book, policy };
    triedSubmit = false;
    const first = today();
    startInput.value = toISO(first);
    endInput.value = toISO(addDays(first, policy.defaultDays));
    // min/max guide the date picker; validateLoan() still checks typed values.
    startInput.min = toISO(first);
    startInput.max = toISO(addDays(first, policy.maxStartAheadDays));
    endInput.min = toISO(addDays(first, 1));
    endInput.max = toISO(addDays(first, policy.maxStartAheadDays + policy.maxDays));

    bookBox.innerHTML = `
      <p class="checkout__book-title">${escapeHTML(book.title)}</p>
      <p class="checkout__book-meta">${escapeHTML(book.author)}, ${formatYear(book.year)}</p>`;

    showFieldErrors(form, FIELDS, {});
    updateLength();
    // Say straight away when the reader is already at the loan limit.
    if (getActiveLoans() >= policy.maxActiveLoans) check();
    openModal(dialog);
  };
}
