import { ApiError } from '../../src/js/core/api.js';
import {
  describeError, errorStateHTML, showErrorState, reportError, installGlobalErrorHandlers,
} from '../../src/js/core/errors.js';
import { click } from '../helpers.js';

const apiError = (status) => new ApiError('x', { status, url: 'api/x.json' });

describe('describeError', () => {
  test('network failure', () => {
    expect(describeError(apiError(0)).title).toBe('We could not reach the library server');
  });

  test('missing data', () => {
    expect(describeError(apiError(404)).title).toBe('This information is missing');
  });

  test('server error', () => {
    expect(describeError(apiError(500)).title).toBe('The library server had a problem');
  });

  test('anything else', () => {
    expect(describeError(new TypeError('x')).title).toBe('Something went wrong');
    expect(describeError(undefined).title).toBe('Something went wrong');
  });
});

describe('error state', () => {
  test('errorStateHTML is an alert with a retry button', () => {
    document.body.innerHTML = errorStateHTML(apiError(0));
    expect(document.querySelector('[role="alert"] .state__title').textContent).toBe('We could not reach the library server');
    expect(document.querySelector('[data-retry]').textContent).toBe('Try again');
  });

  test('showErrorState calls onRetry when Try again is pressed', () => {
    const container = document.createElement('div');
    const onRetry = jest.fn();
    showErrorState(container, apiError(500), onRetry);
    click(container.querySelector('[data-retry]'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('reportError', () => {
  test('logs through the given logger', () => {
    const logger = { error: jest.fn() };
    const error = new Error('x');
    reportError(error, logger);
    expect(logger.error).toHaveBeenCalledWith('[library]', error);
  });
});

describe('installGlobalErrorHandlers', () => {
  let win;
  let notify;

  beforeEach(() => {
    win = new EventTarget();
    win.console = { error: jest.fn() };
    notify = jest.fn();
    installGlobalErrorHandlers(win, notify);
  });

  test('uncaught errors are logged and the reader is told', () => {
    const error = new Error('boom');
    win.dispatchEvent(Object.assign(new Event('error'), { error }));
    expect(win.console.error).toHaveBeenCalledWith('[library]', error);
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('Something went wrong'));
  });

  test('error events without an error object log the message', () => {
    win.dispatchEvent(Object.assign(new Event('error'), { message: 'Script error.' }));
    expect(win.console.error).toHaveBeenCalledWith('[library]', 'Script error.');
  });

  test('unhandled promise rejections are logged and described', () => {
    const reason = apiError(0);
    win.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason }));
    expect(win.console.error).toHaveBeenCalledWith('[library]', reason);
    expect(notify).toHaveBeenCalledWith('We could not reach the library server.');
  });
});
