// ══════════════════════════════════════════════════════════════════
// test-wizardtakken.js — de tegels op het startscherm landen op een echte tak
// ──────────────────────────────────────────────────────────────────
// WAAROM DIT BESTAAT (29-09-2026)
// De vier "Ik wil…"-tegels openen PLWizard niet op de eerste vraag maar
// meteen op hun eigen tak (PLWizard.open('storing') enz.). Een tegel die naar
// een knooppunt wijst dat niet bestaat, toont een leeg scherm: toonVraag()
// valt dan door naar toonPlan() met een halve opdracht. Dat zie je pas als
// iemand er in de auto op tikt.
//
// Wat hier bewaakt wordt:
//   1. elke tak wijst naar een knooppunt dat bestaat;
//   2. elke keuze in de boom leidt ergens heen: een volgend knooppunt, het
//      plan (next:null), of een module die bestaat (direct);
//   3. de tegels in index.html en de takken hier zijn dezelfde set;
//   4. de tak "onderweg" start de rit-monitor en de caravancoach meteen, en
//      de verbruiksvragen lopen door naar de bestaande verbruikstak.
//
// Laadt de echte pidlane-wizard.js met vm; niets van de boom is nagebouwd.
// Draaien vanuit public/:  node test-wizardtakken.js   (exit 0 = goed)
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

const ctx = { window: {}, console: console };
ctx.window.window = ctx.window;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/pidlane-wizard.js', 'utf8'), ctx, { filename: 'pidlane-wizard.js' });
const W = ctx.window.PLWizard;
if (!W || !W._boom || !W._takken) { console.log('FAAL PLWizard hangt zijn boom of takken niet meer naar buiten'); process.exit(1); }
const BOOM = W._boom, TAK = W._takken, MOD = W._modules;

console.log('\n1. Elke tak landt op een bestaand knooppunt');
Object.keys(TAK).forEach(function (t) {
  eis('tak ' + t + ' → ' + TAK[t].nu, !!BOOM[TAK[t].nu]);
});

console.log('\n2. Elke keuze leidt ergens heen');
let doodlopend = [];
Object.keys(BOOM).forEach(function (k) {
  const kn = BOOM[k];
  if (kn.type) { if (kn.next !== null && !BOOM[kn.next]) doodlopend.push(k + ' → ' + kn.next); return; }
  (kn.opt || []).forEach(function (o) {
    if (o.direct) { if (!MOD[o.direct]) doodlopend.push(k + ' / ' + o.t + ' → module ' + o.direct); }
    else if (o.next !== null && !BOOM[o.next]) doodlopend.push(k + ' / ' + o.t + ' → ' + o.next);
  });
});
eis('geen keuze wijst naar niets', doodlopend.length === 0, doodlopend.join('; '));

console.log('\n3. De tegels op het startscherm en de takken zijn dezelfde set');
// Sinds 06-11-2026 staan de tegels in Snel naar van pidlane-thuis.js (PLThuis.SNEL), niet meer in index.html.
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const thuisBron = fs.readFileSync(__dirname + '/pidlane-thuis.js', 'utf8');
const tegels = [];
thuisBron.replace(/PLNav\.tegel\('([a-z]+)'\)/g, function (_, t) { tegels.push(t); });
eis('er staan vier tegels', tegels.length === 4, tegels.join(','));
tegels.forEach(function (t) { eis('tegel ' + t + ' heeft een tak', !!TAK[t]); });

console.log('\n4. De tak onderweg');
const ow = BOOM.onderweg_wat.opt;
const direct = ow.filter(function (o) { return o.direct; }).map(function (o) { return o.direct; });
eis('rit-monitor en caravancoach starten meteen', direct.indexOf('monitor') > -1 && direct.indexOf('trekken') > -1, direct.join(','));
eis('de verbruiksvragen lopen door naar verbruik_nu', ow.filter(function (o) { return o.next === 'verbruik_nu'; }).length === 1 && !BOOM.verbruik_wat);
eis('de eerste vraag is of je iets trekt, met drie antwoorden', /trek/i.test(BOOM.onderweg_wat.v) && ow.length === 3);

console.log('\n5. Voorbereiden gaat niet meer over trekken');
eis('caravan staat onder Rit starten en niet ook onder Voorbereiden',
  BOOM.voorb_wat.opt.every(function (o) { return o.set.voorb !== 'caravan'; }));
