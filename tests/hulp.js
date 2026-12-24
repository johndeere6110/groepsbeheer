// Gedeeld door alle browsertests: de app op een eigen http-adres, nagebootste groepsscripts en een dichte deur naar buiten.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { maak } = require("./groep-harness.js");
const ROOT = path.join(__dirname, ".."), UIT = path.join(__dirname, "uit");
const SOORT = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };

let fouten = 0;
const ok = (c, m) => { console.log((c ? "OK   " : "FOUT ") + m); if (!c) fouten++; };
// Wacht tot iets waar is (geen vaste pauzes: sneller, en niet wankel op een trage computer)
async function wordt(fn, m, ms = 8000) {
  const eind = Date.now() + ms; let laatste;
  do {
    try { if (await fn()) return ok(true, m); laatste = null; } catch (e) { laatste = e; }
    await new Promise(r => setTimeout(r, 50));
  } while (Date.now() < eind);
  ok(false, m + (laatste ? " (" + laatste.message.split("\n")[0] + ")" : ""));
}

// De adressen staan in de app zelf; die lezen we daar, zodat de test meeverandert
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const adres = re => { const m = re.exec(html); if (!m) throw new Error("adres niet gevonden in index.html: " + re); return m[1]; };
const URLS = { perceelkaart: adres(/const HUB = \{[^}]*url: "([^"]+)"/), zaaihulp: adres(/Zaaihulp: "([^"]+)"/), werkplaatsbord: adres(/Werkplaatsbord: "([^"]+)"/), meetmaat: adres(/Meetmaat: "([^"]+)"/) };
const CODE = "beheer-verzonnen-1", GROEPSCODE = "groep-verzonnen"; // verzonnen, nergens echt in gebruik
const nieuweGroep = (props = {}) => maak({ props: Object.assign({ GROEPSCODE, BEHEERCODE: CODE, OVERGANG_TOT: "1" }, props) });
// Een telefoon die met de groep praat (zoals de app dat doet)
const telefoon = (G, apparaat, naam, toestel) => G.get({ code: GROEPSCODE, apparaat, naam, toestel });
const status = (G, apparaat) => { const r = (G.blad("apparaten") || []).find(x => x[0] === apparaat); return r ? r[3] : null; };

function server() {
  const s = http.createServer((req, res) => {
    const naam = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/groepsbeheer\//, "/").replace(/\/$/, "/index.html"), p = path.join(ROOT, naam);
    if (!req.url.startsWith("/groepsbeheer/") || !p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": SOORT[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
  });
  return new Promise(r => s.listen(0, "127.0.0.1", () => r(s)));
}

// test(async ({ context, APP, serverUit }) => ...): start alles, ruimt op en zet de uitslag op de laatste regel (alles.sh kijkt daarnaar)
async function test(fn) {
  let browser, srv; const buiten = [];
  const serverUit = () => { srv.closeAllConnections(); srv.close(); };
  try {
    srv = await server();
    const APP = "http://localhost:" + srv.address().port + "/groepsbeheer/";
    // Dubbel dicht: de routes hieronder vangen alles af, en Chromium zelf kan geen enkel ander adres vinden dan localhost
    browser = await chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] });
    // scripts: { [url]: groep }. opties.voor(body) mag een aanvraag ophouden, of false geven = geen verbinding
    const context = async (scripts, opties = {}) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 420, height: 900 }, serviceWorkers: "block" }, opties.ctx));
      await ctx.route(u => u.origin !== new URL(APP).origin, async r => {
        const u = r.request().url(), G = scripts[u.split("?")[0]];
        if (!G) { buiten.push(u); return r.abort(); }
        const post = r.request().method() === "POST", body = post ? JSON.parse(r.request().postData()) : Object.fromEntries(new URL(u).searchParams);
        if (opties.voor && (await opties.voor(body, u)) === false) return r.abort();
        return r.fulfill({ contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(post ? G.post(body) : G.get(body)) });
      });
      if (opties.init) await ctx.addInitScript(opties.init, opties.data);
      ctx.on("page", p => p.on("pageerror", e => ok(false, "fout in de pagina: " + e.message)));
      return ctx;
    };
    await fn({ context, APP, serverUit });
    ok(!buiten.length, "geen verkeer naar buiten" + (buiten.length ? ": " + buiten.join(", ") : ""));
  } catch (e) { ok(false, "test afgebroken: " + e.stack); }
  finally { if (browser) await browser.close(); if (srv) serverUit(); }
  klaar();
}
function klaar() { console.log(fouten ? fouten + " FOUT" : "alles goed"); process.exitCode = fouten ? 1 : 0; }
async function inloggen(p, code = CODE) { await p.fill("#code", code); await p.click("#bInlog"); }
async function foto(p, naam) { fs.mkdirSync(UIT, { recursive: true }); await p.screenshot({ path: path.join(UIT, naam + ".png"), fullPage: true }); }
module.exports = { ROOT, URLS, CODE, GROEPSCODE, ok, wordt, nieuweGroep, telefoon, status, test, klaar, inloggen, foto };
