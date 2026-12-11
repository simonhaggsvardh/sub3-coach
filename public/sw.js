// Offline-stöd. Sidan och planen hämtas från nätet först, cache om nätet saknas.
const C = "sub3-v1";
const SHELL = ["/", "/plan.json", "/manifest.webmanifest", "/icons/apple-touch-icon.png", "/icons/icon-192.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/")) return;
  const sameOrigin = u.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!sameOrigin && !isFont) return;
  if (isFont) {
    // Typsnitt: cache först
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      const cp = res.clone(); caches.open(C).then((c) => c.put(e.request, cp)); return res;
    })));
    return;
  }
  // Egna filer: nätet först, cache som reserv
  const key = u.pathname === "/" || u.pathname === "/index.html" ? "/" : e.request;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(C).then((c) => c.put(key, cp)); }
      return res;
    }).catch(() => caches.match(key, { ignoreSearch: true }))
  );
});
