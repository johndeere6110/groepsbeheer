// De echte service worker in de browser: de app opent ook zonder internet
const { ok, wordt, test } = require("./hulp.js");
test(async ({ context, APP, serverUit }) => {
  const ctx = await context({}, { ctx: { serviceWorkers: "allow" } }), p = await ctx.newPage();
  await p.goto(APP);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await wordt(() => p.evaluate(() => !!navigator.serviceWorker.controller), "service worker is actief");
  serverUit(); // de site is nu echt onbereikbaar
  await p.goto(APP + "?app=Zaaihulp");
  await wordt(async () => await p.isVisible("#inlog") && await p.textContent("h1") === "Groepsbeheer", "zonder internet: de app opent uit de cache, ook met ?app=…");
  ok(await p.evaluate(async () => { await document.fonts.load('600 16px "Barlow"'); return document.fonts.check('600 16px "Barlow"'); }), "zonder internet: ook het lettertype");
});
