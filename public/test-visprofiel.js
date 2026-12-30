// ══════════════════════════════════════════════════════════════════
// test-visprofiel.js — de vijf weergaven van Slim visueel (02-10-2026)
// ──────────────────────────────────────────────────────────────────
// Laadt de echte pidlane-visprofiel.js en pidlane-visueel.js in een vm, met
// de echte pidlane-data.js, en toetst:
//   • "Volgende" loopt rond langs alle vijf, en een onbekende keuze is basis;
//   • per plek komt de eerste BRUIKBARE PID uit de keten, niet de eerste;
//   • elke vulling blijft binnen 0–100, ook met een kapotte waarde;
//   • elke PID in een keten bestaat in de app (ALL_PID_DEFS of PLBerekend),
//     zodat een tikfout in een keten niet stil "niet beschikbaar" wordt;
//   • de profielketens komen in nodigePids() en in gebruiktePids(), zodat
//     ze aangezet en niet geremd worden.
// Met tegenproeven: elke controle wordt rood op de fout die hij moet vangen.
//
// Draaien vanuit public/:  node test-visprofiel.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const vm = require('vm');

let ok = 0, fout = 0;
function waar(naam, cond, uitleg) {
  if (cond) { ok++; console.log('  ok    ' + naam); }
  else { fout++; console.log('  FOUT  ' + naam + (uitleg ? '\n        ' + uitleg : '')); }
}
function lees(f) { return fs.readFileSync(f, 'utf8'); }
const BRON = lees('pidlane-visprofiel.js');

function laad(bron) {
  const opslag = {};
  const c = {
    console: { log() {}, warn() {}, error() {} },
    localStorage: { getItem: k => (k in opslag ? opslag[k] : null), setItem: (k, v) => { opslag[k] = String(v); } }
  };
  c.window = c;
  vm.createContext(c);
  // bij() toont via PLToon (pedaal vanaf de rust, tank gedempt).
  vm.runInContext(fs.readFileSync(__dirname + '/pidlane-toon.js', 'utf8'), c, { filename: 'pidlane-toon.js' });
  vm.runInContext(bron, c, { filename: 'pidlane-visprofiel.js' });
  return c;
}

console.log('\n1. Volgende loopt rond');
function keurRond(bron) {
  const P = laad(bron).PLVisProfiel, uit = [];
  if (P.RONDE.some(x => !P.geldig(x))) uit.push('het rondje noemt een weergave die niet bestaat: ' + P.RONDE);
  let id = 'basis'; const gezien = [id];
  for (let i = 0; i < 8; i++) { id = P.volgende(id); gezien.push(id); }
  if (gezien.join(',') !== 'basis,hyperlane,rontgen,analoog,vermogen,landschap,rust,klassiek,basis') uit.push('de rondgang is ' + gezien.join(' → '));
  if (P.volgende('onzin') !== 'hyperlane') uit.push('na een onbekende keuze komt ' + P.volgende('onzin'));
  return uit;
}
const r1 = keurRond(BRON);
waar('basis → hyperlane → röntgen → analoog → vermogen → ritlandschap → rust → klassiek → basis (30-12-2026)', r1.length === 0, r1.join('; '));
waar('tegenproef: zonder de rond-modulo loopt hij niet rond',
  keurRond(BRON.replace('(i<0 ? 1 : i+1) % R.length', 'Math.min(R.length-1, i<0 ? 1 : i+1)')).length > 0);

const C = laad(BRON), P = C.PLVisProfiel;
// Vegen naar rechts (15-10-2026): vorige() is het omgekeerde van volgende(),
// óók over de rand — anders zit je na Basis vast of sla je er een over.
console.log('\n1b. Vorige is het omgekeerde van Volgende');
waar('vorige(volgende(x)) === x voor elke weergave in het rondje', P.RONDE.every(function (p) { return P.vorige(P.volgende(p)) === p; }),
  P.RONDE.map(function (p) { return p + '→' + P.volgende(p) + '→' + P.vorige(P.volgende(p)); }).join(' '));
waar('vóór de basis komt de laatste', P.vorige('basis') === P.RONDE[P.RONDE.length - 1], P.vorige('basis'));
const rondje = motor => { const uit = ['basis']; for (let i = 0; i < 20 && (i === 0 || uit[i] !== 'basis'); i++) uit.push(P.volgende(uit[i], motor)); return uit.join(); };
waar('benzine en diesel: zeven weergaven, zonder Vermogen', ['benzine', 'diesel'].every(m => rondje(m) === 'basis,hyperlane,rontgen,analoog,landschap,rust,klassiek,basis' && P.vorige('landschap', m) === 'analoog'), rondje('benzine'));
waar('Röntgen: niet bij een volledig elektrische auto, wel bij een hybride', !rondje('ev').split(',').includes('rontgen') && rondje('hybride').split(',').includes('rontgen'), rondje('ev'));
waar('hybride en EV houden Vermogen', ['hybride', 'ev'].every(m => rondje(m).split(',').includes('vermogen')), rondje('hybride'));
{ const V = laad(BRON); V.localStorage.setItem(V.PLVisProfiel.SLEUTEL, 'vermogen');
  waar('wie Vermogen had staan: op benzine na een herstart basis, op een hybride blijft het', V.PLVisProfiel.lees('benzine') === 'basis' && V.PLVisProfiel.lees('hybride') === 'vermogen'); }
waar('zonder opgeslagen keuze: basis', P.lees() === 'basis');
P.bewaar('motor');
waar('een opgeslagen keuze wordt teruggelezen', P.lees() === 'motor');
C.localStorage.setItem(P.SLEUTEL, 'kapot');
waar('rommel in de opslag: basis, geen lege weergave', P.lees() === 'basis');
// Na een herstart (vers geladen, dus niets bij naam gezet) opent geen verborgen weergave.
[['tel-horizon', 'landschap'], ['tel-g', 'landschap'], ['telemetrie', 'landschap'], ['verbruik', 'landschap'], ['motor', 'vermogen'], ['temp', 'basis'], ['emissie', 'basis']].forEach(([oud, nieuw]) => {
  const V = laad(BRON); V.localStorage.setItem(V.PLVisProfiel.SLEUTEL, oud);
  waar('een oude keuze ' + oud + ' komt na een herstart uit op ' + nieuw, V.PLVisProfiel.lees() === nieuw, V.PLVisProfiel.lees());
});

