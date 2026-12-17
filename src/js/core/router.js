// Hash router: "#/catalog?subject=history&page=2" -> { path, query }.
// Hashes that do not start with "#/" (like the skip link's "#content")
// are in-page anchors, not routes.

export function isRouteHash(hash) {
  return hash === '' || hash === '#' || hash.startsWith('#/');
}

export function parseHash(hash) {
  const raw = isRouteHash(hash) ? hash.replace(/^#/, '') : '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = `/${pathPart.split('/').filter(Boolean).join('/')}`;
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  return { path, query };
}

export function buildHash(path, query) {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== '');
  const search = new URLSearchParams(entries).toString();
  return `#${path}${search ? `?${search}` : ''}`;
}

export function matchRoute(routes, path) {
  return routes.find((route) => route.path === path) || null;
}

export function createRouter({ routes, notFound, onNavigate, win }) {
  function current() {
    const { path, query } = parseHash(win.location.hash);
    return { route: matchRoute(routes, path) || notFound, path, query };
  }

  function handle() {
    if (isRouteHash(win.location.hash)) onNavigate(current());
  }

  return {
    current,
    start() {
      win.addEventListener('hashchange', handle);
      onNavigate(current());
    },
    // Re-runs the current route, e.g. after "Try again".
    reload() {
      onNavigate(current());
    },
    // Keeps the URL in step with page state without triggering a new render.
    replaceQuery(query) {
      win.history.replaceState(null, '', buildHash(current().path, query));
    },
  };
}
