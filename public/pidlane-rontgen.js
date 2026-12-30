// ══════════════════════════════════════════════════════════════════
// pidlane-rontgen.js — PLRontgen: je eigen motor, van binnen (30-12-2026)
// ──────────────────────────────────────────────────────────────────
// Het 3D-beeld onder de weergave Röntgen van Slim visueel. De getallen en de
// zinnen tekent PLVisBeeld eroverheen (tekenRontgen()); hier staat de motor.
//
// WAT GEMETEN IS EN WAT NIET. Gemeten: het toerental (de krukas draait er
// evenredig mee, VERTRAAGD keer trager, anders zie je alleen een waas), de
// belasting (hoe fel de verbranding is), brandstof nul (geen verbranding),
// koelwater en olie (hun kleur) en een foutcode per cilinder (die kleurt rood).
// Sinds 30-12-2026 ook de inlaatdruk (hoe vol de verzamelbuis oplicht), de
// brandstofdruk (de rail), de katalysator (gloeit met zijn temperatuur) en de
// twee lambdasondes (blauw = arm, oranje = rijk). Zonder meting blijven ze dof.
// Getekend naar het aantal cilinders dat de app kent; onbekend = vier, en
// `bekend` is dan false zodat het erbij staat. NIET gemeten: de stand van de
// krukas en welke cilinder nu ontsteekt. De volgorde is de gangbare voor zo'n
// motor. Dit is dus een tekening van een motor, geen scan.
//
// Puur en getoetst in test-rontgen.js: motorbouw(), fase(), zuigerHoogte(),
// kleplift(), vuur(), spuit(), toestand(), warmteKleur(), katGloei(), mengsel(),
// brandstofBar(), foutCilinders().
// Geen bus-I/O. Laadt vóór pidlane-visbeeld.js.
// ══════════════════════════════════════════════════════════════════
(function(){
'use strict';

const VERTRAAGD = 40;
const RK = .4, STANG = 1.35;                 // krukradius en drijfstang, in cilinderafstanden
const KOUD = 60, HEET = 110, STIL = 300;     // °C, °C, tpm
const INTRO_S = 2.4;
function isN(v){ return typeof v==='number' && isFinite(v); }
function klem(v, a, b){ return Math.max(a, Math.min(b, v)); }

// ── DE MOTOR (puur) ───────────────────────────────────────────────
const LIJN = { 1:[1], 2:[1,2], 3:[1,3,2], 4:[1,3,4,2], 5:[1,2,4,5,3], 6:[1,5,3,6,2,4] };
const VEE = { 4:[1,3,2,4], 6:[1,2,3,4,5,6], 8:[1,8,4,3,6,5,7,2], 10:[1,10,9,4,3,6,5,8,7,2], 12:[1,12,5,8,3,10,6,7,2,11,4,9] };
const BOXER = { 4:[1,3,2,4], 6:[1,6,2,4,3,5] };
/* Hoe de motor eruitziet. `tekst` = de motornaam van het voertuig, `n` = het
   aantal cilinders (0 = onbekend). Een V of boxer alleen als de naam, het merk
   of het aantal dat zegt; zes op een rij is anders de aanname. */
function motorbouw(tekst, n, merk){
  const t=String(tekst||''), m=String(merk||'').toLowerCase();
  const v=t.match(/(?:^|[^a-z0-9])(v|w|b|h|r|i|l)[ -]?(3|4|5|6|8|10|12)(?![\d.,])/i);
  const uit=v ? Number(v[2]) : 0;
  let aantal=isN(n) && n>0 ? n : uit;
  const bekend=aantal>=1 && aantal<=12 && (aantal<=6 || !!VEE[aantal]);
  if(!bekend) aantal=4;
  const letter=v && uit===aantal ? v[1].toLowerCase() : '';
  let vorm='lijn';
  if(aantal>6 || /^[vw]$/.test(letter) || /\bv-?shaped\b/i.test(t)) vorm='v';
  else if((aantal===4 || aantal===6) && (/^[bh]$/.test(letter) || /boxer|horizontally opposed|\bflat\b/i.test(t) || m==='subaru')) vorm='boxer';
  if(vorm!=='lijn' && aantal%2) vorm='lijn';
  const orde=(vorm==='v' ? VEE : vorm==='boxer' ? BOXER : LIJN)[aantal] || Array.from({ length:aantal }, function(_, i){ return i+1; });
  const half=vorm==='boxer' ? Math.PI/2 : vorm==='v' ? (aantal===6 || aantal===12 ? Math.PI/6 : Math.PI/4) : 0;
  const rijen=vorm==='lijn' ? aantal : aantal/2, stap=vorm==='lijn' ? 1 : 1.12, cil=[];
  for(let i=0;i<aantal;i++){
    const rij=vorm==='lijn' ? i : i>>1, z=vorm==='lijn' ? 0 : (i%2 ? 1 : -1);
    cil.push({ nr:i+1, x:(rij-(rijen-1)/2)*stap+z*.2, bank:z*half, vuur:orde.indexOf(i+1)*720/aantal });
  }
  return { n:aantal, bekend:bekend, vorm:vorm, half:half, lang:(rijen-1)*stap+(vorm==='lijn' ? 0 : .4), cil:cil };
}
/* De stand van een cilinder in zijn kringloop van 720°: 0 = de ontsteking. */
function fase(theta, vuurhoek){ return (((theta-vuurhoek)%720)+720)%720; }
/* Zuigerpen boven de krukas, uit krukradius en drijfstang. */
function zuigerHoogte(f){ const a=f*Math.PI/180, s=RK*Math.sin(a); return RK*Math.cos(a)+Math.sqrt(STANG*STANG-s*s); }
const IN = [350, 590], UIT = [130, 370];     // inlaat- en uitlaatklep open
function kleplift(f, k){ if(f<k[0] || f>k[1]) return 0; const s=Math.sin((f-k[0])/(k[1]-k[0])*Math.PI); return s*s; }
/* Hoe fel het brandt: vlak na de ontsteking het felst, uit als de uitlaat opengaat. */
function vuur(f, kracht){ return f>150 || !(kracht>0) ? 0 : kracht*Math.min(1, f/9)*Math.exp(-f/48); }

/* De verstuiver spuit tijdens de inlaatslag; zonder verbranding spuit hij niet. */
function spuit(f, kracht){ return f<370 || f>480 || !(kracht>0) ? 0 : Math.pow(Math.sin((f-370)/110*Math.PI), 2); }
/* Hoe de katalysator gloeit, 0–1: onder 300 °C werkt hij nog niet, vanaf 900 is het te veel. */
const KAT_WERKT = 300, KAT_HEET = 900;
function katGloei(t){ return isN(t) ? klem((t-KAT_WERKT)/(KAT_HEET-KAT_WERKT), 0, 1) : 0; }
/* Wat een lambdasonde zegt. Een smalbandsonde geeft volt (hoog = rijk), een
   breedband lambda (laag = rijk). null = niet gemeten. */
function mengsel(volt, lambda){
  if(isN(volt)) return volt>.45 ? 'rijk' : 'arm';
  if(isN(lambda) && lambda>0) return lambda<.99 ? 'rijk' : lambda>1.01 ? 'arm' : 'goed';
  return null;
}
/* Brandstofdruk komt in kPa; een rail met directe inspuiting haalt er duizenden van. */
function brandstofBar(kpa){ if(!isN(kpa) || kpa<0) return null; const b=kpa/100; return b<10 ? Math.round(b*10)/10 : Math.round(b); }

// ── CILINDERS UITZETTEN (puur) ────────────────────────────────────
// Een auto geeft via standaard-OBD niet door of een cilinder uit staat. Dit is
// dus een schatting uit belasting, toeren en koelwater, en zo staat het er ook.
/* Welke cilinders zo'n motor uitzet: om en om in de ontstekingsvolgorde, zodat de
   rest gelijk verdeeld blijft lopen. Drie cilinders: nummer 1 (Ford). Mazda zet op
   een viercilinder juist de buitenste uit. */
function uitzetbaar(b, merk){
  if(!b.bekend || b.n<3 || b.n===5) return [];
  if(b.n===3) return [1];
  const rij=b.cil.slice().sort(function(p, q){ return p.vuur-q.vuur; }).map(function(c){ return c.nr; });
  const eerste=b.n===4 && !/mazda/i.test(String(merk||'')) ? 1 : 0;
  return rij.filter(function(_, i){ return i%2===eerste; }).sort(function(p, q){ return p-q; });
}
/* Bestaat dit blok met cilinderuitschakeling? Alleen voor de hint in het profiel;
   het RDW zegt het niet en niet elke uitvoering heeft het. */
function uitzetKandidaat(v){
  v=v||{}; const m=String(v.merk||'').toLowerCase(), t=String(v.motor||''), j=Number(v.bouwjaar)||0, l=t.match(/(\d)[.,](\d)\s*l/i);
  if(/diesel|elektrisch/i.test(String(v.brandstof||''))) return false;
  const cc=Number(v.cilinderinhoud) || (l ? Number(l[1]+l[2])*100 : 0), rond=function(q){ return Math.round(cc/100)===q; };
  if(/ford/.test(m)) return rond(10) && j>=2018;
  if(/volkswagen|audi|seat|skoda|škoda|cupra/.test(m)) return rond(14) && j>=2012 || rond(15) && j>=2017;
  return /mazda/.test(m) && rond(25) && j>=2018;
}
const RUST_S = 1.5;
/* Rijdt hij zo rustig dat hij cilinders kan uitzetten? `nu` = het staat al aan: de
   grens ligt dan ruimer, anders knippert hij. Zonder belasting of koelwater: nee. */
function rustig(d, nu){
  if(!isN(d.toeren) || !isN(d.last) || !isN(d.koel) || !isN(d.snel)) return false;
  if(isN(d.verbruik) && d.verbruik<.3) return false;   // dan gaat er nergens brandstof in
  const s=nu ? 1 : 0;
  return d.koel>=70 && d.koel<HEET && d.snel>=30-5*s && d.toeren>=1400-100*s && d.toeren<=4000+200*s && d.last>=8-3*s && d.last<=38+8*s;
}

/* Wat de motor doet en wat dat waard is om te zeggen. d = { toeren, snel, last,
   koel, verbruik, kat } (null = niet gemeten), x = { elektrisch, fout:[nr], heet, uit:[nr], n }.
   brandt = 0–1. Een brandstofauto met de motor aan en verbruik nul wint niets
   terug, maar verbruikt ook niets: dan gaat het vuur echt uit. */
function toestand(d, x){
  x=x||{};
  const draait=isN(d.toeren) && d.toeren>=STIL;
  const gratis=draait && isN(d.verbruik) && d.verbruik<.3 && d.snel>10;
  const brandt=draait && !gratis ? .35+.65*klem((isN(d.last) ? d.last : 30)/100, 0, 1) : 0;
  const zeg=function(t, soort){ return { draait:draait, gratis:gratis, brandt:brandt, zin:t, soort:soort }; };
  if(isN(d.koel) && (d.koel>=HEET || x.heet)) return zeg('Koelwater te warm', 'rood');
  if(x.fout && x.fout.length) return zeg('Foutcode op cilinder '+x.fout.join(' en '), 'rood');
  if(!isN(d.toeren)) return zeg('Toerental niet gemeten', '');
  if(!draait) return zeg(x.elektrisch && d.snel>0 ? 'Je rijdt elektrisch' : 'Motor staat stil', x.elektrisch && d.snel>0 ? 'groen' : '');
  if(isN(d.kat) && d.kat>=KAT_HEET) return zeg('Katalysator te heet', 'rood');
  if(gratis) return zeg('Geen brandstof, je rolt gratis', 'groen');
  if(isN(d.koel) && d.koel<KOUD) return zeg('Motor nog koud', 'oranje');
  if(x.uit && x.uit.length) return zeg('Rijdt waarschijnlijk op '+(x.n-x.uit.length)+' cilinders', 'groen');
  if(isN(d.last) && d.last>=80) return zeg('Volle belasting', 'oranje');
  return zeg('', '');
}
/* Cilinders met een opgeslagen code voor overslaan (P030x) of de injector (P020x). */
function foutCilinders(codes, n){
  const r=[];
  (codes||[]).forEach(function(c){
    const m=String(c && c.code || c || '').toUpperCase().match(/^P0[23](0[1-9]|1[0-2])$/), k=m ? Number(m[1]) : 0;
    if(k && k<=n && r.indexOf(k)<0) r.push(k);
  });
  return r.sort(function(a, b){ return a-b; });
}
const WARMTE = [[0,[50,110,255]],[60,[0,190,255]],[85,[0,225,205]],[104,[60,225,170]],[112,[255,150,40]],[125,[255,50,40]]];
function warmteKleur(t){
  if(!isN(t)) return [90,120,150];
  if(t<=WARMTE[0][0]) return WARMTE[0][1].slice();
  for(let i=1;i<WARMTE.length;i++) if(t<=WARMTE[i][0]){
    const a=WARMTE[i-1], b=WARMTE[i], u=(t-a[0])/(b[0]-a[0]);
    return a[1].map(function(q, j){ return Math.round(q+(b[1][j]-q)*u); });
  }
  return WARMTE[WARMTE.length-1][1].slice();
}

// ── MATRICES (kolom voor kolom, zoals WebGL ze wil) ───────────────
function maal(a, b){ const r=new Float32Array(16); for(let i=0;i<4;i++) for(let j=0;j<4;j++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+j]*b[i*4+k]; r[i*4+j]=s; } return r; }
function schuif(x, y, z){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); }
function schaal(x, y, z){ return new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]); }
function draaiX(a){ const c=Math.cos(a), s=Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); }
function keten(){ let m=arguments[0]; for(let i=1;i<arguments.length;i++) m=maal(m, arguments[i]); return m; }
function punt(m, p){ const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; return [0,1,2].map(function(i){ return (m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i])/w; }).concat(w); }
/* De camera: kijkt vanaf hoek yaw/pitch op afstand `d` naar `doel`; `sx, sy`
   verschuift het beeld (−1…1) zonder het perspectief te veranderen. */
