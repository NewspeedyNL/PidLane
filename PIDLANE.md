# PIDLANE.md — architectuurkaart

> Doel van dit bestand: Claude (of een nieuwe medewerker) moet hiermee weten
> **welk bestand je nodig hebt** zonder de code te lezen. Het staat in de repo en
> nergens anders — een kopie in een kennisbank loopt achter en gaat de code
> tegenspreken. Bij elke structuurwijziging bijwerken.
>
> Laatst bijgewerkt: 2026-09-01 — testrun 6.0: #74 gerepareerd (de ritwaarnemer
> telt verversingen in plaats van geheugen, §11) en de begeleide rit erbij —
> tien stappen met markeringen, pauze en een afrondknop die het verslag altijd
> wegschrijft, plus wat er verder te automatiseren valt (§20).
> Daarvóór dezelfde dag: evaluatie van de testrun van 22:32, de eerste rit sinds
> drie opleveringen: zes meetfouten in de testrun zelf (§11, issues #74 t/m
> #79), waarvan één de sluiting van #19 onderuithaalt.
> Daarvóór dezelfde dag: issues #68 en #66: de slimme weergave is de
> STANDAARDweergave (en de opgeslagen voorkeur wordt eindelijk teruggelezen),
> er is een vierde vak "Tellerplaat" met verticale meters voor het gaspad, en
> een temperatuurbalk zonder bekende grens zegt dat zelf (§11).
> Daarvóór dezelfde dag: issues #58 t/m #62 — één token `--pl-top`
> voor de onderkant van de topbalk (§11), plafond op de bevindingenbalk,
> vierde weergave "Slim", en het venster "Voor de analyse" dat de AI vertelt
> of start/stop meedeed.
> Daarvóór: 2026-08-27 — werkafspraken herschreven voor het werken
> rechtstreeks in de repo (§9), `CLAUDE.md` en `PROJECT-INSTRUCTIES.md` erbij.
> Daarvóór dezelfde dag: toestemmingsteksten kloppen weer met de
> verwerking (pseudoniem, niet anoniem), tweede VIN-lek in de logroute dicht,
> akkoord op de oude tekst telt niet meer mee, `worker.js` vastgelegd als
> eigen bron, auto-merge na een groene testgate, topbar van vier chips naar
> één systeem-chip.
> Daarvóór: 2026-08-25 — testgate in CI, CORS dicht op de AI- en
> dataroutes, VIN niet langer ruw naar Airtable, admin.html uit `public/`.
> Daarvóór: 2026-08-20 — steunbitpoort, logboek, privacy-disclosure,
> startscherm per adaptertype, wizard van zes stappen naar één.
> Daarvóór: 2026-08-01, na ronde 5 van de PID-gate (herijking).

---

## 1. Wat is PidLane

Nederlandstalige B2B-webapp voor OBD2-voertuigdiagnose met AI-rapportage.
Doelgroep: garagehouders, autobedrijven, dealers en wagenparkbeheerders.
Sinds juli 2026 ook een consumentenkant: bezoekers registreren zichzelf en
betalen per analyse met tokens (zie §7 en §8).
Solo-project, naast een baan — onderhoudslast is een harde ontwerprandvoorwaarde.

**Testvoertuigen:** Mazda CX-5 2.0 SkyActiv-G 2018 (CAN, benzine), Renault Clio 2007.
**Adapters:** OBDLink MX+ (STN-chipset, Bluetooth Classic SPP, 115200 baud) voor
garagegebruik; Vgate iCar Pro BT 3.0 voor consumenten.

**De MX+ liegt op `ATI` — bevestigd 25-08 en opnieuw 26-08-2026.** Hij antwoordt
daar met `ELM327 v1.4b`, puur voor compatibiliteit. Eerder is daar de conclusie
"clone zonder STN-chip" uit getrokken en die stond een tijd als feit in dit
document. Het onderscheid is één commando dat geen enkele echte ELM327 kent:

| commando | antwoord op de MX+ |
|---|---|
| `ATI`  | `ELM327 v1.4b` — zegt niets over de chip |
| `STI`  | `STN2255 v5.12.4` — een clone antwoordt hier `?` of niets |
| `STDI` | `OBDLink MX+ r3.1.3` |

Gevolg: **STPX en MS-CAN zijn beschikbaar.** Met STPX geef je per commando een
eigen timeout en een verwacht aantal frames mee, waarmee het gokken met
batchgroottes, de zelflerende `PLPidLen` en de terugval van drie-naar-één op
termijn kunnen verdwijnen — geen optimalisatie maar een hele laag minder.

Nog niet ingebouwd, en één meting waarschuwt tegen haast: blok 13 van testrun
4.7 mat bij stilstand gewoon 154 ms tegen STPX 167 ms (+8%). Dat is het
gúnstigste geval (rustige bus). De vraag is of STPX wint als de bus vol staat,
en die meet je alleen tijdens het rijden met alle vier de aanvragers aan.
Blok 12 toont de identiteit, blok 13 de snelheid; MS-CAN is bewust ongemoeid,
want dat vraagt een protocolwissel en die hoort niet in een rijdende testrun.

---

## 2. Domeinen en deploy

| Wat | Waar |
|---|---|
| App | `app.pidlane.nl` — custom domain op Worker `pidlane-proxy` |
| Marketing/pitch | `pidlane.nl` — GitHub Pages, aparte repo `PidLane-Pitch` |
| App-repo | `NewspeedyNL/PidLane` |
| Deploy | **Cloudflare Workers Builds via `git push`** — enige deploypad |
| APK | R2-bucket `pidlane-files`, gebouwd met Capacitor + GitHub Actions |
| App-ID | `nl.pidlane.app` |

> **Geen lokale wrangler.** De werklaptop blokkeert Node.js. Secrets gaan via
> Dashboard → Worker → Settings → Variables and Secrets, niet via CLI.

`wrangler.toml`: assets uit `./public/`, R2-binding `FILES`, Durable Object
`REMOTE_SESSION` (class `RemoteSessionDO`, SQLite-opslag). Alles wat niet in
`run_worker_first` staat wordt direct als bestand geserveerd.

> **Let op bij tegoedwijzigingen:** `worker.js` en `public/` moeten in dezelfde
> push mee. Loopt de een voor op de ander, dan draait er even een versie waarin
> niemand betaalt of juist dubbel.

---

## 3. Bestandsstructuur

```
PidLane/
├─ worker.js               (134 KB) Cloudflare Worker: auth, proxy, Airtable, DO, tegoed
│                                  ← bundel én bron, met de hand onderhouden (§6)
├─ wrangler.toml                    assets + R2 + DO-bindings
├─ capacitor.config.json            webDir "www", server.url app.pidlane.nl
├─ plcheck.sh                       validatie voor een commit (zie §11)
├─ CLAUDE.md                        werkregels die Claude Code elke sessie leest (§9)
├─ PIDLANE-ARCHIEF.md               afgehandelde bevindingen ouder dan twee weken (staart van §11)
├─ PIDLANE-CONTRACT.md              ontwerp: meetkwaliteit en sessiedekking (nog niet gebouwd)
├─ PROJECT-INSTRUCTIES.md           de tekst voor het instructieveld van het Claude-project
├─ .github/workflows/
│  ├─ build-apk.yml                 APK- en .aab-build
│  ├─ tests.yml                     testgate: plcheck.sh, plmutate.sh, sleutelscan
│  └─ automerge.yml                 voegt een PR samen zodra de testgate groen is
├─ admin/
│  ├─ beheer.html        (190 KB)  de enige beheerpagina: klanten, codes, gebruikers,
│  │                               logboek, database (D1), meetopdrachten, tabellen,
│  │                               instellingen — admin.html is er op 24-09 in opgegaan
│  ├─ serve.js                      lokale server (npm run admin), plus precies twee
│  │                               bestanden uit public/: de opdrachtkeurder en de PID-tabel
│  └─ LEESMIJ.md                    hoe je hem lokaal draait, en wat elk tabblad doet
└─ public/                          ← alles hier wordt PUBLIEK geserveerd
   ├─ index.html           (203 KB) HTML-structuur + bootstrap + script-tags
   ├─ config.js            (3 KB)   PROXY_URL, AIRTABLE_URL, APP_VERSION
   ├─ pidlane.css          (157 KB) hoofdstylesheet
   ├─ pidlane-stijl.css    (19 KB) stijl Glas: tokens (`--g-…`) en onderdelen (`.g-tegel`, `.g-knop`, `.g-melding`, `.g-lijst`, `.g-staven`), per scherm ingevoerd; welke om zijn staat in `ontwerp/VOORTGANG.md`
   ├─ pidlane-*.js         (39 modules, zie §4)
   └─ test-*.js            (38 tests, draaien via plcheck.sh)
```

> **De beheerpagina staat bewust buiten `public/`.** Alles in `public/` wordt door de
> Worker als statisch bestand geserveerd; tot 25-08-2026 was de beheerpagina
> daarmee voor iedereen te openen op `https://app.pidlane.nl/admin.html`. Dat
> lekte geen gegevens — elke admin-route controleert `ADMIN_TOKEN` server-side —
> maar het zette de complete beheerkant publiek in de etalage. Draaien doe je
> hem nu lokaal met `npm run admin`; zie `admin/LEESMIJ.md`.

`index.html` was 735 KB en is op 2026-07-28 opgesplitst naar ~203 KB. Daarvan
was ~139 KB echte HTML-markup, ~42 KB build-changelog in commentaar, ~11 KB
inline CSS en ~8,5 KB inline bootstrap-JS. Die changelog is op 28-08-2026 naar
`CHANGELOG.md` gegaan; gemeten op 02-09-2026 is het bestand 176 KB.

---

## 4. Modules — laadvolgorde en verantwoordelijkheid

> **De volgorde is functioneel, niet cosmetisch.** Zie §5.
> 114 script-tags: `capacitor.js`, `config.js` en 112 `pidlane-*.js`-modules (geteld 20-10-2026; de 54 van hiervoor was sinds augustus niet bijgewerkt).
> 10-10: `pidlane-tank.js` erbij, direct vóór `pidlane-garage.js`.
> 20-10: `pidlane-winterrit.js` erbij, direct vóór `pidlane-garage.js`; `pidlane-weer.js` en `pidlane-winter.js` direct na `pidlane-zonder.js`.
> 13-10: `pidlane-conditie.js` erbij, tussen `pidlane-tank.js` en `pidlane-garage.js`.
> 31-10: `pidlane-rr.js` erbij, direct vóór `pidlane-garage.js`.
> 04-11: `pidlane-inrichten.js` erbij, direct na `pidlane-meetcoach.js`, vóór `pidlane-help-inhoud.js`.
> 30-09: `pidlane-help-inhoud.js` en `pidlane-help.js` erbij, direct vóór `pidlane-bedrading.js`.
> (21-08: `pidlane-gps.js` eruit, `pidlane-run.js` erbij — telling ongewijzigd.
> 16-09: `pidlane-adapter.js` erbij, één tag meer.
> 24-09: `pidlane-intro.js` erbij, als eerste script in de body.
> 25-09: `pidlane-visueel.js` erbij, direct na `pidlane-pids.js`.
> 26-09: `pidlane-foutcodes.js` erbij, direct na `pidlane-kmcheck.js`.
> 27-09: `pidlane-garage.js` erbij, direct na `pidlane-foutcodes.js`.
> 27-09: `pidlane-voorkeur.js` erbij, direct na `pidlane-run.js`.
> 29-09: `pidlane-afsluiten.js` erbij, direct na `pidlane-voorkeur.js`.
> 29-10: `pidlane-schoon.js` erbij, direct vóór `pidlane-afsluiten.js`.
> 29-09: `pidlane-nav.js` erbij, direct na `pidlane-afsluiten.js`.
> 27-10: `pidlane-opstart.js` erbij, direct na `pidlane-nav.js` (vóór `pidlane-zonder.js`).
> 29-09: `pidlane-zonder.js` erbij, direct na `pidlane-nav.js`.
> 29-09: `pidlane-herinner.js` en `pidlane-lampjes.js` erbij, direct na `pidlane-zonder.js`.
> 27-09: `pidlane-gear.js` erbij, direct na `pidlane-watchers.js`.
> 27-09: `pidlane-berekend.js` erbij, direct na `pidlane-gear.js`.
> 05-10: `pidlane-telemetrie.js` erbij, direct na `pidlane-berekend.js`.
> 07-10: `pidlane-onderzoek.js` erbij, direct na `pidlane-foutcodes.js`.
> 30-09: `pidlane-sppproef.js` erbij, direct na `pidlane-adapter.js`.
> 22-12: `pidlane-adapterkeur.js` erbij, direct vóór `pidlane-adapter.js`.
> 30-09: `pidlane-snelproef.js` erbij, direct na `pidlane-sppproef.js`.)
> `plcheck.sh` controleert dat elke module in `index.html` hangt en dat
> `pidlane-bedrading.js` achteraan staat.

### Fase 1 — data en assets (in `<head>`)

| # | Module | KB | Doet |
|---|---|---|---|
| 1 | `capacitor.js` | — | alleen in APK aanwezig; `onerror` vangt het web-geval af |
| 2 | `config.js` | 3 | `PROXY_URL`, `AIRTABLE_URL`, `APP_VERSION`, repo-info |
| 3 | `pidlane-data.js` | 100 | statische referentiedata: 148 J1979-PID-definities, `DTCDB` (generiek) + `DTC_MERK` (merkbuckets) + `merkGroep()`, kennisbank, `SOFTWARE_OORZAKEN` + `softwareOorzaken()` (inleren/codering als oorzaak in plaats van een sensor, #426), analysesets, `PID_TEKST`, `PID_TOESTAND` (grenzen per toestand van de motor, gelezen door `PLVerzamel.beoordeel()`), `slimGroep()`/`SLIM_DASH`/`SLIM_METER` (de VORM van de slimme weergave; de MAAT — en daarmee het vijfde vak "Rustig" — zit in `slimMaat()` in `pidlane-pids.js`) |
| 3b | `pidlane-kostencodes.js` | 26 | `PL_KOSTEN_CODES` — welke generieke code (P0/P2) bij welk onderdeel hoort, uit OBDex (CC0). **Gegenereerd** door `plkostencodes.js`; niet met de hand bewerken. Alleen de koppeling, geen bedragen. |
| 3c | `pidlane-kosten.js` | 38 | `PLKosten` — **de enige bron van reparatiebedragen** (25-11-2026). `KOSTEN` per onderdeel (id's van `PLOnderdeel`): onderdeelprijs, werkuren, goedkopere route, rijadvies, uitleg, bron; `PEIL` (test-kosten.js wordt rood na zes maanden). `schat()` = onderdeel + uren × uurtarief × 1,21; het tarief (universeel/dealer/eigen) per toestel in `pl_kosten_tarief`. `voorCode()`: familie-onderdeel (`DTC_PLAN.onderdeel`) → OBDex → familiebedrag; `dtcPlan().kost` leest `kostCode()`. Kostenkaart (`open()`) met schema "waar zit het", deeltekst zonder VIN/kenteken, `rapportRijen()` voor §7 van `PLRapport` en §3 van `PLAankoop`. `test-kosten.js`. |
| 3a | `pidlane-rust.js` | 5 | `PLRust` — **elke vaste timer slaapt als hij niets te doen heeft** (#691, 07/08-11-2026). Twee soorten: `elke(ms, fn, naam)` voor het scherm (alleen in beeld; gewist bij `visibilitychange`/`appStateChange`, terug in beeld meteen één keer) en `meet(ms, fn, naam)` voor een meting (in beeld, of uit beeld zolang `connected`: een rit met Maps ervoor meet door). `weg(taak)` stopt er een definitief. Wordt er uit beeld verbonden, dan ziet één wekker van 10 s dat; `setConn()` meldt het meteen via `verbinding()`. Alle vaste timers van de boot hangen eraan (onderbalk, startscherm, topbar, grafiek, versnelling, telemetrie, berekend, garage, accu, …); wat uit beeld zonder verbinding nog mag tikken staat in `MAG_UIT_BEELD` van `bproef-rust.js` (alleen de sessiehartslag). Vóór 08-11 gingen er zo twintig af, twee elke 200 ms. `test-rust.js`, `bproef-rust.js` 4 (telt via `startApp({vooraf})` élke `setInterval` van de boot). |

### Fase 1b — opstart-intro (eerste in `<body>`)

| # | Module | KB | Doet |
|---|---|---|---|
| 4b | `pidlane-intro.js` | 5 | `PLIntro` — de opstart-intro op `#plIntro`: een weg met lichtsporen (`.g-weg`/`.g-donker` in `pidlane-stijl.css`, beelden in `public/beeld/` uit `ontwerp/scene.py`, sinds 25-12-2026; de WebGL-tunnel hierin is alleen nog voor `#lgWaveBg` achter het verbindscherm), logo in 3D, drie featurekaarten over de baan (`.pli-kaart`, sinds 22-10-2026; 4,9 s), doorzoom naar wat eronder klaarstaat. Staat **direct na het vlak en vóór elk ander script**, zodat hij beslist vóór de eerste frame. Eén keer per sessie, weg met een tik, niet bij minder beweging, een trage opstart of automatisering. De tijdlijn staat in `pidlane.css` bij `#plIntro`, met een noodrem die ook werkt als het script niet loopt |

### Fase 2 — kern (in `<body>`, rond regel 2128)

| # | Module | KB | Doet |
|---|---|---|---|
| 5 | `pidlane-auth.js` | 39 | login, HMAC-sessietokens, adminpaneel, gebruikersbeheer, API-sleutelbeheer |
| 6 | `pidlane-pidgate.js` | 18 | **de PID-gate**: `pidGate()`, `herijkPidGate()`, `pidToevoegen()`, `vehiclePlausiblePid()`, turbo-detectie, herijkstempel, `getPidDef()`, `isReportableSensor()` — zie §15 |
| 7 | `pidlane-kwaliteit.js` | 9 | **datakwaliteit**: `assessPidQuality()` (`ok`/`twijfel`/`onzin`/`nodata`), `buildQualityReport()`, `_qualityBlokFor()`, `RAPPORT_DISCLAIMER` + `_withDisclaimer()` — vult `_pidHealth`, zie §15 |
| 8 | `pidlane-veldlab.js` | 49 | meetsessieregistratie → Referentie-store (`PidLaneEvalLog`) |
| 8a | `pidlane-functietest.js` | 19 | `PLFunctieTest` — **het oordeel van de Full function test** (05-10-2026): één cijfer 1–10 uit vijf gewogen onderdelen (verbinding, basisgegevens, dekking, weergaven, afwijkend), per brandstof welke weergave van Slim visueel bruikbaar is (diesel: geen verbruik uit de luchtmassa, geen lambda rond 1,00), per PID categorie en weergaven, en de gekozen configuratie tegen de meting. Puur: `vlFullSurvey()` meet, dit oordeelt (`beoordeel(sv, ctx)`, `compact()`, `html()`). Test: `test-functietest.js` |
| 8b | `pidlane-survey2.js` | 12 | `PLSurvey2` — **Full survey V2, schema 3** (22-10-2026, #541). `vlFullSurvey()` geeft na het oordeel van 8a het busslot terug en roept `meet(sv, io)`: mode 09 (`0900`, ECU-namen `090A` via `ecuNamen()`, IUPR `0908`/diesel `090B` via `iupr()` — monitors die nooit draaiden), OBDonUDS (`22F400`, J1979-2, `obdOnUds()`), plaatshouders uit de sweep (`doodePids()`), mode 06 (`PLM06.scan`/`samenvat`), UDS van alle stuurapparaten (`PLUds.scan`), het profiel van `PLKenmerk.live()`, eigen sensoren en de laatste ronde van `PLPidZoek`. `campagne(sv)` zet de acht stappen van #541 op ✓/~/✗/—, `tabelRegel()` de regel voor de tabel in dat issue; beide staan in `sv.v2` en onder de uitkomst (`html()`). Elk onderdeel faalt los. Schema 2 vraagt sindsdien ook de bitmaps `01A0`/`01C0`. Test: `test-survey2.js` |
| 9 | `pidlane-datalog.js` | 28 | datalog, `validateAndSmooth`, outlierdetectie, stabiliteit, protocolkeuze |
| 10 | `pidlane-archief.js` | 30 | sessierapportarchief, AI-rapporthook, `plRapportKern()` (een eerder rapport als context = conclusie en advies, hoogstens 600 tekens), TXT/PDF-export, **➕ Rapport aanvragen** (`PL_AANVRAAG`: elk rapport met `bus`, `kan()` en `start()`; `plAanvraagLijst()`, `srAanvraag(id)`, 29-10-2026; tests `test-rapportaanvraag.js`, `bproef-aanvraag.js`), **de Android-terugknop** (`appBack`) — de enige luisteraar op `backButton`, zie §11 01-09; sinds 26-09 drukt hij het ✕ in van het bovenste venster (`_plBovensteSluitKnop`) — en **het venster "Voor de analyse"** (`plVoorAnalyse`, `PL_VOORVRAGEN`, `plMeetcontextPromptLine`): hergebruik van eerdere rapporten én de meetcontext-vragen in één sheet, zie §11 01-09 |
| 10z | `pidlane-toon.js` | 7 | `PLToon` — **wat een weergave van een sensor toont** (07-10-2026). `waarde(pid, ruw)`: een gaspedaal (`PEDAAL`: 0149, 014A, 014B, 015A) toont hoeveel hij ingetrapt is vanaf de rust die per auto geleerd wordt (`ingedrukt()`, ook de rekensom van de vermogensnaald; een verminkte 0 van een absoluut pedaal telt niet mee), het brandstofpeil (012F) de mediaan van de laatste `TANK_N` metingen. `tekst()` geeft pedaal en tank in hele procenten. Aangeroepen door Overzicht (`applyG`), Slim (`PLDash.bij`), Visueel (`plekBij`) en de profielen (`PLVisProfiel.bij`); de ruwe waarde in `pidVals`/`pidHist` blijft ongemoeid voor de AI en de analyses. Laadt vóór `pidlane-pids.js`. Tests: `test-toon.js`, `bproef-toon.js` |
| 11 | `pidlane-pids.js` | 31 | PID-paneel, gauges, breedband-lambdacorrectie B1S1, de drie weergaven (**Overzicht**/**Slim**/Slim visueel, met Slim als standaard; Slim visueel zelf staat in `pidlane-visueel.js`). Overzicht (01-10-2026, #302) verving Trends, Getallen en Puntjes: getal plus puntje per tegel, hoogstens `TREND_MAX` (4) trendlijnen via `trendKies()` — vastgezet met 📈 in `pl_trendvast`, de vrije plekken voor wat het hardst beweegt. Trendlijnen worden niet in `applyG()` getekend maar aangemeld bij `sparkVraag()`; `sparkTeken()` tekent gebundeld, hoogstens elke `SPARK_MS`, alleen wat in beeld is. Een oude voorkeur full/numbers/dots wordt via `PID_VIEW_OUD` Overzicht. Test: `test-overzicht.js` incl. `slimTempSchaal()`, `slimBeweegt()`, `slimMeterSchaal()`/`slimPiek()` (de tellerplaat) en `plPidViewHerstel()` — de enige plek die bepaalt waarin de live view start |
| 11a | `pidlane-visueel.js` | 36 | **Slim visueel**, de vijfde weergave: één vaste meter (toerental, snelheid; daaronder drie rijen met een liggend balkje — koelwater, gaspedaal, brandstof; onderboog olie → laaddruk, met het getal onder de cirkel, en zonder die twee geen onderboog) en een meldingenvak eronder dat `PLRun.staat()` en de bevindingen leest: één chip per lopende module op een rail, bevindingen als kaart. Boven de meter twee lampjes: links de motor uit `PLAandrijving` met de belasting 0104, rechts de accu — spanning 0142, op een hybride dubbel met het accupercentage 015B (#371). Rechtsonder het autootje van `PLBanden.mini()`. Boven de naaf het embleem; een diesel krijgt schaal 0–6000. Zet `body.pl-visueel`, waarmee `pidlane.css` de monitor- en recorderpil, de waakstrook, de aandrijfbalk en de knoppen Opnemen en Bewaken verbergt. De wijzerplaat is een vaste tekening uit `G`, de meetwaarden sturen via `stand()` alleen hoek, vulling en tekst. Stuurt een pedaal of laaddruk die op deze auto trager meet dan 800 ms naar de volgende kandidaat, en remt via `remt()` in `pidPollInterval()` de snelle PIDs die niet op de meter staan. **Trekmodus** (27-09): bij een lopende Caravanrit of rijsituatie caravan/beladen (`trekAan()`) een strook tegels (`TREK`: koelwater met `koelTrend()`, olie, belasting, inlaatlucht, verbruik, laaddruk); die PIDs worden niet geremd. Geen knop en geen snelkoppeling. In het midden de versnelling uit `PLGear.waarde()` (`gearBij()`), met het embleem als terugval; de rijen via `rij()` en `staafDeel()`. `zorgPids()`/`nodigePids()` zet bij elke opbouw de sensoren van de meter aan via `pidToevoegen()`, niet handmatig en nooit wat verborgen is. Laadt direct na `pidlane-pids.js` |
| 11b0 | `pidlane-werkgebied.js` | 7 | `PLWerkgebied` — **waar de motor draait** (22-11-2026), voor het profiel **Klassiek** van Slim visueel (een oude auto met weinig sensoren: strook snelheid/versnelling/toeren met last en gas, temperatuurbalken alleen voor wat de auto geeft). Puur: `cel()` (raster `NX`×`NY` van toeren × last), `voeg(m, s, t)` (tijd tussen metingen, hooguit `DT_MAX`; na `PAUZE_MS` een nieuw model), `gebied()`, `trimPerGebied()` (kort+lang, alleen met koelwater ≥ `WARM`: closed loop), `trimOordeel()` (arm bij stationair = valse lucht, bij zware last = toevoer, overal = meting), `o2Oordeel()` (0114 op het bereik in `O2_VENSTER`, niet op frequentie: een oude adapter meet te traag). Met toestand: `voed(rol, v, nu)` vanuit `PLVisProfiel.bij()` — alleen een PID uit de eigen keten, nooit een met de hand gekozen sensor — en `live()`. Geen bus-I/O, geen opslag. Laadt vóór `pidlane-visprofiel.js`. Tests: `test-werkgebied.js`, §12 van `test-visprofiel.js`, `bproef-lagen.js` |
| 11b0 | `pidlane-rontgen.js` | 50 | `PLRontgen` — **Röntgen, de motor in 3D** (30-12-2026). WebGL zonder bibliotheek; de onderdelen worden in code gemaakt (`vormen()`). Puur: `motorbouw()` (rij, V of boxer uit naam, merk en aantal cilinders), `fase()`, `kleplift()`, `vuur()`, `spuit()`, `toestand()`, `katGloei()`, `mengsel()`, `brandstofBar()`, `foutCilinders()`, `uitzetbaar()`, `rustig()` en `uitzetKandidaat()` (cilinders uitzetten: een schatting, aan met `cilinderuit` in het voertuigprofiel). De uitlaat met katalysator en twee sondes ligt liggend rechts van het blok en staand eronder (`uitlaatPlek()`). `beeld()` tekent en geeft terug waar de wijslijnen van `tekenRontgen()` (11b1) naartoe gaan. Onder 40 beelden per seconde vervallen gloed en spiegeling. `stop()` geeft de WebGL-context terug. Het cilinderaantal komt uit de motortekst, die `rdwNaarProfiel()` uit het RDW aanvult. Geen bus-I/O |
| 11b1 | `pidlane-visbeeld.js` | 27 | `PLVisBeeld` — **Analoog, Vermogen, Ritlandschap en Rust** (30-12-2026), één canvas per weergave (stijl `beeld` in `PROFIELEN`). Analoog kiest een witte of donkere ring op de zonnestand (`isDag()`, midden van Nederland, geen locatie). `voed()` houdt elke seconde het ritmodel bij, ook als de weergave dicht is: punten van 50 m met verbruik (CA03) en helling (`PLTelemetrie.hellingVast()`), alleen in het geheugen. Is ≥60% van de laatste 2 km gemeten, dan is het reliëf de weg (`reliefModus()`), anders het verbruik. Het Ritlandschap tekent die weg als lint (`lint()`) op een doorzichtig doek boven de achtergrond van `PLHyperlane` (`wek()` herkent hem aan `.vhl-vorm`). Met een caravan of volle auto geeft `trekBij()` het model van het trekpaneel door (`PLVisBeeld.trek()`), en staat het rijadvies (`trekAdvies()`) onder de helling. `ruimte()` meet lampjes en knoppen zodat de tekst ertussen blijft. Geen bus-I/O. Laadt vóór 11b. Test: `test-visbeeld.js`, `bproef-visbeeld.js` |
| 11b | `pidlane-visprofiel.js` | 20 | `PLVisProfiel` — **de weergaven van Slim visueel** (02-10-2026). Sinds 30-12-2026 staan er acht in het rondje (`RONDE`: basis, hyperlane, rontgen, analoog, vermogen, landschap, rust, klassiek); `ronde(motor)` laat vermogen weg bij een benzine of diesel en rontgen bij een EV; temp, emissie, verbruik, motor en telemetrie zijn verborgen, `lees()` stuurt een oude keuze naar de opvolger. De profielen: basis (de meter van 11a, ongewijzigd), temperatuur (glas: thermometerbuizen), emissie (licht: lambda rond 1,00, trims vanuit het midden), verbruik (digitaal: LCD met segmentbalken), motor (neon: ringen voor toeren, belasting, gasklep). Kent de profielen (`PROFIELEN`), kiest per plek de eerste bruikbare PID (`indeling(id, mag, motor)`, puur; een plek met `diesel:{…}` krijgt op een diesel andere sensoren via `plekkenVan()`, #393), tekent het vak (`html()`) en zet één waarde (`bij()`, altijd begrensd via `deel()`). Het kader (lampjes, meldingen, trekstrook), het aanzetten van sensoren (`nodigePids(…, extra)`), het remmen en "oud" blijven in 11a; de knop **Volgende** boven het vak (`PLVisueel.volgende()`) wisselt rond, de keuze staat in `pl_vis_profiel`. Laadt direct vóór `pidlane-visueel.js`. Geen bus-I/O. Test: `test-visprofiel.js` Sinds 06-10 vult een plek zichzelf in met een eigen sensor waarvan de naam past (`zoek` op de plek, `ketenVan()`), en kun je hem met de hand kiezen: tikken opent `PLVisueel.kiesPlek()`, de keuze staat in localStorage `pl_vis_keuze` (`keuzes()`/`zetKeuze()`) en gaat vóór de keten; een andere grootheid krijgt zijn eigen naam en schaal (`vervang`, `voorInd()`). Een keuze of naamtreffer staat nooit dubbel. Telemetrie heeft Nulstellen op het scherm (`nulstellen()`). Proef: `bproef-visplek.js` |
| 11c | `pidlane-rondgang.js` | 19 | `PLRond` — **Slim als rondgang** (15-10-2026). Slim heeft twee standen (`pl_slim_modus`): de rondgang (standaard) en Mijn dashboard (`PLDash`, `pidlane-dashboard.js`). De rondgang toont de kop (`KOP`: snelheid, toerental) plus één pagina (`DIAS`, elk met een `cat` uit `CATS`; een categorie heeft er één of meer, het vinkje gaat per categorie) tegelijk en wisselt elke `pl_rond_ms` (5–30 s, standaard 10). Puur: `indeling(motor, o)` (keten per tegel, aanvullen uit `activePIDs` per `ovzCat` op de laatste pagina van de categorie, één tegel gaat bij de vorige dia, meer dan `MAX_PER_DIA` wordt gesplitst, vinkjes in `pl_rond_uit`), `tik()`/`stap()`/`voortgang()` (de klok; met de hand blijft een dia `HOLD_MS` staan), `alarmDia()` (rood = springen en vasthouden). Tekenen doet PLRond zelf (`bouw(g)`, `bij(pid, val)`; PLDash geeft in de rondgang alleen door): de kop klein op één regel met ⏸, ⚙ en de afteller, daaronder per dia panelen uit `groepen()` — `held` (groot getal met lijn), `staaf` (tellerplaat), `mid` (balk vanuit het midden, `midVulling()`), `meter` (boog), `rij` (band uit `ovzBand`); een losse staaf of mid wordt een rij; `remt(pid)` in `pidPollInterval()` zet de snelle sensoren (klasse ≤ `SNEL_MS`, zoals Visueel) van de andere dia's op `REM_MS` (2 s), de volgende dia `VOOR_MS` vóór de wissel niet; een sensor op de dia in beeld remt nooit. **Eén scherm per dia** (17-10-2026): met `o.vullen` krijgt een dia onder `VUL_TOT` (6) tegels verwante sensoren uit `VERWANT` als rij (`vul:true`, mag elders ook staan, eerst wat nergens staat, nooit de kop); `pasIn()` meet na het tekenen of de dia boven `#plNav` past en zet anders `dicht1` (kleiner) en `dicht2` (rijen in twee kolommen, held met lijn ernaast) — niet splitsen. Een dia toont alleen sensoren die aan staan; `zorgPids()` zet alleen de kop aan, `alleAan()` (⚙ → Zet ze aan, of de knop `#rondMist` onderaan een pagina met `nogUit(cat)`) de rest van wat de auto voor de rondgang heeft (`nogUit()`) — een stille aanvulling overschreef de vaste selectie uit Mijn voertuigen. Pauze wordt niet onthouden. ⚙-blad ook via Mijn voorkeuren (`#kbRondgang`). Laadt direct na `pidlane-dashboard.js`. Tests: `test-rondgang.js`, `bproef-rondgang.js` |
| 11c2 | `pidlane-vispaneel.js` | 14 | `PLVisPaneel` — **de panelen onder Slim visueel** (19-11-2026). Puur: `trekModel()`/`trekHtml()` (helling als weg uit TL01 of de OBD-schatting, schakelrad uit `caravanSchakel()`, belastingsboog met `zwaarAandeel()` over 5 min, temperatuurbalken met trend, coachtip via `tipVan()`) en `ritModel()`/`ritHtml()` (ring met één segment per `PLWatch.tests`, staat uit `_dekking`; MIL en teller uit `PLMon.prev`). `pidlane-visueel.js` leest de bronnen (`trekInvoer()`, `ritMonBij()`) en tekent in `.vis-onder`; het schakeladvies staat pas na 3 s (`schakelStabiel()`). Een nieuwe bevinding popt daar als balk (`popBij()`, `popKies()`) in plaats van een kaart in het vak. Laadt vóór `pidlane-visthema.js`. Tests: `test-vispaneel.js`, `test-visueel.js`, `bproef-visueel.js` |
| 11d | `pidlane-visthema.js` | 8 | `PLVisThema` — **Slim visueel op het volle scherm, met thema** (18-10-2026). De knop ⛶ boven de meter zet `body.pl-vis-vol` (`aan()`/`uit()`); `pidlane.css` maakt de `.vis` dan schermvullend (`--z-modal`). Het thema (`THEMAS`: standaard, neon, spectrum, chroom, carbon, nacht; localStorage `pl_vis_thema`) staat als `data-vthema` op `.vis`, sinds 20-10-2026 ook in de gewone weergave (`themaVoor(gekozen)`; 🎨 staat er ook buiten het volle scherm, Standaard is de gewone meter). Een thema is CSS plus de verlopen in `<defs class="vt-defs">` die `pas()` in de meter zet; `PLVisueel.bouw()` roept `pas()` na elke opbouw, `stop()` sluit het volle scherm. Bij openen en bij een themawissel zwaait de naald één keer vol uit (`vt-sweep`). Het ✕ heet "Sluit volledig scherm", zodat de terugknop hem vindt. Geen bus-I/O. Laadt direct vóór `pidlane-visueel.js`. Tests: `test-visthema.js`, `bproef-visthema.js` |
| 11d2 | `pidlane-viskaart.js` | 9 | `PLVisKaart` — **het Kaartvak** (28-12-2026): op het volle scherm, staand en in Basis, Rust en Analoog (`kan()`) houdt een kader een plek vrij voor het zwevende venster van Google Maps. `maat()` (puur) rekent het gat uit een gemeten schermafdruk; kant en maat staan in `pl_vis_kaart`. `actief()` stuurt `volPas()` (meter berekend passend) en laat `PLWenk` zwijgen. Android laat de app dat venster niet zien of verplaatsen: de gebruiker sleept het er zelf in. Tests: `test-viskaart.js`, `bproef-viskaart.js` |
| 11d1 | `pidlane-wenk.js` | 11 | `PLWenk` — **tips over gebaren die je niet ziet** (27-12-2026): vegen, tikken op een getal, telefoon draaien. Lijst `WENKEN`; `kies(stand, geheugen, gehad)` is puur. Eén tegelijk, nooit tijdens het rijden, hooguit drie keer, weg zodra je het gebaar doet (`geleerd(id)` of de selector `leer`). Opslag `pl_wenken`. Tests: `test-wenk.js`, `bproef-wenk.js` |
| 11d2 | `pidlane-wow.js` | 6 | `PLWow` — **vier eenmalige momenten** (26-12-2026): verbonden (Home, wacht tot er niets overheen ligt), uitslag (elke `.fc-ring` met een oordeel), meter (één zwaai per verbinding, niet tijdens rijden) en rit. JS bepaalt alleen wanneer (`data-wow`), de beweging staat in `pidlane-wow.css`, geladen ná `pidlane-stijl.css`. Nooit eindeloos, niets bij minder beweging. |
| 11e | `pidlane-hyperlane.js` | 18 | `PLHyperlane` — **Hyperlane, de blikvanger van Slim visueel** (27-10-2026). Het zevende profiel (`hyperlane`, stijl `hyper` in `PROFIELEN`): een neon-tunnel in WebGL (één fragment-shader, CSS-verloop als er geen WebGL is), toeren en snelheid als canvasringen in CSS-3D die meekantelen met `deviceorientation`, versnelling uit `PLGear`, schakellampjes (`leds()`), modus (`modus()`), 0–100 vanuit stilstand (`nul100()`). De kleur volgt `stemming(toeren, rood, gas)` via `kleur()`. Sinds de tweede ronde (27-10) kiest `scene()` één scène met vaste voorrang — alarm › begrenzer › remmen › launch › koud › stil › cruise › rijden — die via `data-scene` en shader-uniforms (B remmen, K koud, A alarm, F warp, W golf bij opschakelen, D dimmen 's nachts en ademen in stilstand) het beeld kleurt; zij-G uit TL04 laat het verdwijnpunt meeleunen. Vierde ronde: scorebord bij stilstand (`ritBij()`/`scorebord()`, de rit leeft buiten de lus en begint opnieuw na 15 min zonder meting), tanklichtbalk (012F, CA09, CA03; `tankStand()`), power-up bij het starten (0142, `accuStart()`), G-spoor in de shader (`gSpoor()`, 24 punten) en merkthema's (`merkThema()` uit `vehicleInfo.merk`: palet en woordmerk, geen logo's). Het midden is sinds 27-10 (later) niet meer de versnelling maar het hoofdgetal van `held(scène, …)`: verbruik nu, acceleratie of vertraging in g, 0–100-timer, koelwater of klok; de versnelling is een klein label naast de modus; met `.vhl-midden` of een tik op het getal (`pl_hl_midden`, `middenHeld()`) staat de versnelling groot in het midden. **De schil** (28-10-2026): profielen met een stijl in `PLVisProfiel.SCHIL` (alle behalve hyper) krijgen `.vhl-schil` met de canvas en het knopje; dezelfde lus draait erop (`wek()` zoekt `.vpf-hyper, .vhl-schil`) en `PLVisProfiel.bij()` voedt hem via `PLHyperlane.voed()`/`voedRol()` met toeren, snelheid, gas en koelwater, ook als die niet op het scherm staan. De lampjes zijn glazen chips. De basismeter krijgt de schil op de hele `.vis` (`.vhl-basis`, eigen CSS zodat het vak en de banden hun plek houden) en wordt gevoed vanuit `PLVisueel.bij()`; zijn thema vervalt (`data-vthema` standaard), het palet is overal verborgen. Achtergrond (`VORMEN`, knopje `.vhl-vorm`, localStorage `pl_hl_vorm`): aurora/hartslag/pulsen/sterren met Auto (`actieveVorm()`: tunnel onder 10 km/h), stil, tunnel; één shader met gewichten VT/VA/VH/VP/VS. Een zelfgekozen sensor (`ind.vervang`) geeft label, eenheid en ringschaal (`ringSchaal()`); `zet(…, vervangen)` houdt hem uit de logica (`echt()`). Het vak (HTML met de id's `vpf-p-*`/`vpf-w-*`) tekent `htmlHyper()` in `pidlane-visprofiel.js`, zoals elk profiel. Plekken van soort `hyper` tekent `PLVisProfiel.bij()` niet zelf: hij geeft de waarde aan `zet()`, de lus vlakt af en tekent op 60 fps. `PLVisueel.bouw()` roept `wek()` na elke opbouw; de lus stopt zelf als het vak weg of verborgen is. Geen bus-I/O. Laadt direct vóór `pidlane-visprofiel.js`. Tests: `test-hyperlane.js`, `bproef-hyperlane.js` **Rustig midden** (30-10-2026): `heldRustig()` houdt het getal van `held()` minstens `HELD_MIN_S` vast (alarm en 0–100 direct; `heldWaarde()` = null wisselt meteen), `gearRustig()` houdt in de stand Versnelling alleen een onbekende vast (een andere versnelling staat er sinds 31-10 meteen; PLGear wacht al); vanaf `VOLGAS` geen verbruik. **Schakellampjes** (31-10-2026): `leds(toeren, punt)` loopt vanaf `LED_VAN` naar `schakelDoel()` — het ecopunt uit `PLBerekend.schakelPunt()`, of `RACE_FRAC` van de rode streep bij vol gas, belasting > `SCHAKEL.maxBelasting` of zonder hogere versnelling — en knippert daar; `pijlOp()` zet `.vhl-pijl` (▲) naast de versnelling, niet in de hoogste. **De cockpit** (02-11-2026): op een tablet liggend (`cockpitMaat()`, ≥ 800×540, dezelfde maten als de `@media` in pidlane.css) in volledig scherm tekent `cockpitBij()` G-cirkel, gas/rem (`remDeel()`, zonder sensor `remGeschat()`), temperatuurbalken (`tempStand()`), het neon-autootje (CSS-3D, `--vhl-hel`/`--vhl-kan`), de grafiek (`grafBij()`), binnenbogen in de ringen (`binnenbogen()`), de waarschuwingsrand (`waarschuwing()`), tik = groot (`grootNa()`) en zuinig (`zuinig()`). Het vak komt uit `PLVisProfiel.cockpitHtml()`; plekken met `cockpit:true` (rem, kat, atf, boost, gx, gy, helling, kanteling) vraagt `plekkenVan()` alleen op een tablet, en daar ook de plekken van alle standen. Draaien herbouwt via `PLVisueel.herbouwKeuze()`. Test: `test-cockpit.js`, proef: `bproef-cockpit.js` |
| 12 | `pidlane-correlatie.js` | 8 | deterministische PID-correlatie-engine + de bevindingenbalk: hoogstens `BEV_MAX` (2) in beeld, de rest in een venster, aan/uit via ☰ — de AI krijgt via `correlationLines()` altijd alles |
| 13 | `pidlane-totalcheck.js` | 60 | **Totaalcheck in twee delen** (20-10-2026): `runTotalCheck()` meet stilstaand (verzamelscherm `normaal`, daarna `PLFoutcodes.leesStil()`), `runTotalCheckRij()` rijdend (niveau `rit`, `rijtest:false`, `maxMs` 15 min — geen ritfases). De kern `PLTotaal` (puur, tussen de ankers `PLTotaal kern begin/eind`): `deelHist()` splitst de reeksen op de snelheid van dat moment (`MEET_RIJ_KMH`, `MEET_RIJ_GAT_MS`), `categorieen()` geeft per categorie het ergste oordeel en `focus` alleen bij afwijkend/let op, `focusPlan()` de sensoren voor de focusmeting (`tcFocus`, rijdend als de afwijking alleen rijdend zat), `promptBlok()` beide delen voor `runCheckAI()` — niet gemeten heet niet gemeten. Geen vragenlijst meer. Tests: `test-totaalcheck.js`, blok 5. Daarnaast de **systeemtest** (`startBasicCheck`): een checklist waarin elke test uit `BSC_TESTS` meet zodra zijn situatie (`sit`, zie `BSC_SIT`) zich voordoet |
| 14 | `pidlane-diagnose.js` | 20 | Smart Diagnose + klacht-gestuurde PID-focus |
| 15 | `pidlane-graph.js` | 14 | grafiektabblad: hoogstens drie sensoren, elk een eigen baan met eigen as en normaalband, hertekend op een eigen klok (`_grTik`); DTC-scanstatus |
| 16 | `pidlane-fuel.js` | 74 | brandstofanalyse, `apiFetch` (alle AI-calls), modelkeuze/kosten; `AI_LICHT` (Haiku) voor korte vragen zonder meetdata, de rest op Sonnet |
| 17 | `pidlane-btflow.js` | 42 | Bluetooth-verbindingsflow (multi-step) + diagnostieklog |
| 18 | `pidlane-bt.js` | 84 | **transportlaag**: BLE, SPP, Web Serial, batch-polling, protocolinit. Bevat de **ELM-poort**: tijdens een (her)initialisatie weigeren `sendCmd`/`sendBT` al het overige verkeer — hard, niet adviserend zoals `PLBus`. Zie §11, opgelost 15-08. Sinds 28-09 (#302) komt een SPP-antwoord per `onRead`-event binnen (`startNotifications` met `'>'`, `_sppVraagEvent()`), per socket aangezet (`_sppNieuweSocket()` na elke `spp.connect`); na drie time-outs op rij, een weigering van de plugin of `pl_spp_poll = 1` valt hij terug op de oude 50 ms-polling. `plSppModus()` zegt welke van de twee er draait. Sinds 03-10 (#388) ook **`PLVerbind`**, het verbindprofiel: de koude poort (`koudePoort()`, direct na `ATSP<id>` en vóór het VIN) meet ATST (2× de op één na traagste rondrit, geklemd 0x0C…0xFF) en de startgrootte van de groep; `noteAntwoord()` stuurt de ATST tijdens de rit bij; `naVin()`/`bewaar()` houden hem per VIN in het voertuigprofiel (veld `verbind`); `oogst()` stuurt één record per verbinding naar `/verbind/profiel`. Met de hand: `zetHand()`, `zetProtocol()`, `handWis()` (#394). Ontwerp: `PIDLANE-VERBINDPROFIEL.md` **`PLBasis`** (31-12-2026): de basisstand voor BLE-adapters — ATZ, vast 200 ms, één standaardsensor per vraag, pauze, geen bijsturing — en de CAN ERROR-teller per stand. **`PLRoute`** (31-12-2026): de schakelaar Bluetooth-ingang (Android-Vlink of IOS-Vlink) op Android; `kiesKlassiek()` houdt de BLE-ingang uit gewone Bluetooth |
| 19 | `pidlane-voertuigdata.js` | 15 | voertuigdata-merge: VIN-WMI + NHTSA + RDW. **Aandrijfvorm** (07-11-2026): `aandrijfUitRdw(rijen, merk)` (puur) leest de 8ys7-d773-rijen → `vehicleInfo.aandrijving` = `{vorm, bron, klasse, kwElektrisch, kwMotor}`, vorm `verbranding`/`mild`/`vol`/`plugin`/`serieel`/`elektrisch`. Brandstof en aandrijfvorm zijn twee assen: een mild hybride (≤ 15 kW elektrisch) heet benzine/diesel. PLKenmerk maakt er `mild_hybride`, `plugin`, `serieel` en `vorm` van; PLAandrijving (`ZEILEN`, serieel-woorden, `rit()`), PLGear, `assessPidQuality` en PLSamenhang (`laden`) lezen die. Test: `test-aandrijfvorm.js` |
| 20 | `pidlane-rijsituatie.js` | 44 | rijsituatie/bijzonderheden — context voor de AI |
| 22 | `pidlane-diagbundel.js` | 17 | diagnosebundel: ruwe TX/RX mét parser-uitkomst |
| 22b | `pidlane-busgate.js` | 6 | `PLBusGate` — **de bus-poort**: één ladder `adapter → ecu → betrouwbaar` voor "leeft de bus, mag ik hier een oordeel op bouwen". Vereist `PLBus` uit `pidlane-data.js` |
| 22c | `pidlane-contact.js` | 10 | `PLContact` — **contact uit is geen storing** (#487, 13-10-2026). `noteAntwoord(cmd, raw)` uit `trackBtQuality()`: zes antwoorden zonder 41-payload over ≥ `minMs`, op verzoeken met een PID die kort geleden nog antwoordde (`_plKortGeledenOk`), maken `stil()`. Bij het eerste stille antwoord vraagt hij `plStilteStand()` (pidlane-plload.js) en bij het oordeel zet `plStilteTerug()` groep, multi-PID, pollbudget, NO DATA-reeksen en via `PLVerbind.stTerug()` de ATST terug. Zolang `stil()`: `batchDip`, `markPidNoData`, `PLLoad.tick` en `PLVerbind.noteAntwoord` doen niets, de poll-lus vraagt elke `hartslagMs` alleen 010C, en de kwaliteitswaarschuwing zwijgt. Oordeel uit de laatste 010C/010D: `contact_uit`, `storing` of `onbekend`; melding plus `logToSheets('contact')`. Een leeg antwoord telt niet (dat is de adapter). Laadt direct na `pidlane-busgate.js`. Tests: `test-contact.js`, blok 5 **Herstel** (31-12-2026): is de accuspanning (ATRV) ≥ 13,2 V, dan loopt de motor en is het de adapter; `maakHerstel()` vraagt 0100, zet het protocol opnieuw op en verbindt als laatste opnieuw |
| 22c1 | `pidlane-rustig.js` | 10 | `PLRustig` — **de rustige stand voor een Vgate** (31-12-2026). `PLBasis` (pidlane-bt.js) beslist of hij geldt (`wil(naam)`, `actief()`), deze module wat dat betekent. `ronde()` kiest hoogstens zes vragen per pollronde; staat Slim visueel in beeld en loopt er geen meting (`vlot()`), dan gaan toerental en snelheid daarin twee keer mee (01-01-2027), `cadans(pid)` zegt hoe vaak een sensor echt aan de beurt komt (via `PLSched.interval`), `adapterfout()` houdt een fout van de adapter weg bij het oordeel over de sensor, `onrust()` en `bevestigd()` houden meldingen tegen, en `reden()`/`aiBlok()`/`aiRegel()` vertellen PLAanlevering wat deze adapter levert. Tests: `test-rustig.js`, `test-basisstand.js`, `bproef-ble.js` |
| 22d | `pidlane-aanlevering.js` | 25 | `PLAanlevering` — **wat de AI over de MEETKWALITEIT hoort** (#188). Eén blok aan de systeemprompt via `apiFetch`: de vraag, het meetvenster, de dekking (welke sensoren nodig waren, welke ontbreken en waaróm), de onderbrekingen mét hun naam (telefoon of bus, via `plGatDuiding()`), het `DATAKWALITEIT`-blok en de weegregels. Leest alles bij de aanroep uit `PLRit`/`PLAchtergrond`/`buildQualityReport`; velt zelf geen enkel oordeel dat elders al staat. Tests: `test-aanlevering.js`, blok 5 |
| 22c | `pidlane-bedrading.js` | 1 | **bedradingscontrole** — lijst van functies die modules van elkaar verwachten + controle of ze bestaan. **Moet als laatste script geladen worden.** Zie §19 |
| 22f | `pidlane-testrun.js` | 1 | **de testrun** — één admin-knop die de app in vier blokken nameet (bedrading, schermen, PID-sweep over álles, bus en regelkringen) en één logboek oplevert. Overschrijft de PID-selectie tijdelijk en herstelt die in een `finally` én na een crash. Vervangt busdiagnose, zelftest, opdracht, diagnosebundel-UI, logscherm en copiloot |
| 22g | `pidlane-export.js` | 1 | **opslaan** — `plOpslaan()` vraagt eerst tekst of PDF en maakt in beide gevallen hetzelfde bestand. **Eerst de keuring** (`plKeurExport`, 29-10-2026): NaN, undefined, `[object …]`, een lege meetwaarde of een grens X–X geeft geen bestand maar een melding; `ruw: true` (testrun, logboek, losse txt) keurt alleen op leegte; `PLRapport.pdf` keurt zijn model ook. De PDF: blauwe kopband, voertuigblok, paginanummers; een tekst met `=== KOPPEN ===` wordt opgemaakt (kopjes, gekleurde `[label]`s, `+`/`-` als bewijs, OBD-grens onderaan), anders monospace met statuskleuren. Alle PDF-tekst gaat door `plPdfTekst()` (WinAnsi). Test: `test-export.js` |
| 23 | `pidlane-plload.js` | 22 | `PLLoad` — automatische busbelastingsregeling (AIMD). Sinds 28-09 ook `PLAntwoordtal` (#302): leert per groepsverzoek het aantal frames (`plFrames()`) en stuurt dat als antwoordcijfer mee, zodat de ELM zijn geleerde ATAT-wachttijd overslaat; `stand()` voor blok 5. Sinds 30-09 geen vaste tik van 100 ms meer: `_pollWacht()` plant de volgende ronde op de eerste PID die aan de beurt is (4–100 ms), `stopPoll()` stopt de keten ook midden in een ronde; wie de pollus bezig treft wacht via `withBusOfNiets()` in de rij (`test-pollritme.js`) |
| 25 | `pidlane-demo.js` | 30 | demomodus met gesimuleerde data. Sinds 29-09 **de zandbak** (`PLDemo`): tussen `plDemoAan()` en `plDemoStop()` gaat `localStorage` naar een laag in het geheugen (behalve `DOORLAAT`: de sessie van wie inlogt), weigert `plFetch()` wat iets bewaart of kost (`netBesluit()`: de AI, tegoed, referentiemetingen, de applog `/airtable/log` (#360), en op `/klant/platform` alles behalve `LEES_ACTIES`), geeft `apiFetch()` een voorbeeldrapport (`aiVoorbeeld()`), weigert `plBewaarBestand()` en draagt een rapport in het overzicht `demo`. **Beheerdersdemo** (#409, 06-10-2026): demo én `isAdmin()` = `PLDemo.volledig()`; dan gaan de AI (`WEIGER`-regel met `beheer:true`) en bestanden wél door, referentiedata, applog, tegoed, platform-schrijven en de opslaglaag blijven dicht. De laag vangt alleen zolang `demoMode` aan staat. De kiezer (`openDemoCarChooser()`) biedt eerst je eigen voertuigen uit Mijn voertuigen (`_demoEigenAutos()`), en elke demo-auto krijgt de sensoren bij zijn brandstof (`demoPIDsForFuel()`). Een demo zonder login eindigt op het loginscherm. Tests: `test-demozandbak.js`, `test-demoopslag.js`, `bproef-demozandbak.js` |
| 26 | `pidlane-uihelpers.js` | 18 | kebabmenu, overlays, toasts, topbalkstatus — `updateTopbarStatus()`/`updateSysDot()`, zie de topbar-paragraaf in §4 |
| 27 | `pidlane-motortype.js` | 26 | motortype-splitsing poll-scheduler, `autoExpertAsk`, `wizRdwLookup`. `autoKennisVoorMerk(merk, brandstof, auto)` filtert `AUTO_KENNIS` sinds 14-10 (#491) ook op `auto = { cc, jaar }`: een zwak punt kan `{ t, bs, cc, jaar, motor }` zijn; onbekende cc of jaar geeft "(bij sommige motoren)" in plaats van verbergen (test: `test-autokennis.js`). Ook `download()` — de enige uitgang voor elk exportbestand: mét verbinding rechtstreeks naar `Documenten/PidLane/` (#132), zonder verbinding via de deelkaart. Test: `test-opslagroute.js` |
| 28 | `pidlane-theme.js` | 14 | thema, lettertype, zoom, **sessieherstel bij boot**. `plThemaZet('licht'\|'donker')` is de enige plek die het thema zet; de keuze staat in `ns_theme` en de standaard is donker (#141). Proef: `bproef-contrast.js` |
| 29 | `pidlane-neon.js` | 6 | het Neon-dashboard is weg (19-11-2026, Slim visueel toont hetzelfde); wat rest: `hudShortLabel()` (sensornamen kort op betekenis, ook voor Slim en de verberg-strook) en het herverbinden bij terugkeer naar de app (visibilitychange, tot `// ── einde terugkeer ──`). Tests: `test-slimmeweergave.js`, `test-verbergen.js`, `test-terugkeer.js` |
| 30 | `pidlane-rit.js` | 29 | ritanalyse — fases meten, `generateRitRapport()` bouwt het rapport en stuurt het naar de AI. Twee lijsten met elk één betekenis: `ritLogs` draagt de fases (mét `stats`), `ritPauzeLog` de onderbrekingen (mét de fase waarin ze vielen). Elke fase neemt TL01 mee als de telefoon vast zit (#463, buiten `fase.pids` om); `_faseTerrein()` zet bergop/bergaf/heuvelachtig in de duiding. Tests: `test-helling.js`, `test-ritpauze.js`, `test-ritrapport.js`, `bproef-ritrapport.js`, blok 5  De live-weergave (19-11-2026) is een ring met één segment per fase: `ritRingModel()`/`ritRingHtml()` (puur), `ritRingBij()` tekent, `ritFaseStatus` is de uitkomst per fase. Test: `test-ritring.js`. |
| 31a | `pidlane-checkopmaak.js` | 4 | `PLCheck` — één opmaak voor de checkpagina's (19-11-2026): `ov()` (klasse `.plc-ov`, laag 9520), `kop()`, `kaart()`, `tip()`, `knop()` (pri/sec), `stappen()`, `veld()`, `keus()`/`zetKeus()`. Puur op `ov()` na. Laadt vóór koopcheck. Test: `test-checkopmaak.js` |
| 31 | `pidlane-koopcheck.js` | 133 | koopcheck / aankoopkeuring, proefritmodule. De intro's van Onderhoud, Accu & elektrisch, Klaar voor vertrek en Airco/Wintercheck bouwen op `PLCheck` |
| 32 | `pidlane-dossier.js` | 7 | export voertuigdossier |

### Fase 3 — onderaan de body (regel ~2291)

| # | Module | KB | Doet |
|---|---|---|---|
| 32b | `pidlane-voorkennis.js` | 15 | `PLVoorkennis` — **wat de expert weet zodra hij verbindt** (17-10-2026). `bouw(ctx)` is puur: foutcodes en mode 06 worden verdenkingen via de regels van `PLOnderzoek` (`CODEREGELS`, `beoordeelMode06`), merkkennis (`kennisNaarVerdenking`) duwt alleen waar al bewijs is (`KENNIS_DUW`), de rest staat als `bekend`. Plus foutcodes met de geschiedenis uit `PLMon` (aantal, fase, freeze frame), `PLM06.laatste`, `PLWaarneming` en de titels van eerdere rapporten — de tekst pas op verzoek (`rapport(id)`, `request-rapport`). Gaat mee in de vstate van `PLRemote`; `html()` tekent het in `#remVoorkennis`. Laadt ná `pidlane-onderzoek.js`. Test: `test-voorkennis.js` |
| 32c | `pidlane-expertwerk.js` | 14 | `PLExpertWerk` — **de werkplek van de expert op een laptop** (18-10-2026). `isLaptop(omgeving)` is puur: geen Capacitor, geen mobiele user-agent, `pointer:fine` + `hover`, minstens `LAPTOP_BREED` (1024) px; de browser (Chrome/Edge/…) staat erbij maar is geen voorwaarde. localStorage `pl_expertweergave` = auto/aan/uit wint via `actiefVoor()`; de knop `#remWerkKnop` in de kop van `#remExpertOv` wisselt rond. Actief: `#remExpertOv.pl-expertwerk` wordt schermvullend en `toon(vstate, meta)` tekent in `#remWerkplek` vier kaarten — auto, wijkt nu af (`afwijkingen()`: foutcodes van nu, gezakte mode 06, `_pidHealth`), al gedaan (rapporten met Lees, mode 06, waarnemingen, codegeschiedenis), procedures (`procedures(vk, PLOnderzoek, dtcPlan)`, puur: per verdenking en per bekend zwak punt van deze auto de zwaarste meetstappen uit `STAPPEN` (zonder de altijd-eerst-scan) plus `VERDENKINGEN[h].vervolg`, per foutcode het `dtcPlan()`); `#remVoorkennis` verdwijnt dan. Zet de garagemodus één keer per sessie aan (niet voor een klant). `naLogin()` (vanuit `PLRemote.afterLogin`) opent het meekijkvenster na het inloggen. `PLRemote` roept `toon()` bij openen, meta, vstate en verbreken. Geen bus-I/O; alles van de peer door `esc()`. Laadt ná `pidlane-voorkennis.js`. Tests: `test-expertwerk.js`, `bproef-expertwerk.js` |
| 33 | `pidlane-remote.js` | 50 | `PLRemote` — remote-expertsessies, Durable Object, WebSocket-fanout, QR-pairing, vstate. **Toestemming in twee niveaus** (#645, 29-10-2026): `basis` (de meekijkcode: lezen, poll, `request-snelscan`) en `volledig` (opname, analyse, `request-kaart`), gegeven door de klant op `request-toestemming`; de local meldt `toestemming {niveau, blijvend}` en de DO dwingt af (`verzoekNiveau()`/`verzoekToegestaan()` staan in beide bestanden, `test-toestemming.js` houdt ze gelijk). Zonder `blijvend` vervalt volledig bij verbreken. `meta.niveau` null = local van vóór #645, oud gedrag. vstate draagt `scan` (de foutcodecheck) en blijft onder 30 000 tekens (`vstateBinnenGrens`, met `ingekort`); de DO meldt `vstate-rejected` boven 32 KB |
| 34 | `pidlane-caravan.js` | 30 | caravan-rittracker, live brandstofcoach, 10 coachregels met cooldowns. **Geen eigen scherm sinds 19-11-2026**: de rijsituatie caravan start en stopt de rit (`caravanWacht()` elke 2 s, besluit puur in `caravanAutoBesluit()`; met de hand gestopt = niet meteen opnieuw), het beeld is het trekpaneel van Slim visueel (`PLVisPaneel`), de limiet een tik daarin (`caravanLimietWissel()`, `pl_caravan_limiet`). `openCaravan()` zet de rijsituatie aan en opent Slim visueel; `caravanRenderLive()` is alleen nog de haak voor de rijmodus. Test: `test-caravanrit.js`. Terrein (klim/afdaling/vlak) via `caravanTerrein()` (#463): de helling uit `PLTelemetrie.hellingVast()` beslist (2,5°, alleen bij ≤ 1 km/u per s snelheidsverandering), anders `caravanDetectClimb()` op belasting en snelheid; `caravanTerreinBron` telt de seconden per bron voor het rapport. Schakeladvies via `caravanSchakel()` → `PLBerekend.schakelTrek()` (18-11-2026): op een klim met vol gas en wegzakkende snelheid één lager, bergop nooit omhoog; pas na 3 s stabiel. Tests: `test-helling.js`, `test-trekschakel.js` |
| 34b | `pidlane-weten.js` | 22 | `PLWeten` — **"Wat we al weten"** (09-10-2026). De kaart vóór de eerste vraag van een wizardtak: RDW-regels uit `PLZonder.haal()`/`rdwOverzicht()` (welke per tak: `RDW_LABELS`), open terugroepacties (`PLRecall.check`), het dossier (`PLGarage._kern.status` op `actief()`) en de laatste uitlezing (`PLFoutcodes.staat().scan`) — die twee alleen voor je eigen auto, nooit bij handel — en de merkkennis (`autoKennisVoorMerk`). Voor een koper ook proefrittips (`proefritPunten()`, uit `PROEF`) en een eerlijke regel over schadehistorie. `adviesMeting()` geeft rit10 als een zwak punt pas onder belasting boven komt. Puur: `proefritPunten`, `adviesMeting`, `kaart`, `aiPrompt`; `teken(doel, {tak, rol, kent, klaar})` haalt en tekent; alleen het RDW-deel wordt 10 min bewaard, dossier en uitlezing komen vers. "Meer over dit model" vraagt de AI (`apiFetch`, `{meet:false}`), alleen op een tik, gelabeld als niet geverifieerd. Laadt vóór `pidlane-wizard.js`. Tests: `test-weten.js`, `bproef-koopstroom.js`, blok 5 |
| 35 | `pidlane-wizard.js` | 42 | `PLWizard` — vragenboom → meetplan → modules. Een knoop met `weten` toont de kaart van `PLWeten` boven de vraag; `type:'info'` is alleen de kaart (en wordt overgeslagen als hij leeg is); `type:'kenteken'` vraagt het kenteken; `advies:true` zet "aanbevolen" op de meting die de kaart adviseert. Storing (20-10-2026): `storing_wat` (`type:'klacht'`: tegels uit `PLOnderzoek.KLACHTEN`, tekst met live `klachtUitTekst`, foutcodes via `codesUit`, of `algemeen()` = totaalcheck bovenaan het plan) → `storing_wanneer` (`type:'wanneer'`: `PLOnderzoek.WANNEER` + `WANNEER_EXTRA`, meting via `metingUit`, lampje via `lampjeUit`); `_kern` voor test-wizardtakken.js. Handel: rol → kenteken → info → gegevens → tijd. `koopVoorbereiden()` zet kenteken, km, prijs, laatste beurt en de ritduur in de koopcheck, één keer per opdracht (setKoopMode wist de proefrit); een proefrit uit het plan loopt via `startKoopProefrit()`. Tests: `test-wizardtakken.js`, `bproef-koopstroom.js`, `bproef-navigatie.js` |
| 36 | `pidlane-onderdeel.js` | 24 | `PLOnderdeel` — DTC + live data → verdacht component |
| 37 | `pidlane-verify.js` | 13 | `PLVerify` — Laag C, focusverificatie (claimt bus via `window._pollBusy`) |
| 38 | `pidlane-monitor.js` | 18 | `PLMon` — Laag A, passieve foutoogst (mode 0101/07/03/0A/02) Heet in de app *Let op tijdens het rijden*; begint sinds 26-12-2026 vanzelf, een minuut na het verbinden, en stil (`vanzelf`, `stil()`, `pl_letop`). |
| 39 | `pidlane-credits.js` | 34 | `PLCredits` — kostenvenster vóór AI, saldoteller, activatiecode inwisselen |
| 40 | `pidlane-klant.js` | 30 | `PLKlant` — klantregistratie, klantlogin, wachtwoordherstel, "Mijn tokens" |
| 41 | `pidlane-watchers.js` | 20 | `PLWatch` — Laag B, ruwe-signaalwatchers op `pidHist` |
| 41a | `pidlane-gear.js` | 23 | `PLGear` — **versnellingsindicator** in de topbalk (`#plGear`, op de plek van het logo via `body.pl-gear-aan`). Leert per auto de verhouding km/u per 1000 tpm uit stabiele, tijd-uitgelijnde paren 010D/010C in `pidHist` (histogram → pieken = versnellingen); geen bus-I/O. Model in localStorage onder het VIN-pseudoniem, nooit de ruwe VIN (§7). Instellingen via ☰ of een tik op het cijfer. **Bij het voertuig** (27-09): voor een klant koppelt `PLGarage` het voertuig via `koppel()`; het model heet dan `kp_<id>` en gaat via `versnelling_opslaan` naar `kp_voertuig.gear_model`, het profiel geeft `versnellingen` en `transmissie`. De knop **Fout** (`corrigeer(k)`) legt een anker: de verhouding van dat moment is versnelling k, de nummering schuift mee (`model.offset`). `waarde()` voedt de berekende PID CA01. **Snelle weergave** (31-10-2026, `_snel()`): twee verse paren binnen 3% van elkaar en ±4% van een versnelling, boven `neutraalRpm`, tonen meteen; het stabiele venster en `wisselMs` blijven voor het leren en de rest. Uit = alleen niet tonen; hij leert door. Leren uit eerdere data: `histUitRegels()` (opnames van `PLBulk`, die sinds 27-09 per blok de voertuigsleutel dragen) → `leerUitHist(h, bron)`, en per rit `ritHist()` in `kp_rit.extra.gear` → `bouwUitRitten()`. Test: `test-gear.js` |
| 41b | `pidlane-berekend.js` | 22 | `PLBerekend` — **berekende PIDs** (27-09-2026): CA01 versnelling (−1 = R), CA02 brandstofdebiet, CA03 verbruik l/100 km, CA04 laaddruk, CA05/CA14 totale trim B1/B2, CA15 trimverschil, CA06 vermogen, CA07 koppel, CA08 kosten €/u, CA09 bereik (vraagt tankinhoud), CA10 rendement, CA11 schakeladvies (alleen omhoog, nooit terug; `schakelPunt()` geeft het toerental waarop het omslaat, `schakelBron()` versnelling, verhoudingen en diesel — voor de lampjes van Hyperlane), CA12 km sinds roetfilterregeneratie (diesel, 017C/0178), CA13 koelwater − buiten, CA16 omvormerslip (automaat), CA17 kosten deze rit. Literprijs, tankinhoud, verbruik en vermogen komen via `voertuig()` uit Mijn voertuigen. Kiesbaar onder "Berekend" (`plBerekendDefs()` in `buildDiscoveredPIDList`), rekent elke 400 ms uit verse bronwaarden en schrijft via `updPID()`. **Gaat nooit de bus op**: `pidsDueNow()` slaat CA-PIDs over (`plIsBerekend`), `sendCmd()` weigert ze, en ze komen nooit in `supportedPIDs`. Een gekozen berekende PID zet zijn bronnen erbij. Tests: `test-berekend.js`, `bproef-berekend.js` |
| 41c | `pidlane-telemetrie.js` | 7 | `PLTelemetrie` — **telefoonsensoren** (05-10-2026): TL01 helling (+ = neus omhoog), TL02 kanteling (+ = rechts omlaag), uit `deviceorientation` (beta/gamma → omhoog-vector, laagdoorlaat 600 ms; alpha valt eruit, een bocht is geen kanteling). Vergeleken met een nulstand (knop **Nulstellen** in de groepsbalk, `pl_telemetrie_nul`); zonder nulstand de toestelas die het dichtst bij omhoog ligt. Kiesbaar onder "Telemetrie" (`plTelemetrieDefs()`), maar alleen als het toestel een event mét beta/gamma stuurde. Schrijft elke 200 ms via `updPID()` — **alleen als de telefoon vast zit** (06-10-2026, #418: `houder()`, genuld + ≤ 15° van de nulstand + wiebel ≤ 8°/s + 5 s rust); anders alleen `applyG()` met de tegel als `los` (heel dof), dus niets in pidVals/pidHist/rapport/AI. Zwijgt de sensor 2 s, dan geen waarde. `hellingVast()` (#463) geeft de helling aan de caravanrit en de ritanalyse: dezelfde houderpoort, maar los van `activePIDs` (geen tegel nodig), anders `null`. **Gaat nooit de bus op**: dezelfde drie grenzen als 41b (`plIsTelemetrie` in de pollus, `sendCmd()` weigert TL.., nooit in `supportedPIDs`). Tests: `test-telemetrie.js`, `bproef-telemetrie.js` |
| 42 | `pidlane-uitgebreid.js` | 13 | `PLUitgebreid` — fabrikant-PIDs buiten mode 01 (mode 21), `pidCmd()`/`isMode01()`, probe na verbinden. Sinds 27-09 ook `PLEigen`: eigen PIDs per voertuig (alleen 21xx/22xxxx), een formulelezer zonder eval (`formule()`), `zet()` registreert ze in `ALL_PID_DEFS` en de keuzelijst (`plEigenDefs` in `buildDiscoveredPIDList()`), `test()` vraagt er één op, `oordeel()` voor blok 5. Ze gaan niet in `supportedPIDs`; `pidPollInterval()` neemt hun tempo (`interval()`: 1 s, 2 s, 10 s of een minuut; zonder keuze de rest 2 s). Een band zonder keuze staat sinds #396 op `opverzoek`: `opVerzoek()` houdt hem uit `pidsDueNow()` en uit de keuzelijst, en `PLBanden.ververs()` vraagt hem. Een eigen PID met eenheid psi, bar of kPa wordt omgerekend naar de voorkeur `druk` (bar of psi, `PLVoorkeur.druk()`); `herzet()` doet dat opnieuw na een andere keuze. Met een ECU-adres (7xx of 18DAxxF1) gaat de vraag via `vraag()`: ATSH, de vraag, en altijd terug naar 7DF/18DB33F1 — ook de pollus (`plVraagSolo()` in `pidlane-plload.js`). `zoekObdb()` haalt kandidaten uit OBDb (github.com/OBDb, CC BY-SA 4.0; sinds #526, daarvoor een AI-zoektocht met `web_search`): `obdbNamen()` probeert de repo-namen, `obdbKandidaten()` houdt alleen 21/22 op een 7xx-adres met antwoord op +8 en hele bytes binnen A–H, `obdbFormule()` zet `fmt` om naar de eigen notatie. `buurScan()` vraagt een heel blok (22xx00–FF) bij één ECU-adres op, per zestien in het busslot, met `buurScanStop()`; `scanBlokken()` en `antwoordBytes()` zijn puur. De pollus vraagt hoogstens `EIGEN_PER_RONDE` (2) eigen PIDs per ronde (`pidsDueNow()`). `wielRol()`/`wielCodes()` herkennen de vier wielsnelheden uit de ABS-module (#560 methode 1); `PLGarage` geeft ze als `m.wielen` aan `PLConditie.tik()`, die per rit gemeten slip telt (`cd.ts`) |
| 42b | (rol) `isOntwikkelaar()` / `magOntwikkelen()` in `pidlane-auth.js` | — | **Ontwikkelaar** (28-09-2026): een klant met het veld `Ontwikkelaar` in Airtable Klanten (beheer → Klanten → Ontwikkelaar aan, met auditregel) krijgt de ontwikkeltools. Blijft klant: `isAdmin()` blijft false. De vlag komt uit `/klant/mij` (`klantPubliek`). Alle ontwikkelpoorten (testrun, bulk, survey, veldlab, scenario, preview-bron, het menu) vragen `magOntwikkelen()`; beheer blijft admin in de Worker (`/copilot` is op 16-10-2026 weggehaald) |
| 42a | `pidlane-banden.js` | 9 | `PLBanden` — **de vier banden in één venster** (28-09-2026). Welke eigen PID bij welke band komt uit de naam (`PLEigen.bandRol()`); `indeling()` en `stand()` zijn puur. Het oordeel is relatief: 10% onder de mediaan van de vier banden oranje, 20% rood, ouder dan een half uur telt niet. Het lampje rechtsonder bij Slim visueel (`PLVisueel.bandenBij()`) toont het autootje in het klein (`mini()`, per wiel `wielKleuren()`) en opent het venster; `oordeel()` voor blok 5. Sinds #396 vraagt hij de banden zelf, buiten de pollus: `ververs()` vraagt alle druk- en temperatuur-PIDs in één busbeurt (`withBus('banden')`, via `PLEigen.vraag()`). Dat gebeurt bij het openen van het venster, met de knop ↻, en via `eenmaal()` één keer per verbinding als Slim visueel opbouwt. In de sensorlijst staan de acht als één regel "🛞 Banden" (`lijstRegel()`, getekend door `buildPIDList()`). Dat vinkje (`aan()`/`zetAan()`, localStorage `pl_banden_auto`, standaard aan) is geen PID: zolang het aanstaat vraagt `tik()` de banden elke vijf minuten (`AUTO_MS`), alleen als de verbinding klaar is. Laadt direct na `pidlane-uitgebreid.js`. Tests: `test-banden.js`, `bproef-banden.js` |
| 42c | `pidlane-pidzoek.js` | 5 | `PLPidZoek` — **alle sensoren zoeken** (22-10-2026). Het blok 🚀 bovenaan Mijn voertuigen → Sensoren (`tekenPidZoek()` in `pidlane-garage.js`, alleen met knop als de auto verbonden is): de bibliotheek (`pidbib_lijst`, leeg = eerst `obdbBinnenhalen()`), zonder wat al eigen is (`kandidaten()`), elke code één keer via `PLEigen.test()` (`zoek()`), het antwoord gekeurd door `plausibel()` (grenzen per eenheid `GRENS`, alleen FF, −40 °C, 12V buiten 6–17 V). Plausibel = werkt-stem, weigering = werkt-niet-stem. Het overzicht deelt in met `sensGroepen()` (weergave/analyse/dubbel), weergave vooraf aangevinkt tot de vrije plekken op zijn (`voorkeus()`); **Neem N op** bewaart via `_sensBewaar()`. Geen eigen bus-I/O. Test: `test-pidzoek.js` |
| 43 | `pidlane-waakronde.js` | 13 | `PLWaak` — stille achtergrondcontrole van sensoren buiten je selectie; claimt de bus 3 PIDs per 12s, oordeelt per meting, ambient strook |
| 44 | `pidlane-bulk.js` | 27 | `PLBulk` — passieve bulk-datarecorder (IndexedDB). Eerste echte opname 19-08: 101 monsters op 1 Hz, 55 PIDs, geen gaten |
| 45 | `pidlane-recall.js` | 16 | terugroepacties en servicebulletins per voertuig |
| 45c | `pidlane-evdata.js` | 63 | `PLEv` — accu en bereik van een EV: open-ev-data (1289 uitvoeringen, MIT met naamsvermelding) gekoppeld aan het RDW-kenteken; de uitvoering kiest hij op WLTP-verbruik × actieradius (8ys7-d773). In de kenteken-check en het Kenteken-tabblad. Test: `test-evdata.js` |
| 45d | `pidlane-pompprijs.js` | 5 | `PLPompprijs` — de standaardprijs per liter uit de CBS-pompprijs (80416ned, via `/proxy`), 12 uur in localStorage; overschrijft `PLBerekend.PRIJS_STANDAARD` en `PLWijzer._kern.PRIJS`, de getallen in de code blijven de terugval. Test: `test-pompprijs.js` |
| 45b | `pidlane-apk.js` | 10 | `PLApk` — APK-geschiedenis per kenteken (RDW sgfe-77wx + a34c-vvps + hx2c-gt7k): keuringen, gebreken, adviespunten (AC…), wat terugkomt. In de kenteken-check, het Kenteken-tabblad en de koopcheck-prompt (23-10-2026). Test: `test-apk.js` |
| 46 | `pidlane-run.js` | 15 | `PLRun` — de Run-chip in de topbar: één plek waar staat wat er op de achtergrond draait (rit-monitor, bulk-recorder, waakronde, caravan, rit-analyse) en waar het uit kan. Leest de staat bij het tekenen uit de bron; wrapt niets. Caravan en rit-analyse vragen bevestiging bij stoppen. **Let op:** `caravanActive` en `ritActive` staan in script-scope, niet op `window` — zie `test-run.js` |
| 47 | `pidlane-mode06.js` | 16 | mode 06 — testresultaten van de boordmonitors |
| 47b | `pidlane-kmcheck.js` | 26 | `PLKm` — de kilometerstand-check. Vraagt 01A6 en 0131 functioneel, en mode 22 per stuurapparaat met een eigen `ATSH`/`ATCRA` (7E0 PCM, 720 IPC, 726 BCM, 760/7B0 ABS). Kruist de antwoorden op **CAN-adres**, niet op identifier: twee DIDs uit dezelfde doos bevestigen elkaar niet. Zet de adapter in een `finally` terug op 7DF. Vereist `sendCmd` + `withBus`; hangt in `index.html` direct ná `pidlane-mode06.js`. Knop in stap 2 van de koopcheck |
| 47b2 | `pidlane-uds.js` | 15 | `PLUds` — foutcodes van **alle** stuurapparaten (UDS 0x19 02 FF), per adres met `ATSH`/`ATCRA` zoals PLKm; zet de adapter in een `finally` terug op 7DF. Knop 🧩 in het foutcodescherm. Stil adres ≠ geen codes |
| 47b3 | `pidlane-modulecmd.js` | 15 | `PLModuleCmd` (admin, 17-11-2026) — één commando of een bewaard recept naar één stuurapparaat (`ATSH`/`ATCRA`, `finally` terug op 7DF). **De eerste plek die kan schrijven**: elk schrijvend commando (alles behalve een lezende dienst) alleen na één bevestiging met de lijst, bij 0 km/u en 0 tpm (zelf gelezen), en alles in het logboek. Recepten in `localStorage` (`pl_modrecepten`), geen ingebakken recepten |
| 47d | `pidlane-foutcodes.js` | 44 | `PLFoutcodes` — **foutcodes en keuringsstatus in één venster** (#304, 26-09-2026). Sinds 29-09 het venster achter **Check mijn auto**; `open({ auto: true })` (vanuit `PLNav.naVerbinding`) telt bij een schone uitlezing (`magDoor()`) 5 s af naar Live in Slim visueel (#376, 01-10-2026); zelf geopend telt hij bij écht groen (`magTerug()`) 5 s af terug naar het hoofdscherm (10-10-2026, `_st.doorDoel`). `stoplicht()` geeft één oordeel bovenaan (rood/oranje/groen; "niet gelezen" is nooit groen), met drie vervolgstappen; de volledige uitlezing en het wissen staan ingeklapt onder de details (open in de garagemodus). Leest 03, 07 en 0A (ook multiframe; "niet gelezen" is geen "geen codes"), het freeze frame van mode 02 en de readiness per monitor uit 0101, plus 0121/0130/0131/014E. Onder elke code sinds 14-10 een ingeklapt **kostenindicatie en controleplan** (`planHtml()`, uit `dtcInfo().plan` = `dtcPlan()` met `DTC_PLAN` per codefamilie in pidlane-data.js, langste voorvoegsel wint, merkcodes `null`; #503). Bij de readiness staat sinds 07-10 **Mogelijk software, geen kapot onderdeel** als `softwareOorzaken()` (pidlane-data.js) bewijs ziet voor inleren of codering (#426); ook in de bewaartekst. **Wissen** gaat alleen na een verse uitlezing, met motor uit, bij stilstand en niet op afstand; het toerental wordt vlak voor `04` opnieuw gemeten en het antwoord gelezen (`44` / `7F 04 xx` / niets), daarna wordt altijd opnieuw uitgelezen. Staat **naast** het oude DTC-tabblad (`scanDTC`/`clearDTC` in `pidlane-graph.js`), dat nog ongewijzigd is. Alle busverkeer via één `stuur()`, zodat test en demo een nep-ECU geven. Vereist `sendCmd` + `withBus` + `ALL_PID_DEFS`; hangt direct ná `pidlane-kmcheck.js`. Tests: `test-foutcodes.js`, `bproef-foutcodes.js`, blok 5 |
| 47e | `pidlane-onderzoek.js` | 50 | `PLOnderzoek` — **het onderzoek**, in de app *Zoek de oorzaak* (#428, 07-10-2026; naam sinds 26-12-2026). Bij een storing die komt en gaat start de conclusie `openDeepDiag()`. Eén onderzoeker in plaats van een lijst modules: verdenkingen uit de klacht (`KLACHTEN` → `VERDENKINGEN`), daarna steeds de stap uit `STAPPEN` die de meeste open verdenkingen kan scheiden (`volgende()`). Vier soorten stappen: lezen (foutcodes via `PLFoutcodes.leesStil`), mode06 (sinds 13-10-2026: `PLM06.scan()`, overgeslagen in de demo; `beoordeelMode06()` telt missers per cilinder uit MID A2–A9, TID 0B vóór 0C, en weegt de zelftests van kat/sonde/EGR/missers op gezakt, krap of ruim — een telling op 0 is niet krap), meten (eigen leeslus via `withBus('onderzoek')`, met voorwaarde motor uit/aan/warm/rijden en eventueel een opdracht) en vraag. Bewijs `{h, d, t}` draagt altijd de meetwaarde; een code in afwachting weegt 0,6. **Snelle scan** (16-10-2026): de stap `codes` neemt ook een momentopname (`snapPids`) en een trimkaart uit rit/datalog/`pidHist` (`trimKaart()`); `beoordeelScan()` = codes + `beoordeelFreeze` + `beoordeelSnap` (bankverschil) + `beoordeelKaart`. `inzichten(st)` is het blok "Wat de auto al wist". `WANNEER` weegt vooraf mee (hoogstens `VOORAF_MAX`). Oorzakenbord en tijdlijn voor iedereen. `maat(naam)` levert de app-maten `onderzoek-*` voor de meetopdrachten van #534 (#535–#538). Bewijs voor een verdenking buiten spel opent een **nieuwe richting**; `ookToetsen` geeft **samenhang** (accu → laad); alles uitgesloten → één keer `verbreed()`. Stopt bij een bevestiging zonder sterke tweede, of als er niets meer te meten valt. De kern is puur; `draai(st, voer, teken)` is dezelfde lus voor app en test. Demo: een auto met een lek (`demoWaarde`). AI alleen als knop "tweede mening". Ingangen: het plan van "Er is iets mis" (`PLWizard.onderzoek()`) en "Oorzaak laten zoeken" in Check mijn auto. Tests: `test-onderzoek.js`, `bproef-onderzoek.js`, blok 5 |
| 47e2 | `pidlane-samenhang.js` | 17 | `PLSamenhang` — **de meting lezen als een monteur** (#446, 07-10-2026). `tijdlijn()` zet alle sensoren op de momenten van het toerental (`TOL_MS`), `toestandOp()` geeft per moment `uit`/`start`/`stationair_koud`/`stationair_warm`/`stil_gas`/`toeren2500`/`rijden_koud`/`rijden_warm`/`vollast`, met de grenzen van `PLOnderzoek.cfg.grens`; 0103 (bit 2) zegt of de lus gesloten was. `lees(hist, O, ctx)` geeft elke meetstap van het volledig onderzoek (`LEZEN`) alleen de stukken waar zijn voorwaarde gold — ruwe monsters per sensor (`knip()`), uitgelijnd alleen waar een stap sensoren per moment koppelt (laaddruk) — en weegt het bewijs met dezelfde `verwerk()`/`conclusie()`. `looptijd` en `koud` haalt hij uit de meting zelf (`koudGeweekt()`: inlaat- en buitenlucht gelijk bij motor uit). Een lambdasonde die exact stilstaat (`MOET_BEWEGEN`) is een meetvraag, geen bewijs. Wat niet kon staat in `niet` met de reden. `promptBlok()` gaat bovenaan het blok van `PLVerzamel.promptBlok()`; `leesApp()` koppelt aan de app. Laadt ná `pidlane-onderzoek.js`, vóór `pidlane-verzamel.js`. Tests: `test-samenhang.js` (scenario's), `test-verzamel.js`, `bproef-verzamel.js`, blok 5 |
| 47e3 | `pidlane-rapport.js` | 49 | `PLRapport` — **het analyserapport** (#448, 07-10-2026). `model(ctx)` is puur en geeft altijd acht hoofdstukken (autokennis, probleemstelling, staat, plan en testplan, uitvoering met grafieken, hypothesen en bewijs, conclusie en advies, disclaimer en grenzen) en twee bijlagen (meetdata, AI-tekst). Tabellen, stoplichten (`systemen()`, per `cat` van de PID-definitie; zonder data grijs) en grafieken (`grafiekData()`: grenzen dH/wH/wL/dL, toestanden uit `PLSamenhang` als banden) komen uit de meting. De AI levert alleen woorden: `instructie()` vraagt een `<rapport>`-JSON-blok, `leesAI()` leest en normaliseert het, valt anders terug op de bekende koppen; `zonderBlok()` haalt het uit wat het scherm, delen en het archief tonen. `uitApp(r)` haalt de context uit de app (`_lastAIReport.meting` of `versMeting()` = `_plVerzameld` van hooguit `VERS_MS` ervoor, `PLGarage.actief()`, `PLFoutcodes.staat().scan`, `_plRecall`). `pdf(model, jsPDF, {logo})` tekent; `maak()` = alles plus het logo (`icon-192.png`). Aanroeper: `exportAIReportPDF`. Tests: `test-rapport.js`, `bproef-rapport.js`, blok 5 |
| 47e4 | `pidlane-aankooprapport.js` | 47 | `PLAankoop` — **het aankooprapport voor occasionkopers** (21-10-2026). Puur: `invoerCheck()` (per onderdeel compleet/deels/ontbreekt; verplicht zijn kenteken, RDW, verbinding, foutcodes, readiness en tijd), `signalen()` (elk stoplicht uit een regel; vers gewist = 0131 < `CFG.versWisKm` of 0130 < `CFG.versWisWarmups`), `oordeel()` (rood wint altijd; groen/oranje alleen op een complete meting, anders grijs), `model()` in de vorm van `PLRapport.model()` zodat `PLRapport.pdf(mod, JsPDF, {label})` hem tekent. De AI levert via `instructie()`/`metAI()` alleen de samenvatting en kan de kleur niet veranderen. `verzamel()` leest `_koopRdwData`, `_plRecall`, de adapter (03/07/0A, 0101, 0121/0130/0131/01A6, 0904/0906 via de `_sv*`-helpers van het veldlab, binnen `withBus`), daarna `PLM06.scan()` en `PLKm.check()` (die pakken de bus zelf). Geen VIN in het rapport; de plaats typt de koper zelf (de app leest geen locatie, `test-geen-gps.js`). Hangt in `index.html` direct ná `pidlane-rapport.js`. Test: `test-aankooprapport.js` |
| 47e1 | `pidlane-verzamel.js` | 32 | `PLVerzamel` — **het verzamelscherm vóór elke AI-analyse** (#443, 07-10-2026). `meet(opts)` is de meetpoort van §16 als zichtbare meting: zet het profiel aan (fase 1), toont per sensor de waarde, een sparkline en ✓ bij genoeg monsters, en gaat naar de uitslag zodra `plMeetTekort()` en `plKernStatus()` het goedvinden (`fase()`, minstens `MIN_MS` 10 s), na de maximale tijd met `_meetBeperkt`, of op "Nu bekijken". De uitslag zet bovenaan wat opviel; pas daar de vraag aan de AI. `opts.rijtest:false` haalt de knop "Rijtest starten" weg en `opts.maxMs` verlengt de meting (totaalcheck, 20-10-2026). Lost op met `{door, ai, sam, sec, rijSec, bron}` en zet `window._plVerzameld`. **Bronnen**: `opts.bron` (`{naam, hist, sec, rijSec}`) toont meteen de uitslag van een meting die er al is — datalog (`plDatalogBron()`), ritfases (`plRitBron()` in `pidlane-rit.js`), caravanhistorie, klimaatmetingen (`histUit()`); zonder bron neemt hij de rit van zojuist (`RIT_GELDIG_MS`, mits genoeg rijtijd voor het niveau). **Hergebruik**: binnen `MEET_BEVESTIGD_MS` na een uitslag vervalt `MIN_MS`, de poort niet. **Rijtest**: `opts.naRit` komt terug via `naRit()` uit `stopRitAnalyse()`. Het oordeel (`beoordeel()`, `samenvatting()`, `vanBron()`) is puur en gaat over het hele venster: meetfout (`assessPidQuality` onzin) → afwijkend (dH/dL, minstens twee monsters; één is let op) → let op (wH/wL, `PID_LET_OP`) → twijfel. Sinds 21-10-2026 met toestand: `toestandUit(hist)` haalt start/stil/rijdend uit 010C en 010D, en monsters in de toestand van `PID_TOESTAND[pid]` gaan langs hun eigen grens (test: `test-toestandgrens.js`). `promptBlok()` is wat de AI krijgt, `rijSecUit()` de rijtijd voor elke bron. `maat()` levert de app-maten `verzamel-*` voor de meetproef en schrijft per uitslag een logregel. Aanroepers: `runQuickAI` (ook de AI-monteur), `runDiagAI`, `runFuelAnalysis`, `runTotalCheck`, `runOnderhoud`, `runEVCheck`, `runLangeRitTech`, `runDatalogAI`, `runDeepDiag`, `climateVerdict`, `generateCaravanRapport` en het einde van de rit; in de wizard `EIGEN_METING`, en sinds 13-10-2026 ook `PLWizard.draai()`/`start()` voor Systeemtest en Welk onderdeel (`ai:false`, knop "Verder"). Het oude meetscherm (`plVraagMeting`, `plRegistreer`, `plKernTeMager`, `plMeetPoortVraag`) is toen weggehaald (#452); `plKernStatus()` en `MEET_BEVESTIGD_MS` staan nog in `pidlane-fuel.js`. Tests: `test-verzamel.js`, `test-verzamelroutes.js`, `bproef-verzamel.js`, blok 5 |
| 47e1b | `pidlane-logimport.js` | 23 | `PLLogImport` — **een log van buiten inlezen** (16-11-2026). Adminmenu → 📂 Log inlezen (`open()`, alleen `magOntwikkelen()`). De kern (tussen de ankers, puur): `lees(tekst, kent, def)` leest breed (Torque, eigen export, PID-koppen) of lang (Car Scanner `SECONDS;PID;VALUE;UNITS`), rekent eenheden om (`omrekening()`; onbekend = weg met waarschuwing, nooit stil) en leest geen VIN-kolom; `kop()` de scenariokop (`SCENARIO`, `AUTO`, `BASIS`, `SIGNAAL`, `AI MOET`, `AI MAG NIET`). `oordeel(hist, deps)` is het basisoordeel van de app: `PLTotaal.deelHist` + `PLVerzamel.samenvatting` per deel + `PLTotaal.categorieen`, geen eigen grenzen. `prompt()` is wat de AI ziet — samenhang en `PLTotaal.promptBlok`, nooit de verwachting uit de kop. `signaal()` toetst een SIGNAAL tegen die prompt. Na het lezen het verzamelscherm met de log als `bron`, daarna `callAI` met `aanlevering.extern = {naam, voertuig}` (`voertuig()` uit de AUTO-regel): `apiFetch` laat dan alles van de verbonden auto weg, `PLRapport.uitApp` neemt het voertuig uit de log (via `_plVerzameld.extern`) en `registerSessionReport` stuurt het niet naar `PLGarage.rapport`. De logs staan in `scenariolog/` (`maak.js`). Laag B (het AI-antwoord keuren op AI MOET / MAG NIET) is er nog niet. Laadt ná `pidlane-verzamel.js`. Tests: `test-scenariolog.js`, `bproef-logimport.js`, blok 5 |
| 47e0 | `pidlane-tank.js` | 17 | `PLTank` — **tankbeurten** (#469, 10-10-2026). Puur: `cycli()` geeft per paar tankbeurten de km (afgelezen km-standen, anders de ritten in dat venster; geen ritten = onbekend, niet 0), het beloofde dashboardbereik en `gehaaldPct` = km ÷ (beloofd − `bereik_voor` van de volgende beurt); `volleTank()` het verbruik van volle tank tot volle tank (alle liters ertussen; een beurt zonder liters maakt het stuk ongeldig); `samenvatting()` gewogen naar km; `csv()` met BOM voor Excel. `html()` is het tabblad Tankbeurten in `PLGarage`; de knoppen (`_tankForm`, `_tankBewaar`, `_tankWeg`, `_tankExport`) praten via PLGarage met `tank_opslaan`/`tanken`/`tank_verwijder` (D1 `kp_tank`). Een nieuwe beurt gaat bij geen netwerk in de wachtrij; de server ontdubbelt op het tijdstip. **Sinds 13-10 per voertuig aan/uit** (`kp_voertuig.tanken`, standaard uit; `tankenAan()` in PLGarage verbergt het tabblad en de herkenning). **Stap 2, tanken herkennen:** `peilTik()` volgt 012F alleen in stilstand (mediaan over `peilN`), bewaart per voertuig een anker (`pl_tank_peil_<id>`) en meldt een sprong van ≥ `sprongMin` procentpunt — tussen twee sessies of binnen één stilstand; `PLGarage.tankVraag()` vraagt het met `plBevestig()` en vult het formulier met `uitSprong()` (peil vóór/na, CA09 als `bereik_app`, `bron: 'app'`). **Stap 3:** `cyclusRitten()` + `_tankCyclus()` exporteren de ritten van één tankcyclus; `ritSom()` vat ze per cyclus samen (`c.rit`: ritten, km, rijtijd, km/u, liters volgens de app, l/100 km vanaf `ritL100MinKm`) en `c.appVsGetanktPct` legt de app-liters tegen de getankte liters — alleen vol tot vol, met liters voor elke rit en km die met de km-stand kloppen. Ook in de CSV. Test: `test-tank.js`, `test-klantplatform.js` deel 4a, `bproef-garage.js` deel 4k |
| 47e1 | `pidlane-verzamel.js` | 32 | `PLVerzamel` — **het verzamelscherm vóór elke AI-analyse** (#443, 07-10-2026). `meet(opts)` is de meetpoort van §16 als zichtbare meting: zet het profiel aan (fase 1), toont per sensor de waarde, een sparkline en ✓ bij genoeg monsters, en gaat naar de uitslag zodra `plMeetTekort()` en `plKernStatus()` het goedvinden (`fase()`, minstens `MIN_MS` 10 s), na de maximale tijd met `_meetBeperkt`, of op "Nu bekijken". De uitslag zet bovenaan wat opviel; pas daar de vraag aan de AI. `opts.rijtest:false` haalt de knop "Rijtest starten" weg en `opts.maxMs` verlengt de meting (totaalcheck, 20-10-2026). Lost op met `{door, ai, sam, sec, rijSec, bron}` en zet `window._plVerzameld`. **Bronnen**: `opts.bron` (`{naam, hist, sec, rijSec}`) toont meteen de uitslag van een meting die er al is — datalog (`plDatalogBron()`), ritfases (`plRitBron()` in `pidlane-rit.js`), caravanhistorie, klimaatmetingen (`histUit()`); zonder bron neemt hij de rit van zojuist (`RIT_GELDIG_MS`, mits genoeg rijtijd voor het niveau). **Hergebruik**: binnen `MEET_BEVESTIGD_MS` na een uitslag vervalt `MIN_MS`, de poort niet. **Rijtest**: `opts.naRit` komt terug via `naRit()` uit `stopRitAnalyse()`. Het oordeel (`beoordeel()`, `samenvatting()`, `vanBron()`) is puur en gaat over het hele venster: meetfout (`assessPidQuality` onzin) → afwijkend (dH/dL, minstens twee monsters; één is let op) → let op (wH/wL, `PID_LET_OP`) → twijfel. Sinds 21-10-2026 met toestand: `toestandUit(hist)` haalt start/stil/rijdend uit 010C en 010D, en monsters in de toestand van `PID_TOESTAND[pid]` gaan langs hun eigen grens (test: `test-toestandgrens.js`). `promptBlok()` is wat de AI krijgt, `rijSecUit()` de rijtijd voor elke bron. `maat()` levert de app-maten `verzamel-*` voor de meetproef en schrijft per uitslag een logregel. Aanroepers: `runQuickAI` (ook de AI-monteur), `runDiagAI`, `runFuelAnalysis`, `runTotalCheck`, `runOnderhoud`, `runEVCheck`, `runLangeRitTech`, `runDatalogAI`, `runDeepDiag`, `climateVerdict`, `generateCaravanRapport` en het einde van de rit; in de wizard `EIGEN_METING`. Tests: `test-verzamel.js`, `test-verzamelroutes.js`, `bproef-verzamel.js`, blok 5 |
| 47e0 | `pidlane-tank.js` | 17 | `PLTank` — **tankbeurten** (#469, 10-10-2026). Puur: `cycli()` geeft per paar tankbeurten de km (afgelezen km-standen, anders de ritten in dat venster; geen ritten = onbekend, niet 0), het beloofde dashboardbereik en `gehaaldPct` = km ÷ (beloofd − `bereik_voor` van de volgende beurt); `volleTank()` het verbruik van volle tank tot volle tank (alle liters ertussen; een beurt zonder liters maakt het stuk ongeldig); `samenvatting()` gewogen naar km; `csv()` met BOM voor Excel. `html()` is het tabblad Tankbeurten in `PLGarage`; de knoppen (`_tankForm`, `_tankBewaar`, `_tankWeg`, `_tankExport`) praten via PLGarage met `tank_opslaan`/`tanken`/`tank_verwijder` (D1 `kp_tank`). Een nieuwe beurt gaat bij geen netwerk in de wachtrij; de server ontdubbelt op het tijdstip. **Sinds 13-10 per voertuig aan/uit** (`kp_voertuig.tanken`, standaard uit; `tankenAan()` in PLGarage verbergt het tabblad en de herkenning). **Stap 2, tanken herkennen:** `peilTik()` volgt 012F alleen in stilstand (mediaan over `peilN`), bewaart per voertuig een anker (`pl_tank_peil_<id>`) en meldt een sprong van ≥ `sprongMin` procentpunt — tussen twee sessies of binnen één stilstand; `PLGarage.tankVraag()` vraagt het met `plBevestig()` en vult het formulier met `uitSprong()` (peil vóór/na, CA09 als `bereik_app`, `bron: 'app'`). **Stap 3 (deels):** `cyclusRitten()` + `_tankCyclus()` exporteren de ritten van één tankcyclus. Test: `test-tank.js`, `test-klantplatform.js` deel 4a, `bproef-garage.js` deel 4k |
| 47e0b | `pidlane-conditie.js` | 45 | `PLConditie` — **de conditiescore** (#475, 13-10-2026). Per voertuig aan/uit (`kp_voertuig.score`, standaard uit; `scoreAan()` in PLGarage toont dan het tabblad **Conditie**). Twee pijlers: de **onderhoudsstand** uit het onderhoudslogboek (`kp_voertuig.onderhoud_log`, JSON, hoogstens 60 beurten; de Worker keurt elke beurt met `kpOnderhoudBeurt()`, dezelfde regels als `beurt()`) met per onderdeel hoeveel van het interval op is (`onderhoudsstand()`, intervallen in `ONDERDELEN`; olie volgt `onderhoud_interval_km/mnd` en daarna `olieBelasting()`), en de **conditie** uit de ritten: de auto tegen zichzelf, mediaan van de eerste vijf bruikbare ritten (na de laatste beurt als dat er tien zijn) tegen de laatste vijf, per kenmerk een dode zone (`KENMERKEN`, `verlies()`), verbruik alleen binnen dezelfde snelheidsklasse. De kenmerken komen per rit uit `tik()`/`samenvat()` in `rit.extra.cd` — **altijd**, ook als de score uit staat, zodat er een nulmeting is als hij aangaat; alleen uit `pidVals`, geen busverkeer. Misfires alleen passief: `PLM06.scan()` geeft zijn uitslag aan `PLGarage.mode06()` (`misfire()`, MID A2–A9). `beoordeel()` geeft deelscores (onderhoud, motor, brandstof, accu), oorzaken, de scorelijn zonder vooruitkijken (`lijn()`), wat de laatste beurt opleverde (`effect()`), het meerverbruik in euro's (`kosten()`) en `daling()`; `meldBesluit()` geeft één melding per daling (na `ritAf()`, `pl_conditie_gemeld_<id>`). `paspoort()` is de PDF-tekst. Tests: `test-conditie.js`, `test-garage.js` 3a, `test-klantplatform.js`, `bproef-garage.js` 4l, blok 5 **De conditiekaart** (30-10-2026): `kaart(m)` tekent het hoofdblok van het tabblad (ring, vier delen, verloop, grootste oorzaak), puur uit `beoordeel()`; de vorm staat in `PLConditie.CSS` en `zorgCss()` in PLGarage zet hem in `#plGarCss`. |
| 47e0c | `pidlane-winterrit.js` | 6 | `PLWinterRit` — **wat de ritten in de winter zeggen** (#557/#558, 20-10-2026). Sinds #560 ook `tractie()`: mogelijk wielslip uit `cd.tc` (koppelreductie en wielspin, geteld in `PLConditie.tractieTik()` met alleen verse monsters en de versnellingsproef op de volgende tik), drempel lager bij kou, met de banden uit `PLWinter.profiel()`. Puur, uit `kp_rit` en `rit.extra.cd` van `PLConditie` (`kk`, `ow`, sinds 20-10 ook `bt` buitentemperatuur — 0146, anders de inlaatlucht in de eerste minuut van een koude start —, `wt` seconden op temperatuur, `kz` laagste koelwater op de snelweg ná het opwarmen). `korteRitten()`: van de laatste tien ritten (≤ 28 dagen) is 60 % nooit echt warm (< 10 min op temperatuur) in de kou → advies, bij een diesel over het roetfilter. `thermostaat()`: twee keer onder 75 °C op de snelweg, of twee ritten van 20 min die nooit warm werden (P0128 versterkt). Alleen de koude kant: een kenveldthermostaat wordt hier niet afgekeurd. Elk advies draagt `bron`. `PLGarage.advies()` roept hem aan; het algemene korte-rittenadvies vervalt dan. Test: `test-winterrit.js` |
| 47e0d | `pidlane-rr.js` | 20 | `PLRR` — **RR, eigen meetopdrachten** (31-10-2026). Per voertuig hoogstens tien (`kp_voertuig.rr`, Worker: `kpRrOpdracht()`). Puur: `normaliseer()`, `_kern.omreken()`/`eenheden()`, `_kern.vensterOpen()` (knop of verbinden, klok, tot drie voorwaarden in de eenheid van de auto, max minuten), `_kern.tik()` (een rij alleen binnen het venster en op het tempo; geen waarde = lege cel), `samenvatting()`, `csv()` (NL of internationaal), `json()`, `rapportTekst()`, `formHtml()`/`uitFormulier()`. `start()`/`stop()` lezen elke seconde `pidVals` en zetten bij het starten de sensoren aan (`PLVoorkeur.selectieToepassen`, erbij); niets op de bus. PLGarage toont ze bovenaan Rapporten (`tekenRR()`), start die met *verbinden* in de lus (`rrLus()`) en bewaart na het stoppen desgewenst een rapport (soort `rr`). Test: `test-rr.js` |
| 47e | `pidlane-garage.js` | 66 | `PLGarage` — **Mijn voertuigen, het klantplatform** (27-09-2026). Alleen voor klantaccounts. Eén klant, hoogstens drie actieve voertuigen plus een archief. Per voertuig een profiel (met invullen vanuit het RDW), een status (`status()`: APK, open punten, onderhoud, accu, koelwater, keuringsstatus), bewaarde rapporten, ritten en open punten, en advies zonder AI (`advies()`). **Koppelingen:** `registerSessionReport()` geeft elk AI- en foutcoderapport door aan `PLGarage.rapport()`; `PLWaak` meldt een eerste bevinding per sensor via `waakBevinding()` (open punt `waak:<pid>`) en bij `stop()` het sessieresultaat via `waakKlaar()` (rapport soort `waak`); `openVehicleOverview()` leest en schrijft voor een klant via `PLGarage.dossier()`/`dossierBewaar()`, en `loadUserVehicleData()` neemt die waarden over zodat `_dossierPromptLine()` hetzelfde zegt; `PLFoutcodes` en `scanDTC()` geven hun uitlezing door aan `PLGarage.foutcodes()`, dat er open punten van maakt (sluiten alleen na een volledige uitlezing); een eigen lus leest elke 2 s `pidVals` (geen busverkeer) en legt ritten vast. **De ritgrens staat in `ritStand()`** (29-09-2026, #341): `rijdt`, `pauze` of `af`. Motor uit, verbinding weg of de app even dicht is een pauze; pas na `ritPauzeMs` (15 min) zonder beweging is de rit af, met de laatste beweging als eindtijd (`r.bij`). `ritNu()`/`ritBeeindig(naam)` zijn er voor "Rit beëindigen"; de VIN wordt via het pseudoniem aan een voertuig gekoppeld. De bron van waarheid is D1 via `/klant/platform` (§6). De telefoon heeft een kopie in `localStorage` en een wachtrij voor wat offline niet weg kon. Hangt direct ná `pidlane-foutcodes.js`. Sinds 27-09 ook: het versnellingsblok per voertuig en de koppeling met `PLGear` (`gearKoppel()`), ritlabels (`rit_label`, `kp_rit.label`), wissen vanuit de rapportlijst, en bewaarde rapporten in hun eigen opmaak (`_aiReportHtml` voor AI, `waakDelen()` voor de waakronde). Tabblad **Sensoren** per voertuig (`tekenSensoren()`): berekende PIDs aanvinken en eigen PIDs toevoegen, bewaard als `pid_selectie` en `eigen_pids` (`kp_voertuig.eigen_pids`, gecontroleerd in `kpVeld`), toegepast via `PLEigen.zet()` in `gearKoppel()` en `herkenAuto()`. Daaronder de **PID-bibliotheek** per merk en model (`tekenBib()`; D1 `kp_pid_bib` en `kp_pid_stem`, acties `pidbib_lijst`, `pidbib_deel`, `pidbib_stem`, `pidbib_kandidaten`): gedeelde en online gevonden codes, met een stem per klant uit een test op de auto. De bibliotheek bevat geen klant, voertuig of kenteken; de stemmen gaan mee met `kpAlleWissen()`. Sinds 28-09: de vaste selectie gaat pas aan na "Verbinding compleet" (`window._plVerbindingKlaar`, `verbindingKlaar()`), eigen en berekende PIDs komen erbij in plaats van de rest te vervangen (`pasSelectieToe()`, `selectieToepassen(…, {erbij})`), en `selectieOordeel()` voor blok 5. De techniek volgt de VIN: `kpVinDelen()` in de Worker (`KP_VIN_TECHNIEK`), alleen tussen accounts met het akkoord van de huidige versie. `openVehicleOverview()` toont voor een klant sinds 27-09 alleen nog `_uvInfo()` (ter inzage) met een knop naar het profiel; het schrijven via `dossierBewaar()` blijft voor oude aanroepers. Tests: `test-garage.js`, `test-klantplatform.js`, `bproef-garage.js` |
| 46b | `pidlane-voorkeur.js` | 28 | `PLVoorkeur` — **Mijn voorkeuren**, de standaardinstellingen per klantaccount (27-09-2026). Sinds 10-10-2026 voor iedereen te openen: bovenaan het blok **Op dit toestel** (`#vkToestel` in index.html: Garagemodus, Check na verbinden, Uitleg bij knoppen, Tekstgrootte, Privacy — werken meteen, ids ongewijzigd), het accountdeel (`#plVkAccount`) alleen voor klanten. Opslag in D1 (`kp_voorkeur`, via `/klant/platform` acties `voorkeuren`/`voorkeuren_opslaan`). `VOORKEUR_SPEC` = `KP_VOORKEUR` in worker.js; een ontbrekende sleutel ("Geen voorkeur" in het scherm) betekent dat de app niets verandert aan hoe het toestel staat. Bij het inloggen wint het account: `toepassen()` zet tekst- en lettergrootte (geen thema: de app heeft sinds 11-09-2026 alleen donker), weergave, automatisch verbinden, adaptertype, adapteradres (alleen als het toestel er zelf geen heeft) en `_srUseContext`. Bij verbinden zet `achtergrond()` waakronde, rit-monitor en bulk-recorder aan via `PLRun.schakel()` (alleen aan, nooit uit), en worden eventueel de foutcodes uitgelezen of Live geopend. Haken: `scanBekend()` in `connectSerial()`, `samenvatting()` vóór `wizShow()`, `promptRegel()` in `apiFetch`, `verbruik()`/`melding()` in `PLGarage`. De sensorselectie hoort bij het voertuig (`kp_voertuig.pid_selectie`); `PLGarage.herkenAuto()` roept `selectieToepassen()` aan na een herkenning op het chassisnummer. Hangt direct ná `pidlane-run.js`. Tests: `test-voorkeur.js`, `test-klantplatform.js`, `bproef-voorkeur.js` |
| — | (Mijn voertuigen voor beheer) | — | Sinds 10-10-2026 heeft een beheerder ook Mijn voertuigen (`magPlatform()` in `pidlane-garage.js`: klant of admin). De server (`platformAuth` in worker.js) geeft hem een eigen ruimte, `kpKlantId("beheer:" + gebruikersnaam)`; een gebruikersnaam heeft geen @, dus nooit gelijk aan een klant. Alleen een ondertekende admin-sessie, geen monteur. Tests: `test-klantplatform.js` deel 4b, `bproef-garage.js` deel 1 |
| 46b2 | `pidlane-meekijk.js` | 7 | `PLMeekijk` — **Voertuigen van een klant** (10-10-2026), alleen beheer (Meer → Admin). Met de meekijkcode die de klant in Mijn voertuigen maakt (`meekijk_aan`, 6 tekens, 7 dagen, intrekbaar; tabel `kp_meekijk`) toont `POST /admin/meekijk` (`handleAdminMeekijk`, sessie met rol admin) zijn voertuigen en open punten, en voegt `pid_erbij` een eigen sensor toe — een bestaande (zelfde code en ECU) wordt geweigerd: wijzigen en verwijderen blijven bij de klant. De klant ziet `aantal`, `bekeken_op` en `erbij`. Tests: `test-meekijk.js`, `bproef-meekijk.js` |
| 46b3 | `pidlane-schoon.js` | 6 | `PLSchoon` — **Nieuwe auto, schone start** (29-10-2026). Wist alle `pl_`-sleutels behalve een bewaarlijst (login, tegoed, adapter, toestemming, weergave), plus de bulk-IndexedDB, en herstart. Twee ingangen: de menuknop `#kbSchoon` (zichtbaar met het ontwikkelmenu, `pasMenuAan()`) en `naLogin()` vanuit `_neemSessie()` bij een klant met de vlag `SchoneStart` — dan heeft `klantSchoneStart()` in `worker.js` Mijn voertuigen al gewist (niet `kp_akkoord`). Een nieuwe sleutel die niet op de bewaarlijst staat wordt gewist, met opzet. Test: `test-schoon.js` |
| 46c | `pidlane-afsluiten.js` | 19 | `PLAfsluiten` — **Rit beëindigen** (29-09-2026, #341). Het onderste menu-item: "Rit beëindigen" als er een rit loopt, anders "Afsluiten" (`verversMenu()`, aangeroepen uit `toggleKebab()`). Vervangt de knoppen Uitloggen en Sluit de app. Het venster toont de rit (`PLGarage.ritNu()`), een naam met labelvoorstel en de keuze wat er daarna gebeurt; `plan()` zet dat in de enige juiste volgorde: rit → verbreken (`handleConnect()`, met ATPC via `plBusVrijgeven()`) → uitloggen → app sluiten (`plSluitApp()`). Elke stap hoogstens 4 s. Een lopende caravanrit of rit-analyse houdt de hoofdknop dicht. Na "App sluiten" zonder uitloggen blijft `pl_autoconn` staan. De enige module naast `pidlane-auth.js` die `plSluitApp` mag aanroepen (`test-terugknop.js`). Tests: `test-afsluiten.js`, `bproef-afsluiten.js` |
| 46d | `pidlane-nav.js` | 14 | `PLNav` — **onderbalk, startscherm en garagemodus** (29-09-2026). **Het niveau** (26-12-2026): `PLNav.niveau()` geeft bestuurder, kenner of garage — garagemodus aan = garage, anders de basis uit `PLThuis.basis()`; `PLNav.vanaf('kenner')` is de vraag die een module stelt, `.vanaf-kenner` en `.alleen-garage` zijn dezelfde vraag in CSS. Wat een niveau niet ziet, bestaat nog wel. Vier tabs die altijd zichtbaar zijn (Mijn auto · Live · Rapporten · Meer) vervangen ☰ en 🏠; Meer is het oude `#kebabMenu`, als blad boven de balk (`.pl-meer`, `toggleKebab()` plaatst hem dan niet meer). Welke tab oplicht volgt uit wat er in beeld stáát (`welkeTab()`), niet uit de laatste tik. Het startscherm (`#wmDoors`, id gebleven) tekent sinds 06-11-2026 `PLThuis` (46h2); `check()` → `PLFoutcodes.open()` en `tegel(t)` → `PLWizard.open(t)` op zijn tak zijn de handelingen erachter. `naVerbinding()` opent de check één keer per sessie na een echte verbinding. Garagemodus (`garage()`): vanzelf aan voor een account dat geen klant is, body-klasse `pl-garage` toont `.alleen-garage` (Alle functies, Bewaken in Live, "Je krijgt"); de weergavekeuze in Live is voor iedereen. `--pl-nav-h` is de hoogte van de balk; alles wat onderaan zweeft telt hem mee. De tegelschakelaars uit de Config staan in `TEGEL_SLEUTELS` (`pidlane-fuel.js`). Tests: `test-nav.js`, `test-wizardtakken.js`, `bproef-navigatie.js` |
| 46d2 | `pidlane-opstart.js` | 14 | `PLOpstart` — **instappen, starten, de rest gaat vanzelf** (27-10-2026). `reden(ruw)`: een automatische herverbinding (herlaad, terugkeer naar de app) is een **opstart** als de motor langer dan `OPSTART_MS` (15 min, de ritgrens) niet liep — `pl_laatst_actief`, elke 10 s gezet zolang 010C vers boven nul staat; een dode socket blijft altijd een hervatting. `connectSerial()` zet die reden in `_plHervat`; `_isOpstart()` in `pidlane-bt.js`. Een opstart vraagt niets en neemt ook het vorige kenteken niet: het kenteken komt sinds 08-11-2026 uit `PLIdentiteit` (46c2), anders vraagt de strook het — zonder strook `vraagKenteken()` ná de check in stilstand (`kentekenLater()`); de brandstofpoort vraagt dan niets. Geen protocol herkend: tot `HERHAAL_MS` (60 s) elke 5 s opnieuw zoeken. Daarna `PLNav.naVerbinding({opstart})`: de check **één keer per auto per dag** (`checkVandaag`/`checkGedaan`, `pl_check_dag`), en bij een opstart door naar Live ook in de garagemodus (`PLFoutcodes.open({opstart})`). **De wekker** (`wekker()`, `#kbWekker`): native `PLWekker` (`native/PLWekkerPlugin.java` + `PLWekkerDienst.java`, CompanionDeviceManager, Android 12+) — de klant koppelt de handsfree van de auto of een BLE-adapter, Android opent de app als dat apparaat verschijnt (hoogstens één keer per 10 min). Tests: `test-opstart.js`, `test-hervatten.js` 1b, `bproef-navigatie.js` 9, `bproef-foutcodes.js` 8b |
| 46c2 | `pidlane-identiteit.js` | 6 | `PLIdentiteit` — **welk kenteken hoort bij de auto aan de adapter** (08-11-2026). Eén bron, gekoppeld aan de VIN: `begin(hervat)` in `connectSerial()` (nieuwe verbinding = onbekend, alleen een echte hervatting houdt het), `naVin(vin)` na `tryReadVIN()` (het bevestigde kenteken uit `pl_vinprof_<VIN>`, een andere VIN wist het), `bevestig(k)` uit `rdwLookup()` (opzoeken = bevestigen; aanroepers zijn de klant of het profiel), `kenteken()` voor alles wat over de verbonden auto gaat (voertuigkaart, `_uvKey()`, dossier, rapport, export, PLGarage, PLInrichten), `kentekenVoor(vin)` voor `saveVinProfile()`, `laatst()` = `pl_kenteken` alleen als voorinvulling met "controleer" en als "mijn auto" zonder verbinding (PLZonder, PLWeten, koopcheck). Opslag `pl_id_nu` overleeft een herlaad. Zonder VIN herkent het bevestigde kenteken de auto: `selectieZonderVin()` en `versnellingsVoertuig()` alleen bij hetzelfde kenteken als het actieve voertuig. Vervangt `_plKentBevestigd`, `_plKentNaCheck` en `PLOpstart.naVin()`. Waarom: PIDLANE-ARCHIEF.md 08-11-2026. Tests: `test-identiteit.js`, `test-strook.js` 6–7, `test-hervatten.js`, `bproef-strook.js` 5, `bproef-garage.js` 4h2, blok 5 |
| 46d3 | `pidlane-strook.js` | 22 | `PLStrook` — **verbinden zonder vensters** (08-11-2026). Een strook bovenin (`#plStrook`) met vijf stappen: Adapter, Protocol, Auto, Klaarzetten, Foutcodes, elk wacht/bezig/ok/let/fout/over; klapt in als alles ok is (`inklappen()`). De stappen draaien in `pidlane-bt.js`: elke verbinding met de knop krijgt `_plHervat.stil` (`STIL_MS` 10 min), en dan vraagt geen stap iets — het kenteken komt uit `PLIdentiteit` (46c2), anders in de strook in stilstand (`magKentekenVragen()`), voorgevuld met het laatst bevestigde en "controleer"; een nieuwe auto krijgt de knop Inrichten / Niet nu (`PLInrichten.nodig()`, geen venster); geen samenvatting of Check-venster, maar `naVerbinding()`: foutcodes stil via `PLFoutcodes.scanStil()`, één keer per auto per dag (`PLOpstart.checkVandaag`), of het Check-venster als *Check na verbinden* aan staat. `#connOv.pl-stil` houdt het verbindscherm dicht; `_snelUit()` zet het terug als een stap tóch moet vragen. Ingang `plVerbindOpen()` (onderbalk, verbindknop, lampjes): bekende SPP-adapter → meteen verbinden, anders het verbindscherm. Na het inloggen het hoofdmenu en `aftellen()` (5 s, `pl_verbind_altijd`); bij een herlaad met een lopende verbinding telt alleen `pidlane-theme.js` af, als hervatting (`_plHervatBijBoot`), zodat er nooit twee `connectSerial()`-aanroepen tegelijk starten. Tests: `test-strook.js`, `test-snelverbinden.js` 5, `bproef-strook.js`, blok 5 |
| 46d4 | `pidlane-versie.js` | 5 | `PLVersie` — **"Nieuwe versie — Nu bijwerken"** (14-11-2026). Onthoudt bij het laden het deploy-id van `/app-versie` (worker, Cloudflare version metadata) en vraagt het opnieuw bij terugkeer in de app en elk kwartier; bij verschil een kaart met `plHardReload()` en Later. Niet tijdens een verbinding of de intro. Puur: `nieuwer`, `magTonen` (test-versie.js). |
| 46d5 | `pidlane-vriend.js` | 7 | `PLVriend` — **nodig een vriend uit** (14-11-2026). Meer → 🎁: eigen code (`PL-XXXXXX`) en link `?u=CODE` via het deelmenu; de link-code wacht in `pl_uitnodiging` tot de registratie (veld `regUitnodiging`). Het tegoed beslist de worker (`uitnodigBeloon`, tabellen `kp_uitnodigcode`/`kp_uitnodiging`): pas bij de eerste auto van de vriend die nog niet bij PidLane bekend was. Puur: `codeNorm`, `codeUitUrl`, `deelTekst`, `voortgang` (test-vriend.js; de worker in test-uitnodiging.js). Ook de **deelvoet** (14-11-2026): `voet()`/`voetKort()` zet "Gemaakt met PidLane" met de eigen link onder elk gedeeld rapport — `plMetVoet` en de PDF-voet in pidlane-export.js, niet bij `ruw` (testrun, logboek). |
| 46d6 | `pidlane-review.js` | 4 | `PLReview` — **om een Play-beoordeling vragen** (14-11-2026). Alleen in de Android-app, na een goed moment (foutcodes groen in PLStrook), pas na 3 dagen en 3 verbindingen, hoogstens 3 keer en 60 dagen ertussen, nooit meer na Beoordelen of Nee bedankt; wacht tot er niet gereden wordt en strook en intro weg zijn. Beoordelen = `location.href` naar de Play-pagina (Capacitor opent hem buiten de app). Puur: `magVragen`, `rustigMoment` (test-review.js). |
| 46e | `pidlane-zonder.js` | 35 | `PLZonder` — **de app zonder adapter** (29-09-2026). De kaart "Niet in de auto?" op het startscherm (`#plZonderKaart`) voor wie niet verbonden is: **Kenteken-check** (RDW m9d7-ebf2 + 8ys7-d773 via de proxy: APK met dagen, WAM, NAP-oordeel, terugroepacties met detail via `PLRecall`, import, trekgewicht, typekeuringsverbruik, CO2, emissieklasse — `rdwOverzicht()`, validatie via `validateRdwVehicle()`), **Dit is mijn auto** (`pl_kenteken` plus `pl_zonder_mijn`: de APK-regel op het startscherm, één keer per dag ververst), **Foutcode opzoeken** (offline, `dtcInfo()` + `codeOordeel()`), **Simuleer verbinding** en voor een klant **Mijn voertuigen**. In de demo toont de kaart alleen dat er niets bewaard wordt, verbonden niets (`kaartKnoppen()`). `verder()` is de knop "Verder zonder adapter" in het verbindscherm. Hangt ná `pidlane-nav.js`. Tests: `test-zonder.js`, `bproef-demozandbak.js` |
| 46e1 | `pidlane-zonderuit.js` | 34 | `PLZonderUit` — **een eigen uitkomst zonder adapter** (09-11-2026, #705). Puur: `papieren()` (signalen uit `PLAankoop.signalen()`, alleen de papieren regels; oordeel nooit groen maar `papier-ok`), `onderhoudPlan()` (algemene richtwaarden, "nagaan" zonder factuur), `langeRit()`, `verbruik()` (volle tanks uit `PLTank` naast de typekeuring), `soortVoor()` (welke uitkomst bij welke wizardmodule) en `KAART` (elke kaart onder Alle functies: uitkomst of null; `test-zonderuit.js` eist een besluit per `wc-`kaart). `heeftAuto()` is de ene definitie van "er is een auto" voor de wizard (`adapterNodig`) en de kaarten (`poortKaart`, vanuit `wcBind`). Vensters via `PLZonder._blad`. Ná `pidlane-zonder.js` en `pidlane-aankooprapport.js`. |
| 46f | `pidlane-herinner.js` | 14 | `PLHerinner` — **APK en onderhoud als herinnering** (29-09-2026). Punten uit `pl_zonder_mijn` (PLZonder) en de actieve voertuigen van Mijn voertuigen (`punten()`; hetzelfde kenteken één keer, de garage wint), ingepland 30, 7 en 0 dagen vooraf om 09:00 (`plan()`, vaste id's via `meldId()`) met `@capacitor/local-notifications`. Opt-in (`zet()`, vraagt dan pas de meldingspermissie). Aan dezelfde schakelaar hangt sinds 14-10 (#493) `recallRonde()`: één keer per dag bij openen `PLRecall.check()` voor de eigen auto en de actieve voertuigen (`recallKentekens()`), en een melding bij een nieuwe open actie (`recallNieuw()`, gezien-lijst `pl_recall_gezien`); de eerste keer per kenteken is stil, een opzoeking zonder merk telt niet. Niet in de demo: een Android-melding staat buiten de zandbak. Zonder plugin of toestemming een melding in de app (`inApp()`). In `build-apk.yml` gaat `SCHEDULE_EXACT_ALARM` er met `tools:node="remove"` uit (Play). Tests: `test-herinner.js`, `bproef-demozandbak.js`, blok 5 |
| 46g | `pidlane-weer.js` | 6 | `PLWeer` — **de verwachting als invoer** (#556, 20-10-2026). Locatievrij: de klant kiest een plaats uit `PLAATSEN` (44 steden NL/BE), alleen het id gaat naar `/weer` in de Worker; de coördinaten staan alleen in `WEER_PLAATSEN` (worker.js), die Open-Meteo vraagt (randcache 1 uur per plaats). `haal()` (cache `pl_weer`, 1 uur, niet in de demo), puur: `vooruit()`, `samenvat()` (min, max, vorst, streng, koudePeriode, glad, sneeuw, onderOmslag < 7 °C, warm), `dagNaam()`. Test: `test-weer.js` (ook de Worker-route) |
| 46h | `pidlane-winter.js` | 25 | `PLWinter` — **winterkaart, winterprofiel en bandentabel** (#556/#559, 20-10-2026). Kaart `#plWinterKaart` boven `#wmDoors`, alleen oktober–maart: eerst één keer per seizoen de banner "Het wordt kouder — pas je profiel aan" (`bannerNodig()`, sleutel `winter-JJJJ` in `kp_voertuig.winter_gezien` en `pl_winter_gezien`; in het voorjaar de spiegelbanner voor winterbanden), daarna drie dagen weer en hoogstens één advies uit `adviezen()` (sproeier, banden, gladheid, vorst, rubbers; elk met `bron`, weg te tikken per week of seizoen in `pl_winter_weg`). Het profiel (plaats, banden, symbool, DOT, mm, sproeier, grens, bijgevuld) staat bij een klant in `kp_voertuig` via `PLGarage.winterBewaar()`, anders in `pl_winter`; het venster gebruikt `PLZonder._blad`. `bandenStand()`/`bandenTabel()`: een model uit bandentests, kleur en woord, nooit een percentage. Vorstadvies noemt de opwarmtijd van deze auto (`opwarmMin()` uit `PLGarage.rittenVan()`). Niet in de demo. Tests: `test-winter.js`, `bproef-winter.js`, blok 5 |
| 46h2 | `pidlane-thuis.js` | 39 | `PLThuis` — **het startscherm in drie lagen** (06-11-2026). Tekent `#plThuis` in `#wmDoors`: de held (naam, verbindingspil, statusring, drie chips via `chips()`, één hoofdknop via `hoofdknop(toestand())`: `#plVerbindBtn` → `obdChipTap()`, `#plCheckBtn` → `PLNav.check()`, `#plLiveBtn` als `PLOpstart.checkVandaag()`), Voor jou nu (één kaart uit `kandidaten()`: `PLGarage.status()`-punten, koude motor, `#plWinterKaart` dat hierheen verhuist, `PLHerinner.regel()`), Snel naar (`SNEL`) en Alle functies (`#plAllesBtn`). Indeling via Meer → `#kbThuis` (`aanpassen()`): `indeling()`/`naarLijst()` met basis Bestuurder/Kenner/Garage (`BASIS`, garagemodus = Garage); een klant bewaart hem als voorkeur `thuis` via `PLVoorkeur.zetEen()`, anderen in localStorage `pl_thuis`. Verbergt `.welcome-header`, `#plGarageKaart` en `#plZonderKaart` (die modules tekenen ze nog). Expert op afstand staat sinds deze datum in Meer (`#plExpertDeel`, `#plExpertOntvang`) en in het verbindscherm (`#btnExpertDeel`). Alleen lezen, geen bus-I/O; ververst elke seconde als Home in beeld is. Laadt ná `pidlane-herinner.js`. Tests: `test-thuis.js`, `bproef-thuis.js`, blok 5 |
| 46g | `pidlane-lampjes.js` | 24 | `PLLampjes` — **de lampjesgids** (29-09-2026). Sinds 14-10 (#492) ook **Foto van het dashboard**: eenmalig akkoord (`pl_lampfoto_akkoord`), verkleinen op een canvas, `apiFetch(…, { afbeelding })` met een afbeeldingsblok vóór de tekst, `leesFoto()` houdt alleen id's uit de gids over; test `bproef-lampfoto.js`. 27 dashboardlampjes (`LAMPJES`) met kleur, een zelfgetekend pictogram in ISO 2575-stijl (`PICTO`, inline SVG in de kleur van het lampje via `tint()`/`svg()`; sinds 14-10, #495, daarvóór een emoji), beschrijving van het pictogram, betekenis, advies en `doorrijden` (`nee`/`voorzichtig`/`nadat`/`ja`; rood is nooit `ja`), en wat de adapter erbij kan (`obd`: `check`, een PID, of `geen` voor airbag en ABS). Zoeken op naam, vorm en zoekwoord (`zoek()`). Geopend vanuit de kaart "Niet in de auto?". Tests: `test-lampjes.js`, `bproef-demozandbak.js` |
| 46h | `pidlane-wijzer.js` | 25 | `PLWijzer` — **vier vragen zonder adapter** (#485, 13-10-2026). Onder de kenteken-check van `PLZonder` (`blokken(rij, bs)`): **milieuklasse** (`milieuklasse()`: brandstof en emissieklasse, geschat uit de eerste toelating als het RDW hem niet geeft, met een link naar milieuzones.nl; bewust geen zonetabel per stad), **kosten per maand** (`mrb()` als indicatie met bandbreedte, `brandstofKosten()` uit het verbruik van de typekeuring) en **past een adapter** (`adapter()`, OBD-plicht op datum via `OBD`). Op de kaart de knop **Er is iets mis** (`klacht()`): de klachtenwijzer op `PLOnderzoek` (`nieuw`, `verwerk`, `conclusie`) met alleen de vragen in `VRAGEN`, en de meetstappen die een adapter zou doen. Tekent in het venster van `PLZonder._blad`. Hangt ná `pidlane-lampjes.js`. Tests: `test-wijzer.js`, blok 5 |
| 46i | `pidlane-schema.js` | 10 | `PLSchema` — **het onderhoudsschema van dit model** (#490, 14-10-2026). Op een tik onder de kenteken-check (`PLWijzer._schema()`): de AI (`apiFetch`, `{meet:false}`) geeft per onderdeel van `PLConditie.ONDERDELEN` een interval in een `<schema>`-blok; `lees()` houdt alleen bekende id's en zinnige intervallen over. Gelabeld als niet geverifieerd, alleen met tegoed (`geenToegang()`; niet in de demo), lokaal bewaard onder `pl_schema_<sleutel()>` per merk, model, bouwjaar, brandstof en cc. Het olie-interval gaat via `PLGarage.zetInterval()` naar `onderhoud_interval_km/mnd`. Hangt ná `pidlane-wijzer.js`. Test: `test-schema.js`, blok 5 |
| 47c | `pidlane-kaart.js` | 27 | `PLKaart` — de datapuntenkaart. **Neemt de verbinding over**: busslot met `PLBus.raak()`-hartslag, `ATH1`, `ATAT0`, korte `ATST`, en zet alles in een `finally` terug. Ontdekt stuurapparaten door de sweep 700-7FF (of 18DAxxF1 bij 29-bit) en leest het antwoordadres **uit de header**, niet uit zender+8. Enumereert daarna per module de mode 01/06/09-bitmaps, de mode 22-identifiers uit een getrapte lijst, en mode 21. Tweede pas markeert wat beweegt. `magVerzenden()` is één leespoort: niets dat schrijft komt erdoor. Knop in het testrunpaneel (blok 15) |
| 48 | `pidlane-export.js` | 20 | `plOpslaan`/`plMaakPdf` — jsPDF in huisstijl |
| 48b | `pidlane-ritwaarnemer.js` | 34 | `PLBudget`, `PLRit` en de gat-duidingen (`plGatDuiding`, `plMeetgatDuiding`, `plOnderrandOordeel`). Draaien vanaf het laden, ook zonder testrun: `PLAanlevering` stuurt de meetgaten naar de AI, de pollus leest ze. Sinds 15-11-2026 uit `pidlane-testrun.js` (#690); laadt vóór de testrun |
| 48c | `pidlane-testrunlader.js` | 6 | `PLTestrunLader`: laadt de testrun pas bij de eerste aanroep van `openTestrun` e.a. (plaatshouders) of vanzelf zodra `isAdmin()` waar is. Een markering vóór het laden wacht in een rij. `plbrowser.js` laadt ze na de boot, behalve met `zonderTestrun` (bproef-testrunlader.js) |
| 49 | `pidlane-testrun.js` | 76 | één knop, één rit, één logboek. Vervangt busdiag/zelftest/opdracht/diagbundel/logscherm/copiloot — zie §20. Sinds 08-11-2026 (#690) zonder de proeven van blok 5: `proevenB5()` maakt de lijst uit `pidlane-proeven.js`, `laadProeven()` haalt dat bestand pas op als de testrun opent of blok 5 draait. Sinds 06-12-2026 zit blok 5 niet meer in de standaardset (`startTestrun({b5:true})` voor CI) en zijn `CAMPAGNE`, de begeleide rit en het verzenden van meetopdrachten weg. Een zandbak laadt `pidlane-proeven.js` zelf vóór de testrun. Sinds 15-11-2026 laadt `pidlane-testrunlader.js` hem pas bij gebruik of voor de beheerder (#690) |
| 49a | `pidlane-proeven.js` | — | `PLProevenB5(T)` — **de proeven van blok 5** (`PROEVEN_B5`, 537 KB). Geen script-tag in `index.html`: de testrun laadt hem op verzoek. `T` levert wat de proeven uit de testrun nodig hebben; `T.markeringenRuw()` en `T.trHerstel()` zijn functies omdat ze tijdens een run veranderen. Een nieuwe proef komt hier bovenaan (CLAUDE.md). Draait in CI via `bproef-blok5.js`. Tests: `test-blok5lijst.js`, `bproef-blok5.js`, `bproef-opstartlast.js` |
| 50 | `pidlane-logboek.js` | 16 | `PLLogboek` — voegt vier logbronnen samen in één tijdlijn: `log()` (500 regels, via `plLokaalLog()`), `btDiag()` (1900, met kopie in localStorage; bij het afkappen valt alleen meetverkeer weg), de diagbundel-ring (400) en de live-log-spiegel. Kebab → Logboek. **Trekt** data op bij openen; hangt zich niet in `log()` of `btDiag()` — die codebase heeft al één laag wrappers (`pidlane-remote.js`) en een tweede zou broncode-inspectie onbruikbaar maken |
| 51 | `pidlane-privacy.js` | 12 | `PLPrivacy` — prominente Bluetooth-disclosure vóór `connectSerial()`, plus privacyscherm in het menu. Play Store-eis, zie `ANDROID-PLAYSTORE.md` |
| 51a | `pidlane-browser.js` | 7 | `PLBrowser` — **PidLane in een gewone browser**: COM-poort of Bluetooth kiezen (Windows), browserfouten en iPhone-uitleg in gewone taal, opslaan via het deelvenster op iOS. De Android-app gebruikt hem niet |
| 52 | `pidlane-start.js` | 20 | `PLStart` — startscherm: adapterprofielen per type, geheugen van eerdere verbindingen, verbindingscascade als live voortgang. Stuurt óók de ketenvolgorde in `connectSerial()` |
| 53 | `pidlane-meetdienst.js` | 11 | `PLMeetdienst` — de app-kant van de **native foreground service** (#18). Start/stopt de dienst met de adapterverbinding mee (wikkelt `setConn`, net als `PLWake`), zet de native hartslagteller op nul bij het wegschakelen en vertaalt het ruwe native rapport naar een oordeel: hoeveel liep het proces door, hoe lang lag het stil, kwam het uit zichzelf terug. Het **oordeel staat hier en niet in Java** — daar is het zonder toestel te toetsen. Geen schil met dienst? Dan is de uitkomst `gemeten: false` met de reden erbij, en nooit nul. Tests: `test-meetdienst.js`, `test-nativeschil.js` |
| 55 | `pidlane-scanslot.js` | 6 | `PLScanSlot` — **één plek waar een scan de bus overneemt** (#191). `doe(naam, opties, werk)` claimt het busslot (en tikt het aan met `PLBus.raak()`), zet `window._plScanActief`, en geeft het werk een bewaakte `stuur()` mee met een `ATI`-hartslag. Die drie horen bij elkaar: de vlag zet de dode-socket-detectie uit, dus wie hem aanzet moet zelf merken dat de verbinding weg is. Nestelt veilig — een geneste scan zet de vlag van de lopende niet uit. Gebruikt door `deepRefreshPIDs()`; `PLKaart` heeft nog zijn eigen, in een rit getoetste uitvoering. Tests: `test-scanslot.js`, `test-diepzoeken.js` |
| 54 | `pidlane-schil.js` | 5 | `PLSchil` — **welke APK draait dit** (#18). Leest de `versionCode` van de schil via Capacitor `App.getInfo()` en de nieuwste uit `/version.json` (die de Worker uit R2 serveert), en legt die twee naast elkaar. De kop van het testrunverslag draagt de regel `APK : build N`; blok 5 waarschuwt vóór de rit als de schil achterloopt. Ontbreekt één van beide getallen, dan is `achterstand()` **null** en nooit 0. Tests: `test-schil.js`, `test-schilproef.js` |
| 55a | `pidlane-adapterkeur.js` | 21 | `PLAdapterkeur` — **wat kan deze adapter echt** (#786, 22-12-2026). Eén keuring per adapter, na de koude poort: `keur()` stelt vragen waarvan het antwoord vaststaat (adres, filter, drie bytes, lang antwoord, antwoordcijfer) en bewaart het profiel in `pl_adapterkeur`. `null` zet niets uit. Stuurt het filter van PLEigen en PLUds, de groep van PLAntwoordtal en de tekst van PLBanden; uitslag in het adapterpaneel |
| 56 | `pidlane-adapter.js` | 10 | `PLAdapter` — **het verbindingspaneel achter de OBD-chip** (#210/#211/#212, 16-09-2026). Toont wat de app al wist maar nergens liet zien: verzoeken/s, responstijd, bezetting, foutgraad, onvolledige antwoorden, herhaalde frames, twee grafieken over twaalf minuten, en het actielogboek van `PLLoad` mét de reden per stap. Kan het tempo en de groepsgrootte laten overnemen door een mens (`PLLoad.handmatig()`, `PLBus.batchZet()`), en heeft een eigen snelheidstest van 40 s die **solo én batch** meet — dat verschil is precies wat blok 10 niet ziet. Regelt zelf niets: de automaat blijft `PLLoad`, de statistiek blijft `PLBus`. `advies()` is een pure functie en staat los van de meting. Tests: `test-adapterpaneel.js`, `bproef-adapterpaneel.js`, `bproef-schermranden.js` |
| 57 | `pidlane-waarneming.js` | 8 | `PLWaarneming` — **de autolaag** (#225, 17-09-2026): wat er op DÉZE auto is waargenomen, over ritten heen. `meld()` kan maar één ding zeggen — *gezien* — want "gemeten dat het er niet is" bestaat niet; `weerleg()` is de enige bron die *nee* mag zeggen en dat is een mens. Bij tegenspraak beslist het moment: een waarneming van vóór een weerlegging is juist wat er weerlegd is, een van erná is nieuw bewijs. Sleutel als `PLPidLen` (`vin \|\| merk\|model\|jaar`); geen sleutel = geen opslag, en dan zegt `reikwijdte` `sessie`. `PLAandrijving.tik()` promoveert de start/stop-stop erheen. Tests: `test-waarneming.js`, `test-meetcontext.js`, blok 5 |
| 57a | `pidlane-kenmerk.js` | 21 | `PLKenmerk` — **de derde poort** (#532, 16-10-2026): geldt deze regel voor DÉZE auto? Een profiel van kenmerken (slim laden, kenveldthermostaat, turbo, diesel, hybride, LPG, CVT, breedband B1S1), elk `bewezen`/`waarschijnlijk`/onbekend met de bron erbij — uit de meting (gevraagde laadspanning via `PLEigen`, boost via `PLGate`, `supportedPIDs`), het RDW/profiel (`vehicleInfo`, `PLGarage.gekoppeld()`) en een mens (`PLWaarneming`). `geldt(voorwaarden)` + `toepassen(ruw)`: bewezen beslist, waarschijnlijk zwakt af tot let op, onbekend = onbeslist, bewezen afwezig = geen oordeel. **Eén grens per grootheid**: `laadspanning()` (hard < 12,2 / > 15,2 V) en `koelwater()` (hard > 112 °C); alle oordelende plekken lezen die. Onbeslist wordt genoteerd (`noteer`) en gaat via `blok()` als eigen blok in `apiFetch` naar de AI en met een vraag in het bevindingenvenster. Ontwerp: §11 van `PIDLANE-CONTRACT.md`. Tests: `test-kenmerk.js`, `bproef-kenmerk.js` |
| 57b | `pidlane-accutest.js` | 50 | `PLAccu` — **accu en laadsysteem** (25/26-10-2026). Volle pagina (`open(tab)`, laag 9990) met de tabs Live (0142 + gevraagde laadspanning, `laadStaat()`, tegels per laadrol uit `PLEigen.laadCodes()`), Test (rust via ATRV, start via snelle ATRV in `PLScanSlot.doe` met live curve, belasting 60 s mee met de pollus incl. gevraagd/stroom/SOC), Trend (plateau per start, dip @20 °C, rust, tabel), Winter (`winterCurve()` met `PLWeer`) en Methode. Ingangen: 🔋 Accutest in Mijn voertuigen, het accu-lampje in Slim visueel en de kaart `wc-accu` in de deur Voorbereiden. `tempo(pid)` zet 0142/010C via `pidPollInterval()` op 1 s zolang de pagina open is; versheid via `plOud()`. `rapport()` maakt de PDF met `PLRapport.pdf` uit `rapportModel()` (puur). `activeer()` zet bij openen (alleen echt verbonden) 0142/010C/0146 en per ontbrekende laadrol de beste kandidaat uit `PLGarage.bibLijst()` aan, na een geldige `PLEigen.test`; `herstel()` zet bij sluiten de eigen sensoren van het voertuig terug. Stil bij elke start uit `pidVals`/`pidHist` (geen busverkeer). **De poort:** `bewijs(soort)` / `bevestigd('accu'|'dynamo')` — twee soorten of twee dagen binnen 30 dagen; `LAADSPANNING` en de correlatieregel `alternator` lopen erdoor. Grafieken als SVG-tekst (`grafiek()`, puur). Opslag per voertuig in `pl_accu`. Tests: `test-accutest.js`, `bproef-accutest.js`, blok 5 |
| 57c | `pidlane-meeluister.js` | 7 | `PLMeeluister` — **ligt de CAN-bus open?** (#560 methode 2, 24-10-2026). Admin → 📻 Meeluisteren op CAN (`knop()`): via `PLScanSlot.doe` `ATDPN`, `ATH1`, 2 s `ATMA`, dan twee keer `ATI` (stoppen en bewijzen) en `ATH0`; mislukt herstel staat in `herstelFout`. `ontleed(raw, protocol)` is puur: telt zenders, 7DF/7E0–7EF en 18DB33F1/18DAxxxx niet (tester-verkeer); vanaf `DREMPEL_OPEN` (3) zenders of buffer vol = open, dat gaat naar `PLWaarneming` `canopen`; stil, weinig, busfout, geen ATMA en geen CAN worden niet vastgelegd. Laadt ná `pidlane-kenmerk.js`. Test: `test-meeluister.js`, blok 5 |
| 58a | `pidlane-toeschouwer.js` | 9 | `PLToeschouwer` — **de rit als gebeurtenissen** (#594, 23-10-2026): stilstand, rijden, contact uit/aan en helling uit verse 010D (`pidHist`), `PLContact.stil()` en `PLTelemetrie.hellingVast()`; meet zelf niets. Overgangen wachten `minS` (3 s), contact uit niet; zonder verse snelheid is het een gat (`toestand-gat-s`), geen stilstand. Elke overgang wordt voor de beheerder een markering `toestand: …` (`plMarkeer`) en een event `pl-toestand` dat het ritverslag opneemt; `maat()` levert de app-maten `toestand-*`. `ritNulstellen()` zet hem op nul. Kern puur in `_kern` (`maak`, `stap`, `toestandVan`). Tests: `test-toeschouwer.js`, blok 5 |
| 58b | `pidlane-ritverslag.js` | 9 | `PLRitverslag` — **het ritverslag** (06-12-2026). Alleen voor de beheerder, nooit in de demo. Start een rit bij verbinden, sluit hem 90 s na het verbreken. Neemt op: de `pl-toestand`-events van de toeschouwer, `gebeurtenis(soort, data)` van andere modules (tank), het app-log en het opvallende deel van het BT-log, PID-reeksen uit `pidHist` (hoogstens 1/s per PID), de app-maten (`MATEN`, elke naam hoort bij één module met `maat(naam)`), ATST-stappen en ELM-weigeringen, en de VIN alleen als pseudoniem. Stuurt gzip naar `POST /rit/verslag` elke 5 min, bij verbergen en aan het eind (idempotent op rit-id). Haalt `/rit/vragen?verzoeken=1` en vraagt hoogstens één verzoek per rit, na 20 s stilstand. Tests: `test-ritverslag.js`, `test-weigerlog.js` |
| 58d | `pidlane-inrichten.js` | 41 | `PLInrichten` — **de setup-wizard** (04-11-2026). Na de eerste verbinding per voertuig (sleutel `pl_inricht_` + VIN, anders kenteken) toont `vraagNaVerbinding()` in `pidlane-bt.js` een keuzevenster in plaats van de samenvatting: **Inrichten** of **Meteen rijden** (standaardset staat al aan). De wizard roept alleen bestaande functies aan, meten eerst: toestemming (het akkoord van PLGarage), Leer de auto (kenteken + `rdwLookup`, brandstof via `mergeVehicleData('user')` + `herijkPidGate`, turbo, km uit 01A6 of gevraagd → `PLGarage.inrichtBewaar()`), adapter (`measureConnSpeed(16)` → `applyStrategy`), sensoren (snel, of grondig via `PLGarage.openSensoren` + `_pzStart`), weergave (`PLDash.herstel` als voorstel, `PLRond.modus`, `PLVisProfiel.bewaar`, `setPidView`), bijhouden (onderhoud/tanken/score aan, laatste beurt, nulpunt-tankbeurt via `inrichtTank`, daarna optioneel `PLSchema`), foto (`PLGarage.fotoKiesVoor`, alleen lokaal). Halverwege sluiten bewaart de stap; openen via Meer (`#kbInrichten`), Mijn voorkeuren (`#kbInrichtenVk`) en Mijn voertuigen (**Opnieuw inrichten**). De leerrit: `leerTik()` telt vijf minuten rijtijd na het afronden en meldt wat PLGear leerde. Puur: `_kern`; `test-inrichten.js` |
| 58 | `pidlane-render.js` | 3 | `PLRender` — **meldt na een herstart of er een rendercrash aan voorafging** (#229, 22-09-2026). De native kant (`native/PLRender.java`) vangt `onRenderProcessGone` af, houdt het proces in leven en bouwt de activiteit opnieuw op; deze module vraagt daarna één keer `PLRender.laatste()` op en zet het moment plus de oorzaak (interne fout of geheugen) als fout in het logboek, en dus in D1. Zonder die regel leest een rendercrash als "het proces was bevroren". Test: `test-nativeschil.js` |
| 59 | `pidlane-sppproef.js` | 7 | `PLSppProef` — **laat de SPP-plugin draden achter?** (#352, 30-09-2026). Acht knoppen in het Admin-menu: draden meten (native `PLDraden`), responstijd meten (15× `ATRV` en `010C1`), een mislukte verbinding nabootsen (connect naar een adres dat niet bestaat), de volle proef met oordeel, herverbinden langs het dode-socketpad, patchstatus, de patch voor de proef aan/uit, en 🧹 proces beëindigen. Elke busproef loopt via `PLScanSlot.doe()`. Na een nabootsing zonder patch zet hij `pl_spp_aangetast` met het proces-ID (pid + starttijd van `PLDraden`) in localStorage — hij geldt zo lang als dát proces leeft, niet de pagina: wegvegen terwijl de meetdienst draait laat het proces staan — en dan geeft `PLAdapter` voor #302 LET OP in plaats van FOUT. Tests: `test-sppproef.js`, `test-spppatch.js`, `test-nativeschil.js` |
| 60 | `pidlane-snelproef.js` | 3 | `PLSnelProef` — **welke ingreep maakt de verbinding weer snel?** (#352/#302, 30-09-2026). Eén knop in het Admin-menu opent een paneel met zes genummerde stappen: nulmeting, verse socket, andere leesmanier (events ↔ pollen, altijd teruggezet), Bluetooth van de auto uit, adapter los en weer vast, app herstarten. Elke stap meet 15 s gewoon pollen (`PLBus.stats()`) plus de responstijd via `PLSppProef`, en vergelijkt met de stap ervóór. Het oordeel gaat over de responstijd (ATRV, anders de tijd per verzoek; doel 80 ms); verzoeken/s en bus bezet staan erbij als context, want dat tempo komt uit de pollus en niet uit de verbinding. De uitslag noemt de eerste stap die de responstijd onder de 80 ms bracht. Stand in localStorage (`pl_snelproef`), zodat stap 6 een herstart overleeft; een sessionStorage-markering stelt vast dát er herstart is. Tests: `test-snelproef.js`, `bproef-snelproef.js` |
| 61 | `pidlane-help-inhoud.js` | 19 | `PL_HULP` — **de tekst van de handleiding**, alleen data (30-09-2026): onderwerpen (sinds 22-10 met `icoon`, `kort` en optioneel `stappen`, `schema`, `tip`, `let`; de lange `tekst` valt dan onder "Meer uitleg"), veelgestelde vragen en de uitroeptekens met hun anker. Bijwerken = alleen dit bestand; hoe staat in de kop. `test-help.js` zoekt elk anker en elk knoplabel in de app en weigert prijzen en "anoniem" |
| 62 | `pidlane-help.js` | 16 | `PLHelp` — **de handleiding in de app**: venster met inhoud, zoeken en vragen (Meer → 📘 Handleiding, plus een link op het inlog- en verbindscherm), en kleine uitroeptekens op knoppen met een korte uitleg. Een tik op een ! wordt in de capture-fase afgevangen en bereikt de knop niet. Uit te zetten met Meer → ❗ Uitleg bij knoppen. Geen eigen contactformulier: "Meld een bug" opent `openBugReport()` |
| 63 | `pidlane-rijmodus.js` | 26 | `PLRijmodus` — **het advies van de monitor in een half scherm naast de kaart** (14-10-2026). Een keuze, geen automaat: standaard uit, aan via Meer → Mijn voorkeuren → 🚗 Rijmodus (`pl_rijmodus`). Zet `<body data-modus="rij|normaal" data-rijvorm="compact|ruim">`; `kiesVorm(w,h,vorige)` (h < 480 of w < 340, 24 px hysterese) bepaalt alleen de indeling. Bovenaan een strook: koelwater, toerental, accu (0142) als balkje + motorstatus (`PLMon.prev`). De rest is het paneel van de actieve monitor: caravan (radertje uit `caravanSchakelAdvies`, snelheidsboog met doelstreepje, verbruiksbalk uit `caravanVerbruikNiveau`, terrein, laatste coachtip) of Rit-monitor (stip per `PLWatch.tests` uit `_dekking`: wacht/ok/hit, plus de namen die iets zagen). Kleur uit `PID_LET_OP`; buiten `PID_HARD_LIMITS` grijs `?`; ouder dan 5 s grijs. Luide `PLMon._event` wordt één banner. Wikkelt `updPID`, `setConn`, `caravanRenderLive` en `PLMon._event`; schrijft alleen bij verandering; nooit bus-I/O. Scherm aan via `KeepAwake` of Wake Lock zolang aan én verbonden. PiP wint. Manifest: `resizeableActivity="true"`, geen vaste `screenOrientation`. Tests: `test-rijmodus.js`, `bproef-rijmodus.js` (`PL_AFDRUK=<map>` voor schermafdrukken) |
| — | `pidlane-bedrading.js` | 20 | `PLBedrading` — moet ALTIJD achteraan; controleert dat elke `typeof X === 'function'`-guard een geregistreerde naam is. Zie §19 |

### `native/` — de enige map met code die niet in de browser draait (11-09-2026)

Twee Java-bestanden, `PLMeetdienst.java` (de foreground service met zijn eigen
hartslag) en `PLMeetdienstPlugin.java` (de Capacitor-brug ernaartoe). Ze horen
in `android/app/src/main/java/nl/pidlane/app/`, en die map bestaat niet in de
repo: hij wordt elke build opnieuw gegenereerd uit het Capacitor-template.
`build-apk.yml` kopieert de bestanden er dus bij elke build in, leidt de doelmap
af uit de `package`-regel in de bestanden zelf, registreert de plugin in
`MainActivity` en injecteert de service plus zijn permissies in het manifest.

**Waarom ze hier staan en niet in de workflow.** Een heredoc in de YAML werkt
net zo goed en is onleesbaar: geen diff die iets zegt, geen test die hem
nakijkt, en native code die niemand ooit terugleest. `public/test-nativeschil.js`
legt deze bestanden naast de workflow en naast `pidlane-meetdienst.js`.

Sinds 22-09-2026 (#229) staat er ook `PLRender.java` plus `PLRenderPlugin.java`: een `WebViewListener` die `true` teruggeeft bij een rendercrash, zodat Android het proces — en daarmee de meetdienst — niet afschiet. Hij wordt ná `super.onCreate()` gekoppeld, want pas dan bestaat de bridge.

Sinds 30-09-2026 (#352) twee dingen erbij. `PLDradenPlugin.java` meet per draad de processortijd uit `/proc/self/task`, op een eigen draad (Capacitor draait alle plugin-aanroepen na elkaar op één draad). En `plspppatch.js` in de wortel patcht de SPP-plugin in `node_modules` vóór de build: die startte bij elke mislukte `connect()` een leesdraad die leeg ronddraaide tot het proces stopte. Het script werkt op vaste ankers en stopt met exit 1 als er een niet past. `native/spp-plugin-8.0.1/` bevat de twee originele bestanden als proefmateriaal voor `test-spppatch.js`; de injectiestap kopieert alleen `native/*.java` en raakt die submap niet.

Dit is géén buildstap voor de web-app — die heeft er nog steeds geen. Het is de
enige plek in de repo waar code staat die op Android draait in plaats van in de
WebView. Zie §11, 11-09-2026.

### De topbar-statuschip — vier bolletjes achter één (27-08-2026)

> Sinds 29-09-2026 zegt de chip in gewone taal wat er is (`#sysTxt`, gevuld
> door `sysTekst()` in `pidlane-uihelpers.js`): de autonaam, "Niet verbonden",
> "AI niet bereikbaar" of "Demo". Het woord "Systeem" zei niet waarover.

De topbar had vier losse chips naast elkaar: Voertuig (dossier-%), OBD, AI,
Run. Op smalle schermen kostte dat structureel ruimte voor iets dat ~95% van
de tijd toch gewoon groen stond. Ze zijn samengevoegd achter één
`#sysChip`/`#sysdot` — tik erop en de vier oorspronkelijke chips (zelfde ids,
zelfde onclick's, ongewijzigd) klappen uit in een dropdown; tik op één ervan,
of ernaast, en hij klapt weer dicht.

- **Kleur = de ernstigste van Voertuig/OBD/AI** (rood > oranje > groen),
  berekend in `updateSysDot()` (`pidlane-uihelpers.js`). **Run telt niet mee**:
  "niets draait op de achtergrond" is de normale staat, geen probleem — Run
  krijgt in plaats daarvan zijn telbadge (`#runTel`) doorgespiegeld naar
  `#sysTel`, zodat een actieve achtergrondtaak niet onzichtbaar wordt zodra de
  chips zijn ingeklapt.
- De `.attn`-waarschuwing (veel lege ECU-antwoorden, `pidlane-bt.js`) spiegelt
  om dezelfde reden mee naar `#sysChip` — anders verdwijnt die pulserende rand
  net als bij Run zodra alles is ingeklapt.
- Reparenting-truc identiek aan `toggleKebab()`: `.sys-drop` verhuist bij het
  openen naar `<body>` met `position:fixed`, want `.topbar` heeft
  `overflow:hidden` en zou een kind dat naar buiten uitklapt afsnijden.
- En passant weggehaald: `#statusPill`, een dode `getElementById` naar een
  element dat al niet meer in `index.html` stond sinds een eerdere
  topbar-ronde — het eigen commentaar zei het letterlijk ("vervangt de oude
  statusPill") maar de regel die ernaar zocht was blijven staan.

---

## 5. Waarom de volgorde vastligt

- **Alle modules zijn classic scripts.** Geen `type="module"`, geen IIFE-wrapper
  op moduleniveau. In `index.html` staan **217 inline `on*=`-handlers** die
  functies in de globale scope opzoeken. Een echte module of een IIFE om álles
  heen breekt die allemaal in één klap.
- Top-level `function` → globaal. Top-level `const`/`let` → gedeelde globale
  lexicale scope, zichtbaar voor élk later script. Gecontroleerd: **0 dubbele
  top-level declaraties** over alle modules (876 namen).
- `pidlane-data.js` moet vóór alles, want hij levert
  definitietijd-constanten.
- `pidlane-busgate.js` ná `pidlane-data.js` (heeft `PLBus.stats()` nodig) en vóór
  `pidlane-watchers.js`, dat hem raadpleegt. Staat in index.html direct vóór
  `pidlane-plload.js`, bij de rest van het buscluster.
- `pidlane-verify.js` vóór `pidlane-monitor.js` vóór `pidlane-watchers.js`:
  PLMon roept PLVerify aan, PLWatch routeert events via `PLMon._event`.
- `pidlane-caravan.js` vóór `pidlane-monitor.js`.
- `pidlane-pidgate.js` staat direct ná `pidlane-auth.js`. Strikt genomen is die
  positie vrij — niets in de gate draait op definitietijd — maar `activePIDs`,
  `manualPIDs`, `pidVals` en `_pidHealth` staan als top-level `let` in
  `pidlane-auth.js`, en die zijn pas ná uitvoering daarvan uit hun TDZ. Zou er
  ooit iets in de gate op definitietijd gaan draaien, dan valt het daar om.
  Laat hem dus staan waar hij staat.
- `pidlane-kwaliteit.js` staat direct ná `pidlane-pidgate.js`, om dezelfde
  reden: niets draait daar op definitietijd, maar het leunt op `getPidDef()`
  uit de gate en op `pidHist`/`pidVals` uit auth. `fv()` komt pas later
  (`pidlane-pids.js`) en dat mag, want het wordt alleen binnen functies
  aangeroepen — precies zoals het vóór de afsplitsing ook al ging.
- `pidlane-credits.js` en `pidlane-klant.js` zitten wél in een IIFE en hangen
  alleen `window.PLCredits` / `window.PLKlant` op. Alle verwijzingen over en
  weer (auth → PLKlant, fuel → PLCredits, klant → PLCredits) zijn runtime, geen
  definitietijd. **Hun positie is dus vrij.**
- `BLE_CHANNELS` staat bewust nog in `index.html`: definitietijd-referentie op
  `BLE_SERVICE2`.

**Bij het toevoegen van een script-tag: check of de module iets gebruikt dat
op definitietijd (niet in een functie) moet bestaan.** Zo niet, dan is de
positie vrij.

---

## 6. Backend — worker.js

### `worker.js` is de bron — vastgelegd 27-08-2026

Het bestand ziet eruit als build-uitvoer en dat wás het ook: `__defProp`,
`__name`, `worker_default`, `@__PURE__`-markeringen — allemaal esbuild. **De
esbuild-invoer bestaat niet meer en komt ook niet terug.** Er is geen
buildstap: Cloudflare Workers Builds pakt bij `git push` dit bestand zoals het
is. De bundel ís dus de bron, en iedereen bewerkt hem al maanden met de hand.

Dat stond nergens, en aan de vorm van het bestand is het niet af te lezen —
vandaar deze paragraaf. De afspraken die erbij horen:

| | |
|---|---|
| **Bewerken** | rechtstreeks in `worker.js`. Geen `src/`-map aanleggen: die loopt vanaf dag twee uit de pas met wat er draait. |
| **`__name`-conventie** | aanhouden. Elke top-level `function X` krijgt `__name(X, "X");` erachter; een functie-expressie krijgt `__name((...) => ..., "naam")`. |
| **Niet bundelen** | een bundler er opnieuw overheen halen herschrijft het hele bestand, maakt de diff onleesbaar en gooit het Nederlandse commentaar weg. Dat commentaar is hier de dure helft. |
| **Controle** | `plcheck.sh` doet `node --check worker.js`; de testgate in CI doet hetzelfde. |

De `__name`-conventie is geen cosmetiek: `__name` zet de `.name` van de
functie, en dát is wat er in een stacktrace in de Cloudflare-logs staat. Sla je
het over, dan heet je functie daar `(anonymous)` op het moment dat je hem het
hardst nodig hebt.

> **Weg per 27-08-2026: de `//# sourceMappingURL=worker.js.map` aan het eind.**
> Die `.map` heeft in deze repo nooit bestaan — restant van de build waar dit
> ooit uit kwam. Hij kostte een 404 bij elke devtools-sessie en suggereerde dat
> er ergens een originele bron lag. Die ligt er niet.

De volledige versie van deze afspraak staat ook in de kop van `worker.js` zelf,
want dat is waar iemand hem nodig heeft.

### Endpoints

Endpoints (alles hieronder moet óók in `run_worker_first` in `wrangler.toml`
staan, anders wordt het als bestand geserveerd en krijg je een 404 die eruitziet
als een routingfout):

| Route | Doet |
|---|---|
| `/auth/login` | zakelijke login; valideert tegen `gebruikers` (D1) + `USERS_JSON`-secret, geeft HMAC-token (12u) |
| `/v1/messages` | Anthropic-proxy **+ tegoedcontrole en afboeking voor klantaccounts** (zie §8) |
| `/v1/ping` | dezelfde poorten als `/v1/messages` (sessie, rol, sleutel) **zonder het model aan te roepen**; GET, kost niets — de keten-test na het inloggen (#179) |
| `/airtable/log`, `/airtable/veldlab`, `/airtable/reference` | logregels, veldlab-sessies en referentie, alle drie in D1 (de namen zijn gebleven; de app kent die adressen) |
| `/verbind/profiel` | de kennisbank van het verbindprofiel (#388, 03-10-2026): één record per verbinding in de D1-tabel `verbindprofielen` — VIN-pseudoniem, WMI, merk/model/jaar, adapter, protocol, ATST, groep. Staat níét in `run_worker_first` en werkt toch: een pad zonder bestand valt door naar de Worker (nagemeten op 06-10-2026: 20 records sinds 03-10) |
| `/session/create,connect,state,telemetry,close` | remote-sessies (Durable Object) |
| `/pair/create,claim,poll` + `/code/create,resolve` | QR-pairing, 10-cijferige sessiecodes |
| `/expert/koppelcode` | **vaste expert** (#646, 29-10-2026): personeel (`isPersoneel()`: geen klant, demo of legacy) maakt een code van 8 tekens, 7 dagen, één keer te gebruiken (`kp_expertcode`). De klant koppelt met `/klant/platform` `expert_koppel {koppelcode, akkoord: KP_EXPERT_VERSIE}` (eigen akkoord, tekst `KP_EXPERT_TEKST`), ziet `experts` en trekt in met `expert_ontkoppel {id}` (`kp_expert`). `/session/create` van een klant zet de vaste experts in de DO (`op vast`); de expert stuurt na het verbinden `identiteit {token}` en de DO geeft die socket volledig (`socketNiveau`). Verzoeken van zo'n socket krijgen `vast:true`; de klant trekt in met `toestemming {vastIntrekken:true}`. De inlognaam van de expert gaat nooit naar de klant (`metaVoorSocket`). Tests: `test-vasteexpert.js`, `bproef-toestemming.js` |
| `/klant/registreer`, `/klant/login` | zelfregistratie en login van consumenten (tabel `Klanten`, rol `klant`) |
| `/klant/onboarding` | akkoorden vastleggen + de bevestigingsmail sturen |
| `/klant/bevestig` | link uit die mail: eenmalig proeftegoed uitkeren (zonder login; `StartTegoedGegeven` is de grendel) |
| `/klant/bevestig-aanvraag` | bevestigingsmail opnieuw, 3 per uur per account |
| `/klant/mij` | eigen account + saldo opvragen |
| `/klant/wachtwoord` | wachtwoord wijzigen (ingelogd) |
| `/klant/reset-aanvraag`, `/klant/reset-uitvoeren` | wachtwoordherstel per mail (token-hash in `klanten`) |
| `/klant/admin-wachtwoord` | noodklep: admin zet handmatig een klantwachtwoord |
| `/klant/platform` | **Mijn voertuigen** (27-09-2026). POST `{actie, …}`, alleen voor klanten. Acties: `stand`, `akkoord`, `alles_wissen`, `voorkeuren`, `voorkeuren_opslaan` (die twee zonder akkoord: geen voertuiggegevens), `voertuig_opslaan/archiveer/herstel/verwijder`, `status_opslaan`, `rapport_opslaan`, `rapporten`, `rapport`, `rapport_verwijder`, `rit_opslaan`, `ritten`, `rit_label`, `versnelling_opslaan`, `issues`, `issues_bijwerken`. Akkoordversie `2026-09-27b` sinds ritlabels en het versnellingsmodel erbij kwamen. Bij `stand` wordt de accountstatus elke keer gelezen uit `klanten` (D1); geblokkeerd is meteen dicht (#327, `test-klantstatus.js`). Opslag in D1 (`LOGDB`, tabellen `kp_*`, schema `KP_SCHEMA` + `KP_MIGRATIES` = `schema.sql`, dat de Worker zelf aanmaakt; een migratie mag alleen met "duplicate column" falen). Sleutel = SHA-256 van het e-mailadres, **niet** het adres. Het kenteken is AES-GCM-versleuteld met `KENTEKEN_SLEUTEL`; zonder die secret wordt het niet bewaard. De VIN staat er alleen als pseudoniem. Eerst een eigen akkoord (`kp_akkoord`). Hoogstens 3 actief en 10 in totaal. Wordt het account verwijderd, dan komt er meteen een blokkade in `kp_akkoord`; de nachtelijke opruimer wist eerst D1 en dan pas het Airtable-record. Test: `test-klantplatform.js` |
| `/credits/redeem` | activatiecode inwisselen (tabel `TokenCodes`), atomair via een Durable-Object-slot; **vraagt een klantsessie** — zonder account wordt er niets afgestempeld (02-09-2026) |
| `/admin/klanten` | klantbeheer voor beheer.html (GET/POST) |
| `/admin/codes` | activatiecodes genereren en beheren (GET/POST) |
| `/admin/users` | zakelijk gebruikersbeheer |
| `/admin/tabel` | de bekende bronnen lezen (GET) — Airtable én D1 — één record wijzigen, wissen, of (D1) opruimen na tellen (POST) — zie **De adminbrowser** hieronder |
| `/admin/d1` | de logdatabase als geheel: overzicht over álle rijen, één rit compleet en het logarchief (GET); SQL-console die alleen leest, logregels archiveren (eerst proef), en meetopdrachten aanmaken, bewaren, activeren, uitzetten (POST) — zie **De databasekant** hieronder |
| `/admin/tabel` | de bekende bronnen lezen (GET) — sinds 01-10-2026 allemaal D1 — één record wijzigen, wissen, of (D1) opruimen na tellen (POST) — zie **De adminbrowser** hieronder |
| `/admin/d1` | de logdatabase als geheel: overzicht over álle rijen en één rit compleet (GET); SQL-console die alleen leest, en meetopdrachten aanmaken, bewaren, activeren, uitzetten (POST) — zie **De databasekant** hieronder |
| `/admin/bronnen` | de kennisbronnen van buiten (OBDb, RDW, NHTSA): GET de laatste stand uit D1 (`bron_stand`), POST alles nu nalopen — bereikbaar, nog de vorm die de app leest, veranderd sinds vorige keer. Draait ook in de nachtronde. Optioneel secret `GITHUB_TOKEN` tegen de GitHub-limiet. Test: `test-bronnen.js`, `bproef-beheerpagina.js` deel 7c (16-10-2026) |
| `/api/config` | de app-instellingen: GET voor elke ingelogde sessie, POST alleen beheer. Sinds 01-10-2026 in D1 (`app_config`, `CONFIG_SCHEMA` = `schema.sql`); de Worker zette AppConfig één keer zelf over uit Airtable en noteert dat in `d1_overzet`. Test: `test-appconfig.js` |
| `/proxy` | generieke uitgaande proxy (RDW/NHTSA), whitelist op host |
| `/download/*`, `/version.json` | APK uit R2 |
| `/beheer` | de beheerpagina (`admin/beheer.html`, als tekst ingebundeld) — alleen na `ADMIN_TOKEN` via een formulier, dan een HttpOnly-cookie van 12 uur; zonder token alleen een tokenveld. `POST /beheer/uit` wist de cookie |
| `/health` | statuscheck |

**De adminbrowser — `/admin/tabel` (04-09-2026).** Er waren drie leesroutes
voor het beheer (klanten, codes, gebruikers) en geen enkele voor het logboek of
het veldlab. Wie wilde weten wat de app de afgelopen week gemeld had, moest in
Airtable zelf gaan kijken — en dat is het moment waarop iemand met een
browsersessie in de verkeerde base belandt. Deze route leest elke tabel die het
beheer nodig heeft, achter dezelfde `ADMIN_TOKEN`, en geeft de ruwe velden
terug zodat `admin/beheer.html` er een lijst of een grafiek van maakt.

Drie ontwerpkeuzes, en alle drie zijn ze een grendel en geen netheid:

| begrip | wat het doet | waarom |
|---|---|---|
| **witte lijst** | `ADMIN_BRONNEN` koppelt een sleutel (`log`, `klanten`, …) aan een D1-tabel; `at` wijst naar `D1_TABELLEN`, zodat beheer een tabel die nog niet overgezet is meteen aanmaakt | een route die een vrije tabelnaam aanneemt, is met één gelekte `ADMIN_TOKEN` een sleutel tot de hele database. Tot 01-10-2026 was dat het hele Airtable-account, ook bases buiten PidLane |
| **`beschermd`** | die velden zijn hier niet te schrijven: `Saldo`, `PassHash`, `ResetToken`, `ResetVerloopt`, `Email` (klanten) en `PassHash`, `User` (gebruikers) | `Saldo` hoort door `metSaldoSlot()` (#82, #93) — een PATCH hierlangs brengt precies die race terug. `PassHash` hoort door `hashPassword()`: een met de hand ingetikte waarde is een hash die op niets slaat, en dan kan niemand meer inloggen |
| **`geheim`** | die velden verlaten de Worker niet; er komt `••• verborgen` voor in de plaats | een hash en een resettoken zijn genoeg om een account over te nemen. `••• verborgen` in plaats van leeg, zodat je wél ziet dát er een wachtwoord staat |

`AppConfig` staat bewust op alleen-lezen: `/api/config` keurt de sleutel en de
lengte en bewaart de waarde als JSON. Een wijziging langs die route heen slaat
dat over. Sinds 01-10-2026 is het een D1-bron (`app_config`), zie §7.

Gedekt door `test-adminbron.js` (witte lijst, masker, grendels, wisgrenzen,
zoekformule-ontsnapping, de terugval bij een onbekend sorteerveld) en door vijf
mutaties in `plmutate.sh`. `test-klant-aanmaken.js` dekt de nieuwe actie
`aanmaken` op `/admin/klanten` — inclusief de tegenproef dat een ruw wachtwoord
nergens in de verzendbody terechtkomt.

**De databasekant — `/admin/d1` (24-09-2026).** `/admin/tabel` toont één bron
als lijst. Wat daar niet past zijn vragen over de hele database (hoeveel, per
dag, wat deed deze rit) en één handeling die bij geen enkele bron hoort: een
meetopdracht aanzetten zet de andere uit. Vier regels:

| wat | hoe | waarom |
|---|---|---|
| **cijfers** | SQLite telt over de hele tabel, elk deel in een eigen `try` met de fout in `fouten` | het Logboek telt wat er opgehaald is; een ontbrekende tabel hoort het logdeel niet mee te sleuren |
| **leesconsole** | `SELECT * FROM (<vraag>) LIMIT 501`, en daarvóór een tekstkeuring zonder tekstwaarden en commentaar | in een subquery past geen schrijfstatement; de keuring is de tweede laag. Elke laag apart uitzetten is rood (`test-admind1.js`, deel 2 en 3) |
| **één actieve opdracht** | activeren draait `Actief = 0` voor de rest en `Actief = 1` voor deze in één `batch()` | op 22-09 stonden er negen aan en won de verkeerde; een batch is in D1 één transactie |
| **`Gewijzigd`** | zet de Worker zelf; `Actief`, `Gewijzigd` en `id` zijn niet met de hand te schrijven | de app kiest op die tijd — bijstellen is stil kiezen welke opdracht rijdt |
| **logarchief** (01-10-2026) | `logArchiveren()`: regels ouder dan de termijn per rit (of per dag zonder rit) samengevat in `log_archief`, dan gewist — archiefrijen en `DELETE` in één `batch()`. Uitkomsten blijven in `logregels`; geen User/VIN in het archief. De nachtronde doet het met `LOG_BEWAARDAGEN`, de knop in beheer.html na een proefdraai | een kaal `DELETE` gooide het verloop van een rit weg; los archiveren en wissen kan een rij achterlaten die de volgende ronde dubbel telt (`test-logarchief.js`) |

Gedekt door `test-admind1.js` (op echte SQLite uit `schema.sql`), mutaties in
`plmutate.sh`, en deel 7 van `bproef-beheerpagina.js`. De meetopdrachten die
hier tot 06-12-2026 stonden zijn vervangen door het ritverslag hieronder; de
tabellen `meetopdrachten` en `opdracht_uitkomsten` staan nog in D1, met data,
maar niets leest of schrijft ze nog.

**Het ritverslag en de ritvragen (06-12-2026).** Eén weg van rit naar antwoord:

| stap | waar | wat |
|---|---|---|
| opnemen | `pidlane-ritverslag.js` (app, alleen beheerder) | zie §4, rij 58b |
| opslaan | `POST /rit/verslag` (sessie met rol admin, `X-Rit-Id`, `X-Rit-Gzip`) | ruw gzip in R2 op `ritten/<id>.json.gz`, een rij in `ritverslag` (D1); hoogstens 8 MB; dezelfde id opnieuw vervangt (tussentijdse en eindupload) |
| beoordelen | `RITVRAGEN` in `worker.js` | elke vraag over elk verslag: `beantwoord`, `tegenbewijs`, `niet-gezien`, `beoordelen` (ook als de vraag gooit) → `rit_antwoord`, per upload eerst gewist |
| stand | `ritStand()` | `klaar` na `RIT_KLAAR_NA` (2) ritten met antwoord en geen later tegenbewijs; `tegenbewijs` als de laatste dat zei |
| lezen | `GET /rit/vragen` (admintoken of beheerdersessie), `?rit=`, `?verzoeken=1`; `GET /rit/ruw?id=` | beheer.html → Ritvragen |
| opruimen | nachtronde `ritOpruimen()` | ruw na `RIT_RUW_DAGEN` (30) uit R2, `ruw_weg` gezet; rij en antwoorden blijven |

Een vraag erbij is een regel in `RITVRAGEN` plus een toets in
`test-ritvragen.js` (laadt het echte blok uit `worker.js`). Waarom dit het
oude model verving staat in `PIDLANE-ARCHIEF.md` onder 06-12-2026.

**Secrets** (nooit in de repo): `AIRTABLE_TOKEN`, `ADMIN_TOKEN`,
`SESSION_SECRET`, `USERS_JSON`, `ANTHROPIC_API_KEY`, en voor wachtwoordherstel
per mail `MAIL_API_KEY` + `MAIL_FROM`. Zonder die laatste twee antwoordt
`/klant/reset-aanvraag` met `mail_not_configured` en loopt herstel via
`/klant/admin-wachtwoord`.

**Worker-variabelen** (allemaal met werkende standaard in de code, alleen
invullen om te overschrijven):

| Variabele | Standaard | Doet |
|---|---|---|
| `TOKEN_TTL_HOURS` | 12 | geldigheid sessietoken; een nieuw wachtwoord, een andere rol of een gewist/uitgezet account beëindigt hem eerder (`sessieGeldig()`, hoogstens 30 s later door de cache per isolate) |
| `PBKDF2_ITERS` | 100000 | wachtwoord-hashing; **Workers staat niet méér toe** |
| `KLANT_START_SALDO` | 60 | proeftegoed na e-mailbevestiging |
| `APP_BASE_URL` | `https://app.pidlane.nl` | basis voor de herstellink |
| `MAIL_API_URL` | Resend | andere mailprovider |
| `RL_REGISTREER` | 25/uur/IP | rem op zelfregistratie |
| `RL_RESET` | 3/uur/adres | rem op herstelmails |
| `CREDIT_PER_1K_IN` | 0.35 | credits per 1000 invoertokens |
| `CREDIT_PER_1K_UIT` | 1.75 | credits per 1000 uitvoertokens |
| `CREDIT_MIN` | 1 | minimum per AI-call |

### Activatiecodes inwisselen — waarom er een slot omheen zit

Airtable kent geen transacties, dus twee gelijktijdige verzoeken met dezelfde
code konden allebei slagen. `/credits/redeem` pakt daarom eerst een kortstondig
slot in een Durable Object met de naam `redeem:<code>` (`redeem-lock` /
`redeem-unlock` in `RemoteSessionDO`), leest de code binnen dat slot opnieuw en
stempelt hem pas daarna af.

Het slot is bewust **niet** de administratie van "code is op" — dat blijft het
veld `Gebruikt` in Airtable. Handmatig uitvinken werkt dus gewoon, en een
verzoek dat halverwege sneuvelt blokkeert een code niet voorgoed: het slot
verloopt na 30 seconden.

`GebruiktOp` is een **dateTime**-veld. Er moet dus een geldige ISO-tijd in.
Tot 31-07-2026 schreef de Worker daar een zelfgemaakte "stempel" met een
willekeurig staartje in, zonder `typecast` — als datum ongeldig, dus Airtable
gaf 422 en inwisselen werkte vermoedelijk helemaal niet. `Vervalt` is een
**date**-veld (`YYYY-MM-DD`); de controle kan sinds 31-07-2026 ook overweg met
een volledige ISO-tijd, voor als dat veldtype ooit verandert.

**Rollen.** `auth()` levert `{u, r, l}`. `r` is `admin`, `user`, `demo` of
`klant`. Demo en het oude `legacy`-token hebben geen AI-toegang; `klant` wel,
maar tegen tegoed. Een klanttoken kan nooit voor een beheerderstoken doorgaan.

---

## 7. Data

**Cloudflare D1** (`pidlane_log_db`, binding `LOGDB`) is de opslag, sinds
01-10-2026 voor alles (#327). Tot dan was het **Airtable**, met D1 alleen
voor de logregels (22-09) en Mijn voertuigen (27-09); de werkruimte liep
steeds tegen het gratis plafond van 1.000 API-calls per maand aan. Het
besluit van 20 jul 2026 staat nog: geen MariaDB/Synology, te veel onderhoud.

| tabel in D1 | was in Airtable | sleutel in `D1_TABELLEN` |
|---|---|---|
| `gebruikers` | Config · `Users` | `gebruikers` |
| `klanten` | Config · `Klanten` | `klanten` |
| `tegoedcodes` | Config · `TokenCodes` | `codes` |
| `kasboek` | Config · `TokenLog` (`tblCrXVqEbaPTQQ2S`) | `kasboek` |
| `veldlab_sessies` | Veldlab · Sessies (`tblwbyWN1L6AKwgoy`) | `veldlab` |
| `referentie` | Veldlab · Referentie (`tblkfxKcjR6gf0Ahe`) | `referentie` |
| `app_config` | Config · `AppConfig` | (eigen code, `CONFIG_SCHEMA`) |

**Hoe het werkt.** Eén laag in `worker.js`: `D1_TABELLEN` noemt per tabel
de velden (de Airtable-veldnamen, als kolomnamen), `d1Tabel()` maakt de
tabel aan en zet hem bij de eerste aanroep **één keer zelf over** uit
Airtable (genoteerd in `d1_overzet`), en `atZoek/atHaal/atPatch/atMaak/
atWis/atAlle/atUpsert` geven records in Airtable-vorm terug
(`{ id, createdTime, fields }`, met het oude rec-id). Daarna leest de Worker
Airtable niet meer; **wat daar nog met de hand verandert, ziet de app niet**.
Wijzigen gaat via `beheer.html`. Schema: `D1_SCHEMA` = `schema.sql`
(`test-d1laag.js`). Tests gebruiken de echte laag via `pltest-d1.js`.

Een vinkje komt terug als `true`/`false`; bij Airtable kwam een uitgevinkt
vinkje als "geen veld" terug, waardoor `Active` uitzetten bij gebruikers
niets deed. De bases bestaan nog (Config `appUAuyRxK18T7ImK`, Veldlab
`apphsUwG4WAeWjEwH`, Logs `appdRasY8ZVJCMkPJ`) en `AIRTABLE_TOKEN` is alleen
nog nodig zolang een tabel niet overgezet is.

**Twee soorten accounts, bewust gescheiden.** `Users` zijn logins op
gebruikersnaam voor **personeel** — de beheerder, een monteur, de noodingang.
Die draaien op de sleutel van de beheerder en verbruiken geen tokens. Er hoort
géén abonnement bij; dat woord stond hier tot 02-09-2026 en het abonnement
bestaat niet (#49). `Klanten` zijn zelf-geregistreerde consumenten op
e-mailadres, met een `Saldo`-veld. Het inlogveld
herkent het verschil aan de `@`. Een lek of fout aan de consumentenkant raakt de
zakelijke accounts niet.

**Referentie-pipeline:** elke echte adapterverbinding wordt automatisch een
meetsessie. PID-kwaliteit wordt geclassificeerd als `ok` / `unsupported` /
`expected_missing` / `implausible`. Schone surveys (≥2 onafhankelijke
bevestigingen per `merk|model|jaar|CALID`-cel) promoveren naar de
Referentie-store met p5/p50/p95-bereiken per PID.

### De VIN — twee uitgaande paden, één pseudoniem

Een VIN is via het RDW herleidbaar tot een kentekenhouder, dus hij hoort niet
ruw in Airtable. Er zijn precies **twee** plekken waar voertuigdata de telefoon
uit gaat, en ze zijn allebei op een andere dag gedicht — dat is het waard om te
onthouden, want de eerste fix wekte de indruk dat het klaar was:

| Pad | Functie | Dicht sinds |
|---|---|---|
| Veldlab-sessies → `Sessies` | `_vlSchoonVoorVerzending()` in `pidlane-veldlab.js` | 25-08-2026 |
| Logregels → `Logs` | `_plVinVoorLog()` in `pidlane-auth.js` | 27-08-2026 |
| App-logbuffer → testrunverslag | `_plVinVoorLog()` op de schrijvers | 03-09-2026 |
| Bugmelding → `Logs` (Type=bug) | `_bugDiagMetVin()` → `_plVinVoorLog()` in `pidlane-auth.js` | 30-09-2026 |
| Expert op afstand → Worker (vstate) | `_vinVoorExpert()` in `pidlane-remote.js` (WMI + pseudoniem); `vstateZonderVin()` in `worker.js` als tweede deur | 17-10-2026 |

Het tweede pad was het ergere van de twee en werd bij de eerste ronde gemist:
`logToSheets()` schreef de volledige VIN in een **eigen kolom**, op élke
logregel, met de kolom `User` in dezelfde rij. Niet weggestopt in een JSON-blob
zoals bij Veldlab, maar gewoon zichtbaar in de tabel.

**Het derde pad is op 02-09-2026 gevonden en op 03-09 gedicht** (`#102`). Deze
tabel was twee keer compleet en was het geen van beide keren. `_plVinVoorLog()`
beschermde de route naar Airtable, niet de logbuffer waar die route uit put —
en het testrunverslag exporteert die buffer integraal. Het is ook het pad met
de ruimste bestemming: bij de andere twee gaat er een kolom naar een tabel die
alleen ik zie, hier kiest de gebruiker zelf waar het bestand heen gaat.

Er bleken **drie** schrijvers te zijn, niet twee. Naast `pidlane-bt.js` en
`pidlane-pids.js` drukte de profielproef van blok 1 bij een FOUT de huidige VIN
áf plus die van élk profiel dat ooit op het toestel was opgeslagen — één
melding die niet één auto lekt maar alle auto's die dat toestel heeft gezien.

De vorm die er nu staat is `…766507 (JMZ:9f2c…)`: de laatste zes tekens zodat je
je eigen auto herkent, en het pseudoniem dat hetzelfde staartje draagt als de
Airtable-logkolom, zodat een logregel te koppelen blijft aan een
Veldlab-sessie.

**Het vierde pad blijft open, en dat is besloten op 03-09-2026 (#109).**
`_voertuigRegels()` in `pidlane-export.js` zet de volledige VIN in de kop van
élk geëxporteerd rapport en élke PDF. Dat is **geen vergeten pad maar een
opengelaten pad**, en het staat hier zodat die twee niet meer door elkaar te
halen zijn — dat is de hele les van #102, waar deze tabel twee keer "compleet"
was en het geen van beide keren was.

| Pad | Functie | Stand |
|---|---|---|
| Rapport-/PDF-export → bestand | `_voertuigRegels()` in `pidlane-export.js` | **volledige VIN, met opzet** |

De reden. Een geëxporteerd rapport is een **werkstuk over een auto**, geen
diagnosebestand over de app. Gaat het naar een klant, een garage of een
keuring, dan is de VIN precies het veld dat het rapport aan díé auto
vastknoopt; maskeren maakt het onbruikbaar voor waarschijnlijk het
belangrijkste gebruik dat het heeft. Bij #102 lag dat andersom: daar voegde de
VIN niets toe aan een testrunverslag, en deden de laatste zes tekens plus het
pseudoniem hetzelfde werk.

Wat dit besluit **niet** zegt. Het rekt de regel uit `CLAUDE.md` niet op: een
VIN gaat nooit ruw naar Airtable of naar een van onze eigen bestemmingen. Het
verschil is de bestemming — hier kiest de gebruiker zelf waar het bestand heen
gaat, en hij weet dat hij een rapport over zijn auto exporteert. Zou er ooit
een pad bij komen dat een rapport automatisch ergens heen stuurt, dan valt dat
niet onder dit besluit en is het een nieuwe vraag.

De afgewogen alternatieven staan in #109 en zijn niet gekozen: maskeren zoals
#102 (kost de koppeling aan het voertuig) en een vinkje bij het exporteren
(inhoudelijk het beste, maar een extra stand die in elk exportpad mee moet en
onderhoudslast is hier een harde ontwerprandvoorwaarde).

**Eén randgeval uit dezelfde zoektocht, bewust blijven staan.**
`pidlane-bt.js` rond regel 2292 logt bij een mislukte VIN-lezing de ruwe
ELM-antwoorden, en die hex kan een VIN bevatten die de parser net niet
accepteerde. Zwakker dan een leesbare VIN, en de regel heeft echte
diagnosewaarde — hij bestaat om te kunnen zien of de auto zwijgt of de parser
faalt. Genoemd zodat hij niet ongemerkt blijft, niet omdat hij weg moet.

`bproef-vinlek.js` bewaakt dit voortaan op de manier die bij de les hoort: hij
toetst niet de drie aanroepen maar **de buffer**. Dat is de enige vorm die ook
een vierde schrijver vangt die nog niet bestaat.

Beide paden delen één functie, `_vlVinPseudoniem()`: `SHA-256(zout + VIN)`,
eerste 16 hextekens. Dezelfde auto krijgt daardoor in beide tabellen hetzelfde
staartje en logregels blijven te koppelen aan een Veldlab-sessie — precies
waarvoor de VIN-kolom werd gebruikt. Veldlab bewaart daarnaast de `wmi` (de
eerste drie tekens, de fabrikantcode); de logkolom `VIN` bevat sinds 27-08 de
vorm `JM3:9f2c…`.

> **De kolom heet nog steeds `VIN` en dat blijft zo.** Een nieuwe naam is een
> veld dat in de Airtable-logtabel niet bestaat, en `typecast: true` maakt geen
> velden aan: dat geeft 422 `UNKNOWN_FIELD_NAME` en dan valt álle logging om.
> De inhoud is veranderd, de kolom niet.

**Dit is pseudonimisering, geen anonimisering.** Het zout staat in clientcode en
is dus niet geheim; wie een VIN al kent kan hem toetsen. Onder de AVG blijft een
pseudoniem een persoonsgegeven. De vier teksten die dat aan de gebruiker
uitleggen — het akkoordscherm in `pidlane-klant.js`, `privacy.html`, de
BT-disclosure in `pidlane-privacy.js` en de foutmelding in `worker.js` — zeiden
tot 27-08-2026 alle vier "geanonimiseerd". `test-toestemmingstekst.js` bewaakt
sindsdien dat die claim niet terugkomt; `test-vin-anoniem.js` bewaakt het
gedrag van beide paden. Die twee horen bij elkaar: de een toetst wat de code
doet, de ander of we er eerlijk over zijn.

Een derde stuk hoort hierbij: een akkoord dat vóór de correctie is gegeven, is
gegeven op de onjuiste tekst en telt niet meer. `klantPubliek()` in `worker.js`
rekent dat uit als `akkoordActueel` (§11, "Opgelost op 27-08"), getest in
`test-akkoord-heraccorderen.js`.

---

## 8. AI-integratie

- Model: `claude-sonnet-5` (standaard in `apiFetch`); snelle antwoorden gaan
  op `claude-haiku-4-5-20251001`. De Worker heeft `claude-sonnet-4-6` als
  terugval, maar de app stuurt altijd een expliciet model mee.
  `thinking:{type:'disabled'}` is correct voor
  Sonnet; Haiku laat het veld weg.
- AI Gateway-route:
  `gateway.ai.cloudflare.com/v1/11390e49dd8b8cd940f262cc35c41b94/pid-lane/anthropic/v1/messages`
- Alle AI-calls lopen door `apiFetch()` in `pidlane-fuel.js`. Eén haak, twintig
  aanroepplekken. Bij `stop_reason: max_tokens` doet hij tot 2 vervolgcalls.
- Systeemprompt bevat **regel 7**: conditionele, rijsituatie-afhankelijke
  referentiebereiken. Zonder die context beoordeelt de AI een caravanrit als
  een zieke auto.
- AI-contextinjectie is gecentraliseerd in `apiFetch`, met deduplicatie.
- **De aanlevering** (`PLAanlevering`, 11-09-2026, #188) hangt als zesde blok
  aan diezelfde haak: dekking (welke sensoren deze analyse nodig had en welke
  ontbreken, mét reden), de onderbrekingen met hun naam, het kwaliteitsblok en
  vijf weegregels. Standaard aan, leeg als er niets gemeten is, uit te zetten
  met `{meet:false}` als vijfde parameter van `apiFetch`. Zie §11 11-09.
  **Sinds 20-10-2026 maakt de meetfase die parameter:**
  `PLVerzamel.aanlevering(uit, vraag, profiel)` neemt het profiel uit de
  meting en geeft als `zichtbaar` de sensoren mee die `promptBlok` liet zien.
  Die zijn daar al beoordeeld, over het hele venster (MEETKWALITEIT
  TWIJFELACHTIG); het DATAKWALITEIT-blok van de aanlevering oordeelt alleen
  over de dekking daarbuiten, op de live waarde. Eén oordeel per sensor. Een
  aanroeper zet dus géén eigen DATAKWALITEIT-blok of correlatielijst meer in
  zijn prompt. Ook de AI-Automonteur en de opname lopen sinds #565 via
  `vanBron` + `promptBlok` + `PLVerzamel.aanlevering`, zonder scherm.

### Twee accountsoorten, één verdienmodel — besluit 03-09-2026 (#49)

**Vastgelegd, niet meer open.** `Klanten` + credits is het model voor iedereen
die zich van buiten registreert — consument én garage. `Users` is wat het
feitelijk al was: **personeel**. De beheerder, een monteur, de noodingang. Een
beheerrol, geen klantcategorie. Een zakelijke garage krijgt een klantaccount
met een grote of periodiek bijgevulde bundel: zelfde mechanisme, ander bedrag.

**Het doorslaggevende argument is niet de omzet maar de kostenblootstelling.**
Bij tien garages die je persoonlijk kent is een onbegrensd account prima. Bij
vijfhonderd geregistreerde gebruikers kan één enthousiaste gebruiker — of één
lus in onze eigen code — in een nacht meer kosten dan een maand omzet, en dat
merk je pas op de factuur. Credits maken dat structureel onmogelijk: niemand
kan meer kosten dan hij gekocht heeft. Dat is geen prijsmodel maar een
veiligheidsklep. De marge (ruwweg 19×, ~95% bruto) is een gevolg, geen reden.

**Wat dit in de code betekent, en wat níét.** De grens staat in één regel in
`handleMessages`: `if (session.r === "klant" && !clientKey)`. Een `user` valt
daarbuiten en zijn calls lopen op de sleutel van de Worker — dat is precies de
bedoeling, want personeel is geen klant. Wat er dus **niet** komt is een tweede
betaalmodel voor `Users`; dat was juist de variatie die dit besluit wegneemt.

**Play beslist dit niet.** Credits verkopen in de app raakt Play's
betaalregels (#42), maar een abonnement is ook digitale content, dus dat
ontsnapt er niet aan. Het enige model dat de regels volledig vermijdt is
"gratis app, de beheerder betaalt de rekening" — en dat is nou juist het
onbegrensde model. Play beslist dus niet credits-versus-vast, Play beslist hoe
het geld binnenkomt. Die vraag ligt er in beide gevallen.

**Zichtbaar gevolg in de app.** "👤 Mijn account" staat achter `isKlant()` en
is dus weg bij rol `user` — dat is dit besluit, geen bug. Zie #69, dat op deze
grond gesloten is.

**Twee gaten die dit besluit niet dicht** en die daarom hun eigen issue hebben
gekregen in plaats van met #49 mee te sluiten: het proeftegoed van 25 credits
staat in localStorage en groeit terug bij het wissen van app-gegevens, en
promptcaching staat uit terwijl de systeemprompt plus `AUTO_KENNIS` bij elke
analyse opnieuw meegaat.

### Tegoed — waar wordt er geteld

**Afrekenen gebeurt in de Worker, niet in de app** (sinds 31-07-2026). Daarvóór
schatte `pidlane-credits.js` de kosten en riep daarna `/klant/saldo-muteer` aan.
Dat is een verzoek, geen controle: wie dat verzoek blokkeerde of localStorage
wiste, gebruikte de AI gratis.

Nu, in `handleMessages`:

1. Is de rol `klant` én gebruikt hij onze API-sleutel, dan wordt eerst het saldo
   uit `klanten` (D1, sinds 01-10-2026; daarvóór Airtable) gelezen. Te weinig →
   **402** vóór er iets naar Anthropic gaat. Klantentabel onbereikbaar → **503**,
   bewust dicht: een storing mag geen gratis AI opleveren.
2. Na een geslaagd antwoord wordt afgeboekt op het **echte** verbruik uit
   `usage`, niet op de schatting. Daardoor tellen vervolgcalls bij `max_tokens`
   ook mee — die waren voorheen gratis.
3. Het saldo ná afboeking gaat mee terug in de header `X-PidLane-Saldo` (staat
   in `Access-Control-Expose-Headers`). `apiFetch` leest die uit en zet 'm door
   naar `PLCredits`, zodat de teller de server volgt en niet de schatting.
4. Een fout van Anthropic (429, 500) kost de klant niets.
5. Brengt iemand zijn eigen API-sleutel mee, dan betaalt hij Anthropic al
   rechtstreeks en rekenen we niets af.

`pidlane-credits.js` doet nog twee dingen: het kostenvenster vóóraf tonen en de
teller in beeld bijwerken. Het raakt het saldo op de server niet meer aan — zou
het dat wél doen, dan betaalt de klant dubbel.

**De kostenformule staat dubbel** en moet dat blijven doen: `_credits()` in
`pidlane-credits.js` voor het venster vooraf, `tegoedKosten()` in `worker.js`
voor de echte afboeking. Wijzig je er één, pas de ander aan — of zet de tarieven
via Worker-variabelen zodat alleen de schatting nog in de app staat.

### Kasboek — TokenLog

**Gebouwd op 08-09-2026 (#83), en deze alinea staat nu terecht in de
tegenwoordige tijd.** Elke mutatie op een tokensaldo krijgt een regel in
`TokenLog` (Config-base), geschreven door `tegoedLog()` in `worker.js`. Vier
bronnen, zes aanroepen: `ai-call` (afgeboekt én mislukt), `code-ingewisseld`
(bijgeboekt én afgestempeld-maar-niet-bijgeboekt), `proeftegoed` en
`admin-mutatie` (bijboeken en zetten).

Velden: `Moment`, `Klant`, `Soort`, `Credits` (negatief bij afboeken),
`SaldoNa`, `TokensIn`, `TokensUit`, `Model`, `Details`.

**Drie regels die vastliggen**, en die alle drie in `test-kasboek.js` een
tegenproef hebben:

1. **Het kasboek is administratie, geen bron van waarheid.** Het saldo staat in
   `Klanten.Saldo`. Een mislukte logregel mag een call daarom nooit laten
   stranden: alles staat in een `try` en het wegschrijven gaat via
   `ctx.waitUntil`. Die `ctx` had geen van de vier handlers — dat was het eerste
   wat je tegenkwam, en het is nu doorgegeven vanuit `worker_default.fetch`.
2. **Een mislukte mutatie krijgt óók een regel**, met `Credits: 0` en een
   `Details` die zegt wat er misging. Dat is het geval waarvoor dit boek
   bestaat: AI verbruikt (of een code afgestempeld) terwijl het saldo níét
   meebewoog. Zonder die regel is het kasboek juist blind voor de situatie die
   hem zijn bestaansrecht geeft.
3. **`Credits` is wat er wérkelijk af ging, niet wat de call kostte.** Staat er
   3 op de teller en kost de analyse er 9, dan kapt het saldo af op 0 en gaat er
   3 af; het verschil staat in `Details`. Zou er -9 staan, dan telt de kolom
   niet meer op tegen `SaldoNa` en is de eerste vraag die je het boek ooit stelt
   meteen fout beantwoord.

Het proeftegoed wijkt bewust af: een tweede onboarding kent niets toe en levert
dus géén regel op. Bij de AI-call en de activatiecode is er iets verbruikt
terwijl het saldo stil bleef staan — dáár valt iets recht te zetten. Bij het
toekennen is de patch zelf de mutatie: lukt hij niet, dan is er niets gebeurd.

**Te lezen zonder Airtable open te doen.** `ADMIN_BRONNEN.kasboek` zet de tabel
op de beheerpagina onder Tabellen, **alleen-lezen** — en dat is geen netheid.
Een boek dat je vanaf een pagina kunt bijstellen of waar je een regel uit kunt
halen, bewijst alleen nog wat erin staat, en dan is de enige vraag die je eraan
stelt niet meer te beantwoorden.

**Waarom het er moest komen.** Op 31-07-2026 verdwenen er tokens zonder
analyses. Oorzaak bleek `testApiKey()`, die bij élke app-start een echte call
deed. Dat was alleen te achterhalen door de code te lezen — met een kasboek was
het één blik geweest. Sindsdien raken er vijf schrijvers aan het saldo, en drie
daarvan hebben een foutpad waarin de mutatie mislukt terwijl de verbruikte kant
doorgaat. Precies die gevallen waren onzichtbaar.

**De les is niet de ontbrekende functie maar de vorm, en die blijft staan.**
Hier stond tussen juli en 02-09-2026 exact de beschrijving die je hierboven
leest — negen velden, vier bronnen, een functienaam — terwijl `tegoedLog` nooit
in `worker.js` had gestaan; `git log -S tegoedLog` gaf geen enkele commit. Wie
§8 las, kruiste dit punt af. Twee dingen zijn er zo blijven liggen: dit kasboek,
en het uitlezen van `X-PidLane-Saldo` (punt 3 hierboven), dat sinds juli
beschreven stond en pas op 02-09-2026 gebouwd is. **Wat nog niet bestaat, staat
als issue met een vooruitwijzing hier — niet als alinea in de tegenwoordige
tijd.** Dat het bovenstaande er nu weer in staat, is alleen goed omdat
`test-kasboek.js` het waar houdt: acht mutaties in `plmutate.sh` maken deze
alinea rood zodra ze niet meer klopt.

**Achtergrondcalls kosten geld.** Sinds de Worker afrekent is élke call naar
`/v1/messages` billable, ook calls die nooit langs `PLCredits.preflight` gaan
en die de gebruiker niet als analyse ziet. Voeg je een AI-call toe die vanzelf
afgaat, bedenk dan eerst wie hem betaalt.

**Hier stond tot 10-09-2026 dat `testApiKey()` "daarom niet meer voor
klantaccounts draait", en die zin heeft nooit geklopt** — er stond geen enkele
rolcontrole omheen, en het saldo zakte bij elke login met precies 1. Sinds
10-09-2026 klopt de conclusie wél, maar op een andere manier dan die zin
beweerde: de functie draait voor iedereen en gaat langs `/v1/ping`, dat het
model niet aanroept (#179). Waarom die vergissing hier bleef staan, staat in
§11.

**Die grens is er niet meer, op één plek na.** Hier stond dat Airtable geen
transacties kent en dat twee gelijktijdige calls van hetzelfde account elkaars
afboeking konden overschrijven — met de Durable Object als toekomstige
oplossing. Die is er sinds 26-08-2026: `metSaldoSlot()` serialiseert elke
saldomutatie per klant (zie §7). Sinds 03-09-2026 lopen **alle vijf** de
schrijvers erdoorheen: `handleMessages` (AI-afboeking), `handleCreditsRedeem`
(activatiecode), `handleKlantBevestig` (proeftegoed) en
`handleAdminKlantenPost` met de acties `bijboeken` (sinds 02-09, #82) en
`update` (sinds 03-09, #93).

Die vierde ging er tot dan buitenom (**#82**), en het commentaar erboven wees
de verkeerde kant op: het waarschuwde voor twee beheerders die op dezelfde
seconde bijboeken, en noemde dat bij één beheerder geen praktisch risico. Dat
klopt allebei — maar de botsing die ertoe doet is **beheerder × klant**. Je
boekt 100 bij terwijl de klant een analyse draait; die leest 30 binnen het slot
en schrijft 19 terug, jij las 30 buiten het slot en schrijft 130. Eén van beide
mutaties verdwijnt geruisloos, en welke hangt af van wie het laatst schrijft.

**De les is de vorm.** Er stond wel degelijk een waarschuwing, en die was
gedetailleerd genoeg om vertrouwd te worden. Alleen ging hij over het geval dat
niet voorkomt. Een risico dat benoemd is voelt als een risico dat afgewogen is,
en dat is precies waarom deze anderhalve maand bleef staan.

Twee praktische punten die eruit volgden. Het slot staat op het e-mailadres en
deze route krijgt een record-id binnen, dus er wordt nu twee keer gelezen: één
keer buiten het slot voor het adres, één keer erbinnen voor het saldo waarmee
gerekend wordt. En een klant zonder e-mailadres wordt geweigerd in plaats van
buitenom geschreven — er is dan geen naamruimte om het slot op te zetten.

**En toen was er een vijfde.** Hierboven stond dat de actie `update` (saldo op
een absoluut bedrag zetten) bewust niet door het slot liep, omdat de beheerder
daar het eindbedrag stuurt en dus een getal ziet dat hij zelf heeft ingetikt.
Die redenering is op 03-09-2026 met **#93** omgevallen, en op precies dezelfde
manier als bij #82: hij was gedetailleerd genoeg om vertrouwd te worden, maar
ging over de verkeerde helft van het probleem.

Zetten rekent inderdaad niet. Maar het **overschrijft**, en dat is even
onzichtbaar: draait de klant op dat moment een analyse, dan boekt die binnen
het slot af naar 19 en schrijft terug, waarna deze PATCH er het getal overheen
zet dat de beheerder minuten geleden op zijn scherm zag. De afboeking verdwijnt
en de klant houdt tokens die hij verbruikt heeft — het spiegelbeeld van #82.
Sinds 03-09-2026 loopt het saldogedeelte van `update` daarom door hetzelfde
slot, met dezelfde twee lezingen. `Status`, `Naam` en `Opmerking` niet: een
klant deblokkeren hoort niet te wachten op een analyse, en een klant zónder
e-mailadres moet hernoembaar blijven.

**Een slot beschermt het schrijven, niet het besluit.** Dat is het tweede stuk
van #93 en het interessantere. `kSaldo()` in `admin/admin.html` vulde het
invoerveld voor met het saldo uit de klantenlijst — mogelijk minuten oud — en
rekende in de bevestiging een verschil uit: *"Dat is een verschil van +50
tokens."* Staat de klant intussen op 150 in plaats van 180, dan wordt het in
werkelijkheid +80. Je bevestigt dan precies het getal dat je aan het afwegen
bent, en het klopt niet. Het onderscheid dat #82 maakte — bijboeken rekent,
zetten niet — hield dus maar half stand: de Worker rekende niet, de pagina wél,
en met een bron die niet vers was.

Dat verschil is nu geen schatting meer maar een **voorwaarde**. De pagina
stuurt mee wát er stond (`saldoWas`); klopt dat niet meer met wat er binnen het
slot gelezen wordt, dan wordt er niets geschreven en komt `saldo_verschoven`
terug met het verse getal erbij. Zonder `saldoWas` — een oudere pagina — gaat
het door zoals het ging; het slot beschermt dan nog steeds het schrijven zelf.
Dat is bewust: een harde eis zou een pagina die nog niet ververst is stilzwijgend
onbruikbaar maken, en dat is een ander soort stille fout.

---

## 9. Werkafspraken

**Sinds 27-08-2026 gaat het werk rechtstreeks door de repo.** Claude Code leest
en wijzigt de bestanden zelf; er worden geen modules meer in een chat geplakt en
er komt geen delta-zip meer uit een sessie. Wat daarvan aan afspraken overblijft
staat hieronder; de dagelijkse regels staan in `CLAUDE.md` in de repo-root, en
de houding waarmee er gewerkt wordt in `PROJECT-INSTRUCTIES.md` (de tekst in het
instructieveld van het Claude-project).

**Twee documenten en een issuelijst.** `PIDLANE.md` beschrijft hoe het systeem
in elkaar zit (bron van waarheid) en houdt in §11 bij wat er bekend en
onopgelost is; `PIDLANE-CONTRACT.md` is het ontwerp voor meetkwaliteit dat nog
gebouwd moet worden. Wat er nú speelt staat in de GitHub-issues.

`PLAN.md`, `OVERDRACHT.md`, `OVERDRACHT-NIEUWE-CHAT.md`, `LEESMIJ-DELTA.md` en
`PIDLANE-WERK.md` zijn op 27-08-2026 opgeheven. Ze waren allemaal een vorm van
hetzelfde: een document dat een chat moest overleven omdat de volgende sessie
niet bij de repo kon. Dat is niet meer zo. Wat er nog open in stond staat in
§11.

- **Nederlandstalige codebase.** Commentaar, changelogs, commitberichten,
  PR-titels en UI-teksten: Nederlands.
- **Een PR wacht op de testgate, niet op aandacht.** `automerge.yml` voegt hem
  samen zodra de workflow *Tests* groen afrondt. Wil je dat een PR blijft
  liggen, zet er het label `handmatig` op of hou hem in draft — dat zijn de
  twee remmen. De workflow draait altijd de versie die op `main` staat, dus
  een PR die `automerge.yml` zelf wijzigt gaat die ene keer met de hand.
- **Samenvoegen is deployen.** Cloudflare Workers Builds pakt de push naar
  `main` en zet hem live. Er zit geen mens tussen de PR en de klant; daarom moet
  de gate vóór de push groen zijn, niet erna.
- Vóór elke oplevering: **`plcheck.sh`** in de repo-root. Die doet
  syntaxcontrole op alle bestanden, draait alle `test-*.js` (38 op 27-08-2026 —
  tel ze liever dan dit getal te geloven), telt de div-balans van `index.html`
  en `admin.html`, controleert dat elke module in `index.html` hangt en dat
  `pidlane-bedrading.js` achteraan staat. Exit 0 is de enige uitkomst waarna je
  mag committen. `tests.yml` draait hetzelfde in CI, met de tegenproef
  (`plmutate.sh`) en een sleutelscan als eigen jobs ernaast.
- Een vraag die een rit moet beantwoorden wordt een ritvraag in `RITVRAGEN`
  (`worker.js`); blok 5 draait in CI en is niet meer verplicht per oplevering
  (06-12-2026, zie §6 en CLAUDE.md).
- Build-changelog bovenaan `CHANGELOG.md`, niet meer in `index.html`:
  `build-apk.yml` triggert op elke wijziging aan `public/index.html`, dus een
  nieuwe changelogregel startte daar een Android-build zonder dat er iets aan
  de app veranderde. Verplaatst op 28-08-2026.
- Chirurgische bewerkingen met een unieke zoekstring, niet met een hele
  bestandsherschrijving — dan blijft de diff leesbaar.
- Mechanisch en inhoudelijk wijzigen nooit in dezelfde commit.
- `worker.js` bewerk je rechtstreeks: hij is zijn eigen bron, zie §6.

### Zuinig omgaan met context

De repo staat er nu in zijn geheel, en dat is precies waarom dit blijft gelden:
alles kúnnen lezen is niet hetzelfde als alles moeten lezen. `index.html` is
203 KB, `worker.js` 134 KB, `pidlane.css` 157 KB — één zo'n bestand blind
inladen kost de ruimte die je verderop in de sessie nodig hebt.

Zoek gericht op naam of symbool en lees het stuk eromheen. Weet je niet in welk
bestand iets zit, kijk dan eerst in de tabel in §4 — daar staat dit document
voor.

---

## 10. Openstaande UI-taken

1. Rit-monitorpaneel minimaliseerbaar maken met zwevende statuschip
2. Veldlab uit de UI halen, achtergrondlogging behouden
3. Auto-update/versiecheck verwijderen
4. Overbodig menu-item "Achtergrond monitor" verwijderen

## 11. Bekende problemen — de uitleg staat in het archief

**Verplaatst op 22-09-2026 (#265).** Dit hoofdstuk was 394 KB van de 515 KB
van dit bestand: driekwart van de architectuurkaart bestond uit de uitleg bij
bevindingen. Elke sessie die `PIDLANE.md` opensloeg om te zien wáár iets zit,
sleepte die 394 KB mee. Dat is precies de groei die `PIDLANE-WERK.md` op
27-08 de kop kostte, alleen een hoofdstuk lager.

De inhoud is niet weg — hij staat ongewijzigd in `PIDLANE-ARCHIEF.md`. Zoek
er gericht in met `grep`; dat is waar dat bestand voor is.

| wat je zoekt | waar het staat |
|---|---|
| wat er nú openstaat | de GitHub-issues, gelabeld op soort, kant en ernst |
| waarom iets stukging, wat er geprobeerd is, welke conclusie fout bleek | `PIDLANE-ARCHIEF.md` |
| in welk bestand iets zit | §4 hieronder |

**Nieuwe uitleg schrijf je vanaf nu rechtstreeks in `PIDLANE-ARCHIEF.md`**, met
een datumkop. Niet hier: een hoofdstuk dat weer begint te groeien is hetzelfde
probleem met een ander nummer.

## 12. PID-strategie boven database

Besluit van 31-07-2026, na een ronde waarin er tien dingen tegelijk misgingen
op een Mazda CX-5.

**Mode 01 is niet merkgebonden.** De J1979-formules zijn identiek op elk merk:
`010C` is overal `((A*256)+B)/4`. Wat verschilt is *welke* PIDs een ECU
ondersteunt, en dat vertelt de auto zelf via de bitmaps `0100/0120/0140/…`.
Daar heb je geen database voor nodig, maar één request. Echt merkgebonden wordt
het pas bij mode 22 (fabrikantspecifieke adressen met eigen schaling), en daar
helpt statistiek niet: je hebt het adres nodig, niet een gemiddelde.

**Wat de Referentie-store dus wél oplevert** is niet "kan ik deze PID lezen"
maar "is deze waarde normaal voor dit blok". Dat is waardevol, maar schaalt met
het aantal voertuigen per `merk|model|jaar|CALID`-cel. Solo duurt dat jaren, en
een p50 uit drie auto's is erger dan geen p50 — die ziet er gezaghebbend uit.

**Daarom: strategie eerst, database als bijvangst.** Toon geen bereiken zolang
een cel te dun gevuld is. Laat de referentiepijplijn draaien, maar laat hem niet
de architectuur bepalen.

### Drie standen per sensor

De auto geeft je gratis kennis die geen database ooit levert: hij claimt een
sensor en zwijgt. Dat verdient een eigen stand.

| Stand | Betekenis |
|---|---|
| groen | in de bitmap én levert een plausibele waarde |
| grijs (`.leeg`) | in de bitmap, maar levert niets of onzin |
| niet getoond | staat niet in de bitmap |

Geïmplementeerd met `pidTegelLeeg()` en `refreshLegeTegels()` in
`pidlane-pids.js`. Let op: een waarde van **0 is een geldige waarde** en hoort
groen te blijven — alleen `undefined`/`null` of health `nodata`/`onzin` maken
een tegel grijs.

### Filter aan de bron, niet aan de uitvoer

`vehiclePlausiblePid()` bestond al, maar draaide alleen in
`isReportableSensor()` — dus pas bij het rapport. Gevolg: fantoomsensoren
stonden in de keuzelijst, werden elke ronde gepollt en kostten busbandbreedte
die de echte sensoren nodig hadden. `buildDiscoveredPIDList()` past het filter
nu meteen toe, samen met `GEEN_SENSOR_PIDS` (de ondersteuningsbitmaps en de
freeze frame-DTC — wel `0101` behouden, dat is de monitorstatus met het
motorlampje).

**Vuistregel:** wat een voertuig niet heeft, hoort niet in de keuzelijst en zeker
niet in de pollronde.

Deze vuistregel stond vanaf 31-07-2026 op negen plekken in negen varianten. De
uitwerking tot één ladder staat in §15.

---

## 13. Vervolgstappen na de opsplitsing

- `index.html` is 176 KB (gemeten 02-09-2026), waarvan het grootste deel
  HTML-markup. Verdere winst is mogelijk door paneel-HTML naar templates te
  verplaatsen, maar dat is een aparte ronde.
- Build-changelog (42 KB) naar `CHANGELOG.md`: gedaan op 28-08-2026.
- Per module opschonen kan nu goedkoop, één module tegelijk.

---

## 14. DTC-lookup — merkbewust, één beslisplek

Besluit van 31-07-2026. `DTCDB` was één objectliteraal met eerst een generieke
sectie en daarna zes merksecties. Zeven codes stonden er twee keer in en in een
objectliteraal wint de laatste, dus élk voertuig kreeg de merktekst van het
merk dat toevallig onderaan stond. Een Mazda met P0128 las "veel BMW/Mini".

**De opzet nu**, alles in `pidlane-data.js`:

| Global | Inhoud |
|---|---|
| `DTCDB` | 50 generieke codes, geen merknamen in de tekst |
| `DTC_MERK` | 31 codes in zes buckets: `MAZDA`, `VAG`, `TOYOTA`, `FORD`, `OPEL`, `BMW` |
| `DTC_MERK_LABEL` | leesbaar label per bucket, voor in de tekst |
| `merkGroep(merk)` | merknaam → bucket, of `''` als het merk onbekend is |

`dtcInfo()` in `pidlane-bt.js` is en blijft de enige beslisplek — acht
aanroepplekken, één functie. Hij zoekt via `_dtcBron()` in drie stappen:

1. de bucket van dít voertuig (`merkGroep(vehicleInfo.merk)`)
2. `DTCDB`, de generieke tabel
3. een willekeurig ander merk dat de code wel kent, met een noot erbij
   ("tekst van VW/Audi/Skoda/Seat")

Stap 3 bestaat om dekking te houden: codes als P2015 en P0A80 komen alleen in
één merksectie voor. Zonder die stap zou een Mazda daar "Onbekende code" op
krijgen, terwijl de oude opzet er wél een tekst voor had. De noot maakt
zichtbaar dat de tekst geleend is.

Onbekend of leeg merk valt vanzelf terug op generiek — `merkGroep()` geeft dan
een lege string en stap 1 wordt overgeslagen.

**De tweede kopie is weg (ronde 9).** `applyVehiclePIDPreset()` in
`pidlane-rijsituatie.js` had een eigen, hardcoded merkgroepering
(`BMW||MINI`, `VOLKSWAGEN||AUDI||SKODA||SEAT`, `TOYOTA||LEXUS`) die alleen
exact gespelde merknamen kende. Die roept nu `merkGroep()` aan; de PIDs per bak
zijn ongewijzigd gebleven. Er is dus nog één beslisplek voor merkgroepering, en
dat is de reden dat de fix van 26-08 hieronder maar op één plaats hoefde.

**Elk merk matcht op prefix — 26-08-2026.** Zeven merkregels deden dat al, twee
toetsten op gelijkheid (`m==='BMW'`, `m==='VW'`). `merkGroep()` normaliseert weg
wat geen letter is, dus `BMW 320D` wordt `BMWD` en `VW GOLF` wordt `VWGOLF`:
allebei ongelijk, allebei terug naar `''`. Een BMW met zijn model erbij kreeg
daardoor generieke DTC-teksten in plaats van de BMW-bucket, en geen merk-preset
— zonder één melding, want `''` is de geldige uitkomst voor een onbekend merk.
`MINI COOPER` had er via zijn prefix nooit last van. Testrun 4.7 vond de
BMW-helft; de VW-helft kwam pas boven bij het narekenen. De regel is daarom
structureel gelijkgetrokken in plaats van per merk goedgezet, en vastgelegd in
`test-merkgroep.js` met de oude implementatie als tegenproef.

---

## 15. De PID-gate — één ladder, vijftien aanroepplekken

Besluit van 31-07-2026, na het patroon dat "een fix die faalt door een fix"
heette: de fix voor fantoomsensoren brak de sensorstatus, de fix daarvoor liet
de fantomen terugkomen.

### Waarom het jojode

Niet "zes plekken met dezelfde regel", maar **twee bronlijsten en vijf vragen**.
`supportedPIDs` (rauw uit de bitmaps) en `discoveredPIDDefs` (gefilterd) leefden
naast elkaar; welke filters je kreeg hing af van welke lijst je toevallig
aanriep. En "mag deze PID mee" bleek geen enkele vraag maar vijf, die overal in
een andere combinatie stonden:

1. past hij bij dit voertuig (`vehiclePlausiblePid` — brandstof, turbo, bank 2)
2. is het een sensor of een ondersteuningsbitmap (`GEEN_SENSOR_PIDS`)
3. levert hij iets (`_pidHealth`)
4. heeft hij een echte naam en eenheid (`unit!=='raw'`)
5. is er nú een verse waarde (`pidVals`)

Eén boolean-gate lost dat niet op. Wat wél werkt: die vijf zijn cumulatief.

### De ladder

`pidGate(pid, niveau, opt)` in `pidlane-pidgate.js`. Elke trede bevat de vorige,
dus je kunt niet meer per ongeluk een strengere check op een lager niveau
zetten — dat was de mechaniek achter het jojo-en.

| Trede | Erbij |
|---|---|
| `plausibel` | past bij dit voertuig |
| `bestaat` | + is een sensor, geen bitmap |
| `kiesbaar` | + health niet `onzin`/`nodata` |
| `duidbaar` | + echte naam en eenheid |
| `meetbaar` | + verse waarde |

"Meldt de auto hem" (`supportedPIDs.has`) zit **bewust niet** in de ladder: dat
is een orthogonale vraag en maar één aanroepplek stelt hem
(`selectStandardSet`), met een eigen regel ernaast.

### Wie welke trede krijgt

| Plek | Bestand | Trede |
|---|---|---|
| `buildDiscoveredPIDList` | rijsituatie | bouwt de lijst — `bestaat` |
| `selectStandardSet` | rijsituatie | `kiesbaar` |
| `selectCategoryPIDs` | rijsituatie | `kiesbaar`, met `force` uit "Toon alles" |
| `applyPidPreset` | rijsituatie | `plausibel` |
| `relevantSupportedPIDs` (basis) | pids | `plausibel` |
| `relevantSupportedPIDs` (lus) | pids | `kiesbaar` |
| `analysisPidData` | pids | `meetbaar` |
| `renderGauges` | pids | `plausibel` — laatste zeef, zie hieronder |
| `isReportableSensor` | pidgate | `meetbaar` |
| `buildPIDList` (dim) | rijsituatie | `kiesbaar` — vraagt de gate, toont tóch |
| `herijkPidGate` | pidgate | `plausibel` |
| `togglePID` | pids | `kiesbaar`, met `force` uit "Toon alles" |
| `ensurePIDListActive` | pids | `kiesbaar` — de drukste deur, zes aanroepers |
| `applyComplaintFocus` | diagnose | `kiesbaar` |
| `applyVState` | remote | `kiesbaar` |

### Herijking — wanneer de gate opnieuw wordt gesteld

`pidGate()` is geen zuivere functie van de PID, maar van (PID, huidige kennis).
Die kennis druppelt binnen: brandstoftype pas als RDW antwoordt, turbo pas na
genoeg belaste MAP-metingen, uitlaat-fantomen pas als de motor warm is. De
bronlijst werd één keer gebouwd — tijdens `initialHealthScan()`, toen er nog
bijna niets bekend was — en daarna nooit meer.

`herijkPidGate(reden)` in `pidlane-pidgate.js` herbouwt **eerst** de bronlijst en
filtert **daarna** pas `activePIDs`. Die volgorde is de kern: andersom filter je
tegen een verouderde lijst en komt het fantoom bij de volgende opbouw terug.

Herijken gebeurt niet bij elke meting — dan bouwt de lijst zich tientallen keren
per minuut opnieuw op. Wél zodra een invoer van `vehiclePlausiblePid()` wijzigt.
Die drie invoeren zitten in één stempel:

```
brandstoftype | atmosferisch-oordeel | ooit-warm-gedraaid
```

`plHerijkTick()` maakt die stempel bij elke meting (vanuit `updPID()`) en
vergelijkt hem met de vorige — één stringvergelijking. Alleen bij verschil volgt
de herbouw. `markeerHerijking()` is de tweede ingang, voor wat niet in de stempel
zit: een PID die van `nodata` naar `ok` is bijgewerkt.

`ooit-warm-gedraaid` is bewust een **grendel**. Zonder grendel klapt de stempel
heen en weer bij elke keer dat de motor uitgaat, met een herbouw per keer.

Vaste aanroepplekken daarnaast: `mergeVehicleData()` in
`pidlane-voertuigdata.js` (brandstoftype wijzigt) en de protocolherkenning in
`pidlane-bt.js`.

### De toevoegpoort — wie mag er eigenlijk schrijven

Ronde 6, 01-08-2026. De gate gaf het juiste **antwoord** (ronde 1-4) en de
herijking stelde hem op het juiste **moment** (ronde 5). De derde vraag bleef
staan: wie mag er in `activePIDs` schrijven. Vier plekken deden dat zonder te
vragen, en konden dat ná een herijking doen — daarom kon de zeef in
`renderGauges()` niet weg.

`pidToevoegen(pids, opt)` in `pidlane-pidgate.js` is die deur. Het neemt een PID of
een lijst, toetst elk item met `pidGate()` en geeft `{ok, weg}` terug — `weg`
bestaat zodat een aanroeper kan uitleggen waarom er niets gebeurde in plaats van
stil te falen.

| Deur | Bestand | Was |
|---|---|---|
| `togglePID` | pids | ongefilterd; de keuzelijst maakte een afgekeurde regel al niet klikbaar |
| `ensurePIDListActive` | pids | ongefilterd — caravan, grafiek, koopcheck, rit, totaalcheck en remote komen hier binnen |
| `applyComplaintFocus` | diagnose | ongefilterd; "rook" trekt roet- en NOx-sensoren aan, ook op benzine |
| `applyVState` | remote | ongefilterd; de selectie van de local |

**`ensurePIDListActive` stond niet in de lijst van drie** waarmee deze ronde
begon. Die was opgesteld door te zoeken naar `activePIDs.add`, en deze plek
vervangt de hele set (`activePIDs = nieuw`). Het is wél de drukste van de vier:
zes modules komen er met een eigen lijst binnen. Wie de deuren telt, moet niet
op één schrijfvorm zoeken.

**`manualPIDs` wordt bewust niet opnieuw getoetst.** Wat daarin staat is al een
keer door een deur gekomen, en `herijkPidGate()` haalt het eruit zodra het niet
meer klopt. Zou elke deur het opnieuw toetsen, dan verdwijnt een sensor die de
gebruiker met "Toon alles" bewust aanzette bij de eerstvolgende analyse alsnog.
Regel: **elke deur gate't zijn eigen invoer, niet die van een ander.**

**Demo is de uitzondering.** `loadDemoVehicle()` en `startDemo()` schrijven
rechtstreeks. Dat is geen vergeten deur: demo bouwt met `demoPIDsForFuel()` zijn
eigen sluitende wereld, en in `loadDemoVehicle()` staat de PID-selectie vóór het
zetten van `vehicleInfo.brandstof` — de gate zou daar op de kennis van de vórige
demo-auto oordelen. Dezelfde wanneer-val als in ronde 5. Het vangnet in
`renderGauges()` slaat demo daarom over.

### Turbo-detectie — waarom het bewijs uit de meting zelf komt

`_isNaturallyAspirated()` besliste op `_mapSamples >= 8`: acht MAP-metingen,
piek onder 106 kPa, dus geen turbo. Dat klopte niet. Een auto die stationair
draait heeft een MAP van 30–40 kPa, turbo of niet. Acht metingen is een paar
seconden stilstaan.

Dat het nooit misging kwam door een tweede fout: `_noteMap()` werd alleen
aangeroepen vanuit `purgeImplausiblePids()` zelf, en die draaide twee keer per
sessie. `_mapSamples` kwam dus nooit boven de 8 en de hele turbo-detectie was
dode code.

De eerste herstelpoging eiste "belaste" metingen: toerental > 1200 én
motorbelasting ≥ 60% of gasklep ≥ 50%. Een rit met de CX-5 (01-08-2026, vier
minuten stadsverkeer) liet zien dat dat niet werkt:

| Gemeten | Uitkomst |
|---|---|
| MAP-piek | 100 kPa — de 106-grens klopt |
| Gasklep | gemiddeld 16%, piek 74,9% |
| Metingen die het criterium haalden | 1 van de 56 |

Een moderne automaat opent in stadsverkeer de gasklep bijna nooit ver; de motor
is er groot genoeg voor. Het bewijs kwam dus nooit binnen.

Er zat bovendien een fout in die niets met drempels te maken had. `010B`,
`0111` en `0104` worden op verschillende intervallen gepolld — op deze rit
1071, 428 en 3570 ms. `_mapBewijsMoment()` las `pidVals['0111']` op het moment
dat er een drukmeting binnenkwam, en kreeg dus een gasklepstand van een ander
moment. Tijdens accelereren verandert die sneller dan het verschil.

**Nu komt het bewijs uit de MAP-waarde zelf.** Een hoge inlaatdruk *betekent*
dat de gasklep ver open staat; een tweede PID is overbodig. Bij een turbo gaat
de druk dan boven omgevingsdruk, bij een atmosferische motor nadert hij 100 en
stopt daar. Eén PID, geen synchronisatieprobleem.

Toerental wordt wel meegelezen, want dat verandert traag genoeg: contact aan met
stilstaande motor geeft ~101 kPa (geen onderdruk) en zou anders als bewijs voor
"atmosferisch" tellen.

De drempels staan als benoemde constanten bovenaan het blok in
`pidlane-pidgate.js`, juist omdat ze na een rit bijgesteld gaan worden:

```
MAP_BEWIJS_KPA   85    vanaf deze druk staat de gasklep ver open
MAP_BEWIJS_MIN   10    zoveel metingen voor een oordeel
MAP_ATMOSF_MAX  106    piek hieronder = geen turbo
MAP_MOTOR_RPM   300    daaronder draait de motor niet
```

De aanroep zit in `updPID()` en staat op `pid === '010B'` — anders telt dezelfde
meting één keer per PID in de pollronde mee.

Te weinig bewijs → geen oordeel → geen filter. Liever een boost-tegel te veel op
een atmosferische motor dan een ontbrekende tegel op een turbo.

**Wat drie ritten met de CX-5 lieten zien (01-08-2026):**

| Rit | MAP-metingen | Piek | Bruikbaar als bewijs |
|---|---|---|---|
| 11:18 | 56 (sessie 238) | 100 kPa | 5 |
| 12:02 | 37 | 42 kPa | 0 |
| 12:04 | 70 (sessie 128) | 98 kPa | 1 |

De piek bleef alle drie de keren onder de 106-grens, wat klopt voor een
atmosferische motor. Maar het bewijs komt bij normaal rijden nauwelijks binnen:
96% van de metingen zit onder 60 kPa. Zonder een bewuste acceleratie valt het
oordeel niet, en dat is de veilige uitkomst — er verdwijnt dan niets.

Eén meting stond op 96 kPa bij 0 toeren: contact aan, motor uit, dus geen
onderdruk. Dat bevestigt dat de toerentalcheck nodig is; zonder die check zou
elke keer contact aanzetten als bewijs voor "atmosferisch" tellen.

**Wat er níet is aangetoond.** In geen van de drie ritten stond een boost-PID in
de lijst — `0170`, `2102` en `2187` kwamen niet voor, net zomin als de
diesel-PIDs. `_boostPhantom()` had dus niets te filteren. De detectie is
opgezet voor een ECU die laaddruk-PIDs meldt terwijl er geen turbo in zit, maar
dat dát voorkomt is nooit vastgesteld. De code is getest, het probleem niet.

Beide meetgevallen (te weinig bewijs, en genoeg bewijs) staan als scenario in
`test-herijking.js`, met de echte meetreeks als fixture.

### Rondes

Mechanisch en inhoudelijk strikt gescheiden, één afwijking per commit.

| Ronde | Wat | Zichtbaar effect |
|---|---|---|
| 1 ✅ | `pidGate()` erbij, tien plekken erdoorheen | geen (drie aanscherpingen op onbereikbare toestanden) |
| 2 ✅ | `healthStreng` weg | `twijfel` selecteerbaar, `nodata` niet meer via de categorieknop |
| 3 ✅ | `ruwToegestaan` weg | geen naamloze raw-PIDs meer richting de AI |
| 4 ✅ | `force` doorgegeven aan `selectCategoryPIDs` en `buildPIDList` | "Toon alles" werkt ook op `+ Alles`; `dim` komt uit de gate |
| 5a-1 ✅ | turbo-criterium herzien; na een testrit nogmaals, nu op MAP-waarde | geen — `_noteMap()` hing nog in de purge, teller haalde de drempel niet |
| 5a-2 ✅ | `_noteMap()` naar `updPID()` | turbo-detectie gaat leven; boost-PIDs verdwijnen op een bewezen atmosferische motor |
| 5b ✅ | `purgeImplausiblePids()` → `herijkPidGate()`, stempel + tick, `nodata` herzienbaar | fantoom verdwijnt óók uit de keuzelijst; een PID die alsnog data levert komt terug |
| 6 ✅ | `pidToevoegen()` erbij; vier toevoegpaden erdoorheen; zeef in `renderGauges()` wordt vangnet dat zich meldt | analyseprofiel, klacht-focus en remote-selectie kunnen geen fantoom meer aanzetten |
| 7 ✅ | mechanisch: gate-blok uit `pidlane-auth.js` naar `pidlane-pidgate.js` | geen — byte-identiek verplaatst, beide tests ongewijzigd groen |
| 8 ✅ | mechanisch: kwaliteitscluster uit `pidlane-auth.js` naar `pidlane-kwaliteit.js` | geen — byte-identiek verplaatst, beide tests ongewijzigd groen |
| 9 ✅ | merkgroepering in `applyVehiclePIDPreset()` vervangen door `merkGroep()` | merken die vóórdien alleen exact gespeld werden herkend, krijgen nu hun aanvulling (zie hieronder) |

De splitsing van ronde 5 in drie stappen was geen planning maar noodzaak.
5a-2 alléén zou een echte bug hebben geïntroduceerd: een turbomotor die een
minuut stationair draait, verliest onder het oude criterium zijn boost-tegels.
Daarom eerst het criterium herzien (5a-1, aantoonbaar gedragsneutraal zolang de
teller de drempel niet haalt) en pas daarna de meting verplaatsen.

**Twee tests, twee vragen.**

`test-pidgate.js` (`public/`) toetst of de gate het juiste **antwoord** geeft:
1600 toestanden × 15 aanroepplekken, met per plek een `verwacht`-predicaat dat
vastlegt wanneer een verschil met het gedrag van vóór de gate BEDOELD is. Alles
daarbuiten is een regressie en de test eindigt met exit 1. Werkwijze per ronde:
wijzig de gate, draai de test, werk precies één `verwacht` bij. Moet je er twee
bijwerken, dan heeft je wijziging meer geraakt dan de bedoeling was. Een nieuwe
aanroepplek erbij zetten telt niet mee — ronde 6 voegde er vier toe zonder één
bestaande `verwacht` aan te raken, en dát is het bewijs dat de deuren alleen
zichzelf raakten.

`test-herijking.js` (`public/`) toetst of de gate op het juiste **moment** wordt
gesteld — een andere vraag, die de eerste test niet kan stellen. Elf scenario's
op een tijdlijn: bronlijst bouwen bij onbekende brandstof, kennis laten
binnendruppelen, en controleren dat de lijst meebeweegt. Inclusief de
turbo-gevallen (lage druk bewijst niets, hoge wel), een echte meetreeks van de
CX-5 als fixture, en de eis dat 200 metingen
zonder kennisverandering nul herbouwen opleveren.

Beide tests trekken hun code uit de echte modules in plaats van een kopie bij te
houden. Gaat de module uit de pas lopen, dan valt de test om in plaats van
stilletjes iets anders te testen dan wat er draait.

Let op bij het lezen van de aantallen in `test-pidgate.js`: dat is
matrixrekenwerk, geen maat voor praktische impact — de helft van de matrix
bestaat uit implausibele of bitmap-PIDs die in de echte lijst niet voorkomen.

Na ronde 4 is er nog één vlag: `force`. Die is geen schuld maar ontwerp — de
bewuste noodklep, naar het model van `force=True` in python-OBD. Hij hoort
alleen bij handmatige selectie en nooit richting analyse of rapport.

### Nog open

**De zeef in `renderGauges()` is een vangnet geworden, geen poort.** Sinds
ronde 6 lopen alle toevoegpaden door `pidToevoegen()`, dus er kán daar niets
implausibels meer langskomen. De regel is blijven staan omdat "er kán niets
langskomen" een redenering is en geen meting — precies het soort redenering dat
in ronde 5 niet klopte. Hij filtert nu niet stil, maar meldt zich één keer per
PID in de diagnosebundel:

```
Vangnet renderGauges ving 019A af — er is een toevoegpad dat pidToevoegen() overslaat
```

Blijft die melding een tijd uit bij echt gebruik, dan mag de regel weg — dat is
dan een gedragsneutrale verwijdering met bewijs, in plaats van op hoop. Demo
wordt overgeslagen (zie hierboven), anders piept hij daar onterecht.

**Wie de deuren telt, moet niet op één schrijfvorm zoeken.** De ronde begon met
drie paden, gevonden door te zoeken op `activePIDs.add`. De vierde en drukste,
`ensurePIDListActive()`, vervangt de hele set en stond dus niet in die lijst.
Bij de volgende categorie (§13) is dat de eerste controlevraag: op welke manieren
kán deze toestand veranderen, niet welke ervan lijken op elkaar.

**`pidCnt` telt twee dingen.** Het label in `index.html` zegt "Beschikbare
PIDs", maar zeven van de negen schrijvers zetten er `activePIDs.size` in (het
aantal *geselecteerde*) en twee `discoveredPIDDefs.length`. `herijkPidGate()`
houdt de meerderheidskeuze aan. Opruimen is cosmetisch en hoort bij §11.

**Het kwaliteitscluster staat sinds ronde 8 in `pidlane-kwaliteit.js`.** Ronde 7
verhuisde alleen het gate-blok — plausibiliteit, de ladder, de herijking, de deur.
De kwaliteitsbeoordeling die `_pidHealth` vult (`assessPidQuality`,
`buildQualityReport`, `_qualityBlokFor`, plus `RAPPORT_DISCLAIMER` en
`_withDisclaimer`) is een eigen cluster: de gate *leest* `_pidHealth`, hij
schrijft het niet. Vandaar een eigen module en niet erbij in de gate.
`_withDisclaimer()` ging mee omdat het zonder `RAPPORT_DISCLAIMER` nergens op
slaat. Beide tests raken dit cluster niet — ze knippen alleen uit
`pidlane-pidgate.js` — dus ze draaiden ongewijzigd groen.

**Ronde 9: de merkgroepering staat nu ook op één plek.** `applyVehiclePIDPreset()`
in `pidlane-rijsituatie.js` had een eigen kopie (`BMW||MINI`,
`VOLKSWAGEN||AUDI||SKODA||SEAT`, `TOYOTA||LEXUS`) naast `merkGroep()` in
`pidlane-data.js`. De PIDs per merkbak zijn ongewijzigd, maar dit is **niet
gedragsneutraal**: de oude kopie vergeleek exact, `merkGroep()` normaliseert en
matcht op voorvoegsel. 40 merkstrings naast elkaar gelegd: 30 identiek, 10
anders, en alle tien dezelfde kant op — merken die eerst niets kregen krijgen nu
wél hun aanvulling (`MINI Cooper`, `VOLKSWAGEN GOLF`, `VW`, `AUDI A3`,
`Škoda Octavia`, `SEAT Leon`, `Cupra`, `FORD FOCUS`, `MAZDA CX-5`,
`TOYOTA YARIS`). Niemand raakt iets kwijt. Die extra PIDs komen binnen via
`supportedPIDs` en gaan daarna alsnog door de gate, dus een implausibele wordt
gewoon geweerd.

Eén oneffenheid blijft, en die is van `merkGroep()` zelf: `MINI` matcht op
voorvoegsel maar `BMW` op gelijkheid, dus `MINI Cooper` valt in de bak en
`BMW 320d` niet. Dat rechttrekken is een inhoudelijke wijziging in de DTC-lookup
(§14) en hoort dus in een eigen ronde, niet hier.

**De knippaden van de tests horen bij de module.** Beide tests trekken hun code
letterlijk uit `pidlane-pidgate.js`: `test-pidgate.js` matcht op
`function pidGate(pid, niveau, opt){`, `test-herijking.js` pakt alles tussen
`function _engineWarmRunning` en de sluitmarkering `// ── einde gate-blok`.
Die markering staat er expliciet voor. Verplaats je iets, verplaats dan ook de
knippaden — anders faalt de test met "niet gevonden" in plaats van met een
echte regressie.

---

### Ronde 6 — de steunbitpoort (20-08-2026)

De gate hierboven beantwoordt *"mag deze PID mee naar de UI"*. Er bleek een
tweede vraag te bestaan die nergens centraal stond: **"mag deze PID überhaupt
in `supportedPIDs`"**. Vier ritten lang leek `profielTegenSteunbits()` te
falen. Uit het logboek van 20-08:

```
19:36:22  discovery uit de bitmaps      → 55 PIDs, precies conform
19:36:26  profiel opgeslagen            → 55 PIDs, schoon
19:36:49  applyVehiclePIDPreset()       → 26 PIDs erbij, waaronder 015C
19:37:51  blok 6 telt supportedPIDs     → 62, waarvan 7 ontkend
```

`MERK_EXTRA_PIDS.MAZDA = ['015C','0110']` zette de motorolietemperatuur terug
die de bitmap net had ontkend. De controle zat in `profielTegenSteunbits()`,
niet in de preset — dus de preset liep er dwars doorheen. Precies het patroon
uit de kop van dit hoofdstuk, één niveau lager.

**De oplossing: de bitmaps worden bewaard.** Ze leefden alleen lokaal in die
ene functie, dus geen andere plek kón ze raadplegen.

| naam | in | doet |
|---|---|---|
| `_steunbits` | `pidlane-rijsituatie.js` | blokstart (0/32/64/96) → 32-bits woord |
| `ecuSteunt(pid)` | idem, global | `true` / `false` / `null` (onbekend) |
| `magToevoegen(pid)` | idem, global | `ecuSteunt(pid) !== false` |
| `steunbitsRuw()` | idem, global | kopie voor diagnostiek |

Gevuld door **zowel** `discoverPIDsBitmap()` als `profielTegenSteunbits()` —
beide lezen dezelfde zeven vragen (`0100` t/m `01C0`, via `plLeesSteunbitmap()`
met herhaling), dus welke route de sessie ook neemt, de bits zijn bekend.
Sinds 23-10-2026 vult `profielTegenSteunbits()` ook aan wat de bitmap noemt en
het profiel mist, en meet `plMeetBlok()` een verwacht maar onleesbaar blok per
PID na — op bewijs, dus zonder zeef (zie `PIDLANE-ARCHIEF.md`).

**De scheidslijn is niet "welke module" maar "op bewijs of op aanname".**
Alle vijf plekken die `supportedPIDs` uitbreiden, nagelopen op 20-08:

| plek | voegt toe | zeef |
|---|---|---|
| `discoverPIDsBitmap()` | omdat de bit aan staat | nee — dat ís de bron |
| `discoverPIDsDirect()` | na een echt antwoord | nee |
| `deepRefreshPIDs()` | na een echt antwoord | nee |
| `plMeetBlok()` | na een echt antwoord (bitmap onleesbaar) | nee |
| `profielTegenSteunbits()` | omdat de bit aan staat | nee — de bron |
| `probeUitgebreid()` | mode 21/22, geen steunbits | n.v.t. |
| `applyVehiclePIDPreset()` | **merk + brandstof, ongemeten** | **ja** |

Een PID die daadwerkelijk antwoordt bestáát, wat de bitmap ook beweert —
bitmaps liegen soms, een geldig antwoord niet. Alleen wie toevoegt zónder te
meten gaat langs `magToevoegen()`. **Onbekend telt als toegestaan**: is het
blok niet gelezen, dan beweert de zeef niets. Een te gretige zeef is erger dan
de kwaal, want deze fix verwijdert sensoren.

Komt er ooit een zesde plek bij: bepaal eerst in welke van die twee
categorieën hij valt. `test-steunbits.js` telt het aantal
`supportedPIDs.add`-aanroepen, dus een nieuwe plek valt op.

**Wat het opleverde.** De fantoom-PIDs waren óók de bron van het pollbudget dat
terugschroefde. In de run van 19:40 kwamen **alle 18 missers** van 230
verzoeken van vier ontkende PIDs (`0114`, `015E`, `015C`, `0146`) — nul
geslaagde metingen, alleen missers. Dat gaf 15% foutgraad, een pollbudget van
55% en de waarschuwing "veel lege antwoorden van de ECU" aan de gebruiker.

De testrun vraagt ontkende PIDs nu ook niet meer op: de sweep slaat ze over,
blok 6 stelt met één regel vast wat hij eerst in dertig verzoeken uitzocht, en
blok 8 slaat `015C` over. De meting maakte anders zelf het probleem dat hij mat.

---

## 15b. Na het verbinden — brandstofpoort en de wizard (20-08-2026)

`initConnection()` doet alles: protocol, VIN, discovery, health-scan,
snelheidsmeting, profiel opslaan. Twee dingen zaten daarin op de verkeerde
plek.

**Het brandstoftype kwam te laat.** `pidGate()` filtert fantoomsensoren op
`vehicleFuelType()`, en `initialHealthScan()` beoordeelt élke PID met die gate.
Maar het kenteken werd pas in de wizard gevraagd — ná de scan die het had
moeten sturen. Bij een voertuig dat al eens is uitgelezen viel dat niet op:
`updateVehicleCard()` doet een automatische `rdwLookup()` op het opgeslagen
kenteken. Alleen de eerste keer ging het mis — precies de keer dat het profiel
wordt aangemaakt dat daarna hergebruikt wordt.

`brandstofPoort()` in `pidlane-voertuigdata.js` staat nu tussen
`updateVehicleCard()` en de health-scan, en werkt van goedkoop naar duur:

1. al bekend uit VIN/NHTSA/RDW → niets doen, niets vragen
2. PID `0151` uitlezen (~150 ms) en in `pidVals` zetten, zodat de gate hem ziet
3. pas dán het kenteken vragen, met een overslaan-knop die werkt

Let op bij de VIN-route: `tryReadVIN()` decodeert via `vpic.nhtsa.dot.gov`, de
Amerikaanse database. Voor een Japanse of Europese auto levert die vaak alleen
het merk. De bronprioriteit is `rdw > nhtsa > vin`; RDW is dus de betere bron.

**De wizard is van zes stappen naar één.** Vier ervan toonden voortgang voor
werk dat `initConnection()` al had gedaan — inclusief een tweede
`measureConnSpeed()` van acht reads bovenop die van `pidlane-bt.js`, en twee
voortgangsbalken met een deadline erin om te voorkomen dat de nep-animatie
bleef hangen. Wat overblijft is de samenvatting (`_wizStep6`), die echt werk
doet: `selectStandardSet()`.

`wizNext()` en `wizRdwLookup()` bestaan nog omdat de knoppen in `wizS4` ze
aanroepen. Die HTML wordt niet meer getoond, maar een verdwenen functie achter
een bestaande onclick is een dode knop. De HTML zelf weghalen raakt de
div-balans en is een aparte, mechanische stap.

---

## 16. De categorie "connectie en meten" — ronde 1 t/m 4

Besluit van 02-08-2026, na de logs van 01-08. Vier bevindingen uit één sessie,
en drie ervan hebben dezelfde vorm als de PID-gate uit §15: één vraag, meerdere
antwoorden, en de deur die het hardst nodig had geen poort.

### Ronde 1 — de meetfase-poort had maar één deur

`plVraagMeting()` stond op `PLWizard.start()`, maar niet op `PLWizard.draai()`
— en dat is precies de knop waar het planscherm naar wees, want stap 1
("Meten") was een kale `<div>` zonder knop terwijl elke analyse eronder wél een
"Openen"-knop had. Resultaat op 01-08: nul rittests aangevraagd, wel een
AI-rapport, opgebouwd op elf minuten stilstand.

Er zat nog een tweede gat in. De poort mat alleen HOEVEELHEID (seconden,
monsters, dekking) en werd aangeroepen met een vaste letterlijke `'normaal'`.
Elf minuten stationair haalde daarmee moeiteloos ook het zwaarste niveau,
terwijl `job.meting` op `rit10` stond.

**Nu:**
- `plMeetNiveau(gevraagd)` leidt het niveau af uit `window._wizJob.meting`
  (`rit10` → `rit`, `rit2` → `kortrit`) en hoogt alleen op, nooit af.
- `MEET_EIS` heeft een vierde niveau `kortrit` en per niveau een `rij`-eis in
  seconden. `plMeetRijSec()` telt aaneengesloten meetdata boven 15 km/h en
  negeert gaten >5 s, zodat een bevroren tab geen rijtijd oplevert.
- Geen snelheids-PID → `rijSec` is `null` → de rij-eis blokkeert niet. Geen
  bewijs is geen oordeel.
- `PLWizard.draai()` gaat langs de poort. De uitzonderingen staan expliciet in
  `GEEN_MEETEIS` (`dtc`, `monitor`, `recorder`); die drie oordelen niet over
  live meetwaarden. Nieuwe module? Standaard achter de poort.
- Stap 1 in het plan heeft een eigen startknop.
- `plMeetPromptBlok()` vertelt de AI of er gereden is. Bij <10 s rijdata staat
  er expliciet dat er geen uitspraken over belasting gedaan mogen worden.

### Ronde 2 — de ritanalyse overleefde de achtergrond niet

Een rit onder belasting vraagt dat je rijdt, en rijden vraagt navigatie —
precies dan bevriest Android de tab. Het bewijs staat in de log van 01-08: een
TX om 14:04:19 kreeg antwoord om 14:50:26, 46 minuten later. `pidlane-rit.js`
had geen enkele `visibilitychange`-afhandeling; fases liepen op `setTimeout`,
verzamelen op `setInterval(500)`.

Meedraaien in de achtergrond kan een webapp niet afdwingen. Eerlijk zijn wel:
de rit **pauzeert** nu en gaat verder waar hij was. `ritFaseEind` is
wandkloktijd (het enige dat een bevroren tab overleeft), pauzetijd telt niet
mee in balk, teller of rapportduur, wissels <3 s tellen niet als onderbreking,
en is de verbinding weg na terugkeer dan stopt de rit met wat er is. Het
rapport noemt het aantal onderbrekingen en de verloren seconden.

Bijvangst: `ritFaseIdx` werd nooit bijgewerkt (stond altijd 0) en
`window._didRit` werd gezet maar nergens gelezen.

### Ronde 3 — de bus-poort (`pidlane-busgate.js`, nieuw)

"Leeft de bus" werd op zes plekken beantwoord met zes criteria: watchers 0.70,
bt 6 lege responsen, plload 80% en 40%, verify 60% respons, onderdeel 8%.

Op 01-08 om 20:53:02 viel alles stil (contact uit, alles NO DATA) en negen
seconden later meldde de watcher veertien sensoren als uitgevallen, met de tekst
"terwijl de rest doorloopt".

**Let op — eerdere analyse was mis.** Er is beweerd dat die 0.70 op dit voertuig
onbereikbaar was. Dat klopt niet; `test-busgate.js` rekent het na met de echte
cadansen. De oude poort sluit wél, maar pas na **13 s** stilte, als ook de
4200 ms-groep zijn drempel van 12,6 s passeert en de fractie van 0,28 naar 0,78
springt. Het probleem is dus **naloop**, geen onbereikbaarheid: de melding stond
er al na 9 s. (Curiositeit: bij 30 s zakt de fractie weer naar 0,69, omdat de
snelle PIDs dan buiten beeld vallen. Niet-monotoon.)

`PLBusGate` kijkt naar `PLBus.stats()`, dat een venster van 10 s hanteert, en
hoeft dus niet op de traagste cadans te wachten. In de test sluit hij na 5 s.
Ladder: `adapter` → `ecu` → `betrouwbaar`. Polariteit als bij de PID-gate: de
poort beantwoordt "mag ik hier een uitspraak op baseren", dus geen verkeer =
geen bewijs = dicht. Na herstel geldt 5 s rust, anders glipt er in de eerste
halve reeksen alsnog een melding door.

De watchers combineren poort en oude fractie met **OF**, niet EN: allebei
onderdrukken meldingen, dus samen onderdrukken ze strikt meer dan elk apart.
De oude fractie blijft ook als terugval als de module niet geladen is.

**Nog niet gedaan:** bt, plload, verify en onderdeel hebben nog hun eigen
antwoord. Die migreren is een eigen ronde, want daar verandert gedrag op
plekken die nu niet stuk zijn.

### Ronde 4 — de dode zone van PLLoad was een val

Om 14:03:29 ging `_mult` naar 6.0 (MAX, tempo 17%) en daar bleef hij vijf uur
staan: in de bundel van 20:48 staat mult 6 bij foutPct 0 en belasting 67. Alle
vier de logregels zeggen "verlaagd", geen enkele "verhoogd".

Tussen `bezetAf` (55%) en `bezetOp` (85%) was `_mult` bevroren — bedoeld als
demping, in de praktijk een eenrichtingsdeur. De kern: `ruim` was
**onbereikbaar**. Bezetting is aanvraagtempo × responstijd, en met 40 PIDs à
~105 ms komt zelfs op MAX niet lager dan ~67%. Wachten op <55% is wachten op
iets dat niet kan gebeuren — dezelfde vorm als de poort die op 0.70 wachtte.

**Nu** tast de regeling af in plaats van te wachten: is het niet druk en is de
foutgraad ≤5% en buffert de adapter niet, dan zakt `_mult` met stapjes van 0,03
tot de bezetting tegen `bezetOp` aan loopt, waar `druk` weer toeslaat. Dat is
AIMD zoals het hoort. In de test landt hij op mult ~5,0 bij 81% bezetting in
plaats van op MAX. Bescheiden winst — deze bus kán niet veel sneller met 40
PIDs — maar hij vindt nu de echte grens. Tegendruk wint nog steeds meteen.

De trage stapjes zouden nooit in de log komen (drempel 0,2), daarom logt hij
ook vanaf de laatst gelogde stand bij ≥0,5 verschil.

### Tests

`test-meetpoort.js` (16), `test-ritpauze.js` (17), `test-busgate.js` (24),
`test-plload.js` (17). Alle vier groen, en `test-pidgate.js` en
`test-herijking.js` blijven groen.

Knippaden, zoals bij §15: `test-meetpoort.js` knipt uit `pidlane-fuel.js`
tussen `const MEET_EIS = {` en `/* Toont het meetscherm`. `test-ritpauze.js` en
`test-plload.js` laden hun module in een `vm`-context; omdat top-level `let` in
een classic script géén eigenschap van het globale object wordt, plakt
`test-ritpauze.js` een accessor-blok achter de bron om bij de echte variabelen
te kunnen. Verplaats je die ankers, verplaats dan ook de test.


---

## 17. Twee losse fixes uit de log van 02-08-2026 — naar het archief

Verplaatst op 16-10-2026, net als §18: verslag van afgehandeld werk, geen kaart. De tekst staat ongewijzigd onderaan `PIDLANE-ARCHIEF.md`.

## 18. Kern-dekking in het rapport (02-08-2026) — naar het archief

Zie §17.

## 19. De bedradingssweep van 15-08-2026

Aanleiding: de vraag of we ergens een verkeerde afslag hebben genomen. Antwoord:
ja, en niet in één module.

### Ronde 5 heeft nooit gedraaid

`PIDLANE.md` had 5a-2 en 5b allebei als ✅ staan, `test-herijking.js` was groen,
en toch gebeurde er niets. Drie oorzaken, alle drie dezelfde soort:

- **`updPID()` riep `_noteMap()` noch `plHerijkTick()` aan.** De haken stonden in
  de documentatie als gelegd; de test riep ze zélf aan en zag de ontbrekende
  bedrading dus niet. Gevolg: `_mapSamples` bleef structureel 0 en de
  turbo-detectie was nog steeds dode code — precies de fout die 5a-1 had moeten
  verhelpen, alleen via een andere deur. De "nog te valideren met een geschikt
  voertuig"-openstaander kon dus nooit slagen, ook niet met de juiste auto.
- **`purgeImplausiblePids()` bestond niet meer.** Ronde 5b verving hem door
  `herijkPidGate()`, maar de twee aanroepplekken (`pidlane-bt.js` na
  protocoldetectie, `pidlane-voertuigdata.js` bij een nieuw brandstoftype)
  bleven de oude naam gebruiken — binnen een kale `try{ }catch(e){}`, dus de
  `ReferenceError` verdween geruisloos.
- **`rebuildPidDefsCache()` in `pidlane-rijsituatie.js` heeft nooit bestaan**,
  verstopt achter een `typeof`-guard.

Alle vier gerepareerd. **Let op: dit activeert slapend gedrag.** De eerste rit
hierna kan tegels zien verdwijnen die er altijd stonden — op de CX-5 de
boost-PIDs, want die is atmosferisch, dus dat is de bedoeling. Aparte commit,
apart bekijken.

### Het patroon: 626 stille catch-blokken

Op 948 `try`'s gooien er 626 de fout weg zonder spoor. Tweederde van alle
foutafhandeling in dit project maakt een hernoemde of verwijderde functie
onzichtbaar. Dat is de verkeerde afslag — niet één module, maar een gewoonte.

Werkregel vanaf nu: **een `catch` mag stil zijn als je de fout verwacht**
(localStorage vol, DOM-element weg), **nooit rond een aanroep van eigen code.**
Niet in één keer op te ruimen; wel per module, bij de eerstvolgende keer dat je
er toch bent.

### De tegenkracht: `pidlane-bedrading.js` + `test-bedrading.js`

Eén lijst met de functies die modules van elkaar verwachten (afgeleid uit élke
`typeof X === 'function'`-guard in de bron: precies de plekken waar een
ontbrekende functie stil faalt), en twee controles:

- **runtime**: na het laden wordt gecontroleerd of ze er allemaal zijn; wat
  ontbreekt gaat luid het log in via `btDiag` én `log`.
- **statisch** (`test-bedrading.js`): elke naam in `KRITIEK` moet in de bron
  gedefinieerd zijn, én elke guard in de bron moet in `KRITIEK` staan. Die
  tweede richting is er zodat de blinde vlek niet gewoon opnieuw uitdijt.

Bewust géén statische analyse van álle aanroepen. Een parser die door
HTML-in-template-literals met apostrofs en geneste `${}` heen komt, is een eigen
project met eigen bugs — en dat is exact het soort omweg dat hier al te vaak is
genomen. Een lijst van zeventig namen is saai en werkt. Bewezen: hernoem
`herijkPidGate` en de test valt om.

### Opgeruimd

Negentien functies die nergens werden aangeroepen (ook niet vanuit HTML of een
`onclick` in een template literal) zijn verwijderd: `confirmStrategy`,
`toggleKentInput`, `openAutoExpert`, `openBtLogModal`, `recoAction`,
`toggleTheme`, `zoomReset`, `openLiveData`, `selectProto`, `setWmTab`,
`loadApiKey`, `downloadLog`, `saveAdminLogExport`, `getObdKmStand`, `isDiesel`,
`_proxy`. Samen 119 regels.

### Nog open uit deze sweep

- `pidlane-motortype.js` heet scheduler, maar de echte scheduler (`PLSched`,
  `pidPollInterval`, `pidsDueNow`) zit in `pidlane-plload.js`. Verwarrende naam,
  geen kapotte code.
- Elf modules doen hun eigen `fetch` naar de worker; er is geen centrale ingang.
- Acht modules pakken zelf een `41`-header uit in plaats van
  `splitBatchResponse()` te gebruiken. Dat is dezelfde soort verspreiding als de
  PID-filtering vóór de gate.

---

## 20. De testrun vervangt zes losse ingangen (16-08-2026)

Er waren zes kebab-ingangen die allemaal hetzelfde deden — data verzamelen en
zichtbaar maken — elk met een eigen exportformaat en een eigen half beeld:
busdiagnose, zelftest, opdracht, diagnosebundel, logscherm en copiloot. Wie een
probleem wilde natrekken moest ze alle zes langs en zelf de tijdlijnen op elkaar
leggen. Vandaar de samenvoeging tot `pidlane-testrun.js`: één knop, één rit,
één logboek.

### Blok 5 oordeelt over de hele rit (27-09-2026)

Een proef die alleen kijkt naar het moment waarop de testrun draait, zegt
niets over wat er een kwartier eerder op de weg gebeurde — en dan moest een rit
over. Sinds 27-09 houdt elke module die een ritvraag heeft zelf het bewijs bij,
vanaf het opstarten, en is het oordeel een pure functie in die module:

| vraag | bewijs | oordeel |
|---|---|---|
| #319 beeld-in-beeld | `PLPip.perioden()` (gaten gemeten in `updPID`) | `PLPip.oordeel()` |
| #302 responstijd | `PLAdapter.sessie()` (30 s-monsters met context) | `PLAdapter.driftAnalyse()` / `driftOordeel()` |
| #294 Slim visueel | `PLVisueel.sessie()` | `PLVisueel.ritOordeel()` |
| trekmodus | `PLVisueel.sessie()` | `PLVisueel.trekOordeel()` |
| versnelling | `PLGear.sessie()` | `PLGear.oordeel()` |
| berekende PIDs | `PLBerekend.stats()` (ook ongekozen PIDs, en elke weigering in `sendCmd`) | `PLBerekend.oordeel()` |

Drie uitkomsten: ok, FOUT met het waarom, of LET OP met precies wat de rit nodig
had. `CAMPAGNE` zet al die situaties in één rit. De #302-proef staat achteraan
omdat hij bij gemeten drift zelf het experiment doet (ATWS, en zo nodig een
nieuwe verbinding). Getoetst in node (de oordelen) en in `bproef-berekend.js`
(alle zes draaien zonder auto en zeggen LET OP met wat er nodig is).

### Blok 5 is een lijst (6.6, 02-09-2026)

Blok 5 is de plek waar elke oplevering zijn eigen proeven neerzet. Tot 6.5 was
dat één functie van 585 regels waarin geknipt en geplakt werd, met bovenaan een
banner die opsomde welke proeven erbij kwamen en welke eruit gingen — en die
opsomming stond ook in `CAMPAGNE`.

**Dat is twee lijsten van hetzelfde, met de hand bijgehouden, en dat is in dit
project de terugkerende fout.** `PIDLANE-WERK.md` ging er op 27-08 aan onderdoor
en §11 van dit bestand op 02-09; blok 5 was hem aan het overdoen. De vorm van de
fout is elke keer dezelfde: twee plekken die hetzelfde beweren, waarvan er één
stil veroudert.

Nu is elke proef een entry in `PROEVEN_B5` (sinds 08-11-2026 in `pidlane-proeven.js`, een fabriek die de testrun pas aanroept als iemand de lijst vraagt — #690):

```js
{
  issue: '#40',
  naam: '#40 — de bytelengte van 0155 en 0156, gemeten',
  waarom: 'PLPidLen leert uit metingen; zonder 0155/0156 in de pollronde leert hij niets.',
  proef: function () { /* … */ }
}
```

`_blok5()` is een lus van vier regels die de lijst afloopt en verandert bij een
oplevering niet mee. `_dekkingB5()` leidt uit dezelfde lijst af welke issues
deze ronde gedekt zijn — ontdubbeld, en zonder de streep die "geen issue"
betekent — en `CAMPAGNE` draagt die regel als afleiding in plaats van als
overgeschreven tekst.

`test-blok5lijst.js` toetst wat de lijst belooft: elke entry compleet, geen twee
proeven met dezelfde naam, een dekking die echt ontdubbelt, en een `CAMPAGNE`
die elk issue uit de lijst noemt. Drie mutaties in `plmutate.sh` maken die test
rood: de dekking die niet meer ontdubbelt, een entry die zijn issue kwijt is, en
een dekkingsregel die weer met de hand is overgeschreven.

**Wat dit niet oplost.** De proeven zelf zijn niet korter geworden en de
inhoudelijke vraag "wat moet deze ronde gemeten worden" blijft mensenwerk. Wat
weg is, is de boekhouding eromheen.

### Wat wél en niet is samengevoegd

Twee van die "pagina's" waren geen pagina. `pidlane-diagbundel.js` bevat
`splitBatchResponse()`, `parsePID()` en `applyParsedBytes()` — de parser waar de
hele app op draait. `pidlane-datalog.js` bevat `validateAndSmooth()`,
`markOutlier()` en `checkStability()` — laag 1 t/m 3 van de meetketen. Alleen de
UI is daar weggehaald; de kern staat waar hij stond. `_diagNote()` blijft
verzamelen en levert via het nieuwe `plDiagGevallen()` aan het logboek.
`_lcFullText()` blijft ook: dat is het logformaat dat al in gebruik was en dat
de bugmelder gebruikt.

`verify`, `veldlab`, `waakronde` en `kwaliteit` zijn meetmotoren, geen schermen.
Die worden door de testrun *aangestuurd*, niet opgeslokt.

Copiloot is bewust vervallen in plaats van ingebouwd: dat was een live AI-chat
die functies op runtime kon patchen. In een rijdende auto is dat een ander
risico dan een leesbare meetronde, en het hoort niet achter dezelfde knop.

### De campagne en de begeleide rit — weg sinds 06-12-2026

Hier stonden `CAMPAGNE` (de vragen die een versie moest beantwoorden) en
`PLBegeleid` (een rit in tien stappen). Allebei vervangen door het ritverslag
en de ritvragen (§6): de app neemt elke beheerdersrit op en de Worker zegt per
vraag of hij beantwoord is. De testrun blijft, als diagnose op verzoek; blok 5
draait sindsdien alleen in CI (`bproef-blok5.js`). De oude tekst staat in de
git-geschiedenis van dit bestand; waarom het wegging in `PIDLANE-ARCHIEF.md`.

### De selectie overschrijven

Blok 3 zet álle ontdekte PIDs actief, leest ze één voor één los uit en zet de
ruwe respons naast de parser-uitkomst in het log. Dat vraagt om waterdicht
herstel: een momentopname vooraf, terugzetten in een `finally`, én een kopie in
`localStorage` zodat een crash of een weggezwiepte app de selectie niet
permanent wijzigt — bij het laden wordt die rest opgemerkt en teruggezet.

### Bij het bouwen gevangen

`test-bedrading.js` betrapte drie verzinsels van Claude in één sessie: zes
schermnamen die niet bestaan, een niet-geregistreerde guard, en
`savePidSelection()` — een functie die nooit heeft bestaan (de PID-selectie
wordt per sessie opnieuw opgebouwd, niet bewaard). Precies waarvoor die test er
is.

### Broncode-inspectie werkt hier niet

De eerste testrun controleerde of `updPID` de ronde-5-haken aanroept door
`String(window.updPID)` te doorzoeken. Dat meldde "ronde 5 staat stil" terwijl
alles bedraad was: `pidlane-remote.js` vervangt `updPID`, `sendCmd`,
`ensurePIDListActive`, `selectCategoryPIDs` en `realScanDTC` door wrappers die
de originelen in een closure houden. Wie de broncode van de globale leest, ziet
de wrapper.

**Regel: controleer gedrag, niet broncode.** Daarvoor zijn er nu twee uitgangen:
`PLGate.stats()` (MAP-monsters, herijkingen, ticks) en `PLElm.poortDicht()`.
Tellers kunnen niet door een wrapper verstopt worden.

Zelfde run, tweede les: `openShare` bestaat als functie maar staat lokaal in de
IIFE van `pidlane-remote.js`. `test-bedrading.js` vond de definitie in de bron
en gaf groen; de runtime-controle vond niets op `window`. **Een statische
definitie is geen globale beschikbaarheid** — de runtime-controle is de
autoriteit, de statische test is de eerste zeef.

### Opslaan: eerst vragen, dan opmaken (17-08-2026)

Elk logpad had zijn eigen opslaan-knop en zijn eigen formaat. Zodra er iemand
meekijkt tijdens een test is platte tekst het verkeerde antwoord, en zodra je
zelf iets moet natrekken is een PDF juist onhandig. Daarom vraagt
`plOpslaan(basisnaam, tekst, opties)` het nu gewoon, en leveren beide knoppen
dezelfde inhoud.

De PDF hergebruikt bewust de opmaak van het AI-rapport (jsPDF, blauwe kopband,
voertuigblok, paginanummers), zodat alles wat de app uitspuugt bij elkaar hoort.
De inhoud staat in monospace omdat deze logs op uitlijning en ruwe hex leunen;
statuswoorden krijgen kleur zodat een lezer die het bestand voor het eerst ziet
weet waar hij moet kijken. Scheidingslijnen worden getekend in plaats van als
rij streepjes geschreven, en te lange regels (de busstatistiek is één JSON van
honderden tekens) worden afgebroken in plaats van over de rand geschreven.

Lukt het laden van jsPDF niet — het komt van een CDN, dus internet nodig — dan
valt de knop terug op tekst mét een melding waarom, in plaats van stil niets te
doen.

`test-export.js` draait `plMaakPdf()` tegen een nagemaakte jsPDF en toetst de
tekenopdrachten: kopband op élke pagina, één voertuigblok, drie statuskleuren,
afgebroken lange regels, kloppende paginanummers. Daarmee is te controleren wat
je anders alleen met je ogen op een telefoonscherm kunt zien.

### Blok 5: de update zelf toetsen (17-08-2026)

`CAMPAGNE` was een beschrijving — vijf zinnen die in het logboek belanden.
Er werd niets van getoetst. De vier meetblokken keken naar de app in het
algemeen, dus je zag wél dat de app draaide en níét of de wijziging van
gisteren werkte.

`_blok5()` is de tegenhanger: daar staat de controle, in `CAMPAGNE` de vraag.
Herschrijf ze samen bij elke update. Twee soorten controles horen er altijd in:

- **TOEGEVOEGD** — bestaat het nieuwe én werkt het. Niet "staat het in de
  bron": op 17-08 bleek broncode-inspectie waardeloos omdat `pidlane-remote.js`
  globals wrapt. De PDF-controle maakt daarom écht een PDF van een paar regels;
  dat is meteen de enige manier om te merken dat jsPDF van een CDN komt en dus
  internet nodig heeft.
- **VERWIJDERD** — is het oude echt weg. Dit is de belangrijkste en de
  makkelijkst te vergeten helft: op 16-08 zijn zes ingangen gesloopt, en een
  achtergebleven verwijzing merk je pas als een klant erop drukt. Blok 5
  controleert daarom dat `openBusDiag`, `openZelftest`, `openOpdracht`,
  `plCopilotOpen`, `openLogCenter` en `plDiagBundle` niet meer bestaan, én
  loopt élk `onclick` in de DOM na op functies die er niet zijn.

Blok 5 draait als eerste: gaat er iets mis met de update, dan staat dat bovenaan
en niet onder driehonderd regels sweep.

### Het voertuigprofiel werd nooit tegen de ECU gehouden (18-08-2026)

Vier sensoren stonden in de actieve selectie die deze CX-5 niet ondersteunt.
Blok 6 van de testrun mat het uit: elke verdachte PID los, met ruime timeout, in
een paar, in een groep van zes en met headers aan, met `010C` als controle door
dezelfde molen. Uitkomst: de controle-PID antwoordde overal (adres `7E8`), de
vier verdachten nergens, en hun steunbit stond op nul. Breed gemeten: **7 van de
62 PIDs in het profiel worden door de ECU ontkend** — exact de zeven die in de
sweep nooit antwoordden.

Oorzaak: `initConnection()` slaat de ontdekking over zodra het VIN bekend is en
laadt `supportedPIDs` uit een opgeslagen profiel. Dat profiel is ooit gemaakt —
vermoedelijk door de directe-poll-fallback — en werd sindsdien elke sessie
hergebruikt zonder ooit tegen de bitmap gehouden te worden. **Een fout die één
keer is opgeslagen bleef daardoor voor altijd staan**, met tegels die nooit iets
tonen en pollbudget dat naar niets ging.

`profielTegenSteunbits()` (in `pidlane-rijsituatie.js`) leest nu alsnog
`0100/0120/0140/0160`, gooit eruit wat de ECU ontkent, en schrijft het profiel
opnieuw weg zodat het zichzelf herstelt. Vier verzoeken, dus de snelle start
blijft snel. Wat de ECU niet noemt — mode 21/22, fabrikant-PIDs — blijft staan:
daar bestaan geen steunbits voor, dus afwezigheid zegt daar niets. Is geen enkel
steunblok leesbaar, dan wordt er níéts verwijderd.

Deze functie verwijdert sensoren, dus `test-steunbits.js` toetst de telling met
de échte antwoorden van de CX-5 (`4100FE3FA813`, `4120A007B011`,
`4140FAD08C81`, `41606B080001`) tegen wat er in het veld aantoonbaar wél en niet
antwoordde. Inclusief de randgevallen: een niet-gelezen blok mag nooit tot
verwijderen leiden, en mode 22 heeft geen steunbits.

