// ══════════════════════════════════════════════════════════════════
// bproef-verzamel.js — het verzamelscherm in de echte app (07-10-2026)
// ──────────────────────────────────────────────────────────────────
// test-verzamel.js toetst het oordeel, de fase en wat er in de prompt komt.
// Hier gaat het om de koppeling: "Er is iets mis" → het plan → AI-monteur
// opent het verzamelscherm en níét het oude meetscherm, de rijen komen
// binnen, een uitschieter onderweg staat bij "Valt op", en pas na "Laat de
// AI dit onderzoeken" gaat er een prompt weg — met de samenvatting erin.
// In demo-modus; de AI-aanroep wordt afgevangen, er gaat niets de deur uit.
//
// Met PL_SCHERM=<map> komen er schermafdrukken bij (geen toets).
//
// Draaien vanuit public/:  node bproef-verzamel.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}

(async () => {
  let app;
  try {
    app = await startApp({ root: path.join(__dirname) });
  } catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  const map = process.env.PL_SCHERM;
  let nr = 0;
  const foto = async (naam) => { if (map) await app.schermafdruk(path.join(map, String(++nr).padStart(2, '0') + '-' + naam + '.png')); };
  const wacht = async (expr, ms) => {
    for (let i = 0; i < (ms || 8000) / 100; i++) { if (await app.ev(expr)) return true; await new Promise(r => setTimeout(r, 100)); }
    return false;
  };
  const zichtbaar = (id) => `(function(){ var e=document.getElementById('${id}'); return !!e && getComputedStyle(e).display !== 'none'; })()`;

  try {
    console.log('\n── 1. de route: tegel → plan → AI-monteur ──');
    toets('geen JS-fouten tijdens de boot', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
    toets('PLVerzamel staat er', await app.ev(`typeof PLVerzamel === 'object' && typeof PLVerzamel.meet === 'function'`));
    await app.ev(`startDemoCar(0); true`);
    // De AI-aanroep afvangen: de prompt bewaren, een kort rapport teruggeven.
    await app.ev(`window.__prompts = []; window.apiFetch = function (p) { window.__prompts.push(String(p)); return Promise.resolve('Voertuigscore: 80/100'); }; 'ok'`);
    await app.ev(`PLNav.tab('auto'); document.querySelector('#plThuisTegels [data-snel="storing"]').click(); 'ok'`);
    await app.ev(`document.getElementById('wzTekst').value = 'Temperatuurmeter loopt op in de file'; PLWizard.klachtTyp(); PLWizard.klachtVerder(); PLWizard.wanneerVerder(true); 'ok'`);
    toets('het plan heeft een knop voor de AI-monteur', await app.ev(`!!document.querySelector('.wz-mod-run[onclick*="aimonteur"]')`));
    await app.ev(`document.querySelector('.wz-mod-run[onclick*="aimonteur"]').click(); 'ok'`);
    await app.ev(`(function(){ const bb = document.getElementById('bronBanner'); if (bb) bb.style.display = 'none'; return 1; })()`);   // ligt anders over het kruisje
    toets('het verzamelscherm staat open', await wacht(zichtbaar('plVzOv'), 5000));
    toets('er komen sensoren binnen, met een waarde', await wacht(`document.querySelectorAll('#plVzOv .vz-rij').length >= 3`, 8000),
      await app.ev(`document.querySelectorAll('#plVzOv .vz-rij').length`));
    await foto('meten');

    console.log('\n── 2. nu bekijken: de uitslag, met de beperking erbij ──');
    await app.ev(`document.querySelector('#plVzOv [data-a="nu"]').click(); 'ok'`);
    toets('na "nu bekijken" staat de uitslag er met de vraag aan de AI', await wacht(`!!document.querySelector('#plVzOv [data-a="ai"]')`, 3000));
    toets('te kort gemeten: de kop zegt dat, en het rapport krijgt het mee', await app.ev(`/beperking/.test(document.getElementById('plVzKop').textContent) && !!window._meetBeperkt`),
      await app.ev(`document.getElementById('plVzKop').textContent + ' | ' + window._meetBeperkt`));
    toets('nog niets naar de AI', await app.ev(`window.__prompts.length === 0`));
    await foto('uitslag-kort');

    console.log('\n── 3. langer meten, met een uitschieter onderweg ──');
    // Zeventig seconden historie voor elke sensor die aanstaat: genoeg voor
    // de poort, met een koelwaterpiek van 112 °C halverwege — twee monsters: één
    // is sinds 21-10-2026 een uitschieter (let op), geen afwijking.
    await app.ev(`(function(){
      var nu = Date.now(), pids = Array.from(activePIDs);
      ['0105','010C','0142'].forEach(function (p) { if (pids.indexOf(p) < 0) pids.push(p); activePIDs.add(p); });
      pids.forEach(function (p) {
        var h = []; for (var i = 0; i < 40; i++) {
          var v = typeof pidVals[p] === 'number' ? pidVals[p] : 10;
          if (p === '0105') v = (i === 20 || i === 21) ? 112 : 88 + (i % 4);
          h.push({ t: nu - 70000 + i * 1750, v: v });
        }
        pidHist[p] = h;
      });
      return pids.length;
    })()`);
    await app.ev(`document.querySelector('#plVzOv [data-a="langer"]').click(); 'ok'`);
    toets('langer meten: het scherm meet weer', await wacht(`/verzamelen/.test(document.getElementById('plVzKop').textContent)`, 2000));
    toets('na de verlenging komt de uitslag zonder beperking', await wacht(`!!document.querySelector('#plVzOv [data-a="ai"]') && !window._meetBeperkt`, 45000),
      await app.ev(`document.getElementById('plVzKop').textContent + ' | ' + window._meetBeperkt`));
    toets('de koelwaterpiek staat bij "Valt op", als afwijkend', await app.ev(`!!document.querySelector('#plVzOv .vz-rij.vz-afwijkend[data-pid="0105"]')`));
    // Sinds #446 staat de samenhang bovenaan, dan pas "Valt op".
    toets('de ring telt de opvallende waarden, in rood bij een afwijking', await app.ev(`(function(){ var r = document.getElementById('plVzRing'), n = document.querySelectorAll('#plVzOv .vz-afwijkend, #plVzOv .vz-let').length; return n > 0 && r.textContent.indexOf(String(n)) === 0 && /rood/.test(r.className); })()`),
      await app.ev(`document.getElementById('plVzRing').outerHTML.slice(0, 200)`));
    toets('de samenhang staat bovenaan, met de toestanden van de meting', await app.ev(`/^Samenhang/.test((document.querySelector('#plVzOv .vz-lijst > *')||{}).textContent||'') && !!document.querySelector('#plVzOv .vz-toestand')`),
      await app.ev(`(document.querySelector('#plVzOv .vz-lijst')||{}).textContent.slice(0, 200)`));
    toets('"Valt op" volgt erna', await app.ev(`!!Array.from(document.querySelectorAll('#plVzOv .vz-sectie')).find(function (e) { return /^Valt op/.test(e.textContent); })`));
    await foto('uitslag');

    console.log('\n── 4. pas na ja gaat de AI aan het werk ──');
    await app.ev(`document.querySelector('#plVzOv [data-a="ai"]').click(); 'ok'`);
    toets('het scherm sluit', await wacht(`!${zichtbaar('plVzOv')}`, 3000));
    toets('er ging één prompt weg', await wacht(`window.__prompts.length === 1`, 8000), await app.ev(`window.__prompts.length`));
    const p = await app.ev(`window.__prompts[0] || ''`);
    toets('met de samenvatting over het venster en de piek erin', /GEMETEN OVER HET MEETVENSTER/.test(p) && /Koelwater temp: [\d,.]+–112/.test(p), p.slice(0, 300));
    toets('en met de klacht uit de wizard', /Klacht van de gebruiker: Temperatuurmeter loopt op/.test(p));
    toets('de AI krijgt de samenhang vóór de getallen (#446)', /SAMENHANG[\s\S]*GEMETEN OVER HET MEETVENSTER/.test(p), p.slice(0, 300));
    // Het paneel toont het oordeel en een knop naar het volledige rapport.
    toets('het rapport staat in het AI-paneel', await wacht(`!!document.querySelector('#aiContent .fc-ring + .cv-t') && !!document.querySelector('#aiContent [onclick*="openAIReportSheet"]')`, 5000),
      await app.ev(`(document.getElementById('aiContent')||{}).textContent.slice(0, 120)`));

    console.log('\n── 6. een tweede analyse op dezelfde set: één meting ──');
    await app.ev(`runQuickAI(); 'ok'`);
    toets('net verzameld: meteen de uitslag, zonder opnieuw te meten', await wacht(`/verzameld/.test((document.getElementById('plVzKop')||{}).textContent||'')`, 3000),
      await app.ev(`(document.getElementById('plVzKop')||{}).textContent`));
    toets('en dat telt als hergebruik', await app.ev(`PLVerzamel.maat('verzamel-hergebruik') >= 1`));
    await app.ev(`document.querySelector('#plVzOv [data-a="ai"]').click(); 'ok'`);
    toets('het AI-rapport krijgt de samenvatting', await wacht(`window.__prompts.length === 2 && /GEMETEN OVER HET MEETVENSTER/.test(window.__prompts[1])`, 8000),
      await app.ev(`(window.__prompts[1]||'').slice(0, 200)`));

    console.log('\n── 6b. Onderhoud: een grotere set, dus de poort meet door ──');
    // Hergebruik slaat de tien seconden over, niet de poort: Onderhoud vraagt
    // de set "totaal", en die is na de AI-monteur nog niet compleet.
    await app.ev(`openOnderhoud(); runOnderhoud(); 'ok'`);
    toets('het verzamelscherm opent vóór de AI', await wacht(zichtbaar('plVzOv'), 3000));
    toets('en meet, want de set is groter', await wacht(`/haal ik de sensoren binnen/.test((document.getElementById('plVzSub')||{}).innerHTML||'')`, 3000));
    await app.ev(`document.querySelector('#plVzOv [data-a="annuleer"]').click(); 'ok'`);
    toets('annuleren: geen onderhoudsadvies', await app.ev(`window.__prompts.length === 2 && !/AI analyseert het onderhoud/.test((document.getElementById('ondResult')||{}).innerHTML||'')`));
    await app.ev(`closeExtraDash('onderhoudDash'); 'ok'`);

    console.log('\n── 7. de datalog is de meting ──');
    await app.ev(`(function(){ datalogBuffer = { '0105': [], '010C': [] };
      for (var i = 0; i < 20; i++) { datalogBuffer['0105'].push({ t: i * 1000, v: (i === 9 || i === 10) ? 113 : 90 }); datalogBuffer['010C'].push({ t: i * 1000, v: 800 + i }); }
      runDatalogAI(); return 1; })()`);
    toets('het scherm toont meteen de uitslag uit de datalog', await wacht(`/de datalog/.test(document.getElementById('plVzSub').innerHTML)`, 3000),
      await app.ev(`(document.getElementById('plVzSub')||{}).innerHTML`));
    toets('de piek van 113 °C staat bij "Valt op"', await app.ev(`!!document.querySelector('#plVzOv .vz-rij.vz-afwijkend[data-pid="0105"]')`));
    toets('zonder "Langer meten": een datalog verleng je niet', await app.ev(`!document.querySelector('#plVzOv [data-a="langer"]')`));
    await app.ev(`document.querySelector('#plVzOv [data-a="annuleer"]').click(); 'ok'`);
    toets('sluiten zonder AI: er gaat niets weg', await app.ev(`window.__prompts.length === 2`));

    console.log('\n── 8. de rit van zojuist is de meting voor de verbruiksanalyse ──');
    await app.ev(`(function(){ var nu = Date.now(); ritActive = false; ritStartTime = nu - 11 * 60000; ritEindTijd = nu - 30000; ritPauzeTotaal = 0;
      var d = { '010D': [], '0105': [], '010C': [] };
      for (var i = 0; i < 300; i++) { var t = ritStartTime + i * 2000; d['010D'].push({ t: t, v: i < 20 ? 0 : 70 }); d['0105'].push({ t: t, v: 88 }); d['010C'].push({ t: t, v: 2200 }); }
      ritFaseData = { 0: { fase: { naam: 'proef' }, data: d } }; runFuelAnalysis(); return 1; })()`);
    toets('de uitslag komt uit de rit, zonder nieuwe meting', await wacht(`/de rit van zojuist/.test((document.getElementById('plVzSub')||{}).innerHTML||'')`, 3000),
      await app.ev(`(document.getElementById('plVzSub')||{}).innerHTML`));
    toets('met de rijtijd van de rit erbij', await app.ev(`/waarvan \\d+ s gereden/.test(document.getElementById('plVzSub').innerHTML)`));
    toets('en een knop om toch opnieuw te meten', await app.ev(`!!document.querySelector('#plVzOv [data-a="opnieuw"]')`));
    await app.ev(`document.querySelector('#plVzOv [data-a="ai"]').click(); 'ok'`);
    toets('het verbruiksrapport krijgt de rit als meetvenster', await wacht(`window.__prompts.length === 3 && /brandstofefficiëntie/.test(window.__prompts[2]) && /waarvan \\d+ s rijdend/.test(window.__prompts[2])`, 8000),
      await app.ev(`(window.__prompts[2]||'').slice(-400)`));
    await app.ev(`ritEindTijd = 0; 'ok'`);

    console.log('\n── 9. sluiten zonder AI en de terugknop ──');
    await app.ev(`window.__uit = null; PLVerzamel.meet({ profiel: false, watVoor: 'proef' }).then(function (u) { window.__uit = u; }); 'ok'`);
    toets('het scherm staat weer open', await wacht(zichtbaar('plVzOv'), 3000));
    await app.ev(`appBack(); 'ok'`);
    toets('de terugknop sluit het, zonder AI', await wacht(`!!window.__uit && window.__uit.door === false && window.__uit.ai === false`, 3000),
      await app.ev(`JSON.stringify(window.__uit)`));
    toets('geen prompt erbij', await app.ev(`window.__prompts.length === 3`));

    console.log('\n── 10. Systeemtest uit het plan: het verzamelscherm zonder AI-knop ──');
    // Tot 13-10-2026 kreeg de wizard hier het oude meetscherm (plVraagMeting);
    // systeem en onderdeel waren de laatste routes die het nog hadden.
    await app.ev(`window.__sysRun = 0; window.__startChoice = startChoice; startChoice = function (c) { if (c === 'basiccheck') window.__sysRun++; else window.__startChoice(c); }; 'ok'`);
    await app.ev(`PLWizard.draai('systeem'); 'ok'`);
    toets('de Systeemtest opent het verzamelscherm', await wacht(zichtbaar('plVzOv'), 3000));
    toets('en draait nog niet vóór de meting', await app.ev(`window.__sysRun === 0`));
    // Net verzameld in de stappen hiervoor: dan kan de uitslag er al staan.
    await app.ev(`(function(){ var b = document.querySelector('#plVzOv [data-a="nu"]'); if (b) b.click(); return 'ok'; })()`);
    toets('de uitslag heeft "Verder" en geen AI-knop', await wacht(`!!document.querySelector('#plVzOv [data-a="door"]') && !document.querySelector('#plVzOv [data-a="ai"]')`, 3000),
      await app.ev(`(document.getElementById('plVzKnoppen')||{}).innerHTML`));
    await app.ev(`document.querySelector('#plVzOv [data-a="door"]').click(); 'ok'`);
    toets('"Verder" start de Systeemtest', await wacht(`window.__sysRun === 1`, 3000), await app.ev(`window.__sysRun`));
    toets('zonder prompt', await app.ev(`window.__prompts.length === 3`));
    await app.ev(`startChoice = window.__startChoice; 'ok'`);
    toets('geen JS-fouten onderweg', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally {
    await app.stop();
  }
  console.log('\n' + (fouten ? 'FOUT: ' + fouten : 'Alles goed'));
  process.exit(fouten ? 1 : 0);
})();
