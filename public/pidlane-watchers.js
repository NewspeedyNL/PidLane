// pidlane-watchers.js — Laag B v2: passieve watchers + voorwaarde-gestuurde testbatterij
// Kernprincipe "doorstappen": elke test verklaart zélf wanneer hij geldig is
// (rij-fase, motortemp, benodigde PIDs, minimale duur in die fase). Klopt de
// voorwaarde niet, dan wordt de test overgeslagen en gaat de ronde door naar
// de volgende — geen valse meldingen uit een verkeerde context. Voorbeeld:
// "toerental stabiel" draait alleen bij CONSTANTE snelheid; bij stilstand
// stapt hij door en draait dáár de stationair-batterij.
//   • Leest ALLEEN pidHist/pidVals — nooit zelf I/O op de bus.
//   • Uitval is CADANS-RELATIEF (fase 4): de drempel volgt het pollinterval
//     van de PID zelf via window.PLSched. Een vaste 8s-drempel maakte de hele
//     TRAAG-klasse (10s) gegarandeerd vals en zette de ZELDEN-klasse (60s)
//     juist permanent buiten beeld. Bovendien telt alleen "gevraagd en niets
//     terug" als uitval — niet stilte die de scheduler zelf veroorzaakte.
//   • Edge-triggered met cooldown per test: één melding per voorval.
//   • Events → PLMon (Laag A): zelfde samenvouwing, rapport en AI-context.
//   • Dekking wordt bijgehouden: het eindrapport meldt welke tests deze rit
//     wél/niet aan bod kwamen (n.v.t. ≠ geslaagd).
// Vereist: pidlane-monitor.js (PLMon) eerst geladen.
(function(){
'use strict';

// Het laadoordeel over het venster van de watcher: gemiddelden van de
// gevraagde laadspanning (30 s) en de laatste laadtoestand (60 s) van de
// eigen sensoren met die rol. null = de auto zegt er niets over.
function laadOordeelVenster(c, gem){
  try{
    if(!window.PLEigen || !PLEigen.laadOordeel || !PLEigen.laadCodes) return null;
    const lc=PLEigen.laadCodes(), gw=lc.gevraagd ? c.win(lc.gevraagd,30000) : [], sw=lc.soc ? c.win(lc.soc,60000) : [];
    if(gw.length<2 && !sw.length) return null;
    return PLEigen.laadOordeel({ u:gem, rpm:c.val('010C'), gevraagd:gw.length>=2 ? gw.reduce((a,b)=>a+b,0)/gw.length : null, soc:sw.length ? sw[sw.length-1] : null });
  }catch(e){ console.warn('watchers: laadoordeel', e); return null; }
}

// ── Overbrenging: schakelmoment herkennen (fase 4) ─────────────────
// De 'constant'-fase kijkt alleen naar de snelheidshelling en ziet een
// schakelmoment dus niet. Op de i20 gaf een doodnormale terugschakeling bij
// 25 km/h een toerentalspreiding van 896 rpm en 132% ratiodrift — beide
// tests sloegen aan op gezond rijgedrag.
// Bij een vaste versnelling is rpm/snelheid constant, dus daarop normaliseren
// we. Een schakeling is één STAP naar een nieuwe stabiele waarde; slip is een
// geleidelijke DRIFT. Die twee scheiden we hier expliciet.

function _overbrenging(rpm, spd){
  // rpm en spd zijn óf tijd-uitgelijnde paren (zie _paren), óf twee losse
  // reeksen van gelijke lengte (oude aanroep, nog gebruikt door tests).
  const n=Math.min(rpm.length, spd.length);
  if(n<6) return null;
  const r=rpm.slice(-n), v=spd.slice(-n), rat=[];
  for(let i=0;i<n;i++){ if(v[i]>=5) rat.push(r[i]/v[i]); }
  if(rat.length<6) return null;
  const med=a=>{ const z=a.slice().sort((x,y)=>x-y); return z[Math.floor(z.length/2)]; };
  // 04-10-2026 — SCHAKELEN OVER MEERDERE METINGEN. Hier stond de grootste
  // sprong tussen twee BUURmetingen. Bij een poll van 250 ms duurt een
  // schakeling (koppeling in, toerental zakt, koppeling uit) drie tot vijf
  // metingen; elke stap bleef dan onder 12% terwijl de verhouding in totaal
  // 30-40% verschoof. Gevolg: "geschakeld" bleef false, en RPM_CONST en
  // RATIO_CONST meldden onrust of slip terwijl er gewoon geschakeld werd.
  // Nu: de grootste verandering over hoogstens schakelSpan metingen. Een
  // misfire of slip bij constante snelheid haalt geen 12% binnen ~1 s, want
  // de wielen houden het toerental vast.
  let stap=0;
  for(let i=1;i<rat.length;i++)
    for(let j=Math.max(0,i-_SCHAKEL_SPAN);j<i;j++)
      stap=Math.max(stap, Math.abs(rat[i]-rat[j])/Math.max(0.001,rat[j]));
  // spreiding via IQR: ongevoelig voor de ene uitschieter van een overgang
  const q=rat.slice().sort((a,b)=>a-b), m=q.length, mid=med(rat)||1;
  const spreidPct=(q[Math.floor(3*m/4)]-q[Math.floor(m/4)])/mid*100;
  // trend: mediaan van het eerste derde deel t.o.v. het laatste derde deel
  const d=Math.max(2,Math.floor(m/3));
  const vroeg=med(rat.slice(0,d)), laat=med(rat.slice(-d));
  const driftPct=(laat-vroeg)/Math.max(0.001,vroeg)*100;
  return { geschakeld: stap>0.12, spreidPct, driftPct, n:rat.length };
}
const _SCHAKEL_SPAN=4;
const _pv=p=>[p.rpm, p.spd];

// Toerental en snelheid op TIJD koppelen, niet op volgorde. Tot 04-10-2026
// legden de tests de laatste n toerentallen naast de laatste n snelheden;
// lopen die twee op een ander pollritme, dan hoort meting i van de een niet
// bij meting i van de ander en is de verhouding ruis. Zelfde grens als
// PLGear: hoogstens 800 ms uit elkaar.
function _paren(hRpm, hSpd, vanaf){
  const R=(hRpm||[]).filter(x=>x.t>vanaf), S=(hSpd||[]).filter(x=>x.t>vanaf-800);
  const rpm=[], spd=[];
  if(!S.length) return { rpm, spd };
  let j=0;
  for(const a of R){
    while(j+1<S.length && Math.abs(S[j+1].t-a.t)<=Math.abs(S[j].t-a.t)) j++;
    if(Math.abs(S[j].t-a.t)<=800){ rpm.push(a.v); spd.push(S[j].v); }
  }
  return { rpm, spd };
}

const PLWatch = {
  cfg: {
    tickMs: 2000,
    // stilNaMs is nog slechts de terugval als PLSched ontbreekt; normaal geldt
    // max(stilMinMs, stilFactor x eigen pollinterval).
    stilNaMs: 8000, stilMinMs: 8000, stilFactor: 3, buitenBeeldFactor: 2.5,
    minSamples: 5, busStilFractie: 0.7,
    // Na een pauze (app weg, ELM-herinitialisatie) telt stilte pas vanaf
    // het einde van die pauze plús deze marge: de pollronde moet de hele
    // lijst weer rond krijgen, en de trage groep kwam op 26-09 pas na ~40 s.
    herstelMs: 20000,
    // refVarMin was 40 rpm: dat haalt een motor bij constant rijden al op
    // wegdek en wind, terwijl de inlaatdruk of de snelheid dan op hele
    // eenheden terecht gelijk blijft. Een echt vastgelopen sensor staat ook
    // stil bij 200 rpm én 8% verschil, dus de vangst kost dit niets.
    flatMinN: 8, flatMinMs: 6000, refVarMin: 200, refVarRel: 0.08,
    // zo lang na een schakelmoment (of koppeling in / neutraal) zwijgen de
    // aandrijflijn-tests en de bevroren-waarde-watcher; hun vensters zijn
    // 5-6 s, dus 8 s laat de overgang er helemaal uit lopen.
    schakelRustMs: 8000, gasLosLoad: 15,
    thermoRijMs: 8*60000,
    cooldownMs: 60000, testCooldownMs: 120000,
    // 0142 stond op 2 V/s. Een slimme dynamo springt van 12,6 naar 14,8 V in
    // één stap (terugwinnen bij gas los), en bij starten zakt de spanning in
    // minder dan een seconde 3 V — allebei echt, geen bedrading.
    piekLimiet: { '0105':4, '010F':6, '0146':4, '015C':5, '0142':4 },
    dynamisch: ['010C','010D','0104','0111','010B','0110']
  },

  _timer:null, _seen:{}, _cool:{}, _flatCand:{}, _trimSinds:null, _busStil:false,
  _pauze:null, _pauzeEinde:0, _vorigeTik:0,
  _fase:'onbekend', _faseSinds:0,
  _dekking:{},            // testId → { runs:n, hits:n }
  _ritStart:0, _startECT:null, _thermoGemeld:false,
  _schakelT:0, _gearVorig:null, _rijMs:0,

  // ═══════ TESTBATTERIJ — elk item verklaart z'n eigen voorwaarden ═══════
  // fase: in welke rij-fase(s) de test geldig is (null = elke fase)
  // warm: true = alleen bedrijfswarm (ECT≥65), false = alleen koud, null = n.v.t.
  // pids: welke PIDs met verse data aanwezig moeten zijn
  // duurMs: hoe lang de fase minimaal moet aanhouden vóór meten (in-schakel-rust)
  // check(c): null = geslaagd/geen bevinding; string = melding
  tests: [
    // hybride: de motor ontkoppelt of staat stil, ook zonder e-CVT (#589) —
    // tot 22-10-2026 hield "hybride ⇒ cvt" deze twee tegen, dat doet nu dit.
    { id:'RPM_CONST', naam:'toerentalstabiliteit bij constante snelheid', voorwaarden:{ cvt:{ is:false, gangbaar:true }, hybride:{ is:false, gangbaar:true } },
      fase:['constant'], warm:null, pids:['010C','010D'], duurMs:5000, aandrijving:true,
      // Rauwe max-min op het toerental weet niet dat een hoger toerental bij
      // een hogere snelheid gewoon klopt: bij 22->29 km/h gaf dat 558 rpm
      // "onrust" terwijl de overbrenging keurig vlak lag (4%).
      check(c){
        const p=c.paren(5000), g=_overbrenging(p.rpm, p.spd);
        if(!g || c.val('010D')<=30) return null;
        if(g.geschakeld) return null;              // schakelen is geen defect
        if(g.spreidPct>15) return `toerental onrustig bij constante snelheid (rpm/snelheid varieert ${Math.round(g.spreidPct)}%) — kan wijzen op overslaan of slippende koppeling/omvormer`;
        return null; } },

    { id:'RATIO_CONST', naam:'overbrengingsverhouding bij constante snelheid', voorwaarden:{ cvt:{ is:false, gangbaar:true }, hybride:{ is:false, gangbaar:true } },
      // Een CVT verandert zijn overbrenging bij constante snelheid (#532).
      fase:['constant'], warm:null, pids:['010C','010D'], duurMs:6000, aandrijving:true,
      // Slip = de verhouding DRIJFT geleidelijk weg. Schakelen = één stap naar
      // een nieuwe stabiele waarde. De oude test kende dat verschil niet en
      // vuurde op elke schakeling; bovendien was 10% veel te krap — normaal
      // rijden gaf met de oude max-min-maat al 6-9%.
      check(c){
        const p=c.paren(6000), g=_overbrenging(p.rpm, p.spd);
        if(!g || c.val('010D')<40) return null;
        if(g.geschakeld) return null;
        if(Math.abs(g.driftPct)>15) return `rpm/snelheid-verhouding drijft ${Math.round(g.driftPct)}% bij constante snelheid zonder schakelmoment — indicatie slip (koppeling/omvormer)`;
        return null; } },

    { id:'STAT_RPM', naam:'rustig stationair',
      fase:['stationair'], warm:true, pids:['010C','0104'], duurMs:5000,
      // max-min kan een WEGZAKKEND fast-idle niet onderscheiden van een
      // schokkend stationair: een monotone daling 1050->660 geeft 392 "schommeling".
      // Ruw stationair oscilleert (richtingswisselingen ~50-60% van de overgangen),
      // een fast-idle-daling niet (~0%). Daarom eerst het karakter, dan de omvang.
      check(c){ const r=c.win('010C',5000); if(r.length<8) return null;
        const d=[]; for(let i=1;i<r.length;i++) d.push(r[i]-r[i-1]);
        if(d.length<2) return null;
        let omk=0; for(let i=1;i<d.length;i++) if(d[i]*d[i-1]<0) omk++;
        const omkPct=omk/(d.length-1);
        if(omkPct<0.25) return null;   // monotone trend (fast-idle zakt weg)
        // OMVANG via IQR, niet via max-min: één losse uitschieter (parse-hik,
        // opstarttransient) geeft max-min ~380 terwijl de motor rustig loopt.
        // IQR laat zich daar niet door verstoren: 2 rpm bij een piek in een
        // vlakke reeks, 160 rpm bij écht ruw stationair.
        //
        // 20-10-2026 (#567) — EERST HET VERLOOP ERUIT. De richtingstoets
        // hierboven vangt alleen een ZUIVER dalend toerental. Na een stop
        // zakt het van rijden naar stationair met ruis erop, en dan haalt het
        // de 25% wisselingen gewoon (rit van 20-10, 19:02: 238 rpm, 26%). De
        // IQR mat dan het wegzakken zelf. Daarom een kwadratisch verloop door
        // het venster leggen en de IQR nemen van wat eromheen schommelt:
        // een daling met ruis houdt ~25 rpm over, ruwloop (heen en weer van
        // monster tot monster) ~200 en een trage pendel van de
        // stationairregeling ~100. Kwadratisch en niet lineair: een
        // wegzakkend toerental is een kromme, en een rechte lijn laat de
        // bocht als "schommeling" achter.
        // Een losse uitschieter (parse-hik) trekt zo'n fit scheef en laat dan
        // zelf "schommeling" achter; daarom eerst wat ver buiten de ruwe reeks
        // valt eruit (3× de IQR, Tukeys "far out"). Bij een daling of echte
        // ruwloop is de ruwe IQR groot genoeg dat er niets afvalt.
        const iqr=a=>{ const z=a.slice().sort((x,y)=>x-y), m=z.length; return [z[Math.floor(m/4)], z[Math.floor(3*m/4)]]; };
        const [q1,q3]=iqr(r), hek=3*(q3-q1);
        const pt=r.map((v,i)=>[i,v]).filter(([,v])=>v>=q1-hek && v<=q3+hek);
        const n=pt.length, xm=pt.reduce((a,[i])=>a+i,0)/n, S=[0,0,0,0,0], T=[0,0,0];
        pt.forEach(([i,v])=>{ const x=i-xm; let p=1; for(let k=0;k<5;k++){ S[k]+=p; p*=x; } T[0]+=v; T[1]+=v*x; T[2]+=v*x*x; });
        const M=[[S[0],S[1],S[2]],[S[1],S[2],S[3]],[S[2],S[3],S[4]]];
        const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
        const D=det(M);
        const kc=[0,1,2].map(j=>det(M.map((rij,i)=>rij.map((v,k)=>k===j?T[i]:v)))/D);
        const [r1,r3]=iqr(pt.map(([i,v])=>{ const x=i-xm; return v-(kc[0]+kc[1]*x+kc[2]*x*x); }));
        const spread=r3-r1;
        if(!(spread>60)) return null;   // ook NaN (D=0) is geen bevinding
        // 28-08-2026 — DE AIRCO. Op de rit van 27-08 gaf deze test twee keer
        // "ruw stationair" (65 en 193 rpm) terwijl het de airco was die in- en
        // uitschakelde: de compressor koppelt in, het toerental zakt, de
        // stationairregeling compenseert. De MÉTING klopte; de verdachtenlijst
        // eronder niet, en die komt in een klantrapport terecht. Een monteur
        // naar valse lucht, bobines en bougies sturen voor een normaal
        // werkende airco is duurder dan geen melding.
        //
        // Waarom hier nog GEEN automatisch onderscheid: een inkoppelende
        // compressor is te herkennen aan een sprong in de motorbelasting, maar
        // valse lucht geeft óók belastingvariatie. Waar die grens ligt is
        // zonder metingen aan een auto met een schakelende airco niet te
        // zeggen, en een gegokte drempel zou echte ruwloop gaan verbergen —
        // dat is een duurdere fout dan deze. Zie issue #30 en de CAMPAGNE:
        // de gemeten belastingspreiding gaat daarom mee in de melding, zodat
        // de volgende rit de cijfers oplevert om dat onderscheid wél te maken.
        const bl=c.win('0104',5000);
        let blTekst='';
        if(bl.length>=4){
          const b2=bl.slice().sort((a,b)=>a-b), bn=b2.length;
          blTekst=`, motorbelasting varieert ${Math.round(b2[Math.floor(3*bn/4)]-b2[Math.floor(bn/4)])}%`;
        }
        return `ruw stationair: toerental schommelt ${Math.round(spread)} rpm rond zijn verloop (IQR, ${Math.round(omkPct*100)}% richtingswisselingen${blTekst}) — een in- en uitschakelende airco geeft ditzelfde beeld: zet die eerst uit en kijk of het blijft. Blijft het, denk dan aan valse lucht, bobine/bougie of stationairregeling`;
        } },

    { id:'STAT_MAP', naam:'inlaatdruk bij stationair (vacuüm)', voorwaarden:{ diesel:{ is:false, gangbaar:true } },
      // Een diesel heeft geen gasklep en geen vacuüm (#532).
      fase:['stationair'], warm:true, pids:['010B','0111','0106'], duurMs:5000,
      // guard: alleen met gesloten gasklep én aanwezige trims (benzine-smoorklepmotor);
      // een diesel heeft stationair vrijwel buitendruk en zou vals alarmeren.
      check(c){ if(c.val('0111')>10) return null;
        const m=c.win('010B',5000); if(m.length<4) return null;
        const gem=m.reduce((a,b)=>a+b,0)/m.length;
        if(gem>55) return `inlaatdruk stationair gemiddeld ${Math.round(gem)} kPa (verwacht ±25-45) — indicatie vacuümlek of lage compressie`;
        return null; } },

    { id:'ACCEL_LOAD', naam:'belastingrespons bij accelereren',
      fase:['accelereren'], warm:null, pids:['0104','0111'], duurMs:2500, aandrijving:true,
      check(c){ const th=c.win('0111',3000), ld=c.win('0104',3000);
        if(th.length<3||ld.length<3) return null;
        const thGem=th.reduce((a,b)=>a+b,0)/th.length;
        if(thGem>30 && Math.max(...ld)<35) return `motorbelasting blijft achter (max ${Math.round(Math.max(...ld))}%) bij ${Math.round(thGem)}% gaspedaal — MAF/MAP leest mogelijk te laag`;
        return null; } },

    { id:'LAADSPANNING', naam:'laadspanning bij draaiende motor',
      fase:null, warm:null, pids:['0142','010C'], duurMs:0,
      // 04-10-2026 — SLIMME LAADREGELING: een gestuurde dynamo laadt bij een
      // volle accu bewust 12,5-13 V. 16-10-2026 (#531/#532): het oordeel komt
      // nu uit één functie, PLKenmerk.laadspanning(): de gevraagde laadspanning
      // als de auto die geeft, anders 13,2 V alleen bij een gewone dynamo en
      // altijd fout onder 12,2 of boven 15,2 V. Gemiddeld over 30 s.
      // 25-10-2026 (PLAccu): de motor moet het HELE venster draaien. Na een
      // i-stop zaten er 20 s motor-uit (12,0 V met licht en blower) en de
      // startdip in, en dat gemiddelde heette "de dynamo laadt niet". Een
      // fout wordt pas een melding bij een tweede bewijs (PLAccu.bewijs).
      check(c){ if(c.val('010C')<500) return null;   // motor moet draaien
        const rw=c.win('010C',30000); if(rw.length<2 || Math.min(...rw)<500) return null;
        const v=c.win('0142',30000); if(v.length<4) return null;
        const gem=v.reduce((a,b)=>a+b,0)/v.length;
        if(!window.PLKenmerk){
          if(gem<12.7) return `laadspanning laag: gemiddeld ${gem.toFixed(1)} V over 30 s bij draaiende motor`;
          return gem>15.2 ? `laadspanning hoog: gemiddeld ${gem.toFixed(1)} V — spanningsregelaar verdacht` : null;
        }
        const laad=laadOordeelVenster(c, gem);
        const r=PLKenmerk.laadspanning(gem, c.val('010C'), { laad, prof:PLKenmerk.live(), temp:c.val('0146') });
        if(!r || r.niveau==='ok') { PLKenmerk.wisNotitie('watch_LAADSPANNING'); return null; }
        if(r.niveau==='onbeslist'){ PLKenmerk.noteer('watch_LAADSPANNING', 'laadspanning bij draaiende motor', r.geldt); return null; }
        if(window.PLAccu && r.niveau==='fout'){
          const b=PLAccu.bewijs(laad && laad.staat==='laadt_niet' ? 'gevraagd' : (r.hard ? 'hard' : 'laadspanning'), r.tekst);
          if(!b || !b.ja){ PLKenmerk.noteer('watch_LAADSPANNING', 'laadspanning bij draaiende motor — eerste aanwijzing, wacht op een tweede bewijs', r.geldt); return null; }
        }
        return `${r.tekst} (gemiddeld over 30 s)`; } },

    { id:'O2_ACTIVITEIT', naam:'lambdasonde-activiteit (warm stationair)', voorwaarden:{ breedband_b1s1:{ is:false, gangbaar:true } },
      // 0114 op een breedbandauto is een plaatshouder, geen luie sonde (#532).
      fase:['stationair'], warm:true, pids:['0114','010C'], duurMs:10000,
      check(c){ const o=c.win('0114',10000); if(o.length<8) return null;
        if(Math.max(...o)-Math.min(...o)<0.2) return `lambdasonde B1S1 nauwelijks actief (spreiding ${(Math.max(...o)-Math.min(...o)).toFixed(2)} V over 10s) — luie of vlakke sonde`;
        return null; } },

    { id:'ECT_HOOG', naam:'oververhittingsbewaking',
      fase:null, warm:null, pids:['0105'], duurMs:0,
      // 04-10-2026 — 108 °C was te krap. VAG (G62/G83 met kenveldthermostaat)
      // en BMW laten de motor bij deellast bewust 105-112 °C draaien; dat gaf
      // een rode melding op een gezonde motor. Boven 112 °C moet het nu 20 s
      // aanhouden (een korte piek na stilstaan is nawarmte), boven 118 °C is
      // het meteen raak: daar zit je dicht bij het kookpunt onder druk.
      check(c){ const t=c.val('0105'), GRENS=112, DIRECT=118;
        if(typeof t!=='number' || t<=GRENS) return null;
        // hoe lang staat hij al boven 112? Terug langs de reeks zolang dat zo
        // is. Het venster is 90 s zodat ook een trage poll (koelwater elke
        // 60 s) twee metingen haalt.
        const w=c.winT('0105',90000); let i=w.length-1;
        while(i>0 && w[i-1].v>GRENS) i--;
        const aanhoudend = w.length>=2 && w[w.length-1].t-w[i].t>=20000;
        if(t>DIRECT || aanhoudend) return `koelwater ${t}°C — oververhitting, direct aandacht`;
        return null; } }
  ],

  boot(){
    if (this._timer) return;
    // Meettimer (PLRust.meet, #691): alleen in beeld of met een verbinding.
    const t=()=>{ try{ this._tick(); }catch(e){ console.warn('this._tick mislukt:', e); } };
    this._timer = (typeof window!=='undefined' && window.PLRust) ? PLRust.meet(this.cfg.tickMs, t, 'watchers') : setInterval(t, this.cfg.tickMs);
  },

  _actief(){ return !!(window.PLMon && window.PLMon.active); },

  // ── cadans uit het scheduler-register (fase 4) ──────────────────────
  // Geen register (oude index.html) -> null, en we vallen terug op het
  // oude gedrag. Zo blijft dit bestand los inzetbaar.
  _verwacht(pid){
    try{
      const S=window.PLSched;
      if(S && typeof S.interval==='function'){
        const v=S.interval(pid);
        if(typeof v==='number' && v>0 && v<999999) return v;
      }
    }catch(e){ console.warn('PLSched.interval mislukt:', e); }
    return null;
  },
  // Hoe lang mag deze PID stil zijn voordat het opvalt?
  _stilDrempel(pid){
    const v=this._verwacht(pid);
    if(v===null) return this.cfg.stilNaMs;
    return Math.max(this.cfg.stilMinMs, v*this.cfg.stilFactor);
  },
  // Is deze PID ECHT gevraagd en bleef het antwoord uit? Dat is het enige
  // harde bewijs van uitval. Stilte alleen betekent meestal "nog niet due".
  _echtGevraagd(pid, drempel){
    const S=window.PLSched;
    if(!S || typeof S.laatstePoging!=='function') return true;  // geen register
    try{
      if(typeof S.dood==='function' && S.dood(pid)) return false; // gesnoeid: stilte verwacht
      const pog=S.laatstePoging(pid)||0, ok=S.laatsteSucces(pid)||0;
      if(!pog) return false;                       // nooit gevraagd -> geen oordeel
      return (pog-ok) > drempel*0.5;
    }catch(e){ return true; }
  },

  _tick(){
    if (!this._actief()){ this._seen={}; this._flatCand={}; this._trimSinds=null;
      this._fase='onbekend'; this._faseSinds=0; this._ritStart=0; this._startECT=null;
      this._thermoGemeld=false; this._dekking={}; this._schakelT=0; this._gearVorig=null; this._rijMs=0; return; }
    const h=(typeof pidHist!=='undefined')?pidHist:{};
    const v=(typeof pidVals!=='undefined')?pidVals:{};
    const nu=Date.now();
    if(!this._ritStart){ this._ritStart=nu; this._startECT=(typeof v['0105']==='number')?v['0105']:null; }

    // ── rij-fase + hoe lang die al aanhoudt (in-schakel-rust voor tests) ──
    const st=(window.PLMon&&window.PLMon._state)?window.PLMon._state():{fase:'onbekend',temp:'onbekend'};
    if(st.fase!==this._fase){ this._fase=st.fase; this._faseSinds=nu; }
    const faseDuur=nu-this._faseSinds;
    if(st.fase!=='stationair' && st.fase!=='onbekend' && this._vorigeTik && nu-this._vorigeTik<=3*this.cfg.tickMs)
      this._rijMs+=nu-this._vorigeTik;

    // ── pauze: de app is bewust weggeschakeld, of de adapter herstart ──
    // Logboek 26-09-2026: wegschakelen, een paar lege multi-PID-antwoorden,
    // een ELM-herinitialisatie — en vijftien keer UITVAL, gevolgd door
    // vijftien keer "hersteld na ~30s". De bus-poort zag het niet: die gaat
    // over de ECU, niet over een app die niet vraagt of een adapter die
    // herstart. Stilte in die tijd is geen sensor die uitvalt, dus ALLES
    // wacht: geen uitval, geen bevroren waarde, geen tests. Daarna telt
    // stilte pas vanaf het einde van de pauze plus cfg.herstelMs.
    // Lag deze tik zelf stil (WebView bevroren terwijl de app weg was), dan
    // ziet hij de pauze nooit als 'weg': bij terugkomst staat die al op
    // false. Het gat in de eigen tik is dan het bewijs.
    const vorige=this._vorigeTik; this._vorigeTik=nu;
    const pauze=this._pauzeReden() || ((vorige && nu-vorige > 3*this.cfg.tickMs) ? 'meetlus lag stil' : null);
    if(pauze){
      if(this._pauze!==pauze) this._log('Watchers: gepauzeerd ('+pauze+') — geen meldingen tot de meting weer loopt','info');
      this._pauze=pauze; this._pauzeEinde=nu;
      return;
    }
    if(this._pauze){ this._log('Watchers: hervat na '+this._pauze,'info'); this._pauze=null; }
    const stilVanaf=this._pauzeEinde ? this._pauzeEinde+this.cfg.herstelMs : 0;

    // ── bus-gezondheid (≥70% stil = adapter-hik: alles onderdrukken) ──
    const actieve=[]; let stil=0;
    for (const pid of Object.keys(h)){
      const arr=h[pid]; if(!Array.isArray(arr)||!arr.length) continue;
      const lastT=arr[arr.length-1].t;
      const drempel=this._stilDrempel(pid);
      // Vast op 30s zette de ZELDEN-klasse (60s) permanent buiten beeld:
      // een echt dode brandstofmeter viel daardoor nooit op. Nu relatief.
      if(nu-lastT > drempel*this.cfg.buitenBeeldFactor) continue;
      actieve.push(pid);
      if(nu-lastT>drempel) stil++;
    }
    // Deze fractie was tot 01-08-2026 het ENIGE oordeel, en kon een rollende
    // ineenstorting per definitie niet zien: de snelle PIDs vielen buiten
    // beeld (drempel × buitenBeeldFactor) net vóór de trage groep meetelde.
    // Op de CX-5 kwam hij niet verder dan 0.69 bij een volledig dode bus,
    // waarna er veertien valse UITVAL-meldingen uitrolden. Hij blijft staan
    // als terugval voor als de poortmodule niet geladen is — los inzetbaar
    // blijven is het uitgangspunt van dit bestand — maar hij beslist niet
    // meer alleen.
    const lokaleFractie=actieve.length>=3 && (stil/actieve.length)>=this.cfg.busStilFractie;
    let poortDicht=false;
    try{
      if(window.PLBusGate && typeof PLBusGate.gate==='function') poortDicht=!PLBusGate.gate('ecu');
    }catch(e){ console.warn('PLBusGate.gate mislukt:', e); }
    // OF, niet EN: allebei onderdrukken meldingen, dus samen onderdrukken ze
    // strikt meer dan elk apart. Een fix die minder afvangt dan de vorige is
    // hier nooit de bedoeling.
    const busStilNu=poortDicht||lokaleFractie;
    if(busStilNu&&!this._busStil){
      let waarom='cadans-fractie';
      try{ if(poortDicht && window.PLBusGate) waarom=PLBusGate.status().reden; }catch(e){ console.warn('PLBusGate.status mislukt:', e); }
      this._log('Watchers: bus/adapter-hik ('+waarom+') — meldingen onderdrukt','info');
    }
    this._busStil=busStilNu;

    // ── watcher 1: uitval per PID (met herstelmelding) ──
    for (const pid of actieve){
      const arr=h[pid]; const last=arr[arr.length-1];
      const s=this._seen[pid]||(this._seen[pid]={lastT:0,samples:0,uitgevallen:false,vanaf:0});
      if(last.t!==s.lastT){
        if(s.uitgevallen){
          this._meld('UITVAL:'+pid, `${this._naam(pid)} hersteld na ~${Math.round((nu-s.vanaf)/1000)}s uitval`, true);
          s.uitgevallen=false;
        }
        s.lastT=last.t; s.samples++; continue;
      }
      if(s.uitgevallen||this._busStil) continue;
      if(s.samples<this.cfg.minSamples) continue;
      const drempel=this._stilDrempel(pid);
      if(!this._echtGevraagd(pid, drempel)) continue;
      if(nu-Math.max(s.lastT, stilVanaf)>drempel){
        s.uitgevallen=true; s.vanaf=s.lastT;
        this._meld('UITVAL:'+pid, `${this._naam(pid)} levert geen data meer terwijl de rest doorloopt`, false);
      }
    }
    if(this._busStil) return;

    // ── schakelmoment: koppeling in, neutraal of een andere versnelling ──
    // 04-10-2026: meldingen kwamen binnen terwijl er geschakeld werd. Twee
    // bronnen, de ene is genoeg: de eigen verhouding over de laatste 3 s, en
    // PLGear als die geladen is (een ander cijfer of 'N' = net geschakeld).
    const sch=_overbrenging(..._pv(_paren(h['010C'], h['010D'], nu-3000)));
    if(sch && sch.geschakeld) this._schakelT=nu;
    try{
      const G=window.PLGear, toon=G ? G.toon : null;
      if(toon==='N' || (toon!=null && this._gearVorig!=null && toon!==this._gearVorig)) this._schakelT=nu;
      this._gearVorig=toon;
    }catch(e){ console.warn('PLGear.toon onleesbaar:', e); }
    const schakelRust = this._schakelT>0 && nu-this._schakelT < this.cfg.schakelRustMs;
    // gas los: brandstofafsluiting bij uitrollen; gasklep, belasting, MAF en
    // inlaatdruk staan dan terecht stil terwijl het toerental zakt.
    const gasLos = (typeof v['0104']==='number' && v['0104']<this.cfg.gasLosLoad) || st.fase==='remmen';

    // ── watcher 2: bevroren dynamische waarde (RPM als referentie) ──
    // STILSTANDPOORT: bij stationair IS snelheid 0 correct en staat de
    // inlaatdruk bij gesloten gasklep terecht stil. Toerentalvariatie tijdens
    // het wegzakken van fast-idle is geen bewijs dat de rest hoort te bewegen
    // — dat was de bron van BEVROREN:010D/0111/010B op een stilstaande auto.
    // Een echt vastzittende MAP bij stationair is werk voor STAT_MAP.
    const faseDynamisch = (st.fase!=='stationair' && st.fase!=='onbekend');
    const rpmArr=(h['010C']||[]).filter(x=>x.t>nu-this.cfg.flatMinMs).map(x=>x.v);
    const rpmBereik=rpmArr.length ? Math.max(...rpmArr)-Math.min(...rpmArr) : 0;
    const rpmMid=rpmArr.length ? rpmArr.slice().sort((a,b)=>a-b)[Math.floor(rpmArr.length/2)] : 0;
    const rpmBeweegt=faseDynamisch && !schakelRust && rpmArr.length>=4 &&
      rpmBereik>=this.cfg.refVarMin && rpmBereik>=this.cfg.refVarRel*Math.max(1,rpmMid);
    for (const pid of this.cfg.dynamisch){
      if(pid==='010C') continue;
      // bij gas los mogen de lucht- en lastgrootheden stilstaan; de snelheid
      // niet, die hoort dan juist mee te zakken met het toerental.
      if(gasLos && pid!=='010D') { delete this._flatCand[pid]; continue; }
      const recent=(h[pid]||[]).filter(x=>x.t>nu-this.cfg.flatMinMs);
      if(recent.length<this.cfg.flatMinN){ delete this._flatCand[pid]; continue; }
      const vlak=recent.every(x=>x.v===recent[0].v);
      if(vlak&&rpmBeweegt){
        if(!this._flatCand[pid]) this._flatCand[pid]=nu;
        else if(nu-this._flatCand[pid]>=this.cfg.flatMinMs){
          this._meld('BEVROREN:'+pid, `${this._naam(pid)} staat bevroren op ${recent[0].v} terwijl toerental varieert`, false);
          this._flatCand[pid]=nu+this.cfg.cooldownMs;
        }
      } else delete this._flatCand[pid];
    }

    // ── watcher 3: fysiek onmogelijke sprong (trage-fysica PIDs) ──
    for (const pid of Object.keys(this.cfg.piekLimiet)){
      const arr=h[pid]; if(!Array.isArray(arr)||arr.length<2) continue;
      const a=arr[arr.length-2], b=arr[arr.length-1];
      const dt=(b.t-a.t)/1000; if(dt<=0||dt>15) continue;
      if(Math.abs(b.v-a.v)/dt>this.cfg.piekLimiet[pid]){
        this._meld('PIEK:'+pid, `${this._naam(pid)} sprong ${a.v}→${b.v} in ${dt.toFixed(1)}s — fysiek niet plausibel, wijst op sensor/bedrading`, false);
      }
    }

    // ── watcher 4: structureel scheve brandstoftrim (warm, aanhoudend) ──
    const ect=v['0105'];
    if(typeof ect==='number'&&ect>=65){
      const stf=v['0106'], ltf=v['0107'];
      // bij brandstofafsluiting (gas los) en vol gas is er geen gesloten
      // regelkring; wat de trim dan zegt is geen mengselafwijking.
      const ld=v['0104'];
      if(typeof stf==='number'&&typeof ltf==='number'&&!(typeof ld==='number'&&(ld<this.cfg.gasLosLoad||ld>85))){
        const som=stf+ltf;
        if(Math.abs(som)>20){
          if(!this._trimSinds) this._trimSinds=nu;
          else if(nu-this._trimSinds>=(window.PLRustig ? PLRustig.geduld(10000,['0106','0107']) : 10000)){
            this._meld('TRIM:B1', `brandstoftrim B1 aanhoudend ${som.toFixed(1)}% — mengsel ${som>0?'mager (ECU compenseert bij)':'rijk (ECU regelt terug)'}`, false);
            this._trimSinds=nu+120000;
          }
        } else this._trimSinds=null;
      }
    }

    // ── rit-niveau: thermostaat (koud gestart, wordt niet warm) ──
    if(!this._thermoGemeld && this._startECT!==null && this._startECT<50 &&
       nu-this._ritStart>12*60000 && this._rijMs>=this.cfg.thermoRijMs &&
       typeof ect==='number' && ect<70 && (v['010C']||0)>500){
      // _rijMs (04-10-2026): twaalf minuten stationair of in de file warmt
      // een diesel in de winter ook niet op 70 °C. Pas na acht minuten echt
      // rijden is "nog steeds koud" een thermostaat.
      this._thermoGemeld=true;
      this._meld('THERMOSTAAT', `motor na ${Math.round((nu-this._ritStart)/60000)} min rijden nog maar ${ect}°C (start ${this._startECT}°C) — thermostaat blijft vermoedelijk open hangen`, false);
    }

    // ── TESTBATTERIJ: voorwaarde klopt niet → doorstappen naar de volgende ──
    const ctx={
      val:(pid)=>v[pid],
      win:(pid,ms)=>((h[pid]||[]).filter(x=>x.t>nu-ms).map(x=>x.v)),
      winT:(pid,ms)=>((h[pid]||[]).filter(x=>x.t>nu-ms)),
      paren:(ms)=>_paren(h['010C'], h['010D'], nu-ms)
    };
    for (const t of this.tests){
      // 1. fase-poort: verkeerde fase of nog te kort in deze fase → overslaan
      if(t.fase && (!t.fase.includes(st.fase) || faseDuur<t.duurMs)) continue;
      if(!t.fase && t.duurMs && faseDuur<t.duurMs) continue;
      // 1b. schakel-poort: vlak na een schakelmoment, koppeling in of neutraal
      // zegt de verhouding toerental/snelheid niets over de aandrijflijn.
      if(t.aandrijving && schakelRust) continue;
      // 2. temp-poort
      if(t.warm===true  && st.temp!=='warm') continue;
      if(t.warm===false && st.temp!=='koud') continue;
      // 3. data-poort: benodigde PIDs met verse waarde aanwezig
      if(t.pids && t.pids.some(p=>{
        const arr=h[p]; return !(Array.isArray(arr)&&arr.length&&nu-arr[arr.length-1].t<10000);
      })) continue;
      // 4. kenmerk-poort (#532): de test gaat uit van een kenmerk van de auto.
      // Bewezen afwezig: overslaan. Onbekend: niet te beoordelen, genoteerd.
      // Waarschijnlijk: hij draait, maar de melding zegt dat het niet zeker is.
      let kmZeker=true;
      if(t.voorwaarden && window.PLKenmerk){
        let g=null;
        try{ g=PLKenmerk.geldtLive(t.voorwaarden); }catch(e){ console.warn('watcher '+t.id+': kenmerkpoort onleesbaar', e); }
        if(g && g.uitkomst==='geldt_niet') continue;
        if(g && g.uitkomst==='onbekend'){ PLKenmerk.noteer('watch_'+t.id, t.naam, g); continue; }
        kmZeker=!(g && g.uitkomst==='waarschijnlijk');
      }
      // → test draait daadwerkelijk: dekking bijhouden
      const d=this._dekking[t.id]||(this._dekking[t.id]={runs:0,hits:0});
      d.runs++;
      let uitkomst=null;
      try{ uitkomst=t.check(ctx); }catch(e){ console.warn('t.check mislukt:', e); }
      if(uitkomst){
        d.hits++;
        this._meldTest('TEST:'+t.id, uitkomst+(kmZeker?'':' (niet zeker voor deze auto)'));
      }
    }
  },

  // ── dekkingsoverzicht voor het eindrapport: n.v.t. ≠ geslaagd ──
  coverageText(){
    const gedaan=[], niet=[];
    for (const t of this.tests){
      const d=this._dekking[t.id];
      if(d&&d.runs) gedaan.push(`${t.naam} (${d.runs}× gemeten${d.hits?', '+d.hits+'× afwijkend':''})`);
      else niet.push(t.naam);
    }
    const L=['Testdekking deze rit:'];
    if(gedaan.length) L.push('  uitgevoerd: '+gedaan.join('; '));
    if(niet.length)  L.push('  niet aan bod (voorwaarde deed zich niet voor): '+niet.join('; '));
    return L.join('\n');
  },

  /* Waarom er nu niet gemeten wordt, of null. Twee bronnen, allebei van een
     andere module: PLAchtergrond weet of de app weg is, PLElm of de adapter
     herstart. Ontbreekt een module, dan is dat geen pauze. */
  _pauzeReden(){
    try{ if(window.PLAchtergrond && typeof PLAchtergrond.weg==='function' && PLAchtergrond.weg()) return 'app op de achtergrond'; }
    catch(e){ console.warn('PLAchtergrond.weg mislukt:', e); }
    try{ if(window.PLElm && typeof PLElm.poortDicht==='function' && PLElm.poortDicht()) return 'adapter herstart'; }
    catch(e){ console.warn('PLElm.poortDicht mislukt:', e); }
    try{ if(window.PLRustig && PLRustig.onrust()) return 'de adapter gaf fouten'; }
    catch(e){ console.warn('PLRustig.onrust mislukt:', e); }
    return null;
  },

  _meld(sig, reden, negeerCooldown){
    const nu=Date.now();
    if(!negeerCooldown && this._cool[sig] && nu-this._cool[sig]<this.cfg.cooldownMs) return;
    this._cool[sig]=nu;
    try{ window.PLMon._event(sig, 'watcher', reden, null, true); }catch(e){ console.warn('PLMon._event mislukt:', e); }
  },
  _meldTest(sig, reden){
    const nu=Date.now();
    if(this._cool[sig] && nu-this._cool[sig]<this.cfg.testCooldownMs) return;
    this._cool[sig]=nu;
    try{ window.PLMon._event(sig, 'test', reden, null, true); }catch(e){ console.warn('PLMon._event mislukt:', e); }
  },

  _naam(pid){
    try{ const d=(typeof getPidDef==='function')?getPidDef(pid):null;
      if(d&&d.name) return d.name+' ('+pid+')'; }catch(e){ console.warn('getPidDef mislukt:', e); }
    return pid;
  },
  _log(msg,lvl){ try{ if(typeof log==='function') log(msg,lvl||'info'); }catch(e){ /* stil: melding mag nooit de stroom breken */ } }
};

window.PLWatch = PLWatch;
PLWatch.boot();
})();