console.log('\n2. De eerste bruikbare PID uit de keten');
const mag = s => p => s.indexOf(p) >= 0;
let ind = P.indeling('temp', mag(['0167', '015C']));
waar('koelwater valt door naar 0167 als 0105 er niet is', ind.plekken.koel === '0167', JSON.stringify(ind.plekken));
waar('wat de auto niet heeft blijft leeg (null), niet de eerste uit de keten', ind.plekken.inlaat === null && ind.plekken.kat === null);
ind = P.indeling('verbruik', mag(['015E', 'CA03']));
waar('verbruik nu: het berekende l/100 km wint van het debiet', ind.plekken.nu === 'CA03');
waar('de basis heeft geen eigen indeling', P.indeling('basis', () => true) === null);

console.log('\n3. Begrensd: geen vulling buiten 0–100');
waar('onder het bereik → 0', P.deel(-500, 0, 100) === 0);
waar('boven het bereik → 100', P.deel(65535, 0, 100) === 100);
waar('geen getal → null (lege balk, geen 0)', P.deel('NO DATA', 0, 100) === null && P.deel(undefined, 0, 1) === null);
waar('tekst: komma en een echt minteken', P.tekst(-0.62, 1) === '−0,6' && P.tekst(0.98, 2) === '0,98');
waar('tekst: een kapotte waarde duwt het vak niet open', P.tekst(6553500, 0).length <= 5);
waar('tegenproef: zonder ondergrens loopt de balk negatief',
  laad(BRON.replace('Math.max(0, Math.min(100,', 'Math.max(-1e9, Math.min(100,')).PLVisProfiel.deel(-500, 0, 100) < 0);

console.log('\n4. Elke PID in een keten bestaat in de app');
const D = { console: { log() {}, warn() {} } }; D.window = D; vm.createContext(D);
vm.runInContext(lees('pidlane-data.js'), D, { filename: 'pidlane-data.js' });
const berekend = lees('pidlane-berekend.js');
const telemetrie = lees('pidlane-telemetrie.js');
function onbekend(PP) {
  const uit = [];
  PP.PROFIELEN.forEach(p => (p.plekken || []).concat(PP.plekkenVan(p, 'diesel') || []).forEach(x => x.keten.forEach(pid => {
    const b = /^CA/.test(pid) ? new RegExp('\\b' + pid + ':\\{').test(berekend)
      : /^TL/.test(pid) ? new RegExp('\\b' + pid + ':\\{').test(telemetrie) : !!D.ALL_PID_DEFS[pid];
    if (!b) uit.push(p.id + '/' + x.rol + ': ' + pid);
  })));
  return uit;
}
const ob = onbekend(P);
waar('geen tikfouten in de ketens', ob.length === 0, ob.join(', '));
waar('tegenproef: een verzonnen PID wordt gezien',
  onbekend(laad(BRON.replace("keten:['0146']", "keten:['01ZZ']")).PLVisProfiel).indexOf('temp/buiten: 01ZZ') >= 0);

console.log('\n5. De tekening heeft voor elke plek een vak');
// Klassiek (22-11-2026): een staande balk en het spoor van de sonde hebben
// geen getal maar wel een vak; een trim heeft geen eigen vak maar voedt de
// kaart "trim per gebied". Elk ander profiel valt hier nooit onder.
function zonderGetal(h, x) {
  if (x.soort === 'staand') return h.indexOf('id="vpf-f-' + x.rol + '"') >= 0;
  if (x.soort === 'golf') return h.indexOf('id="vpf-p-' + x.rol + '"') >= 0 && h.indexOf('id="vkl-golf"') >= 0;
  if (x.soort === 'voed') return h.indexOf('id="vkl-trim"') >= 0;
  return false;
}
function vakkenMis(PP) {
  const uit = [];
  PP.PROFIELEN.filter(p => p.plekken).forEach(p => {
    const i = PP.indeling(p.id, () => true), h = PP.html(p.id, i);
    // Een getalvak, of — voor de horizon in het samengevoegde telemetriescherm,
    // die zijn getallen deelt met de autootjes — ten minste zijn tekening.
    // De plekken van de stand van nu (Auto): Hyperlane heeft er per stand meer (test-hyperlane.js).
    PP.voor(p.id).plekken.forEach(x => { if (h.indexOf('id="vpf-w-' + x.rol + '"') < 0 && !(/^hz-/.test(x.rol) && h.indexOf('id="vpf-f-' + x.rol + '"') >= 0) && !zonderGetal(h, x)) uit.push(p.id + '/' + x.rol); });
    if (h.indexOf('vpf-' + p.stijl) < 0) uit.push(p.id + ': stijl ' + p.stijl + ' ontbreekt');
  });
  return uit;
}
const vm1 = vakkenMis(P);
waar('elke plek heeft een getalvak, elk profiel zijn stijl', vm1.length === 0, vm1.join(', '));
const vmD = (() => { const uit = []; P.PROFIELEN.filter(p => p.plekken).forEach(p => {
  const i = P.indeling(p.id, () => true, 'diesel'), h = P.html(p.id, i);
  P.plekkenVan(p, 'diesel').forEach(x => { if (h.indexOf('id="vpf-w-' + x.rol + '"') < 0 && !(/^hz-/.test(x.rol) && h.indexOf('id="vpf-f-' + x.rol + '"') >= 0) && !zonderGetal(h, x)) uit.push(p.id + '/' + x.rol); });
  const ids = [...h.matchAll(/id="([^"]+)"/g)].map(m => m[1]); if (ids.length !== new Set(ids).size) uit.push(p.id + ': dubbele id');
}); return uit; })();
waar('ook op een diesel heeft elke plek een vak, en geen id twee keer (#393)', vmD.length === 0, vmD.join(', '));
const leegH = P.html('emissie', P.indeling('emissie', () => false));
waar('een auto zonder één van de sensoren krijgt een uitleg, geen lege kaart', /vpf-geen/.test(leegH));

