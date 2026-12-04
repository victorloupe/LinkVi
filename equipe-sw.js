// Service worker da "Minha agenda" (equipe.html), usado para instalar como app.
// Só cuida das páginas da agenda da equipe: o resto do site passa direto, sem cache.
const CACHE = 'lv-equipe-v2';
const SHELL = '/equipe.html';
const isEquipe = (url) => url.origin === self.location.origin &&
  (/^\/equipe(\.html)?$/.test(url.pathname) || /^\/[^/.]+\/equipe\/?$/.test(url.pathname));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('lv-equipe-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Rede primeiro (a agenda precisa estar sempre atual); sem internet, abre a última cópia da página.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.mode !== 'navigate' || !isEquipe(new URL(req.url))) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(SHELL, copy)); }
    return res;
  }).catch(() => caches.match(SHELL)));
});

// Toque no aviso de novo pedido: volta para a agenda já aberta ou abre uma nova, na aba "Pedidos".
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/equipe.html';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => isEquipe(new URL(c.url)));
    if (win) { win.postMessage({ type: 'lv-open-requests' }); return win.focus(); }
    return self.clients.openWindow(url);
  }));
});
