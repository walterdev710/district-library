// A catalog card for one book. Books on loan carry a "Due back" date stamp.

import { escapeHTML } from '../core/dom.js';
import { formatShort, formatYear, toISO } from '../core/dates.js';

function statusHTML(book, status) {
  if (status.state === 'available') {
    return `
      <p class="book-card__shelf book-card__shelf--available">On the shelf</p>
      <button class="button button--small" type="button" data-borrow="${escapeHTML(book.id)}">
        Borrow<span class="visually-hidden"> ${escapeHTML(book.title)}</span>
      </button>`;
  }
  const who = status.state === 'mine'
    ? '<p class="book-card__shelf book-card__shelf--mine">Your loan</p>'
    : '<p class="book-card__shelf">On loan</p>';
  return `
    ${who}
    <p class="stamp">
      <span class="stamp__label">Due back</span>
      <time class="stamp__date" datetime="${toISO(status.due)}">${formatShort(status.due)}</time>
    </p>`;
}

export function bookCardHTML(book, status, subjectName) {
  return `
    <li class="book-card book-card--${status.state}">
      <article class="book-card__body">
        <p class="book-card__call"><span class="visually-hidden">Call number </span>${escapeHTML(book.callNumber)}</p>
        <h3 class="book-card__title">${escapeHTML(book.title)}</h3>
        <p class="book-card__author">${escapeHTML(book.author)}, ${formatYear(book.year)}</p>
        <p class="book-card__subject">${escapeHTML(subjectName)}</p>
        <div class="book-card__status">${statusHTML(book, status)}</div>
      </article>
    </li>`;
}
