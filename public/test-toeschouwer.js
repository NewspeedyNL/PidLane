// ══════════════════════════════════════════════════════════════════
// test-toeschouwer.js — PLToeschouwer ziet stilstand, rijden, contact uit
// en helling, en meldt elke wissel als `pl-toestand` aan het ritverslag
// ──────────────────────────────────────────────────────────────────
// De echte module, met vm geladen. Wat hier rood moet
// worden: een meetgat dat als stilstand telt, een korte dip die als stop
// telt, een bevroren timer die uren rijden boekt, een wissel die het
// ritverslag niet hoort (sinds 06-12-2026 de enige afnemer), en een klant die markeringen van een testmiddel in zijn log krijgt.
//
// Draaien vanuit public/:  node test-toeschouwer.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let fout = 0, n = 0;
function toets(naam, waar, uitleg) {
  n++;
  if (waar) { console.log('  ok    ' + naam); return; }
  fout++;
  console.log('  FOUT  ' + naam + (uitleg ? '\n        ' + uitleg : ''));
}

function laad(o) {
  o = o || {};
  const s = {
    console, Date, Math, JSON, Object, Array, String, Number, isFinite,
    pidHist: {}, connected: true, demoMode: false,
    gemarkeerd: [],
    plMarkeer: function (t, opm) { s.gemarkeerd.push(t + ' | ' + opm); },
    isAdmin: function () { return o.admin !== false; },
    CustomEvent: function (n, d) { this.type = n; this.detail = d && d.detail; },
    events: [],
    dispatchEvent: function (e) { s.events.push(e); },
    log: function () { }, btDiag: function () { }
  };
  s.window = s;
  vm.createContext(s);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-toeschouwer.js'), 'utf8'), s, { filename: 'pidlane-toeschouwer.js' });
  if (!s.PLToeschouwer) throw new Error('PLToeschouwer ontbreekt');
  return s;
}

/* Een rit als reeks seconden: [kmh|null, contactStil, helling]. */
function rij(s, t0, reeks) {
  let t = t0;
  reeks.forEach(function (r) {
    s.pidHist['010D'] = r[0] === null ? [] : [{ t: t, v: r[0] }];
    s.PLContact = { stil: function () { return !!r[1]; } };
    s.PLTelemetrie = { hellingVast: function () { return r[2] === undefined ? null : r[2]; } };
    s.PLToeschouwer.tik(t);
    t += 1000;
  });
  return t;
}
function herhaal(x, k) { const u = []; for (let i = 0; i < k; i++) u.push(x); return u; }

console.log('\n1. de pure kern: toestandVan');
{
  const s = laad();
  const tv = s.PLToeschouwer._kern.toestandVan;
  toets('niet verbonden is geen toestand (null)', tv({ verbonden: false, kmh: 0 }) === null);
  toets('contact uit wint van de snelheid', tv({ verbonden: true, kmh: 50, contactStil: true }) === 'contact-uit');
  toets('geen snelheid is onbekend, geen stilstand', tv({ verbonden: true, kmh: null }) === 'onbekend');
  toets('0 km/h is stil', tv({ verbonden: true, kmh: 0 }) === 'stil');
  toets('30 km/h is rijden', tv({ verbonden: true, kmh: 30 }) === 'rijden');
  toets('3 km/h na rijden blijft rijden (hysterese)', tv({ verbonden: true, kmh: 3 }, 'rijden') === 'rijden');
  toets('3 km/h zonder vorige is onbekend', tv({ verbonden: true, kmh: 3 }, null) === 'onbekend');
}

