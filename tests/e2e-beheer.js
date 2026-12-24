// Eén groep beheren: inloggen, toestaan, blokkeren, weghalen, instellingen, slot en beheercode vergeten
const { URLS, CODE, ok, wordt, nieuweGroep, telefoon, status, test, inloggen, foto } = require("./hulp.js");
test(async ({ context, APP }) => {
  const G = nieuweGroep({ OVERGANG_TOT: String(Date.now() + 5 * 86400000) });
  telefoon(G, "tel-piet", "Piet", "iPhone · iOS 18"); // tijdens de overgang: vanzelf toegestaan
  let verbinding = true;
  const ctx = await context({ [URLS.perceelkaart]: G }, { voor: () => verbinding });
  const p = await ctx.newPage(); await p.goto(APP);
  const tekst = id => p.textContent(id), opslag = () => p.evaluate(() => localStorage.getItem("pkBeheer") || "");

  // Inloggen
  await p.click("#bInlog");
  await wordt(async () => /Vul de beheercode in/.test(await tekst("#inlogHint")), "lege code: vraagt om de beheercode");
  await inloggen(p, "verkeerd-verzonnen");
  await wordt(async () => await p.isVisible("#inlog") && /klopt niet/.test(await tekst("#inlogHint")), "verkeerde code: geweigerd, terug naar inloggen");
  ok(!(await opslag()).includes("verkeerd-verzonnen"), "verkeerde code wordt niet bewaard");
  await inloggen(p);
  await wordt(async () => /Piet/.test(await tekst("#okLijst")) && /iPhone/.test(await tekst("#okLijst")), "goede code: Piet bij toegestaan, met toestel");
  ok(await p.isHidden("#wachtBox") && await p.isHidden("#blokBox"), "lege lijsten (wacht, geblokkeerd) zijn verborgen");

  // Overgang stoppen: twee keer tikken
  ok(await p.isVisible("#overgangBox"), "overgangstijd is te zien");
  await p.click("#bOvergang");
  ok(/Tik nog eens/.test(await tekst("#bOvergang")) && +G.props.OVERGANG_TOT > Date.now(), "één keer tikken stopt de overgang nog niet");
  await p.click("#bOvergang");
  await wordt(async () => await p.isHidden("#overgangBox") && +G.props.OVERGANG_TOT < Date.now(), "twee keer tikken: overgang gestopt");

  // Nieuwe telefoon
  ok(telefoon(G, "tel-marco", "Marco", "Android 14").fout === "wacht", "nieuwe telefoon (Marco) moet wachten");
  telefoon(G, "tel-raar", "<img src=x onerror=window.gehackt=1>", "Android 12");
  await p.click("#bVernieuw");
  await wordt(async () => await tekst("#wachtTel") === "2" && /Marco/.test(await tekst("#wachtLijst")) && /Android 14/.test(await tekst("#wachtLijst")), "vernieuwen: Marco wacht, met toestel");
  ok(await p.title() === "(2) Groepsbeheer", "aantal wachtenden in de titel");
  ok(/<img src=x/.test(await tekst("#wachtLijst")) && await p.locator("#wachtLijst img").count() === 0 && !(await p.evaluate(() => window.gehackt)), "HTML in een naam wordt gewoon als tekst getoond");
  await foto(p, "beheer");

  // Toestaan, blokkeren, weghalen
  await p.click("#wachtLijst li:has-text('Marco') .btn:has-text('Toestaan')");
  await wordt(async () => status(G, "tel-marco") === "toegestaan" && /Marco/.test(await tekst("#okLijst")), "Marco toegestaan (in het script en op het scherm)");
  ok(telefoon(G, "tel-marco", "Marco").ok, "Marco mag nu meedoen");
  await p.click("#okLijst li:has-text('Marco') .btn:has-text('Blokkeren')");
  await wordt(async () => status(G, "tel-marco") === "geblokkeerd" && /Marco/.test(await tekst("#blokLijst")), "Marco geblokkeerd");
  ok(telefoon(G, "tel-marco", "Marco").fout === "geblokkeerd" && telefoon(G, "tel-piet", "Piet").ok, "Marco komt er niet meer in, Piet wel");
  const weg = p.locator("#blokLijst li:has-text('Marco') .btn", { hasText: /Weghalen|Tik nog eens/ });
  await weg.click();
  ok(/Tik nog eens/.test(await weg.textContent()) && status(G, "tel-marco") === "geblokkeerd", "één keer tikken haalt nog niks weg");
  await weg.click();
  await wordt(async () => status(G, "tel-marco") === null && await p.isHidden("#blokBox"), "twee keer tikken: Marco weggehaald");
  ok(telefoon(G, "tel-marco", "Marco").fout === "wacht", "komt hij terug, dan moet hij weer wachten");

  // Instellingen
  await p.click("#bKijken");
  await wordt(async () => G.props.NIEUW === "kijken" && await p.getAttribute("#bKijken", "aria-pressed") === "true", "nieuwe telefoons: alleen kijken");
  ok(telefoon(G, "tel-marco", "Marco").alleenKijken, "Marco mag nu alleen kijken");
  await p.click("#bNiks");
  await wordt(async () => G.props.NIEUW === "wacht" && await p.getAttribute("#bNiks", "aria-pressed") === "true", "nieuwe telefoons: niks");
  await p.click("#bMail");
  await wordt(async () => G.props.MAIL === "nee" && await tekst("#bMail") === "Mail: uit", "mail uit");
  await p.click("#bMail");
  await wordt(async () => G.props.MAIL === "ja" && await tekst("#bMail") === "Mail: aan", "mail weer aan");

  // Geen verbinding
  verbinding = false; await p.click("#bVernieuw");
  await wordt(async () => /geen verbinding/.test(await tekst("#hint")) && /Piet/.test(await tekst("#okLijst")), "geen verbinding: melding, de lijst blijft staan");
  verbinding = true;

  // Opnieuw openen en beheercode vergeten
  await p.reload();
  await wordt(async () => /Piet/.test(await tekst("#okLijst")), "opnieuw openen: nog ingelogd");
  await p.click("#bUit");
  ok((await opslag()).includes(CODE), "één keer tikken vergeet de code nog niet");
  await p.click("#bUit");
  await wordt(async () => await p.isVisible("#inlog") && !(await opslag()).includes(CODE), "twee keer tikken: code weg uit de opslag, inlogscherm terug");

  // Slot na te veel verkeerde codes, en een script zonder beheercode
  while (!G.props.BEHEER_DICHT_TOT) G.post({ beheer: "raden-raden" });
  await inloggen(p);
  await wordt(async () => /is dicht tot \d\d:\d\d/.test(await tekst("#hint")), "beheer op slot: melding met de tijd, ook met de goede code");
  const leeg = await context({ [URLS.perceelkaart]: nieuweGroep({ BEHEERCODE: "" }) }), p2 = await leeg.newPage();
  await p2.goto(APP); await inloggen(p2);
  await wordt(async () => /nog geen BEHEERCODE/.test(await p2.textContent("#inlogHint")), "script zonder BEHEERCODE: duidelijke melding");
});
