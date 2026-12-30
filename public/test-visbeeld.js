// test-visbeeld.js — Vermogen, Ritlandschap en Rust: de rekenkant (30-12-2026)
//
// Laadt de echte pidlane-visbeeld.js in een vm. Wat hier telt: een klim wordt
// een heuvel, de kleur en de zin kloppen met het verbruik, en zonder telefoon
// in de houder beweert het beeld geen hoogte.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let ok = 0, fout = 0;
function waar(naam, w, uitleg) { if (w) { ok++; console.log('  ok    ' + naam); } else { fout++; console.log('  FOUT  ' + naam + (uitleg === undefined ? '' : ' — ' + JSON.stringify(uitleg))); } }
const c = { console: { log() {}, warn() {}, error() {} } }; c.window = c; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-visbeeld.js'), 'utf8'), c, { filename: 'pidlane-visbeeld.js' });
const B = c.PLVisBeeld;
// n seconden rijden met één stand; geeft de rit terug
function rij(m, n, s) { let t = m.t; for (let i = 0; i < n; i++) { t += 1000; m = B.ritStap(m, s, t); } return m; }
const dicht = (a, b, d) => a !== null && Math.abs(a - b) <= d;

console.log('\n1. De rit');
let m = rij(B.leegRit(0), 60, { v: 72, l: 6, h: 0 });            // 72 km/u = 20 m/s → 1,2 km
waar('een minuut 72 km/u is 1,2 km', dicht(m.km, 1.2, 0.001), m.km);
waar('gemiddeld 6,0', dicht(B.gemiddeld(m), 6, 0.01), B.gemiddeld(m));
waar('een punt is minstens 50 m', m.pts.length === 20 && m.pts.every(p => p.m >= 50), m.pts.length);
const gat = B.ritStap(m, { v: 72, l: 6, h: 0 }, m.t + 20000);
waar('twintig seconden zonder meting telt geen afstand', dicht(gat.km, 1.2, 0.001), gat.km);
waar('na een kwartier stilte een nieuwe rit', B.ritStap(m, { v: 72, l: 6, h: 0 }, m.t + 16 * 60000).km === 0);
waar('zonder verbruik geen gemiddelde, geen 0', B.gemiddeld(rij(B.leegRit(0), 60, { v: 72, l: null, h: 0 })) === null);
waar('hooguit 10 km aan punten', rij(B.leegRit(0), 1500, { v: 72, l: 6, h: 0 }).pts.length === B.MAX_PTS);

console.log('\n2. Klimmen en dalen');
m = rij(B.leegRit(0), 30, { v: 72, l: 11, h: 3 });               // 600 m omhoog, 3° = 5,2%
m = rij(m, 30, { v: 72, l: 2, h: -3 });
m = rij(m, 30, { v: 72, l: 6, h: 0 });
const H = B.hoogtes(m.pts, 'weg');
waar('600 m klimmen op 3° is zo\'n 31 m omhoog', dicht(Math.max(...H), 31.4, 1.5), Math.max(...H));
waar('na dezelfde afdaling weer beneden', dicht(H[H.length - 1], 0, 1.5), H[H.length - 1]);
waar('klimmen 11, vlak 6, dalen 2', dicht(B.bakGem(m, 'op'), 11, .3) && dicht(B.bakGem(m, 'vlak'), 6, .3) && dicht(B.bakGem(m, 'af'), 2, .3), [B.bakGem(m, 'op'), B.bakGem(m, 'vlak'), B.bakGem(m, 'af')]);
waar('honderd meter klimmen is te weinig voor een getal', B.bakGem(rij(B.leegRit(0), 6, { v: 72, l: 11, h: 3 }), 'op') === null);

console.log('\n3. Weg of verbruik');
const pt = g => ({ m: 50, l: 6, g });
waar('gemeten helling: het reliëf is de weg', B.reliefModus(Array(10).fill(pt(1)), 'verbruik') === 'weg');
waar('zonder telefoon: het reliëf is het verbruik', B.reliefModus(Array(10).fill(pt(null)), 'weg') === 'verbruik');
const half = Array(5).fill(pt(1)).concat(Array(5).fill(pt(null)));
waar('halverwege blijft het zoals het was: geen gespring', B.reliefModus(half, 'weg') === 'weg' && B.reliefModus(half, 'verbruik') === 'verbruik');
waar('verbruik als reliëf: een gat houdt de vorige waarde vast', B.hoogtes([pt(1), { m: 50, l: null, g: null }, pt(1)], 'verbruik').every(x => x === 6));

