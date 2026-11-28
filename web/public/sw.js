/* SAPA Remaja service worker — conservative by design.
 * Caches ONLY immutable static assets (/_next/static/*, icons, manifest).
 * NEVER caches /api/* responses, HTML pages, or anything private (AGENTS.md §4, PRD §13.5).
 * Offline navigation shows a neutral offline message; sensitive submissions are never queued. */
const CACHE = "sapa-static-v1";
const STATIC_PREFIXES = ["/_next/static/"];
const STATIC_FILES = ["/icon.svg", "/manifest.webmanifest", "/offline.html"];

function isCacheable(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/api/")) return false; // private data: never cache
  return STATIC_PREFIXES.some((p) => url.pathname.startsWith(p)) || STATIC_FILES.includes(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate") {
    // Pages are always fetched from the network (never cached); offline -> neutral page.
    event.respondWith(fetch(req).catch(() => caches.match("/offline.html")));
    return;
  }
  if (!isCacheable(url)) return; // default network behaviour, nothing stored

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

if (typeof module !== "undefined") module.exports = { isCacheable };
