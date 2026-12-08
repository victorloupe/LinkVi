// Service worker da "Minha agenda" (equipe.html), usado para instalar como app.
// Só cuida das páginas da agenda da equipe: o resto do site passa direto, sem cache.
const CACHE = 'lv-equipe-v3';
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

// Aviso que chega com o app fechado (enviado pela /api/push).
// Se a agenda já está aberta na tela, ela mesma toca o som e mostra o aviso: só pede para atualizar.
self.addEventListener('push', (e) => {
  let msg = {};
  try { msg = e.data ? e.data.json() : {}; } catch (err) { msg = { body: e.data && e.data.text() }; }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.visibilityState === 'visible' && c.focused && isEquipe(new URL(c.url)));
    if (open) { open.postMessage({ type: 'lv-refresh' }); return; }
    const cancel = /^lv-cancel-/.test(msg.tag || '');
    return self.registration.showNotification(msg.title || 'Minha agenda', {
      body: msg.body || 'Tem novidade na sua agenda.',
      tag: msg.tag || 'lv-booking', renotify: true,
      icon: '/assets/pwa/agenda-192.png', badge: '/assets/pwa/agenda-192.png',
      vibrate: cancel ? [60, 80, 60] : [180, 90, 180, 90, 320],
      data: { url: msg.url || '/equipe.html', kind: cancel ? 'cancel' : 'new' }
    });
  }));
});

// Toque no aviso de novo pedido: volta para a agenda já aberta ou abre uma nova, na aba "Pedidos".
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/equipe.html';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => isEquipe(new URL(c.url)));
    const cancel = e.notification.data && e.notification.data.kind === 'cancel';
    if (win) { win.postMessage({ type: cancel ? 'lv-open-week' : 'lv-open-requests' }); return win.focus(); }
    return self.clients.openWindow(url);
  }));
});
