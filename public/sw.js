const CACHE_VERSION = '/*__CACHE_VERSION__*/';
const SHELL_CACHE = `ee2021-shell-${CACHE_VERSION}`;
const DATA_CACHE = `ee2021-data-${CACHE_VERSION}`;

const CORE_DATA_FILES = [
  './data/formulas.json',
  './data/circuits.json',
  './data/switching_states.json',
  './data/waveforms.json',
  './data/harmonic_tables.json',
  './data/theory_questions.json',
  './data/formula_questions.json',
  './data/circuit_questions.json',
  './data/switching_questions.json',
  './data/waveform_questions.json',
  './data/source_exercises.json',
  './data/calculation_templates.json',
  './data/personal_mistakes.json',
  './data/sources.json',
  './data/unverified_notes.json',
  './data/validation_summary.json',
];

const CORE_PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
/*__BUILD_ASSETS__*/
  ...CORE_DATA_FILES,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(CORE_PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, DATA_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('ee2021-') && !keep.has(k)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (msg.type === 'CACHE_ALL_OFFLINE') {
    const port = event.ports && event.ports[0];
    const allData = [...CORE_DATA_FILES, './data/waveform_samples.json'];
    event.waitUntil(
      caches
        .open(DATA_CACHE)
        .then((cache) => cache.addAll(allData))
        .then(() => {
          if (port) port.postMessage({ ok: true, cacheVersion: CACHE_VERSION });
        })
        .catch((err) => {
          if (port) port.postMessage({ ok: false, error: String(err) });
        }),
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network first with cached index.html fallback for offline subpath reload
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('./index.html', clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))),
    );
    return;
  }

  // Waveform samples & data JSONs: cache-first in versioned DATA_CACHE
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(DATA_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        });
      }),
    );
    return;
  }

  // Static app assets (JS, CSS, local KaTeX woff2 fonts): cache-first with runtime populate
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, clone));
        }
        return res;
      });
    }),
  );
});
