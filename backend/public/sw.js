/*
 * Fotility service worker — makes repeat visits feel instant.
 *
 * Strategy:
 *   - /assets/*            → cache-first (Vite hashed bundles, safe forever)
 *   - navigations          → network-first with shell fallback
 *   - other same-origin    → stale-while-revalidate
 *   - fonts.googleapis.com → DO NOT intercept (browser handles CORS correctly)
 *   - fonts.gstatic.com    → DO NOT intercept (opaque responses break font loading)
 *   - images.fotmob.com    → DO NOT intercept (server blocks SW fetches, 408s)
 *   - /api/*               → never touched
 *   - websockets           → never touched
 *   - everything else      → pass through (no respondWith)
 *
 * Why we skip fonts & fotmob:
 *   Google Fonts CSS uses CORS and the browser already has its own HTTP cache.
 *   Intercepting it from a SW adds no value and risks returning undefined when
 *   both the cache and the network miss.
 *   FotMob's image CDN does not send CORS headers and actively blocks requests
 *   that come from a Service Worker context (User-Agent / Referer mismatch),
 *   so every SW-intercepted request returns a network error or 408.
 *   The browser fetches these fine on its own — just don't touch them.
 */

const VERSION = "v5";

const SHELL_CACHE = `fotility-shell-${VERSION}`;
const ASSET_CACHE = `fotility-assets-${VERSION}`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key)),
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
  if (response?.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);

  // Always kick off a network refresh in the background
  const networkPromise = fetch(request)
    .then((response) => {
      if (response?.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  // Return cached immediately if we have it; otherwise wait for network
  if (hit) return hit;
  const response = await networkPromise;
  return response ?? new Response("Network error", { status: 503 });
}

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response?.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const hit = await cache.match(request);
    if (hit) return hit;
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // ── Never intercept these — pass through silently ──────────────────────────

  // API + WebSockets
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/socket.io/")
  ) {
    return;
  }

  // Google Fonts (stylesheet + font files) — browser HTTP cache is sufficient;
  // intercepting causes "non-Response undefined" errors when cache is cold.
  if (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    return;
  }

  // FotMob CDN — server blocks SW-originated fetches (no CORS headers,
  // Referer/UA check), resulting in network errors and 408s.
  // The browser fetches these correctly on its own.
  if (url.hostname === "images.fotmob.com") {
    return;
  }

  // ── Same-origin requests ───────────────────────────────────────────────────

  if (url.origin === self.location.origin) {
    // React Router navigations
    if (request.mode === "navigate") {
      event.respondWith(networkFirstPage(request));
      return;
    }

    // Vite assets have content-hash filenames — safe to cache forever
    if (url.pathname.startsWith("/assets/")) {
      event.respondWith(
        cacheFirst(request, ASSET_CACHE).catch(() => fetch(request)),
      );
      return;
    }

    // sw.js itself — never cache (browser handles update checks)
    if (url.pathname === "/sw.js") {
      return;
    }

    // Everything else same-origin (icons, manifest, etc.)
    event.respondWith(
      staleWhileRevalidate(request, SHELL_CACHE),
    );
    return;
  }

  // ── All other external origins — do not intercept ─────────────────────────
});
