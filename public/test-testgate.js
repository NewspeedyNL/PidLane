// ══════════════════════════════════════════════════════════════════
// test-testgate.js — de namen waar de ruleset op wacht
// ──────────────────────────────────────────────────────────────────
// WAAROM DIT BESTAAT
// De ruleset op `main` eist dat een aantal checks groen is vóórdat een PR
// samengevoegd mag worden. Zo'n eis is een lijst NAMEN, en die lijst staat op
// GitHub — niet in deze repo. De andere helft staat hier, in de `name:` van
// elke job in tests.yml.
//
// Twee lijsten van hetzelfde dus, en dat is de vorm die dit project al drie
// keer geraakt heeft. Het verschil met de vorige keren is dat deze bijzonder
// stil faalt: hernoem je een job, dan wacht de ruleset op een naam die nooit
// meer gerapporteerd wordt. GitHub zegt dan "Expected — waiting for status to
// be reported", de PR blokkeert, en er is niets roods. Voor altijd, op élke
// PR, en niet te vinden door iets in de repo te lezen.
//
// WAT DEZE TOETS WEL EN NIET KAN
// Hij kan de ruleset niet lezen; die staat buiten de repo en er is van hier
// geen weg naartoe. Wat hij wél kan is de kant bewaken die hier staat: de
// namen liggen vast, en wie er een verandert krijgt plcheck.sh rood met de
// reden erbij. De wijziging wordt daarmee niet verboden — hij wordt zichtbaar,
// en dan weet je dat de ruleset mee moet.
//
// Dat is de enige eerlijke vorm die hier mogelijk is: een koppeling die je
// niet kunt afdwingen, maar wel kunt laten opvallen.
//
// Draaien vanuit public/:  node test-testgate.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');

const wf = fs.readFileSync(
  path.join(__dirname, '..', '.github/workflows/tests.yml'), 'utf8');

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) { console.log('  ok  ' + naam); }
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}

// De namen zoals ze in de ruleset op GitHub staan. Verandert er hier één, dan
// verandert hij daar mee — anders blokkeert elke PR.
const VERWACHT = [
  'plcheck (syntax, tests, structuur)',
  'tegenproef (bouwt fouten na, verwacht rood)',
  'browserproeven (de echte app in een echte browser)',
  'Geen sleutels in de repo'
];

// Hulpjobs (14-10-2026): niet zelf verplicht, maar een verplichte job wacht
// erop met `needs:` en `if: always()`, en wordt rood als zij rood zijn. Zo
// kan de tegenproef over vier runners verdeeld worden zonder dat de ruleset
// mee hoeft. Sleutel = job-id, waarde = naam; `door` = de verplichte job-id.
const HULP = {
  'tegenproef-deel': { naam: 'tegenproef deel ${{ matrix.deel }}/8', door: 'tegenproef' },
  'browserproeven-deel': { naam: 'browserproeven deel ${{ matrix.deel }}/4', door: 'browserproeven' },
  'soort': { naam: 'kort of vol', door: 'tegenproef-deel', tussen: true }
};
const hulpNamen = Object.keys(HULP).map(k => HULP[k].naam);

console.log('\n1. De jobnamen liggen vast');

// Alleen de namen van JOBS, niet die van stappen. Een job-`name:` staat op vier
// spaties inspringing onder `jobs:`; een stap-`name:` staat dieper en achter een
// streepje. Zonder dat onderscheid telt "Checkout" mee en meet deze toets iets
// anders dan hij zegt.
const jobNamen = [];
const re = /^ {4}name:[ \t]*(.+?)[ \t]*$/gm;
let m;
while ((m = re.exec(wf)) !== null) jobNamen.push(m[1]);

toets('er staan precies ' + (VERWACHT.length + hulpNamen.length) + ' jobs in tests.yml',
      jobNamen.length === VERWACHT.length + hulpNamen.length,
      'gevonden: ' + jobNamen.length + ' → ' + JSON.stringify(jobNamen));

for (const naam of VERWACHT) {
  toets('de check "' + naam + '" bestaat nog onder die naam',
        jobNamen.indexOf(naam) >= 0,
        'de ruleset op main wacht op deze naam; hernoemen blokkeert elke PR stil');
}

// En de andere kant op: een job erbij is geen fout, maar hij is ook niet
// verplicht in de ruleset. Dat hoort iemand te weten in plaats van te ontdekken.
const onbekend = jobNamen.filter(n => VERWACHT.indexOf(n) < 0 && hulpNamen.indexOf(n) < 0);
toets('geen job die de ruleset niet kent',
      onbekend.length === 0,
      'nieuw: ' + JSON.stringify(onbekend) + ' — voeg hem toe aan de ruleset én aan VERWACHT, of hij is niet verplicht');

