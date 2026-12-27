// ══════════════════════════════════════════════════════════════════
// PidLane — bproef-zijkant.js  (27-12-2026)
//
// Uit het gebruik: liggend zet Android zijn drie knoppen rechts, en de
// autonaam in de topbalk viel eronder. Boven en onder hadden al een veilige
// marge, opzij niet. Hier staat links én rechts 48px dicht; elke knop en elke
// regel tekst moet daarbinnen blijven. Zonder die 48px ziet alles er goed uit,
// dus blok 1 kijkt eerst of de marge werkelijk aankomt.
// Draaien vanuit public/:  node bproef-zijkant.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
const RAND = 48, B = 740, H = 360;
let fouten = 0;
const toets = (naam, ok, uitleg) => { console.log((ok ? '  ok  ' : '  FOUT ') + naam + (ok || !uitleg ? '' : ' — ' + uitleg)); if (!ok) fouten++; };
const rust = ms => new Promise(r => setTimeout(r, ms));

// Zichtbaar = bovenop op zijn eigen midden; anders telt een scherm eronder mee.
const METER = `(function(rand){
  const W=innerWidth, uit=[], gezien=new Set();
  const kijk=(e, r, wat)=>{ if(r.width<2||r.height<2||r.bottom<1||r.top>innerHeight-1||r.right<1||r.left>W-1) return;
    if(r.right<=W-rand+1 && r.left>=rand-1) return;
    const x=Math.min(W-2,Math.max(2,r.right>W-rand+1?r.right-2:r.left+2)), y=Math.min(innerHeight-2,Math.max(2,(r.top+r.bottom)/2));
    const t=document.elementFromPoint(x,y); if(!t || !(e.contains(t)||t.contains(e) && t!==document.body && getComputedStyle(e).pointerEvents==='none')) return;
    if(gezien.has(wat)) return; gezien.add(wat); uit.push(wat+' ('+Math.round(r.left)+'–'+Math.round(r.right)+')'); };
  document.querySelectorAll('body button,body input,body select,body a,body [onclick]').forEach(e=>{ if(e.closest('#bronBanner')) return;
    const r=e.getBoundingClientRect(); if(r.width>=W-1 && r.height>=innerHeight*.9) return; kijk(e,r,'knop '+(e.id||e.className||e.tagName)); });
  const l=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT), b=document.createRange();
  while(l.nextNode()){ const n=l.currentNode, e=n.parentElement; if(!n.data.trim()||!e||e.closest('#bronBanner,script,style')) continue;
    b.selectNodeContents(n); kijk(e,b.getBoundingClientRect(),'tekst "'+n.data.trim().slice(0,24)+'"'); }
  return uit; })(${RAND})`;

