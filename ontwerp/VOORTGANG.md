# Nieuw uiterlijk — voortgang

Alleen het uiterlijk verandert; metingen, opslag, teksten en werking blijven gelijk.
Tak: `claude/serene-goodall-p64mwt`. Geen PR, merge of deploy zonder akkoord van Nico.
Terug naar hoe het was: `main` op commit `648b8bf`.

**Besluiten (25-12-2026):** stijl Glas; lijniconen in plaats van emoji, de woorden blijven gelijk;
Live ging toen niet mee; op 27-12-2026 koos Nico Overzicht en Slim alsnog om te zetten (Visueel, Mijn dashboard en Hyperlane blijven zoals ze zijn). Het getekende landschap is afgekeurd ("lelijk en niet gerelateerd aan autos of wegen"): de achtergrond
is een berekende avondweg, alleen bovenaan en nooit onder tegels of tekst door. Een melding is een gewone tegel, zonder gekleurd vlak.

| scherm | stand |
|---|---|
| Startscherm + Startscherm aanpassen (`pidlane-thuis.js`) | om, richting met de weg goedgekeurd op 25-12-2026 |
| Onderbalk | om, op alle schermen |
| Live: Overzicht en Slim (`body.g-live`, `.g-lv-…`) | om, voorbeeld goedgekeurd 27-12-2026 |
| Winterkaart (`pidlane-winter.js`) | om zolang hij op Home staat |
| Intro (`#plIntro`) | om |
| Inloggen (`#loginOv`) | om |
| Verbindscherm (`#connOv`) + tunnel `#lgWaveBg` | nog niet, hoort bij adapter |
| Menu Meer (`#kebabMenu`) | om, goedgekeurd 25-12-2026 |
| Alle functies + Favorieten | om, goedgekeurd 25-12-2026; mist nog de wow-factor (zie Achteraf) |
| Check mijn auto (`pidlane-foutcodes.js`) | om, goedgekeurd 25-12-2026 |
| Alle stuurapparaten (`pidlane-uds.js`) | om, wacht op akkoord |
| Rapporten, tekstrapport en AI-rapport (`pidlane-archief.js`, `pidlane-fuel.js`) | om, wacht op akkoord |
| Mijn voertuigen met conditie, tankbeurten en RR (`pidlane-garage.js`, `-conditie.js`, `-tank.js`, `-rr.js`) | om, goedgekeurd |
| Verbindscherm (`#connOv`, `pidlane-start.js`, stukken van `-bt.js` en `-btflow.js`) | om, goedgekeurd |
| Verbindstrook (`pidlane-strook.js`): tijdens het verbinden de ring op de weg | om |
| Aanmelden, akkoord, wachtwoord vergeten/nieuw, e-mail bevestigen (`_scherm()` in `pidlane-klant.js`) | om, goedgekeurd |
| Mijn tokens, kopen, trakteren, resetten, verwijderen, kosten (`pidlane-credits.js`), vriend (`pidlane-vriend.js`) | om |
| Checkpagina's via `PLCheck` (`pidlane-checkopmaak.js`): Onderhoud, Accu, Klaar voor vertrek, Wintercheck, Diensten | om |
| Rit-analyse (`pidlane-rit.js`), fasekeuze, keuzevensters proefrit/koop/bandentest (`PLCheck.keuzes`, `.venster`) | om |
| Koopcheck (`#pane-koop`) met RDW-regels, tellercontrole, terugroepacties, aankooprapport. Een paneel in de schil = `.plc-ov .g-vol .kl-vol .g-in` | om |
| Brede controle (`#pane-check`) en Sensoren controleren (`#pane-basiccheck`) | om |
| AI-Monteur, Foutcodes, Brandstof, AI-uitslag (`#pane-diag/-dtc/-fuel/-ai`) | om |
| Rit-monitorvenster, diepe storingsanalyse, PID-recorder | om |
| Verzamelscherm | om |
| Vragen vooraf, bevindingen, AI-uitleg | om |
| Accu en laadsysteem | om |
| Volledig onderzoek | om |
| Mijn voorkeuren met `#vkToestel` | om |
| Handleiding en uitleg bij knoppen | om |
| Privacy (2x), rijsituatie, voertuigoverzicht, brandstofvraag, simuleren, bugmelding, opslaan, optimalisatie-uitslag, toast, balk AI analyseert, omroepbalk | om |
| Zonder adapter (`PLZonder._blad`: kenteken, foutcode, klacht, papieren, winter, schema), lampjes, setup-wizard, afsluiten, "Klaar voor gebruik!", sleutelvenster | om |
| Beheer: run, logboek, mode 06, modulecommando's, meekijken, bulk-recorder | om |
| Beheer: adapter, waakronde, bulk-analyse | om via de brug `.pl-brug` (oude kleurnamen wijzen naar de nieuwe) |
| Wat kost dit?, Welk onderdeel?, kentekenvraag, wekker, bevestigen | om |
| Delen, meekijken, expertwerkplek, QR-scanner | om (werkplek via de brug) |
| Banden, versnellingsindicator | om |
| Beheer: testscenario | om via de brug |
| Grafiek, kaartjes nieuwe versie en beoordeling | om |
| Beheer: testrun, veldlab, SPP-proef, snelproef | nog niet (alleen beheerder) |
| Sensoren kiezen (`#slPanel`, `.sk-…`): ring op de weg, doelen, groepen dicht met voorproef | om, op verzoek |
| Overzicht, Slim, Visueel, Hyperlane, weergaverij, pip, rijmodus | **gaat niet mee** |

