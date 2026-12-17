// About page: the library's story, services, opening hours and borrowing rules.

import { escapeHTML } from '../core/dom.js';
import { viewHeadHTML } from '../components/view-head.js';
import { hoursTableHTML } from '../components/hours-table.js';

export function loadAbout(api) {
  return api.getLibrary();
}

export function renderAbout(ctx, library) {
  ctx.view.innerHTML = `
    ${viewHeadHTML('About the library', `Serving the villages of the upper valley since ${library.founded}.`)}
    <div class="about">
      <article class="about__story">
        <h2 class="about__heading">Our story</h2>
        ${library.about.map((text) => `<p class="about__text">${escapeHTML(text)}</p>`).join('')}
        <h2 class="about__heading">Borrowing rules</h2>
        <ul class="rules">
          ${library.rules.map((rule) => `<li class="rules__item">${escapeHTML(rule)}</li>`).join('')}
        </ul>
        <a class="button about__gallery" href="#/gallery">See the gallery</a>
      </article>
      <aside class="about__side panel">
        <h2 class="about__heading about__heading--first">Opening hours</h2>
        ${hoursTableHTML(library.hours, ctx.now())}
      </aside>
    </div>`;
}
