// 只离线缓存页面本身；加密数据 data/lang/disc/study/life.json 每次都从网上拿，由页面自己保存上一份备用。
const CACHE = 'today-v54';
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
  if (req.method !== 'GET' || url.origin !== self.location.origin || /\/(data|lang|disc|study|life)\.json$/.test(url.pathname)) return;
  const key = req.mode === 'navigate' ? './index.html' : req;
  const net = fetch(req).then(async res => {
    if (res.ok && res.type === 'basic') { const c = await caches.open(CACHE); await c.put(key, res.clone()); }
    return res;
  }).catch(() => null);
  e.waitUntil(net);
  e.respondWith(caches.match(key, { ignoreSearch: true, cacheName: CACHE }).then(hit => hit || net.then(res =>
    res || new Response('离线，且还没有缓存过这个页面。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});

// 提醒通知（GitHub 定时任务发来；内容只有"今天有 N 个提醒"，具体的要解锁后看）
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '今日清单', {
    body: d.body || '有新提醒，点开看', tag: d.tag || 'today', icon: 'icon-192.png', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});