function camera(yaw, pitch, d, doel, asp, sx, sy, zoom){
  const cp=Math.cos(pitch), f=[Math.sin(yaw)*cp, Math.sin(pitch), Math.cos(yaw)*cp];   // van doel naar oog
  const oog=doel.map(function(q, i){ return q+f[i]*d; }), r=[Math.cos(yaw), 0, -Math.sin(yaw)];
  const u=[f[1]*r[2]-f[2]*r[1], f[2]*r[0]-f[0]*r[2], f[0]*r[1]-f[1]*r[0]];
  const dot=function(a, b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; };
  const V=new Float32Array([r[0],u[0],f[0],0, r[1],u[1],f[1],0, r[2],u[2],f[2],0, -dot(r, oog),-dot(u, oog),-dot(f, oog),1]);
  const n=1, v=80, k=zoom || 3.2;
  const P=new Float32Array([k/asp,0,0,0, 0,k,0,0, -sx,-sy,-(v+n)/(v-n),-1, 0,0,-2*v*n/(v-n),0]);
  return { VP:maal(P, V), oog:oog, r:r, u:u };
}

// ── VORMEN: [x,y,z, nx,ny,nz, a] per punt, `a` = hoe ver langs een buis ──
function Vorm(){ this.d=[]; }
Vorm.prototype.drie=function(a, b, c){ const d=this.d; [a, b, c].forEach(function(p){ for(let i=0;i<7;i++) d.push(p[i]||0); }); return this; };
Vorm.prototype.vier=function(a, b, c, d){ return this.drie(a, b, c).drie(a, c, d); };
Vorm.prototype.bij=function(v, m){
  for(let i=0;i<v.d.length;i+=7){
    const q=v.d, p=[q[i],q[i+1],q[i+2]], n=[q[i+3],q[i+4],q[i+5]];
    for(let j=0;j<3;j++) this.d.push(m[j]*p[0]+m[4+j]*p[1]+m[8+j]*p[2]+m[12+j]);
    for(let j=0;j<3;j++) this.d.push(m[j]*n[0]+m[4+j]*n[1]+m[8+j]*n[2]);
    this.d.push(q[i+6]);
  }
  return this;
};
/* Een gedraaid deel om de y-as, uit een profiel van [straal, hoogte]. */
function draaibank(prof, seg){
  const v=new Vorm();
  for(let i=1;i<prof.length;i++){
    const a=prof[i-1], b=prof[i], dr=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dr, dy)||1, nr=dy/l, ny=-dr/l;
    for(let k=0;k<seg;k++){
      const p=function(q, h){ const c=Math.cos(h), s=Math.sin(h); return [q[0]*c, q[1], q[0]*s, nr*c, ny, nr*s]; };
      const h0=k/seg*Math.PI*2, h1=(k+1)/seg*Math.PI*2;
      v.vier(p(a, h0), p(b, h0), p(b, h1), p(a, h1));
    }
  }
  return v;
}
/* Een omtrek [[z,y]…] uitgetrokken langs de krukas (x), van x0 tot x1. */
function plaat(om, x0, x1, dicht){
  const v=new Vorm(), n=om.length, N=[];
  for(let i=0;i<n;i++){ const a=om[i], b=om[(i+1)%n], l=Math.hypot(b[0]-a[0], b[1]-a[1])||1; N.push([(b[1]-a[1])/l, -(b[0]-a[0])/l]); }
  const zacht=function(i, j){ const a=N[i], b=N[j]; if(a[0]*b[0]+a[1]*b[1]<.7) return a; const l=Math.hypot(a[0]+b[0], a[1]+b[1]); return [(a[0]+b[0])/l, (a[1]+b[1])/l]; };
  for(let i=0;i<n;i++){
    const j=(i+1)%n, a=om[i], b=om[j], na=zacht(i, (i+n-1)%n), nb=zacht(i, j);
    v.vier([x0,a[1],a[0],0,na[1],na[0]], [x1,a[1],a[0],0,na[1],na[0]], [x1,b[1],b[0],0,nb[1],nb[0]], [x0,b[1],b[0],0,nb[1],nb[0]]);
    if(dicht!==false){ const mz=om.reduce(function(s, q){ return s+q[0]; }, 0)/n, my=om.reduce(function(s, q){ return s+q[1]; }, 0)/n;
      v.drie([x0,my,mz,-1,0,0], [x0,a[1],a[0],-1,0,0], [x0,b[1],b[0],-1,0,0]).drie([x1,my,mz,1,0,0], [x1,a[1],a[0],1,0,0], [x1,b[1],b[0],1,0,0]); }
  }
  return v;
}
function rond(cz, cy, r, seg, a0, a1){ const o=[]; a0=a0||0; a1=a1===undefined ? Math.PI*2*(1-1/seg) : a1; for(let i=0;i<seg;i++){ const h=a0+(a1-a0)*i/(seg-1); o.push([cz+Math.cos(h)*r, cy+Math.sin(h)*r]); } return o; }
function doos(b, y0, y1, r){                 // afgeronde rechthoek van halve breedte b
  const h=Math.PI/2;
  return [].concat(rond(b-r, y0+r, r, 7, -h, 0), rond(b-r, y1-r, r, 7, 0, h), rond(-b+r, y1-r, r, 7, h, 2*h), rond(-b+r, y0+r, r, 7, 2*h, 3*h));
}
/* Een buis langs punten in de ruimte. */
function buis(pad, r, seg){
  const v=new Vorm(), ringen=[];
  let op=[1,0,0];
  pad.forEach(function(p, i){
    const a=pad[Math.max(0, i-1)], b=pad[Math.min(pad.length-1, i+1)], t=[b[0]-a[0], b[1]-a[1], b[2]-a[2]], l=Math.hypot(t[0], t[1], t[2])||1;
    const T=t.map(function(q){ return q/l; });
    let s=[T[1]*op[2]-T[2]*op[1], T[2]*op[0]-T[0]*op[2], T[0]*op[1]-T[1]*op[0]]; let sl=Math.hypot(s[0], s[1], s[2]);
    if(sl<.05){ s=[0,T[2],-T[1]]; sl=Math.hypot(s[0], s[1], s[2])||1; }
    s=s.map(function(q){ return q/sl; });
    op=[s[1]*T[2]-s[2]*T[1], s[2]*T[0]-s[0]*T[2], s[0]*T[1]-s[1]*T[0]];
    const ring=[]; for(let k=0;k<=seg;k++){ const h=k/seg*Math.PI*2, c=Math.cos(h), q=Math.sin(h), n=[0,1,2].map(function(j){ return s[j]*c+op[j]*q; }); ring.push([p[0]+n[0]*r, p[1]+n[1]*r, p[2]+n[2]*r, n[0], n[1], n[2], i/(pad.length-1)]); }
    ringen.push(ring);
  });
  for(let i=1;i<ringen.length;i++) for(let k=0;k<seg;k++) v.vier(ringen[i-1][k], ringen[i][k], ringen[i][k+1], ringen[i-1][k+1]);
  return v;
}
function bocht(a, b, c, d, n){ const r=[]; for(let i=0;i<=n;i++){ const t=i/n, u=1-t; r.push([0,1,2].map(function(j){ return u*u*u*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*d[j]; })); } return r; }
function tandwiel(r, t, x0, x1){ const o=[]; for(let i=0;i<t*4;i++){ const h=i/(t*4)*Math.PI*2, q=i%4<2 ? r : r*.93; o.push([Math.cos(h)*q, Math.sin(h)*q]); } return plaat(o, x0, x1); }

