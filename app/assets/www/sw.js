// Offline cache for the web build. Bump VERSION on every release so phones pick up the new files.
const VERSION = 'bovine-atlas-0.5.0';
const FILES = ['./', './index.html', './app.js', './chicken.js', './species.js', './course.js', './quiz.js', './data.js', './lib/three.min.js', './lib/OrbitControls.js',
  './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Network first so every deploy shows up on the next load; the cache is only the offline fallback.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
