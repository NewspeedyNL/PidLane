// ══════════════════════════════════════════════════════════════════
// test-sessietoegang.js — een meekijksessie in met alleen haar eigen sleutel
// ──────────────────────────────────────────────────────────────────
// Tot 24-12-2026 gaf /session/connect iedereen die was ingelogd en een
// sessie-id kende de rol "owner", zonder sleutel. Een monteur van gisteren
// kon zo na het verlopen van zijn sleutel gewoon weer meekijken.
//
// Draaien vanuit public/:  node test-sessietoegang.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const bron = fs.readFileSync(path.join(__dirname, '..', 'worker.js'), 'utf8');
const van = bron.indexOf('async function handleSessionConnect'), tot = bron.indexOf('__name(handleSessionConnect');
if (van < 0 || tot < van) { console.log('FOUT: handleSessionConnect niet gevonden in worker.js'); process.exit(1); }

let fouten = 0;
const toets = (naam, waar, uitleg) => { console.log((waar ? '  ok   ' : '  FOUT ') + naam + (waar ? '' : ' — ' + uitleg)); if (!waar) fouten++; };

const SLEUTELS = { 'jt-expert': { sid: 'sessie1', sr: 'expert' }, 'jt-local': { sid: 'sessie1', sr: 'local' }, 'jt-ander': { sid: 'sessie2', sr: 'local' } };
const omg = {
  json: (body, status) => ({ body, status: status || 200 }),
  verifyJoinToken: async (env, t) => SLEUTELS[t] || null,
  auth: async () => ({ u: 'iemand@voorbeeld.nl', r: 'klant' }),      // altijd ingelogd: dat mag niet genoeg zijn
  sessionStub: () => ({ fetch: async (req) => ({ status: 101, rol: new URL(req.url).searchParams.get('role') }) }),
  Request: function (url) { this.url = String(url); }
};
const connect = new Function(...Object.keys(omg), bron.slice(van, tot) + '\nreturn handleSessionConnect;')(...Object.values(omg));
const vraag = (jt) => connect({ url: 'https://x/session/connect?id=sessie1' + (jt ? '&jt=' + jt : ''), headers: { get: (k) => (k === 'Upgrade' ? 'websocket' : null) } }, { REMOTE_SESSION: {} });

(async () => {
  let r = await vraag('');
  toets('ingelogd maar zonder sleutel: geweigerd', r.status === 401, JSON.stringify(r));
  r = await vraag('jt-ander');
  toets('de sleutel van een andere sessie: geweigerd', r.status === 401, JSON.stringify(r));
  r = await vraag('jt-expert');
  toets('de monteur komt binnen als expert', r.status === 101 && r.rol === 'expert', JSON.stringify(r));
  r = await vraag('jt-local');
  toets('de auto zelf komt binnen als local', r.status === 101 && r.rol === 'local', JSON.stringify(r));
  console.log(fouten ? '\n' + fouten + ' FOUT(en)' : '\nalles goed');
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.log('  FOUT test brak af — ' + (e && e.stack || e)); process.exit(1); });
