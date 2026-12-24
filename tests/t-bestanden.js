// Losse afspraken uit CLAUDE.md: versienummers gelijk, vaste app-identiteit, alles in de repo, niks van een CDN
const fs = require("fs"), path = require("path");
const { ROOT, ok, klaar } = require("./hulp.js");
const lees = n => fs.readFileSync(path.join(ROOT, n), "utf8"), er = n => fs.existsSync(path.join(ROOT, n));
const html = lees("index.html"), sw = lees("sw.js"), man = JSON.parse(lees("manifest.webmanifest"));
const vi = (/id="versie">versie (\d+)</.exec(html) || [])[1], vs = (/CACHE = "groepsbeheer-v(\d+)"/.exec(sw) || [])[1];
ok(vi && vi === vs, "versie in index.html (" + vi + ") = versie in sw.js (" + vs + ")");
ok(man.id === "/groepsbeheer/", "manifest: id is /groepsbeheer/");
ok(man.icons.length && man.icons.every(i => er(i.src)), "manifest: alle iconen bestaan");
const shell = [...sw.split("const SHELL = [")[1].split("]")[0].matchAll(/"\.\/([^"]*)"/g)].map(m => m[1] || "index.html");
ok(shell.length > 3 && shell.every(er), "service worker: alle bestanden voor offline gebruik bestaan");
const bronnen = [...html.matchAll(/(?:\ssrc=["']?|<link[^>]*\shref=["']?|url\(["']?)([^"')>\s]+)/g)].map(m => m[1]);
ok(bronnen.length > 3 && bronnen.every(b => !/^(https?:)?\/\//.test(b) && er(b)), "pagina laadt alleen bestanden uit de repo");
ok(!/\b(alert|confirm)\s*\(/.test(html), "geen alert() of confirm()");
klaar();