eis('het plan voor een winterklaar-onderzoek bevat de klimaatcheck',
  W._plan({ doel: 'voorbereiding', voorb: 'winter', meting: 'stil' }).indexOf('klimaat') > -1);

console.log('\n6. Een functie die beheer uitzet, verdwijnt ook uit het plan');
{
  const uit = {};
  ctx.featOn = function (k) { return !uit[k]; };
  const job = { doel: 'storing', meting: 'monitor', lampje: 'soms' };
  const vol = { doel: 'conditie', diepte: 'volledig', meting: 'rit10' };
  eis('met alles aan staat de AI-analyse in het volledige plan', W._plan(vol).indexOf('aimonteur') > -1);
  uit.feat_ai_monteur = true;
  eis('feat_ai_monteur uit → de AI-analyse is weg  <- de schakelaar deed anders niets meer', W._plan(vol).indexOf('aimonteur') < 0);
  eis('bij een klacht horen Welk onderdeel?, de AI en de opname bij de uitslag, niet in het plan (26-12-2026)', !W._plan(job).some((k) => ['onderdeel', 'aimonteur', 'diep'].indexOf(k) > -1), W._plan(job).join());
  eis('foutcodes blijven: daar hoort geen schakelaar bij', W._plan(job).indexOf('dtc') === 0);
  const bekend = ['feat_ai_monteur','feat_deepdiag','feat_pidrecorder','feat_conditiecheck','feat_basiccheck','feat_onderhoud',
    'feat_koopcheck','feat_verbruik','feat_monitor','feat_caravan','feat_langerit','feat_seizoen','feat_ev'];
  const fuel = fs.readFileSync(__dirname + '/pidlane-fuel.js', 'utf8');
  const onbekend = Object.keys(W._feat).map(function (k) { return W._feat[k]; })
    .filter(function (f) { return fuel.indexOf(f + ':') < 0; });
  eis('elke schakelaar die de wizard volgt bestaat in FEATURE_TOGGLES', onbekend.length === 0, onbekend.join(','));
  eis('en in de lijst die beheer.html toont', bekend.every(function (f) {
    return fs.readFileSync(__dirname + '/../admin/beheer.html', 'utf8').indexOf("'" + f + "'") > -1; }));
  delete ctx.featOn;
}

console.log('\n7. Kopen en verkopen: eerst wat we weten, dan invullen, dan meten (09-10-2026)');
{
  // Het pad dat de boom aflegt na "Ik wil hem kopen", knoop voor knoop.
  const pad = [];
  let k = BOOM.handel_rol.opt[0].next;
  while (k && pad.length < 10) { pad.push(k); const kn = BOOM[k]; k = kn.type ? kn.next : (kn.opt[0] || {}).next; }
  eis('de volgorde is kenteken → info → gegevens → tijd', pad.join(',') === 'handel_kenteken,handel_info,handel_gegevens,handel_tijd', pad.join(','));
  eis('elke rol loopt via het kenteken', BOOM.handel_rol.opt.every(function (o) { return o.next === 'handel_kenteken'; }));
  eis('de infostap toont de handelskaart', BOOM.handel_info.type === 'info' && BOOM.handel_info.weten === 'handel');
  eis('de tijdvraag geeft een advies uit die kaart', BOOM.handel_tijd.advies === true);
  // De gegevens gingen tot deze datum nergens heen: koopVoorbereiden() moet
  // ze in een veld zetten dat in index.html bestaat.
  const wz = fs.readFileSync(__dirname + '/pidlane-wizard.js', 'utf8');
  const doel = { km: 'koopKmInput', prijs: 'koopVraagprijs', laatsteBeurt: 'koopLaatsteBeurt', kenteken: 'koopKentInput' };
  Object.keys(doel).forEach(function (f) {
    eis('"' + f + '" landt in #' + doel[f] + ', en dat veld bestaat', wz.indexOf("zet('" + doel[f] + "', j." + f + ')') > -1 && html.indexOf('id="' + doel[f] + '"') > -1);
  });
  eis('geen "Vraagprijz" meer', wz.indexOf('Vraagprijz') < 0);
}

