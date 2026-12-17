import {
  ROUTES, NOT_FOUND, trailFor, footerHTML, loadShell, startApp,
} from '../src/js/app.js';
import { initMenu } from '../src/js/components/menu.js';
import { ApiError } from '../src/js/core/api.js';
import { LOANS_KEY } from '../src/js/services/loans.js';
import {
  data, fakeApi, flush, click, memoryStorage, readIndexBody, NOW,
} from './helpers.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const offline = () => new ApiError('offline', { status: 0, url: 'api/x.json' });
const $ = (selector) => document.querySelector(selector);

async function go(hash) {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await flush();
}

async function boot({ api = fakeApi(), storage = memoryStorage(), hash = '#/' } = {}) {
  document.body.outerHTML = readIndexBody();
  window.location.hash = hash;
  const app = startApp({ doc: document, win: window, api, storage });
  await flush();
  return { app, api, storage };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('routes', () => {
  test('every page has a route; unknown addresses get the 404 page', async () => {
    expect(ROUTES.map((r) => r.path)).toEqual(['/', '/catalog', '/about', '/gallery', '/contacts', '/loans']);
    await expect(NOT_FOUND.load()).resolves.toBeNull();
  });

  test('trailFor', () => {
    expect(trailFor(ROUTES[0])).toEqual([{ label: 'Home', href: '#/' }]);
    expect(trailFor(ROUTES[3]).map((c) => c.label)).toEqual(['Home', 'About us', 'Gallery']);
    expect(trailFor(ROUTES[4]).map((c) => c.label)).toEqual(['Home', 'Contacts']);
  });

  test('footerHTML', () => {
    expect(footerHTML(data.library, data.contacts)).toContain('Larch Hill District Library, 14 Orchard Row, Larch Hill LH4 2QT.');
  });
});

describe('loadShell', () => {
  function shell(api) {
    document.body.outerHTML = readIndexBody();
    const menu = initMenu($('[data-header]'), document);
    const logger = { error: jest.fn() };
    return loadShell({ doc: document, api, menu, logger }).then(() => logger);
  }

  test('fills the slider, the Catalog submenu and the footer from the API', async () => {
    const logger = await shell(fakeApi());
    expect(document.querySelectorAll('[data-slide]')).toHaveLength(data.slides.length);
    expect(document.querySelectorAll('#submenu-catalog a')).toHaveLength(1 + data.catalog.subjects.length);
    expect($('[data-footer-text]').textContent).toContain('14 Orchard Row');
    expect(logger.error).not.toHaveBeenCalled();
  });

  test('failures are logged and never break the page', async () => {
    const fail = () => Promise.reject(offline());
    const logger = await shell(fakeApi({ getSlides: fail, getCatalog: fail, getLibrary: fail }));
    expect($('.slider__fallback').textContent).toBe('Larch Hill District Library');
    expect(logger.error).toHaveBeenCalledTimes(3);
  });
});

describe('startApp', () => {
  test('renders the route in the address: page, breadcrumbs, title and menu mark', async () => {
    await boot({ hash: '#/gallery' });
    expect($('[data-view] h1').textContent).toBe('Gallery');
    expect([...document.querySelectorAll('.breadcrumbs__item')].map((li) => li.textContent)).toEqual(['Home', 'About us', 'Gallery']);
    expect(document.title).toBe('Gallery · Larch Hill District Library');
    expect($('[data-route-link="about"]').getAttribute('aria-current')).toBe('page');
    expect($('[data-view]').hasAttribute('aria-busy')).toBe(false);
  });

  test('follows links and shows the 404 page for unknown addresses', async () => {
    await boot();
    expect($('[data-view] h1').textContent).toBe('Larch Hill District Library');
    expect(document.activeElement).toBe(document.body); // first load: focus stays put
    expect($('[data-slider]').classList.contains('slider--slim')).toBe(false);
    await go('#/contacts');
    expect($('[data-view] h1').textContent).toBe('Contacts');
    expect($('[data-slider]').classList.contains('slider--slim')).toBe(true);
    expect(document.activeElement).toBe($('[data-view] h1'));
    await go('#/missing');
    expect($('[data-view] h1').textContent).toBe('Page not found');
    expect($('[data-slider]').classList.contains('slider--slim')).toBe(true);
    await go('#/');
    expect($('[data-slider]').classList.contains('slider--slim')).toBe(false);
  });

  test('a failed load shows the error state; Try again loads the page', async () => {
    const getGallery = jest.fn()
      .mockImplementationOnce(() => Promise.reject(offline()))
      .mockImplementation(() => Promise.resolve(data.gallery));
    await boot({ api: fakeApi({ getGallery }), hash: '#/gallery' });
    expect($('.state--error .state__title').textContent).toBe('We could not reach the library server');
    expect(console.error).toHaveBeenCalled();
    click($('[data-retry]'));
    await flush();
    expect($('[data-view] h1').textContent).toBe('Gallery');
  });

  test('a failed load after following a link also shows the error state', async () => {
    await boot({ api: fakeApi({ getGallery: () => Promise.reject(new Error('bug')) }) });
    await go('#/gallery');
    expect($('.state--error .state__title').textContent).toBe('Something went wrong');
  });

  test('an answer for a page the reader has left is ignored', async () => {
    const slow = deferred();
    const slowFail = deferred();
    const getLibrary = jest.fn()
      .mockImplementationOnce(() => Promise.resolve(data.library)) // footer
      .mockImplementationOnce(() => slow.promise) // about
      .mockImplementationOnce(() => slowFail.promise) // about again
      .mockImplementation(() => Promise.resolve(data.library));
    await boot({ api: fakeApi({ getLibrary }), hash: '#/loans' });

    await go('#/about');
    await go('#/loans');
    slow.resolve(data.library);
    await flush();
    expect($('[data-view] h1').textContent).toBe('My loans');

    await go('#/about');
    await go('#/loans');
    slowFail.reject(offline());
    await flush();
    expect($('[data-view] h1').textContent).toBe('My loans');
  });

  test('borrowing a book: checkout, saved loan, badge, toast and the card redrawn', async () => {
    const { storage } = await boot({ hash: '#/catalog' });
    click($('[data-borrow="b17"]'));
    const dialog = $('[data-checkout]');
    expect(dialog.hasAttribute('open')).toBe(true);
    dialog.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));

    expect(JSON.parse(storage.getItem(LOANS_KEY))).toEqual([expect.objectContaining({ bookId: 'b17', end: '2027-01-27' })]);
    expect($('[data-loan-count]').textContent).toBe('1');
    expect($('[data-toast]').textContent).toBe('Borrowed. Please return the book by 27 January 2027.');
    expect($('.book-card--mine .book-card__title').textContent).toBe('A Brief History of Time');
  });

  test('returning a book from My loans', async () => {
    const storage = memoryStorage();
    storage.setItem(LOANS_KEY, JSON.stringify([{ bookId: 'b17', start: '2027-01-13', end: '2027-01-27' }]));
    await boot({ storage, hash: '#/loans' });
    expect($('[data-loan-count]').textContent).toBe('1');
    click($('[data-return="b17"]'));
    expect($('[data-loan-count]').hidden).toBe(true);
    expect($('[data-toast]').textContent).toBe('Returned “A Brief History of Time”. It is back on the shelf.');
  });

  test('when the browser refuses to save, the reader is told', async () => {
    const storage = memoryStorage();
    storage.setItem(LOANS_KEY, JSON.stringify([{ bookId: 'b17', start: '2027-01-13', end: '2027-01-27' }]));
    await boot({ storage, hash: '#/loans' });
    storage.setItem = () => {
      throw new Error('quota');
    };
    click($('[data-return="b17"]'));
    expect($('[data-toast]').className).toBe('toast toast--error');

    await go('#/catalog');
    click($('[data-borrow="b15"]'));
    $('[data-checkout] form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect($('[data-toast]').textContent).toMatch(/did not let us save/);
    expect($('[data-loan-count]').textContent).toBe('1');
  });

  test('page context helpers: navigate, scroll to top and the home search', async () => {
    const { app } = await boot();
    const scroller = $('[data-scroll]');
    scroller.scrollTo = jest.fn();
    app.context.scrollToTop();
    expect(scroller.scrollTo).toHaveBeenCalledWith({ top: 0 });

    const search = $('[data-home-search]');
    search.elements.q.value = 'eco';
    search.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(window.location.hash).toBe('#/catalog?q=eco');
  });

  test('the skip link moves focus to the content without changing the page', async () => {
    await boot();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('[data-skip-link]').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe($('[data-view]'));
  });

  test('uncaught errors end up in a toast', async () => {
    await boot();
    window.dispatchEvent(Object.assign(new Event('error'), { error: new Error('boom') }));
    expect($('[data-toast]').className).toBe('toast toast--error');
  });
});
