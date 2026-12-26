/* pidlane-wizard.js — PidLane Wizard (27-07-2026)
   ═══════════════════════════════════════════════════════════════════════
   WAAROM DIT BESTAAT
   Het welkomstscherm had 5 deuren met 18 kaarten. Een deel daarvan was
   dezelfde functie met een andere parameter: vier "rijd een rondje"-kaarten
   liepen alle vier uit op openRitAnalyse(duur), vijf koopkaarten op
   setKoopMode(rol) + openAnalysis('koop'), drie seizoenskaarten op
   openClimateCheck(mode). Twee kaarten — Proefrit en Seizoenscheck — deden
   zelfs niets anders dan een modaal openen met één vraag erin. Dat waren al
   mini-wizards; ze bestonden alleen omdat een menukaart geen parameter kan
   dragen.

   DE OPZET
   De wizard levert geen functie op maar een OPDRACHT:
     doel     → waarom je naar deze auto kijkt
     context  → klacht, rol, seizoen, omstandigheden
     meting   → hoe we aan data komen (stilstaand / rit / passief / opname)
     modules  → wát we uit die data halen — een SET, geen enkele bestemming
   De bestaande functies worden daarmee bouwstenen. Een dunne test als de
   EV-accucheck is geen eindpunt meer maar een module die vanzelf meedraait
   zodra de auto er een is, in welke tak je ook zit.

   RONDE 1 (dit bestand)
   Vragenboom + planscherm dat de bestaande functies aanstuurt en de juiste
   parameters zet. Elke module houdt voorlopig zijn eigen rapport; één
   samengesteld eindrapport is een herziening van de AI-laag en hoort niet
   in dezelfde ronde thuis.

   RONDE 2 (29-07-2026) — TERUGWEG NAAR HET PLAN
   Wat er mis was: draai() en start() deden sluitStil() en daarmee was het
   plan weg. De toestand (job/pad/nu) bleef netjes staan, maar er was geen
   enkele ingang die hem weer tekende — open() is de enige publieke ingang
   en die reset juist alles. Eén module openen was dus een eenrichtingsdeur:
   je kon nooit bij de andere zes komen zonder de hele vragenboom opnieuw
   te lopen.

   Wat er nu gebeurt:
     • Het plan is een sessie die loopt tot je 'm sluit (_actief), niet een
       scherm dat bij de eerste klik verdampt. sluitStil() verbergt alleen.
     • Zwevende chip in #fabLane zolang de sessie loopt en het plan verborgen
       is. Tik = terug naar het plan, met alles nog ingevuld.
     • Afgeronde stappen krijgen een vinkje en de knop heet dan "Opnieuw",
       zodat je ziet waar je gebleven was.
   Geen wijziging in de vragenboom, de modules of bouwPlan().
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';

/* ── Hulpjes ─────────────────────────────────────────────────────────── */
function el(id){ return document.getElementById(id); }
function veilig(fn, val){ try{ return fn(); }catch(e){ return val; } }
function isEV(){
  // Brandstoftype uit de ECU (PID 0151) gaat vóór het voertuigdossier.
  var f = veilig(function(){ return pidVals['0151']; });
  if(typeof f==='number'){ if(f===8) return 'ev'; if(f===9||f===10) return 'hybride'; }
  var b = veilig(function(){
    var v=(typeof vehicleInfo!=='undefined'&&vehicleInfo)||{};
    return String(v.brandstof||v.fuel||'').toLowerCase();
  },'');
  if(/elektr|\bev\b|bev/.test(b)) return 'ev';
  if(/hybride|hybrid|phev/.test(b)) return 'hybride';
  return null;
}

/* ── De vragenboom ───────────────────────────────────────────────────────
   Elk knooppunt: {v: vraag, sub: toelichting, opt: [keuzes]}.
   Een keuze zet iets in de opdracht (set) en wijst de volgende vraag aan
   (next). next:null betekent: klaar, stel het plan samen.
   Vrije tekst gaat via type:'tekst'.                                      */
