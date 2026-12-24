# Groepsbeheer

De beheerapp voor de groepen van de Perceelkaart, Zaaihulp, Werkplaatsbord en Meetmaat:
**https://johndeere6110.github.io/groepsbeheer/**

- Nieuwe telefoons komen in een groep eerst op *wacht*. Hier sta je ze toe, laat je ze alleen kijken of blokkeer je ze.
- Werkt met de **BEHEERCODE** uit de scripteigenschappen van elk groepsscript. De codes staan alleen op je eigen
  telefoon (localStorage, sleutel `pkBeheer`), nooit in deze repo.
- Pushmeldingen bij een nieuwe telefoon zet je per app aan; elk groepsscript stuurt ze zelf, daarnaast een mail.
- De afspraak die elk groepsscript volgt: https://github.com/johndeere6110/perceelkaart/blob/main/groep/BEHEER-AFSPRAAK.md

Installeren: open het adres in Chrome (Android) → ⋮ → *App installeren*; iPhone: Safari → Deel → *Zet op beginscherm*.

Tests: `tests/alles.sh`, uitleg in [tests/README.md](tests/README.md).
