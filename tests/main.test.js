import { startApp } from '../src/js/app.js';
import '../src/js/main.js';

jest.mock('../src/js/app.js', () => ({ startApp: jest.fn() }));

test('main starts the app with the browser document, the real API and localStorage', async () => {
  const args = startApp.mock.calls[0][0];
  expect(args.doc).toBe(document);
  expect(args.win).toBe(window);
  expect(args.storage).toBe(window.localStorage);

  window.fetch = jest.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ name: 'x' }) }));
  await expect(args.api.getLibrary()).resolves.toEqual({ name: 'x' });
  expect(window.fetch).toHaveBeenCalledWith('api/library.json', expect.any(Object));
});