console.log('\n6. Gekoppeld aan Slim visueel');
function maakV() {
  const c = {
    console: { log() {}, warn() {}, error() {} },
    Date: Date, setInterval: () => 1, clearInterval: () => {},
    activePIDs: new Set(['010C', '010D']), hiddenPIDs: new Set(), pidVals: {}, pidHist: {}, _pidLastUpd: {}, _pidLastUpdPause: {},
    PLSched: { dood: () => false, interval: () => 120 }, PLGate: { stats: () => ({ turbo: false }) },
    detectEngineType: () => 'benzine',
    localStorage: { getItem: () => 'motor', setItem() {} }
  };
  c.window = c; vm.createContext(c);
  vm.runInContext(lees('pidlane-data.js'), c, { filename: 'pidlane-data.js' });
  c.getPidDef = p => c.ALL_PID_DEFS[p] || null;
  c.PLBus = { pausedTotal: () => 0 };
  vm.runInContext(BRON, c, { filename: 'pidlane-visprofiel.js' });
  vm.runInContext(lees('pidlane-toon.js'), c, { filename: 'pidlane-toon.js' });   // vraagUit rekent via PLToon
  vm.runInContext(lees('pidlane-visueel.js'), c, { filename: 'pidlane-visueel.js' });
  return c;
}
const V = maakV();
V.PLVisProfiel.bewaar('motor');   // bij naam gezet: Motor staat niet meer in het rondje
V.PLVisueel.start();
waar('de opgeslagen keuze geldt na het openen', V.PLVisueel.profiel() === 'motor');
const nodig = V.PLVisueel.nodigePids(new Set(['010C', '010D', '0104', '0111', '010B']), new Set(['010C', '010D']), new Set(), false, P.ketens('motor'));
waar('nodigePids zet de sensoren van het profiel erbij', ['0104', '0111', '010B'].every(p => nodig.indexOf(p) >= 0), JSON.stringify(nodig));
['0104', '0111'].forEach(p => V.activePIDs.add(p));
const indV = V.PLVisueel.indeling();
waar('de indeling kent het profiel', indV.profiel && indV.profiel.plekken.last === '0104', JSON.stringify(indV.profiel));
waar('de PIDs van het profiel worden niet geremd', V.PLVisueel.gebruiktePids(indV).has('0111'));
V.PLVisueel.stop();

console.log('\n7. Telemetrie: de tekening draait mee (05-10-2026)');
{
  const T = laad(BRON), els = {};
  const nep = id => (els[id] = els[id] || { attr: {}, classList: { remove() {}, add() {}, toggle() {} }, style: {},
    setAttribute(k, v) { this.attr[k] = String(v); }, getAttribute(k) { return this.attr[k]; } });
  T.document = { getElementById: nep };
  const P = T.PLVisProfiel;
  // Sinds 06-10-2026 één scherm: horizon (rollen hz-*), autootjes en G-cirkel.
  const ind = P.indeling('telemetrie', () => true);
  waar('helling en kanteling staan op de horizon én op de autootjes', ind.plekken['hz-helling'] === 'TL01' && ind.plekken.helling === 'TL01' && ind.plekken['hz-kanteling'] === 'TL02' && ind.plekken.kanteling === 'TL02', JSON.stringify(ind.plekken));
  const html = P.html('telemetrie', ind);
  ['vpf-f-hz-helling', 'vpf-f-hz-kanteling', 'vpf-f-helling', 'vpf-f-kanteling', 'vpf-f-gstip', 'vpf-f-gpiek', 'vpf-f-gspoor', 'vpf-g-tot', 'vpf-g-max-voor', 'vpf-g-max-rem', 'vpf-g-max-rechts', 'vpf-g-max-links'].forEach(id => {
    waar('het samengevoegde scherm heeft ' + id + ', één keer', (html.match(new RegExp('id="' + id + '"', 'g')) || []).length === 1);
  });
  waar('geen element-id twee keer', (() => { const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]); return ids.length === new Set(ids).size; })());
  P.bij('telemetrie', ind, 'TL01', 10, 'ok');
  P.bij('telemetrie', ind, 'TL02', 5, 'ok');
  waar('horizon: neus 10° omhoog = de horizon 30 px omlaag', els['vpf-f-hz-helling'].attr.transform === 'translate(0 30.0)', els['vpf-f-hz-helling'].attr.transform);
  waar('horizon: rechts 5° omlaag = de horizon draait linksom', els['vpf-f-hz-kanteling'].attr.transform === 'rotate(-5.0 100 100)', els['vpf-f-hz-kanteling'].attr.transform);
  waar('offroad: van opzij gaat de neus (rechts) omhoog = linksom, in hetzelfde scherm', els['vpf-f-helling'].attr.transform === 'rotate(-10.0 100 112)', els['vpf-f-helling'].attr.transform);
  P.bij('telemetrie', ind, 'TL01', 400, 'ok');
  waar('horizon: een onzinwaarde blijft binnen de schaal (30°)', els['vpf-f-hz-helling'].attr.transform === 'translate(0 90.0)', els['vpf-f-hz-helling'].attr.transform);
  const indG = ind;
  P.bij('telemetrie', indG, 'TL03', -0.5, 'ok'); P.bij('telemetrie', indG, 'TL04', 0.25, 'ok');
  const st = els['vpf-f-gstip'].attr;
  // Zij-G volgt het gevoel (#407): rechts sturen (TL04 = +0,25) duwt je naar links.
  waar('G-cirkel: 0,5 g remmen = 40 px omlaag, 0,25 g naar rechts gestuurd = 20 px naar LINKS (#407)', st.cy === '140.0' && st.cx === '80.0', JSON.stringify(st));
  waar('G-cirkel: de getallen staan eronder', els['vpf-w-lengte'] && els['vpf-w-lengte'].textContent === '−0,50', els['vpf-w-lengte'] && els['vpf-w-lengte'].textContent);
  const pk = els['vpf-f-gpiek'];
  let weg = false; pk.classList.toggle = function (c, aan) { if (c === 'weg') weg = !!aan; };
  P.bij('telemetrie', indG, 'TL03', -0.9, 'ok');   // hard remmen
  P.bij('telemetrie', indG, 'TL03', -0.1, 'ok');   // los
  waar('piekballetje: blijft op de hardste rem staan (0,9 g = 72 px omlaag) terwijl de stip terugveert',
    pk.attr.cy === '172.0' && st.cy === '108.0' && weg === false, JSON.stringify({ piek: pk.attr, stip: st, weg }));
  T.PLVisProfiel.gWis();
  waar('piekballetje: Nulstellen wist hem', weg === true && st.cx === '100.0' && st.cy === '100.0', JSON.stringify({ stip: st, weg }));
  const G = T.PLVisProfiel.gPiek;
  let p1 = G(null, 0.1, -0.8, 0);
  p1 = G(p1, 0, -0.2, 1000);
  waar('gPiek: binnen 3 s wint de grootste uitslag', p1.y === -0.8, JSON.stringify(p1));
  p1 = G(p1, 0, -0.2, 3500);
  waar('gPiek: na 3 s valt hij terug naar de huidige stand', p1.y === -0.2 && p1.t === 3500, JSON.stringify(p1));
  waar('gPiek: lengte en zij tellen samen (0,6 bij 0,6 is groter dan 0,8)', G({ x: 0, y: -0.8, t: 0 }, 0.6, 0.6, 100).x === 0.6);
  // Het G-vizier (28-10-2026): maximum per richting en het lichtspoor
  const M = T.PLVisProfiel.gMax;
  let m = M(null, 0.3, 0.2, 0); m = M(m, -0.4, -0.7, 100); m = M(m, 0.1, 0.1, 200);
  waar('gMax: per richting de hoogste (optrekken 0,2, remmen 0,7, rechtsaf 0,3, linksaf 0,4)', m.voor === 0.2 && m.rem === 0.7 && m.rechts === 0.3 && m.links === 0.4, JSON.stringify(m));
  waar('gMax: een kwartier zonder meting is een nieuwe rit', M(m, 0.05, 0, 200 + T.PLVisProfiel.G_MAX_PAUZE_MS + 1).rem === 0);
  waar('gMax: tussendoor gemeten houdt hij vast', M(m, 0.05, 0, 200 + T.PLVisProfiel.G_MAX_PAUZE_MS - 1).rem === 0.7);
  const S = T.PLVisProfiel.gSpoorBij;
  let h = S([], 0, 0, 0); h = S(h, 0.2, 0, 500); h = S(h, 0.4, 0, 1600);
  waar('spoor: alleen de laatste anderhalve seconde', h.length === 2 && h[0].t === 500, JSON.stringify(h));
  waar('spoor: in de punten van de tekening, zij-G gespiegeld zoals de stip', T.PLVisProfiel.gSpoorPunten(h) === '84.0,100.0 68.0,100.0', T.PLVisProfiel.gSpoorPunten(h));
  P.bij('telemetrie', indG, 'TL03', -0.6, 'ok'); P.bij('telemetrie', indG, 'TL04', -0.3, 'ok');
  waar('het vizier toont de hoogste rem en linksaf van deze rit', els['vpf-g-max-rem'] && els['vpf-g-max-rem'].textContent === '0,60' && els['vpf-g-max-links'].textContent === '0,30',
    JSON.stringify(['rem', 'links', 'voor'].map(k => els['vpf-g-max-' + k] && els['vpf-g-max-' + k].textContent)));
  waar('…en nog geen optrekken (onder 0,05 g een streepje)', els['vpf-g-max-voor'].textContent === '—');
  waar('de totale G staat in het vizier', els['vpf-g-tot'] && els['vpf-g-tot'].textContent === '0,67 g', els['vpf-g-tot'] && els['vpf-g-tot'].textContent);
  T.PLVisProfiel.gWis();
  waar('Nulstellen wist ook de maxima en het spoor', els['vpf-g-max-rem'].textContent === '—' && els['vpf-f-gspoor'].attr.points === '', JSON.stringify(els['vpf-f-gspoor'].attr));
}

