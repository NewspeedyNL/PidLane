// test-stijl.js — kleuren staan op één plek (stijl Glas, 25-12-2026).
// Een scherm dat om is, haalt al zijn kleur uit pidlane-stijl.css. Een losse
// kleur daarbuiten valt in één van dag en nacht vanzelf een keer weg.
// En omgekeerd: de nieuwe stijl raakt de oude tokens niet, want daar leeft Live op.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
let fouten = 0, n = 0;
function eis(ok, wat) { n++; if (!ok) fouten++; console.log((ok ? '  ok    ' : '  FOUT  ') + wat); }

// Een scherm dat om is komt hierbij, in dezelfde commit.
const OM = ['pidlane-thuis.js', 'pidlane-foutcodes.js', 'pidlane-uds.js', 'pidlane-garage.js', 'pidlane-conditie.js', 'pidlane-tank.js', 'pidlane-rr.js', 'pidlane-start.js', 'pidlane-klant.js', 'pidlane-vriend.js', 'pidlane-checkopmaak.js', 'pidlane-strook.js'];

// Van een gemengd bestand alleen het stuk van het scherm dat om is.
const DEEL = [['pidlane-rijsituatie.js', 'function _pidBundelsBij(){', '// ── PID PARSING'], ['pidlane-graph.js', 'function _grBaan(pid){', 'function drawGraph(){'],
  ['pidlane-banden.js', '  function tegel(', '  function open() {'], ['pidlane-gear.js', 'function tekenInstellingen(){', 'async function plGearOpnames'], ['pidlane-btflow.js', 'function openScenarioModal(){', '// Veelgebruikte PIDs'],
  ['pidlane-remote.js', '  function klantHtml(st){', '  function klantLog(tekst){'],
  ['pidlane-kosten.js', '  function schemaSvg(', '  function kaartTekst('], ['pidlane-kosten.js', '  function ov() {', '  function open(wat, opt) {'], ['pidlane-onderdeel.js', 'function softwareHtml(adv){', 'window.PLOnderdeel ='], ['pidlane-opstart.js', '  function vraagKenteken(', '  function doeWekker('],
  ['pidlane-run.js', '  function _regel(it) {', '  function sluit() {'], ['pidlane-logboek.js', '  const KLEUR = {', '  window.openLogboek'], ['pidlane-mode06.js', '  let _paneel = {', '  const PLM06 = {'], ['pidlane-modulecmd.js', '  function html() {', '  async function draai('], ['pidlane-meekijk.js', '  function open() {', '  async function laad() {'], ['pidlane-bulk.js', 'function bouwDash() {', '/* Elke seconde het dashboard'],
  ['pidlane-lampjes.js', '  function blad(inhoud) {', '  // Verkleinen tot hoogstens'], ['pidlane-inrichten.js', '  function overlay() {', '  async function veh() {'], ['pidlane-afsluiten.js', '  function open() {', '  async function doe() {'], ['pidlane-zonder.js', '  function blad(titel', '  function maakMijn('],
  ['pidlane-privacy.js', '  function _regel(', '  function trekIn('], ['pidlane-voertuigdata.js', 'function openVehicleOverview(', 'function saveVehicleOverview('], ['pidlane-voertuigdata.js', "ov.id = 'brandstofPoortOv'", 'window.brandstofPoort ='], ['pidlane-rijsituatie.js', 'function renderSituatie(', 'function closeSituatie('], ['pidlane-demo.js', 'function openDemoCarChooser(', 'function startDemoEigen('], ['pidlane-auth.js', 'async function openBugReport(', 'async function submitBugReport('], ['pidlane-export.js', 'function plOpslaan(', 'async function plOpslaanPdf('], ['pidlane-btflow.js', 'function showOptResult(', 'async function copyBtLog('],
  ['pidlane-help.js', '  function mediaHtml(', '  function klikInVenster('], ['pidlane-voorkeur.js', '  function keuzeRij(', '  window.PLVoorkeur ='], ['index.html', '<div id="vkToestel"', '<!-- De schakelaar voor de bevindingenbalk'], ['pidlane-onderzoek.js', '  function zorgOv() {', '  function klik(e) {'], ['pidlane-accutest.js', '  function hRapport() {', '  async function _doe('], ['pidlane-archief.js', '    const vraagHtml=v=>{', '// Meetcontext opnieuw laten vragen'], ['pidlane-correlatie.js', 'function openBevindingen(){', 'function bevKenmerk('], ['pidlane-datalog.js', 'function aiUitlegHtml(', 'function openDoor('], ['pidlane-archief.js', 'const PL_AANVRAAG=[', 'async function srShare('], ['pidlane-fuel.js', 'function openAIReportSheet(', "window._aiReplyModel='fast';"],
  ['index.html', '<div id="ritDash"', '<script src="pidlane-auth.js">'], ['pidlane-rit.js', 'const RIT_FASEN=[', 'async function generateRitRapport('], ['pidlane-totalcheck.js', 'function pickOnderdelen(', '// ── Het scherm ─'], ['index.html', '<!-- CHECK: tcTeken()', '<!-- Het rit-monitorvenster'], ['pidlane-totalcheck.js', 'function _tcWaarde(', 'async function runCheckAI('], ['pidlane-totalcheck.js', 'const BSC_SIT = {', 'const BSC_WARM_C'], ['pidlane-totalcheck.js', '/* ---- weergave: de checklist', 'function bscExport('], ['pidlane-verzamel.js', '// ── Het scherm ──', 'const naarUitslag ='], ['index.html', '<div id="monVenster"', '<!-- DIAGNOSE -->'], ['pidlane-totalcheck.js', 'function _monTick(', '/* ── De rit-pil'], ['pidlane-koopcheck.js', 'function openDeepDiag(', 'function setUiScale('], ['pidlane-koopcheck.js', 'function openPidRecorder(', '/* ══ SENSORTWIJFEL'], ['pidlane-koopcheck.js', 'function pidRecToggleRec(', 'function _deepPidOverview('], ['pidlane-koopcheck.js', 'function _aiUitRapport(', 'function setKoopRit('], ['index.html', '<div class="pane" id="pane-diag"', '<!-- GRAPH -->'], ['index.html', '<div class="pane" id="pane-dtc"', '<!-- ══ KOOPCHECK PANE'], ['index.html', '<div class="pane" id="pane-ai"', '</div><!-- tb -->'], ['pidlane-graph.js', 'function renderDTC(', 'async function clearDTC('], ['pidlane-fuel.js', 'function renderFuelGauges(', 'function exportFuelReport('], ['pidlane-fuel.js', 'function renderAIText(', 'function openAIReportSheet('], ['pidlane-diagnose.js', 'function renderCauses(', 'async function verifyCause('], ['pidlane-diagnose.js', 'function renderPIDCheck(', 'async function runDiagAI('], ['index.html', '<div class="pane" id="pane-koop"', '<!-- pane-koop -->'], ['pidlane-koopcheck.js', 'async function koopRdwLookup(', '// RDW-DATAVALIDATIE'], ['pidlane-koopcheck.js', 'const KOOP_MODES = {', 'function openProefritKeuze('], ['pidlane-koopcheck.js', 'function setKoopRit(', 'function showBandenInfo('], ['pidlane-koopcheck.js', 'async function runKoopcheck(', '// ── Auto-prefill kenteken'], ['pidlane-aankooprapport.js', '// ── HET SCHERM ─', 'window.PLAankoop ='], ['pidlane-kmcheck.js', '// ── Weergave ─', 'function naarPromptRegels('], ['pidlane-kmcheck.js', 'async function draaiUI(', 'DE LAATSTE VIN-CONTROLE'], ['pidlane-recall.js', 'render(res) {', '// Compacte regel voor de AI-prompt'], ['pidlane-koopcheck.js', 'function openProefritKeuze(', '// ── Diepe storingsanalyse'], ['pidlane-koopcheck.js', 'function showBandenInfo(', '// ═══ ONDERHOUD / EV'], ['pidlane-koopcheck.js', 'function openOnderhoud(', 'async function runKoopcheck('], ['pidlane-dienst.js', '  function regel(k)', '  function teken2('], ['pidlane-credits.js', '  // ── Preview-sheet ─', '  async function verzilver('], ['pidlane-bt.js', 'function showConnError(', '// ── PROTOCOLGEHEUGEN'], ['pidlane-bt.js', 'function toonKentekenStap(', 'async function kentekenBevestig('], ['pidlane-bt.js', 'function toonAdapterStil(', 'function adapterTochKiezen('], ['pidlane-bt.js', 'function renderNetworkCards(){', '// ── STAP 3: PID DISCOVERY'], ['pidlane-btflow.js', 'function btDiagDevice(', 'function clearBtLog(']];
