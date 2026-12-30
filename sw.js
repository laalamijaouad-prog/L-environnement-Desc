const CACHE_NAME = "desc-env-v192";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json?v=192",
  "./garde-p1.png?v=192",
  "./garde-p2.png?v=192",
  "./garde-l1.png?v=192",
  "./garde-l2.png?v=192",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // عدم تخزين طلبات الخرائط أو المواقع
  if (
    url.hostname.includes("nominatim") ||
    url.hostname.includes("overpass")
  ) {
    return;
  }

  // Network First لصفحة index.html باش التحديثات تبان مباشرة
  const isHtmlRequest =
    req.mode === "navigate" || url.pathname.endsWith("/index.html");

  if (isHtmlRequest) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match("./index.html"))
        )
    );
    return;
  }

  // Cache First لباقي الملفات والصور المحلية
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
