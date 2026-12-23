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