console.log('\n9. Diesel: andere sensoren op dezelfde weergaven (#393)');
{
  const T = laad(BRON), els = {};
  T.document = { getElementById: id => (els[id] = els[id] || { attr: {}, classList: { remove() {}, add() {}, toggle() {} }, style: {},
    setAttribute(k, v) { this.attr[k] = String(v); }, getAttribute(k) { return this.attr[k]; } }) };
  const P = T.PLVisProfiel, alles = () => true;
  const eB = P.indeling('emissie', alles, 'benzine'), eD = P.indeling('emissie', alles, 'diesel');
  waar('benzine: emissie blijft lambda en de trims', eB.plekken.lambda === '0124' && eB.plekken.kort === '0106', JSON.stringify(eB.plekken));
  waar('diesel: emissie toont roetfilter, NOx, AdBlue en regeneratie, geen lambda of trims',
    eD.plekken.dpf === '017A' && eD.plekken.nox === '0183' && eD.plekken.adblue === '0185' && eD.plekken.regen === '018B'
    && !('lambda' in eD.plekken) && !('kort' in eD.plekken) && eD.plekken.egr === '012C', JSON.stringify(eD.plekken));
  const hD = P.html('emissie', eD);
  waar('diesel: geen lambdaschaal "1,00 is de ideale verbranding" op het scherm', !/vpf-lambda|ideale verbranding/.test(hD));
  const mD = P.indeling('motor', alles, 'diesel');
  waar('diesel: motor toont laaddruk en injectie, niet de ontsteking', mD.plekken.map === '0170' && mD.plekken.timing === '015D', JSON.stringify(mD.plekken));
  waar('diesel: de gasring volgt het pedaal, niet de gasklep', mD.plekken.gasklep === '0149', mD.plekken.gasklep);
  waar('diesel: verbruik toont laaddruk in plaats van luchtmassa', P.indeling('verbruik', alles, 'diesel').plekken.laad === '0170');
  waar('diesel: temperatuur toont het uitlaatgas', P.indeling('temp', alles, 'diesel').plekken.uitlaat === '0178');
  P.html('motor', mD); P.bij('motor', mD, '010C', 3000, 'ok');
  waar('diesel: 3000 tpm is de helft van de ring (schaal 6000)', els['vpf-f-toeren'].attr['stroke-dasharray'] === '37.5 100', els['vpf-f-toeren'].attr['stroke-dasharray']);
  waar('diesel: de neonring zegt "Gaspedaal"', /Gaspedaal/.test(P.html('motor', mD)));
  waar('zonder motorsoort (onbekend) is het de benzinekaart', P.indeling('emissie', alles).plekken.lambda === '0124');
  const Tm = laad(BRON.replace("  if(motor==='diesel' || dieselHybride(motor))", "  if(false)")).PLVisProfiel;
  waar('tegenproef: zonder dieselplekken staat er weer lambda op een diesel', 'lambda' in Tm.indeling('emissie', alles, 'diesel').plekken);
  const Tk = laad(BRON.replace("  const p=voor(id, motor, opts && opts.ruim ? '*' : standNu());", "  const p=zoek(id);")).PLVisProfiel;
  waar('tegenproef: ketens zonder motor zetten de roetfilter-PIDs niet aan', !Tk.ketens('emissie', 'diesel').some(k => k.indexOf('017A') >= 0)
    && P.ketens('emissie', 'diesel').some(k => k.indexOf('017A') >= 0));
}
{
  // Gekoppeld: Slim visueel geeft de motorsoort door.
  const c = {
    console: { log() {}, warn() {}, error() {} }, Date: Date, setInterval: () => 1, clearInterval: () => {},
    activePIDs: new Set(['010C', '010D', '017A', '0124']), hiddenPIDs: new Set(), pidVals: {}, pidHist: {}, _pidLastUpd: {}, _pidLastUpdPause: {},
    PLSched: { dood: () => false, interval: () => 120 }, PLGate: { stats: () => ({ turbo: false }) },
    detectEngineType: () => 'diesel', localStorage: { getItem: () => 'emissie', setItem() {} }
  };
  c.window = c; vm.createContext(c);
  vm.runInContext(lees('pidlane-data.js'), c, { filename: 'pidlane-data.js' });
  c.getPidDef = p => c.ALL_PID_DEFS[p] || null; c.PLBus = { pausedTotal: () => 0 };
  vm.runInContext(BRON, c, { filename: 'pidlane-visprofiel.js' });
  vm.runInContext(lees('pidlane-toon.js'), c, { filename: 'pidlane-toon.js' });
  vm.runInContext(lees('pidlane-visueel.js'), c, { filename: 'pidlane-visueel.js' });
  c.PLVisProfiel.bewaar('emissie');
  c.PLVisueel.start();
  const i = c.PLVisueel.indeling();
  waar('Slim visueel geeft "diesel" door: het emissiescherm kiest het roetfilter', i.profiel && i.profiel.motor === 'diesel' && i.profiel.plekken.dpf === '017A', JSON.stringify(i.profiel));
  c.PLVisueel.stop();
}

