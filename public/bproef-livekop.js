// bproef-livekop.js — de kop van Overzicht en Slim: de ring op de weg (27-12-2026)
//
//   1. de ring zegt wat de rijen eronder zeggen, en gaat mee als er iets verandert
//   2. uit beeld geschoven: een smalle balk onder de topbalk, met hetzelfde oordeel
//   3. de ring in Slim heeft de kleur van zijn dia, de stip in beeld is de afteller
//   4. de weg hoort bij de kop: niet op Visueel, Mijn dashboard of een leeg scherm
//   5. Compact/Ruim staat onder Sensoren en werkt daar
//
// Draaien vanuit public/:  node bproef-livekop.js   (exit 0 = goed)
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
const z = ms => new Promise(r => setTimeout(r, ms));
let fouten = 0;
const toets = (n, ok, extra) => { console.log((ok ? '  ok  ' : '  FOUT ') + n + (ok || extra === undefined ? '' : ' — ' + JSON.stringify(extra))); if (!ok) fouten++; };

(async () => {
  console.log('bproef-livekop.js — de ring boven Overzicht en Slim\n');
  const app = await startApp({ root: __dirname });
  try {
    await app.venster(412, 892, 1);
    await app.ev(`plDemoZonderLogin(); setTimeout(() => startDemoCar(0), 700); 1`); await z(5000);
    await app.ev(`document.head.insertAdjacentHTML('beforeend','<style>.g-toast,.plh-tip,.g-wenk-hand{display:none!important}</style>'); bevindingenZet(false); PLNav.tab('live'); setPidView('overzicht'); 1`); await z(800);
    const ring = `(function(){ ovzBij(); const h=document.getElementById('ovzHeld'); return { k:h.dataset.k, t:document.getElementById('ovzOordeel').textContent, n:document.getElementById('ovzTel').textContent, rijen:document.querySelectorAll('#gGrid .ovz-vak > .gc').length, snel:h.querySelector('.g-lv-z b').textContent, gv:document.getElementById('gv-010D').textContent, kleur:getComputedStyle(h.querySelector('.g-lv-ring'),'::after').borderTopColor }; })()`;
    await app.ev(`stopPoll(); window._echtOordeel=window.pidOordeel; window.pidOordeel=()=>'ok'; [...activePIDs].forEach(p=>{ if(pidVals[p]!==undefined) applyG(p, pidVals[p]); }); 1`);
    const ok = await app.ev(ring);
    toets('alles goed: de ring is groen en telt de rijen', ok.k === 'ok' && ok.t === 'Alles normaal' && +ok.n === ok.rijen && ok.rijen > 5, ok);
    toets('snelheid in de kop is die van de rij', ok.snel === ok.gv && ok.snel !== '—', ok);
    const let1 = await app.ev(`(function(){ window.pidOordeel=(d,v,p)=>p==='0105'?'warn':'ok'; applyG('0105', 108); return ${ring}; })()`);
    toets('één rij oranje: de ring wordt oranje', let1.k === 'let' && let1.t === '1 vraagt aandacht' && let1.kleur !== ok.kleur, let1);
    const leeg = await app.ev(`(function(){ const k=[...document.querySelectorAll('#gGrid .gc')]; k.forEach(c=>{ c.classList.remove('warn','danger'); c.classList.add('stale'); }); const r=${ring}; return r; })()`);
    toets('alleen oude waarden: geen "Alles normaal"', leeg.k === 'stil' && !/normaal/.test(leeg.t), leeg);

    await app.ev(`[...document.querySelectorAll('#gGrid .gc')].forEach(c=>c.classList.remove('stale')); applyG('0105', 108); ovzBij(); 1`);
    for (const [b, h] of [[412, 892], [844, 390]]) {
      await app.venster(b, h, 1); await z(500);
      const balk = `(function(){ const x=document.getElementById('ovzBalk'), r=x.getBoundingClientRect(), t=document.querySelector('.topbar').getBoundingClientRect(); return { aan:getComputedStyle(x).visibility==='visible', tekst:x.textContent, top:Math.round(r.top), onder:Math.round(t.bottom), breed:Math.round(r.right-r.left), op:document.elementFromPoint(60, r.top+12)?.closest('#ovzBalk')!==null }; })()`;
      const boven = await app.ev(`document.scrollingElement.scrollTop=0; document.querySelector('.tb').scrollTop=0; 1`).then(() => z(300)).then(() => app.ev(balk));
      const weg = await app.ev(`document.scrollingElement.scrollTop=500; document.querySelector('.tb').scrollTop=400; 1`).then(() => z(400)).then(() => app.ev(balk));
      toets(b + '×' + h + ': bovenaan geen balk', !boven.aan, boven);
      toets(b + '×' + h + ': ring uit beeld, dan de smalle balk onder de topbalk, over de rijen heen', weg.aan && weg.op && Math.abs(weg.top - weg.onder) <= 2 && weg.breed >= b - 20 && /1 vraagt aandacht/.test(weg.tekst) && /km\/h/.test(weg.tekst), weg);
    }
    await app.venster(412, 892, 1);
    await app.ev(`document.scrollingElement.scrollTop=0; document.querySelector('.tb').scrollTop=0; setPidView('slim'); 1`); await z(700);
    const slim = await app.ev(`(function(){ const i=PLRond.staat().dias.findIndex(d=>d.pids.includes('0105')); for(let k=0;k<12 && PLRond.staat().i!==i;k++) PLRond.stap(1);
      Object.keys(pidVals).forEach(p=>{ _pidLastUpd[p]=Date.now(); }); PLRond.bij('0105', 90); PLDash.bouw();
      const h=document.getElementById('rondBoven'), st=[...document.querySelectorAll('.g-lv-stip')];
      const r={ i, let:h.dataset.k, stippen:st.length, dias:PLRond.staat().dias.length, plek:st.findIndex(x=>x.id==='rondVoort') };
      window.pidOordeel=()=>'ok'; PLDash.bouw(); r.ok=document.getElementById('rondBoven').dataset.k; return r; })()`);
    toets('Slim: de ring is oranje op de dia met de waarschuwing, en groen als die weg is', slim.let === 'let' && slim.ok === 'ok', slim);
    toets('een stip per dia, en de stip van deze dia is de afteller', slim.stippen === slim.dias && slim.plek === slim.i, slim);

    const land = `document.body.classList.contains('g-live') && getComputedStyle(document.querySelector('.g-lv-land')).display==='block'`;
    const waar = await app.ev(`(function(){ const r={ slim:${land} }; PLRond.modus('dash'); r.dash=${land}; PLRond.modus('rond'); setPidView('visueel'); r.visueel=${land}; setPidView('overzicht'); r.ovz=${land};
      const bewaard=[...activePIDs]; activePIDs.clear(); renderGauges(); r.leeg=${land}; bewaard.forEach(p=>activePIDs.add(p)); renderGauges(); return r; })()`);
    toets('de weg staat er bij Overzicht en Slim', waar.slim && waar.ovz, waar);
    toets('en niet bij Visueel, Mijn dashboard of een leeg scherm', !waar.visueel && !waar.dash && !waar.leeg, waar);

    const dicht = await app.ev(`(function(){ document.body.classList.add('pl-kenner'); document.getElementById('tbSensoren').click(); const v=document.querySelector('#slPanel .sk-dicht'), k=[...v.querySelectorAll('button')]; v.scrollIntoView();
      const r={ hoog:Math.round(k[1].getBoundingClientRect().height), zicht:k[1].getClientRects().length>0, inOvz:document.querySelectorAll('#gGrid .ovz-dicht').length };
      k[1].click(); r.ruim=document.getElementById('gGrid').classList.contains('ovz-ruim'); r.aan=k[1].getAttribute('aria-pressed'); k[0].click(); r.terug=!document.getElementById('gGrid').classList.contains('ovz-ruim'); return r; })()`);
    toets('Compact/Ruim staat onder Sensoren, is goed te raken en werkt', dicht.zicht && dicht.hoog >= 44 && dicht.ruim && dicht.aan === 'true' && dicht.terug && dicht.inOvz === 0, dicht);
    if (process.env.KIJK) await app.schermafdruk(process.env.KIJK);
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3));
  } finally { await app.stop(); }
  console.log('\nbproef-livekop: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.log('  FOUT proef brak af — ' + (e && e.stack || e)); process.exit(1); });
