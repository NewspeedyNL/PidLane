// opname.js — beelden voor het filmpje "De nieuwe look": voor en na (27-12-2026)
//
// Dezelfde schermen uit twee versies van de echte app, in demomodus: de versie
// van vóór het nieuwe uiterlijk en de werkmap van nu. Geen mockups.
//   node marketing/nieuwe-look/opname.js
//   PAGINA=marketing/nieuwe-look/film.html node marketing/render-video.mjs marketing/nieuwe-look/pidlane-nieuwe-look.mp4
// Uitvoer: opname/voor/*.png en opname/na/*.png (niet in git).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execSync } = require('child_process');
const REPO = path.join(__dirname, '..', '..'), UIT = path.join(__dirname, 'opname');
const { startApp } = require(path.join(REPO, 'plbrowser.js'));
const OUD = process.env.OUD || '5705a57^';   // de laatste commit vóór "Nieuw uiterlijk"
const z = ms => new Promise(r => setTimeout(r, ms));
// Testbalk, tips en losse meldingen horen niet in het filmpje.
const KAAL = `document.head.insertAdjacentHTML('beforeend','<style>#bronBanner,.g-toast,.g-wenk,.g-wenk-hand{display:none!important}*::-webkit-scrollbar{display:none}</style>');1`;
const SCHERMEN = [
  ['meer', `PLNav.tab('auto'); PLNav.tab('meer')`, 1500],
  ['rapporten', `PLNav.tab('auto'); PLNav.tab('rapporten')`, 1500],
  ['check', `PLNav.tab('auto'); document.getElementById('plCheckBtn').click()`, 11000],
  ['accu', `PLFoutcodes.sluit(); PLAccu.open()`, 9000],
  ['winter', `PLAccu.sluit(); PLWinter.open()`, 2500],
];
async function neem(root, map) {
  fs.mkdirSync(map, { recursive: true });
  const a = await startApp({ root });
  try {
    await a.venster(412, 892, 2);
    await a.ev(`plDemoZonderLogin();setTimeout(()=>startDemoCar(0),700);1`);
    await z(6500);
    await a.ev(KAAL);
    for (const [naam, js, ms] of SCHERMEN) {
      await a.ev(js + ';1');
      await z(ms);
      await a.schermafdruk(path.join(map, naam + '.png'));
    }
  } finally { await a.stop(); }
}
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-oud-'));
  execSync(`git archive "${OUD}" public | tar x -C "${tmp}"`, { cwd: REPO });
  await Promise.all([neem(path.join(tmp, 'public'), path.join(UIT, 'voor')), neem(path.join(REPO, 'public'), path.join(UIT, 'na'))]);
  fs.rmSync(tmp, { recursive: true });
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
