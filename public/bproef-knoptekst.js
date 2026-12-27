// bproef-knoptekst.js — geen woord valt buiten zijn knop (28-12-2026)
// Op een telefoon met tekstgrootte L stond in Live "Overzich" en "Visuee". Een
// afgekapt woord geeft geen fout en geen scrollbalk, dus meten: past de tekst
// van elke zichtbare knop in die knop, op de smalste telefoon en de grootste letter?
// Draaien vanuit public/:  node bproef-knoptekst.js
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
const rust = ms => new Promise(r => setTimeout(r, ms));
let fouten = 0;
const toets = (n, ok, u) => { console.log((ok ? '  ok  ' : '  FOUT ') + n + (ok || !u ? '' : ' — ' + u)); if (!ok) fouten++; };
const SCHERMEN = {
  Home: `PLNav.tab('auto')`, Meer: `PLNav.tab('meer')`, Rapporten: `PLNav.tab('rapporten')`,
  Overzicht: `PLNav.tab('live'); setPidView('overzicht')`, Slim: `PLNav.tab('live'); setPidView('slim')`,
  'Mijn dashboard': `PLNav.tab('live'); setPidView('slim'); PLRond.modus('dash')`,
  Visueel: `PLRond.modus('rond'); PLVisProfiel.bewaar('basis'); PLNav.tab('live'); setPidView('visueel')`,
  Grafiek: `PLNav.tab('live'); document.getElementById('tabGraph').click()`, Sensoren: `PLNav.tab('live'); document.getElementById('tbSensoren').click()`,
  Verbinden: `document.getElementById('connOv').classList.remove('hidden')`,
  Accu: `document.getElementById('connOv').classList.add('hidden'); PLAccu.open()`, Winter: `PLWinter.open()`, Banden: `PLBanden.open()`,
  Voorkeuren: `PLVoorkeur.open()`, 'Startscherm aanpassen': `PLThuis.aanpassen()`, 'Mijn voertuigen': `PLGarage.open()`, Hulp: `PLHelp.open()`
};
// De ruimte is de knop zelf, of kleiner waar iets erbinnen afkapt. De regel onder een sensorgroep mag met … eindigen.
const MEET = `(function(){
  const zie=e=>{ const r=e.getBoundingClientRect(); return r.width>1.5 && r.height>1.5 && e.checkVisibility({opacityProperty:true, visibilityProperty:true}); }, mis=[]; let n=0;
  document.querySelectorAll('button, [role=button], [role=tab], .choice-card').forEach(k=>{ if(!zie(k)) return; n++;
    const w=document.createTreeWalker(k, 4); let t;
    while((t=w.nextNode())){ const p=t.parentElement; if(!t.textContent.trim() || !zie(p) || p.matches('.sk-kop small')) continue;
      const g=document.createRange(); g.selectNodeContents(t); const r=g.getBoundingClientRect(), b=k.getBoundingClientRect(); let l=b.left, h=b.right;
      for(let e=p; e!==k; e=e.parentElement) if(getComputedStyle(e).overflowX!=='visible'){ const q=e.getBoundingClientRect(); l=Math.max(l,q.left); h=Math.min(h,q.right); }
      if(l-r.left>1.5 || r.right-h>1.5 || b.top-r.top>3 || r.bottom-b.bottom>3) mis.push(t.textContent.trim().slice(0,30)); } });
  return { n, mis:[...new Set(mis)] }; })()`;
(async () => {
  console.log('\nbproef-knoptekst.js — woorden passen in hun knop\n');
  const app = await startApp({ root: __dirname });
  try {
    await app.venster(360, 740);
    await app.ev(`plDemoZonderLogin(); setTimeout(()=>startDemoCar(0),700); 1`); await rust(5000);
    await app.ev(`document.body.classList.add('uiL'); if(!PLNav.garage()) PLNav.wisselGarage(); document.head.insertAdjacentHTML('beforeend','<style>.g-toast,.g-wenk,.g-wenk-hand,.vis-pop{display:none!important}</style>'); 1`);
    for (const [naam, js] of Object.entries(SCHERMEN)) {
      await app.ev(js + '; 1'); await rust(600);
      // De knoppen onder de meter komen pas met de eerste tik van Visueel; zonder ze meet dit niets.
      if (naam === 'Visueel') { let er = false; for (let i = 0; i < 50 && !er; i++) { er = await app.ev(`document.querySelectorAll('.vis-snelk button').length>0`); if (!er) await rust(100); } toets('Visueel: de knoppen onder de meter staan er', er); }
      const m = await app.ev(MEET);
      toets(naam + ': ' + m.n + ' knoppen, elk woord past', m.n >= 3 && !m.mis.length, JSON.stringify(m));
      if (naam === 'Overzicht') toets('vier weergaven naast elkaar, en het toerental raakt de ring niet', await app.ev(`(function(){
        const g=document.createRange(); document.querySelectorAll('#ovzHeld .g-lv-z b')[1].textContent='6550'; g.selectNodeContents(document.querySelectorAll('#ovzHeld .g-lv-z b')[1]);
        const t=g.getBoundingClientRect(), r=document.querySelector('#ovzHeld .g-lv-ring').getBoundingClientRect();
        return [...document.querySelectorAll('#pidViewSwitch .pidview-btn')].filter(e=>e.offsetWidth).length===4 && t.left>=r.right && t.right<=innerWidth; })()`));
      if (!/^(Verbinden|Overzicht|Slim)$/.test(naam)) await app.ev(`for(let i=0;i<3;i++) appBack(); 1`);
    }
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\nbproef-knoptekst: ' + (fouten ? fouten + ' FOUT' : 'alles goed')); process.exit(fouten ? 1 : 0);
})().catch(e => { console.error('  FOUT brak af: ' + e.message); process.exit(1); });