const KY = 2.95, KZ = .22, KX = .17;         // nokkenas en kleppen in het cilinderassenstelsel
function vormen(b){
  const F={}, langs=function(x, y, z){ return schuif(x, y, z); }, twee=function(v){ return new Vorm().bij(v, langs(-KX,0,0)).bij(v, langs(KX,0,0)); };
  F.zuiger=draaibank([[0,.05],[.36,.05],[.36,-.2],[.405,-.2],[.41,.09],[.385,.09],[.385,.115],[.41,.115],[.41,.165],[.385,.165],[.385,.19],[.41,.19],[.41,.235],[.385,.235],[.385,.26],[.41,.26],[.41,.29],[.39,.31],[.3,.31],[.24,.27],[0,.27]], 36);
  F.stang=new Vorm().bij(plaat(rond(0, 0, .13, 20), -.1, .1), langs(0,0,0)).bij(plaat(rond(0, -STANG, .21, 26), -.1, .1), langs(0,0,0))
    .bij(plaat([[-.075,-.1],[-.11,-STANG+.16],[-.05,-STANG+.16],[-.03,-.1]], -.075, .075), langs(0,0,0)).bij(plaat([[.03,-.1],[.05,-STANG+.16],[.11,-STANG+.16],[.075,-.1]], -.075, .075), langs(0,0,0))
    .bij(plaat([[-.06,-.1],[-.09,-STANG+.16],[.09,-STANG+.16],[.06,-.1]], -.025, .025), langs(0,0,0));
  const wang=[].concat(rond(0, RK, .19, 9, .15, Math.PI-.15), rond(0, 0, .56, 15, Math.PI*1.08, Math.PI*1.92));
  F.kruk=new Vorm().bij(plaat(rond(0, RK, .15, 20), -.16, .16), langs(0,0,0)).bij(plaat(wang, .14, .25), langs(0,0,0)).bij(plaat(wang, -.25, -.14), langs(0,0,0)).bij(plaat(rond(0, 0, .16, 20), .25, .5), langs(0,0,0)).bij(plaat(rond(0, 0, .16, 20), -.5, -.25), langs(0,0,0));
  F.klep=twee(draaibank([[0,2.17],[.13,2.17],[.14,2.2],[.05,2.26],[.026,2.34],[.026,2.8],[.05,2.8],[.05,2.84],[0,2.84]], 14));
  const veer=[]; for(let i=0;i<=54;i++){ const h=i/54*Math.PI*2*4.5; veer.push([Math.cos(h)*.078, i/54, Math.sin(h)*.078]); }
  F.veer=twee(buis(veer, .014, 4));
  const ei=[].concat(rond(0, 0, .1, 13, 0, Math.PI), rond(0, -.12, .062, 9, Math.PI, Math.PI*2));
  F.nok=twee(plaat(ei, -.06, .06));
  F.bougie=draaibank([[0,2.13],[.018,2.13],[.018,2.2],[.055,2.2],[.055,2.36],[.09,2.38],[.09,2.46],[.045,2.48],[.04,2.86],[0,2.86]], 14);
  F.as=plaat(rond(0, 0, .055, 14), -b.lang/2-1, b.lang/2+.55);
  F.mantel=draaibank([[.47,1.0],[.47,2.12]], 40).bij(draaibank([[.43,2.12],[.43,1.0]], 40), langs(0,0,0));
  const x0=-b.lang/2-.62, x1=b.lang/2+.62;
  F.blok=plaat(doos(.66, .82, 2.14, .16), x0, x1).bij(plaat(doos(.6, 2.16, 2.72, .1), x0, x1), langs(0,0,0));
  F.deksel=plaat(doos(.56, 2.74, 3.26, .24), x0, x1);
  F.carter=plaat(b.vorm==='boxer' ? doos(.86, -1.12, .92, .3) : [].concat(rond(.55, -.62, .5, 9, -Math.PI/2, 0), [[1.0,.1]], rond(.72, .5, .3, 7, 0, Math.PI/2), rond(-.72, .5, .3, 7, Math.PI/2, Math.PI), [[-1.0,.1]], rond(-.55, -.62, .5, 9, Math.PI, Math.PI*1.5)), x0, x1);
  F.olie=plaat(doos(.92, -1.06, -.72, .14), x0+.06, x1-.06);
  // Vliegwiel achter, poelie en distributie voor.
  F.wiel=tandwiel(.86, 60, x1+.06, x1+.2).bij(plaat(rond(0, 0, .5, 30), x1+.2, x1+.27), langs(0,0,0));
  for(let i=0;i<6;i++){ const h=i/6*Math.PI*2; F.wiel.bij(plaat(rond(Math.cos(h)*.34, Math.sin(h)*.34, .06, 10), x1+.27, x1+.33), langs(0,0,0)).bij(plaat(rond(Math.cos(h)*.66, Math.sin(h)*.66, .085, 12), x1+.2, x1+.235), langs(0,0,0)); }
  const vx=-b.lang/2-.86;
  F.poelie=tandwiel(.2, 18, vx-.06, vx+.06).bij(plaat(rond(0, 0, .42, 30), vx-.3, vx-.16), langs(0,0,0)).bij(plaat(rond(0, 0, .15, 16), vx-.34, x0+.2), langs(0,0,0));
  for(let i=0;i<4;i++){ const h=i/4*Math.PI*2; F.poelie.bij(plaat(rond(Math.cos(h)*.27, Math.sin(h)*.27, .05, 8), vx-.34, vx-.3), langs(0,0,0)); }
  F.nokwiel=tandwiel(.21, 36, vx-.05, vx+.05).bij(plaat(rond(.12, 0, .035, 8), vx-.09, vx-.05), langs(0,0,0)).bij(plaat(rond(-.12, 0, .035, 8), vx-.09, vx-.05), langs(0,0,0));
  const kt=[]; const q=function(z, y, r, a, e){ for(let i=0;i<=10;i++){ const h=a+(e-a)*i/10; kt.push([vx, y+Math.sin(h)*r, z+Math.cos(h)*r]); } };
  q(0, 0, .23, -Math.PI*.98, -.02*Math.PI); q(KZ, KY, .24, -.02*Math.PI, Math.PI*.5); q(-KZ, KY, .24, Math.PI*.5, Math.PI*1.02); kt.push([vx, 0, -.23]);
  const net=[]; for(let i=1;i<kt.length;i++) for(let j=0;j<4;j++) net.push([0,1,2].map(function(k){ return kt[i-1][k]+(kt[i][k]-kt[i-1][k])*j/4; })); net.push(kt[kt.length-1]);
  F.ketting=buis(net, .035, 6);
  // Inlaat aan z>0, uitlaat aan z<0; de tekenaar spiegelt per bank.
  F.inlaat=buis(bocht([0,3.0,1.75],[0,3.1,1.1],[0,2.6,.75],[0,2.3,.26], 26), .12, 14);
  F.uitlaat=buis(bocht([0,2.3,-.26],[0,2.55,-.8],[0,2.3,-1.25],[0,1.5,-1.3], 26), .11, 14);
  F.balk=plaat(rond(1.9, 3.0, .24, 22), -b.lang/2-.45, b.lang/2+.45).bij(plaat(rond(-1.3, 1.36, .16, 22), -b.lang/2-.4, b.lang/2+.4), langs(0,0,0));
  // De brandstofrail boven de inlaat, met per cilinder een verstuiver.
  F.rail=plaat(rond(1.0, 3.42, .085, 14), -b.lang/2-.5, b.lang/2+.35);
  F.spuit=buis([[0,3.4,.98],[0,3.05,.84],[0,2.62,.66]], .045, 8);
  // De uitlaat: pijp, sonde, katalysator, sonde, pijp. In zijn eigen assenstelsel
  // langs x; `a` loopt mee met het gas.
  const lig=new Float32Array([0,-1,0,0, 1,0,0,0, 0,0,1,0, 0,0,0,1]), gas=function(prof){ const v=new Vorm().bij(draaibank(prof, 26), lig); for(let i=0;i<v.d.length;i+=7) v.d[i+6]=v.d[i]/UL; return v; };
  F.pijpV=gas([[.17,0],[.17,.72],[.3,.86],[.5,1.0]]);
  F.pijpN=gas([[.5,2.1],[.3,2.24],[.17,2.38],[.17,UL-.02],[.2,UL]]);
  F.kat=gas([[.5,1.0],[.52,1.03],[.52,2.07],[.5,2.1]]);
  F.raat=new Vorm();
  for(let i=-4;i<=4;i++) for(let j=-4;j<=4;j++){ const z=(i+j/2)*.115, y=j*.1; if(Math.hypot(z, y)<.44) F.raat.bij(plaat(rond(z, y, .05, 7), 1.07, 2.03, false), langs(0,0,0)); }
  const sonde=draaibank([[0,.08],[.045,.08],[.045,.17],[.11,.17],[.11,.29],[.07,.31],[.07,.5],[.035,.52],[.035,.66],[0,.66]], 12);
  F.sonde=new Vorm().bij(sonde, langs(SONDE[0],0,0)).bij(sonde, langs(SONDE[1],0,0));
  [false, true].forEach(function(l){ const e=uitlaatEind(b), u=uitlaatPlek(b, l), z=l ? -1 : 1; F[l ? 'knieL' : 'knieS']=buis(bocht(e, [e[0]+(l ? .8 : 1.5),e[1],e[2]], [u.x+z*(l ? .9 : 1.3),u.y,u.z], [u.x,u.y,u.z], 26), .15, 14); });
  return F;
}
const UL = 3.3, SONDE = [.4, 2.75];          // lengte van de uitlaat, en waar de sondes zitten
/* Waar de verzamelbuis van de voorste rij eindigt. */
function uitlaatEind(b){ const h=b.half, z=h>0 ? 1.3 : -1.3; return [b.lang/2+.35, 1.36*Math.cos(h)-z*Math.sin(h), 1.36*Math.sin(h)+z*Math.cos(h)]; }
/* Liggend loopt de uitlaat rechts van het blok door, staand eronder terug naar links. */
function uitlaatPlek(b, lig){ const x1=b.lang/2+.62; return lig ? { x:x1+.75, y:.05, z:.35, r:1 } : { x:Math.max(x1, UL/2), y:-1.95, z:.35, r:-1 }; }