console.log('\n4. Kleur en zin');
const warm = B.kostKleur(B.kost(12, 6)), koel = B.kostKleur(B.kost(2, 6));
waar('duur is warm, zuinig is koel', warm[0] > warm[2] && koel[2] > koel[0], [warm, koel]);
waar('onbekend verbruik is grijs, niet zuinig', B.kost(null, 6) === null && String(B.kostKleur(null)) !== String(koel));
waar('omhoog en duurder', B.wegZin(5, 9.2, 6) === '5% omhoog, 3,2 boven je gemiddelde', B.wegZin(5, 9.2, 6));
waar('omlaag en zuiniger', B.wegZin(-4, 2.5, 6) === '4% omlaag, 3,5 onder je gemiddelde', B.wegZin(-4, 2.5, 6));
waar('zonder helling geen woord over de weg', B.wegZin(null, 9, 6) === '3,0 boven je gemiddelde' && B.wegZin(null, null, null) === '');

console.log('\n5. Vermogen');
waar('de schaal volgt de auto, naar boven rond', B.kwSchaal(121, 40) === 140 && B.kwSchaal(null, 95) === 100 && B.kwSchaal(null, 0) === 60);
const los = { leeg: false, vraag: 0, laad: 40, laden: true };
waar('benzine, gas los, geen brandstof: je rolt gratis', B.rolStand(los, { elektrisch: false, snel: 80, versn: -3, verbruik: 0 }).woord === 'Je rolt gratis');
waar('benzine, gas los maar er gaat brandstof: niet gratis', B.rolStand(los, { elektrisch: false, snel: 80, versn: -3, verbruik: 1.2 }).woord === 'Gas los');
waar('…en zonder verbruiksmeting ook niet', B.rolStand(los, { elektrisch: false, snel: 80, versn: -3, verbruik: null }).woord === 'Gas los');
waar('een brandstofauto laadt nooit', B.rolStand(los, { elektrisch: false, snel: 80 }).woord !== 'Laden');
waar('hybride: laden is groen', B.rolStand(los, { elektrisch: true }).groen === .4 && B.rolStand(los, { elektrisch: true }).woord === 'Laden');
waar('stilstaan is niet rollen', B.rolStand(los, { elektrisch: false, snel: 0 }).groen === 0);

console.log('\n6. Rust');
waar('koud en heet krijgen een kleur', B.rustZin(40).soort === 'oranje' && B.rustZin(112).soort === 'rood' && B.rustZin(90, 'danger').soort === 'rood');
waar('gewoon warm: de temperatuur, geen oordeel', B.rustZin(90).t === 'Koelwater 90°' && B.rustZin(90).soort === '');
waar('geen koelwater: niets', B.rustZin(null).t === '');

console.log('\n7. Analoog');
const op = (...a) => B.isDag(Date.UTC(...a));
waar('december: 12 uur dag, 16.00 nog dag, 17.00 donker (UTC+1)', op(2026, 11, 30, 11) && op(2026, 11, 30, 15) && !op(2026, 11, 30, 16));
waar('juni: 21.30 nog dag, 22.30 donker (UTC+2)', op(2026, 5, 21, 19, 30) && !op(2026, 5, 21, 20, 30));
waar('ochtend in december: 8.00 donker, 9.30 dag', !op(2026, 11, 30, 7) && op(2026, 11, 30, 8, 30));
waar('hoogste stand op 21 juni zo\'n 61°', dicht(B.zonHoogte(Date.UTC(2026, 5, 21, 11, 41)), 61.3, .3), B.zonHoogte(Date.UTC(2026, 5, 21, 11, 41)));
waar('de naald begint onderaan en gaat nooit voorbij de schaal', dicht(B.ringHoek(0, 8000), Math.PI / 2, 1e-9) && B.ringHoek(9999, 8000) === B.ringHoek(8000, 8000) && B.ringHoek(4000, 8000) > Math.PI);

console.log('\n' + ok + ' ok, ' + fout + ' fout');
process.exit(fout ? 1 : 0);
