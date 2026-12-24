// ══════════════════════════════════════════════════════════════════
// test-onboarding-tegoed.js — proeftegoed één keer, na e-mailbevestiging
// ──────────────────────────────────────────────────────────────────
// Het proeftegoed hangt aan het ACCOUNT (#113, vlag StartTegoedGegeven) en
// sinds 24-12-2026 aan een klik in de bevestigingsmail. De echte worker.js,
// door de echte router, met een echte SQLite als D1; alleen de mailprovider
// en het saldoslot zijn nagebouwd (dat slot is test-saldo-slot.js).
// Draaien vanuit public/:  node test-onboarding-tegoed.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { maakD1 } = require(path.join(__dirname, '..', 'pltest-d1.js'));
let fout = 0, n = 0;
function toets(naam, waar, uitleg) {
  n++;
  if (waar) { console.log('  ok    ' + naam); return; }
  fout++; console.log('  FOUT  ' + naam + (uitleg !== undefined ? ' — ' + uitleg : ''));
}
const bron = fs.readFileSync(path.join(__dirname, '..', 'worker.js'), 'utf8')
  .replace(/^import BEHEER_HTML from .*$/m, 'const BEHEER_HTML = "";');
async function laadWorker() {
  const i = bron.lastIndexOf('export {');
  if (i < 0) throw new Error('export-blok niet gevonden in worker.js');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'onb-')), 'worker.mjs');
  fs.writeFileSync(f, bron.slice(0, i) + 'export { worker_default as default, klantZoek, klantPatch, KLANT_START_SALDO_STANDAARD };\n');
  return import('file://' + f);
}
const mails = []; let mailStuk = false;
global.fetch = async (url, init) => {
  if (/api\.resend\.com/.test(String(url))) {
    if (mailStuk) return new Response('kapot', { status: 500 });
    mails.push(JSON.parse(init.body)); return new Response('{}', { status: 200 });
  }
  if (/api\.airtable\.com/.test(String(url))) return new Response('{"records":[]}', { status: 200 });
  throw new Error('onverwachte fetch: ' + url);
};
console.error = () => {};   // de mislukte mail hieronder meldt met opzet