// ── WEBGL ─────────────────────────────────────────────────────────
const VS = 'attribute vec3 p;attribute vec3 n;attribute float a;uniform mat4 VP,M;varying vec3 W,N;varying float A;'+
  'void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;A=a;gl_Position=VP*w;}';
const FS_METAAL = 'precision highp float;varying vec3 W,N;varying float A;uniform vec3 E,K,G,FP;uniform float F,S,Z,L;'+
  'void main(){vec3 v=normalize(E-W),n=normalize(N);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);'+
  // Twee lichtbakken en een horizon: zo leest gepolijst staal.
  'float a=smoothstep(.35,.75,r.y)*(1.-smoothstep(.75,.98,r.y)),b=smoothstep(.55,.9,r.x*.75+r.z*.5),c=smoothstep(-.35,.25,r.y);'+
  'float f=pow(1.-max(dot(n,v),0.),3.);'+
  'vec3 k=K*(.15+.22*max(n.y,0.)+.14*c+.16*max(dot(n,v),0.))+K*vec3(.80,.92,1.)*a*.72*G.x+K*vec3(1.,.90,.78)*b*.46*G.x+vec3(.10,.55,.85)*f*.75;'+
  'vec3 d=FP-W;float q=dot(d,d);k+=vec3(1.,.42,.10)*F*(1.6/(1.+q*9.))*(.35+.65*max(dot(n,normalize(d+1e-4)),0.));'+
  'k+=vec3(1.,.08,.05)*S*(.16+f*.8);float s=W.y;if(L>.5){float m=clamp((s-Z+2.6)/2.6,0.,1.);k*=.26*m*m*m;}'+
  'gl_FragColor=vec4(k,1.);}';
