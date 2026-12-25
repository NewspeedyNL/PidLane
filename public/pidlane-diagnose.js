// ══════════════════════════════════════════════════════════════════
// pidlane-diagnose.js
// Smart Diagnose + klacht-gestuurde PID-focus
// Afgesplitst uit index.html (opsplitsronde 2026-07-28). Classic script:
// geen module, geen IIFE — globals blijven globaal voor inline handlers.
// ══════════════════════════════════════════════════════════════════
// ════════════════════════════════════════
// SMART DIAGNOSE
// ════════════════════════════════════════
function tc(el){el.classList.toggle('on');}

// ══════════════════════════════════════════════════════
// IDEE 5 — KLACHT-GESTUURDE PID-FOCUS
// Op basis van de klachtomschrijving worden de meest relevante PIDs aan
// activePIDs toegevoegd én via _focusPIDs op het snelste poll-tempo gezet.
// ══════════════════════════════════════════════════════
// → COMPLAINT_FOCUS verplaatst naar pidlane-data.js
function applyComplaintFocus(text){
  _focusPIDs=new Set();
  const matched=new Set();
  for(const rule of COMPLAINT_FOCUS){
    if(rule.kw.some(k=>text.includes(k))){
      rule.pids.forEach(p=>matched.add(p));
    }
  }
  if(!matched.size) return;
  // Alleen PIDs die de auto kan leveren (of in demo) — als handmatige keuze
  // markeren zodat ensurePIDListActive ze niet wegfiltert.
  matched.forEach(p=>{
    if(demoMode || (supportedPIDs.size>0?supportedPIDs.has(p):getPidDef(p))){
      // Toevoegpoort (§15, ronde 6). De klachtregels zijn generiek — "rook"
      // trekt roet- en NOx-sensoren aan, ook op een benzineauto. Dat ging
      // hier ongefilterd naar binnen; de gate zegt nu of het mag.
      if(!pidToevoegen(p).ok.length) return;
      _focusPIDs.add(p);
      _pidNextPoll[p]=0; // direct aan de beurt
    }
  });
  log(`🎯 Klacht-focus: ${_focusPIDs.size} sensoren op hoog tempo`,'info');
}

