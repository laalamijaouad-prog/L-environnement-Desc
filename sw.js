const CACHE_NAME = "desc-cam-v192";
const CORE_ASSETS = [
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
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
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

  // لا نتدخل في طلبات الخرائط أو الـ GPS أو واجهات برمجة خارجية
  if (
    url.origin !== self.location.origin &&
    !url.hostname.includes("jsdelivr.net")
  ) {
    return;
  }

  // لصفحة التطبيق الرئيسية: شبكة أولاً ثم كاش (باش التحديثات تبان بسرعة)
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // للباقي: كاش أولاً ثم شبكة مع تخزين نسخة محلية
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type !== "opaque") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
    })
  );
});