console.log('\n2. een rit: stil → rijden → stil → contact uit → aan');
{
  const s = laad();
  const T = s.PLToeschouwer;
  rij(s, 1e6, [].concat(herhaal([0], 10), herhaal([40], 60), herhaal([0], 20), herhaal([0, true], 15), herhaal([0], 10)));
  const ev = T.gebeurtenissen().map(function (e) { return e.soort; });
  toets('de volgorde klopt', ev.join(',') === 'stil,rijden,stil,contact-uit,contact-aan,stil', ev.join(','));
  toets('rijden telt ± 60 s', Math.abs(T.duurS('rijden') - 60) <= 4, String(T.duurS('rijden')));
  toets('stilstand telt ± 40 s', Math.abs(T.duurS('stil') - 40) <= 6, String(T.duurS('stil')));
  toets('contact uit telt ± 15 s', Math.abs(T.duurS('contact-uit') - 15) <= 4, String(T.duurS('contact-uit')));
  toets('app-maat toestand-stops = 2 (de eerste stilstand is geen stop)', T.maat('toestand-stops') === 2, String(T.maat('toestand-stops')));
  toets('app-maat toestand-contact-uit-n = 1', T.maat('toestand-contact-uit-n') === 1);
  toets('elke overgang werd een markering', s.gemarkeerd.length === 6 && /^toestand: stilstand/.test(s.gemarkeerd[0]), s.gemarkeerd.join(' // '));
  toets('de markering zegt dat hij automatisch is', s.gemarkeerd.every(function (m) { return /automatisch/.test(m); }));
}

console.log('\n3. wat niet als toestand mag tellen');
{
  const s = laad();
  const T = s.PLToeschouwer;
  rij(s, 1e6, [].concat(herhaal([50], 20), herhaal([null], 30), herhaal([50], 10)));
  toets('een meetgat midden in het rijden is geen stilstand', T.duurS('stil') === 0 && (T.stand().aantal.stil || 0) === 0, JSON.stringify(T.stand().duur));
  toets('het gat staat als toestand-gat-s (± 30)', Math.abs(T.maat('toestand-gat-s') - 30) <= 2, String(T.maat('toestand-gat-s')));
  toets('en rijden is één keer begonnen', T.stand().aantal.rijden === 1, JSON.stringify(T.stand().aantal));

  // #650: rit 30-10 gaf toestand-gat-s = 20 voor de opstart (0100 duurde 5 s, dan VIN en survey).
  const s0 = laad();
  rij(s0, 1e6, [].concat(herhaal([null], 20), herhaal([50], 30)));
  toets('de opstart vóór de eerste verse snelheid is geen gat (#650)', s0.PLToeschouwer.maat('toestand-gat-s') === 0, String(s0.PLToeschouwer.maat('toestand-gat-s')));
  toets('maar wel onbekende tijd', s0.PLToeschouwer.stand().duur.onbekend >= 15000, JSON.stringify(s0.PLToeschouwer.stand().duur));

  const s2 = laad();
  rij(s2, 1e6, [].concat(herhaal([50], 20), herhaal([0], 2), herhaal([50], 20)));
  toets('twee seconden 0 km/h is nog geen stop', (s2.PLToeschouwer.stand().aantal.stil || 0) === 0, JSON.stringify(s2.PLToeschouwer.stand().aantal));

  const s3 = laad();
  s3.pidHist['010D'] = [{ t: 1e6, v: 50 }];
  s3.PLToeschouwer.tik(1e6);
  s3.pidHist['010D'] = [{ t: 1e6 + 3600e3, v: 50 }];
  s3.PLToeschouwer.tik(1e6 + 3600e3);
  toets('een bevroren timer boekt geen uur rijden', s3.PLToeschouwer.duurS('rijden') <= 5, String(s3.PLToeschouwer.duurS('rijden')));

  const s4 = laad();
  s4.pidHist['010D'] = [{ t: 1e6 - 60e3, v: 0 }];
  s4.PLToeschouwer.tik(1e6);
  toets('een oude snelheid is geen snelheid', s4.PLToeschouwer.stand().toestand === null);

  const s5 = laad();
  toets('zonder waarneming geeft een maat null, geen 0', s5.PLToeschouwer.maat('toestand-stil-s') === null);
}

console.log('\n4. helling');
{
  const s = laad();
  const T = s.PLToeschouwer;
  rij(s, 1e6, [].concat(herhaal([40, false, 0.5], 10), herhaal([40, false, 4], 20), herhaal([0, false, 4], 10), herhaal([0, false, 0], 5)));
  toets('helling is één gebeurtenis', (T.stand().aantal.helling || 0) === 1, JSON.stringify(T.stand().aantal));
  toets('helling telt ± 30 s, ook stilstaand', Math.abs(T.duurS('helling') - 30) <= 4, String(T.duurS('helling')));
  const s2 = laad();
  rij(s2, 1e6, herhaal([40, false, null], 20));
  toets('zonder telefoon in de houder: geen helling', s2.PLToeschouwer.duurS('helling') === 0);
}