var BOOM = {

  start: {
    v:'Waarom kijk je naar deze auto?',
    sub:'Eén vraag, daarna stel ik het onderzoek samen.',
    opt:[
      {t:'🔧 Er is iets mis',            d:'Een klacht, vreemd geluid, of ik vertrouw het niet', set:{doel:'storing'},       next:'storing_wat'},
      {t:'🚗 Kopen, verkopen of inruilen',d:'Ik wil weten wat hij waard is — en wat hij verbergt', set:{doel:'handel'},       next:'handel_rol'},
      {t:'⛽ Verbruik en besparen',       d:'Wat kost hij echt, en hoe kan het zuiniger',          set:{doel:'verbruik'},     next:'verbruik_wat'},
      {t:'🩺 Gewoon een controle',        d:'Geen klacht — ik wil weten hoe hij ervoor staat',     set:{doel:'conditie'},     next:'conditie_diep'},
      {t:'🧳 Ergens klaar voor maken',    d:'Winter, zomer, lange rit of een onderhoudsbeurt',     set:{doel:'voorbereiding'},next:'voorb_wat'}
    ]
  },

  /* ── Storing (20-10-2026) ── eerst WAT, dan WANNEER, en dan het plan.
       Tot die datum begon het met "Wanneer merk je het?" (vijf vaste keuzes,
       één antwoord), dan een verplicht tekstveld en dan het lampje. Uit het
       gebruik: te beperkt, en het paste vaak niet. Een monteur vraagt eerst
       wat je merkt en dan wanneer — en meer dan één antwoord is normaal.
       Nu:
         storing_wat     symptoomtegels (meer mag), zelf beschrijven met live
                         herkenning, een foutcode die je al hebt, of "niets
                         bijzonders — algemene check";
         storing_wanneer de momenten van PLOnderzoek.WANNEER, plus altijd en
                         onvoorspelbaar (meer mag). Daaruit volgt de meting.
       Het lampje is een tegel geworden; met "onvoorspelbaar" erbij brandt
       het af en toe. De tegels en momenten zijn die van het onderzoek zelf,
       dus de intake daar staat al ingevuld. */
  storing_wat: {
    v:'Wat merk je?',
    sub:'Tik aan wat past — meer mag. Of beschrijf het zelf: ik lees mee.',
    type:'klacht', weten:'storing',
    next:'storing_wanneer'
  },
  storing_wanneer: {
    v:'Wanneer merk je het?',
    sub:'Meer mag. Hiermee bepaal ik hoe en wanneer we meten.',
    type:'wanneer',
    next:null
  },

  /* ── Handel ── rol bepaalt de toon van het rapport, tijd bepaalt de meting.
       Volgorde sinds 09-10-2026: eerst wat we al weten (RDW, merkkennis, waar
       je op let), dan wat jij invult, dan pas hoe lang je meet. Tot die datum
       kwam de tijdvraag direct na de rol, vóór er iets over de auto bekend
       was, en gingen de gegevens nergens heen: de koopcheck vroeg ze opnieuw. */
  handel_rol: {
    v:'Wat is jouw rol?',
    sub:'Dat bepaalt waar het rapport de nadruk op legt.',
    opt:[
      {t:'Ik wil hem kopen',      d:'Particulier — waar moet ik op letten', set:{rol:'koop'},     next:'handel_kenteken'},
      {t:'Ik wil hem verkopen',   d:'Onderbouw wat je vraagt',              set:{rol:'verkoop'},  next:'handel_kenteken'},
      {t:'Inruil of inkoop',      d:'Zakelijk taxeren',                     set:{rol:'inkoop'},   vanaf:'garage', next:'handel_kenteken'},
      {t:'Lease-inname',          d:'Staat bij terugname vastleggen',       set:{rol:'lease'},    vanaf:'garage', next:'handel_kenteken'},
      {t:'Occasionrapport',       d:'Volledig rapport voor de etalage',     set:{rol:'occasion'}, vanaf:'garage', next:'handel_kenteken'}
    ]
  },
  handel_kenteken: {
    v:'Om welke auto gaat het?',
    sub:'Met het kenteken zoek ik op wat het RDW weet en waar je bij dit merk op let. Geen kenteken bij de hand? Sla het over.',
    type:'kenteken', veld:'kenteken',
    next:'handel_info'
  },
  handel_info: {
    v:'Wat we al weten',
    sub:'',
    type:'info', weten:'handel',
    next:'handel_gegevens'
  },
  handel_gegevens: {
    v:'Gegevens toevoegen?',
    sub:'Optioneel, maar het maakt het rapport een stuk concreter. Laat leeg wat je niet weet — de koopcheck neemt ze over.',
    type:'gegevens',
    next:'handel_tijd'
  },
  handel_tijd: {
    v:'Hoeveel tijd heb je bij de auto?',
    sub:'Stilstaand zie ik veel, maar niet alles. Onder belasting komt de rest boven.',
    advies:true,
    opt:[
      {t:'Een paar minuten, stilstaand', d:'Contact aan, motor draait',      set:{meting:'stil'},  next:null},
      {t:'Korte proefrit (±2 min)',      d:'Even het blok om',               set:{meting:'rit2'},  next:null},
      {t:'Uitgebreide proefrit (±10 min)',d:'Ook snelweg of stevig optrekken',set:{meting:'rit10'}, next:null}
    ]
  },

  /* ── Onderweg (29-09-2026) ── de tegel "Rit starten" op het startscherm.
       Twee keuzes zijn geen onderzoek maar een meting die meteen begint: de
       rit-monitor en de caravancoach. Die dragen `direct` in plaats van
       `next` — er valt voor hen geen plan samen te stellen, en een planscherm
       met één regel erin is een extra tik die niets toevoegt. De andere twee
       lopen door naar de verbruikstak, die bestond al. */
  onderweg_wat: {
    v:'Wat wil je onderweg?',
    sub:'De app rijdt met je mee.',
    opt:[
      {t:'🛡️ Meekijken en waarschuwen',  d:'Waakt de hele rit en meldt wat opvalt', set:{doel:'rit'},                          direct:'monitor'},
      {t:'⛽ Zuiniger rijden',            d:'Advies op je eigen rijstijl',          set:{doel:'verbruik', vraag:'rijstijl'},   next:'verbruik_nu'},
      {t:'🚐 Met caravan of aanhanger',   d:'Live verbruik en tips bij trekken',    set:{doel:'rit'},                          direct:'trekken'},
      {t:'📊 Wat verbruikt hij écht',     d:'Gemeten, niet de boordcomputer',       set:{doel:'verbruik', vraag:'werkelijk'},  next:'verbruik_nu'}
    ]
  },

  /* ── Verbruik ── */
  verbruik_wat: {
    v:'Wat wil je weten?',
    weten:'verbruik',
    sub:'',
    opt:[
      {t:'Wat verbruikt hij écht',       d:'Gemeten, niet wat de boordcomputer zegt', set:{vraag:'werkelijk'},  next:'verbruik_nu'},
      {t:'Hoe kan ik zuiniger rijden',   d:'Advies op mijn eigen rijstijl',           set:{vraag:'rijstijl'},   next:'verbruik_nu'},
      {t:'Klopt het opgegeven verbruik',  d:'Fabrieksopgave naast de werkelijkheid',  set:{vraag:'opgave'},     next:'verbruik_nu'},
      {t:'Wat kost mijn caravan of aanhanger', d:'Verbruik en belasting bij trekken', set:{vraag:'trekken'},    next:'verbruik_nu'}
    ]
  },
  verbruik_nu: {
    v:'Kun je nu rijden?',
    sub:'Verbruik meten kan alleen onder echte belasting.',
    opt:[
      {t:'Ja, ik rijd nu ±10 minuten', d:'Levert het volledigste beeld',            set:{meting:'rit10'},   next:null},
      {t:'Ja, maar kort (±2 min)',     d:'Snelle indruk',                           set:{meting:'rit2'},    next:null},
      {t:'Nee, meet maar mee onderweg',d:'Passief meelopen tijdens je normale rit', set:{meting:'monitor'}, next:null}
    ]
  },

  /* ── Conditie ── */
  conditie_diep: {
    v:'Hoe grondig wil je het?',
    weten:'conditie',
    advies:true,
    sub:'Alles wat de auto ondersteunt wordt meegenomen; dit bepaalt vooral hoeveel tijd het kost.',
    opt:[
      {t:'Snel',     d:'Stilstaand, ±2 minuten — foutcodes en systeemtest', set:{meting:'stil',  diepte:'snel'},     next:null},
      {t:'Normaal',  d:'Stilstaand plus een kort rondje — ±5 minuten',      set:{meting:'rit2',  diepte:'normaal'},  next:null},
      {t:'Volledig', d:'Alles, inclusief 10 minuten onder belasting',       set:{meting:'rit10', diepte:'volledig'}, next:null}
    ]
  },

  /* ── Voorbereiding ── */
  voorb_wat: {
    v:'Waar moet hij klaar voor zijn?',
    weten:'voorbereiding',
    sub:'',
    opt:[
      {t:'❄️ De winter',              d:'Accu, koelsysteem, verwarming',      set:{voorb:'winter',    meting:'stil'},  als:'winter', next:null},
      {t:'🛣️ Een lange rit',          d:'Alles wat onderweg kan opbreken',    set:{voorb:'langerit',  meting:'rit10'}, next:null},
      {t:'🔧 Een onderhoudsbeurt',    d:'Wat is er nodig, en wanneer',        set:{voorb:'onderhoud', meting:'stil'},  next:null}
    ]
  }
};

/* ── Modules ───────────────────────────────────────────────────────────
   Wat we uit de meetdata halen. Elke module wijst naar een bestaande
   functie; de wizard zet vooraf de juiste parameters.                     */
var MODULES = {
  dtc:       {n:'Foutcodes en keuringsstatus', d:'Leest alle foutcodes, ook sluimerende, en of de zelftests klaar zijn voor de APK', t:'± 1 min', run:function(){ startChoice('dtc'); }},
  systeem:   {n:'Sensoren controleren',  d:'Kijkt per sensor of hij doet wat hij hoort te doen, stilstaand en rijdend', t:'zo lang je wilt', v:'de sensorcontrole',                run:function(){ startChoice('basiccheck'); }},
  conditie:  {n:'Brede controle van de hele auto', d:'Eerst stilstaand, dan rijdend; per systeem een oordeel, dieper waar iets afwijkt', t:'± 3 min', run:function(){ startChoice('check'); }},
  verbruik:  {n:'Brandstofbesparing',    d:'Wat je echt verbruikt en wat je rijstijl kost', t:'± 1 min',                    run:function(){ startChoice('fuel'); }},
  aimonteur: {n:'AI-analyse van je klacht', d:'Legt je klacht naast de meetwaarden, met oorzaken en advies', t:'± 1 min · gebruikt tegoed',
              run:function(j){ veilig(function(){ el('welcomeScreen').classList.add('hidden'); }); runQuickAI({klacht:j.klacht}); }},
  onderdeel: {n:'Verdachte onderdelen aanwijzen', d:'Foutcodes en meetwaarden samen, teruggebracht tot onderdelen', v:'het aanwijzen van verdachte onderdelen', run:function(){ openOnderdeelCheck(); }},
  diep:      {n:'Storing vangen met een opname', d:'Uitgebreide vragenlijst, daarna neemt de app op tot het probleem zich voordoet', t:'tot de storing optreedt',     run:function(){ openDeepDiag(); }},
  markt:     {n:'Koop- of verkooprapport', d:'Kenteken, RDW en de elektronica, met een stoplicht en vragen voor de verkoper', t:'± 5 min',
              run:function(j){ koopVoorbereiden(j); openAnalysis('koop'); }},
  klimaat:   {n:'Winterklaar-check', d:'Hoe snel de motor opwarmt, met accu en laadspanning',
              run:function(){ openClimateCheck('winter'); }},
  accu:      {n:'Accu en laadsysteem',   d:'Rustspanning, starten en laden', t:'± 3 min',                       run:function(){ PLAccu.open('test'); }},
  evaccu:    {n:'Accupakket (EV/hybride)', d:'Cellen, laadstatus en spreiding', t:'± 3 min',                              run:function(){ openEVCheck(); }},
  trekken:   {n:'Caravan of aanhanger',  d:'Belasting en verbruik tijdens het trekken', t:'tijdens de rit',                run:function(){ openCaravan(); }},
  onderhoud: {n:'Welk onderhoud is nodig?', d:'Wat er nu moet gebeuren en wat kan wachten',                         run:function(){ openOnderhoud(); }},
  langerit:  {n:'Klaar voor een lange rit?', d:'Controle op wat onderweg kan opbreken',                         run:function(){ openLangeRit(); }},
  monitor:   {n:'Meekijken tijdens je rit', d:'Waakt de hele rit, je hoeft niets te doen', t:'hele rit',        run:function(){ openMonitorView(); }},
  recorder:  {n:'Zelf sensoren opnemen', d:'Jij kiest welke sensoren de app vastlegt', t:'zo lang je wilt',                               run:function(){ openPidRecorder(); }}
};

