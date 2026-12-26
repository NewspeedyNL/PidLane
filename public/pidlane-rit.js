// ══════════════════════════════════════════════════════════════════
// pidlane-rit.js
// Ritanalyse
// Afgesplitst uit index.html (opsplitsronde 2026-07-28). Classic script:
// geen module, geen IIFE — globals blijven globaal voor inline handlers.
// ══════════════════════════════════════════════════════════════════
// ════════════════════════════════════════
// RIT ANALYSE
// ════════════════════════════════════════
const RIT_FASEN=[
  {naam:'Motor & Vermogen',    ic:'motor', duur:120, pids:['010C','0104','0111','010B','010E'], desc:'RPM, belasting, gasklep, inlaatdruk, timing'},
  {naam:'Brandstof & Emissie', ic:'brandstof', duur:120, pids:['0106','0107','0110','0124','0134','0114','0115'], desc:'Brandstoftrim, MAF, breedband+smalband lambda'},
  {naam:'Temperatuur',         ic:'koelwater', duur:60,  pids:['0105','015C','010F','0146'],       desc:'Koelwater, olie, inlaatlucht, omgevingstemperatuur'},
  {naam:'Accu & Electrisch',   ic:'accu', duur:60,  pids:['0142','0104','010C'],              desc:'Spanning, belasting onder belasting'},
  {naam:'Rijgedrag',           ic:'pedaal', duur:120, pids:['010D','0149','010C','0104'],       desc:'Snelheid, gaspedaal, acceleratie patronen'},
  {naam:'Alles tegelijk',      ic:'grafiek', duur:120, pids:['010C','010D','0105','0142','0106','0107','0110'], desc:'Combinatie overzicht voor correlaties'},
];
// 2-min snelle technische check — ALLEEN technische staat, GEEN rijgedrag
const RIT_FASEN_2MIN=[
  {naam:'Motor & Vermogen',    ic:'motor', duur:40, pids:['010C','0104','0111','010B','010E'], desc:'RPM, belasting, gasklep, inlaatdruk, timing'},
  {naam:'Brandstof & Emissie', ic:'brandstof', duur:40, pids:['0106','0107','0110','0124','0134','0114','0115'], desc:'Brandstoftrim, MAF, breedband+smalband lambda'},
  {naam:'Temp & Accu',         ic:'koelwater', duur:40, pids:['0105','015C','010F','0142'],       desc:'Koelwater, olie, inlaatlucht, accuspanning'},
];
let ritMode='10min';                          // '2min' | '10min'
let RIT_FASEN_ACTIEF=RIT_FASEN;
let RIT_TOTAAL=RIT_FASEN.reduce((a,f)=>a+f.duur,0); // 10 minuten

let ritActive=false, ritFaseIdx=0, ritFaseTimer=null, ritTotalTimer=null, ritCollectInterval=null;
let ritStartTime=null, ritLogs=[], ritFaseData={};
// Wanneer de laatste rit stopte; plRitBron() geeft hem daarna als meting aan
// het verzamelscherm (#443). 0 = er is deze sessie nog niet gereden.
let ritEindTijd=0;

/* ── ACHTERGROND ────────────────────────────────────────────────────────
   Een rit onder belasting vraagt dat je rijdt, en rijden vraagt navigatie.
   Precies dán legt Android de tab stil: setTimeout en setInterval bevriezen.
   Op 01-08-2026 stond daar het bewijs voor in de log — een TX om 14:04:19
   kreeg pas om 14:50:26 antwoord, 46 minuten later.

   Meedraaien in de achtergrond kan een webapp niet afdwingen. Wat wél kan is
   eerlijk zijn: de rit PAUZEERT als het scherm weggaat en gaat verder waar
   hij was zodra je terug bent. De fase loopt dus niet stilletjes door over
   tijd waarin niets gemeten is, en het rapport weet achteraf dat er gaten in
   zaten.

   ritFaseEind is wandkloktijd, niet een resterende duur: dat is het enige wat
   een bevroren tab overleeft.                                              */
let ritFaseEind=0, ritPauzeSinds=0, ritPauzeTotaal=0;

/* ritPauzeLog — elke onderbreking apart, MET de fase waarin hij viel.

   Dit stond tot 11-09-2026 als {t,type,sec} tussen de fase-regels in ritLogs,
   en dat was #196: het rapport las beide soorten alsof het fases waren, en
   Object.values(undefined) gooide "Cannot convert undefined or null to object"
   — vóór de AI-call. Dertien minuten meten, geen rapport, één regel in het log.

   Waarom een eigen lijst en niet een filter op ritLogs: een filter is een
   derde plek die moet ONTHOUDEN dat er twee soorten in één lijst zitten, en
   dat is precies wat hier misging. Nu heeft één lijst één betekenis — ritLogs
   is fases, ritPauzeLog is onderbrekingen — en kloppen de leesplekken van
   constructie in plaats van van oplettendheid.

   Hij telt ook: ritOnderbrekingen was een tweede teller van precies deze
   lengte, en twee tellers van hetzelfde lopen hier vroeg of laat uit de pas. */
let ritPauzeLog=[];
let _ritRingSec=0;
let ritFaseStatus={};   // idx → 'ok' | 'let' na de analyse van die fase (19-11-2026, de ring)

/* ── DE RING (19-11-2026) ─────────────────────────────────────────
   Tot deze datum een dunne balk met "0 min … 10 min" eronder en een grote
   lege vlakte. Nu een ring: één segment per fase, zo lang als die fase duurt,
   met haar staat (wacht · bezig · ok · afwijking), de verstreken tijd erover
   en de klok in het midden. Daaronder de fasen als rij. Puur: model in, HTML uit. */