console.log('\n8. Het emissiescherm is donker (06-10-2026)');
{
  // Tot 06-10 een witte kaart, ook in het donkere thema; 's avonds in de auto
  // verblindde hij. Getoetst op de helderheid van de achtergrond en de tekst.
  const css = lees('pidlane.css');
  const m = css.match(/\.vpf-licht \{[^}]*background:(#[0-9a-f]{6});[^}]*color:(#[0-9a-f]{6});/i);
  const lum = h => { const n = parseInt(h.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
  waar('.vpf-licht heeft een achtergrond en een tekstkleur', !!m);
  if (m) {
    waar('de achtergrond is donker (helderheid < 0,2)', lum(m[1]) < 0.2, m[1] + ' = ' + lum(m[1]).toFixed(2));
    waar('…en de tekst licht, dus leesbaar', lum(m[2]) > 0.7, m[2]);
  }
}

console.log('\n10. Telefoon niet vast in de houder: heel dof (06-10-2026)');
{
  function keurLos(bron) {
    const els = {};
    const mk = () => { const k = new Set(); return { classList: { toggle: (n, aan) => { if (aan) k.add(n); else k.delete(n); }, contains: n => k.has(n) } }; };
    const c = laad(bron);
    c.document = { getElementById: id => (els[id] = els[id] || mk()) };
    let vast = false;
    c.PLTelemetrie = { los: pid => /^TL/.test(pid) && !vast };
    const ind = { motor: 'benzine', plekken: { helling: 'TL01', kanteling: 'TL02', lengte: 'TL03', dwars: 'TL04', 'hz-helling': 'TL01', 'hz-kanteling': 'TL02' } };
    c.PLVisProfiel.dof('telemetrie', ind, () => false);
    const losNu = ['helling', 'lengte'].every(r => els['vpf-p-' + r] && els['vpf-p-' + r].classList.contains('los'));
    vast = true;
    c.PLVisProfiel.dof('telemetrie', ind, () => false);
    const losDaarna = ['helling', 'lengte'].some(r => els['vpf-p-' + r].classList.contains('los'));
    return { losNu, losDaarna };
  }
  const r = keurLos(BRON);
  waar('niet vast: helling en G-cirkel krijgen de klasse los', r.losNu, JSON.stringify(r));
  waar('weer vast: de klasse gaat eraf', !r.losDaarna, JSON.stringify(r));
  waar('tegenproef: zonder de regel blijft alles helder',
    !keurLos(BRON.replace("    e.classList.toggle('los', l);", '')).losNu);
  const css = lees('pidlane.css');
  const m = css.match(/\.vpf \.los[^{]*\{[^}]*opacity:\s*([0-9.]+)/), o = css.match(/\.vpf \.oud \{[^}]*opacity:\s*([0-9.]+)/);
  waar('los is doffer dan oud', m && o && parseFloat(m[1]) < parseFloat(o[1]), (m && m[1]) + ' tegen ' + (o && o[1]));
}

// ── een plek zelf invullen (06-10-2026) ──
console.log('\n— een plek zelf invullen: op naam, met de hand, nooit dubbel —');
{
  // Wat de CX-5 op 06-10 gaf: geen 015C en geen 0146, wel een eigen
  // motorolietemperatuur en de accuspanning.
  const cx5 = ['0105', '010F', '013C', '221310', '0142'];
  const defs = [
    { pid: '0105', name: 'Koelvloeistof', unit: '°C' }, { pid: '010F', name: 'Inlaatlucht', unit: '°C' },
    { pid: '013C', name: 'Katalysator B1S1', unit: '°C' }, { pid: '221310', name: 'Motorolietemperatuur', unit: '°C', min: -40, max: 200 },
    { pid: '0142', name: 'Accuspanning', unit: 'V', min: 0, max: 20 }];
  let i = P.indeling('temp', mag(cx5), 'benzine', { keuze: {}, defs });
  waar('automatisch: de eigen motorolietemperatuur vult OLIE', i.plekken.olie === '221310', JSON.stringify(i.plekken));
  waar('…met het label en de schaal van de plek (geen vervanging)', !i.vervang.olie, JSON.stringify(i.vervang));
  waar('BUITEN blijft leeg: er is geen sensor die zo heet', i.plekken.buiten === null, JSON.stringify(i.plekken));
  waar('de ketens zetten 221310 erbij, zodat Slim visueel hem aanzet',
    JSON.stringify(P.ketens('temp', 'benzine', { keuze: {}, defs })[1]) === JSON.stringify(['015C', '221310']), JSON.stringify(P.ketens('temp', 'benzine', { keuze: {}, defs })));
  waar('zonder opts: de indeling van vóór 06-10 (OLIE leeg op de CX-5)', P.indeling('temp', mag(cx5)).plekken.olie === null);
  // Geen lege balk (28-10-2026): BUITEN krijgt uit de reserve iets verwants
  const cx5r = cx5.concat(['0168', '0104']);
  let r = P.indeling('temp', mag(cx5r), 'benzine', { keuze: {}, defs });
  waar('reserve: BUITEN krijgt geen tweede inlaatsensor (dubbel), maar iets anders, met zijn eigen naam en schaal', r.plekken.buiten === '0104' && r.vervang.buiten && r.vervang.buiten.kort === 'Last' && r.vervang.buiten.reserve === true, JSON.stringify([r.plekken, r.vervang]));
  waar('reserve: een plek met een eigen sensor houdt die (geen vervanging)', r.plekken.koel === '0105' && !r.vervang.koel && r.plekken.olie === '221310' && !r.vervang.olie, JSON.stringify(r.plekken));
  r = P.indeling('temp', mag(['0105', '0104', '0110']), 'benzine', { keuze: {}, defs: [] });
  const leeg = Object.keys(r.plekken).filter(k => !r.plekken[k]);
  waar('reserve: zonder temperatuursensoren eerst de warmte erbij (belasting, luchtmassa), elk één keer',
    r.plekken.olie === '0104' && r.plekken.inlaat === '0110' && r.vervang.olie.eenheid === '%' && r.vervang.inlaat.eenheid === 'g/s', JSON.stringify(r.plekken));
  waar('reserve: wat er echt niet is blijft leeg, nooit dubbel', leeg.join() === 'buiten,kat' && new Set(Object.values(r.plekken).filter(Boolean)).size === 3, JSON.stringify(r.plekken));
  r = P.indeling('temp', mag(['0105', '0167', '0168', '0104']), 'benzine');
  waar('geen dubbele temperatuur: 0167 (koelwater) en 0168 (inlaat) nooit als reserve naast 0105 (de CX-5, 28-10-2026)', r.plekken.koel === '0105' && r.plekken.olie === '0104' && Object.values(r.plekken).indexOf('0167') < 0 && r.plekken.inlaat === '0168', JSON.stringify(r.plekken));
  r = P.indeling('temp', mag(['0167', '0104']), 'benzine');
  waar('…en heeft de auto geen 0105, dan is 0167 het koelwater zelf', r.plekken.koel === '0167' && !r.vervang.koel && r.plekken.olie === '0104', JSON.stringify(r.plekken));
  r = P.indeling('emissie', mag(['0124', '0106', '0107', '0115', '012C', '0178', '0104']), 'benzine');
  waar('emissie: geen katalysatortemperatuur, dan het uitlaatgas met zijn eigen naam (geen lege balk)', r.plekken.kat === '0178' && r.vervang.kat && r.vervang.kat.kort === 'Uitlaat', JSON.stringify([r.plekken, r.vervang]));
  r = P.indeling('emissie', mag(['0106', '0107', '0115', '012C', '0104']), 'benzine');
  waar('emissie: de lambdaschaal en de trims krijgen nooit een reserve (ze zouden iets anders zeggen dan ze tonen)', r.plekken.lambda === null && r.plekken.kat === '0104', JSON.stringify(r.plekken));
  waar('de ketens noemen de reserve niet (die zet Slim visueel één per plek aan)', P.ketens('temp', 'benzine')[3].join() === '0146');
  const rh = P.html('temp', P.indeling('temp', mag(['0105', '0104']), 'benzine'));
  waar('de tekening toont het label van de reserve', /Last/.test(rh), rh.slice(0, 300));

  i = P.indeling('temp', mag(cx5), 'benzine', { keuze: { 'temp/buiten': '0142' }, defs });
  waar('met de hand: de accuspanning op BUITEN', i.plekken.buiten === '0142', JSON.stringify(i.plekken));
  waar('…met zijn eigen naam, eenheid en schaal', i.vervang.buiten && i.vervang.buiten.eenheid === 'V' && i.vervang.buiten.lo === 0 && i.vervang.buiten.hi === 20 && i.vervang.buiten.kort === 'Accuspann…',
    JSON.stringify(i.vervang));
  const h = P.html('temp', i);
  waar('de tekening toont het label van de gekozen sensor', /<small>Accuspann…<\/small>/.test(h), h.slice(0, 200));
  i = P.indeling('temp', mag(cx5), 'benzine', { keuze: { 'temp/buiten': '0105' }, defs });
  waar('nooit dubbel: koelwater gekozen voor BUITEN staat al op KOEL; KOEL houdt hem, BUITEN blijft leeg',
    i.plekken.koel === '0105' && i.plekken.buiten === null, JSON.stringify(i.plekken));
  i = P.indeling('temp', mag(cx5), 'benzine', { keuze: { 'temp/olie': '0146' }, defs });
  waar('een keuze die deze auto niet geeft: terug naar automatisch, niet leeg', i.plekken.olie === '221310', JSON.stringify(i.plekken));

  P.zetKeuze('temp', 'buiten', '0142');
  waar('zetKeuze bewaart per profiel en plek', P.keuzes()['temp/buiten'] === '0142', JSON.stringify(P.keuzes()));
  P.zetKeuze('temp', 'buiten', '');
  waar('…en "Automatisch" haalt hem weg', !('temp/buiten' in P.keuzes()), JSON.stringify(P.keuzes()));
  const tel = P.html('telemetrie', P.indeling('telemetrie', () => true));
  waar('het telemetriescherm heeft een knop Nulstellen', /class="vpf-tel-nul"[^>]*onclick="PLVisProfiel\.nulstellen\(\)"/.test(tel));
  C.PLTelemetrie = { nulstellen: () => true }; C.showToast = () => {};
  waar('Nulstellen roept PLTelemetrie.nulstellen() aan', P.nulstellen() === true);
}

console.log('\nG2. Hyperlane op een hybride zonder vermogensvraag (#716)');
{
  // Zonder CA18 valt de grote ring terug op 010C. Dan is het weer de toerenring:
  // naam en schaal van Toerental, niet het toerental onder "Vermogen %" op −50…100.
  const zonder = P.indeling('hyperlane', q => q !== 'CA18', 'hybride', {});
  waar('zonder CA18: 010C op de grote ring, als gewone plek', zonder.plekken.toeren === '010C' && zonder.basis.toeren === true, JSON.stringify(zonder.basis));
  const h = P.html('hyperlane', zonder);
  waar('…met het label van het toerental, niet Vermogen', !/Vermogen/.test(h), h.slice(0, 120));
  const met = P.indeling('hyperlane', () => true, 'hybride', {});
  waar('tegenproef: met CA18 blijft het de vermogensring', met.plekken.toeren === 'CA18' && !met.basis.toeren && /Vermogen/.test(P.html('hyperlane', met)));
}

console.log('\nH. De energieweergave voor hybride en EV (#435)');
{
  const H = laad(BRON), Q = H.PLVisProfiel;
  waar('hybride zonder keuze: opent op de energieweergave', Q.lees('hybride') === 'vermogen');
  waar('EV zonder keuze: ook', Q.lees('ev') === 'vermogen');
  waar('benzine zonder keuze: basis, zoals altijd', Q.lees('benzine') === 'basis' && Q.lees() === 'basis');
  Q.bewaar('temp');
  waar('een eigen keuze gaat voor, ook bij een hybride', Q.lees('hybride') === 'temp');

  const hyb = Q.voor('motor', 'hybride'), ben = Q.voor('motor', 'benzine'), die = Q.voor('motor', 'diesel');
  waar('hybride: de weergave heet Energie', hyb.naam === 'Energie' && ben.naam === 'Motor' && die.naam === 'Motor', [hyb.naam, ben.naam, die.naam].join());
  const rollen = hyb.plekken.map(x => x.rol).join();
  waar('hybride: energie, aandrijfaccu, motor, snelheid en de tegels aandrijving, versnelling, bereik (#437)', rollen === 'energie,hvaccu,motor,snel,aandeel,versn,bereik', rollen);
  waar('benzine houdt toeren, belasting en gasklep', ben.plekken.map(x => x.rol).slice(0, 3).join() === 'toeren,last,gasklep');
  waar('de energiering leest het pedaal, niet de gasklep', hyb.plekken[0].keten.indexOf('0111') < 0 && hyb.plekken[0].keten[0] === '015A');

  const ind = Q.indeling('motor', mag(['0149', '015B', '010C', '010D', '0142', '0104']), 'hybride');
  waar('indeling: energie op 0149, accu op 015B, motor op 010C, snelheid op 010D', ind.plekken.energie === '0149' && ind.plekken.hvaccu === '015B' && ind.plekken.motor === '010C' && ind.plekken.snel === '010D', JSON.stringify(ind.plekken));
  const ketens = Q.ketens('motor', 'hybride');
  waar('de ketens zetten pedaal en snelheid aan', ketens.some(k => k.indexOf('0149') >= 0) && ketens.some(k => k.indexOf('010D') >= 0));

  const html = Q.html('motor', ind), hb = Q.html('motor', Q.indeling('motor', mag(['010C', '0104', '0111']), 'benzine'));
  waar('hybride: een toestand in het midden, geen toerental-getal', /id="vpf-w-toestand"/.test(html) && /id="vpf-w-snel"/.test(html) && !/id="vpf-w-toeren"/.test(html));
  waar('hybride: drie ringen, met de energiering buiten', /r-energie/.test(html) && /r-hvaccu/.test(html) && /r-motor/.test(html) && /r="86"[\s\S]*?id="vpf-f-energie"/.test(html));
  waar('hybride: de snelheid is geen tegel', !/<small>Snelheid<\/small>/.test(html));
  waar('benzine: onveranderd, toerental in het midden', /id="vpf-w-toeren"/.test(hb) && !/vpf-w-toestand/.test(hb));

  // Het woord in het midden.
  const T = Q.toestandTekst;
  waar('accu rijdt: EV', T({ toestand: 'ACCU_RIJDT' }, { laden: false }) === 'EV');
  waar('motor draait: Motor (niet "Hybride": dat ziet OBD niet)', T({ toestand: 'DRAAIT_RIJDT' }, { laden: false }) === 'Motor');
  waar('laden wint van de toestand', T({ toestand: 'DRAAIT_RIJDT' }, { laden: true }) === 'Laden');
  waar('start/stop: Stil', T({ toestand: 'STARTSTOP' }, null) === 'Stil');
  waar('met een rijbeeld (#717) beslist het rijbeeld, niet een losse laadstand', T({ toestand: 'ACCU_RIJDT' }, { laden: true }, 'ev') === 'EV' && T({ toestand: 'ACCU_RIJDT' }, { laden: false }, 'laden') === 'Laden');
  waar('onbekend: een streepje', T({ toestand: 'ONBEKEND' }, null) === '—' && T(null, null) === '—');

  // De tegels (#437).
  const TT = Q.tegelTekst;
  waar('aandrijving: 64 (% EV)', TT('aandeel', { aandeel: 64 }) === '64' && TT('aandeel', {}) === '—');
  waar('versnelling: met teken en komma', TT('versn', { versnelling: 3.2 }) === '+3,2' && TT('versn', { versnelling: -5 }) === '−5,0' && TT('versn', { versnelling: 0 }) === '0,0');
  waar('versnelling: een gekke waarde blijft binnen twee cijfers', TT('versn', { versnelling: 4000 }) === '+99,0');
  waar('bereik: het totaal', TT('bereik', { bereik: { totaal: 512, brandstof: 509, elektrisch: 3 } }) === '512' && TT('bereik', { bereik: null }) === '—');
  waar('hybride: de tegels staan in beeld, 12V/belasting/verbruik niet meer', /id="vpf-w-aandeel"/.test(html) && /id="vpf-w-versn"/.test(html) && /id="vpf-w-bereik"/.test(html) && !/<small>12V-accu/.test(html));

  // energie() op een nep-DOM.
  const els = {};
  const elm = () => { const k = new Set(), a = {}; return { textContent: '', setAttribute: (n, v) => { a[n] = v; }, getAttribute: n => a[n], classList: { toggle: (c, v) => { if (v) k.add(c); else k.delete(c); }, contains: c => k.has(c) } }; };
  ['vpf-f-energie', 'vpf-p-energie', 'vpf-w-energie', 'vpf-w-toestand', 'vpf-w-aandeel', 'vpf-w-versn', 'vpf-w-bereik', 'vpf-p-bereik'].forEach(id => { els[id] = elm(); });
  H.document = { getElementById: id => els[id] || null };
  Q.energie('motor', ind, { leeg: false, vraag: 60, laad: 0, laden: false, tekst: '60%' }, { toestand: 'ACCU_RIJDT' });
  waar('vraag 60%: de ring 45 van 75 gevuld, blauw', els['vpf-f-energie'].getAttribute('stroke-dasharray') === '45.0 100' && !els['vpf-p-energie'].classList.contains('laden'), els['vpf-f-energie'].getAttribute('stroke-dasharray'));
  waar('…met 60% en EV erbij', els['vpf-w-energie'].textContent === '60%' && els['vpf-w-toestand'].textContent === 'EV');
  Q.energie('motor', ind, { leeg: false, vraag: 10, laad: 0, laden: false, tekst: '10%' }, null, { aandeel: 71, versnelling: 1.5, bereik: { totaal: 420, brandstof: 420, elektrisch: null } });
  waar('de tegels krijgen hun waarde', els['vpf-w-aandeel'].textContent === '71' && els['vpf-w-versn'].textContent === '+1,5' && els['vpf-w-bereik'].textContent === '420');
  Q.bij('motor', ind, '010D', 50, 'ok');
  waar('een ruwe snelheid (50) overschrijft de versnellingstegel niet', els['vpf-w-versn'].textContent === '+1,5', els['vpf-w-versn'].textContent);
  waar('het bereik zegt waar het uit bestaat', /Brandstof 420 km/.test(els['vpf-p-bereik'].getAttribute('title')) && /accu nog niet geleerd/.test(els['vpf-p-bereik'].getAttribute('title')));
  Q.energie('motor', ind, { leeg: false, vraag: 0, laad: 40, laden: true, tekst: 'laden' }, { toestand: 'ACCU_RIJDT' });
  waar('laden 40%: de ring groen, 30 van 75', els['vpf-p-energie'].classList.contains('laden') && els['vpf-f-energie'].getAttribute('stroke-dasharray') === '30.0 100' && els['vpf-w-toestand'].textContent === 'Laden');
  Q.energie('motor', Q.indeling('motor', mag(['010C']), 'benzine'), { leeg: false, vraag: 99, laad: 0, laden: false, tekst: '99%' }, null);
  waar('op de benzineweergave doet energie() niets', els['vpf-w-energie'].textContent === 'laden');
  Q.bij('motor', ind, '0149', 15, 'ok');
  waar('een ruwe pedaalwaarde (15% in rust) overschrijft de energiering niet', els['vpf-f-energie'].getAttribute('stroke-dasharray') === '30.0 100' && els['vpf-w-energie'].textContent === 'laden');
}

console.log('\n12. Klassiek: een oude auto met weinig sensoren (22-11-2026)');
function klassiekLaad(bron) {
  const c = laad(bron);
  vm.runInContext(lees('pidlane-werkgebied.js'), c, { filename: 'pidlane-werkgebied.js' });
  const els = {};
  c.document = { getElementById: id => (els[id] = els[id] || { attr: {}, style: {}, textContent: '', className: '',
    classList: { remove() {}, add() {}, toggle() {} }, setAttribute(k, v) { this.attr[k] = String(v); }, getAttribute(k) { return this.attr[k]; } }) };
  return { P: c.PLVisProfiel, W: c.PLWerkgebied, els: els, c: c };
}
{
  // Een Astra G uit 2002: geen 0142, geen 010F.
  const oud = ['010C', '010D', '0104', '0111', '0105', '0106', '0107', '0114'];
  const zonder = (bron) => { const K = klassiekLaad(bron); return K.P.html('klassiek', K.P.indeling('klassiek', q => oud.indexOf(q) >= 0)); };
  const h = zonder(BRON);
  waar('een temperatuurbalk zonder sensor wordt niet getekend: geen lege plekken', /id="vpf-p-koel"/.test(h) && !/id="vpf-p-inlaat"/.test(h) && !/id="vpf-p-accu"/.test(h));
  waar('tegenproef: zonder de `weg`-regel staan inlaat en accu er leeg bij',
    /id="vpf-p-inlaat"/.test(zonder(BRON.replace("(!x.weg || pid(x.rol))", "true"))));
  waar('strook, werkgebied, trim per gebied en sonde staan erin', ['vpf-w-snel', 'vpf-w-toeren', 'vpf-kl-gear', 'vpf-f-last', 'vpf-f-gas', 'vkl-punt', 'vkl-c-0', 'vkl-c-95', 'vkl-trim', 'vkl-golf'].every(id => h.indexOf('id="' + id + '"') >= 0));

  const D = klassiekLaad(BRON), iD = D.P.indeling('klassiek', () => true, 'diesel'), hD = D.P.html('klassiek', iD);
  const geenTrim = (() => { const K = klassiekLaad(BRON); return K.P.html('klassiek', K.P.indeling('klassiek', q => ['010C', '010D', '0104'].indexOf(q) >= 0)); })();
  waar('zonder trims en sonde: geen lege trimkaart en geen lege sondekaart', !/vkl-trim|vkl-golf/.test(geenTrim) && /vkl-werk/.test(geenTrim));
  waar('tegenproef: zonder de pid-controle staat de trimkaart er leeg bij',
    /vkl-trim/.test((() => { const K = klassiekLaad(BRON.replace("if(pid('kort') || pid('lang')){", "if(P('kort') || P('lang')){")); return K.P.html('klassiek', K.P.indeling('klassiek', q => ['010C', '010D', '0104'].indexOf(q) >= 0)); })()));
  waar('diesel: geen trims en geen sonde (#393), wel het werkgebied tot 6000', !/vkl-trim|vkl-golf/.test(hD) && /vkl-werk/.test(hD) && />6000</.test(hD));
  waar('diesel: het gaspedaal gaat vóór de gasklep', iD.plekken.gas === '0149', iD.plekken.gas);

  // Waarden komen aan: de ring, het werkgebied, de trim.
  const K = klassiekLaad(BRON), ind = K.P.indeling('klassiek', q => oud.indexOf(q) >= 0);
  K.P.html('klassiek', ind);
  K.P.bij('klassiek', ind, '010C', 4000, 'ok');
  waar('4000 tpm = de ring om de versnelling half gevuld (37,5 van 75)', K.els['vpf-f-toeren'].attr['stroke-dasharray'] === '37.5 100', K.els['vpf-f-toeren'].attr['stroke-dasharray']);
  waar('…en het getal ernaast', K.els['vpf-w-toeren'].textContent === '4000');
  K.P.bij('klassiek', ind, '0104', 40, 'ok');
  K.P.bij('klassiek', ind, '0105', 90, 'ok');
  K.P.bij('klassiek', ind, '010C', 2600, 'ok');
  const t0 = K.W.live(Date.now());
  waar('toeren met verse last tellen in het werkgebied', t0.model.totaal >= 0 && t0.rpm === 2600 && t0.last === 40, JSON.stringify({ rpm: t0.rpm, last: t0.last }));
  K.P.bij('klassiek', ind, '0104', 250, 'ok');
  waar('de staande lastbalk blijft binnen 0–100 bij een kapotte waarde', K.els['vpf-f-last'].style.height === '100.0%', K.els['vpf-f-last'].style.height);

  // Een met de hand gekozen sensor op een plek voedt het werkgebied niet:
  // een andere grootheid als "last" zou het raster vervuilen.
  const M = klassiekLaad(BRON), indM = M.P.indeling('klassiek', q => ['010C', '0104', '2201AB'].indexOf(q) >= 0, 'benzine', { keuze: { 'klassiek/last': '2201AB' }, defs: [{ pid: '2201AB', name: 'Iets anders', unit: 'bar', min: 0, max: 5 }] });
  M.P.html('klassiek', indM);
  M.P.bij('klassiek', indM, '2201AB', 3, 'ok');
  waar('een eigen sensor op de plek Last gaat niet als last het werkgebied in', indM.plekken.last === '2201AB' && M.W.live(Date.now()).last === null);
  const M2 = klassiekLaad(BRON.replace("x.keten.indexOf(pid)>=0)\n      PLWerkgebied.voed", "true)\n      PLWerkgebied.voed"));
  const indM2 = M2.P.indeling('klassiek', q => ['010C', '0104', '2201AB'].indexOf(q) >= 0, 'benzine', { keuze: { 'klassiek/last': '2201AB' }, defs: [{ pid: '2201AB', name: 'Iets anders', unit: 'bar', min: 0, max: 5 }] });
  M2.P.bij('klassiek', indM2, '2201AB', 3, 'ok');
  waar('tegenproef: zonder de ketencontrole wordt 3 bar een last van 3%', M2.W.live(Date.now()).last === 3);
}

console.log('\n' + (fout ? 'FOUT: ' + fout + ' van ' + (ok + fout) : 'goed: ' + ok + ' ok, 0 fout'));
process.exit(fout ? 1 : 0);
