# CHANGELOG.md — bouw-changelog van index.html

> Verplaatst hierheen op 28-08-2026 (op verzoek) uit het HTML-commentaar
> bovenaan `public/index.html`. Reden: dat bestand groeide bij elke oplevering
> met een nieuw blok, en `.github/workflows/build-apk.yml` triggert op elke
> wijziging aan `public/index.html` — dus een veranderde changelog-tekst
> startte een Android-build zonder dat er iets aan de app veranderde.
>
> Nieuwste boven, zoals het al was. Bijwerken hoort nog steeds bij elke
> oplevering (zie CLAUDE.md), alleen voortaan hier.

 ═════════════════════════════════════════════════════
 01-01-2027 — De AI wacht op een Vgate, en de firmware is te zien
 ═════════════════════════════════════════════════════
   • Rustige stand: de AI-analyse komt pas vrij als elke gekozen sensor drie keer gemeten is (een trage één keer). Komt er
     een niet, dan na hoogstens een minuut, met de naam van de sensor erbij
   • AI Datalog duurt met een Vgate 20 tot 60 seconden, zodat elke sensor drie keer langskomt
   • Tijdens AI Datalog en het verzamelen voor de AI krijgen toerental en snelheid geen dubbele beurt
   • Bij het verbinden vraagt PidLane een Vgate om zijn firmware (VTVERS); die staat in het adapterpaneel en het logboek

 ═════════════════════════════════════════════════════
 01-01-2027 — Visueel loopt vlotter met een Vgate
 ═════════════════════════════════════════════════════
   • Rustige stand: staat Slim visueel (ook Hyperlane) in beeld, dan gaan toerental en snelheid twee keer per ronde mee.
     Nog steeds hoogstens zes vragen, dus de adapter krijgt het niet drukker; de andere sensoren komen minder vaak langs
   • Niet tijdens opnemen, waakronde, caravan-modus of proefrit, en niet in andere schermen

 ═════════════════════════════════════════════════════
 31-12-2026 — De rustige stand: PidLane past zich aan een Vgate aan
 ═════════════════════════════════════════════════════
   • Een Vgate krijgt vanzelf de rustige stand, in de app en in de browser (ook Bluefy op iPhone): één sensor per vraag,
     hoogstens zes per ronde, dan 250 ms rust. De schakelaar Basisstand heet nu Rustige stand: Automatisch, Aan of Uit
   • Verbinden gaat zonder sensorcheck, snelheidsmeting, adapterkeuring en fabrikantcodes
   • Na CAN ERROR even rust, het protocol opnieuw openen en één keer opnieuw vragen, ook bij foutcodes
   • Een fout van de adapter telt niet als uitval van een sensor; meldingen wachten tot alle waarden ververst zijn
   • Een stille adapter geeft bij foutcodes "niet gelezen" in plaats van "alles in orde"
   • De AI hoort wat deze adapter levert, wat niet, en dat zijn fouten geen bewijs voor een defect zijn

 ═════════════════════════════════════════════════════
 31-12-2026 — Een stille testbrowser houdt de tests niet meer vast
 ═════════════════════════════════════════════════════
   • Browserproeven stoppen als Chromium 2 minuten niet antwoordt of crasht, met exit 75: niet gemeten
   • Een test die rood wordt of wordt afgebroken laat geen Chromium meer draaien
   • De tegenproef doet zo'n proef één keer over; twee keer stil is rood en telt nooit als gevangen fout. Aan de app verandert niets

 ═════════════════════════════════════════════════════
 31-12-2026 — Wisselen tussen Android-Vlink en IOS-Vlink
 ═════════════════════════════════════════════════════
   • De verbinding heeft op Android een schakelaar Bluetooth-ingang: Automatisch, Android-Vlink of IOS-Vlink. Wisselen verbindt opnieuw
   • Gewone Bluetooth kiest nooit meer IOS-Vlink: dat kostte 12 s en gaf waarschijnlijk een pincodevraag
   • CAN ERROR wordt nu ook via gewone Bluetooth geteld, apart, zodat de twee ingangen te vergelijken zijn
   • Via BLE toont de app de naam van deze adapter; tot nu stond er de vorige, bijvoorbeeld OBDLink MX+
   • Vast gekozen maar niet gevonden: het verbindscherm heeft een knop om weer automatisch te zoeken

 ═════════════════════════════════════════════════════
 31-12-2026 — Een adapter die stilvalt, herstelt PidLane zelf
 ═════════════════════════════════════════════════════
   • Zwijgt de auto terwijl de accuspanning 13,2 V of meer is, dan heet dat geen contact uit meer: de app vraagt opnieuw,
     zet het protocol opnieuw op en verbindt als laatste helemaal opnieuw (dat laatste alleen in de app)
   • Een losse CAN ERROR wordt één keer opnieuw gevraagd; de teller in De verbinding laat zien hoe vaak dat hielp
   • Valt de adapter stil tijdens de sensorcheck, dan worden sensoren niet meer afgekeurd: de check wacht en begint opnieuw
   • Dat herstel vraagt niet nog eens om het kenteken als je eerder Later koos

 ═════════════════════════════════════════════════════
 31-12-2026 — Basisstand voor BLE-adapters (proef)
 ═════════════════════════════════════════════════════
   • De verbinding heeft een schakelaar Basisstand: ATZ, vast 200 ms, één standaardsensor per vraag, 50 ms pauze,
     geen fabrikantcodes, bandenspanning of bijsturing. Standaard uit; geldt vanaf de volgende verbinding, alleen BLE
   • Per stand telt de app de vragen en CAN ERROR's: in De verbinding, elke minuut in het logboek, en in het ritverslag
   • In de basisstand leest de app eerst welke kanalen de adapter heeft; 18F0 gaat dan voor

 ═════════════════════════════════════════════════════
 31-12-2026 — In de browser toont De verbinding de adapter die echt verbonden is
 ═════════════════════════════════════════════════════
   • Een Vgate via Bluetooth heette daar OBDLink MX+, de vaste adapter uit het account; in de log ook
   • Het AI-advies over de verbinding kreeg altijd "OBDLink MX+ (STN-chip)" mee; nu de echte adapter en chip
   • Adapter zonder naam heet OBD2-adapter; koppelstappen gelden ook voor computer; de iPhone-uitleg noemt de Vgate iCar Pro BLE

 ═════════════════════════════════════════════════════
 30-12-2026 — Röntgen: cilinders die uitgaan bij rustig rijden
 ═════════════════════════════════════════════════════
   • Nieuwe keuze bij Mijn voertuigen: kan de motor cilinders uitzetten? Met een hint bij blokken die dat kennen
   • Bij warm en rustig rijden doven die cilinders en staat er "Rijdt waarschijnlijk op 2 cilinders"; het is een schatting

 ═════════════════════════════════════════════════════
 30-12-2026 — Röntgen: inlaatdruk, brandstofdruk en de uitlaat met katalysator
 ═════════════════════════════════════════════════════
   • Kleiner blok, met een brandstofrail en verstuivers die meespuiten, en een uitlaat met een gloeiende katalysator
   • Nieuwe getallen: inlaatdruk, brandstofdruk, katalysator, en O₂ voor en na de kat, voor zover je auto ze geeft

 ═════════════════════════════════════════════════════
 30-12-2026 — Tests op GitHub: een vastloper wordt vanzelf rood
 ═════════════════════════════════════════════════════
   • Elke taak heeft een tijdslimiet van 5 tot 20 minuten; zonder grens hing een run vijftig minuten

 ═════════════════════════════════════════════════════
 30-12-2026 — Nieuwe weergave Röntgen: je motor van binnen, live in 3D
 ═════════════════════════════════════════════════════
   • Zuigers, krukas, nokkenassen en kleppen draaien mee met je toerental; het vuur volgt de belasting en gaat uit als er geen brandstof in gaat
   • Koelwater en olie kleuren met hun temperatuur; een foutcode voor overslaan of een injector kleurt die cilinder rood
   • Met jouw aantal cilinders uit het RDW, op een rij, in V of als boxer

 ═════════════════════════════════════════════════════
 30-12-2026 — Weergave Vermogen alleen nog bij een hybride of EV
 ═════════════════════════════════════════════════════
   • Benzine en diesel vegen langs zes weergaven; wie Vermogen had staan, komt na een herstart uit op Basis

 ═════════════════════════════════════════════════════
 30-12-2026 — Kaartvak voor Google Maps, ook in Rust en Analoog
 ═════════════════════════════════════════════════════
   • Staand op het volle scherm houden Rust en Analoog een plek vrij voor het Maps-venster, met dezelfde knop als in Basis
   • Analoog zet zijn vier kleine meters naast de kaart; met een caravan wordt het trekpaneel een strook

 ═════════════════════════════════════════════════════
 30-12-2026 — Ritlandschap opnieuw getekend, met rijadvies voor de caravan
 ═════════════════════════════════════════════════════
   • De weg die je net reed is een lint van licht op de achtergrond van Hyperlane; zon, bergen en autootje zijn weg
   • Eén kleurbetekenis: blauw zuinig, wit gemiddeld, oranje duur, grijs niet gemeten
   • De helling staat groot in het midden, zonder telefoon in de houder het verbruik; Klimmen, Vlak en Dalen zijn drie balken
   • Rijsituatie caravan of beladen: het schakeladvies of de coachtip staat onder de helling, met een strook onderin; met een caravan staat je limiet bij de snelheid

 ═════════════════════════════════════════════════════
 30-12-2026 — Visueel: Analoog, Vermogen, Ritlandschap en Rust
 ═════════════════════════════════════════════════════
   • Analoog: een sportmeter met naald, overdag met een witte ring en na zonsondergang donker
   • Vermogen: één ring voor wat je vraagt, groen bij gas los of terugwinnen. Een hybride of EV opent hier
   • Ritlandschap: de weg van je laatste kilometers, gemeten met de telefoon in de houder en gekleurd naar verbruik, met wat klimmen, vlak en dalen kosten. Helling, kanteling en G-kracht uit Telemetrie zitten erin
   • Rust: alleen de snelheid, tot er iets is
   • Temperatuur, Emissie, Verbruik, Motor en Telemetrie staan niet meer in het rondje. Wie er een gekozen had, komt op de opvolger uit

 ═════════════════════════════════════════════════════
 29-12-2026 — Live: wisselen van weergave op een laptop
 ═════════════════════════════════════════════════════
   • Visueel en Slim wisselen nu ook door te slepen met de muis of met ← en →
   • De tip over vegen zegt dat op een toestel met muis

 ═════════════════════════════════════════════════════
 29-12-2026 — Een weigering van de auto is geen meetwaarde meer (#820)
 ═════════════════════════════════════════════════════
   • Weigerde de auto een losse vraag, dan toonde de app een verzonnen waarde (koelwater −23 °C bij een warme motor). Nu telt dat als geen meting
   • Zo'n weigering rekt de wachttijd van de adapter niet op

 ═════════════════════════════════════════════════════
 29-12-2026 — Vgate: tweede Bluetooth-kanaal (18F0)
 ═════════════════════════════════════════════════════
   • Een Vgate iCar Pro met dienst 18F0 verbindt nu ook, in de app en in de browser
   • Een adapter met een onbekend kanaal krijgt een eigen melding in plaats van "geen adapter gekozen"

 ═════════════════════════════════════════════════════
 29-12-2026 — PidLane in de browser: COM-poort of Bluetooth, en uitleg voor iPhone
 ═════════════════════════════════════════════════════
   • Chrome en Edge op Windows: de app vraagt één keer of de adapter via Bluetooth (BLE) of een COM-poort zit, en onthoudt wat werkte
   • Lijst weggeklikt? Dan komt de keuze terug in plaats van niets
   • iPhone/iPad: Safari en Chrome kunnen geen Bluetooth; de app zegt nu welke browser en adapter wel werken
   • Fouten van de browser in gewone taal; valt de verbinding weg, dan zegt de app dat
   • iPhone/iPad: bestanden opslaan gaat via het deelvenster
   • De Android-app verandert niet

 ═════════════════════════════════════════════════════
 29-12-2026 — Een oude sensorronde verstoort de nieuwe verbinding niet meer (#815)
 ═════════════════════════════════════════════════════
   • Valt de verbinding weg tijdens het klaarzetten, dan stopt die ronde en zegt de app dat
   • Verbreken tijdens het verbinden sluit ook de verbindstrook
   • Een gezondheidscheck die halverwege de verbinding verliest keurt geen sensoren meer af

 ═════════════════════════════════════════════════════
 29-12-2026 — Opnieuw verbinden in de browser geeft geen dubbele antwoorden meer
 ═════════════════════════════════════════════════════
   • BLE via de browser: Verbreken laat de adapter nu echt los
   • Na opnieuw verbinden kwam elk antwoord dubbel binnen: verkeerd protocol en sensoren die niet bestaan. Dat is weg

 ═════════════════════════════════════════════════════
 29-12-2026 — BLE-adapters verbinden
 ═════════════════════════════════════════════════════
   • In de app werd een BLE-adapter nooit gevonden: de Bluetooth-plugin kreeg de vraag in de verkeerde vorm. Nu wel
   • Vgate iCar Pro en vLinker: hun eigen BLE-kanaal ging nooit open door een verkeerd nummer; dat klopt nu
   • In een browser zonder de nieuwere schrijffunctie stond er "verbonden" terwijl er niets verstuurd werd
   • Een oudere auto die langer dan 4 s naar zijn protocol zoekt, wordt via BLE niet meer halverwege afgebroken

 ═════════════════════════════════════════════════════
 28-12-2026 — Kaartvak: een vaste plek voor Google Maps op het volle scherm
 ═════════════════════════════════════════════════════
   • Visueel, volledig scherm, staand: de routeknop naast het kruisje maakt onderin een kader vrij waar het zwevende Maps-venster in past
   • De ring vult de hele breedte erboven; naast de kaart staan je eigen vak, de banden en de rit (km, rijtijd, gemiddelde, verbruik), met de lampjes erboven
   • Kant en grootte van het kader zijn te wisselen en worden onthouden; tips blijven weg zolang het er staat

 ═════════════════════════════════════════════════════
 28-12-2026 — Recorder en Let op zweven niet meer over Home
 ═════════════════════════════════════════════════════
   • Een opname is een rode stip op de statusknop bovenin; tijd en aantal regels staan in het statusvenster, met één tik naar de opname (#811)
   • Let op zonder melding staat alleen in het statusvenster; meldt hij iets, dan komt de pil rechtsonder

 ═════════════════════════════════════════════════════
 28-12-2026 — Geen witte Mazda meer bij andere auto's
 ═════════════════════════════════════════════════════
   • De ingebouwde foto van een witte CX-5 is weg: Home en Mijn voertuigen tonen alleen een foto die je zelf koos, anders de lege weg (#812)

 ═════════════════════════════════════════════════════
 28-12-2026 — Data verzamelen telt het rijden mee, één AI-melding, dossierstip klopt
 ═════════════════════════════════════════════════════
   • Data verzamelen: hoort er rijden bij, dan is stilstaand meten hoogstens 50% en het rijden de andere helft
   • AI analyseert: de balk onderaan komt alleen nog als de grote ring niet in beeld is, en het landschap wordt niet meer afgekapt
   • Auto-dossier: onderhoud op uit, elektrisch rijden en een gekoppelde auto houden de stip niet meer op oranje; het zegt erbij wat nog leeg is

 ═════════════════════════════════════════════════════
 28-12-2026 — Overzicht voor iedereen, en woorden passen weer in hun knop
 ═════════════════════════════════════════════════════
   • Overzicht en Compact/Ruim staan er nu ook zonder garagemodus of het niveau Kenner
   • Live: bij vier weergaven staat het icoon boven het woord, zodat Overzicht en Visueel niet meer worden afgekapt
   • Visueel: Let op tijdens het rijden past weer in zijn knop
   • Bij grote letters raakt het toerental de ring niet meer

 ═════════════════════════════════════════════════════
 27-12-2026 — Versie 3.7.0, Capacitor 8.5.3
 ═════════════════════════════════════════════════════
   • De Android-schil gaat naar Capacitor 8.5.3, dat een ernstig lek dicht (#805)
   • Nieuwe Store-beelden en releasetekst voor 3.7

 ═════════════════════════════════════════════════════
 27-12-2026 — Overzicht en Slim in de nieuwe stijl
 ═════════════════════════════════════════════════════
   • Overzicht opent met een ring die zegt of alles goed is, met snelheid en toeren ernaast
   • Naar beneden geschoven blijft er een smalle balk met hetzelfde oordeel staan
   • Slim heeft een ring in de kleur van de dia en een stip per pagina; de brede stip telt af
   • Compact en Ruim staan onder Sensoren

 ═════════════════════════════════════════════════════
 27-12-2026 — Live zonder emoji en met komma's, en een wisknop bij Privacy
 ═════════════════════════════════════════════════════
   • Overzicht, Slim en de knoppen onder de meter gebruiken lijniconen
   • Getallen in Live met een komma, net als bij Visueel
   • Privacy: de beloofde knop Alles wissen staat er nu ook

 ═════════════════════════════════════════════════════
 27-12-2026 — Tips over gebaren, en kleine verbeteringen in Live
 ═════════════════════════════════════════════════════
   • Nieuw: tips op het scherm waar ze gelden (vegen, tikken op een getal, telefoon draaien bij Hyperlane en zes andere), één tegelijk en nooit tijdens het rijden
   • Wie het gebaar doet ziet die tip niet meer; Geen tips meer zet alles uit, de handleiding zet ze weer aan
   • De melding na het vegen zegt het hoeveelste dashboard dit is
   • Slim en Visueel vullen samen de rij, met lijniconen in plaats van emoji
   • Een lange sensornaam breekt af in plaats van over het stipje te lopen; 1 sensor in plaats van 1 sensoren

 ═════════════════════════════════════════════════════
 27-12-2026 — Liggend: niets meer onder de Android-knoppen
 ═════════════════════════════════════════════════════
   • De bovenbalk, de onderbalk, de vensters en Visueel op volscherm houden de zijkant vrij
   • De teller staat liggend op het icoon in plaats van midden in het woord Rapporten
   • Nieuwe proef bproef-zijkant.js

 ═════════════════════════════════════════════════════
 26-12-2026 — Statusvenster en intro
 ═════════════════════════════════════════════════════
   • Het venster onder de naam van je auto heeft de stijl van Meer: bovenaan het oordeel, daaronder vijf regels
   • Achtergrond noemt wat er loopt; Let op dat stil meekijkt geeft geen getal meer op de knop
   • Intro: het logo zweeft los boven de weg, zonder zwarte tegel

 ═════════════════════════════════════════════════════
 26-12-2026 — Vier momenten die opvallen
 ═════════════════════════════════════════════════════
   • Verbonden: de auto op Home komt tot leven, met licht over de weg en tellers die oplopen
   • Uitslag: de ring van de Check en van een AI-rapport loopt vol
   • Meter: de naald zwaait één keer uit na het verbinden, niet als je al rijdt
   • Ritrapport: opent met een ring per fase; het rapport stond tot nu toe achter Home
   • Minder beweging ingesteld? Dan staat alles meteen stil

 ═════════════════════════════════════════════════════
 26-12-2026 — Rit starten en Opnemen
 ═════════════════════════════════════════════════════
   • Rit starten stelt één vraag: trek je iets? Gewoon rijden, met caravan of aanhanger, of zuiniger rijden
   • Verbruik heeft één ingang, Zuiniger rijden
   • De PID-recorder en de Bulk-recorder zitten samen in Opnemen: gekozen sensoren of alle sensoren

 ═════════════════════════════════════════════════════
 26-12-2026 — Let op tijdens het rijden
 ═════════════════════════════════════════════════════
   • De Rit-monitor heet nu Let op tijdens het rijden en kijkt vanzelf mee, vanaf een minuut na het verbinden
   • Je ziet hem pas als er iets is; uitzetten onthoudt de app
   • Ritvraag 800-letop houdt bij of hij in gewone ritten loze meldingen geeft

 ═════════════════════════════════════════════════════
 26-12-2026 — Er is iets mis: één knop
 ═════════════════════════════════════════════════════
   • Zoek de oorzaak (voorheen Volledig onderzoek) is het ene antwoord op een klacht; de losse analyses staan er vanaf Kenner onder
   • Welk onderdeel?, Vraag de AI om uitleg en, als het probleem komt en gaat, Vang het met een opname staan nu bij de uitslag
   • Er is nog één brede controle: bij een groene check, bij Ik merk niets bijzonders en in Rapporten dezelfde
   • Sensoren controleren hoort bij de garagemodus

 ═════════════════════════════════════════════════════
 26-12-2026 — Wat je ziet past bij je niveau
 ═════════════════════════════════════════════════════
   • Bestuurder: Live toont Slim en Visueel; kopen of verkopen in plaats van vijf rollen; Logboek, Ik ben de expert, Rapport aanvragen en Eigen metingen horen bij de garagemodus
   • Kenner: ook Overzicht, Grafiek, Opnemen, de bulk-recorder en het tabblad Sensoren
   • Wat loopt blijft op elk niveau zichtbaar. RR heet nu Eigen meting, de Wintercheck staat er alleen in de winter, de EV-check niet bij een auto zonder stekker of hybride
   • Verbonden staat Lampje brandt? op Home

 ═════════════════════════════════════════════════════
 26-12-2026 — Favorieten weg
 ═════════════════════════════════════════════════════
   • De sterren op de kaarten, de knop en het venster Favorieten zijn weg: Snel naar op Home doet hetzelfde en past zich ook aan

 ═════════════════════════════════════════════════════
 26-12-2026 — Eén niveau voor de hele app
 ═════════════════════════════════════════════════════
   • Bestuurder, Kenner of Garage kies je bij Startscherm aanpassen; het geldt nu in de hele app en niet alleen op Home
   • Garage kiezen zet de garagemodus aan, een ander niveau zet hem weer uit

 ═════════════════════════════════════════════════════
 26-12-2026 — Eén functie, één naam
 ═════════════════════════════════════════════════════
   • Rit-analyse, Rijtest, Proefrit Analyse, Meetrit en Snelle Technische Check heten overal Proefrit
   • Accu en laadsysteem opent vanuit het wizardplan nu ook de accutest; een EV of hybride houdt zijn eigen accucheck
   • Rapporten: "Brede controle zonder klacht" heet Volledig onderzoek zonder klacht, want dat is het
   • De demo heet overal Probeer demo

 ═════════════════════════════════════════════════════
 26-12-2026 — Tests sneller en eerlijker, en twee randjes in Live
 ═════════════════════════════════════════════════════
   • Browserproeven gebruiken de echte letters van de app en draaien in vier delen naast elkaar
   • Na een reparatie draait de tegenproef alleen wat sinds de laatste groene ronde veranderde
   • Slim: de dia over het mengsel valt met de langste uitleg niet meer achter de menubalk
   • Hyperlane liggend: de schakellampjes staan vrij van de lampjesbalk

 ═════════════════════════════════════════════════════
 26-12-2026 — Nieuw uiterlijk, stap 35: de OBD-pagina: knoppen boven de Android-balk
 ═════════════════════════════════════════════════════
   • De knoppenbalk onderaan plakte achter de Android-knoppen en was pas te bedienen als je helemaal naar beneden schoof. Hij blijft er nu altijd boven, en is de helft lager.
   • Elk onderwerp een eigen vlak met een echte kop: wat de adapter kan, nu, verloop, wat de automaat deed, fouten. Onder Handmatig passen de getallen weer in hun vak.

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 34: elk onderwerp een eigen vlak
 ═════════════════════════════════════════════════════
   • Alle omgezette schermen: vlakken zijn lichter, hebben een rand en meer ruimte ertussen. Binnen een venster is een onderwerp een eigen vlak; een lijn scheidt alleen nog regels van één lijst.
   • Check mijn auto: Bevestigd, In afwachting, Permanent, Freeze frame en Keuringsstatus staan los, met de uitslag in de kop. Het icoon is alleen rood of oranje als er echt een code is.
   • Ook Winterprofiel, Accu en laadsysteem, Zonder adapter, Wat is er mis, Kenteken, Waakronde en Conditie.

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 33: Sensoren kiezen opnieuw ingedeeld, en koppen groter dan de regels
 ═════════════════════════════════════════════════════
   • Bovenaan een ring: hoeveel je koos en hoe vol je adapter zit
   • Groepen beginnen dicht en noemen wat er aanstaat; gekozen sensoren tonen hun waarde van nu
   • Wat de auto niet levert staat achter Toon alles; Alles uit per groep; bewaren verschijnt pas bij een eigen keuze
   • De teller telt je keuze, niet meer het totaal; vinkjes volgen ook wat een weergave zelf aanzet
   • Alle schermen: een blokkop is 21 px, een groepskop 18 px, een regel niet meer vet

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 32: Meer en Alle functies met het grote beeld
 ═════════════════════════════════════════════════════
   • Meer: de groep Account ligt op de avondweg
   • Alle functies en de losse rubrieken: het wegbeeld bovenaan met de titel erop

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 31: oude stijlcode opgeruimd
 ═════════════════════════════════════════════════════
   • Ruim honderd ongebruikte stijlregels weg uit pidlane.css
   • Zes tegenproeven wijzen weer naar de nieuwe code

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 30: de grafiek en de kaartjes onderin
 ═════════════════════════════════════════════════════
   • Grafiek: hoogstens drie grote banen, de waarde groot erboven
   • De kaartjes voor een nieuwe versie en een beoordeling

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 29: banden, versnelling en scenario
 ═════════════════════════════════════════════════════
   • Banden met de auto als beeld, de versnellingsindicator met de versnelling in de ring, het testscenario voor de beheerder

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 28: op afstand meekijken
 ═════════════════════════════════════════════════════
   • Diagnose delen, het meekijkscherm van de klant, meekijken met een sessie en de expertwerkplek op een laptop

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 27: kosten, onderdeel en bevestigen
 ═════════════════════════════════════════════════════
   • Wat kost dit?, Welk onderdeel?, de kentekenvraag, de wekker en elk bevestigingsvenster

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 26: de beheervensters
 ═════════════════════════════════════════════════════
   • Wat draait er nu, logboek, adapter, waakronde, bulk-recorder en -analyse, mode 06, modulecommando's, meekijken met een klant
   • Op een preview-adres begint een volscherm onder de oranje balk: kruisje en terugknop werken daar weer

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 25: zonder adapter, lampjes, inrichten en afsluiten
 ═════════════════════════════════════════════════════
   • Kenteken-check, foutcode, klachtenwijzer, winterprofiel en de andere vellen zonder adapter in één nieuw vel
   • Lampjesgids: het lampje zelf staat groot in de ring, in zijn eigen kleur
   • Setup-wizard: de ring toont de stap; Afsluiten: de ring toont de gereden kilometers

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 24: privacy, voertuigoverzicht en de kleine vensters
 ═════════════════════════════════════════════════════
   • Privacy, rijsituatie, voertuigoverzicht, simuleren, bugmelding, opslaan, brandstofvraag en meldingen onderaan

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 23: handleiding en uitleg bij knoppen
 ═════════════════════════════════════════════════════
   • Inhoud als rustige lijst met lijniconen, het zoekveld blijft bovenaan staan, stappen als een lijn met cijfers

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 22: Mijn voorkeuren
 ═════════════════════════════════════════════════════
   • "Op dit toestel" als rustige regels met schakelaars, de standaarden voor je account als keuzebalken

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 21: volledig onderzoek
 ═════════════════════════════════════════════════════
   • De ring telt de stappen, loopt vol tijdens een meting en draagt aan het eind de conclusie

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 20: accu en laadsysteem
 ═════════════════════════════════════════════════════
   • De ring toont op elke tab de accuspanning van nu, in de kleur van het oordeel

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 19: vragen vooraf, automatische bevindingen en AI-uitleg
 ═════════════════════════════════════════════════════
   • Drie vellen onderaan zijn volle schermen met de ring; antwoorden breken af naar een nieuwe regel bij grote letters
   • Voor de analyse heeft nu een zichtbaar kruisje (annuleren), voorheen kon dat alleen naast het vel tikken

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 18: het verzamelscherm vóór elke AI-analyse
 ═════════════════════════════════════════════════════
   • De ring loopt vol tijdens het meten en telt daarna de waarden die opvallen
   • Knoppen staan bovenaan, de sensoren met hun lijntje eronder

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 17: Rit-monitorvenster, diepe storingsanalyse en PID-recorder
 ═════════════════════════════════════════════════════
   • Rit-monitor: de ring telt de meldingen, in de kleur van de ergste
   • Diepe analyse: de ring wijst aan bij welke vraag je bent; daarna het oordeel met één knop naar het rapport
   • PID-recorder: opnemen bovenaan, de sensorlijst eronder

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 16: AI-Monteur, Foutcodes, Brandstof en de AI-uitslag
 ═════════════════════════════════════════════════════
   • AI-Monteur: drie stappen onder elkaar; de uitslag is een ring die telt hoeveel sensoren afwijken
   • Foutcodes en Brandstof: de ring telt de codes en de sensoren binnen hun referentie
   • De AI-uitslag: het oordeel als ring, met één knop naar het rapport

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 15: Brede controle en Sensoren controleren
 ═════════════════════════════════════════════════════
   • Brede controle: de ring telt hoeveel systemen goed zijn, in de kleur van het ergste; per systeem een regel die open kan
   • Sensoren controleren: de ring telt mee tijdens de rit en toont na afloop wat groen is

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 14: de koop- en verkoopcheck
 ═════════════════════════════════════════════════════
   • Vijf genummerde stappen onder de ring op de weg; aankoop, inkoop, verkoop, lease en occasion delen dezelfde opmaak
   • RDW-gegevens als leesbare regels, met kleur alleen waar het iets betekent: APK, tellerstand, terugroepactie
   • Tellercontrole, terugroepacties, uitslag en aankooprapport in dezelfde stijl

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 13: de rit-analyse en de keuzevensters
 ═════════════════════════════════════════════════════
   • Rit-analyse: de tijd in een grote ring op de weg, één boog per fase, groen of oranje na de analyse
   • Keuze van fases, proefrit, koop/verkoop, ritrapport en de 1-euro bandentest in dezelfde stijl
   • De kaart met beschikbare sensoren volgt mee, overal waar hij staat

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 12: het verbinden zelf
 ═════════════════════════════════════════════════════
   • Tijdens het verbinden: de ring op de weg loopt per stap vol, in plaats van een leeg scherm
   • Daarna een smalle strook in dezelfde stijl; het kenteken in een geel veld

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 11: de checkpagina's en Diensten
 ═════════════════════════════════════════════════════
   • Onderhoud, Accu, Klaar voor vertrek, Wintercheck en Diensten: één heel scherm met de uitslag in de ring
   • Wintercheck: de ring loopt vol met de temperatuur van het koelwater tot de motor warm is
   • De bovenbalk van Live lag over het kruisje van deze pagina's; hij wijkt nu

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 10: Mijn tokens en de accountvensters
 ═════════════════════════════════════════════════════
   • Mijn tokens: je saldo staat in de ring op de weg, oranje als het bijna op is en rood als het op is
   • Wat kost deze analyse: de prijs in de ring, met in de rand waar die kosten in zitten
   • Activatiecode, kopen, trakteren, resetten, verwijderen en Nodig een vriend uit volgen dezelfde stijl

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 9: aanmelden en wachtwoord vergeten
 ═════════════════════════════════════════════════════
   • Gratis account, het akkoord, wachtwoord vergeten, nieuw wachtwoord en e-mail bevestigen zijn hele schermen met de ring op de weg
   • De ring toont de stand: draaien tijdens het versturen, groen als het gelukt is, oranje of rood bij een melding
   • De naam van een veld blijft staan terwijl je typt; de teksten en de vinkjes zijn gelijk gebleven

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 8: het verbindscherm
 ═════════════════════════════════════════════════════
   • Een heel scherm met een ring op de weg die de stand toont: draaien tijdens het zoeken, groen bij een vondst, oranje als jij iets moet doen
   • De adapterkeuze zijn vier rustige regels; het kentekenveld is een gele plaat; protocollen kies je met een rondje
   • Verbindingsdetails, foutmelding en uitleg per adapter volgen dezelfde stijl, met lijniconen
   • De volgorde van de stappen en het verbinden zelf zijn gelijk gebleven

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 7: Mijn voertuigen
 ═════════════════════════════════════════════════════
   • Een heel scherm met je auto op de weg; zonder foto een ring in de kleur van de status
   • De tabbladen staan in drie gelijke kolommen, bij grote letters in twee; niets schuift meer zijwaarts
   • Conditie, tankbeurten, sensoren, RR en het profiel volgen dezelfde stijl, met lijniconen in plaats van emoji
   • Alle teksten, metingen en bewaarde gegevens zijn gelijk gebleven

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 6: Rapporten
 ═════════════════════════════════════════════════════
   • Rapporten is een heel scherm met het aantal in de ring; aanvragen is de grote knop, elk rapport een rustige regel
   • Een AI-rapport opent met het oordeel als ring in kleur; delen en downloaden blijven onderaan in beeld
   • Alle stuurapparaten heeft hetzelfde scherm: de ring draait tijdens het lezen
   • Een keuze maken of een rapport wissen zet de lijst niet meer terug naar boven

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 5: Check mijn auto
 ═════════════════════════════════════════════════════
   • Een heel scherm met het oordeel als ring op de weg: groen met vink, oranje of rood met waarschuwing; tijdens het uitlezen draait hij
   • Eén volle knop voor de volgende stap, de rest als regels; details voor de monteur zijn één rustig vlak
   • Teksten, volgorde van de codes, wispoort en aftellen zijn gelijk gebleven

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 4: onderbalk, menu Meer en Alle functies
 ═════════════════════════════════════════════════════
   • De onderbalk zweeft nu op elk scherm, ook in Live. Liggend is hij even hoog als eerst, met het woord naast het icoon
   • Meer: per groep een vlak met ronde knoppen en lijniconen, in plaats van een lange lijst; dezelfde regels, namen en volgorde. Past met grote letters op één scherm. Is er een nieuwe versie, dan wordt die regel groen
   • Alle functies: vijf groepen met regels en ronde lijniconen; wat aanbevolen is heeft een helder blauwe knop. Teksten, sterren en volgorde zijn gelijk. Het venster Favorieten is mee om
   • De opmaak en foto's van de oude deuren, tegels en kaarten zijn weg: pidlane.css is 55 kB kleiner

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 3: een echte weg achter intro, inloggen en Home
 ═════════════════════════════════════════════════════
   • Het getekende landschap (bergen en zon) is weg; ervoor in de plaats een snelweg in de avond met lichtsporen, berekend met ontwerp/scene.py (drie beelden, samen 136 kB)
   • Home: de auto staat groot op het asfalt met een schaduw eronder; zonder foto zie je de weg zelf in plaats van een getekende auto. De tegels staan op een rustig donker vlak
   • Meldingen zijn gewone tegels; alleen het icoon en het cijfer krijgen kleur, geen bruin of rood vlak meer
   • Intro: een donkere weg waar de lichtsporen naar de horizon schieten, met het logo erboven. Even lang als eerst
   • De witte studiovloer is uit de autofoto van de CX-5 gehaald

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 2: intro en inloggen in de stijl Glas
 ═════════════════════════════════════════════════════
   • Intro: hetzelfde landschap als Home, je rijdt de weg op naar het logo. Even lang als eerst (3 seconden), één tik slaat hem nog steeds over, en geen WebGL meer nodig
   • Inloggen: groter, rustiger en leesbaar met 25% grotere tekst; dezelfde knoppen, teksten en volgorde
   • Een foutmelding bij het inloggen staat nu op een rood vlak in plaats van als kleine rode tekst
   • De oude opmaak van intro en inloggen is uit pidlane.css; het verbindscherm houdt de neontunnel tot het aan de beurt is

 ═════════════════════════════════════════════════════
 25-12-2026 — Nieuw uiterlijk, stap 1: het startscherm in de stijl Glas
 ═════════════════════════════════════════════════════
   • Home: je auto groot in een landschap, koelwater en spanning in één oogopslag, kleur alleen als er iets is, lijniconen in plaats van emoji
   • Zonder foto staat er een getekende auto; een eigen foto vult het hele beeld
   • De onderbalk zweeft op Home; op de andere schermen is hij nog de oude
   • Nieuw bestand pidlane-stijl.css: de enige plek voor kleuren, maten en onderdelen. test-stijl.js keurt een losse kleur in een omgezet scherm af
   • Teksten, metingen en werking zijn gelijk gebleven

 ═════════════════════════════════════════════════════
 24-12-2026 — Drie plekken die op een niet-bestaande naam klapten
 ═════════════════════════════════════════════════════
   • Meekijken: de kop zegt weer om welke auto het gaat (merk en model) in plaats van altijd "voertuig onbekend"
   • Diepe storingsanalyse eindigt niet meer met een fout op een knop die niet bestaat
   • De kentekenvraag bij een onbekende auto (alleen als de strook er niet is) kwam nooit, en nu wel
   • Nieuwe browserproef bproef-naamfouten.js

 ═════════════════════════════════════════════════════
 24-12-2026 — Een activatiecode raakt niet meer verloren; meekijken alleen met sleutel
 ═════════════════════════════════════════════════════
   • Wie een code inwisselt terwijl een analyse loopt, krijgt "wacht even" en houdt zijn code. Tot nu toe was de code dan verbruikt zonder tokens
   • Vriend uitgenodigd: loopt er net een analyse, dan komen de tokens alsnog in plaats van stil te verdwijnen
   • AI-Automonteur: bij een fout geen verwijzing meer naar een AI-sleutel die klanten niet hebben
   • Een foutmelding van buiten staat overal als tekst in beeld, nooit als opmaak
   • Rondgang: geen verborgen browserfout meer als een dia zich aan het scherm aanpast
   • Meekijken kan alleen nog met de sleutel van die sessie; ingelogd zijn en het sessie-id kennen is niet genoeg

 ═════════════════════════════════════════════════════
 24-12-2026 — Drie kleine meldingen: #767, #772 en #775
 ═════════════════════════════════════════════════════
   • Hyperlane, volledig scherm staand: het standmenu valt niet meer over de ringen
   • Een markering zegt hoe oud snelheid en toerental zijn (vanaf 3 s), zodat "contact uit" niet met een lopend toerental in het verslag staat
   • Rondgang: mengsel met een lange uitleg past ook op een kleinere telefoon, en een dia past zich weer aan als hij groeit of als er een melding boven schuift
   • Sensorpaneel: Toon alles, Diep zoeken en + Alles zijn groter en dus beter te raken
   • Testrun, sweep: een antwoord met minder bytes dan de definitie verwacht is LET OP met de ruwe bytes, geen fout van de parser

 ═════════════════════════════════════════════════════
 24-12-2026 — Saldoslot, oude sessies, dieseltip en demo
 ═════════════════════════════════════════════════════
   • Alle stuurapparaten, meteen na het openen van Check mijn auto getikt, komt niet meer onder dat venster te liggen
   • Rondgang: een pagina past weer op het scherm als de uitleg langer wordt (arm of rijk mengsel)
   • Een AI-analyse kost de helft: ±10 tokens in plaats van ±21
   • Proeftegoed is 60 tokens (was 20) en komt na een klik in de bevestigingsmail; opnieuw sturen kan via Mijn account
   • Een nieuw wachtwoord logt alle andere toestellen uit; bij personeel ook een andere rol, uitzetten of wissen
   • Saldoslot met eigenaar: een trage analyse geeft het slot van de volgende niet meer vrij, en schrijft niet over een bijboeking heen
   • De tip per merk volgt brandstof en bouwjaar: een benzineauto krijgt geen SkyActiv-D of roetfilter meer
   • Demo: alleen de Mazda heeft een storing, en dat staat in de lijst; een uitlezing blijft niet hangen bij de volgende auto
   • Home telt een code die bevestigd én permanent is één keer, ook bij een echte auto
 ═════════════════════════════════════════════════════
 23-12-2026 — Banden, ABS en stuurapparaten via de omweg op een goedkope kloon (#786)
 ═════════════════════════════════════════════════════
   • Een adapter zonder adressering maar met een werkend filter heet nu "via een omweg" in plaats van "Basis: geen bandenspanning"
   • Alle stuurapparaten werkt daar ook: vraag aan iedereen, filter per apparaat
   • Een eigen sensor die na het eerste antwoord wegvalt (22402B) gaat voortaan met het filter
 ═════════════════════════════════════════════════════
 22-12-2026 — Adapterkeuring 2: motorwaarden terug op een kloon zonder adressering (#786)
 ═════════════════════════════════════════════════════
   • Hersteld: eigen PIDs werden allemaal geblokkeerd als de adapter niet kan adresseren; nu telt wie er antwoordt
   • Een code die zo niet te lezen is, gaat na twee keer uit de meting en drukt de datakwaliteit niet meer
   • De keuring probeert drie schrijfwijzen van ATSH, en ATCF als ATCRA niets doet
   • Het logboek zegt welk stuurapparaat er bij de keuring antwoordde
 ═════════════════════════════════════════════════════
 22-12-2026 — De app keurt elke nieuwe adapter en kiest wat bewezen werkt (#786)
 ═════════════════════════════════════════════════════
   • Nieuw: PLAdapterkeur — één keer per adapter: adres, filter, drie bytes, lange antwoorden, antwoordcijfer; daarna onthouden
   • Eigen PIDs en Alle stuurapparaten gebruiken het filter dat werkt (ATCRA, of ATCF/ATCM); kan een adapter geen adres aanspreken, dan vraagt de app niets en zegt dat
   • Banden: na drie keer niets zegt het venster dat het waarschijnlijk de adapter is
   • Adapterpaneel: "Wat deze adapter kan", met een knop om opnieuw te keuren
   • Verbindhulp en handleiding: bandenspanning, ABS en airbag lukken niet met elke goedkope adapter
 ═════════════════════════════════════════════════════
 22-12-2026 — Logboek: meldingen blijven bewaard, alleen meetverkeer valt weg (#786)
 ═════════════════════════════════════════════════════
   • BT-log: uit het midden verdwijnen alleen pollregels; meldingen blijven (400 in totaal, 30 per soort, nieuwste eerst)
   • De markering van het gat staat op de tijd van het gat en noemt hoeveel meldingen bewaard zijn
   • Banden: het ruwe antwoord per band in het logboek; een geweigerd AT-commando staat er als "geweigerd (?)"
 ═════════════════════════════════════════════════════
 22-12-2026 — Kloon: banden krijgen een tweede kans, overal dezelfde foutcode is geen uitslag (#786)
 ═════════════════════════════════════════════════════
   • Eigen PID op een ECU-adres: bij NO DATA opnieuw zonder antwoordcijfer, dan met ontvangstfilter; wat werkt geldt voor de hele verbinding
   • Kent de adapter een kaal ATCRA niet, dan ATAR
   • Alle stuurapparaten: vanaf drie gelijke uitkomsten vraagt PLUds wie er antwoordt (ATH1); klopt de afzender niet, dan staat er "niet betrouwbaar" in plaats van de code
 ═════════════════════════════════════════════════════
 22-12-2026 — Goedkope kloon: antwoordcijfer per adapter, antwoorden schuiven niet meer op
 ═════════════════════════════════════════════════════
   • NO DATA op een groep mét antwoordcijfer: meteen opnieuw zonder; twee keer bewezen = cijfer uit voor die lengte, groep één kleiner
   • SPP: na een time-out eerst op de openstaande prompt wachten (max 2 s)
   • SPP: een antwoord dat bij een andere vraag hoort wordt weggegooid in plaats van doorgegeven
   • PLRust: een taak die zich bij terugkeer in beeld afmeldt laat de volgende timer niet meer stilstaan
   • bproef-rust: de batterijmeting (einddatum 13-12) mag er na die datum niet meer zijn
 ═════════════════════════════════════════════════════
 08-12-2026 — /beheer opent in de browser, niet in de app
 ═════════════════════════════════════════════════════
   • assetlinks.json: dynamic_app_link_components sluit /beheer en /beheer/* uit (Android 15+, zonder app-update)
   • build-apk.yml: uri-relative-filter-group allow=false voor /beheer in de App Links-intent-filter (volgende APK)
 ═════════════════════════════════════════════════════
 06-12-2026 — Beheerpagina online achter de token: app.pidlane.nl/beheer
 ═════════════════════════════════════════════════════
   • Worker serveert admin/beheer.html pas na ADMIN_TOKEN; HttpOnly-cookie 12 uur, Path=/beheer, no-store, noindex; 10 missers/min per IP
   • beheer.html vult op /beheer zelf adres en token in; Uitloggen wist de cookie
   • test-beheerroute.js (23 toetsen, 6 mutaties)
 ═════════════════════════════════════════════════════
 06-12-2026 — Blok 5 in CI zonder bekend rood (#778)
 ═════════════════════════════════════════════════════
   • 11 proeven bijgewerkt: 7 toetsten gedrag van vóór #729/#532/acht weergaven/alle timers aan PLRust, 4 misten LET OP zonder login of testrunpaneel
   • #256 sessieproef: zonder lopende testrun LET OP (leunde op een bijwerking van de live-logproef)
   • BEKEND_ROOD in bproef-blok5.js is leeg
 06-12-2026 — CI: label `kort` voor kleine PR's
 ═════════════════════════════════════════════════════
   • Nieuw: kort-besluit.js (+ test-kort.js, 4 mutaties); stap "Kort of vol" in de tegenproef-job (geen eigen job: die moeten gelijk lopen met de ruleset)
   • Met `kort` draait de tegenproef --sinds de basis i.p.v. acht volle delen; plcheck, browserproeven en sleutelscan blijven vol
   • Workflow, worker.js, index.html, pidlane.css en testgereedschap: altijd vol

 ═════════════════════════════════════════════════════
 06-12-2026 — Ritverslag en ritvragen vervangen meetopdrachten, meetcoach, meetkamer en campagne
 ═════════════════════════════════════════════════════
   • Nieuw: pidlane-ritverslag.js neemt elke beheerdersrit op en stuurt hem gzip naar /rit/verslag (5 min, verbergen, eind)
   • worker.js: verslag in R2 + D1 (ritverslag, rit_antwoord), RITVRAGEN beoordeeld bij elke upload, ruw na 30 d weg
   • beheer.html: tabblad Ritvragen; Meetopdrachten en Second opinion weg
   • Weg: pidlane-opdracht/meetkamer/meetcoach.js, plopdracht.js, meetproeven/, CAMPAGNE, de begeleide rit
   • Testrun blijft als diagnose op verzoek, zonder blok 5; blok 5 draait in CI (bproef-blok5.js)

 ═════════════════════════════════════════════════════
 06-12-2026 — Tankvraag laat een spoor na (#773); campagne voor de rit van 06-12
 ═════════════════════════════════════════════════════
   • PLTank.peilTik() geeft `geen` terug bij een sprong zonder vraag: reden 'geleerd' of 'teruggezakt'
   • PLGarage logt voor de beheerder "📍 tankvraag: …" bij gesteld, ja, nee (met geleerde drempel) en geen vraag
   • Blok 5 #773; CAMPAGNE herschreven voor de rit van 06-12 (#650, #667, #648, #682, #627, #775)

 ═════════════════════════════════════════════════════
 26-11-2026 — Diensten: geen valse AI-verstoring meer bij een storing van claude.ai
 ═════════════════════════════════════════════════════
   • worker.js dienstAi(): component "Claude API (api.anthropic.com)" wordt weer gevonden (naam matcht op het begin)
   • Lijst zonder API-component = "onbekend" in plaats van de algemene indicator (die ging over claude.ai)
   • test-dienst.js met de echte stand van 26-11; twee mutaties

 ═════════════════════════════════════════════════════
 26-11-2026 — Kostenkaart: "waar zit het" is een doorzichtige auto
 ═════════════════════════════════════════════════════
   • schemaSvg() tekent een glazen auto in zijaanzicht; het onderdeel licht oranje op op zijn echte plek (motorruimte, onder de vloer, achterbank) met een label en aanwijslijn
   • Lucht stroomt door de grille naar binnen, uitlaatgas onder de vloer naar achteren; zuigers lopen. Bij "minder beweging" staat alles stil
   • Kleuren alleen via .pk-s*-classes op --bl/--or: leest in licht en donker thema
   • test-kosten.js: kat onder de vloer, accu voor, tank achter, label = onderdeel, eigen ids per schema; drie mutaties, blok 5-proef

 ═════════════════════════════════════════════════════
 25-11-2026 — Wat kost dit? Een kostenkaart per onderdeel, en één bron voor alle bedragen
 ═════════════════════════════════════════════════════
   • pidlane-kosten.js (PLKosten): per onderdeel onderdeelprijs + werkuren × uurtarief incl. btw, goedkopere route, rijadvies (stop/binnenkort/inplannen), uitleg, schema "waar zit het", bronnen en prijspeil
   • Uurtarief kiesbaar: universele garage (€ 85 ex), dealer (€ 110 ex, aanname boven € 100) of eigen tarief; geldt overal
   • DTC_PLAN wijst per familie naar een onderdeel; dtcPlan().kost komt uit PLKosten. Codes buiten de families via OBDex (pidlane-kostencodes.js, gegenereerd door plkostencodes.js)
   • Knop "Wat betekent dit en wat kost het?" bij foutcodes en bij elke verdachte in Welk onderdeel?; delen met de garage zonder VIN of kenteken
   • PLRapport §7 en PLAankoop §3: tabel "Wat het kan kosten"; het aankooprapport telt de som op als onderhandelingsargument
   • test-kosten.js (49 toetsen, prijspeil-poort), zes mutaties, blok 5-proef; test-dtcplan en test-expertwerk lezen het bedrag uit dezelfde bron

 ═════════════════════════════════════════════════════
 25-11-2026 — Dienststatus AI kijkt naar de Claude API, niet naar de hele statuspagina
 ═════════════════════════════════════════════════════
   • worker.js: /v1/dienst leest status.claude.com/api/v2/summary.json; storing/verstoord volgt de component "Claude API" en incidenten die hem raken. Zonder die component: terugval op de algemene indicator