// Glas: alleen de randen lichten op. T = hoe snel er iets door een buis stroomt.
const FS_GLAS = 'precision highp float;varying vec3 W,N;varying float A;uniform vec3 E,K,G,FP;uniform float F,T,B;'+
  'void main(){vec3 v=normalize(E-W),n=normalize(N);float f=1.-abs(dot(n,v));f=pow(f,G.y);'+
  'vec3 k=K*(f*G.x+G.z);if(B>0.){float s=fract(A*2.6-T);float p=smoothstep(.0,.55,s)*(1.-smoothstep(.55,1.,s));k+=K*p*p*B*(.35+.65*(1.-f));}'+
  'vec3 d=FP-W;k+=vec3(1.,.45,.12)*F*f/(1.+dot(d,d)*4.);gl_FragColor=vec4(k,1.);}';
const VS_VLAM = 'attribute vec2 p;uniform mat4 VP;uniform vec3 C,R,U;uniform vec2 M;varying vec2 q;void main(){q=p;gl_Position=VP*vec4(C+R*p.x*M.x+U*p.y*M.y,1.);}';
const FS_VLAM = 'precision highp float;varying vec2 q;uniform float I,T,H;uniform vec3 K;'+
  'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}'+
  'float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
  'void main(){float r=length(q);if(r>1.)discard;float g=1.-r;if(H>.5){gl_FragColor=vec4(K*g*g*g*I,1.);return;}'+
  'float n=z(q*3.+T*2.)*.6+z(q*7.-T*3.)*.4;float c=smoothstep(.05,.9,g*1.35-n*.45);'+
  'gl_FragColor=vec4((vec3(1.,.30,.05)*c+vec3(1.,.62,.22)*c*c+vec3(.9,.9,1.)*pow(c,6.))*I,1.);}';
const VS_VOL = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,.9999,1.);}';
const FS_GROND = 'precision highp float;varying vec2 u;uniform vec2 C;uniform vec3 K;uniform float Q,H;'+
  'void main(){vec2 d=(u-C)*vec2(Q,1.);float r=length(d*vec2(.8,1.));vec3 k=vec3(.010,.016,.028)+K*.17*exp(-r*r*7.);'+
  'float v=(H-u.y);k+=K*.15*exp(-pow(abs(d.x)*1.6,2.))*exp(-max(v,0.)*6.)*smoothstep(-.10,.05,v);'+
  'k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.;gl_FragColor=vec4(k,1.);}';
const FS_VEEG = 'precision mediump float;varying vec2 u;uniform sampler2D X;uniform vec2 D;uniform float S;'+
  'vec3 g(vec2 o){vec3 c=texture2D(X,u+o).rgb;return S>0.?max(c-S,0.)*1.5:c;}'+
  'void main(){vec3 k=g(vec2(0.))*.2;for(int i=1;i<5;i++){float w=i==1?.17:i==2?.12:i==3?.07:.04;vec2 o=D*float(i)*1.4;k+=(g(o)+g(-o))*w;}gl_FragColor=vec4(k,1.);}';
const FS_KOPIE = 'precision mediump float;varying vec2 u;uniform sampler2D X;uniform float I;void main(){gl_FragColor=vec4(texture2D(X,u).rgb*I,1.);}';

function programma(gl, vs, fs){
  const sh=function(t, s){ const o=gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if(!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p=gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  ['p','n','a'].forEach(function(q, i){ gl.bindAttribLocation(p, i, q); }); gl.linkProgram(p);
  if(!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const U={}, n=gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)||0;
  for(let i=0;i<n;i++){ const q=gl.getActiveUniform(p, i).name; U[q]=gl.getUniformLocation(p, q); }
  return { p:p, U:U };
}
let _m=null, _vorig=null;
const VERDER_MS = 4000;
function bouw(cv, b){
  let gl=null;
  try{ gl=cv.getContext('webgl', { antialias:true, alpha:false, powerPreference:'high-performance' }); }
  catch(e){ console.warn('PLRontgen: WebGL niet beschikbaar', e); }
  if(!gl) return null;
  try{
    const P={ metaal:programma(gl, VS, FS_METAAL), glas:programma(gl, VS, FS_GLAS), vlam:programma(gl, VS_VLAM, FS_VLAM), grond:programma(gl, VS_VOL, FS_GROND), veeg:programma(gl, VS_VOL, FS_VEEG), kopie:programma(gl, VS_VOL, FS_KOPIE) };
    const F=vormen(b), G={};
    Object.keys(F).forEach(function(k){ const v=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(F[k].d), gl.STATIC_DRAW); G[k]={ b:v, n:F[k].d.length/7 }; });
    const q=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    return { gl:gl, P:P, G:G, q:q, doek:null };
  }catch(e){ console.warn('PLRontgen: het 3D-beeld is niet te bouwen, alleen de getallen', e); return null; }
}
/* De meter bouwt het vak soms opnieuw op. Binnen VERDER_MS draait dezelfde motor
   door waar hij was, anders speelt de opbouw midden in een rit nog eens. */
function start(cv, b){
  stop();
  const v=_vorig && Date.now()-_vorig.om<VERDER_MS && _vorig.vorm===b.vorm+b.n ? _vorig.m : null;
  _m={ cv:cv, b:b, r:bouw(cv, b), theta:200, t:0, tijd:0, gem:1/60, zuinig:false, warmT:0, fel:0, slaap:0, toeren:0, beelden:0, stil:false };
  if(v) ['theta','t','tijd','gem','zuinig','warmT','fel','slaap','toeren','kwaliteit'].forEach(function(k){ if(v[k]!==undefined) _m[k]=v[k]; });
  try{ _m.stil=!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ console.warn('PLRontgen: prefers-reduced-motion niet leesbaar', e); }
  _m.kwijt=function(e){ e.preventDefault(); if(_m && _m.cv===cv) _m.r=null; };
  _m.terug=function(){ if(_m && _m.cv===cv) _m.r=bouw(cv, _m.b); };
  cv.addEventListener('webglcontextlost', _m.kwijt); cv.addEventListener('webglcontextrestored', _m.terug);
}
/* Bij het weggaan de context teruggeven: een browser houdt er maar een paar vast. */
function stop(){
  if(!_m) return;
  _m.cv.removeEventListener('webglcontextlost', _m.kwijt); _m.cv.removeEventListener('webglcontextrestored', _m.terug);
  if(_m.r){ const x=_m.r.gl.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); }
  _vorig={ om:Date.now(), vorm:_m.b.vorm+_m.b.n, m:_m }; _vorig.m.r=null; _vorig.m.cv=null;
  _m=null;
}
function doeken(gl, w, h){
  const maak=function(diep){
    const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR],[gl.TEXTURE_MAG_FILTER, gl.LINEAR],[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
    const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let r=null; if(diep){ r=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
    return { t:t, f:f, r:r };
  };
  return { w:w, h:h, a:maak(true), b:maak(false) };
}
function weg(gl, d){ if(d) [d.a, d.b].forEach(function(q){ gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); if(q.r) gl.deleteRenderbuffer(q.r); }); }

