/* Keeps the app itself available without a connection. Trip data is saved by the app in IndexedDB. */
// vite.config.ts fills these in for each build.
const CACHE = "app-__VERSION__";
const FILES = ["/", ...__FILES__];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    // The newest page first, so an update is never hidden; the saved one only without a connection.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put("/", copy)));
          }
          return response;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }
  // Photos are kept once they have been seen, so a saved trip still looks right without a connection.
  if (url.pathname.startsWith("/photos/")) {
    event.respondWith(
      caches.match(request).then(
        (saved) =>
          saved ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
            }
            return response;
          })
      )
    );
    return;
  }
  // Built files have a hash in their name, so a saved copy is always the right one.
  if (url.pathname.startsWith("/assets/")) event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request)));
});
