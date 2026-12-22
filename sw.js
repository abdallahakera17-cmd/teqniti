// تقنيتي — service worker خفيف
// يخزّن الصفحة والأيقونات والمانيفست فقط، ولا يخزّن ملفات الفيديو أو الأنشطة الكبيرة.
// استراتيجية network-first للصفحة حتى لا تُحبس نسخة قديمة.
const CACHE = 'taqniyti-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  const isCore = CORE.some((p) => url.pathname.endsWith(p.replace('./', '/')));

  if (isPage) {
    // network-first: النسخة الجديدة دائمًا عند توفر الشبكة، والمخزّنة عند الانقطاع فقط
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  if (isCore) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
  // باقي الملفات (فيديو، أنشطة، صور الكتاب) تمر مباشرة من الشبكة دون تخزين
});
