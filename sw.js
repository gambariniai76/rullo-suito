/* Rullo Suito offline: prima la rete (così ogni modifica pubblicata arriva subito), la copia salvata se la rete
   manca o non risponde entro 4 secondi. Solo i file di questo sito: le chiamate a Intervals.icu passano dirette. */
const CACHE = 'rullo-suito-v1';
const FILE = ['./', './index.html', './manifest.webmanifest', './icona-192.png', './icona-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const rete = await Promise.race([
        fetch(req, {cache: 'no-cache'}),
        new Promise((_, no) => setTimeout(() => no(new Error('lenta')), 4000)),
      ]);
      if (rete && rete.ok) cache.put(req.mode === 'navigate' ? './' : req, rete.clone());
      return rete;
    } catch (err) {
      const copia = await cache.match(req.mode === 'navigate' ? './' : req, {ignoreSearch: true});
      if (copia) return copia;
      throw err;
    }
  })());
});
