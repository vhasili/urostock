// UroStock: service worker para que la app abra sin conexión.
const CACHE = 'urostock-v4';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './js/config.js', './js/data.js', './js/core.js', './js/views.js', './js/sheets.js', './js/main.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero (así llegan las actualizaciones); caché si no hay conexión.
// Las llamadas al servidor de datos nunca se cachean.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.url.includes('.supabase.co')) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && (req.url.startsWith(self.location.origin) || /cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.g/.test(req.url))) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
