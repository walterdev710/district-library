// Lightbox: shows a gallery picture at its original proportions.

import { escapeHTML } from '../core/dom.js';
import { openModal, bindModalClose } from './modal.js';

export function lightboxCaptionHTML(image) {
  return `
    ${escapeHTML(image.caption)}
    <span class="lightbox__meta">Original size ${image.width} × ${image.height} px. Photo by
      <a class="lightbox__link" href="${escapeHTML(image.source)}" target="_blank" rel="noopener">${escapeHTML(image.author)}</a> on Unsplash.</span>`;
}

export function initLightbox(dialog) {
  const img = dialog.querySelector('[data-lightbox-image]');
  const caption = dialog.querySelector('[data-lightbox-caption]');
  bindModalClose(dialog);

  return function open(image) {
    img.src = image.src;
    img.alt = image.caption;
    img.width = image.width;
    img.height = image.height;
    caption.innerHTML = lightboxCaptionHTML(image);
    openModal(dialog);
  };
}
