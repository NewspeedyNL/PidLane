// test-dossierpct.js — welke velden tellen voor het auto-dossier (28-12-2026)
// De stip bleef oranje terwijl alles was ingevuld: velden die het profiel
// verbergt telden mee. Draait de échte pidlane-voertuigdata.js.
// Draaien vanuit public/:  node test-dossierpct.js
'use strict';
const fs = require('fs'), vm = require('vm');
let fout = 0;
function toets(naam, waar, uitleg) { console.log((waar ? '  ok    ' : '  FOUT  ') + naam + (waar ? '' : ' — ' + uitleg)); if (!waar) fout++; }

const s = { console, vehicleInfo: {}, localStorage: { getItem: () => null, setItem() {} }, document: { getElementById: () => null } };
s.window = s;
vm.createContext(s);
vm.runInContext(fs.readFileSync(__dirname + '/pidlane-voertuigdata.js', 'utf8') + '\n;this.pct=dossierPct;this.leeg=dossierLeeg;', s);

const basis = { merk: 'Mazda', model: 'CX-5', year: '2019', brandstof: 'benzine', km: '84210', beurt: '', distributie: '', onderhoud: true, gekoppeld: true };
const met = o => Object.assign({}, basis, o);
const zie = d => s.pct(d) + '% leeg: ' + s.leeg(d).join(', ');

toets('onderhoud uit: beurt en distributie tellen niet mee', s.pct(met({ onderhoud: false })) === 100, zie(met({ onderhoud: false })));
toets('TEGENPROEF: onderhoud aan en leeg blijft onder de 80%', s.pct(basis) === 75, zie(basis));
toets('en noemt wat er leeg is', s.leeg(basis).join() === 'laatste onderhoudsbeurt,distributie', zie(basis));
toets('elektrisch heeft geen distributie', s.pct(met({ brandstof: 'elektrisch', beurt: '03-2026' })) === 100, zie(met({ brandstof: 'elektrisch', beurt: '03-2026' })));
toets('TEGENPROEF: een plug-in hybride wel', s.leeg(met({ brandstof: 'plug-in hybride', beurt: '03-2026' })).join() === 'distributie', zie(met({ brandstof: 'plug-in hybride', beurt: '03-2026' })));
toets('TEGENPROEF: niet gekoppeld en geen VIN gelezen mist de VIN', s.leeg(met({ gekoppeld: false, onderhoud: false })).join() === 'VIN', zie(met({ gekoppeld: false, onderhoud: false })));
console.log(fout ? '\nFOUT: ' + fout : '\nAlles goed');
process.exit(fout ? 1 : 0);
