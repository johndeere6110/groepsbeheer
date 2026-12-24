// sw.js los in Node, met nagebootste browserdelen: oude caches opruimen, tekst van een pushmelding ophalen, tikken op een melding
const fs = require("fs"), path = require("path"), vm = require("vm");
const { ROOT, URLS, CODE, ok, nieuweGroep, telefoon, klaar } = require("./hulp.js");
const SCOPE = "https://app.voorbeeld.invalid/groepsbeheer/";
function start({ G, config, sleutel = "config", bereik = SCOPE, url = URLS.perceelkaart, cacheNamen = [], vensters = [] } = {}) {
  const luister = {}, meldingen = [], geopend = [], namen = new Set(cacheNamen); let cfg = config;
  const cache = { match: async k => (k === sleutel && cfg ? new Response(JSON.stringify(cfg)) : undefined), put: async (k, r) => { if (k === sleutel) cfg = await r.json(); }, addAll: async () => {} };
  const self = {
    addEventListener: (n, f) => { luister[n] = f; }, skipWaiting() {},
    registration: { scope: bereik, showNotification: async (titel, o) => { meldingen.push(Object.assign({ titel }, o)); } },
    clients: { claim() {}, matchAll: async () => vensters, openWindow: async u => { geopend.push(u); } },
  };
  const ctx = { self, URL, Response, encodeURIComponent, location: new URL(SCOPE + "sw.js"),
    caches: { open: async () => cache, keys: async () => [...namen], delete: async k => namen.delete(k), match: async () => undefined },
    fetch: async u => { if (!G) throw new Error("geen verbinding"); const x = new URL(u); if (x.origin + x.pathname !== url) throw new Error("verkeerd adres"); return new Response(JSON.stringify(G.get(Object.fromEntries(x.searchParams)))); } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), ctx);
  const stuur = async (n, e = {}) => { let klaar; luister[n](Object.assign({ waitUntil: x => { klaar = x; } }, e)); await klaar; };
  return { stuur, meldingen, geopend, namen, cfg: () => cfg };
}
(async () => {
  const eigen = /const CACHE = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"))[1];
  let s = start({ cacheNamen: [eigen, "groepsbeheer-v0", "perceelkaart-v99", "pk-beheer-push"] });
  await s.stuur("activate");
  ok([...s.namen].sort().join() === [eigen, "perceelkaart-v99", "pk-beheer-push"].sort().join(), "bijwerken ruimt alleen eigen oude caches op, die van andere apps blijven");

  const G = nieuweGroep(), config = { url: URLS.perceelkaart, beheer: CODE, laatst: 0 };
  telefoon(G, "tel-marco", "Marco", "Android 14");
  G.post({ beheer: CODE, actie: "melding", app: "Zaaihulp", titel: "nieuwe telefoon", tekst: "Bert (Android 13): wacht op jouw goedkeuring." });
  s = start({ G, config }); await s.stuur("push");
  ok(s.meldingen.length === 2 && /Marco \(Android 14\): wacht/.test(s.meldingen[0].body), "push: tekst opgehaald, melding over Marco");
  ok(s.meldingen[1].titel === "Zaaihulp: nieuwe telefoon" && s.meldingen[1].data.url === "./?app=Zaaihulp", "melding van de Zaaihulp opent straks de Zaaihulp");
  await s.stuur("push");
  ok(s.meldingen.length === 3 && s.meldingen[2].tag === "groepsbeheer", "nog een push zonder nieuws: algemene melding, geen herhaling");
  s = start({ config }); await s.stuur("push");
  ok(s.meldingen.length === 1 && /iets nieuws/.test(s.meldingen[0].body), "push zonder verbinding: toch een algemene melding");

  const Z = nieuweGroep(); telefoon(Z, "tel-bert", "Bert", "Android 13");
  const zaai = { bereik: SCOPE + "meld/g1/", sleutel: "config-g1", url: URLS.zaaihulp, config: { url: URLS.zaaihulp, beheer: CODE, naam: "Zaaihulp", laatst: 0 } };
  s = start(Object.assign({ G: Z }, zaai)); await s.stuur("push");
  ok(s.meldingen.length === 1 && /Bert/.test(s.meldingen[0].body) && s.meldingen[0].data.url === "./?groep=g1", "eigen melding van een andere app: tekst bij zijn eigen script, opent zijn eigen tabblad");
  await s.stuur("notificationclick", { notification: { close() {}, data: s.meldingen[0].data } });
  ok(s.geopend.join() === SCOPE + "?groep=g1", "tikken opent de app zelf, niet het bereik van de service worker");
  s = start(zaai); await s.stuur("push");
  ok(/de groep van Zaaihulp/.test(s.meldingen[0].body), "zonder verbinding: de algemene melding noemt de app");

  const melding = { notification: { close() {}, data: { url: "./?app=Zaaihulp" } } };
  s = start(); await s.stuur("notificationclick", melding);
  ok(s.geopend.join() === SCOPE + "?app=Zaaihulp", "tikken op de melding opent de app bij de goede groep");
  let naar = null, voor = 0; const w = { url: SCOPE, navigate: async u => { naar = u; return w; }, focus: async () => { voor++; } };
  s = start({ vensters: [w] }); await s.stuur("notificationclick", melding);
  ok(naar === SCOPE + "?app=Zaaihulp" && voor === 1 && !s.geopend.length, "staat de app al open, dan wordt dat venster gebruikt");
  klaar();
})().catch(e => { ok(false, e.stack); klaar(); });
