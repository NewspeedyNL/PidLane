// ══════════════════════════════════════════════════════════════════
// test-functienamen.js — één functie, één naam (26-12-2026)
// ──────────────────────────────────────────────────────────────────
// De proefrit had zeven namen, en "Accu en laadsysteem" opende in het
// wizardplan iets anders dan in Rapporten en onder Alle functies.
//   1. dezelfde naam in het plan en in Rapporten start dezelfde functie
//   2. de rit van de wizard en die van Rapporten heten allebei Proefrit
//   3. oude namen staan nergens meer in beeld. Dit leest broncode, met
//      reden: de teksten staan verspreid over HTML en vijftien modules, en
//      veel ervan verschijnt pas midden in een meting.
//
// Draaien vanuit public/:  node test-functienamen.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const vm = require('vm');
let fouten = 0;
function eis(waar, wat, extra) {
  if (waar) { console.log('  ok   ' + wat); return; }
  fouten++; console.log('  FOUT ' + wat + (extra ? '\n       ' + extra : ''));
}

const s = {};
s.window = s; s.globalThis = s;
s.console = { log() { }, warn() { }, error() { } };
s.localStorage = { getItem: () => null, setItem() { } }; s.sessionStorage = s.localStorage;
s.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
  createElement: () => ({ style: {}, addEventListener() { }, appendChild() { } }), addEventListener() { }, body: { appendChild() { } }, head: { appendChild() { } } };
s.addEventListener = () => { }; s.setTimeout = () => 0; s.navigator = {};
vm.createContext(s);
['pidlane-archief.js', 'pidlane-wizard.js'].forEach((f) => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), s, { filename: f }));
const RAPPORTEN = vm.runInContext('PL_AANVRAAG', s), PLAN = s.PLWizard && s.PLWizard._modules;
if (!Array.isArray(RAPPORTEN) || !PLAN) { console.log('  FOUT PL_AANVRAAG of PLWizard._modules niet gevonden'); process.exit(1); }

let log = [];
const meld = (n) => (...a) => { log.push(n + '(' + a.map((x) => JSON.stringify(x)).join(',') + ')'); };
s.PLFoutcodes = { open: meld('PLFoutcodes.open'), scan: meld('PLFoutcodes.scan') };
s.PLOnderzoek = { open: meld('PLOnderzoek.open') };
s.PLAccu = { open: meld('PLAccu.open') };
s.PLM06 = { open: meld('PLM06.open') };
['openEVCheck', 'openAnalysis', 'setKoopMode', 'startChoice', 'openRitAnalyse', 'runQuickAI'].forEach((n) => { s[n] = meld(n); });
const doet = (f) => { log = []; f({}); return log.join(' '); };

console.log('\n1. Dezelfde naam start dezelfde functie');
const eerste = (t) => t.toLowerCase().split(/\s*\(/)[0];
const plan = (naam) => Object.keys(PLAN).filter((k) => eerste(PLAN[k].n) === naam);
eis(plan('accu en laadsysteem').length === 1, 'het plan kent Accu en laadsysteem');
eis(doet(PLAN.accu.run) === 'PLAccu.open("test")', 'Accu en laadsysteem in het plan opent de accutest', doet(PLAN.accu.run));
eis(doet(PLAN.evaccu.run) === 'openEVCheck()', 'het accupakket van een EV of hybride houdt zijn eigen check', doet(PLAN.evaccu.run));
RAPPORTEN.filter((r) => plan(eerste(r.titel)).length && !['foutcodes', 'brandstof'].includes(r.id)).forEach((r) => {
  const k = plan(eerste(r.titel))[0], a = doet(r.start), b = doet(PLAN[k].run);
  eis(a === b, '"' + r.titel + '": Rapporten en plan doen hetzelfde', a + ' tegenover ' + b);
});
eis(RAPPORTEN.filter((r) => /^brede controle/i.test(r.titel)).length === 1, 'er is één brede controle, en Rapporten en plan starten dezelfde (zie hierboven)');

// Beheer kan de EV-check uitzetten; de accutest hangt daar niet aan.
s.featOn = (f) => f !== 'feat_ev';
eis(s.PLWizard._plan({ doel: 'storing', meting: 'stil' }).indexOf('accu') >= 0, 'EV-check uit in beheer: de accutest blijft in het plan');

console.log('\n2. De proefrit');
const rit = RAPPORTEN.find((r) => r.id === 'rit');
eis(rit && rit.titel === 'Proefrit' && /openRitAnalyse/.test(doet(rit.start)), 'Rapporten noemt hem Proefrit');

console.log('\n3. Oude namen staan nergens meer in beeld');
const OUD = /Rit-monitor|Bulk-recorder|PID-recorder|[Vv]olledig onderzoek|Oorzaak laten zoeken|Toch grondig onderzoeken|Grondiger laten kijken|Tweede mening|Rit-analyse|Rit Analyse|Proefrit Analyse|Rijtest (starten|onder|klaar|niet)|[Mm]eetrit met|Korte meetrit|Snelle Technische Check|Simuleer verbinding|Probeer het in de demo/;
const kaal = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
eis(OUD.test(kaal('<h2>Rit-analyse</h2>')) && !OUD.test(kaal('  // Rit-analyse')), 'tegenproef: tekst telt, commentaar niet');
const raak = [];
fs.readdirSync(__dirname).filter((f) => f === 'index.html' || (/^pidlane-.*\.js$/.test(f) && !/testrun|proeven/.test(f))).forEach((f) => {
  kaal(fs.readFileSync(__dirname + '/' + f, 'utf8')).split('\n').forEach((r) => { const m = r.match(OUD); if (m) raak.push(f + ': ' + m[0]); });
});
eis(raak.length === 0, 'geen oude naam in index.html of de modules', raak.join('\n       '));

console.log(fouten ? '\n' + fouten + ' FOUT' : '\nAlles goed');
process.exit(fouten ? 1 : 0);
