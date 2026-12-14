/* Service worker — Tàn Lửa Long Vực
 * - Điều hướng (index.html): mạng trước, rơi về bộ nhớ đệm khi offline.
 * - /build/* (tên file có hash): bộ nhớ đệm trước.
 * - /assets/* (GLB, manifest): stale-while-revalidate.
 * - Nhận message {type:'precache', urls:[...]} để tải sẵn toàn bộ tài nguyên cho chơi offline.
 * Không lưu dữ liệu người chơi ở đây — save nằm trong IndexedDB.
 */
const SHELL = 'tllv-shell-v1';
const RUNTIME = 'tllv-runtime-v1';
const SHELL_FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req) {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(SHELL)).put('./index.html', res.clone());
    return res;
  } catch {
    return (await caches.match('./index.html')) || Response.error();
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(RUNTIME)).put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req)); return; }
  if (url.pathname.includes('/build/') || url.pathname.includes('/icons/')) { e.respondWith(cacheFirst(req)); return; }
  if (url.pathname.includes('/assets/')) { e.respondWith(staleWhileRevalidate(req)); return; }
});

self.addEventListener('message', (e) => {
  const data = e.data || {};
  if (data.type !== 'precache' || !Array.isArray(data.urls)) return;
  const port = e.ports && e.ports[0];
  e.waitUntil((async () => {
    const cache = await caches.open(RUNTIME);
    let done = 0, failed = 0;
    for (const u of data.urls) {
      try {
        if (!(await cache.match(u))) {
          const res = await fetch(u);
          if (!res.ok) throw new Error(String(res.status));
          await cache.put(u, res);
        }
        done++;
      } catch { failed++; }
      if (port && (done + failed) % 5 === 0) port.postMessage({ type: 'progress', done, failed, total: data.urls.length });
    }
    if (port) port.postMessage({ type: 'done', done, failed, total: data.urls.length });
  })());
});
