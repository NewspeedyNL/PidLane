// ══════════════════════════════════════════════════════════════════
// test-beheerroute.js — /beheer: de beheerpagina achter de token (06-12-2026)
// ──────────────────────────────────────────────────────────────────
// Wat hier rood moet worden: de pagina (met de lijst endpoints) zonder
// geldige token, een cookie die niet verloopt of na vervalsing nog werkt,
// een cookie zonder HttpOnly/Secure/SameSite, onbeperkt raden, en een
// pagina die in een cache of zoekmachine belandt.
//
// Laadt het ECHTE blok uit worker.js (van "BEHEER VIA DE WORKER" tot zijn
// eindmarkering) plus de echte hmacSign/safeEqual/b64url en de rate-limit.
// Draaien vanuit public/:  node test-beheerroute.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const wortel = path.join(__dirname, '..');
const bron = fs.readFileSync(path.join(wortel, 'worker.js'), 'utf8');

let fout = 0, n = 0;
function toets(naam, waar, uitleg) {
  n++;
  if (waar) console.log('  ok    ' + naam);
  else { fout++; console.log('  FOUT  ' + naam + (uitleg ? ' — ' + uitleg : '')); }
}
function knip(van, tot, wat) {
  const a = bron.indexOf(van), b = bron.indexOf(tot, a);
  if (a < 0 || b < 0) { console.log('  FOUT  ' + wat + ' niet gevonden in worker.js — hernoemd of verbouwd?'); process.exit(1); }
  return bron.slice(a, b + tot.length);
}
const delen = [
  knip('var _enc = new TextEncoder();', '__name(b64url, "b64url");', 'b64url()'),
  knip('async function sha256hex(', '__name(sha256hex, "sha256hex");', 'sha256hex()'),
  knip('async function hmacSign(', '__name(safeEqual, "safeEqual");', 'hmacSign()/safeEqual()'),
  knip('var RL = {', '__name(rateLimit, "rateLimit");', 'RL en rateLimit()'),
  knip('var BEHEER_COOKIE = ', '// ── EINDE BEHEER VIA DE WORKER ──', 'het /beheer-blok')
];
const HTML = '<!DOCTYPE html><title>ECHTE-BEHEERPAGINA</title>/admin/d1';
const S = new Function('__name', 'BEHEER_HTML', delen.join('\n') + '\nreturn { handleBeheer, RL };')(() => {}, HTML);

const env = { ADMIN_TOKEN: 'geheim-token-123', SESSION_SECRET: 'zout' };
const NU = Date.UTC(2026, 11, 6, 12, 0, 0);
const req = (pad, o) => {
  o = o || {};
  const kop = Object.assign({ 'CF-Connecting-IP': o.ip || '1.2.3.4' }, o.koppen || {});
  return new Request('https://app.pidlane.nl' + pad, { method: o.method || 'GET', headers: kop, body: o.body });
};
const form = (t) => { const f = new FormData(); f.set('token', t); return f; };
const tekst = async (r) => r.text();