// ── Deur 1: efficiente opslag/ophalen van diagnose-resultaten (cache + historie) ──
function _diagNorm(s){ return String(s||'').toLowerCase().replace(/\s+/g,' ').trim(); }
function _diagSig(v, desc, chips, whenChips, dtc){
  return JSON.stringify({
    m:_diagNorm(v&&v.merk), mo:_diagNorm(v&&v.model), y:_diagNorm(v&&v.year), b:_diagNorm(v&&v.brandstof),
    d:_diagNorm(desc),
    s:(chips||[]).map(_diagNorm).sort(),
    w:(whenChips||[]).map(_diagNorm).sort(),
    t:(dtc||[]).map(_diagNorm).sort()
  });
}
function _diagKey(sig){ let h=0; for(let i=0;i<sig.length;i++){ h=(h*31+sig.charCodeAt(i))|0; } return 'pl_diag_'+(h>>>0).toString(36); }
const DIAG_CACHE_TTL=1000*60*60*24*14; // 14 dagen
function diagCacheGet(sig){
  try{ const raw=localStorage.getItem(_diagKey(sig)); if(!raw) return null;
    const o=JSON.parse(raw); if(!o||o.sig!==sig) return null;
    if(Date.now()-(o.ts||0)>DIAG_CACHE_TTL) return null;
    return Array.isArray(o.causes)?o.causes:null;
  }catch(e){ return null; }
}
// Demo: het antwoord steunt op verzonnen sensorwaarden. De cache is op
// merk/model/jaar gesleuteld, dus hij zou dat antwoord veertien dagen lang
// aan een echte auto van hetzelfde type geven.
function _diagDemo(){ try{ return typeof demoMode!=='undefined' && !!demoMode; }catch(e){ return false; } }
function diagCacheSet(sig, causes){
  if(_diagDemo()) return;
  try{ localStorage.setItem(_diagKey(sig), JSON.stringify({sig, ts:Date.now(), causes})); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
}
function diagHistoryAdd(v, desc, causes){
  if(_diagDemo()) return;
  try{
    const id=_diagNorm((v&&(v.vin||v.merk))||'algemeen').replace(/\s+/g,'');
    const key='pl_diaghist_'+id;
    const arr=JSON.parse(localStorage.getItem(key)||'[]');
    arr.unshift({ ts:Date.now(), desc:String(desc||'').slice(0,120),
      top:(causes||[]).slice(0,3).map(c=>({ n:String(c.naam||'').slice(0,60), k:c.kans||'' })) });
    localStorage.setItem(key, JSON.stringify(arr.slice(0,25)));
  }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
}
async function findCauses(force){
  const desc=document.getElementById('diagDesc').value.trim();
  const chips=[...document.querySelectorAll('#diagChips .chip.on')].map(c=>c.textContent);
  const whenChips=[...document.querySelectorAll('#diagWhen .chip.on')].map(c=>c.textContent);
  const whenLine=whenChips.length?('\nWanneer: '+whenChips.join(', ')):'';
  if(!desc&&!chips.length&&!whenChips.length){showToast('Beschrijf het probleem of selecteer symptomen.', 3000);return;}
  if(!(await preAnalysisCheck())) return;

  // ── IDEE 5: klacht-gestuurde focus — relevante PIDs op hoog tempo ──
  applyComplaintFocus((desc+' '+chips.join(' ')).toLowerCase());
  await ensurePIDsActive('emissie');

  document.getElementById('dstep2').style.display='block';
  document.getElementById('dsn1').className='dsn done'; document.getElementById('dsn1').innerHTML=plIcoon('vink');
  PLCheck.zetRing('diagRing', {ic:'sleutel', soort:'bezig'});
  document.getElementById('dsn2').className='dsn active';
  document.getElementById('btnFindCauses').disabled=true;
  document.getElementById('causesBox').innerHTML=PLCheck.stand('bezig', 'AI zoekt meest voorkomende oorzaken...');
  document.getElementById('dstep3').style.display='none';

  const v=getVehicle();

  // PID beschikbaarheidscheck — welke diagnostische PIDs heeft deze auto?
  const KEY_DIAG_PIDS=[
    {pid:'0106',name:'Brandstoftrim kort',alt:'0107'},
    {pid:'0107',name:'Brandstoftrim lang',alt:null},
    {pid:'0110',name:'MAF luchtmassameter',alt:'010B'},
    {pid:'0105',name:'Koelwater temp',alt:'015C'},
    {pid:'0142',name:'Accuspanning',alt:null},
    {pid:'010C',name:'Motortoerental',alt:null},
    {pid:'010A',name:'Brandstofdruk',alt:'0110'},
    {pid:'0114',name:'O2 sensor B1S1',alt:'0124'},
    {pid:'0115',name:'O2 sensor B1S2',alt:'0125'},
    {pid:'012C',name:'EGR positie',alt:null},
  ];
  const pidStatus=KEY_DIAG_PIDS.map(p=>({
    ...p,
    available: supportedPIDs.size===0||supportedPIDs.has(p.pid),
    altAvailable: p.alt&&(supportedPIDs.size===0||supportedPIDs.has(p.alt)),
    hasData: pidVals[p.pid]!==undefined,
  }));
  const available=pidStatus.filter(p=>p.available);
  const missing=pidStatus.filter(p=>!p.available&&!p.altAvailable);
  const withAlt=pidStatus.filter(p=>!p.available&&p.altAvailable);
  const reliability=Math.round((available.length/KEY_DIAG_PIDS.length)*100);

  // Toon PID beschikbaarheid boven de oorzaken
  const pidRegels=available.map(p=>[plIcoon('vink'), p.name, '', 'groen'])
    .concat(withAlt.map(p=>[plIcoon('wissel'), p.name, 'alternatief: '+(KEY_DIAG_PIDS.find(x=>x.pid===p.alt)?.name||p.alt), 'oranje']))
    .concat(missing.map(p=>[plIcoon('kruis'), p.name, 'ontbreekt', 'rood']));
  const pidInfoHtml=`<details class="fc-plan"><summary><span>Diagnose PIDs</span> <b class="tc-lbl ${reliability>=75?'groen':reliability>=50?'oranje':'rood'}">${reliability}% betrouwbaar</b></summary>${PLCheck.regels(pidRegels)}</details>`;
  const prompt=`Je bent expert automonteur met 20 jaar ervaring. Geef de 4 meest VOORKOMENDE oorzaken voor dit probleem, gesorteerd op hoe vaak je ze ziet.

Voertuig: ${v.merk||'?'} ${v.model||''} ${v.year||''} ${v.motor||''} ${v.brandstof?'('+v.brandstof+')':''}
Beoordeel alleen op basis van beschikbare sensordata. Geen aannames over turbo/diesel/AdBlue/hybride tenzij het voertuigtype of de data dit aantoont.
Beschrijving: ${desc}
Symptomen: ${chips.join(', ')||'geen'}${whenLine}
DTC codes: ${formatDtcCodes(dtcCodes)}

Beschikbare diagnose PIDs (${reliability}% dekking):
✅ Beschikbaar: ${available.map(p=>p.name).join(', ')||'geen'}
⚠ Alternatief: ${withAlt.map(p=>p.name).join(', ')||'geen'}
❌ Ontbreekt: ${missing.map(p=>p.name).join(', ')||'geen'}

Pas je check_pids aan op basis van wat beschikbaar is. Gebruik alternatieven waar nodig.

Antwoord met UITSLUITEND een geldige JSON-array — geen inleiding, geen tekst eromheen, geen markdown of backticks. Houd 'uitleg' kort (max 25 woorden). Gebruik in check_pids ALLEEN hex-PID-codes uit de beschikbare lijst hierboven.
Formaat (exact deze sleutels):
[{"naam":"Naam","kans":"hoog|med|laag","frequentie":"65% van gevallen","uitleg":"Waarom","check_pids":["0106","0107"],"check_uitleg":"Wat te zien","check_waarden":{"0106":{"min":10,"max":30,"beschrijving":"STFT hoog"}},"bewijs_logica":"Als X dan Y"}]`;

  try{
    const _sig=_diagSig(v, desc, chips, whenChips, dtcCodes);
    let causes=null, fromCache=false;
    if(!force){ const c=diagCacheGet(_sig); if(c&&c.length){ causes=c; fromCache=true; } }
    if(!causes){
      // {meet:false} met opzet (#188). Deze aanroep vraagt om UITSLUITEND een
      // JSON-array; de weegregels van de aanlevering vragen om uitleg in
      // woorden, en die twee opdrachten sluiten elkaar uit — een model dat
      // netjes toelicht dat iets niet beoordeeld is, levert JSON op die
      // parseCausesJSON() weggooit. Dit pad zet zijn dekking bovendien zelf al
      // in de prompt (✅ beschikbaar / ⚠ alternatief / ❌ ontbreekt hierboven),
      // dus er gaat niets verloren.
      const text=await apiFetch(prompt,2200,null,null,{meet:false});
      causes=parseCausesJSON(text);
      if(!causes.length){ causes=[{naam:'Analyse',kans:'med',frequentie:'',uitleg:String(text).replace(/```json|```/g,'').trim().slice(0,300),check_pids:[],check_uitleg:'',check_waarden:{},bewijs_logica:''}]; }
      try{ fillCausePids(causes, (available||[]).map(p=>p.pid).concat((withAlt||[]).map(p=>p.alt))); }catch(e){ console.warn('fillCausePids mislukt:', e); }
      diagCacheSet(_sig, causes);
      diagHistoryAdd(v, desc, causes);
    }
    diagCauses=causes;
    document.getElementById('causesBox').innerHTML=pidInfoHtml + (fromCache?'<div class="fc-uitleg">Uit geheugen (zelfde voertuig + symptomen) — <a href="#" onclick="findCauses(true);return false">opnieuw analyseren</a></div>':'');
    const causesEl=document.createElement('div');
    document.getElementById('causesBox').appendChild(causesEl);
    renderCauses(causes,causesEl);
    PLCheck.zetRing('diagRing', {getal:causes.length, eenheid:causes.length===1?'oorzaak':'oorzaken'});
    log(`${causes.length} oorzaken ${fromCache?'(uit geheugen)':'gevonden'} (${reliability}% PID dekking)`,'ok');
  }catch(e){
    document.getElementById('causesBox').innerHTML=pidInfoHtml+PLCheck.stand('err', 'Fout: '+foutTekst(e));
    PLCheck.zetRing('diagRing', {ic:'lampje', soort:'rood'});
  }
  document.getElementById('btnFindCauses').disabled=false;
}

// ── Robuuste JSON-parser voor AI-oorzaken (vangt markdown-fences + afkapping op) ──
function parseCausesJSON(text){
  if(!text) return [];
  let t=String(text).replace(/```json/gi,'').replace(/```/g,'').trim();
  const a=t.indexOf('['); if(a>=0) t=t.slice(a);
  try{ const r=JSON.parse(t); if(Array.isArray(r)) return r; }catch(e){ /* stil: JSON kan corrupt of leeg zijn */ }
  // afkap-reparatie: knip tot laatste volledige object en sluit de array
  try{ const lb=t.lastIndexOf('}'); if(lb>0){ const r=JSON.parse(t.slice(0,lb+1)+']'); if(Array.isArray(r)) return r; } }catch(e){ /* stil: tussenstap in de parseerketen — knipt tot het laatste volledige object, mislukt ook dit dan volgt de laatste poging hieronder */ }
  // laatste redmiddel: losse objecten eruit vissen
  try{ const objs=t.match(/\{[^{}]*\}/g)||[]; const r=objs.map(o=>{try{return JSON.parse(o);}catch(_){return null;}}).filter(Boolean); if(r.length) return r; }catch(e){ /* stil: laatste stap van de parseerketen — mislukt ook dit, dan blijft het resultaat leeg */ }
  return [];
}
// ── Leid relevante PIDs af uit oorzaak-tekst (alleen wat de auto echt levert) ──
function _pidKeywordCandidates(txt){
  txt=(txt||'').toLowerCase(); const m=[]; const add=(...c)=>c.forEach(x=>{ if(!m.includes(x)) m.push(x); });
  if(/trim|mengsel|lambda|injector|rijk|arm|brandstofverhouding|sproei|spuitpat/.test(txt)) add('0106','0107','0108','0109','0134','0114');
  if(/misfire|ontsteking|bougie|stotter|hapert|overslaan|cilinder/.test(txt)) add('010C','0104','0111','0106');
  if(/maf|luchtmassa|lucht|inlaat|luchtfilter/.test(txt)) add('0110','010B','010F');
  if(/egr/.test(txt)) add('012C','0105');
  if(/koel|oververhit|temperat|thermostaat/.test(txt)) add('0105');
  if(/druk|pomp|toevoer/.test(txt)) add('010A','010B');
  if(/turbo|laaddruk|boost/.test(txt)) add('010B','0170');
  if(/accu|spanning|dynamo|alternator|start/.test(txt)) add('0142');
  if(/gasklep|throttle|vermogen/.test(txt)) add('0111','0104','010C');
  if(/toerental|stationair|idle|rpm/.test(txt)) add('010C','0104');
  return m;
}
function fillCausePids(causes, availCodes){
  const avail=(availCodes||[]).map(String).filter(Boolean); const availSet=new Set(avail);
  (causes||[]).forEach(c=>{
    let pids=Array.isArray(c.check_pids)?c.check_pids.map(String):[];
    if(availSet.size) pids=pids.filter(p=>availSet.has(p));            // alleen leverbare PIDs
    if(!pids.length){
      let cand=_pidKeywordCandidates((c.naam||'')+' '+(c.uitleg||''));
      if(availSet.size) cand=cand.filter(p=>availSet.has(p));
      if(!cand.length && avail.length) cand=avail.slice(0,4);          // fallback: kern-PIDs van deze auto
      pids=cand;
    }
    c.check_pids=pids.slice(0,6);
  });
  return causes;
}
function renderCauses(causes, container){
  const box=container||document.getElementById('causesBox'); box.innerHTML='';
  if(!causes.length){box.innerHTML=PLCheck.tip('Geen oorzaken gevonden. Probeer uitgebreider te beschrijven.');return;}
  const E=PLCheck.esc, grid=document.createElement('div'); grid.className='fc-rijen'; box.appendChild(grid);
  causes.forEach((c,i)=>{
    const card=document.createElement('button'); card.type='button'; card.className='fc-rij cause-card'; card.id='cc-'+i;
    const kl=c.kans==='hoog'?'rood':c.kans==='med'?'oranje':'groen';
    const ptxt=c.kans==='hoog'?'HOOG':c.kans==='med'?'MED':'LAAG';
    const pids=(c.check_pids||[]).map(p=>{const d=PIDS.find(x=>x.pid===p);return d?d.name:p;}).join(' · ');
    card.innerHTML=`<div class="fc-s ${kl}">${i+1}</div><span>${E(c.naam)}<small><b class="tc-lbl ${kl}">${ptxt}</b>${c.frequentie?' · '+E(c.frequentie):''}</small><small>${E(c.uitleg)}</small>${pids?`<small class="cause-pids">${E(pids)}</small>`:''}</span>${plIcoon('verder')}`;
    card.onclick=()=>verifyCause(i,c);
    grid.appendChild(card);
  });
  const hint=document.createElement('div');
  hint.className='fc-uitleg';
  hint.textContent='Klik op een oorzaak om live PID-data te meten en de diagnose te bewijzen of uit te sluiten';
  box.appendChild(hint);
}

async function verifyCause(idx,cause){
  document.querySelectorAll('.cause-card').forEach(c=>c.classList.remove('sel'));
  document.getElementById('cc-'+idx)?.classList.add('sel');
  selectedCause=cause;
  document.getElementById('dstep3').style.display='block';
  document.getElementById('dsn3').className='dsn active';
  document.getElementById('pidCheckBox').innerHTML=PLCheck.stand('bezig', 'PIDs meten voor verificatie...');
  document.getElementById('verdictBox').innerHTML='';
  document.getElementById('nextCauseBox').innerHTML='';

  const results=[];
  for(const pid of (cause.check_pids||[])){
    const def=getPidDef(pid); if(!def) continue;
    let val=pidVals[pid];
    // Bus per read claimen (fase 1): korte lezer, dus eerlijk delen met de
    // poll-loop i.p.v. de hele lus blokkeren.
    if(val===undefined) val=demoMode?demo(pid):validateAndSmooth(pid,parsePID(pid,await withBus('verificatie',()=>sendCmd((typeof pidCmd==='function')?pidCmd(pid):('01'+pid.slice(2))))));
    if(val!==null&&val!==undefined) updPID(pid,val);

    const exp=cause.check_waarden?.[pid];
    let color='unknown',verdict='';
    if(val!==null&&val!==undefined){
      if(exp){
        if(val>=exp.min&&val<=exp.max){color='bad';verdict=`${fv(val)} ${def.unit} — bevestigt diagnose (${exp.min}–${exp.max})`;}
        else{color='ok';verdict=`${fv(val)} ${def.unit} — normaal`;}
      } else {
        const d2=getPidDef(pid);
        if(d2){
          if((d2.dH&&val>=d2.dH)||(d2.dL&&val<=d2.dL)){color='bad';verdict=`${fv(val)} ${def.unit} — kritiek`;}
          else if((d2.wH&&val>=d2.wH)||(d2.wL&&val<=d2.wL)){color='warn';verdict=`${fv(val)} ${def.unit} — afwijkend`;}
          else{color='ok';verdict=`${fv(val)} ${def.unit} — normaal`;}
        } else {color='ok';verdict=`${fv(val)} ${def.unit}`;}
      }
    } else {verdict='Geen data';}
    results.push({pid,name:def.name,unit:def.unit,val,verdict,color,exp});
  }
  renderPIDCheck(results,cause);
  generateVerdict(results,cause,idx);
}

function renderPIDCheck(results,cause){
  const box=document.getElementById('pidCheckBox'); box.innerHTML='';
  const E=PLCheck.esc, KL={ok:'groen', bad:'rood', warn:'oranje'};
  if(!results.length){ box.innerHTML=PLCheck.tip('Geen specifieke PIDs voor deze oorzaak.'); return; }
  box.innerHTML=(cause.bewijs_logica?`<div class="fc-uitleg"><strong>Bewijs logica:</strong> ${E(cause.bewijs_logica)}</div>`:'')+
    PLCheck.regels(results.map(r=>[plIcoon(r.color==='ok'?'vink':r.color==='unknown'?'info':'lampje'), r.name,
      r.verdict+(r.exp?` · Afwijkend bereik: ${r.exp.min}–${r.exp.max} ${r.unit}`:''), KL[r.color]||'']));
}

function generateVerdict(results,cause,idx){
  const vbox=document.getElementById('verdictBox');
  const measured=results.filter(r=>r.val!==null&&r.val!==undefined);
  if(!measured.length){renderNextCause(idx);return;}
  const bad=results.filter(r=>r.color==='bad').length;
  const ok=results.filter(r=>r.color==='ok').length;
  const total=measured.length;
  let cls,title,body;
  if(bad>=Math.ceil(total*.6)){cls='rood';title='Diagnose bevestigd';body=`PID-data wijst sterk op <strong>${PLCheck.esc(cause.naam)}</strong>. ${bad}/${total} sensoren tonen afwijkingen.`;}
  else if(ok>=Math.ceil(total*.7)){cls='groen';title='Oorzaak uitgesloten';body=`Geen bewijs voor <strong>${PLCheck.esc(cause.naam)}</strong> in de live data. Probeer de volgende oorzaak.`;}
  else{cls='oranje';title='Gemengd bewijs';body=`Niet eenduidig voor <strong>${PLCheck.esc(cause.naam)}</strong>. Meer meting aanbevolen.`;}
  // De uitslag is de ring: hoeveel van de gemeten sensoren afwijken.
  vbox.innerHTML=PLCheck.uitslag({getal:bad, eenheid:'van '+total, deel:bad/total*100, soort:cls, titel:title, tekst:body});
  const ai=document.createElement('button'); ai.type='button'; ai.className='fc-k accent'; ai.textContent='Volledige AI analyse';
  ai.onclick=()=>runDiagAI(cause.naam.replace(/'/g,''));
  vbox.appendChild(ai);
  PLCheck.zetRing('diagRing', {ic:cls==='groen'?'vink':'lampje', soort:cls});
  log(`Verdict: ${title}`,'info');
  renderNextCause(idx);
}
function renderNextCause(idx){
  const nb=document.getElementById('nextCauseBox'); nb.innerHTML='';
  const next=diagCauses[idx+1];
  if(!next) return;
  const btn=document.createElement('button'); btn.type='button'; btn.className='fc-k';
  btn.textContent=`Volgende: ${idx+2}. ${next.naam}`;
  btn.onclick=()=>verifyCause(idx+1,next);
  nb.appendChild(btn);
}
async function runDiagAI(causeName){
  // Eerst de meting (24-09-2026): de uitwerking leest de sensordata, dus hier
  // hoort het meetscherm — met "gebruik de meting van zojuist", "nog even
  // meten" en "annuleren". De oorzakenlijst ervóór gebruikt alleen de
  // klachttekst en krijgt dit scherm dus niet. Geen profiel: de verificatie
  // heeft de sensoren van deze oorzaak al aangezet, en een profiel zou die
  // selectie hier overschrijven.
  //
  // Sinds 07-10-2026 is dat het verzamelscherm (PLVerzamel): eerst de data en
  // wat opvalt, dan pas de vraag of de AI mag. De AI krijgt dezelfde
  // samenvatting over het meetvenster, niet alleen de laatste waarde.
  const uit=await PLVerzamel.meet({niveau:'normaal', profiel:false, watVoor:'de uitwerking van "'+causeName+'"',
    klacht:[(document.getElementById('diagDesc')||{}).value||'', 'verdenking: '+causeName].filter(Boolean).join(' — ')});
  if(!uit || !uit.ai) return;
  const v=getVehicle();
  const desc=document.getElementById('diagDesc').value;
  const chips=[...document.querySelectorAll('#diagChips .chip.on')].map(c=>c.textContent).join(', ');
  const pdata=PLVerzamel.promptBlok(uit.sam,{sec:uit.sec, rijSec:uit.rijSec});
  const prompt=`Voertuig: ${v.merk} ${v.model} ${v.year}\nProbleem: ${desc}\nSymptomen: ${chips}\nOorzaak: ${causeName}\nPID data:${pdata||'\n(geen)'}\nDTC: ${formatDtcCodes(dtcCodes)}\n\nGeef: SAMENVATTING, REPARATIE STAPPEN, KAN IK HET ZELF?, KOSTEN SCHATTING, URGENTIE`;
  const btn=document.getElementById('aiBtn'); if(btn) btn.disabled=true;
  const diagOut=document.getElementById('aiContentDiag');
  // Geen profiel: er is gemeten op de selectie van deze oorzaak, en tot
  // 20-10-2026 beloofde dit de AI hier een dekking over het emissieprofiel —
  // ook bij een bobine of een thermostaat.
  await callAI(prompt,diagOut,PLVerzamel.aanlevering(uit,
    'Bevestig of ontkracht deze oorzaak met de gemeten sensordata, en geef de reparatiestappen.'));
  try{ diagOut.scrollIntoView({behavior:'smooth',block:'start'}); }catch(e){ /* stil: element kan al weg zijn of ondersteunt dit niet */ }
  if(btn) btn.disabled=false;
}
