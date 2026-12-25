// ══════════════════════════════════════════════════════════════════
// bproef-bevestig.js — de bevestigingslink en het proeftegoed in de app
// ──────────────────────────────────────────────────────────────────
// De Worker staat hier niet achter: plFetch wordt nagebouwd. Wat de Worker met
// de link doet staat in test-onboarding-tegoed.js (24-12-2026).
// Draaien vanuit public/:  node bproef-bevestig.js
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
  try { app = await startApp({ root: __dirname }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  try {
    await app.ev(`window.__post = []; window.__antw = {}; window.APP_TOKEN = 'proef';
      window.plFetch = function (pad, o) { __post.push({ pad: pad, json: o && o.json, geenToken: !!(o && o.geenToken) });
        var a = __antw[pad] || { s: 200, j: { ok: true } }; return Promise.resolve(new Response(JSON.stringify(a.j), { status: a.s })); }; 'ok'`);
    const meld = `document.getElementById('bvMeld').textContent`;

    console.log('\n1. De link uit de mail');
    await app.ev(`PLKlant.checkBevestigLink()`, { await: true });
    toets('TEGENPROEF: zonder link gebeurt er niets', await app.ev(`!document.getElementById('klantBevestigOv') && !__post.length`));
    await app.ev(`history.replaceState(null, '', location.pathname + '?bevestig=recA.1.x'); __antw['/klant/bevestig'] = { s: 400, j: { ok: false, error: 'Deze link is verlopen.' } }; 'ok'`);
    await app.ev(`PLKlant.checkBevestigLink()`, { await: true });
    toets('een verlopen link zegt dat', /verlopen/.test(await app.ev(meld)));
    await app.ev(`__antw['/klant/bevestig'] = { s: 200, j: { ok: true, toegekend: 60 } }; 'ok'`);
    await app.ev(`PLKlant.checkBevestigLink()`, { await: true });
    toets('bevestigd: het bedrag staat er', /60 tokens/.test(await app.ev(meld)), await app.ev(meld));
    toets('verstuurd zonder login, en de link is uit de adresbalk', await app.ev(`(function(){ var p = __post.filter(function(x){ return x.pad === '/klant/bevestig'; }).pop(); return p.geenToken && p.json.token === 'recA.1.x' && location.search === ''; })()`));
    await app.ev(`document.getElementById('bvSluit').click(); 'ok'`);

    console.log('\n2. Mijn tokens');
    const scherm = async (gehad) => {
      await app.ev(`window.currentUser = { role: 'klant', name: 'a@b.nl' }; __antw['/klant/mij'] = { s: 200, j: { ok: true, klant: { email: 'a@b.nl', saldo: 0, startTegoed: ${gehad}, akkoordActueel: true } } }; 'ok'`);
      await app.ev(`PLKlant.openMijnTokens()`, { await: true });
      return app.ev(`!!document.getElementById('mtBevestig')`);
    };
    toets('TEGENPROEF: al bevestigd, dan geen knop', (await scherm(true)) === false);
    toets('nog niet bevestigd: Mail opnieuw sturen', (await scherm(false)) === true);
    await app.ev(`document.getElementById('mtBevestig').click(); new Promise(function(r){ setTimeout(r, 100); })`, { await: true });
    toets('de knop vraagt een nieuwe mail aan', await app.ev(`__post.some(function(x){ return x.pad === '/klant/bevestig-aanvraag' && !x.geenToken; }) && /Verstuurd/.test(document.getElementById('mtBevMeld').textContent)`));

    console.log('\n3. Het akkoordscherm na inloggen');
    const na = async (k) => {
      await app.ev(`(function(){ var o = document.getElementById('klantOnbOv'); if (o) o.remove(); window.finishLogin = function(){}; PLKlant.neemSessie({ token: 'x', klant: ${JSON.stringify(k)} }, 'a@b.nl'); })()`);
      await new Promise((r) => setTimeout(r, 700));
      return app.ev(`!!document.getElementById('klantOnbOv')`);
    };
    toets('akkoord gegeven, mail nog niet bevestigd: niet nog eens akkoord vragen', (await na({ email: 'a@b.nl', saldo: 0, startTegoed: false, akkoordActueel: true })) === false);
    toets('nog geen akkoord: het scherm komt', (await na({ email: 'a@b.nl', saldo: 0, startTegoed: false, akkoordActueel: false })) === true);
    console.log('\n4. Stijl Glas (25-12-2026): de ring is de stand, en niets valt weg met 125% tekst');
    await app.venster(360, 740);
    // Ringkleur van het open scherm, en wat er met grote letters buiten beeld valt.
    const ring = (id) => app.ev(`(function(){ var o = document.getElementById('${id}'), s = getComputedStyle(o.querySelector('.fc-ring'), '::after');
      return s.animationName !== 'none' ? 'draait' : ({ 'rgb(95, 220, 155)': 'groen', 'rgb(255, 192, 92)': 'oranje', 'rgb(255, 143, 135)': 'rood' })[s.borderBottomColor] || 'rust'; })()`);
    const past = async (id) => { const mis = await app.ev(`(function(){ var el = [].filter.call(document.querySelectorAll('#${id} *'), function(e){ return !e.closest('svg'); });
      el.map(function(e){ return [e, parseFloat(getComputedStyle(e).fontSize)]; }).forEach(function(p){ p[0].style.setProperty('font-size', p[1] * 1.25 + 'px', 'important'); });
      return el.filter(function(e){ return e.offsetParent && !e.matches('.fc-land,.fc-ring,.fc-doos') && (e.getBoundingClientRect().right > 361 || (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)); }).map(function(e){ return e.textContent.trim().slice(0, 30) || e.id; }).join(' | '); })()`);
      toets(id + ' past op 360 px met 125% tekst', mis === '', mis); };
    const antwoord = (s, j) => app.ev(`__antw['/klant/reset-aanvraag'] = { s: ${s}, j: ${JSON.stringify(j)} }; document.getElementById('hstGo').click(); new Promise(function(r){ setTimeout(r, 100); })`, { await: true });
    toets('akkoord: rust zolang er iets ontbreekt', (await ring('klantOnbOv')) === 'rust');
    await app.ev(`document.getElementById('onbSurvey').checked = true; document.getElementById('onbGo').click(); 'ok'`);
    toets('akkoord: één vinkje is niet genoeg, oranje', (await ring('klantOnbOv')) === 'oranje', await ring('klantOnbOv'));
    await app.ev(`document.getElementById('onbAnon').checked = true; 'ok'`);
    toets('akkoord: beide verplichte vinkjes, groen', (await ring('klantOnbOv')) === 'groen', await ring('klantOnbOv'));
    await past('klantOnbOv');
    await app.ev(`PLKlant.openRegistratie(); 'ok'`); await past('klantRegOv');
    toets('elk veld houdt zijn naam in beeld', await app.ev(`[].every.call(document.querySelectorAll('#klantRegOv input'), function(i){ return i.labels.length === 1 && i.labels[0].textContent.length > 5; })`));
    await app.ev(`PLKlant.openHerstelAanvraag(); document.getElementById('hstEmail').value = 'a@b.nl'; window.__f = plFetch; window.plFetch = function(){ return new Promise(function(){}); }; document.getElementById('hstGo').click(); 'ok'`);
    toets('herstel: de ring draait tijdens het versturen', (await ring('klantHerstelOv')) === 'draait');
    await app.ev(`window.plFetch = __f; 'ok'`);
    await antwoord(500, { error: 'Versturen mislukt.' });
    toets('herstel: mislukt is rood', (await ring('klantHerstelOv')) === 'rood', await ring('klantHerstelOv'));
    await antwoord(200, { ok: true, bericht: 'Check je mail.' });
    toets('herstel: verstuurd is groen', (await ring('klantHerstelOv')) === 'groen', await ring('klantHerstelOv'));
    await past('klantHerstelOv');
    console.log('\n5. Mijn tokens en Wat kost deze analyse: het getal in de ring');
    const tokens = async (saldo) => { await app.ev(`['klantTokenOv','klantHerstelOv','klantRegOv','klantOnbOv'].forEach(function(i){ var e = document.getElementById(i); if (e) e.remove(); });
        __antw['/klant/mij'] = { s: 200, j: { ok: true, klant: { email: 'a@b.nl', saldo: ${saldo}, startTegoed: true, akkoordActueel: true } } }; 'ok'`);
      await app.ev(`PLKlant.openMijnTokens()`, { await: true }); return ring('klantTokenOv'); };
    toets('ruim saldo: rust', (await tokens(12345)) === 'rust');
    toets('ook een groot getal past in de ring', await app.ev(`(function(){ var b = document.querySelector('#klantTokenOv .fc-ring b').getBoundingClientRect(); return b.width * 1.25 < 100; })()`));
    toets('bijna op: oranje', (await tokens(5)) === 'oranje');
    toets('op: rood', (await tokens(0)) === 'rood'); await past('klantTokenOv');
    await app.ev(`document.getElementById('mtWeg').click(); 'ok'`); await past('klantWegOv');
    await app.ev(`document.getElementById('klantWegOv').remove(); document.getElementById('loginOv').classList.add('hidden'); document.getElementById('bronBanner').style.display = 'none'; PLCredits.zetServerSaldo(500); window.__klaar = null;
      PLCredits.preflight('Je bent expert automonteur. ' + '0105 91 010C 2208 '.repeat(8000), '', 2000, 'claude-sonnet-5').then(function(v){ __klaar = v || 'nee'; }, function(){ __klaar = 'nee'; }); 'ok'`);
    toets('kosten: de prijs staat in de ring en is dezelfde als op de knop', await app.ev(`(function(){ var n = document.querySelector('#plCredSheet .fc-ring b').textContent; return +n > 10 && document.getElementById('plCredJa').textContent.indexOf('(' + n + ')') > 0; })()`));
    toets('kosten: grote analyse vraagt eerst het getal', await app.ev(`document.getElementById('plCredJa').disabled`));
    await past('plCredSheet');
    toets('de terugknop annuleert de analyse', await app.ev(`appBack(); new Promise(function(r){ setTimeout(function(){ r(__klaar !== null && getComputedStyle(document.getElementById('plCredSheet')).display === 'none'); }, 200); })`, { await: true }));
    await app.ev(`PLCredits.openVerzilver(); document.getElementById('plKoopOk').click(); 'ok'`);
    toets('activatiecode vergeten: oranje', (await ring('plCredKoopSheet')) === 'oranje'); await past('plCredKoopSheet');
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\nbproef-bevestig: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})();
