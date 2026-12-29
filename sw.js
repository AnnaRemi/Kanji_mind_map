/* ===========================================================
   Service worker: приложение работает офлайн.

   • Свои файлы (страница, скрипты, стили, словарь, иконки) кладутся в кэш при установке.
   • Дальше стратегия «сначала кэш, обновление в фоне»: страница открывается мгновенно,
     а свежая версия подтягивается и применяется при следующем запуске
     (приложение само сообщит «Доступна новая версия»).
   • Шрифты и анимация написания (CDN) кэшируются по мере использования.
   • Firebase и любые запросы не-GET в кэш не попадают.
   Чтобы принудительно сбросить кэш у всех — измени VERSION.
   =========================================================== */
const VERSION = "v10";
const CORE = `kanji-core-${VERSION}`;
const RUNTIME = `kanji-runtime-${VERSION}`;

const PRECACHE = [
  "./", "index.html", "style.css", "manifest.webmanifest",
  "data.js", "firebase-config.js", "storage.js", "ai-config.js", "ai.js", "kanji-en.js",
  "dict.js", "dict-data.js", "conjugation.js", "parts.js", "app.js", "pwa.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon.svg", "icons/apple-touch-icon.png", "favicon.ico",
];
// необязательно: библиотека написания черт (если CDN недоступен при установке — не страшно)
const PRECACHE_OPTIONAL = ["https://cdn.jsdelivr.net/npm/hanzi-writer@3.5/dist/hanzi-writer.min.js"];
const RUNTIME_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE);
    await cache.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" })));
    const rt = await caches.open(RUNTIME);
    await Promise.all(PRECACHE_OPTIONAL.map((u) => rt.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set([CORE, RUNTIME]);
    for (const k of await caches.keys()) if (!keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function notifyIfChanged(oldRes, newRes) {
  if (!oldRes) return;
  const tag = (r) => r.headers.get("etag") || r.headers.get("last-modified") || r.headers.get("content-length");
  const a = tag(oldRes), b = tag(newRes);
  if (a && b && a !== b) {
    for (const c of await self.clients.matchAll()) c.postMessage({ type: "update-available" });
  }
}

async function staleWhileRevalidate(request, cacheName, { notify = false } = {}) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: request.mode === "navigate" });
  const refresh = fetch(request).then(async (res) => {
    if (res && (res.ok || res.type === "opaque")) {
      if (notify) await notifyIfChanged(cached, res.clone());
      cache.put(request, res.clone());
    }
    return res;
  });
  if (cached) { refresh.catch(() => {}); return cached; }
  try { return await refresh; }
  catch (e) {
    if (request.mode === "navigate") { const shell = await cache.match("index.html"); if (shell) return shell; }
    throw e;
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(req, CORE, { notify: true }));
  } else if (RUNTIME_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req, RUNTIME));
  }
});
