// ══════════════════════════════════════════════════════════════════
// test-autofoto.js — alleen een zelfgekozen foto is de foto van de auto (#812)
// ──────────────────────────────────────────────────────────────────
// Tot 28-12-2026 zat er een witte Mazda CX-5 vast in de app. Elke CX-5 en
// CX-50 kreeg hem, en een andere auto ook als er eerder in de sessie een
// CX-5 of de Mazda-demo was herkend. Knipt de fotofuncties uit de echte
// pidlane-garage.js; de ankers laten de test stoppen als ze verdwijnen.
// Draaien vanuit public/:  node test-autofoto.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
let fout = 0;
function toets(naam, ok, uitleg) { console.log((ok ? '  ok   ' : '  FOUT ') + naam + (ok ? '' : ' — ' + uitleg)); if (!ok) fout++; }

const bron = fs.readFileSync(__dirname + '/pidlane-garage.js', 'utf8');
function knip(van, tot) {
  const a = bron.indexOf(van), b = bron.indexOf(tot, a);
  if (a < 0 || b < 0) { console.log('  FOUT anker weg: ' + van); process.exit(1); }
  return bron.slice(a, b);
}
const code = knip('var FOTO_SLEUTEL', 'function fotoHtml') + knip('function welkomFoto', '// ── handelingen vanuit het venster');

const EIGEN = 'data:image/webp;base64,AAAA', opslag = {}, img = { hidden: true, src: null, removeAttribute() { this.src = null; } };
let actief = null, kent = '';
const G = new Function('localStorage', 'document', 'magPlatform', 'actief', 'kentVerbinding', 'melding', code + ';return { fotoVoor, welkomFoto };')(
  { getItem: k => (k in opslag ? opslag[k] : null), setItem: (k, v) => { opslag[k] = v; }, removeItem: k => { delete opslag[k]; } },
  { getElementById: () => img }, () => true, () => actief, () => kent, () => {});
const thuis = herkend => { G.welkomFoto(herkend); return img.hidden ? null : img.src; };
const cx5 = { merk: 'MAZDA', model: 'CX-5', kenteken: 'AB-123-C' }, golf = { merk: 'VOLKSWAGEN', model: 'GOLF', kenteken: 'XY-987-Z' };

['CX-5', 'CX-50', 'CX-30'].forEach(m => toets(m + ' zonder eigen foto: geen foto', G.fotoVoor({ merk: 'MAZDA', model: m, kenteken: 'AB-123-C' }) === null, 'kreeg er wel een'));
toets('een herkende CX-5 brengt geen foto op Home', thuis({ merk: 'Mazda', model: 'CX-5' }) === null, img.src);
actief = golf;
toets('een Golf na een herkende CX-5: nog steeds geen foto', thuis() === null, img.src);
opslag.pl_autofoto_AB123C = EIGEN; kent = 'AB-123-C';
toets('een Golf actief, met de foto van het kenteken uit de verbinding: niet die foto', thuis() === null, img.src);
actief = null;
toets('zonder actief voertuig: wel de foto van dat kenteken', thuis() === EIGEN, img.src);
actief = cx5; kent = '';
toets('de eigen foto bij het actieve voertuig', thuis() === EIGEN && G.fotoVoor(cx5) === EIGEN, img.src);
opslag.pl_autofoto_AB123C = 'auto/mazda-cx-5-wit.webp';
toets('de oude standaardkeuze is geen gebroken plaatje', thuis() === null && G.fotoVoor(cx5) === null, img.src);

console.log(fout ? '\n' + fout + ' FOUT' : '\nalles goed');
process.exit(fout ? 1 : 0);
