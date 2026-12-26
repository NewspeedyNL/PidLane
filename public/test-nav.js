// ══════════════════════════════════════════════════════════════════
// test-nav.js — de regels achter de onderbalk en de garagemodus (PLNav)
// ──────────────────────────────────────────────────────────────────
// WAAROM DIT BESTAAT (29-09-2026)
// De onderbalk vervangt ☰ en 🏠. Vier regels bepalen wat de klant ziet, en
// elk ervan kan stil verkeerd gaan zonder dat er iets breekt:
//   • welke tab oplicht (een tab die "Mijn auto" zegt terwijl je in een
//     rapport zit, is precies de verwarring die hier weg moest);
//   • wie de garagemodus krijgt zonder erom te vragen (een Play-reviewer
//     in de demo hoort de eenvoudige app te zien);
//   • dat een eigen keuze de standaard verslaat, in beide richtingen;
//   • dat de balk wegblijft zolang er niemand ingelogd is.
// Plus de statustekst die de chip "Systeem" verving (pidlane-uihelpers.js).
//
// Laadt de echte pidlane-nav.js en knipt sysTekst() uit pidlane-uihelpers.js.
// Draaien vanuit public/:  node test-nav.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const vm = require('vm');

let fout = 0, n = 0;
function eis(wat, waar, uitleg) {
  n++;
  if (waar) console.log('  ok    ' + wat);
  else { fout++; console.log('  FAAL  ' + wat + (uitleg ? ' — ' + uitleg : '')); }
}

// De module start zichzelf bij DOMContentLoaded; met readyState 'loading'
// en een lege addEventListener draait hij niet — we willen alleen de kern.
const ctx = {
  window: {}, console: console,
  document: { readyState: 'loading', addEventListener: function () {} }
};
ctx.window.window = ctx.window;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/pidlane-nav.js', 'utf8'), ctx, { filename: 'pidlane-nav.js' });
const N = ctx.window.PLNav;
if (!N || !N._kern) { console.log('FAAL PLNav hangt zijn kern niet meer naar buiten'); process.exit(1); }
const K = N._kern;

console.log('\n1. Welke tab licht op');
eis('startscherm in beeld → Mijn auto', K.welkeTab({ welkom: true }) === 'auto');
eis('niets erboven → Live', K.welkeTab({}) === 'live');
eis('rapportenoverzicht open, ook boven het startscherm → Rapporten', K.welkeTab({ welkom: true, rapporten: true }) === 'rapporten');
eis('Meer open wint van alles', K.welkeTab({ welkom: true, rapporten: true, meer: true }) === 'meer');

console.log('\n2. Wie krijgt de garagemodus vanzelf');
eis('een klant niet', K.garageStandaard(true, true) === false);
eis('beheer of personeel ook niet (02-10-2026: iedereen begint rustig)', K.garageStandaard(true, false) === false);
eis('de demo zonder login niet  <- dat ziet een Play-reviewer', K.garageStandaard(false, false) === false);

console.log('\n3. Een eigen keuze wint van de standaard');
eis('klant zet hem aan → aan', K.garageAan('1', false) === true);
eis('beheer zet hem uit → uit', K.garageAan('0', true) === false);
eis('niets gekozen → de standaard', K.garageAan(null, true) === true && K.garageAan(null, false) === false);
eis('rommel in de opslag → de standaard, niet "aan"', K.garageAan('ja', false) === false);

console.log('\n3a. Het niveau (26-12-2026)');
eis('niets gekozen → bestuurder', K.niveauUit(false, null) === 'bestuurder' && K.niveauUit(false, 'bestuurder') === 'bestuurder');
eis('basis kenner → kenner', K.niveauUit(false, 'kenner') === 'kenner');
eis('de garagemodus wint van elke basis', ['bestuurder', 'kenner', 'garage', null].every(b => K.niveauUit(true, b) === 'garage'));
eis('basis garage met de garagemodus uit is geen garage', K.niveauUit(false, 'garage') === 'kenner');
eis('vanaf kenner: kenner en garage wel, bestuurder niet', K.vanafNiveau('kenner', 'kenner') && K.vanafNiveau('garage', 'kenner') && !K.vanafNiveau('bestuurder', 'kenner'));
eis('alleen garage: een kenner niet', !K.vanafNiveau('kenner', 'garage') && K.vanafNiveau('garage', 'garage'));

