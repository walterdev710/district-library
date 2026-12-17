import {
  isRouteHash, parseHash, buildHash, matchRoute, createRouter,
} from '../../src/js/core/router.js';

describe('isRouteHash', () => {
  test.each([
    ['', true],
    ['#', true],
    ['#/catalog', true],
    ['#content', false],
  ])('%s -> %s', (hash, expected) => {
    expect(isRouteHash(hash)).toBe(expected);
  });
});

describe('parseHash', () => {
  test('path and query', () => {
    expect(parseHash('#/catalog?subject=history&page=2')).toEqual({ path: '/catalog', query: { subject: 'history', page: '2' } });
  });

  test('empty hash is the home page', () => {
    expect(parseHash('')).toEqual({ path: '/', query: {} });
  });

  test('extra slashes are ignored', () => {
    expect(parseHash('#//about//')).toEqual({ path: '/about', query: {} });
  });

  test('in-page anchors are read as the home page', () => {
    expect(parseHash('#content').path).toBe('/');
  });
});

describe('buildHash', () => {
  test('drops empty values', () => {
    expect(buildHash('/catalog', { subject: 'history', q: '', page: undefined })).toBe('#/catalog?subject=history');
  });

  test('no query', () => {
    expect(buildHash('/about', {})).toBe('#/about');
  });
});

describe('matchRoute', () => {
  const routes = [{ path: '/' }, { path: '/about' }];

  test('finds the route', () => {
    expect(matchRoute(routes, '/about')).toBe(routes[1]);
  });

  test('null when unknown', () => {
    expect(matchRoute(routes, '/x')).toBeNull();
  });
});

describe('createRouter', () => {
  const routes = [{ path: '/' }, { path: '/catalog' }];
  const notFound = { path: '/404' };
  let onNavigate;
  let router;

  beforeEach(() => {
    window.location.hash = '#/catalog?page=2';
    onNavigate = jest.fn();
    router = createRouter({ routes, notFound, onNavigate, win: window });
  });

  test('start renders the current route and follows hash changes', () => {
    router.start();
    expect(onNavigate).toHaveBeenLastCalledWith({ route: routes[1], path: '/catalog', query: { page: '2' } });

    window.location.hash = '#/missing';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(onNavigate).toHaveBeenLastCalledWith({ route: notFound, path: '/missing', query: {} });
  });

  test('in-page anchors do not navigate', () => {
    router.start();
    onNavigate.mockClear();
    window.location.hash = '#content';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(onNavigate).not.toHaveBeenCalled();
  });

  test('reload renders the current route again', () => {
    router.reload();
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ path: '/catalog' }));
  });

  test('replaceQuery updates the URL without navigating', () => {
    router.replaceQuery({ subject: 'history' });
    expect(window.location.hash).toBe('#/catalog?subject=history');
    expect(onNavigate).not.toHaveBeenCalled();
    expect(router.current().query).toEqual({ subject: 'history' });
  });
});
