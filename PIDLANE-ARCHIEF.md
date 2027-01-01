# PIDLANE-ARCHIEF.md — afgehandelde bevindingen

Dit is de staart van §11 van `PIDLANE.md`: bevindingen die zijn afgehandeld en
waarvan de uitleg ouder is dan twee weken. Ze staan hier omdat een herziene
conclusie meer waard is dan een weggepoetste — de `ATI`-vergissing in §1 van
`PIDLANE.md` is daar het voorbeeld van.

**Dit bestand wordt niet standaard gelezen.** Zoek er gericht in (`grep`) als
je wilt weten of iets eerder is geprobeerd en waarom het toen niet werkte.
Voor de huidige stand van zaken zijn de GitHub-issues de bron, voor de
architectuur `PIDLANE.md`.

Verplaatst op 02-09-2026. Snijlijn: alles gedateerd op of vóór 19-08-2026.

---

## 01-01-2027 — "Data stabiel" met vier van de tien sensoren

- In het logboek stond met een Vgate `Data stabiel (timeout, 4/10 PIDs) — AI analyse beschikbaar`. De regel erachter (70% vijf
  keer gemeten, of anders na 12 s) gaat uit van een adapter die alles binnen een paar seconden haalt. In de rustige stand
  kan dat niet. `PLRustig.gemeten()` kijkt nu per sensor. Het dak (vier beurten, hoogstens 60 s) blijft nodig: een sensor
  die nooit komt zou de AI anders voorgoed dichthouden. Voor andere adapters is er niets veranderd.
- AI Datalog had hetzelfde gat: in 20 s kwam een sensor soms één keer langs, en daar stond dan een trend bij.
- **Firmware.** `ATI` geeft bij deze adapter "ELM327 v2.3" en niet zijn eigen versie. Het commando `VTVERS` staat in de
  changelog van Vgate; hoe het antwoord eruitziet niet. Het wordt dus ongekeurd getoond en nergens op beslist.
- **Herzien.** "Rijden geeft meer fouten" klopt niet. De volledige rit van 26 minuten: 7603 vragen, 192 CAN ERROR (2,5%),
  allemaal opgelost door opnieuw te vragen, 6 NO DATA, geen stilte. Stilstaand 2,3%, rijdend 2,7%: te dicht bij elkaar.

## 01-01-2027 — De eerste rit met de rustige stand, en twee keer toerental

- **Gemeten, één rit van ruim acht minuten met een Vgate (BLE):** 2321 vragen, 57 CAN ERROR (2,5%), 57 keer hielp opnieuw
  vragen, 4 NO DATA, geen enkele stilte. Ritten zonder deze stand vielen in tien minuten vier keer stil. De fouten zijn dus
  niet weg, ze worden opgevangen. Eén rit is geen bewijs.
- Een ronde duurt zo ongeveer 1,2 s, en dat zie je aan de naald. Sneller kan door de rust te korten of in groepen te
  vragen, maar dat haalt weg wat hem stabiel hield. Daarom alleen herverdeeld: zelfde zes vragen, toerental en snelheid
  twee keer. De prijs is dat belasting en gasklep om de ronde komen en de rest half zo vaak. Vandaar alleen met Slim
  visueel in beeld en zonder lopende meting; `cadans()` rekent mee, zodat meldingen navenant langer wachten.

## 31-12-2026 — Eén werkwijze voor de Vgate in plaats van losse reparaties

- Vijf reparaties in een dag (kanaal, basisstand, herstel, ingang kiezen) haalden elk iets weg en lieten de Vgate toch
  stilvallen. De gebruiker vroeg terecht om één werkende methode. Gekozen: die van MeltemiOBD (GPLv3; de werkwijze
  nagebouwd, geen code overgenomen). Zes vragen, een voor een, zonder antwoordcijfer, dan 250 ms rust; een fout overslaan.
- **Wat er bewust anders is.** MeltemiOBD kent zes vaste sensoren. Hier gaan toerental, snelheid, belasting en gasklep elke
  ronde mee en wisselt de rest op de twee plaatsen die overblijven: evenveel vragen, meer sensoren. En na CAN ERROR gaat
  eerst ATPC de deur uit, zoals AndrOBD doet: vier van de vijf stiltes begonnen direct na een CAN ERROR.
- **Eerder fout.** "De groepen of het antwoordcijfer veroorzaken CAN ERROR" is door de ritten weerlegd: in de basisstand kwam
  het net zo goed voor. Zonder cijfer meten hoort bij de werkwijze, niet bij een bewezen oorzaak.
- **Valse meldingen** kwamen uit drie aannames die alleen bij een snelle adapter kloppen: een sensor die niet kwam is stuk,
  waarden zijn tegelijk gemeten, en NO DATA op 03 betekent geen codes. `PLRustig` beantwoordt die drie op één plek.
- De gezondheidscheck keurde bij het stilvallen 53 van de 55 sensoren af. In de rustige stand is er geen check, en gaat er
  dus ook geen oordeel het voertuigprofiel in.
- **Niet bewezen:** dat de echte Vgate hiermee niet meer stilvalt. De simulatie toont dat PidLane zich zo gedraagt en fouten
  goed uitlegt; of de adapter het volhoudt zegt alleen een rit. MeltemiOBD toont dat zelf ook nergens aan.

## 31-12-2026 — Een stille testbrowser hield de tegenproef 14 minuten vast

- PR #834, tegenproef deel 2/8: na 262 gevangen fouten geen uitslag meer, tot GitHub het deel na 20 minuten afbrak.
  Hij hing op `bproef-rontgen.js` met een fout in `pidlane-visbeeld.js`; geen van beide zat in die PR. Lokaal drie keer
  goed in 19 s.
- **Achtergebleven browsers, gemeten.** Een rode proef eindigt meestal met `process.exit()` zonder `stop()`, en zijn
  Chromium draaide dan door. GitHub ruimde na de drie vastgelopen delen 45 tot 52 Chromium-processen op. Nagebouwd: alle
  vier de manieren om te eindigen (zonder stop, SIGTERM, eerste FOUT, tijdens het starten) lieten er een of twee achter.
  Nu draait Chromium in een eigen procesgroep en gaat die altijd mee. Dat dit de Röntgenproef liet stilvallen is de
  sterkste verklaring, geen bewijs: deel 6 liet er 58 achter en had geen Röntgenmutatie. Eerst dacht ik aan drie BLE-proeven
  tegelijk; dat klopte niet, want de tweede poging viel stil toen die al klaar waren.
- Wat wel vaststaat: `cmd()` in `plbrowser.js` wachtte zonder grens, en `stop()` wachtte op een server waarvan de
  verbindingen openbleven als Chromium SIGTERM negeerde.
- Nu: 2 minuten per opdracht, een crash of weggevallen verbinding meteen gemeld, exit 75 = niet gemeten. `plmutate.sh`
  doet zo'n proef één keer over (en kapt elke test af na 5 minuten); weer stil is rood, nooit "gevangen".

## 31-12-2026 — Eén Vgate, twee ingangen, en een pincodevraag

- Zoeken via gewone Bluetooth zag `IOS-Vlink` én `Android-Vlink`. `connectSPP()` pakte de eerste
  naam die op een adapter leek: `IOS-Vlink`, de BLE-ingang. Dat mislukte na 12 s; daarna lukte BLE.
- De gebruiker zag kort een pincodevraag van Android. Dat die hiervandaan kwam is waarschijnlijk,
  niet bewezen: het logboek noteert zo'n vraag niet.
- Het verklaart de CAN ERROR's niet: die waren er ook in ritten waarin alleen BLE gebruikt werd.
- Open vraag: is dezelfde Vgate via `Android-Vlink` wel foutloos? Daarvoor telt gewone Bluetooth nu apart mee.

## 31-12-2026 — Vgate iCar Pro echt gemeten; de naam klopte niet

- Chrome op Android via Web Bluetooth, CX-5: `IOS-Vlink`, kanaal `e7810a71`, ELM327 v2.3,
  keuring volledig, 60 ms per verzoek, 16 verzoeken/s. Dus niet `18F0` (#819) bij deze.
- `adapterNaam()` kende alleen de app-routes en viel in de browser terug op `spp_name`, de
  vaste adapter uit het account. De kolom adapter in de log was daardoor ook fout.
- Zelfde soort fout in `optimizeConnectionAI()`: de prompt noemde altijd de MX+ met STN-chip.
  `optAdapter()` leest nu de naam en de keuring. De naamloze terugval "OBDLink" is weg.
- Kort na het verbinden kwamen zes keer `CAN ERROR` (15 s), daarna geen meer. Met de MX+
  op dezelfde auto nul. Oorzaak onbekend.
  **Herzien, zelfde dag:** dat het bij het begin bleef klopt niet. Zie hieronder.

## 31-12-2026 — De Vgate valt stil, en de app noemde dat contact uit

- Zelfde CX-5, zelfde avond, stilstaand met lopende motor. Vgate: 27 op 1.496 CAN ERROR in de gewone stand, 44 op 1.471
  in de basisstand, vier keer stil. Daarna de MX+: 0 op 676 bewaarde vragen, nooit stil. Daarna dezelfde Vgate: 22 op 502,
  na 13 en 35 s weer stil. Het ligt dus aan deze adapter, niet aan de auto of aan wat PidLane extra vraagt. Of het dit
  exemplaar is of het model, is niet gemeten.
- **Herzien:** hieronder staat stilstaand 0 op 400 voor de Vgate. Dat was toeval; het rijden is niet de oorzaak.
- `PLContact` oordeelde alleen op de laatste snelheid. 0 km/u gaf "contact uit", ook bij 800 tpm en 14 V, en dan wachtte hij.
  De adapter leest de accuspanning zelf (ATRV), ook als de auto zwijgt: vanaf 13,2 V laadt de dynamo.
- Eén keer viel hij stil tijdens de sensorcheck en werden 53 van de 55 sensoren "niet aanwezig".
- Zwakke plek: een slimme dynamo kan bij een lopende motor onder 13,2 V zakken. Dan heet het nog steeds contact uit,
  zoals voorheen, met elke 2 s een vraag om het toerental.

## 31-12-2026 — CAN ERROR op de Vgate: gemeten, niet verklaard

- Rit in de browser, 9–42 km/u: 28 van 477 verzoeken CAN ERROR (6%), daarna alleen NO DATA tot opnieuw verbinden
  (103 s). Stilstaand 0 op 400. De MX+ is alleen stilstaand gemeten; die vergelijking zei dus niets over rijden.
- Geen verband met de pauze tussen vragen (onder 65 ms 6,3%, boven 350 ms 6,5%), het antwoordcijfer of de groepsgrootte.
- De eerste CAN ERROR kwam bij een bandenvraag (222A05, ander adres), drie seconden later bij gewone sensoren. Kan toeval zijn.
- De ATST-regelaar en de groep zien CAN ERROR als traagheid: 116 ms klom onterecht naar 1020 ms. Niet gerepareerd.
- Andere apps (python-OBD, AndrOBD, espcomponents) vragen één sensor per keer; geen bron met een bewezen oplossing.
- Daarom de basisstand (`PLBasis`, `pidlane-bt.js`): een vergelijking, geen reparatie. Blijven de fouten daarin,
  dan ligt het niet aan wat PidLane extra doet.

---

## 30-12-2026 — Röntgen: cilinders uitzetten is een schatting

- Geen standaard-OBD-waarde gevonden die zegt dat een cilinder uit staat, en het RDW kent de functie ook
  niet. Daarom een keuze in het profiel en het woord "waarschijnlijk" in beeld.
- Gepubliceerd: Ford 1.0 cilinder 1 (tot 4500 tpm), VW ACT cilinder 2 en 3 (1400–4000 tpm, 25–75 Nm),
  Mazda 2.5 cilinder 1 en 4. De grenzen voor belasting (38 %, los bij 46 %), snelheid en koelwater zijn
  gekozen, niet gemeten; een rit met een fabrikantcode zou ze kunnen toetsen.
- Het veld `cilinderuit` staat niet in `KP_VIN_TECHNIEK`: wat accounts met dezelfde auto delen, staat
  opgesomd in de akkoordtekst.

## 30-12-2026 — Röntgen: inlaat, brandstof en uitlaat

- De smalbandsonde (volt, hoog = rijk) en de breedband (lambda, hoog = arm) zijn twee eigen plekken:
  één plek met beide sensoren zou de kleur bij de helft van de auto's omdraaien.
- De tekening rekent in kPa, V en λ. Daarom dragen deze plekken `ruw:true`: een eigen eenheid van de
  gebruiker (`PLToon.omgerekend`) zou de druk in bar anders honderd keer te laag tonen.
- De uitlaat past liggend naast het blok, maar staand is de breedte de krappe maat; daar ligt hij eronder.

## 30-12-2026 — Röntgen: de motor zelf als weergave

- Gevraagd: een tweede blikvanger naast Hyperlane. Geen enkele gevonden OBD-app laat de motor zelf
  bewegen; dichtbij komen alleen motorgeluid en meters met een ander uiterlijk.
- Een motor op 3000 tpm draait 50 keer per seconde, sneller dan een scherm kan tonen. Daarom een vaste
  vertraging van 40, evenredig met het toerental, en die staat in beeld.
- Een auto geeft de krukasstand en de ontstekende cilinder niet door. De volgorde is de gangbare per
  motortype en de help zegt dat het een tekening is. Een foutcode per cilinder is wél een meting.
- Het RDW kent `aantal_cilinders`, maar het profiel sloeg het niet op. Het staat nu achter de motortekst,
  waar `vehicleCylinderCount()` al zocht. Daarmee herkent ook de poort tegen onmogelijke
  overslaan-codes (P0306 op een viercilinder) meer auto's.
- PR #828 hing 50 minuten op GitHub: een nieuwe Chrome geeft zonder videokaart geen WebGL, en de proef
  wachtte zonder eind op een volgend beeld. `startApp({ gl:true })` zet software-WebGL aan en elke
  wachtlus heeft een grens. Onder belasting bleek ook dat een herbouw van de meter de opbouw opnieuw
  afspeelde; de motor draait nu door.

---

## 30-12-2026 — Vermogen hoort bij een hybride of EV

- Uit het gebruik op een benzineauto: geen toegevoegde waarde. Zonder terugwinnen en aandrijfaccu
  blijft van de ring het gaspedaal over. Hij is daar uit het rondje, niet verwijderd.

---

## 30-12-2026 — Kaartvak: waarom niet in elke weergave

- Alleen Basis, Rust en Analoog. Hyperlane en Klassiek vullen staand het hele scherm; het
  Ritlandschap heeft de hoogte nodig voor de weg, en met een caravan is er geen plek meer.
- Aan of uit, kant en maat gelden voor alle drie samen: het Maps-venster blijft ook op dezelfde plek.

---

## 30-12-2026 — Ritlandschap: waarom de eerste versie niet deugde

- De eerste versie was een illustratie (zon, bergen, autootje) naast weergaven die instrumenten zijn:
  veel kleuren, geen schaal en bijna geen beweging. De metingen klopten, alleen de tekening niet;
  het ritmodel is dan ook ongewijzigd.
- Een blik recht langs de weg (echt perspectief) is geprobeerd en afgevallen: juist de hoogte
  verdwijnt dan. Nu schuin van boven, en de hoogte krimpt met de wortel van de afstand.
- De weg vóór de auto wordt niet getekend: die is niet gemeten.
- Op de weg is de schaal minstens 24 m van laag naar hoog, anders lijkt een vlakke weg een bergrit.
- Het advies met een caravan rekent hier niets uit; het komt uit `trekModel()`, dezelfde bron als
  het trekpaneel. Terugschakelen gaat vóór een coachtip.

---

## 30-12-2026 — Vijf weergaven van Visueel uit het rondje

- Alleen Basis en Hyperlane werden gebruikt; de rest herhaalde wat Slim en Overzicht al
  tonen. Verborgen via `RONDE`, niet verwijderd: hun tests en `voorInd()` hangen eraan.
- Het Ritlandschap was eerst alleen een verbruikslijn. De helling erbij maakt zichtbaar of
  het verbruik door de weg komt of door de rijder. Er staat bewust geen hoogte in meters:
  één graad scheef in de houder is al 17 m per kilometer.
- Onder 20 km/u vergelijkt hij niet met het gemiddelde: l/100 km loopt daar vanzelf op.
- Analoog wisselt van wit naar donker op de zonnestand en niet op een vast uur: het witte
  Emissiescherm verblindde (06-10), en in december is het om half vijf al donker.
- Een brandstofauto "laadt" niet; "Je rolt gratis" alleen als CA03 vrijwel nul is.

---

## 29-12-2026 — Live wisselde op een laptop niet

- Vegen luisterde alleen naar `touchstart`/`touchend`, en een muis geeft die niet. De knop
  "Volgende" was op 15-10 weggehaald, dus zonder aanraakscherm was er geen enkele weg.
- `sleepAan()` en `pijl()` in `pidlane-visueel.js` bedienen Visueel én Slim. De klik
  na het slepen hoeft niet ingeslikt: het vak is dan al opnieuw opgebouwd (nagemeten).

---

## 29-12-2026 — `7F0111` werd koelwater van −23 °C (#820)

- `parsePID()` sloeg zonder echo in het antwoord blind vier tekens over en rekende met de
  rest: `0x11 − 40 = −23`. De waarde viel binnen de harde grenzen en bleef dus staan. De
  batchroute eiste de echo al; alleen losse vragen hadden de fout, in app en browser.
- Geen echo is nu geen meting. Omdat een weigering wél op tijd komt, telt hij niet als
  gemiste vraag voor de wachttijd (ATST), anders kwam de ratel van #414 langs een zijdeur terug.
- Onbekend: waarom de CX-5 hier weigerde. Dat stuk log was al uit het geheugen gevallen.

---

## 29-12-2026 — Vgate: dienst 18F0 naast e7810a71

- Gebruikers van ABRP melden voor de Vgate iCar Pro dienst `18F0`, lezen op `2AF0` en
  schrijven op `2AF1`. Dat staat nu in `BLE_CHANNELS`; de browserroute haalt zijn lijst
  daar ook vandaan. Een browser verbergt elke dienst die niet vooraf is opgegeven.
- `getPrimaryServices()` zonder bekende dienst geeft `NotFoundError`, net als een
  weggeklikte lijst. De app zei daardoor "Geen adapter gekozen" terwijl er wel gekozen was.
- Alleen nagebouwd. Welk kanaal een echte Vgate gebruikt, staat na het verbinden in
  📡 Log als `Web BT kanaal`.

---

## 29-12-2026 — In de browser liep verbinden dood op de COM-lijst

- `connectSerial()` zette Web Serial en Web Bluetooth achter elkaar, maar een
  weggeklikte COM-lijst stopte de keten met opzet (anders kwam er een lege tweede
  kiezer). Op Windows was een BLE-adapter daardoor onbereikbaar. Eén weg per poging
  lost beide op: `PLBrowser.keuze()` kiest, en na wegklikken staan er twee knoppen.
- Wie al een COM-poort koos (`serial.getPorts()`) krijgt de vraag niet.
- Android-app en COM-poort zijn oud tegen nieuw naast elkaar gelegd: de eerste 110
  commando's naar een nagebouwde Golf zijn gelijk, net als de 57 sensoren.
- Scherm aan houden deed `PLWake` al in de browser; daar is niets voor bijgekomen.
- Niet op een echte iPhone, Windows-pc of adapter gezien. Of Bluefy het deelvenster
  en de schermvergrendeling toelaat, is onbekend; lukt delen niet, dan volgt de download.

---

## 29-12-2026 — Een sensorronde overleefde zijn eigen verbinding (#815)

- `startDiscovery()` keek na geen enkele `await` of de verbinding er nog was. Een ronde
  die op het kenteken wachtte, maakte zichzelf later af: "verbonden" op een dode
  verbinding, en `_plHervat` van de nieuwe poging gewist, die daardoor op de
  kentekenstap bleef staan. `_sendBTOnce()` had die controle wel, per commando.
- `plRondeVoorbij()` onthoudt poging, `_btGen` en demostand. De stille
  SPP-herverbinding verhoogt `_btGen` niet, dus die ronde loopt bewust door.
- Dezelfde controle zit in de lussen van `pidlane-rijsituatie.js`: lege antwoorden na
  een wegval telden als "sensor niet aanwezig" en konden zo het profiel in.
- Gevonden en getoetst met een nagebouwde adapter, niet in een auto.

---

## 29-12-2026 — Web Bluetooth: opnieuw verbinden gaf elk antwoord dubbel

- **Verbreken zette alleen `_webBtWrite` op null.** De GATT-verbinding bleef open, en
  een browser geeft dan bij opnieuw verbinden dezelfde kenmerkobjecten terug, met de
  oude luisteraar er nog aan. In de simulatie: `ATDPN` gaf `A6A6`, CAN werd niet
  herkend en er kwamen 9 sensoren bij die de auto niet heeft.
- **De proef van eerder die dag zag het niet**: die controleerde alleen of er na het
  herverbinden genoeg sensoren waren, en met dubbele antwoorden zijn dat er juist méér.
- Gevonden in WebKitGTK met een nagebouwde adapter; niet op een iPhone of laptop gezien.

---

## 29-12-2026 — De BLE-route heeft nooit kunnen werken

- **`connectBLE()` was geschreven op `BleClient`**, het hulpobject uit het npm-pakket
  (losse argumenten, terugroepfuncties). De app laadt dat pakket niet: in
  `Capacitor.Plugins` staat de kale plugin, die één optie-object leest. De scan gooide
  zijn terugroep weg en vond dus altijd nul adapters, na twee keer 12 s. Nagelezen in
  `JSExport.swift` en `JSExport.java` van Capacitor 8.5.3; op een echt toestel met een
  BLE-adapter is het niet gezien.
- **Waarom niemand het zag.** De proeven vervangen `_sendBTOnce()` en beginnen dus na
  het verbinden, en elke rit liep over een Classic-adapter. `bproef-ble.js` zit eronder.
- **Het Vgate-kanaal** gebruikte het dienstnummer `e7810a71…` ook als kenmerk. Het
  kenmerk is `bef8d6c9…`, voor lezen en schrijven. Bron: ediabaslib (vLinker) en een
  melding op Stack Overflow over de iCar Pro; niet van Vgate zelf en niet op een adapter
  gemeten. Die melding noemt ook een dienst `18f0`, die daar niet antwoordde; die staat
  er met opzet niet in.
- De simulatie draaide ook in WebKitGTK 2.52 (de motor van Safari) met de echte
  `native-bridge.js` van iOS; daar gaf hij hetzelfde beeld. Een iPhone is dat niet.

---

## 28-12-2026 — Wat er over Home en de meter heen lag (#811, #812, Kaartvak)

- **`PLRun.staat()` gaf `stil` niet door.** `_monitor()` kende hem, `staat()` liet
  hem weg, en drie lezers (rit-pil, meldingenvak, paneel onder de meter) vroegen
  erom. Let op dat vanzelf en stil meeloopt kreeg daardoor toch een pil.
- **Een gekrompen meter groeide niet terug.** `volPas()` meet het laagste punt van
  `.vis-bak`, maar die vult staand altijd de hele hoogte (`flex:1`). Er is dus nooit
  ruimte "over" en `--vis-pas` bleef op 0,62 staan. Met het Kaartvak wordt de maat nu
  uitgerekend; zonder Kaartvak bestaat de val nog.
- **Het Maps-venster is niet te lezen of te plaatsen** vanuit de app. De maat van het
  kader komt uit één schermafdruk (923 × 1999); of hij op een ander toestel past is
  niet gemeten, vandaar dat kant en maat instelbaar zijn.

---

## 28-12-2026 — "Overzich" en "Visuee": afgekapte knoppen

De nieuwe weergaverij zette icoon en woord naast elkaar. Bij drie weergaven paste dat, met de garagemodus erbij (vier) en grote letters niet. Mijn beelden waren met drie weergaven en normale letters gemaakt, en een afgekapt woord geeft geen fout. `bproef-knoptekst.js` meet nu op 360 px met tekstgrootte L in de garagemodus of elk woord in zijn knop past, op zeventien schermen.

## 27-12-2026 — Overzicht en Slim in de nieuwe stijl

`body.g-live` bestaat zolang er een `.g-lv-kop` in `#gGrid` staat (`plLiveBeeld()`), dus elk bouwpad zet hem goed of haalt hem weg. De oude onderdelen eronder krijgen hun kleuren via één brug op `.g-live .gg`.

**Een klevende balk werkte staand niet.** Staand schuift de hele pagina, liggend alleen `.tb`; `position:sticky` binnen `.tb` doet staand dus niets. De smalle balk is `fixed` en krijgt zijn hoogte uit de topbalk.

**De ring moet passen, niet de dia.** Slim belooft één scherm zonder schuiven. `pasIn()` maakt daarom eerst de ring klein en daarna pas de getallen, en houdt dat vast per schermmaat, anders springt de ring bij elke dia.

**Niet aangepakt:** de grafiekkaarten tonen nog 1.53 met een punt.

## 27-12-2026 — Releasecheck voor de volgende Store-versie

**Repo.** Alle controles op `main` groen, ook de volle tegenproef. `npm audit` vond wat geen eigen test ziet: `@capacitor/android` 8.5.0 heeft een ernstig lek, opgelost in 8.5.1 (#805). Het zit in de Android-schil, dus alleen een nieuwe Store-build helpt.

**Play.** targetSdk 36, permissies en ondertekening kloppen in de laatste bundel. Van de Play-deadlines van 27-01 en 15-02-2027 raakt op papier alleen de geheugengrens de app; die is alleen in de Console af te lezen. De pagina in de Store heeft nog de tekst van 3.4 (#766).

**Een belofte zonder knop.** Privacy zei "Metingen wis je met Alles wissen hieronder", en die knop stond er niet. Al gemeld bij #796 en blijven liggen. `test-account-verwijderen.js` toetste alleen dat de woorden er stonden. De knop roept nu `PLSchoon.start()` aan; `bproef-livetaal.js` tikt erop.

**Punt en komma.** Overzicht en Slim toonden 14.09, Visueel 14,1. Het scherm gebruikt nu `fvNL()`. `fv()` houdt de punt, want die gaat ook de AI-prompt, het logboek en de PDF in.

## 27-12-2026 — Liggend viel de rechterkant onder de Android-knoppen

`--pl-sat` en `--pl-sab` regelden de rand boven en onder; voor opzij bestond niets. Liggend zet Android zijn drie knoppen rechts, en dan lag de autonaam eronder. Geen proef zag het: in een gewone browser is die marge 0. Nu bestaan `--pl-sal` en `--pl-sar`, en `--pl-szij` (de breedste van de twee) voor wat gecentreerd moet blijven. `bproef-zijkant.js` zet beide kanten 48 px dicht en meet elke knop en elke regel tekst. Een nieuw schermvullend venster hoort in de lijst van die proef.

## 26-12-2026 — Let op (de rit-monitor) kijkt weer vanzelf mee: een besluit herzien

Van 26-07 tot vandaag begon de rit-monitor elke sessie uit. De reden was goed: hij trok in de eerste seconden na het verbinden, en vlak na een wissel van de sensorset, conclusies (`STAT_RPM`, `RPM_CONST`) uit een bus die nog inregelde. Het gevolg was dat hij voor bijna iedereen uit bleef: wie niet weet wat een rit-monitor is, zet hem niet aan.

Wat er veranderd is:

- Hij begint vanzelf, maar pas na `cfg.rustMs` (60 s) aaneengesloten verbinding. Daarmee blijft de oude reden gedekt.
- Zolang hij niets ziet, staat er niets in beeld en komt er geen rapport (`PLMon.stil()`). Wat bij de start al in de ECU stond, telt niet als melding.
- Uitzetten blijft bewaard (`pl_letop`), aanzetten niet. Een voorkeur in het account wint van beide.
- Niet tijdens een caravanrit, in de demo, op het toestel van een expert of als beheer hem uitzet. Na een caravanrit begint hij weer.

Of er in een gewone rit loze meldingen overblijven, kan alleen een echte bus zeggen: ritvraag `800-letop` (#800). Komen die er, dan is `rustMs` niet het eerste om aan te draaien maar de controle die ze gaf.

## 26-12-2026 — de browserproeven maten met de letters van de machine

Van de laatste zestig PR-runs waren er twaalf rood, alle twaalf (ook) op de browserproeven. Een deel
was echt, een deel kwam doordat Google Fonts in het harnas dicht staat: elke machine viel terug op
zijn eigen systeemletter, lokaal smal en op de runner breed. Geen van beide was wat de telefoon toont.
De letters staan nu in `letters/` (OFL) en `bproef-letters.js` bewaakt dat ze echt laden. Symbolen en
emoji komen nog wel van de machine.

Met de echte letters kwamen drie proeven rood die groen stonden. Twee waren echt: de titel van de
mengsel-dia liep in twee regels (20 px achter de menubalk) en de schakellampjes van Hyperlane stonden
1 px te dicht op de lampjesbalk. De derde was de proef: `getBBox()` geeft het regelvak en niet de
cijfers, dus "km/h raakt het getal" was een botsing die niemand ziet. Die meet nu de inkt.

De tegenproef draait na een groene ronde op dezelfde PR alleen nog wat daarna veranderde. De prijs:
een wijziging in A die een test op B tandeloos maakt, valt dan pas op bij de volle run op `main`. Dat
raakt de scherpte van een test, niet de app; `plcheck` en de browserproeven blijven altijd volledig.

## 24-12-2026 — drie namen die nergens bestonden

Een statische controle (`no-undef`, eenmalig buiten de repo, met de globals van alle modules bij
elkaar) gaf op alle modules en `worker.js` drie echte treffers: `_vraagOpen` in `pidlane-opstart.js`,
`btn` in `runDeepDiag()`, en `rdwData`/`selectedDemoVehicle` in `vehLabel()` van `pidlane-remote.js`.
`node --check` ziet zoiets niet, en de laatste zat achter `typeof` en een stille catch: daardoor stond
er bij de meekijker altijd "voertuig onbekend" zonder één foutmelding. Merk en model gingen al mee in
het voertuigprofiel (`vstate`); er wordt dus niets nieuws gedeeld. `no-unreachable`,
`no-unsafe-optional-chaining` en verwante regels gaven niets.

## 24-12-2026 — de rondgang liep onder de navigatie door, en de proef heette wisselvallig

`bproef-rondgang.js` stond in CI soms rood ("mengsel:810>737"). Dat was geen wisselvalligheid:
bij een arm mengsel komt de samenhangmelding (124–195 px) boven de rondgang en duwt de dia omlaag,
en de dichtste stand liet de mengselbalken ongemoeid. De demo liet het de ene keer zien en de andere
niet. Eerst paste alleen `duidBij()` de dia opnieuw; dat was te smal. Nu past een ResizeObserver hem
bij elke andere hoogte, en meldt `renderCorrelationBanner()` zich als de balk verandert.
## 24-12-2026 — een code raakte op tijdens een analyse; meekijken zonder sleutel

**Code.** `handleCreditsRedeem` stempelde de code af en vroeg daarna pas het saldoslot. Dat slot
wacht niet, het zegt "bezet", en een analyse houdt het tot een minuut vast. Wie in die minuut
inwisselde was zijn code kwijt; `test-codeverzilver.js` §7 eiste alleen "niet ok" en stond groen.
Het stempel zit nu binnen het slot. Oude gevallen staan in het kasboek: soort `code-ingewisseld`,
0 credits, "bijboeken MISLUKT".

**Sessie.** `/session/connect` viel zonder geldige sleutel terug op "is ingelogd → owner". De app
gebruikte dat pad nooit; wie het sessie-id kende wel. Weg, `test-sessietoegang.js`.

## 24-12-2026 — tarief gehalveerd, proeftegoed achter de bevestigingsmail

Een analyse kostte ±€0,06 inkoop en ±21 tokens (€1,05) verkoop; het tarief is gehalveerd.
Het proeftegoed ging van 20 naar 60, en dan loont een verzonnen adres. Daarom keert niet meer
de onboarding uit maar de link uit de mail. Die is een handtekening over record, vervaldatum en
adres, dus zonder kolom; `StartTegoedGegeven` blijft de grendel (#113).

**Bewust niet gebouwd:** de server een analyse laten afmaken en bewaren als het bereik wegvalt.
De schade is hoogstens één analyse, en ervoor zou meer van de klant op de server blijven staan.

## 24-12-2026 — saldoslot zonder eigenaar, sessies die een nieuw wachtwoord overleefden

**Slot.** `_unlock()` wiste het slot zonder te kijken van wie het was. Duurde een AI-call
langer dan 120 s, dan gaf hij bij het afronden het slot van zijn opvolger vrij en kon een derde
ernaast naar binnen. Het slot draagt nu een eigenaar (`X-Slot`), en het saldo wordt vlak vóór het
afboeken opnieuw gelezen. Niet opgelost: valt de telefoon tijdens een analyse weg, dan is het
antwoord kwijt en kan het slot tot 120 s dicht blijven.

**Sessies.** Het token wist niets van het wachtwoord. Het draagt nu een merk van de PassHash (`w`),
zonder nieuwe kolom. Twee valkuilen: `gebruikersLijst()` geeft bij een storing een lege lijst, dus
die is hier niet bruikbaar (dan vliegt al het personeel eruit); en een cache van 30 s mag nooit
weigeren zonder vers te lezen, anders geldt het níéuwe token niet.

**Demo.** "gezond ✅" stond bij elke auto terwijl de demo-ECU altijd P0171 en P0420 gaf. Home telde
bevestigd plus permanent, dus één code dubbel, ook bij een echte auto.

## 23-12-2026 — banden en ABS tóch via de goedkope kloon (#786)

Logboek 11:36, dezelfde OBDII-kloon: 4× 8 van 8 banden (van 728), ABS van 768 en
`22402B` van 72E. Zijn ATSH en ATCRA doen niets, maar `ATCF`/`ATCM` wel. Hij zendt
alles op 7DF, de modules van deze Mazda luisteren daar ook naar, en het filter
laat het juiste antwoord door. De eerdere NO DATA was dus het ontvangstfilter van
de kloon, niet de vraag. Terug naar "alles door" lukt alleen met `ATCF700`+`ATCM700`.

**Rechtzetting.** Op 22-12 stond hier en in de app dat zo'n adapter geen banden kan.
Dat was een conclusie uit de adressering alleen. Nu: zonder adres maar mét filter
heet "via een omweg", en banden zijn pas "nee" als er drie keer niets kwam.
Of andere merken op 7DF antwoorden is niet gemeten.

`22402B` gaf één keer antwoord en daarna niets (11:22–11:29). Het verschil: het
bewijs ging met filter en zonder antwoordcijfer, de vragen erna zonder filter en
met cijfer. Welke van de twee het was staat niet in het logboek; valt het antwoord
weg, dan vraagt de app nu weer zoals bij het bewijs.

## 22-12-2026 — de keuring in de auto: ATSH is op deze kloon nep (#786)

Logboek 20:45, OBDII-kloon (ELM327 v1.5): op `ATSH7E7`, waar niemand woont, kwam
op `0100` steeds hetzelfde antwoord van de motor. `ATCRA7EF` hield ook niets tegen.
Allebei OK gezegd, allebei niets gedaan. Alles gaat dus naar iedereen, en dat past
op de andere verschijnselen: overal dezelfde P1260, ABS (760) en banden (720)
NO DATA, terwijl motorwaarden en `22402B` wel kwamen. Of `22402B` van 72E of van
de motor komt is niet gemeten; de rondvraag laat dat nu zien.

Fout van versie 1: "kan niet adresseren" blokkeerde álle eigen PIDs, ook die het
op dezelfde kloon deden (17:58: 19× 221310 en 220307). Nu vraagt de app ze zonder
adres, met de kop aan, en telt een antwoord alleen als het van het juiste apparaat
komt. Ook nieuw: twee andere schrijfwijzen van ATSH, en ATCF na een nep-ATCRA.

## 22-12-2026 — de adapterkeuring: bewijzen in plaats van geloven (#786)

Een kloon zegt OK op wat hij niet uitvoert, dus de keuring vraagt om gedrag met
een tegenproef: een leeg adres moet stil zijn, een filter op niemand ook. Het
nut zit in de tegenproef: een adapter die ATSH negeert, geeft op elk adres het
antwoord van de motor, en dat is precies overal dezelfde P1260. Of deze kloon dat
doet is nog niet gemeten; de keuring van de volgende verbinding zegt het.

**Rechtzetting.** Hieronder staat als vermoeden dat een vast filter op 7E8–7EF het
antwoord van de banden (728) tegenhoudt. Dat past niet bij wat er al lag:
`22402B` op 726 gaf op dezelfde kloon antwoord, en dat komt van 72E, ook buiten
dat bereik. Aannemelijker is de verschoven volgorde na de time-out (#783), en
sindsdien zijn de banden met de kloon niet zichtbaar gemeten.

Fout onderweg: "minstens twee frames" als bewijs voor lange antwoorden. Twee
stuurapparaten met elk alleen een eerste frame tellen ook tot twee; nu telt het
volgnummer.

## 22-12-2026 — het logboek gooide weg waar de rit om ging, en wat er online over klonen staat (#786)

De proefrit met de kloon moest zeggen of de banden en *Alle stuurapparaten* nu
werken. De stuurapparaten zijn om 17:56 uitgelezen (telemetrie); het logboek had
uit 17:54–17:57 geen enkele BT-regel, dus ook of de banden gevraagd zijn is niet
te zien, want de cap bewaarde de eerste 300 en de laatste 800 regels en
bij pollen is dat ruim een minuut. Het gewone meten was goed: 386 van 386
antwoorden bij de eigen vraag, geen NO DATA in wat bewaard bleef.

Nagezocht op internet:

- **ELM327-datablad (Elm Electronics):** `AT CRA hhh` zet masker én filter voor
  één adres, een kaal `AT CRA` zet ze terug op de standaard. Het kan ook los,
  met `AT CF hhh` en `AT CM hhh`. `AT AR` staat er beschreven als instelling
  voor het ontvangstadres, niet als wisser van het CAN-filter: de terugval op
  `ATAR` hieronder is dus een gok, geen gedocumenteerde weg.
- **FORScan-forum, "Known problems with china clones" (2015):** klonen met v2.1
  of v1.5 kennen de helft van de commando's niet en zeggen dan `?` (`ATPPS`,
  `ATR1`, soms ook `ATST`, `ATS0`, `ATAT1`, `ATCF`, `ATCM`). Een soort leest
  hoogstens twee bytes van een verzoek; een andere loopt vast op lange antwoorden.

**De twee-byte-soort is dit niet:** `221310` (drie bytes) kreeg op 7E0 het juiste
antwoord, en `ATS0`, `ATAT1` en `ATST` gaven vijf tekens: de lengte van `OK`. Over een vast filter op
7E8–7EF, dat 728 zou tegenhouden, is geen bron gevonden; dat blijft een vermoeden.

Nog te proberen als `ATCRA728` geweigerd wordt: `ATCF728` met `ATCM7FF`. Pas
bouwen als het logboek dat laat zien; een geweigerd commando staat er nu bij.

## 22-12-2026 — zelfde kloon: geen banden, en overal P1260 (#786)

De OBDLink gaf op dezelfde CX-5 wel bandendruk (720), de kloon niet. *Alle
stuurapparaten* gaf op de kloon bij minstens zeven adressen exact P1260-00
(status alleen "sinds het wissen"), ook bij twee airbag- en twee ABS-adressen.

**De oorzaak in de adapter is niet bewezen.** Er is geen logboek van die
uitlezing. Vermoeden: de kloon stuurt `1902FF` niet naar het gezette adres, of
negeert het filter. Volledig negeren doet hij ATSH niet: `22402B` op 726 gaf
wel het juiste antwoord. Daarom zegt de app nu alleen wat hij kan aantonen: hij vraagt
de afzender op en zet het ruwe antwoord in het logboek ("met afzender").

Gelijke codes alleen bewijzen niets: bij lage spanning zetten veel apparaten
dezelfde U-code. Daarom de afzender, en niet een verbod op dubbele codes.

## 22-12-2026 — waarom een goedkope kloon ("OBDII") zo slecht werkte

Logboek van een CX-5, zelfde auto als met de OBDLink. De losse antwoordtijd was
goed (solo en twee PIDs met cijfer rond 50 ms). Twee dingen in de app maakten hem slecht:

1. **Het antwoordcijfer achter drie PIDs.** `010C0D042` gaf 34 van de 34 keer
   NO DATA; zonder cijfer, en met cijfer achter één of twee PIDs, niet (3 van de
   365, solo tijdens een storing). De app zag dat als een zwak
   antwoord: groep 3 → 2 → 1, ATST naar 0xFF, na 25 goede rondes weer naar 3,
   en opnieuw. Met ATST 0xFF kostte elke NO DATA ruim een seconde.
2. **Vraag en antwoord schoven op.** Een banden-PID op 720 had met die ATST
   ruim 3 s nodig, de app wachtte 2,5 s. Wat daarna verstuurd werd slikte de
   adapter in of beantwoordde hij een vraag te laat. Gevolg: valse "de auto
   antwoordt niet meer", wielsnelheden en accustroom onterecht opgeruimd.

De toets op 28-09 zei "NO DATA met cijfer: het cijfer blijft", en dat klopt nog:
NO DATA alleen bewijst niets. Het bewijs is dezelfde vraag zonder cijfer.
Of het ATST-plafond daarmee laag blijft moet een volgende rit laten zien. De
oude polltak (`pl_spp_poll`) en BLE hebben de tweede bescherming niet.

## 22-12-2026 — bproef-rust werd rood zonder dat er code veranderde

`main` stond op 08-12 groen; op 22-12 was dezelfde proef rood. De batterijmeting
(#691) heeft einddatum 13-12 en meldt daarna bij zijn eerste tik zijn timer af.
De proef verwachtte hem nog. Met alleen die datum verzet was hij weer groen.
Eronder zat een echte fout: `PLRust.zicht()` liep over de lijst zelf. Meldde
een taak zich in die ronde af, dan werd de volgende timer overgeslagen.

## 06-12-2026 — beheer.html via de Worker in plaats van `npm run admin`

`npm run admin` faalde in de praktijk op de map: wie niet ín de repo stond,
kreeg `Missing script: "admin"`, en op de telefoon was er geen repo. De pagina
terugzetten in `public/` draait de verhuizing van 25-08 terug (de endpoints in
de etalage). Daarom serveert de Worker hem op `/beheer`, maar pas na de token:
zonder token komt er alleen een tokenveld over de lijn. De cookie is een
HMAC over de vervaltijd met `SESSION_SECRET` — geen opslag nodig, en een
gewijzigd geheim maakt elke cookie meteen ongeldig. De token zelf gaat via
`sessionStorage` naar de pagina, omdat alle `/admin/*`-routes hem nog als
`X-Admin-Token` verwachten; die routes ombouwen naar de cookie was een
grotere wijziging dan nodig.


## 06-12-2026 — De 11 bekend-rode blok 5-proeven waren geen appfouten (#778)

Geen van de elf was een fout in de app. Zeven toetsten gedrag dat sindsdien
bewust veranderd was: één losse koelwatermeting 90 → 112 → 90 in een seconde
is sinds #729 een verminkt antwoord (drie proeven); 12,4 V bij draaiende motor
is sinds #532 "niet te beoordelen" en geen oranje; de laadduiding zegt
"slimme laadregeling"; de rondgang heeft acht weergaven; en sinds 08-11 hangen
álle timers aan PLRust, niet drie. Vier misten een LET OP voor een
ontbrekende voorwaarde: geen beheerder, niet ingelogd (onderbalk, live-log
#360) en geen open testrunpaneel (kaartknoppen). Twee dingen kwamen pas bij
het repareren boven: `vanBron()` filtert op `pidGate('meetbaar')`, dus zonder
auto vond de #443-proef niets; en de #256-sessieproef stond alleen groen
omdat de live-logproef eerder als bijwerking `_liveRit` zette.

## 06-12-2026 — Meetopdrachten, meetcoach, meetkamer en campagne vervangen door het ritverslag

**Wat er misging.** Om één vraag uit een rit te halen moesten vier dingen op
elkaar passen: een actieve meetopdracht in D1, de keurder in de app, de
voorwaarden van die opdracht (toestand, duur, stap) en de bediening onderweg
(meetcoach, meetkamer of begeleide rit). Elk van die vier kon stil "nog niet"
zeggen. De gebruiker reed dezelfde proef tien keer met een lopende timer en
resultaten op nul; de app zelf werkte, alleen het model om issues op te lossen
niet. Op 06-12 stonden opdrachten 37 en 45 op `Actief=0` zonder één uitkomst,
en de laatste uitkomst (opdracht 40) was van 28-11.

**De vorm van de fout.** Het oordeel zat vóór de rit: een opdracht moest
gekozen, gekeurd en vervuld zijn, anders werd er niets bewaard. Een rit die
de vraag wél had kunnen beantwoorden, maar bij een andere actieve opdracht,
leverde niets op. En alles wat de rit verder liet zien ging verloren.

**Wat ervoor in de plaats kwam.** Opnemen zonder te vragen, oordelen achteraf:
de app stuurt van elke beheerdersrit het hele verslag (gebeurtenissen,
logregels, PID-reeksen, app-maten); de Worker legt elke vraag uit `RITVRAGEN`
eronder bij elke upload. Een rit beantwoordt dus álle vragen waarvoor hij iets
heeft, en een vraag erbij kan oude ritten (30 dagen ruw in R2) niet herlezen,
maar de volgende wel. De bediening is teruggebracht tot één verzoek per rit,
bij stilstand, voor vragen die iets nodig hebben wat niet vanzelf gebeurt.

**Besluiten van de gebruiker (06-12-2026).** R2 voor het ruwe verslag met een
indexrij in D1; het oude systeem nu weg en niet naast het nieuwe; de Worker
oordeelt bij de upload (geen dagtaak); alleen beheerdersritten, ruw na 30
dagen weg; blok 5 uit de app maar in CI (de regel "elke oplevering een
`PROEVEN_B5`-entry" vervalt); de testrun blijft als diagnose, de begeleide rit
gaat.

**Wat bleef staan.** De tabellen `meetopdrachten` en `opdracht_uitkomsten` in
D1, met hun data; niets leest of schrijft ze nog. De Airtable-tabel voor
opdrachten is niet aangeraakt.

---

## 26-11-2026 — Diensten meldde een AI-verstoring die bij claude.ai lag

Het venster Diensten gaf "Anthropic meldt een verstoring" terwijl de API in
orde was. Oorzaak: Anthropic hernoemde de component op status.claude.com van
"Claude API" naar "Claude API (api.anthropic.com)". `dienstAi()` zocht de
exacte naam, vond niets en viel terug op de algemene indicator — en die stond
op `minor` door een storing bij claude.ai (de Microsoft 365-add-in). Precies
het geval dat de componentkeuze van 25-11 moest uitsluiten, langs een andere
deur.

Twee wijzigingen: de naam matcht op het begin (`/^Claude API\b/`), en een
leesbare componentenlijst zónder API-component is nu "onbekend" (geen
banner) in plaats van de algemene indicator. Hernoemen ze hem nog eens, dan
zie je een grijze "onbekend" in plaats van een vals alarm. De indicator telt
alleen nog als er helemaal geen componentenlijst is.

## 25-11-2026 — Wat kost dit? Waarom de bedragen zo tot stand komen

**De vraag.** Na "wat is er mis" vraagt de klant "wat kost het en mag ik nog
rijden". De app had daar al een antwoord op, per codefamilie (`DTC_PLAN`,
14-10-2026), maar zonder herkomst. Een kostenkaart erbij met eigen bedragen
zou een tweede lijst zijn geweest — dezelfde vorm die §11 en
`PIDLANE-WERK.md` de kop kostte. Daarom is `PLKosten` de enige bron geworden
en wijst `DTC_PLAN` naar een onderdeel. Alleen families zonder aanwijsbaar
onderdeel (P013/P014 laten de code beslissen, P021, P050, C1) houden een
eigen bedrag.

**Wat er onderzocht is en waarom het niet werd.**
- *Een betaalde API.* CarMD geeft per code een bedrag, maar Amerikaans en in
  dollars. JD Power (Autovista/Eurotax) dekt Europa, alleen met contract en
  zonder bevestigde codezoekfunctie. Voor Autobutler en Vroomly is geen
  openbare API gevonden.
- *Alleen OBDex.* De data is CC0 en heeft per code een bedrag in euro's,
  maar de verhouding hoog/laag is bij de helft van de codes 15× of meer
  (€80–€1.800) en er staat niet bij hoe het bedrag tot stand kwam. Gebruikt
  voor de koppeling code → onderdeel en als controle op de werkuren; niet
  voor het bedrag.
- *OBDex blind volgen.* OBDex zet bij P0171 (systeem te arm) de lambdasonde
  vooraan. Dat is de sensor die het meldt, niet de oorzaak; de familie zegt
  vacuümlek. Daarom wint het familie-onderdeel van OBDex.

**Waar de bedragen op rusten.** Nederlandse totaalprijzen waar ze er waren
(ANWB, Werkspot, idgarages), anders onderdeelprijzen (Autodoc) plus de
werkuren van OBDex. Bij elke regel staat welke; AdBlue, NOx-sensor en het
stuurapparaat zijn schattingen en zeggen dat. Het uurtarief: €85 excl. btw
voor een universele garage (RAI Aftermarket, augustus 2026). Voor de dealer
zegt dezelfde bron alleen "ruim boven €100"; €110 is een aanname en de
kostenkaart zegt dat erbij.

**Wat bewust niet gebouwd is.** Een offerte-aanvraag via de Worker (vraagt
een mailkoppeling en nieuwe privacytekst) en synchronisatie van het
uurtarief met het account (dan moet `VOORKEUR_SPEC` en `KP_VOORKEUR` in
`worker.js` mee). Het tarief staat per toestel.

## 24-11-2026 — Releasecheck 3.6.0: wat er gemeten is en wat er bleef liggen

**Weergaves.** Alle hoofdschermen zijn in de demo op 412×892 vastgelegd. Ondermaats waren Hyperlane, Temperatuur en Verbruik in de gewone weergave, staand. Hyperlane had `aspect-ratio:2/1` voor het vak, en dat gaf staand een strook van 186 px hoog met ringen van 140 px. Temperatuur had buizen met een vaste hoogte van 170 px, en Verbruik stond op een kaart zonder minimumhoogte; bij allebei bleef de onderste helft leeg. Volledig scherm had dit al opgelost (16-11, staande opbouw). De gewone weergave nam dat niet over omdat elke regel onder `body.pl-vis-vol` stond. Bewaakt door `bproef-vulling.js`.

**Rechten.** Alle routes van de worker zijn nagelopen: elke `/admin/*`-route gaat door `adminOnly` of controleert `s.r === "admin"`, meetopdrachten en uitkomsten vragen de beheerdersrol, en `/api/config` geeft alleen feature-vlaggen terug (geen sleutels). In de echte app ziet een klant geen adminblok; modulecommando's weigeren zelf zonder `isAdmin()`. Er is niets veranderd.

**Bewust gelaten.** Er staan 5,5 MB aan JavaScript in de boot. Kleiner maken vraagt een buildstap, en die is hier uitgesloten. #690 haalde de testrun er al uit. Video's en Play-beelden in `marketing/` zijn samen 28 MB; die horen bij de repo. Het standmenu op volledig scherm staand staat nog over de ringen (#767).

## 23-11-2026 — AI-rapport knipte zinnen op kopwoorden

Gemeld met een screenshot van een koop/verkooprapport (Mazda): onder Advies
eindigde "technische meting toont gezonde motor, geen", en onder een kop
**Foutcodes** ging het verder met "en geen recall". `_aiReportHtml()` zocht
elke sectiekop met `indexOf` op de héle tekst, hoofdletterongevoelig, en sneed
daar. Elk kopwoord in een zin ("foutcodes", "advies", "urgentie") kon zo een
sectie beginnen; de eerste keer telde, tekst vóór de eerste kop viel weg. Het
brandstofrapport had een kopie van dezelfde lus. Nu één `_aiSecties()` die
alleen koppen aan het begin van een regel leest.

In dezelfde PDF stond een losse `</rapport>` in bijlage B en "geen JSON-object
in het rapportblok": een herzien rapport (`aiReplyRevise`). De ruwe AI-tekst is
niet bewaard, dus waaróm het blok leeg was is niet vastgesteld. `zonderBlok()`
haalt nu elke tag weg en `leesAI()` neemt het laatste blok mét JSON.

Nog open, niet gerepareerd: in het scherm stond "Bij 152 km" waar bijlage B
"152.000 km" heeft. Dat zijn twee verschillende AI-teksten (origineel en
herziening); of de AI zelf "152 km" schreef is zonder de ruwe tekst niet te
zeggen.




## 23-11-2026 — Waarom elke testrit "vuile MAF" meldde

Uit het gebruik: een CX-5 2.0 kreeg elke testrit de bevinding *Mogelijk vuile
MAF*, ook nadat de meter gereinigd was. Na het reinigen gaf hij stationair 2,87 g/s
met trims van +0,78 en +1,56 %. Het mengsel klopte dus: een meter die te
weinig meet duwt de trim omhoog.

De regel las `pidVals['0110']`, `['010C']` en `['0104']`. Dat zijn de laatste
waarden, en die komen niet van hetzelfde moment. Bij wegrijden springen
toerental en belasting meteen naar 2000 tpm en 60 %, terwijl de luchtmassa
nog op de 1–2 g/s van stationair staat tot hij weer aan de beurt is. Eén
pollronde is genoeg voor de banner. Het is dezelfde vorm als #337, maar die fix
zat alleen in `PLBerekend` en niet in de bevindingen.

**Een tweede bron, in het onderzoek.** De stap *stationair* in
`pidlane-onderzoek.js` noemde alles onder 0,9 g/s per liter "laag". Die grens
is na #232 blijven staan, terwijl de onderdeelcheck naar 0,2–2,5 ging. Op de
CX-5 (0,4–0,85 g/s/l gemeten) kreeg de MAF dus bij elk onderzoek +1,5. Nu
geldt dezelfde band op beide plekken.

Niet gemeten: hoe oud de luchtmassa op die momenten was. De verklaring past bij
"elke rit" en bij gezonde trims. Blijft de bevinding na deze fix komen, dan is
de luchtmassa echt laag onder belasting, en dan klopt deze verklaring niet.

## 22-11-2026 — Waarom de meetproeven na 16-11 niets opleverden, en de methode die ervoor in de plaats kwam

**Gemeten in D1.** Tussen 16 en 22-11 waren er negen ritsessies met de beheerdersrol. Alleen opdracht 38 en 40 gaven een uitkomst. 41 (#509), 44 (#669) en 45 (#667) stonden er nooit in, ook niet als "nog niet": `verzendAlle()` stuurt alleen wat af is, en waarom iets niet af kwam stond alleen in het logboek op de telefoon. Op 21-11 ging het contact twee keer uit. De eerste keer duurde dat 148 s, terwijl 41 om 20–90 s vraagt; de balk die "tel tot 30" zei stond in Live, en daar kijkt niemand tijdens het rijden. Bij beide keren stapte ATST bovendien nog één stap aan de rand van contact uit (`0x0C → 0x19`, `missers=3`). Dat hoort bij #509.

**De methode die ervoor in de plaats kwam:**
1. *Rijden.* Er is geen vraag meer vooraf nodig. Past de situatie, dan staat er één zin over elk scherm heen met Gedaan en Niet nu, en bij contact uit telt die zin af.
2. *Verslag.* Elk verzendmoment geeft een regel `meetcoach` in D1 met per open proef waarom hij niet af is.
3. *Oogsten.* `meetproeven/oogst.sql` is één query voor alle opdrachten. Claude draait hem via de D1-koppeling en zet ook nieuwe opdrachten zelf in D1; met de hand SQL plakken is niet meer nodig.

## 20-11-2026 — Waarom de meter kromp en de balk onderin tóch onder de knoppen lag

Uit de auto, drie weergaven: de rit-monitor onderin lag half onder de
Android-navigatie, en bij Hyperlane over de tankregel. "Kleiner maken" werkte
niet: de meter kromp, het paneel bleef waar het was.

- **Specificiteit.** `.gg.view-visueel .vis { padding-bottom:0 }` (0,3,0, voor
  de gewone weergave) won van `body.pl-vis-vol .vis` (0,2,1). Op het volle
  scherm was de opvulling voor de navigatiebalk dus 0.
- **Waarom krimpen niets deed.** `volPas()` zag dat het paneel onder de
  veilige rand lag en zette `--vis-pas` lager. Maar `.vis-bak` heeft
  `flex:1 0 auto`: hij groeit tot onderaan, dus een kleinere meter maakt
  alleen lege ruimte in de bak en het paneel schuift niet op. Elke tik
  kromp hij verder, tot het minimum van 0,55.
- **Waarom de proef het niet zag.** `bproef-volscherm.js` zette `--pl-sab`
  op `:root`. `body` rekent `--pl-sab` zelf uit `--pl-sab-fysiek` (de
  zoomcorrectie), dus de opvulling bleef 0 terwijl `volPas()` — die op
  `:root` leest — wél 48 zag. Proef en app meetten twee verschillende
  dingen. Nu gaat de balk via `--safe-area-inset-bottom`, zoals Capacitor.
- **Hyperlane** had een eigen strook voor bevindingen en trekpaneel, niet
  voor de rit-monitor; die lag in de stroom, over de tanklichtbalk.
- **Rit-monitor en caravanrit** sloten elkaar alleen bij de snelkoppelingen
  uit (`MONITOREN`); via het run-paneel, het venster of de automatische
  caravanstart liepen ze samen en stapelden twee panelen. Besluit eigenaar:
  nooit tegelijk, de caravanrit wint.

## 20-11-2026 — Waarom een RDW-storing op een kapotte app leek

Het RDW gaf 530 (een Cloudflare-code aan hun kant: de bron achter hun rand antwoordt niet). De app zei bij het kenteken "RDW antwoordde niet goed — probeer het zo opnieuw", en elders "RDW antwoordde met 530". Voor een klant is dat de app.

Twee dingen maakten het erger dan nodig. (1) `/proxy` zette elk antwoord op `max-age=300`, ook de 530: was het RDW na een minuut terug, dan bleef de klant nog vier minuten de storing zien. (2) Er was nergens één plek die wist dat het om het RDW ging. De AI-stip kijkt alleen of onze Worker antwoordt; beheer heeft `/admin/bronnen`, maar alleen voor beheerders en alleen als je erom vraagt.

Nu kijkt `/v1/dienst` (openbaar, een minuut in het geheugen van de isolate) naar het RDW en naar de statuspagina van Anthropic, en PLDienst vertaalt dat. Bewust níét erin: Cloudflare zelf. Ligt Cloudflare eruit, dan antwoordt onze Worker ook niet, en dat is precies wat "server onbereikbaar" al zegt. Een aparte check op cloudflarestatus.com zou alleen een tweede naam voor hetzelfde symptoom geven.

## 20-11-2026 — Accugezondheid (SoH): wat de app wist, en waarom Volvo er niet bij kon (#751)

**Aanleiding.** Een wegenwacht: "zorg dat je de SoH van accupakketten erop krijgt, dat wordt steeds interessanter voor publiek". Getoetst tegen een Volvo S60 uit 2019 (import, 184 kW, 1577 kg ledig).

**Wat er al was.** `obdbWaarde()` zette een OBDb-signaal met "state of health" op 114, dus een EV met zo'n signaal in OBDb kreeg het als sensor. Er hing geen uitkomst aan: de EV-check liet de AI raden en raadde zelf "merkdealer voor een SoH-test" aan.

**Waarom Volvo wegviel.** OBDb beschrijft Volvo (S60, XC60, XC40 Recharge) als `hdr D016`, `pri 1D`, `tst 35`, `rax 1EC6AE80`. Dat is dezelfde opbouw als VAG FC00 (#670): prioriteit, kop, doeladres. Het antwoordadres staat er voluit. `obdbAdres()` gaf `null`, met de opmerking "tellen we, maar bieden we nog niet aan". Dat het op echte auto's antwoordt, staat in `command_support.yaml` van de S60 2020: `D016.1EC6AE80.224801|ta=35,fc=1,c=1D`.

**De val die erachter zat: een gemengde bus.** Dezelfde S60 antwoordt OBD op 7DF (11-bit). De ELM staat na het zoeken dus op protocol 6 en zendt dan een 11-bit kop, ook na een ATSH van zes tekens. VAG had dat probleem niet: een ID.3 praat alles op 29-bit. Daarom zet `adresZet()` de ELM tijdelijk op 7 (of 9 bij 250k) en daarna terug. Dat terugzetten is de kritieke stap. Mislukt het, dan zwijgt de hele pollus, en daarom haalt de volgende vraag het in (`_terug` is nu een lijst).

**Wat níét geweten is.** (1) Dat de ELM-volgorde ATSP7 → ATCP1D → ATSH D01635 op een echte Volvo werkt. De nep-auto doet wat het datasheet zegt, en dat is een aanname tot een rit. (2) Of een S60/XC60 T8 de SoH geeft. OBDb heeft voor die modellen alleen laadtoestand, stroom, spanning en temperatuur van de HV-accu; 22 496D (SoH) staat alleen bij de XC40 Recharge. (3) De S60 2019 in OBDb noemt alleen `D01A.224028` zonder doeladres; dat telt nu per kop.

**De auto van de aanleiding** heeft met 184 kW en 1577 kg vrijwel zeker een T5-benzinemotor: geen tractie-accu, dus geen SoH. Wat de update hem wél geeft: de Volvo-codes uit OBDb (12V-laadtoestand, stroom en temperatuur op 1DD01A01, wielsnelheden, remschijftemperatuur, turbo) worden aangeboden waar ze eerst wegvielen.

**Bekende grens.** `hvRol()` telt een SoH-naam zonder HV-woord als HV-accu, behalve als er 12V/aux in staat. Een benzineauto waarvan OBDb een "Battery state of health" zonder meer noemt, krijgt die dus als HV-SoH in Mijn voertuigen. Het EV-scherm toont de bronnaam erbij.

## 19-11-2026 — Waarom het Voertuigoverzicht half leeg bleef, en waarom "niets te scrollen" toch onder de navigatiebalk lag

**Dossier.** `PLGarage.dossier()` gaf alleen iets terug als er ook bewaard
mocht worden (`magBewaren()`: geen demo, wel een akkoord). Het overzicht
gebruikte dezelfde functie om te *tonen*, dus in de demo of zonder akkoord viel
het terug op de lokale kopie: 63% compleet, km-stand leeg, terwijl Mijn
voertuigen → Profiel alles had. Lezen en schrijven zijn nu twee functies
(`dossierLees()` / `dossier()`).

**Volle scherm.** De eerste versie van `volPas()` keek naar `scrollHeight -
clientHeight` en zag 0. In een flexkolom met `overflow:auto` telt de
opvulling onderaan niet mee in de scrollhoogte, dus de caravanregel lag 21 px
in de navigatiebalk zonder dat er iets te scrollen viel. Nu gemeten tegen de
veilige onderrand (`--pl-sab`). Ook `zoom` op de meter bleek in Chromium pas na
een paar stappen door te werken (de percentages in `max-width` zoomen niet
mee); de basismeter krimpt daarom in zijn breedte.

## 19-11-2026 — Waarom het rit-monitorscherm en het caravandashboard weg zijn

Beide waren een eigen scherm met meettegels die Slim visueel ook al toonde: elf
tegels op de rit-monitor, acht op het caravandashboard. Wat alleen daar stond
was klein: bij de monitor de lijst "Waarschuwingen & onderbouwing" met
Verifieer, 👎 Klopt niet en Rapport nu; bij de caravan de startknop, de limiet
en de lijst met coachtips. Dat is verhuisd: de lijst naar een venster vanaf de
ring onder Slim visueel (`openMonitorView()` opent dat venster, zodat wizard,
startkaart en chipje vanzelf meeverhuizen), de start naar de rijsituatie
caravan, de limiet naar een tik in het trekpaneel. De coachlijst zelf is niet
teruggekomen: de laatste tip staat in het paneel, de rest in het rapport.

Wat er bewust níét meeging: de zuinig-rijdentips van de monitor (een rouleerlijst
met algemene tips, los van de meting) en de pil van een geminimaliseerde
caravanrit. Een rit die loopt staat al als chip op de rail.

## 18-11-2026 — Waarom heuvelaf "telefoon niet in de houder" gaf

Melding van de eigenaar: telefoon in de houder, heuvelaf rijden, en de app meldt dat de telefoon niet in de houder zit. `houderMeting()` mat de volle hoek tussen omhoog en de nulstand. Een helling kantelt de hele auto om zijn dwarsas, dus die hoek groeit met de helling mee; daar komt bij remmen de vertraging bij als 010D ouder is dan 2 s (dan trekt `opMotion()` hem er niet af). Boven 15°, 2 s lang, was het `verschoven`. Nu telt alleen wat een helling tot `HOUDER.maxHelling` (25°) níét verklaart (`afwijkingBuitenHelling()`); zijwaarts blijft de grens 15°. Wat dit niet vangt: een telefoon die in de houder alleen voorover kantelt, minder dan 25°. Die beweegt dan los van de auto, en daar is de wiebelgrens voor. Zonder bekende rijrichting (geen nulstand) geldt de volle hoek, zoals vroeger.


## 18-11-2026 — Waarom het voertuig na het inleren half leeg bleef

Melding van de eigenaar: kenteken bij de verbinding, het profiel en het dossier lijken langs elkaar heen te werken; na het inleren staat het voertuig in Mijn voertuigen half leeg terwijl dezelfde gegevens elders (de voertuigkaart) al ingevuld zijn.

1. **Twee RDW-opzoekingen, één schrijver.** `rdwLookup()` (pidlane-bt.js) vult `vehicleInfo` — dat is wat de voertuigkaart toont. De garage heeft zijn eigen pad: `rdwNaarProfiel()` via de RDW-knop in het profiel of `rdwDagelijks()`. De wizard (`PLInrichten.auto()`) gaf `PLGarage.inrichtBewaar()` alleen kenteken, brandstof, km, merk, model en bouwjaar mee. APK, motor, cilinderinhoud en vermogen kwamen pas bij de dagelijkse ronde — en die stond voor een voertuig dat vandaag al nagelegd was (`pl_rdw_dag_<id>`) pas morgen weer aan, en anders hoogstens één keer per uur.
2. **Herkend op VIN, maar zonder kenteken.** Een auto die eerder zonder kenteken in Mijn voertuigen kwam, werd bij elke verbinding op zijn chassisnummer herkend, maar het bevestigde kenteken van de verbinding (`PLIdentiteit.kenteken()`) ging nooit naar het voertuig. Dan doet de dagelijkse RDW-ronde ook niets: die filtert op `v.kenteken`.

Oplossing: `inrichtBewaar()` legt het RDW meteen na (`rdwNaOpslaan()` → `rdwVoertuig()`, dezelfde regels als de dagelijkse ronde: APK volgt het RDW, de rest alleen als hij leeg is) zodra er een kenteken meekomt; `herkenAuto()` zet het kenteken van de verbinding bij een op VIN herkende auto zonder kenteken (`kentekenErbij()`, overschrijft nooit) en legt daarna het RDW na. Niet aangeraakt: het dossier-PDF (`exportVehicleDossier`) leest nog alleen `vehicleInfo`; voor een klant neemt `loadUserVehicleData()` de garagewaarden daarin over, dus dat volgt nu vanzelf.


## 17-11-2026 — Waarom "Nieuwe auto — schone start" de vorige auto terugbracht

Melding van de eigenaar: na archiveren of een schone start bleven er stukjes van de vorige auto hangen. Twee oorzaken.

1. **Het afsluiten schreef terug.** `PLSchoon.start()` wiste en deed `location.reload()`. Bij dat afsluiten draaien de `pagehide`-handlers nog: `persistAppState()` (koopcheck) zette `pl_appstate` terug met voertuig, VIN, PID-lijst en foutcodes. Ook de BT-log, het versnellingsprofiel (`PLGear._opslaan`) en de bulk-database kwamen terug. Bij de start laadde `restoreAppState()` die auto weer in (tot zes uur oud). Wissen vóór het herladen kan dat niet vangen. Daarom zet de herstart een merkteken en wist `PLSchoon` bij de volgende start nog eens, vóór elke module die opslag leest.
2. **De knop is bewust alleen het toestel.** Mijn voertuigen op het platform blijft staan. PLGarage herkent daarna de auto en zet de vaste selectie en eigen PIDs terug. Dat is de bedoeling van "nieuwe auto". Voor "alles weg" is er nu Account resetten: `/klant/reset` plus hetzelfde wissen op het toestel.

Bewust níét gewist bij een reset: meetlogs in D1 (`logregels`, `verbindprofielen`, opdrachtuitkomsten, batterijmeting). Die sturen niets terug naar de app. Ze gaan pas mee bij account verwijderen (besluit eigenaar, 17-11).

## 17-11-2026 — #733: de twaalf kwamen van de meetcoach; #729: sprongen weglaten in plaats van de sensor afkeuren

**#733.** De twaalf PIDs die bij elke verbinding van de i20 eerst aanstonden waren de sensoren van de meetopdrachten: `PLOpdracht.zetSensorenAlle(12)`, aangeroepen door de meetcoach zodra er verbinding was (alleen met de ontwikkelaarsrol). Die keek niet of de auto ze had, en draaide vóór de PID-lijst er was. Het vermoeden in het issue (een preset, `pl_selectie`, een profiel van de vorige auto) klopte dus niet; het getal 12 was het plafond `CFG.sensorMax`. Bevestigd met `verbindprofielen`: 29 ondersteund, en de vier ontbreken.

**#729.** Gekozen (17-11, eigenaar): sprongen uit de reeks halen en de rest gewoon beoordelen, met minstens twijfel, in plaats van de hele sensor "meetfout" te noemen. Anders verdwijnt een echte oververhitting achter één verminkt antwoord. De drempels (5 °C/s, minstens 15 heen én terug) zijn een schatting; een thermostaat die opengaat haalt geen 5 °C/s in de gemeten waarde. `test-verzamelroutes.js` gebruikte toevallig 90 → 112 → 95 in twee seconden als gewone reeks; die staat nu op tien seconden per monster.

## 17-11-2026 — Hyundai i20 2011: geen accuspanning, en een selectie van een andere auto

Sessie `app-2026-11-17-1515` (OBDLink MX+, CAN 11/500, VIN niet leesbaar via mode 09). Wat de ECU meldt, af te lezen uit de selectie bij "check: knop": 27 standaard-PIDs, waaronder 0141 en 0143–0146 — maar **geen 0142**. Dat is de ECU, niet de app: blok 0x40 is gelezen en het bit staat uit.

Toch bleef de accutegel leeg, en dat wás de app: alles wat accuspanning toont las alleen 0142, terwijl de adapter de spanning op pin 16 zelf meet (`ATRV`). ATRV werd alleen in de accutest, functietest, het veldlab en de snelheidsproeven gebruikt. Sindsdien vult de pollus 0142 met ATRV zodra de ECU hem ontkent (`plAccuViaAdapter()` in `pidlane-plload.js`). Bewust níét bij "onbekend": dan gaat de ECU voor, want ATRV meet aan de stekker en ligt onder belasting een paar tienden lager.

Het "weinig PIDs" had een tweede oorzaak die hier niet is opgelost: bij elke verbinding stond eerst een selectie van twaalf met 012F, 0149, 0142 en 015C — die de i20 alle vier niet meldt. "Data stabiel · pidCount=23 stabiel=13": tien tegels die nooit iets toonden. Zie #733.

## 16-11-2026 — Een ingelezen log stond op naam van de verbonden auto

Eerste rit van 📂 Log inlezen met `scenariolog/thermostaat-open.csv` (een Golf 1.4 TSI) terwijl er een Mazda CX-5 actief was. De AI vond de thermostaat, zoals het scenario verwachtte. Maar het PDF-rapport stond op naam van de Mazda: kenteken, VIN, kilometerstand, APK en terugroepacties. De AI schreef er zelf boven: "deze log betreft een Volkswagen Golf, niet de Mazda uit het ingestelde dossier". De oorzaak: drie plekken lezen het voertuig uit de globale staat in plaats van uit de meting. `apiFetch` zette voertuig, dossier, live toestand (`pidVals`: "motor DRAAIT"), eerdere rapporten, aanlevering en kenmerken van de Mazda in de systeemprompt. `PLRapport.uitApp` nam `vehicleInfo` en het kenteken. `registerSessionReport` stuurde het rapport via `PLGarage.rapport` het dossier van de Mazda in. Hersteld met één markering, `aanlevering.extern`, die via `_plVerzameld.extern` ook het rapport en het archief bereikt; `bproef-logimport.js` toetst alle drie met een tegenproef.

Nog open bij laag B (AI-antwoord keuren op trefwoorden): in hetzelfde rapport staat "pomp" in een oorzaak die de AI juist *onwaarschijnlijk* noemt. Een trefwoordtoets op AI MAG NIET kan uitsluiten en beweren niet uit elkaar houden.

## 16-11-2026 — Besluiten na #723: wat er bij het uitgesteld laden opdook

- **#690, de testrun.** Het issue noemde 832 KB; het bestand was sinds 08-11
  al gesplitst (`pidlane-proeven.js`, 569 KB, laadde al uitgesteld). Over
  bleef 300 KB testrun plus meetkamer en meetcoach. Eerst mechanisch
  `PLBudget`, `PLRit` en de duidingen eruit (regels 533–1139, ongewijzigd),
  daarna de lader. Twaalf node-tests lazen de testrun als bron van `PLRit`;
  die laden nu eerst de ritwaarnemer, net als `index.html`.
- **De browserproeven draaien als de beheerder.** `plbrowser.js` laadt na de
  boot de testrun via de lader. Zonder dat braken zeven proeven die
  `PLBlok5`, `PLBegeleid` of `PLMeetcoach` direct aanspreken. Dat is geen
  verlies van dekking: de klantkant staat apart in `bproef-testrunlader.js`
  (`zonderTestrun`).
- **Twee nieuwe pollers moesten via PLRust.** `bproef-rust.js` ving ze meteen:
  een `setInterval` die naar `isAdmin()` kijkt, loopt anders ook uit beeld door.
- **#691 "vraag bij sluiten".** Bij het sluiten kan een webview geen venster
  meer tonen. Daarom wordt het bij de volgende start gevraagd, als de vorige
  sessie 20 min of meer in beeld was.
- **Ruis onder belasting.** `bproef-wizard.js` (pollaantal) en
  `bproef-merken.js` (cijfer 5,9 tegen ≥ 6) werden één keer rood in de volle
  reeks en waren los twee keer groen. Ze zijn gevoelig voor CPU-druk; een
  vaste oorzaak is niet gevonden.

## 16-11-2026 — Issueronde na #722: drie issues waren al grotendeels gebouwd

- **#705 stond open met zes lege vinkjes, en alle zes zaten in #706** (`f3bd7dd`,
  09-11). PR #722 zei eerlijk "niet nagelopen", en daardoor kwam het issue
  opnieuw in de keuzelijst als groot werk. Les: lees `git log --grep=#nnn`
  vóór je een issue inplant, niet pas als je de code opent.
- **#509 idem voor de helft.** De rust na de achtergrond (`plStNaAchtergrond`)
  en de D1-regel bij elke ATST-stap kwamen met #651. Wat er nog niet was, is het
  antwoord op de vraag van het issue zelf: van de 27 weigeringen op 14-10 was niet
  te zeggen of ze bij het opstarten of na Maps vielen. Nu draagt elke weigering
  de reden van de sluiting (`_elmPoortReden`) en de tijd sinds de achtergrond, en
  gaan ze met de ATST-stappen (ook met hun achtergrondtijd) in het bewijs.
- **#691: punten 1 en 2 waren al gebouwd** (#692, #702: PLRust en het beeldtempo
  van Hyperlane). Punt 3 (CSS) is nu gedaan, met één klasse `pl-rust` op `<html>`
  in plaats van `animation-play-state` per paneel. Per paneel bijhouden wat in
  beeld is, kost meer dan het oplevert zolang het scherm uit de grote verbruiker is.
- **#690 is geen "laad later".** `pidlane-testrun.js` start bij de boot `PLRit`
  en `PLBudget`, en draagt de gat-duidingen die `PLAanlevering` naar de klant-AI
  stuurt. Uitgesteld laden zou die stil uitzetten: de aanroepers vangen een
  ontbrekende functie met `typeof` af en zwijgen dan. Dat is dezelfde vorm als
  #188. Het plan in twee PR's staat in het issue.
- **#650 punt 1.** De toeschouwer telde `onbekend` als gat zodra hij verbonden
  was. Hij telde dus ook de protocoldetectie (de eerste `0100` duurde 5126 ms),
  de VIN en de survey. Nu telt een gat pas vanaf de eerste bekende toestand. Een
  gat midden in de rit telt nog steeds (`test-toeschouwer.js` §3).
- **#650 punt 2, `buitenBij`.** Die bewaarde het *hoogste* punt buiten de tegel.
  Een waarde onder de ondergrens werd dus nooit vastgelegd zolang er al één
  boven lag. Nu is het punt dat het verst buiten de tegel ligt, aan beide kanten,
  met een telling van onder en boven.
- **Bijvangst, niet gerepareerd:** `openRitAnalyse()` → `resetRitUI()` wist
  `ritFaseData`, maar laat `ritEindTijd` staan. Open je de ritanalyse na een rit
  en sluit je hem zonder te starten, dan geeft `plRitBron()` een rit met een lege
  `hist` en een geldige eindtijd. Het verzamelscherm ziet dan "de rit van
  zojuist" zonder data. Dat is niet gemeten op een toestel, alleen gelezen.

## 15-11-2026 — Issueronde zonder rit: wat de bron anders bleek dan het issue

- **#681, Tiguan 88 %.** Het issue noemde 27 codes met `waarom: simulatie` in
  de noemer. Nagelezen in `nepvloot/profielen.json`: het zijn 27 keer
  `waarom: adressering` (OBDb `pri:"17"` / `fcm1` op 7E0). `simulatie` stond
  sinds #670 al buiten de noemer (`tel()` in `bproef-dekking.js`). Adressering
  hoort er wél in: de app kan ze echt niet vragen. Er is dus niets te beslissen
  aan de definitie; het gat zit in de adressering (CAN-prioriteit, flow control
  mode 1), en dat is #674-werk met een rit erachter. De twee `vreemd` op −40 °C
  (`2211BE`, `22179C` @7E0) zijn de ondergrens: terecht afgekeurd. `222A61`
  (2589 Ah) is nog niet naast een tweede bron gelegd.
- **#714, Check mijn auto in de demo.** Ook met een échte vingertik (nieuw:
  `app.tik()` in `plbrowser.js`) via Probeer demo → autokeuze opent het
  checkvenster in Chromium. De oorzaak op de telefoon is niet gevonden. Wat er
  nu staat: als er iets over het venster ligt, zegt `PLFoutcodes` in de console
  wát, en zet het venster erboven. De chip "—" bij foutcodes vóór de eerste
  check is geen fout: er is nog niets gelezen.
- **#669, wielslip.** Slip werd al as tegen as gerekend, niet tegen 010D; de
  5,5 % zat in `wiel-afwijking-pct` (vier wielen samen tegen 010D). Nu per rit
  een nulstand zonder gas: de schaalfout (`wiel-schaal-pct`, met teken) en de
  verhouding achter/voor, waarvandaan slip en `wiel-rest-pct` rekenen. Of de
  CX-5 daarmee onder 2 % komt, zegt pas de volgende rit met opdracht 44.
- **#716, Hyperlane staand.** De bovenste ring van een hybride heet Vermogen
  (CA18, −50…100 %); zonder CA18 viel zijn keten terug op 010C, en dan stond
  het toerental onder dat label en op die schaal. Die terugval krijgt nu de
  gewone toerenplek (`ind.basis`).

## 15-11-2026 — Energieweergave: het woord in het midden sprong na het wegrijden (#717)

Schermopname eigenaar, demo Hyundai hybride: bij het wegrijden wisselde het
midden tussen Laden, EV en Motor. Twee bronnen met een eigen tempo bepaalden
hetzelfde woord: `PLAandrijving.bepaal()` (gestabiliseerd, 700 ms) en
`vermogenStand().laden` (per snelheidsmonster, vertraging over 1,5 s). Die
laatste won altijd, en bij optrekken in stop-en-go is er bijna elk monster een
kleine dip. Dezelfde vorm als de rijstijl van Hyperlane op 10-11 hieronder.

Oplossing: `PLAandrijving.beweging()` maakt er één oordeel van met hysterese
en 1,5 s aanhouden. Wat níét opgelost is: of 20 % laadzone (≈1,6 km/h/s) op
een echte hybride samenvalt met terugwinnen — er is geen generieke PID voor
laadstroom (#693). Dat is een ritvraag.

## 14-11-2026 — Verbinden zonder vragen ging te ver; uitnodigen en zijn misbruik

**Wat er misging (uit het gebruik, vier schermafdrukken).** Drie paden
verbonden zonder dat iemand het zag aankomen: het vinkje "altijd
automatisch" sloeg de aftelbalk over; de balk liep onder de intro en tijdens
het inlogscherm al af; en `visibilitychange` in `pidlane-neon.js` startte bij
élke terugkeer naar de app `connectSerial()`, omdat `pl_autoconn` na elke
verbinding blijft staan — ook als de klant het aftellen net had geannuleerd
en de app wilde sluiten. De oplossing is één poort: alles gaat door
`PLStrook.aftellen()`, en die loopt alleen als `magAftellen()` ja zegt. De
terugkeer herverbindt alleen een verbinding die er wás toen de app wegging.
Het dode-socketpad in `pidlane-bt.js` (zes lege antwoorden midden in een rit)
herverbindt bewust nog wel meteen: daar rijdt iemand en wacht niemand op een
balk.

**Nodig een vriend uit: waarom het tegoed niet bij het registreren komt.**
Het e-mailadres wordt niet geverifieerd, dus "na registratie" betaalt uit
voor elk verzonnen adres. Gekozen is de eerste auto van de vriend die nog
niet bij PidLane bekend was: geen pseudoniem bij een andere klant, geen
verbindprofiel van vóór de aanmelding en wél een van erna. Dat is niet
waterdicht — pseudoniem en verbindprofiel zijn client-invoer en met moeite
na te bootsen — maar de prijs van misbruik is dan het plafond (`UITNODIG.max`,
10 per uitnodiger, via `UITNODIG_MAX` bij te stellen) plus de rate limit op
registreren. Blijkt dat te ruim, dan is de volgende stap een geverifieerd
e-mailadres, niet een strengere autocontrole.

**Een valkuil die bijna meeging.** `handleKlantPlatform` gebruikt `uit.code`
van een actie als HTTP-status. De eerste versie van de stand gaf de
uitnodigingscode terug als `code`, en de worker antwoordde 500 ("status must
be in the range of 200 to 599"). Het veld heet daarom `mijnCode`.

## 10-11-2026 (avond) — Verbinden: schermen kwamen halverwege door het doek

Screenshot eigenaar: strook op "Klaarzetten… 55 sensoren nakijken", Auto op
"! nieuwe auto — kenteken volgt", en eronder de meetcoachkaart (Stoplichten,
Snelweg, Start/Niet nu) en de knop Check connectie. Oorzaak: `afdekken()` haalde
het doek weg bij élke "let", bedoeld voor het verbindscherm dat overneemt
(`naarVenster`). Maar Auto kreeg die "let" ook als gewone mededeling, terwijl
Klaarzetten nog liep. Nu draagt `naarVenster` een eigen vlag (`st.venster`);
één betekenis per ding.

Tweede klacht: het kenteken kwam pas ná Klaarzetten en Foutcodes, terwijl het
in de strook bij Auto hoort. Het is nu een wachtmoment daar. Rijdend wacht hij
niet: een verbinding die stil hangt tot de auto stopt is erger dan een vraag
achteraf.

## 10-11-2026 (avond) — Hyperlane: de rijstijl in Auto sprong alle kanten op

`modus()` had harde grenzen op .3/.55/.8 van de stemming (65% toeren tegen de
rode streep, 35% gas). De stemming loopt wel vloeiend (τ 2,2 s), maar wie
rond 2500 tpm wat gas gaf, zat precies op een grens. Het label wisselde dan
bij elk tikje gas. Een sterkere demping van de stemming zou ook de kleur en
de tunnel trager maken. Daarom zit de buffer in het label: `modusRustig()`,
met hysterese en wachttijd, omhoog sneller dan omlaag.

Het standmenu zat binnen de laag van de meter (z-index 5). De
lampjes-capsule staat op volledig scherm `position:fixed` in een eigen laag
erboven, dus een hogere z-index op het menu kwam er niet uitgelegd overheen.
Daarom gaan de lampjes uit beeld zolang het menu open is (`.vhl-menu-open`).

**Gezien, niet gerepareerd.** `bproef-hyperlane.js`, "van stoplicht tot
stoplicht": in één van vier lokale runs bereikte de scène binnen 25 s geen
`stil`, terwijl de proef elke 0,2 s snelheid 0 gaf. Waarschijnlijk zet iets
anders dan `PLHyperlane.zet` tussendoor een snelheid, waardoor `stilS` op 0
terugvalt. Dat is een eigen onderwerp.

## 10-11-2026 — Waarom CI zo vaak rood staat en zo lang duurt

Nagemeten over de laatste 200 runs van *Tests* (23-10 t/m 10-11): 155 groen,
24 rood, 20 afgebroken. Een run duurt 12,6 min (mediaan), p90 15 min.

**Rood.** 20 van de 23 rode runs hadden een rode `browserproeven`-job, en die
was meestal wisselvallig, niet stuk. Vaak was het een push naar `main` zonder
codewijziging die erbij paste. `bproef-hyperlane.js` was 10× rood, waarvan
6× het midden-knopje: de proef hield het element vast, een herbouw tussendoor
verving het, en het oude zei nog "Slim". De fix van 05-11 (label meteen bij de
tik) loste dat niet op; op 06-11 was hij weer rood. Sinds vandaag zoekt de
proef het element bij elke lezing opnieuw op. Het 🏁-bord wachtte 1,5 s op de
klok voor "dicht"; nu wacht hij op dicht en daarna 1,5 s. Lokaal was die proef
in twee van de vier runs rood vóór de fix. Verder: drie keer een anker dat
niet meer paste, twee keer een ontsnapte mutatie, één keer de bedrading en één
keer Chromium die geen debugpoort gaf.

**Lang.** De wandtijd is de traagste van de vier tegenproefdelen (10–15 min).
Op 27-10 was dat nog 5–8,5 min. De tabel telt nu 2037 mutaties; op 29-09 waren
het er 732. Van de 2037 draaien er 221 een browserproef, en die zijn per stuk
het duurst. `browserproeven` zelf duurt 10 min. `plcheck` duurt minder dan
1 min en de sleutelscan 6 s; daar zit de tijd dus niet.

**Wat er sindsdien veranderd is (zelfde dag).** De tegenproef draait in acht
delen in plaats van vier. `test-testgate.js` eist nu dat de matrix, `--deel K/N`
en de jobnaam hetzelfde N noemen: matrix [1..4] met `/8` draaide stil de helft
van de tabel. Een browsermutatie stopt nu bij de eerste FOUT
(`PL_STOP_BIJ_FOUT`, gezet door `plmutate.sh`). Gemeten op het midden-knopje
ging dat van 57 s naar 11 s. Chromium opstarten kost 3,2 s, dus één browser
hergebruiken (optie 3) levert weinig op; de tijd zat in de rest van de proef.
Eerst killde ik Chromium met SIGKILL, maar dan bleven de zygote-kinderen als
wees draaien. Nu gaat het met SIGTERM en wacht de proef tot Chromium weg is.

## 09-11-2026 (nacht) — Aankooprapport: "geen terugroepacties bekend" won van de RDW-vlag

**Gevonden** bij het bouwen van het papierenrapport (#705), op een schermafdruk:
RDW `openstaande_terugroepactie_indicator = Ja`, en toch een groene regel
"Geen terugroepacties bekend". `PLRecall.check()` geeft `niveau: 'ok'` met
`aantalTotaal: 0` als de detailtabellen niets opleveren, en
`PLAankoop.signalen()` keek eerst naar die uitkomst en pas daarna naar de
vlag. Nul gevonden acties tegenover een vlag die "open" zegt betekent dat
het koppelen leeg bleef, niet dat de auto schoon is. Nu wint de vlag zolang
er geen enkele actie gevonden is. Getoetst via de echte `signalen()` in
`test-zonderuit.js`, met de tegenproef (acties gevonden en uitgevoerd →
groen); mutatie in `plmutate.sh`.

## 09-11-2026 (avond) — De app met en zonder adapter, nagemeten in de draaiende app

**Aanleiding.** De eigenaar: verbinden liep dood (achter het doek van de
strook was niets aan te raken), en de app moet ook zonder adapter de moeite
waard zijn. Gemeten met de echte `index.html` in Chromium, ingelogd als klant,
niet verbonden: elke tegel geopend en elke wizardmodule via `PLWizard.draai()`.

**Wat zonder adapter al werkte (en werkt).** Kenteken-check met RDW, NAP,
terugroepacties in detail en techniek (`PLZonder`, `PLRecall`); "Dit is mijn
auto" met de APK op het startscherm; APK- en onderhoudsherinneringen als
lokale melding (`PLHerinner`); foutcode opzoeken (offline); Lampje brandt?,
ook met een foto (`PLLampjes`); "Wat we al weten" met de zwakke punten per merk
(`PLWeten`); winterprofiel met weer (`PLWinter`); Mijn voertuigen; de demo met
de eigen auto; de handleiding. De vier doelen onder Snel naar (Er is iets mis,
Rit starten, Kopen of verkopen, Voorbereiden) openen allemaal en lopen tot en
met het plan.

**Wat stukging: het einde van elk plan.** Alle zestien wizardmodules meten aan
de auto, en zonder verbinding liep elk zijn eigen weg:

| module | wat de klant zag |
|---|---|
| systeem | verzamelscherm: "0 sensoren gemeten over 0 s … verbinding verbroken tijdens het verzamelen" |
| dtc, conditie, verbruik, aimonteur, onderdeel | stil een ander tabblad, geen melding |
| klimaat, trekken | het meetdashboard alsof er gemeten kan worden |
| accu, evaccu | "Verbind eerst de adapter" — de enige goede |
| diep | de vragenlijst (terecht: die kan zonder auto) |

Daarbovenop telde de verbindstrook (08/09-11) als doodlopende weg: het doek
dekte de app af, en er was geen knop om te stoppen.

**Wat er nu is.** Een knop Stoppen in de strook (`plVerbindStop()`, met een
pogingteller zodat een nalopende poging stil blijft), en één poort in de wizard
(`adapterNodig()`/`toonAdapterNodig()`): een kaart met Verbinden, wat zonder
adapter al kan, en terug naar het plan. Het plan zegt vooraf "nog geen adapter
verbonden". De poort zit in `draai()`, `start()` en `onderzoek()` — een poort
op één van de paden is geen poort (dezelfde les als de meetfase-poort).

**Wat bewust níét gebouwd is in deze ronde.** Modules die zonder adapter een
eigen, kleinere uitkomst kunnen geven (onderhoud uit km en leeftijd, een
papierenrapport voor de koper, banden zonder TPMS). Dat is per module een
ontwerpvraag en geen poort; zie het issue van vandaag.

## 09-11-2026 — Mijn voertuigen: ACTIEF over de rand, de bewaarbalk met doorkijk

**Waarom het stukging.** Twee modules gebruikten dezelfde klassenaam.
`pidlane.css` had sinds de grafiek-herbouw (27/28-10) globale regels voor
`.gr-naam`, `.gr-kop` en `.gr-waarde`; `pidlane-garage.js` gebruikt die namen
voor iets anders. De grafiekregel `.gr-naam { white-space:nowrap }` gold dus
ook voor de voertuignaam: de tekstkolom kon niet smaller dan de hele naam op
één regel, en bij tekstgrootte L met een lange naam ("MAZDA MAZDA CX-5") duwde
dat ACTIEF buiten de kaart. "Opeens" is dus geen nieuwe code maar een naam die
lang genoeg is bij een tekst die groot genoeg is; de botsing stond er al.
Dezelfde vorm als bij `gr-groep` (toen opgelost door de garage te hernoemen naar
`gr-sgroep`); nu staan de grafiekregels onder `#pane-graph`, zodat een
volgende gedeelde naam niet opnieuw lekt.

**De bewaarbalk.** Chrome laat een sticky element stoppen op de padding van
de scrollcontainer (`#plGarOv`: 16px + `--pl-sab`). Daaronder scrolde de lijst
zichtbaar door. Daarbovenop telde de balk `env(safe-area-inset-bottom)` nog
eens (zwart vlak), en had de uitgeschakelde knop `opacity:.45` met een
transparant verloop: de lijst scheen er doorheen. Nu een negatieve
`bottom` die de padding opheft, `--pl-sab` in plaats van `env()`, en een dichte
balk. Dit was de enige sticky-onderbalk in de app.

**Toets.** `bproef-garage.js` §4d: L, lange naam, ACTIEF in de kaart, naam
heel, balk tot de schermrand en dicht. Tegenproef op de oude CSS: vier keer
rood, ACTIEF op 563 px bij een kaart tot 377 px.

## 08-11-2026 (nacht) — #691: elke timer van de boot geteld

**Waarom de eerste ronde (07-11) niet genoeg was.** Het issue noemde acht
timers; die ronde hing er drie aan `PLRust`. Wat er werkelijk tikte is pas
te zien als je élke `setInterval` vanaf de eerste module telt (een script
via `Page.addScriptToEvaluateOnNewDocument`, nu `startApp({vooraf})` in
`plbrowser.js`). Uit beeld en zonder verbinding, in 6,5 s: twintig timers,
waaronder `gear` en `telemetrie` elke 200 ms, `berekend` elke 400 ms en de
accu elke 500 ms. De helft stond niet in het issue.

**Waarom twee soorten en geen lijst per module.** De vraag is steeds
dezelfde: ververst hij het scherm, of verwerkt hij meetdata? Het eerste mag
uit beeld slapen, het tweede alleen als er geen verbinding is. Een lijst met
uitzonderingen per bestand groeit met elke module mee; twee soorten met één
regel niet. Wat een regel overslaat (de sessiehartslag) staat met reden in
`MAG_UIT_BEELD`, en een nieuwe vaste timer maakt de proef rood.

**Wat niet triviaal was.** De rit-monitor stopte zichzelf via een watchdog
als de verbinding wegviel. Slaapt die watchdog uit beeld, dan ziet hij dat
nooit; `_cycle()` stopt de monitor nu zelf (`_magDoor()`). De
achtergrondhartslag (#18) meet alleen nog met een verbinding: zonder is er
niets te bevriezen. Een lege `updateReco()`-timer (elke 4 s, sinds de
banner weg is) is weg.

**Niet gemeten.** Wat het scheelt in batterij: dat is de Android-statistiek
over 30 minuten Hyperlane, vóór en na, en dus een rit.

**#690: waarom niet de hele testrun uitgesteld.** Het issue stelde voor
`pidlane-testrun.js` pas te laden bij het openen. Maar in hetzelfde bestand
staan `PLRit` en `PLBudget`, die `pidlane-bt.js`, `pidlane-plload.js`,
`pidlane-aanlevering.js` en de achtergrondmeting vanaf de boot gebruiken, en
`PLTestrunLive` (de sessiehartslag vraagt er het ritnummer). Wat wél alleen
de testrun nodig heeft is de proevenlijst: 537 KB van de 866. Die is
verplaatst (eigen commit, mechanisch) en wordt nu op verzoek geladen. Twee
valkuilen: `CAMPAGNE` las de lijst al bij het laden (de dekkingsregel), en
twee proeven lazen `_markeringen`/`_trHerstel` rechtstreeks — een kopie bij
het laden zou de waarde van dat moment vasthouden, vandaar functies in `T`.

## 08-11-2026 (avond) — Stil verbinden tegen de oude strategie: de kentekenpoort was een mens

**De vraag.** Wizard, nieuwe volgorde, sensoren per voertuig, kenteken en VIN
centraal: botst dat met wat er stond? Nagelopen op `main` na #700.

**De basis die verschoof.** Tot 08-11 bevestigde bij elke verbinding met de
knop een mens het kenteken (`#stepKent`, voorgevuld met "controleer of dit de
auto is waar je nu in zit"). `pl_kenteken` betekende daardoor "de auto aan de
adapter". Minstens zes plekken leunen op die betekenis zonder het te zeggen:
`updateVehicleCard()` (automatische `rdwLookup()`), `brandstofPoort()` stap 1,
`PLGarage.inrichtVoertuig()` (actief voertuig alleen als het kenteken klopt),
`voorinvulNieuw()`, `welkomFoto()`, rapport/export/dossier. Stil verbinden haalt
de mens weg maar laat `pl_kenteken` als globale waarheid staan. De VIN is de
nieuwe sleutel (`pl_vinprof_<VIN>`), het kenteken is nog de oude — twee
identiteiten, en bij een nieuwe auto wint de verkeerde.

**Nagebouwd (browserproef, nep-CX-5 uit de vloot, `pl_kenteken=OUD123` van een
vorige auto, stil verbinden).** `PLOpstart.naVin()` vraagt voor de onbekende
VIN terecht niets op. Maar `updateVehicleCard()` ziet `!vehicleInfo.model`
(NHTSA geeft voor een Europese of Japanse auto vaak alleen het merk) en zoekt
`OUD123` zes keer op. Uitkomst: de Mazda heet *Peugeot 208, diesel*,
`vehicleFuelType()` = diesel, `_plKentBevestigd` = OUD123, en
`pl_vinprof_<VIN van de Mazda>` bewaart `kenteken: OUD123`. Vanaf de volgende
verbinding haalt `naVin()` dat kenteken uit het profiel en vraagt niets meer:
de verkeerde koppeling is blijvend. De strook toont wel "kenteken nodig", maar
Later of wegrijden laat het zo. Dit is precies "de plaat van gisteren op de
auto van nu" die de kentekenstap in `pidlane-bt.js` documenteert.
`test-opstart.js` 6 toetst `naVin()` los en staat groen; de keten erachter is
nooit samen getoetst. Bij een opstart (27-10) zat het gat er al, maar alleen
voor automatische herverbindingen; nu geldt het voor elke verbinding.

**Gevolg voor de zeef (§15b).** De brandstof komt uit de verkeerde auto, dus
`pidGate()` en `initialHealthScan()` filteren diesel-/benzine-PIDs verkeerd,
en `herijkPidGate()` uit de strook komt pas als iemand het juiste kenteken
intikt.

**Tweede botsing: de setup-wizard van 04-11 heeft geen ingang meer.** De tak
`PLInrichten.vraagNaVerbinding()` in `pidlane-bt.js` haalt alleen nog wie uit
de stille stand valt (`_snelUit()` of na `STIL_MS`). De strook gedraagt zich
altijd als "Meteen rijden"; `PLThuis` wijst een nieuwe auto niet naar de
wizard. Wat op 04-11 als eerste-verbindingsmoment ontworpen is, staat nu
alleen in Meer. Een besluit nemen: óf een strookregel "nieuwe auto — inrichten?"
(geen venster), óf de tak weghalen met de reden erbij.

**Derde: dubbel verbinden na een herlaad met "altijd automatisch".**
`pidlane-theme.js` roept bij sessieherstel eerst `finishLogin()` aan — die
start `PLStrook.aftellen(verbind)`, en met `pl_verbind_altijd` gaat dat meteen
naar `connectSerial()` zonder `hervat`. ~0,8 s later start dezelfde boot
`aftellen(ga)` voor `connectSerial({hervat:'herlaad'})`; `connected` is dan nog
false en `connectSerial()` heeft geen herintredingsslot (alleen uitgeschakelde
knoppen). Twee verbindingen op één SPP-socket, en `_plHervat` wordt
overschreven. Door lezen vastgesteld, niet gedraaid (vraagt native Capacitor).
Zonder "altijd" vervangt de tweede aftelling de eerste en gaat het goed.

**Vierde, kleiner: sensoren zonder VIN.** `selectieZonderVin()` (06-11) zet de
set van het actieve voertuig op een auto die geen VIN geeft. De rem van 28-09
("de set van een diesel hoort niet op een andere auto") houdt alleen nog via
`supportedPIDs` en de PID-poort — en die poort rekent met de brandstof uit
punt 1. Los is het verdedigbaar; samen met punt 1 versterken ze elkaar.

**Wat níét botst.** Privacy: de VIN gaat nergens ruw uit (`pl_vinprof_` is
lokaal, de garage koppelt op `_vlVinPseudoniem()`). De foutcode-check één keer
per auto per dag (`PLOpstart.checkVandaag`) is dezelfde regel als bij de
opstart. De volgorde startscherm → strook → Live is consistent met PLNav.

**Richting voor de basis.** Niet de stille stand terugdraaien, maar het
kenteken per VIN maken: bij een VIN zonder profiel is `pl_kenteken` onbekend
(niet "het vorige"), en `updateVehicleCard()` zoekt alleen een kenteken op dat
bij déze VIN bevestigd is. Zonder VIN blijft het kenteken een vraag in de
strook. Dan kloppen de zes plekken hierboven weer zonder dat ze veranderen.

**Gedaan, dezelfde avond (`pidlane-identiteit.js`).** Geen reparatie per
plek maar één bron: `PLIdentiteit` kent het kenteken van de verbonden auto
met zijn herkomst, en drie vlaggen (`_plKentBevestigd`, `_plKentNaCheck`,
`PLOpstart.naVin()`) zijn erin opgegaan. `pl_kenteken` bleef bestaan, maar
alleen nog als suggestie en als "mijn auto" zonder verbinding: PLZonder,
PLWeten en de koopcheck bedoelden altijd al dat. Een conclusie die bij nader
inzien niet klopte: "de zes plekken veranderen niet". Ze lazen allemaal
`localStorage` rechtstreeks, dus ze moesten wél om — naar `kenteken()`. Wat
niet veranderde is wat ze ermee doen. De nagebouwde fout staat nu als deel 5
in `bproef-strook.js`; met de voertuigkaart terug op `pl_kenteken` wordt hij
rood met de zes opzoekingen van OUD123 erbij. Ook punt 2 (Inrichten als
knop in de strook), punt 3 (`_plHervatBijBoot`: één beslissing per boot) en
punt 4 (zonder VIN alleen bij hetzelfde kenteken) zijn mee.

**Nog open, en waarom niet in een browserproef.** Of een auto zonder VIN in
de praktijk vaak voorkomt (dan vraagt de strook elke verbinding het kenteken,
voorgevuld) en of de dubbele herlaad-verbinding echt optrad: dat vraagt een
native herlaad op de telefoon, dus een rit.

## 08-11-2026 — Verbinden zonder vensters

**Waarom.** Verbinden was tot zeven vensters na elkaar: adapter, kenteken
vóór het protocol, protocolkeuze, "voertuig bekend, overslaan?", Inrichten of
Meteen rijden, de samenvatting en het Check-venster. De snelle stand van
19-10-2026 haalde dat voor een bekende auto al weg; nu is die stil voor elke
verbinding met de knop (`_plHervat.stil`), met de strook als enige weergave.

**Wat bewust níét stil is.** Geen protocol herkend en de adapter die zwijgt
vallen terug op het verbindscherm (`_snelUit()`): daar moet een mens kiezen.
De Bluetooth-keuze van Android de eerste keer blijft, en in de browser vraagt
Chrome de poort bij elke verbinding — daar opent `plVerbindOpen()` dus altijd
het verbindscherm.

**Twee valkuilen die de proeven vingen.** `vehicleInfo` staat met `let` in
`pidlane-btflow.js` en is dus geen `window`-eigenschap; de strook leest hem
met `typeof`. En een eerste verbinding met volle scan duurt langer dan de
drie minuten van een hervatting (`HERVAT_MS`): zonder `STIL_MS` viel hij
halverwege terug op de vensters.

**Open.** Een eerste verbinding met een buitenlandse auto zonder VIN uit
0902: de strook vraagt het kenteken, maar het RDW kent hem niet. Dan blijft
Auto oranje; de klant kiest Later. Rijden kan, de brandstofzeef is dan
onzeker. Of dat in de praktijk vaak voorkomt, zegt pas een rit.

## 07-11-2026 (avond) — "max 255 km/u": de rand van de codering als meting

**Gevonden in de data van een klant** (D1, Jeep Avenger 2025): twee ritten
met een topsnelheid van 255 km/u bij een gemiddelde van 39–48 km/u, en één
met "accu ≥ 0,0 V". `ritTik()` (`pidlane-garage.js`) nam elk monster mee
voor het maximum en minimum; één verkeerd antwoord was genoeg.

**Online nagezocht.** 010D is één byte: 0xFF is precies 255 km/u. Op
dezelfde manier is 0xFFFF bij 010C 16383,75 tpm en bij 0110 655,35 g/s, is
0x00 bij 0105 −40 °C en 0xFF 215 °C. Er is geen algemene "niet
beschikbaar"-waarde in J1979; een half of verkeerd toegewezen antwoord (een
kloon-adapter, een multi-frame-antwoord, een andere ECU) levert juist zulke
randwaarden of een losse sprong op. Ze vallen binnen `PID_HARD_LIMITS`
(010D 0–255, 0105 −40–215), dus die laag vangt ze niet — terecht, want die
grenzen gaan over wat fysiek kán.

**De regel** (alleen voor de rituitersten en de afstand): binnen het
bereik zonder de rand, en fysiek te volgen op de vorige goede waarde
(snelheid ≤ 40 km/u per s + 8, koelwater ≤ 5 °C per s + 3, accu 6–20 V).
Opgeslagen ritten worden bij het tonen met dezelfde `ritBinnen()` gelezen.
De live-meters, de grafiek en de AI krijgen de randwaarde nog wel: een
algemene spike-laag in `updPID()` is een groter besluit en staat hier niet in.

**En de aandrijfvorm.** Dezelfde Avenger staat in het RDW als NOVC-HEV met
15,6 kW elektrisch: onder de grens van 20 kW werd hij mild, terwijl de 48V
e-DCT bij lage snelheid elektrisch rijdt. Grens naar 15 kW; de hoogste echte
mild in de steekproef blijft 13,5 kW.


## 07-11-2026 (middag) — Het hele plaatje: wat elke module over "soort auto" vraagt

**Vraag**: meters, temperaturen, verbruik, lambda, sensorvolgorde, berekende
waarden en logs — wat doet elk bij een andere aandrijving?

**Wat er gevonden is.** De app had drie losse signalen voor de soort auto:
`detectEngineType()` (één woord), `vehicleInfo.verbranding` (#430, door
vrijwel niemand gelezen) en sinds #696 `aandrijving.vorm`. Bijna alles las
alleen het eerste, en daar verstopte 'hybride' de diesel:

- `pidlane-berekend.js` besliste diesel met `motor()==='diesel'`: een
  diesel-hybride kreeg de luchtmassa-route met λ=1, geen roetfilterteller
  (CA12), benzine-schakeldrempels, -energie en -prijs. LPG rekende de
  luchtmassa om met benzine-constanten (±30% te weinig liters).
- `pidPollInterval()` gaf een hybride voorrang op `['42','5B','5C','15B']`:
  5C is de olietemperatuur en 15B bestaat niet als suffix. De diesel-hybride
  verloor de raildruk-voorrang. De hybride-preset was de benzineset zonder
  pedaal, terwijl de Energie-meter dat juist nodig heeft.
- De meters kenden alleen `diesel:` per plek en één `hybride:`-lijst (Motor).
  Hyperlane: toerenring op 0 bij accurijden en de scène "MOTOR KOUD" een hele
  PHEV-rit lang. Emissie gaf een diesel-hybride lambda in plaats van DPF.
- `PLAccu.laadStaat()`: "Motor uit — de accu levert alles" bij een hybride op
  READY, terwijl de DC/DC-omvormer op 14 V laadt; elke motorstart van een
  hybride werd een startdip- en rustmeting.
- De demo simuleerde voor elke auto een benzine-CX-5: toerental nooit 0.

**Twee fouten die pas in de browserproef boven kwamen** (`bproef-demoaandrijving.js`):
- `detectEngineType()` las "1.0 EcoBoost **mHEV**" als hybride (de regex
  `\b(p|m)?hev\b` van 07-10-2026). Herzien: een mHEV is zijn verbranding,
  conform het besluit van vandaag. `test-hybridebasis.js` zei het
  tegendeel en is mee aangepast — dat is een besluit, geen versoepeling.
- `PLKenmerk` cachet zijn profiel een seconde. Wordt de aandrijfvorm net
  gezet (RDW of demo), dan rekende de eerste tik met de vorige auto. Nu
  `PLKenmerk.vergeet()` in `mergeVehicleData`. Bij het wisselen van
  demo-auto bleef bovendien de aandrijfstand van de vorige auto staan.

**Bewust niet gedaan.** Hyperlane's accuplek blijft 12V: de power-up en de
zuinigstand lezen daar volts, en 015B (%) zou die breken. Lambda en trims
worden bij motor uit al dof via `plOud` (de EV-modus pauzeert ze), dus daar
was niets nodig. De DC/DC-regel kijkt naar spanning ≥ 13,2 V; of dat op elke
hybride klopt, is een vraag voor een rit.


## 07-11-2026 — Zeven aandrijfvormen door de app (`plsim-aandrijving.js`)

**Vraag**: hoe ziet PidLane eruit op een hybride — elektrisch rijden, motor met
e-ondersteuning, of andersom (e-motor drijft, motor laadt)? Per vorm een
referentieauto en een nagebouwde rit van ~15 min (stilstand koud, stad 10 min,
uitrollen, oprit, snelweg, afrit, stoplicht, woonwijk), met een nagebootste
klok door de echte keten: `updPID()` → `updateEVMode()` → aandrijfbalk,
`PLGear._tick()`, `PLVisueel.aandrijfLampjes()`, daarna `PLSamenhang`,
`PLOnderdeel`, `PLRapport.model()` en de AI-blokken (brandstofregel,
`PLKenmerk.blok()`, `plMeetcontextPromptLine()`). De ritten zijn
**nagebouwd, geen opnames** — wat een echte ECU per modus antwoordt blijft een ritvraag.

| vorm | referentie | RDW |
|---|---|---|
| benzine | Mazda CX-5 2018 | benzine |
| mild hybride 48V (P0) | Skoda Octavia 1.5 e-TEC 2021 | benzine |
| vol hybride power-split | Toyota Corolla 1.8 Hybrid 2020 | hybride |
| vol hybride parallel | Kia Niro HEV 2019 (6DCT) | hybride |
| serieel / range extender | Nissan Qashqai e-Power 2022, BMW i3 REx | hybride |
| plug-in | Kia Niro PHEV 2020, VW Golf GTE | hybride |
| elektrisch | VW ID.3 2021 | elektrisch |

**Wat goed gaat.** HEV en PHEV: balk wisselt netjes tussen *Rijdt op accu*,
*Motor start*, *Rijdt op motor* en *Start/stop actief*; EV-aandeel klopt met
het profiel (Corolla 85 %, PHEV 89 %, Niro 10 %); de PHEV-koudstart op
110 km/h wordt *Motor start*. Lampjes *Elektrisch* / *Hybride actief*. De
thermostaatregel van `PLOnderdeel` slaat op een koude hybride níét aan: de
`draait`-poort werkt. Geen JS-fouten.

**Wat misgaat** (niet gerepareerd, één onderwerp per PR):

1. **Toerental als dode sensor.** `assessPidQuality()` (`pidlane-kwaliteit.js`,
   regel "platte sensor") ziet tien monsters 010C = 0 en 0104 = 0 tijdens
   accurijden als *"sensor staat exact vast — mogelijk dode sensor"*. Dat
   staat in het rapport onder *Wat opviel* en gaat als DATAKWALITEIT naar de
   AI, op elke hybride die de meting op de accu eindigt. De uitzondering
   `stilNu` dekt alleen 0D/11 bij stilstand, niet een stilstaande motor.
2. **Mild hybride zeilt als EV.** Octavia e-TEC: uitrollen met motor uit geeft
   *Rijdt op accu*, lampje *Elektrisch*, `bewijstHybride` en 3 % EV-aandeel.
   Tegelijk zegt `PLKenmerk` *"hybride: nee (bewezen: brandstof benzine)"* en
   de AI *"BENZINEauto"*. Meting en declaratie spreken elkaar tegen, en
   "bewezen" rust hier op een kentekenveld.
3. **Serieel heeft geen woord voor "motor laadt".** e-Power stilstaand met de
   generator op 1800 tpm = *Stationair*; `PLSamenhang` telt 53 s *stilstaand
   gas geven*; op de snelweg *Rijdt op motor* terwijl de wielen elektrisch
   blijven. Met mode 01 alleen is laden niet te scheiden (zie de kop van
   `pidlane-aandrijving.js`), maar het label kan wel de aandrijfvorm volgen.
4. **Elektrisch: balk blijft *Onbekend*.** ID.3 geeft geen 010C, dus `bepaal()`
   ziet een dode ECU, de hele rit. Het lampje heet daar *Hybride accu*.
5. **AI hoort niets over accurijden.** De meetcontext noemt alleen start/stop
   (*"toerental bij stilstand naar 0 is normaal"*). 010C = 0 bij 50 km/h staat
   zonder uitleg in de data — en volgens punt 1 als mogelijk dode sensor.
6. **Hybride motoren blijven koud** (PHEV 37 °C, Corolla 42 °C na 15 min), dus
   bijna alles valt in *rijden koud* en de warme regels van `PLSamenhang`
   blijven *niet beoordeeld*. Juist gedrag; alleen `pidlane-rit.js` zegt erbij
   dat de motor moet meedraaien, het rapport niet.
7. **Versnellingsindicator op e-CVT/serieel.** `PLGear` leest het CVT-kenmerk
   van `PLKenmerk` niet. Met een al geleerd model (gedeeld model zonder VIN)
   toonde de Corolla op de snelweg *5*, en bij accurijden *N* terwijl de auto
   50 rijdt. Met een vers model leerde hij in deze rit niets.

**HERZIEN (zelfde dag, RDW nagemeten): een mild hybride is in het RDW géén
benzineauto.** De sim nam voor de Octavia e-TEC `brandstof: 'benzine'` aan. In
`8ys7-d773` staan Ford Puma mHEV, Octavia e-TEC, Suzuki Swift (12V, 1,4 kW!) en
Qashqai mHEV allemaal als *Benzine + Elektriciteit* met
`klasse_hybride_elektrisch_voertuig = NOVC-HEV` — net als Corolla, Jazz e:HEV
en Qashqai e-Power. `normBrandstof()` maakt daar `hybride` van, dus de app
behandelt elke mild hybride nu als volhybride (AI-regel, lampje *Hybride accu*,
015B). Punt 2 hierboven is daarmee erger dan gemeld. Wat ze wél scheidt is
`netto_max_vermogen_elektrisch` in dezelfde rij (steekproef 2020+, meest
voorkomend): Swift 1,9–2,2 kW, Puma 8,7–9 kW, Octavia/Golf mHEV 9,4–13,5 kW,
Qashqai mHEV 3,6 kW, Niro HEV 32 kW, Clio E-Tech 36–51 kW, Corolla 53–83 kW,
Jazz e:HEV 80–90 kW, Qashqai e-Power 140 kW. OVC-HEV = plug-in.

**Niet te meten met generieke OBD**: boost (motor + e-motor samen) en regen.
PID 019A (hybride accuspanning/-stroom) is op internet niet met formule te
bevestigen; het blijft een fabrikant-DID en dus een ritvraag.


## 06-11-2026 — Aangevinkt en toch niet aan; Grondig zonder venster

**Gemeld uit het gebruik**: sensoren aanvinken in Mijn voertuigen → Sensoren
maakte ze niet beschikbaar in de keuzelijst, en de wizardknop Grondig opende
"geen venster dat je kunt zien".

**Aanvinken.** `pasSelectieToe()` liep alleen vanuit `herkenAuto()`, en die
stopte meteen zonder `vehicleInfo.vin`. Een auto die zijn VIN niet geeft kreeg
de selectie dus nooit, terwijl `gearKoppel()` de eigen PIDs wél op het actieve
voertuig zette: ze stonden in de lijst, maar uit. Nu doet `selectieZonderVin()`
dat na "Verbinding compleet". Een VIN die níét herkend wordt (`_st.onbekend`)
blijft een andere auto en krijgt niets — die rem van 28-09 staat nog.
`bproef-garage.js` 4f toetste de koppeling via `PLEigen.zet()` rechtstreeks,
dus het pad van bewaren naar aanzetten was nooit samen getoetst.

**Grondig.** `_grondig()` opende het tabblad Sensoren en startte na 400 ms
`_pzStart()`. Sinds de drie subtabbladen (01-11) staat de zoekronde onder
Zoeken, en het tabblad opende op Mijn sensoren: de ronde liep, onzichtbaar.
Was de stand er na 400 ms nog niet, dan was er geen `_st.sens` en startte er
niets. `openSensoren(sub)` geeft het subtabblad nu mee aan `sensState()`, en
de wizard wacht tot het tabblad er is.

## 06-11-2026 — 321 V uit een sensor van 5 V: het OBDb-bereik keurt nu ook met eenheid

**Gevonden** bij een simulatorrun van de CX-5. Grondig bood `22038E`
(*Evaporative vapor pressure sensor voltage*) aan met 321,7 V, en de wizard
vinkte hem vooraf aan. OBDb geeft `len 16, sign, div 5.0048876, max 5,
volts`. Uit `06 4A` (1610) komt zo 321,7 V. OBDb's eigen testgevallen
verwachten bij elk antwoord (ruw 1569–2845) precies 5: hun decoder kapt af
op `max`, dus de schaal is fout en hun test merkt het niet. Op de echte auto
is de code nooit gemeten: hij stond in geen registratie en in geen logregel.

**Online.** Dezelfde code bij Ford is gecorrigeerd naar ÷1000 (OBDb
Ford-Mustang #428, 02-10-2026). Voor de CX-5 is ×5/4096 voorgesteld
(Mazda-CX-5 #1036), *"best fit, not documented"*, en die PR is ongemerged
gesloten. Een Mazda-servicebulletin noemt 2,5–3,6 V als normale spanning
voor de tankdrukopnemer. Welke schaal klopt, weten we dus niet. De app
kiest er ook geen.

**Waarom de keuring hem doorliet.** `plausibel()` staat voor V 0…1000 toe,
voor hoogvoltaccu's. Het OBDb-bereik gebruikte hij alleen zonder eenheid
(besluit d).

**Nu.** `obdbKandidaten()` geeft het bereik van OBDb mee als `obdbMax`/
`obdbMin`, alleen voor de keuring, niet als schaal en niet opgeslagen.
`plausibel()` vindt een waarde daarbuiten vreemd. Twee uitzonderingen,
allebei uit de vloot:
- **Na een omrekening** (°F, mijl, mV, en kPa naar bar volgens de voorkeur
  van de klant) hoort het bereik bij een andere eenheid: dan niet.
- **`max 1` telt niet.** Dat is in OBDb het bereik van een aan/uit-signaal,
  en bij een eenheid een plaatshouder: de Golf `2218B6` (de km-stand bij de
  laatste activering) gaf zo 114 633 km tegen "max 1", en die waarde klopt.

**Gemeten** (`--alle`): de vloot blijft op 98,8 %. Vijf codes vallen er nu
uit die nooit klopten: CX-5 22038E (321 V), Mini 224015 (185 °C inlaatlucht
tegen max 150: een ontbrekende offset), Mini 22D129 en Audi 227029 (`FFFF`,
geen waarde), plus 2211F0, 221001 en 221004, die al vreemd waren. De vloer
van de CX-5 gaat van 97 naar 96 %, die van de Mini van 98 naar 96 %.

## 05-11-2026 — Besluit d deel 2: standen zijn data, 96,6 → 98,8 % (#670)

**Wat erbij kwam.** Standen zijn in OBDb meestal één bit (`bix`/`len 1`,
eenheid `offon`, `noyes`, `scalar`) of een `map`. De formuletaal kreeg
daarvoor `[b:n]`: n bits (1…32) vanaf bit b, geteld zoals OBDb `bix` telt —
bit 0 is de hoogste bit van A, bit 8 die van B. Nagemeten tegen een
testgeval van OBDb zelf (MG-ZS-EV `781.789.22B048`): de bytes 01, 03, 06 en 10
geven met `[6:1]` en `[7:1]` precies de verwachte IS_CHARGING en IS_DCFC.
`obdbFormule()` geeft een bitveld voor alles wat niet op hele bytes valt; een
halve byte met eenheid (`[4:4] %`) komt daardoor ook mee. Met `blsb` of
`sign` bij een vreemde breedte: geen formule.

**De keuring.** Een stand draagt `standen` ({ waarde: tekst }): de woorden
voor aan/uit en ja/nee, de beschrijving van OBDb bij een `map`.
`plausibel()` keurt op die lijst — bij de versnellingen 1/2/4 is 3 vreemd,
ook al ligt hij binnen het bereik. Bij gelijke waarde wint binnen een
commando eerst een eenheid, dan een kaal getal, dan een stand. De Worker
(`kpEigenPid`) bewaart `standen` bij het voertuig en keurt `[b:n]` met
dezelfde grenzen als de app.

**Wat er eerst níét gebouwd was, en dezelfde dag erbij kwam.** Eerst
stond hier dat de meter een stand als getal toonde, dat `kp_pid_bib` geen
kolom had voor `standen` (en ook niet voor `min`/`max`), en dat de
volgorde van "yesno" en "onoff" een aanname was. Nu:
- `fv()` vraagt eerst `standTekst()`: een waarde uit de lijst wordt het
  woord, een waarde erbuiten blijft een getal. Visueel doet hetzelfde,
  maar alleen zonder eigen weergave (die rekent om, en dan klopt de lijst
  niet meer).
- `kp_pid_bib` kreeg `bereik_min`, `bereik_max` en `standen` (JSON).
  `pidbib_lijst` geeft ze terug als `min`/`max`/`standen`, en de garage
  neemt ze via `bibExtra()` over, langs Grondig en langs de bibliotheek.
  Daarvóór kwam ook een getal zonder eenheid uit de bibliotheek zonder
  bereik terug.
- **De volgorde: het eerste woord is 0, en dat klopt.** In de eigen
  J1979-testdata van OBDb (`OBDb/.schemas`, `saej1979.json`) staan de
  "incomplete"-bits van 0101 byte B (bix 9–11, CCM/FUEL/MIS_RDY) als
  `yesno`, en de "available"-bits ernaast (bix 13–15) als `noyes`. Volgens
  J1979 is daar 1 "niet klaar", en hier 1 "ondersteund". **Wat dat níét
  oplost:** repo's gebruiken het los. Bij MG-ZS-EV staat "Is charging" als
  `yesno`, en de testgevallen geven alleen de ruwe 0/1. Daar zegt de meter
  dan "nee" bij 1. Dat is een fout in OBDb, en het is een vraag voor een
  rit met een MG.

**Gemeten.** `bproef-dekking.js --alle`: 98,8 %, 39/40 ≥ 90 %. Aygo 77 → 98,
Leaf 77 → 97. Tiguan 87 → 88: daar zit het gat niet in standen maar in 31
weigeringen en 27 codes die niet na te bouwen zijn. Geen enkele stand kwam
als "vreemd" uit de meting.
## 05-11-2026 — Visthema: een herbouw gooide de open themastrook weg (#657)

`bproef-visthema` brak in CI af met "niet gevonden na 3 s:
.vt-keus[data-thema=…]": op #680 met chroom, op `main` na #684 met
standaard. De strook staat in `.vis`, en `PLVisueel.bouw()` vervangt
`innerHTML`. Een herbouw terwijl de strook open stond (nieuwe sensor, de
demo die opstart) gooide hem dus weg. Op een belaste runner valt zo'n
herbouw midden in de proef. Voor de gebruiker sloot de strook vanzelf.

Nu onthoudt `PLVisThema` dat de strook open staat (`_st.strook`), en `pas()`
(die na elke opbouw draait) zet hem terug. `uit()` wist de vlag, en
`PLVisueel.stop()` roept `uit()` aan, dus de strook komt niet terug in een
weergave die je verlaten hebt. De proef bouwt nu zelf om terwijl de strook
open is. Zonder de terugzet-regel breekt hij af met de fout uit CI.

Wat er onder het oude blok hieronder stond ("niet onderzocht") is daarmee
achterhaald.

## 05-11-2026 — Hyperlane: het midden-knopje wachtte op de volgende frame (#657)

`bproef-hyperlane` viel drie keer om in CI (op PR #656, #680 en #684),
altijd met "Slim → Slim → versnelling → Slim": de keuze stond al in
`pl_hl_midden`, maar het knopje zei het nog niet. `wissel()` zette alleen
de toestand. De tekst kwam pas in de eerstvolgende `requestAnimationFrame`,
en in een belaste of verborgen tab kan die seconden uitblijven. #657 had de
wachttijd van de proef naar 6 s gezet: dat verplaatste de grens, maar de
oorzaak bleef. Nu zet de tik het label zelf, en de proef leest het meteen na
de klik. Zonder die regel is hij ook lokaal rood (`plmutate.sh`).

`bproef-visthema` (`.vt-keus[data-thema="chroom"]` niet gevonden na 3 s)
viel één keer om, op #680, en niet op #684. Dat is niet onderzocht.

## 05-11-2026 — Meetproeven nagelezen: drie opstelfouten (#650)

De uitkomsten van 28-10 t/m 04-11 in `opdracht_uitkomsten` (id 27–56)
nagelezen, per opdracht. Drie gaven telkens een bevinding die niets over
de auto zei:

- **#594, `010D aantal` ≥ 300.** Zes keer 211–237. `PLRit` telt hoogstens
  één monster per tik van 5 s (`TIK = 5000`), dus een opdracht van 20
  minuten haalt er hoogstens 240. In #650 stond al "dat is de venstergrootte
  en geen fout", en toch bleef de proef rood. Nu ≥ 180, driekwart van de
  tikken.
- **#463, helling ≥ 10 s.** Vier keer 0 op een rit zonder helling. Dat zegt
  iets over de route en niets over de meting, dus het is nu een voorwaarde.
  Zonder helling wordt het "nog niet" in plaats van een bevinding.
- **#537, genoeg monsters in de trimkaart.** `onderzoek-kaart-deel-n` = 0
  als je niet tussen 1800 en 3200 tpm reed. Hetzelfde verhaal: het zijn nu
  voorwaarden, en de proeven zijn de afwijking en de scanduur.

**Wat bleef staan, en waarom.** `toestand-gat-s` 19–40 (#594) is de opstart
(#650 punt 1) en blijft rood tot de toeschouwer daar gerepareerd is. Dat is
een fout in de app, niet in de proef. `verbind-st-stappen` 2–4 is #509, en
dat is echt. Wielslip 5,4–5,9 % is #669. `berekend-buiten` 26/70 is #650
punt 2.

Het UPDATE-bestand is `meetproeven/650-opstelling.sql`. De keuring vervalt
daarbij vanzelf, dus keur de drie daarna opnieuw in de meetkamer.

## 05-11-2026 — Besluit d: getallen zonder eenheid zijn data, 90,7 → 96,6 % (#670)

**Het besluit (eigenaar, 05-11-2026).** Van 1871 fabriekscodes in de
noemer hadden er 502 geen eenheid: 65 standen (aan/uit, ja/nee), 24
keuzelijsten, 345 getallen (misfire- en kloptellers per cilinder, lambda,
overbrenging) en 92 met een onbekende eenheid of een ruwe waarde. Gekozen:
standen en getallen worden data, onbekend en ruw gaan uit de noemer.

**Deze stap: de getallen.** `obdbKandidaten()` neemt `scalar` aan als
kaal getal, met `min`/`max` uit OBDb. `plausibel()` keurt erop, en de meter
krijgt er zijn schaal van. Bij gelijke waarde wint binnen een commando het
signaal mét eenheid. `OBDB_RUW` (raw, first byte, byte) gaat eruit, en de
generator houdt dezelfde regel aan voor de noemer (`betekent()`,
test-nepvloot bewaakt dat ze gelijk blijven). Noemer 1892 → 1703.

**Wat de keuring níét zegt.** Bij `scalar len8` is het bereik van OBDb
vaak het theoretische 0…255. Dan keurt het alleen op een verkeerde breedte,
niet op betekenis: een misfireteller van 37 en een van 0 zijn allebei
"plausibel". Dat is een vraag voor een rit.

**Wat er nog openstaat.** De standen (aan/uit, ja/nee, keuzelijst) zijn
meestal losse bits of een tabel (`map`). Daarvoor heeft de formuletaal nog
niets; dat raakt de keuring in de Worker net als S16( ), en wordt een eigen
stap. Onder de wens blijven Tiguan (87), Aygo (77) en Leaf (77).

: F1 is alleen het antwoordbyte van 6F1

In #672 nam `obdbExt()` zonder `tst` het antwoordbyte F1 aan, de tester bij
BMW. Een Toyota op 750 met `eax 2A` en zonder `tst` (Corolla 2115) antwoordt
echter met 2A: `7582A10…`. De app bood hem aan als `750:2A>758`, en het
antwoord kwam nooit door. Zonder `tst` geldt F1 nu alleen op 6F1. Gevonden
toen de generator voor alle 40 auto's opnieuw draaide en de Corolla-code van
"adressering" naar "simulatie" schoof.

## 05-11-2026 — Voorselectie op rol: banden, laadregeling, wielen (#675)

**Eén fout, drie plekken.** `PLPidZoek.voorkeus()` vinkte alleen de groep
weergave aan. Drie onderdelen lezen eigen PIDs echter op hun rol en zien
alleen wat opgenomen is: `laadCodes()` (laadregeling, accutest, watchers),
`wielCodes()` (slip, bandomtrek) en het bandenvenster (`bandRol`). Op de
nagebouwde CX-5 bleven na de wizard acht banden, vier wielen, de gevraagde
laadspanning en de acculeeftijd liggen. Ze gaven allemaal een geldige
waarde. #675 noemde alleen de laadregeling; `bproef-wizard.js` liet de
andere twee zien zodra hij op rol ging toetsen.

**Waarom de banden buiten de plekken vallen.** `eigenControleer()` zet een
band altijd op verzoek (#396): niet in de pollus, alleen bij het
bandenvenster en Slim visueel. Hij kost dus geen plek van de twintig. Wielen
tellen wel mee en komen alleen als set van vier, want `wielCodes()` geeft
anders `null`. Per laadrol één code, omdat `laadCodes()` de eerste neemt.

**Het tempo bij het opnemen.** Een acculeeftijd ging op 2 s de bus op. Hij
krijgt nu `minuut`, een accutemperatuur `traag`. De rest houdt de standaard.



**Waarom een eigen proef.** `bproef-dekking.js` meet de dekking, maar roept
`zoekObdb()` en `PLPidZoek.zoek()` zelf aan. Of de knop Grondig in de wizard
hetzelfde doet (de bron, de keuze, het bewaren en dat de pollus het daarna
vraagt) toetste niemand. Op de CX-5 en de Golf klopt de keten: obdb_bestand en
obdb_steun met model en bouwjaar, geen AI, ≤ 20 aangevinkt, alles bewaard,
aan, op 2 s, en binnen 12 s gevraagd met een waarde.

**Vals alarm onderweg.** Zonder `vin_pseudo` bij het voertuig geldt de auto
als onbekend. `_sensBewaar()` past de selectie dan niet toe (er is geen
`versnellingsVoertuig()`), dus niets staat aan tot een nieuwe verbinding.
Dat is zo bedoeld: de stap "Leer de auto" legt die koppeling. De proef
koppelt nu zoals die stap.

**Gevonden: #675.** De laadregeling leest alleen opgenomen eigen PIDs, maar
de wizard vinkt "Commanded generator voltage" niet aan: `SENS_ANALYSE`
noemt `commanded` een regelsignaal, en `voorkeus()` kiest alleen uit
weergave. Twee rangordes (`obdbWaarde` en `sensSoort`) spreken elkaar daar
tegen.

**Gemeten, geen bevinding.** Met 20 eigen VAG-codes (tx>rx: per code ATSH,
ATCRA en flow control heen en terug) haalt het toerental op de Golf de
helft van zijn interval: 13× in 12 s bij 439 ms. Op de CX-5, met 9 codes,
is dat 29× bij 316 ms. De proef eist een derde. Op een echte BT-adapter is
een AT-commando trager dan in de nepauto; dat is een vraag voor een rit.

## 05-11-2026 — #616 rest: wat deze sessie NO DATA gaf houdt de preset tegen

**Waarom de spooks na Snel er stonden.** Op de Leaf geeft 0100 drie keer NO
DATA. `plLeesSteunbitmap()` gelooft dat op 0100 niet (een trage ECU zegt ook
NO DATA) en noemt het blok onleesbaar; `plMeetBlok()` vraagt dan de 31 PIDs
los — allemaal NO DATA. 0140 is door niemand aangekondigd en krijgt 'nee'.
Beide uitkomsten werden weggegooid: er kwam geen steunbitwoord, dus
`ecuSteunt()` bleef `null` en de preset nam alles aan.

**Wat er nu is: `_steunNee`, en bewust geen steunbitwoord.** Een woord 0 voor
zo'n blok zou `profielTegenSteunbits()` laten verwijderen: één NO DATA van
een trage ECU kost dan een opgeslagen sensor. `_steunNee` raakt alleen
`magToevoegen()`, en dus alleen de preset. Een steunbit wint ervan (de ECU
zegt het zelf), een echt antwoord voegt een PID via de andere paden toe
zoals altijd. Alleen een kale NO DATA telt: leeg, ERROR of STOPPED is geen
meting.

**Gemeten.** Leaf: na Snel 11 → 0 spook-PIDs; `bproef-dekking.js` maakt een
spook na Snel nu FOUT (was LET OP), en de Leaf staat in de standaardkeuze.

: Mini 44 → 87, BMW 73 → 93 %, vloot 89,2 → 90,7 % (#670)

**Wat `e=` is.** BMW vraagt elke ECU op dezelfde kop `6F1`; het eerste
databyte zegt welke (12 = DME, 60 = kombi). Het antwoord komt van `6xx` met
`F1` (de tester) als eerste byte: `612 F1 10 0F 62 40 0B …` in de OBDb-
testgevallen. In de app heet dat `6F1:12>612`. ELM: `ATSH6F1`, `ATCEA12`,
`ATCRA612`, flow control `ATFCSH6F1` + `ATFCSD12300000`, terug met `ATCEA`.

**AANNAMES, een vraag voor een rit met een BMW of Mini.**
- Dat ATCEA bij een ELM vóór 2.2 ook antwoorden met `F1` voorop aanneemt
  (pas 2.2 heeft ATCER om dat byte te kiezen) en het eraf haalt.
- Dat de ELM het adresbyte in FCSM1 níét zelf voor de flow control zet; de
  app zet het in ATFCSD. Is het andersom, dan breekt elk antwoord langer
  dan zes bytes af — korte antwoorden komen dan wel.
De nepauto gedraagt zich zo (test-nepauto 10); de proef bewijst dus de
keten, niet de adapter.

**Niet aangeboden: Toyota `e=2A,ta=2A`.** Daar draagt het antwoord `2A` en
niet `F1`; dat vraagt ATCER. Vijf bandencodes op de Corolla, één op de RAV4.

**Wat er bij de Mini nog mist** is geen adressering: 13 codes zonder
eenheid (lambda als verhouding, versnelling, standen) — de vraag van optie d.
De Mini-bron in OBDb schoof op van a375413 naar 25e5438 bij het opnieuw
genereren; wat de auto aanbiedt bleef gelijk (47 mode 01, 59 fabriekscodes).

## 05-11-2026 — VAG 29-bit (FC00): ID.3 21 → 91,8 %, vloot 87,4 → 89,2 % (#670)

**Wat FC00 is.** OBDb schrijft de UDS-adressering van VAG (MEB, deels MQB)
als `hdr: "FC00"`, `pri: "17"`, `tst: "76"`, `rax: "FE0076"`, en in
`command_support` als `FC00.FE0076.220335|ta=76,c=17`. Samen: vraag op
29-bit `17FC0076`, antwoord van `17FE0076` (de testgevallen bevestigen dat:
`17FE0076056203350000`). De app kent het nu als `17FC0076>17FE0076`; de
generator nam `pri`/`tst` niet over en telde ze als adressering.

**Waarom ATCP en geen ATSH van acht.** De prioriteit is 17, niet de
standaard 18. Een ELM 1.x neemt ATSH alleen met drie of zes tekens; ATCP
bestaat er wel. Dus `ATCP17`, `ATSHFC0076`, `ATCRA17FE0076`, flow control op
`17FC0076`, en terug met `ATCP18`. AANNAME: dat een kloon ATCP echt toepast
en niet alleen OK zegt; de nepauto doet het wel (test-nepauto 9). Dat is een
vraag voor een rit met een ID.3, niet voor de proef.

**Wat FC00 zonder `ta=`/`c=` is.** Twee ID.3-codes (`FE007B|fc=1`) hebben
geen prioriteit of doeladres in OBDb. Die tellen als adressering en worden
niet gegokt: een verkeerde prioriteit is een vraag die niemand hoort.

**Wat nog openstaat.**
- **Een 11-bit VAG (A3, Tiguan, proto 6).** De A3 2019 heeft 268
  FC00-regels in `command_support`, maar zonder signaalnaam, dus niet in de
  noemer. Op een 11-bit bus komt een 29-bit vraag niet aan: de app zou
  moeten omschakelen naar protocol 7 (of B). Dat raakt de protocol-
  vergrendeling in `pidlane-bt.js` en is een eigen stap. Tot dan geeft zo'n
  vraag NO DATA, net als de bestaande 18DAxxF1-route op een 11-bit bus.
- **"vreemd" op de ID.3**: 221E36/38/39 zijn HV-spanningen (386 V) die
  `plausibel()` op de naam als 12V-spanning leest. Niet onderzocht.

## 05-11-2026 — #616: de preset als aanname, OBDb als bewijs

**Herevaluatie van "onbekend telt als toegestaan".** Het besluit van 25-10
(zie hieronder bij #614–#617) stond op twee pijlers: de spook-PIDs kwamen uit
het verkeerde protocol, en vooraf meten zou de terugval nutteloos maken. De
eerste klopte voor de storingsproef, maar de nagebouwde vloot vond een auto
waar het zonder storing gebeurt: de Nissan Leaf heeft geen mode 01, dus geen
enkel steunbitblok, en kreeg elf PIDs. De tweede klopt nog steeds — daarom
blijft de preset, maar zijn toevoegingen zijn nu een aanname (`_presetAanname`)
die vervalt zodra de mode-01-lijst van OBDb voor model en bouwjaar er is.

**Wat blijft, wat OBDb ook zegt:** een steunbit (`ecuSteunt() === true`) en een
geldige waarde (`_pidHealth === 'ok'`). Een antwoord liegt niet; OBDb is één
auto per bouwjaar en kan een uitvoering missen.

**Wat nog openstaat.** Tussen het verbinden en de steunlijst staan de spooks
er nog (na Snel). Zonder account of zonder OBDb-model blijft het de oude gok.

## 05-11-2026 — Teken en eenheden: 83,8 → 87,4 % (#670)

**Waarom S16( ) en geen nieuw rekenteken.** Two's complement zit niet in
+ − × ÷ zonder een vergelijking, en een vergelijking in de formuletaal is een
deur naar meer. Een vaste functie met vier breedtes is te keuren in de Worker
(`kpEigenPid`, een regex) en in de app (`formule()`), en zegt wat hij doet.
Hij werkt op het ruwe getal; `obdbFormule()` zet hem dus vóór de factor. Een
oudere app kent `S` niet en laat zo'n code uit de bibliotheek vallen in
`eigenControleer()` — geen verkeerde waarde, alleen geen waarde.

**Wat er nog mist.** VAG verbeterde het meest (A3 44 → 81, Polo 50 → 73,
Tiguan 39 → 61). Onder de wens blijven vooral: ID.3 (21 %, `FC00`/`ta=`),
Civic (37 %), Mini (44 %) en BMW (73 %, `e=`), Leaf (68 %, #616). Eén
"vreemd" is OBDb zelf: de Zoe 223042 verwacht −14592,75 A in zijn eigen
testgeval; de app rekent hetzelfde en `plausibel()` keurt hem terecht af.

## 05-11-2026 — De steunlijst van het bouwjaar: 75,6 → 83,8 % (#670)

**Wat er veranderde in de app.** `obdb_steun` (Worker) haalt
`tests/test_cases/<jaar>/command_support.yaml`; `PLEigen.obdbSteun()` leest
hem, `obdbKandidaten()` houdt alleen wat dat jaar beantwoordde en laat dan de
kap van 60 los. `_pzStart` test naast de bibliotheek (hoogstens 100 rijen
uit `pidbib_lijst`) ook OBDb rechtstreeks. Zonder steunlijst (geen net, model
zonder testgevallen) blijft het de oude gok; een geldige lijst zonder
fabriekscodes betekent "niets proberen" (Fiat 500: 39 weigeringen weg).

**Wat er veranderde in de meting, en dus niet aan de app toe te schrijven.**
(1) PLNepAuto liet zonder ATCRA alleen 7E8–7EF door. Een ELM neemt na ATSH 720
ook 728 aan — AANNAME, met als steun dat de bandenspanning van de CX-5
(720 → 728) op de echte auto werkt terwijl `adresZet()` daar alleen ATSH
stuurt. Daardoor "weigerde" de CX-5 eerst al zijn banden. (2) Codes zonder
signaalnaam in OBDb (geen betekenis bekend) en codes zonder na te bouwen
antwoord tellen niet meer in de noemer; een adressering die de app niet kan
vragen telt wél. Golf: van 82 naar 54 in de noemer. Hoeveel van de 8,2
punten van de app komt en hoeveel van de meting, is niet apart gemeten.

**Wat er nog mist (noemer zonder simulatiegaten, 40 auto's).** Geen eenheid
(stand of schakelaar: `scalar`, `unknown`, `offon`, `noyes`) 461 — bewust geen
meetwaarde, en een vraag of dat "data" is. Adressering 281 (BMW/Mini `e=`,
VW `FC00`/`ta=`). Een teken (`sign`) 276: de formuletaal kent alleen
+ − × ÷, dus geen two's complement — dat raakt ook de keuring in de Worker.
Eenheden die `OBDB_EENHEID` niet kent (cm, mV, mA) 26.

## 05-11-2026 — De nagebouwde vloot en de eerste dekkingsmeting (#670)

**Waarom geen ritten maar OBDb.** De communicatie van veel ECU's staat online.
OBDb bewaart per model en bouwjaar niet alleen de signalset die de app al
haalt, maar ook `command_support.yaml` (wat een échte auto per ECU wel én niet
beantwoordde) en de ruwe antwoorden (`commands/*.yaml`, ISO-TP met kop). Dat
is genoeg om een auto na te bouwen tot op de fabriekscodes. De 21 profielen
in `nepauto-profielen.js` (22-10) kwamen uit dezelfde bron, maar met de hand
en zonder generator; die blijven staan voor `bproef-merken.js` en
`bproef-storing.js`, omdat er handwerk in zit (de Auris-opname, foutcodes,
de diesel). De nieuwe vloot staat apart in `nepvloot/`, buiten `public/`:
2,9 MB data hoort niet in wat de Worker uitserveert.

**De noemer.** "Wat de auto aanbiedt" = mode 01 uit `command_support` (zonder
de steunbit-PIDs) plus elke 21/22-code die daar onder een ECU staat, óók die
met een adressering die de app (nog) niet kan vragen (BMW `e=`, VW/Tesla
`FC00`, Volvo `D016`). Die tellen mee: de klant ziet ze ook niet.

**Eerste meting, 40 auto's.** Gemiddeld 75,6 % (Snel 69,3 %), 18 van 40 op of
boven 90 %. Mode 01 is 1701/1701: de discovery mist niets. Het verlies zit
volledig in de fabriekscodes: 319 van 1965.
- **1515 kwamen nooit als kandidaat.** `obdbKandidaten()` houdt er 60 over
  (2254 commando's vielen zo weg, over alle signalsets); 854 hebben een
  adressering die `obdbAdres()` niet aanbiedt; de rest heeft geen eenheid
  (stand of schakelaar) en is bewust geen meetwaarde.
- **1515 kandidaten weigerde de auto.** De 60 worden op waarde gekozen, niet
  op wat dít bouwjaar heeft: tijd op de bus zonder opbrengst.
- **11 "vreemd"**, o.a. 221044 bij de Golf (3003 °C) en km/h boven 350: de
  formule uit OBDb past niet op het echte antwoord. Niet onderzocht.

**#616 bevestigd, nu met een auto.** De Nissan Leaf heeft geen mode 01. De
merkpreset zet er toch elf PIDs in (010C, 010D, 0105, …): een spooklijst op
een EV. Staat in `BEKEND` van de proef.

**Twee vergissingen onderweg, in de proef en niet in de app.** (1) Bij
Renault antwoordt de motor-ECU alleen functioneel (DB33); de generator
hing die PIDs eerst aan de eerste ECU die een fabriekscode had (743). De
Clio leek daardoor op 26 % en kreeg 0114/010A als spook — dat was de
generator. (2) De nep-Worker vergeleek repo-namen hoofdlettergevoelig; de app
vraagt `FIAT-500`, `Renault-ZOE`, `MINI-Cooper`, en GitHub geeft daar
gewoon het bestand op (nagemeten: HTTP 200).

## 04-11-2026 — De setup-wizard: waarom zo en niet anders

**Waarom een eigen module en geen uitbreiding van `PLWizard`.** `pidlane-wizard.js`
is een vragenboom voor een diagnose (klacht → meetplan). De setup-wizard is
een volgorde van bestaande instellingen. Eén ding, één betekenis: twee rollen
in één module is hier al drie keer een bug geweest.

**Waarom de sleutel op de VIN staat en niet op het voertuig in Mijn voertuigen.**
Bij de eerste verbinding is er nog geen voertuig: dat ontstaat pas in de stap
Leer de auto. Een sleutel op het voertuig-id zou de wizard bij de volgende
verbinding opnieuw laten openen. De VIN blijft lokaal (`localStorage`, zoals
`pl_vinprof_`). Zonder VIN valt hij terug op het kenteken; verandert het
kenteken in de wizard, dan verhuist de stand mee.

**Zonder chassisnummer richt hij het actieve voertuig niet blind in.**
`PLGarage.inrichtVoertuig()` neemt het actieve voertuig alleen als zijn
kenteken dat van de verbinding is. Anders zou een tweede auto zonder VIN de
gegevens van de eerste overschrijven.

**Wat níét getoetst is.** De stroom met een echte ECU: of 01A6 bij de meeste
auto's iets geeft, of grondig zoeken in de wizard dezelfde uitkomst geeft als
vanuit het tabblad Sensoren, en of de leerritmelding na vijf minuten rijden
komt. Dat zijn vragen voor een rit (blok 5: "Setup-wizard").

## 02-11-2026 — De kanteling werd grijs bij een drempel: het was de oude snelheid

**Wat er gemeld werd.** "De kanteling gaat heel snel op grijs; hij vindt het
te veel, terwijl het gewoon een drempel of een hobbel is." Dat leek op #418
(08-10), maar die regel staat er nog en doet wat hij moet.

**Nagebouwd tegen de echte module**, met dezelfde vm-opzet als
`test-telemetrie.js`:
- Drempels en plateaus van 7–10 cm bij 15–40 km/h, ook schuin genomen, met
  naveren op 1,5 Hz, een houder die trilt (12 Hz, tot 60°/s) en een tablet
  zonder gyroscoop met tot ±8° ruis: **nooit grijs**. Een drempel draait de
  carrosserie heen en terug, en het vectorfilter van 500 ms middelt dat uit.
- Een telefoon op schoot: 97% grijs, zoals het hoort.
- Hard remmen (5 m/s², 3 s) of een lange bocht terwijl 010D ouder is dan 2 s:
  **3,5 tot 6 s grijs**, met als reden `verschoven`. Zonder verse snelheid
  trekt `zwaarte()` de versnelling niet af, en dan lijkt 0,5 g remmen een
  telefoon die 19° voorover staat. Vlak voor een drempel rem je, en op een
  volle bus (zeker met de cockpit van Hyperlane erbij) is 010D ouder dan 2 s
  geen uitzondering.

**Wat er veranderd is.** `verschoven` telt pas als hij 2 s aanhoudt
(`HOUDER.verschovenMs`). De dwarsversnelling (snelheid × gieren) gebruikt
een snelheid tot 10 s oud (`SNEL_DWARS_MS`); de lengteversnelling blijft
2 s, want een afgeleide van een oude snelheid zegt niets. Een telefoon op
schoot of in een vakje blijft verschoven en wordt dus nog weggezet, alleen
2 s later.

**Wat nog niet bewezen is.** De simulatie wijst naar de oude snelheid, maar
uit een echte rit is dat niet gemeten. Daarom telt `stats().houder` nu per
reden hoe lang hij niet vast was, met de grootste afwijking en de oudste
snelheid. Blok 5 zet dat in het verslag. Is het na de volgende rit nog
steeds vaak grijs, dan zegt die regel waar het zit.

## 02-11-2026 — "ENGINE OI… °C" in de strook van Hyperlane

Gezien op een screenshot van een tablet: de middelste tegel heette "ENGINE
OI… °C", over twee regels. Het was een met de hand gekozen eigen sensor op
de plek Belasting (stand Eco). `kortVan()` nam de eerste negen tekens van de
eigen naam. Dat werkte voor Nederlandse namen, maar bij een Engelse naam
bleven precies de woorden over die de plek en de eenheid al zeiden ("Engine",
°C). Nu haalt `kortVan()` eerst motor/engine en temperatuur weg en vertaalt
hij de gangbare Engelse woorden. Past het label dan nog niet, dan blijft
alleen het eerste woord staan. Meegenomen in de cockpit-PR, op verzoek.

## 02-11-2026 — De waakronde las "geen waarde" als "fysiek onmogelijk"

**Uit de auto (Mazda CX-5):** Brandstofraildruk (016D) stond oranje in de
waakronde — "— MPa, buiten fysiek bereik, 3 van 3 metingen" — terwijl de
PID uit de selectie stond. Dat laatste is zo bedoeld (de waakronde loopt
juist langs wat níet aangevinkt is); het oordeel was fout.

**De conclusie die niet klopte.** `beoordeel()` zei: kwam er een antwoord
binnen en gaf `parsePID()` null, "dan kan dat alleen doordat laag 1 hem als
fysiek onmogelijk afkeurde". Er zijn nog twee wegen naar null: een regelblok
als 016D zegt in byte A wat erin zit, en met dat bit uit geeft de parser
bewust null; en een meerframe-antwoord dat onvolledig binnenkomt geeft te
weinig bytes (NaN). `test-waakronde.js` bevestigde de fout zelfs: "0 V
boordspanning" was `'414200'` — één databyte voor een PID van twee, dus een
half antwoord dat toevallig "let" gaf.

**Wat het werd:** `ruweWaarde()` leest de waarde zonder laag 1. Geen getal =
`stil` ("antwoord zonder waarde"), wél een getal dat laag 1 afkeurt = `let`.
De toets gebruikt nu `'41420000'` voor 0 V en houdt het halve antwoord als
eigen geval.

**Open:** de parser van 016D kijkt naar bit 0 van byte A en leest dan D–E.
Of bit 0 bij de *gemeten* raildruk hoort of bij de *gevraagde*, is niet
nagemeten tegen J1979; op deze CX-5 kwam er eerder 7,99 MPa uit, dus soms
staat het bit aan. Een testrunverslag met de ruwe bytes van 016D beslist het.

## 31-10-2026 — De versnelling liep 2–3 s achter de schakeling aan

**Uit de auto:** "hij staat al 2 seconden in de vier en zegt nog drie".
Drie filters na elkaar: (1) `_stabiel()` in PLGear eist dat álle paren in
het venster van ~1,2 s binnen 3% liggen, dus de paren van de oude
versnelling moesten er eerst uit; (2) `wisselMs` 450 ms; (3) `gearRustig()`
in Hyperlane nog eens 0,6 s. Nagebouwd in `test-gear.js` (3 → 4, koppeling
0,5 s in en 0,3 s slip): 1400 ms in PLGear, plus de 0,6 s van Hyperlane.

**Wat het werd:** het venster blijft voor het leren; voor het cijfer tellen
de laatste twee verse paren als ze binnen 3% van elkaar en ±4% van een
versnelling liggen (600 ms in dezelfde proef). Onder `neutraalRpm` niet:
met de koppeling in zakt het toerental naar stationair, en dan kan de
verhouding een tijd op een hogere versnelling vallen — dat is de tegenproef.
Het tweede filter in Hyperlane is weg; één ding, één betekenis.

**De lampjes zag je niet.** `leds()` begon op 70% van de rode streep; bij
gewoon rijden kom je daar nooit. Ze lopen nu naar het punt waarop CA11
opschakelen aanraadt (`PLBerekend.schakelPunt()`, getoetst tegen
`schakelAdvies()` zelf), of bij hard werk naar 90% van de rode streep.
De flits over de rand blijft voor de begrenzer. Toerental en snelheid hadden
al voorrang (`ANKERS` in `pidlane-visueel.js`, 120 ms): daar zat het niet.

---

## 31-10-2026 — De remsensoren stonden onder een andere modelsleutel

**Gemeten** (D1, alleen gelezen): `kp_pid_bib` heeft `222B0D` @760
"Rempedaal positie" (%) en `22280A` @7E0 "Remvloeistofdruk" (bar), bron
`online`, 07-10-2026, allebei met een stem `werkt`, onder `mazda`/`cx5`. Van
de vijf Mazda-voertuigen heet er één `CX-5` en vier `MAZDA CX-5`; twee
hebben de codes nog in `eigen_pids`, drie niet.

**Waarom ze weg leken.** `kpModelSleutel()` nam het eerste woord van het
model. De handelsbenaming van het RDW draagt het merk ("MAZDA CX-5"), dus
de sleutel werd `mazda` en de bibliotheek van `cx5` bleef onzichtbaar. Zo
kwamen ook OBDb-kandidaten van hetzelfde model onder twee sleutels.
`obdbKoppel()` in de app haalde het merk er al af; de Worker niet.

**Wat het nu doet.** Het merk gaat er vooraf af, op letters en cijfers (niet
op woorden), zodat het voor elk merk werkt: LAND ROVER DISCOVERY → discovery,
LYNK & CO 01 → 01, MAZDA3 → 3. `kpModelAliassen()` leest de oude sleutel en
het merk zelf mee; er is niets verhuisd. Rijen onder `mazda`/`mazda` blijven
dus staan — opruimen kan later, als het nodig is.

## 31-10-2026 — De tankvraag op een helling

**Uit het gebruik.** Een stilstand op een helling of na een drempel gaf een
scheef peil, en met 5 metingen en 15 procentpunt was dat al "Getankt?". Erger:
de eerste stabiele stilstand werd het nieuwe anker, dus een helling naar
beneden maakte de volgende vlakke stop tot een sprong.

**Wat het nu doet.** Het anker is de mediaan van het rijden vlak vóór het
stoppen. Een sprong is eerst een kandidaat, en wordt pas een vraag als hij
over 10 metingen (waarvan 5 rijdend) en 90 s blijft staan. Daarna 45 min
rust. Of 90 s genoeg is op een lange helling, zegt pas een rit.

## 30-10-2026 — ATST klom aan de randen van contact uit, niet door Maps (#509)

**Gemeten** (D1, rit 30-10, CX-5): `ATST bijgestuurd` 0x16 → 0x19 om 11:09:33,
3 s vóór `Contact uit`; 0x19 → 0x32 om 11:10:53, 2 s na `antwoordt weer`;
0x32 → 0x64 om 11:26:26, 1 s vóór de volgende `Contact uit`. Op de achtergrond
stond de app pas om 11:35. Opdracht 41 gaf `verbind-st-stappen` 2 en 3.

**Waarom de bestaande terugzet niet ving.** `PLContact` neemt de busstand op
bij het eerste stille antwoord van een reeks, en elk antwoord mét data zet die
reeks op nul. Een uitlopende motor (194 tpm) antwoordt nog af en toe, dus de
laatste reeks — en daarmee de momentopname — begon pas ná de ATST-stap.
`stTerug` zette dus terug naar een stand die al bijgestuurd was.

**Wat het nu doet.** `PLVerbind` houdt zelf een stappenlog bij en draait bij
het begin van een stilte terug wat in de 10 s ervoor gezet werd. Na de
stilte telt hij 15 s niet. Het vermoeden over Google Maps uit #509 is
hiermee niet weerlegd, maar het speelde op deze rit niet mee.

---

## 30-10-2026 — Kaart en inleren gemeten tegen de nepauto (#648)

**Wat er misging.** Het inleren startte een vaste 20 s na de eerste
`buildDiscoveredPIDList()`. Op een trage auto is de gezondheidscheck dan nog
bezig, en liepen twee zware rondes tegelijk de bus op. `bproef-kaart.js` bouwt
dat na (60 ms per commando): het inleren begon 3,9 s vóór het einde van de
check. Nu telt `PLRemote` de zoekronde en de gezondheidscheck in hun wrappers,
en wacht het inleren tot beide klaar zijn (`inleerBusVrij()`, elke 5 s
opnieuw, hoogstens 5 min).

**Gemeten op de nepauto `golf16`** (VW Golf, CAN 11-bit). De busduur is
opgeteld uit de antwoordtijden van de nepauto; het is geen meting op een
echte bus.

| stap | commando's | NO DATA | ≈ bus |
|---|---|---|---|
| foutcodes en zelftests | 22 | 4 | 0,7 s |
| mode 06 | 3 | 3 | 0,2 s |
| diep zoeken | 275 | 171 | 15,5 s |
| gezondheidscheck (ter vergelijking) | 91 | 0 | 1,7 s |

Diep zoeken is het zware deel: twee derde van zijn vragen krijgt NO DATA.
Antwoordt een echte ECU traag of helemaal niet (time-out 800 ms per PID in de
sweep), dan kan dat naar ruim een minuut gaan. Tijdens de kaart was het
grootste gat in de live data naar de expert 2,8 s, en na de kaart liep de
meetronde weer. De expert ziet tijdens de kaart "kaart bezig" in plaats van
het alarm. Wat een echte bus onder die belasting doet, blijft #648.

## 29-10-2026 — De vaste expert: waarom een koppelcode en een eigen akkoord (#646)

**Waarom geen inlognaam.** De klant had de inlognaam van de expert kunnen
typen, maar dat is de helft van diens inloggegevens. De expert maakt nu een
code van één keer, en de klant ziet alleen de naam van de expert.

**Waarom de expert zijn eigen sessie laat zien.** De meekijkcode is van
iedereen die hem hoort. Volledige toegang hangt daarom niet aan de code, maar
aan de ondertekende sessie van de expert (`identiteit {token}`), die de Durable
Object zelf controleert met `SESSION_SECRET`. Zo krijgt een ander die de code
krijgt nooit de vaste toegang. Het token gaat over de open WebSocket en niet
in de URL, zodat het niet in de toegangslogs terechtkomt.

**Waarom een eigen akkoord en geen nieuwe versie van Mijn voertuigen.** De
verwerking verandert alleen voor wie koppelt. Een nieuwe `KP_AKKOORD_VERSIE`
had elke klant opnieuw laten akkoorden voor iets wat hij niet gebruikt. De
koppeling bewaart de versie van de tekst (`tekst_versie`); verandert die
tekst, dan krijgt hij een nieuwe `KP_EXPERT_VERSIE`.

**Inleren alleen lokaal.** De inleerlijst (`pl_ingeleerd`) staat op het
toestel, met als sleutel per auto de WMI plus merk, model en jaar, en nooit de
VIN (§7). Is hij gewist, dan wordt de auto één keer te veel ingeleerd; dat is
alleen tijd.

## 29-10-2026 — Expert op afstand: de eerste opening gaf een lege auto (#645)

**Wat er misging.** Een klant die de app voor het eerst opent en meteen de
expert belt, heeft nog geen foutcodescan, geen mode 06 en geen rapport. Op de
werkplek stond dan *"Geen foutcodes, gezakte zelftests of zieke sensoren
gemeld"*: een lege auto werd als gezonde auto gelezen. De snelle scan
automatisch starten bij het delen was eerder (juli) teruggedraaid, omdat de
volle survey de bus de eerste minuut platlegde. De snelle scan (foutcodecheck
+ mode 06) is veel lichter, en draait nu pas als de eerste expert binnenkomt.

**Drie gaten in de overdracht, gevonden bij het nalopen.**
1. `PLFoutcodes.scan()` zet `dtcCodes` niet. De nieuwe check (pending,
   permanent, gereedheid, freeze frame, km sinds wissen) ging dus nooit naar de
   expert: die zag "geen foutcodes" na een geslaagde check. Nu staat hij in
   `vstate.scan`, en bevestigd en permanent tellen in de voorkennis mee.
2. `applyVState` nam alleen `01xx` aan in `supportedPIDs`, en `request-poll`
   alleen 2-hex. Merkspecifieke PIDs (mode 21/22) en eigen PIDs vielen bij de
   expert weg. Hetzelfde patroon als #602 bij de opname.
3. De Durable Object gooide een vstate boven 32 KB stil weg. Met voorkennis
   erbij is die grens haalbaar (200 PIDs, 8 zwakke punten, 5 rapporttitels).
   Nu meldt de DO `vstate-rejected` terug, en `vstateBinnenGrens()` kort in
   tot 30 000 tekens en zegt wat eraf ging.

**De toestemming staat in de Worker, niet alleen in de app.** Een app-poort
alleen zou een expert met een aangepaste client niet tegenhouden. De tabel
staat twee keer (`verzoekNiveau()` in `worker.js` en in `pidlane-remote.js`),
en `test-toestemming.js` houdt ze gelijk. Een local van vóór 29-10 meldt geen
niveau (`meta.niveau` null). Die houdt het oude gedrag, anders zouden oude
APK's ineens geen opname meer kunnen.

## 29-10-2026 — Het onderzoeksrapport van een Mazda 5: vier datafouten en een dump

Een klant met twijfels over de dynamo kreeg een PDF die op vier plekken iets
anders zei dan de meting, en die eruitzag als een log.

- **"Accu vol" op 14,1 V.** De stap *Accu in rust* eist `motor_uit`, en
  `voorwaardeGehaald()` noemt een onleesbaar toerental "uit". De motor draaide
  al 5–15 minuten; de dynamo stond erop. Nu: boven `RUST_MAX_V` (13,2 V) geen
  oordeel over de accu maar een regel onder *Wat dit oordeel beperkt*. De
  voorwaarde zelf is niet veranderd: met contact aan en motor uit antwoorden
  sommige ECU's niet op 010C, en dan zou de stap nooit draaien.
- **Zestien zelftests "krap" met 0 ruw, grens 0–0.** De fix van 16-10 (een
  grens op het uiterste van het getal is geen grens) ving 0–65535, niet 0–0:
  min 0 telde als "geen ondergrens", max 0 als echte bovengrens, marge 0. Een
  test met waarde, min en max allemaal 0 heeft niet gedraaid; `leeg` zet hem
  op onzeker en `alsTekst` vat ze samen in één regel.
- **"Katalysator versleten — uitgesloten — krap binnen de grens".** Uitgesloten
  toonde `bewijs[0]`, en dat was toevallig bewijs vóór de fout. Nu het sterkste
  tegenbewijs.
- **`"` waar een minteken stond.** jsPDF's standaardletters kennen alleen
  WinAnsi; U+2212 wordt dan een ander teken, geen blokje. `_schoon()` haalde
  emoji weg maar liet de rest door. `plPdfTekst()` vertaalt wat betekenis
  draagt en laat de rest vallen, voor beide PDF-wegen.

Daarbovenop de vorm: `=== CONCLUSIE ===` stond letterlijk in courier in de PDF,
en "geen oorzaak gevonden" stond er zonder dat erbij stond dat de codes 0 km
eerder gewist waren. De keuring (`plKeurExport`) is de tweede lijn: de fouten
hierboven zijn bij de bron gerepareerd, maar de volgende datafout in een
rapport wordt nu een weigering met reden en geen PDF. Wat hij níét ziet: een
plausibel getal dat fout is (14,1 V als rustspanning). Dat blijft werk voor
de bron.


---





## 28-10-2026 (avond) — Slim visueel: knoppen over lampjes, Auto-tunnel, dubbele meters

Uit de auto, met vier schermafdrukken: de statusbalk lag staand over de
toerenring en het knopje Slim, ⛶ en 🎨 lagen in de gewone weergave midden
over de lampjes, het achtergrondknopje over een breed start/stop-lampje.
Elke weergave had een proef, maar die keken per weergave naar één ding; niets
keek of iets over iets anders lag. `bproef-lagen.js` loopt nu alle weergaven
af (staand, liggend, gewoon, volledig scherm) en meet ronde instrumenten als
cirkel. Het start/stop-lampje zit niet in de demo-auto, dus dat ene geval
vangt de proef niet; het knopje staat nu onder de lampjes in plaats van ernaast.

"Tunnel blijft actief bij selectie andere visual" was Auto die deed waarvoor
hij gebouwd was (stilstaand de tunnel), maar niet wat de knop zei. Auto is weg.

"Dubbele temp meters": de reserve van Temperatuur had 0167 en 0168 bovenaan.
Op de CX-5 is 0167 hetzelfde koelwater als 0105 — dezelfde meting twee keer,
onder een ander label. Een reserve moet een andere grootheid zijn.

## 28-10-2026 — Hyperlane: ACCELERATIE en REMMEN bij constant 80 km/h

Schermopname uit de auto: 80 km/h op 1700 toeren, en het hoofdgetal sprong
om de halve seconde tussen VERBRUIK NU, ACCELERATIE 0,4 g en REMMEN 0,4 g,
met het remlicht-rood erbij. `versnelling()` nam het verschil van twee
opeenvolgende snelheidsmetingen. 010D is een hele km/h en de bus levert met
een onregelmatige tussentijd: 1 km/h in 50 ms is 20 km/h/s, en de
afvlakking (de helft van de vorige) hield dat niet tegen.

`test-hyperlane.js` gaf alleen schone metingen op hele seconden. Nu: de
helling van een rechte lijn door de laatste 1,5 s (vanaf 0,6 s aan
metingen), met een toets op 10 Hz met afronding en wisselende tussentijd;
en ACCELERATIE met hysterese (aan vanaf 4, uit onder 2,5 km/h/s).
## 27-10-2026 (avond) — Hyperlane: een zelfgekozen sensor hield het oude label

Gemeld vanuit de auto: gas vervangen door de ontsteking, het getal
veranderde, "GAS %" bleef staan. `htmlHyper()` had vaste labeltekst
('KOELW °C', 'GAS %', 'ACCU V'), de tankregel vaste eenheden en de ringen
vaste schaal en eenheid; `ind.vervang` (naam, eenheid, schaal van de
gekozen sensor) werd wel gezet maar nergens gelezen. De andere profielen
lezen `x.naam`/`x.eenheid` wel. Erger dan het label: de lus rekende op de
rol, dus de ontstekingshoek telde als gaspedaal in de kleur en de 0–100.

`test-visprofiel.js` toetste de vervanging alleen in de indeling, niet in
de tekening; `test-hyperlane.js` alleen de standaardindeling. Nu: label en
eenheid van de plek, ringschaal van de sensor, en `zet(…, vervangen)` houdt
de waarde uit de logica. Toets met ontsteking op de gasplek; twee mutaties.
## 27-10-2026 (later) — Hyperlane: het scorebord kwam nooit

`ritBij()` had één klok voor alles. De bus geeft toeren en snelheid in losse
metingen; elke toerenmeting zette `r.t` op nu, waarna de snelheidsmeting een
gat van 0 s zag en geen kilometer optelde. De rit bleef op 0 km, en het
scorebord verschijnt pas na 0,3 km. Live gegaan met #630.

`test-hyperlane.js` stond groen omdat zijn rit toeren én snelheid in één
aanroep meegaf — een vorm die de app nooit gebruikt. Gezien bij het opnemen
van de showreel, die de PIDs net als de bus één voor één aanlevert. Nu heeft
de snelheid haar eigen tijdstempel (`tv`); de toets geeft ze los, en de
mutatie zet de ene klok terug.
## 27-10-2026 — Hyperlane: de 0–100-meting startte nooit

De eerste versie startte de klok bij een meting met snelheid onder 1 km/h
én gas boven 50%. Gevonden bij het opnemen van de showreel, die de PIDs net
als de bus 10 keer per seconde aanlevert: bij een echte launch gaan gas en
snelheid binnen een tiende van een seconde tegelijk omhoog, dus die meting
bestaat zelden. `test-hyperlane.js` stond groen omdat zijn rit een meting
"stil, 90% gas" bevatte — een geval dat de toets zelf had verzonnen.

Nu: de klok loopt vanaf de laatste meting in stilstand, als het gas binnen
2 s boven de helft is en je nog geen 40 rijdt. Tweede vondst uit dezelfde
opname: gewoon stevig wegrijden telde dan als launch en bleef dat tot de
volgende stop. Meer dan 1 s onder 30% gas breekt hem nu af; een
schakelmoment is korter. Beide staan als toets met een geval op 10 Hz, en
als mutatie in `plmutate.sh`.

## 27-10-2026 — instappen, starten, de rest gaat vanzelf (opstart en wekker)

Gevraagd: de klant stapt in, start, tikt op PidLane, en de rest gaat vanzelf.
Uitgezocht wat dat tegenhield:

- **Een automatische verbinding was altijd een hervatting.** `pidlane-theme.js`
  verbindt na het herstellen van de sessie met `hervat: 'herlaad'` — óók als de
  app 's ochtends opnieuw opent. Een hervatting slaat de check over
  (`PLNav.naVerbinding` werd alleen in de niet-hervat-tak aangeroepen) en
  neemt het vorige kenteken zonder te vragen: in een andere auto de verkeerde
  plaat. Opgelost met `PLOpstart.reden()`: na 15 min zonder motor is het een
  opstart. Waarom de motor en niet de verbinding: een adapter die permanent
  stroom heeft blijft verbonden terwijl de auto een nacht stilstaat.
- **De check was eenmalig** (02-10-2026: na één keer weer uit). Nu één keer per
  auto per dag; standaard blijft hij uit (besluit 27-10, de eigenaar).
- **Garagemodus hield "door naar Live" tegen**, en sinds dezelfde dag zetten
  bulk en waak de garagemodus aan. Een klant met die voorkeuren kwam dus nooit
  meer vanzelf op Live. Een opstart gaat er nu altijd door.
- **De wekker.** Een klassieke SPP-adapter (iCar Pro BT 3.0) meldt zich niet
  bij de telefoon; hij is pas "aanwezig" als de app al verbindt. Een
  CompanionDeviceManager-waarneming op zo'n adapter vuurt dus nooit. De
  handsfree van de auto verbindt wél vanzelf bij het starten, en een
  BLE-adapter adverteert. Daarom kiest de klant zelf in Androids keuzelijst.
  **Niet getoetst op een toestel**: of `onDeviceAppeared` voor een klassiek
  Bluetooth-apparaat (de handsfree) vuurt op Android 12 en 13 is in de
  documentatie niet eenduidig; op 14+ wel. Dat is een vraag voor een rit.

---

## 26-10-2026 (later) — de accuspanning viel elke halve minuut weg

Gemeld met een schermafdruk: groot getal "—" en "Geen spanning", terwijl de
grafiek doorliep. 0142 staat in `PID_POLL_CLASS` op 30 s. `vers()` in
`pidlane-accutest.js` noemde alles boven 15 s oud, dus na elke meting stond de
waarde er ruim 15 s en daarna niet. De grafiek leest `pidHist` en had er geen
last van. Fout in eigen werk van dezelfde dag: een vaste grens, terwijl
`plOud()` in `pidlane-plload.js` sinds 07-10 precies deze vraag beantwoordt
("3× het verwachte tempo, krediet voor een bezette bus"). Nu leest `vers()`
die regel. Zolang de pagina open is, vraagt `pidPollInterval()` 0142 en 010C
elke seconde (`PLAccu.tempo`), en een waarde die toch te oud is, staat er
grijs met zijn leeftijd.

## 26-10-2026 — de accupagina: waarom 9990, en waarom de belastingproef de pollus leest

**Voorgrond.** De eerste versie hing op laag 9000. Mijn voertuigen ligt op
9600 (`--z-modal`), dus wie de test vanuit het voertuig opende, zag hem niet
of half. Met `--z-modal-hoog` (9800), wat de andere panelen gebruiken, stak
bovenaan nog iets van de app erdoorheen: bproef-accutest.js vond het met
`elementFromPoint(midden, 4)`. Daarom 9990: boven alles van de app, onder de
privacy- en startschermen (10010+). Ook wordt de pagina bij elke opening
opnieuw als laatste aan `body` gehangen.

**Onderkant.** Het oude paneel stond op `bottom:12px` met `max-height:80vh`,
over de onderbalk heen en zonder veilige zone. Nu: een eigen scrollvlak
(`flex:1; min-height:0`) met `env(safe-area-inset-bottom)` eronder.

**Belastingproef zonder busslot.** De eerste versie las ATRV en 010C in een
eigen slot, en dan pauzeert de pollus. Daardoor ontbraken precies de PIDs
die een slimme laadregeling sturen: de gevraagde laadspanning, de
laadtoestand en de accustroom. Nu kijkt de proef 60 s mee met de pollus. Hij
oordeelt eerst op de accustroom, want die meet de sensor zelf: met de motor
aan steeds onder −2 A is ontladen. Daarna komt de spanning tegen de rust,
en dan de gevraagde spanning (80 % van de monsters meer dan 0,5 V eronder).
De startmeting blijft in een slot, want daar telt elke milliseconde.

**Zelf aanzetten (toestemming van de gebruiker, 26-10-2026).** Zonder de
gevraagde laadspanning en de laadtoestand bleef Live half leeg. Daarom zet
de pagina zelf aan wat hij nodig heeft, maar alleen tijdelijk en alleen na
een echte lezing. Per rol kiest hij de kandidaat met de beste stemmen uit de
bibliotheek; een code waarvan je zelf zei dat hij niet werkt, valt af. Hij
leest hem één keer en houdt hem alleen als de waarde bij de rol past (11–16
V, 0–100 %, ±400 A, −40…90 °C). Bij het sluiten zet `herstel()` de eigen
sensoren terug. Bewaren bij het voertuig blijft een eigen keuze: dat schrijft
naar D1 en hoort niet stil te gebeuren.

**Pointer-events.** `.vis-lampen` staat op `pointer-events:none`, zodat een
tik door de rij heen naar de meter gaat. `.vis-lamp` zet hem zelf al terug op
`auto`; een extra regel was niet nodig. De tegenproef liet dat zien: zonder
de regel bleef de proef groen.

## 25-10-2026 — accu en dynamo op een auto die slim laadt (PLAccu)

**Aanleiding.** Op een Mazda met slimme laadregeling kwam vaak een melding
over de accu of de dynamo, terwijl de auto gezond was. Drie oorzaken in de
code, alle drie nagebouwd in `test-accutest.js`:

1. `LAADSPANNING` middelde 0142 over 30 s zodra het toerental *op dat moment*
   boven 500 lag. Na een i-stop zitten er 20 s motor-uit (12,0 V met licht en
   blower) plus de startdip in dat venster: gemiddeld onder 12,2 V, en dan
   meldt de harde grens "de dynamo laadt niet".
2. De harde bovengrens van 15,2 V gold ook bij vorst. Een regelaar compenseert
   de temperatuur (≈ −3 mV/°C per cel, −18 mV/°C voor zes cellen): bij −10 °C
   is 15,3–15,5 V goed laden.
3. Eén meting werd één melding, ook de momentopname in `CORRELATION_RULES`.

**Besluit.** Een melding over accu of dynamo vraagt twee bewijzen: twee
soorten, of dezelfde soort op twee dagen. Ook de harde grenzen gaan door
deze poort. Dat lijkt in te gaan tegen #532 ("harde grenzen gaan nooit door
de poort"), maar dat is een andere poort. #532 gaat over de vraag of een regel
voor *deze auto* geldt. Deze poort gaat over de vraag of het een *echte
waarneming* is en geen overgang (i-stop, inschakelpiek, adapter die
wegvalt).

**Wat er online te vinden is, en wat niet.** Een "script dat 99 % juist
analyseert" bestaat niet voor OBD. Werkplaatstesters belasten de accu met
~100 A of meten de inwendige weerstand met wisselstroom (conductantie). Ook
dat is een schatting: Battery University noemt een correlatie van 51 %
tussen inwendige weerstand en capaciteit, en conductantie vraagt ≥ 70 %
lading. Wel bruikbaar:

- de BCI-tabel voor de minimale spanning onder last per temperatuur
  (9,6 V bij 21 °C tot 8,5 V bij −18 °C);
- de rustspanning, mits de accu ≥ 2 uur stilstaat (oppervlaktelading);
- de dip per start tegen de eigen geschiedenis. Een octrooi beschrijft
  een schatting van de inwendige weerstand uit stroom/spanningsparen tijdens
  het starten; zonder stroomsensor blijft hier de dip over.

Het oordeel gaat over het *plateau* (de mediaan van de dip) en niet over de
inschakelpiek. De BCI-grens is een grens onder aanhoudende last, en de piek
duurt milliseconden. Over 0142 in de pollus is de dip meestal te traag
gemeten: dan zegt de app "niet te beoordelen". De begeleide test leest
alleen ATRV en haalt zo 20–50 ms per monster.

**Winter.** De dip wordt naar 20 °C omgerekend met +1,2 %/°C inwendige
weerstand. Een eerste keuze van +2,6 %/°C voorspelde ook voor een gezonde
accu bij −18 °C startproblemen. Dat zou de valse melding zijn geweest die
juist voorkomen moest worden.

**Open.** De belastingproef gebruikt nog niet de gevraagde laadspanning
(Mazda `220304`): tijdens de proef pauzeert de pollus. Een rit moet laten zien
of ATRV tijdens het starten echt binnen 50 ms antwoordt, en of de adapter de
dip overleeft.

## 25-10-2026 (later) — de vier gaps van de storingsproef afgehandeld

- **#614.** `scanNetworks()` stuurt `0100` nu tot drie keer (1 s ertussen)
  als het antwoord een foutmelding is of geen `41 00` bevat. Een léég
  antwoord herhaalt hij niet: dat is de adapter zelf (#476) en heeft al 12 s
  gekost. De Fiat 500 haalt met één storing weer 39/39 PIDs op A7.
- **#615.** `vlFullSurvey()` stopt zodra `connected` false is (bij elke
  stapcontrole en vlak voor het oordeel) en bewaart dan niets — de melding
  "deels gemeten data is niet opgeslagen" bestond al. Een leeg antwoord telt
  in de PID-sweep als fout op de lijn, zodat `plSurveyUitkomst()` er
  `transport` van maakt en geen `nodata`. Let op: de dode-socketdetectie
  (`trackBtQuality`) telt alleen mode-01-verzoeken; lege antwoorden op 03,
  07 en 0A tellen niet mee. Dat bleek hier geen gat, want de variantiestap
  erna merkt het binnen vier verzoeken; de proef `dtc` bewaakt het.
- **#616 niet veranderd.** De spook-PIDs kwamen uit het verkeerde protocol
  van #614: dan is géén steunbitblok leesbaar en laat de preset alles toe.
  Met alleen het eerste blok onleesbaar (scenario `bitmap`) ontstaat er
  niets. "Onbekend telt als toegestaan" blijft dus staan: de preset is de
  terugval voor auto's zonder leesbare bitmap, en daar zou meten vóór
  toevoegen hem nutteloos maken.
- **#617.** De positie-7-regel geldt alleen nog voor WMI 1–5; elders de
  jongste cyclus die niet in de toekomst ligt. Een EU-auto uit 1990–1995 met
  een jaarcode op positie 10 kan zo dertig jaar te jong worden — daar
  overschrijft de RDW het.

---

## 25-10-2026 — de klantroute tegen een storende adapter (bproef-storing.js)

`bproef-merken.js` draaide 21 nagebootste auto's, alle groen — maar altijd
met een adapter die elk antwoord netjes afleverde. `bproef-storing.js` zet
een storing om PLNepAuto heen (vaste zaadwaarde, dus na te spelen): ruis
(8 % NO DATA, 3 % leeg), rommel (15 % STOPPED/BUFFER FULL/CAN ERROR/half
frame), een adapter die na 70 verzoeken stilvalt, één NO DATA op het eerste
OBD-verzoek, en uitval midden in de survey. Plus de pollus: ruis, een
hapering van drie lege antwoorden, dan een stille adapter.

**Wat standhield.** Onder ruis en rommel: geen vastlopers, geen JS-fouten,
geen spookfoutcodes, geen verkeerde VIN, en elke waarde die de survey of de
pollus boekte was precies die van de auto. De pollus doorstaat een hapering
en merkt een stille adapter binnen ~2 s (6× leeg, `trackBtQuality`).

**Wat niet** (alle drie in BEKEND, zodat de proef op main groen staat):

- **#614** — één NO DATA op de eerste `0100` en er is geen protocol; de lijst
  selecteert CAN 11-bit voor. Bij een CX-5 toevallig goed, bij de Fiat 500
  (29-bit) 18 van 39 PIDs, bij de Mercedes (KWP) 6 gemist.
- **#615** — adapter weg tijdens de survey: de sessie wordt toch bewaard,
  met cijfer 7–8,9, lege antwoorden als `nodata` (transport 0), en bij de
  Mercedes "geen foutcodes" terwijl de auto P0170 en P1570 heeft.
- **#616** — met een onleesbaar steunbitblok laat de merkpreset PIDs toe die
  de auto niet heeft (Fiat: 0146, 010A, 015E).
- **#617** (uit `bproef-merken.js --alle`) — Clio 2020 krijgt modeljaar 1990:
  de positie-7-regel is Noord-Amerikaans.

**Bijvangst die géén fout was.** De proef zag eerst PIDs geboekt die niet in
`activePIDs` stonden. Dat was de pollus die de discovery zelf al gestart
had: zijn lopende ronde boekt nog de oude keuze. De proef wacht nu die ronde
af. Ook gezien, niet nagemeten: automatisch herverbinden na een dode socket
gebeurt alleen voor SPP (`getSPP()`); of BLE en Web Bluetooth elders
herverbinden is niet onderzocht.

**Grens.** De kansen zijn gekozen, niet gemeten. Hoe vaak een echte kloon
dit doet, en in welke vorm, blijft een vraag voor CAMPAGNE.

---

## 24-10-2026 — waarom de meetproeven niet meer vanzelf groen werden

Begin oktober werden na tien minuten rijden meerdere meetproeven vanzelf
groen: #277 beoordeelt alle opdrachten op dezelfde rit. Op 24-10 lukte dat
niet meer, en er was geen fout in een proef. Er zaten vier handstappen tussen
die elk op zichzelf verdedigbaar waren:

1. de lijst laadde pas als je in de meetkamer koos (#248: "niet automatisch");
2. `zetSensoren()` zette alleen de sensoren van de gekozen opdracht aan, dus
   een proef op een andere sensor bleef "niet gemeten";
3. sinds #594 (23-10) telde een uitkomst pas na ✓ Opstelling OK;
4. verzenden was de knop "Verzend alle afgeronde".

Stap 3 is herzien, niet weggepoetst: de reden ervan (een proef kan zelf fout
staan) is goed, maar een mens die op de weg een opstelling moet keuren, keurt
niet — en dan telt er niets. Nu is de keuring de voorwaarden zelf, die de
toeschouwer ziet; een mens kan nog "rood" zeggen, en afkeuren in Second
opinion. Besluit van de beheerder in deze sessie.

De meetkamer blijft bestaan voor wie wil kijken; de meetcoach (`PLMeetcoach`)
is de weg voor de rit zelf.

## 24-10-2026 — wielslip: 15× gemeten, één keer gebeurd (opdracht 44, #560)

Eerste rit met de vier wielsnelheden (CX-5, 22:24–22:33). Twee proeven klopten
meteen: 98 % van de rit was vergelijkbaar, en de vier wielen samen weken 4,7–4,9 %
af van 010D (de schaal klopt; het restje is bandmaat en hele km/h). De derde
niet: `wiel-slip-n` = 14 en 15 in twee verzendingen, bij één keer bewust
wielspin aan het eind.

De oorzaak zat niet in de drempel maar in de tijd. `pidsDueNow()` vraagt
hoogstens twee eigen PIDs per ronde, dus komen de wielen per paar: 2B09/2B08
(achter), een ronde later 2B06/2B07 (voor), ±1,5 s ertussen — gezien in het
BT-log. Binnen de 2,5 s spreiding, dus "vers". Maar bij optrekken met
2 km/h per seconde is de later gelezen as 3 km/h sneller, en dat is bij 20
km/h 15 %: elke optrekking met gas werd slip. De rem die erin zat (gaspedaal
≥ 15 %) maakte het erger, niet beter: die kiest juist de momenten waarop je
versnelt.

Wat er níét gedaan is: de wielen in één verzoek vragen (`22 2B06 2B07 2B08
2B09` in één frame). Mazda's ABS-module antwoordt daar misschien op, maar dat
is een vraag voor de auto; terugrekenen werkt met elke volgorde.

De twee uitkomsten (#1 en #2 in Second opinion) zijn dus een meetfout van de
app, geen bevinding over de auto.

## 24-10-2026 — #560 methode 1: wielsnelheden uit de ABS-module

De CX-5 heeft ze in OBDb (`Mazda-CX-5/signalsets/v3/default.json`): adres 760,
mode 22, DID 2B06 rechtsvoor, 2B07 linksvoor, 2B08 rechtsachter, 2B09
linksachter, één byte in km/u. Er hoefde dus geen nieuwe bron te komen: de
bestaande OBDb-zoekknop haalt ze binnen als eigen sensoren, en `wielRol()`
herkent ze aan de naam. Wat níét gebouwd is: een ESP/ASR-statusbit — die staat
voor de CX-5 niet in OBDb, en raden kost een foute uitspraak.

Twee keuzes die een rit moet bevestigen (#541 of de CX-5):
- **10 % tussen de assen bij gas** is de slipdrempel. Een bocht maakt binnen-
  en buitenwiel ongelijk, maar het gemiddelde per as nauwelijks.
- **Vier waarden binnen 2,5 s.** Eigen PIDs worden met hoogstens twee per
  ronde gevraagd; een ronde duurt op de CX-5 rond een seconde. Halen ze dat
  niet, dan telt de rit niet als gemeten (geen `ts`) en valt het advies terug
  op methode 3.

## 24-10-2026 — conditiescore: de dode zones tegen 26 echte ritten (#475)

#452 vroeg welke kenmerken over vijf ritten stabiel genoeg zijn voor hun dode
zone, en wachtte op ritten met `rit.extra.cd` in D1. Die waren er: 26, waarvan
twee reeksen van één CX-5 2018 (11 en 12 ritten, 14–24 oktober, geen beurt,
geen klacht). Mediaan van de eerste vijf tegen de laatste vijf:

| kenmerk | zone | reeks A | reeks B |
|---|---|---|---|
| trim warm | 2 %-punt | −0,6 | −0,2 |
| vervroeging | 2° | −0,8 | −1,8 |
| raildruk | 5 % | +4,9 % | −25 % |
| onrust stationair | 30 % | −8 % | +37 % |
| laadspanning | 0,2 V | +1,07 V | −0,89 V |

Laadspanning is de grootste: de CX-5 laadt gestuurd, mediaan per vijf ritten
12,7–14,0 V. Met de vloer van 13,2 V (alleen bij een gewone dynamo, #532) is
0,2 V nog steeds goed; zonder die vloer is het ruis. Vandaar `zonderVloer`
in plaats van één grotere zone voor iedereen: een gewone dynamo die 0,5 V
zakt, blijft een bevinding.

Wat dit níét zegt: één auto, twee weken. De nieuwe zones zijn de kleinste
die deze reeksen stil houden, geen bewezen optimum. #541 levert andere merken.

## 24-10-2026 — ATST na Google Maps (#509): de regelaar wacht, en meldt zich bij D1

Op de rit van 14-10 stond ATST aan het eind twee treden hoger; het vermoeden
was de terugkomst uit de achtergrond (Android bevriest de WebView-timers, de
eerste antwoorden missen). Nagemeten is dat niet: de `btDiag`-regels gingen
nooit naar D1, en het logboek van die dag was op de telefoon. In plaats van
het vermoeden eerst te bewijzen is de regelaar nu dezelfde regel gegeven als
bij contact uit: zolang de app weg is en 15 s erna telt een misser niet, en
het venster van vóór de achtergrond gaat weg. Kost hoogstens één venster
vertraging bij een echte timingfout na terugkomst. Elke bijsturing staat nu
in `logregels` (type `verbind`, met `achtergrondSindsS`); opdracht 41 meet
`verbind-st-stappen` en zegt dus bij de volgende rit of er nog iets omhoog gaat.

De 27 weigeringen van de ELM-poort op dezelfde rit zijn niet nagelopen;
opdracht 41 telt ze tijdens een contactstilte (`contact-weigeringen`).

## 24-10-2026 — #602: poll-unie, buslock, lege mode-03-respons, opname

**Poll-unie.** `applyExpertPoll()` gaf `activePIDs ∪ wens` aan
`ensurePIDListActive()`, en dat wérd `activePIDs`. Elk verzoek telde dus op
bij alle vorige. Nu onthoudt de local welk deel van de expert is
(`S.expAlleen`) en vervangt hij dat deel per verzoek; bij nul experts of
stoppen gaat het eraf.

**Buslock.** `PLBus.wait()` gaat na de time-out bewust tóch door — goed voor
de eigen app, niet voor een verzoek van buiten. `withBtLock()` gooit nu.

**Mode 03 zonder antwoord.** `realScanDTC()` gaf `[]` op een lege respons, en
`scanDTC()` toonde dat als "alle systemen OK". Nu gooit hij; `scanDTC()` vangt
het en toont "Niet gelezen" zonder `_didDTCScan` te zetten. Daarvóór gooide
`scanDTC()` zelf door en bleef de spinner staan (`test-dtcvlag.js` legde dat
gedrag vast; aangepast). NO DATA blijft `[]`.

## 24-10-2026 — remote-lus nagelopen: twee stille leugens naar de expert

**Foutcodes.** `answerDtc()` op de local gaf `[]` als de telefoon niet
verbonden was of de uitlezing gooide, en `remoteDtc()` bij de expert gaf `[]`
na 15 s zonder antwoord. `scanDTC()` toont `[]` als "Geen foutcodes — alle
systemen OK". Nu: `dtc:null` + `err` van de local, `remoteDtc()` verwerpt, en
een remote-wrapper om `scanDTC()` toont "Niet gelezen". Lokaal geeft
`realScanDTC()` bij geen antwoord nog steeds `[]`; dat is buiten deze lus
gelaten (issue).

**Versheid.** De local stuurt alleen frames als `updPID()` loopt. Valt de
poll-lus stil (app naar de achtergrond, adapter weg), dan kreeg de expert
niets — en zag dus de laatste waarden alsof ze live waren. `stilOordeel()`
markeert na 6 s zonder frame; backfill telt niet als vers.

## 24-10-2026 — remote-expert: mode 21 schreef over mode-01-meters

Gezien op een CX-5 in remote-modus: waarden bij de expert weken af van de
telefoon. Oorzaak: de telemetrie-tap `feed()` deed `pid.slice(2)` en
`driveFeed()` maakte er weer `'01'+k` van. Alles wat niet mode 01 is viel zo
op een mode-01-PID: `210C`/`210D` (klep timing, rauw) werden toerental en
snelheid. De sleutel was alleen veilig zolang er geen andere modes bestonden;
`pidlane-uitgebreid.js` bracht die. Nu gaat de volle sleutel mee
(`remSleutel`/`remPid`), een kale 2-hex-sleutel blijft mode 01 voor
`request-pids` en oudere locals. Dezelfde botsing trof berekende sensoren
(`CA05` trim totaal → `0105` koelwater: de 0,80 °C op de screenshot) en
telefoonsensoren (`TL01` → `0101`). `remPollActive()` stuurt alleen nog mode-01
op als achtervoegsel.

## 24-10-2026 — bovengrens en second opinion: waarom geen aparte meetlog (#599)

De vraag was of de second opinion de logs moet lezen, of een eigen meetlog
nodig heeft. De logtabel bevat alles, maar voor deze vraag is het ruis: 60
TX/RX-regels per seconde, de rondgang, de caravan-tracker. Een aparte stroom
naast de logtabel zou een tweede lijst zijn van hetzelfde, en die lopen hier
uit de pas. Daarom geen nieuwe log, wel een **samenvatting per verzending**
(`PLOpdracht.bewijs`): de voorwaarden met hun waarden, de uitslagen, de
perioden en gebeurtenissen van de toeschouwer, de meetgaten. Dat is wat een
mens of een AI nodig heeft om "auto of bediening?" te beantwoorden, en het
past onder 16 KB.

De bovengrens gaat over één periode en niet over de som, en telt vanaf het
moment dat de opdracht gekozen is. Met de som zou één ongeluk de proef de hele
sessie blokkeren; nu begint opnieuw kiezen een nieuwe poging. Bekend gat: de
app-maten van de proeven zelf (bijv. `contact-weigeringen`) tellen nog over de
hele sessie, dus een weigering uit de te lange stilte telt in de volgende
poging mee. Dat is precies waar de second opinion voor is.

## 23-10-2026 — een verzonden meetopdracht stond nergens in het verslag (#599)

Testrun 23-10 22:59: twintig minuten gereden met #594 gekozen, vier
opstellingen gekeurd, vier keer van opdracht gewisseld. Het verslag zei "7 ok"
en dat waren zeven regels "Nieuwe sessie". `_verzendOpdracht()` schreef alleen
naar de live-log, en "WAT DEZE RONDE VOEDT" gaat over de stappen van de
begeleide rit, niet over meetopdrachten. Het oordeel ging niet verloren
(`oordeelAlle` rekent over de hele rit), maar uit het verslag was niet op te
maken of er iets verzonden was. Nu staat dat in het blok MEETOPDRACHTEN.

Het grotere punt staat in #599 als ontwerp: een uitkomst komt uit één live
doorloop en is niet terug te draaien. Een fout in de bediening (contact per
ongeluk veel te lang uit) wordt dan een FOUT over de auto. Richting: een
uitkomst is voorlopig tot een tweede beoordeling op de logs.

## 23-10-2026 — Garage-sensoren liepen uit het venster: één class met twee rollen

Op een CX-5 met veel eigen sensoren liep in Garage → Sensoren elke regel
rechts uit het venster, en het hele paneel schoof opzij. Oorzaak: de indeling
in weergave/analyse/dubbel (`fa486b2`, 16-10) zette om elke groep
`class="gr-groep"`. Die naam bestond al: de groepsknoppen van de grafiek
(`pidlane.css`, `.gr-groep` met `white-space:nowrap`, pilvorm, rand). De
garage erfde dus nowrap — niets brak meer af — plus een afgeronde rand om de
lijst. Niemand zag het in een test, want de garagetests keken naar tekst en
knoppen, niet naar breedte. Nu `gr-sgroep`, met `overflow-wrap:anywhere` als
vangnet; `bproef-garage.js` 4o meet op 360 px dat niets buiten het venster
valt. Dezelfde regel als altijd: één class, één betekenis.

De banden stonden daarbij als acht losse kaarten (spanning en temperatuur per
wiel) en, door de sortering op `SENS_WAARDE` (bandenspanning en ATF allebei
80), met de ATF ertussen. Dat las als "dubbel". Ze zijn nu één blok.

---

## 23-10-2026 — Meetproeven: de uitkomst was vaak fout door de proef, niet door de auto (#594)

De lus (opdracht in D1 → rit → oordeel → logtabel) werkte, maar een GESLOTEN
of BEVINDING zei te vaak niets: de proef zelf stond fout. Twee vormen kwamen
steeds terug. Een stap-voorwaarde ("stilgestaan", "contact uit") wachtte op
een markering die met de hand gezet moest worden; vergeten = NOG NIET, terwijl
de auto het wél gedaan had. En een proef die dezelfde maat toetste als zijn
voorwaarde, met een ruimere band, kon niet rood worden — `plopdracht.js`
keek alleen naar banden tegen het PID-bereik.

Wat er nu staat: `PLToeschouwer` ziet stilstand, rijden, contact en helling
zelf en markeert ze; de voorwaarde `toestand` leest zijn duur. De beheerder
keurt de opstelling tijdens een rit (groen/rood); de keuring slaat op de tekst
(`KeurHash`), dus elke wijziging maakt hem ongekeurd zonder dat een schrijfpad
eraan hoeft te denken. Een ongekeurde uitkomst gaat als `proefopstelling` mee.

Bewust niet gedaan: de keuring in `beheer.html` als knop. De plek waar je ziet
of een proef meet wat hij moet meten is de meetkamer in de auto; `/admin/d1`
kent de actie `opdracht-keur` wel, voor als dat later toch nodig is. De
bestaande opdrachten in D1 staan na deze wijziging allemaal op ongekeurd.

---

## 23-10-2026 — Beschikbaarheid van data: vier stille gaten bij de eerste verbinding

Nagelopen op de vraag "hoe komt bij een nieuwe klant de lijst met PIDs tot
stand, en blijft er data onbeschikbaar?". De route (`initConnection` →
`discoverPIDsBitmap` → `buildDiscoveredPIDList` → `brandstofPoort` →
`initialHealthScan` → profiel → `selectStandardSet` → `probeUitgebreid`) was
goed van opzet, maar had vier plekken waar één tegenvaller blijvend werd:

1. **Eén poging per bitmap.** Een lege of te late `0100` terwijl `0120` wél
   antwoordde: blok 01–20 weg, en de terugval (`discoverPIDsDirect`) sprong
   niet aan omdat `supportedPIDs` niet leeg was. NO DATA werd overal als "blok
   bestaat niet" gelezen, maar de ELM zegt NO DATA ook bij een ECU die te laat
   is. Daarom nu: NO DATA alleen geloven als geen vorige bitmap het blok
   aankondigt (laatste bit), anders herhalen; blijft een verwacht blok
   onleesbaar, dan de 31 PIDs per stuk via het scanslot. Dat is een zesde plek
   die `supportedPIDs` uitbreidt — op bewijs (een antwoord met de juiste kop),
   dus zonder steunbitzeef, net als `deepRefreshPIDs`.
2. **Het profiel kon alleen verwijderen.** `profielTegenSteunbits()` las de
   bits en gooide eruit wat ontkend werd, maar vulde niets aan. Het gat uit 1
   ging daardoor het profiel in en bleef. Nu ook aanvullen; de bitmap is de
   bron, dus daar hoort geen zeef bij.
3. **Eén vraag per sensor in de gezondheidscheck.** Met `'1'` achter het
   commando (wacht op één antwoord) en 1500 ms. Een meerframe-antwoord of een
   ECU die even achterloopt wordt `nodata`; dat is niet `kiesbaar`, dus de
   standaardset, de pollus én de waakronde slaan hem over en
   `plHealthHerzien()` krijgt nooit een meting om het oordeel mee te herzien.
   Nu één herkansing met het volle commando en 3000 ms, alleen voor wat leeg,
   NO DATA of onleesbaar was — een waarde die de dummy-detectie afkeurt geeft
   bij een tweede vraag hetzelfde. Bij een profiel-start met overgeslagen scan
   krijgen de afgekeurde PIDs uit het profiel die herkansing ook (een profiel
   van vóór vandaag is zonder gemaakt).
4. **Klein:** `01C0` werd nooit gevraagd (stond wel in `GEEN_SENSOR_PIDS`), en
   `_steunbits` werd nooit gewist, dus een blok dat bij auto B niet gelezen werd
   hield het woord van auto A.

Daarnaast: `probeUitgebreid()` wordt na het verbinden één keer aangeroepen.
Trof hij de bus bezet (Check mijn auto start vlak ervoor), dan bleven de
fabrikant-PIDs die sessie onontdekt. Nu tot 12 keer opnieuw, elke 10 s.

**Wat blijft staan.** Een sensor die óók de herkansing mist blijft de sessie
grijs: de waakronde vraagt alleen `kiesbaar`. Hem daar wél laten vragen zou
"uitgevallen" melden voor een sensor die nooit iets leverde. "Toon alles" en
de testrun blijven de weg. Wat een volle bus of een koude ECU echt doet is een
vraag voor een rit.

---

## 23-10-2026 — Pompprijs van het CBS: de conclusie van #505 herzien

Op 21-10 ging de standaardprijs van de CBS-pompprijs naar de landelijke
adviesprijs (GLA), met als reden dat het CBS "weken achterloopt en onder wat
klanten aan de pomp zien ligt". Nagemeten op 23-10-2026: tabel 80416ned
loopt tot 19-10, **vier dagen** achter (wekelijkse update). De waarde van
juli die er toen stond was een handmatig overgenomen getal, niet de tabel.
En het CBS meet wat er aan de pomp betaald wordt (2,39 benzine), terwijl de
GLA een adviesprijs is die de meeste stations onderschrijden (2,64). Voor een
schatting van kosten is het gemeten gemiddelde de eerlijker standaard.
Een eigen literprijs in het profiel wint nog altijd.

**APK-ritme.** Over 120 kentekens met een keuring sinds september 2026: 33
keer ooit ná de vervaldatum gekeurd, 10 keer meer dan 30 dagen (tot 297).
Tachograafmeldingen (`manipulatie tacho`, `inbouw`) staan in dezelfde tabel
met een eigen vervaldatum; die tellen niet mee, anders ontstaan valse gaten.

## 23-10-2026 — RDW per kenteken en foutcodekennis: welke bronnen, en welke niet

**RDW-tabellen.** De APK-geschiedenis komt uit drie tabellen op kenteken en
gebrekcode: `sgfe-77wx` (meldingen), `a34c-vvps` (geconstateerde gebreken) en
`hx2c-gt7k` (omschrijvingen, met een geldigheidsperiode). Koppelen gaat op
datum **én** tijd: twee keuringen op één dag (afkeur en herkeur) zijn anders
één. Codes die met `AC` beginnen zijn adviespunten, geen afkeur. De
terugroeptabel had `beschrijving_van_het_herstel` en `materi_le_gevolgen`
al; PLRecall las ze alleen niet. Mijn eerste antwoord dat die omschrijving
niet bestond was fout — nagemeten op een echte Takata-actie.

**open-ev-data** (MIT, © 2024 Tijs Teulings): 1289 uitvoeringen. Een model
heeft vaak meerdere accu's; welke het is, volgt uit de RDW: WLTP-verbruik
(Wh/km, aan de laadpaal) × actieradius / 1000 / 1,1 laadverlies → de
dichtstbijzijnde accu binnen 15%. Op 301 echte NL-EV's: 89% gevonden, 87%
met de juiste accu.

**mytrile/obd-trouble-codes is verschoven.** De lijst (MIT) heeft voor bijna
elke algemene code een tekst, maar bij 252 van de 377 vergeleken codes hoort
die tekst bij een buurcode: P0205 heet er cilinder 4, P0309 cilinder 8. Eén
op één overnemen had honderden foute omschrijvingen gegeven. Daarom is elke
tekst gezocht bij de code waarvan python-OBD (GPLv2, alleen als toets, geen
tekst overgenomen) hetzelfde zegt: onderdeel, letter, cilinder, bank/sensor
(J2012), soort storing, en alle inhoudswoorden. 212 codes haalden dat; de
rest blijft de opbouwuitleg. `test-dtcsae.js` rekent cilinder, bank en sensor
na op het codenummer; één code verschuiven vangt hij tientallen keren.

**Niet gebruikt:** opendbc (CAN-berichten, geen OBD-verzoeken), JejuSoul/OVMS
(dekking per merk te smal, al in OBDb), NHTSA (Amerikaanse codes).

**`_dtcBron` las B2/C2/U2 als algemeen.** Mijn regex van 22-10 (`[PCBU][02]`)
klopte voor P maar niet voor de rest; nu gedeeld met `_dtcStructuur` via
`_dtcFabrikant()`.

## 22-10-2026 — Dekking van het NL-wagenpark: RDW × OBDb gemeten, en wat ervan wegviel

- **Bronnen.** RDW open data (`opendata.rdw.nl`, m9d7-ebf2 en 8ys7-d773):
  personenauto's sinds 2001, niet geëxporteerd — 9,57 miljoen; de 1500
  grootste merk/handelsbenaming-combinaties zijn 97% daarvan. OBDb-index
  (`obdb.community/data/matrix_data.json`: 591 modellen, 179.082 signalen) en
  de signalsets zelf (`raw.githubusercontent.com/OBDb/<repo>/main/signalsets/v3/default.json`),
  287 stuks voor wat in NL rijdt.
- **Naam → model.** `obdbNamen()` vond voor 51% van de vloot een OBDb-model.
  RDW zet het merk in het model ("TOYOTA AYGO", "MAZDA CX-5"), OBDb noemt Opel
  `VauxhallOpel`, "UP!", "CEE D", "I 10", "3ER REIHE", "ID.3 PRO 150 KW" vonden
  niets. Nu `obdbKoppel()` met de OBDb-index in de app, merkaliassen, een
  brandstofvoorkeur (Niro elektrisch → Niro-EV) en platformtweelingen
  (Octavia → Golf, C3 → 208, 108/C1 → 107, ID.4/Enyaq → ID.5): **82,1%**. De
  rest staat niet in OBDb (Tesla heeft geen gewone OBD-poort; oude
  Opel/Suzuki/Mitsubishi).
- **Model → bruikbare code.** Van de gekoppelde vloot kreeg ruim een derde
  geen code: VAG (70E>778), PSA/Opel (6A2>682) en Nissan antwoorden niet op
  zendadres + 8, en Honda en Kia/Hyundai hebben hun waarden voorbij byte H.
  Nu "tx>rx" (ATCRA + ATFCSH/FCSD/FCSM1, daarna alles terug) en `[n]` in de
  formule: ≥1 code **74,2%**, ≥5 codes 72,8%, laadspanning of SoC 37,0%,
  banden 22,8%. Nog niet: BMW/MINI (extended addressing, vraagt ATCER van ELM
  2.2) en Volvo/Polestar (eigen 29-bit-schema) — samen ~8%.
- **Eén code per commando** nam het eerste signaal; bij een Kona Electric zat
  de HV-laadtoestand als zevende in 22E003. Nu het waardevolste, en de
  HV-accu (SoC, SoH, bereik) staat vooraan.
- **EV.** Een Kia Niro EV biedt in mode 01 `01 21 30 31 5B` (OBDb) en kreeg in
  de uitgebreide test cijfer 5 ("geen toerental"). Nu een EV-kern (snelheid,
  accu) en de motorweergaven tellen niet mee.
- **Ook gevonden:** `_rdwPlausibleName()` keurde 6% van de vloot af (elke
  Peugeot, UP!, KA+, MG ZS, SMART #1); `_dtcBron()` leende fabrikantcodes van
  een ander merk (Peugeot P1340 → BMW-tekst); `B1318` stond in de algemene
  tabel; MG/BYD/Polestar uit China waren "Onbekend merk".
- **Wat de nep-adapter hier aanneemt** (`nepauto.js`): zonder ATCRA neemt een
  ELM alleen 7E8–7EF aan, en zonder ATFCSM1 gaat de flow control naar rx − 8.
  Dat is het datasheetgedrag zoals ik het lees, niet op een auto gemeten; de
  blok-5-proef "antwoordadres" staat daarom op LET OP tot een rit.


---

## 22-10-2026 — #541 zonder rit: zestien auto's uit echte data, en wat de app ermee deed

- **Waarom simuleren.** Andere merken dan de CX-5 zijn niet beschikbaar. Wat
  wél openbaar is: OBDb (`github.com/OBDb/<Merk-Model>`, per bouwjaar
  `command_support.yaml`) bewaart welke mode-01-PIDs een échte auto aanbood,
  per ECU — en de ECU-sleutel verraadt het protocol (`7E0` CAN 11-bit,
  `DB33`/`DA01` 29-bit, `C233` KWP2000, `686A` ISO 9141). Ircama/ELM327-emulator
  heeft één volledige opname van een Toyota Auris hybride (139 antwoorden,
  mode 06, IUPR, hybride-ECU 7EA). Gezocht en níét gevonden: ruwe ELM-logs van
  VAG/PSA-diesels (forums, python-OBD-issues, KIT-dataset heeft alleen
  waarden). OBDb komt uit de VS en heeft vrijwel geen diesels.
- **Hoe.** `nepauto.js` is een virtuele ELM327 (echo, headers, SEARCHING...,
  BUS INIT, ISO-TP met opvulbyte per merk, meerdere ECU's, niet-CAN-vormen);
  `test-nepauto.js` toetst hem tegen de datasheet en tegen de Auris-opname —
  de berekende 0100-bitmap is exact `BE 3F A8 13`. `bproef-merken.js` laat de
  echte app de klantroute lopen: `initELM327` → `scanNetworks` →
  `startDiscovery` → `vlFullSurvey`.
- **Gevonden:** #584 spookcode op K-lijn (`A5` matcht `/^[6-9A-C]/`, zes
  plekken); #585 0 % EGR/EVAP stationair heet "niet aanwezig" (de echte Auris
  geeft `41 2C 00`, `41 2E 00`); #586 de discovery leest alleen de eerste ECU
  (015B van de hybride-ECU, 7E9 bij Skoda); #587 IUPR een byte verschoven door
  ISO-TP-opvulling (echte Auris: 24 ritten, app 5120); #588 Europese WMI's
  (SB1/NMT/VNK Toyota, U5Y, TMA) onbekend; #589 hybride → e-CVT ook bij
  Kia/Hyundai.
- **Wat goed ging** op alle zestien: protocolherkenning (11-bit, 29-bit, KWP,
  ISO 9141), VIN, groepsvragen, readiness, mode 06 en ECU-namen uit de echte
  opname, diesel- en hybride-oordeel na `normBrandstof()`.
- **Eigen vergissing onderweg.** In de eerste run zette ik de ruwe RDW-tekst
  `Benzine/Elektriciteit` in `vehicleInfo.brandstof`; de app las de hybrides
  toen als "elektrisch". Dat was de opzet, niet de app: de RDW-route gaat via
  `normBrandstof()`. Een eigen tegenproef had dit eerder gezien.
- **Dezelfde dag gerepareerd.** #584: zes plekken vroegen "CAN?" aan de eerste
  letter; nu allemaal `plProtocolBits()`. #585: 012C/012E/0169 in
  `PID_NUL_NORMAAL`. #586: `plSteunbitsUit()` verenigt de bitmaps — óók in
  `profielTegenSteunbits()`, dat anders de PIDs van de tweede ECU juist weer
  uit het profiel had gegooid. #587: IUPR knipt op NODI. #588: 40 WMI's erbij.
  #589: e-CVT alleen bij Toyota/Lexus/Ford/Suzuki; RPM_CONST en RATIO_CONST
  leunden stil op "hybride ⇒ cvt" en kregen een eigen hybride-voorwaarde.
- **Grenzen.** Waarden bij OBDb-auto's zijn aangenomen (stationair, warm);
  29-bit ECU-adressen, opvulbytes en foutcodes ook. Een volle bus, UDS en
  mode 06 buiten de opname blijven voor `CAMPAGNE`.


---

## 22-10-2026 — #526 afgesloten: vervolgdelen, gemeten in D1

- **Punt 4 bleek achteraf meetbaar.** Een vervolgdeel heeft als invoer precies
  invoer + uitvoer van het deel ervoor (plus de "ga verder"-zin), dus een
  self-join op `kasboek` vindt ze zonder deelnummer. Over 10-09 t/m 20-10:
  39 AI-regels, **6 vervolgdelen in 5 analyses**, 54k van 813k invoertokens
  (6,7%) en 39 van 591 credits.
- **Deel 1 stopte telkens precies op het plafond van de aanroeper** (600, 1600,
  4000), deel 2 schreef daarna 9 tot 1009 tokens. Het plafond was dus te
  krap, niet het rapport te lang. Oplossing: `apiFetch` vraagt 2× het plafond
  (max 8192, de Worker-grens). Uitvoer kost alleen wat er komt; het model ziet
  het plafond niet. De vervolglus blijft als vangnet, en draagt nu `pl_deel`
  zodat het kasboek "vervolgdeel N" toont.
- **Prompt caching afgewezen**: de schrijfopslag (×1,25) valt op élke call om
  6,7% van de invoer te besparen. Duurder dan het probleem.
- **Punt 5 (goedkoper model)**: besluit beheerder 22-10-2026 — alles blijft op
  Sonnet 5, één tarief. Haiku 4.5 staat wel in de toegestane lijst van de Worker.

---

## 21-10-2026 — #524 afgesloten: wat er van de drie vragen over is

- **De logregel** was op 15-10 al hersteld (`meld()` na `volgServer()`); nu
  ook nagebouwd in `test-saldokop.js` met de getallen van die avond.
- **"saldo 100" bij het laden** kwam uit de opslag van het toestel, niet van
  de server. Waarom dat getal toen hoger stond dan wat de app een paar
  minuten later dacht, is niet achterhaald en is niet meer na te gaan; het
  doet er ook niet meer toe, want geen regel in het logboek leunt er nog op.
  De laadregel zegt nu wat het is.
- **116k invoertokens** kwamen van `PLEigen.zoekOnline` met `web_search`.
  Die functie is met #526 weggehaald (OBDb in plaats van een AI-zoektocht),
  dus de voorgestelde opslag voor zoekopdrachten in `preflight` is niet meer
  nodig.
- **Afkappen op 0** in de Worker is bewust: de schatting vooraf kan te laag
  zijn, en een klant met 15 tokens krijgt de analyse van 85 en zakt naar 0.
  Het kasboek noteert het tekort. Dat staat nu in de helptekst.

## 21-10-2026 — Het oordeel van de app kende geen toestand

**Wat er gebeurde.** Bij de conditiecheck schreef de app een oordeel per
systeem, en het AI-rapport daarna noemde dat oordeel "te kort door de bocht".
De AI had gelijk: `beoordeel()` in `pidlane-verzamel.js` toetste elk monster
tegen één vaste band, en de alarmgrens ging af op één monster. De AI krijgt
wél de toestand van de motor mee (regel 6 en 7 van de systeemprompt).

**Wat er veranderde.**
- Eén monster over `dH`/`dL` is "let op" met "uitschieter", niet "afwijkend".
  Dezelfde regel gold al sinds 20-10 voor de waarschuwingsgrens; hij geldt nu
  voor alle drie de grenzen (ook PID_LET_OP).
- `PID_TOESTAND` in `pidlane-data.js`: monsters in een toestand gaan langs
  een eigen grens. De toestand komt uit 010C en 010D (`toestandUit()`); is
  die er niet, dan geldt de vaste grens — een ontbrekende reeks maakt het
  oordeel nooit milder.

**Waarom deze vier, en waar de getallen vandaan komen.**
- *Accu bij het starten (0142).* De startmotor trekt de spanning omlaag;
  9,6 V is de gangbare ondergrens voor een gezonde accu tijdens het starten
  (vuistregel uit de werkplaats, geen fabrieksnorm). Venster: 5 s vóór tot
  3 s na de overgang van < 400 naar ≥ 400 rpm.
  [youcanic](https://www.youcanic.com/glossary/cranking-test/)
- *Motorbelasting (0104).* Berekende belasting is gedefinieerd als luchtstroom
  gedeeld door de maximale luchtstroom bij vol gas: bij vol gas hoort 100 %,
  ook op een turbo. `wH:90` gold dus juist bij gezond optrekken. Stationair
  blijft de grens. [MOTOR, dec. 2015](https://www.motor.com/magazine-summary/driveability-corner-december-2015/)
- *Inlaatlucht (010F).* Stilstaand warmt de lucht op onder de motorkap
  (heat soak) en zakt bij wegrijden; dat is gewoon gedrag, geen fout.
- *Kortetermijntrim (0106/0108).* Springt bij elke gasverandering; de ±10 %
  geldt voor een constant toerental, de langetermijntrim is het signaal. Daarom
  telt de waarschuwingsgrens pas als 25 % van de monsters erbuiten ligt. De
  langetermijntrim (0107/0109) houdt de oude regel.
  [Rick's Free Auto Repair](https://ricksfreeautorepairadvice.com/fuel-trim-what-the-numbers-mean/),
  [MEMS FCR](https://memsfcr.co.uk/2020/07/10/understanding-fuel-trim-in-detail/)

**Wat dit niet oplost.** Koud/warm zit er nog niet in (koelwater als
toestand), en een gesloten of open regelkring (PID 0103) ook niet. Of de 25 %
voor de kortetermijntrim goed ligt, zegt pas een rit: blok 5, "toestandgrens".

---

## 21-10-2026 — Minder AI-tokens: eerdere rapporten als kern, korte vragen naar Haiku

Eerdere rapporten gingen als context mee met hun begin (sessie tot 1.800,
voertuig 1.300 tekens per rapport). Dat begin was meestal voertuiggegevens en
een sensortabel die de analyse al vers krijgt. `plRapportKern()` neemt nu
conclusie en advies (via `PLRapport.leesAI`), hoogstens 600 tekens.

Korte vragen zonder meetdata gaan naar `AI_LICHT` (Haiku 4.5, ruwweg een derde
van Sonnet). Het tarief per credit (`tegoedTarief`) is gelijk voor elk model,
dus dat voordeel komt niet bij de klant terecht zolang dat zo blijft. Prompt
caching is bewust niet meegenomen: dan moet `tegoedKosten()` ook de
cache-tokens afrekenen, en dat is een eigen PR.

---

## 20-10-2026 — STAT_RPM: de schommeling rond het verloop, niet het wegzakken (#567)

Rit van 20-10 (Mazda CX-5): om 19:02:25, 14 s na een stop, "ruw stationair"
met 238 rpm IQR en **26 %** richtingswisselingen. De poort tegen een
wegzakkend fast-idle (28-08) keek alleen of de reeks van richting wisselde, met
25 % als grens. Dat vangt een *zuivere* daling (0 %); een daling met ruis erop
haalt 25 % gewoon — op een nagebouwde reeks 1100→710 rpm met ±15 rpm ruis zelfs
56 %. De IQR mat daarna het wegzakken zelf.

Eerst geprobeerd: een lineaire trend eraf. Een wegzakkend toerental is een
kromme, dus de bocht bleef als schommeling over. Kwadratisch werkt (die reeks:
154 → 24 rpm), maar één parse-hik trok de fit scheef en werd zelf een melding
van 75 rpm — de toets "één losse uitschieter vuurt niet" werd rood. Daarom
gaan eerst de punten buiten 3× de ruwe IQR eruit (Tukey "far out"); bij een
daling of echte ruwloop is de ruwe IQR zo groot dat er niets afvalt.

Echte ruwloop blijft ~200 rpm, de airco-vorm van 27-08 ~190 rpm. **Niet
bevestigd op de echte reeks**: die zat niet in het logboek (geheugen-cap).
**Bestaand gat, niet aangeraakt:** een trage pendel (twee golven in 5 s) haalt
de richtingstoets niet (22 %), met of zonder deze wijziging.

## 20-10-2026 — De analyses naast elkaar: meetfase en aanlevering gelijkgetrokken

Alle AI-aanroepen vergeleken op vijf punten: gaat er een **meetfase**
(`PLVerzamel.meet`) aan vooraf, krijgt de AI de **samenvatting over het
venster** (`promptBlok`), draagt de aanlevering (#188) een **vraag**, klopt het
**profiel** met de meting, en staat het **DATAKWALITEIT-blok** er één keer in.

**De beste opzet was de AI-monteur (`runQuickAI`)**: meetfase met profiel,
samenvatting, `callAI` met vraag en profiel, rapportblok. Maar ook die stuurde
het kwaliteitsblok en de correlatielijst twee keer — in de prompt én via de
aanlevering, die ze sinds 11-09 zelf toevoegt. Dat bleek de vorm van bijna
alles:

| analyse | meetfase | vraag | profiel = meting | dubbel blok |
|---|---|---|---|---|
| AI-monteur / AI-rapport | ja | ja | ja | **ja** (kwaliteit + correlatie) |
| Brandstof | ja | ja | ja | **ja** |
| Oorzaak uitwerken | ja | ja | **nee**: mat de selectie, beloofde `emissie` | **ja** |
| Datalog | bron | ja | (bron) | **ja** |
| Onderhoud / EV | ja | ja | ja | **ja** |
| Lange rit | ja | ja | ja | nee (blok berekend, nooit gebruikt) |
| Totaalcheck | twee delen | ja | ja | **ja** |
| Totaalcheck-verdieping | focus | ja | **nee**: één systeem, dekking over heel `totaal` | nee |
| Diepe storingscheck | ja | **nee** | — | nee |
| Klimaat (airco/winter) | bron | **nee** | — | nee |
| Opname (pidRec) | eigen buffer | **nee** | — | nee |
| AI-Automonteur (vrije vraag) | nee | ja | — | **ja** |
| Koop: prijs, lease, inkoop | — | **nee**, betaalde wel het meetblok | — | — |
| Rapport herzien | — | **nee**, kreeg de meting van nú bij een rapport van toen | — | — |

**Wat er veranderde.** `PLVerzamel.aanlevering(uit, vraag, profiel)` maakt de
aanlevering uit het meetresultaat: het profiel komt uit de meting (alleen een
meting uit een gegeven bron mag er zelf een noemen), en `zichtbaar` is de lijst
sensoren die `promptBlok` liet zien. Het eigen blok op de aanroepplekken is
weg.

**Herzien, dezelfde dag (#565).** Eerst oordeelde `PLAanlevering` over dekking
∪ zichtbaar. Dat was één dubbeling te weinig opgeruimd: `promptBlok` beoordeelt
elke sensor die hij toont al zelf, over het hele venster (MEETKWALITEIT
TWIJFELACHTIG), terwijl de aanlevering naar de live waarde van nú keek. Een
onmogelijke piek midden in de rit en een nette waarde bij het stoppen gaven
dan "meetfout" en "betrouwbaar" over dezelfde sensor. Nu is het dekking
**min** zichtbaar: wat de samenvatting toont, is daar beoordeeld. Prijs, lease, inkoop en de herziening krijgen
`{meet:false}`; de verdieping krijgt de PID's van zijn systeem als dekking.
`test-verzamelroutes.js` stelt nu per route dezelfde vijf vragen; tegen de oude
bron werden er 20 van de 71 rood.

**Ronde 2 (#565).** De AI-Automonteur en de opname krijgen de samenvatting via
`vanBron` (de Automonteur over `pidHist`, zonder verzamelscherm: tien seconden
meten vóór elke vraag maakt een vraagvenster een formulier). Onderhoud, EV en
lange rit zetten na de meetfase geen profiel meer aan — na een rit zette dat
een selectie aan die de rit nooit had, en zei de dekking "geleverd" over
sensoren die niet in de samenvatting stonden. Het ritrapport en de
totaalcheck-verdieping geven `zichtbaar` mee.

## 20-10-2026 — "Er is iets mis" opnieuw: eerst wat, dan wanneer; en tractie-ingrijpen (#560)

**De intake.** Begon met "Wanneer merk je het?" (vijf vaste keuzes, één
antwoord), dan een verplicht tekstveld, dan het lampje. Uit het gebruik: te
beperkt, en het paste vaak niet. FIXD en BlueDriver beginnen bij de foutcode;
een klacht zonder code hebben ze niet. Een monteur vraagt eerst wát je merkt en
dan wanneer, en meer dan één antwoord is normaal. Nu: tegels uit
`PLOnderzoek.KLACHTEN` (meer mag, plus "Vreemd geluid of trilling"), zelf
beschrijven met live herkenning (`klachtUitTekst`), een foutcode die je al
hebt, en "Ik merk niets bijzonders" als algemene check (de totaalcheck
bovenaan het plan). Daarna de momenten van `PLOnderzoek.WANNEER` plus altijd
en onvoorspelbaar; daaruit volgt de meting (`metingUit`). Het onderzoek krijgt
alles mee, dus zijn intake staat al ingevuld.

**Een opgegeven code is voorkennis, geen meting.** Dezelfde `CODEREGELS` als
een uitgelezen code, maar met de helft van het gewicht en hoogstens
`VOORAF_MAX` per verdenking: twee codes van de garage bevestigen niets, de
auto beslist.

**Het probleem onderin.** Een keuzescherm zonder knoppenbalk (`.wz-foot` leeg)
had 6 px onderrand: de laatste keuze lag achter de Android-knoppen. Nu
`calc(24px + --pl-sab)` als de balk leeg is.

**Tractie (#560, methode 3).** Koppelreductie (pedaal blijft, gasklep zakt) en
wielspin (toeren springen omhoog bij vast pedaal en vallen terug), per rit in
`cd.tc`. De valkuil was schakelen: een automaat neemt bij elke schakeling zelf
gas terug, en terugschakelen verhoogt de verhouding blijvend. Daarom beslist
de vólgende tik (verhouding nog gelijk = zelfde versnelling). Ook een
gaspedaal dat seconden niet ververst is, zegt niet dat iemand het vasthield:
alleen verse monsters (`_pidLastUpd`). Op tikken van 2 s mis je korte pieken,
en remingrepen zijn via mode 01 niet te zien: het advies zegt "mogelijk" en
de bron zegt dat. Methode 1 (mode 22 in de ABS-module) en 2 (ATMA) staan nog
open in #560.

**Pompprijzen (#505).** `PRIJS` stond op 1,95 / 1,70 / 0,85; CBS gaf op
13-07-2026 2,297 / 2,149 / ±0,95. Het MRB-model is niet nagekeken: dat vraagt
de rekenhulp van de Belastingdienst.

---

## 20-10-2026 — Drie dingen uit het gebruik: verversen, Handmatig, thema's

**Adapterpaneel onder Handmatig.** Het knoppenvak plakt sinds 02-10 onderaan
(`position:sticky`, "alle knoppen onderin"). Onder Handmatig kwamen daar
tempo, groep en de verbindingsknoppen (#394) bij, en werd het vak hoger dan
het scherm: de getallen erboven waren niet meer te zien, precies wanneer je
wilt weten wat je knop doet. Een eigen schuifbalk in het vak werkt niet: het
paneel tekent elke 2 s opnieuw en zet hem terug. Nu plakt het vak alleen bij
de automaat, en staat bovenaan de handmatige knoppen een strook met de bus
van nú naast die van vlak vóór de laatste wijziging (`_merkWijziging`,
`effect()`). Oordeel pas na het venster van `PLBus.stats()` (10 s); "bus
bezet" krijgt geen oordeel, want hoger is daar niet beter of slechter.

**Thema's in de gewone weergave.** Op 18-10 bewust alleen op het volle
scherm ("uit volledig scherm is gewoon weer standaard"). Op 20-10 andersom
gevraagd: ook in Visueel zelf. Standaard is daar de gewone meter, zodat wie
niets kiest niets ziet veranderen.

---

## 20-10-2026 — Eerste rit met de nieuwe totaalcheck: vijf fouten uit één rapport

Rapport "Rijdeel van de totaalcheck", CX-5, 13:29. Meting 6:11 min, "waarvan
20 s rijdend" — terwijl er minuten gereden was.

1. **Rijtijd liep niet vol en terug.** `plMeetRijSec()` telt uit
   `pidHist['010D']`, en `updPID()` houdt daar 120 monsters van. De snelheid
   komt op ~6 Hz binnen: 120 monsters is 20 s. Daarboven schuift het oudste
   rijstuk eruit, en als er een stoplicht in zat liep de teller terug. Dat gat
   bestond al sinds §16, maar viel niet op: wie rijden nodig had, ging via de
   ritanalyse, die elke fase volledig bewaart. Nu houdt het verzamelscherm een
   eigen buffer bij (`EIGEN_MAX`, op de tik van 2 Hz) en een eigen rijteller
   (`rijTel`), en geeft die aan `plMeetTekort(niveau, extern)` — alleen
   ophogen. Ook de uitslag en het rapport lezen die buffer: de accuspanning
   had in het rijdeel 1 monster.
2. **"Sensor staat exact vast".** De lijst van `dynamisch` in
   `assessPidQuality` had 07 (langetermijntrim: een geleerde waarde) en 13
   (een bitmap van welke O2-sensoren er zijn). Gasklep en snelheid staan bij
   stilstand vanzelf stil. De AI las het als "sensorbevriezing door de
   herverbinding" en schreef dat als waarschijnlijkste oorzaak.
3. **Trim 10,2 % als "let op".** Eén monster over de waarschuwingsgrens van
   120. Sindsdien telt een waarschuwing pas vanaf twee monsters (of een korte
   reeks); de alarmgrens telt nog steeds op één.
4. **"Rijden koud" bij 90 °C.** Koelwater kwam eens per ~6 s binnen, de
   tijdlijn zoekt binnen `TOL_MS` (2,5 s): zonder monster las de motor als
   koud. Nu de dichtstbijzijnde binnen `TRAAG_MS` (60 s).
5. **Een testplan van acht keer "niet uitgevoerd".** De regels van de
   samenhang lopen op elke meting mee; ze zijn alleen gevraagd in het volledig
   onderzoek. Het rapport noemt nu alleen wat uitgevoerd is, ook bij §8. En
   het rapport ging over het laatst gemeten deel; nu over beide
   (`PLTotaal.rapportMeting`).

**Niet aangepakt.** De AI noemde 540–560 tpm warm stationair "licht laag"
tegen 600–900. Dat is een referentie van de AI, niet van de app; of het bij
een SkyActiv-G klopt is een vraag voor een rit met een tweede auto.

---

## 20-10-2026 — De totaalcheck uit week 1 vervangen: stilstand, rijden, verdiepen

**Wat er stond.** Een vragenlijst van zeven vragen (ja/soms/nee) die de
uitslag als "Bestuurder"-regels kreeg, daarna het verzamelscherm op niveau
`rit` — en dat eist 90 s rijden, dus stilstaand was de enige uitweg
"🚗 Rijtest starten": de ritanalyse van tien minuten in vijf fases van twee
minuten. De antwoorden zeiden niets wat de meting niet zelf zag ("koelwater
stabiel?" naast een gemeten koelwater), en de fases vroegen een route.

**Wat andere apps doen.** FIXD en BlueDriver lezen foutcodes, readiness en
freeze frame en leggen de code uit (BlueDriver met een database van
gemelde reparaties, FIXD met ernst en kosten); live data is een grafiek die de
klant zelf leest. Carly is vooral merkcodering. Geen van drieën oordeelt over
live waarden in hun toestand. Dat is hier het verschil, en het zat al in de
app (PLVerzamel.beoordeel over het hele venster, PLSamenhang); het werd alleen
nooit per toestand toegepast.

**Gekozen.** Twee delen, elk beoordeeld op alleen zijn eigen monsters:
`PLTotaal.deelHist()` splitst op de snelheid van het dichtstbijzijnde
snelheidsmonster, met dezelfde grens als de meetpoort (`MEET_RIJ_KMH`). Een
monster zonder snelheid binnen `MEET_RIJ_GAT_MS` telt in geen van beide:
liever minder monsters dan een stilstaande waarde in het rijdeel. Het rijdeel
is hetzelfde verzamelscherm zonder rijtest-knop en met een kwartier tijd;
het stopt vanzelf als de poort genoeg rijtijd ziet.

**Bewust niet.** Grens "stil" is ≤ 15 km/h, niet 0: stapvoets telt als
stilstand. Een eigen stationair-grens zou een tweede tabel naast die van de
poort zijn. Mode 06 (misfire-tellers) zit er niet in: de scan kost seconden
per MID en staat al in het foutcodescherm; als dat nodig blijkt, is het een
eigen categorie. De focusmeting zet alleen de sensoren van de categorie aan
(`ensurePIDListActive`), zodat ze vaker per seconde langskomen — of dat op de
CX-5 merkbaar sneller is, is een vraag voor de rit (CAMPAGNE).

---

## 20-10-2026 — De winter: weer zonder locatie, en wat er bewust niet in zit (#555–#560)

**Locatie.** Het plan in #556 was GPS, afgerond op ±10 km. Bij het bouwen bleek
dat de app sinds 21-08-2026 bewust locatievrij is (`test-geen-gps.js`, de
Data safety-verklaring, het manifest). Gekozen is een plaats uit een lijst van
44 steden: alleen het id gaat de telefoon uit, de coördinaten staan alleen in
de Worker, en Open-Meteo ziet het IP-adres van de klant niet. `privacy.html`
zegt het erbij; "Geen locatiebepaling" blijft waar. De akkoordtekst van Mijn
voertuigen ging naar `2026-10-20`: het winterprofiel en de buitentemperatuur
per rit zijn nieuwe verwerking, dus een eerder akkoord vervalt.

**Open-Meteo was vanuit de bouwomgeving niet bereikbaar** (time-out). De
vorm van het antwoord in `test-weer.js` is daarom nagebouwd naar de
documentatie (`daily.time`, `temperature_2m_min/max`, `precipitation_sum`,
`snowfall_sum`). Klopt een veldnaam niet, dan geeft `/weer` 502
`weer_onleesbaar` en toont de kaart "geen verwachting" — zichtbaar, niet stil.

**Vaseline staat er bewust níét in.** Het lag in de brainstorm voor de
deurrubbers; het is aardolie en laat EPDM opzwellen. Het advies noemt
siliconenspray, glycerine of talk en zegt waarom geen vaseline.

**Tractiecontrole (#560) is niet gebouwd.** Methode 3 (pedaal tegen gasklep,
toerental/snelheid tegen de versnelling) vraagt monsters van een paar
honderd ms; de ritwaarnemer van `PLGarage` tikt elke 2 s, en `0149`/`0111`
worden niet standaard gepold. Dat is een eigen stuk werk, niet iets om in
deze PR mee te nemen. De accu-koudstartmeting ook niet: die vraagt eerst een
rit met de adapter tijdens het starten.

**De bandentabel is een model.** `bandenStand()` is een stuksgewijze lijn
door de richting uit bandentests (ADAC, TÜV); er staan geen remwegpercentages
in beeld, alleen kleur en woord. Het omslagpunt van 7 °C is een vuistregel.

---

## 19-10-2026 — Een Bose-speaker als eerste OBD2-kandidaat

Logboek 19-10 19:04: de SPP-scan gaf 21 apparaten, het logboek noemde er
twee "OBD2 adapter" — "LE-Bose Revolve SoundLink" en "OBDLink MX+ 90011" —
en `connectSPP()` verbond met de eerste. Mislukt na 6 s, daarna een volle
tweede ronde (BLE 12 s) voordat de OBDLink aan de beurt kwam.

Oorzaak: twee naamlijsten. `OBD_NAME_RX` (BLE-pad) was streng; de lijst in
`connectSPP()` en de regex in `btDiagDevice()` hadden een kale `'link'` en
`'scan'`, en `SoundLink` bevat `link`. `NON_OBD_RX` had wel `speaker` maar
die naam zegt dat niet. Nu één oordeel, `isObdNaam()`, en `v-?link` in
`OBD_NAME_RX` zodat vLinker/V-LINK dat ruime `link` niet nodig hebben.
`find()` pakt nog steeds de eerste match in scanvolgorde, niet de beste;
met één oordeel is dat pas een probleem als twee echte adapters in de buurt
zijn.

## 17-10-2026 — Het vierde VIN-pad: de vstate naar de expert

`buildVState()` in `pidlane-remote.js` zette `veh.vin` onbewerkt in de
momentopname die de local bij elk verbinden naar de Worker stuurt. De Worker
bewaarde die in de Durable Object-opslag (`storage.put("vstate")`) voor late
instappers en gaf hem door aan elke expert, die hem op zijn beurt in
`vehicleInfo.vin` zette. De tabel in §7 noemde vier paden en dit was een
vijfde — dezelfde vorm als #102: het pad werd niet gezien omdat het geen
"log" of "Airtable" heette. Gevonden bij het bouwen van de voorkennis voor de
expert, niet door een test: geen enkele toets keek naar de vstate.

Gedicht aan twee kanten. De app stuurt alleen WMI en het pseudoniem van
`_vlVinPseudoniem()` (async, dus de eerste vstate heeft alleen de WMI en er
volgt een tweede). De Worker haalt met `vstateZonderVin()` een `veh.vin` eruit,
óók uit een vstate die al in de opslag stond — een oude app-versie in het veld
blijft hem tenslotte sturen. De expert zet het pseudoniem niet in
`vehicleInfo.vin`: dat is geen VIN, en een tweede keer pseudonimiseren gaf
een ander id dan dat van de klant.

---

## 17-10-2026 — De RDW zei "afgehandeld" en "geen oordeel"; de app las "open" en "onbekend"

Gevonden in het logboek van de CX-5 van 17-10-2026, 00:11: *"Terugroepacties
R054XD: 1 openstaande terugroepactie"* drie regels onder een RDW-vlag die
`Nee` zei, en *"RDW weggelaten — Tellerstandoordeel: onbekende RDW-status"*.
Nagemeten op de open data zelf:

- **Terugroepacties.** `t49b-isb7` kent twee statussen: `O` "Openstaande
  terugroepactie" (1,0 mln regels) en `P` "Producent heeft herstel gemeld"
  (4,8 mln). `PLRecall` las alleen de tekst, tegen een lijst met `hersteld`
  erin — en "herstel gemeld" bevat "herstel", niet "hersteld". Elke
  afgehandelde actie stond dus als open, in de koopcheck, de kentekencheck,
  de herinneringen en de AI-prompt. Bij vier van de vijf auto's met ooit
  een actie. Nu beslist `code_status`; de tekst is terugval, met "herstel
  gemeld" erbij.
- **Tellerstandoordeel.** De RDW kent vier waarden: Logisch (8,3 mln),
  Onlogisch (0,3), Geen oordeel (3,4) en Niet geregistreerd (4,9). De
  koopcheck liet alleen wat `/logisch/` matchte door; de andere twee gingen
  weg als "onbekende RDW-status", bij de helft van alle kentekens. De tegel
  zette bovendien alles wat geen Onlogisch was op groen ✅.
- **Veldnamen.** `PLRecall` gokte de namen van `j9yg-7rg9` en `9ihi-jgpf`
  ("weet je de echte namen, scherp dan VELD_VOORKEUR aan"). Ze staan in de
  metadata: `omschrijving_defect`, `mogelijk_gevaar`,
  `publicatiedatum_rdw_dt`. Geen van de drie stond in de lijst, dus omschrijving
  en risico kwamen alleen onder de uitklapper.

**De les is dezelfde als bij OBDb:** de vorm van een bron werd één keer
aangenomen en nooit nagemeten. De bronnencontrole (`/admin/bronnen`) bewaakt
nu ook de woordenlijsten van `tellerstandoordeel` en `code_status`; een nieuwe
waarde maakt de bron "kapot" in beheer, in plaats van stil verkeerd gelezen.
Tests: `test-rdwwaarden.js`, `test-bronnen.js` deel 4b.

## 16-10-2026 — Er is iets mis: het bord terug naar de klant, en eerst lezen wat er al ligt

**Herziening van het besluit van 07-10-2026** ("een klant ziet de stap en de
conclusie; het bord is werkgereedschap voor de garagemodus"). Gebruikers met
een eigen OBD-adapter snappen trims en sensoren; wat zij misten was niet
eenvoud maar het bewijs. Bij een lastig probleem ís het bord de uitkomst. De
mutatie die het bord voor klanten verbood is vervangen door de omgekeerde.

**Wat er lag en niet gebruikt werd.** `PLFoutcodes` las het freeze frame, de
tellers sinds wissen (0131/0130/0121) en de readiness al in, maar het
onderzoek woog alleen de codes. De lange-termijntrim van bank 2 (0109) werd
nergens gelezen, en een rit of datalog met trims en toerental lag ongebruikt
naast een onderzoek dat de gebruiker om 2500 tpm vroeg. Professionele
software (Snap-on Fast-Track/SureTrack, Bosch ESI EBR/SIS, Identifix
Direct-Hit) begint per code met wat er al bekend is en filtert pas daarna de
tests; de werkwijze van een monteur begint met het freeze frame vastleggen.

**Bewust niet:** een eigen database met bevestigde reparaties ("Real Fixes")
— besloten 16-10-2026, geen terugkoppeling van gebruikers. Grenzen (trim
±10–15 %, bankverschil 10 %) verschillen per bron; ze staan als aanwijzing,
lichter gewogen dan een gecontroleerde meting.


---

## 17-10-2026 — Wat OBDb per merk oplevert, en wat de app ermee weggooide (#541)

Onderzocht op de OBDb-bestanden van 27 populaire modellen in NL. OBDb heeft
bijna overal veel codes (Kia Sportage 884 signalen, Toyota Corolla 996, VW
Polo 1146). Maar wat de app ervan aanbood, was op 16-10 bij veel merken nul:

| reden | merken | wat er nu mee gebeurt |
|---|---|---|
| afwijkend antwoordadres (70E → 778, 6A2 → 682) | VAG, PSA/Opel | nog niet bruikbaar: vraagt ATCRA en eigen flow control, op geen auto nagemeten. Geteld en genoemd in de tekst |
| extended addressing (`eax`) | BMW | idem |
| 29-bit in korte OBDb-notatie (`DA10`) | Fiat, Honda | **nu bruikbaar**: wordt `18DA10F1` |
| lijst afgekapt op 60 zonder volgorde | Audi, Seat, Toyota | **nu op waarde**: laadspanning, laadtoestand, accu, banden, olie, ATF eerst |
| `laadRol` kende de namen niet | Renault, Nissan, Volvo, VAG | **nu herkend** ("set point", "request", "charge level") |
| `laadRol` zag drempels en de tractie-accu voor de 12V-accu aan | Ford, BMW, hybrides | **nu uitgesloten** ("too low for start/stop", "Minimum state of charge", "State of charge battery management system") |
| Skoda Octavia: het bestand heeft geen commando's | — | gat in OBDb |

**Een stille fout die hierbij boven kwam.** `parsePID` haalde bij elk antwoord
alle niet-hex tekens weg, ook de framenummers en de lengteregel van een
meer-frame-antwoord. Vanaf de vijfde databyte van een mode 22-antwoord schoof
alles daardoor een halve byte op: een eigen sensor met E–H in de formule gaf
een verkeerde waarde, zonder melding. Mogelijk de reden dat 22F470 (turbodruk,
D en E) "werkt niet" heette. Mode 01 had die regel al sinds fase 4
(`splitBatchResponse`); nu ook `parsePID` en `PLEigen` (`plIsoTpHex`).

**OBDb zegt iets over het model, niet over de variant.** De CX-5 heeft 13
turbosignalen omdat het bestand ook de 2.5T dekt. Uit OBDb volgt dus geen
kenmerk van déze auto; daarvoor blijft het bewijs van de meting zelf nodig.

## 16-10-2026 — Mode 06: zestien keer "krap" tegen grenzen die er niet zijn

Op de CX-5 meldde de zelftestlijst 16 tests "krap binnen de grens": 0
ontstekingsmissers tussen 0 en 65535, VVT −5 tussen −1500 en 32767, de
katalysator 153 tussen 89 en 65535. De marge was de afstand tot de
dichtstbijzijnde grens gedeeld door de breedte van het venster. Een grens op
het uiterste van het getal (0 of 0xFFFF unsigned, 0x8000/0x7FFF signed) is
geen grens maar "aan deze kant niets": 0 missers ligt "op" de ondergrens en is
de beste waarde die er is, en een venster van 65535 breed maakt elke afstand
klein. `naarPromptRegels()` gaf die "krap" aan de AI.

Nu: twee echte grenzen → zoals het was; één echte grens → afstand gedeeld door
die grens; geen echte grens → geen marge, nooit krap. Een test met min = max =
waarde (2459–2459) blijft "ok": daar zegt de ECU alleen zijn waarde, zonder
venster. `test-mode06.js` gebruikt de waarden van de CX-5.

## 16-10-2026 — De derde poort: een regel die voor déze auto niet geldt (#532)

**Herziening van #531.** Daar stond: vijf plekken oordeelden met een vaste
grens over de laadspanning. Bij de inventaris voor #532 bleken het er **elf**:
gemist waren `onderzoek.js` `laden` en `laden_belast` (die gaan als feit het
betaalde rapport in), `onderdeel.js` `dynamo`, `caravan.js`, `totalcheck.js`
(`x_laadspanning` en de monitortegel) en de vloer van `conditie.js` `lv`. Op de
CX-5 kon "de dynamo laadt niet genoeg" dus nog steeds in een rapport komen.

**Koelwater had er ook elf**, van 100 tot 118 °C. Op 04-10 was `ECT_HOOG`
aangepast voor VAG/BMW (kenveldthermostaat, 105–112 °C), de andere tien niet:
een gezonde Golf op 108 °C was tegelijk "Koelwater loopt op" (bevinding, naar
de AI), "te warm" (onderzoek, het rapport in) en rood op het scherm.

**Waarom het in elke analyse terechtkwam:** `correlationLines()` zet elke
afgegane bevinding als regel in de AI-prompt. Een regel die niet voor de auto
gold werd zo een stellige AI-conclusie. De AI kreeg wel "bij twijfel
verifiëren", maar zag niet dát de regel twijfelachtig was.

**Wat er gebouwd is:** `PLKenmerk` (§11 van het contract). Elke plek die een fout meldt
lezen nu één grens per grootheid; bevindingen, watchers, systeemtests,
onderzoek en `PID_LET_OP` noemen hun voorwaarden. Tussendoor ook:

- `map_idle` stond in groep *universeel* en zakte op elke diesel (geen gasklep);
  nu *benzine*. `STAT_MAP` kreeg dezelfde voorwaarde.
- `PID_LET_OP['010B']` max 110 kPa gaf "let op" op elke turbo bij gas geven;
  de bovengrens geldt nu alleen bij bewezen geen turbo.
- De bevinding `thermostaat` ging af na **40 monsters**; bij een snelle pollus
  is dat een halve minuut. Nu: 10 minuten draaien (011F, anders de reeks).
- `batt_rust` bovengrens 12,9 V keurde een volle accu net na het rijden af
  (oppervlaktelading); nu 13,3.
- Twee stille `catch`-blokken (`runCorrelationEngine`, `bscCurrentBand`) melden
  nu wat er misging.

**Niet gedaan, en waarom:**

- *Stationaire rust* (`idle_stab` ± 50 tpm, onderzoek `stationair` > 180 tpm):
  airco, slim laden en cilinderuitschakeling geven onrust, maar geen van drieën
  is één kenmerk dat aan of uit staat. `STAT_RPM` noemt de airco al.
- *Wintercheck van de koopcheck* ("warmt traag" > 420 s): hangt af van de
  buitentemperatuur en of er gereden wordt, een omstandigheid en geen kenmerk.
- *CVT als keuze in het profiel*: `PLGear.automaat()` kijkt naar
  `transmissie==='automaat'`; een nieuwe waarde raakt de versnellingsindicator.
  CVT komt nu uit hybride (waarschijnlijk) of een antwoord van een mens.
- *Accustroom* (22402B): het teken is nog niet nagemeten (zie #531).

**De afweging die bewust is gemaakt:** zonder bewijs "niet te beoordelen" maakt
de app stiller. Op de CX-5 2018 is 12,4–13,2 V nu onbeslist tot de gevraagde
laadspanning (220304) erbij staat. Dat is de bedoeling: een verkeerde conclusie
is erger dan geen. Om te voorkomen dat alles onbeslist wordt geldt `gangbaar`
voor de uitzonderingen (LPG, CVT, hybride, breedband), en geven merk en
bouwjaar een *waarschijnlijk* dat afzwakt in plaats van zwijgt.

## 16-10-2026 — "Dynamo" op een Mazda die gewoon zuinig laadde

De klant kreeg vaak een dynamo- of laadspanningsmelding op de CX-5 (2018).
Vijf plekken oordeelden elk met een eigen vaste grens over 0142: de
bevinding `alternator` (< 13,0 V boven 1000 tpm), de rit-monitor
`LAADSPANNING` (< 12,7 V over 30 s), het accu-oordeel in Visueel (< 13,2 V),
de garagestatus (< 13,2 V) en het ritadvies (minimum < 13,0 V in twee
ritten). Een Mazda met slimme laadregeling vraagt bij een volle accu zelf
12,5–13 V; vooral de bevinding en de garage meldden dan op een gezonde auto.

Wat het verschil maakt kwam uit de OBDb-kandidaten van die dag: 220304
*Commanded generator voltage* (gaf 13,23 V, de accu 13,21 V) en 224028
*12V battery state of charge*. `PLEigen.laadOordeel()` vergelijkt gemeten
met gevraagd (marge 0,5 V) en valt terug op de laadtoestand (≥ 75 % en
≥ 12,4 V = bewust laag). Weet de auto niets, dan blijft de oude grens.

Niet gedaan, en waarom:
- **Accustroom (22402B) beslist niet mee.** Het teken is niet nagemeten: of
  +2,7 A laden of ontladen is, weet ik pas na een rit met gas los en
  remmen. Een oordeel op een verkeerd teken is erger dan geen.
- **De rol komt uit de naam**, zoals bij `bandRol`. Een klant die de sensor
  zelf "Laadspanning" noemt zonder "gevraagd", krijgt de oude grens.
- De bewaarde ritten (`min_accu`) weten niet wat er gevraagd werd; het
  ritadvies leunt daarom op de laatste `laadStaat` van het voertuig.

## 15-10-2026 — Waar de AI-kosten heen gingen: de zoektool (#526)

Kasboek 10-09 t/m 15-10, 25 klantcalls: 9 daarvan hadden 56k–116k tokens
invoer en < 2k uit, samen 445 van de 547 afgeboekte tokens (81 %). Allemaal
na 28-09, de dag van `zoekOnline()`: `web_search` met `max_uses: 5`, en de
zoekresultaten tellen bij Anthropic als invoer. Op 28-09 09:10 viel zo'n call
samen met 11 Mazda-codes in `kp_pid_bib`. Het kostenvenster rekende alleen
met de eigen vraag (±2 900 tekens → 7 tokens); de drempel uit #524 vangt
dat dus níét. De zoekopdrachten zelf werden ook niet doorberekend.

- **Vervangen door OBDb**, niet "eerlijker geprijsd". Per merk en model één
  JSON met code, adres en `fmt` (`bix`/`len`/`mul`/`div`/`add`). Nagemeten:
  OBDb `22 2A05` = `A*1373/100000` bar is dezelfde formule als die de AI in
  psi vond. Wat níét overkomt: BMW gebruikt extended addressing (`eax`), dat
  kan de eigen-PID-route niet — voor de BMW blijft er 0 over. En per code
  één formule, dus van een commando met vier banden komt alleen de eerste mee.
- **De Worker liet alles door.** Model, tools en elk ander veld gingen
  ongezien naar Anthropic. Nu een vaste lijst (`AI_MODELLEN`, `AI_VELDEN`).
- **Personeel en "tegoed uit" lieten geen spoor na.** Dat was een besluit
  ("het kasboek telt mutaties"), en het klopte als boekhouding, maar het
  maakte het verbruik van de beheerder onzichtbaar. Nu `ai-verbruik` met
  Credits 0 en zonder SaldoNa: de optelling van mutaties blijft kloppen.
- **Nog niet gemeten:** hoe vaak een rapport in drie delen komt (elk deel
  stuurt de hele invoer opnieuw). Met `pl_rol` in Details is dat nu na te
  tellen.

## 15-10-2026 — Een analyse van 85 tokens, en een logregel die "saldo 0" zei (#524)

Rit met de Hyundai i20, ingelogd als klant. Logboek: `Tegoed afgeboekt: -85
(saldo 0)`. Kasboek: Credits −85, **SaldoNa 15**, TokensIn 116 015,
TokensUit 945. Twee losse dingen:

- **De logregel was fout, de teller niet.** `apiFetch` roept eerst `boek()`
  aan (lokale schatting) en daarna `volgServer()` (het getal uit
  `X-PidLane-Saldo`). `boek()` schreef de logregel, dus met de tussenstand.
  Die tussenstand was `Math.max(0, _serverSaldo − 85)` op een lokaal saldo dat
  al lager stond dan de 100 van de server — waaróm het lager stond is niet
  achterhaald. Nu schrijft `meld()` de regel ná `volgServer()`, met de analyse
  erbij en "geschat" als de server geen getal teruggaf.
- **Welke analyse het was, stond nergens.** Vóór de afboeking stond alleen
  `apiFetch: key LEEG`. `apiFetch` stuurt nu `pl_rol` mee (profiel uit de
  aanlevering, anders de eerste zin van de prompt); de Worker haalt het eraf
  vóór Anthropic en zet het in `Details`. Waarom deze call 116k tokens invoer
  had, is daarmee nog níét beantwoord — dat zie je bij de volgende.
- **Het venster was één tik.** Er stond een kostenvenster, met een vinkje
  "niet meer vragen". Boven `bevestigDrempel` (10) moet het getal nu
  overgetypt worden, ook met dat vinkje aan, en ook voor de beheerder,
  personeel en "tegoed uit": daar komt de rekening bij de beheerder, en dat
  was precies wie het niet zag. Gevraagd was "wachtwoord opnieuw invoeren";
  dat werd het niet omdat er geen route is die een wachtwoord toetst zonder
  een nieuwe sessie te maken, en omdat overtypen het doel — geen blinde
  tik — al haalt zonder servercode.

## 15-10-2026 — Rondgang: zelfevaluatie op de demo-screenshots

Zes screenshots van de rondgang in demo, naast elkaar gelegd:

- **De eerste pagina was één "—".** "Vermogen en koppel" had in de demo
  alleen CA01 (versnelling, nog niet geleerd). De rondgang begint nu bij
  "Van pedaal tot motor", die elke auto heeft.
- **Verhoudingen klopten niet.** Abs. belasting (0143, schaal 0–400 %)
  stond naast belasting (0104, 0–100 %): 30 % leek leeg naast 34 %. Een
  paneel kan nu een gedeelde schaal dragen (`lo`/`hi`).
- **Losse vormen.** Eén staaf, trim of boog zonder buren werd een rij of
  een halve kaart; daardoor zag "Uitlaat en emissie" er als lijst uit en
  stond de tankmeter alleen op de linkerhelft.
- **Getallen zonder verband.** Inlaatdruk 110 en buitendruk 101 kPa en
  laaddruk 0,08 bar stonden op drie plekken; lambda en trims op twee
  categorieën, terwijl de trims juist de correctie op de sonde zijn. Nu
  per pagina een keten en een regel uit `duiding()`.
- **Niet opgelost, wel gezien.** (1) De aandrijfpil zei 3,5 L/u en de
  rij Verbruik 4,2 L/h op hetzelfde moment: twee bronnen
  (`PLAandrijving.brandstofLu` tegen 015E/CA02), en ook "L/u" tegen
  "L/h". (2) De demo geeft lambda 0,950 (rijk) naast een voorste
  smalbandsonde op 0,06 V (arm): een auto heeft op B1S1 het een of het
  ander. (3) Demo-luchtmassa 23 g/s bij 1674 tpm en 110 kPa inlaat bij
  een motor zonder turbo is niet geloofwaardig. Eigen issue, eigen PR.
- **Wat de duiding níét zegt.** Een slimme dynamo laat de spanning
  rijdend zakken tot ~12,4 V; daaronder pas "nakijken". Trims bij een
  koude motor (open regelkring) krijgen geen oordeel, en de katalysator
  alleen als de voorste sonde echt schakelt.

## 15-10-2026 — Mode 06: "EGR-systeem bank 5" was de kleptiming (#515)

Dezelfde Mazda-rit. De mode 06-tabel toonde vier tests als "EGR-systeem
bank 5" met grenzen als 32768 – 1500 en 64036 – 32767.

- **Namen.** `FAMILIE` deelde de MIDs per blok van zestien in (0x31–0x3F
  EGR, 0x41–0x4F kleptiming, …). J1979 doet dat niet: 0x31–0x34 is EGR,
  0x35–0x38 VVT, 0x39–0x3D EVAP, 0x41–0x50 sondeverwarming, 0x81–0x84
  brandstofsysteem, 0x85–0x88 laaddruk, 0xB0–0xB1 roetfilter. De tabel
  komt nu daaruit, en het onderzoek leest dezelfde tabel: daar woog een
  VVT- of EVAP-test als bewijs voor de EGR-klep. De indeling is uit het
  hoofd naar J1979 opgeschreven en niet naast de norm gelegd.
- **Teken.** Bij een onbekende UAS werden beide lezingen doorgerekend en
  bij verschil "onzeker" getoond. Maar min ≤ max moet kloppen: liggen min
  en max in verschillende helften, dan kan maar één lezing; in dezelfde
  helft geven beide hetzelfde oordeel. Het oordeel staat dus altijd vast,
  behalve bij een record dat in geen lezing klopt. De eerdere
  "tegenspraak"-toets ging over een geval met min > max unsigned — precies
  het geval dat de grenzen zelf beslissen.
- **Gewicht.** Een geslaagde VVT-test strept "distributie" niet weg: een
  gerekte ketting zie je eerder aan P0016 dan aan de VVT-monitor.

## 15-10-2026 — UDS 0x19: elf "codes" op een Mazda die geen fout hadden

Eerste rit met `PLUds` (Mazda CX-5 benzine). Het motorblok (7E0) gaf op
`19 02 FF` elf codes terug — P117A, P0421, P0171, P0172, P2096, P2097,
P0524, P2119, P2101, P2107, P0461 — alle met faaltype 00 en geen enkel
foutbit: de app toonde ze als "in het geheugen". Tegelijk stond het
gewone stoplicht (mode 03/07/0A) niet op rood.

Oorzaak: met statusmasker FF geeft een stuurapparaat elke code waarvan
*een* statusbit aan staat, en bit 4 en 6 betekenen "test nog niet
gedraaid" (sinds het wissen / deze rit). Mazda stuurt zo zijn hele lijst
bekende codes. `parse19` filterde op "status ≠ 0" en telde die mee.

Nu telt alleen een foutbit (0, 1, 2, 3, 5, 7). Het ruwe antwoord per
stuurapparaat gaat sindsdien naar het logboek (`UDS 7E0 RX: …`): het
logboek van deze rit was om 11:56:40 opgeslagen, de scan liep daarna, dus
de echte statusbytes zijn niet nagelezen — de verklaring past op het
beeld (alles 00-faaltype, niets actief) maar is niet uit de bytes bewezen.
Bij de volgende rit: logboek ná de scan opslaan.

## 14-10-2026 — Rijmodus: van vier getallen naar advies in beeld

De eerste opzet (zelfde dag) schakelde vanzelf bij een klein venster én een
verbinding, en toonde vier grote tegels: koelwater, toerental, accu, status.
Twee conclusies bleken fout.

- **De automaat.** De grens `w < 420` uit het oorspronkelijke opzetje zou een
  telefoon in vol portret (393-412 CSS-px) al als split-screen lezen; dat is
  vóór de eerste commit naar 340 gegaan. Maar ook goed afgesteld bleef het
  raden. Op verzoek is het nu een keuze: standaard uit, Meer → Mijn
  voorkeuren. Het venster bepaalt alleen nog de indeling (`kiesVorm`).
- **De vier getallen.** Op het toestel namen ze een derde van het scherm in
  en zeiden ze niets wat de app elders niet al zei. De ruimte is nu voor het
  advies van de monitor die loopt — het radertje (op/terug schakelen), de
  snelheidsboog met het doelstreepje en de verbruiksbalk bij de caravan, een
  stip per test bij de Rit-monitor — en de waarden staan in een strook.

Het schakel- en verbruiksoordeel stond inline in `caravanRenderLive`. Het
is eerst als `caravanSchakelAdvies`/`caravanVerbruikNiveau` uit die functie
getild (eigen commit, gedrag gelijk), zodat rijmodus en dashboard hetzelfde
zeggen. `caravanCheckRules` heeft nog eigen snelheidsvoorwaarden (speed > 10
of > 25) voor de tips; die zijn bewust niet gelijkgetrokken.

## 13-10-2026 — Contact uit werd gelezen als een slechte bus (#487)

Logboek 23:20 (Mazda CX-5, OBDLink MX+). Laatste antwoord 664 tpm, 0 km/u,
14,1 V; daarna alleen NO DATA, met een adapter die gewoon binnen 220 ms
antwoordde. In 0,5 s: groep 3→2→1, ATST 0x1C→0x32, multi-PID uit, en
pollbudget naar 74%. Elke bijsteller leerde van een antwoord waar niets in
zat. De accuspanning is géén signaal: de laatste 0142 was nog 14,1 V, want
de ECU valt stil vóórdat de spanning zakt. Het onderscheid zit in de
laatste snelheid. In D1 stond van dit moment niets — alleen `connect` en
tabwissels gaan naar de server — dus de rit van 21:18 was niet terug te
lezen. Het herverbindpad bij een slapende adapter (lege antwoorden) is niet
aangeraakt; dat is een vraag voor een rit.

## 13-10-2026 — Tanken herkennen aan het brandstofpeil (#469 stap 2)

Het peil (012F) klotst tijdens het rijden en bij optrekken; daarom telt alleen een mediaan over vijf metingen in stilstand. Het eerste plan vergeleek elke tik met de vorige, en dat mist het tanken met contact aan: het peil loopt dan over twee minuten in kleine stapjes op, en geen enkele stap haalt 15 punt. Nu is er een anker — het peil bij de eerste stilstand na rijden of verbinden — en wordt binnen dezelfde stilstand tegen dát anker vergeleken, één keer. Op verzoek per voertuig aan/uit (`kp_voertuig.tanken`), standaard uit: "misschien interesseert het niemand". Stap 3 is alleen voor het deel "ritten per cyclus exporteren" gebouwd; een fijnmazige datalog per tankcyclus op het toestel en stap 4/5 niet. Of 012F na een echte tankstop netjes genoeg springt (helling, filtering in het instrumentenpaneel) is een ritvraag in `CAMPAGNE`.

## 13-10-2026 — Een diesel-hybride werd als benzine behandeld (#430)

`normBrandstof()` geeft voor elke combinatie van elektrisch en verbranding één woord, `hybride`, en `vehicleFuelType()` las `hybride` als benzine. Een diesel-hybride verloor daardoor zijn DPF- en AdBlue-sensoren aan de fantoomzeef en kreeg in de systeemtest de benzinetests. `hybride` als woord blijft (tien plekken vergelijken er letterlijk mee); de verbranding staat nu apart in `vehicleInfo.verbranding` (`verbrandingVan()`), en `vehicleFuelType()` en `bscGroepen(et, brandstof)` kijken daarnaar. Zonder RDW geldt 0151 = 0x13 als diesel en 0x11/0x12 als benzine. Niet gedaan: het beheer-testscenario (`_scenarioFuelType()` in `pidlane-btflow.js`) leest nog alleen het woord. Wat een merk in 015B zet en of de motor-ECU bij stilstaande motor NO DATA geeft blijven ritvragen.

## 13-10-2026 — Een nieuwe auto was meteen "afwijkend", een eigen % had geen boog, een stille adapter kreeg een protocolkeuze (#473, #472, #476)

**#473.** Het normaal voor een auto kwam uit de laatste sessies in `pl_sessions_<VIN>`, vanaf drie stuks, en een sessie was alles tussen verbinden en verbreken. Drie keer verbinden op de oprit gaf zo "normaal 19 km/h", en de eerste echte rit was 4σ afwijkend. Het oordeel over de lopende rit viel na 30 metingen — binnen een minuut — dus drie minuten stationair en dan gas was al raak. En snelheid, gaspedaal en rempedaal deden mee, terwijl die over de bestuurder gaan en niet over de auto. Nu: een sessie telt alleen met ≥ 10 min verbonden en ≥ 5 min gereden (`duur`, `gereden` in de sessie; de klok hangt aan het `_sessionStats`-object, zodat een nieuwe verbinding vanzelf een nieuwe klok is), normaal vanaf 5 zulke ritten, oordeel pas na 10 min, en `BASE_RIJGEDRAG` plus eigen pedaal/rem-sensoren nooit. Sessies van vóór deze datum hebben geen duur en tellen niet: het geleerde normaal begint dus opnieuw. Dat is bewust — van die sessies is niet te zeggen of het ritten waren. Volgende stap als het nog te grof blijkt: vergelijken per toestand (stationair, stad, snelweg).

**#472.** Een eigen sensor zonder min/max kreeg −1e9…1e9 tenzij `standaardBereik()` hem kende (banden, olie). `boogSchaal()` weigert terecht een bereik boven 1e5, dus de sensor viel stil van de boog af en stond wel in het vak. Nu krijgt `%` zonder bereik 0…100, en de boogkeuze noemt eigen sensoren zonder schaal onderaan met de reden. Gevolg om te kennen: een %-sensor boven 150 heet nu "ver buiten sensorbereik" in `pidlane-kwaliteit.js` (marge 50 %); dan is het ook geen percentage. Min/max achteraf bewerken kan nog niet (weghalen en opnieuw toevoegen).

**#476.** Eerst gelezen als "zonder voertuig in Mijn voertuigen geen PIDs"; dat bleek niet zo — in de code is een voertuig geen poort. De echte oorzaak kwam uit het gebruik: een adapter die niet op pair stond liet de socket toe, gaf op 0100 niets, en de app toonde de protocolkeuze met "meestal staat het contact uit". Daarna stonden er geen PIDs. Nu vraagt `scanNetworks()` na een lege 0100 eerst `ATI`; zwijgt ook die (`plAdapterStil()`), dan "Adapter reageert niet" met **Opnieuw verbinden**, en de protocollijst alleen nog op verzoek. Erbij: "Voertuig toevoegen" vult het kenteken uit de verbindingsstap (`pl_kenteken`) al in en haalt de rest bij het RDW.

## 13-10-2026 — De mail bij een nieuwe klant viel stil na de overstap naar D1 (#477)

De Airtable-automatisering "Nieuwe klant → mail naar Support" (base
`appUAuyRxK18T7ImK`, trigger *record aangemaakt* op Klanten) stond nog aan,
maar had geen runs meer: sinds #327 (01-10-2026) maakt `/klant/registreer` de
klant in D1 aan en komt er in Airtable geen rij meer bij. Niets werd rood —
een trigger die niet vuurt is geen fout. Mail vanuit de Worker vraagt een
betaalde provider; daarom schrijft de Worker nu weer een melding-rij naar
Airtable, met alleen Email en Naam, en wist de cron die na twee dagen. Alleen
zelfregistratie meldt: een account dat de beheerder aanmaakt kent hij al.

## 09-10-2026 — De helling stond op een tegel maar telde nergens mee (#463)

De telefoon meet sinds 05-10 de helling (TL01), maar de twee plekken waar
terrein ertoe doet gebruikten hem niet. De caravanrit raadde klim en
afdaling uit de motor: belasting ≥ 70% zonder snelheidswinst heette klim.
Tegenwind op de snelweg of een zwaar beladen caravan op vlakke weg voldoen
daar ook aan, en kregen dan de tips van een klim (geen cruise, verbruikspiek
"normaal"). De ritanalyse had vaste PID-lijsten per fase; TL01 zat daar niet
in, dus een fase bergop las als een motor die hard werkte zonder reden.

Twee keuzes die niet vanzelf spreken:

- **Niet via `activePIDs`.** TL01 komt alleen in `pidVals` als de tegel
  aanstaat. Een caravanrit kan niet eisen dat iemand eerst een tegel kiest;
  `hellingVast()` leest daarom de hoek zelf, met dezelfde houderpoort.
- **Alleen bij vrijwel constante snelheid.** Zonder devicemotion is de hoek
  ook versnelling (1 m/s² ≈ 6°). Bij optrekken of remmen valt hij terug op
  de motorregel. Of 1 km/u per s en 2,5° de goede getallen zijn is een
  ritvraag (#463).

---

## 09-10-2026 — Registreren wachtte op uitgezette sensoren; het onderzoek kende het merk niet

**Registreren.** Schermafdruk van de rit: "Sensoren registreren — 7 van 12
klaar", met belasting, inlaattemperatuur, beide trims en gaspedaal op 0/10.
`PLWizard.start()` gaf `job.profiel` mee, een veld dat sinds #386 nergens
gevuld wordt; de poort kreeg dus `false` en sloeg fase 1 (aanzetten) over.
`plKernStatus(null)` viel daarna wél terug op `window._laatstProfiel`, het
profiel van een vórige analyse, en wachtte op sensoren die niet in
`activePIDs` stonden. De bestaande test met `false` zette geen
`_laatstProfiel` en kon de fout dus niet zien. Bij het nalopen van alle
lezers van `_laatstProfiel`: `PLVerzamel` deed het al goed (zet aan wat hij
afwacht), `plKernDekking()` in de prompt alleen na een eigen `basis`.

Een les uit de tegenproef: de eerste versie van de nieuwe test `await`te de
poort kaal. Met de fout terug hing die belofte, node eindigde stil met exit
0 — groen voor precies de fout die hij moest vangen. De test laat de klok
nu lopen en kijkt daarna of de belofte opgelost is.

**Merkkennis in het onderzoek.** `AUTO_KENNIS` (zwakke punten per merk) ging
naar de kaart "Wat we al weten" en de Auto-expert, maar `PLOnderzoek` koos
zijn stappen alleen uit de klacht. Nu vertaalt `KENNIS` elk zwak punt naar
een verdenking; twee nieuwe (`distributie`, `versnellingsbak`) met
foutcoderegels (P0008/9, P0010–P0025, P07xx) en een vraag (ratel bij koude
start, schakelgedrag). Kennis geeft géén score: alleen de stappen die zo'n
verdenking toetsen wegen zwaarder. Bij 1,5× en 2× veranderde de volgorde
van het plan over vijf klachten nergens; bij 3× wel, dus 3. Bij een klacht
doet alleen mee wat bij die klacht past; de rest en wat OBD niet ziet
(roest, luchtvering, AdBlue, hybride accu) staat in het rapport.

Drie trefwoordvallen die de eerste tabel had: "degradatie" bevat `egr` (een
hybride accu werd een EGR-verdenking), "distributieketting (1.4 Turbo)"
werd ook een turboverdenking, en "EGR-koeler" is koelvloeistof in de
verbranding en geen vervuilde klep. Alle drie in `test-onderzoek.js` en
`plmutate.sh`.

Wat het nog niet doet: een meetstap voor de ketting of de bak. Standaard-OBD
heeft geen nokkenas-afwijking en geen bakslip; dat vraagt merk-PIDs (mode
22) of de rijproef met toeren tegen snelheid.

## 09-10-2026 — De wizard vroeg te vroeg, en de AI-stip werd vals rood

**AI-stip.** `checkAiReachable()` zette `_aiReach=false` bij de eerste
mislukte ping en liet dat vijf minuten staan; een geslaagde AI-vraag haalde
hem niet terug, en de `catch` was stil. Rijdend op 5G (celwissel, app even op
de achtergrond) stond er dus "AI niet bereikbaar" terwijl de AI werkte. Nu:
rood na twee missers op rij (`aiPingUitslag`), een snelle herhaling na de
eerste, opnieuw meten bij `online`/`visibilitychange`, en `plFetch` meldt
elk antwoord van de proxy via `plProxyGezien()`. De omslag komt één keer in
het logboek.

**Kopen.** Na "Ik wil hem kopen" kwam eerst de tijdvraag, toen een
gegevensstap (km, prijs, kenteken, historie). Die gegevens gingen nergens
heen: `window._wizJob` werd alleen voor `.meting` gelezen, en de koopcheck
vroeg alles opnieuw. Daarnaast liep een proefrit die je uit het plan
startte via `openRitAnalyse()` zonder `_koopProefritActief`, dus de uitslag
kwam niet terug in het koopoordeel; en `setKoopMode()` wist de proefrit bij
elke keer openen. Nu: rol → kenteken → "Wat we al weten" (`PLWeten`) →
gegevens → tijd met advies → plan, en `koopVoorbereiden()` zet alles één keer
in de koopcheck. Het label "Vraagprijz" is "Vraagprijs" geworden.

**Herzien.** In het gesprek vooraf noemde ik de ritkeuze bij Onderhoud
dubbel. Dat klopte niet: de wizard zet daar zelf `meting:'stil'` en vraagt
niets; alleen het onderhoudsscherm vraagt het. Ook de klacht bij "Er is iets
mis" die het onderzoek als chips terugtoont is geen dubbele vraag maar een
voorselectie (`opt.klacht` → `KLACHTEN`). Wel dubbel was "Merk en model" in
de diepe storingsanalyse: die stap valt nu weg als de app de auto kent.

**Gevonden en niet gerepareerd** (één onderwerp per PR):
- `pidlane-koopcheck.js` zet bij het laden `pl_kenteken` — het kenteken van
  je **eigen** auto — in `#koopKentInput`. Wie een andere auto koopt zonder
  kenteken in de wizard, ziet daar zijn eigen kenteken staan.
- `autoKennisVoorMerk()` filtert bij een hybride op `'hybride'` en laat dan
  de punten met `'benzine'` weg, terwijl een hybride ook een benzinemotor
  heeft.
- `AUTO_KENNIS` is per merk (14 merken), niet per model of motor; roest
  staat er alleen bij Mazda in. Modelkennis loopt nu via de knop "Meer over
  dit model" (AI, op verzoek, gelabeld als niet geverifieerd).
- `veilig()` in `pidlane-wizard.js` is een stille catch; nieuwe code in de
  wizard gebruikt hem niet meer, de bestaande aanroepen staan er nog.

## 09-10-2026 — #426: softwareoorzaken in Welk onderdeel en via de VIN-controle

Twee open punten van #426 zijn gekoppeld; twee blijven open.

- **Welk onderdeel?** toont nu hetzelfde 🧩-blok als Check mijn auto. Het
  paneel heeft zelf geen readiness; die komt uit `PLFoutcodes.staat().scan`,
  de laatste uitlezing van Check mijn auto. Is die er niet, dan rust het
  oordeel alleen op de codes, en dat is bewust: een monitor die hangt is
  zonder "sinds wissen" geen bewijs (zie `softwareOorzaken()`).
- **`vinAfwijkend`**: `vinConsistentie()` bewaarde zijn oordeel nergens.
  `PLKm.check()` onthoudt het nu met de VIN van de verbonden auto erbij, en
  `vinAfwijkend()` zegt alleen ja voor diezelfde auto. Een km-check op een
  andere auto (de koopcheck) zegt niets over de eigen auto.

**Blijft open.** De drempel "monitor hangt" (300 km of 15× warmgedraaid) is
niet te toetsen: D1 heeft alleen vier readiness-antwoorden van de CX-5
("readiness: ja") en geen enkele van de BMW. "Onlangs vervangen" heeft nog
geen bron buiten het onderzoek (dat vraagt het). Een veld in Mijn voertuigen
is op 09-10 bewust niet gebouwd.

---

## 09-10-2026 — #457: rendement tot 99 % en een meter die "zonder vraag" opbouwde

**Rendement (CA10).** Na #337 (bronnen van hetzelfde moment) gaf de CX-5 nog
33 van 505 waarden boven 60 %, tot 99 %. Op deze auto rekent CA10 via de
luchtmassa (`0110`), omdat 015E is opgeruimd. De ruwe bus gaf stationair
`0162` = 0x87, dus 10 % van 250 Nm: ±2 kW bij 750 tpm. Dat is een frictie-
of modelwaarde van de motorregeling, geen arbeid. Bij gas los stroomt er
lucht zonder brandstof, en brandstof-uit-luchtmassa (λ = 1) klopt dan niet
meer. Bij een kleine deler schiet de verhouding omhoog.

Wat er veranderd is: CA10 rekent pas vanaf 5 kW (`REND_MIN_KW`). **Dit is
een verklaring, geen bewijs**: de 33 waarden zelf zijn niet bewaard. Daarom
bewaart `boek()` nu de bronwaarden van het hoogste punt buiten bereik, en
noemt blok 5 ze. Blijft CA10 FOUT, dan zegt de volgende testrun bij welke
`0162`, `0110` en `010C` dat gebeurde, en dan klopt deze verklaring niet.

**De meter.** `rustOordeel()` telt alleen de herbouwen met reden `indeling`
en `scherm` als knipperen. De tik gaf vast `'indeling'` mee, ook als de
indeling veranderde omdat er sensoren bij kwamen. Op 08-10 draaiden er vijf
diagnoses tegelijk, en zo telden 5 van de 7 "zonder vraag" als knipperen.
`herbouwReden()` kende `selectie` al; de tik vroeg het hem alleen niet. De
2× `scherm` blijft onverklaard, maar valt binnen de grens.

---

## 09-10-2026 — De testrun meldde vier keer zichzelf, en de meetopdrachten zijn klaar

**De aanleiding.** Twee testruns om 00:16 en 00:17 op de CX-5 (build 514)
gaven 4 en 6 FOUT. Vier daarvan gingen niet over de app:

- *Berekende PIDs gaan niet de bus op* en *Telemetrie blijft van de bus af*:
  de stacktrace wees naar `_blok3`. De PID-sweep veegt de hele keuzelijst,
  en sinds de berekende waarden (CA..) en de telefoonsensoren (TL..) daarin
  staan, vroeg hij die aan de adapter. `sendCmd` weigerde ze netjes, maar
  telde de weigering, en blok 5 las die telling als fout van de app. Waarom
  het alleen in de tweede run gebeurde, is niet nagegaan. De pollus had
  dezelfde grens al (`plload.js`); de sweep niet.
- *Slim visueel heeft vijf weergaven*: telemetrie kwam op 05/06-10 als
  zesde, `test-visprofiel.js` ging mee, de proef in blok 5 niet.
- *De vaste sensoren staan aan*: 221E1C (ATF) was door de PID-poort
  opgeruimd omdat de auto niet antwoordde. Blok 14 zag dat in dezelfde run.
  Het oordeel kende het begrip opgeruimd niet.
- *#17 bulk-recorder*: hier had de proef wél gelijk. `start()` las de klok
  twee keer, voor het etiket en voor `gestart`, en die lagen 1 ms uit
  elkaar. Klein, maar precies het soort verschil waar #17 over ging.

**Wat bleef staan** is #457: CA10 (rendement) nog tot 99 % ondanks #337, en
de meter van Slim visueel die zonder vraag opnieuw opbouwt.

**De meetopdrachten.** Op 08-10 zijn alle opdrachten in D1 op afgerond
gezet. De diagnose die avond: ritopdrachten sloten zelden, omdat
voorwaarden over de hele rit gemeten worden (stilstand na 22 minuten rijden
kan nooit meer), een PID die de auto niet levert (0162) een opdracht
onsluitbaar maakt, en elke keuze in de meetkamer een nieuwe sessie begint
(negen in twee minuten op 06-10). Die drie zijn niet opgelost; ze doen pas
weer ter zake als er een nieuwe opdracht komt. Wat wél werkt, en wat ik
eerst verkeerd zag: een opdracht die groen wordt, kun je meteen vanuit de
meetkamer verzenden. Er is geen testrun na de rit voor nodig.

---

## 08-10-2026 — Privacycheck voor 3.2: een VIN naar de AI, en een belofte die niet klopte

**Gevonden.** Twee prompts stuurden de ruwe VIN mee naar onze server en
door naar Anthropic: de Auto-expert (`buildAutoExpertContext()`, regel
`VOERTUIG: … VIN …`) en 🛠 Optimaliseer in het verbindvenster
(`optimizeConnectionAI()`, veld `vin` in de context). De uitleg vóór het
verbinden zei al die tijd "het chassisnummer zelf blijft op je toestel", en
de Play-tekst "chassisnummer (als pseudoniem)". Geen van de bestaande
toetsen keek naar de AI-weg: `test-vin-anoniem.js` dekte alleen Veldlab en
de logregels.

**Wat er nu staat.** Beide prompts noemen de VIN niet meer (Optimaliseer
krijgt de fabrikantcode, de eerste drie tekens). En `apiFetch()`, de enige
weg naar het model, haalt vlak voor verzending alles weg wat eruitziet als
een VIN (`plZonderVin()`). Dat vangnet is er omdat dit de vorm is die
terugkomt: een nieuw veld in een nieuwe prompt.

**Tweede bevinding.** Sinds 28-09 zegt het akkoordscherm van Mijn voertuigen
dat twee accounts met dezelfde auto de technische gegevens delen ("de
techniek volgt de auto"). `privacy.html` zei "deze gegevens worden niet
gedeeld" en noemde dat delen niet. De verklaring volgt nu het akkoordscherm.

**Niet veranderd.** `DISCLOSURE_VERSIE` blijft 3: de tekst beloofde al wat de
app nu doet. Het verschil tussen `info@` (privacyverklaring) en `support@`
(verwijderpagina) staat er nog; welk adres leidend is, is een keuze.

## 08-10-2026 — Inhaalmerges: wat botste, en waarom een script het nu doet

**Gemeten.** Van de 39 keer dat `main` sinds 01-09 in een tak werd
binnengehaald, botsten er 11. Acht daarvan raakten `plmutate.sh`, twee
`PROEVEN_B5` in `pidlane-testrun.js`. Op twee na hadden ze dezelfde vorm:
beide takken voegden op dezelfde plek iets toe (onderaan de mutatietabel,
bovenaan de blok 5-lijst) en geen van beide veranderde een bestaande regel.

**Waarom geen union.** `.gitattributes` zet union alleen op proza, met
reden: op code verdubbelt union stil een regel die beide takken
veranderden. Die grens blijft staan.

**Wat in de plaats kwam.** `plinhaal.js` lost een botsing alleen op als de
diff3-basis leeg is (beide kanten voegden alleen toe), er geen lange regel
aan beide kanten staat, en de telling klopt: elke regel staat erin zo vaak
als in ons plus hun min de basis. Daarna `node --check` of `bash -n`.
Nagespeeld op de 11 botsingen: 9 opgelost, 2 terecht aan een mens gelaten.

**De telling is er om één geval.** Bij `e499d880` (10-09) gaf git de ene
kant het slot van een bestaande proef mee (`return kop; } },`). De eerste
versie van het script hield allebei en zette dat slot er twee keer in;
`node --check` zag niets. Bij nader inzien was het omgekeerd: de basis had
dat slot twee keer, ons vier, hun drie, dus vijf was juist. De handmatige
merge van toen had er vier, en plakte daarmee twee proeven aan elkaar;
`02eaf48` moest dat herstellen. De telling bleef erin, omdat hij het
geval vangt waar de indeling van git wél iets verdubbelt.

**Wat het niet doet.** De automerge-workflow gebruikt nog de "Update
branch" van GitHub, die geen eigen oplossing kent. Lukt die niet, dan
blijft er een melding op de PR en draait iemand `node plinhaal.js`.

## 08-10-2026 — De drie hybridetests van de systeemtest zijn weg (#430)

**Wat er stond.** De groep `hybride` in `BSC_TESTS` had drie tests:
- `hv_soc` las 015B als laadtoestand en wilde 25–85 %. Volgens J1979 is
  015B de *resterende levensduur* van het pakket. Een nieuwe accu (~100 %)
  zakte dus, een versleten accu van 60 % slaagde.
- `ev_ice` had band 0–6000 tpm op 010C. Elk toerental valt daarbinnen, dus
  de test kon niet zakken.
- `regen` mat 0142, de 12V-spanning. Die komt bij een hybride uit de
  DC/DC-omvormer en beweegt niet mee met terugwinnen.

**Waarom weg en niet verbeterd.** Wat een merk werkelijk in 015B zet, is
nog niet gemeten: er staat nog geen hybride in D1 (#452). Een nieuwe band
zou dus opnieuw een gok zijn. Een test die niet kan zakken of een gezonde
auto afkeurt, is erger dan geen test: hij geeft een vinkje of een
waarschuwing die niets betekent. De groep blijft bestaan in `bscGroepen()`,
zodat een test die wél iets onderscheidt er zonder meer bij kan.

**Wat blijft.** Een hybride krijgt nog alle benzinetests en de universele.
`test-hybridebasis.js` eist dat de groep leeg is; de mutatie in
`plmutate.sh` zet `hv_soc` terug en wordt gevangen.
## 08-10-2026 — Herverbinden werkte "te goed": twee herverbinders tegelijk

**Wat er gemeld werd.** Na iets met de stekker herverbond de app vanzelf,
maar vroeg dan met welk protocol. App afsluiten en op pair drukken maakte
alles weer goed. Bij de eerste keer aansluiten op de Aygo precies hetzelfde.

**Wat D1 liet zien (logregels, 07-10).** 13:48 verbonden, CAN 11/500 herkend.
13:52:43 opnieuw verbonden; om 13:54 stond het protocol op "ISO 9141-2" (een
handmatige keuze, zonder "AUTO,"). 13:54:50 pair-knop: weer CAN, data stabiel.
De BT-diagnoseregels zelf gaan niet naar D1; de oorzaak is uit de code
afgeleid en met een test nagebouwd, niet uit dat log gelezen.

**De oorzaak.** Drie paden herverbinden vanzelf, met twee sloten die van
elkaar niet wisten. `sppReconnectGuard()` (bij een lege respons) opent de
socket opnieuw en doet 60 ms later `initELM327` met ATWS. `connectSerial()`
(na zes lege antwoorden of bij terugkeer naar de app, slot `_reconnBusy`)
sluit eerst de oude socket, opent een nieuwe en zoekt het protocol met 0100.
`connectSerial()` zette bovendien `_reinitBusy` terug op false, zodat de
re-init van de guard gewoon doorging. Viel de warme reset midden in de 0100,
dan herkende de detectie niets en kwam de handmatige lijst.

**Wat er veranderd is.** De guard wijkt: zolang een volledige verbinding
loopt of gepland staat (`_reconnBusy`, of minder dan 30 s sinds
`connectSerial` begon), en zodra er tijdens zijn eigen poging een nieuwe
begint (`_btGen` veranderd) — dan geen connect en geen re-init. En een
automatische herverbinding die geen protocol herkent, zoekt eerst nog één
keer zelf (na 2 s) voordat ze het vraagt.

**Nog niet gemeten.** Of het op de weg weg is: blok 5 vraagt om de adapter
even uit te trekken met de motor aan.

## 08-10-2026 — De Basismeter: van drie balkjes naar vier plekken

**Wat er gemeld werd.** Op de CX-5 waren de drie waarden onder de km/h
"nutteloos, te klein", het vak linksonder (de spiegel van het
bandenautootje) leeg, en de onderrand van de cirkel ook: de onderboog was
voor olie of laaddruk, en die auto heeft geen van beide.

**Wat er nu staat, en waarom.** Een ontwerpvoorstel met keuzes per plek is
eerst als mockup voorgelegd; gekozen is "zoals het voorstel", met de wens
dat elke plek zelf in te vullen is, maar alleen met wat er past.
- Twee bogen in het gat dat de toerenboog onderin openlaat (128°–168° en
  192°–232°): koelwater links, brandstof rechts, koud en leeg onderaan. Zo
  staat het in vrijwel elke auto, dus het leest vanuit de ooghoek.
- Eén getal onder de snelheid (verbruik nu, CA03 → CA02 → 015E) in 22 px in
  plaats van drie keer 11 px.
- Het vak linksonder: bereik (CA09), zonder tankinhoud de rit uit PLGarage.
- Kiezen gaat via dezelfde opslag als bij de profielen (pl_vis_keuze,
  "basis/<rol>"). Een boog neemt alleen een sensor met een begrensde schaal
  (boogSchaal); een getal alles behalve tekst-PIDs, telefoonsensoren en wat
  de meter al toont (getalKan). Een keuze die niet past of er niet is, valt
  terug op de keten.

**Wat ervoor wegging.** De olie/laaddruk-onderboog met zijn vacuüm- en
drukkant, de pedaalrij met zijn tempo-terugval, en de tekst onder de cirkel.
Het tempo-oordeel bestaat nog voor de vraag onder de vermogensnaald; de
tests die het met de pedaalrij bewezen, bewijzen het nu daarmee. Het pedaal
wordt sinds deze wijziging geremd zolang Visueel open staat, tenzij iemand
het op een plek zet.

**Wat alleen op de weg te zien is.** Of 22 px onder het rijden genoeg is,
en of de bogen naast de toerenboog als aparte meters lezen.

## 08-10-2026 — Banden stonden dubbel in de keuzelijst (#396 herzien)

**Wat er gemeld werd.** In Sensoren stonden op de CX-5 acht losse regels
"Bandenspanning …" en "Bandtemperatuur …", terwijl dezelfde acht ook al
gebundeld in het bandenvenster zitten.

**Waarom.** #396 haalde een band alleen uit de keuzelijst als hij geen eigen
tempo had: "een band met een gekozen tempo houdt dat tempo (de keuze wint)".
Banden die vóór 06-10 waren toegevoegd of waarbij ooit "Elke minuut" was
gekozen, hadden zo'n tempo, en stonden dus gewoon in de pollus en de lijst.

**Herzien.** Die uitzondering was fout gekozen: het bandenvenster heeft zijn
eigen ronde (`PLBanden`, elke vijf minuten met het vinkje), dus een tempo per
band voegt niets toe en levert alleen de dubbele weergave op. Een band is
nu altijd op verzoek; Mijn voertuigen toont bij een band geen tempokeuze meer.

## 08-10-2026 — Helling en kanteling werden grijs na een paar seconden (#418)

**Wat er gemeld werd.** Helling en kanteling werden na een paar seconden
grijs terwijl de telefoon in de houder zat. CAMPAGNE stap 4C zei al: "de
tegels horen helder te blijven, ook over drempels". Dat bleek dus niet zo.

**Het was niet de verouderingsregel.** Grijs (`grayscale`) is hier de klasse
`los` van de houderpoort uit #418, niet `stale`/`oud`. `plOud()` geeft een
telefoonsensor pas na 30 tot 60 s stilte "oud". TL.. heeft geen ECU-tempo en
valt dus op de 10 s van een niet-01-PID.

**De oorzaak.** De wiebel meet hoe snel de telefoon draait, en een telefoon
die vast in de houder zit draait mee met de carrosserie. Een drempel of kuil
laat de auto 0,3 s knikken met tientallen graden per seconde. Na het filter
van 500 ms is dat ruim boven de 8°/s. Eén zo'n stoot gaf `wiebelt`, en
daarna 5 s `wacht`. Nagebouwd in `test-telemetrie.js`: vier drempels van
0,3 s met 40°/s gaven met de oude regel 262 van de 264 momenten grijs. In een
grovere simulatie (een telefoon vast in de houder, een drempel om de 8 s,
trilling op 20 Hz) telde hij 33% van de tijd mee. Met de nieuwe regel is
dat 96%; de rest zijn de eerste 5 s na Nulstellen.

**Wat er veranderd is.** Wiebelen telt pas als het aanhoudt: minstens 1 s
boven 8°/s binnen de laatste 3 s (`HOUDER.wiebelMs`, `vensterMs`). Een
telefoon die op schoot schommelt (±8° in 2,5 s) staat ruim de helft van de
tijd boven de grens en blijft dus weggezet. Wat het kost: zo'n telefoon wordt
nu na ongeveer 2 s dof in plaats van na 1 s.

**De poll-tempo's van de andere sensoren, nagelopen.** Daar zat het niet.
Sinds 07-10 gebruikt `plOud()` één regel. Een waarde is pas oud na
3× het tempo, met een minimum van 5 s, en alleen als hij sinds het laatste
antwoord wél gevraagd is. Was hij niet gevraagd, dan pas na 60 s of 6× het
tempo. Het tempo is het ingestelde of, als dat trager is, het gemeten tempo.
Pauzetijd van de bus telt niet mee. Snel (120 ms) wordt dus pas na 5 s oud,
300 ms en 1 s ook na 5 s, traag (10 s) na 30 s en zelden (30 tot 60 s) na
90 tot 180 s. Geremde PIDs in Slim visueel staan op 2 s en worden na 6 s oud.
Een PID van een ander tempo kan zo niet onterecht grijs worden.

**Wat nog alleen op de weg te beantwoorden is.** Of 1 s op 3 s goed ligt
voor een ventilatieroosterhouder op klinkers. Blok 5 meldt LET OP als de
telefoon na Nulstellen meer dan 20% van de rit niet vast was.

## 07-10-2026 — Het analyserapport: waarom de AI geen tabellen meer maakt (#448)

**Wat er was.** De PDF van een analyse zette de AI-tekst regel voor regel
onder een blauwe kop, met daaronder een momentopname (de laatste waarde per
sensor). Elke route vroeg andere koppen, dus geen twee rapporten zagen er
hetzelfde uit. Wat het verzamelscherm (#443) en de samenhang (#446) hadden
gemeten, stond er niet in.

**De keuze.** Gevraagd was een rapport met een vaste opbouw, in de volgorde
van het onderzoek (gekozen boven "conclusie eerst"). Daarom staat er één
regel "In het kort" op het voorblad. De belangrijkste keuze was wie wat
levert. De AI liet het rapport tot nu toe zelf een sensortabel schrijven
(SENSORANALYSE), en daar kan een getal in staan dat niet gemeten is. Nu
maakt de app alle tabellen, stoplichten en grafieken uit de meting, en
levert de AI alleen woorden in een `<rapport>`-JSON-blok. Een onbekende
uitkomst of urgentie neemt het rapport niet over: die wordt "open" of leeg.

**Wat niet gemeten is, is niet groen.** Een systeem zonder sensordata is
grijs ("niet gemeten"). Foutcodes die niet uitgelezen zijn, geven een grijs
kader en geen "geen foutcodes". De snelle lijst `dtcCodes` telt alleen mee
als hij codes bevat: een lege lijst zegt niet dat er gelezen is.

**Waarom het blok aan het eind staat.** Een antwoord dat wordt afgebroken,
kost dan het blok en niet de leesbare tekst. `zonderBlok()` knipt een
afgebroken blok af tot de eerste lege regel, omdat `_withDisclaimer()` de
disclaimer daarachter zet. Die viel er in de eerste versie stil af; een toets
in test-rapport.js vangt dat nu.

**Nagemeten met de echte jsPDF** (2.5.1, buiten de repo gerenderd en als
beeld bekeken). Twee opmaakfouten zijn eruit: de eerste tabelrij plakte tegen
de kop, en een tussenkop ("Verloop per sensor") bleef alleen onderaan een
pagina staan. In de tests zit een nep-jsPDF die opschrijft wat er getekend
wordt; de echte bibliotheek komt in de app van cdnjs.

**Open (#448).** Of het echte model het blok betrouwbaar en volledig
levert, vooral op de routes met een kleiner tokenbudget. Dat is een vraag
voor een rit: CAMPAGNE stap E.

## 07-10-2026 — "Pedaal vast op 20, tank 6 of 8": geen kapotte sensor, maar vijf tekenpaden

**De melding.** Mazda CX-5, 19:45–19:47: het gaspedaal stond in Overzicht
op 20 % en leek niet te bewegen; het tankniveau was het ene scherm 6 % en
het andere 8 %. De schermafdrukken waren van twee momenten (88 en 41 km/u),
dus een deel van het verschil was gewoon echt.

**Wat de check vond.**
- *0149 is het absolute pedaal.* In rust staat hij op deze auto rond de
  20 %. Bij constant rijden of met cruise control staat je voet stil of los,
  en dan blijft 0149 op zijn rust. Dat leest als "vast". Visueel kende die
  rust al (vraagUit, voor de vermogensnaald), maar toonde op de pedaalrij
  toch het ruwe getal; Overzicht en Slim ook.
- *0149 en 015A heetten allebei "Gaspedaal"*, en Visueel valt over naar 015A
  als 0149 te traag is. Twee sensoren onder één naam, met een andere rust.
- *012F wordt eens per minuut gevraagd* (PID_POLL_CLASS 60000), en de ruwe
  tankwaarde klotst bij optrekken en in bochten een paar procent. Elk scherm
  ving een ander moment; de meter in de auto dempt.
- *Afronding verschilde per scherm*: Overzicht toont procenten onder de 10
  met twee decimalen ("7.80"), Visueel in hele ("8%").
- *Vijf tekenpaden*: Overzicht (applyG), Slim (PLDash.bij), Visueel
  (plekBij), de Visueel-profielen (PLVisProfiel.bij), en bij het opbouwen
  lezen Visueel en Slim pidVals rechtstreeks. Een omrekening in applyG
  alleen had de opbouw gemist, en de vermogensnaald dubbel genormaliseerd.

**De keuze.** Eén functie, PLToon.waarde(), aangeroepen in elk van die
paden; de ruwe waarde blijft in pidVals/pidHist voor de AI, de recorder en
de analyses. De browserproef vond daarbij nog iets: een verminkte 0 van het
absolute pedaal zou de geleerde rust omlaag trekken, en dan leest een
losgelaten pedaal als 20 %. Die tellen niet meer mee.

**Niet gedaan.** Het tempo van 012F is niet verhoogd: één vraag per minuut
is genoeg voor een tank, en dempen lost het klotsen op zonder de bus te
belasten. Of de rust van 0149 op een echte rit goed geleerd wordt, is een
vraag voor de volgende rit.

## 07-10-2026 — Samenhang: van twee getallen vergelijken naar lezen als een monteur (#446)

**De klacht (eigenaar).** Het verzamelscherm legde per sensor het hoogste
en laagste punt naast een vaste grens. Dat is twee waarden vergelijken, geen
expertoordeel: geen toestand, geen verband tussen sensoren.

**Wat het onderzoek opleverde** (bronnen in #446). OBD-monitors en
monteurs beoordelen een waarde alleen onder zijn voorwaarden: trims warm en
in gesloten lus (0103 bit 2), laadspanning stationair omdat een slim
laadsysteem bij optrekken naar 12 à 13 V zakt, de katalysator alleen als
de voorste sonde regelt. De scheiding lek/luchtmassameter is de trim
stationair tegen 2500 tpm. Een koelwatersensor liegt als hij na lang
stilstaan afwijkt van inlaat- en buitenlucht. Foutdetectie evalueer je op
twee kanten: gevonden, en geen vals alarm op een gezonde auto.

**Keuze: geen tweede kennisbank.** Al die regels stonden al in de stappen
van het volledig onderzoek. PLSamenhang knipt een meting op in toestanden
en geeft elke stap alleen de stukken waar zijn voorwaarde gold. Het bewijs
wordt gewogen door dezelfde verwerk() en conclusie().

**Wat de scenario's vonden dat de code fout had.**
- *Aliasing.* Eerst zette ik alle sensoren op de momenten van het
  toerental (1 Hz). Een voorste lambdasonde wisselt een paar keer per
  seconde; zo afgetast viel hij steeds op hetzelfde punt van de golf en
  leek een gezonde sonde stil te staan. Stappen krijgen nu de ruwe monsters
  binnen de tijdvakken; alleen laaddruk (map[i] bij last[i]) uitgelijnd.
  **Beperking die blijft:** een achterste sonde die sneller wisselt dan het
  meettempo, is in een meting van 1 Hz niet van een rustige te onderscheiden.
- *Gas geven bij stilstand* las als een schommelend stationair (overslaan).
  Daarom de toestand `stil_gas` boven 1200 tpm.
- *Een vaste lambdasonde* (in de browserproef, en op auto's met een
  breedbandsonde die op 0114 een dode smalbandwaarde meldt — zie b1s1Line)
  leidde tot "sonde traag of defect". Exact stilstaan is nu een meetvraag.
- *"Klopt"* stond er ook als er niets te lezen viel. Nu zegt hij dat er
  niets beoordeeld is, en dat dat niet betekent dat alles in orde is.

**Grens van de live meting.** pidHist houdt 120 monsters per sensor. Een
live meting van een minuut heeft dus zelden een warm stationair stuk én een
2500-tpm-stuk; de samenhang zegt dat bij "niet beoordeeld". Na een rit
(ritfases) of een datalog is er meer te lezen.

## 07-10-2026 — Het verzamelscherm voor alle analyses: wat er bij de uitrol bleek (#443)

**De poort meette verkeerde dingen bij een rit.** Verbruik en Totaalcheck
eisten via `plVraagMeting('rit')` drie minuten waarvan anderhalve rijdend, en
stuurden daarna `pidVals` — één waarde per sensor. Dezelfde regel stond drie
keer gekopieerd in Onderhoud, EV-check en Lange rit.

**`pidHist` is geen rit.** Hij houdt 120 monsters per sensor
(`pidlane-pids.js`), op een rit een paar minuten. Een uitslag "over de rit"
uit `pidHist` zou dus over de laatste minuten gaan, en de rij-eis na een
rijtest kon zelfs weer falen als de rit stilstaand eindigde — de klant zou
opnieuw naar een rijtest gestuurd worden. Daarom is de rit zelf de bron
(`plRitBron()`, uit `ritFaseData`), en niet de poort op `pidHist`.

**Hergebruik slaat de wachttijd over, niet de poort.** In de browserproef
toonde Onderhoud ná de AI-monteur géén directe uitslag. Dat bleek juist:
Onderhoud vraagt de set `totaal`, de AI-monteur `basis`, en de grotere set
was nog niet compleet. Een plan doet daarom eerst de grote set; de
meetproef in CAMPAGNE volgt die volgorde.

**Stappen in een meetopdracht zijn handwerk.** Een `stap`-voorwaarde is een
markering die iemand zet; de opdracht van #443 meet daarom alleen wat de app
zelf telt. `verzamel-hergebruik` en `verzamel-na-rit` zijn `null` tot het
geval zich voordeed: "geen plan gedaan" mag niet lezen als "hergebruik
faalt".

**Wat bewust niet mee is.** Systeemtest en Welk onderdeel stellen geen
AI-vraag; de koopcheck heeft zijn eigen proefrit en eindoordeel. Die houden
de oude poort tot er een reden is.

## 07-10-2026 — Het verzamelscherm, en een herziening van 24-09 (#443)

**Wat er mis was.** Na de wizardvragen kreeg de klant op de AI-monteur
achter elkaar "📡 Sensoren registreren", "Gebruik de meting van zojuist of
nog even meten?" en — vóór de uitwerking van een oorzaak — die vraag nog een
keer. Nergens zag hij wát er gemeten was. Hij moest beslissen over data die
hij niet kende.

**Herzien: de keuze van 24-09.** `test-analysestart.js` legt vast wat er op
de rit van 24-09 gevraagd werd: *"eerst aanbieden om data te verzamelen of de
reeds vastgestelde data te gebruiken"*. Dat werd het meetscherm met "✓
Gebruik de meting van zojuist". De vraag erachter klopte — niet blind naar de
AI — maar de vorm bleek een vraag te stellen waar de klant geen grond voor
had. Op 07-10 (eigenaar): *liever een echt verzamelscherm, met de afwijkingen
uitgelicht, en pas dán de vraag of de AI het moet onderzoeken*. De oude
keuze blijft hier staan omdat de les erin zit: een keuze aanbieden is niet
hetzelfde als laten zien waarover je kiest.

**Wat er bij het uitzoeken bovenkwam.** `runQuickAI` en `runDiagAI` eisten via
de poort een minuut historie en vijftien monsters per sensor, en stuurden dan
alleen `pidVals[pid]` mee: de laatste waarde. Een koelwater dat onderweg 112 °C
haalde en bij het versturen 95 °C stond, kwam bij de AI binnen als 95 °C. Ook
`_qualityBlokFor` keek naar de laatste waarde. Alleen de Diepe analyse
stuurde min–max mee (`_deepPidOverview`), en die tabel verscheen pas ná het
rapport.

**De keuzes.**
- **De poort blijft die van §16.** `PLVerzamel` beslist niet zelf wanneer er
  genoeg is; dat doen `plMeetTekort` en `plKernStatus`. Het is een andere
  vorm van dezelfde eis, geen tweede eis.
- **Geen eigen grenzen.** "Opvallend" komt uit `dH/dL`, `wH/wL` en
  `PID_LET_OP`; een meetfout (`assessPidQuality` onzin) gaat vóór alles. Dat
  zijn vaste grenzen, en 13,0 V is met draaiende motor verdacht en zonder
  gewoon. Daarom zegt het scherm "nog geen defect" en krijgt de AI de regel
  om elke vlag tegen de toestand te toetsen. Een voorwaardelijk oordeel in de
  app zelf is een eigen stap.
- **Minstens tien seconden meten**, ook met genoeg historie: de klant ziet de
  data binnenkomen, en het rapport gaat over de toestand van nu.
- **Eerst de AI-routes.** Diepe analyse, totaalcheck, verbruik en datalog
  hebben eigen vormen (een datalog, een rit) en volgen in #443.

---

## 07-10-2026 — Overzicht per categorie (#439)

**Wat er mis was, gezien op de demo-CX-5.** Een rooster van tegels in de
volgorde van de keuzelijst, met wisselende breedte, afgekapte namen
("OMGEVINGSTEMPE"), op elke tegel een 📈, en een statusbolletje dat altijd
groen was. Nergens stond wat normaal is.

**De keuze (met de eigenaar, na schetsen).** Overzicht wordt het naslagwerk,
Slim het eigen dashboard (volgende stap). Per categorie een kaart, per sensor
één rij met een band: groen = wL…wH uit de PID-definitie, het streepje = nu.
Zonder wL/wH is er geen groen vlak; de band beweert dan niets over normaal.

**Wat hetzelfde bleef, en waarom.** De tegels houden hun ids (gc-, gv-, gs-),
dus applyG(), de trendkeuze en het verbergen werken ongewijzigd. De grens van
vier trendlijnen uit #302 blijft: tekenen kostte op de telefoon zichtbaar.
Een rij zonder lijn houdt zijn plek leeg en de 📈-knop ernaast.

**Twee vondsten onderweg.**
- applyG() roept fv(val) aan zonder eenheid. Daardoor gold de
  decimalenregel van fvDec() nooit, en stond de accu op "14 V". In Overzicht
  nu met de definitie (14.10 V); Slim volgt in zijn eigen stap.
- fvDec() kent geen regel voor %, dus belasting staat op "5.00 %". Dat is
  bewust níét hier opgelost: fv() met eenheid zit ook in de systeemtest, de
  waakronde en de rapporten.

---

## 07-10-2026 — De tegels van de energieweergave (#437)

**Bereik = brandstof + accu, en het accudeel wordt geleerd.** Er is geen
standaard-PID voor de accu-inhoud in kWh of het verbruik in kWh/km. Het
enige wat er wél is, zijn 015B (procenten) en de snelheid. Dus: tijdens
ACCU_RIJDT de afgelegde km optellen en de procenten die 015B zakt, en het
bereik is dan 015B × km per procent. Met de motor aan telt er niets bij,
ook niet het opladen: anders wordt "km per procent" te groot. Bekende
zwakte, staat als ritvraag in #437: een hybride gebruikt maar een deel van
het pakket, dus het getal kan te hoog zijn.

**EV-aandeel telt alleen rijtijd.** Voor het stoplicht staat een hybride
altijd op de accu, en dat is geen elektrisch rijden. Een gat tussen twee
tikken telt hoogstens 5 s, zodat een app op de achtergrond geen minuten
"elektrisch" bijschrijft.

---

## 07-10-2026 — De energieweergave en het onderzoek zonder klacht (#434, #435)

**Energie in plaats van Motor op een hybride.** De Neon-weergave had drie
ringen voor een verbrandingsmotor: toerental, belasting en gasklep. Op een
hybride staan die alle drie een groot deel van de rit op nul. Besloten met de
eigenaar: een eigen plekkenlijst (`hybride:` op het profiel), geen
per-plek-vervanging zoals bij de diesel, omdat het andere grootheden zijn. De
energiering rekent met dezelfde functies als de vermogensnaald (#432):
`vraagUit`, `laadUit` en `vermogenStand` in `pidlane-visueel.js`. Dat zijn er
geen kopieën van, dus de geleerde rustwaarde van het pedaal is dezelfde.

**Het woord in het midden.** "Motor" en niet "Hybride" als de motor draait:
of de accu dan meehelpt, ziet standaard-OBD niet. "Laden" wint van alles,
omdat dat het moment is waar een hybride om draait.

**Bewust niet: wisselen op bewijs.** De vermogensnaald gaat ook aan als de
aandrijfstatus één keer "rijdt op accu" zag. De energieweergave doet dat
niet: halverwege een rit van weergave wisselen leest als een storing, en
een benzineauto die zeilt met de motor uit (VW) zou hem dan krijgen.

**Onderzoek zonder klacht.** Een klacht `controle` zonder trefwoorden: vrije
tekst als "niets aan de hand" mag hem niet aanzetten. Bij een diesel
komen roetfilter, EGR en software erbij in `nieuw()`, en niet in de
klachtenlijst, omdat die lijst niet per brandstof is.

---

## 07-10-2026 — Slim visueel zonder toerental, en de vermogensnaald (#432)

**Wat er stond.** `bouw()` tekende "Slim visueel heeft het toerental nodig"
in plaats van de meter zodra 010C ontbrak, terwijl de kop van hetzelfde
bestand als eerste regel heeft dat een ontbrekende PID een lege plek is en
niets anders. Op een hybride is 010C er meestal wel, maar staat hij een groot
deel van de rit op 0: de naald zei dan niets over wat de auto deed.

**Gekozen (met de eigenaar).** Een vermogensnaald zoals in een EV, met als
bron de vermogens*vraag* uit het gaspedaal en een laadzone uit de
vertraging. Bewust geen kW: standaard-OBD geeft op een hybride geen gemeten
totaalvermogen, en 019A (hybride-accudata) staat hier zonder parser omdat
de schaal niet zeker is. Een berekend rijvermogen (massa × versnelling ×
snelheid) is overwogen en afgewezen voor nu: de snelheid komt in stappen van
1 km/h binnen en de naald werd daar onrustig van zonder flinke demping.

**Niet de gasklep.** 0111 staat in de pedaalketen van de rij eronder, maar
niet in VRAAG_KETEN: op een hybride is dat de klep van de verbrandingsmotor,
en die staat dicht terwijl je op de accu optrekt.

---

## 07-10-2026 — Een hybride aansluiten: drie fouten in de basis (#430)

**Aanleiding.** Een eerste rit met een MX+ in een nieuwe hybride. Doorgelopen
wat er gebeurt vanaf het verbinden. Verbinden, RDW-herkenning ("Benzine" +
"Elektriciteit" → hybride), de aandrijfbalk en de EV-pauze in de pollronde
klopten. Drie dingen niet, en alle drie zaten in de basis, niet in een
hybride-tak:

- `detectEngineType()` deed `mt.includes('ev')` als eerste regel. Elke
  motornaam met die letters werd `ev`: "1.6 GDi HEV", "e:HEV", "PHEV",
  "Revolution". De `phev`-regel eronder was daardoor nooit bereikbaar.
- `bscBuildList()` deed `new Set(['universeel', et])`. Eén motortype, één
  groep — een hybride verloor zo zijn benzinetests. De vorm was het probleem:
  een hybride is geen soort benzineauto, maar een auto die beide heeft.
- `bscSituaties()` zette "constant rijden" op snelheid alleen. Een motortest
  mat dan RPM 0 op de accu, of een basislijn (mediaan over 5 s) over de
  aanloop van een motor die net aansloeg. Gevolg: "twijfel" met "overslaan of
  slippende koppeling" als uitleg, op een gezonde auto.

**Besluit (met de eigenaar).** Niet fixen als uitzondering op brandstof:
hybride wordt de gewone auto. Dus twee assen in plaats van één motortype, en
een motortest wacht op een motor die draait — voor elke auto, ook bij
start/stop.

**Bewust niet gedaan.** De diesel-hybride (de normalisatie gooit "diesel" weg),
de nietszeggende hybridetests (`regen` op 12V, `ev_ice` 0–6000, `hv_soc` op
015B) en de stationair-instructie. Staan als open punten in #430.

---

## 06-10-2026 — De opruim-PR na de brede controle

**Wat weg is.** Alleen code waarvan vaststond dat niets hem gebruikt: geen
aanroep in de app, geen `onclick`, geen test, geen mutatie. Het commentaar bij
`_lcFullText()` zei "de testrun en de bugmelder gebruiken hem allebei". Dat
klopte niet: alleen de dode `lcSave()` en `lcSend()` deden dat. Het
inlogvinkje "Extra logfunctie" bestaat sinds het automatische live-log voor
beheerders niet meer; de `oninput` in `index.html` riep alleen nog een
functie aan die direct terugkeerde. Die wijziging aan `index.html` start een
Android-build.

**De CSS, en hoe bewezen is dat er niets verandert.** Een declaratie ging
eruit als voor élke selector van zijn regel later in het bestand, buiten
`@media`, een regel met precies dezelfde selector dezelfde eigenschap zet, en
hij niet `!important` is. Dan kan hij nooit winnen. In Chromium is daarna de
berekende stijl van elk element vergeleken, vóór en na, op het inlogscherm,
het startscherm en het verbindscherm, in licht en donker: 10.037
element-toestanden, nul verschil. De meting zelf: de app zet tijdsafhankelijke
CSS-variabelen, die tellen dus niet mee, en vier geanimeerde elementen
verschillen ook tussen twee runs met dezelfde CSS. Tegenproef: één
`font-weight` met de hand veranderd, en precies dat ene element werd gezien.

**Wat de poort vond.** `test-schermranden.js` toetste dat `#fabLane` boven
de navigatiebalk staat, maar keek naar de eerste regel
(`bottom:calc(14px + var(--pl-sab))`). Die werd al overschreven door een
latere regel met `+ var(--pl-nav-h)`, en dat is de regel die werkelijk wint.
De toets bewees dus een declaratie die nooit gold, en werd rood toen die dode
declaratie wegging. Hij kijkt nu naar de laatste `bottom` en heeft een
mutatie die `--pl-nav-h` weghaalt. `test-inlogkosten.js` knipte `testApiKey()`
uit tot de kop "Extra logfunctie"; dat anker is nu `async function logout(){`.

**Bewust blijven staan.**
- `apiPill` en `updateApiPill()`: het element bestaat niet, maar
  `test-inlogkosten.js` toetst het gedrag ervan uitgebreid. Weghalen is een
  test herschrijven, geen opruimen.
- `kebabBtn`: de positie van het menu rekent ermee.
- `OBDLINK_ADDRESS`/`_NAME` en `window.PUBLIC_APP_URL`: configuratiehaken (een
  vast MAC-adres in `config.js`), geen verwijzing naar iets wat verdween.
- `vehLabel()` in `pidlane-remote.js` leest `rdwData` en
  `selectedDemoVehicle`, die allebei nergens bestaan, dus geeft hij altijd
  `null` terug. Dat is geen opruimwerk maar een fout: een gedeelde sessie
  toont nooit de naam van de auto. Hoort in een eigen PR, met een test.

---

## 06-10-2026 — Brede controle op dode aanroepen, dubbelingen en fix op fix

**Hoe.** Alle 70 app-modules in laadvolgorde, de inline scripts van
`index.html` en `worker.js` met een JS-parser doorgelopen (in de scratchpad,
niet in de repo). Gezocht naar: globale namen die twee keer gedeclareerd
worden, functies die nergens worden aangeroepen, `typeof X` en `window.X` op
iets dat nergens gezet wordt, dubbele objectsleutels, lege catches, en
functies die een andere module overschrijft. Daarna elke treffer met de hand
nagekeken: veel waren functieparameters of id's die als `'grf_' + id`
gebouwd worden.

**Gerepareerd (deze PR).** De bugmelding las `isConnected` en zei dus
altijd "onbekend". Het rapport zonder AI las `window._deadPIDs` en meldde
dus nooit dode PIDs. `liveLogStop()` werd nergens aangeroepen, waardoor het
live-log van een beheerder doorschreef na het uitloggen. `017C` en `A6`
stonden twee keer in hun tabel; de verliezer had het commentaar. Bij de
banden (#396) was 30 minuten tot "dof" te ruim zodra er elke vijf minuten
gevraagd wordt.

**Schoon bevonden.** Geen globale naam dubbel tussen modules, geen dubbele
`let`/`const` (die laten de app crashen), elke `onclick` wijst naar een
bestaande functie, `worker.js` heeft voor alle 165 functies `__name`, blok 5
en `plmutate.sh` hebben geen dubbele namen of mutaties. De wrappers om
`setConn` (vier lagen), `updPID` (twee) en de vijftien in
`pidlane-remote.js` roepen allemaal de vorige laag aan met de goede
argumenten. Ze werken, maar de laadvolgorde in `index.html` is daarmee het
contract.

**Open, als voorstel (niet gedaan: niets verwijderen zonder te vragen).**
- Restant van het oude inlogvinkje "Extra logfunctie":
  `refreshAdminLogRow()`, `maybeStartLiveLog()`, `pl_admin_logexport`, de id's
  `adminLogExport` en `loginAdminLogRow`. Vervangen door het automatische
  live-log voor beheerders.
- Nergens aangeroepen: `bevindingVerborgen`, `lcSave`, `lcSend`,
  `changeGraph`, `selectTrendGroup`.
- Controles op iets dat nergens gezet wordt: `OBDLINK_ADDRESS`/`_NAME`,
  `window.PUBLIC_APP_URL`, `window.rdwData`, `window.selectedModel`; id's
  `apiPill`, `kebabBtn`, `monitorBtn`, `fontLbl`, `vlSheet`.
- `pidlane.css`: 105 eigenschappen die een later blok met dezelfde selector
  overschrijft, vooral het startscherm (regels rond 300–350 tegen 430–445) en
  het oude cirkelontwerp van het loginscherm (2151–2300 tegen het herontwerp
  van 02-10).
- 19 lege catches zonder reden, in `config.js` en de inline scripts van
  `index.html`.

---

## 06-10-2026 — Lege plekken in Slim visueel

**Uit het gebruik, 22:16, op de CX-5.** Op het temperatuurscherm bleven OLIE
en BUITEN leeg: geen 015C en geen 0146. "5 sensoren is vol en alles OK, maar
2 lege balkjes is niets." De auto heeft wel een motorolietemperatuur, maar
als eigen PID (221310 op 7E0). De ketens kenden alleen mode 01.

**Wat nu.** Een plek met `zoek` neemt ook een eigen sensor waarvan de naam
past. En elke plek is met de hand te kiezen. Eén regel kwam uit de bestaande
test: de telemetrie zet TL01 met opzet op twee plekken, de horizon en het
autootje. Een eerste "nooit dubbel" brak dat. De regel is nu: alleen een
sensor van búíten de eigen keten (een keuze of een naamtreffer) mag niet
dubbel staan.

**Ook gevonden.** De mutatie "Slim visueel geeft de motorsoort niet door"
had als anker `PF().indeling(pr, bruikbaar, motor)`. Na een vierde argument
paste dat anker nog steeds, maar de vervanging maakte er een syntaxfout van.
De test werd dus rood om de verkeerde reden. Een mutatie die "gevangen"
zegt, bewijst alleen iets als hij de bedoelde fout nabouwt.

---

## 06-10-2026 — Banden elke vijf minuten, als één regel (#396, vervolg)

**Wat er gebeurde.** Op 06-10 om 21:56, vóór de testrun, stonden de acht
banden nog als losse vinkjes in de sensorlijst ("EIGEN 8/9"). Dat had sinds
#421 niet meer gekund. Volgens de bestuurder was de uitrol nog niet gedaan, dus de
telefoon draaide de code van vóór #421. Dat is geen fout in #421, maar het
laat wel zien dat een merge niet hetzelfde is als wat er op de telefoon
staat.

**De wens.** "Van mijn part mogen de 8 banden PIDs onder 1 naam, en maar 1
keer per 5 min even meten." Het open gat van #396 was precies dit: een band
die tijdens de rit leegloopt, zag je pas als je het venster opende.

**Wat nu.** Eén regel "🛞 Banden" in de sensorlijst. Het vinkje is een
voorkeur van het toestel (`pl_banden_auto`, standaard aan) en geen PID in
`activePIDs`: een nep-PID daar zou elke module die `activePIDs` afloopt (de
gezondheidscheck, PLMon, de tegels, het rapport) een sensor zonder waarde
laten zien. `tik()` kijkt elke 30 s of het tijd is. De kosten: acht keer
ATSH, vraag en ATSH terug is zo'n 1,2 s per vijf minuten, dus 0,4% van de
bus.

**Nog open.** Of 1,2 s klopt op de CX-5 en geen hapering van de meter geeft,
zie je alleen tijdens een rit: het BT-log toont elke ronde als
"🛞 Banden gevraagd".

---

## 06-10-2026 — Banden op verzoek (#396)

**De vraag.** "De 8 pids allemaal trenden en monitoren is onzin." Sinds
28-09 ging een band zonder gekozen tempo elke minuut de pollus in, met
`EIGEN_PER_RONDE` = 2 als rem. Op de CX-5 zijn dat acht PIDs op ECU-adres
720, elk met ATSH heen en terug. Ze stonden ook als acht losse tegels met
een trend in de keuzelijst. Dat zijn acht antwoorden op één vraag: staan de
banden op spanning, en worden ze niet te heet.

**Wat nu.** Het tempo is `opverzoek`. `pidsDueNow()` slaat zo'n PID over,
ook als hij nog in `activePIDs` staat van een eerdere keuze, en hij komt
niet in de keuzelijst. `PLBanden.ververs()` vraagt alle druk- en
temperatuur-PIDs in één `withBus`-beurt: bij het openen van het venster,
met ↻, en via `eenmaal()` één keer per verbinding als Slim visueel opbouwt.
Er gaat niets naar de datalog of de sessiestatistiek, alleen `updPID`. Een
meting is pas na een half uur dof in plaats van na drie minuten. Anders zou
het lampje grijs worden zodra je wegrijdt.

**Bewust niet gedaan.** Het issue noemt de waakronde als optie: "die wacht
toch op ruimte in de bus". Dat zou een band die tijdens de rit leegloopt
alsnog vangen. De waakronde is wel van `supportedPIDs` (mode 01), en een
eigen PID met een ander ECU-adres past daar niet zonder meer in. Dat is een
eigen issue waard. Ook niet gedaan: één tegel "Banden" in de keuzelijst. Het
lampje en het venster zijn nu die ene weergave.

---

## 06-10-2026 — Het ATST-geheugen was een ratel (#414)

**Wat er gebeurde.** Drie dingen samen maakten een ratel. `noteAntwoord()`
zette de ATST een trede hoger zodra 3 van de 20 verzoeken een PID misten die
kort geleden nog antwoordde, en schreef dat meteen in het voertuigprofiel.
`plStUitGeheugen()` nam bij de volgende verbinding elke bewaarde bron behalve
`standaard` over zodra die hoger was dan de meting. En `bewaar()` schreef
daarna het hele profiel terug, met `bron:'geheugen'` en een verse
`gemetenOp` — de half-jaargrens schoof dus elke keer mee. Een misser die
niets met timing te maken had (motor uit, een ECU die een groep overslaat)
duwde de ATST zo blijvend omhoog: de CX-5 op 0xFF (1020 ms) bij een
traagste antwoord van 81 ms.

**De keuze.** Uit het issue kwamen twee wegen: bijsturen niet meer bewaren, of
het geheugen laten vervallen als de meting een paar keer lager uitkomt. De
eerste gekozen, omdat de tweede een tweede regelkring met eigen drempels is
die zelf weer gemeten moet worden. "Alleen omhoog" blijft: een koude meting die
de vorige keer hoger uitkwam is echte kennis over die auto.

**Wat het niet oplost.** Binnen één verbinding kan het bijsturen nog steeds tot
de top klimmen op missers die geen timing zijn. Dat is een vraag over
`plStMoetOmhoog()`, niet over het geheugen; daar hoort een rit bij (#394 punt
1 gaat over de bodem). Wat er al in een voertuigprofiel staat met bron
`bijgestuurd` of `geheugen` wordt genegeerd, niet gewist: de eerstvolgende
verbinding met een meting overschrijft het.

---

## 06-10-2026 — Telemetrie alleen als de telefoon vast zit (#418)

**De vraag.** Telemetrie mag alleen meetellen in analyses of beoordelingen
als zeker is dat de telefoon vast in een houder zit, niet op schoot of in
een vakje. Anders niet meetellen en heel dof tonen.

**Waarom bij updPID en niet bij elke lezer.** Rapport, AI, bevindingen, de
deel-tap van pidlane-remote.js en de bulk-opname lezen allemaal pidVals of
pidHist, en die worden alleen door updPID() gevuld. Eén poort vóór updPID
dekt ze dus allemaal; een vlag per waarde had elke lezer moeten leren
filteren, en de eerstvolgende nieuwe lezer was hem vergeten. Tekenen gaat
rechtstreeks via applyG().

**Waarom de wiebel een vector is.** Eerst lag de grootte van de draaisnelheid
voor de hand, maar een trillende houder heeft een flinke gemiddelde
|ω| zonder dat er iets beweegt. Eerst de vector filteren laat trillen
uitmiddelen naar nul, en een toestel dat gepakt wordt of op schoot schommelt
niet. Het gieren (draaien om omhoog) gaat er vooraf af: een rotonde is geen
losse telefoon. Zonder gyroscoop komt dezelfde vector uit u×u′/dt.

**Wat het niet kan.** Een telefoon die plat in een vakje ligt en dáár genuld
is, onderscheidt de app niet van een houder: Nulstellen geldt als de
verklaring. Een telefoon die gaat bewegen telt nog zo'n halve seconde mee,
tot het filter de wiebel ziet. De drempels (15°, 8°/s, 5 s) komen uit de
tafel; de rit van #418 moet zeggen of een vaste houder over drempels te vaak
wegvalt.

**Een test die op de drempel lag.** De bochttoets van #404 reed 72 km/u met
0,2 rad/s, precies de 4 m/s² van SIT.bocht. Met een nulstand die net iets
anders binnenkwam werd dat 3,9999999 en telde de bocht niet. Nu 0,21 rad/s.

---

## 06-10-2026 — De beheerdersdemo (#409)

**De vraag.** "Ik heb als admin geen voertuigen en kan met de demo te weinig
laten zien." Mijn voertuigen hangt aan het klantplatform (`klantAuth()` in
`worker.js`), en een beheerder is geen klant: die lijst blijft voor admin dus
leeg. De demo was de enige manier om de app te laten zien, en de zandbak gaf
daar een voorbeeldrapport in plaats van een analyse, en weigerde bestanden.

**Wat nu.** `PLDemo.volledig()` = demo én `isAdmin()`. Dan rekent de AI echt
op de gesimuleerde waarden en worden exports echt opgeslagen. Het blijft een
zandbak voor wat anderen raakt of blijft hangen: referentiedata en de applog
(verzonnen ritten tussen echte), tegoed, het klantplatform en de opslag op het
toestel. Het rapport heet in het overzicht nog steeds `🧪 DEMO`.

**Wat dit níét doet.** Een beheerder krijgt geen Mijn voertuigen: dat vraagt
om admin als klant in de worker, en dat raakt toegang en privacy. De recorder
(`pidlane-bulk.js`) neemt een demo nog steeds niet op. De privacyregel "in de
demo gaat er niets naar onze server" in de handleiding klopt voor klanten,
niet voor de beheerdersdemo; die is alleen voor de eigenaar, en kost
API-tegoed bij elke analyse.

---

## 06-10-2026 — Diesel in de weergaven van Slim visueel (#393)

**Wat er misging.** `PLVisProfiel` had per plek één keten, voor elke motor
dezelfde. Op een diesel bleven daardoor lambda (de schaal rond 1,00), de
brandstoftrims, de O₂-sprong na de kat en de ontstekingshoek leeg of
zinloos, en de neonring liep tot 8000 tpm. De Full function test wist dat al
(emissie op een diesel = "ongeschikt") maar zette er niets tegenover.

**Wat nu.** Een plek kan `diesel:{…}` dragen: die velden komen op een diesel
in de plaats, ook rol en soort. Emissie wordt roetfilter (drukverschil,
temperatuur, regeneratie), NOx, AdBlue en EGR; Motor laaddruk, injectie en
het gaspedaal; Verbruik laaddruk in plaats van luchtmassa; Temperatuur het
uitlaatgas. De motorsoort komt uit `detectEngineType()`, via
`PLVisueel.indeling()`. De Full function test beoordeelt een diesel nu op
díe plekken, dus een diesel met roetfilter-PIDs krijgt Emissie "goed".

**Niet nagemeten.** Welke van die PIDs een echte diesel meldt (017A, 0183,
0185, 018B zijn OBD-II-uitbreidingen die lang niet elke ECU heeft) is nog niet
op een auto gezien. De schermafdruk in #393 kon in de sessie niet geopend
worden; welke weergave daar precies leeg stond, is dus afgeleid uit de
ketens, niet gezien. De bereiken (roetfilter 0–30 kPa, NOx 0–1500 ppm) zijn
schattingen voor een balk, geen grenswaarden.

**Gevonden, niet gerepareerd.** `pidlane-data.js` heeft `'017C'` twee keer in
`ALL_PID_DEFS` (regels 826 en 827, "DPF temperatuur inlaat B1" in Emissie en
"DPF inlaattemp B1" in Temp). In een objectliteral wint de tweede stil.

---

## 06-10-2026 — Slim visueel: een accu die wegflitste en een VIN rechtsboven

**Het acculampje.** `lampGetal()` geeft `null` zodra een waarde ouder is dan
drie keer het meettempo (minimaal 5 s). Voor de belasting is dat goed: een
oude belasting naast "Motor aan" liegt. Maar de accuspanning (0142) wordt
traag gevraagd, en met `null` viel het hele acculampje weg tot het volgende
antwoord. Een accu verandert niet per seconde; het lampje blijft nu staan,
dof, en verdwijnt pas na een minuut zonder antwoord.

**De VIN rechtsboven.** `updateVehicleCard()` riep `showVtag(vin || merk)`
aan. De zichtbare statusregel filterde een VIN al weg (`sysNaam`, 29-09),
maar `#vtag.dataset.naam` bewaarde hem, en de tooltip van de voertuigchip en
de ingeklapte voertuigkop lazen die. De rem zit nu in `showVtag()` zelf, zodat
geen aanroeper hem nog kan omzeilen.

**Privacy bij 3.2.0.** De telemetriewaarden gaan mee met een AI-analyse als
gewone meetwaarden (`pidlane-aanlevering.js` neemt elke actieve PID), maar
niet met de referentiedata (het veldlab leest ze niet). De akkoordteksten
gaan over het uitlezen van de auto en de referentiedata, en blijven daarom
gelijk; `AKKOORD_TEKST_SINDS` hoeft niet op te schuiven. De privacyverklaring
noemt de sensoren wel.

---

## 06-10-2026 — Verbindprofiel: drie dagen kennisbank, en een geheugen dat alleen omhoog kan (#391, #414)

**Waarom dit hier staat.** De administratie bij PR #390 (03-10) bleef liggen
om usage te sparen (#391). De afwijkingen van het plan staan nu in §10 van
`PIDLANE-VERBINDPROFIEL.md`; hier staat wat er achteraf uit de data bleek.

**De kennisbank werkt, ook zonder `run_worker_first`.** `/verbind/profiel`
staat niet in de lijst in `wrangler.toml`, en de kop van die lijst zegt dat
zo'n route een 404 geeft. Toch staan er 20 records in `verbindprofielen`
(03-10 19:48 tot 06-10 06:05). Een pad zonder bestand valt door naar de
Worker, zoals `test-verwijzingen.js` al opmerkte. De waarschuwing in
`wrangler.toml` is dus strenger dan de werkelijkheid. Hij is niet aangepast:
een route in de lijst schaadt niet, en wie hem volgt doet niets fout.

**Het geheugen werkt als een ratel.** Op de CX-5 liep de ATST in drie dagen
van 0x0C (48 ms, gemeten) naar 0xFF (1020 ms, uit het geheugen), terwijl het
traagste gemeten antwoord 81 ms was. Vermoedelijk:
- `noteAntwoord()` stuurt tijdens de rit omhoog op elke misser, ook op een
  misser die niets met timing te maken heeft;
- `bewaar()` schrijft dat meteen weg;
- `plStUitGeheugen()` neemt de hoogste waarde over, een half jaar lang.

De keuze "alleen omhoog" uit fase 4 was bedoeld tegen een te lage ATST die
een gezonde auto stil maakt. Hij beschermt nu tegen het ene en veroorzaakt
het andere. Niet gerepareerd: #414.

---

## 06-10-2026 — Berekende PIDs: een bron die wegviel kwam niet terug (#392)

**Waarom.** `bronnenErbij()` zette de bronnen van een gekozen berekende PID
één keer per sessie aan, en de vlag `_bronGezet[pid]` stond al vóór het
resultaat. Viel een bron daarna uit de selectie (met de hand uitgezet, of bij
een herbouw), of weigerde de sensorpoort hem de eerste keer, dan werd het
nooit opnieuw geprobeerd: een lege tegel tot de app herstartte. En kon een
gekozen berekende PID op deze auto helemaal niet, dan zei niets waarom.

**Nu.** Opnieuw aanbieden zolang er een ontbreekt, hoogstens eens per 5 s,
met een logregel per toevoeging. Een weigering één keer per verbinding, en
"niet te berekenen" met de ontbrekende bron erbij. Welk geval op de
screenshot van het issue speelde, is niet na te gaan; de test bouwt ze
allebei na.

---

## 06-10-2026 — G-cirkel: zij-G volgde de kracht, niet het gevoel (#407)

**Besluit.** De stip volgt het lichaamsgevoel: rechts sturen zet hem links.
TL04 blijft meten wat er op de auto werkt (rechts = +), zodat de data en de
tests van de telemetrie niet omdraaien; alleen `gPunt()` spiegelt. Het
piekballetje blijft 3 s staan op de grootste gecombineerde uitslag
(lengte en zij samen), zodat één blik genoeg is.

---

## 06-10-2026 — De koopcheck nam je eigen kenteken over (#331)

**Wat er gebeurde.** `koopRdwLookup()` schreef het kenteken van de auto die je
overweegt in `pl_kenteken`. Dat is de sleutel die de app als jóuw auto leest:
`_uvKey()` valt er zonder VIN op terug, en het dossier eronder gaat mee de
AI-prompt in (`_dossierPromptLine`). Na één koopcheck lazen en bewaarden
km-stand, onderhoud en distributie dus onder een vreemd kenteken, ook bij de
volgende echte verbinding zonder VIN. Gevonden op 28-09 tijdens het demowerk.

**Wat er nu staat.** De regel is weg. Het rapport leest al
`_koopRdwData._kent`, en PLRecall krijgt het kenteken uit het event, niet uit
de opslag. Er is niets anders dat het gecheckte kenteken uit `pl_kenteken`
las.

**Niet meegenomen.** De koopcheck zet ook `vehicleInfo.merk/model/year` op
de gecheckte auto, "voor de AI". Dat is een vluchtig object en geen opgeslagen
sleutel, maar zolang je niet opnieuw verbindt, gaat een volgende AI-vraag
over je eigen auto met die gegevens uit. Een eigen onderwerp, geen issue
aangemaakt.

---

## 06-10-2026 — Bluetooth uit las als "adapter niet gevonden" (#359)

**Waarneming (30-09, Android 16).** `SPP scan: Bluetooth is disabled` in het
log, en toch liep de keten door: SPP, BLE (12 s), een tweede ronde. Twee keer
achter elkaar, samen anderhalve minuut. De melding aan het eind: *Adapter in
OBD-poort? Contact aan?*

**Waarom.** `connectSPP()` ving de scanfout op als waarschuwing en ging
verder met een lege lijst. Zonder kandidaat gooide hij dan "geen adapter
gevonden", en de keten kende alleen permissie en een geannuleerde kiezer als
reden om te stoppen.

**Wat er nu staat.** Twee lijnen. Vóór de keten vraagt `btAanVoorKeten()` de
SPP-plugin of Bluetooth aan staat, en laat Android zo nodig om aanzetten
vragen. Vanaf Android 13 mag een app Bluetooth niet zelf aanzetten (de
SPP-plugin weigert dan, zie `BluetoothSerialPlugin.java`); de systeemvraag
via de BLE-plugin (`requestEnable`) wél. In de keten stopt een fout die
`btUitFout()` herkent alles, net als een permissieweigering.

**Wat niet getoetst is.** De systeemvraag zelf en wat de BLE-plugin op een
echt toestel teruggeeft. `test-btuit.js` draait de echte code met een
nep-plugin. Antwoordt de plugin anders dan verwacht, dan is de stand
'onbekend' en loopt de keten zoals vroeger. Dat is gekozen boven een
verbinding die niet start.

**Niet meegenomen.** De ruis `SPP permissie: Missing the following
permissions…` als INFO bij elke poging. Die staat ook in #359, maar het is
een ander onderwerp.

---

## 06-10-2026 — De demo logde wél, en zonder sessie 25× een 401 (#360)

**Waarneming (30-09).** Een demo vanaf het loginscherm, zonder sessie:
elke 15 s `Server weigert (401) bij …/airtable/log`, zes minuten lang.

**Wat er al stond.** Sinds 29-09 schreef `logToSheets()` een demoregel met
`Demo=true` en zonder merk, jaar of VIN — een bewuste keus: "de regel zegt
iets over de app". De demopoort liet `/airtable/log` daarom door. Met een
sessie kwamen die regels dus in D1, terwijl de app, de handleiding en de
Play-tekst zeggen: *in de demo wordt niets bewaard*.

**Besluit bij de release van 3.2.0: niet versturen.** Een belofte aan de
gebruiker weegt zwaarder dan de diagnosewaarde van een verzonnen rit, en een
Play-reviewer start juist de demo. Twee lijnen: `logToSheets()` stopt in de
demo vóór het pseudonimiseren, en `netBesluit()` weigert de route.

**De 401-lus was een tweede, losse fout.** `flushAirtable()` zette elke
mislukte batch terug en plande over 15 s opnieuw, ook bij een 401 die niet
vanzelf overgaat. Nu: zonder token niet versturen, na een 401 niet opnieuw
met hetzelfde token. Een demoweigering (403 met `demo:true`) gooit de batch
weg; terugzetten zou hem ná de demo alsnog laten vertrekken.
## 06-10-2026 — Bandengrenzen: absoluut, niet alleen relatief (#370)

**Wat de branch van 30-09 deed.** `ccr-8e6efa44` gaf eigen band-PIDs een
standaardbereik, maar bewust zónder grens voor de spanning: "het oordeel over
een band is relatief (PLBanden), niet absoluut". De temperatuur kreeg oranje
vanaf 65 en rood bij 80.

**Wat het issue vroeg, en wat er nu staat.** Rood onder 1,5 en vanaf 3,5 bar
op een balk van 0–4, en rood vanaf 65 °C op een balk tot 80. Besloten bij de
release van 3.2.0: zoals het issue. Het relatieve oordeel van PLBanden blijft
ernaast bestaan; een absolute grens vangt wat een vergelijking tussen vier
banden mist, zoals vier banden die samen te zacht staan.

**Waarom er een veld bij kwam.** `slimTempSchaal()` laat de temperatuurbalk
vollopen op de gevarengrens. Rood vanaf 65 gaf dus een balk die op 65 vol
was, niet op 80. Het nieuwe veld `balkVol` zegt waar de balk vol is, los van
de grens. Alleen bij de standaardschaal: een eigen bereik van de klant houdt
zijn eigen schaal.

## 04-10-2026 — De rit-monitor meldde schakelen als defect (#400)

**Waarneming.** Een melding in de rit-monitor terwijl de bestuurder aan het
schakelen was. Nagebouwd in `test-watcherschakel.js`: 55 km/h, om de 9 s
tussen 3e en 4e, elke wissel over 1 s. De oude code gaf `TEST:RPM_CONST` én
`TEST:RATIO_CONST`.

**Waarom.** `_overbrenging()` herkende een schakeling aan de grootste sprong
tussen twee *buur*metingen (>12%). Dat klopte bij de poll van toen; bij 250 ms
is een schakeling — koppeling in, toerental zakt, koppeling uit — vier metingen
van elk ~7%. De drempel werd dus nooit gehaald en de 25% verschuiving telde als
onrust of slip. Daarnaast legde de test de laatste *n* toerentallen naast de
laatste *n* snelheden: op volgorde, niet op tijd. Lopen die twee op een ander
pollritme, dan is de verhouding ruis.

**Wat er nu staat.** Schakelen = ≥12% verschil binnen vier metingen. Een
misfire of slip bij constante snelheid haalt dat niet: de wielen houden het
toerental vast. Na een schakelmoment (eigen verhouding over 3 s, of een ander
cijfer / `N` bij `PLGear`) zwijgen de tests met `aandrijving:true` en de
bevroren-waarde-watcher 8 s.

**Dezelfde ronde, dezelfde soort fout — een grens die bij de auto van nu
normaal gedrag is.**
- *Bevroren* vergeleek met 40 rpm toerentalvariatie; dat haalt een motor bij
  constant rijden op wind en wegdek, terwijl de snelheid op hele km/h gelijk
  blijft. Nu 200 rpm én 8%. Bij gas los (belasting <15% of remmen) staan
  gasklep, belasting, MAF en inlaatdruk terecht stil.
- *Laadspanning* <13,2 V: een slimme dynamo laadt bewust 12,5–13 V. Nu
  <12,7 V gemiddeld over 30 s (onder de rustspanning van een accu = laadt niet).
- *Koelwater* >108 °C: VAG en BMW regelen deellast op 105–112 °C. Nu >112 °C
  gedurende 20 s, of meteen boven 118 °C.
- `_MON_ERNSTIG` in `pidlane-totalcheck.js` kende `TEST:ECT_HOOG` niet; de
  naam die PLWatch geeft. Oververhitting kwam oranje binnen, zonder
  Verifieer-knop.

**Niet aangeraakt, wel gezien.** `x_laadspanning` in de TotalCheck
(`pidlane-totalcheck.js`, band 13,2–15,2) heeft hetzelfde slimme-dynamo-
probleem; dat is een ander scherm en hoort in een eigen issue.

**👎 Klopt niet.** Wat er na deze fix nog vals binnenkomt, verzamelt de
bestuurder zelf: een reden per melding, bewaard aan het event, lokaal
(`pl_mon_feedback`, 200 regels) en in de logtabel (`Type=melding_feedback`,
`Feedback`=reden, `Outcome`=`vals`/`bug`, `PIDs`=de 5 s-terugkijk). Niet
eerder drempels verschuiven dan dat er een stapel van ligt.

## 03-10-2026 — Waarom de T6 stukgaat waar de CX-5 goed loopt (#388, #389)

**De vraag.** Dezelfde app, dezelfde adapter: op een Mazda CX-5 2018 31,7
verzoeken/s bij 25 ms, op een VW T6 een ELM-herinitialisatielus en PIDs die
"niet ondersteund" lijken. #388 en #389 noemen als oorzaak dat de app één
universeel tempo heeft zonder fabrikant-check, en stellen een merktabel voor
die batching, pauze en groepsgrootte zet.

**Die diagnose klopt niet, en dat is nagekeken in de bron.** De regelkringen
staan er al: adaptieve groepsgrootte 3→2→1 (`_groepTel`,
`pidlane-plload.js:1025`), batch-uitval met herstel na 30 s (`batchDip`,
`:952`), het onvolledig-oordeel dat "deze auto heeft die PID niet" onderscheidt
van "dit antwoord miste er een" (`plGroepOordeel`, `:990`), het
antwoordcijfer-geheugen met zelfcontrole (`PLAntwoordtal`, `:889`), batch
alleen op CAN (`:717`) en alleen op mode 01 (`:737`), bitmaps nooit in een
batch (`:734`), en het protocolgeheugen (`pidlane-bt.js:1632`). Een merktabel
die dezelfde knoppen zet, is een tweede regelaar op één actuator — precies de
vorm die in `CLAUDE.md` onder "Eén ding heeft één betekenis" als drie keer
eerder een bug staat.

**Wat er wél staat, en het is één hexgetal.** `ATST64` staat voor élke auto in
de basisreeks (`pidlane-bt.js:1702`, `ELM_BASELINE` in
`pidlane-data.js:525`): 0x64 × 4 ms = 400 ms. Met `ATAT1` is dat het plafond
waarbinnen de adapter een antwoord moet zien. Op de CX-5 antwoordt de ECU in
25 ms, zestien keer onder de limiet, dus je merkt het nooit. Een verzoek dat
bij een VAG via de gateway naar de motor-ECU gaat, kan erlangs — en dan is het
antwoord niet traag maar weg, en ziet de app een auto die zijn eigen PIDs niet
ondersteunt. De voorgestelde `interPIDDelay: 30` raakt dit niet: die pauze zit
aan onze kant, de limiet staat in de adapter.

**En dan versterkt het zichzelf.** Vier plekken lezen een lege buffer als
mogelijk dode socket (`pidlane-bt.js:1107`, `:1134`, `:1182`, `:1227`). De
guard zelf is netjes — `isConnected` eerst, 10 s afstand, uit tijdens een scan
— maar op een auto waar lege antwoorden het normale gevolg van die 400 ms zijn,
is élk leeg antwoord een reden om de socket te betwijfelen. Gaat er dan
geherinitialiseerd worden, dan gooit de harde ELM-poort dicht
(`_elmPoortDicht`, `:788`) en komt élk geweigerd commando terug als `''`
(`:932`, `:1377`) — dezelfde lege string als een uitgebleven antwoord. De
poll-lus kan dat verschil niet zien en boekt het als dip
(`pidlane-plload.js:779`). De regelkringen krimpen dus op een meting die niet
over de auto ging maar over onze eigen poort. Het log in #388 staat er
letterlijk: `Multi-PID leeg TX="01492" RX="" — dip`, dan `"010C2" geweigerd:
ELM-herinitialisatie bezig`. `_herstelNaProtocolLock()` (`:1056`) is precies
voor zulke nasleep gemaakt, maar wordt alleen na een protocolvergrendeling
aangeroepen, niet na een re-init.

**De onderliggende vorm: de regelkringen leren in de verkeerde richting.** Alle
acht beginnen optimistisch en zakken op fouten. Die fouten kosten op de CX-5
milliseconden en op een strakke ECU seconden: een fout antwoordcijfer is 5
minuten blokkade (`ANTWOORDTAL_BLOK_MS`), een misgelopen protocol is `SEARCHING`
tot 13 s per commando, een vermoede dode socket is drie pogingen plus een
re-init met de poort tot 15 s dicht. Optimistisch beginnen is goedkoop als
leren milliseconden kost en duur als het seconden kost. Dat is geen
merkprobleem maar een richtingprobleem — en dat is de reden dat het ontwerp in
`PIDLANE-VERBINDPROFIEL.md` meet in plaats van opzoekt.

**Twee dingen uit #389 die niet kunnen wat ze beloven.** Een profiel op de VIN
komt te laat: `initELM327()` zet de basis, `scanNetworks()` detecteert met
`0100`, en pas daarna leest `startDiscovery()` de VIN — de T6 gaat stuk vóór dat
moment. En de voorgestelde mode-22-PIDs (`222005`, `221F24`) zijn niet pollbaar:
de PID-sleutel is vier tekens, mode plus één byte, en dat staat met de meting
erbij in `pidlane-uitgebreid.js:37-49`.

**Waar de handleiding in #389 vandaan komt.** Hij is door een taalmodel
geschreven dat de repo niet gedraaid heeft: hij noemt
`vinInfo.vin = "JTHBP5C2XA5034656"` als "Mazda CX-5" (`JTH` is Lexus), citeert
"huidige code" in `pidlane-rijsituatie.js` die daar niet zo staat, en mist de
plek waar het batchen echt gebeurt (`_pollRonde` in `pidlane-plload.js`). De
meetgetallen erin (31,7 req/s, 25 ms, 78% busbezetting) komen uit een echte
testrun en zijn wél bruikbaar. Bewaard omdat het de kortste illustratie is van
de regel uit `CLAUDE.md`: een geruststellende of alarmerende tekst van een bot
is een waarneming, geen conclusie — en een regelnummer in zo'n tekst is geen
bewijs dat het bestand gelezen is.

---

## 01-10-2026 — Releasecontrole: drie beloften die de code niet hield

**De vraag.** De gesloten test was af; vóór de productierelease nalopen op
dubbelingen, stomme fouten en fixes die iets anders stuk maakten.

**De zandbak brak uitloggen (29-09 → 01-10).** `DOORLAAT` in
`pidlane-demo.js` noemde `pl_session` en `pl_sessie`, maar het sessietoken
staat onder `pl_tok` (`TOK_KEY`). Uitloggen tijdens de demo wiste dat token
alleen in de laag; `logout()` roept via `handleConnect()` `plDemoStop()` aan,
de laag verdween, en het echte token stond er weer. De volgende start logde
vanzelf in, op een gedeeld werkplaatstoestel. De lijst noemde twee namen die
er bijna op leken; `test-demozandbak.js` legt de lijst nu naast de echte
constanten in `pidlane-auth.js` in plaats van naast een naam die iemand
overtikte.

**Het e-mailadres ging mee, al sinds het veldlab en de logtabel bestaan.**
Bij een klant is `currentUser.name` het e-mailadres. Dat werd `Tester` in
elk veldlabrecord (los veld en in het JSON-blob) en `User` in elke logregel.
Het akkoordscherm, `privacy.html` en de Play-beschrijving zeiden alle drie
"zonder je naam, e-mailadres of kenteken". De VIN was in augustus al
afgevangen op het ene punt waar alles langskomt (`_vlSchoonVoorVerzending`);
het e-mailadres staat nu op dezelfde plek, en `logToSheets()` gebruikt
dezelfde functie. Dicht bij twijfel: ontbreekt `pidlane-veldlab.js`, dan gaat
er geen gebruiker mee.

**Wat er al stond, gaat mee weg bij verwijderen.** De opruimer wiste Mijn
voertuigen en het klantrecord, niet de logregels en veldlabrecords met het
adres. Nu wel (`klantSporenWissen`), vóór het klantrecord, in dezelfde
try: mislukt het, dan blijft het account staan en probeert hij het de
volgende nacht. **Niet gedaan:** de bestaande rijen van klanten die níét
verwijderd zijn, staan nog met hun adres in `logregels` en
`veldlab_sessies`. Dat is een eenmalige SQL in de D1-console, geen code:
`UPDATE logregels SET User = '' WHERE User LIKE '%@%';` en
`UPDATE veldlab_sessies SET Tester = '' WHERE Tester LIKE '%@%';` (het
JSON-blob van oude veldlabrecords bevat het adres dan nog).

**Data safety.** §11 zei "Diagnostics: niet aanvinken, er gaat geen
crashrapportage naar een dienst". Dat was een redenering over crashrapporten;
de logregels zijn diagnostiek die naar de eigen server gaat, en dat telt.

**De reviewnotitie liep achter op de zandbak.** §7 beloofde een echt
AI-rapport via de demo; sinds 29-09 geeft de demo een voorbeeldrapport en
heet de knop na inloggen anders. Bewust niet veranderd: de AI blijft in de
demo dicht (blok 5 bewaakt dat). Daarmee ziet een reviewer zonder auto geen
echte analyse; de notitie zegt dat nu en raadt een schermopname aan.

**Gezien en niet aangeraakt.** Het akkoordscherm maakt delen voor
referentiedata verplicht en koppelt het aan het proeftegoed, terwijl
`privacy.html` zegt dat die toestemming apart gevraagd wordt en in te trekken
is. Het veldlab staat bovendien standaard aan (`pl_veldlab_uit`), los van dat
akkoord. Dat is een keuze over toestemming, geen fout in code — en een
gewijzigde toestemmingstekst maakt eerdere akkoorden ongeldig.

---

## 01-10-2026 — Het logarchief: samenvatten vóór wissen

**De vraag.** Logregels ouder dan zeven dagen bundelen, filteren, samenvatten
en apart wegschrijven. "Cloudflare-logs" is hier de D1-tabel `logregels`: de
Workers Logs van het dashboard bewaart Cloudflare zelf (dagen, niet
instelbaar) en zijn vanuit de Worker niet te lezen.

**Waarom niet het bestaande `DELETE`.** De logronde van #260 wiste kaal. Dan
is het verloop van een oude rit weg, ook de vraag "kwam deze fout vaker
voor". Een samenvatting per rit houdt dat, voor een paar honderd bytes.

**Wat de test vond terwijl hij geschreven werd.** De eerste versie nam per
ronde de regels tot het hoogste te wissen id. Een uitkomstregel die ná de
laatste gewone regel van zijn rit kwam, viel daar buiten — en daarmee de
issues en het aantal uitkomsten van die rit. Nu doen uitkomstregels ouder
dan de grens altijd mee, maar alleen in velden die je vaker kunt uitrekenen
zonder dubbel te tellen (maximum, vereniging).

**De tweede valkuil, met tegenproef.** Archiveren en wissen los van elkaar:
lukt het archief en faalt het wissen, dan staat er een archiefrij en blijven
de regels staan — en telt de volgende ronde ze nog eens. Daarom één batch.
Een test die alleen het archief laat falen zag dat verschil niet; hij laat
nu het wissen falen.
## 01-10-2026 — De meetrit: waarom vier "gesloten" niets sloten (#302 #333 #337 #338 #376)

**Wat er misging met de opdrachten van 27–29 september.** Opdracht 21 (#337)
gaf "gesloten" op *de snelheid bleef binnenkomen* en *de luchtmassa bleef
binnenkomen*; of CA03 en CA10 binnen hun bereik bleven stond er niet in, en de
vraag daarover kreeg "niet gekeken". Opdracht 23 (#302) sloot op *de meting
liep door*, terwijl de responstijd een vraag aan de bestuurder was. Opdracht
18 (#333) kon niet zien welke groep de proef adviseerde, en drie groepsproeven
in D1 (28-09, 30-09, 01-10) zeggen niet of ze koud, warm of rijdend liepen.
Opdracht 17 (#319) bleef vier keer "nog niet" op een stap die de app nooit
zette. De vorm is telkens dezelfde: de proef mat iets dat wél te meten was,
in plaats van het ding waar het issue over ging.

**Wat er nu staat.** Een app-maat per vraag, uit de module die het al wist:
`driftAnalyse()` voor #302, `groepAdvies()` plus de omstandigheid bij de start
van de proef voor #333, het sessiebewijs van `PLBerekend` voor #337, dat van
`PLVisueel` voor #338, en een teller op de balk van #376. "Niet gemeten" is
null, en dan zegt de opdracht "nog niet" en geen "gesloten".

**#337, de oorzaak.** Elke bron hoefde alleen vers te zijn (≤ 3 s). Bij gas
loslaten zakt 0110 meteen, terwijl 0162 nog het koppel van tot 3 s eerder
draagt: rendement 96,7%. Nu moeten de bewegende bronnen van één berekening
binnen 1 s van elkaar liggen. De prijs: een tegel met een trage bron (010D op
2,3 s) ververst minder vaak. Een seconde wachten is beter dan een verkeerd
getal. CA03 klemde op 99 terwijl de tegel tot 50 gaat: bij 5–10 km/u is 60
l/100 km echt, en dan telde elk optrekken als "buiten bereik". De klem staat
nu op 50, en het oordeel over #337 leunt op CA10 (rendement), dat wél kan
ontsporen.

**#338, en wat er níét veranderde.** `_staat.traag` wordt in een sessie nog
steeds niet leeg. Dat was het voorstel van 30-09, en het is bewust niet
gedaan: een PID die van de meter valt wordt door `remt()` naar 2 s geremd en
kan daarna niet meer laten zien dat hij snel is. Een herkansing zou dus een
herbouw heen en een herbouw terug kosten, en dat is precies het knipperen uit
hetzelfde issue. De fout zat niet in het "eens traag, altijd traag", maar in
wát traag heette: de mediaan over alles sinds het openen, inclusief 157 s
achtergrond en een stilstand. Nu telt alleen de laatste minuut onafgebroken
rijden met de meter in beeld. Bij een gat tussen twee tikken (timers
bevroren), een buspauze (een andere lezer) of een stilstand begint die minuut
opnieuw. Beeld-in-beeld en `document.hidden` tellen ook als "niet in beeld":
de meetdienst houdt de JavaScript dan wakker, dus er valt geen gat.

De eerste versie van de test toetste de gat- en buspauzedetectie niet: het
venster van een minuut gooide de trage metingen al weg na 157 s. `plmutate.sh`
liet ze allebei ontsnappen. De proef gebruikt nu een gat van 30 s, binnen het
venster, zodat alleen de detectie het verschil maakt.

**Wat de rit nog moet zeggen.** Of de fixes van vanochtend (#302: het
BT-logvenster op 300 regels, Overzicht, de vaste achtergrond) de drift
wegnamen; of 4–6 PIDs per verzoek ook warm en rijdend winst geven; en of 5 s
lang genoeg is voor de balk. De opdrachten en de volgorde staan in het
meetrit-issue.


## 01-10-2026 — De rest van Airtable naar D1, en wat er daardoor weg kon (#327)

**De vraag.** Na AppConfig "doe de rest nu ook maar": Users, Klanten,
TokenCodes, TokenLog en het veldlab.

**De vorm die gekozen is, en waarom.** Eén laag (`D1_TABELLEN` en de
`at*`-functies) die records teruggeeft in de vorm van Airtable, met dezelfde
veldnamen en de oude rec-id's. Zo bleef de logica van ruim dertig plekken
(saldoslot, inwisselen, beheer, opruimer) wat hij was; alleen de opslag
eronder veranderde. Een eigen relationeel schema per tabel was netter geweest,
maar dan was elke regel tegelijk een vertaling geworden, en dat is de vorm
waarin hier eerder stil velden verdwenen.

**De overzet gebeurt per tabel, bij de eerste aanroep.** Zoals AppConfig, dat
op 01-10 om 15:31 zijn 36 sleutels zelf overzette. Met paginering, met
INSERT OR IGNORE (twee gelijktijdige eerste aanroepen zetten hetzelfde
neer), in stukken van 25 (een veldlabsessie draagt tot 95 KB) en met de
notitie in het laatste stuk. Mislukt de overzet, dan geeft de aanroep een
fout in plaats van een lege tabel: een lege klantentabel zou betekenen dat
niemand meer kan inloggen en dat ook niemand ziet waarom.

**Wat er weg kon.** Drie dingen bestonden alleen om Airtable-calls te sparen:
het onthouden van de gebruikerstabel (28-09), het onthouden van de
accountstatus bij `stand` (vanochtend, PR #380, dezelfde dag weer weg) en de
Airtable-motor van `/admin/tabel`. Met de motor ging ook `formuleTekst()`;
de uitleg van #142 staat verderop in dit archief, en
`test-formule-escape.js` toetst nu de opvolger: een `%` of `_` in het
zoekvak van beheer is een gewoon teken (`d1Zoekterm`, op echte SQLite).

**Een gedrag dat verandert, en terecht.** Airtable gaf een uitgevinkt vakje
niet terug als `false` maar helemaal niet. `if (f.Active === false)` in de
login kon daardoor nooit waar zijn: een gebruiker uitzetten in beheer deed
niets. Na de overzet staat een vakje dat in Airtable leeg was als NULL (er
was niets), en pas een uitzetten in beheer maakt het `false`.

**Wat daarna nog gebeurde (dezelfde dag, na de merge van #381).** De
functies die nog naar Airtable heetten zijn hernoemd (`gebruikersLijst`,
`herhashGebruiker`, `handleLog`, `handleVeldlab`, `handleReferentie`), in een
eigen commit zonder gedragswijziging. **De routes heten nog `/airtable/…`, en
dat blijft zo:** oudere APK's op Play roepen precies die adressen aan, en een
nieuwe naam zou betekenen dat de oude naast de nieuwe moet blijven bestaan.

**Bewust niet gedaan: het saldo atomair in D1.** D1 kan afboeken met één
`UPDATE … WHERE Saldo >= ?`, en dat leek de volgende stap. Het slot in de
Durable Object doet hetzelfde werk al, is getoetst tegen de races van #82 en
#93, en geldt voor alle vijf de schrijvers. Het vervangen levert geen
veiligheid op, alleen een herbouw van de betaalstroom. Komt er ooit een reden
(het slot wordt een knelpunt, of de Durable Object gaat weg), dan is dit de
plek om te beginnen.

**Niet getoetst.** De overzet tegen de echte Airtable. Na de deploy staat per
tabel één regel `[d1] <tabel>: N records uit Airtable overgezet` in de
Worker-log, en `SELECT * FROM d1_overzet` in D1 laat zien wat er is
overgezet.

---

## 01-10-2026 — Airtable-plafond: de belasting zat niet waar #327 hem zocht

**De waarneming.** Dag 1 van de maand, en de werkruimte stond al op 139 van
de 1.000 calls. De stap van 28-09 (de Users-tabel onthouden bij het inloggen)
was dus niet genoeg.

**Wat #327 dacht.** De AI-afboeking kost tot drie calls per aanvraag, en
stond daar als het grote resterende lek. Nagekeken in D1: in de week van
24-09 tot 01-10 staat er **één** AI-rapport, tegen 6–31 sessies per dag en
4–17 opgeslagen rapporten en ritten per dag. De AI is dus niet de belasting.

**Waar het wel zat.** Twee vaste posten per gewoon gebruik:
- `/api/config` bij elke opstart. De randcache van 60 s ving alleen
  opstarts die binnen een minuut op elkaar volgden.
- `stand` van Mijn voertuigen, die bij elke aanroep de klant in Airtable
  opzocht. De app ververst bij het opstarten, bij het openen, en na elk
  opgeslagen rapport of rit.

**Wat er veranderd is.** AppConfig staat in D1 (`app_config`); de Worker
zet de Airtable-tabel één keer zelf over en noteert dat in `d1_overzet`.
De waarde is JSON, omdat er in Airtable ook een vinkje of getal kan staan
en de app `"true"` en `true` allebei leest. De accountstatus bij `stand`
wordt vijf minuten per isolate onthouden; elke schrijfactie uit beheer
vergeet hem.

**De keuze die erbij hoort.** Wie rechtstreeks in Airtable op geblokkeerd
wordt gezet, ziet nog hoogstens vijf minuten zijn eigen voertuigen. Saldo
en AI kijken altijd vers, dus uitgeven kan hij dan niet. Verwijderd staat
in `kp_akkoord` en blijft meteen dicht. `test-klantplatform.js` beloofde
"geblokkeerd in Airtable: meteen dicht"; die toets zegt nu "na de
bewaartijd".

**Eerst niet gedaan, en waarom.** Het vergeten zat eerst óók in
`klantPatch()`. Twee lagen die hetzelfde doen, betekenen dat geen enkele
mutatie op één ervan rood wordt. De router dekt alle schrijfacties uit
beheer, ook de twee die buiten `klantPatch()` om schrijven; die is gebleven.

**Wat nog in Airtable staat:** Users, Klanten (met saldo), TokenCodes,
TokenLog en het veldlab. Of dit genoeg is, laat de teller aan het eind van
de maand zien.

---

## 01-10-2026 — Het BT-logvenster groeide zonder grens: elke logregel werd duurder (#302)

**De vraag.** "Bij een schone opstart haal je 20 per seconde, daarna zakt
het naar 8 à 10." Het verloop van 08:43–08:51 stond al in #302: 43 → ~120
ms per verzoek in tien minuten, nul busfouten, app ruim één kern bezig.
Gezocht is naar iets dat per commando groeit.

**Wat er groeide.** `btDiag()` kapt `_btLog` af op 1400 regels
(`btLogAfkappen`), maar hing in het element `#btLog` bij elke regel een
`div` bij die er nooit meer uitging. Per verzoek zijn dat minstens twee
regels (`TX:` en `… klaar:`). Bij ~20 verzoeken per seconde staan er na tien
minuten 25.000–30.000 in. Daarna zet `btDiag()` `scrollTop=scrollHeight`,
en dat dwingt een lay-out van een element dat steeds langer is.

**Gemeten, in Chromium met de echte app** (1000 aanroepen van `btDiag()` per
blok, venster dicht):

| regels in het element | per regel, ervoor | per regel, erna |
|---|---|---|
| 1.000 | 0,32 ms | 0,28 ms |
| 11.000 | 3,5 ms | 0,26 ms |
| 31.000 | 9,9 ms | 0,21 ms |

Met het venster open is het hetzelfde. Op een telefoon is een kern trager
dan deze desktop, dus de getallen daar zijn hoger. Bij twee à drie regels per
verzoek is dat na tien minuten 20–30 ms per verzoek op deze machine: de
orde van de stap van 43 naar 120 ms.

**Waarom de browserproef van vanochtend dit niet zag.** Daar stond de DOM
na een minuut op 2163 elementen. Dat was de demo-auto: die stuurt niets
over `_sendBTOnce`, dus de `TX`- en `klaar`-regels komen er niet. Met een
echte adapter wel.

**Wat dit niet verklaart.** Opnieuw verbinden leegt het element níét (alleen
de knop "wis" doet dat), en toch zette de knop op 08:54 ATRV terug naar
25 ms. Op 30-09 bleef `ATSH` na de knop wél trager (11 → 21 ms): dat past
er wel op. Er kan dus nog iets anders meegroeien dat bij het verbinden
geleegd wordt. Of dit het hele verloop is, laat de volgende rit zien:
30 minuten verbonden, en blok 5 zegt hoeveel regels er deze sessie
geschreven zijn.

---

## 01-10-2026 — De opruimread vóór elk SPP-commando

**De waarneming.** Twee logboeken van 01-10 (CX-5, OBDLink MX+, stationair,
32 sensoren). Om 13:17 zat er 70 ms tussen twee verzoeken, om 13:23 100 ms;
de adapter antwoordde in 26–28 en 30–38 ms. De automaat noemde 57–59 en
86–92 ms per commando: dat meet heel `sendCmd`, de "klaar"-regel alleen van
write tot antwoord. Het verschil zat dus in de app, niet in de bus. Het
pollbudget stond op 100% en de draadmeting zei 0 draaiend, dus het was
niet de automaat en niet #352.

**Wat daar zat.** `_sppVraagEvent` deed vóór elke write een `spp.read()` om
een half antwoord weg te halen. Dat is een rondgang over de Capacitor-brug
die terugkomt via de JS-draad, en die draad had het druk (app 88% van één
kern, RenderThread 34%). In beide logboeken samen: nul "RX flush"-regels.

**Waarom hij weg kon.** In eventstand haalt de plugin elk compleet antwoord
zelf uit de buffer. Er kan alleen iets blijven liggen na een time-out (de
rest komt later), een mislukte write, of een antwoord waar niemand op
wachtte. Dáárna wordt er nu geruimd (`_sppEv.vuil`); een nieuwe socket
ruimt al in `_sppEventsKlaar`.

**Wat dit níét oplost.** Een laat maar compleet antwoord dat binnenkomt
nádat het volgende commando al wacht, wordt aan dat commando gegeven. Dat
kon met de oude flush ook: die liep vóór de write, het late antwoord erna.

**Nog niet gemeten.** Hoeveel tempo dit oplevert hangt af van hoe druk de
JS-draad is; dat zegt alleen een rit. `pl_spp_flush = 1` zet de oude stand
terug, zodat het verschil in één sessie te zien is.

---

## 30-09-2026 — eigen PIDs zonder bereik: een lege, gearceerde balk

**De waarneming.** Uit het gebruik, CX-5: in Slim stonden de vier
bandtemperaturen en de motorolietemperatuur met een gearceerde, lege balk,
en de vier bandenspanningen onder "beweegt" terwijl ze 2,29–2,49 bar
stonden.

**Waarom.** `eigenControleer()` gaf een sensor zonder ingevuld bereik
`min −1e9, max 1e9` en geen grenzen. `slimTempSchaal()` valt dan terug op
`max`, dus de balk deelt door een miljard, en de arcering van #66 zegt
terecht "geen bekende grens". De bandenspanning ging onder "beweegt"
omdat de sparkline zich op de eigen 24 metingen schaalt: een verschil van
0,01 bar vult de hele hoogte.

**Wat er gedaan is.** `standaardBereik()` in `pidlane-uitgebreid.js`
herkent uit de naam (`bandRol()`, en "olie…temp") drie soorten en geeft ze
een schaal; zie de kop van die functie. De onderkant van de bandtemperatuur
is −40 en niet 0: `pidlane-kwaliteit.js` leest in de scanmodus een waarde
op precies het minimum als dummy, en een winterband van 0 °C is echt.
Een eigen bereik gaat voor, maar de grenzen (wH/dH) gaan altijd mee — het
bereik zegt waar de schaal loopt, niet wanneer het te warm is.

**Wat het níét oplost.** Een eigen sensor die we niet uit de naam
herkennen, houdt het open bereik. Dat is bewust: een verzonnen schaal is
erger dan een gearceerde, en de klant kan zelf een bereik invullen.

---

## 30-09-2026 — Slim visueel opnieuw ingedeeld (#371)

**De vraag.** Uit het gebruik, met een schermafbeelding van een Mazda CX-5:
de accuspanning hoort eruit te zien als de motorbelasting (een lampje), op
een hybride als twee accu's; de drie getallen onderin mogen balkjes worden,
met het gaspedaal erbij; het bandenlampje een autootje met vier groene
wielen; en Bewaken en Opnemen stonden dubbel naast de waakronde en de
bulk-recorder in het vak.

**Wat er gekozen is, en waarom.**

- *Het pedaal verhuist van de onderboog naar een rij.* Twee keer het pedaal
  (onderboog én rij) zou "één ding, één betekenis" breken, en een onderboog
  die per auto tussen olie en pedaal wisselt was al lastig te lezen. De
  onderboog is nu olie of laaddruk; zonder die twee is er géén onderboog,
  en krimpt de viewBox naar de cirkel (`VB_KORT`) in plaats van een lege
  strook te laten staan. De tempoproef (800 ms, één keer doorvallen) gaat
  mee naar de rij: een haperend balkje leest als een haperend pedaal.
  Gevolg voor de rem: het pedaal staat nu altijd op het scherm en wordt dus
  nooit meer geremd, ook niet met olie op de onderboog. Dat is bedoeld.
- *De balkjes zijn paden met `pathLength=100`*, hetzelfde trucje als de
  bogen, en geen `<rect>` met een breedte: zo kan een waarde het balkje
  nooit langer maken dan zijn spoor, en blijft "de wijzerplaat is een vaste
  tekening" waar.
- *De onderste rij zit krap.* Op y 272 ligt het getal met zijn marge net
  binnen de onderboog; `test-visueel.js` leest de rijen uit de tekening en
  rekent dat na, met een tegenproef die de rij twaalf eenheden laat zakken.
  Wie de rijen verschuift, ziet het daar.
- *Het acculampje brandt zonder `PLAandrijving`.* Het motorlampje heeft een
  oordeel over de motor nodig; de accu niet — een spanning is een meting.
  Op een hybride staat de oude hybride-toestand (elektrisch, actief) in de
  kop en de kleur van het dubbele lampje; een eigen lampje ervoor was er
  één te veel in een hoek die maar plaats heeft voor één.
- *Groen op het autootje betekent gemeten én vergeleken.* `wielKleuren()`
  geeft een wiel pas een oordeel als zijn druk vers is en er drie verse
  banden zijn; anders grijs. Een groen wiel dat niets gezien heeft, zou de
  vorm zijn die een lekke band verstopt.
- *Opnemen en Bewaken verdwijnen alleen in Slim visueel*, via
  `body.pl-visueel` in de CSS. De PID-recorder is een andere functie dan de
  bulk-recorder en blijft in de andere weergaven gewoon staan.

---

## 30-09-2026 — de bugmelding stuurde het chassisnummer ruw

**De waarneming.** `submitBugReport()` in `pidlane-auth.js` zette
`vehicleInfo.vin` ongewijzigd in het veld `VIN` van het record naar
`/airtable/log`, en het venster toonde het volledige nummer bij "Automatisch
meegestuurd". De Worker pseudonimiseert op die route niet. Dat botst met de
privacyregel in `CLAUDE.md`, en het was een pad dat de tabel in §7 van
`PIDLANE.md` niet noemde — weer een tabel die compleet leek.

**Waarom het er doorheen glipte.** `test-vin-anoniem.js` toetst
`_plVinVoorLog()` zelf, niet wie hem wel of niet aanroept. De bugmelder
bouwde zijn eigen record naast `logToSheets()` en kwam dus nergens langs een
controle.

**Een aanname in de opdracht die niet klopte.** De opdracht noemde ook
`bugEmailFallback()` als lek. De mailtekst bevatte de VIN niet: alleen merk,
model en jaar. Dat pad is niet veranderd; de test en een mutatie bewaken wel
dat er geen VIN in komt.

**De vorm van de fix.** `_bugDiag()` draagt de VIN niet meer.
`_bugDiagMetVin()` voegt hem toe via `_plVinVoorLog()` — `WMI:pseudoniem`,
hetzelfde staartje als de logkolom, zodat een melding te koppelen blijft aan
de logregels van die auto. Het venster toont die waarde, niet het nummer.

---

## 30-09-2026 — 10 verzoeken/s bij 54 ms: de pollus, niet de adapter (#302)

**De waarneming.** Het adapterpaneel stond op 9,7 verzoeken/s, 54 ms per
verzoek, 53% bus bezet, tempo 100% automaat, staat "snel — ruimte over". De
vraag erbij: bij 54 ms per verzoek kan de bus er 18 per seconde aan, dus waar
blijft de rest?

**Een eerste uitleg die half klopte.** Ik zei eerst dat een interval van
120 ms door de tik van 100 ms 200 ms werd. Dat is maar de helft: de pollus
plant al vanaf de *deadline* (`_pollHerplan`), dus een PID die
één tik te laat komt, haalt dat de volgende keer in. Wat de uitleg miste is
wat er gebeurt als een ronde langer duurt dan een tik. Dan is de bus van de
pollus zelf, vallen de tikken erin weg, en is de PID bij de volgende tik
méér dan één interval te laat — en dan ijkt `_pollHerplan` terecht opnieuw
vanaf nu in plaats van in te halen. Het gat na elke ronde (gemiddeld een
halve tik) zit er dan elke ronde in.

**Nagemeten, niet geschat.** `test-pollritme.js` draait de echte
`startPoll()`, `_pollRonde()`, `pidsDueNow()`, `_pollHerplan()` en
`pidPollInterval()` op een nagemaakte klok met 54 ms per verzoek. Met acht
PIDs (vier uit de snelle klasse) gaf de oude tik 10,1 verzoeken/s, 54%
bezet en de snelle klasse op 4,8–5,0 Hz: precies het paneel. Met de nieuwe
tik (`_pollWacht`: de volgende ronde op de eerste PID die aan de beurt is,
tussen 4 en 100 ms) 17,5 verzoeken/s, 95% bezet, snelle klasse 8,3 Hz. Bij
31 PIDs (de standaardset) was het verschil kleiner — 15 → 18 verzoeken/s —
omdat de bus daar ook met de oude tik al vol zat.

**Wat erbij moest.** Een bus die tussen twee rondes maar een paar ms vrij
is, laat de monitor (om de 20 s één poging) en de waakronde (12 s) vrijwel
nooit meer toe; die sloegen hun beurt over als het slot bezet was.
`withBusOfNiets()` laat wie de *pollus* bezig treft nu in de rij van #98
staan (hoogstens 1,5 s); een zware lezer blijft een reden om over te slaan.

**De snelheidsproef mat het verkeerde.** Zijn doel was "10 verzoeken/s", en
dat getal bleek dus over de planning te gaan, niet over de verbinding. Een
stap die niets aan de verbinding veranderde maar toevallig 10,1/s mat, zou
als oplossing zijn aangewezen. Hij oordeelt nu op de responstijd (ATRV, doel
80 ms; op een goede dag ±30, op de trage ochtend van 30-09 152).

**Wat nog open is.** Of 95% bezet op een echte bus goed gaat: PLLoad schroeft
terug als de responstijd daarbij oploopt, maar dat moet een rit laten zien.
En #302 zelf — de responstijd die in stappen oploopt — gaat over de andere
helft van dezelfde som: 54 ms per verzoek is al beter dan de 270 ms van
toen, maar niet de 30 van de ATRV.

---

## 30-09-2026 — Wegvegen is geen herstart, en een telling per naam

**De waarneming (logboek 12:31).** Stap 6 van de snelheidsproef ("app helemaal
herstarten") meldde direct na de herstart "5 draaiende draad". Na een herstart
van het proces kan dat niet. De app was weggeveegd bij "recente apps", en
misschien stond de patch nog uit na de tegenproef.

**Twee conclusies die niet klopten.**
1. *"sessionStorage leeft zo lang als het proces"* stond in `pidlane-sppproef.js`
   (de markering "aangetast") en in `pidlane-snelproef.js` (stap 6). Met de
   meetdienst (#18) aan houdt Android het proces in leven. Wegvegen sluit alleen
   de activiteit, en de volgende start krijgt een nieuwe WebView in hetzelfde
   proces: `sessionStorage` is leeg, maar de Java-draden, de schakelaar
   `PATCH_AAN` en de spinnende leesdraden zijn er nog. Nu beslist het proces-ID
   (pid + starttijd uit `PLDraden`), en `PLDraden.beeindig()` stopt het proces
   echt, na verbreken en het stoppen van de meetdienst.
2. *De telling van `PLDraden`* telde processortijd per draadnaam op. Met de
   patch heten alle leesdraden `PLSpp-lees`, dus één spinnende draad maakte ze
   allemaal "draaiend". Met de oude code gaf de proef 3 van 3, nu 1 van 3
   (`test-pldraden.js`). Het getal 5 van 12:31 is dus niet te vertrouwen. Het
   echte aantal kan kleiner zijn geweest.

**Advies herzien.** "Herstart de app" in de meldingen van #352 was te los.
Wegvegen helpt niet zolang de meetdienst draait, en *Afsluiten* (`exitApp`)
garandeert het ook niet. De meldingen wijzen nu naar 🧹 proces beëindigen.

## 30-09-2026 — N op de meter terwijl je optrekt

**Waarneming van de rijder:** de versnelling gaat te vaak mis; bij accelereren
staat er N.

**Waarom.** `_tick()` in `pidlane-gear.js` zette N zodra het toerental onder
`neutraalRpm` (1200) lag en er geen versnelling paste, óók zonder stabiele
verhouding. Bij optrekken in de tweede rond 1000 tpm is de verhouding niet
stabiel, en met een traag gepolde snelheid (010D stond op 28-09 op 2,3 s) past
het paar net niet bij een versnelling. Dan N, terwijl er gas gegeven werd.

**Wat er nu staat.** `_neutraal()`: N alleen als de motor langzamer draait dan
de hoogste bekende versnelling bij deze snelheid zou geven — dan kan er geen
versnelling tussen zitten. Kent het model nog niet alle verwachte
versnellingen, dan nooit. Anders: onzeker, dus het embleem. Slim visueel vraagt
`toonbaar()`: geen cijfer bij een onzekere nummering of een afwijking. De
topbalk en CA01 houden `waarde()`, met hun "?".

## 30-09-2026 — Na elke update op de knop van de adapter drukken

**De waarneming van de rijder.** De eerste rit gaat vaak goed. Na een update
opnieuw verbinden, dan nog een fix en weer verbinden: telkens moest de knop op
de OBDLink MX+ ingedrukt worden, en daarna was het vaak traag.

**Waarom dat kan.** Een update of herlaad vervangt alleen de pagina. De
Bluetooth-socket leeft in de SPP-plugin, in het Android-proces, en blijft
open. De nieuwe pagina weet er niets van en roept `spp.connect()` opnieuw aan.
Een MX+ neemt één SPP-verbinding tegelijk aan; zolang de oude er staat,
mislukt de nieuwe, en de knop maakt de adapter weer vrij. Zonder de patch van
#352 verving de plugin de oude verbinding bovendien zonder hem te sluiten, en
liet elke mislukte poging een draaiende draad achter. `connectSerial()` en
`doSPPConnect()` sloten nergens eerst af; alleen `sppReconnectGuard()` en de
knop Verbreken deden dat.

**Wat er nu staat.** `sppOudeSluiten()` vraagt vóór elke `spp.connect()` met
`isConnected` of er nog iets openstaat, sluit het, en zet een 🔌-regel in het
logboek. Alleen een expliciet `connected: true` telt; een plugin die niet
binnen 1,5 s antwoordt houdt het verbinden niet op. Of dit de knop overbodig
maakt, zegt de volgende rit: staat de 🔌-regel na een update in het logboek en
hoefde de knop niet, dan was dit het.
## 30-09-2026 — De VIN lekte via de sleutel van het voertuigprofiel

In het logboek van 08:18 stond "Geen profiel onder pl_vinprof_" met de volledige
VIN erachter. De opslagsleutel is `'pl_vinprof_' + VIN`, en vier
`btDiag`-meldingen in `pidlane-pids.js` zetten die sleutel erin. #102 had de
`log()`-regels gemaskeerd en keek naar waar de VIN als waarde stond. Deze vorm,
de VIN verstopt in een sleutelnaam, viel daarbuiten. De sleutel zelf blijft
ongewijzigd, want daar staan bestaande profielen onder. Alleen wat erover gemeld
wordt, is nu `pl_vinprof_…` plus de laatste zes tekens. De RX van `0902`, waarin
de VIN als hex staat, komt niet in het logboek: de BT-log noemt alleen de lengte.
Getoetst in `test-vin-meldingen.js`.

## 30-09-2026 — De vertraging kwam terug zonder draad: een snelheidsproef

**Gezien in het logboek van 08:59.** Om 08:34 ATRV 30 ms; om 08:53 152 ms, en
de pollus haalde nog maar een paar verzoeken per seconde. De patch van #352
stond aan, er draaide geen enkele leesdraad, en de app gebruikte minder
processor dan om 08:34. Opnieuw verbinden met de knop (08:54) hielp niet. De
draad-hypothese van #352 verklaart dit geval dus niet. Tussen snel en traag
lagen: de automatische herverbinding van 08:41:30, 291 s op de achtergrond, en
het begin van een rit.

**Wat er niet werkte in de aanpak.** De losse knoppen van de SPP-proef meten
goed, maar vragen een volgorde die in de auto niet te doen is: drie keer ging
de patch uit en weer aan zonder volle proef ertussen. Dat is geen fout van
degene die drukte, maar van een knop die er als proef uitziet en een
schakelaar is.

**Daarom de snelheidsproef.** Zes genummerde stappen, van licht naar zwaar;
alleen de volgende knop is te drukken. Elke stap meet het getal waar het om
gaat (verzoeken/s, doel 10) en zegt of déze ingreep het verschil maakte. De
kandidaten zijn de verklaringen die nog openstaan: de socket zelf (verse
verbinding), de leesmanier van 28-09 (events ↔ pollen), de radio die de
telefoon deelt met de Bluetooth van de auto, de adapter zelf, en iets in de
app dat tot een herstart blijft hangen.

## 30-09-2026 — De BT-log verloor na een herlaad precies de regels van #352

**Gezien in het logboek van 08:41** (CX-5, MX+). De BT-regels sprongen van
08:28:21 naar 08:39:54. Daartussen stonden verbinden, VIN, de preset en alle
regels van de SPP-proef — en juist die had #352 nodig. De markering zei
"301 regels weggelaten".

**Twee functies die elk apart goed leken.** `restoreBtLog()` zette na een
herlaad de laatste 300 regels van de vorige sessie terug, achteraan in `_btLog`
(na wat de modules bij het laden al schreven). De cap in `btDiag()` hield de
eerste 300 regels vast als anker, om protocol, VIN en discovery te bewaren.
Na een herlaad waren die eerste 300 dus het pollverkeer van vóór de herlaad.
Een herlaad is precies het geval van #229, en dan wil je die regels het meest.

**De teller loog ook.** Bij elke ronde verdween de vorige markering in het
midden, en de nieuwe telde alleen die ronde: altijd ~301, ook na duizenden.

**De zin in #352** — *"De BT-regels van dat stuk zijn door de geheugen-cap
weg"* — past bij dezelfde oorzaak; ook daar ging een herlaad aan vooraf.

**Wat er nu staat.** Teruggezette regels krijgen `vorige: true` en komen
vooraan. `btLogAfkappen()` kiest het anker uit de eigen regels van deze sessie,
laat de vorige sessie bij de eerste afkapping vallen (hij staat in de spiegel)
en telt cumulatief. `test-btlogcap.js` speelt de herlaad na; drie mutaties in
`plmutate.sh`; een proef in blok 5 kijkt in de echte buffer.

## 30-09-2026 — Van CAMPAGNE-tekst naar een meetopdracht, en twee schermfouten

**Waarom de SPP-proef geen tekst meer is.** De eerste oplevering van #352 zette
de stappen als twee lange regels in `CAMPAGNE`. Op het scherm van de testrun
staat dat onder "Waar deze run over gaat" als een genummerde lap tekst, en de
wens was dezelfde vorm als de andere vragen: een meetopdracht-kaart met "nodig:"
en een oordeel. Een opdracht kon alleen PID's beoordelen, dus zijn er
app-maten bijgekomen (zie `PIDLANE.md`, bij de meetopdrachten). De opdracht zelf
is data en staat in D1, niet in de repo.

**De rapportregel.** Icoon, titel en drie knoppen stonden met `flex:none` op één
regel. Op 360 px breed met tekstgrootte L bleef er voor de titel 0 px over
(gemeten in `bproef-regelruimte.js` met de oude opmaak); het icoon en de knop
"Bekijk" lagen over wat er van de titel over was. De knoppen staan nu op een
eigen regel.

**De knop "Dieper zoeken".** `.gr-k.klein` had `flex:0 0 auto` en geen
maximale breedte: een lange knoptekst nam zijn eigen breedte en liep de kaart
uit. Hetzelfde gold voor elke kleine knop in de garage; de proef in
`bproef-garage.js` meet ze allemaal op tekstgrootte L.

## 30-09-2026 — De SPP-plugin laat bij elke mislukte verbindpoging een draaiende draad achter (#352)

**De waarneming.** Twee logboeken van de rit van 30-09 (01:15 en 01:24). Na
*Hervat na dode socket* om 01:12 was de hele verbinding traag: `ATH0` 166 ms,
één PID 65–130 ms, een groep van drie 80–160 ms. Vóór de herlaad om 00:28 was
een groep 20–45 ms; na afsluiten en opnieuw starten om 01:24 was `ATH0` 6 ms en
`010C1` 16 ms. De auto stond alle drie de keren stationair. Het pollbudget zakte
in zeven minuten van 95% naar ~20%, met 0% fout. De telefoon werd warm en het
batterijverbruik was hoog. Alleen een herstart van het proces hielp, geen herlaad
van de pagina.

**De oorzaak, in de plugin.** `@ascentio-it/capacitor-bluetooth-serial` 8.0.1,
`BluetoothSerialService.java`: `connect()` bouwt een `BluetoothConnection` (de
constructor doet de blokkerende `socket.connect()`), en roept daarna **altijd**
`start()` aan, ook als de poging mislukte. `run()` is
`while (true) { if (status == CONNECTED) { … } }`: bij `NOT_CONNECTED` een lege
lus zonder pauze en zonder uitgang. `disconnect()` doet voor zo'n verbinding
alleen `interrupt()`, en daar kijkt de lus niet naar. Nagebouwd in een JVM met
nagemaakte Android-klassen (`test-spppatch.js`): één mislukte poging, één
draaiende draad; twee pogingen, twee; na `disconnect()` draaien ze door.

**Online niets.** De upstream-repo (laatste commit: podspec-fix na Capacitor 8)
heeft dezelfde lus en geen issue erover. Hij zit ook in alle forks uit dezelfde
stamboom (`@e-is`, `@fmesasc`, `@speedengineering`, `@bintangf`, `@shoerofi`).
De herschreven `@brmaschio` 1.5.0 heeft dezelfde vorm (`while (true) { if
(this.connected) … }`). `@yesprasoon/capacitor-bluetooth-communication` is
anders gebouwd, maar is één release voor Capacitor 6 en richt zich op
client/server. Overstappen lost het dus niet op.

**Wat er gebouwd is.** `plspppatch.js` patcht de kopie in `node_modules` vóór de
APK-build. Een mislukte poging krijgt geen draad, een oude verbinding op
hetzelfde adres wordt eerst gesloten, de lus stopt zodra de status niet meer
`CONNECTED` is, en `-1` van `read()` telt als een gesloten socket. Daarnaast een
teller, `plPatch()`, en een schakelaar die het oude gedrag tot de volgende
herstart terugzet. Die schakelaar is er omdat de nieuwe APK anders geen
tegenproef meer op dezelfde telefoon toelaat. `PLDraden` meet per draad de
processortijd. De adminknoppen (`pidlane-sppproef.js`) doen de proef op de
telefoon.

**Met opzet niet in deze stap: `write()` slikt een `IOException`.** Daardoor ziet
de app een dode socket pas na zes lege antwoorden. Dat doorgeven verandert
wanneer er herverbonden wordt, en dat is gedrag van de herverbinding, geen deel
van deze fout.

**Wat dit NIET verklaart: #302.** Op 26-09 zette een gewone herverbinding
(de knop) de responstijd terug van 270 naar 77 ms. Een draaiende draad overleeft
een herverbinding; alleen een herstart van het proces ruimt hem op. De traagheid
van 26-09 had dus waarschijnlijk een andere oorzaak, of niet alleen deze. De
blok-5-proef van #352 kijkt aan het eind van elke rit of er draden rondlopen;
staat die op 0 terwijl #302 toch optreedt, dan is dat het bewijs.

**Niet getoetst.** Of Android een mislukte `socket.connect()` precies zo
afhandelt als de nagebouwde klasse. De knop "volle proef" meet dat op de
telefoon, en met de schakelaar ook de tegenkant.

**Bijvangst uit dezelfde twee logboeken, niet gerepareerd:**
- De geheugen-cap van de BT-log (`pidlane-btflow.js`) meldt altijd "301 regels
  weggelaten", ongeacht het werkelijke verlies. Elke ronde valt de vorige
  markering uit het midden weg. En het anker van 300 regels vulde zich na een
  herlaad met teruggezette regels van vóór de herlaad, in plaats van met het
  verbinden van de nieuwe sessie.
- `relevantSupportedPIDs()` zet als bijwerking het pollprofiel. Tijdens het
  afronden van een verbinding springt het daardoor van Basis naar Rit-monitor
  en terug, en het eindigt op Rit-monitor, ook als de gebruiker de rit-monitor
  uit had gezet.
- PID-regels in het logboek tonen `… 1790723688445 ms`: `pidlane-logboek.js`
  zet ` ms` achter het tijdstip van de diagbundel alsof het een duur is.
- "Pollbudget vastgehouden op 76%" en "op 95%" volgden op "verlaagd naar 74%":
  het terugklimmen komt niet in de log, omdat stappen onder 0,5 niet gelogd
  worden.
- Na een herverbinding bij een dode socket gaat de waakronde niet vanzelf weer
  aan. En de melding zegt "uit de selectie van vóór de herlaad" terwijl er geen
  herlaad was.
- De preset van 26 PIDs filtert de 7 PIDs die de auto niet heeft wel na een
  dode socket, maar niet na een herlaad met herstelde sessiestaat.

## 29-09-2026 — Herinneringen: de plugin brengt een permissie mee die Play weigert

**De keuze voor lokale meldingen.** Een APK-herinnering moet komen als de app
dicht is. Een pushdienst (FCM) zou een server, een token per toestel en een
Data safety-wijziging vragen voor iets dat de telefoon zelf weet: de datum.
`@capacitor/local-notifications` plant de melding op het toestel in en zet hem
na een herstart terug (`RECEIVE_BOOT_COMPLETED`).

**De val.** Het manifest van de plugin (8.3.1, nagekeken in het pakket zelf)
declareert ook `SCHEDULE_EXACT_ALARM`. Play staat exacte alarmen alleen toe
voor apps waarvan ze de kern zijn (wekker, agenda); een andere app met die
permissie krijgt een verklaringsformulier en loopt het risico op een afwijzing. Hij gaat er in
`build-apk.yml` met `tools:node="remove"` uit, en de bundelcontrole faalt als hij
er na de manifest-merge toch in staat. Zonder exacte alarmen verschuift Android
de melding een paar minuten; voor een APK-datum maakt dat niets uit.

**Niet getoetst.** Een Android-build kan hier niet draaien. Wat wel getoetst is:
de injectie op een Capacitor-sjabloonmanifest (geldige XML, tools-namespace
erbij), `test-privacydekking.js` (de weggehaalde permissie telt niet mee, de
nieuwe wel), en PLHerinner zelf met een nep-plugin in node en in de browser.
De eerste APK-build is de echte proef; faalt de bundelcontrole op
`SCHEDULE_EXACT_ALARM`, dan heeft de merge de `remove` niet toegepast.

## 29-09-2026 — De demo: negen poorten, en de tiende die niemand kende

**De vraag.** "Tijdens de demo niets vastleggen, geen echte rapporten, maar wel
functionaliteit" — en een klant moet via de demo zijn eigen gegevens kunnen
inzien terwijl hij niet verbonden is.

**Wat er al was.** Op 28-09 waren negen opslagplekken gevonden die een demo-auto
bewaarden (dossier, profiel, roetfilterteller, voertuigoverzicht, diagnosecache,
selectie, versnellingsmodel, logregels, vehicleInfo), elk met een eigen
`if(demoMode) return`. `test-demoopslag.js` toetst ze. Die negen kloppen, maar
het is een lijst: de tiende module die iets bewaart weet niet dat ze bestaan.
Nageteld op 29-09 lekten er nog steeds dingen: de AI-analyse draaide in de demo
gewoon (met tegoed, als je ingelogd was), het rapport kwam in het overzicht en
ging als "eerder rapport" mee naar de volgende analyse, een export schreef een
bestand naar Documenten/PidLane, en `koopRdwLookup()` zette een demo-kenteken
als `pl_kenteken` — de sleutel van je eigen auto.

**Wat er nu staat.** Een zandbak op de plekken waar álles langskomt:
`Storage.prototype` (alleen voor `localStorage`, alleen tussen `plDemoAan()` en
`plDemoStop()`, en alleen zolang `demoMode` aan staat), `plFetch()`,
`apiFetch()`, `plBewaarBestand()` en `registerSessionReport()`. De negen poorten
blijven: ze houden de demo ook uit sessionStorage, IndexedDB en de server.

**Twee keuzes die anders hadden gekund.**
- *De laag vangt alleen als demoMode aan staat.* De andere kant van de munt:
  zet iets demoMode uit zonder `plDemoStop()`, dan gaat een demowaarde alsnog
  naar het toestel. Dat is met opzet — liever één demowaarde te veel bewaard dan
  een echte instelling stil in een laag die straks wordt weggegooid.
- *Lezen uit het account mag in de demo.* Het klantplatform krijgt alleen de
  zeven leesacties door (`LEES_ACTIES`); `test-demozandbak.js` legt die lijst
  naast `KP_ACTIES` in worker.js en eist dat geen van de zeven `.run(`,
  `INSERT`/`UPDATE`/`DELETE` of een schrijvende helper bevat.

**Onderweg gevonden.** `_startDemoCore()` gaf elke demo-auto de sensorlijst van
een Mazda CX-5 benzine; een Volvo D2 had lambdasondes. Hij gebruikt nu
`demoPIDsForFuel()`, net als de brandstofwissel in de demobalk al deed. En een
demo zonder login eindigde na Verbreken op het verbindscherm — achter de login,
zonder weg terug.

**Niet gedaan.** De knop op het loginscherm heet nog "Try demo — no adapter
needed": dat is de tekst die de Play-reviewnotitie (PLAY-INZENDING.md)
letterlijk belooft, en `test-demo-toegang.js` houdt die twee gelijk. Hernoemen
kan, maar dan in dezelfde PR als de reviewnotitie.

## 29-09-2026 — Het startscherm: 59 ingangen, en het rapport achter ☰

**De bevinding.** Een evaluatie van de app zei dat de klant te veel wegen naar
dezelfde functies kreeg en dat juist de belangrijke verstopt zaten. Nageteld in
`index.html` van die dag, alleen wat een ingelogde klant kan aantikken om ergens
heen te gaan: **59 ingangen op tien plekken**. Het startscherm had negen
gelijkwaardige keuzes (voertuigkaart, "Help me kiezen", favorieten en zes
deuren), achter de deuren 21 kaarten, in ☰ tien regels, in de topbalk zes. Vijf
wegen leidden naar foutcodes, elk met een andere naam. De wizard en de deuren
waren twee bomen naast elkaar die dezelfde doelen anders indeelden. En het
rapport — waar de klant voor betaalt — stond alleen in ☰, tussen Privacy en
Meld een bug.

**Wat het onderzoek zei.** Nielsen Norman Group (179 deelnemers): zichtbare
navigatie wordt op mobiel anderhalf keer zo vaak gebruikt als een hamburger-
menu; verborgen navigatie maakt taken ongeveer 15% trager. Material Design en
Apple komen los van elkaar op drie tot vijf vaste tabs. Het jamonderzoek
(Iyengar & Lepper: 30% kocht bij 6 soorten, 3% bij 24) is later afgezwakt —
een meta-analyse zet het gemiddelde effect rond nul — maar het effect blijft
sterk precies waar een consument met een brandend lampje zit: opties die op
elkaar lijken, iets op het spel, geen expertise. Daarom een garagemodus en
geen eenheidsworst: een monteur heeft geen last van veel knoppen. FIXD, de
bekendste consumenten-OBD-app, opent op één knop en een stoplicht.

**Wat er gebouwd is.** Zie `pidlane-nav.js` en de CHANGELOG van vandaag. De
wizard bleek al de motor die het voorstel nodig had: hij bouwde uit antwoorden
een plan van modules. De tegels openen hem nu op hun eigen tak.

**Wat bij het ombouwen boven kwam — en gerepareerd is:**

- *Een functieschakelaar in beheer deed na de ombouw niets meer.*
  `FEATURE_TOGGLES` verborg alleen de kaart op het startscherm; het wizardplan
  kende de schakelaars niet. Zolang de kaarten de hoofdingang waren viel dat
  niet op. Nu volgt `bouwPlan()` ze (`MODULE_FEAT`).
- *Beheer toonde een nooit opgeslagen tegelsleutel als uit.* `loadConfig()`
  gaf de drie `door_*`-sleutels `false` als standaard; de app gebruikt `true`.
  Eén keer "Alles opslaan" op een lege Config zette de tegels dan echt uit.
- *De deurlabels in beheer klopten niet.* `door_saving_active` heette
  "Deur 1 — Diagnose & onderhoud" en schakelde Onderweg; `door_prep_active`
  heette "Verbruik & rit" en schakelde Voorbereiden.
- *Het stoplicht telde een code dubbel.* Een code die bevestigd én permanent
  is (P0420 in de demo) kwam twee keer in de kop. Gevonden doordat de test
  tegen de echte demo-uitlezing liep en niet tegen een zelfgebouwd object.
- *Admin en Mijn account stonden in het menu van de demo zonder login.*
  `pasMenuAan()` draait pas bij een login; de items stonden standaard aan.
  Sinds dit ook het menu is dat een Play-reviewer ziet, staan ze standaard uit.

**Wat bewust níét veranderd is.** De configsleutels heten nog `door_*`: het
zijn opgeslagen regels, en een nieuwe naam zou elke bestaande instelling stil
laten vervallen. De kaarten (`wc-…`) en de deurpanelen staan nog in
`index.html`, onder "Alle functies": hun id's dragen de featureflags, de
favorieten en de tests. Er is geen functie verdwenen.

**Herzien, dezelfde avond.** De weergavekeuze in Live (Trends · Getallen ·
Puntjes · Slim · Visueel) was als "vakgereedschap" achter de garagemodus
gezet, met het argument dat een klant in Mijn voorkeuren een weergave kan
kiezen. Dat klopte niet in het gebruik: wie in Slim stond kon nergens meer
heen, en niemand zoekt een weergave in een voorkeurenscherm. Kiezen hoe je
kijkt is geen vakgereedschap. De keuze staat weer voor iedereen, en
`bproef-navigatie.js` toetst het als klant.

**Een open vraag.** Er stond tot juni al een onderbalk (Start · Live data ·
Rapport). Die verdween bij het opnieuw opzetten van de algemene weergave, niet
om een reden die nu nog geldt (navraag 29-09-2026).

---

## 29-09-2026 — Motor uit is geen einde van de rit (#341)

**De bevinding.** De ritwaarnemer van Mijn voertuigen (`pidlane-garage.js`)
sloot een rit op drie manieren af, en alle drie te vroeg:

- `ritTikNu()`: `else if (r) ritAf('verbinding weg')`. De verbinding valt weg
  bij motor uit als de adapter op contactstroom zit, en ook als Android de
  socket op de achtergrond opruimt (#18). Eén tik zonder verbinding, en de rit
  was af.
- `ritStilMs: 3 min`. Wie drie minuten tankt, rijdt daarna een tweede rit.
- `ritHerstel()` bij de start van de app: een bewaarde rit werd altijd
  afgerond, ook als de app maar twee minuten dicht was geweest.

Daarbij lag de eindtijd op de laatste tik, niet op de laatste beweging. Een
rit die na drie minuten stil afging, duurde drie minuten te lang.

**Waarom je het op het moment zelf niet kunt weten.** Motor uit bij de pomp
en motor uit op de oprit zijn voor de app hetzelfde: rpm 0, 0 km/h of geen
verbinding. Pas het wegrijden, of het uitblijven daarvan, zegt welke van de
twee het was. Daarom beslist `ritStand()` niet bij het stilvallen maar bij de
volgende beweging, met een wachttijd van vijftien minuten. De grens is een
keuze (29-09, na overleg), geen meting. Dat hij klopt, moet een rit laten zien.

**Wat hier níét gerepareerd is.**

- `pl_autoconn` heeft twee betekenissen. Het is de voorkeur "Automatisch
  verbinden" (`pidlane-voorkeur.js`) én de vlag "niet bewust verbroken" die
  `handleConnect()` wist. Wie in de app op verbreken tikt, zet daarmee ook zijn
  voorkeur uit, tot de volgende handmatige verbinding hem weer aanzet. "Rit
  beëindigen → App sluiten" zet de vlag terug zoals hij stond. De twee
  betekenissen uit elkaar halen raakt `pidlane-bt.js`, `pidlane-neon.js`,
  `pidlane-theme.js`, `pidlane-voorkeur.js` en de testrun, en hoort in een
  eigen PR.
- `pidVals` houdt de laatste waarde vast als een PID `NO DATA` geeft. De
  ritwaarnemer ziet na motor uit dus de laatste snelheid. In de praktijk is dat
  0, want je stopt vóór je de motor uitzet. Een adapter die midden in het
  rijden stroom verliest laat de laatste snelheid staan, maar dan valt ook de
  verbinding weg, en dat is nu een pauze.

**Onderweg gerepareerd.** `handleConnect()` sloot een Web Serial-poort
(desktop) niet. Alleen `pagehide` deed dat. Na bewust verbreken bleef de
COM-poort open, met een lezer die doorliep, en de volgende verbinding gaf
"The port is already open".

---

## 28-09-2026 — De drift van #302 is de wachttijd van de adapter, niet de verbinding

**De klacht:** "hoe langer de verbinding duurt, hoe langzamer". Dat is #302:
77 → 270 ms per verzoek in een half uur, in stappen, zonder fouten, en
opnieuw verbinden zet het terug.

**Wat de ELM327-datasheet zegt** (hoofdstuk "Setting Timeouts – AT ST and AT
AT"): na elk antwoord wacht de adapter nog even of er meer komt. Met `ATAT1`,
wat wij bij het verbinden zetten, *leert* hij die wachttijd, van de
**traagste** antwoorder die hij zag. Het maximum is `ATST64`, 400 ms. In het
voorbeeld van de datasheet antwoordt de motor na 4 ms en de automaat na 58 ms.
De adapter kiest dan zo'n 90 ms, en dat voor élk verzoek. `ATZ` bij het
opnieuw verbinden wist die geleerde waarde. Dat past op alle drie de kenmerken
van #302.

**Waarom alleen de groepsverzoeken last hadden.** Losse verzoeken gingen al
met het antwoordcijfer (`010C1`, `pidCmd`): de adapter stopt dan na één
antwoord. Groepsverzoeken (`010C0D11`) gingen zonder, en dat is het grootste
deel van het verkeer. python-OBD (`__build_command_string`) en ELMduino
(`specifyNumResponses`) zetten dat cijfer standaard. AndrOBD heeft een eigen
timingregeling die de wachttijd na een time-out verhoogt en in de sessie niet
meer onder die grens laat zakken. Het oplopen is daar dus bekend gedrag.

**De oplossing: `PLAntwoordtal` in `pidlane-plload.js`.** Per verzoek tellen
hoeveel frames er zonder cijfer terugkomen, en na drie keer hetzelfde aantal
het hoogste aantal als cijfer meesturen. Geleerd en niet uit de PID-lengtes
berekend: een tweede ECU die meeantwoordt, maakt het aantal hoger, en een te
laag cijfer kapt af. Of de adapter op CAN frames of berichten telt, zegt de
datasheet niet. Een frameaantal is in beide gevallen nooit te laag.
Nagebouwd in `test-antwoordtal.js` en `bproef-antwoordtal.js`, met een
nep-ELM die zijn wachttijd leert zoals de datasheet het beschrijft.
**Niet in een auto gemeten.** Blok 5 van testrun 8.4 zegt het na de volgende
rit.

**Bijvangst die blijft staan: twee ECU's zonder headers leest de parser
verkeerd.** Met `ATH0` zijn twee antwoorden op hetzelfde groepsverzoek niet
van elkaar te onderscheiden. `splitBatchResponse('410D32\r410C1AF80D32',
['010C','010D','0111'])` geeft `010C` vier bytes (`[26,248,13,50]`), omdat de
tweede regel aan de eerste wordt geplakt. Dat is ouder dan het antwoordcijfer
en verandert er niet door: met cijfer komt precies hetzelfde binnen als
zonder (toets 5 in `test-antwoordtal.js`). Of de CX-5 een tweede ECU heeft
die op mode 01 meepraat, is niet bekend.

**De volgende stap zit in het transport, niet in de adapter.** De SPP-plugin
(`@ascentio-it/capacitor-bluetooth-serial` 8.0.1) heeft een native leesdraad
die alles in een buffer zet. `_sendBTOnce` doet eerst een losse `read()` om
op te ruimen, dan de `write()`, en daarna `delay(50)` + `read()` tot er een `>`
is. Elk commando kost daardoor minstens 50 ms, ook als het antwoord er na
20 ms al is, en gemiddeld komt er zo'n 25 ms wachten op de volgende poll bij.
De plugin kan het ook zonder polling: `startNotifications({ delimiter: '>' })`
plus `addListener('onRead')` levert elk compleet antwoord zodra het binnen
is. **Op dezelfde dag ingebouwd** (`_sppVraagEvent()` in `pidlane-bt.js`),
met een terugval naar pollen na drie time-outs op rij of een weigering van de
plugin. Het is de laag waar "readUntil gaf lege responses" ooit maanden
kostte, en hij is alleen op een toestel te toetsen. `test-sppevents.js`
bootst de native buffer van de plugin na, maar geen echte socket.

**Mogelijk de verklaring van "readUntil gaf lege responses".** In de plugin
haalt `readUntil()` één teken te veel uit de buffer (`delete(0, index + 1)`,
terwijl `index` het scheidingsteken al meetelt). Na een ELM-prompt komt er
niets meer, dus dat teken is er meestal niet. Staat er toch al iets van het
volgende antwoord, dan verdwijnt het eerste teken ervan. Het eventpad leunt
op dezelfde `readUntil()`. Omdat de adapter pas na ons volgende commando weer
iets stuurt, raakt het hier niets. Het blijft een aandachtspunt bij een
adapter die ongevraagd tekst stuurt.

---

## 28-09-2026 — Testrun 8.3: vier keer FOUT, één gerepareerd

Mazda CX-5 2018 benzine, OBDLink MX+, 17 min gereden. 161 ok, 4 fout, 46 let op.

**1. Terug laat het Run-venster staan (gerepareerd).** De blok-5-proef "De
terugknop sluit een venster dat niet in de vaste lijst staat" meldde "de
zoeker koos geen enkele ✕". In Chromium precies nagebouwd: open het
testrunpaneel en dan het waakvenster, en `_plBovensteSluitKnop()` geeft
`null`. Twee oorzaken op elkaar:
- `_plIsSluitKnop()` kende een ✕ of een `aria-label`/`title` "Sluiten", maar
  geen knop waarvan de **tekst** "Sluiten" is. Elf vensters hebben zo'n knop,
  waaronder het Run-venster achter de chip in de topbalk. Dat staat ook niet
  in de vaste lijst, dus terug viel door naar `goHome()`: het scherm eronder
  wisselde en het venster bleef bovenop liggen. Dat is de productbug, en die
  treft klanten.
- De proef opende het waakvenster (z 9800) onder het testrunpaneel (z 9980).
  Daar kon hij nooit slagen, en met de reparatie hierboven had terug juist
  het testrunpaneel gesloten. De proef zet het testrunpaneel en het
  Run-venster nu even opzij en daarna terug.

**2. Het pedaal viel van de meter, maar niet tijdens het rijden (niet
gerepareerd).** "Van de meter gevallen (te traag): 0111", terwijl het
traagste tempo van 0111 *tijdens het rijden* 786 ms was, onder de grens van
800. `beoordeelTempo()` neemt de mediaan over alles sinds het openen van de
weergave, ook stilstand en de 157 s op de achtergrond (tweede PiP-periode:
765 waarden in 154 s, tegen 5387 in 353 s daarvoor). En `_staat.traag` is
een Set die in de sessie nooit leeg wordt: één trage periode en het pedaal
is voor de rest van de rit weg. `sessieTik()` zegt zelf al dat stilstaand
tempo "niets zegt over de weg"; het oordeel over de onderboog volgt die
regel niet.

**3. "De meter knippert" is vooral herbouwen, en de oorzaak staat nergens
(niet gerepareerd).** 0,7 keer dof per minuut, onder de grens. Wat de FOUT
maakt is 15 herbouwen tegen een grens van 6. Maar `bouw()` telt élke
herbouw, ook die uit `renderPidGrid()`, en die draait bij elke wijziging van
de selectie. In deze rit veranderde de selectie door de begeleide run (9
meet-PIDs erbij), het laden van de meetopdracht (twee keer) en de sweep. Of
een klant het ziet knipperen of dat de testrun het veroorzaakte, is uit het
verslag niet te halen: de teller legt geen reden vast.

**4. Rendement tot 96,7% en verbruik tot 99 l/100 km (niet gerepareerd).**
Een berekende PID telt elke bron die niet ouder is dan `VERS_MS` = 3000 ms.
Bronnen van verschillende momenten worden dus gecombineerd alsof ze
tegelijk gemeten zijn. Bij gas loslaten zakt de luchtmassa (0110, snel
gepold) binnen een tel, terwijl 0162 (koppel) nog de waarde van twee
seconden eerder heeft: veel vermogen op weinig brandstof, dus een rendement
boven wat een motor haalt. CA03 heeft hetzelfde van de andere kant: 010D
stond op de meter op 2273 ms. Bij optrekken rond 5 km/u komt er een oude
lage snelheid bij een verse hoge luchtmassa. Daarnaast klemt `bereken()`
CA03 op 99 terwijl `DEFS.CA03.max` 50 is. Die twee zeggen niet hetzelfde.

## 28-09-2026 — Van 3 naar 6 PIDs per verzoek: eerst meten (#333)

**De vraag.** Heeft het nut om van 3 naar 6 PIDs per verzoek te gaan? Het
adapterpaneel telt verzoeken per seconde, niet PIDs. Bij 10,9 verzoeken/s en
77 ms per verzoek is de bus zo'n 84% bezet, net onder de rem van 85%. De
vraag van het schema is groter dan wat er binnenkomt: zeven PIDs elke 120 ms
en zeven elke 300 ms. De vaste kosten per verzoek wegen zwaarder dan een paar
extra CAN-frames, dus groter kán helpen.

**Waarom niet meteen.** Drie dingen stonden ervoor:
1. `batchOk()` gold al zodra er één PID terugkwam. Bij 3 was dat het bekende
   gat van #211 (2-van-3 = succes); bij 6 wordt het 4-van-6, twee sensoren
   die stil hun meting verliezen. Dat is gerepareerd met `plGroepOordeel()`.
   Het signaal is niet "er ontbreekt iets" maar "er ontbreekt een PID die in
   de laatste vijf minuten nog antwoordde". Een PID die de auto niet heeft,
   laat de groep zo met rust. `_pidLastOk` wordt nooit gewist; zonder die
   vijf minuten zou een PID van de vorige auto bij deze meetellen.
2. Boven de 3 is elk antwoord multiframe, en daarop struikelt de kloon van
   16-09. De automaat blijft daarom op 3; 4–6 kan alleen met de hand.
3. Wat een ECU met zes PIDs doet, is een vraag voor een rit. Daarvoor is de
   groepsproef gebouwd.

**Nagemeten voordat er iets veranderde.** De parser was geschreven voor
"max 3 PIDs per batch → enkele tientallen paden". Op een antwoord van zes
PIDs over drie frames, ook op één regel zoals de kloon het geeft, leest hij
alle zes goed. Dat kost 0,1 ms per parse, en 0,3 ms als de databytes expres
de gevraagde PID-nummers zijn. Een tak gaat alleen verder als de volgende
byte een gevraagde PID is; daarom blijft het klein.

**Een fout in mijn eigen test, en waarom die leerzaam is.** De eerste versie
van de venstertoets zette de groep op 2 en terug op 3 zónder een verzoek
ertussen, en verwachtte een nieuw venster. Dat kan in de app niet: het venster
ziet een groepsgrootte pas bij een verzoek. De toets vraagt nu wat er echt kan
gebeuren: drie missers bij groep 4, dan groep 3, dan één misser. Zonder de
reset zou die de vierde zijn.

**Nog open, in #333.** De uitslagen per adapter en per omstandigheid, en de
grens waarop de automaat hoger mag.

---

## 28-09-2026 — Een demo-auto liet overal sporen achter

**De regel.** Een demo (demo-auto of kentekendemo) is verzonnen. Er hoort
niets van bewaard te worden: geen voertuigdossier, geen foutcodes, geen rit,
geen profiel, geen leerdata. Alles wat blijft staan, duikt later op als
afwijking bij een echte auto.

**Waarom het misging.** `loadDemoVehicle()` en `_startDemoCore()` zetten
`connected = true`. Elke module die alleen op "verbonden" toetste, zag dus
een echte auto. De modules die het wél goed deden (garage-ritten, veldlab,
kaart, eigen PIDs, het versnellingsmodel bij leren) hadden elk hun eigen
`&& !demoMode`; de rest had hem niet. Er was geen centrale regel, alleen
losse plekken die er wel of niet aan dachten.

**Wat er gerepareerd is**, telkens in de opslagfunctie zelf en niet bij de
aanroepers:
- *Mijn voertuigen* (`magBewaren()`): demo-foutcodes werden open punten en
  gezondheid bij het **echte actieve voertuig** van de klant. Hetzelfde gold
  voor AI-rapporten, waakbevindingen, waakrapporten en het dossier. Ook de
  eerdere rapporten van de echte auto gingen als context een demo-analyse in.
- `saveSession()`: de knop Verbreken bewaarde de demosessie in het
  voertuigdossier; alleen de andere aanroeper toetste op demo.
- `waarneming` (profiel per auto): een kentekendemo draagt echte RDW-gegevens,
  en het profiel valt zonder VIN terug op merk|model|jaar. Daarmee schreef hij
  in het profiel van een echte auto van hetzelfde type.
- `dpfSchrijf()`: de roetfilterteller van de demo-diesels werd bewaard.
- `saveUserVehicleData()` / `loadUserVehicleData()`: de sleutel valt zonder VIN
  terug op `pl_kenteken`. Een kentekendemo schreef dat kenteken daar zelf weg,
  en las dus het dossier van je eigen auto in, of overschreef het.
- `pl_kenteken` zelf: `_startDemoCore()` en `rdwLookup()` schreven het
  demokenteken weg.
- `diagCacheSet()` / `diagHistoryAdd()`: het antwoord op demowaarden bleef
  veertien dagen gecachet op merk/model/jaar.
- `plSelectieMeld()`: de demoselectie werd de hervatselectie na een crash.
- `PLGear._opslaan()`: een ingetikte versnelling in demo ging naar het model
  van het echte voertuig.
- `logToSheets()`: demoregels kwamen als `RecordType: 'app'` binnen, met merk,
  jaar en VIN-pseudoniem, en zonder de kolom `Demo`, die al bestond.
- `plDemoStop()`: na de demo bleef de demo-auto in `vehicleInfo`. Een echte
  auto die geen VIN geeft, liep dan door als de demo-auto.
- De bulk-recorder neemt geen demo meer op.

**Wat níét gerepareerd is, en waarom.**
- De koopcheck schrijft het kenteken van de auto die je overweegt ook in
  `pl_kenteken`, en dat is de sleutel van je *eigen* auto. Dat staat los van
  demo en hoort in een eigen issue.
- De demo-VIN's in `DEMO_VEHICLES`/`DEMO_CARS` zien eruit als echte VIN's.
  Met de toetsen hierboven wordt er niets meer onder bewaard. Een VIN die
  aantoonbaar niet kan bestaan, zou nog een laag extra zijn, maar
  WMI-herkenning leunt erop.
- Het niet wegschrijven van `pl_kenteken` in `rdwLookup()`/`_startDemoCore()` en
  de weigering van de bulk-recorder hebben geen eigen test. Er is geen losse
  functie om aan te roepen zonder de hele verbinding of DOM na te bouwen.

`test-demoopslag.js` en deel 9b van `test-garage.js` draaien elk geval twee
keer: in demo (niets bewaard) en zonder demo (wel). Elf mutaties in
`plmutate.sh` houden de toetsen scherp.

---

## 28-09-2026 — Eigen sensoren weg na een herstart: te vroeg, en nooit opnieuw

**Wat er gemeten werd.** Het logboek van 28-09 (sessies 10:58 en 12:09): na
elke verbinding precies de standaardset van 26 PIDs, terwijl bij de CX-5 in D1
13 vaste sensoren stonden (9 eigen, 4 berekende) en de VIN gelezen werd.

**Waarom.** Drie dingen samen:
1. `restoreAppState()` zet bij het opstarten de VIN van de vorige sessie terug
   (tot 6 uur). `herkenAuto()` in `pidlane-garage.js` herkende de auto daarop
   zodra `connected` true werd — dat is vóór de PID-lijst. Er paste niets, en
   omdat de VIN als "gezien" gold, werd het nooit opnieuw geprobeerd.
2. De vinkjes in Sensoren schrijven in dezelfde `pid_selectie` als
   "Vastleggen" in Mijn voorkeuren, en die VERVING de hele selectie. Met alleen
   eigen en berekende PIDs erin was er dan geen toerental meer — een ontwerpfout
   van 27-09.
3. `plSelectieHerstel()` (hervatten na een crash) nam alleen wat de auto meldt;
   eigen en berekende PIDs meldt een auto nooit.

**Hoe het nu is.** "Verbinding compleet" zet `window._plVerbindingKlaar`; pas
daarna past Mijn voertuigen de selectie toe, en paste er niets, dan nog vier
keer. Eigen en berekende PIDs komen erbij (`{erbij:true}`); gewone PIDs in de
vaste selectie vervangen de rest zoals voorheen. Hervatten neemt ook wat in de
keuzelijst staat. `bproef-garage.js` 4h bootst de volgorde na.

**De les.** "Herkend" en "klaar" zijn twee momenten. Een eenmalige actie aan
het eerste hangen, met een grendel ertegen, faalt stil zodra het tweede later
komt — en een herstart met een onthouden VIN maakt dat verschil groot.

## 27-09-2026 — De versnellingstegel liet achteruit zien als "-1"

**Wat er stond.** De trekstrook schreef de versnelling als
`g===0 ? 'N' : String(g)`. `PLGear.waarde()` geeft voor achteruit −1 (sinds de
knop Fout → R), dus een caravan achteruit inparkeren liet "-1" zien. Geen test
zag het: `test-visueel.js` toetste de tegel alleen op aanwezigheid.

**Hoe het nu is.** De tegel is weg (de versnelling staat in het midden van de
meter) en `gearTekst()` maakt er N, R of het getal van. De mutatie "achteruit
staat als -1 in het midden" houdt dat scherp.

**Waarom het hier staat.** Een nieuwe waarde (−1) in een bestaande functie
raakt elke lezer, ook die in een andere module. Bij een uitbreiding van het
bereik: zoek alle aanroepers, niet alleen de plek waar je het bedacht.

## 27-09-2026 — Het auto-icoon, en waarom het weer weg is

**Wat er was.** Een zijaanzicht in acht carrosserievormen, in de RDW-kleur, met
het bouwjaar. Getoetst op vorm, kleur en binnen de tekening blijven.

**Wat er misging.** Op de telefoon stond een Mazda CX-5 (RDW: stationwagen, wit)
als een wit busje met ramen. De tests toetsten of de tekening klopte met de
invoer, niet of hij leek op de auto. Dat laatste is met een generieke vorm per
carrosseriesoort niet te halen: de RDW-inrichting van een SUV is vaak
"stationwagen", en acht silhouetten dekken geen enkel echt model.

**Besluit.** Weg in plaats van beter tekenen. Een merk- en modeltrouwe afbeelding
vraagt een beeldbank per model, en die is er niet. De kolommen `carrosserie` en
`kleur` blijven in D1 staan (weghalen vraagt een tabelherbouw) maar worden bij
elke start leeggemaakt en niet meer beschreven.

---

## 27-09-2026 — De terugknop en een weggescrold ✕

**Waarneming.** In de nieuwe vensters (Mijn voertuigen, versnellingsindicator,
Mijn voorkeuren) deed de Android-terugknop soms niets.

**Oorzaak.** Sinds 26-09 drukt `appBack()` het ✕ in van het venster dat
bovenop ligt, en "bovenop" is een waarneming: `elementFromPoint()` op het
midden van het ✕ moet het ✕ zelf raken. Die vensters scrollen. Wie een lang
rapport of een ritlijst omlaag schuift, schuift het ✕ uit beeld (of onder de
rand van een eigen scrollvak), en dan raakt `elementFromPoint()` iets anders.
Het venster werd overgeslagen, en omdat het niet in de vaste terugvallijst
stond, deed de knop niets. `bproef-terugknop.js` opende de vensters alleen
bovenaan, dus dat zag hij niet.

**Oplossing.** Ligt het ✕ buiten beeld of weggescrold, dan telt of het
venster zelf bovenop ligt, gemeten op het midden van zijn zichtbare deel. Een
venster onder een ander venster raakt daar nog steeds niet. Deel 2c van de
proef scrolt eerst; met de fix eruit wordt hij rood.

**Niet gedaan.** De vaste lijst in `appBack()` aanvullen met de nieuwe id's.
Dat is precies de lijst die de ✕-zoeker overbodig moest maken.

---

## 27-09-2026 — Twee opslagroutes, één knopsoort

**Waarneming.** Op de 3.1.0-build opende een opslagknop het deelvenster in
plaats van op te slaan "zoals de rest".

**Oorzaak.** Er waren twee routes. `_bewaar()` in `pidlane-export.js` (de
PDF's) schreef altijd rechtstreeks naar `Documenten/PidLane/`. `download()`
in `pidlane-motortype.js` (alle txt-knoppen) deed dat sinds #132 alleen
tijdens een verbinding: zonder verbinding werd het deelvenster als "gratis"
beschouwd, want er was geen socket om te verliezen. Voor de socket klopte
dat. Voor de gebruiker deed dezelfde soort knop twee verschillende dingen.
Het nieuwe foutcodevenster van testrun 8.2 wordt meestal zonder verbinding
gebruikt, en daardoor viel het nu op.

**Wat er veranderde.** `download()` schrijft altijd eerst rechtstreeks weg.
De verbinding bepaalt alleen nog of de logregel de #132-reden noemt. De
mutatie in `plmutate.sh` bouwt het oude gedrag na
(`_plVerbindingStaat()?…:null`).

**Niet getoetst.** Het schrijven zelf op Android ≤ 10: daar vraagt
`DOCUMENTS` om een opslagrecht dat de bundel niet heeft. Het deelvenster is
dan de terugval, en de logregel "Rechtstreeks opslaan mislukt" laat zien
dat dat gebeurde.

---

## 27-09-2026 — Mijn voertuigen: waarom D1, waarom een eigen akkoord

**De keuzes, gemaakt met de eigenaar:**

- D1 als bron en een kopie op de telefoon.
- Het kenteken versleuteld op de server.
- Ritten als samenvatting op de server, de ruwe meting lokaal.
- De accounts blijven in Airtable.
- Alleen voor klanten, archiveren in plaats van weggooien, en bewaren
  zolang het account bestaat.
- De bevriezing tot v1.0 is voor dit onderwerp opzijgezet.

**Waarom niet Airtable.** Die base liep op 22-09 vol (1.159 van de 1.000
rijen). Een rit of rapport per klant per dag haalt dat in een week.

**Waarom een eigen akkoord en geen nieuwe versie van het
registratie-akkoord.** Het registratie-akkoord gaat over uitlezen en delen
onder een pseudoniem. Bewaren per voertuig is een nieuwe verwerking, en wie
die niet wil hoeft hem niet. Een nieuwe versie van dat akkoord zou elke
bestaande klant opnieuw laten tekenen voor iets waar hij misschien nooit om
vroeg.

**Wat bij het bouwen boven kwam:**

- `status_opslaan` zonder gezondheid maakte de laatst bekende gezondheid
  leeg. `test-klantplatform.js` ving dat bij de eerste run.
- privacy.html belooft dat een verwijderd account meteen onbruikbaar is.
  Mijn voertuigen keek alleen naar het token, dus met een lopende sessie kon
  je er nog in. Daarom komt er nu bij het verwijderen meteen een blokkade in
  D1.
- De tegenproef "rapport zonder akkoord" glipte eerst door. De toets had geen
  actief voertuig, dus "niets verstuurd" bewees daar niets.

**Nog open, bewust:**

- Een account dat in Airtable geblokkeerd wordt, gaat pas dicht bij de
  volgende `stand` (het openen van Mijn voertuigen), niet bij elke
  schrijfactie. Elke actie langs Airtable sturen zou de platformroute aan
  dezelfde limiet hangen waar we net vanaf gingen.
- De beheerder kan via de SQL-console in `/admin/d1` de `kp_*`-tabellen
  lezen. Kentekens zijn daar versleuteld, de rest niet.

## 26-09-2026 — Het DTC-tabblad was het dunste scherm van de app (#304)

**Gevonden bij een doorlichting op basisfuncties, niet bij een rit.** Het
scherm dat een monteur als eerste opent, had de minste zorg gekregen:

- `realScanDTC()` vraagt alleen mode 03. Pending en permanent codes bestaan
  wél in de app, maar alleen in `PLMon`, dat op de achtergrond draait.
- De parser zoekt per regel naar `43`. Een multiframe-antwoord (drie of meer
  codes op CAN) staat over meerdere regels, en daarvan wordt alleen de
  eerste gelezen.
- `clearDTC()` stuurt `04` en gooit het antwoord weg. Daarna gaat de lijst
  hoe dan ook leeg. Een ECU die weigert (`7F 04 22`, motor draait) ziet er
  dus hetzelfde uit als een geslaagde wis.
- Het freeze frame komt alleen mee voor codes die tíjdens de sessie
  ontstaan. Van 0101 wordt alleen het MIL-bit gelezen.

**Niet gerepareerd in `pidlane-graph.js`, met opzet.** Op verzoek is de
goede vorm eerst als eigen venster gebouwd (`pidlane-foutcodes.js`), naast
het oude. Pas als dat in de auto werkt, stappen de oude plekken over. Anders
vervang je een scherm dat werkt door een scherm dat nog niet op een echte ECU
is geweest.

**Een tegenproef die doorglipte.** Een niet-klaar-bit in byte D telt alleen
als dezelfde monitor in byte C ondersteund is. De eerste toets had één ECU,
en daar maskeerde de telling de fout al. Pas met twee ECU's is het verschil
te zien: een transmissie-ECU zonder katalysator die toch bit 0 zet. Die
toets staat er nu bij.

## 26-09-2026 — De adapter werd trager in een sessie, niet de app (#302)

**De vraag:** "normaal 8 per seconde, nu 3,9". Mijn eerste verklaring
(tijdens het onderzoek) was de PID-set. Sinds 25-09 23:04 vraagt de app 26
PIDs in plaats van 17, en ik vermoedde dat antwoorden met 2–4 databytes niet
meer in één CAN-frame passen. **Die verklaring was fout.** Na opnieuw
verbinden haalde dezelfde set van 26 PIDs 10,9/s bij 77 ms. Het getal dat
telt is de responstijd per verzoek, en die liep in de sessie op in stappen
(±150 → 220 → 270 ms). Fout, onvolledig en herhaald stonden op nul en de
automaat op 93%: de app remde niet af.

**Nog niet bekend:** wat er in de adapter of de verbinding oploopt. Het
paneel bewaart maar 12 minuten, en het BT-log staat alleen op het toestel.
Zie #302 voor wat een volgende rit moet vastleggen.

**Wat er wel verandert:** "Opnieuw verbinden" als knop, via de hervatstand.
Een gewone herverbinding met Verbinden zette de standaardset terug en gooide
een eigen keuze van 18 PIDs weg; dat staat als tweede bevinding in #302.

## 26-09-2026 — Tien punten uit de proefrit (#300): waarom ze stukgingen

**"Sluit de app" verbrak de verbinding niet echt.** `plSluitApp()` riep
`handleConnect()` aan, en die wachtte SPP netjes af, maar BLE niet
(`_bleConn.ble.disconnect()` zonder `await`). Daarna kwam meteen
`exitApp()`. Belangrijker: de meetdienst (#18) is een voorgronddienst. Die
houdt het proces in leven nadat de activity weg is, en daarmee ook de
BT-socket. `exitApp()` sluit alleen de activity. De dienst wordt nu eerst
gestopt.

**De terugknop kende maar zestien vensters.** `appBack()` had een vaste
lijst met id's. Elk venster dat later bijkwam (waakronde, bulk-analyse,
bulk-recorder, wizard, tegoedvensters, samen ruim dertig ✕-knoppen) deed
niets op terug. Het probleem was de vorm, niet één vergeten id: een lijst
die je moet bijhouden, wordt niet bijgehouden. Nu kijkt hij welk ✕ er
bovenop ligt (`elementFromPoint`) en drukt dat in.

**De grafiek werd bij een groep niet bijgewerkt.** Hertekenen hing in
`updPID()` aan `graphPID===pid`, maar een groepskeuze zette `graphPID` op
null. De groep tekende dus één keer en bleef dan stilstaan, tot je van
tabblad wisselde. Daarbovenop normaliseerde elke lijn op zijn eigen min–max:
twee lijnen op dezelfde hoogte konden 12 V en 90 °C zijn. Herbouwd in plaats
van gerepareerd, omdat de vorm zelf onleesbaar was.

**De systeemtest faalde op de volgorde van de lijst.** Tests liepen één voor
één, met 12–15 s wachten op een voorwaarde en daarna "n.v.t.", of 30 s en
daarna "twijfel" voor een test zonder voorwaarde. Veel stationair-tests
(`idle_stab`, `map_idle`) hadden géén voorwaarde en werden tijdens het rijden
dus gewoon afgekeurd. De uitkomst zei meer over waar je was toen de lijst
bij die test kwam dan over de auto.

**Bevindingen van één seconde.** De balk hertekende bij elke meetronde met de
set van dat moment. Een waarde die even over een grens ging, stond dus
precies één ronde in beeld. De naklank zit alleen in de weergave
(`_bevToon`); `correlationLines()` rekent zelf en geeft de AI de stand van
nu.

## 26-09-2026 — Vier iconen waar index.html naar wees, bestonden nooit

`favicon-32.png`, `favicon.ico`, `apple-touch-icon.png` en
`manifest.webmanifest` stonden in de `<head>` maar nooit in `public/`
(`git log --all` kent ze niet). Een ontbrekend asset valt door naar de
Worker, dus elke paginalading kostte vier Worker-aanroepen die `not_found`
teruggaven. Niets brak zichtbaar, en daarom bleef het staan. Alles is gemaakt
uit `icon-512.png`, en `test-verwijzingen.js` legt nu de regel vast in plaats
van dit ene geval: elke lokale verwijzing in een pagina moet een bestand of
een Worker-route zijn.

## 26-09-2026 — De tests stonden openbaar op app.pidlane.nl

**Wat er aan de hand was.** `[assets] directory = "./public/"` levert álles in
die map uit, en daar staan ook de 140 `test-*.js` en 20 `bproef-*.js`: ze
lezen de modules naast zich in, dus ze horen daar. Gevolg: 2,3 MB aan tests,
met ankers, randgevallen en de redenering achter de meetketen erin, stond op
`app.pidlane.nl/test-….js`. Niemand zag het, omdat de app er nooit naar
verwijst. Het kwam boven bij de doorlichting voor de release.

**Waarom `.assetsignore` en geen verhuizing.** De tests naar een eigen map
verplaatsen raakt `plcheck.sh`, `plmutate.sh`, `plbrowser.js`, de CI-jobs
en elk pad in 160 bestanden, en dat vlak voor een release. Een
`.assetsignore` in `public/` (gitignore-syntax, zelf ook niet geüpload) doet
hetzelfde voor de site, zonder dat er iets anders verschuift.
`test-assetsignore.js` gebruikt git zelf als patroonmotor en toetst de
lijst in beide richtingen: niet te smal, niet te breed.

## 26-09-2026 — De PID-tabel stond vanaf 0169 op de verkeerde nummers

**Hoe het boven kwam.** In de bulk-analyse van de CX-5 (benzine) stonden
"NOx doseerpomp 52,9 %", "AdBlue injectiedruk 8,2 kPa" en "Turbo temp
uitlaat A −38 °C". De eerste twee verdwenen met de PID-gate in de recorder,
maar de vraag bleef: waarom antwoordt een benzineauto op die PIDs? Antwoord:
dat doet hij niet. Hij antwoordt op 018E (motorwrijvingskoppel), 01A4
(versnelling) en 019E (uitlaatgasdebiet). De namen in `ALL_PID_DEFS` waren
verzonnen of een stuk verschoven, en de formules lazen byte 0 — de
steunbitmap — als hoge databyte.

**Dezelfde fout als in juli.** Op 26-07 is 0165–0168 om precies die reden
rechtgezet; `PID_BYTE_LEN` volgde de norm al. Het blok erna is toen niet
nagelopen. Wat deze keer de herhaling moet tegenhouden staat in
`test-piddefs.js`: SAE-ankers (naam + voorbeeldantwoord per PID) en een
controle die voor elke blok-PID eist dat een lege steunbitmap `null` geeft.

**De bron.** Geen enkele referentie in de repo; Wikipedia was niet bereikbaar.
Gebruikt: python-OBD (tot 5F), ELMduino (tot 65), react-native-obd2-reader
(namen en bereiken boven 60) en AndrOBD `pids.csv` + `conversions.csv` (per
veld de byte-offset en de omrekening). Waar die vier niet eensluidend waren —
turbotoerental 74 (factor honderd verschil), hybride-accu 9A, versnelling A4
— staat er nu géén definitie. De hybride-accu was de aanleiding om te
zoeken (vermogen voor het lampje in Slim visueel); dat blijft dus open.

**Wat meeverhuisde.** `DIESEL_SCR_PIDS` was "afgeleid uit de definities" en
filterde zo EGR en inlaatdruk weg op benzine, terwijl het echte roetfilter
(7A/7B) en AdBlue (85) erdoor kwamen. `BOOST_PIDS` bevatte 87 (MAP, elke
motor). De DPF-controle rekende een "roetlast 0–45 %" uit de EGR-temperatuur.
De uitlaattegendruk in `pidlane-onderdeel.js` las EGR-positie en
EGR-temperatuur. Die drempels (DPF 0–30 kPa, tegendruk 120 kPa) zijn
overgenomen, niet getoetst: dat is een vraag voor een rit met een diesel.

## 26-09-2026 — Rit-monitor: UITVAL-storm na bewust wegschakelen

**Wat er te zien was.** Logboek 26-09, 01:17:55: lege multi-PID-antwoorden,
de groep verkleind tot 1, een ELM-herinitialisatie (`ATWS`) — en om
01:17:58 vijftien keer `UITVAL:…levert geen data meer terwijl de rest
doorloopt`, vanaf 01:18:14 gevolgd door evenveel `hersteld na ~26–43s`. Er
startte ook een verificatie op `UITVAL:0104`.

**Waarom de bestaande rem het niet ving.** De watchers onderdrukten alleen
bij een dichte bus-poort (`PLBusGate`, gaat over de ECU) of als ≥ 70% van
de actieve PIDs stil was. De trage groep (koelwater, brandstof, druk)
stond nog binnen zijn drempel van 30 s, dus de fractie bleef eronder. Een
eerste versie van `test-watcherpauze.js` met alleen snelle PIDs was daardoor
groen mét en zónder de fix — dat mengsel staat er nu in.

**Wat er nu staat.** `_pauzeReden()`: `PLAchtergrond.weg()`,
`PLElm.poortDicht()`, of een gat van meer dan drie tikken in de eigen tik
(bevroren WebView: bij terugkomst staat `weg()` al op false). Tijdens een
pauze doen de watchers niets; daarna telt stilte per PID vanaf het einde
van de pauze plus `herstelMs` (20 s). De bulk-recorder pauzeert bewust níét
mee: met de meetdienst loopt de meting op de achtergrond door, en wat hij
dan opneemt is echt.

## 26-09-2026 — Bulk-recorder: NOx en AdBlue met 100% dekking op een auto zonder SCR

**Wat er te zien was.** In de bulk-analyse stonden "NOx doseerpomp 52,9 %"
en "AdBlue injectiedruk 8,2 kPa", elk met 600 metingen en 100% dekking —
en elk als vlakke lijn, min gelijk aan max. Daaronder ook `0160`, `0180` en
`01A0`: de ondersteuningsbitmaps, als "sensor" met een getal.

**Waarom.** `pakPidVals()` kopieerde elke seconde álles uit `pidVals`, en
`pidVals` houdt de laatste waarde van elke PID vast — ook van een PID die
één keer antwoordde (een sweep, een herkansing) en daarna nooit meer. Eén
onzin-antwoord werd zo tien minuten lang zeshonderd "metingen". De
PID-gate (`pidGate`, trede `kiesbaar`) keurde precies deze PIDs al af voor
de live view en de keuzelijst; de recorder was de enige lezer die het hem
niet vroeg.

**Wat er nu staat.** Twee poorten in de recorder: de gate, en versheid
(`_pidLastUpd` jonger dan 30 s — alle echte metingen lopen via `updPID()`,
dus dat stempel is betrouwbaar). Opnames van daarvóór zijn niet te
repareren; het analysevenster laat wat `vehiclePlausiblePid()` afkeurt
weg en zegt hoeveel. Een bevroren waarde van een PID die wél plausibel is
blijft in een oude opname staan: van buiten is niet meer te zien welke
regels verse metingen waren.

## 25-09-2026 — Slim visueel: welke PID mag bewegen, en een meter die niet ontspoort

**Waarom niet alle snelle PIDs op de meter.** `PID_POLL_CLASS` zet zeven PIDs
op 120 ms, maar de bus haalt dat nooit. De ritten van augustus en september
gaven 180–224 ms per verzoek (`venGemMs`), met hoogstens drie PIDs per
verzoek: grofweg vijftien antwoorden per seconde voor álle actieve PIDs
samen. In `pidlane-pidgate.js` staat de meting die dat hard maakt: op de CX-5
kwamen 010B, 0111 en 0104 binnen op 1071, 428 en 3570 ms, niet op hun klasse.
Wie op de meter vloeiende beweging wil, moet dus minder PIDs laten bewegen, en
niet alleen minder tonen. Daarom remt Slim visueel de snelle PIDs die er niet
op staan (motorbelasting, de gasklepsensoren, pedaal D/E, ontsteking,
raildruk) naar 2 s zolang de weergave open staat.

**Waarom gemeten en niet uit de tabel.** De klasse is een wens, het tempo op
deze auto de uitkomst. Het pedaal en de vierde meter krijgen hun plek pas
definitief na acht metingen van ná het openen; komt de mediaan boven 800 ms,
dan gaan ze naar de rand. Eén kant op, anders springt een PID op de grens
heen en weer.

**Waarom geen raildruk als vierde meter zonder turbo.** 010A staat bij
gewone inspuiting op een vaste regeldruk; 0122/0123/0159 bewegen alleen bij
directe inspuiting en diesel, en zijn dan een getal voor de monteur. Het
verbruik van dit moment uit de luchtmassa (0110, 300 ms) beweegt mee met het
gaspedaal en zegt de bestuurder iets. Alleen bij benzine: bij een diesel is
de lucht-brandstofverhouding niet vast, en dan is het getal fout.

**De meter als vaste tekening.** Een eerdere poging tekende de meter opnieuw
uit de meetwaarden, met streepjes buiten de ring en scheve cijfers als gevolg.
Nu is de wijzerplaat één tekening uit de constanten in `G`, en sturen de
getallen alleen een hoek, een vulling en een tekst aan, alle drie begrensd.
`test-visueel.js` rekent de tekstvakken na op `G`. Daarbij bleek een schatting
van één corps hoog te krap: `bproef-visueel.js` mat met `getBBox()` dat
"L/100km" het getal erboven raakte, terwijl de node-test groen stond. De
schatting is nu 1,2 corps, de regelhoogte die de browser ook meet, en de
maten zijn daarop aangepast.

**De eerste rit gaf meteen antwoord.** Op de auto van de eigenaar gingen de
gasklep (0111) en de laaddruk (010B) allebei naar de rand: trager dan
800 ms, óók met de rem op de rest. Twee van de vier bewegende plekken stonden
daardoor leeg. De meter is daarop omgebouwd: de zijbogen zijn weg, onderin
staan koelwater, accu en brandstof als icoon met getal, en de onderboog
(vijf tot zeven uur) toont olie, die van nature traag is en niet schokt.
Pedaal en laaddruk zijn alleen nog de terugval als er geen olie is.
Het midden onderin (accu en olie als twee rijen) was daarna nog te druk. Nu
staan koelwater, accu en brandstof op één rij en staat het olie-getal onder
de cirkel. Daarvoor moest de snelheid van 42 naar 38 px.

**Het meldingenvak leest, het bewaart niet.** Rit-monitor, caravanrit en
bulk-recorder meldden zich elk op hun eigen manier (paneel, dashboard,
toasts), en een toast verdwijnt terwijl je rijdt. Het vak onder de meter leest
`PLRun.staat()`, dezelfde lezers als de chip in de topbalk. Er komt geen
tweede meldingenlijst bij. Eén hoofdfunctie tegelijk, want die vier draaien
niet zinnig naast elkaar; de waakronde en de bevindingen wel. De bevindingen
verhuizen naar het vak zolang de weergave open is, zodat ze niet dubbel staan.
Onderweg bleek dat de rit-monitor het opvraagtempo níét verandert (dat was
een aanname); de caravanrit wel, licht: toeren op 200 ms.

---

### De blijvende lijst

**Opgelost op 27-08:** wie vóór de tekstcorrectie akkoord gaf, gaf dat op een
onjuiste voorstelling van zaken (meetdata heette anoniem, is pseudoniem) — dat
akkoord is aanvechtbaar en mocht niet blijven gelden. `klantPubliek()` in
`worker.js` rekent nu `akkoordActueel` uit door `AkkoordOp` te vergelijken met
het moment van de correctie (`AKKOORD_TEKST_SINDS`); `_neemSessie()` in
`pidlane-klant.js` toont `openOnboarding()` opnieuw zolang dat niet actueel is,
zónder het proeftegoed er nog eens aan te koppelen — `StartTegoedGegeven` blijft
de enige gate daarvoor. Geen nieuw Airtable-veld nodig: `AkkoordOp` bestond al
en wordt al bij elk akkoord bijgewerkt. Getest in
`test-akkoord-heraccorderen.js`.

De bugmelder (`_bugDiag()` in `pidlane-auth.js`) stuurt bij het handmatig
melden van een bug de ruwe VIN mee, en dat is bewust: anders dan de logroute is
dit door de gebruiker zelf aangezwengeld, het staat sinds 27-08 bij het knopje
vermeld, en bij een bug over één specifiek voertuig is de VIN juist bruikbaar.
Geen open punt.

**Nieuw op 20-08 en nog open** — beide staan nu als issue: `0143` staat er 256×
naast (#14) en mode 22 leeft op deze CX-5 terwijl de identifier onbekend blijft
(#20).

**Opgelost op 20-08:** de merk-preset zette PIDs terug die de ECU ontkent
(§15 ronde 6); het brandstoftype kwam ná de scan die het moest sturen (§15b);
de wizard toonde voortgang voor voltooid werk (§15b).

1. **Restjes** — vijf losse eindjes uit de bedradingssweep, verzameld in #24.

2. **Geen herijking van de bronlijst.** `discoveredPIDDefs` wordt gebouwd
   tijdens de gezondheidsscan, wanneer het brandstoftype meestal nog onbekend
   is. Komt RDW later met "benzine", dan haalt `purgeImplausiblePids()` de
   AdBlue-tegel wel uit `activePIDs`, maar de bronlijst wordt niet herbouwd —
   dus de sensor staat nog gewoon in de keuzelijst. De gate is geen zuivere
   functie van de PID maar van (PID, huidige kennis); de bronlijst heeft dus
   invalidatie nodig. Ronde 5 in §15.
   **15-08-2026:** ronde 5 was al gebouwd om dit op te lossen, maar was nooit
   bedraad — zie §18. Nu wel. Dit punt geldt daarmee als opgelost, maar is nog
   niet in de praktijk bevestigd: eerste rit erna nakijken.

### Opgelost op 15-08-2026 — de ELM-poort en drie halve sloten

Aanleiding: het veldlog van 15-08 liet zien dat na een socket-dip de
ELM-herinitialisatie dwars door de pollus liep — `ATWS`/`ATE0`/`ATSP0`
afgewisseld met PID-requests, echo nog aan, protocoldetectie weggegooid, per
dip ~10 s onbruikbare data. Op een lange rit tientallen keren.

De `withBus('elm-init')`-wrapper in `pidlane-bt.js` was er al, maar dekte het
niet, om drie redenen die op één ding neerkomen: **het busslot is
adviserend.** Het werkt alleen voor code die eerst `PLBus.claim()` doet.

1. `sppReconnectGuard` plant de re-init met `setTimeout(60)` buiten de queue;
   in dat gat gaf de pollus zijn slot vrij en kon één vuile batch erdoorheen.
2. `PLBus.wait()` geeft na de limiet `0` terug en de aanroeper gaat tóch door
   — bewust, want de guard draait ín de `sendCmd` van de houder en zou anders
   deadlocken. Duurt een survey langer dan 8 s, dan draait de init ongelokt.
3. `PLBus.breek()` bij een nieuwe verbinding breekt élke houder open, ook een
   lopende `elm-init`.
   Plus de aanroepers die `PLBus` überhaupt niet raken: `03`/`04` in
   `pidlane-graph.js`, de AT-baseline-rollback in `pidlane-btflow.js`.

**Nu: een tweede, hárde poort naast het slot** (`pidlane-bt.js`,
`_elmPoortDicht/_elmPoortOpen/_elmSend`). Staat de poort dicht, dan weigeren
`sendCmd` én `sendBT` alles wat geen eenmalig doorlaatbewijs meebrengt; alleen
de init-reeks heeft dat. Het bewijs is one-shot en wordt synchroon gezet en
gewist — een "init loopt"-boolean zou de code die tijdens een `await` van de
init draait óók doorlaten. De poort gaat dicht op het moment dat de socket
dood wordt verklaard (niet pas in de `setTimeout`), open in de `finally` van
`_metElmBus` en ook bij een gefaalde of overgeslagen re-init, en vervalt na
15 s zodat een vastgelopen init de bus niet gijzelt. Een weigering gaat vóór
`PLBus.note()` en `trackBtQuality()` langs: telde hij mee, dan haalde
`_emptyStreak` binnen zes weigeringen de "verbinding dood"-drempel en trok de
app een herverbinding op gang — een reconnect-lus veroorzaakt door de
bescherming tegen reconnects. Test: `test-elmpoort.js`.

Drie fixes van dezelfde soort, gevonden bij het nalopen van "waar staat er nog
een slot dat niemand hoeft te gehoorzamen":

- **`pidlane-uitgebreid.js`** claimde de bus en negeerde de uitslag: bij
  `tok = 0` zond hij gewoon door een lopende sweep heen. Erger nog stond
  `_gedraaid = true` vóór de claim, en de probe draait maar één keer — één
  ongelukkig getimede probe boekte de hele uitgebreide PID-set voorgoed als
  "geen antwoord". Nu: bezet → overslaan, en `_gedraaid` pas zetten als er
  echt gemeten wordt.
- **`PLBus.claim()`** (`pidlane-data.js`) had een legacy-uitgang voor een
  verweesde `window._pollBusy`. Zonder eigenaar greep de `MAX_HOLD_MS`-noodrem
  daar niet — de bus kon dus permanent dichtstaan, precies in het geval
  waarvoor die noodrem bestaat. Nu `LEGACY_MAX_MS` (10 s), met het moment van
  signaleren als startpunt. Test: `test-busslot.js`.
- **De ATDPN-mismatchtak in `initELM327`** zette de fix uit het
  protocolgeheugen terug: week het bevestigde protocol af, dan stuurde hij
  `ATSP0` en klaar — terwijl het herverbindpad nooit doorgaat naar
  `scanNetworks()`. Adapter bleef in zoekmodus, `SEARCHING...` per commando
  (8,8 min over 101 commando's in het log van 04-08), en `pl_proto_id` bleef
  staan zodat de volgende reconnect hetzelfde foute protocol probeerde. Nu
  maakt die tak de detectie zelf af (`0100` + `ATDPN`), onthoudt het resultaat
  en werkt óók `selectedNetwork.id` bij — `_bekendProtocolId()` geeft die
  namelijk voorrang boven localStorage.
- **`_btGen`** werd alleen in de SPP-tak van `_sendBTOnce` gecontroleerd. In de
  BLE-, Web-BT- en Web-Serial-takken kon een commando uit de vorige sessie de
  buffer van de nieuwe leeglezen. Nu in alle vier.

### Opgelost op 31-07-2026

Voor de historie, zodat je niet opnieuw op zoek gaat:

- 7 dubbele DTC-sleutels (P0011, P0012, P0016, P0128, P0340, P0401, P0420).
  `DTCDB` was één objectliteraal met eerst een generieke en daarna merksecties;
  de laatste won, dus een Mazda kreeg bij P0128 de BMW-tekst. Nu gesplitst in
  `DTCDB` (generiek) plus `DTC_MERK` (zes merkbuckets), met een merkbewuste
  `dtcInfo()`. Zie §14.

- AI-calls werden serverzijdig niet afgerekend — nu wel, op echt verbruik (§8).
- Serversaldo ging verloren na herladen; `finishLogin` haalt het nu op.
- `fireAlert()` bestond nergens: elke waarschuwing van de caravancoach gooide
  een ReferenceError en brak de tick af.
- `/credits/redeem`: kapotte compare-and-set én een ongeldige datum in een
  dateTime-veld. Nu een DO-slot en een geldige ISO-tijd.
- Vervalcontrole activatiecodes brak op een gewijzigd veldtype.
- `handleKlantLogin` valideerde het e-mailadres niet vóór de Airtable-lookup.
- `/klant/reset-aanvraag` verklapte via een mislukte mail of een account bestond.
- `/klant/saldo-muteer` verwijderd — de app boekt niet meer zelf af.
- `testApiKey()` deed bij elke app-start een billable call: 1 token per keer dat
  een klant de app opende. Draait nu niet meer voor klantaccounts.
- Kasboek `TokenLog` toegevoegd, zodat saldomutaties navolgbaar zijn.
- Ondersteuningsbitmaps (`0120`, `0140`, `0160`…) en de freeze frame-DTC stonden
  als aankruisbare "raw"-sensor in de keuzelijst.
- Fantoomsensoren (AdBlue, NOx, SCR) werden aangeboden en gepollt op een
  benzineauto; het filter draaide alleen bij het rapport.
- Het bolletje op een tegel was groen tenzij een drempel werd overschreden, dus
  ook bij een sensor die nooit een waarde gaf.
- `applyG()` overschreef `className` en wiste daarmee `gc-manueel` bij de eerste
  meting.


---

## Verplaatst op 22-09-2026 — het hele §11 van PIDLANE.md (#265)

Reden: `PIDLANE.md` was 515 KB en werd daardoor niet meer als oriëntatiekaart
gebruikt maar als last. Hieronder staat §11 ongewijzigd, zoals het die dag was.

## 11. Bekende problemen — nog niet opgelost

Bijgewerkt 03-09-2026. `PLAN.md`, `OVERDRACHT.md` en `PIDLANE-WERK.md` bestaan
niet meer. **Wat er open staat, staat in de issues** — dit hoofdstuk noemt geen
enkele stand van zaken en bewaart alleen de uitleg eromheen: waarom iets stuk
was, wat er al geprobeerd is, en welke conclusie achteraf fout bleek. Dat
laatste is de reden dat de opgeloste punten hieronder blijven staan.

**Twee regels houden dit hoofdstuk klein**, want het was de kant op aan het
groeien die `PIDLANE-WERK.md` de kop kostte:

1. Geen lijst van open punten hier. De issues zijn de bron en zijn gelabeld op
   soort, kant en ernst; een tweede lijst loopt uit de pas en dan is de vraag
   welke klopt.
2. Afgehandeld én ouder dan twee weken gaat naar `PIDLANE-ARCHIEF.md`. Niet
   weggegooid — verplaatst naar een bestand dat je gericht doorzoekt in plaats
   van standaard laadt.


### 24-09-2026 — de intro is terug, en waarom hij de vorige niet herhaalt

Op 26-07-2026 ging de intro-splash weg: "een tussenscherm van 3,4 s vertraagt
elke start". Op 24-09 kwam er op verzoek een nieuwe, gekozen uit drie
voorbeelden (rijbaan + doorzoom). Het bezwaar van toen is niet weggewuifd maar
gebouwd: hooguit één keer per sessie, weg met één tik, niet bij "minder
beweging", en niet als de opstart zelf al trager was dan 6 s. Hij speelt pas
vanaf DOMContentLoaded, dus hij ligt óver de boot en niet erachter.

Het nieuwe risico is erger dan traagheid: het donkere vlak staat al in de HTML
vóór elk script. Blijft het staan, dan is de app onbruikbaar. Daarom verdwijnt
het ook zonder JavaScript: de CSS maakt het na 8 s onzichtbaar als het niet
speelt, en de laatste animatie van het spelen eindigt zelf op
`visibility:hidden`. Daarbij bleek één valkuil, die nu in `plmutate.sh` staat:
die twee regels mogen niet dezelfde keyframe-naam hebben. Bij een gelijke naam
herstart Chromium de animatie niet als de regel wisselt, en telt de 2,85 s
vanaf het laden van de pagina. Dan valt de intro midden in het beeld weg.

De `#introOv`-CSS van de oude splash staat nog in `pidlane.css`, ongebruikt.
Weghalen is een opruimactie en hoort niet in dezelfde PR.

### 24-09-2026 — de reparatie die in de bron stond en in de app niet werkte (#256)

Op 18-09 kreeg `validateAndSmooth()` een `{geenAirtable:true}` mee naar
`log()`, zodat een harde-limietmelding één keer in de logtabel komt in plaats
van twee. `test-logvelden.js` bewees het, `plmutate.sh` hield het scherp — en
op 23-09 om 21:05 stond de 300 °C van blok 5 nog steeds twee keer in D1.

`pidlane-veldlab.js` hangt een omhulling om `log()` om mee te lezen, en die gaf
maar twee argumenten door. Het derde viel eraf. De toets riep `log()` los aan
en zag die omhulling nooit, want die bestaat pas als alle modules geladen zijn.
Gevonden bij de herevaluatie van de open issues, door de claim "gerepareerd"
tegen de logtabel te leggen in plaats van tegen de bron. `bproef-meetketen.js`
telt het nu in de echte app; zonder de reparatie geeft hij precies de twee
regels uit D1.

Dezelfde les als hieronder, één laag verder: *de reparatie staat er* is een
andere vraag dan *de reparatie komt aan*. Een omhulling om een gedeelde functie
geeft alle argumenten door (`apply(this, arguments)`), ook die er vandaag nog
niet zijn.

### 24-09-2026 — de tekstcontrole die een dode afhandeling groen hield

Bij het omzetten van `test-bijboeken.js` van `admin.html` naar `beheer.html`
(§16: "handelt de pagina elke foutcode van de saldoroute af") werd hij meteen
rood op `saldo_geen_email`: die afhandeling had beheer.html nooit gekregen.
Dat was het kleine gat. Het grotere zat eronder en was met de toets zoals hij
was **niet te zien**: `diagnose()` in beheer.html las de code uit `body.error`
(de leesbare zin), terwijl de Worker hem in `body.code` stuurt. De regels
`if(code === 'saldo_bezet')` stonden er dus wel — en §16 keek alleen of die
tekst er stond — maar werden nooit bereikt. Een bezet slot kwam in beeld als
rode fout in plaats van "even wachten en opnieuw proberen".

`admin.html` las `body.code` wel goed; het gat bestond sinds beheer.html er
op 04-09 naast kwam, en bleef onopgemerkt omdat het beheer in de praktijk op
admin.html liep. §16 draait nu ook `diagnose()` uit de pagina met een
Worker-antwoord in de echte vorm, en `plmutate.sh` bouwt de oude regel na.

De les is dezelfde als in CLAUDE.md onder "de toets moet onderscheiden":
*staat de afhandeling er* is een andere vraag dan *wordt hij bereikt*.

### 24-09-2026 — het venster dat vóór elke analyse stond (#290)

"Voor de analyse" (#62, #64) hing in `apiFetch()`, dus vóór élke AI-aanroep,
ook vóór de oorzakenlijst van de AI-monteur die alleen de klachttekst leest.
Bij het eerste gebruik als klant kwam het dus meteen, vóór er iets gemeten
was, en de vragen heetten "overbodig en storend". Twee van de drie wist de
app al zelf (#64 punt 3 had ze al als voorstel voorgevuld); de stap die
ontbrak was ze niet meer te vrágen.

Erger was het wegklikken. `_srCtxDismiss` loste op als "ga door zonder
context", en de analyse, en het tegoed, liep alsnog. En een annulering in de
tegoedcontrole kwam in `callAI()` in de noodroute terecht, die een
regelgebaseerd "rapport" liet zien. Een bewuste nee werd behandeld als een
storing.

Wat wel gevraagd werd, bestond al: de meetpoort van 27-07 en de
driefasenpoort van 02-08 (`plVraagMeting`). Alleen verscheen die alleen bij te
weinig data, had hij geen annuleren, en de AI-monteur ging er niet
doorheen.

Bij het meten liep ook de schermrandproef vast: `wachtAnimatiesKlaar` wachtte
op de spinner in de bezigbalk, en een oneindige animatie wordt nooit klaar.

### 24-09-2026 — de keuzeschermen: ingedeeld naar onderwerp, gebruikt naar moment (#286)

De deuren waren gegroeid per onderwerp: live data, diagnose, geld, verbruik,
voorbereiden. Daartussen stonden kaarten die er om een bijzaak stonden. De
rit-monitor stond bij de live data "omdat hij live meekijkt" (26-07), maar
dat doet elke kaart daar. De caravan-rit stond bij verbruik omdat hij
brandstoftips geeft. De PID-recorder stond bij de diagnose omdat je er een
storing mee reproduceert. En de waakronde en de twee bulk-knoppen stonden
helemaal niet in een deur, maar in het menu.

De nieuwe regel is het moment waarop je iets gebruikt. Live data is
gereedschap: kijken, opnemen, delen. Onderweg is wat de hele rit meeloopt.
Voorbereiden komt vóór de rit, en de diagnose komt als er iets is. De deur
"Onderweg" houdt de id's van "Verbruik & besparen" (dp-saving, dr-saving,
door_saving_active), want de Config-tabel zet hem aan en uit; hernoemen zou
betekenen dat de Config-rij mee moet, in dezelfde push.

### 24-09-2026 — het scherm dat ik oversloeg deed meer dan tonen (#229)

De hervatting van #287 sloeg "Klaar voor gebruik" over en riep daarna
`wizFinish()` aan. Bij het verder lezen voor het sessiewerk bleek dat scherm
niet alleen een samenvatting: `_wizStep6()` zet daar de standaardset aan.
Na een crash is `activePIDs` leeg, dus de hervatting verbond, vroeg niets —
en mat niets. Gevonden in de code vóór een rit het liet zien; de proef die
het had moeten vangen bestond niet, want het slot van de hervatting zat in
`startDiscovery()` en was niet los te toetsen. Nu is het een eigen functie
(`_hervatAfronden`) met een test, en een hervatting met nul sensoren is in
blok 5 FOUT.

### 24-09-2026 — de herverbinding werkte, en vroeg daarna vier dingen (#229)

Na #285 de proefcrash om 19:08: om 19:08:39 "Automatisch herverbinden...",
twee seconden later verbonden, zonder hand. Daarna volgde de eerste-keer-
flow: kenteken bevestigen, protocol bevestigen, "voertuig bekend —
overslaan?" en "Klaar voor gebruik". Data stabiel om 19:09:16, maar pas na
vier tikken. Die vragen bestaan met een reden (het kenteken van gisteren op
de auto van vandaag, #59 voor het protocol), en die reden geldt niet voor
een verbinding die drie minuten eerder nog liep met dezelfde adapter.

Het onderscheid zit in de aanroep: de drie automatische paden geven
`connectSerial({hervat: reden})` mee, de knop niets. Niet in de toestand
zelf, want "er was een verbinding" is ook waar als je in een andere auto
stapt.

Nog niet gedekt door een node-test: het overslaan van de gezondheidscheck
en van "Klaar voor gebruik" zitten diep in startDiscovery(). Blok 5 leest
de hervatting terug; de rit moet de rest zeggen.

### 24-09-2026 — drie herverbindpaden lazen een vlag die niemand zette (#229)

Na elke rendercrash moest er met de hand op Verbinden gedrukt worden (proef
van 24-09, 14:11: "Klik Verbinden", 35 s later een koude verbinding). De
oorzaak lag niet bij de crash. `pl_autoconn` wordt gelezen door drie paden:
het herstel na een herlaad in `pidlane-theme.js`, de dode-socketdetectie
(zes lege antwoorden) in `pidlane-bt.js`, en de controle bij terugkeer naar
de app in `pidlane-neon.js`. Gewist werd hij in `handleConnect()` en
`logout()`. Gezet werd hij nergens. Wanneer die regel verdween, is niet na
te gaan uit de ondiepe kloon; de commentaarregel "login en autoconnect
werden al hersteld" in `pidlane-btflow.js` stond er nog, en klopte niet meer.

Op 23-09 leek de verbinding de crash te overleven ("SPP verbonden" zonder
zoekronde). Achteraf is dat niet te onderscheiden van een hand op de knop.

Pad 2 en 3 hebben lang niet gedraaid. Pad 2 grijpt ook in als je de adapter
met opzet trekt (meetproef #133): na zes lege antwoorden probeert hij opnieuw
te verbinden, en mislukt dat, dan toont hij het foutscherm. Dat is een vraag
voor de volgende rit, niet een aanname.

### 24-09-2026 — de vragen van een opdracht bestonden alleen in D1 (#283)

Sinds #241 kon een opdracht tot vijf vragen dragen, en bijna elke opdracht
deed dat. `keur()` keurde ze, de goedgekeurde kopie nam ze mee, en daarna las
geen enkele module ze: niet de meetkamer, niet de testrun, niet de
verzendknop. Het enige vragenblok op het scherm was `CAMPAGNE.vragen`, en dat
staat vast in de build. Het kwam uit bij opdracht 15, waar de vraag "noemt
het scherm de ketting?" het enige was dat de app tegen de meting legde; in D1
stond geen antwoord, en de bestuurder had de vraag nooit gezien.

Het is dezelfde vorm als #277 en #279: een veld dat meegekeurd wordt en
daardoor lijkt te werken. Het oordeel blijft op de getallen; een antwoord is
context die meereist, geen stem in gesloten/bevinding.

### 24-09-2026 — afgeronde opdrachten bleven meeoordelen (#277)

Sinds #277 oordeelt de app na een rit over élke opdracht in de lijst, en die
lijst bevatte de twaalf laatst gewijzigde, ook de uitgezette. Uitzetten
(`Actief = 0`) was dus geen afronden: juist zo werden opdrachten op 23-09 uit
de lijst gekozen. Op 24-09 stonden er negen in over issues die al dicht waren
(#232, #217, #133, #254), met teksten over grenzen die niet meer golden. Ze
kregen elke rit een oordeel en gingen mee met verzenden. Een derde stand,
`-1`, houdt ze in D1 maar uit de lijst.

### 23-09-2026 — "Welk onderdeel?" keurde een gezonde motor af (#232, #231, #233)

Gemeten in twee opdrachten op een CX-5 2.0 SkyActiv-G zonder klachten. De
luchtmassa gaf stationair 0,8–1,7 g/s en vol gas 91–99 g/s bij ~4500 tpm. De
oude regel had één band van 2–7 g/s voor elke motor en elk toerental. Hij
noemde dus beide kanten "past niet": stationair te laag, vol gas te hoog.
Die band was een stationaire vuistregel voor een motor van rond de 2,5 liter,
en werd toegepast op alles wat draaide. Nu kijkt de regel alleen naar warm
stationair, rekent per liter (band 0,2–2,5 g/s/l) en oordeelt niet als de
motorinhoud onbekend is. Dat laatste kost dekking, geen juistheid.

De ontsteking ging tijdens het rijden naar −10,5, −12 en −20°. Dat is
klopregeling en koude-start-verlating, geen overgesprongen ketting. De grens
stond op −5° en keek ook naar een koude motor. Nu: alleen warm, en pas onder
−25°. `PID_LET_OP['010E']` volgt mee. Of −25 ruim genoeg is, meet blok 5 met
de laagste waarde van de rit. Het is een grens uit één auto, en dat staat er
met opzet bij.

#233 is de kleine: het paneel zei "nog niet uitgelezen" en liet je zoeken
waar dat kon. De knop staat er nu onder, alleen als er een verbinding is.

### 23-09-2026 — groen zien, verzenden, en dan toch niet (#277)

**Wat er gebeurde.** Na een geslaagde rit met het kleine venster (#228) werd er
snel door de opdrachtenlijst geklikt. Elke opdracht kreeg binnen drie seconden
een oordeel, en drie ervan "gesloten": *De adapter er even uit* zonder dat de
adapter eruit was geweest, *De goedkope adapter* op de MX+, en de MAF-vuistregel
op een doortrek van tien minuten eerder. Start/stop had 3 s na het kiezen 144
monsters.

**Twee oorzaken, allebei in de vorm en niet in de data.**

1. `PLOpdracht.meet()` las `PLRit.per()`, en dat is de accumulator van de hele
   rit. Kiezen startte een nieuwe *sessie* (een nieuw nummer in D1), maar niet
   een nieuw *meetvenster*. Het nummer suggereerde een scheiding die de meting
   niet had.
2. Het grote cijfer in de meetkamer kleurde op de proeven alleen; de
   voorwaarden telden pas in de verzendknop eronder. Groen bovenaan, "NOG NIET"
   op de knop — en wie rijdt, leest het grote getal.

Daaronder zat een derde: een opdracht die over een gebeurtenis gaat (een
onderbreking, een andere adapter) had geen manier om die gebeurtenis te eisen.
De voorwaardensoorten waren `pid` en `stap`, en geen van beide kan zeggen "de
adapter is eruit geweest".

**Een eerste reparatie die de verkeerde kant op ging.** Dezelfde middag kreeg
elke opdracht een eigen meetvenster vanaf het kiezen. Dat maakte het oordeel
schoon, en de rit duur: wie tien minuten reed voor opdracht 1, moest ze voor
opdracht 2 opnieuw rijden, en drie keer vol gas gold maar voor één opdracht.
Dat venster is teruggedraaid vóór het live ging. Hergebruik was niet de fout;
*lenen wat je niet mag lenen* was de fout.

**Wat er veranderde.** Eén rit, alle opdrachten tegelijk: `oordeelAlle()`
beoordeelt elke opdracht op dezelfde ritgegevens, de meetkamer toont wat de rit
al beantwoordt, en "Verzend alle afgeronde" stuurt gesloten en bevindingen, elk
één keer (een stempel per opdracht in plaats van één voor alles). Twee
voorwaardensoorten voor wat niet geleend mag worden: `gebeurtenis` (meetgat,
herverbinding of onderbreking in deze rit) en `adapter` (tekst in de
adapternaam, met `niet` voor het omgekeerde). Het grote cijfer volgt het
driewaardige eindoordeel; de ritduur staat eronder en reist mee naar D1.

**De les.** Een kleur is een oordeel: wat op het scherm als uitkomst leest,
moet uit dezelfde functie komen als wat er verzonden wordt — dezelfde regel als
#246. En een opdracht die over een gebeurtenis gaat, moet die gebeurtenis
kunnen eisen; anders is "binnen de band" een antwoord op een andere vraag.

### 22-09-2026 — wat SQL mogelijk maakt en Airtable niet (#262, #260, #241)

Dit is de tweede helft van de verhuizing hierboven: niet alleen de schrijfkant
maar ook de leeskant, en de vraag wat er met een echte database anders kan.

**De wens was "één logregel voor een hele sessie".** Bij Airtable zou dat
betekenen: die samenvatting erbíj schrijven, als extra rij. Dan staan het
totaal en de regels waaruit het volgt los van elkaar, en lopen ze uit de pas
zodra er een regel bijkomt of weggaat — precies de vorm die dit hoofdstuk en
`PIDLANE-WERK.md` eerder de kop kostte.

In SQL hoeft dat niet. Een samenvatting is daar een **vraag**, geen rij. Er
staan nu twee views in `schema.sql`:

- `sessies` — één regel per rit, met begin, eind, aantallen, hoeveel
  uitkomsten er waren en welke issues een antwoord kregen.
- `bevindingen` — alleen wat opviel: `error`, `opvallend`, `bug`, of alles met
  een `Outcome`. Dat is met de hand het knipwerk dat `CLAUDE.md` beschrijft
  ("haal er FOUT en LET OP met hun blokkop uit"), nu als query.

Een view bewaart niets en kan dus per definitie niet uit de pas lopen met de
regels eronder. Ze zijn ook alleen-lezen, en dat klopt: een afgeleid cijfer
hoor je niet met de hand te kunnen bijstellen.

**De adminroute kreeg een tweede motor in plaats van een tweede route.**
`/admin/tabel?bron=…` levert voor een D1-bron exact dezelfde antwoordvorm als
voor een Airtable-bron. Een aparte `/d1/`-route zou dezelfde pagina twee keer
laten bestaan, en dan is de vraag welke van de twee de waarheid toont.

**Opruimen kon bij Airtable niet en hier wel** — daar was het een API-call per
tien rijen uit een maandquotum, hier is het één statement. Twee dingen zitten
er met opzet omheen: de actie draait **proef tenzij je `proef:false` stuurt**,
en een regel met een `Outcome` blijft staan tenzij je er met zoveel woorden om
vraagt. Dat laatste is de scherpste grens in dit hele blok: zo'n regel is het
antwoord op een issue, en daar is een rit voor gereden (#257). Drie mutaties in
`plmutate.sh` bouwen alle drie die fouten na.

De nachtronde die hetzelfde automatisch doet **staat standaard uit**. Zonder de
var `LOG_BEWAARDAGEN` meldt de cron dat hij niets opruimt. Een ronde die elke
nacht rijen weggooit hoort een besluit te zijn en geen bijwerking van een
deploy — en een lege logtabel zou anders net zo goed kunnen betekenen dat er
niets gemeten is.

**Wat er onderweg bijna stil misging.** De `scheduled()`-ronde begon met een
`return` als `AIRTABLE_TOKEN` ontbrak. De logronde eronder heeft met die
sleutel niets te maken, en zou dus stilgevallen zijn op een voorwaarde die er
niet toe doet. Nu draaien de twee rondes los van elkaar.

**En één toets bleek minder te meten dan hij leek.** De proef "een meegestuurde
`ontvangen` wint niet van de Worker" stond groen, óók zonder de poort die dat
bewaakt: SQLite accepteert `INSERT INTO t (a, …, a)` zonder morren en houdt de
eerste waarde. De servertijd won dus door de volgorde waarin de kolommen
toevallig opgebouwd werden. De toets telt nu hoe vaak `ontvangen` in de INSERT
staat.


### 22-09-2026 — de logbase liep vol, en de bewaker stond groen (#262, #260)

**Wat er gebeurde.** De Airtable-base met de logtabel stond op **1.159 van de
1.000 rijen**. Een volle base neemt geen nieuwe rijen meer aan. In diezelfde
base staat de tabel `Meetopdracht`, dus beide helften van de lus van #241 lagen
tegelijk stil: de rit kon niets wegschrijven, en de volgende rit kon geen
opdracht krijgen.

**Wat er vóór die vondst gebeurd was.** Op 20-09 om 17:12:26 is er met de
webeditor een commit op `main` gezet (`5f10147`, "Add files via upload") die in
`handleAirtableLog()` één regel toevoegde:

```js
// TIJDELIJKE STOP: Direct 200 OK om Airtable API-limiet te beschermen
return json({ ok: true, status: "logging_paused" }, 200);
```

Alles eronder werd daarmee onbereikbaar. Dat is verdedigbaar als noodrem, maar
de vorm ervan niet: de app kreeg `ok: true` met HTTP 200 terug en kon niet zien
dat er niets gebeurde.

**En de bewaker keurde het goed.** De proef in blok 5 die juist dit moet vangen
(#235, *"Een kanaal dat stil faalt is erger dan geen kanaal"*) draaide die avond
om 21:57:11 en meldde: *"ok — de Worker nam 7 regel(s) aan (HTTP 200)"*. Hij
las `na.ok` en `na.status`, en de Worker gaf keurig allebei. Het woord
`logging_paused` stond in de body, waar niemand naar keek. De proef kón daar
dus niet rood worden — hij faalde op precies dezelfde manier als het kanaal dat
hij bewaakte. Dat is de kern van deze bevinding en niet de volle base.

**Een conclusie die onderweg fout bleek, en waarom hij hier blijft staan.** Uit
het Airtable-scherm bleken twee limieten vol: records per base (1.159/1.000) én
Public API calls per maand (1.601/1.000). Ik heb daaruit geconcludeerd dat het
API-plafond het bindende probleem was, dat het pas bij de maandwissel zou
opengaan, en dus dat klantlogin negen dagen plat zou liggen — `klantZoek()`
doet immers `throw` op elke niet-ok status. Dat klopte niet. De API-teller stond
wél rood maar blokkeerde niets; de recordlimiet deed dat wel, en die geldt **per
base**. De Klanten- en Config-tabellen staan in een andere base en werkten
gewoon door. De les is de vorm: *een rode balk is een waarneming, geen
conclusie* — dezelfde fout als bij de Cloudflare-bot in #35, en toen ook twee
keer achter elkaar.

**Wat er veranderd is.** De logregels gaan naar Cloudflare D1
(`pidlane_log_db`, binding `LOGDB`), schema in `schema.sql`. Drie dingen zijn
daarbij met opzet anders dan bij Airtable:

1. **De Worker draagt geen kolommenlijst.** Die namen staan al in
   `AT_KOLOMMEN` (`pidlane-auth.js`) en in `schema.sql`; een derde kopie zou de
   vorm zijn die `PIDLANE-WERK.md` en dit hoofdstuk eerder de kop kostte. De
   Worker vraagt de kolommen aan de tabel zelf, één keer per isolate.
2. **Een onbekend veld verdwijnt niet.** Airtable maakte er vanzelf een kolom
   bij, SQLite niet — zonder maatregel zou een nieuw veld stil weg zijn. Het
   gaat nu als JSON naar de kolom `onbekend`, en `test-logschema.js` maakt er
   een bevinding van dat die kolom mist.
3. **Aangenomen is niet meer hetzelfde als weggeschreven.** De Worker meldt
   hoeveel rijen hij werkelijk wegschreef; `flushAirtable()` zet de batch terug
   in de buffer als dat getal er niet is of te laag is, en de proef van blok 5
   wordt FOUT bij een `ok` zonder dat getal. Daarmee kan de toestand van 20-09
   niet meer groen staan. Drie mutaties in `plmutate.sh` bouwen die toestand na.

**Wat dit niet oplost.** De tabel `Meetopdracht` staat nog in dezelfde volle
base, en de route heet nog `/airtable/log` terwijl er geen Airtable meer aan te
pas komt. Allebei apart opgepakt.


### Wat er op 18-09 gerepareerd is, en wat het over toetsen zei

De drie oorzaken hieronder zijn dezelfde avond nog gerepareerd. Wat die
reparatie opleverde is niet de code maar de vraag eronder: **waarom ving geen
enkele poort ze?**

### 19-09-2026 — een rit met dertien oordelen en nul rijen in de tabel

**Wat er gebeurde.** Dertien opdrachten achter elkaar gekozen tijdens één rit,
van elk het oordeel op het scherm gelezen, MAF-metingen binnen. In Airtable
stonden daarna 39 rijen, waarvan vijftien `blok 0 klaar — 1 ok`: dat is de
boekregel *Nieuwe sessie* van `nieuweSessie()`, niet een uitslag. Van de
dertien oordelen was er nul terug te vinden. De begeleide run brak af na stap
1 van 9, de ELM-poort viel om 15:02:31 dicht (*socket dood — herverbinden*) en
daarna kreeg elke PID `RX ""`.

**Waarom dat meer is dan een afgebroken run.** De meetkamer meet de proeven
live, met dezelfde functie waarmee blok 5 ze straks beoordeelt — dat is sinds
#246 met opzet zo. Maar de enige uitgang naar de tabel liep via een volledige
testrun. Een scherm dat het antwoord toont en het niet kan bewaren, maakt van
elke onderbroken rit een verloren rit, en de rit is hier de schaarste (#257).
De verzendknop is daarom geen gemak maar de ontbrekende helft van #246.

**Wat er níét gebouwd is, en waarom niet.** De knop bouwt geen eigen payload.
De terugweg is uit blok 0 gelicht naar `_verzendOpdracht()` en beide wegen
lopen erlangs. Twee plekken die allebei een uitslag naar Airtable schrijven,
zouden op den duur iets anders zeggen — dat is letterlijk de vorm die #246 bij
de meetkamer verbood en die #256 twee keer betaald heeft.

**De dubbelcheck is een stempel en geen vlag.** Een booleaan "al verzonden"
zou na de eerste druk dood blijven, en dan is de meting waarvoor je nog een
rondje reed onverzendbaar. De stempel is de uitkomst zelf
(`naam|staat|reden`): verandert er niets aan wat er te zeggen valt, dan is het
dezelfde regel; kantelt het oordeel, dan mag het weer.

**De MAF-proef die rood viel om de verkeerde reden (#232).** Uit de ruwe logs
van diezelfde rit: 118 monsters op 0110, min 0,86 — mediaan 1,91 — max 13,40
g/s. De proef heette "MAF stationair" en stond op `meet: min` met band
1,0–6,0. `min` loopt over de hele sessie en pakte 0,86 van vlak na het
verbinden, toen de motor nog nauwelijks lucht trok. Op een auto met i-stop is
het erger dan een randgeval: zodra de motor bij een stoplicht afslaat is
`0110 min` per definitie 0 en kán die proef nooit groen worden.

De les is algemener dan deze proef. **Een maat over een hele sessie kan geen
bedrijfstoestand uitdrukken.** Geen van de vijf maten (`min`, `max`, `laatst`,
`aantal`, `veranderingen`) zegt "de waarde terwijl hij stationair draait", en
een zesde maat toevoegen zou dat ook niet oplossen — de volgende vraag is dan
"terwijl hij warm is en optrekt". De oplossing zat in de sessie: een sessie
die niets anders bevat dan stationair draaien, want dán *ís* min de
stationaire waarde. Dat is wat de knop *Nieuwe sessie* uit #248 mogelijk
maakt, en het is de eerste keer dat die twee mechanismen elkaar nodig hadden.

Het getal zelf is óók een antwoord: de mediaan van 1,91 g/s ligt op de ~2 g/s
die de vuistregel voor een 2,0 verwacht, op een 2,5. Stationair scheidt die
twee dus niet — alleen vollast doet dat, en die is deze rit niet gehaald.

**De markeringen (#255).** `begeleidStart()` leegde een lijst die bij de
sessie hoort. Er was geen toets die twee rondes na elkaar startte, en dus was
er geen toets die dit kón vinden. `test-markeringen.js` doet nu precies dat:
markeer in ronde 1, start ronde 2, en vraag het terug. Wat per ronde wél hoort
te resetten (`_BG.i`, `_BG.gedaan`) wordt in dezelfde toets bewaakt, want een
reparatie die te ver gaat is net zo duur.

**De logtabel (#256).** Alle drie de fouten zaten in wat er de deur uitging,
en er was geen enkele toets die naar de opgebouwde Airtable-payload keek — de
toetsen die er waren keken naar de app-log, en díé deed het goed.
`test-logvelden.js` knipt `logToSheets()` en `log()` uit de bron en inspecteert
wat er in de buffer belandt. Eén geval daarin is de moeite waard om te
onthouden: de proefwaarde-vlag wordt gelezen **vóór** de `await` op het
pseudonimiseren. Leest hij hem erna, dan is de proef al klaar, staat de vlag
weer uit, en komt de 300 °C alsnog als echte meting binnen. Dat is een fout
die je bij het lezen van de diff niet ziet en die een toets in één regel vangt.

**De aanroep die niet bestond (#252).** `PLMeetkamer.issuebaan()` heette sinds
de herbouw `ronde()`. `node --check` ziet dat niet — het is geldige syntax — en
de browserproef draait blok 5 niet. De les staat al in CLAUDE.md en is hier
duur herhaald: **hernoemen is mechanisch werk, en mechanisch werk hoort in een
eigen commit waarin je álle aanroepers langsloopt.** De toets die er nu ligt
generaliseert het: elke `PLMeetkamer.x`-aanroep in `pidlane-testrun.js` wordt
naast de echt geladen module gelegd.

**Wat er bij is gekomen (#257), en waarom het geen vierde reparatie is.**
Negen van de twintig LET OP-regels van die avond gingen niet over de auto maar
over omstandigheden die er niet waren. Dat is geen bug — het verslag zei de
waarheid — maar het zei hem op het verkeerde moment, ná de rit. Een opdracht
draagt daarom `voorwaarden` in dezelfde meetbare vorm als zijn proeven, en het
oordeel is driewaardig geworden:

| uitkomst | betekenis |
|---|---|
| **gesloten** | gemeten, binnen de band, voorwaarden vervuld |
| **bevinding** | gemeten en buiten de band — óók een antwoord, maar er moet iemand naar kijken |
| **nog niet** | de omstandigheden waren er niet; geen bevinding, wel een instructie voor de volgende rit |

De onderscheidende vraag staat in de toets en niet in het commentaar: een
tweewaardig oordeel dat "niet gemeten" en "buiten de band" allebei fout noemt,
**klopt** — en zegt niets. Daar is `test-opdrachtvoorwaarden.js` het scherpst
op: geval 8 is een PID die deze rit niet gemeten is, en die moet `nog niet`
opleveren en niet `bevinding`.

Twee dingen zijn met opzet niet meegegaan. Schema 1 wordt nog steeds
geaccepteerd, want er staat een voorraad opdrachten in de tabel en een rij
afkeuren op zijn versienummer kost een rit — de schaarste in dit project. En
de stap-voorwaarden worden niet in `pidlane-opdracht.js` beantwoord maar door
een functie die de testrun meegeeft: markeringen staan daar, en een tweede
plek die hetzelfde moet weten is hier al drie keer een bug geweest.

### Waarom het verslag te vaak iets verkeerds concludeerde (18-09-2026)

Na tien ritten kwam de klacht die dit hoofdstuk verdient: *te vaak verkeerde
conclusies.* Dat bleek geen indruk maar twee aanwijsbare oorzaken, allebei
gevonden door de twee runs van die avond naast elkaar te leggen.

**1. De tweede begeleide ronde wist de markeringen van de eerste.** De
bedoelde volgorde is meetrit (🧭), testrun, toestelronde (📱), testrun — zo
staat hij in `CAMPAGNE`. Maar `begeleidStart()` doet `_markeringen = []`, en
dat is één lijst voor de hele sessie. De run van 19:47 zag netjes `markering
om 19:44:27`; de run van 19:53, na de toestelronde, meldde *"geen
achtergrondmarkering — de achtergrondstap van de meetrit is niet gedaan"*.

Die laatste zin is een uitspraak over de rit, en hij was onwaar. Acht
aanroepplekken lezen `_markeringen` — twee voor #18, twee in de oogst van de
begeleide ronde, twee voor split-screen (#228) en twee voor de losse adapter
(#133) — en alle acht vallen na een tweede ronde terug op hun "niet
gedaan"-tak. Uitgerekend de tweede run is de betere meting: tien minuten tegen
vier, 93 monsters tegen 35. Wie het boekje volgt, gooit dus het bewijs weg dat
hij net verzameld heeft.

Dat de tekst zo stellig is, maakt het erger dan een leeg veld. *"Deze ronde
heeft er geen"* had geklopt. Het verschil tussen niet-waargenomen en
niet-aangeboden is precies waar #227 over gaat, en hier kost het een rit.

**2. De logtabel vertelt een ander verhaal dan de app.** Sinds #241 is die
tabel niet meer een archief maar de bron waarop de volgende meetopdracht
gebouwd wordt — en wie hem van buiten leest, leest hem zonder de app eromheen.
Drie dingen die binnen de app niet opvallen en erbuiten misleiden:

- Blok 5 voedt met opzet 300 °C en 200 °C in om te zien of laag 1 ze
  tegenhoudt. `validateAndSmooth()` schrijft ze ook wég, en die regels staan bij
  élke run in de tabel — `Koelwater temp: 300°C buiten fysiek bereik` op een
  auto die 91–93 °C loopt. `_zonderSporen()` is hier al voor gebouwd en zet de
  tellers netjes terug, maar zijn markering gaat via `log(..., 'info')` en
  `log()` stuurt alleen `err` en outlier-achtige regels door. **De markering
  blijft dus op het toestel en de vervalsing reist.** De aanname in het
  commentaar boven `_zonderSporen` — *de logregels mogen blijven staan, er staat
  een markering omheen* — geldt voor de app-log en niet voor de logtabel.
- Elke gebeurtenis bij een harde limiet levert twee rijen op: één uit de
  expliciete `logToSheets('outlier', …)` en één doordat `log()` de `⚠`-regel
  óók doorstuurt. Elke telling over de tabel telt dubbel.
- `AT_KOLOMMEN` kent `RecordType`, `SessionId`, `Adapter` en `Model`, maar
  alleen `_liveSchrijf()` in de testrun geeft ze mee. Alles wat de app zelf
  logt komt dus binnen zonder sessienummer: **61 rijen in drie dagen**,
  waaronder de verbindingsregels en de uitschieters van de rit zelf. De
  conclusies van de testrun en het bewijs eronder zijn daardoor niet aan elkaar
  te knopen. Dat `Adapter` leegstaat terwijl de adapter dé variabele is in #217
  en #254, is daarvan het duurste voorbeeld: welke adapter erin zat moest uit
  een tekstregel van blok 12 gevist worden.

**De vorm die deze twee delen, en die hier vaker terugkomt.** Geen van beide
geeft een fout. Er verdwijnt bewijs, of er komt bewijs bij dat er niet hoort, en
in allebei de gevallen blijft het verslag er even stellig uitzien. Dat is
dezelfde vorm als #29, als de app-log die tot #72 stil afkapte, en als de twee
lijsten die `PIDLANE-WERK.md` de kop kostten. **Een bron die stil iets anders
oplevert dan hij belooft, is hier de duurste fout die er is** — want elke
conclusie erboven blijft kloppen op papier.

### De lus liep rond, en toen was de bewaker zelf de rode regel (18-09-2026)

Twee runs op één rit — `2026-09-18-1947` en `2026-09-18-1953`, versie 7.8 op
productie, MX+ aan boord. De opdracht uit Airtable kwam binnen, werd gemeten,
en de uitslagen stonden binnen de minuut in de logtabel. De lus van #241 werkt
dus niet alleen in principe maar in de praktijk, en dit is de eerste rit die
er een besluit uit oplevert: de boordspanning zakte in tien minuten niet onder
12,24 V en bewoog dertien keer, dus die meting is echt.

Daaronder zaten drie dingen die het naar buiten brengen waard zijn.

**1. De proef die het scherm tegen het verslag legt, heeft nog nooit gedraaid.**
Blok 5 meldde in beide runs dezelfde en enige FOUT: `PLMeetkamer.issuebaan is
not a function`. De functie die de issuebaan aflevert heet `ronde()` en geeft
bovendien geen array terug maar `{ deze, bewaking, delen }`. De helft van de
proef die wél draaide — de meterbalken naast de geboekte uitslagen — was groen;
alles daarachter is nooit uitgevoerd.

Dat is pijnlijker dan een tikfout, want dit ís de bewaker van de ontwerpregel
die drie alinea's hieronder staat: *het scherm meet zelf niets, en loopt het
uit de pas met het verslag, dan is dat een FOUT met de naam erbij.* De reden
dat die regel er staat, is dat een scherm dat groen wijst waar het verslag
rood zegt je laat stoppen met het verslag lezen. Precies dat is nu niet
bewaakt.

**En de tweede helft is waaróm niets het ving.** `node --check` ziet een
methode die niet bestaat niet: het is geldige syntax. `test-meetkamer.js`
toetst de afleiding, `bproef-meetkamer.js` toetst dat het paneel in
`index.html` hangt — geen van beide roept de blok-5-proef zelf aan. `PROEVEN_B5`
is sinds 6.6 een lijst met functies, en er is niets dat die functies droog laat
lopen tegen een geladen app. Een browserproef die elke `proef` aanroept en
alleen op `is not a function` let, zou deze hele klasse in vijftien seconden
vangen in plaats van in een rit. Dat is dezelfde vorm als
`test-healthgate.js`: groen op iets dat de app niet heeft.

**2. De waakronde stond aan en boekte tien minuten lang niets.** `PLWaak.actief()`
gaf true, en de historie was in beide runs leeg — ook zes minuten na de eerste.
`boekHistorie()` wordt op precies één plek aangeroepen: ná een gelukte lezing,
binnen `werk()`. Daarvóór staan twee uitgangen die zonder één lezing
terugkeren, `busDrukt()` en `bezet`. Bij een gemiddelde busbezetting van 93%
is de eerste plausibel de hele rit waar geweest.

Het gedrag klopt dan met het ontwerp — nooit voordringen is de goede regel
(#115) — maar **nergens blijkt dat het gebeurt.** `_rust` staat op `'druk'` en
komt niet uit de module naar buiten; het waakvenster toont hem niet. Voor de
lezer is "de waakronde meet niets omdat de bus vol staat" niet te onderscheiden
van "de waakronde is stuk", en dat is dezelfde soort stilte als een lege
`catch`. Een teller per reden maakt er een meting van.

**3. Drie aanvragers vullen ook de goede adapter.** 93% gemiddelde bezetting,
een mediane responstijd van 224 ms met een uitschieter naar 25,4 seconden, een
foutgraad die op 100% piekt, één meetgat van 95 s en twee herverbindingen — op
de MX+, niet op de kloon. Het meetgat viel buiten elke achtergrondperiode, dus
het onderscheid dat #133 heeft ingebouwd doet hier precies zijn werk: de lus
liep (104 tikken, nul loopgaten) en er kwam tóch niets binnen.

De aanwijzing die daaronder ligt: 3,3 verzoeken/s bij 98% bezetting en
stilstand is veel bezetting voor weinig verkeer. Bestaat die bezetting vooral
uit wachten op eigen antwoorden, dan zit de knop die dit oplost in het tempo of
de groepsgrootte en niet in de adapter. Wat dat zou uitwijzen bestaat nog niet:
dezelfde rit met één aanvrager ernaast. De vierde aanvrager (caravan-tracker)
stond niet aan, dus het cijfer waar #15 over ging is nog steeds niet gemeten.

**Wat de opdracht zelf verkeerd vroeg, en dat telt als bevinding over de lus.**
Er stond alleen `0142 min` in. Daarmee is niet te zien of de dynamo überhaupt
laadt: een laadspanning van 13,5–14,5 V zou als `max` zichtbaar zijn en stond
nergens. Een auto met i-stop laat de spanning bewust naar ~12,3 V zakken en
laadt in stoten, dus uit `min` alleen volgt geen van beide conclusies. De rit
liep bovendien op de MX+ terwijl #217 over de kloon gaat — het is een
nulmeting en geen antwoord. Dat een opdracht op deze manier naast zijn eigen
vraag kan grijpen, is de kant van de lus die nog niets bewaakt: `keur()`
controleert de vorm, niet of het gevraagde de vraag beantwoordt.

### De lus werkte maar was onzichtbaar, en dat kostte een rit (#246, 18-09-2026)

Sinds #241 en #235 loopt er een lus: een meetopdracht komt als DATA uit
Airtable binnen, de rit meet hem, de uitslagen gaan met naam en al terug de
logtabel in, en daarbuiten wordt dat gelezen. Op 18-09 kwam die lus voor het
eerst helemaal rond — run `2026-09-18-0807`, opdracht "Boordspanning tijdens
de rit" (#217), drie proeven gemeten, drie uitslagen terug in de tabel.

**En toch leverde die rit geen antwoord op.** De auto stond stil: `010D max =
0`, terwijl de opdracht 20–200 km/u verwachtte. Blok 5 meldde dat keurig als
FOUT — ná afloop, tussen 130 andere regels, in een verslag dat op een telefoon
gelezen wordt.

De opdracht *wist* dat al tijdens de rit. `PLRit.per()` had na de eerste tik al
`010D max = 0` staan en `PLOpdracht.meet()` kon daar op elk moment een oordeel
over geven. Er was alleen niets dat het lét zien. Wie de testrun opende kreeg
een muur van knoppen en daaronder een platte regenlijst.

**Wat daarop gebouwd is.** `pidlane-meetkamer.js` tekent bovenin het
testrunscherm vier stations — opdracht binnen, de rit meet, naar Airtable,
Claude leest — plus een balk per proef en een baan met de issues waar de rit
aan werkt.

**De ontwerpregel die dit stuurt, en waarom hij hier hard is.** Het scherm
meet zelf niets. Geen eigen bandlogica, geen eigen telling, geen eigen lijst
issues. De balk en de FOUT-regel in het verslag komen uit dezelfde aanroep van
`PLOpdracht.meet()`; de issuebaan wordt afgeleid uit `PROEVEN_B5` en de
opdracht, gekoppeld op de naam waarmee blok 5 boekt.

Dat is geen netheid. Een scherm met een eigen kopie van het oordeel loopt uit
de pas met het oordeel zelf, en wijst dan groen aan waar het verslag rood
zegt — en dan stop je met het verslag lezen. Dat is dezelfde vorm als
`test-healthgate.js` (maanden groen op een functie die de app niet had) en als
de twee lijsten van `PIDLANE-WERK.md`, maar dan op de plek waar je kijkt.
Blok 5 legt de twee daarom elke run naast elkaar: lopen ze uit elkaar, dan is
dat een FOUT met de naam van de proef erbij.

**Twee dingen die het bouwen zelf opleverde.**

1. `PLOpdracht.meet()` gaf alleen `staat` en `detail` terug. Het scherm had de
   getallen nodig en die stonden alleen in de detailtekst — terugparsen zou een
   tweede plek met dezelfde betekenis zijn. De uitslag draagt nu ook `waarde`,
   `lo`, `hi` en `n`, op élk pad, ook het niet-gemeten pad. Daar is `waarde`
   null en niet 0, want een scherm dat dat verschil moet raden vult het zelf in.
2. `Number(null)` is nul. Daardoor werd een opdracht zonder band stil een band
   van 0 tot 0, en stond de meting keurig in het midden van iets dat niet
   bestond. Gevonden door `test-meetkamer.js` voordat het een rit kostte — dit
   is precies de stille fout waar zo'n toets voor bedoeld is.

**Twee toetsen kwamen door `plmutate.sh` heen**, en beide klopten wel maar
bewezen niets. De blok-14-regel in de issuebaan-toets droeg een naam die toch
al niet in de lijst stond, dus de blokfilter kon niet blijken; en de FOUT stond
als laatste in de volgordetoets, waardoor "de laatste wint" en "de zwaarste
wint" hetzelfde antwoord gaven. Dat is de vraag uit CLAUDE.md die elke toets
moet doorstaan: *welke fout zou hier rood worden, en welke glipt erdoor?*

**De eerste versie was onleesbaar, en dat is de leerzaamste helft.** Hij zette
vier even grote tegels naast elkaar en daaronder élk issue dat blok 5 dekt:
43 chips, waaronder `§11`, `§21`, `§4`, `§7` en `§8` — hoofdstukken uit dit
document, geen issues. Het scherm toonde *wat blok 5 allemaal dekt* in plaats
van *waar deze rit over gaat*.

Dat is geen opmaakfout maar een denkfout, en hij heeft een vorm die hier vaker
terugkomt: **alles even zwaar tonen is hetzelfde als niets tonen.** Vier
gelijkwaardige kaarten geven geen rangorde, dus je leest ze geen van alle. De
werkregel die eruit volgt: *rustig als er niets aan de hand is, luid als er wél
iets is.* Eén ding is groot — de vraag die deze rit moet beantwoorden — en de
rest krimpt tot het iets te melden heeft. De lus is vier stipjes zolang hij
loopt en wordt pas een blok zodra de terugweg stukgaat.

**Waar "deze ronde" vandaan komt, en waarom niet uit `CAMPAGNE`.** De issues op
het scherm zijn afgeleid uit twee bronnen die allebei al de waarheid zijn: de
proeven van de Airtable-opdracht, en de issues waar blok 5 déze run werkelijk
iets over meldde. Groen uit de vaste lijst komt er niet bij — een proef die het
gewoon doet is geen nieuws. De andere veertig worden geteld, niet opgesomd.

`CAMPAGNE` lag voor de hand: daar staat al "wat één run deze ronde moet
sluiten" (#217, #212, #64). Maar die lijst wordt met de hand bijgehouden, en
dat is precies de vorm die `PIDLANE-WERK.md` en dit hoofdstuk de kop kostte.
Afgeleid is smaller maar altijd waar.

**`§`-verwijzingen horen niet in het `issue`-veld.** Vijf van de 54 entries in
`PROEVEN_B5` dragen een hoofdstuk in plaats van een issuenummer. De meetkamer
filtert daarop (`/^#\d+$/`) en telt ze apart als hoofdstukcontroles. Dat is een
pleister: het veld heet `issue` en draagt twee soorten verwijzingen. Rechtzetten
is een mechanische wijziging over 54 regels en hoort in een eigen commit — een
issue waard, geen sluipwerk in deze PR.

**Een hernoeming brak de proef, en dat kostte een run (18-09-2026).** Bij de
herbouw is `PLMeetkamer.issuebaan()` hernoemd naar `ronde()`. De aanroep in de
blok-5-proef van `pidlane-testrun.js` ging niet mee. Geen enkele poort ving
het: node kent `PLMeetkamer` niet, `plcheck.sh` doet `node --check` en een
aanroep van een niet-bestaande functie is geldige syntax, en de browserproef
draait blok 5 niet.

De eerste die het merkte was de proef zelf, op productie, in run
`2026-09-18-1953`: *"PLMeetkamer.issuebaan is not a function"*. Het systeem
werkte dus — maar een ronde te laat, en ten koste van een rit.

Twee dingen zijn daarop veranderd. `test-meetkamer.js` leest nu de aanroepen
`PLMeetkamer.x` uit de bron van de testrun en legt ze naast de echt geladen
module; ontbreekt er één, dan is dat rood vóór de commit. En de les erboven:
**een hernoeming is mechanisch werk en hoort in een eigen commit waarin je alle
aanroepers langsloopt** — precies wat CLAUDE.md al zegt over mechanisch versus
inhoudelijk, en wat hier in één beweging door elkaar liep.

**Een meetgat buiten de achtergrondperiode is niet automatisch de adapter.**
Blok 14 meldde op 18-09 dat twee van de drie meetgaten buiten elke
achtergrondperiode vielen, en de tekst eronder wijst dan naar de adapter of de
bus. Dat klopt alleen als de achtergrondperiodes compleet zijn, en dat zijn ze
niet: de markering is handwerk. In de rit van 18-09 18:32 was er wél
weggeschakeld maar de markering vergeten, en dan ziet blok 14 een gat zonder
te weten waaróm. De conclusie "dat is de adapter" is daarmee geen bevinding
maar een aanname — de meting kan het verschil niet maken zonder die markering.

**Wat dit niet oplost.** Het scherm toont wat de app meet, niet wat de auto
doet. Dat `010D` op nul staat kan ook een adapter zijn die de snelheid niet
levert; de meetkamer zegt alleen dát de meting buiten de band valt, en dat is
precies zover als de gegevens reiken.

### De labelpoort keek naar de verkeerde testrun (#238, 17-09-2026)

Een PR die rood stond is die middag automatisch samengevoegd, en dus
gedeployd. Niet doordat een poort ontbrak — de poort stond er en stelde de
verkeerde vraag.

Op elke commit van een tak met een open PR staan **twee** afgeronde
Tests-runs, en ze toetsen niet hetzelfde:

| run | event | wat hij toetst |
|---|---|---|
| push-run | `push` | de tak zoals hij is |
| PR-run | `pull_request` | de tak **samengevoegd met `main`** |

Wat er live gaat is het tweede. De labelroute in `automerge.yml` haalde alle
runs op die commit op en vroeg `some(r => r.conclusion === 'success')` — dus
één groene run volstond, ongeacht welke. Op commit `6b0dace` van PR #235 stond
push-run [35251097932](https://github.com/NewspeedyNL/PidLane/actions/runs/35251097932)
groen en PR-run [35251158093](https://github.com/NewspeedyNL/PidLane/actions/runs/35251158093)
rood, ook na een re-run. Om 17:26:49 voegde de bot samen. De poort die het
samenvoegresultaat moet bewaken ging open op een run die dat resultaat nooit
gezien heeft.

**Dat de rode run zelf een wankele proef was (#236) is geen verzachting.** De
poort wist dat niet en kon het niet weten; hij kreeg toevallig gelijk. Was de
rode run een echte fout geweest, dan stond die fout nu bij de klant — er zit
niemand tussen de merge en de deploy.

**Waarom alleen de labelroute.** De andere ingang stelde de eis al: bij
`workflow_run` filtert de job-conditie op `workflow_run.event ==
'pull_request'`. De labelroute is er op 03-09 bij gekomen omdat het label
zetten ná een groene run anders niets deed, en die route kreeg de filterregel
niet mee. Twee ingangen naar dezelfde poort, waarvan er één de eis kende — dat
is de vorm waar dit soort gaten in zitten.

**De reparatie zit in `automerge-besluit.js`, niet in de YAML**, en dat is de
regel uit CLAUDE.md die precies dit geval dekt: een besluit in een inline
script merk je pas als er iets verkeerds live staat. `testsGroenUitRuns()`
krijgt de ruwe runlijst en beantwoordt drie dingen:

* alleen `pull_request`-runs mogen antwoorden — een push-run en een
  `workflow_dispatch`-run toetsen de tak los;
* ze moeten **allemaal** groen zijn. `some` was ook binnen de PR-runs de
  verkeerde vraag: één groene run naast een rode betekent niet dat het goed is;
* geen enkele afgeronde PR-run → `null`, en dat telt als niet groen. Een tak
  met alleen een push-run glipt er dus niet langs de andere kant doorheen.

Nagemeten met vier mutaties in `plmutate.sh`, waaronder de fout zelf en de
variant die het oordeel terugzet in de YAML — die laatste is de gevaarlijkste,
want dan staat `testsGroenUitRuns()` er getoetst bij terwijl niemand hem nog
iets vraagt. Dat is de vorm van `test-healthgate.js`.

**Wat dit níét repareert.** De andere bevindingen van #238 staan er nog: er
draait geen Tests-run op `main` na een automerge, `main` is niet beschermd,
Cloudflare bouwt op elke tak, en het bijwerken van een achterstand is handwerk.
Die wachten op hun beurt in dat issue.

### Een tak rijden zonder deploy: de preview-bron en zijn banner (#242, 17-09-2026)

De app is een WebView op `app.pidlane.nl` en haalt zijn code élke start op
afstand. Dat is comfortabel — de meeste rondes hebben geen nieuwe APK nodig —
maar het heeft een keerzijde die pas opvalt als je een vraag hebt die alleen in
de auto te beantwoorden is: een nieuwe proef is pas te rijden als hij op `main`
staat, en elke push naar `main` is een deploy naar 100% van het verkeer. De
vraag stellen kost dus een deploy.

Cloudflare zet voor een niet-productietak een eigen preview-adres neer. Daar
draait dezelfde app met de code van die tak — een tak die de volledige gate
heeft gehad (`plcheck.sh`, `plmutate.sh`, de browserproeven), alleen niet de
merge. Er komt met deze module dus **geen tweede deploy-route bij**: er wordt
alleen ergens anders naartoe genavigeerd.

**De banner is het punt, niet de knop.** Een preview ziet er precies hetzelfde
uit als de live-app. Dat is een uitstekende manier om een rit weg te gooien: je
meet een uur, je leest het verslag, en dan pas blijkt dat je op de verkeerde
code zat. Dat is op 26-08 gebeurd met een versienummer — het toestel draaide
4.8 terwijl de vraag over 4.9 ging — en dat is de reden dat de versie sindsdien
op het inlogscherm staat. Hetzelfde geldt voor de bron, en daarom:

* zodra `location.origin` niet de productiebron is, staat er een oranje balk
  bovenin met het adres erbij, de hele sessie, niet weg te klikken;
* hij **verschuift de opmaak niet**, en dat is gemeten. De eerste versie zette
  `body.paddingTop` zodat de app eronder schoof; `bproef-schermranden.js` werd
  daar meteen rood van — het werkscherm eindigde 46px (M), 41px (S) en 52px (L)
  áchter de navigatiebalk, precies de bevinding van #192 maar dan veroorzaakt
  door de banner zelf. Een preview bestaat om te meten hoe de app zich
  gedraagt; legt de banner er een eigen schermbug bovenop, dan meet je de
  banner. Hij ligt er dus overheen en dekt een strook van de bovenbalk af. Dat
  is de prijs, en die is bewust betaald;
* de testrun zet de bron in zijn startregel en dus in de live-log. Zonder die
  regel is een verslag van een preview niet van een verslag van productie te
  onderscheiden, en dat is precies wat deze module moet voorkomen.

**Wat als productie telt, is één adres en niets dat erop lijkt.** De
vergelijking is exact. `https://app.pidlane.nl.iets-anders`, `http://` in
plaats van `https://`, een poortnummer erachter: allemaal preview, allemaal
banner. Een soepele vergelijking laat de banner weg op precies het moment dat
hij nodig is, en dat is erger dan geen banner.

**Wat er uit de Config als adres geaccepteerd wordt.** `bron_preview` wordt een
navigatie, dus daar geldt dezelfde strengheid: alleen een volledig
https-adres. `javascript:`, `data:`, een kale hostnaam of een halve URL worden
genegeerd met een melding — niet uitgevoerd.

**Wie er mag wisselen.** Een beheerder, en alleen als er een adres in de Config
staat: de aanwezigheid van dat adres ÍS de schakelaar, en dat scheelt een
tweede vlag die hetzelfde zegt. Eén uitzondering, met opzet: de weg terug is er
altijd. Zit je op een preview, dan mag je terug ook als het veld intussen leeg
is — anders strand je op een tak zodra iemand de Config opruimt.

**Voor de APK is er één regel bijgekomen.** `capacitor.config.json` krijgt
`server.allowNavigation` met `app.pidlane.nl` en `*.workers.dev`. Zonder die
lijst opent Capacitor een ander adres in de systeembrowser in plaats van in de
app zelf, en dan draait de preview buiten de schil — zonder Bluetooth, en dus
zonder meting.
### De weg terug: een meetopdracht als data, en geen script (#241, 17-09-2026)

Sinds #235 schrijft de testrun tijdens de rit naar de logtabel, en die tabel is
van buiten de app te lezen. Daarmee is er één kant van een lus: meting eruit.
De vraag was hoe de andere kant eruit moet zien — hoe komt een VOLGENDE meting
de app in zonder dat daar een deploy tussen zit?

**Het voorstel was een script uit Airtable, en dat is afgewezen.** Niet omdat
het niet kan: de app is een WebView op `app.pidlane.nl` en laadt zijn code élke
start op afstand, en `plHardReload()` haalt elk bestand opnieuw op. Een script
uit een tabel laden is technisch een kleine stap. Maar het is een **tweede
deploy-route zonder poort**: langs `plcheck.sh`, langs `plmutate.sh`, langs de
browserproeven en langs het label `klaar` — precies de rem die #238 diezelfde
dag beschreef. En zo'n script draait met alle rechten van de pagina: het
klanttegoed, de sessie, het zout onder het VIN-pseudoniem.

**Wat er werkelijk verstuurd moet worden is ook geen code.** Het is een
opdracht: meet deze sensoren, zo lang, vraag dit aan de bestuurder, en meld het
als deze waarde buiten die band valt. Dat is data. De uitvoering staat in de
app en is door de poort gegaan. Dezelfde scheiding als bij de meetdienst en bij
PiP: de ene kant levert feiten of opdrachten, de andere kant oordeelt en voert
uit, en de grens ertussen is toetsbaar zonder toestel.

**Wat een opdracht wél kan.** Sensoren aanzetten, een duur en een tempo
voorstellen, vragen stellen die als tekst in het verslag komen, en proeven van
de vorm *"PID X, maat Y, verwacht tussen A en B"*. De maten zijn precies wat
`PLRit.per()` bijhoudt — min, max, laatst, aantal, veranderingen — en met opzet
niet meer: een `gemiddelde` aanbieden dat de ritwaarnemer niet bijhoudt zou
dezelfde fout zijn als de verzonnen tabel in `test-waakronde.js`.

**Wat hij níét kan:** code laten draaien, een endpoint aanroepen, een scherm
bouwen of iets naar de ECU schrijven. Dat is de hele lijst, en hij is met opzet
kort.

**De keurder is de grens, en hij sluit bij twijfel.** `keur()` in
`pidlane-opdracht.js` werkt met een witte lijst: een sleutel die deze app niet
kent is een AFWIJZING en geen waarschuwing. Want zo'n sleutel betekent dat de
schrijver iets bedoelde wat hier niet gebeurt, en dan is doorgaan met de rest
een meting die iets anders doet dan er staat. Een opdracht wordt in zijn geheel
afgewezen of in zijn geheel uitgevoerd — half is hier het gevaarlijkst.

**De Worker keurt niet.** `/airtable/opdracht` haalt de actieve rij op, kapt af
op 8 KB en geeft de tekst door. Twee keurders die hetzelfde zouden moeten
vinden lopen uit de pas, en dan is de vraag welke van de twee klopt. De
groottegrens staat er wél, en die staat er twee keer met opzet: hier omdat een
tekst van een megabyte anders eerst een telefoon in gaat.

**Wat er stil mis kan gaan, en daarom apart getoetst is.** Een afgekeurde
opdracht mag niet terugvallen op de vorige. Doet hij dat wel, dan meet de rit
iets anders dan er in de tabel staat en is dat verschil van buiten onzichtbaar
— je leest een verslag dat klopt bij een opdracht die je niet meer hebt.
`bproef-opdracht.js` toetst precies dat in de draaiende app.

**En de terugweg is rond.** Elke uitslag van een opdracht-proef gaat met de
naam van de opdracht de live-log in. Wie de tabel leest ziet dus niet alleen
dát er gemeten is maar ook welke opdracht dat deed — zonder die koppeling staan
er straks uitslagen in de logtabel waarvan niemand meer weet bij welke vraag ze
hoorden.

**Uitzetten:** `feat_opdracht` in de Config (Airtable → beheer.html). Uit
betekent dat er geen verzoek de deur uitgaat en de testrun draait zoals hij in
de build staat.


### Zichtbaarheid is de trekker, en daarom staat er nu een klein venster (#228, 17-09-2026)

Op 11-09 stond vast dát de meetlus stilvalt als de app weg is, en dat het
app-proces ondertussen gewoon doortikt (310 native slagen over 310 s). Wat níét
vaststond was **waaróm** de WebView stilviel: het procesbeheer van het toestel,
of de zichtbaarheid van de pagina. Die twee vragen om een andere oplossing —
een native meetlus tegenover picture-in-picture — en het verschil was met
redeneren niet te halen.

**De split-screenproef van 17-09 haalt ze uit elkaar.** In split-screen is de
WebView zichtbaar en staat de app niet vooraan; op de achtergrond is hij
verborgen en staat de app niet vooraan. Eén verschil:

| toestand | uitkomst |
|---|---|
| achtergrond (11-09, drie metingen) | stil na 59, 59 en 60 s; daarna 18, 251 en 426 s niets |
| split-screen (17-09, SM-S947B, Android 16, build 452) | **99 s, nul onderbrekingen, grootste gat 0 s** |

De controlevraag viel de goede kant op: `PLAchtergrond` meldde geen enkele
verborgen periode, dus Android noemde de pagina in split-screen werkelijk
zichtbaar. Daarmee is **zichtbaarheid de trekker** en is picture-in-picture
geen gok meer maar de kandidaat die past.

**Het voorbehoud hoort erbij en is niet weggewerkt.** 99 seconden is voorbij de
drempel van ~60 s, maar de tegenhanger van 11-09 was 251 s stilte over 310 s
afwezigheid. Eén meting op één toestel. Een herhaling op vijf minuten maakt het
onweerspreekbaar; tot die er is, is dit een sterke aanwijzing en geen bewijs.

**Wat er gebouwd is, en waar de grens ligt.** Android laat PiP alleen aanzetten
zolang de activiteit nog vooraan staat — in de praktijk vanuit
`onUserLeaveHint()`. Vanuit JavaScript is dat moment niet te halen:
`visibilitychange` komt ná de wissel en dan weigert het systeem. Daarom is het
besluit gescheiden van de uitvoering, precies zoals bij de meetdienst (#18):

* `pidlane-pip.js` rekent uit óf PiP nu gewenst is en zet die uitkomst als vlag
  in de native kant. Vijf oorzaken, elk met een eigen sleutel: uitgezet,
  geen native schil, geen adapter, demo, geen sensoren. Dat onderscheid is geen
  versiering — "PiP staat niet aan" zonder reden stuurt de volgende naar het
  verkeerde onderzoek, en dat is precies hoe #18 anderhalve week de verkeerde
  kant op keek.
* `native/PLPip.java` leest die vlag op het enige moment dat het mag, en
  interpreteert verder niets.
* Het kleine venster is ongeveer 240×135 dp. De gewone Live-weergave past daar
  niet in, dus er is een kale weergave: drie waarden en een hartslagstip. Die
  stip hangt aan `updPID()` en niet aan een eigen klok — een venster dat "vers"
  blijft staan terwijl er niets binnenkomt zou precies de vraag verbergen waar
  dit issue over gaat.

**De uitzetknop is een eis en geen extraatje.** `feat_pip` in de Config
(Airtable → beheer.html) zet de functie uit zonder nieuwe build. De reden staat
in #228 zelf: het gebruiksgeval ís de navigatie op het scherm, en een venster
dat daar bovenop komt te staan kan in de weg zitten. Die poort valt vóór alle
andere, zodat "uitgezet" ook "uitgezet" heet en niet toevallig "geen native
schil".

**Twee dingen die in het manifest moeten en stil kunnen verdwijnen.** Zonder
`android:supportsPictureInPicture` weigert het systeem het venster zonder
uitleg. Zonder `screenSize|smallestScreenSize|screenLayout|orientation` in
`configChanges` **herstart** Android de activiteit bij de wissel naar PiP — en
dan begint de app opnieuw op, verbreekt de socket en is de meting juist weg.
De injectiestap controleert wat erin gaat, de bundelpoort leest terug wat er
na de manifest-merge uitkomt.

**Wat hier niet getoetst is.** Het venster zelf. Er staat geen Android in CI:
`test-pip.js` toetst het besluit en de vlag, `bproef-pip.js` de koppeling in de
draaiende app en de weg terug uit de PiP-weergave, `test-nativeschil.js` de
koppeling tussen module, plugin, workflow en manifest. Of het venster
werkelijk opkomt en of de lus er werkelijk in doorloopt is een vraag voor de
eerste rit met deze APK — en het bezwaar uit #228 (het venster staat over de
kaart) is een ontwerpvraag die een mens moet beantwoorden, geen meting.


### De live-log was opgeleverd en kwam nooit aan (#235, 17-09-2026)

Het live-pad van de testrun is op 17-09 om 17:26 samengevoegd: elke bevinding
en elk blok gaat tijdens de rit naar de Airtable-logtabel, zodat je onderweg
kunt meekijken zonder te stoppen en te lezen. Diezelfde avond is aan de ándere
kant van de lijn gekeken wat daar binnenkwam, en dat is de reden dat dit kopje
bestaat:

| vraag | antwoord |
|---|---|
| regels in de logtabel | 722 |
| daarvan met een `SessionId` (dus van een testrun) | **0** |
| daarvan met "blok" in het bericht | **0** |
| gewone regels diezelfde avond | ja — "Data stabiel · pidCount=17" om 18:44 |

Het kanaal deed het dus wél, en de testrun kwam er niet doorheen. Wat er
precies misging is van hieruit niet vast te stellen — en dát is de bevinding.

**Waarom het onzichtbaar was.** `flushAirtable()` meldde een mislukte batch met
`console.warn`, op een telefoon, tijdens een rit. Naar de aanroeper ging er
niets terug: geen uitzondering, geen retourwaarde. Wie de tabel leeg zag kon
niet weten of er niets gemeten was of niets aangekomen, en dat zijn twee heel
verschillende dingen. Dit is de vorm van §19 — een fout die niemand ziet blijft
staan — nu op de plek waar het verslag van een rit vandaan moet komen.

**Wat er tegen gedaan is.** `flushAirtable()` legt de uitkomst van elke poging
vast (`_atNoteer`), en `plLiveLogStatus()` geeft die uitkomst terug als kopie.
Blok 5 heeft er een proef bij die een regel in de buffer zet, de verzending
afdwingt en vraagt wat de Worker antwoordde. Drie uitkomsten, en het verschil
ertussen is het punt:

* **ok** — de Worker nam de regels aan. Dat is bewijs dat de lijn er is en
  niet dat de regel in de tabel staat: een onbekende veldnaam geeft een 422
  van Airtable zelf, en die zie je pas dáár. De uitslag zegt dat er ook bij.
* **LET OP** — er is geen logadres ingesteld, of de Worker weigerde met 401/403.
  Dat is een ontbrekende voorwaarde en geen kapot kanaal; een proef die daarop
  rood staat wordt binnen twee ritten genegeerd.
* **FOUT** — er kwam een echte weigering terug, het netwerk was weg, of er werd
  binnen vijf seconden helemaal niets verstuurd.

**Wat deze proef niet doet.** Hij leest de tabel niet terug. Dat zou een tweede
verbinding vragen vanaf een telefoon in een auto, en het antwoord op "staat het
er echt in" is goedkoper aan de andere kant te halen — zoals hier ook gebeurd
is. Wat hij wél waarmaakt is de vraag die tijdens een rit telt: gaat er iets
weg, en wat kwam daarop terug.

**Nagemeten.** `test-livelog.js` voert de echte `flushAirtable()` en de echte
blok 5-entry uit (geen kopie) over acht mutaties in `plmutate.sh`: van "een
geslaagde verzending laat geen spoor na" tot "een 422 wordt als geslaagd
vastgelegd". Wat niet nagemeten is: of de tabel de velden van een testrun
accepteert. Dat blijkt uit de eerste rit die deze proef groen ziet — en als
het misgaat, staat het er nu bij.


### Een stille catch in een proef maakte een timingfout onherkenbaar (#236, 17-09-2026)

`bproef-contrast.js` stond twee keer rood in CI op een PR die geen thema, geen
CSS en geen tabbladen raakte. Het uitsluiten was deze keer ongewoon hard, en
dat is wat het geval interessant maakt:

| waar | uitkomst |
|---|---|
| lokaal, vier runs achter elkaar | 4x groen |
| lokaal op de basis | groen |
| CI push-run op **dezelfde commit** | groen |
| CI PR-run op dezelfde commit | 2x rood |
| `refs/pull/N/merge` naast die tak | `git diff` leeg |

Zelfde bestanden, andere uitkomst. Geen codewijziging dus, maar een toestand.

**De keten.** `#pidViewSwitch` — de rij met weergaveknoppen waar
`.pidview-btn.waak` in zit — staat in `index.html` op `display:none`. Eén plek
zet hem aan, `renderGauges()`, en alleen zolang `activePIDs` gevuld is. De
proef vult die selectie zelf in zijn opzet; blok 3 draait seconden later. Wist
de app-boot in de tussentijd alsnog de selectie, dan verbergt `renderGauges()`
de rij weer en is de knop waarop blok 3 zijn fout zet onzichtbaar.

Wat je dan krijgt is geen lege uitslag maar een **misleidende**: de ingespoten
kleur doet niets, er blijven drie zichtbare teksten over in `#appGrid` — de
tabbladlabels — en die vallen in het lichte thema op contrast om. De melding
ging dus over contrast terwijl het over zichtbaarheid ging.

**Waarom niemand het zag.** Er stond een controle die dit had moeten vangen:
*"er staan tegels om aan te meten"*. Die gebruikt `querySelectorAll`, en die
vindt een element ook als zijn container verborgen is. In de rode run stond
dat vinkje gewoon groen. `offsetParent === null` is de vraag die gesteld moest
worden en die er niet stond.

**En de oorzaak eronder was een stille catch — in het gereedschap zelf.** De
opzet deed drie keer `try{ ... }catch(e){}`: de tabwissel, het vullen van
`activePIDs`, en het zetten van de waarden. Mislukte er één, dan ging de proef
door en mat hij een scherm dat niet stond zoals hij dacht. Dat is dezelfde
regel als §19 (626 stille catches), maar dan op de plek waar je hem het minst
verwacht: **een proef die zijn eigen voorwaarden stilletjes laat mislukken,
meet iets anders dan hij zegt te meten, en meldt dat als een bevinding over de
app.** Het kostte een uur om die melding te ontrafelen.

De reparatie is dan ook tweeledig en niet "beter wachten": de opzet geeft nu
een reden terug in plaats van te zwijgen, en blok 3 controleert zijn eigen
voorwaarde vóór hij meet. Blok 4 bouwt de CI-situatie opzettelijk na — rij
verborgen, en dan moet blijken dat de ingespoten fout niets meer verandert.
Dat is de tegenproef op de poort; zonder die zou de poort alleen maar groen
kúnnen staan.

**Wat dit niet oplost.** In CI faalden drie tabbladlabels in het lichte thema
op contrast; lokaal zijn dat er nul. Dat verschil is niet nagemeten en blijft
staan: blok 2 meet het lichte thema met opzet niet, omdat dat thema nog niet
af is (#141). De poort zorgt er alleen voor dat die drie niet meer als
andermans foutmelding naar buiten komen.

### Drie kandidaten voor de bevroren WebView vielen af achter een bureau (#228, 17-09-2026)

De meetdienst van 11-09 heeft de eerste helft van #18 beslist: het app-proces
leeft, 310 native slagen over 310 seconden. De tweede helft bleef staan — de
WebView valt stil na **59, 59 en 60 s**, drie metingen, één getal, ongeacht hoe
lang de app wegblijft. #18 is daarna gesloten, en sindsdien zendt de app elke
rit een bevinding uit die naar een gesloten issue wijst. Die helft heeft nu een
eigen nummer.

**Wat er is nagezocht, en wat dat kostte: geen rit.**

| kandidaat | wat de bron zegt |
|---|---|
| de renderer staat op lage prioriteit als hij verborgen is | omgekeerd: de standaard is `RENDERER_PRIORITY_IMPORTANT` **ongeacht zichtbaarheid**, en dat is het maximum. Er is geen knop om hoger te zetten |
| Chromium bevriest de pagina | die functie **raakt WebView niet**, en het getal is 5 minuten en geen 60 seconden |
| Capacitor zet de timers zelf stil | `BridgeActivity.onPause/onStop` roept alleen `bridge.onPause()` aan; nergens `pauseTimers()` of `webView.onPause()` |

Ik had de eerste zelf als hypothese in het issue gezet, met een eenregelige
reparatie erbij. Die regel was een no-op. Dat staat er nu bij, herzien en niet
weggepoetst — de redenering was plausibel en precies daarom is hij het
opschrijven waard.

**Wat overblijft zijn twee richtingen, en één stap kiest ertussen.** De app
zichtbaar houden (picture-in-picture), of de meetlus uit de renderer halen
(native). Het verschil tussen de achtergrond en split-screen is precies één
ding:

| | zichtbaar | vooraan |
|---|---|---|
| achtergrond | nee | nee |
| split-screen | **ja** | nee |

Loopt de lus in split-screen door, dan is zichtbaarheid de trekker en is
picture-in-picture een oplossing in plaats van een gok. Stopt hij alsnog, dan
is het procesbeheer van het toestel en helpt alleen native. De stap
`splitscreen` in de begeleide run (toestelronde, stilstaand, twee minuten)
leest daarvoor twee instrumenten die er al stonden: `PLRit.gaten()` voor de
gaten en `PLAchtergrond.sinds()` voor de controlevraag *meldde Android de
pagina überhaupt als verborgen*. Meldt hij dat wél, dan is split-screen op dit
toestel geen ander geval dan de achtergrond, en dan zegt de stap dat in plaats
van stil de verkeerde conclusie te dragen.

**En hoe anderen het opgelost hebben, want dat scheelt het wiel.** De
achtergrond-geolocatieplugins voor Capacitor beschrijven dezelfde faalvorm —
*posities worden in JavaScript verzameld, JavaScript stopt zodra het OS de
webview opschort, en je houdt een spoor met gaten over* — en kiezen allemaal
dezelfde vorm: een native wachtrij die app-herstarts overleeft, met het
JS-event als aftakking daarop. Niet andersom. AndrOBD, de open-source
referentie in deze categorie, is volledig native met een foreground service van
het type `connectedDevice`; dat type doen wij al precies zo, en het verschil
zit één laag hoger: bij hen woont de meetlus in dezelfde native laag als de
verbinding, bij ons in de renderer.


### Een eigenschap van de auto werd bewaard als eigenschap van de meting (#225, 17-09-2026)

De voorvulling van vanochtend werkt, en liet daarmee zien waar de echte
kwestie zat. `startStopGezien` leeft in `PLAandrijving`, en die stand wordt bij
elke nieuwe verbinding terecht gewist — *"de motor heeft gedraaid" mag geen
feit worden dat een herverbinding overleeft*. Maar er stonden **twee** dingen
in die ene vlag:

| | verandert het? | waar hoort het |
|---|---|---|
| deze auto **heeft** start/stop | nooit | bij de auto |
| start/stop was **actief tijdens deze meting** | elke rit | bij de sessie |

Het eerste werd bewaard alsof het het tweede was, en dus elke sessie
weggegooid. Dat is de reden dat het venster die vraag elke keer opnieuw stelde
— en de vraag zelf zegt het letterlijk, met twee vragen achter één antwoordknop:
*"Zet de motor zichzelf uit bij stilstand, **en** stond dat aan tijdens deze
meting?"*

**Dit patroon stond al drie keer in de repo.** `PLPidLen` (bytelengtes),
`PLPidVorm` (byte-statistiek) en `loadSessions`/`vehicleBaseline` (geleerde
normalen) bewaren alle drie per voertuig, met dezelfde sleutel en met dezelfde
reden in hun eigen commentaar: *anders begint een andere auto met andermans
afwijkingen*. De meetcontext was de vierde van die rij en de enige die niets
onthield — niet omdat dat beter is, maar omdat hij als vragenlijst geboren is
en niet als waarneming.

`pidlane-waarneming.js` is die laag, met één bewoner om te beginnen.

**De asymmetrie staat nu in de API en niet in een regel die je moet onthouden.**
`meld()` kan maar één ding zeggen: *gezien*. Er is geen manier om "gemeten dat
het er niet is" op te schrijven, want die meting bestaat niet. Dat is een
zwaardere vorm dan een vlag met een afspraak eromheen: een vlag met twee
kanten nodigt uit om de stilte als "nee" te lezen, en dat is precies de fout
waar #62 voor bestaat.

**Wie wint bij tegenspraak: het moment.** Een weerlegging corrigeert de
waarnemingen die er op dat moment lagen, niet de toekomst.

| | uitkomst | waarom |
|---|---|---|
| waarneming vóór de weerlegging | weerlegging blijft | dát is wat er weerlegd is |
| waarneming ná de weerlegging | waarneming wint | nieuw bewijs gaat vóór een bewering |

Zonder die volgorderegel krijg je één van twee: een gebruiker die de app niet
kan corrigeren omdat de volgende tik zijn correctie terugzet, of een app die
zich nooit kan herstellen van een foute correctie. Beide zijn erger dan de
regel.

**Wat er níét in zit.** De stabiliteitsvraag hoort hier niet thuis: die gaat
over déze meting en `PLAanlevering` meet hem al fijner dan een mens hem kan
beantwoorden. En de weerlegknop zelf staat er nog niet — `weerleg()` bestaat en
is getoetst, maar het venster gebruikt hem nog niet. Dat is de volgende snee,
en hij hangt aan het besluit in #64 over hoe dat venster eruit gaat zien.

**Wat dit kan kosten, en wat dat tegenhoudt.** Een register onthoudt ook een
fóúte waarneming. Daarom draagt elk feit zijn bewijs (toerental, snelheid,
011F, de bron van "heeft gedraaid"), blijft het moment van de eerste
waarneming staan in plaats van mee te schuiven, en overleeft het bewijs een
weerlegging in `gecorrigeerd` — de vergissing is leerzamer dan de correctie, en
zonder dat bewijs is achteraf niet te zien waar de app naar keek toen hij het
misdeed.

**De schuld die hierbij hoort, genoteerd en niet verstopt.** De sleutel is
dezelfde als die van `PLPidLen`: `vin || merk|model|jaar`, met de VIN ruw in de
opslagsleutel. Op het toestel is dat geen schending van §7 — die gaat over de
uitgaande paden — maar het is de vierde plek waar dat nu staat. Alle vier
tegelijk naar `_vlVinPseudoniem()` verhuizen is mechanisch werk en dus een
eigen commit, en het moment dat het écht gaat tellen is zodra een profiel de
telefoon verlaat. Staat in #225.


### De start/stop-vraag hoeft niet meer blind gesteld te worden (#64, 17-09-2026)

`PL_VOORVRAGEN` stelt vlak vóór een betaalde analyse drie vragen. Twee daarvan
kan alleen een mens beantwoorden — deed de klacht zich voor, zat de adapter
tussendoor los. De derde, start/stop, kon dat tot vandaag ook niet anders, en
dat was de zwakke plek van #64 punt 3: *"het venster staat vlak vóór een
betaalde analyse. Wordt het weggeklikt zonder lezen, dan is het schadelijker
dan geen vraag."*

**Wat er veranderde is niet het venster maar wat de app weet.** Sinds de
aandrijfstatus van 17-09 (`pidlane-aandrijving.js`) is `STARTSTOP` een toestand
die de app zelf herkent: motor stil, auto stil, en de motor heeft deze sessie
aantoonbaar gedraaid. Dat is precies het antwoord op de vraag. De module houdt
die waarneming nu vast in `startStopGezien`, naast de vlag `bewijstHybride` die
er al zo in stond, en `plMeetStartStopVoorstel()` in `pidlane-archief.js` vult
de vraag daarmee voor — met de reden eronder in het venster, zoals
`plMeetStabielVoorstel()` dat al deed.

**Het bewijs is asymmetrisch, en dat is de hele regel.**

| | wat het betekent | hoe hard |
|---|---|---|
| start/stop-stop gezien | het systeem is actief op deze auto | bewijs |
| niets gezien | de auto heeft het niet, óf je stond nooit stil met een warme motor | géén bewijs |

Daarom stelt dit nooit `nee` voor. Een voorstel dat "nee" durft te zeggen op
grond van niets-gezien zou de AI vertellen dat een normale start/stop-stop een
bevinding is — exact de fout die deze vraag moest voorkomen. Dezelfde vorm als
`heeftGedraaid` twintig regels verderop in dezelfde module, en om dezelfde
reden.

**En toen bleek het meetprobleem te verschuiven.** Voorvullen maakt punt 3 van
#64 onmeetbaar als je niets verandert: een voorstel dat blijft staan komt in
`_plMeetcontext` terecht en telt dan als "beantwoord", terwijl er niemand naar
gekeken heeft. Het antwoord draagt daarom sinds vandaag zijn herkomst mee
(`_plMeetcontext.bron`, per vraag `klik` / `voorstel` / `eerder`), en blok 5
telt die drie apart. Zonder die ring zou de eerstvolgende run melden dat de
vragen beantwoord worden en zou niemand merken dat de app zichzelf antwoordt.

**Wat dit NIET oplost.** De A/B-proef van punt 1 — één analyse met start/stop
op "ja", één met "nee", en leest het rapport werkelijk anders — staat nog
steeds open en heeft een rit nodig. Voorvullen maakt die vraag zelfs
belangrijker: als de regel niet aankomt, vult de app voortaan iets voor dat
nergens toe leidt. En of de voorvulling zelf klopt is één waarneming per rit:
staat er "ja" voorgesteld op een auto zonder start/stop, dan is dat een
bevinding over `startStopGezien` en niet over de auto.

### Blok 5 meldde een dood schuifje dat gewoon werkte (17-09-2026)

De testrun van 17-09 om 06:51 gaf één FOUT, en die ging niet over de app:

> `De handmatige stand van het adapterpaneel verzet het tempo echt` — *op 50%
> tempo bleef het interval van 010C op 308 ms staan (was 280 ms) — de
> handmatige multiplier komt niet in `pidPollInterval()` aan.*

**Hij kwam er wél aan.** De proef las het ijkpunt vóór het overnemen:

```js
var basis = pidPollInterval('010C');   // ← de AUTOMAAT, niet het schuifje
PLLoad.handmatig(true, 'blok 5');
PLLoad.zetTempo(50);
var half = pidPollInterval('010C');
if (!(half > basis * 1.5)) …           // eist meer dan de helft erbij
```

`handmatig(true)` neemt met opzet de stand over die er stond — het commentaar
erboven in `pidlane-plload.js` zegt dat er letterlijk bij: *"Anders springt het
tempo bij het omzetten, en dan meet je na het omschakelen iets anders dan waar
je naar keek."* En de automaat stond op dat moment op 55%. Blok 4 noteerde
achttien seconden later `{"tempoPct":57,"mult":1.76,"handmatig":false}`; op het
moment van de proef was het 1.82. Het schuifje ging dus van 55% naar 50%, en
dat is 10% verschil waar de proef er meer dan 50% van eiste.

De getallen sluiten op de milliseconde. Profiel `caravan` geeft 010C een
override van 200 ms bij `mult 1.1`, de verbindingsstrategie stond op "snel"
(`_pollMult 0.7`), en dat maakt de onverkorte 154 ms:

| | multiplier | interval |
|---|---|---|
| automaat, 55% | 1.82 | 154 × 1.82 = **280 ms** |
| met de hand, 50% | 2.00 | 154 × 2.00 = **308 ms** |

**Wat er verandert.** Niet de app — die deed precies wat er bedoeld was. Het
ijkpunt van de proef verhuist naar de handmatige stand zelf: eerst overnemen,
dan 100%, dán 50%, en het interval hoort exact te verdubbelen (twee ms speling
voor de afronding, meer niet). De oude vorm kon alleen groen staan als de
automaat toevallig op 100% zat — en precies daar draaide hij tot nu toe.
`bproef-adapterpaneel.js` doet dezelfde vergelijking in een browser zonder bus,
waar `_mult` per definitie 1.0 blijft, dus die stond groen vanaf de dag dat het
paneel er kwam. De eerste keer dat de vorm in een auto belandde, was het meteen
raak. Een proef die alleen in het gunstigste geval iets meet, meet niets —
dezelfde vorm als `test-healthgate.js` (§11, elders in dit hoofdstuk).

**En daarom staat hij nu ook in node.** `test-adapterpaneel.js` bouwt de stand
van 17-09 na — caravan, "snel", automaat op 1.82 — en legt beide kanten vast:
het interval volgt de handmatige multiplier, en overnemen laat het interval
staan waar het stond. Twee mutaties in `plmutate.sh` houden dat scherp: `lm`
vastzetten op 1 (`pidPollInterval()` kijkt niet meer naar `PLLoad.mult()`), en
`handmatig(true)` naar 1.0 laten springen in plaats van de stand over te nemen.

**De les zit in de vorm, niet in de uitkomst.** Deze proef vergeleek twee
metingen uit verschillende toestanden en noemde het verschil een bewijs. Een
FOUT die de app aanwijst terwijl de proef zelf schuift is duurder dan geen
proef: hij kost een ronde aan zoeken in code die niets mankeert. De vraag bij
een verschilmeting is dus niet alleen "meet ik het goede getal" maar "liggen
mijn twee metingen in dezelfde toestand".

### De EV-modus klemde vast, en de aandrijfstatus die eruit volgde (17-09-2026)

Gevonden door de code te lezen, niet door een storing: er was geen melding en
er stond niets fout op het scherm. Dat is precies waarom het er zo lang in kon
zitten.

**De klem.** `pidPollInterval()` in `pidlane-plload.js` gaf elke PID uit
`ICE_PIDS_SUFFIX` een interval van 999999 ms zodra `_evModeActive` waar was.
In die lijst staat `'0C'` — het toerental. En het toerental is nu juist de
enige uitgang uit de EV-modus: `updateEVMode()` besloot met
`rpm < 50 && spd > 2`, en die `rpm` kwam uit `pidVals['010C']`. Zodra de modus
aanging werd 010C dus nog eens per zeventien minuten gevraagd, bleef
`pidVals['010C']` op zijn laatste waarde onder de drempel staan, en was de
enige overgebleven uitgang een snelheid onder 2 km/h. Slaat de verbrandingsmotor
aan terwijl je optrekt, dan blijft de app in EV-modus hangen met toerental,
MAF, belasting en lambda uit — tot je stilstaat.

Dat de bedoeling er al was staat twee regels lager in hetzelfde bestand:
`['0C','0D'].includes(suf) → basis = 150` met de opmerking *"RPM/snelheid altijd
snel"*. Die regel was onbereikbaar. De reparatie is een ankerlijst
(`EV_ANKER_SUFFIX`) die het EV-filter overslaat, en niet het weghalen van `'0C'`
uit de ICE-lijst: toerental *is* een verbrandingsmotor-PID, het is alleen ook de
meting waar het oordeel zelf op rust.

**Wat er bij het repareren bovenop kwam.** `updateEVMode()` beantwoordde al de
vraag "rijden we op de accu", maar kon er niets mee. De uitkomst was een vlag
plus een regel in het diagnoselog; het scherm zag er nooit iets van. En hij
stond uit op het merendeel van de auto's, want hij begon met:

```js
const engineType = detectEngineType();
if(engineType !== 'hybride' && engineType !== 'ev') { _evModeActive = false; return; }
```

`detectEngineType()` leest `vehicleInfo.brandstof` — een **declaratie uit
RDW-data**, geen meting. Op een benzineauto stopte de functie daar. Er kon dus
per constructie nooit iets over start/stop uitkomen, hoe goed 010C en 010D ook
binnenkwamen. Dat is omgedraaid: de meting is nu de bron, de declaratie
hoogstens een beginschatting. Eén waarneming van rijden-met-stille-motor
bewijst dat er een tweede aandrijfbron is, en dat is harder dan wat het
kentekenveld zegt.

**De kern van het ontwerp: geschiedenis, geen momentopname.** Deze twee zijn op
één moment niet te scheiden — geen enkele PID doet dat:

| | toerental | snelheid | ECU |
|---|---|---|---|
| contact aan, motor nog niet gestart | 0 | 0 | antwoordt |
| start/stop heeft de motor afgezet | 0 | 0 | antwoordt |

Het verschil is uitsluitend of de motor deze sessie al gedraaid heeft. Daarom
draagt `PLAandrijving.bepaal(nu, vorige)` zijn eigen voorgeschiedenis mee. Die
vlag mag door drie bronnen **gezet** worden en door geen enkele **gewist**:
de eigen waarneming, `011F > 0`, en een teruggevallen `011F` (de teller is
gereset, dus er is gestart). Het bewijs is asymmetrisch: `> 0` is hard, `= 0`
zegt niets, want een nul kan een net gereset tellertje zijn.

Bron B bestaat omdat A faalt in een alledaags geval: aankoppelen terwijl de
auto al voor een stoplicht staat met een afgezette motor. Zonder 011F leest de
balk dan "Motor uit" terwijl de motor net nog liep. Hetzelfde tweebronnenpatroon
staat al bij de thermostaatregel in `pidlane-onderdeel.js`, met dezelfde reden:
motorlooptijd is een sensor die je kunt uitvinken.

**Stilte is geen motor-uit.** Drie dingen lijken op elkaar — de adapter is de
bus kwijt, de ECU antwoordt `NO DATA`, en de ECU antwoordt netjes met nul — en
alleen het laatste is motor uit. De eerste twee leveren `ONBEKEND` op. De
ouderdom komt uit `PLSched.laatsteSucces('010C')` en niet uit `pidVals`, want
daar blijft een waarde staan tot er een nieuwe overheen komt.

**Wat hier bewust níét in zit.** "Motor én accu tegelijk" en regeneratie zijn op
generieke OBD niet te scheiden van gewoon rijden; er is geen mode 01-PID voor.
En de balk zegt *dát* start/stop actief is, niet waarom hij uitblijft — die
inhibit-reden zit achter mode 22, en de identifiers die daarvoor circuleren
zijn op deze CX-5 al één keer onderuit gegaan (22111F gaf op 19-08
requestOutOfRange). Beide staan als zodanig in `CAMPAGNE`.

**Een conclusie die achteraf bijgesteld is.** Bij het toetsen bleek de eerste
opzet van `test-aandrijving.js` groen te staan op een EV-modus die nooit
aanging: `_evModeActive` is in de bron een script-scoped `let`, en een property
op het globale object van de sandbox raakt die binding niet. Alleen de
tegenproef — *"met EV-modus wordt MAF wél gepauzeerd"* — kon dat laten zien.
Een proef zonder tegenproef had hier vier groene regels opgeleverd die niets
maten.

### De testrun sprak pas als hij klaar was (17-09-2026)

Gevraagd uit het gebruik: *"is het mogelijk tijdens de rit data aan te leveren,
waarna we tests anders kunnen doen of juist kunnen afvinken?"* Het antwoord
bleek ja, en het interessante is waaróm: **het kanaal lag er al en werd door de
testrun niet gebruikt.**

`logToSheets()` bufferde en stuurde elke vijftien seconden een batch naar
Airtable, en deed dat elke rit al voor uitschieters, verbindingen en opvallende
metingen. Op 17-09 stonden daar 719 regels in, met duiding en al — bijvoorbeeld
*"Ontstekingstiming: -13° buiten het gebruikelijke bereik (-10–55) — sterke
terugregeling van de ontsteking"*. Alleen: `pidlane-testrun.js` riep die functie
**nul keer** aan. De testrun leverde één ding op, een tekstverslag ná afloop,
dat met de hand geplakt moest worden.

Dat is geen ontbrekend systeem maar een ontbrekende verbinding, en dat is een
terugkerende vorm in dit project: `PLBulk` schreef tien uur rijden weg zonder
iets terug te kunnen zeggen (16-09), de waakronde mat een sessie lang zonder
scherm (16-09), en hier levert de app al aan zonder dat het deel dat het meest
te melden heeft meedoet.

**Wat er nu weggeschreven wordt, en waarom niet alles.** Een volle run doet
vijftig stappen. Alles wegschrijven geeft vijftig regels per rit in een tabel
die al op 719 stond, en dan is het kanaal binnen een paar ritten vol met "ok".
Er gaan daarom drie soorten regels uit:

- een startregel met het ritnummer, zodat er iets te zoeken valt;
- elke FOUT en elke LET OP zodra hij valt — dat is waar je tijdens een rit op
  kunt bijsturen;
- één regel per blok zodra het vólgende blok begint, met de telling erin. Dat
  is het afvinken: *"blok 7 klaar, 9 ok, 0 fout"*.

Die laatste grens is met opzet afgeleid en niet aangeroepen: een blok is klaar
zodra er een regel van een ander blok binnenkomt. `_boek()` is de enige
trechter waar elke stap doorheen gaat, dus dat is één plek in plaats van
veertien aanroepen in `runTestrun()` die stuk voor stuk vergeten kunnen worden.

**En onderweg bleek het derde argument nooit gebruikt te zijn.** De
handtekening is `logToSheets(type, message, extra)` en `extra` werd nergens
uitgepakt. Vijf aanroepers gaven er iets in mee — de PID en de reden bij een
uitschieter, het adapteradres bij een verbinding, de telling bij "data stabiel"
— en dat verdween allemaal zonder één foutmelding. De log toonde een zin zonder
de meetwaarde erachter, en niets wees erop dat er iets weg was.

Dat is precies de vorm uit de vorige ronde (`window._laatsteDTC`, §11
hieronder): **een parameter of bron die niet bestaat, leest als een bron die
niets te melden heeft.** Het verschil is dat dit er niet toevallig bij lag —
het live-pad rust er nu op, dus het moest eerst werken.

**Waarom er een witte lijst omheen staat.** Het lag voor de hand om `extra`
gewoon mee te sturen. Dat kan niet: Airtable weigert een onbekende veldnaam met
een 422, en de client zet een mislukte batch terug in de buffer en probeert het
elke vijftien seconden opnieuw. Eén verkeerde sleutel legt dan niet één regel
plat maar de hele log, stilletjes en voor de rest van de rit. `AT_KOLOMMEN`
noemt daarom de kolommen die de tabel echt heeft; wat daar niet in staat gaat
als tekst achter het bericht aan. Verloren gaat er niets meer, en kapot kan het
niet.

**Wat dit niet oplost.** De tabel stond op 17-09 op 719 regels. Hoeveel er in
mogen voordat Airtable de base dichtzet is een instelling buiten deze repo, net
als bij Cloudflare Workers Builds — bij twijfel is dat iets om na te kijken
vóór een reeks meetritten, niet erna. En dit is fase 1 van drie: de tekst en de
stappen van `CAMPAGNE` en het testrunscherm zelf zijn nog van vóór deze
verandering, en gaan uit van een verslag achteraf.

### Een valse verdenking in "Welk onderdeel?" (16-09-2026)

Gemeld uit het gebruik, met een schermafdruk erbij. Het paneel zei **"Sensor
levert niets meer — STERKE AANWIJZING"** en noemde er twee bij naam:
brandstofpeil (012F) en afstand met MIL aan (0121), allebei met *"draadbreuk,
stekker of sensor"*. De auto mankeerde niets.

Dit is de duurste soort fout die deze app kan maken. Niet omdat er iets
stukging — alles draaide — maar omdat de tekst iemand naar de garage stuurt
voor een onderdeel dat het gewoon doet, en omdat hij er zó zeker uitziet dat
je hem niet gaat natrekken. Een melding die "sterke aanwijzing" zegt, moet
dat waar kunnen maken.

**De eerste oorzaak was een drempel die de app zelf al beter wist.**
`STIL_MS = 8000` gold voor élke sensor. Maar `pidPollInterval()` geeft
koelwater 10 s, brandstofpeil 60 s, de MIL-tellers 60 s en toerental 120 ms —
de hele TRAAG- en ZELDEN-klasse was dus per definitie "meer dan 8 seconden
stil", elke keer dat je het paneel opende.

Het pijnlijke is dat die fout in dit project al een keer gemaakt én opgelost
was. `pidlane-watchers.js` heeft hem in fase 4 weggehaald; in de kop van dat
bestand staat letterlijk *"een vaste 8s-drempel maakte de hele TRAAG-klasse
(10s) gegarandeerd vals"*. Die oplossing is alleen nooit naar deze module
gelopen, en niets wees erop dat dat nodig was. **Een tweede module met
dezelfde vraag erft de fout niet automatisch mee, maar de oplossing ook
niet.** Vandaar dat de drempelregel nu uit `PLWatch.cfg` komt en de cadans uit
`PLSched`: één bron, en een volgende verbouwing daaraan werkt hier vanzelf
door.

**De tweede oorzaak: stilte is geen uitval.** Niet gevraagd worden ziet er van
buiten precies zo uit als gevraagd worden en niets terugsturen. `PLSched` is
daar in fase 4 voor gemaakt (`laatstePoging` naast `laatsteSucces`), en deze
module keek er niet in. Nu wel, en zonder dat register doet ze geen enkele
uitspraak meer over uitval — zwijgen is hier goedkoper dan gokken.

**De derde: een teller is geen sensor.** 0121 is een kilometerstand die het
stuurapparaat zelf bijhoudt. Daar zit geen draad, geen stekker en geen sensor
aan, dus "draadbreuk, stekker of sensor" kón niet kloppen, hoe stil hij ook
was. `TELLER_PIDS` houdt die groep (0101, 011F, 0121, 0130, 0131, 014D, 014E
en de bitmaps) uit de verdenking.

**En toen bleek de helft van de module nooit gedraaid te hebben.** Bij het
nakijken van de DTC-kant stond er:

```js
var l = (window._laatsteDTC || window.lastDTCs || []);
```

Geen van beide bestaat in deze app, en heeft nooit bestaan — de foutcodes
staan in `dtcCodes` (pidlane-auth.js). Élke DTC-voorwaarde in dit bestand gaf
dus sinds 27-07-2026 `null` (= onbekend), en het paneel draaide al die tijd op
uitsluitend live meetwaarden. Dat verklaart achteraf ook waarom de kaarten die
je wél te zien kreeg altijd uit de sensorkant kwamen: de andere helft kón niet
aanslaan.

De vorm hiervan is bekender dan de fout: **een lege bron leest als een gezonde
bron die niets te melden heeft.** `||[]` maakt van "die variabele bestaat
niet" stilletjes "er zijn geen foutcodes". Er staat nu één bron, en
`_didDTCScan` erbij zodat *"nog niet uitgelezen"* en *"uitgelezen, geen
codes"* twee verschillende antwoorden zijn — het paneel zegt het eerste nu
zelf, bovenaan, in plaats van minder te vinden zonder te zeggen waarom.

**De motor stond stil, en geen enkele regel wist dat.** Zes voorwaarden
rekenden aan metingen die alleen bij een dráaiende motor iets betekenen. Met
het contact aan en de motor uit — precies de stand waarin je foutcodes
uitleest — leest de inlaatdruk de buitenluchtdruk (~101 kPa, dus "vacuümlek"
én "EGR-klep"), de luchtmassa 0 g/s (dus "draadbreuk"), en het koelwater staat
koud (dus "thermostaat"). De thermostaatregel zei zelfs *"terwijl de motor al
draait"* in zijn eigen tekst, zonder dat er iets werd nagekeken. **Een
voorwaarde die zijn context in de tekst noemt en niet in de code, is een
aanname met een bijschrift.**

Twee dingen die daarbij hoorden en die er los het opschrijven waard zijn:

- **Te koud en te warm straften elkaar af.** De twee koelwatervoorwaarden
  sluiten elkaar uit, maar stonden niet als `xor`. Eén van de twee is dus
  altijd onwaar, en trok de regel elke keer onder de ondergrens — de
  thermostaatregel kón niet aanslaan. `dynamo` had dezelfde vorm en dáár stond
  de `xor` wél. Twee plekken, één regel, één ervan vergeten.
- **Eén meting is geen oordeel.** De achterste lambdasonde werd "schommelt net
  zo hard als de voorste" genoemd op grond van één momentwaarde, en de
  laadspanning "te laag" op grond van één meting — terwijl die inzakt zodra er
  een zware verbruiker bijkomt. Beide lopen nu over een reeks
  (`aanhoudend()`), en die reeks is cadans-onafhankelijk: een vast tijdvenster
  zou de sensoren die elke 30 s verversen opnieuw onmeetbaar maken, en dat is
  dezelfde fout als de vaste 8-secondendrempel, één laag lager.

**Wat er verder bij is gekomen.** Twaalf regels die er niet waren: de
verwarming van een lambdasonde (eigen circuit, eigen zekering — een koude
sonde meldt zich als een dode sonde), de achterste sonde apart van de
regelsonde, EVAP en de tankdop, oliedruk, koelventilator, gloeibougies, de
nokkenasverstelling apart van de distributieketting, wervelkleppen, secundaire
lucht, de automaat, U-codes (die gaan over het netwerk en niet over een
onderdeel) en het stuurapparaat zelf.

**En toen wees de browserproef er nog één aan.** Dit alles is eerst met node
getoetst (`test-onderdeel.js`, elf gevallen met elk hun tegenproef), maar één
fout kón daar per definitie niet uitkomen: in node zet de test zijn eigen
globals klaar, dus de module vindt altijd wat de test bedoelde — en juist het
*niet* kunnen vinden van `dtcCodes` was de grootste fout van dit bestand.
`bproef-onderdeel.js` start daarom de echte app en meet daar twee dingen die
alleen daar bestaan: of deze module `dtcCodes` werkelijk ziet vanuit zijn
eigen scope in de echte laadvolgorde, en wat er op het scherm komt te staan.

Die proef leverde meteen een bevinding op waar niemand naar op zoek was: op de
demo-auto, die per definitie niets mankeert, stond **"EGR-klep — zwakke
aanwijzing"**, gedragen door precies één voorwaarde van gewicht 2. Twee
gedeeld door zeven is 29% en dus boven de kwartgrens: de ondergrens keek naar
het áándeel en niet naar wat eronder lag. Er staat nu een tweede grens naast:
óf twee voorwaarden die elkaar steunen, óf één die op zichzelf zwaar genoeg is
(gewicht 3 of meer). Een hint van gewicht 2 in zijn eentje is een vermoeden,
en dat hoort niet als verdachte op iemands telefoon.

Dezelfde proef legde ook vast wat in demomodus niet kan: daar loopt geen
verkeer over de bus, dus `PLBus.stats()` meldt te weinig metingen en het
paneel weigert elke uitspraak over uitval. Dat is goed gedrag, maar het
betekent ook dat de render-kant van die kaart in demo nooit draait — de proef
legt er daarom een gezonde busstatus onder en tekent opnieuw, zodat die kaart
wél gemeten wordt.

**Eén reparatie maakte bijna een nieuw gat.** De thermostaatregel werd
opgehangen aan motorlooptijd (011F) — het directe antwoord op "hoe lang draait
hij al". Maar dat is een sensor die je in de sensorkeuze kunt uitvinken, en dan
zou die regel stilletjes nooit meer aanslaan: een valse gerustheid in ruil voor
een valse verdenking, en dat is dezelfde fout met het teken omgedraaid. Er
staat nu een tweede bron onder, die niets extra's vraagt: tien minuten
onafgebroken koelwater onder de 75 °C in de eigen meetgeschiedenis, gemeten
terwijl de motor draait.

**En de proef vond er zelf nog twee.** Bij het opsplitsen van de regels is er
een toets bij gekomen die per foutcode vraagt of hij naar één onderdeel wijst
en naar niet meer dan één. Die sloeg meteen twee keer aan:

- `P2004` (wervelkleppen in het inlaatspruitstuk) viel óók onder AdBlue, want
  dat blok stond als `P20xx` in de code. Dat loopt van P2000 tot P20FF en
  bevat veel meer dan de nabehandeling — op een benzineauto leverde die code
  dus een AdBlue-systeem op dat er niet eens is. Nu staan de blokken die
  werkelijk over SCR en NOx gaan er los in.
- `P034x` stond zowel onder de nokkenassensor als onder de
  distributieketting. Dat zijn de circuitcodes van de sensor zelf; de ketting
  herken je aan de correlatiecodes P0016-P0019. En `P0015`/`P0025` (nokkenas B
  te ver terug) vielen tussen beide regels door en kwamen nergens uit.

Dat een code twee onderdelen aanwijst is geen schoonheidsfout: dit paneel
bestaat om de keuze voor de lezer kleiner te maken, en twee verdachten uit één
code doen precies het omgekeerde.

**Wat dit niet oplost.** De drempels in de live-voorwaarden — 46 kPa
stationair, 13,2 V, 0,5 V sprei op de achterste sonde — komen uit
redeneerwerk en uit wat gangbaar is, niet uit metingen aan deze auto's. Ze
staan nu wel elk achter een poort die zegt wanneer ze überhaupt iets mogen
betekenen, en dat is de winst van deze ronde. Of ze op de goede plek liggen is
een vraag voor een rit, en blok 5 draagt hem mee: die proef kijkt bij elke
oplevering na of elke aangewezen sensor volgens het register werkelijk
gevraagd is zonder te antwoorden.

**Besluit 17-09-2026: niet bijstellen, eerst meten** (#231). Draaien aan een
grens omdat hij "wat laag lijkt" levert precies op wat deze ronde repareerde,
alleen een ronde later: een getal dat er redelijk uitziet en waarvan niemand
kan nazien waar het vandaan komt. Eén van die grenzen is bovendien niet
alleen ongemeten maar ook motorafhankelijk — de luchtmassa-vuistregel rekent
met een viercilinder van twee liter terwijl de app het motortype gewoon weet
(#232). Ook die wacht met opzet op de meting: een reparatie die zelf weer
redeneerwerk is, is geen reparatie.
### Drie besluiten in plaats van drie reparaties (16-09-2026, #161 #202 #139)

Drie issues stonden open die geen bouwopdracht waren maar een keuze. Ze zijn
met een reden gesloten; dat is hier vastgelegd zodat de vraag niet over drie
maanden opnieuw opkomt.

**#161 — de drempel voor "beweegt" blijft 2%.** Gemeten op 09-09: stationair
mist het toerental de drempel met 108 tegen 160, en koelwater en inlaatdruk
zitten er met 5 tegen 5,1 nog dichter tegenaan. De verleiding is één getal
verlagen. Dat is niet gedaan, om twee redenen. Er stonden **19 sensoren stil**,
en die horen stil te blijven — een drempel die het toerental stationair een
lijn geeft, geeft ruis op een rustige sensor er misschien ook een. En de
alternatieven kosten meer dan ze opleveren: een tabel per PID botst frontaal
met "geen tweede lijst", en meten tegen het waargenomen bereik vraagt een
ondergrens voor het begin van een rit, waar dat bereik nog nul is.

Doorslaggevend was waar de klacht vandaan kwam: **niet uit het gebruik, maar
uit een proef.** De bestuurder beoordeelde de weergave op 09-09 met "balken én
lijnen kloppen". Heropenen als een echte gebruiker een ontbrekende trendlijn
mist — dan is er een geval, en nu is er alleen een getal.

**#202 — de renderer die na 59–60 s stilvalt wordt geaccepteerd.** Acht
metingen op 11-09 gaven één getal over een bereik van 77 tot 663 seconden weg,
dus het staat vast. De kandidaat-oplossing is picture-in-picture, en die kost
drie dingen: native werk dat nergens met Capacitor is nagemeten, een zichtbaar
zwevend venster in plaats van een app die verdwijnt, en dekking die alleen
geldt bij Home of een appwissel — niet bij schermvergrendeling. Daar staat
tegenover dat alles eromheen dankzij #18 al doorloopt (proces, CPU, melding,
socket) en dat **de app van elk gat afweet en dat sinds 11-09 aan de AI
doorgeeft.**

De schade is dus begrensd en zichtbaar, en ze raakt vooral het
testrunprotocol — dat vraagt zélf om drie minuten wegschakelen — en niet het
normale rijden. Afgezet tegen "onderhoudslast is een harde
ontwerprandvoorwaarde" valt dat de andere kant op. Heropenen als er een functie
komt die écht in de achtergrond moet doormeten; dan is het een eis en geen
ongemak.

**#139 — `admin.html` blijft staan.** Het issue stelde voor hem te verwijderen
omdat `beheer.html` de vervanger is. Dat is niet gebeurd: `beheer.html` is de
werkpagina geworden, maar `admin.html` blijft ernaast bestaan. De Opslaan-knop
die in de reactie op dat issue werd gemist, is inmiddels geplaatst. Daarmee is
er niets meer open — en het verwijderen van een bestand is hier hoe dan ook een
vraag en geen actie.

### Vier modules tegelijk in storing — waarom dat niet "de adapter is stuk" betekent (16-09-2026, #217)

Na ritten met de goedkope ELM327-kloon stonden er vijf waarschuwingen tegelijk
in de auto: DSC, keyless entry, SCBS (twee keer) en het parkeerremsysteem. De
eerste reactie was de logische: de adapter veroorzaakt storingen, wegdoen.

Dat is één stap verder dan het bewijs draagt, en die stap is het opschrijven
waard. **Die vier modules hebben functioneel niets met elkaar te maken.** Ze
delen alleen het net en de voeding. Een brede waaier van onafhankelijke
modules die tegelijk een storing vastlegt is het bekende beeld van
onderspanning: een module die even te weinig spanning krijgt boekt een
communicatiefout en gaat in veilige stand. Vier modules, vier storingen, één
oorzaak — en die oorzaak is dan de voeding, niet de databus.

De adapter zit er wel in, maar anders dan gedacht: een adapter die de bus
wakker houdt trekt de accu leeg, en een lege accu geeft precies dit beeld. Dat
is een indirecte keten, en het verschil is niet academisch — het bepaalt of je
een adapter wegdoet of een accu vervangt. Wie hier "adapter stuk" concludeert,
laat een mogelijk zwakke accu staan.

**Dit is dezelfde vorm als #35**, en dat is de reden dat het hier staat en niet
alleen in het issue. Daar werd een geruststellende bottekst ("✅ Deployment
successful") als conclusie gelezen in plaats van als waarneming, en dat kostte
drie PR's aan documentatie die niets verbeterde. Hier is het een alarmerende
melding in plaats van een geruststellende, maar de fout is identiek: **een
melding zegt dát er iets is, niet wát.** De bron opzoeken — hier: de
boordspanning meten — hoort vóór het omgooien van een werkregel.

Wat er níét vastgesteld is, en wat in #217 openstaat: of het pollen van de app
zelf bijdraagt. Mode 01-verzoeken zijn leesacties en horen elders geen DTC te
zetten. Maar van deze kloon is alleen gemeten wat er aan de *seriële* kant
uitkwam — dat hij frames herhaalt (#210) — en niet wat hij daarbij op de
CAN-kant doet. Zolang die meting er niet naast ligt, is "de app kan dit niet
veroorzaken" een aanname.

De werkregel die eruit volgt staat in `CAMPAGNE`: de adapter blijft het
meetinstrument van deze ronde, maar gaat eruit zodra je niet rijdt, en de
boordspanning (`0142`) gaat mee in de meting.

### Twee gereedschappen die maten zonder iets te kunnen zeggen (16-09-2026)

De waakronde draaide al lang, de bulk-recorder ook, en allebei deden hun werk
goed. Toch was er van geen van tweeën een scherm. Dat is geen vergeten
oplevering maar een patroon dat het opschrijven waard is: **een module die
meet is af in de ogen van degene die hem bouwde, en niet in de ogen van
degene die hem gebruikt.**

**Waakronde.** Alles wat hij wist paste in één smalle strook boven het
raster: een rij stipjes, één regel tekst, een telling rechtsboven. Tijdens
het rijden is dat precies genoeg — dat was ook het ontwerp, en dat blijft
staan. Maar buiten de rit kon de strook drie vragen niet beantwoorden. Wat
ís dit (de schakelaar stond tussen de weergaveknoppen, zonder één woord
uitleg). Wat heb je al gemeten (`_lijst` wordt bij elke `nieuweRonde()`
weggegooid, dus een sensor die drie rondes geleden buiten bereik lag was
onvindbaar). En: mag ik dat meenemen (er was geen enkele uitgang; wat de
waakronde zag ging bij het sluiten van de tab verloren).

Bij het bouwen van het venster bleek de derde vraag de goedkoopste en de
tweede de duurste. `reden` en `tijd` stonden al in `_lijst` maar kwamen niet
door `lijst()` heen — twee regels. De historie moest er echt bij: `_historie`
houdt nu per pid de tellingen, het laatste oordeel met reden, en het bereik
waarbinnen de waardes vielen, en overleeft `nieuweRonde()`.

**Bulk-recorder.** Die kon precies één ding met tien uur data op 1 Hz: er een
NDJSON-bestand van maken. Dat bestand is goed, maar het veronderstelt dat er
verderop iemand met een script klaarstaat. Op de telefoon in de auto is dat
niemand. De app schreef dus 36.000 regels vol en kon er zelf niets over
zeggen.

Het analysevenster leest dezelfde opslag terug via `PLBulk.lees()` — één
luik, geen tweede IndexedDB-opener, want twee modules die allebei uitrekenen
hoe lang een rit duurde geven vroeg of laat twee antwoorden. Het flusht eerst
de buffer: zonder dat mist de analyse precies de laatste minuut, en dat is de
minuut waar je meestal naar zoekt.

**Wat de conclusies waard zijn.** Elke zin in "wat deze rit je vertelt" rust
op een telling en noemt die telling er zelf bij. Dat is met opzet: een
oordeel zonder het getal erachter is niet te controleren, en dat is in dit
project al eerder de reden geweest dat een test "slaagde" op een geval dat
niet bestond. Twee getallen dragen een expliciete waarschuwing in de code.
De afstand is geïntegreerde snelheid en wordt bij gaten in de log eerder te
laag dan te hoog — het venster noemt het aantal gatregels erbij. En de
klimvergelijking (koelwater tijdens 'klim' naast 'rijden') blijft wég onder
vijftig regels per kant, in plaats van een verschil te melden dat toeval kan
zijn.

**De stilste fout die hier gevangen is.** Het uitdunnen van een reeks voor de
grafiek. Elke n-de meting nemen levert een lijn op die er volstrekt normaal
uitziet en precies de koelwaterpiek weglaat waarvoor je kijkt. De uitdunning
neemt daarom per emmer de hoogste én de laagste waarde mee, en er staat een
mutatie in `plmutate.sh` die de naïeve variant terugzet — `test-bulkvenster.js`
wordt daar rood van op één uitschieter in duizend regels.

**Privacy.** De waakronde-export is een nieuw uitgaand pad. De VIN gaat daar
niet in mee, ook niet gepseudonimiseerd: voor het lezen van een
waakrondeverslag voegt hij niets toe. `test-waakvenster.js` bewaakt dat met
een volledig voertuigdossier mét VIN erin, en `plmutate.sh` zet het lek terug
als tegenproef.

### Wat er met de goedkope adapter gedaan is — 16-09-2026

De bevinding hieronder is diezelfde dag gerepareerd, en de reparatie is groter
dan de fout. Dat is met opzet: het gat dat de bevinding blootlegde zat niet in
de parser maar in de zichtbaarheid. De cijfers wáren er, ze stonden alleen
nergens op een scherm.

**De parser stopt bij het tweede bericht.** `_pakLen()` keerde terug zodra
`declared` gezet was en gooide een tweede lengte-indicator dus weg; nu telt hij
ze en stopt de lus zodra er een tweede langskomt terwijl er al data ligt. Twee
dingen horen erbij:

- **Een CAN-header telt niet als lengte.** `7E8` staat op precies dezelfde plek
  en heeft dezelfde vorm. Zonder die uitzondering zou de stop met headers aan
  al bij frame 0 toeslaan en zou er niets meer doorkomen. Hij werd tot vandaag
  als lengte 2024 gelezen — onschadelijk, want zo'n lengte kapt nooit iets af,
  en daarmee ook nooit opgemerkt.
- **Op een afgekapt bericht mag een PID niet meer ingekort worden.** De
  kandidatenlijst probeert naast de tabelwaarde ook 1, 2 en 4 bytes omdat
  voertuigen van J1979 afwijken. Dat aftasten heeft alleen betekenis op een
  compleet bericht: dán is "eindigt precies op de opgegeven lengte" het bewijs
  dat de indeling klopt. Op een afgekapt bericht bestaat dat bewijs niet en
  wint altijd de kortste gok die nog past. Gemeten op het echo-geval van
  `00B 0:4115A380347F`: 0134 is vier bytes, er liggen er twee, en zonder deze
  regel komt 0134 als één byte terug — 127, een getal dat nergens op slaat en
  nergens als fout opvalt.

Beide gevallen van 16-09 leveren nu een eerlijk gat op. De opgenomen regels
staan als vaste gevallen in `test-parser.js`, met vijf mutaties eronder in
`plmutate.sh`.

**En er is een teller.** Er komt géén logregel per geval: op deze adapter
gebeurt dit een paar keer per seconde en dan is het BT-log onleesbaar. In
plaats daarvan telt `PLBus.noteEcho()` ze, en staat het getal op het scherm en
in het testrunverslag. Stil wegkijken is het dus niet — maar het is ook geen
regel die je moet overslaan om bij de rest te komen.

**De groep krimpt nu op de echo en niet op de foutgraad.** De lever bestond al
(`PLBus.batchKleiner()`) maar hing aan `batchOk()`, en die vuurt zodra er ≥1
PID terugkomt — 2-van-3 gold dus als succes. De echoteller is wél eenduidig,
want hij zegt iets over de adapter en niet over de auto: een PID die deze auto
niet heeft levert geen echo op. **Niet tot 1**: dat verdrievoudigt het aantal
verzoeken en de meting die dat zou rechtvaardigen bestaat niet — bij groep 2 is
niet gemeten hoeveel er overblijft. Wie tot 1 wil, doet dat met de hand.

**Het adapterpaneel is de eigenlijke opbrengst.** Tik op de OBD-chip en je ziet
de verbinding: de negen getallen uit `PLBus.stats()`, twee grafieken, wat de
automaat deed mét de reden, de laatste waarschuwingen uit het BT-log, en een
snelheidstest van veertig seconden die solo én batch meet. Tot vandaag stond
daar een `confirm()` met "OBD-verbinding verbreken?" — de enige plek waar de
verbinding zichzelf toonde, en uitgerekend met de vraag die je niet wilde
stellen.

Drie keuzes daarin verdienen een reden:

1. **Twee grafieken en niet één.** Verzoeken per seconde en milliseconden zijn
   twee maten van verschillende schaal. In één beeld met twee y-assen bepaalt
   de keuze van de assen het verband dat je ziet, en dat verband hoeft er niet
   te zijn. Twee kleine grafieken onder elkaar op dezelfde tijdas zeggen
   hetzelfde zonder die suggestie.
2. **Het tempo is nu een keuze, en dat was het met opzet niet.** `PLLoad.staat()`
   zei het letterlijk: "bewust NIET instelbaar — het is een meting, geen keuze".
   Dat klopte zolang niemand de cijfers zag; een schuifje zonder cijfers is een
   manier om iets te verpesten zonder te weten wat. Met de cijfers ernaast
   verandert de afweging — op een adapter die frames herhaalt regelt de
   automaat op signalen die de verkeerde kant op wijzen.
3. **De groep vastzetten zet de stand op handmatig.** Anders zou het paneel
   "Automaat" tonen boven een groep waar de automaat niet meer aan mag komen:
   één ding met twee betekenissen, en dat is hier al drie keer een bug geweest.

**Drie kleinere dingen uit dezelfde meting.** Blok 10 vermeldt nu ook
`onvolPct` en de echoteller, zodat de tegenspraak van 16-09 zichzelf leest in
plaats van dat iemand hem uit de TX/RX-staart moet halen. De rustmeting gooit
mislukte prikken niet meer stil weg en meldt het als de verbinding tijdens een
trap wegviel — na trap 1 stonden er drie prikken waar er vijf hoorden, precies
rond een herverbinding, en de regel zei "hersteld binnen 20 s". En de
waarschuwing in de kop rekent vanaf de laatste meetregel in plaats van vanaf de
start van de run; hij meldde tien minuten waar het er 39 seconden waren.

**Wat hiermee niet opgelost is.** De reparatie verandert een verzonnen getal in
een gat, en dat is beter, maar het gat blijft: 0111 miste zeven van de twintig
keer. Of groep 2 dat werkelijk terugbrengt is de meting van de volgende rit.

### Een tweede adapter, en de meetketen gaf plausibele verkeerde waarden — 16-09-2026

Testrun 7.6 op dezelfde Mazda CX-5, maar voor het eerst niet met de MX+: een
goedkope ELM327-kloon van AliExpress. Alleen blok 10 is gedraaid — 10 ok,
0 fout, 6 let op — en dat blok zei dat er niets aan de hand was: *"zonder één
misser tot 3.2 verzoeken/s"*. Op hetzelfde moment stond de app zelf op 17–19%
pollbudget. Die twee kunnen niet allebei waar zijn, en het antwoord staat niet
in de meetblokken maar in de TX/RX-staart eronder.

**De staart is hier het bewijsstuk en geen bijvangst.** Hij is 39 s na de
laatste meetregel opgeslagen en toont dus de gewone pollus met 20 actieve
PIDs — geen blok 10-verkeer. Zestig gevallen, tien daarvan misten een PID:

| batch | gevraagd | kwijt | hoe vaak |
|---|---|---|---|
| `010C0D11` | toerental, snelheid, gasklep | **0111** | 7 van 20 |
| `0115342E` | O2 B1S2, lambda B1S1, EVAP-spoelklep | **012E** | 1 van 4 |
| `01100607` | MAF, trim kort, trim lang | **0107** | 1 van 2 |
| `01040B0E` | — | alles (lege RX) | 1 van 10 |

Negen van de negen gedeeltelijke verliezen zijn **de laatste PID van de
batch**. Nooit de eerste, nooit de middelste. Dat is geen ruis.

**De adapter zet een tweede lengte-indicator midden in het antwoord.** Zo ziet
een goed antwoord eruit en zo een kapot (uit het BT-log, `\r` als regeleinde):

```
goed    008  0:410C08A50D00  1:111C
kapot   008  0:410C08670D00  008  1:410C  2:111C0000000000  3:111C000…
```

Die `008` zegt: hierna komen acht databytes. In het kapotte geval staat er een
tweede `008` in, gevolgd door een frame dat opnieuw met `41` begint.
`splitBatchResponse()` gooit die tweede lengteregel weg — `_pakLen()` keert
meteen terug zodra `declared` een waarde heeft — en plakt het frame erachter
gewoon aan dezelfde hexstroom. Daarna kapt hij af op de éérste opgegeven
lengte. De echo van twee bytes zit dan binnen die acht en duwt de laatste PID
eruit. Herhalingen ná de opgegeven lengte doen niets, want die kapt dezelfde
regel er weer af: alleen een echo die vóór het einde binnenkomt kost een PID.

**En dan de dure variant.** Bij `010B0E10` deed diezelfde echo iets ergers dan
een PID laten vallen. De echte functie, gevoerd met de opgenomen regel:

```
008 0:410B1E0E8B10 008 1:410B 2:00760000000000
  → 010B = 30 kPa   010E = 5,5°   0110 = 166,51 g/s
```

Er is geen `MIST`, geen waarschuwing, en de parser boekt dit als een **schone,
complete** parse: de bytes van de echo (`41 0B`) vulden de opgegeven lengte
precies af, en "eindigt precies op het eind" is juist het kenmerk waarop route
1 haar beste kandidaat kiest. In dezelfde seconde gaf een losse `0110` 1,45
g/s. De harde limiet van MAF staat op 0–655, dus 166 komt overal doorheen.
Hetzelfde bij `0115342E`: `0134` werd `127/65/21/163` waar het `127/211/128/9`
moest zijn — lambda 0,994 in plaats van 0,998, en dat is een verschil dat je op
een tegel niet ziet en in een rapport wél leest.

Dit is precies de fout die het commentaar boven deze functie sinds 26-07
aankondigt: *"of — erger — het framecijfer vormde toevallig een geldig
PID-nummer en er kwam een plausibele maar VERKEERDE waarde uit"*. Dat stond er
over onze eigen parsefout. Hier levert de adapter het materiaal aan.

**Waarom geen van de drie bestaande metingen dit ziet.**

- **Blok 10 vraagt solo.** `_snelheidVraag()` stuurt één PID per verzoek; de
  app polt in groepen van drie. De kloon struikelt alleen over
  multiframe-antwoorden, en die komen er bij één PID niet uit. Het oordeel
  *"de adapter is niet de beperking"* gaat dus over verkeer dat de app niet
  stuurt.
- **`foutPct` telt dit met opzet niet mee.** `notePids()` zegt het zelf: een
  ontbrekende PID is geen transportfout. Terecht — maar `onvolPct`, de teller
  die er wél voor bedoeld is, wordt in het hele testrunverslag nergens
  afgedrukt. Hij bestaat alleen als drempel in `pidlane-busgate.js` (40%) en
  `pidlane-onderdeel.js` (8%).
- **De groepsgrootte krimpt niet.** `batchOk()` wordt aangeroepen zodra er ≥1
  PID terugkomt, dus 2-van-3 geldt als succes en `batchGroep` blijft op 3
  staan. Uitgerekend drie is wat het antwoord over de zeven bytes van één
  CAN-frame duwt.

**Wat dit voor de kwaliteitsscore betekent.** `_qualBump()` doet +4 bij goed en
−12 bij mis. Bij 35% verlies is de verwachte drift 0,65·4 − 0,35·12 = −1,6 per
poll: de score van `0111` zakt naar 0 en blijft daar. Snoeien vraagt daarnaast
vijf missers áchter elkaar, en die vallen bij 35% ongeveer één keer per
tweehonderd polls. Dit is rekenwerk en geen meting — het staat hier omdat het
de volgende rit voorspelt en dus te toetsen is: verdwijnt de gasklep op deze
adapter uit de selectie met "geen data", dan is dat de adapter en niet de auto.

**Wat blok 10 wél goed zag.** Vier van de vijf rustmetingen bleven LET OP: na
trap 2 zat de latentie 78% boven trap 1 en hij zakte niet meer terug (35%, 61%
en 68% na de volgende trappen). Dat is exact waar die rustmeting voor gebouwd
is — *"een adapter die daarna niet meer bijkomt is een buffer die volloopt"* —
en het is de eerste keer dat hij op een tweede adapter aanslaat. De MX+ haalde
deze proef op 21-08 en 09-09 zonder blijvende oploop.

**Eén meting in het verslag klopte niet, en dat lag niet aan de adapter.** De
kop meldde *"10 minuten na de run opgeslagen"* terwijl er 39 seconden tussen de
laatste meetregel en het opslaan zat. `kloof` rekent vanaf de start van de run,
dus elke run die zelf lang duurt draagt die waarschuwing automatisch — en dan
gaat een terechte waarschuwing ruis betekenen.

**Wat er níét gemeten is.** Eén adapter, één auto, één stilstaande run van tien
minuten. Of dit onder rijbelasting erger wordt is onbekend. Dat de MX+ deze
echo nooit geeft is aannemelijk maar niet nagemeten: er is van die adapter geen
TX/RX-staart met dezelfde batches naast gelegd. En of groepsgrootte 2 het
werkelijk oplost volgt voor de meeste paren uit de bytetelling (`010C0D` is zes
bytes en past in één frame) maar niet voor alle: `0115`+`0134` is negen bytes
en blijft multiframe.

### De pakketnaam was nooit gecontroleerd — 12-09-2026

De inzending bij de Play Console strandde op *"Voer een geldige pakketnaam in.
Bijvoorbeeld com.example.myapp."* De eerste reflex was de bouwketen
verdenken — er komt een bestand uit en dat bestand deugde blijkbaar niet. Dat
bleek niet te kloppen, en dat is het leerzame deel.

**Nagemeten door `npx cap add android` met de eigen `capacitor.config.json`
na te draaien.** Capacitor zet de `appId` op drie plekken tegelijk:

```
android/app/build.gradle      namespace = "…"  en  applicationId "…"
android/app/src/main/java/…   de map waarin MainActivity landt
res/values/strings.xml        package_name en custom_url_scheme
```

Alle drie klopten, en droegen `app.pidlane.obd` — precies wat er in de config
stond. Er ging onderweg dus niets stuk. De naam zelf was het probleem: `app`
als eerste deel bootst de `.app`-TLD na, en `pidlane.app` is niet van ons.
Play wil omgekeerde domeinnotatie van een domein dat je bezit. Het is nu
`nl.pidlane.app`.

**Waarom dit hier staat en niet alleen in de changelog.** De naamwijziging is
een regel; het gat eronder is het punt. `build-apk.yml` had harde poorten op
targetSdk, op de permissieset, op de meetdienst en op de handtekening — en
géén op de pakketnaam. Uitgerekend het enige veld in de bundel dat **na de
eerste geslaagde upload onomkeerbaar vastligt**: Play knoopt er de vermelding
en de ondertekensleutel aan vast. Alles wat wél bewaakt werd is morgen nog te
repareren.

Dat is dezelfde vorm als de locatiepermissie van 10-09: een controle die niet
bestaat en een controle die niets ziet leveren hetzelfde op — een groene build
en een verrassing bij de upload. Er staan nu twee poorten:
`test-nativeschil.js` toetst de vorm van de `appId` vóór elke commit, en de
bundelstap leest de pakketnaam uit het **samengevoegde** manifest en legt hem
naast `capacitor.config.json`. Eén bron blijft de config; de poort vergelijkt
de twee uiteinden van de keten in plaats van de naam een tweede keer op te
schrijven.

**Wat deze poort níét belooft.** Hij toetst de vórm (twee delen of meer, elk
deel begint met een kleine letter, verder `a-z0-9_`, hoogstens 150 tekens).
Of Play een naam inhoudelijk accepteert — een eerste deel dat een TLD nabootst
van een domein dat je niet bezit — staat niet in een regex te vangen. Daarvoor
is de regel: omgekeerd domein, en een domein dat van jou is.

### De camera zat in de bundel en niet in de privacyverklaring — 11-09-2026

`build-apk.yml` zette `android.permission.CAMERA` in het samengevoegde
manifest — terecht, want de QR-scanner koppelt de sessie met een expert. In
`public/privacy.html` kwam het woord "camera" nul keer voor. Play leest die
pagina bij de beoordeling náást het manifest, dus dat is een afkeurgrond op
zichzelf, en wel de vervelendste soort: er gaat niets stuk, de app doet het
gewoon, en je hoort het pas als de inzending terugkomt.

Hetzelfde gold voor wat er op 11-09 bij kwam: de meetdienst van #18 brengt
`FOREGROUND_SERVICE_CONNECTED_DEVICE`, `POST_NOTIFICATIONS` en `WAKE_LOCK` mee.
Drie permissies, nul woorden in de verklaring.

**Waarom het kon ontstaan.** Het manifest wordt door een workflow-stap
samengesteld, de verklaring is met de hand geschreven, en niets koppelde de
twee. Dat is de vorm die dit hoofdstuk al drie keer beschrijft — twee lijsten
van hetzelfde zonder brug ertussen — alleen liepen ze hier niet uit de pas op
een getal maar op een permissie.

**Wat de brug is.** `test-privacydekking.js` leest de permissies uit
`build-apk.yml` zelf en eist per stuk een woord in `privacy.html` waarmee een
lezer de alinea erover terugvindt. Niet de permissienaam: die zegt een lezer
niets. De helft die het waard maakt is de andere kant op: een permissie die de
workflow injecteert en die níét in de dekkingstabel staat, is ook fout. Zonder
dat zou de test alleen dekken wat er op de dag van schrijven stond, en glipt de
vólgende toevoeging er net zo stil doorheen als CAMERA deed. Hij vond meteen
`INTERNET`, die ik zelf vergeten was op te schrijven.

De twee tegenproeven in `plmutate.sh` zetten allebei een echte fout terug: een
permissie erbij die nergens uitgelegd wordt, en het ene woord waarmee je de
WAKE_LOCK-alinea vindt dat bij een herschrijving verdwijnt.
### Het zout van de VIN werd niet getoetst — 11-09-2026

`test-vin-anoniem.js` is een van de zwaarste tests in deze repo: hij bewaakt de
regel die niet buigt. Hij toetste dat het pseudoniem 16 hextekens is, dat
dezelfde VIN hetzelfde id geeft, dat een andere VIN een ander id geeft, en dat
de ruwe VIN nergens meer in het verzonden record staat. Allemaal terecht.

**Allemaal ook groen zonder zout.** Valt `VL_VIN_ZOUT` weg uit
`_vlVinPseudoniem()`, dan is de uitkomst nog steeds 16 hextekens, nog steeds
stabiel per VIN en nog steeds uniek per auto. Elke toets blijft staan. Alleen
is hij dan een kale `SHA-256` van het chassisnummer — en een VIN heeft zo
weinig entropie (WMI, modeljaar, fabriek, volgnummer) dat een tabel hem
terugrekent. Dat is geen pseudonimisering meer, en dan klopt de
toestemmingstekst niet meer die de gebruiker heeft aangeklikt.

Dit is dezelfde vorm als de regel die er al staat: *de toets moet
onderscheiden, niet alleen kloppen*. Vier toetsen over hetzelfde onderwerp
zeggen niets als ze alle vier meebewegen met de fout. De vraag was nooit "komt
er een hash uit" maar "wat maakt deze hash anders dan de hash die iedereen kan
maken".

De toets die erbij kwam rekent de kale `SHA-256` in de test zelf uit en eist
dat het pseudoniem er níét gelijk aan is. De mutatie in `plmutate.sh` haalt het
zout weg en maakt hem rood.

**En dat gold breder.** Van de 107 tests hadden er 49 geen tegenproef. Daar
zaten de vier bij waar een stille fout niet "een knop doet het niet" betekent
maar "de klant betaalt dubbel" of "een chassisnummer verlaat het toestel": het
saldoslot, het proeftegoed, de VIN en de toestemmingstekst. Die vier hebben er
nu acht samen. De overige 45 zijn nog open werk; ze staan groen, maar of ze
rood kúnnen worden is voor die 45 nog steeds niet gemeten.

### Licht ging aan en meteen weer uit — 11-09-2026 (#141)

De knop hieronder is dezelfde dag teruggedraaid. Op het toestel bleek binnen
minuten wat de meting niet zag: de topbalk en de kaarten volgden het thema
netjes, maar **een groot deel van de app schildert zijn eigen donkere
achtergrond** terwijl de tekst erop wél meeschakelt naar bijna-zwart. Koppen als
*"Welk onderdeel?"*, *"Waarom kijk je naar deze auto?"* en *"Logboek"* stonden
donker op donker.

Geteld na de melding: **26 harde donkere achtergronden in `pidlane.css` en 31 in
acht modules.** Dat is een themaronde en geen reparatie, dus de weg naar licht is
dicht tot die er is. `plThemaZet()` en het lichte palet blijven staan — die
kloppen; alleen de knoppen in het menu zijn weg. Een eerder gemaakte keuze wordt
bij het starten opgeruimd, anders kijkt iemand morgen nog naar donkere tekst.

**De fout zat in de afweging, niet in de meting.** `bproef-contrast.js` telde
precies die teksten als **ONMEETBAAR** — ze liggen boven een `linear-gradient`,
en daar kan de probe niet doorheen kijken. Dat stond zo in de proef, zo in de PR
en zo in dit hoofdstuk: *"de dashboards zijn dun gedekt"*. En toch is de knop
bereikbaar gemaakt.

**Ik heb "onmeetbaar" gelezen als "waarschijnlijk in orde", terwijl het hele punt
van die categorie is dat je het niet weet.** Dat is dezelfde denkfout als de twee
fantoommetingen hieronder, alleen een laag hoger: daar mat ik de verkeerde
grootheid, hier wist ik dat ik iets niet mat en gaf ik het toch groen. De
categorie was er juist om dat te voorkomen.

Wat dat had moeten zijn: een categorie "onmeetbaar" is een **blokkade** voor een
feature die van die schermen afhangt, niet een voetnoot eronder. De proef meldt
het aantal nog steeds per scherm — 11, 8, 7, 18 — en die getallen waren groot
genoeg om de vraag te stellen.

**Wat er nodig is voordat licht terugkomt**, en dat is nu de inhoud van #141:

1. De 57 harde achtergronden vervangen door tokens, of de panelen die bewust
   donker zijn expliciet het donkere palet geven — zoals `#loginOv` dat al doet
   met een eigen tokenblok. Dat patroon staat er, het is alleen nooit
   doorgetrokken.
2. Een meting die dóór een verloop heen kijkt. Dat betekent gerenderde pixels
   lezen in plaats van `getComputedStyle` stapelen, en dat is een andere proef
   dan deze.

---

### Het lichte thema bestond en was onbereikbaar — 11-09-2026 (#141)

#141 vraagt: *"hoe kunnen de waardes en woorden beter leesbaar"*, en noemt twee
richtingen — een light thema, of een groter lettertype. **Beide bestonden al, en
geen van beide werkte.** De lettergrootte is hierboven opgelost (#192). Dit is de
andere.

Het lichte thema is volledig uitgewerkt in `pidlane.css`, alle tokens staan er.
Het was onbereikbaar door één regel:

```js
isDark = true;            // thema-knop verwijderd: altijd donker thema
```

`ns_theme` werd er drie regels boven wél uitgelezen, en daarna weggegooid.

**Drie plekken beweerden iets anders, en dat is waarom dit anderhalve maand
bleef staan.**

| plek | zegt |
|---|---|
| `pidlane-theme.js:12` | *"altijd donker thema"* ← wat de code deed |
| `pidlane-theme.js:213` | *"app gebruikt standaard het lichte thema"* |
| `pidlane.css:3` | `/* LIGHT THEME (default) */` |

Twee van de drie waren onwaar. Dit is dezelfde vorm als §11 en
`PIDLANE-WERK.md` de kop kostte: meerdere plekken die hetzelfde beweren, en dan
is de vraag welke klopt.

**De standaard blijft donker.** Iedereen die de app nu gebruikt heeft een donkere
app; die bij een update stilletjes laten omslaan is geen verbetering maar een
schrik. Wie licht wil, kiest het in het ☰-menu, naast de tekstgrootte.

**Nagemeten vóórdat het bereikbaar werd, en dat was de hele vraag.** Een thema
aanzetten dat half stuk is, is erger dan een thema dat uitstaat. Een
contrastmeting over het hoofdscherm en zes dashboards, in beide thema's, gaf
**één tekst onder 4,5:1 per thema** — niet meer:

```
donker   "🧠 Slim"        wit op #4d82ff     3,53:1
licht    "◉ Waakronde"   #7f93b8 op #f4f6fb  2,87:1
```

Allebei dezelfde oorzaak: een kleur met de hand opgeschreven in plaats van een
token. De waakronde-knop stond op twee kleuren uit het donkere palet. En "Slim"
liep op `--bl`, een token met twee tegengestelde eisen: in het donkere thema
moet hij **licht** zijn (hij staat daar als tekst op een donkere grond) en op
een gevulde knop moet hij **donker** genoeg zijn voor witte letters. Dat is
precies het "één ding heeft één betekenis" uit CLAUDE.md, en het kostte hier
3,53:1. Er is nu een tweede token, `--blv`, voor blauw waar wit bovenop komt.

Onderweg bleek ook `var(--ac, #4d82ff)` op drie plekken te staan, en **`--ac`
bestaat nergens**. De fallback wint dus altijd, en dat is een vaste kleur uit
het donkere palet — onzichtbaar zolang de app toch donker was.

**Twee keer mat de proef het verkeerde, en dat is de les die blijft.**

1. De eerste versie nam de eerste laag met alpha > 0 als ondergrond.
   `rgba(255,255,255,.04)` werd zo *"wit"*, terwijl het een sluier van 4% over
   een donkere grond is. Uitkomst: **22 bevindingen die geen van alle
   bestonden**, met kleuren en verhoudingen erbij die er overtuigend uitzagen.
2. De tweede versie liep dwars door een `linear-gradient` heen naar de body,
   want een verloop staat in `background-image` en niet in `backgroundColor`.
   In het donkere thema kwam dat toevallig goed uit; in het lichte gaf het tien
   nieuwe fantomen op panelen die juist een donker verloop dragen.

Beide keren zag de meting er groen en precies uit. Een getal met twee decimalen
is geen bewijs dat het de goede grootheid meet. `bproef-contrast.js` telt een
tekst boven een verloop daarom als **onmeetbaar** en niet als goed, en blok 3
zet een echte fout terug om te laten zien dat hij rood wordt.

**Wat dit niet dekt.** Op de vier dashboards is maar één tot vijf teksten
werkelijk gemeten; de rest ligt boven een verloop en telt als onmeetbaar. Daar
zegt deze proef dus weinig. Een meting die wél door een verloop heen kijkt zou
de gerenderde pixels moeten lezen, en dat is een andere proef.

---

### De deelkaart kostte de verbinding — 11-09-2026 (#132)

Zeven van de zeven afwezigheden in de logboeken van 11-09 lieten hetzelfde zien:
de SPP-socket valt om binnen 2 tot 7 seconden ná het wegschakelen, en de app
herverbindt meteen — terwijl het proces aantoonbaar doorliep, want hij logde die
herverbinding zelf.

Het opslagvenster van Android **is** zo'n wegschakeling. De meetdienst uit #18
neemt dit niet weg: die houdt het proces in leven, niet de socket.

Daarom gaat een bestand nu rechtstreeks naar `Documenten/PidLane/` zodra er een
verbinding staat. Staat er geen verbinding, dan blijft de deelkaart wat hij was
— met *"Opslaan in Bestanden/Drive"* erin, en dat is een mogelijkheid die we niet
weggooien voor een probleem dat op dat moment niet bestaat.

Mislukt het rechtstreeks schrijven, dan valt hij terug op de deelkaart. Een
herverbinding is vervelend; een bestand dat nergens landt is erger.

**Nog steeds niet gemeten: het opslagvenster zelf.** Alle zeven waarnemingen
komen van de achtergrondstap, niet van een druk op Opslaan. Het mechanisme is
hetzelfde en de voorspelling is helder, maar voorspellen is geen meten. Die
proef kost niets: sla tijdens een rit één keer op en kijk of er nog een
herverbinding volgt.

---

### Blok 3 wist niet achter wie het wachtte — 11-09-2026 (#159)

De meting van 09-09 meldde *"bus geclaimd, maar pas na 2098 ms wachten"* zonder
te kunnen zeggen achter wie. De reden stond in de meting zelf: de houder werd
pas **ná** `wait()` uitgelezen, en bij een geslaagde claim is dat per definitie
`testrun-sweep` — de eigen naam, elke keer.

De houder wordt nu vóór het wachten vastgelegd én tijdens het wachten
bemonsterd. Dat tweede is nodig omdat het slot binnen die twee seconden van hand
kan wisselen: één naam aan het begin zegt dan niet waar de tijd heen ging. De
rij vóór ons gaat er ook bij, want een lange wachttijd achter een legitiem lange
lezer is geen defect maar de prijs van een volle bus — en dat onderscheid was
precies wat #159 openhield.

---

### Tekstgrootte L sneed de onderkant af — 11-09-2026 (#192, #141)

S/M/L schalen de hele app met `zoom` op `body`. Dat werkt, op één soort lengte
na. **`zoom` vermenigvuldigt de uitkomst van een berekening, maar `100dvh`
blijft de hele viewport.** Alles wat zijn hoogte rechtstreeks uit de viewport
haalt is bij L dus 13% te lang, en dat teveel valt er onderaan uit.

Gemeten op 360×640 met een navigatiebalk van 48px:

```
M   zoom 1      .app eindigt op 592px    48px vrij       ok
S   zoom 0,9    .app eindigt op 533px   107px vrij       ok, maar 59px verspild
L   zoom 1,13   .app eindigt op 723px    83px TE LAAG    FOUT
```

De rekensom eronder: bij L stond er `calc(100vh - 42px)` = 598px, en daar
tekende de browser 598 × 1,13 = 676px van, op een scherm van 640.

**Dit is #58, één laag hoger.** De basisregel bij `.app` draagt al sinds 29-08
een commentaarblok met precies deze fout erin: *"`.app` werd net zoveel te lang
als de balk hoger was, en die overlengte viel er onderaan uit."* De reparatie
daarvan was `--pl-top` plus `100dvh` plus `--pl-sab`. En daarboven stond, sinds
een eerdere ronde, deze regel:

```css
body.uiL .app{ height:calc(100vh - 42px); min-height:calc(100vh - 42px); }
```

Die overschrijfregel bracht alle drie de dingen terug die de basisregel had
opgelost: `100vh` in plaats van `100dvh`, geen `--pl-sab`, en de balkhoogte met
de hand. **Een override die een gerepareerde regel omzeilt, herstelt de bug** —
en hij doet dat onzichtbaar, want de basisregel eronder bleef kloppen en de test
die hem bewaakte keek naar die basisregel.

**De reparatie is niet per regel compenseren maar één coördinatenstelsel.**
Binnen een `zoom: Z` leeft alles in gezoomde px. Dan is de viewport daar
`100dvh / Z` en zijn de veilige zones `--pl-*-fysiek / Z`. Met die twee
omrekeningen — `--pl-vh`, en `--pl-sat`/`--pl-sab` gedeeld door `--pl-zoom` —
kloppen álle bestaande formules ongewijzigd en is er niets per-L te regelen. De
override is weg, en de balkhoogte is een token (`--pl-topbar`) zodat `.topbar`
en `--pl-top` niet meer uit elkaar kunnen lopen.

Nagerekend voor L: 566,4 − 63,2 − 42,5 = 460,7 × 1,13 = **520,6px**, en de
werkelijk beschikbare ruimte is 640 − 71,5 − 48 = **520,5px**.

**S won er trouwens ook bij.** Daar bleef 59px onderaan ongebruikt — geen
zichtbare fout, wel schermruimte die je op een telefoon niet hebt. Alle drie de
maten eindigen nu op precies dezelfde rand.

**En wat de proef eerst verkeerd deed, want dat is de duurste les.**
`bproef-schermranden.js` meet nu op S/M/L. De eerste versie las de grens waar de
navigatiebalk begint uit `--pl-sab`. Toen dat als tegenproef werd nagemeten met
een `--pl-sab` die de zoom níét meerekent, bleef hij groen: de app schoof mee én
de grens schoof mee, 586 tegen 586. **Die proef mat of de app met zichzelf
klopte, niet of hij boven de balk bleef** — precies de vorm die CLAUDE.md
waardeloos noemt. De grens komt nu uit de navbalkhoogte die de proef zelf zet;
met dezelfde mutatie wordt hij dan 586 tegen 592 en dus rood.

**Wat dit niet oplost.** #141 noemt twee richtingen: een groter lettertype én een
light thema. Dit is de eerste. Het tweede raakt `pidlane.css` in de volle
breedte en is een eigen ronde waard. Of de stap van 1,13 gróót genoeg is voor wie
hem nodig heeft, is bovendien geen meetvraag maar een oordeel van de gebruiker —
tot nu toe was hij onbruikbaar, dus dat oordeel is er nog niet.

---

### De keten is rond: het rapport haalt nu een model — 11-09-2026 (#196, #188)

De ronde hierboven leverde de bevinding; dit is wat ermee gedaan is. Twee rondes
bouwden de aanlevering en hingen hem in `apiFetch()`, en §11 noteerde erbij dat
hij **nog door geen enkel model gelezen** was. Dat lag niet aan de aanlevering.
Het ritrapport viel om vóór de AI-call, en dat is het pad waar de gaten en de
dekking het meest te vertellen hebben.

**Waarom `ritLogs` gesplitst is en niet gefilterd.** Het issue bood twee wegen:
de onderbrekingsregel weghalen, of eromheen filteren op de plekken waar fases
verwacht worden. Geen van beide is gekozen.

Weghalen gooit het enige weg dat `ritPauzeTotaal` en `ritOnderbrekingen` níét
weten: **wannéér** het gat viel, dus in welke fase. Juist die plaats is wat een
dun gemeten fase onderscheidt van een sensor die uitvalt — vals alarm nummer 1
uit #188 hierboven.

Filteren lost de crash op en laat de oorzaak staan. Er zouden dan drie
leesplekken zijn die moeten ONTHOUDEN dat er twee soorten regels in één lijst
zitten, en het vergeten daarvan is precies deze bug. Dat is de vorm die CLAUDE.md
met *"één ding heeft één betekenis"* verbiedt, en die in dit project al drie keer
een bug was.

Dus: `ritLogs` draagt fases, `ritPauzeLog` draagt onderbrekingen — met de
fase-index erbij. De leesplekken kloppen nu van constructie. En omdat
`ritOnderbrekingen` een tweede teller van precies die lijstlengte was, is hij
vervangen door `ritPauzeLog.length`: één teller minder die uit de pas kan lopen.

**Wat er onderweg nog meer bleek te ontbreken, en dat is de duurdere helft.**
De crash was zichtbaar. Dit niet: naar het model ging alleen het **gemiddelde**
per sensor, terwijl het tekstbestand dat de gebruiker leest min en max wél had.

```
in het bestand:  • Toerental: gem=1500 rpm, min=800, max=4200
naar het model:  Toerental=1500rpm
```

Een gemiddelde verstopt de piek waar een analyse over hoort te gaan. 88 °C
gemiddeld met een uitschieter naar 118 °C leest als *"koelwater in orde"*. Mens
en model lezen nu dezelfde cijfers, inclusief het aantal metingen per sensor —
want een fase met 12 metingen draagt een ander gewicht dan een met 118.

Het weggevallen deel staat er per fase bij als **feit**, niet als oordeel: het
wegen gebeurt door de weegregels die `PLAanlevering` al meestuurt, en dat oordeel
twee keer uitrekenen zou dezelfde fout zijn als hierboven.

**En de stille catch die dit anderhalve dag onzichtbaar hield.** Het
foutafhandelingsblok rond de AI-call schreef bij élke fout *"Rapport klaar (geen
AI beschikbaar)"* — een tegoedfout, een netwerkfout en een crash in de opbouw
kregen alle drie dezelfde geruststellende tekst. Daardoor stond #196 als één
regel in het logboek en zag de gebruiker alleen dat er niets kwam. De boodschap
van de fout gaat nu mee, in het log én in het tekstbestand.

Er staat nu ook een vangnet om de opbouw heen. Niet om de crash te verbergen —
die is bij de bron weg — maar omdat een rit dertien minuten kost en die data weg
is zodra het scherm dicht gaat. Valt de opbouw alsnog om, dan komt het
tekstbestand er en gaat de reden het log in.

**Waar dit getoetst is, en waar met opzet niet.** `test-ritrapport.js` rijdt in
node een hele rit met een echte onderbreking (via `visibilitychange`, niet via
een nagebouwde lijst) en toetst de vorm, de cijfers en de gattoewijzing — 25
toetsen, vijf mutaties in `plmutate.sh`. `bproef-ritrapport.js` doet in de
draaiende app wat in node niet kan: `generateRitRapport()` tot aan de
verzendlaag, met `plFetch` als opvangbak. Dáár is voor het eerst te zien dat het
`AANLEVERING`-blok in de systeemprompt van een ritrapport staat. Nagemeten door
de haak in `apiFetch()` op `if(false)` te zetten: dan wordt hij rood, met de
gemeten systeemprompt erbij.

**En de tweede lezer van dezelfde rit, die al die tijd niets kreeg.** Naast het
ritrapport is er een tweede consument van `ritLogs`: de proefrit vanuit de
koopcheck. Die las per fase `l.samenvatting || l.desc` — twee velden die
**niets in deze app ooit zet**. `analyseRitFase()` schrijft `fase`, `duur`,
`stats` en `aiAnalyse`.

```
wat de koopcheck kreeg:  "Stationair:  | Optrekken: "
```

Fasenamen met niets erachter, in het eindoordeel over een aankoop. De vangregel
eronder — `tech || 'Proefrit voltooid (geen afwijkingen geregistreerd)'` — sloeg
nooit aan, want `tech` was niet leeg: er stonden fasenamen in. **Een lege uitslag
die er gevuld uitziet** is dezelfde vorm die #188 duur maakt: een gemist defect
ziet er precies zo uit als een goede uitslag. Er staat nu `aiAnalyse` in, de
duiding die `_faseLokaleDuiding()` per fase toch al berekende.

Dat dit naast de crash stond is geen toeval. Beide zijn dezelfde soort fout —
een leesplek die aannames doet over de vorm van `ritLogs` — en beide waren stil.

**Wat dit niet oplost, en het is de vraag die ertoe doet.** Dat het blok in de
prompt staat, is de koppeling — niet de uitkomst. Of een rapport er werkelijk
anders van wordt, staat alleen in de tekst die eruit komt, en dat is een vraag
voor een rit. Een rapport dat netjes verschijnt en een gat als defect uitlegt is
nog steeds fout, alleen minder zichtbaar fout dan geen rapport.

---

### De eerste rit met de meetdienst leverde geen rapport — 11-09-2026 (#196, #18)

Verse installatie na het samenvoegen van #194 en #195, Mazda CX-5, rit-analyse
van 15:12 tot 15:21. De gebruiker schreef bovenaan het logboek: *"Geen rapport
na analyse"*. Drie dingen kwamen uit deze dertien minuten, en ze wijzen alle
drie een andere kant op.

**1. De meetdienst draaide, voor het eerst op een echt toestel.**

```
[15:15:37] 📴 De app was 38 s weg en de meetlus liep gewoon door (37 hartslagen)
[15:15:37] 🛰️ native: 38 s doorgelopen, 0 s stil (37 slagen) | webview: 0 s stil
           — beide liepen door: de meting overleeft het wegschakelen
```

`CAMPAGNE` zei: *"DE MEETDIENST IS NOG NOOIT OP EEN TOESTEL GEDRAAID."* Dat is
niet meer waar. Android accepteert de service, de Capacitor-brug antwoordt,
`PLMeetdienst.oordeel()` levert een oordeel en `PLAchtergrond` zet het naast zijn
eigen hartslag in één regel. De hele keten van Java tot logregel werkt.

**En toch zegt die regel niets over #18.** 38 seconden is te kort. De aanlooptijd
die we eerder maten was 36 s (02-09) en 50 s (09-09) — de tijd die de app nog
doorliep vóórdat Android hem stilzette. Deze onderbreking valt daar middenin, dus
de app is waarschijnlijk nooit in het venster geweest waar het eerder misging.
Dat de webview 0 s stillag is een uitspraak over de duur van de onderbreking en
niet over de foreground service. De drie uitkomsten die `CAMPAGNE` beschreef zijn
geen van drieën aangetoond.

Dit is precies de vorm waar dit hoofdstuk vol mee staat: een groene meting die
over iets anders gaat dan waar hij op lijkt te slaan. Een volgende meting heeft
minstens drie minuten nodig, want de vergelijkingsgetallen zijn 120 s en 182 s.

**2. Het ritrapport viel om, op diezelfde onderbreking.**

```
[15:21:14] Rit analyse gestopt — rapporttype kiezen
[15:21:16] App fout: Cannot convert undefined or null to object
```

`ritLogs` draagt twee soorten regels. De fase-regel heeft `stats`, de
onderbrekingsregel (`{t, type:'onderbreking', sec}`) niet — en
`generateRitRapport()` leest ze allebei alsof het fases zijn. `Object.values(undefined)`
gooit, en het rapport is weg vóór de AI-call. Uitwerking in #196.

`git blame` zet beide regels op 03-09, de basis van de huidige historie. Het is
dus geen regressie van vandaag maar een bestaande fout die nu pas opviel —
vermoedelijk omdat er zelden een hele rit mét achtergrondperiode werd afgemaakt.

**De wrange kant is het vermelden waard.** #188 is er net op gebouwd om die
onderbreking aan de AI door te geven. Hier haalt het rapport de AI-call niet eens,
door diezelfde onderbreking. De aanlevering is daarmee nog steeds door geen enkel
model gelezen: dat was de enige openstaande vraag van #188 en hij staat er nog.

**3. Twee lambdasensoren gaven niets, en dat is nu zichtbaar.**

```
[15:17:49] 🧹 Sensor 0124 (Lambda B1S1 (breedband)) opgeruimd: 5 pogingen plus 5 herkansingen
[15:18:50] 🧹 Sensor 0114 (O2 sensor B1S1) opgeruimd: 5 pogingen plus 5 herkansingen
```

De opruimer deed wat hij hoort te doen. Wat er nieuw aan is: dit zijn precies de
sensoren die `ANALYSE_PIDS.brandstof` en `.emissie` nodig hebben, en de dekking
uit #195 zou ze nu bij `ONTBREEKT` zetten met *"uitgevraagd, maar de sensor
antwoordt niet"*. Dat is de eerste keer dat zo'n uitval een analyse zou bereiken
in plaats van alleen het logboek — als het rapport er was gekomen. `AUTO_KENNIS`
noteert voor Mazda dat B1S1 daar de breedband (0124) is en niet 0113, dus dat de
app hem uitvroeg klopt.

---

### Alles wat de app over zijn meting wist, ging naar één lezer — 11-09-2026 (#188)

De app weet sinds weken hoe goed zijn eigen meting was. `PLRit` telt loopgaten,
meetgaten en herverbindingen. `PLAchtergrond` weet hoe lang de app weg was en —
sinds de hartslag van 08-09 — hoeveel daarvan de meetlus wérkelijk stillag.
`plGatDuiding()` legt die twee naast elkaar en beantwoordt daarmee de vraag
*waardoor* een gat er is: de telefoon die bevroor, of de bus die niets gaf.
`buildQualityReport()` zegt per sensor of de waarde te vertrouwen is.
`supportedPIDs` zegt wat de auto überhaupt kan.

**Dat ging allemaal naar precies één lezer: het testrunverslag.** De AI-analyse
kreeg er niets van mee. Een rapport kon dus geschreven worden over een reeks met
een gat van twee minuten erin, zonder dat er in de prompt stond dat dat gat er
was — laat staan waardoor.

**Vier vormen waarin dat misgaat, en de tweede is de duurste.**

1. Een gat leest als een sensor die uitvalt; een waarde die na een herverbinding
   springt leest als een defect. Dat is een vals alarm met een factuur eronder.
2. Een sensor die niet in de selectie stond leest als *"niets gevonden, dus in
   orde"*. Dat is het spiegelbeeld — een gemist defect — en het ziet er precies
   zo uit als een goede uitslag.
3. De vraag zelf stond nergens. Elk van de twintig aanroepplekken schreef met de
   hand in proza op wat er geanalyseerd moest worden.
4. Het `DATAKWALITEIT`-blok ging mee als de aanroeper eraan dácht. Dat is geen
   dekking maar een gewoonte.

**De oplossing is geen zesde promptregel maar één eigenaar.**
`pidlane-aanlevering.js` (`PLAanlevering`) is de enige plek die antwoord geeft
op *"wat weet de AI over de kwaliteit van deze meting"*, en hij hangt op één
punt in — in `apiFetch()`, naast de rijsituatie en de meetcontext — zodat geen
aanroepplek hem kan vergeten. Zelfde vorm als `pidlane-achtergrond.js` koos voor
de vijf `visibilitychange`-luisteraars: de deelnemers doen hun eigen werk, het
oordeel staat op één plek.

Het blok draagt zeven delen: de vraag, het meetvenster, de **dekking** (welke
sensoren deze analyse nodig had en welke daarvan ontbreken, mét de reden), de
**onderbrekingen** met hun naam, het bestaande kwaliteitsblok, de
correlatiebevindingen, en vijf weegregels die zeggen wat er per geval níét
geconcludeerd mag worden.

**Drie beslissingen die de moeite van het onthouden waard zijn.**

- **De reden waaróm een sensor ontbreekt is de hele waarde van dat blok.**
  Niet-ondersteund, niet-geselecteerd en geen-antwoord leiden tot drie
  verschillende adviezen, en de volgorde van de controles ligt daarom vast:
  eerst ondersteuning, dan selectie, dan het antwoord. Andersom zou een sensor
  die de auto niet heeft een monteur naar een knop sturen die niets oplost.
- **Is `supportedPIDs` leeg, dan wéten we het niet.** `ondersteuningBekend` is
  dan `null` en niet `false`, en het blok zegt het erbij. Een lege verzameling
  als *"de auto kan niets"* lezen verklaart elke ontbrekende sensor weg, en dat
  is de gevaarlijkste kant om op te vallen.
- **Of een wáárde bruikbaar is, vragen we aan `assessPidQuality()` en niet aan
  `_pidHealth`.** Die twee lijken hetzelfde maar beantwoorden een andere vraag:
  `_pidHealth` gaat over of de sensor er ís (het oordeel van de
  gezondheidscheck bij het verbinden, soms minuten oud), `assessPidQuality()`
  over de waarde die er nú staat. Zonder dat onderscheid zegt de dekking
  "geleverd" over een waarde die het kwaliteitsblok drie regels verderop
  uitsluit.

**Standaard aan, met een opt-out — en dat is met opzet omgekeerd.** Promptcaching
staat hier uit (§8), dus elke regel gaat bij elke analyse opnieuw over de lijn en
kost geld. De verleiding is dus het blok alleen mee te sturen waar de aanroeper
zegt dat het nodig is — en dat is exact de gewoonte die onder punt 4 hierboven
misging. De module beslist het daarom zelf, op één meetbaar gegeven: **is er
gemeten.** Staat er niets in de selectie en is er geen historie, dan is het blok
leeg en betaalt de verbindingsvraag uit `pidlane-btflow.js` er niet voor. Zegt
een aanroeper wél wat hij wil laten analyseren (`vraag` of `set`), dan komt het
blok er altijd — juist dan, want *"je vraagt een oordeel over een meting die er
niet is"* is op dat moment het nuttigste dat een model kan horen.

**En een tegenproef die eerst niet deugde.** De eerste versie van de controle op
de haak keek of de tekst `PLAanlevering.blok` in `apiFetch` stond. Die is
nagemeten door de haak op `if(false)` te zetten, en hij bleef groen: hij bewees
dat er een regel stond, niet dat die regel iets deed — precies de proef die
CLAUDE.md waardeloos noemt. `bproef-aanlevering.js` doet het nu als gedrag:
`plFetch` wordt onderschept, `apiFetch()` draait voor het overige echt, en er
wordt gekeken of het blok in de `system` staat die verstuurd zou worden. Geen
byte naar Anthropic, geen tegoed. Diezelfde ingreep maakt hem nu wél rood.

Blok 5 doet daarom alleen nog wat alleen daar kan: op een echte rit de
gatentelling van de aanlevering naast die van `PLRit` en `PLAchtergrond` leggen.
De verzendlaag onderuit halen midden in de app van een klant hoort niet bij een
testrun.

### De aanroepkant: twaalf analyses zeggen nu wat ze wilden meten — 11-09-2026 (#188)

De ronde hierboven bouwde de aanlevering en hing hem in `apiFetch`. Daarmee
kreeg elke analyse het meetvenster, de onderbrekingen, de datakwaliteit en de
bevindingen — maar **niet de dekking**, want die hangt af van wat de aanroeper
wilde meten en dat wist niemand. Dit is het tweede deel: de aanroepplekken
zeggen het.

**Ze zeiden het trouwens al.** Elke analyse in deze app noemt zijn PID-set één
regel hoger: `ensurePIDsActive('brandstof')`, `('totaal')`, `('rit')`,
`('accu')`, `('emissie')`. Een aanroeper geeft nu die naam door en niets meer:

```js
await callAI(prompt, el, { vraag: '…', profiel: 'totaal' });
```

Daardoor is de dekking geen tweede lijst die iemand moet bijhouden maar een
gevolg van een keuze die er al stond. Verandert `ANALYSE_PIDS`, dan verandert de
dekking mee. `PLAanlevering.profielSet()` vertaalt de naam op precies één
manier — `BASIS_PIDS ∪ ANALYSE_PIDS[profiel]`, dezelfde vereniging die
`relevantSupportedPIDs()` als basis neemt.

**De kern is ongefilterd, en dat is het hele punt.**
`relevantSupportedPIDs()` filtert die basis daarna door de PID-gate en vult hem
aan met wat de auto verder nog levert. Dat is de goede lijst om te **meten** en
de verkeerde om dekking aan af te lezen: alles wat de auto niet heeft of wat de
gate afkeurt, is er dan al uit. De sensoren die in het blok hóren te staan zouden
onzichtbaar zijn, en dan meldt de dekking vrolijk "compleet" over een analyse die
de helft mist.

**Twaalf paden wél, twee met opzet niet.** Wél: brandstofanalyse, AI-monteur,
Total Check, datalog, diepe storingscheck, ritrapport, caravanrapport,
onderhoudsadvies, EV/accu-check, lange-rit-check, koopcheck en de
AI-Automonteur (die laatste zonder profiel — hij draait op wat er op dát moment
in de selectie staat, en een profielnaam zou daar een dekking beloven over een
set die de vraag nooit opvroeg; een verkeerde dekking is erger dan geen).

Niet: de verbindingsvraag in `pidlane-btflow.js` — die gaat niet over
sensordata. En de oorzakenlijst in `pidlane-diagnose.js`, en dáár zit een echte
botsing: die aanroep vraagt om **uitsluitend een JSON-array**, terwijl de
weegregels om uitleg in woorden vragen. Een model dat netjes toelicht dat iets
niet beoordeeld is, levert JSON op die `parseCausesJSON()` weggooit. Dat pad
bouwt zijn eigen dekkingslijst al in de prompt (✅/⚠/❌) en verliest er dus
niets mee. Allebei krijgen `{meet:false}`, met de reden erbij in de code.

**Een typefout in een profielnaam is de stille fout van deze ronde**, en de enige
die niet met gedrag te vangen is: `profielSet()` geeft dan `null`, `dekking()`
geeft `null`, en het blok gaat gewoon mee — zonder dekking, zonder melding, tot
iemand dat ene knopje indrukt. `test-aanlevering.js` leest daarom de bron en
toetst dat elke `profiel:'x'` in de modules ook in `ANALYSE_PIDS` staat. Dat is
broncode lezen, en het is hier de juiste vorm: de vraag is of een naam in een
tabel voorkomt, en dat is een statisch feit. Blok 5 doet hetzelfde op de rit met
`window._laatstProfiel`, dus daar wordt het ook op de echte naam betrapt.

De eerste versie van die scan sloeg trouwens meteen alarm — op
`'Pollprofiel: ' + p.emoji` in `pidlane-diagbundel.js`. De regex was te los en
las een stuk tekst in een string als een sleutel. Vandaar dat hij nu een
object-context én een kale kleine-letternaam eist.

---

**Wat deze twee rondes samen niet oplossen.** Of een rápport er werkelijk anders
van wordt, is hier niet te meten. `test-aanlevering.js` toetst de regels in node
(43 toetsen, acht mutaties in `plmutate.sh`) en `bproef-aanlevering.js` de
koppeling in de draaiende app (27 toetsen, met de haak én de trechter `callAI()`
als gedrag). Wat een model met die tekst doet, staat alleen in de tekst die eruit
komt — dat is een vraag voor `CAMPAGNE` en staat daar.

En acht aanroepplekken draaien nog op de standaard: ze krijgen wél het
meetvenster, de onderbrekingen, de datakwaliteit en de weegregels, maar geen
dekking. Dat is voor de meeste terecht — een herzien rapport, een lease-check, de
klimaatcheck — maar de twee deep-log-paden in `pidlane-koopcheck.js` analyseren
een ópgenomen dataset, en wat dáár de dekking van is, is een andere vraag dan wat
er nu in de selectie staat. Dat is niet opgelost en het heeft geen issue: het
wacht op de vraag of een opname zijn eigen dekking hoort te dragen.

---

### De scanvlag was op één plek aangesloten — 11-09-2026 (#191)

Gemeld uit het gebruik: *bij diep zoeken op de PID-keuzepagina gaat de ECU
tijdelijk veel lege antwoorden teruggeven, en die dip genereert meerdere
waarschuwingen in rapporten.*

Dat is precies het mechanisme van de adresscan hierboven (04-09, *"Elke scan
mislukte, en dat lag niet aan de adressen"*), oorzaken 3 en 4 — alleen was de
reparatie daar nooit op dit pad aangesloten.

`deepRefreshPIDs()` pollt na de twee discovery-rondes nog **96 PIDs** los
(`0x01`–`0x60`). De meeste bestaan op een gegeven auto niet, dus die lege
antwoorden zijn het meetresultaat. Twee bewakers lezen ze anders:

| bewaker | wat hij ervan maakt |
|---|---|
| `PLBus.note()` | telt ze als fout → `foutPct` naar ~100% → `PLBusGate` dicht → waakronde en watchers melden gezonde sensoren als uitgevallen |
| `trackBtQuality()` | zes lege op rij = "socket dood" → volledige herverbinding, midden in de scan |

Allebei houden zich stil zodra `window._plScanActief` aan staat. Die vlag
bestond sinds 04-09 en werkte — maar hij stond op precies één plek, in
`PLKaart`.

**De val zit niet in de vlag maar in wat hij wegneemt.** `_plScanActief` zet de
dode-socket-detectie uit. Wie hem aanzet en verder niets doet, ruilt valse
waarschuwingen in voor een scan die stilletjes doorploetert op een verbinding
die al weg is: dezelfde fout in spiegelbeeld, en stiller — je merkt hem pas als
de rit voorbij is. `PLKaart` loste dat op met een `ATI`-hartslag (elke 60
commando's, of na 25 lege op rij; afbreken na twee stille).

`pidlane-scanslot.js` maakt van die drie dingen één plek, en ze zijn niet los
te krijgen: je kunt de vlag niet aanzetten zonder het vangnet mee te krijgen.
`doe()` geeft je een `stuur()`, en dát is het enige punt waar een commando de
bus op gaat — wie eromheen `sendCmd()` aanroept doet dat zichtbaar.

1. busslot claimen, en blijven aantikken met `PLBus.raak()` zodat de noodrem
   (`MAX_HOLD_MS`, drie minuten) het slot niet halverwege onteigent — 96 PIDs
   × tot 800 ms komt daarbij in de buurt
2. `window._plScanActief` aan, en in een `finally` weer uit
3. de `ATI`-hartslag als vervanging voor het vangnet dat punt 2 weghaalt

**Nestelen moet kloppen.** Draait er al een scan, dan stond de vlag al aan en
zet deze `finally` hem níét uit — anders zet de ene scan het vangnet van de
andere terug terwijl die nog midden in een adressweep zit. Daarom onthoudt
`doe()` wat er stond.

**Alleen de 96-sweep gaat erdoorheen.** `discoverPIDsBitmap()` en
`discoverPIDsDirect()` vragen tien bekende PIDs, hebben het probleem niet, en
houden dus hun gewone bescherming. Een vlag aanzetten voor code die hem niet
nodig heeft is vangnet weggeven voor niets.

**`PLKaart` staat nog op zijn eigen uitvoering.** Die is in een rit getoetst, en
verhuist pas als daar een reden voor is die groter is dan netheid. Wat er nu
staat is de plek voor elke nieuwe scan; dat er twee uitvoeringen zijn is
bekend en opgeschreven in plaats van stilzwijgend.

**Wat er niet mee gemeten is:** of de dip werkelijk uit de rapporten verdwijnt.
Dat leest af aan de blok 5-proef op `PLBusGate` en aan de waakrondemeldingen,
en het vraagt een rit met een druk op *Diep zoeken*.


### Twee keer op één dag de vraag: welke schil draait dit? — 11-09-2026 (#18)

Bij de meetdienst en later bij de wake lock stond dezelfde vraag op tafel:
*draait deze meting op de nieuwe APK of op de oude?* Beide keren was dat uit
het testrunverslag niet te halen. Er staan twee versienummers in de kop —
`TESTRUN_VERSIE` en `APP_VERSION` — en die komen allebei uit de **webpagina**.
Op elke schil zijn ze gelijk.

**Dat is geen schoonheidsfoutje.** Een native wijziging zit uitsluitend in de
APK, terwijl de pagina los bijlaadt. Draai je de nieuwe pagina op een oude
schil, dan meet je oude native code terwijl het verslag er nieuw uitziet. De
tweede keer kostte dat bijna een verkeerde conclusie: de rit van 12:33 leek een
meting mét wake lock, en de enige reden dat dat klopte was dat de bestuurder de
APK inderdaad had bijgewerkt — niet iets wat het verslag zei.

De build-workflow schrijft `apk/version.json` naar R2 met precies dit doel. Het
commentaar daar zegt het letterlijk: *"dat was precies wat vandaag ontbrak toen
de vraag was of het toestel de nieuwe APK had"*. De Worker serveert het al op
`/version.json`. Alleen keek de app er nooit in.

`pidlane-schil.js` legt daarom twee getallen naast elkaar:

| | waar het vandaan komt |
|---|---|
| `bouw()` | de `versionCode` van de draaiende schil, via Capacitor `App.getInfo()` |
| `nieuwste()` | de `versionCode` die de Worker uit R2 serveert |

De kop van het verslag draagt vanaf nu een regel `APK : build 438 (3.0.0)`, en
blok 5 zegt het **vóór** de rit als de schil achterloopt — een kop lees je pas
als er al gereden is.

**De valkuil zit in het derde antwoord, niet in de eerste twee.** Een
achterstand van nul omdat er niets op te halen viel, leest als "je bent bij".
Daarom is `achterstand()` `null` zodra één van beide getallen ontbreekt, geeft
`bouw()` `null` in plaats van 0 bij een onleesbare build, en boekt de proef
"niet te vergelijken" als LET OP met de reden erbij. Dat is dezelfde regel als
overal in dit dossier: niet-gemeten is geen nul.

**Vooruitlopen is expliciet geen fout.** Een zelf gebouwde schil ligt vóór op
R2; dat mag, maar het hoort zichtbaar te zijn, want wat je dan meet heeft
niemand anders.

Onderweg gerepareerd: `test-achtergrondproef.js` zocht zijn proef met een
filter op issue en nam daarvan de eerste. Er staan nu drie proeven onder #18,
dus dat filter pakte de eerste die toevallig bovenaan stond. Hij zoekt nu op
naam, en `test-blok5lijst.js` bewaakt al dat namen uniek zijn.

### De renderer wordt stilgezet, niet afgeknepen — en de wake lock ontbrak — 11-09-2026 (#18)

De meetdienst van gisteren heeft zijn eerste rit gedaan, en hij heeft de vraag
beantwoord waar hij voor gebouwd is. Drie afwezigheden in één sessie, SM-S947B
op Android 16, APK build #437, melding zichtbaar in de statusbalk.

| tijd | app weg | proces (native hartslag) | webview |
|---|---:|---|---|
| 10:46 | 77 s | 77 s door, 0 s stil (78 slagen) | 59 s door, 18 s stil |
| 10:52 | 310 s | 310 s door, **0 s stil** (310 slagen) | 59 s door, **251 s stil** |
| 11:02 | 485 s | 222 s door, **34 s stil** (373 slagen) | 60 s door, 426 s stil |

**De procesbevriezing is weg.** 310 slagen over 310 seconden zonder één gat, op
hetzelfde toestel dat op 09-09 na 50 seconden volledig stilviel. Richting 1
werkt voor de helft waar hij over gaat: een proces met een draaiende foreground
service komt niet in de cached-toestand en wordt niet bevroren.

**En de tweede helft is nu ook beslist.** De meting van 10:52 is de lange
afwezigheid die daarvoor nodig was: 251 seconden aaneengesloten stilte in de
WebView. Was het throttling naar één tik per minuut geweest, dan was de
grootste stilte ongeveer 60 s — herhaalde gaten van een minuut, niet één van
ruim vier. De renderer wordt dus **stilgezet**, niet afgeknepen.

De aanlooptijd daarheen is opvallend hard: **59, 59 en 60 seconden**, bij
afwezigheden van 77, 310 en 485 s. Drie metingen, één getal, ongeacht hoe lang
de app wegblijft. Dat is een drempel en geen toeval — en het is een andere klok
dan de 36 s en 50 s van de procesbevriezing van vóór de meetdienst.

**Wat daaruit volgt voor richting C.** Picture-in-picture is de kandidaat, en
het is de kleine variant: in PiP blijft de WebView zichtbaar, dus blijft de
renderer voorgrond. Een zwaardere of tweede service voegt niets toe — het
app-proces was aantoonbaar niet het probleem. Een volledig native meetlus in
Kotlin, de dure kant van richting C, lijkt daarmee overbodig. Dat is precies de
keuze die deze opzet moest onderbouwen in plaats van gokken.

#### De derde meting wees op iets anders: de wake lock ontbrak

373 slagen waar er ongeveer 485 hoorden te staan, met het grootste gat (34 s)
vanaf 222 s. Naast dat ene gat zijn er verspreid nog eens ~78 seconden aan
slagen gemist. De dienst draaide, maar het proces werd onderbroken.

Het issue schrijft richting 1 als *"foreground service **plus wake lock**"*, en
die tweede helft stond er niet. Een foreground service houdt het proces uit de
cached-toestand; hij houdt de **CPU** niet wakker. Gaat het scherm uit en gaat
het toestel slapen, dan vuurt de handler van de hartslag niet meer.

`PLWake` in `index.html` lost dat niet op en is iets anders: dat is een
**scherm**-wake-lock via de Screen Wake Lock API, en het OS geeft die vrij
zodra de app verborgen raakt — je ziet in het log dat hij bij elke terugkomst
opnieuw geclaimd wordt. Juist tijdens de afwezigheid is hij er dus niet.

De knik op ~3,7 minuten past bij een gebruikelijke schermtime-out gevolgd door
een slapend toestel. De twee kortere afwezigheden bleven daarbinnen en hadden
er geen last van.

`PLMeetdienst` neemt daarom sinds vandaag een `PARTIAL_WAKE_LOCK`, met
`WAKE_LOCK` in het manifest en een poort op het samengevoegde manifest ernaast
— zonder die permissie gooit `acquire()` een `SecurityException`, draait de
dienst gewoon door en hapert de hartslag pas na minuten. Dat is het soort
uitval dat je pas terugvindt in een rit die je al gereden hebt.

**Geen time-out op de lock, en dat is een keuze.** Een `acquire()` met
tijdslimiet stopt midden in een rit met beschermen zonder dat iets dat meldt —
precies de stille vorm waar dit hele issue over gaat. De lock leeft exact zo
lang als de dienst, en de dienst zo lang als er een echte adapterverbinding is.

**De prijs is batterij.** Zolang je verbonden bent blijft de CPU wakker, ook
met het scherm uit. In de auto hangt het toestel meestal aan de lader; staat
het dat niet, dan kost een lange rit merkbaar lading.

#### En de melding beweerde alweer wat hij niet gemeten had

De derde meting kwam het logboek in als:

```
native: 222 s doorgelopen, 34 s stil (373 slagen) — allebei stil:
het hele proces is bevroren, ondanks de meetdienst
```

Dat draagt de meting niet. Het proces liep 222 seconden, viel 34 seconden stil,
en tikte daarna nog ruim 150 keer. *"Het hele proces is bevroren"* is een
uitspraak over 485 seconden op grond van 34. De drempel in `duiding()` stond op
drie seconden, en daarboven volgde meteen het zwaarste verdict.

**Dit is letterlijk dezelfde vorm als de bevinding van 08-09 hieronder** — een
melding die beweert wat hij niet gemeten heeft — en hij stond drie dagen later
alweer in nieuwe code, geschreven door dezelfde hand die de vorige repareerde.
Dat is de reden dat deze notitie er staat: de fout is niet "een verkeerde
drempel" maar de neiging om een meting als een oordeel te formuleren.

De duiding noemt nu een **verhouding**: 34 s van 485 s, 373 van de ~485 slagen.
Lag het proces meer dan de helft van het venster stil, dan heet dat nog steeds
zo; daaronder heet het een hapering, met de verklaring erbij die erbij past.
`test-meetdienst.js` toetst allebei de kanten met de echte getallen van deze
rit, en `plmutate.sh` maakt ze rood.

#### Wat er nog niet gemeten is

De wake lock zelf. De aanleiding is gemeten, de reparatie niet — een
afwezigheid van acht minuten of langer op een niet-opgeladen toestel is de
proef, en die staat nog open.


### De native meetdienst: een oplossing die tegelijk een meting is — 11-09-2026 (#18)

`#18` stond sinds 27-08 open en is twee keer hard gemeten. Wat openbleef was
niet *wat* er gebeurt maar *waardoor*, en die vraag houdt de keuze van de
oplossing gegijzeld.

| rit | app weg | nog doorgelopen | werkelijk stil |
|---|---:|---:|---:|
| 02-09 (stationair) | 120 s | ~36 s | ~84 s |
| 09-09 (rijdend, 4 aanvragers, bus 93%) | 182 s | ~50 s | ~132 s |

**Twee mechanismen leveren exact dit beeld op, en ze vragen om een andere
oplossing.** Android zet een proces dat in de cached-toestand komt helemaal
stil (de freezer): dan staat álles stil, JavaScript én native code. Chromium
knijpt een verborgen pagina af: dan loopt het proces door en ligt alleen de
WebView stil. Van buiten is het verschil onzichtbaar — de meetlus doet niets —
en een foreground service helpt tegen het eerste en niets tegen het tweede,
want die throttelt op zichtbaarheid en niet op procesprioriteit.

Dat stond op 01-09 al in het issue, als *lezing* en met het voorbehoud erbij
dat een plausibele redenering geen bewijs is (de #35-les). Een jaar architectuur
bouwen op de verkeerde helft van die tweedeling kost weken: richting C is de
hele meetketen een tweede keer bouwen in Kotlin, tegen de harde randvoorwaarde
onderhoudslast.

**De uitweg is niet kiezen maar meten, en dat kan met precies hetzelfde bouwsel
als de oplossing zelf.** Er draait nu een foreground service
(`FOREGROUND_SERVICE_CONNECTED_DEVICE`, zolang er een echte adapterverbinding
is) met een eigen hartslag van één seconde — dezelfde seconde als de hartslag
die `pidlane-achtergrond.js` sinds 08-09 in de WebView laat lopen. Twee tellers
over hetzelfde venster, genulstel op hetzelfde moment (`visibilitychange` →
hidden, want dán loopt de app aantoonbaar nog), en het verschil ertussen is het
antwoord:

| native hartslag | webview-hartslag | wat dat betekent |
|---|---|---|
| liep | liep | opgelost |
| liep | lag stil | het proces leefde, Chromium kneep de pagina af — dan is dit niet genoeg en volgt picture-in-picture of een native meetlus |
| lag stil | lag stil | het hele proces is bevroren, ondanks de dienst |

**Het oordeel staat in JavaScript en niet in Java**, en dat is geen
smaakkwestie. De native kant levert ruwe getallen: wanneer begon het venster,
wanneer vuurde de hartslag voor het laatst, hoe vaak, wat was de grootste
stilte. Wat dat *betekent* — aanlooptijd, stilte, kwam hij uit zichzelf terug —
rekent `pidlane-meetdienst.js` uit, met dezelfde staartregel als de
JS-hartslag. Daarmee is het in node te toetsen zonder toestel, en is er één
plek waar het staat. Twee plekken die hetzelfde uitrekenen is hier al drie keer
een bug geweest.

**De staartregel is de reden dat die code niet triviaal is.** De hartslag stopt
niet uit zichzelf op het moment dat de app terugkomt. Ontdooit het proces een
fractie vóór het uitlezen, dan zit de bevriezing in `stilMs`; ontdooit het
niet, dan zit hij in de afstand tussen de laatste slag en nu. Zonder de staart
meet de module soms nul terwijl het proces twee minuten stillag — afhankelijk
van de volgorde van twee gebeurtenissen waar niemand invloed op heeft. Dat is
precies de stille meetfout die een teller onbruikbaar maakt, en hij is aan
beide kanten (JS en native) hetzelfde opgelost.

**Waarom de Java in `native/` staat en niet in de workflow.** De `android/`-map
wordt elke build opnieuw gegenereerd uit het Capacitor-template, dus native code
moet er bij elke build in gezet worden. Dat kan met een heredoc in
`build-apk.yml` — en dan leest niemand hem ooit terug, zegt de diff niets en kan
geen test hem nakijken. De twee bestanden staan daarom in de repo; de workflow
kopieert ze, registreert de plugin in `MainActivity` (vóór `super.onCreate()`,
want de bridge leest die lijst tijdens het opstarten) en injecteert service en
permissies in het manifest.

**Wat hier stil kan falen, en wat daartegen staat.** Een plugin die in de app
zelf woont staat niet in `capacitor.plugins.json` — dat bestand gaat alleen over
`node_modules`. Zonder `registerPlugin` bestaat `Capacitor.Plugins.PLMeetdienst`
niet, en dan zegt de app *"geen native meetdienst in deze schil"*: exact dezelfde
zin als een browser. Je ziet het dus niet aan het logboek, je ziet het pas als
er een rit voor niets gereden is. Vier plekken die elkaar niet kennen moeten
daarvoor gelijk blijven — de pluginnaam, de servicenaam, het servicetype en de
hartslagfrequentie — en `public/test-nativeschil.js` legt ze naast elkaar.
Daarnaast eist de poort op het **samengevoegde** manifest (na `bundleRelease`,
dus op wat er werkelijk in de `.aab` staat) de service, `exported="false"`,
`foregroundServiceType="connectedDevice"` en de permissie die bij dat type
hoort. Android 14 weigert `startForeground()` als die laatste twee niet bij
elkaar passen, en dat merk je anders pas op het moment dat iemand verbindt.

**Wat er níét gemeten is.** De dienst compileert en het manifest wordt bij elke
build op drie punten nagekeken, maar hij heeft nog nooit op een toestel
gedraaid. Of Android de service accepteert, of de melding verschijnt, of het
proces werkelijk wakker blijft: dat is niet na te bouwen zonder toestel, en het
is de bevinding van de eerstvolgende rit — welke kant hij ook op valt. Blok 5
boekt de uitslag daarom als LET OP en niet als FOUT zolang er iets stillag:
alle drie de uitkomsten hierboven zijn een geldige meting, twee ervan wijzen
alleen een andere kant op dan gehoopt. Er een bevinding van maken zou de meting
met het oordeel verwarren — dezelfde fout die de #18-proef op 08-09 kwam
repareren.

**Onderweg gevonden, en niet in deze ronde gerepareerd: `window.connected`
zetten doet niets.** `connected` en `demoMode` staan in `pidlane-auth.js` met
`let` op het hoogste niveau. Dat maakt ze globaal maar géén eigenschap van
`window` — een lexicale binding en een window-property zijn twee verschillende
dingen. Code die de kale naam leest ziet een `window.connected = true` dus
niet. `bproef-meetdienst.js` liep daar bij het schrijven op vast (de dienst
kreeg `stop()` waar `start()` hoorde) en zet ze nu zonder voorvoegsel.
`bproef-vinlek.js` zet ze nog wél met `window.` — die proef staat groen, maar
die ene regel doet daar niets, en een regel die niets doet terwijl hij iets
lijkt te doen is hier al vaker het begin van een dud geweest. Vastgelegd als
issue, niet in deze ronde aangeraakt: één onderwerp per PR.

**Eén ding kan de app niet zelf vaststellen: stond de melding in de
statusbalk.** Zonder `POST_NOTIFICATIONS` onderdrukt Android 13+ de melding
terwijl de service gewoon doorloopt, en van binnenuit is dat verschil niet te
zien. De achtergrondstap van de begeleide rit vraagt er daarom om, en dat is
de enige waarneming van deze ronde die een mens moet doen.


### De .aab vroeg locatie op elke Android-versie, en twee toetsen zeiden van niet — 10-09-2026 (opgelost)

`build-apk.yml` injecteert de permissieset in `android/app/src/main/AndroidManifest.xml`.
Daar stonden BLUETOOTH_SCAN met `neverForLocation`, BLUETOOTH_CONNECT, de twee
legacy-BT-permissies en CAMERA. Er stond een uitvoerig commentaarblok bij over
locatie — *"vandaar dat de permissie blijft staan MET maxSdkVersion=30"* — maar
in de geïnjecteerde tekst zelf stond geen enkele locatieregel.

Dat was geen slordigheid met alleen documentaire gevolgen. Beide BT-plugins
declareren de permissie zélf, in hun bibliotheekmanifest, zonder grens:

```
node_modules/@capacitor-community/bluetooth-le/android/src/main/AndroidManifest.xml
node_modules/@ascentio-it/capacitor-bluetooth-serial/android/src/main/AndroidManifest.xml
  <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
  <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

Noemt het app-manifest een permissie niet, dan neemt de manifest-merge die van
de bibliotheek ongewijzigd over. De bundel vroeg dus locatie op élke
Android-versie, terwijl §11 van `PLAY-INZENDING.md` locatie nergens aanvinkt in
Data safety. Dat verschil tussen gevraagde permissies en het ingevulde
formulier is een afwijsgrond, en het haalt `neverForLocation` onderuit: de app
verklaart dat een scan niet voor plaatsbepaling is en vraagt er tegelijk
onbeperkt locatie bij.

**Waarom niets dit zag, en dat is het eigenlijke punt.** Er stonden twee
wachters, en allebei keken ze naar het verkeerde bestand.

De CI-controle stond ín de injectiestap:

```python
for _p in ('ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'):
    for _m in _re.finditer(r'<uses-permission[^>]*' + _p + r'[^>]*/>', xml):
        if 'maxSdkVersion="30"' not in _m.group(0):
            ...
```

`xml` is daar het APP-manifest, dus de INVOER van de merge. Wat een plugin
meebrengt staat daar per definitie niet in. De lus vond nul regels en meldde
`OK: permissieset compleet, niets verbodens gevonden`. Hetzelfde gold voor de
verbodenlijst eronder (ACCESS_BACKGROUND_LOCATION, READ_PHONE_STATE,
QUERY_ALL_PACKAGES, REQUEST_INSTALL_PACKAGES) — met in het commentaar erbij:
*"Als een plugin hem ooit meesmokkelt via manifest-merge wil je dat hier
zien."* Precies dat kon hij niet.

`test-geen-gps.js` deed het in zijn eigen vorm nog een keer:

```js
const locRegels = (wf.match(/uses-permission[^\n]*ACCESS_(FINE|COARSE)_LOCATION[^\n]*/g) || [])
toets('locatiepermissie staat alleen met maxSdkVersion=30 in het manifest',
  locRegels.every(r => /maxSdkVersion="30"/.test(r)));
```

De workflow injecteerde geen locatieregels, dus `locRegels` was leeg, en
`[].every(...)` is `true`. Nagemeten: `aantal gevonden regels: 0`,
`every() op lege lijst => true`. De toets ernaast — *"de CI controleert dat zelf
ook"* — stond groen omdat de tekst van die vacuüme controle in de workflow te
vinden was.

**Wat er is nagemeten.** Er is geen Android-SDK op de machine waar dit
onderzocht is, dus er is geen echte `.aab` gebouwd. Het template is wel
gegenereerd (`npx cap add android`: minSdk 24, compileSdk 36, targetSdk 36) en
de merge is gedraaid met de standalone `manifest-merger`. Uitkomst zonder de
twee regels: `ACCESS_COARSE_LOCATION` en `ACCESS_FINE_LOCATION` kaal in het
samengevoegde manifest. Met de twee regels erbij: allebei met
`maxSdkVersion="30"`, en geen dubbele. Het app-manifest heeft voorrang bij de
merge, dus de grens wint.

Eén waarneming uit die proef hoort hier als vergissing bij bewaard te worden:
de eerste run toonde ook `WRITE_EXTERNAL_STORAGE`, `READ_PHONE_STATE` en
`READ_EXTERNAL_STORAGE`. Dat leek een tweede vondst en was het niet — het is de
legacy-regel van de merger die die permissies toevoegt als een bibliotheek geen
`uses-sdk` draagt. Zodra de plugin-manifesten er een kregen, verdwenen ze.
AGP levert die informatie in een echte build uit de AAR. Een gereedschap dat
buiten zijn gewone omgeving draait, meet ook zijn eigen omgeving mee.

**Wat er veranderd is.** De injectie zet de twee regels er nu bij, met
`maxSdkVersion=30`. De controle is verplaatst naar een eigen stap ná
`bundleRelease`, die het SAMENGEVOEGDE manifest leest uit
`android/app/build/intermediates/merged_manifests/`, de hele permissielijst in
het logboek zet, en hard omvalt als dat pad niet bestaat — een controle die
zichzelf uitzet omdat AGP een map hernoemt, is dezelfde val als hierboven. Die
stap eist bovendien dát de locatiepermissie er ís: de plugins brengen hem toch
mee, dus "niet gevonden" betekent daar dat er een verkeerd bestand gelezen
wordt. `test-geen-gps.js` eist nu beide regels (`r.length === 2`) en draagt zijn
eigen tegenproef; vier mutaties in `plmutate.sh` houden het geheel scherp.

**De les is niet "beter opletten".** Het is dat een controle die over een
verzameling loopt eerst moet eisen dát die verzameling gevuld is. `every()`,
`all()` en `for x in []` geven alle drie groen op niets, en dan meet je de
afwezigheid van bewijs en noemt dat bewijs van afwezigheid. Dezelfde vorm zit
in `test-healthgate.js` (§11 hieronder) en in `test-waakronde.js`: een toets die
groen kán staan is nog geen toets die iets onderscheidt.

---

### De koopknop was vanuit Airtable aan te zetten, in een app die Play beoordeeld had — 10-09-2026 (#42)

`PLKlant.CFG.tikkieKopen` leest `tikkie_kopen` uit de Config-tabel in Airtable,
via `/api/config`. Staat daar een geldige `https://tikkie.me/…`-link, dan
verschijnt in "Mijn tokens" de knop *"100 tokens kopen — €4,99"*. Dat was sinds
28-08 met opzet zo: de link hoorde te wisselen zonder deploy (#24).

Wat daar niet bij bedacht was: de Play-schil laadt `app.pidlane.nl` live. Die
knop verschijnt dus in dezelfde app die Play beoordeeld heeft, en tokens zijn
digitale content die in de app verbruikt wordt — het terrein van Google's
betaalregels. Eén veld in een Airtable-tabel kon de app in overtreding brengen:
geen commit, geen `plcheck.sh`, geen build, niets dat het ziet. Een
beleidskeuze die van buiten de repo aangezet kan worden is geen beleidskeuze.

De code was zich van de vraag wél bewust — `pidlane-klant.js` droeg er een
comment over, en blok 5 had een proef die eiste dat `tikkie_kopen` leeg was.
Maar dat was een afspraak, geen grens: de proef draait alleen als iemand op een
toestel een testrun start, en de knop stond dan allang in de app.

`_betaallink()` geeft nu niets terug zodra `Capacitor.isNativePlatform()` waar
is. Bij een fout in die detectie ook niet: een knop die ten onrechte wegblijft
kost een mailtje, andersom kost het de inzending. De browserversie houdt de
link — die wordt niet door Play gedistribueerd, dus daar speelt de vraag niet.
De grens zit op het punt waar zo'n link de app binnenkomt en geldt daarmee voor
kopen én doneren; een tweede plek zou een tweede waarheid zijn.

**Dit sluit #42 niet.** De vraag of tokens ín de app verkocht mogen worden en
onder welke voorwaarde, is nog steeds niet beantwoord. Wat hier veranderd is,
is alleen dat het antwoord niet meer per ongeluk gegeven kan worden.

---

### §16a van de inzendlijst noemde een wachter die niet bestond — 10-09-2026

De tabel *"Wat een test bewaakt (blijft vanzelf waar)"* zette achter de regel
*"Geen koopknop in de app, geen APK-distributie in de app"* het bestand
`test-playteksten.js`. Dat bestand toetst tekenlimieten, URL's, anonimisering,
versienummer, wachtwoorden, release notes en taalblokken. Koopknop noch APK
komt erin voor.

Die tabel is op 10-09 gemaakt om precies deze fout op te lossen: §16 stond vol
vinkjes over een build van 03-09 die je niet meer uploadt. De reparatie
scheidde "wat een test bewaakt" van "wat op een toestel bewezen moet zijn" —
en in de eerste categorie belandde meteen een regel die geen test had. De vorm
van de fout overleefde de reparatie van de fout.

`test-schilgrenzen.js` dekt beide claims nu wel: de betaallink in de schil (met
als tegenproef dat hij in de browser juist wél doorkomt, anders meet de toets
niets) en een scan over `index.html`, `privacy.html`, `verwijderen.html` en alle
`pidlane-*.js` op verwijzingen naar een APK. `worker.js` valt er bewust buiten:
die mag `/download/pidlane.apk` blijven serveren voor wie naast Play om
installeert — de grens is dat de app er niet naartoe wijst.

---

### De mutatietabel is bash, en bash leest backticks — 10-09-2026 (#180, opgelost)

`plmutate.sh` bewaart zijn tabel als bash-array met dubbele aanhalingstekens.
Daarin voert een backtick een commando uit. Regel 253 droeg `` `Klaar` `` zonder
ontsnapping, dus draaide bash dat bij het inlezen van de array: een
`command not found` op stderr die in een groene run wegvalt, en een
omschrijving waaruit stilletjes twee woorden verdwenen waren.

**De onschuldige variant, en dat is niet de reden dat het gerepareerd is.** Zit
zo'n backtick in het zóekanker — een template literal uit een `.js`, of ` ``` `
uit een `.md` — dan wordt dat anker door de substitutie korter en schuiven de
`@@`-velden op. Bij de twee nieuwe mutaties op `PLAY-INZENDING.md` van vandaag
gebeurde precies dat: plmutate meldde *"test-playteksten.js bestaat niet"*
terwijl dat bestand er gewoon stond, want het vierde veld was inmiddels de
omschrijving. Exit 1 met een reden die nergens klopt, in een bestand dat
niemand als code leest.

**Waarom de tegenproef in dit ene geval niet in `plmutate.sh` staat.**
`plmutate.sh` schrijft in het bestand dat op dat moment zelf draait, en bash
leest een script per stuk op byte-positie: een mutatie die de lengte verandert
laat de rest van het script op een verschoven punt verder lezen. De controles
zitten daarom als losse functies in `test-mutatietabel.js`, met deel 5 dat ze
op verzonnen regels loslaat. Die test draait mee in `plcheck.sh` — de tabel
wordt zo bij de commit gelezen als wat hij is: uitvoerbare shell.

### Elke login kostte precies één credit — 10-09-2026 (#179, opgelost)

Het saldo stond op 40 en direct na het inloggen op 39. Elke keer 1, ook zonder
één analyse te draaien.

**De keten.** `finishLogin()` roept `testApiKey()` aan, en die deed een echte
`POST /v1/messages` naar de proxy om "🤖 AI-sleutel ✓" te kunnen tonen. De
Worker rekent daar af op écht verbruik — 8 tokens in, 3 uit voor "ping" → "yes"
— maar `tegoedTarief()` heeft een ondergrens: `min: Math.max(1, …)`. Het
antwoord is drie woorden lang; voor het minimumtarief maakt dat niets uit.
Inloggen zélf raakt het saldo dus niet, de controle erachter wel.

**Waarom het uitgerekend nu opviel.** Het reviewaccount `demo@pidlane.nl`
krijgt tegoed mee voor de Play-review, en **een reviewer logt vaker in dan hij
analyseert**. Dat is precies het saldo dat op zijn moment niet leeg mag zijn.

**Dit is de tweede keer dat deze functie geld kostte.** Op 31-07-2026
verdwenen er tokens zonder analyses; de oorzaak was dezelfde functie, die toen
bij élke app-start vuurde (#83, §8). Die ronde leverde het kasboek op en
verplaatste de call naar de login — en daarmee was hij niet weg maar
goedkoper. De reparatie van vandaag haalt de AI-call zelf weg in plaats van hem
minder vaak te doen: `/v1/ping` loopt door dezelfde drie poorten (sessie, rol,
sleutel) en raakt het model niet aan. Dat was richting 2 van de drie in het
issue; richting 1 (de uitkomst onthouden in `localStorage`) was de goedkopere
tussenstap en is overgeslagen, omdat hij de kosten spreidt in plaats van
wegneemt.

**De conclusie in §8 was fout, en dat is de duurdere helft van dit kopje.**
Daar stond sinds 03-09-2026: *"`testApiKey()` draait daarom niet meer voor
klantaccounts."* Er stond geen enkele rolcontrole omheen — niet in
`pidlane-auth.js`, nergens. `git log -S` laat zien dat die zin bij een grote
documentatieronde is geschreven en nooit bij een codewijziging hoorde. Het is
dezelfde vorm als het kasboek dat in §8 in de tegenwoordige tijd beschreven
stond terwijl `tegoedLog` niet bestond: **een geruststellende zin over geld,
die niemand nameet.** De zin is nu herzien vastgelegd en niet weggepoetst.

**Wat het onherhaalbaar maakt.** `test-inlogkosten.js` laat één login door de
echte keten lopen — de echte `testApiKey()`, de echte router, de echte
`handlePing` — en kijkt daarna naar het saldo. Dat bewijst op zichzelf niets,
dus staat de tegenproef er in dezelfde opzet naast: dezelfde drie woorden via
`/v1/messages`, en dan staat er 39. Zonder die tweede helft meet deel 6 alleen
dat er niets gemeten is. Deel 4 zet de statuscodes van `handlePing` en
`handleMessages` naast elkaar voor vier weigeringen: een ping die groen meldt
waar de echte analyse 401 of 403 geeft, is een chip die liegt. Vijf mutaties in
`plmutate.sh` houden het scherp, en de eerste daarvan is precies de code zoals
hij vanmorgen nog in de app stond.

**Wat de ping bewust níét toetst, is het saldo.** Dat kost een Airtable-lezing
per login terwijl `/klant/mij` die na het inloggen toch al doet, en het tegoed
heeft zijn eigen chip. Een klant met 0 credits ziet dus een groene AI-chip en
loopt bij de eerste analyse tegen 402 aan. Dat is de bestaande verdeling —
sleutelchip zegt iets over de sleutel, tokenchip over het tegoed — en geen
nieuwe onduidelijkheid.

### §14 was 03-09 geschreven en nooit meer nagelezen — 10-09-2026 (#177)

Dezelfde vorm als #174, één kopje verderop. §16 stond vol vinkjes van build
#423; §14 was op diezelfde dag geschreven en sindsdien niet meer aangeraakt,
terwijl er negen builds bij kwamen en de meetketen en de begeleide run
verbouwd zijn.

**De tekst bleek te kloppen, en dat is niet hetzelfde als in orde.** De drie
functies die §14 bij naam noemt bestaan als eigen module (`pidlane-monitor.js`,
`pidlane-koopcheck.js`, `pidlane-remote.js`), en de demobelofte op de laatste
regel wordt woordelijk bewaakt door `test-demo-toegang.js`. Maar niets in het
document zei dat, en niets zou het gezegd hebben als het níét meer klopte. Er
staat nu bij tegen welke build hij is nagelezen — dezelfde reparatie die §16
kreeg.

**Wat er wél stuk was, is de koppeling met §3.** De release notes zijn een
ingedikte volledige beschrijving, met de hand. Twee velden die hetzelfde
beloven en allebei door een reviewer gelezen worden — dat is de vorm die dit
hoofdstuk twee keer eerder de kop kostte. `test-playteksten.js` vergelijkt ze
nu, één kant op: elke functie die §14 belooft moet in §3 opgesomd staan.
Andersom niet, want §3 mag 4000 tekens en noemt meer.

**De eerste versie van die vergelijking deugde niet, en `plmutate.sh` liet dat
binnen één run zien.** Hij hield een lijstje functienamen bij dat ik zelf had
opgeschreven, en toetste daarmee mijn woordenschat in plaats van het document:
een functie die niet op dat lijstje stond glipte er per definitie doorheen. De
mutatie die dat had moeten aantonen ontsnapte bovendien om een tweede reden —
ik had er "kenteken" in gezet, en dat stáát in §3. Twee fouten in één regel,
allebei van de soort waar de tegenproef voor bestaat. De lijst komt nu uit §3
zelf: dat veld somt zijn functies op als `• Naam — uitleg`, en §14 noemt ze in
één `Met A, B en C.`-zin. Verdwijnt een van die twee vormen, dan stopt de toets
met een FOUT in plaats van met een lege lijst stilletjes door te gaan.

Twee mutaties houden het scherp, in allebei de richtingen: §14 belooft een
functie die §3 niet opsomt, en §3 hernoemt een functie terwijl §14 de oude naam
blijft beloven. Die tweede is de stillere — je verbetert de beschrijving en
raakt het veld ernaast niet aan.

**En er kwam een echte bevinding uit die vergelijking (#177).** §1, §2 en §14
hebben een en-US-blok, §3 niet. Zet je Engels aan in de Console, dan krijgt een
reviewer een Engelse titel en Engelse release notes met een Nederlandse
volledige beschrijving eronder — uitgerekend het veld waar de
"minimum functionality"-toets op leunt. Niet in dezelfde PR opgelost: het is een
besluit over de inzending (Engels erbij, of Engels eruit), geen reparatie.
Daarom vergeleek de test voorlopig alleen het Nederlandse blok.

**Besluit 10-09-2026: de inzending is nl-NL only (#177, opgelost).** De en-US-
blokken van §2 en §14 zijn weg, §3 wordt niet vertaald. §1 had er nooit een —
de titel is in beide talen dezelfde, en dat is precies waarom de telling in het
issue daar geen tweede blok vond. De keuze is de goedkoopste kant van iets wat
toch al vaststond: §15 zet Countries op Nederland omdat de RDW-kentekenfunctie
regiogebonden is, dus een Engelse etalage bedient niemand die de app kan
gebruiken.

**Wat de test nu bewaakt is niet "één taal" maar "even veel talen".** De
verleiding was om te toetsen dat elk veld precies één blok heeft. Dat zou
kloppen tot de dag dat er wél vertaald wordt — en dan wordt zo'n test
weggehaald in plaats van bijgewerkt, want hij staat het werk in de weg. Deel 7
van `test-playteksten.js` telt daarom de blokken van §1, §2, §3 en §14 en eist
dat ze gelijk zijn. Bij één taal is dat 1-1-1-1, bij twee talen 2-2-2-2, en de
scheefstand die #177 wás (2-2-1-2) valt in beide werelden af. Twee mutaties
houden het scherp, één per richting: een tweede taal terug in §2 zonder §3, en
§3 als enige vertaald.

De regel zelf staat nu bovenaan `PLAY-INZENDING.md` en niet alleen hier: dat is
het document dat iemand openslaat als hij in de Console een taal aanzet.

### Zes van de zeven inhaalmerges waren met de hand, en niemand had daar iets te kiezen — 10-09-2026

Er stonden deze week telkens twee PR's tegelijk open, en telkens moest de
tweede na de eerste merge met de hand worden bijgetrokken. Dat voelde als pech
tot het geteld werd.

**Gemeten over de laatste 40 samenvoegingen op `main`.** Zeven daarvan zijn
geen PR maar een reparatie: `Merge branch 'main' into <tak>`. Zes van die zeven
hadden `PIDLANE.md` in het conflict, drie `CHANGELOG.md`, drie `plmutate.sh`.
Over de laatste twintig PR's raakte `PIDLANE.md` er negentien en `CHANGELOG.md`
veertien.

**De oorzaak is de vorm, niet de slordigheid.** Elke PR zet bovenaan §11 en
bovenaan de changelog een nieuw blok. Twee takken die tegelijk openstaan
botsen dus per definitie — op dezelfde plek, met altijd dezelfde oplossing:
allebei houden, nieuwste boven. Dat is geen besluit. Het was alleen een
handeling die er telkens tussen zat, en die hier duur is: elke reparatie kost
een ronde die niet over de app gaat.

**Wat er nu staat.** Een `.gitattributes` zet `CHANGELOG.md` en `PIDLANE.md` op
`merge=union` — de ingebouwde driver van git die bij een botsing beide kanten
bewaart in plaats van te stoppen. In een proef met twee takken die allebei
bovenaan invoegen komt het resultaat er compleet uit, zonder markeringen, met
de eigen tak boven de binnengehaalde.

**Waarom `plmutate.sh` er níét bij staat, terwijl hij drie keer in het conflict
zat.** Union verliest nooit tekst, maar kan tekst *verdubbelen*: raken twee
takken dezelfde regel, dan staan beide regels in het resultaat. In proza is dat
zichtbaar bij de eerste blik op de diff. In een script is het een stille breuk,
en dat is precies de klasse fout die hier maanden blijft staan (§19). De grens
loopt dus langs proza en code, niet langs "hoe vaak botst het".

**`test-gitattributes.js` bewaakt die grens**, en doet dat in drie lagen:
`git check-attr` vraagt aan git zélf of de twee documenten onder union vallen —
niet met een eigen naspelling van zijn patroonregels, zodat een ander maar
geldig patroon (`*.md`) hier terecht groen blijft. Daarnaast wordt elk
union-patroon nagelopen op codebestanden. En tot slot draait er een echte merge
in een wegwerprepo. Die laatste laag draagt zijn eigen tegenproef mee: een
`controle.js` met exact dezelfde invoeging **moet** botsen. Zonder dat punt zou
de proef ook groen staan als git de twee invoegingen om een heel andere reden
had kunnen samenvoegen, en dan meet hij niets. Twee mutaties in `plmutate.sh`
houden het scherp: union weghalen bij `PIDLANE.md`, en union uitbreiden naar
`*.js`.

**Nagemeten tegen een tak die op dat moment openstond.** PR #173 en deze tak,
in beide richtingen samengevoegd: vanuit de tak die `.gitattributes` heeft botst
alleen `plmutate.sh`, vanuit de tak die het niet heeft botst `PIDLANE.md` er
nog bij. Git leest de attributen namelijk uit de werkmap waarin hij samenvoegt,
niet uit wat er binnenkomt. Een tak van vóór vandaag botst dus nog één keer op
§11 — die ene merge haalt het bestand binnen — en daarna niet meer. Dat is de
hele overgangskost, en hij is eenmalig per tak.

**Wat dit niet oplost.** Botst een tak op `pidlane-testrun.js` of op
`plmutate.sh`, dan is dat nog steeds handwerk — terecht. En union is geen reden
om drie PR's tegelijk open te zetten: de werkregel in `CLAUDE.md` blijft dat een
nieuwe tak van de *huidige* `main` wordt gesneden en dat een tak waarvan de PR
al samengevoegd is niet hergebruikt wordt.

### De afvinklijst voor de Play Store vinkte een build af die je niet uploadt — 10-09-2026 (#174)

`PLAY-INZENDING.md` §16 stond vol gezette vinkjes. Ze waren allemaal waar — op
**build #423 van 03-09-2026**. Sindsdien staat de teller op build #432 en is er
fors verbouwd: laag 2 en 3 uit de meetketen weg, de begeleide run herbouwd tot
twee rondes, de ritwaarnemer uitgebreid.

**Een vinkje dat over een andere build gaat is erger dan geen vinkje**, want het
stelt je gerust over iets wat niet nagekeken is. Twee regels laten zien wat dat
concreet betekende: *"Foutpagina op een toestel bewezen op 03-09 om 20:16"* en
*"Demo één keer helemaal doorlopen op een schoon toestel"*. Dat tweede punt gaat
over het scherm dat een reviewer als eerste opent, en dat scherm is sindsdien
verbouwd.

**De lijst staat nu in drie delen, en dat onderscheid is de hele reparatie.**
16a is wat een test bewaakt — met de testnaam erbij, want die punten blijven
vanzelf waar en hoeven nooit opnieuw. 16b is wat een mens op een toestel moet
zien, met het **buildnummer** erbij in plaats van een kaal hokje: staat daar een
ouder nummer dan de build die je uploadt, dan is dat punt zichtbaar niet
nagekeken. 16c is wat buiten de repo ligt.

Elf punten bleken in 16a te horen. Die waren dus al die tijd dubbel geborgd —
door een test én door een handmatig hokje — terwijl de zes punten die alleen op
oplettendheid draaiden er precies zo uitzagen. Dat is dezelfde vorm als de
onderrandproef hierboven: een geruststelling die niemand meer naleest.

**En er lag een gat dat niets bewaakte.** §7 vraagt om een reviewaccount met
tegoed erop, en deze repository is **publiek**. De sleutelscan in CI zoekt naar
API-sleutels en tokens, niet naar een wachtwoord in lopende tekst — een
wachtwoord in dit document zou er ongehinderd in zijn gegaan en binnen een
minuut wereldwijd leesbaar zijn geweest. Het document waarschuwde er zelf voor,
maar een waarschuwing draait op oplettendheid. `test-playteksten.js` bewaakt het
nu, met een tegenproef op een echt wachtwoordpatroon en een mutatie eronder.

Twee documenten die hetzelfde beweerden liepen ook uit de pas: §4 zei dat de
feature graphic *"nog gemaakt moet worden"* terwijl §16 hem afgevinkt had. De
stand staat nu op één plek.

### De onderrand-proef vroeg of het paste, niet of je erbij kon — 10-09-2026 (#172)

Boven deze blok-5-proef stond sinds 01-09 met zoveel woorden dat het onbeslist
was *"of de melding klopt of de meting"*, en dat een oog dat moest beslissen.
Dat oog heeft gesproken: in de toestelronde van 10-09 beoordeelde de bestuurder
de onderrand met **"Alles vrij — er valt niets weg"**, terwijl de proef in
dezelfde sessie twee keer FOUT meldde (41px en 46px). Het was de enige harde
FOUT in beide verslagen, en hij stond er al een handvol ritten.

**De melding klopte niet — de meting stelde de verkeerde vraag.** De regel was:

```js
if (app.getBoundingClientRect().bottom > window.innerHeight - sab + 1) → FOUT
```

Dat `#appGrid` langer is dan het scherm is op ≤760px **met opzet** zo: `.app`
krijgt daar `height:auto` en de pagina scrollt. De proef mat of het element
binnen de vouw paste; wat een mens hindert is of hij bij de onderste regel kan.
Op een pagina die scrollt vallen die twee nooit samen — en dan is de melding
altijd waar en nooit iets waard.

**Wat het onderscheid maakt is de scrollruimte.** Kun je nog `rest` pixels
omlaag, dan komt de onderrand `rest` omhoog. Wat dán nog achter de balk staat,
staat er vast, en dát is #58. `plOnderrandOordeel(onder, grens, scrollRest)`
draagt die regel; de DOM-kant (welke maten) blijft in de proef.

**De twee helften zijn apart getoetst, en dat is hier het punt.** De regel staat
in `test-schermranden.js` met de echte getallen van de rit (830 tegen 784) en
een tegenproef: met en zonder scrollruimte móét het oordeel verschillen, anders
weegt de scrollruimte niet mee. De meetkant is in `bproef-schermranden.js`
getoetst, want "welke bak scrollt hier eigenlijk" is een DOM-vraag die node niet
kan beantwoorden — een `_plScrollRestOnder()` die stilletjes 0 teruggeeft laat
elke scrollende pagina weer rood staan. Op het korte scherm forceert die proef
de situatie met 600px vulling: 892px werkscherm, balk op 592px, 300px
scrollruimte → bereikbaar; scrollen uitgezet → wél een bevinding.

**De les.** Deze proef heeft maandenlang eerlijk in zijn eigen commentaar gezet
dat hij onbeslist was, en is intussen elke rit afgegaan. Een FOUT met een
kanttekening blijft een FOUT in het verslag, en na een paar ritten leest niemand
de kanttekening meer. De vraag "meet dit wat de gebruiker hindert" is goedkoper
vooraf dan een openstaande melding die je elke rit opnieuw wegdenkt.

### Vier lezers van hetzelfde gat, en een gat dat de testrun zelf maakte — 10-09-2026 (#170)

De eerste twee ritten met de oogstpoort (#166) en het meetgat (#133) erin.
**Allebei die dingen werkten meteen**, en dat staat hier omdat het de eerste
keer is dat ze in een auto gedraaid hebben: de rijstap sloot na **2 minuten**
(`gereden tot 31 km/u; MAP 19–81 kPa; alle 9 meet-PIDs twee keer ververst`) in
plaats van tien af te dwingen, en blok 14 scheidde de twee oorzaken —
89 s loopgat → *"dat is #18 en niet de bus"*, 35 s meetgat bij de adaptertrek.
Ook de z-index-fix hield: `3 van de 3 vragen beantwoord … de promptregel draagt
4 regel(s) mee`, waarmee #64 voor het eerst echt beantwoord is.

De vier bevindingen eronder delen één vorm: **een gat dat door de verkeerde
lezer wordt uitgelegd.**

**1. De adapterstap las alleen het loopgat.** Stap 7 van de meetrit meldde *"de
adapter is losgetrokken maar PLRit ziet geen gat"* terwijl blok 14 in dezelfde
run een meetgat van 35 s meldde over dezelfde trek. Bij #133 zijn blok 14, de
#133-proef en de #75-proef omgezet — juist de stap die #133 moet toetsen bleef
achter, de vierde lezer van die teller. Het verslag boekte #133 daarna als
`AANGERAAKT MAAR NIET BINNEN` terwijl de meting geslaagd was.

**2. De #19-proef hield een lat vast die niemand meer haalt.** Hij eiste tien
minuten én vier aanvragers. De meetrit viel af op *"maar 7 min gereden van de
tien"*, de toestelronde op *"maar 3 van de 4 aanvragers aan"* — twee rondes,
twee verschillende halve eisen, en geen van beide kan hem nog halen sinds de
rijstap op de oogst sluit. Een proef die altijd LET OP staat wordt genegeerd.
De omstandigheden staan er nu als context bij in plaats van als drempel.

**3. Meetgaten kregen geen duiding, loopgaten wel.** Er stond `Meetgaten: 15 s,
35 s, 75 s` zonder te zien welke de adapter was. Dat is niet cosmetisch: bij een
**afgeknepen** achtergrond (gemeten: 146 s weg, waarvan 60 s doorgelopen en 86 s
stil) blijft de lus tikken zonder loopgat te boeken, maar staat de data stil —
er opent dan een meetgat, en de regel eronder wees dat toe aan "de adapter of de
bus". Precies de verwisseling die het meetgat moest wegnemen, één laag hoger
teruggekomen. De kanten betekenen bij een meetgat het omgekeerde van bij een
loopgat: binnen de achtergrond is het de afknijping, erbuiten pas de bus. De
overlapregel staat nu op één plek, de twee duidingen erboven.

**4. De testrun fabriceerde zijn eigen loopgat.** Nagemeten met de echte
`PLRit`, een run van 70 s waarin de meetlus wordt overgeslagen: één loopgat van
75 s. De `_trBezig`- en `demoMode`-guards returnden vóór `laatstT = nu`, dus zag
de eerstvolgende tik na de run een gat ter grootte van die hele run. In het
verslag van 19:17 stond daardoor *"de lus lag daar stil terwijl de app in beeld
stond … kijk naar de adapter, de bus of een vastgelopen sweep"* — een jacht op
iets wat de guard van de testrun zelf veroorzaakte. `laatstLoop` houdt nu bij
wanneer de lus voor het laatst LIEP; `laatstT` blijft de laatste tik waarin er
werkelijk bemonsterd is, want dat is de klok waar het meetgat zijn einde aan
ontleent.

**Wat bewust NIET is meegenomen.** Bij een verbroken verbinding loopt de lus
óók door, dus strikt genomen is dat evenmin een loopgat. Maar een onderbreking
van tien minuten zou dan alleen nog als "1 herverbinding" zichtbaar zijn, en dat
is minder dan er nu staat. Dat vraagt een derde soort gat en een eigen meting;
het staat als open punt in #170.

**Twee dingen die het toetsen zelf opleverde.** De broncontrole op de
`_trBezig`-guard toetste de *spelling* (`if (... _trBezig) return`) in plaats
van de belofte, en viel om toen die guard er een deelgenoot bij kreeg. En
`test-achtergrondproef.js` pinde `/stap 7/` vast; toen de achtergrondstap bij
#166 naar stap 6 schoof, hield die toets de foute verwijzing overeind in plaats
van hem te vangen. Een toets die een nummer vastlegt in plaats van een
verwijzing, bewaakt de rot.

### De browserproef mat drie keer de animatie in plaats van de marge — 10-09-2026 (#168)

PR #165 kreeg een rode browserproef op een scherm dat die PR niet aanraakt:
`PID-recorder: 22px onder knop`, vier keer. Dezelfde commit werd in de run
ernáást groen, en op het ontwikkeltoestel drie keer achter elkaar met 62px.

**Het verschil is beide keren exact 40px** — 62 → 22 en 74 → 34. Dat getal
stond al in de kop van `bproef-schermranden.js`: `.ai-sheet` draagt
`animation: sheetUp .25s`, en het vel moest nog 40px omhoog. Het scenario stond
er ook al, van 09-09, mét hetzelfde getal 22. Dit was dus de derde ronde van
dezelfde film.

**Waarom de reparatie van 09-09 niet genoeg was.** `wachtTotStil()` meet tot
twee metingen achter elkaar hetzelfde zeggen. Dat lijkt op "het staat stil",
maar het is een gok op frames, en die verliest op twee manieren: twee monsters
vóórdat de animatie zijn eerste frame kreeg zijn gelijk (je meet de beginstand),
en hapert de runner tussen twee monsters dan zijn ze óók gelijk (je meet het
midden). Beide keren staat er een getal dat niets met de marge te maken heeft.

De browser weet zelf wanneer een animatie klaar is, en dat is geen gok maar een
belofte: `getAnimations()` geeft ze en elke animatie heeft een `finished`.
`wachtAnimatiesKlaar()` wacht die af; `wachtTotStil()` blijft daarna staan voor
wat er ná de animatie nog verschuift, maar begint pas als het vel stilstaat.

**De tegenproef is deterministisch geworden, en dat is de winst.** Blok 3 meet
de PID-recorder twee keer — meteen en na het wachten — en meldt *"tijdens de
animatie 22px, uitgeschoven 62px"*. Precies het getal uit de rode CI-run. De
fout is daarmee niet meer "soms" maar op commando na te maken, en een wachtregel
die stilletjes niets meer doet laat die controle omvallen.

**De les is niet de fix maar de vorm.** Twee keer is hier een tijdsgok gebruikt
waar de browser een gebeurtenis had: eerst 400 ms, toen "twee gelijke metingen".
Allebei haalden ze het meestal, en dat is precies wat een flake is. Wachten op
wat je wilt weten is bijna altijd mogelijk; wachten op de klok is een gok die
in CI vroeg of laat verliest.

### Het loopgat was blind voor een adapter die zijn voeding verliest — 10-09-2026 (#133)

Gemeten op de rit van 10-09-2026, met de stekker er echt uit. Blok 14 meldde
`0 gat(en), 2 herverbinding(en)` over een onderbreking van 39 s, terwijl blok
5 in dezelfde rit al wist dat het mis was: `plMeetStabielVoorstel()` (#62) zag
28 van de 31 sensoren met een gat in `pidHist` en oordeelde "niet stabiel". De
twee metingen spraken elkaar tegen op precies het punt waar #133 om gaat.

**Waarom `PLRit.gaten()` niets zag.** Een BT-SPP-socket sterft niet als de
adapter zijn voeding verliest — de verzoeken lopen in een buffer en komen
terug als niets. `connected` bleef de hele 39 s `true`. `PLRit.tik()` telt een
gat alleen als de lus zelf een tik miste (`laatstT` niet bijgewerkt omdat
`!verbonden` de tik overslaat); hier bleef de lus gewoon om de 5 s tikken.
`PLRit.gaten()` meet dus niet "viel de data weg" maar "lag de lus zelf stil"
— eerlijk gedocumenteerd in het commentaar erboven, maar die tweede vraag had
nooit een eigen meting. Voor #18 (de achtergrondkwestie, Android die
WebView-timers bevriest) is dat precies de goede meting. Voor #133 was het de
verkeerde, en er stond niets naast.

**De reparatie: het meetgat naast het loopgat.** Geen nieuwe bron — `neem()`
in `PLRit` telt per PID al op wanneer een stempel niet verschuift (`gemist`).
Een tik waarin elke al bekende PID `gemist` oplevert (dus geen enkele
`gemeten`) is nu een meetgat. Opeenvolgende meetgat-tikken worden tot één
interval samengevoegd, exposed via `PLRit.meetgaten()`, met dezelfde
`{van, tot, s}`-vorm als `gaten()`. De eerste waarneming van een PID telt
bewust niet mee (die geeft nooit `gemeten` terug, zie `neem()`): anders zou de
openingstik van élke rit zichzelf als meetgat melden. `test-rit.js` speelt de
rit van 10-09 na door tijdens de "adapter los"-fase niets naar `pidVals` te
schrijven, en `plmutate.sh` bouwt beide foutmodi terug — de bekendeTik-guard
weg (valse meetgaten bij elke ritstart) en het sluiten van het interval weg
(een meetgat dat na herstel blijft doorgroeien).

**En de spiegelfout die er meteen in zat.** De eerste versie van deze meting
opende óók een meetgat bij een pure achtergrondbevriezing. Bij bevriezen staan
de pollus en de tiklus namelijk samen stil — dat is wat bevriezen ís — dus de
eerste tik terug boekt terecht een loopgat en leest daarna stempels die nog
van vóór de stilte zijn. Nagemeten: 90 s bevriezing gaf een loopgat van 90 s
**én** een meetgat van 5 s, en blok 14 wees daarmee tegelijk naar de
achtergrondkwestie en naar de bus. Precies de vorm van #77 (één herverbinding
te veel) en #103 (één te weinig): een signaal dat je bij de meting die #18 moet
beantwoorden de verkeerde kant op stuurt. De tik die zelf een loopgat boekt
oordeelt daarom niet meer over de data — hij opent geen meetgat en sluit er ook
geen. `test-rit.js` speelt die bevriezing na en `plmutate.sh` bouwt de fout
terug.

Blok 14 ("Liep de app door tijdens de rit?") meldt loopgat en meetgat nu
apart en zegt bij een herverbinding welke van de twee eraan voorafging: een
loopgat wijst naar de achtergrondkwestie, een meetgat naar de adapter of de
bus, en geen van beide betekent een socket die stierf en herstelde tussen
twee tikken. De blok-5-proef van #133 toetste eerst alleen `PLRit.gaten()`
tegen `plMeetStabielVoorstel()` en zou de rit van 10-09 zelf niet gevangen
hebben — 0 loopgaten, dus geen tegenspraak om op te reageren. Hij telt nu
`gaten().length + meetgaten().length` mee.

Er was nóg een lezer van dezelfde teller, en die is meegegaan: de #75-proef in
blok 5 meldde *"herverbinding(en) zonder enig gat in de meetlus … of de app is
heropgestart"* op basis van alleen het loopgat. Op de rit van 10-09 zou die
regel je dus naar een heropstart hebben gestuurd. Hij noemt loopgat en meetgat
nu apart, en "zonder allebei" is daar wat het is: een socket die stierf en
herstelde tussen twee tikken (#103).

**Wat dit niet oplost.** `plMeetStabielVoorstel()` werkte al vóór deze
wijziging en gaf de AI-analyse het juiste oordeel over de meetkwaliteit — dat
mechanisme leest rechtstreeks uit `pidHist`, los van `PLRit`. Dit issue ging
over het ritbeeld (blok 14) en de duiding eronder, de tweede lezer van
dezelfde onderbreking, niet over de eerste.

Aanvullend gemeten op 10-09-2026 (#164): een tweede, ongerelateerde bron van
dezelfde verwarring lag in laag 2 van de meetketen — een gefilterde meting
werd geboekt als NO DATA van de ECU, niet te onderscheiden van een dode bus.
Die laag is dezelfde dag weggehaald (zie hieronder); de bevinding hierboven
komt daar niet vandaan en blijft ongewijzigd staan.

### De begeleide run kostte ritminuten aan issues die dicht waren — 10-09-2026 (#166)

Geteld op 10-09: de begeleide run had vijftien stappen, en negen daarvan
noemden een issue als reden. **Zeven van die negen waren gesloten** — #19, #15,
#29, #68, #66, #79 en #58. Er werd nergens iets rood van, want de koppeling
tussen een stap en zijn issue stond in proza.

De duurste was de rijstap. Die eiste tien minuten (`minS: 600`) met als enige
onderbouwing: *"De opruimregel heeft vijf pogingen plus vijf herkansingen
nodig"* — dat is #29, gesloten op 02-09 mét `test-opruimmelding.js` als
tegenproef. Die tien minuten kochten dus niets meer, en ze stonden vóór álles
wat daarna nog moest.

**Waarom dit meer is dan opruimen.** De rit is de schaarse grondstof. Wat een
rit kost en niets oplevert, kost ook de stappen die er niet meer bij passen: op
08-09 stonden er zes issues te wachten op een rit, en werd er één ronde
gereden. Daar kwam bij dat elf van de vijftien stappen helemaal geen *rijdende*
auto nodig hadden — ze hadden de app nodig, of de app met de motor aan.

**Wat er nu staat.** Eén lijst, twee rondes. Elke stap draagt `nodig`
(`rijden`, `auto` of `toestel`), `ronde` en `issues` als data. De meetrit bevat
alleen wat een rijdende auto nodig heeft plus de voorbereiding die eraan
vastzit; de toestelronde draait stilstaand. Geen tweede lijst — twee filters op
dezelfde lijst, want een tweede lijst is precies wat `PIDLANE-WERK.md` en §11
eerder de kop kostte.

**De as die het onderscheid draagt, is bij het toetsen pas scherp geworden.**
Eerst stond er `nodig: 'rijden' | 'stilstaand'`, met de regel "iets stilstaands
mag in de rit als het een open issue dient". `plmutate.sh` liet zien dat die
regel niets afdwingt: de meetcontextvragen dienen #64, dus die mochten er onder
die regel gewoon in blijven staan — en dat is nu juist wat weg moest. Met drie
waarden klopt het wel. Het adaptergat (#133) heeft de **auto** nodig, want het
gat moet in déze meetreeks vallen; de meetcontextvragen hebben aan het
**toestel** genoeg. Een open issue is geen vrijbrief voor ritminuten.

**De optrekstap is weg.** Hij vroeg om een stevige acceleratie plus een druk op
een markeerknop, voor "de turbo-vraag en de sleepwijzer van #68". #68 is dicht,
en de turbovraag had die markering sowieso nooit nodig: blok 14 leidt hem af
uit de min/max die `PLRit` over de hele rit bijhoudt, niet uit een moment in
het log. Wat de stap wél deed — de bestuurder laten weten dát er onder
belasting gemeten moest worden — staat nu als punt in de oogstpoort.

**De rijstap sluit op de oogst en niet op de klok.** `_ritOogst()` noemt drie
dingen: is er gereden (snelheid bewezen, niet uit het geheugen), is er onder
belasting gemeten (spreiding op de MAP), en zijn de meet-PIDs uit de selectie
twee keer ververst. Tien minuten stapvoets in de file leverden minder op dan
drie minuten met wisselend gas, en de bestuurder kreeg in beide gevallen
hetzelfde antwoord. Een punt dat op deze auto niet te halen is — de MAP staat
niet in de selectie — blokkeert bewust niet, anders is de poort een muur.

**En een ladderfout die er los onder lag.** Het testrunscherm staat op
`z-index:9980`; de vensters die de begeleide run vanuit dat scherm opent staan
eronder — de meetcontextvragen op 9920, het logboek op 9975. Ze openden dus
achter het scherm waar de stap in staat. Zo mislukte de #64-proef op de rit van
10-09: de drie vragen wáren geopend, alleen onzichtbaar, en de stap meldde
daarna "het venster is niet beantwoord" — een bevinding over het issue, terwijl
het de ladder was. Het scherm zakt nu onder een venster zolang die stap loopt.
Voor stappen die je naar de app zélf sturen helpt dat niet (die zit onder álle
overlays) en daar blijft sluiten de goede zet; dat verschil staat als
`opent: 'venster'` of `opent: 'app'` in de stap.

**Wat hiervan nog onbewezen is.** De drempels van de oogstpoort — 15 km/u voor
"gereden", 10 kPa spreiding voor "onder belasting" — zijn gekozen en niet
gemeten. `test-begeleid.js` toetst dat de poort sluit en opent op de juiste
punten, maar niet of dat in een echte auto op het goede moment gebeurt. Sluit
hij te vroeg, dan levert de rit minder op dan hij kan; te laat, en de tien
minuten zijn terug onder een andere naam.

### Laag 2+3 stonden uit voor álle PIDs, een week lang zichtbaar — 09-09-2026 (#158)

> **HERZIEN OP 10-09-2026.** Wat hieronder staat over de sleutelvorm klopt en
> blijft staan. De conclusie die eruit getrokken werd — *dus moeten laag 2 en 3
> aan* — was fout, en de lagen zijn een dag later weer weggehaald. De meting die
> dat besliste staat in het kopje hierna. Deze tekst blijft ongewijzigd omdat de
> fout leerzamer is dan de correctie.


`FILTERED_PIDS` in `pidlane-datalog.js` droeg **suffixen** (`'05'`), terwijl
`validateAndSmooth()` twee regels verderop `FILTERED_PIDS.has(pid)` doet en de
meetketen de **volledige** pid doorgeeft (`'0105'`). Die opzoeking miste dus
altijd, en laag 2 (spike-filter) en laag 3 (smoothing) draaiden nergens.

Gemeten in blok 2 van de rit van 09-09: `validateAndSmooth("0105",200)` gaf
`200`. Tweehonderd graden koelwater kwam er ongefilterd doorheen — laag 1 vangt
alleen wat fysiek onmogelijk is, en 200 valt binnen −40…215.

**De reparatie gaat de andere kant op dan je zou gokken.** Niet `.slice(2)` in
`datalog.js` erbij, maar de tabel op volledige PIDs zetten. Reden: elke andere
tabel die diezelfde functie in dezelfde regels aanraakt — `PID_HARD_LIMITS`,
`pidVals`, `pidHist`, `getPidDef()` — is op de volledige pid gesleuteld.
`FILTERED_PIDS` was de enige uitzondering. Eén ding heeft één betekenis.

Er zat een tweede winst in die pas bij het schrijven opviel: een suffix is
dubbelzinnig over modes heen. `'05'` is zowel `0105` (live koelwater) als
`0205` (dezelfde waarde uit een freeze frame), en smoothing over een freeze
frame is zinloos — dat is één momentopname, geen reeks. Met de volledige pid
kan dat niet meer per ongeluk gebeuren.

`pidlane-fuel.js` compenseerde de suffixvorm met `traagSet.has(pid.slice(2))`
en werkte dus wél goed; die slice moest mee weg, anders zoekt hij `'05'` in een
lijst met `'0105'` en telt elke trage sensor ineens als dynamisch.

**Wat het inschakelen zichtbaar maakte, is het vermelden waard.** Twee bestaande
toetsen vielen om zodra laag 3 ging draaien, en allebei terecht:

- `test-parser.js` — *"koelwater precies op 215 mag door"* gaf 152,5. Dat is het
  gemiddelde van 90 en 215: laag 3 doet zijn werk. De toets meet nu op een verse
  reeks, zodat hij weer laag 1 meet in plaats van laag 3.
- `bproef-meetketen.js` — *"laag 1 laat 90 °C door"* gaf 91,5, want de 93 uit de
  parserproef erboven stond nog in `pidSmooth`. Dezelfde oorzaak, dezelfde fix.

Dat twee toetsen omvielen bij het aanzetten van een filter is het beste bewijs
dat het filter daarvoor niets deed.

**Hoe lang dit zichtbaar heeft gestaan, is de eigenlijke les.** De bevinding
stond sinds 02-09 in `test-parser.js` als LET OP, met de reden erbij dat hij
niet in diezelfde PR gerepareerd werd — één onderwerp per PR, en dat is een
goede regel. Ook blok 2 van de testrun meldde hem elke rit, en
`bproef-meetketen.js` schreef er zelfs bij: *"DIT IS VERANDERD: werk §11 en deze
proef bij"*. Drie plekken die het wisten, een week lang, en niemand die het
oppakte tot het als issue op de lijst kwam.

Een LET OP met een goede reden is geen bewaarplaats. Wat blijft staan hoort een
issue te zijn, want dat is de enige lijst die nagelopen wordt — dat staat al
bovenaan `CLAUDE.md` en dit is er de duurste illustratie van tot nu toe. Alle
drie de plekken zijn nu een toets die rood wordt in plaats van een melding die
je kunt lezen en laten staan.

### Laag 2 en 3 zijn weggehaald, en dit is waarom — 10-09-2026

Ze stonden één dag aan. Dit is wat er in die dag gemeten is, en waarom het
antwoord "weg" is en niet "beter afstellen".

**Eerst de basis, want die was ouder dan gedacht.** `FILTERED_PIDS` draagt
suffixen sinds `0135e85`, de **eerste commit in deze repo**. Laag 2 (spike-filter)
en laag 3 (middeling over twee monsters) hebben in de hele levensduur van deze
app nooit één keer gedraaid. Er is dus geen versie geweest die er beter van werd,
en geen klacht die eruit voortkwam.

**Wat het probleem eigenlijk was.** Niet "laag 2+3 staat uit". Wat er op 02-09
gevonden werd is dat `test-parser.js` beweerde de meetketen te dekken en dat niet
deed. Dat is een testprobleem. "Laag 2+3 draait nooit" was een *vondst van* dat
testprobleem, geen symptoom dat iemand ooit gezien had. Het onderscheid is niet
academisch: het bepaalt of je iets repareert of iets aanzet.

**Wat aanzetten opleverde, gemeten.**

| PID | bereik over de rit van 09-09 (10 min, 97 km/u) | laag 2 vuurt bij |
|---|---|---|
| Koelwater temp | 5 °C | sprong 89,3 of 26,8 van het gemiddelde |
| Inlaatlucht temp | 3 °C | 66,5 of 19,9 |
| Brandstoftrim lang B1 | 5,47 | 21,0 of 6,3 |
| **Accuspanning** | **2,76 V** | 2,8 of **0,8** |

Op zeven van de negen is laag 2 dus inert: de drempel ligt een orde van grootte
boven wat het signaal doet. De rit van 10-09 bevestigt het van de andere kant —
in vier minuten over 31 sensoren sloeg het filter **één keer** aan, en dat was de
testrun die er zelf 200 °C in duwde. Nul echte metingen geraakt.

Accuspanning is de uitzondering, en juist daar gaat het de verkeerde kant op: een
uitschieterdrempel van 0,8 V tegen een gemeten ritswing van 2,76 V. Daar vuurt
het filter wél, herhaaldelijk, zodra er gereden wordt — op precies de dips die je
in een diagnose-app wílt zien.

**En dan de gevolgketen die niemand had nagelopen.** `pidlane-plload.js`, de
hoofdmeetlus:

```js
const r = applyParsedBytes(pid, parsed[pid]);
if (r != null) { markPidData(pid); updPID(pid, r); checkStability(pid, r); … }
else markPidNoData(pid);
```

Een waarde die laag 2 weggooit wordt geboekt als **NO DATA van de ECU**. Er is
geen derde uitkomst. Gevolg: geen `_pidLastUpd`-stempel, dus PLRit telt `gemist`,
dus een gat in de reeks, dus `plMeetStabielVoorstel()` meldt dat de meting niet
stabiel was. En `markPidNoData()` voedt `_noDataStreak` en de kwaliteitsscore,
die via `pidOpruimen()` de sensor uit de selectie kan gooien.

**Een filter dat een echte meting weggooit is dus niet te onderscheiden van een
dode bus.** Dat is exact de verwarring waar #133 over gaat, en aanzetten bouwde
er een tweede bron voor.

**Laag 3 was niet inert.** Die verving elke opgeslagen waarde van die negen PIDs
door het gemiddelde van de laatste twee. Koelwater komt als hele graden van de
ECU (`A−40`), dus de app sloeg 89,5 op — een waarde die de sensor niet kán geven.
Op een signaal met 5 °C bereik over tien minuten viel er niets te ontruisen; wat
er wél veranderde is de meetgetrouwheid, en een krimpend bereik op precies de
PIDs die #66 al niet "bewegend" kan noemen.

**Wat blijft staan.** Laag 1 (harde fysieke limieten) en laag 1b (opvallend maar
echt: melden, onthouden, doorlaten) doen wél iets, en het goede. `FILTERED_PIDS`
blijft ook, maar heeft nog één lezer: `pidlane-fuel.js` gebruikt hem om trage van
dynamische sensoren te scheiden. Dat is een eerlijke tweede rol voor een lijst
die "welke signalen bewegen langzaam" betekent.

**De les zit niet in de uitkomst maar in de volgorde.** Drie kopjes hierboven,
op 02-09, stond het antwoord al opgeschreven:

> *"Laag 2 en 3 aanzetten is een gedragswijziging in de meetketen … Of de
> drempels (35 % sprong, 3,5σ, de 5-seconden bevestiging) na maanden uitstaan
> nog kloppen, is niet vanaf een bureau te zeggen. Dat verdient een eigen rit en
> een eigen PR."*

Die regel klopte. #158 deed het alsnog vanaf het bureau, op een syntactisch
argument — elke andere tabel is op de volledige pid gesleuteld, dus deze ook. Dat
is een goed argument voor consistentie en géén meting van wat er gebeurt als het
filter loopt. Elke merge hier is een deploy naar 100% van het verkeer.

Wat daarna volgde is de vorm om te herkennen: twee toetsen die omvielen, een
valse FOUT op de eerste rit, vervuilde reeksen in de testrun, en een PR om dat te
repareren. **Vier reparaties op een verandering die niemand gevraagd had.** Het
signaal dat je op het verkeerde niveau bezig bent, is dat elke fix een nieuwe
fix nodig heeft. Dan is de vraag niet "hoe repareer ik dit" maar "waarom doe ik
dit".

**Wat de toetsen nu bewaken.** Omgekeerd aan wat er stond: niet *wordt er
gefilterd* maar *komt de meting ongewijzigd door*. `test-parser.js` toetst dat
twee metingen op een traag signaal allebei onveranderd terugkomen — dat vangt een
teruggekeerde middeling, wat een null-of-niet-null-toets niet zou doen — en dat
een sensor met hele graden geen halve graad oplevert. Blok 5 doet hetzelfde op de
draaiende app, want juist een reeks die er al staat maakte de middeling zichtbaar.
`plmutate.sh` bouwt allebei de lagen terug als mutatie: dat is geen verzonnen
fout, die code stond er tot vandaag.

### De nieuwe proef sloeg op zijn eerste rit alarm, en hij had ongelijk — 09-09-2026 (#66)

De rit van 09-09 (Mazda CX-5, 10 minuten gereden, 97 km/u, alle vier de
aanvragers aan, busbelasting 93%) leverde precies wat de ronde ervan verwachtte:
131 proeven, één FOUT. Die ene FOUT was de proef die ik er de dag ervoor zelf in
had gezet.

```
FOUT De drempel voor "beweegt" scheidt beweging van stilstand
     drempel 2% van het bereik; 13 bewegen, 19 stil.
     Vlak onder de drempel: Motortoerental 108/160, …
     — de motor draait (652 rpm) maar het toerental telt niet als bewegend.
       Dan is niet de drempel verkeerd maar de reeks eronder (#66)
```

**De meting klopte; de gevolgtrekking niet.** Gemeten om 13:27, stationair op
652 rpm: het toerental had een bereik van 108 tegen een drempel van 160. Dat is
geen kapotte reeks maar een motor die stationair 108 toeren op en neer gaat. De
bestuurder antwoordde bij stap 9 van de begeleide run dan ook *"balken én lijnen
kloppen"* — mens en proef spraken elkaar tegen, en de mens had gelijk.

**De vorm is het punt, niet de fix.** De melding gaf een OORZAAK die nergens uit
bleek: *"dan is niet de drempel verkeerd maar de reeks eronder"*. Dat is
letterlijk dezelfde fout als #18 — de melding die beweerde wat hij niet gemeten
had — en die staat één kopje verderop in dit hoofdstuk beschreven. Ik heb hem
opnieuw gemaakt in een proef die er juist was om van opletten naar meten te gaan.

Wat de proef wél kon vaststellen: dát het toerental de drempel niet haalt. Wat
hij niet kon vaststellen: waaróm. Die twee zijn nu gescheiden:

- **bereik nul terwijl de motor draait** → FOUT. Dan staat de reeks werkelijk
  stil, en dat is een defect dat losstaat van de drempel.
- **bereik onder de drempel** → LET OP met het getal erbij. Dat is geen
  bevinding maar de meetwaarde waar #66 om vroeg.

**En daarmee heeft #66 zijn antwoord**, na twee weken wachten: bij stationair
toerental is 2% van het volle bereik (160 rpm op een schaal tot ~8000) te grof
om een trendlijn te geven, terwijl er 108 rpm échte beweging is. De vraag uit
het issue — te hoog of te laag — is daarmee een getal geworden in plaats van een
gevoel. Wat er níét uit volgt is welke drempel dan wél goed is; dat blijft een
ontwerpkeuze, nu met een gemeten ondergrens eronder.

**Losse waarneming over de rit zelf.** De bestuurder liep de *begeleide run* af
(13 stappen), niet de stappen uit `CAMPAGNE`. Daardoor is het
meetcontextvenster nooit beantwoord (#64 meldt dat zelf als LET OP, en dat ís
het gevraagde cijfer) en is de adapter niet bewust losgetrokken (#133 kwam op
"ok" zonder dat de proef ooit onder spanning stond). Twee lijsten met stappen
naast elkaar is dezelfde vorm waar dit hoofdstuk al twee keer aan ten onder
ging; de volgende ronde hoort te kiezen welke van de twee de rit stuurt.

**Die keuze is gemaakt, dezelfde dag: de begeleide run stuurt.** De twee
stappen zijn erin verhuisd (`meetcontext` en `adapterlos`), en `CAMPAGNE` zegt
dat nu ook met zoveel woorden in plaats van ze een tweede keer op te sommen. De
reden dat het die kant op gaat en niet andersom is bewijsbaar: de begeleide run
is degene die gevolgd wérd, en hij dwingt af wat `CAMPAGNE` alleen kon vragen —
elke stap doet wat de app zelf kan, laat zien wat er gebeurde, en overslaan kost
een reden die in het verslag komt.

Wat er bewust in `CAMPAGNE` blijft staan, is precies wat de run niet kan
afdwingen: de leesbaarheidsronde (#141, een oordeel met daglicht erbij) en de
A/B-proef van #64, want die kost twee betaalde analyses. De stap in de run toont
het venster los en toetst of een antwoord de promptregel haalt — dat is gratis;
of het antwoord het *rapport* verandert is een andere vraag en een andere prijs.

De volgorde binnen het staartje is niet vrij, en dat staat nu als eis in
`test-begeleid.js`: `meetcontext` vóór `adapterlos` (de vragen beantwoord je met
een verbinding die nog heel is), `slimweergave` vóór `adapterlos` (het
zelfgemaakte gat vervuilt precies de reeks waarop #66 beoordeeld is), en beide
vóór `meten` (anders leest blok 5 ze niet). Twee tegenproeven laten zien dat die
eisen rood kunnen worden.

### Zes issues wachtten op een rit, en de rit leverde herinneringen — 08-09-2026

Er stonden negen issues open en zes daarvan wachtten op iets dat alleen achter
het stuur gebeurt: #18, #64, #66, #132, #133 en #141. Sommige al twee weken.

**Wat ze deelden was niet het onderwerp maar de vórm.** In alle zes stond het
gevraagde als *"kijk of het klopt"*. Kijk of de trendlijn staat waar je er een
wilt. Kijk of het rapport het afslaan niet als storing meldt. Kijk of de
onderste regel leesbaar is.

Kijken is geen meten. Wat er van zo'n rit terugkomt is een herinnering, en die
is er bij de volgende ronde niet meer — en dan staat het issue er nóg een keer
met dezelfde zin in. Dat is precies waarom er per rit één ding tegelijk werd
nagekeken: elk ding kostte aandacht die niet vastgelegd werd.

**De ingreep is dat de rit zichzelf opschrijft.** Drie proeven in blok 5 leggen
nu vast wat tot nu toe van opletten afhing:

| proef | wat hij vastlegt | wanneer hij FOUT geeft |
|---|---|---|
| #66 | per sensor het gemeten bereik tegen de drempel, en apart de groep die er vlak onder zit | de motor draait maar het toerental telt niet als bewegend |
| #64 | welke meetcontextvragen beantwoord zijn en hoeveel regels dat de prompt oplevert | er is geantwoord en de promptregel is leeg |
| #133 | het voorstel "stabiele meting" naast het aantal gaten dat `PLRit` telt | de rit zag een gat en het voorstel zegt "ja, stabiel" |

**Alle drie hebben met opzet een echte faaltoestand.** Een blok dat alleen kán
rapporteren wordt een melder, en melders worden na twee ritten niet meer
gelezen — dat staat niet voor niets al in `CLAUDE.md` over altijd-rode tests, en
het geldt net zo hard voor altijd-groene. De faaltoestand is bij alle drie de
tegenspraak, niet het oordeel: de machine beslist niet of 2% de goede drempel
is (dat kan hij niet), maar wel dat een draaiende motor hoort te bewegen.

**En `CAMPAGNE` is één rit geworden in plaats van zes.** Zes momenten in één
rit, geordend op wat elkaar niet in de weg zit: eerst wat stilstaand kan
(leesbaarheid, meetcontext), dan wat rijdend moet (slimme weergave,
achtergrond, bulk-recorder), en de twee die de verbinding bewust stukmaken
helemaal aan het eind — want daarna is de meetreeks van die rit niet meer
schoon voor de stap ervoor. Die volgorde is het halve werk: in de oude opzet
kon stap 6 stap 3 ongeldig maken zonder dat iemand dat merkte.

Bewust buiten deze rit gehouden: de DID-sweep van de kaartmaker (1,9 uur, de
vorige twee ritten liepen hem grotendeels af, en F4A6 is gemeten en bestaat
niet) en de km-standmodule (#138), die een checklist wordt en geen diepere data
nodig heeft.

### Waar de AI-rekening werkelijk zit — gemeten 08-09-2026 (na #114)

Vervolg op #114. Toen bleek caching niet te kunnen; de vraag daarna was waar de
kosten dán zitten. Twee metingen, en de eerste keert het beeld om waar #114 op
gebouwd was.

**1. De invoer is zes keer kleiner dan aangenomen.** #114 rekende met *"een
realistische analyse van 8k invoer + 1,5k uitvoer"*. Nagemeten met de échte
`runQuickAI()` — 20 actieve sensoren, twee DTC's, `plFetch` vervangen om de
uitgaande body op te vangen:

| deel | tekens | aandeel |
|---|---:|---:|
| systeemprompt | 2049 | 43% |
| vaste opmaakinstructie in de user-prompt | 1481 | 31% |
| **werkelijke meetdata (sensoren + DTC's)** | **1239** | **26%** |
| totaal | 4769 | ~1289 tokens |

Geen 8k maar ~1,3k tokens. **Daarmee is de hele invoerkant ongeveer een tiende
van de rekening**, want de uitvoer staat op `maxTokens` 4000 × `uitvoerFactor`
0,55 ≈ 2200 tokens: 7,7 credits tegen 0,9 voor de invoer. De uitvoer is ~90%.

Dat zet #114 in verhouding: dat issue mikte op de systeemprompt, ~3,6% van een
analyse. Maar het zet óók de voor de hand liggende opvolger in verhouding — de
meetdata snoeien raakt 26% van 10%. **Wat de rekening bepaalt is de lengte van
het rapport, en dat is een productbesluit, geen technische ingreep.**

Bijvangst: van de user-prompt is 54% vaste opmaakinstructie en 46% data. De
grootste post in het "snoeien"-hoekje is dus niet de meetdata maar de
sjabloontekst — en die staat er met reden, want hij dwingt de rapportstructuur af.

**2. De hervraag-lus bij `max_tokens` stuurt de invoer opnieuw.** Kapt een
rapport af, dan doet `apiFetch()` tot twee vervolgcalls met "ga exact verder", en
elke call draagt de volledige invoer plus alles wat er al beantwoord is:

| | invoer totaal | factor |
|---|---:|---:|
| niet afgekapt | 26.780 tekens | 1,00× |
| 1× afgekapt | 59.234 | 2,21× |
| 2× afgekapt | 97.362 | 3,64× |

(gemeten met een prompt van 24.700 tekens, zodat de factor los van de promptmaat
te lezen is). Elke vervolgcall is een eigen `handleMessages` en dus een eigen
afboeking binnen het saldo-slot. Bij de werkelijke promptmaat hierboven is dat
in absolute zin bescheiden — ~2,3 credits per dubbel afgekapte analyse — juist
omdát de invoer klein is.

**En hier zit de val, want de voor de hand liggende fix is niet gratis.**
`max_tokens` verhogen lijkt kosteloos: een plafond kost niets zolang het niet
gehaald wordt, en er wordt op werkelijke uitvoer afgerekend. Maar deze app
koppelt dat plafond aan haar eigen kostenpreview: `ontleed()` schat de uitvoer
als `maxTokens × uitvoerFactor`, en dat getal voedt zowel het previewvenster als
de saldopoort die een analyse blokkeert bij onvoldoende tegoed. Van 4000 naar
16000 gaan verviervoudigt dus de geschatte kosten en kan klanten buitensluiten
voor een analyse die in werkelijkheid niets duurder is.

Twee dingen maken dat erger, en ze zijn allebei het opschrijven waard:

- **Afkappen leert de schatter precies het verkeerde.** `uf` wordt bijgesteld
  met `min(1, uitTok / maxTokens)`. Bij een afgekapt rapport ís `uitTok` gelijk
  aan `maxTokens`, dus elke afkapping duwt `uf` naar 1,0. Het te lage plafond
  leert de schatter dat de uitvoer altijd het plafond haalt.
- **De bijstelling bevriest.** Het gewicht is `min(0,25, 1/(n+2))`. Na honderd
  calls is dat ~0,01, dus een verhoogd plafond zou honderden analyses lang een
  te dure schatting geven voordat `uf` meezakt.

De volgorde die daaruit volgt: **eerst de schatting losmaken van het plafond**
(schatten op waargenomen uitvoer in plaats van op de bovengrens), en pas daarna
het plafond verhogen. Andersom zet je de saldopoort dicht voor klanten die niets
verkeerd doen.

**Die eerste stap is gebouwd (08-09-2026).** `_uitSchat()` in
`pidlane-credits.js` kalibreert nu op absolute waargenomen uitvoer in plaats van
op een fractie van het plafond, met drie bronnen in deze volgorde: het
gemiddelde voor dít plafond, anders het algemene gemiddelde afgetopt op het
plafond, anders — alleen bij een koude start zonder metingen — de oude vorm. Die
derde stap is er met opzet: de eerste analyse op een vers toestel raamt precies
zoals hij deed.

Twee ontwerpkeuzes die het waard zijn te onthouden:

- **Per plafond een eigen gemiddelde.** Eén gemiddelde over alles zou de
  hulpvragen (plafond 600–900) en de volle rapporten (4000) door elkaar halen:
  de een trekt de ander omhoog, de ander de een omlaag. De aftopping op het
  plafond doet de rest — een hulpcall kan nooit meer ramen dan hij mag uitvoeren.
- **Een bodem van 0,05 op het bijstelgewicht**, die `uf` niet heeft. Zonder
  bodem zakt `1/(n+2)` naar nul en volgt de raming een veranderde rapportlengte
  nooit meer. 0,05 is effectief een venster van ~20 metingen.

De sleutel `pl_credits_kalib` migreert vanzelf: een opslag met alleen
`{tpt, uf, n}` krijgt de nieuwe velden erbij en valt tot de eerste meting terug
op de oude vorm. Dat aanvullen is geen netheid — zonder die regel rekent
`_uitSchat()` `max * undefined` = `NaN`, en een `NaN`-vergelijking in
`preflight()` is altijd false, dus dan laat de saldopoort stilletjes álles door.
Daar staat een eigen toets op, en het is ook de vierde mutatie in `plmutate.sh`.

`test-uitvoerschatting.js` (19 toetsen) laadt de echte module en stuurt de
kalibratie aan via de publieke `PLCredits.boek()` — dezelfde weg als de app na
elke AI-call. De tegenproef zet de oude formule terug in de bron en eist dat de
raming dán wél viervoudigt. Blok 5 meet hetzelfde op het toestel, waar een écht
gegroeide kalibratie in localStorage staat; bij nul metingen meldt hij LET OP in
plaats van FOUT, want dan is meeschalen juist het goede gedrag.

**Wat hiermee nog niet opgelost is:** het plafond zelf staat nog op 4000. Dat
verhogen is stap twee en hoort een eigen ronde te krijgen, met de vraag erbij
hoe vaak rapporten werkelijk afkappen — te tellen in het kasboek, zoals
hieronder beschreven.

**Hoe vaak het gebeurt, weten we niet.** `PidLaneEvalLog.log()` begint met
`if(!s) return;` — buiten een actieve veldlabsessie wordt er niets vastgelegd,
en `vlDerive()` laat `part` en `stop` sowieso uit de afgeleide vallen. De
persistente bron is sinds #83 het kasboek: elke vervolgcall is een eigen
`handleMessages` en dus een eigen `TokenLog`-regel, dus meerdere `ai-call`-regels
van dezelfde klant binnen enkele seconden zijn een afgekapt rapport. Dat is de
plek om het te tellen zodra er productiedata staat.

### Promptcaching kan hier niet aan — gemeten 08-09-2026 (#114)

#114 vroeg om promptcaching aan te zetten: de systeemprompt en `AUTO_KENNIS`
gaan bij elke analyse opnieuw als verse invoer mee. Het issue zei er zelf bij:
**meten vóór bouwen**, en *"levert dat weinig op, dan is 'niet doen, met dat
getal erbij' ook een goede uitkomst."* Dat is het geworden.

**Hoe er gemeten is.** `plFetch` vervangen — het laagste punt, net als de
nep-adapter bij de browserproeven — zodat de échte promptopbouw in `apiFetch()`
onveranderd draait en alleen het uitgaande `body.system` wordt opgevangen. Daarna
drie keer een analyse: zelfde auto met andere live toestand, en een andere auto.

| meting | tekens | tokens (÷ 3,7) |
|---|---:|---:|
| systeemprompt totaal | 2054 | ~555 |
| gedeelde prefix — zelfde auto, andere toestand | 1339 | ~362 |
| gedeelde prefix — andere auto | 142 | ~38 |

De 3,7 is niet gegokt: dat is `CFG.tekensPerToken` uit `pidlane-credits.js`, en
die wordt na elke call op de echte `usage` bijgeijkt.

**Het getal dat de vraag beslist: de minimum cachebare prefix van
`claude-sonnet-5` is 1024 tokens.** Onder die grens cachet de API niet — zonder
foutmelding, met `cache_creation_input_tokens: 0`. De hele systeemprompt is
~555 tokens en zit daar 46% onder. De stabiele prefix die er werkelijk is, zit
er 65% onder.

**Dat maakt dit geen "nog niet doen" maar een "kan niet".** Zelfs de perfecte
verbouwing — alles wat varieert naar achteren, zodat 100% van de systeemprompt
één vaste prefix wordt — komt uit op ~555 tokens en cachet nog steeds niet. Er
valt hier geen herordening te bedenken die de drempel haalt, want de drempel
ligt boven het totaal.

**Waarom de prefix sowieso vroeg breekt, voor wie het later toch nameet.** De
vaste en variabele stukken staan door elkaar, niet na elkaar:

1. vaste aanhef (`Jij bent PidLane AI-Monteur…`)
2. **`VOERTUIG: …` plus de dossierregel** — per auto
3. `pidlaneBasisRegels()` — de HARDE REGELS zijn vast, maar de brandstofregel
   erbovenop hangt aan het voertuig
4. regel 6 — vast
5. **regel 7 met `GEMETEN TOESTAND NU: …`** — toerental en snelheid, dus per call

Daar komen `_situatiePromptLine()`, het rapportenblok en
`plMeetcontextPromptLine()` achteraan, alle drie variabel. Vandaar 142 tekens
tussen twee auto's: dat is de aanhef plus het begin van "VOERTUIG: ".

**Eén aanname uit het issue klopte niet.** *"systeemprompt + AUTO_KENNIS gaan
bij elke analyse opnieuw mee."* De bank telt 14 merken en 3679 tekens, maar
`autoKennisVoorMerk()` geeft alleen de gevonden merkregel terug, gefilterd op
brandstof. Er gaat dus nooit meer dan één merk mee — en dat stuk is per
definitie voertuigafhankelijk, dus het zou ook na een verbouwing buiten elke
gedeelde prefix vallen.

**En de bovengrens van de winst, voor het geval het wél had gecachet.** Een
cache-read kost 0,1× de gewone invoerprijs, dus caching van de volle 555 tokens
scheelt ~500 tokens invoer per analyse. Tegen het tarief uit het issue (0,7
credits per 1k invoer) is dat ~0,35 credit, op een realistische analyse van 8k
invoer plus 1,5k uitvoer (~10,9 credits): **ruim 3%.** Dat is de theoretische
bovengrens van iets dat niet kan.

**De sterkste tegenwerping, en waarom die het ook niet haalt.** Nagemeten op
08-09: van de 2054 tekens systeemprompt is ~1775 identiek tussen twee
verschillende auto's (~480 tokens) — er varieert veel minder dan de karige
gedeelde prefix van 142 tekens doet vermoeden; het vaste zit alleen dóór het
variabele heen. Daar komt bij dat de user-prompt nog 1481 tekens vaste
opmaakinstructie draagt (~400 tokens), die je naar de systeemprompt zou kunnen
verhuizen. De maximale herordening is dus: alles wat vast is naar voren, de
opmaakinstructie erbij, al het variabele erachter. Dat komt uit op **~880
tokens** — nog altijd 14% onder de 1024 van `claude-sonnet-5`. Het scheelt niet
veel, en het haalt het niet.

**Wanneer dit herzien moet worden — en dat is het enige wat hier open blijft.**
De uitkomst hangt aan het model, niet aan onze code: `claude-opus-5` heeft een
minimum van 512 tokens. Een volledig herordende systeemprompt van ~555 tokens
zou daar nét overheen komen, met 8% speling en alleen als de prefix 100% vast
is — wat hij niet kan zijn, want de voertuigregel hoort erin. Stapt de app ooit
over op een model met een lagere drempel én groeit de vaste tekst, dan is dit
opnieuw een vraag. Nu niet.

### De wachter mat de knop en niet de tekst — 08-09-2026 (#144)

Een schermfoto: de onderkant van het Run-venster valt weg achter de drie
Android-knoppen. Met de opmerking erbij dat er al meerdere vensters voor
gerepareerd zijn, en of er niet een test van te maken viel.

**Die test bestond al, en dit venster stond er al in.** `bproef-schermranden.js`
bewaakt sinds #71 dat elk onderste vel boven de navigatiebalk blijft, en de
ronde van #134/#135 had het Run-venster expliciet nagelopen. De conclusie die
daar is opgeschreven:

> De vier volschermvensters uit koopcheck.js en het Run-venster hadden geen
> `--pl-sab` in de bron en waren tóch ruim: ze eindigen met een knop hoog in
> een lang paneel. Nog een reden om te meten en niet te lezen.

Die laatste zin is goed en klopt nog steeds. De conclusie eromheen was een
meting op één toestelmaat, en is als eigenschap van het venster opgeschreven.
Twee dingen maakten hem onwaar:

1. **Het paneel groeide.** #123 verhuisde diezelfde dag de
   bevindingenschakelaar mét zijn uitleg van het ☰-menu naar dit venster. Op
   een kort scherm gaat `#runOv` daardoor scrollen, en pas dán komt de
   onderrand tegen de knoppenbalk aan.
2. **De proef mat de verkeerde maat** — en dat is de kant die het waard is te
   onthouden, want de les stond al ín het bestand. Onder "twee meetlessen,
   allebei duur betaald" staat sinds #135 letterlijk: *de laagste knop is niet
   altijd de maat.* Die les was daar toegepast op het keuzescherm, en nergens
   anders. Nagemeten op 360×640 met een balk van 48px:

   | maat | Run-venster |
   |---|---|
   | laagste **knop** ("Aan") | 65px — ruim |
   | laagste **tekst** ("staat de balk uit, dan…") | 43px — eronder |

   De knop was te raken; de zin die uitlegt wat hij doet, niet te lezen.

**De reparatie is één regel** — de onderrand van `#runOv` telt `--pl-sab` mee,
zoals elk ander vel dat doet. Dat is de kleinste helft.

**De andere helft is dat de wachter nu twee maten heeft, en op twee maten
kijkt.** Elk van de dertien vellen wordt sindsdien óók op zijn laagste
*zichtbare tekst* gemeten, en de hele reeks draait een tweede keer op 360×640.

Bij het bouwen van die tekstmaat viel de voor de hand liggende variant meteen
om: "het laagste element" gaf voor twaalf van de dertien vellen exact 0px. Een
vel is een volschermwikkel met `inset:0` waarin een kaart hangt, en die wikkel
lóópt tot de onderrand — dat mag, hij is de halfdoorzichtige achtergrond. Een
maat die overal hetzelfde antwoord geeft, onderscheidt niets. Tekst is wel de
klacht: "komt niet geheel in beeld" gaat over iets dat je moet kunnen lezen.
Een `Range` om de tekstknoop meet de regel zelf in plaats van de doos eromheen,
en dan is er precies één vel rood — het vel uit het issue.

Het korte scherm is de tweede helft daarvan, en even belangrijk. Op 412×915 had
dit paneel 257px over: daar valt niets te zien, hoe je ook meet. Een paneel dat
moet scrollen is de voorwaarde waaronder deze fout bestaat, en die voorwaarde
hoort de proef zélf te maken in plaats van te wachten tot iemand er een
schermfoto van stuurt. `plbrowser.js` kan het venster daarvoor nu verkleinen
zonder opnieuw op te starten.

**De vorm om te onthouden.** Dit is dezelfde als bij #142 (*"beide keren stónd
de wachter er al"*) en bij #116 (*"de meetlat mat naast"*), en dat is nu drie
keer in één week. Een groene proef zegt: wat ik meet, is in orde. Hij zegt niet
dat ik meet wat er misgaat. De vraag bij een bevinding die langs een bestaande
wachter kwam, is daarom nooit alleen "waarom is dit stuk" maar ook **"wat kijkt
die wachter aan, en waar houdt dat op"** — en die vraag stond hier drie regels
boven het antwoord.

### De melding beweerde wat hij niet gemeten had — 08-09-2026 (#18)

`PLAchtergrond` schreef bij elke terugkomst één regel in het logboek:

```
📴 De app was 120 s weg — de meetlus stond in die tijd stil (#18)
```

Het eerste deel is een meting. Het tweede is een oordeel, en dat is er
anderhalve week lang stilzwijgend bij gezet. De module hangt aan
`visibilitychange` en weet daarmee precies één ding: hoe lang de app
onzichtbaar was. Of de meetlus in die tijd ook werkelijk stillag, weet hij
niet.

**Op de rit van 02-09 om 23:22 was dat oordeel aantoonbaar fout, en het log
eronder sprak het in dezelfde seconde tegen.**

| tijd | wat |
|---|---|
| 23:17:59 | app verborgen |
| 23:18:05 | `SPP automatisch herverbonden` |
| 23:18:18 | `ELM327 initialisatie klaar` |
| 23:18:20 | `Monitor: UITVAL:0105 — levert geen data meer` |
| 23:18:32 | `0105 hersteld na ~34s uitval` |
| 23:18:35 | `Verificatie: Niet gereproduceerd` |
| *stilte* | |
| 23:19:59 | terug — "de app was 120 s weg, de meetlus stond stil" |

De app deed in de eerste ~36 seconden ná het verbergen een volledige
herverbinding mét ELM-init, zag een sensoruitval, startte een verificatie en
rondde die af. Pas dáárna heeft Android hem bevroren. Werkelijk stil: ~84 s.
Gemeld: 120 s.

**En dat verkeerde getal werd doorgegeven.** Blok 5 legde het gat dat `PLRit`
uit zijn eigen tikken afleidt (64 s) naast de afwezigheid die `PLAchtergrond`
kent (120 s), en zette LET OP zodra die meer dan een kwart uiteenliepen —
*"een van beide meet iets anders dan de onderbreking zelf"*. Dat was ook zo, en
het was geen bevinding: de aanlooptijd tot de bevriezing zit er per definitie
tussen. De proef sloeg dus alarm op precies het getal dat hij hoorde te
rapporteren.

**De reparatie is een hartslag die alleen loopt terwijl de app weg is.** Elke
seconde één tik die niets doet behalve `Date.now()` opschrijven. Vuurt hij, dan
liep de lus; vuurt hij niet, dan lag hij stil. De grootste stilte tussen twee
tikken ís de bevriezing — gemeten, niet aangenomen. Kosten: één `setInterval`
tijdens een vensterwissel, en die staat stil zodra de pollus stilstaat, wat
juist het punt is.

Dat levert in één keer de getallen op waar richting B van het issue om vraagt:

| veld | wat het zegt |
|---|---|
| `door` | hoe lang de app na het verbergen nog doorliep — de aanlooptijd |
| `stil` | hoe lang de meetlus werkelijk niets deed |
| `na` | liep hij daarna uit zichzelf weer? Dan was het **afknijpen**, geen bevriezing |
| `slagen` | hoe vaak de hartslag vuurde; nul betekent meteen bevroren |

**`na` is niet de minst belangrijke van de vier.** Chromium knijpt een
verborgen tab eerst af naar één tik per minuut vóórdat Android het proces
stilzet. Dat leest als een bevriezing van een minuut, maar de lus komt uit
zichzelf terug — en dat vraagt om een andere oplossing dan een foreground
service. Zonder dit getal zijn die twee niet uit elkaar te houden.

**Drie plekken die nu het onderscheid volhouden.**

1. *De melding.* Noemt de duur zonder het oordeel, of het gemeten oordeel mét
   de duur. Liep de lus door, dan is dat `info` en geen `warn`: het log-niveau
   is daarmee zelf een meetwaarde geworden.
2. *Blok 5.* Het **bestaan** blijft het alarm — ziet `PLRit` een gat waar
   `PLAchtergrond` niets van weet, dan lag de lus stil zonder dat de app het
   doorhad, en dat is FOUT. De **duur** is een meetwaarde, en die vergelijking
   loopt nu tussen twee getallen die hetzelfde meten: het gat van `PLRit` tegen
   de gemeten stilte. De aanlooptijd staat als getal in het verslag.
3. *Blok 14.* Stond *"een gat betekent dat de meetlus zelf niet liep (Android
   bevriest WebView-timers op de achtergrond)"* — waar voor het eerste deel, een
   toegeschreven oorzaak voor het tweede. `plGatDuiding()` legt nu elk gat naast
   de perioden die `PLAchtergrond` werkelijk heeft vastgelegd. Valt het
   erbuiten, dan lag de lus stil terwijl de app in beeld stond, en dat is #18
   niet — dan is het de adapter, de bus of een vastgelopen sweep.

**`null` is geen nul, en dat is de kern.** Startte de hartslag niet, dan staat
`stil` op `null` en niet op `0`. Nul betekent "de lus liep door" — een
uitspraak. Niet-gemeten is iets anders dan niet-gebeurd, en die twee als
hetzelfde lezen is exact de fout die dit issue anderhalve week open hield, één
laag hoger. Hetzelfde geldt in `plGatDuiding()`: `null` (geen module) is
"niet te zeggen", `[]` (module, geen perioden) is "de app was niet weg".

**Wat dit voor richting 1 betekent.** De aanlooptijd van ~36 s was het
bruikbaarste getal van de hele rit van 02-09, en het kwam er met de hand uit
door twee logs naast elkaar te leggen. Nu meet de app het zelf, elke keer. Twee
dingen worden daarmee concreter: een korte vensterwissel kost waarschijnlijk
niets (de drempel van 10 s waarop de socket wordt nagekeken zit ruim binnen die
36 s, en is daarmee onderbouwd in plaats van gekozen), en een foreground service
hoeft geen milliseconden te winnen maar een gat van deze orde te overbruggen.

**Wat er níét mee opgelost is.** De bevriezing zelf. Dat blijft richting 1
(foreground service plus wake lock) of de vierde richting uit het issue
(picture-in-picture), en dat is native werk. Deze ronde levert de getallen
waarmee die keuze onderbouwd wordt in plaats van gegokt — dat was punt B van de
route die op 01-09 gekozen is. Punt A, de vensterwissel bij het opslaan
weghalen, loopt via #132: alle twaalf exportknoppen lopen door dezelfde
`download()` die eerst `nativeShareFile()` probeert, en dát is de vensterwissel.

**Twee toetsen erbij, en ze zijn allebei nieuw van vorm.**
`test-achtergrondproef.js` speelt de rit van 02-09 na met béide echte modules
in één sandbox op één gestuurde klok — `PLRit` krijgt zijn gaten via
`tik(nuOverride)`, `PLAchtergrond` zijn stilte via de hartslag — en eist dat
dezelfde rit die toen LET OP opleverde nu groen is, mét de aanlooptijd erbij.
`test-gatduiding.js` toetst de toewijzing in blok 14 los, want dat blok heeft
een halve testrun nodig om te draaien en een oordeel dat alleen in de auto te
toetsen is, wordt niet getoetst.

### Twee wachters die net niet ver genoeg reikten — 08-09-2026 (#142)

#142 kwam binnen als een CodeQL-samenvatting van buiten: elf bevindingen,
waarvan zes "CRITICAL, fix now". Nagemeten in de bron bleven er twee over die
werkelijk iets waren, en die twee hadden dezelfde vorm — en dát is het punt
van dit kopje, niet de fixes zelf.

**Beide keren stónd de wachter er al.** Dat is precies waarom ze bleven staan.

*Airtable-formules.* Op vier plekken ging een tekst als letterlijke waarde een
`filterByFormula` in, geëscaped met `.replace(/'/g, "\\'")`. Die vervanging is
globaal, dus de bekende "alleen het eerste voorkomen"-fout was het niet — daar
had ik bij de eerste lezing dan ook op gekeken en hem goedgekeurd. Het gat zat
een laag dieper: de **backslash zelf** werd niet ontsnapt. Bij invoer `a\` plus
een quote maakt de oude regel er `a\\'` van, en in de formule is `\\` een
ontsnapte backslash met daarna een quote die de string alsnog sluit. Alles wat
er dan volgt staat als formule-syntax in de vraag aan Airtable. Schrijven kan
een formule niet, maar filteren wel — en daarmee is het een orakel dat per
verzoek één ja/nee over een afgeschermd veld prijsgeeft, `PassHash` incluis.

*De opnametabel van de expert.* `_recRowsHtml()` in `pidlane-remote.js` zette
`esc()` netjes op `r.name` en `r.unit`, maar de vier cijferkolommen gingen ruw
de `innerHTML` in, met alleen een null-controle ervoor. Die rijen komen van de
andere kant van de remote-sessie. Een peer die in plaats van een meetwaarde een
stukje markup stuurt, schreef dat rechtstreeks in het venster van de expert.

**De les zit in wat de eerste beoordeling wél en niet zag.** Ik heb #142 eerst
per punt afgelopen en de Airtable-bevinding afgedaan als "deels reëel,
medium-laag: de replace is wél globaal". Dat klopte, en het was toch het
verkeerde antwoord — ik had de bevinding getoetst aan de fout die ik verwáchtte
(niet-globale replace) in plaats van aan de vraag die ertoe doet: *gaat de
string ergens open?* Pas bij het bouwen van de test kwam die vraag boven, en
toen viel het gat in één keer om. Een externe scanner die de goede plek
aanwijst met de verkeerde reden erbij, is nog steeds de goede plek.

Dat is meteen de reden dat de toetsen hier niet kijken of er geëscaped is maar
of de string dichtgaat. `test-formule-escape.js` leest een stringliteral zoals
een formule-parser dat doet; `test-adminbron.js` deel 11 vergelijkt het
**syntaxskelet** van de uitgaande formule met dat van een onschuldige zoekterm
— lukt het een zoekterm om ook maar één teken syntax toe te voegen, dan valt
hij om. Bij de eerste opzet had ik daar een zwakkere controle staan die de
oude, kapotte regel gewoon goedkeurde; dat bleek pas door de tegenproef met de
hand te draaien, vóór de mutaties in `plmutate.sh` stonden. Vier mutaties
houden het nu vast.

**Wat er níét gerepareerd is, en waarom.** De negen andere punten uit #142
staan beoordeeld in de issue zelf. Twee ervan zijn het noemen waard omdat de
conclusie tegen de scan in gaat: de sleutel in `localStorage` is een bewuste
afweging (de standaardmodus is proxy, en `sessionStorage` botst met het
herladen van de Android-WebView), en de "stack trace exposure" zit uitsluitend
in `test-*.js`-harnassen — `worker.js` geeft naar buiten alleen `error.message`.
Het pad-traversalpunt in `plbrowser.js` is echt maar draagt geen risico: die
server bindt op `127.0.0.1`, draait alleen tijdens een testrun en heeft als
enige client de Chromium die het script zelf start.

Los daarvan gevonden en met opzet laten staan: `esc(r.name)` toont bij een
ontbrekende naam nog steeds het woord "undefined" in de naamkolom. Dat is een
weergavenetheid in een tekstkolom, geen injectiepad, en hoort dus niet in
dezelfde wijziging. Vastgelegd in `test-remote-tabel.js` deel 6 zodat het niet
zoekraakt.
### De beheerpagina sloeg niet op: de nep-worker was een tweede waarheid — 08-09-2026 (#146, opgelost)

"Opslaan" op de instellingenkaart van `admin/beheer.html` gaf **"no_items"**.
`saveAll()` stuurde een plat object (`{door_saving_active:true, feat_demo:…}`)
naar `POST /api/config`, terwijl de Worker (`handleConfigPost`) een
`items:[{Key,Value,Description}]`-array verwacht en op een lege `payload.items`
met `no_items` (400) afkapt. Het oude, werkende `admin.html` bouwde die array
wél — bij de overstap naar `beheer.html` (#139) is die vorm niet meegekomen.

**Waarom niemand het zag tot een klant het meldde.** De oefenmodus in
`beheer.html` heeft een eigen nep-worker (`oefenAntwoord`) die de echte route
naspeelt, zodat de pagina te leren valt zonder op productie te werken. Die nep
deed voor `/api/config` POST een `Object.assign(D.config, body)` — hij *mergede
een plat object*. Daarmee "werkte" opslaan in oefenmodus precies zolang
`saveAll` het verkeerd deed: de nep en de fout pasten bij elkaar, en de echte
Worker was de enige die de mismatch liet zien. Dat is dezelfde vorm als de
gewaarschuwde "tweede waarheid" uit CLAUDE.md: een testdubbel dat soepeler is
dan het origineel bewijst niets.

De reparatie is dus twee kanten: `saveAll()` bouwt weer een `items`-array (met
`String()`-waarden, zoals GET ze ook teruggeeft), én de nep eist nu net zo hard
`items:[…]` en geeft anders `no_items`. Pas daarmee kan een browserproef de
fout vangen: `bproef-beheerpagina.js` deel 6 zet een schakelaar om, bewaart, en
kijkt of `OEFEN_DATA.config` de waarde echt draagt — met de oude platte body
blijft die `undefined` en wordt de proef rood. Een detail dat bij die proef
hoort: `callWorker()` gooit in oefenmodus niet op `ok:false`, dus `saveMsg`
toont sowieso "opgeslagen" — het enige eerlijke signaal is de config zelf.

### Proeftegoed aan het account: de kolom bestáát écht — 08-09-2026 (#113, opgelost)

#113 was het zwaarste open punt in de credits-hoek: het proeftegoed hing aan
het toestel (`gratisStart: 25` in localStorage), dus app-gegevens wissen of een
tweede profiel gaf telkens opnieuw credits. De **code** loste dat al op bij #49
(29-08): de client deelt niets meer uit, en `handleKlantOnboarding` in
`worker.js` boekt `KLANT_START_SALDO` (20) bij en zet het vinkje
`StartTegoedGegeven` — één keer per account, binnen `metSaldoSlot()`. `alGehad =
f.StartTegoedGegeven === true` is de hele grendel.

**De vergissing die bewaard hoort te blijven.** Zowel de issue-tekst als
`CAMPAGNE` bleven ná #49 nog zeggen *"gratisStart: 25 staat in localStorage"*.
Dat was toen al onjuist. Een beschrijving die ooit klopte en het niet meer doet
leest even dwingend als een die klopt — precies de vorm waar CLAUDE.md voor
waarschuwt. De `CAMPAGNE`-regel is er in deze ronde uit; hij hoorde niet meer in
"wat deze ronde niet oplost".

**De enige echt open vraag, nu beantwoord.** De vorige analyse (03-09) kon van
buitenaf niet zien of de kolom `StartTegoedGegeven` in de Airtable-tabel
`Klanten` bestond. Bestond hij niet, dan zou `klantPatch` (met `typecast:true`)
het veld kwijtraken, las `f.StartTegoedGegeven` altijd `undefined`, bleef
`alGehad` op `false` en keerde **elke** onboarding-call opnieuw 20 uit —
hetzelfde gat, verplaatst van het toestel naar de route. Op 08-09 nagekeken in
de base *PidLane Config* (`appUAuyRxK18T7ImK`): het veld bestaat
(`fldmAOV9iBsHrMepW`, type checkbox, met de beschrijving die zegt waarvoor het
dient). De grendel wordt dus niet stil ondergraven.

**Wat er nog getoetst moest worden, is er nu.** `test-saldo-slot.js` bewees met
een bronscan dát de functie binnen het slot schrijft; dat is niet hetzelfde als
bewijzen dat de grendel wérkt. `test-onboarding-tegoed.js` draait nu de echte
handler: eerste call kent 20 toe en zet de vlag, tweede call kent 0 toe en laat
het saldo staan, en de tegenproef laat zien dat de **vlag** beslist en niet het
saldo (vlag aan + saldo 0 → niets erbij; vlag uit + saldo 500 → tóch de
eenmalige 20). Een mutatie in `plmutate.sh` legt `alGehad` plat en maakt die
delen rood.

**De migratie uit "Klaar als" is grotendeels een non-issue.** Wie in het oude
model zijn 25 kreeg, had geen `Klanten`-account — dat tegoed leefde op
localStorage zónder registratie (zie de tabelbeschrijving). Er is dus geen
serversaldo dat "stilletjes verloren" kan gaan. Een account dat al bestond vóór
de vlag er was, krijgt bij zijn eerstvolgende onboarding eenmalig 20 (de vlag
stond nog niet aan) en daarna nooit meer — mild, geen herhaalbaar gat. Wil je
dat ook dat eenmalige restje dichtgaat, dan is dat één handmatige zet
`StartTegoedGegeven: true` over de bestaande rijen; dat is een bewuste
productie-ingreep en staat los van deze fix.

### Twee schermfoto's, dertien vensters, drie echte gaten — 08-09-2026 (#134, #135)

#134 ("Rapporten", uit het ☰-menu) en #135 (de deur "Wat is er met mijn auto?")
kwamen binnen als twee foto's met dezelfde klacht: de onderkant is weg. De
#71-ronde van 03-09 had drie onderste vellen gerepareerd, maar allebei deze
schermen zijn een ándere vorm — en dat is de reden dat ze eromheen liepen:

| vorm | wie | waarom hij buiten #71 viel |
|---|---|---|
| `.ai-sheet` zonder voettekst | Rapporten, Bevindingen, PID-recorder | de veilige marge zat in `.ai-sheet-f`, en die drie bouwen alleen een kop en een romp |
| `.rem-card` in `index.html` | Deel mijn data, Expert op afstand | staat in de HTML en droeg dus geen klasse uit de #58-ronde |
| het keuzescherm zelf | de vijf deuren | `#welcomeScreen` heeft sinds 04-08 een eigen regeling — en juist die maakte het gat |

Een bronscan over álle vensters met `position:fixed;inset:0` gaf zes
kandidaten zonder `var(--pl-sab)`. De meting in `bproef-schermranden.js` (met
een navigatiebalk van 48px) wees uit welke daarvan het ook echt waren:

```
PID-recorder            14px  →  62px
Expert op afstand       29px  →  77px
Keuzescherm, laatste kaart   24px  →  72px
```

De vier volschermvensters uit `pidlane-koopcheck.js` en het Run-venster stonden
niet in de bron maar waren tóch ruim (269 tot 541px): ze eindigen met een knop
hoog in een lang paneel. Broncontrole alleen had daar dus vier keer werk
opgeleverd dat niets oplost.

**Waarom het keuzescherm juist door zijn eigen reparatie omviel.**
`#welcomeScreen` loopt met opzet tot ónder de veilige zone door
(`bottom: calc(0px - var(--pl-sab))`) zodat er geen strook overblijft waar de
live view doorheen schemert — dat was de reparatie van 04-08. De
`padding-bottom` daar compenseert precies die overhang, dus de inhoud eindigt op
de onderrand van de layout-viewport, en dát is op Android edge-to-edge exact
waar de drie knoppen liggen. De scrollende inhoud had die marge dus zélf nodig.
Een reparatie die zijn eigen randgeval maakt.

**Twee meetlessen, allebei duur betaald in deze ronde.**

1. **De animatie meet mee.** `.ai-sheet` schuift omhoog (`animation: sheetUp
   .25s`). Meteen na het openen meten gaf voor de PID-recorder "26px ONDER de
   onderrand" — dat was het vel dat nog omhoog moest. De inline gebouwde vellen
   hebben die animatie niet en kwamen er wél goed uit, waardoor het verschil
   juist overtuigend leek. De proef wacht nu 400 ms.
2. **De laagste knop is niet altijd de maat.** Bij #135 stond de laagste knop op
   153px en was er niets aan de hand; het was de laatste KAART die 24px boven de
   rand eindigde. Een scherm vol tekst heeft een inhoudsmaat nodig, een vel met
   een knoppenrij onderin niet. De proef meet nu allebei.

`test-schermranden.js` bewaakt de drie CSS-regels op de toestellen waar geen
Chromium staat; `plmutate.sh` maakt ze rood als iemand ze weghaalt.

### Het logboek had de tijd wél, en pakte de andere helft — 08-09-2026 (#140)

Gemeld op 05-09: "items van 22:00 staan onderaan en nieuwe regels komen na
middernacht daarboven". Dat klopt, en de oorzaak stond in de kop van
`pidlane-logboek.js` zelf opgeschreven:

> Elke bron levert `{t, bron, type, msg}`. `t` is een tijdstring HH:MM:SS zoals
> de bronnen hem zelf maken — **geen enkele bewaart een echte timestamp**, dus
> sorteren gaat op die string.

Die zin was al onwaar toen hij er stond. `log()` in `pidlane-auth.js` en
`btDiag()` in `pidlane-btflow.js` zetten sinds **#75** `t: Date.now()` naast de
kloktijd, met in het commentaar erbij precies de reden: *"`ts` is alleen
HH:MM:SS en dus niet te vergelijken met een starttijd"*. Het logboek las de
verkeerde helft van hetzelfde object. Als string is `"00:15:03"` kleiner dan
`"22:14:07"`, dus alles van na twaalven schoof naar boven.

**Wat dit laat zien is niet de bug maar de vorm.** Een module die een tweede
module leest, herhaalt in zijn eigen kop wat die eerste module doet — en dat is
een kopie die veroudert zonder dat er iets rood wordt. Hier stond de correctie
(#75, augustus) in de bron, en de verouderde samenvatting in de lezer. Dezelfde
vorm als de tabel die §11 op 02-09 de kop kostte, één laag lager.

De regels worden nu op het epoch gesorteerd; de kloktijd blijft wat hij was —
de string voor het scherm, het zoekveld en de export. Twee bronnen hebben geen
epoch (de tekstspiegel is platte tekst, de diagring bewaart alleen een
kloktijd); die krijgen er een afgeleid uit hun eigen volgorde, want beide worden
alleen aangevuld en nooit herschikt. Dat geeft geen exacte datum en pretendeert
dat ook niet — het geeft de juiste volgorde. `test-logboeksort.js` toetst het op
de echte module, met de oude sortering als tegenproef op hetzelfde materiaal.

**Onderweg gevonden, en op 08-09 alsnog gerepareerd.** `_uitDiagRing()` las
`r.ts || r.tijd`, terwijl `_diagRing` zijn kloktijd in `r.t` zet
(`pidlane-diagbundel.js`, rond regel 22). Die twee namen zijn elkaar nooit
tegengekomen, dus élke PID-regel kwam zonder tijd binnen en belandde onderaan
het logboek in plaats van op de tijdlijn — precies de regels waarvoor je dit
scherm opent ("wat gebeurde er rond 14:38:25"). De ring schrijft nu ook een
epoch mee, net als `log()` en `btDiag()` sinds #75; blok 5 van
`test-logboeksort.js` toetst het met de oude veldnaam als tegenproef.

### De extensie was niet de oorzaak — het opslagvenster ís #18 — 08-09-2026 (#132)

Het issue vermoedt de bestandsextensie: het opslagvenster van de Bulk Recorder
zou een dialoog geven waar andere opslaanknoppen rechtstreeks wegschrijven. Bij
het nalopen bleek die aanname niet te houden. **Alle twaalf modules die een
bestand wegschrijven lopen door dezelfde `download()`** in
`pidlane-motortype.js`, en die bouwt zijn Blob altijd als `text/plain` —
de extensie komt er niet in voor. Wat die functie wél doet is eerst
`nativeShareFile()` proberen, en dat opent de Android-deelkaart.

Daarmee is dit hetzelfde mechanisme als #18: een venster dat de WebView naar de
achtergrond duwt, waar Android de JS-timers bevriest en de socket opruimt. Dat
het juist hier opvalt is te verklaren zonder een tweede oorzaak: de
bulk-export is het grootste bestand (NDJSON, lineair groeiend) én de enige
opslagknop die je typisch indrukt terwijl de verbinding nog staat. De andere
exports gebruik je ná een rit, en dan is er geen verbinding meer om te verliezen.

**Nog niet gemeten, en dat is de volgende stap:** doe een andere exportknop
tijdens een lopende BT-sessie. Verbreekt die óók, dan hoort #132 bij #18 en is
een aparte reparatie voor de recorder verspilde moeite.

### Elke scan mislukte, en dat lag niet aan de adressen — 04-09-2026

De jacht op datapunten liep hier al maanden op raden. Blok 9 gokte 256
identifiers in de 11xx-reeks op 7E0 en vond niets; de km-check gokt
Ford-nummers op Mazda-adressen. De conclusie was steeds "verkeerde lijst,
volgende keer een betere lijst". Die conclusie was fout.

**De omgeving liet geen enkele lange scan overleven.** Vier oorzaken, geen
ervan in de scan zelf:

| # | wat | gevolg |
|---|---|---|
| 1 | `ATH0` staat in béide init-reeksen van `pidlane-bt.js` | een antwoord is anoniem — blok 9 kon niet vaststellen wélk stuurapparaat sprak |
| 2 | `PLBus.MAX_HOLD_MS` = 180 s | een scan die langer duurt wordt onteigend, midden in een `ATSH`-reeks |
| 3 | `trackBtQuality()`: 6× leeg = socket dood | een sweep over 256 adressen waarvan 250 niet bestaan verbreekt zijn eigen verbinding |
| 4 | `PLBus.note()` telt NO DATA als fout | `foutPct` → ~100%, `PLBusGate` dicht, waakronde meldt sensoren als uitgevallen |

Oorzaak 1 is de fundamentele: **zonder headers is er geen kaart, alleen een
lijst.** De andere drie zorgden ervoor dat je nooit lang genoeg mocht meten om
dat te merken.

**Wat er is veranderd.** `PLBus.raak()` erbij: een houder die zich blijft
melden hangt per definitie niet, dus de noodrem meet vanaf de laatste melding
in plaats van vanaf de claim — en een houder die stópt met melden valt
onveranderd na drie minuten om (`test-busslot.js` toetst beide helften).
`window._plScanActief` zet oorzaak 3 en 4 uit voor de duur van een scan; in
ruil daarvoor bewaakt `PLKaart` de verbinding zélf met een `ATI`-hartslag en
breekt af als die twee keer stil blijft. Een `write()`-fout (`force`) gaat
onveranderd door de reconnect-guard: dát is wél een kapotte socket.

**Twee bugs die de test bij zijn eerste run vond.**

*Geen ISO-TP-hersamenstelling.* Met de headers UIT plakt de adapter een lang
antwoord zelf aan elkaar en zet er `0:` / `1:` voor. Met de headers AAN doet
hij dat niet: je krijgt losse CAN-frames, elk met hetzelfde id en een eigen
stuurbyte. Een VIN is 20 bytes en past nooit in één frame. De eerste versie
las daar zes bytes van en hield de rest voor twee extra stuurapparaten. Dat is
geen randgeval — `F190` is de identifier waar je mee begint.

*De bitmap telde zichzelf mee.* Het laatste bit van een mode 01-bitmap zegt
"er volgt nog een bitmap"; dat is PID `0x20`, `0x40`, … De eerste versie zette
die als datapunt in de kaart. Een verzonnen datapunt in een module die
verzinsels moet uitbannen.

**Wat de kaart wél en niet zegt.** Hij zegt wat er BESTAAT (het stuurapparaat
declareert het zelf, of antwoordt met `62` in plaats van `7F 22 31`) en wat er
BEWEEGT — een tweede pas leest elke treffer opnieuw en markeert wat veranderde,
wat sensoren van configuratie scheidt zonder één gok. Hij zegt niet wat de
bytes betekenen. Dat is handwerk achteraf, met koelwater en toerental ernaast.

**Wat er niet gerepareerd is.** `_sendBTOnce()` pollt de SPP-socket elke 50 ms
op een prompt. Daarmee ligt de bodem van één commando rond de 60-110 ms, hoe
snel de adapter ook is. Bij 65.536 identifiers is dat uren. Dat is een
verbouwing van de transportlaag en hoort niet in dezelfde commit; de
tijdschatting vóór de scan rekent er voorlopig met 85 ms per commando.

**Gemeten op de CX-5, 04-09-2026 om 11:49 — en hij werkte.** 171 seconden, 1260
commando's, **achttien stuurapparaten**, gevonden door waarneming:

```
706/70E  720/728  726/72E  730/738  731/739  733/73B  734/73C  736/73E
737/73F  756/75E  760/768  784/78C  7B7/7BF  7C1/7C9  7C4/7CC  7C6/7CE
7DF/7E8  7F1/7F9
```

Elk antwoordadres is precies zender+8, dus de conventie klopt op deze auto —
maar dat is nu *gemeten* in plaats van aangenomen, en dat was het hele punt.
Op 70E stond de oogst:

| DID | bytes → tekst | wat het is |
|---|---|---|
| `F190` | `JMZKF6W7600766507` | de VIN, en hij klopt met wat `0902` gaf |
| `F180` | `01` + `B61L-67XK6-B` | Mazda-onderdeelnummer |
| `F188` | `B61L-67XK2-T` | tweede onderdeelnummer |
| `F18C` | `031816401145B1` | serienummer |
| `F191` | `202758AB` | hardwareversie |
| `F40D` | `00` | de OBD-spiegel van PID 0D (snelheid), dus F4xx léé́ft hier |

Op 7E8 kwamen 50 mode 01-PIDs met ruwe bytes, negen mode 06-monitors en vijf
mode 09-items. **`01A6` staat er niet bij** — de generieke odometer bestaat op
deze auto niet, precies zoals bij de km-check voorspeld.

**En de rit legde vijf fouten bloot, waarvan één ernstig.**

*Het verslag loog over zeventien stuurapparaten.* De scan liep per module de
hele trap af: 2944 identifiers op 70E vóórdat 728 aan de beurt kwam. Hij brak
na 171 s af bij **193 van de 2944, op de eerste module**. De andere zeventien
waren nooit aangeraakt — en het verslag zei van elk *"geen enkele identifier
uit de trap bestaat hier"*. Dat is afwezigheid als bewijs, in de module die
daar juist tegen is. Nu is de buitenste lus de TREDE en de binnenste de module
(breedte vóór diepte), en elke module houdt per trede bij of hij `volledig`,
`afgebroken na n van m`, of `niet bereikt` is. Wat er nu sneuvelt bij een
afbreking is de minst waardevolle trede, niet zeventien stuurapparaten.

*Het herstel werd nooit bewezen.* `sendCmd()` **gooit niet** als de ELM-poort
dicht staat na een socketdood — hij geeft een lege string. De `try/catch`
eromheen ving dus niets, en het verslag meldde een geslaagd herstel terwijl
geen van de vijf commando's de adapter had bereikt. Dat de adapter tóch goed
stond, kwam doordat de ELM-herinitialisatie om 11:52:16 toevallig hetzelfde
zet. Geluk, geen ontwerp. Nu wordt elk herstelcommando op zijn bevestiging
gecontroleerd; leeg of `?` telt als mislukt en komt boven in het verslag.

*De tijdschatting was een factor vier mis.* `schatting()` rekent vooraf met
zes modules omdat het aantal dan nog onbekend is. Deze auto heeft er achttien,
en de gemeten snelheid was 136 ms per commando in plaats van de aangenomen 85.
De gebruiker kreeg "27 min" te zien waar de volledige trap er ~120 zou kosten.
De schatting wordt nu **na de ontdekking opnieuw gemaakt**, met het echte
aantal modules en de gemeten snelheid, en gemeld voordat de trap begint.

*NRC 78 werd als weigering gelezen.* Op 73F kwam `7F 19 78` — "antwoord volgt
later", een belofte en geen afwijzing. Nu wordt er één keer opnieuw gelezen.

*De afbreking zelf was correct gedrag.* De app-log toont `📴 De app was 53 s
weg` en `31 s weg` (#18): de WebView werd op de achtergrond bevroren, de
SPP-socket viel om 11:52:01 weg, en de ATI-hartslag brak de scan twee seconden
later af. Dat is precies waarvoor die hartslag bestaat. De oorzaak is #18 en
die is native werk — maar het maakt de breedte-eerst-volgorde des te
belangrijker, want een scan van twee uur op dit toestel gaat het niet halen.

**De tweede rit, 04-09-2026 om 13:43 — en die liep helemaal door.** 969 s,
5378 commando's, 18 stuurapparaten, 114 datapunten, met de hand gestopt en
zónder afbreking of herstelfout. Alle vijf reparaties waren in het log terug te
zien: `gemeten 127 ms per commando … kost nog 1.9 uur`, `NIET BEREIKT` per
trede, en `half: OBD-spiegel (afgebroken na 454 van 768)` op 72E. Achttien
modules met onderdeelnummer:

| adres | onderdeelnummer | waarschijnlijk |
|---|---|---|
| 706/70E | `B61L-67XK2-T` | draagt de VIN én `F40D` |
| 720/728 | `KL2K-554K2-A` | instrumentenpaneel (554 = meter, én het klassieke IPC-adres) |
| 726/72E | `TK52-675X2-C-00` | carrosserie/BCM |
| 730/738 | `KJ01-3210X-G-00` | stuurbekrachtiging |
| 731/739 | `GMB6-675S1-A-07` | carrosserie |
| 733/73B | `K123-61190-0200-Q5690` | klimaat |
| 734/73C | — | antwoordt, geeft geen identificatie |
| 736/73E | `180711-00063` | alleen een serienummer |
| 737/73F | `K123-57KK2-B0` | draagt de VIN |
| 756/75E | `K123-430K2-D` | ABS/DSC |
| 760/768 | `KL2K-437K2-A` | remmen |
| 784/78C | `MAZ_CMU-150_70.00.021` | infotainment (zegt het zelf) |
| 7B7/7BF | `TK52-675Y0-D-00` | carrosserie |
| 7C1/7C9 | `KB9G-67RK2-B` | — |
| 7C4/7CC + 7C6/7CE | `KB8C-67YK2-H` (tweeling) | zelfde nummer, ander serienummer |
| 7DF/7E8 | `PA97-188K2-A` | motor-ECU |
| 7F1/7F9 | — | draagt alleen de VIN |

De duiding komt uit Mazda's nummerschema (de middengroep codeert het systeem)
en is dus aannemelijk, niet bewezen. De nummers zelf zijn gemeten.

**`F4A6` bestaat niet — die draad is dicht.** Het OBD-spiegelblok (F400–F6FF)
is vólledig afgelopen op 70E en op 728, en tot F5C0 op 72E. `F4A6` zit op
positie 167 van 768, dus hij is op alle drie gevraagd en op alle drie
geweigerd. Alleen `F40D` (snelheid, op 70E en 72E) en `F467` (op 72E)
antwoordden. Belangrijkst: het instrumentenpaneel op 728 liep het hele blok af
en levert in de héle identificatie- plus spiegelreeks maar twee identifiers op.
Die teller is dicht. Wat nog openstaat is het OEM-blok `60xx` — het
dashboardblok, op geen enkele module ooit aangeraakt.

### De kaartmaker heropende het derde VIN-pad — 04-09-2026 (opgelost)

Die rit vond vier stuurapparaten die `22F190` beantwoorden (70E, 73F, 7E8, 7F9)
en het verslag drukte de VIN vier keer als **ruwe hex** af. Het testrunlogboek
wordt geplakt en gedeeld; dat is precies het pad dat §11 op 03-09 gesloten had,
door deze module opnieuw geopend.

De reparatie zit niet bij het **tonen** maar bij het **opslaan**: wat de kaart
nooit vasthoudt, kan hij ook niet lekken via een render, een export, een
AI-prompt of een logboek. Elke reeks bytes gaat door `bewaarBytes()`; ziet die
er een geldig voertuignummer in (17 tekens uit de ISO 3779-set — geen I, O of
Q, dus een onderdeelnummer met streepjes valt af), dan bewaart hij de staart
plus het pseudoniem in plaats van de bytes. Mislukt het pseudonimiseren, dan
gaan de bytes er alsnog niet in: minder informatie is de goede kant om op te
falen.

**En dat leverde een controle op die niemand zocht.** Alle vier de VIN's waren
gelijk; 7CC en 7CE dragen er een van louter nullen. Twee *verschillende*
nummers in één auto kan maar op één manier — één stuurapparaat komt ergens
anders vandaan, en bij een teruggezette teller is een vervangen
instrumentenpaneel de gebruikelijke weg. Het oordeel staat in
`PLKm.vinConsistentie()` (de betekenis hoort bij de fraudemodule, niet bij de
scanner) en wordt door zowel PLKm — die `22F190` nu op zijn vijf adressen
vraagt — als PLKaart gebruikt. Een blanco nummer is **LET OP en geen
beschuldiging**: veel modules krijgen er nooit een.

### "Waarvan 0 bewegend" was geen nul maar niets — 04-09-2026 (opgelost)

De tweede pas zit achter `!_stop`. De rit was met de hand gestopt, dus die pas
liep nooit — en tóch meldde elke module *"6 identifiers, waarvan 0 bewegend"*.
Achttien keer een meting die niet gedaan was. Dezelfde fout als *"geen enkele
identifier bestaat hier"* van de rit ervoor, één laag hoger: de eerste ging
over niet-gevraagde identifiers, deze over een niet-gedraaide tweede pas.

Er staat nu `tweede pas niet gedraaid, dus over bewegen valt hier niets te
zeggen`, per datapunt `(niet herlezen)`, en `K.tweedePas` draagt of hij
gedraaid, uitgezet, overgeslagen of halverwege gestopt is. Dat er twee keer
achter elkaar dezelfde soort fout in zat, is de reden dat `plmutate.sh` er nu
mutaties voor draagt in plaats van alleen een regel commentaar.

### Gericht zoeken — 04-09-2026

De volledige trap kost op deze auto 1,9 uur (18 × 2944 identifiers × 127 ms).
De vraag na de tweede rit was veel smaller: de OEM-blokken op *alleen* het
instrumentenpaneel, 1792 identifiers, ruim vier minuten. Daar was geen knop
voor — de kaartmaker deed alle modules of niets.

`PLKaart.scan({modules:['728'], trap:'oem', hergebruikAdressen:true})` doet dat
nu, met de knop **🎯 Gericht** in het testrunpaneel ervoor. De adreskaart wordt
onder het **VIN-pseudoniem** bewaard, niet onder de VIN: een andere auto krijgt
een andere sleutel, en zonder pseudoniem wordt er niets bewaard — liever
opnieuw sweepen dan de adressen van de ene auto op de andere loslaten. Dat
scheelt de 256-adressensweep, 89 van de 171 seconden van de eerste rit.

Modules die buiten de keuze vallen krijgen `niet gevraagd — deze scan was
gericht op …`, en niet de indruk dat er niets te vinden was.

**Wat er nog steeds ongemeten is.** Of `ATCRA` op de niet-7Ex-adressen
werkelijk filtert, is niet apart aangetoond: alle achttien antwoordden op
zender+8, dus een verkeerd filter zou hier hetzelfde beeld geven. En de OEM-
blokken van de trap zijn op géén enkele module afgelopen — de rit stopte in
het identificatieblok.


### De km-stand stond in de app als "niet uitleesbaar" — 04-09-2026 (nieuw, ongemeten)

De koopcheck droeg onder het invoerveld de tekst *"OBD2 geeft de echte
tellerstand niet vrij"*. Dat is de stand van 1996 en al jaren niet meer waar:

| bron | vorm | wat het is |
|---|---|---|
| `01A6` | mode 01, 4 bytes, ÷10 | SAE J1979-2 / WWH-OBD totale afstand, functioneel gevraagd |
| `0131` | mode 01, 2 bytes | afstand sinds het wissen van storingen — géén tellerstand |
| `22 xxxx` | UDS, per CAN-adres | wat één stuurapparaat zelf onthoudt |

`pidlane-kmcheck.js` (`PLKm`) leest die drie en trekt er één oordeel uit. Het
punt is niet de stand maar het **verschil**: terugdraaien gebeurt op het
instrumentenpaneel, en het motorblok en de ABS tellen door.

**Wat er onderweg fout ging, en waarom het hier staat.**

*Onafhankelijkheid zit in het adres, niet in de identifier.* De eerste opzet
groepeerde op modulenaam. Dan bevestigen `220201` en `220200` op 7E0 elkaar —
terwijl dat één doos is die twee keer hetzelfde zegt. De kruisvergelijking
groepeert daarom op CAN-adres. `01A6` gaat functioneel de bus op en wordt in de
praktijk door het motorblok beantwoord; die krijgt de groep `broadcast` mét de
aantekening dat hij dezelfde doos kán zijn als 7E0. Vallen alleen die twee
samen, dan is de uitkomst `onbevestigd` en niet `ok`.

*De ankerregel gooide eerst juist de fraude weg.* Voor een OEM-identifier ligt
de schaal niet vast: dezelfde vier bytes zijn kilometers óf tienden daarvan.
De eerste regel koos de kandidaat die het dichtst bij een anker lag, mits
minstens vier keer dichterbij dan de andere. Die regel werkt precies in het
geval waarin niets aan de hand is, en faalt in het geval waarvoor de module
bestaat: 118.000 naast een anker van 214.000 geeft afstanden 96.000 en
202.200 — ratio 2,1, dus "te dicht bij elkaar", dus geen oordeel. De
teruggedraaide teller viel uit de meting.

Wat een anker wél mag beslissen is de **orde van grootte**: de kandidaten
schelen een factor 10, twee stuurapparaten in dezelfde auto nooit een factor 5.
Precies één kandidaat binnen dat venster → de schaal staat vast, en het
vérschil met het anker blijft daarna gewoon staan om beoordeeld te worden.
Schaalkeuze en oordeel zijn twee stappen, en dat moeten ze blijven.

*Een negatief antwoord draagt de SID van het verzoek.* De weigering is
`7F 22 31`, niet `7F 62 31`. De eerste versie zocht op `'7F' + kop.slice(0,2)`
en vond dus nooit iets: "identifier bestaat niet op dit adres" viel stil in de
bak *geen antwoord*, waarmee het niet meer te onderscheiden was van "dit
stuurapparaat is er niet". `test-kmcheck.js` ving dat bij de eerste run.

**Wat er níét gemeten is, en dus openstaat.**

1. **`ATCRA` is op geen enkele adapter nagemeten.** Een ELM327 zet het
   ontvangstfilter zelf voor 7Ex; voor 720/726/760/7B0 is dat niet
   gegarandeerd, en zonder filter kan het antwoord van een ander stuurapparaat
   ertussen komen. Weigert de adapter het commando (`?`), dan meet de module
   door zónder filter en zet dat in het verslag — nooit stil overslaan. Staat
   er "ATCRA geweigerd" bij een adres, dan is elk antwoord van dat adres
   verdacht.
2. **De identifiers in `BRONNEN` zijn Ford-nummers.** Op de CX-5 is de
   verwachting dat de meeste `7F 22 31` teruggeven. Dat is de meting die de
   tabel moet vullen, geen mislukking — en daarom logt elke bron zijn ruwe
   bytes.
3. **De speling van 1% (minimaal 500 km) is beredeneerd, niet gemeten.** Een
   ABS rekent uit wielomtrek, een motorblok uit snelheid maal tijd. Hoe ver die
   op 200.000 km werkelijk uiteenlopen, weet ik pas na een auto waarvan de
   historie vaststaat.

Waarom dit géén browserproef heeft: `PLKm.oordeel()` is puur en `check()`
praat alleen met `sendCmd`. Dat is node-werk, en `test-kmcheck.js` doet het met
50 toetsen plus zeven mutaties in `plmutate.sh`. Wat node niet kan zien — hangt
de module in de pagina, wijst de knop in de koopcheck ergens op — staat als
proef in blok 5.

### De browserproeven vielen om op hun eigen koude start — 03-09-2026 (opgelost)

`main` stond na de merge van 03-09 rood, en de melding wees de verkeerde kant
op.

**Wat het logboek zei.** `bproef-meetketen.js`, de eerste van de vijf, brak af
met *"Chromium gaf geen debugpoort binnen 30 s"*, met daaronder vier regels
`Failed to connect to the bus: Could not parse server address`. Die dbus-regels
zijn op een headless runner volstrekt normaal en zeggen niets, maar ze stonden
bovenaan de melding — en dat is precies het soort spoor waar je een uur aan
kwijt bent.

**Wat er werkelijk stond, één scherm lager.** De vier proeven ná die eerste
draaiden in dezelfde job, op dezelfde Chromium, en startten elk in ongeveer
**drie seconden**. Het was dus geen kapotte browser, geen ontbrekende poort en
geen ontbrekende bibliotheek. Het was een **koude start**: de eerste launch op
een verse runner betaalt voor het inlezen van het binaire bestand en zijn
bibliotheken en voor het aanmaken van het profiel. Daarna staat dat in de
paginacache van de kernel en is het weg.

**Waarom dit zo lang goed ging.** De grens raakt per definitie alleen de eerste
proef, en of die het haalt hangt af van hoe warm de runner toevallig is. Dat
maakt hem willekeurig rood: de run een half uur eerder (#119) was groen op
dezelfde code. Dat is de vorm waarin een reeks stilletjes waardeloos wordt —
niet doordat hij faalt, maar doordat hij zó vaak zonder oorzaak faalt dat
niemand de melding nog leest. **"Flake" was hier geen oorzaak maar een naam
voor niet gekeken hebben**; het getal stond gewoon in het logboek.

**Wat er is veranderd**, alle drie in `plbrowser.js`:

1. De grens van 30 naar 90 seconden, met de meting erbij in het commentaar.
   Ophogen kost niets als het goed gaat — de lus stopt zodra de ws-regel er is,
   dus een warme start blijft drie seconden. De enige prijs is dat een Chromium
   die écht niet kan starten er langer over doet om dat te zeggen, en dat is de
   goedkopere kant om fout te zitten.
2. De melding zegt nu hoeveel seconden er gewacht is en zet erbij dat de
   dbus-regels normaal zijn en niet de oorzaak.
3. `SIGKILL` als vangnet achter `ch.kill()`. De runner meldde na afloop
   *"Terminate orphan process: chrome"* voor precies deze mislukte start: de
   Chromium die niet opstartte pakte SIGTERM niet op en liep dóór tijdens de
   vier proeven erna, om dezelfde processor vechtend. Een mislukte eerste proef
   maakte de rest van de reeks dus trager — en daarmee zichzelf waarschijnlijker
   de volgende keer.

**De tegenproef.** De fouttak is de code die in een groene run nooit draait, dus
die is apart afgedwongen: met `PL_CHROME=/bin/cat` en de grens tijdelijk op twee
seconden breekt hij af op exact die twee seconden, met de nieuwe melding en de
echte stderr eronder. Twee eerdere pogingen daartoe maten niets — Chromium start
op deze machine binnen een halve seconde, dus een lage grens alléén raakt de tak
niet. Dat is dezelfde les als bij de andere toetsen: een proef die niet
onderscheidt, bewijst niets.

### De build kwam nooit bij de telefoon — 03-09-2026 (opgelost)

De duidelijkste vondst van de dag, en hij verklaart een proef die op niets
leek te slaan.

**Wat er gebeurde.** De vliegtuigmodus-proef uit `CAMPAGNE` (stap A) werd om
18:45 gedaan en toonde de kale WebView-fout, precies wat de nieuwe foutpagina
moest vervangen. De eerste conclusie lag voor de hand: `errorPath` werkt niet.

Dat bleek onjuist, en het uitzoeken loonde. De Android-bron van Capacitor
8.5.0 is opgehaald en nagelezen: `BridgeWebViewClient.onReceivedError()` vuurt
bij elke hoofdframe-fout — `ERR_NAME_NOT_RESOLVED` is er één — en laadt dan
`Bridge.getErrorUrl()`. Die bouwt `scheme://hostname/error.html`, en
`hostname` staat op de standaard `localhost` omdat wij `server.hostname` niet
zetten. De pagina komt dus uit de APK zelf en heeft geen netwerk nodig. De
opzet klopte.

**Waar het wél op stukliep.** `build-apk.yml` zette de APK in de ARTEFACTEN
van de workflow-run. De Worker serveert `/download/pidlane.apk` uit R2
(`apk/pidlane.apk`, zie `handleApkDownload`). Niets verbond die twee. Wie de
app installeerde kreeg dus wat er ooit met de hand in R2 was gezet.

Build #424 draaide om 14:37 volledig door — ondertekend, met de nieuwe
foutpagina erin. Vier uur later stond op het toestel nog de oude schil, en er
was geen weg waarlangs die nieuwe APK daar had kunnen komen.

**Waarom dit zo lang onzichtbaar bleef.** Alles wat je normaal controleert
stond groen: de build slaagde, de handtekening klopte, de artefacten waren
geüpload. Er was geen enkel signaal dat "gebouwd" en "geïnstalleerd" over
verschillende dingen gingen. Dat is dezelfde vorm als de Cloudflare-bot met
zijn "✅ Deployment successful" (#35): een groene melding die een andere vraag
beantwoordt dan de vraag die je stelde.

**Wat er nu staat.** Een publicatiestap die de APK en een `version.json` naar
R2 schrijft — alléén vanaf `main`, want een branch-build als publieke download
zou ongetoetste code tot "de app" maken. Zonder Cloudflare-secret slaat hij
over met een `::warning`, niet stil: doorbouwen mag, zwijgen niet.

De stap **leest het object terug en vergelijkt de checksum**. Dat is geen
overdaad maar dezelfde les als de lege `signingConfig` waarmee Gradle stil
doortekent: een melding van gereedschap is een waarneming, geen bewijs. Landt
er niets of iets anders, dan valt de build om in plaats van de volgende
gebruiker.

`version.json` draagt versionName, versionCode, commit, run-id, bouwtijd,
sha256 en grootte. Dat was precies wat vandaag ontbrak toen de vraag was
*welke* build er op het toestel stond: die vraag was van buitenaf niet te
beantwoorden.

**Bewaakt door `public/test-apkpad.js`**: de sleutel die de build schrijft is
die de Worker leest, de bucket komt uit `wrangler.toml`, de stap is
main-only, hij verifieert zichzelf, en hij slaat zichtbaar over zonder
secret. Drie mutaties in `plmutate.sh`.

**Onbewezen tot de eerste echte run.** Of `wrangler r2 object put` in deze
vorm slaagt, is hier niet te draaien: dat vraagt een bucket en een token. De
terugleescontrole is er juist om dat niet op vertrouwen te laten aankomen —
de eerste build op `main` mét secret zegt het, en anders valt hij om.

### Het icoon startte geen build — 03-09-2026 (opgelost)

Klein, en dezelfde vorm als hierboven: twee lijsten die elkaar niet kenden.

De `paths:`-trigger van `build-apk.yml` noemde `icon-512.png` in de wortel van
de repo; het bestand staat in `public/`. De build vond het logo wel — de
`ls`-zoeklijst in de icoonstap valt terug op `public/` — maar een gewijzigd
icoon startte geen build. Groene historie, draaiende APK, en het logo van
vorige maand er nog in.

`public/test-icoonpad.js` koppelt de twee lijsten nu: elk bestand dat als
icoon gebruikt kán worden, moet ook een build starten. Hij kijkt en passant of
het gekozen icoon bestaat, een echte PNG is, vierkant, en minstens 432px — dat
is de grootste Android-mipmap, daaronder wordt er opgeschaald en dat zie je.

Twee mutaties, want deze koppeling breekt van twee kanten: een pad dat uit de
trigger valt, en een kandidaat die aan de zoeklijst wordt toegevoegd zonder
dat de trigger meegaat.

### Automerge voegde samen in 29 seconden — 03-09-2026 (strategie omgekeerd)

Niet één bevinding maar een meting, en die meting is de reden dat de strategie
om is.

**Wat er gemeten is.** Over 56 samengevoegde PR's was de mediaan van openen
tot samenvoegen **29 seconden**. 43 ervan gingen binnen 40 seconden, de
snelste in 9. Daar bovenop: **14 keer** volgde er binnen twee uur nóg een PR
op dezelfde branch — `rico-test` zes keer, `testrun-log-prep` vier keer, met
gaten van 12 en 17 minuten.

**Waarom die 29 seconden het probleem zijn en niet de prestatie.** Elke merge
op dit project is een deploy naar 100% van het verkeer; er zit geen mens
tussen die merge en de klant. Bij 29 seconden is er dus geen toestand waarin
iets "eraan komt" en je het nog kunt tegenhouden. Je ziet het pas als het live
staat.

De 14 vervolg-PR's zijn deels legitiem nieuw werk op een lange branch. Maar
PR #80 van 01-09 is dezelfde vorm en dat was het niet: geopend om 20:52:56,
gemerged om 20:53:08, op één van de twee commits. De PR zág er compleet uit —
de titel was die van de eerste commit. Testrun 6.0 bleef achter op de branch
terwijl `main` op 5.9 stond, en de deploy die eruit volgde bevatte alleen een
bijgewerkte `PIDLANE.md`.

**Wat er toen gebeurde, en waarom dat niet werkte.** Er kwam een gedragsregel
in `CLAUDE.md`: *"af, groen, gepusht, dán pas de PR."* Die regel is juist. Hij
draait op oplettendheid, en over de dagen erna ging dat te vaak mis — vandaar
het verzoek op 03-09 om het anders te doen. Dat is het patroon dat in deze
repo al drie keer is teruggekomen: **een regel die op oplettendheid draait,
verliest van een mechanisme.** Zie ook `plmutate.sh` (de gate die groen stond
op vier nagebouwde fouten) en `PIDLANE-WERK.md` (de lijst die zichzelf bijhield).

**De omkering.** `handmatig` was de rem op een standaard die "samenvoegen"
was. Nu is de standaard "niets doen" en is `klaar` het gaspedaal. Dat label
betekent precies één ding: dit werk is af en álles staat gepusht. `handmatig`
blijft bestaan als hard veto en wint van `klaar` — dat is een ánder ding dan
"nog niet af", en twee labels die elkaar tegenspreken is geen patstelling: nee
gaat voor ja.

**De prijs, en die is echt.** Een PR zonder label blijft liggen, en dat is
precies de toestand waar automerge op 26-08 voor gebouwd is: vier uur wachten
terwijl de gate na drie minuten groen stond. Daarom meldt de workflow op de PR
zelf waarom er niets gebeurt. Zwijgend laten liggen zou de kwaal erger maken
dan het middel.

**De poort die er nog niet was: een verlopen groene vlag.** Een testrun op een
pull_request toetst je branch samengevoegd met `main` *zoals `main` toen was*.
Landt er daarna iets anders, dan zegt die groene vlag niets meer over de
combinatie die nu zou ontstaan — en op dit project landen PR's kort na elkaar
(#120 en #121 21 minuten, de rico-test-PR's 17). De workflow blokkeert nu op
`behind_by > 0` en vraagt om **Update branch**.

Hij werkt de branch **met opzet niet zelf bij**, en de reden daarvoor is
dezelfde vondst als hieronder: een push met `GITHUB_TOKEN` start geen nieuwe
testrun. Zelf bijwerken zou dus een branch opleveren met een head die nooit
getoetst is — erger dan het probleem.

**Wat er van deze vondst het meest waard is.** Niet de omkering maar dit: de
beslissing stond als inline script in `automerge.yml` en was daarmee **niet te
toetsen**. Je merkt een fout in die logica pas als er iets verkeerds is
samengevoegd, en dat is hier meteen een deploy. Hij staat nu in
`automerge-besluit.js` als gewone functie zonder netwerk;
`public/test-automerge.js` voert hem uit met de gevallen die er echt zijn
geweest (#80 staat er als eigen proef in), en vier mutaties in `plmutate.sh`
bouwen de fouten na. De subtielste van die vier is niet "de poort staat open"
maar **"de poort blijft dicht en zegt het niet meer"** — dan blijft een PR
liggen zoals vóór automerge, en dat is de fout die je maanden niet ziet.

**Eén ding is nog een aanname.** `actions/checkout` zonder `ref` pakt bij een
`workflow_run` de standaardbranch, en dáár hangt een veiligheidseigenschap
aan: zou de PR-head uitgecheckt worden, dan kan een PR zijn eigen mergeregels
meebrengen — `automerge-besluit.js` herschrijven naar "altijd ja" en zichzelf
binnenlaten. Dit is gedocumenteerd gedrag van de action, niet gemeten op deze
repo. Wie hier ooit een `ref:` toevoegt, haalt die eigenschap weg.

### Een automerge laat geen spoor na op `main` — 03-09-2026

Gevonden doordat `main` rood bleef staan op een run die niet meer over de code
ging, en dat is precies de vorm waar §11 al een kopje over heeft.

**Wat er aan de hand is.** GitHub start geen workflows voor pushes die met de
standaard `GITHUB_TOKEN` gedaan zijn — de rem tegen oneindige lussen. De
automerge-workflow gebruikt die token, dus een automerge geeft **geen
Tests-run op `main`**.

Meetbaar naast elkaar op 03-09: PR #120 werd door een mens gemerged en gaf run
173; PR #121 ging via automerge en gaf niets. Cloudflare Workers Builds is een
aparte integratie en deployt in beide gevallen wél.

**Waarom dit geen dekkingsgat is, en waar het wél op knelt.** De PR-run toetst
het samenvoegresultaat, dus de inhoud die op `main` belandt ís getoetst — mits
de basis niet is opgeschoven, en dat is precies waarom de achterstand-poort
hierboven bestaat. Wat er wél knelt is het lezen: **de laatste Tests-run op
`main` gaat niet per se over wat er nu op `main` staat.** Op 03-09 stond daar
een rood kruis van een commit die al twee merges oud was.

Dat is dezelfde fout als de Cloudflare-bot met zijn "✅ Deployment
successful" (§11, #35): een melding is een waarneming, geen conclusie. Toen
kostte het drie PR's aan documentatie die niets verbeterde; nu is het één
regel in `CLAUDE.md` en de wetenschap dat je *Tests* met de hand via
`workflow_dispatch` op `main` kunt starten als je het echt wil zien.

### De schil had geen scherm voor "de app laadt niet" — 03-09-2026 (opgelost)

Gevonden bij de Play Store-ronde, en het is een blinde vlek die er vanaf de
eerste APK in zat.

`capacitor.config.json` zet `server.url` op `https://app.pidlane.nl`. De APK is
dus een schil om een live site: alles wat je ziet komt van die URL. Dat is een
bewuste keuze en hij is goed — een wijziging in de webcode staat meteen op elk
toestel, zonder nieuwe build. Wat er niet bij bedacht was, is wat er gebeurt
als die URL níét komt.

**Dan neemt de Android-WebView het over**, met zijn eigen foutpagina:
`net::ERR_NAME_NOT_RESOLVED` op een wit vlak. Er staat geen naam op, geen
uitleg, geen knop. Wie dat ziet concludeert niet "ik heb geen internet" maar
"deze app is stuk", en er is geen tweede scherm dat hem op andere gedachten
brengt.

De gevallen waarin dit gebeurt zijn niet exotisch: vliegtuigmodus, een
parkeergarage, een gastnetwerk dat eerst om een inlogpagina vraagt, of
Cloudflare die even stil is. Voor een Play-reviewer op een kantoornetwerk is
het laatste geval genoeg om de app als kapot af te schrijven — en dat is een
afwijzing waar weken op gewacht wordt, op een oorzaak die niets met de app te
maken heeft.

**Waarom dit niet eerder opviel.** Elke test die er is draait op een machine
mét netwerk. `plbrowser.sh` start de echte `index.html` in Chromium, en die
laadt van schijf. De browserproeven meten dus de app, nooit de schil eromheen.
Dat is geen gat in de proeven maar in de vraag: er wás geen proef die "en als
er niets komt?" stelde.

**Wat er nu staat.** `server.errorPath` wijst naar `error.html` in de webDir;
Capacitor laadt dat bestand zodra de hoofdpagina niet komt. `build-apk.yml`
schrijft die pagina naast de bestaande stub. Hij noemt `app.pidlane.nl` bij
naam, geeft drie dingen om te proberen, zegt erbij dat de adapter zelf geen
internet nodig heeft — dat is de vraag die een gebruiker hier stelt — en heeft
een knop die herlaadt.

De pagina haalt **niets** van het net. Geen lettertype, geen stylesheet, geen
plaatje. Dat klinkt vanzelfsprekend en is het niet: precies deze fout hield de
browserproef maandenlang tegen, waar één `<link>` naar Google Fonts in de
`<head>` ervoor zorgde dat elk `<script>` op openstaande CSS bleef wachten die
zonder internet nooit kwam. Een foutpagina met een externe verwijzing laadt
niet op het enige moment waarop hij getoond wordt.

**Wat de gate hiervan wél en niet kan zien.** De naam `error.html` staat op
twee plekken — in `capacitor.config.json` en in `build-apk.yml` — en dat is de
vorm waar dit project al drie keer op is stukgelopen. `test-foutpagina.js`
koppelt ze: hij haalt de heredocs uit de workflow, kijkt of het bestand dat
`errorPath` noemt er echt bij zit, en toetst dat de pagina zelfstandig is.
Drie mutaties in `plmutate.sh` houden dat scherp.

Wat hij **niet** kan zien is of Capacitor die pagina ook werkelijk laadt. Dat
is de werking van de schil, niet van deze repo, en het vraagt een APK op een
toestel zonder netwerk. Het stond daarom als stap A in `CAMPAGNE`.

**GEMETEN OP 03-09-2026 OM 20:16 — hij werkt.** Vliegtuigmodus aan, app koud
gestart op de APK van build #424: het eigen scherm verschijnt. Kop "Geen
verbinding", `app.pidlane.nl` bij naam genoemd, de drie dingen om te proberen,
de regel over Bluetooth, en de knop "Opnieuw proberen". Geen wit vlak, geen
`net::ERR_`. De tekst staat bovendien netjes onder de statusbalk, dus de
`viewport-fit`-regel doet ook wat hij moet.

Daarmee is de laatste onbewezen aanname van deze reeks weg. Dat is het
vermelden waard, want de weg ernaartoe was leerzamer dan de uitkomst: de
eerste proef, om 18:45, tóónde de kale WebView-fout. De verleiding was toen om
te concluderen dat `errorPath` niet werkt. Wat er werkelijk aan de hand was,
stond twee lagen dieper — de build kwam nooit bij de telefoon (zie het kopje
hieronder). **Een mislukte proef is een waarneming over de hele keten, niet
over het ding dat je aan het toetsen was.**

### De featureschakelaar dekte één van twee knoppen — 03-09-2026 (opgelost)

`FEATURE_TOGGLES.feat_demo` in `pidlane-fuel.js` noemde één selector:
`[id="btnDemo"]`, de demoknop in het verbindscherm. Op 21-08 kwam er een tweede
demoknop bij, `#btnDemoLogin` op het loginscherm, en wel om een goede reden:
een reviewer zonder account zag daarvoor alleen een loginformulier. Die knop
werd toen niet aan deze lijst toegevoegd.

Het gevolg is de vervelendste soort: niet kapot, maar half. Met `feat_demo` op
`false` in de AppConfig-tabel verbergt `applyFeatureToggles()` de ene knop en
laat de andere staan. Die andere doet dan niets meer dan een toast tonen —
`plDemoZonderLogin()` weigert immers netjes. Een zichtbare knop die niets doet
is voor een reviewer erger dan een knop die er niet is: de reviewnotitie wijst
er letterlijk naar, dus hij zoekt hem, vindt hem, en drukt op iets doods.

**Het patroon erachter is bekend in dit project**: één ding, twee plekken. De
demoknop is één functie met twee ingangen, en er was één plek die dat wist en
één die het niet wist. Aan of uit mag de beheerder bepalen; half niet.

**Twee toetsen, en ze doen expres iets anders.**
`test-demo-toegang.js` leest de lijst en eist dat beide id's erin staan — dat
vangt de fout zoals hij ontstond. De nieuwe proef in blok 5 draait de
schakelaar in de draaiende app werkelijk om en kijkt wat de gegenereerde CSS
raakt. Dat is het geval dat de eerste niet ziet: een selector die netjes in de
lijst staat maar niets treft, doordat een id hernoemd is of een specifiekere
regel hem overstemt.

### De reviewnotitie stond even in twee bestanden — 03-09-2026

Klein, maar het hoort hier omdat het dezelfde fout is als twee eerdere.

Bij het opstellen van `PLAY-INZENDING.md` — het kopieerdocument voor de Play
Console — kwamen de reviewnotitie, de Data safety-tabel en de afvinklijst in
dat nieuwe bestand te staan terwijl ze ook in `ANDROID-PLAYSTORE.md` bleven.
Twee lijsten van hetzelfde, en dat is precies waar `PIDLANE-WERK.md` (27-08) en
§11 zelf (02-09) op zijn stukgelopen.

Bij een reviewnotitie is de schade bovendien uitgesteld en gericht: je merkt
pas dat de twee uit de pas lopen wanneer een reviewer een knop zoekt die sinds
de vorige ronde anders heet. Dan staat er in het ene bestand de oude tekst, in
het andere de nieuwe, en in de Console wat je toevallig het laatst hebt
geplakt.

**Opgelost langs de regel die er al stond.** `PLAY-INZENDING.md` draagt de
tekst, `ANDROID-PLAYSTORE.md` de redenering eromheen — wat er tussen jou en een
goedkeuring staat, waarom een keuze zo gemaakt is, wat er misging. Het tweede
verwijst naar het eerste en herhaalt het niet.

**Wat hier het vermelden waard is: de gate ving het zelf.**
`test-demo-toegang.js` las de belofte "Try demo — no adapter needed" uit
`ANDROID-PLAYSTORE.md` om te toetsen dat de knoptekst in `index.html` er
woordelijk gelijk aan is. Zodra die tekst verhuisde werd die toets rood, met de
naam van de controle erbij. Dat is het verschil tussen een koppeling die
bewaakt wordt en een afspraak die op oplettendheid draait — en het is de reden
dat die toets nu naar het nieuwe bestand wijst in plaats van dat de controle is
weggehaald.

### De buspoort: drie vormen die hetzelfde deden — 03-09-2026 (#115/#116/#117)

Drie issues die uit #15 zijn losgemaakt, en alle drie hetzelfde patroon: niet
twee plekken die hetzelfde moeten *weten*, maar twee vormen die hetzelfde
moeten *doen*. Geen van drieën had een bekende bug onder zich — dat stond ook
zo in de issues. Bij twee van de drie bleek er tóch een te zitten, en bij geen
van beide waar het issue hem zocht. Dat is de reden dat deze drie hier samen
staan en niet als drie losse regels: het is één les.

**#115 — vijf handgeschreven sloten.** De pollus, de monitor, de waakronde, de
uitgebreide probe en een hersteltik in blok 10 claimden `PLBus` zelf, elk met
een eigen `finally`. Wat een handgeschreven `finally` fout kan doen is precies
één ding: hem vergeten. En een houder die nooit vrijgeeft valt buiten élke
noodrem die `PLBus` heeft — `MAX_HOLD_MS` breekt hem pas na drie minuten open,
en `WACHT_MAX_MS` (#98) gaat over wáchters, niet over houders.

`withBusOfNiets()` staat nu naast `withBus()`. Dat is geen tweede vorm maar de
tweede *helft*: de vijf plekken wachtten bewust niet, want het zijn ronde-lussen
die elke tik terugkomen, en wachten zou de bus dichthouden voor werk dat over
100 ms net zo goed kan. De hersteltik in blok 10 wilde juist wél doorgaan op een
bezette bus — die meet hoe snel de bus na een trap herstelt, en een meting náást
een andere lezer is óók een meting — en gebruikt `withBus` met wachttijd 0.
`wait()` heeft daarvoor een afslag gekregen: eenmalig proberen, geen plek in de
wachtrij (wie niet wacht hoort geen voorrang te krijgen), en geen "niet vrij na
0 ms" in het logboek, want er is niet gewacht.

**#116 — de meetlat mat naast.** Acht plekken zochten zelf naar een
41-antwoordkop in plaats van via `splitBatchResponse()`. Dat was de meting van
blok 11, en die klopte niet: hij liep een met de hand bijgehouden lijstje
bestandsnamen af, en `pidlane-testrun.js` en `pidlane-voertuigdata.js` stonden
er niet in. Het waren er elf over zeven modules. De inventarisatie die de maat
moest zijn, was zélf de tweede lijst waar `CLAUDE.md` voor waarschuwt — nu leest
blok 11 de `<script>`-regels van `index.html`, en dat is de enige lijst die niet
kan verouderen: staat een module er niet in, dan draait hij ook niet.

En er zat één echte fout onder. **PID `A6` (odometer) ontbrak in
`PID_BYTE_LEN`**, dus `pidByteLen('A6')` viel terug op de bodem van één byte.
Zolang `pidlane-veldlab.js` dat PID met de hand uitpakte viel dat niet op — die
las de vier bytes zelf met `slice(i+4, i+12)`. Door de helper is die ene
ontbrekende tabelregel het verschil tussen 248.000 km en 24 km. Dít is wat het
issue bedoelde met "een vorm die er een kan verbergen", en het is leerzaam dat
het omgekeerd uitpakte van wat je verwacht: het uitpakwerk zelf was niet fout,
de tabel eronder was leeg, en de eigen kopie dekte dat toe.

**#117 — vier beslissingen, zesentwintig keer genomen.** De basis-URL, de kop
`X-App-Token`, wat er bij een 401 gebeurt, en of er iets gelogd wordt. Ook hier
telde blok 11 te laag (achttien over zeven; `bt`, `recall`, `uihelpers` en
`testrun` ontbraken in het lijstje). `plFetch()` in `pidlane-plfetch.js` neemt
die vier en géén vijfde: hij geeft de gewone `Response` terug, want 410 betekent
"code verlopen" bij remote, 402 "onvoldoende tegoed" bij de AI-haak en 429 "te
veel pogingen" bij het inloggen. Die betekenis hoort bij de aanroeper. De winst
waar het issue om vroeg is meteen zichtbaar: `X-PidLane-Saldo` komt op élk
antwoord van de Worker mee en werd op één plek uitgelezen — nu gaat elk antwoord
langs `PLCredits.volgServer()`.

**Wat er bewust NIET gerepareerd is, met de reden.**

- **Drie DTC-decoders.** `realScanDTC()` in `pidlane-graph.js`, `_parseDTC()` in
  `pidlane-monitor.js` en `_svDtc()` in `pidlane-veldlab.js` ontleden alle drie
  een mode-03-antwoord, elk op hun eigen manier. Dat is #116 één mode verderop.
  `splitBatchResponse()` kan het niet overnemen: zijn sleutels zijn `'01'+suffix`
  en zijn lengtetabel is `PID_BYTE_LEN` — hij spreekt alleen mode 01. Een eigen
  helper ernaast is een sessie op zich, en één onderwerp per PR.
- **De freeze frame van de monitor** (`indexOf('42'+pid)`) om dezelfde reden:
  mode 02. Blok 11 telt die twee sinds deze ronde apart, als stand en niet als
  bevinding, zodat het zichtbaar blijft zonder elke rit als LET OP te melden.
- **`_bitAan()` in `pidlane-testrun.js`** zoekt wél naar een 41-kop, maar naar
  een *samengestelde* (`'41'` plus het bitmapnummer) in een antwoord dat
  meerdere bitmapblokken kan dragen. `splitBatchResponse()` parseert sequentieel
  en stopt bij het eerste blok dat niet in de verwachtingslijst staat — hij zou
  dat tweede blok dus niet vinden. Daar zou de reparatie een regressie zijn.
- **Het inlezen van eigen bronbestanden** door blok 11 (`_bron()`) blijft een
  kale `fetch()`: geen server, geen token, geen basis-URL. Zou dat door
  `plFetch()` lopen, dan kreeg elke bestandsnaam er `PROXY_URL` voor geplakt.

**De les die overblijft** is niet "trek dubbele code samen". Dat wisten we. Het
is dat een *inventarisatie van dubbele code zelf ook dubbele code is*: blok 11
hield twee lijstjes bij van bestanden die het moest bekijken, en allebei liepen
ze achter. Een telling die naast meet is erger dan geen telling, want hij ziet
er groen uit. Beide lijstjes komen nu uit de app zelf.

### De verwijderroute stond in de tekst maar niet in het menu — 03-09-2026 (#69)

**Waar het over ging.** #69 meldde dat "👤 Mijn account" ontbreekt in het
kebabmenu bij rol `user`. Nagemeten in de draaiende app, alle vier de rollen
door `pasMenuAan()`: bij `klant` staat het item er, bij `admin`, `user` en
`demo` niet. Dat is geen defect maar de reparatie van 29-08 bij #49 — een
beheeraccount heeft geen record in `Klanten` en geen tegoed, dus het item
opende een scherm dat alleen kon uitleggen dat er niets te zien was. Met #49
op 03-09 vastgelegd is dit het bedoelde gedrag, en #69 is op die grond
gesloten.

**Wat er wél stuk was, en niet in het issue stond.** De privacytekst zei tegen
íédereen: *"Je account verwijder je onder Mijn account met de knop Account
verwijderen."* Die knop staat in `openMijnTokens()` achter dezelfde
`isKlant()`-poort. Personeel las dus een route die voor hem niet bestaat.

Dat is exact de fout van #41 — toen beloofde `privacy.html` "verwijder je via
Mijn account" terwijl die knop nergens bestond — alleen nu voor één groep in
plaats van voor iedereen. En het is een fout die pas ontstond doordat het menu
per rol ging verschillen: de tekst is niet meeverhuisd met de poort die eronder
kwam. **Een tekst die naar een knop wijst, hoort dezelfde voorwaarde te dragen
als die knop.**

`_verwijderTekst()` in `pidlane-privacy.js` splitst nu op `isKlant()`: een
klant krijgt de knop en de bewaartermijn, personeel krijgt de publieke pagina
`app.pidlane.nl/verwijderen` — die bestaat al en legt uit hoe het zonder de app
gaat. Bewust een functie en geen tweede vaste tekst: twee zinnen die allebei
"de verwijderroute" heten is dezelfde valkuil een trede lager.

Blok 8 van `test-account-verwijderen.js` laadt die functie en toetst beide
takken, met de tegenproef erbij (verschillen ze werkelijk?) en met wat voor
állebei moet gelden: het wissen op het toestel mag bij het splitsen niet uit
één van de twee vallen. `plmutate.sh` zet de rolsplitsing uit en de test wordt
dan rood.

### Recorder en logboek liepen op twee klokken — 03-09-2026 (#17)

**Wat er gebeurde.** De bulk-recorder bouwde zijn sessie-id met
`toISOString()`, dus in UTC, terwijl `log()` ernaast lokale tijd schrijft. Uit
de rit van 02-09, twee regels over hetzelfde moment:

```
{"ts":"23:16:03", ... "msg":"📼 bulk-recorder gestart (blk-2026-09-02T21-16-03-568Z)"}
```

Zelfde seconde, twee uur verschil. Wie die twee bestanden naast elkaar legt
concludeert eerst dat ze niet bij elkaar horen — en dat is precies wat er twee
keer gebeurde.

**De fout zat niet in de opslag maar in het etiket.** De blokken van de
recorder dragen `van`/`tot` als epoch-milliseconden, en het app-log draagt
`t: Date.now()` naast zijn `ts`. Allebei volgen ze
`PIDLANE-CONTRACT.md` §6 gewoon. Wat scheefliep was de omrekening naar een
kloktijd die de gebruiker leest: die gebeurde één keer in UTC en één keer
lokaal.

Er is nu één plek waar epoch naar kloktijd gaat: `plStempelLokaal()` en
`plDatumLokaal()` in `pidlane-uihelpers.js`. De `Z` is eraf — die letter
betekent UTC, en dat was de leugen in de oude naam.

**Wat er nog niet mee opgelost is.** Vijftien andere plekken bouwen een
exportbestandsnaam met `toISOString().slice(0,10)`, en die geven om half één
's nachts de datum van gisteren mee — `pidlane-fuel.js`, `pidlane-rit.js`,
`pidlane-koopcheck.js`, `pidlane-caravan.js`, `pidlane-dossier.js` en
`pidlane-rijsituatie.js` onder meer. Dat is dezelfde fout, maar het overzetten
is mechanisch werk over zes bestanden, en dat hoort niet in dezelfde commit als
een gedragswijziging. Het `export`-veld ín het bulkbestand blijft bewust
`toISOString()`: dat is machinegegeven met een `Z` erachter en dus ondubbelzinnig.

**Waarom een browserproef en niet alleen een node-test.** Een CI-runner staat
op UTC, en dáár geeft `toISOString()` precies dezelfde tijd als de lokale klok:
de fout is er onzichtbaar. `test-tijdklok.js` zet daarom `process.env.TZ` vóór
de eerste `Date` en toetst de helpers op vaste momenten, met de oude vorm
ernaast als tegenproef. `bproef-tijdklok.js` doet hetzelfde een laag hoger: hij
zet `TZ` vóórdat Chromium start — die variabele erft de browser mee — start de
echte recorder met een echte IndexedDB eronder, en legt het sessie-id naast de
regel die `log()` op datzelfde moment schreef. Zonder die tijdzone meet geen
van beide iets.

**En blok 5 is van melder naar toets geworden.** De proef meldde tot nu toe
alleen dát er verschil was. Hij vergelijkt nu het sessie-id met
`plStempelLokaal(st.gestart)` — het epoch-moment waarop de recorder begon, dat
`PLBulk.status()` daarvoor is gaan meegeven. Niet met de klok van dít moment:
de recorder kan uren eerder begonnen zijn, en dan zou elke proef falen om de
verkeerde reden.

### "ABS. MOTO" is geen naam — de afkorter kapte het verkeerde weg — 03-09-2026 (#95)

**Wat er gebeurde.** `hudShortLabel('Abs. motorbelasting')` gaf `ABS. MOTO`.
Stap 3 van die functie zette het eerste woord op zes tekens en het tweede op
vier; van `["ABS.", "MOTORBELAST"]` bleef daardoor de bepaling heel en werd de
grootheid afgekapt — precies andersom dan je wilt. Op de tellerplaat stond dat
fragment naast `MOTORBELAST` van 0104: twee meters die hetzelfde meten, waarvan
er één een naam had.

**Hoe groot het was.** Niet één naam. Alle 146 PID-namen zijn in de draaiende
app door de functie gehaald: **45 daarvan eindigden midden in een woord**
(`TURBOD (RAU`, `WARMLO SIND`, `RAILDR (REL`, `O2-SEN AANW`, …). Na de
reparatie is dat er **één**: `Referentiekoppel` → `REFERENTIEKOP`. Dat is één
samengesteld woord zonder woordenboektreffer, en daar valt niets weg te laten —
afkappen is dan het enige wat rest.

**Twee ingrepen, allebei klein.**

1. *De grens is een parameter geworden.* Elf tekens is de maat van de
   HUD-hoekmeter: één regel, smal. De tellerplaat heeft er twee
   (`-webkit-line-clamp:2`) en gaf met diezelfde elf de helft van zijn ruimte
   weg. `hudShortLabel(name, max)` gebruikt elf als je niets meegeeft, dus de
   HUD verandert niet.
2. *Stap 3 verdeelt de ruimte anders.* Het laatste woord noemt de grootheid en
   krijgt de ruimte eerst; wat overblijft is voor de woorden ervoor, en onder de
   drie tekens korten we niet in. Reikt de opsomming in stap 4 niet tot dat
   laatste woord, dan is dat woord alleen het antwoord — `MOTORBELAST` is een
   naam, `ABS.` niet.

**De grens van de plaat is gemeten, niet gekozen.** Bij zeven meters is een
kolom 54px breed en staat de naam op 8,5px. Elke uitkomst is in het echte
element opgemeten:

| grens | namen die niet in twee regels passen |
|---|---|
| 11 t/m 13 | 0 |
| 14 | 3 (`LAM DOELWAARDE`, `ETH PERCENTAGE`, `NOX DOSEERPOMP`) |
| 16 | 13 |
| 20 | 50 |

Dertien is dus de ruimste grens die de plaat draagt, en dat is `SLIM_METER_MAX`
in `pidlane-pids.js`. `bproef-plaatnamen.js` bewaakt hem met de tegenproef
erbij: bij één teken meer moet er wél iets uitvallen. Wordt de grens ooit te
laag gezet, dan zegt die proef dat met de gemeten waarde erbij in plaats van
groen te blijven.

**Wat er niet mee opgelost is.** Bij 0104 en 0143 komen beide korte namen op
`MOTORBELAST` uit, en dan valt `slimMeterLabels()` met opzet terug op de
volledige naam — "leesbaar verkeerd is erger dan lang". Die volledige naam
(`Abs. motorbelasting`) loopt over drie regels en wordt na twee afgekapt, met
een beletselteken. Dat is beter dan wat er stond — `ABS. MOTO` zag er compleet
uit en was het niet — maar het is geen volledige oplossing: op 54px past die
naam gewoon niet. De proef in blok 5 telt dat geval apart en meldt het als
waarneming, niet als fout, zodat het zichtbaar blijft zonder de proef
permanent rood te zetten.

**Waarom er zowel een browserproef als een blok 5-proef is.**
`bproef-plaatnamen.js` meet alle 146 namen, maar op de standaardtekstgrootte,
in één vensterbreedte, met een demo-auto. De proef in blok 5 meet de plaat
zoals hij op dat moment is: de sensoren die déze auto levert, de tekstgrootte
die de gebruiker koos (S/M/L schaalt de hele app) en het lettertype van dat
toestel. Dat is een andere vraag, en alleen daar te stellen.

**Terzijde, gemeten en niet gebruikt.** Het label van de HUD-hoekmeter is op
een 412px-scherm 107px breed bij 7,4px lettergrootte; daar past vijftien tekens
op één regel. De elf van de HUD is dus zelf ook aan de krappe kant. Niet
aangeraakt: `.hudMini` is 26% van de HUD-breedte en de lettergrootte is een
`clamp()`, dus op een smaller toestel valt die ruimte weg. Wie dat wil
verruimen, meet het eerst op het smalste toestel dat telt.

### Onderste vellen vielen achter de Android-knoppen — 03-09-2026 (#71)

**Wat er gebeurde.** De demo-autokiezer liet zijn kentekenveld en Start-knop
half achter de drie Android-navigatieknoppen vallen. `openDemoCarChooser()`
bouwt `#demoCarModal` met een eigen `style.cssText`, los van de
`.modal`-klasse, en droeg nergens `--pl-sab`. De #58-ronde van 01-09 gaf
veilige marge aan `.app`, `body`, `#fabLane`, `.ov`, `.modal` en de
bottom-sheets — dit vel zat daar niet bij, omdat het met inline styles is
gebouwd en geen klasse draagt.

**Wat de conclusie in het issue miste: het waren er drie.** Het issue vroeg na
te kijken of `openDemoCarChooser()` de enige met dit patroon is. Dat is niet
met `grep` beantwoord maar gemeten, in `plbrowser.js` met de insets aan zoals
Capacitor ze op Android zet (`--safe-area-inset-bottom: 48px`), door elk vel te
openen, helemaal naar beneden te scrollen en de laagste knop op te meten:

| vel | ruimte onder de laagste knop | nodig |
|---|---|---|
| `openDemoCarChooser` (#demoCarModal) | 14px | 48px |
| `openSituatie` (#situatieSheet) | 12px | 48px |
| `openVehicleOverview` (#vehOverview) | 12px | 48px |

Alle drie dus, en alle drie om dezelfde reden: `align-items:flex-end` met een
vaste `padding` onderin. De reparatie is per vel één waarde —
`calc(14px + var(--pl-sab))` op de scrollende `div` bij de demo-kiezer, en
`calc(12px + var(--pl-sab))` op de voetbalk bij de andere twee. Nagemeten:
62px, 60px en 60px.

**En een conclusie die fout bleek.** `test-schermranden.js` sloot de
onderaan-uitschuivende vellen bewust uit, met deze reden:

> Gecentreerde dialogen en onderaan-uitschuivende vellen staan er BEWUST niet
> in: daarboven of -onder blijft alleen de halfdoorzichtige achtergrond staan,
> en die mag prima onder de statusbalk doorlopen.

Voor een gecentreerde dialoog klopt dat. Voor een onderste vel niet: dat staat
op `flex-end`, ligt dus zélf tegen de onderrand, en er blijft daaronder geen
achtergrond over. Die regel is herzien in de kop van `test-schermranden.js`,
niet weggehaald.

**Waarom dit een gedragsproef werd en geen broncontrole.**
`test-schermranden.js` leest de bron en vraagt of `var(--pl-sab)` in de buurt
van een declaratie staat. Dat zegt niets over de vraag die telt — is de
onderste knop te raken? — en in een gewone browser is `--pl-sab` 0px, dus
zonder insets ziet elk vel er goed uit. `bproef-schermranden.js` meet het in de
draaiende app, met een eigen tegenproef: hij zet de marge bij één vel terug op
een vast getal en toetst dat de meting dan rood wordt.

### Verbergen is geen uitzetten — 02-09-2026

**Wat er gevraagd werd:** scheiding tussen de PID-keuze en de live view. "Nu is
PID-keuze altijd ook een weergave in live view."

**Wat eronder zat.** Een dubbeltik op een tegel riep `pidDeselect()` aan, en
die deed twee dingen tegelijk: de PID uit `activePIDs` halen én de tegel van
het scherm halen. Het eerste is duur en onzichtbaar — de pollus vraagt de PID
niet meer, `pidHist` loopt leeg, de rit-opname en de analyse missen hem — en
het tweede is wat de gebruiker bedoelde. Je klikte een tegel weg omdat hij in
de weg stond, en je verloor er stilletjes een meting mee. De toast zei "uit —
aanzetten via sensorkeuze", en dat is waar, maar het leest als een
schermhandeling.

Nu zijn het twee dingen, met één regel voor de gebruiker: **dubbeltik wisselt
de zichtbaarheid, waar je hem ook doet.** Op een tegel verbergt hij, op een
naam in de strook onderaan haalt hij hem terug. Uitzetten is een aparte,
benoemde handeling geworden: het kruisje in die strook, of het keuzescherm.

| | raakt `activePIDs` | er wordt gemeten | tegel in beeld |
|---|---|---|---|
| verbergen (dubbeltik) | nee | ja | nee |
| uitzetten (✕ of keuzescherm) | ja | nee | nee |

**De strook moest er zijn, niet alleen de scheiding.** Verbergen zonder
zichtbare weg terug is een put: je klikt iets weg en het bestaat niet meer.
Daarom de opsomming onderaan, met korte namen (`hudShortLabel()`, dezelfde als
de tellerplaat gebruikt) en een "Alles tonen" ernaast — met tien verborgen
tegels is tien keer dubbeltikken geen weg terug.

**De kop van die strook zegt "wordt nog gemeten", en dat is geen versiering.**
Zonder die zin is "verborgen" niet van "uit" te onderscheiden, en dan is er
niets opgelost maar alleen verplaatst: iemand verwacht een snellere pollus, of
schrikt van een analyse die een sensor noemt die hij dacht te hebben
uitgezet. Dezelfde zin staat in de toast. `test-verbergen.js` toetst dat hij
er staat — een melding die de helft van de waarheid vertelt is hier al eerder
een bug geweest.

**Waar dit stil fout had kunnen gaan.** Een PID die je verbergt en daarna via
het keuzescherm uitzet, laat een verborgen-stand achter. Vink je hem later
opnieuw aan, dan verschijnt er geen tegel en zegt niets waarom. Dat wordt
opgeruimd in `renderGauges()` en niet in `togglePID()` c.s.: er zijn vier
paden die de selectie wijzigen (keuzescherm, standaardset, categorie, preset)
en dit is de plek waar ze alle vier langskomen.

Tweede plek: klik je *alles* weg, dan stond er "Geen sensoren geselecteerd".
Dat noemt de verkeerde oorzaak — ze zijn wél geselecteerd en ze worden gemeten
— en het stuurt je naar het verkeerde scherm om het op te lossen.

**En één die de test bijna niet had gezien.** De DOM-nabootsing in
`test-verbergen.js` onthield elk element dat ooit was aangemaakt, en
`getElementById()` gaf dat ook terug nadat het rooster opnieuw was opgebouwd.
`slimHerweeg()` hing zo'n weggegooide tegel netjes terug in een vak, en de
toets "de tegel is weg" stond groen op een tegel die in de browser niet meer
bestaat. `innerHTML=''` koppelt de kinderen nu ook echt los en
`getElementById()` geeft alleen terug wat nog aan het document hangt. Dat is
dezelfde soort fout als de `appendChild` van gisteren: **een nabootsing die
soepeler is dan de browser bewijst niets.**

**Alleen voor deze sessie.** `hiddenPIDs` staat in het geheugen en wordt niet
bewaard. Bewaren per auto is #94, met de vragen die daarbij horen: waar hoort
een verborgen PID als je een andere auto aansluit, en wat gebeurt er bij een
gewiste opslag. Een herstart geeft dus alle tegels terug, en dat is hier de
veilige kant — een tegel die je een maand geleden hebt weggeklikt en niet meer
kent, is erger dan een tegel te veel.

**Wat het níét sneller maakt.** Verbergen scheelt niets in de pollus: de PID
wordt gewoon gevraagd. Wil je de ronde korter, dan is dat de sensorkeuze. Dat
is precies waarom die twee nu uit elkaar staan.

### Fase 2 van de slimme weergave komt er niet — besluit 03-09-2026 (#94)

**Wat er gevraagd was.** Tegels met de hand groot/klein/verbergen kunnen zetten,
bewaard per auto. De tweede helft van de fijnafstemming van 02-09; fase 1
(`slimMaat()`, het vak "Rustig", korte namen op de tellerplaat) staat er wél.

**Het besluit is: niet bouwen.** De automatische indeling voldoet. Dat scheelt
blijvende staat per voertuig — en daarmee de vraag wat er gebeurt bij een andere
auto, een gewiste opslag of een nieuwe versie, het patroon dat bij #86 een vals
alarm opleverde. Het scheelt ook een vijfde modus op een scherm dat er al vier
draagt plus de waakronde.

**Wat hier bewaard moet blijven is niet de wens maar de grenzen.** Dit is het
deel dat over een half jaar opnieuw ter tafel komt, en dan hoort de redenering
er nog te staan:

- **Geen schakelaar auto/handmatig.** Twee standen maken twee bronnen voor één
  scherm, en dan is onbeantwoordbaar waar een sensor hoort die vanavond nieuw
  ontdekt wordt: in de handlijst staat hij niet, dus hij valt nergens. Wie dit
  ooit bouwt, doet het als *uitzonderingen bovenop de automaat* — automatisch
  rekent altijd, alleen de afwijkingen worden bewaard.
- **Geen min/max met de hand.** Het puntje op een tegel is een
  veiligheidsoordeel uit `dH`, `wH` en `PID_HARD_LIMITS`. Een handmatige grens
  die een tegel groen kleurt is het gevaarlijkste knopje dat deze app zou
  kunnen krijgen. Wat er onder die wens zit is #66 (de grove schaal), en het
  betere antwoord daarop is het *waargenomen* bereik per auto leren.
- **Geen keuze tussen trend liggend of staand.** Liggend betekent "marge tot de
  grens", staand "stand binnen het bereik". Dat verschil draagt betekenis; een
  gebruiker die het omzet breekt het stilletjes.
- **Geen actief/niet-actief in een bewerkscherm.** Dat is de PID-keuze, en een
  dubbeltik op een tegel doet het al (zie "Verbergen is geen uitzetten"
  hieronder). Een derde deur naar dezelfde kamer.

**Wat er wél openstaat en er los van is.** Bij een naambotsing valt
`slimMeterLabels()` terug op de volledige naam, en die loopt op een kolom van
54px over drie regels en wordt na twee afgekapt. Gemeten bij #95, en dat is een
vraag over die terugval — niet over of tegels met de hand verzet moeten kunnen
worden.

### De maat van een tegel volgt zijn gedrag — 02-09-2026 (#61, #68)

**Wat er gevraagd werd:** fijnafstemming van de slimme weergave. Concreet:
"brandstofpeil is zeer statisch, die hoeft niet zo groot in beeld", en de vraag
of het scherm zichzelf moet indelen of dat er een bewerkknop moet komen.

**Wat eronder zat.** `slimGroep()` deelde in op wat voor SOORT signaal iets is,
en die soort bepaalde meteen de maat: `dash` betekende 30 px. Een brandstofpeil
dat een uur lang 68 % aanwijst kreeg daardoor het grootste cijfer van het
scherm, terwijl een MAF die op 2,00 g/s vastligt er even opgewekt bij stond als
een koelwater dat klimt. De indeling was niet fout — hij beantwoordde alleen
één vraag (*wat voor signaal is dit?*) en niet de tweede (*hoeveel zegt het
nú?*). De vorm hoort bij de soort, de maat bij het gedrag; dat waren twee
vragen die aan één antwoord vastzaten.

`slimMaat()` beantwoordt de tweede. Drie uitkomsten, en **de volgorde van de
regels is de hele beslissing:**

| volgorde | regel | waarom |
|---|---|---|
| 1 | oordeel op `warn`/`danger` → **groot** | een waarde die vastligt maar op oranje staat is het gevaarlijkste geval dat er is |
| 2 | minder dan 24 metingen → **normaal** | "ligt hij stil?" is een uitspraak over wat er níét gebeurde, en die is pas iets waard na lang genoeg kijken |
| 3 | beweegt niet → **regel** | één regel in het nieuwe vak "Rustig" |

Zou regel 1 ná regel 3 komen, dan zakt een brandstoftrim die op +25 % blijft
plakken naar één regeltje omdát hij niet beweegt. Dat is geen randgeval maar
precies het beeld van een storing: een regelkring die vastloopt beweegt niet
meer. `plmutate.sh` draait die volgorde om en `test-slimmeweergave.js` wordt
daar rood van.

**SLIM_MAAT_MIN is bewust 24 en niet 4.** `SLIM_BEWEEG_MIN` (4) hoort bij een
andere vraag. "Beweegt hij?" is met vier metingen te beantwoorden — je ziet
beweging of niet. "Ligt hij stil?" niet: dat is een bewering over afwezigheid,
en vier metingen die toevallig gelijk zijn bewijzen niets. Tot dat aantal
gehaald is, is de maat `normaal` — de veilige kant, net als bij de allowlists
van `slimGroep()`.

**Omhoog mag altijd, omlaag alleen bij de herweging.** Dit is de regel die het
scherm leesbaar houdt, en hij is asymmetrisch met opzet. Er is één herweging
per opbouw (30 s na het tekenen); daarna staat de indeling stil. Uitzondering:
een tegel die uit "Rustig" omhoog moet, gaat meteen. De aanleiding is concreet
— zet je de app aan terwijl de auto stilstaat, dan is de snelheid 0 en ligt hij
stil, en zonder deze uitzondering zou de snelheid de hele rit een regeltje
blijven. Andersom is er geen haast: dat iets stil is komen te liggen is opmaak,
en een tegel die tijdens het rijden van vak wisselt is onleesbaarder dan een
tegel met het verkeerde formaat. Zonder de asymmetrie zou een signaal dat op de
grens van "beweegt" balanceert heen en weer springen tussen twee vakken.

**Waarom verplaatsen en niet opnieuw tekenen.** `slimPlaats()` verhuist het
bestaande element met `appendChild`. Een `renderGauges()` zou alle tegels
weggooien en terugbouwen, en dan is elke sparkline, elke balkstand en elke
tooltip opnieuw gezet voor één tegel die van vak wisselt. Het DOM-model in
`test-slimmeweergave.js` bootste dat aanvankelijk verkeerd na: het duwde het
element in de nieuwe ouder zonder het bij de oude weg te halen, zodat een tegel
in twee vakken tegelijk had kunnen staan zonder dat de test dat merkte. Dat is
nu gerepareerd én het is een eigen toets — een groene test die iets bewijst wat
de browser nooit doet, is erger dan geen test.

**De tellerplaat: korte namen, en nooit twee keer dezelfde (#68).** Vijf
gaspad-signalen pasten niet naast elkaar; de vijfde viel op een tweede rij en
de namen werden afgekapt tot `MOTORTOE…`, `GASKLEP P…` en `ABS. MOTO…`. Een
plaat waarop je niet ziet wélke meter je leest doet precies niet wat #68 vroeg.
Afkorten doet `hudShortLabel()` al voor de HUD — op betekenis en niet op
tekenaantal — dus dat is hergebruik en geen tweede lijst.

Wat er wél bij moest is een garantie die de HUD niet nodig heeft: **op één
plaat mogen twee meters nooit dezelfde naam dragen.** "Gaspedaal positie D" en
"... E" korten allebei af tot `GASPED POS`. Bij een botsing valt de hele groep
terug op de volledige naam — de hele groep, niet alleen de tweede, want één
afgekorte naast één volledige leest als twee verschillende soorten. Dat de
namen op de plaat twee regels mogen gebruiken hoort daarbij: een ellipsis knipt
juist het onderscheidende deel weg.

**Wat hiervan niet is opgelost.** `Abs. motorbelasting` kort nog steeds af tot
`ABS. MOTO`. Dat komt uit stap 3 van `hudShortLabel()` (eerste zes tekens van
het eerste woord, eerste vier van het tweede), en die functie is van de HUD:
hem verbouwen verandert ook de hoekmeters daar, en dat is een eigen onderwerp.
De botsingscontrole vangt het niet, want het botst met niets — het is alleen
geen naam. Vastgelegd als #95.

**De handmatige kant is bewust niet gebouwd.** De vraag was ook: auto of een
bewerkknop? Het antwoord is *allebei, maar niet als twee standen*. Een
schakelaar auto/handmatig maakt twee bronnen voor één scherm, en dan is
onbeantwoordbaar waar een sensor hoort die vanavond nieuw ontdekt wordt: in de
handlijst staat hij niet, dus hij valt nergens. Automatisch rekent altijd; met
de hand komen er hooguit *uitzonderingen* overheen (groot/klein/verbergen als
diff per auto, met dezelfde sleutel als `PLPidLen`: VIN, anders merk|model|jaar).
Dat is fase 2, en het staat als #94 open — het voegt blijvende staat per
voertuig toe, een extra modus aan een scherm dat er al vier draagt, en het raakt
de sensorkeuze die met #90 nog niet op orde is.

Twee onderdelen van dat voorstel zijn **afgewezen** en dat is het bewaren
waard. *Actief/niet-actief in het bewerkscherm* niet: dat is de PID-keuze, en
een dubbeltik op een tegel doet het al — een derde deur naar dezelfde kamer is
hier al drie keer een bug geweest. *Min/max met de hand* niet: het puntje op
een tegel is een veiligheidsoordeel uit `dH`, `wH` en `PID_HARD_LIMITS`, en een
handmatige grens die een tegel groen kleurt is het gevaarlijkste knopje dat
deze app zou kunnen krijgen. Wat er onder die wens zit is #66 (de grove
schaal), en het betere antwoord daarop is het *waargenomen* bereik per auto
leren — niet een getal dat iemand intypt.

**Wat een rit moet uitwijzen.** Of het vak "Rustig" op een echte auto bevat wat
je verwacht, en of er niet iets in belandt dat je juist groot wilde zien. Blok 5
van de testrun schrijft per vak de aantallen op plus de namen van wat er stil
lag, en meldt FOUT als een tegel in twee vakken hangt of als twee meters op de
plaat dezelfde naam dragen — dat laatste hangt aan de combinatie van PIDs die
déze auto levert, en die is in node verzonnen.

### De vierde saldoschrijver ging om het slot heen — 02-09-2026 (#82, opgelost)

`metSaldoSlot()` bestaat sinds 26-08 en serialiseert elke saldomutatie per
klant. Drie schrijvers liepen erdoorheen, de vierde niet: bijboeken vanuit
`admin.html` las `Saldo` met een eigen `fetch` en schreef het opgetelde bedrag
terug — lezen-optellen-terugschrijven, precies het patroon waar het slot voor
gebouwd is. Sinds 02-09 loopt hij erdoor; de uitleg staat in §8.

**Waarom dit hier staat en niet alleen in het issue.** Er stond een
waarschuwing boven die code, en een uitgebreide: Airtable kent geen transacties,
twee beheerders die op dezelfde seconde bijboeken kunnen elkaar overschrijven,
bij één beheerder is dat geen praktisch risico. Elke zin klopt. Alleen ging het
geheel over de botsing die niet voorkomt, terwijl de botsing die wél voorkomt —
beheerder × klant, en juist op het moment dat een klant belt dat zijn tegoed op
is — er niet in stond.

Dat is dezelfde vorm als de rest van dit hoofdstuk: **een controle die zijn
antwoord uit de verkeerde bron haalt.** Hier is de bron een waarschuwing die
zichzelf compleet laat lijken. Een benoemd risico leest als een afgewogen
risico, en dat is waarom dit anderhalve maand bleef staan zonder dat iemand er
overheen las.

**Wat er nu bewaakt wordt.** `test-bijboeken.js` toetst de volgorde en niet
alleen de aanroep: slot dicht, lezen, schrijven, slot open, en twee lezingen
waarvan de tweede binnen het slot valt. "Roept metSaldoSlot aan" zou ook groen
staan als het lezen en schrijven ernaast liep. Vier mutaties in `plmutate.sh`
maken die test rood.

### De testreeks stond groen op vier nagebouwde fouten — 02-09-2026

Gemeten, niet vermoed. Er zijn vier plausibele fouten in de meetketen gezet en
daarna is `plcheck.sh` gedraaid:

| nagebouwde fout | gevolg in de app |
|---|---|
| `parsePID`: `idx+hdr.length` → `idx+hdr.length-2` | elke sensorwaarde schuift een byte op |
| `validateAndSmooth`: de harde-limiettak → `if(false)` | onmogelijke waarden gaan mee de AI-prompt in |
| `antwoordHerkend`: de NO DATA-poort → `if(false)` | de waakronde leest een foutmelding als een antwoord |
| `healthUitProfiel`: de terugval op `'ok'` weg | onbekende sensoren raken uitgegrijsd |

Uitkomst: **`65 stuks, allemaal exit 0`** en daaronder *"Alles goed — veilig om
te committen."* Elke push naar `main` is deployen, dus dat was de poort die er
niet was.

De oorzaak had twee vormen. **Drie tests laadden hun onderwerp niet.**
`test-healthgate.js`, `test-mode21.js` en `test-waakronde.js` schreven de te
toetsen functie in de test zelf over; zo'n test kan per definitie niet rood
worden. De kopie loopt bovendien uit de pas: `healthUitProfiel()` had in de test
twee parameters en gaf een object terug, terwijl de app er één heeft en
`true`/`false` geeft. Die test stond groen op een functie die niet bestaat.

**En de toets zelf moet onderscheiden.** Dat bleek pas bij het herschrijven: de
drie tests op de echte bron richten was niet genoeg. `antwoordHerkend('0105',
'NO DATA')` bewijst niets over de tekstpoort — in "NO DATA" zit toch al geen
geldige header, dus de controle eronder keurt hem hoe dan ook af. De poort werd
pas zichtbaar met `'SEARCHING...41055A'` en `'41055A STOPPED'`: een foutwoord
én iets dat op data lijkt in dezelfde regel. Dat is de vorm die een ELM327 ook
echt stuurt.

Een derde vorm zat in `test-waakronde.js`: die rekende met een verzonnen tabel
`HARD={'0105':{min:-20,max:130}}` en concludeerde dat koelwater van 215 °C een
bevinding is. `PID_HARD_LIMITS['0105']` staat op −40…215, dus 215 °C is
doodnormaal — en méér dan 215 kan er uit één byte niet komen. De kernbewering
van die test werd bevestigd door een geval dat niet kan optreden, terwijl de
gevallen die wél voorkomen (inlaatdruk onder 2 kPa, boordspanning onder 4 V)
nooit langs een test kwamen.

Wat er sindsdien staat: `test-parser.js`, `test-token.js` en `test-baseline.js`
zijn nieuw, de drie kopie-tests laden nu hun onderwerp, en `plmutate.sh` doet
bovenstaande meting voortaan zelf — zestien nagebouwde fouten, elk met de test
die daarvan rood hoort te worden.

**De les is de vorm, niet de uitkomst.** `plcheck.sh` meldt hoeveel tests er
gedráaid zijn. Dat is iets anders dan wat ze zouden merken, en tussen die twee
zat hier een gat van vier fouten. Een groene reeks is pas een uitspraak als er
een tegenproef onder ligt.

### De sweep verhongerde op het busslot — 03-09-2026 (opgelost)

Gevonden in de rit van 02-09 22:15, de eerste met **vier** aanvragers tegelijk:

```
[22:13:04]  ·      PID-sweep — 46 PIDs
[22:13:13] LETOP   Busslot — bus niet vrijgekomen binnen 8 s
[22:14:17] LETOP   Busslot — vastgehouden door "poll"
```

| | rustige rit | vier aanvragers |
|---|---|---|
| per PID | ~200 ms | **1000–1250 ms** |
| hele sweep | ~12 s | **73 s** |
| `venGemMs` | 182 ms | **1267 ms** |

Alle 46 PIDs kwamen binnen. Het viel dus niet op als storing maar als
traagheid — en de waarden zijn gemeten terwijl de pollus ertussendoor liep,
precies waar dat slot voor bestaat.

**De oorzaak die ik in het issue schreef, klopte niet.** Daar stond dat 8
seconden te krap was en dat de wachttijd met de bezetting mee moest schalen.
Dat zou het niet hebben opgelost. `wait()` kijkt elke 50 ms of het slot vrij
is; de pollus geeft het vrij en claimt het in dezelfde tel opnieuw. Het slot is
dan een paar milliseconden vrij, en de wachter kijkt er net naast. Langer
wachten vergroot de kans, maar maakt hem nooit zeker — **het is geen kwestie
van duur maar van eerlijkheid.** Die vergissing staat hier omdat de correctie
minder leerzaam is dan de fout: "het duurt te lang" is de eerste verklaring die
opkomt bij een timeout, en hij is hier aantoonbaar de verkeerde.

**Wat er nu staat.** `PLBus` houdt een wachtrij bij. Wie via `wait()`
binnenkomt staat erin; een losse `claim()` krijgt geen voorrang meer. De
noodrem eronder is dezelfde als bij de verweesde `_pollBusy`: een wachter die
zijn beurt binnen `WACHT_MAX_MS` niet pakt wordt vergeten, zodat één module de
bus niet kan gijzelen.

**Wat de test hier leerde.** `test-busslot.js` draait op een bevroren klok. De
mutatie die de wachtrij uitzet liet hem daardoor niet falen maar **hangen** —
`wait()` haalt zijn eigen vervaltijd nooit, dus hij wacht eeuwig. `plmutate.sh`
liep er twee minuten op vast en liet bovendien de mutatie in de bron staan,
want hij werd afgebroken vóór het herstel. Er staat nu een echte klok naast de
bevroren. Een hangende test is erger dan een falende: in CI is hij niet te
onderscheiden van een trage runner, en de tegenproef eronder zegt intussen
niets.

### De app bevroor stil, en wist het zelf niet — 03-09-2026 (half opgelost)

`#18` stond sinds 27-08 open als vermoeden. Op 02-09 om 22:04 is hij voor het
eerst met opzet nagemeten: twee minuten uit de app, en de meetlus stond **190
seconden** stil. Dat is de bevinding; hieronder staat wat er wel en niet aan
gedaan is.

**Wat er niet aan gedaan is.** De bevriezing zelf. Android bevriest de
JS-timers van een WebView en daar is vanuit JavaScript niets tegen te doen —
dat is richting 1 uit het issue (foreground service plus wake lock) en dat is
native werk.

**Wat er wel aan gedaan is.** Richting 2: de app weet er nu van. `PLAchtergrond`
in `pidlane-achtergrond.js` legt elke onderbreking vast en kijkt vanaf tien
seconden de SPP-socket na. Dat tweede is het dure deel. Uit het log van 23-08:

```
23:31:00  app hervat
23:31:16  socket dood na 012E1 — herverbinden...
```

Zestien seconden. Android had de socket allang opgeruimd, maar dat bleek pas
toen de pollus er een commando in probeerde te schrijven — met de
ELM-interpreter in een andere staat dan de app dacht. De controle draait met
`force` **uit**: de guard doet dan eerst `isConnected()` en grijpt alleen in
als de socket echt dood is. Een gezonde verbinding mag een achtergrondpauze
overleven; nakijken is iets anders dan herstarten.

**En het was al vijf keer half geregeld.** Er stonden vijf luisteraars op
`visibilitychange` — btflow, bulk, fuel, koopcheck, neon en rit. Elk beslist
voor zichzelf wat "weg" betekent, geen van alle legt het gat vast. Dat is
"één ding heeft één betekenis" in het klein. Ze blijven hun eigen werk doen;
het oordeel staat nu op één plek.

**Hoe je ziet of het werkt.** Blok 5 legt sinds 7.0 twee bronnen naast elkaar:
`PLRit` **leidt** een gat af uit zijn eigen tikken, `PLAchtergrond` **weet**
het van `visibilitychange`. Ziet PLRit een gat dat PLAchtergrond niet kent, dan
is dat FOUT — dan lag de lus stil zonder dat de app het doorhad, en dat is
precies wat deze ronde moest wegnemen.

**Wat de bedradingscontrole hier ving.** `sppReconnectGuard` wordt achter een
`typeof`-guard aangeroepen, want die functie woont in `pidlane-bt.js` en dat
laadt eerder. `test-bedrading.js` gaf daar meteen FOUT op: *"zit achter een
typeof-guard maar staat niet in KRITIEK"*. Terecht — verdwijnt hij, dan doet de
controle niets en komt de app weer per ongeluk achter een dode socket. Die
controle deed hier dus precies waar hij voor bestaat, zonder dat iemand eraan
hoefde te denken.

**NAGEMETEN OP 02-09-2026 23:22, EN DE PROEF STELT DE VERKEERDE VRAAG.** De rit
met testrun 7.1 leverde dit op:

```
PLRit leidt 1 onderbreking(en) af, grootste 64 s
PLAchtergrond wéét er 1, grootste 120 s
— de twee bronnen verschillen meer dan een kwart
```

Dat leest als een meetfout in een van beide. Het is er geen. Het app-log van
dezelfde rit laat zien wat er gebeurde:

| tijd | wat |
|---|---|
| 23:17:59 | app verborgen |
| 23:18:05 | `SPP automatisch herverbonden` |
| 23:18:18 | `ELM327 initialisatie klaar` |
| 23:18:20 | monitor ziet `0105` uitvallen |
| 23:18:22 | verificatie gestart |
| 23:18:35 | verificatie afgerond — `0105 antwoordt nu vlot` |
| *stilte* | |
| 23:19:59 | terug |

**De app draaide nog ruim een halve minuut door nadat hij verborgen was.** Hij
deed in die tijd een volledige herverbinding mét ELM-init, zag een sensoruitval
en rondde een verificatieronde af. Pas daarna bevroor Android hem. De twee
bronnen meten dus twee verschillende dingen, en allebei goed: PLAchtergrond
meet hoe lang de app **verborgen** was (dat is wat `visibilitychange` weet),
PLRit meet hoe lang de meetlus **stillag** (dat is wat de tikken laten zien).
Tussen die twee zit per definitie de aanlooptijd tot de bevriezing.

Daarmee klopt de regel hierboven — *"ziet PLRit een gat dat PLAchtergrond niet
kent, dan is dat FOUT"* — nog steeds, maar de proef doet iets anders: hij
vergelijkt de **duur**, en zet LET OP op een verschil dat de normale uitkomst
is. De vraag hoort over het **bestaan** te gaan. Het verschil in duur is de
interessante meetwaarde, niet het alarm.

Dezelfde verwarring zit in de melding zelf: *"De app was 120 s weg — de meetlus
stond in die tijd stil"* beweert iets wat PLAchtergrond niet meet, en het log
eronder spreekt het tegen. De duur is van PLAchtergrond, het oordeel over de
lus is van PLRit.

**Wat deze rit opleverde is dus geen bevestiging maar een getal: ~36 seconden
tussen verbergen en bevriezen**, op de SM-S947B bij stationair draaien. Dat
maakt twee dingen concreter. De drempel van tien seconden waarop PLAchtergrond
de socket nakijkt zit ruim binnen die aanloop, en dat is nu onderbouwd in
plaats van gekozen. En richting 1 hoeft geen milliseconden te winnen: hij moet
een gat van deze orde overbruggen. Of de aanloop korter is als het toestel
meer te doen heeft — er is deze rit niet gereden — staat nog open.

### Het meetinstrument was zelf niet nagemeten — 03-09-2026 (#103 t/m #106)

Vier bevindingen uit de rit van 02-09 23:22 gingen niet over de app maar over
de **testrun**. Dat is geen toeval en het is het vermelden waard, want het is
één patroon: elk stuk gereedschap in dit project heeft een tegenproef behalve
het gereedschap dat de tegenproeven leest.

**#104 — dubbel tellen, en niet elke keer.** `pidOpruimen()` schrijft dezelfde
opruiming twee keer weg: via `btDiag()` naar de BT-log en via `log()` naar de
app-log, die tweede met een 🧹 ervoor. Blok 14 plakt beide buffers aan elkaar,
dus elke opruiming telde dubbel. Wat het van een schoonheidsfoutje een echte
bevinding maakt is de instabiliteit: de BT-log is een ringbuffer met zware
doorloop, dus om 23:22:13 stond er *"de gate zegt 1, het log bevestigt er 2"*
en om 23:23:54 *"bevestigt er 1"* — dezelfde ene gebeurtenis, twee antwoorden,
afhankelijk van hoeveel busverkeer er intussen langs was gekomen. En de proef
zegt er zelf bij dat dit de meting is waar de drempel op gekozen moet worden.

**#103 — de teller keek net naast de gebeurtenis.** `PLRit.tik()` leest
`connected` als momentopname. Op 02-09 stierf de socket zes seconden na het
naar de achtergrond gaan en herstelde hij zichzelf, met een volledige ELM-init
erachteraan — en het verslag meldde `0 herverbinding(en) bij 1 gat(en)`.

Dat is exact dezelfde vorm als het busslot van #98: iets is even waar tussen
twee metingen door, en wie bemonstert kijkt ernaast. De oplossing is ook
dezelfde: niet vaker kijken maar het laten mélden. `sppReconnectGuard` weet
zéker dát het gebeurde.

En het is het spiegelbeeld van #77, dat er juist één te veel telde. Dezelfde
teller, twee keer fout, twee kanten op — met beide keren een verslag dat je
naar de verkeerde oorzaak stuurt.

**#105 — de toets schreef in de bron die hij toetst.** Blok 5 schiet 300 °C en
200 °C op `0105` in om laag 1 en laag 2+3 te toetsen. Dat is de goede manier om
gedrag te meten. Maar `validateAndSmooth()` schrijft die waarden ook wég, en
twaalf seconden later rapporteerde blok 4:

```
Opvallende metingen — 0105 uiterste 200 (1x)
```

De werkelijke koelwatertemperatuur was 91–93 °C. Blok 3 deed het al goed
(*"selectie tijdelijk overschreven"* … *"Selectie hersteld"*); blok 5 niet.

**#106 — een advies dat bewust was afgewezen, elke rit opnieuw.** De
`#40`-proef eindigde met *"#40 KAN DICHT, de tabel in pidlane-data.js hoort
naar de gemeten waarde"*. #40 was op 02-09 om 20:27 al gesloten, met de
tegenovergestelde uitkomst: de tabel klopt (J1979 — twee bytes, één per bank),
deze CX-5 heeft één bank, en de lerende laag hoort te winnen.

De denkfout eronder is de bruikbaarste van de vier. De proef besloot op
*"gemeten wijkt af van de tabel"* en concludeerde *"de tabel is fout"*. Bij een
lerende laag is afwijken geen bevinding maar **de bedoeling**. Zo'n proef staat
vanaf de eerste rit in deze auto permanent oranje, en dan geldt wat `CLAUDE.md`
erover zegt: een test die altijd rood staat wordt genegeerd.

Beide proeven vragen nu naar gedrag: *pakt de app de bytes goed uit* — wint
`PLPidLen.lengte()` van de tabel, en pakt een batch mét `0155` erin de PID
eráchter nog goed uit. Wijkt de meting af terwijl de app hem correct leest, dan
is dat `ok` met de afwijking als toelichting.

**Wat de bedradingscontrole hier ving.** Die nieuwe vraag roept `pidByteLen()`
aan achter een `typeof`-guard, want `pidlane-testrun.js` laadt later dan de
parser. `test-bedrading.js` gaf daar meteen FOUT op: *"zit achter een
typeof-guard maar staat niet in KRITIEK"*. Tweede keer deze week dat die
controle een verse guard ving zonder dat iemand eraan hoefde te denken — de
eerste was `sppReconnectGuard`.

### De app kon al die tijd gewoon in een browser draaien — 03-09-2026

Op 02-09 stonden er 22 issues open en kwamen er die dag vijf bij. De klacht
was niet dat er te weinig gevonden werd, maar dat er te weinig dícht ging.

**De meting die dat verklaart.** Van die 22 hadden er ongeveer vijftien geen
auto nodig. Ze hadden een dráaiende app nodig — een tekstlabel dat verkeerd
afkapt, een selectie die door de sweep wordt overschreven, een melding die te
vroeg alarm slaat. Maar de enige plek waar de app draaide was een rit, en een
rit duurt een kwartier en gebeurt één keer per dag. Daardoor stond #95 (een
label van elf tekens) in dezelfde wachtrij als #20 (een identifier die alleen
een echte ECU kan bevestigen).

**De conclusie die dat in stand hield stond in `test-schermranden.js`:**

> Playwright kan dit gedrag meten [...] Voor de rest lukt dat hier niet zonder
> de hele app-boot na te bouwen: `openTestrun()` weigert zonder `isAdmin()`,
> en dat hangt aan een ingelogde sessie die een kale testomgeving niet heeft.

Die redenering is logisch en hij is fout, en het is dezelfde vorm als de
`ATI`-vergissing in §1: een waarneming ("het lukt niet") werd een conclusie
("het kan niet") zonder de bron op te zoeken. **De app-boot hoeft niet
nagebouwd te worden — hij kan gewoon draaien.** Nagemeten op 03-09: alle 57
modules laden, `PLBus`/`PLLoad`/`PLSched`/`PLBedrading`/`PLRit`/`PLAchtergrond`
leven, 146 PIDs staan in de tabel, nul JS-fouten, geen enkel dialoogvenster.
Vijftien seconden.

**Wat het al die tijd tegenhield was één regel in de `<head>`:**

```html
<link href="https://fonts.googleapis.com/css2?family=DM+Sans..." rel="stylesheet">
```

Een `<script>` wacht op nog openstaande stylesheets voordat het draait. In een
testomgeving zonder internet komt die CSS nooit, dus bleef de parser hangen op
script 1 van 57 — met `readyState: "loading"`, geen foutmelding en geen
tijdslimiet. Het zag eruit als "de app start niet", en dat leest als een
fundamenteel probleem in plaats van als een ontbrekende download. Blokkeer
extern verkeer en de boot loopt door.

Dat extern verkeer blokkeren hoort er trouwens sowieso bij: een proef die het
net op kan meet de dag en niet de code.

**Wat dit oplevert.** `plbrowser.js` start de echte app en `bproef-*.js` stelt
er vragen aan. De eerste proef reproduceert meteen de bevinding waar de rit van
02-09 23:22 een kwartier voor nodig had: `validateAndSmooth('0105', 200)` geeft
`200` in plaats van `null`, want `FILTERED_PIDS` is met suffix-sleutels gevuld
terwijl de meetketen de volledige PID doorgeeft. Dat is een fout in de
KOPPELING tussen twee modules, en die is per definitie onzichtbaar voor een
test die één van de twee uit zijn verband knipt met `vm`.

**Geen npm, geen Playwright, geen buildstap.** Node 22 heeft een ingebouwde
WebSocket en praat daarmee rechtstreeks met het debugprotocol van Chromium.
Dat is geen puristische keuze maar dezelfde randvoorwaarde als altijd: dit is
een soloproject naast een baan, en gereedschap dat zelf onderhoud vraagt wordt
niet gedraaid.

**Wat dit niet oplost.** Er zit geen auto achter. De nep-adapter vervangt
`_sendBTOnce()` en levert antwoorden uit een tabel; wat een echte ECU doet
onder een volle bus blijft een vraag voor een rit. De scheiding staat nu in
`CLAUDE.md`: een functie los is node, een koppeling is de browser, een echte
bus is `CAMPAGNE` — en dat laatste is voortaan een besluit met een reden in
plaats van de restcategorie waar alles in belandde.

### Het testrunverslag was het derde VIN-pad — 03-09-2026

De rit van 02-09 23:22 leverde een verslag op met de volledige VIN erin, twee
keer, in de app-logdump onderaan:

```
{"ts":"23:15:37","type":"ok","msg":"VIN: JMZKF6W7600766507"}
{"ts":"23:15:42","type":"ok","msg":"💾 Voertuigprofiel opgeslagen (55 PIDs) voor JMZKF6W7600766507"}
```

Blok 1 van datzelfde verslag maskeert wél: `VIN 766507`. De maskering zat dus in
de testrun en niet in de bron.

**Waarom §7 dit niet ving.** Die paragraaf noemt twee uitgaande paden en beide
zijn dicht. Maar `_plVinVoorLog()` beschermt de route naar Airtable — niet de
logbuffer zelf. Twee aanroepen schrijven de ruwe VIN rechtstreeks in die
buffer (`pidlane-bt.js:2289` en `pidlane-pids.js:1097`), en het verslag
exporteert de buffer integraal.

**En dat maakt het het gevaarlijkste van de drie.** Bij de andere twee gaat er
een gecontroleerde kolom naar een tabel die alleen ik zie. Een testrunverslag
is bedoeld om gedeeld te worden: het gaat naar een issue, een chat, een
bestand op een pc. Het is de enige van de drie waar de gebruiker zelf de
bestemming kiest.

**De les is niet "nog een pad dichtzetten".** Het is dat "uitgaand pad" hier
twee keer verkeerd is afgebakend: eerst als *de verzendfunctie*, nu als *de
route naar Airtable*. De buffer zelf was steeds de plek waar het misging, en
zolang de ruwe VIN daarin staat is de volgende afnemer weer een nieuw pad.

**Gedicht op 03-09-2026, en er waren drie schrijvers.** Het issue noemde er
twee. De derde stond in de testrun zelf: de profielproef van blok 1 drukte bij
een FOUT de huidige VIN áf plus die van élk profiel dat ooit op het toestel was
opgeslagen. Eén melding die niet één auto lekt maar alle auto's die dat toestel
heeft gezien — en hij stond in het bestand dat over lekken zou moeten
rapporteren.

Dat die derde er was, is het bewijs voor de les hierboven. Ik had twee
aanroepen gevonden door te zoeken naar `log(...vin...)` in de modules; deze
stond in een string-concatenatie in een proef, waar ik niet keek. **Daarom
toetst `bproef-vinlek.js` niet de aanroepen maar de buffer**: hij vult die met
de echte codepaden (`tryReadVIN()` via een nep-ECU, `saveVinProfile()`) en
zoekt de ruwe VIN dan terug in `plLokaalLog()`. Dat is de enige vorm die ook
een vierde schrijver vangt die nog niet bestaat.

Met tegenproef aan allebei de kanten: één ruwe VIN in de buffer schrijven en
eisen dat de scan hem ziet, én de reparatie in `pidlane-bt.js` terugdraaien en
zien dat de proef rood wordt met de gemeten waarde erbij.

**Wat bewust is blijven staan.** `_voertuigRegels()` in `pidlane-export.js` zet
de volledige VIN in de kop van elk geëxporteerd rapport. Dat is geen vergissing
maar een ontwerpkeuze — een rapport over een auto knoopt zich juist aan de VIN
vast — en dus een besluit (`#109`), niet iets om in deze PR mee te nemen. Dat
het in §7 staat is het punt: een bewust opengelaten pad dat niet in de tabel
staat, is over een maand niet te onderscheiden van een vergeten pad.

### Vier ritten, nul gesloten issues — 02-09-2026

Niet één bevinding maar een patroon, en het is de reden dat testrun 6.5
bestaat. Vijf issues staan als "meten" open: #19, #29, #66, #79 en #20. Er zijn
sinds 27-08 vier ritten gereden. Er is er geen enkele van dichtgegaan.

Niet omdat de metingen mislukten. Elke keer sneuvelde er één **voorwaarde**:

| rit | wat er ontbrak |
|---|---|
| 27-08 | de opruimregel vuurde wél, blok 14 las het verkeerde log (#29) |
| 01-09 | vijf minuten gereden waar er tien nodig zijn; 0123/0159 stonden buiten de selectie |
| 02-09 12:05 | drie aanvragers in plaats van vier — de caravan-tracker stond uit |
| 02-09 13:14 | vier minuten gereden; 0155/0156 kwamen niet langs, dus "0 afwijkend" (#40) |

**Wat die vier gemeen hebben.** De voorwaarde stond wél ergens: in de tekst van
stap 3 ("wil je de caravan-tracker erbij, start die dan zelf"), in het issue, of
in de campagne. Alleen niet als iets dat de app zelf doet of zelf afdwingt. En
het gemis bleek pas achteraf, verspreid over blok 4, 7 en 14 — nergens stond de
vraag die je eigenlijk had: *is dit issue nu dicht te doen?*

Dat is dezelfde vorm als de rest van §11: **een controle die zijn antwoord uit
de verkeerde bron haalt.** Hier is de verkeerde bron de bestuurder zijn
geheugen. Een voorwaarde die je achteraf meldt is een verwijt; dezelfde
voorwaarde vooraf is een knop — dat stond al in de kop van de begeleide rit,
maar gold nog niet voor de vierde aanvrager en de twee bytelengte-PIDs.

**Wat er nu staat.** De begeleide rit start de caravan-tracker zelf, `RIT_PIDS`
bevat 0155 en 0156, en er zijn drie stappen bij: twee minuten achtergrond
(#18) en twee oordelen die alleen een mens kan geven (#66, #79). Blok 5 heeft
een blok DE RIT-OOGST met zes proeven die per issue zeggen of hij dicht kan, en
anders wat er ontbrak. `test-begeleid.js` bewaakt de volgorde van de nieuwe
stappen én de inhoud van `RIT_PIDS`; `plmutate.sh` maakt allebei rood als ze
verdwijnen.

**Wat dit niet is.** Geen garantie dat de issues dichtgaan. De rit kan nog
steeds uitwijzen dat 0123 stilstaat of dat de app niet bevriest — dat zijn
antwoorden, en antwoorden zijn precies wat er tot nu toe niet kwam.

**UITKOMST — de rit van 02-09 22:15.** Dertien van de dertien stappen, vier
aanvragers, tweeëntwintig minuten, en de run sloot af met **109 ok, 0 fout**.
Vier issues kregen hun antwoord in één rit:

| issue | wat de rit opleverde |
|---|---|
| #19 | 0123 en 0159 allebei in beweging: 193 verversingen, 187 resp. 181 wijzigingen, 9730–23790 |
| #40 | 0155 en 0156 allebei 1 byte uit tien metingen, zonder tegenspraak — de tabel zegt 2 |
| #29 | de gate meldt 015E opgeruimd, en het log bevestigt hem: blok 14 ziet wat er echt gebeurde |
| #18 | 190 s stilte in de meetlus terwijl de app op de achtergrond stond — van vermoeden naar bevinding |

Plus twee oordelen die alleen een mens kon geven: de slimme indeling klopt op
deze auto (#66), en er valt niets achter de Android-knoppen (#79/#58) — daar
was de melding dus fout en niet de layout.

**En de rit vond zelf twee dingen die niemand had gevraagd.** De eigen proeven
van 6.5 waren op twee plekken slordig: de #29-proef zette `gate: [object
Object]` in het verslag en trok daar wél een stellige conclusie uit, en de
#15-proef telde de achtergrondpauze mee als responstijd (`hoogst 185785 ms` —
dat is de bevriezing, niet de bus). Allebei gerepareerd. Het patroon is
inmiddels vertrouwd: *een proef die een stellige uitspraak doet op een bron die
hij niet goed leest.*

Het derde is [#98](https://github.com/NewspeedyNL/PidLane/issues/98): met vier
aanvragers krijgt de sweep het busslot niet meer binnen 8 s en meet hij naast
de pollus — 1250 ms per PID in plaats van 200. Geen regressie, maar een grens
die er altijd was en die nu voor het eerst gehaald wordt.

### De gezondheidscheck stempelde vóór hij oordeelde — 02-09-2026 (opgelost)

Gevonden in de testrun van 02-09 om 12:05, als een van de twee FOUTen:
*"019D staat als niet-ok terwijl hij meet — de herziening vuurt niet (#78)"*.
De proef had gelijk, de oorzaak die hij noemde niet.

`initialHealthScan()` in `pidlane-rijsituatie.js` deed dit:

```js
const val=parsePID(pid, raw);
if(val==null){ _pidHealth[pid]='onzin'; onzin++; continue; }
updPID(pid,val);                          // ← stempelt
const q=assessPidQuality(pid,val,true);   // ← en oordeelt dan pas
_pidHealth[pid]=q.status;
```

`updPID()` zet `_pidLastUpd[pid]`. Dat is de **versheidsbron**: blok 5, blok 14
en de stale-watchdog lezen hem als "deze sensor heeft in deze sessie een
meting opgeleverd". Stond het oordeel daarna op `nodata` of `onzin`, dan
vertelde het verslag twee dingen tegelijk die elkaar uitsluiten.

**Waarom uitgerekend 019D.** Turbo temp inlaat B parseert als `b[0]-40`. Een
atmosferische motor antwoordt met `0x00`, dus -40 °C — exact het
definitie-minimum. Daar is de dummy-detectie in `assessPidQuality()` voor: een
waarde precies op het minimum in categorie Temp/Emissie leest als "sensor niet
aanwezig". Dat oordeel is goed en is niet aangeraakt.

**En daarom kon de herziening het niet rechtzetten.** `plHealthHerzien()` legt
een nieuwe meting langs diezelfde regel. Voor een sensor die er niet is komt
daar elke keer weer -40 uit, dus elke keer weer `nodata`. Wie naar de melding
keek zocht dus in een functie die correct werkte, terwijl de fout een regel
eerder stond. Dat is het patroon van §11 in het klein: *de melding wees naar de
laatste stap in de keten, niet naar de stap waar het misging.*

**Wat er nu staat.** De scan oordeelt eerst en stempelt daarna, en alleen bij
`ok`. Een tweede gevolg dat er gratis bij komt: een waarde die de scan afkeurt
belandt niet meer in `pidVals` en `pidHist` — tot nu toe bleef die staan,
terwijl de app hem net zelf onbruikbaar had verklaard.

`test-healthherziening.js` stap 6 draait `initialHealthScan()` in een sandbox
met de echte defs, de echte parser, laag 1 en het echte oordeel erachter. Er
wordt eerst vastgesteld dát 019D tot -40 parseert en dát het oordeel die -40
afkeurt; zonder die twee zou "de scan doet helemaal niets" ook groen geven.
`plmutate.sh` zet de oude volgorde terug en verwacht die test rood.

### Het voertuigprofiel-alarm heeft een te krappe marge — 02-09-2026

Ook uit de run van 12:05, als LET OP in blok 1: *"55 PIDs, 55 health-oordelen,
0.3 uur oud — staat in de opslag maar is bij het verbinden NIET geladen; de app
deed een volle discovery"*.

Dat is vals alarm, en het is dezelfde vorm als de correctie van 26-08 die er al
in zit. Het profiel is in díé sessie zelf ontstaan: opgeslagen om 11:48:52, de
testrun draaide om 12:04:29. Zo'n profiel *kán* bij dit verbinden niet geladen
zijn, want het bestond toen nog niet. De uitzondering daarvoor kijkt naar
`uur <= 0.1` — zes minuten — en die marge is te krap zodra je een kwartier na
het verbinden gaat meten, wat bij een begeleide rit van tien minuten de
normale gang van zaken is.

**En de oorzaak van dat verse profiel staat vast, want die is nagevraagd
(02-09-2026):** het profiel is leeg omdat er een nieuwe versie was geladen of
omdat de opslag gewist was. Wordt dat níét gedaan, dan laadt het profiel
gewoon en meldt blok 1 "bij het verbinden geladen, snelle start". **Het laden
zelf mankeert dus niets — dit is een melding, geen app-fout.** Dat onderscheid
is het hele punt: precies in de sessies waarin je een oplevering uitprobeert
(nieuwe versie erop, opslag schoon) slaat deze proef vals alarm, en dat zijn
juist de sessies waarin je hem het meest vertrouwt.

De marge oprekken is niet de goede reparatie: dan verschuift alleen de grens.
De vraag is "is dit profiel ná het verbinden ontstaan", en daar hoort het
verbindingsmoment bij, niet een vaste hoeveelheid uren. Niet in deze PR
opgelost — één onderwerp per PR. Staat als [#86](https://github.com/NewspeedyNL/PidLane/issues/86).

### Laag 2 en 3 van de meetketen staan uit — 02-09-2026

Gevonden bij het schrijven van `test-parser.js`, en niet in dezelfde oplevering
gerepareerd (één onderwerp per PR).

`FILTERED_PIDS` in `pidlane-datalog.js` is gevuld met **suffixen**:

```js
const FILTERED_PIDS=new Set(['05','0F','46','5C','2F','42','33','07','09']);
```

Regel 75 van datzelfde bestand bevraagt hem met de **volledige** PID:

```js
if(!FILTERED_PIDS.has(pid)) return Math.round(rawVal*100)/100;
```

`parsePID()` en `applyParsedBytes()` geven `'0105'` door, niet `'05'`. De test
slaat dus altijd aan en de functie keert terug vóór laag 2 en 3 — het
spike-filter mét herstel en de smoothing over twee metingen staan daarmee uit
voor **álle** PIDs, niet alleen voor de trage.

Nagemeten in de sandbox van `test-parser.js`, met de vorige waarde op 50:

| aanroep | uitkomst |
|---|---|
| `validateAndSmooth('0105', 200)` | `200` — ongefilterd |
| `validateAndSmooth('05', 200)` | `null` — wacht op bevestiging |

Dat de logica zelf klopt is dus vastgesteld; alleen de sleutel waarmee hij
bevraagd wordt is de verkeerde. `pidlane-fuel.js` regel 1287 doet het bij
dezelfde set wél goed:

```js
const traag = traagSet.has(pid.slice(2).toUpperCase());
```

Twee plekken, dezelfde set, twee sleutelvormen — precies het patroon dat
CLAUDE.md verbiedt met "één ding heeft één betekenis". De andere tabellen in
diezelfde functie (`PID_HARD_LIMITS`, `PID_LET_OP`) zijn wél op de volledige
PID gesleuteld, wat de verwarring verklaart.

**Waarom dit niet zomaar een eenregelige fix is.** Laag 2 en 3 aanzetten is een
gedragswijziging in de meetketen: waarden die nu direct doorlopen gaan dan op
bevestiging wachten, en dat kost één meetcyclus vertraging op de trage
sensoren. Of de drempels (35 % sprong, 3,5σ, de 5-seconden bevestiging) na
maanden uitstaan nog kloppen, is niet vanaf een bureau te zeggen. Dat verdient
een eigen rit en een eigen PR.

Blok 5 van testrun 6.3 meldt dit als **LET OP** zolang het zo is, en slaat
vanzelf om naar ok zodra regel 75 gerepareerd is.

> **AFGELOOP, 10-09-2026.** Regel 75 is op 09-09 gerepareerd (#158) en de lagen
> zijn een dag later weggehaald. De waarschuwing hierboven — *"niet vanaf een
> bureau te zeggen, dat verdient een eigen rit en een eigen PR"* — bleek precies
> goed, en werd genegeerd. Zie het kopje *"Laag 2 en 3 zijn weggehaald, en dit is
> waarom"* bovenaan §11.

### Wat er open staat

**In de issues, en nergens anders.** Ze zijn gelabeld op soort (`bug`, `wens`,
`besluit`, `extern`), op kant (`app`, `worker`, `ui`, `meten`, `bt`) en op
ernst (`ernst:1` t/m `ernst:4`); daarmee is een tweede lijst hier alleen maar
een lijst die uit de pas gaat lopen.

**Nagemeten op 02-09-2026, en dat is de reden dat dit kopje geen tabel meer
is.** Hier stond er een. Op dat moment vermeldde hij #65 als open — gesloten
als duplicaat om 09:48 diezelfde dag — en ontbrak #90, aangemaakt om 11:18.
Eén dag, twee fouten, in een tabel waar drie regels boven stonden dat twee
lijsten van hetzelfde uit de pas lopen. De waarschuwing klopte; het antwoord
erop was de tabel schrappen, niet hem bijhouden.

Wat hieronder blijft staan is de **uitleg** die je nodig hebt om die issues te
begrijpen: hoe het systeem in elkaar zit en welke fouten er eerder zijn
gemaakt. De stand van zaken staat in de issues.

### De ritwaarnemer telt geheugen, geen metingen — 01-09-2026 (issue #74)

Gevonden bij het nalezen van de testrun van 01-09 om 22:32, de eerste rit sinds
drie opleveringen. **Dit is de duurste bevinding van die run en hij raakt drie
regels in blok 14 tegelijk.**

**Wat er misgaat.** `PLRit.tik()` loopt elke 5 s over álle sleutels van
`pidVals` en verhoogt daar `n`. `pidVals` is een laatst-bekende-waarde-kaart
zonder houdbaarheid: geschreven door `updPID()`, gewist bij het verbreken van
de verbinding, en verder nooit. Een PID die één keer gelezen is — door de
gezondheidscheck bij het verbinden, door een eerdere sweep, door blok 6 —
blijft daarna in `pidVals` staan. PLRit telt daarvoor elke vijf seconden een
"monster" met nul veranderingen. Dat kán niet anders, want niemand ververst hem.
Blok 14 leest dat als *"deze sensor bewoog niet tijdens de rit"*.

**Hoe je het in het rapport ziet.** Alle PIDs melden precies hetzelfde aantal
monsters, hoe verschillend hun busactiviteit ook is:

| PID | monsters in blok 14 | echte busreads (`PLBus.stats().perPid`) |
|---|---|---|
| `010B` MAP | 56 | 390 |
| `0123` raildruk | 56 | niet in `perPid` — 0 |
| `0159` raildruk | 56 | niet in `perPid` — 0 |

Identieke tellingen bij 390 tegen 0 reads: PLRit telt tikken, geen metingen.
De verhouding klopt ook: van de 53 "bemonsterde" PIDs bewogen er 21, en dat is
exact de groep die het pollus uitvraagt.

**Welke conclusies daardoor niet klopten.**

- *"Raildruk 0123/0159 — nog steeds bevroren tijdens het rijden. Op directe
  inspuiting kan dat niet: dit is een parser- of definitiefout."* Allebei
  stonden ze niet in de actieve selectie en zijn ze tijdens de rit geen enkele
  keer uitgevraagd. De waarden komen van vóór de rit. De juiste uitkomst is
  "niet gemeten". Dit is dezelfde meting waarop #19 gesloten is.
- *"22 bewogen niet ... dit is de populatie voor de opruimregel"* — die
  populatie is grotendeels de verzameling PIDs die niemand uitvraagt. Een
  drempel daarop kiezen (#16) is een drempel op een artefact. Er staan zelfs
  steunbitmaskers in: `0120` "vast op 160" en `0140` "vast op 250" zijn de
  eerste byte van het antwoord op `0120`/`0140` uit blok 6.
- `0144` laat de vorm zien: de sweep leest `41447FE0` → 1,00 terwijl blok 14
  "vast op 2" meldt. Twee getallen voor één PID, want het tweede komt uit een
  oude `pidVals`-inschrijving.

**Issue #19 is hierdoor heropend, en de fout zat er al twee keer eerder in.**
De raildrukvraag is op 27-08 gesloten met deze meting: *"0123: 1 wijzigingen,
10130–15040 (108 monsters) — allebei in beweging"*. Eén wijziging met een
spreiding van 4910 kPa over 108 monsters is geen bewegende sensor; dat is een
PID die in de hele sessie twee keer gelezen is en verder uit het geheugen werd
geteld. Op 28-08 stond hij weer op 0 wijzigingen en is de sluiting al eens
tegengesproken, maar zonder verklaring — en toen bleef hij dicht. De
kanttekening die er destijds bij stond (*"1 wijzigingen telt hier waarschijnlijk
overgangen tussen sample-blokken; het bereik is het bewijs, niet de teller"*)
was de goede waarneming met de verkeerde verklaring: de teller klopte, hij
telde alleen iets anders dan gedacht. Zolang `0123` en `0159` niet in de
actieve selectie staan, meet blok 14 over die twee helemaal niets — en dat is
in geen van de drie ritten het geval geweest.

**De tegenspraak stond in het rapport zelf.** Blok 14 punt 2 meldt 22 bevroren
sensoren; punt 4, dat sinds #29 bij de gate meet, meldt *"geen enkele sensor
bleef lang genoeg stil"*. De gate had gelijk. Dat de twee elkaar tegenspreken
was de ingang.

**Waarom dit hier apart staat.** Dit is voor de derde keer dezelfde vorm als
#29 en #12: niet een drempel die verkeerd staat, maar een controle die zijn
antwoord uit de verkeerde bron haalt en er tóch een stellige conclusie op
plakt — inclusief een advies dat je onderzoek kost. De reparatiehaak bestaat
al: `updPID()` zet `_pidLastUpd[pid]`, en dat versheidsstempel maakt "niet
gemeten" onderscheidbaar van "gemeten en niet bewogen". PLRit gebruikt het niet.


**GEREPAREERD op 01-09-2026 (testrun 6.0).** `PLRit` leest nu `_pidLastUpd` —
het versheidsstempel dat `updPID()` bij élke geparste waarde zet, ook als de
waarde gelijk bleef. Verschuift dat stempel niet tussen twee tikken, dan is er
niets gemeten. De telregel zit in `PLRit._neem()` met vier uitkomsten: gemeten,
ongewijzigd stempel, geen stempel, en *eerste waarneming*.

Die laatste is een bewuste keuze die één meting per PID kost. Bij de eerste tik
waarin een PID opduikt is zijn stempel nog onbekend en kan de waarde van vóór de
rit zijn. Alleen een stempel dat verschúift bewijst een leesbeurt binnen deze
rit. De telling dwaalt daarmee altijd naar "nog niet gemeten" in plaats van naar
een verzonnen monster — en dat is de kant waar hij moet dwalen, want de
omgekeerde fout is deze bug.

**Er is geen stille terugval.** Ontbreekt `_pidLastUpd` helemaal, dan meet
`PLRit` niets en meldt blok 14 dat als FOUT. Een terugval die "gewoon iets"
meet is precies hoe dit vier ritten lang onzichtbaar bleef.

Blok 14 scheidt nu vijf groepen waar er twee waren: bewogen, gemeten maar stil,
hoort stil te staan, te weinig gemeten, en niet gemeten. Alleen de tweede is de
populatie voor de opruimregel (#16). De steunbitmaskers `0100`/`0120`/`0140`/
`0160` en `0102` zijn aan de "hoort stil te staan"-lijst toegevoegd: *"0120 vast
op 160"* was de eerste byte van een bitmasker en betekende niets.

`test-rit.js` modelleert de stempels sinds deze ronde met een `Proxy` op
`pidVals`, precies zoals `updPID()` ze zet — de oude test slaagde omdat hij de
bug modelleerde. Vier nieuwe toetsen plus een tegenproef die de oude telregel
nabouwt; bouw je de fout terug in `PLRit`, dan worden zeven toetsen rood.

Wat hier **niet** mee opgelost is: #19 is heropend maar nog niet beantwoord.
Daarvoor is een rit nodig waarin `0123` en `0159` in de pollronde staan, en dat
is stap 2 van de begeleide rit (§20).

### Vier kleinere meetfouten uit dezelfde run — 01-09-2026 (issues #75 t/m #78)

Alle vier gevonden door het rapport tegen de code te leggen, geen van vieren
gerepareerd in deze ronde.

**#75 — "Meldingen sinds het begin van deze run" telt de hele ringbuffer.**
De regel telt `app.length` en `bt.length` zonder tijdsgrens. Het rapport meldt
"app-log 33 regels" terwijl de complete app-log 33 regels telt waarvan de
laatste van 22:29:21 is — de run begon om 22:32:02. Er kwam dus niets bij en
er werd 33 gemeld. Bij een lange rit liegt hetzelfde getal de andere kant op,
want dan is de buffer afgekapt (#72).

**#76 — blok 7 spiegelt de PLLoad-regel van vóór 23-08.** `PLBudget.zone()`
rekent `bezet >= bezetOp || fout >= foutOp` — precies de OF die op 23-08 uit
`PLLoad` is gehaald, met een half scherm commentaar erboven waarom bezetting
alléén geen tegendruk is. De spiegel is niet meeverhuisd. Daardoor meldt het
rapport "druk 87%" naast "geen enkele stap omlaag", wat leest als een defecte
regelkring terwijl `PLLoad` deed wat hij hoort te doen: met de echte regel was
`druk` nul keer waar (foutgraad ≤1%, `venGemMs` 193 tegen `traagMs` 400).
In dezelfde regel: de Slotsom kan "0 van de N remmomenten was ongevraagd" niet
onderscheiden van "er is nooit geremd, dus deze run zegt niets" — en op die
Slotsom hangt of #15 dicht kan.

**#77 — de eerste verbinding telt als herverbinding.** `vorigVerbonden` begint
op `null` en de teller kijkt alleen naar `false`; de tikken vóór het verbinden
zetten hem op `false`, dus de eerste normale verbinding telt mee. Het rapport
meldt "0 gaten, 1 herverbinding" voor een rit waarin niets is verbroken, en de
tekst eronder wijst je dan naar de bus of de adapter. Vals spoor in precies de
meting die #18 moet beantwoorden.

**#78 — `_pidHealth` wordt na de eerste scan nooit herzien.** Eén uitvraag per
PID met 1500 ms timeout bij het verbinden, en dat oordeel blijft staan — het
gaat bovendien mee het voertuigprofiel in. Het rapport noemt `0101`, `0121`,
`012E` en `016D` "NIET-OK maar wél in de actieve selectie", terwijl blok 3 ze
in dezelfde run alle vier gewoon uitleest en afsluit met "0 geen data, 0
parserprobleem". `0101` en `0121` staan bovendien in de `MAG_STIL`-lijst van
blok 14: twee modules die het over dezelfde twee PIDs oneens zijn. Blok 11 zegt
zelf dat alle vier de haken voor een terugweg bestaan — wat ontbreekt is dat
iemand ze aanroept met een geslaagde meting als aanleiding (hoort bij #16).

### De veilige zones op een toestel — 01-09-2026 (issue #79, na #58 en #65)

De enige FOUT van de run: *"het werkscherm loopt tot 854px door terwijl er op
784px een navigatiebalk begint — de onderste 70px valt daarachter weg"*, op een
SM-S947B met Android 16. De twee proeven erboven (`--pl-top` tegen
`46 + --pl-sat`, en de onderkant van `.topbar`) staan groen, dus de bovenkant
klopt en het token wordt gelezen. Het verschil is exact `--pl-sab`.

Waarom dit nog geen reparatie is: de proef meet `#appGrid` tegen
`innerHeight - sab`, en dat is een geldige toets voor de desktopregel
(`height: calc(100dvh - --pl-top - --pl-sab)`) maar niet vanzelf voor de regel
uit `@media (max-width:760px)`, waar `.app` `height:auto` krijgt en bewust de
scrollende kolom is die langer dan het scherm mág zijn. Het kan dus de layout
zijn óf de meting. Wat het uitmaakt is één blik op het toestel — scroll de live
view helemaal naar beneden en kijk of de onderste regel vrij blijft van de drie
knoppen, STAP 9 van de campagne, die deze rit niet is uitgevoerd. Dat #71 laat
zien dat het probleem op deze app echt bestaat, maakt het onderzoeken waard;
het maakt de meting nog niet juist.

### Blok 14 las de opruimregel in het verkeerde boek — 01-09-2026 (issue #29)

**De melding.** Op de rit van 27-08 zei blok 14: *"niets opgeruimd in 9 min — na
vijf minuten had de regel moeten kunnen vuren; controleer of hij aanstaat"*.
Het app-log van diezelfde rit bevatte twee opruimacties, allebei binnen het
meetvenster. De regel stond dus aan en had gevuurd; het advies stuurde je naar
precies het onderzoek dat je niet moest doen. Dezelfde soort fout als #12: een
controle die de omgekeerde conclusie presenteert is duurder dan geen controle.

**Twee oorzaken, achter elkaar gevonden.**

1. *Gerepareerd op 28-08.* De testrun las de app-log als
   `window._appLog || window.logBuffer || []`. Geen van beide globals bestaat
   in `public/`, dus alle drie de leesplekken kregen altijd een lege lijst —
   zonder ooit een fout, want de `|| []` ving het op. De echte bron is
   `plLokaalLog()`. Bewaakt door `test-applog.js`.
2. *Gerepareerd op 01-09.* De bron die er daarna wél was, was nog steeds de
   verkeerde. **Beide logs zijn ringbuffers.** `localLog` in
   `pidlane-auth.js` doet `shift()` bij 500 regels; `_btLog` in
   `pidlane-btflow.js` kapt af op 1400. Een rit van een half uur wist daarmee
   zijn eigen bewijs — en wat als eerste sneuvelt is het *oudste*, dus juist de
   opruimactie van vroeg in de rit.

**Wat er nu staat.** Blok 14 punt 4 leest `pidOpgeruimdLijst()` uit
`pidlane-pidgate.js`: een `Set` die de hele sessie blijft staan, met per PID de
reden erbij. Het log doet nog mee voor de tijdstippen, maar beslist niets meer.
De melding zit in `_opruimStand()` — een eigen functie zonder browser-afhankelijk-
heden, met vier standen:

| stand | oordeel |
|---|---|
| gate gevuld | LET OP — telling met PID, naam en reden; dit is de meting waar #16 een drempel op moet kiezen |
| gate leeg | ok — *"gemeten aan de gate zelf"*, een uitkomst en geen storing |
| gate leeg, log noemt er wél een | FOUT — twee bronnen die hetzelfde horen te weten spreken elkaar tegen |
| geen bron | LET OP — geen conclusie |

`test-opruimmelding.js` toetst dat met 27 toetsen en een tegenproef: de oude,
log-lezende versie is nagebouwd en zakt op dezelfde invoer. Bouw je de fout terug
in de echte functie, dan worden 13 toetsen rood.

**Wat hier niet is opgelost, en waarom het blijft staan.** `localLog` kapt nog
steeds *stil* af: `shift()` laat niets achter dat zegt dat er iets weg is. De
BT-log doet dat wél (`… N regels weggelaten (geheugen-cap) …`). Blok 14 heeft er
geen last meer van, maar het logboek dat je zelf openslaat nog wel — daar mist
zwijgend het begin van een lange rit, en dat is precies de vorm waarin deze bug
maanden bleef staan. Aparte wijziging in een apart bestand, dus een eigen commit.

**Wat een rit nog moet uitwijzen.** Of blok 14 in de draaiende app inderdaad
sensoren noemt die in het logboek niet meer terug te vinden zijn. Dat verschil
is het bewijs dat het log afkapte — en tot nu toe is dat een redenering en geen
meting.

### De slimme weergave werd de standaard — 01-09-2026 (issues #68, #66)

**Wat er gevraagd werd:** de weergave uit #61 meteen als startweergave, en
toerental, gaspedaal en motorbelasting in een vorm waarin ze naast elkaar te
lezen zijn (#68).

**Wat er onderweg boven water kwam, en dat is het bewaren waard.**
`setPidView()` schreef de gekozen weergave keurig weg in `pl_pidview`, en
**niemand las die sleutel ooit terug**. De aanroep in `pidlane-theme.js` zei
het er zelfs bij: `setPidView('dots'); // live view start altijd in
puntjes-weergave (genegeerde voorkeur)`. Dat is geen halve functie maar een
belofte die niet werd nagekomen: je kiest iets, de app slaat het op, en gooit
het bij de volgende start weg. Zichtbaar voor de gebruiker, onzichtbaar in de
code, want er ging niets kapot.

Eronder zat het patroon dat hier vaker toeslaat: **drie plekken die iets over
dezelfde vraag zeiden, en alle drie iets anders.** `let pidViewMode='dots'` in
`pidlane-pids.js`, `class="pidview-btn active"` op de Trends-knop in
`index.html`, en de aanroep met `'dots'` in `pidlane-theme.js`. Bij het openen
stond de Trends-knop dus actief terwijl je naar puntjes keek. Er is nu één
bron (`PID_VIEW_STANDAARD`) en één plek die hem toepast
(`plPidViewHerstel()`); `test-slimmeweergave.js` toetst bovendien dat de
actieve knop in de HTML dezelfde weergave aanwijst als de code.

**En een derde stille overschrijving:** `toggleLade()` zette de weergave op
`'dots'` zodra het sensorkeuzescherm openging. Zolang `'dots'` óók de
standaard was viel dat niet op. Met Slim als standaard zou het elke sessie
raak zijn geweest — sensoren kiezen is het eerste wat je doet, dus je had de
nieuwe standaard nooit gezien, en er komt geen melding bij: je staat gewoon
ineens ergens anders. Die regel is weg.

**De tellerplaat (#68) en waarom hij een andere meetlat heeft.** Toerental,
gaspedaal, gasklep en motorbelasting staan nu als staande meters naast elkaar
in één paneel (`SLIM_METER` in `pidlane-data.js`, `slimMeterBouw()` in
`pidlane-pids.js`). De meter toont de **stand binnen het eigen bereik**
(0-8000 rpm), terwijl de temperatuurbalk de **marge tot de eigen grens**
toont. Dat verschil is met opzet en het is ook precies waarom ze niet in één
diagram kunnen: een gaspedaal *heeft* geen gevarengrens — vol gas is geen
storing — dus "hoe dicht bij de grens" is daar een vraag zonder antwoord.
Liggend en staand zijn daarom twee vormen met twee betekenissen; hetzelfde
plaatje voor allebei zou de fout van "één ding, twee rollen" herhalen.

De EGR-klep (`012C`) en de EVAP-spoelklep (`012E`) staan er bewust **niet**
op. Ze zijn ook een kleppositie in procenten, maar ze horen bij de
emissieregeling en niet bij wat de bestuurder doet; naast een gaspedaal
gelegd nodigen ze uit tot een vergelijking die niets betekent. Dat is een
redenering en geen meting — blijkt tijdens een rit het tegendeel, dan is het
één regel in `SLIM_METER`.

**Wat hiermee van #66 af is, en wat niet.** De eerste helft van #66 ging over
`slimTempSchaal()`, die zonder `dH` en zonder `wH` terugvalt op het maximum
uit de PID-definitie. Zo'n balk staat laag omdat de grens onbekend is en niet
omdat het koud is, en dat verschil was op het scherm niet te zien. De schaal
is **niet** veranderd — dat zou een verzonnen getal zijn — maar die balken
zijn nu gearceerd met uitleg in de tooltip, en blok 5 van de testrun schrijft
op wélke sensoren van déze auto het betreft. Daarmee is de vraag uit #66
beantwoordbaar geworden in plaats van beantwoord. De tweede helft (de drempel
van 2% voor "beweegt") staat nog open, maar is wel minder zwaar: de
duidelijkste bewegers staan nu op de tellerplaat, dus het vak "Beweegt" is
een stuk rustiger dan vanmiddag.

### Vijf meldingen uit het gebruik — 01-09-2026 (issues #58 t/m #62)

Vijf losse klachten, geen ervan diep, alle vijf elke rit in beeld. Twee ervan
zijn hier het bewaren waard omdat de oorzaak ergens anders zat dan waar hij
leek te zitten.

**#58 — het getal 46, negen keer gekopieerd.** De onderkant van het scherm viel
weg achter de drie Android-knoppen (Galaxy S10+). De verleiding is dan te
zoeken naar het venster dat te lang is. Dat was het niet: `.app` stond op
`calc(100vh - 46px)`, en 46 was de hoogte van de topbalk **in de tijd dat die
balk ook echt 46px hoog was**. Sinds Android edge-to-edge afdwingt is hij
`46px + --pl-sat`, en dat verschil viel er onderaan uit — samen met de
navigatiebalk, die nergens werd meegeteld. Datzelfde getal stond op negen
plekken: `#welcomeScreen`, de zijpaneel-lade, `#remPill`, `#busyPill`.

De ronde van 28-08 had de veilige zones al ingevoerd (`--pl-sat`/`--pl-sab`) en
`test-schermranden.js` bewaakte ~20 volschermvensters. Wat er ontbrak was de
gewone app-schil — precies het scherm dat je het vaakst ziet. Er is nu één
token erbij, `--pl-top` (= `46px + var(--pl-sat)`), en blok 3 van
`test-schermranden.js` wijst elk kaal `calc(100vh - 46px)` af.

> **Nog niet nagemeten op een toestel — issue #65.** De hele rekensom hangt
> aan wat Capacitor in `--safe-area-inset-*` zet. Levert dat verkeerde
> getallen, dan klopt de som nog steeds en staat het beeld tóch fout. Blok 5
> van de testrun logt daarom de gemeten hoogtes; staan die op 0 terwijl er
> zichtbaar een balk is, dan zit het probleem daar en niet in de CSS.

**#60 — de balk liep vol, maar niet door de regels.** In demostand groeide
"🔗 Automatische bevindingen" door tot voorbij de onderkant van het scherm.
`CORRELATION_RULES` telt vijf regels, dus daar kon het niet aan liggen — en
dat is ook zo. Het tweede deel van de engine is de bron: *leren-van-normaal*
levert één bevinding **per actief PID** dat meer dan `BASE_DREMPEL` sigma van
zijn eigen historie afwijkt. Met veertig aangevinkte sensoren zijn dat veertig
regels, en gesimuleerde demodata wijkt per definitie overal af.

Het plafond zit daarom in de weergave en niet op de bevindingen zelf: er staan
er hoogstens twee in beeld, de rest zit achter een venster, en
`correlationLines()` geeft de AI nog steeds álles. De schakelaar in het
☰-menu is dus een schermkeuze en verandert de diagnose niet — dat staat ook
letterlijk in het venster, want "uit" dat stiekem ook de analyse verandert is
precies het soort dubbele betekenis waar deze codebase al drie keer een bug
aan overhield.

**#61 — de slimme weergave leunt op één aanname.** De temperatuurbalk zet elke
sensor af tegen zijn **eigen** gevarengrens (`dH`, anders `wH × 1,2`, anders
`max`) en niet tegen een gedeelde graden-as. Zonder dat is het diagram
onleesbaar: koelwater op 90 °C naast uitlaatgas op 600 °C zou een streepje
naast een volle balk zijn, terwijl het eerste alarmerend is en het tweede
volstrekt normaal. Voor een PID zonder `dH` én zonder `wH` valt de schaal
terug op het maximum uit de definitie, en dan is de balk grof. Welke dat in de
praktijk zijn, blijkt pas met een auto ernaast — issue #66, samen met de
drempel van 2% waarboven een signaal een trendlijn krijgt.

**#62 — de vraag die de diagnose raakt.** Vóór een analyse werd alleen gevraagd
of eerder gemaakte data hergebruikt mocht worden. Een auto met start/stop zet
bij stilstand de motor uit: toerental naar 0, spanning zakt in, koelwater loopt
op zonder circulatie. In de data is dat niet te onderscheiden van afslaan.
Zonder die ene vraag kán de AI dat verschil niet maken, en meldt hij een
storing op een auto die precies doet wat hij hoort te doen.

De vragenlijst staat als data in `PL_VOORVRAGEN` (`pidlane-archief.js`), dus
een vraag erbij is één item. **Wélke vraag ontbreekt, is niet vanaf een bureau
te bepalen** — dat leert alleen een rit met een rapport dat ernaast zat. Zie
issue #64.

**#59 — geen les, wel een grens.** De ronde van 26-08 gaf de gebruiker terecht
de keuze terug over het protocol, maar zette daarvoor alle negen protocollen
onder elkaar op het scherm. De keuze is niet ingeperkt (`PROTOCOLS` is
ongewijzigd en `test-protocolkeuze.js` bewaakt nog steeds dat er meer dan één
optie in de lijst zit); alleen het aantal dat *tegelijk* in beeld staat.

### De terugknop schakelde de app weg — 01-09-2026

**Klacht:** de Android-terugknop sloot PidLane onbedoeld. Twee reparaties
lang bleef dat staan, allebei in `pidlane-archief.js`, en allebei terecht —
daar was niets mis.

**Oorzaak:** er hingen **twee** luisteraars aan `backButton`. Eén in
`pidlane-archief.js` (`appBack`) en één in `pidlane-theme.js`
(`closeTopOverlay`). Capacitor roept élke luisteraar aan; een luisteraar
onderdrukt de ander niet. De tweede deed `minimizeApp()` zodra zijn eigen,
kortere lijst niets herkende — en op het welkomstscherm herkende die lijst
per definitie niets. Eén tik op terug zette de app dus op de achtergrond,
dwars door de melding "tik nogmaals om af te sluiten" van de eerste heen.

**Waarom het niet te vinden was.** Wie in `archief.js` keek, zag een handler
die precies deed wat hij moest doen. De fout stond ernaast. En vanuit JS is
een tweede luisteraar niet te tellen: Capacitor houdt die lijst native bij
(`AppPlugin.hasListeners`), er is geen registry, en de handler die je wél
kunt aanroepen draait gewoon door alsof er niets anders is. Een gedragstest
van de ene handler staat dan groen terwijl de andere de app wegschakelt.

De les is niet welke van de twee gelijk had, maar de vorm: **twee luisteraars
op één hardwareknop zijn geen dubbele zekerheid maar een race, en de
verliezer is onzichtbaar.** Dezelfde vorm als "één ding heeft één betekenis"
in `CLAUDE.md`, nu voor een gebeurtenis in plaats van een class.

**Wat het níét was**, hoewel het daarop leek — nagemeten, niet aangenomen:

| verdachte | wat de meting zei |
|---|---|
| de `www`-map | stub; de app laadt live via `server.url`. Raakt de terugknop niet |
| `@capacitor/app` ontbreekt | zit erin (8.1.1) en `cap add android` vindt de plugin |
| de native AppPlugin sluit af | doet hij niet: zonder JS-luisteraar hooguit `webView.goBack()`, nooit `finish()` |
| bridge-JS ontbreekt bij een remote `server.url` | `WebViewLocalServer.handleProxyRequest()` injecteert hem in het HTML-antwoord; `window.Capacitor.Plugins.App` bestaat in de APK |
| predictive back (targetSdk 36) | AndroidX 1.11 stuurt door naar de `OnBackPressedDispatcher`; de callback van de plugin staat altijd aan |

**Opgelost:** `closeTopOverlay()` is weg, luisteraar en al. De takken die
alleen daar stonden (`needsUpdateModal`, `.pick-overlay`, `neonDash`,
`climateDash`, `kebabMenu`, `connOv`) zijn opgenomen in `appBack()`, op hun
plek in de volgorde meest-modaal → minst-modaal. `exitApp()` is eruit: de
terugknop schakelt de app niet meer weg — niet afsluiten en niet
minimaliseren. Verlaten gaat met de home-knop of het takenoverzicht.

Nieuw is `_plZichtbaar()`: één zichtbaarheidstoets voor de hele ketting,
inclusief de `.hidden`-class. Die toets kwam uit `closeTopOverlay` en stond
niet in `appBack` — een venster dat met `.hidden` dicht staat gold daar als
open, dus "sloot" back iets wat allang dicht was en deed de knop in de ogen
van de gebruiker niets.

`test-terugknop.js` bewaakt beide helften: de echte ketting draait in een
nagebouwde DOM (gedrag), en een bronregel-toets telt de luisteraars — dat
laatste met reden, want dat is vanuit JS niet waarneembaar.

**Wat open blijft:** dat de terugknop de app nooit meer verlaat is een keuze,
geen natuurwet. Voelt het bij gebruik te streng, dan is `_plBackHandler()` in
`pidlane-archief.js` de enige plek om het terug te draaien.

### De belofte zonder knop — 29-08-2026

`#41` is opgelost, en het is de derde van dezelfde soort op één dag. `#31` was
een spoor dat maar één kant op wees, `#49` een teller die iets anders beweerde
dan de server wist, en dit was een **verklaring over persoonsgegevens die de app
niet kon waarmaken**.

`privacy.html` zei letterlijk "Gegevens bij je account verwijder je via *Mijn
account*", en `pidlane-privacy.js` herhaalde dat in het disclosurescherm. Die
knop bestond niet, en er was geen verwijderroute in `worker.js`. Google eist het
bovendien voor elke app waarin je een account kunt aanmaken: een verwijderoptie
ín de app én een publiek bereikbare URL voor het veld *Data deletion*.

**Markeren in plaats van meteen wissen.** `POST /klant/verwijder` zet `Status`
op `"verwijderd"` en het moment in het nieuwe veld `VerwijderdOp`; het record
verdwijnt `KLANT_BEWAARDAGEN` (30) dagen later. Voor de gebruiker is het account
meteen weg — inloggen wordt geweigerd en een lopend sessietoken ook — maar een
vergissing is nog te herstellen. Het wachtwoord moet erbij: een sessie is genoeg
om je saldo te bekijken, niet voor iets onomkeerbaars op een toestel dat even
onbeheerd op de werkbank ligt.

**Wat er ontbrak en het meeste werk was: de opruimer.** Er was geen cron en geen
`scheduled()`-handler in dit project. "Binnen 30 dagen" hing dus aan iemand die
eraan denkt, en dat is precies de vorm van belofte die na een half jaar niet meer
klopt. Er staat nu een dagelijkse cron (`[triggers]` in `wrangler.toml`, 03:00
UTC) én een knop in `admin.html` die dezelfde functie draait. Die twee samen zijn
een bewuste keuze: **een automaat die je niet kunt zien is een automaat waarvan
je maar moet aannemen dat hij draait.** De adminlijst toont de wachtrij met de
datum waarop elk record weggaat.

**De regel die het meest fout kan gaan, en waarom hij is zoals hij is:** een
record met `Status = "verwijderd"` maar zónder bruikbare `VerwijderdOp` wordt
*niet* gewist en *wel* gemeld. Wissen mag niet — de termijn is niet aantoonbaar
om — en stil laten staan mag ook niet, want dan blijft er persoonsgegeven staan
terwijl de verklaring zegt van niet. Beide fouten zijn in productie onzichtbaar;
daarom staat de mislukt-lijst zowel in het cron-log als in het adminscherm.

**Eén beslisplek voor toegang.** `Status === "geblokkeerd"` stond twee keer los
in `worker.js`: in `handleKlantLogin` en in `handleMessages`. Dat ging goed
zolang er één afwijzende status was. Met "verwijderd" erbij is het de vorm waarin
de tweede plek wordt vergeten — en dan kan een verwijderd account met een lopend
sessietoken nog gewoon AI gebruiken. `klantToegangProbleem()` is nu de enige die
daarover gaat.

**Het akkoord blijft geldig.** `CLAUDE.md` waarschuwt dat een gewijzigde
verwerking de toestemmingstekst meeverandert en een eerder akkoord ongeldig
maakt. Dat speelt hier niet: er wordt niets méér of anders verwerkt. De belofte
werd waargemaakt, niet veranderd. `test-toestemmingstekst.js` bewaakt de claim
over de meetdata en staat hier los van.

**Een valkuil bij het uitbreiden van `worker.js`.** `test-akkoord-heraccorderen.js`
knipt het stuk tussen de akkoordgrens en `klantPubliek` uit het bestand en voert
dat los uit. Alles wat je daartussen zet valt om op `__name is not defined`. De
nieuwe klanthelpers staan daarom bewust vóór die grens, met een waarschuwing
erbij — die tijdens het schrijven hiervan één keer is opgelopen.

### Twee sporen die er niet waren — 29-08-2026

`#31` en `#49` zijn opgelost, en ze deelden een vorm die het benoemen waard is:
**de app kon iets doen zonder dat er iets van overbleef.** Dat is niet hetzelfde
als een ontbrekende logregel. Wie een half spoor ziet, trekt er een hele
conclusie uit — en dat is precies wat er gebeurde.

**#31 — de asymmetrie was misleidend, niet onvolledig.** Een sensor uitzetten
werd gelogd, aanzetten niet. Het log van 27-08 had dertien regels "Sensor
uitgezet via dubbeltik" en nul regels over een sensor die erbij kwam. Wie dat
leest concludeert redelijkerwijs dat de selectie alleen kleiner is geworden. Bij
het nakijken van die rit was daardoor niet te beantwoorden of de vijftien
niet-bewegende sensoren uit blok 14 het gedrag van de auto waren of handmatig
aangezette PIDs die de ECU niet kent — het verschil tussen een bevinding en ruis.

De fix is niet "voeg een regel toe bij het aanzetten". Vijf gebruikershandelingen
wijzigen `activePIDs` (vinkje in het keuzescherm, dubbeltik op een tegel,
standaardset, "+ Alles" per categorie, preset), en die melden nu alle vijf via
één plek: `plSelectieMeld()` in `pidlane-pidgate.js`. Drie losse regels die
sommige van die plekken zelf schreven zijn weg, inclusief `Sensor uitgezet via
dubbeltik`.

De ontwerpkeuze die het meeste oplevert: **de melder krijgt geen lijst van wat
er zou veranderen, maar een momentopname van vóór de handeling**, en rekent het
verschil zelf uit tegen de echte `activePIDs`. Een aanroeper kán daardoor niet
iets anders melden dan wat er gebeurd is. `selectStandardSet()` telde
bijvoorbeeld hoeveel PIDs er in de standaardset zaten — maar zodra er al iets
aanstond is dat niet hetzelfde als wat erbij kwam.

**#49 — het proeftegoed hing aan het toestel.** `saldo()` in
`pidlane-credits.js` deelde `CFG.gratisStart` (25) uit zodra de
localStorage-sleutel ontbrak. App-gegevens wissen was daarmee een knop die
onbeperkt nieuwe tokens gaf. Zolang de Worker het echte saldo bijhield was dat
onschadelijk, en zo stond het ook in het issue — maar het besluit van 28-08
maakt credits het enige verdienmodel, en dan is een tweede plek die tegoed
uitdeelt het grootste gat. Bijkomend: het toestel deelde er 25 uit en
`handleKlantOnboarding` 20, twee getallen voor één begrip.

De client deelt nu niets meer uit en telt niets meer bij. Het proeftegoed komt
uitsluitend van `/klant/onboarding`, dat `KLANT_START_SALDO` bijboekt en
`StartTegoedGegeven` zet — per account precies één keer. localStorage is nog een
afschrift van het serversaldo.

**Wat daarbij het makkelijkst fout gaat, en hier expres niet fout ging:** het
gat dichten door "geen sleutel" als nul te lezen. Dan blokkeert `preflight()`
elke analyse op een nul die de client zelf verzon. `saldo()` kent daarom **drie**
toestanden — zoveel, nul, en *onbekend* — en de drie plekken die er een besluit
op nemen (de saldochip, het kostenvenster, `preflight()`) vragen
`saldoBekend()` erbij. Onbekend laat door; de Worker weigert alsnog met 402 als
het tegoed echt op is. Dat is dezelfde verdeling als bij `_boekServer()`:
afrekenen vanuit de app is een verzoek, geen controle.

**Een eerdere conclusie die herzien is.** In `vergeetKlant()` stond met nadruk
dat het wissen van de saldosleutel "de voor de hand liggende fix is en fout":
wissen leidde tot een ontbrekende sleutel, en die deelde 25 tokens uit, dus
uitloggen werd een gelduitgifteknop. Die redenering klopte binnen haar eigen
aanname — en de aanname was het probleem, niet de conclusie eruit. Nu de client
geen tegoed meer uitdeelt is wissen juist wél goed, want "onbekend" is precies
wat we na uitloggen weten. `test-inlog-sessie.js` eiste het omgekeerde en is
meegedraaid, met de oude reden erbij.

Van #49 blijft open: **promptcaching** (meten vóór bouwen — de cache werkt op
een exacte prefix en `ai_system_override` zit daarin) en de structurele kant,
**`Users` als beheerrol in plaats van klantcategorie**. Het menu-item "Mijn
account" is wel al meegenomen: `pasMenuAan()` verbergt `kbAccount` voor een
niet-klant, om dezelfde reden en in dezelfde functie als het adminblok.

### Zetten is de gevaarlijke variant, en die liep buitenom — 03-09-2026

**#93.** Bij het repareren van #82 is `bijboeken` door `metSaldoSlot()` gehaald
en is de actie `update` er bewust buiten gelaten, met een reden die opgeschreven
is en er goed uitzag: bij zetten stuurt de beheerder het eindbedrag, dus gaat er
iets mis dan ziet hij een getal dat hij zelf heeft ingetikt. Bij bijboeken rekent
de Worker, en dáár is een rekenfout onzichtbaar.

Die redenering dekt de helft. Zetten rekent niet, maar het overschrijft, en
overschrijven is even onzichtbaar als verkeerd rekenen — zie §8 voor het
mechanisme en voor wat er nu staat. Wat hier de moeite waard is, is dat dit
**dezelfde fout in dezelfde week** is: bij #82 stond er ook een gedetailleerde
waarschuwing die over het verkeerde geval ging, en die anderhalve maand bleef
staan omdat een benoemd risico voelt als een afgewogen risico. Bij #93 was het
geen waarschuwing maar een vrijstelling — "dit geval hoeft niet" — en die leest
nog dwingender, want er staat een reden bij.

**De vraag die het onderscheid had gemaakt** is niet "kan hier iets misgaan"
maar *welke botsing bedoelen we eigenlijk?* Bij #82 werd beheerder × beheerder
afgewogen terwijl beheerder × klant het geval was. Bij #93 werd "rekent de
Worker?" afgewogen terwijl "wordt er overschreven?" de vraag was. Beide keren
was het antwoord op de gestelde vraag juist.

**En er zat een tweede helft in die niet in de Worker zat.** Een slot beschermt
het schrijven, niet het besluit: de knop in `admin/admin.html` liet de beheerder
een verschil bevestigen dat op een mogelijk minuten oude lijst was uitgerekend.
Dat verschil is nu een voorwaarde (`saldoWas`) die de Worker binnen het slot
natelt — de reparatie liep dus over twee bestanden, en de Worker-helft alleen
zou de misleidende belofte hebben laten staan.

**Wat dit nog niet oplost.** Of "zetten" überhaupt moet blijven bestaan nu
`bijboeken` het veilige pad is, is niet beantwoord. Hij bestaat voor het geval
dat je een verkeerd getal moet rechttrekken; dat is zeldzaam en het is de
gevaarlijke variant. De vraag staat in #93 beschreven en is bewust niet in deze
ronde beslist.

### De tokenketen nagelopen — 02-09-2026

Aanleiding: de vraag of de openstaande tokenissues klopten. Ze klopten, maar er
lag meer omheen. Vier vondsten, en drie ervan waren in het gebruik onzichtbaar —
geen foutmelding, geen rode rand, niets.

**Een activatiecode kon verbranden.** `handleCreditsRedeem` stempelde de code
eerst af als gebruikt en keek pás daarna of er een ingelogde klant was om hem op
bij te schrijven. Was die er niet, dan kwam er `ok:true` met `saldo:null` terug:
code verbruikt, tegoed nergens. De app haakte daar sinds 29-08 zelf al op af
(`verzilver()` weigert zonder klantaccount) — maar een controle in de app is een
verzoek en geen grens. De sessiecontrole staat nu vóór de eerste schrijfactie,
en `GebruiktDoor` komt uit die sessie in plaats van uit de body, waar de
aanvrager hem zelf kon invullen.

Het commentaar erboven legde die vorm nog uit als een bewuste keuze: "werkt
BEWUST zonder account — de gratis proef en de eerste aankopen moeten drempelloos
zijn". Die keuze was met #49 vervallen; het commentaar was blijven staan. **Een
uitleg van een keuze veroudert net zo hard als de code, en leest dwingender.**

**De teller liep op de schatting.** De Worker boekt af op het echte verbruik en
stuurt het saldo terug in `X-PidLane-Saldo`; §8 hierboven beschreef sinds juli
dat `apiFetch` die uitleest. Er las niemand — nergens in `public/` stond die
header. De schatting van `boek()` is nooit precies de afboeking: bij een
mislukte PATCH ging er niets af terwijl de app wel aftrok, en bij een
onleesbaar antwoord boekte de Worker het minimum en de app een volle schatting.
`PLCredits.volgServer()` leest hem nu uit, op beide paden — na een geslaagd
antwoord en bij een 402, waar het saldo in de body staat.

**De tokenchip volgde het laadmoment (#52).** Uitgebreid beschreven in het
issue; de kern is dat `PLCredits.chip()` als publieke ingang bestond en door
niemand werd aangeroepen. `finishLogin()` en `logout()` doen dat nu. Daarbij
kwam een toestand aan het licht die niet in het issue stond: `_vrijgesteld()`
had drie takken en NIEMAND ingelogd viel er doorheen, waardoor er ook op het
loginscherm een chip stond. De regel is nu één zin — alleen een ingelogde klant
betaalt met tokens, en alleen die ziet de chip.

**En het kasboek dat niet bestaat (#83).** Zie §8. Dat is de vondst die het
patroon zichtbaar maakt: twee keer stond er een correcte beschrijving van iets
dat niet gebouwd was, en beide keren was dat genoeg om het jaren te laten
liggen.

Wat níét in díé ronde is meegenomen was **#82**, bijboeken vanuit
`admin.html` als enige saldoschrijver buiten `metSaldoSlot()` om. Dat is op
02-09-2026 in een eigen commit gerepareerd; zie §8 voor waarom de waarschuwing
die er stond de verkeerde botsing beschreef.

### Het verslag klopt weer met de meting — 02-09-2026

De vijf bevindingen uit de run van 01-09 die geen rit nodig hadden: #78, #76,
#77, #75 en #72. Vier ervan zijn dezelfde soort fout als #29, #30 en #74 — **de
app meet goed en rapporteert iets anders** — en de vijfde is de bron waaruit twee
van die rapporten putten.

**#78 zat niet in het verslag maar in de app, en het waren twee fouten.**
`_pidHealth` werd op precies twee momenten gevuld (de scan bij het verbinden, of
een bewaard voertuigprofiel) en daarna nooit meer herzien. De scan doet één
uitvraag per PID met een timeout van 1500 ms; komt daar niets uit, dan staat
`nodata` er de hele sessie — en het gaat mee het profiel in, dus de volgende
sessie ook. `autoSelectHealthyKern()` en de PID-gate draaien op dat oordeel, dus
een sensor die één keer te traag was blijft uitgegrijsd. `plHealthHerzien()` laat
zo'n oordeel nu vervallen zodra er een geldige meting binnenkomt: alleen naar
boven, alleen als de waarde dezelfde meetlat haalt als de scan, en zichtbaar in
het logboek.

Van de vier PIDs uit de run waren er echter twee helemaal niet gemist. `0101` en
`0121` werden **actief** op `nodata` gezet door de dummy-detectie in
`assessPidQuality()`: een waarde exact op het definitie-minimum in categorie
Temp/Emissie heet daar "waarschijnlijk niet aanwezig". Voor de MIL-familie is
nul juist het antwoord dat je hoopt te krijgen. Blok 14 van de testrun wist dat
al — dezelfde PIDs staan daar in `MAG_STIL`. Twee plekken in dezelfde app met
een tegenstrijdig oordeel over dezelfde PID. `PID_NUL_NORMAAL` in
`pidlane-data.js` is nu de ene plek; beide lezen hem.

**#76 was een kopie die niet meeverhuisde.** `PLBudget.zone()` in de testrun
hield een eigen versie bij van de beslissing die `PLLoad.tick()` neemt, en die
kopie stond nog op de regel van vóór 23-08 (`bezet >= bezetOp || fout >=
foutOp`). Blok 7 meldde daardoor "druk 87%" naast "tempo 100% → 100%" en "geen
enkele stap omlaag" — met de echte regel was druk 0%. `PLLoad.zoneVan()` is nu
een pure functie die `tick()` zelf gebruikt en die de testrun leent; ontbreekt
PLLoad, dan meldt blok 7 "niet te bepalen" in plaats van een nabouw.

Daar hoorde een tweede correctie bij die niet over de zones ging: de **Slotsom
van blok 7 kon twee standen niet onderscheiden**. "0 ongevraagde remmomenten"
betekende zowel "hij remde en deed dat steeds terecht" als "hij heeft nooit
geremd". Alleen de eerste zegt iets over de vraag; de tweede is een rit waarin
de meting niet heeft plaatsgevonden. #15 zou op die tweede zijn gesloten.

**#77 telde de eerste verbinding als herverbinding.** `PLRit.start()` draait bij
het laden van de app, dus de tikken vóór het verbinden zetten `vorigVerbonden`
op false. Elke sessie meldde er zo minstens één, bij 0 gaten — en de regel
eronder stuurt je bij "herverbinding zonder gat" naar de bus of de adapter. Een
vals spoor in precies de meting die #18 moet beantwoorden.

**#75 en #72 waren één probleem in twee bestanden.** "Meldingen sinds het begin
van deze run" telde `app.length` en `bt.length`: de hele ringbuffer, zonder
tijdsgrens. In de run van 01-09 meldde hij 33 app-logregels, waarvan de laatste
van 22:29:21 — de run begon om 22:32:02. Dat viel niet te repareren zonder #72,
want beide logs droegen alleen een kloktijdstring en geen epoch. Nu zetten
`log()` en `btDiag()` er `t` bij (`PIDLANE-CONTRACT.md` §6: tijden zijn epoch,
de kloktijd is voor het scherm), telt de regel vanaf `_trStart`, en meldt hij
hoeveel regels hij niet kon dateren in plaats van ze stilzwijgend weg te laten.

En de app-log kapt eerlijk af: kop (300), staart (700) en een zichtbare regel
ertussen, precies zoals de BT-log dat al deed, met de cap van 500 naar 1200. Wat
er als eerste uitrolde was juist het oudste — de opstart, de protocolkeuze, de
eerste opruimacties — en dat is het deel dat je na een lange rit wilt teruglezen.

### Drie stille fouten in de meetkant — 28-08-2026

Alle drie van dezelfde soort, en die soort is het waard om te benoemen: **de
app mat goed en rapporteerde verkeerd.** Niet "de meting deugt niet", maar "de
conclusie eronder hoort niet bij de meting". Van buitenaf niet te onderscheiden
van een echte bevinding, en daarom het duurste type dat dit project kent — het
kost vertrouwen in álle uitkomsten, niet alleen in die ene.

**De app-log kwam nooit binnen (#29).** Op drie plekken stond
`window._appLog || window.logBuffer || []`, en beide globals bestaan nergens in
`public/`. De `|| []` ving het netjes op, dus er was nooit een fout — alleen
altijd een lege lijst. Gevolgen: blok 14 zei "niets opgeruimd" terwijl de
opruimregel twee keer had gevuurd, blok 11 meldde "app-log 0 regels" naast 1183
BT-regels, en het opgeslagen rapport had nooit een APP-LOG-sectie.

Het venijn zat in het advies: *"na vijf minuten had de regel moeten kunnen
vuren; controleer of hij aanstaat"*. Dat stuurt je naar precies het onderzoek
dat je niet moet doen. Een controle die een verkeerde conclusie trékt is erger
dan een controle die zwijgt.

De echte bron is `plLokaalLog()` — die `pidlane-logboek.js` al las. Nu één
helper `_appLogRegels()`, die bij een fout **meldt** in plaats van stil nul
terug te geven.

**Blok 7 presenteerde een nulmeting als "geen verschil" (#12).** De
deel-door-nul-vangst gaf `0`, en `0` viel door `|verschil| < 15` in de tak
"vrijwel geen verschil". 0 ms tegen 144 ms werd zo `+0%`. Nulmetingen vallen nu
vóór de mediaan uit de groep; een lege groep en een mediaan van nul krijgen
allebei een eigen uitkomst.

**De prijstabel klopte niet meer (#48).** Opus stond op de tarieven van de
Opus 3-generatie, en er stond een introductieprijs voor Sonnet 5 in die niet
bestaat — met een `Date.now()`-vergelijking die op 01-09-2026 vanzelf 50% te
hoog zou gaan tellen. **Een fout die geen enkele commit veroorzaakt, en die dus
door geen enkele review gevangen wordt.** Dat is het soort dat een test
verdient die op de klok-afhankelijkheid zelf let, niet alleen op de getallen.

**De les die hier onder ligt.** Alle drie waren onzichtbaar omdat er iets
*veiligs* omheen stond: een `|| []`, een deel-door-nul-vangst, een
`typeof`-guard. Die constructies verbergen precies wat ze horen te melden.
Waar een terugval een lege of neutrale waarde oplevert, hoort een melding —
anders is het verschil tussen "niets gevonden" en "verkeerd gezocht" van buiten
niet te zien.

Drie tests in de gate, alle drie met tegenproef: `test-applog.js`,
`test-bezetting.js`, `test-modelprijs.js`.

**Nog niet bewezen:** dat blok 14 de opruimregel nu écht meldt. Dat vraagt een
rit van minstens vijf minuten waarin de regel vuurt — de fix is aantoonbaar in
de gate, maar niet in de auto. Staat als STAP 2 in CAMPAGNE van testrun 5.3.

### Capacitor 8 — 28-08-2026, en wat er onbewezen blijft

De Play Store weigert per 31-08-2026 alles onder API 36. Het API-niveau van de
app komt niet uit deze repo maar uit het Capacitor-template: `android/` wordt
elke build opnieuw gegenereerd, en Capacitor 6 brengt API 34 mee. **Daarmee is
`package.json` het bestand dat bepaalt of de Play Store de bundel aanneemt**, en
dat stond nergens opgeschreven — de workflow controleerde de permissieset hard
en het API-niveau helemaal niet.

Dat is nu omgedraaid: `PLAY_MIN_TARGET_SDK` staat als één getal in
`build-apk.yml`, de build leest `android/variables.gradle` en stopt als het
daaronder zit. **Controleren, niet injecteren** — injecteren zet het getal op
twee plekken en dan is bij de volgende verhoging niet te zien welke wint. De
tegenproef is gedraaid op de echte templates: Capacitor 6 (34) wordt rood,
Capacitor 8 (36) groen, en een eis van 37 wordt weer rood.

De reden dat deze upgrade goedkoop was, is een eigenschap die het waard is te
bewaken: **de webcode importeert Capacitor nergens.** Alles loopt via
`window.Capacitor.Plugins.<naam>`. De SPP-plugin wisselde van `@e-is` naar
`@ascentio-it` — beide registreren als `BluetoothSerial` — en daardoor hoefde er
in `public/` geen regel code mee. Een `import` zou de volgende ronde duurder
maken.

**Wat hierbij níét bewezen is, en dus open staat:**

1. ~~**De vervangende SPP-plugin is niet aan een adapter getoetst.**~~ **BEWEZEN
   op 28-08-2026, 19:08** — testrun 5.2 op de Mazda CX-5 met de OBDLink MX+
   (STN2255), Android 16, Capacitor 8:

   - `read()` geeft nog steeds `{value:…}`, aangetoond met een echte gelogde
     regel: `read() #1 → {"value":"009\r0:410C0A150D00\r…}`
   - de volledige PID-sweep: **45 gelezen, 0 geen data, 0 parserprobleem**
   - 375 busverzoeken, 1 slecht, foutgraad 0%, gemiddeld 117 ms

   Daarmee is de zwaarste onbekende van de Capacitor-upgrade weg: de fork van
   `@ascentio-it` gedraagt zich op een echte adapter identiek aan `@e-is`. De
   statische vergelijking (zelfde bestandenset, namespace, plugin-naam,
   `@CapacitorPlugin`-annotatie, alle zeven methodes) is dus bevestigd door
   gedrag en niet alleen door lezen.
2. **`@ascentio-it` is een eenmansfork.** Beter dan een pakket dat sinds
   31-12-2024 stilstaat, maar geen garantie. Valt hij stil, dan is de terugval het
   plugin-mapje als lokale Capacitor-plugin in deze repo opnemen. Nu niet doen:
   dat is onderhoudslast die pas nodig is als het zover is.
3. **Edge-to-edge — bevestigd op een echt toestel, en meteen een gat gevonden.**
   Een schermfoto van 28-08 liet zien dat de topbalk netjes onder de statusbalk
   bleef, maar het Logboek-venster niet: "Logboek", "Sluiten" en de regelteller
   lagen half achter de systeemklok. De topbalk was op 28-08 de ENIGE plek die
   was aangepakt; de app bouwt ~20 andere volschermvensters zelf op met een
   losse `<div style="position:fixed;inset:0;...">`, elk met eigen padding en
   zonder gedeelde class — dus zonder gemeenschappelijke CSS-regel die ze in
   één keer meeneemt.

   Nagelopen welke vensters écht tegen de rand liggen (geen backdrop ertussen,
   in tegenstelling tot gecentreerde dialogen en onderaan-uitschuivende vellen —
   die blijven bewust ongemoeid) en van dezelfde `--pl-sat`/`--pl-sab`-tokens
   voorzien: het Logboek, het testrunpaneel, het Veldlab-dashboard, de "diepe
   diagnose"-stappen, en in `index.html` de neon-HUD, de rittracker en de
   caravantracker. `test-schermranden.js` bewaakt dat met tegenproef: alle vijf
   teruggedraaide varianten worden rood.

   Het Logboek is ook echt gemeten (Playwright, 412px): zonder inset staat de
   kop op 12px van de rand zoals altijd; met een gesimuleerde inset van 36px
   schuift hij mee naar 48px. De overige vensters zijn broncontrole — met
   reden erbij in `test-schermranden.js` — omdat ze pas openen na app-boot
   (netwerkverzoeken, voertuigstatus) die een kale testomgeving niet nabootst.

   **Op het toestel bevestigd (28-08-2026, 19:08, testrun 5.2):** de topbalk
   krijgt 37px marge (balk 83px), en het Logboek net zo — `padding-top volgt
   --pl-sat (37px marge)`. Twee van de zeven vensters zijn daarmee op een echt
   Android 16-toestel gemeten; de andere vijf (testrunpaneel, Veldlab, diepe
   diagnose, neon-HUD, rittracker/caravantracker) staan nog op broncontrole en
   vragen nog één blik met het oog.
4. **De topbalk is in `uiL` hoger dan zijn eigen `height`-regel zegt** (47px waar
   `height:42px` staat). Oorzaak: een flexitem heeft `min-height:auto`, dus de
   balk kan niet kleiner dan zijn inhoud. Dat gedrag is ouder dan deze wijziging
   en is hier niet aangeraakt — het staat genoteerd omdat het bij het meten
   verwarring gaf en de volgende keer weer zal geven.
5. **Blok 5 vroor de hele testrun dicht — zelfgemaakt, en meteen hersteld.**
   De controle die read()'s antwoordformaat wilde bewijzen deed dat eerst met
   een eigen `conn.spp.read({address})`, los van de normale poll-lus. Die
   poll-lus in `pidlane-bt.js` leest dezelfde serial-verbinding al elke 50ms;
   een tweede, losstaande read() ernaast concurreert om dezelfde bytes, en
   bleef hangen omdat de plugin kennelijk geen tweede gelijktijdige read
   verwacht. Gevolg: de hele testrun — een lange `await`-keten — liep vast op
   die ene regel, en "Sluiten" reageerde niet meer omdat de rest van de keten
   nooit aan de beurt kwam. Gemeld als "testrun-venster komt in beeld maar
   niets werkt, ook niet scrollen".
   Fix: geen eigen read() meer. `pidlane-bt.js` logt zelf al de eerste read()
   van elk commando (`read() #1 → …`, alleen bij `pollCount===1`) naar
   `_btLog`; blok 5 leest nu die bestaande regel terug in plaats van er zelf
   nog een uit te lokken. Les: een diagnostische controle die meeleeft in de
   testrun mag nooit I/O doen op een verbinding die de app zelf ook actief
   gebruikt — lezen uit wat er al gelogd is, nooit een eigen verzoek ernaast.

### Opmaakronde 27-08 — vier schermfouten, en drie issues die al dood waren

Aanleiding waren twee screenshots van een telefoon. Wat daarop te zien was, was
op een breed scherm onzichtbaar: **een opmaakfout die alleen bij weinig ruimte
ontstaat, bewijs je niet in een browservenster.** Alle vier de fouten hieronder
zijn dan ook op 412 px nagemeten, niet met het oog beoordeeld.

1. **Het logo werd doormidden geknipt.** `.logo` is het enige krimpbare kind van
   een balk met `overflow:hidden`, dus at elk chipje dat erbij kwam een stukje
   logo op. De regel onder 480 px zette alleen de *tekst* op `font-size:0` en
   liet het icoon staan — precies het verkeerde deel. Een half logo is geen
   kleiner logo maar een weergavefout, dus verdwijnt het daar nu in zijn geheel.
   De volgorde staat er nu bij: chips (bediening) gaan vóór het logo (versiering).

2. **Het tegelraster van de rit-monitor liep het scherm uit.** `repeat(4,1fr)`
   is `minmax(auto,1fr)`: een spoor mag niet smaller worden dan zijn langste
   woord. `INLAATLUCHT` duwde het raster 19 px buiten beeld, waardoor "Verbruik
   nu" er half afviel en de tegels 103/95/98/83 px breed werden in plaats van
   even breed. Met `minmax(0,1fr)` zijn het er vier van 90 px. Dit is de enige
   van de vier die met een tegenproef is vastgelegd: met de oude regel terug
   komt de overloop meetbaar terug.

3. **De waarschuwingskop botste met de Rapport-knop.** Zelfde soort oorzaak: een
   flexkind staat op `min-width:auto` en kan niet krimpen onder zijn langste
   woord, dus liep wat niet paste het scherm uit in plaats van af te breken.
   `min-width:0` haalt die bodem weg. **Let op — deze is niet gereproduceerd.**
   Op 412 px en op 320 px, ook op tekstgrootte L, brak de kop gewoon netjes af.
   De fix is dus onderbouwd met de oorzaak en niet met een nagebouwde fout; als
   het terugkomt, is de tekstgrootte-instelling het eerste wat erbij moet.

4. **Engels in een Nederlandse app.** "Basic system check" en "Start basic
   check" zijn vertaald. De demoknop op het loginscherm blijft wél Engels: die
   tekst staat woordelijk in de Play-reviewnotitie, en wat de reviewer leest en
   wat hij ziet moet kloppen. Dat is een besluit, geen vergeten regel.

**Drie issues waren al opgelost voordat ze werden aangemaakt.** #21, #22 en #23
zijn op 27-08 uit deze lijst naar GitHub verhuisd, maar #21 en #23 bleken op
`main` al te werken — de fixes waren op 24-08 meegekomen zonder dat de lijst
werd bijgewerkt. Dat is precies het risico dat het verhuizen naar issues moest
wegnemen en dat bij de verhuizing zelf één keer is misgegaan. #22 was half
opgelost: het symptoom was weg doordat die éne modal was opgehoogd, maar de
chips stonden nog op vier verschillende hoogtes (8500/9400/9400/9450), dus er
lag niets vast en de volgende modal zou er weer onderuit duiken. Er is nu één
rangorde in `pidlane.css` (`zwevend < topbalk < modal < opslaanvenster`) met
benoemde `--z-*`-variabelen; wie een chip of modal toevoegt leest die uit in
plaats van een eigen getal te kiezen.

`test-opmerkingveld.js` is nieuw: die draait `plOpslaan()` met een nagemaakte
DOM en kijkt of de ingetikte opmerking in de Blob terechtkomt — voor tekst én,
via een nagemaakte jsPDF, voor de PDF-route. Met de fout uit #23 nagebouwd (het
veld bij het ópenen uitlezen in plaats van bij de klik) wordt hij rood. Zonder
zo'n test zegt "het werkt" hier niets: je moet het bestand openen om het te
weten, en dan is de rit voorbij.

### Uitloggen mocht geen gratis tokens gaan uitdelen (28-08)

Issue #24 meldde dat `logout()` de `pl_credits_*`-sleutels niet wist: op een
gedeeld werkplaatstoestel zag de volgende gebruiker even het saldo van de
vorige. De voor de hand liggende fix — die drie sleutels weggooien — is fout,
en dat is hier het bewaarde stuk.

`saldo()` kent bij een **ontbrekende** saldosleutel het gratis proeftegoed toe
(`CFG.gratisStart`, 25). Wie de sleutel verwijdert maakt uitloggen dus een knop
die 25 nieuwe tokens uitdeelt, zo vaak als je erop drukt. De tegenproef in
`test-inlog-sessie.js` laat dat zien: met de naïeve variant geeft `saldo()`
na het uitloggen weer 25 en staat er `"25"` in de opslag.

`vergeetKlant()` zet de sleutel daarom op **nul** in plaats van hem te
verwijderen, en laat twee sleutels met opzet staan: `pl_credits_init` (de
vastlegging dát dit toestel zijn proeftegoed al kreeg — die moet een uitlogactie
juist overleven) en `pl_credits_kalib` (tekens-per-token van het AI-model, een
eigenschap van het model en niet van de klant).

Algemener: **"wis alles wat van de vorige gebruiker was" botst hier met "onthoud
wat dit toestel al gehad heeft".** Bij elke volgende schoonmaakactie is dat de
vraag die eerst beantwoord moet worden.

### Betaallinks uit de code (28-08) — en waarom dat geen sleutelkwestie was

De Tikkie-links stonden hardcoded in `pidlane-klant.js` (#24). Ze staan nu in de
Config-tabel en komen via `/api/config` binnen; `admin.html` beheert ze.

**De reden is niet geheimhouding.** Een Tikkie-link is geen sleutel: wie hem
heeft kan betalen, niet incasseren. Hij hoort ook gewoon bij klanten terecht te
komen. De winst zit ergens anders — een link in de code kun je niet wisselen
zonder een deploy, en dat is precies wat je wél wilt kunnen op het moment dat er
een verkeerde rondgaat. Wie dit als "secret lekt" leest, verplaatst hem naar een
env-var en denkt klaar te zijn; dan is de beheerbaarheid er nog steeds niet.

**Wat de verplaatsing wél binnenhaalt is een nieuw risico**, en dat is het stuk
om te onthouden. De waarde stond eerst in code die door de gate kwam; nu komt hij
uit een tabel die je vanuit een webpagina vult, en hij belandt in een `href`. Zet
daar iemand `javascript:…` neer, dan voert een klik op de koopknop dat uit.
`_esc()` dekt dat niet af: die ontsnapt HTML, niet het schema van een URL.

Daarom `_betaallink()`, met een toets op `https://tikkie.me/`. Dat is een
veiligheidsgrens en geen invoercontrole, dus staat hij in `test-betaallinks.js`
met twaalf varianten die geweigerd moeten worden — inclusief
`javascript:alert(1)//https://tikkie.me/`, dat door een naïeve `/tikkie\.me/`
gewoon heen komt. De tegenproef rekt de toets op en laat zien dat de test dan
rood wordt.

**Algemener: een waarde die van code naar configuratie verhuist, verhuist ook van
"door de gate" naar "door wie schrijfrechten heeft".** Bij elke volgende
verplaatsing is de vraag dus niet alleen waar de waarde staat, maar wat er
gebeurt als iemand er iets anders neerzet dan bedoeld.

**Blijft open:** de oude links staan in de git-geschiedenis en gaan daar niet
meer uit. Alleen een nieuwe Tikkie aanmaken haalt ze echt uit omloop. Voor een
betaallink is dat een afweging, geen noodzaak.

### Werkregel uit de mislukte rit van 26-08

Er is 27 minuten gereden en er is niets opgenomen: het toestel draaide testrun
4.8, waarin blok 14 nog niet bestond. **Kijk vóór het wegrijden naar het
versienummer in de kop van de testrun**, niet alleen naar blok 5 — blok 5 kan
niet melden dat een blok ontbreekt dat in die build nog niet bestaat.

### Ouder dan twee weken — naar het archief

Alles wat hierboven stond en gedateerd is op of vóór 19-08-2026 staat sinds
02-09-2026 in `PIDLANE-ARCHIEF.md`: "De blijvende lijst", de ELM-poort van
15-08 en de ronde van 31-07. Die uitleg is niet weggegooid — hij is verplaatst
naar een bestand dat je gericht doorzoekt in plaats van standaard laadt.

**De regel die daarbij hoort:** een bevinding die is afgehandeld én ouder is
dan twee weken, gaat naar het archief. `PIDLANE-WERK.md` groeide tot 40 KB
omdat die regel er niet was, en §11 was hem aan het overdoen — 77 KB, waarvan
de helft verslag van ritten die al afgehandeld waren.

---

## 02-08-2026 — Uit PIDLANE.md §17 en §18 (verplaatst 16-10-2026)

### 17. Twee losse fixes uit de log van 02-08-2026

Kleine ronde, twee onafhankelijke ingrepen. De sessie zelf was schoon: foutPct
0, geen UITVAL, geen seriële fouten. Wat er wél in stond:

**Fix 4 uit §16 is bevestigd op echte data.** Om 08:37:17 staat de nieuwe
logregel `Pollbudget stapsgewijs verhoogd naar 18% (bezet 65%, fout 0%, 98ms)`
en de bundel van 08:38:13 geeft mult 4,74 bij bezetting 76%. Dat is 0,82 in
56 s = 28 ticks x 0,03, precies de ontworpen stap. Het plantmodel uit
`test-plload.js` klopt ook: 65 x 5,56 = 361 en 76 x 4,74 = 360, dus bezetting
is inderdaad omgekeerd evenredig met mult. Verwacht eindpunt op deze auto:
mult ~4,2 bij `bezetOp`, tempo ~24%.

### De ruw-stationair-test had geen gasklep-poort

`fase='stationair'` wordt in `pidlane-monitor.js` gezet zodra `spd<3 &&
rpm>300`. Geen gasklepcontrole, dus stilstaan en gas geven telt als stationair.
Op 02-08 om 08:29:05 gaf dat `toerental schommelt 547 rpm (50%
richtingswisselingen)` terwijl er simpelweg getoerd werd; een echt ruw
stationair zit eerder op 60-150 rpm.

Buurman `STAT_MAP` had de poort al (`if(c.val('0111')>10) return null`). Hij
stond alleen niet op deze deur — hetzelfde patroon als §15 en §16.

STAT_RPM kijkt nu over het héle venster van 5 s naar 0111, niet naar één
monster: na een gasstoot is de klep alweer dicht terwijl de naschommeling nog
in het venster zit. `0111` staat in `pids`, dus de data-poort van de runner
slaat de test over op een voertuig zonder gaskleppositie. Geen bewijs, geen
oordeel.

### PID_LET_OP — opvallend is niet hetzelfde als onmogelijk

`PID_HARD_LIMITS` is een WEGGOOI-filter: buiten bereik betekent dat
`validateAndSmooth()` null teruggeeft en het monster verdwijnt. Voor
ontstekingstiming stond daar een aanname in plaats van natuurkunde: ondergrens
-15 graden, terwijl SAE J1979 voor PID 0E -64..+63,5 definieert (A/2 - 64). Op
een SkyActiv-G met 13:1 compressie is fors terugregelen normaal, dus -17,5 en
-19 werden weggegooid.

Het gevaar zat in de eenzijdigheid: alleen de terugregelkant verdween, dus een
gemiddelde zag er beter uit dan de motor draaide, en juist een klopprobleem
werd onzichtbaar gemaakt door het filter dat de datakwaliteit moest bewaken.

**Nu:** `010E` staat op het SAE-bereik. De oude grenzen zijn verhuisd naar
`window.PID_LET_OP` in `pidlane-data.js`, een SIGNAAL-tabel in plaats van een
filter. Laag 1b in `validateAndSmooth()` logt zulke waarden hooguit eens per
30 s, telt ze in `window._pidLetOp` (aantal + uiterste), en laat de meting
gewoon door. Geen `markOutlier`, geen `return null`.

**Kandidaat voor een volgende ronde, bewust niet meegenomen:** `0106`/`0107`
staan op +/-30% terwijl SAE -100..+99,2% toestaat. Zelfde patroon, maar er is
geen bewijs uit de logs. Eerst meten, dan verbouwen.

### Tests

`test-statrpm-letop.js` (24 toetsen) dekt beide. Knippaden: de STAT_RPM-helft
laadt `pidlane-watchers.js` in een `vm` en pakt
`PLWatch.tests.find(t => t.id === 'STAT_RPM')`. De let-op-helft knipt uit
`pidlane-datalog.js` vanaf `const FILTERED_PIDS=new Set([` tot de functie ná
`validateAndSmooth`, en haalt de grenzen uit `pidlane-data.js` tussen
`window.PID_HARD_LIMITS` en `// -- MODELS`. Verplaats je die ankers, verplaats
dan ook de test.

Alle zeven tests groen: pidgate, herijking, meetpoort, ritpauze, busgate,
plload, statrpm-letop.


---

### 18. Kern-dekking in het rapport (02-08-2026) — en wat bewust NIET gedaan is

### Het echte probleem is groter dan deze fix

De meetfase-poort uit §16 vraagt om genoeg data, niet om de JUISTE data. Twee
gaten, allebei bevestigd in de log van 02-08:

1. **Geen registratiefase.** `ensurePIDListActive()` wacht maximaal 5 s en dan
   alleen op PIDs met `pidPollInterval <= 1000`, met in het commentaar dat trage
   sensoren "vanzelf binnendruppelen tijdens de analyse". Om 08:31:16 werden 12
   sensoren aangezet, om 08:31:20 ging het AI-verzoek de deur uit. Vier
   seconden. Van de 30 PIDs vielen er 8 binnen de wachtgrens; de 13 op 3318 ms
   kregen hooguit 1 monster, de 9 op 33-199 s kregen er nul.

2. **`plMeetStatus()` meet de verkeerde grootheid.** `maxN` is het MAXIMUM
   aantal monsters over alle sensoren, dus één PID die al tien minuten meeloopt
   haalt de eis in zijn eentje. En `dekking` telt over `activePIDs`, niet over
   wat de analyse nodig heeft.

**De volledige oplossing is een drie-fasenpoort** (aanzetten -> testen ->
registreren -> pas dan analyse), met de eis per kern-PID in plaats van via
`maxN`. Dat raakt `ensurePIDListActive()`, en daar komen caravan, grafiek,
koopcheck, rit, totaalcheck, remote en datalog alle zeven binnen. Bewust
uitgesteld: te groot om vlak voor 3000 km vakantie in te bouwen zonder
onderweg te kunnen testen.

Uitgerekend voor als die ronde komt, met de echte intervallen van 02-08
(mult 4,74). Eis "3 monsters van elke kern-PID": basis/totaal/rit/emissie/accu
~300 s, brandstof ~600 s. Onwerkbaar. Eis gesplitst naar de AARD van de sensor
(dynamisch = reeks, traag = één waarde) maakt de traagste dynamische kern-PID
maatgevend: 10 x 3318 ms = ~33 s. Dat is de route.

De traag-lijst hoeft niet nieuw: `FILTERED_PIDS` in `pidlane-datalog.js` is
precies die set. En de kern/aanvullend-splitsing bestaat ook al —
`BASIS_PIDS + ANALYSE_PIDS[profiel]` is de kern, de categorie-extra's uit
`relevantSupportedPIDs()` zijn aanvulling.

Open besluiten voor die ronde: maximale wachttijd (voorstel 45 s met verleng-
knop), blokkeren onder 60% kern of alleen melden, en of bestaande historie de
registratiefase mag overslaan.

### Wat nu wél gebeurd is: melden zonder te blokkeren

`analysisPidData()` filtert kern-sensoren die niets leveren stilzwijgend weg,
waarna het rapport leest als compleet. Op de CX-5 miste profiel `brandstof`
vier kern-PIDs (0110, 0124, 0144, 015E) en had `accu` er één dood (0146) en
één afwezig (015B) — nergens zichtbaar.

`plKernDekking(profiel)` in `pidlane-fuel.js` telt nu per kern-PID hoeveel
monsters er zijn, met de eis afhankelijk van de aard: `FILTERED_PIDS` -> 1
geldige waarde, de rest -> `KERN_REEKS_MIN` (10). Uitkomst gaat in
`plMeetPromptBlok()`:

- hoeveel kernsensoren voldoende gemeten zijn;
- welke te weinig monsters hebben, met aantal, plus de instructie ze hooguit
  als momentopname te gebruiken;
- welke GEVRAAGD MAAR NIETS GELEVERD hebben, met de instructie daar geen
  uitspraken over te doen, ook niet impliciet;
- onder 60% bruikbare kern: "indicatie, geen diagnose".

Dit blokkeert niets, zet niets aan en verandert geen enkele poort. Het profiel
komt uit `window._laatstProfiel`, gezet in `relevantSupportedPIDs()` —
één regel, puur een notitie.

Let op de robuustheid: de kernlijst leest `BASIS_PIDS` en `ANALYSE_PIDS`
zowel kaal als via `window`. De eerste versie las alleen `window.BASIS_PIDS`,
en toen de test dat niet zette meldde het blok doodleuk "alles voldoende
gemeten" terwijl de hele basisset ontbrak. Precies het soort stille
half-antwoord dat dit blok moet uitbannen; vandaar beide.

Onbekend of ontbrekend profiel -> `null` -> geen kern-blok, de rest van
`plMeetPromptBlok()` blijft gewoon staan.

### Tests

`test-kerndekking.js` (20 toetsen), knippad `const KERN_REEKS_MIN` tot
`async function runQuickAI`. Alle acht tests groen: pidgate, herijking,
meetpoort, ritpauze, busgate, plload, statrpm-letop, kerndekking.

---