function ritRingModel(fasen, sec, idx, status, actief){
  const tot=fasen.reduce(function(a,f){ return a+f.duur; },0)||1;
  let van=0;
  const seg=fasen.map(function(f,i){
    const s={ naam:f.naam, ic:f.ic, duur:f.duur, van:van/tot, tot:(van+f.duur)/tot,
              staat:status[i] ? status[i] : (actief && i===idx ? 'bezig' : 'wacht') };
    van+=f.duur; return s;
  });
  const t=Math.max(0, Math.min(tot, sec||0));
  return { seg:seg, frac:t/tot, tijd:Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),
           totaal:Math.round(tot/60)+':00', klaar:seg.filter(function(x){ return x.staat==='ok'||x.staat==='let'; }).length };
}
function ritRingHtml(m){
  const R=88, O=2*Math.PI*R, gat=m.seg.length>1 ? 5 : 0;
  const boog=function(van, tot, cls){
    const len=Math.max(0, (tot-van)*O-gat);
    return '<circle class="'+cls+'" cx="110" cy="110" r="'+R+'" stroke-dasharray="'+len.toFixed(1)+' '+(O-len).toFixed(1)+'"'+
      ' stroke-dashoffset="'+(-(van*O)).toFixed(1)+'" transform="rotate(-90 110 110)"/>';
  };
  return '<svg class="rit-ring-svg" viewBox="0 0 220 220" aria-hidden="true">'+
      m.seg.map(function(x){ return boog(x.van, x.tot, 'rit-seg rit-seg-'+x.staat); }).join('')+
      (m.frac>0 ? boog(0, m.frac, 'rit-voortgang') : '')+
      '<text class="rit-tijd" x="110" y="112" text-anchor="middle">'+m.tijd+'</text>'+
      '<text class="rit-tot" x="110" y="136" text-anchor="middle">'+(m.kop?'':'van ')+m.totaal+'</text></svg>';
}
/* De fasen als rustige regels eronder: icoon, naam en de staat. */
function ritFasenHtml(m){
  const STAAT={ ok:['groen','in orde'], let:['oranje','afwijking'], bezig:['',''], wacht:['',''] };
  const esc=function(x){ return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;'); };
  const ic=function(n){ return typeof plIcoon==='function' ? plIcoon(n) : ''; };
  return m.seg.map(function(x){ const st=STAAT[x.staat];
    return '<div class="fc-rij rit-fase" data-staat="'+x.staat+'"><div class="fc-s '+st[0]+'">'+ic(x.ic)+'</div><span>'+esc(x.naam)+'</span><b class="'+st[0]+'">'+st[1]+'</b></div>'; }).join('');
}
/* De rit is klaar: dezelfde ring, nu met de uitslag per fase in het midden. */
function ritUitslagModel(logs){
  const st={}; logs.forEach(function(l,i){ st[i]=Object.values(l.stats||{}).some(function(x){ return !x.ok; }) ? 'let' : 'ok'; });
  const m=ritRingModel(logs.map(function(l){ return { naam:l.fase, ic:'auto', duur:l.duur||1 }; }), 0, -1, st, false);
  const goed=m.seg.filter(function(x){ return x.staat==='ok'; }).length;
  m.tijd=goed+'/'+m.seg.length; m.totaal=m.seg.length===1 ? 'fase in orde' : 'fases in orde'; m.kop=true;
  return m;
}
function ritRingBij(){
  const el=document.getElementById('ritRing'); if(!el) return;
  const stil=ritPauzeTotaal+(ritPauzeSinds?Date.now()-ritPauzeSinds:0);
  // Na het stoppen blijft de laatste tijd staan; resetRitUI zet hem terug op 0.
  if(ritActive && ritStartTime) _ritRingSec=(Date.now()-ritStartTime-stil)/1000;
  const sec=_ritRingSec;
  const m=ritRingModel(RIT_FASEN_ACTIEF, sec, ritFaseIdx, ritFaseStatus, ritActive);
  [[el, ritRingHtml(m)], [document.getElementById('ritFasen'), ritFasenHtml(m)]].forEach(function(x){
    if(x[0] && x[0]._h!==x[1]){ x[0].innerHTML=x[1]; x[0]._h=x[1]; }
  });
}

function openRitAnalyse(mode='10min'){
  document.getElementById('welcomeScreen')?.classList.add('hidden');
  ritMode = mode;
  RIT_FASEN_ACTIEF = (mode==='2min') ? RIT_FASEN_2MIN : RIT_FASEN;
  RIT_TOTAAL = RIT_FASEN_ACTIEF.reduce((a,f)=>a+f.duur,0);
  document.getElementById('ritDash').style.display='block';
  document.getElementById('ritDash').scrollTop=0;
  resetRitUI();
}
window.ritRingModel=ritRingModel; window.ritRingHtml=ritRingHtml;
function closeRitAnalyse(){
  if(ritActive) stopRitAnalyse();
  document.getElementById('ritDash').style.display='none';
  _removeRitPill();
  try{ goHome(); }catch(e){ console.warn('goHome mislukt:', e); }
}

// Minimaliseer de Rit Analyse zónder hem te stoppen: het overlay verdwijnt,
// de timers en dataverzameling lopen door. Een zwevende pill toont de
// voortgang en brengt je terug. Zo kun je tussendoor het scenario-venster
// openen en waardes aanpassen terwijl de analyse doorloopt.
function minimizeRitAnalyse(){
  document.getElementById('ritDash').style.display='none';
  _showRitPill();
}
function restoreRitAnalyse(){
  document.getElementById('ritDash').style.display='block';
  _removeRitPill();
}
function _showRitPill(){
  let p=document.getElementById('ritPill');
  if(!p){
    p=document.createElement('div');
    p.id='ritPill';
    p.className='rit-zweef';
    p.onclick=restoreRitAnalyse;
    document.body.appendChild(p);
  }
  p.style.display='flex';
  _updateRitPill();
}
function _updateRitPill(){
  const p=document.getElementById('ritPill'); if(!p) return;
  const t=document.getElementById('ritTimer')?.textContent||'0:00';
  const fase=document.getElementById('ritPhaseName')?.textContent||'';
  p.innerHTML=plIcoon('auto')+`<span>Rit loopt · <b>${t}</b>${fase&&fase!=='Wachten op start...'?` · ${fase}`:''}</span>`+plIcoon('verder');
}
function _removeRitPill(){
  const p=document.getElementById('ritPill'); if(p) p.style.display='none';
}

// Detecteer hybride/EV op basis van RDW-brandstof of merk-indicatie
function isHybrideOfEV(){
  const b = (vehicleInfo?.brandstof || '').toLowerCase();
  return b.includes('hybr') || b.includes('elektr') || b.includes('phev');
}

function resetRitUI(){
  const totMin = Math.round(RIT_TOTAAL/60);
  document.getElementById('ritTimer').textContent='0:00';
  document.getElementById('ritStatus').textContent = ritMode==='2min'
    ? 'Snelle technische check — ca. 2 minuten'
    : `Start rijden — minimaal ${totMin} minuten`;
  document.getElementById('ritPhaseName').textContent='Wachten op start...';
  document.getElementById('ritPhaseDesc').textContent='';
  document.getElementById('ritPhaseResults').innerHTML='';
  document.getElementById('ritStartBtn').style.display='block';
  document.getElementById('ritStopBtn').style.display='none';
  // Hybride/EV-waarschuwing: verbrandingsmotor moet meelopen
  if(isHybrideOfEV()){
    document.getElementById('ritPhaseResults').innerHTML =
      PLCheck.tip('Hybride/elektrisch voertuig gedetecteerd. Zorg dat de <b>verbrandingsmotor meeloopt</b> tijdens de analyse — anders worden alleen gegevens van de elektrische aandrijving gemeten en niet van de verbrandingsmotor.', 'let');
  }
  ritLogs=[]; ritFaseData={}; ritFaseIdx=0; ritFaseStatus={}; _ritRingSec=0;
  ritFaseEind=0; ritPauzeSinds=0; ritPauzeTotaal=0; ritPauzeLog=[];
  ritRingBij();
}

// 10-min uitgebreide analyse: lees ALLE ondersteunde sensoren één keer uit en
// leg vast welke buiten hun normaalwaarde vallen. Resultaat wordt meegenomen
// in het eind-rapport (ritSweepFindings).
let ritSweepFindings=[];
async function ritFullSweep(){
  ritSweepFindings=[];
  if(demoMode || typeof supportedPIDs==='undefined' || !supportedPIDs.size) return;
  const pids=[...supportedPIDs];
  log(`🔍 Volledige sensor-sweep gestart (${pids.length} sensoren)…`,'info');
  let gelezen=0, afwijkend=0;
  await withBus('rit-sweep', async()=>{
  for(const pid of pids){
    if(!ritActive && gelezen>0) break;   // gestopt? sweep afbreken
    try{
      const resp=parsePID(pid, await sendCmd((typeof pidCmd==='function')?pidCmd(pid,true):('01'+pid.slice(2)+'1'),2000));
      if(resp!=null){
        updPID(pid,resp); gelezen++;
        const d=getPidDef(pid);
        if(d && !isPIDOkVal(pid,resp)){
          afwijkend++;
          ritSweepFindings.push({pid, name:d.name||pid, val:resp, unit:d.unit||''});
        }
      }
    }catch(e){ /* sensor sloeg over, doorgaan */ }
  }
  }, 8000);
  log(`✅ Sweep klaar: ${gelezen} gelezen, ${afwijkend} afwijkend`, afwijkend?'warn':'ok');
  if(afwijkend){
    const lijst=ritSweepFindings.map(f=>`${f.name}: ${fv(f.val)} ${f.unit}`).join(', ');
    log(`⚠ Opvallende sensoren: ${lijst}`,'warn');
  }
}

async function startRitAnalyse(){
  window._didRit=true;
  if(!connected && !demoMode){log('Verbind eerst een adapter','warn');return;}
  // Onderdelen-keuze: welke fases draaien? (compleet of een selectie)
  const fullList=(ritMode==='2min')?RIT_FASEN_2MIN:RIT_FASEN;
  const faseOpts=fullList.map((f,idx)=>({key:String(idx),label:f.naam,sub:(f.duur>=60?Math.round(f.duur/60)+' min':f.duur+'s')}));
  const sel=await pickOnderdelen(ritMode==='2min'?'Snelle check — welke fases?':'Rit analyse — welke fases?', faseOpts);
  if(sel===null) return;                              // geannuleerd
  RIT_FASEN_ACTIEF=(sel.length?sel:fullList.map((_,i)=>String(i))).map(i=>fullList[+i]);
  RIT_TOTAAL=RIT_FASEN_ACTIEF.reduce((a,f)=>a+f.duur,0);
  resetRitUI();
  if(!(await preAnalysisCheck())) return;
  // PID-activering verschilt per modus:
  if(ritMode==='10min'){
    // UITGEBREID: activeer ALLE sensoren die de auto ondersteunt. De
    // poll-scheduler regelt het tempo (snel: RPM/lambda; "heel soms":
    // temp/niveau/tellers). Vooraf één volledige sweep voor de baseline.
    const fasePids=[...new Set(RIT_FASEN_ACTIEF.flatMap(f=>f.pids))];
    const alle = (!demoMode && typeof supportedPIDs!=='undefined' && supportedPIDs.size)
      ? [...new Set([...fasePids, ...supportedPIDs])]
      : fasePids;
    ensurePIDListActive(alle);
    ritFullSweep();   // async, leest alles 1x en legt afwijkingen vast
  } else {
    // SNEL (2-min): gerichte beperkte set, maar filter op gezonde PIDs.
    // PIDs die NO DATA geven (nodata) overslaan zodat de analyse niet blokkeert.
    const alleFasePids=[...new Set(RIT_FASEN_ACTIEF.flatMap(f=>f.pids))];
    const gezond=alleFasePids.filter(pid=>{
      const h=(typeof _pidHealth!=='undefined')?_pidHealth[pid]:undefined;
      // Meenemen als: gezond, onbekend (nog niet gecheckt), of in demo
      return demoMode || !h || h==='ok' || h==='twijfel';
    });
    // Altijd minimaal de kern-PIDs meenemen (zijn gegarandeerd aanwezig)
    const kern=KERN_PIDS.filter(pid=>
      typeof supportedPIDs==='undefined'||!supportedPIDs.size||supportedPIDs.has(pid)
    );
    const actief=[...new Set([...gezond,...kern])];
    log(`⚡ 2-min analyse: ${actief.length} PIDs geselecteerd (${alleFasePids.length-gezond.length} overgeslagen — NO DATA)`,'info');
    ensurePIDListActive(actief);
  }
  ritActive=true; ritStartTime=Date.now(); ritFaseIdx=0; ritLogs=[]; ritFaseData={};
  ritPauzeSinds=0; ritPauzeTotaal=0; ritPauzeLog=[]; ritFaseEind=0;
  document.getElementById('ritStartBtn').style.display='none';
  document.getElementById('ritStopBtn').style.display='block';
  document.getElementById('ritStatus').textContent = ritMode==='2min'
    ? 'Technische check actief — laat motor draaien (rijden niet vereist)'
    : 'Rit analyse actief — rij normaal';
  log(ritMode==='2min' ? '⚡ Snelle technische check gestart' : '🚗 Rit analyse gestart','ok');
  startRitFase(0);

  // Total timer + progress bar
  ritTotalTimer=setInterval(()=>{
    // Pauzetijd telt niet mee: anders loopt de balk vol terwijl de app op de
    // achtergrond stond en stopt de rit zonder dat er iets gemeten is.
    const stil=ritPauzeTotaal+(ritPauzeSinds?Date.now()-ritPauzeSinds:0);
    const elapsed=Math.floor((Date.now()-ritStartTime-stil)/1000);
    const mins=Math.floor(elapsed/60), secs=elapsed%60;
    document.getElementById('ritTimer').textContent=`${mins}:${secs.toString().padStart(2,'0')}`;
    ritRingBij();
    _updateRitPill();   // houd de zwevende pill bij als de rit geminimaliseerd is
    if(elapsed>=RIT_TOTAAL) stopRitAnalyse();
  },1000);
}

function startRitFase(idx){
  if(idx>=RIT_FASEN_ACTIEF.length){stopRitAnalyse();return;}
  const fase=RIT_FASEN_ACTIEF[idx];
  // Stond hier niet, terwijl ritFaseIdx wel bestond en op 0 bleef staan.
  // Pauzeren/hervatten moet weten welke fase loopt.
  ritFaseIdx=idx;
  ritFaseEind=Date.now()+fase.duur*1000;
  document.getElementById('ritPhaseName').textContent=fase.naam;
  document.getElementById('ritPhaseDesc').textContent=fase.desc+` — ${fase.duur} seconden`;
  ritRingBij();
  log(`Fase ${idx+1}: ${fase.naam}`,'info');

  // Init data buffer voor deze fase
  ritFaseData[idx]={fase, data:{}, startTime:Date.now()};
  fase.pids.forEach(pid=>{ritFaseData[idx].data[pid]=[];});

  // FIX D: zorg dat de PIDs van DEZE fase actief gepolld worden. Zonder dit
  // bleven niet-geactiveerde PIDs (bv. 0124/0134/015C) undefined → lege data.
  ensurePIDListActive([...new Set(RIT_FASEN_ACTIEF.flatMap(f=>f.pids))]);

  _ritStartVerzamelen();
  _ritPlanFaseTimer();
}

/* Verzamelen van meetwaarden voor de LOPENDE fase. Apart gezet omdat het na
   een onderbreking opnieuw moet starten. */
function _ritStartVerzamelen(){
  if(ritCollectInterval){clearInterval(ritCollectInterval);ritCollectInterval=null;}
  const idx=ritFaseIdx, fase=RIT_FASEN_ACTIEF[idx];
  if(!fase||!ritFaseData[idx]) return;
  ritCollectInterval=setInterval(()=>{
    if(!ritActive){clearInterval(ritCollectInterval);ritCollectInterval=null;return;}
    fase.pids.forEach(pid=>{
      if(pidVals[pid]!==undefined) ritFaseData[idx].data[pid].push({t:Date.now(),v:pidVals[pid]});
    });
    // De helling van de telefoon in elke fase, als hij vast in de houder zit.
    // Niet via fase.pids: TL01 gaat nooit de bus op en hoeft geen tegel te
    // hebben. Zonder houder blijft de reeks weg, en dan zegt de fase niets
    // over het terrein in plaats van iets fouts.
    const h=_ritHelling();
    if(h!==null) (ritFaseData[idx].data.TL01||(ritFaseData[idx].data.TL01=[])).push({t:Date.now(),v:h});
  },500);
}
function _ritHelling(){
  try{ return (window.PLTelemetrie && PLTelemetrie.hellingVast) ? PLTelemetrie.hellingVast() : null; }
  catch(e){ console.warn('rit: helling niet gelezen', e); return null; }
}

/* Fasetimer op basis van wandkloktijd. Bij hervatten is ritFaseEind al
   opgeschoven met de weggevallen tijd, dus dit klopt vanzelf. */
function _ritPlanFaseTimer(){
  if(ritFaseTimer) clearTimeout(ritFaseTimer);
  const idx=ritFaseIdx;
  ritFaseTimer=setTimeout(async()=>{
    ritFaseTimer=null;
    if(!ritActive) return;
    clearInterval(ritCollectInterval);ritCollectInterval=null;
    await analyseRitFase(idx);
    if(ritActive) startRitFase(idx+1);
  },Math.max(0,ritFaseEind-Date.now()));
}

/* ── Pauzeren en hervatten ──────────────────────────────────────────── */
function _ritPauzeer(){
  if(!ritActive||ritPauzeSinds) return;
  ritPauzeSinds=Date.now();
  if(ritFaseTimer){ clearTimeout(ritFaseTimer); ritFaseTimer=null; }
  if(ritCollectInterval){ clearInterval(ritCollectInterval); ritCollectInterval=null; }
}

function _ritHervat(){
  if(!ritActive||!ritPauzeSinds) return;
  const weg=Date.now()-ritPauzeSinds;
  ritPauzeSinds=0;
  // Korte wissels (menu, notificatie) niet als onderbreking tellen: die
  // kosten geen meetdata van betekenis en zouden het rapport vervuilen.
  if(weg<3000){ _ritStartVerzamelen(); _ritPlanFaseTimer(); return; }
  ritPauzeTotaal+=weg;
  ritFaseEind+=weg;
  const s=Math.round(weg/1000);
  log(`⏸ Rit stond ${s>90?Math.round(s/60)+' min':s+' s'} stil — app was op de achtergrond. Fase gaat verder waar hij was.`,'warn');
  // De fase-index gaat mee. Zonder die plaats weet het rapport wel DAT er een
  // gat was — dat telt PLAanlevering al — maar niet WAAR in de reeks. Juist
  // die plaats scheidt een fase die dun gemeten is van een sensor die uitvalt,
  // en dat is vals alarm nummer 1 uit #188.
  ritPauzeLog.push({t:Date.now(), sec:s, faseIdx:ritFaseIdx});
  // Terug uit de achtergrond met een dode verbinding heeft geen zin: dan
  // vult de fase zich met niets en levert het rapport lege grafieken.
  if(typeof connected!=='undefined' && !connected && !(typeof demoMode!=='undefined'&&demoMode)){
    log('Verbinding is weg na de onderbreking — rit gestopt met wat er tot nu toe is gemeten.','warn');
    stopRitAnalyse();
    return;
  }
  _ritStartVerzamelen();
  _ritPlanFaseTimer();
}

document.addEventListener('visibilitychange',()=>{
  if(!ritActive) return;
  if(document.visibilityState==='hidden') _ritPauzeer(); else _ritHervat();
});

async function analyseRitFase(idx){
  const {fase,data}=ritFaseData[idx];

  // Bereken statistieken per PID
  const stats={};
  Object.entries(data).forEach(([pid,readings])=>{
    if(!readings.length) return;
    const vals=readings.map(r=>r.v);
    const min=Math.min(...vals),max=Math.max(...vals),avg=vals.reduce((a,b)=>a+b,0)/vals.length;
    const first=vals.slice(0,3).reduce((a,b)=>a+b,0)/3;
    const last=vals.slice(-3).reduce((a,b)=>a+b,0)/3;
    const trend=((last-first)/Math.max(Math.abs(first),.001))*100;
    const def=discoveredPIDDefs.find(d=>d.pid===pid)||ALL_PID_DEFS[pid];
    const ok=isPIDOkVal(pid,avg);
    stats[pid]={name:def?.name||pid,unit:def?.unit||'',min,max,avg,trend,ok,count:vals.length};
  });

  ritLogs.push({fase:fase.naam,duur:fase.duur,stats});

  // Toon fase kaart
  const card=document.createElement('div');
  card.className='fc-blok rit-kaart'+(Object.values(stats).some(s=>!s.ok)?' let':'');
  const hasProbleem=Object.values(stats).some(s=>!s.ok);
  ritFaseStatus[idx]=hasProbleem?'let':'ok'; ritRingBij();
  card.innerHTML=`
    <div class="fc-bh"><div class="fc-s ${hasProbleem?'oranje':'groen'}">${plIcoon(fase.ic)}</div>${fase.naam}
      <span class="fc-n rit-kaart-oordeel">${hasProbleem?'afwijking':'in orde'}</span></div>
    <div class="rit-waarden">
      ${Object.values(stats).map(s=>`
        <div class="rit-waarde${s.ok?'':' let'}"><span>${s.name}</span><b>${fv(s.avg)} ${s.unit} ${s.trend>5?'↑':s.trend<-5?'↓':'→'}</b></div>`).join('')}
    </div>
    <div class="rit-duiding" id="rit-ai-${idx}"></div>
  `;
  document.getElementById('ritPhaseResults').prepend(card);

  // ── LOKALE DUIDING (geen AI) ──
  // Per-fase commentaar wordt nu lokaal berekend uit de statistieken i.p.v.
  // een AI-call per fase. Bespaart ~6 AI-calls per rit; de AI duidt straks
  // alleen nog het volledige eindrapport. De afwijkingen voeden dat rapport.
  const duiding=_faseLokaleDuiding(stats, fase);
  const el=document.getElementById('rit-ai-'+idx);
  if(el) el.textContent=duiding;
  ritLogs[ritLogs.length-1].aiAnalyse=duiding;
  ritLogs[ritLogs.length-1].lokaal=true;
}

// Regelgebaseerde fase-duiding zonder AI. Gebruikt de drempels uit de
// PID-definitie (dH/dL/wH/wL) plus trend; produceert 1-3 korte zinnen NL.
function _faseLokaleDuiding(stats, fase){
  const afw=Object.values(stats).filter(s=>!s.ok);
  // De helling telt niet als "liep op": rond 0° is een procentuele trend
  // betekenisloos, en wat hij zegt staat in de terreinzin eronder.
  const stijgend=Object.entries(stats).filter(([pid,s])=>pid!=='TL01'&&s.trend>15).map(([,s])=>s);
  if(!Object.keys(stats).length) return 'Geen meetdata in deze fase.';
  const terrein=_faseTerrein(stats.TL01);
  if(!afw.length){
    let t='Alle gemeten waarden binnen normaal bereik.';
    if(stijgend.length) t+=` ${stijgend.map(s=>s.name).join(', ')} liep op tijdens de fase — bij een opwarmfase is dat normaal.`;
    return t+terrein;
  }
  // Beschrijf de afwijkingen kort en concreet
  const delen=afw.map(s=>{
    const def=getPidDef?.(Object.keys(stats).find(p=>stats[p]===s))||null;
    const richting=(def&&def.dH&&s.avg>=def.dH)||(def&&def.wH&&s.avg>=def.wH)?'te hoog'
                  :(def&&def.dL&&s.avg<=def.dL)||(def&&def.wL&&s.avg<=def.wL)?'te laag':'afwijkend';
    return `${s.name} ${richting} (${fv(s.avg)} ${s.unit})`;
  });
  return `Afwijking in deze fase: ${delen.join('; ')}. Wordt meegenomen in de eindbeoordeling.`+terrein;
}
/* Het terrein van een fase uit de helling (TL01). Bergop zijn hoge belasting
   en een oplopend koelwater normaal; dat moet naast de cijfers staan, anders
   leest een klim als een motor die zwoegt. Zelfde drempel als de caravanrit. */
const RIT_HELLING_DREMPEL=2.5;   // °
function _faseTerrein(h){
  if(!h || !(h.count>=10)) return '';
  const fv=v=>Number(v).toFixed(1);   // graden: op een tiende
  if(h.avg>=RIT_HELLING_DREMPEL) return ` De weg ging overwegend bergop (gemiddeld +${fv(h.avg)}°): hogere belasting en koelwater horen daarbij.`;
  if(h.avg<=-RIT_HELLING_DREMPEL) return ` De weg ging overwegend bergaf (gemiddeld ${fv(h.avg)}°): lage belasting en uitrollen horen daarbij.`;
  if(h.max-h.min>=2*RIT_HELLING_DREMPEL) return ` Heuvelachtig (helling ${fv(h.min)}° tot +${fv(h.max)}°).`;
  return '';
}

function isPIDOkVal(pid,val){
  // FIX C: gebruik centrale getPidDef() (dekt discoveredPIDDefs, ALL_PID_DEFS
  // én de uitgebreide PIDs 0164+) i.p.v. alleen discoveredPIDDefs/ALL_PID_DEFS.
  const def=(typeof getPidDef==='function'?getPidDef(pid):null)||discoveredPIDDefs.find(d=>d.pid===pid)||ALL_PID_DEFS[pid];
  if(!def) return true;
  if(def.dH&&val>=def.dH) return false; if(def.dL&&val<=def.dL) return false;
  if(def.wH&&val>=def.wH) return false; if(def.wL&&val<=def.wL) return false;
  return true;
}

async function stopRitAnalyse(){
  if(!ritActive) return;
  // Stoppen terwijl de app nog op de achtergrond stond: die laatste pauze
  // hoort ook van de meettijd af, anders telt hij stilte als meting.
  if(ritPauzeSinds){ ritPauzeTotaal+=Date.now()-ritPauzeSinds; ritPauzeSinds=0; }
  ritActive=false;
  ritEindTijd=Date.now();
  clearTimeout(ritFaseTimer); ritFaseTimer=null; clearInterval(ritTotalTimer);
  if(ritCollectInterval){ clearInterval(ritCollectInterval); ritCollectInterval=null; }
  // Was de rit geminimaliseerd? Toon het overlay weer zodat het rapport
  // zichtbaar wordt, en verwijder de zwevende pill.
  _removeRitPill();
  if(document.getElementById('ritDash')) document.getElementById('ritDash').style.display='block';
  document.getElementById('ritStopBtn').style.display='none';
  // Proefrit vanuit Koopcheck/Inkoop: altijd technisch, geen focus-keuze.
  // De technische uitslag wordt teruggegeven en gaat mee in het eindoordeel.
  if(window._koopProefritActief){
    document.getElementById('ritStatus').textContent='Proefrit klaar — technisch rapport...';
    log('Proefrit (koopcheck) klaar — technisch rapport','info');
    await generateRitRapport('techniek');
    try{
      // DE TWEEDE LEZER VAN DEZE RIT, EN HIJ KREEG NIETS (11-09-2026). Hier
      // stond `l.samenvatting || l.desc`, en geen van beide velden wordt in
      // deze app ooit op een ritLogs-regel gezet — analyseRitFase() schrijft
      // fase, duur, stats en aiAnalyse. De koopcheck kreeg dus letterlijk
      // "Stationair:  | Optrekken: ": fasenamen met niets erachter, die in het
      // eindoordeel over een aankoop terechtkwamen als een proefrit zonder
      // afwijkingen.
      //
      // Waarom dat zo lang stil bleef: de vangregel eronder sloeg nooit aan.
      // `tech` was niet leeg — er stonden fasenamen in — dus de || vond een
      // waarde en de "geen afwijkingen geregistreerd" verscheen nooit. Een lege
      // uitslag die er gevuld uitziet is precies de vorm die #188 duur maakt:
      // een gemist defect ziet er hetzelfde uit als een goede uitslag.
      //
      // aiAnalyse is de duiding die _faseLokaleDuiding() per fase al berekende,
      // inclusief de afwijkingen. Die hoort hier te staan.
      const tech=(ritLogs||[])
        .map(l=>l.aiAnalyse ? `${l.fase}: ${l.aiAnalyse}` : '')
        .filter(Boolean).join(' | ');
      koopProefritKlaar(tech || 'Proefrit voltooid (geen afwijkingen geregistreerd)');
    }catch(e){
      // Geen stille catch: zonder deze regel verdwijnt een fout in de
      // overdracht achter een uitslag die "voltooid" zegt.
      log(`Proefrit: de technische uitslag kwam niet rond — ${e&&e.message?e.message:e}`,'err');
      koopProefritKlaar('Proefrit voltooid');
    }
    return;
  }
  // Rit gestart vanuit Onderhoud Plannen → terug en analyse draaien
  if(window._ondPending){
    window._ondPending=false;
    try{ closeRitAnalyse?.(); }catch(e){ console.warn('closeRitAnalyse mislukt:', e); }
    openOnderhoud();
    setTimeout(()=>{ setOndRit('geen'); runOnderhoud(); }, 300);
    return;
  }
  // Rit gestart vanuit EV-check → terug en analyse draaien
  if(window._evPending){
    window._evPending=false;
    try{ closeRitAnalyse?.(); }catch(e){ console.warn('closeRitAnalyse mislukt:', e); }
    openEVCheck();
    setTimeout(()=>runEVCheck(), 300);
    return;
  }
  // Rijtest gestart vanuit het verzamelscherm (#443): terug naar de analyse
  // die erom vroeg. Die neemt deze rit dan als meting (plRitBron).
  if(PLVerzamel.naRit()){
    try{ closeRitAnalyse?.(); }catch(e){ console.warn('closeRitAnalyse mislukt:', e); }
    log('Proefrit klaar — terug naar de analyse die erom vroeg','info');
    return;
  }
  // Eerst de uitslag van de rit, dan pas de vraag of de AI een rapport maakt
  // (#443) — hetzelfde scherm als bij elke andere analyse, met de rit als bron.
  const _uit=await PLVerzamel.meet({ bron:plRitBron(), watVoor:'het ritrapport', aiTekst:'Laat de AI een ritrapport maken' });
  if(!_uit || !_uit.ai){
    document.getElementById('ritStatus').textContent='Rit klaar — geen AI-rapport gemaakt';
    log('Rit klaar — de AI-vraag is met nee beantwoord, geen rapport','info');
    return;
  }
  // 2-min check is altijd technisch (geen rijgedrag) → direct technisch rapport
  if(ritMode==='2min'){
    document.getElementById('ritStatus').textContent='Technische check klaar — rapport wordt gegenereerd...';
    log('Snelle technische check klaar — technisch rapport','info');
    await generateRitRapport('techniek');
    return;
  }
  document.getElementById('ritStatus').textContent='Analyse klaar — kies rapporttype';
  log('Rit analyse gestopt — rapporttype kiezen','info');
  showRitFocusModal();
}

// Keuze: voor wie is het rapport? Een garage/ANWB hoeft het rijgedrag
// niet te zien; de bestuurder wil soms juist alleen rijstijl-feedback.
function showRitFocusModal(){
  const C=PLCheck;
  C.venster('ritFocusModal', C.keuzes({ ic:'rapport', titel:'Wat moet in het rapport?', tekst:'Voor een garage of ANWB kies je Techniek — dan blijft je rijgedrag buiten beeld' }, [
    [C.ic('sleutel'), 'Alleen techniek', 'Staat van het voertuig — geschikt voor garage/ANWB', "ritFocusChosen('techniek')"],
    [C.ic('persoon'), 'Alleen rijgedrag', 'Rijstijl, efficiëntie en tips — voor jezelf', "ritFocusChosen('rijgedrag')"],
    [C.ic('lijst'), 'Beide', 'Volledig rapport met techniek én rijgedrag', "ritFocusChosen('beide')"],
  ]));
}
/* Welke onderbrekingen vielen in fase i, en hoeveel meettijd kostten ze?
   ritPauzeLog draagt de fase waarin hervat werd en ritLogs staat in diezelfde
   volgorde, dus de index is de koppeling. Dit telt alleen; wat een gat
   BETEKENT wordt gewogen door de weegregels van PLAanlevering, en dat oordeel
   hoort niet op twee plekken te staan. */
function _ritFaseGat(i){
  const g=(ritPauzeLog||[]).filter(p=>p.faseIdx===i);
  return { aantal:g.length, sec:g.reduce((a,p)=>a+p.sec,0) };
}

async function ritFocusChosen(focus){
  document.getElementById('ritFocusModal').style.display='none';
  document.getElementById('ritStatus').textContent='Analyse klaar — rapport wordt gegenereerd...';
  await generateRitRapport(focus);
}

/* De laatste rit als meting voor het verzamelscherm (#443). Elke fase bewaart
   zijn volledige reeks; pidHist houdt er maar 120 per sensor, op een rit een
   paar minuten. `sec` is de meettijd zonder de achtergrond, `rijSec` de tijd
   boven MEET_RIJ_KMH (PLVerzamel.rijSecUit) — dezelfde maat als de
   meetpoort. Geen rit: null. */
function plRitBron(){
  if(!ritStartTime || !ritEindTijd || ritActive) return null;
  const hist={};
  Object.keys(ritFaseData||{}).sort((a,b)=>a-b).forEach(i=>{
    const d=(ritFaseData[i]||{}).data||{};
    Object.keys(d).forEach(pid=>{ (hist[pid]||(hist[pid]=[])).push(...d[pid]); });
  });
  Object.keys(hist).forEach(pid=>hist[pid].sort((a,b)=>a.t-b.t));
  // Snelheid: uit de rit, en anders uit pidHist binnen het ritvenster.
  let snel=hist['010D'];
  if(!snel||!snel.length) snel=((typeof pidHist!=='undefined'&&pidHist['010D'])||[]).filter(h=>h.t>=ritStartTime&&h.t<=ritEindTijd);
  return { naam:'de rit van zojuist', hist, rit:true, eind:ritEindTijd,
           sec:Math.max(0,Math.round((ritEindTijd-ritStartTime-ritPauzeTotaal)/1000)),
           rijSec:PLVerzamel.rijSecUit(snel) };
}

async function generateRitRapport(focus='beide'){
  const v=getVehicle();
  // Werkelijke meettijd, dus zonder de tijd dat de app op de achtergrond lag.
  // Anders staat er "10:00 minuten" boven een rapport dat op vier minuten data
  // rust, en dat is precies het soort valse stelligheid dat we willen weren.
  const elapsed=Math.floor((Date.now()-ritStartTime-ritPauzeTotaal)/1000);
  const mins=Math.floor(elapsed/60), secs=elapsed%60;
  const focusLabel={techniek:'Technisch rapport',rijgedrag:'Rijgedrag rapport',beide:'Volledig rapport'}[focus];

  // Bouw rapport tekst
  const lines=[
    `PIDLANE — RIT ANALYSE: ${focusLabel.toUpperCase()}`,
    `Datum: ${new Date().toLocaleString('nl')}`,
    `Voertuig: ${v.merk||'?'} ${v.year||''} ${v.vin||''}`,
    `Rit duur: ${mins}:${secs.toString().padStart(2,'0')} minuten (werkelijk gemeten)`,
    ...(ritPauzeLog.length ? [`LET OP: ${ritPauzeLog.length}× onderbroken doordat de app op de achtergrond stond; ` +
        `${Math.round(ritPauzeTotaal/1000)} s zonder meetdata. Beoordeel de reeksen met die gaten in gedachten.`] : []),
    `Fases geanalyseerd: ${ritLogs.length}`,
    '',
    '═══════════════════════════════════',
    'FASE RESULTATEN:',
    '',
  ];

  // Vangnet om de opbouw heen. De bekende crash (#196) is hierboven bij de
  // bron weggenomen; dit staat er voor de vólgende. Het kost een rit dertien
  // minuten meten als het rapport halverwege omvalt, en die data is weg zodra
  // het scherm dicht gaat — het tekstbestand onderaan moet er dus hoe dan ook
  // komen. Geen stille catch: de fout gaat met zijn boodschap het log in.
  let sweepBlok='', allStats='';
  try{
  ritLogs.forEach((log,i)=>{
    const g=_ritFaseGat(i);
    lines.push(`FASE ${i+1}: ${log.fase} (${log.duur}s)` +
      (g.sec ? ` — ${g.sec} s zonder meetdata (${g.aantal}× op de achtergrond)` : ''));
    Object.values(log.stats).forEach(s=>{
      lines.push(`  • ${s.name}: gem=${fv(s.avg)} ${s.unit}, min=${fv(s.min)}, max=${fv(s.max)}, n=${s.count}${!s.ok?' ⚠ AFWIJKING':''}`);
    });
    if(log.aiAnalyse) lines.push(`  → AI: ${log.aiAnalyse.slice(0,200)}`);
    lines.push('');
  });

  // 10-min uitgebreide analyse: volledige sensor-sweep meenemen,
  // mét plausibiliteitscheck zodat meetfouten niet als defect gelden.
  if(ritMode==='10min' && ritSweepFindings.length){
    const sweepPairs=ritSweepFindings.map(f=>[f.pid,f.val]);
    const sq=buildQualityReport(sweepPairs);
    sweepBlok=sq.promptBlok;
    lines.push('═══════════════════════════════════');
    lines.push('VOLLEDIGE SENSOR-SWEEP — OPVALLENDE WAARDEN:');
    lines.push('');
    ritSweepFindings.forEach(f=>lines.push(`  ⚠ ${f.name}: ${fv(f.val)} ${f.unit}`));
    lines.push('');
  } else if(ritMode==='10min'){
    sweepBlok='\n\nVOLLEDIGE SENSOR-SWEEP: alle ondersteunde sensoren 1x uitgelezen, geen waarden buiten norm.';
  }

  // WAT DE AI KRIJGT, IS WAT ER IN HET RAPPORT STAAT. Tot 11-09-2026 ging hier
  // alleen het gemiddelde per sensor over de lijn, terwijl het tekstbestand
  // dat de gebruiker leest min, max en het aantal metingen wél had. Een
  // gemiddelde verstopt precies de piek waar een analyse over hoort te gaan:
  // 88 °C gemiddeld met een uitschieter naar 118 °C leest als "koelwater in
  // orde". Mens en model lezen nu dezelfde cijfers.
  //
  // Het weggevallen deel staat per fase erbij. Dat is een FEIT, geen oordeel —
  // het wegen gebeurt door de weegregels die PLAanlevering meestuurt (#188).
  allStats=ritLogs.map((l,i)=>{
    const g=_ritFaseGat(i);
    const kop=`${l.fase} (${l.duur}s` +
      (g.sec ? `, waarvan ${g.sec}s zonder meetdata door ${g.aantal}× achtergrond` : '') + ')';
    const cijfers=Object.values(l.stats).map(s=>
      `${s.name}=${fv(s.avg)}${s.unit} (min ${fv(s.min)}, max ${fv(s.max)}, ${s.count} metingen${!s.ok?', BUITEN NORM':''})`
    ).join(', ');
    return `${kop}: ${cijfers||'geen meetdata'}`;
  }).join('\n');
  }catch(e){
    log(`Rit rapport: de opbouw liep vast — ${e&&e.message?e.message:e}`,'err');
    lines.push(`LET OP: de opbouw van dit rapport liep vast (${e&&e.message?e.message:e}). De hierboven bewaarde meetdata is wat er gered is.`);
  }

  // Totaalanalyse via AI — opdracht afgestemd op het gekozen publiek
  document.getElementById('ritStatus').textContent='AI totaalanalyse...';

  const focusPrompt={
    techniek:`Schrijf een TECHNISCH conditierapport van het voertuig voor een garage of wegenwacht.
Beoordeel uitsluitend de technische staat: brandstoftrims, temperaturen, drukken, sensorwaarden, afwijkingen, slijtage-indicaties.
BELANGRIJK: zeg NIETS over rijstijl, rijgedrag, acceleratiepatronen of de bestuurder — alleen de techniek.
Geef: SAMENVATTING, BEVINDINGEN, PRIORITEIT ACTIES (🔴/🟡/🟢), ONDERHOUDSADVIES`,
    rijgedrag:`Schrijf een RIJGEDRAG-rapport voor de bestuurder zelf.
Beoordeel uitsluitend de rijstijl: toerentalgebruik, gasklep/pedaalgedrag, acceleratiepatronen, zuinigheid, schakelmomenten.
BELANGRIJK: zeg NIETS over technische defecten of onderhoudsadvies — alleen rijstijl en concrete bespaartips.
Geef: SAMENVATTING, RIJSTIJL ANALYSE, BESPAARPOTENTIEEL, TIPS`,
    beide:`Analyseer deze complete rit volledig: zowel de technische staat van het voertuig als het rijgedrag van de bestuurder.
Geef: SAMENVATTING, TECHNISCHE BEVINDINGEN, RIJGEDRAG, PRIORITEIT ACTIES (🔴/🟡/🟢), AANBEVELINGEN`
  }[focus];

  try{
    const _ftr=vehicleFuelType();
    const ritFuelNote = _ftr==='elektrisch'
      ? '\nLET OP: dit is een ELEKTRISCH voertuig — praat over energieverbruik (kWh) en rij-efficiëntie, NIET over brandstof, brandstoftrim, toerental-zuinigheid of liters.'
      : _ftr==='diesel' ? '\nDit is een diesel — let op DPF/roetfilter en AdBlue/SCR waar relevant.' : '';
    // Dezelfde samenvatting over de hele rit als op het verzamelscherm (#443),
    // naast de cijfers per fase: zo leest elk rapport zijn sensoren in één vorm.
    let ritMeetBlok='', _rs=null;
    try{ const _rb=plRitBron(); _rs=PLVerzamel.vanBron(_rb); if(_rs) ritMeetBlok=PLVerzamel.promptBlok(_rs,{sec:_rb.sec,rijSec:_rb.rijSec}); }
    catch(e){ console.warn('Rit rapport: samenvatting over de hele rit niet gemaakt (#443)', e); }
    const totalAnalysis=await apiFetch(
      `${focusPrompt}${ritFuelNote}\n\nRit van ${mins} minuten met een ${v.merk||'auto'} ${v.model||''}. Antwoord in het Nederlands.\n\nFase data:\n${allStats}${ritMeetBlok}${sweepBlok}\n\nSluit het rapport af met deze exacte zin op een nieuwe regel: ${RAPPORT_DISCLAIMER}${PLRapport.instructie()}`,
      3000, null, null,
      // De onderbrekingen tellen hier dubbel: dit rapport gaat over een reeks
      // over tijd, en juist daar leest een gat als een sensor die uitvalt (#188).
      // Via de meetfase (#565): de sensoren uit de samenvatting zijn daar over
      // de hele rit beoordeeld, en krijgen geen tweede oordeel op hun waarde
      // van nu.
      PLVerzamel.aanlevering({ bron:'de rit', sam:_rs },
        focusLabel + ' over een rit van ' + mins + ' minuten — ' +
               (focus==='techniek' ? 'uitsluitend de technische staat.'
                : focus==='rijgedrag' ? 'uitsluitend de rijstijl van de bestuurder.'
                : 'techniek én rijgedrag.'),
        'rit')
    );
    // Rapport beschikbaar maken voor PDF-export
    lines.push('═══════════════════════════════════');
    lines.push(focus==='techniek'?'TECHNISCHE ANALYSE:':focus==='rijgedrag'?'RIJGEDRAG ANALYSE:':'TOTAAL AI ANALYSE:');
    lines.push(PLRapport.zonderBlok(totalAnalysis));
    // Fix 15-07: _lastAIReport werd hier al gezet én daarna nogmaals door
    // renderAIText() hieronder (met andere tekst) → twee archief-entries voor
    // één rit-rapport. renderAIText zet hem nu als enige (incl. html + disclaimer).
    document.getElementById('ritStatus').textContent=`Rit rapport klaar — ${mins}:${secs.toString().padStart(2,'0')} min geanalyseerd`;

    // Sluit het rit-overlay en toon de evaluatie in het rechter AI-paneel.
    // (Fix 19-07: stond hier dubbel — closeRitAnalyse roept zelf al goHome aan.)
    closeRitAnalyse();
    activateAIPane();
    // goHome legt Home bovenop: het rapport stond er wel, maar je zag het niet.
    document.getElementById('welcomeScreen')?.classList.add('hidden');
    const aiContent=document.getElementById('aiContent');
    aiContent.innerHTML='';

    // AI totaalanalyse
    const aiDiv=document.createElement('div');
    renderAIText(totalAnalysis,aiDiv);
    aiContent.appendChild(aiDiv);
    // Erboven: welke rit dit was, en per fase of er iets buiten bereik lag.
    const ritUit=document.createElement('div');
    ritUit.className='rit-uitslag';
    ritUit.innerHTML=(ritLogs.length?'<div class="rit-uitslag-ring">'+ritRingHtml(ritUitslagModel(ritLogs))+'</div>':'')+PLCheck.regels([[plIcoon('auto'), `Rit Evaluatie — ${focusLabel}`, `${ritLogs.length} fases — ${mins}:${secs.toString().padStart(2,'0')} minuten`]]
      .concat(ritLogs.map(l=>{ const mis=Object.values(l.stats||{}).some(x=>!x.ok); return [plIcoon(mis?'lampje':'vink'), l.fase, '', mis?'oranje':'groen']; })));
    aiContent.prepend(ritUit);   // eerst de uitslag, dan het rapport
    try{ if(window.PLWow) PLWow.rit(ritUit.querySelector('.rit-uitslag-ring')); }catch(e){ console.warn('Ritrapport: moment niet gespeeld', e); }

    // Download + PDF knoppen
    const btnRow=document.createElement('div');
    btnRow.className='fc-knoppen';
    const dlBtn=document.createElement('button');
    dlBtn.className='fc-k';
    dlBtn.innerHTML=plIcoon('bewaar')+'Tekst';
    dlBtn.onclick=()=>download(`proefrit-${plDatumLokaal()}.txt`,lines.join('\n'));
    const pdfBtn=document.createElement('button');
    pdfBtn.className='fc-k';
    pdfBtn.innerHTML=plIcoon('rapport')+'PDF';
    pdfBtn.onclick=function(){exportAIReportPDF(this);};
    btnRow.appendChild(dlBtn); btnRow.appendChild(pdfBtn);
    aiContent.appendChild(btnRow);

  }catch(e){
    // GEEN STILLE CATCH. Dit blok schreef tot 11-09-2026 bij élke fout
    // "geen AI beschikbaar" — een tegoedfout, een netwerkfout en een bug in de
    // opbouw kregen alle drie dezelfde geruststellende tekst. Daardoor stond
    // #196 als één regel in het logboek en zag de gebruiker alleen dat er geen
    // rapport kwam. De boodschap van de fout gaat nu mee.
    const msg=(e&&e.message)?e.message:String(e);
    log(`Rit rapport: de AI-analyse mislukte — ${msg}`,'err');
    lines.push('═══════════════════════════════════');
    lines.push(`AI-ANALYSE NIET GELUKT: ${msg}`);
    lines.push('De gemeten fasegegevens hierboven zijn wél bewaard.');
    const el=document.getElementById('ritStatus');
    if(el) el.textContent='Rapport klaar zonder AI-analyse — zie logboek voor de reden';
    closeRitAnalyse();
  }

  // Auto download rapport
  download(`proefrit-${plDatumLokaal()}.txt`,lines.join('\n'));
  log('🚗 Rit rapport gedownload','ok');
}
