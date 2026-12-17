import { loadContacts, renderContacts } from '../../src/js/pages/contacts.js';
import { loadLoans, renderLoans, loanRowsHTML } from '../../src/js/pages/loans.js';
import {
  data, fakeApi, makeCtx, click, flush,
} from '../helpers.js';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('contacts page', () => {
  function setup(overrides) {
    const ctx = makeCtx(overrides);
    renderContacts(ctx, { contacts: data.contacts, library: data.library });
    const form = ctx.view.querySelector('[data-contact-form]');
    const fill = (values) => Object.entries(values).forEach(([name, value]) => {
      form.elements[name].value = value;
    });
    const submit = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
    return { ctx, form, fill, submit };
  }

  const valid = { name: 'Ann', email: 'ann@example.com', topic: 'loans', message: 'Can I renew a loan?' };

  test('loads contacts and library information', async () => {
    await expect(loadContacts(fakeApi())).resolves.toEqual({ contacts: data.contacts, library: data.library });
  });

  test('shows the map with the marker, the address and the opening hours', () => {
    const { ctx } = setup();
    expect(ctx.view.querySelector('.map__tile').getAttribute('src')).toMatch(/^https:\/\/tile\.openstreetmap\.org\/16\//);
    expect(ctx.view.querySelector('.map__marker')).not.toBeNull();
    expect(ctx.view.querySelector('.contacts__address').textContent).toContain('14 Orchard Row');
    expect(ctx.view.querySelector('a[href^="tel:"]').getAttribute('href')).toBe('tel:+15550142290');
    expect(ctx.view.querySelector('.hours')).not.toBeNull();
    expect(ctx.view.querySelectorAll('select[name="topic"] option')).toHaveLength(5);
  });

  test('an invalid message shows errors and focuses the first bad field', () => {
    const { ctx, form, fill, submit } = setup();
    fill({ ...valid, email: 'nope', message: 'short' });
    submit();
    expect(form.querySelector('[data-error-for="email"]').textContent).toMatch(/like name@example.com/);
    expect(form.querySelector('[data-error-for="message"]').textContent).toMatch(/at least 10/);
    expect(document.activeElement).toBe(form.elements.email);
    expect(ctx.outbox.send).not.toHaveBeenCalled();
  });

  test('a valid message is sent, the form is cleared and thanks the reader', async () => {
    const { ctx, form, fill, submit } = setup();
    fill(valid);
    submit();
    expect(ctx.outbox.send).toHaveBeenCalledWith(valid);
    await flush();
    expect(form.elements.name.value).toBe('');
    expect(form.querySelector('[data-form-done]').textContent).toBe('Thank you, Ann. We will answer within two working days.');
  });

  test('a failed send is reported', async () => {
    const outbox = { send: jest.fn(() => Promise.reject(new Error('No space left.'))) };
    const { ctx, fill, submit } = setup({ outbox });
    fill(valid);
    submit();
    await flush();
    expect(ctx.toast).toHaveBeenCalledWith('No space left.', 'error');
  });
});

describe('loans page', () => {
  const books = data.catalog.books;
  const loans = [
    { bookId: 'b05', start: '2027-01-10', end: '2027-01-24' },
    { bookId: 'b01', start: '2026-12-20', end: '2027-01-10' },
    { bookId: 'gone', start: '2027-01-10', end: '2027-01-11' },
  ];

  test('loads the catalog', async () => {
    await expect(loadLoans(fakeApi())).resolves.toBe(data.catalog);
  });

  test('rows: known books only, soonest end first, late loans marked', () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 13, 12) });
    document.body.innerHTML = `<ul>${loanRowsHTML(loans, books)}</ul>`;
    const rows = [...document.querySelectorAll('.loan')];
    expect(rows.map((r) => r.querySelector('.loan__title').textContent)).toEqual(['Pride and Prejudice', 'One Hundred Years of Solitude']);
    expect(rows[0].querySelector('.loan__left--late').textContent).toBe('Overdue by 3 days');
    jest.useRealTimers();
  });

  test('Return removes the loan and redraws; with no loans an empty state shows', () => {
    const ctx = makeCtx();
    ctx.loans.set([loans[0]]);
    ctx.returnBook.mockImplementation(() => ctx.loans.set([]));
    renderLoans(ctx, data.catalog);
    expect(ctx.view.querySelectorAll('.loan')).toHaveLength(1);

    click(ctx.view.querySelector('.loans__list'));
    expect(ctx.returnBook).not.toHaveBeenCalled();

    click(ctx.view.querySelector('[data-return="b05"]'));
    expect(ctx.returnBook).toHaveBeenCalledWith(books.find((b) => b.id === 'b05'));
    expect(ctx.view.querySelector('.state__text').textContent).toBe('You have no books on loan.');
    expect(document.activeElement).toBe(ctx.view.querySelector('[data-view-title]'));
  });
});
