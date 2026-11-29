// Overdrive service worker: makes the app installable, work offline, and pick up new versions.
// Bump VERSION whenever any app file changes; open apps then show "A new version is ready".
const VERSION = 'overdrive-2026-11-28-3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The page asks the waiting worker to take over when you tap "Update".
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Only the app's own files. Calls to AI companies always go straight to the network.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Network first, so you always get the newest version when online; the saved copy when offline.
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request.mode === 'navigate' ? './index.html' : e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true }))
  );
});
