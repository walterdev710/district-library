import { createToast } from '../../src/js/components/toast.js';
import { openModal, closeModal, bindModalClose } from '../../src/js/components/modal.js';
import { breadcrumbsHTML, renderBreadcrumbs } from '../../src/js/components/breadcrumbs.js';
import { viewHeadHTML } from '../../src/js/components/view-head.js';
import { hoursTableHTML } from '../../src/js/components/hours-table.js';
import {
  ZOOM, project, tileUrl, tilesFor, tilesHTML, mapLinkUrl, mapHTML, initMap,
} from '../../src/js/components/map.js';
import { bookCardHTML } from '../../src/js/components/book-card.js';
import { lightboxCaptionHTML, initLightbox } from '../../src/js/components/lightbox.js';
import { click, data } from '../helpers.js';

describe('toast', () => {
  test('shows a message and hides it after the duration', () => {
    jest.useFakeTimers();
    const element = document.createElement('div');
    const show = createToast(element, 1000);
    show('Saved');
    expect(element.hidden).toBe(false);
    expect(element.className).toBe('toast toast--info');
    jest.advanceTimersByTime(600);
    show('Failed', 'error');
    expect(element.className).toBe('toast toast--error');
    jest.advanceTimersByTime(600);
    expect(element.hidden).toBe(false); // the second message restarted the timer
    jest.advanceTimersByTime(400);
    expect(element.hidden).toBe(true);
    jest.useRealTimers();
  });
});