console.log('\n5. een klant krijgt geen markeringen');
{
  const s = laad({ admin: false });
  rij(s, 1e6, [].concat(herhaal([0], 5), herhaal([40], 10)));
  toets('wel gebeurtenissen', s.PLToeschouwer.gebeurtenissen().length === 2);
  toets('geen markeringen', s.gemarkeerd.length === 0, s.gemarkeerd.join(' // '));
}

console.log('\n6. elke wissel gaat als pl-toestand naar het ritverslag');
{
  const s = laad();
  rij(s, 1e6, [].concat(herhaal([0], 25), herhaal([40], 10)));
  const ev = s.events.filter(function (e) { return e.type === 'pl-toestand'; });
  toets('evenveel events als gebeurtenissen', ev.length === s.PLToeschouwer.gebeurtenissen().length && ev.length >= 2, ev.length + ' events');
  toets('met de soort in detail', ev.some(function (e) { return e.detail && e.detail.soort === 'rijden'; }), JSON.stringify(ev.map(function (e) { return e.detail; })));
  toets('ook bij een klant (het ritverslag kiest zelf wie meedoet)', (function () {
    const k = laad({ admin: false }); rij(k, 1e6, [].concat(herhaal([0], 5), herhaal([40], 10)));
    return k.events.filter(function (e) { return e.type === 'pl-toestand'; }).length === 2;
  })());
  toets('reset() begint opnieuw', (s.PLToeschouwer.reset(), s.PLToeschouwer.gezien() === false));
}

console.log('\n7. perioden: één lange periode blijft er één, en een nieuwe poging telt opnieuw');
{
  const s = laad();
  const T = s.PLToeschouwer;
  // 10 s rijden, 95 s contact uit, weer aan.
  let t = rij(s, 1e6, [].concat(herhaal([40], 10), herhaal([0, true], 95), herhaal([0], 6)));
  const p1 = T.periodenS('contact-uit');
  toets('95 s aan één stuk is één periode van ± 95 s', p1.length === 1 && p1[0] >= 95 && p1[0] <= 99, JSON.stringify(p1));
  T.nieuwePoging(t);
  t = rij(s, t, [].concat(herhaal([0], 3), herhaal([0, true], 30), herhaal([0], 6)));
  const p2 = T.periodenS('contact-uit');
  toets('na een nieuwe poging telt alleen de nieuwe periode', p2.length === 1 && p2[0] >= 30 && p2[0] <= 34, JSON.stringify(p2));
  toets('de som is niet nulgezet: 95 + 30 s contact uit', T.duurS('contact-uit') >= 125 && T.duurS('contact-uit') <= 136, String(T.duurS('contact-uit')));

  const s2 = laad();
  rij(s2, 1e6, [].concat(herhaal([0, true], 40), herhaal([0], 6), herhaal([0, true], 40), herhaal([0], 6)));
  toets('twee keer 40 s is geen periode van 80 s', (function (p) { return p.length === 2 && p.every(function (x) { return x >= 40 && x < 50; }); })(s2.PLToeschouwer.periodenS('contact-uit')), JSON.stringify(s2.PLToeschouwer.periodenS('contact-uit')));
  const s3 = laad();
  rij(s3, 1e6, [].concat(herhaal([0, false, 5], 20), herhaal([0, false, 0], 6), herhaal([0, false, 5], 8)));
  toets('de helling heeft eigen perioden, de lopende erbij', (function (p) { return p.length === 2 && p[0] >= 17 && p[0] <= 23 && p[1] >= 3 && p[1] <= 8; })(s3.PLToeschouwer.periodenS('helling')), JSON.stringify(s3.PLToeschouwer.periodenS('helling')));
}

console.log('\n' + (fout ? 'FOUT — ' + fout + ' van ' + n + ' toetsen' : 'Alles goed — ' + n + ' toetsen'));
process.exit(fout ? 1 : 0);
