import {
  PER_PAGE, paginate, pageList, paginationHTML, bindPagination,
} from '../../src/js/components/pagination.js';
import { click } from '../helpers.js';

const items = Array.from({ length: 45 }, (_, i) => i + 1);

describe('paginate', () => {
  test('10 per page by default', () => {
    expect(PER_PAGE).toBe(10);
    expect(paginate(items, 2)).toEqual({ items: items.slice(10, 20), page: 2, pages: 5, total: 45, from: 11, to: 20 });
  });

  test('last page is shorter', () => {
    expect(paginate(items, 5)).toMatchObject({ items: [41, 42, 43, 44, 45], from: 41, to: 45 });
  });

  test('page numbers out of range are clamped', () => {
    expect(paginate(items, 99).page).toBe(5);
    expect(paginate(items, 0).page).toBe(1);
  });

  test('an empty list has one empty page', () => {
    expect(paginate([], 1, 10)).toEqual({ items: [], page: 1, pages: 1, total: 0, from: 0, to: 0 });
  });
});

describe('pageList', () => {
  test('few pages: all of them', () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
    expect(pageList(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test('many pages: gaps around the current page', () => {
    expect(pageList(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
    expect(pageList(1, 12)).toEqual([1, 2, null, 12]);
  });
});

describe('paginationHTML', () => {
  test('nothing for a single page', () => {
    expect(paginationHTML({ page: 1, pages: 1 }, 'Pages')).toBe('');
  });

  test('first page: Previous disabled, page 1 current', () => {
    document.body.innerHTML = paginationHTML({ page: 1, pages: 5 }, 'Pages');
    const buttons = [...document.querySelectorAll('.pagination__button')];
    expect(buttons[0].disabled).toBe(true);
    expect(buttons.at(-1).disabled).toBe(false);
    expect(document.querySelector('[aria-current="page"]').textContent).toBe('1');
    expect(document.querySelector('.pagination').getAttribute('aria-label')).toBe('Pages');
  });

  test('last page: Next disabled, gaps shown', () => {
    document.body.innerHTML = paginationHTML({ page: 12, pages: 12 }, 'Pages');
    expect(document.querySelector('[data-page="13"]').disabled).toBe(true);
    expect(document.querySelectorAll('.pagination__item--gap')).toHaveLength(1);
  });
});

describe('bindPagination', () => {
  test('reports the chosen page, ignores disabled buttons and other clicks', () => {
    const container = document.createElement('div');
    container.innerHTML = paginationHTML({ page: 1, pages: 3 }, 'Pages');
    document.body.append(container);
    const onChange = jest.fn();
    bindPagination(container, onChange);

    click(container.querySelector('[data-page="3"]'));
    click(container.querySelector('[data-page="0"]'));
    click(container.querySelector('.pagination__list'));
    expect(onChange.mock.calls).toEqual([[3]]);
  });
});
