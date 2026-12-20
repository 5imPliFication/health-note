/* Offline support: always try the network first (so updates show at once), fall back to the cache offline. */
const CACHE = 'hn-v3';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'icon.svg', 'manifest.webmanifest',
  'js/strings.js', 'js/util.js', 'js/data.js', 'js/store.js', 'js/sync.js', 'js/app.js'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase, fonts etc. go straight to the network
  e.respondWith(caches.open(CACHE).then(cache =>
    fetch(e.request)
      .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; })
      .catch(() => cache.match(e.request, { ignoreSearch: true }).then(hit => hit || cache.match('index.html')))));
});
