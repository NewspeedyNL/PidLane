# Nieuw uiterlijk — voortgang

Alleen het uiterlijk verandert; metingen, opslag, teksten en werking blijven gelijk.
Tak: `claude/serene-goodall-p64mwt`. Geen PR, merge of deploy zonder akkoord van Nico.

| fase | stand |
|---|---|
| 1 verkennen | klaar |
| 2 demo met drie stijlen (`ontwerp/demo/`, los van de app) | klaar, **wacht op keuze: Glas, Schijf of Vlak** |
| 3 centrale tokens, onderdelen en startscherm | nog niet begonnen |
| 4 overige schermen, één commit per scherm | nog niet begonnen |

## Wat fase 1 opleverde
- Tokens bestaan al bovenaan `public/pidlane.css` (`:root` en `html.dark`), maar los daarvan staan er
  767 hexkleuren in die css, ruim 900 kleuren in de modules en 1600 `style="`-attributen.
- 18 modules brengen hun eigen `<style>` mee, waaronder `pidlane-thuis.js` en `pidlane-foutcodes.js`.
- Licht staat sinds 11-09 uit (`pidlane-theme.js`, #141): panelen schilderen een eigen donkere grond.
  Licht gaat pas weer aan als elk scherm om is.

## Volgorde fase 4
Live (Slim, Overzicht, Visueel, Grafiek), foutcodes, rapporten, Mijn voertuigen, verbinden en adapter,
rit en waakronde, kopen en verkopen, account en tokens, meekijken, overige vensters.
