/*! coi-serviceworker v0.1.7 - Guido Zuidhof, licensed under MIT */
/*
  Esse Service Worker intercepta requisições e adiciona os headers:
  - Cross-Origin-Embedder-Policy: credentialless
  - Cross-Origin-Opener-Policy: same-origin

  Isso habilita crossOriginIsolated = true, necessário para SharedArrayBuffer,
  que o WebContainer precisa para funcionar.
*/

if (typeof window === 'undefined') {
  // ─── SERVICE WORKER CONTEXT ───
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

  self.addEventListener("fetch", function (e) {
    if (e.request.cache === "only-if-cached" && e.request.mode !== "same-origin") {
      return;
    }

    e.respondWith(
      fetch(e.request)
        .then(function (res) {
          if (res.status === 0) {
            return res;
          }

          const newHeaders = new Headers(res.headers);
          newHeaders.set("Cross-Origin-Embedder-Policy", "credentialless");
          newHeaders.set("Cross-Origin-Opener-Policy", "same-origin");

          return new Response(res.body, {
            status: res.status,
            statusText: res.statusText,
            headers: newHeaders,
          });
        })
        .catch(function (e) {
          console.error(e);
        })
    );
  });

} else {
  // ─── WINDOW CONTEXT ───
  (async function () {
    // Já está isolado, não precisa fazer nada
    if (window.crossOriginIsolated) return;

    if (!("serviceWorker" in navigator)) {
      console.warn("Service Worker não suportado neste navegador");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register(
        new URL(document.currentScript.src).pathname
      );

      if (registration.active && !navigator.serviceWorker.controller) {
        // SW está ativo mas não controla a página ainda - reload
        console.log("[COI] Service Worker ativo, recarregando...");
        window.location.reload();
      } else if (!registration.active) {
        // Espera o SW ativar
        const sw = registration.installing || registration.waiting;
        if (sw) {
          sw.addEventListener("statechange", function (e) {
            if (e.target.state === "activated") {
              console.log("[COI] Service Worker ativado, recarregando...");
              window.location.reload();
            }
          });
        }
      }
    } catch (e) {
      console.error("[COI] Falha ao registrar Service Worker:", e);
    }
  })();
}
