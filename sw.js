/* Service Worker — التطبيق يفتح أوفلاين، والأصناف بتتحدث لايف */
const CACHE = 'bqala-2026-12-20b';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './config.js',
  './icons.js',
  './store.js',
  './views.js',
  './admin.js',
  './app.js',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './welcome.mp3',
  './manifest.webmanifest'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);

  /* بيانات الأصناف من قاعدة البيانات: من الشبكة الأول، ولو مفيش نت نرجّع آخر نسخة محفوظة */
  if(url.hostname.endsWith('supabase.co')){
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{});
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  if(url.origin !== location.origin) return;

  /* ملفات التطبيق: من الكاش فوراً وبعدين بتتحدث في الخلفية */
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{});
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