// Een hulpjob telt alleen als de verplichte job op hem wacht én ook bij een
// rode hulpjob draait. Zonder `if: always()` wordt die verplichte job
// "skipped", en skipped telt bij GitHub als geslaagd: een rood deel gaat dan
// groen door de poort.
for (const id of Object.keys(HULP)) {
  const h = HULP[id];
  const blok = (wf.split(/^ {2}(?=[\w-]+:\s*$)/m).find(b => b.startsWith(h.door + ':')) || '');
  toets('hulpjob ' + id + ' bestaat onder zijn naam',
        jobNamen.indexOf(h.naam) >= 0, 'verwacht "' + h.naam + '"');
  toets('verplichte job ' + h.door + ' wacht op ' + id,
        new RegExp('^ {4}needs:[ \\t]*\\[?[^\\n]*\\b' + id + '\\b', 'm').test(blok),
        'zonder needs rapporteert ' + h.door + ' groen vóór de delen klaar zijn');
  // `soort` hangt onder een hulpjob: valt hij om, dan wordt tegenproef-deel
  // skipped, en dat is voor de verplichte job geen "success" dus rood.
  if (h.tussen) continue;
  toets(h.door + ' draait ook als ' + id + ' rood is',
        /^ {4}if:[ \t]*always\(\)/m.test(blok),
        'zonder if: always() wordt hij skipped, en skipped telt als geslaagd');
  toets(h.door + ' wordt rood als ' + id + ' niet slaagt',
        blok.indexOf('needs.' + id + '.result') >= 0 && blok.indexOf('"success"') >= 0,
        'hij moet needs.' + id + '.result tegen "success" toetsen');
}

console.log('\n2. En de gate draait nog op het event waar de ruleset op rekent');

// Zonder pull_request-run wordt geen enkele check gerapporteerd, en dan wacht
// de ruleset op vier namen die nooit komen. Dezelfde stille blokkade, andere
// oorzaak.
toets('tests.yml draait op pull_request',
      /^\s*pull_request:\s*$/m.test(wf),
      'anders rapporteert niets en blokkeert de ruleset elke PR');

console.log('\n3. De delen dekken samen alles: tegenproef (10-11-2026) en browserproeven (26-12-2026)');

// Matrix [1..4] met --deel K/8 draait de helft van de tabel, en elk deel staat
// groen: de stilste manier om de tegenproef te halveren. Alle drie de plekken
// moeten hetzelfde N noemen, en de matrix moet precies 1..N zijn.
for (const id of ['tegenproef-deel', 'browserproeven-deel']) {
  const blok = (wf.split(/^ {2}(?=[\w-]+:\s*$)/m).find(b => b.startsWith(id + ':')) || '');
  const mx = (blok.match(/^\s*deel:\s*\[([^\]]*)\]/m) || [])[1] || '';
  const delen = mx.split(',').map(x => Number(x.trim())).filter(x => x > 0);
  const nAlle = [...blok.matchAll(/--deel \$\{\{ matrix\.deel \}\}\/(\d+)/g)].map(x => Number(x[1]));
  const nRun = nAlle.every(x => x === nAlle[0]) ? nAlle[0] : 0;
  const nNaam = Number((blok.match(/^ {4}name:.*\/(\d+)\s*$/m) || [])[1]);
  const precies = delen.length === nRun && delen.every((d, i) => d === i + 1);
  toets(id + ': matrix 1..N, --deel K/N en de jobnaam noemen hetzelfde N',
        nRun > 0 && precies && nNaam === nRun,
        'matrix [' + delen.join(',') + '], --deel …/' + nRun + ', naam …/' + nNaam);
}

console.log('\n4. Elke job heeft een tijdslimiet (30-12-2026)');
// Zonder limiet hangt een vastloper tot zes uur door en wordt er niets rood (PR #828).
const jobs = wf.split(/^jobs:\s*$/m)[1].split(/^ {2}(?=[\w-]+:\s*$)/m).filter(b => /^[\w-]+:/.test(b));
const zonder = jobs.filter(b => { const m = Number((b.match(/^ {4}timeout-minutes: (\d+)\s*$/m) || [])[1]); return !(m > 0 && m <= 30); }).map(b => b.split(':')[0]);
toets('alle ' + jobs.length + ' jobs hebben timeout-minutes, hoogstens 30', jobs.length >= 7 && !zonder.length, 'zonder: ' + zonder.join(', '));

console.log('');
if (fouten) { console.log('test-testgate: ' + fouten + ' fout(en)'); process.exit(1); }
console.log('test-testgate: alles goed');
