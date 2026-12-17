// Client-side pagination: slicing a list into pages and the page navigation.

export const PER_PAGE = 10;

export function paginate(items, page, perPage = PER_PAGE) {
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * perPage;
  const slice = items.slice(start, start + perPage);
  return {
    items: slice,
    page: current,
    pages,
    total: items.length,
    from: slice.length ? start + 1 : 0,
    to: start + slice.length,
  };
}

// Page numbers to show. Up to 7 pages: all of them. More: first, last and the
// neighbours of the current page, with null where pages are skipped.
// pageList(6, 12) -> [1, null, 5, 6, 7, null, 12]
export function pageList(page, pages) {
  const list = [];
  for (let n = 1; n <= pages; n += 1) {
    if (pages <= 7 || n === 1 || n === pages || Math.abs(n - page) <= 1) list.push(n);
    else if (list[list.length - 1] !== null) list.push(null);
  }
  return list;
}

function pageButton(n, page) {
  const current = n === page;
  return `
    <li class="pagination__item">
      <button class="pagination__button${current ? ' pagination__button--current' : ''}" type="button"
        data-page="${n}" ${current ? 'aria-current="page"' : ''} aria-label="Page ${n}">${n}</button>
    </li>`;
}

export function paginationHTML({ page, pages }, label) {
  if (pages <= 1) return '';
  const numbers = pageList(page, pages)
    .map((n) => (n === null ? '<li class="pagination__item pagination__item--gap" aria-hidden="true">…</li>' : pageButton(n, page)))
    .join('');
  return `
    <nav class="pagination" aria-label="${label}">
      <ul class="pagination__list">
        <li class="pagination__item">
          <button class="pagination__button pagination__button--step" type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>
            <span aria-hidden="true">‹</span> <span class="pagination__word">Previous</span>
          </button>
        </li>
        ${numbers}
        <li class="pagination__item">
          <button class="pagination__button pagination__button--step" type="button" data-page="${page + 1}" ${page === pages ? 'disabled' : ''}>
            <span class="pagination__word">Next</span> <span aria-hidden="true">›</span>
          </button>
        </li>
      </ul>
    </nav>`;
}

// One listener for all page buttons, even after the navigation is redrawn.
export function bindPagination(container, onChange) {
  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (button && !button.disabled) onChange(Number(button.dataset.page));
  });
}