console.log('\n7b. Welke keuzes je ziet hangt af van niveau en seizoen (26-12-2026)');
{
  const NIV = ['bestuurder', 'kenner', 'garage'], wasNav = ctx.window.PLNav, wasWin = ctx.window.PLWinter;
  const rollen = (n) => { ctx.window.PLNav = ctx.PLNav = { vanaf: (min) => NIV.indexOf(n) >= NIV.indexOf(min) }; return BOOM.handel_rol.opt.filter(W._kern.optieAan).map((o) => o.set.rol).join(','); };
  eis('een bestuurder kiest tussen kopen en verkopen', rollen('bestuurder') === 'koop,verkoop', rollen('bestuurder'));
  eis('de garage ziet ook inkoop, lease en occasion', rollen('garage') === 'koop,verkoop,inkoop,lease,occasion', rollen('garage'));
  const winter = (soort) => { ctx.window.PLWinter = ctx.PLWinter = { _kern: { seizoen: () => ({ soort }) } }; return BOOM.voorb_wat.opt.filter(W._kern.optieAan).length; };
  eis('de winterkeuze staat er alleen in het winterseizoen', winter('winter') === 3 && winter('zomer') === 2);
  ctx.window.PLNav = ctx.PLNav = wasNav; ctx.window.PLWinter = ctx.PLWinter = wasWin;
}

console.log('\n8. Elke tak begint met wat we al weten');
['storing_wat', 'conditie_diep', 'voorb_wat'].forEach(function (k) {
  eis(k + ' toont de kaart', !!BOOM[k].weten);
});
eis('onderweg niet: tijdens het rijden geen extra scherm', !BOOM.onderweg_wat.weten && !BOOM.verbruik_nu.weten);

console.log('\n9. Er is iets mis: eerst wat, dan wanneer (20-10-2026)');
{
  const K = W._kern;
  eis('de tegel landt op "Wat merk je?", een eigen scherm met tegels', TAK.storing.nu === 'storing_wat' && BOOM.storing_wat.type === 'klacht');
  eis('daarna wanneer, en dan het plan', BOOM.storing_wat.next === 'storing_wanneer' && BOOM.storing_wanneer.type === 'wanneer' && BOOM.storing_wanneer.next === null);
  eis('geen verplicht tekstveld en geen aparte lampjesvraag meer', !BOOM.storing_klacht && !BOOM.storing_lampje);
  eis('foutcodes uit vrije tekst: hoofdletters, dubbel één keer', JSON.stringify(K.codesUit('p0171 en P0174, nog eens p0171')) === '["P0171","P0174"]', JSON.stringify(K.codesUit('p0171 en P0174, nog eens p0171')));
  eis('… ook C, B en U, maar geen onzin', JSON.stringify(K.codesUit('U0100 C1234 b0001 P4171 PX123 P01711')) === '["U0100","C1234","B0001"]', JSON.stringify(K.codesUit('U0100 C1234 b0001 P4171 PX123 P01711')));
  eis('niets gezegd: stilstaand meten', K.metingUit([]) === 'stil' && K.metingUit(['altijd', 'stationair']) === 'stil');
  eis('optrekken of constant: een rit', K.metingUit(['belast']) === 'rit10' && K.metingUit(['constant', 'warm']) === 'rit10');
  eis('koud, vocht of onvoorspelbaar: meelopen, ook als er optrekken bij staat', K.metingUit(['koud', 'belast']) === 'monitor' && K.metingUit(['soms']) === 'monitor' && K.metingUit(['vocht']) === 'monitor');
  eis('het lampje: aan, af en toe, of niet gezegd', K.lampjeUit(['lampje'], []) === 'aan' && K.lampjeUit(['lampje', 'onrustig'], ['soms']) === 'soms' && K.lampjeUit(['onrustig'], ['soms']) === '?');
  eis('het plan van een algemene check heeft de totaalcheck', W._plan({ doel: 'storing', controle: true, meting: 'stil' }).indexOf('conditie') > -1);
  // De extra momenten gaan niet mee naar het onderzoek: dat kent ze niet.
  const oz = fs.readFileSync(__dirname + '/pidlane-onderzoek.js', 'utf8');
  eis('altijd en soms bestaan niet in PLOnderzoek.WANNEER', Object.keys(K.WANNEER_EXTRA).every(function (k) { return !new RegExp('\\n    ' + k + ':\\s+\\{ naam').test(oz); }));
}

console.log('\n' + (fout ? fout + ' van ' + n + ' FAAL' : 'Alle ' + n + ' goed'));
process.exit(fout ? 1 : 0);
