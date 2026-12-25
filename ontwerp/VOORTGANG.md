# Nieuw uiterlijk — voortgang

Alleen het uiterlijk verandert; metingen, opslag, teksten en werking blijven gelijk.
Tak: `claude/serene-goodall-p64mwt`. Geen PR, merge of deploy zonder akkoord van Nico.
Terug naar hoe het was: `main` op commit `648b8bf`.

**Besluiten (25-12-2026):** stijl Glas; lijniconen in plaats van emoji, de woorden blijven gelijk;
Live gaat niet mee. Het getekende landschap is afgekeurd ("lelijk en niet gerelateerd aan autos of wegen"): de achtergrond
is een berekende avondweg, alleen bovenaan en nooit onder tegels of tekst door. Een melding is een gewone tegel, zonder gekleurd vlak.

| scherm | stand |
|---|---|
| Startscherm + Startscherm aanpassen (`pidlane-thuis.js`) | om, richting met de weg goedgekeurd op 25-12-2026 |
| Onderbalk | om, op alle schermen |
| Winterkaart (`pidlane-winter.js`) | om zolang hij op Home staat |
| Intro (`#plIntro`) | om |
| Inloggen (`#loginOv`) | om; aanmelden en wachtwoord vergeten (`pidlane-klant.js`) nog oud |
| Verbindscherm (`#connOv`) + tunnel `#lgWaveBg` | nog niet, hoort bij adapter |
| Menu Meer (`#kebabMenu`) | om; `#vkToestel` (blok in Mijn voorkeuren) nog oud |
| Alle functies | nog niet |
| Rapporten en foutcodes | nog niet |
| Mijn voertuigen, adapter, overige vensters | nog niet |
| Grafiek | nog niet, als laatste |
| Overzicht, Slim, Visueel, Hyperlane, sensorpaneel, weergaverij, pip, rijmodus | **gaat niet mee** |

## Zo zet je een scherm om (één commit per scherm)
1. Kleuren, maten en onderdelen komen uit `public/pidlane-stijl.css` (`--g-…`, `.g-…`). Mist er iets, voeg het dáár toe.
2. Zet het bestand in `OM` in `public/test-stijl.js`; die keurt losse kleuren en oude tokens af.
   Staat het scherm in `index.html`, dan in `DEUR` in dezelfde test. De achtergrond is `class="g-weg"` met een eigen `--g-hor`; de beelden komen uit `ontwerp/scene.py`.
3. Beperk de regels tot het eigen scherm: de oude tokens (`--bg`, `--tx` …) blijven staan, want Live gebruikt ze.
4. Bekijk het in dag en nacht, op 100 en 125% tekst, 412 en 360 px breed.
5. Oude stijlcode pas weg als niets hem nog gebruikt.

Licht staat uit (`pidlane-theme.js`, #141). Aanzetten kan pas als alle schermen hierboven om zijn;
Live blijft ook dan donker. `ontwerp/demo/` is de demo met de drie stijlen en hoort niet bij de app.
