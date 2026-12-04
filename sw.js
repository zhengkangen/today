// 只离线缓存页面本身；加密数据 data.json / lang.json 每次都从网上拿，由页面自己保存上一份备用。
const CACHE = 'today-v9';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || /\/(data|lang)\.json$/.test(url.pathname)) return;
  const key = req.mode === 'navigate' ? './index.html' : req;
  const net = fetch(req).then(async res => {
    if (res.ok && res.type === 'basic') { const c = await caches.open(CACHE); await c.put(key, res.clone()); }
    return res;
  }).catch(() => null);
  e.waitUntil(net);
  e.respondWith(caches.match(key, { ignoreSearch: true, cacheName: CACHE }).then(hit => hit || net.then(res =>
    res || new Response('离线，且还没有缓存过这个页面。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});
