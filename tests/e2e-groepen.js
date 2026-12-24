// Meer groepen: een andere app toevoegen, wisselen, tellers, openen vanuit een melding, weghalen, oude opslag
const { URLS, CODE, ok, wordt, nieuweGroep, telefoon, status, test, inloggen, foto } = require("./hulp.js");
test(async ({ context, APP }) => {
  const ZCODE = "zaai-verzonnen-1", G = nieuweGroep(), Z = nieuweGroep({ BEHEERCODE: ZCODE });
  telefoon(G, "tel-piet", "Piet", "Android 14"); telefoon(Z, "tel-bert", "Bert", "Android 13");
  const scripts = { [URLS.perceelkaart]: G, [URLS.zaaihulp]: Z };
  const ctx = await context(scripts), p = await ctx.newPage(); await p.goto(APP); await inloggen(p);
  const tabs = () => p.$$eval("#groepen .btn", b => b.map(x => x.textContent)), tab = n => p.locator("#groepen .btn", { hasText: n });
  await wordt(async () => (await tabs()).join("|") === "Perceelkaart1|+ Groep", "begint met alleen de Perceelkaart, met teller");

  // Toevoegen
  await p.click("#bErbij");
  ok(await p.inputValue("#gUrl") === URLS.zaaihulp, "+ Groep: adres van de Zaaihulp staat al ingevuld");
  await p.selectOption("#gNaam", "Meetmaat");
  ok(await p.inputValue("#gUrl") === URLS.meetmaat, "andere app kiezen: adres verandert mee");
  await p.selectOption("#gNaam", "Zaaihulp");
  await p.fill("#gCode", ZCODE); await p.fill("#gUrl", "https://voorbeeld.invalid/exec"); await p.click("#bErbijOk");
  await wordt(async () => /eindigt op \/exec/.test(await p.textContent("#erbijHint")), "geen adres van een Google-script: geweigerd");
  await p.fill("#gUrl", URLS.perceelkaart); await p.click("#bErbijOk");
  await wordt(async () => /staat er al/.test(await p.textContent("#erbijHint")), "de Perceelkaart kan er niet nog een keer bij");
  await p.fill("#gUrl", URLS.zaaihulp); await p.fill("#gCode", "fout-verzonnen"); await p.click("#bErbijOk");
  await wordt(async () => /klopt niet/.test(await p.textContent("#erbijHint")) && (await tabs()).length === 2, "verkeerde beheercode: niet toegevoegd");
  await p.fill("#gCode", ZCODE); await p.click("#bErbijOk");
  await wordt(async () => (await tabs())[1] === "Zaaihulp1" && /Bert/.test(await p.textContent("#wachtLijst")), "Zaaihulp erbij: eigen tabblad met teller, Bert wacht");
  await wordt(async () => await p.isVisible("#pushBox") && /bij Zaaihulp/.test(await p.textContent("#pushTxt")) && !/Piet/.test(await p.textContent("#wachtLijst")), "Zaaihulp: eigen meldingenblok en niemand van de Perceelkaart");
  ok(await p.title() === "(2) Groepsbeheer", "titel telt de wachtenden van alle groepen op");
  await foto(p, "groepen");

  // Een actie gaat alleen naar de gekozen groep
  await p.click("#wachtLijst .btn:has-text('Toestaan')");
  await wordt(async () => status(Z, "tel-bert") === "toegestaan" && (await tabs())[1] === "Zaaihulp", "Bert toegestaan bij de Zaaihulp, teller weg");
  ok(status(G, "tel-bert") === null && status(G, "tel-piet") === "wacht", "de Perceelkaart is niet aangeraakt");
  await tab("Perceelkaart").click();
  await wordt(async () => /Piet/.test(await p.textContent("#wachtLijst")) && await p.isVisible("#pushBox"), "terug naar Perceelkaart: eigen lijst en meldingenblok");

  // Vanuit een melding
  await p.goto(APP + "?app=zaaihulp");
  await wordt(async () => await tab("Zaaihulp").getAttribute("aria-pressed") === "true" && /Bert/.test(await p.textContent("#okLijst")), "?app=… uit een melding opent die groep");

  // Beheercode van de Perceelkaart veranderd: de Zaaihulp blijft gewoon bereikbaar, en de nieuwe code vul je in via + Groep
  G.props.BEHEERCODE = "nieuw-verzonnen-1"; await p.goto(APP + "?app=perceelkaart");
  await wordt(async () => /klopt niet/.test(await p.textContent("#hint")) && await p.isHidden("#inlog"), "Perceelkaart-code verouderd: melding, geen inlogscherm");
  await tab("Zaaihulp").click();
  await wordt(async () => /Bert/.test(await p.textContent("#okLijst")), "de Zaaihulp werkt dan nog");
  await p.reload(); await p.reload(); await wordt(async () => /Bert/.test(await p.textContent("#okLijst")), "ook na opnieuw openen");
  ok(JSON.parse(G.props.BEHEER_FOUT).n === 1, "de verouderde code wordt niet steeds opnieuw geprobeerd");
  await tab("Perceelkaart").click(); await p.click("#bErbij"); await p.fill("#gCode", "nieuw-verzonnen-1"); await p.click("#bErbijOk");
  await wordt(async () => /Piet/.test(await p.textContent("#wachtLijst")) && (await tabs()).length === 3, "nieuwe code ingevuld: Perceelkaart werkt weer, geen dubbel tabblad");
  G.props.BEHEERCODE = CODE; await p.click("#bErbij"); await p.selectOption("#gNaam", "Perceelkaart"); await tab("Zaaihulp").click();
  await wordt(async () => await tab("Zaaihulp").getAttribute("aria-pressed") === "true" && await p.isVisible("#bGroepWeg"), "terug op de Zaaihulp");

  // Nog niet gekoppelde apps: eigen knop, link klaar
  ok((await p.$$eval("#koppel .btn", b => b.map(x => x.textContent))).join("|") === "Werkplaatsbord koppelen|Meetmaat koppelen", "nog niet gekoppelde apps hebben elk een koppelknop");
  await p.click("#koppel .btn:has-text('Meetmaat')");
  ok(await p.inputValue("#gUrl") === URLS.meetmaat && await p.inputValue("#gCode") === "", "Meetmaat koppelen: link staat klaar, code nog leeg");
  await p.click("#bErbijTerug");

  // Weghalen
  await p.click("#bGroepWeg");
  ok((await tabs()).length === 3, "één keer tikken haalt de groep nog niet weg");
  await p.click("#bGroepWeg");
  await wordt(async () => (await tabs()).length === 2 && await p.isHidden("#bGroepWeg") && !(await p.evaluate(() => localStorage.getItem("pkBeheer"))).includes(ZCODE), "twee keer tikken: Zaaihulp en zijn code weg, Perceelkaart blijft");
  ok(status(Z, "tel-bert") === "toegestaan", "in de Zaaihulp-groep zelf verandert niks");

  // Oude opslag
  const oud = await context(scripts, { init: c => { if (location.protocol === "http:") localStorage.setItem("pkBeheer", JSON.stringify({ code: c })); }, data: CODE }), p2 = await oud.newPage();
  await p2.goto(APP);
  await wordt(async () => await p2.isVisible("#beheer") && /Piet/.test(await p2.textContent("#wachtLijst")), "oude opslag (alleen een code): meteen ingelogd bij de Perceelkaart");
});
