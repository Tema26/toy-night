const VERSION = '4a0641a5b743';
const FILES = [
 "./assets/index-BHziS04m.js",
 "./assets/index-D2XdtneS.css",
 "./assets/nunito-cyrillic-700-normal-DP36NgGt.woff2",
 "./assets/nunito-cyrillic-900-normal-CWPcV0_V.woff2",
 "./assets/nunito-latin-700-normal-Dort48En.woff2",
 "./assets/nunito-latin-900-normal-BVB1fGs6.woff2",
 "./assets/scene-BaeUIJrw.svg",
 "./icon.svg",
 "./index.html",
 "./manifest.webmanifest"
];
// Шаблон service worker: VERSION и FILES подставляет vite.config.ts при сборке.
const PREFIX = 'toy-night-';
const CACHE = PREFIX + VERSION;
// ignoreVary: иначе ответ с «Vary: Origin» не подходит к скриптам с crossorigin, и без сети экран пустой
const FIND = { cacheName: CACHE, ignoreVary: true };

self.addEventListener('install', (e) => {
  // cache: 'reload' — мимо HTTP-кеша, чтобы не сохранить старые файлы под новой версией
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // на github.io кеш общий для всех сайтов аккаунта: трогаем только свой
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/** Страница: сначала сеть, чтобы обновления приходили сразу; без сети или на медленной — из кеша. */
async function page(request) {
  const saved = await caches.match('./index.html', FIND);
  const online = fetch(request).then((r) => (r.ok ? r : saved || r));
  if (!saved) return online;
  const slow = new Promise((done) => setTimeout(done, 3000, saved));
  return Promise.race([online.catch(() => saved), slow]);
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith(request.mode === 'navigate'
    ? page(request)
    : caches.match(request, FIND).then((r) => r || fetch(request)));
});
