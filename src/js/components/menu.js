// Main menu: burger button on small screens, submenus that open on hover,
// keyboard focus or a tap on their toggle button, and the current-page mark.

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
    if (menu.classList.contains('menu--open')) burger.focus();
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