## Wat goed en fout viel (lees dit vóór je iets tekent)
- **Goed:** de berekende avondweg; per groep één rustig vlak met ronde icoonknoppen (`.kb-groep`), het belangrijkste met een volle schijf (`--g-schijf`), de rest met een zachte (`--g-schijfv`). Wat je zelden nodig hebt is een regel onderaan.
- **Wow zonder rekenlast:** één groot beeld per scherm dat de uitslag zelf ís: de ring op de weg in Check mijn auto (kegelverloop met masker).
- **Afgekeurd:** een getekend landschap; een bruin of rood vlak achter een melding; een muur van gelijke grijze vakken met elk een rand (het eerste menu Meer, 25-12-2026). Zonder rangorde is het niet af, ook als alles past.
- Bekijk het beeld zelf op ware grootte en vergelijk het met hoe het was. Is het niet duidelijk mooier, laat het dan niet zien maar maak het opnieuw.
- **Rangorde (uit het gebruik, 25-12-2026):** koppen waren even groot en vet als de regels eronder. Kop van een blok `--g-kop`, kop van een groep erin `--g-kop2`, een regel `--g-t3` en niet vet. `test-stijl.js` bewaakt dat.
- **Een onderwerp is een vlak (uit het gebruik, 25-12-2026):** onderwerpen stonden in één groot vlak met een lijntje ertussen; je zag niet waar er een begon of stopte. Vlak op de achtergrond `--g-glas`, vlak daarbinnen `--g-vak`, rand `--g-kader` (lijst onderaan `pidlane-stijl.css`), uitslag rechts in de kop. Een lijn scheidt alleen regels van één lijst. Anders dan de afgekeurde muur van vakken: menu's blijven één vlak per groep.
- **Een balk die onderaan plakt:** `bottom:0`, met `--pl-sab` als binnenruimte (zoals `.fc-voet` en `.ad-balk`). Nooit een negatieve `bottom`: dan ligt hij achter de Android-knoppen.
- Een lijnicoon: `<i data-ic="naam"></i>` in `index.html`, `plIcoon('naam')` in een module; tekenen in `PL_ICOON` (`pidlane-data.js`). `test-stijl.js` vangt een tikfout.
- Beelden maken: `node ontwerp/bekijk.js <map> [scherm]`. Een scherm erbij is één regel in dat bestand.
- Een andere kleur, hoek of lettermaat voor alle omgezette schermen: één token in `pidlane-stijl.css`.

## Achteraf (besluit Nico, 25-12-2026: eerst verder bouwen, dan finetunen)
- Finetune-ronde: Meer en Alle functies hebben sinds stap 32 het wegbeeld bovenaan; verder op aanwijzing van Nico.
- Opschonen: `public/pidlane-start-achtergrond.svg` en `-staand.svg` worden nergens meer gebruikt. Ook de tunnel (`#lgWaveBg`, `deurStart` in `pidlane-intro.js`) is sinds het verbindscherm nergens meer te zien. Blijven staan tot dan.

## Zo zet je een scherm om (één commit per scherm)
1. Kleuren, maten en onderdelen komen uit `public/pidlane-stijl.css` (`--g-…`, `.g-…`). Mist er iets, voeg het dáár toe.
   Een heel scherm of venster krijgt `class="g-vol"` met `.fc-doos`, `.fc-kop`, `.fc-blok`, `.fc-rij`, `.fc-k`, `.fc-klein`, `.fc-keuze`, `.fc-voet`: dan is het grotendeels klaar.
2. Zet het bestand in `OM` (of het stuk in `DEEL`) in `public/test-stijl.js`; die keurt losse kleuren en oude tokens af.
   Staat het scherm in `index.html`, dan in `DEUR` in dezelfde test. De achtergrond is `class="g-weg"` met een eigen `--g-hor`; de beelden komen uit `ontwerp/scene.py`.
3. Beperk de regels tot het eigen scherm: de oude tokens (`--bg`, `--tx` …) blijven staan, want Live gebruikt ze.
4. Bekijk het in dag en nacht, op 100 en 125% tekst, 412 en 360 px breed.
5. Oude stijlcode pas weg als niets hem nog gebruikt.

Licht staat uit (`pidlane-theme.js`, #141). Aanzetten kan pas als alle schermen hierboven om zijn;
Live blijft ook dan donker. `ontwerp/demo/` is de demo met de drie stijlen en hoort niet bij de app.
