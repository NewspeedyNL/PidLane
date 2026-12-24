// ══════════════════════════════════════════════════════════════════
// pidlane-correlatie.js
// Deterministische PID-correlatie-engine
// Afgesplitst uit index.html (opsplitsronde 2026-07-28). Classic script:
// geen module, geen IIFE — globals blijven globaal voor inline handlers.
// ══════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
// IDEE 4 — DETERMINISTISCHE PID-CORRELATIE-ENGINE
// Detecteert bekende verdachte combinaties zonder AI (snel, offline, altijd).
// Draait na elke pollronde; resultaat verschijnt als bevindingen-banner.
// ══════════════════════════════════════════════════════
// → CORRELATION_RULES verplaatst naar pidlane-data.js
//
// ── DE BRON VAN DE OVERSTROMING (issue #60, 30-08-2026) ──────────────
// De balk liep in demostand vol tot voorbij de onderkant van het scherm. De
// verleiding is dan om naar CORRELATION_RULES te kijken, maar dat zijn er
// vijf en die zijn hier niet het probleem. Het tweede deel van deze engine
// is dat wél: "leren-van-normaal" levert een bevinding PER ACTIEF PID dat
// meer dan BASE_DREMPEL sigma van zijn eigen historie afwijkt. Met 40
// aangevinkte sensoren zijn dat in het slechtste geval 40 regels — en in
// demostand is dat bijna het gunstigste geval, want die data is gesimuleerd
// en heeft met de opgebouwde historie van een échte auto niets te maken.
//
// Vandaar dat het plafond hier zit en niet bij de regels: het aantal
// bevindingen is niet fout, het aantal dat tegelijk IN BEELD past wel. De
// AI krijgt via correlationLines() nog steeds alles.
// ══════════════════════════════════════════════════════

// Hoeveel bevindingen er in de live view passen zonder hem over te nemen.
const BEV_MAX = 2;
const BEV_SLEUTEL = 'pl_bevindingen';

// Aan/uit. Alleen de BALK gaat uit — de engine blijft draaien en de AI krijgt
// de bevindingen gewoon mee. Dat verschil staat ook letterlijk in het venster,
// want "uit" dat stiekem ook de analyse verandert is precies het soort dubbele
// betekenis waar deze codebase al drie keer een bug aan overhield.
let _bevAan = true;
try { _bevAan = localStorage.getItem(BEV_SLEUTEL) !== '0'; }
catch(e){ console.warn('Voorkeur voor de bevindingenbalk niet te lezen, blijft aan:', e); }

let _lastCorrelations=[];
let _bevHits=[];          // de volledige set van de laatste ronde — wat de AI meekrijgt
let _bevToon=[];          // wat in BEELD staat: _bevHits plus wat nog moet naklinken

// ── Minimale toontijd (26-09-2026) ──────────────────────────────────
// Een bevinding die bij één meetronde opkwam en bij de volgende weer weg was,
// stond één seconde in beeld: net lang genoeg om te zien dát er iets was,
// te kort om te lezen wát. Nu blijft elke bevinding minstens BEV_MIN_MS in
// beeld, gerekend vanaf het moment dat hij verscheen — ook als de waarde
// intussen weer goed is. Dit geldt alleen voor de weergave: _bevHits blijft
// de eerlijke stand van nu, en dat is wat correlationLines() aan de AI geeft.
const BEV_MIN_MS = 5000;
const _bevSinds = {};     // id → moment waarop hij in beeld kwam
const _bevLaatst = {};    // id → de laatste versie van die bevinding
let _bevNaklankTimer = null;
function _bevNu(){ return Date.now(); }
function _bevSorteer(a,b){ return (b.ernst-a.ernst) || (b.rang-a.rang); }
function _bevMetNaklank(actueel){
  const nu=_bevNu(), nuIds=new Set(actueel.map(h=>h.id));
  actueel.forEach(h=>{ if(!_bevSinds[h.id]) _bevSinds[h.id]=nu; _bevLaatst[h.id]=h; });
  const uit=actueel.slice();
  let eerstVolgende=Infinity;
  Object.keys(_bevSinds).forEach(id=>{
    if(nuIds.has(id)) return;
    const rest=BEV_MIN_MS-(nu-_bevSinds[id]);
    if(rest>0){ uit.push(_bevLaatst[id]); eerstVolgende=Math.min(eerstVolgende, rest); }
    else { delete _bevSinds[id]; delete _bevLaatst[id]; }
  });
  // Loopt er een naklank af terwijl de engine even geen ronde draait (niet
  // verbonden, pagina verborgen), dan haalt deze timer hem toch weg.
  if(_bevNaklankTimer){ clearTimeout(_bevNaklankTimer); _bevNaklankTimer=null; }
  if(eerstVolgende<Infinity && typeof setTimeout==='function')
    _bevNaklankTimer=setTimeout(_bevToonBij, eerstVolgende+50);
  return uit.sort(_bevSorteer);
}
// Herbereken wat er in beeld hoort en teken alleen als dat veranderd is.
function _bevToonBij(){
  _bevNaklankTimer=null;
  _bevToon=_bevMetNaklank(_bevHits);
  const sig=_bevToon.map(h=>h.id).join(',');
  if(sig===_lastCorrelations.join(',')) return;
  _lastCorrelations=_bevToon.map(h=>h.id);
  renderCorrelationBanner(_bevToon);
}

