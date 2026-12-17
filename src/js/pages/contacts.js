// Contacts page: map with the library location, address, phone, email,
// opening hours and a contact form with validation.

import { escapeHTML, readForm, showFieldErrors } from '../core/dom.js';
import { viewHeadHTML } from '../components/view-head.js';
import { hoursTableHTML } from '../components/hours-table.js';
import { mapHTML, initMap } from '../components/map.js';
import { validateMessage } from '../services/messages.js';

const FIELDS = ['name', 'email', 'topic', 'message'];

export function loadContacts(api) {
  return Promise.all([api.getContacts(), api.getLibrary()]).then(([contacts, library]) => ({ contacts, library }));
}

function formHTML(topics) {
  const field = (name, label, input) => `
    <div class="form__field">
      <label class="form__label" for="contact-${name}">${label}</label>
      ${input}
      <p class="form__error" id="contact-${name}-error" data-error-for="${name}"></p>
    </div>`;
  const attrs = (name) => `class="form__input" id="contact-${name}" name="${name}" aria-describedby="contact-${name}-error"`;
  return `
    <form class="form" data-contact-form novalidate>
      ${field('name', 'Your name', `<input ${attrs('name')} type="text" autocomplete="name">`)}
      ${field('email', 'Email', `<input ${attrs('email')} type="email" autocomplete="email">`)}
      ${field('topic', 'Topic', `<select ${attrs('topic')}><option value="">Choose a topic</option>${topics
    .map((t) => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.label)}</option>`).join('')}</select>`)}
      ${field('message', 'Message', `<textarea ${attrs('message')} rows="5"></textarea>`)}
      <button class="button form__submit" type="submit">Send message</button>
      <p class="form__done" data-form-done role="status"></p>
    </form>`;
}

export function renderContacts(ctx, { contacts, library }) {
  const a = contacts.address;
  ctx.view.innerHTML = `
    ${viewHeadHTML('Contacts', 'Visit us, call the front desk or send us a message.')}
    <div class="contacts">
      <section class="contacts__map" aria-label="Map">
        ${mapHTML(contacts.location, `Map: ${library.name}, ${a.street}, ${a.city}`)}
      </section>
      <section class="contacts__info panel" aria-labelledby="address-title">
        <h2 class="contacts__heading" id="address-title">Address</h2>
        <address class="contacts__address">
          ${escapeHTML(library.name)}<br>${escapeHTML(a.street)}<br>${escapeHTML(a.city)} ${escapeHTML(a.postcode)}
        </address>
        <p class="contacts__note">${escapeHTML(a.directions)}</p>
        <h2 class="contacts__heading">Phone and email</h2>
        <p class="contacts__line"><a class="contacts__link" href="tel:${contacts.phone.replace(/\s/g, '')}">${escapeHTML(contacts.phone)}</a></p>
        <p class="contacts__line"><a class="contacts__link" href="mailto:${escapeHTML(contacts.email)}">${escapeHTML(contacts.email)}</a></p>
        <p class="contacts__note">${escapeHTML(contacts.desk)}</p>
        <h2 class="contacts__heading">Opening hours</h2>
        ${hoursTableHTML(library.hours, ctx.now())}
      </section>
      <section class="contacts__form" aria-labelledby="form-title">
        <h2 class="contacts__heading" id="form-title">Send us a message</h2>
        ${formHTML(contacts.topics)}
      </section>
    </div>`;

  initMap(ctx.view.querySelector('.map'), contacts.location);
  const form = ctx.view.querySelector('[data-contact-form]');
  const done = form.querySelector('[data-form-done]');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    done.textContent = '';
    const values = readForm(form, FIELDS);
    const errors = validateMessage(values, contacts.topics);
    showFieldErrors(form, FIELDS, errors);
    const firstInvalid = FIELDS.find((name) => errors[name]);
    if (firstInvalid) {
      form.elements[firstInvalid].focus();
      return;
    }
    ctx.outbox.send(values).then(
      () => {
        form.reset();
        done.textContent = `Thank you, ${values.name}. We will answer within two working days.`;
      },
      (error) => ctx.toast(error.message, 'error'),
    );
  });
}
