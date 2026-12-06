// ══════════════════════════════════════════════════════════════════
// kort-besluit.js — draait *Tests* op een PR kort of vol? (06-12-2026)
//
// De volle tegenproef (plmutate.sh, acht delen) kost per PR zo'n 15 minuten,
// ook als er alleen een proeftekst veranderde. Met het label `kort` draait hij
// alleen de mutaties van de bestanden die de PR raakt (--sinds de basis), net
// als lokaal. plcheck, de browserproeven en de sleutelscan blijven volledig.
//
// Kort mag alleen waar een deelrun niets stil kan missen. Raakt de PR de
// bedrading, de workflow, de Worker of het testgereedschap zelf, dan is het
// vol, label of niet: een wijziging in A kan een test op B stil breken, en dat
// ziet alleen de volle tabel (CLAUDE.md). Bij twijfel (geen bestandenlijst,
// of een lijst van 100: de API-pagina is vol) ook vol.
//
// Geen beveiliging: de workflow en dit bestand komen uit de PR zelf. Het
// voorkomt vergissingen, geen opzet.
//
// Gebruik in de workflow:  node kort-besluit.js labels.txt bestanden.txt
//   (één naam per regel) → schrijft kort=true of kort=false op stdout.
// Getoetst door public/test-kort.js; mutaties in plmutate.sh.
// ══════════════════════════════════════════════════════════════════
'use strict';

const LABEL_KORT = 'kort';
const MAX_BESTANDEN = 100;   // één API-pagina; vol = misschien meer

// Wat altijd een volle run vraagt.
const ZWAAR = [
  /^\.github\//,              // de workflow zelf
  /^worker\.js$/,             // deploy van de Worker
  /^public\/index\.html$/,    // bedrading en modulevolgorde
  /^public\/pidlane\.css$/,   // browserproeven en mutaties met de browser erbij
  /^[^/]*\.sh$/,              // plcheck, plmutate, plbrowser
  /^pl[a-z]*\.js$/,           // plbrowser.js, plinhaal.js, plsnede.js
  /-besluit\.js$/,            // dit besluit en dat van automerge
  /^\.gitattributes$/,
  /^wrangler\./
];

function heeftLabel(labels, naam) {
  return (labels || []).some(l => String(l).trim().toLowerCase() === naam);
}

// labels: namen op de PR; bestanden: paden die de PR raakt.
// Geeft { kort: boolean, reden: string }.
function besluit(labels, bestanden) {
  if (!heeftLabel(labels, LABEL_KORT)) return { kort: false, reden: 'geen label kort' };
  const lijst = (bestanden || []).map(b => String(b).trim()).filter(Boolean);
  if (!lijst.length) return { kort: false, reden: 'geen bestandenlijst — vol bij twijfel' };
  if (lijst.length >= MAX_BESTANDEN) return { kort: false, reden: lijst.length + ' bestanden — geen kleine wijziging' };
  const zwaar = lijst.filter(b => ZWAAR.some(r => r.test(b)));
  if (zwaar.length) return { kort: false, reden: 'raakt ' + zwaar.join(', ') + ' — dat vraagt de volle run' };
  return { kort: true, reden: 'label kort, ' + lijst.length + ' bestand(en), niets zwaars' };
}

module.exports = { besluit, LABEL_KORT, ZWAAR, MAX_BESTANDEN };

if (require.main === module) {
  const fs = require('fs');
  const lees = (p) => { try { return fs.readFileSync(p, 'utf8').split('\n'); } catch (e) { console.error('kort-besluit: ' + p + ' onleesbaar: ' + e.message); return []; } };
  const b = besluit(lees(process.argv[2]), lees(process.argv[3]));
  console.error('kort-besluit: ' + (b.kort ? 'KORT' : 'VOL') + ' — ' + b.reden);
  console.log('kort=' + b.kort);
}