// ── Eén bevinding verbergen (02-10-2026) ─────────────────────────────
// Dezelfde regel als bij de tegels (pidVerberg in pidlane-pids.js): verbergen
// raakt alleen het scherm. De engine blijft de bevinding vinden, de AI krijgt
// hem gewoon mee, en in het venster met álle bevindingen staat hij er nog,
// met een knop om hem terug te halen. Het ✕-knopje en een dubbeltik doen
// hetzelfde. Bewust alleen voor deze sessie, net als hiddenPIDs: een
// waarschuwing die je een maand geleden wegklikte en niet meer kent, is
// erger dan één kaart te veel.
const _bevVerborgen = new Set();
function bevindingZichtbaar(hits){ return (hits||[]).filter(h=>h && !_bevVerborgen.has(h.id)); }
function _bevNaam(id){ const h=(_bevLaatst[id]||(_bevToon||[]).find(x=>x.id===id)); return h ? h.naam : 'Bevinding'; }
function _bevHerteken(){
  renderCorrelationBanner(_bevToon);
  _bevSheetBij();
  try{ if(window.PLVisueel && typeof window.PLVisueel.ververs==='function') window.PLVisueel.ververs(); }
  catch(e){ console.warn('Slim visueel niet bij te werken na verbergen:', e); }
}
function bevindingVerberg(id){
  if(!id || _bevVerborgen.has(id)) return false;
  _bevVerborgen.add(id);
  _bevHerteken();
  showToast?.('🙈 '+_bevNaam(id)+' verborgen — de AI krijgt hem nog mee. Terug via "bekijk alles".');
  return true;
}
function bevindingToon(id){
  if(!_bevVerborgen.delete(id)) return false;
  _bevHerteken();
  return true;
}
function bevindingToonAlles(){
  const n=_bevVerborgen.size;
  if(!n) return 0;
  _bevVerborgen.clear();
  _bevHerteken();
  return n;
}
// Eén tik opent het venster, twee tikken verbergen. De eerste tik wacht dus
// even: anders staat het venster al open als de tweede binnenkomt.
const BEV_DUBBEL_MS = 300;
let _bevTikTimer = null, _bevTikId = null;
function bevindingTik(id){
  if(_bevTikTimer && _bevTikId===id){ clearTimeout(_bevTikTimer); _bevTikTimer=null; _bevTikId=null; bevindingVerberg(id); return; }
  if(_bevTikTimer) clearTimeout(_bevTikTimer);
  _bevTikId=id;
  _bevTikTimer=setTimeout(()=>{ _bevTikTimer=null; _bevTikId=null; openBevindingen(); }, BEV_DUBBEL_MS);
}

function bevindingenAan(){ return _bevAan; }
function bevindingenZet(aan){
  _bevAan = !!aan;
  try { localStorage.setItem(BEV_SLEUTEL, _bevAan ? '1' : '0'); }
  catch(e){ console.warn('Voorkeur voor de bevindingenbalk niet op te slaan:', e); }
  bevindingenMenuBij();
  renderCorrelationBanner(_bevToon);
  try{ logUsage?.('bevindingen', _bevAan?'aan':'uit'); }catch(e){ console.warn('logUsage mislukt:', e); }
}
// Zet het aan/uit-knopje in het ☰-menu op de huidige stand.
function bevindingenMenuBij(){
  try{
    const a=document.getElementById('bevAanBtn'), u=document.getElementById('bevUitBtn');
    if(a) a.classList.toggle('on', _bevAan);
    if(u) u.classList.toggle('on', !_bevAan);
  }catch(e){ /* stil: element bestaat niet of DOM is nog niet klaar */ }
}
document.addEventListener('DOMContentLoaded', bevindingenMenuBij);

