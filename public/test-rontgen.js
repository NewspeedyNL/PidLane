// test-rontgen.js — Röntgen: de rekenkant van de motor (30-12-2026)
//
// Laadt de echte pidlane-rontgen.js. Wat hier telt: elke cilinder ontsteekt op
// zijn bovenste punt en in de goede volgorde, geen brandstof is geen vuur, en
// wat niet gemeten is wordt niet beweerd.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let ok = 0, fout = 0;
function waar(naam, w, uitleg) { if (w) { ok++; console.log('  ok    ' + naam); } else { fout++; console.log('  FOUT  ' + naam + (uitleg !== undefined ? ' — ' + JSON.stringify(uitleg) : '')); } }
const c = { console, Math, Object, Array, Number, String, isFinite, Float32Array }; c.window = c; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-rontgen.js'), 'utf8'), c, { filename: 'pidlane-rontgen.js' });
const R = c.PLRontgen;
const volgorde = b => b.cil.slice().sort((x, y) => x.vuur - y.vuur).map(x => x.nr).join('-');

console.log('\n1. Welke motor');
const M = (t, n, m) => { const b = R.motorbouw(t, n, m); return [b.vorm, b.n, b.bekend].join(); };
waar('RDW-tekst: vier op een rij', M('2,0 liter, 121 kW (165 pk), 4 cilinders', 4) === 'lijn,4,true', M('2,0 liter, 121 kW (165 pk), 4 cilinders', 4));
waar('V6 en V8 uit de naam, V8 ook uit alleen het aantal', M('3.0 V6 TDI', 0) === 'v,6,true' && M('', 8) === 'v,8,true', [M('3.0 V6 TDI', 0), M('', 8)]);
waar('zes zonder verdere naam: op een rij', M('3,0 liter', 6) === 'lijn,6,true');
waar('boxer: Subaru, en als de naam het zegt', M('2.0', 4, 'SUBARU') === 'boxer,4,true' && M('H6 boxer', 6) === 'boxer,6,true');
waar('onbekend: vier getekend en eerlijk onbekend', M('1.8 VVT-i Hybrid', 0) === 'lijn,4,false' && M('', 9) === 'lijn,4,false', [M('1.8 VVT-i Hybrid', 0), M('', 9)]);
waar('ontstekingsvolgorde 1-3-4-2, 1-5-3-6-2-4 en 1-8-4-3-6-5-7-2', volgorde(R.motorbouw('', 4)) === '1-3-4-2' && volgorde(R.motorbouw('', 6)) === '1-5-3-6-2-4' && volgorde(R.motorbouw('', 8)) === '1-8-4-3-6-5-7-2', volgorde(R.motorbouw('', 4)));
[1, 2, 3, 4, 5, 6, 8, 10, 12].forEach(n => { const v = R.motorbouw('', n).cil.map(x => x.vuur).sort((a, b) => a - b); if (v.some((q, i) => Math.abs(q - i * 720 / n) > 1e-9)) waar(n + ' cilinders ontsteken gelijk verdeeld', false, v); });

console.log('\n2. De beweging');
waar('ontsteken gebeurt op het bovenste punt', [90, 180, 270].every(f => R.zuigerHoogte(f) < R.zuigerHoogte(0)) && Math.abs(R.zuigerHoogte(0) - R.RK - R.STANG) < 1e-9);
waar('de slag is twee keer de krukradius', Math.abs(R.zuigerHoogte(0) - R.zuigerHoogte(180) - 2 * R.RK) < 1e-9);
waar('fase loopt rond, ook onder nul', R.fase(10, 180) === 550 && R.fase(730, 0) === 10);
waar('kleppen dicht tijdens de verbranding', [0, 60, 120].every(f => R.kleplift(f, R.IN) === 0 && R.kleplift(f, R.UIT) === 0));
waar('inlaat open tijdens de inlaatslag, uitlaat ervoor', R.kleplift(470, R.IN) > .9 && R.kleplift(250, R.UIT) > .9 && R.kleplift(250, R.IN) === 0);
waar('vuur vlak na de ontsteking, uit als de uitlaat open is', R.vuur(10, 1) > R.vuur(90, 1) && R.vuur(200, 1) === 0 && R.vuur(10, 0) === 0);

console.log('\n3. Wat hij zegt');
const T = (d, x) => R.toestand(Object.assign({ toeren: 2000, snel: 80, last: 40, koel: 90, verbruik: 5 }, d), x);
waar('gewoon rijden: vuur, en geen oordeel', T({}).brandt > .5 && T({}).zin === '', T({}));
waar('meer belasting, feller vuur', T({ last: 75 }).brandt > T({ last: 20 }).brandt);
waar('verbruik nul: het vuur is uit', T({ verbruik: 0 }).brandt === 0 && T({ verbruik: 0 }).zin === 'Geen brandstof, je rolt gratis');
waar('verbruik onbekend: niet gratis', !T({ verbruik: null }).gratis && T({ verbruik: null }).brandt > 0);
waar('geen toerental is niet: motor staat stil', T({ toeren: null }).zin === 'Toerental niet gemeten' && T({ toeren: 0 }).zin === 'Motor staat stil', [T({ toeren: null }).zin, T({ toeren: 0 }).zin]);
waar('hybride met de motor uit rijdt elektrisch, stilstaand niet', T({ toeren: 0 }, { elektrisch: true }).zin === 'Je rijdt elektrisch' && T({ toeren: 0, snel: 0 }, { elektrisch: true }).zin === 'Motor staat stil');
waar('te warm gaat voor alles', T({ koel: 118, verbruik: 0 }, { fout: [2] }).zin === 'Koelwater te warm');
waar('koud blijft koud, onbekend is niet koud', T({ koel: 30 }).zin === 'Motor nog koud' && T({ koel: null }).zin === '');

