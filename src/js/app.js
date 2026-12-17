// Wires the site together: the shell (menu, slider, breadcrumbs, footer),
// the router and the pages, loans and the dialogs.

import { createRouter } from './core/router.js';
import { showErrorState, installGlobalErrorHandlers, reportError } from './core/errors.js';
import { escapeHTML } from './core/dom.js';
import { formatLong, parseISO } from './core/dates.js';
import { createLoanStore } from './services/loans.js';
import { createOutbox } from './services/messages.js';
import { initMenu } from './components/menu.js';
import { createSlider } from './components/slider.js';
import { renderBreadcrumbs } from './components/breadcrumbs.js';
import { createToast } from './components/toast.js';
import { initCheckout } from './components/checkout.js';
import { initLightbox } from './components/lightbox.js';
import { loadHome, renderHome } from './pages/home.js';
import { loadCatalog, renderCatalog } from './pages/catalog.js';
import { loadAbout, renderAbout } from './pages/about.js';
import { loadGallery, renderGallery } from './pages/gallery.js';
import { loadContacts, renderContacts } from './pages/contacts.js';
import { loadLoans, renderLoans } from './pages/loans.js';
import { renderNotFound } from './pages/not-found.js';

const SITE = 'Larch Hill District Library';
const HOME = { label: 'Home', href: '#/' };
const SLIDE_INTERVAL = 6000;

export const ROUTES = [
  { path: '/', section: 'home', title: 'Home', load: loadHome, render: renderHome },
  { path: '/catalog', section: 'catalog', title: 'Catalog', load: loadCatalog, render: renderCatalog },
  { path: '/about', section: 'about', title: 'About us', load: loadAbout, render: renderAbout },
  {
    path: '/gallery',
    section: 'about',
    title: 'Gallery',
    parent: { label: 'About us', href: '#/about' },
    load: loadGallery,
    render: renderGallery,
  },
  { path: '/contacts', section: 'contacts', title: 'Contacts', load: loadContacts, render: renderContacts },
  { path: '/loans', section: 'loans', title: 'My loans', load: loadLoans, render: renderLoans },
];

export const NOT_FOUND = {
  path: '/404',
  section: '',
  title: 'Page not found',
  load: () => Promise.resolve(null),
  render: renderNotFound,
};

// Breadcrumbs for a route: Home, then the parent section if any, then the page.
export function trailFor(route) {
  if (route.path === '/') return [HOME];
  const parent = route.parent ? [route.parent] : [];
  return [HOME, ...parent, { label: route.title, href: `#${route.path}` }];
}

export function footerHTML(library, contacts) {
  const a = contacts.address;
  return `${escapeHTML(library.name)}, ${escapeHTML(a.street)}, ${escapeHTML(a.city)} ${escapeHTML(a.postcode)}.
    Phone <a class="footer__link" href="tel:${contacts.phone.replace(/\s/g, '')}">${escapeHTML(contacts.phone)}</a>`;
}

// Loads what every page shows around the content: slides, subjects for the
// Catalog submenu and the footer. A failure here never blocks the page.
export function loadShell({ doc, api, menu, logger }) {
  const slider = doc.querySelector('[data-slider]');
  const slides = api.getSlides()
    .then((list) => createSlider(slider, list, SLIDE_INTERVAL))
    .catch((error) => {
      reportError(error, logger);
      slider.innerHTML = `<p class="slider__fallback">${SITE}</p>`;
    });
  const subjects = api.getCatalog()
    .then((catalog) => menu.setSubjects(catalog.subjects))
    .catch((error) => reportError(error, logger));
  const footer = Promise.all([api.getLibrary(), api.getContacts()])
    .then(([library, contacts]) => {
      doc.querySelector('[data-footer-text]').innerHTML = footerHTML(library, contacts);
    })
    .catch((error) => reportError(error, logger));
  return Promise.all([slides, subjects, footer]);
}

export function startApp({ doc, win, api, storage }) {
  const toast = createToast(doc.querySelector('[data-toast]'), 5000);
  installGlobalErrorHandlers(win, (message) => toast(message, 'error'));

  const view = doc.querySelector('[data-view]');
  const scroller = doc.querySelector('[data-scroll]');
  const crumbs = doc.querySelector('[data-breadcrumbs]');
  const slider = doc.querySelector('[data-slider]');
  const loans = createLoanStore(storage);
  const menu = initMenu(doc.querySelector('[data-header]'), doc);
  const updateCount = () => menu.setLoanCount(loans.count());
  const saveFailed = () => toast('Your browser did not let us save this. Allow site data for this page and try again.', 'error');
  let afterBorrow = null;
  let navigation = 0;

  const openCheckout = initCheckout({
    dialog: doc.querySelector('[data-checkout]'),
    getActiveLoans: loans.count,
    onConfirm(loan) {
      if (!loans.add(loan)) {
        saveFailed();
        return;
      }
      updateCount();
      afterBorrow();
      toast(`Borrowed. Please return the book by ${formatLong(parseISO(loan.end))}.`);
    },
  });

  const router = createRouter({ routes: ROUTES, notFound: NOT_FOUND, win, onNavigate: navigate });

  const context = {
    view,
    loans,
    toast,
    outbox: createOutbox(storage),
    openLightbox: initLightbox(doc.querySelector('[data-lightbox]')),
    now: () => new Date(),
    navigate: (hash) => {
      win.location.hash = hash;
    },
    replaceQuery: (query) => router.replaceQuery(query),
    setTrail: (trail) => renderBreadcrumbs(crumbs, trail),
    scrollToTop: () => scroller.scrollTo({ top: 0 }),
    borrow(book, policy, onDone) {
      afterBorrow = onDone;
      openCheckout(book, policy);
    },
    returnBook(book) {
      if (!loans.remove(book.id)) {
        saveFailed();
        return;
      }
      updateCount();
      toast(`Returned “${book.title}”. It is back on the shelf.`);
    },
  };

  async function navigate({ route, path, query }) {
    navigation += 1;
    const id = navigation;
    menu.close();
    menu.setActive(route.section);
    // Full-height slider on Home only; a slim band on the other pages.
    slider.classList.toggle('slider--slim', route.path !== '/');
    renderBreadcrumbs(crumbs, trailFor(route));
    doc.title = `${route.title} · ${SITE}`;
    view.setAttribute('aria-busy', 'true');
    view.innerHTML = '<div class="state state--loading"><p class="state__text">Loading…</p></div>';
    scroller.scrollTo({ top: 0 });

    try {
      const data = await route.load(api);
      if (id !== navigation) return; // the reader already moved on
      route.render({ ...context, path, query }, data);
    } catch (error) {
      if (id !== navigation) return;
      reportError(error, win.console);
      showErrorState(view, error, () => router.reload());
    }
    view.removeAttribute('aria-busy');
    // After a link was followed, focus goes to the new page heading: screen
    // readers announce it, and an open submenu closes.
    const title = view.querySelector('[data-view-title]');
    if (title && id > 1) title.focus({ preventScroll: true });
  }

  doc.querySelector('[data-skip-link]').addEventListener('click', (event) => {
    event.preventDefault();
    view.focus();
  });

  updateCount();
  loadShell({ doc, api, menu, logger: win.console });
  router.start();
  return { router, context };
}
