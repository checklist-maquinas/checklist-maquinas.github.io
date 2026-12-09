// Service worker do Check-list de Máquinas – guarda a tela para abrir sem internet
const CACHE = 'checklist-6ed7e221f7';
const BASE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com') || url.hostname === 'drive.google.com') return;
  if (url.origin === location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req, { ignoreSearch: url.origin === location.origin });
      const net = fetch(url.origin === location.origin ? new Request(req.url, { cache: 'no-cache' }) : req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
      // Página do app: com internet, busca sempre a versão nova (espera até 4 s); sem internet, abre a guardada
      if (hit && (req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname)) && url.origin === location.origin) {
        const r = await Promise.race([net, new Promise(ok => setTimeout(() => ok(null), 4000))]);
        if (r && r.ok) return r;
        e.waitUntil(net); return hit;
      }
      if (hit) { e.waitUntil(net); return hit; }
      const r = await net;
      if (r) return r;
      if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
      return Response.error();
    }));
  }
});
