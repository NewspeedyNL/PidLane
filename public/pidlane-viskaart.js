// ══════════════════════════════════════════════════════════════════
// pidlane-viskaart.js — PLVisKaart: het Kaartvak (28-12-2026)
// ──────────────────────────────────────────────────────────────────
// Uit de auto: navigeert Google Maps, dan zweeft zijn kleine venster over de
// app heen, en in Slim visueel lag het op de meter en de tips. Het Kaartvak
// houdt er een plek voor vrij: de meter schuift omhoog, de vakken gaan naast
// de kaart staan, en onderin staat een kader waar het venster in past.
//
// WAT DE APP NIET KAN. Android laat geen app het venster van een ander zien of
// verplaatsen. Het kader zet dus niets neer: je sleept het Maps-venster er één
// keer in, daarna onthoudt Android de plek meestal. Daarom ook zijn kant en
// maat instelbaar: een ander toestel maakt een ander venster.
//
// Alleen staand, op het volle scherm en waar er ruimte voor is: Basis, en sinds
// 30-12-2026 Rust en Analoog (kan()). Hyperlane en Klassiek zijn staand te vol. De maten van het vak rekent maat() uit, puur,
// en gaan als --vk-* naar pidlane.css. volPas() in pidlane-visueel.js maakt
// de meter erboven passend zolang actief() waar is; PLWenk zwijgt zolang het
// vak er staat. Geen bus-I/O. Tests: test-viskaart.js, bproef-viskaart.js.
// ══════════════════════════════════════════════════════════════════
(function(){
'use strict';

const SLEUTEL = 'pl_vis_kaart';
// Gemeten op een schermafdruk (923 × 1999): het venster is 334 × 447, met 42
// tot de rechterrand en 164 tot de onderrand; de navigatiebalk telt daarin mee.
const VENSTER_B = 334/923, VERHOUDING = 447/334, MARGE = 16, SPELING = 6;
const MATEN = [1, 1.15, 1.3, 1.45];

/* De bewaarde keuze, of de standaard bij onzin. Puur. */
function geldig(x){
  x=x && typeof x==='object' ? x : {};
  return { aan:x.aan===true, kant:x.kant==='l' ? 'l' : 'r', maat:MATEN[x.maat]!==undefined ? Number(x.maat) : 0 };
}
/* Het gat in css-px voor een schermbreedte: zo groot als het venster, met
   aan alle kanten SPELING. `hoog` = wat er boven de navigatiebalk bezet is. Puur. */
function maat(breed, stap){
  const b=breed*VENSTER_B*(MATEN[stap] || 1);
  const gat={ b:Math.round(b+2*SPELING), h:Math.round(b*VERHOUDING+2*SPELING), rand:MARGE-SPELING };
  gat.hoog=gat.h+gat.rand+KOP;
  return gat;
}
const KOP = 46;   // de regel met knoppen boven het gat

let _st=null;
function stand(){
  if(_st) return _st;
  try{ _st=geldig(JSON.parse(localStorage.getItem(SLEUTEL) || 'null')); }
  catch(e){ console.warn('PLVisKaart: keuze onleesbaar, vak uit', e); _st=geldig(null); }
  return _st;
}
function zet(wijziging){
  _st=geldig(Object.assign({}, stand(), wijziging));
  try{ localStorage.setItem(SLEUTEL, JSON.stringify(_st)); }
  catch(e){ console.warn('PLVisKaart: keuze niet bewaard — geldt tot de app sluit', e); }
  pas();
  try{ if(window.PLVisueel) PLVisueel.volPas(); }catch(e){ console.warn('PLVisKaart: meter niet passend gemaakt', e); }
}
function visEl(){ return document.querySelector('.gg.view-visueel .vis') || document.querySelector('.vis'); }
/* De weergaven met plek voor het vak. Rust en Analoog tekenen zichzelf erboven
   (ruimte() in pidlane-visbeeld.js leest waar het vak staat). */
const BEELD = ['rust','analoog'];
function kan(v){
  if(!v) return false;
  if(v.classList.contains('vhl-basis')) return true;
  const p=v.querySelector('.vpf-beeld');
  return !!p && BEELD.indexOf(p.getAttribute('data-profiel'))>=0;
}
/* Staat het vak nu echt in beeld? */
function actief(){
  const v=visEl();
  return !!v && stand().aan && kan(v) && document.body.classList.contains('pl-vis-vol') && window.innerHeight>window.innerWidth;
}

function ic(n){ return typeof plIcoon==='function' ? plIcoon(n) : ''; }
function html(){
  return '<div class="vk-kop">'+
      '<button type="button" data-vk="kant" aria-label="Kaartvak naar de andere kant">⇄</button>'+
      '<button type="button" data-vk="maat" aria-label="Kaartvak groter, na de grootste weer klein">⤢</button></div>'+
    '<div class="vk-gat"><i></i><i></i><i></i><i></i><span class="vk-ic" aria-hidden="true">'+ic('route')+'</span>'+
      '<p>Sleep je Maps-venster hierheen</p><button type="button" data-vk="maps">Open Maps</button></div>'+
    '<div class="vk-rit"></div>';
}
function klik(e){
  const k=e.target && e.target.closest ? e.target.closest('[data-vk]') : null;
  if(!k) return;
  e.stopPropagation();
  const s=stand(), wat=k.getAttribute('data-vk');
  if(wat==='kant') zet({ kant:s.kant==='r' ? 'l' : 'r' });
  else if(wat==='maat') zet({ maat:(s.maat+1)%MATEN.length });
  else if(wat==='maps') openMaps();
}
/* De rit naast de kaart, uit de rit van PLHyperlane. Puur: altijd vier vakjes,
   een streepje waar nog te weinig gereden of gemeten is. */
function ritTegels(r){
  const g=function(v, d){ return v.toFixed(d).replace('.', ','); };
  const min=r ? Math.floor(r.rijS/60) : 0;
  return [
    { naam:'AFSTAND', w:r ? g(r.km, 1) : '—', e:'km' },
    { naam:'RIJTIJD', w:r ? Math.floor(min/60)+':'+('0'+min%60).slice(-2) : '—', e:'uur' },
    { naam:'GEMIDDELD', w:r && r.rijS>=30 ? g(r.km/(r.rijS/3600), 0) : '—', e:'km/h' },
    { naam:'VERBRUIK', w:r && r.kmV>=0.3 ? g(r.liter/r.kmV*100, 1) : '—', e:'l/100 km' }
  ];
}
function ritBij(){
  const el=document.querySelector('.vis.met-kaart .vk-rit');
  if(!el) return;
  const h=ritTegels(window.PLHyperlane ? PLHyperlane.rit() : null).map(function(t){ return '<div><small>'+t.naam+'</small><b>'+t.w+'</b><span>'+t.e+'</span></div>'; }).join('');
  if(el._sleutel!==h){ el.innerHTML=h; el._sleutel=h; }
}
/* Maps openen. Het kleine venster maakt Maps zelf, als je tijdens het
   navigeren teruggaat naar PidLane. */
function openMaps(){
  try{ window.open('https://www.google.com/maps', '_blank'); }
  catch(e){ console.warn('PLVisKaart: Maps niet geopend', e); }
}
/* De knop naast het kruisje, het vak zelf en de maten. Na elke opbouw van
   Slim visueel (PLVisThema.pas) en na elke keuze; mag vaker. */
function pas(vis){
  vis=vis || visEl();
  if(!vis) return;
  const s=stand(), past=kan(vis);
  let knop=vis.querySelector('.vt-kaart'), vak=vis.querySelector('.vk');
  const rij=vis.querySelector('.vt-knoppen');
  if(!past && knop){ knop.remove(); knop=null; }
  if(past && rij && !knop){
    rij.insertAdjacentHTML('afterbegin', '<button type="button" class="vt-knop vt-kaart" aria-label="Kaartvak voor Maps" title="Kaartvak voor Maps" onclick="PLVisKaart.wissel()">'+ic('route')+'</button>');
    knop=rij.querySelector('.vt-kaart');
  }
  if(knop) knop.setAttribute('aria-pressed', String(s.aan));
  const toon=past && s.aan;
  vis.classList.toggle('met-kaart', toon);
  if(!toon){ if(vak) vak.remove(); return; }
  if(!vak){
    vak=document.createElement('div'); vak.className='vk'; vak.innerHTML=html();
    vak.addEventListener('click', klik);
    vis.appendChild(vak);
  }
  const m=maat(window.innerWidth, s.maat);
  vis.setAttribute('data-kaartkant', s.kant);
  vis.style.setProperty('--vk-b', m.b+'px'); vis.style.setProperty('--vk-h', m.h+'px');
  vis.style.setProperty('--vk-rand', m.rand+'px'); vis.style.setProperty('--vk-hoog', m.hoog+'px');
  ritBij();
}
function wissel(){ zet({ aan:!stand().aan }); }

if(typeof window.addEventListener==='function') window.addEventListener('resize', function(){ if(stand().aan) pas(); });

if(window.PLRust) PLRust.elke(1000, ritBij, 'kaartvak');

window.PLVisKaart = { ritTegels:ritTegels, SLEUTEL:SLEUTEL, MATEN:MATEN, geldig:geldig, maat:maat, stand:stand, zet:zet, kan:kan, actief:actief, pas:pas, wissel:wissel, openMaps:openMaps };
})();
