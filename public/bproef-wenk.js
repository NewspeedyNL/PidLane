// ══════════════════════════════════════════════════════════════════
// bproef-wenk.js — de tips in de echte app (27-12-2026)
// Komt de tip op het goede scherm, valt hij binnen beeld en niet over de
// onderbalk, telt het echte gebaar als geleerd, en blijft hij weg als je rijdt?
// Draaien vanuit public/:  node bproef-wenk.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
const toets = (n, ok, u) => { console.log((ok ? '  ok  ' : '  FOUT ') + n + (ok || !u ? '' : ' — ' + u)); if (!ok) fouten++; };
const rust = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  console.log('\nbproef-wenk.js — tips over gebaren\n');
  const app = await startApp({ root: __dirname });
  if (!app) { console.log('  geen Chromium — er is niets gemeten.'); process.exit(process.env.CI ? 1 : 0); }
  const wacht = async (x, ms) => { for (let i = 0; i < ms / 100; i++) { if (await app.ev(x)) return true; await rust(100); } return false; };
  const nu = q => `PLWenk.nu()===${JSON.stringify(q)}`;
  const kijk = async n => { if (process.env.KIJK) { await rust(700); await app.schermafdruk(process.env.KIJK + '/' + n + '.png'); } };
  try {
    await app.venster(360, 740);
    await app.ev(`plDemoZonderLogin(); setTimeout(()=>startDemoCar(0),700); 1`);
    await wacht(`document.body.classList.contains('pl-nav-aan')`, 15000);
    // De demo toont soms een waakmelding van 12 s. De tip wacht daar terecht op, maar dan
    // is 15 s te krap: zo werd main rood op 27-12-2026. Die melding hoort niet bij deze proef.
    await app.ev(`document.head.insertAdjacentHTML('beforeend','<style>.vis-pop{display:none!important}</style>'); 1`);
    await app.ev(`PLWenk.opnieuw(); PLVisProfiel.bewaar('basis'); PLNav.tab('live'); setPidView('visueel'); 1`);
    toets('op Visueel komt de tip over vegen', await wacht(nu('veeg'), 15000), await app.ev(`PLWenk.nu()+' '+[...document.querySelectorAll('.g-toast')].map(e=>e.textContent)`));
    const p = await app.ev(`(function(){ const k=document.querySelector('.g-wenk').getBoundingClientRect(), n=document.querySelector('.pl-nav').getBoundingClientRect(), h=document.querySelector('.g-wenk-hand');
      return { in:k.left>=0&&k.right<=innerWidth&&k.top>=0, vrij:k.bottom<=n.top+1, hand:!!h&&getComputedStyle(h).pointerEvents==='none', raak:[...document.querySelectorAll('.g-wenk button')].every(b=>b.getBoundingClientRect().height>=44) }; })()`);
    toets('hij past, ligt boven de onderbalk, en de hand houdt geen vinger tegen', p.in && p.vrij && p.hand && p.raak, JSON.stringify(p)); await kijk('veeg');
    await app.ev(`(function(){ const v=document.querySelector('.vis'), t=(n,x)=>{ const e=new Event(n,{bubbles:true}), a=[{clientX:x,clientY:300}]; e.touches=n==='touchend'?[]:a; e.changedTouches=a; v.querySelector('.vis-meter').dispatchEvent(e); }; t('touchstart',300); t('touchend',100); })()`);
    toets('echt vegen wisselt het dashboard en haalt de tip weg', await app.ev(`PLWenk.nu()==='' && PLVisueel.profiel()!=='basis' && !document.querySelector('.g-wenk, .g-wenk-hand')`));
    toets('de melding zegt het hoeveelste dashboard dit is', await app.ev(`/ · 2 van \\d/.test([...document.querySelectorAll('.g-toast')].map(e=>e.textContent).join())`), await app.ev(`[...document.querySelectorAll('.g-toast')].map(e=>e.textContent).join()`)); await kijk('na');
    // Opnieuw beginnen bij Hyperlane: staand hoort daar de tip over draaien.
    await app.ev(`PLWenk.opnieuw(); PLVisProfiel.bewaar('hyperlane'); for(let i=0;i<9&&PLVisueel.profiel()!=='hyperlane';i++) PLVisueel.volgende(); 1`);
    toets('Hyperlane staand: draai je telefoon', await wacht(nu('draai'), 15000)); await kijk('draai');
    await app.venster(740, 360);
    toets('gedraaid: de tip is weg en komt niet terug', await wacht(`PLWenk.nu()!=='draai' && JSON.parse(localStorage.getItem('pl_wenken')).klaar.draai===1`, 5000));
    await app.venster(360, 740);
    // Rijden: met een echte verbinding en snelheid komt er niets, en wat er staat gaat weg.
    await app.ev(`PLWenk.opnieuw(); PLNav.tab('auto'); 1`);
    toets('op Home komt de tip over de statusknop', await wacht(nu('status'), 15000)); await kijk('home');
    // Zonder adapter die antwoordt verbreekt de app de verbinding, en dan verdwijnt de tip daardoor.
    await app.nepAdapter({ '010D': '410D00', '010C': '410C0C80', '0105': '410582', 'ATRV': '14.1V' });
    // Eerst hetzelfde bij stilstand: blijft hij dan staan, dan komt het verdwijnen echt door de snelheid.
    const bij = kmu => app.ev(`(async function(){ const d=demoMode, c=connected, v=pidVals['010D']; demoMode=false; const k=setInterval(()=>{ pidVals['010D']=${kmu}; },20); connected=true;
      for(const t=Date.now(); Date.now()-t<${kmu ? 4600 : 2200} && !(${kmu} && !PLWenk.nu());) await new Promise(r=>setTimeout(r,50)); const m=document.elementFromPoint(innerWidth/2,300), r={ nu:PLWenk.nu(), boven:(m&&(m.id||m.className))+'', verbonden:connected }; clearInterval(k); demoMode=d; connected=c; pidVals['010D']=v; return r; })()`);
    // De tip kijkt elke 1,5 s; op een drukke machine viel precies die ene keer op een demowaarde (main rood, 28-12-2026). Rijdend dus drie keer de kans.
    const stil = await bij(0), rijd = await bij(50);
    toets('stil met een echte verbinding blijft hij staan', stil.nu === 'status' && stil.verbonden, JSON.stringify(stil));
    toets('rijd je weg, dan verdwijnt hij', rijd.nu === '' && rijd.verbonden, JSON.stringify(rijd));
    toets('en de statusknop zelf telt als geleerd', await app.ev(`(function(){ document.getElementById('sysChip').click(); closeSysStatus(); return JSON.parse(localStorage.getItem('pl_wenken')).klaar.status===1; })()`));
    toets('Overzicht, Slim en Visueel vullen samen de rij', await app.ev(`(function(){ PLNav.tab('live'); setPidView('slim'); const b=document.getElementById('pidViewSwitch').getBoundingClientRect(), k=[...document.querySelectorAll('#pidViewSwitch .pidview-btn')].filter(e=>e.offsetWidth); return k.length===3 && k.every(e=>e.querySelector('svg')) && k[2].getBoundingClientRect().right>b.right-8; })()`)); await kijk('slim');
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log(fouten ? '\nbproef-wenk: ' + fouten + ' FOUT\n' : '\nbproef-wenk: goed\n'); process.exit(fouten ? 1 : 0);
})().catch(e => { console.error('bproef-wenk brak af: ' + e.message); process.exit(1); });
