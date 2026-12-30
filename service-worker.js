const CACHE_NAME = "exambuddy-v1";

self.addEventListener("install", (event) => {
  const scope = self.registration.scope;
  const appShell = [
    scope,
    new URL("index.html", scope).href,
    new URL("manifest.json", scope).href,
    new URL("logo192.png", scope).href,
    new URL("logo512.png", scope).href,
  ];

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(appShell))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("exambuddy-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (!response.ok) return response;
          const cachedResponse = response.clone();
          return caches.open(CACHE_NAME).then((cache) =>
            cache.put(request, cachedResponse).then(() => response)
          );
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match(self.registration.scope)))
    );
    return;
  }

  if (!["script", "style", "image", "font", "manifest"].includes(request.destination)) return;

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (!response.ok) return response;
          const cachedResponse = response.clone();
          return caches.open(CACHE_NAME).then((cache) =>
            cache.put(request, cachedResponse).then(() => response)
          );
        })
    )
  );
});