/* Modules die bewust GEEN meeteis hebben — de uitzonderingen, expliciet en op
   één plek, zodat ze niet per ongeluk ontstaan:
     dtc      leest opgeslagen codes; die staan er los van hoe lang je meet.
     monitor  ís de meting zelf.
     recorder ís de meting zelf.
   Al het andere velt een oordeel over live meetwaarden en hoort dus achter de
   poort. Nieuwe module? Standaard poort; hier alleen bij als je kunt uitleggen
   waarom meetdata er niet toe doet. */
var GEEN_MEETEIS = { dtc:1, monitor:1, recorder:1 };

/* Modules die hun meting zélf tonen, in het verzamelscherm (PLVerzamel,
   #443). Die eis is er wel, maar de poort zit in de module: krijgen ze hier
   ook een verzamelscherm, dan ziet de klant twee meetschermen achter elkaar.
   Anders dan GEEN_MEETEIS: die modules hebben géén meeteis.
     aimonteur  runQuickAI          verbruik  runFuelAnalysis
     conditie   runTotalCheck       onderhoud runOnderhoud
     evaccu     runEVCheck          accu       PLAccu.open('test')
     langerit  runLangeRitTech
     diep       de datalog van de intake is de meting
     klimaat    eigen draaiboek; de uitslag komt uit de klimaatmeting
     trekken    de caravanrit is de meting
   systeem en onderdeel krijgen het verzamelscherm hier, in draai(), zonder
   AI-knop: die meten zonder AI-vraag. */
var EIGEN_METING = { aimonteur:1, verbruik:1, conditie:1, onderhoud:1, accu:1, evaccu:1, langerit:1,
                     diep:1, klimaat:1, trekken:1 };

/* Welke kern-PID-set hoort bij welke module (drie-fasenpoort, §19). Staat hier
   los van MODULES zodat de moduletabel zelf onaangeraakt blijft — mechanisch
   en inhoudelijk niet in dezelfde stap. Geen vermelding = geen kernfase; dan
   valt de poort terug op alleen de hoeveelheid/rijtijd-eis, precies zoals
   voorheen. Bewust NIET terugvallen op window._laatstProfiel: dat is het
   profiel van de vórige analyse en zou hier de verkeerde sensoren afdwingen. */
var MODULE_PROFIEL = {
  systeem:'basis', conditie:'basis', aimonteur:'basis', diep:'basis',
  verbruik:'brandstof', onderdeel:'totaal', markt:'totaal', langerit:'totaal',
  accu:'accu', evaccu:'accu', trekken:'rit', klimaat:'basis', onderhoud:'basis'
};

/* Welke functieschakelaar uit beheer.html hoort bij welke module (29-09-2026).
   Die schakelaars (feat_*, FEATURE_TOGGLES in pidlane-fuel.js) verborgen
   alleen de kaart op het startscherm. Nu de tegels via deze wizard lopen, zou
   een uitgezette functie hier gewoon in het plan blijven staan — de schakelaar
   deed dan niets meer. Geen vermelding = altijd aan. */
var MODULE_FEAT = {
  aimonteur:'feat_ai_monteur', diep:'feat_deepdiag', recorder:'feat_pidrecorder',
  conditie:'feat_conditiecheck', systeem:'feat_basiccheck', onderhoud:'feat_onderhoud',
  markt:'feat_koopcheck', verbruik:'feat_verbruik', monitor:'feat_monitor',
  trekken:'feat_caravan', langerit:'feat_langerit', klimaat:'feat_seizoen',
  evaccu:'feat_ev'
};
/* ZONDER ADAPTER (09-11-2026). Alle modules hierboven meten aan de auto.
   Zonder verbinding liep elke module zijn eigen weg: de sensorcontrole
   "verzamelde" 0 sensoren in 0 s en meldde een verbroken verbinding, vijf
   andere wisselden stil van tabblad, alleen de accucheck zei "verbind eerst".
   Nu één poort, in draai() én start(): zonder auto een kaart met wat er
   nodig is, wat zonder adapter al kan, en de weg terug naar het plan. Het
   plan blijft staan; na het verbinden staat alles vrij.
   Uitzondering, met reden: diep begint met een vragenlijst die zonder auto
   zinvol is; het opnemen daarna vraagt zelf om de verbinding. */
var ZONDER_ADAPTER = { diep:1 };
function heeftAuto(){
  // Eén betekenis: PLZonderUit.heeftAuto() beslist, ook voor de kaarten onder Alle functies.
  return veilig(function(){ return window.PLZonderUit ? PLZonderUit.heeftAuto() : !!((typeof connected!=='undefined' && connected) || (typeof demoMode!=='undefined' && demoMode)); }, false);
}
function adapterNodig(k){ return !(k && ZONDER_ADAPTER[k]) && !heeftAuto(); }
function toonAdapterNodig(k, naam){
  var M = k ? MODULES[k] : null;
  var uitSoort = veilig(function(){ return window.PLZonderUit ? PLZonderUit.soortVoor(k, job) : null; }, null);
  var wat = naam || (M ? M.n : (METING[job.meting] || METING.stil).n);
  var knop = function(t, d, on){ return '<div class="wz-plan-item"><b>'+t+'</b><span>'+d+'</span><button class="wz-mod-run" onclick="'+on+'">Openen</button></div>'; };
  el('wzBody').innerHTML =
    '<div class="wz-vraag" id="wzAdapterNodig">Hiervoor is de adapter nodig</div>'+
    '<div class="wz-sub">'+esc(wat)+' leest de auto uit via de OBD-adapter. Je plan blijft staan: na het verbinden kun je hier meteen verder.</div>'+
    '<div class="wz-plan-item" style="border-color:var(--bl,#3b82f6)"><b>⚡ Verbind je adapter</b><span>Adapter in de OBD-poort, contact aan.</span>'+
      '<button class="wz-mod-run" id="wzVerbind" onclick="PLWizard.verbind()">Verbinden</button></div>'+
    '<div class="wz-plan-kop">Wat zonder adapter al kan</div>'+
    // De eigen uitkomst van deze vraag zonder auto (PLZonderUit, #705) bovenaan.
    (uitSoort ? '<div class="wz-plan-item" id="wzZonderUit" style="border-color:var(--gn,#22c55e)"><b>'+esc(PLZonderUit.TITEL[uitSoort])+'</b><span>'+esc(PLZonderUit.UITLEG[uitSoort])+'</span>'+
      '<button class="wz-mod-run" onclick="PLWizard.zonderUit(\''+uitSoort+'\')">Openen</button></div>' : '')+
    (uitSoort!=='papieren' ? knop('🔎 Kenteken-check', 'APK, verzekering, NAP en terugroepacties', 'PLWizard.zonder(\'kenteken\')') : '')+
    knop('🔢 Foutcode opzoeken', 'Wat betekent een code van de garage', 'PLWizard.zonder(\'foutcode\')')+
    knop('◇ Probeer demo', 'Hetzelfde, met een gesimuleerde auto. Er wordt niets bewaard.', 'PLWizard.zonder(\'simuleer\')');
  el('wzFoot').innerHTML = '<button class="wz-sec" id="wzNaarPlan" onclick="PLWizard.terugNaarPlan()">← Terug naar het plan</button>';
}

function moduleAan(k){
  var f = MODULE_FEAT[k];
  if(!f || typeof featOn!=='function') return true;
  return veilig(function(){ return featOn(f); }, true);
}

