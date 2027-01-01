/* ══════════════════════════════════════════════════════════════════
   pidlane-help-inhoud.js — PL_HULP: de tekst van de handleiding
   ──────────────────────────────────────────────────────────────────
   Alleen data. De weergave staat in pidlane-help.js (PLHelp). Tekst
   bijwerken = alleen dit bestand aanraken.

   HOE DIT BIJ TE HOUDEN
   1. Verander je een knop, een label of een venster dat hieronder genoemd
      wordt, pas dan in dezelfde commit de tekst hier aan.
   2. Een uitroepteken (tips[]) hangt aan een echte knop via `anker` (een
      CSS-selector). `bron` zegt in welk bestand dat element staat.
      test-help.js zoekt elk anker in die bron op: hernoem of verwijder je de
      knop, dan wordt de test rood met de naam van de tip erbij.
   3. Zet `gecontroleerd` op de datum en de appversie waartegen je de tekst
      hebt nagelopen. De handleiding toont die onderaan; staat daar een oude
      versie, dan weet de lezer dat hij voorzichtig moet zijn.
   4. Afbeeldingen en video's: zet het bestand in public/handleiding/ en
      noem het in `media` van een onderwerp. test-help.js controleert dat het
      bestand bestaat.
   5. Geen prijzen in deze tekst, en nooit "anoniem" voor wat een pseudoniem
      is (CLAUDE.md, privacy). test-help.js bewaakt beide.

   OPMAAK VAN `tekst`
   Gewone HTML. Twee eigen attributen:
     <a data-hulp="verbinden">…</a>      — springt naar een ander onderwerp
     <button data-hulp-doe="bug">…</button> — opent iets in de app;
                                            zie DOE in pidlane-help.js
   ══════════════════════════════════════════════════════════════════ */
