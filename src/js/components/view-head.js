// Heading block shared by every page.

import { escapeHTML } from '../core/dom.js';

export function viewHeadHTML(title, note) {
  return `
    <header class="view-head">
      <h1 class="view-head__title" tabindex="-1" data-view-title>${escapeHTML(title)}</h1>
      ${note ? `<p class="view-head__note">${escapeHTML(note)}</p>` : ''}
    </header>`;
}
