import { initCheckout } from '../../src/js/components/checkout.js';
import { readIndexBody, setValue, data } from '../helpers.js';

const policy = data.library.loanPolicy; // 28 days max, 7 days ahead, 14 by default, 5 loans
const book = { id: 'b01', title: 'Emma', author: 'Jane Austen', year: 1815 };

function setup(activeLoans = 0) {
  document.body.outerHTML = readIndexBody();
  const dialog = document.querySelector('[data-checkout]');
  const onConfirm = jest.fn();
  const open = initCheckout({ dialog, getActiveLoans: () => activeLoans, onConfirm });
  const form = dialog.querySelector('form');
  const submit = () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  const error = (name) => form.querySelector(`[data-error-for="${name}"]`).textContent;
  return { dialog, form, open, onConfirm, submit, error, start: form.elements.start, end: form.elements.end };
}

describe('checkout dialog', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(2027, 0, 13, 10) }));
  afterEach(() => jest.useRealTimers());

  test('opens with today and the default loan length', () => {
    const { dialog, open, start, end } = setup();
    open(book, policy);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(start.value).toBe('2027-01-13');
    expect(end.value).toBe('2027-01-27');
    expect(start.min).toBe('2027-01-13');
    expect(start.max).toBe('2027-01-20');
    expect(end.max).toBe('2027-02-17');
    expect(dialog.querySelector('[data-checkout-book]').textContent).toContain('Emma');
    expect(dialog.querySelector('[data-loan-length]').textContent).toBe('14 days, due back 27 January 2027');
  });

  test('a valid loan closes the dialog and is confirmed', () => {
    const { dialog, open, submit, onConfirm } = setup();
    open(book, policy);
    submit();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(onConfirm).toHaveBeenCalledWith({ bookId: 'b01', start: '2027-01-13', end: '2027-01-27' });
  });

  test('a start in the past is refused and focused', () => {
    const { open, submit, start, error, onConfirm } = setup();
    open(book, policy);
    setValue(start, '2027-01-10');
    submit();
    expect(error('start')).toMatch(/cannot start in the past/);
    expect(start.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(start);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('an end before the start is refused and focused; errors update while typing', () => {
    const { open, submit, end, error, dialog } = setup();
    open(book, policy);
    setValue(end, '2027-01-12');
    expect(dialog.querySelector('[data-loan-length]').textContent).toBe('');
    submit();
    expect(error('end')).toMatch(/after the first day/);
    expect(document.activeElement).toBe(end);
    setValue(end, '2027-01-20');
    expect(error('end')).toBe('');
    expect(dialog.querySelector('[data-loan-length]').textContent).toBe('7 days, due back 20 January 2027');
  });

  test('an unfinished date clears the length note', () => {
    const { open, end, dialog } = setup();
    open(book, policy);
    setValue(end, '');
    expect(dialog.querySelector('[data-loan-length]').textContent).toBe('');
  });

  test('at the loan limit the reader is told at once and cannot borrow', () => {
    const { open, submit, error, onConfirm, start, end } = setup(5);
    open(book, policy);
    expect(error('form')).toMatch(/already have 5 books/);
    submit();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(start);
    expect(document.activeElement).not.toBe(end);
  });
});