console.log('\n3b. De kop van het startscherm verdwijnt na 10 s (27-10-2026)');
{
  const klassen = new Set();
  const kop = { classList: { add: k => klassen.add(k), remove: k => klassen.delete(k) } };
  let wacht = [];
  const plan = (f, ms) => { const t = { f, ms }; wacht.push(t); return t; };
  const wis = t => { wacht = wacht.filter(x => x !== t); };
  const k = K.maakKop(kop, plan, wis);
  k.toon();
  eis('direct na een herkenning staat de kop er', !klassen.has('pl-kop-weg'));
  eis('de timer staat op 10 s', wacht.length === 1 && wacht[0].ms === 10000 && K.KOP_MS === 10000);
  wacht.shift().f();
  eis('na 10 s is hij weg', klassen.has('pl-kop-weg'));
  k.toon();
  eis('een volgende herkenning brengt hem terug', !klassen.has('pl-kop-weg') && wacht.length === 1);
  k.toon();
  eis('twee herkenningen kort na elkaar: één timer, opnieuw 10 s', wacht.length === 1);
}

console.log('\n4. Wanneer staat de balk er');
eis('niet ingelogd, geen demo → geen balk', K.balkZichtbaar({}) === false);
eis('ingelogd → balk', K.balkZichtbaar({ ingelogd: true }) === true);
eis('demo zonder login → balk', K.balkZichtbaar({ demo: true }) === true);
eis('een dashboard onder de balk open → geen balk', K.balkZichtbaar({ ingelogd: true, dashboard: true }) === false);

console.log('\n5. De dashboards waarvoor de balk wijkt bestaan echt');
const bronnen = ['pidlane-koopcheck.js'].map(function (f) { return fs.readFileSync(__dirname + '/' + f, 'utf8'); }).join('\n');
// Sinds 19-11-2026 krijgen de checkpagina's hun laag van de gedeelde klasse
// .plc-ov (PLCheck.ov, pidlane-checkopmaak.js): die z-index uitrekenen.
const CSS = fs.readFileSync(__dirname + '/pidlane.css', 'utf8') + fs.readFileSync(__dirname + '/pidlane-stijl.css', 'utf8');
const zModal = Number((CSS.match(/--z-modal:\s*(\d+)/) || [])[1]);
const zCheck = (function () {
  const r = (CSS.match(/\.plc-ov \{[^}]*z-index:([^;]+);/) || [])[1] || '';
  const c = r.match(/calc\(var\(--z-modal\)\s*-\s*(\d+)\)/);
  return c ? zModal - Number(c[1]) : Number(r);
})();
// Andersom: elke checkpagina op de gedeelde laag (PLCheck.ov) staat in de lijst,
// anders staat de balk (9550) over die pagina (9520) heen. Met .plc-boven ligt
// hij in de modal-band, dus al boven de balk.
(bronnen.match(/ov\.id='([A-Za-z]+)'[\s\S]{0,200}?PLCheck\.ov\(ov\)(?!\.classList\.add\('plc-boven'\))/g) || []).forEach(function (t) {
  const id = t.match(/ov\.id='([A-Za-z]+)'/)[1];
  eis(id + ' ligt op de gedeelde laag en de balk wijkt ervoor', K.ONDER_DE_BALK.indexOf(id) >= 0, 'ONDER_DE_BALK: ' + K.ONDER_DE_BALK.join(', '));
});
K.ONDER_DE_BALK.forEach(function (id) {
  let m = bronnen.match(new RegExp("ov\\.id='" + id + "'[\\s\\S]{0,200}?z-index:(\\d+)"));
  if (!(zCheck > 0)) { eis(id + ': de laag van .plc-ov is te lezen', false, 'z-index niet gevonden in pidlane.css'); return; }
  if (!m && new RegExp("ov\\.id='" + id + "'[\\s\\S]{0,200}?PLCheck\\.ov\\(ov\\)").test(bronnen)) m = [null, String(zCheck)];
  eis(id + ' bestaat en ligt onder de balk (9550)', !!m && Number(m[1]) < 9550, m ? 'z-index ' + m[1] : 'niet gevonden');
});

console.log('\n6. De statusregel (pidlane-uihelpers.js)');
{
  const bron = fs.readFileSync(__dirname + '/pidlane-uihelpers.js', 'utf8');
  const i = bron.indexOf('function sysTekst(s){');
  if (i < 0) { eis('sysTekst() bestaat', false); }
  else {
    const j = bron.indexOf('\n}', i);
    const sysTekst = new Function(bron.slice(i, j + 2) + '\nreturn sysTekst;')();
    eis('niet verbonden zegt dat', sysTekst({ verbonden: false, ai: true }) === 'Niet verbonden');
    eis('verbonden met een bekende auto → de naam', sysTekst({ verbonden: true, ai: true, naam: 'Mazda CX-5' }) === 'Mazda CX-5');
    eis('verbonden zonder naam → Verbonden', sysTekst({ verbonden: true, ai: true, naam: '' }) === 'Verbonden');
    eis('AI weg gaat vóór de naam: dat is wat er mis is', sysTekst({ verbonden: true, ai: false, naam: 'Mazda CX-5' }) === 'AI niet bereikbaar');
    const k = bron.indexOf('function sysKop(s){');
    const sysKop = new Function(bron.slice(k, bron.indexOf('\n}', k) + 2) + '\nreturn sysKop;')();
    const o = (e) => sysKop({ verbonden: true, ernst: e });
    eis('het oordeel boven het statusvenster volgt de ergste regel, met de ring mee', [0, 1, 2].map(e => o(e).k).join() === 'ok,let,rood' && o(0).t === 'Alles in orde' && o(1).t !== o(0).t && o(2).t !== o(1).t);
    eis('zonder verbinding nooit "Alles in orde"', sysKop({ verbonden: false, ernst: 0 }).t === 'Niet verbonden' && sysKop({ demo: true, ernst: 0 }).t === 'Demo');
    eis('demo zegt Demo, ook zonder verbinding', sysTekst({ demo: true, verbonden: false }) === 'Demo');
  }
}

