// My loans: the reader's own loans with days left and a Return button.

import { escapeHTML } from '../core/dom.js';
import { parseISO, formatLong } from '../core/dates.js';
import { viewHeadHTML } from '../components/view-head.js';
import { timeLeft } from '../services/loan-rules.js';

export function loadLoans(api) {
  return api.getCatalog();
}

export function loanRowsHTML(loans, books) {
  return loans
    .map((loan) => ({ ...loan, book: books.find((b) => b.id === loan.bookId) }))
    .filter((loan) => loan.book)
    .sort((x, y) => x.end.localeCompare(y.end))
    .map((loan) => {
      const start = parseISO(loan.start);
      const end = parseISO(loan.end);
      const left = timeLeft(start, end);
      return `
        <li class="loan">
          <div class="loan__book">
            <p class="loan__title">${escapeHTML(loan.book.title)}</p>
            <p class="loan__author">${escapeHTML(loan.book.author)}</p>
          </div>
          <p class="loan__dates">${formatLong(start)} to ${formatLong(end)}</p>
          <p class="loan__left${left.late ? ' loan__left--late' : ''}">${left.text}</p>
          <button class="button button--quiet loan__return" type="button" data-return="${escapeHTML(loan.bookId)}">
            Return<span class="visually-hidden"> ${escapeHTML(loan.book.title)}</span>
          </button>
        </li>`;
    })
    .join('');
}

export function renderLoans(ctx, catalog) {
  ctx.view.innerHTML = `
    ${viewHeadHTML('My loans', 'Books you have borrowed on this device. Return a book here once you have handed it in at the desk.')}
    <section class="loans" aria-label="Your loans"></section>`;
  const root = ctx.view.querySelector('.loans');

  function update() {
    const rows = loanRowsHTML(ctx.loans.list(), catalog.books);
    root.innerHTML = rows
      ? `<ul class="loans__list">${rows}</ul>`
      : `<div class="state state--empty">
          <p class="state__text">You have no books on loan.</p>
          <a class="button" href="#/catalog">Browse the catalog</a>
        </div>`;
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-return]');
    if (!button) return;
    const book = catalog.books.find((b) => b.id === button.dataset.return);
    ctx.returnBook(book);
    update();
    ctx.view.querySelector('[data-view-title]').focus();
  });

  update();
}