var METING = {
  stil:    {n:'Meten met draaiende motor', d:'Contact aan, motor stationair, niet rijden', tijd:'± 2 min'},
  rit2:    {n:'Korte proefrit',    d:'Gewoon rijden',                  tijd:'± 2 min',  start:function(){ openRitAnalyse('2min'); }},
  rit10:   {n:'Proefrit met optrekken', d:'Rijden en een paar keer stevig optrekken', tijd:'± 10 min', start:function(){ openRitAnalyse('10min'); }},
  monitor: {n:'Meekijken tijdens je rit', d:'Je rijdt zoals altijd, de app let op', tijd:'hele rit', start:function(){ openMonitorView(); }}
};

/* Welke keuzes van een vraag je ziet (26-12-2026): uitgezet in beheer, een
   vakrol onder zijn niveau (inkoop, lease, occasion) of buiten het seizoen. */
function vanafNiv(n){ return !(window.PLNav && PLNav.vanaf) || PLNav.vanaf(n); }
function winterNu(nu){
  var s = veilig(function(){ return PLWinter._kern.seizoen(nu || Date.now()).soort; }, null);
  return s !== 'zomer';
}
function optieAan(o){
  if(o.direct && !moduleAan(o.direct)) return false;
  if(o.vanaf && !vanafNiv(o.vanaf)) return false;
  if(o.als==='winter' && !winterNu()) return false;
  return true;
}

/* ── Plan samenstellen ──────────────────────────────────────────────────
   Dít is de plek waar "geen dunne eindpunten" wordt afgedwongen: foutcodes
   zitten er altijd in, en bij een EV of hybride komt de accumodule er
   vanzelf bij — ongeacht welke tak je gelopen hebt.                       */
function bouwPlan(j){
  var m = [];
  var voeg = function(k){ if(MODULES[k] && m.indexOf(k)<0) m.push(k); };

  voeg('dtc');                              // altijd — kost niets en verklaart vaak alles

  if(j.doel==='storing'){
    // Welk onderdeel?, de AI-uitleg en de opname bij een storing die komt en gaat
    // horen sinds 26-12-2026 bij de uitslag van Zoek de oorzaak.
    voeg('systeem'); voeg('conditie');
  }
  if(j.doel==='handel'){
    voeg('markt'); voeg('conditie'); voeg('systeem');
    if(j.meting==='rit10') voeg('verbruik');
  }
  if(j.doel==='verbruik'){
    voeg('verbruik');
    if(j.vraag==='trekken') voeg('trekken');
    voeg('conditie');
  }
  if(j.doel==='conditie'){
    voeg('systeem'); voeg('conditie');
    if(j.diepte==='volledig'){ voeg('verbruik'); voeg('aimonteur'); }
  }
  if(j.doel==='voorbereiding'){
    if(j.voorb==='winter') voeg('klimaat');
    if(j.voorb==='langerit') voeg('langerit');
    if(j.voorb==='caravan')  voeg('trekken');
    if(j.voorb==='onderhoud')voeg('onderhoud');
    voeg('conditie');
  }

  // Aandrijving: hier lost het "EV-accu is te dun voor een eindpunt" zich op.
  var ev=isEV();
  if(ev) voeg('evaccu'); else voeg('accu');

  if(j.meting==='monitor') voeg('monitor');
  // Per sensor nalopen is garagewerk; de brede controle dekt het voor de rest.
  return m.filter(function(k){ return moduleAan(k) && (k!=='systeem' || vanafNiv('garage')); });
}

/* ── De storingsintake: puur (test-wizardtakken.js) ─────────────────────
   Foutcodes uit vrije tekst: P/C/B/U, een cijfer 0–3, drie hexcijfers. Wie
   "p0171 en P0174" typt krijgt er twee; dubbel telt één keer. */
function codesUit(tekst){
  var r = [], re = /\b([PCBU][0-3][0-9A-F]{3})\b/gi, m;
  var t = String(tekst||'');
  while((m = re.exec(t))){ var c = m[1].toUpperCase(); if(r.indexOf(c)<0) r.push(c); }
  return r;
}
/* De extra momenten naast PLOnderzoek.WANNEER: die zeggen iets over hoe we
   meten, niet over welke oorzaak — ze gaan niet mee naar het onderzoek. */
var WANNEER_EXTRA = {
  altijd: { naam:'Altijd, zodra hij draait', icoon:'✅' },
  soms:   { naam:'Onvoorspelbaar, soms wel soms niet', icoon:'🎲' }
};
/* Hoe we meten volgt uit wanneer het speelt. Koud, vocht en onvoorspelbaar
   zijn niet op te wekken: dan kijkt de app mee tot het zich voordoet.
   Optrekken of constant rijden vraagt een rit. De rest kan stilstaand. */
