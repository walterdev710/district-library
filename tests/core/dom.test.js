import { escapeHTML, requireElement, readForm, showFieldErrors } from '../../src/js/core/dom.js';

describe('escapeHTML', () => {
  test('escapes the five HTML special characters', () => {
    expect(escapeHTML(`<a href="x">Tom & Jerry's</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  });

  test('turns other values into strings', () => {
    expect(escapeHTML(42)).toBe('42');
  });
});

describe('requireElement', () => {
  test('returns the element', () => {
    document.body.innerHTML = '<p class="x"></p>';
    expect(requireElement(document, '.x').tagName).toBe('P');
  });

  test('throws when the element is missing', () => {
    document.body.innerHTML = '';
    expect(() => requireElement(document, '.x')).toThrow('Missing element: .x');
  });
});

describe('forms', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <form>
        <input name="name" value="  Ann ">
        <input name="email" value="a@b.c">
        <p data-error-for="name"></p>
        <p data-error-for="email"></p>
        <p data-error-for="form"></p>
      </form>`;
  });

  test('readForm returns trimmed values', () => {
    expect(readForm(document.querySelector('form'), ['name', 'email'])).toEqual({ name: 'Ann', email: 'a@b.c' });
  });

  test('showFieldErrors writes messages and aria-invalid, and clears them', () => {
    const form = document.querySelector('form');
    showFieldErrors(form, ['name', 'email', 'form'], { name: 'Enter your name.', form: 'Too many.' });
    expect(form.querySelector('[data-error-for="name"]').textContent).toBe('Enter your name.');
    expect(form.querySelector('[data-error-for="form"]').textContent).toBe('Too many.');
    expect(form.elements.name.getAttribute('aria-invalid')).toBe('true');
    expect(form.elements.email.getAttribute('aria-invalid')).toBe('false');

    showFieldErrors(form, ['name', 'email', 'form'], {});
    expect(form.querySelector('[data-error-for="name"]').textContent).toBe('');
    expect(form.elements.name.getAttribute('aria-invalid')).toBe('false');
  });
});
