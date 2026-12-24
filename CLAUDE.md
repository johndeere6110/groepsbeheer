# Groepsbeheer
Beheerapp (PWA) voor de groepen van de apps Perceelkaart, Zaaihulp, Werkplaatsbord en Meetmaat, op een eigen adres
(https://johndeere6110.github.io/groepsbeheer/) zodat Android hem niet met de Perceelkaart-app verwart.
- Alles in index.html (HTML, CSS, JS). Geen build-stap, geen frameworks, niets van een CDN (lettertypen in fonts/).
- Taal: Nederlands. Geen alert()/confirm(): armed() (twee keer tikken).
- Praat met elk groepsscript via de beheer-API uit perceelkaart/groep/BEHEER-AFSPRAAK.md (POST {beheer, actie, ...}).
  Het Perceelkaart-script is het meldpunt: pushmeldingen (Web Push, VAPID-sleutel van dat script) en GET ?beheer=&berichten=.
- Opslag: localStorage pkBeheer = {groepen: [{id, naam, url, code}], actief} (zelfde sleutel als vroeger in perceelkaart/beheer.html:
  zelfde domein, dus de codes gaan vanzelf mee). Geen codes in de repo, ooit.
- sw.js: cache groepsbeheer-vN (alleen eigen caches opruimen: andere apps op hetzelfde domein), push-config in cache "pk-beheer-push".
- Bij elke wijziging: versie ophogen in sw.js (groepsbeheer-v1 -> v2) én onderaan index.html (#versie).
- Eigen app-identiteit: manifest.webmanifest met "id": "/groepsbeheer/". Niet veranderen.
- Push direct naar main, zonder pull request.
- Tests: tests/alles.sh (uitleg in tests/README.md), draaien ook op GitHub bij elke push en pull request. Iets nieuws in de app = een
  controle erbij. Alleen verzonnen namen en codes; tests praten nooit met het echte Google-script.
