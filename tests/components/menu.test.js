import { initMenu, subjectLinksHTML } from '../../src/js/components/menu.js';
import { click, readIndexBody } from '../helpers.js';

function setup() {
  document.body.outerHTML = readIndexBody();
  const header = document.querySelector('[data-header]');
  return {
    header,
    menu: initMenu(header, document),
    nav: header.querySelector('[data-menu]'),
    burger: header.querySelector('[data-menu-burger]'),
    toggles: header.querySelectorAll('[data-submenu-toggle]'),
  };
}

const key = (k) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

describe('subjectLinksHTML', () => {
  test('one escaped link per subject', () => {
    expect(subjectLinksHTML([{ id: 'a b', name: 'A & B' }])).toContain('href="#/catalog?subject=a%20b">A &amp; B</a>');
  });
});

describe('initMenu', () => {
  test('the burger opens and closes the menu', () => {
    const { nav, burger } = setup();
    click(burger);
    expect(nav.classList.contains('menu--open')).toBe(true);
    expect(burger.getAttribute('aria-expanded')).toBe('true');
    click(burger);
    expect(nav.classList.contains('menu--open')).toBe(false);
  });

  test('submenu toggles open one submenu at a time and close again', () => {
    const { toggles } = setup();
    click(toggles[0]);
    expect(toggles[0].getAttribute('aria-expanded')).toBe('true');
    expect(toggles[0].closest('.menu__item').classList.contains('menu__item--open')).toBe(true);
    click(toggles[1]);
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
    expect(toggles[1].getAttribute('aria-expanded')).toBe('true');
    click(toggles[1]);
    expect(toggles[1].getAttribute('aria-expanded')).toBe('false');
  });

  test('choosing a link closes the menu; other clicks in the menu do not', () => {
    const { nav, burger } = setup();
    click(burger);
    click(nav.querySelector('.menu__list'));
    expect(nav.classList.contains('menu--open')).toBe(true);
    click(nav.querySelector('a[href="#/contacts"]'));
    expect(nav.classList.contains('menu--open')).toBe(false);
  });

  test('Escape closes everything and returns focus to the burger', () => {
    const { nav, burger, toggles } = setup();
    click(burger);
    click(toggles[0]);
    key('Escape');
    expect(nav.classList.contains('menu--open')).toBe(false);
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(burger);
  });

  test('Escape with a closed menu leaves focus alone; other keys are ignored', () => {
    const { toggles } = setup();
    click(toggles[0]);
    key('a');
    expect(toggles[0].getAttribute('aria-expanded')).toBe('true');
    key('Escape');
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(document.body);
  });

  test('a click outside the header closes submenus', () => {
    const { header, toggles } = setup();
    click(toggles[0]);
    click(header.querySelector('.logo__name'));
    expect(toggles[0].getAttribute('aria-expanded')).toBe('true');
    click(document.querySelector('[data-view]'));
    expect(toggles[0].getAttribute('aria-expanded')).toBe('false');
  });

  test('setActive marks the current section', () => {
    const { menu, nav } = setup();
    menu.setActive('catalog');
    expect(nav.querySelector('[aria-current="page"]').dataset.routeLink).toBe('catalog');
    menu.setActive('about');
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(nav.querySelector('[aria-current="page"]').dataset.routeLink).toBe('about');
  });

  test('setSubjects adds subject links after "All books"', () => {
    const { menu, nav } = setup();
    menu.setSubjects([{ id: 'history', name: 'History' }]);
    expect([...nav.querySelectorAll('#submenu-catalog a')].map((a) => a.textContent)).toEqual(['All books', 'History']);
  });

  test('setLoanCount shows the badge only when there are loans', () => {
    const { menu, nav } = setup();
    const badge = nav.querySelector('[data-loan-count]');
    menu.setLoanCount(2);
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe('2');
    menu.setLoanCount(0);
    expect(badge.hidden).toBe(true);
  });
});
