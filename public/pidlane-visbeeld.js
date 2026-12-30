// ══════════════════════════════════════════════════════════════════
// pidlane-visbeeld.js — PLVisBeeld: Röntgen, Analoog, Vermogen, Ritlandschap en Rust (30-12-2026)
// ──────────────────────────────────────────────────────────────────
// Weergaven van Slim visueel die elk één vraag beantwoorden:
//   rontgen    wat doet mijn motor nu? (de motor zelf tekent PLRontgen)
//   analoog    een sportmeter met naald: overdag een witte ring, 's avonds donker
//   vermogen   hoeveel vraag ik nu, en wanneer kost rijden niets?
//   landschap  wat doet de weg met mijn verbruik?
//   rust       alleen de snelheid, tot er iets is
// Ze vervangen Motor, Verbruik en Telemetrie in het rondje.
//
// HET RITLANDSCHAP IS DE WEG ZELF. De telefoon in de houder meet de helling
// (PLTelemetrie.hellingVast()), de snelheid geeft de afstand, samen is dat
// het hoogteprofiel. De kleur is het verbruik op dat stuk tegen het
// gemiddelde van de rit: klimmen kleurt amber, dalen cyaan, en waar dat níét
// zo is zie je wat je zelf deed. Zonder vaste telefoon is er geen hoogte; dan
// is het reliëf het verbruik, en dat staat er in woorden bij (reliefModus()).
// Een hoogte in meters staat er bewust niet: een graad scheef in de houder is
// al 17 m per kilometer.
//
// DE RIT LOOPT DOOR ALS JE NIET KIJKT. voed() leest elke seconde pidVals en
// de telefoon; er gaat niets de bus op. Na 15 minuten stilte een nieuwe rit.
//
// Puur en getoetst in test-visbeeld.js: ritStap(), reliefModus(), hoogtes(),
// lint(), trekAdvies(), kostKleur(), wegZin(), kwSchaal(), rolStand(), rustZin(),
// zonHoogte(), isDag(), ringHoek(). De tekening staat
// in bproef-visbeeld.js. Laadt vóór pidlane-visprofiel.js.
// ══════════════════════════════════════════════════════════════════
(function(){
'use strict';

const STAP_M = 50, MAX_PTS = 200;            // 10 km
const GAT_S = 3, PAUZE_MS = 15*60*1000;
const HELT = 2;                              // % waar vlak ophoudt
const MIN_BAK_KM = 0.3;                      // zoveel weg voor een getal bij klimmen/vlak/dalen
const VERS_MS = 5000, BEELD_MS = 30;
const KOUD = 60, HEET = 110;
const VERGELIJK_KMH = 20;                    // langzamer zegt l/100 km weinig: geen vergelijking

function isN(v){ return typeof v==='number' && isFinite(v); }
function klem(v, a, b){ return Math.max(a, Math.min(b, v)); }
function nl(v, d){ return isN(v) ? v.toFixed(d||0).replace('.', ',').replace('-', '−') : '—'; }

// ── DE RIT (puur) ─────────────────────────────────────────────────
function leegRit(t){
  return { t:t, km:0, liter:0, kmL:0, buf:{ m:0, l:0, lm:0, h:0, hm:0 }, pts:[],
           bak:{ op:{ km:0, l:0 }, vlak:{ km:0, l:0 }, af:{ km:0, l:0 } } };
}
/* Eén meting erbij. s = { v:km/u, l:l/100 km of null, h:graden of null }.
   Een gat langer dan GAT_S telt geen afstand: die is niet gemeten. */
function ritStap(m, s, t){
  if(!m || t-m.t>PAUZE_MS || t<m.t) m=leegRit(t);
  const dt=(t-m.t)/1000; m.t=t;
  if(!isN(s.v) || s.v<=0 || dt<=0 || dt>GAT_S) return m;
  const d=s.v/3.6*dt, b=m.buf;
  m.km+=d/1000; b.m+=d;
  if(isN(s.l) && s.l>=0){ b.l+=s.l*d; b.lm+=d; m.liter+=s.l/100*d/1000; m.kmL+=d/1000; }
  if(isN(s.h)){ b.h+=Math.tan(klem(s.h, -20, 20)*Math.PI/180)*100*d; b.hm+=d; }
  if(b.m>=STAP_M){
    const p={ m:b.m, l:b.lm>=.6*b.m ? b.l/b.lm : null, g:b.hm>=.6*b.m ? b.h/b.hm : null };
    m.pts.push(p); if(m.pts.length>MAX_PTS) m.pts.shift();
    if(p.g!==null && p.l!==null){
      const k=m.bak[p.g>HELT ? 'op' : p.g<-HELT ? 'af' : 'vlak'];
      k.km+=p.m/1000; k.l+=p.l*p.m/100000;
    }
    m.buf={ m:0, l:0, lm:0, h:0, hm:0 };
  }
  return m;
}
function gemiddeld(m){ return m && m.kmL>=.2 ? m.liter/m.kmL*100 : null; }
function bakGem(m, soort){ const k=m && m.bak[soort]; return k && k.km>=MIN_BAK_KM ? k.l/k.km*100 : null; }

/* Wat het reliëf is: 'weg' (gemeten hoogte) of 'verbruik'. Met een marge,
   zodat het beeld niet heen en weer springt als de telefoon even wiebelt. */
function reliefModus(pts, vorig){
  const q=(pts||[]).slice(-40); if(q.length<4) return vorig || 'verbruik';
  const d=q.filter(function(p){ return p.g!==null; }).length/q.length;
  return d>=.6 ? 'weg' : d<=.3 ? 'verbruik' : (vorig || 'verbruik');
}
/* De hoogte van elk punt. Weg: opgetelde helling (niet gemeten = vlak).
   Verbruik: de waarde zelf, over drie punten gemiddeld; een gat houdt de
   vorige vast. */
function hoogtes(pts, modus){
  if(modus==='weg'){ let h=0; return pts.map(function(p){ h+=(p.g||0)/100*p.m; return h; }); }
  let v=null; const r=pts.map(function(p){ if(p.l!==null) v=p.l; return v; });
  const eerste=r.filter(function(x){ return x!==null; })[0];
  const w=r.map(function(x){ return x===null ? (eerste===undefined ? 0 : eerste) : x; });
  return w.map(function(x, i){ const a=w[Math.max(0, i-1)], b=w[Math.min(w.length-1, i+1)]; return (a+x+b)/3; });
}
/* De kleur van een stuk weg: verbruik tegen het gemiddelde. −1 = de helft of
   minder, +1 = anderhalf keer of meer, null = onbekend. */
function kost(l, gem){ return isN(l) && isN(gem) && gem>0 ? klem((l-gem)/(gem*.5), -1, 1) : null; }
const KLEUR = [[0,225,255],[235,246,255],[255,150,40]], GRIJS = [74,96,122];   // zuinig, gemiddeld, duur, onbekend
function kostKleur(k){
  if(k===null) return GRIJS;
  const a=k<0 ? KLEUR[0] : KLEUR[2], u=Math.abs(k);
  return KLEUR[1].map(function(x, i){ return Math.round(x+(a[i]-x)*u); });
}
/* Eén zin over nu: wat de weg doet en wat dat kost. */
function wegZin(g, l, gem){
  const w=!isN(g) ? '' : g>HELT ? nl(g)+'% omhoog' : g<-HELT ? nl(-g)+'% omlaag' : 'Vlakke weg';
  if(!isN(l) || !isN(gem)) return w;
  const d=l-gem, k=Math.abs(d)<.5 ? 'rond je gemiddelde' : nl(Math.abs(d), 1)+(d>0 ? ' boven' : ' onder')+' je gemiddelde';
  return w ? w+', '+k : k.charAt(0).toUpperCase()+k.slice(1);
}

/* Het lint: hoogte `h` en verbruik `l` op `s` meter achter de auto, voor elke s
   in `stappen`. `d` = de afstand van de rit nu, `nu` = {h, l} van het open stuk.
   Voorbij het begin van de rit loopt het vlak door (`echt` false), zodat er
   vanaf de eerste meter een weg ligt en geen gat. Puur. */
function lint(r, H, d, nu, stappen){
  const P=[]; let e=r ? r.km*1000-r.buf.m : 0;
  for(let i=H.length-1;i>=0;i--){ P.unshift({ p:e-r.pts[i].m/2, h:H[i], l:r.pts[i].l }); e-=r.pts[i].m; }
  P.push({ p:Math.max(d, P.length ? P[P.length-1].p+1 : 0), h:nu.h, l:nu.l });
  let i=P.length-1;
  return stappen.map(function(s){
    const a=d-s;
    while(i>0 && P[i-1].p>a) i--;                          // stappen lopen op: nooit terugzoeken
    const b=P[i], o=P[i-1];
    if(a<0) return { s:s, h:P[0].h, l:null, echt:false };
    if(!o || a>=b.p) return { s:s, h:b.h, l:b.l, echt:true };
    const t=klem((a-o.p)/(b.p-o.p), 0, 1);
    return { s:s, h:o.h+(b.h-o.h)*t, l:o.l===null || b.l===null ? (t<.5 ? o.l : b.l) : o.l+(b.l-o.l)*t, echt:true };
  });
}

/* Met een caravan of volle auto: het rijadvies uit het trekpaneel (PLVisPaneel.trekModel)
   als één regel onder de helling. Terugschakelen gaat voor, dan een waarschuwing
   van de coach, dan opschakelen, dan een gewone tip. null = niets te zeggen. Puur. */
function trekAdvies(m){
  if(!m) return null;
  const s=m.schakel||{}, t=m.tip, groot=function(x){ return x.charAt(0).toUpperCase()+x.slice(1); };
  if(s.advies==='terug') return { tekst:s.doel ? 'Schakel terug naar '+s.doel : 'Schakel terug', soort:'let' };
  if(t && t.level==='warn') return { tekst:groot(t.tekst), soort:'let' };
  if(s.advies==='op') return { tekst:s.doel ? 'Schakel op naar '+s.doel : 'Schakel op', soort:'op' };
  return t && t.tekst ? { tekst:groot(t.tekst), soort:'tip' } : null;
}

// ── VERMOGEN EN RUST (puur) ───────────────────────────────────────
/* Het eind van de kW-schaal: het opgegeven vermogen van de auto, anders het
   hoogste dat gezien is, naar boven afgerond op een ronde schaal. */
function kwSchaal(opgegeven, piek){
  const w=Math.max(isN(opgegeven) ? opgegeven : 0, isN(piek) ? piek : 0, 60);
  return Math.ceil(w/20)*20;
}
/* De stand van de meter. e = { vraag, laad, laden, leeg } van
   PLVisueel.vermogenStand(), x = { elektrisch, versn (km/h/s), snel, verbruik }.
   Een brandstofauto wint niets terug: gas los is daar uitrollen, en "gratis"
   alleen als de auto zelf meldt dat er geen brandstof gaat. */
function rolStand(e, x){
  if(!e || e.leeg) return { deel:0, groen:0, woord:'' };
  if(x.elektrisch) return e.laden ? { deel:0, groen:klem(e.laad/100, 0, 1), woord:'Laden' }
                                  : { deel:klem(e.vraag/100, 0, 1), groen:0, woord:'' };
  if(e.vraag>0) return { deel:klem(e.vraag/100, 0, 1), groen:0, woord:'' };
  if(!(x.snel>10)) return { deel:0, groen:0, woord:'' };
  return { deel:0, groen:klem(isN(x.versn) ? -x.versn/8 : 0, .12, 1),
           woord:isN(x.verbruik) && x.verbruik<.3 ? 'Je rolt gratis' : 'Gas los' };
}
/* Wat Rust zegt. Niets bijzonders = de koelwatertemperatuur en geen oordeel:
   "alles in orde" kan de app niet weten. */
function rustZin(koel, st){
  if(!isN(koel)) return { t:'', soort:'' };
  if(st==='danger' || koel>=HEET) return { t:'Koelwater te warm, '+nl(koel)+'°', soort:'rood' };
  if(koel<KOUD) return { t:'Motor nog koud, '+nl(koel)+'°', soort:'oranje' };
  return { t:'Koelwater '+nl(koel)+'°', soort:'' };
}

// ── ANALOOG (puur) ────────────────────────────────────────────────
/* Hoe hoog de zon staat in graden, voor het midden van Nederland (de app vraagt
   geen locatie). Op een paar minuten na goed, en dat is genoeg: een vast uur zou
   in december om half vijf nog een witte ring geven, en die verblindt. */
function zonHoogte(t){
  const R=Math.PI/180, d=t/86400000-10957.5;              // dagen sinds 1-1-2000 12:00 UTC
  const g=(357.529+.98560028*d)*R, L=280.459+.98564736*d;
  const l=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*R, e=23.439*R;
  const ra=Math.atan2(Math.cos(e)*Math.sin(l), Math.cos(l)), de=Math.asin(Math.sin(e)*Math.sin(l));
  const uur=(280.46062+360.98564737*d+5.2)*R-ra, b=52.1*R;
  return Math.asin(Math.sin(b)*Math.sin(de)+Math.cos(b)*Math.cos(de)*Math.cos(uur))/R;
}
function isDag(t){ return zonHoogte(t)>0; }
/* De hoek van een waarde op de ring: 0 onderaan, met de klok mee, het eind
   rechtsboven. Nooit voorbij de schaal. */
function ringHoek(v, max){ return Math.PI*(.5+4/3*klem(v/max, 0, 1)); }

// ── DE RIT VOEDEN ─────────────────────────────────────────────────
let _rit = null, _modus = 'verbruik';
function versVal(pid, nu){
  try{
    if(typeof pidVals==='undefined' || typeof _pidLastUpd==='undefined') return null;
    const v=Number(pidVals[pid]); return pidVals[pid]!==null && isFinite(v) && nu-(_pidLastUpd[pid]||0)<=VERS_MS ? v : null;
  }catch(e){ console.warn('PLVisBeeld: '+pid+' onleesbaar', e); return null; }
}
function tele(naam){
  try{ const T=window.PLTelemetrie; return T && typeof T[naam]==='function' ? T[naam]() : null; }
  catch(e){ console.warn('PLVisBeeld: PLTelemetrie.'+naam, e); return null; }
}
function voed(){
  const nu=Date.now(), v=versVal('010D', nu);
  if(v===null) return;
  _rit=ritStap(_rit, { v:v, l:versVal('CA03', nu), h:tele('hellingVast') }, nu);
  _modus=reliefModus(_rit.pts, _modus);
}

// ── HET BEELD ─────────────────────────────────────────────────────
let _s = null;
function css(n){ return parseFloat(getComputedStyle(document.body).getPropertyValue(n))||0; }
function start(w){
  stop();
  _s={ w:w, c:w.querySelector('.vbl-doek'), id:w.getAttribute('data-profiel'), doel:{}, st:{}, toon:{}, e:null, x:{},
       hist:[], hT:0, piek:0, spoor:[], raf:0, last:0, maatT:0, vlak:[], vr:null };
  try{ const b=window.PLBerekend && PLBerekend.stats().voertuig; _s.kwAuto=b ? Number(b.vermogen)||null : null; }
  catch(e){ console.warn('PLVisBeeld: vermogen van de auto onbekend', e); }
  _s.font=getComputedStyle(w).fontFamily || 'sans-serif';
  _s.raf=requestAnimationFrame(frame);
}
function stop(){ if(window.PLRontgen) PLRontgen.stop(); if(_s){ cancelAnimationFrame(_s.raf); _s=null; } }
function wek(g){
  const w=(g || document).querySelector('.vpf-beeld');
  if(!w) stop(); else if(!_s || _s.w!==w) start(w);
}
function zet(rol, v, st){
  if(!_s || !_s.w.isConnected) wek();
  if(!_s) return;
  _s.doel[rol]=v===null || v===undefined || v==='' || !isFinite(Number(v)) ? null : Number(v);
  _s.st[rol]=st||null;
}
function energie(e, x){ if(_s){ _s.e=e; _s.x=x||{}; } }
/* Vloeiend naar de laatste meting; een eerste meting staat er meteen. */
function volg(rol, dt, tau){
  const d=_s.doel[rol]; if(!isN(d)){ _s.toon[rol]=null; return null; }
  const o=_s.toon[rol];
  return (_s.toon[rol]=isN(o) ? o+(d-o)*(1-Math.exp(-dt/(tau||.35))) : d);
}
function oud(rol){ const e=document.getElementById('vpf-p-'+rol); return !!e && (e.classList.contains('oud') || e.classList.contains('los')); }

/* Wat er vrij is: de lampjes, de knoppen en het paneel onderin liggen over het
   vak heen. Alles wat getekend wordt blijft daartussen. */
function ruimte(){
  const r=_s.c.getBoundingClientRect(), z=r.width/(_s.c.clientWidth||r.width||1), vis=_s.w.closest('.vis') || _s.w;
  const vol=document.body.classList.contains('pl-vis-vol');
  const knop=[], h=r.height/z;
  let onder=h-(vol ? css('--pl-sab') : 0)-14;
  vis.querySelectorAll('.vis-lamp:not(.leeg), .vt-knop, .vhl-vorm, .vis-onder > *, .vis-meldingen > *').forEach(function(e){
    const b=e.getBoundingClientRect(); if(b.width<2 || b.height<2 || b.bottom<=r.top || b.top>=r.bottom) return;
    if(getComputedStyle(e).visibility==='hidden') return;
    const k={ l:(b.left-r.left)/z, r:(b.right-r.left)/z, t:(b.top-r.top)/z, b:(b.bottom-r.top)/z };
    if(k.t>h*.5) onder=Math.min(onder, k.t-10); else knop.push(k);
  });
  // Het Kaartvak (PLVisKaart): de tekening blijft erboven, en `kaart` is de vrije kolom ernaast.
  const vk=vis.querySelector('.vk'), vb=vk ? vk.getBoundingClientRect() : null; let kaart=null;
  if(vb && vb.width>2){
    const a={ l:(vb.left-r.left)/z, r:(vb.right-r.left)/z, t:(vb.top-r.top)/z, b:(vb.bottom-r.top)/z }, b=_s.c.clientWidth;
    onder=Math.min(onder, a.t-10); kaart=a.l>b-a.r ? { l:18, r:a.l-14, t:a.t, b:a.b } : { l:a.r+14, r:b-18, t:a.t, b:a.b };
  }
  const zij=vol ? Math.max(18, css('--pl-szij')+18) : 18, sat=(vol ? css('--pl-sat') : 0)+14;
  return { w:_s.c.clientWidth, h:h, l:zij, r:_s.c.clientWidth-zij, onder:onder, sat:sat, kaart:kaart,
    boven:function(a, b){ return knop.reduce(function(m, k){ return k.r>a-8 && k.l<b+8 ? Math.max(m, k.b+10) : m; }, sat); } };
}
function frame(t){
  if(!_s) return;
  if(!_s.w.isConnected || !_s.w.getClientRects().length){ stop(); return; }
  _s.raf=requestAnimationFrame(frame);
  if(t-_s.last<(_s.id==='rontgen' ? 12 : BEELD_MS)) return;   // de motor draait: zo vloeiend als het scherm kan
  const dt=Math.min(.2, (t-(_s.last||t))/1000); _s.last=t;
  try{
    if(!_s.vr || t-_s.maatT>400){ _s.maatT=t; _s.vr=ruimte(); }
    const c=_s.c, d=Math.min(window.devicePixelRatio||1, 2), w=Math.round(c.clientWidth*d), h=Math.round(c.clientHeight*d);
    if(!w || !h) return;
    if(c.width!==w || c.height!==h){ c.width=w; c.height=h; _s.vr=ruimte(); }
    const x=c.getContext('2d'); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h); _s.vlak=[];
    (_s.id==='rontgen' ? tekenRontgen : _s.id==='analoog' ? tekenAnaloog : _s.id==='vermogen' ? tekenVermogen : _s.id==='rust' ? tekenRust : tekenLandschap)(x, _s.vr, dt);
  }catch(e){ if(!_s.fout){ _s.fout=true; console.warn('PLVisBeeld: tekenen mislukt', e); } }
}
/* Tekst, en onthouden waar hij staat: de proef meet daar overlap mee. */
function T(x, s, px, py, m, g, k, al){
  if(s==='') return 0;
  x.font=g+' '+m+'px '+_s.font; x.textAlign=al||'center'; x.fillStyle=k; x.fillText(s, px, py);
  const b=x.measureText(s).width, l=al==='left' ? px : al==='right' ? px-b : px-b/2;
  _s.vlak.push({ t:s, l:l, r:l+b, b:py+2, o:py-m*.76 });
  return b;
}
function past(x, s, m, g, breed){ x.font=g+' '+m+'px '+_s.font; const b=x.measureText(s).width; return b>breed ? Math.floor(m*breed/b) : m; }
function boog(x, cx, cy, r, a, b, d, k, gl){
  x.beginPath(); x.arc(cx, cy, r, a, b); x.lineWidth=d; x.lineCap='butt'; x.strokeStyle=k; x.shadowBlur=gl||0; x.shadowColor=typeof k==='string' ? k : '#ffb060'; x.stroke(); x.shadowBlur=0;
}
function lijn(x, a, b, c, d, w, k){ x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.lineWidth=w; x.lineCap='round'; x.strokeStyle=k; x.stroke(); }
function verloop(x, a, b, c, d, st){ const g=x.createLinearGradient(a, b, c, d); st.forEach(function(q){ g.addColorStop(q[0], q[1]); }); return g; }
function gloed(x, cx, cy, r, st){ const g=x.createRadialGradient(cx, cy, 0, cx, cy, r); st.forEach(function(q){ g.addColorStop(q[0], q[1]); }); return g; }
const WIT='#fff', GR='#a5abb4', GROEN='#38e0a0', AMBER='#ffb45c', ROOD='#ff6a5a';
function wit(rol){ return oud(rol) ? 'rgba(255,255,255,.35)' : WIT; }

function tekenVermogen(x, v, dt){
  const s=_s, el=!!s.x.elektrisch, snel=volg('snel', dt), kw=volg('kw', dt), verbr=volg('verbruik', dt, .8);
  const e=rolStand(s.e, { elektrisch:el, versn:s.x.versnelling, snel:snel, verbruik:s.doel.verbruik });
  if(isN(kw)) s.piek=Math.max(s.piek, s.doel.kw);
  const max=kwSchaal(s.kwAuto, s.piek), pct=isN(kw) ? klem(kw/max, 0, 1) : e.deel;
  s.deel=(s.deel||0)+((e.groen ? -e.groen : pct)-(s.deel||0))*(1-Math.exp(-dt/(e.groen ? .6 : .18)));
  if(!isN(kw)) s.piekP=Math.max(s.piekP||0, pct);
  s.hT+=dt; if(s.hT>.25){ s.hT=0; s.hist.push(s.deel); if(s.hist.length>140) s.hist.shift(); }
  const lig=v.w>v.h, top=v.boven(v.w*.3, v.w*.7), hoog=v.onder-top;
  // Liggend de ring in het midden met de getallen ernaast, staand eronder.
  const R=lig ? Math.min(hoog/1.93, v.w*.2) : Math.min((v.r-v.l)/2, (hoog-150)/1.9);
  const cx=v.w/2, cy=top+R+Math.max(6, (hoog-R*1.9-(lig ? 0 : 150))/2), r=R-8;
  const N=Math.PI*.98, A=Math.PI*2.25, B=Math.PI*.75, hoek=function(p){ return p>=0 ? N+(A-N)*p : N+(N-B)*p; };
  x.fillStyle=gloed(x, cx, cy, Math.max(v.w, v.h)*.6, [[0,'#17130e'],[1,'#030303']]); x.fillRect(0, 0, v.w, v.h);
  // Het spoor van de laatste halve minuut, aan beide kanten van de meter.
  const zij=v.w/2-R-14;
  if(zij>90) [-1,1].forEach(function(z){
    [1,-1].forEach(function(k){
      x.beginPath(); x.moveTo(cx+z*(R+10), cy);
      for(let i=0;i<s.hist.length;i++){ const w=s.hist[s.hist.length-1-i]; x.lineTo(cx+z*(R+10+i/140*zij), cy-Math.max(0, w*k)*k*R*.62*(1-i/210)); }
      x.lineTo(cx+z*(R+10+s.hist.length/140*zij), cy); x.closePath();
      x.fillStyle=verloop(x, cx+z*R, 0, cx+z*(R+zij), 0, k>0 ? [[0,'rgba(255,155,61,.65)'],[1,'rgba(255,90,42,0)']] : [[0,'rgba(56,224,160,.8)'],[1,'rgba(56,224,160,0)']]); x.fill();
    });
    lijn(x, cx+z*(R+12), cy, cx+z*(R+zij), cy, 1, 'rgba(255,255,255,.13)');
  });
  x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle='#050505'; x.fill();
  const D=Math.max(9, R*.095);
  boog(x, cx, cy, r, N, A, D, '#1c1c1f'); boog(x, cx, cy, r, B, N-.015, D, '#12382a');
  const h=hoek(s.deel);
  if(s.deel>.004){
    let k='#ffb060';
    if(x.createConicGradient){ k=x.createConicGradient(N, cx, cy); k.addColorStop(0, '#fff'); k.addColorStop(.3, '#ffc15a'); k.addColorStop(.63, '#ff4a1c'); k.addColorStop(1, '#fff'); }
    boog(x, cx, cy, r, N, h, D, k);
  } else if(s.deel<-.004) boog(x, cx, cy, r, h, N, D, GROEN, 16);
  for(let i=-4;i<=12;i++){
    const p=i<0 ? i/4 : i/12, a=hoek(p), g=i>=0 && i%3===0, q=r-D*1.05;
    lijn(x, cx+Math.cos(a)*q, cy+Math.sin(a)*q, cx+Math.cos(a)*(q-(g ? 9 : 5)), cy+Math.sin(a)*(q-(g ? 9 : 5)), g ? 2 : 1, g ? WIT : '#777');
    if(g && R>95) { x.font='400 13px '+s.font; x.fillStyle=GR; x.textAlign='center'; x.fillText(isN(kw) ? nl(p*max) : nl(p*100), cx+Math.cos(a)*(q-24), cy+Math.sin(a)*(q-24)+5); }
  }
  x.save(); x.translate(cx, cy); x.rotate(h); x.fillStyle=WIT; x.shadowBlur=12; x.shadowColor=s.deel<0 ? GROEN : '#ffb060'; x.fillRect(r-D*.8, -2, D*1.6, 4); x.restore();
  T(x, nl(snel), cx, cy+R*.16, R*.62, 300, wit('snel')); T(x, 'km/h', cx, cy+R*.35, Math.max(13, R*.1), 500, GR);
  const woord=e.woord || (el && s.x.woord && s.x.woord!=='—' ? s.x.woord+' ' : '')+(isN(kw) ? nl(Math.max(0, kw))+' kW' : s.e && !s.e.leeg ? nl(pct*100)+'%' : '');
  T(x, woord, cx, cy+R*.66, past(x, woord, Math.max(15, R*.15), 600, R*1.05), 600, e.groen ? GROEN : AMBER);
  // De getallen: hybride en EV andere dan een brandstofauto. Alleen wat er is.
  const b=s.x.bereik && isN(s.x.bereik.totaal) ? s.x.bereik.totaal : s.doel.bereik, C=[];
  const bij=function(rol, w, l){ if(w!=='—') C.push([w, l, rol]); };
  if(el){ bij('hvaccu', nl(s.doel.hvaccu), '% aandrijfaccu'); bij('bereik', nl(b), 'km bereik'); bij('aandeel', nl(s.x.aandeel), '% elektrisch gereden'); bij('toeren', nl(s.doel.toeren), 'tpm motor'); }
  else { bij('verbruik', nl(verbr, 1), 'l/100 km nu'); bij('bereik', nl(b), 'km bereik');
         bij('koel', isN(s.doel.koel) ? nl(s.doel.koel)+'°' : '—', 'koelwater'); bij('energie', nl(isN(kw) ? s.piek : (s.piekP||0)*100), (isN(kw) ? 'kW' : '%')+' hoogste'); }
  C.forEach(function(q, i){
    const col=i%2, rij=i>>1; let px, py;
    if(lig){ px=col ? (cx+R+v.r)/2+8 : (cx-R+v.l)/2-8; py=rij ? v.onder-22 : cy-R*.62; if(!rij) py=Math.max(py, v.boven(px-60, px+60)+30); }
    else { px=v.w*(col ? .74 : .26); py=cy+R+30+rij*62; }
    T(x, q[0], px, py, lig ? 34 : 32, 300, wit(q[2])); T(x, q[1], px, py+20, 14, 500, GR);
  });
}

/* De versnelling zoals de rest van de app hem toont; niets als hij onbekend is. */
function gear(){
  try{
    const g=window.PLGear && typeof PLGear.toonbaar==='function' ? PLGear.toonbaar() : null;
    return g===null || !window.PLVisueel ? '' : String(PLVisueel.gearTekst(g)).replace(/^[—–-]$/, '');
  }catch(e){ console.warn('PLVisBeeld: versnelling onleesbaar', e); return ''; }
}
/* {max, rood} van de toerenschaal: dezelfde als die van Basis. */
function toerenSchaal(){
  const hi=Number(_s.c.getAttribute('data-hi'))||8000;
  let r=null;
  try{ const i=window.PLVisueel && PLVisueel.staat().ind; r=i && i.naaldSoort!=='vermogen' && i.schaal && i.schaal.max===hi ? i.schaal.rood : null; }
  catch(e){ console.warn('PLVisBeeld: toerenschaal onbekend', e); }
  return { max:hi, rood:r || hi*.85 };
}
let _klok = null;                            // alleen de proef zet hem
/* Twee paletten; alleen de ring wisselt, de achtergrond blijft zwart. */
const RING = { dag:{ vlak:['#c9ced6','#ffffff','#e9ecf0'], cijfer:'#101215', streep:'#1b1e22', fijn:'#8b929b', rood:'#ff5a2c', roodT:'#101215', naald:'#1c62e8' },
               nacht:{ vlak:['#0b0d10','#1d2126','#15181c'], cijfer:'#eef1f5', streep:'#dfe4ea', fijn:'#69717b', rood:'#c22a1c', roodT:'#ffb3a6', naald:'#ff7a30' } };
function tekenAnaloog(x, v, dt){
  const s=_s, el=!!s.x.elektrisch, k=RING[isDag(_klok || Date.now()) ? 'dag' : 'nacht'], lig=v.w>v.h;
  const e=rolStand(s.e, { elektrisch:el, versn:s.x.versnelling, snel:s.doel.snel, verbruik:null }), sch=el ? { max:100, rood:null } : toerenSchaal();
  const tpm=volg('toeren', dt, .12), snel=volg('snel', dt);
  if(el) s.deel=(s.deel||0)+(e.deel*100-(s.deel||0))*(1-Math.exp(-dt/.15));
  const nu=el ? s.deel : tpm, top=v.boven(v.w*.25, v.w*.75), hoog=v.onder-top;
  const R=lig ? Math.min(hoog/2, v.w*.25) : Math.min((v.r-v.l)/2, (hoog-(v.kaart ? 0 : 170))/2);
  const cx=v.w/2, cy=lig ? top+hoog/2 : top+R+Math.max(0, (hoog-R*2-(v.kaart ? 0 : 170))/2);
  x.fillStyle='#000'; x.fillRect(0, 0, v.w, v.h);
  // De ring, met een zachte overgang naar het zwarte hart.
  x.beginPath(); x.arc(cx, cy, R, 0, 7);
  x.fillStyle=gloed(x, cx, cy, R, [[0,'#000'],[.56,'#000'],[.68,k.vlak[0]],[.8,k.vlak[1]],[1,k.vlak[2]]]); x.fill();
  if(sch.rood) boog(x, cx, cy, R*.915, ringHoek(sch.rood, sch.max), ringHoek(sch.max, sch.max), R*.15, k.rood);
  boog(x, cx, cy, R-1, 0, 7, 2, nu!==null && sch.rood && nu>=sch.rood ? ROOD : '#3a4048', nu!==null && sch.rood && nu>=sch.rood ? 22 : 0);
  const stap=el ? 20 : 1000, fijn=el ? 5 : 200;
  for(let q=0;q<=sch.max;q+=fijn){
    const a=ringHoek(q, sch.max), g=q%stap===0, b=g ? .85 : .93;
    lijn(x, cx+Math.cos(a)*R*b, cy+Math.sin(a)*R*b, cx+Math.cos(a)*R*.975, cy+Math.sin(a)*R*.975, g ? 3 : 1, g ? k.streep : k.fijn);
    if(g){ const m=R*(el ? .105 : .14); T(x, String(el ? q : q/1000), cx+Math.cos(a)*R*.75, cy+Math.sin(a)*R*.75+m*.36, m, 600, sch.rood && q>=sch.rood ? k.roodT : k.cijfer); }
  }
  const ua=Math.PI*.36; T(x, el ? '% vraag' : '×1000', cx+Math.cos(ua)*R*.8, cy+Math.sin(ua)*R*.8, Math.max(10, R*.07), 500, k.cijfer);
  // De naald loopt alleen over de ring: het hart is voor de getallen.
  if(isN(nu)){
    x.save(); x.globalAlpha=!el && oud('toeren') ? .35 : 1; x.translate(cx, cy); x.rotate(ringHoek(nu, sch.max));
    x.beginPath(); x.moveTo(R*.5, -R*.022); x.lineTo(R*.965, -R*.007); x.lineTo(R*.965, R*.007); x.lineTo(R*.5, R*.022); x.closePath();
    x.fillStyle=k.naald; x.shadowBlur=10; x.shadowColor=k.naald; x.fill(); x.restore();
  }
  T(x, nl(snel), cx, cy-R*.06, R*.36, 500, wit('snel')); T(x, 'km/h', cx, cy+R*.06, Math.max(12, R*.08), 500, GR);
  lijn(x, cx-R*.3, cy+R*.11, cx+R*.3, cy+R*.11, 1, 'rgba(255,255,255,.35)');
  const w=el ? e.woord || (s.x.woord && s.x.woord!=='—' ? s.x.woord : '') : gear();
  T(x, w, cx, cy+R*.36, past(x, w, R*(w.length>2 ? .15 : .26), 600, R*.8), 600, e.groen && el ? GROEN : WIT);
  if(_rit && _rit.km>=.1) T(x, nl(_rit.km, 1)+' km', cx, cy+R*.49, Math.max(12, R*.08), 500, GR);
  // Vier kleine meters. Rechts wat deze auto geeft: aandrijfaccu of olie vóór inlaatlucht.
  const d=s.doel, vier=[
    isN(d.koel) ? ['koel', nl(d.koel)+'°', 'Koelwater', (d.koel-40)/90, d.koel>=HEET || s.st.koel==='danger' ? ROOD : WIT] : null,
    isN(d.tank) ? ['tank', nl(d.tank)+'%', 'Tank', d.tank/100, d.tank<15 ? AMBER : WIT] : null,
    isN(d.hvaccu) ? ['hvaccu', nl(d.hvaccu)+'%', 'Aandrijfaccu', d.hvaccu/100, WIT] : isN(d.olie) ? ['olie', nl(d.olie)+'°', 'Motorolie', (d.olie-40)/120, d.olie>=135 || s.st.olie==='danger' ? ROOD : WIT]
      : isN(d.inlaat) ? ['inlaat', nl(d.inlaat)+'°', 'Inlaatlucht', (d.inlaat+20)/100, WIT] : null,
    isN(d.verbruik) ? ['verbruik', nl(volg('verbruik', dt, .8), 1), 'l/100 km', d.verbruik/20, WIT] : null ];
  // Staand schuiven ze op, zodat er geen gat valt waar een sensor ontbreekt.
  (lig ? vier : vier.filter(Boolean)).forEach(function(q, i){
    if(!q) return;
    const f=klem(q[3], 0, 1), kl=oud(q[0]) ? 'rgba(255,255,255,.35)' : q[4], rechts=lig ? i>1 : i%2===1, onder=lig ? i%2===1 : i>1;
    if(v.kaart && !lig){
      // Naast de kaart onder elkaar.
      const K=v.kaart, rij=(K.b-K.t)/4, py=K.t+rij*i+rij*.55, w=T(x, q[1], K.l, py, 26, 400, kl, 'left');
      T(x, q[2], K.r, py, past(x, q[2], 14, 500, K.r-K.l-w-10), 500, GR, 'right');
      lijn(x, K.l, py+12, K.r, py+12, 2, '#3a4048'); if(f>.01) lijn(x, K.l, py+12, K.l+(K.r-K.l)*f, py+12, 5, kl);
    } else if(lig){
      const r=R*1.2, z=rechts ? 1 : -1, y=onder ? 1 : -1, A=function(p){ return (onder ? .72-.6*p : .12+.6*p); };   // vol = boven
      const punt=function(p, rr){ const a=A(p); return [cx+z*Math.cos(a)*rr, cy+y*Math.sin(a)*rr]; };
      const tr=function(tot, br, c){ x.beginPath(); for(let j=0;j<=20;j++){ const p=punt(tot*j/20, r); x.lineTo(p[0], p[1]); } x.lineWidth=br; x.lineCap='butt'; x.strokeStyle=c; x.stroke(); };
      tr(1, 2, '#59616b'); tr(f, 9, kl);
      [0, .5, 1].forEach(function(p){ const a=punt(p, r-6), b=punt(p, r+6); lijn(x, a[0], a[1], b[0], b[1], 1.5, '#8b929b'); });
      const m=punt(.5, r+24), al=rechts ? 'left' : 'right';
      T(x, q[1], m[0], m[1]+4, 30, 400, kl, al); T(x, q[2], m[0], m[1]+24, past(x, q[2], 14, 500, (rechts ? v.w-m[0] : m[0])-8), 500, GR, al);
    } else {
      const b=(v.r-v.l-28)/2, px=v.l+(rechts ? b+28 : 0), py=cy+R+44+(onder ? 72 : 0);
      T(x, q[1], px, py, 28, 400, kl, 'left'); T(x, q[2], px+b, py, 14, 500, GR, 'right');
      lijn(x, px, py+14, px+b, py+14, 2, '#3a4048'); if(f>.01) lijn(x, px, py+14, px+b*f, py+14, 5, kl);
    }
  });
}

/* Röntgen: de getallen om de motor heen, met een lijn naar het deel waar ze over
   gaan. De motor zelf tekent PLRontgen op het doek eronder. */
function auto(naam){ try{ return typeof vehicleInfo!=='undefined' && vehicleInfo ? vehicleInfo[naam] : ''; }catch(e){ console.warn('PLVisBeeld: voertuig onleesbaar', e); return ''; } }
/* Kan deze motor cilinders uitzetten? Wat bij Mijn voertuigen staat; leeg = alleen als de motornaam het zegt. */
function kanUit(){
  let v=null; try{ v=window.PLGarage && typeof PLGarage.actief==='function' ? PLGarage.actief() : null; }catch(e){ if(!_s.kanFout){ _s.kanFout=true; console.warn('PLVisBeeld: voertuigprofiel onleesbaar', e); } }
  return v && v.cilinderuit ? v.cilinderuit==='ja' : /\bACT\b|cilinderuitschakeling|cylinder deactivation/i.test(String(auto('motor')||''));
}
function tekenRontgen(x, v, dt){
  const s=_s, X=window.PLRontgen, d=Object.assign({}, s.doel), lig=v.w>v.h, f=lig ? klem(v.h/460, 1, 1.6) : 1; if(!X) return;
  if(oud('toeren')) d.toeren=null;   // een oud toerental laat de motor niet doordraaien
  const cil=typeof vehicleCylinderCount==='function' ? vehicleCylinderCount() : 0, sl=[auto('motor'), cil, auto('merk')].join('|');
  if(s.bouwS!==sl){ s.bouwS=sl; s.bouw=X.motorbouw(auto('motor'), cil, auto('merk')); X.start(s.w.querySelector('.vrg-doek'), s.bouw); }
  const codes=typeof dtcCodes!=='undefined' ? dtcCodes : [], fout=X.foutCilinders(codes, s.bouw.bekend ? s.bouw.n : 12);
  // Uitgezette cilinders: een schatting, pas na anderhalve seconde rustig rijden.
  const vs=function(rol){ return oud(rol) ? null : d[rol]; }, rust=kanUit() && X.rustig({ toeren:d.toeren, snel:vs('snel'), last:vs('last'), koel:vs('koel'), verbruik:d.verbruik }, !!s.uitAan);
  s.rustT=rust ? (s.rustT||0)+dt : 0; s.uitAan=s.rustT>=X.RUST_S; const uit=s.uitAan ? X.uitzetbaar(s.bouw, auto('merk')) : [];
  const z=X.toestand({ toeren:d.toeren, snel:d.snel, last:d.last, koel:d.koel, verbruik:d.verbruik, kat:oud('kat') ? null : d.kat }, { elektrisch:!!s.x.elektrisch, fout:fout, heet:s.st.koel==='danger', uit:uit, n:s.bouw.n });
  const snel=volg('snel', dt), tpm=volg('toeren', dt, .2), last=volg('last', dt), g=gear();
  const C={}, bij=function(rol, bron, w, l, k, wijs){ if(isN(d[bron])) C[rol]={ rol:wijs||rol, w:w, l:l, k:oud(bron) ? 'rgba(255,255,255,.35)' : k||WIT }; };
  const rgb=function(k){ return 'rgb('+k.join(',')+')'; }, komma=function(q, n){ return q.toFixed(n).replace('.', ','); };
  const vers=function(rol){ return oud(rol) ? null : d[rol]; }, kMeng=function(m){ return m==='rijk' ? AMBER : m==='arm' ? '#6db8ff' : GROEN; };
  const voor=X.mengsel(vers('o2v'), vers('lamv')), na=X.mengsel(vers('o2n'), null), bar=X.brandstofBar(d.fuel);
  bij('koel', 'koel', nl(d.koel)+'°', 'Koelwater', rgb(X.warmteKleur(d.koel))); bij('olie', 'olie', nl(d.olie)+'°', 'Motorolie', d.olie>=130 ? ROOD : AMBER);
  bij('last', 'last', nl(last)+'%', 'Belasting', last>=80 ? AMBER : WIT); bij('inlaat', 'inlaat', nl(d.inlaat)+'°', 'Inlaatlucht', '#7fdcff');
  bij('map', 'map', nl(d.map)+' kPa', 'Inlaatdruk', '#7fdcff'); if(bar!==null) bij('fuel', 'fuel', komma(bar, bar<10 ? 1 : 0)+' bar', 'Brandstofdruk', '#c8ff5a');
  if(isN(d.o2v)) bij('voor', 'o2v', komma(d.o2v, 2)+' V', 'O₂ voor kat', kMeng(voor)); else bij('voor', 'lamv', komma(d.lamv||0, 2)+' λ', 'O₂ voor kat', kMeng(voor));
  bij('na', 'o2n', komma(d.o2n||0, 2)+' V', 'O₂ na kat', kMeng(na));
  const kKat=function(t){ return t>=900 ? ROOD : t<300 ? '#8fb4d8' : AMBER; };
  if(isN(d.kat)) bij('kat', 'kat', nl(d.kat)+'°', 'Katalysator', kKat(d.kat)); else bij('kat', 'gas', nl(d.gas)+'°', 'Uitlaatgas', AMBER);
  const klein=Math.round(X.VERTRAAGD)+'× vertraagd'+(s.bouw.bekend ? '' : ', '+s.bouw.n+' cilinders aangenomen'), zk=z.soort==='rood' ? ROOD : z.soort==='groen' ? GROEN : AMBER;
  const top=v.boven(v.l, v.l+230), topR=v.boven(v.r-230, v.r), P=[];
  // Past niet alles, dan vervalt eerst wat hier vooraan staat.
  const pas=function(rollen, n){ let r=rollen.filter(function(q){ return C[q]; }); ['inlaat','last','olie','fuel','map','kat'].forEach(function(q){ if(r.length>n) r=r.filter(function(k){ return k!==q; }); }); return r.slice(0, Math.max(0, n)); };
  let vak, kopH=0;
  if(lig){
    const kol=Math.min(230*f, v.w*.24); vak={ l:v.l+kol*.66, r:v.r-kol*.60, t:v.boven(v.w*.35, v.w*.65)-4, b:v.onder-(z.zin ? 50 : 26)*f };
    kopH=Math.min(84*f, (v.onder-top)*.27); s.kop=top;
    // Links wat erin gaat, rechts wat eruit komt.
    [['left', v.l, top+kopH*.78+24*f, ['fuel','inlaat','map','koel','olie']], ['right', v.r, topR+56*f, ['last','voor','na','kat']]].forEach(function(q){
      const h=v.onder-q[2], r=pas(q[3], Math.floor(h/36)), stap=Math.min(62*f, h/Math.max(1, r.length)), m=Math.min(27*f, stap*.56);
      r.forEach(function(k, i){ P.push([k, q[0], q[1], v.onder-(h-r.length*stap)/2-(r.length-1-i)*stap-m*.62, m, true]); });
    });
  } else {
    // Staand: wat erin gaat boven het blok, de uitlaat eronder, de rest onderaan.
    const kop=v.boven(0, v.w), m=Math.min(110, (v.onder-kop)*.16), y=kop+m*.8, hoog=v.onder-kop;
    let yt=y+(z.zin ? 104 : 74), yb=v.onder;
    const rij=function(rollen, py, lijn){ const r=pas(rollen, 3); r.forEach(function(k, i){ P.push([k, 'center', v.l+(v.r-v.l)*(i+.5)/r.length, py, 24, lijn]); }); return r.length; };
    if(hoog>430 && rij(['koel','olie','last'], yb-18, false)) yb-=50;
    if(rij(hoog>430 ? ['na','kat','voor'] : ['voor','kat','na','koel'], yb-18, true)) yb-=50;
    if(hoog>360 && rij(['inlaat','map','fuel'], yt+20, true)) yt+=46;
    vak={ l:v.l-6, r:v.r+6, t:yt, b:yb-6 }; s.kop=kop; kopH=m;
  }
  const w=X.beeld({ vak:vak, w:v.w, h:v.h, dt:dt, toeren:d.toeren, stand:z, koel:d.koel, olie:d.olie, map:vers('map'), fuel:vers('fuel'), kat:isN(d.kat) ? vers('kat') : vers('gas'), voor:voor, na:na, uit:uit, fout:fout });
  if(!w || w.zonder){ x.fillStyle='#04070d'; x.fillRect(0, 0, v.w, v.h); 
    // Liggend staan de getallen links en rechts: dan in regels, ertussen.
    const R=lig ? ['Dit toestel kan', 'de motor niet in 3D', 'tekenen'] : ['Dit toestel kan de motor niet in 3D tekenen'], m=past(x, R[R.length>>1], 16, 500, lig ? v.r-v.l-220 : v.r-v.l);
    R.forEach(function(q, i){ T(x, q, v.w/2, (vak.t+vak.b)/2+(i-(R.length-1)/2)*m*1.4, m, 500, GR); }); }
  P.forEach(function(p){
    const q=C[p[0]], m=p[4], a=p[1], kl=Math.max(11, m*.44); if(!q) return;
    x.font='300 '+m+'px '+s.font; const br=x.measureText(q.w).width;
    // De wijslijn: van het getal naar het onderdeel, met een knik.
    if(w && !w.zonder && p[5]){
      const e=w[q.rol], op=a==='center' && e[1]>p[3], sx=a==='left' ? p[2]+br+8 : a==='right' ? p[2]-br-8 : p[2], sy=a==='center' ? (op ? p[3]+kl+8 : p[3]-m) : p[3]-m*.3, kx=a==='left' ? sx+16 : a==='right' ? sx-16 : sx, ky=a==='center' ? sy+(op ? 8 : -8) : sy;
      x.globalAlpha=.6*klem(w.klaar*3-2, 0, 1); x.beginPath(); x.moveTo(sx, sy); x.lineTo(kx, ky); x.lineTo(e[0], e[1]); x.lineWidth=1; x.strokeStyle=q.k; x.stroke();
      x.beginPath(); x.arc(e[0], e[1], 3, 0, 7); x.fillStyle=q.k; x.fill(); x.globalAlpha=1;
    }
    T(x, q.w, p[2], p[3], m, 300, q.k, a); T(x, q.l, p[2], p[3]+kl+2, kl, 500, GR, a);
  });
  if(lig){
    const h=kopH, y=s.kop+h*.78, b=T(x, nl(snel), v.l-4, y, h, 200, wit('snel'), 'left');
    T(x, 'km/h', v.l+b+4, y, 14*f, 500, GR, 'left'); if(g) T(x, g, v.l+b+4, y-20*f, 20*f, 600, CYAAN, 'left');
    T(x, nl(isN(tpm) ? Math.round(tpm/10)*10 : null), v.r, topR+30*f, 34*f, 300, wit('toeren'), 'right'); T(x, 'toeren', v.r, topR+46*f, 13*f, 500, GR, 'right');
    if(z.zin) T(x, z.zin, v.w/2, v.onder-22*f, past(x, z.zin, 19*f, 600, vak.r-vak.l-60), 600, z.soort ? zk : GR);
    T(x, klein, v.w/2, v.onder-3, past(x, klein, 12*f, 500, v.r-v.l-230*f), 500, 'rgba(200,215,230,.55)');
  } else {
    const m=kopH, y=s.kop+m*.8;
    T(x, nl(snel), v.w/2, y, m, 200, wit('snel')); T(x, 'km/h', v.w/2, y+20, 14, 500, GR);
    const r=nl(isN(tpm) ? Math.round(tpm/10)*10 : null)+' toeren'; T(x, r, v.w/2, y+46, 19, 500, wit('toeren')); if(g) T(x, g, v.r-6, y, 34, 500, CYAAN, 'right');
    if(z.zin) T(x, z.zin, v.w/2, y+94, past(x, z.zin, 20, 600, v.r-v.l), 600, z.soort ? zk : GR);
    T(x, klein, v.w/2, y+66, 12, 500, 'rgba(200,215,230,.55)');
  }
}

function tekenRust(x, v, dt){
  const s=_s, snel=volg('snel', dt), tpm=volg('toeren', dt), z=rustZin(s.doel.koel, s.st.koel);
  x.fillStyle='#000'; x.fillRect(0, 0, v.w, v.h);
  const cx=v.w/2, top=v.boven(v.w*.25, v.w*.75), k=z.soort==='rood' ? '255,90,74' : z.soort ? '255,180,84' : '200,220,240';
  const m=Math.min((v.r-v.l)*.62, (v.onder-top)*(v.w>v.h ? .74 : .5)), lijnY=v.w>v.h ? v.onder-62 : top+(v.onder-top)*.66;
  const y=function(q){ return lijnY+Math.pow((q-cx)/(v.w/2), 2)*20; };
  const pad=function(a, b){ x.beginPath(); for(let q=a;q<=b;q+=4) x.lineTo(q, y(q)); };
  x.save(); pad(0, v.w); x.lineTo(v.w, v.h); x.lineTo(0, v.h); x.clip();
  x.fillStyle=gloed(x, cx, lijnY+26, v.w*.5, [[0,'rgba('+k+','+(z.soort ? .28 : .14)+')'],[1,'rgba('+k+',0)']]); x.fillRect(0, 0, v.w, v.h); x.restore();
  pad(v.l, v.r); x.lineWidth=1.2; x.strokeStyle='#2a3138'; x.stroke();
  if(isN(tpm)){
    const half=klem((tpm-500)/((Number(s.c.getAttribute('data-hi'))||8000)-1500), 0, 1)*(v.r-v.l)*.44+(tpm>300 ? 30 : 0);
    if(half>0){ pad(cx-half, cx+half); x.lineWidth=4; x.shadowBlur=18; x.shadowColor='rgb('+k+')';
      x.strokeStyle=verloop(x, cx-half, 0, cx+half, 0, [[0,'rgba('+k+',0)'],[.3,'rgb('+k+')'],[.7,'rgb('+k+')'],[1,'rgba('+k+',0)']]); x.stroke(); x.shadowBlur=0; }
  }
  const g=past(x, '188', m, 200, (v.r-v.l)*.96);
  T(x, nl(snel), cx, lijnY-g*.18, g, 200, wit('snel'));
  T(x, 'km/h', cx, lijnY+24, 15, 500, '#7d8790');
  T(x, z.t, cx, lijnY+50, past(x, z.t, 18, 600, v.r-v.l), z.soort ? 600 : 400, z.soort==='rood' ? ROOD : z.soort ? AMBER : '#66717b');
}

let _trek=null;   // het model van het trekpaneel, van trekBij() in pidlane-visueel.js
/* Een label in de stijl van Hyperlane: kapitalen, ruim gespatieerd, in accent. */
function L(x, s, px, py, m, k, al){
  const kan='letterSpacing' in x; if(kan) x.letterSpacing=(m*.16).toFixed(1)+'px';
  T(x, s.toUpperCase(), px, py, m, 600, k, al); if(kan) x.letterSpacing='0px';
}
const CYAAN='rgb(0,225,255)', ZACHT='rgba(210,235,250,.6)';
const LINT_M=5000, LINT=[]; for(let i=0;i<=110;i++) LINT.push(1200*(Math.pow(1+LINT_M/1200, i/110)-1));

/* De weg die je net reed als lint van licht, gezien vanaf nu naar achteren: hij
   begint bij jou (vooraan) en stroomt met je snelheid weg. De hoogte is de
   helling, de kleur wat dat stuk kostte. Er is geen weg vóór je: die is niet
   gemeten. De achtergrond is die van Hyperlane, eronder. */
function tekenLandschap(x, v, dt){
  const s=_s, r=_rit, lig=v.w>v.h, weg=_modus==='weg', snel=volg('snel', dt), nu=volg('verbruik', dt, .8);
  const gem=gemiddeld(r), nuV=s.doel.snel>=VERGELIJK_KMH ? nu : null;
  const kant=isN(s.doel.kanteling) && !oud('kanteling') ? volg('kanteling', dt, .5) : 0;
  const h=isN(s.doel.helling) && !oud('helling') ? volg('helling', dt, .7) : null, g=h===null ? null : Math.tan(h*Math.PI/180)*100;
  const strook=lig ? 52 : 66, vloer=v.onder-strook, cx=v.w/2, top=v.boven(cx-80, cx+80), groot=lig ? Math.min(88, (vloer-top)*.36) : Math.min(120, v.w*.28);
  // Donker waar getallen staan; ertussen schijnt de achtergrond door.
  x.fillStyle=verloop(x, 0, 0, 0, v.h, [[0,'rgba(2,3,10,.55)'],[.45,'rgba(2,3,10,.35)'],[.8,'rgba(2,3,10,.72)'],[1,'rgba(2,3,10,.96)']]); x.fillRect(0, 0, v.w, v.h);

  // De afstand loopt per beeld door; de rit telt per seconde en trekt hem bij.
  const doel=r ? r.km*1000 : 0, vm=isN(snel) ? snel/3.6 : 0;
  s.d=isN(s.d) && Math.abs(s.d-doel)<120 ? s.d+vm*dt+(doel+vm*.5-s.d)*Math.min(1, dt*1.2) : doel;
  const pts=r ? r.pts : [], H=hoogtes(pts, _modus), n=H.length, laatst=n ? H[n-1] : 0;
  const eind=weg ? laatst+(g===null || !r ? 0 : g/100*r.buf.m) : n && isN(nu) ? laatst+(nu-laatst)*.5 : laatst;
  const Q=lint(r, H, s.d, { h:eind, l:nuV }, LINT);
  // Schaal: op de weg minstens 24 m van laag naar hoog, zodat vlak ook vlak lijkt.
  let lo=Infinity, hi=-Infinity; Q.forEach(function(q){ lo=Math.min(lo, q.h); hi=Math.max(hi, q.h); });
  if(weg){ const e=Math.max(0, 24-(hi-lo))/2; lo-=e; hi+=e; } else if(n) { lo=Math.min(lo, Math.max(0, hi-8)); hi=Math.max(hi, lo+8); }
  const zelfde=s.mod===_modus; s.mod=_modus;
  s.lo=zelfde && isN(s.lo) ? s.lo+(lo-s.lo)*.06 : lo; s.hi=zelfde && isN(s.hi) ? s.hi+(hi-s.hi)*.06 : hi;

  // Schuin van boven: rechts is nu, links wat je al reed. Een blik recht langs de
  // weg is mooier perspectief, maar dan verdwijnt juist de hoogte.
  const ruim=vloer-top, voor=vloer-(lig ? 4 : ruim*.1), diep=lig ? ruim*.2 : v.w*.26, hz=voor-diep;
  const ox=v.w*(lig ? .032 : .06), oy=lig ? ruim*.075 : v.w*.085, nx=v.r-ox-(lig ? 26 : 6), vx=-v.w*.3;
  const til=lig ? ruim*.36 : Math.min(ruim*.3, v.w*.34), bank=klem(kant, -15, 15)/15*oy*.8;
  const Z=function(m){ return 1+m/(lig ? 1500 : 900); };
  const bodem=function(m, zij){ const z=Z(m), k=1/Math.sqrt(z); return [vx+(nx-vx)/z+zij*ox*k, hz+diep/z-(zij+1)*oy*k]; };
  const P=function(q, zij){ const p=bodem(q.s, zij), f=(q.h-s.lo)/((s.hi-s.lo)||1);
    return [p[0], p[1]-klem(f, 0, 1.1)*til/Math.sqrt(Z(q.s))+zij*bank*Math.exp(-q.s/300)]; };
  // De vloer: lijnen dwars op de weg die met je snelheid wegstromen.
  const net=function(p, q, c){ x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.lineWidth=1; x.strokeStyle='rgba(120,210,240,'+c.toFixed(3)+')'; x.stroke(); };
  x.save(); x.beginPath(); x.rect(0, 0, v.w, vloer+4); x.clip();
  for(let m=s.d%200;m<LINT_M*1.4;m+=200) net(bodem(m, -7), bodem(m, 9), .15/Z(m));
  for(let k=-7;k<=9;k+=2) net(bodem(0, k), bodem(LINT_M*1.4, k), .09);
  x.restore();
  const kl=Q.map(function(q){ return kostKleur(q.echt ? kost(q.l, gem) : null); }), rgb=function(c, a){ return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a.toFixed(3)+')'; };
  const zicht=function(q){ return (q.echt ? 1 : .7)*klem(1.15-q.s/LINT_M, .08, 1); };
  // Eén vlak en één lijn per deel, met de kleuren als verloop van links (ver) naar
  // rechts (nu): losse stukjes gaven naden in het wegdek.
  const li=Q.map(function(q){ return P(q, -1); }), re=Q.map(function(q){ return P(q, 1); }), gr=Q.map(function(q){ return bodem(q.s, -1); });
  const tint=function(R, al){ const a=R[R.length-1][0], b=R[0][0], q=x.createLinearGradient(a, 0, b, 0);
    for(let i=R.length-1;i>=0;i-=2) q.addColorStop(klem((R[i][0]-a)/((b-a)||1), 0, 1), rgb(kl[i], al*zicht(Q[i]))); return q; };
  const baan=function(A, B){ x.beginPath(); A.forEach(function(p){ x.lineTo(p[0], p[1]); }); if(B) for(let i=B.length-1;i>=0;i--) x.lineTo(B[i][0], B[i][1]); };
  baan(li, gr); x.closePath(); x.fillStyle='rgba(2,5,14,.55)'; x.fill(); x.fillStyle=tint(li, .38); x.fill();
  x.fillStyle=verloop(x, 0, voor-til, 0, voor, [[0,'rgba(2,4,12,0)'],[1,'rgba(2,4,12,.9)']]); x.fill();
  baan(li, re); x.closePath(); x.fillStyle='rgba(3,8,18,.85)'; x.fill(); x.fillStyle=tint(li, .3); x.fill();
  x.lineJoin='round'; x.lineCap='round';
  [re, li].forEach(function(R){ [[14, .1], [7, .2], [2.6, 1]].forEach(function(q){ baan(R); x.lineWidth=q[0]; x.strokeStyle=tint(R, q[1]); x.stroke(); }); });
  // Strepen op het wegdek, elke 60 meter: daaraan zie je de snelheid.
  for(let m=s.d%60;m<3000;m+=60){
    let i=1; while(i<Q.length-1 && Q[i].s<m) i++;
    const a=Q[i-1], b=Q[i], t=(m-a.s)/((b.s-a.s)||1), q={ s:m, h:a.h+(b.h-a.h)*t }, p=P(q, -.08), o=P(q, .08), w=P({ s:m+22, h:q.h }, .08), u=P({ s:m+22, h:q.h }, -.08);
    x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(o[0], o[1]); x.lineTo(w[0], w[1]); x.lineTo(u[0], u[1]); x.closePath(); x.fillStyle='rgba(255,255,255,'+(.6*klem(1-m/3000, 0, 1)).toFixed(3)+')'; x.fill();
  }
  // Waar je nu bent: een lichtstreep dwars over het begin van het lint.
  const p0=P(Q[0], -1), p1=P(Q[0], 1), c0=rgb(kl[0], 1);
  x.shadowBlur=24; x.shadowColor=c0; lijn(x, p0[0], p0[1], p1[0], p1[1], 5, WIT); x.shadowBlur=0;

  // Eén getal voorop: de helling, en zonder telefoon in de houder het verbruik.
  const kc=kost(nuV, gem), kk=kc===null ? ZACHT : 'rgb('+kostKleur(kc).join(',')+')', hel=g!==null;
  const w0=hel ? nl(Math.abs(g)) : nl(nu, 1), y0=top+groot*.86, gm=past(x, w0, groot, 200, v.w-2*(v.l+(lig ? 120 : 82)));
  x.shadowBlur=22; x.shadowColor=kc===null ? CYAAN : kk;
  const b0=T(x, w0, cx, y0, gm, 200, hel || !oud('verbruik') ? WIT : 'rgba(255,255,255,.35)'); x.shadowBlur=0;
  if(hel) T(x, '%', cx+b0/2+8, y0, groot*.26, 500, CYAAN, 'left');
  L(x, !hel ? 'l/100 km nu' : g>HELT ? 'Omhoog' : g<-HELT ? 'Omlaag' : 'Vlakke weg', cx, y0+32, 12, ZACHT);
  const tm=_trek && Date.now()-_trek.t<VERS_MS ? _trek.m : null, adv=trekAdvies(tm), zin=adv ? adv.tekst : wegZin(null, nuV, gem);
  T(x, zin, cx, y0+58, past(x, zin, adv ? 24 : 19, 600, lig ? v.w*.4 : v.w-2*(v.l+72)), 600, !adv ? kk : adv.soort==='let' ? 'rgb('+KLEUR[2].join(',')+')' : adv.soort==='op' ? CYAAN : WIT);
  const hl=Math.max(v.boven(v.l, v.l+80), v.boven(v.r-100, v.r)), hr=hl;   // op één hoogte
  const max=tm && tm.caravan ? tm.caravan.limiet : null, hard=max!==null && isN(snel) && Math.round(snel)>max;
  T(x, nl(snel), v.l, hl+36, 44, 200, hard ? 'rgb('+KLEUR[2].join(',')+')' : wit('snel'), 'left'); L(x, max!==null ? 'max '+max : 'km/h', v.l+1, hl+55, 11, hard ? 'rgb('+KLEUR[2].join(',')+')' : CYAAN, 'left');
  if(hel){ T(x, nl(nu, 1), v.r, hr+36, 44, 200, wit('verbruik'), 'right'); L(x, 'l/100 nu', v.r, hr+55, 11, CYAAN, 'right'); }
  if(lig && v.w>700) vizier(x, v, v.l+136, hl+32, kant); else vizier(x, v, v.l+32, hl+(lig ? 104 : 108), kant);

  // Onderin de drie balken: wat klimmen, vlak en dalen deze rit kosten.
  const br3=isN(s.doel.bereik) ? s.doel.bereik : null;
  const S=weg ? [['Klimmen', bakGem(r, 'op')], ['Vlak', bakGem(r, 'vlak')], ['Dalen', bakGem(r, 'af')]] : [['Gemiddeld', gem]].concat(br3!==null ? [['Bereik', br3]] : []);
  const mx=Math.max.apply(null, S.map(function(q){ return q[1]||0; }).concat([gem ? gem*1.2 : 1])), vak=(v.r-v.l+18)/S.length;
  S.forEach(function(q, i){
    const px=v.l+i*vak, bb=vak-18, y=v.onder-6, c='rgb('+kostKleur(kost(q[1], gem)).join(',')+')';
    L(x, q[0], px, y-13, 11, ZACHT, 'left'); T(x, q[0]==='Bereik' ? nl(q[1])+' km' : nl(q[1], 1), px+bb, y-12, lig ? 24 : 22, 300, WIT, 'right');
    if(!weg) return;
    lijn(x, px+2, y, px+bb-2, y, 4, 'rgba(255,255,255,.1)');
    if(isN(q[1])){ x.shadowBlur=12; x.shadowColor=c; lijn(x, px+2, y, px+2+(bb-4)*klem(q[1]/mx, .02, 1), y, 4, c); x.shadowBlur=0; }
    if(gem!==null){ const gx=px+2+(bb-4)*klem(gem/mx, 0, 1); lijn(x, gx, y-5, gx, y+5, 2, WIT); }
  });
  uitleg(weg, n, y0+(zin ? 68 : 42));
}
/* De G-kracht uit Telemetrie, klein: de stip gaat waar je lichaam heen gaat
   (rechtsaf = naar links, #407), de streep is de kanteling. */
function vizier(x, v, cx, cy, kant){
  const s=_s, gx=s.doel.dwars, gy=s.doel.lengte;
  if(!isN(gx) && !isN(gy)) return;
  const r=26, a=oud('dwars') ? .3 : 1, px=cx-klem((gx||0)/.6, -1, 1)*r, py=cy-klem((gy||0)/.6, -1, 1)*r;
  s.spoor.push([px, py]); if(s.spoor.length>30) s.spoor.shift();
  x.globalAlpha=a;
  x.beginPath(); x.arc(cx, cy, r+4, 0, 7); x.fillStyle='rgba(2,6,14,.55)'; x.fill(); boog(x, cx, cy, r, 0, 7, 1.2, 'rgba(255,255,255,.5)');
  const k=-klem(kant, -15, 15)*Math.PI/180; lijn(x, cx-Math.cos(k)*r, cy-Math.sin(k)*r, cx+Math.cos(k)*r, cy+Math.sin(k)*r, 1, 'rgba(0,225,255,.7)');
  x.beginPath(); s.spoor.forEach(function(q){ x.lineTo(q[0], q[1]); }); x.lineWidth=2; x.strokeStyle='rgba(0,225,255,.6)'; x.stroke();
  x.beginPath(); x.arc(px, py, 4.5, 0, 7); x.fillStyle=WIT; x.fill();
  T(x, nl(Math.hypot(gx||0, gy||0), 2)+' g', cx, cy+r+19, 13, 600, WIT);
  x.globalAlpha=1;
}
/* Wat het reliëf is, in woorden, en Nulstellen als er een telefoonsensor is. */
let _uitlegT='';
function uitleg(weg, n, top){
  const p=_s.w.querySelector('.vbl-uitleg'), b=_s.w.querySelector('.vbl-nul'); if(!p || !b) return;
  const kan=!!tele('beschikbaar');
  const t=n<4 ? 'De weg bouwt zich op terwijl je rijdt' : weg ? 'De weg achter je' : kan ? 'Hoogte is je verbruik. Telefoon vast? Nulstellen voor de echte weg.' : 'Hoogte is je verbruik';
  if(t!==_uitlegT || p.textContent!==t){ p.textContent=t; _uitlegT=t; }
  if(b.hidden===kan) b.hidden=!kan;
  const bak=_s.w.querySelector('.vbl-voet'), o=Math.round(top)+'px';
  if(bak.style.top!==o) bak.style.top=o;
}

window.PLVisBeeld = { leegRit:leegRit, ritStap:ritStap, gemiddeld:gemiddeld, bakGem:bakGem, reliefModus:reliefModus, hoogtes:hoogtes, lint:lint, trekAdvies:trekAdvies, trek:function(m){ _trek=m ? { m:m, t:Date.now() } : null; }, kost:kost,
  kostKleur:kostKleur, wegZin:wegZin, kwSchaal:kwSchaal, rolStand:rolStand, rustZin:rustZin, zonHoogte:zonHoogte, isDag:isDag, ringHoek:ringHoek, STAP_M:STAP_M, MAX_PTS:MAX_PTS, HELT:HELT,
  voed:voed, wek:wek, zet:zet, energie:energie,
  stats:function(){ return { actief:!!_s, id:_s && _s.id, vlak:_s ? _s.vlak.slice() : [], modus:_modus, rit:_rit, fout:!!(_s && _s.fout) }; },
  _zetKlok:function(t){ _klok=t; },
  _zetRit:function(r, m){ _rit=r; _modus=m || reliefModus(r ? r.pts : [], 'verbruik'); } };
if(window.PLRust) PLRust.meet(1000, voed, 'ritlandschap'); else if(typeof setInterval==='function' && typeof document!=='undefined') setInterval(voed, 1000);
})();