/* Wat het beeld inneemt, voor het passend maken. */
function omvang(b){
  const c=Math.cos(b.half), s=Math.sin(b.half), top=b.vorm==='boxer' ? 1.3 : 3.3*c+.6*s, zij=b.vorm==='lijn' ? 1.5 : 3.25*s+.7*c;
  return { x0:-b.lang/2-1.2, x1:b.lang/2+.95, y0:-1.2, y1:top, z:zij };
}
function uitlaatDoos(b, lig){ const u=uitlaatPlek(b, lig), a=u.x, e=u.x+u.r*UL; return { x0:Math.min(a, e), x1:Math.max(a, e), y0:u.y-.55, y1:u.y+.7, z:u.z+.5 }; }
/* De afstand waarop de motor net in het vak past, en waar het midden dan ligt. */
function passend(b, lig, yaw, pitch, asp, fw, fh){
  const D=[omvang(b), uitlaatDoos(b, lig)], uit=function(k, f){ return f(D[0][k], D[1][k]); };
  const doel=[(uit('x0', Math.min)+uit('x1', Math.max))/2, (uit('y0', Math.min)+uit('y1', Math.max))/2, 0]; let lo=4, hi=70;
  for(let i=0;i<18;i++){
    const d=(lo+hi)/2, VP=camera(yaw, pitch, d, doel, asp, 0, 0).VP; let mx=0, my=0;
    D.forEach(function(o){ [o.x0, o.x1].forEach(function(x){ [o.y0, o.y1].forEach(function(y){ [-o.z, o.z].forEach(function(z){ const p=punt(VP, [x, y, z]); mx=Math.max(mx, p[3]>0 ? Math.abs(p[0]) : 9); my=Math.max(my, p[3]>0 ? Math.abs(p[1]) : 9); }); }); }); });
    if(mx>fw || my>fh) lo=d; else hi=d;
  }
  return { d:hi, doel:doel };
}

/* Eén beeld. o = { vak:{l,r,t,b} in css-punten, w, h, dt, toeren, stand (van
   toestand()), uit:[nr] (cilinders die uit staan), koel, olie, map, fuel (kPa), kat, voor, na (mengsel()), fout:[nr] }. Geeft de plekken terug waar de getallen
   naar wijzen, in css-punten, of null zonder 3D. */