function runCorrelationEngine(){
  const hits=[];
  for(const r of CORRELATION_RULES){
    // ernst 2: een regel beschrijft een bekend defectpatroon en gaat dus vóór
    // een statistische afwijking, die alleen zegt "anders dan anders".
    // Let op (de regel geldt waarschijnlijk, niet zeker voor deze auto) is
    // ernst 1,5; onbeslist komt niet in de balk maar in het venster (#532).
    const o=bevOordeel(r);
    if(o && (o.niveau==='fout' || o.niveau==='letop'))
      hits.push({id:r.id, naam:r.naam, uitleg:bevUitleg(r, o), ernst:o.niveau==='fout'?2:1.5, rang:0, niveau:o.niveau});
  }
  // Idee 3: leren-van-normaal — voeg statistische afwijkingen t.o.v. de
  // eigen voertuighistorie toe als bevinding (alleen voor actieve PIDs).
  const baseHits=[];
  for(const pid of activePIDs){
    if(pidVals[pid]===undefined) continue;
    const b=(typeof baselineBevinding==='function')?baselineBevinding(pid):null;
    if(b) baseHits.push({id:'base_'+pid, naam:'Afwijkend t.o.v. normaal voor deze auto',
                         uitleg:b.tekst, ernst:1, rang:b.dev});
  }
  // Ernstigste eerst, en binnen de statistische afwijkingen de grootste sigma
  // bovenaan — want dát zijn de twee die straks als enige in beeld staan.
  _bevHits=[...hits,...baseHits].sort(_bevSorteer);
  // Alleen herrenderen als wat er in beeld hoort veranderd is (voorkomt flikkering)
  _bevToonBij();
}

function _bevIdAttr(id){ return String(id).replace(/[^A-Za-z0-9_\-]/g,''); }
/* Eén regel. In de balk met een ✕ om hem te verbergen; in het venster
   (`inVenster`) met "toon weer" als hij verborgen is. */
function _bevRegelHtml(h, inVenster){
  const id=_bevIdAttr(h.id), weg=_bevVerborgen.has(h.id);
  const knop = inVenster
    ? (weg ? `<button type="button" class="bev-x bev-terug" onclick="bevindingToon('${id}')" title="Weer tonen in de live view">toon weer</button>` : '')
    : `<button type="button" class="bev-x" onclick="event.stopPropagation();bevindingVerberg('${id}')" title="Deze bevinding verbergen (dubbeltik kan ook)" aria-label="Verbergen">✕</button>`;
  return `<div class="bev-regel${weg?' verborgen':''}" data-bev="${id}"${inVenster?'':` ondblclick="bevindingVerberg('${id}')"`}>`+
    `<div class="bev-regel-tx"><b>${h.naam}</b><br><span style="color:var(--tx2)">${h.uitleg}</span></div>${knop}</div>`;
}

// De balk staat boven de rondgang en duwt die omlaag, juist bij een arm
// mengsel. Andere hoogte: de dia opnieuw passend maken (24-12-2026).
function renderCorrelationBanner(hits){
  const hoog=function(){ const b=document.getElementById('corrBanner'); return b ? (b.offsetHeight||0) : 0; }, was=hoog();
  _corrBalk(hits);
  if(hoog()!==was && window.PLRond && typeof PLRond.pasIn==='function') PLRond.pasIn();
}
function _corrBalk(hits){
  hits = hits || [];
  let box=document.getElementById('corrBanner');
  // Uit, of niets gevonden: geen balk. Twee verschillende redenen, dezelfde
  // uitkomst — maar de sheet blijft wél werken als hij openstaat.
  // Slim visueel (pidlane-visueel.js) toont de bevindingen in zijn eigen
  // meldingenvak onder de meter. Daar verhuizen ze naartoe, ze verdubbelen
  // niet: zolang die weergave open staat blijft de balk hier weg.
  const inVak = (typeof pidViewMode!=='undefined' && pidViewMode==='visueel');
  const alle = hits;
  hits = bevindingZichtbaar(hits);
  if(!_bevAan || !hits.length || inVak){ if(box) box.style.display='none'; _bevSheetBij(); return; }
  if(!box){
    box=document.createElement('div'); box.id='corrBanner';
    box.style.cssText='margin:0 0 12px;border-radius:var(--r);overflow:hidden;border:1px solid var(--or)';
    const live=document.getElementById('pane-live');
    if(live) live.insertBefore(box, live.firstChild);
  }
  box.style.display='block';
  const zichtbaar=hits.slice(0, BEV_MAX);
  const rest=alle.length-zichtbaar.length;
  box.innerHTML=
    `<div style="display:flex;align-items:center;gap:8px;background:var(--ors);color:var(--or);font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;padding:6px 10px">`+
      `<span style="flex:1;min-width:0">🔗 Automatische bevindingen (${hits.length})</span>`+
      `<button type="button" onclick="bevindingenZet(false)" title="Balk uitzetten — de AI krijgt de bevindingen wél gewoon mee" style="flex:none;width:20px;height:20px;border-radius:5px;border:1px solid var(--or);background:transparent;color:var(--or);font-size:11px;font-weight:800;cursor:pointer;line-height:1">✕</button>`+
    `</div>`+
    zichtbaar.map(h=>_bevRegelHtml(h,false)).join('')+
    (rest>0
      ? `<button type="button" onclick="openBevindingen()" style="display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-top:1px solid var(--bd);background:var(--sur2);color:var(--bl);font-family:var(--f);font-size:12px;font-weight:700;cursor:pointer">nog ${rest} bevinding${rest===1?'':'en'}${_bevVerborgen.size?' (waarvan '+alle.filter(h=>_bevVerborgen.has(h.id)).length+' verborgen)':''} — bekijk alles →</button>`
      : `<button type="button" onclick="openBevindingen()" style="display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-top:1px solid var(--bd);background:var(--sur2);color:var(--tx3);font-family:var(--f);font-size:12px;font-weight:700;cursor:pointer">bekijk in een venster →</button>`);
  _bevSheetBij();
}