waar('katalysator boven 900 graden gaat voor gratis rollen, onbekend zegt niets', T({ kat: 930, verbruik: 0 }).zin === 'Katalysator te heet' && T({ kat: 640 }).zin === '' && T({ kat: null }).zin === '');

console.log('\n4. Cilinders uitzetten');
const U = (n, m, t) => R.uitzetbaar(R.motorbouw(t || '', n, m), m).join();
waar('Ford drie: 1, VW vier: 2 en 3, Mazda vier: 1 en 4, V8: 1-4-6-7', U(3, 'Ford') === '1' && U(4, 'Volkswagen') === '2,3' && U(4, 'MAZDA') === '1,4' && U(8, '') === '1,4,6,7', [U(3), U(4), U(4, 'MAZDA'), U(8)]);
waar('vijf cilinders of onbekend: niets uitzetten', U(5) === '' && U(0) === '');
const rust = { toeren: 2000, snel: 80, last: 25, koel: 90, verbruik: 4 }, Q = (o, nu) => R.rustig(Object.assign({}, rust, o), nu);
waar('warm en rustig wel; koud, zwaar, hoog in toeren, stapvoets of zonder brandstof niet', Q({}) && !Q({ koel: 50 }) && !Q({ last: 60 }) && !Q({ toeren: 4500 }) && !Q({ toeren: 900 }) && !Q({ snel: 10 }) && !Q({ verbruik: 0 }));
waar('zonder belasting of koelwater geen schatting', !Q({ last: null }) && !Q({ koel: null }));
waar('op de grens knippert hij niet', !Q({ last: 42 }) && Q({ last: 42 }, true) && !Q({ last: 50 }, true));
waar('de zin zegt waarschijnlijk, met wat er overblijft', T({ last: 25 }, { uit: [2, 3], n: 4 }).zin === 'Rijdt waarschijnlijk op 2 cilinders' && T({ koel: 118 }, { uit: [2, 3], n: 4 }).zin === 'Koelwater te warm');
const K = (merk, motor, bouwjaar, x) => R.uitzetKandidaat(Object.assign({ merk, motor, bouwjaar, brandstof: 'benzine' }, x));
waar('de hint: alleen bij blokken die het kennen', K('Ford', '1,0 liter, 92 kW', 2019) && K('SKODA', '', 2020, { cilinderinhoud: 1498 }) && K('Mazda', '2,5 liter', 2019) && !K('Ford', '1,0 liter', 2014) && !K('Mazda', '2,0 liter', 2019) && !K('Volkswagen', '1,5 liter', 2020, { brandstof: 'diesel' }) && !K('', '', 0));

console.log('\n5. Brandstof en uitlaat');
waar('de verstuiver spuit in de inlaatslag, en niet zonder verbranding', R.spuit(425, 1) > .9 && R.spuit(20, 1) === 0 && R.spuit(425, 0) === 0);
waar('brandstofdruk van kPa naar bar', R.brandstofBar(350) === 3.5 && R.brandstofBar(5230) === 52 && R.brandstofBar(null) === null, [R.brandstofBar(350), R.brandstofBar(5230)]);
waar('volt hoog is rijk, lambda hoog is arm', R.mengsel(.8, null) === 'rijk' && R.mengsel(.1, null) === 'arm' && R.mengsel(null, 1.1) === 'arm' && R.mengsel(null, .9) === 'rijk' && R.mengsel(null, 1) === 'goed' && R.mengsel(null, null) === null);
waar('de katalysator gloeit pas als hij werkt', R.katGloei(250) === 0 && R.katGloei(null) === 0 && R.katGloei(700) > R.katGloei(500) && R.katGloei(950) === 1);

console.log('\n6. Foutcodes en kleur');
waar('P0303 en P0201 wijzen hun cilinder aan', R.foutCilinders(['P0303', 'P0201', 'P0171', 'P0300'], 4).join() === '1,3', R.foutCilinders(['P0303', 'P0201', 'P0171', 'P0300'], 4));
waar('een cilinder die er niet is telt niet', R.foutCilinders(['P0306'], 4).length === 0);
const w = [20, 88, 120].map(R.warmteKleur);
waar('koelwater: koud blauw, warm groen, heet rood, onbekend grijs', w[0][2] > w[0][0] && w[1][1] > w[1][0] && w[2][0] > w[2][1] && w[2][0] > w[2][2] && Math.max(...R.warmteKleur(null)) <= 150, w);
console.log((fout ? '\n' : '\ngoed: ') + ok + ' ok, ' + fout + ' fout'); process.exit(fout ? 1 : 0);
