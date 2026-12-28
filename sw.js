/* Livro de Cânticos PIB Morada Nova — service worker
   Cache-first para funcionar offline após a primeira abertura e
   habilitar a instalação (atalho) no Android/Chrome.
   Ao publicar uma versão nova do livro, incremente CACHE abaixo
   (ex.: canticos-pib-v3) para os aparelhos pegarem a atualização. */
var CACHE = "canticos-pib-v3";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(event.request).then(function (response) {
        if (response && response.ok &&
            new URL(event.request.url).origin === self.location.origin) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      }).catch(function () {
        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }
        return cached;
      });
      /* Cache-first: responde do cache na hora (offline) e
         atualiza em segundo plano para a próxima abertura. */
      return cached || network;
    })
  );
});
