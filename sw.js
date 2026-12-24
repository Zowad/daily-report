// Daily Report offline support. Online: fetch the newest files. Offline or slow: use the saved copy.
const CACHE = "daily-report-v1";
const FILES = ["./", "index.html", "jspdf.umd.min.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("daily-report-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const cache = caches.open(CACHE);
  const net = fetch(e.request.url, { cache: "no-cache" }).then(async r => {
    if (r.ok) await (await cache).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const saved = await (await cache).match(e.request, { ignoreSearch: true });
    if (!saved) return net;
    const slow = new Promise(res => setTimeout(() => res(saved), 3000));
    return Promise.race([net.then(r => r.ok ? r : saved), slow]).catch(() => saved);
  })());
});