console.log('\n6b. Nooit een VIN in de statusregel');
{
  const bron = fs.readFileSync(__dirname + '/pidlane-uihelpers.js', 'utf8');
  const i = bron.indexOf('function sysNaam(tag, merk, model){');
  if (i < 0) { eis('sysNaam() bestaat', false); }
  else {
    const j = bron.indexOf('\n}', i);
    const sysNaam = new Function(bron.slice(i, j + 2) + '\nreturn sysNaam;')();
    eis('een VIN wordt merk en model  <- gezien op 29-09-2026: JMZKF6W7600766507 bovenin',
      sysNaam('JMZKF6W7600766507', 'Mazda', 'CX-5') === 'Mazda CX-5', sysNaam('JMZKF6W7600766507', 'Mazda', 'CX-5'));
    eis('een VIN zonder merk wordt leeg, niet de VIN', sysNaam('JMZKF6W7600766507', '', '') === '');
    eis('een gewone naam blijft staan', sysNaam('DEMO — Mazda CX-5', 'Mazda', 'CX-5') === 'DEMO — Mazda CX-5');
    eis('geen naam → merk en model', sysNaam('', 'Mazda', 'CX-5') === 'Mazda CX-5');

    // 06-10-2026: de VIN stond ook rechtsboven, in de tooltip van de
    // voertuigchip en de ingeklapte voertuigkop — die lezen #vtag.dataset.naam.
    // showVtag() zelf hoort dus geen VIN als naam te bewaren.
    const a = bron.indexOf('function showVtag(t){'), b = bron.indexOf('\n}', a);
    if (a < 0) { eis('showVtag() bestaat', false); }
    else {
      const el = { style: {}, dataset: {}, innerHTML: '' };
      const maak = (vi) => new Function('document', 'vehicleInfo', 'dossierPct', 'situatieChipHtml', 'updateTopbarStatus',
        bron.slice(i, j + 2) + '\n' + bron.slice(a, b + 2) + '\nreturn showVtag;')(
        { getElementById: () => el }, vi, () => 50, () => '', () => {});
      maak({ merk: 'Mazda', model: 'CX-5', vin: 'JMZKF6W7600766507' })('JMZKF6W7600766507');
      eis('showVtag met een VIN bewaart merk en model als naam', el.dataset.naam === 'Mazda CX-5', el.dataset.naam);
      maak({ merk: 'Onbekend', model: '', vin: 'JMZKF6W7600766507' })('JMZKF6W7600766507');
      eis('…zonder merk "Voertuig", niet de VIN en niet "Onbekend"', el.dataset.naam === 'Voertuig', el.dataset.naam);
      maak({ merk: 'Mazda', model: 'CX-5' })('DEMO — Mazda CX-5');
      eis('TEGENPROEF: een gewone naam blijft staan', el.dataset.naam === 'DEMO — Mazda CX-5', el.dataset.naam);
      const bt = fs.readFileSync(__dirname + '/pidlane-bt.js', 'utf8');
      eis('updateVehicleCard() geeft niet meer als eerste de VIN mee', !/showVtag\(vehicleInfo\.vin\s*\|\|/.test(bt));
    }
  }
}

console.log('\n7. Elke tab in index.html hoort bij een tab die welkeTab() kan geven');
{
  const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
  const tabs = []; html.replace(/class="pl-nav-tab" data-tab="([a-z]+)"/g, function (_, t) { tabs.push(t); });
  eis('vier tabs', tabs.length === 4, tabs.join(','));
  const kan = ['auto', 'live', 'rapporten', 'meer'];
  eis('dezelfde vier als welkeTab() kent', tabs.slice().sort().join() === kan.slice().sort().join(), tabs.join(','));
  eis('de teller van het rapportarchief staat op de tab Rapporten', /data-tab="rapporten"[\s\S]{0,400}id="bnRepCnt"/.test(html));
}

console.log('\n' + (fout ? fout + ' van ' + n + ' FAAL' : 'Alle ' + n + ' goed'));
process.exit(fout ? 1 : 0);
