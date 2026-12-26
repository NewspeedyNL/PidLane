// ═══════════════════════════════════════════════════════════════════
// test-wow.js — wanneer een moment van PLWow speelt (26-12-2026)
// ───────────────────────────────────────────────────────────────────
// Laadt de echte pidlane-wow.js. Rood hoort te worden: beweging bij wie die
// uitzet, een moment dat onder een ander venster verloren gaat, een teller
// die op een ander getal eindigt of een nieuwe meting overschrijft, en een
// naald die uitzwaait terwijl je rijdt of bij elke herbouw.
// Draaien vanuit public/:  node test-wow.js
// ═══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let fout = 0;
const toets = (naam, waar, uitleg) => { console.log((waar ? '  ok    ' : '  FOUT  ') + naam + (waar || uitleg === undefined ? '' : ' — ' + JSON.stringify(uitleg))); if (!waar) fout++; };

function app(o) {
  o = o || {};
  const s = { console, innerWidth: 400, innerHeight: 800, raf: [], klok: [], boven: null };
  s.window = s; s.document = { hidden: !!o.verborgen, elementFromPoint: () => s.boven };
  s.matchMedia = () => ({ matches: !!o.rustig });
  s.requestAnimationFrame = (f) => s.raf.push(f); s.setTimeout = (f, ms) => s.klok.push({ f, ms });
  vm.createContext(s);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-wow.js'), 'utf8'), s);
  s.beeld = (t) => { const r = s.raf; s.raf = []; r.forEach(f => f(t)); };
  s.el = (tekst, kinderen) => { const a = {}, k = new Set(), e = { textContent: tekst || '', isConnected: true, a, k, getAttribute: (n) => (n in a ? a[n] : null), setAttribute: (n, v) => { a[n] = v; }, removeAttribute: (n) => { delete a[n]; },
    classList: { add: (c) => k.add(c), remove: (c) => k.delete(c) }, getBoundingClientRect: () => ({ left: 10, top: 10, width: 40, height: 40 }), contains: (x) => x === e,
    querySelector: (q) => (kinderen || {})[q] || null, querySelectorAll: (q) => (kinderen || {})[q] || [] }; return e; };
  return s;
}

console.log('\n1. Verbonden: pas als Home te zien is');
let a = app(), ring = a.el(), b = a.el('88°'), held = a.el('', { '.th-ring': ring, '.th-chip b': [b] });
toets('bij het openen van de app gebeurt er niets', !a.PLWow.thuis(held, '', 'geen') && !a.PLWow.thuis(held, 'geen', 'geen'));
a.boven = a.el('de check');
toets('ligt de check eroverheen, dan wacht het', !a.PLWow.thuis(held, 'geen', 'verbonden') && !held.a['data-wow']);
a.boven = ring;
toets('gaat die dicht, dan speelt het alsnog', a.PLWow.thuis(held, 'gecheckt', 'gecheckt') && held.a['data-wow'] === 'verbonden');
toets('en maar één keer', !a.PLWow.thuis(held, 'gecheckt', 'gecheckt'));
a.klok.forEach(k => k.f());
toets('na afloop is de kaart weer gewoon', !held.a['data-wow']);

console.log('\n2. De teller');
a.beeld(1000); a.beeld(1300);
toets('onderweg een ander getal, met het graadteken erbij', b.textContent !== '88°' && /^\d+°$/.test(b.textContent), b.textContent);
a.beeld(2500);
toets('eindigt precies op wat er stond', b.textContent === '88°', b.textContent);
let v = a.el('14,1 V'); a.PLWow.tel(v, 900); a.beeld(1000); a.beeld(1400);
toets('een komma blijft een komma', /^\d+,\d V$/.test(v.textContent), v.textContent);
v.textContent = '13,9 V'; a.beeld(1500); a.beeld(3000);
toets('komt er een nieuwe meting binnen, dan blijft die staan', v.textContent === '13,9 V', v.textContent);
toets('een streepje telt niet', !a.PLWow.tel(a.el('—'), 900));

console.log('\n3. De meter');
const meter = () => { const svg = a.el(), vis = a.el('', { 'svg.vis-meter': svg }); vis.svg = svg; return vis; };
a = app(); let m = meter();
toets('zonder verse verbinding niet', !a.PLWow.meter(m, 0));
a.PLWow.verbinding(true);
toets('na het verbinden zwaait de naald', a.PLWow.meter(m, 0) && m.svg.k.has('vt-sweep'));
toets('een herbouw doet het niet over', !a.PLWow.meter(meter(), 0));
a.PLWow.verbinding(true); m = meter();
toets('rijd je al, dan geen verzonnen naald', !a.PLWow.meter(m, 50) && !m.svg.k.has('vt-sweep'));

console.log('\n4. Wie rust wil krijgt rust');
for (const [naam, o] of [['minder beweging', { rustig: true }], ['scherm uit beeld', { verborgen: true }]]) {
  a = app(o); const r = a.el(), t = a.el('88'); a.PLWow.verbinding(true);
  toets(naam + ': niets beweegt en het getal staat er meteen', !a.PLWow.uitslag(r) && !a.PLWow.tel(t, 900) && !a.PLWow.meter(meter(), 0) && !a.PLWow.rit(r) && t.textContent === '88' && !a.raf.length);
}

console.log('\n5. De opmaak');
const css = fs.readFileSync(path.join(__dirname, 'pidlane-wow.css'), 'utf8');
toets('geen eindeloze beweging', !/infinite/.test(css));
toets('de rem voor minder beweging staat er ook in', /prefers-reduced-motion:reduce\)[^}]*\[data-wow\][^}]*animation:none/.test(css));

console.log(fout ? '\n' + fout + ' FOUT' : '\nAlles goed');
process.exit(fout ? 1 : 0);
