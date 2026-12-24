// Pushmeldingen aan- en uitzetten. De pushdienst van de browser is nagebootst; het versturen doet het (nagebootste) script.
const { URLS, CODE, ok, wordt, nieuweGroep, telefoon, test, inloggen } = require("./hulp.js");
const nepPush = mag => {
  window.sleutelLengte = 0; const regs = {};
  const maakPush = bereik => { let sub = null; return {
    getSubscription: async () => sub,
    subscribe: async o => {
      window.sleutelLengte = o.applicationServerKey.length;
      const endpoint = "https://push.voorbeeld.invalid/telefoon-1" + bereik;
      return (sub = { endpoint, toJSON: () => ({ endpoint, keys: { p256dh: "verzonnen", auth: "verzonnen" } }), unsubscribe: async () => { sub = null; return true; } });
    },
  }; };
  const register = async (u, o) => { const b = (o && o.scope || "").replace(/^\./, ""); return regs[b] = regs[b] || { active: {}, pushManager: maakPush(b), unregister: async () => { delete regs[b]; } }; };
  window.bereiken = () => Object.keys(regs);
  Object.defineProperty(Navigator.prototype, "serviceWorker", { configurable: true, get: () => ({ register }) });
  Notification.requestPermission = async () => (mag ? "granted" : "denied");
};
test(async ({ context, APP }) => {
  const G = nieuweGroep(), ctx = await context({ [URLS.perceelkaart]: G }, { init: nepPush, data: true, ctx: { serviceWorkers: "allow" } });
  const p = await ctx.newPage(); await p.goto(APP); await inloggen(p);
  await wordt(async () => await p.isVisible("#instBox") && await p.textContent("#bPush") === "Meldingen aan" && await p.isHidden("#bTest"), "begint met meldingen uit");
  await p.click("#bPush");
  await wordt(async () => await p.textContent("#bPush") === "Meldingen uit" && await p.isVisible("#bTest") && (G.blad("beheer") || []).length === 2, "meldingen aan: telefoon staat in het script");
  ok(await p.evaluate(() => window.sleutelLengte) === 65, "de sleutel van het script wordt goed omgezet (65 bytes)");
  const cfg = await p.evaluate(async () => (await (await caches.open("pk-beheer-push")).match("config")).json());
  ok(cfg.url === URLS.perceelkaart && cfg.beheer === CODE && cfg.laatst > 0, "gegevens voor de service worker klaargezet");
  G.pushes.length = 0; await p.click("#bTest");
  await wordt(() => G.pushes.length === 1 && G.pushes[0].url === "https://push.voorbeeld.invalid/telefoon-1", "testmelding: het script stuurt een push");
  telefoon(G, "tel-marco", "Marco", "Android 14");
  ok(G.pushes.length === 2, "nieuwe telefoon: het script stuurt een push");
  await wordt(() => p.isEnabled("#bVernieuw"), "app is klaar met de testmelding");
  await p.click("#bPush");
  await wordt(async () => await p.textContent("#bPush") === "Meldingen aan" && G.blad("beheer").length === 1, "meldingen uit: telefoon weg uit het script");

  // Elke app apart: Zaaihulp aan, Perceelkaart blijft uit
  const ZCODE = "zaai-verzonnen-1", Z = nieuweGroep({ BEHEERCODE: ZCODE }), stuk = { p: false };
  const c3 = await context({ [URLS.perceelkaart]: G, [URLS.zaaihulp]: Z }, { init: nepPush, data: true, ctx: { serviceWorkers: "allow" }, voor: (b, u) => !(stuk.p && u.startsWith(URLS.perceelkaart)) });
  const q = await c3.newPage(); await q.goto(APP); await inloggen(q);
  const cfgs = () => q.evaluate(async () => (await (await caches.open("pk-beheer-push")).keys()).map(r => new URL(r.url).pathname.split("/").pop()));
  await q.click("#koppel .btn:has-text('Zaaihulp')"); await q.fill("#gCode", ZCODE); await q.click("#bErbijOk");
  await wordt(async () => /bij Zaaihulp/.test(await q.textContent("#pushTxt")), "Zaaihulp heeft een eigen meldingenblok");
  stuk.p = true; await q.click("#bPush");
  await wordt(async () => await q.textContent("#bPush") === "Meldingen uit" && Z.blad("beheer").length === 2 && G.blad("beheer").length === 1, "Zaaihulp aan: alleen bij het Zaaihulp-script aangemeld, ook als de Perceelkaart onbereikbaar is");
  ok((await q.evaluate(() => window.bereiken())).some(b => /^\/meld\/g\w+\/$/.test(b)) && (await cfgs()).join().startsWith("config-g"), "eigen abonnement en eigen gegevens voor de service worker");
  G.pushes.length = Z.pushes.length = 0; telefoon(Z, "tel-bert", "Bert", "Android 13");
  ok(Z.pushes.length === 1 && G.pushes.length === 0, "nieuwe telefoon bij de Zaaihulp: het Zaaihulp-script stuurt zelf de push");
  stuk.p = false; await q.click("#groepen .btn:has-text('Perceelkaart')");
  await wordt(async () => await q.textContent("#bPush") === "Meldingen aan" && /bij Perceelkaart/.test(await q.textContent("#pushTxt")), "Perceelkaart staat nog uit");
  await q.click("#groepen .btn:has-text('Zaaihulp')"); await wordt(async () => await q.textContent("#bPush") === "Meldingen uit", "Zaaihulp staat nog aan");
  await wordt(() => q.isEnabled("#bVernieuw"), "klaar met ophalen");
  await q.click("#bGroepWeg"); await q.click("#bGroepWeg");
  await wordt(async () => Z.blad("beheer").length === 1 && !(await cfgs()).length && !(await q.evaluate(() => window.bereiken())).some(b => b), "Zaaihulp uit de beheerapp: ook afgemeld en opgeruimd");

  const nee = await context({ [URLS.perceelkaart]: G }, { init: nepPush, data: false, ctx: { serviceWorkers: "allow" } }), p2 = await nee.newPage();
  await p2.goto(APP); await inloggen(p2);
  await wordt(() => p2.isVisible("#instBox"), "tweede telefoon ingelogd");
  await p2.click("#bPush");
  await wordt(async () => /niet toegestaan/.test(await p2.textContent("#pushHint")) && G.blad("beheer").length === 1, "geen toestemming: uitleg, niks aangemeld");
});
