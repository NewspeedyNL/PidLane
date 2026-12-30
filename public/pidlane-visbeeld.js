// ══════════════════════════════════════════════════════════════════
// pidlane-visbeeld.js — PLVisBeeld: Analoog, Vermogen, Ritlandschap en Rust (30-12-2026)
// ──────────────────────────────────────────────────────────────────
// Weergaven van Slim visueel die elk één vraag beantwoorden:
//   analoog    een sportmeter met naald: overdag een witte ring, 's avonds donker
//   vermogen   hoeveel vraag ik nu, en wanneer kost rijden niets?
//   landschap  wat doet de weg met mijn verbruik?
//   rust       alleen de snelheid, tot er iets is
// Ze vervangen Motor, Verbruik en Telemetrie in het rondje.
//
// HET RITLANDSCHAP IS DE WEG ZELF. De telefoon in de houder meet de helling
// (PLTelemetrie.hellingVast()), de snelheid geeft de afstand, samen is dat
// het hoogteprofiel. De kleur is het verbruik op dat stuk tegen het
// gemiddelde van de rit: klimmen kleurt warm, dalen koel, en waar dat níét
// zo is zie je wat je zelf deed. Zonder vaste telefoon is er geen hoogte; dan
// is het reliëf het verbruik, en dat staat er in woorden bij (reliefModus()).
// Een hoogte in meters staat er bewust niet: een graad scheef in de houder is
// al 17 m per kilometer.
//
// DE RIT LOOPT DOOR ALS JE NIET KIJKT. voed() leest elke seconde pidVals en
// de telefoon; er gaat niets de bus op. Na 15 minuten stilte een nieuwe rit.
//
// Puur en getoetst in test-visbeeld.js: ritStap(), reliefModus(), hoogtes(),
// kostKleur(), wegZin(), kwSchaal(), rolStand(), rustZin(),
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
const KLEUR = [[24,150,160],[92,78,150],[255,112,60]], GRIJS = [86,92,128];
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
  _s={ w:w, c:w.querySelector('canvas'), id:w.getAttribute('data-profiel'), doel:{}, st:{}, toon:{}, e:null, x:{},
       hist:[], hT:0, piek:0, spoor:[], raf:0, last:0, maatT:0, vlak:[], vr:null };
  try{ const b=window.PLBerekend && PLBerekend.stats().voertuig; _s.kwAuto=b ? Number(b.vermogen)||null : null; }
  catch(e){ console.warn('PLVisBeeld: vermogen van de auto onbekend', e); }
  _s.font=getComputedStyle(w).fontFamily || 'sans-serif';
  _s.raf=requestAnimationFrame(frame);
}
function stop(){ if(_s){ cancelAnimationFrame(_s.raf); _s=null; } }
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
  vis.querySelectorAll('.vis-lamp:not(.leeg), .vt-knop, .vis-onder > *, .vis-meldingen > *').forEach(function(e){
    const b=e.getBoundingClientRect(); if(b.width<2 || b.height<2 || b.bottom<=r.top || b.top>=r.bottom) return;
    if(getComputedStyle(e).visibility==='hidden') return;
    const k={ l:(b.left-r.left)/z, r:(b.right-r.left)/z, t:(b.top-r.top)/z, b:(b.bottom-r.top)/z };
    if(k.t>h*.5) onder=Math.min(onder, k.t-10); else knop.push(k);
  });
  const zij=vol ? Math.max(18, css('--pl-szij')+18) : 18, sat=(vol ? css('--pl-sat') : 0)+14;
  return { w:_s.c.clientWidth, h:h, l:zij, r:_s.c.clientWidth-zij, onder:onder, sat:sat,
    boven:function(a, b){ return knop.reduce(function(m, k){ return k.r>a-8 && k.l<b+8 ? Math.max(m, k.b+10) : m; }, sat); } };
}
function frame(t){
  if(!_s) return;
  if(!_s.w.isConnected || !_s.w.getClientRects().length){ stop(); return; }
  _s.raf=requestAnimationFrame(frame);
  if(t-_s.last<BEELD_MS) return;
  const dt=Math.min(.2, (t-(_s.last||t))/1000); _s.last=t;
  try{
    if(!_s.vr || t-_s.maatT>400){ _s.maatT=t; _s.vr=ruimte(); }
    const c=_s.c, d=Math.min(window.devicePixelRatio||1, 2), w=Math.round(c.clientWidth*d), h=Math.round(c.clientHeight*d);
    if(!w || !h) return;
    if(c.width!==w || c.height!==h){ c.width=w; c.height=h; _s.vr=ruimte(); }
    const x=c.getContext('2d'); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h); _s.vlak=[];
    (_s.id==='analoog' ? tekenAnaloog : _s.id==='vermogen' ? tekenVermogen : _s.id==='rust' ? tekenRust : tekenLandschap)(x, _s.vr, dt);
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
  const R=lig ? Math.min(hoog/2, v.w*.25) : Math.min((v.r-v.l)/2, (hoog-170)/2);
  const cx=v.w/2, cy=lig ? top+hoog/2 : top+R+Math.max(0, (hoog-R*2-170)/2);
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
    if(lig){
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

function tekenLandschap(x, v, dt){
  const s=_s, r=_rit, lig=v.w>v.h, weg=_modus==='weg', snel=volg('snel', dt), nu=volg('verbruik', dt, .8);
  const gem=gemiddeld(r), nuV=s.doel.snel>=VERGELIJK_KMH ? nu : null, kant=isN(s.doel.kanteling) && !oud('kanteling') ? volg('kanteling', dt, .5) : 0;
  const h=isN(s.doel.helling) && !oud('helling') ? volg('helling', dt, .5) : null, g=h===null ? null : Math.tan(h*Math.PI/180)*100;
  x.fillStyle=verloop(x, 0, 0, 0, v.h, [[0,'#0b0f2c'],[.45,'#37214e'],[.75,'#9c473f'],[1,'#160b16']]); x.fillRect(0, 0, v.w, v.h);
  const cx=v.w*(lig ? .7 : .76), strook=lig ? 48 : 58, vloer=v.onder-strook, kt=lig ? v.boven(v.l, v.l+200) : v.boven(v.l, v.r);
  // Staand is er veel hoogte; daar blijft het reliëf heuvels en geen naalden.
  const ty=Math.min(vloer-60, Math.max(kt+(lig ? 138 : 190), vloer-v.w*.72)), hz=vloer-ty;
  x.fillStyle=gloed(x, cx, ty+hz*.1, Math.min(v.w, v.h)*.45, [[0,'#ffd9a0'],[.18,'rgba(255,176,102,.75)'],[1,'rgba(255,128,96,0)']]); x.fillRect(0, 0, v.w, v.h);
  // De verre bergen zijn de horizon: ze staan scheef zoals de auto scheef staat.
  x.save(); x.translate(v.w/2, ty+hz*.4); x.rotate(-klem(kant, -15, 15)*Math.PI/180);
  const km=r ? r.km : 0;
  [[.25,'rgba(74,42,82,.65)',.34,1.1],[.6,'#2b1a3a',.2,2.7]].forEach(function(q){
    x.beginPath(); x.moveTo(-v.w, v.h);
    for(let i=-v.w*.7;i<=v.w*.7;i+=6){ const u=i/v.w*2.4+km*q[0]*.5; x.lineTo(i, -hz*q[2]*(.6+.5*Math.sin(u*2.1+q[3])+.3*Math.sin(u*5.3+q[3]*2))+hz*.12); }
    x.lineTo(v.w, v.h); x.closePath(); x.fillStyle=q[1]; x.fill();
  });
  x.restore();
  const pts=r ? r.pts : [], H=hoogtes(pts, _modus);
  // Schaal: op de weg minstens 30 m van laag naar hoog, zodat vlak ook vlak lijkt.
  let lo=Math.min.apply(null, H.length ? H : [0]), hi=Math.max.apply(null, H.length ? H : [0]);
  if(weg){ const d=Math.max(0, 30-(hi-lo))/2; lo-=d; hi+=d; } else { lo=0; hi=Math.max(10, hi); }
  s.lo=isN(s.lo) && s.mod===_modus ? s.lo+(lo-s.lo)*.08 : lo; s.hi=isN(s.hi) && s.mod===_modus ? s.hi+(hi-s.hi)*.08 : hi; s.mod=_modus;
  const y=function(q){ return vloer-hz*.1-klem((q-s.lo)/((s.hi-s.lo)||1), 0, 1.05)*hz*.8; };
  // De stap tussen twee punten schuift mee, zodat de weg stroomt in plaats van springt.
  const n=H.length, toonN=klem(n, 40, MAX_PTS), dx=cx/toonN, schuif=r ? klem(r.buf.m/STAP_M, 0, 1)*dx : 0;
  const eind=n ? H[n-1]+(weg && g!==null ? g/100*r.buf.m : 0) : 0, P=[];
  for(let i=0;i<n;i++) P.push([cx-(n-1-i)*dx-schuif, y(H[i]), kost(pts[i].l, gem)]);
  P.push([cx, y(eind), kost(nuV, gem)]);
  if(P.length===1) P.unshift([0, P[0][1], null]);
  else if(P[0][0]>0) P.unshift([0, P[0][1], null]);
  for(let i=1;i<P.length;i++){
    const a=P[i-1], b=P[i]; if(b[0]<0) continue;
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0]+.7, b[1]); x.lineTo(b[0]+.7, v.h); x.lineTo(a[0], v.h); x.closePath();
    x.fillStyle='rgb('+kostKleur(b[2]).join(',')+')'; x.fill();
  }
  x.beginPath(); P.forEach(function(p){ x.lineTo(p[0], p[1]); }); x.lineTo(cx+1, P[P.length-1][1]); x.lineTo(cx+1, v.h); x.lineTo(P[0][0], v.h); x.closePath();
  x.fillStyle=verloop(x, 0, ty, 0, vloer, [[0,'rgba(8,6,20,0)'],[1,'rgba(8,6,20,.82)']]); x.fill();
  x.fillStyle=verloop(x, 0, vloer-26, 0, vloer+8, [[0,'rgba(10,7,16,0)'],[1,'#0a0710']]); x.fillRect(0, vloer-26, v.w, v.h-vloer+26);
  x.beginPath(); P.forEach(function(p){ x.lineTo(p[0], p[1]); });
  x.lineWidth=3; x.lineJoin='round'; x.lineCap='round'; x.strokeStyle='#fff3e0'; x.shadowBlur=10; x.shadowColor='#ffb066'; x.stroke(); x.shadowBlur=0;
  if(!weg && gem!==null){ x.setLineDash([3, 8]); lijn(x, 0, y(gem), cx-24, y(gem), 1.5, 'rgba(255,255,255,.6)'); x.setLineDash([]); }
  auto(x, cx, P[P.length-1][1], h===null ? 0 : h);
  // De kop: verbruik nu groot, de zin eronder; de snelheid rechts.
  const heeft=isN(nu) || isN(gem);
  T(x, heeft ? nl(nu, 1) : '—', v.l, kt+58, 68, 300, wit('verbruik'), 'left'); T(x, 'l/100 km nu', v.l+2, kt+82, 15, 500, '#e6dcf0', 'left');
  const zin=wegZin(g, nuV, gem), zb=lig ? v.w*.5 : v.r-v.l;
  T(x, zin, v.l+2, kt+108, past(x, zin, 17, 600, zb), 600, kost(nuV, gem)===null ? '#e6dcf0' : kost(nuV, gem)>.1 ? AMBER : '#7cf0c0', 'left');
  const st=v.boven(v.r-110, v.r); T(x, nl(snel), v.r, st+44, 52, 300, wit('snel'), 'right'); T(x, 'km/h', v.r, st+66, 15, 500, '#e6dcf0', 'right');
  vizier(x, v, lig ? v.w-(v.w-cx)/2+14 : v.r-34, lig ? vloer-50 : ty-6, kant);
  // Onderin wat klimmen, vlak en dalen deze rit kosten; zonder helling het gemiddelde.
  const S=weg ? [['Klimmen', bakGem(r, 'op')], ['Vlak', bakGem(r, 'vlak')], ['Dalen', bakGem(r, 'af')], ['Gemiddeld', gem]] : [['Gemiddeld', gem]];
  const br=isN(s.doel.bereik) ? s.doel.bereik : null, K=S.map(function(q){ return [nl(q[1], 1), q[0]]; }); if(br!==null) K.push([nl(br)+' km', 'Bereik']);
  const vak=(v.r-v.l)/Math.max(K.length, weg ? 4 : 2);
  K.forEach(function(q, i){ T(x, q[0], v.l+i*vak, v.onder-20, 22, 500, WIT, 'left'); T(x, q[1], v.l+i*vak, v.onder-2, 13, 500, '#c9bed3', 'left'); });
  uitleg(weg, n, kt+(zin ? 116 : 92));
}
/* Het autootje op de weg, met de neus zoals de auto staat. */
function auto(x, cx, cy, h){
  x.save(); x.translate(cx, cy-1); x.rotate(-klem(h*1.6, -25, 25)*Math.PI/180);
  x.shadowBlur=14; x.shadowColor='#ffd9a0'; x.fillStyle=WIT;
  x.beginPath(); x.moveTo(-17, -5); x.lineTo(-17, -11); x.quadraticCurveTo(-16, -13, -11, -13.5); x.lineTo(-6, -19); x.lineTo(4, -19); x.lineTo(10, -13); x.quadraticCurveTo(17, -12, 17, -8); x.lineTo(17, -5); x.closePath(); x.fill();
  x.shadowBlur=0; x.fillStyle='#2b1a3a'; [-9, 9].forEach(function(q){ x.beginPath(); x.arc(q, -4.5, 4.5, 0, 7); x.fill(); }); x.fillStyle=WIT; [-9, 9].forEach(function(q){ x.beginPath(); x.arc(q, -4.5, 2, 0, 7); x.fill(); });
  x.restore();
}
/* De G-kracht uit Telemetrie, klein: de stip gaat waar je lichaam heen gaat
   (rechtsaf = naar links, #407), de streep is de kanteling. */
