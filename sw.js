const CACHE = "metro-trip-static-v11";
const PRECACHE = [
  "./", "./index.html", "./app.js", "./styles.css", "./icon.svg", "./locale.js",
  "./map.js", "./metro.js", "./discover.js", "./places.js", "./amap-import.js", "./saved.js", "./basemap.js", "./vendor/leaflet.css", "./vendor/leaflet.js",
  "./data/nanjing.json", "./data/shanghai.json", "./data/hangzhou.json",
  "./data/nanjing-places.json", "./data/shanghai-places.json", "./data/hangzhou-places.json",
  "./fonts/IBMPlexSansThai-Regular.ttf", "./fonts/IBMPlexSansThai-Bold.ttf",
];
const ASSET_PATHS = new Set(PRECACHE.map(path => new URL(path, self.location).pathname));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(names => Promise.all([
    self.clients.claim(),
    ...names.filter(name => name.startsWith("metro-trip-static-") && name !== CACHE).map(name => caches.delete(name)),
  ])));
});

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !ASSET_PATHS.has(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () => (
    await caches.match(url.pathname) ?? Response.error()
  )));
});
