import {
  loadCatalog, renderCatalog, catalogTrail, summaryText,
} from '../../src/js/pages/catalog.js';
import {
  data, fakeApi, makeCtx, click, setValue,
} from '../helpers.js';

const catalogData = { ...data.catalog, policy: data.library.loanPolicy };
const titles = (ctx) => [...ctx.view.querySelectorAll('.book-card__title')].map((el) => el.textContent);

function setup(query = {}) {
  document.body.innerHTML = '';
  const ctx = makeCtx({ query });
  renderCatalog(ctx, catalogData);
  const form = ctx.view.querySelector('[data-catalog-form]');
  return { ctx, form, summary: () => ctx.view.querySelector('[data-summary]').textContent };
}

beforeEach(() => jest.useFakeTimers({ now: new Date(2027, 0, 13, 12) }));
afterEach(() => jest.useRealTimers());

describe('helpers', () => {
  test('loadCatalog joins the catalog and the loan policy', async () => {
    await expect(loadCatalog(fakeApi())).resolves.toEqual(catalogData);
  });

  test('catalogTrail adds the subject', () => {
    expect(catalogTrail({ subject: 'all' }, data.catalog.subjects)).toHaveLength(2);
    expect(catalogTrail({ subject: 'history' }, data.catalog.subjects).at(-1))
      .toEqual({ label: 'History', href: '#/catalog?subject=history' });
  });

  test('summaryText', () => {
    expect(summaryText({ total: 0 }, 0)).toBe('No books match these filters.');
    expect(summaryText({ total: 45, from: 11, to: 20 }, 29)).toBe('Showing 11–20 of 45 books, 29 on the shelf now.');
  });
});

describe('catalog page', () => {
  test('first page: 10 books by title, pagination and breadcrumbs', () => {
    const { ctx, summary } = setup();
    expect(ctx.view.querySelectorAll('.book-card')).toHaveLength(10);
    expect(titles(ctx)[0]).toBe('A Brief History of Time');
    expect(summary()).toBe('Showing 1–10 of 45 books, 29 on the shelf now.');
    expect(ctx.view.querySelectorAll('.pagination__button[aria-label]')).toHaveLength(5);
    expect(ctx.setTrail).toHaveBeenLastCalledWith([{ label: 'Home', href: '#/' }, { label: 'Catalog', href: '#/catalog' }]);
    expect(ctx.replaceQuery).toHaveBeenLastCalledWith({});
  });

  test('books on loan show their due date', () => {
    const { ctx } = setup({ q: 'middlemarch' });
    expect(ctx.view.querySelector('.stamp__date').textContent).toBe('19 Jan 2027');
  });

  test('state comes from the URL: subject, availability, sort and page', () => {
    const { ctx, form, summary } = setup({ subject: 'history', show: 'available', sort: 'year-old' });
    expect(form.elements.subject.value).toBe('history');
    expect(titles(ctx)).toEqual(['The Histories', 'The Guns of August', 'The Making of the English Working Class', 'A Distant Mirror', 'The Silk Roads']);
    expect(summary()).toBe('Showing 1–5 of 5 books, 5 on the shelf now.');
    expect(ctx.view.querySelector('[data-pages]').innerHTML).toBe('');
    expect(ctx.setTrail.mock.calls.at(-1)[0].at(-1).label).toBe('History');
  });

  test('a page past the end shows the last page', () => {
    const { ctx } = setup({ page: '9' });
    expect(ctx.view.querySelector('[aria-current="page"]').textContent).toBe('5');
    expect(ctx.replaceQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: '5' }));
  });

  test('typing a search filters and goes back to page 1', () => {
    const { ctx, form } = setup({ page: '3' });
    setValue(form.elements.q, 'tuchman');
    expect(titles(ctx)).toEqual(['A Distant Mirror', 'The Guns of August']);
    expect(ctx.replaceQuery).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'tuchman', page: undefined }));
  });

  test('sorting by due date puts the soonest returns first', () => {
    const { ctx, form } = setup();
    setValue(form.elements.sort, 'due', 'change');
    form.dispatchEvent(new Event('input'));
    expect(titles(ctx).slice(0, 2)).toEqual(['Cosmos', 'Seven Brief Lessons on Physics']);
  });

  test('pagination moves between pages and scrolls to the top', () => {
    const { ctx, summary } = setup();
    click(ctx.view.querySelector('[data-page="2"]'));
    expect(summary()).toMatch(/^Showing 11–20/);
    expect(ctx.scrollToTop).toHaveBeenCalled();
    expect(ctx.replaceQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: '2' }));
  });

  test('no results shows an empty state; both clear buttons reset every filter', () => {
    const { ctx, form, summary } = setup({ sort: 'author', subject: 'history', show: 'loaned' });
    setValue(form.elements.q, 'zzz');
    expect(summary()).toBe('No books match these filters.');
    expect(ctx.view.querySelector('[data-empty]').hidden).toBe(false);

    click(ctx.view.querySelector('[data-empty] [data-clear]'));
    expect(form.elements.q.value).toBe('');
    expect(form.elements.subject.value).toBe('all');
    expect(form.elements.show.value).toBe('all');
    expect(form.elements.sort.value).toBe('title');
    expect(ctx.view.querySelector('[data-empty]').hidden).toBe(true);

    setValue(form.elements.q, 'zzz');
    click(ctx.view.querySelector('.toolbar [data-clear]'));
    expect(ctx.view.querySelectorAll('.book-card')).toHaveLength(10);
  });

  test('the form never reloads the page', () => {
    const { form } = setup();
    const event = new Event('submit', { cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  test('Borrow opens the checkout for that book; a redraw shows the new loan', () => {
    const { ctx } = setup();
    click(ctx.view.querySelector('[data-results]'));
    expect(ctx.borrow).not.toHaveBeenCalled();

    click(ctx.view.querySelector('[data-borrow="b17"]'));
    const [book, policy, onDone] = ctx.borrow.mock.calls[0];
    expect(book.title).toBe('A Brief History of Time');
    expect(policy).toBe(data.library.loanPolicy);

    ctx.loans.set([{ bookId: 'b17', start: '2027-01-13', end: '2027-01-27' }]);
    onDone();
    expect(ctx.view.querySelector('.book-card--mine .book-card__title').textContent).toBe('A Brief History of Time');
  });
});
