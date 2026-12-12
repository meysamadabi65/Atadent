const CACHE_NAME = 'atadent-shell-v35';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './logo.webp',
  './logo.gif',
  './manifest.webmanifest',
  './icons/icon.svg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/v1/') || url.pathname.includes('/functions/v1/')) return;
  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok && (request.mode === 'navigate' || /\.(html|css|js|webp)$/.test(url.pathname) || url.pathname.includes('/icons/'))) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match('./index.html')))
  );
});