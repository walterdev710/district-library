import { loadHome, renderHome } from '../../src/js/pages/home.js';
import { loadAbout, renderAbout } from '../../src/js/pages/about.js';
import { renderNotFound } from '../../src/js/pages/not-found.js';
import { loadGallery, renderGallery, filterImages, tilesHTML, FITS } from '../../src/js/pages/gallery.js';
import {
  data, fakeApi, makeCtx, click,
} from '../helpers.js';

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('home page', () => {
  test('loads the library information and the catalog', async () => {
    await expect(loadHome(fakeApi())).resolves.toEqual({ library: data.library, catalog: data.catalog });
  });

  test('shows the name, whether the library is open, facts and books due back soon', () => {
    const ctx = makeCtx();
    renderHome(ctx, { library: data.library, catalog: data.catalog });
    expect(ctx.view.querySelector('h1').textContent).toBe('Larch Hill District Library');
    expect(ctx.view.querySelector('.today__status--open').textContent).toBe('Open now until 18:00.');
    expect(ctx.view.querySelectorAll('.facts__item')).toHaveLength(4);
    expect(ctx.view.querySelectorAll('.services__item')).toHaveLength(3);
    const due = [...ctx.view.querySelectorAll('.due-list__title')].map((el) => el.textContent);
    expect(due).toEqual(['Cosmos', 'Seven Brief Lessons on Physics', 'The Hound of the Baskervilles', "Charlotte's Web"]);
  });

  test('marks the library closed out of hours', () => {
    const ctx = makeCtx({ now: () => new Date(2027, 0, 17, 12) }); // Sunday
    renderHome(ctx, { library: data.library, catalog: data.catalog });
    expect(ctx.view.querySelector('.today__status--closed')).not.toBeNull();
  });

  test('the search box opens the catalog with the search', () => {
    const ctx = makeCtx();
    renderHome(ctx, { library: data.library, catalog: data.catalog });
    const form = ctx.view.querySelector('[data-home-search]');
    form.elements.q.value = ' tolkien ';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(ctx.navigate).toHaveBeenCalledWith('#/catalog?q=tolkien');
  });
});

describe('about page', () => {
  test('loads the library information', async () => {
    await expect(loadAbout(fakeApi())).resolves.toBe(data.library);
  });

  test('shows the story, rules and opening hours', () => {
    const ctx = makeCtx();
    renderAbout(ctx, data.library);
    expect(ctx.view.querySelector('h1').textContent).toBe('About the library');
    expect(ctx.view.querySelectorAll('.about__text')).toHaveLength(data.library.about.length);
    expect(ctx.view.querySelectorAll('.rules__item')).toHaveLength(data.library.rules.length);
    expect(ctx.view.querySelector('.hours__row--today').textContent).toContain('Wednesday');
  });
});

describe('not found page', () => {
  test('names the address and links home', () => {
    const ctx = makeCtx({ path: '/<nope>' });
    renderNotFound(ctx);
    expect(ctx.view.querySelector('h1').textContent).toBe('Page not found');
    expect(ctx.view.querySelector('.view-head__note').textContent).toBe('There is no page at “/<nope>”.');
    expect(ctx.view.querySelector('a[href="#/"]')).not.toBeNull();
  });
});

describe('gallery page', () => {
  test('loads the gallery', async () => {
    await expect(loadGallery(fakeApi())).resolves.toBe(data.gallery);
  });

  test('filterImages', () => {
    expect(filterImages(data.gallery.images, 'all')).toHaveLength(12);
    expect(filterImages(data.gallery.images, 'building').every((i) => i.category === 'building')).toBe(true);
  });

  test('tilesHTML uses the chosen fit', () => {
    expect(FITS.map((f) => f.id)).toEqual(['cover', 'contain']);
    expect(tilesHTML(data.gallery.images.slice(0, 1), 'contain')).toContain('tile__image--contain');
  });

  test('shows every photo; category and fit can be changed; a tile opens the lightbox', () => {
    const ctx = makeCtx();
    renderGallery(ctx, data.gallery);
    const form = ctx.view.querySelector('[data-gallery-form]');
    expect(ctx.view.querySelectorAll('.tile')).toHaveLength(12);
    expect(ctx.view.querySelector('[data-gallery-summary]').textContent).toMatch(/^12 photos/);

    const building = form.querySelector('input[value="building"]');
    building.checked = true;
    building.dispatchEvent(new Event('change', { bubbles: true }));
    expect(ctx.view.querySelectorAll('.tile')).toHaveLength(3);

    const contain = form.querySelector('input[value="contain"]');
    contain.checked = true;
    contain.dispatchEvent(new Event('change', { bubbles: true }));
    expect(ctx.view.querySelectorAll('.tile__image--contain')).toHaveLength(3);

    click(ctx.view.querySelector('[data-gallery-grid]'));
    expect(ctx.openLightbox).not.toHaveBeenCalled();
    click(ctx.view.querySelector('[data-open="g02"] img'));
    expect(ctx.openLightbox).toHaveBeenCalledWith(data.gallery.images[1]);
  });
});