var PL_HULP = {

  gecontroleerd: { datum: '2027-01-01', app: '3.7.0' },

  groepen: [
    { id: 'start', titel: 'Beginnen' },
    { id: 'gebruik', titel: 'Gebruiken' },
    { id: 'account', titel: 'Account en gegevens' },
    { id: 'hulp', titel: 'Hulp en contact' }
  ],

  onderwerpen: [

    /* ─────────────── BEGINNEN ─────────────── */
    { id: 'wat', groep: 'start', titel: 'Wat doet PidLane?',
      icoon: 'auto', kort: 'Je auto uitlezen met een OBD2-adapter, of zonder adapter een kenteken, foutcode of lampje opzoeken.',
      schema: { soort: 'stroom', delen: [{ i: 'auto', t: 'Auto' }, { i: 'stekker', t: 'OBD2-adapter' }, { i: 'zender', t: 'Bluetooth' }, { i: 'tablet', t: 'PidLane' }] },
      tip: 'Nog geen adapter? Probeer alles met de demo. In de demo wordt niets bewaard.',
      tekst:
        '<p>PidLane leest je auto uit via een OBD2-adapter in de diagnosepoort: foutcodes, keuringsstatus en live metingen. ' +
        'Daarnaast kun je zonder adapter een kenteken opzoeken, een foutcode opzoeken of een dashboardlampje nakijken.</p>' +
        '<p>Nog geen adapter? Probeer alles met de demo: op het inlogscherm <b>Try demo — no adapter needed</b>, ' +
        'of in het verbindscherm <b>Probeer demo</b>. In de demo wordt niets bewaard.</p>',
      zie: ['verbinden', 'zonder'] },

    { id: 'navigatie', groep: 'start', titel: 'De onderbalk',
      icoon: 'kompas', kort: 'Vier tabs onderin brengen je overal.',
      schema: { soort: 'balk', delen: [
        { tab: 'auto', t: 'Home', u: 'het startscherm met Check mijn auto' },
        { tab: 'live', t: 'Live', u: 'de metingen van nu' },
        { tab: 'rapporten', t: 'Rapporten', u: 'wat PidLane heeft vastgelegd' },
        { tab: 'meer', t: 'Meer', u: 'account, instellingen en hulp' }] },
      tekst:
        '<p>Na het inloggen (of in de demo) staat onderin een balk met vier tabs:</p>' +
        '<ul>' +
        '<li><b>Home</b> — het startscherm: je auto met één hoofdknop (Verbind adapter of <a data-hulp="check">Check mijn auto</a>), wat er nu speelt, en Snel naar.</li>' +
        '<li><b>Live</b> — de metingen van de auto op dit moment. Zie <a data-hulp="live">Live</a>.</li>' +
        '<li><b>Rapporten</b> — wat PidLane heeft vastgelegd. Een getal op de tab zegt hoeveel.</li>' +
        '<li><b>Meer</b> — account, instellingen en hulp. Nog eens tikken sluit het menu. Zie <a data-hulp="meer">Meer</a>.</li>' +
        '</ul>',
      zie: ['startscherm', 'meer'] },

    { id: 'startscherm', groep: 'start', titel: 'Het startscherm',
      icoon: 'home', kort: 'Je auto met één hoofdknop, daaronder wat er nu speelt en Snel naar. Zelf in te delen.',
      schema: { soort: 'tegels', delen: [
        { i: 'sleutel', t: 'Er is iets mis', u: 'Klacht, lampje of geluid' },
        { i: 'auto', t: 'Kopen of verkopen', u: 'Staat, historie en waarde' },
        { i: 'route', t: 'Rit starten', u: 'Gewoon, zuinig of met caravan' },
        { i: 'kalender', t: 'Voorbereiden', u: 'Winter, lange rit, onderhoud' }] },
      tip: 'Via <b>Meer → Startscherm aanpassen</b> zet je blokken aan of uit, kies je je eigen Snel naar en de volgorde.',
      tekst:
        '<p>Bovenaan staat <b>je auto</b>: de naam, of de adapter verbonden is, en drie waarden. Zonder verbinding zijn dat open punten, de APK en wanneer de auto voor het laatst is uitgelezen; verbonden de foutcodes, de spanning en het koelwater van nu. Een streep betekent dat die waarde er (nog) niet is.</p>' +
        '<p>Daaronder één hoofdknop. Zonder adapter is dat <b>Verbind adapter</b>, met daaronder Kenteken-check, Foutcode opzoeken en Probeer demo. Verbonden is het <a data-hulp="check">Check mijn auto</a>: foutcodes en keuringsstatus in ongeveer 30 seconden. Heb je vandaag al gecheckt, dan wordt het <b>Naar Live</b>.</p>' +
        '<p>Onder <b>Voor jou nu</b> staat hoogstens één melding: de urgentste van een open punt, de APK, een koude motor of de <a data-hulp="winter">winterkaart</a>. Zijn het er meer, dan tik je op <b>›</b> voor de volgende. Bij <b>Herinner me aan de APK</b> kies je <b>Aanzetten</b> of <b>Niet nodig</b>; Niet nodig verbergt hem blijvend voor je account op dit toestel, en achter <b>ⓘ</b> staat wat de herinnering doet. Bij een hybride kan er eenmalig <b>Kan deze auto elektrisch wegrijden?</b> staan, met <b>Ja</b> en <b>Nee</b>: het kenteken noemt alleen vermogens, en jouw antwoord bepaalt welke metingen en bevindingen voor deze auto gelden.</p>' +
        '<p>Onder <b>Snel naar</b> staan je vaste doelen. Standaard zijn dat vier tegels; elke tegel opent een korte wizard voor die vraag:</p>' +
        '<ul>' +
        '<li><b>Er is iets mis</b> — een klacht, lampje of geluid.</li>' +
        '<li><b>Kopen of verkopen</b> — staat, historie en waarde. Je geeft eerst het kenteken; dan zie je wat het RDW weet, waar je bij dit merk op let en wat je tijdens de proefrit voelt of hoort. Daarna vul je km-stand en prijs in, en pas dan kies je hoe lang je meet. Wat je invult staat straks al in de koopcheck. Met <b>📄 Aankooprapport maken</b> krijg je een PDF met foutcodes, zelftests, vers gewiste codes, kilometerstand en RDW-gegevens, plus de vragen voor de verkoper. Dat rapport is een momentopname en geen keuring.</li>' +
        '<li><b>Rit starten</b> — één vraag: trek je iets? Daarna rijdt de app mee: gewoon, met caravan of aanhanger, of om zuiniger te rijden.</li>' +
        '<li><b>Voorbereiden</b> — winter, lange rit, onderhoud.</li>' +
        '</ul>' +
        '<p>Elke wizard begint met <b>Wat we al weten</b>: wat de app al over je auto heeft, zoals de laatste foutcodes of een openstaande terugroepactie. Weet hij nog niets, dan blijft dat blok weg.</p>' +
        '<p>In de <a data-hulp="garagemodus">garagemodus</a> begint het startscherm bij <b>Garage</b>, met <b>Alle functies</b> erbij, voor wie precies weet wat hij zoekt.</p>' +
        '<p><b>Zelf indelen.</b> Met <b>Meer → Startscherm aanpassen</b> (of de link onderaan Home) kies je een begin — Bestuurder, Kenner of Garage — en zet je daarna blokken aan of uit en in volgorde, en kies je hoogstens zes doelen voor Snel naar. Wat je verbergt blijft bereikbaar via Meer en de wizard. Met een account staat je indeling in je account; anders op dit toestel.</p>' +
        '<p><a data-hulp="delen">Expert op afstand</a> staat niet meer op Home maar in <b>Meer</b> en in het verbindscherm. Verbonden staat <b>Laat meekijken</b> ook onder de hoofdknop.</p>',
      zie: ['check', 'zonder'] },

    { id: 'zonder', groep: 'start', titel: 'Zonder adapter',
      icoon: 'loep', kort: 'Kenteken, lampjes en foutcodes opzoeken werkt ook zonder adapter.',
      schema: { soort: 'tegels', delen: [
        { i: 'kaartje', t: 'Kenteken-check', u: 'APK, verzekering, NAP, terugroepacties' },
        { i: 'loep', t: 'Er is iets mis', u: 'wat het waarschijnlijk is' },
        { i: 'lampje', t: 'Lampje brandt?', u: 'mag je doorrijden?' },
        { i: 'boek', t: 'Foutcode opzoeken', u: 'bijvoorbeeld P0301' },
        { i: 'start', t: 'Probeer demo', u: 'proberen, niets bewaard' }] },
      tekst:
        '<p>Zonder adapter staan onder <b>Verbind adapter</b> op het startscherm Kenteken-check, Foutcode opzoeken en Probeer demo; Er is iets mis en Lampje brandt? kies je onder Snel naar. In het venster Zonder adapter staat alles bij elkaar:</p>' +
        '<ul>' +
        '<li><b>Kenteken-check</b> — APK, verzekering, NAP en terugroepacties uit het RDW.</li>' +
        '<li><b>Er is iets mis</b> — kies wat je merkt, beantwoord een paar vragen en zie wat het waarschijnlijk is, en wat een adapter zou meten.</li>' +
        '<li><b>Lampje brandt?</b> — wat een dashboardlampje betekent en of je mag doorrijden. Met <b>Foto van het dashboard</b> wijst de AI het lampje aan (kost tegoed; de foto wordt niet bewaard).</li>' +
        '<li><b>Foutcode opzoeken</b> — bijvoorbeeld P0301. Dit staat in de app zelf.</li>' +
        '<li><b>Plannen kan altijd</b> — de vragen onder Snel naar beantwoord je ook zonder adapter, en je plan blijft staan. Tik je op <b>Starten</b> bij iets dat meet, dan zegt de app dat daarvoor de adapter nodig is en wat je intussen al kunt doen. Onder Alle functies staat bij alles wat meet een 🔌.</li>' +
        '<li><b>Papierenrapport voor de koper</b> — bij Kopen of verkopen: RDW, tellerstand (NAP), APK, export, terugroepacties, bekende zwakke punten van het merk, wat je bij de bezichtiging zelf nakijkt (zoals de muntproef voor het bandenprofiel) en vragen voor de verkoper. Te bewaren in Rapporten. Het zegt er altijd bij dat de elektronica niet is uitgelezen.</li>' +
        '<li><b>Onderhoud, lange rit en verbruik</b> — wat er volgens leeftijd en kilometers aan onderhoud aankomt (algemene richtwaarden; je serviceboekje gaat voor), een checklist voor een lange rit, en het echte verbruik uit je tankbeurten naast de typekeuring.</li>' +
        '<li><b>Probeer demo</b> — alles proberen, er wordt niets bewaard.</li>' +
        '</ul>' +
        '<p>Onder de kenteken-check staan ook de <b>milieuklasse</b> (brandstof en emissieklasse, met een link naar milieuzones.nl), een schatting van de <b>kosten per maand</b> (wegenbelasting en brandstof), het <b>onderhoudsschema</b> van dit model (de AI zoekt het op; kost tegoed, niet geverifieerd) en of er een <b>adapter past</b>.</p>' +
        '<p>Na een kenteken-check kun je <b>Dit is mijn auto</b> kiezen. Staat er een APK-datum bij, dan verschijnt ook <b>Herinner me</b>. Met herinneringen aan kijkt de app ook één keer per dag of er een nieuwe terugroepactie is voor je auto, en meldt hij die.</p>' +
        '<p>In het verbindscherm brengt <b>Zonder adapter</b> je hier ook.</p>',
      zie: ['wat', 'verbinden'] },

    { id: 'winter', groep: 'start', titel: 'De winterkaart',
      icoon: 'sneeuw', kort: 'Van oktober tot en met maart: het weer voor je plaats en hoogstens één advies.',
      tekst:
        '<p>Van oktober tot en met maart staat op het startscherm onder <b>Voor jou nu</b> een kaart voor de winter. De eerste keer vraagt hij je <b>profiel aan te passen voor de winterperiode</b>. Met <b>Later</b> komt die vraag dit seizoen niet meer terug.</p>' +
        '<p>Daarna zie je het weer van vandaag, morgen en overmorgen voor je plaats, en hoogstens één advies. Onder het weer staat hoe laat de verwachting is opgehaald; met <b>Verversen</b> haal je hem meteen opnieuw. Met ✕ tik je een advies weg; een advies over het weer komt na een week terug als het dan nog geldt.</p>' +
        '<p>In het <b>winterprofiel</b> zet je:</p>' +
        '<ul>' +
        '<li><b>Plaats voor het weer</b> — een stad uit de lijst, de dichtstbijzijnde. Niet je adres: je telefoon geeft geen locatie door.</li>' +
        '<li><b>Banden</b> — zomer, winter of all-season, het symbool op de zijkant, de DOT-code (week en jaar) en het profiel.</li>' +
        '<li><b>Ruitensproeiervloeistof</b> — zomer of winter, tot hoeveel graden, en wanneer je bijvulde.</li>' +
        '</ul>' +
        '<p>De app waarschuwt dan vóór het gaat vriezen: zomervloeistof die kan bevriezen, zomerbanden onder 7 °C, gladheid. De <b>bandentabel</b> laat zien hoe goed elk soort band past van −10 tot 25 °C, met jouw band en de komende dagen erop. Dat is een model op basis van bandentests, geen meting: de app kan je banden niet zien.</p>' +
        '<p>Met een account staat het winterprofiel bij je actieve voertuig in Mijn voertuigen, en zie je daar onder <b>Advies</b> ook wat je ritten zeggen: veel ritten waarin de motor niet warm werd, of een koelwater dat op de snelweg terugzakt (de thermostaat).</p>',
      zie: ['startscherm', 'privacy'] },

    { id: 'verbinden', groep: 'start', titel: 'Verbinden met de auto',
      icoon: 'stekker', kort: 'Adapter erin, contact aan, Bluetooth aan. PidLane doet de rest.',
      stappen: [
        { i: 'stekker', t: 'Steek de adapter in de OBD-poort', u: 'meestal onder het dashboard, aan de bestuurderskant' },
        { i: 'sleuteltje', t: 'Zet het contact aan' },
        { i: 'zender', t: 'Zet Bluetooth aan op je telefoon' },
        { i: 'laden', t: 'Tik op <b>Plug in. Let\'s go.</b>' },
        { i: 'klok', t: 'PidLane zoekt de adapter en de auto', u: 'daarna zie je de sensoren van jouw auto' }],
      tip: 'Al eens verbonden met deze adapter en auto? Dan stelt PidLane geen vragen meer.',
      tekst:
        '<ol>' +
        '<li>Steek de adapter in de OBD-poort. Die zit meestal onder het dashboard aan de bestuurderskant.</li>' +
        '<li>Zet het contact aan.</li>' +
        '<li>Zet Bluetooth aan op je telefoon.</li>' +
        '<li>Tik op <b>Plug in. Let\'s go.</b> De eerste keer legt PidLane eerst uit waarvoor Bluetooth nodig is.</li>' +
        '<li>PidLane zoekt de adapter en daarna de auto. Bij <b>Verbinding inmeten…</b> meet hij hoe snel jouw auto antwoordt; dat duurt meestal minder dan een seconde. Een nieuwe adapter wordt daarna één keer gekeurd (<b>Adapter keuren…</b>, een paar seconden): kan hij alleen de motor lezen, of ook losse stuurapparaten? Bandenspanning, ABS en airbag lukken niet met elke goedkope adapter; live meten en motorfoutcodes meestal wel. De uitslag staat bij een tik op de OBD-chip onder <b>Wat deze adapter kan</b>. Na afloop zie je de sensoren van jouw auto.</li>' +
        '</ol>' +
        '<p><b>Verbinden zonder vensters.</b> Na het inloggen kom je in het hoofdmenu; de app werkt ook zonder auto. Verbinden stelt geen vragen: bovenin staat een strook met vijf regels, <b>Adapter</b>, <b>Protocol</b>, <b>Auto</b>, <b>Klaarzetten</b> en <b>Foutcodes</b>, die elk een vinkje krijgen. Zolang het verbinden loopt, dekt de strook de app eronder af; met <b>Stoppen</b> breek je het af en werk je verder zonder adapter. Staat alles goed, dan verdwijnt hij vanzelf. ' +
        'Alleen de allereerste keer kies je de adapter in het verbindscherm. Het kenteken hoort bij het chassisnummer: een auto die de app kent, krijgt zijn eigen kenteken. Kent de app een auto nog niet, dan wacht het verbinden bij <b>Auto</b> op het kenteken: vul het in en tik op <b>Opzoeken</b>, of kies <b>Later</b>. Dat gebeurt alleen als je stilstaat; rijd je al, dan vraagt de strook het na het verbinden. Het vorige kenteken staat dan al ingevuld, controleer of het klopt. Bij een nieuwe auto staat er ook <b>Inrichten</b> of <b>Niet nu</b> in de strook. De foutcodes worden één keer per auto per dag gelezen; staat er iets, dan wordt die regel oranje of rood en opent een tik <a data-hulp="check">Check mijn auto</a>. Gaat er iets mis, dan zegt de strook wat en staat er <b>Opnieuw</b> bij.</p>' +
        '<p><b>In de browser op een computer.</b> Kan je browser zowel een COM-poort als Bluetooth gebruiken (Chrome en Edge op Windows), dan vraagt PidLane één keer <b>Hoe is de adapter verbonden?</b> Kies <b>Bluetooth (BLE)</b> voor een BLE-adapter en <b>COM-poort (OBDLink MX+ of USB)</b> voor een gekoppelde MX+ of een kabel. PidLane onthoudt wat werkte; sluit je de lijst zonder te kiezen, dan komt de vraag terug.</p>' +
        '<p><b>Op een iPhone of iPad.</b> Safari en Chrome kunnen daar geen Bluetooth gebruiken. Open app.pidlane.nl in de browser-app Bluefy en gebruik een BLE-adapter, zoals de Vgate iCar Pro BLE of de OBDLink CX; de OBDLink MX+ werkt er niet. Koppel een Vgate niet in de Bluetooth-instellingen; in de lijst heet hij <b>IOS-Vlink</b>. Houd de app open en het scherm aan. Valt de verbinding weg, tik dan zelf op <b>Verbinden</b>. Bestanden sla je op via het deelvenster.</p>' +
        '<p><b>Een Vgate op Android.</b> Die meldt zich met twee namen: <b>Android-Vlink</b> (gewone Bluetooth) en <b>IOS-Vlink</b> (BLE). PidLane kiest zelf. Zelf wisselen doe je met een tik op de OBD-chip, onder <b>Bluetooth-ingang</b>; de app verbindt dan opnieuw. Vraagt Android bij Android-Vlink om een pincode, dan is het 1234, anders 0000.</p>' +
        '<p><b>De rustige stand.</b> Een Vgate geeft meer fouten dan een OBDLink MX+. PidLane meet er daarom rustiger mee: één sensor per vraag, met pauzes. Toerental, snelheid, belasting en gasklep gaan steeds mee, de andere sensoren om de beurt. Kijk je naar <b>Visueel</b>, dan vraagt hij toerental en snelheid twee keer zo vaak en komen de andere sensoren minder vaak langs; loopt er een opname of meting, dan niet. Codes van de fabrikant, bandenspanning en foutcodes van bijvoorbeeld ABS of airbag leest hij er niet mee. Een fout van de adapter telt nooit als een defect aan je auto. De AI wacht tot je sensoren genoeg gemeten zijn, hoogstens ongeveer een minuut; ook <b>AI Datalog</b> duurt daardoor langer als je veel sensoren kiest. Onder <b>Rustige stand</b> staat ook de firmware van de adapter, als hij die doorgeeft. Dit gaat vanzelf; wijzigen kan met een tik op de OBD-chip, onder <b>Rustige stand</b>.</p>' +
        '<p>Open je de app met een adapter die al eens verbond, dan telt de strook vijf seconden af: <b>Verbinden met je auto</b>, met <b>Nu verbinden</b> en <b>Annuleren</b>. Dat aftellen begint pas als je bent ingelogd, en ook als de verbinding wegviel terwijl de app op de achtergrond stond. Antwoordt de adapter niet, druk dan op de pair-knop van de adapter en tik op <b>Opnieuw</b>.</p>' +
        '<p>Zet je <b>Check na verbinden</b> aan (Meer → Mijn voorkeuren), dan opent <a data-hulp="check">Check mijn auto</a> na het verbinden vanzelf, <b>één keer per auto per dag</b>. ' +
        'Vindt hij niets, dan gaat de app na 5 seconden door naar Live; tik in het venster of op <b>Blijf hier</b> om te blijven. Tik je zelf op <b>Check mijn auto</b> en is alles in orde, dan ga je na 5 seconden vanzelf terug naar het hoofdscherm.</p>' +
        '<p><b>Instappen, starten, klaar.</b> Opent de app nadat de motor een kwartier of langer uit stond, dan verbindt hij vanzelf met je adapter, zonder vragen: niet het kenteken van de vorige keer (dit kan een andere auto zijn), maar het kenteken dat bij het chassisnummer hoort. Kent hij de auto nog niet, dan vraagt hij het kenteken pas na de check, als je stilstaat. Is de auto er nog niet klaar voor, dan zoekt hij een minuut lang zelf opnieuw. Met <b>Open als de auto start</b> (Meer → Mijn voorkeuren) opent de app ook vanzelf: koppel daar één keer de handsfree van je auto, of een BLE-adapter.</p>' +
        '<p>In hetzelfde scherm: <b>Probeer demo</b>, <b>Zonder adapter</b> en, als regel eronder, ' +
        '<b>Meekijken met een sessie</b> voor de expert die op afstand meekijkt. Zie <a data-hulp="delen">Delen en meekijken</a>.</p>',
      zie: ['verbinden-mislukt', 'status'] },

    { id: 'inrichten', groep: 'start', titel: 'De setup-wizard',
      icoon: 'kompas', kort: 'Eén keer per auto: de app leert je auto kennen en zet alles klaar.',
      tekst:
        '<p>Verbind je voor het eerst met een auto, dan staat de standaardset sensoren meteen aan en kun je rijden. In de strook bovenin staat dan <b>Inrichten</b> of <b>Niet nu</b>; later kan het altijd via <b>Meer → Setup-wizard</b>.</p>' +
        '<p>Inrichten loopt deze stappen af, eerst wat de adapter nodig heeft en daarna de vragen:</p>' +
        '<ul>' +
        '<li>🔒 <b>Toestemming</b> — het akkoord voor <b>Mijn voertuigen</b>, als je dat nog niet gaf.</li>' +
        '<li>🚗 <b>Leer de auto</b> — kenteken (sterk aangeraden: daarmee haalt de app merk, brandstof, APK en het onderhoudsschema op), brandstof, turbo en de kilometerstand. Geeft de auto zijn km-stand niet, dan vul je hem in.</li>' +
        '<li>⚡ <b>Adaptersnelheid</b> — hoeveel metingen per seconde je adapter haalt; de app kiest daarop het tempo.</li>' +
        '<li>📡 <b>Sensoren zoeken</b> — <b>Snel</b> gebruikt wat bij het verbinden gevonden is; <b>Grondig</b> probeert ook de fabriekssensoren van je model (1 à 2 minuten, contact aan).</li>' +
        '<li>📊 <b>Dashboard en weergave</b> — Mijn dashboard met een voorstel voor je auto, de rondgang, Slim visueel, Hyperlane of Overzicht.</li>' +
        '<li>🧾 <b>Bijhouden</b> — onderhoud, tankbeurten en conditie, met je laatste beurt en of de tank nu vol is. Daarna kun je het onderhoudsschema van je model opvragen; dat kost tegoed.</li>' +
        '<li>📷 <b>Foto</b> — een foto van je auto. Die blijft op je telefoon.</li>' +
        '</ul>' +
        '<p>Elke stap kun je overslaan. Sluit je de wizard halverwege, dan gaat hij later verder waar je bleef: via <b>Meer → Setup-wizard</b>, in <b>Mijn voorkeuren</b>, of bij je auto in <b>Mijn voertuigen</b> met <b>Opnieuw inrichten</b>.</p>' +
        '<p><b>De leerrit.</b> Bij je volgende rit leert de app je auto rijdend kennen: de versnellingen, de normale temperaturen en de laadspanning. Na een paar minuten rijden zie je een melding.</p>',
      zie: ['verbinden', 'meer'] },

    { id: 'verbinden-mislukt', groep: 'start', titel: 'Verbinden lukt niet',
      icoon: 'koffer', kort: 'Loop deze vier punten na, in deze volgorde.',
      stappen: [
        { i: 'zender', t: 'Bluetooth aan, contact aan?', u: 'brandt er een lampje op de adapter?' },
        { i: 'tablet', t: 'Sluit andere apps die de adapter gebruiken' },
        { i: 'ververs', t: 'Adapter tien seconden los, dan terug' },
        { i: 'laden', t: 'Opnieuw met <b>Plug in. Let\'s go.</b>' }],
      let: 'Zegt het scherm <b>Adapter reageert niet</b>? Zet de adapter op pair en tik op <b>Opnieuw verbinden</b>. Een protocol kiezen helpt dan niet.',
      tekst:
        '<ul>' +
        '<li>Staat Bluetooth aan? Staat het contact aan? Brandt er een lampje op de adapter?</li>' +
        '<li>Gebruikt een andere app de adapter? Sluit die eerst.</li>' +
        '<li>Trek de adapter even los, wacht tien seconden en steek hem terug.</li>' +
        '<li>Probeer opnieuw met <b>Plug in. Let\'s go.</b></li>' +
        '</ul>' +
        '<p>Zegt het verbindscherm <b>Adapter reageert niet</b>, dan is de verbinding er wel maar antwoordt de adapter niet. Meestal staat hij niet op pair of nog half uit. ' +
        'Zet hem aan of op pair en tik op <b>Opnieuw verbinden</b>. Een protocol kiezen helpt dan niet.</p>' +
        '<p>Lukt het nog steeds niet? <button type="button" data-hulp-doe="bug">🐞 Meld een bug</button> — ' +
        'de melding neemt je toestel, appversie en de laatste foutmeldingen van de verbinding vanzelf mee.</p>',
      zie: ['verbinden', 'contact'] },

    /* ─────────────── GEBRUIKEN ─────────────── */
    { id: 'check', groep: 'gebruik', titel: 'Check mijn auto',
      icoon: 'motor', kort: 'Foutcodes en keuringsstatus in ongeveer 30 seconden, samengevat in één stoplicht.',
      schema: { soort: 'legenda', delen: [
        { kleur: ['rood', 'oranje'], t: 'Rood of oranje', u: '<b>Zoek de oorzaak</b> meet en vraagt door tot er een oorzaak is' },
        { kleur: 'groen', t: 'Groen', u: '<b>Brede controle van de hele auto</b> kijkt verder dan de foutcodes' }] },
      let: 'Bewaar de codes eerst met <b>Bewaren</b>: na wissen zijn ze weg. Wissen kan alleen na een verse uitlezing, met contact aan, motor uit en de auto stil.',
      tekst:
        '<p>Leest de foutcodes en de keuringsstatus uit en zet de uitkomst in één stoplicht. Daaronder staan de codes en de vervolgstappen:</p>' +
        '<ul>' +
        '<li><b>Zoek de oorzaak</b> — bij rood of oranje: start <a data-hulp="onderzoek">het onderzoek</a>, met deze uitlezing als eerste stap</li>' +
        '<li><b>Welk onderdeel?</b> — welke onderdelen bij de codes en metingen passen</li>' +
        '<li><b>Vraag de AI om uitleg</b> — wat de codes betekenen, in gewone taal (gebruikt tegoed)</li>' +
        '<li><b>Brede controle van de hele auto</b> — eerst stilstaand, dan rijdend; per systeem een oordeel</li>' +
        '</ul>' +
        '<p><b>Bewaren</b> legt de uitlezing vast.</p>' +
        '<p>Wijst een code naar een onderdeel, dan staat eronder de knop <b>Wat betekent dit en wat kost het?</b> (onder <b>Welk onderdeel?</b> staat dezelfde knop bij elke verdachte). ' +
        'Je ziet wat het onderdeel doet, waar het zit, wat er gebeurt als je het laat zitten, of je nog kunt doorrijden en een prijsindicatie: onderdeel plus werkuren. Vaak staat er een goedkopere route bij die eerst geprobeerd kan worden. ' +
        'Onder <b>Rekenen met</b> kies je het uurtarief: een universele garage, een dealer of het tarief van je eigen garage. Die keuze geldt overal in de app, ook in de rapporten. ' +
        'Met <b>Deel met je garage</b> stuur je de kaart als tekst door; je kenteken en chassisnummer gaan niet mee. Het is een indicatie, geen offerte: de garage stelt de prijs vast. Merkcodes en hybridecodes krijgen geen bedrag.</p>' +
        '<p><b>Alle stuurapparaten</b> vraagt de foutcodes van ABS, airbag, versnellingsbak, instrumentenpaneel en carrosserie één voor één op. De gewone uitlezing hoort alleen motor en bak. ' +
        'Geeft een stuurapparaat geen antwoord, dan staat het er niet bij: dat betekent dat het op deze auto een ander adres heeft, niet dat er geen codes zijn. Alleen bij auto\'s met CAN (vrijwel alles vanaf 2008). De uitkomst staat daarna in <b>Rapporten</b>, en <b>Bewaren</b> neemt hem mee.</p>' +
        '<p>Blijft een zelftest lang na het wissen op <b>niet klaar</b> staan, of meldt de auto een code die bij een verkeerde instelling hoort, dan staat bij de keuringsstatus <b>Mogelijk software, geen kapot onderdeel</b>. Hetzelfde blok staat ook onder <b>Welk onderdeel?</b>. ' +
        'Dat betekent: een onderdeel is vervangen of weggehaald zonder dat de motorcomputer het weet. Vond de tellerstandcontrole in de stuurapparaten twee verschillende chassisnummers, dan telt dat ook als aanwijzing. PidLane past daar niets aan; het zegt wat er ingeleerd moet worden en met welke software dat bij dit merk kan.</p>' +
        '<p><b>Foutcodes wissen</b> kan alleen als de voorwaarden kloppen: een verse uitlezing, contact aan, motor uit en de auto staat stil. ' +
        'Niet op afstand. Klopt er iets niet, dan zegt het venster wat. Bewaar de codes eerst: na wissen zijn ze weg.</p>',
      zie: ['startscherm', 'rapporten', 'onderzoek'] },

    { id: 'onderzoek', groep: 'gebruik', titel: 'Zoek de oorzaak',
      icoon: 'microscoop', kort: 'Vertel wat je merkt; de app kiest hoe hij meet en zoekt de oorzaak.',
      tekst:
        '<p>Bij <b>Er is iets mis</b> kies je eerst <b>wat je merkt</b>: tik de tegels aan die passen (meer mag), of beschrijf het zelf — de app herkent wat je typt en neemt het mee. Heb je al een <b>foutcode</b> van de garage of een andere app, vul die dan in: hij telt als aanwijzing, de uitlezing van de auto beslist. Daarna kies je <b>wanneer</b> het speelt; daaruit volgt hoe de app meet. Met <b>Ik merk niets bijzonders</b> krijg je een algemene check.</p>' +
        '<p>Bij <b>Er is iets mis</b> eindigt je antwoord bij één knop: <b>🔎 Zoek de oorzaak</b>. Vanaf het niveau <b>Kenner</b> staan de losse metingen eronder. Het onderzoek werkt zoals een monteur: het stelt verdenkingen op uit je klacht, ' +
        'en kiest steeds de stap die er de meeste tegelijk kan bevestigen of uitsluiten. Tik bij het begin ook aan <b>wanneer het speelt</b> — koud, stationair, bij optrekken, bij regen: dat scheidt oorzaken die bij dezelfde klacht horen.</p>' +
        '<p>De eerste stap is de <b>snelle scan</b>: foutcodes, het <b>freeze frame</b> (de motor op het moment van de fout), het <b>bijstuurgeheugen</b> per cilinderbank, de tellers sinds de codes gewist zijn, en de trims uit je laatste rit of datalog. ' +
        'Wat daaruit blijkt staat onder <b>Wat de auto al wist</b> — bijvoorbeeld dat de codes kort geleden gewist zijn, of dat er een code aankomt die nog geen lampje geeft.</p>' +
        '<p>Merk je niets maar wil je het zeker weten? Kies bij <b>Er is iets mis</b> voor <b>Ik merk niets bijzonders</b>: dan krijg je de <b>🚦 Brede controle van de hele auto</b>, stilstaand en rijdend. Dezelfde knop staat bij een groene <a data-hulp="check">Check mijn auto</a>.</p>' +
        '<p>Komt en gaat het probleem (<b>Onvoorspelbaar, soms wel soms niet</b>), dan staat onder de conclusie <b>Vang het met een opname</b>: de app neemt op tot het gebeurt.</p>' +
        '<p>Kent de app het merk van je auto, dan toetst het onderzoek ook wat bij dat merk bekend is — een kettingspanner, een DSG, een roetfilter. ' +
        'Die verdenkingen staan erbij met <b>bekend bij dit merk</b> en komen eerder aan de beurt, maar zijn geen bewijs: alleen een meting, foutcode of antwoord telt. ' +
        'Bij een klacht doet alleen mee wat bij die klacht past. Wat de diagnosepoort niet kan zien, zoals roest of luchtvering, staat in het rapport onder <b>zelf nakijken</b>.</p>' +
        '<ul>' +
        '<li><b>Meten</b> — soms met een opdracht erbij, zoals gas geven tot 2500 tpm. Je ziet de sensoren live meelopen.</li>' +
        '<li><b>Zelftests</b> — de motorcomputer telt per cilinder hoe vaak hij overslaat, en meet katalysator en sondes tegen zijn eigen grens. Een cilinder die vaker overslaat dan de rest zie je zo vóór er een foutcode is. Niet elke auto levert dit; dan slaat het onderzoek de stap over. Onder de conclusie staan alle zelftests onder <b>Alle zelftests (mode 06)</b>.</li>' +
        '<li><b>Vragen</b> — wat geen sensor ziet, zoals de kleur van de rook.</li>' +
        '<li><b>Een andere richting</b> — wijst een foutcode of meting ergens anders naar, dan komt die verdenking erbij.</li>' +
        '</ul>' +
        '<p>Je ziet steeds de stap waar het onderzoek mee bezig is, en aan het eind de conclusie: wat bevestigd is, wat uitgesloten is en wat er nog openstaat.</p>' +
        '<p>Daaronder staat het <b>oorzakenbord</b>: elke verdenking met een balk, het aantal aanwijzingen ervoor (▲) en ertegen (▼), en het zwaarste bewijs met de gemeten waarde. Tik voor al het bewijs. Bij elke stap staat welke oorzaken hij <b>scheidt</b>; het plan van aanpak staat eronder als tijdlijn. ' +
        'Alleen in de <a data-hulp="garagemodus">garagemodus</a> komt de laaddrukproef, die tijdens het rijden vol optrekken vraagt.</p>' +
        '<p><b>Bewaren</b> legt het hele verloop vast; ' +
        '<b>Vraag de AI om uitleg</b> laat de AI ernaar kijken, en <b>Welk onderdeel?</b> toont de verdachte onderdelen.</p>' +
        '<p>Het onderzoek wijst aan, het vervangt geen monteur: laat een bevinding bevestigen voordat je onderdelen koopt.</p>',
      zie: ['check'] },

    { id: 'verzamelen', groep: 'gebruik', titel: 'Data verzamelen vóór een analyse',
      icoon: 'radar', kort: 'Eerst genoeg metingen, dan pas een oordeel van de AI.',
      tekst:
        '<p>Elke analyse die de AI om een oordeel vraagt, begint met hetzelfde scherm: <b>📡 Data verzamelen</b>. Dat geldt voor de AI-monteur, het AI-rapport, de brede controle, de verbruiksanalyse, onderhoud, de EV-check, de lange-rit-check en de diepe storingsanalyse. ' +
        'Je ziet per sensor de waarde binnenkomen; een ✓ betekent dat er genoeg metingen van zijn. Een waarde die nu al opvalt, krijgt meteen een kleur. Hoort er rijden bij, dan telt de ring de meting en het rijden elk voor de helft: stilstaand komt hij tot 50%.</p>' +
        '<p>Is er genoeg gemeten, dan staat er <b>Data verzameld</b> met bovenaan wat er opviel: rood is over de alarmgrens, oranje over de waarschuwingsgrens of buiten het gebruikelijke bereik. ' +
        'Daarbij staat het laagste en hoogste wat er gemeten is, en hoe vaak het buiten de grens kwam. Opvallend is nog geen defect: of het in deze toestand van de motor normaal is, weegt de AI.</p>' +
        '<p>Bovenaan staat <b>Samenhang</b>. Daar leest PidLane de meting zoals een monteur: eerst in welke toestand de motor was (koud of warm, stationair, rijdend, vollast), en dan alleen de controles die in díé toestand iets zeggen. ' +
        'De brandstoftrims bijvoorbeeld alleen bij een warme motor, en de laadspanning alleen stationair, want bij optrekken zakt die op veel auto\'s normaal even weg. ' +
        'Het zijn dezelfde controles als in het <a data-hulp="onderzoek">onderzoek</a>. Je ziet een aanwijzing met zijn bewijs (▲ ervoor, ▼ ertegen), wat de meting tegenspreekt, en wat in deze meting niet te beoordelen was en waarom.</p>' +
        '<ul>' +
        '<li><b>Laat de AI dit onderzoeken</b> — pas hier gaat er iets naar de AI, met precies wat je op het scherm zag. Dit kost tokens.</li>' +
        '<li><b>Langer meten</b> — meet nog een halve minuut door.</li>' +
        '<li><b>Sluiten zonder AI</b> — je hebt de meting gezien en er gaat niets weg.</li>' +
        '</ul>' +
        '<p>Wil je niet wachten, tik dan tijdens het meten op <b>Nu bekijken met wat er is</b>. Het rapport zegt dan zelf dat het op een kortere meting rust. ' +
        'Vraagt een analyse om rijden, dan staat er <b>Proefrit starten</b>; na de rit komt de analyse vanzelf terug.</p>' +
        '<p><b>Na een rit</b> (een proefrit of een caravanrit) komt de uitslag uit die rit, en is er een kwartier lang geen nieuwe meting nodig. Wil je toch vers meten, tik dan op <b>Opnieuw meten</b>. ' +
        'Heb je net een analyse gedaan, dan toont de volgende meteen de uitslag, tenzij hij meer sensoren nodig heeft. ' +
        'Bij de datalog, de proefrit, de caravan en de klimaatcheck is de eigen meting de bron: je ziet de uitslag daarvan, en daarna de vraag aan de AI. Zeg je nee, dan krijg je bij caravan en klimaat het rapport zonder AI-deel.</p>',
      zie: ['onderzoek', 'account'] },

    { id: 'accutest', groep: 'gebruik', titel: 'Accu en laadsysteem',
      icoon: 'accu', kort: 'Live laaddata, accutest, trend per start en wintervoorspelling. Een melding pas bij twee bewijzen.',
      tekst:
        '<p>Je opent de pagina met <b>Accutest</b> bij je actieve voertuig in Mijn voertuigen, door in Slim visueel op het <b>accu-lampje</b> rechtsboven te tikken, of met de kaart <b>Accu en laadsysteem</b> onder Voorbereiden of in het plan van de wizard. Er zijn vijf tabs:</p>' +
        '<ul>' +
        '<li><b>Live</b> — de accuspanning met de <b>gevraagde laadspanning</b> ernaast, de regelafwijking, en tegels voor de sensoren die het laden slim maken: gevraagde laadspanning, laadtoestand van de 12V-accu, accustroom, accutemperatuur en acculeeftijd. Ontbreekt er een, dan zoekt de pagina hem zelf in de bibliotheek van je voertuig, test hem één keer en zet hem <b>tijdelijk</b> aan zolang de pagina open is (zie <b>Meetvoorbereiding</b>). Bewaren doe je met <b>Sensoren instellen</b>.</li>' +
        '<li><b>Test</b> — vier stappen: hoe lang de auto stilstond (een rustmeting telt pas na 2 uur), de rustspanning, de spanning tijdens het <b>starten</b> met de curve erbij, en een <b>belastingproef</b> van 60 seconden met grootlicht, achterruitverwarming en blower vol aan.</li>' +
        '<li><b>Trend</b> — de spanning tijdens elke start tegen de grens voor die temperatuur, de startdip omgerekend naar 20 °C tegen de eerste starts van déze accu, de rustspanningen en een tabel van de starts. Na een nieuwe accu kies je <b>Nieuwe accu geplaatst</b>.</li>' +
        '<li><b>Winter</b> — met de weersverwachting van je winterprofiel: haalt de accu de koudste nacht? Met tips om pech te voorkomen.</li>' +
        '<li><b>Methode</b> — hoe de app oordeelt.</li>' +
        '</ul>' +
        '<p>Zolang de pagina open is, vraagt de app de accuspanning elke seconde op. Is een waarde even niet vers, dan zie je de laatste waarde grijs met hoe oud hij is. Onderaan elke tab maakt <b>Rapport genereren (PDF)</b> een rapport met het oordeel, de live waarden, de startcurve, de trend, de winter, de aanwijzingen en wat je nu kunt doen; het komt ook onder Rapporten.</p>' +
        '<p>Een auto met slimme laadregeling laadt bij een volle accu bewust laag. Daarom wordt een bevinding over de accu of de dynamo pas een melding bij <b>twee bewijzen</b>, of hetzelfde bewijs op twee verschillende dagen. Dit vervangt geen werkplaatstester.</p>',
      zie: ['winter', 'check'] },

    { id: 'status', groep: 'gebruik', titel: 'De statusknop bovenin',
      icoon: 'stoplicht', kort: 'Eén stip rechtsboven: de ernstigste kleur van auto-dossier, adapter, AI en de diensten samen.',
      schema: { soort: 'tegels', delen: [
        { i: 'map', t: 'Auto-dossier', u: 'wat PidLane over de auto weet' },
        { i: 'stekker', t: 'Adapter (OBD)', u: 'hoe de verbinding het doet' },
        { i: 'chip', t: 'AI-uitleg', u: 'of de AI bereikbaar is, en wat tokens zijn' },
        { i: 'zender', t: 'Diensten', u: 'storing bij het RDW, de AI of onze server' },
        { i: 'tandwiel', t: 'Achtergrond', u: 'wat er op de achtergrond loopt' }] },
      tekst:
        '<p>Rechtsboven staat één knop met een gekleurde stip en de naam van de auto, of <b>Niet verbonden</b>. ' +
        'De kleur is de ernstigste van auto-dossier, adapter, AI en de diensten samen.</p>' +
        '<p>Tik erop voor het oordeel (bijvoorbeeld <b>Alles in orde</b>) en vijf regels, elk met hoe het nu staat: <b>Auto-dossier</b> (wat PidLane over de auto weet, met het percentage en wat er nog leeg is), ' +
        '<b>Adapter (OBD)</b> (hoe de verbinding met de auto het doet), <b>AI-uitleg</b> (of de AI bereikbaar is; één gemiste verbinding onderweg maakt hem nog niet rood, pas twee op rij — tik erop voor wat de AI doet, hoe tokens werken en hoe je ze aanvraagt, en hoe je ze niet verspilt aan onvolledige data), <b>Diensten</b> en <b>Achtergrond</b> (wat er op de achtergrond loopt). ' +
        '<b>Diensten</b> kijkt elke vijf minuten of het RDW (kentekenregister), de AI en de PidLane-server het doen. Heeft een van hen een storing, dan wordt de stip oranje of rood en zegt de app één keer wat er stoort en wat nog wel werkt: de meting via de adapter werkt altijd. Tik op Diensten voor een venster met per dienst de stand, wanneer hij gecontroleerd is en wat je ervan merkt; daar staat ook Nu controleren. ' +
        'Een getal bij de statusknop zegt hoeveel dingen er lopen; Let op telt pas mee als hij iets zag of als je hem zelf aanzette. Een <b>rode stip</b> naast het getal betekent dat er een opname loopt. In het venster staan <b>Recorder</b> (tijd en aantal regels) en <b>Let op</b> dan als eigen regel; tik erop om ze te openen.</p>',
      zie: ['verbinden'] },

    { id: 'live', groep: 'gebruik', titel: 'Live',
      icoon: 'grafiek', kort: 'De metingen van nu. Kies bovenaan hoe je kijkt.',
      schema: { soort: 'tegels', delen: [
        { i: 'lijst', t: 'Overzicht', u: 'alle sensoren per categorie' },
        { i: 'ster', t: 'Slim', u: 'de standaard: een rondgang langs de categorieën' },
        { i: 'klok', t: 'Visueel', u: 'één vaste meter' },
        { i: 'grafiek', t: 'Grafiek', u: 'tot drie sensoren in de tijd' }] },
      tip: 'Een dubbeltik op een tegel verbergt hem. Hij wordt wel gewoon gemeten.',
      tekst:
        '<p><b>Live</b> in de onderbalk toont de metingen van de auto op dit moment. Bovenaan kies je hoe je kijkt: Overzicht, Slim of Visueel, en vanaf het niveau <b>Kenner</b> ook <b>Grafiek</b> (kiezen bij Meer → Startscherm aanpassen). ' +
        'Welke sensoren er gemeten worden kies je met <b>Sensoren</b> linksboven.</p>' +
        '<ul>' +
        '<li><b>Overzicht</b> — bovenaan een ring met het oordeel over alle sensoren samen: groen is alles normaal, oranje vraagt aandacht, rood is buiten de grens. Snelheid en toerental staan ernaast; schuif je naar beneden, dan blijft er een smalle balk met hetzelfde oordeel staan. Daaronder alle sensoren, per categorie (Rijden, Motor, Temperaturen, Brandstof, Uitlaat, Elektrisch). Bij een hybride of elektrische auto staat Elektrisch boven Motor; staat de motor stil (rijden op de accu, start/stop), dan zeggen toerental, belasting en de andere motorwaarden <b>uit</b> in plaats van 0. ' +
        'Per sensor één rij met een balkje: het groene stuk is normaal voor die sensor, het streepje is nu. Valt hij erbuiten, dan kleurt hij oranje of rood ' +
        'met een korte uitleg eronder, en zegt de kop van de categorie hoeveel er afwijken. Bij een hybride of elektrische auto staat Elektrisch bovenaan. ' +
        'Onder <b>Sensoren</b> kies je met <b>Compact</b> en <b>Ruim</b> rijen of grotere tegels. Hoogstens vier rijen krijgen een trendlijn: ' +
        'wat je zelf vastzet met het grafiekje achter de regel, en verder wat op dat moment het meest beweegt.</li>' +
        '<li><b>Slim</b> — de standaard. Slim opent als <b>rondgang</b>: elke 10 seconden een andere categorie (Motor en rijden, Temperaturen, Brandstof en mengsel, Lucht en turbo, Uitlaat en emissie, Elektrisch), en elke categorie heeft één of meer pagina\'s met sensoren die je tegen elkaar afleest — bijvoorbeeld <b>Van pedaal tot motor</b> (pedaal, gasklep en belasting naast elkaar), <b>Mengsel</b> (lambda en brandstoftrims) en <b>Sondes en katalysator</b>. Onder de titel staat in één regel wat de waarden samen zeggen, zoals of de dynamo laadt of de turbo blaast. Een pagina past altijd op één scherm: is hij vol, dan worden eerst de staven en de ring kleiner en daarna de getallen; heeft hij maar een paar sensoren, dan komen er verwante bij — bij de brandstofdruk bijvoorbeeld de belasting en de brandstoftrim. ' +
        'Een categorie toont de sensoren die aan staan; staan er sensoren uit die erbij horen, dan zegt een knop onderaan de pagina hoeveel en zet hij ze met één tik aan (ook via het <b>tandwiel</b> → <b>Zet ze aan</b>). Bovenaan staat een ring met het icoon van de categorie, in de kleur van het oordeel, met snelheid en toerental ernaast. Onder de titel staat per pagina een stip; de brede stip is deze pagina en loopt vol tot de volgende komt. Links ervan zit de pauzeknop, rechts het <b>tandwiel</b>. Tik op de naam van de categorie, veeg, of druk op een laptop op ← of → om zelf verder te gaan (die categorie blijft dan even staan); <b>pauze</b> houdt hem vast tot je op <b>▶</b> tikt. ' +
        'Elke categorie heeft zijn eigen weergave: koppel, gaspedaal, gasklep, katalysatoren en sondes per bank als meters naast elkaar, de trims en de lambda als balk vanuit het midden, het verbruik en de luchtmassa groot met een lijn van de laatste minuut, de lambdasondes met een streep op hun omslagpunt, en de rest als rij met het normale bereik in groen. ' +
        'Wordt een waarde rood, dan springt de rondgang naar die categorie en blijft daar tot het weer normaal is. ' +
        'Met het <b>tandwiel</b> kies je de wisseltijd (5 tot 30 seconden) en welke categorieën meedoen; dat kan ook in <b>Mijn voorkeuren</b> bij <b>Rondgang in Slim</b>. ' +
        'Onder elke categorie zet je met <b>＋ Sensor</b> zelf een sensor erbij, ook een eigen code; hij komt dan op de laatste pagina van die categorie en nergens anders, en gaat aan als hij uit stond. Tik op zijn naam om hem weer weg te halen. ' +
        '<b>Mijn dashboard</b> onderaan het blad van het tandwiel zet de rondgang uit en toont je eigen tegels, die je met <b>Aanpassen</b> inricht; <b>🔁</b> zet de rondgang weer aan.</li>' +
        '<li><b>Visueel</b> — één vaste meter. De naald toont het toerental; boven de versnelling lopen tien schakellampjes op naar het zuinige schakelpunt, met een ▲ als het tijd is om op te schakelen (tik op de versnelling, of <b>Mijn voorkeuren → Schakeladvies op de meter</b>, om ze aan of uit te zetten); bij een hybride of elektrische auto, en bij een auto die geen toerental geeft, toont hij hoeveel vermogen je met het gaspedaal vraagt. Links van nul, in groen, staat de laadzone: gas los en afremmen, wanneer een hybride energie terugwint. Dat is een schatting uit de vertraging, geen gemeten laadstroom. In de onderrand staan twee bogen, zoals in je dashboard: links het koelwater, rechts de brandstof, koud en leeg onderaan. Onder de snelheid staat in grote cijfers het verbruik van dit moment, en linksonder het bereik met deze tank (daarvoor is de tankinhoud uit Mijn voertuigen nodig; zonder staat er je rit, in kilometers en minuten). Tik op een boog, het getal of het vak linksonder om zelf te kiezen wat daar staat; op een boog kunnen alleen sensoren met een vaste schaal, <b>Automatisch</b> zet de plek terug. Een sensor zonder bruikbaar minimum en maximum (zoals de raildruk) staat onderaan die lijst, met de reden erbij: tik erop om zelf een schaal in te vullen. Een eigen sensor in % krijgt vanzelf 0 tot 100. Met <b>tandwiel</b> naast een sensor in die lijst stel je in hoe hij er in Visueel en zijn weergaven uitziet: de <b>eenheid</b>, <b>vermenigvuldig met</b> (kPa naar bar: een honderdste, dus nul komma nul één), een eigen <b>minimum</b> en <b>maximum</b> in die eenheid, en het aantal <b>decimalen</b>. Dat geldt voor die sensor op elke plek; de meting zelf, de waarschuwingen en de opname blijven in de eenheid van de app. <b>Standaardweergave</b> zet hem terug. Het gaspedaal toont in elke weergave hoeveel je het intrapt: met de voet los is dat 0, ook als de sensor zelf in rust rond de 15 à 20 % staat. Het brandstofpeil is gedempt (de laatste drie metingen), zoals de meter in je auto, zodat het niet meeklotst bij optrekken of in bochten; ' +
        'rechtsboven de accu (bij een hybride de aandrijfaccu én de 12V-accu), rechtsonder een autootje met de vier banden. ' +
        'Veeg over de meter naar links of rechts (op een laptop: sleep met de muis, of druk op ← of →) om te wisselen tussen de weergaven: Basis, Hyperlane, Röntgen, Analoog, Ritlandschap, Rust en Klassiek, en bij een hybride of elektrische auto ook Vermogen. ' +
        '<b>Röntgen</b> kijkt dwars door je motor heen: zuigers, krukas, nokkenassen en kleppen draaien mee met je echte toerental, veertig keer vertraagd zodat je het kunt volgen. Hoe zwaarder je de motor belast, hoe feller de verbranding. Laat je het gas los en gaat er geen brandstof meer in, dan gaat het vuur uit en staat er <b>Geen brandstof, je rolt gratis</b>. Het koelwater om de cilinders kleurt van blauw (koud) via groen (op temperatuur) naar rood (te warm), en de lijnen wijzen aan bij welk deel een getal hoort. Links staat wat erin gaat: de inlaatlucht, de druk in de inlaat (rond 30 kPa bij stationair, rond 100 bij vol gas, meer als een turbo meeduwt) en de brandstofdruk in bar. Rechts staat wat eruit komt: de uitlaat met de <b>katalysator</b>, die feller gloeit naarmate hij heter is, en een lambdasonde ervoor en erna. Een sonde licht blauw op bij een arm mengsel en oranje bij een rijk mengsel. Bij veel benzineauto’s wisselt de voorste steeds en blijft de achterste rustig; dat is normaal. Boven 900 graden meldt hij <b>Katalysator te heet</b>. Je ziet alleen getallen die je auto geeft, en staat je telefoon rechtop, dan ligt de uitlaat onder het blok. Staat er een foutcode voor overslaan of een injector, dan kleurt die cilinder rood. Kan jouw motor bij rustig rijden cilinders uitzetten, zet dan bij Mijn voertuigen, onder Profiel aanpassen, <b>Kan de motor cilinders uitzetten?</b> op Ja. Rijd je warm en rustig, dan doven die cilinders: geen vuur en de kleppen dicht, terwijl de zuigers meelopen. Er staat <b>Rijdt waarschijnlijk op 2 cilinders</b>, want een auto geeft dit niet door: het is een schatting uit belasting, toeren en koelwater. De app tekent een motor met jouw aantal cilinders, uit het RDW of uit de motornaam bij Mijn voertuigen; is dat onbekend, dan tekent hij er vier en staat dat erbij. Het is een tekening en geen scan: welke cilinder op dit moment ontsteekt, geeft een auto niet door. Een volledig elektrische auto heeft deze weergave niet. ' +
        '<b>Analoog</b> is een sportmeter: een naald over een brede ring met het toerental (bij een hybride of elektrische auto wat je met het gaspedaal vraagt), in het midden de snelheid, de versnelling en de kilometers van deze rit, en eromheen koelwater, tank, motorolie of inlaatlucht, en het verbruik, voor zover je auto ze geeft. Overdag is de ring wit, na zonsondergang donker, zodat hij niet verblindt; dat gaat vanzelf, op de zonnestand in Nederland en zonder je locatie. ' +
        '<b>Vermogen</b> is één ring: oranje is wat je van de motor vraagt, in kW als je auto dat geeft en anders als percentage van het gaspedaal; de kW-schaal loopt tot het vermogen van je auto uit Mijn voertuigen. Laat je het gas los, dan loopt de ring groen de andere kant op. <b>Je rolt gratis</b> staat er alleen als het verbruik dan echt nul is, anders staat er <b>Gas los</b>. Eronder of ernaast staan het verbruik, het bereik, het koelwater en je hoogste vermogen. Een hybride of elektrische auto opent hier, tot je zelf een andere weergave kiest: groen is dan terugwinnen, het woord zegt EV, Motor, Laden of Stil, en je ziet de aandrijfaccu, het bereik (brandstof plus accu) en welk deel van deze rit je elektrisch reed. ' +
        '<b>Ritlandschap</b> tekent de weg die je net reed als een lint van licht, met wat hij kost: rechts vooraan ben je nu, naar links ligt wat achter je ligt. Met de telefoon vast in de houder en na <b>Nulstellen</b> is het de echte weg: omhoog is klimmen, omlaag is dalen, en bovenin staat groot hoe steil het nu is. De kleur is je verbruik: blauw is minder dan je gemiddelde van deze rit, wit is gemiddeld, oranje is meer, en grijs is nog niet gemeten. Onderin staat wat <b>Klimmen</b>, <b>Vlak</b> en <b>Dalen</b> je deze rit kosten, zodra je van elk minstens 300 meter reed. Het witte streepje is je gemiddelde. De weg kantelt mee, en het cirkeltje toont je G-kracht. Zit de telefoon niet vast, dan staat je verbruik groot bovenin en is de hoogte van de weg je verbruik; dat staat erbij. Met de knop linksboven wissel je de achtergrond, net als bij Hyperlane. Staat de rijsituatie <b>caravan</b> of <b>beladen</b> aan, dan staat het rijadvies groot onder de helling (bijvoorbeeld <b>Schakel terug naar 3</b>), met een strook onderin voor versnelling, belasting en temperaturen; met een caravan ook je limiet, en die wissel je met een tik. Een pauze van meer dan een kwartier begint een nieuwe rit. ' +
        '<b>Rust</b> toont alleen je snelheid, met een lijn die breder wordt met de toeren. Hij kleurt pas als er iets is: een koude motor of te heet koelwater; een lampje verschijnt alleen als het waarschuwt. ' +
        '<b>Klassiek</b> is voor een oudere auto met weinig sensoren: bovenin de snelheid, de versnelling met eromheen het toerental, en de last en het gas als twee staande balkjes; daaronder alleen de temperaturen die je auto geeft (koelwater, inlaatlucht, accu), met een groene band voor wat normaal is. Onderin het <b>werkgebied</b>: een raster van last tegen toerental dat laat zien waar de motor deze rit draaide, met een oranje ringetje voor nu. Een pauze van meer dan tien minuten begint een nieuwe rit. Eronder de <b>trim per gebied</b>: hoeveel brandstof de motor bijstuurt bij stationair, deellast en zware last, alleen gemeten met een warme motor. Het verschil zegt waar je moet zoeken: alleen arm bij stationair past bij valse lucht, alleen arm bij zware last bij de brandstoftoevoer. En de <b>lambdasonde voor de kat</b>: die hoort heen en weer te gaan tussen arm en rijk. Geeft je auto geen trims of geen sonde (een diesel nooit), dan staan die kaarten er niet. <b>Hyperlane</b> is de blikvanger, het mooist liggend op volledig scherm (⛶): een lichttunnel die meestroomt met je snelheid, links het toerental en rechts de snelheid, en een kleur die meegaat met hoe je rijdt — blauw als je rustig rijdt, via violet naar oranje en rood bij hoge toeren. Vanuit stilstand meet hij vanzelf je tijd van 0 naar 100. Het beeld past zich aan wat er gebeurt: met een koude motor is het ijsblauw en vullen de randen zich terwijl hij opwarmt; bij hard remmen kleurt de onderkant rood; in stilstand ademt de tunnel en staat de klok in het midden; na een tijdje gelijkmatig rijden wordt het rustiger (<b>Cruise · zen</b>); en wordt het koelwater te heet, dan pulseert alles rood. In de bocht leunt de tunnel mee als je telefoon vast in de houder zit, en ’s avonds na 21 uur is het beeld gedimd. Op een <b>tablet</b> liggend op volledig scherm wordt Hyperlane een <b>cockpit</b>: linksonder de G-kracht in een cirkel met een lichtspoor en je hoogste G, met ernaast gas en rem als twee balken zoals bij de Formule 1; in het midden de temperaturen (koelwater, motorolie, inlaatlucht, katalysator en bakolie, voor zover je auto ze geeft); rechtsonder een autootje van licht dat helling en kanteling laat zien (telefoon of tablet vast in de houder); bovenin een grafiek van de laatste minuut; en in de ringen de turbodruk en de motorbelasting. Heeft je auto een eigen sensor voor het rempedaal, dan neemt de rembalk die vanzelf; tik op de rembalk om zelf een sensor te kiezen. Zonder sensor staat er REM ~ en is de balk geschat uit hoe hard je afremt. Wat voorop staat wisselt mee: rijdend de G-kracht en de pedalen, stilstaand en met een koude motor de temperaturen. Tik bij stilstand op een onderdeel om het groot te zien, en nog eens om terug te gaan. De rand van het scherm licht rood op als iets te heet wordt, en oranje als je flink gas geeft terwijl de motor nog koud is. Wordt de tablet warm of is de accu bijna leeg zonder lader, dan tekent de achtergrond zuiniger (ZUINIG bovenin). Onderin loopt een <b>lichtbalk</b> met je tank leeg, met het bereik en het verbruik erbij (oranje onder 25%, rood onder 10%). Start je de motor terwijl Hyperlane open staat, dan zie je de <b>power-up</b>: de accuspanning in rust, de dip tijdens het starten en het laden daarna. In de bocht tekent je G-kracht een lichtspoor over de tunnelvloer. Sta je stil na een <b>mooie run</b> (minstens 3 km en 3 minuten rijden sinds de vorige stilstand, of een gemeten 0–100), dan verschijnt het <b>scorebord</b> met je topsnelheid, beste 0–100, hoogste toerental, gemiddelde snelheid, verbruik, afstand en rijtijd, met eronder het verloop van je snelheid. Vanaf je derde run staat bij elke tegel de vergelijking met je vorige runs: groen is beter, rood slechter. Van stoplicht tot stoplicht verschijnt het niet. Tik op het bord om het weg te halen; met het knopje 🏁 zie je op elk moment het overzicht van de hele rit. Bij een bekend merk krijgt Hyperlane de kleuren van dat merk, met de merknaam klein bovenin. In het midden staat het getal dat er op dat moment toe doet: normaal het verbruik van nu, bij stevig optrekken, vol gas of remmen de kracht in g, tijdens een 0–100 de tijd, met een koude of te hete motor het koelwater, en in stilstand de klok. Een getal blijft minstens een paar seconden staan voordat er een ander komt; alleen een te heet koelwater en de 0–100 gaan meteen voor. De versnelling staat klein naast de rijstijl. Tik op de rijstijl boven het midden om zelf een <b>stand</b> te kiezen. <b>Auto</b> wisselt vanzelf mee met wat er gebeurt (Stil, Cruise · zen, Motor koud en zo verder); de rijstijl heeft dan AUTO ervoor, zoals AUTO · ECO. Die wisselt niet bij elk tikje gas: een sportievere stijl verschijnt na ruim een seconde, een rustigere pas na een paar seconden. Tijdens het kiezen gaan de lampjes voor motor en accu even uit beeld. <b>Eco</b> toont onder het midden het gas, de motorbelasting en het koelwater; <b>Sport</b> de motorolie, de inlaatlucht (bij een diesel de laaddruk) en de belasting, met de schakellampjes op de rode streep en geen verbruik in het midden; <b>Cruise</b> het koelwater, de motorolie en de accu. De stand die je kiest blijft staan, ook na het sluiten van de app; een te heet koelwater, de begrenzer en de 0–100 gaan altijd voor. Kan je adapter het makkelijk aan, dan meet de app de sensoren van alle standen alvast mee, zodat wisselen meteen een getal geeft; met een tragere adapter alleen die van de stand die je kiest. Heeft je auto een sensor niet, dan staat er een streepje; tik erop om zelf een sensor te kiezen. Boven de rijstijl lopen de <b>schakellampjes</b> op naar het moment om op te schakelen: bij rustig rijden het zuinige schakelpunt, bij vol gas vlak onder de rode streep. Rijd je met een caravan of beladen (rijsituatie caravan), dan lopen ze bij vol gas naar de bovenkant van het koppelbereik: rond 4500 toeren bij benzine, 3500 bij diesel. Op dat punt knipperen ze en verschijnt er een rood pijltje ▲ naast de versnelling; in de hoogste versnelling komt er geen pijltje. Wil je liever de versnelling groot in het midden, tik dan op het grote getal (op volledig scherm ook op het knopje <b>Slim</b> linksboven); tik nog eens voor het slimme getal terug. Weet de app de versnelling even niet, bijvoorbeeld tijdens het schakelen, dan blijft de laatste staan. Een te heet koelwater komt altijd in het midden. Met het knopje linksboven kies je de achtergrond: <b>Aurora</b> (zachte lichtsluiers), <b>Hartslag</b> (een hartslaglijn zoals op een monitor; de slagen komen sneller naarmate de motor harder draait, rustig en zonder schokken), <b>Pulsen</b> (alleen een lichtring bij schakelen, remmen of de begrenzer), <b>Sterren</b> (schuiven mee met de G-kracht), <b>Stil</b> (geen achtergrond, spaart de accu) of <b>Tunnel</b> (altijd de tunnel). De vorm die je kiest blijft staan, ook als je stilstaat; de bewegende tunnel zie je alleen als je Tunnel kiest. Kies je op een plek zelf een andere sensor, ook op een ring, dan staan de naam en eenheid van die sensor erbij; die waarde telt dan niet mee voor de kleur, de scènes of de 0–100. Helling, kanteling en G-kracht komen van de sensoren van je telefoon: zet de telefoon in de houder, de auto stil op vlakke grond, en tik bij Ritlandschap op <b>Nulstellen</b>. Pas dan, en alleen zolang de telefoon stil in de houder zit, tellen deze metingen mee in rapporten en analyses; ligt hij op schoot of los in een vakje, dan zijn ze heel dof en tellen ze niet mee. Zit de telefoon vast, dan beslist de helling bij de <b>caravanrit</b> of je klimt, daalt of vlak rijdt (het label toont dan de hoek, bijvoorbeeld ⛰️ Klim · +3.2°), en zegt de <b>proefrit</b> per fase of de weg bergop, bergaf of heuvelachtig was. Zonder vaste telefoon schatten ze dat zoals voorheen uit belasting en snelheid; het caravanrapport zegt welke van de twee het was. Is bij Hyperlane of Klassiek een plek leeg of wil je er iets anders zien, tik er dan op en kies zelf een sensor; <b>Automatisch</b> zet hem terug. Een eigen sensor met dezelfde naam (zoals een motorolietemperatuur uit Mijn voertuigen) vult de plek ook vanzelf. ' +
        'De app onthoudt je keuze.</li>' +
        '</ul>' +
        '<p><b>Let op tijdens het rijden</b> kijkt vanzelf mee, vanaf een minuut na het verbinden. Je ziet er niets van tot er iets is: een foutcode die nog geen lampje geeft, een sensor die wegvalt, een motor die te warm wordt. Uitzetten doe je in zijn venster (Rit starten → <b>Nee, gewoon rijden</b>); de app onthoudt dat.</p>' +
        '<p>Ziet hij iets, of zette je hem zelf aan, dan staat hij <b>onder de meter bij Visueel</b>: een ring met een stukje per controle (grijs nog niet aan bod, groen gecontroleerd, oranje zag iets), met ernaast of het motorlampje brandt en hoeveel foutcodes de auto bewaart. Tik erop voor de waarschuwingen, de knop <b>Rapport nu</b> en om hem aan of uit te zetten. Let op en caravanrit staan nooit tegelijk aan: start de caravanrit, dan gaat de rit-monitor uit, want de caravanrit bewaakt de rit zelf. Zet je de rit-monitor aan met de knop in zijn venster, dan gaat de app meteen naar Visueel. ' +
        'Dit paneel staat alleen bij <b>Visueel</b>. Heeft hij niets te melden, dan staat hij op de andere schermen alleen in het statusvenster rechtsboven. Meldt hij iets, of loopt de caravanrit, dan staat rechtsonder één regel, zoals “🛡️ Let op · 1 melding” of “🚐 Caravanrit · 12:05 · 8,4 km · max 90 km/u”. Tik erop om naar Visueel te gaan. ' +
        'Met de rijsituatie <b>Caravan</b> of <b>Beladen</b> staat er het <b>trekpaneel</b>: de helling (gemeten als de telefoon vast in de houder zit, anders geschat), het schakeladvies met de versnelling waar je naartoe moet, de belasting met hoe lang die de laatste vijf minuten zwaar was, en de temperaturen met hun trend. ' +
        'Bij <b>Caravan</b> start de caravanrit vanzelf zodra de adapter klaar is, en stopt hij met een rapport als je de rijsituatie uitzet of de rit beëindigt. Tik op het rode bord om je maximumsnelheid met caravan te kiezen (80, 90, 100 of 110).</p>' +
        '<p>Een nieuwe bevinding komt even als balk bovenin. Tik erop om alle bevindingen te zien; daarna staat hij als <b>Bevindingen</b> op de rail onder de meter.</p>' +
        '<p>Een dubbeltik op een tegel verbergt hem. Hij wordt wel gewoon gemeten en staat daarna in een strook om terug te halen.</p>' +
        '<p>Een automatische bevinding verberg je met het <b>✕</b> of een dubbeltik. De AI krijgt hem nog mee; terughalen doe je via <b>bekijk alles</b>.</p>' +
        '<p>Niet elke regel geldt voor elke auto: een motor met slimme laadregeling laadt bij een volle accu bewust onder 13 V, en sommige motoren draaien bewust 105–110 °C warm. Weet de app dat van jouw auto niet, dan zegt hij <b>niet te beoordelen</b> in plaats van een fout, en de AI trekt er dan ook geen conclusie over. Bij <b>bekijk alles</b> staat onder <b>Niet te beoordelen op deze auto</b> wat dat is, soms met een vraag. Je antwoord (<b>Ja</b> of <b>Nee</b>) onthoudt de app voor deze auto. Klinkt een bevinding met "niet zeker voor deze auto", dan is het een aandachtspunt en geen vastgesteld defect.</p>' +
        '<p>Vanaf het niveau <b>Kenner</b> staat onder de meters <b>⏺ Opnemen</b>, in de garagemodus ook <b>◉ Bewaken</b>. Delen en meekijken start je via <b>Meer → Expert op afstand</b>, in het verbindscherm, of verbonden met <b>Laat meekijken</b> op Home. ' +
        'Bij Visueel staan Opnemen en Bewaken er niet: daar start je ze met <b>Alles opnemen</b> en <b>Waakronde</b> vanuit het vak onder de meter. ' +
        'Basis en Klassiek hebben de look van Hyperlane: een achtergrond die je met het knopje linksboven kiest (Aurora, Pulsen, Sterren, Stil of Tunnel) en een kleur die meegaat met hoe je rijdt. Met de knop <b>volledig scherm</b> vult hij het hele scherm. Het ✕ of de terugknop brengt je terug naar de gewone weergave.</p>' +
        '<p><b>Kaartvak voor Maps</b>: houd je telefoon rechtop, kies <b>volledig scherm</b> bij Basis, Rust of Analoog en tik op de routeknop naast het ✕. Onderin komt een kader vrij voor het kleine venster van Google Maps. Start je route in Maps, ga terug naar PidLane en sleep het venster in het kader. Met ⇄ wissel je van kant, met ⤢ maak je het kader groter. Ernaast staan je eigen vak, de banden en de cijfers van de rit.</p>' +
        '<p>Bij een hybride die elektrisch kan rijden passen de weergaven zich aan: Hyperlane toont in de grote ring het gevraagde vermogen (rechts van nul) en het terugwinnen (links), en Vermogen kleurt groen zolang hij terugwint. Een mild hybride rijdt niet elektrisch en krijgt de gewone weergaven.</p>',
      zie: ['opnemen', 'delen'] },

    { id: 'opnemen', groep: 'gebruik', titel: 'Opnemen',
      icoon: 'opname', kort: 'Leg vast wat de auto doet terwijl het probleem gebeurt.',
      stappen: [
        { i: 'schuif', t: 'Tik op <b>⏺ Opnemen</b> en kies de sensoren, of <b>Alle sensoren</b>' },
        { i: 'opname', t: 'Tik op <b>Start opname</b>' },
        { i: 'route', t: 'Rijd en laat het probleem gebeuren' },
        { i: 'stop', t: 'Stop de opname' }],
      tekst:
        '<p><b>⏺ Opnemen</b> staat vanaf het niveau <b>Kenner</b> onder de meters bij Live. Kies de sensoren, tik op <b>Start opname</b>, rijd en laat het probleem gebeuren. ' +
        'Stop daarna de opname.</p>' +
        '<p>Weet je niet welke sensor je nodig hebt? Kies <b>Alle sensoren</b>: dan legt de app elke seconde alles vast, ook uren lang, en met <b>Analyse</b> lees je de opname terug.</p>',
      zie: ['live', 'rapporten'] },

    { id: 'delen', groep: 'gebruik', titel: 'Delen en meekijken',
      icoon: 'persoon', kort: 'Je monteur of een kenner kijkt live mee, waar hij ook is. Alleen lezen.',
      schema: { soort: 'stroom', delen: [{ i: 'auto', t: 'Jouw auto' }, { i: 'tablet', t: 'Jij' }, { i: 'slot', t: 'PidLane-server' }, { i: 'tablet', t: 'Expert' }] },
      stappen: [
        { i: 'start', t: 'Tik op <b>Start delen</b>' },
        { i: 'zender', t: 'Kies hoe de expert binnenkomt', u: 'Code, QR, Link of Plakcode' },
        { i: 'stop', t: 'Klaar? Tik op <b>Stop delen</b>' }],
      let: 'Deel de code alleen met iemand die je vertrouwt.',
      tekst:
        '<p><b>Laat iemand meekijken</b> (in Meer onder Expert op afstand, in het verbindscherm, of verbonden op Home onder de hoofdknop) laat je monteur of een kenner live meekijken, waar hij ook is. Handig als de klacht alleen onderweg optreedt of de garage ver weg is. De expert ziet je sensordata en kan zelf waarden en foutcodes opvragen — ' +
        'alleen lezen: op afstand kan er niets aan de auto veranderd worden.</p>' +
        '<ol>' +
        '<li>Tik op <b>Start delen</b>.</li>' +
        '<li>Kies hoe de expert binnenkomt: <b>Code</b> (voorlezen), <b>QR</b> (scannen), <b>Link</b> (WhatsApp of mail) of <b>Plakcode</b>. ' +
        'Alleen die manier staat dan in beeld; de app onthoudt je keuze.</li>' +
        '<li>Kijkt er een expert mee, dan opent het <b>meekijkscherm</b>: of je telefoon live data levert, welke waarden de expert ziet en wat hij opvraagt. Laat het open staan — gaat de app naar de achtergrond, dan stopt de live data. <b>Verberg</b> mag; de knop 📡 bovenin brengt het terug.</li>' +
        '<li>Klaar? Tik op <b>Stop delen</b>.</li>' +
        '</ol>' +
        '<p><b>Twee niveaus.</b> Met de code krijgt de expert <b>basistoegang</b>: meekijken, waarden en foutcodes lezen, en een <b>snelle scan</b> (foutcodes, zelftests, monitortests). ' +
        'Die snelle scan start vanzelf als de expert binnenkomt en de app nog niets van je auto weet. ' +
        'Wil de expert meer — een opname, een AI-analyse (die gebruikt jouw tegoed) of je auto <b>volledig in kaart</b> brengen (enkele minuten, de auto staat stil) — dan vraagt hij <b>volledige toegang</b> en tik jij op <b>Toestaan</b> of <b>Weigeren</b>. ' +
        'Volledige toegang vervalt bij een verbindingsprobleem, tenzij je <b>Tot ik stop met delen</b> aanvinkt; met <b>Terug naar basis</b> zet je hem zelf terug. Foutcodes wissen kan op afstand nooit.</p>' +
        '<p>Ben je de verkoper of garage die adapter en account levert? Tik bij <b>Ik ben de expert</b> op <b>Koppelcode voor een klant</b> en geef de code aan je klant; hij vult hem in bij Mijn voertuigen → Vaste expert.</p>' +
        '<p>Ben jij de expert? Tik in het verbindscherm, of met de garagemodus aan in Meer, op <b>Ik ben de expert</b> en typ de code, of plak de link die je kreeg.</p>' +
        '<p>Bij het verbinden ziet de expert meteen wat de app al over de auto weet: waar eerst naar te kijken (foutcodes en monitortests, met de bekende zwakke plekken van het merk erbij), de foutcodes met hoe vaak en wanneer ze opkwamen, wat er eerder op deze auto gezien is, en de titels van eerdere rapporten. De tekst van een rapport gaat pas mee als de expert op <b>Lees</b> tikt. Het chassisnummer gaat niet mee, alleen een pseudoniem.</p>' +
        '<p>Kijk je mee op een <b>laptop</b>, dan opent het venster na het inloggen vanzelf als werkplek over het hele scherm: links de auto en wat nu afwijkt, in het midden wat er al gedaan en gevonden is, rechts procedures voor deze auto (meetstappen in PidLane, werkplaatsacties en het controleplan per foutcode). De garagemodus gaat dan vanzelf aan. Met de knop <b>Expertweergave</b> bovenin wissel je tussen automatisch (de app meet of het een laptop is), aan en uit.</p>' +
        '<p>De data loopt via de beveiligde PidLane-server. De link verloopt vanzelf met de sessie.</p>',
      zie: ['live'] },

    { id: 'rapporten', groep: 'gebruik', titel: 'Rapporten',
      icoon: 'rapport', kort: 'Alles wat PidLane heeft vastgelegd, ook als PDF.',
      tekst:
        '<p>De tab <b>Rapporten</b> toont wat PidLane in deze sessie heeft vastgelegd, zoals bewaarde uitlezingen en analyses.</p>' +
        '<p>Met de garagemodus aan staat bovenaan <b>Rapport aanvragen</b>: een overzicht van alle rapporten die PidLane kan maken, met per rapport wat het meet en hoe lang het duurt. <b>Start</b> begint de test die het rapport vult; de uitslag komt daarna hier te staan. Een rapport dat aan de auto meet, start pas als de adapter verbonden is. Een rapport met onbruikbare gegevens (een waarde die niet berekend kon worden, of een grens van 0 tot 0) wordt niet gemaakt: je krijgt een melding met de reden.</p>' +
        '<p>Bij een AI-analyse maakt <b>Download PDF</b> altijd hetzelfde rapport: een voorblad met het oordeel in het kort, dan de auto, de vraag, de staat van de auto (foutcodes, keuringsstatus, een stoplicht per systeem), het testplan, de meting met een grafiek per sensor, de mogelijke oorzaken met wat ervóór en ertegen pleit, de conclusie met advies, en de grenzen van de meting. Achterin staan de meetwaarden per sensor en de volledige tekst van de AI, voor een monteur. De tabellen en grafieken komen uit de meting van de app zelf; wat niet gemeten is, staat er als niet gemeten.</p>' +
        '<p>Met een klant- of beheeraccount staan je rapporten en ritten ook bij je auto: <b>Meer → Mijn voertuigen</b>. Een beheerder heeft daar een eigen ruimte voor zijn eigen auto’s, los van die van klanten.</p>' +
        '<p>Met de garagemodus aan staan bovenaan het tabblad <b>Rapporten</b> van je voertuig je <b>Eigen metingen</b>: een eigen meetopdracht, voor wie geen opname van alles wil maar een paar punten voor een eigen doel. Met <b>Nieuwe eigen meting</b> kies je: het doel, welke sensoren en in welke eenheid (bijvoorbeeld °F, mph of psi), hoe vaak (elke 1 tot 60 seconden), wanneer (met de knop of vanzelf bij elke verbinding, alleen tussen twee kloktijden, alleen zolang tot drie voorwaarden gelden zoals koelwater boven 80, en hoogstens zoveel minuten), de opbouw (een rij per meting, een samenvatting met min, gemiddeld en max, of allebei) en de export (CSV voor Excel, CSV internationaal of JSON). ' +
        '<b>Start</b> begint, <b>Stop</b> stopt, en daarna zet <b>Export</b> de meting in een bestand. Vink je aan dat hij in Rapporten bewaard wordt, dan staat hij er na het stoppen bij. Een sensor zonder waarde is een lege cel, geen nul. Per voertuig passen er tien eigen metingen.</p>' +
        '<p>Heeft je voertuig een kenteken, dan toont het tabblad <b>Kenteken</b> de kenteken-check: APK, verzekering, terugroepacties, milieuklasse, kosten per maand en het onderhoudsschema — ook als de adapter verbonden is.</p>' +
        '<p>Tankbeurten bijhouden staat standaard uit. Zet het aan in het <b>Profiel</b> van je voertuig bij <b>Tankbeurten bijhouden</b>; dan verschijnt het tabblad, en vraagt de app na het tanken of je de beurt wilt invullen: het brandstofpeil sprong omhoog terwijl je stilstond, en bleef hoog toen je wegreed. Een helling of drempel geeft dus geen vraag, en na een vraag blijft het drie kwartier stil, met het peil en zijn eigen bereikschatting al ingevuld. ' +
        'Per tankbeurt zet <b>Ritten van deze cyclus</b> de ritten tussen twee tankbeurten in een spreadsheet; <b>Ritten sinds laatste tankbeurt</b> doet dat voor de lopende cyclus. ' +
        'Bij elke tankbeurt staat ook wat de ritten van die cyclus samen zeggen: hoeveel ritten, hoe lang je reed, je gemiddelde snelheid en het verbruik volgens de app. ' +
        'Tankte je twee keer vol, dan zie je ook hoeveel liter de app mat tegenover wat er in de tank ging. Dat staat er alleen als elke rit liters heeft; reed je een stuk zonder de app, dan klopt de vergelijking niet en laat de app hem weg.</p>' +
        '<p>Onder het tabblad <b>Tankbeurten</b> van je voertuig vul je bij het tanken in wat je weet: liters, literprijs of bedrag, de kilometerstand, of de tank vol is, en het bereik op je dashboard vóór en ná het tanken. Vanaf de tweede tankbeurt zie je hoeveel km je echt reed tegenover wat de auto beloofde. Met een volle tank en de liters rekent de app je echte verbruik uit. <b>CSV (Excel)</b> zet alles in een spreadsheet.</p>' +
        '<p><b>Onderhoud bijhouden</b> staat standaard aan. Zet je het uit in het <b>Profiel</b>, dan verdwijnen de onderhoudsvelden en krijg je geen melding meer dat onderhoud aan de beurt is. Wat je al invulde blijft bewaard.</p>' +
        '<p><b>Conditiescore</b> staat ook standaard uit. Zet hem aan in het <b>Profiel</b> van je voertuig bij <b>Conditiescore bijhouden</b>; dan verschijnt het tabblad <b>Conditie</b>. Daar vul je één keer in wanneer de laatste beurt was en bij welke km-stand. Daarna houdt de app de score zelf bij: uit je onderhoud (hoeveel van het interval op is) en uit je ritten, waarin je auto met zichzelf wordt vergeleken — trim, verbruik op vergelijkbare ritten, stationair, opwarmen, laadspanning. Na tien ritten van minstens 3 km telt de rijmeting mee. ' +
        'Onder <b>Waarom deze score</b> staat wat punten kost, en na een nieuwe beurt (<b>Beurt toevoegen</b>) zie je wat hij opleverde. Onder <b>Ander werk</b> vink je aan wat er vervangen of gereinigd is, zoals een lambdasonde of de gasklep: een foutcode-analyse weet dan dat het onderdeel misschien nog ingeleerd moet worden. <b>Gezondheidspaspoort</b> zet de score, het verloop en je logboek in een PDF, bijvoorbeeld voor bij verkoop. Zakt de score duidelijk, dan krijg je één melding. De score is geen keuring; je onderhoudsboekje gaat voor.</p>' +
        '<p>Hulp nodig bij je auto? Tik onderaan Mijn voertuigen op <b>Laat PidLane meekijken</b>. Je krijgt een code van zes tekens, zeven dagen geldig. Met die code kan PidLane je voertuigen, open punten en eigen sensoren inzien en sensoren voor je auto toevoegen — niets wijzigen of verwijderen. Je ziet daar ook hoe vaak er gekeken is, en met <b>Intrekken</b> stop je het meteen.</p>' +
        '<p>Kreeg je de adapter van je verkoper of garage? Dan krijg je ook een <b>koppelcode</b> van acht tekens. Vul hem in bij <b>Vaste expert</b> onderaan Mijn voertuigen en vink het akkoord aan. ' +
        'Als je daarna deelt, heeft die expert meteen volledige toegang, en bij de eerste verbinding leert de app je auto één keer volledig kennen (enkele minuten, de auto staat stil), zodat alles klaarstaat als je belt. Dat begint pas als de app klaar is met verbinden; de balk bovenin zegt welke stap loopt, en met ✕ breek je het af. ' +
        'Je voertuigen ziet de expert hiermee niet. Met <b>Intrekken</b> bij Vaste expert, of <b>Koppeling intrekken</b> in het meekijkscherm, stop je het.</p>',
      zie: ['check', 'account'] },

    { id: 'afsluiten', groep: 'gebruik', titel: 'Rit beëindigen en afsluiten',
      icoon: 'uit', kort: 'Onderaan Meer: kies verbonden blijven, verbinding verbreken of de app sluiten.',
      tekst:
        '<p>Onderaan het menu Meer staat <b>Afsluiten</b>. Loopt er een rit, dan heet de knop <b>Rit beëindigen</b>.</p>' +
        '<p>Je kiest daarna wat er gebeurt: <b>Verbonden blijven</b>, <b>Verbinding verbreken</b> of <b>App sluiten</b>. Uitloggen zit er ook bij.</p>',
      zie: ['meer'] },

    { id: 'meer', groep: 'gebruik', titel: 'Het menu Meer',
      icoon: 'lijst', kort: 'Account, voertuigen, voorkeuren en hulp.',
      tekst:
        '<p><b>Account</b></p>' +
        '<ul><li><b>Mijn account en tegoed</b></li><li><b>Mijn voertuigen</b></li></ul>' +
        '<p><b>Instellingen</b></p>' +
        '<ul>' +
        '<li><b>Setup-wizard</b> — zie <a data-hulp="inrichten">De setup-wizard</a>.</li>' +
        '<li><b>Mijn voorkeuren</b> — bovenaan het blok <b>Op dit toestel</b>, dat meteen werkt:</li>' +
        '<li><b>Garagemodus</b> — zie <a data-hulp="garagemodus">Garagemodus</a>.</li>' +
        '<li><b>Check na verbinden</b> — opent Check mijn auto na het verbinden vanzelf, één keer per auto per dag. Standaard uit.</li>' +
        '<li><b>Open als de auto start</b> — koppel één keer de handsfree van je auto (of een BLE-adapter); dan opent PidLane vanzelf als je de auto start. Android 12 of nieuwer.</li>' +
        '<li><b>Uitleg bij knoppen</b> — zet de kleine <b>i</b>-rondjes aan of uit. Standaard uit.</li>' +
        '<li><b>Tekstgrootte</b> — S, M of L.</li>' +
        '<li><b>Privacy</b></li>' +
        '</ul>' +
        '<p>Met een klantaccount staan daaronder je standaarden voor elke keer dat je inlogt, met <b>Bewaren</b>. De <b>⚙️ Versnellingsindicator</b> staat bij je auto in <b>Mijn voertuigen</b>.</p>' +
        '<p><b>Hulp</b></p>' +
        '<ul><li><b>Handleiding</b> — dit scherm.</li><li><b>Meld een bug</b></li><li><b>Logboek</b> — met de garagemodus aan</li><li><b>Nieuwste versie laden</b> — met rechts het versienummer. Staat er een nieuwe versie klaar, dan wordt de regel groen; op het inlogscherm staat dezelfde knop.</li></ul>' +
        '<p>Onderaan: <a data-hulp="afsluiten">Afsluiten</a>. Welke regels je ziet hangt af van je account.</p>',
      zie: ['uitroeptekens', 'garagemodus'] },

    { id: 'garagemodus', groep: 'gebruik', titel: 'Garagemodus',
      icoon: 'sleutel', kort: 'Zet de vakgereedschappen erbij, zoals Alle functies en Bewaken.',
      tekst:
        '<p>Zet de vakgereedschappen erbij, zoals <b>Alle functies</b> op het startscherm en <b>◉ Bewaken</b> bij Live. ' +
        'Hij staat standaard uit; aanzetten doe je in Meer → Mijn voorkeuren. ' +
        'Zet je de <b>Waakronde</b> aan, dan gaat hij vanzelf mee aan, zodat je de uitkomst terugvindt. Uitzetten blijft je eigen keuze.</p>',
      zie: ['meer'] },

    { id: 'rijmodus', groep: 'gebruik', titel: 'Rijmodus naast de kaart',
      icoon: 'kaartje', kort: 'Een smalle strook met waarden naast je navigatie.',
      tekst:
        '<p>Voor gesplitst scherm naast je navigatie. Zet hem aan in Meer → Mijn voorkeuren → <b>Rijmodus</b>; hij staat standaard uit.</p>' +
        '<p>Bovenaan staan koelwater, toerental, accu en de motorstatus als korte balkjes. De rest van het scherm toont het advies van de monitor die loopt: ' +
        'bij de <b>Caravan-monitor</b> een radertje dat zegt of je op of terug moet schakelen, een snelheidsboog met je doel, en het verbruik tegen de richtwaarde; ' +
        'bij <b>Let op</b> een stip per controle: grijs is nog niet aan bod geweest, groen is gecontroleerd, oranje heeft iets gezien.</p>' +
        '<p>Neutraal is normaal, oranje is opvallend, rood is ruim daarbuiten. Grijs betekent dat de waarde niet meer ververst of niet klopt. ' +
        'Het scherm blijft aan zolang de rijmodus aan staat en de adapter verbonden is. Met <b>volledige app</b> onderaan ga je terug tot de volgende verbinding.</p>',
      zie: ['meer'] },

    { id: 'uitroeptekens', groep: 'gebruik', titel: 'Tips en i-rondjes',
      icoon: 'info', kort: 'Tips over gebaren op het scherm, en i-rondjes op knoppen.',
      tekst:
        '<p><b>Tips</b> vertellen wat je niet kunt zien, zoals vegen voor een ander dashboard. Ze komen alleen als je stilstaat, één tegelijk. Doe je wat er staat, dan komt die tip niet meer; met <b>Geen tips meer</b> zet je ze allemaal uit.</p>' +
        '<p><button type="button" data-hulp-doe="tips">Toon de tips opnieuw</button></p>' +
        '<p><b>I-rondjes</b> leggen een knop uit. Bij sommige knoppen staat een klein glazen rondje met een <b>i</b>. Tik erop voor een korte uitleg; de knop zelf wordt dan niet ingedrukt. ' +
        'Onder de uitleg staat een link naar het onderwerp in deze handleiding.</p>' +
        '<p>Ze staan standaard uit. Aanzetten doe je met <b>Meer → Mijn voorkeuren → Uitleg bij knoppen</b>. Deze handleiding blijft altijd bereikbaar.</p>',
      zie: ['meer'] },

    /* ─────────────── ACCOUNT EN GEGEVENS ─────────────── */
    { id: 'account', groep: 'account', titel: 'Account en tegoed',
      icoon: 'munt', kort: 'Tokens zijn tegoed voor AI-analyses; uitlezen en live meten kosten niets.',
      tekst:
        '<p><b>Meer → Mijn account en tegoed</b> toont je tokens. Tokens zijn tegoed voor AI-analyses; uitlezen en live meten gebruiken geen tokens.</p>' +
        '<p>Nieuw account? Je proeftegoed komt erbij zodra je op de link in de bevestigingsmail tikt. Niets gekregen? Tik hier op <b>Mail opnieuw sturen</b>.</p>' +
        '<p>Heb je een activatiecode gekregen? Tik op <b>Activatiecode invullen</b>. Staat er <b>Tokens aanvragen</b>, dan opent je mailprogramma ' +
        'met je account erin. Codes worden met de hand verstuurd.</p>' +
        '<p>Een beheeraccount heeft geen tegoed.</p>',
      zie: ['privacy'] },

    { id: 'privacy', groep: 'account', titel: 'Privacy en je gegevens',
      icoon: 'slot', kort: 'Wat PidLane opslaat en waar, staat in het privacyscherm.',
      tekst:
        '<p>Wat PidLane opslaat, waar, en wat er met je chassisnummer gebeurt, staat in het privacyscherm. ' +
        'Dat is de tekst die telt; deze handleiding herhaalt hem niet, zodat er geen twee versies uit elkaar kunnen lopen.</p>' +
        '<p><button type="button" data-hulp-doe="privacy">🔒 Open Privacy</button></p>' +
        '<p>In de demo wordt niets bewaard en gaat er niets naar onze server. De weergave Ritlandschap gebruikt de bewegingssensoren van je telefoon, niet je locatie.</p>',
      zie: ['account'] },

    /* ─────────────── HULP EN CONTACT ─────────────── */
    { id: 'contact', groep: 'hulp', titel: 'Een bug melden of contact',
      icoon: 'kever', kort: 'Meld een bug; wat automatisch meegaat zie je vóór je verstuurt.',
      tekst:
        '<p><button type="button" data-hulp-doe="bug">🐞 Meld een bug</button></p>' +
        '<p>Beschrijf wat er misging en, als het kan, hoe je het kunt nadoen. Wat automatisch meegaat staat bovenin het venster, zodat je het ziet vóór je verstuurt.</p>' +
        '<p>Lukt versturen niet, gebruik dan de knop <b>✉ E-mail</b> in hetzelfde venster. Je mailprogramma opent dan met je melding erin.</p>',
      zie: ['logboek'] },

    { id: 'logboek', groep: 'hulp', titel: 'Logboek',
      icoon: 'lijst', kort: 'Wat de app deed, op tijd gesorteerd. Handig bij een bugmelding.',
      tekst:
        '<p><b>Meer → Logboek</b> toont wat de app deed, op tijd gesorteerd. Handig bij een bugmelding.</p>' +
        '<p><button type="button" data-hulp-doe="logboek">📜 Open Logboek</button></p>',
      zie: ['contact'] }
  ],

  /* De uitroeptekens. `anker` is een CSS-selector, `bron` het bestand
     waar dat element staat (relatief aan public/). */
  tips: [
    { id: 'check', anker: '#plCheckBtn', bron: 'pidlane-thuis.js', onderwerp: 'check',
      tekst: 'Leest foutcodes en keuringsstatus. Wissen kan pas na een verse uitlezing, met contact aan, motor uit en de auto stil. Bewaar de codes eerst.' },
    { id: 'verbinden', anker: '#btnConnect', bron: 'index.html', onderwerp: 'verbinden',
      tekst: 'Adapter in de OBD-poort, contact aan, Bluetooth aan. Daarna zoekt PidLane zelf de adapter en de auto.' },
    { id: 'demo', anker: '#btnDemo', bron: 'index.html', onderwerp: 'wat',
      tekst: 'Gesimuleerde data, zonder adapter. De Mazda in de lijst heeft een storing, de andere voorbeeldauto\'s zijn gezond. In de demo wordt niets bewaard.' },
    { id: 'zonder', anker: '[data-pl="zonder"]', bron: 'index.html', onderwerp: 'zonder',
      tekst: 'Kenteken-check, lampjes en foutcodes opzoeken werken ook zonder adapter.' },
    { id: 'status', anker: '#sysChip', bron: 'index.html', onderwerp: 'status',
      tekst: 'De kleur is de ernstigste van auto-dossier, adapter en AI samen. Tik voor de regels met uitleg.' },
    { id: 'opnemen', anker: '#plLiveRec', bron: 'index.html', onderwerp: 'opnemen',
      tekst: 'Kies sensoren, start de opname, rijd en laat het probleem gebeuren. Stop daarna de opname.' },
    { id: 'expertdeel', anker: '#plExpertDeel', bron: 'index.html', onderwerp: 'delen',
      tekst: 'Je monteur of een kenner kijkt live mee en kan waarden en foutcodes opvragen — alleen lezen. Deel de code alleen met iemand die je vertrouwt.' },
    { id: 'expertontvang', anker: '#plExpertOntvang', bron: 'index.html', onderwerp: 'delen',
      tekst: 'Voor de expert: typ de meekijk-code of plak de link die je kreeg.' },
    { id: 'deel', anker: '#wc-liveshare', bron: 'index.html', onderwerp: 'delen',
      tekst: 'Een expert kijkt live mee en kan waarden en foutcodes opvragen — alleen lezen. Deel de code alleen met iemand die je vertrouwt en tik op Stop delen als je klaar bent.' },
    { id: 'meekijken', anker: '#wc-liveexpert', bron: 'index.html', onderwerp: 'delen',
      tekst: 'Voor de expert: typ de meekijk-code of plak de link die je kreeg.' },
    { id: 'garagemodus', anker: '#kbGarageModus', bron: 'index.html', onderwerp: 'garagemodus',
      tekst: 'Zet de vakgereedschappen erbij, zoals Alle functies en Bewaken. Voor een account dat geen klant is staat hij vanzelf aan.' },
    { id: 'autocheck', anker: '#kbAutoCheck', bron: 'index.html', onderwerp: 'check',
      tekst: 'Opent Check mijn auto vanzelf na het verbinden, één keer per auto per dag. Niet bij hervatten, meekijken of in de demo.' },
    { id: 'wekker', anker: '#kbWekker', bron: 'index.html', onderwerp: 'verbinden',
      tekst: 'Koppel één keer de handsfree van je auto of een BLE-adapter. Daarna opent PidLane vanzelf als je de auto start.' },
    { id: 'rijmodus', anker: '#kbRijmodus', bron: 'index.html', onderwerp: 'rijmodus',
      tekst: 'Voor gesplitst scherm naast de kaart: een smalle strook met waarden en daaronder het advies van de Rit- of Caravan-monitor in beeld. Standaard uit.' },
    { id: 'vriend', anker: '#kbVriend', bron: 'index.html', onderwerp: 'wat',
      tekst: 'Deel je eigen code of link. Maakt een vriend daarmee een gratis account en verbindt die daarna voor het eerst een auto, dan krijgen jullie allebei extra AI-credits.' },
    { id: 'schakeladvies', anker: '#kbSchakelAdvies', bron: 'index.html', onderwerp: 'live',
      tekst: 'Tien lampjes en een ▲ op de meter van Visueel: ze lopen op naar het zuinige schakelpunt en knipperen als het tijd is om op te schakelen. Tik op de versnelling in de meter om ze aan of uit te zetten. Standaard aan.' },
    { id: 'afsluiten', anker: '#kbAfsluiten', bron: 'index.html', onderwerp: 'afsluiten',
      tekst: 'Loopt er een rit, dan heet dit Rit beëindigen. Daarna kies je: verbonden blijven, verbinding verbreken of de app sluiten.' }
  ],

  faq: [
    { v: 'Werkt het zonder adapter?',
      a: 'Deels. Kenteken-check, lampjes en foutcodes opzoeken werken zonder adapter. Voor uitlezen en live meten heb je een adapter nodig. De demo laat alles zien met gesimuleerde data.',
      zie: 'zonder' },
    { v: 'Verbinden lukt niet. Wat nu?',
      a: 'Controleer Bluetooth, het contact en de adapter, en sluit andere apps die de adapter gebruiken. Helpt dat niet, meld dan een bug: toestel en verbindingsfouten gaan vanzelf mee.',
      zie: 'verbinden-mislukt' },
    { v: 'Waarom kan ik foutcodes niet wissen?',
      a: 'Wissen kan alleen na een verse uitlezing, met contact aan, motor uit en de auto stil, en niet op afstand. Het venster zegt welke voorwaarde niet klopt.',
      zie: 'check' },
    { v: 'Kan een expert op afstand iets aan mijn auto veranderen?',
      a: 'Nee. Meekijken is alleen lezen: de expert ziet je data en kan waarden en foutcodes opvragen, maar niets veranderen.',
      zie: 'delen' },
    { v: 'Waar vind ik mijn rapporten?',
      a: 'In de tab Rapporten. Met een klantaccount ook in Meer → Mijn voertuigen.',
      zie: 'rapporten' },
    { v: 'Wat zijn tokens?',
      a: 'Tokens zijn tegoed voor AI-analyses. Uitlezen en live meten kosten geen tokens. Vooraf zie je een schatting; afgerekend wordt wat de analyse echt kostte. Kost hij meer dan je nog had, dan gaat je saldo naar 0 en niet eronder. Je saldo staat in Meer → Mijn account en tegoed.',
      zie: 'account' },
    { v: 'Die i-rondjes zitten in de weg.',
      a: 'Ze staan standaard uit; aan- of uitzetten doe je met Meer → Mijn voorkeuren → Uitleg bij knoppen. De handleiding blijft bereikbaar via Meer → Handleiding.',
      zie: 'uitroeptekens' }
  ]
};
window.PL_HULP = PL_HULP;