function beeld(o){
  const m=_m; if(!m) return null;
  const dt=klem(o.dt, 0, .1), b=m.b;
  m.tijd+=dt; m.t+=dt;
  m.toeren+=((isN(o.toeren) ? o.toeren : 0)-m.toeren)*(1-Math.exp(-dt/.25));
  m.theta=(m.theta+m.toeren*6/VERTRAAGD*dt)%720;
  m.fel+=(o.stand.brandt-m.fel)*(1-Math.exp(-dt/.2));
  const slapers=o.uit || []; m.slaap+=((slapers.length ? 1 : 0)-m.slaap)*(1-Math.exp(-dt/.3)); if(slapers.length) m.slapers=slapers;
  const I=m.stil ? 0 : Math.pow(1-klem(m.t/INTRO_S, 0, 1), 3), lig=o.w>o.h;
  const sway=m.stil ? 0 : Math.sin(m.tijd*.17), yaw=(lig ? -.52 : -.86)+sway*.13-I*.9, pitch=(b.vorm==='boxer' ? .5 : .27)+(m.stil ? 0 : Math.sin(m.tijd*.11)*.035);
  const vb=(o.vak.r-o.vak.l)/o.w, vh=(o.vak.b-o.vak.t)/o.h, asp=o.w/o.h, sx=(o.vak.l+o.vak.r)/o.w-1, sy=1-(o.vak.t+o.vak.b)/o.h;
  const past=passend(b, lig, (lig ? -.52 : -.86), b.vorm==='boxer' ? .5 : .27, asp, vb*(lig ? 1.1 : 1.04), vh*(lig ? 1.2 : 1.04));
  const cam=camera(yaw, pitch, past.d*(1+I*.35), past.doel, asp, sx, sy);
  const scherm=function(p){ const q=punt(cam.VP, p); return [(q[0]+1)/2*o.w, (1-q[1])/2*o.h]; };
  // Een plek in het assenstelsel van een cilinder naar de ruimte.
  const c0=b.cil[0], cn=b.cil[b.n-1], inB=function(c, x, y, z){ const k=c.bank>0 ? -1 : 1; return [x, y*Math.cos(c.bank)-z*k*Math.sin(c.bank), y*Math.sin(c.bank)+z*k*Math.cos(c.bank)]; };
  const wijs={ koel:scherm(inB(c0, c0.x-.42, 1.3, 0)), olie:scherm([-b.lang*.05, -.9, .9]), inlaat:scherm(inB(c0, -b.lang/2-.45, 3.0, 1.9)), last:scherm(inB(cn, cn.x, 2.05, 0)), toeren:scherm([omvang(b).x1-.1, .5, 0]), klaar:1-I };
  const up=uitlaatPlek(b, lig), inU=function(x, y){ return [up.x+up.r*x, up.y+y, up.z]; };
  Object.assign(wijs, { map:scherm(inB(c0, c0.x, 2.84, 1.05)), fuel:scherm(inB(c0, -b.lang/2-.5, 3.42, 1.0)), voor:scherm(inU(SONDE[0], .5)), na:scherm(inU(SONDE[1], .5)), kat:scherm(inU(1.55, -.3)) });
  if(!m.r || m.r.gl.isContextLost()) return Object.assign(wijs, { zonder:true });

  // Trager dan 40 beelden per seconde: minder punten en geen gloed of spiegeling.
  if(m.kwaliteit===undefined){ m.gem+=(dt-m.gem)*.04; if(m.t>3){ if(m.gem>1/40){ m.zuinig=true; m.warmT=m.tijd; } else if(m.zuinig && m.gem<1/52 && m.tijd-m.warmT>60) m.zuinig=false; } } else m.zuinig=!m.kwaliteit;
  const dpr=Math.min(window.devicePixelRatio||1, m.zuinig ? 1 : 2), W=Math.max(1, Math.round(o.w*dpr)), H=Math.max(1, Math.round(o.h*dpr));
  const R=m.r, gl=R.gl, P=R.P;
  if(m.cv.width!==W || m.cv.height!==H){ m.cv.width=W; m.cv.height=H; }
  const vloer=Math.min(omvang(b).y0, uitlaatDoos(b, lig).y0)-.12, spiegel=new Float32Array([1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,2*vloer,0,1]);
  const kl=function(k){ return k.map(function(q){ return q/255; }); }, water=kl(warmteKleur(o.koel)), oliek=isN(o.olie) ? (o.olie>=130 ? [1,.2,.12] : [1,.62,.18]) : [.5,.42,.3];
  const sfeer=o.stand.soort==='rood' ? [.75,.10,.08] : o.stand.gratis ? [.05,.62,.42] : o.stand.soort==='groen' ? [.05,.55,.45] : [.06+.42*m.fel*m.fel,.30,.55-.25*m.fel*m.fel];
  // De uitlaat schuift bij het openen van opzij naar zijn plek.
  const UM=keten(schuif(up.x+(lig ? 1 : 0)*I*2.5, up.y-(lig ? 0 : I*1.5), up.z), schaal(up.r, 1, 1)), gloei=katGloei(o.kat);
  const sondeK=function(q){ return q==='rijk' ? [1,.55,.15] : q==='arm' ? [.2,.6,1] : q==='goed' ? [.2,1,.65] : null; };
  const lucht=isN(o.map) ? klem(o.map/100, .15, 2) : .6, druk=isN(o.fuel) ? klem(Math.log(Math.max(1, o.fuel/100))/Math.log(2000), .1, 1) : 0;
  // De stand van elke cilinder, één keer per beeld.
  const C=b.cil.map(function(c){
    const f=fase(m.theta, c.vuur), a=f*Math.PI/180, h=zuigerHoogte(f), aan=(m.slapers||[]).indexOf(c.nr)>=0 ? 1-m.slaap : 1, v=vuur(f, m.fel*aan), B=draaiX(c.bank), k=c.bank>0 ? -1 : 1;
    return { c:c, f:f, a:a, h:h, v:v, k:k, aan:aan, fout:o.fout.indexOf(c.nr)>=0 ? 1 : 0, B:maal(B, schuif(c.x, 0, 0)), li:kleplift(f, IN)*aan, lu:kleplift(f, UIT)*aan,
      vp:inB(c, c.x, (h+.31+2.18)/2, 0), beta:-Math.asin(RK*Math.sin(a)/STANG) };
  });
  // Bij veel cilinders branden er meer tegelijk en liggen de mantels over elkaar: elk wat zachter.
  const smal=b.vorm==='lijn' ? 1 : .62, zacht=Math.min(1, 3.4/b.n)*(b.vorm==='lijn' ? 1 : .8), mantel=b.vorm==='lijn' ? 1 : b.n>4 ? .3 : .5;
  let nu=null;
  const zet=function(g){ gl.bindBuffer(gl.ARRAY_BUFFER, g.b); [0,1,2].forEach(function(i){ gl.enableVertexAttribArray(i); }); gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0); gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,12); gl.vertexAttribPointer(2,1,gl.FLOAT,false,28,24); };
  const deel=function(naam, M){ const g=R.G[naam]; if(nu!==naam){ zet(g); nu=naam; } gl.uniformMatrix4fv(_p.U.M, false, _spiegel ? maal(spiegel, M) : M); gl.drawArrays(gl.TRIANGLES, 0, g.n); };
  let _p=null, _spiegel=false;
  const neem=function(p){ _p=p; gl.useProgram(p.p); if(p.U.VP) gl.uniformMatrix4fv(p.U.VP, false, cam.VP); if(p.U.E) gl.uniform3fv(p.U.E, cam.oog); };
  const verf=function(k, glans){ gl.uniform3fv(_p.U.K, k); gl.uniform3f(_p.U.G, glans, 0, 0); };
  const metaal=function(gespiegeld){
    _spiegel=gespiegeld; neem(P.metaal); gl.uniform1f(P.metaal.U.L, gespiegeld ? 1 : 0); gl.uniform1f(P.metaal.U.Z, vloer);
    gl.uniform1f(P.metaal.U.F, 0); gl.uniform1f(P.metaal.U.S, 0); gl.uniform3f(P.metaal.U.FP, 0, 0, 0);
    const top=I*1.5, laag=-I*.9, om=function(c, y){ return keten(c.B, schuif(0, y, 0)); };
    const bij=function(q, vuurt){ gl.uniform3fv(P.metaal.U.FP, q.vp); gl.uniform1f(P.metaal.U.F, vuurt ? q.v*1.5*zacht : 0); gl.uniform1f(P.metaal.U.S, q.fout); };
    verf(b.vorm==='lijn' ? [.92,.95,1] : [.56,.59,.64], b.vorm==='lijn' ? 1 : .8); C.forEach(function(q){ bij(q, true); deel('zuiger', om(q, q.h+I*.5)); });
    verf([.62,.68,.78], .9); C.forEach(function(q){ bij(q, true); deel('stang', keten(q.B, schuif(0, q.h+I*.2, 0), draaiX(q.beta), schaal(b.vorm==='lijn' ? 1 : .8, 1, 1))); });
    verf([.70,.74,.82], 1); C.forEach(function(q){ bij(q, false); deel('kruk', keten(schuif(q.c.x, laag, 0), draaiX(q.c.bank+q.a), schaal(smal, 1, 1))); });
    verf([.80,.86,.95], 1); C.forEach(function(q){ bij(q, true); [[1,q.li],[-1,q.lu]].forEach(function(z){ deel('klep', keten(q.B, schuif(0, top-z[1]*.13, z[0]*q.k*KZ))); }); });
    verf([.35,.62,.85], .8); C.forEach(function(q){ bij(q, false); [[1,q.li],[-1,q.lu]].forEach(function(z){ deel('veer', keten(q.B, schuif(0, top+2.42, z[0]*q.k*KZ), schaal(1, .37-z[1]*.13, 1))); }); });
    verf([.95,.90,.80], 1); C.forEach(function(q){ bij(q, false); [[1,(IN[0]+IN[1])/2],[-1,(UIT[0]+UIT[1])/2]].forEach(function(z){ deel('nok', keten(q.B, schuif(0, KY+top, z[0]*q.k*KZ), draaiX((q.f-z[1])*Math.PI/360))); }); });
    verf([.9,.92,.95], .7); C.forEach(function(q){ bij(q, true); deel('bougie', om(q, top*1.2)); });
    gl.uniform1f(P.metaal.U.S, 0); gl.uniform1f(P.metaal.U.F, 0);
    const banken=b.vorm==='lijn' ? [0] : [-b.half, b.half], w=m.theta*Math.PI/180;
    verf([.74,.78,.86], 1);
    banken.forEach(function(h){ [1,-1].forEach(function(z){ const A=keten(draaiX(h), schuif(0, KY+top, z*KZ), draaiX(w/2)); deel('as', A); deel('nokwiel', A); }); });
    verf([.72,.75,.80], 1); if(!gespiegeld) deel('sonde', UM);
    verf([.50,.55,.64], 1); deel('wiel', keten(schuif(I*1.2, laag, 0), draaiX(w))); deel('poelie', keten(schuif(-I*1.2, laag, 0), draaiX(w)));
  };
  const licht=function(k, sterk, macht, vlak){ gl.uniform3fv(_p.U.K, k); gl.uniform3f(_p.U.G, sterk, macht, vlak); };
  const glas=function(){
    const z=1-I, banken=b.vorm==='lijn' ? [0] : [-b.half, b.half];
    _spiegel=false; neem(P.glas); gl.uniform1f(_p.U.B, 0); gl.uniform1f(_p.U.T, 0); gl.uniform1f(_p.U.F, 0);
    C.forEach(function(q){ gl.uniform3fv(_p.U.FP, q.vp); gl.uniform1f(_p.U.F, q.v*1.2*zacht); const dof=.22+.78*q.aan; licht(q.fout ? [1,.12,.08] : water, .85*z*(q.fout ? 1 : mantel*dof), 2.2, .035*z*mantel*dof); deel('mantel', q.B); });
    gl.uniform1f(_p.U.F, 0);
    banken.forEach(function(h){ licht([.10,.42,.72], .30*z, 2.6, .006*z); deel('blok', draaiX(h)); licht([.14,.50,.80], .34*z, 2.4, .008*z); deel('deksel', keten(draaiX(h), schuif(0, I*2, 0))); });
    licht([.10,.40,.70], .28*z, 2.6, .006*z); deel('carter', schuif(0, -I, 0));
    licht(oliek, .34*z, 1.6, .05*z); deel('olie', schuif(0, -I, 0));
    // Lucht erin, uitlaatgas eruit: een puls als de klep openstaat.
    gl.uniform1f(_p.U.T, m.tijd*1.4);
    const stroom=o.stand.draait ? 1 : 0;
    C.forEach(function(q){ const M=keten(q.B, schaal(1, 1, q.k));
      gl.uniform1f(_p.U.B, stroom*(.10+q.li*1.1)*(.4+.6*Math.min(lucht, 1.6))*z); licht([.12,.72,1], .42*z*(.4+.6*q.aan), 2, .01*z); deel('inlaat', M);
      gl.uniform1f(_p.U.B, stroom*(.06+q.lu*(.35+m.fel*1.1))*z); licht([1,.38,.10], (.16+.34*m.fel*q.aan)*z, 2, .01*z); deel('uitlaat', M); });
    // Brandstof: de rail licht op met de druk, de verstuiver als hij spuit.
    C.forEach(function(q){ gl.uniform1f(_p.U.B, spuit(q.f, m.fel*q.aan)*1.5*q.aan*z); licht([.72,1,.25], .45*z, 1.8, .03*z); deel('spuit', keten(q.B, schaal(1, 1, q.k))); });
    gl.uniform1f(_p.U.B, 0);
    banken.forEach(function(h){ licht([.72,1,.25], (.35+.5*druk)*z, 1.5, (.03+.30*druk)*z); deel('rail', keten(draaiX(h), schaal(1, 1, h>0 ? -1 : 1))); });
    // Uitlaat: heet gas naar de katalysator, die gloeit met zijn temperatuur, en koeler gas eruit.
    gl.uniform1f(_p.U.T, m.tijd*1.4); gl.uniform1f(_p.U.B, stroom*(.15+.55*m.fel)*z);
    licht([1,.38,.10], (.22+.3*m.fel)*z, 2, .012*z); deel(lig ? 'knieL' : 'knieS', schuif(0, 0, 0)); deel('pijpV', UM);
    licht([.45,.70,.95], .40*z, 2, .012*z); deel('pijpN', UM);
    gl.uniform1f(_p.U.B, 0);
    licht([.55,.70,.85], .60*z, 1.8, .02*z); deel('kat', UM);
    licht([.16+.84*gloei, .22+.16*gloei, .30-.24*gloei], (.08+.13*gloei)*z, 1, (.02+.07*gloei)*z); deel('raat', UM);
    gl.uniform1f(_p.U.B, .8*z); gl.uniform1f(_p.U.T, m.theta/720*6);
    banken.forEach(function(h){ licht([.55,.75,.95], .5*z, 1.2, .05*z); deel('ketting', draaiX(h)); });
    gl.uniform1f(_p.U.B, 0);
    // De verzamelbuizen: bij een V ligt de inlaat in het dal.
    banken.forEach(function(h){ licht([.12,.50+.1*lucht,.80], (.18+.16*lucht)*z, 2.4, (.004+.035*lucht)*z); deel('balk', keten(draaiX(h), schaal(1, 1, h>0 ? -1 : 1))); });
  };
  const plat=function(){ gl.bindBuffer(gl.ARRAY_BUFFER, R.q); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); nu=null; };
  const vlammen=function(){
    plat(); neem(P.vlam); gl.uniform3fv(_p.U.R, cam.r); gl.uniform3fv(_p.U.U, cam.u); gl.uniform1f(_p.U.T, m.tijd);
    const stip=function(p, k, i, r){ gl.uniform1f(_p.U.H, 1); gl.uniform3fv(_p.U.K, k); gl.uniform1f(_p.U.I, i*(1-I)); gl.uniform3fv(_p.U.C, p); gl.uniform2f(_p.U.M, r, r); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    [[o.voor, SONDE[0]], [o.na, SONDE[1]]].forEach(function(q){ const k=sondeK(q[0]); if(k){ stip(inU(q[1], .4), k, 1.3, .55); stip(inU(q[1], .4), k, 1.6, .2); } });
    if(gloei>0) stip(inU(1.55, 0), [1,.34,.08], .4*gloei, 1.3);
    C.forEach(function(q){
      if(q.v<.01) return;
      const hoog=Math.max(.12, (2.2-q.h-.31)/2);
      gl.uniform3fv(_p.U.C, q.vp);
      gl.uniform1f(_p.U.H, 1); gl.uniform3f(_p.U.K, 1, .36, .08); gl.uniform1f(_p.U.I, q.v*.62*zacht); gl.uniform2f(_p.U.M, 1.15, 1.0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.uniform1f(_p.U.H, 0); gl.uniform1f(_p.U.I, Math.min(1.5, q.v*2.1)*(.4+.6*zacht)); gl.uniform2f(_p.U.M, .43, hoog+.1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if(q.f<14){ gl.uniform1f(_p.U.H, 1); gl.uniform3f(_p.U.K, .75, .88, 1); gl.uniform1f(_p.U.I, 1.4*(1-q.f/14)); gl.uniform3fv(_p.U.C, inB(q.c, q.c.x, 2.12, 0)); gl.uniform2f(_p.U.M, .3, .3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    });
  };
  const alles=function(klein){
    gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(!klein){
      plat(); neem(P.grond); gl.depthMask(false); gl.uniform2f(_p.U.C, (sx+1)/2, (sy+1)/2+.04); gl.uniform3fv(_p.U.K, sfeer); gl.uniform1f(_p.U.Q, asp);
      gl.uniform1f(_p.U.H, 1-scherm([0, vloer, 0])[1]/o.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
      if(!m.zuinig){ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); metaal(true); gl.disable(gl.BLEND); }
    }
    metaal(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); glas();
    gl.disable(gl.DEPTH_TEST); vlammen();
  };
  if(!m.zuinig){
    const kw=Math.max(1, W>>2), kh=Math.max(1, H>>2);
    if(!R.doek || R.doek.w!==kw || R.doek.h!==kh){ weg(gl, R.doek); R.doek=doeken(gl, kw, kh); }
    const D=R.doek; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, D.a.f); gl.viewport(0, 0, kw, kh); alles(true);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); plat(); neem(P.veeg); gl.uniform1i(_p.U.X, 0);
    [[D.b, D.a, 1.3/kw, 0, .42],[D.a, D.b, 0, 1.3/kh, 0],[D.b, D.a, 2.9/kw, 0, 0],[D.a, D.b, 0, 2.9/kh, 0]].forEach(function(q){
      gl.bindFramebuffer(gl.FRAMEBUFFER, q[0].f); gl.bindTexture(gl.TEXTURE_2D, q[1].t); gl.uniform2f(_p.U.D, q[2], q[3]); gl.uniform1f(_p.U.S, q[4]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); alles(false);
  if(!m.zuinig){ plat(); neem(P.kopie); gl.uniform1i(_p.U.X, 0); gl.bindTexture(gl.TEXTURE_2D, R.doek.a.t); gl.uniform1f(_p.U.I, b.n>6 ? .55 : .95); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  m.beelden++;
  return wijs;
}

window.PLRontgen = { motorbouw:motorbouw, fase:fase, zuigerHoogte:zuigerHoogte, kleplift:kleplift, vuur:vuur, spuit:spuit, toestand:toestand, warmteKleur:warmteKleur, katGloei:katGloei, mengsel:mengsel, brandstofBar:brandstofBar, foutCilinders:foutCilinders, uitzetbaar:uitzetbaar, uitzetKandidaat:uitzetKandidaat, rustig:rustig, RUST_S:RUST_S,
  IN:IN, UIT:UIT, RK:RK, STANG:STANG, VERTRAAGD:VERTRAAGD, start:start, stop:stop, beeld:beeld,
  stats:function(){ return { actief:!!_m, gl:!!(_m && _m.r), beelden:_m ? _m.beelden : 0, theta:_m ? _m.theta : null, tijd:_m ? _m.tijd : 0, open:_m ? _m.t : 0, toeren:_m ? _m.toeren : null, fel:_m ? _m.fel : null, slaap:_m ? _m.slaap : 0, zuinig:!!(_m && _m.zuinig), glfout:_m && _m.r ? _m.r.gl.getError() : 0, bouw:_m ? _m.b : null }; },
  _zet:function(o){ if(_m) Object.assign(_m, o); } };
})();
