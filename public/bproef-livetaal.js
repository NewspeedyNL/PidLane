// bproef-livetaal.js — Live spreekt dezelfde taal als de rest (27-12-2026)
//
//   1. geen emoji meer in Overzicht, Slim en de kaart onder de meter: lijniconen
//   2. getallen met een komma, zoals Visueel al deed; fv() zelf houdt de punt
//      (die gaat de AI-prompt, het logboek en de PDF in)
//   3. Privacy belooft "Alles wissen": dan staat die knop er ook
//
// Draaien vanuit public/:  node bproef-livetaal.js   (exit 0 = goed)
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
const z = ms => new Promise(r => setTimeout(r, ms));
let fouten = 0;
const toets = (n, ok, extra) => { console.log((ok ? '  ok  ' : '  FOUT ') + n + (ok || !extra ? '' : ' — ' + extra)); if (!ok) fouten++; };

(async () => {
  console.log('bproef-livetaal.js — iconen, komma\'s en de wisknop\n');
  const app = await startApp({ root: __dirname });
  try {
    await app.venster(360, 740, 1);
    await app.ev(`plDemoZonderLogin(); setTimeout(() => startDemoCar(0), 700); 1`);
    await z(6500);
    const kijk = async naam => {
      const r = await app.ev(`(function(){ const e = document.getElementById('pane-live'), t = e.innerText;
        return { emoji: (t.match(/[\\u{1F300}-\\u{1FAFF}\\u23F8\\u23FA\\u2699\\u25B6]/gu) || []).join(' '), punt: (t.match(/\\b\\d+\\.\\d+\\b/g) || []).join(' '),
                 komma: (t.match(/\\b\\d+,\\d+\\b/g) || []).length, iconen: e.querySelectorAll('.g-ic').length, breed: document.documentElement.scrollWidth <= innerWidth }; })()`);
      toets(naam + ': geen emoji, wel lijniconen', r.emoji === '' && r.iconen > 0, JSON.stringify(r));
      if (process.env.KIJK) await app.schermafdruk(process.env.KIJK + '/lt_' + naam + '.png');
      return r;
    };
    // De bevindingenkaart is een eigen onderdeel en hangt af van het toeval in de demo.
    await app.ev(`document.head.insertAdjacentHTML('beforeend','<style>.pl-corr,#corrBalk,#correlatieBalk{display:none!important}</style>'); bevindingenZet(false); 1`);
    await app.ev(`PLNav.tab('live'); setPidView('overzicht'); 1`); await z(1500);
    const o = await kijk('overzicht');
    toets('Overzicht: getallen met een komma, nergens een punt', o.komma > 0 && o.punt === '', JSON.stringify(o));
    toets('fv() houdt de punt, fvNL() geeft de komma', await app.ev(`fv(14.07,'0142') === '14.07' && fvNL(14.07,'0142') === '14,07' && fvNL(null) === '—'`) === true);
    await app.ev(`setPidView('slim'); PLRond.pauze(); 1`); await z(1500);
    const s = await kijk('slim');
    toets('Slim: geen getal met een punt', s.punt === '', JSON.stringify(s));
    await app.ev(`setPidView('visueel'); 1`); await z(1500);
    await kijk('visueel');
    const p = await app.ev(`(function(){ let n = 0; const oud = PLSchoon.start; PLSchoon.start = () => { n++; }; openPrivacy();
      const k = document.getElementById('privWis'), t = document.getElementById('privacyOv').innerText; if (k) k.click(); PLSchoon.start = oud;
      const uit = { knop: k && k.textContent, belofte: /"Alles wissen" hieronder/.test(t), n }; document.getElementById('privacyOv').remove(); return uit; })()`);
    toets('Privacy: de beloofde knop Alles wissen staat er en werkt', p.belofte && p.knop === 'Alles wissen' && p.n === 1, JSON.stringify(p));
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\nbproef-livetaal: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.log('  FOUT proef brak af — ' + (e && e.stack || e)); process.exit(1); });
