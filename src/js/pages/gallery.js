// Gallery: 300 x 300 px tiles from pictures of different sizes. The reader
// chooses how a picture fills its tile (crop or whole picture) and can open
// the original in a lightbox. Pictures can be filtered by category.

import { escapeHTML } from '../core/dom.js';
import { viewHeadHTML } from '../components/view-head.js';

export const FITS = [
  { id: 'cover', label: 'Crop to fill the tile' },
  { id: 'contain', label: 'Show the whole picture' },
];

export function loadGallery(api) {
  return api.getGallery();
}

export function filterImages(images, category) {
  return category === 'all' ? images : images.filter((image) => image.category === category);
}

export function tilesHTML(images, fit) {
  return images.map((image) => `
    <li class="gallery__item">
      <figure class="tile">
        <button class="tile__frame" type="button" data-open="${escapeHTML(image.id)}" aria-label="Open the original: ${escapeHTML(image.caption)}">
          <img class="tile__image tile__image--${fit}" src="${escapeHTML(image.src)}" alt="${escapeHTML(image.caption)}"
            width="${image.width}" height="${image.height}" loading="lazy">
        </button>
        <figcaption class="tile__caption">${escapeHTML(image.caption)}
          <span class="tile__size">${image.width} × ${image.height} px</span>
        </figcaption>
      </figure>
    </li>`).join('');
}

function chipsHTML(categories) {
  return [{ id: 'all', label: 'All photos' }, ...categories].map((c, i) => `
    <label class="chip">
      <input class="chip__input" type="radio" name="category" value="${c.id}"${i === 0 ? ' checked' : ''}>
      <span class="chip__label">${escapeHTML(c.label)}</span>
    </label>`).join('');
}

export function renderGallery(ctx, gallery) {
  const state = { category: 'all', fit: 'cover' };

  ctx.view.innerHTML = `
    ${viewHeadHTML('Gallery', 'The library and the district around it. Every photo is shown in a 300 × 300 px tile, whatever its original size.')}
    <section class="gallery" aria-label="Photos">
      <form class="gallery__controls" data-gallery-form>
        <fieldset class="gallery__group">
          <legend class="gallery__legend">Category</legend>
          <div class="gallery__chips">${chipsHTML(gallery.categories)}</div>
        </fieldset>
        <fieldset class="gallery__group">
          <legend class="gallery__legend">Pictures of other sizes</legend>
          <div class="gallery__chips">
            ${FITS.map((fit, i) => `
              <label class="chip">
                <input class="chip__input" type="radio" name="fit" value="${fit.id}"${i === 0 ? ' checked' : ''}>
                <span class="chip__label">${fit.label}</span>
              </label>`).join('')}
          </div>
        </fieldset>
      </form>
      <p class="gallery__summary" data-gallery-summary aria-live="polite"></p>
      <ul class="gallery__grid" data-gallery-grid></ul>
    </section>`;

  const root = ctx.view.querySelector('.gallery');
  const grid = root.querySelector('[data-gallery-grid]');

  function update() {
    const images = filterImages(gallery.images, state.category);
    root.querySelector('[data-gallery-summary]').textContent = `${images.length} photos. Select a photo to see it at its original proportions.`;
    grid.innerHTML = tilesHTML(images, state.fit);
  }

  root.querySelector('[data-gallery-form]').addEventListener('change', (event) => {
    state[event.target.name] = event.target.value;
    update();
  });

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-open]');
    if (button) ctx.openLightbox(gallery.images.find((image) => image.id === button.dataset.open));
  });

  update();
}