function vizier(x, v, cx, cy, kant){
  const s=_s, gx=s.doel.dwars, gy=s.doel.lengte;
  if(!isN(gx) && !isN(gy)) return;
  const r=26, a=oud('dwars') ? .3 : 1, px=cx-klem((gx||0)/.6, -1, 1)*r, py=cy-klem((gy||0)/.6, -1, 1)*r;
  s.spoor.push([px, py]); if(s.spoor.length>30) s.spoor.shift();
  x.globalAlpha=a;
  x.beginPath(); x.arc(cx, cy, r+4, 0, 7); x.fillStyle='rgba(8,5,18,.55)'; x.fill(); boog(x, cx, cy, r, 0, 7, 1.2, 'rgba(255,255,255,.5)');
  const k=-klem(kant, -15, 15)*Math.PI/180; lijn(x, cx-Math.cos(k)*r, cy-Math.sin(k)*r, cx+Math.cos(k)*r, cy+Math.sin(k)*r, 1, 'rgba(255,217,160,.7)');
  x.beginPath(); s.spoor.forEach(function(q){ x.lineTo(q[0], q[1]); }); x.lineWidth=2; x.strokeStyle='rgba(255,217,160,.55)'; x.stroke();
  x.beginPath(); x.arc(px, py, 4.5, 0, 7); x.fillStyle=WIT; x.fill();
  T(x, nl(Math.hypot(gx||0, gy||0), 2)+' g', cx, cy+r+19, 13, 600, WIT);
  x.globalAlpha=1;
}
/* Wat het reliëf is, in woorden, en Nulstellen als er een telefoonsensor is. */
let _uitlegT='';
function uitleg(weg, n, top){
  const p=_s.w.querySelector('.vbl-uitleg'), b=_s.w.querySelector('.vbl-nul'); if(!p || !b) return;
  const kan=!!tele('beschikbaar');
  const t=n<4 ? 'Het landschap groeit vanaf de eerste '+(4*STAP_M)+' meter' : weg ? 'De weg van je laatste kilometers' : kan ? 'Reliëf is je verbruik. Telefoon vast in de houder? Tik op Nulstellen voor de echte weg.' : 'Reliëf is je verbruik';
  if(t!==_uitlegT || p.textContent!==t){ p.textContent=t; _uitlegT=t; }
  if(b.hidden===kan) b.hidden=!kan;
  const bak=_s.w.querySelector('.vbl-voet'), o=Math.round(top)+'px';
  if(bak.style.top!==o) bak.style.top=o;
  const l=_s.vr.l+'px'; if(bak.style.left!==l) bak.style.left=l;
}

window.PLVisBeeld = { leegRit:leegRit, ritStap:ritStap, gemiddeld:gemiddeld, bakGem:bakGem, reliefModus:reliefModus, hoogtes:hoogtes, kost:kost,
  kostKleur:kostKleur, wegZin:wegZin, kwSchaal:kwSchaal, rolStand:rolStand, rustZin:rustZin, zonHoogte:zonHoogte, isDag:isDag, ringHoek:ringHoek, STAP_M:STAP_M, MAX_PTS:MAX_PTS, HELT:HELT,
  voed:voed, wek:wek, zet:zet, energie:energie,
  stats:function(){ return { actief:!!_s, id:_s && _s.id, vlak:_s ? _s.vlak.slice() : [], modus:_modus, rit:_rit, fout:!!(_s && _s.fout) }; },
  _zetKlok:function(t){ _klok=t; },
  _zetRit:function(r, m){ _rit=r; _modus=m || reliefModus(r ? r.pts : [], 'verbruik'); } };
if(window.PLRust) PLRust.meet(1000, voed, 'ritlandschap'); else if(typeof setInterval==='function' && typeof document!=='undefined') setInterval(voed, 1000);
})();
