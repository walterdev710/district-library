// Main menu: burger button on small screens, submenus and the current-page mark.
// A submenu is shown only while its item has .menu__item--open, so the chevron
// and aria-expanded always match what is on screen. The toggle button opens and
// closes it (mouse, touch and keyboard alike). On desktop a mouse pointer also
// opens it on enter and closes it on leave; a click on the toggle still wins
// while the pointer stays over the item.

import { escapeHTML } from '../core/dom.js';

export function subjectLinksHTML(subjects) {
  return subjects.map((subject) => `
    <li class="menu__subitem">
      <a class="menu__sublink" href="#/catalog?subject=${encodeURIComponent(subject.id)}">${escapeHTML(subject.name)}</a>
    </li>`).join('');
}

export function initMenu(header, doc) {
  const burger = header.querySelector('[data-menu-burger]');
  const menu = header.querySelector('[data-menu]');
  const toggles = [...menu.querySelectorAll('[data-submenu-toggle]')];
  const toggleOf = (item) => item.querySelector('[data-submenu-toggle]');
  // The burger is hidden (no boxes) in the desktop layout.
  const isDesktop = () => burger.getClientRects().length === 0;

  function setSubmenu(toggle, open) {
    toggle.closest('.menu__item').classList.toggle('menu__item--open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  function closeSubmenus() {
    toggles.forEach((toggle) => setSubmenu(toggle, false));
  }

  function setOpen(open) {
    menu.classList.toggle('menu--open', open);
    burger.setAttribute('aria-expanded', String(open));
    if (!open) closeSubmenus();
  }

  burger.addEventListener('click', () => setOpen(!menu.classList.contains('menu--open')));

  toggles.forEach((toggle) => {
    const item = toggle.closest('.menu__item');
    item.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || !isDesktop()) return;
      closeSubmenus();
      setSubmenu(toggle, true);
    });
    item.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && isDesktop()) setSubmenu(toggle, false);
    });
    // Keyboard: tabbing out of an open submenu closes it.
    item.addEventListener('focusout', (event) => {
      if (!item.contains(event.relatedTarget)) setSubmenu(toggle, false);
    });
  });

  menu.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-submenu-toggle]');
    if (toggle) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      closeSubmenus();
      setSubmenu(toggle, open);
      return;
    }
    if (event.target.closest('a')) setOpen(false);
  });

  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const openItem = menu.querySelector('.menu__item--open');
    if (openItem && openItem.contains(doc.activeElement)) toggleOf(openItem).focus();
    else if (menu.classList.contains('menu--open')) burger.focus();
    setOpen(false);
  });

  doc.addEventListener('click', (event) => {
    if (!header.contains(event.target)) setOpen(false);
  });

  return {
    close: () => setOpen(false),
    // Marks the menu link of the current section, e.g. "catalog".
    setActive(section) {
      menu.querySelectorAll('[data-route-link]').forEach((link) => {
        if (link.dataset.routeLink === section) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    },
    setSubjects(subjects) {
      menu.querySelector('[data-subject-menu]').insertAdjacentHTML('beforeend', subjectLinksHTML(subjects));
    },
    setLoanCount(count) {
      const badge = menu.querySelector('[data-loan-count]');
      badge.textContent = String(count);
      badge.hidden = count === 0;
    },
  };
}
