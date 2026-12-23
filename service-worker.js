importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE_NAME = 'hala-talab-admin-v104-regional-r41';
const BASE = '/hala-talab-admin/';
const APP_SHELL = [
  BASE,
  BASE + 'index.html',
  BASE + 'manifest.webmanifest',
  BASE + 'styles.css?v=103-quick-store-status-r40',
  BASE + 'app.js?v=104-regional-r41',
  BASE + 'teaser-ads.html',
  BASE + 'teaser-ads.js?v=2',
  BASE + 'customer-campaigns.html',
  BASE + 'customer-campaigns.js?v=6-r37',
  BASE + 'driver-reports-v2.js?v=7-r36',
  BASE + 'driver-config-v2.js?v=7-r36',
  BASE + 'driver-operations-v2.js?v=7-r36',
  BASE + 'supabase.js',
  BASE + 'config.js',
  BASE + 'icon-192.png',
  BASE + 'icon-512.png',
  BASE + 'apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of APP_SHELL) {
        try { await cache.add(url); } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('hala-talab-admin-') && key !== CACHE_NAME).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Separate regional shell must never fall back to the main admin index.
  // No regional data or login response is cached.
  if (/\/(?:bartella\.html|regional-owner\.html|regional-(?:admin|owner|client|shared)\.js|regional-admin\.css)$/.test(url.pathname)) {
    event.respondWith(fetch(event.request).catch(() => new Response('Connection required', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}})));
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match(BASE + 'index.html')))
  );
});
