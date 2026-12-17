// Contact form: validation and a mock "send" that keeps messages in localStorage
// (the site has no back end).

import { readJSON, writeJSON } from '../core/storage.js';

export const MESSAGES_KEY = 'larch-hill-library:messages';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateMessage({ name, email, topic, message }, topics) {
  const errors = {};
  if (name.length < 2) errors.name = 'Enter your name.';
  if (!email) errors.email = 'Enter your email address so we can answer.';
  else if (!EMAIL.test(email)) errors.email = 'Enter an email address like name@example.com.';
  if (!topics.some((t) => t.id === topic)) errors.topic = 'Choose what your message is about.';
  if (message.length < 10) errors.message = 'Write at least 10 characters.';
  else if (message.length > 1000) errors.message = 'Keep the message under 1000 characters.';
  return errors;
}

export function createOutbox(storage) {
  return {
    list: () => readJSON(storage, MESSAGES_KEY, []),
    // Resolves with the saved message, rejects when the browser refused to save.
    send(message) {
      const saved = { ...message, id: `m${Date.now()}`, sentAt: new Date().toISOString() };
      const ok = writeJSON(storage, MESSAGES_KEY, [...readJSON(storage, MESSAGES_KEY, []), saved]);
      return ok ? Promise.resolve(saved) : Promise.reject(new Error('Your browser did not let us save the message.'));
    },
  };
}