(async () => {
  console.log('\n1. zonder cookie: alleen het tokenveld');
  let r = await S.handleBeheer(req('/beheer'), env, NU);
  let h = await tekst(r);
  toets('200 met een tokenveld', r.status === 200 && /name="token"/.test(h));
  toets('de echte pagina gaat NIET mee', h.indexOf('ECHTE-BEHEERPAGINA') < 0 && h.indexOf('/admin/') < 0);
  toets('niet in een cache en niet in een zoekmachine', r.headers.get('Cache-Control') === 'no-store' && /noindex/.test(r.headers.get('X-Robots-Tag') || ''));

  console.log('\n2. een verkeerde token');
  r = await S.handleBeheer(req('/beheer', { method: 'POST', body: form('fout') }), env, NU);
  toets('403 en geen cookie', r.status === 403 && !r.headers.get('Set-Cookie'));
  toets('even lang maar anders is ook fout', (await S.handleBeheer(req('/beheer', { method: 'POST', body: form('geheim-token-124') }), env, NU)).status === 403);

  console.log('\n3. de goede token');
  r = await S.handleBeheer(req('/beheer', { method: 'POST', body: form('  geheim-token-123\n') }), env, NU);
  const koek = r.headers.get('Set-Cookie') || '';
  toets('303 terug naar /beheer (spaties en newline uit een wachtwoordmanager tellen niet)', r.status === 303 && r.headers.get('Location') === '/beheer', String(r.status));
  toets('de cookie is HttpOnly, Secure, SameSite=Strict, alleen voor /beheer', /HttpOnly/.test(koek) && /Secure/.test(koek) && /SameSite=Strict/.test(koek) && /Path=\/beheer/.test(koek), koek);
  toets('en verloopt na 12 uur', /Max-Age=43200/.test(koek), koek);
  const waarde = (koek.match(/pl_beheer=([^;]+)/) || [])[1];
  const met = (w) => ({ koppen: { Cookie: 'iets=1; pl_beheer=' + w } });

  console.log('\n4. met de cookie');
  r = await S.handleBeheer(req('/beheer', met(waarde)), env, NU + 60e3);
  h = await tekst(r);
  toets('de echte pagina', h === HTML);
  toets('ook die niet in een cache, niet in een frame', r.headers.get('Cache-Control') === 'no-store' && r.headers.get('X-Frame-Options') === 'DENY');
  r = await S.handleBeheer(req('/beheer', met(waarde)), env, NU + 12 * 3600e3 + 1);
  toets('na 12 uur: weer het tokenveld', (await tekst(r)).indexOf('ECHTE-BEHEERPAGINA') < 0);
  const [tot, sig] = waarde.split('.');
  r = await S.handleBeheer(req('/beheer', met((Number(tot) + 86400) + '.' + sig)), env, NU);
  toets('een opgerekte vervaltijd met de oude handtekening: tokenveld', (await tekst(r)).indexOf('ECHTE-BEHEERPAGINA') < 0);
  r = await S.handleBeheer(req('/beheer', met(waarde)), Object.assign({}, env, { SESSION_SECRET: 'ander' }), NU);
  toets('met een ander SESSION_SECRET geldt de cookie niet', (await tekst(r)).indexOf('ECHTE-BEHEERPAGINA') < 0);

  console.log('\n5. raden wordt afgeremd');
  let laatste;
  for (let i = 0; i < S.RL.beheerLogin.limit + 1; i++)
    laatste = await S.handleBeheer(req('/beheer', { method: 'POST', body: form('raad-' + i), ip: '9.9.9.9' }), env, NU);
  toets('na ' + S.RL.beheerLogin.limit + ' missers: 429', laatste.status === 429, String(laatste.status));
  r = await S.handleBeheer(req('/beheer', { method: 'POST', body: form('geheim-token-123'), ip: '9.9.9.9' }), env, NU);
  toets('dan ook met de goede token geen cookie (geen tijdlek over wat klopt)', r.status === 429 && !r.headers.get('Set-Cookie'));
  r = await S.handleBeheer(req('/beheer', { method: 'POST', body: form('geheim-token-123'), ip: '5.5.5.5' }), env, NU);
  toets('een ander IP kan wel', r.status === 303);

  console.log('\n6. uitloggen en randen');
  r = await S.handleBeheer(req('/beheer/uit', { method: 'POST' }), env, NU);
  toets('/beheer/uit wist de cookie', r.status === 303 && /pl_beheer=;.*Max-Age=0/.test(r.headers.get('Set-Cookie') || ''));
  r = await S.handleBeheer(req('/beheer'), { ADMIN_TOKEN: 'x' }, NU);
  toets('zonder SESSION_SECRET: 500, en geen pagina', r.status === 500 && (await tekst(r)).indexOf('ECHTE-BEHEERPAGINA') < 0);
  toets('een ander pad onder /beheer/ is 404', (await S.handleBeheer(req('/beheer/../admin'), env, NU)).status !== 200);

  console.log('\n7. de bedrading');
  toets('worker.js importeert admin/beheer.html, en dat bestand bestaat',
    /^import BEHEER_HTML from "\.\/admin\/beheer\.html";$/m.test(bron) && fs.existsSync(path.join(wortel, 'admin', 'beheer.html')));
  toets('fetch() stuurt /beheer naar handleBeheer, vóór de andere routes',
    /async fetch\(request, env, ctx\) \{\n\s+const url = new URL\(request\.url\);\n\s+if \(url\.pathname === "\/beheer" \|\| url\.pathname\.startsWith\("\/beheer\/"\)\) return await handleBeheer\(request, env\);/.test(bron));
  const toml = fs.readFileSync(path.join(wortel, 'wrangler.toml'), 'utf8');
  toets('wrangler.toml laat de Worker /beheer eerst zien', /"\/beheer",/.test(toml) && /"\/beheer\/\*"/.test(toml));
  toets('de pagina staat nog steeds NIET in public/', !fs.existsSync(path.join(__dirname, 'beheer.html')));

  console.log('\n' + (fout ? 'FOUT — ' + fout + ' van ' + n + ' toetsen' : 'Alles goed — ' + n + ' toetsen'));
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('  FOUT test brak af — ' + (e && e.stack || e)); process.exit(1); });
