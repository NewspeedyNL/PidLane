// ══════════════════════════════════════════════════════════════════
// pidlane-visueel.js — de weergave "Slim visueel" (25-09-2026)
// ──────────────────────────────────────────────────────────────────
// Eén ronde meter voor wat er tijdens het rijden telt, met daaronder een
// meldingenvak voor wat er op de achtergrond loopt. "Slim" blijft ernaast
// bestaan en verandert niet; alles wat hier niet staat, staat daar.
//
// ── DE VASTE METER ────────────────────────────────────────────────
// Een eerdere poging tekende de meter opnieuw uit de meetwaarden, en dan
// vallen streepjes buiten de ring en staan cijfers scheef zodra een waarde
// buiten het verwachte bereik komt. Hier is het omgekeerd: de wijzerplaat is
// één VASTE tekening (wijzerplaat()), één keer opgebouwd uit de constanten in
// G. Elk streepje is dezelfde vorm, om het midden gedraaid; elk cijfer staat
// op één vaste straal. De meetwaarden sturen daarna nog maar drie dingen aan,
// en alle drie zijn begrensd:
//
//   • de draaihoek van de naald — begrensd op het eerste en laatste streepje;
//   • hoe ver een vaste boog gevuld is — 0 tot 100, via stroke-dasharray op
//     een pad met pathLength=100, dus de boog zelf verandert nooit van vorm;
//   • de tekst in een vast vak — met een vaste maximale breedte ("99+").
//
// stand() rekent een waarde om naar die drie. test-visueel.js toetst dat de
// tekening binnen de ring blijft (op de getallen in G) en dat stand() nooit
// buiten zijn grenzen komt; bproef-visueel.js meet het in de echte browser.
//
// ── WAT ER OP STAAT ───────────────────────────────────────────────
//   naald      010C toerental, 0 tot 8000 — of, bij elektrische aandrijving en
//              altijd zonder toerental, de VERMOGENSNAALD: rechts van nul
//              de vermogensvraag uit het gaspedaal, links de laadzone bij
//              gas los en afremmen. Zie naaldSoort() en vermogenStand()
//   midden     010D snelheid; erboven de versnelling (PLGear). Zolang die
//              niet bekend is blijft het vak leeg; het embleem staat er
//              alleen als de versnellingsindicator uit staat (27-10-2026)
//   plekken    vier plekken die je zelf kiest (08-10-2026, zie PLEKKEN):
//              links en rechts een boog in de onderrand (koelwater en
//              brandstof), één getal onder de km/h (verbruik nu) en het vak
//              linksonder (bereik, anders de rit). Tot 08-10 stonden hier
//              drie rijtjes met een balkje en een onderboog voor olie of
//              laaddruk; die staan nu in Motor en in de trekstrook
//   meldingen  onder de meter; zie meldingen() hieronder
//   boven      twee lampjes in de hoeken, op elf en op één uur: links wat de
//              verbrandingsmotor doet (aan, start/stop, uit) met de
//              motorbelasting (0104); rechts de accu. Op een gewone auto één
//              accu met de spanning (0142); op een hybride twee — de
//              aandrijfaccu (015B) en het 12V-net (0142). Zie aandrijfLampjes()
//   banden     rechtsonder een autootje van bovenaf met vier wielen, groen als
//              alles goed is (PLBanden.mini); tikken opent het bandenvenster; het vak
//              linksonder is zijn spiegel
//
// Een diesel draait lager: daar loopt de schaal tot 6000 en begint het
// oranje bij 4500. Zie SCHAAL hieronder en schaalVoor().
//
// Standaard NIET op de meter: de gasklepsensoren A/B/C, de tweede en derde
// pedaalsensor, ontstekingstiming, raildruk, luchtmassa. Die volgen uit het
// pedaal en het toerental of zijn getallen voor de monteur. Ze staan in
// "Slim", en wie ze toch wil zet ze zelf op een plek.
//
// ── ÉÉN AFWIJKENDE PID MAG DE METER NIET VERSTOREN ─────────────────
//   1. Elke plek tekent los. Ontbreekt een PID, dan blijft zijn plek leeg met
//      "—"; er schuift niets op en er wordt nooit 0 van gemaakt.
//   2. Het tempo wordt per auto GEMETEN (pidHist), niet aangenomen. Komt het
//      pedaal of de laaddruk hier langzamer binnen dan VIS_TRAAG_MS, dan valt
//      die plek door naar de volgende kandidaat — één keer, en hij springt
//      niet terug. Olie is van nature traag en valt daar niet onder.
//   3. Blijft een antwoord uit (plOud() in pidlane-plload.js, dezelfde regel als Overzicht),
//      dan wordt die plek dof en blijft de naald staan waar hij stond.
//   4. Een PID die de app als dood heeft gemarkeerd of verborgen is, telt als
//      ontbrekend; de keten valt door naar de volgende kandidaat.
//   5. Zonder toerental is er geen meter; dan zegt het scherm dat, met een
//      knop naar "Slim".
//
// ── TRAGER OPVRAGEN ───────────────────────────────────────────────
// De bus haalt grofweg vijftien antwoorden per seconde, verdeeld over álle
// actieve PIDs. Zolang deze weergave open staat worden de SNELLE PIDs die er
// niet op staan (klasse ≤300 ms in PID_POLL_CLASS) teruggeschroefd naar
// VIS_REM_MS — zie remt() en de aanroep in pidPollInterval(). Ze worden nog
// gemeten, alleen minder vaak; terug naar "Slim" en het oude tempo geldt weer.
//
// ── TREKMODUS: CARAVAN OF BELADEN (27-09-2026) ─────────────────────
// Met een caravan, aanhanger of volle auto tellen andere dingen dan het
// toerental: hoe warm koelwater en olie worden, hoe zwaar de motor werkt en in
// welke versnelling je dat doet. De trekmodus zet onder de meter een strook
// tegels met precies die sensoren (TREK hieronder). Hij staat aan zolang de
// Caravanrit loopt of de rijsituatie caravan of beladen aangetikt is. Er is
// geen knop en geen snelkoppeling meer voor (27-09-2026): het scherm past
// zich aan, maar hoeft het niet te benoemen. De meter zelf verandert niet — een
// wijzerplaat die van betekenis wisselt, leest niemand meer blind af.
// Koelwater krijgt een trend (°C per minuut): bij een lange klim is "hij
// stijgt nog" belangrijker dan het getal, want dan is er nog tijd om terug
// te schakelen of te stoppen. Stijgt hij snel terwijl hij al warm is, dan
// klinkt er een toon en trilt de telefoon (hoogstens eens per drie minuten):
// wie een caravan trekt, kijkt op de weg en niet naar een tegel. Een
// terugschakeladvies geeft de app bewust NIET — op de top van een klim is dat
// precies verkeerd, en dat kan de app niet zien aankomen.
//
// ── DE SENSOREN ZELF AANZETTEN (27-09-2026) ───────────────────────
// Wie Slim visueel opent, krijgt de sensoren die de meter nodig heeft erbij:
// per plek de eerste uit de keten die deze auto heeft (pidToevoegen keurt de
// rest af), niet als handmatige keuze, en nooit een sensor die de klant zelf
// verborgen heeft. Zie nodigePids().
//
// ── SESSIEBEWIJS (#294 en de trekmodus) ─────────────────────────────
// sessie() telt over de hele sessie, alleen met een echte auto: hoe lang
// deze weergave open stond en hoe lang daarvan gereden werd, het traagste
// gemeten tempo per PID op de meter, welke soort onderboog er stond, of de
// turbo herkend werd, het verbruik bij constant rijden, en de trekmodus
// (minuten, hoogste koelwatertrend, waarschuwingen). De blok-5-proef
// oordeelt daarmee over de rit, niet over het moment van de testrun.
// ══════════════════════════════════════════════════════════════════
(function(){
'use strict';

const VIS_TRAAG_MS   = 800;    // mediaan tussen twee metingen: daarboven is het geen vloeiende meter meer
const VIS_MIN_N      = 8;      // zoveel metingen voordat "te traag" een uitspraak is
const VIS_AANLOOP_MS = 3000;   // metingen van vóór het openen (ander tempo) tellen niet mee
const VIS_REM_MS     = 2000;   // tempo voor snelle PIDs die niet op het scherm staan
const VIS_SNEL_MS    = 300;    // wat "snel" is in PID_POLL_CLASS
const VIS_TIK_MS     = 1000;   // herbeoordeling: tempo, ouderdom, indeling, meldingen
/* Het tempo-oordeel kijkt alleen naar RIJDEN (#338, 01-10-2026): de laatste
   minuut, en alleen het stuk sinds de auto onafgebroken rijdt met de app in
   beeld en de bus vrij. Testrun 8.3 haalde het pedaal voor de hele rit weg om
   157 s op de achtergrond en een stilstand, terwijl het rijdend 786 ms haalde
   (grens 800). Stilstaand vraagt de bus minder; dat zegt niets over de weg. */
const VIS_VENSTER_MS = 60000;
const VIS_RIJDT_KMH  = 5;      // dezelfde grens als sessieTik()

// De plekjes. Koelwater is blauw zolang de motor koud is, zoals op een echt
// dashboard. De accu kijkt naar het toerental: 12,5 V is goed bij een
// stilstaande motor en fout bij een draaiende, want dan hoort de dynamo te
// laden. Algemene grenzen voor een loodaccu; slim laden mag lager zitten,
// dus oranje en niet rood.
const KOEL_KOUD   = 60;        // °C
const ACCU_LAADT  = 13.2;      // V, onder deze waarde laadt een draaiende dynamo niet
const ACCU_LAAG   = 12.0, ACCU_HOOG = 15.0;
const MOTOR_DRAAIT = 300;      // rpm
const TANK_RESERVE = 12;       // %

// De toerenschaal per motorsoort. Een diesel met de benzineplaat tot 8000
// gebruikt nooit het bovenste kwart, en het oranje stond bij 6000 — ver boven
// waar een diesel al afregelt. De motorsoort komt uit detectEngineType()
// (kentekendata); zonder die gegevens is het de benzineplaat.
const SCHAAL = {
  benzine: { max:8000, rood:null },   // rood: null = de wH van 010C
  diesel:  { max:6000, rood:4500 }
};

/* De vier plekken van de Basismeter (08-10-2026). Tot vandaag stonden onder
   de snelheid drie rijtjes met een balkje van vijf pixels (koelwater, pedaal,
   brandstof), en een onderboog voor olie of laaddruk die op een auto zonder
   die twee leeg bleef: "nutteloos, te klein", en de onderrand leeg. Nu:
     links   een boog in de onderrand, van zeven naar acht uur — koelwater
     rechts  een boog in de onderrand, van vijf naar vier uur — brandstof
     midden  één getal onder de km/h — het verbruik van dit moment
     vak     het vak linksonder, de spiegel van het bandenautootje — het
             bereik, en zonder bereik de rit
   Zoals elk dashboard: temperatuur links, brandstof rechts, koud en leeg
   onderaan. Elke plek is aan te tikken (kiesPlek): de keuze staat in
   pl_vis_keuze onder "basis/<rol>", net als bij de profielen. Een boog krijgt
   alleen sensoren met een schaal (boogSchaal), een getal alleen sensoren met
   een getal (getalKan). Een keuze die op deze auto niet bruikbaar is valt
   terug op de keten: een keuze maakt nooit iets leger dan automatisch. */
const PLEKKEN = [
  { rol:'links',  soort:'boog',  naam:'Boog links',         keten:['0105','0167'] },
  { rol:'rechts', soort:'boog',  naam:'Boog rechts',        keten:['012F'] },
  { rol:'midden', soort:'getal', naam:'Onder de snelheid',  keten:['CA03','CA02','015E'] },
  { rol:'vak',    soort:'getal', naam:'Vak linksonder',     keten:['CA09'], rit:true }
];
/* De schaal van een boog per PID: waar de vulling begint en vol is. Zonder
   regel hier de min/max uit de definitie, als die er is en begrensd is: een
   eigen sensor zonder bereik (max 1e9) of een tekst-PID kan niet op een boog. */
const BOOG_SCHAAL = {
  '0105':[40,130], '0167':[40,130], '015C':[40,150], '010F':[-20,80], '0146':[-20,40],
  '012F':[0,100], '015B':[0,100], '0142':[11,15], '0104':[0,100], '0143':[0,100],
  '0149':[0,100], '015A':[0,100], '014A':[0,100], '0111':[0,100], 'CA04':[-1,1.5]
};
// Het icoon boven de waarde van een boog. Zonder icoon staat er een kort woord.
const PLEK_ICOON = {
  '0105':'koelwater', '0167':'koelwater', '015C':'olie', '012F':'brandstof', '0142':'accu', '015B':'accu',
  '0149':'pedaal', '015A':'pedaal', '014A':'pedaal', '0111':'gasklep', '010B':'turbo', 'CA04':'turbo',
  '0104':'motor', '0143':'motor', 'CA03':'verbruik', 'CA02':'verbruik', '015E':'verbruik'
};
const ACCU_PID = '0142';
// De spanning op het accubalkje: 11 V leeg, 15 V vol. Een rustende accu
// (12,6 V) staat dan op 40%, een ladende dynamo (14,2 V) op 80%.
const ACCU_BALK_LO = 11, ACCU_BALK_HI = 15;
// Nooit remmen, ook niet als de indeling nog niet bekend is: zonder deze twee
// is er geen meter, en ze horen altijd op het snelste tempo.
const ANKERS = new Set(['010C','010D']);

// De trekstrook. `keten` = de eerste bruikbare telt; `turbo` alleen met
// bewezen turbo. De versnelling stond hier tot 27-09 als tegel; die staat nu
// in het midden van de meter, en twee keer hetzelfde getal is er één te veel.
const TREK = [
  { rol:'koel',     naam:'Koelwater',   keten:['0105','0167'], eenheid:'°C', trend:true },
  { rol:'olie',     naam:'Motorolie',   keten:['015C'],        eenheid:'°C' },
  { rol:'last',     naam:'Belasting',   keten:['0104','0143'], eenheid:'%'  },
  { rol:'inlaat',   naam:'Inlaatlucht', keten:['010F'],        eenheid:'°C' },
  { rol:'verbruik', naam:'Verbruik nu', keten:['CA03','015E'], eenheid:'' },
  { rol:'laaddruk', naam:'Laaddruk',    keten:['CA04'],        eenheid:'bar', turbo:true },
  // Bakolie (19-11-2026): geen OBD-standaard, dus alleen een eigen sensor met
  // die naam. Bij trekken met een automaat de temperatuur die het eerst oploopt.
  { rol:'atf',      naam:'Bakolie',     keten:[],              eenheid:'°C', zoek:/\batf\b|transmissie|versnellingsbak|bakolie|gearbox|transmission|\bcvt\b/i }
];
const KOEL_TREND_MS = 60000;   // venster voor de trend
const KOEL_TREND_WARN = 1.5;   // °C per minuut: daarboven, en warm, is het een waarschuwing
const KOEL_WARM = 90;
const ALARM_MS = 180000;       // hoogstens eens per drie minuten een toon

/* Koelwatertrend in °C per minuut uit de historie (lineaire regressie over
   het laatste venster). null = te weinig om iets te zeggen: minder dan vijf
   metingen of minder dan twintig seconden. */
function koelTrend(hist, nu){
  if(!Array.isArray(hist)) return null;
  const van=(nu||Date.now())-KOEL_TREND_MS;
  const p=hist.filter(function(x){ return x && typeof x.v==='number' && isFinite(x.v) && typeof x.t==='number' && x.t>=van; });
  if(p.length<5 || p[p.length-1].t-p[0].t<20000) return null;
  const t0=p[0].t;
  let sx=0, sy=0, sxx=0, sxy=0;
  p.forEach(function(x){ const t=(x.t-t0)/60000; sx+=t; sy+=x.v; sxx+=t*t; sxy+=t*x.v; });
  const n=p.length, d=n*sxx-sx*sx;
  if(!(Math.abs(d)>1e-9)) return null;
  return Math.round((n*sxy-sx*sy)/d*10)/10;
}
/* Welke PID staat op welke rij? `mag(pid)` = bruikbaar; turbo = bewezen;
   `defs` = [{pid, name}] voor een rij die op naam zoekt (bakolie). Geeft per
   rij {rol, naam, pid|null}; een zoekrij zonder treffer valt weg. */
function trekIndeling(mag, turbo, defs){
  const uit=[];
  TREK.forEach(function(t){
    if(t.turbo && !turbo) return;
    let pid=null;
    for(let i=0;i<t.keten.length;i++){ if(mag(t.keten[i])){ pid=t.keten[i]; break; } }
    if(!pid && t.zoek && Array.isArray(defs)) defs.forEach(function(d){ if(!pid && d && d.pid && t.zoek.test(String(d.name||'')) && mag(d.pid)) pid=d.pid; });
    if(!pid && t.zoek) return;
    uit.push({ rol:t.rol, naam:t.naam, pid:pid, eenheid:t.eenheid, trend:!!t.trend });
  });
  return uit;
}
/* Een temperatuurrij in het trekpaneel: alleen met een sensor, behalve
   koelwater (#748). Puur. */
function trekRijTonen(rol, pid){ return !!pid || rol==='koel'; }
/* De snelheidstrend in km/u per s over de laatste ~5 s uit pidHist, of null. */
function snelheidTrend(hist, nu){
  if(!Array.isArray(hist) || hist.length<2) return null;
  const a=hist[hist.length-1], doel=(nu||Date.now())-5000;
  if(!a || typeof a.v!=='number' || a.t<(nu||Date.now())-2000) return null;
  let b=null;
  for(let i=hist.length-2;i>=0;i--){ const x=hist[i]; if(x && typeof x.v==='number'){ b=x; if(x.t<=doel) break; } }
  if(!b || a.t-b.t<3000) return null;
  return Math.round((a.v-b.v)/((a.t-b.t)/1000)*100)/100;
}
/* Het schakeladvies pas tonen als het 3 s hetzelfde is: geen pijl die
   heen en weer springt bij een kuil. Puur: st in, st uit; st.toon is wat er
   staat. Dezelfde regel als de coach (caravanTick). */
const SCHAKEL_STABIEL_MS = 3000;
function schakelStabiel(st, s, nu){
  const k=s ? s.advies+'|'+s.doel : '';
  const uit=(st && st.k===k) ? { k:k, t:st.t, toon:st.toon } : { k:k, t:nu, toon:st ? st.toon : null };
  if(nu-uit.t>=SCHAKEL_STABIEL_MS) uit.toon=s;
  return uit;
}
function caravanLoopt(){
  try{ const r=(window.PLRun && typeof window.PLRun.staat==='function') ? window.PLRun.staat() : null; return !!(r && r.caravan && r.caravan.aan); }
  catch(e){ console.warn('PLVisueel: PLRun.staat() mislukt', e); return false; }
}
// De rijsituatie (pidlane-rijsituatie.js) die om de trekstrook vraagt.
const TREK_SITUATIES = ['caravan','beladen'];
function trekSituatie(){
  try{
    const a=(typeof situatieActief==='function') ? situatieActief() : [];
    return a.some(function(x){ return x && TREK_SITUATIES.indexOf(x.id)>=0; });
  }catch(e){ console.warn('PLVisueel: rijsituatie onleesbaar', e); return false; }
}
function trekAan(){ return caravanLoopt() || trekSituatie(); }

/* Welke sensoren moet deze weergave erbij zetten? Per keten de eerste die de
   auto heeft (`heeft`), tenzij er uit die keten al een aanstaat of de klant
   hem verborgen heeft. Puur: test-visueel.js toetst hem los. */
function nodigePids(heeft, actief, verborgen, trek, extra){
  const ketens=[['010C'],['010D']];
  PLEKKEN.forEach(function(r){ ketens.push(r.keten); });
  ketens.push([ACCU_PID]);
  if(trek) TREK.forEach(function(t){ if(t.keten && !t.turbo) ketens.push(t.keten); });
  // De ketens van het gekozen profiel (pidlane-visprofiel.js, 02-10-2026).
  (extra||[]).forEach(function(k){ if(Array.isArray(k) && k.length) ketens.push(k); });
  const uit=[];
  ketens.forEach(function(k){
    if(k.some(function(p){ return actief.has(p) && !verborgen.has(p); })) return;
    for(let i=0;i<k.length;i++){
      const p=k[i];
      if(heeft.has(p) && !verborgen.has(p)){ if(uit.indexOf(p)<0) uit.push(p); return; }
    }
  });
  return uit;
}
function zorgPids(){
  if(typeof activePIDs==='undefined' || !activePIDs) return [];
  let heeft=new Set(), verborgen=new Set();
  try{ heeft=new Set((typeof discoveredPIDDefs!=='undefined' && discoveredPIDDefs) ? discoveredPIDDefs.map(function(d){ return d.pid; }) : []); }
  catch(e){ console.warn('PLVisueel: keuzelijst onleesbaar', e); }
  try{ if(typeof hiddenPIDs!=='undefined' && hiddenPIDs) verborgen=hiddenPIDs; }
  catch(e){ console.warn('PLVisueel: verborgen sensoren onleesbaar', e); }
  const trek=trekAan();
  const atf=trek ? trekIndeling(function(p){ return heeft.has(p); }, false, profielOpts().defs).filter(function(t){ return t.rol==='atf'; })[0] : null;
  const kies=nodigePids(heeft, activePIDs, verborgen, trek, profielKetens().concat(reserveKetens(heeft, verborgen)).concat(atf ? [[atf.pid]] : []));
  if(!kies.length) return [];
  const voor=(typeof plSelectieVoor==='function') ? plSelectieVoor() : null;
  const r=(typeof pidToevoegen==='function') ? pidToevoegen(kies, { handmatig:false }) : { ok:[] };
  try{ if(voor && r.ok.length) plSelectieMeld(voor, 'slim visueel'); }catch(e){ console.warn('PLVisueel: selectiemelding', e); }
  return r.ok;
}

// ── DE GEOMETRIE ──────────────────────────────────────────────────
// Alles in één viewBox van 320×320 rond (160,160). Hoeken in graden met de
// klok mee vanaf twaalf uur. test-visueel.js rekent de tussenruimtes na.
const G = {
  C: 160,
  R_RING: 152,                  // buitenrand, lijn 2
  R_BOOG: 140, B_BOOG: 6,       // de gevulde toerenboog, en de twee bogen onderin
  R_STREEP_UIT: 132,            // alle streepjes eindigen hier
  R_STREEP_GROOT: 118,          // …en beginnen hier (per 1000)
  R_STREEP_KLEIN: 125,          // …of hier (per 500)
  R_CIJFER: 100, FS_CIJFER: 17, // de cijfers 0–8
  R_PIEK_IN: 144, R_PIEK_UIT: 150,
  NAALD: 126, NAALD_STAART: 16, R_NAAF: 8,
  A0: -120, A1: 120,            // toerenschaal
  RPM_MAX: 8000,
  // De twee bogen in de onderrand (08-10-2026), in het gat tussen 120° en
  // 240° dat de toerenboog openlaat. Elk vult van onder naar boven: koud en
  // leeg onderaan, zoals de temperatuur- en brandstofmeter van een auto.
  // Acht graden van de toerenboog af, en twintig graden van elkaar.
  L0: 192, L1: 232, R0: 168, R1: 128,
  // Icoon en waarde van een boog staan BINNEN de ring, op de middelste hoek
  // van hun boog: het icoon erboven, de waarde eronder.
  R_PLEK: 106, ICOON_PLEK: 14, DY_ICOON_PLEK: -18, FS_PLEK: 15,
  // Het midden. De snelheid staat ONDER de naaf: boven de naaf veegt de
  // naald bij elk toerental tussen 1000 en 7000 over de tekst heen, eronder
  // alleen bij stationair en boven 7000. Boven de naaf staat sinds 26-09 het
  // embleem en geen tekst meer: het toerental leest de naald al af, en een
  // tekening onder de naald hindert niet waar een getal dat wel doet.
  Y_LOGO: 112, LOGO_B: 56, Y_SNEL: 192, Y_KMH: 222,
  // Lettermaten staan HIER en niet in de CSS: test-visueel.js rekent er de
  // tekstvakken mee uit, en een maat die op twee plekken staat loopt uit de pas.
  FS_SNEL: 38, FS_KLEIN: 14, FS_EENHEID: 11,
  // Het getal onder de snelheid (08-10-2026): groot genoeg om onder het
  // rijden te lezen, met de eenheid eronder. Tussen de waarden van de twee
  // bogen in; test-visueel.js rekent na dat ze elkaar niet raken.
  Y_MID: 250, FS_MID: 22, Y_MID_EENHEID: 270,
  VB: 320,
  // De versnelling, in het midden op de plek van het embleem (27-09-2026).
  FS_GEAR: 34,
  // Schakeladvies (14-11-2026): tien lampjes tussen de "4" en de versnelling,
  // en een ▲ rechts van de versnelling — het schakelbalkje van Hyperlane.
  // test-visueel.js rekent na dat ze cijfers, embleem en versnelling niet raken.
  Y_LEDS: 82, R_LED: 3, DX_LED: 7.2, N_LEDS: 10, X_PIJL: 196, FS_PIJL: 16
};

function P(r,a){ const t=(a-90)*Math.PI/180; return [G.C+r*Math.cos(t), G.C+r*Math.sin(t)]; }
function f2(n){ return (Math.round(n*100)/100).toString(); }
// Een boog van a0 naar a1 in de richting waarin hij gevuld wordt.
function boogPad(r,a0,a1){
  const p0=P(r,a0), p1=P(r,a1), groot=Math.abs(a1-a0)>180?1:0, zin=a1>a0?1:0;
  return 'M'+f2(p0[0])+' '+f2(p0[1])+'A'+r+' '+r+' 0 '+groot+' '+zin+' '+f2(p1[0])+' '+f2(p1[1]);
}
// Begin- en eindhoek van een boog onderin; d = vulling 0–100.
function boogHoeken(rol){ return rol==='links' ? [G.L0, G.L1] : [G.R0, G.R1]; }
function hoekPlek(rol, d){ const h=boogHoeken(rol); return h[0] + (h[1]-h[0])*d/100; }

// ── STAND: getal in, begrensde aansturing uit ─────────────────────
function deel(v,lo,hi){
  const n=Number(v);
  if(v===null || v===undefined || v==='' || !isFinite(n) || !(hi>lo)) return null;
  return Math.max(0, Math.min(100, (n-lo)/(hi-lo)*100));
}
function tekst(rol, v){
  const n=Number(v);
  if(v===null || v===undefined || v==='' || !isFinite(n)) return '—';
  switch(rol){
    case 'snel':  return String(Math.max(0, Math.min(999, Math.round(n))));
    case 'toeren':return String(Math.max(0, Math.min(9990, Math.round(n/10)*10)));
    case 'accu':  return Math.max(0, Math.min(99, n)).toFixed(1).replace('.',',');
  }
  return String(Math.round(n));
}
/* Het getal van een plek, voor elke sensor die er gekozen kan worden: hele
   getallen vanaf 100 (of als de eenheid ° of % is), anders één decimaal met
   een komma. Begrensd op `max` tekens (standaard vijf; op een boog vier min
   het ° of %), zodat het nooit buiten zijn vak loopt: past de decimaal niet,
   dan het hele getal, en past dat niet, dan "999+" of "−99". */
function plekGetal(v, eenheid, max){
  const n=Number(v), m=(max>=2 ? max : 5);
  if(v===null || v===undefined || v==='' || !isFinite(n)) return '—';
  const heel=String(Math.round(n)).replace('-','−');
  const dec=(Math.round(n*10)/10).toFixed(1).replace('.',',').replace('-','−');
  const t=(Math.abs(n)>=100 || /[°%]/.test(String(eenheid||''))) ? heel : dec;
  if(t.length<=m) return t;
  if(heel.length<=m) return heel;
  return n>0 ? '9'.repeat(m-1)+'+' : '−'+'9'.repeat(m-1);
}
/* De eenheid zoals hij op de meter staat. Op een boog alleen ° en % achter
   het getal (de rest is te breed en het icoon zegt al wat het is); onder het
   getal in het midden en in het vak de hele eenheid, leesbaar geschreven. */
function plekEenheid(u){
  const e=String(u||'').trim();
  if(/^L\/100 ?km$/i.test(e)) return 'l/100 km';
  if(/^L\/h$/i.test(e)) return 'l/u';
  return e;
}
function boogAchter(u){ const e=String(u||''); return /°/.test(e) ? '°' : e==='%' ? '%' : ''; }
/* De enige plek waar een meetwaarde iets aan de meter verandert. Geeft
   {hoek, deel, tekst} terug, en elk veld is begrensd. `max` is het einde van de toerenschaal (standaard
   G.RPM_MAX; een diesel geeft 6000 mee). `leeg` is true als er geen
   bruikbare waarde is: dan blijft de naald op het begin en staat er een
   streepje. */
function stand(rol, v, max){
  if(rol==='toeren'){
    const d=deel(v,0,(max>0?max:G.RPM_MAX));
    return { leeg:d===null, deel:d===null?0:d, hoek:G.A0+(G.A1-G.A0)*(d===null?0:d)/100, tekst:tekst('toeren',v) };
  }
  const n=Number(v);
  return { leeg:(v===null || v===undefined || v==='' || !isFinite(n)), tekst:tekst(rol,v) };
}

/* De schaal van een boog voor deze PID, [lo, hi], of null als hij niet op
   een boog kan: geen definitie, geen begrensd bereik, of een tekst-PID. Puur
   op de definitie die meegegeven wordt; BOOG_SCHAAL gaat voor. */
function boogSchaal(pid, def){
  const p=String(pid||'').toUpperCase();
  // Een zelf ingevulde schaal (PLToon, pl_weergave) gaat voor alles (29-10-2026).
  const w=eigenW(p);
  if(w && typeof w.min==='number' && getalKan(p, def)) return [w.min, w.max];
  const sc=standaardSchaal(p, def);
  // Alleen een factor: de schaal rekent mee, net als het getal (plekBij).
  if(sc && w && typeof w.factor==='number'){ const a=sc[0]*w.factor, b=sc[1]*w.factor; return [Math.min(a, b), Math.max(a, b)]; }
  return sc;
}
function standaardSchaal(p, def){
  if(BOOG_SCHAAL[p]) return BOOG_SCHAAL[p].slice();
  if(!def || ANKERS.has(p) || !getalKan(p, def)) return null;
  const lo=Number(def.min), hi=Number(typeof def.balkVol==='number' ? def.balkVol : def.max);
  if(!isFinite(lo) || !isFinite(hi) || !(hi>lo) || hi-lo>1e5) return null;
  return [lo, hi];
}
/* Kan deze PID als getal op een plek? Niet de toerental en snelheid (die
   staan al op de meter), geen tekst-PID (status, brandstofsysteem) en geen
   telefoonsensor. */
/* De eigen weergave van een sensor (PLToon.eigen), of null. */
function eigenW(pid){
  try{ return (window.PLToon && typeof PLToon.eigen==='function' && pid) ? PLToon.eigen(pid) : null; }
  catch(e){ console.warn('PLVisueel: eigen weergave van '+pid+' onleesbaar — standaard', e); return null; }
}
function getalKan(pid, def){
  const p=String(pid||'').toUpperCase();
  if(!def || ANKERS.has(p)) return false;
  try{
    if(window.PID_TEKST && window.PID_TEKST[p]) return false;
    if(typeof plIsTelemetrie==='function' && plIsTelemetrie(p)) return false;
  }catch(e){ console.warn('PLVisueel: soort van '+p+' niet te bepalen', e); return false; }
  return true;
}

// ── DE VERMOGENSNAALD (07-10-2026, #432) ──────────────────────────
/* Een hybride rijdt een groot deel van de tijd met de motor uit. Een
   toerennaald staat dan op nul terwijl de auto 50 rijdt, en zonder 010C ging
   deze weergave helemaal niet open ("heeft het toerental nodig"). Een
   elektrische auto lost dat op met een vermogensmeter: rechts wat je vraagt,
   links wat er teruggewonnen wordt. Dat is wat hier staat.

   EERLIJK OVER DE BRON. Standaard-OBD geeft op een hybride geen gemeten
   totaalvermogen. Wat er wél is: het gaspedaal, en dat IS de vermogensvraag
   — welke bron hem levert (motor, accu of allebei) beslist de auto. De
   meter van een Toyota werkt net zo. Links van nul staat geen gemeten
   laadstroom maar de vertraging bij losgelaten pedaal: dat is wanneer een
   hybride terugwint. Het getal erbij is dus "%" en "laden", nooit kW.

   0111 (gasklep) staat bewust niet in de keten: dat is de klep van de
   verbrandingsmotor, en die staat dicht terwijl je op de accu optrekt. */
const VRAAG_KETEN = ['015A','0149','014A'];
const VERMOGEN = {
  NUL: 25,            // het nulpunt op 25% van de schaal: links laden, rechts vragen
  RUST: 3,            // % vraag: daaronder telt het pedaal als los
  BEREIK: 60,         // minimaal bereik boven de rust; 0149 komt zelden boven 80%
  LAAD_VOL: 8,        // km/h per seconde vertraging = volle laadzone (≈2,2 m/s²)
  LAAD_VENSTER_MS: 1500,
  LAAD_MIN_MS: 600,   // korter venster is ruis van één monster
  LAAD_MIN_KMH: 5     // daaronder wint een hybride niets meer terug
};
/* Welke naald? Puur: alles komt van buiten.
   elektrisch = de kentekendata of de motornaam zegt hybride/EV, of de
   aandrijfstatus heeft één keer rijden-op-de-accu gezien (bewijstHybride). */
function naaldSoort(motor, bewijstHybride, heeftToeren, heeftVraag){
  const elektrisch=(motor==='hybride' || motor==='ev' || !!bewijstHybride);
  if(elektrisch && heeftVraag) return 'vermogen';
  if(heeftToeren) return 'toeren';
  if(heeftVraag) return 'vermogen';
  return null;
}
/* De vermogensvraag 0–100 uit een pedaalwaarde. 0149 en 014A staan in rust
   niet op nul maar rond de 15%, en het vloerniveau verschilt per auto. Dus
   zelflerend: `leer` = {min, max} van deze sessie, en wordt hier bijgewerkt. */
function vraagUit(v, leer){
  // De rekensom staat in PLToon (pidlane-toon.js): dezelfde rust geldt ook
  // voor het getal op de pedaalrij en in Slim en Overzicht.
  return PLToon.ingedrukt(v, leer, VERMOGEN.BEREIK);
}
/* De laadzone 0–100 uit de snelheidshistorie: vertraging over het laatste
   venster. null = te weinig om iets te zeggen; 0 = niet aan het vertragen. */
function laadUit(hist, nu){
  if(!Array.isArray(hist)) return null;
  const van=nu-VERMOGEN.LAAD_VENSTER_MS;
  const p=hist.filter(function(x){ return x && typeof x.v==='number' && isFinite(x.v) && typeof x.t==='number' && x.t>=van; });
  if(p.length<2) return null;
  const a=p[0], b=p[p.length-1], dt=(b.t-a.t)/1000;
  if(dt*1000<VERMOGEN.LAAD_MIN_MS) return null;
  if(b.v<VERMOGEN.LAAD_MIN_KMH) return 0;
  const vertraging=(a.v-b.v)/dt;
  return vertraging>0 ? Math.max(0, Math.min(100, vertraging/VERMOGEN.LAAD_VOL*100)) : 0;
}
/* De stand van de vermogensnaald, begrensd zoals stand(): `deel` is de plek
   op de hele schaal (0–100), `vraag` en `laad` de vulling van de twee bogen
   vanaf het nulpunt. Vraagt het pedaal iets, dan wint dat: wie gas geeft
   laadt niet. */
function vermogenStand(vraag, laad){
  const N=VERMOGEN.NUL, heeftV=(typeof vraag==='number' && isFinite(vraag)), heeftL=(typeof laad==='number' && isFinite(laad));
  if(!heeftV && !heeftL) return { leeg:true, deel:N, hoek:G.A0+(G.A1-G.A0)*N/100, vraag:0, laad:0, laden:false, tekst:'—' };
  let d=N, vr=0, ld=0, laden=false, t='0%';
  if(heeftV && vraag>VERMOGEN.RUST){
    vr=Math.max(0, Math.min(100, vraag)); d=N+(100-N)*vr/100; t=Math.round(vr)+'%';
  } else if(heeftL && laad>0){
    ld=Math.max(0, Math.min(100, laad)); d=N-N*ld/100; laden=true; t='laden';
  }
  return { leeg:false, deel:d, hoek:G.A0+(G.A1-G.A0)*d/100, vraag:vr, laad:ld, laden:laden, tekst:t };
}
function hoekVermogen(d){ return G.A0+(G.A1-G.A0)*d/100; }

// ── DE DRIE TEGELS VAN DE ENERGIEWEERGAVE (07-10-2026, #437) ─────────
/* Versnelling in km/h per seconde over het laadvenster: positief bij
   optrekken, negatief bij remmen. null = te weinig om iets te zeggen. Dezelfde
   vensterregels als laadUit(), zodat de tegel en de groene ring hetzelfde
   moment beschrijven. */
function versnellingUit(hist, nu){
  if(!Array.isArray(hist)) return null;
  const van=nu-VERMOGEN.LAAD_VENSTER_MS;
  const p=hist.filter(function(x){ return x && typeof x.v==='number' && isFinite(x.v) && typeof x.t==='number' && x.t>=van; });
  if(p.length<2) return null;
  const a=p[0], b=p[p.length-1], dt=(b.t-a.t)/1000;
  if(dt*1000<VERMOGEN.LAAD_MIN_MS) return null;
  return Math.round((b.v-a.v)/dt*10)/10;
}
/* Het EV-aandeel van deze rit: welk deel van de RIJtijd de motor uit stond.
   Stilstaan telt niet mee — een hybride voor het stoplicht staat altijd op
   de accu, en dat is geen elektrisch rijden. `st` = {evMs, rijMs, t}. */
const AANDEEL_MIN_MS = 30000;   // korter gereden: nog geen uitspraak
function aandeelBij(st, toestand, nu){
  const uit={ evMs:(st&&st.evMs)||0, rijMs:(st&&st.rijMs)||0, t:nu };
  const dt=(st && typeof st.t==='number') ? Math.max(0, Math.min(5000, nu-st.t)) : 0;
  if(toestand==='ACCU_RIJDT'){ uit.evMs+=dt; uit.rijMs+=dt; }
  else if(toestand==='DRAAIT_RIJDT') uit.rijMs+=dt;
  return uit;
}
function aandeelUit(st){ return (st && st.rijMs>=AANDEEL_MIN_MS) ? Math.round(st.evMs/st.rijMs*100) : null; }
/* Het elektrische bereik, geleerd op deze rit: hoeveel km de auto op de accu
   rijdt per procent dat 015B zakt. Er is geen OBD-PID voor de accu-inhoud
   of het verbruik in kWh/km, dus meten is de enige eerlijke weg. Pas na
   ACCU_MIN_PCT daling en ACCU_MIN_KM afstand is het een getal.
   `leer` = {km, pct, soc, t}. */
const ACCU_MIN_PCT = 2, ACCU_MIN_KM = 0.5;
function accuLeerBij(leer, toestand, soc, kmh, nu){
  const uit={ km:(leer&&leer.km)||0, pct:(leer&&leer.pct)||0, soc:(typeof soc==='number' && isFinite(soc)) ? soc : (leer?leer.soc:null), t:nu };
  const dt=(leer && typeof leer.t==='number') ? Math.max(0, Math.min(5000, nu-leer.t)) : 0;
  if(toestand==='ACCU_RIJDT' && typeof kmh==='number' && isFinite(kmh) && kmh>0){
    uit.km+=kmh*dt/3600000;
    if(leer && typeof leer.soc==='number' && typeof soc==='number' && soc<leer.soc) uit.pct+=leer.soc-soc;
  }
  return uit;
}
function elektrischBereik(leer, soc){
  if(!leer || !(leer.pct>=ACCU_MIN_PCT) || !(leer.km>=ACCU_MIN_KM) || typeof soc!=='number' || !isFinite(soc)) return null;
  return Math.max(0, soc*leer.km/leer.pct);
}
/* Brandstof plus accu, in km. Eén van beide mag ontbreken; allebei weg is null. */
function bereikUit(brandstofKm, elektrischKm){
  const b=(typeof brandstofKm==='number' && isFinite(brandstofKm)) ? Math.max(0, brandstofKm) : null;
  const e=(typeof elektrischKm==='number' && isFinite(elektrischKm)) ? Math.max(0, elektrischKm) : null;
  if(b===null && e===null) return null;
  return { totaal:Math.round((b||0)+(e||0)), brandstof:b===null?null:Math.round(b), elektrisch:e===null?null:Math.round(e) };
}

/* Het oordeel van een plekje: 'ok', 'koud', 'warn', 'danger' of 'geen'.
   Koelwater leest zijn grenzen uit de PID-definitie (wH/dH), de rest staat
   hierboven met de reden erbij. */
function plekOordeel(rol, v, def, rpm){
  const n=Number(v);
  if(v===null || v===undefined || v==='' || !isFinite(n)) return 'geen';
  if(rol==='koel'){
    if(def && typeof def.dH==='number' && n>=def.dH) return 'danger';
    if(def && typeof def.wH==='number' && n>=def.wH) return 'warn';
    return n<KOEL_KOUD ? 'koud' : 'ok';
  }
  if(rol==='accu'){
    if(n<ACCU_LAAG || n>ACCU_HOOG) return 'danger';
    const r=Number(rpm);
    // Eén grens voor de laadspanning (PLKenmerk.laadspanning, #532): de
    // gevraagde spanning als de auto die geeft, 13,2 V alleen bij een gewone
    // dynamo. Niet te beoordelen is hier geen oranje.
    if(isFinite(r) && r>MOTOR_DRAAIT && window.PLKenmerk){
      let lo=null;
      try{ lo=PLKenmerk.laadLive(n, r); }catch(e){ console.warn('PLVisueel: laadoordeel', e); }
      if(lo) return (lo.niveau==='fout' || lo.niveau==='letop') ? 'warn' : 'ok';
    }
    if(isFinite(r) && r>MOTOR_DRAAIT && n<ACCU_LAADT) return 'warn';
    return 'ok';
  }
  if(rol==='tank') return n<TANK_RESERVE ? 'warn' : 'ok';
  return 'ok';
}

// ── DE WIJZERPLAAT: één keer, uit G ────────────────────────────────
function lijn(r0,r1,a,cls){
  const p=P(r0,a), q=P(r1,a);
  return '<line class="'+cls+'" x1="'+f2(p[0])+'" y1="'+f2(p[1])+'" x2="'+f2(q[0])+'" y2="'+f2(q[1])+'"/>';
}
function tekstEl(id, cls, x, y, fs, inhoud, links){
  return '<text'+(id?' id="'+id+'"':'')+' class="'+cls+'" x="'+x+'" y="'+y+'" style="font-size:'+fs+'px'+(links?';text-anchor:start':'')+'">'+inhoud+'</text>';
}
function icoonVak(id, x, y, s){
  return '<svg id="'+id+'" class="vis-icoon" x="'+(x-s/2)+'" y="'+(y-s/2)+'" width="'+s+'" height="'+s+'" viewBox="0 0 24 24"></svg>';
}
function streepjes(wH, max){
  let s='';
  for(let v=0; v<=max; v+=500){
    const a=G.A0+(G.A1-G.A0)*v/max, groot=(v%1000===0);
    const cls='vis-streep'+(groot?' groot':'')+(wH && v>=wH?' rood':'');
    s+=lijn(groot?G.R_STREEP_GROOT:G.R_STREEP_KLEIN, G.R_STREEP_UIT, a, cls);
    if(groot){
      const p=P(G.R_CIJFER,a);
      s+=tekstEl('', 'vis-cijfer'+(wH && v>=wH?' rood':''), f2(p[0]), f2(p[1]), G.FS_CIJFER, String(v/1000));
    }
  }
  return s;
}
/* Het PidLane-embleem voor het midden van de meter. Het echte logo
   (index.html, #plIntro) is een tegel van 512 met twee gloedfilters en een
   donkere achtergrond: op 56 px breed worden de filters vlekken en is de
   tegel een zwart blok op de plaat. Hier alleen de lijnen — ballon, hartslag,
   het begin van de weg en de vonk — uitgesneden op wat er getekend wordt
   (x 88…474, y 44…336) en met lijnen die dik genoeg blijven. De hartslag en de
   weg volgen het thema; de ballon en de vonk houden hun merkkleur. */
const LOGO_VB = [88, 44, 386, 292];
function embleem(){
  const b=G.LOGO_B, h=b*LOGO_VB[3]/LOGO_VB[2];
  return '<svg class="vis-logo" x="'+f2(G.C-b/2)+'" y="'+f2(G.Y_LOGO-h/2)+'" width="'+b+'" height="'+f2(h)+'" viewBox="'+LOGO_VB.join(' ')+'" aria-hidden="true">'+
    '<defs><linearGradient id="visLogoGr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00FF88"/><stop offset="1" stop-color="#00D4FF"/></linearGradient>'+
    '<linearGradient id="visLogoSp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9D8CFF"/><stop offset="1" stop-color="#00D4FF"/></linearGradient></defs>'+
    '<path class="vis-logo-weg" d="M198 314L183 336M314 314L329 336M256 312V322M256 331V336"/>'+
    '<path d="M256 294H170C126 294 100 268 100 226V154C100 112 126 86 170 86H342C386 86 412 112 412 154V226C412 268 386 294 342 294H296Z" fill="none" stroke="url(#visLogoGr)" stroke-width="22" stroke-linejoin="round"/>'+
    '<path class="vis-logo-puls" d="M138 190H192L212 148L244 236L272 164L290 190H372"/>'+
    '<path d="M404 52C409 79 417 88 446 96C417 104 409 113 404 140C399 113 391 104 362 96C391 88 399 79 404 52Z" fill="url(#visLogoSp)"/>'+
    '</svg>';
}
/* Een boog onderin (08-10-2026): spoor, vulling, icoon en waarde. De
   vulling is hetzelfde trucje als de toerenboog — een vast pad met
   pathLength=100 dat via stroke-dasharray gevuld wordt — dus hij kan nooit
   langer worden dan zijn spoor. Het brede doorzichtige pad eronder is het
   tikvlak: een boog van zes pixels raak je niet met een duim. */
function plekBoog(rol){
  const h=boogHoeken(rol), m=(h[0]+h[1])/2, p=P(G.R_PLEK, m);
  return '<g id="visp-'+rol+'" class="vis-plek vis-boog '+rol+' geen" data-plek="'+rol+'">'+
    '<path class="vis-tik" d="'+boogPad(G.R_BOOG-14,h[0],h[1])+'" stroke-width="44"/>'+
    '<path class="vis-spoor" d="'+boogPad(G.R_BOOG,h[0],h[1])+'" stroke-width="'+G.B_BOOG+'"/>'+
    '<path id="viss-'+rol+'" class="vis-vul" pathLength="100" stroke-dasharray="0 200" d="'+boogPad(G.R_BOOG,h[0],h[1])+'" stroke-width="'+G.B_BOOG+'"/>'+
    icoonVak('visi-'+rol, f2(p[0]), f2(p[1]+G.DY_ICOON_PLEK), G.ICOON_PLEK)+
    tekstEl('visn-'+rol, 'vis-plek-naam', f2(p[0]), f2(p[1]+G.DY_ICOON_PLEK), G.FS_EENHEID, '')+
    tekstEl('visv-'+rol, 'vis-klein', f2(p[0]), f2(p[1]), G.FS_PLEK, '—')+'</g>';
}
// Het getal onder de snelheid, met de eenheid eronder.
function plekMidden(){
  return '<g id="visp-midden" class="vis-plek vis-getal midden geen" data-plek="midden">'+
    '<rect class="vis-tik" x="'+(G.C-40)+'" y="'+(G.Y_MID-18)+'" width="80" height="'+(G.Y_MID_EENHEID-G.Y_MID+28)+'"/>'+
    tekstEl('visv-midden', 'vis-mid', G.C, G.Y_MID, G.FS_MID, '—')+
    tekstEl('vise-midden', 'vis-eenheid', G.C, G.Y_MID_EENHEID, G.FS_EENHEID, '')+'</g>';
}
// De versnelling als tekst: N, R of het getal; '' = onbekend (embleem).
function gearTekst(g){
  if(g===null || g===undefined || !isFinite(Number(g))) return '';
  return g===0 ? 'N' : g===-1 ? 'R' : String(g);
}
/* Het embleem alleen als er geen versnellingsindicator is of hij uit staat
   (27-10-2026). Staat hij aan en weet hij het nog niet, dan blijft het vak
   leeg: een logo dat verschijnt en verdwijnt leest als een melding. */
function logoZien(t, gear){
  if(t) return false;
  return !gear || !!gear.uit;
}
function gearBij(){
  let g=null;
  // toonbaar() en niet waarde() (30-09-2026): op de meter liever het embleem
  // dan een versnelling die nog niet zeker is.
  try{ g=(window.PLGear && typeof window.PLGear.toonbaar==='function') ? window.PLGear.toonbaar() : null; }
  catch(x){ console.warn('PLVisueel: PLGear.toonbaar() mislukt', x); }
  const t=gearTekst(g), lg=el('visg-logo');
  zetTekst('vis-gear', t);
  zetTekst('vpf-kl-gear', t || '—');   // Klassiek: de versnelling in de ring (22-11-2026)
  if(lg) lg.style.display = logoZien(t, window.PLGear) ? '' : 'none';
}
/* ── Schakeladvies op de meter (14-11-2026) ────────────────────────
   Uit het gebruik: "toch Schakeladvies mooi verwerken in weergave, wel aan of
   uit te zetten", met het schakelbalkje van Hyperlane als voorbeeld. Dus
   dezelfde rekensom (PLHyperlane.schakelDoel, leds, pijlOp — één bron): de
   lampjes lopen naar het ecopunt van CA11, bij zware belasting naar 90% van
   de rode streep; op het punt knipperen ze en staat er ▲ naast de
   versnelling. Niet bij de vermogensnaald: daar is geen toerental.
   Aan of uit: Mijn voorkeuren → Schakeladvies op de meter, of tik op de
   versnelling. Standaard aan; pl_vis_schakel = '0' is uit. */
const SCHAKEL_SLEUTEL = 'pl_vis_schakel';
function schakelTekening(){
  let s='<g id="vis-leds" class="vis-leds" aria-hidden="true">';
  const x0=G.C-G.DX_LED*(G.N_LEDS-1)/2;
  for(let i=0;i<G.N_LEDS;i++) s+='<circle cx="'+f2(x0+i*G.DX_LED)+'" cy="'+G.Y_LEDS+'" r="'+G.R_LED+'"/>';
  s+='</g>';
  s+=tekstEl('vis-pijl', 'vis-pijl', G.X_PIJL, G.Y_LOGO, G.FS_PIJL, '▲');
  // Het tikvlak over de versnelling: schakeladvies aan of uit.
  s+='<rect id="vis-gear-tik" class="vis-tik" x="'+(G.C-34)+'" y="'+(G.Y_LEDS-10)+'" width="68" height="'+(G.Y_LOGO+G.FS_GEAR*0.6-G.Y_LEDS+10)+'" onclick="PLVisueel.wisselSchakel()"><title>Schakeladvies aan of uit</title></rect>';
  return s;
}
function schakelAan(){
  try{ return localStorage.getItem(SCHAKEL_SLEUTEL)!=='0'; }
  catch(e){ console.warn('PLVisueel: schakeladvies-keuze niet te lezen — staat aan', e); return true; }
}
function schakelMenu(){
  try{ const k=el('kbSchakelAdvies'); if(k) k.setAttribute('aria-checked', schakelAan() ? 'true' : 'false'); }
  catch(e){ console.warn('PLVisueel: menuschakelaar schakeladvies niet bijgewerkt', e); }
}
function wisselSchakel(aan){
  const nu=(typeof aan==='boolean') ? aan : !schakelAan();
  try{ if(nu) localStorage.removeItem(SCHAKEL_SLEUTEL); else localStorage.setItem(SCHAKEL_SLEUTEL, '0'); }
  catch(e){ console.warn('PLVisueel: schakeladvies-keuze niet bewaard', e); }
  schakelMenu();
  schakelBij();
  try{ if(typeof showToast==='function') showToast('Schakeladvies '+(nu ? 'aan' : 'uit'), 1200); }
  catch(e){ console.warn('PLVisueel: melding schakeladvies', e); }
  return nu;
}
/* Waar staan de lampjes nu? Puur: toeren, het schakelpunt (of null) en of
   het de hoogste versnelling is. Geeft {aan, max, pijl} of null (uit). */
function schakelStand(aanGezet, toeren, punt, top){
  const H=window.PLHyperlane;
  if(!aanGezet || !H || typeof H.leds!=='function') return null;
  const l=H.leds(toeren, punt, G.N_LEDS);
  return { aan:l.aan, max:l.max, pijl:H.pijlOp(toeren, punt, top) };
}
function schakelBij(){
  const ind=_staat.ind, g=el('vis-leds'), pe=el('vis-pijl');
  if(!g || !ind) return;
  const H=window.PLHyperlane;
  let punt=null, top=false, toeren=null;
  if(H && typeof H.schakelLees==='function' && ind.naald){
    try{
      const sl=H.schakelLees(), rood=ind.schaal && ind.schaal.rood;
      punt=H.schakelDoel(rood, sl.eco, H.belastingHoog());
      top=sl.top;
      toeren=(typeof pidVals!=='undefined' && pidVals) ? pidVals[ind.naald] : null;
      if(toeren===undefined || isOud(ind.naald, Date.now())) toeren=null;
    }catch(e){ console.warn('PLVisueel: schakelpunt niet te lezen', e); }
  }
  const st=schakelStand(schakelAan(), toeren, punt, top);
  g.style.display=st ? '' : 'none';
  if(pe) pe.classList.toggle('aan', !!(st && st.pijl));
  if(!st) return;
  const ls=g.children;
  for(let i=0;i<ls.length;i++){
    const c=st.max ? 'max' : (i<st.aan ? (i<4 ? 'g' : i<7 ? 'a' : 'r') : '');
    if(ls[i].getAttribute('class')!==c) ls[i].setAttribute('class', c);
  }
}
/* De plaat van de vermogensnaald: dezelfde boog en dezelfde straal als de
   toerenplaat, alleen met een nulpunt. Links de laadzone in groen, rechts
   streepjes per 10% vraag met cijfers op 0, 50 en 100. Twee vulbogen vanaf
   nul, net als vacuüm en laaddruk op de onderboog. */
function vermogenPlaat(){
  const N=VERMOGEN.NUL, a0=hoekVermogen(N);
  let s='<path class="vis-zone laad" d="'+boogPad(G.R_BOOG,G.A0,a0)+'" stroke-width="'+G.B_BOOG+'"/>';
  s+='<path id="vis-laadboog" class="vis-vul laad" pathLength="100" stroke-dasharray="0 200" d="'+boogPad(G.R_BOOG,a0,G.A0)+'" stroke-width="'+G.B_BOOG+'"/>';
  s+='<path id="vis-vraagboog" class="vis-vul" pathLength="100" stroke-dasharray="0 200" d="'+boogPad(G.R_BOOG,a0,G.A1)+'" stroke-width="'+G.B_BOOG+'"/>';
  for(let v=0; v<=100; v+=10){
    const a=hoekVermogen(N+(100-N)*v/100), groot=(v%50===0);
    s+=lijn(groot?G.R_STREEP_GROOT:G.R_STREEP_KLEIN, G.R_STREEP_UIT, a, 'vis-streep'+(groot?' groot':''));
    if(groot){ const p=P(G.R_CIJFER,a); s+=tekstEl('', 'vis-cijfer', f2(p[0]), f2(p[1]), G.FS_CIJFER, String(v)); }
  }
  // De laadzone: een half en een heel streepje, en het woord in de zone.
  [50,100].forEach(function(v){ s+=lijn(v===100?G.R_STREEP_GROOT:G.R_STREEP_KLEIN, G.R_STREEP_UIT, hoekVermogen(N-N*v/100), 'vis-streep laad'+(v===100?' groot':'')); });
  const pl=P(G.R_CIJFER, hoekVermogen(N/2));
  s+=tekstEl('', 'vis-cijfer laad', f2(pl[0]), f2(pl[1]), G.FS_EENHEID, '⚡');
  return s;
}
function wijzerplaat(wH, max, soort){
  const C=G.C, M=(max>0?max:G.RPM_MAX);
  let s='';
  s+='<circle class="vis-plaat" cx="'+C+'" cy="'+C+'" r="'+G.R_RING+'"/>';
  s+='<path class="vis-spoor" d="'+boogPad(G.R_BOOG,G.A0,G.A1)+'" stroke-width="'+G.B_BOOG+'"/>';
  if(soort==='vermogen'){
    s+=vermogenPlaat();
  } else {
    // Toeren: zone vanaf de waarschuwingsgrens, vulling, streepjes.
    if(wH && wH<M)
      s+='<path class="vis-zone" d="'+boogPad(G.R_BOOG,G.A0+(G.A1-G.A0)*wH/M,G.A1)+'" stroke-width="'+G.B_BOOG+'"/>';
    s+='<path id="vis-toerenboog" class="vis-vul" pathLength="100" stroke-dasharray="0 200" d="'+boogPad(G.R_BOOG,G.A0,G.A1)+'" stroke-width="'+G.B_BOOG+'"/>';
    s+=streepjes(wH, M);
  }
  s+='<g id="visg-logo">'+embleem()+'</g>';
  s+=tekstEl('vis-gear', 'vis-gear', C, G.Y_LOGO, G.FS_GEAR, '');
  if(soort!=='vermogen') s+=schakelTekening();
  // De twee bogen onderin (08-10-2026).
  s+=plekBoog('links')+plekBoog('rechts');
  // Midden: de snelheid.
  s+=tekstEl('vis-snel', 'vis-snel', C, G.Y_SNEL, G.FS_SNEL, '—');
  s+=tekstEl('', 'vis-eenheid', C, G.Y_KMH, G.FS_EENHEID, 'km/h');
  // Het getal eronder.
  s+=plekMidden();
  // Sleepwijzer en naald: één vorm op twaalf uur, gedraaid om het midden.
  const pk0=P(G.R_PIEK_IN,0), pkL=P(G.R_PIEK_UIT,-2.2), pkR=P(G.R_PIEK_UIT,2.2);
  s+='<g id="vis-piek" class="vis-piek" style="display:none;transform:rotate('+G.A0+'deg)">'+
       '<path d="M'+f2(pkL[0])+' '+f2(pkL[1])+'L'+f2(pkR[0])+' '+f2(pkR[1])+'L'+f2(pk0[0])+' '+f2(pk0[1])+'Z"/></g>';
  const rust=(soort==='vermogen') ? hoekVermogen(VERMOGEN.NUL) : G.A0;
  s+='<g id="visg-naald" class="vis-slot leeg"><g id="vis-naald" class="vis-naald" style="transform:rotate('+f2(rust)+'deg)">'+
       '<line x1="'+C+'" y1="'+(C+G.NAALD_STAART)+'" x2="'+C+'" y2="'+(C-G.NAALD)+'"/></g></g>';
  s+='<circle class="vis-naaf" cx="'+C+'" cy="'+C+'" r="'+G.R_NAAF+'"/>';
  return s;
}

// ── DE INDELING ───────────────────────────────────────────────────
function leegSessie(){
  return { sinds:Date.now(), openMs:0, rijdendMs:0, trekMs:0, maxTrend:null, alarmen:0, tempo:{}, turbo:false,
           traag:[], constant:{ n:0, som:0, kmhSom:0 }, herbouwReden:{} };
}
let _sessie = leegSessie(), _sessieT = 0, _snelheden = [], _laatsteAlarm = 0;
const _staat = { aan:false, start:0, traag:new Set(), turboVast:false, handtekening:'', gebruik:new Set(), ind:null, timer:null,
                 meldSleutel:'', lampSleutel:'', rijdtSinds:0, laatsteTik:0, pauze:null, gebouwd:false, selectie:'', profiel:'basis',
                 vraagLeer:{ min:null, max:null }, aandeel:null, accuLeer:null, beeld:null };

// ── DE VIJF WEERGAVEN (02-10-2026) ────────────────────────────────
// Basis is de meter hieronder; temperatuur, emissie, verbruik en motor zijn
// eigen tekeningen uit pidlane-visprofiel.js. Het kader (lampjes, meldingen,
// trekstrook) blijft bij elk profiel hetzelfde. Vegen over het vak wisselt
// rond (veegRichting hieronder); de keuze wordt per toestel onthouden.
function PF(){ return window.PLVisProfiel || null; }
function profielNu(){ return (PF() && _staat.profiel && PF().geldig(_staat.profiel)) ? _staat.profiel : 'basis'; }
function profielKetens(){
  const p=profielNu();
  if(p==='basis'){ const k=basisKeuzes(); return PLEKKEN.map(function(x){ return plekKeten(x, k); }); }
  return PF() ? PF().ketens(p, leesMotor(), profielOpts()) : [];
}
/* De reserve van een profiel (28-10-2026): welke sensor elke lege plek zou
   krijgen als alles wat de auto heeft ook aanstond, elk als eigen keten. Een
   gedeelde reserve achter elke plek is daar niet genoeg voor: de eerste plek
   zet 0167 aan, en dan telt de keten van de tweede ook als vervuld. */
function reserveKetens(heeft, verborgen){
  const p=profielNu();
  if(p==='basis' || !PF()) return [];
  let ind=null;
  try{ ind=PF().indeling(p, function(q){ return heeft.has(q) && !verborgen.has(q); }, leesMotor(), profielOpts()); }
  catch(e){ console.warn('PLVisueel: reserve van het profiel niet te bepalen', e); return []; }
  if(!ind || !ind.vervang) return [];
  return Object.keys(ind.vervang).filter(function(r){ return ind.vervang[r].reserve && ind.plekken[r]; }).map(function(r){ return [ind.plekken[r]]; });
}
/* Wat het profiel nodig heeft om een plek zelf in te vullen (06-10-2026): de
   keuzes van dit toestel en de keuzelijst (naam, eenheid, schaal). */
function profielOpts(){
  let defs=[];
  try{ defs=(typeof discoveredPIDDefs!=='undefined' && discoveredPIDDefs) ? discoveredPIDDefs.map(function(d){ return { pid:d.pid, name:d.name, unit:d.unit, min:d.min, max:d.max }; }) : []; }
  catch(e){ console.warn('PLVisueel: keuzelijst onleesbaar voor het profiel', e); }
  let w={};
  try{ w=(window.PLToon && typeof PLToon.weergaven==='function') ? PLToon.weergaven() : {}; }
  catch(e){ console.warn('PLVisueel: eigen weergaven onleesbaar voor het profiel', e); }
  return { keuze:PF() ? PF().keuzes() : {}, defs:defs, weergave:w, ruim:busRuim() };
}
/* Kan de bus het makkelijk aan? (01-11-2026) PLLoad 'snel' = vol tempo en
   minder dan de helft bezet. Dan zet Hyperlane de plekken van álle standen
   aan; op een trage adapter alleen die van de gekozen stand. */
function busRuim(){
  try{ return !!(window.PLLoad && typeof PLLoad.staat==='function' && PLLoad.staat().code==='snel'); }
  catch(e){ console.warn('PLVisueel: busbelasting onleesbaar — alleen de stand van nu', e); return false; }
}

/* ── EEN PLEK ZELF KIEZEN (06-10-2026) ───────────────────────────
   Tik op een plek van een profiel: een lijst met "Automatisch" en de
   sensoren van deze auto, die met dezelfde eenheid bovenaan. De telemetrie
   doet niet mee: die plekken zijn de telefoon, niet de auto. */
function kandidaten(eenheid){
  const lijst=kiesbaar();
  const temp=/°/.test(String(eenheid||''));
  const zelfde=function(d){ const u=String(d.unit||''); return temp ? /°/.test(u) : (u && u===eenheid); };
  return lijst.filter(zelfde).concat(lijst.filter(function(d){ return !zelfde(d); }));
}
/* De sensoren voor een plek van de Basismeter (08-10-2026): een boog krijgt
   alleen wat een schaal heeft, een getal alleen wat een getal is. Wat de
   meter al toont (toerental, snelheid) staat er niet tussen. */
function kandidatenPlek(soort){
  return kiesbaar().filter(function(d){
    const def=defVan(d.pid) || d;
    return soort==='boog' ? !!boogSchaal(d.pid, def) : getalKan(d.pid, def);
  });
}
/* Eigen sensoren die op een boog zouden kunnen maar geen schaal hebben (#472):
   een getal zonder min en max. Ze vallen terecht af — een boog weet dan niet
   waar hij vol is — maar de klant moet zien waaróm, anders lijkt de sensor kwijt. */
function zonderSchaal(lijst, alle){
  return (lijst||[]).filter(function(d){
    const def=defVan(d.pid) || d;
    return (alle || !!(def && def.eigen)) && getalKan(d.pid, def) && !boogSchaal(d.pid, def);
  });
}
// Wat er in de keuzelijst van een plek mag: niet verborgen, geen telefoon.
function kiesbaar(){
  let lijst=[];
  try{ lijst=(typeof discoveredPIDDefs!=='undefined' && discoveredPIDDefs) ? discoveredPIDDefs.slice() : []; }
  catch(e){ console.warn('PLVisueel: keuzelijst onleesbaar', e); }
  lijst=lijst.filter(function(d){
    try{
      if(typeof hiddenPIDs!=='undefined' && hiddenPIDs && hiddenPIDs.has(d.pid)) return false;
      if(typeof plIsTelemetrie==='function' && plIsTelemetrie(d.pid)) return false;
      if(typeof pidGate==='function' && !pidGate(d.pid,'kiesbaar',{})) return false;
    }catch(e){ console.warn('PLVisueel: kandidaat '+d.pid+' niet te beoordelen', e); return false; }
    return true;
  });
  return lijst;
}
// Wat "Automatisch" op een plek van de Basismeter betekent, in woorden.
const PLEK_AUTO = { links:'koelwater', rechts:'het brandstofpeil', midden:'het verbruik van dit moment',
                    vak:'het bereik met deze tank, en zonder tankinhoud de rit' };
function kiesPlek(rol){
  const P=PF(), pr=profielNu(); if(!P || pr==='telemetrie') return;
  const nu=(P.keuzes()[pr+'/'+rol])||'';
  if(pr==='basis'){
    const x=PLEKKEN.filter(function(q){ return q.rol===rol; })[0]; if(!x) return;
    toonKeuze(pr, rol, x.naam, 'Kies wat hier staat. '+(x.soort==='boog'
        ? 'Op een boog passen alleen sensoren met een vaste schaal.' : 'Hier passen sensoren met een getal.')+
      ' Automatisch is '+PLEK_AUTO[rol]+'.', nu, kandidatenPlek(x.soort), x.soort==='boog' ? zonderSchaal(kiesbaar(), true) : []);
    return;
  }
  const z=P.voorInd(pr, _staat.ind && _staat.ind.profiel);
  const x=z && z.plekken ? z.plekken.filter(function(q){ return q.rol===rol; })[0] : null; if(!x) return;
  const basis=P.zoek(pr).plekken.filter(function(q){ return q.rol===rol; })[0] || x;
  toonKeuze(pr, rol, basis.naam, 'Kies welke sensor op deze plek staat. Automatisch neemt de vaste sensor, of een eigen sensor met dezelfde naam.',
    nu, kandidaten(basis.eenheid));
}
/* Het keuzevel: "Automatisch" en de kandidaten. Een keuze gaat naar
   pl_vis_keuze (PLVisProfiel.zetKeuze) en de meter wordt opnieuw opgebouwd. */
function toonKeuze(pr, rol, titel, uitleg, nu, lijst, afval){
  const P=PF();
  let ov=el('plVisKies');
  if(!ov){
    ov=document.createElement('div'); ov.id='plVisKies';
    ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-labelledby','plVisKiesTtl');
    ov.addEventListener('click', function(e){ if(e.target===ov) ov.style.display='none'; });
    document.body.appendChild(ov);
  }
  const rij=function(pid, naam, sub){
    const b='<button type="button" class="vk-rij'+(nu===pid?' aan':'')+'" data-pid="'+esc(pid)+'">'+
      '<span>'+esc(naam)+'</span><small>'+esc(sub||'')+'</small></button>';
    // Naast elke sensor: zijn weergave (eenheid, factor, schaal), 29-10-2026.
    return !pid ? b : '<div class="vk-rijw">'+b+'<button type="button" class="vk-w'+(eigenW(pid)?' aan':'')+'" data-w="'+esc(pid)+'" aria-label="Weergave van '+esc(naam)+'">⚙</button></div>';
  };
  const eenh=function(d){ const w=eigenW(d.pid); return (w && w.eenheid) || d.unit || ''; };
  ov.innerHTML='<div class="vk-vel"><div class="vk-kop"><h2 id="plVisKiesTtl">'+esc(titel)+'</h2>'+
    '<button type="button" class="vk-sluit" aria-label="Sluiten" onclick="document.getElementById(\'plVisKies\').style.display=\'none\'">✕</button></div>'+
    '<p class="vk-uitleg">'+esc(uitleg)+'</p>'+
    rij('', 'Automatisch', nu ? '' : 'nu gekozen')+
    lijst.map(function(d){ return rij(d.pid, d.name, eenh(d)+' · '+d.pid); }).join('')+
    ((afval||[]).length ? '<p class="vk-afval" id="plVisAfval">Niet op een boog, want zonder schaal. Tik op een sensor om zelf een minimum en maximum in te vullen:</p>'+
      afval.map(function(d){ return '<button type="button" class="vk-rij vk-zonder" data-w="'+esc(d.pid)+'"><span>'+esc(d.name||d.pid)+'</span><small>'+esc(eenh(d))+' · ⚙</small></button>'; }).join('') : '')+'</div>';
  ov.querySelectorAll('[data-w]').forEach(function(b){
    b.onclick=function(){ toonWeergave(pr, rol, b.getAttribute('data-w'), function(){ toonKeuze(pr, rol, titel, uitleg, nu, lijst, afval); }); };
  });
  ov.querySelectorAll('.vk-rij[data-pid]').forEach(function(b){
    b.onclick=function(){
      P.zetKeuze(pr, rol, b.getAttribute('data-pid'));
      ov.style.display='none';
      herbouwKeuze();
    };
  });
  ov.style.display='flex';
}
function herbouwKeuze(){
  const g=el('gGrid');
  if(g && typeof pidViewMode!=='undefined' && pidViewMode==='visueel') bouw(g, 'keuze');
}
/* De weergave van één sensor (29-10-2026): eenheid, factor, schaal en
   decimalen, in PLToon (pl_weergave). Bewaren zet hem ook meteen op deze
   plek. Alleen wat het scherm toont rekent ermee; de meting, de
   waarschuwingen en de opname blijven in de eenheid van de app. */
function toonWeergave(pr, rol, pid, terug){
  const P=PF(), ov=el('plVisKies'); if(!P || !ov || !window.PLToon) return;
  const d=defVan(pid) || {}, w=eigenW(pid) || {}, naam=d.name || pid, u=d.unit || '';
  const g=function(v){ return (typeof v==='number') ? String(v).replace('.', ',') : ''; };
  const veld=function(id, label, waarde, plek, hint){
    return '<label class="vk-veld" for="'+id+'"><span>'+esc(label)+'</span>'+
      '<input id="'+id+'" type="text" inputmode="'+(id==='vkwE' ? 'text' : 'decimal')+'" value="'+esc(waarde)+'" placeholder="'+esc(plek)+'" autocomplete="off">'+
      (hint ? '<small>'+esc(hint)+'</small>' : '')+'</label>';
  };
  ov.innerHTML='<div class="vk-vel"><div class="vk-kop"><h2 id="plVisKiesTtl">'+esc(naam)+'</h2>'+
    '<button type="button" class="vk-sluit" aria-label="Terug" id="vkwTerug">←</button></div>'+
    '<p class="vk-uitleg">Hoe deze sensor ('+esc(pid)+') op elke plek van Visueel staat. De meting zelf, de waarschuwingen en de opname blijven in '+esc(u || 'de eenheid van de app')+'.</p>'+
    veld('vkwE', 'Eenheid', w.eenheid || '', u || 'eenheid')+
    veld('vkwF', 'Vermenigvuldig met', g(w.factor), '1', u==='kPa' ? 'kPa naar bar: 0,01 · naar psi: 0,145' : 'bijvoorbeeld 0,01 om door 100 te delen')+
    '<div class="vk-twee">'+veld('vkwMin', 'Minimum', g(w.min), g(typeof d.min==='number' && Math.abs(d.min)<1e6 ? d.min : null))+
      veld('vkwMax', 'Maximum', g(w.max), g(typeof d.max==='number' && Math.abs(d.max)<1e6 ? d.max : null), 'in de eenheid hierboven')+'</div>'+
    veld('vkwD', 'Decimalen', g(w.dec), '0–3')+
    '<p class="vk-afval" id="vkwFout" role="alert"></p>'+
    '<button type="button" class="vk-rij aan" id="vkwBewaar"><span>Bewaar en zet op deze plek</span></button>'+
    '<button type="button" class="vk-rij" id="vkwStandaard"><span>Standaardweergave</span><small>wist wat hier staat</small></button></div>';
  const v=function(id){ const e=el(id); return e ? e.value : ''; };
  el('vkwTerug').onclick=function(){ if(terug) terug(); else ov.style.display='none'; };
  el('vkwBewaar').onclick=function(){
    const r={ eenheid:v('vkwE'), factor:v('vkwF'), min:v('vkwMin'), max:v('vkwMax'), dec:v('vkwD') };
    const lo=PLToon.invoer(r.min), hi=PLToon.invoer(r.max);
    // Een half ingevulde schaal stil weggooien leest als "het werkt niet".
    if((lo===null)!==(hi===null) || (lo!==null && !(hi>lo))){ el('vkwFout').textContent='Vul een minimum én een maximum in, en het maximum groter dan het minimum.'; return; }
    PLToon.zetEigen(pid, r);
    P.zetKeuze(pr, rol, pid);
    ov.style.display='none';
    herbouwKeuze();
  };
  el('vkwStandaard').onclick=function(){
    PLToon.zetEigen(pid, null);
    ov.style.display='none';
    herbouwKeuze();
  };
}
/* Vegen wisselt de weergave (15-10-2026): de keuzestrook met stipjes en
   "Volgende" is weg, op verzoek uit het gebruik. veegRichting() is los zodat
   test-visveeg.js hem kan toetsen: alleen een duidelijk horizontale beweging
   telt, anders zou elke scroll die een beetje schuin gaat de weergave wisselen.
   Naar links vegen = volgende (+1), naar rechts = vorige (-1), anders 0. */
const VEEG_MIN=50;
function veegRichting(dx, dy){
  if(!isFinite(dx) || !isFinite(dy)) return 0;
  if(Math.abs(dx)<VEEG_MIN || Math.abs(dx)<1.5*Math.abs(dy)) return 0;
  return dx<0 ? 1 : -1;
}
/* Staat de themakeuze (🎨, .vt-strook van PLVisThema) open, dan veegt de duim
   door de thema's en niet door de weergaven: zolang die strook er is wisselt
   vegen niets. Ook een veeg die op de knoppen begint telt niet. */
function veegMag(doel, vis){
  if(vis && vis.querySelector && vis.querySelector('.vt-strook')) return false;
  if(doel && doel.closest && doel.closest('.vt-strook, .vt-knoppen')) return false;
  return true;
}
function veegAan(vis){
  if(!vis) return;
  sleepAan(vis, function(d){ return veegMag(d, vis); }, function(r){ wissel(r); geleerd('veeg'); });
  let x0=null, y0=0;
  vis.addEventListener('touchstart', function(e){
    const t=e.touches && e.touches[0];
    x0=(t && e.touches.length===1 && veegMag(e.target, vis)) ? t.clientX : null; y0=t ? t.clientY : 0;
  }, { passive:true });
  vis.addEventListener('touchend', function(e){
    if(x0===null) return;
    const t=e.changedTouches && e.changedTouches[0]; const begin=x0; x0=null;
    if(!t) return;
    const r=veegRichting(t.clientX-begin, t.clientY-y0);
    if(r && veegMag(e.target, vis)){ wissel(r); try{ if(window.PLWenk) PLWenk.geleerd('veeg'); }catch(err){ console.warn('PLVisueel: tip niet afgevinkt', err); } }
  }, { passive:true });
}
/* ── ZONDER AANRAAKSCHERM (29-12-2026) ──
   Een muis geeft geen touchstart: op een laptop viel er niets te wisselen.
   Slepen doet daar hetzelfde als vegen, en de pijltjestoetsen ook. Het
   vak wordt bij het loslaten opnieuw opgebouwd, dus de klik erna raakt geen
   getal meer. Slim (PLRond) gebruikt dezelfde twee. */
function sleepAan(bak, mag, doe){
  if(!bak) return;
  bak.addEventListener('dragstart', function(e){ e.preventDefault(); });
  bak.addEventListener('mousedown', function(e){
    if(e.button!==0 || !mag(e.target)) return;
    const x0=e.clientX, y0=e.clientY;
    document.addEventListener('mouseup', function(o){
      const r=veegRichting(o.clientX-x0, o.clientY-y0);
      if(!r) return;
      const s=window.getSelection && window.getSelection(); if(s) s.removeAllRanges();
      doe(r);
    }, { once:true });
  });
}
// Ligt dit vak echt bovenop? Achter een venster of op een ander scherm doen de
// pijltjes niets.
function vakBovenop(v){
  if(!v || !v.getClientRects().length) return false;
  const r=v.getBoundingClientRect(), x=(Math.max(r.left,0)+Math.min(r.right,innerWidth))/2, y=(Math.max(r.top,0)+Math.min(r.bottom,innerHeight))/2;
  const m=document.elementFromPoint(x, y);
  return !!m && v.contains(m);
}
function pijl(e){
  const r=e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0;
  if(!r || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  if(e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable], [role="slider"], [role="tablist"]')) return;
  const vis=document.querySelector('.vis'), rond=document.getElementById('rondDia');
  let tip='';
  if(vakBovenop(vis)){ if(!veegMag(null, vis)) return; wissel(r); tip='veeg'; }
  else if(window.PLRond && vakBovenop(rond)){ PLRond.stap(r); tip='rond'; }
  else return;
  e.preventDefault();
  geleerd(tip);
}
function geleerd(tip){ try{ if(window.PLWenk) PLWenk.geleerd(tip); }catch(err){ console.warn('PLVisueel: tip niet afgevinkt', err); } }
if(typeof document!=='undefined' && document.addEventListener) document.addEventListener('keydown', pijl);
function volgende(){ wissel(1); }
function wissel(stap){
  const P=PF(); if(!P) return;
  const motor=leesMotor(), rij=P.ronde(motor);
  _staat.profiel=stap<0 ? P.vorige(profielNu(), motor) : P.volgende(profielNu(), motor);
  P.bewaar(_staat.profiel);
  const g=el('gGrid');
  if(g && typeof pidViewMode!=='undefined' && pidViewMode==='visueel') bouw(g, 'profiel');
  // Zonder strook zegt niets meer welke weergave er nu staat: kort melden, met
  // het hoeveelste het is — zo zie je dat er meer zijn (27-12-2026).
  try{ if(typeof showToast==='function') showToast(P.voor(_staat.profiel, motor).naam+' · '+(rij.indexOf(_staat.profiel)+1)+' van '+rij.length, 1600); }
  catch(e){ console.warn('PLVisueel: weergavenaam niet gemeld', e); }
}

function bruikbaar(pid){
  try{
    if(typeof activePIDs==='undefined' || !activePIDs || !activePIDs.has(pid)) return false;
    if(typeof hiddenPIDs!=='undefined' && hiddenPIDs && hiddenPIDs.has(pid)) return false;
    if(window.PLSched && window.PLSched.dood(pid)) return false;
  }catch(e){ console.warn('PLVisueel: bruikbaarheid van '+pid+' niet te bepalen', e); return false; }
  return true;
}
function eerste(keten){ for(let i=0;i<keten.length;i++){ if(bruikbaar(keten[i])) return keten[i]; } return null; }

/* Is de turbo bewezen? Eén keer ja, altijd ja: de turbo verdwijnt niet
   halverwege de rit, en een tegel in de trekstrook die verschijnt en weer
   verdwijnt is erger dan een lege. */
function turboBewezen(){
  if(_staat.turboVast) return true;
  let t=false;
  try{ t=!!(window.PLGate && window.PLGate.stats().turbo); }
  catch(e){ console.warn('PLVisueel: PLGate.stats() onleesbaar', e); }
  if(t) _staat.turboVast=true;
  return t;
}
/* De keten van een plek van de Basismeter: de eigen keuze (pl_vis_keuze,
   "basis/<rol>") vooraan, dan de vaste keten. Een keuze die niet op deze plek
   past (een sensor zonder schaal op een boog) telt niet. */
function plekKeten(x, keuzes){
  const k=[], kz=keuzes && keuzes['basis/'+x.rol];
  if(kz){
    const def=defVan(kz);
    if(x.soort==='boog' ? boogSchaal(kz, def) : getalKan(kz, def)) k.push(kz);
  }
  x.keten.forEach(function(q){ if(k.indexOf(q)<0) k.push(q); });
  return k;
}
function basisKeuzes(){
  try{ return PF() ? PF().keuzes() : {}; }
  catch(e){ console.warn('PLVisueel: keuzes van de Basismeter onleesbaar — automatisch', e); return {}; }
}

// Mediaan van de tijd tussen twee metingen, alleen over metingen van ná het
// openen plus de aanloop. null = nog te weinig om iets te zeggen.
function gemetenTempo(pid, vanafMin){
  const h=(typeof pidHist!=='undefined' && pidHist) ? pidHist[pid] : null;
  if(!h || !h.length) return null;
  const vanaf=Math.max(_staat.start+VIS_AANLOOP_MS, vanafMin||0);
  const t=[];
  for(let i=0;i<h.length;i++){ if(h[i] && typeof h[i].t==='number' && h[i].t>=vanaf) t.push(h[i].t); }
  if(t.length<VIS_MIN_N) return null;
  const d=[];
  for(let i=1;i<t.length;i++) d.push(t[i]-t[i-1]);
  d.sort(function(a,b){ return a-b; });
  const m=d.length>>1;
  return d.length%2 ? d[m] : (d[m-1]+d[m])/2;
}
function rijdtNu(){
  const kmh=(typeof pidVals!=='undefined' && pidVals) ? pidVals['010D'] : undefined;
  return typeof kmh==='number' && kmh>=VIS_RIJDT_KMH;
}
/* Staat de meter in beeld? Niet op de achtergrond en niet in beeld-in-beeld:
   de meetdienst houdt dan de JavaScript wakker, dus er valt geen gat tussen
   twee tikken, maar de pollus vraagt minder en niemand kijkt naar de meter. */
function inBeeld(){
  try{
    if(typeof document==='undefined' || !document) return true;
    if(document.hidden) return false;
    return !(document.body && document.body.classList && document.body.classList.contains('pl-pip'));
  }catch(e){ console.warn('PLVisueel: zichtbaarheid onleesbaar — het tempo telt gewoon door', e); return true; }
}
/* Sinds wanneer telt het tempo (#338)? Opnieuw vanaf nu bij stilstand, na een
   gat tussen twee tikken (de app stond op de achtergrond of het scherm was
   uit: dan vriezen de timers en lijkt elke PID traag), en als een andere
   lezer de bus had (groepsproef, waakronde, Check mijn auto). */
function rijVenster(nu){
  let pauze=0;
  try{ pauze=(window.PLBus && typeof window.PLBus.pausedTotal==='function') ? window.PLBus.pausedTotal() : 0; }
  catch(e){ console.warn('PLVisueel: PLBus.pausedTotal onleesbaar — het rijvenster begint niet opnieuw na een buspauze', e); }
  const gat=_staat.laatsteTik>0 && nu-_staat.laatsteTik>3*VIS_TIK_MS;
  const bus=_staat.pauze!==null && pauze!==_staat.pauze;
  if(!rijdtNu() || !inBeeld()) _staat.rijdtSinds=0;
  else if(!_staat.rijdtSinds || gat || bus) _staat.rijdtSinds=nu;
  _staat.laatsteTik=nu; _staat.pauze=pauze;
}
function beoordeelTempo(pid){
  if(!pid || pid==='015C' || _staat.traag.has(pid)) return;
  if(!rijdtNu() || !inBeeld()) return;
  const t=gemetenTempo(pid, Math.max(_staat.rijdtSinds||0, Date.now()-VIS_VENSTER_MS));
  if(t!==null && t>VIS_TRAAG_MS) _staat.traag.add(pid);
}

/* De motorsoort uit de kentekendata. Onbekend is benzine: dat is de plaat
   die er stond voordat een diesel een eigen schaal kreeg. */
function leesMotor(){
  try{ return (typeof detectEngineType==='function') ? (detectEngineType() || 'benzine') : 'benzine'; }
  catch(e){ console.warn('PLVisueel: detectEngineType() mislukt', e); return 'benzine'; }
}
/* {max, rood} van de toerenschaal. rood is waar het oranje begint: bij een
   diesel vast, anders de waarschuwingsgrens van 010C. */
function schaalVoor(motor, wH){
  const s=(motor==='diesel') ? SCHAAL.diesel : SCHAAL.benzine;
  const rood=(s.rood!==null) ? s.rood : ((typeof wH==='number' && wH>0) ? wH : null);
  return { max:s.max, rood:(rood!==null && rood<s.max) ? rood : null };
}
/* De vraag voor de vermogensnaald: de eerste uit VRAAG_KETEN die er is en
   niet te traag bleek — dezelfde regel als kiesPedaal(). */
function kiesVraag(){
  for(let i=0;i<VRAAG_KETEN.length;i++){
    const p=VRAAG_KETEN[i];
    if(bruikbaar(p) && !_staat.traag.has(p)) return p;
  }
  return null;
}
function indeling(){
  const d10=defVan('010C'), motor=leesMotor();
  const toeren=bruikbaar('010C')?'010C':null, vraag=kiesVraag(), res=leesAandrijving();
  const soort=naaldSoort(motor, !!(res && res.bewijstHybride), !!toeren, !!vraag);
  const ind={ naald: soort==='vermogen' ? vraag : soort==='toeren' ? toeren : null, naaldSoort:soort, toeren:toeren,
              midden:bruikbaar('010D')?'010D':null,
              plekken:{}, motor:motor,
              lamp:{ belasting:bruikbaar('0104')?'0104':null, accu:bruikbaar('015B')?'015B':null, volt:bruikbaar(ACCU_PID)?ACCU_PID:null },
              schaal:schaalVoor(motor, d10 && d10.wH) };
  const kz=basisKeuzes();
  PLEKKEN.forEach(function(r){ ind.plekken[r.rol]=eerste(plekKeten(r, kz)); });
  ind.trek = trekAan() ? trekIndeling(bruikbaar, turboBewezen(), profielOpts().defs) : null;
  const pr=profielNu();
  ind.profiel = (pr!=='basis' && PF()) ? PF().indeling(pr, bruikbaar, motor, profielOpts()) : null;
  return ind;
}
function gebruiktePids(ind){
  const s=new Set();
  if(!ind) return s;
  if(ind.naald) s.add(ind.naald);
  if(ind.toeren) s.add(ind.toeren);
  if(ind.midden) s.add(ind.midden);
  if(ind.lamp){ if(ind.lamp.belasting) s.add(ind.lamp.belasting); if(ind.lamp.accu) s.add(ind.lamp.accu); if(ind.lamp.volt) s.add(ind.lamp.volt); }
  Object.keys(ind.plekken).forEach(function(k){ if(ind.plekken[k]) s.add(ind.plekken[k]); });
  if(ind.trek) ind.trek.forEach(function(t){ if(t.pid) s.add(t.pid); });
  if(ind.profiel && PF()) PF().pids(ind.profiel).forEach(function(p){ s.add(p); });
  return s;
}
function handtekening(ind){
  return [ind.naaldSoort||'', ind.naald, ind.midden, ind.schaal?ind.schaal.max:'',
          ind.lamp?(ind.lamp.belasting||'')+(ind.lamp.accu||'')+(ind.lamp.volt||''):'',
          PLEKKEN.map(function(r){ return ind.plekken[r.rol]||''; }).join(','),
          ind.trek ? 'trek:'+ind.trek.map(function(t){ return t.pid||'-'; }).join(',') : '',
          ind.profiel ? 'profiel:'+ind.profiel.id+':'+(ind.profiel.motor||'')+':'+(ind.profiel.stand||'')+':'+Object.keys(ind.profiel.plekken).map(function(k){ return ind.profiel.plekken[k]||'-'; }).join(',') : ''].join('|');
}
function naamVan(pid){
  try{ const d=(typeof getPidDef==='function')?getPidDef(pid):null; return (d && d.name) || pid; }
  catch(e){ console.warn('PLVisueel: getPidDef('+pid+') mislukt', e); return pid; }
}
function defVan(pid){
  try{ return (typeof getPidDef==='function') ? getPidDef(pid) : null; }
  catch(e){ console.warn('PLVisueel: getPidDef('+pid+') mislukt', e); return null; }
}

/* Remt deze PID terwijl Slim visueel open staat? Alleen snelle PIDs (klasse
   ≤ VIS_SNEL_MS) die niet op het scherm staan, en nooit de ankers. Wordt bij
   elke pollronde aangeroepen, dus leest alleen de indeling die de tik al
   uitrekende. */
function remt(pid){
  if(!_staat.aan || !pid || ANKERS.has(pid)) return false;
  if(!/^01/i.test(String(pid))) return false;
  const klasse=(window.PID_POLL_CLASS||{})[String(pid).slice(2).toUpperCase()];
  if(!(typeof klasse==='number' && klasse<=VIS_SNEL_MS)) return false;
  return !_staat.gebruik.has(pid);
}

// ── ÉÉN ANTWOORD IS OUD ───────────────────────────────────────────
// Dezelfde regel als Overzicht: plOud() in pidlane-plload.js. Een trage PID
// die nog niet aan de beurt was is niet oud (07-10-2026).
function isOud(pid, nu){ return plOud(pid, nu); }

// ── HET MELDINGENVAK ──────────────────────────────────────────────
// Onder de meter: wat er op de achtergrond loopt, en anders snelkoppelingen
// om het te starten. Het vak BEWAART NIETS. De staat komt uit PLRun.staat()
// — dezelfde lezers als de chip in de topbalk — en de bevindingen uit de
// correlatie-engine. Een eigen meldingenlijst hier zou een tweede lijst zijn
// die uit de pas gaat lopen, en dat is de vorm die PIDLANE-WERK.md en het
// oude §11 de kop kostte.
//
// WAT ER LOOPT STAAT OP ÉÉN RAIL (25-09-2026). Tot deze datum kreeg elke
// lopende module een eigen kaart, en daarnaast hing de rit-monitor als
// zwevend schildje en de bulk-recorder als zwevende pil rechtsonder, en de
// waakronde als strook boven de meter. Vier plekken voor drie dingen, en de
// zwevende pillen vielen over de kaarten heen. Nu: één chip per lopende
// module, met het getal dat die pil liet zien (meldingen, opnametijd en
// regels, ronde). Zolang deze weergave in beeld is verbergt pidlane.css de
// pillen en de strook (body.pl-visueel); elders blijven ze gewoon.
//
// Aandacht krijgt een kaart, lopen niet. Een bevinding is iets om te lezen;
// "de recorder loopt" is een lampje. Daarom staan alleen de bevindingen nog
// als kaart onder de rail.
//
// Rit-monitor, caravanrit, bulk-recorder en rit-analyse zijn één soort: je
// start er hoogstens twee vanuit dit vak (HOOFD_MAX). Lopen er twee, dan
// verdwijnen de snelkoppelingen naar de andere. Lopen er toch twee (aangezet via het run-paneel), dan staan
// ze allebei op de rail: wat loopt verzwijgen is erger dan een volle rail.
// Een item met admin:true staat alleen bij de beheerder als snelkoppeling.
// De bulk-recorder had dat tot #478; sinds dan is hij voor iedereen.
const HOOFD = [
  { id:'monitor', naam:'Let op tijdens het rijden', kort:'Let op', icoon:'radar', snel:true },
  { id:'caravan', naam:'Caravanrit',    kort:'Caravanrit',  icoon:'caravan', snel:false },
  { id:'bulk',    naam:'Alles opnemen', kort:'Opname',    icoon:'opname', snel:true, vanaf:'kenner' },
  { id:'rit',     naam:'Proefrit',      kort:'Proefrit',    icoon:'route', snel:false }
];
// Twee tegelijk (15-10-2026, uit het gebruik): met de recorder aan kon de
// rit-monitor niet meer gestart worden. Bus en PLRun.schakel kunnen het aan;
// de grens lag alleen hier. Rit-monitor en caravanrit blijven elkaars
// alternatief: dat zijn twee monitors over dezelfde rit.
const HOOFD_MAX = 2;
const MONITOREN = ['monitor','caravan'];

function leesRun(){
  let run=null;
  try{ run=(window.PLRun && typeof window.PLRun.staat==='function') ? (window.PLRun.staat() || {}) : null; }
  catch(e){ console.warn('PLVisueel: PLRun.staat() mislukt', e); return null; }
  if(!run) return run;
  // Wat de rail meer zegt dan aan/uit: dezelfde getallen die de zwevende
  // pillen toonden, gelezen uit dezelfde bron op het moment van tekenen.
  try{
    if(run.monitor && run.monitor.aan && window.PLMon){
      const o=window.PLMon._order || [];
      run.monitor.tel=o.length;
      run.monitor.ernstig=(typeof _MON_ERNSTIG!=='undefined') && o.some(function(k){ return _MON_ERNSTIG.test(k); });
    }
  }catch(e){ console.warn('PLVisueel: rit-monitor onleesbaar', e); }
  try{
    if(run.bulk && run.bulk.aan && window.PLBulk){
      const b=window.PLBulk.status() || {};
      run.bulk.sinds=b.gestart; run.bulk.regels=b.regels; run.bulk.pauze=!!b.gepauzeerd;
    }
  }catch(e){ console.warn('PLVisueel: bulk-recorder onleesbaar', e); }
  try{
    if(run.waak && run.waak.aan && window.PLWaak){
      const l=window.PLWaak.lijst() || [];
      run.waak.totaal=l.length;
      run.waak.gelezen=l.filter(function(r){ return r.staat!=='leeg'; }).length;
      run.waak.let=l.filter(function(r){ return r.staat==='let'; }).length;
    }
  }catch(e){ console.warn('PLVisueel: waakronde onleesbaar', e); }
  return run;
}
function leesBevindingen(){
  try{
    if(!bevindingenAan()) return null;          // uitgezet in ☰: dan ook hier niet
    const alle=(typeof _bevToon!=='undefined' && _bevToon) ? _bevToon.slice() : [];
    // Weggeklikt (✕ of dubbeltik, pidlane-correlatie.js): niet in het vak.
    return (typeof bevindingZichtbaar==='function') ? bevindingZichtbaar(alle) : alle;
  }catch(e){ console.warn('PLVisueel: bevindingen onleesbaar', e); return null; }
}
function leesAdmin(){
  try{ return !!(typeof magOntwikkelen === 'function' ? magOntwikkelen() : isAdmin()); }catch(e){ console.warn('PLVisueel: magOntwikkelen() mislukt', e); return false; }
}
function duur(ms){
  const m=Math.max(0, Math.floor(ms/60000));
  return m<60 ? m+' min' : Math.floor(m/60)+' u '+String(m%60).padStart(2,'0');
}
/* Eén chip op de rail. De korte tekst verandert hoogstens eens per minuut
   of per ronde: een knop die elke seconde opnieuw getekend wordt slikt de
   tik die er net op viel. */
function chip(id, icoon, naam, r, nu){
  const c={ id:id, icoon:icoon, naam:naam, kort:r.detail||'', let:0, ernstig:false, opname:false };
  if(id==='monitor'){
    c.let=r.tel||0; c.ernstig=!!r.ernstig;
    c.kort=!r.draait ? 'wacht op verbinding' : (c.let ? c.let+' melding'+(c.let===1?'':'en') : 'kijkt mee');
  } else if(id==='bulk'){
    c.opname=!!r.draait && !r.pauze;
    if(r.pauze) c.kort='gepauzeerd';
    else if(typeof r.sinds==='number' && r.sinds>0) c.kort=duur((nu||Date.now())-r.sinds)+(typeof r.regels==='number'?' · '+r.regels+' r':'');
  } else if(id==='waak'){
    c.let=r.let||0;
    c.kort=c.let ? c.let+' let op' : (r.totaal ? (r.gelezen||0)+'/'+r.totaal : 'loopt rond');
  }
  return c;
}
/* Wat er in het vak hoort, als gegevens. Los van de HTML zodat
   test-visueel.js het kan toetsen zonder DOM. */
function meldingen(run, bev, admin, nu, vanaf){
  // `vanaf(niveau)` = PLNav.vanaf; wat loopt staat er altijd, alleen de startknoppen volgen het niveau.
  const mag=function(n){ return !n || !vanaf || vanaf(n); };
  const uit={ lopend:[], regels:[], snel:[] };
  if(!run) return uit;
  const hoofd=HOOFD.filter(function(h){ return run[h.id] && run[h.id].aan && !run[h.id].stil; });   // stil = Let op loopt vanzelf mee
  hoofd.forEach(function(h){ uit.lopend.push(chip(h.id, h.icoon, h.kort, run[h.id], nu)); });
  if(run.waak && run.waak.aan) uit.lopend.push(chip('waak', '👁', 'Waakronde', run.waak, nu));
  // Bevindingen staan sinds 19-11-2026 niet meer als kaart in het vak: een
  // nieuwe komt even als balk bovenin (popBij), daarna is het één chip.
  if(bev && bev.length){
    const n=bev.length, ernstig=bev.some(function(b){ return b.ernst>=2; });
    uit.lopend.push({ id:'bev', icoon:'ketting', naam:'Bevindingen', kort:n+' open', let:n, ernstig:ernstig, opname:false });
  }
  if(hoofd.length<HOOFD_MAX) HOOFD.forEach(function(h){
    if(!h.snel || !run[h.id] || run[h.id].aan || (h.admin && !admin) || !mag(h.vanaf)) return;
    if(MONITOREN.indexOf(h.id)>-1 && hoofd.some(function(x){ return MONITOREN.indexOf(x.id)>-1; })) return;
    uit.snel.push({ id:h.id, icoon:h.icoon, naam:h.naam });
  });
  if(run.waak && !run.waak.aan && mag('garage')) uit.snel.push({ id:'waak', icoon:'kijker', naam:'Waakronde' });
  return uit;
}
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function chipHtml(c){
  return '<button type="button" class="vis-chip'+(c.let?' let':'')+(c.ernstig?' ernstig':'')+(c.opname?' opname':'')+'"'+
         ' data-id="'+c.id+'" onclick="PLVisueel.open(\''+c.id+'\')" title="'+esc(c.naam)+' openen">'+
         '<span class="vis-chip-ic">'+plIcoon(c.icoon)+'</span><b>'+esc(c.naam)+'</b>'+
         '<small data-kort>'+esc(c.kort)+'</small></button>';
}
function meldHtml(m){
  let h='';
  if(m.lopend.length) h+='<div class="vis-rail">'+m.lopend.map(chipHtml).join('')+'</div>';
  if(m.snel.length){
    h+='<div class="vis-snelk">'+m.snel.map(function(s){
      return '<button type="button" class="pidview-btn" onclick="PLVisueel.schakel(\''+s.id+'\')">'+plIcoon(s.icoon)+' '+esc(s.naam)+'</button>';
    }).join('')+'</div>';
  }
  return h;
}
// ── DE POP-UP VOOR EEN NIEUWE BEVINDING (19-11-2026) ─────────────────
// Tot deze datum stonden de bevindingen als kaarten met de volle uitleg in
// het vak, en dat werd "vol onleesbaar". Nu: een nieuwe bevinding komt één
// keer als balk bovenin, met naam en één regel uitleg, en verdwijnt vanzelf.
// Tik = alle bevindingen, ✕ = weg. Daarna staat hij als chip op de rail.
// Wat er al lag toen de weergave openging, popt niet: dat staat op de chip.
const POP_MS = 7000, POP_ERNSTIG_MS = 12000;
let _popGezien=null, _popTimer=null;
/* Welke bevinding popt: de ernstigste die nog niet gezien is. Puur. */
function popKies(bev, gezien){
  const nieuw=(bev||[]).filter(function(b){ return b && b.id!==undefined && !gezien.has(String(b.id)); });
  if(!nieuw.length) return null;
  const b=nieuw.slice().sort(function(x, y){ return (y.ernst||0)-(x.ernst||0); })[0];
  return { b:b, extra:nieuw.length-1, ids:nieuw.map(function(x){ return String(x.id); }) };
}
function popWeg(){
  if(_popTimer){ clearTimeout(_popTimer); _popTimer=null; }
  const p=(typeof document!=='undefined') ? document.getElementById('visPop') : null;
  if(p) p.classList.remove('aan');
}
function popBij(bev){
  if(typeof document==='undefined' || !document.body) return;
  const lijst=bev||[];
  if(_popGezien===null){ _popGezien=new Set(lijst.map(function(b){ return String(b.id); })); return; }
  const k=popKies(lijst, _popGezien);
  if(!k) return;
  k.ids.forEach(function(id){ _popGezien.add(id); });
  let p=document.getElementById('visPop');
  if(!p){
    p=document.createElement('div'); p.id='visPop'; p.className='vis-pop'; p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite');
    document.body.appendChild(p);
  }
  const id=String(k.b.id).replace(/[^A-Za-z0-9_\-]/g, ''), ernstig=k.b.ernst>=2;
  p.classList.toggle('ernstig', ernstig);
  p.innerHTML='<button type="button" class="vis-pop-tx" onclick="PLVisueel.popTik(\''+id+'\')">'+
    '<span class="vis-pop-ic" aria-hidden="true">'+(ernstig ? '⚠️' : '🔗')+'</span>'+
    '<span><b>'+esc(k.b.naam||'Nieuwe bevinding')+(k.extra ? ' <i>+'+k.extra+'</i>' : '')+'</b>'+
    (k.b.uitleg ? '<small>'+esc(k.b.uitleg)+'</small>' : '')+'</span></button>'+
    '<button type="button" class="vis-pop-x" onclick="PLVisueel.popWeg()" aria-label="Sluiten">✕</button>'+
    '<i class="vis-pop-tijd" style="animation-duration:'+(ernstig ? POP_ERNSTIG_MS : POP_MS)+'ms"></i>';
  void p.offsetWidth;            // de animatie opnieuw laten lopen bij een volgende
  p.classList.add('aan');
  if(_popTimer) clearTimeout(_popTimer);
  _popTimer=setTimeout(popWeg, ernstig ? POP_ERNSTIG_MS : POP_MS);
}
function popTik(id){
  popWeg();
  try{ if(typeof bevindingTik==='function') bevindingTik(id); else if(typeof openBevindingen==='function') openBevindingen(); }
  catch(e){ console.warn('PLVisueel: bevinding openen mislukt', e); }
}
/* Alleen de korte teksten veranderd? Dan alleen die bijwerken, zodat de
   knoppen blijven staan. Anders opnieuw tekenen. */
function meldBij(){
  const el=document.getElementById('visMeld'); if(!el) return;
  const bev=leesBevindingen();
  try{ popBij(bev); }catch(e){ console.warn('PLVisueel: pop-up bevinding mislukt', e); }
  const m=meldingen(leesRun(), bev, leesAdmin(), Date.now(), window.PLNav && PLNav.vanaf);
  const sleutel=JSON.stringify([m.lopend.map(function(c){ return [c.id,c.let>0,c.ernstig,c.opname]; }), m.regels, m.snel]);
  if(sleutel!==_staat.meldSleutel){ el.innerHTML=meldHtml(m); _staat.meldSleutel=sleutel; return; }
  const kort=el.querySelectorAll('.vis-chip [data-kort]');
  m.lopend.forEach(function(c, i){ if(kort[i] && kort[i].textContent!==c.kort) kort[i].textContent=c.kort; });
}
// Via PLRun, zodat een snelkoppeling precies doet wat de schakelaar in het
// run-paneel doet — ook de weigering zonder verbinding.
function schakel(id){
  try{
    const fout=(window.PLRun && typeof window.PLRun.schakel==='function') ? window.PLRun.schakel(id) : 'PLRun ontbreekt';
    if(fout){ try{ showToast(fout); }catch(e){ console.warn('PLVisueel: '+fout, e); } }
  }catch(e){ console.warn('PLVisueel: schakelen van '+id+' mislukt', e); }
  _staat.meldSleutel=''; meldBij();
}
// Een chip op de rail opent het scherm van die module — hetzelfde als een tik
// op de zwevende pil die hij vervangt. Zonder eigen scherm: het run-paneel.
function open(id){
  try{
    if(id==='monitor' && typeof openMonitorView==='function') openMonitorView();
    else if(id==='bulk' && typeof openBulkRecorder==='function') openBulkRecorder();
    else if(id==='waak' && typeof openWaakvenster==='function') openWaakvenster();
    else if(id==='bev' && typeof openBevindingen==='function') openBevindingen();
    else if(window.PLRun && typeof window.PLRun.open==='function') window.PLRun.open();
  }catch(e){ console.warn('PLVisueel: openen van '+id+' mislukt', e); }
}

// ── DE LAMPJES BOVEN DE METER ─────────────────────────────────────
// Links op elf uur de verbrandingsmotor, rechts op één uur de accu. Het
// oordeel over de motor is van PLAandrijving (pidlane-aandrijving.js); hier
// staat alleen hoe het heet. Zolang deze weergave open staat verbergt
// pidlane.css de aandrijfbalk erboven: hetzelfde oordeel twee keer is één
// keer te veel.
//
// DE ACCU WERD EEN LAMPJE (#371, 30-09-2026). Hij stond als getal midden
// onderin, tussen koelwater en brandstof, en die rij was te vol. Nu staat hij
// rechtsboven en ziet hij eruit als het motorlampje: icoon, kop, waarde en
// een balkje. Op een gewone auto is dat één accu met de spanning (0142),
// gekleurd met plekOordeel() — dus ook oranje als een draaiende dynamo niet
// laadt. Op een hybride zijn het er twee: de aandrijfaccu met zijn
// laadpercentage (015B) en het 12V-net met zijn spanning, onder elkaar in
// hetzelfde lampje. Het hybride lampje dat hier tot deze datum stond ("Hybride
// actief", "elektrisch") zit daarin: de toestand bepaalt de kleur en de kop.
//
// Een hybride is het volgens de kentekendata, of omdat PLAandrijving het
// rijden-met-stille-motor al zag (bewijstHybride). Een benzineauto die
// stilstaat met de motor uit is start/stop, geen hybride.
const LAMP_MOTOR = {
  DRAAIT_STIL:    { soort:'aan',   kop:'Motor',      waarde:'aan',    icoon:'motor' },
  DRAAIT_RIJDT:   { soort:'aan',   kop:'Motor',      waarde:'aan',    icoon:'motor' },
  STARTSTOP:      { soort:'ss',    kop:'Start/stop', waarde:'actief', icoon:'startstop' },
  START:          { soort:'start', kop:'Motor',      waarde:'start…', icoon:'motor' },
  UIT_VOOR_START: { soort:'uit',   kop:'Motor',      waarde:'uit',    icoon:'motor' },
  ACCU_RIJDT:     { soort:'uit',   kop:'Motor',      waarde:'uit',    icoon:'motor' },
  // Mild hybride die uitrolt (07-11-2026): motor uit, maar geen accurijden.
  ZEILEN:         { soort:'uit',   kop:'Motor',      waarde:'zeilt',  icoon:'motor' }
};
// Wat een brandend lampje erbij zegt (26-09-2026): links de motorbelasting
// (0104) zolang de motor draait. Zonder getal blijft de toestand staan
// ("aan", "actief"), met getal schuift de toestand naar de kop en krijgt het
// lampje een balkje.
function pct(v){ const n=Number(v); return (v===null || v===undefined || v==='' || !isFinite(n)) ? null : Math.max(0, Math.min(100, Math.round(n))); }
/* {motor, accu}: wat de twee lampjes zeggen, of null. `extra` = de getallen
   {belasting, accu (015B, %), volt (0142), voltOud, rpm}. Puur. */
function aandrijfLampjes(res, motor, extra){
  const uit={ motor:null, accu:null };
  extra=extra||{};
  const t=res && res.toestand && res.toestand!=='ONBEKEND' ? res.toestand : null;
  const draait=(t==='DRAAIT_STIL' || t==='DRAAIT_RIJDT');
  const m=t ? LAMP_MOTOR[t] : null;
  // Een volledig elektrische auto heeft geen verbrandingsmotor om te melden.
  if(m && motor!=='ev'){
    uit.motor={ soort:m.soort, kop:m.kop, waarde:m.waarde, icoon:m.icoon, twijfel:res.zekerheid==='laag', balk:null };
    const b=draait ? pct(extra.belasting) : null;
    if(b!==null){ uit.motor.kop='Motor aan'; uit.motor.waarde=b+'%'; uit.motor.balk=b; }
  }
  // Contact uit (PLContact, 06-11-2026): de ECU zwijgt, dus PLAandrijving houdt
  // zijn laatste oordeel vast. Het lampje zei dan minutenlang "Motor aan" bij
  // een auto die al uit stond. PLContact weet het beter, en dat wint.
  if(extra.contactUit && motor!=='ev'){
    uit.motor={ soort:'uit', kop:'Contact', waarde:'uit', icoon:'motor', twijfel:false, balk:null };
  }
  const vSt=plekOordeel('accu', extra.volt, null, extra.rpm);
  const volt=vSt==='geen' ? null : tekst('accu', extra.volt)+' V';
  if(motor==='hybride' || motor==='ev' || (res && res.bewijstHybride)){
    const hv=pct(extra.accu);
    uit.accu={ soort: t==='ACCU_RIJDT' ? 'ev' : draait ? 'hyb' : 'rust',
               kop:  t==='ACCU_RIJDT' ? 'Elektrisch' : draait ? 'Hybride actief' : 'Hybride accu',
               icoon:'accudubbel', dubbel:true, twijfel:false,
               hv: hv===null ? '—' : hv+'%', volt: volt || '—', ernst12: vSt, balk: hv };
  } else if(volt){
    // De accu hoort bij de auto, niet bij de motor: hij brandt ook zonder
    // oordeel van PLAandrijving, zolang er een spanning binnen is.
    uit.accu={ soort:'accu '+vSt+(extra.voltOud ? ' oud' : ''), kop:'Accu', waarde:volt, icoon:'accu', dubbel:false, twijfel:false,
               balk: Math.round(deel(extra.volt, ACCU_BALK_LO, ACCU_BALK_HI)) };
  }
  return uit;
}
function leesAandrijving(){
  try{ return (window.PLAandrijving && typeof window.PLAandrijving.laatste==='function') ? window.PLAandrijving.laatste() : null; }
  catch(e){ console.warn('PLVisueel: PLAandrijving.laatste() mislukt', e); return null; }
}
/* NIEUW ONTWERP (10-11-2026, wens eigenaar). Het balkje onderin liep in de
   glazen look buiten de chip, en motor en accu zagen er elk anders uit. Nu
   hebben beide lampjes dezelfde bouw: een ring om het icoon (de meter: motor-
   belasting, accu- of aandrijfaccustand), daarnaast een kop en een waarde.
   Een ring kan niet buiten zijn vak lopen; zonder getal is hij alleen spoor.
   De hybride krijgt dezelfde vorm: "Aandrijf 62%" met de 12 V er klein achter.
   De kop is kort en kapt af met …; de volle tekst staat in de titel. */
function lampHtml(l){
  const b=(l.balk===null || l.balk===undefined) ? null : Math.max(0, Math.min(100, Math.round(Number(l.balk)) || 0));
  const ring='<span class="vis-lamp-ring">'+
    '<svg class="vis-lamp-meter" viewBox="0 0 36 36" aria-hidden="true"><circle class="vl-spoor" cx="18" cy="18" r="16"/>'+
      (b ? '<circle class="vl-boog" cx="18" cy="18" r="16" pathLength="100" stroke-dasharray="'+b+' 100"/>' : '')+'</svg>'+
    '<svg class="vis-lamp-ic" viewBox="0 0 24 24" aria-hidden="true">'+icoonHtml(l.icoon)+'</svg></span>';
  const tx = l.dubbel
    ? '<span class="vis-lamp-tx"><small>Aandrijf</small><b>'+esc(l.hv)+
        '<em class="'+(l.ernst12==='warn' || l.ernst12==='danger' ? l.ernst12 : '')+'">'+esc(l.volt)+'</em></b></span>'
    : '<span class="vis-lamp-tx"><small>'+esc(l.kop)+'</small><b>'+esc(l.waarde)+'</b></span>';
  return ring+tx;
}
/* Puls bij een lampje: null bij de eerste keer of geen verschil, 'grens'
   als de toestand (soort) wisselt, anders 'tik'. Een lampje dat verdwijnt
   pulst niet. Puur: vorige = {soort, waarde} of null/undefined. */
function lampTik(vorige, l){
  if(!vorige || !l) return null;
  if(vorige.soort!==l.soort) return 'grens';
  return vorige.waarde!==String(l.waarde)+'|'+String(l.hv)+'|'+String(l.volt) ? 'tik' : null;
}
/* Het getal bij een lampje: alleen een vers antwoord. Een oude belasting
   naast "Motor aan" leest als een meting van nu, en dat is hij niet. */
function lampGetal(pid){
  if(!pid || typeof pidVals==='undefined' || pidVals[pid]===undefined) return null;
  return isOud(pid) ? null : pidVals[pid];
}
/* De spanning bij het acculampje (06-10-2026). Die werd net als de belasting
   weggegooid zodra hij oud was, en dan verdween het hele lampje: 0142 wordt
   traag gevraagd, dus elke keer dat een antwoord iets later kwam dan drie
   keer het tempo, flitste de accu weg tot de volgende meting. Een accu
   verandert niet per seconde; het lampje blijft staan, dof als de waarde oud
   is. Pas na VIS_ACCU_VERGEET_MS zonder antwoord verdwijnt hij. Geeft
   {v, oud} of null. */
const VIS_ACCU_VERGEET_MS = 60000;
function accuGetal(pid, nu){
  if(!pid || typeof pidVals==='undefined' || pidVals[pid]===undefined) return null;
  const laatste=(typeof _pidLastUpd!=='undefined' && _pidLastUpd) ? (_pidLastUpd[pid]||0) : 0;
  if(laatste && (nu||Date.now())-laatste > VIS_ACCU_VERGEET_MS) return null;
  return { v:pidVals[pid], oud:isOud(pid, nu) };
}
/* Het bandenlampje: alleen als deze auto bandensensoren heeft (PLBanden),
   gekleurd met het oordeel over de vier banden. Erin het autootje van
   bovenaf met per wiel zijn eigen kleur (#371). Tikken opent het venster. */
function bandenBij(){
  const e=el('vis-banden'); if(!e) return;
  let l={ toon:false };
  try{ if(window.PLBanden) l=PLBanden.lamp(); }catch(x){ console.warn('PLVisueel: bandenlampje', x); }
  e.style.display=l.toon ? '' : 'none';
  if(!l.toon) return;
  const k='vis-lamp-banden '+(l.ernst||'geen');
  if(e.className!==k) e.className=k;
  if(l.titel && e.title!==l.titel) e.title=l.titel;
  const w=JSON.stringify(l.wielen||null);
  if(e._wielen!==w){
    try{ e.innerHTML=PLBanden.mini(l.wielen); e._wielen=w; }
    catch(x){ console.warn('PLVisueel: autootje van de banden niet te tekenen', x); }
  }
}
/* Staat het contact uit volgens PLContact? Alleen het oordeel contact_uit:
   bij "storing" reed de auto nog, en dan is "uit" juist niet waar. */
function contactUit(){
  try{
    if(!window.PLContact || typeof PLContact.stand!=='function') return false;
    const st=PLContact.stand();
    return !!(st && st.stil && st.oordeel==='contact_uit');
  }catch(e){ console.warn('PLVisueel: PLContact.stand() mislukt', e); return false; }
}
function lampjesBij(){
  const I=_staat.ind;
  const rpm=(I && I.toeren && typeof pidVals!=='undefined') ? lampGetal(I.toeren) : null;
  const vg=accuGetal(I && I.lamp.volt);
  const res=leesAandrijving(), L=aandrijfLampjes(res, I ? I.motor : leesMotor(),
    { belasting: lampGetal(I && I.lamp.belasting), accu: lampGetal(I && I.lamp.accu), volt: vg ? vg.v : null, voltOud: !!(vg && vg.oud), rpm: rpm, contactUit: contactUit() });
  const sleutel=JSON.stringify(L);
  if(sleutel===_staat.lampSleutel) return;
  _staat.lampSleutel=sleutel;
  [['vis-lamp-motor', L.motor], ['vis-lamp-accu', L.accu]].forEach(function(x){
    const e=el(x[0]); if(!e) return;
    const l=x[1];
    e.className='vis-lamp'+(l ? ' '+l.soort+(l.twijfel?' twijfel':'') : ' leeg');
    e.innerHTML=l ? lampHtml(l) : '';
    // Een nieuwe waarde geeft een korte puls, een andere toestand een sterkere (28-10-2026)
    const tik=lampTik(e._lamp, l);
    if(tik){ void e.offsetWidth; e.classList.add('tik'); if(tik==='grens') e.classList.add('grens'); }
    e._lamp=l ? { soort:l.soort, waarde:String(l.waarde)+'|'+String(l.hv)+'|'+String(l.volt) } : null;
    e.title=!l ? '' : l.dubbel ? (l.kop+' — aandrijfaccu '+l.hv+', 12V-accu '+l.volt)
      : (l.kop+' '+l.waarde+(x[0]==='vis-lamp-motor' && res && res.waarom ? ' — '+res.waarom : ''));
  });
}

// ── HET SCHERM ────────────────────────────────────────────────────
function icoonHtml(naam){ return '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+((window.PL_ICOON||{})[naam]||'')+'</g>'; }
function el(id){ return document.getElementById(id); }

/* WAAROM ER OPNIEUW GEBOUWD WORDT (#338). De teller zei 15× in 39 minuten,
   maar een paar daarvan deed de testrun zelf (begeleide run, meetopdracht,
   sweep): zonder reden viel niet te zeggen wat een klant ziet knipperen.
     openen    de weergave ging open
     selectie  de sensorkeuze veranderde (een mens of de testrun koos)
     testrun   de testrun liep, met dezelfde keuze
     indeling  de tik zag een andere indeling (traag pedaal, turbo, trekmodus)
     profiel   de klant veegde naar een andere weergave (tot 15-10-2026: tikte op "Volgende") (02-10-2026)
     keuze     de klant koos zelf een sensor voor een plek (06-10-2026)
     scherm    niets van dat alles: een hertekening die niemand vroeg
   Alleen de laatste twee ziet een klant zonder dat hij er zelf om vroeg. */
const HERBOUW_KLANT = ['indeling', 'scherm'];
function selectieSleutel(){
  try{
    const a=(typeof activePIDs!=='undefined' && activePIDs) ? Array.from(activePIDs).sort().join(',') : '';
    const v=(typeof hiddenPIDs!=='undefined' && hiddenPIDs) ? Array.from(hiddenPIDs).sort().join(',') : '';
    return a+'|'+v;
  }catch(e){ console.warn('PLVisueel: selectie onleesbaar', e); return ''; }
}
function herbouwReden(gegeven){
  if(gegeven) return gegeven;
  if(!_staat.gebouwd) return 'openen';
  if(selectieSleutel()!==_staat.selectie) return 'selectie';
  try{ if(window.PLTestrunLive && typeof window.PLTestrunLive.bezig==='function' && window.PLTestrunLive.bezig()) return 'testrun'; }
  catch(e){ console.warn('PLVisueel: testrunstand onleesbaar', e); }
  return 'scherm';
}
// Volledig scherm en thema (18-10-2026, pidlane-visthema.js): na elke opbouw
// de knoppen en het thema er weer in, want innerHTML gooit ze weg.
function themaBij(g){
  try{ if(window.PLVisThema) PLVisThema.pas(g.querySelector('.vis')); }
  catch(e){ console.warn('PLVisueel: thema zetten mislukt', e); }
}
// Eén keer per verbinding zwaait de meter uit (PLWow, 26-12-2026); rijd je al, dan niet.
function wowBij(g){
  try{ if(window.PLWow) PLWow.meter(g.querySelector('.vis'), typeof pidVals!=='undefined' ? Number(pidVals['010D'])||0 : 0); }
  catch(e){ console.warn('PLVisueel: moment niet gespeeld', e); }
}
function bouw(g, reden){
  const r=herbouwReden(reden);
  try{ zorgPids(); }catch(e){ console.warn('PLVisueel: sensoren aanzetten mislukt', e); }
  _sessie.herbouw=(_sessie.herbouw||0)+1;          // een herbouw is een zichtbare flits
  _sessie.herbouwReden[r]=(_sessie.herbouwReden[r]||0)+1;
  _staat.gebouwd=true; _staat.selectie=selectieSleutel();
  const ind=indeling();
  _staat.ind=ind; _staat.handtekening=handtekening(ind); _staat.gebruik=gebruiktePids(ind); _staat.meldSleutel=''; _staat.lampSleutel='';
  if(ind.profiel){
    // Een profiel: hetzelfde kader, een andere tekening in het vak.
    g.innerHTML='<div class="vis">'+
      '<div class="vis-bak">'+
        '<div class="vis-lampen"><span class="vis-lamp leeg" id="vis-lamp-motor"></span>'+
          '<span class="vis-lamp leeg" id="vis-lamp-accu" role="button" tabindex="0" onclick="window.PLAccu&&PLAccu.open()" aria-label="Accu en laadsysteem openen"></span></div>'+
        PF().html(ind.profiel.id, ind.profiel)+
      '</div>'+
      '<div class="vis-onder">'+(ind.trek ? '<div class="vis-trek" id="visTrek" aria-label="Trekmodus: caravan of beladen"></div>' : '')+
        '<div class="vis-ritmon" id="visRitMon"></div></div>'+
      '<div class="vis-meldingen" id="visMeld"></div>'+
      '</div>';
    _staat.gebruik.forEach(function(p){ if(typeof pidVals!=='undefined' && pidVals[p]!==undefined) bij(p, pidVals[p]); });
    meldBij(); lampjesBij(); trekBij(); ritMonBij(); volPas();
    veegAan(g.querySelector('.vis'));
    // Tik op een plek: zelf een sensor kiezen (06-10-2026). Eén luisteraar op
    // het vak; de plekken dragen hun rol in hun id (vpf-p-<rol>).
    const vak=g.querySelector('.vpf');
    if(vak && ind.profiel.id!=='telemetrie') vak.addEventListener('click', function(e){
      const t=e.target && e.target.closest ? e.target.closest('[id^="vpf-p-"]') : null;
      if(t) kiesPlek(t.id.slice(6));
    });
    themaBij(g); wowBij(g);
    try{ if(window.PLHyperlane) PLHyperlane.wek(g); }catch(e){ console.warn('PLVisueel: Hyperlane starten mislukt', e); }
    try{ if(window.PLVisBeeld) PLVisBeeld.wek(g); }catch(e){ console.warn('PLVisueel: beeld starten mislukt', e); }
    return;
  }
  // Zonder naald gaat de meter tóch open (07-10-2026, #432). Tot dan stond
  // hier "Slim visueel heeft het toerental nodig" in plaats van de meter,
  // terwijl de regel bovenaan dit bestand zegt dat een ontbrekende PID een
  // lege plek is en niets anders. Een auto zonder 010C en zonder pedaal
  // krijgt een naald in rust; snelheid, rijen en lampjes werken gewoon.
  // De Hyperlane-schil om de basismeter (28-10-2026): de achtergrond en het
  // knopje van Hyperlane, de kleur van het rijgedrag; het thema vervalt.
  g.innerHTML='<div class="vis vhl-basis">'+
    '<canvas class="vhl-bg" aria-hidden="true"></canvas><button type="button" class="vhl-vorm" aria-label="Achtergrond wisselen"></button>'+
    '<div class="vis-bak">'+
      '<div class="vis-lampen"><span class="vis-lamp leeg" id="vis-lamp-motor"></span>'+
        '<span class="vis-lamp leeg" id="vis-lamp-accu" role="button" tabindex="0" onclick="window.PLAccu&&PLAccu.open()" aria-label="Accu en laadsysteem openen"></span></div>'+
      '<svg class="vis-meter" viewBox="0 0 320 '+G.VB+'" role="img" aria-label="'+(ind.naaldSoort==='vermogen' ? 'Vermogen' : 'Toerental')+' en snelheid, met vier plekken die je zelf kiest">'+
        wijzerplaat(ind.schaal.rood, ind.schaal.max, ind.naaldSoort)+'</svg>'+
      // Het vak linksonder, de spiegel van het bandenautootje (08-10-2026).
      '<button type="button" class="vis-plek vis-vak geen" id="visp-vak" data-plek="vak" aria-label="Vak linksonder: tik om te kiezen wat hier staat">'+
        '<small id="visn-vak"></small><b id="visv-vak">—</b><span id="vise-vak"></span></button>'+
      // Het bandenlampje rechtsonder, in de lege hoek naast de cirkel
      // (30-09-2026, uit het gebruik): bovenaan zat het tussen de lampjes.
      // Sinds #371 geen bandicoon maar het autootje uit het bandenvenster in
      // het klein: vier groene wielen als alles goed is. bandenBij() vult het.
      '<button type="button" class="vis-lamp-banden geen" id="vis-banden" style="display:none" onclick="PLBanden.open()" aria-label="Banden"></button>'+
    '</div>'+
    '<div class="vis-onder">'+(ind.trek ? '<div class="vis-trek" id="visTrek" aria-label="Trekmodus: caravan of beladen"></div>' : '')+
      '<div class="vis-ritmon" id="visRitMon"></div></div>'+
    '<div class="vis-meldingen" id="visMeld"></div>'+
    '</div>';
  // De plekken: icoon of kort woord, eenheid en titel. Zonder PID blijft
  // het een leeg spoor met een streepje; het vak toont dan de rit.
  veegAan(g.querySelector('.vis'));
  PLEKKEN.forEach(function(r){ plekOpbouw(r, ind.plekken[r.rol]); });
  // Tikken op een plek: zelf kiezen wat er staat. Eén luisteraar op het vak.
  const bak=g.querySelector('.vis-bak');
  if(bak) bak.addEventListener('click', function(e){
    const t=e.target && e.target.closest ? e.target.closest('[data-plek]') : null;
    if(t) kiesPlek(t.getAttribute('data-plek'));
  });
  // Wat er al binnen is meteen tonen: een herbouw midden in een rit hoort
  // niet eerst een lege meter te laten zien.
  _staat.gebruik.forEach(function(p){ if(typeof pidVals!=='undefined' && pidVals[p]!==undefined) bij(p, pidVals[p]); });
  ritBij();
  meldBij(); lampjesBij(); trekBij(); ritMonBij(); volPas(); gearBij(); bandenBij(); schakelBij(); schakelMenu();
  wowBij(g); themaBij(g);   // de basismeter krijgt daar geen thema: de schil kleurt hem (PLVisThema.pas)
  try{ if(window.PLHyperlane) PLHyperlane.wek(g); }catch(e){ console.warn('PLVisueel: Hyperlane-schil starten mislukt', e); }
  // De banden gaan niet de pollus in (#396): één keer per verbinding vragen.
  try{ if(window.PLBanden && PLBanden.eenmaal) PLBanden.eenmaal(); }catch(e){ console.warn('PLVisueel: banden niet gevraagd', e); }
}

// ── DE WAARSCHUWINGSTOON ──────────────────────────────────────────
// Twee korte piepjes via WebAudio en een trilling. Geen geluidsbestand: niets
// om te laden, en het werkt ook zonder internet.
function piep(){
  try{
    const AC=window.AudioContext || window.webkitAudioContext;
    if(AC){
      const ctx=piep._ctx || (piep._ctx=new AC());
      [0, 0.32].forEach(function(t0){
        const o=ctx.createOscillator(), g=ctx.createGain();
        o.frequency.value=880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.0001, ctx.currentTime+t0);
        g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime+t0+0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+t0+0.25);
        o.start(ctx.currentTime+t0); o.stop(ctx.currentTime+t0+0.27);
      });
    }
  }catch(e){ console.warn('PLVisueel: waarschuwingstoon niet af te spelen', e); }
  try{ if(navigator.vibrate) navigator.vibrate([200,120,200]); }catch(e){ console.warn('PLVisueel: trillen niet mogelijk', e); }
}
function koelAlarm(temp, trend, nu){
  if(nu-_laatsteAlarm<ALARM_MS) return false;
  _laatsteAlarm=nu; _sessie.alarmen++;
  piep();
  const t='🌡 Koelwater '+Math.round(temp)+' °C en stijgt '+String(trend).replace('.',',')+' °C/min — rustiger aan, en bij rood: stoppen';
  try{ showToast(t); }catch(e){ console.warn('PLVisueel: melding', e); }
  try{ log(t,'warn'); }catch(e){ console.warn('PLVisueel: logregel', e); }
  return true;
}

// ── SESSIEBEWIJS ──────────────────────────────────────────────────
function echtVerbonden(){
  try{ return (typeof connected!=='undefined' && connected) && !(typeof demoMode!=='undefined' && demoMode); }
  catch(e){ return false; }
}
function sessieTik(nu){
  const dt=_sessieT ? Math.min(3000, nu-_sessieT) : 0;
  _sessieT=nu;
  if(!_staat.aan || !echtVerbonden() || !(dt>0)) return;
  const S=_sessie, ind=_staat.ind;
  S.openMs+=dt;
  const kmh=(typeof pidVals!=='undefined') ? pidVals['010D'] : undefined;
  const rijdt=typeof kmh==='number' && kmh>=5;
  if(rijdt) S.rijdendMs+=dt;
  if(ind && ind.trek) S.trekMs+=dt;
  if(_staat.turboVast) S.turbo=true;
  _staat.traag.forEach(function(p){ if(S.traag.indexOf(p)<0) S.traag.push(p); });
  // Het gemeten tempo van wat er op de meter staat, alleen tijdens het rijden:
  // stilstaand vraagt de bus minder en zegt het tempo niets over de weg.
  if(rijdt && ind) gebruiktePids(ind).forEach(function(p){
    const t=gemetenTempo(p);
    if(t===null) return;
    const x=S.tempo[p]=S.tempo[p]||{ max:0, laatste:0, n:0 };
    x.max=Math.max(x.max, t); x.laatste=t; x.n++;
  });
  // Verbruik bij constant rijden (#294 vraag 3): dertig seconden binnen 4 km/u
  // en boven 50 km/u. Dat getal leg je naast de boordcomputer.
  if(typeof kmh==='number'){ _snelheden.push({ t:nu, v:kmh }); }
  _snelheden=_snelheden.filter(function(x){ return nu-x.t<=30000; });
  if(_snelheden.length>=10 && nu-_snelheden[0].t>=25000){
    const vs=_snelheden.map(function(x){ return x.v; });
    const mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs);
    if(mx-mn<=4 && mn>=50){
      let l100=null;
      try{
        if(window.PLBerekend) l100=window.PLBerekend.bereken('CA03',
          { '015E':pidVals['015E'], '0110':pidVals['0110'], '010D':kmh }, { diesel:leesMotor()==='diesel' });
      }catch(e){ console.warn('PLVisueel: verbruik bij constant rijden', e); }
      if(typeof l100==='number'){ S.constant.n++; S.constant.som+=l100; S.constant.kmhSom+=kmh; }
    }
  }
}
function sessie(){ return JSON.parse(JSON.stringify(_sessie)); }
/* Oordelen voor blok 5, puur. #294: minstens drie minuten rijdend in deze
   weergave; een pedaal of laaddruk die van de meter viel is de bevinding. */
const RIJ_MIN_MS = 180000, TREK_MIN_MS = 300000;
function ritOordeel(S){
  S=S||{};
  const min=function(ms){ return Math.round((ms||0)/60000); };
  if(!(S.rijdendMs>=RIJ_MIN_MS))
    return { staat:'LET OP', detail:'Slim visueel stond '+min(S.rijdendMs)+' min open tijdens het rijden; nodig: 3 min' };
  const viel=(S.traag||[]).filter(function(p){ return VRAAG_KETEN.indexOf(p)>=0; });
  const tempo=Object.keys(S.tempo||{}).map(function(p){ return p+' '+Math.round(S.tempo[p].max)+' ms'; }).join(', ');
  const c=S.constant||{};
  const verbruik=c.n>=10 ? ' · ≈ '+(Math.round(c.som/c.n*10)/10).toString().replace('.',',')+' l/100 km bij constant '+Math.round(c.kmhSom/c.n)+' km/u — leg dit naast de boordcomputer'
    : ' · geen 30 s constant boven 50 km/u gereden, dus geen verbruik om te vergelijken';
  const kop=min(S.rijdendMs)+' min rijdend; traagste tempo op de meter: '+(tempo||'niets gemeten')+'; turbo '+(S.turbo?'herkend':'niet herkend');
  if(viel.length) return { staat:'FOUT', detail:kop+' — van de meter gevallen (te traag): '+viel.join(', ')+verbruik };
  return { staat:'ok', detail:kop+verbruik };
}
/* Blok 5, 28-09-2026: knippert de meter? Elke keer dat een plek of de naald
   dof wordt (dof()) en elke herbouw (bouw()) is een zichtbare wisseling.
   Meer dan één keer dof per minuut, of meer herbouwen dan er redenen voor
   zijn (openen, turbo herkend, trekmodus aan/uit: ruim drie plus één per tien
   minuten), is knipperen. Puur. */
function rustOordeel(S){
  S=S||{};
  const min=(S.openMs||0)/60000;
  if(!(S.rijdendMs>=RIJ_MIN_MS))
    return { staat:'LET OP', detail:'Slim visueel stond '+Math.round((S.rijdendMs||0)/60000)+' min open tijdens het rijden; nodig: 3 min om knipperen te kunnen zien' };
  const perMin=Math.round((S.dof||0)/Math.max(min,1)*10)/10, herbouwMax=3+Math.floor(min/10);
  const klant=herbouwKlant(S), R=S.herbouwReden||{};
  const waarom=Object.keys(R).sort().map(function(k){ return k+' '+R[k]; }).join(', ');
  const d=(S.dof||0)+'× dof in '+Math.round(min)+' min ('+String(perMin).replace('.',',')+' per minuut), '+(S.herbouw||0)+'× opnieuw opgebouwd'+
    (!waarom ? '' : ' ('+waarom+'), waarvan '+klant+' zonder vraag');
  if(perMin>1 || klant>herbouwMax) return { staat:'FOUT', detail:'de meter knippert: '+d+' (grens: 1 per minuut, '+herbouwMax+' herbouwen)' };
  return { staat:'ok', detail:d };
}
/* Herbouwen die een klant ziet zonder dat hij erom vroeg (#338). Een sessie
   van vóór de redenen (geen herbouwReden) telt alles: dan is niet te zeggen
   welke van hemzelf waren. */
function herbouwKlant(S){
  S=S||{};
  const R=S.herbouwReden;
  if(!R || !Object.keys(R).length) return S.herbouw||0;
  return HERBOUW_KLANT.reduce(function(a,k){ return a+(R[k]||0); }, 0);
}
/* De app-maten voor PLRitverslag (#338). Opdracht 20 vroeg "bleef het pedaal
   op de meter?" en kreeg "ja" op een rit zonder de trigger van 28-09: een
   antwoord, geen meting. Onder drie minuten rijdend is er niets gemeten
   (null), zoals ritOordeel() ook LET OP zegt. */
function maat(naam){
  const S=_sessie;
  const genoeg=S.rijdendMs>=RIJ_MIN_MS;
  switch(naam){
    case 'visueel-rijdend-min': return Math.round((S.rijdendMs||0)/60000);
    case 'visueel-van-meter':
      // Sinds 08-10-2026 staat er geen pedaalrij meer; wat van de meter kan
      // vallen is de vraag onder de vermogensnaald.
      return genoeg ? (S.traag||[]).filter(function(p){ return VRAAG_KETEN.indexOf(p)>=0; }).length : null;
    case 'visueel-herbouw-klant': return genoeg ? herbouwKlant(S) : null;
    default: return null;
  }
}
function trekOordeel(S){
  S=S||{};
  if(!(S.trekMs>=TREK_MIN_MS))
    return { staat:'LET OP', detail:'de trekmodus stond '+Math.round((S.trekMs||0)/60000)+' min aan met een verbonden auto; nodig: 5 min (Caravanrit, of rijsituatie caravan of beladen)' };
  return { staat:'ok', detail:Math.round(S.trekMs/60000)+' min trekmodus; hoogste koelwatertrend '+(S.maxTrend===null?'niet gemeten':String(S.maxTrend).replace('.',',')+' °C/min')+
    '; '+(S.alarmen||0)+' waarschuwing'+(S.alarmen===1?'':'en') };
}

// ── DE TREKSTROOK ─────────────────────────────────────────────────
function VP(){ return window.PLVisPaneel || null; }
function lees(fn, wat){ try{ return fn(); }catch(e){ console.warn('PLVisueel: '+wat+' onleesbaar', e); return null; } }
/* Wat het trekpaneel nodig heeft, uit de live data. Het advies en het
   terrein komen uit pidlane-caravan.js (caravanSchakel, caravanTerrein), ook
   als er alleen een rijsituatie aanstaat: één rekensom voor coach en beeld. */
function trekInvoer(ind, nu){
  const v=(typeof pidVals!=='undefined' && pidVals) ? pidVals : {}, H=(typeof pidHist!=='undefined' && pidHist) ? pidHist : {};
  const vers=function(p){ return (p && v[p]!==undefined && v[p]!==null && !isOud(p, nu) && isFinite(Number(v[p]))) ? Number(v[p]) : null; };
  const rij=function(rol){ return ind.trek.filter(function(t){ return t.rol===rol; })[0] || null; };
  const lastRij=rij('last'), speed=vers('010D'), rpm=vers('010C'), load=lastRij ? vers(lastRij.pid) : null;
  // Het pedaal vanaf zijn rust, of de gasklep op een benzinemotor (#743): dezelfde regel als de coach.
  const ftG=lees(function(){ return typeof vehicleFuelType==='function' ? vehicleFuelType() : null; }, 'brandstof');
  const gas=(typeof caravanPedaal==='function') ? lees(function(){ return caravanPedaal(vers, ftG==='diesel'); }, 'pedaal') : vers('0111');
  const throttle=gas, pedaal=gas;
  const trend=snelheidTrend(H['010D'], nu);
  const helling=lees(function(){ return (window.PLTelemetrie && PLTelemetrie.hellingVast) ? PLTelemetrie.hellingVast() : null; }, 'helling');
  const terrein=(speed!==null && typeof caravanTerrein==='function') ? lees(function(){ return caravanTerrein(load, speed, throttle, trend, helling); }, 'terrein') : null;
  const sb=lees(function(){ return (window.PLBerekend && PLBerekend.schakelBron) ? PLBerekend.schakelBron() : null; }, 'versnelling') || {};
  const ft=lees(function(){ return typeof vehicleFuelType==='function' ? vehicleFuelType() : null; }, 'brandstof');
  const schakel=(typeof caravanSchakel==='function') ? lees(function(){
    return caravanSchakel({ speed:speed, rpm:rpm, load:load, pedaal:pedaal, trend:trend, climb:terrein ? terrein.climb : null,
                            fuelType:ft, gear:sb.gear, ratios:sb.ratios });
  }, 'schakeladvies') : null;
  _staat.schakel=schakelStabiel(_staat.schakel, schakel, nu);
  const temps=[];
  ['koel','olie','inlaat','atf'].forEach(function(rol){
    const t=rij(rol); if(!t) return;
    // Een sensor die de auto niet heeft is geen rij met een streep (#748): weg,
    // behalve koelwater, dat er altijd hoort te staan.
    if(!trekRijTonen(rol, t.pid)) return;
    const x={ rol:rol, naam:t.naam, v:vers(t.pid), st:'geen', trend:null };
    if(x.v!==null) x.st=oordeel(t.pid, x.v);
    if(t.trend && t.pid){
      const tr=koelTrend(H[t.pid], nu);
      x.trend=tr;
      if(tr!==null){
        if(echtVerbonden() && (_sessie.maxTrend===null || tr>_sessie.maxTrend)) _sessie.maxTrend=tr;
        if(tr>=KOEL_TREND_WARN && x.v!==null && x.v>=KOEL_WARM){
          if(x.st==='ok') x.st='warn';
          if(x.st==='warn' || x.st==='danger') koelAlarm(x.v, tr, nu);
        }
      }
    }
    temps.push(x);
  });
  const vr=rij('verbruik'), lr=rij('laaddruk');
  return { terrein:terrein, helling:helling, schakel:_staat.schakel.toon, gear:sb.gear,
           last:lastRij && load!==null ? { v:load, st:oordeel(lastRij.pid, load) } : null, lastHist:lastRij ? H[lastRij.pid] : null,
           temps:temps, verbruik:vr && vers(vr.pid)!==null ? { v:vers(vr.pid), eenheid:vr.pid==='CA03' ? 'l/100' : 'l/u' } : null,
           laaddruk:lr ? vers(lr.pid) : null,
           coach:(typeof caravanActive!=='undefined' && caravanActive && typeof caravanCoach!=='undefined') ? caravanCoach : null,
           caravan:caravanInvoer(nu), nu:nu };
}
/* De caravanrit voor het paneel: alleen met de rijsituatie caravan of een
   lopende rit; beladen alleen krijgt geen ritregel. */
function caravanInvoer(nu){
  const loopt=caravanLoopt();
  let sit=false;
  try{ sit=(typeof situatieActief==='function') && situatieActief().some(function(x){ return x && x.id==='caravan'; }); }
  catch(e){ console.warn('PLVisueel: rijsituatie onleesbaar', e); }
  if(!loopt && !sit) return null;
  return { actief:loopt,
           sec:(loopt && typeof caravanStartTime!=='undefined') ? (nu-caravanStartTime)/1000 : 0,
           km:(loopt && typeof caravanKm!=='undefined') ? caravanKm : null,
           limiet:(typeof caravanSpeedLimit!=='undefined') ? caravanSpeedLimit : null };
}
/* Tik op de limiet: de volgende uit de rij (pidlane-caravan.js). */
function limiet(){
  try{ if(typeof caravanLimietWissel==='function') caravanLimietWissel(); }
  catch(e){ console.warn('PLVisueel: limiet wisselen mislukt', e); }
  const e=el('visTrek'); if(e) e._sleutel='';
  trekBij();
}
function trekBij(){
  const ind=_staat.ind, e=el('visTrek'), P=VP();
  if(!ind || !ind.trek || !e || !P) return;
  const m=P.trekModel(trekInvoer(ind, Date.now())), h=P.trekHtml(m);
  // Het Ritlandschap zet het advies zelf groot onder de helling (30-12-2026).
  try{ if(window.PLVisBeeld) PLVisBeeld.trek(m); }catch(e2){ console.warn('PLVisueel: rijadvies niet naar het landschap', e2); }
  if(e._sleutel!==h){ e.innerHTML=h; e._sleutel=h; }
}
/* Het volle scherm staand passend maken (19-11-2026). Loopt de inhoud
   onder de onderrand (trekpaneel + meter, grote letters op het toestel),
   dan krimpt de meter via --vis-pas tot alles in beeld staat; is er weer
   ruimte, dan groeit hij terug. In stapjes, zodat hij niet heen en weer
   springt. Puur: volPasStap(nu, over, bakHoogte in beeld). */
const VOL_PAS = { min:0.55, marge:8 };
function volPasStap(nu, over, bakH){
  if(!(bakH>0)) return nu;
  let z=nu;
  if(over>1) z=nu*(bakH-over-VOL_PAS.marge)/bakH;
  else if(over<-24 && nu<1) z=nu*(bakH+Math.min(-over-VOL_PAS.marge, bakH*0.2))/bakH;
  return Math.round(Math.max(VOL_PAS.min, Math.min(1, z))*1000)/1000;
}
function volPas(){
  try{
    const v=document.querySelector('.vis'), b=v && v.querySelector(':scope > .vis-bak');
    if(!v || !b) return;
    const aan=document.body.classList.contains('pl-vis-vol') && innerHeight>innerWidth && !v.querySelector('.vpf-hyper');
    const nu=parseFloat(v.style.getPropertyValue('--vis-pas'))||1;
    if(!aan){ if(nu!==1) v.style.removeProperty('--vis-pas'); return; }
    // Met het Kaartvak onderin ligt de ruimte vast, dus uitrekenen in plaats van
    // in stapjes: .vis-bak vult altijd alles, en dan groeit een meter die even
    // kromp nooit terug (gemeten 28-12-2026: hij bleef op 0,62 staan).
    if(window.PLVisKaart && PLVisKaart.actief()){
      const m=v.querySelector('.vis-meter'), cs=getComputedStyle(v);
      let vrij=v.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-12;
      v.querySelectorAll(':scope > .vis-onder, :scope > .vis-meldingen').forEach(function(k){ const h=k.getBoundingClientRect().height; if(h>0) vrij-=h+12; });
      const vol=m ? m.getBoundingClientRect().height/nu : 0;
      const p=vol>0 ? Math.round(Math.max(VOL_PAS.min, Math.min(1, vrij/vol))*1000)/1000 : nu;
      if(Math.abs(p-nu)>0.004) v.style.setProperty('--vis-pas', String(p));
      return;
    }
    // Gemeten tegen de veilige onderrand, niet tegen scrollHeight: in een
    // flexkolom telt de opvulling onderaan (de navigatiebalk) niet mee, dus
    // "niets te scrollen" kon toch onder de balk liggen (bproef-volscherm).
    const sab=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pl-sab'))||0;
    let laagst=0;
    v.querySelectorAll(':scope > .vis-bak, :scope > .vis-onder, :scope > .vis-meldingen').forEach(function(k){
      const r=k.getBoundingClientRect(); if(r.height>0) laagst=Math.max(laagst, r.bottom);
    });
    const over=Math.max(v.scrollHeight-v.clientHeight, Math.round(laagst-(v.clientHeight-sab-8)));
    const z=volPasStap(nu, over, b.getBoundingClientRect().height);   // de hoogte zoals hij nu in beeld staat
    if(z!==nu) v.style.setProperty('--vis-pas', String(z));
  }catch(e){ console.warn('PLVisueel: volle scherm passend maken mislukt', e); }
}
/* De rit-monitor onder de meter: alleen als hij aanstaat. */
function ritMonBij(){
  const e=el('visRitMon'), P=VP();
  if(!e || !P) return;
  const run=lees(function(){ return (window.PLRun && PLRun.staat) ? PLRun.staat() : null; }, 'PLRun.staat()');
  const r=run && run.monitor;
  let h='';
  if(r && r.aan && !r.stil){
    const M=window.PLMon || {}, W=window.PLWatch || {};
    const o=M._order || [];
    h=P.ritHtml(P.ritModel({ tests:W.tests, dekking:W._dekking, meldingen:o.length, draait:!!r.draait,
      ernstig:(typeof _MON_ERNSTIG!=='undefined') && o.some(function(k){ return _MON_ERNSTIG.test(k); }),
      mil:M.prev ? M.prev.mil : null, teller:M.prev ? M.prev.count : null,
      fase:typeof M._state==='function' ? (lees(function(){ return M._state().fase; }, 'rijfase') || '') : '' }));
  }
  if(e._sleutel!==h){ e.innerHTML=h; e._sleutel=h; }
}
function zetDash(id, d){ const e=el(id); if(e) e.setAttribute('stroke-dasharray', (Math.round(d*10)/10)+' 200'); }
function zetTekst(id, t){ const e=el(id); if(e && e.textContent!==t) e.textContent=t; }
function oordeel(pid, v){
  try{ const d=defVan(pid); return d ? pidOordeel(d,v,pid) : 'ok'; }
  catch(e){ console.warn('PLVisueel: oordeel voor '+pid+' mislukt', e); return 'ok'; }
}
function klasse(e, st){ if(!e) return; e.classList.remove('warn','danger','koud','geen'); if(st && st!=='ok') e.classList.add(st); }
function vers(id){ const e=el(id); if(e) e.classList.remove('leeg','oud'); }

/* Een plek opbouwen bij een (her)bouw: icoon of kort woord, eenheid, titel.
   Een gekozen plek krijgt de klasse "gekozen" (een stipje), zodat zichtbaar
   is dat hier niet de standaard staat. */
function plekOpbouw(r, pid){
  const def=pid ? defVan(pid) : null;
  const ic=pid ? (PLEK_ICOON[pid] || icoonUitNaam(def && def.name)) : (r.soort==='boog' ? PLEK_ICOON[r.keten[0]] : null);
  const i=el('visi-'+r.rol), n=el('visn-'+r.rol), e=el('vise-'+r.rol), p=el('visp-'+r.rol);
  if(i) i.innerHTML=ic ? icoonHtml(ic) : '';
  if(n) n.textContent=(r.rol==='vak') ? vakKop(pid, def) : (ic ? '' : kortNaam(def, 6));
  if(e) e.textContent=pid ? plekEenheid((eigenW(pid) || {}).eenheid || (def && def.unit)).slice(0, 10) : '';
  if(!p) return;
  let gekozen=false;
  try{ gekozen=!!basisKeuzes()['basis/'+r.rol]; }catch(x){ console.warn('PLVisueel: keuze van '+r.rol+' onleesbaar', x); }
  p.classList.toggle('gekozen', gekozen);
  const t=(pid ? naamVan(pid)+' ('+pid+')' : (r.rit ? 'Rit: kilometers en minuten' : 'Niet beschikbaar op deze auto'))+' — tik om te kiezen wat hier staat';
  if(p.tagName==='BUTTON') p.title=t; else p.insertAdjacentHTML('afterbegin','<title>'+esc(t)+'</title>');
}
// Een icoon uit de naam van een eigen of berekende sensor; null = geen.
function icoonUitNaam(naam){
  const n=String(naam||'');
  if(/olie|oil/i.test(n)) return 'olie';
  if(/koelw|coolant/i.test(n)) return 'koelwater';
  if(/brandstofpeil|tank|fuel level/i.test(n)) return 'brandstof';
  if(/accu|batter/i.test(n)) return 'accu';
  if(/band|tire|tyre/i.test(n)) return 'band';
  if(/turbo|laaddruk|boost/i.test(n)) return 'turbo';
  if(/verbruik/i.test(n)) return 'verbruik';
  return null;
}
// Het eerste woord van de naam, zonder "(berekend)", hoogstens `max` tekens.
function kortNaam(def, max){
  const w=String(def && def.name || '').replace(/\(.*?\)/g,'').trim().split(/\s+/)[0] || '';
  return w.length>max ? w.slice(0, max-1)+'.' : w;
}
function vakKop(pid, def){
  if(!pid) return 'RIT';
  if(pid==='CA09') return 'BEREIK';
  return kortNaam(def, 10).toUpperCase();
}
/* Het oordeel van een plek: koelwater, brandstof en accu met hun eigen regel
   (plekOordeel), de rest met de grenzen uit de PID-definitie. */
function plekStaat(pid, v, def){
  const n=Number(v);
  if(v===null || v===undefined || v==='' || !isFinite(n)) return 'geen';
  if(pid==='0105' || pid==='0167') return plekOordeel('koel', n, def);
  if(pid==='012F') return plekOordeel('tank', n, def);
  if(pid===ACCU_PID) return plekOordeel('accu', n, null, typeof pidVals!=='undefined' ? pidVals['010C'] : null);
  const o=oordeel(pid, n);
  return (o==='warn' || o==='danger') ? o : 'ok';
}
/* Het vak zonder sensor: de lopende rit (PLGarage), anders een streepje. */
function ritBij(){
  const ind=_staat.ind; if(!ind || ind.profiel || ind.plekken.vak) return;
  let r=null;
  try{ r=(window.PLGarage && typeof window.PLGarage.ritKort==='function') ? window.PLGarage.ritKort() : null; }
  catch(e){ console.warn('PLVisueel: rit onleesbaar voor het vak', e); }
  zetTekst('visv-vak', r ? plekGetal(r.km, 'km') : '—');
  zetTekst('vise-vak', r ? 'km · '+r.min+' min' : 'geen rit');
  klasse(el('visp-vak'), r ? 'ok' : 'geen');
}

/* Eén binnenkomende waarde. Aangeroepen vanuit applyG() zolang deze
   weergave open staat; zoekt zelf uit welke plek(ken) ervan afhangen. */
function bij(pid, val){
  const ind=_staat.ind; if(!ind) return;
  // De basismeter in de Hyperlane-schil: toeren, snelheid en gas voor de kleur
  if(!ind.profiel && window.PLHyperlane && typeof PLHyperlane.voed==='function'){
    try{ PLHyperlane.voed(pid, PLToon.waarde(pid, val), oordeel(pid, val)); }catch(e){ console.warn('PLVisueel: Hyperlane-schil voeden mislukt', e); }
  }
  if(ind.profiel && PF()){
    try{ PF().bij(ind.profiel.id, ind.profiel, pid, val, oordeel(pid, val)); }
    catch(e){ console.warn('PLVisueel: profiel '+ind.profiel.id+' bijwerken mislukt', e); }
    const pl=ind.profiel.plekken;
    if(pl && 'energie' in pl && (pid===pl.energie || pid===(pl.snel||'010D'))) energieProfielBij();
    if(ind.profiel.id==='klassiek' && (pid===pl.snel || pid===pl.toeren)) gearBij();
  }
  if(ind.naaldSoort==='vermogen' && (pid===ind.naald || pid===ind.midden)){
    vermogenBij(pid===ind.naald ? val : (typeof pidVals!=='undefined' ? pidVals[ind.naald] : null));
  } else if(pid===ind.naald){
    const max=ind.schaal.max, s=stand('toeren', val, max), st=oordeel(pid, val);
    const n=el('vis-naald'); if(n) n.style.transform='rotate('+s.hoek.toFixed(2)+'deg)';
    zetDash('vis-toerenboog', s.deel);
    klasse(el('visg-naald'), st); klasse(el('vis-toerenboog'), st);
    const pk=el('vis-piek');
    if(pk){
      let p=null;
      try{ p=slimPiek(pid); }catch(e){ console.warn('PLVisueel: slimPiek mislukt', e); }
      const pd=(p===null)?null:stand('toeren',p,max);
      // Zelfde regel als de tellerplaat: alleen als hij merkbaar boven de
      // naald ligt, anders leest hij als een tweede, tegenstrijdige waarde.
      if(!pd || pd.leeg || pd.deel-s.deel<1.5) pk.style.display='none';
      else { pk.style.display=''; pk.style.transform='rotate('+pd.hoek.toFixed(2)+'deg)'; }
    }
    if(!s.leeg) vers('visg-naald');
    schakelBij();
    // Het toerental beslist mee over de accu: laadt een draaiende dynamo?
    if(ind.lamp.volt) lampjesBij();
  }
  if(pid===ind.midden){ zetTekst('vis-snel', tekst('snel', val)); gearBij(); }
  PLEKKEN.forEach(function(r){ if(ind.plekken[r.rol]===pid) plekBij(r.rol, val); });
  if(pid===ind.lamp.belasting || pid===ind.lamp.accu || pid===ind.lamp.volt) lampjesBij();
}
/* De energiering van de hybride-weergave (#435): dezelfde rekensom als de
   vermogensnaald, dezelfde geleerde rust, een andere tekening. */
function energieProfielBij(){
  const ind=_staat.ind, pr=ind && ind.profiel;
  if(!pr || !pr.plekken || !('energie' in pr.plekken) || !PF() || typeof PF().energie!=='function') return;
  const ep=pr.plekken.energie, sp=pr.plekken.snel || '010D';
  const vraag=(ep && typeof pidVals!=='undefined') ? vraagUit(pidVals[ep], _staat.vraagLeer) : null;
  let laad=null;
  try{ laad=(typeof pidHist!=='undefined') ? laadUit(pidHist[sp], Date.now()) : null; }
  catch(e){ console.warn('PLVisueel: laadzone voor de energiering mislukt', e); }
  const nu=Date.now(), res=leesAandrijving();
  let versn=null;
  try{ versn=(typeof pidHist!=='undefined') ? versnellingUit(pidHist[sp], nu) : null; }
  catch(e){ console.warn('PLVisueel: versnelling uit de snelheid mislukt', e); }
  const pv=(typeof pidVals!=='undefined') ? pidVals : {};
  const soc=(typeof pv['015B']==='number') ? pv['015B'] : null;
  const extra={ aandeel:aandeelUit(_staat.aandeel), versnelling:versn,
                bereik:bereikUit(pv['CA09'], elektrischBereik(_staat.accuLeer, soc)) };
  // Eén gestabiliseerd rijbeeld (#717): de groene laadring alleen als het
  // beeld zelf "laden" zegt, niet bij elk vertragend monster.
  try{ if(window.PLAandrijving && typeof PLAandrijving.beweging==='function')
    _staat.beeld=PLAandrijving.beweging({ t:nu, toestand:res && res.toestand, vraag:vraag, laad:laad }, _staat.beeld); }
  catch(e){ console.warn('PLVisueel: rijbeeld niet bepaald — woord uit de toestand', e); _staat.beeld=null; }
  const beeld=_staat.beeld ? _staat.beeld.beeld : null;
  extra.beeld=beeld;
  if(beeld && beeld!=='laden' && laad) laad=0;
  try{ PF().energie(pr.id, pr, vermogenStand(vraag, laad), res, extra); }
  catch(e){ console.warn('PLVisueel: energiering bijwerken mislukt', e); }
}
/* De vermogensnaald bijwerken: bij een nieuwe pedaalwaarde én bij een nieuwe
   snelheid, want de laadzone komt uit de snelheid. Geen sleepwijzer: een
   piek in de vraag zegt achteraf niets. */
function vermogenBij(pedaal){
  const ind=_staat.ind; if(!ind) return;
  const vraag=vraagUit(pedaal, _staat.vraagLeer);
  let laad=null;
  try{ laad=(typeof pidHist!=='undefined' && ind.midden) ? laadUit(pidHist[ind.midden], Date.now()) : null; }
  catch(e){ console.warn('PLVisueel: laadzone uit de snelheid mislukt', e); }
  const s=vermogenStand(vraag, laad);
  const n=el('vis-naald'); if(n) n.style.transform='rotate('+s.hoek.toFixed(2)+'deg)';
  zetDash('vis-vraagboog', s.vraag); zetDash('vis-laadboog', s.laad);
  const g=el('visg-naald'); klasse(g, s.leeg ? 'geen' : 'ok');
  if(g) g.classList.toggle('laden', s.laden);
  const pk=el('vis-piek'); if(pk) pk.style.display='none';
  if(!s.leeg) vers('visg-naald');
}
function plekBij(rol, val){
  const ind=_staat.ind; if(!ind) return;
  const pid=ind.plekken[rol], def=defVan(pid), boog=(rol==='links' || rol==='rechts');
  // Het getal op de plek: pedaal vanaf de rust, tank gedempt — dezelfde regel
  // als Overzicht en Slim (PLToon). De naald rekent zelf met de ruwe waarde.
  val=PLToon.waarde(pid, val);
  // Het oordeel op de ruwe waarde; het getal en de boog in de eigen eenheid.
  const st=plekStaat(pid, val, def), w=eigenW(pid), u=(w && w.eenheid) || (def && def.unit);
  if(w) val=PLToon.omgerekend(val, w);
  const achter=boog ? boogAchter(u) : '';
  zetTekst('visv-'+rol, st==='geen' ? '—' : plekGetal(val, u, boog ? 4-achter.length : 5)+achter);
  const p=el('visp-'+rol); klasse(p, st); if(p) p.classList.remove('oud');
  if(boog){
    const sc=boogSchaal(pid, def), d=(st==='geen' || !sc) ? null : deel(val, sc[0], sc[1]);
    zetDash('viss-'+rol, d===null ? 0 : d);
  }
}

// De tik: tempo beoordelen, ouderdom tonen, meldingen bijwerken, en herbouwen
// als de indeling werkelijk veranderde. Dat laatste gebeurt zelden en maar
// één kant op: een PID die te traag bleek of een turbo die bewezen werd.
// Dof zetten, en tellen hoe vaak dat gebeurt: voor het sessiebewijs van
// "de meter knippert niet" (28-09-2026).
function dof(e, oud){
  if(oud && !e.classList.contains('oud')) _sessie.dof=(_sessie.dof||0)+1;
  e.classList.toggle('oud', oud);
}
function tik(){
  try{ sessieTik(Date.now()); }catch(e){ console.warn('PLVisueel: sessiebewijs', e); }
  if(!_staat.aan) return;
  rijVenster(Date.now());
  const ind=_staat.ind;
  if(ind && ind.naaldSoort==='vermogen' && ind.naald) beoordeelTempo(ind.naald);
  const nieuw=indeling();
  _staat.gebruik=gebruiktePids(nieuw);
  if(handtekening(nieuw)!==_staat.handtekening){
    const g=el('gGrid');
    // Een andere indeling omdat de sensorkeuze veranderde (een diagnose zette
    // sensoren aan) is gevraagd, geen knipperen: herbouwReden() beslist, net
    // als bij elke andere herbouw. Tot 09-10-2026 stond hier vast 'indeling',
    // en vijf diagnoses tegelijk gaven zo een FOUT op de knipperproef (#457).
    if(g && typeof pidViewMode!=='undefined' && pidViewMode==='visueel'){
      bouw(g, selectieSleutel()!==_staat.selectie ? undefined : 'indeling'); return;
    }
  }
  const nu=Date.now(), I=_staat.ind; if(!I) return;
  const ng=el('visg-naald'); if(ng && I.naald) dof(ng, isOud(I.naald, nu));
  PLEKKEN.forEach(function(r){ const p=el('visp-'+r.rol), pid=I.plekken[r.rol]; if(p && pid) dof(p, isOud(pid, nu)); });
  if(I.profiel && PF()){ try{ PF().dof(I.profiel.id, I.profiel, function(p){ return isOud(p, nu); }); }catch(e){ console.warn('PLVisueel: profiel dof zetten', e); } }
  // De toestand in het midden verandert ook zonder nieuwe pedaalwaarde. De
  // tellers van de tegels lopen hier, één keer per seconde, en niet in bij():
  // die komt tientallen keren per seconde en zou de rijtijd scheef tellen.
  if(I.profiel && I.profiel.plekken && 'energie' in I.profiel.plekken){
    const res=leesAandrijving(), t=res && res.toestand, pv=(typeof pidVals!=='undefined') ? pidVals : {};
    _staat.aandeel=aandeelBij(_staat.aandeel, t, nu);
    _staat.accuLeer=accuLeerBij(_staat.accuLeer, t, pv['015B'], pv['010D'], nu);
  }
  if(I.profiel) energieProfielBij();
  ritBij();
  meldBij(); lampjesBij(); trekBij(); ritMonBij(); volPas(); gearBij(); bandenBij(); schakelBij(); schakelMenu();
}

// De bevindingenbalk bovenaan de live view verhuist naar het meldingenvak
// zolang deze weergave open staat; renderCorrelationBanner() kijkt daarvoor
// zelf naar pidViewMode. Na elke wissel één keer opnieuw tekenen, anders
// blijft de balk staan (of weg) tot de volgende nieuwe bevinding.
function balkBij(){
  try{ renderCorrelationBanner(typeof _bevToon!=='undefined' ? _bevToon : []); }
  catch(e){ console.warn('PLVisueel: bevindingenbalk bijwerken mislukt', e); }
}
// body.pl-visueel: zolang deze weergave in beeld is verbergt pidlane.css wat
// hier al op de rail of in de lampjes staat (de zwevende pillen van
// rit-monitor en recorder, de waakstrook, de aandrijfbalk).
function lichaam(aan){
  try{ if(typeof document!=='undefined' && document.body) document.body.classList.toggle('pl-visueel', aan); }
  catch(e){ console.warn('PLVisueel: body-klasse zetten mislukt', e); }
}
function start(){
  if(_staat.aan) return;
  lichaam(true);
  _staat.aan=true; _staat.start=Date.now(); _staat.traag=new Set(); _staat.handtekening=''; _staat.vraagLeer={ min:null, max:null }; _staat.aandeel=null; _staat.accuLeer=null; _staat.beeld=null;
  try{ _staat.profiel=PF() ? PF().lees(leesMotor()) : 'basis'; }catch(e){ console.warn('PLVisueel: profielkeuze onleesbaar', e); _staat.profiel='basis'; }
  _staat.rijdtSinds=0; _staat.laatsteTik=0; _staat.pauze=null; _staat.gebouwd=false;
  // Meteen de indeling kennen: remt() leest hem, en een lege set zou in de
  // eerste pollronde ook de PIDs remmen die er straks wél op staan.
  _staat.ind=indeling(); _staat.gebruik=gebruiktePids(_staat.ind);
  _staat.timer=setInterval(function(){ try{ tik(); }catch(e){ console.warn('PLVisueel: tik mislukt', e); } }, VIS_TIK_MS);
  balkBij();
}
function stop(){
  const was=_staat.aan;
  _staat.aan=false;
  lichaam(false);
  popWeg(); _popGezien=null;
  try{ if(window.PLVisThema) PLVisThema.uit(); }catch(e){ console.warn('PLVisueel: volledig scherm sluiten mislukt', e); }
  if(_staat.timer){ clearInterval(_staat.timer); _staat.timer=null; }
  _staat.ind=null; _staat.gebruik=new Set();
  if(was) balkBij();
}

window.PLVisueel = {
  caravanInvoer:caravanInvoer,   // de rit-pil buiten Slim visueel leest dezelfde bron (pidlane-totalcheck.js)
  G:G, REM_MS:VIS_REM_MS, TRAAG_MS:VIS_TRAAG_MS, MIN_N:VIS_MIN_N, AANLOOP_MS:VIS_AANLOOP_MS,
  PLEKKEN:PLEKKEN, BOOG_SCHAAL:BOOG_SCHAAL, HOOFD:HOOFD, SCHAAL:SCHAAL,
  schaalVoor:schaalVoor, aandrijfLampjes:aandrijfLampjes, lampHtml:lampHtml, lampTik:lampTik, reserveKetens:reserveKetens, accuGetal:accuGetal, VIS_ACCU_VERGEET_MS:VIS_ACCU_VERGEET_MS, open:open,
  stand:stand, tekst:tekst, plekOordeel:plekOordeel, plekGetal:plekGetal, plekEenheid:plekEenheid, boogSchaal:boogSchaal, getalKan:getalKan,
  plekKeten:plekKeten, plekStaat:plekStaat, kandidatenPlek:kandidatenPlek, zonderSchaal:zonderSchaal, toonWeergave:toonWeergave, eigenW:eigenW,
  VERMOGEN:VERMOGEN, VRAAG_KETEN:VRAAG_KETEN, naaldSoort:naaldSoort, vraagUit:vraagUit, laadUit:laadUit, vermogenStand:vermogenStand,
  versnellingUit:versnellingUit, aandeelBij:aandeelBij, aandeelUit:aandeelUit, accuLeerBij:accuLeerBij, elektrischBereik:elektrischBereik, bereikUit:bereikUit,
  wijzerplaat:wijzerplaat, boogPad:boogPad, hoekPlek:hoekPlek, boogHoeken:boogHoeken,
  indeling:indeling, gebruiktePids:gebruiktePids, herbouwKeuze:herbouwKeuze, gemetenTempo:gemetenTempo, beoordeelTempo:beoordeelTempo,
  meldingen:meldingen, schakel:schakel, wisselSchakel:wisselSchakel, schakelAan:schakelAan, schakelStand:schakelStand, schakelMenu:schakelMenu, SCHAKEL_SLEUTEL:SCHAKEL_SLEUTEL,
  TREK:TREK, TREK_SITUATIES:TREK_SITUATIES, trekIndeling:trekIndeling, koelTrend:koelTrend, trekAan:trekAan, snelheidTrend:snelheidTrend, schakelStabiel:schakelStabiel, volPasStap:volPasStap, volPas:volPas, trekRijTonen:trekRijTonen, popKies:popKies, popTik:popTik, popWeg:popWeg, limiet:limiet,
  nodigePids:nodigePids, zorgPids:zorgPids, bandenBij:bandenBij, gearTekst:gearTekst, logoZien:logoZien,
  sessie:sessie, ritOordeel:ritOordeel, trekOordeel:trekOordeel, rustOordeel:rustOordeel, herbouwKlant:herbouwKlant, maat:maat,
  rijVenster:rijVenster, VENSTER_MS:VIS_VENSTER_MS, koelAlarm:koelAlarm, ALARM_MS:ALARM_MS, _nieuweSessie:function(){ _sessie=leegSessie(); _laatsteAlarm=0; },
  remt:remt, isOud:isOud, bouw:bouw, bij:bij, tik:tik, start:start, stop:stop,
  volgende:volgende, wissel:wissel, veegRichting:veegRichting, veegMag:veegMag, sleepAan:sleepAan, profiel:profielNu, kiesPlek:kiesPlek, kandidaten:kandidaten, profielOpts:profielOpts,
  ververs:function(){ if(!_staat.aan) return; _staat.meldSleutel=''; meldBij(); },
  staat:function(){ return { aan:_staat.aan, start:_staat.start, traag:Array.from(_staat.traag),
                             turboVast:_staat.turboVast, gebruik:Array.from(_staat.gebruik), ind:_staat.ind, rijdtSinds:_staat.rijdtSinds }; }
};
// De menuschakelaar meteen goed zetten, ook als Visueel nog nooit open was.
if(typeof document!=='undefined' && document.readyState==='loading') document.addEventListener('DOMContentLoaded', schakelMenu, { once:true });
else schakelMenu();
})();
