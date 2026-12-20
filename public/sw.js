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
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.all(
          CORE_PRECACHE.map((url) => {
            const req =
              url === './' || url === './index.html' || url === './manifest.webmanifest'
                ? new Request(url, { cache: 'reload' })
                : new Request(url);
            return cache.add(req);
          }),
        ),
      )
      .then(() => self.skipWaiting()),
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

  // Navigation requests: network-first (revalidating with server) with versioned SHELL_CACHE fallback offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache' }))
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('./index.html', clone));
          }
          return res;
        })
        .catch(() =>
          caches
            .open(SHELL_CACHE)
            .then((c) => c.match('./index.html').then((r) => r || c.match('./'))),
        ),
    );
    return;
  }

  // Waveform samples & data JSONs: check current versioned DATA_CACHE/SHELL_CACHE first, else network
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      caches.open(DATA_CACHE).then((dataCache) =>
        dataCache.match(req).then((cachedData) => {
          if (cachedData) return cachedData;
          return caches.open(SHELL_CACHE).then((shellCache) =>
            shellCache.match(req).then((cachedShell) => {
              if (cachedShell) return cachedShell;
              return fetch(req).then((res) => {
                if (res.ok) {
                  dataCache.put(req, res.clone());
                }
                return res;
              });
            }),
          );
        }),
      ),
    );
    return;
  }

  // Static app assets (content-hashed JS, CSS, local KaTeX woff2 fonts): versioned SHELL_CACHE first
  event.respondWith(
    caches.open(SHELL_CACHE).then((shellCache) =>
      shellCache.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            shellCache.put(req, res.clone());
          }
          return res;
        });
      }),
    ),
  );
});
