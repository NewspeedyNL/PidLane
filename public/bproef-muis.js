// bproef-muis.js — wisselen in Live zonder aanraakscherm (29-12-2026)
// Echte muis- en toetsgebeurtenissen van Chromium: slepen en pijltjes wisselen
// Visueel en Slim, en een gewone klik, een invoerveld of een venster niet.
// Draaien vanuit public/:  node bproef-muis.js
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
const toets = (n, ok, u) => { console.log((ok ? '  ok  ' : '  FOUT ') + n + (ok || !u ? '' : ' — ' + u)); if (!ok) fouten++; };
const rust = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  console.log('\nbproef-muis.js — wisselen met muis en pijltjes\n');
  const app = await startApp({ root: __dirname });
  if (!app) { console.log('  geen Chromium — er is niets gemeten.'); process.exit(process.env.CI ? 1 : 0); }
  try {
    await app.venster(1280, 800);
    await app.ev(`plDemoZonderLogin(); setTimeout(()=>startDemoCar(0),700); 1`);
    for (let i = 0; i < 150 && !await app.ev(`document.body.classList.contains('pl-nav-aan')`); i++) await rust(100);
    await app.ev(`document.head.insertAdjacentHTML('beforeend','<style>.vis-pop,.g-wenk,.g-wenk-hand{display:none!important}</style>'); PLVisProfiel.bewaar('basis'); PLNav.tab('live'); setPidView('visueel'); 1`);
    await rust(500);
    const muis = (type, x, y, knop) => app.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: knop, clickCount: 1 });
    const sleep = async (sel, dx) => {
      const p = await app.ev(`(function(){ const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x:r.left+r.width/2, y:(Math.max(r.top,0)+Math.min(r.bottom,innerHeight))/2 }; })()`);
      await muis('mousePressed', p.x, p.y, 1);
      if (dx) await muis('mouseMoved', p.x + dx, p.y, 1);
      await muis('mouseReleased', p.x + dx, p.y, 0); await rust(150);
    };
    const toetsaan = async k => { for (const type of ['keyDown', 'keyUp']) await app.cdp('Input.dispatchKeyEvent', { type, key: k, code: k }); await rust(150); };
    const prof = () => app.ev('PLVisueel.profiel()');
    const rij = await app.ev('PLVisProfiel.ronde(detectEngineType())'), na = (id, n) => rij[(rij.indexOf(id) + n + rij.length) % rij.length];
    const open = () => app.ev(`[...document.querySelectorAll('dialog[open], .g-blad, [role="dialog"]')].filter(e=>e.getClientRects().length).length`);
    const vensters = await open();

    await sleep('.vis', -120); toets('naar links slepen: volgende weergave', await prof() === na('basis', 1), await prof());
    toets('de klik na het slepen opent geen keuzelijst', await open() === vensters);
    await sleep('.vis', 120); toets('naar rechts slepen: terug', await prof() === 'basis', await prof());
    await toetsaan('ArrowRight'); toets('pijltje rechts: volgende', await prof() === na('basis', 1), await prof());
    await toetsaan('ArrowLeft'); toets('pijltje links: terug', await prof() === 'basis', await prof());
    await app.ev(`document.body.insertAdjacentHTML('beforeend','<input id="px" style="position:fixed;top:0;left:0">'); document.getElementById('px').focus(); 1`);
    await toetsaan('ArrowRight'); toets('in een invoerveld wisselt een pijltje niets', await prof() === 'basis', await prof());
    await app.ev(`document.getElementById('px').remove(); document.body.insertAdjacentHTML('beforeend','<div id="pv" style="position:fixed;inset:0;z-index:99999"></div>'); 1`);
    await toetsaan('ArrowRight'); toets('achter een venster ook niet', await prof() === 'basis', await prof());
    await app.ev(`document.getElementById('pv').remove(); 1`);
    await sleep('#visp-midden', 0); toets('een gewone klik wisselt niet en opent wél de keuzelijst', await prof() === 'basis' && await open() > vensters, await prof() + ' ' + await open());

    await app.ev(`PLNav.tab('auto'); PLRond.modus('rond'); 1`); await rust(200);
    await app.ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close()); document.querySelectorAll('[role="dialog"]').forEach(d=>d.remove()); PLNav.tab('live'); setPidView('slim'); 1`); await rust(500);
    const dia = () => app.ev('PLRond.staat().i'), n = await app.ev('PLRond.staat().dias.length');
    let i = await dia();
    await sleep('#rondDia', -120); toets('Slim: slepen gaat naar de volgende groep', await dia() === (i + 1) % n, i + ' → ' + await dia());
    i = await dia();
    await toetsaan('ArrowLeft'); toets('Slim: pijltje links gaat terug', await dia() === (i - 1 + n) % n, i + ' → ' + await dia());
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log(fouten ? '\nbproef-muis: ' + fouten + ' FOUT\n' : '\nbproef-muis: goed\n'); process.exit(fouten ? 1 : 0);
})().catch(e => { console.error('bproef-muis brak af: ' + e.message); process.exit(1); });
