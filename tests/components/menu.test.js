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

  describe('desktop pointer and toggle (regression: a click must really close it)', () => {
    const pointer = (el, type, pointerType = 'mouse') =>
      el.dispatchEvent(Object.assign(new Event(type), { pointerType }));
    const shown = (toggle) => toggle.closest('.menu__item').classList.contains('menu__item--open');
    const expanded = (toggle) => toggle.getAttribute('aria-expanded');

    test('a mouse over the item opens the submenu; leaving closes it', () => {
      const { toggles } = setup();
      const item = toggles[1].closest('.menu__item');
      pointer(item, 'pointerenter');
      expect(shown(toggles[1])).toBe(true);
      expect(expanded(toggles[1])).toBe('true');
      pointer(item, 'pointerleave');
      expect(shown(toggles[1])).toBe(false);
      expect(expanded(toggles[1])).toBe('false');
    });

    test('the toggle closes and reopens it while the pointer stays over the item', () => {
      const { toggles } = setup();
      const item = toggles[1].closest('.menu__item');
      pointer(item, 'pointerenter');
      click(toggles[1]);
      expect(shown(toggles[1])).toBe(false);
      expect(expanded(toggles[1])).toBe('false');
      click(toggles[1]);
      expect(shown(toggles[1])).toBe(true);
      expect(expanded(toggles[1])).toBe('true');
      click(toggles[1]);
      pointer(item, 'pointerleave');
      pointer(item, 'pointerenter');
      expect(shown(toggles[1])).toBe(true);
    });

    test('entering one item closes the other', () => {
      const { toggles } = setup();
      click(toggles[0]);
      pointer(toggles[1].closest('.menu__item'), 'pointerenter');
      expect(shown(toggles[0])).toBe(false);
      expect(shown(toggles[1])).toBe(true);
    });

    test('touch and pen pointers, and the phone/tablet panel, do not open on hover', () => {
      const { toggles, burger } = setup();
      const item = toggles[0].closest('.menu__item');
      pointer(item, 'pointerenter', 'touch');
      expect(shown(toggles[0])).toBe(false);
      click(toggles[0]);
      pointer(item, 'pointerleave', 'touch');
      expect(shown(toggles[0])).toBe(true);
      burger.getClientRects = () => [{}]; // burger visible: panel layout
      pointer(item, 'pointerleave');
      expect(shown(toggles[0])).toBe(true);
      click(toggles[0]);
      pointer(item, 'pointerenter');
      expect(shown(toggles[0])).toBe(false);
    });

    test('focus leaving an open item closes it; moving inside does not', () => {
      const { toggles, nav } = setup();
      const item = toggles[0].closest('.menu__item');
      click(toggles[0]);
      const inside = item.querySelector('.menu__sublink');
      toggles[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }));
      expect(shown(toggles[0])).toBe(true);
      inside.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: nav.querySelector('a[href="#/contacts"]') }));
      expect(shown(toggles[0])).toBe(false);
    });

    test('Escape inside an open submenu closes it and focuses its toggle', () => {
      const { toggles } = setup();
      click(toggles[0]);
      toggles[0].closest('.menu__item').querySelector('.menu__sublink').focus();
      key('Escape');
      expect(shown(toggles[0])).toBe(false);
      expect(document.activeElement).toBe(toggles[0]);
    });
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
