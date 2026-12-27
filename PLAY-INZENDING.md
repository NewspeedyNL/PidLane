# PLAY-INZENDING.md — alle tekst die de Play Console vraagt

Opgesteld 03-09-2026, bijgewerkt 10-09-2026 (§7, §16 en de taalkeuze) en
27-09-2026 (versie 3.1.0: Mijn voertuigen en Mijn voorkeuren in §3, §11, §12
en §14; beeld-in-beeld in §13 en §16b) en 08-10-2026 (3.2.0: één contactadres,
§11 zonder chassisnummer naar de AI, §16b voor de laatste wijzigingen) en 17-10-2026
(3.3.0: lampjesgids met foto in §3 en §11, kenteken-check en conditiescore in
§3, nieuwe release notes in §14, §16b voor 3.3) en 22-10-2026 (3.4.0:
aankooprapport en wintercheck in §3, nieuwe release notes in §14, §16b voor
3.4) en 06-11-2026 (3.5.0: nieuwe release notes in §14, §16b voor 3.5) en
24-11-2026 (3.6.0: caravancoach en aandrijfaccu-check in §3, aircocheck weg, nieuwe
release notes in §14 en §4, §16b voor 3.6) en 27-12-2026 (3.7.0: het nieuwe
uiterlijk, Capacitor 8.5.3, nieuwe beelden in §4, nieuwe release notes in §14). Dit
bestand is
**kopieerwerk**: elk kopje hieronder is
een veld in de Play Console, en wat eronder staat gaat er letterlijk in.

Waarom dit een eigen bestand is en niet in `ANDROID-PLAYSTORE.md` staat: dat
document legt uit *wat er tussen jou en een goedkeuring staat* — de blokkades,
de redenering, wat er misging. Dit document is de **uitkomst**: de tekst zelf.
Twee verschillende vragen, en ze lopen anders uit de pas als ze in één bestand
staan.

