# Tests

Deze tests openen de echte beheerapp in Chromium (Playwright) en tikken erin rond zoals jij dat zou doen. Het groepsscript
draait daarbij nagebootst in Node (`groep-harness.js`), met een Google Sheet die alleen in het geheugen bestaat.

```
tests/alles.sh             # alles, per test goed/FOUT
node tests/e2e-beheer.js   # één test, met alle controles
```

Nodig: Node 22 en Playwright met Chromium: `npm install --no-save playwright@1.63.0 && npx playwright install chromium`.
Op GitHub draait `.github/workflows/tests.yml` ze bij elke push en pull request. Schermafdrukken komen in `tests/uit/` (niet in git).

## Wat test wat

| Test | Wat |
|---|---|
| `t-bestanden` | versie in index.html en sw.js gelijk, app-id, alle bestanden aanwezig, niks van een CDN, geen alert/confirm |
| `t-serviceworker` | tekst van een pushmelding, tikken op een melding, alleen eigen caches opruimen |
| `e2e-beheer` | inloggen, toestaan, blokkeren, weghalen, instellingen, overgang, geen verbinding, slot, code vergeten |
| `e2e-groepen` | andere app toevoegen, wisselen, tellers, openen vanuit een melding, weghalen, oude opslag |
| `e2e-meldingen` | per app: meldingen aan, testmelding, uit, geen toestemming, los van de Perceelkaart (de pushdienst van de browser is nagebootst) |
| `e2e-offline` | de app opent zonder internet |

De Perceelkaart-app zelf (wat een wachtende telefoon ziet) wordt getest in de repo perceelkaart, net als het groepsscript.

## Regels

- Alleen verzonnen namen en codes. Nooit een echte groepscode of beheercode.
- Nooit het echte Google-script: `hulp.js` vangt al het verkeer af, en Chromium kan geen enkel ander adres dan localhost vinden.
  Probeert de app toch ergens anders heen te gaan, dan is de test fout.
- `groepsscript.gs` is een kopie van `groep/apps-script.gs` uit perceelkaart (commit 8564c34). Verandert de beheer-API daar, kopieer
  hem dan opnieuw. Tegen de nieuwste versie draaien kan met `PERCEELKAART=/pad/naar/perceelkaart tests/alles.sh`.
