// ══════════════════════════════════════════════════════════════════
// pidlane-bedrading.js
// DE BEDRADINGSCONTROLE — bestaat alles wat de modules van elkaar verwachten?
// ──────────────────────────────────────────────────────────────────
// WAAROM DIT BESTAAT
// Op 15-08-2026 bleek `purgeImplausiblePids()` op twee plekken aangeroepen te
// worden terwijl die functie sinds ronde 5b niet meer bestond. Beide aanroepen
// stonden in een lege catch (try zonder inhoud erna), dus de ReferenceError verdween geruisloos en
// het opschonen van de PID-lijst gebeurde maandenlang niet — terwijl PIDLANE.md
// die ronde als afgerond had staan en `test-herijking.js` groen was (die test
// riep de functies zélf aan, dus de ontbrekende bedrading zag hij niet).
// Hetzelfde gold voor `rebuildPidDefsCache()`, dat nooit heeft bestaan.
//
// Er staan ~626 stille catch-blokken in dit project. Elk daarvan kan een
// hernoemde of verwijderde functie onzichtbaar maken. Deze module is de
// tegenkracht, en bewust het simpelste dat werkt: één lijst met namen die
// modules van elkaar verwachten, en één controle of ze er zijn.
//
// WAAROM GEEN STATISCHE ANALYSE
// Een parser die uit deze codebase alle aanroepen haalt, moet door
// HTML-in-template-literals met apostrofs en geneste `${}` heen. Dat is een
// eigen project met eigen bugs — precies het soort omweg dat hier al te vaak
// genomen is. Een lijst van 68 namen is saai en werkt.
//
// ONDERHOUD
// Zet een nieuwe naam in KRITIEK zodra je ergens `typeof X==='function'` of een
// try-catch om een aanroep van eigen code schrijft. `test-bedrading.js` bewaakt
// dat: hij faalt als er in de bron een guard staat voor een naam die niet in
// deze lijst voorkomt, én als een naam uit deze lijst nergens gedefinieerd is.
//
// Deze module hoort ALS LAATSTE geladen te worden — hij controleert de rest.
// ══════════════════════════════════════════════════════════════════
(function(){
'use strict';
// Namen die modules van elkaar verwachten. Afgeleid uit élke plek waar de code
// `typeof X === 'function'` doet: dat zijn precies de aanroepen die stil falen.
var KRITIEK = [
  'plIcoon',
  '_niceReportName','aiBusyBegin','aiBusyEnd','_srUpdateBadge','_noteMap','_recStats',
  'appBack','btDiag','btLogAfkappen','btLogDomAfkappen','sppOudeSluiten','isObdNaam','plSnelBekend','_kentNaVerbinden','plVerbindOpen','_pollWacht','buildDiscoveredPIDList',
  'clearDTC','clearSLAutoHide','closeKebab','closeLades','closeRitAnalyse',
  'demo','detectEngineType','vehicleCylinderCount','disconnectWebSerial','webBtDicht','plRondeVoorbij','doLogin','download','dtcInfo','dtcPlan',
  // obdChipTap erbij op 06-11-2026: "Verbind adapter" op het startscherm (PLThuis) opent er het verbindscherm mee.
  'obdChipTap',
  // aandrijfUitRdw erbij op 07-11-2026: PLGarage leidt er de brandstof van een
  // mild hybride mee af; ontbreekt hij, dan wordt die weer 'hybride'.
  'aandrijfUitRdw',
  // _plAandrijfPromptRegels (07-11-2026): de AI-regel over rijden op de accu;
  // blok 5 kijkt of hij er is.
  '_plAandrijfPromptRegels',
  // aandrijfProfiel (07-11-2026): verbranding en elektrisch rijden als twee vragen;
  // berekend, pollus, preset en de versnellingsindicator lezen hem.
  'aandrijfProfiel','aandrijfProfielLive','isDieselMotor',
  'ensurePIDListActive','ensurePIDsActive',
  // applyFeatureToggles erbij op 03-09-2026. Blok 5 draait de schakelaar
  // feat_demo echt om om te zien of beide demoknoppen verdwijnen; dat gaat
  // achter een typeof-guard omdat de proef ook draait als pidlane-fuel.js niet
  // geladen is. Ontbreekt die functie, dan meldt de proef dat en zwijgt hij
  // niet — maar zonder deze regel zou de guard zelf de stille fout zijn.
  'applyFeatureToggles','featOn','finishLogin','fv','fvNL','plLiveBeeld',
  // Blok 5 van #584–#589 (22-10-2026): die proeven vragen deze drie achter
  // een typeof-guard, zodat een niet-geladen module een FOUT-regel geeft.
  'decodeVIN','plProtocolBits','plSteunbitsUit','_rdwPlausibleName',
  // Blok 5 van #509 (24-10-2026): de ATST-regel na de achtergrond.
  'plStNaAchtergrond',
  // Blok 5 van #509 (30-10-2026): de ATST-terugdraai aan de contactrand.
  'plStRandTerug',
  // #645 (29-10-2026): de volledige kaart voor de expert op afstand roept
  // diep zoeken achter een guard aan; ontbreekt hij, dan meldt de kaart die stap als fout.
  'deepRefreshPIDs',
  // #648: het inleren telt de zoekronde en toont zijn stappen in de bezig-pill.
  'startDiscovery','showBusyPill','hideBusyPill',
  // Besluit d deel 2 (#670): Visueel vraagt de standtekst uit pidlane-pids.js.
  'standTekst',
  'getPidDef','getVehicle','goHome',
  // Erbij op 16-09-2026. Het adapterpaneel (pidlane-adapter.js) heeft de
  // verbreek-knop van de OBD-chip overgenomen en roept handleConnect() achter
  // een guard aan, want dat bestand laadt later dan pidlane-uihelpers.js.
  // Ontbreekt die functie, dan doet de knop niets en zegt niets -- precies de
  // stille vorm waarvoor deze lijst bestaat.
  'handleConnect',
  // Erbij op 08-10-2026. Blok 5 roept het VIN-vangnet en de context van de
  // Auto-expert achter een guard aan. Ontbreekt plZonderVin, dan gaat een VIN
  // weer ruw naar de AI zonder dat iets het zegt.
  'plZonderVin','buildAutoExpertContext',
  // Erbij op 21-10-2026. PLGarage en blok 5 roepen de kern van een eerder
  // rapport achter een guard aan; ontbreekt hij, dan gaat het hele begin weer
  // als context mee en betaalt de klant dat zonder dat iemand het ziet.
  'plRapportKern',
  // Erbij op 17-10-2026. PLEigen ontleedt mode 22-antwoorden met plIsoTpHex
  // (pidlane-diagbundel.js) achter een guard. Ontbreekt die, dan vallen de
  // framenummers weer in de data en geeft een eigen sensor een verkeerd getal.
  'plIsoTpHex',
  // Erbij op 09-10-2026. De wizard zet de koopcheck klaar (koopRdwLookup) en
  // start een proefrit via de koopcheck (startKoopProefrit); PLWeten leest de
  // merkkennis (autoKennisVoorMerk); blok 5 toetst de AI-stip (aiPingUitslag).
  // Ontbreekt een van die vier, dan valt de kaart, het RDW in de koopcheck of
  // de terugkoppeling van de proefrit stil weg.
  'koopRdwLookup','startKoopProefrit','autoKennisVoorMerk','aiPingUitslag',
  // Erbij op 29-09-2026. handleConnect() geeft de bus vrij (ATPC) voordat de
  // socket dichtgaat, achter een guard omdat pidlane-bt.js ook los getest
  // wordt. Ontbreekt hij, dan blijft een K-lijn-ECU op een tester wachten.
  'plBusVrijgeven',
  // Erbij op 06-10-2026. logout() stopt het live-log van de beheerder achter
  // een guard: pidlane-koopcheck.js laadt later dan pidlane-auth.js. Ontbreekt
  // hij, dan schrijft het live-log door in de sessie van wie daarna inlogt.
  'liveLogStop',
  // Erbij op 08-10-2026. Blok 5 toetst achter een guard dat de herverbind-
  // guard wijkt voor een volledige verbinding (pidlane-bt.js). Ontbreekt hij,
  // dan meldt de proef dat; zonder deze regel zou de guard zelf stil falen.
  '_verbindingHeeftEigenaar',
  'ecuSteunt','hasTesterConsent','healthUitProfiel',
  // De twee helften van #78 (02-09-2026). plHealthHerzien() laat een negatief
  // gezondheidsoordeel vervallen zodra er alsnog een geldige meting binnenkomt;
  // assessPidQuality() is de meetlat waarmee die beslissing valt. (Geen
  // aanhalingstekens in dit blok: de scanner leest elke quoted string hier als
  // een naam uit de lijst.)
  // Ontbreekt de eerste, dan blijft een sensor die één keer te traag was een
  // sessie lang uitgegrijsd — en gaat dat oordeel mee het voertuigprofiel in.
  // Ontbreekt de tweede, dan herziet de eerste niets meer en is dat van buiten
  // niet te zien: precies de stille vorm waarvoor deze lijst bestaat.
  'assessPidQuality','plHealthHerzien',
  'initialHealthScan','isAdmin','isMode01','isPIDOkVal',
  'log','logUsage','validateRdwVehicle',
  // De live-log van de testrun (17-09-2026). pidlane-testrun.js schrijft elke
  // bevinding tijdens de rit weg via logToSheets, achter een typeof-guard,
  // want die functie woont in pidlane-auth.js en dat bestand laadt eerder.
  // Verdwijnt hij, dan doet de guard niets: de run loopt gewoon door en er
  // komt alleen nooit meer iets binnen bij wie meekijkt. Niemand die rijdt
  // merkt dat, en dat is precies de stille vorm waarvoor deze lijst bestaat.
  'logToSheets',
  // De twee helften van de vraag "kwam het aan?" (#235, 17-09-2026).
  // flushAirtable verstuurt de buffer, plLiveLogStatus zegt wat daar uit
  // kwam. Blok 5 vraagt allebei achter een typeof-guard, want ze wonen in
  // pidlane-auth.js en dat bestand laadt eerder. Ontbreekt er een, dan meldt
  // de proef dat en zwijgt hij niet -- maar zonder deze regels zou die guard
  // zelf de stille fout zijn, en dat is precies wat deze lijst moet vangen.
  'flushAirtable','plLiveLogStatus',
  // Geen e-mailadres naar de server (01-10-2026). logToSheets() vraagt ze
  // achter een guard (ze wonen in pidlane-veldlab.js, dat later laadt) en
  // valt dicht als ze ontbreken: dan gaat er geen gebruiker mee. Dicht is
  // niet stil genoeg om te negeren — de logtabel verliest dan elke
  // beheerdernaam — dus ze horen hier. Blok 5 vraagt de schoonmaker ook.
  '_vlGeenEmail','_vlEmailUitTekst','_vlSchoonVoorVerzending',
  // De adapternaam voor de adapter-voorwaarde van een meetopdracht (#277).
  '_plLogAdapter',
  // Het oordeel over een groepsantwoord (#333, 28-09-2026). Blok 5 vraagt het
  // achter een guard, want het woont in pidlane-plload.js. Ontbreekt het, dan
  // valt de pollus niet om maar telt hij een onvolledig antwoord weer als
  // goed -- de stille vorm van #211 waarvoor deze lijst bestaat.
  'plGroepOordeel',
  // De groepsproef zet een markering als hij klaar is (#333, 28-09-2026), en
  // de meetopdracht voor #333 wacht op die stap. Het woont in de testrun, dus
  // het adapterpaneel roept het achter een guard aan. Ontbreekt het, dan blijft
  // de meetopdracht op nog niet staan zonder dat iemand ziet waarom.
  'plMarkeer',
  // De preset na de OBDb-steunlijst (#616, #670): PLGarage roept hem achter
  // een guard aan. Ontbreekt hij, dan blijven de spook-PIDs zonder melding.
  'presetNaSteun','presetAanname',
  'magToevoegen','measureConnSpeed','merkGroep','minimizeRitAnalyse','monitorStatusTekst',
  'openCaravan','openLogboek','openBugReport','openPrivacy','openRitAnalyse',
  // Rapporten → ➕ Rapport aanvragen (29-10-2026): de lijst vraagt per
  // rapport of zijn ingang er is; blok 5 vraagt de lijst zelf.
  'openAnalysis','setKoopMode','runQuickAI','plAanvraagLijst','srAanvraag',
  'parsePID','pidCmd','pidGate','pidIsTekst','pidPollInterval','pidRecCSV',
  'brandstofPoort','plBevestig','plDemoZonderLogin','plHerijkTick','plLokaalLog','preAnalysisCheck','probeUitgebreid','profielHealth',
  // Blok 5 vraagt het begin van een analyse achter een guard (#290).
  '_plVoorvragenAan',
  // De uitleesknop in Welk onderdeel? (#233) roept scanDTC achter een guard.
  'scanDTC',
  'realScanDTC','refreshAllReadiness','relevantSupportedPIDs','renderAIText',
  // De meetketen zelf, sinds blok 5 van testrun 6.3 (02-09-2026). Blok 5 vraagt
  // parsePID, splitBatchResponse en validateAndSmooth of ze een bekend antwoord
  // goed lezen. Zonder deze regels zou zulke guard precies het stille falen
  // opleveren waar de bedradingscontrole voor bestaat.
  // LET OP: geen apostrof in dit commentaar — lijstUit() in test-bedrading.js
  // leest de namen met een quote-paar-regex en telt een losse apostrof mee.
  // De socketcontrole bij terugkomst uit de achtergrond (#18, 02-09-2026).
  // pidlane-achtergrond.js roept sppReconnectGuard achter een typeof-guard aan,
  // want die functie woont in pidlane-bt.js en dat bestand laadt eerder.
  // Verdwijnt hij, dan doet de guard niets en komt de app weer per ongeluk
  // achter een dode socket in plaats van met opzet -- zestien seconden rommel,
  // precies het geval uit het log van 23-08. Stil falen dus, en daarom hier.
  'sppReconnectGuard',
  // De lerende bytelengte (#106, 03-09-2026). Blok 5 en blok 4 vragen sinds
  // vandaag niet meer of de meting van de tabel afwijkt -- dat doet ze bij een
  // lerende laag altijd -- maar of de app de bytes goed LEEST. Dat gaat via
  // pidByteLen() achter een typeof-guard, want pidlane-testrun.js laadt later
  // dan de parser. Verdwijnt hij, dan valt die controle stil weg en meldt de
  // testrun opgewekt dat alles goed gelezen wordt zonder ooit gekeken te
  // hebben. Deze regel is toegevoegd omdat de bedradingscontrole er zelf FOUT
  // op gaf, precies zoals bij sppReconnectGuard hierboven.
  'pidByteLen',
  // De native meetdienst volgt de verbinding (#18, 10-09-2026).
  // pidlane-meetdienst.js wikkelt setConn achter een typeof-guard, want die
  // functie woont in pidlane-uihelpers.js en dat bestand laadt eerder.
  // Verdwijnt hij, dan doet de guard niets: de foreground service start nooit,
  // de meting valt op de achtergrond stil en de app meldt dat niet -- want er
  // is niets misgegaan, er is alleen niets gebeurd. Precies de stille vorm van
  // #18 zelf, en daarom hier en niet in GEEN_GLOBALE.
  'setConn',
  'selectCategoryPIDs','sendCmd','splitBatchResponse','steunbitsRuw','setLeftPanelForMode','showToast','showVtag','startPoll',
  'togglePID','tokSave',
  'uitlogBezig','uitlogVlagAan',
  'updPID','updateSLToggleIcon',
  'validateAndSmooth','vehicleFuelType','vlFullSurvey','withBus','withBusOfNiets',
  // Pseudonimiseren van de VIN (pidlane-veldlab.js). logToSheets in
  // pidlane-auth.js zit achter een guard omdat auth.js eerder laadt dan
  // veldlab.js; bij de aanroep staat de functie er wel. Verdwijnt hij, dan
  // valt _plVinVoorLog terug op alleen de WMI en gaat er stil minder mee dan
  // bedoeld -- daarom hoort hij hier en niet in GEEN_GLOBALE.
  '_vlVinPseudoniem',
  // Het ritverslag (pidlane-ritverslag.js, 06-12-2026) zet de VIN met deze
  // functie in het verslag. Ontbreekt hij, dan gaat het verslag zonder VIN
  // (nooit ruw) -- stil minder dan bedoeld, daarom hier.
  '_plVinVoorLog',
  // Het aankooprapport (pidlane-aankooprapport.js) leest de adapter met de
  // ontleders van het veldlab en maakt de PDF met loadJsPDF. Verdwijnt er één,
  // dan blijft dat veld leeg en zegt de invoercheck "ontbreekt" -- terwijl de
  // auto het wél gaf. Daarom hier.
  '_svAsciiAfter','_svDtc','_svHexRecs','_svReadiness','loadJsPDF',
  // PLVerbind (pidlane-bt.js, #388) leest en schrijft het verbindgeheugen in
  // het voertuigprofiel via deze sleutel. Verdwijnt hij, dan onthoudt de app
  // stil niets meer en begint elke verbinding weer op de standaard-ATST.
  'vinProfileKey',
  // De bugmelder in pidlane-auth.js haalt de VIN via deze functie op, als
  // pseudoniem. Blok 5 toetst hem; verdwijnt hij, dan is dat een FOUT.
  '_bugDiagMetVin',
  // Deze twee stonden in PIDLANE.md als bedraad maar waren dat niet. Ze staan
  // hier zodat dat niet nog eens ongemerkt kan gebeuren.
  'herijkPidGate','pidToevoegen','pidOpruimen','pidOpgeruimdLijst',
  // De ene melder van selectiewijzigingen (#31). Vijf plekken in drie modules
  // roepen deze twee aan zonder guard. Verdwijnt er een, dan valt het
  // sensorkeuzescherm om in plaats van stil te zwijgen -- en stil zwijgen is
  // precies de bug die #31 beschrijft.
  'plSelectieVoor','plSelectieMeld',
  // 27-09-2026. De berekende PIDs (pidlane-berekend.js) hangen op twee plekken
  // achter een guard: de keuzelijst (plBerekendDefs) en de pollus
  // (plIsBerekend). Verdwijnt de tweede, dan gaat CA01 als commando de bus op;
  // sendCmd weigert hem dan nog, maar de pollus telt hem als dode sensor.
  // Mijn voertuigen toont een bewaard AI-rapport met _aiReportHtml en opent de
  // versnellingsindicator met openGearInstellingen; zonder die twee valt het
  // venster terug op kale tekst of doet de knop niets.
  'plBerekendDefs','plIsBerekend','_aiReportHtml','openGearInstellingen',
  // 17-11-2026. Accuspanning via de adapter (pidlane-plload.js): de keuzelijst
  // (plAccuAdapterDefs) en de standaardset (plAccuViaAdapter). Ontbreken ze,
  // dan blijft de accutegel leeg op een ECU zonder 0142.
  'plAccuAdapterDefs','plAccuViaAdapter',
  // 05-10-2026. Telefoonsensoren (pidlane-telemetrie.js), dezelfde twee guards.
  'plTelemetrieDefs','plIsTelemetrie',
  // 07-10-2026. Wanneer een waarde oud is (pidlane-plload.js): Overzicht en
  // Visueel roepen hem allebei aan. Ontbreekt hij, dan wordt niets meer grijs.
  'plOud','ovzCat','pidOordeel','ovzBand','ovzNaam',
  // 09-10-2026 (#426). Welk onderdeel, Check mijn auto en het onderzoek vragen
  // allemaal of het software kan zijn. Ontbreekt een van de twee, dan zegt
  // geen van de drie dat nog, en valt een gecodeerde ECU onder "sensor".
  'softwareOorzaken','plVinAfwijkend','plVervangenRecent',
  // 16-10-2026. De trimkaart van het onderzoek leest de laatste rit en de
  // datalog. Ontbreekt een van beide, dan valt de kaart stil terug op de
  // live-historie en vraagt het onderzoek weer om gas te geven.
  'plRitBron','plDatalogBron',
  // 06-10-2026 (#418). Een telefoon die niet vast zit tekent alleen via
  // applyG; valt die weg, dan blijft de tegel stil op zijn oude waarde staan.
  'applyG',
  // 06-10-2026 (#414). Het ATST-geheugen; de blok 5-proef vraagt erom.
  // Ontbreekt de tweede, dan bewaart PLVerbind.bewaar() niets meer.
  'plStUitGeheugen','plVerbindVoorGeheugen',
  // Eigen PIDs per voertuig (pidlane-uitgebreid.js) in de keuzelijst. Ontbreekt
  // hij, dan staan de dealercodes van de klant stil niet meer in de lijst.
  'plEigenDefs',
  // Slim visueel zet de trekstrook aan bij rijsituatie caravan of beladen
  // (27-09-2026). Valt hij weg, dan blijft de strook stil weg.
  'situatieActief','toggleSituatie',
  // Alle AI-rapporten lopen via apiFetch (pidlane-fuel.js). Valt hij weg,
  // dan doet geen enkele analyseknop nog iets.
  'apiFetch',
  // De ontwikkeltools voor de beheerder én voor een klant met de
  // ontwikkelaarsvlag (28-09-2026). Valt hij weg, dan zien die klanten ze
  // stil niet meer.
  'magOntwikkelen',
  // Een bestandsnaam met datum en tijd (#326). Valt hij weg, dan wordt het
  // weer een vaste naam en komt het deelvenster terug.
  'plBestandsnaam',
  // Eén opslagweg (#326): _bewaar() gaat via plBewaarBestand. Valt hij weg,
  // dan slaat de exportdialoog niets meer op. En het blok-5-oordeel erover.
  'plBewaarBestand', 'plOpslagOordeel', 'sharePdf',
  // Mijn voertuigen → rapport of ritten → 📕 PDF, rechtstreeks zonder de keuze
  // tekst/PDF (pidlane-export.js). Ontbreekt hij, dan doet de knop niets.
  'plOpslaanPdf',
  // De #302-proef initialiseert de ELM opnieuw om te zien of dat de drift
  // herstelt. Ontbreekt initELM327, dan meldt hij dat en voert hij niets uit.
  'initELM327',
  // Uitloggen na "Account verwijderen" (#41, pidlane-klant.js). Die aanroep
  // staat achter een guard omdat klant.js ook los getest wordt, maar in de app
  // hoort logout() er te zijn. Ontbreekt hij, dan blijft de gebruiker met een
  // sessie zitten op een account dat niet meer bestaat -- en dat levert een
  // rij foutmeldingen op in plaats van een nette afsluiting.
  'logout',
  'plSurveyUitkomst',
  // Schermen die de zelftest in fase 2 opent en weer sluit. Geen aanhalings-
  // tekens in dit commentaar: de test leest deze lijst met een regex.
  'openClimateCheck','closeClimateCheck',
  'openDeepDiag','closeDeepDiag','openPidRecorder','openOnderdeelCheck','startChoice','closePidRecorder','pidRecAlles',
  'openReportsOverview','closeReportsOverview','openSituatie','closeSituatie',
  'closeExtraDash',
  'openAIReportSheet','closeAIReportSheet',
  'openBulkRecorder',
  // Slim visueel: een chip op de rail opent het scherm van zijn module, en
  // het analysevenster laat weg wat niet bij het voertuig past (26-09-2026).
  'openMonitorView','openWaakvenster','openBevindingen','bevindingTik','vehiclePlausiblePid',
  'openTestrun','closeTestrun','startTestrun','stopTestrun','testrunOpslaan','testrunTekst',
  'plDiagGevallen','nativeShareFile','plOpslaan','plMaakPdf',
  // De ene plek waar de app het net op gaat (#117, pidlane-plfetch.js). Elf
  // modules roepen hem aan, de meeste zonder guard -- verdwijnt hij, dan valt
  // de app om op elke serveraanroep. Hij staat hier omdat dat dan meteen
  // zichtbaar is in plaats van pas bij de eerste inlogpoging.
  'plFetch','plFetchUrl','plMetVoet',
  // De opstart (27-10-2026): PLOpstart vraagt het kenteken via rdwLookup, en
  // de brandstofpoort kijkt met _isOpstart of hij mag vragen.
  'rdwLookup','_isOpstart',
  'profielTegenSteunbits','plHerkansNodata','plLeesSteunbitmap','saveVinProfile','actiefPollProfiel','setPollProfile',
  // Het run-paneel (pidlane-run.js) schakelt deze vijf aan en uit. Ze stonden
  // er nog niet in omdat ze tot 21-08 alleen vanuit hun eigen scherm werden
  // aangeroepen, zónder guard.
  // Erbij op 09-10-2026 (#463). Blok 5 toetst de terreinregel van de
  // caravanrit achter een guard; ontbreekt hij, dan meldt de proef dat — maar
  // zonder deze regel zou de guard zelf de stille fout zijn.
  'caravanTerrein',
  // Erbij op 14-10-2026. De rijmodus (pidlane-rijmodus.js) leest het advies
  // van de caravancoach achter een guard: ontbreekt een van deze, dan blijft
  // het radertje of de verbruiksbalk leeg zonder dat iets het zegt.
  'caravanRenderLive','caravanRichtverbruik','caravanSchakel','caravanLimietWissel','caravanPedaal','caravanSchakelAdvies','caravanVerbruikNiveau',
  'toggleRitMonitor','ritMonitorKnop','ritPilOpen','monVensterSluit','ritMonitorUitVoorCaravan','startCaravan','stopCaravan','startRitAnalyse','stopRitAnalyse',
  // Aandachtspunten bij het voertuigdossier (pidlane-voertuigdata.js), gezet
  // door initConnection als de RDW-opzoeking mislukt.
  'plVoertuigLet','plVoertuigChipBij','plVoertuigWaarschuwingen',
  // Beslist of binnenkomende VIN een ANDER voertuig is (pidlane-voertuigdata.js).
  // Twee plekken in pidlane-bt.js hangen eraan: het wel/niet resetten van de
  // bron-rangen in tryReadVIN() en van vehicleInfo zelf in updateVehicleCard().
  // Ontbreekt hij, dan vallen allebei terug op de oude "VIN gewijzigd = alles
  // weg", en dan wist het lezen van de VIN de RDW-data uit de kentekenstap.
  'plAnderVoertuig',
  // Bouwt de protocolkeuze op (pidlane-data.js): herkend protocol bovenaan, de
  // rest van PROTOCOLS eronder als handmatige optie. Ontbreekt hij, dan valt
  // scanNetworks() terug op alleen het herkende protocol en is handmatig kiezen
  // weer onbereikbaar — precies de toestand van vóór 26-08.
  'plProtocolLijst',
  // De verbindwizard: de kentekenstap vóór de protocolscan en het tekenen van
  // de protocolkeuze. Blok 5 toetst ze, en die guards horen hier genoemd.
  'toonKentekenStap','kentekenBevestig','kentekenOverslaan','kentPoortReset','renderNetworkCards',
  // Zwijgt de adapter zelf na een lege 0100 (#476)? Dan geen protocolkeuze
  // maar opnieuw verbinden. Ontbreekt plAdapterStil, dan valt scanNetworks()
  // stil terug op de protocollijst — de toestand van vóór 13-10-2026.
  'plAdapterStil','toonAdapterStil','adapterOpnieuw','adapterTochKiezen',
  // Een hybride houdt stationair niet vanzelf aan (#430): de uitleg in het
  // onderzoek en de systeemtest. Ontbreekt hij, dan staat er weer alleen
  // "laat hem stationair draaien".
  'plStationairUitleg','bscGroepen',
  // PLContact (#487): zonder deze drie herkent hij contact uit niet, of
  // blijft de bus na een contact-uit op de stand van de stilte staan.
  '_plKortGeledenOk','plStilteStand','plStilteTerug',
  // Zonder deze leest hij de accuspanning niet en heet een stille adapter weer contact uit.
  'plAtrvVolt',
  // Blok 5 controleert hiermee of pidlane-motortype.js geladen is (hernoemd
  // uit pidlane-scheduler.js op 21-08).
  'selectStandardSet',
  // Statistische afwijking t.o.v. de eigen historie van deze auto
  // (pidlane-pids.js). pidlane-correlatie.js rangschikt de bevindingenbalk
  // op de sigma die hier uitkomt; ontbreekt hij, dan blijven alleen de vijf
  // regelbevindingen over en verdwijnt "afwijkend voor deze auto" stil.
  'baselineBevinding',
  // Wat als echte rit telt voor dat normaal (#473): de sessies, de klok van
  // de lopende sessie en de drempel erop. Blok 5 meldt er de stand van.
  'loadSessions','sessieKlok','sessieTeltVoorNormaal',
  // Deelt een PID in bij dashboard / temperatuur / rest (pidlane-data.js).
  // renderGauges() bouwt de slimme weergave (issue #61) daarop; ontbreekt hij,
  // dan belandt álles in het vak "beweegt" en is de indeling die de modus
  // bestaansrecht geeft stil verdwenen.
  'slimGroep',
  // Kort een sensornaam af op betekenis (pidlane-neon.js). De tellerplaat
  // leent hem voor de namen onder de meters; ontbreekt hij, dan staan daar de
  // volledige namen en valt de vijfde meter weer van de rij — precies de
  // klacht uit #68, alleen dan zonder dat iemand ziet waaróm.
  'hudShortLabel',
  // Zet een epoch-moment om naar de kloktijd van het scherm
  // (pidlane-uihelpers.js). De bulk-recorder bouwt zijn sessie-id ermee en
  // blok 5 toetst dat id ertegen. Ontbreekt hij, dan valt de recorder terug op
  // een naam met UTC erin terwijl het logboek ernaast lokale tijd schrijft —
  // twee uur verschil, en dat is aan niets te zien tot iemand de twee
  // bestanden van dezelfde rit naast elkaar legt (#17).
  'plStempelLokaal',
  // Dezelfde helper, maar alleen de dag (pidlane-uihelpers.js). Het logboek zet
  // er sinds #140 een dagscheiding mee in de export: zonder die scheiding staan
  // 23:58 en 00:03 onder elkaar zonder dat er een nacht tussen te zien is.
  // Ontbreekt hij, dan valt de export terug op toDateString() en is dat het
  // enige wat je merkt — de regels zelf blijven kloppen.
  'plDatumLokaal',
  // Verbergen en tonen (pidlane-pids.js). Blok 5 toetst ze met een guard, en
  // die guard is de plek waar het stil zou blijven: ontbreken ze, dan valt de
  // app terug op het gedrag van vóór 02-09-2026 — een dubbeltik die de sensor
  // uitzet in plaats van hem te verbergen — en dat is precies het verschil dat
  // niemand ziet tot de meting mist.
  'pidVerberg','pidToon',
  // Wat blok 5 van de testrun nameet. Elk van deze namen is een gedragsproef
  // die stil zou overslaan als de module niet meekwam — en dan zegt de
  // testrun "goed" terwijl er niets gemeten is. De namen van de opleveringen
  // #60 t/m #68 staan er nog bij: hun eigen guards staan verspreid door de
  // modules, ook nu blok 5 over #74 en de begeleide rit gaat.
  'renderCorrelationBanner','bevindingenAan',     // pidlane-correlatie.js — #60
  // Erbij op 02-10-2026: Slim visueel zeeft de bevindingen die de bestuurder
  // verborg (✕ of dubbeltik). Ontbreekt de zeef, dan staat een weggeklikte
  // kaart er stil weer — niet erg, maar de guard hoort hier.
  'bevindingZichtbaar',
  // De schakelaar zelf plus de knop-synchronisatie. Sinds #123 (08-09-2026)
  // tekent pidlane-run.js dat knopje in het Run-venster in plaats van het
  // ☰-menu, en dus staat de aanroep nu in een andere module dan de definitie.
  // Ontbreken ze, dan tekent het venster het blok niet — zichtbaar, niet stil —
  // maar de guard eromheen hoort hier geregistreerd te staan.
  'bevindingenZet','bevindingenMenuBij',          // pidlane-correlatie.js — #123
  'setPidView',                                   // pidlane-pids.js       — #61
  // De setup-wizard (pidlane-inrichten.js, 04-11-2026) zet de brandstof, meet
  // de adapter opnieuw en past het tempo toe met guards om deze vier.
  'mergeVehicleData','wizFinish','suggestStrategy','applyStrategy',
  // Beslist of een tegel een trendlijn krijgt (pidlane-pids.js). Blok 5 meet
  // sinds 08-09-2026 de drempel eronder na, met een guard eromheen. Ontbreekt
  // de functie, dan slaat die proef stil over — en dan is juist de meting weg
  // waarmee #66 te beantwoorden is, terwijl de slimme weergave er intussen
  // geen enkele lijn meer tekent.
  'slimBeweegt',                                  // pidlane-pids.js       — #66
  // Zet de live view bij het opstarten in de opgeslagen of de standaard
  // weergave (pidlane-pids.js, aangeroepen uit pidlane-theme.js). Ontbreekt
  // hij, dan start de app in wat pidViewMode toevallig is en is de
  // standaardweergave uit #68 stil verdwenen.
  'plPidViewHerstel',                             // pidlane-pids.js       — #68
  // Opent de sensorlade (pidlane-archief.js). Blok 5 gebruikt hem om te
  // toetsen dat die lade de weergavekeuze NIET meer omgooit; zonder de
  // functie zou die proef stil overslaan en zou juist de teruggekeerde
  // overschrijving onopgemerkt blijven.
  'toggleLade',                                   // pidlane-archief.js    — #68
  'plVoorAnalyse','plMeetcontextPromptLine','plMeetStabielVoorstel',  // pidlane-archief.js — #62
  'plMeetStartStopVoorstel',                                          // pidlane-archief.js — #64
  // Opent het Run-venster (pidlane-run.js). Blok 5 meet daar sinds #144 de
  // onderste regel tegen --pl-sab. Ontbreekt de functie, dan slaat die proef
  // stil over — en dan is juist de maat weg die de vorige ronde miste: de
  // laagste knop stond ruim, de tekst eronder lag achter de knoppenbalk.
  'openRunPaneel',                                // pidlane-run.js        — #144
  // De twee bronnen die pidlane-aanlevering.js achter een guard aanroept
  // (#188). Ze stonden hier nog niet omdat hun aanroepers ze tot 11-09-2026
  // blind gebruikten — en dat is precies waarom dit ontbrak: een blinde
  // aanroep valt hard om en wordt gezien, een guard faalt stil. Ontbreekt
  // buildQualityReport(), dan gaat de analyse door zonder enig oordeel over de
  // betrouwbaarheid van de sensoren; ontbreekt correlationLines(), dan verliest
  // het rapport de bevindingen die de app zelf al berekend had. Allebei zonder
  // dat er iets rood wordt, en dat is wat deze regel tegenhoudt.
  'buildQualityReport',                           // pidlane-kwaliteit.js  — #188
  'correlationLines',                             // pidlane-correlatie.js — #188
  // Erbij op 26-09-2026 (#300). Drie ervan heeft blok 5 nodig om de terugknop,
  // de systeemtest en de scenariobalk op het toestel te meten; de andere twee
  // roept auth.js na een rolwissel en bij het afsluiten aan. Ontbreekt er een,
  // dan meldt de proef dat — zonder deze regel zou de guard de stille fout zijn.
  '_plBackHandler','_plBovensteSluitKnop','bscSituaties','updateScenarioBadge','updateTokenPill',
  // Erbij op 26-09-2026 (#302): "Opnieuw verbinden" in het adapterpaneel
  // hervat via connectSerial(); ontbreekt hij, dan meldt de knop dat.
  'connectSerial',
  // Erbij op 26-09-2026: het foutcodevenster (pidlane-foutcodes.js) zet zijn
  // uitlezing in het sessiearchief, zoals scanDTC() dat doet.
  'registerSessionReport',
  // Erbij op 27-09-2026: Mijn voorkeuren (pidlane-voorkeur.js) past de
  // standaard van het account toe met de functies die de app al heeft.
  'buildPIDList','fontSize','openLiveView',
  'plThemaZet','rebuildGSel','renderGauges','setUiScale',
  // Erbij op 30-09-2026 (#352): de SPP-proef (pidlane-sppproef.js) zoekt de
  // plugin met getSPP en noemt de leesmodus met plSppModus. Ontbreekt getSPP,
  // dan zegt elke knop "geen SPP-plugin" terwijl die er wel is.
  'getSPP','plSppModus',
  // Erbij op 06-10-2026. De blok 5-proef van #359 roept btUitFout en
  // btAanVoorKeten achter een guard aan; ontbreken ze, dan zegt de proef FOUT
  // maar zou de guard zelf de stille plek zijn.
  'btUitFout','btAanVoorKeten'
];
// Namen die in de bron als `typeof X==='function'` voorkomen maar géén globale
// functie zijn — met reden, want de test vraagt erom.
var GEEN_GLOBALE = {
  'onAnnuleer': 'parameter van showBusyPill(), geen globale functie',
  'fn': 'parameter van zet() in PLVoorkeur.toepassen(), geen globale functie',
  // Erbij op 04-09-2026 met de kaartmaker. `confirm` is een browserfunctie en
  // geen eigen code, dus hij hoort niet in KRITIEK — maar de guard eromheen is
  // wél terecht: in een WebView kan de host dialogen uitzetten, en dan bestaat
  // hij niet. Zonder guard zou de kaartmaker daar stilvallen op zijn eigen
  // waarschuwing.
  'confirm': 'browserfunctie (window.confirm), geen eigen module — kan in een WebView ontbreken',
  // Erbij op 08-09-2026 met de hartslag van pidlane-achtergrond.js (#18). Die
  // module wordt ook zonder browser geladen — test-achtergrond.js draait hem
  // in een vm-sandbox — en moet dan MERKEN dat er geen timer is in plaats van
  // om te vallen: zonder hartslag meldt hij de stilte als niet-gemeten, en dat
  // is een ander antwoord dan nul. De guard is dus de meting zelf en niet een
  // stille terugval. Browserfuncties, geen eigen code, dus niet in KRITIEK.
  'setInterval': 'browserfunctie — pidlane-achtergrond.js meet met de guard of de hartslag kán lopen (#18)',
  'clearInterval': 'browserfunctie — idem, de hartslag wordt bij terugkomst gestopt (#18)',
  // Erbij op 26-09-2026: de naklank van de bevindingen (pidlane-correlatie.js)
  // draait ook in test-bevindingen.js, in een vm-sandbox zonder timers.
  'setTimeout': 'browserfunctie — de naklanktimer van de bevindingen kan in de vm-sandbox van de test ontbreken',
  // Gemeld door de runtime-controle op de rit van 16-08: stond in KRITIEK maar
  // is een lokale const in pidlane-waakronde.js die window.setConn vasthoudt.
  // Les: een typeof-guard op een LOKALE naam is geen bedradingspunt. De lijst
  // is uit alle guards afgeleid, dus zulke uitzonderingen komen er soms in.
  '_oz': 'lokale const in pidlane-waakronde.js (verwijst naar window.setConn)',
  // Boven water gekomen op 21-08, toen de scanner ook op `!==` ging matchen:
  // de dode-knoppencontrole in blok 5 loopt een onclick-pad af (PLRemote.openShare
  // → window.PLRemote.openShare) en controleert onderweg of wat hij vasthoudt
  // een functie is. `obj` is die lus-variabele, geen naam die een module van een
  // andere verwacht.
  'obj': 'lokale lusvariabele in de dode-knoppencontrole (pidlane-testrun.js)',
  // De derde parameter van withBusOfNiets() in pidlane-data.js (#115): wat er
  // moet gebeuren als de bus al vergeven is. Optioneel, dus met een guard --
  // maar het is een argument van de aanroeper, geen globale functie.
  'alsBezet': 'parameter van withBusOfNiets() in pidlane-data.js, geen globale functie',
  // Het werk dat PLScanSlot.doe() moet draaien (#191, 11-09-2026). Precies
  // dezelfde vorm als alsBezet hierboven: een argument van de aanroeper, met
  // een guard erop omdat een scan zonder werk niets betekent -- maar geen
  // naam die de ene module van de andere verwacht.
  'werk': 'parameter van PLScanSlot.doe() in pidlane-scanslot.js, geen globale functie'
};

function controleer(){
  var ontbreekt = [];
  for (var i=0;i<KRITIEK.length;i++){
    var n = KRITIEK[i];
    var f;
    try { f = window[n]; } catch(e){ f = undefined; }
    if (typeof f !== 'function') ontbreekt.push(n);
  }
  if (ontbreekt.length){
    var m = 'BEDRADING: ' + ontbreekt.length + ' verwachte functie(s) ontbreken — ' + ontbreekt.join(', ');
    // Beide kanalen: btDiag voor het verbindingslog, log voor het gebruikerslog,
    // console als geen van beide er is (dan is er iets veel ergers aan de hand).
    try { if (typeof btDiag==='function') btDiag(m,'err'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
    try { if (typeof log==='function') log('⚠ ' + m,'err'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
    try { console.error(m); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
  }
  return ontbreekt;
}
// Na de laatste module draaien. Een tick uitstel zodat modules die zichzelf in
// een DOMContentLoaded-haak registreren ook meegeteld zijn.
try { setTimeout(controleer, 0); } catch(e){ console.warn('setTimeout(controleer) — de bedradingscontrole zelf zou dan nooit draaien mislukt:', e); }

window.PLBedrading = { controleer: controleer, kritiek: KRITIEK, geenGlobale: GEEN_GLOBALE };
})();
