// Small DOM helpers shared by every view and component.

export function escapeHTML(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// querySelector that fails loudly: a missing element is a bug in the markup.
export function requireElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

// Reads the named fields of a form into a plain object of trimmed strings.
export function readForm(form, names) {
  return Object.fromEntries(names.map((name) => [name, String(form.elements[name].value).trim()]));
}

// Shows one message per field next to it and marks the field invalid.
// errors: { fieldName: 'message' }; fields without a message are cleared.
export function showFieldErrors(form, names, errors) {
  names.forEach((name) => {
    const box = form.querySelector(`[data-error-for="${name}"]`);
    box.textContent = errors[name] || '';
    const field = form.elements[name];
    if (field) field.setAttribute('aria-invalid', String(Boolean(errors[name])));
  });
}
