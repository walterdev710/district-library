// Breadcrumbs above the content block. trail: [{ label, href }], last = current page.

import { escapeHTML } from '../core/dom.js';

export function breadcrumbsHTML(trail) {
  const items = trail.map((crumb, i) => {
    const label = escapeHTML(crumb.label);
    const inner = i === trail.length - 1
      ? `<span class="breadcrumbs__current" aria-current="page">${label}</span>`
      : `<a class="breadcrumbs__link" href="${escapeHTML(crumb.href)}">${label}</a>`;
    return `<li class="breadcrumbs__item">${inner}</li>`;
  });
  return `<ol class="breadcrumbs__list">${items.join('')}</ol>`;
}

export function renderBreadcrumbs(nav, trail) {
  nav.innerHTML = breadcrumbsHTML(trail);
}
