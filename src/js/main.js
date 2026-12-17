// Entry point loaded by index.html.

import { startApp } from './app.js';
import { createApi } from './core/api.js';
import { getStorage } from './core/storage.js';

startApp({
  doc: document,
  win: window,
  api: createApi({ baseUrl: 'api/', fetchImpl: (...args) => window.fetch(...args), timeout: 8000 }),
  storage: getStorage(window),
});
