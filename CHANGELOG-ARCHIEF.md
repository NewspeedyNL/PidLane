# CHANGELOG-ARCHIEF.md — bouw-changelog ouder dan vier weken

Aangelegd op 22-09-2026 (#265). `CHANGELOG.md` bewaart de laatste vier weken;
alles daarvóór staat hier, ongewijzigd en in dezelfde volgorde.

**Dit bestand wordt niet standaard gelezen.** Zoek er gericht in met `grep` als
je wilt weten wanneer iets gebouwd is en waarom.

Snijlijn bij het aanleggen: alles met een `Build:` vóór 25-08-2026.
Tweede snede op 16-10-2026: alles met een `Build:` vóór 18-09-2026 — de
regel stond er, maar was sinds 22-09 niet meer gehaald (363 KB).
Derde snede op 06-11-2026: alles van vóór 09-10-2026 — 313 KB, en weer niet gehaald.

 ═════════════════════════════════════════════════════
 24-11-2026 — Staand vult de meter het scherm: Hyperlane, Temperatuur en Verbruik
 ═════════════════════════════════════════════════════
   • Gewone weergave, staand: Hyperlane neemt de staande opbouw van het volle scherm over (ringen naast elkaar, midden eronder) in plaats van een 2:1-strook met ringen van 140 px
   • Temperatuur (buizen groeien mee) en Verbruik (groter getal, ruimere rijen) vullen de hoogte tot de knoppen; liggend en volledig scherm ongewijzigd
   • bproef-vulling.js met twee mutaties
   • Accucheck: een benzine- of dieselauto heet hier Accu & laadsysteem en krijgt geen oranje "lijkt geen EV/hybride"-waarschuwing meer

 ═════════════════════════════════════════════════════
 24-11-2026 — Versie 3.6.0 voor de release; versie en verversen altijd in beeld
 ═════════════════════════════════════════════════════
   • `APP_VERSION` en `package.json` naar 3.6.0; PLAY-INZENDING.md: caravancoach en aandrijfaccu-check in §3, release notes 3.6 in §14 (§4 verwijst ernaar), §16b voor 3.6
   • Inlogscherm: versie en 🔄 Nieuwste versie laden altijd zichtbaar onder de kaart (stonden achter Geavanceerd); Meer → Hulp heeft dezelfde regel met het versienummer
   • PLVersie.markeer(): bij een nieuwere deploy worden knop en menuregel groen ("Nieuwe versie klaar"), ook als de kaart niet mag (verbonden, Later)
   • Opruimen: de onbereikbare aircotakken uit de klimaatcheck

 ═════════════════════════════════════════════════════
 23-11-2026 — Aircocheck weg: niet professioneel genoeg
 ═════════════════════════════════════════════════════
   • Stap 4b (Airco) uit de koopcheck, de keuze "Warm weer en airco" uit de wizard, de airco-knop uit de seizoenscheck
   • Seizoenscheck heet Wintercheck en opent hem meteen; `openClimateCheck()` opent altijd de wintercheck (ook een oude aanroep met 'airco')
   • De scenario-optie "Airco / verwarming continu aan" bij het meten blijft: dat is meetcontext, geen check

 ═════════════════════════════════════════════════════
 23-11-2026 — AI-rapport knipt geen zinnen meer op kopwoorden
 ═════════════════════════════════════════════════════
   • pidlane-fuel.js: _aiSecties() deelt het AI-venster en het brandstofrapport op; een kop telt alleen aan het begin van een regel. "geen foutcodes en geen recall" werd een sectie Foutcodes, de zin ervoor brak af. Tekst vóór de eerste kop viel weg, nu niet meer
   • pidlane-rapport.js: losse </rapport> uit bijlage B; bij meerdere blokken telt het laatste met JSON
   • pidlane-dossier.js: DTC-indicatie breekt af i.p.v. afkappen op 110 tekens; pidlane-aankooprapport.js: AI-tekst > 1500 tekens stopt op een zinseinde
   • test-aisecties.js, blok 5, drie mutaties

 ═════════════════════════════════════════════════════
 23-11-2026 — Onderzoek: luchtmassa stationair met dezelfde band als de onderdeelcheck
 ═════════════════════════════════════════════════════
   • pidlane-onderzoek.js, stap stationair: laag onder 0,2 g/s per liter (was 0,9), normaal tot en met 2,5 (was < 3). Een gezonde CX-5 2.0 (0,4–0,85 g/s/l) telde elk onderzoek mee voor een vuile MAF
   • test-onderzoek.js blok 6a, blok 5, twee mutaties

 ═════════════════════════════════════════════════════
 23-11-2026 — Bevinding "vuile MAF" alleen bij metingen van hetzelfde moment
 ═════════════════════════════════════════════════════
   • CORRELATION_RULES maf: _mafLaagZelfdeMoment() vraagt twee luchtmassamonsters over ≥ 1 s, elk met toerental en belasting van binnen 1 s. De momentopname uit pidVals koppelde bij wegrijden een verse 2000 tpm aan de stationaire luchtmassa: elke testrit op de CX-5 heette vuile MAF
   • test-kenmerk.js, blok 5, twee mutaties erbij (één anker bijgewerkt)

 ═════════════════════════════════════════════════════
 22-11-2026 — Beeld-in-beeld ook zonder sensoren: de verbinding blijft in leven
 ═════════════════════════════════════════════════════
   • PLPip.besluit(): "geen sensoren" is geen reden meer om het venster niet te vragen. Op een scherm zonder ritgegevens ging PiP niet aan, viel de WebView na wegschakelen stil en kwam de verbinding niet terug
   • test-pip.js, blok 5 #228, één mutatie

 ═════════════════════════════════════════════════════
 22-11-2026 — ATST-rand ook terug zonder pollronde in de stilte (#509)
 ═════════════════════════════════════════════════════
   • PLVerbind.stilteBegin(): ruimt de ATST-stap vlak vóór contact uit op, één keer per stilte. plStilteTerug roept hem aan vóór stTerug, dus het wacht niet meer op een pollronde die in de stilte misschien niet komt (rit 22-11: derde keer contact uit bleef de stap staan)
   • test-verbindprofiel.js, test-contact.js, blok 5 #509, drie mutaties (één anker bijgewerkt)

 ═════════════════════════════════════════════════════
 22-11-2026 — Meetproeven zonder gedoe: een tip over elk scherm, het ritverslag naar D1
 ═════════════════════════════════════════════════════
   • PLMeetcoach.tipVoor(): geen vraag vooraf nodig. Past de situatie, dan één zin over elk scherm heen (ook Slim visueel op volledig scherm) met ✓ Gedaan en Niet nu: stil na 5 min rijden → contact even uit; contact uit → aftellen tot weer aan; rijdend hoogstens één tip per 3 min
   • Ritverslag `meetcoach` naar D1 bij elk verzendmoment: per open proef waarom hij niet af kwam (16–22-11 kwamen 41, 44 en 45 er nooit in, zonder reden)
   • meetproeven/oogst.sql: één query voor alle opdrachten sinds een datum, in plaats van een SQL per issue

 ═════════════════════════════════════════════════════
 22-11-2026 — Hyperlane in trekmodus: schakellampjes naar het koppelbereik (#742)
 ═════════════════════════════════════════════════════
   • `schakelDoel()` krijgt `trek`: in trekmodus (PLVisueel.trekAan) loopt vol gas naar SCHAKEL.trek.max (benzine 4500, diesel 3500) in plaats van 90% van de rode streep; nooit voorbij dat racepunt
   • test-hyperlane.js (4), blok 5 #742, twee mutaties; handleiding bij de schakellampjes

 ═════════════════════════════════════════════════════
 22-11-2026 — Slim visueel: profiel Klassiek voor een oude auto met weinig sensoren
 ═════════════════════════════════════════════════════
   • Achtste profiel (na Hyperlane): strook met snelheid, versnelling (PLGear) in een toerenring, last en gas als staande balk; temperatuurbalken met normaalband, alleen voor wat de auto geeft (`weg`)
   • Werkgebied last × toeren (12×8) met puntje voor nu, trim per gebied (stationair/deellast/zware last, alleen warm) met oordeel valse lucht/toevoer/overal, lambdasonde 0114 op bereik in 20 s
   • Nieuwe module pidlane-werkgebied.js (PLWerkgebied, test-werkgebied.js); trim- en sondekaart verdwijnen zonder sensor en op een diesel. Liggend volledig scherm: twee kolommen naast de meldingen

 ═════════════════════════════════════════════════════
 22-11-2026 — Bevinding-pop weg is echt weg, rit-monitor alleen in de basismeter, verbruik nu gedempt
 ═════════════════════════════════════════════════════
   • .vis-pop schoof bij verbergen -100%-20px omhoog maar staat op sat+10px: met een hoge statusbalk bleef de onderkant (rode rand, "toerental en belasting — mogelijk…") over de statusbalk hangen, in elke weergave. De verschuiving telt nu de sat mee en verborgen is visibility:hidden
   • Rit-monitor (#visRitMon) alleen in de basismeter in de gewone weergave; in volledig scherm (staand en liggend) en in de profielen (Aurora e.d.) niet. De pop-up bij een nieuwe bevinding blijft
   • PLToon.waarde: CA03 en 015E tonen het gemiddelde over de laatste 3 s in plaats van elke meting (test-toon.js §3c). Ruwe waarde blijft voor AI en analyses

 ═════════════════════════════════════════════════════
 20-11-2026 — Rit-pil: caravanrit en rit-monitor buiten Slim visueel als één regel
 ═════════════════════════════════════════════════════
   • Het volle paneel (trekpaneel, rit-monitorring) staat alleen onder de meter in Slim visueel. In Overzicht, Slim en de andere tabbladen staat #ritPil in #fabLane: één regel met de stand (🚐 tijd · km · limiet, of 🛡️ kijkt mee / n meldingen / motorlampje AAN), randkleur naar ernst; tik = Live, Slim visueel. Vervangt daar de oude monitor-chip (geen twee pillen voor één monitor)
   • De knop in het rit-monitorvenster (ritMonitorKnop) springt bij aanzetten naar Slim visueel en sluit het venster; uitzetten springt nergens heen. toggleRitMonitor() zelf springt niet: testrun en rail zetten hem ook aan. De caravanrit deed dit al (openCaravan)
   • Model PLVisPaneel.ritPilModel/ritPilHtml (test-vispaneel.js), bproef-volscherm.js §7, bproef-visueel.js §5 aangepast, blok 5-proef, zes mutaties

 ═════════════════════════════════════════════════════
 20-11-2026 — Slim visueel: de balk onderin boven de navigatie, rit-monitor óf caravanrit
 ═════════════════════════════════════════════════════
   • Volscherm: `.gg.view-visueel .vis { padding-bottom:0 }` won van de volschermregel en haalde de ruimte voor de navigatiebalk weg. De rit-monitor lag onder de Android-knoppen; volPas() kromp de meter tevergeefs (de meterbak groeit mee, het paneel bleef onderin). Die regel geldt nu alleen in de gewone weergave
   • Hyperlane: de rit-monitor krijgt een eigen strook boven de tanklichtbalk (zoals bevindingen en het trekpaneel); op een kort scherm worden de ringen kleiner zodat het middengetal vrij blijft
   • Rit-monitor en caravanrit nooit tegelijk: aanzetten tijdens een caravanrit weigert met uitleg, een caravanstart zet de rit-monitor uit (ook de automatische via de rijsituatie)
   • bproef-volscherm.js: alle combinaties die mogen (rit-monitor óf caravanrit, met bulk-recorder en waakronde), volscherm en gewoon, kort en lang scherm; zette de navigatiebalk voorheen op een plek waar body hem niet ophaalt. test-ritexclusief.js; zes mutaties

 ═════════════════════════════════════════════════════
 20-11-2026 — Diensten: een venster in plaats van alleen een melding
 ═════════════════════════════════════════════════════
   • Tik op Diensten in het systeemmenu: venster (PLCheck-opmaak) met per dienst — internet, PidLane-server, RDW, AI — de stand, de reden, wanneer gecontroleerd en wat je ervan merkt; bovenaan wat er nu stoort, onderaan Nu controleren. Het venster ververst zichzelf na een controle
   • Op verzoek zonder nieuwe tests; die volgen
   • Het kruisje viel achter de bovenbalk: het venster staat nu op de modal-laag (z-index 9600 in plaats van 9520)

 ═════════════════════════════════════════════════════
 20-11-2026 — Dienstenstand: storing bij RDW, AI of server in gewone taal
 ═════════════════════════════════════════════════════
   • Aanleiding: het RDW gaf 530 en bij het kenteken stond "RDW antwoordde niet goed" — dat leek de app
   • Worker /v1/dienst (openbaar, een minuut gecachet): RDW (één vaste rij) en de statuspagina van Anthropic → goed · traag · verstoord · storing · onbekend. Is die statuspagina zelf weg, dan geen alarm
   • /proxy houdt een mislukt antwoord niet meer vijf minuten in de cache (no-store), zodat het RDW meteen weer werkt als het terug is
   • PLDienst (pidlane-dienst.js): achtergrondcheck elke vijf minuten in beeld en bij weer online; plFetch meldt elk RDW-antwoord. Server pas onbereikbaar na twee missers op rij. Eén melding per omslag, met wat er nog wel werkt
   • Systeemmenu: nieuwe regel Diensten (stip en tekst; tik = nu controleren); de statusstip telt hem mee. De vier kentekenplekken zeggen "storing bij het RDW (code 530), ligt niet aan PidLane"
   • test-dienst.js (30), blok 5, zes mutaties, handleiding (statusknop)

 ═════════════════════════════════════════════════════
 20-11-2026 — Accugezondheid (SoH) van de HV-accu als eigen uitkomst; Volvo 29-bit uit OBDb (#751)
 ═════════════════════════════════════════════════════
   • Accu & elektrisch → Stilstaande analyse: eerst een kaart "Accugezondheid (SoH)" met het percentage dat de auto zelf berekent, een oordeel (onder 70% rood = onder de gebruikelijke garantiegrens, 70–80 oranje, 80–90 gewone slijtage, vanaf 90 goed) en de bron. Geen code, geen antwoord of geen tractie-accu: dat staat er eerlijk. De AI krijgt de gelezen SoH mee en mag geen andere verzinnen
   • PLEigen.hvRol/hvOordeel/hvLees: SoH, laadtoestand en temperatuur van de HV-accu herkend aan de OBDb-naam; "Battery state of charge" zonder HV-woord telt niet (bij Volvo is dat de 12V)
   • Mijn voertuigen bewaart de laatst gelezen SoH (gezondheid.hvSoh) en zet het oordeel bij de punten
   • Volvo 29-bit (D016/D01A, prioriteit 1D) wordt een adres: 1DD01635>1EC6AE80. Op een 11-bit bus (S60/XC60 praten OBD op 7DF) zet adresZet de ELM tijdelijk op protocol 7 en daarna terug; mislukt dat terugzetten, dan haalt de volgende vraag het in. De korte steunlijst van de S60 2019 ("D01A.224028") telt per kop
   • Nep-auto: gemengde bus (11-bit OBD plus 29-bit ECU's met bus29)
   • test-hvaccu.js (22), blok 5 #751, CAMPAGNE-regel voor een Volvo, acht mutaties; twee ankers in plmutate.sh bijgewerkt

 ═════════════════════════════════════════════════════
 19-11-2026 — Oude weergaven: Neon weg, Rit-analyse als ring, checkpagina's in één opmaak
 ═════════════════════════════════════════════════════
   • Neon-dashboard weg (had geen ingang meer; Slim visueel toont hetzelfde). Met de terugknop-, datalog- en Escape-takken, de HUD-presets en de CSS. De naamafkorter en het herverbinden bij terugkeer blijven
   • Rit-analyse: een ring met één segment per fase (wacht · bezig · in orde · afwijking), de klok in het midden, de fasen als chips eronder en de uitkomst per fase als kaart
   • Airco/Wintercheck, Onderhoud, Klaar voor vertrek, Accu & elektrisch: één opmaak (PLCheck). Icoon in een ring, kaarten, tips met een gekleurde rand, één primaire en één secundaire knop; geen eigen accentkleur per pagina meer. De navigatiebalk wijkt nu ook voor Onderhoud
   • test-ritring.js (7), test-checkopmaak.js (15), test-nav (+1), vier mutaties

 ═════════════════════════════════════════════════════
 19-11-2026 — Volle scherm staand: trekpaneel altijd in beeld, profielen vullen de hoogte (#748); dossier
 ═════════════════════════════════════════════════════
   • Met trekpaneel gaat het paneel voor: de meter krimpt (volPas, --vis-pas, minstens 55%) tot alles boven de navigatiebalk staat. Gemeten tegen de veilige onderrand: in een flexkolom telt de opvulling onderaan niet mee
   • Hyperlane met trekpaneel: het paneel onderin boven de tanklichtbalk, het middengetal maakt plaats, de ringen blijven
   • Zonder paneel verdeelt een profiel zich over de hoogte; Motor (ringen) en Verbruik (getallen) groter
   • Trekpaneel: "goed zo" en "0% zwaar" in plaats van afgekapte teksten; een temperatuur zonder sensor geen lege rij meer (koelwater blijft)
   • Voertuigoverzicht: toont het profiel uit Mijn voertuigen ook in de demo en zonder akkoord (PLGarage.dossierLees); het percentage telt dat mee. Bewaren blijft achter het akkoord
   • bproef-volscherm.js (nieuw), bproef-garage (+2), test-visueel (+5), vier mutaties

 ═════════════════════════════════════════════════════
 19-11-2026 — Caravancoach: pedaal, grenzen per motor, eigen richtverbruik, korte tips (#743)
 ═════════════════════════════════════════════════════
   • Gas = het pedaal vanaf zijn rust (PLToon), de gasklep alleen op een benzinemotor zonder pedaal. Op een diesel werkten afdaling en "rustiger gas" niet
   • Koelwater: het oordeel voor deze motor (PLKenmerk.koelLive) plus een snelle stijging (≥ 3 °C/min vanaf 95 °C), niet meer alles boven 100 °C
   • Richtverbruik: je eigen ritten zonder caravan (≥ 50 km) × 1,4, anders het opgegeven verbruik × 1,4, anders 11/14. Het rapport zegt welke bron
   • Bakolie: een eigen sensor met die naam gaat mee in de rit; boven 110 °C rustiger aan, boven 120 °C stoppen. Piek in het rapport
   • Alle tips hooguit acht woorden. test-caravancoach.js (19), vier mutaties

 ═════════════════════════════════════════════════════
 19-11-2026 — Oude vensters weg: rit-monitor als venster, caravan via de rijsituatie
 ═════════════════════════════════════════════════════
   • Rit-monitor: tik op de ring opent een venster met de ring, de aan/uit-knop, de waarschuwingen (Verifieer, 👎 Klopt niet) en Rapport nu. Het oude scherm met elf tegels en zuinig-rijdentips is weg; wizard, startkaart en chipje openen het venster
   • Caravanrit: de rijsituatie caravan start de rit zodra de adapter klaar is en stopt hem met rapport als je hem uitzet. Met de hand gestopt start hij niet meteen opnieuw. De limiet (80/90/100/110) is een rood bord in het trekpaneel, bewaard per toestel. Wizard en startkaart zetten de rijsituatie aan en openen Slim visueel
   • Het caravandashboard en zijn pil zijn weg, met de takken in terugknop en datalog
   • Handleiding bijgewerkt. test-caravanrit.js (13), bproef-visueel (+3), drie mutaties

 ═════════════════════════════════════════════════════
 19-11-2026 — Slim visueel: trekpaneel, rit-monitor onder de meter, bevinding als pop-up
 ═════════════════════════════════════════════════════
   • Trekmodus (caravan of beladen): de zes getaltegels zijn één paneel. De helling als weg met de combinatie erop (gemeten of geschat), het schakeladvies als rad met de doelversnelling (pas na 3 s, zoals de coach), de belasting als boog met het aandeel zwaar van 5 min, elke temperatuur als balk met trend (koelwater, olie, inlaat, en bakolie als de auto die als eigen sensor heeft). De laatste coachtip in één regel
   • Rit-monitor: aan = een ring met één segment per controle (wacht, getoetst, zag iets), in het midden de meldingen, ernaast MIL en foutcodeteller van de ECU. De chip op de rail vervalt dan
   • Bevindingen: geen kaarten meer in het vak. Een nieuwe komt 7 s (ernstig 12 s) als balk bovenin; tik = alle bevindingen. Daarna één chip "N open" op de rail
   • Nieuw: pidlane-vispaneel.js (PLVisPaneel, puur). test-vispaneel.js (33), test-visueel.js (+13), acht mutaties, bproef-visueel bijgewerkt

 ═════════════════════════════════════════════════════
 18-11-2026 — Mijn voertuigen: tab Recepten met AI-zoektocht (admin)
 ═════════════════════════════════════════════════════
   • Nieuwe tab Recepten naast Sensoren, alleen voor admin: de bewaarde modulerecepten van dit merk, met ✅ bewezen of ⚪ niet bewezen en de laatste uitkomst
   • 🔎 Zoek recepten: de AI krijgt merk, model, bouwjaar, motor, brandstof en transmissie, plus de idents en de vraag die je invult. Kenteken en VIN gaan niet mee. Een voorstel zonder bron, met zekerheid "laag" of met een dienst buiten 03/04/10/11/14/18/19/1A/21/22/3E (dus geen 27, 2E, 31, 34–3D) valt weg
   • "Bewezen" komt niet van de AI: een recept wordt bewezen als ▶ in Modulecommando's de hele reeks positief beantwoord krijgt
   • test-modulecmd.js (+17), bproef-garage.js (+6), vijf mutaties

 ═════════════════════════════════════════════════════
 18-11-2026 — Modulecommando's: sjablonen en recepten bewerken
 ═════════════════════════════════════════════════════
   • "Recept bewaren" heeft een sjabloonkeuze: Hyundai i20 (PB) airbag foutcodes wissen, UDS (10 03 / 14 FF FF FF / 19 02 FF) en KWP (10 81 / 14 FF 00 / 18 00 FF 00), of leeg. Een sjabloon vult alleen het formulier; het draait pas als je het zelf bewaart
   • ✎ bij een bewaard recept zet het terug in het formulier; bewaren vervangt het (zelfde id)
   • Beide sjablonen dragen "ongeverifieerd" in de notitie. Crashdata wissen kan niet via OBD
   • test-modulecmd.js (+7), één mutatie

 ═════════════════════════════════════════════════════
 18-11-2026 — Caravan: terugschakelen bergop, homekaart naar Mijn voertuigen
 ═════════════════════════════════════════════════════
   • Caravanrit: op een klim met vol gas (belasting ≥ 80% of pedaal ≥ 70%) en wegzakkende snelheid zegt het advies "Terug naar N", als het toerental daarna onder 4500 (diesel 3500) blijft. Bergop nooit opschakelen. Eén bron: PLBerekend.schakelTrek(), met de echte versnelling uit PLGear
   • Het schakeladvies verschijnt pas als het 3 s staat, in hooguit acht woorden
   • Startscherm: een tik op de auto opent Mijn voertuigen zodra er een voertuig is; Kenteken-check alleen zonder voertuig. Tot nu toe alleen bij rol klant
   • test-trekschakel.js (25 controles), test-thuis.js (+3), vier mutaties

 ═════════════════════════════════════════════════════
 18-11-2026 — Telemetrie heuvelaf, intro-tunnel, adapterkeuze
 ═════════════════════════════════════════════════════
   • Telemetrie: een helling tot 25° (voorover/achterover) telt niet meer als verschoven telefoon; zijwaarts blijft 15°. Heuvelaf gaf "niet in de houder"
   • Inloggen en verbinden: dezelfde WebGL-tunnel in plaats van het CSS-raster; hoogstens een minuut beweging per keer in beeld, daarna stil (accu)
   • Intro: het CSS-raster is weg; de tunnel en aura van Hyperlane in een eigen WebGL-shader, met warp bij de doorzoom. Zonder WebGL de oude rijbaan
   • Verbinden: adapterkeuze als tegels met een chip (MX+, ELM, BLE, ?), stappen compact, de tip achter "Lukt het niet?"
   • test-telemetrie.js, test-intro.js: negen controles, twee mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 18-11-2026 — Mijn voertuigen: na het inleren staat het voertuig meteen vol
 ═════════════════════════════════════════════════════
   • Leer de auto (setup-wizard) met kenteken: APK, motor, cilinderinhoud en vermogen komen meteen uit het RDW, niet pas bij de dagelijkse ronde. Eigen invoer blijft staan
   • Een op VIN herkende auto zonder kenteken krijgt het bevestigde kenteken van de verbinding, en daarna het RDW
   • test-garage.js: acht controles, twee mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 17-11-2026 — Admin: Modulecommando's — een commando of recept naar één stuurapparaat
 ═════════════════════════════════════════════════════
   • Adminmenu → 🧰 Modulecommando's: adres (bv. 7D0) en bytes (bv. 22 F1 90), het antwoord met de vertaalde weigering (NRC). Alleen hex, 1–7 bytes, 11-bit adres
   • Receptenlijst per merk/model/module (bv. Hyundai i20 · Airbag), stappen per regel; de reeks stopt bij de eerste weigering. Geen ingebakken recepten
   • Schrijvend (alles behalve een lezende dienst, ook 04 en een onbekende dienst): eerst één bevestiging met elk commando, dan zelf 010D/010C lezen — alleen 0 km/u en 0 tpm gaat door. Alles in het logboek; daarna terug op 7DF
   • test-modulecmd.js: 35 controles, zeven mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 17-11-2026 — Trimkaart-voorwaarde flappert niet meer (#738)
 ═════════════════════════════════════════════════════
   • PLOnderzoek.maat('onderzoek-kaart-…-n'): per vak de rijkste bron (rit, datalog, live) in plaats van de bron met de meeste monsters samen, en wat eenmaal gemeten is blijft deze sessie staan. In de meetrit van 17-11 werd de deelvoorwaarde drie keer opnieuw vervuld
   • test-onderzoek.js: twee controles + twee mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 17-11-2026 — Meetcoach: het verloop van alle meetproeven staat in het logboek
 ═════════════════════════════════════════════════════
   • Na het laden: "N meetproeven lopen mee op deze rit — x af, y open", met per open proef waarom hij nog niet af is
   • Tijdens de rit: elke voorwaarde die vervuld raakt en elke proef die van staat wisselt (gesloten, bevinding) krijgt één regel; geen herhaling per tik
   • Verzenden zonder resultaat (tien minuten, contact uit, verbreken) is niet meer stil: dezelfde stand erbij. Aanleiding: meetrit van 17-11, 13 min, 8 opdrachten, nul uitkomsten en niets in het log
   • test-meetcoach.js: 8 nieuwe controles + drie mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 17-11-2026 — Account resetten; schone start laat de vorige auto niet meer terugkomen
 ═════════════════════════════════════════════════════
   • Account → Account resetten (met wachtwoord): /klant/reset wist op het platform voertuigen, rapporten, ritten, tankbeurten, open punten, voorkeuren en koppelingen (dezelfde lijst als de schone start bij inloggen); PLSchoon.naReset() wist het toestel en herstart. Login, tegoed, kasboek, akkoord, uitnodigcode, adapter en weergave blijven. Weigert tijdens een verbinding
   • Bug in "Nieuwe auto — schone start": bij het herladen schreef pagehide pl_appstate (voertuig, VIN, PIDs, foutcodes), de BT-log, het versnellingsprofiel en de bulk-database terug, en restoreAppState() laadde de vorige auto weer in. Nu zet de herstart een merkteken en wist PLSchoon bij de start nog eens; pidlane-schoon.js laadt daarvoor direct na pidlane-data.js
   • test-schoon.js: 15 nieuwe controles (start, reset, worker met echte SQLite) + vier mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 17-11-2026 — Verzamelscherm: losse sprongen in koelwater, olie en buitenlucht zijn een verminkt antwoord (#729)
 ═════════════════════════════════════════════════════
   • PLVerzamel.beoordeel(): een monster dat sneller heen en terug springt dan de grootheid fysiek kan (koelwater en olie 5 °C/s, buitenlucht 2 °C/s, sprong ≥ 15 resp. 10) gaat uit de reeks. De rest wordt gewoon beoordeeld; het oordeel is minstens twijfel, met "N losse sprongen weggelaten". 90 → 215 → 90 °C heet zo geen "afwijkend" meer; een echte oververhitting blijft afwijkend. Een fysiek onmogelijke waarde (300 °C) blijft meetfout
   • test-verzamel.js: vier gevallen + drie mutaties

 ═════════════════════════════════════════════════════
 17-11-2026 — Meetcoach zet alleen sensoren aan die deze auto heeft (#733)
 ═════════════════════════════════════════════════════
   • Hyundai i20 2011: bij elke verbinding stonden eerst 12 PIDs aan, waarvan 4 die de ECU niet meldt (012F, 0149, 0142, 015C) — 10 tegels nooit stabiel. Bron: PLOpdracht.zetSensorenAlle() (meetcoach, ontwikkelaarsrol) zette de sensoren van alle meetopdrachten aan zonder te kijken, vóór de PID-lijst er was
   • zetSensoren/zetSensorenAlle: alleen wat de auto meldt of in de keuzelijst staat; zonder PID-lijst niets. De meetcoach laadt pas na "Verbinding compleet". Drie mutaties

 ═════════════════════════════════════════════════════
 17-11-2026 — Accuspanning via de adapter (ATRV) als de ECU 0142 ontkent
 ═════════════════════════════════════════════════════
   • Hyundai i20 2011: steunbits melden 0141 en 0143–0146, niet 0142 — de accutegel bleef leeg. Ontkent de ECU 0142 (steunbit uit of NO DATA op blok 0x40), dan vraagt de pollus 0142 niet meer en zet elke 2 s de ATRV-waarde erop; de keuzelijst toont "Accuspanning (adapter)" en de standaardset neemt hem mee. Zegt de ECU ja of is het onbekend: ongewijzigd
   • test-accuatrv.js (echte plload, steunbits en harde grenzen) + drie mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 16-11-2026 — Log inlezen: basisoordeel van de app, toets van wat de AI ziet
 ═════════════════════════════════════════════════════
   • Adminmenu: 📂 Log inlezen (PLLogImport). Leest een eigen export, Torque (breed) en Car Scanner (lang, komma-decimalen); rekent °F, mph, psi, inHg, bar en lb/min om; een onbekende eenheid valt weg met een waarschuwing; een VIN-kolom wordt niet gelezen. Daarna het verzamelscherm (basisoordeel) en op verzoek de AI
   • scenariolog/: zes verzonnen logs (gezond, thermostaat open, arm mengsel, sensorglitch, niet gemeten, dynamo laadt niet) met BASIS en SIGNAAL in de kop; maak.js maakt ze opnieuw. AI MOET / AI MAG NIET staan klaar voor laag B (nog niet gekeurd)
   • Een ingelezen log gaat niet over de verbonden auto (aanlevering.extern): apiFetch stuurt het voertuig uit de log mee, zonder dossier, live toestand, rijsituatie, eerdere rapporten, aanlevering of kenmerken van de actieve auto; het PDF-rapport draagt geen kenteken of foutcodes van die auto; het archief noemt het "Ingelezen log" en stuurt het niet naar het dossier. bproef-logimport.js + vier mutaties
   • test-scenariolog.js: basisoordeel per scenario, elk signaal zichtbaar in de prompt, de kop nooit in de prompt; zeven mutaties. Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 16-11-2026 — Hyperlane staand: grote ringen naast elkaar
 ═════════════════════════════════════════════════════
   • Volledig scherm staand: toeren- en snelheidsring naast elkaar bovenaan (± 46% van de breedte, was op een telefoon 70 px), het midden eronder over de volle breedte met een groter hoofdgetal. bproef-hyperlane.js meet de maat; drie mutaties

 ═════════════════════════════════════════════════════
 15-11-2026 — Demo-Mazda met het echte CX-5-pakket
 ═════════════════════════════════════════════════════
   • Demo: de Mazda CX-5 rijdt met de 52 mode 01-PIDs die een CX-5 2018 meldt (nepauto-profiel cx5), elk met een gezonde waarde; status-PIDs vast (MIL uit). test-demopakket.js + vier mutaties
   • Blok 5: één nieuwe proef

 ═════════════════════════════════════════════════════
 16-11-2026 — Besluiten na #723: testrun uitgesteld, batterijmeting, D1 klaar voor de rit
 ═════════════════════════════════════════════════════
   • Opstart: testrun, meetkamer en meetcoach (± 380 KB) laden pas bij gebruik of vanzelf voor de beheerder; PLRit, PLBudget en de gat-duidingen staan los in pidlane-ritwaarnemer.js (#690)
   • Batterij: bij een beheerderslogin meet de app tot 13-12 het accuverbruik per toestand en vraagt hij bij de volgende start het Android-percentage, met een schermafdruk als je wilt (#691)
   • Aandrijfvorm: elk model en elk antwoord op de vormvraag gaat als logregel naar D1, om de grenzen 15 kW en 1,05× na te meten (#695)
   • Tankvraag: telt zijn vragen en antwoorden als app-maat; nieuwe meetopdracht in meetproeven/667-tank.* (#667)
   • D1: wielslip (opdracht 44) met de nulstand, contactopdracht (41) dicht bij 0 ATST-stappen (#669, #509)
   • Blok 5: drie nieuwe proeven; CAMPAGNE: de rit van 16-11 sluit nu ook #669

 ═════════════════════════════════════════════════════
 16-11-2026 — Issueronde na #722: één rit sluit drie issues
 ═════════════════════════════════════════════════════
   • Toeschouwer: de opstart vóór de eerste verse snelheid telt niet meer als meetgat (#650)
   • Berekend: het bewijs van een meetopdracht noemt per CA-code hoe vaak, aan welke kant en bij welke bronwaarden hij buiten de tegel viel (#650)
   • Verzamelscherm: de rit van zojuist telt een half uur, ook na stilstand en een herverbinding; de meetcoach zegt "open 4× een analyse" (#650)
   • Verbinding: elke ELM-weigering met de reden van de sluiting en de tijd sinds de achtergrond; samen met de ATST-stappen in het bewijs (#509)
   • Home: bij een geschatte aandrijfvorm eenmalig "Kan deze auto elektrisch wegrijden?"; Ja of Nee maakt de vorm bewezen (#695)
   • Zuiniger: uit beeld staan de CSS-animaties stil (#691)
   • Blok 5: vier nieuwe proeven; CAMPAGNE heeft het meetplan voor de rit van 16-11

 ═════════════════════════════════════════════════════
 15-11-2026 — Issueronde zonder rit
 ═════════════════════════════════════════════════════
   • Tankvraag leert van "Nee, niet getankt": per voertuig een drempel net boven de onterechte sprong (#667)
   • Home: herinnerkaart met Aanzetten / Niet nodig, uitleg achter ⓘ (#715)
   • Check mijn auto: getoetst met een échte tik; het checkvenster komt boven wat erover ligt (#714)
   • Wielslip: nulstand per rit zonder gas; opdracht 44 meet wiel-rest-pct en wiel-schaal-pct (#669)
   • Hyperlane staand: toerenring zonder CA18, EV in het midden op de accu, bevinding in een eigen strook (#716)
   • Overzicht: een categorie die helemaal uit staat klapt in (#718)
   • Visueel: stand als woord nu met browserproef en tegenproef (#683)

 ═════════════════════════════════════════════════════
 15-11-2026 — Bevinding vuile MAF niet meer op een hybride
 ═════════════════════════════════════════════════════

 - "Mogelijk vuile MAF / verstopt luchtfilter" ging af tijdens elektrisch
   rijden: toerental en belasting van vlak ervoor, luchtmassa al op nul. De
 ═════════════════════════════════════════════════════
 15-11-2026 — Overzicht: motorwaarden "uit" bij een stilstaande motor (#718)
 ═════════════════════════════════════════════════════

 - Rijdt een hybride op de accu, of staat de motor stil bij start/stop
   (PLAandrijving: motorDraait false), dan tonen toerental, belasting,
   gasklep, luchtmassa, trims en verbruik "uit" in plaats van 0,00, gedimd en
   zonder oordeel (ovzMotorUit). Staat een hele kaart uit, dan zegt de kop
   "uit". Elektrisch stond al boven Motor bij een hybride of EV.

   regel krijgt de hybride-poort van de thermostaatregel (_bevPoort).
 15-11-2026 — Rijbeeld op de energieweergave (#717)
 ═════════════════════════════════════════════════════

 - Het woord in het midden (EV, Motor, Laden, Zeilt, Stil) komt uit
   PLAandrijving.beweging(): één oordeel uit de aandrijftoestand, het pedaal
   en de vertraging, dat pas na 1,5 s omgaat. Laden alleen bij aanhoudend
   remmen met het pedaal los (aan vanaf 20 %, uit onder 6 %). Tot nu toe won
   één vertragend snelheidsmonster van de toestand, en sprong het woord na
   het wegrijden alle kanten op.

 ═══════════════════════════════════════════════════════════
 14-11-2026 (avond) — Deelvoet onder rapporten, review-vraag
 ═══════════════════════════════════════════════════════════

 - Elk gedeeld rapport (tekst, PDF, AI-rapport, opname-samenvatting) draagt
   "Gemaakt met PidLane" met de eigen uitnodigingslink (PLVriend.voet,
   plMetVoet). Niet onder testrun en logboek (ruw). De code wordt na het
   inloggen één keer opgehaald en per account bewaard (pl_mijn_code).
 - PLReview: in de Android-app na een groene foutcodelezing een kaart
   "Bevalt PidLane?" met Beoordelen (Play-pagina), Later en Nee bedankt.
   Pas na 3 dagen en 3 verbindingen, hoogstens 3 keer, 60 dagen ertussen,
   nooit tijdens het rijden.

 ═══════════════════════════════════════════════════════════
 14-11-2026 — Aftelbalk, kortere intro, updatemelding, schakeladvies, vriend uitnodigen
 ═══════════════════════════════════════════════════════════

 - Verbinden gaat altijd via de 5 s-aftelbalk met Nu verbinden en
   Annuleren; het vinkje "altijd automatisch" is weg. De balk loopt pas als
   de intro weg is, het inlogscherm dicht is en de app in beeld staat, en
   begint opnieuw na een uitstapje naar de achtergrond (PLStrook.magAftellen).
 - Terugkeer naar de app herverbindt alleen een verbinding die er wás toen
   de app wegging, en ook dan via de aftelbalk (pidlane-neon.js). Daarvoor
   startte elke terugkeer "Adapter zoeken", ook na Annuleren of bij inloggen.
 - Intro korter en rustiger: 3,1 s in plaats van 4,9 s, zonder de drie
   kaarten en de dwarslijnen. Geen toast meer over het hervatte live-log.
 - Updatemelding (PLVersie): na een deploy een kaart "Nieuwe versie" met
   Nu bijwerken (plHardReload) en Later; niet tijdens een verbinding of de
   intro. De worker geeft het deploy-id op /app-versie (version metadata).
 - Visueel: het schakelbalkje van Hyperlane — tien lampjes en een ▲ boven
   de versnelling. Aan/uit met een tik op de versnelling of in Mijn
   voorkeuren (pl_vis_schakel).
 - Nodig een vriend uit (PLVriend, Meer → 🎁): eigen code PL-XXXXXX en een
   link ?u=CODE. Credits (vriend 10, uitnodiger 20, hoogstens 10×) pas bij
   de eerste auto van de vriend die nog niet bij PidLane bekend was.

 ═══════════════════════════════════════════════════════════
 10-11-2026 (avond) — Hyperlane: tablet-modus simuleren, Hartslag uit de keuze
 ═══════════════════════════════════════════════════════════

 - Admin-menu: "📱 Simuleer tablet-modus: aan/uit" (pl_hl_tablet_sim). Aan:
   de cockpit van Hyperlane op elk liggend scherm, ook een telefoon
   (cockpitKeuze). Staand blijft de telefoonindeling.
 - Op een telefoon een ondergrens voor de kleine cockpitlabels en de
   grafiek iets lager, weg van de melding bovenin.
 - Hartslag staat niet meer in de achtergrondkeuze; een bewaarde Hartslag
   wordt Aurora. De tekening zelf (polsBij) blijft staan.

 ═══════════════════════════════════════════════════════════
 10-11-2026 (avond) — Verbinden: kenteken als wachtmoment, doek tot het klaar is
 ═══════════════════════════════════════════════════════════

 - Een nieuwe auto zonder kenteken: het verbinden houdt stil bij Auto, met
   het veld in de strook (PLStrook.wachtKenteken). Klaarzetten begint pas na
   Opzoeken of Later, dus de RDW-brandstof stuurt de sensorscan al. Rijdend
   geen wachtmoment; dan komt de vraag na het verbinden, zoals voorheen.
 - Een "let" haalt het doek niet meer weg; alleen een fout of het
   verbindscherm dat overneemt (st.venster). De meetcoach en Check connectie
   verschenen anders halverwege het verbinden.
 - Enter in het kentekenveld zoekt op.

 ═══════════════════════════════════════════════════════════
 10-11-2026 (avond) — Hyperlane: rustige rijstijl in Auto, standmenu boven de lampjes
 ═══════════════════════════════════════════════════════════

 - In Auto sprong AUTO · ECO/CRUISE/SPORT bij elk tikje gas. Nu met
   hysterese (0,06 rond de grenzen) en wachttijd: omhoog na 1,5 s, omlaag
   na 4 s (modusRustig).
 - Het menu Auto/Eco/Sport/Cruise viel op volledig scherm achter de
   lampjes-capsule. Zolang het open is gaan de lampjes uit beeld.

 ═══════════════════════════════════════════════════════════
 10-11-2026 — Verbindstrook weg na verbinden, nieuwe lampjes motor/accu
 ═══════════════════════════════════════════════════════════

 - De strook "Verbinden ▾" bleef bovenin hangen zodra één regel op "let"
   stond. Nu: verbonden en niets loopt of vraagt → weg (PLStrook magWeg).
   Inklappen als er niets meer loopt is wegdoen.
 - Motor- en acculampje boven de meter opnieuw ontworpen: één glazen chip
   met een ring om het icoon als meter (belasting, accustand), geen balkje
   meer dat buiten de chip loopt. Hybride in dezelfde vorm: "Aandrijf 62%"
   met de 12 V erachter. Kop kapt af met …, volle tekst in de titel.

 ═══════════════════════════════════════════════════════════
 09-11-2026 (nacht) — Zonder adapter een eigen uitkomst (#705)
 ═══════════════════════════════════════════════════════════

 - Papierenrapport voor de koper: RDW, NAP, APK, export, terugroepacties,
   bekende zwakke punten van het merk, wat je bij de bezichtiging zelf
   nakijkt en vragen voor de verkoper. Te bewaren in Rapporten. Nooit
   "groen": de elektronica is niet uitgelezen, en dat staat erbij.
 - Onderhoud volgens leeftijd en km (algemene richtwaarden, het boekje gaat
   voor), een checklist voor een lange rit, en het echte verbruik uit je
   tankbeurten naast de typekeuring.
 - Er is iets mis zonder adapter gaat naar de klachtenwijzer, met de
   klachten die je al koos.
 - Alle functies: een 🔌 bij elke kaart die meet, en zonder adapter een
   kaart met verbinden, de uitkomst zonder adapter en de demo.
 - Aankooprapport: een leeg opgezochte terugroepactie won van de RDW-vlag
   "openstaand" en gaf groen. Nu telt dan de vlag.

 ═══════════════════════════════════════════════════════════
 09-11-2026 (avond) — Zonder adapter: plannen kan, meten wacht op de adapter
 ═══════════════════════════════════════════════════════════

 - Er is iets mis, Rit starten, Kopen of verkopen en Voorbereiden werken
   zonder adapter tot en met het plan. Wie dan iets start dat meet, krijgt
   één kaart: Verbinden, wat zonder adapter al kan (Kenteken-check, Foutcode
   opzoeken, demo) en terug naar het plan. Voorheen verzamelde de
   sensorcontrole 0 sensoren in 0 s en wisselden vijf modules stil van tab.

 ═══════════════════════════════════════════════════════════
 09-11-2026 (avond) — RR-formulier: één nette regel per sensor
 ═══════════════════════════════════════════════════════════

 - Vinkje en sensornaam staan naast elkaar, de eenheid rechts in een donkere
   keuzelijst in plaats van een witte systeemlijst.

 ═══════════════════════════════════════════════════════════
 09-11-2026 (avond) — Verbinden heeft weer een uitweg
 ═══════════════════════════════════════════════════════════

 - Tijdens het verbinden staat er een knop Stoppen in de strook. Hij sluit
   wat openstaat en haalt het doek weg; de app werkt verder zonder adapter.
   Een poging die nog naloopt meldt daarna niets meer.

 ═══════════════════════════════════════════════════════════
 09-11-2026 — Mijn voertuigen: niets meer over de schermrand
 ═══════════════════════════════════════════════════════════

 - ACTIEF bleef bij grote tekst en een lange autonaam buiten de kaart:
   de grafiek had een algemene regel voor de klassenaam die Mijn voertuigen
   ook gebruikt. De grafiekregels gelden nu alleen nog in de grafiek.
 - De balk "Bewaren / Alles bewaard" onder Sensoren is dicht en loopt door
   tot de onderrand; de lijst schijnt er niet meer doorheen.

 ═══════════════════════════════════════════════════════════
 09-11-2026 — Verbindstrook: rustig scherm tijdens het verbinden
 ═══════════════════════════════════════════════════════════

 - Zolang het verbinden loopt, ligt er een doek achter de strook: de
   schermen eronder springen niet meer heen en weer. Bij een fout, een
   kentekenvraag of het verbindscherm gaat het doek weg.
 - Staat alles goed, dan verdwijnt de strook helemaal in plaats van als
   balk "Verbonden" bovenin te blijven hangen.

 ═══════════════════════════════════════════════════════════
 08-11-2026 (nacht) — Zuiniger: geen timers meer zonder reden (#691)
 ═══════════════════════════════════════════════════════════

 - Zonder verbinding en met de app uit beeld tikt er nu niets meer, behalve
   de sessiehartslag (elke 30 s). Daarvoor gingen er twintig timers af,
   versnelling en telemetrie elke 200 ms.
 - Met een verbinding meten versnelling, telemetrie, berekende waarden,
   accu, rit en leerrit gewoon door, ook met Maps ervoor.
 - Onderbalk, startscherm, statusstipjes, grafiek, de kaarten en het weer
   verversen alleen nog in beeld; terug in beeld meteen.
 - "Minder beweging" op de telefoon stopt nu alle eindeloze animaties.
 - Opstart (#690, deel 1): de foto van de 1-euro-bandentest is een los
   webp-bestand dat pas laadt als je de bandencheck opent, in plaats van
   205 KB base64 die bij elke start geparsed werd.
 - Opstart (#690, deel 2): de proeven van blok 5 (537 KB) staan in
   pidlane-proeven.js en worden pas geladen als de testrun opent. De boot
   laadt nu ongeveer 5,3 MB aan scripts in plaats van ruim 6 MB.

 ═══════════════════════════════════════════════════════════
 08-11-2026 (avond) — Het kenteken hoort bij de VIN (PLIdentiteit)
 ═══════════════════════════════════════════════════════════

 - Een nieuwe auto krijgt nooit meer stil het kenteken van de vorige. Het
   kenteken van de verbonden auto komt uit één plek (pidlane-identiteit.js):
   een bekende VIN geeft zijn eigen kenteken, een nieuwe VIN of een auto
   zonder VIN is onbekend tot je het bevestigt. Nagebouwd vóór de fix: een
   Mazda werd "Peugeot 208, diesel" met het oude kenteken in zijn profiel.
 - De strook vult het vorige kenteken alleen voor, met "controleer"; wat je
   typt blijft staan als de strook bijwerkt.
 - Een nieuwe auto: Inrichten / Niet nu als knop in de strook (de wizard had
   sinds het stille verbinden geen ingang meer, behalve in Meer).
 - Zonder VIN gaan de aangevinkte sensoren en de versnellingsindicator van
   Mijn voertuigen alleen aan als het kenteken dat van het actieve voertuig is.
 - Na een herlaad met "altijd automatisch" start er nog maar één verbinding.

 ═══════════════════════════════════════════════════════════
 08-11-2026 — Verbinden zonder vensters; na het inloggen het hoofdmenu
 ═══════════════════════════════════════════════════════════

 - Na het inloggen kom je in het hoofdmenu in plaats van het verbindscherm.
   Met een adapter die al eens verbond telt een strook bovenin vijf seconden
   af (Nu verbinden, Annuleren, vinkje "altijd automatisch"); dat geldt ook
   bij het openen van de app.
 - Verbinden met de knop stelt geen vragen meer: geen kentekenstap vóór het
   protocol, geen "voertuig bekend, overslaan?", geen samenvatting, geen
   keuze Inrichten/Meteen rijden en geen Check-venster. De nieuwe strook
   (PLStrook) toont Adapter, Protocol, Auto, Klaarzetten en Foutcodes met
   een vinkje en klapt in als alles goed staat.
 - Kenteken van een nieuwe auto: in de strook, alleen in stilstand. De
   foutcodes worden één keer per auto per dag stil gelezen en vastgelegd;
   een rode of oranje regel opent Check mijn auto.
 - Lukt een stap niet zonder vraag (geen protocol herkend, adapter stil),
   dan komt het verbindscherm terug zoals vroeger.

 ═══════════════════════════════════════════════════════════
 07-11-2026 — Ritten zonder onmogelijke uitersten; mild hybride tot 15 kW
 ═══════════════════════════════════════════════════════════

 - Een rit telt een snelheid, koelwater- of accuwaarde alleen nog als
   uiterste (en voor de afstand) als hij binnen het bereik ligt — zonder de
   rand van de codering: 255 km/u en 215 °C zijn 0xFF, −40 °C is 0x00 — en
   fysiek kan volgen op de vorige goede waarde. Een rit van een klant stond
   op "max 255 km/u" en "accu ≥ 0,0 V". Opgeslagen ritten met zulke waarden
   tonen ze niet meer; de rit bewaart hoeveel monsters er niet meetelden.
 - Mild hybride is nu tot 15 kW elektrisch (was 20): de Jeep Avenger
   e-Hybrid (15,6 kW) rijdt bij lage snelheid elektrisch en is dus vol.

 ═══════════════════════════════════════════════════════════
 07-11-2026 — Alles volgt de aandrijving: berekend, pollus, meters, accu, demo
 ═══════════════════════════════════════════════════════════

 - `aandrijfProfiel()`: welke verbranding (benzine/diesel/LPG) en of de
   auto elektrisch rijdt, als twee vragen. Een diesel-hybride rekent nu als
   diesel (geen luchtmassa-route, roetfilterteller, dieselprijs, raildruk
   snel); LPG rekent de luchtmassa om met LPG-constanten. Een mHEV heet
   overal benzine of diesel.
 - Nieuwe berekende waarde CA18 Vermogensvraag: gevraagd vermogen en
   terugwinnen, voor elke meter. Hyperlane toont hem op een hybride in de
   grote ring; geen "MOTOR KOUD" meer terwijl een plug-in op de accu rijdt.
 - Temperatuur toont op een hybride de aandrijfaccu (fabriekscode uit OBDb),
   Emissie op een diesel-hybride het roetfilter, Verbruik "EV" op de accu.
 - Pollus: de accu van een hybride vaker (de olietemperatuur niet meer),
   de hybride-voorinstelling met gaspedaal en de juiste verbranding.
 - Accu: op een hybride laadt bij READY de DC/DC-omvormer; geen startdip of
   rustmeting bij elke motorstart.
 - Demo: Ford Puma (mild), Qashqai e-Power (serieel), Niro PHEV en een
   diesel-hybride, en de demo rijdt nu echt zoals zijn aandrijving.

 ═══════════════════════════════════════════════════════════
 07-11-2026 — Aandrijfvorm: mild, vol, plug-in en serieel hybride
 ═══════════════════════════════════════════════════════════

 - Het RDW-kenteken geeft nu ook de aandrijfvorm (`aandrijfUitRdw`): met
   stekker = plug-in, tot 20 kW elektrisch = mild hybride, meer elektrisch
   dan motorvermogen = serieel, anders vol. Een mild hybride (Swift, Puma,
   CX-5 vanaf 2021, Octavia e-TEC) heet voortaan benzine of diesel en krijgt
   geen EV-logica meer. PLKenmerk kent mild_hybride, plugin en serieel.
 - Rijden op de accu leest niet langer als een dode toerental- of
   belastingsensor in het rapport en bij de AI. Op een gewone auto blijft
   0 tpm bij snelheid wél verdacht.
 - De balk zegt "Zeilen" bij een mild hybride die uitrolt, en "Motor laadt
   accu" bij een seriële hybride. Geen versnellingscijfer bij een (e-)CVT of
   seriële hybride, en geen "N" als de motor tijdens het rijden uit staat.
 - De AI hoort hoe lang de motor tijdens het rijden uit stond, en dat
   toerental 0 bij snelheid dan normaal is.
 - Een seriële hybride die stilstaand laadt telt in het volledig onderzoek
   en de rapportgrafiek als "motor laadt", niet als stationair of 2500 tpm.
 - Mijn voertuigen: een mild hybride die vroeger als hybride is opgeslagen,
   wordt bij de dagelijkse RDW-ronde zijn verbranding.

 ═══════════════════════════════════════════════════════════
 07-11-2026 — Zuiniger: schermtimers slapen, Hyperlane op tempo (#691)
 ═══════════════════════════════════════════════════════════

 - De monitorchip, het bulkdashboard en de monitorknop verversen alleen
   nog als de app in beeld is (PLRust). Uit beeld is de timer weg, niet
   alleen stil; terug in beeld klopt het scherm meteen.
 - Hyperlane tekent hoogstens 60 beelden per seconde (een scherm van 120 Hz
   tekende er 120) en 30 als de auto langer dan 5 s stilstaat.
 - De zuinigstand (hitte of lege accu) geldt nu ook op de telefoon, niet
   alleen in de tabletcockpit.

 ═══════════════════════════════════════════════════════════
 06-11-2026 — Contact uit op het lampje, schakellampjes vrij van de balk
 ═══════════════════════════════════════════════════════════

 - Contact uit (PLContact) wint van het laatste aandrijfoordeel: het
   motorlampje zei minutenlang "Motor aan 28%" bij een auto die uit stond.
 - Hyperlane liggend op volledig scherm: het midden telt de statusbalk van
   de telefoon mee. Met grote tekst schoven de schakellampjes onder de
   lampjesbalk.
 - Het midden-knopje heeft zijn tekst bij de opbouw, niet pas bij de eerste
   frame (#657; de browserproef werd daar op CI rood van).

 ═══════════════════════════════════════════════════════════
 06-11-2026 — Versie 3.5.0 voor de release
 ═══════════════════════════════════════════════════════════

 - APP_VERSION en package.json naar 3.5.0; mutatie in plmutate.sh mee.
 - PLAY-INZENDING.md: release notes 3.5 in §14, "Let op bij 3.5.0" in §16b;
   de upload-build staat op nog te bouwen.
 - Handleiding gecontroleerd tegen 3.5.0.

 ═══════════════════════════════════════════════════════════
 06-11-2026 — Het startscherm in drie lagen, zelf in te delen
 ═══════════════════════════════════════════════════════════
 - Home is de auto met één hoofdknop: Verbind adapter, Check mijn auto of
   Naar Live, met drie live of bekende waarden. Daaronder Voor jou nu (één
   melding: open punt, APK, koude motor, winter) en Snel naar.
 - Meer → Startscherm aanpassen: blokken aan/uit en in volgorde, eigen Snel
   naar, begin vanaf Bestuurder, Kenner of Garage; een klant bewaart het in
   zijn account.
 - Expert op afstand staat in Meer en in het verbindscherm, niet meer op Home.

 ═══════════════════════════════════════════════════════════
 06-11-2026 — Aangevinkte sensoren gaan aan, wizard Grondig is zichtbaar
 ═══════════════════════════════════════════════════════════
 - Zonder chassisnummer (oudere auto, adapter zonder 0902) gaat de selectie
   uit Mijn voertuigen → Sensoren nu aan op het actieve voertuig.
 - Wizard → Sensoren → Grondig opent Mijn voertuigen op het subtabblad Zoeken,
   pas als het tabblad er staat; de zoekronde liep onzichtbaar in Mijn sensoren.

 ═══════════════════════════════════════════════════════════
 06-11-2026 — Grondig keurt op het bereik van OBDb, ook met eenheid
 ═══════════════════════════════════════════════════════════
 - Een sensorspanning van 321 V (Mazda 22038E) wordt niet meer aangeboden.
 - Na een omrekening en bij de plaatshouder max 1 telt het bereik niet.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Slim visueel: de themakeuze blijft open bij een herbouw (#657)
 ═══════════════════════════════════════════════════════════
 - Een nieuwe sensor of de demo die opstart sluit de themastrook niet meer.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Hyperlane: het midden-knopje wisselt meteen (#657)
 ═══════════════════════════════════════════════════════════
 - Slim/Versnelling staat direct op het knopje, niet pas bij de volgende frame.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Standen uit OBDb als sensor (besluit d deel 2, #670)
 ═══════════════════════════════════════════════════════════
 - Aan/uit, ja/nee en keuzelijsten (versnelling, modus) komen in Grondig
   mee. De formuletaal kreeg [b:n]: n bits vanaf bit b, geteld zoals OBDb.
 - Een stand wordt gekeurd op zijn lijst; de lijst gaat mee in de opslag.
 - De meter toont een stand als woord ("aan", "Second gear").
 - De PID-bibliotheek bewaart bereik en standen; nieuwe kolommen in kp_pid_bib.
 - Vloot: gemiddeld 96,6 → 98,8 %, 39 van 40 op of boven 90 %.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Getallen zonder eenheid uit OBDb als sensor (besluit d, #670)
 ═══════════════════════════════════════════════════════════
 - Misfire- en kloptellers, lambda en overbrenging komen in Grondig mee,
   gekeurd op het bereik uit OBDb, dat ook de schaal van de meter wordt.
 - Een ruwe waarde of een onbekende eenheid niet.
 - Vloot: gemiddeld 90,7 → 96,6 %, 37 van 40 op of boven 90 %.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — De wizard vinkt banden, laadregeling en wielen aan (#675)
 ═══════════════════════════════════════════════════════════
 - Grondig → vooraf aangevinkt: alle banden (op verzoek, geen plek in de
   pollus), per laadrol één code (gevraagde spanning, SoC, stroom,
   accutemp, leeftijd), en de vier wielsnelheden als set.
 - Bij opnemen: acculeeftijd eens per minuut, accutemperatuur elke 10 s.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Geen spook-PIDs meer na Snel (#616)
 ═══════════════════════════════════════════════════════════
 - Een steunblok dat NO DATA zegt, of een PID die los gemeten NO DATA
   gaf, houdt de merkpreset tegen. Nissan Leaf (geen mode 01): na Snel
   11 → 0 aangenomen PIDs. Het opgeslagen profiel verliest er niets door.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Fabriekscodes op BMW/MINI extended addressing (#670)
 ═══════════════════════════════════════════════════════════
 - OBDb 6F1 met eax wordt het adres 6F1:12>612; de app vraagt het met
   ATCEA12 en een flow control met het adresbyte voorop, en zet ATCEA uit.
 - Worker en app keuren dat adres; generator en nepauto kennen ATCEA.
 - Vloot: Mini 44 → 87 %, BMW 73 → 93 %, gemiddeld 89,2 → 90,7 %.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Fabriekscodes op VAG 29-bit (17FC00xx, ID.3) (#670)
 ═══════════════════════════════════════════════════════════
 - OBDb hdr FC00 met pri/tst wordt het adres 17FC0076>17FE0076; de app
   vraagt het met ATCP17 + ATSH van zes en zet daarna ATCP18 terug.
 - Worker en app keuren dat adres allebei als ECU van een eigen PID.
 - Generator en nepauto kennen het (ATCP, alleen op een 29-bit bus).
 - Vloot: ID.3 21 → 91,8 %, gemiddeld 87,4 → 89,2 %, 26 van 40 ≥ 90 %.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — De preset op merk verliest wat OBDb niet kent (#616)
 ═══════════════════════════════════════════════════════════
 - Wat applyVehiclePIDPreset() zonder steunbit toevoegt is een aanname.
   Komt de mode-01-lijst van model en bouwjaar binnen (Grondig, of de
   automatische OBDb-zoekronde), dan gaat eruit wat daar niet in staat en
   nooit een geldige waarde gaf. Nissan Leaf: elf spook-PIDs weg.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Fabriekscodes met teken en met mV, mA en cm (#670)
 ═══════════════════════════════════════════════════════════
 - Formuletaal: S8( ), S16( ), S24( ), S32( ) = getal met teken (two's
   complement). App en Worker keuren hem allebei; OBDb "sign" gebruikt hem.
 - millivolts, milliamps en centimeters worden V, A en mm.
 - Vloot: gemiddeld 83,8 → 87,4 %, 25 van 40 op of boven 90 %.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Grondig zoeken met de steunlijst van het bouwjaar (#670)
 ═══════════════════════════════════════════════════════════
 - Worker: obdb_steun haalt command_support.yaml van model en bouwjaar
   (anders ±1, ±2 jaar). De app vraagt alleen nog wat dat jaar in OBDb
   beantwoordde, en zonder de kap van 60.
 - Mijn voertuigen → Sensoren → 🚀 (en Grondig in de wizard) test naast de
   bibliotheek ook OBDb rechtstreeks; de bibliotheek blijft 60 per keer.
 - Vloot: gemiddeld 75,6 → 83,8 %, 24 van 40 op of boven 90 %. Een deel
   komt uit een eerlijkere meting (nepauto, noemer), zie het archief.

 ═══════════════════════════════════════════════════════════
 05-11-2026 — Nagebouwde vloot uit OBDb en de dekkingsproef (#670)
 ═══════════════════════════════════════════════════════════
 - plnepvloot.js: 40 auto's uit OBDb (command_support + ruwe antwoorden +
   signalset) naar nepvloot/, mode 01 én fabriekscodes per ECU. Geen
   handwerk meer; CI haalt niets van het net.
 - bproef-dekking.js: per auto hoeveel van wat hij aanbiedt oproepbaar is
   na Snel (discovery) en Grondig (OBDb-zoekronde). Vloer per auto, mag
   alleen omhoog; de wens van 90 % is LET OP, geen FOUT.
 - Eerste meting: gemiddeld 75,6 %, 18 van 40 halen de wens. Mode 01
   1701/1701; fabriekscodes 319/1965. Geen app-wijziging.

 ═══════════════════════════════════════════════════════════
 04-11-2026 — Setup-wizard na de eerste verbinding per voertuig
 ═══════════════════════════════════════════════════════════
 - Keuzevenster na protocol en scan: 🧭 Inrichten of ⚡ Meteen rijden.
 - Stappen (meten eerst): toestemming, Leer de auto (kenteken, brandstof,
   turbo, km-stand), adaptersnelheid, sensoren snel/grondig, dashboard en
   weergave, onderhoud/tanken/conditie met laatste beurt en nulpunt, foto.
 - Halverwege sluiten = later verder: Meer → Setup-wizard, Mijn voorkeuren,
   Mijn voertuigen → Opnieuw inrichten.
 - Leerrit bij de eerste rit: na vijf minuten rijden een melding.

 ═══════════════════════════════════════════════════════════
 02-11-2026 — Kanteling niet meer grijs na remmen voor een drempel
 ═══════════════════════════════════════════════════════════
 - "Verschoven" (telefoon anders dan bij Nulstellen) telt pas na 2 s.
 - De bochtcorrectie gebruikt een snelheid tot 10 s oud (was 2 s).
 - Het verslag zegt per reden hoe lang de telefoon niet vast was, met de
   grootste afwijking en de oudste snelheid.

 ═══════════════════════════════════════════════════════════
 02-11-2026 — Hyperlane als cockpit op een tablet
 ═══════════════════════════════════════════════════════════
 - Tablet liggend (≥ 800×540) op volledig scherm: G-cirkel met spoor en
   piek, gas en rem als F1-balken, temperatuurbalken (koelwater, olie,
   inlaat, kat, ATF), neon-autootje in CSS-3D voor helling en kanteling,
   grafiek van de laatste minuut, binnenbogen turbodruk/belasting.
 - Rempedaal: eigen PID op naam (rem/brake) of met de hand (tik op de
   rembalk); zonder sensor "REM ~", geschat uit de vertraging.
 - Adaptief per scène, tik = groot tot 10 km/h, waarschuwingsrand
   (rood heet/alarm, oranje gas op koude motor), zuinig bij hitte of lege accu.
 - Op een telefoon verandert niets en vraagt de cockpit geen bustijd.
 - Strooklabel van een eigen sensor: "Engine Oil Temperature" wordt
   "OLIE" in plaats van "ENGINE OI…".

 ═══════════════════════════════════════════════════════════
 02-11-2026 — Wizardplan: namen die zeggen wat er gebeurt
 ═══════════════════════════════════════════════════════════
 - Het plan na "Er is iets mis" / de koopcheck heet "Jouw plan", met
   "Stap 1 · Eerst meten" en "Stap 2 · Kies wat je wilt weten"; knop Starten.
 - Elke meting en analyse heet naar wat hij doet (stijl van Rapport
   aanvragen), met duur en "gebruikt tegoed" waar dat vaststaat.
 - Systeemtest heet overal "Sensoren controleren", Totaalcheck/Conditiecheck
   overal "Brede controle" (wizard, Live, keuzescherm, handleiding).

 ═══════════════════════════════════════════════════════════
 02-11-2026 — Waakronde: geen waarde is geen "buiten fysiek bereik"
 ═══════════════════════════════════════════════════════════
 - Uit de auto: Brandstofraildruk (016D, een regelblok) stond oranje als
   "— MPa, buiten fysiek bereik". De parser gaf bewust geen waarde (bit in
   byte A uit, of een onvolledig meerframe-antwoord); de waakronde las elke
   null als "laag 1 keurde af". Nu eerst de waarde zonder laag 1
   (ruweWaarde()): geen getal = stil, wél een afgekeurd getal = bevinding.
 - test-waakronde: drie gevallen erbij, en "0 V" is nu echt 0000 (de oude
   toets gebruikte een half antwoord). Eén mutatie. Uitleg in het archief.

 ═══════════════════════════════════════════════════════════
 01-11-2026 — Nagelopen: Auto zegt AUTO, "In het formulier" springt mee
 ═══════════════════════════════════════════════════════════
 - Hyperlane: in Auto stond de rijstijl van modus() er kaal (ECO, CRUISE,
   SPORT) — dezelfde namen als de standen, dus Auto leek een gekozen stand.
   Nu "AUTO · CRUISE"; scènes (STIL, CRUISE · ZEN) blijven zoals ze waren.
 - Sensoren: "In het formulier" bij de buurscan vulde het formulier in een
   verborgen subblad. Nu springt hij naar Mijn sensoren, formulier open.
 - Nagelopen in de echte app, zonder verdere bevindingen: sensorkeuze op
   een strookplek per stand, wisselen tussen weergaves, volledig scherm met
   het standmenu, diesel (laaddruk), de knop "Eigen" uit de keuzelijst en
   Sensoren vanuit de accutest. Opslagformaat (eigen_pids, pid_selectie)
   ongewijzigd, dus de expert en de Worker merken niets.

 ═══════════════════════════════════════════════════════════
 01-11-2026 — Sensoren per voertuig: drie subbladen, één regel per sensor
 ═══════════════════════════════════════════════════════════
 - Uit het gebruik: "na vier pogingen nog steeds een wirwar". Het tabblad
   Sensoren heeft nu drie subbladen: Mijn sensoren · Erbij zoeken (alle
   sensoren zoeken, bibliotheek, buurscan) · Berekend.
 - Per sensor één regel: vinkje, naam, eenheid. Code, formule, tempo,
   testen, delen en weghalen staan achter een tik (details, blijft open na
   een herteken). "Zelf een code toevoegen" is ingeklapt.
 - Banden: één regel, één vinkje voor spanning en temperatuur van alle
   wielen. Wielsnelheid (PLEigen.wielRol) idem: één regel, één vinkje en één
   tempo voor alle vier, in plaats van vier losse kaarten in Voor analyse.
 - Bewaren blijft onderin in beeld; uitlegteksten bij zoeken ingeklapt.
 - Tests: test-garage (wielgroep + tegenproef), bproef-garage 4p; drie
   mutaties.

 ═══════════════════════════════════════════════════════════
 01-11-2026 — Hyperlane: de schakellampjes weer als losse ronde lampjes
 ═══════════════════════════════════════════════════════════
 - Op verzoek terug naar de weergave van vóór 2bb846a (28-10-2026): tien
   ronde lampjes groen → amber → rood, blauw op het schakelpunt, in plaats
   van de lichtstreep. Alleen CSS; de logica (leds()) is ongewijzigd.
 - Niet letterlijk de oude maten: het midden is sinds 28-10 smaller, en met
   1,6 cqw liepen ze 104 px breed over de ringen (midden 80 px). Nu vullen
   ze hoogstens het midden, nooit groter dan toen. bproef-hyperlane meet het;
   één mutatie.

 ═══════════════════════════════════════════════════════════
 01-11-2026 — Hyperlane: de stand zelf kiezen (Auto, Eco, Sport, Cruise)
 ═══════════════════════════════════════════════════════════
 - Tik op het standlabel boven het midden: een menu met Auto (de scènes,
   zoals altijd), Eco, Sport en Cruise. Bewaard in pl_hl_stand.
 - Per stand een eigen strook (PLVisProfiel.STROOK): Eco gas · belasting ·
   koelwater, Sport olie · inlaat (diesel: laaddruk) · belasting, Cruise
   koelwater · olie · accu. Koelwater, gas en accu blijven altijd gemeten:
   alarm, 0–100 en power-up lezen ze.
 - Een gekozen stand houdt het label vast; alarm, begrenzer en 0–100 gaan
   voor. Sport: schakellampjes op de rode streep, geen verbruik in het midden.
 - Bus: trage adapter = alleen de sensoren van de gekozen stand; PLLoad
   'snel' = die van alle standen (busRuim() in pidlane-visueel.js).
 - Tests: test-hyperlane blok 13 met twee tegenproeven; vier mutaties.

 ═══════════════════════════════════════════════════════════
 31-10-2026 — Eigen sensoren: geen maximum van 20 meer
 ═══════════════════════════════════════════════════════════
 - Op verzoek: de klant kiest zelf hoeveel eigen sensoren. PLEigen.MAX (20,
   hard afgekapt) is PLEigen.VEEL geworden: boven de 20 een oranje
   waarschuwing in Mijn voertuigen → Sensoren en bij "Alle sensoren zoeken",
   geen weigering. De zoekronde vinkt vooraf nog tot 20 aan.
 - worker.js: geen 400/409 meer bij 21+; alleen een opslagvangnet van 500.
 - Tests: test-mode21 (25 gaan erin), test-klantplatform (21 bewaard, 501
   is 400); twee mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 31-10-2026 — Versnelling volgt de schakeling, schakellampjes met ▲
 ═══════════════════════════════════════════════════════════
 - PLGear: twee verse paren binnen ±4% van een versnelling (en boven
   1200 tpm) tonen meteen; het stabiele venster blijft voor het leren.
   Gemeten in test-gear.js: 1400 → 600 ms na het opkomen van de koppeling.
 - Hyperlane: het midden wacht niet meer 0,6 s extra op een andere versnelling.
 - Schakellampjes lopen naar het schakelpunt van CA11 (rustig) of 90% van
   de rode streep (vol gas, belasting > 75%), knipperen daar en zetten een
   rode ▲ naast de versnelling; niet in de hoogste. PLBerekend.schakelPunt().

 ═══════════════════════════════════════════════════════════
 31-10-2026 — RR, tankvraag met buffer, onderhoud aan/uit, RDW en weer dagelijks
 ═══════════════════════════════════════════════════════════
 - RR (random rapport): eigen meetopdrachten per voertuig in Rapporten —
   doel, sensoren met eenheid, tempo, venster (knop/verbinden, klok,
   voorwaarden, max duur), opbouw en export (CSV NL/int, JSON), optioneel
   als rapport. Nieuw: pidlane-rr.js, test-rr.js, kolom kp_voertuig.rr.
 - Tanken: een sprong in stilstand moet blijven staan na het wegrijden
   (10 metingen, 5 rijdend, 90 s); het anker is het peil vóór het stoppen;
   na een vraag 45 min rust. Een helling of drempel vraagt niets meer.
 - Onderhoud bijhouden per voertuig aan/uit (kolom onderhoud, leeg = aan).
 - RDW: elke dag per voertuig met kenteken; de APK-datum volgt het RDW, de
   rest alleen als hij leeg is.
 - Weer: vers bij de eerste opstart (zodra er een plaats is), daarna op elke
   nieuwe dag, en bij terugkomen uit de achtergrond.
 - Bibliotheek: de modelsleutel laat het merk vooraf weg ("MAZDA CX-5" →
   cx5), voor elk merk. De rempedaal- en remdruksensoren van 07-10 zijn weer
   te zien bij voertuigen met de RDW-naam.

 ═══════════════════════════════════════════════════════════
 30-10-2026 — Hyperlane: een rustig midden
 ═══════════════════════════════════════════════════════════
 - Slim: een getal blijft minstens 6 s staan (koelwater-alarm en 0–100 gaan
   meteen); verbruik, gas en koelwater krijgen één nieuw getal per seconde.
 - Versnelling: een nieuwe moet 0,6 s kloppen, een onbekende blijft 12 s staan.
   Vol gas (≥ 80%) toont geen verbruik maar g, anders het gas (test-hyperlane.js).

 ═══════════════════════════════════════════════════════════
 30-10-2026 — De conditiekaart (#475)
 ═══════════════════════════════════════════════════════════
 - Het tabblad Conditie opent met een kaart: ring met de score, vier delen
   als balk, het verloop met de grens van 70 en de grootste oorzaak.
 - Een deel zonder ritmeting zegt "nog N", nooit 0. Vorm in PLConditie.CSS,
   de garage neemt hem mee in zijn stijlblok (test-conditie.js, blok 5).

 ═══════════════════════════════════════════════════════════
 30-10-2026 — ATST klimt niet meer aan de randen van contact uit (#509)
 ═══════════════════════════════════════════════════════════

 - Een ATST-stap in de 10 s vóór een contactstilte wordt bij het begin van
   die stilte teruggedraaid en telt niet meer in verbind-st-stappen.
 - Na "antwoordt weer" telt de regelaar 15 s niet: de ECU wordt dan nog wakker.
 - Het terugdraaien gaat als verbind-regel naar D1, naast de bijsturing.

 ═══════════════════════════════════════════════════════════
 30-10-2026 — Volledige kaart en inleren: wachten, voortgang, duur (#648)
 ═══════════════════════════════════════════════════════════

 - Het inleren voor een vaste expert wacht tot de zoekronde en de
   gezondheidscheck klaar zijn (telt ze in hun wrappers), in plaats van een
   vaste 20 s. De bezig-pill noemt elke stap; met ✕ breek je af.
 - De kaart geeft per stap de duur mee; de klant ziet elke stap in het
   meekijkscherm, en de expert krijgt "kaart bezig" in plaats van het alarm
   "geen live data".
 - bproef-kaart.js: de echte app tegen de nepauto (Golf), zonder rit.

 ═══════════════════════════════════════════════════════════
 29-10-2026 — De verkoper of garage als vaste expert (#646)
 ═══════════════════════════════════════════════════════════

 - Ik ben de expert → Koppelcode voor een klant: acht tekens, zeven dagen,
   één keer te gebruiken. De klant vult hem in bij Mijn voertuigen → Vaste
   expert, met een eigen akkoord.
 - Deelt die klant, dan heeft de gekoppelde expert meteen volledige toegang;
   de server herkent hem aan zijn eigen sessie. Andere experts houden basis.
 - Bij de eerste verbinding leert de app de auto één keer volledig kennen
   (alleen met een vaste expert, niet in demo, niet rijdend).
 - Intrekken kan in Mijn voertuigen en in het meekijkscherm, ook midden in
   een sessie (test-vasteexpert.js, bproef-toestemming.js).

 ═══════════════════════════════════════════════════════════
 29-10-2026 — Expert op afstand: twee niveaus van toegang (#645)
 ═══════════════════════════════════════════════════════════

 - De meekijkcode geeft basistoegang: meekijken, lezen en een snelle scan
   (foutcodes, zelftests, mode 06). Die start vanzelf als de eerste expert
   binnenkomt en de app nog niets van de auto weet.
 - Opname, AI-analyse en "Volledig in kaart" (diep zoeken, merkspecifieke
   PIDs, mode 06; alleen bij stilstand) vragen volledige toegang. De klant
   tikt op Toestaan, en de Worker dwingt het af. Het vervalt bij een
   verbindingsprobleem, tenzij "Tot ik stop met delen" aanstaat.
 - De werkplek zegt wat er niet gemeten is; een lege auto heet niet meer
   gezond. De foutcodecheck, merkspecifieke PIDs en een te grote vstate komen
   nu wél (of gemeld) bij de expert aan (test-toestemming.js).

 ═══════════════════════════════════════════════════════════
 29-10-2026 — Eigen weergave per sensor: eenheid, factor, schaal
 ═══════════════════════════════════════════════════════════

 - In het keuzevel van een plek (Visueel en elk profiel, ook Hyperlane)
   staat ⚙ naast elke sensor: eenheid, vermenigvuldig met (kPa → bar:
   0,01), minimum en maximum, decimalen. Per sensor in pl_weergave.
 - Een sensor zonder bruikbare schaal (0123: 0–655350 kPa) kan zo toch op
   een boog; de lijst "zonder schaal" toont nu ook vaste sensoren.
 - Alleen de weergave rekent om: ruwe waarde, oordeel en opname blijven
   in de eenheid van de app (test-weergave.js).

 ═══════════════════════════════════════════════════════════
 29-10-2026 — Rapporten: een rapport aanvragen
 ═══════════════════════════════════════════════════════════

 - Bovenaan Rapporten: ➕ Rapport aanvragen. Alle tien rapporten (foutcodes,
   onderzoek, brede controle, accu, mode 06, rit, AI, monitor, aankoop,
   brandstof) met wat ze meten en hoe lang; ▶ Start begint de test die het
   rapport vult. Meetrapporten wachten op de adapter (demo telt mee).
   Tests: test-rapportaanvraag.js, bproef-aanvraag.js, blok 5.

 ═══════════════════════════════════════════════════════════
 29-10-2026 — Rapporten: gekeurd vóór ze de deur uitgaan
 ═══════════════════════════════════════════════════════════

 - Elke export gaat door plKeurExport(): NaN, undefined, [object …], een
   lege meetwaarde of een grens van X tot X geeft geen bestand maar een
   melding met de reden. Ook PLRapport.pdf (AI-, aankoop-, accurapport).
   Testrun en logboek (ruwe logs) alleen op leegte.
 - PDF: een rapport met === KOPPEN === wordt opgemaakt (kopjes, gekleurde
   labels, bewijs als opsomming, de grens van OBD onderaan) in plaats van
   een courier-dump. Alle tekst door plPdfTekst(): het minteken werd een ".
 - Onderzoek: rustspanning boven 13,2 V is geen rustmeting; nieuw blok
   "Wat dit oordeel beperkt"; de conclusie zegt wat bij de klacht in orde
   is; uitgesloten met het sterkste tegenbewijs; verloop zonder gaten.
 - Mode 06: waarde en grens 0 is een lege test, geen "krap".

 ═══════════════════════════════════════════════════════════
 29-10-2026 — Nieuwe auto, schone start
 ═══════════════════════════════════════════════════════════

 - Menu → "🧽 Nieuwe auto — schone start" (beheer en ontwikkelaar): het
   toestel vergeet alles van eerdere auto's (sensoren, VIN-profielen, actief
   voertuig, geschiedenis, bulk-opnames) en herstart. Login, tegoed, adapter
   en weergave blijven. Alleen een bewaarlijst blijft; de rest gaat weg.
 - Beheer → Klanten → "Schone start aan": een testaccount dat bij elke login
   leeg begint. De Worker wist dan Mijn voertuigen, ritten en rapporten van
   dat account (niet het akkoord, niet het tegoed), de app wist het toestel.
   Nieuwe kolom klanten.SchoneStart, gaat er met ALTER bij (test-schoon.js).

 ═══════════════════════════════════════════════════════════
 29-10-2026 — De deur in de Hyperlane-look
 ═══════════════════════════════════════════════════════════

 - Intro, inloggen en verbinden (adapterkeuze, kenteken, protocol, PIDs)
   in de look van Hyperlane: neon-tunnel in CSS achter glazen kaarten met
   een lopende neonrand, woordmerk in ijsblauw-violet, lichtbalk-knoppen.
 - Het golflint is verborgen. De tunnel valt na ruim een minuut stil en
   staat meteen stil bij minder beweging (test-hyperlanedeur.js).

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Laatste loodjes: vorm, lagen, geen dubbele meters
 ═══════════════════════════════════════════════════════════

 - De gekozen achtergrond blijft staan, ook in stilstand (geen Auto-tunnel).
 - Geen knop of lampje meer over iets anders: ⛶ rechtsboven, het palet weg,
   staand de statusbalk onder Slim en de ringen eronder, 🏁 naast de tank.
   Nieuwe proef bproef-lagen.js loopt alle weergaven af.
 - Temperatuur: geen 0167/0168 als reserve (hetzelfde koelwater en dezelfde
   inlaat nog een keer). Emissie krijgt ook een reserve, alleen op balken.
 - Telemetrie zegt waarom alles grijs staat (telefoon niet vast).

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Telemetrie: het G-vizier
 ═══════════════════════════════════════════════════════════

 - De G-cirkel is het hoofdinstrument: ringen per kwart g, een lichtspoor
   van 1,5 s (gSpoorBij), de totale G, en per richting de hoogste waarde
   van de rit (gMax; een kwartier zonder meting begint opnieuw).
 - Horizon en autootjes ernaast (liggend) of eronder (staand), in neon.
 - De basismeter krijgt nooit een thema (PLVisThema.pas); tot nu toe kon
   zet() hem er tot de volgende herbouw toch een geven — een race in CI.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Temperatuur: geen lege balken meer
 ═══════════════════════════════════════════════════════════

 - Een profiel kan een `reserve` hebben: ontbreekt een sensor, dan eerst een
   verwante temperatuur (0167, 0168, 0184, 0177, 0175, 013E, 0178, 0179), en
   dan de warmte (0104 belasting, 0110 luchtmassa), met eigen naam en schaal.
 - PLVisueel.reserveKetens() zet er één per lege plek aan; een gedeelde
   reserve achter elke keten zou er maar één aanzetten.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Levende statusbalk, schakellampjes als lichtstreep
 ═══════════════════════════════════════════════════════════

 - Motor- en acculampje in één glazen capsule: het icoon ademt in zijn
   toestandskleur, de meter is een gloeiende lijn, een nieuwe waarde geeft
   een korte puls en een andere toestand (ok → laag) een sterkere
   (PLVisueel.lampTik). Een te lage accu knippert zacht.
 - De tien schakelrondjes zijn één naadloze lichtstreep; uit een haarlijn.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Scorebord alleen na een mooie run, met trend en verloop
 ═══════════════════════════════════════════════════════════

 - Het scorebord kwam na 0,3 km bij elke stilstand, dus bij elk stoplicht.
   Nu vanzelf alleen na een run van ≥ 3 km én ≥ 3 min sinds de vorige
   stilstand, of met een gemeten 0–100. Een tik sluit het; 🏁 toont de rit.
 - Trend per tegel tegen het gemiddelde van de vorige runs (pl_hl_runs, 20
   stuks), en een grafiekje van het snelheidsverloop.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Hartslag als ECG, zonder stotteren
 ═══════════════════════════════════════════════════════════

 - De achtergrond Hartslag is een hartslaglijn: papier met vaste snelheid,
   slagen dichter op elkaar bij hogere toeren (62–138 per minuut, traag
   meelopend). Het stotteren kwam van fase = T·v met v uit het toerental:
   na een paar minuten sprong de lijn bij elke meting. De fase telt nu op.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Hyperlane-look voor Verbruik, Motor, Telemetrie en Basis
 ═══════════════════════════════════════════════════════════

 - Verbruik: het grote getal dun en gloeiend, segmenten in de kleur van het
   rijgedrag. Motor: ringen in die kleur, tegels van glas. Telemetrie: autootjes
   in neon, liggend in twee kolommen.
 - Basis: glazen plaat, gloeiende naald en bogen, de zones blijven oranje/rood.
 - Alle weergaven: dezelfde achtergronden met het knopje; het palet is weg.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Hyperlane-look voor Temperatuur en Emissie
 ═══════════════════════════════════════════════════════════

 - Temperatuur: vijf neonbuizen; Emissie: lambda gloeiend op een lichtende
   schaal met de trims als neonbalken (liggend in twee kolommen). Beide met de
   achtergronden en het knopje van Hyperlane en de kleur van het rijgedrag.
 - De lampjes MOTOR en ACCU zijn glazen chips; op volledig scherm bovenin.
 - Geen palet meer bij deze twee op volledig scherm. De oude kaarten zijn weg.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Hyperlane: het midden schakelbaar, slim getal of versnelling
 ═══════════════════════════════════════════════════════════

 - Knopje ⇄ linksboven of een tik op het grote getal: de versnelling groot in
   het midden, of het slimme getal. Onthouden per toestel. Te heet koelwater
   gaat altijd voor; een onbekende versnelling laat het slimme getal staan.

 ═══════════════════════════════════════════════════════════
 28-10-2026 — Hyperlane: geen schijnversnelling bij constante snelheid
 ═══════════════════════════════════════════════════════════

 - De versnelling komt uit 1,5 s aan snelheidsmetingen in plaats van twee:
   constant rijden gaf ACCELERATIE en REMMEN van 0,4 g en een rode onderkant.
 - Het hoofdgetal houdt ACCELERATIE vast tot onder 2,5 km/h/s.
 - Staand op volledig scherm delen de ringen de vrije ruimte: de snelheidsring
   liep op sommige telefoons onder de tanklichtbalk door en van het scherm af.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane: modustekst past naast het versnellingslabel
 ═══════════════════════════════════════════════════════════

 - "MOTOR KOUD" en "KOELWATER HEET" werden liggend afgekapt sinds het
   versnellingslabel ernaast staat; de maat volgt nu ook de breedte.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane: eigen sensor met eigen naam, rustige achtergronden
 ═══════════════════════════════════════════════════════════

 - Een zelfgekozen sensor (ook op een ring) toont zijn eigen naam, eenheid
   en schaal; voorheen bleef "GAS %" staan boven bijvoorbeeld de ontsteking.
   Die waarde telt niet meer mee als gas, koelwater of snelheid.
 - Knopje linksboven voor de achtergrond: Aurora, Hartslag, Pulsen, Sterren
   (in stilstand de tunnel, rijdend de rustige vorm), Stil, Tunnel.
 - Geen palet meer bij Hyperlane op volledig scherm.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane: hoofdgetal in plaats van de versnelling, staand onderin goed
 ═══════════════════════════════════════════════════════════

 - Het midden toont per scène wat er toe doet: verbruik nu, acceleratie of
   vertraging in g, de 0–100-timer, koelwater (koud of te heet) of de klok.
   De versnelling is een klein label naast de modus; het merk klein bovenin.
 - Staand op volledig scherm overlapte de tanklichtbalk de snelheidsring en
   de navigatiebalk: label in breedtematen, balk boven de veilige rand.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane: het scorebord verschijnt weer
 ═══════════════════════════════════════════════════════════

 - De rit telde geen kilometers: elke toerenmeting zette de rit-klok terug.
   Snelheid heeft nu haar eigen tijdstempel; het scorebord komt na 0,3 km.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane, vierde ronde: scorebord, tank, power-up, G-spoor, merk
 ═══════════════════════════════════════════════════════════

 - Scorebord bij stilstand (na 0,3 km): top, beste 0–100, max toeren,
   gemiddeld, verbruik, afstand en rijtijd, met tellende cijfers.
 - Tank als lichtbalk onderin die leegloopt, met bereik (CA09) en verbruik
   (CA03); amber onder 25%, rood en pulserend onder 10%.
 - Power-up bij het starten: rustspanning → dip → laden (0142), met een
   laadbalk en een lichtgolf. Niet bij openen met een draaiende motor.
 - G-spoor: de zij-G van de laatste 2,4 s als lichtspoor over de tunnelvloer.
 - Merkthema's: veertien merken met een eigen palet en het woordmerk in het
   midden als de versnelling onbekend is. Geen logo's.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane, tweede ronde: scènes en showreel
 ═══════════════════════════════════════════════════════════

 - Eén scène tegelijk, met een eigen beeld: alarm (koelwater te heet, alles
   pulseert rood), begrenzer, remmen (onderkant remlicht-rood), launch (warp,
   live 0–100-timer), koud (ijsblauw, rijp, randen vullen met de opwarming),
   stil (de tunnel ademt, klok in het midden), cruise · zen (koeler, rustiger).
 - Lichtgolf door de tunnel bij opschakelen; het verdwijnpunt leunt mee met
   de zij-G (TL04); rit-topsnelheid boven 100 als melding; 21–6 u gedimd.
 - 0–100 start voortaan vanaf het laatste moment van stilstand: met 10
   metingen per seconde viel er geen meting in "stil én vol gas", dus hij
   startte nooit. Meer dan 1 s van het gas breekt hem af.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Hyperlane: de blikvanger van Slim visueel
 ═══════════════════════════════════════════════════════════

 - Zevende profiel in Slim visueel (`pidlane-hyperlane.js`): een neon-tunnel
   in WebGL die meestroomt met de snelheid, toeren en snelheid als ringen in
   perspectief die meekantelen met de telefoon, de versnelling in het midden
   met schakellampjes en een flits op de begrenzer.
 - De kleur volgt het rijgedrag: ijsblauw → cyaan → violet → amber → rood,
   uit toerental (2/3) en gaspedaal (1/3). Modus ECO/CRUISE/SPORT/MAX.
 - Opstartzwaai bij openen; 0–100 vanuit stilstand meet hij vanzelf.
 - Op volledig scherm vult de tunnel het hele scherm, liggend en staand.
   Zonder WebGL een CSS-verloop. De lus stopt zodra het vak uit beeld is.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Instappen, starten, de rest gaat vanzelf
 ═══════════════════════════════════════════════════════════

 - Een automatische verbinding nadat de motor 15 min of langer uit stond
   is een opstart (`PLOpstart`): geen vragen, niet het vorige kenteken maar
   dat uit het profiel van deze VIN; een onbekende auto krijgt de
   kentekenvraag ná de check, in stilstand. Geen protocol: een minuut lang
   zelf opnieuw zoeken.
 - Check na verbinden: één keer per auto per dag in plaats van eenmalig;
   ook na snel verbinden met de knop. Standaard blijft hij uit.
 - Een opstart met een schone auto gaat ook in de garagemodus door naar Live.
 - 🚗 Open als de auto start (Mijn voorkeuren): native wekker via
   CompanionDeviceManager (Android 12+); koppel de handsfree van de auto
   of een BLE-adapter. Nieuwe permissie REQUEST_OBSERVE_COMPANION_DEVICE_PRESENCE.

 ═══════════════════════════════════════════════════════════
 27-10-2026 — Garagemodus bij bulk/waak, leeg meter-midden, startkop 10 s
 ═══════════════════════════════════════════════════════════

 - Bulk-recorder of waakronde aanzetten (chip, paneel of voorkeur bij
   verbinden) zet de garagemodus aan; uitzetten doet hem niet uit
   (`PLRun` → `garageNodig()`).
 - Slim visueel: zolang de versnelling onbekend is blijft het midden leeg;
   het embleem staat er alleen als de versnellingsindicator uit staat
   (`logoZien()`).
 - Startscherm: auto en "… herkend" bovenaan gaan na 10 s weg en komen terug
   bij de volgende herkenning of verbinding (`PLNav.kopToon()`).

 ═══════════════════════════════════════════════════════════
 26-10-2026 — Max haalbaar: de PID-keuze naar wat de adapter haalt
 ═══════════════════════════════════════════════════════════

 - Het doel 'Aanbevolen' heet nu 🚀 Max haalbaar en is geen vaste lijst
   meer: kern, eigen PIDs, de oude extra's, de andere focusblokken, dan de
   rest — zoveel als de adapter bijhoudt (groepsproef, snelheidstest of
   live responstijd; zonder meting ±15 PIDs/s). De kern blijft altijd.
 - De waarschuwing "veel sensoren" rekent met wat déze adapter haalt.
 - Tests: test-pidmax.js (nieuw), drie mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 26-10-2026 (later) — Accupagina: waarde valt niet weg, PDF-rapport, deur
 ═══════════════════════════════════════════════════════════

 - De accuspanning viel op Live elke halve minuut even weg: 0142 staat op
   30 s, de pagina noemde alles boven 15 s oud. Nu de gedeelde regel plOud()
   (zonder die: 3× pidPollInterval), en zolang de pagina open is vraagt
   pidPollInterval() 0142 en 010C elke seconde (PLAccu.tempo). Toch te oud:
   de laatste waarde grijs met zijn leeftijd, "wacht op meting".
 - Onderaan elke tab: Rapport genereren (PDF) — acht hoofdstukken via
   PLRapport.pdf (oordeel, laadsysteem nu, starten, trend, winter, bewijs,
   advies, methode), in Rapporten en te delen. PLRapport.pdf kent nu een
   eigen x-as en grenslabel; schoon() vervangt ≈ en −.
 - Kaart Accu en laadsysteem in de deur Voorbereiden (opent op Test).
 - Tests: test-accutest.js +20, bproef-accutest.js +6, zes mutaties; blok 5.

 ═══════════════════════════════════════════════════════════
 26-10-2026 — Accupagina: live laaddata, slimme PIDs, trend en winter
 ═══════════════════════════════════════════════════════════

 - Het paneel is een volle pagina (laag 9990) met vijf tabs: Live, Test,
   Trend, Winter, Methode. Hij lag eerst achter de kop van de app en de
   onderkant viel weg; bproef-accutest.js meet beide.
 - Het accu-lampje in Slim visueel opent de pagina.
 - Live: 0142 met de gevraagde laadspanning in één grafiek, regelafwijking,
   tegels voor gevraagde spanning, SOC, accustroom, accutemperatuur en
   leeftijd (met de Mazda-code als hij ontbreekt), stroom-/SOC-grafiek.
 - Test: startcurve live met plateau en BCI-grens; de belastingproef leest
   de pollus mee en oordeelt ook op accustroom en gevraagde spanning.
 - Trend: plateau per start tegen de BCI-grens, dip @20 °C tegen de eigen
   basis, rustspanningen, laatste startcurve, tabel. Winter: curve per °C.
 - De pagina zet zelf aan wat hij nodig heeft (toestemming 26-10): 0142,
   010C, 0146, en per ontbrekende laadrol de beste kandidaat uit de
   PID-bibliotheek, na één geldige testlezing. Tijdelijk: bij sluiten terug.
 - Tests: test-accutest.js +26, bproef-accutest.js (nieuw), acht mutaties;
   blok 5; handleiding.

 ═══════════════════════════════════════════════════════════
 25-10-2026 — Accu- en dynamotest, en geen valse laadmelding meer
 ═══════════════════════════════════════════════════════════

 - Nieuw: PLAccu (pidlane-accutest.js). Begeleide test via 🔋 Accutest in
   Mijn voertuigen: rustspanning (na ≥ 2 uur stil), startdip via snelle ATRV
   (plateau tegen de BCI-grens per temperatuur), belastingproef 60 s.
 - Stil bij elke start: startdip uit 0142, trend naar 20 °C tegen de eigen
   eerste starts, en een wintervoorspelling uit de weersverwachting.
 - De poort: een accu- of dynamobevinding wordt pas een melding bij twee
   soorten bewijs, of dezelfde soort op twee dagen (30 dagen venster).
 - LAADSPANNING: de motor moet het hele venster van 30 s draaien (een i-stop
   gaf "de dynamo laadt niet"). Bovengrens 15,2 V schuift mee bij kou
   (PLKenmerk.laadHoog, tot +0,6 V).
 - Tests: test-accutest.js (57), acht mutaties; blok 5; handleiding.

 ═══════════════════════════════════════════════════════════
 25-10-2026 — Meetcoach: voortgang, stappen en keuze
 ═══════════════════════════════════════════════════════════

 - De balk toont bovenaan "✓ x van y klaar" en de ritklok ("12 van 30 min"),
   elk met een voortgangsbalk; wat vanzelf meet staat eronder met "nog m:ss".
 - "Stap x van y" met Volgende ›, ☰ Kies uit lijst en ✕ Niet deze rit (was
   Kan nu niet). De lijst noemt welke proeven niet bij deze rit passen, zet
   weggezette stappen terug en heeft ✎ Rit aanpassen; de klok loopt door.
 - Knoppen dragen de soort in data-soort (geëscaped) in plaats van in de
   onclick-tekst: een aanhalingsteken in een opdracht brak de knop.
 - Tests: test-meetcoach.js +14, bproef-meetcoach.js +2, vijf mutaties; blok 5.

 ═══════════════════════════════════════════════════════════
 25-10-2026 — Storingsbestendig: protocol, survey en modeljaar
 ═══════════════════════════════════════════════════════════

 - #614: protocoldetectie herhaalt 0100 tot drie keer bij een verstoord
   antwoord, in plaats van meteen naar de handmatige lijst (CAN 11-bit).
 - #615: de uitgebreide test stopt en bewaart niets als de verbinding
   wegvalt; een leeg antwoord telt als transportfout, niet als "PID
   ontbreekt". Geen cijfer meer en geen "geen foutcodes" na een dode adapter.
 - #617: modeljaar uit een Europese VIN zonder de Noord-Amerikaanse
   positie-7-regel (Clio 2020 was 1990). Blok 5-proef erbij.
 - bproef-storing.js: scenario's bitmap en dtc erbij, BEKEND is leeg.

 ═══════════════════════════════════════════════════════════
 25-10-2026 — Storingsproef: de klantroute tegen een storende adapter
 ═══════════════════════════════════════════════════════════

 - Nieuw: public/bproef-storing.js. Ruis, rommel, uitval en één NO DATA
   op de eerste 0100 om PLNepAuto heen; toetst vastlopen, spookdata,
   waarden en de pollus (hapering, stille adapter). Standaard Fiat 500 en
   Mercedes C 2000, --alle neemt CX-5 en Golf erbij.
 - Gevonden en als issue vastgelegd: #614, #615, #616, #617 (zie archief).
 - plmutate.sh: tegenproef op de dode-socketdrempel in trackBtQuality.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Meetcoach: meetproeven zonder meetkamer
 ═══════════════════════════════════════════════════════════

 - Nieuw: pidlane-meetcoach.js (PLMeetcoach), alleen admin/ontwikkelaar.
   Bij verbinden alle opdrachten laden en hun sensoren erbij (≤ 12); een
   vraag bovenaan Live (hoe lang, welke situaties); daarna één actie
   tegelijk, afgeleid uit wat de open opdrachten nog missen; "Kan nu niet"
   schuift door. Verzenden vanzelf: bij verbreken, na een minuut contact
   uit, en elke tien minuten.
 - Stilstaan: de balk vraagt of hij de bus mag (meeluisteren, mode 06);
   alleen na Ja, elke proef één keer per sessie.
 - De keuring telt automatisch: PLOpdracht.opstelling() geeft `auto` voor
   ongekeurd; alleen rood is een proefopstelling.
 - Tests: test-meetcoach.js (28), bproef-meetcoach.js, test-opdrachtkeuring
   +4, test-verzendoordeel herzien; negen mutaties; blok 5.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Wielslip: de assen op hetzelfde moment vergelijken (#560)
 ═══════════════════════════════════════════════════════════

 - De rit met opdracht 44 telde 15× slip bij één keer echte wielspin. De
   wielen komen per paar binnen (achter, ±1,5 s later voor); bij optrekken
   is de later gelezen as dan al sneller. Nu rekent wielTik() de snelste as
   terug naar het moment van de oudste (rechte lijn tussen zijn twee laatste
   metingen), en vraagt hij minstens 3 km/h verschil (hele km/h).
 - test-winterrit.js +3 (de rit nagebouwd, echte spin tijdens optrekken,
   afronding bij 10 km/h); twee mutaties, één anker bijgewerkt.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Meetopdracht voor de wielsnelheden (#560)
 ═══════════════════════════════════════════════════════════

 - App-maten wiel-rijden-s, wiel-vers-s, wiel-vers-pct, wiel-slip-n en
   wiel-afwijking-pct (PLGarage.maat, uit de lopende rit). De afwijking legt
   het gemiddelde van de vier wielen naast 010D: zo blijkt of de schaal klopt.
 - meetproeven/560-wielen.json/.sql: ≥ 80 % van de rit vergelijkbaar,
   ≤ 5 % afwijking, hoogstens twee keer slip op een gewone rit.
 - Tests: test-winterrit.js +2, test-opdrachtappmaat.js kent PLGarage; drie mutaties.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Wielslip gemeten aan de vier wielen (#560, methode 1)
 ═══════════════════════════════════════════════════════════

 - PLEigen.wielRol()/wielCodes(): een eigen sensor met "wheel speed" of
   "wielsnelheid" en een plek in de naam is een wiel (OBDb: Mazda 760
   22 2B06–2B09). Met alle vier geeft de ritmeting ze door (m.wielen).
 - PLConditie: wielTik() telt een slipmoment als de snelste as bij gas ≥ 10 %
   sneller draait dan de langzaamste; vier verse waarden binnen 2,5 s.
   Per rit cd.ts, naast de afgeleide cd.tc.
 - Wintercheck: een gemeten rit telt zijn ts, niet tc; het advies zegt dan
   "wielslip" (zonder "mogelijk") en noemt de vier wielen als bron.
 - Tests: test-winterrit.js +9, test-mode21.js +5; vijf mutaties; blok 5.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Conditiescore: dode zones uit 23 echte ritten (#475, #452)
 ═══════════════════════════════════════════════════════════

 - Laadspanning zonder vaste vloer (slim laden of onbekend): dode zone
   1,2 V in plaats van 0,2 V. Met de vloer van 13,2 V blijft 0,2 V.
 - Raildruk bij belasting: 20 % in plaats van 5 %; onrust stationair 40 %
   in plaats van 30 %. Trim en vervroeging bleven binnen hun zone.
 - Ook het verschil na een beurt gebruikt de ruimere zone.
 - test-conditie.js +3, twee mutaties, blok 5-proef #475.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — ATST na de achtergrond; meetopdrachten in D1 (#509, #537, #599)
 ═══════════════════════════════════════════════════════════

 - Missers tot 15 s na terugkomst uit de achtergrond tellen niet voor de
   ATST-regelaar (plStNaAchtergrond, #509). Een bijsturing gaat voortaan
   naar D1 (type verbind), met hoe lang de app daarvoor weg was.
 - meetproeven/537-onderzoek.json en .sql: de opdracht van #537/#538, nu als
   rij 43 in D1. 599-bovengrens.sql is toegepast op rij 41.
 - Blok 5-proef #509; drie mutaties.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Meeluisteren op CAN: ligt de bus open? (#560, methode 2)
 ═══════════════════════════════════════════════════════════

 - Admin → 📻 Meeluisteren op CAN: 2 s ATMA met de headers aan, zenders
   tellen zonder het tester-verkeer. Open (≥ 3 zenders) wordt bij deze auto
   vastgelegd als waarneming canopen; stil niet — dat kan ook een gateway
   of contact uit zijn.
 - De adapter gaat terug met ATI, ATI en ATH0, en het herstel wordt bewezen.
 - Nieuw: pidlane-meeluister.js, test-meeluister.js; blok 5-proef #560; zes
   mutaties.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Meekijkscherm voor de klant
 ═══════════════════════════════════════════════════════════

 · Kijkt er een expert mee, dan opent bij de klant een scherm met: levert de
   telefoon live data (of niet, en waarom), welke waarden de expert ziet, en
   wat de expert opvraagt — een AI-analyse met de melding dat die het tegoed
   van de klant gebruikt. Verbergen kan; de 📡-pill brengt het terug.
 · Ging de app op de achtergrond, dan meldt het scherm daarna hoe lang de
   expert geen live data kreeg.
 · test-klantscherm.js + drie mutaties; schermranden-proef dekt het vel.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Remote-restpunten (#602)
 ═══════════════════════════════════════════════════════════

 · Expert-pollwens vervangt de vorige i.p.v. op te stapelen; vertrekt de
   laatste expert of stopt het delen, dan gaan zijn sensoren eruit.
 · Expert-verzoek op een bezette bus (5 s) faalt i.p.v. tóch te lezen.
 · Lokaal: geen antwoord op mode 03 → "Niet gelezen", niet "Geen
   foutcodes". NO DATA blijft "geen codes".
 · Opname op afstand ook met CA.., TL.. en mode-21-sleutels (Worker mee).
 · test-remote-restpunten.js + vier mutaties; test-dtcvlag volgt het nieuwe
   contract (scanDTC vangt de fout zelf).

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Remote-lus: de expert ziet wat de telefoon níét levert
 ═══════════════════════════════════════════════════════════

 · Foutcodes: niet verbonden, mislukte uitlezing of 15 s time-out gaven []
   → "Geen foutcodes". Nu een melding "Niet gelezen" met de reden.
 · Versheid: 6 s zonder live frame → pill en status "geen live data",
   en weer "live" zodra het loopt.
 · test-remote-lus.js + drie mutaties.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — Remote: expert zag andere waarden dan de bron
 ═══════════════════════════════════════════════════════════

 · feed() stuurde alleen het PID-achtervoegsel, driveFeed() plakte er
   altijd '01' voor → Mazda mode-21 210C/210D overschreven toerental en
   snelheid bij de expert. Nu de volle sleutel; kale 2-hex blijft mode 01.
 · test-remote-sleutel.js + twee mutaties.

 ═══════════════════════════════════════════════════════════
 24-10-2026 — bovengrens en second opinion voor meetuitkomsten (#599)
 ═══════════════════════════════════════════════════════════

 - Voorwaarde {toestand, minS, maxS}: één periode aan één stuk, sinds de
   opdracht gekozen is. Langer dan maxS = BUITEN DE OPSTELLING, oordeel
   "nog niet" in plaats van een bevinding. Kies de opdracht opnieuw voor een
   nieuwe poging. De contactproef staat op 20 s tot 1,5 min
   (meetproeven/599-bovengrens.sql — plakken in D1, daarna opnieuw keuren).
 - Elke verzonden uitkomst gaat met zijn bewijs (voorwaarden, uitslagen,
   perioden en gebeurtenissen van de toeschouwer) als voorlopig naar D1
   (opdracht_uitkomsten, POST /airtable/opdracht/uitkomst).
 - beheer.html → Meetopdrachten → Second opinion: bevestigen, ongeldig
   (bediening/opstelling, met reden), terug naar voorlopig, en een
   AI-voorstel (Haiku) dat alleen komt als er genoeg data is.
 - Nieuw: test-secondopinion.js; test-toeschouwer.js §7–8; elf mutaties.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — het verslag toont de meetopdrachten (#599)
 ═══════════════════════════════════════════════════════════

 - Nieuw blok MEETOPDRACHTEN in het verslag: per opdracht het oordeel, de
   ritduur, de opstelling en of het verzonden is ("AFGEROND, NIET
   VERZONDEN" valt op). Daaronder VERZONDEN DEZE SESSIE, met tijd.
 - Elke verzending krijgt een regel in het app-log ("↑ Verzonden: …").
 - Blok 5: proef #599. Nieuw: test-opdrachtverslag.js; drie mutaties.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — plbrowser vindt Chromium op elk Playwright-versiepad
 ═══════════════════════════════════════════════════════════

 - vindChromium() zocht vast in chromium-1194; het image heeft nu 1243
   (chrome-linux64). Zoekt nu in PLAYWRIGHT_BROWSERS_PATH (standaard
   /opt/pw-browsers): eerst de symlink chromium, dan elke chromium-NNNN,
   nieuwste eerst, chrome-linux64 en chrome-linux. PL_CHROME wint nog steeds.
 - Nieuw: test-plbrowser.js; twee mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — Sensoren: banden in één blok, niets uit het venster; Home en AI-uitleg
 ═══════════════════════════════════════════════════════════

 - Garage → Sensoren: de groepen heetten gr-groep, dezelfde class als de
   groepsknoppen van de grafiek (white-space:nowrap, pilvorm). Nu gr-sgroep;
   lange namen en formules breken af en lopen niet meer uit het venster.
 - Banden: spanning en temperatuur per wiel in één blok 🛞 Banden (tabel per
   wiel, één vinkje, ▶ Test alle banden, Banden weghalen). Twee codes op
   dezelfde plek worden gemeld. Ook in bibliotheek en Alle sensoren zoeken
   een eigen groep, zodat de ATF er niet meer tussen staat.
 - Home: Expert op afstand rustiger — donkere kaart met groenblauwe streep,
   geen gloed, één regel uitleg, knoppen ook op 360 px naast elkaar.
 - Statusmenu → AI-uitleg opent een venster: wat de AI doet, tokens beperkt,
   aanvragen (⚡ Tokens aanvragen), niet verspillen bij onvolledige data,
   disclaimer. Handleiding bijgewerkt.
 - Proeven: test-garage.js (bandengroep), bproef-garage.js 4o, bproef-
   navigatie.js 4b/4c; vijf mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — Meetproeven: opstelling keuren, toeschouwer (#594)
 ═══════════════════════════════════════════════════════════

 - Nieuw: pidlane-toeschouwer.js (PLToeschouwer). Ziet stilstand, rijden,
   contact uit/aan en helling, markeert elke overgang voor de beheerder en
   telt de duur. Voorwaarde {wat, toestand, minS} en app-maten toestand-*.
 - Keuring van de opstelling: meetkamer → ✓ Opstelling OK / ✗ fout. Route
   POST /airtable/opdracht/keur (admin) en opdracht-keur in /admin/d1;
   kolommen Keuring/KeurHash/… zet de worker zelf bij. Een veranderde
   opdracht is weer ongekeurd. Zonder groen: Outcome 'proefopstelling'.
 - plopdracht.js keurt een proef af die al waar is als zijn voorwaarde
   vervuld is. Drie nieuwe meetproeven in meetproeven/; helling en contact
   uit uit CAMPAGNE gehaald.
 - Nieuw: test-toeschouwer.js, test-opdrachtkeuring.js, test-meetproeven.js;
   blok 5-proef #594.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — Beschikbaarheid van data bij de eerste verbinding
 ═══════════════════════════════════════════════════════════

 - Steunbitmaps: tot drie pogingen met oplopende time-out; NO DATA alleen
   geloofd als geen vorige bitmap het blok aankondigt. Blijft een verwacht
   blok onleesbaar, dan worden zijn 31 PIDs via het scanslot nagemeten.
   01C0 erbij; _steunbits wordt per discovery gewist.
 - Profiel tegen de steunbits: vult nu ook aan wat de auto meldt en het
   profiel mist (kon alleen verwijderen).
 - Gezondheidscheck: wat leeg, NO DATA of onleesbaar was krijgt één
   herkansing (volledig commando, 3000 ms). Bij een profiel-start met
   overgeslagen scan alleen voor de afgekeurde PIDs; daarna opslaan.
 - Uitgebreide probe (mode 21/22) die de bus bezet treft: tot 12 keer
   opnieuw, elke 10 s, in plaats van de hele sessie niet.
 - Nieuw: test-beschikbaarheid.js; blok 5-proef 'beschikbaarheid'.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — CBS-pompprijs en APK-ritme
 ═══════════════════════════════════════════════════════════

 - De standaardprijs per liter komt bij het opstarten van het CBS
   (pidlane-pompprijs.js, tabel 80416ned via de Worker-proxy); de getallen
   in de code blijven de terugval. Een eigen prijs in het profiel wint.
 - APK-geschiedenis meldt een keuring ná de vervaldatum; boven 30 dagen
   als let op (geen geldige APK, of geschorst/buitenland).
 - Nieuw: test-pompprijs.js.

 ═══════════════════════════════════════════════════════════
 23-10-2026 — RDW per kenteken: APK, terugroepherstel, EV-accu; foutcodes
 ═══════════════════════════════════════════════════════════

 - APK-geschiedenis per kenteken (pidlane-apk.js): gebreken en adviespunten
   per keuring, en wat bij meerdere keuringen terugkomt; ook in de koopcheck.
 - Terugroepacties tonen het gevolg en wat de dealer herstelt.
 - EV: accu, verbruik, laadvermogen en bereik uit open-ev-data
   (pidlane-evdata.js, MIT), de uitvoering gekozen op de RDW-actieradius.
 - Foutcodes: 212 algemene P0/P2-codes met Nederlandse omschrijving;
   B2/C2/U2 zijn fabrikantcodes en lenen geen tekst meer.
 - Nieuw: test-apk.js, test-evdata.js, test-dtcsae.js.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Dekking van het NL-wagenpark (RDW × OBDb)
 ═══════════════════════════════════════════════════════════

 - OBDb-model gevonden voor 82% van de NL-auto's sinds 2001 (was 51%):
   merk uit de RDW-naam, Opel = VauxhallOpel, zustermodellen, EV-voorkeur.
 - Eigen codes met een ander antwoordadres (70E>778, 6A2>682) en bytes
   voorbij H ([n]): VAG, PSA, Opel, Honda, Kia/Hyundai krijgen codes.
 - Per OBDb-commando de waardevolste waarde; de HV-accu van een EV vooraan.
 - Uitgebreide test: EV niet meer begrensd op "geen toerental".
 - Koopcheck: Peugeot 208, UP!, KA+, MG ZS zijn geldige modelnamen.
 - Foutcodes: fabrikantcodes lenen geen tekst van een ander merk.
 - VIN: MG, BYD, Polestar, Volvo uit China.
 - Nieuw: bproef-adres.js, test-obdbkoppel.js, test-rdwnaam.js; vijf EV's in
   nepauto-profielen.js.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Zes fouten uit de nagebouwde merken gerepareerd (#584–#589)
 ═══════════════════════════════════════════════════════════

 - Foutcodes op K-lijn: geen spookcode meer bij automatisch protocol (#584).
 - EGR en spoelklep op 0 % stationair blijven staan (#585).
 - Discovery leest de bitmaps van alle ECU's: 015B bij Toyota-hybrides (#586).
 - IUPR (0908) klopt met ISO-TP-opvulling (#587).
 - Merk uit de VIN voor Europese fabrieken: Toyota, Kia, Hyundai, Dacia… (#588).
 - Hybride is alleen e-CVT bij Toyota/Lexus/Ford/Suzuki (#589).
 - Nieuwe tests: test-dtcprotocol.js, test-steunbits.js, test-vinmerk.js.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — #541 zonder rit: de uitgebreide test op zestien auto's
 ═══════════════════════════════════════════════════════════

 - public/nepauto.js: virtuele ELM327 met een auto erachter (PLNepAuto).
 - public/nepauto-profielen.js: zestien auto's uit OBDb plus de opname van
   een Toyota Auris hybride; bron per auto, aannames in de kop.
 - public/test-nepauto.js: de nepauto tegen de datasheet en de opname.
 - public/bproef-merken.js: de echte app verbindt, ontdekt en draait de
   survey; bekende bevindingen (#584–#589) zijn LET OP, de rest FOUT.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — README vernieuwd en video "nieuw in PidLane"
 ═══════════════════════════════════════════════════════════

 - README.md: "Nieuw in 3.4" uit de release notes (PLAY-INZENDING.md §14),
   functies, hardware, architectuur, ontwikkelen en privacy opnieuw ingedeeld.
 - marketing/nieuw.html → pidlane-nieuw.mp4 (1080x1920, 16 s) voor TikTok,
   Reels en Facebook; zonder versienummer in beeld. Opzet als tiktok.html.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Handleiding: beeld in plaats van tekst
 ═══════════════════════════════════════════════════════════

 - Inhoud als tegels met icoon en één zin per onderwerp; elk onderwerp opent
   met icoon, korte zin, genummerde stappenkaarten, een schema (stroom,
   tegels, onderbalk met de echte iconen, stoplichtlegenda) en Tip/Let op-
   kaders. De lange tekst staat onder "Meer uitleg" en blijft doorzoekbaar.
 - Opzet volgens gangbare handleidingpraktijk: progressive disclosure,
   genummerde callouts links→rechts, bekende iconen, kaders voor waarschuwingen.
 - test-help.js deel 9 rendert de echte weergave; drie mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Intro: drie stukjes app komen over de rijbaan op je af
 ═══════════════════════════════════════════════════════════

 - Na het logo komen drie kaarten over de neonbaan: Live meten (naald slaat
   uit), Check mijn auto (stoplicht springt op groen), Ritanalyse (lijn
   tekent zich). "tik om over te slaan" onderaan. DUUR_MS 2900 → 4900;
   eindregel 4,85 s; bproef-intro.js kijkt op 2,9 s of er een kaart staat.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Full survey V2 (schema 3) voor de rittencampagne #541
 ═══════════════════════════════════════════════════════════

 - pidlane-survey2.js (PLSurvey2) nieuw: mode 09 (ECU-namen, IUPR),
   OBDonUDS/J1979-2 (22F400), plaatshouders, mode 06, UDS alle
   stuurapparaten, derde poort, eigen sensoren; de acht stappen van #541
   als ✓/~/✗ plus een tabelregel om te plakken. Bitmaps 01A0/01C0 erbij.
 - PLPidZoek.laatste() voor stap 7. test-survey2.js, drie mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Alle sensoren zoeken, met keuring op een plausibele waarde
 ═══════════════════════════════════════════════════════════

 - pidlane-pidzoek.js (PLPidZoek) nieuw; blok 🚀 in Mijn voertuigen →
   Sensoren: test elke bibliotheek/OBDb-code één keer, stelt alleen een
   plausibele waarde voor, in de groepen van de eigen sensoren, met vinkjes.
 - test-pidzoek.js, drie mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Slim visueel: vegen staat stil zolang de themakeuze open is
 ═══════════════════════════════════════════════════════════

 - `veegMag()` in pidlane-visueel.js: met de 🎨-strook open (of een veeg die
   op de knoppen begint) wisselt vegen geen weergave. Test in
   test-visueel.js, mutatie in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Kasboek: vervolgdelen bij max_tokens te tellen (#526, punt 4)
 ═══════════════════════════════════════════════════════════

 - apiFetch stuurt bij deel 2 en 3 `pl_deel` mee; de Worker haalt het eraf
   vóór Anthropic en zet "vervolgdeel N" achter Details (afboeking én
   ai-verbruik). Zo is te meten hoe vaak de volle invoer opnieuw betaald wordt.
 - apiFetch vraagt 2× het plafond van de aanroeper (max 8192). In D1 stopten
   alle 6 vervolgdelen sinds 10-09 op een te krap plafond; nu één call.
 - test-kasboek.js deel 14b, test-vervolgdeel.js (draait de echte apiFetch);
   drie mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 22-10-2026 — Versie 3.4.0 voor de release
 ═══════════════════════════════════════════════════════════

 - APP_VERSION en package.json naar 3.4.0; mutatie in plmutate.sh mee.
 - PLAY-INZENDING.md: aankooprapport en wintercheck in §3 (ingekort tot
   onder 4000 tekens), release notes 3.4 in §14, drie toestelregels en
   "Let op bij 3.4.0" in §16b.
 - Handleiding gecontroleerd tegen 3.4.0.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Tegoed: de laatste stukken van #524
 ═══════════════════════════════════════════════════════════

 - Laadregel: "saldo N tokens (laatst bekend op dit toestel, nog niet bij
   de server nagevraagd)" — het getal kwam uit de opslag, niet van de server.
 - Help (Wat zijn tokens?): vooraf een schatting, afgerekend wat het echt
   kostte; kost het meer dan je had, dan gaat het saldo naar 0, niet eronder.
 - test-saldokop.js: het geval van 15-10 nagebouwd (lokaal 80, server 15,
   kosten 85): één regel met saldo 15 en de analyse erbij. 2 mutaties.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Kosten per maand: wettabel MRB en pompprijs van nu (#505)
 ═══════════════════════════════════════════════════════════

 - Wegenbelasting uit art. 23 Wet MRB 1994 (versie 01-07-2026): rijksdeel
   per klasse en per begonnen 100 kg, dieseltoeslag € 153 + € 16,57 per
   100 kg (was een lijn met € 12,50 per 100 kg). Opcenten via het anker
   van de Belastingdienst (1.100 kg benzine = € 126). Zonder fijnstoftoeslag.
 - Pompprijzen naar de adviesprijs van 20-10-2026: Euro95 2,64, diesel
   2,69, LPG 1,29 (was CBS juli: 2,30 / 2,15 / 0,95).
 - PLBerekend.PRIJS_STANDAARD (ritkosten) stond nog op 1,95 / 1,70 / 0,85;
   nu gelijk aan de wijzer, en test-wijzer.js houdt ze gelijk.
 - test-wijzer.js +6, 3 mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Wintercheck: één thermostaatoordeel (#558)
 ═══════════════════════════════════════════════════════════

 - De wintercheck (pidlane-koopcheck.js) oordeelt via
   PLWinterRit.opwarming(), met de grenzen uit PLWinterRit.CFG
   (85/88 °C, 420 s, terugzakken onder 75 °C).
 - Nieuw: koelwater dat na het opwarmen terugzakt is rood ("thermostaat
   blijft mogelijk open hangen"). Geen koelwater gemeten is nu onbekend,
   niet meer "open vast".
 - test-winterrit.js (+10, met de echte winterLocalVerdict), 2 mutaties,
   blok 5.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Beeld-in-beeld wordt een klokje met naald
 ═══════════════════════════════════════════════════════════

 - Het PiP-venster is vierkant (was 16:9) en toont een toerenteller met
   naald, de snelheid in het midden en het koelwater eronder. De
   knipperende stip is weg: het venster blijft rustig.
 - Kleur alleen bij een afwijking: oranje vanaf wH, rood vanaf dH van
   0105 in PIDS (nu 105 en 112 °C).
 - Stopknop in de knoppenlaag van Android (PLPip.java, RemoteAction):
   verbreekt via handleConnect() en sluit daarna het venster (sluit()).
 - test-pip.js blok 9, test-nativeschil.js pipStop, 4 mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Aankooprapport voor occasionkopers (PLAankoop)
 ═══════════════════════════════════════════════════════════

 - Nieuw: pidlane-aankooprapport.js. Knop "📄 Aankooprapport maken" in de
   koopcheck: foutcodes (actief/wachtend/permanent), zelftests, mode 06,
   CALID/CVN, km en warm-ups sinds wissen, km met lampje aan, km-check
   (PLKm), RDW en terugroepacties in één PDF met datum, tijd en een zelf
   getypte plaats van bezichtiging. Geen GPS: de app blijft locatievrij
   (test-geen-gps.js, Data safety).
 - Oordeel uit regels, niet uit de AI: vers gewist (< 100 km of < 10
   warm-ups) is rood, permanente code na wissen ook. Rood wint altijd;
   groen/oranje alleen op een complete meting, anders grijs.
 - Invoercheck per onderdeel (compleet/deels/ontbreekt + gevolg), vragen
   voor de verkoper, B1-disclaimer. AI schrijft alleen de samenvatting.
 - Het VIN staat niet in het rapport. PLRapport.pdf() kreeg opts.label.
 - test-aankooprapport.js (82 toetsen), 6 mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Oordeel van de app houdt rekening met de toestand
 ═══════════════════════════════════════════════════════════

 - Eén meting over de alarmgrens is "let op" (uitschieter), niet meer
   "afwijkend"; twee of meer blijven rood. Ook de PID_LET_OP-grens vraagt
   nu twee monsters.
 - PID_TOESTAND (pidlane-data.js): de startdip van de accu telt pas onder
   9,6 V, motorbelasting rijdend geen vlag (vol gas = 100 %), inlaatlucht
   stilstaand geen vlag (heat soak), kortetermijntrim pas als hij 25 % van
   de tijd buiten ±10 % ligt. Toestand uit toerental en snelheid
   (PLVerzamel.toestandUit); onbekend = de vaste grens.

 ═══════════════════════════════════════════════════════════
 21-10-2026 — Minder AI-tokens per analyse
 ═══════════════════════════════════════════════════════════

 - Eerdere rapporten (sessie en voertuig) gaan als conclusie en advies mee,
   hoogstens 600 tekens (plRapportKern), in plaats van hun begin.
 - Korte vragen zonder meetdata naar Haiku (AI_LICHT): adapteradvies,
   koopcheck-prijs/onderhoudsvragen, onderhoudsschema, lampjesfoto,
   "Meer over dit model". Het tarief per credit is gelijk gebleven.

 ═══════════════════════════════════════════════════════════
 20-10-2026 — Ruw stationair: wegzakken na een stop telt niet (#567)
 ═══════════════════════════════════════════════════════════

 - De rit-monitor meet de schommeling van het stationair toerental rond
   zijn verloop. Een toerental dat na een stop wegzakt, met ruis erop, gaf
   "ruw stationair" (rit 20-10, 238 rpm); echte ruwloop en de airco blijven
   een melding.

 ═══════════════════════════════════════════════════════════
 20-10-2026 — Eén aanlevering voor alle analyses
 ═══════════════════════════════════════════════════════════

 - De AI krijgt het datakwaliteitsblok en de correlatiebevindingen één
   keer; acht analyses stuurden ze dubbel (en betaalden dubbel).
 - Het profiel van de aanlevering komt uit de meting (PLVerzamel.aanlevering);
   de oorzaakanalyse beloofde een emissiedekking, de totaalcheck-verdieping
   een dekking over het hele totaalprofiel.
 - Diepe storingscheck, klimaatcheck en opname geven hun vraag mee;
   prijs, lease, inkoop en "rapport herzien" sturen geen meetblok meer.
 - Eén kwaliteitsoordeel per sensor: wat de samenvatting toont is over het
   venster beoordeeld, de aanlevering oordeelt alleen over de rest (#565).
 - AI-Automonteur en opname krijgen dezelfde samenvatting (min–max en
   oordeel) in plaats van losse waarden; onderhoud, EV en lange rit zetten
   na het meten geen profiel meer aan.

 ═══════════════════════════════════════════════════════════
 20-10-2026 — Er is iets mis, opnieuw; tractie-ingrijpen (#560)
 ═══════════════════════════════════════════════════════════

 - "Wat merk je?": tegels (meer mag), zelf beschrijven met live
   herkenning, een foutcode invoeren, en "Ik merk niets bijzonders" als
   algemene check. Daarna "Wanneer?" met meerkeuze; daaruit volgt de
   meting. Het plan toont wat je merkt en wat de code betekent.
 - Het onderzoek neemt tegels, moment en opgegeven codes over; een
   opgegeven code telt als voorkennis, nooit als bevestiging. Klacht
   "Vreemd geluid of trilling" erbij.
 - De laatste keuze valt niet meer achter de Android-knoppen.
 - Per rit "mogelijk wielslip" (cd.tc) uit gaspedaal, gasklep, toeren en
   snelheid; advies in Mijn voertuigen bij kou, met de banden erbij.
 - Kosten per maand: pompprijzen naar CBS juli 2026 (#505).

 ═══════════════════════════════════════════════════════════
 20-10-2026 — Verversen, Handmatig, thema's in Visueel
 ═══════════════════════════════════════════════════════════

 - Winterkaart: "Bijgewerkt om …" en ↻ Verversen (haalt meteen opnieuw,
   ook binnen het uur).
 - Adapterpaneel onder ✋ Handmatig: het knoppenvak plakt niet meer over
   de getallen, en bovenaan staat wat je laatste wijziging doet — nu naast
   vóór, met beter/slechter na het venster van 10 s.
 - Slim visueel: thema's ook in de gewone weergave, 🎨 staat er altijd.

 ═══════════════════════════════════════════════════════════
 20-10-2026 — De totaalcheck op de schop: stilstand en rijden
 ═══════════════════════════════════════════════════════════

 - Weg: de vragenlijst (koude start, olie, geluiden: ja/soms/nee) en de
   rijtest met vijf fases van twee minuten vanuit de totaalcheck.
 - Twee stappen: 🅿️ Stilstand (verzamelscherm, daarna foutcodes 03/07/0A
   en zelftests) en 🚗 Rijden (gewoon wegrijden, het scherm stopt vanzelf
   na ± 90 s rijtijd). Elk deel wordt beoordeeld op alleen zijn eigen
   monsters, gesplitst op de snelheid van dat moment.
 - Uitslag per categorie: wat klopt blijft dicht; een categorie met een
   afwijking gaat open met een focusmeting (alleen die sensoren, in de
   toestand waarin de afwijking zat) en een AI-vraag over alleen dat
   systeem. Het AI-rapport kan pas na een meting en noemt een niet
   gemeten deel als niet gemeten.
 - PLVerzamel.meet(): opts.rijtest:false en opts.maxMs.
 - Nieuw: test-totaalcheck.js, acht mutaties, blok 5-proef.
 - Na de eerste rit: de rijmeting telt zijn eigen rijtijd (pidHist hield
   maar 20 s snelheid vast); gasklep bij stationair, langetermijntrim en
   bitmaps heten niet meer "vast"; één trimpiek is geen "let op"; traag
   koelwater maakt een warme motor niet koud; het rapport noemt alleen
   uitgevoerde proeven en gaat over beide delen.

 ═══════════════════════════════════════════════════════════
 20-10-2026 — De winter (#555–#559)
 ═══════════════════════════════════════════════════════════

 - Winterkaart boven het startscherm, oktober–maart: één keer per
   seizoen "Het wordt kouder — pas je profiel aan voor de winterperiode",
   daarna drie dagen weer en hoogstens één advies (weg te tikken).
 - Winterprofiel: plaats uit een lijst (geen locatie), banden met symbool,
   DOT en profiel, ruitensproeiervloeistof met grens en datum. Bij een
   klant in kp_voertuig, anders op het toestel. Bandentabel: elk soort
   band van −10 tot 25 °C, jouw band en de komende dagen erop (een model).
 - Worker: /weer (Open-Meteo via de Worker, randcache per plaats), negen
   kolommen in kp_voertuig, akkoordtekst 2026-10-20.
 - Per rit ook buitentemperatuur, tijd op temperatuur en het laagste
   koelwater op de snelweg; Mijn voertuigen → Advies zegt nu iets over
   korte ritten in de kou en een thermostaat die open blijft hangen.
 - Nieuw: pidlane-weer.js, pidlane-winter.js, pidlane-winterrit.js,
   test-weer.js, test-winter.js, test-winterrit.js, bproef-winter.js.

 ═══════════════════════════════════════════════════════════
 19-10-2026 — Snel verbinden met een bekende auto
 ═══════════════════════════════════════════════════════════

 - Ingelogd, adapter, kenteken, protocol en voertuigprofiel bekend: de
   knop verbindt zonder kentekenvraag, protocolkeuze, scanvraag of
   samenvatting; het venster toont alleen "Verbinden met voertuig…".
   Alleen de bekende adapter, één ronde; antwoordt hij niet, dan zegt de
   melding: druk op de pair-knop. Nieuw: test-snelverbinden.js.

 ═══════════════════════════════════════════════════════════
 19-10-2026 — Een Bose-speaker is geen OBD2-adapter
 ═══════════════════════════════════════════════════════════

 - Bij een Bluetooth-scan verbond de app eerst met een "SoundLink"-
   speaker: de SPP-keuze had een eigen naamlijst met een kale 'link' en
   'scan'. Scanlijst en verbindkeuze gebruiken nu één oordeel,
   isObdNaam() in pidlane-bt.js. Nieuw: test-obdnaam.js.

 ═══════════════════════════════════════════════════════════
 18-10-2026 — De expert op een laptop krijgt een werkplek
 ═══════════════════════════════════════════════════════════

 - Meekijken op een laptop (gemeten, of met de knop Expertweergave):
   het venster opent na het inloggen vanzelf, schermvullend, met de auto,
   wat nu afwijkt, wat er al gedaan is en procedures voor deze auto
   (meetstappen, werkplaatsactie, controleplan per foutcode). De
   garagemodus gaat vanzelf aan. Nieuw: pidlane-expertwerk.js
   (PLExpertWerk), test-expertwerk.js, bproef-expertwerk.js.

 ═══════════════════════════════════════════════════════════
 18-10-2026 — Visueel op het volle scherm, met thema's
 ═══════════════════════════════════════════════════════════

 - Slim visueel: knop volledig scherm boven de meter. Daar kies je met 🎨
   een thema: Neon, Spectrum, Chroom, Carbon of Nachtrood. Bij openen en
   wisselen zwaait de naald één keer vol uit; het scherm blijft aan.
   Buiten het volle scherm blijft de gewone weergave. Nieuw:
   pidlane-visthema.js (PLVisThema), test-visthema.js, bproef-visthema.js.

 ═══════════════════════════════════════════════════════════
 17-10-2026 — Voorkennis voor de expert, VIN niet meer ruw in de vstate
 ═══════════════════════════════════════════════════════════

 - Expert op afstand: bij het verbinden ziet de expert wat de app al wist —
   "Eerst kijken naar" (foutcodes en mode 06 als verdenking, merkkennis als
   duw), bekende zwakke punten zonder bewijs apart, foutcodes met aantal,
   fase en freeze frame, mode 06, waarnemingen, eerdere rapporten (tekst op
   verzoek met Lees). Nieuw: pidlane-voorkennis.js (PLVoorkennis).
 - Privacy: de vstate droeg de ruwe VIN naar de Worker en elke expert. Nu
   WMI + pseudoniem; de Worker haalt een veh.vin ook zelf weg.
 - Mode 06 bewaart de laatste uitlezing (PLM06.laatste) en werkt een
   meekijkende expert direct bij; een DTC-verzoek van de expert ook.
 - Worker: request-rapport (alleen een archief-id).

 ═══════════════════════════════════════════════════════════
 17-10-2026 — Expert op afstand voorop
 ═══════════════════════════════════════════════════════════

 - Home: een blok Expert op afstand boven Check mijn auto, met Laat iemand
   meekijken (deelvenster) en Ik ben de expert (codeveld) — PLNav.expert().
   De kaarten in Live data blijven. Rit starten zegt niet meer Meekijken.
 - Handleiding: startscherm en Delen en meekijken wijzen naar het nieuwe blok.
 - PLAY-INZENDING.md: korte en volledige beschrijving, feature graphic,
   screenshotvolgorde en release notes leiden met het meekijken.

 ═══════════════════════════════════════════════════════════
 17-10-2026 — Rondgang in Slim: elke pagina op één scherm
 ═══════════════════════════════════════════════════════════

 - Een volle pagina viel onder de navigatie. pasIn() meet na het tekenen
   en tekent dan dichter: kleinere getallen en lagere staven, daarna
   rijen in twee kolommen en de grote waarde met zijn lijn ernaast.
   Bewust niet splitsen: één onderwerp blijft één scherm.
 - Een half lege pagina (Uitlaatgas, Brandstofdruk) krijgt verwante
   sensoren als rij (VERWANT): raildruk naast belasting en trim,
   uitlaatgas naast belasting en kat. remt() remt een sensor niet meer
   die op de dia in beeld staat, ook als hij elders thuishoort.

 ═══════════════════════════════════════════════════════════
 17-10-2026 — Play-teksten en privacyverklaring voor 3.3.0
 ═══════════════════════════════════════════════════════════

 - Versie 3.3.0. PLAY-INZENDING.md: §3 met lampjesgids, alle
   stuurapparaten, kenteken-check en conditiescore (3970/4000 tekens),
   §14 nieuwe release notes, §16b de toestelproeven voor 3.3.
 - Data safety §11: Photos aangevinkt — de lampjesgids stuurt een
   dashboardfoto naar de AI (#492); dat stond nog onder "niet aanvinken".
 - De demo heet in §3 en §7 een gesimuleerde auto, zoals in de app zelf.
 - privacy.html: camera ook voor de dashboardfoto; de dagelijkse
   terugroepcheck stuurt het kenteken via de server naar de RDW.

 ═══════════════════════════════════════════════════════════
 17-10-2026 — RDW: terugroepacties en tellerstand goed gelezen
 ═══════════════════════════════════════════════════════════
 Een terugroepactie die de fabrikant als hersteld heeft gemeld, staat
 niet meer als open recall in de kentekencheck, de koopcheck en de
 AI-prompt. "Geen oordeel" en "Niet geregistreerd" bij de tellerstand
 worden getoond en uitgelegd (geen fraudesignaal) in plaats van
 weggelaten; alleen "Logisch" is nog groen. Omschrijving en risico van
 een terugroepactie komen uit de echte RDW-velden. De bronnencontrole in
 beheer bewaakt nu ook de drie terugroeptabellen en de woordenlijsten.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Beheer: kennisbronnen bewaakt, logcontrole in SQL
 ═══════════════════════════════════════════════════════════
 Nieuw tabblad Data → Bronnen in beheer.html (route /admin/bronnen).
 Per bron (OBDb-organisatie, de OBDb-bestanden uit de PID-bibliotheek
 plus de CX-5, de twee RDW-datasets, NHTSA vPIC): bereikbaar, nog de
 vorm die de app leest (RDW-kolommen, `commands`, `Results`), en
 veranderd sinds de vorige controle (vingerafdruk in D1 `bron_stand`).
 Ook in de nachtronde. De SQL-console heeft een groep Logcontrole:
 fouten 24 uur, nieuwe fouten van deze week, foutpercentage per versie,
 volume per uur, herhalers per rit, per gebruiker, per merk/protocol,
 demo tegen echt, logarchief per dag en de bronnenstand.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Snelle scan: twee lezingen per sensor (#538)
 ═══════════════════════════════════════════════════════════
 De momentopname van het onderzoek vraagt elke sensor twee keer in
 plaats van drie. Uitgerekend: een V-motor met een trage adapter kwam
 op 8,4 s, nu hoogstens 5,6 s. #535 en #536 zijn beantwoord uit de
 OBD-norm en vakliteratuur, zonder rit.

 ═══════════════════════════════════════════════════════════
 17-10-2026 — Kennis per merk vanzelf binnenhalen (#541)
 ═══════════════════════════════════════════════════════════
 OBDb wordt vanzelf doorzocht zodra een auto herkend is of zijn
 sensorlijst opent (gratis, één keer per maand). De nuttigste codes
 (gevraagde laadspanning, laadtoestand en stroom van de 12V-accu,
 banden, olie, automaat) staan bovenaan in plaats van willekeurig.
 Fiat en Honda (29-bit kort adres) leveren nu codes op. De laadrollen
 herkennen de namen van Renault, Nissan, Volvo, VAG, Kia en Toyota, en
 zien drempels en de tractie-accu niet meer aan voor de 12V-accu.
 Fout hersteld: een mode 22-antwoord over meer frames werd verkeerd
 ontleed (framenummers in de data); eigen sensoren met E–H in de
 formule gaven daardoor een verkeerde waarde.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Mode 06: geen "krap" meer tegen een grens die er niet is
 ═══════════════════════════════════════════════════════════
 Een grens van 0 of 65535 (unsigned), −32768 of 32767 (signed) is geen
 grens. 0 ontstekingsmissers tussen 0 en 65535 heette "krap"; op de
 CX-5 waren dat 16 van de tests, en de AI kreeg ze mee. Nu telt alleen
 een echte grens; met één echte grens is de marge relatief aan die grens.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Er is iets mis: eerst wat de auto al weet
 ═══════════════════════════════════════════════════════════
 Het volledige onderzoek begint met een snelle scan: foutcodes plus
 het freeze frame (mager stationair → lek, mager onder last →
 brandstofdruk), het bijstuurgeheugen per cilinderbank (verschil →
 luchtmassameter en brandstofdruk vallen af), de boordspanning, en
 een trimkaart uit de laatste rit, datalog of live-historie
 (stationair tegen 1800–3200 tpm: het patroon van de 2500-tpm-proef
 zonder dat iemand gas hoeft te geven).
 Nieuw blok "Wat de auto al wist": codes kort geleden gewist, gereden
 met lampje aan, een code die eraan komt, permanente code, lange trim,
 bankverschil, trimkaart, bekend bij dit merk.
 Intake: "Wanneer speelt het?" (koud, warm, stationair, optrekken,
 constant, regen) weegt vooraf mee, hoogstens 1,5 per oorzaak.
 Oorzakenbord en tijdlijn nu voor iedereen, met ▲/▼-telling en het
 zwaarste bewijs zichtbaar; elke stap zegt welke oorzaken hij scheidt.
 App-maten onderzoek-* (scans, scanduur, freeze frame met trims,
 bank 2, bankverschil, trimkaartvakken, kaart tegen proef) voor de
 meetopdrachten in #535–#538.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — De derde poort: geldt deze regel voor déze auto? (#532)
 ═══════════════════════════════════════════════════════════
 Nieuw: pidlane-kenmerk.js (PLKenmerk). Elke auto krijgt een profiel
 van kenmerken (slim laden, kenveldthermostaat, turbo, diesel, hybride,
 LPG, CVT, breedbandsonde), bewezen of waarschijnlijk, met de bron.
 Een regel die uitgaat van een kenmerk dat onbekend is, zegt "niet te
 beoordelen" in plaats van een fout; bij waarschijnlijk "niet zeker
 voor deze auto". Harde grenzen (onder 12,2 V laden, boven 112 °C)
 blijven op elke auto fout.
 Laadspanning en koelwater hebben nu één grens, op elke plek die
 een fout of let op meldt.
 De AI krijgt een blok met de kenmerken en wat niet te beoordelen is.
 Het venster van de bevindingen stelt de vraag (Ja/Nee) die het
 beslist; het antwoord blijft bij de auto.
 Ook: vacuümtest niet meer op diesels, inlaatdruk boven 110 kPa geen
 "let op" meer op een turbo, thermostaatbevinding pas na 10 minuten.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Laadspanning: de auto zegt zelf wat hij vraagt
 ═══════════════════════════════════════════════════════════
 Met een eigen sensor "Commanded generator voltage" (Mazda 220304) of
 "12V battery state of charge" (224028) beslist niet meer een vaste
 grens van 13,0/13,2 V maar de laadregeling zelf: haalt de dynamo wat
 er gevraagd wordt, dan is lage spanning geen storing; blijft hij er
 meer dan 0,5 V onder, dan wél. Geldt voor de rit-monitor, de
 bevindingen, het accu-oordeel in Visueel, de rondgang en de garage
 (status en ritadvies). De garage meldt ook een lage laadtoestand en
 de leeftijd van de accu als de accusensor die geeft.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Copiloot ook uit de Worker
 ═══════════════════════════════════════════════════════════
 De app riep /copilot al maanden niet meer aan, maar de Worker
 nam hem nog aan: elk model, geen kasboekregel, buiten de poort
 van #526 om. Route, briefing en handler zijn weg, net als de
 regel in run_worker_first.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Rondgang: zelf sensoren per categorie
 ═══════════════════════════════════════════════════════════
 ⚙-blad van de rondgang: onder elke categorie "＋ Sensor" met een
 zoekbare lijst van wat de auto geeft (ook eigen codes). De keuze
 (pl_rond_eigen) wint van de vaste indeling: de sensor staat alleen op
 de laatste pagina van die categorie, en gaat aan als hij uit stond.

 ═══════════════════════════════════════════════════════════
 16-10-2026 — Sensoren ingedeeld: weergave, analyse, dubbel
 ═══════════════════════════════════════════════════════════
 Eigen sensoren en "Codes voor dit model" staan nu in groepen:
 📊 voor weergave (op toegevoegde waarde: accustroom, laadtoestand,
 olie- en ATF-temperatuur bovenaan), 🔬 voor analyse (sensorspanningen,
 regelsignalen, tellers, wielsnelheden), ♻️ dubbel (ingeklapt) en
 ✗ werkt niet (ingeklapt). Dubbel = 22F4xx (spiegel van 01xx) of een
 bekende tweeling, en alleen als de auto die standaard-PID ook geeft.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Codes uit OBDb in plaats van een AI-zoektocht (#526)
 ═══════════════════════════════════════════════════════════
 Sensoren → "Zoek codes in OBDb" haalt het bestand van de open
 database (CC BY-SA 4.0) op: gratis, met bron. De AI-zoektocht met
 web_search en "Dieper zoeken" zijn weg. De Worker laat alleen nog
 Sonnet 5 en Haiku 4.5 door, geen tools en geen onbekende velden.
 Calls van personeel, de beheerder en "tegoed uit" krijgen een
 kasboekregel "ai-verbruik" (Credits 0), zodat hun verbruik te zien is.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Grote AI-call: getal overtypen; afboekregel klopt (#524)
 ═══════════════════════════════════════════════════════════
 Een analyse boven 10 tokens vraagt het getal over te typen, ook met
 "niet meer vragen" aan en ook voor de beheerder (die betaalt de
 rekening). De logregel "Tegoed afgeboekt" komt nu ná het serversaldo
 en noemt de analyse; het kasboek zet die in Details (pl_rol, de
 Worker haalt het van de payload af vóór Anthropic).

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Rondgang: pagina's vertellen een verhaal, met "wat dit zegt"
 ═══════════════════════════════════════════════════════════
 Na de demo-screenshots: pagina's waren lijsten per soort, een losse
 staaf of boog werd half leeg, abs. belasting stond op 0–400 % naast
 belasting op 0–100 %, en de eerste pagina was één "—". Nu per pagina
 een keten: pedaal → gasklep → belasting (eerste pagina), inlaatdruk
 tegen buitendruk, mengsel = lambda gevraagd/gemeten + trims, sondes
 vóór/ná met de katalysator, accu en laden. Gedeelde schaal per paneel
 (lo/hi), korte labels, losse meter wordt rij. Onder de titel één regel
 uit de live waarden (duiding(): belasting, turbo/vacuüm, trims,
 opwarmen, dynamo, katalysator); geen uitspraak als het niet klopt.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Rondgang: meer pagina's per categorie, verwante sensoren samen
 ═══════════════════════════════════════════════════════════
 Motor en rijden toonde drie of vier sensoren. Een categorie heeft nu
 één of meer pagina's (DIAS met cat, CATS): Motor in Vermogen en koppel
 (gevraagd/werkelijk/vrijloop/wrijving), Gas en belasting (pedaal en
 gasklep elk een tellerplaat) en Ontsteking en looptijd; Temperaturen
 met katalysatoren en uitlaatgas; Brandstof met druk en tank; Uitlaat
 met sondes per bank en EGR/roetfilter/AdBlue. Vinkje per categorie.
 Staan er sensoren uit, dan zegt een knop onderaan de pagina dat.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Rondgang: compacte kop, een eigen weergave per categorie
 ═══════════════════════════════════════════════════════════
 Na de eerste rit: de balk boven de dia was te groot en de categorieën
 waren losse tegels. Nu staan snelheid en toerental klein op één regel
 met ⏸ en ⚙ en een afteller van 2 px; ‹ ›, de puntjes en de knop Mijn
 dashboard zijn weg (vegen of tik op de titel; Mijn dashboard zit in ⚙).
 Per categorie panelen: gaspad als tellerplaat, trims en lambda vanuit
 het midden, verbruik en luchtmassa groot met lijn, lambdasondes met de
 0,45 V-lijn, laaddruk en inlaatdruk als boog, de rest als rij met band.
 PLRond tekent zelf (bouw/bij); PLDash geeft alleen door.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Slim als rondgang langs de categorieën
 ═══════════════════════════════════════════════════════════
 Slim opent nu als rondgang (pidlane-rondgang.js, PLRond): elke 10 s
 een andere categorie — motor, temperaturen, brandstof en trims, lucht
 en turbo, uitlaat, elektrisch — met snelheid en toerental vast boven-
 aan. ‹ › en vegen, ⏸/▶, ⚙ voor wisseltijd (5–30 s) en vinkjes per
 categorie, ook via Mijn voorkeuren → Rondgang in Slim. Een rode waarde
 haalt zijn categorie in beeld en houdt die vast. De sensoren van de
 andere dia's: hun snelle sensoren gaan op de bus naar 2 s, net als bij
 Visueel (PLRond.remt in pidPollInterval).
 Een dia toont wat aan staat; de rondgang zet zelf alleen de kop aan.
 Wat ontbreekt zet ⚙ → "Zet ze aan" aan, zodat de vaste selectie uit
 Mijn voertuigen niet stil overschreven wordt.
 Mijn dashboard blijft één tik weg. Pauze wordt niet onthouden.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Tabblad Kenteken in Mijn voertuigen, Admin-menu korter
 ═══════════════════════════════════════════════════════════
 De kenteken-check van "Niet in de auto?" (APK, verzekering, terugroep-
 acties, milieuklasse, kosten, onderhoudsschema, adapter) was weg zodra
 de adapter verbonden was. Nu staat hij ook als tabblad Kenteken bij elk
 voertuig met een kenteken, verbonden of niet (PLZonder.checkHtml).
 Uit het Admin-menu: Nieuwste versie laden (staat op het inlogscherm),
 Mode 06 — monitortests, SPP-controle en Snelheidsproef. De modules
 blijven; PLM06.open(), PLSppProef.controle() en PLSnelProef.open()
 openen ze nog.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Sensoren per voertuig: geen dubbele lijst meer
 ═══════════════════════════════════════════════════════════
 Een code uit "Codes voor dit model" stond na toevoegen twee keer: bij
 de eigen sensoren mét vinkje, in de bibliotheek zonder. Nu staat hij
 alleen bij de eigen sensoren, met de stand (werkt bij N) erbij; ▶ Test
 telt daar als stem. De bibliotheek toont alleen wat nog te proberen
 is, wat het vaakst werkt bovenaan. Berekende sensoren: wat aan staat
 bovenaan, de rest onder "Meer berekende sensoren".

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Mode 06 volgens J1979, foutcodes met tekst
 ═══════════════════════════════════════════════════════════
 Uit de Mazda-rit. Mode 06: de MID-namen volgen J1979 (0x35 is de
 kleptiming, geen "EGR bank 5"), het teken van een onbekende schaal
 volgt uit de grenzen (−32768 – 1500 in plaats van 32768 – 1500), en
 het onderzoek leest dezelfde tabel: een VVT- of EVAP-test weegt niet
 meer als EGR (#515). Foutcodes: 101 generieke codes met een tekst in
 DTC_OMSCHRIJVING (P0421, P2096, P0524, P2119, ABS- en netwerkcodes),
 en een code die nergens staat zegt wat zijn opbouw zegt
 ("fabrikantspecifiek, aandrijving: brandstof en lucht").
 De uitlezing van alle stuurapparaten en een losse mode 06-uitlezing
 staan in Rapporten, en Bewaren in Check mijn auto neemt de
 stuurapparaten mee als ze in dezelfde zit gelezen zijn.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Mode 06- en stuurapparatenpaneel liggen bovenop
 ═══════════════════════════════════════════════════════════
 Uit de eerste rit: het mode 06-paneel (z-index 9000) lag onder de
 topbalk en de onderbalk, en Sluiten van het stuurapparatenpaneel viel
 achter de systeembalk. Beide zijn nu een venster over alles heen
 (--z-modal-hoog, veilige randen), tik naast het venster sluit.
 De mode 06-tabel heeft drie kolommen in plaats van vijf (test-ID
 onder de monitor, grens onder de waarde): op 360 px viel Oordeel
 buiten beeld.
 Daarnaast telt UDS alleen nog foutbits: een Mazda CX-5 gaf elf
 codes met alleen "test niet gedraaid" — geen fouten.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — UDS 0x19: foutcodes van alle stuurapparaten
 ═══════════════════════════════════════════════════════════
 Mode 03 vraagt functioneel, en daar antwoorden alleen motor en bak.
 Nieuw: pidlane-uds.js (PLUds) vraagt 19 02 FF per adres (7E0–7E2,
 760/7B0 ABS, 720 instrumenten, 726 BCM, 737/715 airbag, 730 stuur-
 bekrachtiging) en zet de adapter in een finally terug op 7DF. Knop
 "🧩 Alle stuurapparaten" onder een uitlezing in Check mijn auto. Een
 stil adres heet nooit "geen codes". Welke adressen per merk
 antwoorden is nog een vraag voor een rit.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Mode 06: de zelftests zelf in beeld
 ═══════════════════════════════════════════════════════════
 PLM06.render() bestond maar werd nergens aangeroepen: het onderzoek
 gebruikte mode 06 alleen als bewijs. Nu staat onder de conclusie
 "🔬 Alle zelftests (mode 06)" met de hele tabel, en het bewaarde
 rapport heeft een blok MONITORTESTS (gezakt bovenaan, zelfde volgorde
 als de tabel). In het Admin-menu leest "🔬 Mode 06 — monitortests"
 de tests direct, zonder onderzoek eromheen.

 ═══════════════════════════════════════════════════════════
 15-10-2026 — Live opnieuw ingedeeld, vegen in Visueel, alarmvraag weg
 ═══════════════════════════════════════════════════════════
 Uit het gebruik, vijf schermafdrukken. De tabbalk boven het midden is
 weg: Live stond al in de onderbalk, Grafiek is een vierde vak in de
 weergaverij (Overzicht · Slim · Visueel · Grafiek) en die rij staat nu
 boven het paneel, en Sensoren staat rechts in de topbalk; de statuschip
 schuift naar links. In Visueel is de strook met stipjes en "Volgende"
 weg: vegen over de meter wisselt (links = volgende, rechts = vorige),
 de naam komt kort als melding. "Overige sensoren staan in Slim" is weg,
 en Deel live en Meekijken staan niet meer onder de meters — ze zitten
 op Mijn auto bij Rit starten. De herinneringen plannen niet meer exact
 (isExactNotification:false): de plugin opende anders bij elke start
 "Alarmen en herinneringen" met een grijze schakelaar, want die
 machtiging halen we bewust uit het manifest.

 Na de testronde: Sensoren staat toch links en de statuschip rechts,
 zoals op elk ander scherm. De rit-monitor is weer te starten met de
 recorder en waakronde aan (twee lopende taken tegelijk, rit-monitor en
 caravanrit blijven elkaars alternatief). "Eigen" in Sensoren sluit eerst
 de lade, anders opende Mijn voertuigen erachter; de doelknoppen zijn
 kleiner. Telemetrie zegt Lengte en Zij in plaats van Lengte-G en Zij-G.
 De onderbalk zegt Home in plaats van Mijn auto: hij opent het
 startscherm, niet Mijn voertuigen. De knop in het foutcode-tabblad doet
 nu de volledige check (07, 0A, keuringsstatus per systeem). Een
 mislukte protocoldetectie toont "contact uit" als oranje kaart bovenaan.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Contact uit: meetopdracht telt alleen de stilte (#487)
 ═══════════════════════════════════════════════════════════
 De rit van 14-10 gaf BEVINDING op verbind-weigeringen = 27 en
 verbind-st-stappen = 2, met een band van 0–0. Beide tellen de hele
 verbinding (opstarten, wissels naar Google Maps), terwijl de twee
 stiltes in het logboek schoon verliepen. Nieuwe app-maten in PLContact:
 contact-stiltes, contact-terug-anders (groep, multi-PID, pollbudget of
 ATST anders dan vóór de stilte) en contact-weigeringen (alleen binnen
 de stilte). Opdracht #39 in D1 gebruikt die nu.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — CI sneller: tegenproef in vier delen, browserproeven parallel
 ═══════════════════════════════════════════════════════════

 - De tegenproef (14 min op één runner) draait als matrix van vier delen:
   `plmutate.sh --deel K/N` verdeelt browser- en node-mutaties elk om en om.
   De verplichte check `tegenproef (...)` wacht op alle vier (`needs` +
   `if: always()`), dus de ruleset hoeft niet mee.
 - `plbrowser.sh --parallel N` (standaard kernen, max 4): 49 proeven in
   ~2,5 min in plaats van 8,5. Uitvoer blijft in bestandsvolgorde.
 - test-testgate.js kent hulpjobs; één mutatie erbij.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Rijmodus: het advies van de monitor naast de kaart
 ═══════════════════════════════════════════════════════════

 - pidlane-rijmodus.js (PLRijmodus): een keuze in Meer → Mijn voorkeuren,
   standaard uit. Voor split-screen naast Maps; de app raadt niet zelf.
 - Bovenaan een strook: koelwater, toerental, accu als balkje, motorstatus.
 - De rest is advies in beeld van de monitor die loopt. Caravan: radertje
   (op/terug schakelen), snelheidsboog met doelstreepje, verbruiksbalk tegen
   de richtwaarde, terrein, laatste tip. Rit-monitor: een stip per test
   (grijs nog niet, groen getoetst, oranje iets gezien) met de namen.
 - Eén banner met de laatste luide melding. Buiten de harde limiet grijs
   '?', geen rood. Schrijft alleen bij verandering. Scherm aan zolang aan
   én verbonden. Manifest: resizeableActivity, geen vaste oriëntatie.
 - Caravan: schakel- en verbruiksoordeel als eigen functies (gedrag gelijk).
 - test-rijmodus.js, bproef-rijmodus.js, vijftien mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Onderzoek: brandstofdruk en breedbandsonde als stap (#428)
 ═══════════════════════════════════════════════════════════

 - Raildruk (0123/0159, of 010A bij een oudere injectiemotor): stationair
   tegen 2500 tpm. Zakt hij meer dan 15 %, dan is de toevoer verdacht;
   houdt hij stand, dan valt brandstofdruk af. 010A onder 200 kPa is laag.
 - Breedbandsonde (0124/0134, met 0144 als doel): staat hij stil, of ziet
   hij de brandstofafsluiting bij gas loslaten? En arm of rijk stationair.
 - Een stap telt alleen als de auto de PID levert (`nodig`), niet omdat
   hij toeren geeft. Drempels voorlopig, net als bij mode 06.
 - test-onderzoek.js 6b, vier mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Software als oorzaak: het logboek zegt wat vervangen is (#426)
 ═══════════════════════════════════════════════════════════

 - Beurt toevoegen heeft "Ander werk": gasklep, injector, katalysator,
   lambdasonde, luchtmassameter, roetfilter, EGR-klep, ECU. Een beurt
   met alleen ander werk mag; de Worker keurt dezelfde lijst.
 - plVervangenRecent(): wat de laatste 90 dagen in het logboek van het
   actieve voertuig staat (accu en ander werk). Foutcodes, de
   onderdeelcheck en het onderzoek geven het aan softwareOorzaken();
   in het onderzoek staan die chips al aan.
 - Daarmee kunnen de zwakke oorzaken (adaptaties, gasklep, injector, EGR,
   accu) eindelijk verschijnen.
 - Tests in test-conditie, test-softwareoorzaak en test-klantplatform,
   vijf mutaties, blok 5, handleiding.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Tankbeurten: samenvatting per tankcyclus (#469 stap 3)
 ═══════════════════════════════════════════════════════════

 - Bij elke tankbeurt: ritten, rijtijd, gemiddelde snelheid en verbruik
   volgens de app over de cyclus die daar eindigt.
 - Vol tot vol: hoeveel liter de app mat tegenover wat er getankt is.
   Alleen als elke rit liters heeft en de km kloppen; anders weg.
 - Dezelfde kolommen in de CSV, vóór de notitie.
 - test-tank.js deel 9, vier mutaties, blok 5, handleiding.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Onderzoek leest mode 06: missers per cilinder (#428)
 ═══════════════════════════════════════════════════════════

 - Nieuwe stap "Zelftests per cilinder en katalysator", na de foutcodes.
   Eén cilinder die duidelijk vaker overslaat dan de rest bevestigt een
   ontstekingsprobleem op die cilinder, ook zonder foutcode; missers over
   alle cilinders wijzen naar mengsel of brandstof.
 - Zelftests van katalysator, sondes, EGR en missers: buiten de grens
   bevestigt, krap is een aanwijzing, ruim binnen sluit uit. Een telling
   op 0 is niet krap. Onbekende schaal telt niet mee.
 - Drempels (10 missers, 3× de rest) zijn voorlopig: te toetsen op echte
   uitlezingen. In de demo wordt de stap overgeslagen.
 - test-onderzoek.js deel 10, vier mutaties, blok 5, handleiding.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Eén meetscherm: het oude is weg (#452)
 ═══════════════════════════════════════════════════════════

 - Systeemtest en Welk onderdeel uit het wizardplan meten nu in het
   verzamelscherm, met "Verder" in plaats van een AI-knop. Na een rijtest
   begint dezelfde module opnieuw, met de rit als meting.
 - Daarmee leunde niets meer op het oude meetscherm ("Sensoren
   registreren", "Gebruik de meting van zojuist"): plVraagMeting,
   plRegistreer, plKernTeMager en plMeetPoortVraag zijn weg.
 - bproef-verzamel.js stap 10, twee mutaties erbij, blok 5.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Foutcodes: kostenindicatie en controleplan (#503)
 ═══════════════════════════════════════════════════════════

 - Onder elke foutcode in Check mijn auto een ingeklapt blok 💶: een
   bandbreedte in euro, zelf of garage, en 2–5 controles, goedkoopste eerst.
   Open in de garagemodus. Ook een regel per code in het voertuigdossier.
 - Zonder AI en zonder tegoed: DTC_PLAN per codefamilie in pidlane-data.js,
   dtcPlan() kiest het langste voorvoegsel; merkcodes krijgen bewust niets.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Toestemming Mijn voertuigen meteen na inloggen
 ═══════════════════════════════════════════════════════════

 - Zonder akkoord opent het toestemmingsvenster nu direct na het inloggen,
   niet pas als je zelf Mijn voertuigen opent. Tot dan herkende de app de
   auto niet en zette ze de vaste sensoren en displays niet aan.
 - "Nu niet" geldt per account en tekstversie; een nieuwe tekst vraagt opnieuw.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Lampjesgids: een foto van het dashboard laten herkennen (#492)
 ═══════════════════════════════════════════════════════════

 - "Foto van het dashboard" in de lampjesgids: verkleind tot 800 px, als
   afbeelding naar de AI (apiFetch extra.afbeelding), die uit de gids kiest;
   de gids opent op wat herkend is. Alleen met tegoed, niet in de demo.
 - De eerste keer apart toestemming; de privacyverklaring noemt de foto.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Onderhoudsschema per model via de AI (#490)
 ═══════════════════════════════════════════════════════════

 - Onder de kenteken-check: "Bekijk het schema". De AI geeft per onderdeel
   van de conditiescore het interval voor dit model, gelabeld als niet
   geverifieerd; alleen met tegoed, lokaal bewaard per motor en bouwjaar.
 - Het olie-interval is over te nemen in Mijn voertuigen (PLGarage.zetInterval).

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Bekende kwalen per motor en bouwjaar (#491)
 ═══════════════════════════════════════════════════════════

 - Een zwak punt in AUTO_KENNIS kan een cilinderinhoud, bouwjaren en een
   motorcode dragen; autoKennisVoorMerk() filtert daarop als ze bekend zijn,
   anders staat er "(bij sommige motoren)" achter.
 - PLWeten geeft cilinderinhoud en bouwjaar uit het RDW mee, de autoexpert
   het bouwjaar. De 1.2 PureTech heeft een riem in olie, geen ketting.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Lampjesgids: echte dashboardsymbolen, plus handrem en service (#495)
 ═══════════════════════════════════════════════════════════

 - Elk lampje een zelfgetekend pictogram in ISO 2575-stijl (inline SVG) in
   de kleur van het lampje op een donker vlak, in plaats van een emoji.
 - Nieuw: Handrem (parkeerrem) en Servicebeurt; nu 27 lampjes.

 ═══════════════════════════════════════════════════════════
 14-10-2026 — Melding bij een nieuwe terugroepactie (#493)
 ═══════════════════════════════════════════════════════════

 - Met herinneringen aan zoekt de app één keer per dag bij het openen de
   terugroepacties op voor de eigen auto en alle actieve voertuigen, en
   meldt een nieuwe open actie (Android-melding, anders in de app).
 - De eerste keer per kenteken is stil; een mislukte RDW-opzoeking telt
   niet en wordt de volgende keer herhaald.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Conditiescore per voertuig (#475)
 ═══════════════════════════════════════════════════════════

 - Nieuw, per voertuig aan te zetten (Profiel → Conditiescore bijhouden,
   standaard uit): een tabblad Conditie met één score uit het onderhoud en
   uit de ritten, met deelscores Onderhoud, Motor, Brandstof en Accu.
 - De auto wordt met zichzelf vergeleken: trim bij warme motor, verbruik op
   vergelijkbare ritten, onrust stationair, opwarmtijd, vervroeging en
   raildruk bij belasting, laadspanning, misfires uit een eigen mode 06-scan.
   Eerst tien ritten van minstens 3 km; daarvoor alleen het onderhoud.
 - Eén keer de laatste beurt invullen; het logboek groeit alleen als je
   dat zelf wilt. Voor/na een beurt, meerverbruik in euro's per jaar, een
   olie-interval naar rijpatroon, een gezondheidspaspoort (PDF) en één
   melding als de score duidelijk zakt.
 - De ritten verzamelen de kenmerken altijd. Daarom een nieuwe
   toestemmingstekst (akkoordversie 2026-10-13): klanten bevestigen opnieuw.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Milieuzones: alleen de milieuklasse, met een link (#485)
 ═══════════════════════════════════════════════════════════

 - Geen zonetabel per stad meer: die regels verschillen per gemeente en
   veranderen te vaak. De kenteken-check toont brandstof en emissieklasse
   (met "geschat" als het RDW hem niet geeft) en linkt naar milieuzones.nl.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Contact uit is geen storing (#487)
 ═══════════════════════════════════════════════════════════

 - Motor uit op de bestemming: de ECU zwijgt, de adapter niet. De app las
   dat als een slechte bus (groep 3→1, multi-PID uit, ATST omhoog,
   pollbudget omlaag) en begon daarna trager.
 - Nu: na zes stille antwoorden over ≥ 1 s gaat de busstand van vóór de
   stilte terug, pauzeren de bijstellers en vraagt de app elke 2 s alleen
   het toerental. Melding "Contact uit — meting gepauzeerd", of "storing"
   als de auto nog reed. Beide ook naar de serverlog (type `contact`).
 - Nieuw: pidlane-contact.js (PLContact), test-contact.js, blok 5.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Zonder adapter: zones, kosten, klachtenwijzer, adapter (#485)
 ═══════════════════════════════════════════════════════════

 - Onder de kenteken-check: milieuzones voor diesels (Amsterdam, Utrecht,
   Den Haag, Arnhem), kosten per maand (wegenbelasting als indicatie plus
   brandstof) en of er een adapter past (OBD-plicht, CAN, WiFi werkt niet).
 - "Er is iets mis" op de kaart: de klachtenwijzer op de kern van
   PLOnderzoek, met alleen vragen zonder sensor, en wat een adapter meet.
 - Nieuw: pidlane-wijzer.js (PLWijzer), test-wijzer.js, blok 5.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Tankbeurten aan/uit per voertuig en tanken herkennen (#469)
 ═══════════════════════════════════════════════════════════

 - Tankbeurten bijhouden staat per voertuig in het Profiel, standaard uit.
   Uit: geen tabblad, geen vraag, geen export. Bewaarde beurten blijven.
 - Aan: na een sprong van ≥ 15 procentpunt in het brandstofpeil bij
   stilstand vraagt de app "Getankt?" en vult het formulier met het peil
   en zijn eigen bereikschatting (CA09).
 - Per tankcyclus de ritten als CSV, en de ritten sinds de laatste beurt.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Registreren weer direct op het inlogscherm
 ═══════════════════════════════════════════════════════════

 - "Nog geen account? Gratis aanmaken" staat niet meer achter Geavanceerd,
   en is een omlijnd vak in plaats van een kleine link.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Een diesel-hybride blijft een diesel (#430)
 ═══════════════════════════════════════════════════════════

 - RDW "Diesel + Elektriciteit" bewaart de diesel apart (vehicleInfo.
   verbranding): DPF- en AdBlue-sensoren blijven, de systeemtest geeft de
   dieseltests. Zonder RDW telt 0151 = 0x13 ook als diesel.
 - "Laat de motor stationair draaien" krijgt bij een hybride de uitleg erbij:
   kachel op vol, anders de onderhoudsmodus van het merk.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Afwijkend pas na echte ritten, % op de boog, stille adapter (#473, #472, #476)
 ═══════════════════════════════════════════════════════════

 - "Afwijkend t.o.v. normaal": pas na vijf ritten van ≥ 10 min (≥ 5 min
   gereden), oordeel pas na 10 min, nooit over snelheid, toerental, gas- of
   rempedaal. Oudere sessies tellen niet meer mee.
 - Een eigen sensor in % zonder bereik loopt van 0 tot 100 en kan op een
   boog; wie zonder schaal afvalt staat onderaan de boogkeuze met de reden.
 - Zwijgt de adapter op 0100 én ATI: "Adapter reageert niet" met Opnieuw
   verbinden, in plaats van een protocolkeuze.
 - Voertuig toevoegen vult het kenteken van de verbinding al in.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Knop "Eigen" in de sensorkeuzelijst (#474)
 ═══════════════════════════════════════════════════════════

 - Naast Diep zoeken: opent Mijn voertuigen meteen op Sensoren van het
   voertuig aan de adapter. Alleen voor wie Mijn voertuigen heeft.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — De bulk-recorder is voor iedereen (#478)
 ═══════════════════════════════════════════════════════════

 - De kaart in Live data, de snelkoppeling onder de meter van Visueel en
   het recordervenster zelf vragen geen ontwikkelaarsvlag meer. De opname
   blijft op het toestel; er gaat niets naar de Worker.

 ═══════════════════════════════════════════════════════════
 13-10-2026 — Nieuwe klant geeft weer een mail aan Support (#477)
 ═══════════════════════════════════════════════════════════

 - Bij zelfregistratie zet de Worker een rij (Email, Naam, merk in
   Opmerking) in Airtable Klanten; de bestaande automatisering mailt weer.
 - De cron wist die meldingen na twee dagen. Test: `test-klantmelding.js`.

 ═══════════════════════════════════════════════════════════
 10-10-2026 — Helling en kanteling worden na 2 s weer helder, niet na 5 s
 ═══════════════════════════════════════════════════════════

 - De rusttijd na wiebelen of verschuiven gaat van 5 naar 2 s. Het oordeel
   over wiebelen zelf (1 s binnen 3 s boven 8°/s) blijft, anders telt een
   telefoon op schoot weer mee.

 ═══════════════════════════════════════════════════════════
 10-10-2026 — Tankbeurten: beloofd bereik tegenover echt gereden (#469, stap 1)
 ═══════════════════════════════════════════════════════════

 - Mijn voertuigen → tabblad Tankbeurten. De klant vult in wat hij weet:
   liters, literprijs of bedrag, km-stand, vol of niet, en het bereik op
   het dashboard vóór en ná tanken. Nieuwe tabel kp_tank in D1, gaat mee
   met voertuig verwijderen en alles wissen; een afgelezen km-stand gaat
   het profiel in (nooit omlaag).
 - Per cyclus: km gereden tegenover het opgemaakte beloofde bereik, en het
   echte verbruik met de volle-tankmethode. CSV met BOM voor Excel.
 - Nieuwe verwerking, dus een nieuwe akkoordtekst (KP_AKKOORD_VERSIE
   2026-10-10): klanten bevestigen opnieuw.
 - Nieuw: pidlane-tank.js (PLTank). Tests: test-tank.js, test-klantplatform.js
   deel 4a; tien mutaties.

 ═══════════════════════════════════════════════════════════
 10-10-2026 — Mijn voertuigen ook voor beheer, voor de eigen auto's
 ═══════════════════════════════════════════════════════════

 - Een beheerder ziet Meer → Mijn voertuigen, met een eigen ruimte op de
   server (kpKlantId("beheer:" + naam)): eigen auto's, rapporten, ritten en
   herkenning bij verbinden, los van elke klant. Een monteur niet.
 - Wisselt de gebruiker zonder uit te loggen (beheer → klant), dan wordt
   de stand van de vorige weggegooid.
 - Tests: test-klantplatform.js deel 4b, bproef-garage.js; vier mutaties.

 ═══════════════════════════════════════════════════════════
 10-10-2026 — Meekijken: beheer ziet met een code van de klant zijn voertuigen
 ═══════════════════════════════════════════════════════════

 - Mijn voertuigen: "Laat PidLane meekijken" maakt een code van zes tekens,
   zeven dagen geldig, intrekbaar. De klant ziet hoe vaak er gekeken is en
   hoeveel sensoren PidLane toevoegde. Alles wissen haalt de code mee weg.
 - Beheer: Meer → Admin → "Voertuigen van een klant". Met de code: de
   voertuigen, open punten en eigen sensoren, en "Sensor toevoegen". Een
   sensor die er al staat wordt geweigerd: wijzigen en verwijderen blijven
   bij de klant. Zonder geldige code ziet beheer niets.
 - Server: kp_meekijk, acties meekijk / meekijk_aan / meekijk_uit, POST
   /admin/meekijk (alleen sessie met rol admin). privacy.html en handleiding
   bijgewerkt; de akkoordversie blijft gelijk (het gebeurt alleen op een
   handeling van de klant zelf).
 - Tests: test-meekijk.js, bproef-meekijk.js (nieuw); acht mutaties.

 ═══════════════════════════════════════════════════════════
 10-10-2026 — Inlogscherm, Check mijn auto en het menu Meer opgeruimd
 ═══════════════════════════════════════════════════════════

 - Inlogscherm: alleen de velden, Wachtwoord vergeten, Inloggen en de
   demoknop. Account aanmaken, versie, website, handleiding en "Nieuwste
   versie laden" staan achter "Geavanceerd" naast Wachtwoord vergeten.
   De demoknop blijft zichtbaar (Play-reviewnotitie).
 - Check mijn auto: zelf getikt en alles groen → na 5 s vanzelf terug naar
   het hoofdscherm. "Let op" blijft staan; een tik of "Blijf hier" stopt het.
 - Meer: Garagemodus, Check na verbinden, Uitleg bij knoppen, Tekstgrootte
   en Privacy staan in Mijn voorkeuren, blok "Op dit toestel" (ook voor
   beheerders). De Versnellingsindicator staat alleen nog in Mijn voertuigen.
 - Tests: bproef-inlogscherm.js (nieuw), bproef-foutcodes.js,
   bproef-voorkeur.js, test-foutcodes.js; zes mutaties; handleiding bij.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Testrun 9.2: de helling van de telefoon in caravanrit en ritanalyse (#463)
 ═══════════════════════════════════════════════════════════

 - Caravanrit: klim / afdaling / vlak komt uit de helling (TL01) zodra de
   telefoon vast in de houder zit (`PLTelemetrie.hellingVast()`), drempel
   2,5° en alleen bij vrijwel constante snelheid. Anders de oude
   motorregel. Zware belasting op vlakke weg is daarmee geen klim meer.
 - Het label toont de gemeten hoek; het rapport en de AI-vraag zeggen of de
   terreinverdeling gemeten of geschat was, plus min/gem/max van de helling.
 - Ritanalyse: elke fase neemt de helling mee (ook zonder tegel); de
   faseduiding zegt bergop / bergaf / heuvelachtig.
 - Tests: test-helling.js (nieuw), test-telemetrie.js; zes mutaties;
   blok 5-proef #463; CAMPAGNE 9.2; handleiding Telemetrie bijgewerkt.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Testrun 9.1: het onderzoek toetst wat bij het merk bekend is
 ═══════════════════════════════════════════════════════════

 - Volledig onderzoek: de bekende zwakke punten uit AUTO_KENNIS worden
   verdenkingen ("bekend bij dit merk") en hun stappen gaan voor. Kennis
   is geen bewijs: de score blijft 0 tot er gemeten of gevraagd is.
 - Nieuwe verdenkingen: distributie (ketting/nokkenasverstelling) en
   versnellingsbak (DSG/PowerShift), met foutcoderegels P0008/9,
   P0010–P0025, P07xx en twee vragen: ratel bij koude start, schakelgedrag.
 - Bij een klacht alleen de kennis die erbij past. Het rapport heeft een
   blok "BEKEND BIJ DIT MERK" met per punt de uitkomst, wat niet bij de
   klacht paste, en wat je zelf moet nakijken.
 - Blok 5: twee proeven (merkkennis, registreren zonder profiel); CAMPAGNE
   9.1; handleiding Volledig onderzoek bijgewerkt.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Wizard: "Sensoren registreren" wacht niet meer op sensoren die uit staan
 ═══════════════════════════════════════════════════════════

 - Gemeld met een schermafdruk: "7 van 12 klaar", en motorbelasting,
   inlaattemp, beide brandstoftrims en gaspedaal bleven op 0 staan.
 - Oorzaak: start() in de wizard gaf `job.profiel` mee, en dat veld
   bestaat niet; de poort kreeg dus `false` en zette geen sensoren aan.
   De kernfase viel daarna wél terug op het profiel van een vórige
   analyse en wachtte op sensoren die niemand had aangezet.
 - Nu: zonder profiel géén kernfase (zoals PLVerzamel al deed), en de
   wizard geeft het profiel van de eerste module mee (MODULE_PROFIEL),
   net als draai() al deed.
 - test-driefasen.js toetst het geval met een oud `_laatstProfiel`;
   mutatie in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Testrun 9.0: eerst weten, dan invullen, dan meten; AI-stip niet meer vals rood
 ═══════════════════════════════════════════════════════════

 - Nieuw: pidlane-weten.js (PLWeten), de kaart "Wat we al weten" bovenaan
   elke wizardtak: RDW, terugroepacties, dossier, laatste foutcodes,
   merkkennis, en voor een koper proefrittips en een regel over
   schadehistorie. "Meer over dit model" vraagt de AI, alleen op een tik.
 - Kopen: rol → kenteken → wat we weten → gegevens → tijd (met advies) →
   plan. Kenteken, km, prijs, laatste beurt en ritduur staan daarna al in
   de koopcheck; een proefrit uit het plan komt terug in het koopoordeel.
   "Vraagprijz" → "Vraagprijs".
 - Diepe storingsanalyse vraagt geen merk en model als de app ze kent.
 - AI-stip: rood pas na twee mislukte pings op rij, terug op groen bij elk
   proxy-antwoord, opnieuw meten bij online en terug in beeld, reden in het
   logboek.
 - Handleiding bijgewerkt. test-weten.js (33), test-aibereik.js (17),
   test-wizardtakken.js +14, bproef-koopstroom.js (36), drie blok 5-proeven,
   veertien mutaties.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Software als oorzaak ook in Welk onderdeel, en met de VIN-controle (#426)
 ═══════════════════════════════════════════════════════════

 - Welk onderdeel? toont "🧩 Mogelijk software, geen kapot onderdeel" met
   de codes van het paneel en de laatste uitlezing van Check mijn auto.
 - Vond de km-check verschillende VIN's in de stuurapparaten van déze auto,
   dan wijzen Check mijn auto, het onderzoek en Welk onderdeel naar de
   ECU-codering (PLKm.vinAfwijkend, plVinAfwijkend).
 - Handleiding bijgewerkt. test-onderdeel.js +5, test-softwareoorzaak.js +4,
   drie mutaties.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Testrun 8.9: rendement vanaf 5 kW, een diagnose is geen knipperen (#457)
 ═══════════════════════════════════════════════════════════

 - CA10 (rendement) rekent pas vanaf 5 kW. Stationair en bij gas los gaf
   hij tot 99 %. Blijft hij FOUT, dan noemt blok 5 de bronwaarden van het
   hoogste punt. test-berekend.js +4, twee mutaties.
 - Slim visueel: een herbouw in de tik door een nieuwe sensorkeuze telt als
   selectie, niet als knipperen. test-visueel.js +2, één mutatie.

 ═══════════════════════════════════════════════════════════
 09-10-2026 — Testrun 8.8: vier FOUT-regels over zichzelf weg, een opgeruimde lade
 ═══════════════════════════════════════════════════════════

 - De PID-sweep (blok 3) vraagt geen berekende waarden en telefoonsensoren
   meer aan de adapter (_sweepLijst, test-sweeplijst.js, twee mutaties).
 - Slim visueel: de proef telt zes weergaven, met telemetrie.
 - Een vaste sensor die de PID-poort opruimde is LET OP en geen FOUT
   (selectieOordeel, test-garage.js, één mutatie).
 - De bulk-recorder leest één keer de klok voor etiket en starttijd (#17).
 - Gereedschapslade: tien knoppen in drie groepen in plaats van veertien.
   Budget, Ritverslag, Inventarisatie en nulstellen zaten al in "Alles
   meten" of de Meetrit. Blok 10 heet Busgrens, niet meer Snelheidsproef.
 - Meetkamer: onder NOG NIET staat "nu 24, nodig minstens 30" in plaats
   van de band met 1000000 erin; de volle regel staat in de titel.
 - CAMPAGNE: geen meetopdrachten meer; de verbinding is klaar (#394).
   Wat blijft staan: #457 (CA10 tot 99 %, de meter die opnieuw opbouwt).

 ═══════════════════════════════════════════════════════════
 08-10-2026 — Eén contactadres, en de Play-checklist voor 3.2 bijgewerkt
 ═══════════════════════════════════════════════════════════

 - support@pidlane.nl is overal het contactadres: privacyverklaring,
   Console-teksten, verwijderpagina, app. test-playteksten.js bewaakt het.
 - PLAY-INZENDING.md: §11 zonder chassisnummer naar de AI, §16b met de
   Basismeter en het herverbinden, en welke build je uploadt.

 ═══════════════════════════════════════════════════════════
 08-10-2026 — Privacy: geen VIN naar de AI, privacyverklaring gelijk aan de app
 ═══════════════════════════════════════════════════════════

 - De Auto-expert en Optimaliseer stuurden de ruwe VIN mee naar de AI. Nu
   niet meer, en apiFetch() haalt een VIN altijd weg vóór verzending
   (plZonderVin). test-vin-anoniem.js deel 9, twee mutaties, blok 5.
 - privacy.html: "de techniek volgt de auto" uit Mijn voertuigen staat er nu
   in, met de volledige lijst; Anthropic krijgt geen chassisnummer.
 - De uitleg vóór het verbinden zegt dat de VIN ook bij een AI-analyse op
   het toestel blijft.

 ═══════════════════════════════════════════════════════════
 08-10-2026 — plinhaal.js: main binnenhalen zonder handwerk aan toevoegingen
 ═══════════════════════════════════════════════════════════

 - Nieuw: node plinhaal.js. Lost een botsing alleen op als beide kanten
   alleen toevoegden; de rest blijft handwerk. Op de 11 botsende
   inhaalmerges sinds 01-09: 9 vanzelf. test-plinhaal.js, vijf mutaties.
 - CLAUDE.md: inhalen met plinhaal, nieuwe mutaties bij hun onderwerp en
   niet onderaan, main binnenhalen vóór de PR.

 ═══════════════════════════════════════════════════════════
 08-10-2026 — Systeemtest: geen hybridetests die niets zeggen (#430)
 ═══════════════════════════════════════════════════════════

 - hv_soc, ev_ice en regen zijn uit de systeemtest. hv_soc keurde een
   nieuwe accu af (015B is levensduur, geen laadtoestand), ev_ice slaagde
   altijd, regen mat de 12V-accu. Een hybride houdt de benzinetests.
 - test-hybridebasis.js, een mutatie en een proef in blok 5.
 08-10-2026 — Herverbinden: één herverbinder tegelijk
 ═══════════════════════════════════════════════════════════

 - Na een stekker eruit en erin liepen sppReconnectGuard en connectSerial()
   door elkaar. De warme reset (ATWS) van de guard viel midden in de 0100 van
   de protocoldetectie; de app vroeg om een protocol (Aygo, 07-10: ISO 9141-2
   op een CAN-auto). De pair-knop deed één schone verbinding en fixte het.
 - De guard wijkt nu voor een volledige verbinding die loopt, gepland staat
   of tijdens zijn eigen poging begint (_btGen). Een automatische
   herverbinding zoekt het protocol eerst nog één keer zelf.
 - test-herverbindguard.js, vier mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 08-10-2026 — Basismeter: vier plekken die je zelf kiest
 ═══════════════════════════════════════════════════════════

 - De drie balkjes onder de snelheid (koelwater, pedaal, brandstof) zijn weg.
   In de onderrand staan nu twee bogen: koelwater links, brandstof rechts,
   koud en leeg onderaan. Onder de km/h staat één groot getal: het verbruik
   van dit moment. Linksonder, als spiegel van het bandenautootje, het
   bereik met deze tank, of zonder tankinhoud de rit (km en minuten).
 - Tik op een plek om zelf te kiezen wat er staat (pl_vis_keuze, basis/…).
   Op een boog alleen sensoren met een schaal; toerental, snelheid en
   tekst-PIDs nergens. Automatisch zet de plek terug.
 - De onderboog voor olie of laaddruk is weg; die staan in Motor en in de
   trekstrook, of zet ze zelf op een boog. Het pedaal staat niet meer
   vanzelf op de meter en wordt dus geremd zolang Visueel open staat.
 - Nieuw in PLGarage: ritKort(). Tests, browserproeven, blok 5, negen
   mutaties en de handleiding bijgewerkt.

 ═══════════════════════════════════════════════════════════
 08-10-2026 — Banden niet meer dubbel in de keuzelijst (#396)
 ═══════════════════════════════════════════════════════════

 - Een band is altijd op verzoek, ook als er een tempo bij gekozen was.
   Zo'n band stond los in de keuzelijst én gebundeld in het bandenvenster.
 - Mijn voertuigen toont bij een band geen tempokeuze meer: het
   bandenvenster vraagt ze, en met het vinkje elke vijf minuten.

 ═══════════════════════════════════════════════════════════
 08-10-2026 — Helling en kanteling blijven helder over drempels (#418)
 ═══════════════════════════════════════════════════════════

 - Een telefoon in de houder knikt mee met de auto. Een drempel gaf
   "wiebelt" en daarna 5 s grijs. Wiebelen telt nu pas na minstens 1 s
   boven 8°/s binnen 3 s (HOUDER.wiebelMs, vensterMs).
 - Op schoot wordt hij nog steeds dof, nu na ongeveer 2 s in plaats van 1 s.
 - test-telemetrie: vier drempels houden de houder vast; één mutatie
   erbij; blok 5 meldt het aandeel vast/niet vast van de rit.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Analyserapport: één vaste PDF voor alle analyses (#448)
 ═══════════════════════════════════════════════════════════

 - ⬇ Download PDF maakt altijd hetzelfde rapport, in de volgorde van het
   onderzoek: voorblad met logo en "In het kort", autokennis,
   probleemstelling, staat van het voertuig, plan van aanpak en testplan,
   uitvoering met grafieken, hypothesen en bewijs, conclusie en advies,
   disclaimer en grenzen; bijlage A meetdata, bijlage B de AI-tekst.
 - Tabellen, stoplichten en grafieken komen uit de meting (verzamelscherm,
   samenhang, foutcodes, readiness). De AI levert alleen de woorden, in
   een <rapport>-blok aan het eind van zijn antwoord; zonder blok haalt het
   rapport conclusie en advies uit de bekende koppen en zegt dat erbij.
 - Grafiek per sensor met de alarm- en waarschuwingsgrens uit de
   PID-definitie en de toestanden van de motor als gekleurde banden.
 - Scherm, delen en archief tonen de tekst zonder het blok; het archief
   bewaart het geheel als bron voor een latere PDF.
 - Nieuw: pidlane-rapport.js, test-rapport.js, bproef-rapport.js, tien
   mutaties, blok 5, CAMPAGNE stap E, handleiding.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Gaspedaal en tank: hetzelfde getal in elke weergave
 ═══════════════════════════════════════════════════════════

 - Melding uit de auto (Mazda CX-5): het gaspedaal "stond vast op 20", en
   het tankniveau verschilde per scherm (6 tegen 8 %).
 - Pedaal: 0149 is het absolute pedaal, in rust rond de 20 %. Alle
   weergaven tonen nu hoeveel hij ingetrapt is vanaf de rust die per auto
   geleerd wordt; een verminkte 0 telt niet mee bij het leren.
 - Tank: 012F wordt eens per minuut gevraagd en klotst; getoond wordt de
   mediaan van de laatste drie metingen.
 - Pedaal en tank overal in hele procenten (Overzicht zei "7.80" waar
   Visueel "8%" zei).
 - Eén module, pidlane-toon.js, aangeroepen door Overzicht, Slim, Visueel
   en de Visueel-profielen. De ruwe waarde blijft voor de AI en analyses.
 - test-toon.js, bproef-toon.js, acht mutaties, handleiding.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Samenhang: het verzamelscherm leest de meting als een monteur (#446)
 ═══════════════════════════════════════════════════════════

 - Bovenaan de uitslag een blok Samenhang: eerst de toestand per moment
   (koud/warm, stationair, rijden, vollast, gesloten lus uit 0103), dan de
   stappen van het volledig onderzoek op de stukken waar hun voorwaarde
   gold. Aanwijzingen met bewijs ▲▼, wat de meting tegenspreekt, en wat
   niet te beoordelen was met de reden. De AI krijgt hetzelfde, vóór de
   getallen.
 - Geen tweede kennisbank: pidlane-samenhang.js gebruikt PLOnderzoek
   (STAPPEN, verwerk, conclusie); de grenzen staan nu in CFG.grens.
 - Scenariotest test-samenhang.js: gezonde koude start met slim laden, lek,
   luchtmassameter, dynamo, liegende koelwatersensor, versleten kat, warme
   file, open lus, korte meting, stilstaand gas, vaste lambdasonde.
 - Gevonden onderweg: op het tempo van het toerental afgetast lijkt een
   regelende lambdasonde stil te staan; stappen krijgen daarom de ruwe
   monsters.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Verzamelscherm voor alle analyses, de rit als meting, en de meetproef (#443)
 ═══════════════════════════════════════════════════════════

 - Ook Verbruik, Totaalcheck, Onderhoud, EV-check, Lange rit, Datalog,
   Diepe analyse, het ritrapport, de caravan en de klimaatcheck tonen eerst
   de uitslag en vragen dan pas om de AI. Bij "nee" gaat er niets weg; bij
   caravan en klimaat komt het rapport zonder AI-deel.
 - Een meting die er al is, is de bron: de datalog, de ritfases, de
   caravanhistorie, de klimaatmetingen. De rit van zojuist (een kwartier,
   genoeg rijtijd) telt als meting voor de volgende analyse; "📡 Opnieuw
   meten" vervangt hem. Na "🚗 Rijtest starten" komt de analyse vanzelf
   terug. Net verzameld = geen tien seconden opnieuw; de poort blijft.
 - Alle prompts krijgen dezelfde samenvatting; het ritrapport over de hele
   rit naast de cijfers per fase.
 - Meetproef: app-maten verzamel-*, een logregel per uitslag, een
   meetopdracht (tekst in #443) en de stappen in CAMPAGNE.
 - test-verzamelroutes.js (elf routes: nee = niets naar de AI, ja = de
   samenvatting erin), test-verzamel.js en bproef-verzamel.js uitgebreid,
   rittests op de echte module, achttien mutaties, blok 5, handleiding.
 - Nog op de oude meetpoort: Systeemtest, Welk onderdeel en de koopcheck
   (geen AI-vraag of een eigen draaiboek).

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Verzamelscherm: eerst de data en wat opvalt, dan de AI (#443)
 ═══════════════════════════════════════════════════════════

 - AI-monteur (wizard), AI-rapport en de oorzaak-uitwerking openen nu
   "📡 Data verzamelen": per sensor de waarde, een verloopje en ✓ bij genoeg
   metingen. Daarna "✓ Data verzameld" met bovenaan wat opviel (rood over de
   alarmgrens, oranje over de waarschuwingsgrens of PID_LET_OP), en pas dan
   "🤖 Laat de AI dit onderzoeken" — of Langer meten, of Sluiten zonder AI.
 - Weg op deze routes: "Sensoren registreren", "Gebruik de meting van
   zojuist?" en de tweede meetpoort vóór de uitwerking. De eisen zijn
   dezelfde (plMeetTekort + plKernStatus); stop je eerder, dan gaat de
   beperking mee in het rapport.
 - De AI krijgt dezelfde samenvatting als het scherm: per sensor min–max,
   gemiddelde, aantal en hoe vaak buiten de grens. Tot nu toe alleen de
   laatste waarde. De klacht uit de wizard gaat mee als vraag.
 - pidlane-verzamel.js (nieuw), test-verzamel.js, bproef-verzamel.js,
   schermranden, acht mutaties (één verankerd opnieuw), blok 5, handleiding.
 - Nog niet: Diepe analyse, totaalcheck, verbruik, datalog — zie #443.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Grijs: één regel, en niet aan de beurt is niet oud
 ═══════════════════════════════════════════════════════════

 - Overzicht en Visueel (met zijn profielen en lampjes) hadden elk een eigen
   regel voor "oud": 3× het nominale tempo, minstens 5 s. Loopt de bus
   achter, dan zet de pollus trage PIDs bewust achteraan, en die gingen dan
   grijs terwijl ze gewoon nog niet gevraagd waren.
 - Nu één regel, plOud() in pidlane-plload.js: verwacht = het tempo of het
   gemeten tempo als dat trager is; oud na 3× verwacht (min. 5 s) als er
   sinds het laatste antwoord gevraagd is zonder antwoord. Niet gevraagd:
   pas na een minuut (of 6× verwacht). Op verzoek (banden): nooit.
 - test-visueel.js op de echte plOud, bproef-overzicht.js 2b, zes mutaties
   (één verhuisd van VIS_OUD_MIN_MS), blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Telemetrie alleen in Visueel
 ═══════════════════════════════════════════════════════════

 - Helling, kanteling, lengte- en zij-G (TL01–TL04) staan niet meer in
   Overzicht en zijn niet meer te kiezen op het Slim-dashboard; een
   opgeslagen tegel ervan valt weg. Visueel → Telemetrie blijft.
 - bproef-overzicht.js 1c, bproef-telemetrie.js deel 4 meet de dofheid nu
   via PLTelemetrie.los(), twee mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Banden: een ontbrekende sensor wordt genoemd
 ═══════════════════════════════════════════════════════════

 - Een band zonder temperatuursensor (de CX-5 miste 222A0C) toont
   "geen temp." in plaats van een los "· +3%", en het venster zegt welke
   sensor ontbreekt en waar je hem toevoegt.
 - PLBanden.ontbreekt() met drie toetsen, bproef-banden.js deel 4, twee
   mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Overzicht Compact: de naam wijkt niet meer voor de band (#439)
 ═══════════════════════════════════════════════════════════

 - Bij tekstgrootte L op een telefoon van 384 px (340 px na de zoom) bleef
   er 38 px over voor de naam: "Sne…", "Toe…", 17 van de 18 afgekapt. De
   naam houdt nu minstens 6.6em, de band krimpt, en de waardekolom is 4.8em
   in plaats van 86 px (de breedste waarde is 62 px).
 - bproef-overzicht.js stap 1b meet het op 384 px met L, één mutatie, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Overzicht per categorie, met de normale band (#439)
 ═══════════════════════════════════════════════════════════

 - Live → Overzicht: een kaart per categorie (Rijden, Motor, Temperaturen,
   Brandstof, Uitlaat, Elektrisch, Berekend, Overig), in de volgorde van de
   aandrijving: bij hybride en EV staat Elektrisch direct onder Rijden.
 - Per sensor één rij: korte naam · balk met groen vlak (wL…wH) en een
   streepje voor nu · waarde met de decimalen van zijn eenheid · trendlijn
   (hoogstens vier, #302 blijft) · 📈. Buiten de band: oranje/rood met een
   uitleg eronder; de kop telt mee; de rij gaat bovenaan zijn kaart.
 - Compact of Ruim (twee kolommen tegels), onthouden per toestel. Ruimte
   onderaan voor de zwevende pillen.
 - test-overzicht.js (36 nieuw), bproef-overzicht.js, zeven mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Energieweergave: tegels aandrijving, versnelling, bereik (#437)
 ═══════════════════════════════════════════════════════════

 - De tegels onder de Energie-ringen: EV-aandeel van deze rit (alleen
   rijtijd telt), versnelling in km/h per s (uit 010D, zelfde venster als de
   laadring) en bereik: brandstof (CA09) plus accu, het accudeel geleerd
   als km op de accu per procent dat 015B zakt.
 - Handleiding, test-visueel.js, test-visprofiel.js, zes mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Energieweergave voor hybride (#435), onderzoek zonder klacht (#434)
 ═══════════════════════════════════════════════════════════

 - Slim visueel → Motor (Neon) heet op een hybride of EV "Energie": ringen
   voor vermogensvraag (groen bij terugwinnen), aandrijfaccu (015B) en
   motor (010C); in het midden EV / Motor / Laden / Stil met de snelheid;
   tegels 12V, belasting, verbruik. Een hybride opent hier zolang er geen
   eigen keuze is.
 - Volledig onderzoek zonder klacht: "🧭 Toch grondig onderzoeken" bij een
   groene Check mijn auto, en "Ik merk niets bijzonders" bij Er is iets
   mis. Brede ronde: valse lucht, MAF, lambda/kat, thermostaat, accu en
   laden, misfire; bij een diesel ook roetfilter, EGR en software.
 - Handleiding, test-visprofiel.js, test-onderzoek.js, bproef-visueel.js
   deel 9, bproef-onderzoek.js deel 5, zeven mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Slim visueel: vermogensnaald, en altijd open (#432)
 ═══════════════════════════════════════════════════════════

 - Bij elektrische aandrijving (hybride/EV, of accurijden gezien) en bij
   elke auto zonder toerental: een vermogensnaald. Rechts van nul de vraag
   uit het gaspedaal (015A → 0149 → 014A, zelflerend vanaf de rust), links
   een groene laadzone uit de vertraging bij gas los. Geen kW: dat meet
   standaard-OBD op een hybride niet.
 - "Slim visueel heeft het toerental nodig" is weg: zonder naald gaat de
   meter gewoon open, met een lege naald.
 - Handleiding (Live → Visueel), test-visueel.js, bproef-visueel.js deel 7
   en 8, zes mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Hybride in de basis: motortype, testgroepen, motortests (#430)
 ═══════════════════════════════════════════════════════════

 - detectEngineType(): hybride eerst, 'ev' alleen als los woord. "HEV",
   "e:HEV", "PHEV" en "Revolution" heetten volledig elektrisch.
 - Systeemtest: groepen uit twee vragen (verbrandingsmotor? elektrische
   aandrijving?). Een hybride houdt zijn vijf benzinetests.
 - Systeemtest: een test over de motor meet alleen bij een motor die al
   6 s draait (motor:true, plus alles op stationair/draaiend). Geen twijfel
   meer op accurijden of vlak na een start; geldt voor elke auto.
 - test-hybridebasis.js, zes mutaties, blok 5.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Volledig onderzoek: meten, vragen, uitsluiten, doorpakken (#428)
 ═══════════════════════════════════════════════════════════

 - pidlane-onderzoek.js (PLOnderzoek), nieuw. Verdenkingen uit de klacht,
   daarna steeds de stap die de meeste kan scheiden: meten (live grafiekjes,
   opdrachten zoals 2500 tpm vasthouden), vragen (rookkleur, startgedrag)
   en foutcodes. Nieuwe richting op een code, samenhang (accu → dynamo),
   één keer verbreden, eerlijk "niets gevonden". AI als tweede mening.
 - Ingangen: bovenaan het plan van "Er is iets mis", en "Oorzaak laten
   zoeken" in Check mijn auto (die uitlezing is dan de eerste stap).
   PLFoutcodes.leesStil() leest uit zonder venster.
 - Handleiding: onderwerp "Volledig onderzoek". test-onderzoek.js,
   bproef-onderzoek.js, acht mutaties, blok 5.
 - Klant ziet alleen de huidige stap en de conclusie; verdenkingenbord en
   tijdlijn alleen in de garagemodus. De laaddrukproef (vol optrekken tijdens
   het rijden) alleen in de garagemodus. Twee mutaties erbij.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Check mijn auto: software als oorzaak bij de keuringsstatus (#426)
 ═══════════════════════════════════════════════════════════

 - Het readiness-blok toont "🧩 Mogelijk software, geen kapot onderdeel" met
   het bewijs, wat er ingeleerd moet worden, de software voor dit merk en de
   waarschuwing. Ook in de bewaartekst. Niet direct na zelf wissen.
 - softwareOorzaken: P2452–P2455 en P2463 eruit (sensor/vol filter, geen
   software); zwakke functies tellen alleen na een vervanging, zodat een
   gewone P0420 geen "adaptaties wissen" wordt.
 - Handleiding Check mijn auto bijgewerkt. Toetsen in test-foutcodes.js en
   test-softwareoorzaak.js, drie mutaties erbij, blok 5 toetst de koppeling.

 ═══════════════════════════════════════════════════════════
 07-10-2026 — Kennis: software/codering als oorzaak, niet de sensor (#426)
 ═══════════════════════════════════════════════════════════

 - pidlane-data.js: SOFTWARE_OORZAKEN — acht inleer-/coderingsfuncties
   (roetfilter, SCR, EGR, gasklep, injectorcodes, adaptaties, ECU, accu) met
   het symptoom dat ze verklaren en de tools per merkgroep (SOFTWARE_TOOLS).
 - softwareOorzaken(ctx) geeft alleen functies mét bewijs: een monitor die na
   300 km / 15× warmdraaien nog hangt, een foutcode, een afwijkend VIN of een
   vervangen onderdeel. Nog geen UI; koppeling volgt in #426.
 - test-softwareoorzaak.js (laadt de echte parseReadiness), drie mutaties,
   blok 5.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Opruimen na de brede controle (geen gedragswijziging)
 ═══════════════════════════════════════════════════════════

 - Weg: het inlogvinkje "Extra logfunctie" (refreshAdminLogRow,
   maybeStartLiveLog), de log-export van het oude logscherm (lcSave, lcSend,
   _lcFullText, _lcLines), selectTrendGroup, changeGraph, bevindingVerborgen,
   de terugval op window.selectedModel en de id's monitorBtn, fontLbl, vlSheet.
 - pidlane.css: 151 declaraties die een latere regel met dezelfde selector
   altijd overschreef; 20 regels daardoor leeg en weg. Berekende stijl van
   10.037 element-toestanden in licht en donker vóór en na gelijk.
 - Elke lege catch in config.js en index.html heeft een reden; vijf knoppen
   en vier stappen van hard herladen waarschuwen nu in de console.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Brede controle: vier stille fouten en twee eigen restpunten
 ═══════════════════════════════════════════════════════════

 - Bugmelding: "Verbinding" was altijd "onbekend" (las isConnected, die niet
   bestaat). Nu _bugVerbinding(): verbonden, niet verbonden of demo.
 - Rapport zonder AI: de regel over PIDs zonder data verscheen nooit (las
   window._deadPIDs). Nu _rapportDodePids() op _pidDead.
 - Uitloggen stopt het live-log; het schreef door in de volgende sessie.
 - pidlane-data.js: 017C en A6 stonden twee keer; test-dubbelesleutels.js.
 - Banden: met de ronde van vijf minuten is een meting na 15 min dof, niet
   pas na 30. Commentaar bij EIGEN_PER_RONDE bijgewerkt.
 - test-meldregels.js, test-afmelden.js, test-banden.js, zeven mutaties.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Slim visueel: een lege plek zelf invullen, Nulstellen op Telemetrie
 ═══════════════════════════════════════════════════════════

 - Een plek met `zoek` neemt ook een eigen sensor met een passende naam:
   op de CX-5 komt de eigen motorolietemperatuur (221310) op OLIE.
 - Tik op een plek: kies zelf een sensor, of Automatisch. Bewaard per
   toestel (pl_vis_keuze); een andere grootheid krijgt eigen naam en schaal.
   Een keuze staat nooit dubbel in beeld.
 - Telemetrie: knop Nulstellen onder het scherm. Handleiding bijgewerkt.
 - test-visprofiel.js, nieuwe bproef-visplek.js, vijf mutaties; twee oude
   mutatie-ankers hersteld.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Banden: één regel in de sensorlijst, elke vijf minuten (#396)
 ═══════════════════════════════════════════════════════════

 - De acht band-PIDs staan in de sensorlijst als één regel "🛞 Banden"
   (PLBanden.lijstRegel). Het vinkje is een voorkeur van het toestel, geen
   PID in activePIDs.
 - Aangevinkt (standaard) vraagt PLBanden.tik() de banden elke vijf minuten
   in één busbeurt, ook tijdens het rijden: zo'n 1,2 s per vijf minuten.
   Niet midden in het verbinden (_plVerbindingKlaar).
 - test-banden.js, bproef-banden.js, vijf mutaties.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Banden op verzoek, buiten de pollus (#396)
 ═══════════════════════════════════════════════════════════

 - Een band zonder gekozen tempo staat op 'opverzoek': niet in pidsDueNow,
   niet als acht tegels in de keuzelijst. Een gekozen tempo wint nog steeds.
 - PLBanden.ververs() vraagt de druk- en temperatuur-PIDs in één busbeurt:
   bij het openen van het bandenvenster, met ↻, en één keer per verbinding
   als Slim visueel opbouwt (eenmaal()). Dof na een half uur in plaats van
   drie minuten.
 - test-banden.js, test-mode21.js, bproef-banden.js, zeven mutaties,
   blok 5-proef.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — ATST-geheugen is geen ratel meer (#414)
 ═══════════════════════════════════════════════════════════

 - plStUitGeheugen() neemt alleen een bewaarde koude meting (bron
   'gemeten') over; 'bijgestuurd' en 'geheugen' tellen niet meer.
 - PLVerbind.bewaar() schrijft als ATST de koude meting van deze verbinding
   (plVerbindVoorGeheugen); zonder meting blijft de vorige staan.
 - noteAntwoord() bewaart niet meer: bijsturen geldt voor de verbinding.
 - test-verbindprofiel.js (ook PLVerbind.bewaar uit de echte bron), vier
   mutaties, blok 5-proef. PIDLANE-VERBINDPROFIEL.md §10 herzien.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Telemetrie telt alleen mee als de telefoon vast zit (#418)
 ═══════════════════════════════════════════════════════════

 - PLTelemetrie.houder(): vast = genuld, binnen 15° van de nulstand, wiebel
   buiten de gierrichting ≤ 8°/s (als vector gefilterd), en dat 5 s lang.
 - Niet vast: geen updPID, dus niets in pidVals/pidHist, rapport, AI,
   bevindingen, delen of rijsituatie; ook geen rijrichting leren. Alleen
   applyG, met de tegel en Slim visueel als `los` (heel dof, met de reden).
 - Zonder Nulstellen telt telemetrie dus nooit mee. De stale-watchdog slaat
   een losse tegel over.
 - test-telemetrie.js, test-visprofiel.js, bproef-telemetrie.js, vijf
   mutaties, blok 5-proef en CAMPAGNE-stap 4C. Handleiding bijgewerkt.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Beheerdersdemo: als admin rekent de AI echt (#409)
 ═══════════════════════════════════════════════════════════

 - PLDemo.volledig(): demo én ingelogd als admin. Dan geeft apiFetch geen
   voorbeeldrapport maar vraagt de echte AI, laat plFetch /v1/messages door
   (netBesluit met beheer) en slaat plBewaarBestand echt op.
 - Blijft dicht, ook voor de beheerder: referentiemetingen, de applog,
   tegoed inwisselen, schrijven op het klantplatform en de opslag op het
   toestel. Een demo zonder login is nooit volledig.
 - Melding bij de start; test-demozandbak.js, zeven mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Diesel: eigen sensoren in de weergaven van Slim visueel (#393)
 ═══════════════════════════════════════════════════════════

 - Een plek in PLVisProfiel kan diesel:{…} dragen; op een diesel komen die
   velden in de plaats (plekkenVan, indeling(id, mag, motor)).
 - Emissie: roetfilter (drukverschil, temperatuur, regeneratie), NOx, AdBlue
   en EGR in plaats van lambda, trims en O₂ na de kat. Motor: laaddruk,
   injectie, gaspedaal, toerenring tot 6000. Verbruik: laaddruk in plaats van
   luchtmassa. Temperatuur: uitlaatgas in plaats van katalysator.
 - Full function test oordeelt op de dieselplekken.
 - test-visprofiel.js, test-functietest.js, vijf mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Slim visueel: accu blijft staan, auto i.p.v. VIN, donker emissiescherm, één telemetriescherm; privacy en releasetekst 3.2
 ═══════════════════════════════════════════════════════════

 - Acculampje: een oude spanning (0142 wordt traag gevraagd) maakte het
   lampje leeg tot de volgende meting. Nu blijft het staan, dof als de
   waarde oud is; pas na een minuut zonder antwoord weg (accuGetal).
 - Rechtsboven: showVtag() bewaart nooit een VIN als naam; updateVehicleCard
   gaf de VIN als eerste mee (tooltip voertuigchip, ingeklapte voertuigkop).
 - Emissiescherm (lambda, stijl licht) is donker in plaats van wit.
 - Telemetrie: horizon, G-cirkel en de auto van opzij en achteren op één
   scherm (profiel telemetrie); een oude keuze tel-* komt daar vanzelf uit.
 - Privacy: telefoonsensoren, Bluetooth aanzetten en de demo in
   privacy.html, het privacyscherm, de handleiding en PLAY-INZENDING §3/§11.
   Akkoordteksten ongewijzigd: de referentiedata verandert niet.
 - Releasetekst 3.2 in PLAY-INZENDING §14; §16b met de nieuwe toestelpunten.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — G-cirkel: zij-G volgt het gevoel, piekballetje van 3 s (#407)
 ═══════════════════════════════════════════════════════════

 - Rechts sturen zet de stip links: waar je lijf heen gaat. TL04 meet nog
   steeds de kracht op de auto; alleen de tekening (gPunt) spiegelt.
 - Een ring blijft 3 s op de grootste gecombineerde uitslag staan, en valt
   daarna terug. Nulstellen wist hem (event pl:telemetrie-genuld).
 - test-visprofiel.js, vier mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Berekende PIDs houden hun bronnen (#392)
 ═══════════════════════════════════════════════════════════

 - bronnenErbij() zet een ontbrekende bron opnieuw aan, hoogstens eens per
   5 s, in plaats van één keer per sessie. Een weigering van de poort komt
   één keer per verbinding in het log.
 - Gekozen maar niet te berekenen op deze auto: het log zegt welke bron de
   auto niet meldt, in plaats van een tegel die zonder uitleg leeg blijft.
 - test-berekendbronnen.js, vier mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 03-10-2026 — Verbindprofiel: elke auto ingemeten (#388, PR #390; bijgeschreven 06-10, #391)
 ═══════════════════════════════════════════════════════════

 - Koude poort (PLVerbind.koudePoort): direct na ATSP<id> en vóór het VIN
   gemeten ATST (2× de op één na traagste rondrit, 0x0C…0xFF) en
   startgroep, in plaats van 400 ms en groep 3 voor iedereen.
 - Weigerboekhouding: een door de ELM-poort geweigerd verzoek telt niet
   meer als lege batch.
 - Geheugen: de ATST per VIN in het voertuigprofiel (veld verbind), alleen
   omhoog. Zie #414: dat werkt als een ratel.
 - Kennisbank in D1: tabel verbindprofielen via /verbind/profiel, onder het
   VIN-pseudoniem; toestemmingstekst bijgewerkt (AKKOORD_TEKST_SINDS 03-10).
 - Handleiding: "Verbinding inmeten…" uitgelegd in Verbinden met de auto.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Koopcheck laat het kenteken van je eigen auto staan (#331)
 ═══════════════════════════════════════════════════════════

 - koopRdwLookup() schrijft niet meer in pl_kenteken. Het rapport leest het
   gecheckte kenteken uit _koopRdwData._kent, de terugroepcheck uit het
   event pl:kenteken-geladen.
 - test-koopcheck-kenteken.js, één mutatie, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Bluetooth uit: meteen een melding, geen anderhalve minuut scannen (#359)
 ═══════════════════════════════════════════════════════════

 - Vóór de keten (alleen in de app): staat Bluetooth uit, dan vraagt Android
   om aanzetten (BLE requestEnable, anders SPP enable). Blijft hij uit, dan
   start de keten niet en zegt de melding "Bluetooth staat uit".
 - In de keten: een "Bluetooth is disabled" stopt hem, zonder BLE-scan en
   zonder tweede ronde. De SPP-scan leest die fout niet meer als
   "geen adapter gevonden".
 - Is de stand niet te lezen, dan loopt de keten zoals altijd.
 - test-btuit.js, zes mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 06-10-2026 — Demo stuurt geen logregels meer; geen 401-lus zonder sessie (#360)
 ═══════════════════════════════════════════════════════════

 - logToSheets() schrijft in de demo niets meer; de demopoort weigert
   /airtable/log ook. Tot nu gingen demoregels met Demo=true naar D1.
 - flushAirtable() verstuurt niet zonder sessie, en na een 401 niet opnieuw
   met hetzelfde token. De buffer (max 200) gaat mee met de volgende sessie.
 - Een demoweigering gooit de batch weg in plaats van hem te bewaren.
 - test-livelog.js, test-demoopslag.js, test-demozandbak.js, vijf mutaties.
 06-10-2026 — Versie 3.2.0 voor de openbare release
 ═══════════════════════════════════════════════════════════

 - Gesloten test geslaagd (#408). APP_VERSION en package.json naar 3.2.0;
   PLAY-INZENDING.md §16 bevestigt 3.2.0, de mutatie in plmutate.sh schuift
   mee naar 3.3.0.
 - Eigen PIDs krijgen een standaardbereik (#370), van branch
   ccr-8e6efa44 meegenomen en bijgesteld naar het issue: bandtemperatuur
   rood vanaf 65 op een balk tot 80 °C (nieuw veld balkVol, gelezen door
   slimTempSchaal), bandenspanning 0…4 bar met rood onder 1,5 en vanaf 3,5,
   motorolietemperatuur als 015C.

 ═══════════════════════════════════════════════════════════
 05-10-2026 — Nieuwe sensorgroep Telemetrie: helling en kanteling van de telefoon
 ═══════════════════════════════════════════════════════════

 - Nieuw pidlane-telemetrie.js (PLTelemetrie): TL01 helling en TL02
   kanteling uit de oriëntatiesensor van het toestel, in graden.
 - Knop Nulstellen in de groepsbalk: auto stil op vlakke grond, de huidige
   stand wordt 0°. Zonder nulstand de ruwe hoek van de telefoon.
 - Alleen in de keuzelijst als het toestel oriëntatie meldt.
 - Gaat nooit de bus op: pollus slaat TL over, sendCmd weigert en telt.
 - test-telemetrie.js, bproef-telemetrie.js, zes mutaties, blok 5-proef.

 ═══════════════════════════════════════════════════════════
 05-10-2026 — Full survey wordt Full function test: één cijfer 1–10
 ═══════════════════════════════════════════════════════════

 - Nieuw pidlane-functietest.js (PLFunctieTest, puur): oordeel over
   verbinding (fouten, tempo, spreiding, vertraagt de ECU onder belasting),
   basisgegevens (VIN, CALID, readiness, accuspanning, brandstof ECU tegen
   RDW), PID-dekking, weergaven en afwijkende antwoorden.
 - Per brandstof welke weergave van Slim visueel bruikbaar is: diesel
   zonder 015E → Verbruik ongeschikt, diesel → Emissie ongeschikt, één
   temperatuursensor → Temperatuur ongeschikt.
 - Per PID de categorie en de weergaven; configuratie tegen de meting
   (strategie, groepsgrootte per PID-tijd, ATST, vast protocol, adapter).
 - Batchtrap meet nu ook de tijd. Cijfer in survey-JSON (functietest).
 - test-functietest.js (23 toetsen, tegenproeven), blok 5-proef.

 ═══════════════════════════════════════════════════════════
 04-10-2026 — Rit-monitor: geen meldingen meer bij schakelen, 👎 Klopt niet (#400)
 ═══════════════════════════════════════════════════════════

 - Schakelen wordt herkend over vier metingen in plaats van één buurpaar,
   toerental en snelheid worden op tijd gekoppeld, en de aandrijflijn-tests
   en de bevroren-waarde-watcher zwijgen 8 s na een schakelmoment
   (eigen verhouding of PLGear).
 - Bevroren: referentie 200 rpm én 8% (was 40 rpm), niet bij gas los.
 - Laadspanning laag pas onder 12,7 V over 30 s (slimme dynamo); koelwater
   pas boven 112 °C gedurende 20 s, of meteen boven 118 °C. PIEK-limiet
   laadspanning 4 V/s. Trim niet bij brandstofafsluiting of vol gas;
   thermostaat pas na 8 min echt rijden.
 - TEST:ECT_HOOG en TEST:LAADSPANNING tellen nu als ernstig in het scherm.
 - Bij elke melding 👎 Klopt niet met een reden; bewaard aan de melding,
   lokaal (pl_mon_feedback) en in de logtabel (Type melding_feedback).
 - test-watcherschakel.js (25 toetsen, rood op de oude code), tien
   mutaties, blok 5-proef #400.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Logarchief: oude logregels per rit samengevat, dan gewist
 ═══════════════════════════════════════════════════════════

 - Nieuwe tabel log_archief: per rit (of per dag zonder rit) één rij met
   tijdvak, aantallen, soorten, issues, versie/adapter en de fouten en
   LET OP's ontdubbeld met hun aantal. Daarna gaan de ruwe regels weg, in
   dezelfde transactie. Uitkomsten blijven staan; geen e-mail of VIN.
 - beheer.html → Database → 📦 Logarchief: proefdraaien, dan archiveren
   (standaard ouder dan 7 dagen), en het archief bekijken. Een gearchiveerde
   rit openen toont zijn samenvatting.
 - De nachtronde doet hetzelfde zodra LOG_BEWAARDAGEN in het dashboard staat.
 - test-logarchief.js (32 toetsen, echte SQLite), deel 7b van
   bproef-beheerpagina.js, zeven mutaties.
 02-10-2026 — UI-ronde uit het gebruik: rustiger, en vijf weergaven
 ═══════════════════════════════════════════════════════════

 - Slim visueel: vijf weergaven met een knop Volgende boven de meter —
   basis (ongewijzigd), temperatuur (glas), emissie (licht), verbruik
   (digitaal), motor (neon). Nieuw: pidlane-visprofiel.js, test-visprofiel.js.
 - Bevindingen: per bevinding verbergen met ✕ of een dubbeltik, ook in Slim
   visueel; terughalen in "bekijk alles". De AI krijgt ze gewoon mee.
 - Instellingen: garagemodus, Check na verbinden en Uitleg bij knoppen staan
   standaard uit; Check na verbinden gaat na één keer vanzelf weer uit.
 - Live: de deel-chip staat in de topbalk; de aandrijfregel ("Rijdt op
   motor") is een rustige regel met stipje en icoon in plaats van een oranje
   blok; vier actieknoppen twee bij twee; snelkoppelingen onder de meter op
   één regel.
 - Statusmenu: Auto-dossier, Adapter (OBD), AI-uitleg en Achtergrond, elk met
   een regel uitleg en de stand van nu.
 - Diagnose delen: eerst kiezen hoe (code, QR, link, plakcode), dan staat
   alleen die manier in beeld.
 - Verbindingsvenster: alle knoppen in één vak onderaan dat blijft plakken.
 - Admin-menu: de acht SPP-proeven onder één regel SPP-controle.
 - Startscherm: de vier tegels hebben hun achtergrondbeelden terug.
 - Verbindscherm en loginpagina rustiger: één hoofdknop, kleiner logo; de
   login is een glazen kaart in plaats van de overvolle cirkel.
 - Sensorkeuze: voertuigblok ingeklapt met de autonaam in de kop, doelen als
   chips die bij de motorsoort passen, een teller die waarschuwt bij te veel.
 - Blok 5: twee proeven (rondgang van de weergaven, de zeef van verbergen).

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Vóór de productierelease: demo, e-mailadres, verwijderen
 ═══════════════════════════════════════════════════════════

 - Demo-zandbak: pl_tok en pl_uitloggen gaan door de laag. Uitloggen tijdens
   de demo wiste het sessietoken alleen in de laag; plDemoStop() gooide die
   weg, en bij de volgende start was je vanzelf weer ingelogd.
 - Geen e-mailadres meer naar de server: Tester (veldlab) en User (logregels)
   zijn leeg voor een klant, en een adres in de tekst wordt "[e-mail]".
   Beheerder- en testernamen zonder @ blijven staan.
 - Account verwijderen: de nachtelijke opruimer wist ook de logregels en
   veldlabrecords met het e-mailadres van die klant (klantSporenWissen),
   vóór het klantrecord.
 - privacy.html noemt de technische logregels en waar het account staat; de
   zin "je e-mailadres staat niet in die database" klopte sinds #381 niet.
 - PLAY-INZENDING.md: de reviewnotitie (§7) beschrijft de demo zoals hij is
   (voorbeeldrapport, knopnaam na inloggen), Diagnostics staat in Data safety
   (§11), §12 en §16c bijgewerkt.
 - Blok 5: twee proeven (doorlaatlijst van de zandbak, geen e-mailadres in
   een veldlabrecord).

 ═══════════════════════════════════════════════════════════
 01-10-2026 — De meetrit: elke rit-vraag een getal (testrun 8.7)
 ═══════════════════════════════════════════════════════════

 - #337: een berekende PID rekent alleen nog met bronnen die hoogstens 1 s
   uit elkaar liggen (SAMEN_MS); anders slaat hij die tik over en telt dat.
   Verbruik nu (CA03) klemt op het bereik van zijn tegel (50), niet op 99.
 - #338: Slim visueel oordeelt over het tempo van het pedaal alleen over
   de laatste minuut onafgebroken rijden met de meter in beeld; stilstand,
   achtergrond, beeld-in-beeld en een buspauze beginnen het venster opnieuw.
   Elke herbouw krijgt een reden (openen, selectie, testrun, indeling,
   scherm); de knipperproef telt alleen indeling en scherm.
 - App-maten voor de meetopdracht (witte lijst in pidlane-opdracht.js):
   adapter-* (#302), groep-a/b/c-* (#333, de groepsproef legt nu zelf vast
   of hij koud, warm of rijdend liep), berekend-* (#337), visueel-* (#338),
   check-door-* (#376).
 - Beheer: een app-maat in een opdracht staat er niet meer als "undefined —
   staat niet in sensoren".
 - Blok 5: één proef dat elke app-maat in de draaiende app een getal of
   null geeft. CAMPAGNE beschrijft de meetrit.
 - Tests: test-berekend, test-visueel, test-adapterpaneel, test-foutcodes en
   test-opdrachtappmaat uitgebreid; 16 mutaties erbij.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Na #381: namen opgeruimd
 ═══════════════════════════════════════════════════════════

 - Functies in de Worker die nog naar Airtable heetten, hebben een naam die
   zegt wat ze doen. De routes /airtable/… blijven: oudere APK's kennen ze.
 - Het saldo blijft via het slot lopen; afboeken in één SQL-bewerking levert
   geen extra veiligheid op (uitleg in het archief).

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Alles uit Airtable naar Cloudflare D1 (#327)
 ═══════════════════════════════════════════════════════════

 - Gebruikers, Klanten (met saldo), activatiecodes, het kasboek, de
   veldlab-sessies en de referentiewaarden staan nu in D1. Elke tabel zet
   zichzelf bij de eerste aanroep één keer over uit Airtable; daarna leest
   de Worker Airtable niet meer. Wijzigen gaat via beheer.html.
 - Eén laag in worker.js (D1_TABELLEN, d1Tabel, atZoek/atPatch/…) met
   records in dezelfde vorm als Airtable en de oude rec-id's.
 - Weg, omdat ze er alleen waren om Airtable-calls te sparen: het onthouden
   van de gebruikerstabel (28-09) en van de accountstatus bij stand (vanochtend,
   PR #380). Blokkeren is weer meteen dicht.
 - Een uitgevinkte gebruiker (Active uit) komt er nu echt niet meer in; bij
   Airtable kwam een uitgevinkt vakje nooit als false terug.
 - De Airtable-motor van /admin/tabel en formuleTekst() zijn weg: elke
   zoekterm gaat als gebonden parameter mee.
 - Tests: test-d1laag.js, test-veldlabroute.js (nieuw); test-inlogcache,
   test-klantstatus, test-adminbron en test-formule-escape herschreven op de
   echte laag (pltest-d1.js). Mutaties bijgewerkt.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Minder Airtable-calls: AppConfig in D1, accountstatus onthouden (#327)
 ═══════════════════════════════════════════════════════════

 - De werkruimte stond op dag 1 van de maand al op 139 van de 1.000 calls.
   De vaste posten waren /api/config bij elke opstart en de klantcontrole
   bij elke verversing van Mijn voertuigen, niet de AI (één analyse per week).
 - AppConfig staat nu in D1. De Worker zet de Airtable-tabel één keer zelf
   over; daarna leest hij hem niet meer. Wijzigen gaat via beheer, niet
   meer in Airtable. test-appconfig.js, vijf mutaties.
 - De accountstatus bij "stand" wordt vijf minuten onthouden. Blokkeren via
   beheer werkt meteen; direct in Airtable binnen vijf minuten. Verwijderd
   blijft meteen dicht. test-klantstatus.js, drie mutaties.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — BT-logvenster begrensd: logregels worden niet meer duurder (#302)
 ═══════════════════════════════════════════════════════════

 - btDiag() kapte de array af op 1400 regels, maar het element #btLog
   groeide met elke regel mee en werd nooit ingekort. Gemeten in Chromium:
   0,3 ms per regel bij 1.000 regels, 10 ms bij 31.000 — tien minuten
   pollen. Nu houdt het venster de laatste 300 (BTLOG_DOM); per regel
   blijft het ~0,25 ms. test-btlogdom.js, blok 5, twee mutaties.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — SPP: geen opruimread meer vóór elk commando
 ═══════════════════════════════════════════════════════════

 - In eventstand ging er vóór elk commando een read() over de brug om een
   half antwoord weg te halen. In ~900 verzoeken vond hij nooit iets, en
   tussen twee verzoeken zat 70–100 ms bij een adapter van 27–34 ms.
 - Nu alleen na een onnette ronde: een time-out, een mislukte write of een
   antwoord waar niemand op wachtte. pl_spp_flush = 1 zet de oude stand
   terug om het verschil te meten. test-sppevents.js, blok 5, twee mutaties.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Check na verbinden: niets gevonden → vanzelf naar Live
 ═══════════════════════════════════════════════════════════

 - Na het verbinden bleef Check mijn auto staan, ook bij "Alles in orde";
   de klant landde op de keuringsstatus (#376).
 - Opende de check vanzelf en is de uitlezing schoon (alles gelezen, geen
   codes, geen motorlampje), dan loopt een balk 5 s leeg en gaat de app
   naar Live in Slim visueel. Zelftests die niet klaar zijn houden dat
   niet tegen. "Nu naar Live", "Blijf hier", of een tik in het venster.
 - Niet bij codes, niet in de garagemodus, niet als je zelf op de knop
   tikte. test-foutcodes.js, bproef-foutcodes.js, blok 5 en drie mutaties.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — Startscherm: vaste achtergrond in plaats van animatie
 ═══════════════════════════════════════════════════════════

 - De achtergrond van het startscherm bewoog eindeloos (ademende gloed,
   lopende hartslag, sweepende naald, twee drop-shadow-filters). Op de
   telefoon hertekende dat het scherm bij elk beeldje; RenderThread en
   GPU-draad stonden bovenaan in de draadmeting (#302).
 - Nu een vast plaatje in dezelfde beeldtaal: pidlane-start-achtergrond-
   staand.svg voor de telefoon, pidlane-start-achtergrond.svg liggend.
 - bproef-navigatie.js: geen eindeloze animatie in het startscherm, met
   een mutatie in plmutate.sh.
 01-10-2026 — Live: Overzicht vervangt Trends, Getallen en Puntjes
 ═══════════════════════════════════════════════════════════

 - Eén weergave Overzicht: elke sensor als getal met een gekleurd puntje,
   en hoogstens vier trendlijnen. Met 📈 op een tegel zet je er zelf een
   vast; de vrije plekken krijgen de sensoren die het meest bewegen.
 - Trendlijnen worden gebundeld getekend, hoogstens vier keer per seconde
   en alleen als ze in beeld zijn (ook in Slim). In Trends hertekende elke
   meetwaarde een lijn; op de telefoon liep de responstijd daarop in tien
   minuten op van 43 naar 120 ms (#302).
 - Een opgeslagen voorkeur Trends/Getallen/Puntjes (toestel of account)
   wordt vanzelf Overzicht. worker.js accepteert 'overzicht' (KP_VOORKEUR).
 - Tests: test-overzicht.js (nieuw), test-slimmeweergave.js,
   test-verbergen.js, drie browserproeven, vier mutaties, blok 5.
 30-09-2026 — Banden en olie (eigen PIDs) krijgen een schaal
 ═══════════════════════════════════════════════════════════

 - Een eigen PID zonder bereik stond op −1e9…1e9. In Slim werd de balk
   dan gearceerd ("grove schaal") en bleef hij leeg.
 - Bandtemperatuur: schaal tot 80 °C, oranje vanaf 65, rood bij 80.
 - Bandenspanning: schaal 0–3,5 bar (of het equivalent in psi of kPa),
   zonder vaste grens — het oordeel blijft de vergelijking van de vier
   banden. Kleine schommelingen tellen daardoor niet meer als "beweegt".
 - Motorolietemperatuur: dezelfde schaal en grenzen als de standaard-PID
   015C (tot 150 °C, oranje vanaf 130).
 - Een zelf ingevuld bereik gaat voor; de grenzen blijven dan gelden.
 - Proef in blok 5.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Slim visueel: balkjes, een acculampje en een autootje (#371)
 ═══════════════════════════════════════════════════════════

 - Onder de snelheid staan nu drie rijen onder elkaar: koelwater,
   gaspedaal en brandstof, elk met een icoon, een liggend balkje en het
   getal erachter. Groen als het goed is, blauw bij een koude motor,
   oranje en rood bij de grens; het pedaal vult blauw.
 - De accu staat rechtsboven als lampje, net als de motor links: icoon,
   spanning en een balkje. Op een hybride twee accu's in één lampje — de
   aandrijfaccu met zijn percentage en het 12V-net met zijn spanning.
 - De onderboog is alleen nog olie of laaddruk. Heeft de auto geen van
   beide, dan is er geen onderboog en is de meter zo hoog als de cirkel.
 - Het bandenlampje rechtsonder is het autootje uit het bandenvenster in
   het klein: vier groene wielen als alles goed is, per wiel oranje of rood.
 - Onder Slim visueel staan Opnemen en Bewaken niet meer: de waakronde en
   de bulk-recorder staan al in het vak onder de meter. In de andere
   weergaven blijven ze staan.
 - Proef in blok 5: de rijen, het acculampje (ook dubbel) en het scherm.

 ═══════════════════════════════════════════════════════════
 01-10-2026 — De SPP-proefkaart valt niet meer achter de knoppenbalk
 ═══════════════════════════════════════════════════════════

 - De uitslag van "🧵 SPP: draden meten" stond met bottom:12px tegen de
   onderrand; de regel met de drukste draden viel achter de Android-
   knoppenbalk (#302). Nu met dezelfde ondergrens als de rest (--pl-sab).
 - De kaart staat in bproef-schermranden.js, met een mutatie in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Uitleg bij knoppen: een glazen i in plaats van een oranje !
 ═══════════════════════════════════════════════════════════

 - Het kleine oranje uitroepteken op knoppen is een doorzichtig glazen
   rondje met een schuine i geworden (gekozen uit vijf voorbeelden).
   Op donkere en gekleurde knoppen wit glas, in het lichte thema donker
   getint glas.
 - Het menu-item heet nu "ⓘ Uitleg bij knoppen"; de handleiding spreekt
   van i-rondjes in plaats van uitroeptekens.
 - Proef in blok 5: elk rondje draagt een kleine i met glans.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — De meetopdracht van #319 meet beeld-in-beeld zelf
 ═══════════════════════════════════════════════════════════

 - De opdracht "Meet de app door in beeld-in-beeld?" wachtte op een stap
   "PiP 2 min aan" die niets in de app zet. Vier ritten met beeld-in-beeld
   bleven daardoor op "nog niet" staan, terwijl de meting doorliep.
 - Twee nieuwe app-maten uit PLPip: pip-langst-s (langste periode klein met
   een verbonden auto) en pip-gat-s (langste stilte daarin). De opdracht in
   D1 gaat daarop over zodra dit live staat.
 - Tests: test-pip.js deel 8, test-opdrachtappmaat.js deel 2 en 4, twee
   mutaties in plmutate.sh en een proef in blok 5.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Bugmelding stuurt het VIN-pseudoniem
 ═══════════════════════════════════════════════════════════

 - Een bugmelding (🐞 Meld een bug) stuurde het chassisnummer
   ruw mee naar de logtabel, en het venster toonde het volledige nummer
   bij "Automatisch meegestuurd". Nu gaat er hetzelfde WMI:pseudoniem
   mee als in de logkolom, en het venster toont precies dat.
 - De e-mailknop in dat venster stuurde nooit een chassisnummer mee; dat
   blijft zo.
 - Nieuwe test: test-bugmelding-vin.js, met twee mutaties in plmutate.sh
   en een proef in blok 5.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Een handleiding in de app
 ═══════════════════════════════════════════════════════════

 - Meer → 📘 Handleiding opent een venster met de uitleg van de app:
   beginnen, verbinden, het startscherm, Check mijn auto, Live, delen en
   meekijken, rapporten, het menu Meer, account en privacy. Met een
   zoekveld, een inhoudsopgave en veelgestelde vragen.
 - Op het inlogscherm en in het verbindscherm staat een link ernaartoe:
   wie niet kan inloggen of verbinden, heeft het menu nog niet.
 - Bij elf knoppen staat een klein geel uitroepteken. Een tik erop geeft
   een korte uitleg en drukt de knop zelf niet in. Uit te zetten met
   Meer → ❗ Uitleg bij knoppen.
 - Contact loopt via de bestaande "Meld een bug"; er is geen tweede
   melder bijgekomen.
 - De tekst staat los van de code in pidlane-help-inhoud.js. test-help.js
   wordt rood als een knop met een uitroepteken hernoemd wordt, als een
   menulabel in de tekst niet meer bestaat, of als er een prijs in komt.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Snelle sensoren op hun eigen tempo
 ═══════════════════════════════════════════════════════════

 - De app vroeg de snelle sensoren (toerental, snelheid, gas) minder
   vaak dan beloofd: 5 keer per seconde in plaats van 8. De adapter had
   ruimte over — het adapterpaneel stond op 10 verzoeken/s bij 53% bus
   bezet. De app plant nu elke ronde op het moment dat de eerste sensor
   aan de beurt is, in plaats van op een vaste tik van 100 ms. Met
   dezelfde adapter gaat dat naar ±17 verzoeken/s.
 - Wie de bus even wil (monitor, waakronde) terwijl de app sensoren
   leest, wacht nu tot die ronde klaar is en gaat dan voor. Daarvoor
   sloeg hij zijn beurt over, en met de drukkere bus zou dat bijna
   altijd gebeuren.
 - De snelheidsproef (Admin-menu) oordeelt nu op de responstijd van de
   adapter (doel: binnen 80 ms) in plaats van op 10 verzoeken/s. Het
   aantal verzoeken en de bezetting staan erbij als context: dat tempo
   komt uit de app, niet uit de verbinding.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Wegvegen is geen herstart
 ═══════════════════════════════════════════════════════════

 - Met de meetdienst aan blijft de app na wegvegen bij "recente apps"
   gewoon draaien; alleen het scherm begint opnieuw. Draaiende draden
   van #352 bleven daardoor bestaan, en de snelheidsproef telde het als
   herstart. De app kent nu het proces zelf (pid en starttijd).
 - Nieuwe knop onder Meer → Admin: 🧹 SPP: proces beëindigen. Die sluit
   de verbinding en de meetdienst netjes en stopt dan het proces echt.
 - De draadmeting telde bij de patch-APK één draaiende draad als
   evenveel draaiende als er leesdraden waren; nu per draad.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Live: knoppen onder de meter, bandenlampje rechtsonder
 ═══════════════════════════════════════════════════════════

 - Opnemen, Deel live, Meekijken (en Bewaken in de garagemodus) staan nu
   onder de meter en de tegels, niet meer ertussen.
 - Het bandenlampje van Slim visueel staat rechtsonder in de hoek van de
   meter.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Slim visueel: geen N meer bij optrekken, en alleen een zekere versnelling
 ═══════════════════════════════════════════════════════════

 - Bij optrekken rond 1000 tpm stond er soms N op de meter. N komt er nu
   alleen nog als geen enkele versnelling dit toerental bij deze snelheid
   kan geven, zoals bij uitrollen in z'n vrij.
 - De meter toont alleen een versnelling die zeker is. Twijfelt de app,
   dan staat het PidLane-embleem er.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Na een update niet meer op de knop van de adapter drukken
 ═══════════════════════════════════════════════════════════

 - Een update of herlaad van de app sloot de Bluetooth-verbinding met de
   adapter niet. De OBDLink MX+ neemt maar één verbinding tegelijk aan, en
   weigerde de nieuwe tot je op zijn knop drukte. Vóór elk verbinden vraagt
   de app nu of er nog een verbinding openstaat, en sluit die eerst.
 - Gebeurt dat, dan staat er een regel met 🔌 in het logboek.
 30-09-2026 — Geen ruwe VIN meer in het logboek
 ═══════════════════════════════════════════════════════════

 - "Geen profiel onder pl_vinprof_…" zette de volledige VIN in de BT-log,
   en daarmee in elk gedeeld logboek. Vier meldingen over het
   voertuigprofiel tonen nu alleen de laatste zes tekens.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — Snelheidsproef: stap voor stap zoeken wat de verbinding snel maakt
 ═══════════════════════════════════════════════════════════

 - Nieuw in het Admin-menu: 🚦 Snelheidsproef. Een paneel met zes
   genummerde knoppen die je op volgorde indrukt. Elke stap is één ingreep
   (verse verbinding, andere leesmanier, Bluetooth van de auto uit, adapter
   los en weer vast, app herstarten), met een meting ervoor en erna.
 - Doel: 10 verzoeken per seconde of meer. Na elke stap staat erbij of het
   hielp, en onderaan welke ingreep het was en wat dat betekent.
 - Alles gaat ook als regel naar het logboek.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — De BT-log houdt na een herlaad het begin van déze sessie vast
 ═══════════════════════════════════════════════════════════

 - Na een herlaad bewaarde de BT-log als "begin" de laatste 300 regels van
   de vorige sessie. Verbinden, VIN en de SPP-proef van deze sessie rolden
   er in het midden uit. Die teruggezette regels zijn nu gemerkt en vallen
   bij de eerste afkapping weg; ze staan ook in de spiegel op schijf.
 - De regel "… regels weggelaten (geheugen-cap)" telt nu alles wat er deze
   sessie wegviel, en niet alleen de laatste ronde (die zei altijd ~301).

 ═══════════════════════════════════════════════════════════
 30-09-2026 — De SPP-proef als meetopdracht, en twee schermfouten
 ═══════════════════════════════════════════════════════════

 - De stappen van de SPP-proef (#352) staan niet meer als tekst in de
   testrun. Er is een meetopdracht voor: "Laat een mislukte verbindpoging
   een draad achter?", met drie voorwaarden en twee proeven die de app zelf
   beoordeelt. Een meetopdracht kan daarvoor ook getallen van de app zelf
   opvragen, niet alleen PID's.
 - Rapporten: het rode bolletje en de knoppen vielen op een telefoon met
   grote tekst over de titel. De knoppen staan nu op een eigen regel.
 - Mijn voertuigen → Sensoren: "Dieper zoeken (… werkende codes als
   aanwijzing)" liep buiten de kaart. Kleine knoppen breken nu af.

 ═══════════════════════════════════════════════════════════
 30-09-2026 — De SPP-plugin laat geen draaiende draden meer achter (#352)
 ═══════════════════════════════════════════════════════════

 - De Bluetooth-plugin startte bij elke mislukte verbindpoging toch een
   leesdraad, en die draaide leeg rond tot de app herstartte. Gevolg na
   een herverbinding: alles 10 tot 25 keer trager, telefoon warm, accu
   leeg. De APK-build patcht de plugin nu (plspppatch.js).
 - Meer → Admin heeft zeven SPP-knoppen: draden meten, responstijd meten,
   een mislukte verbinding nabootsen, de volle proef, herverbinden als bij
   een dode socket, patchstatus, en de patch voor de proef aan/uit.
 - Tijdens zo'n proef staat de bus op slot en telt niets als storing. Na
   een proef zonder patch weet het verbindingspaneel dat de sessie
   aangetast is: "herstart de app" in plaats van "opnieuw verbinden", en
   de testrun rekent de oploop niet als #302.

 ═══════════════════════════════════════════════════════════
 29-09-2026 — Nieuw app-icoon: Aurora
 ═══════════════════════════════════════════════════════════

 - Nieuw logo: donker glazen scherm met een hartslag die uitloopt in een
   vonk, op een verloop van groen via cyaan naar violet. Vervangt het oude
   icoon in public/ (PWA, iOS, favicon) en icon-512.png in de wortel.
 - Android: het icoon was klein in de app-lijst, omdat het hele logo met
   zijn eigen donkere vierkant op 64% in de vorm viel. build-apk.yml bouwt
   het adaptieve icoon nu uit drie lagen (icon-voorgrond, icon-achtergrond,
   icon-mono). Het teken vult de veilige zone, en thema-iconen (Android 13+)
   krijgen een eenkleurige versie.

 ═══════════════════════════════════════════════════════════
 29-09-2026 — Herinneringen voor APK en onderhoud, en de lampjesgids
 ═══════════════════════════════════════════════════════════

 - "Herinner me" op de kaart "Niet in de auto?" en bij de kenteken-check:
   een melding op je telefoon 30 dagen en 7 dagen vóór de APK-datum en het
   geplande onderhoud, en op de dag zelf, om 09:00. Ook als de app dicht is
   en na een herstart. Alleen op het toestel, niets via een server
   (pidlane-herinner.js, @capacitor/local-notifications).
 - Werkt pas volledig met een nieuwe APK: de oude schil heeft de
   meldingenplugin niet en toont de herinnering dan in de app.
 - "Lampje brandt?": 25 dashboardlampjes met wat ze betekenen, of je mag
   doorrijden, wat je doet, en wat de adapter erbij kan meten. Zoeken op
   naam of op wat je ziet ("schildpad", "spiraaltje") (pidlane-lampjes.js).
 - privacy.html: een alinea over de herinneringen. build-apk.yml haalt de
   permissie voor exacte alarmen die de plugin meebrengt er weer uit.

 ═══════════════════════════════════════════════════════════
 29-09-2026 — Demo op de schop, en de app zonder adapter
 ═══════════════════════════════════════════════════════════

 - De demo heet in het verbindscherm "Simuleer verbinding — bekijk je
   gegevens". Alles werkt zoals met een adapter, maar er wordt niets bewaard:
   geen instelling, geen rapport in je account, geen rit, geen bestand. Wat de
   demo schrijft, staat in een laag in het geheugen en is weg als hij stopt
   (de zandbak, `PLDemo` in pidlane-demo.js).
 - Geen echte rapporten in de demo: de AI-analyse geeft een voorbeeldrapport
   met de gesimuleerde waarden, kost geen tegoed en verdwijnt bij het stoppen
   uit het rapportenoverzicht.
 - Je eigen auto als demo-auto: de kiezer toont eerst je voertuigen uit Mijn
   voertuigen. Je rapporten, ritten en open punten kun je tijdens de demo
   gewoon bekijken (lezen mag, schrijven niet).
 - Elke demo-auto krijgt de sensoren bij zijn brandstof; een diesel-demo had
   tot nu toe de lambdasondes van een benzine.
 - Een demo zonder login eindigt weer op het loginscherm.
 - Nieuw: "Verder zonder adapter" in het verbindscherm, en op het startscherm
   de kaart "Niet in de auto?": kenteken-check bij het RDW (APK met de dagen
   die nog over zijn, WAM-verzekerd, NAP-oordeel, terugroepacties, import,
   trekgewicht, verbruik en CO2 volgens de typekeuring, emissieklasse),
   "Dit is mijn auto" met de APK-regel op het startscherm, en foutcodes
   opzoeken zonder net en zonder auto (pidlane-zonder.js).
 - Het loginscherm houdt "Try demo — no adapter needed": dat is de tekst die
   de Play-reviewnotitie letterlijk belooft.

 ═══════════════════════════════════════════════════════════
 29-09-2026 — Geen chassisnummer meer in de statusregel
 ═══════════════════════════════════════════════════════════

 - De statusregel rechtsboven toonde na het verbinden het chassisnummer
   (bijv. JMZKF6W7600766507) in plaats van de auto. Het voertuigchipje krijgt
   bij het verbinden eerst de VIN mee, en de nieuwe statusregel nam die
   letterlijk over. Nu staat er merk en model; een VIN komt er niet meer in
   (`sysNaam()`, getoetst in test-nav.js, tegenproef in plmutate.sh).

 ═══════════════════════════════════════════════════════════
 29-09-2026 — De weergavekeuze in Live is terug voor iedereen
 ═══════════════════════════════════════════════════════════

 - Reparatie op de oplevering hieronder: de keuze Trends · Getallen ·
   Puntjes · Slim · Visueel stond alleen nog in de garagemodus. Een klant
   kon vanuit Slim nergens meer heen. Hij staat weer voor iedereen, bovenaan
   Live.
 - Opnemen, Deel live en Meekijken staan eronder op één regel in plaats van
   twee.

 ═══════════════════════════════════════════════════════════
 29-09-2026 — Een nieuw startscherm en een onderbalk
 ═══════════════════════════════════════════════════════════

 Aanleiding: een evaluatie zei dat de klant te veel wegen naar dezelfde
 functies kreeg en dat juist de belangrijke verstopt zaten. Nageteld: 59
 ingangen op tien plekken, vijf wegen naar foutcodes, en de rapporten
 alleen achter ☰. Voorstel en onderzoek: zie PIDLANE-ARCHIEF.md, 29-09-2026.

 - Onderbalk met vier tabs: Mijn auto · Live · Rapporten · Meer. ☰ en 🏠 zijn
   weg; Meer is het oude menu, nu met kopjes (Account, Instellingen, Hulp).
   De balk staat er pas na inloggen of in de demo. Nieuw: pidlane-nav.js.
 - Startscherm: één hoofdknop "Check mijn auto" (foutcodes en keuringsstatus)
   en vier tegels — Er is iets mis, Kopen of verkopen, Rit starten,
   Voorbereiden. Een tegel opent de wizard meteen op zijn eigen vraag.
 - Check mijn auto na het verbinden vanzelf, één keer per sessie (niet in de
   demo, niet bij hervatten, niet op afstand; uit te zetten in Meer).
 - Check mijn auto geeft een stoplicht bovenaan, de codes in één regel per
   stuk en drie vervolgstappen. De volledige uitlezing en het wissen staan
   onder "Alle details voor de monteur".
 - Wizard: nieuwe tak Onderweg (rit-monitor en caravancoach starten meteen);
   caravan staat niet meer ook onder Voorbereiden. Het wizardplan volgt nu de
   functieschakelaars uit beheer.html — voorheen verborg een schakelaar
   alleen de kaart.
 - Garagemodus (Meer → Instellingen): vanzelf aan voor een account dat geen
   klant is. Geeft "Alle functies" (de oude kaarten, onder elkaar), de
   weergavewissel in Live en de regel "Je krijgt" op de kaarten.
 - Live: Opnemen, Deel live en Meekijken staan in het live-scherm zelf;
   "PID-keuze" heet "Sensoren".
 - Rapporten: de lijst staat boven de AI-instellingen; klanten zien een
   knop naar de bewaarde rapporten in Mijn voertuigen.
 - De chip "Systeem" zegt nu in gewone taal wat er is: de autonaam,
   "Niet verbonden", "AI niet bereikbaar" of "Demo".
 - Leesbaarheid: zwakke tekst in het lichte thema donkerder, grijze tekst op
   het startscherm lichter, een minimum tekstgrootte in vensters.
 - beheer.html: tien tabbladen worden vijf groepen; de instellingen heten
   zoals het startscherm (de oude deurlabels klopten niet). Reparatie: een
   tegelsleutel die nooit was opgeslagen toonde beheer als uit, en "Alles
   opslaan" zette hem dan echt uit.
 - Testrun 8.6: blok 5 kijkt of de onderbalk, de check en de vier tegels er
   staan en of elke tegel een wizardtak heeft.

 ═══════════════════════════════════════════════════════════
 29-09-2026 — Rit beëindigen, en motor uit is geen einde van de rit (#341)
 ═══════════════════════════════════════════════════════════

 - Onderin het menu staan "Uitloggen" en "Sluit de app" niet meer. Er staat
   één knop: "Rit beëindigen" als er een rit loopt, anders "Afsluiten". Het
   venster toont de rit (km, duur, verbruik, koelwater, accu, foutcodes,
   pauzes) en laat je hem een naam geven, met de labels en het voorstel uit
   Mijn voertuigen. Daarna kies je: verbonden blijven, verbinding verbreken of
   de app sluiten (alleen in de APK), met uitloggen als vinkje. Loopt er nog
   een caravanrit of rit-analyse, dan moet die eerst af.
 - De rit eindigt niet meer als de verbinding wegvalt, en niet meer na drie
   minuten stil. Motor uit, even tanken of de app dichtdoen is een pauze; rijd
   je binnen vijftien minuten verder, dan is het dezelfde rit. De eindtijd is
   het moment dat de auto stilviel, niet het moment dat de app dat zeker wist.
 - De naam uit "Rit beëindigen" gaat mee bij het opslaan (worker.js:
   `rit_opslaan` bewaart `label`).
 - Verbinding verbreken geeft de bus eerst vrij met ATPC (Protocol Close),
   vóór de socket dichtgaat. Nooit langer dan anderhalve seconde.
 - Na "App sluiten" verbindt de app de volgende keer weer vanzelf, als dat aan
   stond. Verbreken in de app blijft betekenen: niet vanzelf herverbinden.
 - Reparatie: verbreken sloot een Web Serial-poort (desktop) niet. De volgende
   verbinding gaf dan "The port is already open".
 - Testrun 8.5: blok 5 zegt of een stop onderweg één rit met een pauze bleef.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — De verbinding blijft snel over een hele rit (#302)
 ═══════════════════════════════════════════════════════════

 - Groepsverzoeken krijgen het antwoordcijfer uit de ELM327-datasheet mee
   ('010C0D112'). De adapter geeft dan de prompt zodra alle frames binnen
   zijn, in plaats van zijn geleerde wachttijd uit te zitten. Die wachttijd
   leerde hij van de traagste module, tot 400 ms, en daardoor liep de
   responstijd in een sessie op van 77 naar 270 ms.
 - Het cijfer wordt per verzoek geleerd (drie keer hetzelfde aantal frames),
   niet berekend, zodat een tweede ECU die meeantwoordt niet wordt afgekapt.
   Elke 200e keer gaat het verzoek zonder cijfer, om bij te leren en om het
   verschil te meten. Ontbreekt er met cijfer een PID, dan gaat het cijfer
   voor dat verzoek vijf minuten uit.
 - Een SPP-antwoord komt nu binnen via het onRead-event van de plugin, zodra
   de prompt er is. Tot nu toe keek de app elke 50 ms in de buffer, en kostte
   elk commando daardoor minstens 50 ms. Valt de plugin drie keer op rij stil,
   of weigert hij de events, dan gaat de app terug naar pollen en staat dat in
   het BT-log. `pl_spp_poll = 1` in localStorage dwingt pollen af.
 - Testrun 8.4: blok 5 zegt hoeveel sneller groepsverzoeken met cijfer waren,
   of de antwoorden per event binnenkwamen, en de #302-proef meet 010C met en
   zonder cijfer.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Terug sluit ook een venster met een knop "Sluiten"
 ═══════════════════════════════════════════════════════════

 - De Android-terugknop sluit nu ook vensters die geen ✕ hebben maar een knop
   "Sluiten": het Run-venster, het logboek, Mijn tokens, de privacyuitleg en
   zeven andere. Het Run-venster bleef tot nu toe staan terwijl het scherm
   eronder wisselde.
 - De testrunproef voor de terugknop zet het testrunpaneel even opzij. Anders
   opende het waakvenster eronder en stond de proef altijd op FOUT
   (testrun 8.3).

 ═══════════════════════════════════════════════════════════
 28-09-2026 — De groepsproef als meetopdracht (#333)
 ═══════════════════════════════════════════════════════════

 - Een groepsproef die helemaal doorloopt zet de markering "groepsproef
   klaar". Een afgebroken proef zet niets.
 - De meetopdracht "Helpen 4 tot 6 PIDs per verzoek?" (in D1) wacht op die
   stap. Zonder gedraaide proef blijft hij op "nog niet", ook als de rest
   klopt. Daarnaast vraagt hij het advies op van A, B en C.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Groepsproef: helpen 4–6 PIDs per verzoek? (#333) — testrun 8.3
 ═══════════════════════════════════════════════════════════

 - Verbindingspaneel → "📦 Start de groepsproef": meet groep 1 t/m 6 en
   weer terug op deze auto en adapter (± 2 minuten, de bus vast). Per groep:
   metingen per seconde, responstijd, verloren en lege antwoorden, herhaalde
   frames, met een advies erbij. Elke stap gaat naar de logtabel
   (RecordType groepsproef).
 - ✋ Handmatig: PIDs per verzoek nu 1 t/m 6. De automaat blijft op
   hoogstens 3; terug naar de automaat zet de groep weer op 3.
 - Een groepsantwoord waarin een sensor ontbreekt die kort daarvoor nog
   antwoordde, telt niet meer als geslaagd. Gebeurt dat bij 4 van de laatste
   20 verzoeken, dan maakt de automaat de groep kleiner (niet onder de 2) en
   zegt hij waarom.
 - Campagne: de groepsproef drie keer per rit (stil koud, stil warm, rijdend
   met bijrijder). Blok 5 zet de uitslag in het verslag.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Een demo-auto laat niets meer achter
 ═══════════════════════════════════════════════════════════

 - Demo-foutcodes, AI-rapporten en waakrondes komen niet meer bij je echte
   voertuig in Mijn voertuigen terecht, en het voertuigoverzicht toont in
   demo niet meer het dossier van je echte auto.
 - Een demo bewaart geen sessie in het voertuigdossier, geen profiel per auto,
   geen roetfilterteller, geen diagnosecache, geen versnellingen en geen
   sensorselectie voor hervatten.
 - Een kentekendemo schrijft dat kenteken niet meer als jouw kenteken weg, en
   leest het dossier van je eigen auto niet meer in.
 - Na het stoppen van de demo is de demo-auto weg; een echte auto zonder VIN
   gaat niet meer door als de demo-auto.
 - Logregels uit een demo gaan als "demo" de logtabel in, zonder merk,
   bouwjaar of VIN.
 - De bulk-recorder neemt geen demo op.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Tegoed uit voor een klant met Ontwikkelaar aan
 ═══════════════════════════════════════════════════════════

 - Beheer → Klanten: bij een klant met Ontwikkelaar aan staat nu de knop
   "Tegoed uit". AI kost die klant dan geen tokens; de kosten komen bij de
   beheerder, zonder kasboekregel. Zo werk je met één klantaccount met alle
   klantopties (Mijn voertuigen, account, voorkeuren) én de ontwikkeltools,
   zonder te betalen.
 - Ontwikkelaar uitzetten zet het tegoed vanzelf weer aan. Een geblokkeerd
   account krijgt ook met Tegoed uit geen AI.
 - Airtable: nieuw selectievakje TegoedUit in de tabel Klanten.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Inloggen leest de gebruikerstabel niet meer elke keer uit Airtable (#327)
 ═══════════════════════════════════════════════════════════

 - De Worker onthoudt de Users-tabel vijf minuten. De Airtable-werkruimte
   zat op 2.525 van de 1.000 calls per maand, en elke login was er één.
 - Een net gewijzigd wachtwoord of een nieuwe gebruiker werkt meteen: een
   mislukte login leest de tabel één keer vers. Uitzetten via Beheer →
   Gebruikers werkt ook meteen. Alleen wie rechtstreeks in Airtable op
   Active=uit gaat, kan nog hoogstens vijf minuten inloggen.
 - Dit is de kleinste stap uit #327; de AI-afboeking (tot drie calls per
   aanvraag) en het beheerpaneel staan daar nog open.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Sensoren blijven na een herstart, dieper zoeken, ontwikkelaar, VIN als master
 ═══════════════════════════════════════════════════════════

 - Je eigen sensoren (banden, olie) en de berekende staan na een herstart
   van de app weer aan, bovenop de standaardset. Ze werden te vroeg
   toegepast en daarna nooit opnieuw geprobeerd.
 - Sensoren → Codes voor dit model: "Dieper zoeken" geeft de AI de codes
   mee die bij jou werken en zoekt verwante codes; de "Buurscan" vraagt op
   de auto elke code rond een werkende code één keer op (alleen lezen,
   met een stopknop) en toont wat antwoordt.
 - Beheer → Klanten → "Ontwikkelaar aan": een klant krijgt de
   ontwikkeltools (testrun, bulk-recorder, survey, test-scenario) en blijft
   klant. Beheer en andere klanten blijven dicht.
 - Twee accounts met dezelfde auto delen de techniek (merk, model, motor,
   versnellingen, eigen sensoren, het geleerde versnellingsmodel); ritten,
   km-stand, notities en kenteken blijven van jezelf. Het akkoord van Mijn
   voertuigen noemt dat; iedereen bevestigt één keer opnieuw.
 - Versnellingsindicator: het venster springt niet meer naar boven;
   "In welke versnelling zit je nu?" staat altijd in beeld en elke tik
   telt mee; alle tikken samen bepalen de nummering. In Slim visueel staat
   de versnelling niet meer ook in de topbalk.
 - Slim visueel: de staafjes staan aan de binnenkant van koelwater en
   brandstof; de meter knippert niet meer bij een korte hapering, en de
   banden worden niet meer allemaal tegelijk gevraagd.
 - Opslaan (#326): elk bestand krijgt datum en tijd in de naam; lukt het
   schrijven in Documenten niet, dan zegt de app eerst waarom.

 ═══════════════════════════════════════════════════════════
 28-09-2026 — Banden: venster, bar of psi, elke minuut
 ═══════════════════════════════════════════════════════════

 - 🛞 Banden: een venster met de vier banden van bovenaf, per band de
   druk en de temperatuur. De app vergelijkt de banden met elkaar: een
   band die 10% zachter is dan de rest wordt oranje, 20% rood. Openen met
   het bandenlampje boven Slim visueel (dat meekleurt) of in Mijn
   voertuigen → Sensoren. Welke sensor bij welke band hoort, leest de app
   uit de naam ("Bandenspanning voor-links").
 - Mijn voorkeuren → Druk tonen als: bar (standaard) of psi. Eigen
   sensoren in psi, bar of kPa worden omgerekend; wat er bewaard is, blijft
   hetzelfde.
 - Eigen sensoren: "Hoe vaak" kent nu ook "Elke minuut", en is per sensor
   in de lijst aan te passen. Zonder keuze wordt een band elke minuut
   gevraagd en de rest elke 2 seconden.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Eigen PIDs per voertuig, rustiger Slim visueel, direct opslaan
 ═══════════════════════════════════════════════════════════

 - Mijn voertuigen → Sensoren (nieuw tabblad per voertuig): berekende
   sensoren aan- of uitvinken, en eigen sensoren toevoegen — een code van
   de dealer of uit een forum (alleen leescodes 21xx en 22xxxx), met een
   naam, eenheid en een formule over de antwoordbytes (A, B, …). "Test op
   de auto" vraagt de code één keer op. Wat hier staat zet de app aan
   zodra die auto verbonden en herkend is. Codes die schrijven, wissen of
   iets aansturen weigert de app én de server.
 - Slim visueel: de versnelling staat in het midden, op de plek van het
   logo (dat blijft zolang de versnelling niet bekend is). Koelwater en
   brandstof hebben een klein staand metertje, zodat de boog onderin
   duidelijk bij het getal eronder hoort.
 - Slim visueel zet zelf de sensoren aan die de meter nodig heeft (niet
   wat je zelf verborgen hebt).
 - De trekstrook komt vanzelf bij de rijsituatie caravan of beladen, of
   een lopende Caravanrit. De knop "Caravan of beladen?", de knop
   "+ Sensoren voor trekken" en de snelkoppeling naar de Caravanrit zijn
   weg. De versnellingstegel ook: die staat nu in het midden.
 - Voertuigoverzicht: voor een voertuig uit Mijn voertuigen staan de
   gegevens er alleen ter inzage, met een knop "Profiel aanpassen". Geen
   tweede formulier meer voor dezelfde gegevens. De rijsituatie blijft.
 - Eigen sensoren: per code een ECU-adres (bijv. 7E1 voor de automaat;
   de app zet na de vraag het algemene adres terug) en hoe vaak hij
   gevraagd wordt (elke seconde, 2 s of 10 s).
 - 📚 Codes voor dit model (in Sensoren): een gedeelde lijst per merk en
   model. Een code die bij jou werkt kun je na een geslaagde test delen;
   "Zoek online" laat de AI (met de zoektool, op tegoed) forums en
   PID-lijsten doorzoeken en zet wat door de controle komt erbij, met de
   bron. Elke test op je auto telt mee als "werkt" of "werkt niet" —
   zonder naam, kenteken of VIN, alleen merk en model.
 - Opslaan: een PDF-rapport (AI, dossier) gaat rechtstreeks naar
   Documenten/PidLane, zonder het venster "Delen / Opslaan in map". Ook
   de CSV van de PID-recorder en de remote-opname en het survey-bestand
   gaan rechtstreeks. Delen kan nog via ↗ Deel.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Auto-icoon weer weg
 ═══════════════════════════════════════════════════════════

 - Het zijaanzicht bij je auto (Mijn voertuigen, startscherm,
   Voertuigoverzicht) is weggehaald: een generieke vorm leek niet op de
   auto, en dan is geen plaatje beter. Carrosserie en kleur staan niet
   meer in het profiel en worden niet meer bewaard; wat er al stond wist
   de server bij de volgende start.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Versnellingen leren uit eerdere data, auto-icoon, rustiger overzicht
 ═══════════════════════════════════════════════════════════

 - Versnellingsindicator: "📂 Leren uit opnames" haalt de versnellingen
   uit opnames van de bulk-recorder, zonder opnieuw te rijden. Alleen de
   stukken waarin de verhouding drie seconden stabiel is tellen; een
   opname telt maar één keer, en een opname van een andere auto is niet
   te kiezen. Nieuwe opnames dragen daarvoor het voertuig mee.
 - Uit is voortaan alleen "niet tonen": hij leert door, zodat hij klopt
   zodra je hem aanzet.
 - Elke rit draagt een klein histogram mee naar de server. In Mijn
   voertuigen → Overzicht → ⚙️ Versnellingen: "Opnieuw opbouwen uit
   ritten" maakt daar een nieuw model van; je correcties blijven staan.
 - Auto-icoon: een zijaanzicht in de carrosserie en kleur van je auto,
   met het bouwjaar. Carrosserie en kleur komen uit het RDW (bestaande
   voertuigen met een kenteken worden één keer stil aangevuld) of kies je
   in het profiel. In Mijn voertuigen, op het startscherm en in het
   Voertuigoverzicht.
 - Voertuigoverzicht: "Rijsituatie & bijzonderheden" staat standaard
   ingeklapt; dicht zie je alleen wat er aan staat.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Alle voorstellen, en meetproeven die één rit nodig hebben
 ═══════════════════════════════════════════════════════════

 - Berekende PIDs erbij: koppel, brandstofkosten per uur en per rit,
   bereik met de tank, rendement, schakeladvies (alleen opschakelen),
   km sinds roetfilterregeneratie, koelwater min buiten, trim bank 2 en
   het verschil tussen de banken, koppelomvormer-slip bij een automaat.
   Profiel: tankinhoud en literprijs (anders een standaardprijs, en dat
   staat erbij). Nieuwe sensordefinitie 017C (DPF-temperatuur).
 - Versnelling: achteruit leren via Fout → R (geweigerd als R niet van
   de 1e te onderscheiden is), tijd per versnelling en rijstijladvies in
   het venster en in Mijn voertuigen.
 - Trekmodus: toon en trilling als het koelwater warm is en snel stijgt,
   hoogstens eens per drie minuten.
 - Ritten: labelvoorstel uit eerdere ritten, verbruik en kosten per
   label, export als CSV of PDF (per label of alles), kosten per rit.
 - Rapporten: 📕 PDF rechtstreeks, selecteren om twee te vergelijken
   (waakrondes per sensor, wat veranderde bovenaan) of meerdere tegelijk
   te wissen.
 - Bewust niet: automatische herkenning van een beladen rit en een
   terugschakeladvies (op de top van een klim is dat verkeerd).
 - Blok 5 oordeelt over de hele rit: zes nieuwe meetproeven (#319, #302,
   #294, trekmodus, versnelling, berekende PIDs), elk met sessiebewijs
   uit de module zelf en een getoetst oordeel. De #302-proef doet bij
   drift zelf het experiment: ATWS, en zo nodig een nieuwe verbinding.
   CAMPAGNE beschrijft één rit die alles dekt.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Versnelling bij het voertuig, berekende PIDs, trekmodus
 ═══════════════════════════════════════════════════════════

 - Versnellingsindicator hoort bij het voertuig. Voor een klant met Mijn
   voertuigen leert hij per voertuig en bewaart hij het geleerde op de
   server (nieuwe actie `versnelling_opslaan`, kolom `gear_model`). Een
   herinstallatie of ander toestel begint niet opnieuw.
 - Knop ✋ Fout in het venster van de indicator: kies welke versnelling
   er écht in zit. Dat wordt een anker; de rest van de nummering schuift
   mee. Ook als snelle start van de leercurve.
 - Profiel: "Handbak of automaat?" en "Hoeveel versnellingen?" (kolom
   `versnellingen`). Met het aantal is de nummering zeker zodra ze alle
   geleerd zijn. Mijn voertuigen → Overzicht heeft een blok ⚙️
   Versnellingen met de knop naar de indicator.
 - Berekende PIDs (nieuw: `pidlane-berekend.js`), kiesbaar onder
   "Berekend": versnelling (CA01), brandstofdebiet (CA02), verbruik nu
   l/100 km (CA03), laaddruk (CA04), totale brandstoftrim B1 (CA05) en
   motorvermogen (CA06). Ze gaan nooit de bus op: de pollus slaat ze over
   en `sendCmd` weigert ze.
 - Slim visueel: trekmodus voor caravan of beladen rijden. Een strook met
   versnelling, koelwater (met trend in °C/min), olie, belasting,
   inlaatlucht, verbruik en laaddruk. Aan zolang de Caravanrit loopt, of
   met de knop onder de meter.
 - Mijn voertuigen → Ritten: een label per rit (met voorstellen), en
   een telling per label met filter (kolom `kp_rit.label`, actie
   `rit_label`).
 - Mijn voertuigen → Rapporten: 🗑 per rapport in de lijst. Een
   waakronde toont weer het overzicht (tegels, bevindingen, normaal)
   en een AI-rapport de secties van het AI-venster, in plaats van kale
   tekst. Ook "Rapporten deze sessie" heeft nu een 🗑.
 - Privacy: ritlabels en het versnellingsmodel zijn nieuwe gegevens op de
   server. De akkoordtekst van Mijn voertuigen noemt ze nu, en de
   akkoordversie is `2026-09-27b`: elke klant bevestigt één keer opnieuw.
 - Terugknop: een venster waarvan het ✕ weggescrold is (Mijn voertuigen,
   versnellingsindicator, Mijn voorkeuren) gaat nu ook dicht.
 - Tests: `test-berekend.js`, `bproef-berekend.js`, uitbreidingen van
   `test-gear.js`, `test-garage.js`, `test-klantplatform.js`,
   `test-visueel.js`, `bproef-visueel.js`, `bproef-terugknop.js`; vijftien
   mutaties in `plmutate.sh`.
 - Niet in een auto getoetst: de Fout-knop en de trekstrook tijdens een
   echte rit, en of CA06 (vermogen) op een echte ECU een zinnig getal geeft.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Opslaan zonder venster, ook zonder verbinding
 ═══════════════════════════════════════════════════════════

 - De txt-knoppen (foutcodes, rit-analyse, totaalcheck, caravan, scanlog,
   waakvenster, bulk, veldlab) slaan voortaan altijd rechtstreeks op in
   Documenten/PidLane/, net als de PDF-exports. Tot nu toe deden ze dat
   alleen tijdens een verbinding en opende zonder verbinding het
   deelvenster.
 - Het deelvenster blijft de terugval als rechtstreeks schrijven mislukt.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Versnellingsindicator in de topbalk
 ═══════════════════════════════════════════════════════════

 - Tijdens het rijden staat de ingeschakelde versnelling op de plek van
   het logo, met een streepje per versnelling eronder. Een oranje N bij
   vrij of ingetrapte koppeling. Stilstand, geen verbinding of demo: het
   logo komt terug. Op smalle schermen (≤480px) staat het cijfer tussen
   menu en chips; het logo was daar al weg.
 - Leert zelf: geen kalibratierit, geen specs. Na ongeveer 250 stabiele
   metingen verschijnt het cijfer. Een vraagteken ("3?") betekent dat de
   1e nog niet gezien is; dat corrigeert zich. Een oranje stip betekent
   dat het patroon afwijkt (andere banden, andere auto zonder VIN).
 - ☰ → 🔢 Versnellingsindicator (of een tik op het cijfer): aan/uit,
   voortgang, geleerde verhoudingen en Leer opnieuw (tweede tik bevestigt).
 - Model per auto in localStorage onder het VIN-pseudoniem, niet de VIN.
 - Leest alleen `pidHist`; stuurt zelf niets naar de adapter.
 - Getoetst in simulatie (`test-gear.js`), niet in een auto. Hoe snel en
   hoe goed hij op een echte bus leert, is een vraag voor een rit.
 27-09-2026 — versie 3.1.0 voor de Play Console
 ═══════════════════════════════════════════════════════════

 - package.json en APP_VERSION naar 3.1.0. De push naar main start de
   APK- en AAB-build; versionCode loopt mee met run_number.
 - PLAY-INZENDING.md bijgewerkt voor wat sinds de vorige bundel bij het
   account bewaard wordt: §3 en §14 noemen Mijn voertuigen en meting in
   beeld, §11 dekt het voertuigprofiel, de ritten en de voorkeuren, en
   "Device or other IDs" gaat aan vanwege het Bluetooth-adres van de
   adapter in Mijn voorkeuren. §13 zegt dat beeld-in-beeld geen
   verklaring vraagt; §16b heeft toestelregels voor PiP en Mijn
   voertuigen.
 - verwijderen.html noemt nu ook Mijn voertuigen en Mijn voorkeuren. De
   opruimer wiste die al; de pagina zei het niet.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Mijn voorkeuren: "Geen voorkeur" en geen themakeuze
 ═══════════════════════════════════════════════════════════

 - De knop "Toestel" heet nu "Geen voorkeur", want "Toestel" zei niet wat
   hij deed. Kies je dit, dan verandert de app niets aan hoe het toestel
   staat.
 - De keuze voor een thema is weg, uit het scherm en uit de server. De app
   heeft sinds 11-09-2026 alleen donker, dus "Licht" bood iets aan dat niet
   bestaat. Een thema dat nog in een bewaarde voorkeur staat, wordt
   genegeerd.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Mijn voorkeuren: standaardinstellingen per klantaccount
 ═══════════════════════════════════════════════════════════

 - Nieuw scherm ☰ → ⚙️ Mijn voorkeuren (alleen klanten). Het account wint
   bij het inloggen. Bij elke keuze kan ook "Toestel" staan: dan beslist
   het toestel zelf. "Huidige stand overnemen" vult het scherm met wat het
   toestel nu doet.
 - Weergave: live-weergave, thema, tekstgrootte, lettergrootte, verbruik
   in l/100 km of km/l.
 - Na inloggen en verbinden: meteen Live of het startscherm, automatisch
   opnieuw verbinden, foutcodes uitlezen na verbinden, waakronde,
   rit-monitor en bulk-recorder standaard aan (alleen aanzetten, nooit
   uitzetten), vaste favorieten.
 - Adapter en snelverbinden: type en vaste adapter (overschrijft geen
   adapter die al op het toestel gekoppeld is), bij een bekende auto de
   sensorscan vragen, overslaan of altijd doen, samenvatting na verbinden
   aan of uit.
 - Analyse en meldingen: eerdere rapporten meenemen (vragen, ja of nee). Dat
   zijn nu ook de laatste drie rapporten van het actieve voertuig uit
   eerdere sessies. Verder AI-rapport kort, normaal of uitgebreid, en de
   meldingen voor APK/onderhoud, rit en nieuwe open punten.
 - Sensoren per voertuig: de huidige selectie vastleggen bij het actieve
   voertuig. Die gaat aan zodra die auto op zijn chassisnummer herkend is.
   Past er niets van, dan blijft de huidige selectie staan.
 - Server: tabel kp_voorkeur en kolom kp_voertuig.pid_selectie, beide met
   een witte lijst. Voorkeuren vragen geen akkoord op Mijn voertuigen.
 - test-voorkeur.js (21), test-klantplatform.js (69), bproef-voorkeur.js en
   zes mutaties.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Mijn voertuigen: waakronde en Voertuigoverzicht gekoppeld
 ═══════════════════════════════════════════════════════════

 - Waakronde: valt een sensor buiten bereik, dan wordt dat een open punt
   bij het actieve voertuig (één keer per sensor per sessie). Bij het
   stoppen, ook bij een verbroken verbinding, komt het resultaat als
   rapport "Waakronde" bij het voertuig.
 - Voertuigoverzicht (⋮ → auto): voor een klant met een actief voertuig
   komen km-stand, laatste beurt, distributie, bijzonderheden, merk, model,
   bouwjaar en brandstof uit Mijn voertuigen. Opslaan schrijft daarheen. De
   lokale kopie volgt, zodat de AI-prompt hetzelfde zegt. Bovenaan staat met
   welk voertuig het gekoppeld is. Zonder klantaccount werkt het zoals
   voorheen.
 - De rijsituatie-chips blijven: die gaan over deze meting (12 uur geldig)
   en niet over de auto.
 - Twee profielvelden erbij: laatste onderhoudsbeurt en distributie. Op
   bestaande tabellen via een migratie in kpSchema().
 - test-garage.js (53), test-klantplatform.js (59), bproef-garage.js
   (waakronde op de nep-adapter en het overzicht), vier mutaties.

 ═══════════════════════════════════════════════════════════
 27-09-2026 — Mijn voertuigen: het klantplatform
 ═══════════════════════════════════════════════════════════

 - Klantaccounts krijgen "🚗 Mijn voertuigen" (☰ en een kaartje boven de
   deuren op het startscherm). Eén klant heeft hoogstens drie actieve
   voertuigen plus een archief.
 - Per voertuig:
   - een profiel met naam, kenteken, merk, model, motor, brandstof, turbo,
     transmissie, rijprofiel, verbruik, kilometerstand, APK en onderhoud.
     Met het kenteken vult het RDW het meeste in.
   - een status (groen, oranje of rood) met de punten die hem bepalen.
   - condities: accu, laadspanning, koelwater, trims en keuringsstatus.
   - advies zonder AI: verbruik tegen opgave, korte ritten, turbo, koeling,
     laadspanning en APK.
 - Rapporten blijven bewaard. Elk AI-rapport en elke foutcode-uitlezing gaat
   naar het actieve voertuig.
 - Ritten worden vanzelf vastgelegd als samenvatting (afstand, duur,
   verbruik, koelwater, accu, stationair). Er gaat geen extra verkeer over de
   bus.
 - Foutcodes worden open punten. Ze gaan vanzelf dicht als ze bij een
   volledige uitlezing niet meer terugkomen. De klant kan ze negeren of
   heropenen.
 - Opslag in D1 via /klant/platform. Het kenteken wordt versleuteld opgeslagen
   (secret KENTEKEN_SLEUTEL). Eerst een eigen akkoord. De telefoon houdt een
   kopie en een wachtrij voor als er geen netwerk is.
 - privacy.html heeft een eigen hoofdstuk "Mijn voertuigen" gekregen.
 - test-klantplatform.js (55), test-garage.js (41), bproef-garage.js en
   dertien mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Testrun 8.2: foutcodes & keuringsstatus als eigen venster (#304)
 ═══════════════════════════════════════════════════════════

 - Nieuwe eerste deur op het startscherm: "🩺 Foutcodes & keuringsstatus"
   (pidlane-foutcodes.js). Leest bevestigd (03), pending (07) en permanent
   (0A), ook bij drie of meer codes (multiframe). Toont het freeze frame
   en per monitor of hij klaar is, plus afstand en warmdraaien sinds wissen.
 - Wissen gaat in stappen: eerst wat er verloren gaat, met een knop om te
   bewaren, en een vinkje. Alleen met motor uit, bij stilstand, niet op
   afstand en met een uitlezing van hooguit 5 minuten oud. Het antwoord op
   04 wordt gelezen. Daarna wordt opnieuw uitgelezen, met voor en na naast
   elkaar.
 - Het oude DTC-tabblad blijft ongewijzigd. Overstappen komt na een rit.
 - De sessieteller van de admin ("🪙 n tok · €…") zweeft niet meer
   linksonder over de inhoud. De stand staat in ☰ → Admin → "AI-kosten deze
   sessie".
 - test-foutcodes.js (64 eisen), bproef-foutcodes.js, zes mutaties in
   plmutate.sh, één proef in blok 5 en stap 3b in CAMPAGNE.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — "🔄 Opnieuw verbinden" in het verbindingspaneel (#302)
 ═══════════════════════════════════════════════════════════

 - Op de rit van 26-09 liep de responstijd van de MX+ in een sessie op tot
   269 ms (3,6 verzoeken/s); na opnieuw verbinden was het 77 ms (10,9/s),
   met dezelfde 26 PIDs. De oorzaak is nog open (#302).
 - Nieuwe knop in het verbindingspaneel: verbreekt en hervat via de
   hervatstand (#229), dus zonder vragen en met de eigen sensorselectie.
   Eerst wordt de selectie van dat moment bewaard.
 - Het paneel toont een aanwijzing met dezelfde knop zodra de responstijd
   1,6× boven het beste stuk van de sessie ligt en boven 150 ms.
 - test-adapterpaneel.js toetst de aanwijzing, bproef-adapterpaneel.js de
   knop (sectie 9). Drie mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Testrun 8.1: tien punten uit de proefrit (#300)
 ═══════════════════════════════════════════════════════════

 - Veldlab: het vel met drie vragen na een AI-rapport is weg. De
   automatische veldlab-sessies lopen door.
 - Tokenteller: de zwevende chip "⚡ n tokens" staat voor niemand meer in
   beeld (chipTonen:false). Het saldo staat in ☰ → Mijn account en in de
   kostenmelding. De sessieteller van de admin (tokPill) wordt nu ook
   weggehaald als daarna een user of klant inlogt.
 - Sluit de app: de BLE-verbinding wordt afgewacht (stond zonder await), een
   half opgebouwde verbinding wordt ook verbroken, en de meetdienst stopt
   vóór exitApp(). Elke stap krijgt hoogstens 3 s.
 - Terugknop: drukt het ✕ in van het bovenste venster, gevonden met
   elementFromPoint(). De vaste lijst van zestien vensters blijft als
   terugval. Nieuw: bproef-terugknop.js.
 - Onderrand: de scenariobalk, de melding, de rit- en caravanpil, de
   sessieteller en de verbindingspoort tellen --pl-sab mee.
   bproef-schermranden.js meet ze (2h).
 - Bulk-analyse: de kaart is weg; open hem met "📈 Analyse van de opname" in
   het venster van de bulk-recorder.
 - Bevindingen: blijven minstens 5 s in beeld (BEV_MIN_MS). De AI krijgt
   nog steeds de stand van nu.
 - Grafiek: herbouwd. Hoogstens drie sensoren, elk een eigen baan met eigen
   as, normaalband en één zin over het verloop. Hertekenen op een eigen
   klok. Nieuw: bproef-grafiek.js.
 - Systeemtest: een checklist die zichzelf afvinkt. Elke test in BSC_TESTS
   heeft een situatie (sit) en meet alleen dán; de stationair-tests wachten
   tijdens het rijden. Stoppen kan altijd, wat niet voorkwam heet "niet
   getest". Nieuw: bproef-systeemtest.js.
 - Blok 5: vier proeven voor #300. CAMPAGNE voor deze ronde. Elf mutaties
   in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — package.json en wrangler.toml zeggen wat er is
 ═══════════════════════════════════════════════════════════

 - package.json: "main": "src/index.html" weg (die map bestaat niet), en
   "private": true zodat npm het pakket nooit kan publiceren.
 - wrangler.toml: de tweede deploy-route (npm run deploy) en de verwijzing
   naar SETUP-WRANGLER.md zijn weg. Dat script en dat bestand bestonden
   niet, en CLAUDE.md zegt al: geen lokale deploy. `npm run tail` is
   vervangen door de plek in het dashboard.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Favicon, iOS-icoon en webmanifest bestaan nu echt
 ═══════════════════════════════════════════════════════════

 - index.html wees naar favicon-32.png, favicon.ico, apple-touch-icon.png
   en manifest.webmanifest, maar die hebben nooit bestaan: vier 404's per
   paginalading, en vier keer de Worker die "not_found" antwoordde. Alle
   vier zijn nu gemaakt uit icon-512.png, plus icon-192.png voor het
   manifest. test-verwijzingen.js toetst dat elke lokale verwijzing in de
   drie pagina's bestaat. Twee mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — De tests staan niet meer openbaar op app.pidlane.nl
 ═══════════════════════════════════════════════════════════

 - public/.assetsignore: Cloudflare uploadt test-*.js en bproef-*.js niet
   meer (161 bestanden, 2,3 MB). Ze stonden tot nu toe openbaar online, met
   de binnenkant van de app erin uitgelegd. In de repo, in CI en voor
   plbrowser.sh verandert er niets. test-assetsignore.js toetst dat de lijst
   niet te smal en niet te breed is. Twee mutaties in plmutate.sh.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — "Airtable" → "D1" waar het log al in D1 staat (#297)
 ═══════════════════════════════════════════════════════════

 - Meetkamer: het derde station van de lus heet D1. CAMPAGNE verwijst voor
   de uitkomstregel naar de tabel logregels in D1. De console-meldingen van
   de logbuffer zeggen D1. In beheer staat bij het logboek en de
   meetopdrachten dat die tabellen in D1 staan (de routes heten nog
   /airtable/…). Veldlab, klanten, config en gebruikers blijven Airtable en
   zijn niet aangeraakt.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — PID-tabel rechtgezet naar SAE J1979 (0169–01A6 en vier namen eronder)
 ═══════════════════════════════════════════════════════════

 - Vanaf 0169 hoorden de namen bij andere nummers en lazen de formules de
   steunbitmap als meetwaarde. Zo stond er op een benzineauto "NOx
   doseerpomp" (echt: motorwrijvingskoppel), "AdBlue injectiedruk" (echt:
   versnelling) en "Turbo temp uitlaat A −38 °C" (echt: uitlaatgasdebiet).
   Nu op de SAE-indeling, met het steunbit gelezen; PIDs waarvan de
   indeling niet vaststaat hebben geen definitie meer en verschijnen niet.
 - Ook rechtgezet: 0117 (O2 B1S4), 014A/014B (pedaal E/F), 014C (gestuurde
   gasklep), de SAE-namenlijst, en de lijsten die op de foute betekenissen
   leunden: de dieselfilter en turbofilter van de PID-gate, de DPF- en
   NOx-controles, de sensorsets, de merklijsten, Total Check en de
   uitlaattegendruk in de onderdelenanalyse.
 - Een PID die alleen een SAE-naam heeft verschijnt niet meer als sensor
   met zijn steunbitmap als getal.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Weergaveknoppen op één regel, embleem in de meter, getallen bij de lampjes
 ═══════════════════════════════════════════════════════════

 - De vijf weergaven staan op één regel als tabbalk (icoon boven een kort
   woord); "Slim visueel" heet daar "Visueel". Het label "Weergave:" en de
   waakronde-knop zijn uit die rij — de waakronde staat in het run-paneel
   en in het meldingenvak.
 - Slim visueel: "×1000 /min" en het toerengetal in het midden zijn weg (de
   naald zegt het al); daar staat nu het PidLane-embleem, als lichte
   lijntekening zonder tegel en gloedfilters.
 - Het motorlampje toont de motorbelasting (0104) met een balkje, het
   hybride-lampje het percentage van de hybride accu (015B). Het vermogen
   van de accu kan niet: daar kent de app geen generieke PID voor.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Rit-monitor: geen uitval-meldingen bij wegschakelen
 ═══════════════════════════════════════════════════════════

 - Even wegschakelen gaf vijftien keer UITVAL en daarna vijftien keer
   "hersteld na ~30s". De watchers pauzeren nu zolang de app op de
   achtergrond staat, de adapter herstart (ELM-poort dicht) of hun eigen
   tik stil lag, en tellen stilte daarna pas vanaf het einde van de pauze
   plus 20 s. Een echte uitval wordt daarna gewoon weer gemeld.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Bulk-recorder: alleen verse metingen van PIDs die bij de auto passen
 ═══════════════════════════════════════════════════════════

 - De recorder schreef elke seconde álles uit pidVals weg, ook de laatste
   waarde van een PID die maar één keer antwoordde. Gevolg in de analyse:
   NOx-doseerpomp en AdBlue op een auto zonder SCR, 600 keer hetzelfde
   getal, 100% dekking. Nu gaat een waarde alleen mee als de PID-gate hem
   voor dit voertuig toelaat en hij in de laatste 30 s is bijgewerkt.
 - Het analysevenster laat in oudere opnames weg wat niet bij het voertuig
   past, en zegt hoeveel sensoren dat waren.

 ═══════════════════════════════════════════════════════════
 26-09-2026 — Slim visueel: lampjes boven de meter, dieselschaal, één rail
 ═══════════════════════════════════════════════════════════

 - Boven de meter twee lampjes: links (elf uur) de verbrandingsmotor —
   "Motor aan", "Start/stop actief", "Motor start", "Motor uit" — en rechts
   (één uur), alleen op een hybride, "Hybride actief" of "Hybride
   elektrisch". Beide lezen PLAandrijving; de aandrijfbalk erboven is in
   deze weergave weg, want hij zei hetzelfde.
 - Een diesel krijgt een eigen toerenschaal: 0–6000, oranje vanaf 4500.
 - Rit-monitor, bulk-recorder en waakronde stonden dubbel in beeld: als
   kaart in het vak, als zwevende pil (🛡 km/u, 🔴 Recorder) en als
   waakstrook boven de meter. Nu één rail met een chip per lopende module,
   met het getal dat de pil toonde (meldingen, opnametijd en regels,
   ronde). Pillen en strook zijn weg zolang Slim visueel in beeld is;
   elders blijven ze. Liepen er twee tegelijk, dan stond er maar één in
   het vak — nu staan ze er allemaal.
 - De voetregel is één tikbare regel en valt niet meer onder de tokenteller.

 ═══════════════════════════════════════════════════════════
 25-09-2026 — Slim visueel: één vaste meter met een meldingenvak eronder
 ═══════════════════════════════════════════════════════════

 - Nieuwe weergave naast Slim (die blijft zoals hij was). Naald = toerental,
   midden = snelheid, onderin op één rij koelwater, accu en brandstof met
   het getal onder het icoon. De onderboog tussen vijf en zeven uur is
   motorolie, met het getal gecentreerd onder de cirkel; zonder olie
   laaddruk (turbo bewezen), anders het gaspedaal.
 - Kleuren: koelwater blauw onder 60 °C; accu oranje als een draaiende
   motor onder 13,2 V blijft (dynamo laadt niet), rood onder 12,0 of boven
   15,0 V; tank oranje onder 12 %.
 - Belasting, gasklepsensoren, pedalen, ontsteking, raildruk en luchtmassa
   staan er bewust niet op en worden zolang deze weergave open staat trager
   opgevraagd (2 s), zodat de bus zijn antwoorden aan de naald geeft.
 - Een pedaal of laaddruk die op deze auto trager binnenkomt dan 800 ms
   valt van de onderboog; een oud antwoord maakt zijn plek dof; een
   ontbrekende PID laat een streepje staan en schuift niets op.
 - Meldingenvak onder de meter: rit-monitor, caravanrit, bulk-recorder of
   rit-analyse (één tegelijk), de waakronde, en de bevindingen — die
   verhuizen daarheen in plaats van bovenaan te staan. Loopt er niets,
   dan snelkoppelingen; de bulk-recorder alleen voor een beheerder. Het vak
   leest PLRun.staat() en bewaart zelf niets.
 - De wijzerplaat is een vaste tekening; getallen sturen alleen hoek,
   vulling en tekst. `PLGate.stats()` zegt nu ook `turbo`.
 - Getoetst door `test-visueel.js` en `bproef-visueel.js`, met zeventien
   mutaties in `plmutate.sh`.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — opstart-intro: neon rijbaan, logo in 3D, doorzoom naar login
 ═══════════════════════════════════════════════════════════

 - Nieuw `pidlane-intro.js` + `#plIntro` bovenaan de body. Donker, een neon
   rijbaan naar de horizon, het logo tekent zich en komt overeind uit het
   wegdek, daarna zoom je erdoor naar het inlogscherm. ≈ 2,9 s.
 - Hooguit één keer per sessie, weg met één tik, niet bij "minder
   beweging", niet na een opstart trager dan 6 s en niet onder
   automatisering. Speelt pas vanaf DOMContentLoaded, over de boot heen.
 - Noodrem in de CSS: het vlak verdwijnt ook als het script niet loopt.
 - Getoetst door `test-intro.js` en `bproef-intro.js`, met zeven mutaties
   in `plmutate.sh`. De oude `#introOv`-CSS van 26-07 staat er nog, ongebruikt.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — één harde-limietmelding, één regel in de logtabel (#256)
 ═══════════════════════════════════════════════════════════

 - #256  De omhulling van het veldlab om log() geeft alle argumenten door.
         `{geenAirtable:true}` viel eraf, dus de reparatie van 18-09 werkte
         in de app niet: elke harde-limietmelding stond nog twee keer in D1.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — een analyse begint met de meting, niet met vragen (#290)
 ═══════════════════════════════════════════════════════════

 - #290  De vier vragen vóór een analyse staan uit (Config
         `feat_voorvragen` zet ze weer aan). Wat de app zelf weet —
         start/stop gezien, gaten in de reeks — gaat zonder vraag mee.
 - #290  Het meetscherm verschijnt ook bij genoeg data: "Gebruik de meting
         van zojuist" of "Nog even meten", en altijd "Annuleren". De
         AI-monteur zet het vóór de uitwerking van een oorzaak.
 - #290  Terug/wegklikken vóór de analyse annuleert: niets verstuurd, niets
         afgeschreven, geen noodrapport.
 - #290  De balk "AI analyseert…" blijft boven de Android-knoppen.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — de keuzeschermen ingedeeld naar moment (#286)
 ═══════════════════════════════════════════════════════════

 - #286  Waakronde, Bulk-recorder en Bulk-analyse staan niet meer in het
         menu maar als kaart in de deur "Live data bekijken, opnemen &
         delen" (de bulk-kaarten alleen voor beheer). De PID-recorder
         verhuist daar ook heen: het is een opnamegereedschap.
 - #286  "Test: rendercrash" is uit het Admin-menu.
 - Deur "Verbruik & besparen" heet nu "Onderweg: veilig & zuinig" en
         bevat wat de hele rit meeloopt: Rit-monitor (was bij Live data),
         Rit met caravan of aanhanger, Verbruik analyseren.
 - #286  "Klaar voor gebruik" houdt de knop boven de Android-knoppenbalk.
 - #286  De inklapknop bij "Voertuig" (Sensoren & PIDs) zegt nu
         "Inklappen" / "Uitklappen" in plaats van een los ▾.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — een crash breekt de rit niet meer in twee
 ═══════════════════════════════════════════════════════════

 - #229  Het sessienummer loopt door na een herlaad binnen twee minuten
         (rendercrash): de logtabel houdt één rit, en de testrun neemt het
         nummer één keer over. Een hartslag van 30 s houdt het vers.
 - #229  De sensorselectie wordt bewaard en na een hervatting teruggezet;
         zonder bewaarde selectie de standaardset. De eerste versie van de
         hervatting (#287) sloeg de standaardset mee over en hervatte met
         nul sensoren.
 - Blok 5: een hervatting met nul sensoren is FOUT.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — na een crash hervatten zonder vragen
 ═══════════════════════════════════════════════════════════

 - #229  Een automatische herverbinding (herlaad, dode socket, terugkeer
         naar de app) loopt niet meer de eerste-keer-flow door. Het
         kenteken, het herkende protocol en het profieloordeel van de vorige
         verbinding gelden gewoon; "Klaar voor gebruik" blijft weg. Zonder
         bereik slaat hij het kenteken over. Met de knop verbinden vraagt
         zoals altijd. De stand vervalt na drie minuten.
 - Blok 5: de laatste hervatting van de sessie, met hoe lang hij duurde.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — de app verbindt weer vanzelf opnieuw
 ═══════════════════════════════════════════════════════════

 - #229  Een geslaagde verbinding zet `pl_autoconn`. Daarmee leven de drie
         herverbindpaden weer: na een herlaad (rendercrash, proceskill), na
         zes lege antwoorden (dode socket) en bij terugkeer naar de app. Tot
         nu toe zette niets die vlag. Bewust verbreken wist hem nog steeds.
 - #229  Na een herlaad wacht het herverbinden tot 3 s op de Bluetooth-
         plugin, en zegt het als die wegblijft.
 - Blok 5: verbonden zonder vlag is FOUT.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — de vragen van een meetopdracht komen in beeld
 ═══════════════════════════════════════════════════════════

 - #283  De meetkamer toont de vragen van de gekozen opdracht onder het
         oordeel, met een knop per antwoord. Verzenden stuurt een regel
         "antwoorden: ..." mee (ook als ze open staan), en een antwoord ná
         het verzenden maakt opnieuw verzenden mogelijk. Het oordeel blijft
         op de getallen.
 - Blok 5: de proef legt het scherm tegen de gekozen opdracht.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — meetopdracht: afgeronde opdrachten gaan naar het archief
 ═══════════════════════════════════════════════════════════

 - #277  `Actief = -1` is afgerond. De lijst in de meetkamer laat die weg,
         dus ze krijgen na een rit geen oordeel meer en gaan niet mee met
         "Verzend alle afgeronde". Terugzetten: Actief op 0.

 ═══════════════════════════════════════════════════════════
 24-09-2026 — één beheerpagina, met de database en de meetopdrachten erin
 ═══════════════════════════════════════════════════════════

 - Beheer  admin.html is opgegaan in beheer.html en weg. De tests en
           mutaties die eraan hingen toetsen nu beheer.html. De klantdetails
           tonen weer de verzilverde codes en wat er met de hand bijgeboekt is.
 - Beheer  Tabblad Database: cijfers over de hele D1-tabel (per dag, type,
           versie, merk, adapter, meeste fouten, vangnet `onbekend`), elke
           tabel en view, ritten van begin tot eind met "bevindingen
           kopiëren", en een SQL-console die alleen leest.
 - Beheer  Tabblad Meetopdrachten: bewerken, keuren met de keurder van de
           app zelf, activeren zet de andere uit in één transactie. Een
           afgekeurde opdracht gaat niet aan.
 - Worker  Nieuwe route /admin/d1 (overzicht, rit, sql, opdracht-*).
 - Beheer  De foutcode van de saldoroutes werd uit de tekst gelezen in plaats
           van uit `code`: "saldo bezet" werd een rode fout i.p.v. "even
           wachten". `saldo_geen_email` had geen uitleg.

 ═══════════════════════════════════════════════════════════
 23-09-2026 — "Welk onderdeel?" keurt een gezonde motor niet meer af
 ═══════════════════════════════════════════════════════════

 - #232  De luchtmassaregel oordeelt alleen warm stationair, per liter
         motorinhoud (0,2–2,5 g/s/l). Onbekende motor: geen oordeel. Op 23-09
         noemde hij 0,8 g/s stationair én 91 g/s vol gas "past niet".
 - #231  De ontstekingsregel (ketting) kijkt alleen naar een warme motor en
         pas onder −25° (was −5°). Gemeten tot −20° op een gezonde rit.
 - #233  "Nog niet uitgelezen" heeft een knop eronder die meteen uitleest en
         het paneel opnieuw tekent. Zonder verbinding staat er waarom niet.
 - Blok 5: drie proeven die de regels op de live motor en de rit leggen.

 ═══════════════════════════════════════════════════════════
 23-09-2026 — meetopdracht: één rit voor alle opdrachten, groen is gesloten
 ═══════════════════════════════════════════════════════════

 - #277  Eén rit telt voor elke opdracht die hem vraagt: tien minuten rijden
         of drie keer vol gas hoeft niet per opdracht opnieuw. De meetkamer
         toont onder de vraag wat deze rit verder al beantwoordt, met één
         knop "Verzend alle afgeronde" (gesloten en bevindingen, elk één keer).
 - #277  Twee voorwaardensoorten voor wat NIET geleend mag worden:
         `gebeurtenis` (meetgat, herverbinding, onderbreking) en `adapter`
         (naam bevat, of met `niet` juist niet). Op 23-09 sloot "de adapter
         er even uit" zonder onderbreking en "de goedkope adapter" op de MX+.
 - #277  Het grote cijfer volgt het eindoordeel mét voorwaarden: groen is
         gesloten. Eronder de ritduur; die reist ook mee naar D1.

 ═══════════════════════════════════════════════════════════
 23-09-2026 — het kleine venster gaat ook aan als de sensoren later komen
 ═══════════════════════════════════════════════════════════

 - #228  Op het toestel verscheen picture-in-picture nooit. Het besluit
         "venster gewenst" viel bij setConn(true), en dat komt in de app
         vóór de sensorkeuze: altijd "geen selectie", en niets vroeg het
         opnieuw. Nu vraagt de meetlus het ook (hooguit eens per 2 s,
         alleen zolang de vlag uit staat). bproef-pip toetst nu ook die
         volgorde; hij toetste alleen de gunstige.

 ═══════════════════════════════════════════════════════════
 23-09-2026 — de proefcrash zet zijn startregel eerst in D1
 ═══════════════════════════════════════════════════════════

 - #229  Gemeten op het toestel: de afvang werkt (twee keer, 12:01 en
         12:03), maar "Proefcrash gestart" stond niet in D1. log() stuurt
         warn niet door, en de buffer sterft met de pagina. Nu eerst
         rechtstreeks naar D1 en de buffer leeg, dan crashen (plafond 3 s).

 ═══════════════════════════════════════════════════════════
 23-09-2026 — een rendercrash op bestelling, om de afvang te kunnen zien
 ═══════════════════════════════════════════════════════════

 - #229  Admin → "💥 Test: rendercrash" (alleen in de APK). Schrijft eerst
         een startregel in het logboek en laat dan de native kant
         chrome://crash laden. Vanuit JavaScript kan dat niet: Capacitor
         stuurt elk adres buiten allowNavigation naar buiten.

 ═══════════════════════════════════════════════════════════
 22-09-2026 — een rendercrash neemt de app niet meer mee (#229)
 ═══════════════════════════════════════════════════════════

 Sessie 5 van het v1.0-plan.

 - #229  Sterft de WebView-renderer, dan gaf Capacitor "false" door en
         schoot Android het hele proces af, met de meetdienst, de wake lock
         en de adapterverbinding erin. native/PLRender.java vangt het af:
         legt het moment en de oorzaak vast, geeft true terug en bouwt de
         activiteit opnieuw op. Na de herstart zet pidlane-render.js het in
         het logboek (en in D1), zodat het gat zijn oorzaak draagt.
 - Nog niet: de ritmarkering in PLRit/PLAchtergrond. Het gat staat nu in
         het logboek, maar nog niet als eigen oorzaak in het verslag.

 ═══════════════════════════════════════════════════════════
 22-09-2026 — afmelden blijft afgemeld, en de DTC-vlag wacht op het antwoord
 ═══════════════════════════════════════════════════════════

 Sessie 4 van het v1.0-plan.

 - #261  Afmelden riep aan het eind handleConnect() aan om de verbinding
         te verbreken. Dat is een schakelaar: zonder verbinding opent hij
         het verbindingsscherm, en na het afmelden leek de app gewoon door
         te gaan. Nu alleen verbreken als er een verbinding is.
 - #261  "Sluit de app" in het menu (alleen in de APK): verbreekt eerst de
         verbinding, dan App.exitApp(). De terugknop sluit nog steeds niet.
 - #218  _didDTCScan gaat pas aan ná het antwoord van de scan. Het
         onderdeelpaneel zei tijdens de scan en na een fout "geen
         foutcodes" in plaats van "nog niet uitgelezen".

 ═══════════════════════════════════════════════════════════
 22-09-2026 — de logketen is helemaal over: lezen, opruimen, opdrachten
 ═══════════════════════════════════════════════════════════

 Het vervolg op de verhuizing hieronder. Logs, testrunregels en
 meetopdrachten staan nu volledig in D1, beide richtingen. Config en
 Veldlab blijven waar ze zijn.

 - #262  De meetopdrachten verhuizen mee. Ze stonden in dezelfde volle base
         als de log, dus de lus van #241 lag aan twee kanten tegelijk stil.
         Gedrag ongewijzigd: nog steeds de actieve, nieuwste rij, nog
         steeds geen keuring in de Worker.
 - #262  /admin/tabel krijgt een tweede motor in plaats van een tweede
         route. Een D1-bron geeft dezelfde antwoordvorm als een
         Airtable-bron, dus beheer.html toont ze met dezelfde tabel,
         dezelfde zoekbalk en dezelfde knoppen.
 - #260  Twee afgeleide bronnen erbij, allebei alleen-lezen omdat ze niets
         bewaren maar berekend worden: "Ritten" vat elke rit samen in één
         regel (aantallen, uitkomsten, welke issues een antwoord kregen) en
         "Bevindingen" laat alleen zien wat opviel.
 - #260  Opruimknop in beheer.html: wissen op ouderdom, op rit of op soort.
         Hij telt eerst en wist pas na een tweede klik, en regels met een
         Outcome blijven staan tenzij je er expliciet om vraagt.
 - #260  Een nachtelijke opruimronde kan aan met de var LOG_BEWAARDAGEN.
         Staat standaard uit; zonder dat getal ruimt hij niets op en zegt
         dat ook.
 - #262  Nieuw: public/test-adminbron-d1.js (43 controles op de SQL-motor).
         test-opdrachtroute.js en test-adminbron.js zijn meeverhuisd; drie
         mutaties erbij in plmutate.sh voor de opruimkant.

 ═══════════════════════════════════════════════════════════
 22-09-2026 — de logregels gaan naar Cloudflare D1
 ═══════════════════════════════════════════════════════════

 De Airtable-base met de logtabel stond op 1.159 van de 1.000 rijen en nam
 niets meer aan. In diezelfde base staat Meetopdracht, dus zowel het
 wegschrijven van een rit als de opdracht voor de volgende rit lag stil.

 - #262  De logregels gaan naar Cloudflare D1 (pidlane_log_db, binding
         LOGDB). Het schema staat in schema.sql en de kolomnamen blijven
         gelijk aan wat de app stuurt, zodat er geen vertaaltabel in de
         Worker komt die uit de pas kan lopen. De app hoefde voor het
         schrijven zelf niet te veranderen.
 - #262  Een veld zonder kolom verdwijnt niet meer. Airtable maakte er
         vanzelf een kolom bij, SQLite niet; zo'n veld gaat nu als JSON naar
         de kolom `onbekend` in plaats van stil weg te raken.
 - #262  "Aangenomen" is niet langer hetzelfde als "weggeschreven". Van
         20-09 17:12 tot vandaag gaf de route HTTP 200 met {ok:true} terug
         zonder iets op te slaan, en de proef in blok 5 die juist dat kanaal
         bewaakt keurde dat goed. De Worker meldt nu hoeveel rijen hij
         wegschreef; komt dat getal niet of is het te laag, dan gaat de
         batch terug in de buffer en wordt blok 5 rood.
 - #260  Nieuw: schema.sql, public/test-logschema.js (schema tegen de
         velden die de app werkelijk stuurt) en public/test-logroute.js (de
         Worker-kant, met echte SQLite als nep-D1). Vijf mutaties erbij in
         plmutate.sh.

 ═══════════════════════════════════════════════════════════
 Testrun 8.0 (19-09-2026) — een groen oordeel hoeft niet meer op een hele
 testrun te wachten
 ═══════════════════════════════════════════════════════════

 De rit van 19-09 leverde niets op, en dat was geen pech. Dertien opdrachten
 achter elkaar gekozen, van elk het oordeel op het scherm gelezen, en in de
 logtabel stond er nul van terug — alleen vijftien regels "Nieuwe sessie".
 De begeleide run brak af na stap 1, de verbinding viel om 15:02:31 weg, en
 daarmee was de hele rit weg. De rit is hier de schaarste (#257).

 - #257  De meetkamer krijgt een verzendknop. Zodra er een oordeel is staat
         onder de vraag "↑ Verzenden" met het woord erbij: GESLOTEN,
         BEVINDING of NOG NIET. Hij schrijft dezelfde regels als blok 0 —
         één per proef plus de uitkomst, met Outcome en de issues in hun
         eigen veld — want hij loopt langs dezelfde functie. De terugweg is
         daarvoor uit blok 0 gelicht naar `_verzendOpdracht()`; een tweede
         plek die zijn eigen payload bouwt, is de vorm die #246 en #256 al
         twee keer kostten.

         Hij staat ook bij rood aan: een bevinding sluit een issue net zo
         goed als een groen vinkje. Twee keer drukken levert géén twee rijen
         op — de knop onthoudt de uitkomst zelf en niet een teller, dus hij
         gaat vanzelf weer aan zodra het oordeel kantelt.

 - #232  De MAF-vuistregel is voor het eerst aan deze motor gemeten, uit de
         ruwe logs: min 0,86, mediaan 1,91, max 13,40 g/s over 118 monsters.
         De mediaan ligt op de ~2 g/s die de vuistregel voor een 2,0
         verwacht, dus stationair scheidt 2,0 niet van 2,5.

         De stationair-proef viel rood om de verkeerde reden: hij stond op
         `0110 min`, en `min` loopt over de hele sessie. Hij pakte 0,86 van
         vlak na het verbinden. Op een auto met i-stop is die proef zelfs
         onmogelijk groen te krijgen. Geen van de vijf maten kan "de waarde
         terwijl hij stationair draait" uitdrukken — de oplossing zit in de
         sessie en niet in een zesde maat. In de voorraad staan nu twee
         rijen: stationair in een eigen stilstaande sessie, en de
         vollasthelft apart.

 ═══════════════════════════════════════════════════════════
 Testrun 7.9 (18-09-2026) — het verslag vertelde te vaak iets verkeerds
 ═══════════════════════════════════════════════════════════

 Na tien ritten kwam de klacht: te vaak verkeerde conclusies. Drie oorzaken,
 alle drie gevonden door de twee runs van 18-09 naast elkaar te leggen.

 - #255  De toestelronde wiste de markeringen van de meetrit. De bedoelde
         volgorde (rit → testrun → toestel → testrun) maakte de tweede run
         blind: acht proeven vielen terug op hun "niet gedaan"-tak en zeiden
         dat als een feit over de rit. De lijst wordt niet meer geleegd en
         elke markering draagt zelf uit welke ronde hij komt.
 - #256  De logtabel kreeg de proefwaarden van blok 5 binnen als echte
         metingen — 300 °C koelwater op een auto die 91–93 °C loopt, bij elke
         run. logToSheets() vult nu zelf RecordType, SessionId en Adapter; een
         proefwaarde heet proefwaarde; de dubbele uitschieterregel is weg en
         de voorrangsregel in log() heeft haakjes gekregen.
 - #257  Een meetopdracht draagt `voorwaarden` (meetbaar, zelfde vorm als een
         proef) en het oordeel is driewaardig: GESLOTEN, BEVINDING of NOG
         NIET. Negen van de twintig LET OP-regels van 18-09 gingen niet over
         de auto maar over omstandigheden die er niet waren; die staan nu
         vóór de rit in het keuzescherm in plaats van erna in het verslag.
 - #252  De blok-5-proef riep PLMeetkamer.issuebaan() aan; die heet sinds de
         herbouw ronde(). Gerepareerd, mét een toets die elke aanroep naast de
         echt geladen module legt.

 Drie toetsen erbij (test-markeringen.js, test-logvelden.js,
 test-opdrachtvoorwaarden.js) en twaalf mutaties in plmutate.sh. Drie nieuwe
 entries in PROEVEN_B5.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-18a (CET) — DE VRAAG VAN DE RIT
     IN BEELD

       • 🔬 HET TESTRUNSCHERM IS HERBOUWD. Bovenaan staat nu
         één ding groot: de vraag die deze rit moet
         beantwoorden. Welke meetopdracht uit Airtable
         binnenkwam, en hoeveel proeven er binnen bereik
         vallen — 2/3, met de zin eronder die zegt wat er
         nog ontbreekt.

       • 📊 ELKE PROEF HEEFT EEN BALK. Je ziet tijdens de
         rit waar de meting in zijn band staat. De band
         beslaat altijd het middelste stuk, dus twee proeven
         zijn naast elkaar te lezen zonder de assen erbij.
         Niet gemeten tekent géén stip: dat is iets anders
         dan nul.

       • ⚪ DE LUS IS VIER STIPJES. Opdracht → meten →
         Airtable → Claude, met een lijn ertussen die
         meekleurt. Hij is context, geen nieuws — tot de
         terugweg stukgaat, dan komt er een eigen rood blok
         dat zegt dat er wel gemeten maar niets teruggemeld
         wordt.

       • 🎯 DRIE ISSUES, GEEN DRIEËNVEERTIG. Alleen waar
         deze rit werkelijk over gaat: de vraag uit Airtable
         en wat blok 5 déze run te melden had. De andere
         veertig lopen mee als bewaking en staan achter één
         regel met een telling.

       • ⚙ DE KNOPPEN ZIJN OPGERUIMD. Eén knop om een
         meetrit te starten; het andere gereedschap zit
         achter ⚙. Niets is weg — het staat alleen niet
         meer vóór het antwoord.

       • WAAROM. De rit van 18-09 stond stil, en dat bleek
         pas achteraf uit een FOUT-regel tussen 130 andere,
         terwijl de opdracht daar een proef voor droeg. Nu
         is dat tijdens de rit te zien.

       • HET SCHERM MEET ZELF NIETS. De balk en de FOUT-regel
         in het verslag komen uit dezelfde aanroep. Blok 5
         legt die twee elke run naast elkaar en meldt het
         als ze uit elkaar lopen (#246).
 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17j (CET) — EEN TAK RIJDEN ZONDER
     HEM LIVE TE ZETTEN

       • 🧪 PREVIEW-BRON. Staat er een preview-adres in het
         beheerscherm, dan kan een beheerder in het
         Admin-menu naar die versie springen. Daar draait de
         code van één tak — getoetst, maar niet live. Zo is
         een nieuwe proef te rijden zonder dat er iets naar
         alle gebruikers gaat.

       • ⚠ EN JE ZIET WAAR JE ZIT. Zolang de app niet op de
         live-bron draait staat er een oranje balk bovenin
         met het adres en een knop terug. Hij is niet weg te
         klikken, en de testrun zet de bron ook in zijn
         verslag — een rit op de verkeerde versie is een rit
         die je opnieuw moet doen.
     Build: 2026-09-17i (CET) — DE VOLGENDE METING KOMT
     UIT DE TABEL

       • 📋 EEN MEETOPDRACHT ZONDER DEPLOY. De testrun haalt
         voor de rit op wat er gemeten moet worden: welke
         sensoren, hoe lang, welke vragen aan de bestuurder,
         en welke waarden binnen welke band horen te vallen.
         Dat staat in de tabel Meetopdracht en niet in de
         build — zo kan er tussen twee ritten iets veranderen
         zonder dat er een versie naar alle gebruikers gaat.

       • 🧱 HET IS DATA EN GEEN SCRIPT, EN DAT IS DE KERN.
         Een opdracht kan sensoren aanzetten en grenzen
         noemen. Hij kan geen code draaien, niets aanroepen
         en niets naar de auto schrijven. Wat er binnenkomt
         wordt eerst gekeurd; een onbekend veld is een
         afwijzing, geen waarschuwing.

       • 🔁 EN DE UITSLAG GAAT TERUG. Elke opdrachtproef
         schrijft zijn uitkomst met de naam van de opdracht
         naar de live-log, zodat buiten de app te lezen is
         welke vraag welk antwoord kreeg.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17h (CET) — DE METING BLIJFT IN BEELD

       • ◱ EEN KLEIN VENSTER IN PLAATS VAN EEN STILLE LUS.
         Schakel je weg terwijl er gemeten wordt, dan blijft
         PidLane als klein venster in beeld: toerental,
         snelheid, koelwater en een stip die met de meting
         meetikt. Zolang hij zichtbaar is, loopt de lus door.

       • 📐 WAAROM DIT WERKT, EN HOE DAT GEMETEN IS. Op de
         achtergrond viel de meting na ~60 s stil; in
         split-screen liep hij 99 s door zonder één gat. Het
         verschil tussen die twee is zichtbaarheid, en dat is
         precies wat dit venster vasthoudt (#228).

       • 🔕 EN HIJ KAN UIT. In het beheerscherm staat
         "Meting in beeld houden (PiP)". Uit betekent: de app
         gaat bij wegschakelen gewoon naar de achtergrond,
         zoals voorheen. Geen nieuwe build nodig — het venster
         staat over de navigatie heen en dat hoort een keuze
         te zijn.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17g (CET) — DE LIVE-LOG ZEGT NU OF
     HIJ IS AANGEKOMEN

       • 📡 HET KANAAL WERD NAGEMETEN AAN DE ANDERE KANT.
         De logtabel telde 722 regels en nul daarvan kwam
         van een testrun, terwijl gewone regels er die
         avond nog in kwamen. Een mislukte verzending ging
         alleen naar de console van een telefoon in een
         rijdende auto — de run zag niets, het verslag zei
         niets, en een lege tabel las als "niets gemeten".

       • ✅ ELKE VERZENDING LAAT NU EEN SPOOR NA. Geslaagd
         of niet, met status, aantal en reden. Blok 5 zet
         een regel klaar, dwingt de verzending af en vraagt
         wat de Worker antwoordde. Niet ingelogd of geen
         logadres is LET OP en geen FOUT: dat is een
         ontbrekende voorwaarde, geen kapot kanaal.

       • 🔍 EN WAT HET NIET BEWIJST STAAT ERBIJ. HTTP 200
         van de Worker zegt dat de lijn er is, niet dat de
         regel in de tabel staat — een onbekende veldnaam
         weigert Airtable zelf.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17f (CET) — EEN STAP DIE DE
     ACHTERGRONDKWESTIE BESLIST

       • ◧ SPLIT-SCREENPROEF IN DE BEGELEIDE RUN. Twee minuten
         met PidLane naast een andere app, stilstaand. Blijft de
         meting lopen terwijl de app zichtbaar is maar niet
         vooraan, dan is beeld-in-beeld een echte oplossing voor
         de bevroren meetlus; stopt hij alsnog, dan helpt alleen
         een native meetlus. Kost geen rit en geen tokens.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17e (CET) — DE AUTO ONTHOUDT WAT HIJ
     LIET ZIEN

       • Ⓢ START/STOP HOEF JE NOG MAAR ÉÉN KEER TE ZIEN.
         Zag de app op deze auto ooit een start/stop-stop, dan
         weet hij dat volgende rit nog — ook als je die rit
         nergens lang genoeg stilstaat. Tot nu toe begon die
         kennis bij elke verbinding weer op nul, terwijl het
         een eigenschap van de AUTO is en niet van de meting.
       • 🧭 HET VENSTER VÓÓR DE ANALYSE VRAAGT DUS MINDER.
         Het voorstel bij start/stop zegt er nu bij wanneer de
         waarneming gedaan is. Nooit "nee" uit stilte: niets
         gezien hebben blijft geen bewijs.
       • 🔒 PER AUTO GESCHEIDEN. Koppel je in de werkplaats
         achter elkaar aan, dan begint de volgende auto schoon —
         net als bij de geleerde bytelengtes en de geleerde
         normalen. Zonder herkende auto blijft alles bij deze
         sessie en wordt er niets weggeschreven.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17d (CET) — DE APP VULT DE START/STOP-
     VRAAG ZELF IN

       • Ⓢ HET VENSTER VÓÓR DE ANALYSE VRAAGT MINDER BLIND.
         Van de drie vragen is start/stop de enige die de app
         zelf kan waarnemen — en sinds de aandrijfbalk dat doet,
         vult hij hem voor, met de reden eronder. Zag hij deze
         sessie een start/stop-stop, dan staat "Ja, actief" al
         aan; zag hij er geen, dan blijft het "weet ik niet".
         Nooit "nee": niet gezien hebben is geen bewijs dat de
         auto het niet heeft.

       • 🧾 EN HET ANTWOORD ONTHOUDT WIE HET GAF. Een voorstel
         dat blijft staan is een antwoord voor de AI maar geen
         keuze van een mens. Het rapport telt die twee nu apart,
         zodat de vraag "wordt dit venster werkelijk ingevuld?"
         (#64) een antwoord houdt in plaats van er een te
         verzinnen.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17c (CET) — DE PROEF SCHOOF, NIET DE APP

       • 🎯 BLOK 5 WEES EEN WERKEND SCHUIFJE AAN ALS DEFECT. De
         testrun van 17-09 meldde dat het handmatige tempo niet
         in pidPollInterval() aankwam: 280 ms werd 308 ms waar
         een verdubbeling hoorde. Het schuifje deed precies wat
         het moest; de proef las zijn ijkpunt bij de automaat en
         die stond al op 55%. Van 55% naar 50% is 10%. Het
         ijkpunt ligt nu in de handmatige stand zelf — eerst
         overnemen, dan 100%, dán 50% — en het interval hoort
         exact te verdubbelen.

       • 🧪 DIE PROEF KON ALLEEN GROEN STAAN BIJ TOEVAL. Dezelfde
         vergelijking stond in de browserproef, en die draait
         zonder bus waar de automaat per definitie op 100%
         staat. Daarom staat de meting nu óók in node, met de
         stand van 17-09 nagebouwd, en houden twee mutaties in
         plmutate.sh hem scherp.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17b (CET) — WAT DOET DE AUTO NU?

       • 🅢 EEN AANDRIJFBALK BOVENIN DE LIVE-WEERGAVE. Eén
         regel die zegt wat de auto op dit moment doet:
         stationair, rijdt op motor, rijdt op accu, start/stop
         actief, motor uit, motor start — of eerlijk "onbekend"
         als de bus wegviel. Bij een hybride staat het
         brandstofdebiet erbij, zodat "rijdt op accu" een
         meting is en geen gevolgtrekking.

       • 🧠 START/STOP EN "NOG NIET GESTART" ZIJN UIT ELKAAR
         GEHAALD. Op één momentopname zijn die identiek: nul
         toerental, nul snelheid, een ECU die netjes antwoordt.
         Het verschil is of de motor deze sessie al gedraaid
         heeft, en dat wordt nu onthouden. Koppel je aan terwijl
         de auto al voor een stoplicht staat, dan weet de app
         het alsnog via de motorlooptijd (011F).

       • 🔋 DE EV-MODUS KLEMDE VAST. Zodra de app vaststelde dat
         er op de accu gereden werd, pauzeerde hij de
         verbrandingsmotor-PIDs — inclusief het toerental,
         terwijl dat juist de enige uitgang uit die modus was.
         De motor kon weer aanslaan zonder dat de app het zag,
         tot de auto stilstond. Toerental en snelheid blijven nu
         altijd meedraaien.

       • ⚖️ DE METING BESLIST, NIET HET KENTEKENVELD. De oude
         EV-detectie sloeg zichzelf over zodra de RDW-gegevens
         "benzine" zeiden, waardoor start/stop er per
         constructie nooit uit kon komen. Dat is omgedraaid.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17b (CET) — DE TESTRUN PRAAT TERUG
     TERWIJL JE RIJDT

       • 📡 ELKE BEVINDING GAAT METEEN NAAR BUITEN. De testrun
         leverde één ding op: een verslag ná afloop, met de hand
         geplakt. Wie onderweg wilde weten of blok 7 al goed was,
         moest stoppen en lezen. Nu schrijft hij tijdens de rit
         weg: het ritnummer bij de start, elke FOUT en LET OP
         zodra hij valt, en per blok een regel met de telling.
         Iemand die meekijkt kan dus zeggen "sla stap 4 over" of
         "rijd nog een keer stevig op" terwijl je nog rijdt.

       • 🔢 ELKE RIT HEEFT EEN NUMMER. Het staat als eigen regel
         in het verslag en gaat met elke weggeschreven regel mee.
         Dat is waarmee je later terugvindt wat er die rit
         gemeten is, en wat je doorgeeft als iemand meeleest.

       • 🧾 NIET ALLES, MET OPZET. Een volle run doet vijftig
         stappen. Die allemaal wegschrijven vult het logboek
         binnen een paar ritten met "ok". Alleen wat je onderweg
         nodig hebt gaat eruit.

       • 🔌 EN HET DERDE ARGUMENT VAN DE LOG DOET EINDELIJK IETS.
         `logToSheets(type, bericht, extra)` nam dat derde stuk al
         sinds het begin aan en gebruikte het nergens. Vijf
         plekken gaven er context in mee — de PID en de reden bij
         een uitschieter, het adapteradres bij een verbinding — en
         dat verdween stilletijd. Nu staat het erbij.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-17a (CET) — "WELK ONDERDEEL?" WEES DE
     VERKEERDE AAN

       • 🔩 EEN TRAGE SENSOR IS NIET KAPOT. Het paneel meldde
         "Sensor levert niets meer — sterke aanwijzing" over het
         brandstofpeil, met "draadbreuk, stekker of sensor"
         erbij. Die sensor wordt elke 60 seconden gevraagd, en
         alles wat langer dan 8 seconden zweeg heette hier een
         defect. De drempel volgt nu het meettempo van de sensor
         zelf, en alleen "gevraagd én niets teruggekregen" telt
         als uitval — stil zijn omdat je nog niet aan de beurt
         bent, niet.

       • 🧮 EEN TELLER HEEFT GEEN DRAAD OM TE BREKEN. "Afstand
         met MIL aan" is een kilometerstand die het stuurapparaat
         zelf bijhoudt. Die en zijn soortgenoten worden niet meer
         als kapot onderdeel aangewezen.

       • 🔑 DE FOUTCODES WORDEN NU ÉCHT GELEZEN. Het paneel keek
         sinds 27-07 in een variabele die niet bestaat. Elke
         controle op een foutcode stond daardoor permanent op
         "onbekend": de halve module deed niets, en dat was van
         buiten niet te zien. Staat er nog geen scan, dan zegt
         het paneel dat nu zelf bovenaan.

       • 🚗 MOTOR UIT IS EEN ANDERE AUTO DAN MOTOR AAN. Met het
         contact aan en de motor uit leest de inlaatdruk de
         buitenlucht, de luchtmassa 0 en het koelwater koud — en
         dat leverde "vacuümlek", "EGR-klep" en "thermostaat" op
         in precies de stand waarin je foutcodes uitleest. Elke
         regel kijkt nu eerst of de motor draait, en hoe lang.

       • 📏 ÉÉN METING IS GEEN OORDEEL. Een laadspanning die even
         inzakt als de koplampen aangaan, of één misgelezen frame
         tegen de eindwaarde van een sensor, is geen diagnose
         meer. Er wordt over een reeks gekeken, en dat meettempo
         van de sensor bepaalt hoe lang die reeks moet zijn.

       • 🧪 EN DE PROEF IN DE ECHTE BROWSER VOND ER NOG EEN.
         Op de demo-auto, die niets mankeert, stond "EGR-klep
         — zwakke aanwijzing" op het scherm, gedragen door één
         enkele hint. Er moet nu iets dragen: twee aanwijzingen
         die elkaar steunen, of één die op zichzelf zwaar genoeg
         is.

       • ➕ TWAALF ONDERDELEN ERBIJ. De verwarming van een
         lambdasonde (eigen zekering — een koude sonde ziet eruit
         als een dode sonde), de achterste sonde apart van de
         regelsonde, tankdop/EVAP, oliedruk, koelventilator,
         gloeibougies, nokkenasverstelling apart van de
         distributieketting, wervelkleppen, secundaire lucht, de
         automaat, U-codes (het netwerk, geen onderdeel) en het
         stuurapparaat zelf.
     Build: 2026-09-16c (CET) — KLEIN GRUT, EN ÉÉN RIT DIE MEER SLUIT

       • 📝 JE KIEST NU ZELF DE BESTANDSNAAM. In het opslaan-
         venster staat een veld boven de opmerking, voorgevuld
         met de naam die je anders ook gekregen had. De extensie
         volgt uit de knop. Een getypte schuine streep, dubbele
         punt of geplakte regel wordt opgeruimd zonder é en ü te
         slopen; leeg laten valt netjes terug in plaats van een
         bestand zonder naam op te leveren (#207).

       • 🔋 BLOK 5 MEET DE BOORDSPANNING. Nieuw: één rit zegt nu
         of de spanning binnen 11,5–15,2 V bleef. Staat 0142 niet
         in je selectie, dan leest de proef hem uit de waakronde.
         Dat is de meting die #217 sluit — vier modules die
         tegelijk in storing gaan is het beeld van onderspanning,
         niet van een verstoorde bus.

       • 🎯 DE CAMPAGNE ZEGT WAT ÉÉN RUN AFMAAKT. Bovenaan staat
         nu welke issues met deze ene rit dicht kunnen en waarop
         dat rust, in plaats van alleen wat er gemeten wordt.

       • 🧹 EEN TESTREGEL DIE NIETS DEED IS WEG. bproef-vinlek.js
         zette window.connected, maar dat is een lexicale binding
         en geen window-eigenschap — de regel leek iets te doen
         en deed niets (#186).

       • ✅ DRIE ISSUES GESLOTEN MET EEN BESLUIT, NIET MET CODE.
         De drempel voor "beweegt" blijft 2%, de renderer die na
         59–60 s stilvalt wordt geaccepteerd, en admin.html blijft
         staan. De redenen staan in §11 — met de heropen-trigger
         erbij, zodat het geen stilzwijgen is (#161, #202, #139).

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-16b (CET) — TWEE MOTORKAPPEN GAAN OPEN

       • ◉ DE WAAKRONDE HEEFT EEN SCHERM. Hij meet al lang de
         sensoren die je niet hebt aangevinkt, maar alles wat
         hij wist paste in één strook stipjes. Nu een eigen
         pagina in het ☰-menu: wat hij is en doet, elke sensor
         die deze sessie gemeten is met zijn laatste waarde en
         het bereik waarin die viel, de bevindingen met reden
         erbij, hoe je hem bedient, en een uitgang — JSON, CSV
         of klembord.

       • 📊 EEN BEREIKMETER PER SENSOR. "87" zegt niets als je
         niet weet of dat bij 0-120 of bij 80-90 hoort. Achter
         elke sensor staat nu een balkje dat de laatste waarde
         tussen de min en max van de definitie zet. Buiten het
         bereik klemt de marker tegen de rand en kleurt oranje.

       • 🧠 DE WAAKRONDE ONTHOUDT NU DE HELE SESSIE. Tot nu toe
         ging bij elke nieuwe ronde alles op de vloer: een
         sensor die drie rondes geleden buiten bereik lag, was
         onvindbaar. Per sensor blijven nu de tellingen, het
         laatste oordeel en het gemeten bereik staan.

       • 📈 DE BULK-RECORDER LEEST ZICHZELF TERUG. Hij legde
         tien uur rijden weg op 1 Hz en kon daar precies één
         ding mee: een NDJSON-bestand maken voor iemand met een
         script. Nu vertelt de app zelf wat erin staat — duur,
         afstand, waar de tijd in ging, gaten in de log, en per
         sensor min/gemiddeld/max met dekkingsgraad.

       • 🗣️ CONCLUSIES IN GEWONE ZINNEN, MET HET GETAL ERBIJ.
         "Tijdens klim was het koelwater gemiddeld 103 °C (200
         regels), tijdens gewoon rijden 88 °C (200 regels) — een
         stijging van 15 °C." Een oordeel zonder het getal
         erachter is niet te controleren, dus dat schrijft hij
         niet. Onder vijftig regels per kant zwijgt de
         klimvergelijking helemaal.

       • 📉 EEN TIJDBALK DIE OP VOLGORDE LOOPT. Rijden, klim,
         stilstand en motor-uit als gekleurde balk in de
         volgorde van de rit — je ziet dus wannéér de klim viel,
         niet alleen hoeveel het er was. Plus een lijngrafiek
         voor snelheid, toerental, koelwater en belasting.

       • 🔒 DE VIN GAAT NIET MEE. De waakronde-export is een
         nieuw uitgaand pad; het voertuigdossier gaat er zonder
         VIN in. Een test met een volledig dossier mét VIN
         bewaakt dat, en plmutate.sh zet het lek terug als
         tegenproef.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-16a (CET) — DE VERBINDING HEEFT EEN SCHERM

       • 🔌 TIK OP DE OBD-CHIP EN JE ZIET DE VERBINDING.
         Verzoeken per seconde, responstijd, bezetting, fout-
         graad, onvolledige antwoorden, herhaalde frames, twee
         grafieken over twaalf minuten, en wat de automaat deed
         mét de reden per stap. Daar stond tot nu toe één vraag:
         "OBD-verbinding verbreken?" — de enige plek waar de
         verbinding zichzelf toonde, en uitgerekend met de vraag
         die je niet wilde stellen. Verbreken zit nu onderaan
         het paneel.

       • ✋ HET TEMPO KAN OVER. Automaat blijft de standaard,
         maar je kunt hem overnemen: tempo in zes stappen en
         het aantal PIDs per verzoek op 1, 2 of 3. De automaat
         blijft ondertussen meten, dus je ziet wat hij van de
         bus vindt terwijl hij niet ingrijpt.

       • ⏱ EN ER ZIT EEN SNELHEIDSTEST IN. Veertig seconden,
         vier trappen, en hij meet solo én batch. Dat verschil
         is de hele reden dat hij bestaat: op een goedkope
         adapter was het eerste getal 0% en het tweede 35%.
         Daarna volgt een advies met het rekenwerk erbij.

       • 🩹 EEN HERHAALD FRAME LEVERT GEEN VERZONNEN GETAL MEER
         OP (#210). Een goedkope ELM327-kloon zet soms een
         tweede lengte-indicator midden in een antwoord. De
         parser plakte dat frame aan dezelfde hexstroom, en één
         keer vulden die echobytes de opgegeven lengte precies
         af: er kwam 166,51 g/s luchtmassa uit terwijl een losse
         meting in dezelfde seconde 1,45 gaf. Geen waarschuwing,
         binnen de harde limiet, dus overal doorheen. Hij stopt
         nu bij het tweede bericht, en op een afgekapt antwoord
         mag een sensor niet meer ingekort worden om te passen.
         Een gat dat je ziet in plaats van een getal dat je
         gelooft.

       • 📉 DE GROEP KRIMPT OP DE ECHO (#211). Drie PIDs van één
         byte passen niet in één CAN-frame; twee meestal wel.
         De automaat verkleint nu op herhaalde frames — niet op
         de foutgraad, want die telt een ontbrekende PID met
         opzet niet mee. Hij zakt niet door naar 1: dat
         verdrievoudigt het aantal verzoeken en die keuze hoort
         bij een mens.

       • 📋 EN DRIE DINGEN IN HET TESTRUNVERSLAG. Blok 10 noemt
         nu ook het percentage onvolledige antwoorden (#212),
         de rustmeting gooit mislukte prikken niet meer stil weg
         en meldt een herverbinding middenin (#213), en de
         waarschuwing in de kop rekent vanaf de laatste meting
         in plaats van vanaf de start van de run (#214).

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-12a (CET) — DE BUNDEL HEET COM.PIDLANE.APP

       • 📦 DE PAKKETNAAM IS COM.PIDLANE.APP. De Play Console
         weigerde de inzending met "Voer een geldige pakket-
         naam in". De bouwketen bleek in orde — hij zette
         netjes door wat er in de config stond — maar die
         naam was `app.pidlane.obd`, en `app` als eerste deel
         bootst de .app-TLD na van een domein dat niet van
         ons is. Play wil omgekeerd domein.

       • 🚧 EN ER STAAT NU EEN POORT OP. De pakketnaam ligt na
         de eerste geslaagde upload onomkeerbaar vast, en was
         het enige veld in de bundel waar niets naar keek.
         `test-nativeschil.js` toetst de vorm vóór elke commit;
         de bundelstap leest hem uit het samengevoegde manifest
         en legt hem naast `capacitor.config.json`.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11k (CET) — UITLOGGEN VRAAGT NIETS MEER

       • 🚪 UITLOGGEN GAAT WEER. Als admin kwam er eerst een
         venster met de vraag of de volledige log bewaard
         moest worden. In de Android-APK bleef dat venster
         staan, waardoor er nooit werd uitgelogd. De vraag is
         weg: uitloggen logt uit. De log bewaren doe je vooraf
         met de hand als je hem nodig hebt.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11j (CET) — LICHT THEMA WEER UIT

       • 🌓 DE THEMAKEUZE IS TERUGGEDRAAID (#141). Licht
         aanzetten maakte koppen onleesbaar: een groot deel
         van de app schildert zijn eigen donkere achtergrond,
         terwijl de tekst erop wel meeschakelt naar zwart.
         57 plekken, dus dat is een eigen ronde. Wie vandaag
         Licht koos, start weer gewoon donker.

       • ✅ DE REST VAN DE VORIGE OPLEVERING BLIJFT. Opslaan
         zonder deelvenster, de tip op het juiste moment, de
         bushouder in het verslag en de contrastreparaties
         staan er gewoon — die zijn in het donkere thema
         gemeten en beter geworden.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11i (CET) — THEMAKEUZE TERUG, EN OPSLAAN KOST DE VERBINDING NIET MEER

       • 🎨 LICHT OF DONKER, JE KIEST HET ZELF (#141). Het
         lichte thema was volledig uitgewerkt en onbereikbaar:
         één regel zette de app altijd op donker. Nu staat de
         keuze in het ☰-menu, naast de tekstgrootte. Donker
         blijft de standaard — niemands app slaat zomaar om.

       • 👁 ELKE TEKST HAALT NU 4,5:1. Nagemeten over het
         hoofdscherm en zes vensters, in beide thema's. Er
         waren er twee die het niet haalden, allebei een
         kleur die met de hand was opgeschreven in plaats
         van uit het thema kwam.

       • 💾 OPSLAAN TIJDENS EEN RIT KOST DE VERBINDING NIET
         MEER (#132). De deelkaart van Android duwt de app
         naar de achtergrond, en dat sloopt de adapter-
         verbinding binnen seconden — zeven van de zeven keer
         gemeten. Staat er een verbinding, dan gaat het
         bestand nu rechtstreeks naar Documenten/PidLane.
         Zonder verbinding blijft de deelkaart gewoon.

       • 💡 DE TIP OVER DUBBELTIKKEN KOMT OP HET JUISTE
         MOMENT (#145). Hij verscheen bij het opstarten, op
         een scherm zonder tegels — en daarna nooit meer.
         Nu bij het openen van de Live view.

       • 🔎 HET TESTVERSLAG NOEMT DE BUSHOUDER (#159). Bij een
         lange wachttijd op de bus stond er wel hoeveel
         milliseconden, maar niet achter wie. Nu allebei.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11h (CET) — TEKSTGROOTTE L SNIJDT NIETS MEER AF

       • 🔠 DE ONDERKANT VIEL WEG BIJ L (#192). Op een scherm
         van 640px tekende de app er 723 — 83px buiten beeld,
         inclusief de knop "start analyse" na het verbinden.
         Oorzaak: de zoom vermenigvuldigt het resultaat van
         een berekening, maar de schermhoogte erin niet.

       • 📏 S WON ER OOK BIJ. Daar bleef 59px onderaan
         ongebruikt. Alle drie de maten eindigen nu op
         precies dezelfde rand, boven de navigatiebalk.

       • 🧱 ÉÉN TOKEN VOOR DE BALKHOOGTE. De topbalk en de
         ruimte eronder rekenden met verschillende getallen
         zodra L aanstond. Dat verschil was exact wat er
         onderaan wegviel.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11g (CET) — HET RITRAPPORT KOMT ER, OOK NA EEN ONDERBREKING

       • 🚗 GEEN RAPPORT NA EEN RIT MET EEN GAT (#196). Ging de
         app tijdens de rit naar de achtergrond, dan viel het
         ritrapport om vóór de AI-call: dertien minuten meten
         en één regel in het logboek. De onderbrekingen staan
         nu in hun eigen lijst, los van de fases.

       • 📊 DE AI KRIJGT DE CIJFERS DIE IN HET RAPPORT STAAN.
         Tot nu ging alleen het gemiddelde per sensor mee,
         terwijl het tekstbestand min en max wél had. Een
         piek van 4200 rpm onder een gemiddelde van 1500 was
         voor het model onzichtbaar. Nu min, max én het
         aantal metingen.

       • 📍 EN WAAR HET GAT ZAT. Per fase staat erbij hoeveel
         seconden er weggevallen zijn. Zonder die plaats
         leest een dun gemeten fase als een sensor die
         uitvalt — een vals alarm met een factuur eronder.

       • 🔍 DE PROEFRIT VOOR DE KOOPCHECK GAF LEGE BEVINDINGEN
         DOOR. Hij las twee velden die nooit gevuld worden,
         dus het aankoopoordeel kreeg fasenamen zonder
         inhoud — en omdat die regel niet leeg was, viel het
         niet op. Nu gaat de echte fase-duiding mee.

       • 🔊 EEN MISLUKTE ANALYSE ZEGT NU WAAROM. Het foutblok
         schreef bij élke fout "geen AI beschikbaar", ook bij
         een crash. Daardoor was deze bug anderhalve dag
         alleen als één logregel zichtbaar.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11f (CET) — ELKE ANALYSE ZEGT NU WAT ZE WILDE METEN

       • 🎯 DE DEKKING PER ANALYSE (#188). Twaalf analyses
         geven nu door welke sensorset ze wilden meten — de
         naam die ze tóch al noemden. Het rapport krijgt
         daardoor te horen: dit had ik nodig, dit kreeg ik,
         en van de rest waaróm niet.

       • 🚫 TWEE PADEN MET OPZET NIET. De verbindingsvraag
         gaat niet over sensordata. En de oorzakenlijst van
         Smart Diagnose vraagt om pure JSON — daar zou een
         model dat netjes uitlegt wat het niet beoordeeld
         heeft, een antwoord opleveren dat de app weggooit.

       • 🔤 EEN TYPEFOUT IN EEN PROFIELNAAM IS NU ZICHTBAAR.
         Die verliest anders stil de hele dekking van dat
         pad, tot iemand die ene knop indrukt. De tests
         lezen de bron en betrappen hem; blok 5 doet
         hetzelfde op de rit.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11e (CET) — DE AI HOORT NU HOE GOED DE METING WAS

       • 📦 DE AANLEVERING (#188). De app wist allang hoe goed
         zijn eigen meting was — gaten, herverbindingen, de
         tijd dat hij op de achtergrond stond, welke sensor
         te vertrouwen is. Dat ging naar één lezer: het
         testrunverslag. De AI-analyse kreeg er niets van
         mee, en een gat van twee minuten leest dan als een
         sensor die uitvalt.

       • 🔍 WELKE SENSOREN ONTBRAKEN, EN WAAROM. Elke analyse
         krijgt nu een dekkingslijst mee: wat had ik nodig,
         wat leverde data, en van de rest de reden — de auto
         heeft hem niet, hij stond niet in je selectie, of
         hij gaf geen antwoord. Die drie vragen om een ander
         advies. En de harde regel eronder: een sensor die
         ontbreekt is NIET beoordeeld, dus daar hoort geen
         "in orde" over te staan.

       • 🕳️ EEN GAT KRIJGT ZIJN NAAM. Viel het terwijl de app
         op de achtergrond stond, dan is het de telefoon;
         stond de app in beeld, dan is het de adapter of de
         bus. Een sprong of een nul rond een herverbinding
         gaat als MEETARTEFACT mee en niet als defect.

       • 💶 EN HET KOST NIETS ALS ER NIETS TE MELDEN VALT. Is
         er niet gemeten en vraagt niemand een analyse, dan
         blijft het blok leeg — een verbindingsvraag betaalt
         niet voor meetcontext die er niet is.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11d (CET) — DIEP ZOEKEN GEEFT GEEN VALSE DIP MEER

       • 🔎 DE DIP BIJ DIEP ZOEKEN (#191). De sweep over 96
         PIDs levert met opzet lege antwoorden op — de meeste
         bestaan niet op jouw auto. PLBus telde ze als fout
         (PLBusGate dicht, waakronde meldde gezonde sensoren
         als uitgevallen) en de BT-laag las ze als een dode
         socket. Gemeld uit het gebruik: dat gaf meerdere
         waarschuwingen in rapporten.

       • 🔒 DE SWEEP CLAIMT NU DE BUS EN ZET DE SCANVLAG. Die
         vlag bestond al sinds 04-09 maar was op één plek
         aangesloten. Nu ook hier — en de pollus meet er niet
         meer doorheen, en andersom.

       • 🫀 MET EEN HARTSLAG ALS VANGNET. De scanvlag zet de
         dode-socket-detectie uit, dus stuurt het slot elke
         60 commando's (of na 25 lege op rij) een ATI en
         breekt af als die twee keer niets teruggeeft. Zonder
         dat ruil je valse waarschuwingen in voor een scan
         die stil doorploetert op een verbinding die weg is.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11c (CET) — HET VERSLAG ZEGT WELKE APK HET IS

       • 📦 EEN REGEL "APK : build N" IN DE KOP (#18). Twee
         keer op één dag stond de vraag of een meting op de
         nieuwe schil of op de oude draaide, en het verslag
         gaf geen antwoord: TESTRUN_VERSIE en APP_VERSION
         komen allebei uit de webpagina en zijn op elke APK
         gelijk. Een native wijziging zit alleen in de schil.

       • ⚠️ EN BLOK 5 ZEGT HET VÓÓRAF. Loopt de schil achter
         op wat er in R2 ligt, dan is dat een LET OP met het
         aantal builds erbij — een kop lees je pas als de rit
         al gereden is. Een zelf gebouwde schil die vóórloopt
         wordt ook gemeld: dat mag, maar wat je meet heeft
         dan niemand anders.

       • 🚫 EN "NIET TE VERGELIJKEN" IS GEEN "JE BENT BIJ".
         Ontbreekt de build of antwoordt de Worker niet, dan
         is de achterstand null en geen 0, met de reden erbij.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11b (CET) — DE CPU BLIJFT NU OOK WAKKER

       • 🔋 EEN WAKE LOCK ERBIJ (#18). De meetdienst hield het
         proces uit de cached-toestand, maar niet de CPU
         wakker. Gemeten op de eerste rit: bij 77 s en 310 s
         weg liep de hartslag perfect (78/78 en 310/310
         slagen), bij 485 s haalde hij er 373 van de ~485 met
         een gat vanaf 3,7 minuten — ruim na de
         schermtime-out. De dienst neemt nu een partial wake
         lock. Prijs: met het scherm uit blijft de CPU wakker
         zolang je verbonden bent.

       • 📏 DE RENDERER WORDT STILGEZET, NIET AFGEKNEPEN. 310 s
         weg, 251 s aaneengesloten stilte in de WebView — bij
         throttling was de grootste stilte ~60 s geweest. De
         aanlooptijd is drie keer gemeten op 59, 59 en 60 s,
         ongeacht hoe lang de app wegblijft. Daarmee is
         picture-in-picture de volgende stap en een volledig
         native meetlus waarschijnlijk niet nodig.

       • ⚖️ DE MELDING BEWEERDE ALWEER TE VEEL. 34 s stilte in
         een afwezigheid van 485 s werd gemeld als "het hele
         proces is bevroren", terwijl het proces 222 s liep en
         daarna nog 150 keer tikte. Dezelfde vorm als de fout
         van 08-09, drie dagen later in nieuwe code. De duiding
         noemt nu de verhouding en houdt een hapering en een
         bevriezing uit elkaar.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-11a (CET) — DE METING LOOPT DOOR ALS JE WEGSCHAKELT

       • 🛰️ EEN NATIVE MEETDIENST ACHTER DE APP (#18).
         Android bevriest de app op de achtergrond: 02-09
         stationair 36 s doorgelopen en toen 84 s stil, 09-09
         rijdend 50 s en 132 s. Er draait nu een foreground
         service zolang de adapter verbonden is, met een
         melding in de statusbalk. Die houdt het proces uit
         de cached-toestand, en daarmee buiten het bereik van
         de freezer die dit veroorzaakt.

       • 💓 EN HIJ MEET ZICHZELF NA. Een foreground service
         helpt tegen een bevroren PROCES, niet tegen een
         WebView die Chromium afknijpt — en van buiten zien
         die twee er identiek uit. De dienst heeft daarom een
         eigen hartslag naast die van de pagina. Twee tellers
         over hetzelfde venster: liep native door terwijl de
         webview stillag, dan is dit niet genoeg en volgt
         picture-in-picture. Dat is een meting en geen gok.

       • 🧾 EN DE BUNDEL WORDT EROP NAGEKEKEN. De poort op
         het samengevoegde manifest eist de service, zijn
         type (connectedDevice), exported=false en de
         permissie die bij dat type hoort. Android 14 weigert
         startForeground() als die niet kloppen — dat merk je
         anders pas als iemand verbindt.

       • 📱 WAT NOG NIET GEMETEN IS: of het op een toestel
         werkt. Dat is de bevinding van de eerstvolgende rit.
         De achtergrondstap vraagt er nu naar, en om het enige
         dat de app zelf niet kan zien: stond de melding er.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10g (CET) — DE BUNDEL VRAAGT WAT HIJ VERKLAART

       • 📍 DE .AAB VROEG LOCATIE OP ELKE ANDROID-VERSIE.
         Beide BT-plugins declareren ACCESS_FINE_LOCATION en
         ACCESS_COARSE_LOCATION zonder maxSdkVersion. Het
         app-manifest noemde ze niet, dus nam de merge die
         variant over — terwijl Data safety geen locatie
         verklaart. De injectie zet ze er nu bij met
         maxSdkVersion=30.

       • 🔍 EN TWEE TOETSEN ZEIDEN VAN NIET. De CI-controle
         las het app-manifest, dus de invoer van de merge:
         nul regels gevonden, "OK" gemeld. test-geen-gps.js
         liep met .every() over diezelfde lege lijst. De
         controle staat nu na bundleRelease op het
         samengevoegde manifest en eist dát de permissie er
         is; de test eist beide regels en draagt zijn eigen
         tegenproef.

       • 💶 GEEN KOOPKNOP MEER IN DE PLAY-SCHIL. De
         Tikkie-link komt uit Airtable, dus één veld kon een
         betaalroute buiten Play om in de beoordeelde app
         zetten — zonder commit, gate of build. _betaallink()
         houdt hem in de schil tegen, ook als de detectie
         stukgaat. De browser houdt de link.

       • ✅ §16A BELOOFT ALLEEN WAT EEN TEST DEKT. De regel
         over koopknop en APK-distributie noemde een bestand
         dat daar niets van toetst. test-schilgrenzen.js doet
         het nu wel, met tegenproeven.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10f (CET) — INLOGGEN KOST GEEN TOKENS

       • 💳 ELKE LOGIN KOSTTE PRECIES ÉÉN CREDIT. Het saldo
         stond op 40 en na het inloggen op 39, zonder dat er
         één analyse gedraaid was. Inloggen zelf raakt het
         tegoed niet — de controle erachter wel: die deed een
         echte AI-call om "🤖 AI-sleutel ✓" te kunnen tonen,
         en een AI-call kost minstens één credit, ook eentje
         die drie woorden terugkrijgt.

       • 🔑 DE CONTROLE GAAT NU LANGS /v1/ping. Die loopt door
         dezelfde poorten — is er een sessie, mag deze rol AI
         gebruiken, staat de sleutel in de Worker — maar raakt
         het model niet aan. De chip belooft daarmee nog
         precies hetzelfde en kost structureel niets.

       • 🧾 WAAROM DAT NU PAS OPVIEL. Het reviewaccount voor
         de Play-review krijgt tegoed mee, en een reviewer
         logt vaker in dan hij analyseert. Dat is het saldo
         dat op zijn moment niet leeg mag zijn.

       • 🧪 EÉN LOGIN DOOR DE ECHTE KETEN, met tegenproef.
         De test laat de app, de router en de handler alle
         drie echt draaien en kijkt naar het saldo; ernaast
         gaat dezelfde login via de oude route, en dan staat
         er 39. Zonder die tweede helft bewijst de eerste
         alleen dat er niets gemeten is.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10e (CET) — KUN JE ERBIJ, OF PAST HET

       • 📏 DE ONDERRAND-PROEF MELDDE ELKE RIT FOUT terwijl er
         niets aan de hand was. Hij vroeg of het werkscherm
         binnen de vouw PASTE; op een pagina die scrollt is
         dat altijd onwaar en nooit iets waard. De bestuurder
         zag in de toestelronde van 10-09 "Alles vrij — er
         valt niets weg", en dat was het antwoord waar de
         proef zelf sinds 01-09 om vroeg.

       • 🔎 DE SCROLLRUIMTE TELT NU MEE. Kun je nog omlaag,
         dan komt de onderrand mee omhoog. Alleen wat ook
         volledig uitgescrold achter de navigatiebalk blijft
         staan, is nog een bevinding — dat is #58 zoals het
         ooit gemeld werd.

       • 🧪 DE TWEE HELFTEN ZIJN APART GETOETST. De regel in
         node, met de echte getallen van de rit en een
         tegenproef; de meting in de browser, waar de proef
         de situatie zelf forceert met 600px vulling. Een
         scrollmeting die stilletjes 0 teruggeeft laat elke
         pagina weer rood staan, en dat is nu zichtbaar.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10d (CET) — WELK GAT BETEKENT WAT, EN
                                WIE LEEST HET

       • 🚗 EERST WAT WERKTE. Twee ritten met de oogstpoort en
         het meetgat erin. De rijstap sloot na 2 minuten in
         plaats van tien af te dwingen; blok 14 wees 89 s
         loopgat aan de achtergrond toe en 35 s meetgat aan de
         adaptertrek; en de drie meetcontextvragen kwamen vóór
         het scherm en haalden de prompt (#64 beantwoord).

       • 🔌 DE ADAPTERSTAP LAS ALLEEN HET LOOPGAT — juist het
         gat dat een losgetrokken adapter níét maakt. Hij
         meldde "PLRit ziet geen gat" terwijl er 35 s meetgat
         stond. Vierde lezer van dezelfde teller; nu telt hij
         allebei mee.

       • ⏱️ DE #19-PROEF EISTE NOG TIEN MINUTEN én vier
         aanvragers. De rit viel af op de klok, de toestel-
         ronde op de aanvragers: geen enkele ronde haalde hem
         nog. De omstandigheden staan er nu als context bij
         in plaats van als drempel.

       • 🌫️ MEETGATEN KREGEN GEEN DUIDING. Bij een afgeknepen
         achtergrond tikt de lus door zonder loopgat, maar
         staat de data stil — en dat werd aan "de adapter of
         de bus" toegeschreven. Binnen de achtergrond is het
         nu de afknijping (#18), erbuiten pas de bus.

       • 🧪 EN DE TESTRUN MAAKTE ZIJN EIGEN GAT. De guard die
         tijdens een run niet bemonstert, returnde vóór de
         kloktik werd bijgewerkt: na een run van 70 s stond er
         een loopgat van 75 s, en het verslag stuurde je naar
         de bus. Nagemeten en met een tegenproef vastgelegd.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10b (CET) — HET MEETGAT NAAST HET LOOPGAT

       • 🔌 EEN ADAPTER DIE ZIJN VOEDING VERLIEST, GEEFT NU
         EEN MEETGAT. Op de rit van 10-09 bleef `connected`
         true terwijl de adapter 39 s weg was — een BT-SPP-
         socket sterft niet, dus de meetlus (PLRit) bleef
         gewoon om de 5 s tikken. Het bestaande loopgat meet
         alleen of díe lus zelf stilstond en zag er daarom
         niets van: 0 gaten bij een echte onderbreking (#133).

       • 📊 GEEN NIEUWE BRON, ALLEEN ÉÉN NIVEAU HOGER OPGETELD.
         Een tik waarin geen enkele al bekende PID-stempel
         verschuift is nu een meetgat, uit dezelfde telling
         die er al stond. Blok 14 meldt loopgat en meetgat
         voortaan apart en zegt welke van de twee bij een
         herverbinding hoort: de achtergrondkwestie (#18) of
         de adapter en de bus (#133).

       • 🧊 EEN BEVRIEZING IS GEEN MEETGAT. Bij bevriezen staan
         de pollus en de tiklus samen stil, dus de eerste tik
         terug leest oude stempels. Nagemeten: 90 s bevriezing
         gaf een loopgat van 90 s én een meetgat van 5 s — en
         dan wijst het verslag tegelijk naar de achtergrond en
         naar de bus. De tik die zelf een loopgat boekt,
         oordeelt niet meer over de data.

       • 🧪 DE #133-PROEF IN BLOK 5 TELT NU OOK MEE. Die toetste
         eerst alleen het loopgat tegen het oordeel over de
         meetkwaliteit, en had de rit van 10-09 zelf niet
         gevangen. De #75-regel eronder ("herverbinding zonder
         enig gat") kende ook alleen het loopgat en noemt nu
         allebei. plmutate.sh bouwt drie nagemaakte fouten
         terug: de openingstik die zichzelf als meetgat meldt,
         een meetgat dat na herstel blijft doorgroeien, en de
         bevriezing die alsnog naar de bus wijst.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10c (CET) — DE RIT KOST ALLEEN NOG WAT
                                EEN RIT KOST

       • ⏱️ DE TIEN MINUTEN ZIJN WEG. De rijstap eiste ze voor
         #29 — "vijf pogingen plus vijf herkansingen" — en dat
         issue is op 02-09 gesloten mét een node-test als
         tegenproef. Geteld over alle vijftien stappen: negen
         noemden een issue als reden, en zeven daarvan waren
         dicht (#19, #15, #29, #68, #66, #79, #58).

       • 🌾 DE RIJSTAP SLUIT NU OP DE OOGST. Niet "hoe lang
         reed je" maar "is het binnen": snelheid bewezen,
         spreiding op de MAP gezien, en elke meet-PID uit de
         selectie twee keer ververst. Je ziet tijdens het
         rijden wat er nog mist. Een punt dat op deze auto
         niet te halen is, blokkeert niet.

       • 🚗📱 TWEE RONDES UIT ÉÉN LIJST. De meetrit bevat
         alleen wat een rijdende auto nodig heeft. De rest —
         de schermoordelen, het logboek en de meetcontext-
         vragen — is een toestelronde die stilstaand draait.
         Elke stap zegt zelf wat hij nodig heeft en welke
         issues hij voedt, en het verslag sluit af met wat
         déze ronde werkelijk heeft opgeleverd.

       • ✂️ DE OPTREKSTAP IS WEG. Blok 14 leidt de turbovraag
         al af uit de min/max van PLRit en had die markering
         nooit nodig. Wat de stap wél deed, staat nu als punt
         in de oogstpoort — zonder aparte stop.

       • 🪟 DE DRIE MEETCONTEXTVRAGEN OPENDEN ACHTER HET
         TESTRUNSCHERM. Dat scherm staat op z-index 9980, het
         vragenvenster op 9920 en het logboek op 9975. De
         proef van #64 mislukte daarop: de vragen wáren
         geopend, alleen onzichtbaar. Het scherm zakt nu
         onder een venster zolang die stap loopt.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-10a (CET) — DE METING BLIJFT DE METING

       • ✂️ LAAG 2 EN 3 VAN DE MEETKETEN ZIJN WEGGEHAALD.
         Ze stonden één dag aan (2026-09-09c hieronder) en
         hebben daarvóór, sinds de eerste commit in deze repo,
         nooit gedraaid. Wat die dag opleverde beslist dit:
         laag 2 is inert op zeven van de negen PIDs — koelwater
         vuurt pas bij een sprong van 89,3 °C terwijl de rit van
         09-09 5 °C bewoog, en in vier minuten over 31 sensoren
         sloeg het filter één keer aan: de testrun die er zelf
         200 °C in duwde.

       • 🔌 EN WEGGOOIEN BETEKENT HIER MEER DAN HET LIJKT. De
         meetlus kent maar twee uitkomsten: een waarde, of NO
         DATA van de ECU. Een gefilterde meting werd dus als NO
         DATA geboekt — geen stempel, een gat in de reeks, en
         via de kwaliteitsscore uiteindelijk opruimen van de
         sensor. Niet te onderscheiden van een dode bus, precies
         de verwarring van #133. Op accuspanning was het filter
         niet inert maar verkeerd: drempel 0,8 V tegen een
         gemeten ritswing van 2,76 V.

       • 🌡️ LAAG 3 MIDDELDE OVER TWEE MONSTERS. Koelwater komt
         als hele graden van de ECU (A−40); de app sloeg daarna
         89,5 op — een waarde die de sensor niet kán geven. Dat
         is meetgetrouwheid inleveren voor ruisonderdrukking die
         op een signaal met 5 °C bereik niets te onderdrukken
         had. Laag 1 (fysieke grenzen) en 1b (opvallend maar
         echt) blijven; die doen wél iets.

       • 🔁 DE TOETSEN ZIJN OMGEDRAAID: niet "wordt er gefilterd"
         maar "komt de meting ongewijzigd door". plmutate.sh
         bouwt allebei de lagen terug als mutatie — geen
         verzonnen fout, die code stond er tot vandaag.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-09c (CET) — HET SPIKE-FILTER STOND UIT
                                VOOR ÁLLE SENSOREN

       • 🧪 LAAG 2 EN 3 VAN DE MEETKETEN DRAAIEN WEER (#158).
         FILTERED_PIDS stond op suffixen ('05') terwijl
         validateAndSmooth() de volledige pid toetst ('0105')
         en de meetketen die vorm doorgeeft. De opzoeking miste
         dus altijd: spike-filter en smoothing draaiden nergens.
         Gemeten op de rit van 09-09 — 200 °C koelwater kwam er
         ongefilterd doorheen, want laag 1 vangt alleen wat
         fysiek onmogelijk is en 200 valt binnen -40…215.

       • 🔑 DE TABEL VOEGT ZICH NAAR DE REST, NIET ANDERSOM.
         Niet een .slice(2) erbij in datalog.js, maar de tabel
         op volledige PIDs: PID_HARD_LIMITS, pidVals, pidHist
         en getPidDef() zijn dat allemaal al, en die vier worden
         in dezelfde regels gebruikt. Bijvangst: een suffix is
         dubbelzinnig over modes heen ('05' is 0105 én 0205), en
         smoothing over een freeze frame is zinloos.

       • 🔍 TWEE TOETSEN VIELEN OM TOEN HET FILTER AANGING, EN
         DAT IS HET BEWIJS DAT HET DAARVOOR NIETS DEED. "Koel-
         water precies op 215 mag door" gaf 152,5 — het gemid-
         delde van 90 en 215. Allebei meten nu op een verse
         reeks, zodat ze weer laag 1 meten in plaats van laag 3.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-09b (CET) — ÉÉN LIJST DIE DE RIT STUURT

       • 🧭 DE MEETCONTEXT EN HET ADAPTERGAT ZIJN NU STAPPEN
         IN DE BEGELEIDE RUN. Ze stonden als tekst in CAMPAGNE
         en gebeurden daarom niet: de rit van 09-09 volgde de
         begeleide run — dertien eigen stappen, waar deze twee
         niet in zaten. Gevolg: #64 meldde "het venster is niet
         beantwoord" en #133 kwam op "ok" zonder ooit onder
         spanning te staan. De meetcontextstap opent het venster
         los (kost geen tokens) en toetst of een gegeven antwoord
         de promptregel haalt; de adapterstap laat je de stekker
         er met opzet uittrekken en kijkt of het gat doorkomt in
         het oordeel over de meetkwaliteit.

       • 📐 EN DE VOLGORDE IS EEN EIS GEWORDEN. meetcontext vóór
         adapterlos (de vragen beantwoord je met een verbinding
         die nog heel is), slimweergave vóór adapterlos (het
         zelfgemaakte gat vervuilt precies de reeks waarop #66
         beoordeeld is), en allebei vóór het meten. Vastgelegd
         in test-begeleid.js, met twee tegenproeven. CAMPAGNE
         somt ze niet meer op maar wijst ernaar — twee lijsten
         met ritstappen naast elkaar is de vorm die §11 al twee
         keer de kop kostte.

       • 🔧 #66: DE IJKVRAAG SCHEIDT NU EEN STILSTAANDE REEKS
         VAN EEN TE GROVE DREMPEL. De proef sloeg op zijn eerste
         rit alarm en had ongelijk: stationair op 652 rpm gaf
         het toerental 108 bereik tegen een drempel van 160 —
         geen kapotte reeks maar een normale stationairloop.
         Bereik nul bij draaiende motor blijft FOUT; bereik
         onder de drempel is voortaan LET OP met het getal
         erbij, want dat is de meetwaarde waar #66 om vroeg.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-09a (CET) — DE RIT SCHRIJFT ZICHZELF OP

       • 📋 DRIE PROEVEN IN BLOK 5 LEGGEN VAST WAT TOT NU TOE
         VAN OPLETTEN AFHING. Zes open issues wachtten op een
         rit, en in alle zes stond het gevraagde als "kijk of
         het klopt". Kijken is geen meten: wat er van zo'n rit
         terugkomt is een herinnering, en die is er de volgende
         ronde niet meer. Blok 5 noteert nu per sensor het
         gemeten bereik tegen de beweeg-drempel (#66), of een
         beantwoorde meetcontext de AI-prompt werkelijk haalt
         (#64), en of een weggevallen verbinding in het oordeel
         over de meetkwaliteit terechtkomt (#133). Alle drie
         met een echte faaltoestand erin — een blok dat alleen
         kán rapporteren wordt na twee ritten niet meer gelezen.

       • 🗺️ EN DE CAMPAGNE IS ÉÉN RIT GEWORDEN IN PLAATS VAN
         ZES. Zes momenten in één rit, geordend op wat elkaar
         niet in de weg zit: eerst wat stilstaand kan, dan wat
         rijdend moet, en de twee die de verbinding bewust
         stukmaken helemaal aan het eind — want daarna is de
         meetreeks niet meer schoon voor de stap ervoor. De
         DID-sweep van de kaartmaker gaat op de lange baan
         (1,9 uur, en F4A6 is gemeten en bestaat niet); de
         km-standmodule wordt een checklist en vraagt geen
         meetrit.
     Build: 2026-09-08f (CET) — DE KOSTENRAMING HING AAN HET
                                PLAFOND

       • 💶 DE GESCHATTE KOSTEN VOLGEN NU DE UITVOER IN
         PLAATS VAN HET MAX_TOKENS-PLAFOND. Die raming staat
         in het kostenvenster én is de poort die een analyse
         blokkeert bij te weinig tegoed. Hij rekende met
         plafond × uitvoerfactor, dus het plafond verhogen
         verviervoudigde de geschatte kosten en zou klanten
         buitensluiten voor een analyse die in werkelijkheid
         niets duurder is — je betaalt op wérkelijke uitvoer.
         Twee dingen maakten dat erger: een afgekapt rapport
         duwde die factor naar 1,0 (dan ís de uitvoer gelijk
         aan het plafond), en het bijstelgewicht 1/(n+2)
         bevriest na honderd calls op ~0,01. Er wordt nu op
         absolute gemeten uitvoer gekalibreerd, per plafond,
         met een bodem onder het gewicht. Een vers toestel
         raamt precies zoals eerst; een bestaande opslag
         vult zichzelf aan.

       • 🔎 WAAROM DIT ER MOEST KOMEN VOORDAT ER IETS ANDERS
         KAN. Gemeten: kapt een rapport af op het plafond,
         dan stuurt de app de volledige invoer nog een of
         twee keer opnieuw — 2,21× en 3,64× — elk als eigen
         afboeking. De fix daarvoor is het plafond verhogen,
         en dat kon niet zolang datzelfde plafond de
         kostenraming stuurde. Het plafond zelf blijft deze
         ronde staan.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-08e (CET) — DE WACHTER MAT DE KNOP EN
                                NIET DE TEKST

       • 📐 DE ONDERSTE REGEL VAN HET RUN-VENSTER VALT NIET
         MEER ACHTER DE ANDROID-KNOPPEN (#144). De onderrand
         van dat paneel stond op een vaste 16px en telde de
         knoppenbalk niet mee. Sinds #123 hangt de
         bevindingenschakelaar mét zijn uitleg onderaan, en
         op een kort scherm gaat de bak daardoor scrollen —
         dan lag die laatste regel er deels achter.

       • 🔍 EN WAAROM DE PROEF DIE ER AL WAS HEM LIET LOPEN.
         bproef-schermranden.js bewaakt dit sinds #71, en
         het Run-venster stond er al in, met de conclusie
         "had geen --pl-sab in de bron en was tóch ruim".
         Die conclusie klopte op 412×915 en op twee punten
         niet meer: het paneel groeide (#123), en de proef
         mat alleen de laagste KNOP. Gemeten op 360×640 met
         een balk van 48px: de knop stond op 65px (ruim),
         de tekst eronder op 43px (eronder). Elk vel wordt
         nu óók op zijn laagste zichtbare TEKST gemeten —
         dat is wat een mens leest — en de hele reeks van
         dertien draait een tweede keer op een kort scherm,
         want een paneel dat moet scrollen is de voorwaarde
         waaronder deze fout überhaupt bestaat. Blok 5 meet
         hetzelfde op het echte toestel, waar --pl-sab niet
         nagebootst is.

       • 📴 DE APP MEET NU HOE LANG HIJ ÉCHT STILLAG (#18).
         Bij elke terugkomst stond er "de app was 120 s weg
         — de meetlus stond in die tijd stil". Het eerste is
         een meting, het tweede een oordeel dat er nooit bij
         gemeten is: PLAchtergrond hangt aan
         visibilitychange en weet alleen hoe lang de app
         onzichtbaar was. Op de rit van 02-09 was dat
         oordeel aantoonbaar fout — de app deed daarna nog
         36 seconden werk (een herverbinding met ELM-init,
         een sensoruitval, een verificatie) voordat Android
         hem bevroor. Werkelijk stil: 84 s. Er loopt nu een
         hartslag die alleen tikt terwijl de app weg is; de
         grootste stilte tussen twee tikken ís de
         bevriezing. Liep de lus door, dan staat dat er zo,
         en als bericht in plaats van als waarschuwing.

       • ⏱ DE AANLOOPTIJD STAAT IN HET VERSLAG (#18). Hoe
         lang blijft de app na het wegschakelen nog draaien
         voordat Android hem stilzet? Op 02-09 was dat ~36 s,
         en dat getal kwam er met de hand uit door twee logs
         naast elkaar te leggen. Nu meet de app het zelf.
         Het bepaalt welke oplossing zin heeft: een
         foreground service hoeft geen milliseconden te
         winnen maar een gat van deze orde te overbruggen.
         Erbij: afknijpen (Chromium zet een verborgen tab op
         één tik per minuut) wordt apart gemeld van
         bevriezen — twee oorzaken met twee oplossingen.

       • 🔍 BLOK 5 VERGELIJKT DE JUISTE TWEE GETALLEN (#18).
         De proef legde het gat van PLRit naast de
         afwezigheid van PLAchtergrond en sloeg alarm zodra
         die een kwart uiteenliepen. Dat is geen bevinding
         maar de normale uitkomst: de aanlooptijd zit er per
         definitie tussen. Het BESTAAN blijft het alarm — een
         gat dat de app niet kent is nog steeds FOUT — maar
         de DUUR wordt vergeleken tussen twee getallen die
         hetzelfde meten.

       • 🧭 BLOK 14 WIJST GATEN TOE IN PLAATS VAN ZE TOE TE
         SCHRIJVEN (#18). Er stond "een gat betekent dat de
         meetlus niet liep (Android bevriest
         WebView-timers)" — waar voor het eerste deel, een
         oorzaak die aan élk gat werd toegekend voor het
         tweede. Een gat door een dode adapter of een
         vastgelopen sweep las precies hetzelfde. Elk gat
         wordt nu naast de vastgelegde achtergrondperioden
         gelegd; valt het erbuiten, dan lag de lus stil
         terwijl de app in beeld stond en is het #18 niet.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-08c (CET) — TWEE WACHTERS DIE NET NIET
                                VER GENOEG REIKTEN

       • 🔐 EEN ZOEKTERM KAN GEEN FORMULE MEER WORDEN (#142).
         Op vier plekken ging een tekst als letterlijke
         waarde een Airtable-filterByFormula in, geëscaped
         met alleen een quote-vervanging. Die vervanging wás
         globaal — daar zat het niet. De backslash zelf werd
         niet ontsnapt, en dus sloot invoer als `a\` plus een
         quote de string alsnog. Wat erachter stond ging als
         formule-syntax mee naar Airtable: schrijven kan
         zo'n formule niet, maar filteren wel, en daarmee is
         het een orakel dat per verzoek één ja/nee over een
         afgeschermd veld prijsgeeft. Eén gedeelde
         formuleTekst() doet het nu in de goede volgorde:
         backslash eerst, quote daarna. Zoeken op een naam
         met een apostrof blijft gewoon werken.

       • 🖥 DE OPNAMETABEL VAN DE EXPERT BOUWT GEEN HTML MEER
         UIT PEER-DATA (#142). esc() stond al op de
         sensornaam en de eenheid, maar de vier
         cijferkolommen gingen ruw de innerHTML in — en die
         rijen komen van de andere kant van de
         remote-sessie. Alles wat als getal getoond wordt
         moet nu eerst een getal blijken; lukt dat niet, dan
         staat er een streepje. Meetwaarden, negatieve
         getallen en nul veranderen niet.

       • 🧪 EN DE TEGENPROEF ERONDER. Twee nieuwe tests plus
         een elfde deel in test-adminbron.js, die niet
         kijken óf er geëscaped is — dat deed de kapotte
         regel ook — maar of de string dichtgaat en of het
         syntaxskelet van de uitgaande formule gelijk blijft
         aan dat van een onschuldige zoekterm. Vier mutaties
         in plmutate.sh houden dat vast.
     Build: 2026-09-08c (CET) — DE BEHEERPAGINA SLAAT
                                WEER OP

       • 💾 "OPSLAAN" GAF "NO_ITEMS". De instellingenkaart
         van de beheerpagina kreeg opslaan niet voor elkaar
         (#146). saveAll() stuurde een plat object naar
         POST /api/config, terwijl de Worker een
         items:[{Key,Value}]-array wil — en die anders met
         no_items afkapt. Het oude admin.html bouwde die
         array wel; bij de overstap naar beheer.html (#139)
         is de vorm niet meegekomen. Nu weer als items.

       • 🧪 DE OEFEN-NEP WAS TE SOEPEL. Waarom niemand het
         zag: de nep-worker in oefenmodus mergede gewoon een
         plat object, dus opslaan "werkte" daar precies
         zolang de fout bestond. De nep eist nu net zo hard
         items:[…] als de echte route, en bproef-
         beheerpagina.js meet dat de omgezette schakelaar
         echt in de config landt — met de oude body wordt
         die proef rood.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-08b (CET) — HET KASBOEK BESTAAT NU
                                ECHT

       • 📒 ELKE TOKENMUTATIE LAAT EEN SPOOR NA. Tot nu toe
         werd er bij een saldowijziging nergens iets
         weggeschreven (#83). Verdween er tegoed, dan was de
         enige weg: code lezen — precies wat het op
         31-07-2026 al een keer kostte, toen testApiKey() bij
         elke app-start een echte call deed. tegoedLog()
         schrijft nu bij elke mutatie een regel in TokenLog:
         moment, klant, soort, credits, saldo erna, het echte
         tokenverbruik en het model. Vier bronnen: de
         AI-afboeking, een ingewisselde code, het
         proeftegoed en een mutatie door de beheerder.

       • ⚠️ OOK — JUIST — ALS HET MISGING. Mislukt de
         afboeking terwijl de AI al gedraaid heeft, dan komt
         er een regel met Credits 0 en de reden erbij. Dat is
         het geval waarvoor dit boek bestaat: verbruikt
         zonder dat er iets af ging. Hetzelfde geldt voor een
         code die is afgestempeld maar niet bijgeboekt.

       • 🧾 EN CREDITS IS WAT ER ÉCHT AF GING. Staat er 3 op
         de teller en kost de analyse er 9, dan gaat er 3 af
         en staat dat er ook zo in, met het verschil in de
         details. Anders telt de kolom niet meer op tegen het
         saldo erna.

       • 👀 TE LEZEN IN BEHEER. Het kasboek staat in
         beheer.html onder Tabellen, alleen-lezen — een boek
         dat je kunt bijstellen bewijst alleen nog wat erin
         staat. De oefenstand toont vijf regels, met de
         mislukte afboeking erbij.

       • 🛟 HET MAG NOOIT IETS BREKEN. Valt Airtable weg
         terwijl er net een analyse liep, dan krijgt de klant
         gewoon zijn antwoord: het schrijven gaat via
         ctx.waitUntil en alles staat in een try. Het saldo
         blijft de bron van waarheid; het kasboek is
         administratie.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-08a (CET) — DE KLOK IN DE NAAM, DE
                                VOLGORDE IN HET LOGBOEK
                                EN TWEE UITLEGGEN

       • 🕛 HET LOGBOEK ZETTE DE NACHT BOVENAAN. Een sessie
         die middernacht passeert kreeg de regels van na
         twaalven bóven die van 22:00 (#140). Het logboek
         sorteerde op de kloktijd die voor het SCHERM
         gemaakt wordt — "HH:MM:SS", zonder datum, en als
         string is "00:15" kleiner dan "22:14". De tijd was
         er wél: log() en btDiag() zetten sinds #75 een
         epoch mee, en dit scherm pakte de andere helft.
         Nu sorteert het op dat epoch. De twee bronnen die
         geen epoch hebben (de tekstspiegel en de diagring)
         krijgen er een afgeleid uit hun eigen volgorde, en
         de export zet een dagscheiding tussen twee dagen.

       • 📁 DERTIEN EXPORTNAMEN DROEGEN DE VERKEERDE DAG.
         Wie tussen middernacht en 02:00 een rapport,
         scanlog, dossier of survey opsloeg, kreeg de datum
         van gisteren in de bestandsnaam (#112) — precies
         het venster waarin een testrun vaak eindigt. Ze
         lopen nu allemaal door plDatumLokaal() en
         plStempelLokaal(), de helpers die sinds #17 al
         bestonden. Tijden die als VELD in opgeslagen data
         gaan blijven UTC, met Z erachter: dat onderscheid
         is de hele regel.

       • 💡 "DUBBELTIK = SENSOR UITZETTEN" WAS NIET WAAR.
         Sinds 02-09 verbergt een dubbeltik alleen — de
         sensor blijft gemeten worden — maar de tekst op de
         tegels beloofde nog het oude gedrag (#124). Die
         tekst klopt nu, en omdat een tooltip op een
         telefoon nooit verschijnt komt de uitleg één keer
         per toestel als tip in beeld zodra er tegels staan.

       • 🔗 DE BEVINDINGENSCHAKELAAR STAAT NU BIJ DE REST.
         Hij zat in het ☰-menu en hoort bij wat er in de
         live view verschijnt, dus staat hij nu in het
         Run-venster rechtsboven (#123) — met een eigen
         kopje, want anders dan de vijf erboven draait hij
         niets op de achtergrond en kost hij geen
         buscapaciteit.

       • ⚙️ BEHEER: DE SCHAKELAARS ZEGGEN NU WAAR OPSLAAN
         ZIT. In beheer.html stond bij "Functies aan/uit"
         niet dat de wijziging pas met "Alles opslaan"
         onderaan meegaat (#139). admin.html had die regel
         wel. Een schakelaar die terugveert zonder uitleg
         leest als kapot.

       • 📱 DRIE VENSTERS VIELEN NOG ACHTER DE ANDROID-
         KNOPPEN. Twee schermfoto's (#134, #135) bleken twee
         vormen die de #71-ronde allebei niet raakte, en een
         scan over alle vensters vond de derde. Gemeten met
         een navigatiebalk van 48px: de PID-recorder hield
         14px over onder zijn startknop, het expertvel 29px,
         en de laatste kaart van het keuzescherm eindigde
         24px boven de rand. Nu 62, 77 en 72px. De vier
         volschermvensters uit de koopcheck stonden niet in
         de bron maar waren wél ruim — vandaar dat dit
         gemeten is en niet gelezen.

       • 🕵️ EN DE PID-REGELS STONDEN NOOIT OP DE TIJDLIJN.
         Het logboek las bij de diagnosering een veldnaam
         die daar niet bestaat, dus élke TX/RX-regel kwam
         zonder tijd binnen en zakte naar de bak onderaan —
         precies de regels waarvoor je dat scherm opent. De
         ring schrijft nu ook een epoch mee, zoals de andere
         twee bronnen sinds #75.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-04d (CET) — DE VIN, HET GERICHTE
                                ZOEKEN EN EEN HALVE
                                WAARHEID MINDER

       • 🔒 DE KAART DRUKTE DE VIN VIER KEER RAUW AF. De
         tweede kaartrit (04-09, 13:43) vond vier stuur-
         apparaten die 22F190 beantwoorden, en zette dat
         nummer als hex in het testrunlogboek — dat geplakt
         en gedeeld wordt. Precies het VIN-pad dat op 03-09
         gesloten was. Nu gaat elke reeks bytes door één
         poort: ziet die er een geldig voertuignummer in,
         dan bewaart de kaart de staart plus het pseudoniem
         in plaats van de bytes. Wat je niet vasthoudt, kun
         je niet lekken.

       • 🆔 EN DAT LEVERDE EEN NIEUWE CONTROLE OP. Alle vier
         de VIN's waren gelijk; twee andere modules hadden er
         een van louter nullen. Twee VERSCHILLENDE nummers in
         één auto kan maar op één manier — één stuurapparaat
         komt ergens anders vandaan, en bij een teruggezette
         teller is een vervangen instrumentenpaneel de
         gebruikelijke weg. De km-check vraagt 22F190 nu op
         al zijn vijf adressen. Een blanco nummer is LET OP
         en geen beschuldiging: veel modules krijgen er nooit
         een.

       • 📊 "WAARVAN 0 BEWEGEND" WAS GEEN NUL MAAR NIETS. De
         tweede pas zit achter de stopvlag; de rit was met de
         hand gestopt, dus die pas liep nooit — en tóch stond
         die nul achttien keer in het verslag. Dezelfde soort
         fout als "geen enkele identifier bestaat hier" van de
         rit ervoor, één laag hoger. Er staat nu "tweede pas
         niet gedraaid" en per datapunt "(niet herlezen)".

       • 🎯 NIEUWE KNOP: GERICHT. De volledige trap kost op een
         auto met achttien modules 1,9 uur. Deze knop toont de
         adressen uit de vorige scan en laat je per stuur-
         apparaat kiezen: OEM-blokken, genormeerd of alles. De
         adreskaart wordt onder het VIN-PSEUDONIEM bewaard, dus
         een andere auto krijgt zijn eigen kaart. De sweep over
         256 adressen — 89 van de 171 seconden van de eerste
         rit — vervalt dan.

       • 🚫 F4A6 BESTAAT NIET. Het OBD-spiegelblok is volledig
         afgelopen op 70E en 728 en tot F5C0 op 72E; de
         odometer-spiegel is op alle drie geweigerd. Alleen
         F40D en F467 antwoordden. Die draad is dicht — wat nog
         openstaat is het OEM-blok 60xx op het instrumenten-
         paneel.

       • ✅ test-kaart.js 85 toetsen, test-kmcheck.js 59,
         plmutate.sh 115 mutaties — alle 115 gevangen. Blok 5
         toetst de VIN-poort in de draaiende app, want twee
         losse modules die elkaars interne functie zoeken is
         precies waar een hernoeming stil doorheen glipt.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-04c (CET) — DE KAART NA DE EERSTE RIT

       • ✅ HIJ WERKTE. 04-09 om 11:49 op de CX-5: 171 s, 1260
         commando's, ACHTTIEN stuurapparaten gevonden door
         waarneming. De VIN uit 22F190 op adres 70E, plus
         Mazda-onderdeelnummers (B61L-67XK6-B), serienummer en
         hardwareversie. Op 7E8 vijftig mode 01-PIDs met ruwe
         bytes. En 01A6 staat er NIET bij — de generieke
         odometer bestaat op deze auto niet, precies zoals de
         km-check voorspelde.

       • 🚨 MAAR HET VERSLAG LOOG OVER ZEVENTIEN MODULES. De
         scan liep per module de hele trap af en brak af bij
         193 van de 2944 op de EERSTE. De andere zeventien
         waren nooit aangeraakt — en van elk stond er "geen
         enkele identifier bestaat hier". Afwezigheid als
         bewijs, in de module die daar juist tegen is.

       • 🔄 BREEDTE VÓÓR DIEPTE. De buitenste lus is nu de
         TREDE, de binnenste de module. Dezelfde 171 seconden
         leveren nu het identificatieblok van álle achttien.
         Elke module houdt per trede bij of hij volledig,
         afgebroken na n van m, of NIET BEREIKT is — en het
         verslag zegt dat met zoveel woorden.

       • 🔌 HET HERSTEL WERD NOOIT BEWEZEN. sendCmd() gooit
         niet als de ELM-poort dicht staat na een socketdood;
         hij geeft een lege string. De try/catch ving dus
         niets en het verslag meldde een geslaagd herstel
         terwijl geen van de vijf commando's was aangekomen.
         Nu wordt elke bevestiging gecontroleerd.

       • ⏱️ DE SCHATTING WAS EEN FACTOR VIER MIS. Vooraf wordt
         met zes modules gerekend; deze auto heeft er achttien,
         en 136 ms per commando in plaats van 85. "27 min"
         had ~120 moeten zijn. De schatting wordt nu ná de
         ontdekking opnieuw gemaakt, met het echte aantal en
         de gemeten snelheid, vóórdat de trap begint.

       • ⏳ 7F xx 78 IS GEEN WEIGERING maar "antwoord volgt
         later" (gezien op 73F). Er wordt nu één keer opnieuw
         gelezen.

       • 📋 test-kaart.js staat op 67 toetsen, plmutate.sh op
         108 mutaties — alle 108 gevangen.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-04b (CET) — DE DATAPUNTENKAART

       • 🗺️ KNOP "KAART MAKEN" IN DE TESTRUN (blok 15). Neemt
         de verbinding hélemaal over en levert een volledig
         overzicht: elk stuurapparaat dat antwoordt, met per
         stuurapparaat de diensten die leven, de mode 01-PIDs
         die de ECU zélf declareert, de mode 22-identifiers die
         bestaan, mode 21, en van elk datapunt de ruwe bytes.

       • 🔍 NIETS WORDT GERADEN. De sweep 700-7FF (of 18DAxxF1
         bij 29-bit CAN) vraagt elk adres en leest het
         antwoordadres UIT DE HEADER — niet uit de aanname
         zender+8. Een module die op 768 antwoordt terwijl je
         720 vroeg, wordt zo gevonden; met de aanname was hij
         onzichtbaar.

       • ⚠️ WAAROM ELKE VORIGE SCAN MISLUKTE. Vier oorzaken,
         geen ervan in de scan zelf. ATH0 stond in beide
         init-reeksen, dus een antwoord was anoniem. Het
         busslot brak de houder na drie minuten af. De
         dode-socket-detectie zag zes lege antwoorden als een
         kapotte verbinding — een sweep haalt er 250. En de
         busstatistiek ging naar 100% fout, waarna de waakronde
         gezonde sensoren als uitgevallen meldde. Alle vier
         opgelost; zie §11 van PIDLANE.md.

       • 🔒 ALLES IS LEZEND. Eén leespoort (magVerzenden) laat
         alleen 01/02/03/06/07/09/0A/19/21/22/3E door. Sessie
         wisselen, resetten, wissen, schrijven, routines,
         beveiliging: er komt niets van doorheen, ook niet als
         je het erin duwt.

       • 📈 EN WAT BEWEEGT? Een tweede pas leest elke treffer
         opnieuw. Wat verandert is een sensor, wat stilstaat is
         configuratie — dat onderscheid is met geen enkele
         lijst te raden en kost één ronde.

       • ✅ test-kaart.js: 53 toetsen met een nagebouwde ELM327
         en CAN-bus eronder (meerdere ECU's, headers aan/uit,
         ontvangstfilter, ISO-TP-frames, 7F-antwoorden). Vond
         bij de eerste run twee echte bugs: geen ISO-TP-
         hersamenstelling en de bitmap-PID die zichzelf als
         datapunt telde. Negen nieuwe mutaties in plmutate.sh.

       • ⏱️ De volledige sweep over alle 65.536 identifiers
         wordt vooraf als uren opgegeven, niet stilzwijgend
         gestart. Begin met de getrapte.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-04 (CET) — DE KILOMETERSTAND-CHECK

       • 🧭 DE APP ZEI DAT DIT NIET KON. Onder het km-veld van
         de koopcheck stond "OBD2 geeft de echte tellerstand
         niet vrij". Dat is de stand van 1996. 01 A6 is de
         generieke totale afstand (SAE J1979-2), en mode 22
         vraagt per stuurapparaat op zijn eigen CAN-adres:
         7E0 motorblok, 720 instrumentenpaneel, 726 carrosserie,
         760/7B0 ABS. Nieuwe knop in stap 2: "Tellerstand
         narekenen bij de stuurapparaten".

       • 🔍 HET GAAT NIET OM DE STAND MAAR OM HET VERSCHIL.
         Terugdraaien gebeurt op het instrumentenpaneel; het
         motorblok en de ABS tellen door. Staat de teller lager
         dan een rekenende module, dan is dat het patroon — en
         dat wordt met zoveel woorden gemeld, niet alleen als
         getal.

       • 📏 TWEE STAPPEN, NIET ÉÉN. Bij een OEM-identifier ligt
         de schaal niet vast: dezelfde vier bytes zijn kilometers
         óf tienden. Eerst valt af wat fysiek niet kan (1 –
         1.600.000 km); blijven er twee over, dan wijst een anker
         alleen de ORDE VAN GROOTTE aan — precies één kandidaat
         binnen een factor 5. Lukt dat niet, dan telt de meting
         niet mee en staat hij mét zijn ruwe bytes in het
         verslag. Nooit een gok die eruitziet als een meting.

       • 🤐 AFWEZIGHEID IS GEEN BEWIJS. Een stuurapparaat dat
         niet antwoordt, kent die identifier niet — dat zegt
         niets over de auto. Een stille bus levert "onbekend"
         op en geen enkele verdenking. Twee identifiers op
         hetzelfde adres bevestigen elkaar niet: de kruis-
         vergelijking groepeert op CAN-adres.

       • 🔌 DE ADAPTER GAAT ALTIJD TERUG. De check zet ATSH en
         ATCRA om, en zet ze in een finally terug op 7DF. Blijft
         7E0 staan, dan praat de hele app daarna alleen nog
         tegen het motorblok — en dat merk je pas veel later.
         Mislukt het terugzetten, dan staat dát in het verslag.

       • ✅ test-kmcheck.js: 50 toetsen op de geladen module,
         met een gestuurde nep-adapter eronder. Zeven nieuwe
         mutaties in plmutate.sh maken ze rood. Blok 5 toetst
         wat node niet kan zien: hangt de module in de pagina
         en wijst de knop ergens op.

       • ⚠️ ONGEMETEN: ATCRA is op geen enkele adapter
         nagemeten, en de identifiers zijn Ford-nummers. Zie
         CAMPAGNE stap F en §11 van PIDLANE.md.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — SALDO ZETTEN DOOR HET
                               SALDO-SLOT

       • 🔒 DE VIJFDE SALDOSCHRIJVER GING OM HET SLOT HEEN
         (#93). Bij #82 zijn vier van de vijf plekken door
         metSaldoSlot() gehaald en is "saldo zetten" er bewust
         buiten gelaten, met een reden die goed leek: daar stuurt
         de beheerder het eindbedrag, dus valt er niets te
         rekenen. Dat klopt, en het is de verkeerde vraag.
         Zetten rekent niet, maar het OVERSCHRIJFT: draait de
         klant op dat moment een analyse, dan boekt die binnen
         het slot af en schrijft terug, waarna dit patch er het
         oude getal overheen zet. De afboeking verdwijnt en de
         klant houdt tokens die hij verbruikt heeft — het
         spiegelbeeld van #82. Nu loopt ook die vijfde erdoor.

       • ⏱️ EEN SLOT BESCHERMT HET SCHRIJVEN, NIET HET BESLUIT.
         De knop "Saldo zetten" vulde het veld voor met het saldo
         uit de klantenlijst — mogelijk minuten oud — en rekende
         daar in de bevestiging een verschil mee uit: "een
         verschil van +50 tokens". Staat de klant intussen op 150
         in plaats van 180, dan wordt het in werkelijkheid +80.
         Je bevestigt dan precies het getal dat je aan het
         afwegen bent, en het klopt niet. Dat verschil is nu een
         voorwaarde: de pagina stuurt mee wat er stond, de Worker
         telt dat binnen het slot na, en klopt het niet meer dan
         wordt er NIETS geschreven.

       • 🧑‍💼 DE BEHEERPAGINA ZEGT DAN WAT ER AAN DE HAND IS.
         Nieuwe code saldo_verschoven: er is niets gewijzigd, het
         saldo staat nu op zoveel, meestal draaide de klant net
         een analyse — en wilde je optellen, gebruik dan
         "Bijboeken", want die rekent zelf.

       • 🔓 NAAM, STATUS EN OPMERKING GAAN BUITEN HET SLOT OM.
         Een klant deblokkeren hoort niet te wachten op een
         analyse, en een klant zonder e-mailadres moet
         hernoembaar blijven — daar is geen naamruimte voor een
         slot, en dat mag geen naamswijziging blokkeren.

       • 🧪 test-bijboeken.js DEKT NU OOK ZETTEN. De kop van dat
         bestand legde uit waarom juist dát niet getoetst werd;
         die redenering is meeveranderd. Zeven nieuwe delen: de
         volgorde rond het slot, de tegenproef met een verschoven
         saldo, dat een kloppende voorwaarde gewoon doorgaat, en
         dat een update zonder saldo het slot niet aanraakt.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — KLAAR VOOR DE PLAY STORE:
                               HET SCHERM DAT DE REVIEWER ZIET

       • ✅ DE FOUTPAGINA IS OP EEN TOESTEL BEWEZEN. 03-09
         20:16, vliegtuigmodus aan, koud gestart op build #424:
         het eigen scherm komt, met "Geen verbinding",
         app.pidlane.nl erbij en een knop die herlaadt. Geen wit
         vlak, geen net::ERR_. Daarmee is de laatste onbewezen
         aanname van deze reeks weg.

         De weg ernaartoe was leerzamer dan de uitkomst: de
         eerste proef om 18:45 toonde wél de kale WebView-fout.
         De verleiding was te concluderen dat errorPath niet
         werkt; wat er werkelijk aan de hand was zat twee lagen
         dieper. Een mislukte proef is een waarneming over de
         hele keten, niet over het ding dat je toetste.

       • 📦 DE BUILD KOMT NU BIJ DE TELEFOON. De APK ging naar
         de artefacten van de workflow-run; /download/pidlane.apk
         serveert uit R2; niets verbond die twee. Build #424
         draaide om 14:37 door met de nieuwe foutpagina erin, en
         om 18:45 stond op het toestel nog de oude schil — er was
         geen weg waarlangs die APK daar kon komen. Nu publiceert
         de build naar R2, alleen vanaf main, en hij leest het
         object terug en vergelijkt de checksum. Zonder
         Cloudflare-secret slaat hij over met een waarschuwing,
         niet stilletjes.

       • 🔎 EN DAARMEE IS errorPath NIET WEERLEGD. De bron van
         Capacitor 8.5.0 is nagelezen: onReceivedError laadt de
         foutpagina uit de APK zelf (hostname blijft localhost),
         dus zonder netwerk. De proef mat een oude APK, niet een
         kapotte opzet.

       • 🖼️ EEN GEWIJZIGD ICOON START WEER EEN BUILD. De trigger
         noemde icon-512.png in de wortel; het bestand staat in
         public/. test-icoonpad.js koppelt de trigger aan de
         zoeklijst van de icoonstap.

       • 🔒 AUTOMERGE IS OPT-IN GEWORDEN. Nagemeten over 56
         samengevoegde PR's: de mediaan van openen tot mergen was
         29 SECONDEN, 43 ervan binnen 40 seconden. Er was dus geen
         moment om in te grijpen — en elke merge is hier een
         deploy naar 100% van het verkeer. Daarbovenop volgde er
         14 keer binnen twee uur nóg een PR op dezelfde branch.
         Vanaf nu: geen label `klaar`, geen merge. `handmatig`
         blijft als hard veto en wint van `klaar`.

       • ⏱️ EEN VERLOPEN GROENE VLAG TELT NIET MEER. Een PR-run
         toetst je branch samengevoegd met main zoals main TOEN
         was. Landt er daarna iets anders, dan zegt dat groene
         vinkje niets meer over de combinatie die ontstaat — en
         PR's landen hier 17 minuten na elkaar. De workflow
         blokkeert nu op een opgeschoven basis en vraagt om
         Update branch. Zelf bijwerken doet hij met opzet niet:
         een push met GITHUB_TOKEN start geen testrun, dus dan
         had je een branch met een ongetoetste head.

       • 🧪 HET BESLUIT STAAT NIET MEER IN DE YAML. Als inline
         script was het niet te toetsen, en een fout daar merk je
         pas als er iets verkeerds live staat.
         automerge-besluit.js is een gewone functie;
         test-automerge.js voert hem uit met de echte gevallen
         (#80 als eigen proef) en vier mutaties houden hem
         scherp. De subtielste: de poort blijft dicht maar zégt
         het niet meer — dan blijft een PR liggen zoals vóór
         automerge.

       • 🧊 DE BROWSERPROEVEN VIELEN OM OP HUN EIGEN KOUDE
         START. main stond na de merge rood: de eerste van de
         vijf proeven haalde de 30 s niet, terwijl de vier daarna
         in dezelfde job elk in ~3 s startten. Geen kapotte
         browser maar een koude runner. Grens naar 90 s, de
         melding zegt nu hoelang er gewacht is en dat de
         dbus-regels eronder normaal zijn, en een SIGKILL-vangnet
         zodat een mislukte start niet als weesproces dóórdraait
         tijdens de rest van de reeks.

       • 📵 DE SCHIL HAD GEEN SCHERM ALS DE APP NIET LAADT.
         De APK is een schil om app.pidlane.nl. Kwam die site
         niet — vliegtuigmodus, parkeergarage, een gastnetwerk
         dat eerst om een inlogpagina vraagt — dan nam de
         Android-WebView het over met net::ERR_NAME_NOT_RESOLVED
         op een wit vlak. Dat leest niet als "geen verbinding"
         maar als een kapotte app. server.errorPath wijst nu naar
         een eigen pagina: de host bij naam, drie dingen om te
         proberen, en een knop die herlaadt. Hij haalt niets van
         het net — een foutpagina met een lettertype van Google
         laadt niet op het enige moment waarop hij nodig is.

       • ▷ DE DEMOKNOP IS HEEL OF WEG, NIET HALF. De schakelaar
         feat_demo dekte alleen de knop in het verbindscherm. De
         knop op het loginscherm — waar de reviewnotitie letterlijk
         naar wijst — bleef met feat_demo=false gewoon staan en
         deed niets meer dan een toast tonen. Een zichtbare knop
         die niets doet is erger dan geen knop. Beide zitten nu in
         dezelfde schakelaar.

       • 📋 NIEUW: PLAY-INZENDING.md. Alle tekst die de Play
         Console als invulveld vraagt, kopieerklaar: naam,
         beschrijvingen, reviewnotitie, Data safety veld voor
         veld, contentclassificatie, releasenotities en het
         screenshotplan. Eén plek — de reviewnotitie stond even in
         twee bestanden, en dat is de vorm die PIDLANE-WERK.md en
         §11 eerder de kop kostte. ANDROID-PLAYSTORE.md houdt de
         redenering, dit document de tekst.

       • 🧪 TWEE NIEUWE CONTROLES. test-foutpagina.js koppelt de
         naam van de foutpagina in capacitor.config.json aan het
         bestand dat de workflow werkelijk schrijft, en eist dat
         die pagina zelfstandig is. test-playteksten.js meet elk
         invulveld tegen de grens van de Console, controleert dat
         de privacy- en verwijder-URL naar bestaande bestanden op
         dezelfde host wijzen, en dat het document nergens BEWEERT
         dat gegevens anoniem zijn — pseudonimisering is dat niet.
         plmutate.sh staat op 71 mutaties, alle 71 gevangen.

       • ⚠️ WAT DE GATE NIET KAN ZIEN. Of Capacitor die foutpagina
         ook werkelijk laadt, is de werking van de schil en vraagt
         een APK op een toestel zonder netwerk. Dat staat als stap
         A in CAMPAGNE en is tot die proef een aanname.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — DE BUSPOORT: ÉÉN SLOT, ÉÉN
                               PARSER, ÉÉN FETCH

       • 🔒 #115: VIJF PLEKKEN CLAIMDEN HET BUSSLOT ZELF, elk
         met een handgeschreven finally eromheen — de pollus, de
         monitor, de waakronde, de uitgebreide probe en een
         hersteltik in de testrun. Wie dat finally vergeet houdt
         de bus vast tot het einde van de sessie, buiten élke
         noodrem van PLBus om. withBusOfNiets() kan het niet
         vergeten; PLBus.claim() staat nu alleen nog in
         pidlane-data.js.

       • 🧩 #116: ELF PLEKKEN ZOCHTEN ZELF NAAR EEN 41-KOP in
         plaats van via splitBatchResponse() — de plek waar een
         antwoord in stukken valt én de meetkwaliteit geteld
         wordt. Elf, niet acht: de telling zelf liep een lijstje
         bestandsnamen af waar de testrun en voertuigdata niet
         in stonden.

       • 🛣 EN ER ZAT EEN ECHTE FOUT ONDER. PID A6 (odometer)
         ontbrak in PID_BYTE_LEN, dus viel de lengte terug op de
         bodem van één byte. Zolang veldlab dat PID met de hand
         uitpakte viel dat niet op — via de helper is die ene
         tabelregel het verschil tussen 248.000 km en 24 km.

       • 🌐 #117: ZESENTWINTIG LOSSE FETCH-AANROEPEN over elf
         modules, die elk zelf beslisten over de basis-URL, de
         kop X-App-Token, wat er bij een 401 gebeurt en of er
         iets gelogd wordt. plFetch() (pidlane-plfetch.js) neemt
         die vier. Gevolg: X-PidLane-Saldo wordt nu op élk
         antwoord van de Worker gevolgd in plaats van alleen in
         de AI-haak, en een verlopen sessie is nooit meer stil.

       • 🧪 Testrun 7.2. Drie nieuwe proeven in blok 5, twee
         nieuwe testbestanden (test-uitpakken.js, test-plfetch.js),
         en plmutate.sh staat op 63 nagebouwde fouten — alle 63
         gevangen. Blok 11 leest zijn modulelijst voortaan uit de
         script-regels van index.html, zodat die telling niet
         meer naast kan meten.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — ÉÉN KLOK VOOR WIE MEELEEST

       • 🕐 #17: RECORDER EN LOGBOEK LIEPEN TWEE UUR UIT ELKAAR.
         Het sessie-id werd met toISOString() gebouwd (UTC), de
         app-log ernaast schrijft lokale tijd. Dezelfde seconde
         stond in het log als 23:16:03 en in de bestandsnaam als
         21-16-03 — twee bestanden van dezelfde rit die niet bij
         elkaar leken te horen.

       • 📍 DE FOUT ZAT IN HET ETIKET, NIET IN DE OPSLAG. De
         blokken dragen epoch-milliseconden en dat was altijd al
         goed. Wat scheefliep was de omrekening naar kloktijd:
         één keer UTC, één keer lokaal. Die omrekening staat nu
         op één plek — plStempelLokaal() en plDatumLokaal().

       • 🅩 DE Z IS ERAF. Die letter betekent UTC, en dat was het
         niet. Ook de datum van een exportbestand volgt nu de
         lokale dag: met toISOString() kreeg een export om half
         één 's nachts die van gisteren.

       • 🌍 GETOETST MET EEN ECHTE TIJDZONE. Op een CI-runner in
         UTC is deze fout onzichtbaar. test-tijdklok.js en
         bproef-tijdklok.js zetten daarom zelf TZ=Europe/Amsterdam
         — de browserproef vóórdat Chromium start, want die erft
         hem mee — en meten twee uur verschil in plaats van erover
         te redeneren.

       • 🔬 BLOK 5 IS VAN MELDER TOETS GEWORDEN. Hij meldde alleen
         dát er verschil was; hij vergelijkt nu het sessie-id met
         het epoch-moment waarop de recorder begon.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — "ABS. MOTO" IS GEEN NAAM

       • ✂️ #95: DE AFKORTER KAPTE HET VERKEERDE WEG.
         hudShortLabel() zette het eerste woord op zes tekens en
         het tweede op vier, dus van "Abs. motorbelasting" bleef
         de bepaling heel en verdween de grootheid: "ABS. MOTO".
         Naast "MOTORBELAST" van 0104 op dezelfde plaat.

       • 📊 HET WAREN ER 45. Alle 146 PID-namen zijn in de
         draaiende app door de functie gehaald: 45 eindigden
         midden in een woord (TURBOD (RAU, WARMLO SIND,
         RAILDR (REL). Nu nog één — "Referentiekoppel", één
         samengesteld woord waar niets aan weg te laten valt.

       • 📐 DE GRENS IS EEN PARAMETER EN GEMETEN. Elf tekens is de
         HUD-hoekmeter: één regel. De tellerplaat heeft er twee en
         gaf de helft van zijn ruimte weg. Bij zeven meters is een
         kolom 54px; tot en met dertien tekens past elke naam in
         twee regels, vanaf veertien niet meer. Dertien dus — en
         de HUD blijft op elf, want die parameter is optioneel.

       • 🧭 STAP 3 VERDEELT DE RUIMTE ANDERSOM. Het laatste woord
         noemt de grootheid en krijgt de ruimte eerst. Blijft er
         alleen de bepaling over, dan is de grootheid alleen het
         antwoord: "MOTORBELAST" is een naam, "ABS." niet.

       • 🔬 bproef-plaatnamen.js meet alle 146 namen in het echte
         element, met tegenproef: bij één teken meer moet er wél
         iets uitvallen. Blok 5 doet hetzelfde op het toestel —
         daar telt de tekstgrootte van de gebruiker mee.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — DRIE VELLEN, NIET ÉÉN

       • 📱 #71: DE DEMO-AUTOKIEZER VIEL ACHTER DE ANDROID-KNOPPEN.
         Het kentekenveld en de Start-knop zaten half onder de drie
         navigatieknoppen. Het vel wordt met inline styles gebouwd
         en draagt geen .modal-klasse, dus liep het buiten de
         veilige-zoneronde van #58 om.

       • 🔎 HET WAREN ER DRIE. Niet gegrept maar gemeten, in de
         draaiende app met de Android-insets aan: onder de laagste
         knop bleef 14px over bij de demo-kiezer, 12px bij
         Rijsituatie en 12px bij Voertuigoverzicht — tegenover een
         navigatiebalk van 48px. Na de reparatie 62, 60 en 60px.

       • 📐 EEN NIEUWE BROWSERPROEF METEN IN PLAATS VAN LEZEN.
         bproef-schermranden.js opent elk onderste vel, scrolt naar
         beneden en meet de laagste knop op. Met tegenproef: zet de
         marge terug op een vast getal en de proef wordt rood.
         test-schermranden.js sloot deze vellen bewust uit met een
         reden die niet klopte; die is herzien, niet weggehaald.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — WIE WACHT, KRIJGT DE BEURT

       • 🚦 #98: MET VIER AANVRAGERS KREEG DE SWEEP HET BUSSLOT NIET.
         Gemeten in de rit van 02-09: acht seconden wachten zonder
         resultaat, en daarna meten náást de pollus — 1250 ms per
         PID in plaats van 200, en 73 s in plaats van 12. Alle 46
         PIDs kwamen binnen, dus het viel niet op als storing maar
         als traagheid.

       • 🔍 DE OORZAAK WAS NIET EEN TE KORTE WACHTTIJD, zoals in het
         issue stond. wait() kijkt elke 50 ms of het slot vrij is;
         de pollus geeft het vrij en pakt het in dezelfde tel weer
         terug. Het slot is dan een paar milliseconden vrij en de
         wachter kijkt er net naast. Langer wachten maakt de kans
         groter, nooit zeker.

       • 🎟 PLBUS HOUDT NU EEN WACHTRIJ BIJ. Wie via wait()
         binnenkomt staat erin; een losse claim() gaat niet meer
         voor. Met dezelfde noodrem als bij de verweesde
         _pollBusy: een wachter die zijn beurt na vijftien seconden
         niet gepakt heeft wordt vergeten, zodat één module de bus
         niet kan gijzelen.

       • 📏 BLOK 3 MEET HET VOORTAAN ZELF. De Busslot-regel draagt
         de wachttijd in milliseconden, de sweep-regel de duur en
         het tempo per PID — en zegt erbij of er mét of ZONDER slot
         gemeten is.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-03 (CET) — DE APP WEET DAT HIJ WEG WAS

       • 📴 #18 IS OP 02-09 GEREPRODUCEERD: twee minuten weg uit de
         app, en de meetlus stond 190 seconden stil. Van vermoeden
         naar bevinding. Deze ronde doet er iets aan — niet alles.

       • ⚠ DE BEVRIEZING ZELF BLIJFT. Android bevriest de timers van
         een WebView; daar is vanuit JavaScript niets tegen te doen.
         Dat is richting 1 uit het issue en dat is native werk.

       • 🆕 PLACHTERGROND (pidlane-achtergrond.js) — richting 2. Elke
         onderbreking wordt vastgelegd met duur, korte
         vensterwissels onder drie seconden niet (anders staat de
         lijst vol met de bestandskiezer). Vanaf tien seconden wordt
         de SPP-socket nagekeken, met force UIT: de guard doet dan
         eerst isConnected() en grijpt alleen in als de socket écht
         dood is.

       • 🔌 DAT SCHEELT DE ZESTIEN SECONDEN ROMMEL uit het log van
         23-08. De app hervatte om 23:31:00 en meldde pas zestien
         seconden later "socket dood na 012E1" — Android had de
         socket allang opgeruimd, maar dat bleek pas toen de pollus
         erin probeerde te schrijven.

       • 🧩 ÉÉN EIGENAAR IN PLAATS VAN VIJF HALVE. Er stonden vijf
         luisteraars op visibilitychange die elk voor zichzelf
         beslissen wat "weg" betekent en geen van alle het gat
         vastleggen. Ze doen hun eigen werk (flushen, pauzeren); het
         oordeel staat nu op één plek.

       • 🧪 test-achtergrond.js (30 toetsen) laadt de module in
         plaats van hem na te bouwen, met tegenproeven aan beide
         kanten. sppReconnectGuard staat in KRITIEK — de
         bedradingscontrole gaf zelf FOUT toen de nieuwe module hem
         achter een typeof-guard aanriep.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — VERBERGEN IS GEEN UITZETTEN

       • 🙈 EEN DUBBELTIK VERBERGT DE TEGEL, HIJ ZET NIETS UIT.
         Tot nu toe deed dat gebaar twee dingen tegelijk: de
         sensor uit de selectie halen — dus stoppen met meten,
         waarmee ook de historie, de rit-opname en de analyse hem
         kwijtraakten — én de tegel van het scherm halen. Eén
         handeling met twee betekenissen, en de dure helft was
         onzichtbaar: je klikte een tegel weg omdat hij in de weg
         stond en verloor er stilletjes een meting mee.
         Nu raakt een dubbeltik alleen het scherm. De sensor
         blijft geselecteerd, wordt gewoon gemeten en telt gewoon
         mee in de analyse.

       • 👁 EEN STROOK ONDERAAN MET WAT JE HEBT WEGGEKLIKT.
         Korte namen, en de kop zegt er met zoveel woorden bij dat
         er dóórgemeten wordt — zonder die zin is "verborgen" niet
         van "uit" te onderscheiden. Dubbeltik op een naam haalt
         de tegel terug: één gebaar, één betekenis, waar je hem
         ook doet. "Alles tonen" voor wie er tien heeft weggeklikt.

       • ✕ UITZETTEN KAN NOG STEEDS, MAAR HEET NU ZO.
         Het kruisje naast een naam in die strook haalt de sensor
         uit de selectie en stopt het meten. Dat is een eigen knop
         met een eigen melding, in plaats van een tweede betekenis
         achter hetzelfde gebaar.

       • 🙈 ALLES VERBORGEN ZEGT NIET MEER "GEEN SENSOREN
         GESELECTEERD". Dat zou de verkeerde oorzaak noemen en je
         naar het verkeerde scherm sturen: ze zijn wél geselecteerd
         en ze worden gemeten.

       • ↩️ DE VERBORGEN STAND GELDT VOOR DEZE SESSIE.
         Na een herstart staan alle tegels er weer. Bewaren per
         auto is een grotere vraag (#94) — en een tegel die je een
         maand geleden hebt weggeklikt en niet meer kent, is erger
         dan een tegel te veel.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — DE MAAT VOLGT HET GEDRAG

       • 📐 EEN TEGEL IS ZO GROOT ALS HIJ NÚ ZEGT (#61).
         De slimme weergave deelde in op wat voor soort signaal
         iets was, en dat bepaalde meteen de maat. Een brandstof-
         peil dat een uur lang 68% aanwijst kreeg zo het grootste
         cijfer van het scherm. De vorm blijft aan de soort hangen
         (balk, meter, tegel); de maat komt nu uit het gedrag:
         staat het oordeel op oranje of rood dan wordt de tegel
         groot, ligt het signaal na 24 metingen stil dan zakt hij
         naar één regel in het nieuwe vak "💤 Rustig".
         De volgorde van die twee regels is het punt: een waarde
         die vastligt MAAR op oranje staat is juist het gevaarlijk-
         ste geval, en die mag niet wegzakken omdát hij stilligt.

       • ↕️ OMHOOG MAG ALTIJD, OMLAAG ALLEEN BIJ DE HERWEGING.
         Eén herweging per opbouw, dertig seconden na het tekenen.
         Daarna staat de indeling stil, behalve dat een tegel die
         uit Rustig omhoog moet dat meteen doet — een auto die
         stilstond en gaat rijden heeft een snelheid die daar niet
         thuishoort. Tegels die tijdens het rijden van vak wisselen
         maken het scherm onleesbaar, en dat is erger dan een tegel
         met het verkeerde formaat.

       • 🎛️ DE TELLERPLAAT DRAAGT LEESBARE NAMEN (#68).
         Vijf meters pasten niet naast elkaar; hun namen werden
         afgekapt tot "MOTORTOE…" en "GASKLEP P…", en dan wijst de
         plaat een signaal aan zonder te zeggen welk. De namen
         komen nu van hudShortLabel() uit de HUD — afkorten op
         betekenis, geen tweede lijst — met de garantie erbij die
         de HUD niet nodig heeft: twee meters dragen nooit dezelfde
         naam. "Gaspedaal positie D" en "... E" kwamen allebei uit
         op "GASPED POS"; bij zo'n botsing valt de hele groep terug
         op de volledige naam. Kolommen van 56px, twee regels voor
         de naam, en de volledige naam in de tooltip.

       • 🔤 EEN LANG WOORD LIEP BUITEN ZIJN TEGEL.
         "ONTSTEKINGSTIMING" en "BRANDSTOFVERBRUIK" hebben geen
         spatie om op af te breken en liepen daardoor over de rand
         van hun eigen tegel heen.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — BIJBOEKEN DOOR HET SALDO-SLOT

       • 🔒 DE VIERDE SALDOSCHRIJVER GING OM HET SLOT HEEN (#82).
         metSaldoSlot() houdt gelijktijdige saldowijzigingen per
         klant uit elkaar. Drie plekken liepen erdoorheen — de
         AI-afboeking, de activatiecode en het proeftegoed — en
         bijboeken vanuit de beheerpagina niet. Die las het saldo
         met een eigen fetch en schreef het opgetelde bedrag
         terug. Nu loopt hij door hetzelfde slot.

       • ⚠️ DE WAARSCHUWING DIE ER STOND, WEES DE VERKEERDE KANT
         OP. Ze ging over twee beheerders die op dezelfde seconde
         bijboeken; die botsing bestaat niet. De botsing die wél
         bestaat is beheerder × klant: je boekt 100 bij terwijl
         de klant een analyse draait, en één van beide mutaties
         verdwijnt geruisloos. Dat gebeurt juist wanneer het het
         meest voorkomt — een klant belt dat zijn tegoed op is en
         probeert het opnieuw terwijl jij bijboekt.

       • 🧑‍💼 DE BEHEERPAGINA KRIJGT NU BRUIKBAAR ADVIES. Een
         bezet slot betekent meestal dat de klant op dit moment
         een analyse draait: er is niets geschreven en opnieuw
         proberen is veilig. Dat staat er nu, in plaats van
         "Onverwachte fout (409)".

       • 🧪 test-bijboeken.js TOETST DE VOLGORDE, niet alleen dat
         het slot wordt aangeroepen — dicht, lezen, schrijven,
         open, met twee lezingen waarvan de tweede binnen het
         slot. plmutate.sh staat op zesentwintig mutaties.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — BLOK 5 IS EEN LIJST

       • 🧾 DE ZEVENTIEN PROEVEN VAN BLOK 5 STAAN NU ALS DATA.
         Ze zaten in één functie van 585 regels waar elke
         oplevering in geknipt werd, met bovenaan een banner die
         opsomde wat erbij kwam en wat eruit ging — en die
         opsomming stond ook in de campagnetekst. Twee lijsten
         van hetzelfde, met de hand bijgehouden; precies de vorm
         die PIDLANE-WERK.md en §11 eerder de kop kostte.

       • 🔁 EEN OPLEVERING IS NU EEN ENTRY ERBIJ OF ERAF. De
         loper eronder blijft ongemoeid, en de regel "BLOK 5 DEKT
         DEZE RONDE" wordt uit de lijst afgeleid in plaats van
         overgeschreven. De proefcode zelf is regel voor regel
         dezelfde gebleven: nagemeten, zeventien blokken, geen
         verschil.

       • 🧪 test-blok5lijst.js BEWAAKT DE LIJST. Elke entry moet
         een issue, een naam, een waarom en een proef hebben,
         geen twee proeven dragen dezelfde naam, en de
         campagnetekst moet elk issue uit de lijst noemen. Drie
         mutaties in plmutate.sh maken die test rood — de
         tegenproef staat daarmee op tweeëntwintig.

       • Aan wat de app meet verandert deze bouw niets.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — DE RIT OOGST BEWIJS

       • 🎯 VIJF ISSUES WACHTTEN OP EEN RIT, EN ER WAREN ER VIER
         GEWEEST. Elke keer sneuvelde er één voorwaarde: de
         caravan-tracker stond niet aan, er werd vier minuten
         gereden van de tien, of de PID stond niet in de
         pollronde. Dat bleek dan achteraf, verspreid over blok 4,
         7 en 14 — nergens stond het oordeel zelf.

       • 🚗 DE BEGELEIDE RIT GAAT VAN 10 NAAR 13 STAPPEN. De app
         start nu zelf de caravan-tracker, de vierde aanvrager
         waar #19 en #15 om vragen (dat stond er vier ritten lang
         als tekst en gebeurde nooit). Nieuw: twee minuten
         achtergrond met een markering ervoor (#18), en twee
         oordeelstappen die alleen een mens kan geven — de slimme
         weergave (#66) en de veilige zones (#79/#58).

       • 📏 0155 EN 0156 IN DE MEET-PIDS (#40). PLPidLen leert
         bytelengtes uit metingen, dus een PID die niet langskomt
         levert niets. De vorige run meldde "0 afwijkend", en dat
         las als opgelost terwijl het "niet gekeken" betekende.

       • 🧾 BLOK 5 — DE RIT-OOGST, zes proeven. Eén per issue: #19,
         #15, #40, #18, #17 en #29. Ze meten niets nieuws maar
         lezen PLRit, PLBudget, PLBus, PLPidLen, PLBulk en de gate,
         en spreken één oordeel uit: dicht, of precies wat er
         ontbrak. Dat tweede is de helft die miste.

       • ➖ DE #78-PROEF IS ERUIT. Beantwoord in de run van 13:14
         (55 beoordeeld, 2 niet-ok, geen enkele met een
         versheidsstempel). De logica staat met een mutatie achter
         test-healthherziening.js — sterker dan een proef die
         alleen draait als iemand een testrun doet.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — EERST OORDELEN, DAN STEMPELEN

       • 🩺 DE GEZONDHEIDSCHECK STEMPELDE TE VROEG. initialHealthScan()
         riep updPID() aan vóór assessPidQuality(). updPID zet
         _pidLastUpd[pid] — de versheidsbron waar blok 5, blok 14 en
         de stale-watchdog op draaien — dus een sensor die de scan
         een regel later afkeurde droeg tóch het stempel "heeft in
         deze sessie gemeten". De testrun van 02-09 12:05 meldde dat
         als FOUT op 019D (Turbo temp inlaat B): een atmosferische
         motor antwoordt daar met 0x00 = -40 °C, precies het
         definitie-minimum waar de dummy-detectie 'nodata' van maakt.

       • 🔁 GEEN HERZIENINGSFOUT MAAR EEN VOLGORDEFOUT. De proef in
         blok 5 wees naar plHealthHerzien(), maar die kon het nooit
         rechtzetten: hij legt dezelfde -40 opnieuw langs dezelfde
         regel en krijgt hetzelfde antwoord. De scan oordeelt nu
         eerst en stempelt daarna, en alleen bij 'ok'. Een
         afgekeurde waarde blijft ook uit pidVals en pidHist.

       • 🧪 DE SCAN HEEFT NU EEN TEST. test-healthherziening.js draait
         initialHealthScan() in een sandbox met de echte defs, de
         echte parser, laag 1 en het echte oordeel erachter — en
         stelt eerst vast dat 019D wél tot -40 parseert en dat het
         oordeel die -40 afkeurt, anders zou "de scan doet niets"
         ook groen geven. plmutate.sh zet de oude volgorde terug en
         verwacht die test rood: zeventien mutaties nu.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — DE TESTREEKS KRIJGT EEN TEGENPROEF

       • 🧪 VIER NAGEBOUWDE FOUTEN KWAMEN DOOR DE GATE HEEN. Er zijn
         vier plausibele fouten in de meetketen gezet — een off-by-one
         in de header-echo van parsePID, de harde fysieke limiet
         uitgezet, de NO DATA-poort van de waakronde open, en het
         oordeel over onbekende sensoren omgedraaid — en alle 65
         tests bleven groen, met "Alles goed — veilig om te
         committen" eronder. Elke push naar main is deployen.

       • 🔍 DRIE TESTS LAADDEN HUN ONDERWERP NIET. test-healthgate,
         test-mode21 en test-waakronde schreven de te toetsen
         functie in de test zelf over; zulke tests kunnen niet rood
         worden. De kopie liep bovendien uit de pas: healthUitProfiel
         had er in de test twee parameters en gaf een object terug,
         terwijl de app er één heeft en true/false geeft. Alle drie
         laden nu hun echte module.

       • 🆕 TEST-PARSER.JS (52 toetsen) — de meetketen van ruwe
         ELM-bytes tot meetwaarde, op de echte functies en de echte
         tabellen. Formaat A en B, CAN-headers, de multiframe-regel
         waar 0107 op wegviel, de Mazda-lengtes (55/56 zijn 1 byte
         terwijl de tabel 2 zegt), en laag 1 en 1b apart.

       • 🆕 TEST-TOKEN.JS (52 toetsen) — de sessietokens van de
         worker, met de echte WebCrypto. Een geknoeide handtekening,
         een payload waarin de rol naar admin is opgehoogd, een
         verlopen token, een ander geheim, en auth() met het
         admin-token en de legacy-schakelaar. Die hele kant had tot
         nu toe geen enkele test.

       • 🆕 TEST-BASELINE.JS (33 toetsen) — leren-van-normaal in
         pidlane-pids.js, dat in kopie onder test-waakronde stond en
         daar niet eens thuishoorde.

       • 🔁 PLMUTATE.SH — de tegenproef onder plcheck.sh. Zestien
         nagebouwde fouten, elk met de test die daarvan rood hoort
         te worden. plcheck meldt hoeveel tests er gedraaid zijn;
         dit meldt wat ze zouden merken.

       • ⚠️ BEVINDING, NIET GEREPAREERD: laag 2 en 3 van de
         meetketen staan uit. FILTERED_PIDS is gevuld met suffixen
         ('05') terwijl pidlane-datalog.js regel 75 de volledige PID
         toetst ('0105'), en dat is de vorm die parsePID doorgeeft.
         Spike-filter en smoothing worden daardoor voor álle PIDs
         overgeslagen. Blok 5 van testrun 6.3 meldt het als LET OP.
         Zie PIDLANE.md §11 — aanzetten is een gedragswijziging in
         de meetketen en verdient een eigen rit.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — HET VERSLAG KLOPT MET DE METING
                               (#72, #75, #76, #77, #78)

       • 🔬 EEN SENSOR DIE ÉÉN KEER TE TRAAG WAS, BLEEF EEN SESSIE
         LANG UITGEGRIJSD (issue #78). _pidHealth werd op precies
         twee momenten gevuld — de gezondheidscheck bij het
         verbinden, of een bewaard voertuigprofiel — en daarna
         schreef niets het oordeel ooit nog bij. Die scan doet één
         uitvraag per PID met een timeout van 1500 ms; komt daar
         niets uit, dan staat "nodata" er voor de rest van de rit.
         En omdat het oordeel meegaat in het voertuigprofiel, werd
         een toevallig misgelopen uitvraag een blijvend feit over
         die auto.

         Een geslaagde meting spreekt dat oordeel nu tegen: alleen
         naar boven, alleen als de waarde dezelfde meetlat haalt
         als de scan, en met een regel in het logboek. Stilletjes
         beter worden is precies de vorm waarin #29 en #74 maanden
         bleven staan.

         DAARONDER LAG NOG EEN FOUT. Van de vier PIDs uit de run
         van 01-09 waren er twee helemaal niet gemist: 0101
         (motorlampje) en 0121 (afstand met MIL aan) werden actief
         op "nodata" gezet door de dummy-detectie — een waarde
         exact op het definitie-minimum heet daar "waarschijnlijk
         niet aanwezig". Voor de MIL-familie is nul juist het
         antwoord dat je hoopt te krijgen. Blok 14 van de testrun
         wist dat allang; de gezondheidscheck wist het
         tegenovergestelde. Nu één lijst (PID_NUL_NORMAAL) die ze
         allebei lezen.

       • 📊 BLOK 7 HIELD EEN KOPIE BIJ VAN EEN REGEL DIE VERANDERD
         WAS (issue #76). "Welke tak zou PLLoad gekozen hebben?"
         rekende met `bezet >= bezetOp || fout >= foutOp` — precies
         de OF die op 23-08 uit PLLoad is gehaald omdat bezetting
         alléén geen tegendruk is. De spiegel verhuisde niet mee.

         Gevolg in de run van 01-09: "Tijd per zone: druk 87%"
         naast "Tempoverloop: 100% → 100%" en "geen enkele stap
         omlaag". Die drie zijn alleen te rijmen als de
         zoneverdeling iets anders meet dan de regeling doet — en
         met de echte regel was druk 0%. Het rapport las als een
         defecte regelkring die er niet was. PLLoad.zoneVan() is nu
         de enige plek waar die beslissing valt; blok 7 leent hem.

         En de Slotsom van datzelfde blok kende twee uitkomsten
         waar er drie zijn: "nooit geremd" telde als "0 ongevraagd
         geremd" en zou #15 dus sluiten op een meting die niet
         heeft plaatsgevonden.

       • 🔌 ELKE SESSIE MELDDE EEN HERVERBINDING DIE ER GEEN WAS
         (issue #77). PLRit start bij het laden van de app, dus de
         tikken vóór het verbinden zetten de vlag op false — en de
         eerste, volstrekt normale verbinding telde daarna mee. Met
         0 gaten ernaast stuurt de regel eronder je dan naar de bus
         of de adapter: een gratis vals spoor in de meting die #18
         moet beantwoorden.

       • 🕑 "MELDINGEN SINDS HET BEGIN VAN DEZE RUN" TELDE DE HELE
         RINGBUFFER (issue #75). In de run van 01-09 meldde die
         regel 33 app-logregels; de laatste daarvan was van
         22:29:21 en de run begon om 22:32:02. Er was niets bij
         gekomen.

         Dat viel niet te repareren zonder #72: beide logs droegen
         alleen een kloktijdstring ("22:33:41"), en die is niet met
         een starttijd te vergelijken zonder een omrekening die om
         middernacht stukgaat. log() en btDiag() zetten er nu een
         epoch-tijdstempel bij.

       • 📜 DE APP-LOG KAPTE STIL AF OP 500 REGELS (issue #72). Wie
         het logboek opensloeg na een rit van een half uur zag een
         lijst die er compleet uitzag en dat niet was — en wat er
         als eerste uit rolde was juist het oudste: de opstart, de
         protocolkeuze, de eerste opruimacties. De BT-log doet dit
         al goed. Nu de app-log ook: kop, staart, en een zichtbare
         regel ertussen die zegt hoeveel er weg is. Cap van 500
         naar 1200, want dit is de rustigste van de twee logs.

       • ✅ TESTS. test-zonespiegel.js, test-meldingenteller.js en
         test-healthherziening.js zijn nieuw; test-rit.js en
         test-applog.js zijn uitgebreid. Alle vijf met tegenproef.
         Testrun 6.2 meet in blok 5 wat er in deze oplevering
         veranderd is — acht proeven, allemaal gratis.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-02 (CET) — DE TOKENKETEN: DE TELLER VOLGT
                               DE SERVER, DE CHIP VOLGT DE ROL

       • 🎟️ EEN ACTIVATIECODE KON VERBRANDEN. /credits/redeem
         stempelde de code eerst af als gebruikt en keek pás
         daarna of er een ingelogde klant was om hem op bij te
         schrijven. Was die er niet, dan kwam er ok:true met
         saldo:null terug: code verbruikt, tegoed nergens, en de
         klant die er €4,99 voor betaalde staat met lege handen.

         De app haakte daar sinds 29-08 zelf al op af, maar een
         controle in de app is een verzoek en geen grens — een
         oudere versie, een herhaald verzoek of een curl kwam er
         gewoon langs. De sessiecontrole staat nu vóór de eerste
         schrijfactie. GebruiktDoor komt bovendien uit die sessie
         in plaats van uit de body, waar de aanvrager zelf kon
         invullen op wiens naam de code kwam.

       • ⚡ DE TELLER LIEP OP DE SCHATTING. De Worker boekt af op
         het echte verbruik en stuurt het saldo terug in de header
         X-PidLane-Saldo. Die header staat in
         Access-Control-Expose-Headers en §8 van PIDLANE.md
         beschreef sinds juli dat apiFetch hem uitleest. Er las
         niemand: nergens in public/ stond die naam.

         Het verschil is niet cosmetisch. Mislukte de PATCH op
         Airtable, dan ging er niets van het saldo af terwijl de
         app wel aftrok — de klant zag tokens verdwijnen die hij
         nog had. PLCredits.volgServer() leest de header nu uit,
         en bij een 402 het saldo uit de body.

       • 🔋 DE TOKENCHIP VOLGT DE ROL, NIET HET LAADMOMENT
         (issue #52). De chip werd getekend bij het laden van de
         pagina — dus vóór de login — en daarna keek er niets meer
         naar. Een beheerder hield zo "⚡ tokens onbekend" in de
         linkeronderhoek staan. PLCredits.chip() bestond al als
         publieke ingang en werd door niemand aangeroepen;
         finishLogin() en logout() doen dat nu.

         Daarbij kwam een toestand aan het licht die niet in het
         issue stond: NIEMAND ingelogd viel door alle takken van
         _vrijgesteld() heen en gold als "betaalt". Er stond dus
         ook een chip op het loginscherm. De regel is nu één zin:
         alleen een ingelogde klant betaalt met tokens, en alleen
         die ziet de chip.

       • 💶 EERSTE FASE BLIJFT HANDMATIG (issue #42). Er komt geen
         koopknop in de app: tokens verkopen ín de app is precies
         wat Google's betaalregels raakt, en die vraag is niet
         beantwoord. Zolang tikkie_kopen leeg staat in de
         Config-tabel loopt het aanvragen per mail en verstuurt de
         beheerder de code met de hand.

         Die mail draagt nu het account waar de tokens op moeten,
         plus het pakket en de prijs. Zonder dat begint elke
         aanvraag met "en wie ben jij?" en duurt hij een dag
         langer.

       • 🔎 EN EEN KASBOEK DAT NIET BESTAAT (issue #83). §8
         beschreef een TokenLog-tabel met negen velden, vier
         bronnen en een functie tegoedLog() die nooit in worker.js
         heeft gestaan. Twee keer op één pagina stond er een
         correcte beschrijving van iets dat niet gebouwd was, en
         beide keren was dat genoeg om het te laten liggen. §8
         zegt nu wat er wél staat.

       • ✅ TESTS. test-tokenchip.js (19 toetsen),
         test-saldokop.js (16) en test-codeverzilver.js (21) zijn
         nieuw, alle drie met tegenproef: bouw de oude fout terug
         en er worden er 4, 4 en 1 rood. test-proeftegoed.js logt
         nu in als klant — een tegoed zonder account bestaat niet
         meer. Testrun 6.1 meet in blok 5 wat hier veranderd is.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-01 (CET) — DE RITWAARNEMER MEET WEER,
                               EN DE RIT WORDT BEGELEID

       • 📏 DE RITWAARNEMER TELDE GEHEUGEN IN PLAATS VAN METINGEN
         (issue #74). PLRit telde elke sleutel in pidVals als monster,
         en pidVals bewaart de laatst bekende waarde tot de verbinding
         verbroken wordt. Een sensor die één keer gelezen was — door de
         gezondheidscheck, een eerdere sweep of blok 6 — leverde daarna
         eeuwig "monsters met nul veranderingen" op, en blok 14 las dat
         als "bevroren tijdens het rijden".

         HOE JE HET ZAG. In de run van 01-09 melden alle PIDs precies 56
         monsters: 010B met 390 busreads net zo goed als 0123 en 0159
         met nul. Identieke tellingen bij totaal verschillende
         busactiviteit — dat getal was het aantal tikken, niet het aantal
         metingen. De conclusie eronder, "dit is een parser- of
         definitiefout", ging over sensoren die niemand had uitgevraagd.

         DIT HAALT DE SLUITING VAN #19 ONDERUIT. Dat issue ging op 27-08
         dicht op "0123: 1 wijzigingen, 10130-15040 (108 monsters) — in
         beweging". Eén wijziging met 4910 kPa spreiding over 108
         monsters is geen bewegende sensor maar een PID die tweemaal is
         gelezen. #19 staat weer open.

         DE BRON BESTOND AL. updPID() zet _pidLastUpd[pid] bij elke
         geparste waarde. Verschuift dat stempel niet tussen twee tikken,
         dan is er niets gemeten. Ontbreekt de bron helemaal, dan meet
         PLRit NIETS en zegt blok 14 dat — geen stille terugval, want zo
         bleef deze fout vier ritten onzichtbaar.

         BLOK 14 SCHEIDT NU VIJF GROEPEN waar er twee waren: bewogen,
         gemeten maar stil, hoort stil te staan, te weinig gemeten, en
         niet gemeten. Alleen de tweede is de populatie voor de
         opruimregel. De steunbitmaskers 0100/0120/0140/0160 en 0102
         staan nu bij "hoort stil te staan": "0120 vast op 160" was de
         eerste byte van een bitmasker en betekende niets.

       • 🧭 DE BEGELEIDE RIT — tien stappen in plaats van negen regels
         tekst om te onthouden. De rit van 01-09 verloor drie vragen
         tegelijk, geen van drieën door een bug: vijf minuten gereden
         waar er tien nodig waren, niet genulsteld, en 0123/0159 buiten
         de pollronde terwijl de hoofdvraag over die twee ging. Het
         verslag meldde dat pas achteraf, als "staat hij in de actieve
         selectie?" en "niet uitgevoerd deze run".

         Een voorwaarde die je achteraf meldt is een verwijt; dezelfde
         voorwaarde vooraf is een knop. Elke stap zegt wat hij is, waarom
         hij moet, wat de app zojuist zelf deed en wat jij doet — en je
         bevestigt hem. Overslaan mag, met de reden erbij, en die reden
         komt in het verslag. Stap 2 zet de meet-PIDs in de selectie,
         stap 3 zet alle aanvragers aan zodat de bus vol staat, stap 4 is
         de nulmeting, stap 5 toont tijdens het rijden hoeveel PIDs er
         ECHT ververst worden.

         PAUZE EN AFRONDEN STAAN BIJ ELKE STAP. Moet je stoppen, dan krijg
         je een half verslag met de gehaalde stappen, de markeringen en
         een regel NIET MEER AAN TOEGEKOMEN. Beter dan een verloren rit.

       • 📍 MARKEREN. Eén knop, vier bestemmingen: de app-log, de BT-log,
         de bulk-recorder en het verslag — met kloktijd, opmerking,
         snelheid en toerental. Zonder markering is een piek om 22:31:14
         een getal zonder betekenis.

       • 🧪 test-begeleid.js is nieuw (14 toetsen met tegenproeven) en
         test-rit.js modelleert de versheidsstempels nu met een Proxy op
         pidVals, precies zoals updPID ze zet — de oude test slaagde omdat
         hij de bug modelleerde. Bouw je #74 terug in PLRit, dan worden
         zeven toetsen rood.

       • ⚠ NIET OPGELOST, en dat staat zo in de campagne: #75 (de
         meldingenteller telt de hele ringbuffer), #76 (blok 7 rekent met
         de PLLoad-regel van vóór 23-08), #77 (de eerste verbinding telt
         als herverbinding) en #78 (een health-oordeel wordt nooit
         herzien). Elk een eigen commit.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-01 (CET) — BLOK 14 LEEST BIJ DE BRON

       • 🧭 DE OPRUIMMELDING VAN BLOK 14 KLOPT WEER (issue #29). Elke
         testrun vroeg "is er iets opgeruimd?" en zocht het antwoord door
         in het log te grepen op het woord "opgeruimd". Op 27-08 meldde
         hij "niets opgeruimd in 9 min — controleer of hij aanstaat",
         terwijl het log van diezelfde rit twee opruimacties bevatte. De
         regel stond aan en had gevuurd; het advies stuurde je naar
         precies het onderzoek dat je niet moest doen.

         DE OORZAAK IS DE BRON, NIET DE ZOEKACTIE. Allebei de logs zijn
         ringbuffers: pidlane-auth.js kapt localLog af op 500 regels,
         pidlane-btflow.js kapt _btLog af op 1400. Een rit van een half
         uur wist daarmee zijn eigen bewijs — en wat als eerste sneuvelt
         is het OUDSTE, dus juist de opruimactie van vroeg in de rit.
         Blok 14 leest nu pidOpgeruimdLijst() uit de gate zelf: een Set
         die de hele sessie blijft staan, met per PID de reden erbij. Het
         log levert nog de tijdstippen en beslist verder niets.

         VIER STANDEN, EN GEEN ENKELE STUURT NOG NAAR HET VERKEERDE
         ONDERZOEK. Gate gevuld = een telling met reden. Gate leeg = ok,
         mét de bron erbij: geen enkele sensor bleef lang genoeg stil, en
         dat is een uitkomst en geen storing. Gate leeg terwijl het log er
         wél een noemt = FOUT, want dan spreken twee plekken die hetzelfde
         horen te weten elkaar tegen. Geen bron = geen conclusie.

       • 🧪 test-opruimmelding.js is nieuw: 27 toetsen op de melding, met
         de oude log-lezende versie nagebouwd als tegenproef. Bouw je de
         fout terug in de echte functie, dan worden er 13 rood.

       • 📋 Testrun 5.9: blok 5 meet de weg naar de gate in de draaiende
         app — wat een node-test niet kan zien, en precies het gat waar
         #29 aan leed — en controleert dat de zin "controleer of hij
         aanstaat" in geen enkele stand meer terugkomt. CAMPAGNE vraagt om
         de vergelijking die alleen een lange rit kan geven: noemt blok 14
         sensoren die in het logboek niet meer terug te vinden zijn?

       • ⚠️ NIET OPGELOST, MET OPZET: localLog kapt nog steeds STIL af.
         shift() laat niets achter dat zegt dat er iets weg is; de BT-log
         doet dat wél. Blok 14 heeft er geen last meer van, het logboek dat
         je zelf openslaat nog wel. Staat in §11 van PIDLANE.md.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-01 (CET) — SLIM IS DE STANDAARD

       • 🧠 DE SLIMME WEERGAVE IS DE STARTWEERGAVE. Hij stond sinds
         vanmiddag achter een knop die je elke keer opnieuw moest
         indrukken. Onderweg naar deze wijziging kwam een oudere fout boven:
         setPidView() schreef de gekozen weergave netjes weg in pl_pidview,
         en NIEMAND las die sleutel ooit terug — de regel in
         pidlane-theme.js zei het er letterlijk bij ("genegeerde voorkeur").
         Een instelling die je kiest, die wordt opgeslagen en die de app bij
         de volgende start weggooit is geen instelling maar een knop die
         doet alsof. Er waren bovendien drie plekken die iets over de
         startweergave zeiden, en ze zeiden het alle drie anders:
         pidViewMode ("dots"), de active-klasse in index.html ("full") en de
         aanroep in theme.js ("dots"). Nu is er één bron
         (PID_VIEW_STANDAARD) en één plek die hem toepast
         (plPidViewHerstel).

       • 🎛️ NIEUW VAK: DE TELLERPLAAT (issue #68). Toerental, gaspedaal,
         gasklep en motorbelasting staan niet langer los tussen de rest maar
         naast elkaar als staande meters in één paneel — met een oranje
         streepje op de waarschuwingsgrens waar die bekend is, en een grijze
         sleepwijzer op de hoogste waarde van de laatste 60 metingen.
         DE MEETLAT IS BEWUST ANDERS DAN DIE VAN DE TEMPERATUURBALK: de
         meter toont de stand binnen het eigen bereik (0-8000 rpm), de balk
         de marge tot de eigen grens. Een gaspedaal hééft geen gevarengrens
         — vol gas is geen storing — dus "hoe dicht bij de grens" is daar
         een vraag zonder antwoord. Liggend en staand zijn daarom twee
         vormen met twee betekenissen, en niet twee keer hetzelfde plaatje.
         De EGR-klep en de EVAP-spoelklep blijven er bewust af: ook kleppen
         in procenten, maar emissieregeling en geen bestuurdersinvoer.

       • 🚪 HET SENSORKEUZESCHERM LAAT DE WEERGAVE MET RUST. toggleLade()
         zette hem op "dots" zodra de lade openging — een stille
         overschrijving van een keuze die de gebruiker zelf had gemaakt. Met
         Slim als standaard zou dat elke sessie raak zijn geweest, want
         sensoren kiezen is het eerste wat je doet; je had de nieuwe
         standaard dan nooit gezien.

       • 🌡️ EEN TEMPERATUURBALK ZONDER GRENS ZEGT DAT ZELF (deel van issue
         #66). Zonder bekende waarschuwings- of gevarengrens valt de schaal
         terug op het PID-maximum, en dan staat de balk laag omdat de grens
         onbekend is — niet omdat het koud is. Die balken zijn nu gearceerd,
         met uitleg in de tooltip. De schaal zelf is niet veranderd: welke
         getallen kloppen, blijft een vraag voor een rit. Blok 5 van de
         testrun schrijft nu wél op wélke sensoren van déze auto het
         betreft, en dat was tot nu toe alleen te raden.

       • 🔬 TESTRUN 5.8. Blok 5 en CAMPAGNE herschreven voor deze ronde; de
         controles van #59 t/m #62 zijn eruit (afgerond en groen in hun
         eigen test-bestanden). De #58-proef blijft staan, niet uit
         gewoonte maar omdat issue #65 er nog op wacht en die meting alleen
         op een toestel iets zegt. test-slimmeweergave.js ging van 6 naar 10
         controles met 7 tegenproeven, waaronder de standaardweergave en de
         teruggelezen voorkeur. 57 tests, allemaal groen.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-01 (CET) — VIJF MELDINGEN UIT HET GEBRUIK

       • 📐 DE ONDERKANT VAN HET SCHERM VALT NIET MEER WEG achter de drie
         Android-knoppen (issue #58). Oorzaak was niet één te lang venster
         maar één verouderd getal: .app rekende met calc(100vh - 46px), en
         46 was de hoogte van de topbalk in de tijd dat die balk ook echt
         46px hoog was. Sinds edge-to-edge is hij 46px PLUS de statusbalk,
         en dat verschil viel er onderaan uit — samen met de navigatiebalk,
         die nergens werd meegeteld. Datzelfde getal stond op negen plekken.
         Er is nu één token: --pl-top. Onderin tellen .app, body, #fabLane,
         .ov, .modal, de bottom-sheets en de volschermlade --pl-sab mee.
         test-schermranden.js wijst voortaan elk kaal calc(100vh - 46px) af.

       • 🔌 HET PROTOCOLSCHERM PAST WEER OP EEN TELEFOON (issue #59). Er
         staat nog één kaart in beeld — het herkende protocol — met eronder
         "Handmatig kiezen (n protocollen)". De keuze zelf is niet ingeperkt:
         PROTOCOLS is ongewijzigd en er valt nog steeds evenveel te kiezen,
         alleen niet meer allemaal tegelijk. Herkent de adapter niets, dan
         staat de lijst meteen open; anders kijk je naar een leeg scherm.

       • 🔗 HOOGSTENS TWEE AUTOMATISCHE BEVINDINGEN IN BEELD (issue #60),
         ernstigste eerst, de rest achter "bekijk alles". Aan/uit staat in
         het ☰-menu en wordt onthouden. De bron van het vollopen zat NIET in
         de vijf correlatieregels maar in "leren-van-normaal": dat levert
         één bevinding per actief PID dat van zijn eigen historie afwijkt,
         dus met veertig sensoren veertig regels — en demodata wijkt per
         definitie overal af. De schakelaar is een schermkeuze: de AI krijgt
         via correlationLines() nog steeds alles, en dat staat ook in het
         venster zelf.

       • 🧠 NIEUWE WEERGAVE "SLIM" IN DE LIVE VIEW (issue #61). Bovenaan de
         dashboardwaardes groot (snelheid, brandstofpeil, verbruik, accu),
         daaronder alle temperaturen als één balkdiagram, onderaan de rest
         met een trendlijn — maar alleen waar het signaal ook echt beweegt;
         een rechte streep kost een halve tegel en zegt niets. Toerental,
         pedaalstand en motorbelasting staan BEWUST niet in het dashboard:
         die variëren te veel om als tellerstand te lezen.
         De balken staan voor de marge tot de EIGEN grens en niet voor het
         aantal graden. Anders is het diagram onleesbaar: koelwater op 90 °C
         naast uitlaatgas op 600 °C zou een streepje naast een volle balk
         zijn, terwijl het eerste alarmerend is en het tweede normaal.

       • 🧭 VÓÓR DE ANALYSE ÉÉN VENSTER MET VRAGEN (issue #62), in plaats
         van alleen de vraag of eerdere rapporten hergebruikt mogen worden.
         Drie korte vragen plus een tekstveld: heeft deze auto start/stop en
         stond dat aan, deed de klacht zich tijdens deze meting voor, en liep
         de meting door zonder gaten. Die laatste is voorgevuld met wat de app
         zelf uit de reeksen kan afleiden — maar het blijft een voorstel,
         want alleen de gebruiker weet of de adapter tussendoor los heeft
         gezeten. "Weet ik niet" levert bewust géén promptregel op.
         Start/stop is de belangrijkste: een motor die bij stilstand uit gaat
         ziet er in de data uit als afslaan, en zonder die vraag kan de AI dat
         verschil niet maken.

       • 🔬 TESTRUN 5.7. Blok 5 en CAMPAGNE herschreven voor deze vijf. De
         #58-proef meet echte afstanden op het toestel (statusbalk,
         navigatiebalk, waar de topbalk eindigt, waar het werkscherm ophoudt)
         — in een browser zijn beide zones 0 en zegt die proef weinig.
         Nieuw: test-bevindingen.js, test-slimmeweergave.js,
         test-meetcontext.js; test-schermranden.js en test-protocolkeuze.js
         kregen er een blok bij. 57 tests, allemaal met tegenproef.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-09-01 (CET) — TWEE LUISTERAARS OP ÉÉN KNOP

       • ⬅️ DE TERUGKNOP SCHAKELT DE APP NIET MEER WEG. De klacht bleef
         staan na twee reparaties, en beide keren om dezelfde reden: er
         hingen TWEE luisteraars aan 'backButton'. Eén in
         pidlane-archief.js (appBack) en één in pidlane-theme.js
         (closeTopOverlay). Capacitor roept elke luisteraar aan — de een
         onderdrukt de ander niet. De tweede deed minimizeApp() zodra zijn
         eigen, kortere lijst niets herkende, en op het welkomstscherm
         herkende die lijst per definitie niets. Eén tik zette de app dus
         op de achtergrond, dwars door de melding "tik nogmaals om af te
         sluiten" van de eerste heen.
         Beide eerdere reparaties zaten in archief.js. Daar was ook niets
         mis — de fout stond ernaast, in het bestand dat niemand erbij pakte.

       • 🧩 ÉÉN KETTING. closeTopOverlay() is weg, luisteraar en al. De
         takken die alleen daar stonden (needsUpdateModal, .pick-overlay,
         neonDash, climateDash, kebabMenu, connOv) zitten nu in appBack(),
         op hun plek in de volgorde meest-modaal → minst-modaal. connOv
         houdt zijn voorwaarde: alleen dicht als er verbinding is of demo
         draait, anders kijk je naar een leeg scherm zonder weg terug.

       • 🚫 exitApp() IS ERUIT. De terugknop sluit de app niet meer af en
         minimaliseert hem ook niet. Op de root komt er een korte melding,
         hooguit eens per twee seconden, zodat de knop niet stuk lijkt.
         Verlaten gaat met de home-knop of het takenoverzicht — een bewuste
         handeling, geen tik die er net naast zat.

       • 👁️ _plZichtbaar(): één zichtbaarheidstoets voor de hele ketting,
         inclusief de .hidden-class. Die kwam uit closeTopOverlay en stond
         niet in appBack: een venster dat met .hidden dicht staat gold daar
         als open, dus "sloot" back iets wat allang dicht was en deed de
         knop in de ogen van de gebruiker niets.

       • 🧪 test-terugknop.js (25 toetsen) draait de échte ketting uit
         archief.js in een nagebouwde DOM, plus een bronregel-toets die de
         luisteraars telt. Dat tweede met reden: vanuit JS is een tweede
         luisteraar niet waarneembaar — Capacitor houdt die lijst native
         bij. Precies dat maakte de bug twee ronden lang onvindbaar.
         Drie tegenproeven maken de test rood: de oude theme-handler, de
         oude exitApp-tik, en een tweede luisteraar.

       • 🔍 WAT HET NIET WAS, nagemeten en niet aangenomen: de www-map (een
         stub; de app laadt live via server.url), de Capacitor-versie, of
         het thema. De native AppPlugin sluit de app uit zichzelf nooit af,
         en de bridge-JS wordt ook bij een remote server.url geïnjecteerd —
         window.Capacitor.Plugins.App bestaat dus gewoon in de APK.

       • Testrun 5.6: blok 5 meet de terugknop met een verklikker op
         exitApp/minimizeApp, zodat de proef de app niet echt kan
         wegschakelen.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-08-29b (CET) — DE BELOFTE ZONDER KNOP

       • 🗑️ ACCOUNT VERWIJDEREN BESTAAT NU ECHT (#41). privacy.html zei
         letterlijk "Gegevens bij je account verwijder je via Mijn account",
         en pidlane-privacy.js herhaalde dat in het disclosurescherm. Die knop
         bestond niet en er was geen verwijderroute in de Worker. Een
         verklaring over persoonsgegevens die de app niet kon waarmaken — de
         derde van dezelfde soort op één dag, na #31 en #49.
         Google eist het bovendien voor elke app waarin je een account kunt
         aanmaken: een verwijderoptie ín de app én een publieke URL voor het
         Play Console-veld "Data deletion". Er was geen van beide.

       • ⏳ MARKEREN, NIET METEEN WISSEN. POST /klant/verwijder zet Status op
         "verwijderd" en het moment in het nieuwe veld VerwijderdOp; het record
         gaat 30 dagen later definitief weg. Voor de gebruiker is het account
         meteen weg — inloggen wordt geweigerd en een lopend sessietoken ook —
         maar een vergissing is in die periode nog te herstellen. Het
         wachtwoord moet erbij: een sessie is genoeg om je saldo te bekijken,
         niet voor iets onomkeerbaars op een toestel dat even onbeheerd ligt.

       • 🧹 EN ER RUIMT NU IEMAND OP. Dit was het meeste werk en het
         makkelijkst over het hoofd te zien: er was geen cron en geen
         scheduled() in dit project, dus "binnen 30 dagen" hing aan iemand die
         eraan denkt. Nu draait een dagelijkse cron om 03:00 UTC, én staat er
         een knop in admin.html die dezelfde functie aanroept. Die twee samen
         zijn een keuze: een automaat die je niet kunt zien is een automaat
         waarvan je maar moet aannemen dat hij draait. De adminlijst toont de
         wachtrij met de datum waarop elk record weggaat.
         Een record met status "verwijderd" maar zonder bruikbare datum wordt
         NIET gewist en WEL gemeld — de termijn is dan niet aantoonbaar om, en
         stil laten staan is hier net zo fout als stil wissen.

       • 🔒 TOEGANG LOOPT LANGS ÉÉN PLEK. Status === "geblokkeerd" stond twee
         keer los in worker.js, in handleKlantLogin en in handleMessages. Dat
         is de vorm waarin de tweede plek wordt vergeten zodra er een status
         bijkomt — en dan kan een verwijderd account met een lopend
         sessietoken nog gewoon AI gebruiken. klantToegangProbleem() is nu de
         enige die daarover gaat.

       • 📄 NIEUW: public/verwijderen.html, de publieke pagina voor het Play
         Console-veld. privacy.html en pidlane-privacy.js zeggen nu wat er
         écht gebeurt, inclusief dat een resterend tokentegoed vervalt.
         Het akkoord blijft geldig: er wordt niets méér of anders verwerkt, de
         belofte is waargemaakt en niet veranderd.

       • ✅ test-account-verwijderen.js, 39 toetsen. Vijf nagebouwde fouten
         maken hem rood. De scherpste bewaakt dat de bewaartermijn uit
         worker.js op alle vier de plekken staat waar hij aan de gebruiker
         verteld wordt — zet KLANT_BEWAARDAGEN op 14 en de teksten liegen
         zonder dat er iets stukgaat. Testrun 5.5.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-08-29a (CET) — TWEE SPOREN DIE ER NIET WAREN

       • 📡 EEN SENSOR AANZETTEN WERD NIET GELOGD, UITZETTEN WEL (#31). Het log
         van 27-08 had dertien regels "Sensor uitgezet via dubbeltik" en nul
         regels over een sensor die erbij kwam, terwijl er wel degelijk
         sensoren zijn aangezet. Die asymmetrie is misleidend en niet alleen
         onvolledig: wie hem leest concludeert dat de selectie alleen kleiner
         is geworden. Bij het nakijken van die rit was daardoor niet te zeggen
         of de vijftien niet-bewegende sensoren uit blok 14 het gedrag van de
         auto waren of handmatig aangezette PIDs die de ECU niet kent — het
         verschil tussen een bevinding en ruis.
         Vijf handelingen wijzigen de selectie (vinkje, dubbeltik,
         standaardset, "+ Alles" per categorie, preset) en melden nu alle vijf
         via plSelectieMeld() in pidlane-pidgate.js. De losse regels die drie
         van die plekken zelf schreven zijn weg. De melder krijgt géén lijst
         van wat er zou veranderen maar een momentopname van vóór de
         handeling, en rekent het verschil zelf uit tegen de echte activePIDs —
         een aanroeper kán dus niet iets anders melden dan wat er gebeurd is.
         Een preset van veertig PIDs geeft één regel met het aantal en twee
         voorbeelden, geen muur.

       • ⚡ HET PROEFTEGOED HING AAN HET TOESTEL (#49). saldo() in
         pidlane-credits.js deelde CFG.gratisStart (25) uit zodra de
         localStorage-sleutel ontbrak, dus app-gegevens wissen was een knop die
         onbeperkt tokens gaf. Onschadelijk zolang de Worker het echte saldo
         bijhield — maar credits zijn nu het enige verdienmodel, en dan is een
         tweede plek die tegoed uitdeelt het grootste gat. Het toestel deelde
         bovendien 25 uit en handleKlantOnboarding 20: twee getallen voor één
         begrip.
         De client deelt nu niets meer uit en telt niets meer bij; het
         proeftegoed komt van /klant/onboarding, dat KLANT_START_SALDO bijboekt
         en StartTegoedGegeven zet. localStorage is nog een afschrift.
         Om te voorkomen dat de fix de app onbruikbaar maakt kent saldo() drie
         toestanden in plaats van twee — zoveel, nul, en ONBEKEND. Onbekend als
         nul lezen zou elke analyse blokkeren op een getal dat de client zelf
         verzon. De saldochip, het kostenvenster en preflight() vragen daarom
         saldoBekend() erbij; onbekend laat door en de Worker weigert alsnog
         met 402 als het tegoed echt op is.
         Een activatiecode wordt alleen nog op een account bijgeschreven en
         haakt af vóór het verzoek als je niet ingelogd bent — anders stempelt
         de Worker de code af als gebruikt en komen de tokens in localStorage
         terecht, waar de server ze nooit ziet.

       • 👤 "MIJN ACCOUNT" VOLGT NU DE ROL (#49). pasMenuAan() verbergt
         kbAccount voor een niet-klant, in dezelfde functie en om dezelfde
         reden als het adminblok. Dat scherm zei tegen een beheeraccount dat
         analyses "in je abonnement zitten" — een abonnement dat niet bestaat.
         Cosmetisch, geen beveiliging: die zit in de Worker, die elk
         beheerverzoek aan X-Admin-Token toetst.

       • ✅ TWEE NIEUWE TESTS IN DE GATE, allebei met tegenproef:
         test-selectielog.js (35 toetsen) en test-proeftegoed.js (24 toetsen,
         vijf nagebouwde fouten die hem rood maken). test-inlog-sessie.js is
         herzien: die eiste tot nu toe dat de saldosleutel op "0" bleef staan,
         juist omdat wissen 25 tokens uitdeelde. Die eis draait mee, met de
         oude reden erbij. Testrun 5.4: blok 5 en CAMPAGNE toetsen wat er in
         déze update veranderd is.

 ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-08-28g (CET) — DRIE STILLE FOUTEN IN DE MEETKANT ZELF

       • 🧻 DE APP-LOG KWAM NOOIT BINNEN BIJ DE TESTRUN (#29). Hij werd op DRIE
         plekken gelezen uit window._appLog en window.logBuffer, en die bestaan
         nergens in public/. Alle drie kregen dus altijd een lege array, zonder
         ooit een fout — de terugval op een lege lijst ving het netjes op.
         Gevolgen, alle drie zichtbaar in de run van 28-08 19:09: blok 14 zei
         "niets opgeruimd" terwijl de opruimregel twee keer had gevuurd (met
         als advies "controleer of hij aanstaat" — precies het onderzoek dat je
         niet moet doen), blok 11 meldde "app-log 0 regels" naast 1183
         BT-regels, en het opgeslagen rapport had nooit een APP-LOG-sectie.
         De echte bron is plLokaalLog(), zoals het logboek hem al las. Nu één
         gedeelde helper _appLogRegels() die een fout MELDT in plaats van stil
         nul terug te geven.

       • 📉 BLOK 7 PRESENTEERDE EEN NULMETING ALS "GEEN VERSCHIL" (#12). De
         deel-door-nul-vangst gaf 0 terug en 0 viel door |verschil| < 15 in de
         tak "vrijwel geen verschil". 0 ms tegen 144 ms werd zo +0% en
         "bezetting voorspelt hier geen tegendruk" — de omgekeerde conclusie,
         op de regel die de Slotsom voedt die bepaalt of de PLLoad-vraag dicht
         kan. Nu vallen nulmetingen vóór de mediaan uit de groep, met
         vermelding van hoeveel er weg zijn, en krijgen een lege groep en een
         mediaan van nul allebei een eigen uitkomst.

       • 💶 DE PRIJSTABEL KLOPTE NIET MEER (#48). Opus stond op $15/$75 (Opus
         3-generatie; huidige Opus is $5/$25) en er stond een introductieprijs
         voor Sonnet 5 in die niet bestaat — met een klokvergelijking die op
         01-09 vanzelf naar $3/$15 zou springen. Dat raakt de euroteller voor
         de beheerder, niet de klantafrekening (die loopt langs tegoedTarief()
         in worker.js). Tarieven staan nu in dollar met de koers als aparte
         constante, zonder klok.

         DE VORM VAN ALLE DRIE IS DEZELFDE: de app mat goed en rapporteerde
         verkeerd. Dat type is van buitenaf niet te onderscheiden van een echte
         bevinding, en een test die dezelfde verkeerde bron leest staat vrolijk
         groen mee. Vandaar drie nieuwe tests in de gate mét tegenproef:
         test-applog.js, test-bezetting.js, test-modelprijs.js.

       • 🧹 Zes dode element-opzoekingen weg (#24 punt 2), ná een verse
         inventaris — van de 15 nooit-aangemaakte id's bleken er zeven wél te
         bestaan (dynamisch via _ov(), of in lijsten van te sluiten modals).
         monitorBtn blijft: dat is een bewuste compatibiliteitsguard met
         commentaar. refreshAdminLogRow is een hele dode functie en verdient
         een eigen rondje.

     Build: 2026-08-28f (CET) — BLOK 5 CORRIGEERT DRIE EIGEN FOUTEN

       • 🧪 DE TESTRUN VROOR ZICHZELF DICHT. Na build e meldde een echte run:
         het venster kwam in beeld, maar geen knop en geen scroll werkten meer.
         Oorzaak: de nieuwe SPP-controle deed een EIGEN conn.spp.read({address})
         los van de poll-lus in pidlane-bt.js, die dezelfde verbinding al elke
         50ms uitleest. Twee gelijktijdige reads op één serial-verbinding, en de
         plugin bleef hangen — de hele testrun is één lange await-keten, dus
         alles erna liep vast, óók "Sluiten".
         Fix: geen eigen read() meer. pidlane-bt.js logt zelf al de eerste
         read() van elk commando naar _btLog; blok 5 leest die regel nu terug
         in plaats van er zelf nog een uit te lokken. Les, vastgelegd in
         PIDLANE.md §11: een controle die meeloopt in de testrun mag nooit I/O
         doen op een verbinding die de app zelf ook gebruikt.
       • Twee kleinere zelfgemaakte fouten uit dezelfde ronde, óók gefixt: de
         "niet verbonden"-melding zocht window._btAdres (bestaat niet — het
         echte veld is window._sppConn), en de env(safe-area)-scan sloeg aan op
         zijn EIGEN toelichting in pidlane.css ("Waarom twee lagen...") omdat
         hij commentaarblokken niet oversloeg. Beide nagemeten: de scan geeft nu
         0 op de echte css (was 1), een echt lek wordt nog steeds gevonden.

     Build: 2026-08-28e (CET) — OOK DE ANDERE VENSTERS ONDER DE STATUSBALK UIT

       • 📱 DE TOPBALK WAS NIET HET ENIGE VENSTER. Een schermfoto liet zien dat
         de topbalk (build d, hierboven) netjes onder de statusbalk uitschuift,
         maar het Logboek niet: "Logboek", "Sluiten" en de regelteller lagen
         half achter de systeemklok. De topbalk was de enige plek die was
         aangepakt — de app bouwt ~20 andere volschermvensters zelf op met een
         losse fixed/inset:0-div, elk met eigen padding en zonder gedeelde
         class.
         Nagelopen welke vensters ECHT tegen de rand liggen (geen backdrop
         ertussen — gecentreerde dialogen en onderaan-uitschuivende vellen
         blijven bewust ongemoeid) en van --pl-sat/--pl-sab voorzien: het
         Logboek, het testrunpaneel, het Veldlab-dashboard, de "diepe
         diagnose"-stappen, en de neon-HUD, rittracker en caravantracker in
         index.html.
         test-schermranden.js bewaakt dit met tegenproef: alle vijf
         teruggedraaide varianten worden rood. Het Logboek is bovendien echt
         gemeten (Playwright, 412px): zonder inset 12px van de rand, met een
         gesimuleerde inset van 36px schuift de kop mee naar 48px.

     Build: 2026-08-28d (CET) — CAPACITOR 8, ANDERS NEEMT PLAY DE APP NIET AAN

       • 📱 TARGETSDK 34 → 36. android/ staat niet in de repo: de build maakt
         hem elke keer uit het template van de Capacitor-versie in package.json.
         Capacitor 6 brengt API 34 mee, en de Play Store weigert per 31-08-2026
         alles onder API 36 — nieuwe apps én updates. De bundel die er lag was
         dus onuploadbaar, met een melding die nergens naar de oorzaak wijst.
         Capacitor 6 → 8 (niet 7: die geeft 35 en is ook te laag). Daarmee ook
         AGP 8.2.1→8.13.0, Gradle 8.2.1→8.14.3, Java 17→21, minSdk 22→24
         (Android 5.0/5.1 vallen af).

       • 🔌 DE SPP-PLUGIN IS VAN EIGENAAR GEWISSELD. @e-is/capacitor-bluetooth-
         serial staat sinds 31-12-2024 stil op 6.0.3 en kon niet mee. Vervangen
         door @ascentio-it/capacitor-bluetooth-serial 8.0.1 — een fork die
         onder dezelfde naam BluetoothSerial registreert, dezelfde methodes
         heeft en read() nog steeds als {value:"..."} beantwoordt.
         In public/ verandert daarvoor geen regel code: alles loopt via
         window.Capacitor.Plugins.<naam> en nergens via een import. Dat is de
         reden dat een Capacitor-major hier goedkoop is, en die eigenschap is
         het waard om zo te houden.

       • 📏 VEILIGE ZONE (--pl-sat / --pl-sab). Vanaf targetSdk 35 dwingt
         Android edge-to-edge af: de WebView tekent onder de status- en
         navigatiebalk, en bij targetSdk 36 doet de oude ontsnapping
         (overlaysWebView:false) niets meer. De topbalk had als enige nog geen
         marge — die stond sticky op top:0 en zou dus onder de klok van Android
         schuiven, met het logo dat we deze week net hebben rechtgezet.
         Twee tokens naast de z-index-tokens, om dezelfde reden: één plek. Ze
         zetten Capacitor's --safe-area-inset-* vóór env(), want WebView onder
         versie 140 geeft bij env() verkeerde waarden terug.
         LET OP bij het lezen van de diff: de topbalk heeft DRIE regels (de
         gewone, die onder 480px en die van uiL) en alle drie zetten padding
         opnieuw. Twee daarvan gooiden de marge weg terwijl de hoogte hem wél
         meetelde — dan wordt de balk hoger zonder dat de inhoud meeschuift.
         Nagemeten: zonder inset is de balk in alle drie de standen exact
         gelijk aan die van main.

       • 🚦 DE BUILD CONTROLEERT HET API-NIVEAU, EN INJECTEERT HET NIET.
         PLAY_MIN_TARGET_SDK staat als één getal in build-apk.yml; de build
         leest android/variables.gradle en stopt als het daaronder zit.
         Bewust geen injectie: dan staat het getal op twee plekken en is bij de
         volgende verhoging niet te zien welke wint. Volgend jaar is dit dus
         één versienummer in package.json en één getal in de workflow.
         test-capversies.js bewaakt dat de zes Capacitor-pakketten dezelfde
         major houden en dat de JDK meebeweegt — de halve upgrade is hier de
         klassieke fout.

     Build: 2026-08-28c (CET) — BETAALLINKS UIT DE CODE (#24)

       • 💶 TIKKIE-LINKS — stonden hardcoded in pidlane-klant.js, in een
         publieke repo. Komen nu uit de Config-tabel via /api/config, te
         beheren in admin.html onder "Betaallinks". Niet omdat zo'n link
         geheim is (wie hem heeft kan betalen, niet incasseren) maar omdat je
         hem anders niet kunt wisselen zonder een deploy — en dat is precies
         wat je wilt kunnen als er een verkeerde rondgaat.
         CFG.tikkieKopen/tikkieDonatie zijn nu GETTERS: de config komt pas ná
         het inloggen binnen, dus een vaste waarde zou de stand bevriezen op
         het moment dat het bestand laadt, en dat is altijd leeg.
         LET OP de nieuwe grens: de waarde komt uit Airtable en belandt in een
         href. Alleen https://tikkie.me/… wordt geaccepteerd — zonder die
         toets voert een klik uit wat er in die tabel staat, en _esc() dekt
         dat niet af (dat ontsnapt HTML, niet het schema van een URL).
         Leeg laten mag en blijft de bestaande, getoetste toestand: dan toont
         het scherm "Tokens aanvragen" per mail.
         De oude links staan nog in de git-geschiedenis; alleen een nieuwe
         Tikkie haalt die echt uit omloop.

     Build: 2026-08-28b (CET) — DE AIRCO IS GEEN DEFECT (#30)

       • 🌬️ RUW STATIONAIR — de watcher STAT_RPM meldde op 27-08 twee keer
         "ruw stationair" (65 en 193 rpm) terwijl het de airco was die in- en
         uitschakelde. De MÉTING klopte; de verdachtenlijst eronder niet, en
         die komt in een klantrapport terecht. Een monteur naar valse lucht,
         bobines en bougies sturen voor een normaal werkende airco is duurder
         dan geen melding.
         De melding noemt de airco nu eerst, met een handeling die de
         gebruiker zelf kan doen (zet hem uit en kijk of het blijft). De dure
         verdachten blijven staan, maar erachter.
         BEWUST GEEN drempel omhoog: dan verdwijnt 193 rpm, maar echt ruw
         lopen ook. En bewust nog geen automatisch onderscheid — een
         inkoppelende compressor is te zien aan een sprong in de
         motorbelasting, maar valse lucht geeft óók belastingvariatie, en waar
         die grens ligt is zonder metingen aan een auto met schakelende airco
         niet te zeggen. Daarom leest de watcher 0104 nu wél mee en zet hij de
         gemeten belastingspreiding in de melding: dat zijn de cijfers die het
         onderscheid later mogelijk maken.

     Build: 2026-08-28 (CET) — DE SESSIE: INLOGGEN EN UITLOGGEN (#24)

       • 🔑 INLOGGEN MET EEN E-MAILADRES — doLogin() probeert bij een @ in de
         gebruikersnaam eerst de klantroute. Een AFGEWEZEN klantlogin deed
         daar `return`, waardoor de Users-route onbereikbaar was: een
         medewerker met een e-mailadres als gebruikersnaam kon niet inloggen.
         Alleen een uitzondering (server onbereikbaar) viel door, een nette
         afwijzing niet. Nu valt ook een afwijzing door. Een BLOKKADE stopt
         nog steeds hard — doorlopen zou daar het slot omzeilen, en dat is de
         helft die niet mee mocht veranderen.
       • 💳 UITLOGGEN LAAT GEEN SALDO ACHTER — logout() wiste alleen
         pl_session en pl_autoconn, dus op een gedeeld werkplaatstoestel zag
         de volgende gebruiker het saldo van de vorige. Er is nu
         PLCredits.vergeetKlant().
         LET OP de vorm van die fix: "wis de drie pl_credits_*-sleutels" is
         de voor de hand liggende oplossing en hij is FOUT. saldo() kent bij
         een ontbrekende sleutel het gratis proeftegoed toe, dus weggooien
         maakt uitloggen een knop die 25 tokens uitdeelt, zo vaak als je
         wilt. De sleutel gaat daarom op nul en wordt niet verwijderd.
         pl_credits_init (dit toestel kreeg zijn proeftegoed al) en
         pl_credits_kalib (tekens-per-token van het model, geen klantdata)
         blijven bewust staan.
       • 🧪 test-inlog-sessie.js — beide fixes als gedrag, met tegenproef:
         de oude `return` maakt hem rood, en het verwijderen van de
         saldosleutel ook.

     Build: 2026-08-27 (CET) — VIER SCHERMFOUTEN OP DE TELEFOON

       • 🔝 TOPBALK — het logo werd doormidden geknipt. .logo is het enige
         krimpbare kind van een balk met overflow:hidden, dus bleef er een
         halve icoon staan zodra de chips rechts de ruimte opaten. Onder 480px
         verdwijnt het logo nu in zijn geheel: versiering wijkt voor bediening.
       • 🛡️ RIT-MONITOR, TEGELS — de rasters stonden op repeat(4,1fr), en 1fr
         is minmax(auto,1fr): een spoor mag niet smaller worden dan zijn
         langste woord. INLAATLUCHT duwde het raster 19px buiten het scherm,
         waardoor "Verbruik nu" er half afviel en de tegels ongelijk breed
         werden (103/95/98/83px). Met minmax(0,1fr) zijn ze alle vier 90px.
       • 🛡️ RIT-MONITOR, KOP — "Waarschuwingen & onderbouwing" kon als flexkind
         niet krimpen onder zijn langste woord en liep naast de Rapport-knop
         het scherm uit in plaats van af te breken. min-width:0 haalt die bodem
         weg; de opmaak zelf verandert niet.
       • 🇳🇱 TAAL — "Basic system check" en "Start basic check" waren Engels in
         een Nederlandse app: nu "Basiscontrole systeem" en "Basiscontrole
         starten". De demoknop op het loginscherm blijft wél Engels — die tekst
         staat woordelijk in de Play-reviewnotitie.
       • 🧱 LAAGORDENING — de zwevende chips stonden op vier verschillende
         hoogtes (8500/9400/9400/9450), dus lag er niets vast en dook er steeds
         een modal onderuit. Ze delen nu één laag onder de hele modal-band, via
         benoemde --z-*-variabelen in pidlane.css.

     Build: 2026-07-26 22:00 (CET) — UI-OPSCHOONRONDE: MENU, TOPBALK,
     FAVORIETEN, RIT-MONITOR, BLIJVENDE DASHBOARDS

       • ☰-MENU — de bouw-/diagnosegereedschappen (Logs & data, Test-scenario,
         Nieuwste versie laden, Diagnosebundel, Copiloot, Busdiagnose) stonden
         los door het menu heen en lieten de dagelijkse items ondersneeuwen. Ze
         zitten nu onder één uitklapbare topregel "🛠️ Admin", die altijd dicht
         begint. Het menu heeft een max-height + scroll gekregen: met de groep
         open viel Uitloggen anders buiten beeld. De buiten-klik-handler telt
         nu ook #kebabMenu als "binnen" (het menu wordt naar <body> verplaatst).
       • 🎒 RIJSITUATIE — menu-item verwijderd; de functie zit al in het
         auto-invulscherm. openSituatie() blijft bestaan.
       • 🛡️ RIT-MONITOR — verplaatst van de diagnose-deur naar onderaan de deur
         Live PID-data, want het is een live meekijk-functie en geen eenmalige
         analyse. Menu-item weg. Belangrijk: dat menu-item was de énige aan/uit-
         schakelaar, dus die zit nu als knop op de pane zelf (#monPaneToggle).
         PLMon.userAan wordt niet meer uit localStorage hersteld — de monitor
         start elke sessie UIT (zie pidlane-monitor.js).
       • 🔝 TOPBALK — drie dingen: (1) ☰/🏠 en de chips stonden niet op één lijn
         omdat de knoppen een vaste hoogte hadden en de chips die uit padding
         haalden; alles staat nu vast op 30px met inline-flex + centrering.
         (2) Bij tekstgrootte L schaalde body{zoom:1.13} óók de topbalk, die een
         vaste hoogte en een vaste set chips heeft — die liep dan over de rand
         terwijl hij bewust niet horizontaal scrollbaar is; de topbalk groeit nu
         als enige niet mee. (3) De voertuignaam ("DEMO — Mazda CX-5 …") is uit
         de chip gehaald: dat was veruit de grootste ruimtevreter. De naam staat
         nu in de tooltip en in het voertuigoverzicht achter de chip; dát het om
         een demo gaat zie je al aan de oranje OBD-stip. De voertuig-dot leest
         daarom data-naam i.p.v. de zichtbare tekst.
       • ⭐ FAVORIETEN — het uitklap-paneel was position:absolute met z-index 40
         binnen .welcome-header; die stapelcontext ligt ónder de deurkaarten,
         dus het paneel werd half achter en half buiten beeld getekend. Nu een
         echt overlay-venster (#favOv) met wazige achtergrond, aan <body>
         gehangen zodat geen enkele stapelcontext er nog bij kan.
       • ❄️ BLIJVENDE DASHBOARDS — de opruimlogica zat alleen in openLiveView().
         Startte je een Wintercheck en ging je via 🏠 of een andere kaart verder,
         dan bleef #climateDash (fixed, z-index 9000) staan; het welkomstscherm
         (9500) dekte hem af, en zodra dat sloot stond de Wintercheck er weer
         bovenop. Nu één plCloseModeOverlays(), aangeroepen vanuit goHome(),
         openLiveView() én elke functiekaart. Lopende metingen worden
         geminimaliseerd, niet gestopt.
       • 💥 VERVERSEN — de pagehide-handler sloot wél de Capacitor-SPP-socket,
         maar niet de Web Serial-poort. Bij een verversing in Chrome bleef die
         open mét draaiende reader-loop terwijl de nieuwe pagina al laadde.
         disconnectWebSerial() gaat nu mee in pagehide. Dit verklaart ook de
         oude "port already open"-fout bij herverbinden.
     ═══════════════════════════════════════════════════════════ -->

<!-- ═══════════════════════════════════════════════════════════
     PidLane — AI-OBD2-diagnose voor autobedrijven
     Build: 2026-07-26 17:45 (CET) — LOGINSCHERM: SCHAALBAAR LINT + CIRKEL

     Het lint zat in login-ribbon.webp (900x1350, dus 2:3) en werd met
     background-size:cover geplaatst. Een telefoon is ongeveer 9:19,5; cover
     schaalt dan op hoogte en snijdt links en rechts samen zo'n 30% weg —
     precies de stroken waar de golven liggen. Op het toestel bleef daardoor
     vooral zwart over ("golven zaten naast het scherm"); op desktop sneed hij
     juist boven/onder weg, waardoor het daar wél leek te kloppen.
       • Het lint is nu vectorwerk: #lgWaveBg in de body, één SVG met
         preserveAspectRatio="none". Die rekt exact mee met elke
         schermverhouding, dus de groene golf komt altijd linksonder binnen en
         de blauwe verlaat het beeld altijd rechtsboven — op elk toestel.
         62 draden, gegenereerd uit het gemeten profiel van de oude plaat, dus
         de vorm blijft herkenbaar dezelfde. vector-effect="non-scaling-stroke"
         houdt de lijnen overal even dun. Statisch, geen animatie: dit scherm
         kan uren aan blijven staan.
       • De kaart is een echte cirkel geworden, zoals in het ontwerp. Alle
         maten hangen aan één variabele --lgD (de diameter): logo .235, titel
         .080, velden .79 breed, knop .64. Daardoor valt de inhoud altijd
         binnen de cirkel, op elk formaat. De ondertitel vervalt binnen de
         cirkel (staat ook niet in het ontwerp) en maakt ruimte voor de velden.
       • De inlogknop heeft nu een groen-naar-blauw verlooprand.
       • Versieregel, www.pidlane.nl en "Nieuwste versie laden" staan los onder
         de cirkel op de zwarte achtergrond, niet meer vastgeplakt aan de kaart.
       • Splash (#introOv) is doorzichtig geworden en legt alleen een sluier
         over hetzelfde lint, dus bij de fade naar login wisselt er niets meer.
       • Terugval voor korte/erg smalle schermen (telefoon liggend, kleine
         toestellen): daar wordt het weer een afgeronde kaart met vaste maten,
         want een cirkel wordt daar onleesbaar klein.
       • De golflaag schakelt mee via CSS :has() én expliciet in JS bij in- en
         uitloggen, zodat het niet afhangt van browserondersteuning.
       • login-ribbon.webp wordt nergens meer gebruikt (130 KB) en mag weg.
       • Verwijderd: de licht-thema-variant van de loginkaart. Het loginscherm
         forceert donkere kleurvariabelen, dus die regel gaf lichte tekst op
         een licht glasvlak.

     Vorige build: 2026-07-26 15:10 (CET) — RIJSITUATIE / BIJZONDERHEDEN

     Een analyse was tot nu toe situatieblind. Een auto met 1300 kg caravan
     erachter meet hoog verbruik, hoge belasting, hoge koelwatertemperatuur
     en hoge laaddruk — precies wat je verwacht — maar de AI las dat als een
     zieke auto en kleurde het rapport oranje/rood op de verkeerde punten.
     Nieuw: de gebruiker geeft bij de auto-gegevens aan wat er NU speelt.
       • window.SITUATIES in pidlane-data.js — 11 situaties (caravan/aanhanger,
         zwaar beladen, dakkoffer, bergachtig, snelweg, stadsverkeer, koud,
         hitte, airco continu, LPG/CNG, chiptuning). Per situatie staat vast
         wat VERWACHT is (mag het stoplicht niet verlagen) en wat juist EXTRA
         BELANGRIJK wordt (koelmarge, olietemp, laadspanning, laaddruk, DPF).
       • Invoer op twee plekken: het voertuigoverzicht (voertuig-chip in de
         topbar) en een eigen sheet via ☰ → 🎒 Rijsituatie. Caravan heeft een
         gewichtsveld, belading een omschrijvingsveld, plus een vrij tekstveld.
       • Opslag per voertuig (VIN/kenteken) met tijdstempel; na 12 uur vallen
         de vlaggen automatisch weg, zodat een caravanvlag van gisteren de
         analyse van vandaag niet kleurt. SITUATIE_TTL_MS in pidlane-data.js.
       • _situatiePromptLine() wordt in apiFetch aan ELKE systemprompt geplakt
         — ook bij een eigen systemPrompt of admin-override — dus alle deuren
         (koopcheck, verbruik, rit, conditiecheck, automonteur, caravan) zien
         hem. Met een harde weegregel: verschijnselen uit de 'verwacht'-lijst
         mogen het eindoordeel niet verlagen, de 'extra belangrijk'-punten
         worden juist strenger beoordeeld en de situatie moet in het rapport
         benoemd worden.
       • Zichtbaar dat het aan staat: icoontjes-badge naast de voertuignaam in
         de topbar, naast de bestaande dossier-%.
       • loadUserVehicleData() begint nu op een schone basis. Voorheen bleven
         km/onderhoud/bijzonderheden van de vórige auto staan zodra een nieuw
         voertuig nog geen eigen opslag had.
       • Nieuwe remote feature-flag feat_situatie (ook in admin.html).

     Vorige build: 2026-07-22 21:35 (CET) — REMOTE CONFIG BEREIKT DE APP

     De feature-flags uit admin.html kwamen nooit aan. loadRemoteConfig()
     draaide alleen in DOMContentLoaded, dus VOOR het sessietoken bestond:
     window.APP_TOKEN stond op dat moment nog leeg, de Worker gaf 401 op
     GET /api/config, en de app deed daar stilzwijgend niets mee. Gevolg:
     pl_remote_config in localStorage bleef leeg, de app draaide permanent
     op de hardcoded fallback (alles aan) en elke toggle in admin.html
     landde wel in Airtable maar werd nooit gelezen.
     Drie reparaties: (1) loadRemoteConfig pakt het token zelf uit tokLoad()
     als window.APP_TOKEN nog leeg is, (2) hij wordt opnieuw aangeroepen in
     finishLogin() — dat dekt verse login en sessieherstel, want beide zetten
     het token voordat finishLogin draait, (3) slagen en falen worden nu
     gelogd, zodat dit nooit meer stil kan mislukken.

     Vorige build: 2026-07-22 16:40 (CET) — OBD-BUSDISCIPLINE (fase 1 t/m 4)
     De onstabiele PID-metingen uit de veldlogs kwamen niet van de auto of de
     OBDLink, maar van onszelf: meerdere lezers duwden tegelijk commando's in
     dezelfde seriele wachtrij, waardoor de poll-scheduler seconden achterliep
     en ALLE sensoren tegelijk 'uitvielen' en weer terugkwamen.

     FASE 1 — ECHT BUSSLOT (PLBus, in pidlane-data.js)
       window._pollBusy was een kale boolean: iedere houder zette 'm in z'n
       finally op false, dus houder B gaf het slot van houder A vrij. Nu een
       slot met eigenaar + token; alleen wie het token heeft mag vrijgeven.
       Noodrem: een houder die >3 min blijft hangen wordt afgebroken.
       Deze lezers claimen nu netjes: verificatie, brandstofanalyse,
       latentiemeting, gezondheidscheck, rit-sweep, veldlab full survey,
       rit-monitor, verify-module, remote-module. Korte lezers claimen per
       read (eerlijk delen), zware sweeps voor de hele duur.
       PLBus.pausedTotal() telt bus-pauze door NIET-poll-eigenaren; de
       stale-watchdog trekt dat eraf, dus de live view kleurt niet meer rood
       tijdens een sweep die dat zelf veroorzaakt.

     FASE 2 — PRIORITEIT, ADAPTIEVE BATCH, KWALITEITSSCORE
       • pidsDueNow() sorteert op poll-interval: loopt de bus achter, dan gaan
         toerental/snelheid/accuspanning eerst en brandstofpeil achteraan.
       • Multi-PID groepsgrootte is adaptief 3 -> 2 -> 1 en klimt na 25 schone
         rondes terug, i.p.v. batch in een keer helemaal uitzetten.
       • Elke PID heeft een kwaliteitsscore 0-100 (pidQuality). Snoeien vereist
         nu een reeks missers EN een lage score, dus een sensor die af en toe
         hapert wordt niet meer als dood weggegooid.

     FASE 3 — POLLPROFIELEN PER SITUATIE (POLL_PROFIELEN)
       Basis / Live view / Expert / Rit-monitor / Caravan / Accucheck / Rustig.
       Elk profiel heeft een multiplier plus harde per-PID overrides. Analyses
       kiezen automatisch via ANALYSE2POLL (accu-check -> 0142 elke 500ms,
       rit -> rustige bus), live view en caravan zetten hun eigen profiel.
       Handmatig vastzetten kan in het busdiagnose-scherm en blijft bewaard.

     FASE 4 — MONITORKNOP + BUSDIAGNOSE
       • De rit-monitor was alleen op afstand uit te zetten. Nu een knop in het
         hamburgermenu met live status (actief / uit / wacht op verbinding);
         de keuze blijft bewaard tussen sessies.
       • Nieuw admin-scherm 'Busdiagnose': commando's/sec, responstijd nu en
         over de sessie, foutpercentage, ECU-belasting, wie het busslot vast-
         houdt, batchgrootte, traagste sensoren en laagste betrouwbaarheid.
     ───────────────────────────────────────────────────────────
     Eerdere build (2026-07-22) — VIER UI-BUGS BIJ DE OORZAAK OPGELOST
     Alle vier waren cascade-/stapelfouten in CSS, niet in de logica. Daarom
     hielpen eerdere patches op de symptomen niet: de oorzaak bleef staan.
     1) ONLEESBARE INTRO-KAART: .chk-intro in pidlane.css liep als gradient
        naar de hardcoded lichte kleur #f0f7ff (restant uit het light-thema).
        In dark mode werd de kaart rechts bijna wit en viel de lichte tekst
        weg — zichtbaar in Basic system check, Rit-monitor en Koopcheck.
        Tweede kleurstop nu var(--sur2), dus themabewust. De losse override
        "#pane-monitor .chk-intro" in dit bestand is daarmee overbodig en
        VERWIJDERD: één basisregel regelt dit nu voor alle intro-kaarten.
     2) STROOK "SENSOREN & PIDs" ONDERIN (de terugkerende balk): #slPanel
        stond twee keer in pidlane.css met dezelfde specificiteit (1-0-0).
        Het desktop-blok (zijpaneel, @media min-width:1024px) stond VÓÓR het
        generieke bottom-sheet-blok, dus won het generieke blok — op één
        eigenschap na: top:46px, die het generieke blok niet declareert en
        die dus bleef hangen. Gevolg: paneel verankerd op top:46px mét
        height 80vh, waardoor translateY(101%) hem niet voorbij de onderrand
        duwde en er permanent een strook zichtbaar bleef. Opgelost met
        top:auto in de generieke regel + het desktop-blok verplaatst naar ná
        de generieke regels. Nu: <1024px echte bottom-sheet, >=1024px echt
        zijpaneel, beide dicht volledig uit beeld.
     3) DEEL-CHIP OVER PID-KEUZE: #remPill is position:fixed op top:52px/
        right:10px met z-index 9600 en zweeft dus over álles heen — ook over
        #welcomeScreen (9500). Hij landde exact op de PID-keuze-knop, die via
        margin-left:auto ook rechts in .tabs staat. De rechterbovenhoek is nu
        expliciet een GERESERVEERDE BAAN: showPill() in pidlane-remote.js zet
        .rem-pill-on op <html>, en in pidlane.css wijken alle bewoners van die
        hoek (.tabs voor PID-keuze, .fav-wrap voor de ⭐-knop). Eén mechanisme,
        dus een volgend element daar heeft genoeg aan één regel erbij. Gemeten
        chipbreedte ~135 CSS px; --rempill-gap staat op 150px voor marge.
        .welcome-header-row mag daarbij afbreken i.p.v. de titel plat te drukken.
     5) ZELFDE PROBLEEM RECHTSONDER (preventief opgelost): #monChipFab (de
        geminimaliseerde Rit-monitor) en #remDrivePill (expert op remote data)
        stonden allebei hard op bottom:14-16px / right:12px en lagen dus exact
        op elkaar zodra je de monitor minimaliseerde tijdens een expert-sessie.
        Nieuwe baan #fabLane stapelt zwevende chips daar als kolom (van onder
        naar boven, gap 8px). Beide chips hebben hun eigen positionering
        ingeleverd; een nieuwe chip toevoegen is voortaan 'm in #fabLane hangen.
        Verbergen blijft display:none, dus een chip valt uit de stapel zonder
        gat. NB: #ritDash en #caravanDash zitten NIET in deze baan — dat zijn
        inset:0-overlays, geen hoek-chips.
     6) VASTE / CODE-PIDs IN GEWONE WOORDEN: PIDs als brandstoftype (0151) of
        OBD-norm (011C) zijn geen meetwaarde maar een code. Ze kregen tot nu toe
        dezelfde tegel als toerental en snelheid: een sparkline over een vlakke
        lijn en een cijfer van 32px — verspilde ruimte, en "Brandstoftype 4"
        zegt niemand iets. Nieuw: PID_TEKST in pidlane-data.js vertaalt zulke
        codes naar woorden ("Diesel", "EOBD (Europa)", "Gesloten lus —
        O2-regeling actief"), en renderGauges() zet ze in een compact
        tekstblok (#vasteData) boven de tegels i.p.v. in de grid. applyG()
        heeft een afslag naar boven zodat die regels live blijven bijwerken.
        vast:true = verandert niet tijdens de sessie; vast:false = wel een code
        maar kan wisselen (brandstofsysteem, MIL) en krijgt een groen stipje.
        Opgenomen: 0151, 018B, 011C, 0113, 011D, 0101, 0103, 0112, 011E.
        Volledig additief: de bestaande PID-definities zijn niet aangeraakt, en
        een PID hier toevoegen is genoeg om hem uit de tegelweergave te halen.
     4) FAVORIETEN ONZICHTBAAR: #favBar had z-index 9450, #welcomeScreen
        heeft 9500 met ondoorzichtige achtergrond — en favBarSync() toonde de
        balk uitsluitend zolang datzelfde startscherm zichtbaar was. Hij lag
        dus per definitie eronder: onzichtbaar en onklikbaar. De sterretjes
        en localStorage werkten wel. Balk vervangen door een ⭐-knop met
        teller in de welkom-header, met uitklap-paneel binnen #welcomeScreen
        (geen stapelconflict meer mogelijk). Esc en klik-buiten sluiten het.
        favBarSync()/favBarInit() houden hun naam, dus bestaande aanroepen
        blijven werken.
     Vorige build 2026-07-21 (CET) — UI-OPSCHONING + MINIMALISEERBARE RIT-MONITOR
     1) RIT-MONITOR MINIMALISEERBAAR: ➖-knop op pane-monitor → terug naar
        home terwijl de monitor doorwaakt. Zwevend chipje (🛡️ + snelheid +
        waarschuwingsteller; rand/teller oranje bij bevindingen, rood bij
        ernstig; tik = openMonitorView). Chip hangt via JS aan document.body
        (buiten #appScale, dus echt viewport-vast). _monTick gesplitst:
        _monChipTick draait elke seconde, de pane hertekent alleen als hij
        écht in beeld is — nieuwe _monPaneZichtbaar() kijkt óók of het
        welkomstscherm als overlay bovenop ligt (offsetParent alleen was
        niet genoeg).
     2) VELDLAB UIT DE UI: ⋯-menu-item "🧪 Veldlab" verwijderd. 📋 Full
        survey BLIJFT (adminOnly), pidlane-veldlab.js blijft geladen —
        de achterliggende datalogging (→ Referentie-tabel) loopt door.
        NB: de zwevende 🧪-knop komt uit pidlane-veldlab.js zelf.
     3) AUTO-UPDATE-SYSTEEM VERWIJDERD: checkForUpdate, updatebanner,
        applyUpdate, ⋯-menu-item en stille startup-check weg. Klanten
        krijgen updates per mail met changelog. APP_VERSION blijft in
        gebruik (loginscherm + logging); VERSION_URL/UPDATE_URL ongebruikt.
     4) IDEE 7 (achtergrond-monitoring, drempel-alerts) VERWIJDERD incl.
        ⋯-menu-item — volledig dubbelop met de 🛡️ Rit-monitor van deur 1
        (pidlane-monitor.js + pidlane-watchers.js).
     Vorige build 2026-07-19 (CET) — NIEUW: CARAVAN-RITTRACKER (live brandstofcoach)
     Nieuwe deur onder "Besparen": een live tracker voor lange, zware ritten
     met caravan/aanhanger door de bergen. De coach kijkt tijdens de rit mee
     en geeft brandstofgerichte tips onderweg: terugschakelen als de motor
     zwoegt (hoge belasting + laag toerental), opschakelen bij onnodig hoog
     toerental, cruise op een zuinig tempo (~limiet−5, bij 100 → 95),
     rustiger/gelijkmatiger op het gas, en uitrollen op de motor bij
     afdalingen (overrun = 0 brandstof, remt mee). Daarnaast veiligheids-/
     thermische bewaking: koelwater dat oploopt, duurbelasting (pauze-advies),
     lage boordspanning en de ingestelde caravanlimiet. Live-beeld met
     momentaan L/100km, snelheid, toerental (met schakel-hint), vermogen
     (gemeten koppel via 0162/0163, anders belasting%), koelwater, spanning
     en een trip-teller (km/gemiddeld/liters/€). Terrein (klim/afdaling/vlak)
     wordt op OBD-basis ingeschat — geen GPS. Eindrapport combineert
     brandstof + techniek + rijgedrag met de gegeven tips als bewijs.
     Implementatie: losse module pidlane-caravan.js (10e bestand); haakt in
     via een choice-card, FEATURE_TOGGLES (feat_caravan), wcBind, en
     minimaliseer-/backknop-integratie in closeTopOverlay en openLiveView.
     Getest: browser-laadsimulatie (alle functies globaal, 0 alerts) plus
     functionele coach-tests (elke regel vuurt correct, koppel-kW en
     verbruiksintegratie kloppen). Werkt direct in demo.
     Vorige build 2026-07-19 (CET) — SPLIT: 1 → 9 BESTANDEN
     index.html opgesplitst om het hoofdbestand kleiner en veiliger te
     onderhouden te maken (1264 → 535 KB, −58%). Gedrag identiek. Nieuw
     naast index.html — ALLE bestanden verplicht samen mee-deployen
     (repo-root én de www-map van de APK-build):
     Ronde 1 (head-includes):
       • pidlane-data.js   — statische referentiedata: PIDS, PID_HARD_LIMITS,
         MODELS/MOTORS, DTCDB, PIDS_EXTRA, analyse-/checklijsten, BSC_TESTS,
         COMPLAINT_FOCUS, FUEL_PIDS, scenario-presets, STRATEGIE_INFO,
         ALL_PID_DEFS + uitgebreide set (Object.assign), PROTOCOLS,
         SAE_PID_NAMES, KERN/STANDAARD_PIDS, PID_BYTE_LEN, PID_POLL_CLASS,
         DEMO_VEHICLES/DEMO_CARS, ANALYSE_PID_SETS, AUTO_KENNIS,
         HUD_LABEL_DICT. Laadt direct na config.js; alles hangt aan
         window.* zodat alle bestaande verwijzingen en typeof-guards
         ongewijzigd werken. Bootstrap alert't als het bestand ontbreekt.
         (BLE_CHANNELS bleef bewust in index: def-tijd-ref op BLE_SERVICE2.)
       • pidlane.css       — volledige hoofd-stylesheet; <link> op de
         oude <style>-plek in de head.
       • pidlane-remote.js — scriptdeel van de remote-diagnosemodule;
         bijbehorende HTML/CSS staan nog in index.html en de laadpositie
         onderaan de body is ongewijzigd.
     Ronde 2 (modules op hun oorspronkelijke plek in de body, plus assets):
       • pidlane-assets.js   — ingebedde media (BANDEN_IMG, 200 KB base64-
         JPEG); laadt in de head direct na pidlane-data.js.
       • pidlane-veldlab.js  — Veldlab-sessies, Airtable-cloudsync en de
         Full Veldlab Survey v2 (47 KB).
       • pidlane-archief.js  — sessie-rapportarchief incl. AI-context-
         keuze (24 KB).
       • pidlane-bt.js       — universele Bluetooth-laag: SPP/BLE/Web
         Serial/Web Bluetooth, commando-mutex, connectie-optimalisatie,
         incl. BLE_SERVICE2 + BLE_CHANNELS (77 KB).
       • pidlane-koopcheck.js — complete koopcheck-module t/m de EINDE-
         marker: RDW-datavalidatie, onderhoud plannen, EV/hybride-check,
         lange-rit-voorbereiding, airco/winter-check (130 KB).
     Techniek ronde 2: het hoofdscript is op depth-0-kniplijnen (eigen
     JS-lexer met regex-/template-literal-afhandeling, zelftest eind-
     diepte 0) gesplitst in script-src-includes op exact de oorspronkelijke
     documentpositie — uitvoeringsvolgorde ongewijzigd. Hoisting-controle
     bevestigt dat geen top-level code over een kniplijn heen leunt.
     Validatie: node --check op alle 8 js-bestanden én alle inline
     blokken, div-balans, data-file draait zelfstandig onder node.
     Vorige build 2026-07-13 (CET) — SECURITY: SERVER-LOGIN
     Geen APP_TOKEN en geen wachtwoord-hashes meer in de client. Bij login
     post de app {user,pass} naar de Worker (POST /auth/login); die controleert
     tegen zijn eigen secrets en geeft een HMAC-ondertekend sessietoken terug
     (standaard 12u geldig). Dat token vervangt het oude vaste APP_TOKEN als
     X-App-Token op /v1/messages, /proxy en /airtable/*. config.js bevat nu
     alleen publieke instellingen en mag gewoon in de repo. Sessieherstel
     gebruikt het token (verlopen = opnieuw inloggen); logout wist het.
     Offline/onbereikbare Worker → alleen het lokale Demo-account werkt.
     Vorige build 2026-07-11 (CET) — 2 WIJZIGINGEN:
     0) FULL SURVEY v2 (schema 2): survey uitgebreid met STI (echte STN-
        identiteit — MX+ meldt zich via ATI als "ELM327 v1.4b"), CALID 0904
        + CVN 0906 (tuning-detectie), permanente DTC's mode 0A (schoonpoets-
        detector), volledig gedecodeerde readiness-monitors 0101 (benzine/
        diesel-set), ruwe supported-bitmaps 0100-0180 (dekkings-vingerafdruk),
        batchtrap 2→4→6 PIDs (maxPids per voertuigcel), multi-ECU detectie
        via ATH1 (7E8/7E9/18DAF1xx), nodata-herkansing met flaky-vlag (retry
        vs pruning), variantie-sampling 4× op load/rpm/O2/MAP (EWMA-voeding),
        brandstoftype volgens ECU (0151, kruischeck RDW) en OBD-odometer
        (01A6, 2019+). Nul-geldig whitelist fixt 0101/0121/014D die bij
        waarde 0 onterecht als invalid telden. Schema-versie + app-build in
        JSON. Eindscherm toont batch-max, ECU's, DTC-drieluik en readiness.
     1) SESSIE-RAPPORTARCHIEF: 📄 Rapporten-knop (onderbalk, met teller)
        opent overzicht van alle rapporten deze sessie — AI-rapporten (via
        setter-hook op _lastAIReport), foutcode-uitlezingen, TXT-exports en
        PDF's (blob herbruikbaar). In-memory, weg bij app-sluiten. AI krijgt
        eerdere rapporten als context mee (max 4, ~6000 tekens) — met
        keuzesheet Ja/Nee + "onthoud voor deze sessie" bij de eerste analyse;
        stand aanpasbaar (Vragen/Altijd/Nooit) in het Rapporten-overzicht.
     Vorige build 2026-07-09b — 3 wijzigingen:

     0a) AIRTABLE CLOUD-SYNC via Cloudflare Worker: elke veldlab-sessie én
         survey gaat na lokaal opslaan óók naar Airtable-base "PidLane
         Veldlab" — centrale opslag over telefoon/tablet/laptop. GEEN token
         in de client: app post naar eigen Worker (pidlane-veldlab-worker.js)
         die AIRTABLE_TOKEN als secret bewaart. Endpoint via const
         VELDLAB_ENDPOINT in config.js of localStorage 'pl_vl_endpoint'.
         Offline-wachtrij (pl_veldlab_atq, max 60) flusht bij online/opstart.
         Geen endpoint = stil overslaan, lokaal blijft leidend.
     0) FULL VELDLAB SURVEY (⋯-menu, adminOnly): één klik op aangesloten
        auto → geautomatiseerde diepe meting: adapter-info (ATI/ATRV/ATDPN),
        sweep over ALLE supportedPIDs (waarde+responstijd+kwaliteit),
        multi-PID batchtest (CAN), DTC 03+07, timing-profiel 010C×5.
        Gaat als rijke sessie (novel 0.8, survey-veld) de veldlab-store in
        én wordt direct als pidlane-survey-[datum].json gedownload.
        Voortgangs-overlay met afbreekknop; normale werkwijze onveranderd.
     1) WEB SERIAL (Windows): COM-poort kiezen gaf bij annuleren/openfout een
        LEEG connect-scherm (viel door naar Web Bluetooth-kiezer). Nu terminal:
        annuleren = stil stoppen; openfout = gerichte melding + opnieuw-knop.
     2) VELDLAB bereikbaarheid: 🧪 Veldlab nu óók in ⋯-menu (adminOnly); knop
        z-index 9500→9950 (zat onder overlays); admin-check hoofdletter-
        ongevoelig; startup-log "🧪 Veldlab actief"; vlOpenDash admin-guard.
     Vorige build 2026-07-09 — VELDLAB vervangt 25-sessies checklist: elke echte
     verbinding = automatische meetsessie (0 handelingen); adaptieve micro-check
     (max 3 vragen, alléén bij nieuw terrein/merk of anomalie); cumulatieve
     opslag (localStorage pl_veldlab_v1) + in-app dashboard (🧪, admin) met
     dekkingsmatrix, AI-scorebord, structurele verbeterpunten, testadvies en
     verzadigingssignaal; JSON-export voor pidlane-veldlab.html/Claude.
     Oude sessie-check-venster + 25-teller verwijderd.
     FIX: Totaalcheck/Conditiecheck stuurde alleen AFWIJKENDE sensoren naar de
     AI — op een gezonde auto kreeg de AI nul meetwaarden ("geen beschikking
     over sensoren"). Nu gaan alle gemeten waarden (max 40) + volledig
     datakwaliteit-blok mee.
     UI: "🧪 Tester-modus"-knop + consent-vinkje verborgen voor admins
     (impliciet consent; externe niet-admin tester ziet het nog wel).
     UI: dood "sessie-check venster is geopend"-vinkje verwijderd (restant
     van het oude losse-venster-model).
     UI: "🧪 Tester-modus"-knop + consent-vinkjes volledig verwijderd (dood
     na Veldlab); hasTesterConsent()+live-log-engine intact.
     NIEUW (deur 1): "Basic system check" — reeks live autotechniek-tests met
     tijd/PID-grafiek (verwachte band vs echte meting), auto-advance bij groen.
     Automatische PID-selectie: catalogus gefilterd op motortype (universeel +
     benzine/diesel/hybride) en supportedPIDs; ensurePIDListActive zet ze aan.

     STAAT (kort):
       • Single-file web-app (HTML+CSS+JS), Capacitor 6 Android-APK + PWA,
         GitHub Pages. Backend: Anthropic Claude API (apiFetch).
       • Donker thema standaard. Top app bar (logo->Start · voertuig/VIN ·
         verbindingsstatus · ⋯-menu) + bottom-navigatie (Start · Live data[Pro]
         · Rapport). Hub met 4 deuren = basis; live view = Pro, start in puntjes.
       • Analyses leveren AI-rapporten (stoplicht + secties); "Reageer op
         rapport" herwaardeert. Diepe storingsanalyse = schermvullende
         stap-voor-stap wizard. Handmatige PID-recorder. Demo-modus.

     RECENT (sessie van 30 juni):
       • Remote config: app haalt bij start config op via Worker GET /api/config
         (gecached, localStorage-buffer, hardcoded fallback). applyConfigToUI()
         kan deuren verbergen, een banner tonen en de AI-system-prompt overriden.
         Beheerd via los admin.html (niet op publieke Pages). SAFE_AT/geheimen
         blijven bewust hardcoded, niet remote.
       • AI-kwaliteit: gedeelde basis-persona/regels (geen losse "Jij bent..."
         per promptbouwer meer); autoExpertAsk hergebruikt nu de centrale regels
         i.p.v. eigen sys-string; merkkennis (AUTO_KENNIS) gefilterd op
         brandstof zodat een benzineauto geen diesel/DPF/AdBlue-punten meer
         krijgt; token-floor naar 900 voor multi-sectie AI-rapporten.
       • Usage-tracking: logUsage() stuurt deur-keuzes, AI-rapport-successen,
         connectie-KPI (latency vóór/na optimalisatie) en RDW-kwaliteit naar
         Airtable (Type='usage', binnen bestaande kolommen — geen schema-wijziging
         in Airtable nodig).

     RECENT (sessie van 23 juni):
       • IA-herontwerp: top bar opgeschoond + bottom-nav; log->⋯-menu,
         PID-selectie->Live data; ⋯-menu geport naar body (altijd bovenop).
       • App-brede zwarte stijl (fase 1): startscherm + 4 deuren als zwarte
         blokken; dark default.
       • Robuustheid (code-review): timer-lekken gedicht (datalog/rit),
         AI-busy fail-safe 5 min, live-log cap 500 KB, viewport zonder zoom.
       • UX: vals stoplicht gefixt, mobiele lades schermvullend, rapport-
         renderer mooier, reageer-op-rapport.
       • FIX z-lagen: opgeroepen overlays (verbinden/login z-500, AI-sleutel
         z-600, rapport-sheet z-1200) vielen onder het keuzescherm -> nu boven
         hub + nav (9600/9650). Twee modals 9500->9600.
       • Landing = hub: na verbinden toont de app nu de hub i.p.v. live view.
       • Log-weergave weg uit de live view (#logbar verborgen); log blijft
         bereikbaar via ⋯-menu (log-lade) + export/verzenden.
       • Z-audit (grondig): nog 3 menu-modals lagen onder de hub —
         btLogModal (z-999), scenarioModal (z-1000), hudPicker (z-9100) ->
         nu 9650 (boven hub + nav). Immersieve HUD's (9000) verbergen de hub
         bij openen; #introOv (splash) verschijnt vóór de hub.

     Bewuste override-secties (NIET losse patches; zo bedoeld):
       • "FASE 1 — immersieve zwarte stijl" : zwarte blokken voor welcome/deuren.
       • "@media (max-width:1023px)" lade-fullscreen (!important) : vecht bewust
         met de dual-role van #slPanel (zijbalk vs sheet) op mobiel.
       • "FASE 2b — bottom-navigatie" : nav + verbergregels + content-padding.

     Volledige historie + architectuur: zie README.md.
     ════════════════════════════════════════════════════════════ 
