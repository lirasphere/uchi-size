/* ネットがあれば最新版、なければ保存済みを表示する */
const CACHE = 'uchi-size-v2';
const LIB = 'uchi-lib-v1'; /* 写真を読み取る部品。一度入れたら使い回す */
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('uchi-size-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.open(LIB).then(async c => {
      const hit = await c.match(req.url); if (hit) return hit;
      const res = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
      if (res.ok) await c.put(req.url, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  const net = fetch(req, { cache: 'no-cache' }).then(async res => {
    if (res.ok) { const c = await caches.open(CACHE); await c.put(req, res.clone()); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.match(req, { ignoreSearch: true });
  e.respondWith(
    Promise.race([net, new Promise((_, ng) => setTimeout(ng, 2500))])
      .catch(async () => (await saved()) || net)
  );
});
