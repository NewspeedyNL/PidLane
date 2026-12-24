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
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\nbproef-bevestig: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})();