> **De inzending is nl-NL only — besluit 10-09-2026 (#177).** Elk veld
> hieronder staat er één keer in, in het Nederlands. Dat is geen slordigheid
> maar de goedkoopste kant van een keuze: §3 is 3102 tekens en zou vertaald
> moeten worden, terwijl §15 Countries toch al op Nederland zet omdat de
> RDW-kentekenfunctie regiogebonden is. Tot vandaag hadden §2 en §14 wél een
> en-US-blok en §3 niet — zet je in de Console een tweede taal aan, dan krijgt
> een reviewer een Engelse regel onder de titel en Engelse release notes met
> een Nederlandse volledige beschrijving eronder, uitgerekend het veld waar de
> "minimum functionality"-toets op leunt. **Zet er dus geen tweede taal bij
> zonder §3 mee te vertalen**; `test-playteksten.js` telt de blokken van §1,
> §2, §3 en §14 en wordt rood zodra ze niet meer gelijk lopen.
>
> **De regel die alles bij elkaar houdt.** Vier plekken vertellen hetzelfde
> verhaal: deze teksten, `public/privacy.html`, `public/verwijderen.html` en
> het disclosurescherm in `public/pidlane-privacy.js`. Wijkt er één af, dan is
> dat precies wat een reviewer opmerkt — en het kost een ronde van weken.
> Verandert er iets aan de verwerking, dan verandert het op alle vier.

---

## 0. Wat waar hoort — het overzicht

| Play Console | veld | hieronder |
|---|---|---|
| Store listing | App name | §1 |
| Store listing | Short description | §2 |
| Store listing | Full description | §3 |
| Store listing | App icon, feature graphic, screenshots | §4 |
| Store settings | Category, tags, contactgegevens | §5 |
| App content → Privacy policy | URL | §6 |
| App content → App access | reviewnotitie + testaccount | §7 |
| App content → Ads | §8 |
| App content → Content ratings | vragenlijst | §9 |
| App content → Target audience | §10 |
| App content → Data safety | veld voor veld | §11 |
| App content → Data deletion | URL | §12 |
| App content → overige verklaringen | §13 |
| Release → Release notes | §14 |
| Testing → Closed testing | §15 |

Afvinklijst vóór de knop: §16.

---

## 1. App name

Maximaal 30 tekens.

```
PidLane: OBD2 & AI Diagnose
```

Zo staat hij sinds de release in de Store (27 tekens), en dat blijft: "OBD2" en
"diagnose" zijn de twee termen waarop gezocht wordt. Tot 02-11-2026 stond hier
nog het concept "PidLane — OBD2 autodiagnose".

De koppelverklaring is bewust: "PidLane" alleen zegt een zoeker niets, en
"OBD2" is de term waarop deze app gezocht wordt. Zet er géén woorden als
"gratis", "beste" of "#1" in — dat is een afwijzingsgrond op zichzelf.

---

## 2. Short description

Maximaal 80 tekens. Dit is de regel onder de titel in de zoekresultaten en
het is de enige tekst die iedereen leest.

```
Je auto live op je scherm: foutcodes, diagnose en je monteur kijkt mee.
```

**Sinds 02-11-2026:** de app laat zich zien (Hyperlane, Check mijn auto) en het
meekijken staat ernaast — de schermen en de feature graphic doen hetzelfde.
71 tekens. Daarvoor, sinds 17-10-2026, stond Expert op afstand alleen voorop: de
bestuurder deelt zijn live data, een monteur of kenner kijkt mee. "OBD2-adapter"
blijft in de regel staan — dat is de hardware die de minimum
functionality-toets wil zien, en het zoekwoord.

---

## 3. Full description

Maximaal 4000 tekens. De eerste alinea doet het werk tegen de
"minimum functionality"-toets: hij moet meteen duidelijk maken dat er
hardware aan te pas komt die een browser niet kan aansturen.

```
PidLane maakt via Bluetooth verbinding met een OBD2-adapter in de
diagnosepoort van je auto en leest rechtstreeks de boordcomputer uit. Je ziet
live wat je auto doet, weet binnen een halve minuut wat een lampje betekent,
en laat je monteur meekijken, waar hij ook is.

JE AUTO, ZOALS JE HEM NOG NOOIT ZAG

Hyperlane maakt van je dashboard een lichttunnel die meestroomt met je
snelheid: links het toerental, rechts de snelheid, in het midden wat er nu
toe doet, met schakellampjes en een 0–100-meting. Kies Eco, Sport of
Cruise, of laat Auto meeschakelen.

JE MONTEUR KIJKT LIVE MEE

1. Adapter in de OBD2-poort, tik op Laat iemand meekijken.
2. Deel de code, QR of link — voorlezen, scannen of via WhatsApp.
3. De expert ziet je live data op zijn eigen telefoon. Hij kan waarden en
   foutcodes opvragen, maar niets veranderen: alleen lezen.

WAT PIDLANE NOG MEER DOET

• Check mijn auto — foutcodes en keuringsstatus in ongeveer een halve minuut,
  met uitleg in gewone taal en wat je nu doet.
• Diagnoserapport — de meting uitgelegd: wat is er aan de hand, hoe zeker
  is dat, en welk onderdeel is de eerste verdachte.
• Slim — de sensoren bij wat je auto op dit moment doet, met het normale
  bereik erbij.
• Grafieken — het verloop, met het normale bereik als band.
• Accu & laadsysteem — laadspanning, startdip en trend.
• Waakronde — let op de sensoren die je niet bekijkt, ook tijdens de rit,
  en meldt alleen wat je moet weten.
• Koopcheck — verraden de readiness-monitors dat er kort geleden fouten
  zijn gewist?
• Aankooprapport — de koopcheck als PDF, met een oordeel uit vaste regels.
• Alle stuurapparaten — ook ABS, airbag en automaat.
• Lampjesgids — wat een dashboardlampje betekent, ook vanaf een foto.
• Kenteken-check — APK, verzekering en terugroepacties (RDW).
• Mijn voertuigen — tot drie auto's, met rapporten, ritten en je eigen
  sensoren per auto.
• Wintercheck — opwarmen, thermostaat, banden en het weerbericht.
• Caravancoach — schakeladvies bergop en lampjes op het koppelbereik.
• Aandrijfaccu-check — hybride of EV: de gezondheid (SoH) van de accu.
• Conditiescore — hoe je auto ervoor staat, uit onderhoud en ritten.

WAT JE NODIG HEBT

Een OBD2-adapter met Bluetooth. Getest met de OBDLink MX+ en de Vgate iCar
Pro BT 3.0; andere ELM327-adapters werken meestal ook. Vrijwel elke
personenauto vanaf bouwjaar 2001 (benzine) of 2004 (diesel) heeft een
OBD2-poort.

Zonder adapter kun je de app toch bekijken: er zit een demomodus in met
een gesimuleerde auto. Geen account nodig.

OVER DE AI-ANALYSE

Het diagnoserapport wordt geschreven door een taalmodel. Daarvoor heb je een
account en tegoed nodig; vóór elke analyse zie je precies wat hij kost. De
rest van de app — uitlezen, meten, grafieken, foutcodes opzoeken — werkt
zonder tegoed. Een rapport is een hulpmiddel, geen uitspraak van een
monteur, en vervangt geen inspectie of APK.

PRIVACY

PidLane vraagt toegang tot Bluetooth om de adapter te vinden, meer niet. De
scanpermissie is aangevraagd met de markering neverForLocation: de app
bepaalt je locatie niet en slaat hem niet op. Telemetrie gebruikt de
bewegingssensoren van je telefoon, niet je locatie.

Metingen staan op je toestel. Vraag je een analyse, dan gaan de meetwaarden
en voertuiggegevens naar onze server en naar de aanbieder van het taalmodel.
Je naam, e-mailadres en kenteken gaan daar niet mee. Laat je een lampje op
een foto herkennen, dan gaat die foto dezelfde weg; hij wordt niet bewaard.
Deel je meetdata voor referentiewaarden, dan gaat je chassisnummer niet mee
maar een berekende code — dat is pseudonimisering, geen anonimisering, en we
behandelen die gegevens dan ook als persoonsgegevens.

Zet je Mijn voertuigen aan, dan bewaren we je voertuigen, rapporten en ritten
bij je account. Dat vraagt je eigen akkoord; het kenteken staat versleuteld
opgeslagen.

Je account verwijder je zelf in de app, of via app.pidlane.nl/verwijderen.html.

De volledige privacyverklaring: app.pidlane.nl/privacy.html
Vragen: support@pidlane.nl
```

---

## 4. Grafisch materiaal

**Sinds 02-11-2026 staat alles in de repo**, in `marketing/play/uit/`; opnieuw
opgenomen op 27-12-2026 voor 3.7.0 (het nieuwe uiterlijk). Bron:
`marketing/play/opname.js` neemt de echte app op in demomodus (de
meekijkschermen komen uit `marketing/meekijken/opname.js`), `schermen.html` en
`grafiek.html` zetten er een kop en lijst omheen, `render.js` maakt de PNG's.
Verandert een scherm in de app, draai dan die drie opnieuw.

| wat | eis | bestand |
|---|---|---|
| App icon | 512×512 PNG, 32-bit, geen transparantie | `icon-512.png` (ongewijzigd) |
| Feature graphic | 1024×500 PNG/JPG, **verplicht** | `marketing/play/uit/feature-graphic.png` |
| Telefoonschermen | 2 t/m 8, 16:9 of 9:16 | `marketing/play/uit/1-…8-….png` (één liggend, zeven staand) |
| Promovideo | YouTube-link, optioneel | `marketing/pidlane-nieuw.mp4` kan erheen |

**Uploaden is handwerk** in de Console (Store-vermelding → Afbeeldingen); of
dat gebeurd is, ziet de repo niet. Zet de schermen in deze volgorde — de
eerste drie zijn wat de meeste mensen zien:

| # | bestand | kop |
|---|---|---|
| 1 | `1-hyperlane.png` (liggend) | Je auto, zoals je hem nog nooit zag |
| 2 | `2-meekijken.png` | Je monteur kijkt live mee |
| 3 | `3-foutcodes.png` | Lampje aan? Weet het in 30 seconden |
| 4 | `4-standen.png` | Kies je stand: Eco, Sport of Cruise |
| 5 | `5-slim.png` | Alleen wat er nu toe doet |
| 6 | `6-grafiek.png` | Zie het verloop, niet één moment |
| 7 | `7-accu.png` | Weet hoe je accu ervoor staat |
| 8 | `8-ik-wil.png` | Kopen, verkopen of op reis: één tik |

Elk scherm is de echte app (demomodus, gesimuleerde Mazda CX-5) zonder
statusbalk of navigatieknoppen, met alleen een kop erboven. Geen verzonnen
waarden en geen telefoonranden: een screenshot die niet overeenkomt met de
app is een afwijzingsgrond.

### Wat is er nieuw (bij de volgende build, max. 500 tekens)

"Wat is er nieuw" en de datum "Laatst geüpdatet" veranderen alleen met een
nieuwe build in de Console; wat via de server live gaat, ziet de Store niet.

Dit is dezelfde tekst als §14 — die is de bron.

---

## 5. Store settings

| veld | waarde |
|---|---|
| App or game | App |
| Category | Auto & Vehicles |
| Tags | OBD2, Car Diagnostics, Vehicle Maintenance (max 5) |
| Email address | support@pidlane.nl |
| Website | https://pidlane.nl |
| Phone | leeg laten (optioneel, en een nummer dat je niet opneemt is erger dan geen nummer) |
| External marketing | uit — deze app doet geen marketing buiten Play om |

---

## 6. Privacy policy URL

```
https://app.pidlane.nl/privacy.html
```

Controleer vóór het inzenden dat die URL opent **in een private venster,
zonder ingelogd te zijn**. Hij wordt door `wrangler.toml` als statisch bestand
geserveerd en staat niet in `run_worker_first`, dus hij hoort publiek te zijn —
maar dat is een aanname tot je hem hebt aangeklikt.

**En: de pagina moet dekken wat er in de bundel zit.** Op 11-09-2026 stond
`android.permission.CAMERA` in het samengevoegde manifest terwijl het woord
"camera" nul keer in `privacy.html` voorkwam. Play leest die pagina bij de
beoordeling naast het manifest; een permissie die in de bundel zit en niet in
de verklaring staat, is een afkeurgrond op zichzelf — en dit is er een die je
niet ziet, want de app doet het gewoon.

Het gat kon ontstaan omdat de twee kanten los van elkaar groeiden: het
manifest wordt door een workflow-stap samengesteld, de verklaring met de hand
geschreven. Dezelfde vorm die §11 al drie keer beschrijft. `test-privacydekking.js`
is nu de brug: hij leest de permissies uit `build-apk.yml` en eist per stuk een
woord in `privacy.html` waarmee een lezer de alinea erover vindt. Een permissie
die er nieuw bij komt en niet in zijn tabel staat, is ook fout — anders dekt
die test alleen wat er vandaag is.

De verklaring kreeg er daarom op 11-09 drie kopjes bij: *Camera en QR-codes*,
*Meten terwijl de app op de achtergrond staat* (de meetdienst van #18, met de
melding en het wakker houden van de processor) en *Bestanden op je toestel*.

---

## 7. App access

Dit is het belangrijkste veld van de hele inzending. Een reviewer heeft geen
auto, geen OBD2-adapter en geen account. Zonder uitleg krijgt hij een app die
blijft hangen op "verbinden", en dat leest als kapot in plaats van als
ontbrekende hardware.

Kies **"All or some functionality is restricted"** en vul twee regels in.

### Regel 1 — de demo

Instructions:

```
PidLane leest de boordcomputer van een auto uit via een OBD2-adapter in de
diagnosepoort. De hoofdfunctie vereist die hardware en een voertuig, en is
daarom niet volledig te beoordelen zonder beide.

Voor de review is er een demomodus die zonder adapter en zonder auto werkt.
Op het inlogscherm staat de knop "Try demo — no adapter needed", direct
onder de knop Inloggen. Daarna kies je een voorbeeldvoertuig (of vult een
Nederlands kenteken in) en draait de app op een gesimuleerde auto: live
sensorwaarden, foutcodes, grafieken en een voorbeeld van het
diagnoserapport.

Er is geen account nodig voor de demo.

De Bluetooth-permissie wordt uitsluitend gebruikt om de OBD2-adapter te
vinden en ermee te communiceren. De scanpermissie is aangevraagd met
neverForLocation; de app bepaalt geen locatie via Bluetooth. Vóór het eerste
verbinden toont de app hiervoor een aparte uitleg met een weigeroptie.

Vragen: support@pidlane.nl
```

### Regel 2 — een testaccount, en dit sla je niet over

De demo dekt het uitlezen, maar **niet** de AI-analyse: die loopt via de
server en vraagt een geldig sessietoken. Ziet een reviewer de kernfunctie uit
je storebeschrijving niet werken, dan is dat een afwijzing op "incomplete
access" — en die is volledig te voorkomen.

Maak vóór het inzenden een account aan met tegoed erop en vul het hier in.
Gebruik **niet** je eigen inlog: dat wachtwoord gaat naar Google.

| veld | waarde |
|---|---|
| Username | `demo@pidlane.nl` |
| Password | *staat alleen in het Console-veld — niet hier, zie de kader hieronder* |
| Any other instructions | zie hieronder |

Instructions:

```
Dit account heeft tegoed voor circa 10 AI-analyses.

De AI-analyse draait op metingen uit een echte auto, via een OBD2-adapter.
In de demomodus gaat er bewust niets naar het taalmodel: daar toont de app
een voorbeeldrapport, gemarkeerd als "VOORBEELDRAPPORT — DEMO". Zo gaat er
geen tegoed op aan een gesimuleerde auto en wordt er geen rapport over een
verzonnen voertuig bewaard.

Met dit account zie je na het inloggen het tegoed, Mijn voertuigen en, via
"Simuleer verbinding — bekijk je gegevens", de demo met dat voorbeeldrapport.

Het account bevat geen persoonsgegevens en is uitsluitend voor de review
aangemaakt.
```

> **Herzien op 01-10-2026.** Tot die dag stond hier dat de reviewer via de
> demo een echt AI-rapport kreeg (inloggen > "Try demo" > "Analyseer"). Sinds
> de demo-zandbak van 29-09 klopte dat niet meer: de demo geeft een
> voorbeeldrapport, en na het inloggen heet de demoknop "Simuleer verbinding —
> bekijk je gegevens". Een reviewer die de beloofde stap volgt en iets anders
> ziet, is precies de afwijzing op "incomplete access" die deze regel moest
> voorkomen.
>
> **Wat de reviewer nu niet ziet: een echte analyse.** Dat kan zonder auto
> niet, en dat is een besluit, geen vergissing. Zet er daarom in het veld
> *Any other instructions* een link bij naar een korte schermopname van een
> echte analyse (verbinden, meten, Analyseer, rapport). Google accepteert dat
> voor functies die hardware vragen; zonder opname is het een gok.

> **Zet het wachtwoord nooit in deze repo — deze repository is PUBLIEK.**
> Een wachtwoord in een gecommit bestand staat binnen een minuut wereldwijd
> online, op een account waar tegoed op staat. Het hoort alleen in het
> Console-veld *App access*: dat gaat naar Google en verder nergens heen.
> Deze repo is de bron van de app, niet van de sleutels.
>
> `test-playteksten.js` bewaakt dit sinds 10-09-2026: staat er alsnog een
> wachtwoordregel in dit document, dan wordt CI rood vóór het gepusht is.

---

## 8. Ads

**Antwoord: No.** De app bevat geen advertenties.

Dat is te controleren en het klopt: er zit geen advertentie-SDK in
`package.json`, er wordt geen advertentie-id opgevraagd, en `privacy.html`
zegt het ook ("Geen advertenties en geen advertentie-identificatie").

---

## 9. Content rating — de IARC-vragenlijst

Categorie kiezen: **Utility, Productivity, Communication or Other**.

| vraag | antwoord |
|---|---|
| Geweld (elke vorm) | Nee |
| Seksualiteit, naaktheid | Nee |
| Grof taalgebruik | Nee |
| Drugs, alcohol, tabak | Nee |
| Gokken (echt geld of gesimuleerd) | Nee |
| Angstaanjagende of schokkende inhoud | Nee |
| Discriminatie of haat | Nee |
| Deelt de app de locatie van de gebruiker met anderen? | **Nee** |
| Staat de app gebruikers toe te communiceren of inhoud te delen? | **Ja** — de diagnose-op-afstand koppelt twee gebruikers via een sessiecode, en rapporten zijn te delen |
| Kunnen gebruikers digitale aankopen doen? | **Nee** — er staat geen koopknop in de app (zie #42) |
| Bevat de app door gebruikers gegenereerde inhoud die openbaar is? | Nee — een sessie is één-op-één en met een code |

Verwachte uitkomst: **PEGI 3 / Everyone**.

Antwoord "Ja" bij de communicatievraag ook echt met ja. Verzwijgen wat de
remote-sessie doet en het later ontdekt zien worden kost je de hele
classificatie opnieuw.

---

## 10. Target audience and content

| veld | antwoord |
|---|---|
| Doelgroep-leeftijden | **18 en ouder**, uitsluitend |
| Spreekt de app onbedoeld kinderen aan? | Nee |
| Is de app ontworpen voor kinderen? | Nee |

Waarom alleen 18+: dit is gereedschap voor monteurs en autobezitters. Zet je
er een leeftijdsgroep onder de 18 bij, dan val je onder het Families-beleid,
en dat brengt eisen mee (advertentiebeleid, aanvullende verklaringen) waar
deze app niets aan heeft. `privacy.html` zegt hetzelfde: niet gericht op
kinderen, geen bewuste verzameling onder de 16.

---

## 11. Data safety — veld voor veld

Dit is de vaakst genoemde afwijzingsgrond: een formulier dat afwijkt van wat
de app doet. Onderstaande antwoorden zijn nagelopen tegen de code
(`pidlane-veldlab.js`, `worker.js`, `pidlane-klant.js`) en tegen
`privacy.html`. Opnieuw nagelopen op 27-09-2026 voor versie 3.1.0: Mijn
voertuigen en Mijn voorkeuren bewaren sindsdien gegevens bij het account, in
D1 (`kp_*` in `schema.sql`, `handleKlantPlatform` in `worker.js`). Wat alleen
in `localStorage` op het toestel blijft, hoort níét in dit formulier: Google
vraagt naar wat de app verlaat.

### Algemene vragen

| vraag | antwoord |
|---|---|
| Verzamelt of deelt je app de vereiste gebruikersgegevenstypen? | **Ja** |
| Worden alle verzamelde gegevens versleuteld verzonden? | **Ja** — alles gaat over HTTPS; `capacitor.config.json` zet `cleartext: false` |
| Bied je gebruikers een manier om verwijdering van hun gegevens te vragen? | **Ja** — in de app én via de URL in §12 |

> **Vink "Data is anonymized" NERGENS aan.** De VIN wordt
> gepseudonimiseerd, niet geanonimiseerd: het zout staat in clientcode, dus
> wie een VIN kent kan de code narekenen. Google's vragenlijst kent
> "anonymized" als expliciete keuze, en die is hier onjuist. `privacy.html`
> zegt in een eigen kader precies dit.

### Gegevenstypen — wat je aanvinkt

**Personal info → Email address**

| veld | antwoord |
|---|---|
| Verzameld | Ja |
| Gedeeld | Nee |
| Verplicht of optioneel | Verplicht (voor een account; de demo werkt zonder) |
| Doel | Account management |

**Personal info → User IDs**

| veld | antwoord |
|---|---|
| Verzameld | Ja |
| Gedeeld | Nee |
| Verplicht of optioneel | Verplicht |
| Doel | Account management, App functionality |

**Personal info → Other info** — voertuiggegevens: chassisnummer (als
pseudoniem), sensorwaarden, foutcodes, en sinds 3.1.0 het voertuigprofiel van
Mijn voertuigen: kenteken (versleuteld), merk, model, kilometerstand, APK- en
onderhoudsdatum

| veld | antwoord |
|---|---|
| Verzameld | Ja |
| **Gedeeld** | **Ja** — met de aanbieder van het taalmodel (Anthropic), die het rapport schrijft. Het kenteken en het chassisnummer gaan daar niet mee (sinds 08-10-2026 bewaakt door `test-vin-anoniem.js`) |
| Verplicht of optioneel | Optioneel — alleen als de gebruiker om een analyse vraagt, meetdata deelt of Mijn voertuigen aanzet |
| Doel | App functionality |

**App activity → Other user-generated content** — diagnoserapporten,
opgeslagen meetsessies, en sinds 3.1.0 wat Mijn voertuigen bewaart:
ritsamenvattingen, open punten, eigen notities en de voorkeuren van Mijn
voorkeuren

| veld | antwoord |
|---|---|
| Verzameld | Ja |
| Gedeeld | Nee |
| Verplicht of optioneel | Optioneel |
| Doel | App functionality |

**Photos and videos → Photos** — sinds 3.3.0 aangevinkt. De lampjesgids
stuurt, als de gebruiker daar zelf om vraagt en apart akkoord geeft, één
verkleinde foto van het dashboard via de eigen server naar Anthropic
(`pidlane-lampjes.js` → `apiFetch` met `extra.afbeelding`). Tot 3.2.0 stond
dit onder "niet aanvinken" met de reden dat de camera alleen een QR-code
leest; sinds #492 (14-10-2026) klopte dat niet meer. De foto wordt nergens
bewaard, dus *ephemeral* is waar. Anthropic verwerkt hem als dienstverlener
in opdracht, en dat telt voor Google niet als delen — maar §3 en
`privacy.html` noemen het wél, zodat formulier en verklaring niet uiteenlopen.

| veld | antwoord |
|---|---|
| Verzameld | Ja |
| Gedeeld | Nee (Anthropic is verwerker in opdracht, zie hierboven) |
| Tijdelijk verwerkt (ephemeral) | Ja — niet opgeslagen, niet bij ons en niet bij het account |
| Verplicht of optioneel | Optioneel |
| Doel | App functionality |

**App info and performance → Diagnostics** — sinds 01-10-2026 aangevinkt.
Een ingelogde app stuurt technische logregels naar de eigen server
(`logToSheets()` in `pidlane-auth.js` → `/airtable/log` → D1 `logregels`):
foutmeldingen, verbinden, uitschieters, met appversie, adapter, merk/bouwjaar
en het VIN-pseudoniem. Dat stond hier tot die dag als "niet aangevinkt", en
dat was onjuist: het verzamelen naar je eigen server telt voor Google ook. Het
e-mailadres gaat sinds dezelfde dag niet meer mee (`_vlGeenEmail()`).

| veld | antwoord |
|---|---|
| Verzameld | Ja |
| Gedeeld | Nee |
| Verplicht of optioneel | Verplicht (zolang je ingelogd bent) |
| Doel | App functionality, Analytics |

### Wat je NIET aanvinkt, en waarom

| categorie | waarom niet |
|---|---|
| **Location** (precies of bij benadering) | De app leest geen positie. `pidlane-gps.js` is uit de repo, `ACCESS_FINE_LOCATION` staat op `maxSdkVersion=30` en is puur een Android 11-eis om te mógen scannen. `test-geen-gps.js` bewaakt dat. |
| Financial info | Geen betaling in de app |
| Health and fitness | — |
| Messages | De remote-sessie stuurt meetdata, geen berichten |
| Audio files | — |
| Files and docs | Rapporten schrijft de app naar `Documents/PidLane/` op het toestel zelf. Ze gaan nergens heen tot de gebruiker ze deelt, en de app leest geen bestanden die hij niet zelf geschreven heeft |
| Calendar, Contacts | — |
| Web browsing history | — |
| App info and performance → Crash logs | Er gaat geen crashrapportage naar een dienst |
| Sensoren van de telefoon (Telemetrie, sinds 3.2.0) | Play heeft geen categorie voor de oriëntatie- en bewegingssensor, en ze geven geen positie (dus niet *Location*). De waarden blijven op het toestel; vraag je een AI-analyse met telemetrie aan, dan gaan ze mee als sensorwaarde — dezelfde verwerking als de autosensoren, die al onder *App functionality* valt. Niet in de gedeelde referentiedata. `privacy.html` noemt het onder *Sensoren van je telefoon* |
| **Device or other IDs** | Zie het kader hieronder: sinds 3.1.0 is dit een besluit en geen vanzelfsprekend "nee". |

> **Device or other IDs — besluit bij 3.1.0: aanvinken.** Van het toestel
> zelf gaat nog steeds geen id mee; het veldlab stuurt alleen de grofste soort
> (`telefoon` / `tablet` / `laptop`). Maar Mijn voorkeuren bewaart, als de
> gebruiker een vaste adapter vastlegt, de naam en het **Bluetooth-adres van
> de adapter** bij het account (`privacy.html`, kopje *Mijn voertuigen*). Een
> Bluetooth-adres is een MAC-adres, en dat is Google's eigen voorbeeld in deze
> categorie. Of een adapter "het toestel van de gebruiker" is, valt te
> betwisten — maar te veel aanvinken is geen afkeurgrond en te weinig wel, en
> `privacy.html` noemt het al. Invullen: Verzameld **ja**, Gedeeld **nee**,
> **Optioneel**, doel **App functionality**.

---

## 12. Data deletion

| veld | waarde |
|---|---|
| Kunnen gebruikers verwijdering aanvragen? | Ja |
| URL | `https://app.pidlane.nl/verwijderen.html` |
| Verwijdert de app het account zelf, of alleen gegevens? | **Beide** — account én bijbehorende gegevens |

Deze URL moet openen **zonder in te loggen en zonder de app** — dat is de hele
reden dat Google hem apart vraagt: iemand die de app al gewist heeft moet er
nog bij kunnen. `public/verwijderen.html` is daar precies voor gemaakt en
bevat bewust geen formulier: verwijderen vraagt een ingelogde sessie plus het
wachtwoord, en dat hoort in de app.

Mijn voertuigen en Mijn voorkeuren gaan mee: de nachtelijke opruimer
(`klantWachtrijOpruimen` in `worker.js`) wist eerst de `kp_*`-rijen van een
verwijderd account en pas daarna het account zelf. Mislukt het eerste, dan
blijft het tweede staan en probeert hij het de volgende nacht opnieuw.
Sinds 01-10-2026 wist hij in dezelfde stap ook de logregels en
veldlabrecords waar het e-mailadres van die klant in staat
(`klantSporenWissen`); tot die dag bleven die staan, en dan was "Beide" hier
niet waar.

De termijn die je hier noemt (30 dagen) staat op één plek in de code:
`KLANT_BEWAARDAGEN` in `worker.js`. Verandert die, dan verandert deze regel
mee, plus `privacy.html` en `verwijderen.html`.

---

## 13. Overige verklaringen onder App content

| verklaring | antwoord |
|---|---|
| Government apps | Nee |
| Financial features | **Geen van toepassing** — geen lenen, geen beleggen, geen crypto, geen betaalverkeer in de app |
| Health apps | Nee |
| News app | Nee |
| COVID-19 contact tracing | Nee |
| Data safety (zie §11) | ingevuld |
| Advertising ID | **Niet gebruikt** — de app vraagt hem niet op en er zit geen SDK in die dat doet |
| Photo and Video permissions | Niet van toepassing — geen `READ_MEDIA_*` in het manifest |
| Foreground service permissions | **Ja, één type: `connectedDevice`** — zie hieronder |
| Beeld-in-beeld (sinds 3.1.0) | **Geen verklaring** — picture-in-picture is een manifestattribuut (`supportsPictureInPicture`), geen permissie. Hij staat hier zodat je niet gaat zoeken |


### De foreground service-verklaring (sinds 11-09-2026)

Android 14 eist dat elke foreground service een **type** draagt, en Google Play
eist sinds die versie dat je per type verklaart waaróm de app hem nodig heeft.
Dit formulier staat onder *App content → Foreground service permissions* en
wordt pas zichtbaar zodra er een bundel is geüpload die zo'n permissie vraagt.
Sla je het over, dan blokkeert de release — en de melding wijst niet naar dit
formulier maar naar "je hebt nog openstaande verklaringen".

De bundel vraagt er precies één: `FOREGROUND_SERVICE_CONNECTED_DEVICE`.

| veld | wat je invult |
|---|---|
| Type | Connected device |
| Wat doet de functie | De app meet live sensorwaarden uit een OBD2-adapter die via Bluetooth aan de auto hangt. De service houdt die meting en de Bluetooth-verbinding in leven terwijl de bestuurder rijdt en het scherm uit staat of een andere app op de voorgrond komt. |
| Waarom kan het niet anders | Zonder de service zet Android het app-proces stil zodra de app naar de achtergrond gaat. De meting valt dan midden in een rit uit en de Bluetooth-socket wordt opgeruimd; de meetreeks heeft daarna een gat van minuten. Gemeten op 02-09 en 09-09-2026: 84 en 132 seconden volledige stilte. |
| Wanneer draait hij | Uitsluitend zolang er een echte adapterverbinding is. Hij start bij het verbinden en stopt bij het verbreken. |
| Zichtbaar voor de gebruiker | Ja — een doorlopende melding ("PidLane meet door") zolang de service draait. |

**Bij dit formulier hoort een schermopname.** Play vraagt om een korte video of
opname waarin de functie te zien is. Toon: verbinden met de adapter, de melding
die verschijnt, wegschakelen naar een andere app, en terugkomen met de meting
nog intact.

**En met `WAKE_LOCK`.** Sinds 11-09-2026 neemt de service ook een
`PARTIAL_WAKE_LOCK`, zodat de meting doorloopt als het scherm uitgaat en het
toestel wil gaan slapen. Dat is een *normal permission*: geen aparte verklaring,
geen Data safety-gevolg, en de gebruiker krijgt er geen dialoog voor. Hij staat
hier omdat een reviewer die hem in de permissielijst ziet er een reden bij wil,
en die reden is dezelfde als hierboven: een meetreeks met een gat van minuten
is geen meetreeks.

**Let op de koppeling met `POST_NOTIFICATIONS`.** Die permissie zit óók in de
bundel en hoort bij deze service: zonder toestemming onderdrukt Android 13+ de
melding terwijl de service doorloopt. Dat is geen aparte verklaring waard, maar
het is wél de reden dat de permissie er staat — en dat is wat een reviewer
vraagt als hij hem ziet.

**Sinds 29-09-2026 ook: APK- en onderhoudsherinneringen.** Via
`@capacitor/local-notifications`, alleen als de gebruiker zelf "Herinner me"
kiest. Twee gevolgen voor de permissielijst:

- `RECEIVE_BOOT_COMPLETED` (normal permission, geen verklaring): na een herstart
  plant de plugin de herinneringen opnieuw in. `POST_NOTIFICATIONS` wordt nu
  óók voor deze meldingen gebruikt; de runtime-vraag komt pas bij "Herinner me".
- `SCHEDULE_EXACT_ALARM` brengt de plugin mee en gaat er in `build-apk.yml` met
  `tools:node="remove"` weer uit. Play staat hem alleen toe voor wekker- en
  agenda-apps; de bundelcontrole faalt als hij er toch in zit.

**Sinds 27-10-2026 ook: de app opent als de auto start.** Via
`CompanionDeviceManager` (native `PLWekkerPlugin` + `PLWekkerDienst`), alleen
als de gebruiker zelf een apparaat kiest in Androids eigen keuzelijst.

- `REQUEST_OBSERVE_COMPANION_DEVICE_PRESENCE` (normal permission, geen
  verklaring): Android meldt de dienst wanneer het gekoppelde apparaat
  verschijnt. De dienst zelf vraagt `BIND_COMPANION_DEVICE_SERVICE`, zodat
  alleen het systeem hem bindt.
- `uses-feature android.software.companion_device_setup` met
  `required=false`: zonder die functie installeert de app gewoon.
- Data safety verandert niet: het Bluetooth-adres bewaart Android zelf, er
  gaat niets naar een server. Zie privacy.html, "De app opent als je auto start".

Data safety verandert niet: de herinneringen worden alleen op het toestel
ingepland, er gaat niets naar een server.

---

## 14. Release notes

Maximaal 500 tekens per taal. `test-playteksten.js` telt dat mee, dus korten
gebeurt hier en niet tijdens het plakken.

**Sinds 3.1.0 is dit een update**, geen eerste inzending meer: de gesloten
test loopt. Tot 27-09-2026 stond hier "Eerste versie in de Play Store" en een
beschrijving van wat de app ís; nu zegt het veld wat er nieuw is. De regel
eronder blijft: dit veld doet dezelfde belofte als §3 — en twee velden die met de
hand hetzelfde beschrijven, lopen hier uit de pas. Dat is de fout die §16 op
10-09 de kop kostte en die §11 twee keer eerder maakte. **`test-playteksten.js`
controleert daarom dat elke functie die dit veld noemt óók in §3 staat**; noem
je hier iets nieuws, dan hoort het daar eerst.

**Nagelezen tegen de code op 06-11-2026, voor 3.5.0.** Hyperlane is
`pidlane-hyperlane.js` in `pidlane-visueel.js`, de accu- en dynamotest is
`pidlane-accutest.js`, het startscherm in lagen is
`pidlane-thuis.js` (Meer → Startscherm aanpassen), de vaste expert is #646 en
de conditiescore #475.

**Nagelezen tegen de code op 22-10-2026, voor 3.4.0.** Het aankooprapport is
`pidlane-aankooprapport.js` (`PLAankoop`, knop in de koopcheck), de wintercheck
is `pidlane-winter.js` met `pidlane-weer.js` (`/weer` in `worker.js`, plaats
uit een lijst, geen locatie) en `pidlane-winterrit.js`, het klokje in
beeld-in-beeld met de stopknop is `pidlane-pip.js` met `native/PLPip.java`, en
snel verbinden met een bekende auto staat in `pidlane-bt.js`.

**Nagelezen tegen de code op 17-10-2026, voor 3.3.0.** De lampjesgids met foto
is `pidlane-lampjes.js` (#492), alle stuurapparaten is UDS 0x19, de
kenteken-check in Mijn voertuigen en de terugroepmelding staan in
`pidlane-garage.js` (#493), de conditiescore is #475, tankbeurten #469 en de
rondgang `pidlane-rondgang.js`. Expert op afstand is het blok `#plExpert` op
Home (`PLNav.expert()`), dat de vensters van `pidlane-remote.js` opent.

**Nagelezen tegen de code op 06-10-2026, voor 3.2.0.** Slim visueel is
`pidlane-visueel.js` met de schermen uit `pidlane-visprofiel.js`, telemetrie is
`pidlane-telemetrie.js`, het inmeten is `PLVerbind` in `pidlane-bt.js` (#388),
Bluetooth uit is `btAanVoorKeten()` (#359), de herinneringen zijn
`pidlane-herinner.js` en de rit-monitor bij schakelen is #400.

**Nagelezen tegen de code op 27-09-2026, voor 3.1.0.** De functies die
hieronder bij naam genoemd worden bestaan als eigen module: Mijn voertuigen is
`pidlane-garage.js` met `handleKlantPlatform` in `worker.js` (maximaal drie
actieve voertuigen: `KP_MAX_ACTIEF`), Mijn voorkeuren is `pidlane-voorkeur.js`,
meting in beeld is `pidlane-pip.js` met `native/PLPip.java`. De demoregel
onderaan blijft staan: dat is de zin die een reviewer zonder auto als eerste
probeert. De knoppen erachter bewaakt `test-demo-toegang.js`; de zin zelf
toetst hij niet.

**Eén taal, en dat is een besluit** — zie de regel onder §0. Dit veld had tot
10-09-2026 ook een en-US-blok, net als §2, terwijl §3 er geen had (#177).

**Nagelezen tegen de code op 24-11-2026, voor 3.6.0.** De caravancoach is
`pidlane-caravan.js` met het trekpaneel in `pidlane-visueel.js` en
`schakelTrek()` in `pidlane-berekend.js` (#742, #743), de aandrijfvorm
`pidlane-aandrijving.js` met de SoH in `pidlane-koopcheck.js` (#751), Klassiek
`pidlane-werkgebied.js`, de accuspanning via de adapter `plAccuViaAdapter()` in
`pidlane-plload.js` en de versiemelding `pidlane-versie.js`. De aircocheck is
weg (23-11-2026): niet professioneel genoeg.

**Nagelezen tegen de code op 27-12-2026, voor 3.7.0.** Het uiterlijk is
`pidlane-stijl.css` met `pidlane-thuis.js`; de ring in Overzicht en Slim is
`ovzOordeel()` in `pidlane-pids.js` en `ringBij()` in `pidlane-rondgang.js`; de
tips zijn `pidlane-wenk.js`; de wisknop staat in `pidlane-privacy.js`.

```
Versie 3.7: een nieuw uiterlijk.
Met Check mijn auto, Slim en Accu & laadsysteem.

- Grotere letters, rustige kaarten en iconen in plaats van plaatjes.
- Een ring zegt meteen of alles goed is.
- Korte tips laten zien wat je kunt vegen of aantikken.
- Alles wissen staat nu ook bij Privacy.
- Bijgewerkte beveiliging van de app zelf.

Geen adapter? Probeer de demomodus op het startscherm.
```

De tekst van 3.6 is nooit in de Store gezet (daar staat "Release in de Play
Store", #766); hij staat in `git log` van dit bestand.

---

## 15. Closed testing

Google verlangt voor een nieuw ontwikkelaarsaccount een gesloten test vóór
productie. Wat je invult:

| veld | waarde |
|---|---|
| Track | Closed testing |
| Testers | e-mailadressen van het pilotbedrijf plus eigen adressen |
| Feedback channel | `support@pidlane.nl` |
| Countries | Nederland (breid uit zodra de RDW-kentekenfunctie niet meer het enige regiogebonden stuk is) |

De gesloten test is ook de plek waar de dingen uitkomen die de gate niet kan
zien: of `errorPath` op een toestel zónder netwerk echt de eigen foutpagina
toont, en of de bovenrand en onderrand op Android 15+ overal kloppen.

---

## 16. Vóór je op inzenden drukt

**Deze lijst had één fout, en die is op 10-09-2026 gerepareerd.** Hij stond vol
vinkjes die gezet waren op build #423 van 03-09. Sinds die dag zijn er negen
builds bij gekomen en is er fors verbouwd — laag 2 en 3 uit de meetketen weg,
de begeleide run herbouwd tot twee rondes, de ritwaarnemer uitgebreid. Een
aangevinkt hokje dat over een build gaat die je niet uploadt, is erger dan geen
hokje: het stelt je gerust over iets wat niet nagekeken is.

De lijst staat daarom in twee delen, en dat onderscheid is de hele reparatie.

### 16a — Wat een test bewaakt (blijft vanzelf waar)

Deze punten hoef je niet opnieuw na te lopen. Ze worden bij elke commit
gecontroleerd door `plcheck.sh`; gaat er iets stuk, dan wordt CI rood vóór er
iets gebouwd wordt. Vink ze één keer af en laat ze staan.

**Twee regels in deze tabel logen, en dat is op 10-09-2026 gerepareerd.**

De regel *"Geen koopknop in de app, geen APK-distributie in de app"* noemde
`test-playteksten.js` als wachter. Dat bestand toetst tekenlimieten, URL's,
anonimisering, versienummer, wachtwoorden, release notes en taalblokken —
koopknop noch APK komt erin voor. Er stond dus een vinkje onder "blijft vanzelf
waar" boven iets wat niemand nakeek. `test-schilgrenzen.js` doet het nu wél, en
`pidlane-klant.js` houdt de betaallink in de schil dicht ongeacht wat er in de
Config-tabel staat — want die knop was vanuit Airtable aan te zetten, zonder
commit, zonder gate en zonder build.

De regel over locatie stond er terecht, maar de toets eronder liep met
`.every()` over een lege lijst en stond daarom groen op nul regels, terwijl de
BT-plugins de permissie ongegrensd meebrachten. Zie `PIDLANE.md` §11.

Dat is dezelfde fout als 16b hieronder beschrijft: **een vinkje dat je
geruststelt over iets wat niet nagekeken is, is erger dan geen vinkje.** Staat
er een test bij een regel, dan hoort die regel in die test terug te vinden te
zijn.

| punt | bewaakt door |
|---|---|
| `versionName` in `package.json`, `public/config.js` en dit document gelijk (3.7.0) | `test-playteksten.js` |
| Geen locatie: manifest, code en de drie verklaringen zeggen hetzelfde | `test-geen-gps.js` |
| Foutpagina in de schil als de app niet laadt (`server.errorPath`) | `test-foutpagina.js` |
| `feat_demo` dekt beide demoknoppen — geen dode knop op het loginscherm | `test-demo-toegang.js` |
| Geen koopknop en geen APK-download in de Play-schil | `test-schilgrenzen.js` |
| Geen locatie zonder grens in de bundel zelf | `test-geen-gps.js` + de poort op het samengevoegde manifest |
| Privacy- en verwijder-URL wijzen naar dezelfde host als de app | `test-playteksten.js` |
| Elk invulveld past binnen de tekengrens van de Console | `test-playteksten.js` |
| Het document beweert nergens dat gegevens *anoniem* zijn | `test-playteksten.js` |
| Het icoon staat op een pad dat een build start | `test-icoonpad.js` |
| De APK-sleutel die de build schrijft, is die de Worker leest | `test-apkpad.js` |
| De meetdienst zit in de bundel, met het juiste type én de permissie erbij | `test-nativeschil.js` + de poort op het samengevoegde manifest |
| De toestemmingstekst noemt pseudonimisering, geen anonimisering | `test-toestemmingstekst.js` |
| Elke permissie in de bundel wordt in `privacy.html` uitgelegd | `test-privacydekking.js` |

### 16b — Wat op een TOESTEL bewezen moet zijn, en op wélke build

Deze punten verlopen bij elke nieuwe build, en daarom staat het buildnummer
erbij in plaats van een kaal vinkje. Bij vijf van de zes moet er een mens met
een telefoon aan te pas komen; geen enkele test dekt ze.

De eerste regel is de uitzondering en staat hier om de andere reden: die wordt
door de build zélf bewezen — *Verify signature* en de stap *Controleer het
samengevoegde manifest* draaien op elke run — maar hij verloopt net zo hard,
want hij gaat over één bepaalde bundel. Vul hem dus bij, tik hem niet af.

> **Vul hier de build in die je gaat uploaden**, en zet er per regel het
> buildnummer bij waarop je het gezien hebt. Staat er een ouder nummer dan de
> build hierboven, dan is dat punt niet nagekeken.
>
> **Upload-build: nog te bouwen  (datum: —, versie 3.7.0)** — de vorige was `#620` (3.6.0, sinds 25-11-2026 in de Store)

| punt | laatst bewezen op |
|---|---|
| `.aab` gebouwd én ondertekend, `versionCode` loopt mee met `run_number` | build #559, 22-10-2026 — `versionCode 559 versionName 3.4.0`, en *Verify signature* meldde "Bundle is ondertekend" |
| Foutpagina doet het echt: vliegtuigmodus aan, koud gestart, eigen scherm in plaats van `net::ERR_` | build #423, 03-09-2026 om 20:16 |
| Demo één keer helemaal doorlopen op een schoon toestel zonder adapter | build #423, 03-09-2026 |
| Disclosure verschijnt vóór het Android-permissiedialoog, niet erna | nog niet bewezen |
| Weigerknop: geen permissieverzoek, geen verbinding, app blijft heel | nog niet bewezen |
| De begeleide run opent en loopt door — dit is het scherm dat een reviewer als eerste ziet na de demo | nog niet bewezen |
| De meetdienst-melding verschijnt bij het meten en verdwijnt als de meting stopt — een foreground service zonder zichtbare melding is een afkeurgrond | build #438, 11-09-2026 — melding stond er tijdens de rit |
| Het weigeren van de meldingspermissie laat de app heel: meten gaat door, alleen zonder melding | nog niet bewezen |
| Meting in beeld (sinds 3.1.0): tijdens het meten wegschakelen geeft het kleine venster, de meting loopt zichtbaar door, en terugkomen geeft het volle scherm terug. Ook met de sensoren pas ná het verbinden gekozen — dat was de volgorde waarin het venster tot 23-09 nooit verscheen | nog niet bewezen |
| Meting in beeld uit via `feat_pip` in de Config: geen venster meer, zonder nieuwe build | nog niet bewezen |
| Mijn voertuigen (sinds 3.1.0): akkoord geven, een voertuig bewaren, uitloggen en op een tweede toestel terugzien; daarna *Alles wissen* en zien dat het weg is | nog niet bewezen |
| Bluetooth uit (sinds 3.2.0, #359): op Verbinden tikken met Bluetooth uit geeft de systeemvraag van Android; weigeren geeft meteen "Bluetooth staat uit", zonder anderhalve minuut zoeken | nog niet bewezen |
| Telemetrie (sinds 3.2.0): Slim visueel → Telemetrie toont horizon, G-cirkel en de twee autootjes op één scherm, en ze bewegen mee; Nulstellen wist het piekballetje | nog niet bewezen |
| Basismeter (08-10-2026): Slim visueel → Basis toont koelwater en brandstof als bogen onderin, het verbruik onder de km/h en het bereik of de rit linksonder; op een plek tikken laat je kiezen, *Automatisch* zet hem terug | nog niet bewezen |
| Lampjesgids-foto (sinds 3.3.0, #492): 📷 Foto van het dashboard geeft eerst het eigen akkoordscherm, daarna de camera van Android; de gids opent op het herkende lampje. In de demo en zonder tegoed geen verzending | nog niet bewezen |
| Alle stuurapparaten (sinds 3.3.0): 🧩 geeft per stuurapparaat een antwoord of een nette melding, en de app blijft verbonden | nog niet bewezen |
| Terugroepmelding (sinds 3.3.0, #493): met herinneringen aan een Android-melding bij een nieuwe open terugroepactie, en geen melding voor een actie die de fabrikant als hersteld meldt | nog niet bewezen |
| Aankooprapport (sinds 3.4.0): koopcheck doorlopen, 📄 Aankooprapport maken, de PDF opent met datum, tijd en de getypte plaats, zonder chassisnummer | nog niet bewezen |
| Beeld-in-beeld-klokje (sinds 3.4.0): vierkant venster met naald; de stopknop van Android verbreekt de verbinding en sluit het venster | nog niet bewezen |
| Wintercheck (sinds 3.4.0): winterkaart op het startscherm, plaats uit de lijst, weerbericht komt binnen zonder locatiepermissie | nog niet bewezen |
| Herverbinden (08-10-2026, #453): adapter even uit de OBD-poort trekken met de motor aan, terugsteken, niets aanraken — de app hervat zonder protocolvraag. Daarna blok 5 draaien | nog niet bewezen |

**Let op bij 3.7.0.** Elk scherm heeft een nieuw uiterlijk en Capacitor ging
van 8.5.0 naar 8.5.3 (lek GHSA-rvm3-566m-v7fv, #805). Die versie verandert ook
`SystemBars.java`: kijk op een toestel naar de boven- en onderrand, staand en
liggend, en loop daarna verbinden, camera en meldingen na. Geen regel in de
tabel is op een build van ná 25-11 bewezen; de demo en de disclosure vóór de
permissie eerst.

**Let op bij 3.6.0.** 3.5.0 is nooit geüpload, dus alles sinds 22-10 is nieuw
voor de Store: Hyperlane, de accu- en dynamotest, het startscherm in lagen, en
sinds 06-11 de caravancoach, de aandrijfvorm met SoH, Klassiek, de versiemelding
en de rapporten-ring. De aircocheck is weg — controleer dat Seizoenscheck op
Home meteen de wintercheck opent.

**Let op bij 3.5.0.** Tussen 22-10 en 06-11 kwamen Hyperlane, de accu- en
dynamotest, de meetcoach, rapporten aanvragen, de vaste expert, de autofoto en
het startscherm in drie lagen erbij. Geen regel in de tabel is op een build van
ná 22-10 bewezen; loop ze op de upload-build na, het startscherm en de demo
voorop.

**Let op bij 3.4.0.** Tussen 17-10 en 22-10 kwamen het aankooprapport, de
wintercheck met weer via de Worker, het beeld-in-beeld-klokje, snel verbinden
en het oordeel naar toestand erbij. Geen regel in de tabel is op een build van
ná 17-10 bewezen; loop ze op de upload-build na, de demo en de begeleide run
voorop.

**Let op bij 3.3.0.** Tussen 08-10 en 17-10 is veel verbouwd: Slim als
rondgang, één meetscherm (#452), mode 06 en UDS in het onderzoek, de
lampjesgids met foto, de kenteken-check, conditiescore en tankbeurten. Geen
regel in de tabel hierboven is op een build van ná 08-10 bewezen; loop ze op de
upload-build na, de demo en de begeleide run voorop.

**Let op bij 3.2.0.** Na de geslaagde gesloten test (#408) zijn Slim visueel,
het inmeten van de verbinding, de demo (stuurt niets meer) en het verbinden met
Bluetooth uit verbouwd. Ook hier geldt: een oud buildnummer is geen bewijs.
Op 08-10 kwamen daar nog bij: de Basismeter, het herverbinden (#453), de
systeemtest zonder hybridetests (#430) en geen chassisnummer meer naar de AI.
Elke wijziging aan `public/privacy.html` op `main` start bovendien vanzelf een
nieuwe build; upload de build van ná de laatste merge, niet een eerdere.

**Let op bij 3.1.0.** Alle "laatst bewezen"-regels hierboven gaan over builds
van vóór 12-09-2026. Sindsdien zijn beeld-in-beeld (#228), Mijn voertuigen,
Mijn voorkeuren, de opstart-intro en het herverbinden verbouwd. Een oud
buildnummer in deze tabel is dus geen bewijs voor de bundel die je nu
uploadt — loop de regels opnieuw na op de nieuwe build.

**Let op bij de demo-doorloop.** De begeleide run is op 10-09 verbouwd tot twee
rondes (meetrit en toestelronde). Een doorloop van vóór die datum zegt niets
meer over wat een reviewer nu ziet.

### 16c — Buiten de repo, en dit is de helft die blijft liggen

Hier kan de code niets aan doen; dit is handwerk in andere systemen.

- [ ] `support@pidlane.nl` bestaat en wordt gelezen — sinds 08-10-2026 het enige
      adres overal (Console, privacyverklaring, verwijderpagina, app); een reviewer
      mag erop mailen, en `verwijderen.html` stuurt
      verwijderverzoeken daarheen, niet naar `info@`. Een verwijderverzoek dat
      in een lege bus valt, is precies wat §12 belooft te voorkomen
- [ ] `https://app.pidlane.nl/privacy.html` opent in een private venster
- [ ] `https://app.pidlane.nl/verwijderen.html` opent in een private venster
- [ ] `feat_demo` staat AAN in de AppConfig (sinds 01-10-2026 in D1, tabel `app_config`) — staat hij uit,
      dan klopt §7 niet meer
- [ ] Het reviewaccount `demo@pidlane.nl` bestaat, heeft tegoed, en is
      **niet** je eigen inlog — zie §7
- [ ] Het wachtwoord van dat account staat in het Console-veld *App access*
      en **nergens in deze repo**: dit is een publieke repository
- [ ] Data safety-formulier ingevuld volgens §11, met "anonymized" NERGENS
      aangevinkt
- [x] Feature graphic gemaakt (1024×500)
- [x] Twee schermafbeeldingen met echte meetwaarden, op een echt toestel
