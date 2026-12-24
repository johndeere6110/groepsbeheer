// Groepsbeheer service worker: nodig om als app te installeren en voor de pushmeldingen.
// Verkeer naar de groepsscripts (script.google.com) gaat er niet doorheen.
const CACHE = "groepsbeheer-v2";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./fonts/barlow-latin-400-normal.woff2", "./fonts/barlow-latin-600-normal.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  // Alleen eigen oude caches opruimen: de andere apps staan op hetzelfde domein
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("groepsbeheer-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Eigen bestanden: eerst netwerk (altijd de nieuwste versie), anders uit de cache
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (!new URL(e.request.url).pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache", redirect: e.request.mode === "navigate" ? "manual" : "follow" })
      .then(res => { const copy = res.clone(); if (res.ok) caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(m => m || caches.match("./index.html")))
  );
});
// Pushmeldingen: de push zelf is leeg. Haal de tekst op bij het groepsscript (adres en beheercode staan in de cache
// "pk-beheer-push", gezet door de pagina) en laat hem zien. Elke groep heeft een eigen abonnement: de Perceelkaart op het
// gewone bereik (sleutel "config"), de andere op ./meld/<id>/ (sleutel "config-<id>").
const BASIS = new URL("./", location.href).href;
const GROEP = (/\/meld\/([^\/]+)\/$/.exec(self.registration.scope) || [])[1] || "";
const SLEUTEL = GROEP ? "config-" + GROEP : "config";
self.addEventListener("push", e => e.waitUntil(toonBeheer()));
async function toonBeheer() {
  let getoond = 0, naam = "";
  const naar = app => "./" + (GROEP ? "?groep=" + encodeURIComponent(GROEP) : app ? "?app=" + encodeURIComponent(app) : "");
  try {
    const c = await caches.open("pk-beheer-push"), r = await c.match(SLEUTEL), cfg = r && await r.json();
    naam = GROEP && cfg && cfg.naam || "";
    if (cfg && cfg.url && cfg.beheer) {
      const res = await fetch(cfg.url + "?beheer=" + encodeURIComponent(cfg.beheer) + "&berichten=" + (cfg.laatst || 0), { cache: "no-store" });
      const j = await res.json();
      for (const b of (j && j.berichten || []).slice(-4)) {
        await self.registration.showNotification(b.titel || "Groepsbeheer", { body: b.tekst || "", tag: b.id, icon: "icon-192.png", badge: "icon-192.png", data: { url: naar(b.app) } });
        getoond++; cfg.laatst = Math.max(cfg.laatst || 0, b.t || 0);
      }
      if (getoond) await c.put(SLEUTEL, new Response(JSON.stringify(cfg), { headers: { "Content-Type": "application/json" } }));
    }
  } catch (err) {}
  if (!getoond) await self.registration.showNotification("Groepsbeheer", { body: "Er is iets nieuws in " + (naam ? "de groep van " + naam : "een groep") + ". Tik om te kijken.", tag: "groepsbeheer" + (GROEP && "-" + GROEP), icon: "icon-192.png", badge: "icon-192.png", data: { url: naar() } });
}
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const doel = new URL((e.notification.data && e.notification.data.url) || "./", BASIS).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(lijst => {
    const w = lijst.find(c => c.url.split("?")[0] === doel.split("?")[0]);
    return w ? w.navigate(doel).then(x => (x || w).focus()).catch(() => w.focus()) : self.clients.openWindow(doel);
  }));
});