const knip = ([f, van, tot]) => { const t = lees(f), a = t.indexOf(van), z = t.indexOf(tot, a); return a >= 0 && z > a ? t.slice(a, z) : ''; };

// '(#695)' in een logregel is een issuenummer, geen kleur.
const zonderUitleg = t => t.replace(/\(#\d{3,4}\)/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[\s;{}])\/\/[^\n]*/g, '$1');
const KLEUR = /(?<!&)#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color-mix)\(|(?:color|background|border|fill|stroke|shadow)[a-z-]*\s*[:=]\s*["']?[^;"'}]*\b(?:white|black|red|green|blue|orange|yellow|gr[ae]y|navy|gold)\b/gi;
const losse = t => zonderUitleg(t).match(KLEUR) || [];
const oudeTokens = t => (zonderUitleg(t).match(/var\(--(?!g-|pl-|z-|s\b)[a-z0-9-]+/g) || []);

const css = lees('pidlane-stijl.css'), oud = lees('pidlane.css'), html = lees('index.html');
const van = css.indexOf('/* ══ TOKENS — begin'), tot = css.indexOf('/* ══ TOKENS — einde');
eis(van > 0 && tot > van, 'het tokenblok is te vinden');
const tokens = zonderUitleg(css.slice(van, tot)), rest = zonderUitleg(css.slice(0, van) + css.slice(tot));

console.log('1. geen losse kleur buiten het tokenblok');
eis(losse(rest).length === 0, 'pidlane-stijl.css, onderdelen: ' + (losse(rest).join(' ') || 'geen'));
OM.forEach(f => {
  const t = lees(f);
  eis(losse(t).length === 0, f + ': ' + (losse(t).join(' ') || 'geen losse kleur'));
  eis(oudeTokens(t).length === 0, f + ' gebruikt geen oude tokens: ' + (oudeTokens(t).join(' ') || 'geen'));
});
DEEL.forEach(d => { const t = knip(d); eis(t.length > 500 && !losse(t).length && !oudeTokens(t).length, d[0] + ' (' + d[1] + '): in de nieuwe stijl ' + losse(t).concat(oudeTokens(t)).join(' ')); });
eis(oudeTokens(rest).length === 0, 'de onderdelen leunen niet op oude tokens: ' + (oudeTokens(rest).join(' ') || 'geen'));

// Intro en inloggen staan in index.html en deels in pidlane.css. Het logo is een
// merkteken met eigen kleuren en telt niet mee.
const logoWeg = t => t.replace(/<svg[^>]*viewBox="(?:0 0 512 512|56 -10 400 400)"[\s\S]*?<\/svg>/g, '').replace(/<!--[\s\S]*?-->/g, '');
const DEUR = [['intro', '<div id="plIntro"', '<script src="pidlane-intro.js">', '#plIntro'],
  ['inloggen', '<div class="ov" id="loginOv">', '<!-- Versie op het loginscherm.', '#loginOv'],
  ['verbinden', '<div class="ov g-vol hidden" id="connOv">', '<!-- ══ WELCOME SCREEN', '#connOv'],
  ['sleutelvenster', '<div class="plc-ov g-vol kl-vol plc-boven" id="apiDialog">', '<!-- ══ TOPBAR', '#apiDialog', true],
  ['klaar voor gebruik', '<div id="wizardOv"', '<!-- ══ APP ══', '#wizardOv', true]];
DEUR.forEach(([naam, a, b, sel, nieuw]) => {
  const i = html.indexOf(a), stuk = logoWeg(html.slice(i, html.indexOf(b, i)));
  eis(i > 0 && stuk.length > 200 && !losse(stuk).length && !oudeTokens(stuk).length, 'index.html, ' + naam + ': ' + (losse(stuk).concat(oudeTokens(stuk)).join(' ') || 'geen losse kleur'));
  const regels = [...zonderUitleg(oud).matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].split(',').some(s => new RegExp('^(html\\.dark )?(\\.ov)?' + sel + '(?![\\w-])').test(s.trim())));
  const mis = regels.filter(m => losse('x{' + m[2] + '}').length || /var\(--(?!g-|pl-|s\b)/.test(m[2])).map(m => m[1].trim());
  eis((nieuw || regels.length > 0) && !mis.length, 'pidlane.css zegt niets meer over de kleur van ' + naam + ' (' + regels.length + ' regels): ' + (mis.join(' | ') || 'geen'));
});

console.log('2. tegenproef: de zoeker ziet elke schrijfwijze');
["'<b style=\"color:#fff\">'", '.a{background:rgba(0,0,0,.2)}', '.a{border:1px solid white}', '.a{color:hsl(1 2% 3%)}', 'fill="black"', '.a{color:#c9cedb;}'].forEach(x => eis(losse(x).length > 0, 'afgekeurd: ' + x));
['// zie #715', "'&#39;'", "'&#039;'", 'url(#pliBg)', '.a{color:var(--g-ink)}', '.a{white-space:nowrap}'].forEach(x => eis(losse(x).length === 0, 'goed: ' + x));

console.log('3. de tokens zelf');
const blokken = [...tokens.matchAll(/(:root|html\.dark)\s*\{([^}]*)\}/g)].map(m => ({ wie: m[1], wat: Object.fromEntries([...m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(x => [x[1], x[2]])) }));
const dag = blokken[0].wat, nacht = blokken.find(b => b.wie === 'html.dark').wat, alle = Object.assign({}, ...blokken.map(b => b.wat));
eis(Object.keys(alle).length > 40 && Object.keys(alle).every(k => /^--g-/.test(k)), 'elke token heet --g-…, zodat hij geen oude overschrijft');
const eenzijdig = Object.keys(dag).filter(k => losse('x:' + dag[k]).length && !(k in nacht));
eis(eenzijdig.length === 0, 'elke dagkleur heeft een nachtkleur: ' + (eenzijdig.join(' ') || 'allemaal'));
const gebruikt = new Set([...(rest + OM.map(lees).join('')).matchAll(/var\((--g-[\w-]+)(?!\w)\s*(,)?/g)].filter(m => !m[2]).map(m => m[1]));
// --g-k zet .g-melding zelf, per ernst.
const zoek = [...gebruikt].filter(k => !(k in alle) && !['--g-hor', '--g-w', '--g-k', '--g-kv', '--g-taart', '--g-deel', '--g-kl'].includes(k));   // maten van de weg, per scherm gezet
eis(zoek.length === 0, 'elke gebruikte token bestaat: ' + (zoek.join(' ') || 'allemaal'));

// Rangorde (25-12-2026, uit het gebruik): een kop is groter dan de regel eronder, en een regel is nooit vet.
const px = k => parseFloat(alle[k]), regelVan = s => (rest.split(s + ' {')[1] || '').split('}')[0];
eis(px('--g-kop') >= px('--g-t3') + 4 && px('--g-kop2') >= px('--g-t3') + 2 && px('--g-kop') > px('--g-kop2'), 'blokkop > groepskop > regel: ' + [alle['--g-kop'], alle['--g-kop2'], alle['--g-t3']].join(' > '));
['.g-vol .fc-bh', '#plGarOv .gr-bh', '#plGarOv .gr-gk', '.plc-ov .plc-keus-t', '.g-kop', '.pl-meer .kebab-kop'].forEach(s => eis(/var\(--g-kop2?\)/.test(regelVan(s)), s + ' heeft de maat van een kop'));
eis(/font:500 /.test(regelVan('.g-vol .fc-rij, .g-vol .fc-det > summary')), 'een regel is niet vet');
// Een onderwerp is een vlak (25-12-2026, uit het gebruik): lijntjes scheiden regels, geen onderwerpen.
['.plz-vel .plz-blok', '#plGarOv .plz-blok', '.plw-form .plw-blok', '.pa-tegel', '.g-vol .fc-code', '#plGarOv .gr-sec', '#plGarOv .gr-gk'].forEach(s => eis(/background:var\(--g-vak\)/.test(regelVan(s)) && !/border-top:1px/.test(regelVan(s)), s + ' is een eigen vlak, geen lijntje'));
eis(/\.fc-blok,[^{}]*\{ box-shadow:inset 0 0 0 1px var\(--g-kader\)/.test(rest), 'elk vlak heeft een rand die je ziet');

console.log('4. de rest van de app verandert niet mee');
const zet = [...rest.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(m => [...m[2].matchAll(/(--[\w-]+)\s*:/g)].map(x => ({ sel: m[1].trim(), naam: x[1] })));
eis(zet.every(z => /^--g-/.test(z.naam) || z.sel.endsWith('.plc-ov.pl-brug') || z.sel.endsWith('.g-live .gg')), 'een oude variabele wordt nergens gezet, behalve in de bruggen (.pl-brug, .g-live .gg)');
const vreemd = [...rest.matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(s => !/^@|^\d+%$|^(from|to)$|^:root|^html\.dark \.th-|^\.tb:has\(/.test(s))
  .flatMap(s => s.split(/,(?![^(]*\))/)).map(s => s.trim()).filter(s => !/^(button)?\.(g|gl|th|sk)-|^html\.dark \.sk-|^#(slPanel|vehicleBody|pidList)(?![\w-])|^\.pl-nav(-tab|-tel)?(?![\w-])|^\.(pl-meer|kb-groep|wm-door-panel|wm-door-h|fav-(ov|sheet|list)(-[hx])?|favchip|fc-(ic|t))(?![\w-])|^html\.dark \.th-|^(html\.dark )?#plGarOv(?![\w-])|#plThuis|^#plIntro( |$)|^\.ov#loginOv(?![\w-])|^(\.ov)?#connOv(?![\w-])|^(#dienstVenster)?\.plc-ov(?![\w-])|^body:has\(> \.plc-ov\[style\*="display: block"\]\) \.topbar$|^\.(pl-strook(-[a-z]+)?|rit-[a-z-]+|rdy-[a-z-]+|tc-[a-z-]+|bsc-[a-z]+|dsn|diag-ta|chips?|cause-[a-z]+|dtc-rij|pl-verify-uit|mv-[a-z]+|mon-ev|dd-step|pl-opname|pidtab|vz-[a-z-]+|pl-aiu|pa-[a-z]+|oz-[a-z]+|vk-[a-z]+|plh-[a-z-]+|vo-[a-z]+|plz-[a-z]+|rem-[a-z-]+|pl-(versie|review)(-[a-z]+)?|plb-[a-z]+|plg-[a-z]+|pk-[a-z0-9]+|od-[a-z]+|pl-opk-[a-z]+|plBevestig[A-Z][a-z]+|plw-[a-z0-9-]+|pll-[a-z]+|in-[a-z]+|af-[a-z]+|pl-brug|lb-[a-z]+|mc-[a-z]+|mk-[a-z]+|si-[a-z]+|g-(toast|wenk|bezigbalk|draai|omroep))(?![\w-])|^body:has\(> #bronBanner\) \.(g-vol|sk-top)(?![\w-])|^#(step2:has|(plAdapterBody|blkStat|lbBalk|lbLijst|mcUit|plMkBody|plM06Doos|remExpertOv|pane-graph|scenarioModal|plBandenOv|plGearOv|plGearTtl|remScanOv|remScanVid|remQrRow|remPairRow|wizSummary|plKostOv|onderdeelOv|plOpWek|plOpKent|wizardOv|wizS6|apiDialog|monVenster|deepDiagOv|plVzOv|plAccuTest|plVkOv|plh-o-faq)(?![\w-]))|^\.ov\.g-vol(?![\w-])|^(html\.dark )?\.kl-vol(?![\w-])|^body:has\(#(loginOv|connOv):not\(\.hidden\)\) #lgWaveBg$|^(body(\.pl-nav-aan)?:has\(#welcomeScreen:not\(\.hidden\)\)|#welcomeScreen(\.pl-alle)?)|^body\.pl-zonder-auto \.wm-door-panel |^#(plGarageKaart|plZonderKaart)$|^#welcomeScreen \.welcome-header$/.test(s));
eis(vreemd.length === 0, 'regels gelden alleen voor de onderdelen en Home: ' + (vreemd.join(' | ') || 'ja'));
eis(!/--g-|class="[^"]*\bg-(tegel|knop|melding)/.test(oud), 'pidlane.css kent de nieuwe stijl niet');
eis(html.indexOf('href="pidlane-stijl.css"') > html.indexOf('href="pidlane.css"') && html.indexOf('href="pidlane.css"') > 0, 'pidlane-stijl.css laadt ná pidlane.css');
// De beelden van de weg: ze bestaan, blijven klein en de horizon staat waar het beeld hem heeft.
const beelden = [...new Set([...rest.matchAll(/url\((beeld\/[\w-]+\.webp)\)/g)].map(m => m[1]))];
const maat = b => { const f = path.join(__dirname, b); return fs.existsSync(f) ? fs.statSync(f).size : 0; };
eis(beelden.length === 3 && beelden.every(b => maat(b) > 5000 && maat(b) < 120000), 'de drie beelden bestaan en blijven onder 120 kB: ' + beelden.map(b => b + ' ' + Math.round(maat(b) / 1024)).join(', '));
const scene = fs.readFileSync(path.join(__dirname, '../ontwerp/scene.py'), 'utf8');
const hor = { weg: /scene\(1080,2400,(\d+)/.exec(scene)[1] / 1080, plek: /scene\(1080,2090,(\d+)/.exec(scene)[1] / 1080 };
const getal = [...rest.matchAll(/var\(--g-hor\) - var\(--g-w\)\*([\d.]+)/g)].map(m => +m[1]);
eis(getal.length === 3 && getal.every(g => Math.abs(g - hor.weg) < .001 || Math.abs(g - hor.plek) < .001), 'de horizon in de stijl is die van het beeld: ' + getal.join(' '));
eis(![...rest.matchAll(/--g-hor:([^;}]+)/g)].some(m => m[1].includes('%')), '--g-hor staat nooit in %: dan valt de weg buiten beeld');
eis(!/filter\s*:(?!\s*none)/.test(rest), 'geen vervaging: dat kost te veel op een scherm dat ververst');

console.log('5. elk icoon bestaat');
const data = lees('pidlane-data.js'), a = data.indexOf('window.PL_ICOON = {'), z = data.indexOf('/* Staat deze PID in het tekstblok', a);
eis(a > 0 && z > a, 'de iconen zijn te vinden in pidlane-data.js');
const w = { console: { warn() {} } }; w.window = w; vm.runInNewContext(data.slice(a, z), w);
const namen = new Set((OM.map(lees).join('') + DEEL.map(knip).join('') + knip(['pidlane-archief.js', 'function _srTypeMeta', 'function _srAutoTitle'])).match(/\b(?:ic|_btIc|gi|schijf|srIcoon|srSchijf)\('[a-z]+'|\bic: ?'[a-z]+'/g).map(x => x.match(/'(\w+)'/)[1]));
const nuIc = lees('pidlane-thuis.js').match(/var NU_ICOON = \{([^}]*)\}/)[1].match(/'(\w+)'/g).map(x => x.slice(1, -1));
// In index.html als <i data-ic>, in de modules die een menuregel zetten als plIcoon('…').
[...html.matchAll(/<i data-ic="([^"]*)"/g)].forEach(m => namen.add(m[1]));
fs.readdirSync(__dirname).filter(f => /^pidlane-.*\.js$/.test(f) && f !== 'pidlane-data.js').forEach(f => [...lees(f).matchAll(/plIcoon\('([^']+)'\)/g)].forEach(m => namen.add(m[1])));
const weg = [...namen, ...nuIc].filter(k => !w.plIcoon(k));
eis(namen.size > 30 && weg.length === 0, namen.size + ' iconen, ontbrekend: ' + (weg.join(' ') || 'geen'));
eis(w.plIcoon('bestaatniet') === '', 'een onbekend icoon geeft niets, geen kapotte tekening');

console.log('');
if (fouten) { console.log('FOUT — ' + fouten + ' van ' + n); process.exit(1); }
console.log('Alles goed — ' + n + ' toetsen.');
