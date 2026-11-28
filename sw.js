// Expenses Manager — service worker: fa funzionare l'app anche senza rete.
// Strategia "prima la rete": se c'e' connessione prendo sempre la versione nuova (cosi' gli
// aggiornamenti arrivano subito), altrimenti uso la copia salvata.
// I dati delle spese NON passano di qui: stanno in IndexedDB e gli aggiornamenti non li toccano.
const CACHE = "em-app-v2";
const FILE = ["./", "index.html", "style.css", "app.js", "citta.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", ev => { ev.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", ev => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== "GET" || url.origin !== self.location.origin) return; // tassi di cambio e font: direttamente in rete
  ev.respondWith(
    fetch(ev.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(ev.request, copia)); } return r; })
      .catch(() => caches.match(ev.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});
