/* Replaces Mealie's Workbox service worker (served at /sw.js by mealie-front).
   Mealie's precaches index.html and answers every navigation from that copy, so a browser that
   installed it once kept a stale page: without the theme, or pointing at files that no longer
   exist. This one keeps the app installable (and the share target working) but always goes to the
   network: on activation it deletes the old caches and reloads open tabs once. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
    var tabs = await self.clients.matchAll({ type: 'window' });
    tabs.forEach(function (t) { try { t.navigate(t.url); } catch (e) {} });
  })());
});
// A fetch handler that just uses the network (keeps "installable" happy on every browser).
self.addEventListener('fetch', function () {});