(async () => {
  const W = await laadWorker();
  const slot = { idFromName: (x) => x, get: () => ({ fetch: async (u) => new Response('{"ok":true}', { status: /rate-limit/.test(u) ? 500 : 200 }) }) };
  const env = { LOGDB: maakD1(new DatabaseSync(':memory:')), AIRTABLE_TOKEN: 'x', REMOTE_SESSION: slot,
    SESSION_SECRET: 'test-geheim-dat-lang-genoeg-is-0123456789', PBKDF2_ITERS: '1000', MAIL_API_KEY: 'x', MAIL_FROM: 'PidLane <a@b.nl>' };
  const post = async (pad, body, tok) => {
    const r = await W.default.fetch(new Request('https://app.pidlane.nl' + pad, { method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json', Origin: 'https://app.pidlane.nl' }, tok ? { 'X-App-Token': tok } : {}),
      body: JSON.stringify(body || {}) }), env, { waitUntil() {} });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  const saldo = async (e) => Number((await W.klantZoek(env, e)).fields.Saldo || 0);
  const nieuw = async (e) => (await post('/klant/registreer', { email: e, pass: 'Fietsbel-Regen-41' })).j.token;
  const link = () => (/\?bevestig=(\S+)/.exec((mails[mails.length - 1] || {}).text || '') || [])[1];
  const boek = async () => (await env.LOGDB.prepare('SELECT * FROM kasboek').all().catch(() => ({ results: [] }))).results;
  const A = 'anna@voorbeeld.nl', JA = { survey: true, anon: true };

  console.log('\n1. Akkoord geeft een mail en nog geen tokens');
  const tA = await nieuw(A);
  toets('zonder akkoord: 400 en geen mail', (await post('/klant/onboarding', { survey: true }, tA)).s === 400 && mails.length === 0);
  const o = await post('/klant/onboarding', JA, tA);
  toets('akkoord vastgelegd, mail verstuurd, niets toegekend', o.j.ok && o.j.bevestigMail === true && o.j.toegekend === 0 && await saldo(A) === 0, JSON.stringify(o));
  toets('de mail gaat naar het eigen adres met een link', mails.length === 1 && mails[0].to[0] === A && !!link());

  console.log('\n2. De link: één keer tegoed');
  const l = link();
  const vals = l.slice(0, -1) + (l.slice(-1) === 'A' ? 'B' : 'A');
  toets('een vervalste handtekening wordt geweigerd', (await post('/klant/bevestig', { token: vals })).s === 400 && await saldo(A) === 0);
  const verl = l.split('.'); verl[1] = String(Number(verl[1]) + 864e5);
  toets('de vervaldatum oprekken ook', (await post('/klant/bevestig', { token: verl.join('.') })).s === 400);
  const b1 = await post('/klant/bevestig', { token: l });
  toets('60 tokens, zonder login', b1.j.toegekend === 60 && await saldo(A) === 60, JSON.stringify(b1));
  const b2 = await post('/klant/bevestig', { token: l });
  toets('nog eens klikken geeft niets', b2.s === 200 && b2.j.toegekend === 0 && await saldo(A) === 60, JSON.stringify(b2));
  const kb = (await boek()).filter((x) => x.Soort === 'proeftegoed');
  toets('één kasboekregel van 60', kb.length === 1 && kb[0].Credits === 60 && kb[0].SaldoNa === 60, JSON.stringify(kb));
  await W.klantPatch(env, (await W.klantZoek(env, A)).id, { Saldo: 0 });
  await post('/klant/bevestig', { token: l });
  toets('de vlag is de grendel, niet het saldo: verbruikt blijft 0', await saldo(A) === 0);
  const m0 = mails.length;
  const o2 = await post('/klant/onboarding', JA, tA);
  toets('opnieuw akkoord: geen mail meer', o2.j.ok && o2.j.bevestigMail === undefined && mails.length === m0);

  console.log('\n3. Opnieuw sturen, en een ander adres');
  const B = 'bert@voorbeeld.nl', tB = await nieuw(B);
  mailStuk = true;
  toets('mail mislukt: het akkoord telt en de app hoort het', (await post('/klant/onboarding', JA, tB)).j.bevestigMail === false);
  mailStuk = false;
  toets('opnieuw sturen lukt', (await post('/klant/bevestig-aanvraag', {}, tB)).s === 200 && mails[mails.length - 1].to[0] === B);
  const lB = link();
  await post('/klant/bevestig-aanvraag', {}, tB);
  toets('na drie mails per uur stopt het', (await post('/klant/bevestig-aanvraag', {}, tB)).s === 429);
  toets('opnieuw sturen zonder login: 401', (await post('/klant/bevestig-aanvraag', {})).s === 401);
  await W.klantPatch(env, (await W.klantZoek(env, B)).id, { Status: 'geblokkeerd' });
  toets('een geblokkeerd account krijgt niets', (await post('/klant/bevestig', { token: lB })).s === 403 && await saldo(B) === 0);

  console.log('\n4. Het bedrag');
  const C = 'cees@voorbeeld.nl', tC = await nieuw(C);
  env.KLANT_START_SALDO = '35';
  await post('/klant/onboarding', JA, tC);
  await W.klantPatch(env, (await W.klantZoek(env, C)).id, { Saldo: 500 });
  await post('/klant/bevestig', { token: link() });
  toets('een eigen KLANT_START_SALDO wordt gevolgd en opgeteld', await saldo(C) === 535, String(await saldo(C)));
  const app = fs.readFileSync(path.join(__dirname, 'pidlane-klant.js'), 'utf8');
  toets('de app belooft wat de Worker geeft', Number((/startTokens:\s*(\d+)/.exec(app) || [])[1]) === W.KLANT_START_SALDO_STANDAARD);

  console.log('\n' + n + ' toetsen, ' + fout + ' fout');
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('FOUT ' + (e && e.stack || e)); process.exit(1); });
