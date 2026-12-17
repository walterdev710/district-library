// Shown for any address that is not a page of the site.

import { viewHeadHTML } from '../components/view-head.js';

export function renderNotFound(ctx) {
  ctx.view.innerHTML = `
    ${viewHeadHTML('Page not found', `There is no page at “${ctx.path}”.`)}
    <div class="state state--empty">
      <p class="state__text">The link may be old or mistyped. Try one of these:</p>
      <p class="state__links">
        <a class="button" href="#/">Home</a>
        <a class="button button--quiet" href="#/catalog">Catalog</a>
      </p>
    </div>`;
}