describe('modal', () => {
  test('uses showModal and close when the browser has them', () => {
    const dialog = { showModal: jest.fn(), close: jest.fn() };
    openModal(dialog);
    closeModal(dialog);
    expect(dialog.showModal).toHaveBeenCalled();
    expect(dialog.close).toHaveBeenCalled();
  });

  test('falls back to the open attribute', () => {
    const dialog = document.createElement('div');
    openModal(dialog);
    expect(dialog.hasAttribute('open')).toBe(true);
    closeModal(dialog);
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  test('closes on a backdrop click and on [data-modal-close], not on other clicks', () => {
    const dialog = document.createElement('div');
    dialog.innerHTML = '<p>text</p><button data-modal-close><span>x</span></button>';
    document.body.append(dialog);
    bindModalClose(dialog);

    openModal(dialog);
    click(dialog.querySelector('p'));
    expect(dialog.hasAttribute('open')).toBe(true);
    click(dialog.querySelector('span'));
    expect(dialog.hasAttribute('open')).toBe(false);

    openModal(dialog);
    click(dialog);
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});

describe('breadcrumbs', () => {
  const trail = [{ label: 'Home', href: '#/' }, { label: 'Catalog', href: '#/catalog' }, { label: 'A & B', href: '#/x' }];

  test('links all but the last item, which is the current page', () => {
    const nav = document.createElement('nav');
    renderBreadcrumbs(nav, trail);
    expect([...nav.querySelectorAll('.breadcrumbs__link')].map((a) => a.getAttribute('href'))).toEqual(['#/', '#/catalog']);
    expect(nav.querySelector('[aria-current="page"]').textContent).toBe('A & B');
  });

  test('a single crumb is just the current page', () => {
    expect(breadcrumbsHTML([{ label: 'Home', href: '#/' }])).not.toContain('<a');
  });
});

describe('viewHeadHTML', () => {
  test('with and without a note', () => {
    expect(viewHeadHTML('Title', 'Note <b>')).toContain('<p class="view-head__note">Note &lt;b&gt;</p>');
    expect(viewHeadHTML('Title', '')).not.toContain('view-head__note');
  });
});

describe('hoursTableHTML', () => {
  test('marks today and closed days', () => {
    document.body.innerHTML = hoursTableHTML(data.library.hours, new Date(2027, 0, 13)); // Wednesday
    const today = document.querySelector('[aria-current="date"]');
    expect(today.querySelector('.hours__day').textContent).toBe('Wednesday (today)');
    expect(today.classList.contains('hours__row--today')).toBe(true);
    expect(document.querySelectorAll('.hours__row')[6].textContent).toContain('Closed');
  });
});

describe('map', () => {
  const location = { lat: 54.4589, lng: -3.0245, zoom: 16 };

  test('project: Web Mercator world pixels', () => {
    expect(project({ lat: 0, lng: 0 }, 0)).toEqual({ x: 128, y: 128 });
    const p = project(location, 16);
    expect(Math.floor(p.x / 256)).toBe(32217);
    expect(Math.floor(p.y / 256)).toBe(20899);
  });

  test('tileUrl', () => {
    expect(tileUrl(16, 1, 2)).toBe('https://tile.openstreetmap.org/16/1/2.png');
  });

  test('tilesFor covers the area around the point, which is inside one tile', () => {
    const tiles = tilesFor(location, 16);
    expect(tiles.length).toBeGreaterThan(12);
    const home = tiles.filter((t) => t.dx <= 0 && t.dx > -256 && t.dy <= 0 && t.dy > -256);
    expect(home).toHaveLength(1);
    expect(home[0].url).toBe(tileUrl(16, 32217, 20899));
  });

  test('tilesHTML places each tile from the centre of the frame', () => {
    expect(tilesHTML(location, 16)).toMatch(/style="left: calc\(50% \+ -?\d+px\); top: calc\(50% \+ -?\d+px\)"/);
  });

  test('mapLinkUrl', () => {
    expect(mapLinkUrl(location)).toBe('https://www.openstreetmap.org/?mlat=54.4589&mlon=-3.0245#map=16/54.4589/-3.0245');
  });

  test('mapHTML has a labelled map, a marker, zoom buttons and the attribution', () => {
    document.body.innerHTML = mapHTML(location, 'Map of the library');
    expect(document.querySelector('[role="img"]').getAttribute('aria-label')).toBe('Map of the library');
    expect(document.querySelector('.map__marker')).not.toBeNull();
    expect(document.querySelectorAll('[data-zoom]')).toHaveLength(2);
    expect(document.querySelector('.map__caption').textContent).toContain('OpenStreetMap');
  });

  test('zoom buttons change the tiles and stop at the limits', () => {
    document.body.innerHTML = mapHTML(location, 'Map');
    const figure = document.querySelector('.map');
    const map = initMap(figure, location);
    const [zoomIn, zoomOut] = figure.querySelectorAll('[data-zoom]');
    click(zoomIn);
    expect(map.zoom).toBe(17);
    expect(figure.querySelector('.map__tile').getAttribute('src')).toMatch(/\/17\//);
    click(zoomIn);
    expect(map.zoom).toBe(ZOOM.max);
    expect(zoomIn.disabled).toBe(true);
    map.setZoom(1);
    expect(map.zoom).toBe(ZOOM.min);
    expect(zoomOut.disabled).toBe(true);
    click(zoomOut);
    expect(map.zoom).toBe(ZOOM.min);
  });

  test('a tile that fails to load shows a message', () => {
    document.body.innerHTML = mapHTML(location, 'Map');
    const figure = document.querySelector('.map');
    initMap(figure, location);
    expect(figure.querySelector('[data-map-error]').hidden).toBe(true);
    figure.querySelector('.map__tile').dispatchEvent(new Event('error'));
    expect(figure.querySelector('[data-map-error]').hidden).toBe(false);
  });
});

describe('bookCardHTML', () => {
  const book = { id: 'b1', title: 'Emma', author: 'Jane Austen', year: 1815, callNumber: '823 AUS' };

  test('available book has a Borrow button', () => {
    document.body.innerHTML = bookCardHTML(book, { state: 'available' }, 'Fiction');
    expect(document.querySelector('[data-borrow="b1"]')).not.toBeNull();
    expect(document.querySelector('.book-card__subject').textContent).toBe('Fiction');
  });

  test('book on loan shows the due date', () => {
    document.body.innerHTML = bookCardHTML(book, { state: 'loaned', due: new Date(2027, 0, 20) }, 'Fiction');
    expect(document.querySelector('.stamp__date').getAttribute('datetime')).toBe('2027-01-20');
    expect(document.querySelector('.book-card__shelf').textContent).toBe('On loan');
    expect(document.querySelector('[data-borrow]')).toBeNull();
  });

  test('the reader\'s own loan', () => {
    document.body.innerHTML = bookCardHTML(book, { state: 'mine', due: new Date(2027, 0, 20) }, 'Fiction');
    expect(document.querySelector('.book-card__shelf--mine').textContent).toBe('Your loan');
  });
});

describe('lightbox', () => {
  const image = data.gallery.images[0];

  test('caption names the original size and the author', () => {
    expect(lightboxCaptionHTML(image)).toContain('Original size 800 × 533 px');
  });

  test('open shows the picture at its original proportions', () => {
    document.body.innerHTML = `
      <div data-lightbox><img data-lightbox-image alt=""><p data-lightbox-caption></p><button data-modal-close></button></div>`;
    const dialog = document.querySelector('[data-lightbox]');
    initLightbox(dialog)(image);
    const img = dialog.querySelector('img');
    expect(img.getAttribute('src')).toBe(image.src);
    expect(img.width).toBe(800);
    expect(img.height).toBe(533);
    expect(dialog.hasAttribute('open')).toBe(true);
    click(dialog.querySelector('[data-modal-close]'));
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});
