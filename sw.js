const CACHE_NAME = 'albab-baldia-shell-v3';
const APP_ROOT = new URL('./', self.registration.scope);
const APP_ENTRY = new URL('index.html', APP_ROOT);
const CORE_ASSETS = [
  APP_ROOT.href,
  APP_ENTRY.href,
  new URL('manifest.webmanifest', APP_ROOT).href,
  new URL('icons/icon-192.png', APP_ROOT).href,
  new URL('icons/icon-512.png', APP_ROOT).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(APP_ENTRY.href, response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match(APP_ENTRY.href)) ||
               (await caches.match(APP_ROOT.href)) ||
               new Response('التطبيق غير متاح حالياً. افتح الاتصال بالإنترنت مرة واحدة ثم أعد المحاولة.', {
                 status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}
               });
      }
    })());
    return;
  }

  if (CORE_ASSETS.includes(request.url)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    })());
  }
});
