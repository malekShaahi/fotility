/* Fotility service worker — makes repeat visits feel instant.
 *
 * Strategy (deliberately conservative so deploys propagate quickly):
 *   - /assets/*   → cache-first (Vite fingerprints them; immutable)
 *   - navigations → network-first, cached copy as offline fallback
 *   - fonts       → stale-while-revalidate (safe: display=swap)
 *   - team logos  → cache-first, capped so tiny phone storage isn't flooded
 *   - /api/* + websockets → never touched (always network)
 *
 * Bump VERSION to invalidate every cache on deploy.
 */
const VERSION = "v2";
const SHELL_CACHE = `fotility-shell-${VERSION}`;
const ASSET_CACHE = `fotility-assets-${VERSION}`;
const IMAGE_CACHE = `fotility-images-${VERSION}`;
const MAX_IMAGE_ENTRIES = 120;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response && response.status === 200) {
    cache.put(request, response.clone());
    if (cacheName === IMAGE_CACHE) trimImageCache(cache);
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.status === 200) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => hit);
  return hit || network;
}

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const hit = await cache.match(request);
    if (hit) return hit;
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

/** Old phones have little storage — drop the oldest cached logos. */
async function trimImageCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length <= MAX_IMAGE_ENTRIES) return;
    for (const key of keys.slice(0, keys.length - MAX_IMAGE_ENTRIES)) {
      await cache.delete(key);
    }
  } catch {
    /* trimming is best-effort */
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Live data and auth must never come from a cache.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/socket.io/")) {
    return;
  }

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith(networkFirstPage(request));
      return;
    }
    if (url.pathname.startsWith("/assets/")) {
      event.respondWith(
        cacheFirst(request, ASSET_CACHE).catch(() => fetch(request)),
      );
      return;
    }
    event.respondWith(
      staleWhileRevalidate(request, SHELL_CACHE).catch(() => fetch(request)),
    );
    return;
  }

  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    event.respondWith(
      staleWhileRevalidate(request, SHELL_CACHE).catch(() => fetch(request)),
    );
    return;
  }

  if (request.destination === "image") {
    event.respondWith(
      cacheFirst(request, IMAGE_CACHE).catch(() => fetch(request)),
    );
  }
});
