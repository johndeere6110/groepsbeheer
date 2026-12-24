// Pushmeldingen aan- en uitzetten. De pushdienst van de browser is nagebootst; het versturen doet het (nagebootste) script.
const { URLS, CODE, ok, wordt, nieuweGroep, telefoon, test, inloggen } = require("./hulp.js");
const nepPush = mag => {
  let sub = null; window.sleutelLengte = 0;
  const pushManager = {
    getSubscription: async () => sub,
    subscribe: async o => {
      window.sleutelLengte = o.applicationServerKey.length;
      const endpoint = "https://push.voorbeeld.invalid/telefoon-1";
      return (sub = { endpoint, toJSON: () => ({ endpoint, keys: { p256dh: "verzonnen", auth: "verzonnen" } }), unsubscribe: async () => { sub = null; return true; } });
    },
  };
  Object.defineProperty(Navigator.prototype, "serviceWorker", { configurable: true, get: () => ({ register: async () => ({ pushManager }) }) });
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

  const nee = await context({ [URLS.perceelkaart]: G }, { init: nepPush, data: false, ctx: { serviceWorkers: "allow" } }), p2 = await nee.newPage();
  await p2.goto(APP); await inloggen(p2);
  await wordt(() => p2.isVisible("#instBox"), "tweede telefoon ingelogd");
  await p2.click("#bPush");
  await wordt(async () => /niet toegestaan/.test(await p2.textContent("#pushHint")) && G.blad("beheer").length === 1, "geen toestemming: uitleg, niks aangemeld");
});
