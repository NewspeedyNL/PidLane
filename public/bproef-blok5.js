// ══════════════════════════════════════════════════════════════════
// bproef-blok5.js — blok 5 draait in CI, niet meer in de app (06-12-2026)
// ──────────────────────────────────────────────────────────────────
// Tot 06-12-2026 draaide blok 5 bij elke testrun op het toestel, en elke
// oplevering moest er een proef bij zetten. Dat model is weg: de app neemt
// een rit op en de Worker beantwoordt de ritvragen. Wat blok 5 wél goed deed
// (een proef per bevinding die de app zelf kan nagaan) blijft, maar hier: in
// de échte index.html in Chromium, zonder auto, op elke PR.
//
// Wat hier telt: een FOUT is rood, behalve wat in BEKEND_ROOD staat (#778). LET OP is groen — zonder auto zegt een
// proef eerlijk dat hij een rit nodig heeft, en dat is geen fout (CLAUDE.md:
// een test die altijd rood staat wordt genegeerd). Een proef die niet
// terugkomt binnen PER_PROEF_MS is ook rood: een hangende proef is een fout
// die anders de hele job laat wachten.
//
// TEGENPROEF: deel 2 zet een proef in de lijst die FOUT geeft en eentje die
// gooit, en kijkt of de teller ze allebei vangt.
// Draaien:  node bproef-blok5.js   (vanuit public/)
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));

const PER_PROEF_MS = 20000;
// BEKEND ROOD (#778). Op 06-12-2026 gaven deze 11 al FOUT zonder auto, ook op
// main van vóór deze runner. Ze tellen als LET OP zodat een NIEUWE FOUT rood
// wordt. Een proef hieruit die niet meer FOUT geeft maakt deze proef rood:
// haal hem dan van de lijst (anders groeit hij stil weer vol). Sleutel is het
// begin van de naam.
const BEKEND_ROOD = [
  'De batterijmeting loopt bij de beheerder en heeft monsters',
  'De drie schermtimers hangen aan PLRust',
  'Oordeel van de app: één meting over de alarmgrens is let op',
  'Rondgang: pedaal → gasklep → belasting op één plaat',
  'Verzamelscherm: een rit telt als meting',
  'Verzamelscherm: een koelwaterpiek onderweg staat bij "Valt op"',
  'Slim visueel heeft zes weergaven en Volgende loopt ze rond',
  'Slim visueel: de accu rechtsboven, een autootje voor de banden',
  'Onderbalk, Check mijn auto en de vier tegels staan er',
  'De live-log komt werkelijk aan in D1',
  'De kaartmaker hangt erin en laat geen scanvlag achter'
];
const bekend = (naam) => BEKEND_ROOD.find((b) => String(naam).indexOf(b) === 0);
let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}

// Draait de lijst in de pagina. Geeft per proef { naam, issue, staat, detail }.
// Met `eigen` draait alleen die lijst (de tegenproef), anders PROEVEN_B5.
const DRAAI = (eigen) => `(async function(){
  await PLBlok5.laad();
  const lijst = ${eigen || 'PLBlok5.proeven().slice()'}, uit = [];
  for (const p of lijst) {
    let staat, detail = '';
    try {
      const r = await Promise.race([
        Promise.resolve().then(function () { return p.proef(); }),
        new Promise(function (_, nee) { setTimeout(function () { nee(new Error('hing langer dan ${PER_PROEF_MS} ms')); }, ${PER_PROEF_MS}); })
      ]);
      if (r && r.staat) { staat = r.staat; detail = String(r.detail || ''); }
      else { staat = 'ok'; detail = typeof r === 'string' ? r : ''; }
    } catch (e) { staat = 'FOUT'; detail = (e && e.message) || String(e); }
    uit.push({ naam: p.naam, issue: p.issue, staat: staat, detail: detail.slice(0, 300) });
  }
  return JSON.stringify(uit);
})()`;

(async () => {
  let app;
  try { app = await startApp({ root: path.join(__dirname) }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  try {
    console.log('\n1. Elke proef uit PROEVEN_B5, in de echte app');
    const uit = JSON.parse(await app.ev(DRAAI()));
    toets('de lijst is niet leeg', uit.length > 0, String(uit.length));
    const tel = {};
    uit.forEach(function (x) { tel[x.staat] = (tel[x.staat] || 0) + 1; });
    console.log('      ' + uit.length + ' proeven: ' + Object.keys(tel).map(function (k) { return tel[k] + ' ' + k; }).join(', '));
    uit.forEach(function (x) {
      if (x.staat === 'FOUT' && bekend(x.naam)) console.log('  bekend rood (#778)  ' + x.issue + ' ' + x.naam + ' — ' + x.detail.slice(0, 140));
      else if (x.staat === 'FOUT') toets(x.issue + ' ' + x.naam, false, x.detail);
      else if (x.staat === 'LET OP') console.log('  let op  ' + x.issue + ' ' + x.naam + ' — ' + x.detail.slice(0, 140));
    });
    BEKEND_ROOD.forEach(function (b) {
      const p = uit.filter(function (x) { return x.naam.indexOf(b) === 0; });
      toets('bekend rood staat nog in de lijst én is nog rood: ' + b, p.length === 1 && p[0].staat === 'FOUT',
        p.length ? 'staat nu ' + p[0].staat + ' — haal hem uit BEKEND_ROOD (#778)' : (p.length + ' proeven met dit begin — de naam veranderde'));
    });

    console.log('\n2. TEGENPROEF: een FOUT en een gooiende proef worden geteld');
    const nep = JSON.parse(await app.ev(DRAAI(`[
      { issue: '#0', naam: 'nep-fout', waarom: 'tegenproef', proef: function () { return { staat: 'FOUT', detail: 'bewust' }; } },
      { issue: '#0', naam: 'nep-gooit', waarom: 'tegenproef', proef: function () { throw new Error('bewust'); } }
    ]`)));
    toets('de nep-FOUT telt als FOUT', nep.some(function (x) { return x.naam === 'nep-fout' && x.staat === 'FOUT'; }), JSON.stringify(nep));
    toets('een proef die gooit telt als FOUT', nep.some(function (x) { return x.naam === 'nep-gooit' && x.staat === 'FOUT'; }), JSON.stringify(nep));
    toets('geen JS-fouten in de app', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }

  console.log('\nbproef-blok5: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.log('  FOUT bproef-blok5 brak af: ' + e.message); process.exit(1); });
