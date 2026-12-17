// Central error handling: turns any error into a message a reader can act on,
// draws the error state with a Retry button and catches anything uncaught.

import { ApiError } from './api.js';
import { escapeHTML } from './dom.js';

export function describeError(error) {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return {
        title: 'We could not reach the library server',
        message: 'Check your internet connection and try again.',
      };
    }
    if (error.status === 404) {
      return {
        title: 'This information is missing',
        message: 'The data for this page was not found on the server.',
      };
    }
    return {
      title: 'The library server had a problem',
      message: 'Please try again in a moment.',
    };
  }
  return {
    title: 'Something went wrong',
    message: 'An unexpected error stopped this part of the page from loading.',
  };
}

export function errorStateHTML(error) {
  const { title, message } = describeError(error);
  return `
    <div class="state state--error" role="alert">
      <h2 class="state__title">${escapeHTML(title)}</h2>
      <p class="state__text">${escapeHTML(message)}</p>
      <button class="button state__action" type="button" data-retry>Try again</button>
    </div>`;
}

// Replaces the container content with the error state; Retry calls onRetry.
export function showErrorState(container, error, onRetry) {
  container.innerHTML = errorStateHTML(error);
  container.querySelector('[data-retry]').addEventListener('click', onRetry);
}

export function reportError(error, logger) {
  logger.error('[library]', error);
}

// Last line of defence: errors nobody caught are logged and the reader is told.
export function installGlobalErrorHandlers(win, notify) {
  win.addEventListener('error', (event) => {
    reportError(event.error || event.message, win.console);
    notify('Something went wrong on this page. If it keeps happening, reload the page.');
  });
  win.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason, win.console);
    notify(`${describeError(event.reason).title}.`);
  });
}