// ── Het venster met álle bevindingen ────────────────────────────────
// Twee in de balk is een keuze over schermruimte, geen oordeel dat de rest
// er niet toe doet. Hier staat de volledige set, met dezelfde volgorde.
function openBevindingen(){
  let ov=document.getElementById('bevSheet');
  if(!ov){
    ov=document.createElement('div'); ov.id='bevSheet'; ov.className='ai-sheet-ov';
    ov.style.zIndex='9890'; document.body.appendChild(ov);
    ov.addEventListener('click', e=>{ if(e.target===ov) closeBevindingen(); });
  }
  _bevSheetBij(true);
  ov.style.display='flex';
}
function closeBevindingen(){
  const o=document.getElementById('bevSheet'); if(o) o.style.display='none';
}
// Vult het venster met de huidige stand. Wordt ook aangeroepen als de balk
// hertekent, zodat een openstaand venster niet naar oude data staat te kijken.
function _bevSheetBij(forceer){
  const ov=document.getElementById('bevSheet');
  if(!ov) return;
  if(!forceer && ov.style.display!=='flex') return;
  const hits=_bevToon||[];
  const rijen = hits.length
    ? hits.map(h=>_bevRegelHtml(h,true)).join('')
    : '<div class="emp" style="padding:22px 0"><div class="ei">🔗</div><h3>Geen bevindingen</h3><p>De correlatie-engine ziet op dit moment geen verdacht patroon.</p></div>';
  const seg=(aan,lbl)=>'<button type="button" class="kb-seg'+((_bevAan===aan)?' on':'')+'" onclick="bevindingenZet('+aan+')">'+lbl+'</button>';
  ov.innerHTML='<div class="ai-sheet">'+
    '<div class="ai-sheet-h"><b>🔗 Automatische bevindingen ('+hits.length+')</b>'+
      '<button class="ai-sheet-x" onclick="closeBevindingen()">✕</button></div>'+
    '<div class="ai-sheet-b">'+
      '<div style="display:flex;align-items:center;gap:8px;border:1px solid var(--bd);border-radius:10px;padding:9px 10px;margin-bottom:10px;background:var(--sur2)">'+
        '<div style="flex:1;min-width:0">'+
          '<div style="font-size:11px;font-weight:800;color:var(--tx2)">Balk in de live view</div>'+
          '<div style="font-size:11px;color:var(--tx3)">Uit = alleen deze balk verdwijnt. De AI krijgt de bevindingen bij een analyse gewoon mee.</div>'+
        '</div>'+
        '<div style="display:flex;gap:5px;flex:none">'+seg(true,'Aan')+seg(false,'Uit')+'</div>'+
      '</div>'+
      '<div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--tx3);margin-bottom:4px"><span style="flex:1">In de live view staan de '+BEV_MAX+' ernstigste; hieronder staat alles. ✕ of dubbeltik in de live view verbergt er een.</span>'+
        (_bevVerborgen.size ? '<button type="button" class="bev-x bev-terug" onclick="bevindingToonAlles()">alles weer tonen ('+_bevVerborgen.size+')</button>' : '')+'</div>'+
      '<div style="border:1px solid var(--bd);border-radius:10px;overflow:hidden">'+rijen+'</div>'+
      _bevOnbeslistHtml()+
    '</div>'+
  '</div>';
}
// Wat niet te beoordelen is op deze auto, met de vragen die het beslissen
// (#532). Eén antwoord per auto; het blijft bewaard in PLWaarneming.
function _bevOnbeslistHtml(){
  if(!window.PLKenmerk) return '';
  let lijst=[], vr=[];
  try{ lijst=PLKenmerk.onbeslist(); vr=PLKenmerk.vragen(lijst); }
  catch(e){ console.warn('bevindingen: onbeslist onleesbaar', e); return ''; }
  if(!lijst.length) return '';
  const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  return '<div id="bevOnbeslist" style="margin-top:12px;border:1px dashed var(--bd);border-radius:10px;padding:9px 10px">'+
    '<div style="font-size:12px;font-weight:800;color:var(--tx2)">❔ Niet te beoordelen op deze auto ('+lijst.length+')</div>'+
    '<div style="font-size:11px;color:var(--tx3);margin:2px 0 6px">De regel gaat uit van iets wat van deze auto niet bekend is. Daarom geen oordeel, ook niet bij de AI.</div>'+
    lijst.map(o=>'<div style="font-size:12px;padding:4px 0;border-top:1px solid var(--bd)"><b>'+esc(o.naam)+'</b>'+(o.reden?'<br><span style="color:var(--tx3)">'+esc(o.reden)+'</span>':'')+'</div>').join('')+
    vr.map(q=>'<div class="bev-vraag" data-kenmerk="'+esc(q.id)+'" style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:12px">'+
      '<span style="flex:1">'+esc(q.vraag)+'</span>'+
      '<button type="button" class="kb-seg" onclick="bevKenmerk(\''+esc(q.id)+'\',true)">Ja</button>'+
      '<button type="button" class="kb-seg" onclick="bevKenmerk(\''+esc(q.id)+'\',false)">Nee</button></div>').join('')+
  '</div>';
}
function bevKenmerk(id, ja){
  if(window.PLKenmerk && PLKenmerk.antwoord(id, ja)){
    if(typeof showToast==='function') showToast('Bewaard voor deze auto');
    try{ runCorrelationEngine(); }catch(e){ console.warn('bevindingen: herberekenen na antwoord mislukt', e); }
    _bevSheetBij(true);
  }
}

