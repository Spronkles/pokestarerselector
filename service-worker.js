const CACHE_NAME = "starter-selector-v1";
const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./pokemon.json",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_FILES);
    // Pre-cache the artwork while online. Cross-origin images are stored as
    // opaque responses, which are sufficient for <img> display while offline.
    try {
      const response = await fetch("./pokemon.json");
      const pokemon = await response.json();
      const imageUrls = [...new Set(pokemon.map(p => p.image).filter(Boolean))];
      await Promise.allSettled(imageUrls.map(async url => {
        const imageResponse = await fetch(url, { mode: "no-cors", cache: "force-cache" });
        if (imageResponse && (imageResponse.type === "opaque" || imageResponse.ok)) {
          await cache.put(url, imageResponse);
        }
      }));
    } catch (error) {
      // The app shell still installs if artwork pre-caching fails.
      console.warn("Some artwork could not be pre-cached:", error);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("starter-selector-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // App files: cache-first, with network fallback.
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        return caches.match("./index.html");
      }
    })());
    return;
  }

  // Cross-origin Pokémon artwork: use the cached copy if the network is gone.
  if (request.destination === "image") {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone()).catch(() => {});
        return response;
      } catch (error) {
        return new Response("", { status: 504, statusText: "Offline image unavailable" });
      }
    })());
  }
});