(async () => {
  console.log('\nbproef-zijkant.js — de Android-knoppen opzij, liggend\n');
  const app = await startApp({ root: __dirname });
  if (!app) { console.log('  geen Chromium — er is niets gemeten.'); process.exit(process.env.CI ? 1 : 0); }
  try {
    await app.venster(B, H);
    await app.ev(`plDemoZonderLogin(); setTimeout(()=>startDemoCar(0),700); 1`);
    for (let i = 0; i < 150 && !(await app.ev(`document.body.classList.contains('pl-nav-aan')`)); i++) await rust(100);
    await rust(800);
    await app.ev(`['left','right'].forEach(z=>document.documentElement.style.setProperty('--safe-area-inset-'+z,'${RAND}px')); 1`);
    console.log('1. De marge komt aan, en de teller staat op het icoon');
    toets('de topbalk schuift aan beide kanten in', await app.ev(`(s=>parseFloat(s.paddingRight)>=${RAND} && parseFloat(s.paddingLeft)>=${RAND})(getComputedStyle(document.querySelector('.topbar')))`));
    const tel = await app.ev(`(function(){ const uit=[]; document.querySelectorAll('.pl-nav-tab').forEach(t=>{ let e=t.querySelector('.pl-nav-tel'), eigen=!e;
      if(eigen){ e=document.createElement('span'); e.className='pl-nav-tel'; e.textContent='1'; t.appendChild(e); } const oud=e.style.display, h=e.hidden; e.hidden=false; e.style.display='block';
      const b=document.createRange(), w=[...t.childNodes].filter(n=>n!==e && n.nodeName!=='svg' && n.textContent.trim())[0]; b.selectNodeContents(w);
      const a=e.getBoundingClientRect(), c=b.getBoundingClientRect(); if(a.right>c.left+1 && a.left<c.right && a.bottom>c.top && a.top<c.bottom) uit.push(t.dataset.tab);
      if(eigen) e.remove(); else { e.style.display=oud; e.hidden=h; } }); return uit; })()`);
    toets('de teller valt niet over het woord in de onderbalk', tel.length === 0, tel.join());

    console.log('2. Elk scherm blijft tussen de randen');
    const SCHERM = [
      ['Home', `PLNav.tab('auto')`],
      ['statusvenster', `toggleSysStatus()`, `closeSysStatus()`],
      ['Live, Slim', `PLNav.tab('live'); setPidView('slim')`],
      ['Live, Overzicht', `setPidView('totaal')`],
      ['Live, Visueel', `setPidView('visueel')`],
      ['Visueel volscherm', `document.querySelector('.vt-vol').click()`, `document.body.classList.contains('pl-vis-vol') && document.querySelector('.vt-uit').click()`],
      ['Visueel Hyperlane, volscherm', `PLVisProfiel.bewaar('hyperlane'); setPidView('visueel'); for(let i=0;i<8 && PLVisueel.profiel()!=='hyperlane';i++) PLVisueel.volgende(); document.querySelector('.vt-vol').click()`, `document.body.classList.contains('pl-vis-vol') && document.querySelector('.vt-uit').click()`],
      ['Meer', `PLNav.tab('meer')`, `closeKebab()`],
      ['foutcodes', `PLFoutcodes.open()`, `PLFoutcodes.sluit()`],
      ['Rapporten', `PLNav.tab('auto'); openReportsOverview()`, `document.getElementById('reportsOverviewSheet').style.display='none'`],
      ['voertuigoverzicht', `openVehicleOverview()`, `document.getElementById('vehOverview').style.display='none'`],
      ['PID-recorder', `openPidRecorder()`, `document.getElementById('pidRecOv').style.display='none'`],
      ['onderhoud', `openOnderhoud()`, `document.getElementById('onderhoudDash').style.display='none'`],
      ['klimaat', `openClimateCheck()`, `document.getElementById('climateDash').style.display='none'`],
      ['achtergrond', `openRunPaneel()`, `document.getElementById('runOv').style.display='none'`],
      ['adapter', `openAdapterPaneel()`, `document.getElementById('plAdapterOv').style.display='none'`],
      ['AI-venster', `openApiDialog()`, `document.getElementById('apiDialog').classList.add('hidden')`]
    ];
    for (const [naam, open, dicht] of SCHERM) {
      let mis; try { await app.ev(open + ';1'); await rust(700); mis = await app.ev(METER); } catch (e) { mis = ['niet geopend: ' + e.message]; }
      if (process.env.KIJK) await app.schermafdruk(process.env.KIJK + '/' + naam.replace(/\W+/g, '_') + '.png');
      toets(naam, mis.length === 0, mis.slice(0, 6).join('; '));
      if (dicht) await app.ev(dicht + ';1');
    }
    // Smal en liggend: hier is er naast het midden geen lucht meer over.
    await app.venster(640, 320); await app.ev(`PLNav.tab('auto');1`); await rust(700);
    const smal = await app.ev(METER); toets('Home op 640 breed', smal.length === 0, smal.join('; '));
    toets('de foto loopt nog tot de rand', await app.ev(`[...document.querySelectorAll('#welcomeScreen *')].some(e=>{ const r=e.getBoundingClientRect(); return r.left<=0 && r.right>=innerWidth && (getComputedStyle(e).backgroundImage+getComputedStyle(e,'::before').backgroundImage).includes('url('); })`));
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log(fouten ? '\nbproef-zijkant: ' + fouten + ' FOUT\n' : '\nbproef-zijkant: goed\n');
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.error('bproef-zijkant brak af: ' + e.message); process.exit(1); });
