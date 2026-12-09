/* MatheQuest – Service Worker: Offline nach dem ersten Laden (nur bei Auslieferung über http/https) */
var CACHE = 'mathequest-0.3.1';
var FILES = ['./', './index.html', './css/style.css', './manifest.webmanifest',
  './icons/icon.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './js/config.js', './js/math/format.js', './js/math/generator.js', './js/math/validator.js', './js/math/hints.js',
  './js/learn/learn.js', './js/core/storage.js', './js/core/rewards.js', './js/game/levels.js', './js/game/engine.js',
  './js/game/audio.js', './js/game/renderer.js', './js/game/runner.js', './js/ui/app.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k.indexOf('mathequest-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Netz zuerst (immer aktuelle Version), bei fehlendem Netz aus dem Speicher */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function (r) {
    if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return r;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    });
  }));
});