function metingUit(ws){
  ws = ws || [];
  var heeft = function(k){ return ws.indexOf(k)>=0; };
  if(heeft('koud') || heeft('vocht') || heeft('soms')) return 'monitor';
  if(heeft('belast') || heeft('constant')) return 'rit10';
  return 'stil';
}
function lampjeUit(klachten, ws){
  if((klachten||[]).indexOf('lampje')<0) return '?';
  return (ws||[]).indexOf('soms')>=0 ? 'soms' : 'aan';
}
function klachtenLijst(){
  var K = veilig(function(){ return PLOnderzoek.KLACHTEN; }, null) || {};
  return Object.keys(K).filter(function(k){ return k!=='controle'; })
    .map(function(k){ return { k:k, naam:K[k].naam, icoon:K[k].icoon }; });
}
function herkendUit(tekst){
  return veilig(function(){ return PLOnderzoek.klachtUitTekst(tekst); }, []) || [];
}
function esc(t){ return String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

/* ── Takken ─────────────────────────────────────────────────────────────
   De vier tegels op het startscherm (29-09-2026) openen de wizard niet op de
   eerste vraag maar meteen op hun eigen tak: wie op "Er is iets mis" tikt,
   heeft die vraag al beantwoord. `conditie` is de vervolgstap vanuit Check
   mijn auto ("grondiger laten kijken"). Zonder tak begint hij bij start. */
var TAKKEN = {
  storing:       {nu:'storing_wat',     set:{doel:'storing'}},
  handel:        {nu:'handel_rol',      set:{doel:'handel'}},
  onderweg:      {nu:'onderweg_wat',    set:{}},
  voorbereiding: {nu:'voorb_wat',       set:{doel:'voorbereiding'}},
  conditie:      {nu:'conditie_diep',   set:{doel:'conditie'}}
};
var tak = null;
function beginVan(t){
  var T = TAKKEN[t];
  tak = T ? t : null;
  job = {}; pad = []; koopKlaar = false; weten = {};
  if(T){ Object.keys(T.set).forEach(function(k){ job[k]=T.set[k]; }); nu = T.nu; }
  else nu = 'start';
}

/* ── Toestand ───────────────────────────────────────────────────────────
   job/pad/nu = waar je in de vragenboom staat en wat je hebt geantwoord.
   actief     = er loopt een onderzoek; het plan mag terugkomen. Blijft true
                zodra er een module of meting is gestart, tot je op ✕ drukt.
   gedaan     = welke modules je al geopend hebt (voor de vinkjes).          */
var job = {}, pad = [], nu = 'start';
var actief = false, gedaan = {}, metingGestart = false;

/* ── Wat we al weten (PLWeten) ──────────────────────────────────────────
   weten[tak] = het model van de kaart zodra hij binnen is, zodat terug-
   bladeren niet opnieuw het RDW vraagt. Per opdracht; beginVan() wist hem. */
var weten = {};
function wetenOpts(tak){
  return { tak: tak, rol: job.rol, kent: tak==='handel' ? job.kenteken : '' };
}

/* ── De koopcheck krijgt wat de wizard al vroeg ─────────────────────────
   Eén keer per opdracht: setKoopMode() wist de proefritgegevens, dus een
   tweede aanroep na een gereden proefrit zou de uitslag weggooien. */
var koopKlaar = false;
function koopVoorbereiden(j){
  if(koopKlaar) return;
  koopKlaar = true;
  try{ setKoopMode(j.rol||'koop'); }catch(e){ console.warn('PLWizard: koopmodus niet gezet', e); }
  var zet = function(id, v){ var i=el(id); if(i && v!=null && String(v)!=='') i.value=v; };
  zet('koopKentInput', j.kenteken); zet('koopKmInput', j.km);
  zet('koopVraagprijs', j.prijs);   zet('koopLaatsteBeurt', j.laatsteBeurt);
  var rit = { rit2:'2min', rit10:'10min' }[j.meting];
  try{ setKoopRit(rit ? 'ja' : 'nee'); if(rit) setKoopRitDuur(rit); }
  catch(e){ console.warn('PLWizard: proefritkeuze niet overgenomen in de koopcheck', e); }
  if(j.kenteken && typeof koopRdwLookup==='function'){
    try{ Promise.resolve(koopRdwLookup()).catch(function(e){ console.warn('PLWizard: RDW in de koopcheck niet opgehaald', e); }); }
    catch(e){ console.warn('PLWizard: RDW in de koopcheck niet opgehaald', e); }
  }
}

/* ── Zwevende chip ──────────────────────────────────────────────────────
   Zolang het onderzoek loopt en het planscherm verborgen is, hangt hier de
   terugweg. Hij gaat in #fabLane (zie pidlane.css); die baan regelt de
   stapeling rechtsonder, zodat we niet botsen met de rit-monitorchip of
   #remDrivePill. Geen baan gevonden → positioneert hij zichzelf.           */
var chipEl = null;

function chipMaak(){
  if(chipEl) return chipEl;
  var c = document.createElement('div');
  c.id = 'wzChipFab';
  c.style.cssText = 'display:none;align-items:center;gap:7px;background:var(--sur,#151b24);'+
    'border:1.5px solid var(--bd,#26303b);color:var(--tx,#e6e9ef);border-radius:22px;'+
    'padding:7px 13px;font-family:var(--f);font-size:13px;font-weight:800;'+
    'box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer;user-select:none;'+
    '-webkit-tap-highlight-color:transparent';
  c.innerHTML = '<span>🧭</span><span>Mijn plan</span>'+
    '<span id="wzChipTel" style="display:none;min-width:18px;height:18px;padding:0 5px;'+
    'border-radius:9px;background:var(--bl,#00d4ff);color:#0b1016;font-size:11px;'+
    'font-weight:800;line-height:18px;text-align:center"></span>';
  c.title = 'Terug naar het onderzoeksplan';
  c.onclick = function(){ window.PLWizard.terugNaarPlan(); };
  var lane = el('fabLane');
  if(lane){ lane.appendChild(c); }
  else{
    c.style.position='fixed'; c.style.right='12px'; c.style.bottom='14px'; c.style.zIndex='9600';
    document.body.appendChild(c);
  }
  chipEl = c;
  return c;
}

function planZichtbaar(){
  var ov = el('wizardNieuwOv');
  return !!(ov && ov.style.display !== 'none');
}

function chipTick(){
  var toon = actief && !planZichtbaar();
  var c = chipEl || (toon ? chipMaak() : null);
  if(!c) return;
  c.style.display = toon ? 'inline-flex' : 'none';
  if(!toon) return;
  // Teller: hoeveel modules staan er nog open. Niets meer open → geen getal,
  // de chip blijft wel staan zodat je het plan kunt nalopen.
  var open = bouwPlan(job).filter(function(k){ return !gedaan[k]; }).length;
  var t = el('wzChipTel');
  if(t){
    t.textContent = open;
    t.style.display = open ? 'inline-block' : 'none';
  }
}

/* ── Weergave ───────────────────────────────────────────────────────────*/
function scherm(){
  return ''+
  '<div class="wz-top">'+
    '<button class="wz-terug" id="wzTerug" onclick="PLWizard.terug()" title="Vorige vraag">←</button>'+
    '<div class="wz-balk"><div class="wz-balk-in" id="wzBalk"></div></div>'+
    '<button class="wz-sluit" onclick="PLWizard.sluit()" title="Sluiten">✕</button>'+
  '</div>'+
  '<div class="wz-body" id="wzBody"></div>'+
  '<div class="wz-foot" id="wzFoot"></div>';
}

function toonVraag(){
  var k = BOOM[nu];
  if(!k) return toonPlan();
  var body = el('wzBody'), foot = el('wzFoot');
  var diepte = pad.length, totaal = diepte + 2;
  el('wzBalk').style.width = Math.round((diepte/totaal)*100)+'%';
  el('wzTerug').style.visibility = pad.length ? 'visible' : 'hidden';

  // Wat we al weten staat bóven de vraag: eerst de info, dan de keuze.
  var h = k.weten && k.type!=='info' ? '<div id="wzWeten"></div>' : '';
  h += '<div class="wz-vraag">'+k.v+'</div>';
  if(k.sub) h += '<div class="wz-sub">'+k.sub+'</div>';

  if(k.type==='info'){
    h += '<div id="wzWeten"></div>';
    body.innerHTML = h;
    foot.innerHTML = '<button class="wz-pri" onclick="PLWizard.infoVerder()">Volgende →</button>';
    var hier = nu;
    tekenWeten(k.weten, function(m){
      // Niets bekend en niets algemeens te zeggen: dan is deze stap een tik
      // voor niets. Door naar de volgende, zonder hem in het pad te zetten —
      // dan landt "terug" er ook niet meer op.
      if(nu===hier && m.leeg && !m.blokken.length){ nu = k.next; if(nu) toonVraag(); else toonPlan(); }
    });
    return;
  }
  if(k.type==='kenteken'){
    h += '<div class="wz-velden">'+_veld(k.veld,'Kenteken','bijv. 12-ABC-3','text')+'</div>';
    body.innerHTML = h;
    foot.innerHTML = '<button class="wz-sec" onclick="PLWizard.kentekenVerder(true)">Overslaan</button>'+
                     '<button class="wz-pri" onclick="PLWizard.kentekenVerder(false)">Volgende →</button>';
    var inp = el('wz_'+k.veld);
    if(inp){
      inp.setAttribute('maxlength','8'); inp.setAttribute('autocapitalize','characters'); inp.setAttribute('autocomplete','off');
      inp.addEventListener('keydown', function(e){ if(e.key==='Enter') window.PLWizard.kentekenVerder(false); });
    }
    return;
  }

  if(k.type==='klacht'){
    var gekozen = job.klachten || [];
    h += '<div class="wz-chips" id="wzChips">';
    klachtenLijst().forEach(function(x){
      h += '<button type="button" class="wz-chip'+(gekozen.indexOf(x.k)>=0?' aan':'')+'" data-k="'+x.k+'" onclick="PLWizard.klachtChip(\''+x.k+'\')">'+
           '<span class="wz-chip-i" aria-hidden="true">'+x.icoon+'</span><span>'+esc(x.naam)+'</span></button>';
    });
    h += '</div>';
    h += '<label class="wz-veld wz-eigen"><span>✍️ Zelf beschrijven <i>(mag ook in plaats van de tegels)</i></span>'+
         '<textarea class="wz-tekst" id="wzTekst" rows="3" oninput="PLWizard.klachtTyp()" placeholder="bijv. trilt bij optrekken tussen 2000 en 3000 tpm, alleen met koude motor">'+esc(job.klacht||'')+'</textarea></label>'+
         '<div class="wz-herkend" id="wzHerkend"></div>'+
         '<label class="wz-veld"><span>🔢 Heb je al een foutcode? <i>(van de garage of een andere app)</i></span>'+
         '<input id="wzCodes" type="text" autocomplete="off" autocapitalize="characters" oninput="PLWizard.klachtTyp()" placeholder="bijv. P0171, P0300" value="'+esc((job.codes||[]).join(', '))+'"></label>'+
         '<button type="button" class="wz-opt wz-algemeen" onclick="PLWizard.algemeen()">'+
           '<span class="wz-opt-t">🩺 Ik merk niets bijzonders</span>'+
           '<span class="wz-opt-d">Doe een algemene check: foutcodes, zelftests en alle sensoren, stilstaand en rijdend. Dieper alleen waar iets afwijkt.</span></button>';
    body.innerHTML = h;
    foot.innerHTML = '<button class="wz-pri" id="wzKlachtVerder" onclick="PLWizard.klachtVerder()">Volgende →</button>';
    window.PLWizard.klachtTyp();
    if(k.weten) tekenWeten(k.weten);
    return;
  }
  if(k.type==='wanneer'){
    var W = veilig(function(){ return PLOnderzoek.WANNEER; }, null) || {};
    var ws = job.wanneer || [];
    var lijst = Object.keys(WANNEER_EXTRA).map(function(x){ return [x, WANNEER_EXTRA[x]]; })
      .concat(Object.keys(W).map(function(x){ return [x, W[x]]; }));
    h += '<div class="wz-chips">';
    lijst.forEach(function(p){
      h += '<button type="button" class="wz-chip'+(ws.indexOf(p[0])>=0?' aan':'')+'" data-w="'+p[0]+'" onclick="PLWizard.wanneerChip(\''+p[0]+'\')">'+
           '<span class="wz-chip-i" aria-hidden="true">'+p[1].icoon+'</span><span>'+esc(p[1].naam)+'</span></button>';
    });
    h += '</div><div class="wz-meet" id="wzMeet"></div>';
    body.innerHTML = h;
    foot.innerHTML = '<button class="wz-sec" onclick="PLWizard.wanneerVerder(true)">Weet ik niet</button>'+
                     '<button class="wz-pri" onclick="PLWizard.wanneerVerder(false)">Plan maken →</button>';
    window.PLWizard._meetRegel();
    return;
  }

  if(k.type==='tekst'){
    h += '<textarea class="wz-tekst" id="wzTekst" rows="5" placeholder="'+(k.plaats||'')+'">'+
         (job[k.veld]||'').replace(/</g,'&lt;')+'</textarea>';
    body.innerHTML = h;
    foot.innerHTML = '<button class="wz-pri" onclick="PLWizard.tekstVerder()">Volgende →</button>';
    return;
  }
  if(k.type==='gegevens'){
    // Alleen velden die de koopcheck ook heeft: koopVoorbereiden() zet ze
    // daar neer. Het kenteken is een eigen stap geworden, vóór de info.
    h += '<div class="wz-velden">'+
      _veld('km',   'Kilometerstand op de teller', 'bijv. 142500', 'number')+
      _veld('prijs','Vraagprijs of taxatie (€)', 'bijv. 12950', 'number')+
      _veld('laatsteBeurt','Km-stand bij de laatste beurt', 'bijv. 130000', 'number')+
      '</div>';
    body.innerHTML = h;
    foot.innerHTML = '<button class="wz-sec" onclick="PLWizard.gegevensVerder(true)">Overslaan</button>'+
                     '<button class="wz-pri" onclick="PLWizard.gegevensVerder(false)">Volgende →</button>';
    return;
  }

  // Een advies alleen als de kaart er een reden voor had (PLWeten.adviesMeting).
  var adv = k.advies ? adviesVoor() : null;
  if(adv) h += '<div class="wz-sub" style="color:var(--tx2)">💡 '+adv.waarom.replace(/</g,'&lt;')+'</div>';
  h += '<div class="wz-opts">';
  (k.opt||[]).forEach(function(o,i){
    if(!optieAan(o)) return;   // keuze weg, index blijft kloppen
    var raad = adv && o.set && o.set.meting===adv.meting;
    h += '<button class="wz-opt'+(raad?' wz-raad':'')+'" onclick="PLWizard.kies('+i+')"'+
           (raad?' style="border-color:var(--bl)"':'')+'>'+
           '<span class="wz-opt-t">'+o.t+(raad?' <span style="color:var(--bl);font-size:.8em">· aanbevolen</span>':'')+'</span>'+
           (o.d?'<span class="wz-opt-d">'+o.d+'</span>':'')+
         '</button>';
  });
  h += '</div>';
  body.innerHTML = h;
  foot.innerHTML = '';
  if(k.weten) tekenWeten(k.weten);
}

/* De kaart "Wat we al weten" in #wzWeten. klaar(model) als hij binnen is. */
function tekenWeten(tak, klaar){
  var doel = el('wzWeten');
  if(!doel || !window.PLWeten) return;
  var o = wetenOpts(tak);
  o.klaar = function(m){ weten[tak] = m; if(klaar) klaar(m); };
  PLWeten.teken(doel, o).catch(function(e){
    console.warn('PLWizard: "Wat we al weten" niet getekend', e);
    doel.innerHTML = '';
    if(klaar) klaar({ leeg:true, blokken:[] });
  });
}
/* Het advies voor de meetvraag: uit de kaart van deze tak. */
function adviesVoor(){
  var m = weten[job.doel==='handel' ? 'handel' : job.doel];
  return (m && m.advies) || null;
}

function _veld(id,label,plaats,type){
  return '<label class="wz-veld"><span>'+label+'</span>'+
         '<input id="wz_'+id+'" type="'+type+'" placeholder="'+plaats+'" value="'+(job[id]||'')+'"></label>';
}

/* Wat je antwoordde, bovenaan het plan: tegels, moment en codes, met wat de
   codetabel van de app erover zegt. Zonder klacht niets. */
function samenvatting(){
  if(job.doel!=='storing') return '';
  var K = veilig(function(){ return PLOnderzoek.KLACHTEN; }, null) || {};
  var W = veilig(function(){ return PLOnderzoek.WANNEER; }, null) || {};
  var tag = function(i, n){ return '<span class="wz-tag">'+i+' '+esc(n)+'</span>'; };
  var t = (job.klachten||[]).map(function(k){ return K[k] ? tag(K[k].icoon, K[k].naam) : ''; }).join('') +
          (job.wanneer||[]).map(function(w){ var x = WANNEER_EXTRA[w] || W[w]; return x ? tag(x.icoon, x.naam) : ''; }).join('');
  var c = (job.codes||[]).map(function(code){
    var info = veilig(function(){ return dtcInfo(code); }, null);
    return '<div class="wz-code"><b>'+esc(code)+'</b> '+esc(info && info.desc ? info.desc : 'betekenis onbekend')+'</div>';
  }).join('');
  if(!t && !c) return '';
  return '<div class="wz-plan-kop">Wat je merkt</div><div class="wz-tags">'+t+'</div>'+c;
}

function toonPlan(){
  var mods = bouwPlan(job);
  var meting = METING[job.meting] || METING.stil;
  el('wzBalk').style.width='100%';
  el('wzTerug').style.visibility='visible';

  var af = mods.filter(function(k){ return gedaan[k]; }).length;
  // Bij een klacht is er één antwoord: het onderzoek, of zonder klacht de brede controle.
  var een = job.doel!=='storing' ? null : (job.controle && moduleAan('conditie') ? 'controle' : (window.PLOnderzoek ? 'onderzoek' : null));
  var vink = '<span style="color:var(--gr,#3fbf6f);font-weight:800;margin-right:5px">✓</span>';

  var h = '<div class="wz-vraag">Jouw plan</div>'+
          '<div class="wz-sub">'+
            (af ? af+' van de '+mods.length+' klaar. Ga verder waar je gebleven was — je antwoorden staan er nog.'
                : 'Op basis van je antwoorden. Je kunt hier nog terug.')+
          '</div>'+
          samenvatting()+
          (heeftAuto() ? '' : '<div class="wz-sub" id="wzZonderAdapter">🔌 Nog geen adapter verbonden. Je kunt alles klaarzetten; meten kan zodra je verbonden bent.</div>')+
          // Geen klacht: de algemene check (de totaalcheck) staat bovenaan.
          (een==='controle' ?
            '<div class="wz-plan-item" id="wzAlgemeen" style="border-color:#22d3ee"><b>🚦 Brede controle van de hele auto</b>'+
              '<span>Stilstaand met foutcodes en zelftests, daarna gewoon rijden. Per systeem een oordeel; dieper alleen waar iets afwijkt.</span>'+
              '<button class="wz-mod-run" onclick="PLWizard.draai(\'conditie\')">Starten</button></div>' : '')+
          // #428: bij een klacht staat het onderzoek bovenaan. Het meet, vraagt en
          // sluit uit tot het iets vindt; de losse modules hieronder zijn voor wie
          // zelf wil kiezen, dus vanaf Kenner (26-12-2026).
          (een==='onderzoek' ?
            '<div class="wz-plan-item" id="wzOnderzoek" style="border-color:var(--bl,#3b82f6)"><b>🔎 Zoek de oorzaak</b>'+
              '<span>Ik meet, stel vragen en geef opdrachten, sluit uit wat niet klopt en zoek verder tot ik iets vind.</span>'+
              '<button class="wz-mod-run" onclick="PLWizard.onderzoek()">Starten</button></div>' : '');
  var omschrijving = job.klacht ? '<div class="wz-plan-kop">Jouw omschrijving</div><div class="wz-plan-cite">'+
         job.klacht.replace(/</g,'&lt;')+'</div>' : '';
  if(een && !vanafNiv('kenner')){
    el('wzBody').innerHTML = h + omschrijving;
    el('wzFoot').innerHTML = '<button class="wz-sec" onclick="PLWizard.opnieuw()">Opnieuw</button>'+
      '<button class="wz-pri" onclick="'+(een==='onderzoek' ? 'PLWizard.onderzoek()">▶ Zoek de oorzaak' : 'PLWizard.draai(\'conditie\')">▶ Beginnen')+'</button>';
    return;
  }
  h += (een ? '<div class="wz-plan-kop">Of zelf kiezen</div>' : '')+
          '<div class="wz-plan-kop">Stap 1 · Eerst meten</div>'+
          // Stap 1 had als enige regel in dit scherm géén knop, terwijl elke
          // analyse eronder er wél een had. Daarmee wees de hele lijst naar de
          // ongepoorte deur: mensen tikten "Openen" bij een analyse en kregen
          // een rapport zonder dat er ooit gemeten was.
          '<div class="wz-plan-item" id="wzMeting"><b>'+(metingGestart?vink:'')+meting.n+'</b>'+
            '<span>'+meting.d+' · '+meting.tijd+'</span>'+
            '<button class="wz-mod-run" onclick="PLWizard.start()">'+
              (metingGestart?'Nogmaals':'Starten')+'</button></div>'+
          '<div class="wz-plan-kop">Stap 2 · Kies wat je wilt weten <span class="wz-tel">'+
            (af ? af+'/'+mods.length : mods.length)+'</span></div>';
  mods.forEach(function(k){
    var M=MODULES[k], klaar=!!gedaan[k];
    h += '<div class="wz-plan-item" id="wzMod_'+k+'"'+
           (klaar?' style="opacity:.72"':'')+'>'+
         '<b>'+(klaar?vink:'')+M.n+'</b><span>'+M.d+(M.t?' · '+M.t:'')+'</span>'+
         '<button class="wz-mod-run" onclick="PLWizard.draai(\''+k+'\')">'+
           (klaar?'Nogmaals':'Starten')+'</button></div>';
  });
  h += omschrijving;
  el('wzBody').innerHTML = h;
  el('wzFoot').innerHTML =
    '<button class="wz-sec" onclick="PLWizard.opnieuw()">Opnieuw</button>'+
    '<button class="wz-pri" onclick="PLWizard.start()">'+
      (metingGestart ? '▶ Meting nogmaals' : '▶ Beginnen')+'</button>';
}

/* ── Publiek ────────────────────────────────────────────────────────────*/
window.PLWizard = {
  open: function(t){
    var ov = el('wizardNieuwOv');
    if(!ov){
      ov = document.createElement('div');
      ov.id='wizardNieuwOv'; ov.className='wz-ov';
      ov.innerHTML = scherm();
      document.body.appendChild(ov);
    }
    beginVan(t);
    gedaan={}; metingGestart=false; actief=true;
    ov.style.display='flex';
    veilig(function(){ el('welcomeScreen').classList.add('hidden'); });
    toonVraag();
    chipTick();
  },
  // ✕ = het onderzoek is klaar. Pas hier verdwijnt de chip; overal anders
  // wordt het plan alleen verborgen.
  sluit: function(){
    var ov=el('wizardNieuwOv'); if(ov) ov.style.display='none';
    actief=false;
    chipTick();
    veilig(function(){ goHome(); });
  },
  // Het volledige onderzoek (#428) krijgt de antwoorden mee; de wizard gaat
  // dicht, want het onderzoek heeft zijn eigen plan.
  /* De twee uitwegen van de adapterkaart. */
  verbind: function(){
    this.sluitStil();
    veilig(function(){ if(typeof plVerbindOpen==='function') plVerbindOpen(); else el('connOv').classList.remove('hidden'); });
  },
  zonderUit: function(soort){
    this.sluitStil();
    veilig(function(){ PLZonderUit.open(soort, { kenteken: job.kenteken, klachten: job.klachten }); });
  },
  zonder: function(w){
    this.sluitStil();
    veilig(function(){ if(window.PLZonder && typeof PLZonder[w]==='function') PLZonder[w](); });
  },
  onderzoek: function(){
    if(adapterNodig()){ toonAdapterNodig(null, 'Zoeken naar de oorzaak'); return; }
    var ov=el('wizardNieuwOv'); if(ov) ov.style.display='none';
    actief=false; chipTick();
    PLOnderzoek.open({ klacht: job.klacht, klachten: job.klachten, wanneer: (job.wanneer||[]).filter(function(w){ return !WANNEER_EXTRA[w] || w==='soms'; }),
                       codes: job.codes, meting: job.meting, lampje: job.lampje, controle: !!job.controle });
  },
  opnieuw: function(){
    beginVan(tak);
    gedaan={}; metingGestart=false;
    toonVraag();
  },
  terug: function(){
    if(!pad.length) return;
    nu = pad.pop();
    toonVraag();
  },
  kies: function(i){
    var k=BOOM[nu], o=(k.opt||[])[i]; if(!o) return;
    Object.keys(o.set||{}).forEach(function(s){ job[s]=o.set[s]; });
    if(o.direct){
      // Een meting die meteen begint: geen plan, dus ook geen chip "Mijn plan".
      var M = MODULES[o.direct];
      if(!M){ console.warn('PLWizard: onbekende directe module', o.direct); return; }
      actief=false; this.sluitStil();
      veilig(function(){ M.run(job); });
      return;
    }
    pad.push(nu);
    nu = o.next;
    if(nu) toonVraag(); else toonPlan();
  },
  // ── De storingsintake ──
  klachtChip: function(k){
    var l = job.klachten = (job.klachten || []).slice(), i = l.indexOf(k);
    if(i>=0) l.splice(i,1); else l.push(k);
    var b = document.querySelector('#wzChips [data-k="'+k+'"]'); if(b) b.classList.toggle('aan', i<0);
    this.klachtTyp();
  },
  // Live: wat de tekst herkent licht op, wat de code-invoer vindt staat erbij.
  klachtTyp: function(){
    var tekst = (el('wzTekst')||{}).value || '', codes = codesUit(((el('wzCodes')||{}).value||'')+' '+tekst);
    var her = herkendUit(tekst), K = veilig(function(){ return PLOnderzoek.KLACHTEN; }, null) || {};
    document.querySelectorAll('#wzChips .wz-chip').forEach(function(b){ b.classList.toggle('herkend', her.indexOf(b.getAttribute('data-k'))>=0); });
    var r = [];
    var nieuw = her.filter(function(k){ return (job.klachten||[]).indexOf(k)<0 && K[k]; });
    if(nieuw.length) r.push('Herkend in je tekst: '+nieuw.map(function(k){ return K[k].icoon+' '+esc(K[k].naam); }).join(', ')+' — die neem ik mee.');
    if(codes.length) r.push('Foutcode'+(codes.length===1?'':'s')+': <b>'+codes.join(', ')+'</b> — telt als aanwijzing, de uitlezing van de auto beslist.');
    var d = el('wzHerkend'); if(d) d.innerHTML = r.map(function(x){ return '<div>'+x+'</div>'; }).join('');
    var knop = el('wzKlachtVerder');
    if(knop) knop.disabled = !((job.klachten||[]).length || tekst.trim() || codes.length);
  },
  klachtVerder: function(){
    var tekst = ((el('wzTekst')||{}).value||'').trim();
    var codes = codesUit(((el('wzCodes')||{}).value||'')+' '+tekst);
    var ks = (job.klachten||[]).slice();
    herkendUit(tekst).forEach(function(k){ if(ks.indexOf(k)<0) ks.push(k); });
    // Een code zonder tegel of tekst: dan is het lampje de klacht.
    if(!ks.length && !tekst && codes.length) ks.push('lampje');
    if(!ks.length && !tekst){ veilig(function(){ showToast('Tik aan wat je merkt, beschrijf het, of kies de algemene check'); }); return; }
    job.klachten = ks; job.klacht = tekst; job.codes = codes; delete job.controle;
    pad.push(nu); nu = BOOM[nu].next;
    if(nu) toonVraag(); else toonPlan();
  },
  algemeen: function(){
    job.klachten = []; job.klacht = ''; job.codes = codesUit((el('wzCodes')||{}).value||'');
    job.controle = true; job.meting = 'stil'; job.wanneer = []; job.lampje = '?';
    pad.push(nu); nu = null;
    toonPlan();
  },
  wanneerChip: function(w){
    var l = job.wanneer = (job.wanneer || []).slice(), i = l.indexOf(w);
    if(i>=0) l.splice(i,1); else l.push(w);
    // Altijd en onvoorspelbaar sluiten elkaar uit.
    if(i<0 && (w==='altijd'||w==='soms')){ var a = w==='altijd'?'soms':'altijd', j = l.indexOf(a); if(j>=0) l.splice(j,1); }
    document.querySelectorAll('.wz-chip[data-w]').forEach(function(b){ b.classList.toggle('aan', l.indexOf(b.getAttribute('data-w'))>=0); });
    this._meetRegel();
  },
  _meetRegel: function(){
    var M = METING[metingUit(job.wanneer)], d = el('wzMeet');
    if(d && M) d.innerHTML = '📏 Dan meet ik zo: <b>'+esc(M.n)+'</b> — '+esc(M.d)+' ('+esc(M.tijd)+')';
  },
  wanneerVerder: function(weetNiet){
    if(weetNiet) job.wanneer = [];
    job.meting = metingUit(job.wanneer);
    job.lampje = lampjeUit(job.klachten, job.wanneer);
    pad.push(nu); nu = BOOM[nu].next;
    if(nu) toonVraag(); else toonPlan();
  },
  tekstVerder: function(){
    var k=BOOM[nu], v=(el('wzTekst')||{}).value||'';
    if(k.verplicht && !v.trim()){ veilig(function(){ showToast('Vul dit eerst in — hier hangt de hele analyse aan'); }); return; }
    job[k.veld]=v.trim();
    pad.push(nu); nu=k.next;
    if(nu) toonVraag(); else toonPlan();
  },
  infoVerder: function(){
    pad.push(nu); nu=BOOM[nu].next;
    if(nu) toonVraag(); else toonPlan();
  },
  kentekenVerder: function(sla){
    var k=BOOM[nu], i=el('wz_'+k.veld);
    var v = sla ? '' : String((i && i.value) || '').toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!sla && v && v.length<4){ try{ showToast('Dat is geen volledig kenteken — vul het aan of sla het over'); }catch(e){ console.warn('PLWizard: melding', e); } return; }
    if(v) job[k.veld]=v; else delete job[k.veld];
    pad.push(nu); nu=k.next;
    if(nu) toonVraag(); else toonPlan();
  },
  gegevensVerder: function(sla){
    if(!sla){
      ['km','prijs','laatsteBeurt'].forEach(function(f){
        var i=el('wz_'+f); if(i && i.value.trim()) job[f]=i.value.trim();
      });
    }
    pad.push(nu); nu=BOOM[nu].next;
    if(nu) toonVraag(); else toonPlan();
  },
  draai: function(k){
    var M=MODULES[k]; if(!M) return;
    var self=this;
    if(adapterNodig(k)){ toonAdapterNodig(k); return; }
    var open=function(){
      actief=true; gedaan[k]=true;
      self.sluitStil();
      veilig(function(){ M.run(job); });
      chipTick();
    };
    // TWEEDE DEUR. start() had de meetfase-poort, deze niet — en dit is de
    // deur waar de knoppen in het planscherm naartoe wijzen. Zelfde les als
    // ronde 6 van de PID-gate: een poort op één van de paden is geen poort.
    // Sinds 13-10-2026 het verzamelscherm (PLVerzamel, #443) zonder AI-knop:
    // het oude meetscherm (plVraagMeting) had alleen deze wizard nog. Na een
    // rijtest begint dezelfde module opnieuw, nu met de rit als meting.
    if(GEEN_MEETEIS[k] || EIGEN_METING[k] || typeof PLVerzamel!=='object'){ open(); return; }
    PLVerzamel.meet({ niveau:'normaal', profiel:MODULE_PROFIEL[k] || false, watVoor:M.v||M.n, ai:false,
                      naRit:function(){ window.PLWizard.draai(k); } }).then(function(uit){
      if(uit && uit.door){ metingGestart=true; open(); }
      // Annuleren of een rijtest: het plan blijft staan, de chip brengt hem
      // straks terug.
    });
  },
  // Terug naar het plan zonder ook maar iets te resetten. Dit is de ingang
  // die de chip gebruikt; open() blijft de ingang die wél opnieuw begint.
  terugNaarPlan: function(){
    var ov = el('wizardNieuwOv');
    if(!ov){ this.open(); return; }
    actief=true;
    ov.style.display='flex';
    veilig(function(){ el('welcomeScreen').classList.add('hidden'); });
    if(nu) toonVraag(); else toonPlan();
    chipTick();
  },
  start: function(){
    var meting = METING[job.meting] || METING.stil;
    if(adapterNodig()){ toonAdapterNodig(null); return; }
    // Klacht doorgeven aan de AI-laag zodat de analyse er meteen op slaat.
    if(job.klacht) veilig(function(){ window._wizKlacht = job.klacht; });
    if(job.doel==='handel') koopVoorbereiden(job);
    window._wizJob = job;
    actief=true; metingGestart=true;
    this.sluitStil();
    // Een proefrit voor een koop gaat via de koopcheck: dan komt de uitslag
    // terug in het eindoordeel (koopProefritKlaar). Via openRitAnalyse direct
    // ging hij nergens heen.
    if(meting.start && job.doel==='handel' && typeof startKoopProefrit==='function'){
      try{ startKoopProefrit(); }catch(e){ console.warn('PLWizard: proefrit via de koopcheck mislukt — gewone rit', e); veilig(function(){ meting.start(); }); }
    }
    else if(meting.start) veilig(function(){ meting.start(); });
    else {
      // Stilstaand meten kent geen eigen rijscherm, maar wél een meetfase: de
      // eerste module mag pas draaien als er genoeg monsters binnen zijn.
      // Zonder die stap sprong de wizard hier direct naar het AI-rapport met
      // één momentopname — precies de fout die de meetfase-poort afvangt.
      var mods = bouwPlan(job);
      var eerste = mods.filter(function(k){ return k!=='dtc'; })[0] || 'dtc';
      var draaiEerste = function(){
        gedaan[eerste]=true;
        veilig(function(){ MODULES[eerste].run(job); });
        chipTick();
      };
      if(EIGEN_METING[eerste]){
        draaiEerste();
      } else if(typeof PLVerzamel==='object'){
        PLVerzamel.meet({ niveau:'normaal', profiel:MODULE_PROFIEL[eerste] || false, watVoor:'dit onderzoek', ai:false,
                          naRit:function(){ window.PLWizard.draai(eerste); } }).then(function(uit){
          if(uit && uit.door) draaiEerste();
          // Meetfase afgebroken: dan is er ook niets gemeten. Plan terug in
          // beeld, anders sta je met een leeg scherm en een chip te kijken.
          // Een rijtest neemt het scherm zelf over en komt via naRit terug.
          else if(!(uit && uit.rit)){ metingGestart=false; window.PLWizard.terugNaarPlan(); }
        });
      } else {
        draaiEerste();
      }
    }
  },
  sluitStil: function(){
    var ov=el('wizardNieuwOv'); if(ov) ov.style.display='none';
    chipTick();
  },
  // Voor de diagnosebundel en voor testen
  _plan: function(j){ return bouwPlan(j||job); },
  _job:  function(){ return JSON.parse(JSON.stringify(job)); },
  _actief: function(){ return actief; },
  _gedaan: function(){ return Object.keys(gedaan); },
  _boom: BOOM,
  _kern: { optieAan: optieAan, winterNu: winterNu, adapterNodig: adapterNodig, ZONDER_ADAPTER: ZONDER_ADAPTER, codesUit: codesUit, metingUit: metingUit, lampjeUit: lampjeUit, WANNEER_EXTRA: WANNEER_EXTRA }, _modules: MODULES, _takken: TAKKEN, _feat: MODULE_FEAT
};

})();