// Het oordeel van één regel, door de derde poort (#532). Onbeslist wordt
// genoteerd bij PLKenmerk: dat gaat als eigen blok naar de AI ("niet te
// beoordelen") en staat met een vraag in het venster. Een regel die niet
// meer onbeslist is, haalt zijn notitie weg.
function bevOordeel(r){
  let o=null;
  try{ o=(typeof r.oordeel==='function') ? r.oordeel() : (r.test() ? {niveau:'fout'} : null); }
  catch(e){ console.warn('bevinding '+r.id+': oordeel mislukt — telt niet mee', e); return null; }
  try{
    if(window.PLKenmerk){
      if(o && o.niveau==='onbeslist') PLKenmerk.noteer('bev_'+r.id, r.naam, o.geldt || null);
      else PLKenmerk.wisNotitie('bev_'+r.id);
    }
  }catch(e){ console.warn('bevinding '+r.id+': notitie onbewaard', e); }
  return o;
}
function bevUitleg(r, o){
  const t=(o && o.tekst) ? o.tekst.charAt(0).toUpperCase()+o.tekst.slice(1)+'.' : r.uitleg;
  return t+(o && o.niveau==='letop' && !/niet zeker voor deze auto/.test(t) ? ' (niet zeker voor deze auto)' : '');
}

// Tekstregels voor in AI-prompts en rapporten. Alleen wat voor déze auto
// geldt of waarschijnlijk geldt; onbeslist gaat via PLKenmerk.blok().
function correlationLines(){
  const lines=[];
  CORRELATION_RULES.forEach(r=>{
    const o=bevOordeel(r);
    if(o && (o.niveau==='fout' || o.niveau==='letop')) lines.push(`• ${r.naam}: ${bevUitleg(r, o)}`);
  });
  for(const pid of activePIDs){
    const v=pidVals[pid]; if(v===undefined) continue;
    const w=baselineWarning(pid,v); if(w) lines.push('• '+w);
  }
  // B1S1 breedband-fix: geef de AI de juiste lambda-bron, zodat het een dode
  // smalband 0113 niet als "B1S1 abnormaal laag" rapporteert.
  const b=b1s1Line(); if(b) lines.push('• '+b);
  return lines;
}
