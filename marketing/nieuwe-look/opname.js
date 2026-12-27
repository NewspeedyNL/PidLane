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
const OUD = process.env.OUD || '648b8bf';   // main van vóór de hele ombouw (ontwerp/VOORTGANG.md)
const z = ms => new Promise(r => setTimeout(r, ms));
// Testbalk, tips en losse meldingen horen niet in het filmpje.
const KAAL = `document.head.insertAdjacentHTML('beforeend','<style>#bronBanner,.g-toast,.g-wenk,.g-wenk-hand{display:none!important}*::-webkit-scrollbar{display:none}</style>');1`;
// De CX-5 geeft zijn banden via eigen sensoren; de demo heeft die niet, dus zetten we ze hier (zelfde waarden als bproef-banden.js).
const BANDEN = `(function(){
  const n={'222A05':'Bandenspanning voor-links','222A06':'Bandenspanning voor-rechts','222A07':'Bandenspanning achter-links','222A08':'Bandenspanning achter-rechts','222A0A':'Bandtemperatuur voor-links','222A0B':'Bandtemperatuur voor-rechts','222A0C':'Bandtemperatuur achter-links','222A0D':'Bandtemperatuur achter-rechts'};
  PLEigen.zet(Object.keys(n).map(c=>({code:c,naam:n[c],ecu:'720',formule:/spanning/.test(n[c])?'((A*1373)/1000)*0.145037738':'A-50',eenheid:/spanning/.test(n[c])?'psi':'°C'})),'CX-5');
  [['222A05',2.33],['222A06',2.33],['222A07',2.40],['222A08',2.40],['222A0A',24],['222A0B',25],['222A0C',23],['222A0D',24]].forEach(x=>updPID(x[0],x[1]));
  PLBanden.open(); })()`;
const VERBIND = `document.getElementById('loginOv').classList.add('hidden'); document.getElementById('connOv').classList.remove('hidden')`;
const SCHERMEN = [
  ['home', `PLNav.tab('auto')`, 2500],
  ['slim', `PLNav.tab('live'); setPidView('slim'); for(let i=0;i<20&&PLRond.staat().dias[PLRond.staat().i].id!=='motor';i++) PLRond.stap(1)`, 2500],
  ['check', `PLNav.tab('auto'); document.getElementById('plCheckBtn').click()`, 11000],
  ['banden', `PLFoutcodes.sluit(); ${BANDEN}`, 1500],
  ['sensoren', `PLBanden.sluit(); PLNav.tab('live'); document.getElementById('tbSensoren').click()`, 1800],
];
async function neem(root, map) {
  fs.mkdirSync(map, { recursive: true });
  const a = await startApp({ root });
  try {
    await a.venster(412, 892, 2);
    await z(1500); await a.ev(KAAL); await a.ev(VERBIND + ';1'); await z(1500);
    await a.schermafdruk(path.join(map, 'verbinden.png'));
    await a.ev(`document.getElementById('connOv').classList.add('hidden');plDemoZonderLogin();setTimeout(()=>startDemoCar(0),700);1`);
    await z(6500);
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
