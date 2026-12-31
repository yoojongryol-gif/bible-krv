// 업무창 서비스워커: 앱 파일은 새것 먼저(인터넷이 없으면 저장본), 로그인 부품(../day/fb/, 폴더 이름이 버전)은 저장본 먼저
const CACHE = 'workapp-v1';
const SHELL = ['./', 'index.html', 'style.css', 'text.js', 'store.js', 'sync.js', 'model.js', 'form.js', 'read.js', 'app.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('workapp-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = () => fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(u.origin + u.pathname, copy))); }
    return r;
  });
  const saved = () => caches.open(CACHE).then(c => c.match(u.origin + u.pathname));
  if (e.request.cache === 'reload') return e.respondWith(net()); // 설정의 새로고침: 저장본으로 대신하지 않는다
  e.respondWith(/\/day\/fb\//.test(u.pathname) ? saved().then(r => r || net())
    : net().catch(() => saved().then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
