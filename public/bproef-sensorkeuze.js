// bproef-sensorkeuze.js — het scherm Sensoren kiezen (25-12-2026).
// Groepen beginnen dicht en zeggen wat er aanstaat; wat de auto niet levert
// staat achter "Toon alles"; de vinkjes volgen ook wat de app zelf aanzet.
'use strict';
const { startApp } = require('../plbrowser.js');
let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  try {
    await app.venster(360, 740);
    await app.ev(`window.__fouten = []; window.addEventListener('error', function (e) { window.__fouten.push(String(e.message)); }); 1`);
    const r = await app.ev(`(async function(){
      const $ = s => document.querySelector(s), rust = ms => new Promise(k => setTimeout(k, ms));
      supportedPIDs = new Set(['010C','0104','0105','010F','010B']); activePIDs.clear(); manualPIDs.clear();
      ['010C','0104'].forEach(p => { activePIDs.add(p); manualPIDs.add(p); });
      _pidHealth['010B'] = 'nodata';
      buildDiscoveredPIDList(); openPidChoice();
      const uit = {}, motor = () => $('#pidList [data-cat="Motor"]'), rij = p => $('#pidList [data-pid="' + p + '"]');
      uit.dicht = [...document.querySelectorAll('.sk-vakje')].every(v => v.hidden);
      uit.voorproef = motor().querySelector('small').textContent;
      uit.teller = $('#pidCnt').textContent;
      uit.doodWeg = !rij('010B') && !$('#showAllPidBtn').hidden;
      $('#showAllPidBtn').click(); uit.doodTerug = !!rij('010B') && !rij('010B').disabled; $('#showAllPidBtn').click();
      const z = $('#psrch'); z.value = '010B'; filterPIDs('010B');
      uit.zoek = !!rij('010B') && rij('010B').disabled && !rij('010B').closest('.sk-vakje').hidden;
      z.value = ''; filterPIDs('');
      motor().querySelector('.sk-kop').click(); uit.open = !motor().querySelector('.sk-vakje').hidden;
      rij('0104').click(); uit.uitgezet = !activePIDs.has('0104') && $('#pidCnt').textContent === '1' && !motor().querySelector('.sk-vakje').hidden;
      activePIDs.add('0105'); await rust(1500);
      uit.volgt = rij('0105').getAttribute('aria-checked') + ' ' + $('#pidCnt').textContent;
      const _mx = _pidMax; _pidMax = pr => Object.assign(_mx(pr), { cap: { pidsPerSec: 15, bron: 'live' }, budget: 22.5, kost: 0 });
      ['010C','0104','010B','010D','0111','0149','0145','015A','010E','0110'].forEach(p => { activePIDs.add(p); manualPIDs.add(p); }); _pidDoelenBij(); uit.vol = $('#pidRing').classList.contains('let') + ' ' + $('#pidPresetTip').textContent;
      manualPIDs.clear(); manualPIDs.add('010C'); _pidDoelenBij(); uit.app = $('#pidRing').classList.contains('let') + ' ' + $('#pidPresetTip').textContent;
      activePIDs.clear(); activePIDs.add('0105'); _pidDoelenBij(); uit.leeg = $('#pidRing').classList.contains('let') + ' ' + $('#pidPresetTip').textContent;
      _pidMax = _mx; applyPidPreset('basis'); uit.basis = $('#pidRing').classList.contains('let'); applyPidPreset('plus'); uit.max = $('#pidRing').classList.contains('let');
      const inner = $('#slPanel .sl-inner').getBoundingClientRect(), voet = $('.sk-voet').getBoundingClientRect();
      uit.past = document.documentElement.scrollWidth <= 360 && voet.bottom <= innerHeight + 1 && inner.height > 300;
      $('.sk-voet button').click(); uit.sluit = !ladeOpen();
      return uit;
    })()`);
    toets('alle groepen beginnen dicht', r.dicht);
    toets('een dichte groep noemt wat er aanstaat', /toerental/i.test(r.voorproef) && /belasting/i.test(r.voorproef), r.voorproef);
    toets('de ring telt wat je koos, niet wat er is', r.teller === '2', r.teller);
    toets('een sensor die de auto niet levert staat achter "Toon alles"', r.doodWeg);
    toets('"Toon alles" zet hem terug en kiesbaar', r.doodTerug);
    toets('zoeken vindt hem ook, uitgegrijsd en in een open groep', r.zoek);
    toets('tikken op de kop klapt open', r.open);
    toets('uitvinken telt meteen mee en de groep blijft open', r.uitgezet);
    toets('wat de app zelf aanzet krijgt ook een vinkje', /^true [2-9]/.test(r.volgt), r.volgt);
    toets('te veel snelle sensoren: de ring waarschuwt', /^true.*trager/.test(r.vol), r.vol);
    toets('zet de weergave er te veel bij, dan is dat geen waarschuwing aan jou', /^false.*zelf \d+ bij/.test(r.app), r.app);
    toets('één trage sensor: ruimte genoeg', /^false.*makkelijk/.test(r.leeg), r.leeg);
    toets('Basis en Max haalbaar geven nooit een waarschuwing', !r.basis && !r.max, r.basis + ' ' + r.max);
    toets('op 360 px past alles, met de knop onderaan in beeld', r.past);
    toets('Naar Live weergave sluit het scherm', r.sluit);
    const f = JSON.parse(await app.ev(`JSON.stringify(window.__fouten)`));
    toets('zonder fouten in de console', f.length === 0, JSON.stringify(f));
    console.log('\nbproef-sensorkeuze: ' + (fouten ? fouten + ' FOUT' : 'alles goed'));
  } finally { await app.stop(); }
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.log('  FOUT proef brak af: ' + (e.stack || e)); process.exit(1); });
