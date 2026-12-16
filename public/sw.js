const CACHE_NAME = 'chessmind-pwa-v8';

const PRECACHE_STOCKFISH = [
  '/manifest.json',
  '/icon.svg',
  '/stockfish/stockfish-17.1-lite-single.js',
  '/stockfish/stockfish-17.1-lite-single.wasm',
  '/stockfish/stockfish.js',
  '/stockfish/stockfish.wasm.js',
  '/stockfish/stockfish.wasm'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        PRECACHE_STOCKFISH.map((url) =>
          fetch(url, { cache: 'reload' }).then((response) => {
            const ct = (response.headers.get('content-type') || '').toLowerCase();
            if (response.ok && !ct.includes('text/html')) {
              return cache.put(url, response);
            }
          })
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache live Lichess or Chess.com API game fetches
  if (
    url.hostname.includes('lichess.org') ||
    url.hostname.includes('chess.com') ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  // Stockfish WASM/JS assets: cache-first for fast offline loading (never cache HTML fallback)
  if (url.pathname.startsWith('/stockfish/')) {
    event.respondWith(
      caches.match(req).then((cachedResponse) => {
        if (cachedResponse) {
          const cachedCt = (cachedResponse.headers.get('content-type') || '').toLowerCase();
          if (!cachedCt.includes('text/html')) {
            return cachedResponse;
          }
        }
        return fetch(req).then((networkResponse) => {
          const netCt = (networkResponse.headers.get('content-type') || '').toLowerCase();
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === 'basic' &&
            !netCt.includes('text/html')
          ) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, responseToCache);
            });
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // App shell (HTML, JS, CSS, JSON, SVG): network-first so updates always apply immediately
  event.respondWith(
    fetch(req)
      .then((networkResp) => {
        if (
          networkResp &&
          networkResp.status === 200 &&
          networkResp.type === 'basic'
        ) {
          const copy = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return networkResp;
      })
      .catch(() =>
        caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('/index.html') : undefined))
      )
  );
});
