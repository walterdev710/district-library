// Catalog page (the data page): search, filter by subject and availability,
// sort, 10 books per page, due dates of books on loan and the Borrow button.

import { escapeHTML } from '../core/dom.js';
import { plural } from '../core/dates.js';
import { viewHeadHTML } from '../components/view-head.js';
import { bookCardHTML } from '../components/book-card.js';
import { paginate, paginationHTML, bindPagination } from '../components/pagination.js';
import {
  SORTS, AVAILABILITY, bookStatus, filterBooks, sortBooks, normalizeCatalogQuery, catalogQueryFromState,
} from '../services/catalog.js';

export function loadCatalog(api) {
  return Promise.all([api.getCatalog(), api.getLibrary()])
    .then(([catalog, library]) => ({ ...catalog, policy: library.loanPolicy }));
}

const options = (list, selected, label = (item) => item.label) => list
  .map((item) => `<option value="${item.id}"${item.id === selected ? ' selected' : ''}>${escapeHTML(label(item))}</option>`)
  .join('');

export function catalogTrail(state, subjects) {
  const trail = [{ label: 'Home', href: '#/' }, { label: 'Catalog', href: '#/catalog' }];
  const subject = subjects.find((s) => s.id === state.subject);
  if (subject) trail.push({ label: subject.name, href: `#/catalog?subject=${subject.id}` });
  return trail;
}

export function summaryText(result, onShelf) {
  if (!result.total) return 'No books match these filters.';
  return `Showing ${result.from}–${result.to} of ${plural(result.total, 'book')}, ${onShelf} on the shelf now.`;
}

function toolbarHTML(state, subjects) {
  const subjectList = [{ id: 'all', name: 'All subjects' }, ...subjects];
  return `
    <form class="toolbar" data-catalog-form role="search" aria-label="Search and filter the catalog">
      <label class="toolbar__field toolbar__field--wide">
        <span class="toolbar__label">Search</span>
        <input class="toolbar__input" type="search" name="q" value="${escapeHTML(state.search)}" placeholder="Title, author or call number" autocomplete="off">
      </label>
      <label class="toolbar__field">
        <span class="toolbar__label">Subject</span>
        <select class="toolbar__input" name="subject">${options(subjectList, state.subject, (s) => s.name)}</select>
      </label>
      <label class="toolbar__field">
        <span class="toolbar__label">Show</span>
        <select class="toolbar__input" name="show">${options(AVAILABILITY, state.availability)}</select>
      </label>
      <label class="toolbar__field">
        <span class="toolbar__label">Sort by</span>
        <select class="toolbar__input" name="sort">${options(SORTS, state.sort)}</select>
      </label>
      <button class="button button--quiet toolbar__reset" type="button" data-clear>Reset</button>
    </form>`;
}

export function renderCatalog(ctx, data) {
  const { subjects, books, policy } = data;
  const state = normalizeCatalogQuery(ctx.query, subjects);
  const subjectName = (id) => subjects.find((s) => s.id === id).name;
  const statusOf = (book) => bookStatus(book, ctx.loans.list());

  ctx.view.innerHTML = `
    ${viewHeadHTML('Catalog', 'Every book on our shelves, by subject. Books on loan show the date they are expected back.')}
    <section class="catalog" aria-label="Books">
      ${toolbarHTML(state, subjects)}
      <p class="catalog__summary" data-summary aria-live="polite"></p>
      <ul class="catalog__list" data-results></ul>
      <div class="catalog__empty" data-empty hidden>
        <div class="state state--empty">
          <p class="state__text">No books match these filters.</p>
          <button class="button button--quiet" type="button" data-clear>Show all books</button>
        </div>
      </div>
      <div class="catalog__pages" data-pages></div>
    </section>`;

  const root = ctx.view.querySelector('.catalog');
  const form = root.querySelector('[data-catalog-form]');
  const list = root.querySelector('[data-results]');
  const pages = root.querySelector('[data-pages]');

  function update() {
    const visible = sortBooks(filterBooks(books, state, statusOf), state.sort, statusOf);
    const result = paginate(visible, state.page);
    state.page = result.page;
    const onShelf = visible.filter((book) => statusOf(book).state === 'available').length;

    root.querySelector('[data-summary]').textContent = summaryText(result, onShelf);
    list.innerHTML = result.items.map((book) => bookCardHTML(book, statusOf(book), subjectName(book.subject))).join('');
    root.querySelector('[data-empty]').hidden = result.total > 0;
    pages.innerHTML = paginationHTML(result, 'Catalog pages');
    ctx.replaceQuery(catalogQueryFromState(state));
    ctx.setTrail(catalogTrail(state, subjects));
  }

  function readForm() {
    const { q, subject, show, sort } = form.elements;
    Object.assign(state, { search: q.value, subject: subject.value, availability: show.value, sort: sort.value, page: 1 });
    update();
  }

  function clear() {
    const { q, subject, show, sort } = form.elements;
    q.value = '';
    subject.value = 'all';
    show.value = 'all';
    sort.value = 'title';
    readForm();
  }

  form.addEventListener('input', readForm);
  form.addEventListener('submit', (event) => event.preventDefault());
  root.querySelectorAll('[data-clear]').forEach((button) => button.addEventListener('click', clear));

  bindPagination(pages, (page) => {
    state.page = page;
    update();
    ctx.scrollToTop();
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-borrow]');
    if (!button) return;
    const book = books.find((b) => b.id === button.dataset.borrow);
    ctx.borrow(book, policy, update);
  });

  update();
}
