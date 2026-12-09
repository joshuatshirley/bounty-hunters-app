// Keeps the app shell (this page and its icons) on the phone so it opens instantly.
// The board page is kept by index.html in its own cache ("bh-page"), which this worker leaves alone.
const CACHE = "bh-shell-7";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("bh-shell-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first so shell updates land; the cache covers a dead signal. A network that hangs (Wi-Fi up, no internet)
// gets 4 seconds, then the kept copy answers, so the station TV opens after a power cut with no connection.
const kept = req => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  const late = new Promise(res => setTimeout(res, 4000)).then(() => kept(e.request).then(r => r || net));
  e.respondWith(Promise.race([net.catch(() => kept(e.request)), late]));
});
