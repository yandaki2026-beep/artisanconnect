/* eslint-disable no-restricted-globals */
// ArtisanConnect service worker
// Conservative app-shell caching with an offline fallback.
//
// SECURITY BOUNDARY: sensitive traffic is never read from or written to a cache:
//   - Non-GET (mutation) requests
//   - API routes (/api/...)
//   - Requests carrying an Authorization header
//   - URLs containing access/refresh tokens
'use strict';

const VERSION = 'v1';
const APP_SHELL_CACHE = `ac-shell-${VERSION}`;
const STATIC_CACHE = `ac-static-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const INDEX_URL = '/index.html';
const START_URL = './';

const APP_SHELL = [START_URL, INDEX_URL, '/manifest.json', '/icons/icon.svg', '/icons/maskable.svg', OFFLINE_URL];

const STATIC_EXTENSIONS_PATTERN = /\.(?:css|m?js|png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf|eot|otf)$/i;
const API_PATTERN = /\/api(\/v\d+)?\//;
const TOKEN_PATTERN = /(access_token|accessToken|refresh_token|refreshToken|token)=/i;

/**
 * Decide whether a request is safe to cache.
 * This is the single source of truth for the no-caching security boundary.
 * - Only read-only (GET) requests.
 * - Only the app's own origin.
 * - Never API traffic.
 * - Never URLs that may carry tokens.
 * - Never authenticated requests.
 */
function isSafeToCache(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (API_PATTERN.test(url.pathname)) return false;
  if (TOKEN_PATTERN.test(url.search)) return false;
  if (request.headers.has('Authorization')) return false;
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith('ac-')).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Navigations (app shell routes): network first, offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(APP_SHELL_CACHE).then((cache) => cache.put(INDEX_URL, copy));
          return response;
        })
        .catch(() => caches.match(INDEX_URL).then((cached) => cached || caches.match(OFFLINE_URL))),
    );
    return;
  }

  if (!isSafeToCache(request)) return;

  // Static assets: cache first with background refresh.
  if (STATIC_EXTENSIONS_PATTERN.test(new URL(request.url).pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
    return;
  }

  // Unknown same-origin safe GET requests: network first, cached fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});