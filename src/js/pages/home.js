// Home page: welcome, open-now note, catalog search, facts, services, books due back soon.

import { escapeHTML } from '../core/dom.js';
import { formatShort, toISO } from '../core/dates.js';
import { openingStatus } from '../services/hours.js';
import { bookStatus, dueSoon } from '../services/catalog.js';
import { buildHash } from '../core/router.js';

export function loadHome(api) {
  return Promise.all([api.getLibrary(), api.getCatalog()]).then(([library, catalog]) => ({ library, catalog }));
}

function dueSoonHTML(books, statusOf) {
  return books.map((book) => `
    <li class="due-list__item">
      <span class="due-list__title">${escapeHTML(book.title)}</span>
      <span class="due-list__author">${escapeHTML(book.author)}</span>
      <time class="due-list__date" datetime="${toISO(statusOf(book).due)}">${formatShort(statusOf(book).due)}</time>
    </li>`).join('');
}

export function renderHome(ctx, { library, catalog }) {
  const status = openingStatus(library.hours, ctx.now());
  const statusOf = (book) => bookStatus(book, ctx.loans.list());

  ctx.view.innerHTML = `
    <div class="home">
      <section class="home__intro" aria-labelledby="home-title">
        <div class="home__welcome">
          <h1 class="home__title" id="home-title" tabindex="-1" data-view-title>${escapeHTML(library.name)}</h1>
          <p class="home__lede">${escapeHTML(library.tagline)}</p>
          <form class="search home__search" role="search" data-home-search>
            <label class="search__label" for="home-search">Search the catalog</label>
            <div class="search__row">
              <input class="search__input" id="home-search" name="q" type="search" placeholder="Title, author or call number" autocomplete="off">
              <button class="button" type="submit">Search</button>
            </div>
          </form>
        </div>
        <aside class="today home__today" aria-label="Today">
          <p class="today__status today__status--${status.open ? 'open' : 'closed'}">${status.text}</p>
          <a class="today__link" href="#/about">Opening hours and rules</a>
          <a class="today__link" href="#/contacts">How to find us</a>
        </aside>
      </section>

      <ul class="facts home__facts">
        ${library.facts.map((fact) => `
          <li class="facts__item">
            <span class="facts__value">${escapeHTML(fact.value)}</span>
            <span class="facts__label">${escapeHTML(fact.label)}</span>
          </li>`).join('')}
      </ul>

      <div class="home__columns">
        <section class="home__section" aria-labelledby="services-title">
          <h2 class="home__heading" id="services-title">In the library</h2>
          <div class="services">
            ${library.services.map((service) => `
              <article class="services__item">
                <h3 class="services__title">${escapeHTML(service.title)}</h3>
                <p class="services__text">${escapeHTML(service.text)}</p>
              </article>`).join('')}
          </div>
        </section>
        <section class="home__section" aria-labelledby="due-title">
          <h2 class="home__heading" id="due-title">Due back soon</h2>
          <ul class="due-list">${dueSoonHTML(dueSoon(catalog.books, statusOf, 4), statusOf)}</ul>
          <a class="home__more" href="#/catalog?sort=due">All books by due date</a>
        </section>
      </div>
    </div>`;

  ctx.view.querySelector('[data-home-search]').addEventListener('submit', (event) => {
    event.preventDefault();
    ctx.navigate(buildHash('/catalog', { q: event.target.elements.q.value.trim() }));
  });
}
