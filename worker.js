/* ═════════════════════════════════════════════════════════════════════════
   worker.js — de complete Cloudflare Worker. DIT BESTAND IS DE BRON.
   ──────────────────────────────────────────────────────────────────────────
   Vastgelegd 27-08-2026, omdat het tot nu toe nergens stond en het aan de
   vorm van dit bestand niet af te lezen is.

   Dit ís een esbuild-uitvoer, ooit. Je ziet het aan de `__defProp`/`__name`-
   regels hieronder, aan `worker_default` en aan de `@__PURE__`-markeringen in
   commentaar. Maar de esbuild-invoer bestaat niet meer en er is geen
   buildstap: Cloudflare Workers Builds neemt bij `git push` dit bestand zoals
   het is. Er is dus geen "echte" bron waar dit uit voortkomt — die rol heeft
   dit bestand zelf overgenomen. Je bewerkt het met de hand, en dat doet
   iedereen hier al maanden.

   WAT DAT BETEKENT VOOR EEN WIJZIGING

   · Bewerk worker.js rechtstreeks. Zoek niet naar een `src/`-map en zet er
     ook geen op: die zou vanaf dag twee uit de pas lopen met wat er draait.
   · Houd de `__name`-conventie aan. Elke top-level `function X` krijgt er
     `__name(X, "X");` achteraan, en een functie-expressie krijgt de vorm
     `__name((...) => ..., "naam")`. Puur cosmetisch is dat niet: `__name`
     zet de `.name` van de functie, en dat is wat er in een stacktrace in de
     Cloudflare-logs terechtkomt. Sla je het over, dan heet je functie daar
     `(anonymous)` op het moment dat je hem het hardst nodig hebt.
   · Niet opnieuw door een bundler halen. Dat herschrijft het hele bestand,
     maakt de diff onleesbaar en gooit het Nederlandse commentaar weg dat op
     tientallen plekken uitlegt waaróm iets zo staat. Dat commentaar is hier
     de dure helft.
   · `plcheck.sh` draait `node --check` op dit bestand. Dat is de vangnet-
     controle vóór een push; de testgate in CI doet hetzelfde.

   Er stond hier tot 27-08-2026 een `//# sourceMappingURL=worker.js.map` aan
   het eind. Die map is er nooit geweest in deze repo — het was een restant
   van de build waar dit ooit uit kwam. Weggehaald: een verwijzing naar een
   bestand dat niet bestaat kost een 404 bij elke devtools-sessie en suggereert
   bovendien dat er ergens een originele bron ligt. Die ligt er niet.
   ══════════════════════════════════════════════════════════════════════════ */
// De beheerpagina als tekst (06-12-2026). wrangler bundelt *.html standaard als
// Text-module; zo serveert /beheer hem zonder dat hij in public/ (en dus in de
// etalage) staat. Zie handleBeheer().
import BEHEER_HTML from "./admin/beheer.html";

var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var DEFAULTS = {
  AIRTABLE_LOG_BASE: "appdRasY8ZVJCMkPJ",
  AIRTABLE_LOG_TABLE: "tblJiG83blVfRgPwi",
  AIRTABLE_CONFIG_BASE: "appUAuyRxK18T7ImK",
  AIRTABLE_CONFIG_TABLE: "AppConfig",
  AIRTABLE_USERS_TABLE: "Users",
  // gebruikers (Config-base)
  AIRTABLE_CODES_TABLE: "TokenCodes",
  // prepaid activatiecodes voor de tegoedmodule (Config-base)
  AIRTABLE_KLANTEN_TABLE: "Klanten",
  // consumentenaccounts met tokensaldo (Config-base) — nog niet in gebruik
  AIRTABLE_TOKENLOG_TABLE: "TokenLog",
  // kasboek: één regel per saldomutatie (Config-base) — zie tegoedLog()
  AIRTABLE_VL_BASE: "apphsUwG4WAeWjEwH",
  AIRTABLE_VL_TABLE: "tblwbyWN1L6AKwgoy",
  AIRTABLE_REF_TABLE: "tblkfxKcjR6gf0Ahe"
  // Referentie-tabel (zelfde Veldlab-base)
};
function cfg(env, key) {
  return env && env[key] || DEFAULTS[key];
}
__name(cfg, "cfg");
function resolveBase(env, primaryKey, fallbackKey) {
  const ok = /* @__PURE__ */ __name((v) => typeof v === "string" && /^app[A-Za-z0-9]{10,}$/.test(v), "ok");
  const cand = [
    env && env[primaryKey],
    fallbackKey && env && env[fallbackKey],
    DEFAULTS[primaryKey]
  ].filter(Boolean);
  for (const c of cand) if (ok(c)) return c;
  return DEFAULTS[primaryKey];
}
__name(resolveBase, "resolveBase");
function resolveAnthropicKey(env) {
  if (!env) return "";
  const names = ["ANTHROPIC_API_KEY", "ANTHROPIC_KEY", "CLAUDE_API_KEY", "CLAUDE_KEY", "Antrop Key", "API_KEY"];
  for (const n of names) {
    const v = env[n];
    if (typeof v === "string" && v.startsWith("sk-ant-")) return v;
  }
  // Hier stond een lus over ALLE omgevingsvariabelen die de eerste waarde met
  // sk-ant- pakte. Dat werkte zolang er precies een sleutel in de omgeving
  // stond; met een tweede (bijvoorbeeld een oude die blijft hangen) werd het
  // onvoorspelbaar welke er ging. Ontbreekt de sleutel nu, dan is dat een
  // duidelijke 401 in plaats van stil de verkeerde sleutel gebruiken.
  return "";
}
__name(resolveAnthropicKey, "resolveAnthropicKey");
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-App-Token, X-Admin-Token, X-Join-Token, X-Rit-Id, X-Rit-Gzip, Authorization, anthropic-version",
  // Zonder Expose-Headers mag browser-JS eigen headers niet uitlezen, ook niet
  // bij een geslaagd verzoek. X-PidLane-Saldo is het saldo NA afboeking van een
  // AI-call (zie handleMessages).
  "Access-Control-Expose-Headers": "X-PidLane-Saldo",
  "Access-Control-Max-Age": "86400"
};
function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...CORS, ...extra }
  });
}
__name(json, "json");
var ALLOWED_ORIGINS = [
  "https://app.pidlane.nl",
  "https://newspeedynl.github.io",
  "capacitor://localhost",
  "http://localhost",
  "https://localhost"
];
// Lokale ontwikkelserver draait zelden op poort 80, en de Origin-header bevat
// de poort — "http://localhost:8788" matcht dus NIET op "http://localhost".
// De beheerpagina (admin/beheer.html) wordt sinds 25-08-2026 lokaal geserveerd (zie admin/LEESMIJ.md),
// en heeft dit nodig. Alleen loopback, alleen http.
var LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
function originToegestaan(origin) {
  return ALLOWED_ORIGINS.includes(origin) || LOCALHOST_ORIGIN.test(origin);
}
__name(originToegestaan, "originToegestaan");
// LET OP — alles wat hier NIET in staat krijgt Access-Control-Allow-Origin: *
// en is daarmee vanaf elke website aan te roepen met een geleend of gestolen
// sessietoken. Dat gold tot 25-08-2026 ook voor /v1/messages en /copilot, de
// twee routes die tegoed verbruiken (/copilot is op 16-10-2026 weggehaald).
// Een nieuwe route hoort hier standaard in;
// laat hem er alleen uit als hij echt publiek moet zijn.
function isRestrictedPath(pathname) {
  return pathname.startsWith("/auth/") || pathname.startsWith("/admin/") || pathname.startsWith("/session/") || pathname.startsWith("/pair/") || pathname.startsWith("/code/") || pathname.startsWith("/expert/") || pathname.startsWith("/klant/") || pathname.startsWith("/credits/") || pathname.startsWith("/v1/") || pathname.startsWith("/airtable/") || pathname.startsWith("/verbind/") || pathname.startsWith("/rit/") || pathname === "/proxy" || pathname === "/weer" || pathname === "/api/config";
}
__name(isRestrictedPath, "isRestrictedPath");
function lockOrigin(request, resp) {
  const origin = request.headers.get("Origin") || "";
  const headers = new Headers(resp.headers);
  headers.delete("Access-Control-Allow-Origin");
  if (origin && originToegestaan(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers });
}
__name(lockOrigin, "lockOrigin");
var _enc = new TextEncoder();
function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(b64url, "b64url");
async function sha256hex(s) {
  const b = await crypto.subtle.digest("SHA-256", _enc.encode(String(s)));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(sha256hex, "sha256hex");
// LET OP — Cloudflare Workers ondersteunt maximaal 100.000 PBKDF2-iteraties.
// Vraag je meer, dan gooit crypto.subtle een fout ("iteration counts above
// 100000 are not supported") en mislukt élke wachtwoord-hash. Dit is de
// platformgrens, niet iets wat je kunt verhogen.
var PBKDF2_MAX = 1e5;
var PBKDF2_ITERS_DEFAULT = 1e5;
function bytesToHex(b) {
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(bytesToHex, "bytesToHex");
function hexToBytes(h) {
  const s = String(h || "");
  const out = new Uint8Array(s.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16);
  return out;
}
__name(hexToBytes, "hexToBytes");
function pbkdf2Iters(env) {
  const n = Number(env && env.PBKDF2_ITERS);
  const gewenst = Number.isFinite(n) && n >= 5e4 ? Math.floor(n) : PBKDF2_ITERS_DEFAULT;
  // Begrenzen in plaats van weigeren: een te hoge instelling in de omgeving
  // mag nooit betekenen dat niemand meer kan inloggen of registreren.
  return Math.min(gewenst, PBKDF2_MAX);
}
__name(pbkdf2Iters, "pbkdf2Iters");
async function pbkdf2Hex(pass, saltBytes, iters) {
  const key = await crypto.subtle.importKey(
    "raw",
    _enc.encode(String(pass)),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: iters, hash: "SHA-256" },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}
__name(pbkdf2Hex, "pbkdf2Hex");
async function hashPassword(pass, env) {
  const iters = pbkdf2Iters(env);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hex = await pbkdf2Hex(pass, salt, iters);
  return "pbkdf2_sha256$" + iters + "$" + bytesToHex(salt) + "$" + hex;
}
__name(hashPassword, "hashPassword");
async function verifyPassword(pass, stored) {
  const s = String(stored || "").trim();
  if (!s) return { ok: false, legacy: false };
  const p = s.split("$");
  if (p.length === 4 && p[0] === "pbkdf2_sha256") {
    const iters = Number(p[1]);
    // Bij verifiëren de oude bovengrens aanhouden: hashes die elders met meer
    // iteraties zijn gemaakt moeten leesbaar blijven. Alleen bij het máken
    // van een nieuwe hash geldt de Workers-limiet van 100.000.
    if (!Number.isFinite(iters) || iters < 1e3 || iters > 1e6)
      return { ok: false, legacy: false };
    const hex = await pbkdf2Hex(pass, hexToBytes(p[2]), iters);
    return { ok: safeEqual(hex, String(p[3]).toLowerCase()), legacy: false };
  }
  const low = s.toLowerCase();
  if (/^[0-9a-f]{64}$/.test(low))
    return { ok: safeEqual(await sha256hex(pass), low), legacy: true };
  return { ok: false, legacy: false };
}
__name(verifyPassword, "verifyPassword");
async function handleApkDownload(request, env) {
  if (!env.FILES) return json({ error: "no_r2_binding", hint: "FILES-binding ontbreekt" }, 500);
  const obj = await env.FILES.get("apk/pidlane.apk");
  if (!obj || !obj.body) return json({ error: "apk_not_found" }, 404);
  const headers = new Headers(CORS);
  obj.writeHttpMetadata(headers);
  headers.set("Content-Type", "application/vnd.android.package-archive");
  headers.set("Content-Disposition", 'attachment; filename="pidlane.apk"');
  headers.set("Cache-Control", "public, max-age=300");
  if (obj.httpEtag) headers.set("etag", obj.httpEtag);
  return new Response(obj.body, { headers });
}
__name(handleApkDownload, "handleApkDownload");
async function handleVersionJson(request, env) {
  if (!env.FILES) return json({ error: "no_r2_binding" }, 500);
  const obj = await env.FILES.get("apk/version.json");
  if (!obj || !obj.body) return json({ error: "version_not_found" }, 404);
  const headers = new Headers(CORS);
  headers.set("Content-Type", "application/json");
  headers.set("Cache-Control", "public, max-age=60");
  return new Response(obj.body, { headers });
}
__name(handleVersionJson, "handleVersionJson");
async function hmacSign(secret, msg) {
  const key = await crypto.subtle.importKey(
    "raw",
    _enc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return b64url(await crypto.subtle.sign("HMAC", key, _enc.encode(msg)));
}
__name(hmacSign, "hmacSign");
function safeEqual(a, b) {
  a = String(a || "");
  b = String(b || "");
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
__name(safeEqual, "safeEqual");
// Het sessietoken hangt aan het wachtwoord (24-12-2026). Tot dan bleef een
// oude sessie na een nieuw wachtwoord tot twaalf uur geldig, ook na herstel van
// een gekaapt account. `w` is een merk van de PassHash; verandert die, dan klopt
// het merk niet meer. Geen nieuwe kolom, en de hash zelf staat niet in het token.
async function sessieMerk(env, passHash) {
  return (await hmacSign(env.SESSION_SECRET, "wachtwoord:" + String(passHash || ""))).slice(0, 22);
}
__name(sessieMerk, "sessieMerk");
var SESSIE_CACHE_MS = 3e4;
var _sessieStand = /* @__PURE__ */ new Map();
// Wat er nú bij dit account hoort: {w, r}, of null als het weg of uit is.
async function sessieStand(env, p) {
  if (p.r === "klant") {
    const rec = await klantZoek(env, p.u);
    return rec ? { w: await sessieMerk(env, (rec.fields || {}).PassHash), r: "klant" } : null;
  }
  let vast = {};
  try { vast = JSON.parse(env.USERS_JSON || "{}"); } catch (_) { /* stil: USERS_JSON leeg of kapot, dan telt alleen de tabel, zoals in allUsers() */ }
  let acc = vast[p.u] ? { hash: vast[p.u].passHash, r: vast[p.u].role } : null;
  if (!acc) {
    // Niet via gebruikersLijst(): die geeft bij een storing een lege lijst, en
    // dan zou een haperende D1 al het personeel uitloggen.
    const rec = (await atAlle(env, "gebruikers")).find((x) => String((x.fields || {}).User || "").trim() === p.u);
    const f = rec && rec.fields || {};
    if (!rec || f.Active === false) return null;
    acc = { hash: String(f.PassHash || "").trim().toLowerCase(), r: String(f.Role || "user").trim() };
  }
  return { w: await sessieMerk(env, acc.hash), r: acc.r || "user" };
}
__name(sessieStand, "sessieStand");
// Een halve minuut onthouden per isolate: telemetrie komt vele keren per minuut.
// Klopt het merk niet met wat er onthouden is, dan eerst vers lezen; anders zou
// een net gewijzigd wachtwoord het NIEUWE token weigeren.
async function sessieGeldig(env, p) {
  if (!env.LOGDB) return true;
  const sleutel = p.r + ":" + String(p.u).toLowerCase();
  const past = /* @__PURE__ */ __name((s) => !!s && s.w === p.w && s.r === p.r, "past");
  const oud = _sessieStand.get(sleutel);
  if (oud && Date.now() - oud.t < SESSIE_CACHE_MS && past(oud.stand)) return true;
  try {
    const stand = await sessieStand(env, p);
    if (_sessieStand.size > 5e3) _sessieStand.clear();
    _sessieStand.set(sleutel, { t: Date.now(), stand });
    return past(stand);
  } catch (e) {
    // De handtekening en de einddatum kloppen al. Een storing in D1 hoort niet
    // iedereen uit te loggen; wat D1 nodig heeft faalt daarna vanzelf.
    console.error("[auth] sessie niet na te kijken voor rol " + p.r + ", token blijft geldig :: " + String(e && e.message || e));
    return true;
  }
}
__name(sessieGeldig, "sessieGeldig");
async function makeToken(env, user, role, label, passHash) {
  const ttl = Number(env.TOKEN_TTL_HOURS || 12) * 3600;
  const exp = Math.floor(Date.now() / 1e3) + ttl;
  const inhoud = { u: user, r: role, l: label, exp };
  if (passHash) inhoud.w = await sessieMerk(env, passHash);
  const payload = b64url(_enc.encode(JSON.stringify(inhoud)));
  const sig = await hmacSign(env.SESSION_SECRET, payload);
  return { token: `${payload}.${sig}`, exp, user, role, label };
}
__name(makeToken, "makeToken");
function b64urlToString(s) {
  const bin = atob(String(s).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
__name(b64urlToString, "b64urlToString");
async function verifyToken(env, token) {
  try {
    if (!env.SESSION_SECRET) return null;
    const [payload, sig] = String(token || "").split(".");
    if (!payload || !sig) return null;
    if (!safeEqual(sig, await hmacSign(env.SESSION_SECRET, payload))) return null;
    const p = JSON.parse(b64urlToString(payload));
    if (!p.exp || Math.floor(Date.now() / 1e3) >= p.exp) return null;
    // Een token zonder merk is van vóór 24-12-2026 en verloopt vanzelf.
    if (p.w && !await sessieGeldig(env, p)) return null;
    return p;
  } catch (_) {
    return null;
  }
}
__name(verifyToken, "verifyToken");
async function auth(request, env) {
  const appTok = request.headers.get("X-App-Token") || "";
  const adminTok = request.headers.get("X-Admin-Token") || "";
  if (env.ADMIN_TOKEN && adminTok && safeEqual(adminTok, env.ADMIN_TOKEN))
    return { u: "admin", r: "admin", l: "Admin" };
  if (env.ADMIN_TOKEN && appTok && safeEqual(appTok, env.ADMIN_TOKEN))
    return { u: "admin", r: "admin", l: "Admin" };
  const s = await verifyToken(env, appTok);
  if (s) return s;
  const legacyEnabled = String(env.ALLOW_LEGACY_APP_TOKEN || "").toLowerCase() === "true";
  if (legacyEnabled && env.APP_TOKEN && appTok && safeEqual(appTok, env.APP_TOKEN))
    return { u: "legacy", r: "user", l: "Legacy token" };
  return null;
}
__name(auth, "auth");
var RL = {
  loginAccount: { limit: 8, windowMs: 6e4 },
  // per inlognaam, alleen missers
  loginIp: { limit: 100, windowMs: 6e4 },
  // ruim: carrier-NAT / kantoor-IP
  adminWrite: { limit: 20, windowMs: 6e4 },
  // beheer.html schrijfacties, ook de SQL-console van /admin/d1
  codeAccount: { limit: 30, windowMs: 6e4 },
  // meekijk-code per account
  codeIp: { limit: 200, windowMs: 6e4 },
  // meekijk-code per IP (ruim)
  beheerLogin: { limit: 10, windowMs: 6e4 }
  // /beheer: tokenpogingen per IP, alleen missers
};
async function rlKey(env, scope, id) {
  const raw = scope + ":" + String(id || "unknown").toLowerCase();
  if (env && env.SESSION_SECRET) return (await hmacSign(env.SESSION_SECRET, raw)).replace(/[^A-Za-z0-9]/g, "").slice(0, 32);
  return (await sha256hex(raw)).slice(0, 32);
}
__name(rlKey, "rlKey");
var _rlMem = /* @__PURE__ */ new Map();
function rlMem(key, limit, windowMs, record) {
  const now = Date.now();
  const arr = (_rlMem.get(key) || []).filter((x) => now - x < windowMs);
  const limited = arr.length >= limit;
  if (!limited && record) arr.push(now);
  _rlMem.set(key, arr);
  if (_rlMem.size > 5e3) _rlMem.clear();
  return {
    limited,
    remaining: Math.max(0, limit - arr.length),
    retryAfter: limited ? Math.ceil(windowMs / 1e3) : 0,
    local: true
  };
}
__name(rlMem, "rlMem");
async function rateLimit(env, scope, id, spec, record = true) {
  const limit = spec.limit, windowMs = spec.windowMs;
  const key = await rlKey(env, scope, id);
  const memKey = scope + ":" + key;
  if (!env || !env.REMOTE_SESSION) return rlMem(memKey, limit, windowMs, record);
  try {
    const stub = env.REMOTE_SESSION.get(env.REMOTE_SESSION.idFromName("ratelimit:" + scope + ":" + key));
    const r = await stub.fetch("https://do/rate-limit", {
      method: "POST",
      body: JSON.stringify({ limit, windowMs, now: Date.now(), record: !!record })
    });
    if (!r.ok) return rlMem(memKey, limit, windowMs, record);
    return await r.json();
  } catch (_) {
    return rlMem(memKey, limit, windowMs, record);
  }
}
__name(rateLimit, "rateLimit");
function rateLimitResponse(rl) {
  const secs = Math.max(1, Number(rl && rl.retryAfter) || 60);
  return json({ error: "rate_limited", retryAfter: secs }, 429, { "Retry-After": String(secs) });
}
__name(rateLimitResponse, "rateLimitResponse");
// De Users-tabel, sinds 01-10-2026 uit D1 (#327). Tot dan stond hij in
// Airtable en onthield de Worker hem vijf minuten, omdat elke login een call
// was in een werkruimte met een plafond van 1.000 per maand. Lezen uit D1 kost
// niets, dus dat onthouden is weg: een gewijzigd wachtwoord of een uitgezette
// gebruiker geldt bij de volgende login.
async function gebruikersLijst(env) {
  try {
    const out = {};
    for (const rec of await atAlle(env, "gebruikers")) {
      const f = rec.fields || {};
      const name = String(f.User || "").trim();
      if (!name) continue;
      if (f.Active === false) continue;
      out[name] = {
        passHash: String(f.PassHash || "").trim().toLowerCase(),
        role: String(f.Role || "user").trim(),
        label: String(f.Label || name).trim(),
        _id: rec.id
      };
    }
    return { users: out };
  } catch (e) {
    try { console.error("[auth] gebruikerstabel niet leesbaar :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    return { users: {} };
  }
}
__name(gebruikersLijst, "gebruikersLijst");
async function allUsers(env) {
  const { users: fromAirtable } = await gebruikersLijst(env);
  let fromSecret = {};
  try {
    fromSecret = JSON.parse(env.USERS_JSON || "{}");
  } catch (_) {
    /* stil: USERS_JSON leeg of kapot — dan gewoon geen secret-users erbij, alleen Airtable telt */
  }
  return { users: { ...fromAirtable, ...fromSecret } };
}
__name(allUsers, "allUsers");
async function herhashGebruiker(env, recId, pass) {
  if (!recId) return null;
  // Faalt dit, dan blijft het account op het oude (legacy) hashformaat staan
  // en probeert de volgende inlog het gewoon opnieuw — niet catastrofaal.
  // Maar blijft het telkens mislukken, dan wil je dat weten.
  try {
    const hash = await hashPassword(pass, env);
    await atPatch(env, "gebruikers", recId, { PassHash: hash });
    return hash;
  } catch (e) {
    try { console.error("[auth] herhashen gaf een fout voor " + recId + " :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    return null;
  }
}
__name(herhashGebruiker, "herhashGebruiker");
async function handleLogin(request, env, ctx) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!env.SESSION_SECRET) return json({ error: "no_session_secret" }, 500);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const user = String(body.user || "").trim();
  const pass = String(body.pass || "");
  const norm = /* @__PURE__ */ __name((s) => String(s || "").trim().toLowerCase().replace(/[\s_]+/g, ""), "norm");
  const acctId = norm(user) || "leeg";
  const [rlAcc, rlIp] = await Promise.all([
    rateLimit(env, "login-account", acctId, RL.loginAccount, false),
    rateLimit(env, "login-ip", ip, RL.loginIp, false)
  ]);
  if (rlAcc.limited) return rateLimitResponse(rlAcc);
  if (rlIp.limited) return rateLimitResponse(rlIp);
  const { users } = await allUsers(env);
  const key = Object.keys(users).find((k) => k === user) || Object.keys(users).find((k) => norm(k) === norm(user)) || Object.keys(users).find((k) => norm(users[k].label || "") === norm(user));
  const acc = key ? users[key] : null;
  const res = acc ? await verifyPassword(pass, acc.passHash) : { ok: false, legacy: false };
  if (!res.ok) {
    await Promise.all([
      rateLimit(env, "login-account", acctId, RL.loginAccount, true),
      rateLimit(env, "login-ip", ip, RL.loginIp, true)
    ]);
    await new Promise((r) => setTimeout(r, 500));
    return json({ error: "invalid_credentials" }, 401);
  }
  // Afwachten en niet in waitUntil: het token draagt een merk van de hash, en
  // dat moet de hash zijn die er na het herhashen staat.
  let hash = acc.passHash;
  if (res.legacy && acc._id) hash = await herhashGebruiker(env, acc._id, pass) || hash;
  const t = await makeToken(env, key, acc.role || "user", acc.label || key, hash);
  return json(t, 200);
}
__name(handleLogin, "handleLogin");
async function appTokenOk(request, env) {
  return !!await auth(request, env);
}
__name(appTokenOk, "appTokenOk");
async function adminWriteLimited(env, ip) {
  return await rateLimit(env, "admin-write", ip, RL.adminWrite, true);
}
__name(adminWriteLimited, "adminWriteLimited");
// ── Tegoed: afrekenen gebeurt HIER, niet in de app ──────────────────
// De app rekende zichzelf af: pidlane-credits.js schatte de kosten en riep
// daarna /klant/saldo-muteer aan. Dat is een verzoek, geen controle — wie dat
// verzoek blokkeert of localStorage wist, gebruikt de AI gratis. De Worker is
// de enige plek die de klant niet kan omzeilen, dus daar wordt geteld.
//
// We rekenen op ECHT verbruik uit usage in de respons, niet op de schatting
// van de app. Dat is het enige eerlijke getal, en het maakt vervolgcalls bij
// max_tokens meteen meetelbaar — die waren voorheen gratis omdat de app maar
// één keer per apiFetch afboekte.
//
// De tarieven staan bewust dubbel: CFG in pidlane-credits.js is voor het
// kostenvenster vóóraf, deze voor de echte afboeking. Wijzig je er één, pas
// dan de ander aan, of overschrijf ze met Worker-variabelen zodat alleen de
// schatting nog in de app staat.
function tegoedTarief(env) {
  const g = /* @__PURE__ */ __name((naam, standaard) => {
    const v = Number(env && env[naam]);
    return Number.isFinite(v) && v >= 0 ? v : standaard;
  }, "g");
  return {
    per1kIn: g("CREDIT_PER_1K_IN", 0.35),
    per1kUit: g("CREDIT_PER_1K_UIT", 1.75),
    min: Math.max(1, Math.round(g("CREDIT_MIN", 1)))
  };
}
__name(tegoedTarief, "tegoedTarief");
// Zelfde formule als _credits() in pidlane-credits.js. Wijken ze uiteen, dan
// klopt het kostenvenster niet meer met wat er daadwerkelijk afgaat.
function tegoedKosten(usage, tarief) {
  const inTok = Number(usage && usage.input_tokens) || 0;
  const uitTok = Number(usage && usage.output_tokens) || 0;
  const ruw = inTok / 1e3 * tarief.per1kIn + uitTok / 1e3 * tarief.per1kUit;
  return Math.max(tarief.min, Math.ceil(ruw));
}
__name(tegoedKosten, "tegoedKosten");
// ── Kasboek: één regel per saldomutatie ─────────────────────────────
// WAAROM DIT ER IS (#83). Op 31-07-2026 verdwenen er tokens zonder analyses.
// De oorzaak — testApiKey(), die bij élke app-start een echte call deed — was
// alleen te achterhalen door de code te lezen. Met een kasboek was het één
// blik geweest. Sindsdien raken er vijf schrijvers aan het saldo, en drie
// daarvan hebben een foutpad waarin de mutatie mislukt terwijl de verbruikte
// kant wél doorgaat. Juist die gevallen waren onzichtbaar.
//
// HET KASBOEK IS ADMINISTRATIE, GEEN BRON VAN WAARHEID. Het saldo staat in
// Klanten.Saldo en nergens anders; deze tabel legt alleen vast wat eraan
// gebeurd is. Daaruit volgt de belangrijkste eigenschap van deze functie: ze
// mag nooit iets laten stranden. Alles staat in een try, en het wegschrijven
// gaat via ctx.waitUntil zodat het antwoord niet op Airtable wacht. Ontbreekt
// ctx, dan wordt er wél gewacht — een fetch die na het antwoord nog loopt
// wordt door de runtime afgekapt, en een kasboekregel die "misschien" geschreven
// is, is erger dan een die traag is.
//
// EEN MISLUKTE MUTATIE KRIJGT ÓÓK EEN REGEL, met Credits 0 en een Details die
// zegt wat er niet gelukt is. Dat is precies het geval waarin er AI verbruikt
// is (of een code afgestempeld) zonder dat het saldo meebewoog — het duurste
// geval om later niet terug te kunnen vinden.
//
// NIET STIL BIJ EEN MISLUKKING. Een kasboek dat zwijgend niets wegschrijft is
// een kasboek dat liegt: je leest er later "geen mutaties" in waar er wel
// degelijk iets gebeurd is. Vandaar de console.error in beide takken.
async function tegoedLog(env, ctx, regel) {
  const job = (async () => {
    try {
      if (!env || !env.LOGDB) {
        try { console.error("[kasboek] geen LOGDB-binding: regel niet weggeschreven"); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
        return;
      }
      const r = regel || {};
      const getal = (v) => Number.isFinite(Number(v)) ? Math.round(Number(v)) : null;
      const velden = {
        Moment: new Date().toISOString(),
        Klant: String(r.klant || "onbekend").trim().toLowerCase().slice(0, 120),
        Soort: String(r.soort || "onbekend").slice(0, 40),
        Credits: getal(r.credits) || 0,
        TokensIn: getal(r.tokensIn) || 0,
        TokensUit: getal(r.tokensUit) || 0,
        Model: String(r.model || "").slice(0, 80),
        Details: String(r.details || "").slice(0, 500)
      };
      // SaldoNa alleen als het bekend is. Een 0 die "onbekend" betekent leest
      // later als een leeg account, en dat is de verkeerde conclusie.
      const na = getal(r.saldoNa);
      if (na !== null) velden.SaldoNa = na;

      await atMaak(env, "kasboek", velden);
    } catch (e) {
      try {
        console.error("[kasboek] regel niet weggeschreven :: " + String(e && e.message || e));
      } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    }
  })();
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(job);
    return;
  }
  await job;
}
__name(tegoedLog, "tegoedLog");
// Betaalt deze klant geen tokens? Alleen als de beheerder bij een klant met
// Ontwikkelaar aan óók Tegoed uit zette. Twee vlaggen, geen één: ontwikkeltools
// zijn geen gratis AI, en Ontwikkelaar uitzetten moet het tegoed vanzelf weer
// aanzetten, ook als TegoedUit in Airtable blijft staan.
function klantTegoedUit(f) {
  return !!(f && f.Ontwikkelaar === true && f.TegoedUit === true);
}
__name(klantTegoedUit, "klantTegoedUit");
// Welke analyse dit is (#524), meegestuurd door apiFetch als `pl_rol`. Alleen
// voor het kasboek: Anthropic kent het veld niet en weigert de call ermee, dus
// het gaat eraf vóórdat de payload doorgaat. Op 15-10-2026 kostte één call 85
// tokens en zei het kasboek alleen "analyse afgeboekt" — niet wélke.
//
// Ook `pl_deel` (#526, punt 4): apiFetch haalt bij stop_reason max_tokens tot
// twee vervolgdelen op, en elk deel stuurt de volledige invoer opnieuw. Elk deel
// is een eigen call en dus een eigen kasboekregel, maar daaraan was niet te
// zien dat het een vervolg was. Alleen deel 2 en 3 dragen het veld.
function plRolUit(payload) {
  const v = payload ? payload.pl_rol : undefined;
  const d = payload ? Number(payload.pl_deel) : NaN;
  if (payload) { delete payload.pl_rol; delete payload.pl_deel; }
  const rol = typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  if (!(Number.isInteger(d) && d >= 2 && d <= 9)) return rol;
  return (rol ? rol + " \u2014 " : "") + "vervolgdeel " + d;
}
__name(plRolUit, "plRolUit");
// Wat de app naar Anthropic mag sturen (#526). Tot 15-10-2026 ging de payload
// ongewijzigd door: een aangepaste client, of een fout in de app, kon Opus
// kiezen of web_search met tientallen zoekopdrachten meesturen, en dat werd
// afgerekend tegen één tarief zonder de zoekopdrachten zelf. De app gebruikt
// alleen deze modellen, en sinds OBDb (#526) geen tools meer.
var AI_MODELLEN = ["claude-sonnet-5", "claude-haiku-4-5", "claude-haiku-4-5-20251001"];
var AI_VELDEN = ["model", "max_tokens", "system", "messages", "thinking", "temperature", "stop_sequences"];
function plPayloadFout(payload) {
  if (payload.tools !== undefined) return "Tools (zoeken op internet e.d.) zijn niet toegestaan.";
  if (payload.model === undefined) payload.model = AI_MODELLEN[0];
  if (AI_MODELLEN.indexOf(payload.model) < 0) return "Model niet toegestaan: " + String(payload.model).slice(0, 60);
  for (const k of Object.keys(payload)) if (AI_VELDEN.indexOf(k) < 0) delete payload[k];
  return "";
}
__name(plPayloadFout, "plPayloadFout");
// Een kasboekregel voor een call waar niets van een saldo afgaat (#526):
// personeel, de beheerder, een klant met tegoed uit of met een eigen sleutel.
// Die draaiden zonder enig spoor, dus wat de beheerder zelf verbruikte was
// nergens te zien. Soort "ai-verbruik" met Credits 0 en zonder SaldoNa: het
// is geen mutatie, dus de optelling van de afboekingen blijft kloppen.
function aiVerbruikRegel(wie, text, rol, waarom) {
  let usage = null, model = "";
  try {
    const d = JSON.parse(text);
    usage = d && d.usage || null;
    model = d && typeof d.model === "string" ? d.model : "";
  } catch (e) {
    try { console.error("[kasboek] verbruik niet af te lezen voor " + wie + " :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
  }
  return {
    klant: wie, soort: "ai-verbruik", credits: 0, model,
    tokensIn: usage && usage.input_tokens, tokensUit: usage && usage.output_tokens,
    details: "niet afgeboekt \u2014 " + waarom + (rol ? " \u2014 " + rol : "")
  };
}
__name(aiVerbruikRegel, "aiVerbruikRegel");
async function handleMessages(request, env, ctx) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (session.r === "demo" || session.u === "legacy")
    return json({ error: "forbidden_role", hint: "Dit account heeft geen AI-toegang." }, 403);
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > 3e5) return json({ error: "payload_too_large" }, 413);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.messages))
    return json({ error: "bad_payload", hint: "messages-array ontbreekt" }, 400);
  if (payload.messages.length > 40) return json({ error: "too_many_messages" }, 413);
  const rol = plRolUit(payload);
  const nietToegestaan = plPayloadFout(payload);
  if (nietToegestaan) return json({ error: { message: nietToegestaan }, code: "payload_niet_toegestaan" }, 400);
  if (JSON.stringify(payload).length > 25e4) return json({ error: "payload_too_large" }, 413);
  payload.max_tokens = Math.min(Math.max(Number(payload.max_tokens) || 2048, 1), 8192);
  const clientKey = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "") || request.headers.get("x-api-key") || "";
  const apiKey = clientKey || resolveAnthropicKey(env);
  if (!apiKey) return json({ error: { message: "Geen API-key beschikbaar in de Worker (check ANTHROPIC_API_KEY secret)" } }, 401);

  const doAnthropicCall = async () => {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": request.headers.get("anthropic-version") || "2023-06-01"
      },
      body: JSON.stringify(payload)
    });
    const text = await r.text();
    return { r, text };
  };

  // ── Klantaccounts: tegoedcontrole, AI-call en afboeking lopen SAMEN
  // binnen het Saldo-slot van deze klant ────────────────────────────
  // Alleen voor klantaccounts (tabel Klanten). Accounts uit de tabel Users zijn
  // PERSONEEL (#49) — de beheerder, een monteur, de noodingang — en draaien op
  // de sleutel van de beheerder. Hier stond tot 02-09-2026 "zakelijk met
  // abonnement"; dat abonnement bestaat niet, en de rekening voor die calls
  // komt bij de beheerder terecht, zonder plafond en zonder teller. Dat is
  // bekend en aanvaard zolang Users personeel is; wordt het ooit een
  // klantcategorie, dan hoort er een tegoed bij. Brengt de klant zijn eigen
  // sleutel mee, dan betaalt hij Anthropic al rechtstreeks en rekenen we hier
  // niets af — en is er dus ook geen Saldo om te beschermen.
  //
  // Tot 26-08-2026 lazen twee gelijktijdige calls van hetzelfde account (twee
  // apparaten, of een dubbele tik) allebei hetzelfde Saldo, en de laatst
  // schrijvende afboeking won — de andere verdween geruisloos. Het hele stuk
  // van lezen tot en met terugschrijven staat daarom nu in metSaldoSlot():
  // een tweede aanvraag van dezelfde klant komt pas binnen als de eerste al
  // heeft afgeboekt, en ziet dan het bijgewerkte Saldo. Een tweede aanvraag
  // die tegen het slot aanloopt krijgt een nette "wacht even"-melding
  // (tegoed_bezet) in plaats van gratis AI of een verdwenen afboeking.
  if (session.r === "klant" && !clientKey) {
    if (!env.LOGDB) return json({ error: "no_logdb" }, 500);
    const tarief = tegoedTarief(env);
    let uitkomst;
    try {
      uitkomst = await metSaldoSlot(env, session.u, async () => {
        // VERS gelezen, binnen het slot: dit is de eigenlijke
        // racebeveiliging, niet het slot op zich (zie metSaldoSlot hierboven).
        //
        // De foutvorm hieronder is bewust {error:{message}} en niet de
        // {error:"..."} van de andere klantroutes: apiFetch in
        // pidlane-fuel.js leest err?.error?.message uit en toont anders een
        // kaal "HTTP 402". Zo krijgt de gebruiker een leesbare melding zonder
        // dat fuel.js mee hoeft te wijzigen. `code` staat ernaast voor als de
        // app er ooit op wil sturen.
        let klantRec;
        try {
          klantRec = await klantZoek(env, session.u);
        } catch (e) {
          // Bewust dichtklappen in plaats van doorlaten: een storing bij
          // Airtable mag geen gratis AI opleveren. Wil je liever dat de app
          // blijft werken als Airtable hapert, geef hier dan klantRec = null
          // terug in plaats van een foutmelding — dan gaat de call door
          // zonder afboeking.
          try {
            console.error("[tegoed] saldo niet leesbaar voor " + session.u + " :: " + String(e && e.message || e));
          } catch (_) {
            /* stil: melden mag de stroom nooit breken */
          }
          return {
            status: 503,
            body: { ok: false, code: "tegoed_onbekend", error: { message: "Je tegoed kon even niet gecontroleerd worden. Probeer het zo opnieuw." } }
          };
        }
        if (!klantRec)
          return { status: 404, body: { ok: false, code: "geen_account", error: { message: "Account niet gevonden." } } };
        const kf = klantRec.fields || {};
        const bezwaar = klantToegangProbleem(kf);
        if (bezwaar)
          return { status: bezwaar.status, body: { ok: false, code: bezwaar.code, error: { message: bezwaar.bericht } } };
        // Tegoed uit: geen saldocontrole en geen afboeking. De rekening komt
        // bij de beheerder, net als bij personeel (#49). Sinds #526 wél een
        // kasboekregel, soort "ai-verbruik" met Credits 0: geen mutatie, maar
        // anders is wat de beheerder betaalt nergens te zien.
        if (klantTegoedUit(kf)) {
          const { r, text } = await doAnthropicCall();
          return {
            raw: new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } }),
            kasboek: r.ok ? aiVerbruikRegel(session.u, text, rol, "tegoed uit") : null
          };
        }
        const saldoVoor = Number(kf.Saldo || 0);
        if (saldoVoor < tarief.min)
          return {
            status: 402,
            body: { ok: false, code: "onvoldoende_tegoed", saldo: saldoVoor, error: { message: "Je tokens zijn op. Wissel een activatiecode in om verder te gaan." } }
          };

        const { r, text } = await doAnthropicCall();
        const kop = { "Content-Type": "application/json", ...CORS };

        // ── Afboeken op echt verbruik ────────────────────────────────
        // Alleen bij een geslaagd antwoord: een 429 of 500 van Anthropic
        // levert de klant niets op en kost hem dus ook niets.
        //
        // Mislukt de schrijfactie, dan gaat het antwoord alsnog naar de
        // klant: de call is al betaald bij Anthropic en achterhouden helpt
        // niemand. Het gemis gaat naar de logs.
        let kasboek = null;
        if (r.ok) {
          let kosten = tarief.min;
          let usage = null;
          let model = "";
          try {
            const d = JSON.parse(text);
            usage = d && d.usage || null;
            model = d && typeof d.model === "string" ? d.model : "";
            kosten = tegoedKosten(usage, tarief);
          } catch (e) {
            // Antwoord van Anthropic was geen geldige JSON ondanks r.ok — dan
            // valt kosten terug op het minimumtarief. Dat kan de klant te
            // weinig laten betalen voor een grote call; "het gemis gaat naar
            // de logs" (zie het commentaar hierboven) gold tot nu toe niet
            // voor dit specifieke geval.
            try { console.error("[tegoed] verbruik niet af te lezen voor " + session.u + " :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
          }
          // Opnieuw lezen vlak vóór het schrijven (24-12-2026). De AI-call duurt
          // soms langer dan het slot geldt; dan heeft een ander intussen
          // geschreven, en saldoVoor van vóór de call zou dat overschrijven.
          let saldoVers = saldoVoor;
          try {
            const vers = await klantZoek(env, session.u);
            if (vers && vers.fields) saldoVers = Number(vers.fields.Saldo || 0);
          } catch (e) {
            console.error("[tegoed] saldo niet opnieuw te lezen voor " + session.u + ", verder met het saldo van vóór de call :: " + String(e && e.message || e));
          }
          const saldoNa = Math.max(0, saldoVers - kosten);
          // Wat er WERKELIJK af ging, en dat is niet altijd `kosten`: staat er
          // 3 op de teller en kost de call er 10, dan kapt saldoNa af op 0 en
          // gaat er 3 af. Zou het kasboek hier -10 noteren, dan telt de kolom
          // niet meer op tegen SaldoNa en is de eerste vraag die je er ooit
          // aan stelt meteen fout beantwoord.
          const afgeboekt = saldoVers - saldoNa;
          const tekort = afgeboekt < kosten
            ? ` — kosten waren ${kosten}, saldo stond op ${saldoVers} en is afgekapt op 0`
            : "";
          const meting = {
            klant: session.u, soort: "ai-call", model,
            tokensIn: usage && usage.input_tokens, tokensUit: usage && usage.output_tokens
          };
          const voor = rol ? " \u2014 " + rol : "";
          try {
            await klantPatch(env, klantRec.id, { Saldo: saldoNa });
            kop["X-PidLane-Saldo"] = String(saldoNa);
            kasboek = { ...meting, credits: -afgeboekt, saldoNa, details: "analyse afgeboekt" + voor + tekort };
          } catch (e) {
            try {
              console.error("[tegoed] afboeken mislukt voor " + session.u + " (" + kosten + " credits) :: " + String(e && e.message || e));
            } catch (_) {
              /* stil: melden mag de stroom nooit breken */
            }
            kop["X-PidLane-Saldo"] = String(saldoVers);
            // Credits 0 en niet -kosten: er is niets van het saldo af gegaan.
            // Dit is de regel waar het kasboek voor gebouwd is — AI verbruikt,
            // saldo onaangeroerd — dus de reden gaat mee.
            kasboek = {
              ...meting, credits: 0, saldoNa: saldoVers,
              details: `afboeken van ${kosten} credits MISLUKT, AI wel verbruikt${voor} :: ` + String(e && e.message || e)
            };
          }
        }
        return { raw: new Response(text, { status: r.status, headers: kop }), kasboek };
      });
    } catch (e) {
      // metSaldoSlot zelf gooide: het slot kon niet aangevraagd worden
      // (REMOTE_SESSION ontbreekt of de DO is onbereikbaar). NIET doorgaan
      // zonder bescherming — dat zou precies de race terugbrengen die dit
      // slot moet oplossen.
      try {
        console.error("[tegoed] saldo-slot niet beschikbaar voor " + session.u + " :: " + String(e && e.message || e));
      } catch (_) {
        /* stil: melden mag de stroom nooit breken */
      }
      return json({
        ok: false,
        code: "tegoed_onbekend",
        error: { message: "Je tegoed kon even niet gecontroleerd worden. Probeer het zo opnieuw." }
      }, 503);
    }
    if (uitkomst.bezet)
      return json({
        ok: false,
        code: "tegoed_bezet",
        error: { message: "Er loopt al een analyse voor dit account. Wacht tot die klaar is." }
      }, 409);
    const uit = uitkomst.result;
    // Het kasboek gaat er BUITEN het slot in. Het is administratie, dus het
    // mag de volgende aanvraag van deze klant niet laten wachten — en een
    // Airtable die traag is mag het slot niet langer dichthouden dan de
    // afboeking zelf nodig had.
    if (uit && uit.kasboek) await tegoedLog(env, ctx, uit.kasboek);
    return uit.raw || json(uit.body, uit.status);
  }

  // ── Personeel en klanten met eigen sleutel: geen Saldo om te
  // beschermen, dus geen slot nodig. ──────────────────────────────────
  const { r, text } = await doAnthropicCall();
  if (r.ok && env && env.LOGDB)
    await tegoedLog(env, ctx, aiVerbruikRegel(session.u, text, rol, clientKey ? "eigen sleutel" : "personeel (" + (session.r || "?") + ")"));
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handleMessages, "handleMessages");
// ── /v1/ping — dezelfde poort als /v1/messages, zonder het model ────
// WAAROM DIT ER IS (#179). testApiKey() deed bij élke login een echte
// /v1/messages-call: "ping" heen, drie woorden terug — en tóch precies één
// credit, want tegoedTarief() heeft een ondergrens van 1 per call. Inloggen
// zelf raakt het saldo niet; de keten-test erachter wel. Op het reviewaccount
// voor de Play-inzending is dat het tegoed dat op zijn moment niet leeg mag
// zijn, en een reviewer logt vaker in dan hij analyseert.
//
// Deze route beantwoordt dezelfde vraag zonder Anthropic aan te raken: is er
// een sessie, mag deze rol AI gebruiken, en staat er een sleutel in de Worker.
// De poorten hieronder staan met opzet in dezelfde volgorde en met dezelfde
// statuscodes als in handleMessages hierboven — een ping die groen meldt waar
// /v1/messages 401 of 403 geeft, is een chip die iets belooft wat de eerste
// echte analyse niet waarmaakt.
//
// WAT HIJ NIET TOETST IS HET SALDO, en dat is een keuze. Het saldo staat in
// Airtable, dus meelezen kost een lezing per login, terwijl /klant/mij die na
// het inloggen toch al doet (PLKlant.verversSaldo) en het tegoed zijn eigen
// chip heeft. Deze chip gaat over de sleutel en de weg ernaartoe.
//
// HIER HOORT GEEN fetch NAAR api.anthropic.com. Dat is de hele reden dat deze
// functie bestaat. Wie er ooit een echte call bij zet "om zeker te weten dat
// het model antwoordt", zet #179 terug onder een andere naam.
async function handlePing(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ ok: false, error: "unauthorized" }, 401);
  if (session.r === "demo" || session.u === "legacy")
    return json({ ok: false, error: "forbidden_role", hint: "Dit account heeft geen AI-toegang." }, 403);
  const clientKey = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "") || request.headers.get("x-api-key") || "";
  const apiKey = clientKey || resolveAnthropicKey(env);
  if (!apiKey)
    return json({ ok: false, error: { message: "Geen API-key beschikbaar in de Worker (check ANTHROPIC_API_KEY secret)" } }, 401);
  // `sleutel` zegt WELKE kant de sleutel levert: brengt de klant er zelf een
  // mee, dan betaalt hij Anthropic rechtstreeks en gaat er hier ook niets van
  // een tegoed af. `kosten: 0` staat er als belofte aan de aanroeper, en is
  // wat test-inlogkosten.js naleest.
  return json({ ok: true, sleutel: clientKey ? "app" : "worker", rol: session.r, kosten: 0 });
}
__name(handlePing, "handlePing");
// ═════════════════════════════════════════════════════════════════
//  DE LOGREGELS GAAN NAAR D1 (#262, #260)
// ──────────────────────────────────────────────────────────────────
//  WAAROM WEG BIJ AIRTABLE. Op 22-09-2026 stond de logbase op 1.159 van de
//  1.000 rijen. Een volle base neemt niets meer aan, en de Meetopdracht-tabel
//  staat in diezelfde base — dus de rit kon niets wegschrijven én de volgende
//  rit kon geen opdracht krijgen. Een tabel die per rit honderden regels
//  krijgt hoort niet achter een rijenlimiet van duizend.
//
//  WAT HIER NIET STAAT, EN DAT IS HET ONTWERP: een lijst met kolomnamen.
//  Die lijst staat al op twee plekken — AT_KOLOMMEN in pidlane-auth.js en
//  schema.sql — en een derde kopie hier zou precies de vorm zijn die in dit
//  project al twee documenten de kop kostte. De Worker vraagt de kolommen dus
//  aan de tabel zelf. Voeg je een kolom toe, dan gaat hij vanzelf mee zodra
//  het isolate ververst; er is niets hier dat je kunt vergeten bij te werken.
//
//  WAT ER MET EEN ONBEKEND VELD GEBEURT. Airtable maakte er vanzelf een kolom
//  bij; SQLite niet. Een veld zonder kolom zou dus stil verdwijnen, en dat is
//  precies de fout die deze route al eerder maakte. Het gaat daarom als JSON
//  naar de kolom `onbekend`: zichtbaar, terug te vinden, en het zegt je dat er
//  een kolom mist. test-logschema.js maakt daar een bevinding van.
//
//  GEEN STIL SUCCES MEER. Tussen 20-09 17:12 en vandaag gaf deze route
//  `{ok:true, status:"logging_paused"}` met HTTP 200 terug terwijl er niets
//  werd weggeschreven — en de proef in blok 5 die juist dát moet bewaken
//  keurde het goed, want hij leest de status en niet de inhoud. Mislukt het
//  schrijven hier, dan is het antwoord een echte foutstatus.
// ══════════════════════════════════════════════════════════════════

// Hoeveel regels er in één verzoek mee mogen. Airtable kapte op 10 af omdat
// dat zijn eigen grens was, en deed dat stil. D1 heeft die grens niet; de cap
// staat er nog als rem tegen een payload die uit de hand loopt, maar wat
// erboven valt wordt gemeld in plaats van weggegooid.
var LOG_MAX_REGELS = 50;

// Tekstcap per veld. Hetzelfde getal als de Airtable-route gebruikte, zodat
// één te lange AiDiagnose de rij niet onleesbaar maakt.
var LOG_MAX_TEKST = 95e3;

// De kolommen van een D1-tabel of -view, één keer per isolate opgehaald. Het
// schema verandert niet tijdens de looptijd van een deploy, dus vaker vragen is
// een query per logregel zonder dat er iets mee gewonnen wordt.
//
// DIT IS DE ENIGE PLEK DIE WEET WELKE KOLOMMEN ER ZIJN, en dat is met opzet.
// Elke andere route die kolomnamen nodig heeft — sorteren, zoeken, schrijven —
// vraagt het hier, zodat er geen tweede lijst ontstaat die uit de pas loopt.
// Een naam die hier niet uit komt, komt nergens in een query terecht.
var _d1Kolommen = /* @__PURE__ */ new Map();
// Alleen namen die SQLite zelf als kolom teruggeeft, en dan nog eens door deze
// zeef. Het is een gordel naast de bretels: zou pragma ooit iets anders
// opleveren, dan staat het nog steeds niet zomaar in een query.
var D1_NAAM_OK = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
async function d1Kolommen(db, tabel) {
  if (!D1_NAAM_OK.test(String(tabel || ""))) throw new Error("ongeldige_tabelnaam");
  if (_d1Kolommen.has(tabel)) return _d1Kolommen.get(tabel);
  const r = await db.prepare("SELECT name FROM pragma_table_info(?)").bind(tabel).all();
  const namen = ((r && r.results) || []).map((x) => x.name).filter((x) => D1_NAAM_OK.test(x));
  // Geen kolommen betekent: de tabel bestaat niet. Dan is er geen zinnige
  // query te bouwen, en doorgaan zou de regels weggooien.
  if (!namen.length) throw new Error("tabel_" + tabel + "_ontbreekt");
  const set = new Set(namen);
  _d1Kolommen.set(tabel, set);
  return set;
}
__name(d1Kolommen, "d1Kolommen");

// Wat SQLite van een waarde moet maken. Een boolean wordt 0/1 (de kolom Demo
// is INTEGER), een object wordt JSON, en tekst wordt afgekapt. `null` en
// `undefined` komen hier niet: die worden eerder overgeslagen, zodat een leeg
// veld een lege kolom blijft en niet de tekst "null".
function logWaarde(v) {
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number") return Number.isFinite(v) ? v : String(v);
  if (typeof v === "object") {
    try { return JSON.stringify(v).slice(0, LOG_MAX_TEKST); }
    catch (e) { return "[niet te serialiseren: " + String(e && e.message || e) + "]"; }
  }
  const s = String(v);
  return s.length > LOG_MAX_TEKST ? s.slice(0, LOG_MAX_TEKST) : s;
}
__name(logWaarde, "logWaarde");

async function handleLog(request, env) {
  if (!await appTokenOk(request, env)) return json({ error: "unauthorized" }, 401);
  if (!env.LOGDB) return json({ error: "no_logdb" }, 500);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const records = Array.isArray(payload.records) ? payload.records : [];
  if (!records.length) return json({ error: "no_records" }, 400);

  let kolommen;
  try {
    kolommen = await d1Kolommen(env.LOGDB, "logregels");
  } catch (e) {
    return json({ error: "schema_onleesbaar", detail: String(e && e.message || e) }, 500);
  }

  // `id` telt zichzelf op en `ontvangen` wordt hier gezet: die mag de app niet
  // meesturen, anders schrijft een client zijn eigen ontvangsttijd en is de
  // enige betrouwbare volgorde weg.
  const VERBODEN = /* @__PURE__ */ new Set(["id", "ontvangen", "onbekend"]);
  const ontvangen = new Date().toISOString();
  const mee = records.slice(0, LOG_MAX_REGELS);
  const afgekapt = records.length - mee.length;
  const stmts = [];

  for (const rec of mee) {
    const f = rec && typeof rec.fields === "object" && rec.fields ? rec.fields : {};
    const namen = ["ontvangen"];
    const waarden = [ontvangen];
    const rest = {};
    for (const k of Object.keys(f)) {
      const v = f[k];
      if (v === undefined || v === null) continue;
      // De kolomnaam komt uit de TABEL, niet uit het verzoek: wat de client
      // stuurt wordt alleen opgezocht in die verzameling en nooit in de SQL
      // geplakt. Een verzonnen veldnaam kan hier dus niets forceren.
      if (kolommen.has(k) && !VERBODEN.has(k)) {
        namen.push(k);
        waarden.push(logWaarde(v));
      } else {
        rest[k] = v;
      }
    }
    if (Object.keys(rest).length && kolommen.has("onbekend")) {
      namen.push("onbekend");
      waarden.push(logWaarde(rest));
    }
    stmts.push(
      env.LOGDB.prepare(
        `INSERT INTO logregels (${namen.join(", ")}) VALUES (${namen.map(() => "?").join(", ")})`
      ).bind(...waarden)
    );
  }

  try {
    await env.LOGDB.batch(stmts);
  } catch (e) {
    // Niet stil, en geen 200. De app zet de batch terug in zijn buffer en
    // probeert het opnieuw; dat werkt alleen als hij het te horen krijgt.
    return json({ error: "schrijven_mislukt", detail: String(e && e.message || e) }, 502);
  }

  // `afgekapt` staat er zodat wegvallen zichtbaar is in plaats van stil.
  return json({ ok: true, geschreven: stmts.length, afgekapt });
}
__name(handleLog, "handleLog");
async function handleVeldlab(request, env) {
  if (!await appTokenOk(request, env)) return json({ error: "unauthorized" }, 401);
  if (!env.LOGDB) return json({ error: "no_logdb" }, 500);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const records = Array.isArray(payload.records) ? payload.records.slice(0, 10) : [];
  if (!records.length) return json({ error: "no_records" }, 400);
  const clean = records.map((r2) => ({ fields: r2 && typeof r2.fields === "object" ? r2.fields : {} }));
  for (const r2 of clean) {
    if (typeof r2.fields.JSON === "string" && r2.fields.JSON.length > 95e3)
      r2.fields.JSON = r2.fields.JSON.slice(0, 95e3);
  }
  // Sinds 01-10-2026 in D1 (#327). Een onbekend veld geeft 422, zoals
  // Airtable dat deed; de app houdt de batch dan in zijn wachtrij.
  // Eerst de hele batch nakijken: Airtable weigerde hem als geheel, en de
  // app stuurt een geweigerde batch opnieuw. Half wegschrijven gaf dan dubbels.
  const onbekend = [...new Set(clean.flatMap((r2) => Object.keys(r2.fields).filter((k) => !D1_TABELLEN.veldlab.velden[k])))];
  if (onbekend.length) return json({ error: "invalid_field", detail: "onbekend veld: " + onbekend.slice(0, 5).join(", ") }, 422);
  const gemaakt = [];
  for (const r2 of clean) {
    try {
      gemaakt.push(await atMaak(env, "veldlab", r2.fields));
    } catch (e) {
      const m = String(e && e.message || e);
      return json({ error: /d1_onbekend_veld|d1_veld_geen_getal/.test(m) ? "invalid_field" : "d1_write_failed", detail: m.slice(0, 200), records: gemaakt }, /d1_onbekend_veld|d1_veld_geen_getal/.test(m) ? 422 : 502);
    }
  }
  return json({ records: gemaakt }, 200);
}
__name(handleVeldlab, "handleVeldlab");

// ── VERBINDPROFIELEN: de kennisbank vult zich uit echte verbindingen (#388) ──
// Per verbinding stuurt de app wat de koude poort mat (PLVerbind in
// pidlane-bt.js): protocol, ATST, groepsgrootte, adaptertype, plus merk/model
// en de fabrikantcode (WMI). Daarmee groeit per merk een beeld van wat werkt,
// gemeten in plaats van overgeschreven uit een forumlijst. Zie
// PIDLANE-VERBINDPROFIEL.md §5.7.
//
// PERSOONSGEGEVENS. Alleen het pseudoniem van de VIN (16 hex, uit
// _vlVinPseudoniem) — nooit de VIN zelf, nooit het kenteken, nooit een naam of
// e-mailadres. Elk veld wordt hieronder op vorm gekeurd; vrije tekst is
// alleen merk/model/brandstof, ingekort. De toestemmingstekst noemt dit sinds
// 03-10-2026 (AKKOORD_TEKST_SINDS).
//
// Het schema maakt zichzelf aan, zoals app_config; schema.sql draagt dezelfde
// regel zodat hij ook daar terug te lezen is.
var VERBIND_SCHEMA = "CREATE TABLE IF NOT EXISTS verbindprofielen (id INTEGER PRIMARY KEY AUTOINCREMENT, ontvangen TEXT NOT NULL, vin_pseudo TEXT, wmi TEXT, merk TEXT, model TEXT, jaar TEXT, brandstof TEXT, adapter TEXT, protocol TEXT, bits INTEGER, st_hex TEXT, st_ms INTEGER, traagst_ms INTEGER, st_bron TEXT, groep INTEGER, groep_plafond INTEGER, pids_ondersteund INTEGER, reads_per_sec REAL)";
var _verbindSchemaKlaar = false;

// Puur, zie test-verbindprofiel.js. Keurt één record; null = weigeren.
function verbindRecordSchoon(b) {
  if (!b || typeof b !== "object") return null;
  // Een @ hoort niet in een merk- of modelnaam: dan is het een e-mailadres
  // dat ergens in vehicleInfo terechtkwam, en dat gaat hier niet door.
  const tekst = (v, max) => (typeof v === "string" && v.indexOf("@") === -1 ? v.replace(/[\u0000-\u001f]/g, "").slice(0, max) : "");
  const geheel = (v, min, max) => (typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null);
  const vorm = (v, re) => (typeof v === "string" && re.test(v) ? v : null);
  const r = {
    vin_pseudo: vorm(b.vin_pseudo, /^[0-9a-f]{16}$/),
    wmi: vorm(b.wmi, /^[A-HJ-NPR-Z0-9]{3}$/),
    merk: tekst(b.merk, 40), model: tekst(b.model, 60),
    jaar: vorm(b.jaar, /^(19|20)\d\d$/), brandstof: tekst(b.brandstof, 20),
    adapter: vorm(b.adapter, /^(spp|ble|serial|webbt|\?)$/),
    protocol: vorm(b.protocol, /^A?[0-9A-C]$/),
    bits: [0, 11, 29].includes(b.bits) ? b.bits : null,
    st_hex: vorm(b.st_hex, /^[0-9A-F]{2}$/),
    st_ms: geheel(b.st_ms, 4, 1020), traagst_ms: geheel(b.traagst_ms, 0, 60000),
    st_bron: vorm(b.st_bron, /^(gemeten|geheugen|standaard|bijgestuurd|handmatig)$/),
    groep: geheel(b.groep, 1, 6), groep_plafond: geheel(b.groep_plafond, 1, 6),
    pids_ondersteund: geheel(b.pids_ondersteund, 0, 1000),
    reads_per_sec: typeof b.reads_per_sec === "number" && isFinite(b.reads_per_sec) && b.reads_per_sec >= 0 && b.reads_per_sec < 1000 ? b.reads_per_sec : null
  };
  // Zonder protocol en ATST is er niets gemeten: dan is het geen profiel.
  if (!r.protocol || !r.st_hex) return null;
  return r;
}
__name(verbindRecordSchoon, "verbindRecordSchoon");

async function handleVerbindProfiel(request, env) {
  if (!await appTokenOk(request, env)) return json({ error: "unauthorized" }, 401);
  if (!env.LOGDB) return json({ error: "no_logdb" }, 500);
  let b;
  try { b = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  const r = verbindRecordSchoon(b);
  if (!r) return json({ error: "invalid_record" }, 422);
  try {
    if (!_verbindSchemaKlaar) { await env.LOGDB.prepare(VERBIND_SCHEMA).run(); _verbindSchemaKlaar = true; }
    const kol = Object.keys(r);
    await env.LOGDB.prepare(
      "INSERT INTO verbindprofielen (ontvangen, " + kol.join(", ") + ") VALUES (?, " + kol.map(() => "?").join(", ") + ")"
    ).bind(new Date().toISOString(), ...kol.map((k) => r[k])).run();
  } catch (e) {
    return json({ error: "d1_write_failed", detail: String(e && e.message || e).slice(0, 200) }, 502);
  }
  return json({ ok: true }, 200);
}
__name(handleVerbindProfiel, "handleVerbindProfiel");
// ═════════════════════════════════════════════════════════════════
//  HET RITVERSLAG EN DE RITVRAGEN (06-12-2026)
// ──────────────────────────────────────────────────────────────────
//  Vervangt de meetopdrachten, de meetcoach, de campagne en de second
//  opinion. Die vroegen de bestuurder tíjdens de rit iets te doen, en een
//  uitkomst telde alleen als alle voorwaarden tegelijk klopten: tien keer
//  dezelfde proef gereden leverde tien keer niets op.
//
//  Nu: de app van de beheerder stuurt elke rit als één verslag
//  (public/pidlane-ritverslag.js). Hier gaat het ruwe verslag gzip'd naar R2
//  (ritten/<id>.json.gz), en komt er in D1 één rij in `ritverslag` en per
//  ritvraag één rij in `rit_antwoord`. De vragen (RITVRAGEN) zijn gewone
//  functies op het verslag: test-ritvragen.js voedt ze in node.
//
//  ÉÉN RIT, ÉÉN RIJ. De app stuurt elke vijf minuten het hele verslag
//  opnieuw; INSERT OR REPLACE op het rit-id en een R2-put op dezelfde sleutel
//  maken van een herhaling geen tweede rit. De antwoorden van die rit worden
//  eerst gewist en dan opnieuw gezet: het laatste verslag wint.
//
//  OPSLAG EN LIMIETEN. D1 krijgt per verslag drie of vier schrijfacties,
//  ongeacht hoe lang de rit was; de reeksen staan alleen in R2. Na
//  RIT_RUW_DAGEN gaat het ruwe verslag uit R2 weg (de nachtronde);
//  samenvatting en antwoorden blijven staan, want die zijn klein en zijn het
//  bewijs bij een issue.
// ══════════════════════════════════════════════════════════════════
var RIT_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS ritverslag (id TEXT PRIMARY KEY, start TEXT NOT NULL, eind TEXT, duur_s INTEGER, ontvangen TEXT NOT NULL, merk TEXT, model TEXT, bouwjaar TEXT, versie TEXT, adapter TEXT, vin TEXT, bytes INTEGER, punten INTEGER, samenvatting TEXT, r2 TEXT, ruw_weg TEXT)",
  "CREATE INDEX IF NOT EXISTS idx_ritverslag_start ON ritverslag (start)",
  "CREATE TABLE IF NOT EXISTS rit_antwoord (id TEXT PRIMARY KEY, rit_id TEXT NOT NULL, vraag TEXT NOT NULL, issue TEXT, uitkomst TEXT NOT NULL, reden TEXT, bewijs TEXT, gezet TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_rit_antwoord_vraag ON rit_antwoord (vraag, gezet)"
];
var RIT_MAX_BYTES = 8 * 1024 * 1024;
var RIT_RUW_DAGEN = 30;
var RIT_OPRUIM_PER_RONDE = 200;
var RIT_ID = /^rit-\d{8}-\d{6}-[0-9a-f]{1,8}$/;
var RIT_UITKOMSTEN = ["beantwoord", "tegenbewijs", "niet-gezien", "beoordelen"];
var RIT_KLAAR_NA = 2;
var RIT_BEWIJS_MAX = 6000;
var _ritSchemaKlaar = false;
async function ritSchema(db) {
  if (_ritSchemaKlaar) return;
  for (const s of RIT_SCHEMA) await db.prepare(s).run();
  _ritSchemaKlaar = true;
}
__name(ritSchema, "ritSchema");

// ── Lezen uit een verslag: kleine hulpen, zodat een vraag drie regels is ──
function ritMaat(v, naam) {
  const w = v && v.maten ? v.maten[naam] : undefined;
  return typeof w === "number" && isFinite(w) ? w : null;
}
__name(ritMaat, "ritMaat");
function ritGeb(v, soort, filter) {
  return ((v && Array.isArray(v.gebeurtenissen)) ? v.gebeurtenissen : [])
    .filter((g) => g && g.soort === soort && (!filter || filter(g)));
}
__name(ritGeb, "ritGeb");
function ritRegels(v, re) {
  const uit = [];
  for (const k of ["log", "btlog"]) for (const r of ((v && Array.isArray(v[k])) ? v[k] : [])) if (r && re.test(String(r.msg || ""))) uit.push(r);
  return uit.sort((a, b) => a.t - b.t);
}
__name(ritRegels, "ritRegels");
function ritContactUit(v) {
  const n = ritGeb(v, "toestand", (g) => g.naam === "contact-uit").length;
  const m = ritMaat(v, "toestand-contact-uit-n");
  return Math.max(n, m || 0);
}
__name(ritContactUit, "ritContactUit");
// Het langste gat tussen twee snelheidsmetingen, buiten contact uit.
function ritSnelheidGat(v) {
  const s = v && v.reeks && v.reeks["010D"];
  if (!s || !Array.isArray(s.t) || s.t.length < 2) return null;
  const uit = [];
  let open = null;
  for (const g of ((v && v.gebeurtenissen) || [])) {
    if (g.soort !== "toestand") continue;
    if (g.naam === "contact-uit") open = g.t;
    else if (open !== null) { uit.push([open, g.t]); open = null; }
  }
  if (open !== null) uit.push([open, Infinity]);
  let max = 0, waar = null;
  for (let i = 1; i < s.t.length; i++) {
    const a = s.t[i - 1], b = s.t[i];
    if (uit.some(([x, y]) => a >= x - 2 && b <= y + 5)) continue;
    if (b - a > max) { max = b - a; waar = a; }
  }
  return { s: Math.round(max * 10) / 10, bij: waar };
}
__name(ritSnelheidGat, "ritSnelheidGat");

// ── DE RITVRAGEN ────────────────────────────────────────────────────
//  Eén per open rit-issue. `beoordeel(v)` geeft { uitkomst, reden, bewijs }:
//    beantwoord   de situatie kwam voor en het gedrag klopte
//    tegenbewijs  de situatie kwam voor en het gedrag klopte NIET
//    niet-gezien  de situatie kwam niet voor; `reden` zegt welke ontbrak
//    beoordelen   de situatie kwam voor, maar een mens moet kijken
//  `verzoek` alleen als de situatie een handeling vraagt die de bestuurder
//  anders niet doet. Een vraag erbij = een entry hier en een toets in
//  test-ritvragen.js. Is het issue dicht, haal de entry weg.
var RITVRAGEN = [
  {
    id: "832-herstel", issue: "832",
    titel: "Adapter valt stil met lopende motor: herstelt PidLane dat zelf?",
    nodig: "een rit waarin de adapter stilvalt (de Vgate deed dat vier keer in tien minuten)",
    beoordeel(v) {
      const keren = ritMaat(v, "adapter-stil-keren"), goed = ritMaat(v, "adapter-stil-hersteld");
      if (!keren) return { uitkomst: "niet-gezien", reden: "de adapter viel niet stil" };
      const bewijs = { keren, hersteld: goed, gebeurtenissen: ritGeb(v, "adapter-stil").slice(0, 20) };
      if (goed === keren) return { uitkomst: "beantwoord", reden: `${keren} keer stil, elke keer vanzelf hersteld`, bewijs };
      return { uitkomst: "tegenbewijs", reden: `${keren} keer stil, ${goed || 0} keer hersteld`, bewijs };
    }
  },
  {
    id: "650-gaten", issue: "650",
    titel: "Gaten in de snelheid onder 5 s (de opstart telt niet)",
    nodig: "10 minuten rijden",
    beoordeel(v) {
      const rij = ritMaat(v, "toestand-rijden-s");
      if (rij === null || rij < 600) return { uitkomst: "niet-gezien", reden: `${rij === null ? "geen" : Math.round(rij)} s gereden, nodig 600` };
      const gat = ritMaat(v, "toestand-gat-s");
      const reeks = ritSnelheidGat(v);
      const bewijs = { rijdenS: rij, toeschouwerGatS: gat, reeksGat: reeks };
      if (gat === null) return { uitkomst: "niet-gezien", reden: "de toeschouwer gaf geen gatmeting", bewijs };
      if (gat < 5) return { uitkomst: "beantwoord", reden: `langste gat ${gat} s na ${Math.round(rij / 60)} min rijden`, bewijs };
      return { uitkomst: "tegenbewijs", reden: `gat van ${gat} s` + (reeks && reeks.bij !== null ? ` (in de reeks ${reeks.s} s vanaf t=${reeks.bij} s)` : ""), bewijs };
    }
  },
  {
    id: "667-tank", issue: "667",
    titel: "Tankvraag na contact uit/aan: hoogstens één Nee, en hij leert ervan",
    nodig: "twee keer contact uit en weer aan",
    beoordeel(v) {
      const tank = ritGeb(v, "tank");
      const nee = tank.filter((g) => g.wat === "nee").length;
      const gesteld = tank.filter((g) => g.wat === "gesteld").length;
      const uit = ritContactUit(v);
      const bewijs = { contactUit: uit, tank: tank.slice(0, 20) };
      if (nee >= 2) return { uitkomst: "tegenbewijs", reden: `${nee} keer Nee op de tankvraag in één rit — hij leert niet`, bewijs };
      if (uit < 2 && !tank.length) return { uitkomst: "niet-gezien", reden: `${uit} keer contact uit, nodig 2`, bewijs };
      if (uit < 2) return { uitkomst: "niet-gezien", reden: `${uit} keer contact uit (nodig 2); wel ${tank.length} tankgebeurtenis(sen)`, bewijs };
      return { uitkomst: "beantwoord", reden: `${uit} keer contact uit: ${gesteld} vraag, ${nee} Nee, ${tank.filter((g) => g.wat === "geen-vraag").length} sprong zonder vraag`, bewijs };
    }
  },
  {
    id: "648-kaart", issue: "648",
    titel: "Volledige kaart op een echte bus: duur, en geen STOPPED of herverbinding",
    nodig: "stilstaan met contact aan terwijl een expert \"Volledig in kaart\" vraagt",
    verzoek: "Sta stil met het contact aan en laat een tweede toestel als expert meekijken en \"🗺 Volledig in kaart\" vragen. Tik Gedaan zodra de kaart klaar is.",
    beoordeel(v) {
      const klaar = ritRegels(v, /Volledige kaart (klaar|afgebroken)/);
      if (!klaar.length) return { uitkomst: "niet-gezien", reden: "geen volledige kaart deze rit" };
      const k = klaar[klaar.length - 1];
      const begin = (ritRegels(v, /Volledige kaart gestart/).pop() || { t: k.t - 600 }).t;
      const storing = ritRegels(v, /STOPPED|herverbind|verbinding verbroken/i).filter((r) => r.t >= begin && r.t <= k.t);
      const bewijs = { regel: k.msg, storing: storing.slice(0, 10).map((r) => r.msg) };
      if (/afgebroken/.test(k.msg)) return { uitkomst: "tegenbewijs", reden: "de kaart werd afgebroken", bewijs };
      if (storing.length) return { uitkomst: "tegenbewijs", reden: `${storing.length} keer STOPPED of herverbinding tijdens de kaart`, bewijs };
      return { uitkomst: "beantwoord", reden: k.msg.slice(0, 200), bewijs };
    }
  },
  {
    id: "800-letop", issue: "800",
    titel: "Let op kijkt vanzelf mee: geen loze melding in een gewone rit",
    nodig: "10 minuten rijden zonder Let op zelf aan te zetten",
    beoordeel(v) {
      const rij = ritMaat(v, "toestand-rijden-s");
      if (!ritGeb(v, "letop", (g) => g.wat === "begint" && g.vanzelf).length) return { uitkomst: "niet-gezien", reden: "Let op begon deze rit niet vanzelf" };
      const meld = ritGeb(v, "letop", (g) => g.wat === "melding" && g.vanzelf);
      const bewijs = { rijdenS: rij, meldingen: meld.slice(0, 20) };
      if (meld.length) return { uitkomst: "beoordelen", reden: `${meld.length} melding(en): ${meld.slice(0, 5).map((g) => g.code).join(", ")} — klopt dat bij deze auto?`, bewijs };
      if (rij === null || rij < 600) return { uitkomst: "niet-gezien", reden: `${rij === null ? "geen" : Math.round(rij)} s gereden, nodig 600`, bewijs };
      return { uitkomst: "beantwoord", reden: `${Math.round(rij / 60)} min gereden, geen melding`, bewijs };
    }
  },
  {
    id: "682-standen", issue: "682",
    titel: "Standen uit OBDb: klopt het woord bij 0/1, en gaat een stand om?",
    nodig: "deur, rem en schakelen met de standen in beeld",
    verzoek: "Zet via Grondig een paar standen in beeld (deur, rem, versnelling). Open en sluit de deur, trap de rem in en schakel. Tik Gedaan als je dat gedaan hebt.",
    beoordeel(v) {
      const gedaan = ritGeb(v, "verzoek", (g) => g.vraag === "682-standen" && g.antwoord === "gedaan").length;
      const om = {};
      for (const pid of Object.keys((v && v.reeks) || {})) {
        const w = v.reeks[pid].v || [];
        if (w.length < 2 || !w.every((x) => x === 0 || x === 1)) continue;
        let n = 0;
        for (let i = 1; i < w.length; i++) if (w[i] !== w[i - 1]) n++;
        if (n) om[pid] = n;
      }
      const bewijs = { omgezet: om };
      if (!gedaan && !Object.keys(om).length) return { uitkomst: "niet-gezien", reden: "geen stand die omging, en het verzoek is niet gedaan" };
      return { uitkomst: "beoordelen", reden: `${Object.keys(om).length} stand(en) gingen om` + (gedaan ? " na het verzoek" : "") + " — klopt het woord? (zie bewijs)", bewijs };
    }
  },
  {
    id: "627-opstart", issue: "627",
    titel: "Opstart: verbindt zonder vraag, zoekt zelf als de motor nog niet loopt",
    nodig: "de app openen met de motor uit en dan starten",
    beoordeel(v) {
      const r = ritRegels(v, /^Opstart:/);
      if (!r.length) return { uitkomst: "niet-gezien", reden: "geen opstartregel in deze rit" };
      return { uitkomst: "beoordelen", reden: `${r.length} opstartregel(s) — verbond hij zonder vraag?`, bewijs: { regels: r.slice(0, 12).map((x) => `${x.t} s ${x.msg}`) } };
    }
  },
  {
    id: "534-onderzoek", issue: "534",
    titel: "Snelle scan van het onderzoek op een echte ECU (freeze frame, bank 2, trimkaart, scanduur)",
    nodig: "met een warme motor: Er is iets mis → Ik merk niets bijzonders",
    verzoek: "Start met een warme motor een onderzoek: Er is iets mis → Ik merk niets bijzonders. Tik Gedaan als het rapport er staat.",
    beoordeel(v) {
      const n = ritMaat(v, "onderzoek-scans");
      if (!n) return { uitkomst: "niet-gezien", reden: "geen snelle scan deze rit" };
      const bewijs = {};
      for (const k of ["onderzoek-scan-ms", "onderzoek-ff", "onderzoek-ff-trim", "onderzoek-bank2", "onderzoek-bankverschil",
        "onderzoek-kaart-stationair-n", "onderzoek-kaart-deel-n", "onderzoek-kaart-afwijking"]) bewijs[k] = ritMaat(v, k);
      return { uitkomst: "beoordelen", reden: `${n} scan(s), duur ${bewijs["onderzoek-scan-ms"]} ms, trimmonsters ${bewijs["onderzoek-kaart-stationair-n"]}/${bewijs["onderzoek-kaart-deel-n"]}`, bewijs };
    }
  }
];

/* Alle vragen op één verslag. Een vraag die gooit is geen fout van de rit:
   die wordt `beoordelen` met de fout erbij, zodat hij niet stil wegvalt. */
function ritBeoordeel(v) {
  return RITVRAGEN.map((q) => {
    let a;
    try { a = q.beoordeel(v) || {}; }
    catch (e) { a = { uitkomst: "beoordelen", reden: "de vraag gooide: " + String(e && e.message || e).slice(0, 200) }; }
    const uitkomst = RIT_UITKOMSTEN.indexOf(a.uitkomst) >= 0 ? a.uitkomst : "beoordelen";
    let bewijs = a.bewijs === undefined ? null : JSON.stringify(a.bewijs);
    if (bewijs && bewijs.length > RIT_BEWIJS_MAX) bewijs = JSON.stringify({ afgekapt: true, begin: bewijs.slice(0, RIT_BEWIJS_MAX - 100) });
    return { vraag: q.id, issue: q.issue, uitkomst, reden: String(a.reden || "").slice(0, 500), bewijs };
  });
}
__name(ritBeoordeel, "ritBeoordeel");

/* De stand van één vraag over alle ritten, nieuwste eerst.
     klaar        RIT_KLAAR_NA keer beantwoord, en sindsdien geen tegenbewijs
     tegenbewijs  de laatste rit die iets zag, zag het probleem
     beoordelen   er ligt bewijs dat een mens moet lezen
     open         nog niet genoeg gezien */
function ritStand(antwoorden) {
  const a = antwoorden || [];
  const gezien = a.filter((x) => x.uitkomst !== "niet-gezien");
  const laatste = gezien[0] || null;
  const beantwoord = a.filter((x) => x.uitkomst === "beantwoord").length;
  const tegen = a.filter((x) => x.uitkomst === "tegenbewijs").length;
  let stand = "open";
  if (laatste && laatste.uitkomst === "tegenbewijs") stand = "tegenbewijs";
  else if (beantwoord >= RIT_KLAAR_NA && (!laatste || laatste.uitkomst === "beantwoord")) stand = "klaar";
  else if (laatste && laatste.uitkomst === "beoordelen") stand = "beoordelen";
  const nietGezien = a.filter((x) => x.uitkomst === "niet-gezien")[0];
  return { stand, ritten: a.length, beantwoord, tegenbewijs: tegen, laatste, nogNodig: stand === "open" && nietGezien ? nietGezien.reden : "" };
}
__name(ritStand, "ritStand");

function ritSamenvatting(v) {
  const geb = (v && v.gebeurtenissen) || [];
  return {
    rijdenS: ritMaat(v, "toestand-rijden-s"), stilS: ritMaat(v, "toestand-stil-s"), contactUit: ritContactUit(v),
    gebeurtenissen: geb.length, log: ((v && v.log) || []).length, btlog: ((v && v.btlog) || []).length,
    pids: Object.keys((v && v.reeks) || {}).length, afgekapt: !!(v && v.afgekapt), maten: Object.keys((v && v.maten) || {}).length
  };
}
__name(ritSamenvatting, "ritSamenvatting");

async function ritBeheerder(request, env) {
  if (adminOnly(request, env)) return true;
  const s = await auth(request, env);
  return !!(s && String(s.r || "").toLowerCase() === "admin");
}
__name(ritBeheerder, "ritBeheerder");

async function ritGunzip(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(s).text();
}
__name(ritGunzip, "ritGunzip");
async function ritGzip(tekst) {
  const s = new Blob([tekst]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
__name(ritGzip, "ritGzip");

// ── POST /rit/verslag (de app van de beheerder) ──
async function handleRitVerslag(request, env) {
  const s = await auth(request, env);
  if (!s) return json({ ok: false, error: "unauthorized" }, 401);
  if (String(s.r || "").toLowerCase() !== "admin") return json({ ok: false, error: "Alleen de beheerder stuurt ritverslagen." }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  if (!env.FILES) return json({ ok: false, error: "no_r2_binding" }, 500);
  const id = String(request.headers.get("X-Rit-Id") || "");
  if (!RIT_ID.test(id)) return json({ ok: false, error: "Ongeldig rit-id." }, 400);
  const ruw = new Uint8Array(await request.arrayBuffer());
  if (!ruw.length) return json({ ok: false, error: "Leeg verslag." }, 400);
  if (ruw.length > RIT_MAX_BYTES) return json({ ok: false, error: `Het verslag is ${ruw.length} bytes; hoogstens ${RIT_MAX_BYTES}.` }, 413);
  const gz = request.headers.get("X-Rit-Gzip") === "1";
  let v;
  try { v = JSON.parse(gz ? await ritGunzip(ruw) : new TextDecoder().decode(ruw)); }
  catch (e) { return json({ ok: false, error: "Het verslag is geen leesbare (gzip-)JSON.", detail: String(e && e.message || e).slice(0, 200) }, 400); }
  if (!v || v.id !== id) return json({ ok: false, error: "Het rit-id in het verslag klopt niet met de kop." }, 400);
  const start = String(v.start || ""), m = v.meta || {};
  if (!/^\d{4}-\d\d-\d\dT/.test(start)) return json({ ok: false, error: "Het verslag heeft geen starttijd." }, 400);
  const sleutel = `ritten/${id}.json.gz`;
  try {
    await env.FILES.put(sleutel, gz ? ruw : await ritGzip(new TextDecoder().decode(ruw)), { httpMetadata: { contentType: "application/json", contentEncoding: "gzip" } });
    await ritSchema(env.LOGDB);
    const nu = new Date().toISOString();
    const antw = ritBeoordeel(v);
    const db = env.LOGDB;
    await db.batch([
      db.prepare("INSERT OR REPLACE INTO ritverslag (id, start, eind, duur_s, ontvangen, merk, model, bouwjaar, versie, adapter, vin, bytes, punten, samenvatting, r2, ruw_weg) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)")
        .bind(id, start, String(v.eind || "") || null, Math.round(Number(v.duurS)) || 0, nu, String(m.merk || "").slice(0, 60), String(m.model || "").slice(0, 80),
          String(m.bouwjaar || "").slice(0, 10), String(m.versie || "").slice(0, 40), String(m.adapter || "").slice(0, 80), String(m.vin || "").slice(0, 40),
          ruw.length, Math.round(Number(v.punten)) || 0, JSON.stringify(ritSamenvatting(v)), sleutel),
      db.prepare("DELETE FROM rit_antwoord WHERE rit_id = ?").bind(id),
      ...antw.map((a) => db.prepare("INSERT INTO rit_antwoord (id, rit_id, vraag, issue, uitkomst, reden, bewijs, gezet) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id + "|" + a.vraag, id, a.vraag, a.issue, a.uitkomst, a.reden, a.bewijs, nu))
    ]);
    return json({ ok: true, id, antwoorden: antw.filter((a) => a.uitkomst !== "niet-gezien").length });
  } catch (e) {
    return json({ ok: false, error: "rit_opslaan_mislukt", detail: String(e && e.message || e).slice(0, 300) }, 502);
  }
}
__name(handleRitVerslag, "handleRitVerslag");

// ── GET /rit/vragen  (beheerpagina en app; ?verzoeken=1 voor de app, ?rit=<id> voor één rit) ──
async function handleRitVragen(request, env) {
  if (!await ritBeheerder(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  const sp = new URL(request.url).searchParams;
  const db = env.LOGDB;
  try {
    await ritSchema(db);
    const rit = String(sp.get("rit") || "");
    if (rit) {
      if (!RIT_ID.test(rit)) return json({ ok: false, error: "Ongeldig rit-id." }, 400);
      const r = await db.prepare("SELECT * FROM ritverslag WHERE id = ?").bind(rit).first();
      const a = await db.prepare("SELECT vraag, issue, uitkomst, reden, bewijs FROM rit_antwoord WHERE rit_id = ? ORDER BY vraag").bind(rit).all();
      return json({ ok: true, rit: r || null, antwoorden: (a && a.results) || [] });
    }
    const a = await db.prepare("SELECT a.rit_id, a.vraag, a.uitkomst, a.reden, a.gezet, r.start FROM rit_antwoord a JOIN ritverslag r ON r.id = a.rit_id ORDER BY r.start DESC LIMIT 2000").all();
    const per = {};
    for (const x of ((a && a.results) || [])) (per[x.vraag] = per[x.vraag] || []).push(x);
    const vragen = RITVRAGEN.map((q) => Object.assign({ id: q.id, issue: q.issue, titel: q.titel, nodig: q.nodig, verzoek: q.verzoek || "" }, ritStand(per[q.id])));
    if (sp.get("verzoeken") === "1")
      return json({ ok: true, verzoeken: vragen.filter((q) => q.verzoek && (q.stand === "open" || q.stand === "tegenbewijs")).map((q) => ({ vraag: q.id, issue: q.issue, tekst: q.verzoek })) });
    const r = await db.prepare("SELECT id, start, duur_s, merk, model, versie, bytes, punten, samenvatting, ruw_weg FROM ritverslag ORDER BY start DESC LIMIT 30").all();
    return json({ ok: true, vragen, ritten: (r && r.results) || [], klaarNa: RIT_KLAAR_NA, ruwDagen: RIT_RUW_DAGEN });
  } catch (e) {
    return json({ ok: false, error: "rit_lezen_mislukt", detail: String(e && e.message || e).slice(0, 300) }, 502);
  }
}
__name(handleRitVragen, "handleRitVragen");

// ── GET /rit/ruw?id=<id>  (het hele verslag, zolang het in R2 staat) ──
async function handleRitRuw(request, env) {
  if (!await ritBeheerder(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.FILES) return json({ ok: false, error: "no_r2_binding" }, 500);
  const id = String(new URL(request.url).searchParams.get("id") || "");
  if (!RIT_ID.test(id)) return json({ ok: false, error: "Ongeldig rit-id." }, 400);
  const obj = await env.FILES.get(`ritten/${id}.json.gz`);
  if (!obj) return json({ ok: false, error: `Het ruwe verslag staat niet (meer) in R2 — na ${RIT_RUW_DAGEN} dagen gaat het weg.` }, 404);
  return new Response(obj.body, { headers: { ...CORS, "Content-Type": "application/json", "Content-Encoding": "gzip" } });
}
__name(handleRitRuw, "handleRitRuw");

/* De nachtronde: ruwe verslagen ouder dan RIT_RUW_DAGEN uit R2. De rij in D1
   blijft, met ruw_weg gezet; de antwoorden blijven ook. Niet stil: wat er
   gebeurde komt in de Worker-log. */
async function ritOpruimen(env, nu) {
  if (!env || !env.LOGDB || !env.FILES) return { weg: 0 };
  await ritSchema(env.LOGDB);
  const grens = new Date((nu || Date.now()) - RIT_RUW_DAGEN * 864e5).toISOString();
  const r = await env.LOGDB.prepare("SELECT id, r2 FROM ritverslag WHERE ruw_weg IS NULL AND start < ? ORDER BY start LIMIT ?").bind(grens, RIT_OPRUIM_PER_RONDE).all();
  const rijen = (r && r.results) || [];
  if (!rijen.length) return { weg: 0 };
  await env.FILES.delete(rijen.map((x) => x.r2 || `ritten/${x.id}.json.gz`));
  const op = new Date(nu || Date.now()).toISOString();
  await env.LOGDB.batch(rijen.map((x) => env.LOGDB.prepare("UPDATE ritverslag SET ruw_weg = ? WHERE id = ?").bind(op, x.id)));
  return { weg: rijen.length };
}
__name(ritOpruimen, "ritOpruimen");
// ── EINDE RITVERSLAG ──
async function handleReferentie(request, env) {
  if (!await appTokenOk(request, env)) return json({ error: "unauthorized" }, 401);
  if (!env.LOGDB) return json({ error: "no_logdb" }, 500);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const records = Array.isArray(payload.records) ? payload.records.slice(0, 10) : [];
  if (!records.length) return json({ error: "no_records" }, 400);
  const clean = [];
  for (const r2 of records) {
    const f = r2 && typeof r2.fields === "object" && r2.fields ? r2.fields : null;
    if (!f || typeof f.RefID !== "string" || !f.RefID.trim()) continue;
    if (typeof f.JSON === "string" && f.JSON.length > 95e3) f.JSON = f.JSON.slice(0, 95e3);
    clean.push({ fields: f });
  }
  if (!clean.length) return json({ error: "no_valid_records", hint: "RefID ontbreekt" }, 400);
  // Bijwerken op RefID, of aanmaken: wat Airtable `performUpsert` deed. In
  // D1 sinds 01-10-2026 (#327); RefID heeft daar een UNIQUE-index.
  // Eerst de hele batch nakijken: Airtable weigerde hem als geheel, en de
  // app stuurt een geweigerde batch opnieuw. Half wegschrijven gaf dan dubbels.
  const onbekend = [...new Set(clean.flatMap((r2) => Object.keys(r2.fields).filter((k) => !D1_TABELLEN.referentie.velden[k])))];
  if (onbekend.length) return json({ error: "invalid_field", detail: "onbekend veld: " + onbekend.slice(0, 5).join(", ") }, 422);
  const gemaakt = [];
  for (const r2 of clean) {
    try {
      gemaakt.push(await atUpsert(env, "referentie", "RefID", r2.fields));
    } catch (e) {
      const m = String(e && e.message || e);
      return json({ error: /d1_onbekend_veld|d1_veld_geen_getal/.test(m) ? "invalid_field" : "d1_write_failed", detail: m.slice(0, 200), records: gemaakt }, /d1_onbekend_veld|d1_veld_geen_getal/.test(m) ? 422 : 502);
    }
  }
  return json({ records: gemaakt }, 200);
}
__name(handleReferentie, "handleReferentie");
var PROXY_ALLOWED_HOSTS = ["opendata.rdw.nl", "vpic.nhtsa.dot.gov", "opendata.cbs.nl"];
async function handleProxy(request, env) {
  if (!await appTokenOk(request, env)) return json({ error: "unauthorized" }, 401);
  const url = new URL(request.url);
  const target = url.searchParams.get("url") || "";
  if (!target) return json({ error: "missing_url" }, 400);
  let t;
  try {
    t = new URL(target);
  } catch {
    return json({ error: "bad_url" }, 400);
  }
  if (t.protocol !== "https:" || !PROXY_ALLOWED_HOSTS.includes(t.hostname)) {
    return json({ error: "host_not_allowed", host: t.hostname }, 403);
  }
  const r = await fetch(t.toString(), { headers: { Accept: "application/json" } });
  const text = await r.text();
  return new Response(text, {
    status: r.status,
    headers: {
      "Content-Type": r.headers.get("Content-Type") || "application/json",
      // Een storing (RDW 530, 20-11-2026) niet vijf minuten vasthouden: dan
      // ziet de klant hem nog als het RDW allang terug is.
      "Cache-Control": r.ok ? "public, max-age=300" : "no-store",
      // RDW-data verandert zelden
      ...CORS
    }
  });
}
__name(handleProxy, "handleProxy");
// ── /v1/dienst — staan de diensten erachter? (20-11-2026) ───────────
// Op 20-11 gaf het RDW 530 en zag de klant bij het kenteken alleen een
// foutcode: dan lijkt de app kapot. De app vraagt dit elke vijf minuten op de
// achtergrond en zegt het in gewone taal (pidlane-dienst.js). Openbaar en
// zonder sessie: de vraag "ligt het aan mij of aan hen" moet ook vóór het
// inloggen kunnen. Een minuut in het geheugen van de isolate, zodat duizend
// telefoons het RDW geen duizend keer vragen. Geen kenteken, niets van de
// klant: een vaste vraag naar één rij.
var DIENST_CACHE_MS = 6e4;
var DIENST_RDW_URL = "https://opendata.rdw.nl/resource/m9d7-ebf2.json?$limit=1&$select=kenteken";
var DIENST_AI_URL = "https://status.claude.com/api/v2/summary.json";
var _dienstStand = null;
// Puur: één uitslag van bronHaal() naar goed | traag | storing.
function dienstRdw(h) {
  if (!h || !h.http) return { status: "storing", detail: (h && h.fout) || "geen antwoord" };
  if (h.http >= 500) return { status: "storing", detail: "code " + h.http };
  if (h.http === 429) return { status: "traag", detail: "overbelast (429)" };
  if (h.http !== 200 || !Array.isArray(bronJson(h.tekst))) return { status: "storing", detail: "onverwacht antwoord (" + h.http + ")" };
  return h.ms > BRON_TRAAG_MS ? { status: "traag", detail: Math.round(h.ms / 100) / 10 + " s" } : { status: "goed", detail: "" };
}
__name(dienstRdw, "dienstRdw");
// De statuspagina van Anthropic (summary.json). De app hangt alleen aan de
// component "Claude API": staat die niet op operational, of loopt er een
// incident dat hem raakt, dan zegt de app dat. Een storing bij claude.ai of
// Claude Code is niet die van ons. Is de pagina zelf weg, dan weten we het
// niet — en dat is geen alarm.
// 26-11-2026: de component heet sinds kort "Claude API (api.anthropic.com)".
// Een exacte naam vond hem niet meer, de app viel terug op de algemene
// indicator en meldde dagenlang een verstoring die bij claude.ai lag. Daarom
// matcht de naam op het begin, en is een leesbare lijst zonder API-component
// "onbekend" in plaats van de algemene indicator: die gaat vooral over
// claude.ai. Alleen zonder componentenlijst telt de indicator nog.
function dienstAi(h) {
  const j = h && h.http === 200 ? bronJson(h.tekst) : undefined;
  const heeftLijst = !!(j && Array.isArray(j.components) && j.components.length);
  const comps = heeftLijst ? j.components : [];
  const isApi = (c) => !!(c && typeof c.name === "string" && /^Claude API\b/.test(c.name));
  const api = comps.find(isApi);
  if (heeftLijst && !api) return { status: "onbekend", detail: "component Claude API niet gevonden op de statuspagina" };
  if (api) {
    const incident = (Array.isArray(j.incidents) ? j.incidents : []).find((i) => i && Array.isArray(i.components) && i.components.some(isApi));
    const tekst = String(incident && incident.name || "").slice(0, 120);
    const st = api.status;
    if (st === "partial_outage" || st === "major_outage") return { status: "storing", detail: tekst || st };
    if (st === "degraded_performance" || st === "under_maintenance") return { status: "verstoord", detail: tekst || st };
    if (incident) return { status: "verstoord", detail: tekst };
    if (st === "operational") return { status: "goed", detail: "" };
  }
  const ind = j && j.status && j.status.indicator;
  const tekst = j && j.status && String(j.status.description || "").slice(0, 120);
  if (ind === "none") return { status: "goed", detail: "" };
  if (ind === "minor" || ind === "maintenance") return { status: "verstoord", detail: tekst || ind };
  if (ind === "major" || ind === "critical") return { status: "storing", detail: tekst || ind };
  return { status: "onbekend", detail: "statuspagina niet te lezen" };
}
__name(dienstAi, "dienstAi");
async function handleDienst() {
  if (!_dienstStand || Date.now() - _dienstStand.ms > DIENST_CACHE_MS) {
    const [rdw, ai] = await Promise.all([bronHaal(DIENST_RDW_URL), bronHaal(DIENST_AI_URL)]);
    _dienstStand = { ms: Date.now(), uit: { ok: true, t: new Date().toISOString(), diensten: { rdw: dienstRdw(rdw), ai: dienstAi(ai) } } };
  }
  return json(_dienstStand.uit, 200, { "Cache-Control": "public, max-age=60" });
}
__name(handleDienst, "handleDienst");
// ── Het weer voor de winterkaart (#556, 20-10-2026) ──────────────────
// De app is sinds 21-08-2026 locatievrij (test-geen-gps.js): geen GPS, geen
// postcode. De klant kiest een plaats uit deze lijst — de dichtstbijzijnde,
// niet zijn adres — en de app stuurt alleen het id. De coördinaten staan
// hier en nergens anders; de vraag aan Open-Meteo gaat van de Worker uit,
// zodat het IP-adres van de klant daar niet aankomt. Niets wordt bewaard
// behalve het weer zelf, een uur in de randcache per plaats.
// Zelfde ids en namen als PLAATSEN in public/pidlane-weer.js; test-weer.js
// vergelijkt de twee.
var WEER_PLAATSEN = {
  alkmaar: ["Alkmaar", 52.6, 4.7], almere: ["Almere", 52.4, 5.2], amersfoort: ["Amersfoort", 52.2, 5.4],
  amsterdam: ["Amsterdam", 52.4, 4.9], apeldoorn: ["Apeldoorn", 52.2, 6], arnhem: ["Arnhem", 52, 5.9],
  assen: ["Assen", 53, 6.6], breda: ["Breda", 51.6, 4.8], denbosch: ["’s-Hertogenbosch", 51.7, 5.3],
  denhaag: ["Den Haag", 52.1, 4.3], denhelder: ["Den Helder", 52.9, 4.8], deventer: ["Deventer", 52.3, 6.2],
  dordrecht: ["Dordrecht", 51.8, 4.7], drachten: ["Drachten", 53.1, 6.1], eindhoven: ["Eindhoven", 51.4, 5.5],
  emmen: ["Emmen", 52.8, 6.9], enschede: ["Enschede", 52.2, 6.9], goes: ["Goes", 51.5, 3.9],
  groningen: ["Groningen", 53.2, 6.6], haarlem: ["Haarlem", 52.4, 4.6], harderwijk: ["Harderwijk", 52.3, 5.6],
  heerlen: ["Heerlen", 50.9, 6], hoorn: ["Hoorn", 52.6, 5.1], leeuwarden: ["Leeuwarden", 53.2, 5.8],
  leiden: ["Leiden", 52.2, 4.5], lelystad: ["Lelystad", 52.5, 5.5], maastricht: ["Maastricht", 50.9, 5.7],
  middelburg: ["Middelburg", 51.5, 3.6], nijmegen: ["Nijmegen", 51.8, 5.9], roermond: ["Roermond", 51.2, 6],
  rotterdam: ["Rotterdam", 51.9, 4.5], tilburg: ["Tilburg", 51.6, 5.1], utrecht: ["Utrecht", 52.1, 5.1],
  venlo: ["Venlo", 51.4, 6.2], zwolle: ["Zwolle", 52.5, 6.1],
  aarlen: ["Aarlen", 49.7, 5.8], antwerpen: ["Antwerpen", 51.2, 4.4], brugge: ["Brugge", 51.2, 3.2],
  brussel: ["Brussel", 50.8, 4.4], gent: ["Gent", 51.1, 3.7], hasselt: ["Hasselt", 50.9, 5.3],
  leuven: ["Leuven", 50.9, 4.7], luik: ["Luik", 50.6, 5.6], namen: ["Namen", 50.5, 4.9]
};
var WEER_CACHE_S = 3600;
// Wat de app van een dag nodig heeft, en niets meer: laagste en hoogste
// temperatuur, neerslag en sneeuw. Getallen buiten wat kan worden null.
function weerDagen(d) {
  const dl = d && d.daily || {};
  const t = Array.isArray(dl.time) ? dl.time : [];
  const getal = (l, i, min, max) => {
    const x = Array.isArray(l) ? Number(l[i]) : NaN;
    return isFinite(x) && x >= min && x <= max ? Math.round(x * 10) / 10 : null;
  };
  return t.slice(0, 4).map((datum, i) => ({
    datum: String(datum).slice(0, 10),
    min: getal(dl.temperature_2m_min, i, -60, 60),
    max: getal(dl.temperature_2m_max, i, -60, 60),
    neerslag: getal(dl.precipitation_sum, i, 0, 500),
    sneeuw: getal(dl.snowfall_sum, i, 0, 500)
  })).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.datum));
}
__name(weerDagen, "weerDagen");
async function handleWeer(request, env, ctx) {
  if (!await appTokenOk(request, env)) return json({ error: "unauthorized" }, 401);
  const id = new URL(request.url).searchParams.get("plaats") || "";
  const p = Object.prototype.hasOwnProperty.call(WEER_PLAATSEN, id) ? WEER_PLAATSEN[id] : null;
  if (!p) return json({ error: "onbekende_plaats" }, 400);
  const bron = "https://api.open-meteo.com/v1/forecast?latitude=" + p[1] + "&longitude=" + p[2] +
    "&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,snowfall_sum&forecast_days=4&timezone=Europe%2FAmsterdam";
  // De sleutel is de plaats, nooit iets van de klant.
  const sleutel = new Request("https://weer.pidlane.intern/" + id);
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  if (cache) {
    try { const hit = await cache.match(sleutel); if (hit) return hit; }
    catch (e) { console.error("[weer] cache onleesbaar — opnieuw opgehaald", e && e.message || e); }
  }
  let d;
  try {
    const r = await fetch(bron, { headers: { Accept: "application/json" } });
    if (!r.ok) return json({ error: "weer_niet_beschikbaar", status: r.status }, 502);
    d = await r.json();
  } catch (e) {
    return json({ error: "weer_niet_beschikbaar", detail: String(e && e.message || e).slice(0, 120) }, 502);
  }
  const dagen = weerDagen(d);
  if (!dagen.length) return json({ error: "weer_onleesbaar" }, 502);
  const resp = new Response(JSON.stringify({ plaats: id, naam: p[0], dagen, bron: "Open-Meteo", op: (/* @__PURE__ */ new Date()).toISOString() }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=" + WEER_CACHE_S, ...CORS }
  });
  if (cache) {
    const opslaan = cache.put(sleutel, resp.clone()).catch((e) => console.error("[weer] niet in de cache gezet", e && e.message || e));
    if (ctx && ctx.waitUntil) ctx.waitUntil(opslaan);
  }
  return resp;
}
__name(handleWeer, "handleWeer");
// ── AppConfig in D1 (#327, 01-10-2026) ──────────────────────────────
// Stond in de Airtable-base Config, en elke opstart van de app was een call
// in een werkruimte met een plafond van 1.000 per maand: de randcache van
// 60 s ving alleen opstarts die vlak na elkaar kwamen. Nu staat de tabel in
// D1, naast de logregels en Mijn voertuigen.
//
// OVERZETTEN GEBEURT EEN KEER, VANZELF. Is `appconfig` nog niet in
// d1_overzet genoteerd, dan leest de Worker de Airtable-tabel één keer en
// zet elke rij erin met INSERT OR IGNORE: een waarde die intussen via beheer
// in D1 kwam, wint. Mislukt Airtable, dan wordt er niets genoteerd en
// probeert de volgende aanvraag het opnieuw; de app krijgt dan {} en draait
// op zijn standaardwaarden, zoals vroeger bij een Airtable-storing.
//
// WAAROM `waarde` JSON IS. Beheer stuurt strings, maar wat er al in Airtable
// stond kan een getal of vinkje zijn. Als tekst opgeslagen zou "true" niet
// meer hetzelfde zijn als true, en de app leest beide. JSON geeft precies
// terug wat erin ging.
//
// Na de overzet leest de Worker de Airtable-tabel niet meer. Wie daar nog
// iets wijzigt, ziet dat dus niet in de app: wijzigen doe je in beheer.
var CONFIG_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS app_config (sleutel TEXT PRIMARY KEY, waarde TEXT NOT NULL, omschrijving TEXT, bijgewerkt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS d1_overzet (naam TEXT PRIMARY KEY, op TEXT NOT NULL, aantal INTEGER NOT NULL)"
];
var _configSchemaKlaar = false;
async function configKlaar(env) {
  const db = env.LOGDB;
  if (!_configSchemaKlaar) {
    for (const st of CONFIG_SCHEMA) await db.prepare(st).run();
    _configSchemaKlaar = true;
  }
  if (await db.prepare("SELECT 1 AS j FROM d1_overzet WHERE naam = 'appconfig'").first()) return db;
  if (!env.AIRTABLE_TOKEN) return db;
  const base = resolveBase(env, "AIRTABLE_CONFIG_BASE");
  const table = cfg(env, "AIRTABLE_CONFIG_TABLE");
  const rijen = [];
  let offset = "";
  do {
    const url = `https://api.airtable.com/v0/${base}/${encodeURIComponent(table)}?pageSize=100` +
      (offset ? `&offset=${encodeURIComponent(offset)}` : "");
    const r = await fetch(url, { headers: { Authorization: `Bearer ${env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error("airtable_config_" + r.status);
    const d = await r.json();
    for (const rec of d.records || []) {
      const f = rec.fields || {};
      if (f.Key) rijen.push([String(f.Key), JSON.stringify(f.Value ?? ""), f.Description == null ? null : String(f.Description)]);
    }
    offset = d.offset || "";
  } while (offset);
  const nu = new Date().toISOString();
  await db.batch([
    ...rijen.map((x) => db.prepare(
      "INSERT OR IGNORE INTO app_config (sleutel, waarde, omschrijving, bijgewerkt) VALUES (?, ?, ?, ?)"
    ).bind(x[0], x[1], x[2], nu)),
    db.prepare("INSERT OR IGNORE INTO d1_overzet (naam, op, aantal) VALUES ('appconfig', ?, ?)").bind(nu, rijen.length)
  ]);
  try { console.log(`[config] ${rijen.length} sleutels uit Airtable overgezet naar D1`); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
  return db;
}
__name(configKlaar, "configKlaar");
async function handleConfigGet(request, env, ctx) {
  if (!await auth(request, env)) return json({ error: "unauthorized" }, 401);
  if (!env.LOGDB) {
    try { console.error("[config] geen LOGDB-binding: de app draait op zijn standaardwaarden"); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    return json({}, 200);
  }
  let rijen;
  try {
    const db = await configKlaar(env);
    rijen = (await db.prepare("SELECT sleutel, waarde FROM app_config").all()).results || [];
  } catch (e) {
    try { console.error("[config] niet te lezen :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    return json({}, 200);
  }
  const out = {};
  for (const x of rijen) {
    try { out[x.sleutel] = JSON.parse(x.waarde); }
    catch (e) { out[x.sleutel] = x.waarde; try { console.error(`[config] ${x.sleutel}: waarde is geen JSON, als tekst doorgegeven`); } catch (_) { /* stil: melden mag de stroom nooit breken */ } }
  }
  return json(out, 200);
}
__name(handleConfigGet, "handleConfigGet");
async function handleConfigPost(request, env, ctx) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rlCfg = await adminWriteLimited(env, ip);
  if (rlCfg.limited) return rateLimitResponse(rlCfg);
  const adminTok = request.headers.get("X-Admin-Token") || "";
  if (!env.ADMIN_TOKEN || !safeEqual(adminTok, env.ADMIN_TOKEN)) return json({ error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ error: "no_logdb" }, 500);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (!items.length) return json({ error: "no_items" }, 400);
  const ALLOWED_KEYS = /^[a-z0-9_]{1,60}$/i;
  for (const it of items) {
    if (!it.Key || !ALLOWED_KEYS.test(it.Key)) return json({ error: "invalid_key", key: it.Key }, 400);
    if (typeof it.Value === "string" && it.Value.length > 5e3) return json({ error: "value_too_long", key: it.Key }, 400);
  }
  let db;
  try {
    // Eerst overzetten: anders zet een latere overzet de oude Airtable-rijen
    // náást deze sleutels, en dan staat er weer iets dat niemand koos.
    db = await configKlaar(env);
  } catch (e) {
    return json({ error: "overzet_mislukt", detail: String(e && e.message || e).slice(0, 200) }, 502);
  }
  const nu = new Date().toISOString();
  await db.batch(items.map((it) => db.prepare(
    "INSERT INTO app_config (sleutel, waarde, omschrijving, bijgewerkt) VALUES (?, ?, ?, ?) " +
    "ON CONFLICT(sleutel) DO UPDATE SET waarde = excluded.waarde, " +
    "omschrijving = COALESCE(excluded.omschrijving, app_config.omschrijving), bijgewerkt = excluded.bijgewerkt"
  ).bind(it.Key, JSON.stringify(it.Value ?? ""), it.Description === void 0 ? null : String(it.Description), nu)));
  return json({ ok: true, results: [{ op: "d1", ok: true, status: 200, aantal: items.length }] }, 200);
}
__name(handleConfigPost, "handleConfigPost");

// ── De rest van Airtable in D1 (#327, 01-10-2026) ────────────────────
// Na AppConfig de overige tabellen: Users, Klanten, TokenCodes, TokenLog en
// het veldlab. Eén laag voor allemaal, zodat de logica eromheen blijft wat
// hij was: een record heeft hier dezelfde vorm als bij Airtable,
// `{ id, createdTime, fields }`, met dezelfde veldnamen en dezelfde rec-id's.
//
// ELKE TABEL ZET ZICHZELF EEN KEER OVER, zoals AppConfig: bij de eerste
// aanroep leest de Worker de Airtable-tabel helemaal (met paginering), zet
// alles erin met INSERT OR IGNORE en noteert het in d1_overzet. Mislukt dat,
// dan wordt er niets genoteerd en probeert de volgende aanroep het opnieuw.
// Daarna komt Airtable er voor die tabel niet meer aan te pas; wat iemand
// daar nog met de hand wijzigt, ziet de app niet.
//
// DE VELDEN STAAN HIER EEN KEER. Een veld dat niet in de lijst staat wordt
// geweigerd (zoals Airtable een onbekend veld weigert) en bij de overzet
// overgeslagen en gemeld: "Salt (ongebruikt)" in Klanten is zo'n veld, met
// opzet. De kolomnamen zijn de Airtable-veldnamen, zodat de adminbrowser en
// beheer.html dezelfde namen blijven zien.
//
//   t = tekst · n = getal · b = vinkje (0/1, terug als true/false)
//   j = lijst als JSON (meerkeuzevelden, zoals Akkoorden)
//
// EEN VINKJE KOMT TERUG ALS true OF false. Airtable gaf een uitgevinkt veld
// helemaal niet terug, waardoor `f.Active === false` nooit waar kon zijn: een
// gebruiker uitzetten deed niets. Na de overzet staat een uitgevinkt veld als
// NULL (er was niets), en pas een expliciete false maakt hem false.
var D1_TABELLEN = {
  gebruikers: {
    d1: "gebruikers", base: "AIRTABLE_CONFIG_BASE", tabel: "AIRTABLE_USERS_TABLE",
    velden: { User: "t", PassHash: "t", Role: "t", Label: "t", Active: "b" },
    indexen: ['CREATE INDEX IF NOT EXISTS idx_gebruikers_user ON gebruikers (LOWER("User"))']
  },
  klanten: {
    d1: "klanten", base: "AIRTABLE_CONFIG_BASE", tabel: "AIRTABLE_KLANTEN_TABLE",
    velden: {
      Email: "t", PassHash: "t", Saldo: "n", TotaalGekocht: "n", Naam: "t", Status: "t",
      ResetToken: "t", ResetVerloopt: "t", Aangemaakt: "t", LaatsteLogin: "t", Opmerking: "t",
      Akkoorden: "j", Audit: "t", AkkoordOp: "t", StartTegoedGegeven: "b", VerwijderdOp: "t",
      Ontwikkelaar: "b", TegoedUit: "b", SchoneStart: "b"
    },
    // Kolommen die er na de overzet bij kwamen. CREATE TABLE IF NOT EXISTS
    // voegt op een bestaande tabel niets toe; d1Tabel() zet ze er met ALTER bij.
    later: ["SchoneStart"],
    indexen: [
      'CREATE INDEX IF NOT EXISTS idx_klanten_email ON klanten (LOWER("Email"))',
      'CREATE INDEX IF NOT EXISTS idx_klanten_status ON klanten ("Status")'
    ]
  },
  codes: {
    d1: "tegoedcodes", base: "AIRTABLE_CONFIG_BASE", tabel: "AIRTABLE_CODES_TABLE",
    velden: {
      Code: "t", Credits: "n", Gebruikt: "b", GebruiktOp: "t", GebruiktDoor: "t", Batch: "t",
      Waarde: "n", Aangemaakt: "t", Vervalt: "t", Opmerking: "t"
    },
    indexen: ['CREATE INDEX IF NOT EXISTS idx_tegoedcodes_code ON tegoedcodes ("Code")']
  },
  kasboek: {
    d1: "kasboek", base: "AIRTABLE_CONFIG_BASE", tabel: "AIRTABLE_TOKENLOG_TABLE",
    velden: {
      Moment: "t", Klant: "t", Soort: "t", Credits: "n", SaldoNa: "n", TokensIn: "n",
      TokensUit: "n", Model: "t", Details: "t"
    },
    indexen: ['CREATE INDEX IF NOT EXISTS idx_kasboek_moment ON kasboek ("Moment")']
  },
  veldlab: {
    d1: "veldlab_sessies", base: "AIRTABLE_VL_BASE", tabel: "AIRTABLE_VL_TABLE",
    velden: {
      SessieID: "t", Datum: "t", Type: "t", Tester: "t", Device: "t", Merk: "t", Model: "t",
      Jaar: "t", Cell: "t", Verdict: "t", PidsOk: "n", PidsFail: "n", AvgMs: "n", DTC: "t",
      JSON: "t", Quality: "t", QualityReden: "t", Supported: "n", PidsMissing: "n",
      PidsUnsupported: "n", PidsImplausible: "n"
    },
    indexen: ['CREATE INDEX IF NOT EXISTS idx_veldlab_sessieid ON veldlab_sessies ("SessieID")']
  },
  referentie: {
    d1: "referentie", base: "AIRTABLE_VL_BASE", tabel: "AIRTABLE_REF_TABLE",
    velden: {
      RefID: "t", Merk: "t", Model: "t", Jaar: "t", CALID: "t", Bevestigingen: "n",
      PidsVerwacht: "n", Bijgewerkt: "t", JSON: "t"
    },
    indexen: ['CREATE UNIQUE INDEX IF NOT EXISTS idx_referentie_refid ON referentie ("RefID")']
  }
};
var D1_SOORT = { t: "TEXT", n: "REAL", b: "INTEGER", j: "TEXT" };
function d1TabelSchema(def) {
  const kol = Object.keys(def.velden).map((v) => `"${v}" ${D1_SOORT[def.velden[v]]}`);
  return [
    `CREATE TABLE IF NOT EXISTS ${def.d1} (id TEXT PRIMARY KEY, rij_gemaakt TEXT NOT NULL, ${kol.join(", ")})`,
    ...(def.indexen || [])
  ];
}
__name(d1TabelSchema, "d1TabelSchema");
var D1_SCHEMA = Object.keys(D1_TABELLEN).flatMap((k) => d1TabelSchema(D1_TABELLEN[k]));

function d1Naar(soort, v, veld) {
  if (v === undefined || v === null) return null;
  if (soort === "t") return v === "" ? null : String(v);
  if (soort === "n") {
    if (v === "") return null;
    const g = Number(v);
    if (!Number.isFinite(g)) throw new Error(`d1_veld_geen_getal_${veld}`);
    return g;
  }
  if (soort === "b") return v === true || v === 1 || v === "true" || v === "1" ? 1 : 0;
  if (soort === "j") return JSON.stringify(Array.isArray(v) ? v : [v]);
  throw new Error(`d1_onbekende_soort_${soort}`);
}
__name(d1Naar, "d1Naar");
function d1Uit(soort, v) {
  if (v === null || v === undefined) return undefined;
  if (soort === "n") return Number(v);
  if (soort === "b") return v === 1 || v === true;
  if (soort === "j") {
    try { return JSON.parse(v); }
    catch (e) { try { console.error("[d1] lijstveld is geen JSON, als tekst doorgegeven"); } catch (_) { /* stil: melden mag de stroom nooit breken */ } return v; }
  }
  return String(v);
}
__name(d1Uit, "d1Uit");
function d1Record(def, rij) {
  if (!rij) return null;
  const fields = {};
  for (const v of Object.keys(def.velden)) {
    const w = d1Uit(def.velden[v], rij[v]);
    if (w !== undefined) fields[v] = w;
  }
  return { id: String(rij.id), createdTime: rij.rij_gemaakt || "", fields };
}
__name(d1Record, "d1Record");
function d1Veld(def, veld) {
  if (!Object.prototype.hasOwnProperty.call(def.velden, veld)) throw new Error(`d1_onbekend_veld_${def.d1}_${veld}`);
  return `"${veld}"`;
}
__name(d1Veld, "d1Veld");
function d1NieuwId() {
  const t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const b = crypto.getRandomValues(new Uint8Array(14));
  let s = "rec";
  for (const x of b) s += t[x % t.length];
  return s;
}
__name(d1NieuwId, "d1NieuwId");

async function d1Overzet(env, db, sleutel, def) {
  const base = resolveBase(env, def.base);
  const table = cfg(env, def.tabel);
  const recs = [];
  let offset = "";
  do {
    const url = `https://api.airtable.com/v0/${base}/${encodeURIComponent(table)}?pageSize=100` +
      (offset ? `&offset=${encodeURIComponent(offset)}` : "");
    const r = await fetch(url, { headers: { Authorization: `Bearer ${env.AIRTABLE_TOKEN}` } });
    if (!r.ok) throw new Error(`airtable_overzet_${sleutel}_${r.status}`);
    const d = await r.json();
    for (const rec of d.records || []) recs.push(rec);
    offset = d.offset || "";
  } while (offset);
  const velden = Object.keys(def.velden);
  const overgeslagen = new Set();
  const stmts = recs.map((rec) => {
    const f = rec.fields || {};
    for (const k of Object.keys(f)) if (!def.velden[k]) overgeslagen.add(k);
    return db.prepare(
      `INSERT OR IGNORE INTO ${def.d1} (id, rij_gemaakt, ${velden.map((v) => `"${v}"`).join(", ")}) ` +
      `VALUES (?, ?, ${velden.map(() => "?").join(", ")})`
    ).bind(String(rec.id), rec.createdTime || new Date().toISOString(), ...velden.map((v) => d1Naar(def.velden[v], f[v], v)));
  });
  stmts.push(db.prepare("INSERT OR IGNORE INTO d1_overzet (naam, op, aantal) VALUES (?, ?, ?)")
    .bind(sleutel, new Date().toISOString(), recs.length));
  // In stukken: een veldlabsessie draagt tot 95 KB JSON, en één batch met
  // alles erin wordt voor D1 te groot. De notitie staat in het laatste stuk;
  // gaat er halverwege iets mis, dan doet de volgende aanroep het opnieuw en
  // slaat INSERT OR IGNORE over wat er al stond.
  for (let i = 0; i < stmts.length; i += 25) await db.batch(stmts.slice(i, i + 25));
  try {
    console.log(`[d1] ${sleutel}: ${recs.length} records uit Airtable overgezet` +
      (overgeslagen.size ? `, velden overgeslagen: ${[...overgeslagen].join(", ")}` : ""));
  } catch (_) { /* stil: melden mag de stroom nooit breken */ }
}
__name(d1Overzet, "d1Overzet");

var _d1TabelKlaar = new Set();
async function d1Tabel(env, sleutel) {
  const def = D1_TABELLEN[sleutel];
  if (!def) throw new Error("d1_onbekende_tabel_" + sleutel);
  const db = env && env.LOGDB;
  if (!db) throw new Error("d1_geen_logdb");
  if (!_d1TabelKlaar.has(sleutel)) {
    for (const st of [...CONFIG_SCHEMA, ...d1TabelSchema(def)]) await db.prepare(st).run();
    for (const v of def.later || []) {
      try { await db.prepare(`ALTER TABLE ${def.d1} ADD COLUMN "${v}" ${D1_SOORT[def.velden[v]]}`).run(); }
      catch (e) { if (!/duplicate column/i.test(String(e && e.message || e))) throw e; }
    }
    const al = await db.prepare("SELECT 1 AS j FROM d1_overzet WHERE naam = ?").bind(sleutel).first();
    if (!al && env.AIRTABLE_TOKEN) await d1Overzet(env, db, sleutel, def);
    _d1TabelKlaar.add(sleutel);
  }
  return { db, def };
}
__name(d1Tabel, "d1Tabel");

// De bewerkingen. Elk geeft een record in Airtable-vorm terug (of een lijst
// daarvan), en elk gooit bij een onbekend veld: liever een fout dan een
// waarde die stil verdwijnt.
async function atAlle(env, sleutel, o = {}) {
  const { db, def } = await d1Tabel(env, sleutel);
  const r = await db.prepare(
    `SELECT * FROM ${def.d1}${o.waar ? " WHERE " + o.waar : ""}${o.orde ? " ORDER BY " + o.orde : ""}` +
    (o.limiet ? ` LIMIT ${Math.max(1, Math.floor(o.limiet))}` : "")
  ).bind(...(o.waarden || [])).all();
  return ((r && r.results) || []).map((x) => d1Record(def, x));
}
__name(atAlle, "atAlle");
async function atZoek(env, sleutel, veld, waarde, o = {}) {
  const { db, def } = await d1Tabel(env, sleutel);
  const kol = d1Veld(def, veld);
  const rij = await db.prepare(
    `SELECT * FROM ${def.d1} WHERE ${o.lower ? `LOWER(${kol}) = LOWER(?)` : `${kol} = ?`} ORDER BY rij_gemaakt, id LIMIT 1`
  ).bind(waarde).first();
  return d1Record(def, rij);
}
__name(atZoek, "atZoek");
async function atHaal(env, sleutel, id) {
  const { db, def } = await d1Tabel(env, sleutel);
  return d1Record(def, await db.prepare(`SELECT * FROM ${def.d1} WHERE id = ?`).bind(String(id)).first());
}
__name(atHaal, "atHaal");
async function atPatch(env, sleutel, id, fields) {
  const { db, def } = await d1Tabel(env, sleutel);
  const namen = Object.keys(fields || {});
  if (namen.length) {
    const zet = namen.map((v) => `${d1Veld(def, v)} = ?`).join(", ");
    const r = await db.prepare(`UPDATE ${def.d1} SET ${zet} WHERE id = ?`)
      .bind(...namen.map((v) => d1Naar(def.velden[v], fields[v], v)), String(id)).run();
    if (!r || !r.meta || !r.meta.changes) throw new Error(`d1_niet_gevonden_${def.d1}_${id}`);
  }
  // Nieuw wachtwoord, andere rol of uitgezet: niet wachten tot de cache verloopt.
  if (sleutel === "gebruikers" || "PassHash" in (fields || {})) _sessieStand.clear();
  return atHaal(env, sleutel, id);
}
__name(atPatch, "atPatch");
async function atMaak(env, sleutel, fields) {
  const { db, def } = await d1Tabel(env, sleutel);
  const namen = Object.keys(fields || {});
  namen.forEach((v) => d1Veld(def, v));
  const id = d1NieuwId();
  await db.prepare(
    `INSERT INTO ${def.d1} (id, rij_gemaakt${namen.map((v) => `, "${v}"`).join("")}) VALUES (?, ?${namen.map(() => ", ?").join("")})`
  ).bind(id, new Date().toISOString(), ...namen.map((v) => d1Naar(def.velden[v], fields[v], v))).run();
  return atHaal(env, sleutel, id);
}
__name(atMaak, "atMaak");
async function atWis(env, sleutel, id) {
  const { db, def } = await d1Tabel(env, sleutel);
  const r = await db.prepare(`DELETE FROM ${def.d1} WHERE id = ?`).bind(String(id)).run();
  _sessieStand.clear();   // een gewist account verliest zijn sessie meteen
  return !!(r && r.meta && r.meta.changes);
}
__name(atWis, "atWis");
// Bijwerken op een sleutelveld, of aanmaken als hij er niet is: wat Airtable
// `performUpsert` noemde. Alleen voor velden met een UNIQUE-index.
async function atUpsert(env, sleutel, opVeld, fields) {
  const bestaand = await atZoek(env, sleutel, opVeld, fields[opVeld]);
  if (bestaand) return atPatch(env, sleutel, bestaand.id, fields);
  return atMaak(env, sleutel, fields);
}
__name(atUpsert, "atUpsert");
function adminOnly(request, env) {
  const t = request.headers.get("X-Admin-Token") || "";
  return !!(env.ADMIN_TOKEN && t && safeEqual(t, env.ADMIN_TOKEN));
}
__name(adminOnly, "adminOnly");
async function handleUsersGet(request, env) {
  if (!adminOnly(request, env)) return json({ error: "forbidden" }, 403);
  let recs;
  try {
    recs = await atAlle(env, "gebruikers");
  } catch (e) {
    return json({ error: "d1_list_failed", detail: String(e && e.message || e).slice(0, 300) }, 502);
  }
  const users = recs.map((rec) => {
    const f = rec.fields || {};
    return {
      id: rec.id,
      user: f.User || "",
      role: f.Role || "user",
      label: f.Label || f.User || "",
      active: f.Active !== false,
      hasPass: !!(f.PassHash && String(f.PassHash).trim())
    };
  }).filter((u) => u.user);
  let locked = [];
  try {
    const s = JSON.parse(env.USERS_JSON || "{}");
    locked = Object.keys(s).map((k) => ({
      user: k,
      role: s[k].role || "user",
      label: s[k].label || k,
      locked: true
    }));
  } catch (_) {
    /* stil: USERS_JSON leeg of kapot — locked blijft leeg, geen secret-gebruikers in de lijst */
  }
  return json({ users, locked }, 200);
}
__name(handleUsersGet, "handleUsersGet");
async function handleUsersPost(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rlUsr = await adminWriteLimited(env, ip);
  if (rlUsr.limited) return rateLimitResponse(rlUsr);
  if (!adminOnly(request, env)) return json({ error: "forbidden" }, 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const action = String(body.action || "save");
  const user = String(body.user || "").trim();
  if (!user) return json({ error: "no_user" }, 400);
  if (!/^[A-Za-z0-9 ._-]{2,40}$/.test(user)) return json({ error: "invalid_user" }, 400);
  try {
    const s = JSON.parse(env.USERS_JSON || "{}");
    if (Object.keys(s).some((k) => k.toLowerCase() === user.toLowerCase()))
      return json({ error: "locked_user", hint: "Deze naam staat in USERS_JSON en wordt daar beheerd." }, 409);
  } catch (_) {
    /* stil: USERS_JSON leeg of kapot — dan is er niets om de naam tegen te controleren */
  }
  let hit;
  try {
    hit = (await atAlle(env, "gebruikers")).find(
      (rec) => String(rec.fields?.User || "").trim().toLowerCase() === user.toLowerCase()
    );
  } catch (e) {
    return json({ error: "d1_list_failed", detail: String(e && e.message || e).slice(0, 300) }, 502);
  }
  if (action === "delete") {
    if (!hit) return json({ error: "not_found" }, 404);
    try {
      await atWis(env, "gebruikers", hit.id);
    } catch (e) {
      return json({ error: "d1_delete_failed", detail: String(e && e.message || e).slice(0, 300) }, 502);
    }
    return json({ ok: true, deleted: user }, 200);
  }
  const pass = String(body.pass || "");
  const role = ["admin", "user", "demo"].includes(String(body.role)) ? String(body.role) : "user";
  if (!hit && !pass) return json({ error: "pass_required", hint: "Nieuwe gebruiker heeft een wachtwoord nodig." }, 400);
  if (pass && pass.length < 8) return json({ error: "pass_too_short", hint: "Minimaal 8 tekens." }, 400);
  const fields = {
    User: user,
    Role: role,
    Label: String(body.label || user).trim(),
    Active: body.active !== false
  };
  if (pass) fields.PassHash = await hashPassword(pass, env);
  try {
    if (hit) await atPatch(env, "gebruikers", hit.id, fields);
    else await atMaak(env, "gebruikers", fields);
  } catch (e) {
    return json({ error: "d1_write_failed", detail: String(e && e.message || e).slice(0, 300) }, 502);
  }
  return json({ ok: true, user, created: !hit, passChanged: !!pass }, 200);
}
__name(handleUsersPost, "handleUsersPost");
function sessionStub(env, sid) {
  const id = env.REMOTE_SESSION.idFromName(sid);
  return env.REMOTE_SESSION.get(id);
}
__name(sessionStub, "sessionStub");
async function makeJoinToken(env, sid, sessionRole, exp) {
  const payload = b64url(_enc.encode(JSON.stringify({ sid, sr: sessionRole, exp })));
  const sig = await hmacSign(env.SESSION_SECRET, payload);
  return `${payload}.${sig}`;
}
__name(makeJoinToken, "makeJoinToken");
async function verifyJoinToken(env, token) {
  try {
    if (!env.SESSION_SECRET) return null;
    const [payload, sig] = String(token || "").split(".");
    if (!payload || !sig) return null;
    if (!safeEqual(sig, await hmacSign(env.SESSION_SECRET, payload))) return null;
    const p = JSON.parse(b64urlToString(payload));
    if (!p.sid || !p.exp || Math.floor(Date.now() / 1e3) >= p.exp) return null;
    return p;
  } catch (_) {
    return null;
  }
}
__name(verifyJoinToken, "verifyJoinToken");
async function handleSessionCreate(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (session.r === "demo") return json({ error: "forbidden_role", hint: "demo mag geen sessie delen" }, 403);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding", hint: "REMOTE_SESSION binding ontbreekt" }, 500);
  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    /* stil: kapotte of ontbrekende JSON-body — body blijft {}, de velden hieronder valideren toch elk apart */
  }
  const nowS = Math.floor(Date.now() / 1e3);
  const ttlM = Math.min(Math.max(Number(body.ttlMin) || 120, 5), 480);
  const exp = nowS + ttlM * 60;
  let sid = "", created = false;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    sid = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const r = await sessionStub(env, sid).fetch("https://do/create", {
      method: "POST",
      body: JSON.stringify({
        sid,
        owner: session.u,
        ownerLabel: session.l || session.u,
        exp,
        vehicle: body.vehicle || null
      })
    });
    if (r.ok) created = true;
    else if (r.status !== 409) return json({ error: "session_create_failed", status: r.status }, 502);
  }
  if (!created) return json({ error: "session_create_failed", hint: "sid-botsingen" }, 502);
  // #646: de vaste experts van deze klant. Na het aanmaken, zodat een
  // haperende D1 het delen zelf niet tegenhoudt.
  const vast = await vasteExpertsVoorSessie(env, session);
  if (vast.length) {
    try {
      await sessionStub(env, sid).fetch("https://do/vast", { method: "POST", body: JSON.stringify({ vast }) });
    } catch (e) {
      console.error("[sessie] vaste experts niet aan de sessie gegeven :: " + String(e && e.message || e));
    }
  }
  const joinToken = await makeJoinToken(env, sid, "expert", exp);
  const localToken = await makeJoinToken(env, sid, "local", exp);
  return json({ ok: true, sessionId: sid, sessionRole: "local", joinToken, localToken, exp }, 200);
}
__name(handleSessionCreate, "handleSessionCreate");
async function handleSessionTelemetry(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const sid = String(body.sessionId || "").trim();
  if (!sid) return json({ error: "no_session_id" }, 400);
  const stub = sessionStub(env, sid);
  const r = await stub.fetch("https://do/telemetry", {
    method: "POST",
    body: JSON.stringify({ by: session.u, data: body.data })
  });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handleSessionTelemetry, "handleSessionTelemetry");
async function handleSessionState(request, env) {
  const url = new URL(request.url);
  const sid = String(url.searchParams.get("id") || "").trim();
  if (!sid) return json({ error: "no_session_id" }, 400);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  const session = await auth(request, env);
  const jt = request.headers.get("X-Join-Token") || url.searchParams.get("jt") || "";
  let viaJt = false;
  if (jt) {
    const p = await verifyJoinToken(env, jt);
    viaJt = !!(p && p.sid === sid);
  }
  if (!session && !viaJt) return json({ error: "unauthorized" }, 401);
  const stub = sessionStub(env, sid);
  const since = url.searchParams.get("since") || "0";
  const doUrl = new URL("https://do/state");
  doUrl.searchParams.set("since", since);
  if (viaJt) doUrl.searchParams.set("via", "jt");
  else {
    doUrl.searchParams.set("u", session.u);
    doUrl.searchParams.set("r", session.r);
  }
  const r = await stub.fetch(doUrl.toString());
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handleSessionState, "handleSessionState");
async function handleSessionConnect(request, env) {
  if (request.headers.get("Upgrade") !== "websocket")
    return json({ error: "expected_websocket" }, 426);
  const url = new URL(request.url);
  const sid = String(url.searchParams.get("id") || "").trim();
  const jt = url.searchParams.get("jt") || request.headers.get("X-Join-Token") || "";
  if (!sid) return json({ error: "no_session_id" }, 400);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  // Alleen met de sleutel van déze sessie. Tot 24-12-2026 was ingelogd zijn en
  // het sessie-id kennen genoeg voor de rol "owner", ook na het verlopen van de
  // sleutel. De app stuurt altijd een sleutel mee (pidlane-remote.js).
  const p = await verifyJoinToken(env, jt);
  if (!p || p.sid !== sid) return json({ error: "unauthorized" }, 401);
  const role = p.sr || "expert";
  const stub = sessionStub(env, sid);
  const doUrl = new URL("https://do/connect");
  doUrl.searchParams.set("role", role);
  return stub.fetch(new Request(doUrl, request));
}
__name(handleSessionConnect, "handleSessionConnect");
async function handleSessionClose(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const sid = String(body.sessionId || "").trim();
  if (!sid) return json({ error: "no_session_id" }, 400);
  const r = await sessionStub(env, sid).fetch("https://do/close", {
    method: "POST",
    body: JSON.stringify({ u: session.u, r: session.r })
  });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handleSessionClose, "handleSessionClose");
function pairStub(env, pairId) {
  const id = env.REMOTE_SESSION.idFromName("pair:" + pairId);
  return env.REMOTE_SESSION.get(id);
}
__name(pairStub, "pairStub");
function randHex(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(randHex, "randHex");
async function handlePairCreate(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (session.r === "demo") return json({ error: "forbidden_role" }, 403);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  const pairId = randHex(5);
  const claimToken = randHex(16);
  const pollToken = randHex(16);
  const exp = Math.floor(Date.now() / 1e3) + 600;
  const r = await pairStub(env, pairId).fetch("https://do/pair-create", {
    method: "POST",
    body: JSON.stringify({ claimToken, pollToken, exp, by: session.u })
  });
  if (!r.ok) return json({ error: "pair_create_failed", status: r.status }, 502);
  return json({ ok: true, pairId, claimToken, pollToken, exp }, 200);
}
__name(handlePairCreate, "handlePairCreate");
async function handlePairClaim(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const pairId = String(body.pairId || "").trim();
  if (!/^[0-9a-f]{10}$/.test(pairId)) return json({ error: "bad_pair_id" }, 400);
  const r = await pairStub(env, pairId).fetch("https://do/pair-claim", {
    method: "POST",
    body: JSON.stringify({
      claimToken: String(body.claimToken || ""),
      sessionId: String(body.sessionId || "").slice(0, 20),
      joinToken: String(body.joinToken || "").slice(0, 600),
      by: session.u
    })
  });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handlePairClaim, "handlePairClaim");
async function handlePairPoll(request, env) {
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  const url = new URL(request.url);
  const pairId = String(url.searchParams.get("id") || "").trim();
  const pt = String(url.searchParams.get("pt") || "");
  if (!/^[0-9a-f]{10}$/.test(pairId)) return json({ error: "bad_pair_id" }, 400);
  const doUrl = new URL("https://do/pair-poll");
  doUrl.searchParams.set("pt", pt);
  const r = await pairStub(env, pairId).fetch(doUrl.toString());
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handlePairPoll, "handlePairPoll");
function codeStub(env, code) {
  const id = env.REMOTE_SESSION.idFromName("code:" + code);
  return env.REMOTE_SESSION.get(id);
}
__name(codeStub, "codeStub");
// Aparte instance-naamruimte voor activatiecodes, zodat een meekijk-sessiecode
// en een activatiecode elkaar nooit in de weg kunnen zitten.
function redeemStub(env, code) {
  return env.REMOTE_SESSION.get(env.REMOTE_SESSION.idFromName("redeem:" + code));
}
__name(redeemStub, "redeemStub");

// ── Saldo-slot ────────────────────────────────────────────────────────
// Eigen instance-naamruimte per klant-e-mail, zodat het slot van de ene
// klant nooit dat van een ander raakt en nooit dat van een activatiecode.
function saldoStub(env, email) {
  return env.REMOTE_SESSION.get(env.REMOTE_SESSION.idFromName("saldo:" + String(email || "").trim().toLowerCase()));
}
__name(saldoStub, "saldoStub");

// Voert fn() uit terwijl het Saldo-slot van deze klant vast staat, en geeft
// het los in een finally — ook als fn() gooit. fn() hoort zelf een VERSE
// klantZoek() te doen zodra hij binnen is: dat is de eigenlijke
// racebeveiliging, niet het slot op zich. VIJF plekken gebruiken dit, en dat
// zijn alle plekken die Saldo schrijven: handleMessages (AI-afboeking),
// handleCreditsRedeem (activatiecode), handleKlantBevestig (proeftegoed) en
// handleAdminKlantenPost met de acties "bijboeken" en "update". Die laatste
// twee gingen er buitenom tot 02-09-2026 (#82) respectievelijk 03-09-2026
// (#93); komt er ooit een zesde schrijver bij, dan hoort hij hier ook door —
// én door tegoedLog(), want elke mutatie hoort een kasboekregel te krijgen
// (#83).
//
// Lukt het niet om het slot zelf aan te vragen (REMOTE_SESSION ontbreekt, de
// DO is onbereikbaar), dan gooit dit door in plaats van fn() zonder
// bescherming te draaien: dat zou precies de race terugbrengen die dit
// oplost. De aanroeper vangt dat af als "tegoed kon niet gecontroleerd
// worden", niet als "ga maar door".
async function metSaldoSlot(env, email, fn) {
  if (!env.REMOTE_SESSION) throw new Error("geen REMOTE_SESSION-binding — saldo kan niet veilig gemuteerd worden");
  const slot = saldoStub(env, email);
  const wie = crypto.randomUUID();
  const grendel = await slot.fetch("https://do/saldo-lock", { method: "POST", headers: { "X-Slot": wie } });
  if (!grendel.ok) return { bezet: true, result: void 0 };
  try {
    const result = await fn();
    return { bezet: false, result };
  } finally {
    try {
      await slot.fetch("https://do/saldo-unlock", { method: "POST", headers: { "X-Slot": wie } });
    } catch (_) {
      /* stil: lukt het loslaten niet, dan verloopt het slot vanzelf na 120 s (zie saldo-lock in de DO) */
    }
  }
}
__name(metSaldoSlot, "metSaldoSlot");
function randDigits(n) {
  let out = "";
  while (out.length < n) {
    const b = new Uint8Array(n);
    crypto.getRandomValues(b);
    for (let i = 0; i < b.length && out.length < n; i++) if (b[i] < 250) out += b[i] % 10;
  }
  return out;
}
__name(randDigits, "randDigits");
async function handleCodeCreate(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (session.r === "demo") return json({ error: "forbidden_role", hint: "demo mag geen sessie delen" }, 403);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    /* stil: kapotte of ontbrekende JSON-body — body blijft {}, de velden hieronder valideren toch elk apart */
  }
  const sessionId = String(body.sessionId || "").trim();
  const joinToken = String(body.joinToken || "").trim();
  if (!sessionId || !joinToken) return json({ error: "missing_session" }, 400);
  const p = await verifyJoinToken(env, joinToken);
  if (!p || p.sid !== sessionId || p.sr !== "expert") return json({ error: "bad_join_token" }, 403);
  const exp = p.exp;
  let code = "", ok = false;
  for (let i = 0; i < 5 && !ok; i++) {
    code = randDigits(10);
    const r = await codeStub(env, code).fetch("https://do/code-put", {
      method: "POST",
      body: JSON.stringify({ sessionId, joinToken, exp, by: session.u })
    });
    if (r.ok) ok = true;
    else if (r.status !== 409) return json({ error: "code_create_failed", status: r.status }, 502);
  }
  if (!ok) return json({ error: "code_create_failed", hint: "botsingen" }, 502);
  return json({ ok: true, code, exp }, 200);
}
__name(handleCodeCreate, "handleCodeCreate");
async function handleCodeResolve(request, env) {
  const session = await auth(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!env.REMOTE_SESSION) return json({ error: "no_do_binding" }, 500);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const [rlAcc, rlIp] = await Promise.all([
    rateLimit(env, "code-account", session.u || "onbekend", RL.codeAccount, true),
    rateLimit(env, "code-ip", ip, RL.codeIp, true)
  ]);
  if (rlAcc.limited) return rateLimitResponse(rlAcc);
  if (rlIp.limited) return rateLimitResponse(rlIp);
  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const code = String(body.code || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(code)) return json({ error: "bad_code" }, 400);
  const r = await codeStub(env, code).fetch("https://do/code-get");
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { "Content-Type": "application/json", ...CORS } });
}
__name(handleCodeResolve, "handleCodeResolve");
// De VIN gaat nooit ruw de telefoon uit (§7). De app stuurt sinds 17-10-2026
// alleen WMI + pseudoniem in vstate; dit is de tweede deur: een oude app-versie
// (of een gemanipuleerde local) kan nog een `veh.vin` meesturen, en die mag niet
// in de Durable Object-opslag of bij een expert belanden. Ook toegepast op een
// vstate die al in de opslag stond van vóór deze datum.
function vstateZonderVin(d) {
  if (!d || typeof d !== "object") return d;
  if (d.veh && typeof d.veh === "object" && "vin" in d.veh) {
    const veh = { ...d.veh };
    const ruw = String(veh.vin || "").toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
    delete veh.vin;
    if (!veh.wmi && ruw) veh.wmi = ruw.slice(0, 3);
    return { ...d, veh };
  }
  return d;
}
__name(vstateZonderVin, "vstateZonderVin");
// Toestemming per sessie (#645). De meekijkcode geeft "basis": meekijken,
// lezen en de snelle scan. Opname, AI-analyse (tegoed van de klant) en de
// volledige kaart vragen "volledig", en die geeft alleen de klant, met een tik.
// niveau null = een local van vóór #645 die nooit een toestemming meldde: die
// kende geen niveaus, dus daar blijft alles open zoals het was.
var VERZOEK_NIVEAU = {
  "request-pids": "basis",
  "request-dtc": "basis",
  "request-poll": "basis",
  "request-vstate": "basis",
  "request-rapport": "basis",
  "request-snelscan": "basis",
  "request-toestemming": "basis",
  "request-analyze": "volledig",
  "request-kaart": "volledig"
};
function verzoekNiveau(req) {
  if (!req || typeof req.type !== "string") return null;
  // Een opname stoppen mag altijd: dat is minder doen, en vervalt de
  // toestemming halverwege, dan moet de expert hem nog kunnen beëindigen.
  if (req.type === "request-record") return req.action === "stop" ? "basis" : "volledig";
  return VERZOEK_NIVEAU[req.type] || null;
}
__name(verzoekNiveau, "verzoekNiveau");
function verzoekToegestaan(req, niveau) {
  const nodig = verzoekNiveau(req);
  if (!nodig) return false;
  if (niveau == null) return true;
  return nodig === "basis" || niveau === "volledig";
}
__name(verzoekToegestaan, "verzoekToegestaan");
// Wat er van een toestemming overblijft als een verbinding wegvalt: zonder
// "tot ik stop met delen" terug naar basis; de klant vraagt het opnieuw.
function toestemmingNaVerbreken(t) {
  if (!t || t.niveau !== "volledig" || t.blijvend) return t;
  return { niveau: "basis", blijvend: false };
}
__name(toestemmingNaVerbreken, "toestemmingNaVerbreken");
// #646: het niveau voor één expert-socket. Een herkende vaste expert heeft
// volledig, los van wat de klant in deze sessie gaf; verder geldt de sessie.
// De meta zoals een socket hem ziet: de vaste experts zonder hun inlognaam.
function metaVoorSocket(meta) {
  if (!meta || !Array.isArray(meta.vast)) return meta;
  return { ...meta, vast: meta.vast.map((v) => ({ id: v.id, naam: v.naam })) };
}
__name(metaVoorSocket, "metaVoorSocket");
function socketNiveau(att, meta) {
  if (att && att.vast) return "volledig";
  return meta ? meta.niveau : null;
}
__name(socketNiveau, "socketNiveau");
// Is deze ondertekende sessie een vaste expert van de klant die deelt?
function vasteExpertVan(p, meta) {
  if (!isPersoneel(p) || !meta || !Array.isArray(meta.vast)) return null;
  return meta.vast.find((v) => v && v.u === p.u) || null;
}
__name(vasteExpertVan, "vasteExpertVan");
var VSTATE_MAX = 32768;
var RemoteSessionDO = class {
  static {
    __name(this, "RemoteSessionDO");
  }
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.frames = [];
    this.MAX_FRAMES = 50;
    this._meta = null;
    this.vstate = null;
    this.ctx.blockConcurrencyWhile(async () => {
      this._meta = await this.ctx.storage.get("meta") || null;
      this.frames = await this.ctx.storage.get("frames") || [];
      this.audit = await this.ctx.storage.get("audit") || [];
      this.vstate = vstateZonderVin(await this.ctx.storage.get("vstate") || null);
    });
  }
  // Gedeelde implementatie achter redeem-lock/-unlock EN saldo-lock/-unlock:
  // één instance per beschermde entiteit (zie redeemStub/saldoStub) maakt dit
  // veilig generiek te maken over de sleutel en hoe lang een slot geldig blijft.
  // `wie` is de eigenaar (24-12-2026). Zonder eigenaar gaf een verzoek dat
  // langer duurde dan staleMs bij het afronden het slot van zijn OPVOLGER vrij,
  // en kon een derde naast die opvolger naar binnen.
  async _lock(key, staleMs, wie = "") {
    const nu = Date.now();
    let gelukt = false;
    await this.ctx.blockConcurrencyWhile(async () => {
      const oud = await this.ctx.storage.get(key);
      // Een kaal getal is een slot van vóór 24-12-2026.
      const cur = Number(oud && typeof oud === "object" ? oud.t : oud) || 0;
      // Een slot ouder dan staleMs is een restant van een verzoek dat
      // halverwege is gesneuveld (Worker herstart, netwerkfout); dat mag
      // verlopen in plaats van de entiteit voorgoed op slot te zetten.
      if (cur && nu - cur < staleMs) return;
      await this.ctx.storage.put(key, { t: nu, wie });
      gelukt = true;
    });
    return gelukt;
  }
  async _unlock(key, wie = "") {
    await this.ctx.blockConcurrencyWhile(async () => {
      const cur = await this.ctx.storage.get(key);
      if (cur && typeof cur === "object" && cur.wie !== wie) return;
      await this.ctx.storage.delete(key);
    });
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") === "websocket") return this.handleConnect(request);
    const url = new URL(request.url);
    const op = url.pathname.split("/").pop();
    if (op === "rate-limit") {
      let b = {};
      try {
        b = await request.json();
      } catch (_) {
        return Response.json({ error: "bad_json" }, { status: 400 });
      }
      const limit = Math.min(Math.max(Number(b.limit) || 1, 1), 1e3);
      const windowMs = Math.min(Math.max(Number(b.windowMs) || 6e4, 1e3), 864e5);
      const now = Math.min(Math.max(Number(b.now) || Date.now(), Date.now() - 6e4), Date.now() + 6e4);
      const record = b.record !== false;
      const cutoff = now - windowMs;
      let hits = await this.ctx.storage.get("rateHits") || [];
      hits = hits.filter((x) => Number.isFinite(x) && x > cutoff);
      const limited = hits.length >= limit;
      if (!limited && record) hits.push(now);
      if (record || hits.length) {
        await this.ctx.storage.put("rateHits", hits);
        await this.ctx.storage.put("rateWindow", windowMs);
        this.ctx.storage.setAlarm(Date.now() + windowMs + 5e3);
      }
      const oldest = hits.length ? hits[0] : now;
      const resetAt = oldest + windowMs;
      return Response.json({
        limited,
        remaining: limited ? 0 : Math.max(0, limit - hits.length),
        resetAt,
        retryAfter: limited ? Math.max(1, Math.ceil((resetAt - now) / 1e3)) : 0
      });
    }
    if (op === "pair-create") {
      const b = await request.json();
      await this.ctx.storage.put("pair", {
        claimToken: b.claimToken,
        pollToken: b.pollToken,
        exp: b.exp,
        by: b.by,
        status: "waiting"
      });
      return Response.json({ ok: true });
    }
    if (op === "pair-claim") {
      const b = await request.json();
      const p = await this.ctx.storage.get("pair");
      if (!p) return Response.json({ error: "no_pairing" }, { status: 404 });
      if (Math.floor(Date.now() / 1e3) >= p.exp) return Response.json({ error: "expired" }, { status: 410 });
      if (p.status !== "waiting") return Response.json({ error: "already_claimed" }, { status: 409 });
      if (!safeEqual(b.claimToken, p.claimToken)) return Response.json({ error: "bad_claim_token" }, { status: 403 });
      if (!b.sessionId || !b.joinToken) return Response.json({ error: "missing_session" }, { status: 400 });
      p.status = "ready";
      p.sessionId = b.sessionId;
      p.joinToken = b.joinToken;
      p.claimedBy = b.by;
      await this.ctx.storage.put("pair", p);
      return Response.json({ ok: true });
    }
    if (op === "pair-poll") {
      const p = await this.ctx.storage.get("pair");
      if (!p) return Response.json({ error: "no_pairing" }, { status: 404 });
      if (!safeEqual(url.searchParams.get("pt") || "", p.pollToken))
        return Response.json({ error: "bad_poll_token" }, { status: 403 });
      if (Math.floor(Date.now() / 1e3) >= p.exp && p.status !== "ready")
        return Response.json({ status: "expired" });
      if (p.status !== "ready") return Response.json({ status: "waiting" });
      await this.ctx.storage.delete("pair");
      return Response.json({ status: "ready", sessionId: p.sessionId, joinToken: p.joinToken });
    }
    // Kortstondig slot rond het inwisselen van één activatiecode. Airtable
    // kent geen transacties, dus twee gelijktijdige verzoeken met dezelfde
    // code konden allebei slagen. Eén DO-instance per code (naam
    // "redeem:<code>") serialiseert dat wél echt.
    //
    // Het slot is BEWUST kort en niet de administratie van "code is op": dat
    // blijft het veld Gebruikt in Airtable. Zo blijft handmatig uitvinken in
    // Airtable werken zoals je gewend bent, en blokkeert een afgebroken
    // verzoek een code niet voorgoed.
    if (op === "redeem-lock") {
      const gelukt = await this._lock("redeemLock", 3e4, request.headers.get("X-Slot") || "");
      return Response.json({ ok: gelukt }, { status: gelukt ? 200 : 409 });
    }
    if (op === "redeem-unlock") {
      await this._unlock("redeemLock", request.headers.get("X-Slot") || "");
      return Response.json({ ok: true });
    }
    // Zelfde soort kortstondig slot, nu rond Saldo lezen-en-terugschrijven.
    // Airtable kent geen transacties: een AI-afboeking, een activatiecode
    // inwisselen en de eenmalige onboardingbonus lazen tot 26-08-2026 alle
    // drie onafhankelijk hetzelfde Saldo en de laatst schrijvende won — de
    // andere mutatie verdween geruisloos. Zie metSaldoSlot() verderop in dit
    // bestand voor de kant die dit slot gebruikt.
    //
    // Stale-timeout ruim langer dan bij redeem-lock: een activatiecode
    // controleren is een paar Airtable-calls, een AI-antwoord kan met
    // max_tokens=8192 tientallen seconden duren en het slot moet daar
    // overheen blijven staan.
    if (op === "saldo-lock") {
      const gelukt = await this._lock("saldoLock", 12e4, request.headers.get("X-Slot") || "");
      return Response.json({ ok: gelukt }, { status: gelukt ? 200 : 409 });
    }
    if (op === "saldo-unlock") {
      await this._unlock("saldoLock", request.headers.get("X-Slot") || "");
      return Response.json({ ok: true });
    }
    if (op === "code-put") {
      const b = await request.json();
      const cur = await this.ctx.storage.get("code");
      if (cur && Math.floor(Date.now() / 1e3) < cur.exp)
        return Response.json({ error: "code_in_use" }, { status: 409 });
      await this.ctx.storage.put("code", {
        sessionId: b.sessionId,
        joinToken: b.joinToken,
        exp: b.exp,
        by: b.by
      });
      return Response.json({ ok: true });
    }
    if (op === "code-get") {
      const c = await this.ctx.storage.get("code");
      if (!c) return Response.json({ error: "unknown_code" }, { status: 404 });
      if (Math.floor(Date.now() / 1e3) >= c.exp) {
        await this.ctx.storage.delete("code");
        return Response.json({ error: "expired" }, { status: 410 });
      }
      return Response.json({ ok: true, sessionId: c.sessionId, joinToken: c.joinToken });
    }
    if (op === "create") {
      const b = await request.json();
      const cur = this._meta;
      if (cur && cur.status === "open" && (!cur.exp || Math.floor(Date.now() / 1e3) < cur.exp))
        return Response.json({ error: "sid_in_use" }, { status: 409 });
      const meta = {
        sid: b.sid,
        owner: b.owner,
        ownerLabel: b.ownerLabel || b.owner,
        vehicle: b.vehicle || null,
        created: Date.now(),
        exp: b.exp,
        // seconden
        status: "open",
        // #645: null tot de local zijn toestemming meldt
        niveau: null,
        blijvend: false
      };
      this._meta = meta;
      this.frames = [];
      this.audit = [];
      this.vstate = null;
      await this.ctx.storage.put("meta", meta);
      await this.ctx.storage.delete("frames");
      await this.ctx.storage.delete("audit");
      await this.ctx.storage.delete("vstate");
      return Response.json({ ok: true, meta });
    }
    if (op === "vast") {
      const b = await request.json();
      if (!this._meta) return Response.json({ error: "no_session" }, { status: 404 });
      this._meta.vast = (Array.isArray(b.vast) ? b.vast : []).slice(0, 5)
        .filter((v) => v && typeof v.u === "string" && typeof v.id === "string")
        .map((v) => ({ id: v.id, u: v.u, naam: String(v.naam || v.u).slice(0, 80) }));
      await this.ctx.storage.put("meta", this._meta);
      return Response.json({ ok: true, n: this._meta.vast.length });
    }
    if (op === "telemetry") {
      const b = await request.json();
      if (b.by && this._meta && this._meta.owner && b.by !== this._meta.owner)
        return Response.json({ error: "not_owner" }, { status: 403 });
      const r = await this.ingestFrame(b.data !== void 0 ? b.data : b);
      const status = r.status || 200;
      delete r.status;
      return Response.json(r, { status });
    }
    if (op === "state") {
      const meta = this._meta;
      if (!meta) return Response.json({ error: "no_session" }, { status: 404 });
      if (url.searchParams.get("via") !== "jt") {
        const u = url.searchParams.get("u") || "";
        const r = url.searchParams.get("r") || "";
        if (r !== "admin" && u !== meta.owner)
          return Response.json({ error: "not_owner" }, { status: 403 });
      }
      const since = Number(url.searchParams.get("since") || 0);
      const frames = since ? this.frames.filter((f) => f.t > since) : this.frames.slice(-50);
      return Response.json({ ok: true, meta: metaVoorSocket(meta), frames, audit: this.audit.slice(-20).map((a) => ({ ...a, u: void 0 })), serverTime: Date.now() });
    }
    if (op === "close") {
      let b = {};
      try {
        b = await request.json();
      } catch (_) {
        /* stil: kapotte of ontbrekende JSON-body bij close — b blijft {}, er wordt verder niets uit gelezen */
      }
      if (this._meta && b.u && b.r !== "admin" && b.u !== this._meta.owner)
        return Response.json({ error: "not_owner" }, { status: 403 });
      if (this._meta) {
        this._meta.status = "closed";
        await this.ctx.storage.put("meta", this._meta);
      }
      for (const ws of this.ctx.getWebSockets()) {
        try {
          ws.send(JSON.stringify({ type: "closed" }));
          ws.close(1e3, "session closed");
        } catch (_) {
          /* stil: socket kan al dicht zijn; er is dan niets meer te sluiten */
        }
      }
      return Response.json({ ok: true });
    }
    return Response.json({ error: "unknown_op", op }, { status: 400 });
  }
  // Stuur een bericht naar alle aangesloten sockets.
  broadcast(obj) {
    const msg = JSON.stringify(obj);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(msg);
      } catch (_) {
        /* stil: één dode ontvanger mag de broadcast naar de rest niet breken */
      }
    }
  }
  // Stuur naar alle sockets met een bepaalde rol-tag (bijv. alleen 'expert').
  broadcastTo(tag, obj) {
    const msg = JSON.stringify(obj);
    for (const ws of this.ctx.getWebSockets(tag)) {
      try {
        ws.send(msg);
      } catch (_) {
        /* stil: één dode ontvanger mag de broadcast naar de rest niet breken */
      }
    }
  }
  // Eén telemetrie-frame verwerken: bufferen (throttled naar storage) en live
  // naar de expert(s) fan-outen. Gedeeld door de HTTP-route én de local-WS.
  async ingestFrame(data) {
    const meta = this._meta;
    if (!meta || meta.status !== "open") return { error: "no_session", status: 404 };
    if (meta.exp && Math.floor(Date.now() / 1e3) >= meta.exp) return { error: "expired", status: 410 };
    const frame = { t: Date.now(), data };
    this.frames.push(frame);
    if (this.frames.length > this.MAX_FRAMES)
      this.frames.splice(0, this.frames.length - this.MAX_FRAMES);
    this.broadcastTo("expert", { type: "frame", frame });
    if (!this._lastPersist || Date.now() - this._lastPersist > 1e3) {
      this._lastPersist = Date.now();
      await this.ctx.storage.put("frames", this.frames);
    } else {
      this.ctx.storage.setAlarm(Date.now() + 1500);
    }
    return { ok: true, n: this.frames.length, t: frame.t };
  }
  // Twee soorten alarm:
  //  a) rate-limit-instance -> verlopen tikken opruimen, en als er niets meer
  //     over is de hele instance-opslag wissen. Zonder dit groeit het aantal
  //     rate-limit-objecten met opslag onbeperkt door.
  //  b) sessie-instance -> flush van de throttled frame-ring (gezet in
  //     ingestFrame).
  async alarm() {
    const rl = await this.ctx.storage.get("rateHits");
    if (rl !== void 0) {
      const win = Number(await this.ctx.storage.get("rateWindow")) || 6e4;
      const hits = (rl || []).filter((x) => Number.isFinite(x) && Date.now() - x < win);
      if (hits.length) {
        await this.ctx.storage.put("rateHits", hits);
        this.ctx.storage.setAlarm(Date.now() + win + 5e3);
      } else {
        await this.ctx.storage.deleteAll();
      }
      return;
    }
    this._lastPersist = Date.now();
    await this.ctx.storage.put("frames", this.frames);
  }
  // Safety-by-construction: alleen leesverzoeken passen in dit formaat. Er is
  // geen veld waarin een schrijfactie (mode 04/08, UDS, rauwe hex) kan zitten.
  // NIEUW 2026-07-18: request-record en request-analyze. Ook die zijn puur
  // lezen — de local start/stopt zijn EIGEN recorder en draait zijn EIGEN
  // AI-analyse; er gaat nog steeds geen enkel commando richting de auto dat
  // niet al in het standaard-leesrepertoire van de local zit.
  sanitizeRequest(m) {
    const reqId = typeof m.reqId === "string" && m.reqId.slice(0, 40) || crypto.randomUUID().slice(0, 8);
    if (m.type === "request-dtc") return { type: "request-dtc", reqId };
    if (m.type === "request-vstate") return { type: "request-vstate", reqId };
    // Eén eerder rapport uit het archief van de local (voorkennis, 17-10-2026).
    // Alleen een archief-id: de local zoekt hem op, er gaat niets naar de auto.
    if (m.type === "request-rapport") {
      const id = typeof m.id === "string" && /^sr\d{1,6}_\d{10,16}$/.test(m.id) ? m.id : null;
      return id ? { type: "request-rapport", id, reqId } : null;
    }
    if (m.type === "request-pids") {
      if (!Array.isArray(m.pids)) return null;
      const pids = m.pids.filter((p) => typeof p === "string" && /^[0-9A-Fa-f]{2}$/.test(p)).slice(0, 12);
      if (!pids.length) return null;
      return { type: "request-pids", pids, reqId };
    }
    if (m.type === "request-poll") {
      if (!Array.isArray(m.pids)) return null;
      // #645: ook volle sleutels (mode 21/22, merkspecifiek), net als
      // request-record sinds #602 — een naam uit de PID-tabel, geen commando.
      const pids = m.pids.filter((p) => typeof p === "string" && /^([0-9A-Fa-f]{2}|[0-9A-Z]{4,8})$/.test(p)).slice(0, 24);
      if (!pids.length) return null;
      return { type: "request-poll", pids, reqId };
    }
    if (m.type === "request-record") {
      const action = String(m.action || "");
      if (!["start", "stop", "csv"].includes(action)) return null;
      let pids;
      if (action === "start" && Array.isArray(m.pids)) {
        // #602: ook volle sleutels (CA.., TL.., mode 21). Het blijft een naam
        // uit de eigen PID-tabel van de local, geen commando: die zet hem alleen
        // in de opnameselectie als hij een definitie heeft.
        pids = m.pids.filter((p) => typeof p === "string" && /^([0-9A-Fa-f]{2}|[0-9A-Z]{4,8})$/.test(p)).slice(0, 24);
      }
      const out = { type: "request-record", action, reqId };
      if (pids && pids.length) out.pids = pids;
      return out;
    }
    if (m.type === "request-analyze") {
      const problem = (typeof m.problem === "string" ? m.problem : "").slice(0, 500);
      return { type: "request-analyze", problem, reqId };
    }
    // #645: de snelle scan en de volledige kaart draaien de eigen leesroutines
    // van de local; er zit geen veld in waarin een commando past.
    if (m.type === "request-snelscan") return { type: "request-snelscan", reqId };
    if (m.type === "request-kaart") return { type: "request-kaart", reqId };
    if (m.type === "request-toestemming") {
      if (m.niveau !== "volledig") return null;
      const reden = (typeof m.reden === "string" ? m.reden : "").slice(0, 200);
      return { type: "request-toestemming", niveau: "volledig", reden, reqId };
    }
    return null;
  }
  // De toestemming van de klant zetten en aan de experts melden (#645).
  async zetToestemming(t) {
    if (!this._meta) return;
    this._meta.niveau = t.niveau;
    this._meta.blijvend = !!t.blijvend;
    await this.ctx.storage.put("meta", this._meta);
    this.broadcastTo("expert", { type: "toestemming", niveau: t.niveau, blijvend: !!t.blijvend, t: Date.now() });
  }
  // WebSocket-handshake: accepteer hibernatable, stuur backfill, houd open.
  handleConnect(request) {
    const meta = this._meta;
    if (!meta || meta.status !== "open")
      return new Response("no_session", { status: 404 });
    const role = new URL(request.url).searchParams.get("role") || "expert";
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, joinedAt: Date.now() });
    try {
      server.send(JSON.stringify({ type: "meta", meta: metaVoorSocket(meta), role }));
      if (role === "expert") {
        server.send(JSON.stringify({ type: "backfill", frames: this.frames, serverTime: Date.now() }));
        if (this.vstate) server.send(JSON.stringify({ type: "vstate", data: this.vstate, t: Date.now() }));
      }
    } catch (_) {
      /* stil: socket kan meteen na accept al weg zijn */
    }
    try {
      const experts = this.ctx.getWebSockets("expert").length;
      if (role === "expert") this.broadcastTo("local", { type: "presence", experts });
      else server.send(JSON.stringify({ type: "presence", experts }));
    } catch (_) {
      /* stil: socket kan meteen na accept al weg zijn */
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  // ── Hibernation-handlers (worden ook na een recycle door de runtime aangeroepen) ──
  async webSocketMessage(ws, message) {
    let m;
    try {
      m = JSON.parse(typeof message === "string" ? message : "");
    } catch (_) {
      return;
    }
    if (!m || !m.type) return;
    const role = (ws.deserializeAttachment() || {}).role || "expert";
    if (m.type === "ping") {
      try {
        ws.send(JSON.stringify({ type: "pong", t: Date.now() }));
      } catch (_) {
        /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
      }
      return;
    }
    if (role === "local" && m.type === "telemetry") {
      await this.ingestFrame(m.data);
      return;
    }
    if (role === "local" && m.type === "response") {
      this.broadcastTo("expert", {
        type: "response",
        reqId: String(m.reqId || "").slice(0, 40),
        data: m.data,
        t: Date.now()
      });
      return;
    }
    if (role === "local" && m.type === "record-status") {
      this.broadcastTo("expert", { type: "record-status", data: m.data, t: Date.now() });
      return;
    }
    if (role === "local" && m.type === "toestemming" && m.vastIntrekken === true) {
      // #646: de klant trekt de vaste toegang in, midden in de sessie.
      if (this._meta) {
        this._meta.vast = [];
        await this.ctx.storage.put("meta", this._meta);
      }
      for (const e of this.ctx.getWebSockets("expert")) {
        try {
          const a = e.deserializeAttachment() || {};
          if (a.vast) {
            e.serializeAttachment({ ...a, vast: false });
            e.send(JSON.stringify({ type: "toestemming", niveau: (this._meta && this._meta.niveau) || "basis", blijvend: !!(this._meta && this._meta.blijvend), vast: false, t: Date.now() }));
          }
        } catch (err) {
          console.warn("Vaste toegang van een expert-socket niet ingetrokken", err);
        }
      }
    }
    if (role === "local" && m.type === "toestemming") {
      const niveau = m.niveau === "volledig" ? "volledig" : "basis";
      await this.zetToestemming({ niveau, blijvend: niveau === "volledig" && m.blijvend === true });
      return;
    }
    if (role === "local" && m.type === "vstate") {
      let d = m.data, lengte = 0;
      try {
        lengte = d && typeof d === "object" ? JSON.stringify(d).length : 0;
        if (!d || typeof d !== "object" || lengte > VSTATE_MAX) d = null;
      } catch (_) {
        d = null;
      }
      // Tot #645 verdween een te groot snapshot hier zonder bericht: de local
      // dacht dat de expert hem had, de expert zag het oude.
      if (!d) {
        try {
          ws.send(JSON.stringify({ type: "vstate-rejected", reason: lengte > VSTATE_MAX ? "te_groot" : "ongeldig", bytes: lengte, max: VSTATE_MAX }));
        } catch (_) {
          /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
        }
      }
      if (d) {
        d = vstateZonderVin(d);
        this.vstate = d;
        await this.ctx.storage.put("vstate", d);
        this.broadcastTo("expert", { type: "vstate", data: d, t: Date.now() });
      }
      return;
    }
    if (role === "expert" && m.type === "identiteit") {
      // #646: de expert laat zijn eigen sessie zien. Alleen een geldige,
      // ondertekende sessie van personeel die als vaste expert van deze klant
      // in de meta staat, krijgt volledig; al het andere blijft wat het was.
      const p = await verifyToken(this.env, typeof m.token === "string" ? m.token : "");
      const v = vasteExpertVan(p, this._meta);
      const a = ws.deserializeAttachment() || {};
      ws.serializeAttachment({ ...a, u: p && p.u || null, vast: !!v });
      try {
        ws.send(JSON.stringify(v
          ? { type: "toestemming", niveau: "volledig", blijvend: true, vast: true, naam: v.naam, t: Date.now() }
          : { type: "identiteit", vast: false }));
      } catch (_) {
        /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
      }
      if (v) this.broadcastTo("local", { type: "vast", id: v.id, naam: v.naam, aan: true });
      return;
    }
    if (role === "expert" && (m.type === "request-pids" || m.type === "request-dtc" || m.type === "request-poll" || m.type === "request-record" || m.type === "request-analyze" || m.type === "request-vstate" || m.type === "request-rapport" || m.type === "request-snelscan" || m.type === "request-kaart" || m.type === "request-toestemming")) {
      const now = Date.now();
      this._reqTimes = (this._reqTimes || []).filter((t) => now - t < 1e4);
      if (this._reqTimes.length >= 20) {
        try {
          ws.send(JSON.stringify({ type: "request-rejected", reason: "rate_limited" }));
        } catch (_) {
          /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
        }
        return;
      }
      this._reqTimes.push(now);
      const req = this.sanitizeRequest(m);
      if (!req) {
        try {
          ws.send(JSON.stringify({ type: "request-rejected", reason: "invalid" }));
        } catch (_) {
          /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
        }
        return;
      }
      // #645: de Worker dwingt het niveau af, niet alleen de app van de klant.
      const att = ws.deserializeAttachment() || {};
      if (!verzoekToegestaan(req, socketNiveau(att, this._meta))) {
        try {
          ws.send(JSON.stringify({ type: "request-rejected", reason: "geen_toestemming", nodig: verzoekNiveau(req), reqId: req.reqId }));
        } catch (_) {
          /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
        }
        return;
      }
      const locals = this.ctx.getWebSockets("local");
      if (!locals.length) {
        try {
          ws.send(JSON.stringify({ type: "request-rejected", reason: "local_offline", reqId: req.reqId }));
        } catch (_) {
          /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
        }
        return;
      }
      if (att.vast) req.vast = true;
      this.audit.push({ t: now, action: req.type + (req.action ? ":" + req.action : ""), pids: req.pids || null, reqId: req.reqId, u: att.u || null });
      if (this.audit.length > 100) this.audit.splice(0, this.audit.length - 100);
      await this.ctx.storage.put("audit", this.audit);
      const out = JSON.stringify(req);
      for (const l of locals) {
        try {
          l.send(out);
        } catch (_) {
          /* stil: één dode local mag de doorstuur naar de rest niet breken */
        }
      }
      try {
        ws.send(JSON.stringify({ type: "request-sent", reqId: req.reqId, pids: req.pids || null }));
      } catch (_) {
        /* stil: socket kan tussen ontvangst en antwoord dicht zijn gegaan */
      }
      return;
    }
  }
  async webSocketClose(ws, code, reason, wasClean) {
    try {
      ws.close(code, reason);
    } catch (_) {
      /* stil: socket is hier al aan het sluiten; een tweede close mag falen */
    }
    try {
      const att = ws.deserializeAttachment() || {};
      let verbroken = att.role === "local";
      if (att.role === "expert") {
        const experts = this.ctx.getWebSockets("expert").filter((s) => s !== ws).length;
        this.broadcastTo("local", { type: "presence", experts });
        verbroken = experts === 0;
      }
      // #645: een verbindingsprobleem beëindigt "volledig", tenzij de klant
      // "tot ik stop met delen" aanvinkte. De local doet hetzelfde aan zijn kant.
      const m = this._meta;
      if (verbroken && m && m.niveau) {
        const na = toestemmingNaVerbreken({ niveau: m.niveau, blijvend: m.blijvend });
        if (na.niveau !== m.niveau) await this.zetToestemming(na);
      }
    } catch (_) {
      console.warn("Presence of toestemming niet bijgewerkt bij het sluiten van een socket", _);
    }
  }
  async webSocketError(ws, error) {
  }
};
// ── Tegoed: activatiecode inwisselen ────────────────────────────────
// POST /credits/redeem  { code: "PIDL-XXXX-XXXXXX" }
//   → 200 { ok:true, credits:100, saldo:130 }
//   → 400/401/404/409/429/500 { ok:false, error:"..." }
//
// VRAAGT EEN INGELOGDE KLANT — herzien op 02-09-2026.
// Hier stond dat dit endpoint BEWUST zonder account werkte: de gratis proef en
// de eerste aankopen moesten drempelloos zijn, en het tegoed kon desnoods in
// localStorage landen. Die aanname is met #49 vervallen — de client deelt geen
// tegoed meer uit en een saldo bestaat alleen nog op een account.
//
// Wat er van die oude vorm overbleef was een geldvernietiger: zonder sessie
// stempelde deze route de code gewoon af als gebruikt (stap 3/4 hieronder) en
// kwam pas daarna toe aan het bijboeken, dat zonder account niets deed. De code
// was dan verbrand en het tegoed nergens. De app haakte daar sinds 29-08 zelf
// al op af (verzilver() in pidlane-credits.js), maar een client-controle is een
// verzoek en geen grens: een oudere app, een herhaald verzoek of een curl kwam
// er nog gewoon langs. De controle staat nu VÓÓR de eerste schrijfactie.
//
// RACE-BEVEILIGING — Airtable kent geen transacties, dus twee gelijktijdige
// verzoeken met dezelfde code zouden allebei kunnen slagen. Opgelost met een
// compare-and-set: we schrijven eerst een unieke stempel weg, lezen daarna
// terug, en boeken ALLEEN bij wanneer onze eigen stempel er nog staat. Bij een
// race wint precies één verzoek; de ander ziet een vreemde stempel en stopt.
async function handleCreditsRedeem(request, env, ctx) {
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  // Brute-force-rem: een code is kort, dus raden moet duur zijn.
  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "credits-redeem", ip, { limit: 12, windowMs: 6e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const code = String(body && body.code || "").trim().toUpperCase();

  if (!/^[A-Z0-9][A-Z0-9-]{5,23}$/.test(code))
    return json({ ok: false, error: "Ongeldig codeformaat." }, 400);

  // Eerst een account, dán pas de code aanraken. Zie de alinea hierboven: een
  // code die wordt afgestempeld zonder dat er een saldo is om hem op te zetten,
  // is weg. `door` komt uit de sessie en niet meer uit de body — dat veld stond
  // in GebruiktDoor en was tot nu toe door de aanvrager zelf op te geven.
  const klant = await klantAuth(request, env);
  if (!klant)
    return json({ ok: false, error: "Log eerst in met je account — een code wordt daarop bijgeschreven. Zo raakt hij niet verloren." }, 401);
  const door = String(klant.u || "").trim().toLowerCase() || "onbekend";

  // Zonder Durable Object geen atomair slot, en zonder slot kan dezelfde code
  // bij twee gelijktijdige verzoeken twee keer worden ingewisseld. Bewust
  // dichtklappen: bij geld is niets doen beter dan misschien dubbel boeken.
  if (!env.REMOTE_SESSION)
    return json({ ok: false, error: "Inwisselen kan nu even niet. Probeer het zo opnieuw." }, 503);

  let slot = null;
  const slotWie = crypto.randomUUID();   // eigenaar van het slot, zie _lock()
  try {
    // 1. Code opzoeken
    let rec;
    try {
      rec = await atZoek(env, "codes", "Code", code, { lower: true });
    } catch (e) {
      try { console.error("[credits] code niet te controleren :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      return json({ ok: false, error: "Controle mislukt, probeer later opnieuw." }, 502);
    }
    if (!rec) return json({ ok: false, error: "Code niet gevonden. Controleer de spelling." }, 404);

    const f = rec.fields || {};
    if (f.Gebruikt === true)
      return json({ ok: false, error: "Deze code is al gebruikt." }, 409);

    const credits = Number(f.Credits || 0);
    if (!(credits > 0))
      return json({ ok: false, error: "Deze code heeft geen waarde." }, 409);

    // Vervalt is in Airtable een date-veld en komt dus binnen als YYYY-MM-DD;
    // die maken we heel om middernacht. Zet iemand het veld ooit om naar
    // dateTime, dan komt er een volledige ISO-tijd binnen en zou "+T23:59:59Z"
    // een onparseerbare string opleveren — waarna de vervalcontrole stilletjes
    // wegviel en verlopen codes gewoon werkten. Vandaar beide vormen.
    if (f.Vervalt) {
      const rauw = String(f.Vervalt).trim();
      const verval = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(rauw) ? rauw + "T23:59:59Z" : rauw);
      if (!Number.isFinite(verval)) {
        // Onleesbare datum niet negeren: dan weet je niet of de code geldig is.
        try { console.error("[credits] onleesbare vervaldatum: " + rauw); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
        return json({ ok: false, error: "Deze code kan nu niet gecontroleerd worden." }, 409);
      }
      if (Date.now() > verval)
        return json({ ok: false, error: "Deze code is verlopen." }, 409);
    }

    // 2. Claimen met unieke stempel
    slot = redeemStub(env, code);
    const grendel = await slot.fetch("https://do/redeem-lock", { method: "POST", headers: { "X-Slot": slotWie } });
    if (!grendel.ok) {
      slot = null;
      return json({ ok: false, error: "Deze code wordt op dit moment al ingewisseld." }, 409);
    }

    // 3. Binnen het slot opnieuw lezen. DIT is de eigenlijke race-beveiliging:
    //    een tweede verzoek komt hier pas als het eerste klaar is en ziet
    //    Gebruikt dan al aanstaan. De controle bij stap 1 blijft staan omdat
    //    die de meeste verzoeken al afvangt zonder slot te pakken.
    const dc = await atHaal(env, "codes", rec.id);
    if (!dc) return json({ ok: false, error: "Controle mislukt, probeer later opnieuw." }, 502);
    if ((dc.fields || {}).Gebruikt === true)
      return json({ ok: false, error: "Deze code is zojuist al gebruikt." }, 409);

    // 4. Afstempelen en bijboeken, allebei BINNEN het saldo-slot (24-12-2026).
    //    Het stempel stond ervoor, en metSaldoSlot wacht niet: wie een code
    //    inwisselde terwijl zijn analyse liep, was de code kwijt zonder tokens.
    //    Nu blijft de code heel zolang er niet bijgeboekt kan worden. Vanaf het
    //    stempel is hij verbruikt; gaat het daarna mis, dan wordt dat gemeld —
    //    nooit een stille ok:true.
    let saldo = null, afgestempeld = false;
    try {
      // Lezen-optellen-terugschrijven op Saldo, dus door hetzelfde slot als
      // handleMessages (AI-afboeking) en handleKlantOnboarding
      // (welkomstbonus): zonder slot kon het bijboeken van deze code een
      // gelijktijdige afboeking overschrijven of omgekeerd. Lukt het slot
      // zelf niet, dan gooit metSaldoSlot door naar de catch hieronder.
      const uitkomst = await metSaldoSlot(env, klant.u, async () => {
        const kr = await klantZoek(env, klant.u);
        // Een geldige sessie zonder record in Klanten: het account is
        // verwijderd of hernoemd tussen inloggen en inwisselen. Gooien en niet
        // `null` teruggeven — dat laatste kwam als saldo:null naar buiten
        // naast ok:true, en dan meldt de app een geslaagde inwisseling van
        // tokens die nergens staan.
        if (!kr) throw new Error("klantrecord niet gevonden voor " + klant.u);
        const kf = kr.fields || {};
        await atPatch(env, "codes", rec.id, {
          Gebruikt: true,
          GebruiktOp: new Date().toISOString(),
          GebruiktDoor: door
        });
        afgestempeld = true;
        const nieuwSaldo = Number(kf.Saldo || 0) + credits;
        await klantPatch(env, kr.id, {
          Saldo: nieuwSaldo,
          TotaalGekocht: Number(kf.TotaalGekocht || 0) + credits
        });
        await atPatch(env, "codes", rec.id, { GebruiktDoor: kf.Email || door }).catch((e3) => {
          try { console.error("[credits] GebruiktDoor niet bijgewerkt :: " + String(e3 && e3.message || e3)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
        });
        return nieuwSaldo;
      });
      if (uitkomst.bezet)
        return json({ ok: false, code: "tegoed_bezet", error: "Er loopt nog een analyse op je account. Wacht tot die klaar is en wissel de code dan in — hij blijft geldig." }, 409);
      saldo = uitkomst.result;
      if (typeof saldo !== "number" || !Number.isFinite(saldo))
        throw new Error("bijboeken gaf geen saldo terug");
    } catch (e) {
      if (!afgestempeld) {
        try { console.error("[credits] inwisselen mislukt vóór het stempel :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
        return json({ ok: false, error: "Inwisselen mislukt, probeer het later opnieuw. Je code is nog geldig." }, 502);
      }
      try {
        console.error("[credits] code " + code + " afgestempeld maar niet bijgeboekt voor " + door + " :: " + String(e && e.message || e));
      } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      // Dezelfde regel als bij een mislukte AI-afboeking, gespiegeld: de code
      // is verbruikt maar het saldo bewoog niet. Credits 0, want er is niets
      // bijgeschreven — de waarde van de code staat in Details, zodat je later
      // ziet hoeveel er rechtgezet moet worden.
      await tegoedLog(env, ctx, {
        klant: door, soort: "code-ingewisseld", credits: 0,
        details: `code ${code} (${credits} credits) afgestempeld maar bijboeken MISLUKT :: ` + String(e && e.message || e)
      });
      return json({
        ok: false,
        error: "Code is geldig, maar bijboeken op je account is mislukt. Neem contact op — de code is nu verbruikt."
      }, 500);
    }

    await tegoedLog(env, ctx, {
      klant: door, soort: "code-ingewisseld", credits, saldoNa: saldo,
      details: `code ${code} ingewisseld`
    });
    return json({ ok: true, credits, code, saldo });
  } catch (e) {
    return klantFout(e, "Onverwachte fout bij inwisselen.");
  } finally {
    // Slot hoe dan ook loslaten. Gebeurt dat niet — bijvoorbeeld doordat de
    // Worker ertussenuit klapt — dan verloopt het vanzelf na 30 s, zodat een
    // code nooit permanent op slot komt te staan.
    if (slot) {
      try {
        await slot.fetch("https://do/redeem-unlock", { method: "POST", headers: { "X-Slot": slotWie } });
      } catch (_) {
        /* stil: lukt het loslaten niet, dan verloopt het slot vanzelf na 30s (zie hierboven) */
      }
    }
  }
}
__name(handleCreditsRedeem, "handleCreditsRedeem");

// ═══════════════════════════════════════════════════════════════════
// KLANTACCOUNTS — consumentenzijde van de tegoedmodule
// ═══════════════════════════════════════════════════════════════════
// Staat BEWUST los van de tabel Users en van USERS_JSON. Die zijn voor
// B2B/garage-logins met een vaste userlijst; hier registreert het publiek
// zichzelf. Twee losse systemen naast elkaar is hier de veilige keuze:
// een lek of fout aan de consumentenkant raakt de zakelijke accounts niet.
//
// WACHTWOORDEN gaan door dezelfde hashPassword/verifyPassword als de rest
// van de Worker: PBKDF2-SHA256 met een willekeurige salt per account en het
// aantal iteraties uit PBKDF2_ITERS. De salt zit ingebakken in de PassHash-
// string, dus het losse Salt-veld in de tabel blijft leeg.
//
// SESSIETOKENS hergebruiken makeToken/verifyToken, maar met rol "klant".
// Daardoor kan een klanttoken nooit doorgaan voor een beheerderstoken.

// Fouten in de klantroutes niet stil inslikken. De melding voor de gebruiker
// blijft kort, maar de echte oorzaak gaat mee als `detail` en naar de logs
// (Workers Logs staat aan in wrangler.toml). Zonder dit is een 500 alleen met
// gokwerk te diagnosticeren — precies waar dit misging.
function klantFout(e, bericht, code) {
  const det = String(e && (e.message || e) || "onbekend").slice(0, 300);
  try { console.error("[klant] " + bericht + " :: " + det); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
  return json({ ok: false, error: bericht, detail: det }, code || 500);
}
__name(klantFout, "klantFout");

function klantEmailOk(e) {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(e || "").trim());
}
__name(klantEmailOk, "klantEmailOk");

// Minimale eisen. Lengte weegt zwaarder dan tekensoorten — een lange
// zin is sterker dan "Wachtw00rd!" en wordt beter onthouden.
function klantWachtwoordProbleem(pass, email) {
  const p = String(pass || "");
  if (p.length < 10) return "Wachtwoord moet minstens 10 tekens zijn.";
  if (p.length > 200) return "Wachtwoord is te lang.";
  const e = String(email || "").toLowerCase();
  if (e && p.toLowerCase().includes(e.split("@")[0])) return "Gebruik je e-mailadres niet in je wachtwoord.";
  if (/^(.)\1+$/.test(p)) return "Kies een minder voorspelbaar wachtwoord.";
  return null;
}
__name(klantWachtwoordProbleem, "klantWachtwoordProbleem");

// Hier stond formuleTekst(): een tekst veilig als letterlijke waarde in een
// Airtable-formule zetten (#142). Sinds 01-10-2026 staat alles in D1 en
// zoekt elke route met een gebonden parameter (d1Zoekterm voor LIKE); er
// wordt geen formule meer gebouwd. De uitleg van #142 staat in het archief.


// Sinds 01-10-2026 in D1 (#327). Bij dubbele adressen (Airtable dwong
// uniekheid niet af) wint de oudste, zoals bij Airtable de eerste rij won.
async function klantZoek(env, email) {
  return await atZoek(env, "klanten", "Email", String(email || "").trim(), { lower: true });
}
__name(klantZoek, "klantZoek");

async function klantPatch(env, id, fields) {
  return { records: [await atPatch(env, "klanten", id, fields)] };
}
__name(klantPatch, "klantPatch");


// Verifieert een klanttoken uit X-App-Token of Authorization: Bearer.
async function klantAuth(request, env) {
  const tok = request.headers.get("X-App-Token") ||
    String(request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const p = await verifyToken(env, tok);
  if (!p || p.r !== "klant") return null;
  return p;
}
__name(klantAuth, "klantAuth");

// LET OP BIJ HET UITBREIDEN — dit blok staat hier bewust VÓÓR de
// akkoordgrens hieronder. test-akkoord-heraccorderen.js knipt het stuk vanaf
// die grensdeclaratie tot en met de afsluitende __name van klantPubliek uit
// dit bestand en voert dat als losse code uit. Alles wat je dáártussen zet
// komt in die knip terecht en valt om op "__name is not defined". Nieuwe
// klanthelpers horen dus hier, niet twintig regels verderop.
//
// En noem de naam van die grensconstante hier niet voluit met haar
// declaratiewoord ervoor: de test zoekt op precies die tekst en pakt dan dit
// commentaar als beginpunt. Dat is één keer gebeurd bij het schrijven hiervan.

// ── Verwijderen op verzoek: de bewaartermijn ────────────────────────
// privacy.html belooft verwijdering binnen 30 dagen na een verzoek. Dat getal
// staat hier één keer en wordt op drie plekken gelezen: de klantroute die het
// verzoek aanneemt, de cron die opruimt, en de adminlijst die de wachtrij
// toont. Verander je het hier, verander dan ook privacy.html en
// verwijderen.html — die twee beloven het aan de gebruiker.
const KLANT_BEWAARDAGEN = 30;

// Wanneer mag dit record definitief weg? Geeft null als er geen verzoek ligt.
function klantOpruimMoment(f) {
  if (!f || f.Status !== "verwijderd" || !f.VerwijderdOp) return null;
  const t = new Date(f.VerwijderdOp);
  if (isNaN(t)) return null;
  return new Date(t.getTime() + KLANT_BEWAARDAGEN * 864e5);
}
__name(klantOpruimMoment, "klantOpruimMoment");

// ── Mag dit klantaccount gebruikt worden? ───────────────────────────
// EÉN plek die dat beslist. Tot 29-08-2026 stond `Status === "geblokkeerd"`
// twee keer los in dit bestand: in handleKlantLogin en in handleMessages. Dat
// ging goed zolang er één afwijzende status was, maar met "verwijderd" erbij
// zou de tweede plek zomaar vergeten kunnen worden — en dan kan een verwijderd
// account niet meer inloggen maar met een lopend sessietoken nog wél AI
// gebruiken. Twee plekken die hetzelfde moeten weten is in dit project al
// drie keer een bug geweest.
//
// Geeft null als alles in orde is, anders wat de aanroeper moet terugsturen.
function klantToegangProbleem(f) {
  const st = (f && f.Status) || "actief";
  if (st === "verwijderd")
    return {
      status: 403,
      code: "verwijderd",
      bericht: "Dit account is op eigen verzoek verwijderd en kan niet meer gebruikt worden."
    };
  if (st === "geblokkeerd")
    return { status: 403, code: "geblokkeerd", bericht: "Dit account is geblokkeerd." };
  return null;
}
__name(klantToegangProbleem, "klantToegangProbleem");


// Moment waarop de toestemmingstekst inhoudelijk is gecorrigeerd: de claim dat
// de meetdata anoniem is, is vervangen door de juiste omschrijving — delen
// onder een pseudoniem (zie de AVG-alinea bij handleKlantOnboarding). Een
// akkoord van vóór dit moment is
// gegeven op een tekst die de verwerking verkeerd omschreef, en dat akkoord
// is aanvechtbaar — dus telt hier niet meer als geldig.
//
// Bewust GEEN nieuw Airtable-veld voor het versienummer. AkkoordOp bestaat al
// en wordt al bij elk akkoord bijgewerkt; een geschreven-veldnaam die nog niet
// in de Klanten-tabel bestaat geeft 422 UNKNOWN_FIELD_NAME op de PATCH — zie
// de VIN-logregel hierboven voor waar dat al eens misging. Hergebruik van een
// bestaand veld is hier dus niet netheid maar het verschil tussen wel en niet
// werken.
const AKKOORD_TEKST_SINDS = "2026-10-03T00:00:00.000Z";   // 03-10-2026: verbindprofielen (#388) staan in de tekst


function klantPubliek(rec) {
  const f = rec && rec.fields || {};
  const akkoordOp = f.AkkoordOp ? new Date(f.AkkoordOp) : null;
  const akkoordActueel = !!(akkoordOp && !isNaN(akkoordOp) &&
    akkoordOp.toISOString() >= AKKOORD_TEKST_SINDS);
  return {
    email: f.Email || "",
    naam: f.Naam || "",
    saldo: Number(f.Saldo || 0),
    status: f.Status || "actief",
    // Vertelt de app of het akkoordscherm nog getoond moet worden: geen
    // eerder akkoord, óf een akkoord op de inmiddels achterhaalde tekst.
    startTegoed: f.StartTegoedGegeven === true,
    akkoordActueel,
    akkoorden: Array.isArray(f.Akkoorden) ? f.Akkoorden.slice() : [],
    // Ontwikkelaar (28-09-2026): een klant die van de beheerder de
    // ontwikkeltools krijgt (testrun, bulk-recorder, survey). Blijft klant:
    // eigen voertuigen, eigen tegoed, geen beheer en geen andere klanten.
    ontwikkelaar: f.Ontwikkelaar === true,
    tegoedUit: klantTegoedUit(f),
    // Zegt de app dat ook het toestel leeg moet (PLSchoon.naLogin).
    schoneStart: f.SchoneStart === true
  };
}
__name(klantPubliek, "klantPubliek");

// ── POST /klant/registreer  { email, pass, naam? } ──────────────────
async function handleKlantRegistreer(request, env, ctx) {
  if (!env.SESSION_SECRET) return json({ ok: false, error: "no_session_secret" }, 500);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  // Ruim genoeg voor een garage met meerdere medewerkers achter één
  // internetverbinding, en voor jezelf tijdens testen. Bijstellen kan met de
  // Worker-variabele RL_REGISTREER zonder de code aan te raken.
  const rlMax = Math.max(1, Number(env.RL_REGISTREER || 25));
  const rl = await rateLimit(env, "klant-registreer", ip, { limit: rlMax, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const email = String(body.email || "").trim().toLowerCase();
  const pass = String(body.pass || "");
  const naam = String(body.naam || "").trim().slice(0, 80);

  if (!klantEmailOk(email)) return json({ ok: false, error: "Vul een geldig e-mailadres in." }, 400);
  const probleem = klantWachtwoordProbleem(pass, email);
  if (probleem) return json({ ok: false, error: probleem }, 400);

  try {
    // Airtable dwingt uniekheid niet af, dus zelf controleren. Er blijft een
    // minieme race als twee registraties binnen milliseconden binnenkomen;
    // dat levert een dubbele rij op, geen beveiligingsprobleem. Login pakt
    // dan de eerste. Opruimen kan handmatig.
    if (await klantZoek(env, email))
      return json({ ok: false, error: "Dit e-mailadres is al geregistreerd." }, 409);

    const nu = new Date().toISOString();
    const hash = await hashPassword(pass, env);
    let rec;
    try {
      rec = await atMaak(env, "klanten", {
        Email: email,
        PassHash: hash,
        Naam: naam,
        // Nog geen tegoed: dat wordt uitgekeerd via /klant/onboarding,
        // pas nadat de klant de akkoorden heeft gegeven.
        Saldo: 0,
        TotaalGekocht: 0,
        Status: "actief",
        Aangemaakt: nu,
        LaatsteLogin: nu
      });
    } catch (e) {
      try { console.error("[klant] aanmaken mislukt :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      return json({ ok: false, error: "Aanmaken mislukt, probeer later opnieuw." }, 502);
    }

    // Melding aan Support via Airtable (#477). Na het antwoord, zodat een
    // trage of onbereikbare Airtable de registratie niet ophoudt.
    const melding = klantMeldingAirtable(env, email, naam).catch((e) => {
      try { console.error("[klant] melding naar Airtable mislukt :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    });
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(melding); else await melding;

    // Een uitnodigingscode (14-11-2026). Mislukt het koppelen, dan staat het
    // account er gewoon: de code is een extraatje, geen voorwaarde.
    let uitnodiging = null;
    if (body.uitnodiging) {
      try { uitnodiging = await uitnodigKoppel(env, email, body.uitnodiging); }
      catch (e) { console.error("[uitnodiging] koppelen bij registreren mislukt :: " + String(e && e.message || e)); uitnodiging = { gekoppeld: false, reden: "tijdelijk niet te koppelen" }; }
    }
    const t = await makeToken(env, email, "klant", naam || email, hash);
    return json({ ok: true, ...t, klant: klantPubliek(rec), uitnodiging }, 201);
  } catch (e) {
    return klantFout(e, "Registratie mislukt.");
  }
}
__name(handleKlantRegistreer, "handleKlantRegistreer");

// ── Melding van een nieuwe klant via Airtable (#477, 13-10-2026) ─────
// Tot #327 stond Klanten in Airtable, en de automatisering "Nieuwe klant →
// mail naar Support" (trigger: record aangemaakt) mailde gratis bij elke
// registratie. Sinds Klanten in D1 staat komt er daar geen rij meer bij en
// is die mail stil weggevallen. Mail vanuit de Worker kost een provider;
// daarom schrijft de Worker bij zelfregistratie weer een rij in de oude
// Airtable-tabel, en doet de automatisering de rest.
//
// ALLEEN WAT DE MAIL NODIG HEEFT: Email en Naam. Geen PassHash, geen saldo:
// D1 blijft de enige bron, deze rij is een melding en geen account. De app
// leest de tabel niet meer (d1_overzet staat), dus hij komt nooit terug.
//
// HIJ BLIJFT NIET STAAN. Een e-mailadres in een tweede systeem valt buiten
// het wissen uit klantWachtrijOpruimen. De cron haalt daarom elke nacht de
// meldingen weg die ouder zijn dan KLANT_MELDING_DAGEN. Herkend aan het merk
// in Opmerking, zodat de rijen van vóór de overzet blijven staan. Gefilterd
// hier en niet met een Airtable-formule: die bouwt de Worker sinds #142 nergens.
var KLANT_MELDING_MERK = "melding #477";
var KLANT_MELDING_DAGEN = 2;
function klantMeldingUrl(env) {
  return `https://api.airtable.com/v0/${resolveBase(env, "AIRTABLE_CONFIG_BASE")}/` +
    encodeURIComponent(cfg(env, "AIRTABLE_KLANTEN_TABLE"));
}
__name(klantMeldingUrl, "klantMeldingUrl");
async function klantMeldingAirtable(env, email, naam) {
  if (!env.AIRTABLE_TOKEN) return false;
  const r = await fetch(klantMeldingUrl(env), {
    method: "POST",
    headers: { Authorization: `Bearer ${env.AIRTABLE_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ records: [{ fields: { Email: email, Naam: naam || "", Opmerking: KLANT_MELDING_MERK } }] })
  });
  if (!r.ok) throw new Error("airtable_melding_" + r.status);
  return true;
}
__name(klantMeldingAirtable, "klantMeldingAirtable");
async function klantMeldingenOpruimen(env) {
  if (!env.AIRTABLE_TOKEN) return 0;
  const kop = { Authorization: `Bearer ${env.AIRTABLE_TOKEN}` };
  const grens = Date.now() - KLANT_MELDING_DAGEN * 864e5;
  const ids = [];
  let offset = "";
  do {
    const r = await fetch(klantMeldingUrl(env) + "?pageSize=100&fields%5B%5D=Opmerking" +
      (offset ? "&offset=" + encodeURIComponent(offset) : ""), { headers: kop });
    if (!r.ok) throw new Error("airtable_melding_lezen_" + r.status);
    const d = await r.json();
    for (const rec of d.records || []) {
      const f = rec.fields || {};
      if (f.Opmerking === KLANT_MELDING_MERK && Date.parse(rec.createdTime) <= grens) ids.push(rec.id);
    }
    offset = d.offset || "";
  } while (offset);
  // Airtable wist hoogstens tien records per verzoek.
  for (let i = 0; i < ids.length; i += 10) {
    const q = ids.slice(i, i + 10).map((id) => "records[]=" + encodeURIComponent(id)).join("&");
    const r = await fetch(klantMeldingUrl(env) + "?" + q, { method: "DELETE", headers: kop });
    if (!r.ok) throw new Error("airtable_melding_wissen_" + r.status);
  }
  return ids.length;
}
__name(klantMeldingenOpruimen, "klantMeldingenOpruimen");

// ── POST /klant/login  { email, pass } ──────────────────────────────
async function handleKlantLogin(request, env, ctx) {
  if (!env.SESSION_SECRET) return json({ ok: false, error: "no_session_secret" }, 500);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const email = String(body.email || "").trim().toLowerCase();
  const pass = String(body.pass || "");

  const [rlA, rlI] = await Promise.all([
    rateLimit(env, "klant-login-acct", email || "leeg", RL.loginAccount, false),
    rateLimit(env, "klant-login-ip", ip, RL.loginIp, false)
  ]);
  if (rlA.limited) return rateLimitResponse(rlA);
  if (rlI.limited) return rateLimitResponse(rlI);

  const misser = async () => {
    await Promise.all([
      rateLimit(env, "klant-login-acct", email || "leeg", RL.loginAccount, true),
      rateLimit(env, "klant-login-ip", ip, RL.loginIp, true)
    ]);
    // Vertraging houdt het antwoord voor bestaande en niet-bestaande
    // accounts even traag, zodat de timing niets verraadt.
    await new Promise((r) => setTimeout(r, 500));
    return json({ ok: false, error: "E-mailadres of wachtwoord klopt niet." }, 401);
  };

  try {
    // Eerst het formaat controleren, pas daarna zoeken. Toen klantZoek nog
    // een Airtable-formule bouwde, maakte een adres met een apostrof daar een
    // kapotte formule van: een 500 in plaats van een nette afwijzing, en een
    // teken dat je invoer iets deed. Sinds 01-10-2026 zoekt klantZoek in D1
    // met een gebonden parameter (#327); de formaatcontrole blijft, zodat een
    // ongeldig adres net als een onbekend adres door naar misser() valt,
    // inclusief dezelfde vertraging.
    const rec = klantEmailOk(email) ? await klantZoek(env, email) : null;
    if (!rec) return await misser();

    const f = rec.fields || {};
    const res = await verifyPassword(pass, f.PassHash);
    if (!res.ok) return await misser();

    const bezwaar = klantToegangProbleem(f);
    if (bezwaar) return json({ ok: false, code: bezwaar.code, error: bezwaar.bericht }, bezwaar.status);

    // Oude hash tegengekomen? Stilletjes omzetten naar PBKDF2.
    // Afgewacht, want het token draagt een merk van de hash die er straks staat.
    let hash = f.PassHash;
    if (res.legacy) {
      try {
        const nieuw = await hashPassword(pass, env);
        await klantPatch(env, rec.id, { PassHash: nieuw });
        hash = nieuw;
      } catch (e) {
        console.error("[klant] herhashen mislukt, het oude formaat blijft staan :: " + String(e && e.message || e));
      }
    }
    const job = klantPatch(env, rec.id, { LaatsteLogin: new Date().toISOString() })
      .catch((e) => console.error("[klant] laatste login niet bewaard :: " + String(e && e.message || e)));
    if (ctx && ctx.waitUntil) ctx.waitUntil(job); else await job;

    // Schone start (29-10-2026): een testaccount begint bij elke login leeg.
    // Wissen vóór het antwoord, niet in waitUntil: de app laadt Mijn
    // voertuigen meteen na de login, en mag dan niets van de vorige keer zien.
    if (f.SchoneStart === true) await klantSchoneStart(env, email);

    const t = await makeToken(env, email, "klant", f.Naam || email, hash);
    return json({ ok: true, ...t, klant: klantPubliek(rec) });
  } catch (e) {
    return klantFout(e, "Inloggen mislukt.");
  }
}
__name(handleKlantLogin, "handleKlantLogin");

// ── GET /klant/mij ──────────────────────────────────────────────────
async function handleKlantMij(request, env) {
  const p = await klantAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  try {
    const rec = await klantZoek(env, p.u);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    return json({ ok: true, klant: klantPubliek(rec) });
  } catch (e) {
    return klantFout(e, "Ophalen mislukt.");
  }
}
__name(handleKlantMij, "handleKlantMij");

// ── POST /klant/wachtwoord  { huidig, nieuw }  (ingelogd) ───────────
async function handleKlantWachtwoord(request, env) {
  const p = await klantAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "klant-pwwijzig", ip, { limit: 10, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const huidig = String(body.huidig || "");
  const nieuw = String(body.nieuw || "");

  const probleem = klantWachtwoordProbleem(nieuw, p.u);
  if (probleem) return json({ ok: false, error: probleem }, 400);

  try {
    const rec = await klantZoek(env, p.u);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    const res = await verifyPassword(huidig, (rec.fields || {}).PassHash);
    if (!res.ok) {
      await new Promise((r) => setTimeout(r, 500));
      return json({ ok: false, error: "Huidig wachtwoord klopt niet." }, 401);
    }
    // Openstaand herstelverzoek vervalt bij een geslaagde wijziging.
    const hash = await hashPassword(nieuw, env);
    await klantPatch(env, rec.id, {
      PassHash: hash,
      ResetToken: "",
      ResetVerloopt: null
    });
    // Elke andere sessie vervalt; dit toestel krijgt een nieuw token mee.
    const t = await makeToken(env, p.u, "klant", p.l || p.u, hash);
    return json({ ok: true, ...t });
  } catch (e) {
    return klantFout(e, "Wijzigen mislukt.");
  }
}
__name(handleKlantWachtwoord, "handleKlantWachtwoord");

// ── POST /klant/reset-aanvraag  { email } ───────────────────────────
// Stuurt een herstelmail. In Airtable komt alleen de HASH van het token te
// staan: lekt de base ooit uit, dan kan niemand daarmee een account kapen.
async function handleKlantResetAanvraag(request, env) {
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const email = String(body.email || "").trim().toLowerCase();

  // Per adres bewust streng: anders is dit endpoint een manier om iemands
  // mailbox vol te gooien. Tijdens testen kun je het tijdelijk verhogen met
  // de Worker-variabele RL_RESET.
  const rlReset = Math.max(1, Number(env.RL_RESET || 3));
  const [rlA, rlI] = await Promise.all([
    rateLimit(env, "klant-reset-acct", email || "leeg", { limit: rlReset, windowMs: 36e5 }, true),
    rateLimit(env, "klant-reset-ip", ip, { limit: Math.max(10, rlReset * 4), windowMs: 36e5 }, true)
  ]);
  if (rlA.limited) return rateLimitResponse(rlA);
  if (rlI.limited) return rateLimitResponse(rlI);

  if (!env.MAIL_API_KEY || !env.MAIL_FROM)
    return json({ ok: false, error: "mail_not_configured" }, 503);

  // Altijd hetzelfde antwoord, ongeacht of het account bestaat — anders is
  // dit endpoint een gratis controle of iemand klant is.
  const algemeen = json({ ok: true, bericht: "Als dit adres bij ons bekend is, staat er een herstelmail klaar." });
  if (!klantEmailOk(email)) return algemeen;

  try {
    const rec = await klantZoek(env, email);
    if (!rec) return algemeen;

    const token = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const verloopt = new Date(Date.now() + 36e5);   // 1 uur
    await klantPatch(env, rec.id, {
      ResetToken: await sha256hex(token),
      ResetVerloopt: verloopt.toISOString()
    });

    const basis = String(env.APP_BASE_URL || "https://app.pidlane.nl").replace(/\/+$/, "");
    const link = `${basis}/?herstel=${token}`;
    const verstuurd = await klantMailVersturen(env, email, link);
    if (!verstuurd.ok) {
      // Naar buiten toe hetzelfde antwoord als bij een onbekend adres. Gaf dit
      // een 502 mét toelichting, dan was van buitenaf te zien of een adres bij
      // ons bekend is — een mislukte mail kan immers alleen bij een bestaand
      // account gebeuren. Dat is precies de gratis klantcontrole die de rest
      // van deze route juist probeert te voorkomen.
      //
      // De oorzaak gaat niet verloren: hij staat in de Workers Logs, en met een
      // geldig X-Admin-Token krijg je hem hier gewoon te zien.
      try {
        console.error("[klant] herstelmail mislukt (" + verstuurd.status + "): " + (verstuurd.detail || "geen toelichting"));
      } catch (_) {
        /* stil: melden mag de stroom nooit breken */
      }
      if (adminOnly(request, env))
        return json({
          ok: false,
          error: "Versturen van de herstelmail mislukte.",
          detail: "mailprovider " + verstuurd.status + ": " + (verstuurd.detail || "geen toelichting")
        }, 502);
    }
    return algemeen;
  } catch (e) {
    return algemeen;
  }
}
__name(handleKlantResetAanvraag, "handleKlantResetAanvraag");

// Verstuurt via een REST-mailprovider (standaard Resend-formaat). Instelbaar
// met MAIL_API_URL, MAIL_API_KEY en MAIL_FROM. Geen provider = geen herstel
// per mail; gebruik dan /klant/admin-wachtwoord als noodklep.
async function klantMailVersturen(env, email, link, bericht) {
  try {
    const url = env.MAIL_API_URL || "https://api.resend.com/emails";
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.MAIL_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [email],
        subject: bericht ? bericht.onderwerp : "Nieuw wachtwoord instellen voor PidLane",
        text: bericht ? bericht.tekst :
          "Je hebt gevraagd om je PidLane-wachtwoord opnieuw in te stellen.\n\n" +
          link + "\n\n" +
          "Deze link verloopt over een uur en werkt eenmalig.\n" +
          "Heb je dit niet aangevraagd, dan hoef je niets te doen — je huidige " +
          "wachtwoord blijft gewoon geldig.\n"
      })
    });
    if (r.ok) return { ok: true };
    // De reden meenemen. Typische oorzaken: afzenderdomein niet geverifieerd,
    // sleutel zonder verzendrecht, of een adres dat de provider weigert.
    // Zonder deze tekst is een mislukte mail niet te diagnosticeren.
    const tekst = await r.text().catch(() => "");
    try { console.error("[klant] mail " + r.status + " :: " + tekst.slice(0, 300)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    return { ok: false, status: r.status, detail: tekst.slice(0, 250) };
  } catch (e) {
    const det = String(e && e.message || e);
    try { console.error("[klant] mail netwerkfout :: " + det); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    return { ok: false, status: 0, detail: det };
  }
}
__name(klantMailVersturen, "klantMailVersturen");

// ── POST /klant/reset-uitvoeren  { token, pass } ────────────────────
async function handleKlantResetUitvoeren(request, env) {
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "klant-reset-doe", ip, { limit: 10, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const token = String(body.token || "").trim().toLowerCase();
  const pass = String(body.pass || "");

  if (!/^[0-9a-f]{64}$/.test(token))
    return json({ ok: false, error: "Herstellink is ongeldig of verlopen." }, 400);

  try {
    const hash = await sha256hex(token);
    let rec;
    try {
      rec = await atZoek(env, "klanten", "ResetToken", hash);
    } catch (e) {
      try { console.error("[klant] resettoken niet te controleren :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      return json({ ok: false, error: "Controle mislukt." }, 502);
    }
    if (!rec) return json({ ok: false, error: "Herstellink is ongeldig of verlopen." }, 400);

    const f = rec.fields || {};
    const verloopt = Date.parse(f.ResetVerloopt || "");
    if (!isFinite(verloopt) || Date.now() > verloopt) {
      await klantPatch(env, rec.id, { ResetToken: "", ResetVerloopt: null });
      return json({ ok: false, error: "Herstellink is verlopen. Vraag een nieuwe aan." }, 400);
    }

    // Wachtwoordeisen pas hier controleren: eerst moet het token kloppen,
    // anders is dit endpoint een manier om te testen of een token leeft.
    const probleem = klantWachtwoordProbleem(pass, f.Email);
    if (probleem) return json({ ok: false, error: probleem }, 400);

    await klantPatch(env, rec.id, {
      PassHash: await hashPassword(pass, env),
      ResetToken: "",
      ResetVerloopt: null
    });
    return json({ ok: true, bericht: "Wachtwoord is aangepast. Je kunt nu inloggen." });
  } catch (e) {
    return klantFout(e, "Herstellen mislukt.");
  }
}
__name(handleKlantResetUitvoeren, "handleKlantResetUitvoeren");

// ── POST /klant/admin-wachtwoord  { email, pass }  (X-Admin-Token) ──
// Noodklep zolang er geen mailprovider is ingesteld: jij zet handmatig een
// nieuw wachtwoord en geeft dat door. Ook bruikbaar als een klant vastloopt.
async function handleKlantAdminWachtwoord(request, env) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const email = String(body.email || "").trim().toLowerCase();
  const pass = String(body.pass || "");

  if (!klantEmailOk(email)) return json({ ok: false, error: "Ongeldig e-mailadres." }, 400);
  const probleem = klantWachtwoordProbleem(pass, email);
  if (probleem) return json({ ok: false, error: probleem }, 400);

  try {
    const rec = await klantZoek(env, email);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    await klantPatch(env, rec.id, {
      PassHash: await hashPassword(pass, env),
      ResetToken: "",
      ResetVerloopt: null
    });
    return json({ ok: true });
  } catch (e) {
    return klantFout(e, "Wijzigen mislukt.");
  }
}
__name(handleKlantAdminWachtwoord, "handleKlantAdminWachtwoord");

// /klant/saldo-muteer is op 31-07-2026 verwijderd. Die route liet de app zelf
// tokens afboeken, maar afrekenen vanuit de client is een verzoek en geen
// controle. Sinds handleMessages serverzijdig afboekt op echt verbruik was hij
// niet alleen overbodig maar ook een risico: een oude, in de cache achtergebleven
// app-versie zou er dubbel mee boeken. Bijboeken kon er nooit mee — dat kan
// alleen via een geldige activatiecode op /credits/redeem.

// ═══════════════════════════════════════════════════════════════════
// ADMINBEHEER — klantaccounts en activatiecodes
// ═══════════════════════════════════════════════════════════════════
// Voor beheer.html. Alles achter X-Admin-Token.

// ── Auditregel bij een klantrecord ──────────────────────────────────
// WAAROM APART VAN DE WIJZIGING ZELF
// De regel gaat naar het veld `Audit` in de Klanten-tabel. Bestaat dat veld
// niet, dan weigert Airtable de HELE patch met 422 UNKNOWN_FIELD_NAME — dus
// zou een ontbrekend auditveld ook de saldowijziging tegenhouden. Daarom twee
// losse patches, en de belangrijke gaat eerst: de wijziging landt altijd, de
// vastlegging is een poging. Lukt die niet, dan zegt het antwoord dat erbij.
//
// WAAROM "wie" MAAR HALF BETROUWBAAR IS
// Er is één ADMIN_TOKEN en dat draagt geen identiteit. `door` komt uit de
// adminpagina en is dus zelf-opgegeven: het onderscheidt collega's die te
// goeder trouw hun naam invullen, en houdt niemand tegen die dat niet doet.
// Daarom staat dat er letterlijk bij in het antwoord van de pagina — een
// auditregel die betrouwbaarder lijkt dan hij is, is erger dan geen.
async function klantAudit(env, id, tekst, door) {
  const wie = String(door || "").trim().slice(0, 40) || "onbekend";
  const regel = `[${new Date().toISOString().slice(0, 16).replace("T", " ")}] ${wie}: ${tekst}`;
  try {
    // Eerst lezen: een veld kan niet aanvullen, alleen overschrijven.
    const rec = await atHaal(env, "klanten", id);
    if (!rec) return false;
    const oud = String((rec.fields || {}).Audit || "");
    // Nieuwste bovenaan, en afkappen op 4000 tekens: een lange-tekstveld in
    // Airtable is niet oneindig en de oudste regels zijn het minst waard.
    let nieuw = regel + (oud ? "\n" + oud : "");
    if (nieuw.length > 4000) nieuw = nieuw.slice(0, 4000).replace(/\n[^\n]*$/, "\n…ouder afgekapt");
    await klantPatch(env, id, { Audit: nieuw });
    return true;
  } catch (e) {
    return false;   // niet stil: de aanroeper meldt het door aan de pagina
  }
}
__name(klantAudit, "klantAudit");

// ── GET /admin/klanten?q=zoekterm ───────────────────────────────────
async function handleAdminKlantenGet(request, env) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const q = String(new URL(request.url).searchParams.get("q") || "").trim().toLowerCase();

  try {
    // Zoeken met LIKE en een ontsnapte term (d1Zoekterm), niet met een
    // samengeplakte formule: dat was bij Airtable het gat van #142.
    const recs = await atAlle(env, "klanten", {
      waar: q ? `LOWER(COALESCE("Email",'')) LIKE ? ESCAPE '\\' OR LOWER(COALESCE("Naam",'')) LIKE ? ESCAPE '\\'` : "",
      waarden: q ? [d1Zoekterm(q), d1Zoekterm(q)] : [],
      orde: '"Aangemaakt" DESC'
    });
    const klanten = recs.map((rec) => {
      const f = rec.fields || {};
      return {
        id: rec.id,
        email: f.Email || "",
        naam: f.Naam || "",
        saldo: Number(f.Saldo || 0),
        totaal: Number(f.TotaalGekocht || 0),
        status: f.Status || "actief",
        aangemaakt: f.Aangemaakt || "",
        laatsteLogin: f.LaatsteLogin || "",
        heeftReset: !!f.ResetToken,
        ontwikkelaar: f.Ontwikkelaar === true,
        tegoedUit: f.TegoedUit === true,
        schoneStart: f.SchoneStart === true,
        // De verwijderwachtrij. definitiefOp is afgeleid en niet opgeslagen:
        // één bron (VerwijderdOp) plus één termijn (KLANT_BEWAARDAGEN), zodat
        // de pagina niet zelf kan gaan rekenen en er twee antwoorden ontstaan.
        verwijderdOp: f.VerwijderdOp || "",
        definitiefOp: (function () {
          const weg = klantOpruimMoment(f);
          return weg ? weg.toISOString() : "";
        })(),
        audit: f.Audit || ""
      };
    });
    const totaalSaldo = klanten.reduce((s, k) => s + k.saldo, 0);
    return json({ ok: true, klanten, stats: { aantal: klanten.length, totaalSaldo } });
  } catch (e) {
    return klantFout(e, "Ophalen mislukt.");
  }
}
__name(handleAdminKlantenGet, "handleAdminKlantenGet");

// ── POST /admin/klanten  { actie, ... } ─────────────────────────────
async function handleAdminKlantenPost(request, env, ctx) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  let b = {};
  try { b = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b blijft {}, code hieronder valideert */ }
  const actie = String(b.actie || "");
  const id = String(b.id || "");
  // "opruimen" gaat over de hele wachtrij en "aanmaken" maakt het record juist
  // aan; die twee hebben dus geen record-id. Alle andere acties wél, en die eis
  // blijft staan: een ontbrekend id zou daar een PATCH op een willekeurig
  // record worden.
  if (actie !== "opruimen" && actie !== "aanmaken" && !/^rec[A-Za-z0-9]{14}$/.test(id))
    return json({ ok: false, error: "Ongeldig record-id." }, 400);

  try {
    // ── aanmaken: een klantaccount vanuit het beheer ───────────────
    // WAAROM DEZE ER IS
    // Een klant kon alleen zichzelf registreren via /klant/registreer. Dat is
    // het normale pad, maar het dekt de garage niet die aan de telefoon een
    // account wil hebben, en het dekt de beheerder niet die een proefaccount
    // nodig heeft. Die deed dat tot nu toe in Airtable met de hand — en dan
    // staat er een rij zonder Aangemaakt, zonder Status en met een PassHash
    // die niemand kan invullen omdat hashPassword() in de Worker zit.
    //
    // HET WACHTWOORD IS OPTIONEEL, EN DAT IS EEN KEUZE.
    // Zonder wachtwoord bestaat het account wel maar kan er niet op ingelogd
    // worden: er is geen PassHash om tegenaan te vergelijken. De klant zet er
    // zelf een via "wachtwoord vergeten", en dan heeft de beheerder er nooit
    // een gekend. Wie liever meteen een wachtwoord meegeeft, kan dat — het
    // loopt dan door dezelfde eisen als een gewone registratie.
    //
    // Het beginsaldo gaat hier bewust niet door metSaldoSlot(). Het record
    // bestaat op dat moment nog niet, dus er is niets om tegen te botsen: de
    // eerste schrijver is deze. Vanaf de tweede wijziging geldt het slot weer,
    // want dan loopt het via `bijboeken` of `update`.
    if (actie === "aanmaken") {
      const email = String(b.email || "").trim().toLowerCase();
      const naam = String(b.naam || "").trim().slice(0, 80);
      const pass = String(b.pass || "");
      const saldo = Math.round(Number(b.saldo) || 0);
      const status = ["actief", "ongeverifieerd", "geblokkeerd"].includes(String(b.status || "actief"))
        ? String(b.status || "actief") : "";

      if (!klantEmailOk(email)) return json({ ok: false, error: "Vul een geldig e-mailadres in." }, 400);
      if (!status) return json({ ok: false, error: "Onbekende status." }, 400);
      if (!isFinite(saldo) || saldo < 0 || saldo > 1e6) return json({ ok: false, error: "Beginsaldo buiten bereik." }, 400);
      if (pass) {
        const probleem = klantWachtwoordProbleem(pass, email);
        if (probleem) return json({ ok: false, error: probleem }, 400);
      }
      // Airtable dwingt uniekheid niet af. Twee rijen met hetzelfde adres is
      // geen beveiligingsprobleem maar wel een raadsel: login pakt de eerste
      // en jij boekt op de tweede bij.
      if (await klantZoek(env, email))
        return json({ ok: false, error: "Dit e-mailadres is al geregistreerd." }, 409);

      const nu = new Date().toISOString();
      const velden = {
        Email: email, Naam: naam, Saldo: saldo, TotaalGekocht: 0,
        Status: status, Aangemaakt: nu
      };
      if (pass) velden.PassHash = await hashPassword(pass, env);
      let nieuwId = "";
      try {
        nieuwId = (await atMaak(env, "klanten", velden)).id;
      } catch (e) {
        return json({ ok: false, error: "Aanmaken mislukt.", detail: String(e && e.message || e).slice(0, 300) }, 502);
      }
      const vast = nieuwId
        ? await klantAudit(env, nieuwId,
            `account aangemaakt door beheerder (saldo ${saldo}, status ${status}, ` +
            `${pass ? "met" : "zonder"} wachtwoord)`, b.door)
        : false;
      return json({ ok: true, id: nieuwId, email, saldo, status, metWachtwoord: !!pass, vastgelegd: vast }, 201);
    }

    // ── bijboeken: +50 in plaats van "zet op 230" ──────────────────
    // WAAROM SERVER-SIDE EN NIET IN DE PAGINA
    // De pagina zou het oude saldo kunnen optellen en het nieuwe totaal
    // sturen. Maar dat oude saldo komt uit een lijst die minuten geleden is
    // geladen; heeft de klant intussen een analyse gedraaid, dan schrijf je
    // zijn verbruik terug. Hier wordt vlak vóór het schrijven gelezen, en dat
    // scheelt het verschil tussen "een paar milliseconden" en "een kwartier".
    //
    // DOOR HET SALDO-SLOT, EN WAAROM DE VORIGE WAARSCHUWING HIER MISWEES.
    // Er stond dat twee beheerders die op dezelfde seconde bijboeken elkaar
    // konden overschrijven, en dat dat bij één beheerder geen praktisch risico
    // is. Dat klopt allebei, maar het is de verkeerde botsing. De botsing die
    // er wél toe doet is beheerder × klant: je boekt 100 bij op het moment dat
    // de klant een analyse draait. Die analyse leest 30 binnen het slot, boekt
    // af naar 19 en schrijft terug; jij las 30 buiten het slot en schrijft 130.
    // Eén van beide mutaties verdwijnt geruisloos, en welke hangt af van wie
    // het laatst schrijft.
    //
    // Dat is niet theoretisch op het moment dat het het meest voorkomt: een
    // klant belt dat zijn tegoed op is en jij boekt bij terwijl hij het
    // opnieuw probeert. Sinds 02-09-2026 loopt deze route daarom door
    // metSaldoSlot(), net als de AI-afboeking, de activatiecode en het
    // proeftegoed. Dat waren de drie plekken; dit was de vierde die er
    // buitenom ging.
    //
    // TWEE LEZINGEN, EN DAT IS GEEN VERSPILLING. Het slot staat op het
    // e-mailadres en deze route krijgt een record-id binnen, dus het adres
    // moet bekend zijn vóór het slot dicht kan. De eerste fetch haalt dat
    // adres op (en beantwoordt meteen "bestaat deze klant"); het saldo waarmee
    // gerékend wordt komt uit de tweede, binnen het slot. Zou de eerste lezing
    // het saldo leveren, dan stond de race er nog precies zo.
    if (actie === "bijboeken") {
      const d = Math.round(Number(b.delta));
      if (!isFinite(d) || d === 0) return json({ ok: false, error: "Bijboeking moet een getal zijn dat niet 0 is." }, 400);
      if (Math.abs(d) > 1e5) return json({ ok: false, error: "Bijboeking buiten bereik." }, 400);

      const r0 = await atHaal(env, "klanten", id);
      if (!r0) return json({ ok: false, error: "Klant niet gevonden." }, 404);
      const email = String((r0.fields || {}).Email || "").trim();
      // Zonder adres is er geen naamruimte om het slot op te zetten, en dan
      // zou een bijboeking langs de klant heen kunnen schrijven. Weigeren en
      // niet stilletjes buitenom gaan: dat is de fout die hier net weg is.
      if (!email)
        return json({ ok: false, code: "saldo_geen_email", error: "Deze klant heeft geen e-mailadres; het tegoed kan niet veilig gewijzigd worden." }, 409);

      let uitkomst;
      try {
        uitkomst = await metSaldoSlot(env, email, async () => {
          // Verse lezing binnen het slot — dat is de eigenlijke
          // racebeveiliging, niet het slot op zich (zie metSaldoSlot).
          const r1 = await atHaal(env, "klanten", id);
          if (!r1) return { fout: "Klant niet gevonden.", status: 404 };
          const huidig = Number((r1.fields || {}).Saldo || 0);
          const nieuw = huidig + d;
          if (nieuw < 0) return { fout: `Saldo zou ${nieuw} worden; het staat nu op ${huidig}.`, status: 400 };
          if (nieuw > 1e6) return { fout: "Saldo buiten bereik.", status: 400 };
          await klantPatch(env, id, { Saldo: nieuw });
          return { huidig, nieuw };
        });
      } catch (e) {
        // metSaldoSlot gooide zelf: het slot kon niet aangevraagd worden.
        // Dan is doorgaan zonder bescherming precies de race terugbrengen.
        try { console.error("[admin] saldo-slot onbereikbaar bij bijboeken op " + id + " :: " + String(e && e.message || e)); }
        catch (_) { /* stil: melden mag de afhandeling niet breken */ }
        return json({ ok: false, code: "saldo_slot_stuk", error: "Het tegoed kon niet veilig gewijzigd worden. Probeer het zo nog eens." }, 503);
      }
      if (uitkomst.bezet)
        return json({ ok: false, code: "saldo_bezet", error: "Er loopt al een andere tegoedwijziging voor deze klant. Probeer het zo nog eens." }, 409);

      const uit = uitkomst.result || {};
      if (uit.fout) return json({ ok: false, error: uit.fout }, uit.status);
      const huidig = uit.huidig, nieuw = uit.nieuw;
      const vast = await klantAudit(env, id,
        `saldo ${d > 0 ? "+" : ""}${d} (${huidig} → ${nieuw})` + (b.reden ? ` — ${String(b.reden).slice(0, 120)}` : ""),
        b.door);
      // klantAudit schrijft een leesregel bij de klant; het kasboek schrijft
      // dezelfde mutatie als tel-bare rij naast die van de AI-call en de
      // activatiecode. Twee bestemmingen, twee vragen: "wat is er met dit
      // account gebeurd" tegenover "waar zijn de tokens gebleven".
      await tegoedLog(env, ctx, {
        klant: email, soort: "admin-mutatie", credits: nieuw - huidig, saldoNa: nieuw,
        details: `bijgeboekt door ${String(b.door || "onbekend").slice(0, 40)}` +
          (b.reden ? ` — ${String(b.reden).slice(0, 120)}` : "")
      });
      return json({ ok: true, van: huidig, naar: nieuw, vastgelegd: vast });
    }

    // ── update: naam, status, opmerking — en saldo ZETTEN ──────────
    // ZETTEN IS DE GEVAARLIJKE VARIANT, en tot 03-09-2026 was hij ook de
    // enige Saldo-schrijver die buiten het slot om ging. #82 haalde
    // `bijboeken` binnen; `update` bleef er bewust buiten, met het argument
    // dat de beheerder hier een eindbedrag stuurt en er dus niets te rekenen
    // valt. Dat argument dekt de helft. Er wordt hier inderdaad niet
    // gerekend, maar er wordt wél overschreven: draait de klant op dat
    // moment een analyse, dan boekt die binnen het slot af naar 19 en
    // schrijft terug, en deze PATCH zet daar het getal overheen dat de
    // beheerder minuten geleden op zijn scherm zag. De afboeking verdwijnt
    // geruisloos en de klant houdt tokens die hij verbruikt heeft — het
    // spiegelbeeld van #82, en de reden dat #93 bestaat.
    //
    // Sinds #93 loopt het saldogedeelte daarom door metSaldoSlot(), met
    // dezelfde twee lezingen als `bijboeken`: de eerste haalt het
    // e-mailadres op (het slot staat op het adres, deze route krijgt een
    // record-id binnen), de tweede leest binnen het slot het saldo waar
    // tegenaan vergeleken wordt.
    //
    // EN DAT VERGELIJKEN IS HET TWEEDE STUK, want een slot alleen maakt
    // "zetten" niet eerlijk. Het beschermt het schrijven, niet het besluit:
    // de beheerder vormt zijn bedoeling op een getal uit een lijst die
    // minuten oud kan zijn, en de knop rekende hem daar een verschil mee
    // voor. Daarom stuurt de pagina nu mee wát er stond (`saldoWas`).
    // Klopt dat niet meer met wat er binnen het slot gelezen wordt, dan is
    // de bedoeling verlopen: er wordt niet geschreven maar geweigerd, met
    // het verse getal erbij. Zonder `saldoWas` — een oudere pagina, of een
    // aanroep met de hand — gaat het door zoals het ging; het slot
    // beschermt dan nog steeds het schrijven zelf.
    //
    // Status, Naam en Opmerking hebben het slot niet nodig. Ze liften mee in
    // dezelfde PATCH als er ook een saldo in zit: twee losse patches op één
    // record kunnen een half doorgevoerde wijziging achterlaten, en dat is
    // erger dan een paar velden die het slot niet nodig hadden.
    if (actie === "update") {
      const f = {};
      let saldoNieuw = null;
      if (b.saldo !== undefined) {
        const s = Math.round(Number(b.saldo));
        if (!isFinite(s) || s < 0 || s > 1e6) return json({ ok: false, error: "Saldo buiten bereik." }, 400);
        saldoNieuw = s;
      }
      if (b.status !== undefined) {
        if (!["actief", "ongeverifieerd", "geblokkeerd"].includes(String(b.status)))
          return json({ ok: false, error: "Onbekende status." }, 400);
        f.Status = String(b.status);
        // Terugzetten uit de verwijderwachtrij. VerwijderdOp MOET dan leeg,
        // anders staat er een verwijderdatum op een actief account en pikt de
        // opruimronde hem alsnog op zodra iemand de status weer omzet.
        // "verwijderd" staat bewust niet in de lijst hierboven: dat zet je
        // niet met de hand, want dan ontbreekt VerwijderdOp en blijft het
        // record eeuwig in de wachtrij hangen (zie klantWachtrijOpruimen).
        f.VerwijderdOp = null;
      }
      if (b.naam !== undefined) f.Naam = String(b.naam).slice(0, 80);
      // Alleen echt true of false: een "ja" of 1 uit een kapotte pagina zet
      // niemand stil ontwikkelaar. Komt in de auditregel zoals elke wijziging.
      if (b.ontwikkelaar !== undefined) {
        if (b.ontwikkelaar !== true && b.ontwikkelaar !== false) return json({ ok: false, error: "ontwikkelaar is true of false." }, 400);
        f.Ontwikkelaar = b.ontwikkelaar;
      }
      // Schone start: dit account wist bij elke login zijn voertuigen, ritten
      // en rapporten. Zelfde eis van een echte true/false — een "ja" uit een
      // kapotte pagina mag niemands gegevens laten wissen.
      if (b.schoneStart !== undefined) {
        if (b.schoneStart !== true && b.schoneStart !== false) return json({ ok: false, error: "schoneStart is true of false." }, 400);
        f.SchoneStart = b.schoneStart;
      }
      // Tegoed uit: zelfde eis van een echte true/false. Aan kan alleen bij een
      // klant die ontwikkelaar is of het in dit verzoek wordt; Ontwikkelaar
      // uit zet het tegoed meteen weer aan.
      if (b.tegoedUit !== undefined) {
        if (b.tegoedUit !== true && b.tegoedUit !== false) return json({ ok: false, error: "tegoedUit is true of false." }, 400);
        f.TegoedUit = b.tegoedUit;
      }
      if (b.ontwikkelaar === false) f.TegoedUit = false;
      if (f.TegoedUit === true && b.ontwikkelaar !== true) {
        const t0 = await atHaal(env, "klanten", id);
        if (!t0) return json({ ok: false, error: "Klant niet gevonden." }, 404);
        if ((t0.fields || {}).Ontwikkelaar !== true)
          return json({ ok: false, error: "Tegoed uit kan alleen bij een klant met Ontwikkelaar aan." }, 409);
      }
      if (b.opmerking !== undefined) f.Opmerking = String(b.opmerking).slice(0, 2000);
      if (saldoNieuw === null && !Object.keys(f).length)
        return json({ ok: false, error: "Niets om te wijzigen." }, 400);

      // Geen saldo erbij: dit pad raakt geen tegoed en gaat rechtstreeks,
      // precies zoals het altijd ging. Een naamswijziging heeft niets te
      // maken met de afboeking van een analyse en hoeft daar niet op te
      // wachten — en een status omzetten al helemaal niet, want dat is de
      // knop waarmee je een klant deblokkeert.
      if (saldoNieuw === null) {
        await klantPatch(env, id, f);
        const wat = Object.keys(f).map((k) => `${k}=${f[k]}`).join(", ");
        const vast = await klantAudit(env, id, wat, b.door);
        return json({ ok: true, vastgelegd: vast });
      }

      // Vanaf hier gaat er tegoed om. `saldoWas` is optioneel; is hij er,
      // dan is hij de voorwaarde waaronder deze wijziging bedoeld werd.
      let saldoWas = null;
      if (b.saldoWas !== undefined) {
        saldoWas = Math.round(Number(b.saldoWas));
        if (!isFinite(saldoWas) || saldoWas < 0 || saldoWas > 1e6)
          return json({ ok: false, error: "Het meegestuurde oude saldo is geen bruikbaar getal." }, 400);
      }

      const z0 = await atHaal(env, "klanten", id);
      if (!z0) return json({ ok: false, error: "Klant niet gevonden." }, 404);
      const zetEmail = String((z0.fields || {}).Email || "").trim();
      if (!zetEmail)
        return json({ ok: false, code: "saldo_geen_email", error: "Deze klant heeft geen e-mailadres; het tegoed kan niet veilig gewijzigd worden." }, 409);

      let zetUit;
      try {
        zetUit = await metSaldoSlot(env, zetEmail, async () => {
          // Verse lezing binnen het slot — hier hetzelfde als bij
          // bijboeken, alleen wordt er niet mee gerekend maar tegenaan
          // vergeleken.
          const z1 = await atHaal(env, "klanten", id);
          if (!z1) return { fout: "Klant niet gevonden.", status: 404 };
          const huidig = Number((z1.fields || {}).Saldo || 0);
          if (saldoWas !== null && huidig !== saldoWas)
            return {
              fout: `Het saldo staat inmiddels op ${huidig} en niet meer op ${saldoWas}. Er is niets gewijzigd.`,
              status: 409, code: "saldo_verschoven", huidig
            };
          await klantPatch(env, id, Object.assign({}, f, { Saldo: saldoNieuw }));
          return { huidig, nieuw: saldoNieuw };
        });
      } catch (e) {
        // metSaldoSlot gooide zelf: het slot kon niet aangevraagd worden.
        // Doorgaan zonder bescherming is precies de race terugbrengen.
        try { console.error("[admin] saldo-slot onbereikbaar bij zetten op " + id + " :: " + String(e && e.message || e)); }
        catch (_) { /* stil: melden mag de afhandeling niet breken */ }
        return json({ ok: false, code: "saldo_slot_stuk", error: "Het tegoed kon niet veilig gewijzigd worden. Probeer het zo nog eens." }, 503);
      }
      if (zetUit.bezet)
        return json({ ok: false, code: "saldo_bezet", error: "Er loopt al een andere tegoedwijziging voor deze klant. Probeer het zo nog eens." }, 409);

      const zet = zetUit.result || {};
      if (zet.fout) return json({ ok: false, code: zet.code, error: zet.fout, huidig: zet.huidig }, zet.status);

      const delen = Object.keys(f).map((k) => `${k}=${f[k]}`);
      delen.push(`Saldo gezet (${zet.huidig} \u2192 ${zet.nieuw})`);
      const vastZet = await klantAudit(env, id, delen.join(", "), b.door);
      // Ook als het getal niet beweegt: hier is bewust op een eindbedrag gezet,
      // en d\u00e1t een beheerder aan dit saldo zat is precies wat je later terug
      // wilt kunnen vinden. Anders dan bij het proeftegoed is een regel met
      // Credits 0 hier dus geen ruis maar de mutatie zelf.
      await tegoedLog(env, ctx, {
        klant: zetEmail, soort: "admin-mutatie", credits: zet.nieuw - zet.huidig, saldoNa: zet.nieuw,
        details: `saldo gezet op ${zet.nieuw} (was ${zet.huidig}) door ${String(b.door || "onbekend").slice(0, 40)}`
      });
      return json({ ok: true, van: zet.huidig, naar: zet.nieuw, vastgelegd: vastZet });
    }

    if (actie === "wachtwoord") {
      const pass = String(b.pass || "");
      const probleem = klantWachtwoordProbleem(pass, "");
      if (probleem) return json({ ok: false, error: probleem }, 400);
      await klantPatch(env, id, {
        PassHash: await hashPassword(pass, env),
        ResetToken: "",
        ResetVerloopt: null
      });
      const vast = await klantAudit(env, id, "wachtwoord door beheerder gezet", b.door);
      return json({ ok: true, vastgelegd: vast });
    }

    // ── nu opruimen ────────────────────────────────────────────────
    // Dezelfde functie die de cron draait, met de hand aangeroepen. Wist
    // alleen wat de termijn al voorbij is; wie er nog in zit blijft staan.
    // Vandaar dat het antwoord alle drie de emmers teruggeeft — anders lijkt
    // "0 gewist" op een storing terwijl er gewoon niets rijp was.
    if (actie === "opruimen") {
      const uit = await klantWachtrijOpruimen(env, new Date());
      return json({ ok: true, ...uit, bewaardagen: KLANT_BEWAARDAGEN });
    }

    if (actie === "verwijder") {
      if (!await atWis(env, "klanten", id)) return json({ ok: false, error: "Klant niet gevonden." }, 404);
      return json({ ok: true });
    }

    return json({ ok: false, error: "Onbekende actie." }, 400);
  } catch (e) {
    return klantFout(e, "Bewerking mislukt.");
  }
}
__name(handleAdminKlantenPost, "handleAdminKlantenPost");

// ── GET /admin/codes?status=alle|open|gebruikt ───────────────────────
async function handleAdminCodesGet(request, env) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const sp = new URL(request.url).searchParams;
  const status = String(sp.get("status") || "alle");

  try {
    const recs = await atAlle(env, "codes", {
      waar: status === "open" ? 'COALESCE("Gebruikt",0) = 0' : status === "gebruikt" ? '"Gebruikt" = 1' : "",
      orde: '"Aangemaakt" DESC'
    });
    const codes = recs.map((rec) => {
      const f = rec.fields || {};
      return {
        id: rec.id,
        code: f.Code || "",
        credits: Number(f.Credits || 0),
        gebruikt: f.Gebruikt === true,
        gebruiktOp: f.GebruiktOp || "",
        gebruiktDoor: f.GebruiktDoor || "",
        batch: f.Batch || "",
        waarde: Number(f.Waarde || 0),
        vervalt: f.Vervalt || ""
      };
    });
    const open = codes.filter((c) => !c.gebruikt);
    const gebruikt = codes.filter((c) => c.gebruikt);
    return json({
      ok: true,
      codes,
      stats: {
        totaal: codes.length,
        open: open.length,
        gebruikt: gebruikt.length,
        openCredits: open.reduce((s, c) => s + c.credits, 0),
        omzet: gebruikt.reduce((s, c) => s + c.waarde, 0)
      }
    });
  } catch (e) {
    return klantFout(e, "Ophalen mislukt.");
  }
}
__name(handleAdminCodesGet, "handleAdminCodesGet");

// Tekenset zonder I, L, O, 0 en 1 — die worden verkeerd overgetypt.
var CODE_TEKENS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function maakActivatieCode() {
  const b = crypto.getRandomValues(new Uint8Array(10));
  let s = "PIDL-";
  for (let i = 0; i < 10; i++) {
    if (i === 4) s += "-";
    s += CODE_TEKENS[b[i] % CODE_TEKENS.length];
  }
  return s;
}
__name(maakActivatieCode, "maakActivatieCode");

// ── POST /admin/codes  { actie:'genereer'|'verwijder', ... } ─────────
async function handleAdminCodesPost(request, env) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  let b = {};
  try { b = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b blijft {}, code hieronder valideert */ }
  const actie = String(b.actie || "");

  try {
    if (actie === "verwijder") {
      const id = String(b.id || "");
      if (!/^rec[A-Za-z0-9]{14}$/.test(id)) return json({ ok: false, error: "Ongeldig record-id." }, 400);
      if (!await atWis(env, "codes", id)) return json({ ok: false, error: "Code niet gevonden." }, 404);
      return json({ ok: true });
    }

    if (actie === "genereer") {
      const aantal = Math.round(Number(b.aantal) || 0);
      const credits = Math.round(Number(b.credits) || 0);
      const prijs = Number(b.prijs) || 0;
      const batch = String(b.batch || "").trim().slice(0, 60) ||
        new Date().toISOString().slice(0, 10) + "-batch";
      const vervalt = String(b.vervalt || "").trim();

      if (aantal < 1 || aantal > 200) return json({ ok: false, error: "Aantal moet tussen 1 en 200 liggen." }, 400);
      if (credits < 1 || credits > 100000) return json({ ok: false, error: "Tokens per code buiten bereik." }, 400);
      if (vervalt && !/^\d{4}-\d{2}-\d{2}$/.test(vervalt))
        return json({ ok: false, error: "Vervaldatum moet JJJJ-MM-DD zijn." }, 400);

      const nu = new Date().toISOString();
      const nieuw = [];
      const gezien = new Set();
      while (nieuw.length < aantal) {
        const c = maakActivatieCode();
        if (gezien.has(c)) continue;
        gezien.add(c);
        nieuw.push(c);
      }

      // Airtable neemt maximaal 10 records per verzoek betrouwbaar aan bij
      // create; we doen 10 per keer zodat een grote batch niet halverwege
      // afbreekt op een limiet.
      const gemaakt = [];
      for (const code of nieuw) {
        try {
          const rec = await atMaak(env, "codes", Object.assign(
            { Code: code, Credits: credits, Gebruikt: false, Batch: batch, Aangemaakt: nu },
            prijs > 0 ? { Waarde: prijs } : {},
            vervalt ? { Vervalt: vervalt } : {}
          ));
          gemaakt.push((rec.fields || {}).Code);
        } catch (e) {
          return json({
            ok: false,
            error: `Aanmaken gestopt na ${gemaakt.length} codes. De al aangemaakte codes zijn geldig.`,
            codes: gemaakt,
            detail: String(e && e.message || e).slice(0, 300)
          }, 502);
        }
      }

      return json({ ok: true, aantal: gemaakt.length, batch, credits, prijs, codes: gemaakt });
    }

    return json({ ok: false, error: "Onbekende actie." }, 400);
  } catch (e) {
    return klantFout(e, "Bewerking mislukt.");
  }
}
__name(handleAdminCodesPost, "handleAdminCodesPost");

// ═══════════════════════════════════════════════════════════════════
// ADMINBROWSER — Airtable-tabellen lezen, bijwerken en wissen
// ═══════════════════════════════════════════════════════════════════
// WAAROM DIT ER IS
// Er waren drie leesroutes voor het beheer (klanten, codes, gebruikers) en
// geen enkele voor het logboek of het veldlab. Wie wilde weten wat de app de
// afgelopen week gemeld had, moest in Airtable zelf gaan kijken — en dat is
// precies het moment waarop iemand met een browsersessie in de verkeerde base
// belandt. Deze route leest élke tabel die het beheer nodig heeft, achter
// dezelfde ADMIN_TOKEN, en geeft de ruwe velden terug zodat de pagina er zelf
// een lijst of een grafiek van kan maken.
//
// WAAROM EEN WITTE LIJST EN GEEN VRIJE base/table-PARAMETER
// Een route die elke base en elke tabelnaam aanneemt die je erin stopt, is met
// één gelekte ADMIN_TOKEN een sleutel tot het hele Airtable-account — ook tot
// bases die niets met PidLane te maken hebben. De sleutels hieronder wijzen
// naar dezelfde DEFAULTS/env-namen die de rest van de Worker gebruikt; er is
// geen manier om er iets anders in te schuiven.
//
// WAAROM SOMMIGE VELDEN NIET TE SCHRIJVEN ZIJN
// `beschermd` is geen netheid maar een grendel. Saldo hoort door
// metSaldoSlot() (zie #82 en #93): een PATCH langs deze route heen zou precies
// de race terugbrengen die daar is dichtgezet. PassHash hoort door
// hashPassword(); een ruwe waarde die je hier intikt zou een wachtwoordhash
// zijn die op niets slaat, en dan kan niemand meer inloggen. Email is de
// sleutel waarop het saldoslot staat en waarop klantZoek() zoekt.
//
// `geheim` gaat de andere kant op: die velden gáán niet mee naar de pagina.
// Een hash en een resettoken zijn genoeg om een account over te nemen, en een
// beheerpagina hoort ze niet in beeld te hebben — ook niet "even kijken".
var ADMIN_BRONNEN = {
  // ── D1-bronnen (#262) ───────────────────────────────────────────
  // `motor: "d1"` zegt waar de rijen vandaan komen. De antwoordvorm van
  // /admin/tabel blijft exact gelijk aan die van de Airtable-bronnen, zodat
  // beheer.html geen onderscheid hoeft te kennen: dezelfde lijst, dezelfde
  // knoppen, andere bewaarplaats.
  log: {
    naam: "Logboek (app)", motor: "d1", d1: "logregels", idveld: "id",
    sorteer: "ontvangen",
    zoekvelden: ["Message", "Type", "User", "Merk", "AppVersion", "SessionId", "Outcome", "Repro"],
    // `id` telt zichzelf op en `ontvangen` is de enige tijd die niet van een
    // telefoon komt. Allebei met de hand kunnen bijstellen zou de volgorde
    // van een rit onbetrouwbaar maken, en dat is juist waarvoor hij er staat.
    schrijven: true, beschermd: ["id", "ontvangen"], geheim: []
  },
  sessies: {
    naam: "Ritten (afgeleid)", motor: "d1", d1: "sessies", idveld: "SessionId",
    sorteer: "begonnen",
    zoekvelden: ["SessionId", "Merk", "RecordType", "issues"],
    // Een view bewaart niets: deze rijen wórden berekend uit logregels. Ze
    // kunnen dus niet uit de pas lopen met de regels eronder, en met de hand
    // bijstellen zou betekenen dat je een uitkomst verzint.
    schrijven: false, beschermd: [], geheim: []
  },
  bevindingen: {
    naam: "Bevindingen (afgeleid)", motor: "d1", d1: "bevindingen", idveld: "id",
    sorteer: "ontvangen",
    zoekvelden: ["Message", "SessionId", "Outcome", "Repro", "Adapter"],
    schrijven: false, beschermd: [], geheim: []
  },
  ritverslag: {
    naam: "Ritverslagen", motor: "d1", d1: "ritverslag", idveld: "id",
    sorteer: "start",
    zoekvelden: ["id", "merk", "model", "versie"],
    schrijven: false, beschermd: [], geheim: []
  },
  ritantwoord: {
    naam: "Ritvragen: antwoorden", motor: "d1", d1: "rit_antwoord", idveld: "id",
    sorteer: "gezet",
    zoekvelden: ["rit_id", "vraag", "issue", "uitkomst"],
    schrijven: false, beschermd: [], geheim: []
  },
  // ── Sinds 01-10-2026 ook in D1 (#327) ─────────────────────────────
  // Tot dan Airtable-bronnen. `at` is de sleutel in D1_TABELLEN: de handler
  // laat d1Tabel() de tabel aanmaken en eenmalig overzetten, ook als beheer
  // hem opent vóór er een klant langs is geweest. `recId`: het id is een
  // Airtable-rec-id (tekst), geen oplopend getal. `id` en `rij_gemaakt` zijn
  // overal beschermd: dat zijn de sleutel en het aanmaakmoment van de rij.
  veldlab: {
    naam: "Veldlab (meetwaarden)", motor: "d1", d1: "veldlab_sessies", at: "veldlab",
    idveld: "id", recId: true, sorteer: "Datum",
    zoekvelden: ["SessieID", "Merk", "Model", "Verdict", "Quality"],
    schrijven: true, beschermd: ["id", "rij_gemaakt"], geheim: []
  },
  referentie: {
    naam: "Referentiewaarden", motor: "d1", d1: "referentie", at: "referentie",
    idveld: "id", recId: true, sorteer: "Bijgewerkt",
    zoekvelden: ["RefID", "Merk", "Model"],
    schrijven: true, beschermd: ["id", "rij_gemaakt"], geheim: []
  },
  klanten: {
    naam: "Klanten", motor: "d1", d1: "klanten", at: "klanten",
    idveld: "id", recId: true, sorteer: "Aangemaakt",
    zoekvelden: ["Email", "Naam", "Status"],
    schrijven: true,
    beschermd: ["id", "rij_gemaakt", "Saldo", "PassHash", "ResetToken", "ResetVerloopt", "Email"],
    geheim: ["PassHash", "ResetToken"]
  },
  codes: {
    naam: "Activatiecodes", motor: "d1", d1: "tegoedcodes", at: "codes",
    idveld: "id", recId: true, sorteer: "Aangemaakt",
    zoekvelden: ["Code", "Batch", "GebruiktDoor"],
    schrijven: true, beschermd: ["id", "rij_gemaakt"], geheim: []
  },
  kasboek: {
    naam: "Kasboek (tokenmutaties)", motor: "d1", d1: "kasboek", at: "kasboek",
    idveld: "id", recId: true, sorteer: "Moment",
    zoekvelden: ["Klant", "Soort", "Model", "Details"],
    // BEWUST NIET SCHRIJFBAAR, en dat is geen netheid. Het kasboek bestaat om
    // één vraag te beantwoorden: waar zijn die tokens gebleven (#83). Een
    // tabel waarin je met de hand een regel kunt bijstellen of weghalen kan
    // die vraag per definitie niet meer beantwoorden — dan bewijst hij alleen
    // nog wat er in staat. Regels komen uitsluitend uit tegoedLog().
    schrijven: false, beschermd: [], geheim: []
  },
  users: {
    naam: "Gebruikers", motor: "d1", d1: "gebruikers", at: "gebruikers",
    idveld: "id", recId: true, sorteer: "",
    zoekvelden: ["User", "Label", "Role"],
    schrijven: true, beschermd: ["id", "rij_gemaakt", "PassHash", "User"], geheim: ["PassHash"]
  },
  config: {
    naam: "AppConfig", motor: "d1", d1: "app_config", idveld: "sleutel",
    sorteer: "bijgewerkt",
    zoekvelden: ["sleutel", "omschrijving"],
    // Bewust niet schrijfbaar: /api/config keurt de sleutel en de lengte en
    // bewaart de waarde als JSON. Een wijziging hierlangs slaat die keuring
    // over, en een kale tekst in `waarde` leest de app dan niet meer zoals
    // bedoeld. Wijzigen doe je op de configkaart.
    schrijven: false, beschermd: [], geheim: []
  }
};

function adminBron(env, sleutel) {
  const def = ADMIN_BRONNEN[String(sleutel || "")];
  if (!def) return null;
  // Sinds 01-10-2026 (#327) is elke bron een D1-bron; de Airtable-motor die
  // hier naast stond is weg. `table` blijft gevuld omdat het antwoord van
  // /admin/tabel hem noemt en beheer.html hem toont.
  return { def, motor: "d1", db: env.LOGDB, table: def.d1 };
}
__name(adminBron, "adminBron");

// Geheime velden verlaten de Worker niet. Niet leeglaten maar vervangen: dan
// ziet de beheerder dát er een hash staat (en dus dat de klant kan inloggen)
// zonder de hash zelf te krijgen.
function bronMasker(def, fields) {
  const uit = {};
  const geheim = def.geheim || [];
  for (const k of Object.keys(fields || {})) {
    if (geheim.indexOf(k) >= 0) {
      const v = fields[k];
      uit[k] = v === undefined || v === null || v === "" ? "" : "••• verborgen";
      continue;
    }
    uit[k] = fields[k];
  }
  return uit;
}
__name(bronMasker, "bronMasker");

// Wat er geschreven mag worden, staat in adminD1Schrijf(): alleen kolommen
// die in de tabel bestaan, en niets uit `beschermd` of `geheim`. Hier stond
// tot 01-10-2026 bronSchrijfProbleem() voor de Airtable-motor (#327).

// ═════════════════════════════════════════════════════════════════
//  DE D1-KANT VAN /admin/tabel (#262, #260)
// ──────────────────────────────────────────────────────────────────
//  WAAROM HIER GEEN TWEEDE ROUTE NAAST STAAT. beheer.html kent één manier om
//  een tabel te tonen, te doorzoeken en te wissen. Een aparte /d1/-route zou
//  dezelfde pagina twee keer laten bestaan, en dan is de vraag welke van de
//  twee de waarheid toont. Dus: dezelfde route, dezelfde antwoordvorm, alleen
//  een andere motor eronder.
//
//  WAT ER VEILIG MOET ZIJN. In een SQL-tekst mag niets terechtkomen wat van
//  buiten komt. Kolomnamen komen daarom uit d1Kolommen() — dus uit de tabel
//  zelf — en alles wat de beheerder intikt gaat als parameter mee. Een
//  sorteerveld dat niet bestaat wordt genegeerd in plaats van geweigerd: de
//  gegevens zijn er dan wel, alleen de volgorde niet, en dat zegt het antwoord
//  erbij. Diezelfde keuze maakt de Airtable-tak hieronder ook.
// ══════════════════════════════════════════════════════════════════

// LIKE ziet % en _ als jokers. Wie op "100%" zoekt bedoelt dat niet, dus ze
// worden ontsnapt en de query krijgt ESCAPE mee.
function d1Zoekterm(q) {
  return "%" + String(q).replace(/[\\%_]/g, (t) => "\\" + t) + "%";
}
__name(d1Zoekterm, "d1Zoekterm");

async function adminD1Lees(b, sp) {
  const kol = await d1Kolommen(b.db, b.def.d1);
  const limiet = Math.min(100, Math.max(1, Math.round(Number(sp.get("limiet")) || 50)));
  const offset = Math.max(0, Math.round(Number(sp.get("offset")) || 0));
  const q = String(sp.get("q") || "").trim().toLowerCase();
  const veld = String(sp.get("veld") || "").trim();
  const gevraagd = String(sp.get("sorteer") || b.def.sorteer || "").trim();
  const richting = String(sp.get("richting") || "desc") === "asc" ? "ASC" : "DESC";

  const waarden = [];
  let waar = "";
  if (q) {
    // Alleen zoeken in kolommen die er werkelijk zijn. Een zoekveld dat in de
    // lijst staat maar niet in de tabel zou anders de hele query breken.
    const zoekIn = (veld ? [veld] : (b.def.zoekvelden || [])).filter((v) => kol.has(v));
    if (zoekIn.length) {
      waar = " WHERE " + zoekIn.map((v) => `LOWER(COALESCE(${v},'')) LIKE ? ESCAPE '\\'`).join(" OR ");
      for (const _ of zoekIn) waarden.push(d1Zoekterm(q));
    } else if (veld) {
      return { fout: `Het veld "${veld.slice(0, 40)}" bestaat niet in deze bron.` };
    }
  }
  const gesorteerd = kol.has(gevraagd);
  const orde = gesorteerd ? ` ORDER BY ${gevraagd} ${richting}` : "";

  // Eén rij meer opvragen dan gevraagd: dan weet je of er een volgende pagina
  // is zonder er een COUNT(*) over de hele tabel voor te doen.
  const r = await b.db.prepare(
    `SELECT * FROM ${b.def.d1}${waar}${orde} LIMIT ? OFFSET ?`
  ).bind(...waarden, limiet + 1, offset).all();

  const rijen = ((r && r.results) || []).slice(0, limiet);
  const meer = ((r && r.results) || []).length > limiet;
  const idveld = b.def.idveld || "id";
  const records = rijen.map((rij) => {
    const velden = {};
    for (const k of Object.keys(rij)) {
      if (rij[k] === null) continue;   // net als Airtable: leeg veld = geen veld
      velden[k] = rij[k];
    }
    return {
      id: String(rij[idveld] === undefined || rij[idveld] === null ? "" : rij[idveld]),
      createdTime: rij.ontvangen || rij.Gewijzigd || rij.begonnen || rij.rij_gemaakt || "",
      fields: bronMasker(b.def, velden)
    };
  });
  return {
    records,
    // De volledige kolomlijst, niet de unie van wat er toevallig gevuld was:
    // een kolom die in deze pagina overal leeg is hoort wél in de kop te staan.
    velden: [...kol],
    offset: meer ? String(offset + limiet) : "",
    gesorteerd, sorteer: gesorteerd ? gevraagd : ""
  };
}
__name(adminD1Lees, "adminD1Lees");

// Een id uit een D1-tabel is een geheel getal (of, bij de afgeleide ritten, de
// SessionId). Alleen het eerste geval is schrijfbaar, dus hier volstaat een
// getalcontrole — en die is streng, want dit getal gaat in een WHERE.
function d1Id(v, def) {
  // De tabellen die uit Airtable kwamen (#327) houden hun rec-id als sleutel.
  if (def && def.recId) return /^rec[A-Za-z0-9]{14}$/.test(String(v)) ? String(v) : null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}
__name(d1Id, "d1Id");

// ── De schrijfkant van een D1-bron ─────────────────────────────────
//  `wijzig` en `wis` doen wat ze bij Airtable ook deden. `opruimen` is nieuw
//  en bestaat omdat het bij Airtable niet kón: daar was wissen een API-call
//  per tien rijen uit een maandquotum, hier is het één statement.
//
//  OPRUIMEN DRAAIT STANDAARD PROEF. Een bulkwis zonder terugweg hoort niet het
//  makkelijkste pad te zijn: zonder `proef:false` telt hij alleen hoeveel
//  rijen zouden sneuvelen. Een vergissing kost je dan een getal en geen rit.
//
//  EN HIJ LAAT UITKOMSTEN STAAN. Een regel met een Outcome is het antwoord op
//  een issue — dat is precies waar de rit voor gemaakt is (#257). Die gaat
//  alleen weg als je er met zoveel woorden om vraagt.
async function adminD1Schrijf(b, actie, body) {
  const kol = await d1Kolommen(b.db, b.def.d1);
  const verboden = (b.def.beschermd || []).concat(b.def.geheim || []);

  if (actie === "wijzig") {
    const id = d1Id(body.id, b.def);
    if (id === null) return json({ ok: false, error: "Ongeldig record-id." }, 400);
    const velden = body.velden;
    if (!velden || typeof velden !== "object" || Array.isArray(velden))
      return json({ ok: false, error: "Geen velden om te schrijven." }, 400);
    const namen = Object.keys(velden);
    if (!namen.length) return json({ ok: false, error: "Geen velden om te schrijven." }, 400);
    for (const n of namen) {
      if (!kol.has(n)) return json({ ok: false, error: `Het veld "${String(n).slice(0, 40)}" bestaat niet in deze bron.` }, 400);
      if (verboden.indexOf(n) >= 0)
        return json({ ok: false, error: `Het veld "${n}" is hier afgeschermd.` }, 400);
    }
    const zet = namen.map((n) => `${n} = ?`).join(", ");
    const waarden = namen.map((n) => {
      const v = velden[n];
      if (v === null || v === undefined) return null;
      if (typeof v === "boolean") return v ? 1 : 0;
      if (typeof v === "number") return v;
      return typeof v === "object" ? JSON.stringify(v) : String(v);
    });
    await b.db.prepare(`UPDATE ${b.def.d1} SET ${zet} WHERE ${b.def.idveld || "id"} = ?`)
      .bind(...waarden, id).run();
    const rij = await b.db.prepare(`SELECT * FROM ${b.def.d1} WHERE ${b.def.idveld || "id"} = ?`)
      .bind(id).first();
    if (!rij) return json({ ok: false, error: "Die rij bestaat niet (meer)." }, 404);
    return json({ ok: true, id: String(id), velden: bronMasker(b.def, rij) });
  }

  if (actie === "wis") {
    const ruw = Array.isArray(body.ids) ? body.ids : (body.id ? [body.id] : []);
    if (!ruw.length) return json({ ok: false, error: "Geen record-id opgegeven." }, 400);
    // Airtable kapte op tien af omdat dat zijn grens was; die is hier weg.
    // Een bovengrens blijft staan als rem, en te veel ineens wordt geweigerd
    // in plaats van stil afgekapt — half wissen is het ergste antwoord.
    if (ruw.length > 200) return json({ ok: false, error: "Maximaal 200 rijen per keer wissen; gebruik Opruimen voor meer." }, 400);
    const ids = [];
    for (const v of ruw) {
      const n = d1Id(v, b.def);
      if (n === null) return json({ ok: false, error: "Ongeldig record-id: " + String(v).slice(0, 24) }, 400);
      ids.push(n);
    }
    const gaten = ids.map(() => "?").join(",");
    const r = await b.db.prepare(`DELETE FROM ${b.def.d1} WHERE ${b.def.idveld || "id"} IN (${gaten})`)
      .bind(...ids).run();
    return json({ ok: true, gewist: ids.map(String), aantal: (r && r.meta && r.meta.changes) || ids.length });
  }

  if (actie === "opruimen") {
    const regel = (body.regel && typeof body.regel === "object") ? body.regel : {};
    const proef = body.proef !== false;
    const waar = [];
    const waarden = [];

    if (regel.sessie && kol.has("SessionId")) {
      waar.push("SessionId = ?");
      waarden.push(String(regel.sessie));
    }
    if (regel.type && kol.has("Type")) {
      waar.push("Type = ?");
      waarden.push(String(regel.type));
    }
    const dagen = Number(regel.ouderDanDagen);
    if (Number.isFinite(dagen) && dagen >= 0 && kol.has("ontvangen")) {
      waar.push("ontvangen < ?");
      waarden.push(new Date(Date.now() - dagen * 864e5).toISOString());
    }
    if (!waar.length)
      return json({ ok: false, error: "Geef minstens één regel op: sessie, type of ouderDanDagen." }, 400);

    // De uitkomsten zijn het antwoord op een issue; die staan er niet voor
    // niets. Ze gaan alleen mee als er expliciet om gevraagd wordt.
    if (body.ookUitkomsten !== true && kol.has("Outcome"))
      waar.push("(Outcome IS NULL OR Outcome = '')");

    const voorwaarde = waar.join(" AND ");
    const tel = await b.db.prepare(`SELECT COUNT(*) AS n FROM ${b.def.d1} WHERE ${voorwaarde}`)
      .bind(...waarden).first();
    const aantal = (tel && tel.n) || 0;
    if (proef)
      return json({ ok: true, proef: true, aantal, regel,
        hint: aantal ? "Stuur dezelfde aanvraag met proef:false om dit werkelijk te wissen." : "Er is niets dat hieraan voldoet." });

    await b.db.prepare(`DELETE FROM ${b.def.d1} WHERE ${voorwaarde}`).bind(...waarden).run();
    return json({ ok: true, proef: false, aantal, regel });
  }

  return json({ ok: false, error: "Onbekende actie." }, 400);
}
__name(adminD1Schrijf, "adminD1Schrijf");

// ── GET /admin/tabel?bron=log&limiet=50&offset=…&q=…&veld=…&sorteer=… ──
async function handleAdminTabelGet(request, env) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);

  const sp = new URL(request.url).searchParams;
  const sleutel = String(sp.get("bron") || "");
  const b = adminBron(env, sleutel);
  if (!b) return json({ ok: false, error: "Onbekende bron.", bronnen: Object.keys(ADMIN_BRONNEN) }, 400);
  if (!b.db) return json({ ok: false, error: "no_logdb" }, 500);
  try {
    // Een tabel die uit Airtable komt, bestaat pas na zijn eerste aanroep.
    // Opent beheer hem eerder, dan wordt hij hier aangemaakt en overgezet.
    if (b.def.at) await d1Tabel(env, b.def.at);
    const uit = await adminD1Lees(b, sp);
    if (uit.fout) return json({ ok: false, error: uit.fout }, 400);
    return json({
      ok: true, bron: sleutel, naam: b.def.naam, tabel: b.table, motor: "d1",
      records: uit.records, velden: uit.velden, offset: uit.offset,
      gesorteerd: uit.gesorteerd, sorteer: uit.sorteer,
      schrijven: !!b.def.schrijven, beschermd: b.def.beschermd || [], geheim: b.def.geheim || []
    });
  } catch (e) {
    return json({ ok: false, error: "d1_lezen_mislukt", detail: String(e && e.message || e) }, 502);
  }
}
__name(handleAdminTabelGet, "handleAdminTabelGet");

// ── POST /admin/tabel  { bron, actie:'wijzig'|'wis', id|ids, velden } ──
async function handleAdminTabelPost(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = await adminWriteLimited(env, ip);
  if (rl.limited) return rateLimitResponse(rl);
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);

  let b0 = {};
  try { b0 = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b0 blijft {}, hieronder gevalideerd */ }
  const sleutel = String(b0.bron || "");
  const b = adminBron(env, sleutel);
  if (!b) return json({ ok: false, error: "Onbekende bron.", bronnen: Object.keys(ADMIN_BRONNEN) }, 400);
  if (!b.def.schrijven) return json({ ok: false, error: `De bron "${b.def.naam}" is alleen-lezen.` }, 403);
  if (!b.db) return json({ ok: false, error: "no_logdb" }, 500);

  const actie = String(b0.actie || "");
  try {
    if (b.def.at) await d1Tabel(env, b.def.at);
    return await adminD1Schrijf(b, actie, b0);
  } catch (e) {
    return json({ ok: false, error: "d1_schrijven_mislukt", detail: String(e && e.message || e) }, 502);
  }
}
__name(handleAdminTabelPost, "handleAdminTabelPost");

// ═════════════════════════════════════════════════════════════════
//  /admin/d1 — DE DATABASE ALS GEHEEL (beheer.html, 24-09-2026)
// ──────────────────────────────────────────────────────────────────
//  WAAROM NAAST /admin/tabel EN NIET ERIN. /admin/tabel toont één bron als
//  lijst: bladeren, zoeken, een rij wijzigen. Wat hier staat zijn vragen over
//  de hele database — hoeveel, sinds wanneer, wat is er per dag binnengekomen,
//  wat deed deze ene rit. Dat in /admin/tabel proppen maakt van één route
//  met één antwoordvorm er een met vijf.
//
//  DE CIJFERS TELLEN DE HELE TABEL. Het logboek in beheer.html telde tot nu
//  toe wat er opgehaald was, en zei dat er eerlijk onder. Hier rekent SQLite
//  over alle rijen; het verschil staat in de pagina bij de grafiek.
//
//  DE SQL-CONSOLE LEEST ALLEEN, en dat rust op twee dingen tegelijk:
//   1. de vraag wordt als subquery ingepakt: SELECT * FROM (<vraag>) LIMIT n.
//      Een DELETE, UPDATE of een tweede statement is daar een syntaxfout, want
//      in een subquery past alleen een SELECT;
//   2. daarvóór wordt de tekst zonder tekstwaarden en commentaar gelezen, en
//      weigert elk schrijfwoord. Een woord in een tekstwaarde ('%DELETE%')
//      telt dus niet mee, een woord in commentaar ook niet.
//  Eén van de twee zou genoeg moeten zijn. Het tweede staat er omdat "zou
//  genoeg moeten zijn" bij een database met ritgegevens niet genoeg is.
// ══════════════════════════════════════════════════════════════════
var D1_SQL_MAX_TEKST = 4e3;
var D1_SQL_MAX_RIJEN = 500;
var D1_RIT_MAX = 5e3;
var D1_SQL_VERBODEN = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|ANALYZE|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|TRANSACTION|LOAD_EXTENSION)\b|\bREPLACE\s+INTO\b/i;

// De vraag zonder tekstwaarden, aangehaalde namen en commentaar. Eén keer van
// links naar rechts, en niet met een paar replace()-regels achter elkaar: dan
// kan een apostrof in commentaar ("-- it's") een tekstwaarde openen die tot
// ver voorbij het commentaar doorloopt, en precies daar zou een schrijfwoord
// zich kunnen verstoppen. Geeft null als een tekstwaarde of commentaarblok
// niet gesloten wordt — dan is niet te zeggen wat SQLite ervan maakt.
function d1SqlSkelet(sql) {
  const s = String(sql);
  let uit = "";
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const d = s[i + 1];
    if (c === "'" || c === '"' || c === "`" || c === "[") {
      const eind = c === "[" ? "]" : c;
      let j = i + 1;
      for (;;) {
        if (j >= s.length) return null;
        if (s[j] === eind) {
          // '' binnen '...' is een ontsnapte apostrof, geen einde.
          if (eind !== "]" && s[j + 1] === eind) { j += 2; continue; }
          break;
        }
        j++;
      }
      uit += c === "'" ? " '' " : " n ";
      i = j + 1;
      continue;
    }
    if (c === "-" && d === "-") {
      const j = s.indexOf("\n", i);
      uit += " ";
      i = j < 0 ? s.length : j + 1;
      continue;
    }
    if (c === "/" && d === "*") {
      const j = s.indexOf("*/", i + 2);
      if (j < 0) return null;
      uit += " ";
      i = j + 2;
      continue;
    }
    uit += c;
    i++;
  }
  return uit;
}
__name(d1SqlSkelet, "d1SqlSkelet");

// Geeft een foutmelding (string) of null. De melding noemt wát er geweigerd
// is: "niet toegestaan" zonder reden maakt van een grendel een raadsel.
function d1SqlProbleem(sql) {
  const tekst = String(sql || "").trim();
  if (!tekst) return "Geen vraag opgegeven.";
  if (tekst.length > D1_SQL_MAX_TEKST) return `De vraag is ${tekst.length} tekens; meer dan ${D1_SQL_MAX_TEKST} wordt niet uitgevoerd.`;
  const skelet = d1SqlSkelet(tekst);
  if (skelet === null) return "Een tekstwaarde of commentaarblok wordt niet gesloten.";
  const kaal = skelet.trim().replace(/;\s*$/, "");
  if (!/^(SELECT|WITH)\b/i.test(kaal)) return "Alleen een vraag die met SELECT of WITH begint.";
  if (kaal.indexOf(";") >= 0) return "Eén vraag tegelijk — er staat een puntkomma middenin.";
  const m = kaal.match(D1_SQL_VERBODEN);
  if (m) return `"${m[0].toUpperCase()}" hoort niet in een leesvraag; deze console schrijft niets.`;
  return null;
}
__name(d1SqlProbleem, "d1SqlProbleem");

async function adminD1Sql(db, sql) {
  const probleem = d1SqlProbleem(sql);
  if (probleem) return json({ ok: false, error: probleem }, 400);
  // De puntkomma aan het eind mag (wie uit een editor plakt heeft hem), maar
  // hoort niet in de subquery. Het regeleinde vóór het sluithaakje staat er
  // voor een vraag die op commentaar eindigt: zonder die regel valt het haakje
  // in het commentaar.
  const kern = String(sql).trim().replace(/;\s*$/, "");
  const t0 = Date.now();
  const ingepakt = `SELECT * FROM (\n${kern}\n) LIMIT ?`;
  const r = await db.prepare(ingepakt).bind(D1_SQL_MAX_RIJEN + 1).all();
  const alle = (r && r.results) || [];
  const rijen = alle.slice(0, D1_SQL_MAX_RIJEN);
  const kolommen = [];
  for (const rij of rijen) for (const k of Object.keys(rij)) if (kolommen.indexOf(k) < 0) kolommen.push(k);
  return json({
    ok: true, kolommen, rijen, aantal: rijen.length,
    afgekapt: alle.length > D1_SQL_MAX_RIJEN, max: D1_SQL_MAX_RIJEN, ms: Date.now() - t0
  });
}
__name(adminD1Sql, "adminD1Sql");

// Een [sleutel, aantal]-lijst uit een GROUP BY, zodat de pagina geen
// objectvorm hoeft te kennen die per vraag verschilt.
async function d1Paren(db, sql, ...waarden) {
  const r = await db.prepare(sql).bind(...waarden).all();
  return ((r && r.results) || []).map((x) => [x.k === null || x.k === undefined || x.k === "" ? "—" : String(x.k), Number(x.n) || 0]);
}
__name(d1Paren, "d1Paren");

// Het overzicht. Elk deel in zijn eigen try: een database zonder
// ritverslag-tabel (een nieuwe omgeving) hoort het logdeel niet mee te
// sleuren. Wat mislukt komt in `fouten` te staan, met de reden — niet stil.
async function adminD1Overzicht(db, dagen) {
  const uit = { ok: true, dagen, tabellen: [], fouten: [] };
  const deel = async (naam, werk) => {
    try { await werk(); }
    catch (e) { uit.fouten.push(`${naam}: ${String(e && e.message || e).slice(0, 200)}`); }
  };

  await deel("schema", async () => {
    const r = await db.prepare(
      "SELECT name, type, tbl_name FROM sqlite_master WHERE type IN ('table','view','index') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type, name"
    ).all();
    const rijen = (r && r.results) || [];
    for (const t of rijen) {
      if (t.type === "index" || !D1_NAAM_OK.test(t.name)) continue;
      const kol = await db.prepare("SELECT name, type FROM pragma_table_info(?)").bind(t.name).all();
      const tel = await db.prepare(`SELECT COUNT(*) AS n FROM ${t.name}`).first();
      uit.tabellen.push({
        naam: t.name, soort: t.type,
        rijen: (tel && Number(tel.n)) || 0,
        kolommen: ((kol && kol.results) || []).map((k) => ({ naam: k.name, type: k.type || "" })),
        indexen: rijen.filter((x) => x.type === "index" && x.tbl_name === t.name).map((x) => x.name)
      });
    }
  });

  await deel("logregels", async () => {
    const grens = new Date(Date.now() - dagen * 864e5).toISOString().slice(0, 10);
    const kern = await db.prepare(
      `SELECT COUNT(*) AS totaal, MIN(ontvangen) AS oudste, MAX(ontvangen) AS nieuwste,
              COUNT(DISTINCT SessionId) AS ritten,
              SUM(CASE WHEN SessionId IS NULL OR SessionId = '' THEN 1 ELSE 0 END) AS zonderRit,
              SUM(CASE WHEN onbekend IS NOT NULL AND onbekend <> '' THEN 1 ELSE 0 END) AS metOnbekend,
              SUM(CASE WHEN Type = 'error' THEN 1 ELSE 0 END) AS fouten,
              SUM(CASE WHEN Outcome IS NOT NULL AND Outcome <> '' THEN 1 ELSE 0 END) AS uitkomsten,
              SUM(CASE WHEN ontvangen >= ? THEN 1 ELSE 0 END) AS vandaag
         FROM logregels`
    ).bind(new Date().toISOString().slice(0, 10)).first();
    const perDag = await db.prepare(
      `SELECT substr(ontvangen, 1, 10) AS dag, COUNT(*) AS n,
              SUM(CASE WHEN Type = 'error' THEN 1 ELSE 0 END) AS fouten
         FROM logregels WHERE ontvangen >= ? GROUP BY dag ORDER BY dag`
    ).bind(grens).all();
    uit.log = {
      totaal: Number(kern && kern.totaal) || 0,
      oudste: (kern && kern.oudste) || "", nieuwste: (kern && kern.nieuwste) || "",
      ritten: Number(kern && kern.ritten) || 0,
      zonderRit: Number(kern && kern.zonderRit) || 0,
      // Het vangnet uit schema.sql: staat hier iets, dan stuurt de app een
      // veld waar geen kolom voor is. Het normale getal is 0.
      metOnbekend: Number(kern && kern.metOnbekend) || 0,
      fouten: Number(kern && kern.fouten) || 0,
      uitkomsten: Number(kern && kern.uitkomsten) || 0,
      vandaag: Number(kern && kern.vandaag) || 0,
      perDag: ((perDag && perDag.results) || []).map((x) => [x.dag, Number(x.n) || 0, Number(x.fouten) || 0]),
      perType: await d1Paren(db, "SELECT Type AS k, COUNT(*) AS n FROM logregels WHERE ontvangen >= ? GROUP BY k ORDER BY n DESC LIMIT 12", grens),
      perSoort: await d1Paren(db, "SELECT RecordType AS k, COUNT(*) AS n FROM logregels WHERE ontvangen >= ? GROUP BY k ORDER BY n DESC LIMIT 12", grens),
      perVersie: await d1Paren(db, "SELECT AppVersion AS k, COUNT(*) AS n FROM logregels WHERE ontvangen >= ? GROUP BY k ORDER BY n DESC LIMIT 10", grens),
      perMerk: await d1Paren(db, "SELECT Merk AS k, COUNT(*) AS n FROM logregels WHERE ontvangen >= ? GROUP BY k ORDER BY n DESC LIMIT 10", grens),
      perAdapter: await d1Paren(db, "SELECT Adapter AS k, COUNT(*) AS n FROM logregels WHERE ontvangen >= ? GROUP BY k ORDER BY n DESC LIMIT 10", grens),
      topFouten: await d1Paren(db,
        "SELECT substr(Message, 1, 120) AS k, COUNT(*) AS n FROM logregels WHERE ontvangen >= ? AND Type IN ('error','opvallend','bug') GROUP BY k ORDER BY n DESC LIMIT 12", grens)
    };
  });

  return json(uit);
}
__name(adminD1Overzicht, "adminD1Overzicht");

// Eén rit van begin tot eind, in de volgorde waarin de Worker hem ontving.
// Dit is wat CLAUDE.md met de hand vraagt ("haal er FOUT en LET OP uit"), maar
// dan met alle regels erbij, zodat de pagina kan filteren zonder opnieuw te
// vragen.
async function adminD1Rit(db, sessie) {
  const s = String(sessie || "").trim();
  if (!s || s.length > 80) return json({ ok: false, error: "Geef een SessionId op (hoogstens 80 tekens)." }, 400);
  const r = await db.prepare("SELECT * FROM logregels WHERE SessionId = ? ORDER BY id ASC LIMIT ?")
    .bind(s, D1_RIT_MAX + 1).all();
  const alle = (r && r.results) || [];
  const rijen = alle.slice(0, D1_RIT_MAX).map((rij) => {
    const v = {};
    for (const k of Object.keys(rij)) if (rij[k] !== null) v[k] = rij[k];
    return v;
  });
  // Een gearchiveerde rit heeft geen regels meer (op zijn uitkomsten na),
  // maar wel een samenvatting. Zonder deze regel zegt de pagina "geen regels"
  // over een rit die er wel was.
  let archief = null;
  try {
    await logArchiefSchema(db);
    archief = await db.prepare("SELECT * FROM log_archief WHERE sleutel = ?").bind(s).first();
  } catch (e) { console.warn("[admin/d1] archiefrij niet gelezen :: " + String(e && e.message || e)); }
  return json({ ok: true, sessie: s, rijen, aantal: rijen.length, afgekapt: alle.length > D1_RIT_MAX, max: D1_RIT_MAX, archief: archief || null });
}
__name(adminD1Rit, "adminD1Rit");

// Het archief: de nieuwste rijen en de totalen eroverheen.
async function adminD1Archief(db, limiet) {
  const n = Math.min(500, Math.max(1, Math.round(Number(limiet)) || 100));
  await logArchiefSchema(db);
  const r = await db.prepare("SELECT * FROM log_archief ORDER BY geeindigd DESC LIMIT ?").bind(n).all();
  const t = await db.prepare(
    "SELECT COUNT(*) AS rijen, COALESCE(SUM(regels), 0) AS regels, COALESCE(SUM(fouten), 0) AS fouten, " +
    "MIN(begonnen) AS oudste, MAX(geeindigd) AS nieuwste, MAX(gearchiveerd) AS laatst FROM log_archief"
  ).first();
  return json({ ok: true, rijen: (r && r.results) || [], totaal: t || {}, limiet: n });
}
__name(adminD1Archief, "adminD1Archief");


// ── GET /admin/d1?actie=overzicht&dagen=30 | ?actie=rit&sessie=… | ?actie=archief ──
async function handleAdminD1Get(request, env) {
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  const sp = new URL(request.url).searchParams;
  const actie = String(sp.get("actie") || "overzicht");
  try {
    if (actie === "overzicht") {
      const dagen = Math.min(90, Math.max(1, Math.round(Number(sp.get("dagen")) || 30)));
      return await adminD1Overzicht(env.LOGDB, dagen);
    }
    if (actie === "rit") return await adminD1Rit(env.LOGDB, sp.get("sessie"));
    if (actie === "archief") return await adminD1Archief(env.LOGDB, sp.get("limiet"));
    return json({ ok: false, error: "Onbekende actie." }, 400);
  } catch (e) {
    return json({ ok: false, error: "d1_lezen_mislukt", detail: String(e && e.message || e) }, 502);
  }
}
__name(handleAdminD1Get, "handleAdminD1Get");

// ── POST /admin/d1  { actie:'sql', sql } | { actie:'archiveer', dagen, proef } ──
//  De SQL-console staat achter de schrijfrem, al leest hij alleen: elke vraag
//  is een volle tabelscan die de beheerder zelf kan uittypen, en de rem is
//  wat voorkomt dat een lus in een pagina de database bezighoudt.
async function handleAdminD1Post(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = await adminWriteLimited(env, ip);
  if (rl.limited) return rateLimitResponse(rl);
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  let b0 = {};
  try { b0 = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b0 blijft {}, hieronder gevalideerd */ }
  const actie = String(b0.actie || "");
  try {
    if (actie === "sql") return await adminD1Sql(env.LOGDB, b0.sql);
    if (actie === "archiveer") {
      // Proefdraaien is de standaard: alleen een expliciete proef:false wist.
      const dagen = Math.round(Number(b0.dagen));
      if (!Number.isFinite(dagen) || dagen < 1 || dagen > 3650) return json({ ok: false, error: "Bewaartermijn tussen 1 en 3650 dagen." }, 400);
      return json({ ok: true, ...(await logArchiveren(env.LOGDB, { dagen, proef: b0.proef !== false })) });
    }
    return json({ ok: false, error: "Onbekende actie." }, 400);
  } catch (e) {
    return json({ ok: false, error: "d1_mislukt", detail: String(e && e.message || e) }, 502);
  }
}
__name(handleAdminD1Post, "handleAdminD1Post");


// ══════════════════════════════════════════════════════════════════
//  /admin/bronnen — DE KENNISBRONNEN VAN BUITEN (16-10-2026)
// ──────────────────────────────────────────────────────────────────
//  De app leunt op data die niet van ons is: OBDb (PIDs en laadrollen per
//  merk en model, op GitHub), de RDW (kenteken → profiel, twee datasets) en
//  NHTSA vPIC (VIN → merk en jaar). Gaat er daar iets mis, dan zie je dat in
//  de app pas als een klant zegt dat zijn auto niet herkend wordt. Hier staat
//  per bron drie vragen:
//    1. bereikbaar?  — status en tijd van één echte aanvraag;
//    2. nog dezelfde vorm? — de velden die de app leest (RDW-kolommen, de
//       `commands` van OBDb, de `Results` van vPIC). Ontbreekt er één, dan is
//       de bron "kapot" voor ons, ook al geeft hij HTTP 200;
//    3. veranderd sinds de vorige controle? — een vingerafdruk per bron in
//       D1 (`bron_stand`). Anders dan vorige keer = `nieuw`, met de datum.
//  De OBDb-bestanden die de app ophaalt cachet de Worker 24 uur
//  (obdb_bestand): een update die hier verschijnt, ziet de app uiterlijk een
//  dag later. De controle zelf vraagt vers op.
//  Draait op de knop in beheer.html en in de nachtronde.
// ══════════════════════════════════════════════════════════════════
var BRON_STAND_SCHEMA = "CREATE TABLE IF NOT EXISTS bron_stand (sleutel TEXT PRIMARY KEY, naam TEXT, vingerafdruk TEXT, versie TEXT, gewijzigd TEXT, gecontroleerd TEXT NOT NULL, status TEXT NOT NULL, detail TEXT)";
var BRON_WACHT_MS = 8e3;
var BRON_TRAAG_MS = 4e3;
var BRON_OBDB_MAX = 12;
var BRON_OBDB_VAST = "Mazda-CX-5";
// De kolommen die rdwNaarProfiel() (pidlane-garage.js) en de kentekenstap
// (pidlane-bt.js) lezen. Hernoemt de RDW er één, dan is dat hier "kapot".
// `waarden`: een veld met een vaste woordenlijst die de app uitleest. Komt
// er een waarde bij die de app niet kent, dan is dat "kapot" — zo ging
// "Producent heeft herstel gemeld" vier jaar lang als open recall door, en
// "Geen oordeel" als onbekende tellerstand (17-10-2026).
var BRON_RDW = {
  "m9d7-ebf2": { naam: "RDW — gekentekende voertuigen", velden: ["kenteken", "merk", "handelsbenaming", "datum_eerste_toelating", "vervaldatum_apk", "cilinderinhoud", "tellerstandoordeel", "openstaande_terugroepactie_indicator"],
    waarden: { veld: "tellerstandoordeel", bekend: ["Logisch", "Onlogisch", "Geen oordeel", "Niet geregistreerd"] }, gebruik: "kenteken → profiel, koopcheck (tellerstand, recallvlag)" },
  "8ys7-d773": { naam: "RDW — brandstof en vermogen", velden: ["kenteken", "brandstof_omschrijving", "nettomaximumvermogen"] },
  "t49b-isb7": { naam: "RDW — terugroepactie per kenteken", velden: ["kenteken", "referentiecode_rdw", "code_status", "status"],
    waarden: { veld: "code_status", bekend: ["O", "P"] }, gebruik: "PLRecall: open of afgehandeld" },
  "j9yg-7rg9": { naam: "RDW — terugroepactie, omschrijving", velden: ["referentiecode_rdw", "omschrijving_defect", "publicatiedatum_rdw_dt"], gebruik: "PLRecall: wat er mis is" },
  "9ihi-jgpf": { naam: "RDW — terugroepactie, risico", velden: ["referentiecode_rdw", "mogelijk_gevaar"], gebruik: "PLRecall: het risico" }
};
// Een openbare voorbeeld-VIN (Honda Accord 2003) — geen klant.
var BRON_NHTSA_VIN = "1HGCM82633A004352";

async function bronHaal(url, opties = {}) {
  const ctl = new AbortController();
  const klok = setTimeout(() => ctl.abort(), BRON_WACHT_MS);
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers: opties.headers || {}, signal: ctl.signal, cf: { cacheTtl: 0 } });
    const tekst = await r.text();
    return { http: r.status, ms: Date.now() - t0, tekst, kop: r.headers };
  } catch (e) {
    return { http: 0, ms: Date.now() - t0, tekst: "", fout: ctl.signal.aborted ? "geen antwoord binnen " + BRON_WACHT_MS / 1e3 + " s" : String(e && e.message || e) };
  } finally {
    clearTimeout(klok);
  }
}
__name(bronHaal, "bronHaal");

async function bronVinger(tekst) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(tekst)));
  return Array.from(new Uint8Array(h)).slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(bronVinger, "bronVinger");

// Eén uitslag. `status`: gezond | traag | beperkt (wij mogen even niet, de
// bron is niet stuk) | kapot.
function bronUitslag(sleutel, naam, link, gebruik, h, extra) {
  const u = { sleutel, naam, link, gebruik, http: h.http, ms: h.ms, status: "gezond", versie: null, vingerafdruk: null, detail: "", ...extra };
  if (!h.http) { u.status = "kapot"; u.detail = h.fout || "niet bereikbaar"; }
  else if (u.status === "gezond" && h.ms > BRON_TRAAG_MS) u.status = "traag";
  return u;
}
__name(bronUitslag, "bronUitslag");

function bronJson(tekst) {
  try { return JSON.parse(tekst); } catch (e) { return undefined; }
}
__name(bronJson, "bronJson");

// OBDb als geheel: de lijst van de organisatie, laatst gepusht eerst. Zonder
// GITHUB_TOKEN is dat 60 aanvragen per uur per IP, en een Cloudflare-IP deel
// je met anderen; een 403 met "rate limit" is dus "beperkt", niet "kapot".
async function bronObdbOrg(env) {
  const kop = { "User-Agent": "pidlane-beheer", Accept: "application/vnd.github+json" };
  if (env && env.GITHUB_TOKEN) kop.Authorization = "Bearer " + env.GITHUB_TOKEN;
  const h = await bronHaal("https://api.github.com/orgs/OBDb/repos?per_page=100&sort=pushed&direction=desc", { headers: kop });
  const u = bronUitslag("obdb", "OBDb — de organisatie", "https://github.com/OBDb", "PID-bibliotheek, laadrollen, OBDb vanzelf", h);
  u.pushed = {};
  if (!h.http) return u;
  const d = bronJson(h.tekst);
  if (h.http === 403 || h.http === 429) {
    u.status = "beperkt";
    u.detail = "GitHub laat ons even niet: " + String(d && d.message || "HTTP " + h.http).slice(0, 160);
    return u;
  }
  if (h.http !== 200 || !Array.isArray(d)) { u.status = "kapot"; u.detail = "HTTP " + h.http + (Array.isArray(d) ? "" : ", geen lijst"); return u; }
  d.forEach((r) => { if (r && r.name) u.pushed[r.name] = r.pushed_at || null; });
  const nieuwste = d[0] && d[0].pushed_at || null;
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const recent = d.filter((r) => r && r.pushed_at && r.pushed_at >= week).map((r) => r.name);
  u.versie = nieuwste;
  u.vingerafdruk = nieuwste;
  u.detail = d.length + (d.length >= 100 ? "+" : "") + " repo's; deze week bijgewerkt: " + (recent.length ? recent.slice(0, 15).join(", ") + (recent.length > 15 ? " …" : "") : "geen");
  u.recent = recent;
  return u;
}
__name(bronObdbOrg, "bronObdbOrg");

// Eén OBDb-bestand zoals obdb_bestand het haalt. Vorm: `commands` is een lijst.
async function bronObdbBestand(repo, pushed) {
  const h = await bronHaal("https://raw.githubusercontent.com/OBDb/" + repo + "/main/signalsets/v3/default.json");
  const u = bronUitslag("obdb:" + repo, "OBDb — " + repo, "https://github.com/OBDb/" + repo, "kandidaten in Mijn voertuigen → Sensoren", h);
  if (!h.http) return u;
  if (h.http === 404) { u.status = "kapot"; u.detail = "bestand bestaat niet (meer) — hernoemd of verplaatst?"; return u; }
  if (h.http !== 200) { u.status = "kapot"; u.detail = "HTTP " + h.http; return u; }
  const d = bronJson(h.tekst);
  if (!d || !Array.isArray(d.commands)) { u.status = "kapot"; u.detail = "geen `commands` — de vorm is veranderd"; return u; }
  const signalen = d.commands.reduce((t, c) => t + (c && Array.isArray(c.signals) ? c.signals.length : 0), 0);
  u.vingerafdruk = await bronVinger(h.tekst);
  u.versie = pushed && pushed[repo] ? pushed[repo] : null;
  u.detail = d.commands.length + " commando's, " + signalen + " signalen";
  return u;
}
__name(bronObdbBestand, "bronObdbBestand");

// RDW (Socrata): de metadata zegt wanneer de rijen bijgewerkt zijn en welke
// kolommen er zijn. Eén aanvraag per dataset, geen kenteken.
async function bronRdw(id) {
  const def = BRON_RDW[id];
  const h = await bronHaal("https://opendata.rdw.nl/api/views/" + id + ".json");
  const u = bronUitslag("rdw:" + id, def.naam, "https://opendata.rdw.nl/d/" + id, def.gebruik || "kenteken → profiel in Mijn voertuigen en bij verbinden", h);
  if (!h.http) return u;
  if (h.http !== 200) { u.status = "kapot"; u.detail = "HTTP " + h.http; return u; }
  const d = bronJson(h.tekst);
  const kolommen = d && Array.isArray(d.columns) ? d.columns.map((c) => c && c.fieldName) : null;
  if (!kolommen) { u.status = "kapot"; u.detail = "geen kolommenlijst in de metadata"; return u; }
  const weg = def.velden.filter((v) => kolommen.indexOf(v) < 0);
  const bij = Number(d.rowsUpdatedAt) || 0;
  u.versie = bij ? new Date(bij * 1e3).toISOString() : null;
  u.vingerafdruk = (u.versie || "") + "|" + kolommen.length;
  if (weg.length) { u.status = "kapot"; u.detail = "kolom weg die de app leest: " + weg.join(", "); return u; }
  u.detail = kolommen.length + " kolommen, alle " + def.velden.length + " die de app leest aanwezig";
  if (def.waarden) {
    const veld = def.waarden.veld;
    const g = await bronHaal("https://opendata.rdw.nl/resource/" + id + ".json?$select=" + veld + ",count(*)&$group=" + veld);
    const rijen = g.http === 200 ? bronJson(g.tekst) : null;
    if (!Array.isArray(rijen)) { u.status = "kapot"; u.detail += "; de waarden van " + veld + " niet op te vragen (" + (g.fout || "HTTP " + g.http) + ")"; return u; }
    const gezien = rijen.map((r) => r && r[veld]).filter((x) => x !== undefined && x !== null && x !== "");
    const vreemd = gezien.filter((x) => def.waarden.bekend.indexOf(x) < 0);
    u.vingerafdruk += "|" + gezien.slice().sort().join(",");
    if (vreemd.length) { u.status = "kapot"; u.detail += "; " + veld + " heeft een waarde die de app niet kent: " + vreemd.slice(0, 5).join(", "); return u; }
    u.detail += "; " + veld + ": " + gezien.join(", ");
  }
  return u;
}
__name(bronRdw, "bronRdw");

async function bronNhtsa() {
  const h = await bronHaal("https://vpic.nhtsa.dot.gov/api/vehicles/decodevin/" + BRON_NHTSA_VIN + "?format=json");
  const u = bronUitslag("nhtsa", "NHTSA vPIC — VIN ontleden", "https://vpic.nhtsa.dot.gov/api/", "merk en bouwjaar uit de VIN bij verbinden", h);
  if (!h.http) return u;
  if (h.http !== 200) { u.status = "kapot"; u.detail = "HTTP " + h.http; return u; }
  const d = bronJson(h.tekst);
  const res = d && Array.isArray(d.Results) ? d.Results : null;
  const waarde = (naam) => { const r = (res || []).find((x) => x && x.Variable === naam); return r && r.Value || ""; };
  if (!res) { u.status = "kapot"; u.detail = "geen `Results` — de vorm is veranderd"; return u; }
  if (!/honda/i.test(waarde("Make")) || waarde("Model Year") !== "2003") {
    u.status = "kapot"; u.detail = "de voorbeeld-VIN geeft '" + waarde("Make") + " " + waarde("Model Year") + "' in plaats van Honda 2003"; return u;
  }
  u.vingerafdruk = String(res.length);
  u.versie = null;
  u.detail = res.length + " velden; voorbeeld-VIN → " + waarde("Make") + " " + waarde("Model") + " " + waarde("Model Year");
  return u;
}
__name(bronNhtsa, "bronNhtsa");

// De OBDb-repo's die de app echt gebruikt: wat er uit OBDb in de
// PID-bibliotheek kwam, plus één vaste (de Mazda waarop het gebouwd is).
async function bronObdbInGebruik(db) {
  const uit = [BRON_OBDB_VAST];
  try {
    const r = await db.prepare("SELECT DISTINCT url FROM kp_pid_bib WHERE bron = 'obdb' AND url LIKE 'https://github.com/OBDb/%' LIMIT ?").bind(BRON_OBDB_MAX * 2).all();
    for (const x of (r && r.results) || []) {
      const repo = String(x.url || "").slice("https://github.com/OBDb/".length);
      if (/^[A-Za-z0-9][A-Za-z0-9-]{1,60}$/.test(repo) && uit.indexOf(repo) < 0) uit.push(repo);
    }
  } catch (e) {
    console.warn("[bronnen] kp_pid_bib niet gelezen — alleen de vaste OBDb-repo :: " + String(e && e.message || e));
  }
  return uit.slice(0, BRON_OBDB_MAX);
}
__name(bronObdbInGebruik, "bronObdbInGebruik");

// Vergelijkt met de vorige stand en schrijft de nieuwe. Puur op de rijen:
// `nieuw` alleen als er een vorige vingerafdruk was en die anders is — de
// eerste meting is geen update.
function bronVergelijk(uitslag, vorige, nu) {
  const v = vorige || null;
  const nieuw = !!(v && v.vingerafdruk && uitslag.vingerafdruk && v.vingerafdruk !== uitslag.vingerafdruk);
  return {
    ...uitslag,
    nieuw,
    eerste: !v,
    vorigeStatus: v ? v.status : null,
    gewijzigd: nieuw ? nu : (v && v.gewijzigd) || null,
    vorigeControle: v ? v.gecontroleerd : null,
    // Een kapotte meting heeft geen vingerafdruk; dan blijft de oude staan.
    bewaarVinger: uitslag.vingerafdruk || (v && v.vingerafdruk) || null
  };
}
__name(bronVergelijk, "bronVergelijk");

async function bronnenControleren(env) {
  const db = env.LOGDB;
  const nu = new Date().toISOString();
  await db.prepare(BRON_STAND_SCHEMA).run();
  const repos = await bronObdbInGebruik(db);
  const org = await bronObdbOrg(env);
  const rest = await Promise.all([
    ...repos.map((r) => bronObdbBestand(r, org.pushed)),
    ...Object.keys(BRON_RDW).map(bronRdw),
    bronNhtsa()
  ]);
  delete org.pushed;
  const alle = [org, ...rest];
  const vorig = {};
  const r = await db.prepare("SELECT * FROM bron_stand").all();
  for (const x of (r && r.results) || []) vorig[x.sleutel] = x;
  const uit = alle.map((u) => bronVergelijk(u, vorig[u.sleutel], nu));
  await db.batch(uit.map((u) => db.prepare(
    "INSERT INTO bron_stand (sleutel, naam, vingerafdruk, versie, gewijzigd, gecontroleerd, status, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?) " +
    "ON CONFLICT(sleutel) DO UPDATE SET naam = excluded.naam, vingerafdruk = excluded.vingerafdruk, versie = excluded.versie, " +
    "gewijzigd = excluded.gewijzigd, gecontroleerd = excluded.gecontroleerd, status = excluded.status, detail = excluded.detail"
  ).bind(u.sleutel, u.naam, u.bewaarVinger, u.versie, u.gewijzigd, nu, u.status, String(u.detail).slice(0, 500))));
  uit.forEach((u) => { delete u.bewaarVinger; });
  const tel = (s) => uit.filter((u) => u.status === s).length;
  return {
    ok: true, gecontroleerd: nu, bronnen: uit,
    samenvatting: { totaal: uit.length, gezond: tel("gezond"), traag: tel("traag"), beperkt: tel("beperkt"), kapot: tel("kapot"), nieuw: uit.filter((u) => u.nieuw).length }
  };
}
__name(bronnenControleren, "bronnenControleren");

// ── GET /admin/bronnen            → de laatste stand uit D1, zonder aanvragen
//    POST /admin/bronnen {actie:'controleer'} → nu alles nalopen
//  Controleren staat achter de schrijfrem: het zijn zestien aanvragen naar
//  buiten, en een lus in een pagina hoort GitHub niet te bestoken.
async function handleAdminBronnen(request, env) {
  if (request.method === "POST") {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const rl = await adminWriteLimited(env, ip);
    if (rl.limited) return rateLimitResponse(rl);
  }
  if (!adminOnly(request, env)) return json({ ok: false, error: "forbidden" }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  try {
    if (request.method === "POST") return json(await bronnenControleren(env));
    await env.LOGDB.prepare(BRON_STAND_SCHEMA).run();
    const r = await env.LOGDB.prepare("SELECT * FROM bron_stand ORDER BY sleutel").all();
    return json({ ok: true, bronnen: (r && r.results) || [] });
  } catch (e) {
    return json({ ok: false, error: "bronnen_mislukt", detail: String(e && e.message || e) }, 502);
  }
}
__name(handleAdminBronnen, "handleAdminBronnen");

// ── POST /klant/onboarding  { survey, anon, nieuwsbrief } ───────────
// Legt de akkoorden vast en keert daarna eenmalig het proeftegoed uit.
//
// AVG — twee soorten toestemming, bewust uit elkaar gehouden:
//   survey + anondata → functioneel. Dit is wat PidLane doet: je auto
//     uitlezen en gepseudonimiseerde meetwaarden gebruiken om de
//     referentiedatabase te voeden. Zonder dat is de app zinloos, dus dit
//     mag voorwaarde zijn.
//
//     De akkoordsleutel heet `anon`/`anondata` en dat blijft zo — de naam
//     staat in bestaande records. Maar de lading is pseudonimisering, niet
//     anonimisering: _vlSchoonVoorVerzending() in pidlane-veldlab.js ruilt
//     de VIN om voor SHA-256(zout + VIN) met een zout dat in clientcode
//     staat, en een pseudoniem blijft onder de AVG een persoonsgegeven.
//     De teksten die de gebruiker leest (onboardingscherm in
//     pidlane-klant.js, privacy.html, de melding hieronder) zeggen dat
//     sinds 27-08-2026 ook met zoveel woorden. Verandert die verwerking,
//     dan gaan die drie plekken mee.
//
//     Wie zijn akkoord al vóór 27-08-2026 gaf, deed dat op de onjuiste tekst.
//     klantPubliek() (`akkoordActueel`, zie AKKOORD_TEKST_SINDS hierboven in
//     dit bestand) rekent zo'n akkoord niet meer als geldig, en het
//     onboardingscherm verschijnt dan opnieuw bij de eerstvolgende login —
//     zónder het proeftegoed nog eens uit te keren, want `alGehad` hieronder
//     blijft op StartTegoedGegeven staan en telt los van AkkoordOp.
//   nieuwsbrief → marketing. Dit mag NOOIT voorwaarde zijn voor het
//     proeftegoed. Toestemming moet vrij gegeven zijn (AVG art. 7 lid 4);
//     een beloning eraan koppelen maakt haar aanvechtbaar. De vraag staat
//     daarom in hetzelfde scherm, maar het vinkje is optioneel en het
//     tegoed komt er hoe dan ook.
async function handleKlantOnboarding(request, env, ctx) {
  const p = await klantAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "klant-onboarding", ip, { limit: 20, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let b = {};
  try { b = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b blijft {}, code hieronder valideert */ }

  if (b.survey !== true || b.anon !== true)
    return json({ ok: false, error: "Akkoord met uitlezen en het delen van gepseudonimiseerde meetdata is nodig om PidLane te gebruiken." }, 400);

  try {
    const akkoorden = ["survey", "anondata"];
    if (b.nieuwsbrief === true) akkoorden.push("nieuwsbrief");

    const rec = await klantZoek(env, p.u);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    const f = rec.fields || {};
    // Het saldo blijft hier buiten: het proeftegoed komt sinds 24-12-2026 pas
    // na de klik in de bevestigingsmail (handleKlantBevestig hieronder).
    await klantPatch(env, rec.id, { Akkoorden: akkoorden, AkkoordOp: new Date().toISOString() });
    const uit = { ok: true, saldo: Number(f.Saldo || 0), toegekend: 0, akkoorden };
    if (f.StartTegoedGegeven !== true) uit.bevestigMail = (await klantBevestigMail(env, rec)).ok;
    return json(uit);
  } catch (e) {
    return klantFout(e, "Vastleggen van je keuzes mislukte.");
  }
}
__name(handleKlantOnboarding, "handleKlantOnboarding");

// ── Proeftegoed na e-mailbevestiging (24-12-2026) ───────────────────
// Het proeftegoed is ruim genoeg om de app te leren kennen (KLANT_START_SALDO,
// standaard 60), en dan is een verzonnen adres geen gratis AI meer waard.
//
// De link draagt alles zelf: recordId.verloopt.handtekening. Geen kolom en geen
// rij erbij. Hij werkt ook zonder login (de mail wordt vaak in een andere
// browser geopend dan de app) en meer dan één keer, want de vlag
// StartTegoedGegeven op het ACCOUNT is de grendel. Het adres zit in de
// handtekening: wijzigt dat, dan vervalt de link.
var KLANT_START_SALDO_STANDAARD = 60;
var BEVESTIG_DAGEN = 7;
function klantStartSaldo(env) {
  const v = Math.round(Number(env.KLANT_START_SALDO || KLANT_START_SALDO_STANDAARD));
  return Number.isFinite(v) ? Math.max(0, v) : KLANT_START_SALDO_STANDAARD;
}
__name(klantStartSaldo, "klantStartSaldo");
function bevestigTeken(env, id, exp, email) {
  return hmacSign(env.SESSION_SECRET, "bevestig:" + id + ":" + exp + ":" + String(email || "").trim().toLowerCase());
}
__name(bevestigTeken, "bevestigTeken");
async function klantBevestigMail(env, rec) {
  const email = String((rec.fields || {}).Email || "").trim();
  if (!env.MAIL_API_KEY || !env.MAIL_FROM) {
    console.error("[klant] bevestigingsmail niet verstuurd: MAIL_API_KEY of MAIL_FROM ontbreekt");
    return { ok: false, code: "mail_not_configured" };
  }
  // Per account, over beide routes heen: anders is dit een manier om iemands
  // mailbox vol te gooien.
  const rl = await rateLimit(env, "klant-bevestig-mail", email.toLowerCase(), { limit: 3, windowMs: 36e5 }, true);
  if (rl.limited) return { ok: false, code: "te_vaak", rl };
  const exp = Date.now() + BEVESTIG_DAGEN * 864e5;
  const basis = String(env.APP_BASE_URL || "https://app.pidlane.nl").replace(/\/+$/, "");
  const link = `${basis}/?bevestig=${rec.id}.${exp}.${await bevestigTeken(env, rec.id, exp, email)}`;
  return await klantMailVersturen(env, email, link, {
    onderwerp: "Bevestig je e-mailadres voor PidLane",
    tekst:
      "Welkom bij PidLane.\n\n" +
      "Bevestig je e-mailadres, dan staan er " + klantStartSaldo(env) + " tokens voor je klaar:\n\n" +
      link + "\n\n" +
      "Deze link verloopt over " + BEVESTIG_DAGEN + " dagen.\n" +
      "Heb je geen account aangemaakt, dan hoef je niets te doen.\n"
  });
}
__name(klantBevestigMail, "klantBevestigMail");
// ── POST /klant/bevestig-aanvraag  (ingelogd) — de mail opnieuw ─────
async function handleKlantBevestigAanvraag(request, env) {
  const p = await klantAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  try {
    const rec = await klantZoek(env, p.u);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    if ((rec.fields || {}).StartTegoedGegeven === true) return json({ ok: true, al: true });
    const m = await klantBevestigMail(env, rec);
    if (m.rl) return rateLimitResponse(m.rl);
    if (!m.ok) return json({ ok: false, error: "De mail kon niet verstuurd worden. Probeer het later opnieuw." }, 502);
    return json({ ok: true });
  } catch (e) {
    return klantFout(e, "Versturen mislukt.");
  }
}
__name(handleKlantBevestigAanvraag, "handleKlantBevestigAanvraag");
// ── POST /klant/bevestig  { token } ─────────────────────────────────
// Een POST vanuit de app en geen GET: mailscanners openen elke link vooraf.
async function handleKlantBevestig(request, env, ctx) {
  if (!env.SESSION_SECRET) return json({ ok: false, error: "no_session_secret" }, 500);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);
  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "klant-bevestig", ip, { limit: 20, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);
  let b = {};
  try { b = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b blijft {}, het token hieronder weigert */ }
  const ongeldig = () => json({ ok: false, error: "Deze link is ongeldig of verlopen. Vraag in de app een nieuwe aan." }, 400);
  const m = /^([A-Za-z0-9]{6,40})\.(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(String(b.token || ""));
  if (!m || Date.now() > Number(m[2])) return ongeldig();
  try {
    const eerst = await atHaal(env, "klanten", m[1]);
    const email = eerst && (eerst.fields || {}).Email;
    if (!email || !safeEqual(m[3], await bevestigTeken(env, m[1], m[2], email))) return ongeldig();
    // Leest en telt op bij Saldo, dus door hetzelfde slot als handleMessages en
    // handleCreditsRedeem. Binnen het slot opnieuw lezen: dubbel tikken op de
    // link mag geen twee keer tegoed geven.
    const uitkomst = await metSaldoSlot(env, String(email).trim().toLowerCase(), async () => {
      const rec = await klantZoek(env, email);
      if (!rec) return { status: 404, body: { ok: false, error: "Account niet gevonden." } };
      const f = rec.fields || {};
      const bezwaar = klantToegangProbleem(f);
      if (bezwaar) return { status: bezwaar.status, body: { ok: false, code: bezwaar.code, error: bezwaar.bericht } };
      const alGehad = f.StartTegoedGegeven === true;
      const huidig = Number(f.Saldo || 0);
      if (alGehad) return { status: 200, body: { ok: true, saldo: huidig, toegekend: 0 } };
      const bedrag = klantStartSaldo(env);
      await klantPatch(env, rec.id, { StartTegoedGegeven: true, Saldo: huidig + bedrag });
      return { status: 200, body: { ok: true, saldo: huidig + bedrag, toegekend: bedrag } };
    });
    if (uitkomst.bezet)
      return json({ ok: false, error: "Je tegoed is even in gebruik. Probeer het over een paar seconden opnieuw." }, 409);
    const res = uitkomst.result;
    // Alleen als er werkelijk iets is toegekend: een regel met 0 maakt de kolom
    // die je wilt optellen onleesbaar.
    if (res.body.ok && res.body.toegekend > 0)
      await tegoedLog(env, ctx, {
        klant: String(email).trim().toLowerCase(), soort: "proeftegoed", credits: res.body.toegekend,
        saldoNa: res.body.saldo, details: "welkomsttegoed na e-mailbevestiging"
      });
    // Geen saldo naar buiten: wie de link heeft, hoeft niet ingelogd te zijn.
    return json(res.body.ok ? { ok: true, toegekend: res.body.toegekend } : res.body, res.status);
  } catch (e) {
    return klantFout(e, "Bevestigen mislukt.");
  }
}
__name(handleKlantBevestig, "handleKlantBevestig");

// ── POST /klant/verwijder  { pass } ─────────────────────────────────
// Het recht op verwijdering uit de AVG, en tegelijk de knop die Google Play
// eist voor elke app waarin je een account kunt aanmaken.
//
// MARKEREN, NIET METEEN WISSEN. Het record blijft KLANT_BEWAARDAGEN dagen
// staan met Status "verwijderd" en het moment in VerwijderdOp; daarna haalt
// de cron onderaan dit bestand hem echt weg. Twee redenen:
//   1. privacy.html belooft verwijdering "binnen 30 dagen", niet "direct".
//      Die termijn is er om vergissingen te kunnen herstellen.
//   2. Een klik die onherstelbaar is en die per ongeluk gebeurt, is erger
//      dan een die een maand nawerkt.
// Wat de klant betreft is het account meteen weg: klantToegangProbleem()
// weigert hem bij het inloggen én bij elke AI-call, ook met een sessietoken
// dat nog geldig is.
//
// WACHTWOORD ERBIJ. Een sessietoken is genoeg voor saldo bekijken, niet voor
// een onomkeerbare actie: een toestel dat even onbeheerd is mag dit niet
// kunnen. Zelfde afweging als bij handleKlantWachtwoord.
async function handleKlantVerwijder(request, env) {
  const p = await klantAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "klant-verwijder", ip, { limit: 10, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, code hieronder valideert */ }
  const pass = String(body.pass || "");

  try {
    const rec = await klantZoek(env, p.u);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    const f = rec.fields || {};

    // Al aangevraagd? Dan is dit geen fout maar een herhaling — vertel wanneer
    // het record weggaat in plaats van de klant te laten twijfelen.
    if (f.Status === "verwijderd") {
      const weg = klantOpruimMoment(f);
      return json({
        ok: true, herhaling: true,
        verwijderdOp: f.VerwijderdOp || "",
        definitiefOp: weg ? weg.toISOString() : ""
      });
    }

    const res = await verifyPassword(pass, f.PassHash);
    if (!res.ok) {
      await new Promise((r) => setTimeout(r, 500));
      return json({ ok: false, error: "Wachtwoord klopt niet." }, 401);
    }

    const nu = new Date();
    // ResetToken meteen mee weg: een openstaande herstelmail zou anders een
    // weg terug in een verwijderd account zijn.
    await klantPatch(env, rec.id, {
      Status: "verwijderd",
      VerwijderdOp: nu.toISOString(),
      ResetToken: "",
      ResetVerloopt: null
    });
    await klantAudit(env, rec.id,
      `account verwijderd op verzoek van de gebruiker; definitief weg na ${KLANT_BEWAARDAGEN} dagen`,
      "klant zelf");
    // Mijn voertuigen meteen dicht, niet pas als het sessietoken verloopt:
    // privacy.html belooft dat het account direct onbruikbaar is.
    if (env.LOGDB) {
      try {
        await kpSchema(env.LOGDB);
        await env.LOGDB.prepare("INSERT INTO kp_akkoord (klant_id, versie, op) VALUES (?, 'verwijderd', ?) ON CONFLICT(klant_id) DO UPDATE SET versie = 'verwijderd', op = excluded.op")
          .bind(await kpKlantId(p.u), nu.toISOString()).run();
      } catch (e) {
        console.error("[klant] Mijn voertuigen niet geblokkeerd na verwijderen :: " + String(e && e.message || e));
      }
    }

    const weg = new Date(nu.getTime() + KLANT_BEWAARDAGEN * 864e5);
    return json({
      ok: true,
      verwijderdOp: nu.toISOString(),
      definitiefOp: weg.toISOString(),
      bewaardagen: KLANT_BEWAARDAGEN
    });
  } catch (e) {
    return klantFout(e, "Verwijderen mislukt.");
  }
}
__name(handleKlantVerwijder, "handleKlantVerwijder");

// ── POST /klant/reset  { pass } ─────────────────────────────────────
// Account resetten (17-11-2026): alles van auto's weg, het account blijft.
// Op het platform dezelfde lijst als de schone start bij het inloggen
// (klantSchoneStart → kpAlleWissen met behoudAkkoord): voertuigen,
// rapporten, ritten, tankbeurten, open punten, voorkeuren, meekijk- en
// expertkoppelingen. Blijft: login, tegoed en kasboek (tabel klanten), het
// akkoord en de uitnodigcode. Het toestel wist de app zelf (PLSchoon.naReset).
// Wachtwoord erbij om dezelfde reden als bij verwijderen: onomkeerbaar.
async function handleKlantReset(request, env) {
  const p = await klantAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (!env.LOGDB) return json({ ok: false, error: "no_logdb" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const rl = await rateLimit(env, "klant-reset", ip, { limit: 10, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, het wachtwoord hieronder weigert */ }
  const pass = String(body.pass || "");

  try {
    const rec = await klantZoek(env, p.u);
    if (!rec) return json({ ok: false, error: "Account niet gevonden." }, 404);
    const f = rec.fields || {};
    if (f.Status === "verwijderd") return json({ ok: false, error: "Dit account is verwijderd." }, 403);

    const res = await verifyPassword(pass, f.PassHash);
    if (!res.ok) {
      await new Promise((r) => setTimeout(r, 500));
      return json({ ok: false, error: "Wachtwoord klopt niet." }, 401);
    }

    const gewist = await klantSchoneStart(env, p.u);
    const n = Object.values(gewist).reduce((a, b) => a + (Number(b) || 0), 0);
    await klantAudit(env, rec.id, `account gereset op verzoek van de gebruiker (${n} rijen gewist)`, "klant zelf");
    return json({ ok: true, gewist });
  } catch (e) {
    return klantFout(e, "Resetten mislukt.");
  }
}
__name(handleKlantReset, "handleKlantReset");

// ══════════════════════════════════════════════════════════════════
//  KLANTPLATFORM — "Mijn voertuigen" (27-09-2026)
// ──────────────────────────────────────────────────────────────────
//  Eén klant, hoogstens drie actieve voertuigen, en per voertuig een
//  profiel, een status, bewaarde rapporten, vastgelegde ritten en de
//  issues die erop openstaan. Alles in D1 (env.LOGDB), gekoppeld aan de
//  klant — niet aan het toestel en niet aan een gebruiker.
//
//  WAAROM D1 EN NIET AIRTABLE. De klantaccounts staan in Airtable en
//  blijven daar (inloggen, saldo, akkoord). Maar die base liep op
//  22-09-2026 vol op 1.000 rijen, en een rit of rapport per klant per dag
//  haalt dat in een week. D1 heeft die muur niet en draait al (#262).
//
//  DE KLANTSLEUTEL IS GEEN E-MAILADRES. klant_id = SHA-256 van
//  "pidlane-klant:" + e-mail in kleine letters. Zo staat er in D1 geen
//  adres, is er per verzoek geen Airtable-opvraging nodig, en kan de
//  opruimer bij het wissen van een account dezelfde sleutel narekenen.
//
//  HET KENTEKEN IS VERSLEUTELD. Een kenteken is via het RDW herleidbaar
//  tot een persoon, net als een VIN. Het staat hier AES-GCM-versleuteld
//  met de secret KENTEKEN_SLEUTEL (32 bytes, base64). Ontbreekt die, dan
//  wordt het kenteken NIET bewaard en zegt het antwoord dat — nooit
//  stilletjes onversleuteld. De VIN komt hier alleen als het pseudoniem
//  dat de app al maakt (_vlVinPseudoniem, §7 van PIDLANE.md).
//
//  EERST AKKOORD. Zonder een eigen akkoord op het bewaren (kp_akkoord)
//  weigert elke schrijf- en leesactie behalve `stand` en `akkoord`. Dat
//  akkoord staat los van het akkoord bij registratie: dit is een nieuwe
//  verwerking, en wie hem niet wil hoeft hem niet.
//
//  HET SCHEMA STAAT HIER ÉÉN KEER. KP_SCHEMA wordt bij de eerste aanroep
//  per isolate uitgevoerd (CREATE ... IF NOT EXISTS), dus er is geen
//  handwerk in de D1-console nodig. schema.sql draagt dezelfde tekst;
//  test-klantplatform.js eist dat die twee gelijk zijn.
// ══════════════════════════════════════════════════════════════════
var KP_MAX_ACTIEF = 3;
var KP_MAX_TOTAAL = 10;          // actief + archief: een vangnet, geen productregel
var KP_MAX_RAPPORTEN = 500;      // per voertuig
var KP_MAX_RITTEN = 5000;        // per voertuig
var KP_MAX_TANKBEURTEN = 2000;   // per voertuig — tien jaar elke week tanken
var KP_MAX_TEKST = 120000;       // tekens per rapport
// 2026-09-27b: ritlabels en het geleerde versnellingsmodel kwamen erbij. Een
// nieuwe verwerking = een nieuwe tekst = opnieuw akkoord (CLAUDE.md, Privacy).
// 2026-10-10: tankbeurten (kp_tank, #469) kwamen erbij.
// 2026-10-13: de conditiescore (#475): een onderhoudslogboek en per rit
// meetkenmerken van de motor en het rijpatroon (rit.extra.cd).
// 2026-10-20: het winterprofiel (#556): banden, ruitensproeiervloeistof en
// een plaats uit een lijst voor het weer; per rit de buitentemperatuur.
var KP_AKKOORD_VERSIE = "2026-10-20";

var KP_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS kp_akkoord (klant_id TEXT PRIMARY KEY, versie TEXT NOT NULL, op TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS kp_voertuig (id TEXT PRIMARY KEY, klant_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'actief', naam TEXT, kenteken_enc TEXT, vin_pseudo TEXT, merk TEXT, model TEXT, bouwjaar INTEGER, brandstof TEXT, motor TEXT, cilinderinhoud INTEGER, vermogen_kw INTEGER, turbo TEXT, transmissie TEXT, rijprofiel TEXT, verbruik_opgegeven REAL, kmstand INTEGER, kmstand_op TEXT, apk_tot TEXT, onderhoud_km INTEGER, onderhoud_datum TEXT, notities TEXT, gezondheid TEXT, laatst_gezien TEXT, aangemaakt TEXT NOT NULL, bijgewerkt TEXT NOT NULL, gearchiveerd_op TEXT)",
  "CREATE INDEX IF NOT EXISTS idx_kp_voertuig_klant ON kp_voertuig (klant_id, status)",
  "CREATE TABLE IF NOT EXISTS kp_rapport (id TEXT PRIMARY KEY, klant_id TEXT NOT NULL, voertuig_id TEXT NOT NULL, soort TEXT NOT NULL, titel TEXT, tekst TEXT NOT NULL, aangemaakt TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_kp_rapport_vt ON kp_rapport (voertuig_id, aangemaakt DESC)",
  "CREATE TABLE IF NOT EXISTS kp_rit (id TEXT PRIMARY KEY, klant_id TEXT NOT NULL, voertuig_id TEXT NOT NULL, start TEXT NOT NULL, eind TEXT, duur_s INTEGER, km REAL, gem_kmh REAL, max_kmh REAL, verbruik_l100 REAL, liters REAL, max_koelwater REAL, min_accu REAL, stationair_pct REAL, codes TEXT, bevindingen TEXT, extra TEXT, aangemaakt TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_kp_rit_vt ON kp_rit (voertuig_id, start DESC)",
  "CREATE TABLE IF NOT EXISTS kp_issue (id TEXT PRIMARY KEY, klant_id TEXT NOT NULL, voertuig_id TEXT NOT NULL, sleutel TEXT NOT NULL, soort TEXT NOT NULL, titel TEXT, ernst TEXT, status TEXT NOT NULL DEFAULT 'open', eerst_gezien TEXT NOT NULL, laatst_gezien TEXT NOT NULL, aantal INTEGER NOT NULL DEFAULT 1, gesloten_op TEXT, notitie TEXT)",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_kp_issue_sleutel ON kp_issue (voertuig_id, sleutel)",
  "CREATE TABLE IF NOT EXISTS kp_voorkeur (klant_id TEXT PRIMARY KEY, data TEXT NOT NULL, bijgewerkt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS kp_pid_bib (id TEXT PRIMARY KEY, merk TEXT NOT NULL, model TEXT NOT NULL DEFAULT '', code TEXT NOT NULL, ecu TEXT NOT NULL DEFAULT '', naam TEXT NOT NULL, formule TEXT NOT NULL, eenheid TEXT, bron TEXT NOT NULL, url TEXT, aangemaakt TEXT NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_kp_pid_bib_code ON kp_pid_bib (merk, model, code, ecu)",
  "CREATE TABLE IF NOT EXISTS kp_pid_stem (bib_id TEXT NOT NULL, klant_id TEXT NOT NULL, uitkomst TEXT NOT NULL, op TEXT NOT NULL, PRIMARY KEY (bib_id, klant_id))",
  "CREATE TABLE IF NOT EXISTS kp_meekijk (code TEXT PRIMARY KEY, klant_id TEXT NOT NULL, aangemaakt TEXT NOT NULL, verloopt TEXT NOT NULL, bekeken_op TEXT, aantal INTEGER NOT NULL DEFAULT 0, erbij INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS idx_kp_meekijk_klant ON kp_meekijk (klant_id)",
  "CREATE TABLE IF NOT EXISTS kp_tank (id TEXT PRIMARY KEY, klant_id TEXT NOT NULL, voertuig_id TEXT NOT NULL, op TEXT NOT NULL, soort TEXT NOT NULL DEFAULT 'brandstof', liters REAL, literprijs REAL, bedrag REAL, kwh REAL, kmstand INTEGER, vol INTEGER, bereik_dashboard INTEGER, bereik_voor INTEGER, bereik_app INTEGER, tank_voor REAL, tank_na REAL, bron TEXT NOT NULL DEFAULT 'hand', notitie TEXT, aangemaakt TEXT NOT NULL, bijgewerkt TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_kp_tank_vt ON kp_tank (voertuig_id, op DESC)",
  // De vaste expert (#646): een verkoper of garage die bij de overdracht een
  // doorlopende toestemming kreeg. kp_expertcode is de code die de expert
  // maakt en de klant invoert; kp_expert de koppeling zelf, met de versie van
  // de tekst waar de klant ja op zei.
  "CREATE TABLE IF NOT EXISTS kp_expertcode (code TEXT PRIMARY KEY, expert_u TEXT NOT NULL, expert_label TEXT, aangemaakt TEXT NOT NULL, verloopt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS kp_expert (id TEXT PRIMARY KEY, klant_id TEXT NOT NULL, expert_u TEXT NOT NULL, expert_label TEXT, sinds TEXT NOT NULL, tekst_versie TEXT NOT NULL)",
  // Nodig een vriend uit (14-11-2026): de eigen code, en wie zich ermee aanmeldde.
  "CREATE TABLE IF NOT EXISTS kp_uitnodigcode (code TEXT PRIMARY KEY, klant_id TEXT NOT NULL UNIQUE, klant_u TEXT NOT NULL, aangemaakt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS kp_uitnodiging (vriend_id TEXT PRIMARY KEY, code TEXT NOT NULL, aangemeld TEXT NOT NULL, beloond TEXT, vin_pseudo TEXT, uitnodiger_credits INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS idx_kp_uitnodiging_code ON kp_uitnodiging (code)",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_kp_expert_kl ON kp_expert (klant_id, expert_u)"
];
// Kolommen die er later bij kwamen. CREATE TABLE IF NOT EXISTS voegt op een
// bestaande tabel niets toe, dus die gaan er met ALTER bij. "duplicate column"
// betekent: stond er al — dat is de normale uitkomst na de eerste keer. Elke
// andere fout gaat gewoon naar boven.
var KP_MIGRATIES = [
  "ALTER TABLE kp_voertuig ADD COLUMN onderhoud_laatst TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN distributie TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN pid_selectie TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN versnellingen INTEGER",
  "ALTER TABLE kp_voertuig ADD COLUMN gear_model TEXT",
  "ALTER TABLE kp_rit ADD COLUMN label TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN tankinhoud INTEGER",
  "ALTER TABLE kp_voertuig ADD COLUMN brandstofprijs REAL",
  "ALTER TABLE kp_voertuig ADD COLUMN carrosserie TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN kleur TEXT",
  // Het auto-icoon is op 27-09-2026 weer weggehaald. De twee kolommen blijven
  // (weghalen kan D1 niet zonder de tabel te herbouwen), maar wat erin kwam
  // wordt gewist: gegevens bewaren waar geen functie meer bij hoort, is precies
  // wat de akkoordtekst niet belooft. Idempotent, dus veilig bij elke start.
  "UPDATE kp_voertuig SET carrosserie = NULL, kleur = NULL WHERE carrosserie IS NOT NULL OR kleur IS NOT NULL",
  "ALTER TABLE kp_voertuig ADD COLUMN eigen_pids TEXT",
  // Tankbeurten bijhouden per voertuig (#469, 13-10-2026): standaard uit.
  "ALTER TABLE kp_voertuig ADD COLUMN tanken TEXT",
  // De conditiescore (#475, 13-10-2026): standaard uit; het logboek als JSON.
  "ALTER TABLE kp_voertuig ADD COLUMN score TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN onderhoud_log TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN onderhoud_interval_km INTEGER",
  "ALTER TABLE kp_voertuig ADD COLUMN onderhoud_interval_mnd INTEGER",
  // Het winterprofiel (#556, 20-10-2026).
  "ALTER TABLE kp_voertuig ADD COLUMN plaats TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN banden TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN banden_alpine TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN banden_dot TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN banden_mm REAL",
  "ALTER TABLE kp_voertuig ADD COLUMN sproeier TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN sproeier_tot INTEGER",
  "ALTER TABLE kp_voertuig ADD COLUMN sproeier_datum TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN winter_gezien TEXT",
  // Onderhoud aan of uit en de RR-opdrachten (31-10-2026).
  "ALTER TABLE kp_voertuig ADD COLUMN onderhoud TEXT",
  "ALTER TABLE kp_voertuig ADD COLUMN rr TEXT",
  // Kan de motor cilinders uitzetten (30-12-2026)? Leeg = niet ingevuld.
  "ALTER TABLE kp_voertuig ADD COLUMN cilinderuit TEXT",
  // Besluit d deel 2 (#670, 05-11-2026): een code zonder eenheid draagt zijn
  // bereik uit OBDb, een stand zijn lijst ({ waarde: tekst } als JSON). Zonder
  // die kolommen kwam een stand uit de bibliotheek terug als kaal getal.
  "ALTER TABLE kp_pid_bib ADD COLUMN bereik_min REAL",
  "ALTER TABLE kp_pid_bib ADD COLUMN bereik_max REAL",
  "ALTER TABLE kp_pid_bib ADD COLUMN standen TEXT"
];
var _kpSchemaKlaar = false;

async function kpSchema(db) {
  if (_kpSchemaKlaar) return;
  for (const s of KP_SCHEMA) await db.prepare(s).run();
  for (const s of KP_MIGRATIES) {
    try { await db.prepare(s).run(); }
    catch (e) { if (!/duplicate column/i.test(String(e && e.message || e))) throw e; }
  }
  _kpSchemaKlaar = true;
}
__name(kpSchema, "kpSchema");

async function kpKlantId(email) {
  const d = await crypto.subtle.digest("SHA-256", _enc.encode("pidlane-klant:" + String(email || "").trim().toLowerCase()));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(kpKlantId, "kpKlantId");

function kpNu() { return new Date().toISOString(); }
__name(kpNu, "kpNu");

function kpId() { return crypto.randomUUID(); }
__name(kpId, "kpId");

// ── Kenteken: normaliseren en versleutelen ─────────────────────────
function kpKentekenNorm(k) {
  const s = String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{1,8}$/.test(s) ? s : "";
}
__name(kpKentekenNorm, "kpKentekenNorm");

async function kpSleutel(env) {
  const b64 = String(env && env.KENTEKEN_SLEUTEL || "").trim();
  if (!b64) return null;
  let ruw;
  try { ruw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); }
  catch (e) { console.error("[klantplatform] KENTEKEN_SLEUTEL is geen base64"); return null; }
  if (ruw.length !== 32) { console.error("[klantplatform] KENTEKEN_SLEUTEL is geen 32 bytes maar " + ruw.length); return null; }
  return crypto.subtle.importKey("raw", ruw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
__name(kpSleutel, "kpSleutel");

function kpB64(bytes) { let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); }
__name(kpB64, "kpB64");

async function kpVersleutel(sleutel, tekst, klantId) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  // De klant-id als extra gegeven: een versleuteld kenteken dat naar een
  // andere klant gekopieerd wordt, is daar niet te ontsleutelen.
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: _enc.encode(klantId) }, sleutel, _enc.encode(tekst));
  return "v1:" + kpB64(iv) + ":" + kpB64(new Uint8Array(ct));
}
__name(kpVersleutel, "kpVersleutel");

async function kpOntsleutel(sleutel, waarde, klantId) {
  const m = /^v1:([^:]+):(.+)$/.exec(String(waarde || ""));
  if (!m || !sleutel) return null;
  try {
    const iv = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
    const ct = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: _enc.encode(klantId) }, sleutel, ct);
    return new TextDecoder().decode(pt);
  } catch (e) {
    console.error("[klantplatform] kenteken niet te ontsleutelen — andere sleutel of andere klant");
    return null;
  }
}
__name(kpOntsleutel, "kpOntsleutel");

// ── Velden: wat een klant mag zetten, en hoe ──────────────────────
// Eén lijst. Wat hier niet staat, komt de tabel niet in.
var KP_VELDEN = {
  naam: { soort: "tekst", max: 40 },
  merk: { soort: "tekst", max: 40 },
  model: { soort: "tekst", max: 60 },
  bouwjaar: { soort: "geheel", min: 1950, max: 2100 },
  brandstof: { soort: "keuze", uit: ["benzine", "diesel", "hybride", "plug-in hybride", "elektrisch", "lpg", "cng", "onbekend"] },
  motor: { soort: "tekst", max: 60 },
  cilinderinhoud: { soort: "geheel", min: 0, max: 10000 },
  vermogen_kw: { soort: "geheel", min: 0, max: 2000 },
  turbo: { soort: "keuze", uit: ["ja", "nee", "onbekend"] },
  cilinderuit: { soort: "keuze", uit: ["ja", "nee"] },
  transmissie: { soort: "keuze", uit: ["handgeschakeld", "automaat", "onbekend"] },
  versnellingen: { soort: "geheel", min: 1, max: 10 },
  tankinhoud: { soort: "geheel", min: 10, max: 200 },
  tanken: { soort: "keuze", uit: ["aan", "uit"] },
  // Onderhoud bijhouden (31-10-2026): leeg = aan, zoals het altijd was.
  onderhoud: { soort: "keuze", uit: ["aan", "uit"] },
  // Een literprijs heeft drie decimalen (1,959): "getal" rondt op één af.
  brandstofprijs: { soort: "prijs", min: 0.1, max: 5 },
  rijprofiel: { soort: "keuze", uit: ["stad", "gemengd", "snelweg", "korte ritten", "aanhanger of caravan"] },
  verbruik_opgegeven: { soort: "getal", min: 0, max: 50 },
  kmstand: { soort: "geheel", min: 0, max: 2000000 },
  apk_tot: { soort: "datum" },
  onderhoud_km: { soort: "geheel", min: 0, max: 2000000 },
  onderhoud_datum: { soort: "datum" },
  onderhoud_laatst: { soort: "tekst", max: 80 },
  // De conditiescore (#475): aan/uit, het interval uit het onderhoudsboekje
  // en het logboek. Zelfde regels als PLConditie.beurt() in pidlane-conditie.js.
  score: { soort: "keuze", uit: ["aan", "uit"] },
  onderhoud_interval_km: { soort: "geheel", min: 1000, max: 100000 },
  onderhoud_interval_mnd: { soort: "geheel", min: 1, max: 60 },
  onderhoud_log: { soort: "onderhoudlog", max: 60 },
  distributie: { soort: "tekst", max: 80 },
  notities: { soort: "tekst", max: 1000 },
  pid_selectie: { soort: "pidlijst", max: 200 },
  // Eigen PIDs van de klant (dealercodes): alleen LEES-diensten 21xx en
  // 22xxxx, een formule met alleen A–H, [n], getallen, + - * /, haakjes en S16( ). Zelfde
  // regels als PLEigen.controleer() in pidlane-uitgebreid.js.
  // Geen klantgrens meer op eigen PIDs (31-10-2026): de app waarschuwt boven
  // de 20, maar weigert niet. 500 is alleen een opslagvangnet tegen misbruik.
  eigen_pids: { soort: "eigenpids", max: 500 },
  // RR, eigen meetopdrachten (31-10-2026): zelfde regels als
  // PLRR.normaliseer() in public/pidlane-rr.js; test-rr.js vergelijkt ze.
  rr: { soort: "rr", max: 10 },
  vin_pseudo: { soort: "tekst", max: 32, patroon: /^[0-9a-f]{8,32}$/ },
  // Het winterprofiel (#556, 20-10-2026). Zelfde keuzes als WINTER_KEUZES in
  // public/pidlane-winter.js; test-winter.js vergelijkt de twee. De plaats is
  // een id uit WEER_PLAATSEN: waar de auto 's nachts staat, op een stad na.
  plaats: { soort: "keuze", uit: Object.keys(WEER_PLAATSEN) },
  banden: { soort: "keuze", uit: ["zomer", "winter", "all-season", "weet niet"] },
  banden_alpine: { soort: "keuze", uit: ["ja", "alleen m+s", "weet niet"] },
  // DOT-code: week en jaar, vier cijfers (4521 = week 45 van 2021).
  banden_dot: { soort: "tekst", max: 4, patroon: /^(0[1-9]|[1-4][0-9]|5[0-3])[0-9]{2}$/ },
  banden_mm: { soort: "getal", min: 0, max: 15 },
  sproeier: { soort: "keuze", uit: ["zomer", "winter", "weet niet"] },
  sproeier_tot: { soort: "geheel", min: -60, max: 0 },
  sproeier_datum: { soort: "datum" },
  // Welke seizoensbanner deze klant al zag: "winter-2026", "zomer-2027".
  winter_gezien: { soort: "tekst", max: 12, patroon: /^(winter|zomer)-\d{4}$/ }
};

// Eén RR (31-10-2026). Alleen de vorm: tekst kort, PIDs als sleutel, keuzes
// uit hun lijst. Wat er gemeten wordt, bepaalt de app; hier komt geen code
// binnen die ergens uitgevoerd wordt.
var KP_RR = { tempo: [1, 2, 5, 10, 30, 60], opbouw: ["tijdreeks", "samenvatting", "beide"], export: ["csv", "csv-int", "json"], start: ["knop", "verbinden"], ops: [">", ">=", "<", "<="] };
function kpRrOpdracht(o) {
  o = o || {};
  const t = (x, m) => String(x == null ? "" : x).replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, m);
  const pidOk = (p) => /^[A-Za-z0-9_.:@-]{2,24}$/.test(String(p || ""));
  const klok = (k) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(k || "")) ? String(k) : "";
  const naam = t(o.naam, 40);
  if (!naam) return { fout: "zonder naam" };
  if (!Array.isArray(o.sensoren) || !o.sensoren.length || o.sensoren.length > 12) return { fout: "1 tot 12 sensoren" };
  const sensoren = [];
  for (const x of o.sensoren) {
    if (!x || !pidOk(x.pid)) return { fout: "een sensor zonder geldige code" };
    const e = t(x.eenheid, 12);
    sensoren.push(e ? { pid: String(x.pid), eenheid: e } : { pid: String(x.pid) });
  }
  const tempo = Number(o.tempo);
  if (KP_RR.tempo.indexOf(tempo) < 0) return { fout: "een tempo dat niet in de lijst staat" };
  const v = o.venster || {};
  const voorw = Array.isArray(v.voorwaarden) ? v.voorwaarden : [];
  if (voorw.length > 3) return { fout: "hoogstens 3 voorwaarden" };
  const voorwaarden = [];
  for (const w of voorw) {
    const g = Number(w && w.waarde);
    if (!w || !pidOk(w.pid) || KP_RR.ops.indexOf(w.op) < 0 || !isFinite(g)) return { fout: "een voorwaarde die niet compleet is" };
    voorwaarden.push({ pid: String(w.pid), op: w.op, waarde: g });
  }
  const maxMin = v.maxMin === null || v.maxMin === undefined || v.maxMin === "" ? null : Math.round(Number(v.maxMin));
  if (maxMin !== null && !(maxMin >= 1 && maxMin <= 1440)) return { fout: "hoogstens 1 tot 1440 minuten" };
  const van = klok(v.van), tot = klok(v.tot);
  if (!!van !== !!tot) return { fout: "een tijdvak zonder begin of eind" };
  return { rr: {
    id: /^[a-z0-9]{6,20}$/.test(String(o.id || "")) ? String(o.id) : "rr" + Date.now().toString(36),
    naam, doel: t(o.doel, 200), sensoren, tempo,
    venster: { start: KP_RR.start.indexOf(v.start) >= 0 ? v.start : "knop", van, tot, maxMin, voorwaarden },
    opbouw: KP_RR.opbouw.indexOf(o.opbouw) >= 0 ? o.opbouw : "tijdreeks",
    export: KP_RR.export.indexOf(o.export) >= 0 ? o.export : "csv",
    rapport: !!o.rapport
  } };
}
__name(kpRrOpdracht, "kpRrOpdracht");

// Eén beurt uit het onderhoudslogboek (#475). Een datum die niet in de
// toekomst ligt, een km-stand of niets, alleen bekende onderdelen, een
// korte notitie. Zelfde regels als PLConditie.beurt().
var KP_ONDERHOUD_WAT = ["olie", "oliefilter", "luchtfilter", "bougies", "brandstoffilter", "distributie", "remvloeistof", "koelvloeistof", "remmen", "accu"];
// Ander werk (#426): geen interval, wel inleren. Zelfde lijst als WERK in
// pidlane-conditie.js; test-klantplatform.js vergelijkt de twee.
var KP_ONDERHOUD_WERK = ["gasklep", "injector", "katalysator", "lambdasonde", "luchtmassameter", "roetfilter", "egr", "ecu"];
function kpOnderhoudBeurt(b) {
  b = b || {};
  const datum = String(b.datum || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || isNaN(new Date(datum))) return { fout: "een beurt zonder geldige datum" };
  if (new Date(datum).getTime() > Date.now() + 864e5) return { fout: "een beurt in de toekomst" };
  let km = null;
  if (b.km !== null && b.km !== undefined && b.km !== "") {
    km = Number(b.km);
    if (!isFinite(km) || km < 0 || km > 2000000) return { fout: "een beurt met een onmogelijke km-stand" };
    km = Math.round(km);
  }
  const wat = (Array.isArray(b.wat) ? b.wat : []).map((x) => String(x)).filter((x, i, l) => KP_ONDERHOUD_WAT.indexOf(x) >= 0 && l.indexOf(x) === i);
  const werk = (Array.isArray(b.werk) ? b.werk : []).map((x) => String(x)).filter((x, i, l) => KP_ONDERHOUD_WERK.indexOf(x) >= 0 && l.indexOf(x) === i);
  if (!wat.length && !werk.length) return { fout: "een beurt zonder onderdelen" };
  const o = { datum, km, wat };
  if (werk.length) o.werk = werk;
  const notitie = String(b.notitie == null ? "" : b.notitie).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 80);
  if (notitie) o.notitie = notitie;
  return { beurt: o };
}
__name(kpOnderhoudBeurt, "kpOnderhoudBeurt");

// Eén eigen PID, voor het voertuig én voor de bibliotheek: dezelfde regels
// als PLEigen.controleer() in pidlane-uitgebreid.js. Alleen LEES-diensten
// (21xx, 22xxxx); de formule alleen A–H, [n], getallen, + - * /, haakjes en
// S8( )…S32( ) voor een getal met teken (#670), en [b:n] voor een bitveld
// (besluit d deel 2: standen, n van 1 tot 32 bits vanaf bit b);
// het ECU-adres (optioneel) een fysiek adres, 7xx of 18DAxxF1, of "tx>rx"
// voor een ander antwoordadres (VAG 70E>778, PSA 6A2>682), 22-10-2026.
var KP_EIGEN_CODE = /^(21[0-9A-F]{2}|22[0-9A-F]{4})$/;
var KP_EIGEN_ECU = /^(7[0-9A-F]{2}|18DA[0-9A-F]{2}F1|[67][0-9A-F]{2}>[0-9A-F]{3}|[0-9A-F]{2}FC00[0-9A-F]{2}>[0-9A-F]{2}FE00[0-9A-F]{2}|[67][0-9A-F]{2}:[0-9A-F]{2}>[67][0-9A-F]{2})$/;
var KP_EIGEN_TEMPO = ["snel", "normaal", "traag", "minuut"];
function kpEigenPid(e) {
  e = e || {};
  const code = String(e.code || "").toUpperCase().replace(/\s+/g, "");
  if (!KP_EIGEN_CODE.test(code)) return { fout: "alleen leescodes 21xx of 22xxxx, niet: " + code.slice(0, 10) };
  const ecu = String(e.ecu || "").toUpperCase().replace(/\s+/g, "");
  if (ecu && !KP_EIGEN_ECU.test(ecu)) return { fout: "ECU-adres van " + code + " moet 7xx, 18DAxxF1 of tx>rx (70E>778, 17FC0076>17FE0076, 6F1:12>612) zijn" };
  const f = String(e.formule || "A").replace(/\s+/g, "").toUpperCase();
  if (f.length > 80 || !/^[A-HS0-9.,:+\-*/()[\]]+$/.test(f) || /S(?!(8|16|24|32)\()/.test(f) || !kpBitveldenGoed(f)) return { fout: "formule van " + code + " mag alleen A–H, [n], [b:n], getallen, + - * /, haakjes en S8( )…S32( ) bevatten" };
  const naamE = String(e.naam || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40);
  if (!naamE) return { fout: "eigen PID " + code + " heeft geen naam" };
  const o = { code, naam: naamE, formule: f, eenheid: String(e.eenheid || "").trim().slice(0, 12) };
  if (ecu) o.ecu = ecu;
  // Een gekozen tempo blijft staan, ook "normaal": zonder keuze kiest de app
  // zelf (een band elke minuut), en dan moet "normaal" daar iets tegen zeggen.
  if (e.tempo && KP_EIGEN_TEMPO.indexOf(e.tempo) >= 0) o.tempo = e.tempo;
  const mn = Number(e.min), mx = Number(e.max);
  if (e.min !== "" && e.min != null && e.max !== "" && e.max != null && isFinite(mn) && isFinite(mx) && mx > mn) { o.min = mn; o.max = mx; }
  if (e.standen != null) {
    const st = kpStanden(e.standen);
    if (!st) return { fout: "standen van " + code + " moeten { geheel getal: tekst } zijn, hoogstens 32" };
    o.standen = st;
  }
  return o;
}
__name(kpEigenPid, "kpEigenPid");
// Elke ":" hoort in een bitveld [b:n], b 0…2047 en n 1…32. Zelfde regel als formule() in de app.
function kpBitveldenGoed(f) {
  const velden = f.match(/\[\d+:\d+\]/g) || [];
  if (/:/.test(f.replace(/\[\d+:\d+\]/g, ""))) return false;
  return velden.every((v) => { const m = /^\[(\d{1,4}):(\d{1,2})\]$/.exec(v); return !!m && Number(m[1]) <= 2047 && Number(m[2]) >= 1 && Number(m[2]) <= 32; });
}
__name(kpBitveldenGoed, "kpBitveldenGoed");
// Standen van een aan/uit of keuzelijst: { geheel getal: tekst }, hoogstens 32,
// tekst tot 24 tekens; anders null. Zelfde regel als standenSchoon() in de app.
function kpStanden(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const ks = Object.keys(x);
  if (!ks.length || ks.length > 32 || ks.some((k) => !/^\d{1,10}$/.test(k))) return null;
  const uit = {};
  for (const k of ks) {
    const t = String(x[k] == null ? "" : x[k]).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 24);
    if (!t) return null;
    uit[Number(k)] = t;
  }
  return uit;
}
__name(kpStanden, "kpStanden");

// Merk en model als sleutel voor de bibliotheek: kleine letters, alleen
// letters en cijfers, van het model alleen het eerste woord. "CX-5 2.2
// Skyactiv-D" en "cx5" zijn dan hetzelfde model; "Golf VII" wordt "golf".
function kpMerkSleutel(m) { return String(m || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30); }
__name(kpMerkSleutel, "kpMerkSleutel");
// Het RDW geeft de handelsbenaming mét het merk ("MAZDA CX-5"). Het eerste
// woord was dan "mazda", en zo kwamen codes van dezelfde auto onder twee
// sleutels terecht ("cx5" en "mazda") — de rempedaal- en remdruksensoren van
// 07-10 waren voor de RDW-profielen onzichtbaar (31-10-2026). Het merk gaat
// er nu vooraf af, op letters en cijfers en niet op woorden, zodat het voor
// elk merk werkt: "LAND ROVER DISCOVERY" → discovery, "MERCEDES-BENZ C 200"
// → c, "LYNK & CO 01" → 01, "MAZDA3" en "MAZDA 3" → 3. Wat er vóór die datum
// onder een andere sleutel kwam, leest kpModelAliassen() mee; er wordt niets
// verhuisd.
function kpModelSleutel(m, merk) {
  let t = String(m || "").toLowerCase().trim();
  const mk = kpMerkSleutel(merk);
  if (mk) {
    let n = 0, k = 0;
    while (k < t.length && n < mk.length) { if (/[a-z0-9]/.test(t[k])) { if (t[k] !== mk[n]) break; n++; } k++; }
    if (n === mk.length && /[a-z0-9]/.test(t.slice(k))) t = t.slice(k).replace(/^[^a-z0-9]+/, "");
  }
  return String(t.split(/\s+/)[0] || "").replace(/[^a-z0-9]/g, "").slice(0, 30);
}
__name(kpModelSleutel, "kpModelSleutel");
// De sleutels waaronder dit model vóór 31-10-2026 kan staan: het eerste woord
// zoals het toen telde, en het merk zelf (dat was altijd de RDW-fout: een
// model dat zo heet als zijn merk bestaat niet).
function kpModelAliassen(m, merk) {
  const oud = String(m || "").toLowerCase().trim().split(/\s+/)[0].replace(/[^a-z0-9]/g, "").slice(0, 30);
  return [oud || "-", kpMerkSleutel(merk) || "-"];
}
__name(kpModelAliassen, "kpModelAliassen");

function kpVeld(naam, waarde) {
  const d = KP_VELDEN[naam];
  if (!d) return { fout: "onbekend veld: " + naam };
  if (waarde === null || waarde === undefined || waarde === "") return { waarde: null };
  if (d.soort === "tekst") {
    const s = String(waarde).trim().slice(0, d.max);
    if (d.patroon && !d.patroon.test(s)) return { fout: naam + " heeft niet de verwachte vorm" };
    return { waarde: s };
  }
  if (d.soort === "keuze") {
    const s = String(waarde).trim().toLowerCase();
    return d.uit.indexOf(s) >= 0 ? { waarde: s } : { fout: naam + " moet een van " + d.uit.join(", ") + " zijn" };
  }
  if (d.soort === "geheel" || d.soort === "getal") {
    const n = Number(waarde);
    if (!isFinite(n) || n < d.min || n > d.max) return { fout: naam + " ligt buiten " + d.min + "–" + d.max };
    return { waarde: d.soort === "geheel" ? Math.round(n) : Math.round(n * 10) / 10 };
  }
  if (d.soort === "prijs") {
    const n = Number(String(waarde).replace(",", "."));
    if (!isFinite(n) || n < d.min || n > d.max) return { fout: naam + " ligt buiten " + d.min + "–" + d.max };
    return { waarde: Math.round(n * 1000) / 1000 };
  }
  if (d.soort === "pidlijst") {
    if (!Array.isArray(waarde)) return { fout: naam + " moet een lijst zijn" };
    const l = [];
    for (const x of waarde.slice(0, d.max)) {
      const p = String(x || "").toUpperCase();
      if (!/^[0-9A-F]{4,6}$/.test(p)) return { fout: naam + " bevat geen geldige PID: " + p.slice(0, 10) };
      if (l.indexOf(p) < 0) l.push(p);
    }
    return { waarde: JSON.stringify(l) };
  }
  if (d.soort === "eigenpids") {
    if (!Array.isArray(waarde)) return { fout: naam + " moet een lijst zijn" };
    if (waarde.length > d.max) return { fout: "meer dan " + d.max + " eigen PIDs past niet in de opslag" };
    const l = [], gezien = {};
    for (const e of waarde) {
      const r = kpEigenPid(e);
      if (r.fout) return r;
      const sleutel = r.code + "@" + (r.ecu || "");
      if (gezien[sleutel]) continue;
      gezien[sleutel] = 1;
      l.push(r);
    }
    return { waarde: JSON.stringify(l) };
  }
  if (d.soort === "rr") {
    if (!Array.isArray(waarde)) return { fout: naam + " moet een lijst zijn" };
    if (waarde.length > d.max) return { fout: "hoogstens " + d.max + " RR's per voertuig" };
    const l = [];
    for (const o of waarde) {
      const r = kpRrOpdracht(o);
      if (r.fout) return { fout: "RR: " + r.fout };
      l.push(r.rr);
    }
    return { waarde: JSON.stringify(l) };
  }
  if (d.soort === "onderhoudlog") {
    if (!Array.isArray(waarde)) return { fout: naam + " moet een lijst zijn" };
    if (waarde.length > d.max) return { fout: "hoogstens " + d.max + " beurten in het logboek" };
    const l = [];
    for (const b of waarde) {
      const r = kpOnderhoudBeurt(b);
      if (r.fout) return { fout: "onderhoudslogboek: " + r.fout };
      l.push(r.beurt);
    }
    l.sort((a, b) => (a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0));
    return { waarde: JSON.stringify(l) };
  }
  if (d.soort === "datum") {
    const s = String(waarde).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s)) ? { waarde: s } : { fout: naam + " is geen datum (JJJJ-MM-DD)" };
  }
  return { fout: "veld " + naam + " zonder soort" };
}
__name(kpVeld, "kpVeld");

function kpJson(v, max) {
  if (v === undefined || v === null) return null;
  const s = JSON.stringify(v);
  return s.length > (max || 8000) ? null : s;
}
__name(kpJson, "kpJson");

function kpLees(s) {
  if (!s) return null;
  try { return JSON.parse(s); } catch (e) { console.error("[klantplatform] kapotte JSON in de database"); return null; }
}
__name(kpLees, "kpLees");

async function kpVoertuigVan(db, klantId, id) {
  if (!id) return null;
  return db.prepare("SELECT * FROM kp_voertuig WHERE id = ? AND klant_id = ?").bind(String(id), klantId).first();
}
__name(kpVoertuigVan, "kpVoertuigVan");

async function kpVoertuigPubliek(v, sleutel, klantId) {
  const uit = Object.assign({}, v);
  delete uit.klant_id;
  delete uit.kenteken_enc;
  uit.kenteken = v.kenteken_enc ? await kpOntsleutel(sleutel, v.kenteken_enc, klantId) : null;
  uit.kentekenLeesbaar = !v.kenteken_enc || uit.kenteken !== null;
  uit.gezondheid = kpLees(v.gezondheid);
  uit.pid_selectie = kpLees(v.pid_selectie);
  uit.gear_model = kpLees(v.gear_model);
  uit.eigen_pids = kpLees(v.eigen_pids);
  uit.onderhoud_log = kpLees(v.onderhoud_log) || [];
  uit.rr = kpLees(v.rr) || [];
  return uit;
}
__name(kpVoertuigPubliek, "kpVoertuigPubliek");

// ── De VIN is de master voor de techniek (28-09-2026) ─────────────
// Twee accounts met dezelfde auto (hetzelfde VIN-pseudoniem) delen de
// technische gegevens: wat de een zet, staat ook bij de ander, en wie de auto
// later koppelt krijgt wat er al bekend is. Ritten, rapporten, km-stand,
// onderhoud, notities, kenteken en APK blijven per account — die staan hier
// dus niet in. Alleen accounts met het akkoord van deze versie doen mee, in
// beide richtingen: die tekst noemt het delen.
var KP_VIN_TECHNIEK = ["merk", "model", "bouwjaar", "brandstof", "motor", "cilinderinhoud", "vermogen_kw", "turbo",
  "transmissie", "versnellingen", "tankinhoud", "eigen_pids", "gear_model"];
async function kpVinDelen(c, v, zet, nieuwKoppel) {
  if (!v || !v.vin_pseudo) return 0;
  const mee = "klant_id IN (SELECT klant_id FROM kp_akkoord WHERE versie = ?)";
  // 1 — pas gekoppeld: wat hier nog leeg is, uit de laatst bijgewerkte
  // zusterauto. Wat de klant in dezelfde opslag zelf invulde, wint.
  if (nieuwKoppel) {
    const bron = await c.db.prepare("SELECT * FROM kp_voertuig WHERE vin_pseudo = ? AND id != ? AND " + mee + " ORDER BY bijgewerkt DESC LIMIT 1")
      .bind(v.vin_pseudo, v.id, KP_AKKOORD_VERSIE).first();
    if (bron) {
      const vul = KP_VIN_TECHNIEK.filter((k) => !(k in zet) && (v[k] === null || v[k] === undefined || v[k] === "") && bron[k] !== null && bron[k] !== undefined && bron[k] !== "");
      if (vul.length) await c.db.prepare("UPDATE kp_voertuig SET " + vul.map((k) => k + " = ?").join(", ") + " WHERE id = ?")
        .bind(...vul.map((k) => bron[k]), v.id).run();
    }
  }
  // 2 — wat deze opslag aan techniek zette, naar de andere auto's met dit VIN.
  const kol = KP_VIN_TECHNIEK.filter((k) => k in zet);
  if (!kol.length) return 0;
  const r = await c.db.prepare("UPDATE kp_voertuig SET " + kol.map((k) => k + " = ?").join(", ") + ", bijgewerkt = ? WHERE vin_pseudo = ? AND id != ? AND " + mee)
    .bind(...kol.map((k) => zet[k]), kpNu(), v.vin_pseudo, v.id, KP_AKKOORD_VERSIE).run();
  return (r && r.meta && r.meta.changes) || 0;
}
__name(kpVinDelen, "kpVinDelen");

async function kpBibErbij(db, merk, model, e, bron, url) {
  const al = await db.prepare("SELECT id FROM kp_pid_bib WHERE merk = ? AND model = ? AND code = ? AND ecu = ?").bind(merk, model, e.code, e.ecu || "").first();
  if (al) {
    // Een online kandidaat die een klant bewezen heeft, wordt een klantcode.
    if (bron === "klant") await db.prepare("UPDATE kp_pid_bib SET bron = 'klant' WHERE id = ?").bind(al.id).run();
    return al.id;
  }
  const id = kpId();
  // e komt altijd door kpEigenPid(): min/max alleen als paar, standen al gekeurd.
  const bereik = typeof e.min === "number" && typeof e.max === "number";
  await db.prepare("INSERT INTO kp_pid_bib (id, merk, model, code, ecu, naam, formule, eenheid, bron, url, aangemaakt, bereik_min, bereik_max, standen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, merk, model, e.code, e.ecu || "", e.naam, e.formule, e.eenheid || null, bron, url, kpNu(),
      bereik ? e.min : null, bereik ? e.max : null, e.standen ? JSON.stringify(e.standen) : null).run();
  return id;
}
__name(kpBibErbij, "kpBibErbij");

async function kpBibStem(db, id, klantId, uitkomst) {
  await db.prepare("INSERT INTO kp_pid_stem (bib_id, klant_id, uitkomst, op) VALUES (?, ?, ?, ?) ON CONFLICT(bib_id, klant_id) DO UPDATE SET uitkomst = excluded.uitkomst, op = excluded.op")
    .bind(id, klantId, uitkomst, kpNu()).run();
}
__name(kpBibStem, "kpBibStem");

var KP_KLANT_TABELLEN = ["kp_rapport", "kp_rit", "kp_tank", "kp_issue", "kp_voertuig", "kp_voorkeur", "kp_pid_stem", "kp_meekijk", "kp_expert", "kp_akkoord"];
async function kpAlleWissen(db, klantId, o = {}) {
  const uit = {};
  for (const t of KP_KLANT_TABELLEN) {
    if (o.behoudAkkoord && t === "kp_akkoord") continue;
    const r = await db.prepare("DELETE FROM " + t + " WHERE klant_id = ?").bind(klantId).run();
    uit[t] = (r && r.meta && r.meta.changes) || 0;
  }
  // De uitnodiging (14-11-2026) hoort bij het account, niet bij een auto:
  // een schone start laat hem staan, alles wissen en verwijderen niet. Ook de
  // rijen van vrienden die met deze code kwamen gaan mee: daarin staat de code,
  // en via die code het e-mailadres van deze klant.
  if (!o.behoudAkkoord) {
    const code = await db.prepare("SELECT code FROM kp_uitnodigcode WHERE klant_id = ?").bind(klantId).first();
    if (code) uit.kp_uitnodiging_vrienden = ((await db.prepare("DELETE FROM kp_uitnodiging WHERE code = ?").bind(code.code).run()).meta || {}).changes || 0;
    uit.kp_uitnodiging = ((await db.prepare("DELETE FROM kp_uitnodiging WHERE vriend_id = ?").bind(klantId).run()).meta || {}).changes || 0;
    uit.kp_uitnodigcode = ((await db.prepare("DELETE FROM kp_uitnodigcode WHERE klant_id = ?").bind(klantId).run()).meta || {}).changes || 0;
  }
  return uit;
}
__name(kpAlleWissen, "kpAlleWissen");

// Schone start bij het inloggen (29-10-2026). Wist wat dit account op het
// platform heeft, met dezelfde lijst als "Alles wissen". Het akkoord blijft:
// dat is een toestemming van de persoon, geen gegeven van een auto, en anders
// vraagt elke testlogin het opnieuw. Tegoed en account staan in `klanten` en
// worden hier niet geraakt. De gedeelde PID-bibliotheek (kp_pid_bib) ook niet:
// die hoort bij merk en model, niet bij deze klant.
async function klantSchoneStart(env, email) {
  const db = env.LOGDB;
  await kpSchema(db);
  return kpAlleWissen(db, await kpKlantId(email), { behoudAkkoord: true });
}
__name(klantSchoneStart, "klantSchoneStart");

// ── Voorkeuren: wat een klant standaard wil bij het inloggen ────────
// Eén object per klant. Alleen wat hier staat komt de tabel in; een sleutel
// die ontbreekt betekent "laat het toestel het bepalen". Dezelfde lijst staat
// als VOORKEUR_SPEC in public/pidlane-voorkeur.js; test-voorkeur.js eist dat
// de sleutels en keuzes gelijk zijn.
var KP_VOORKEUR = {
  // full/numbers/dots blijven geldig: een account kan ze dragen van vóór 01-10-2026 (de app zet ze om naar overzicht).
  weergave: { soort: "keuze", uit: ["overzicht", "slim", "visueel", "full", "numbers", "dots"] },
  tekst: { soort: "keuze", uit: ["s", "m", "l"] },
  letter: { soort: "geheel", min: 10, max: 18 },
  waakronde: { soort: "janee" },
  ritmonitor: { soort: "janee" },
  bulk: { soort: "janee" },
  autoVerbinden: { soort: "janee" },
  favorieten: { soort: "lijst", patroon: /^wc-[a-z0-9-]{1,40}$/, max: 12 },
  start: { soort: "keuze", uit: ["start", "live"] },
  foutcodesNaVerbinden: { soort: "janee" },
  meldingApk: { soort: "janee" },
  meldingRit: { soort: "janee" },
  meldingPunten: { soort: "janee" },
  rapport: { soort: "keuze", uit: ["kort", "normaal", "uitgebreid"] },
  verbruik: { soort: "keuze", uit: ["l100", "kml"] },
  druk: { soort: "keuze", uit: ["bar", "psi"] },
  adapterType: { soort: "keuze", uit: ["mxplus", "elm327", "ble", "onbekend"] },
  adapterNaam: { soort: "tekst", max: 60 },
  adapterAdres: { soort: "tekst", max: 17, patroon: /^[0-9A-Fa-f]{2}(:[0-9A-Fa-f]{2}){5}$/ },
  scanBekend: { soort: "keuze", uit: ["vragen", "overslaan", "altijd"] },
  samenvatting: { soort: "janee" },
  oudeData: { soort: "keuze", uit: ["vragen", "ja", "nee"] },
  // De indeling van het startscherm (PLThuis): b:/-b: blok aan/uit, s: doel, p: basis.
  thuis: { soort: "lijst", patroon: /^-?[bsp]:[a-z]{2,14}$/, max: 24 }
};

function kpVoorkeurSchoon(inv) {
  const uit = {}, fouten = [];
  Object.keys(inv || {}).forEach((k) => {
    const d = KP_VOORKEUR[k];
    const w = inv[k];
    if (!d || w === null || w === undefined || w === "") return;   // onbekend of leeg: niet bewaren
    if (d.soort === "keuze") { if (d.uit.indexOf(w) >= 0) uit[k] = w; else fouten.push(k); }
    else if (d.soort === "janee") { if (w === true || w === false) uit[k] = w; else fouten.push(k); }
    else if (d.soort === "geheel") { const n = Number(w); if (Number.isInteger(n) && n >= d.min && n <= d.max) uit[k] = n; else fouten.push(k); }
    else if (d.soort === "tekst") { const t = String(w).slice(0, d.max); if (!d.patroon || d.patroon.test(t)) uit[k] = t; else fouten.push(k); }
    else if (d.soort === "lijst") {
      if (!Array.isArray(w)) { fouten.push(k); return; }
      const l = w.map(String).filter((x) => d.patroon.test(x));
      if (l.length !== w.length) { fouten.push(k); return; }
      uit[k] = l.filter((x, i) => l.indexOf(x) === i).slice(0, d.max);
    }
  });
  return { voorkeur: uit, fouten };
}
__name(kpVoorkeurSchoon, "kpVoorkeurSchoon");

// ── De acties ──────────────────────────────────────────────────────
var KP_ACTIES = {
  // Nodig een vriend uit (14-11-2026): eigen code en de stand. Geen akkoord
  // van Mijn voertuigen nodig — er staat niets van een auto in. Probeert ook
  // de eigen beloning als vriend: die kan blijven hangen als het
  // verbindprofiel pas na het opslaan van de auto binnenkwam.
  async uitnodiging(c) {
    if (!c.u) return { ok: false, error: "Uitnodigen kan alleen met een klantaccount.", code: 403 };
    let beloning = null;
    try { beloning = await uitnodigBeloon(c); }
    catch (e) { console.error("[uitnodiging] beloning niet beoordeeld :: " + String(e && e.message || e)); }
    return Object.assign(await uitnodigStand(c), { beloning });
  },

  async voorkeuren(c) {
    const r = await c.db.prepare("SELECT data, bijgewerkt FROM kp_voorkeur WHERE klant_id = ?").bind(c.klantId).first();
    return { ok: true, voorkeur: r ? (kpLees(r.data) || {}) : {}, bijgewerkt: r ? r.bijgewerkt : null };
  },

  async voorkeuren_opslaan(c, b) {
    const s = kpVoorkeurSchoon(b.voorkeur);
    if (s.fouten.length) return { ok: false, error: "Ongeldige voorkeur: " + s.fouten.join(", "), code: 400 };
    const nu = kpNu();
    await c.db.prepare("INSERT INTO kp_voorkeur (klant_id, data, bijgewerkt) VALUES (?, ?, ?) ON CONFLICT(klant_id) DO UPDATE SET data = excluded.data, bijgewerkt = excluded.bijgewerkt")
      .bind(c.klantId, JSON.stringify(s.voorkeur), nu).run();
    return { ok: true, voorkeur: s.voorkeur, bijgewerkt: nu };
  },

  async stand(c) {
    const ak = await c.db.prepare("SELECT versie, op FROM kp_akkoord WHERE klant_id = ?").bind(c.klantId).first();
    const akkoord = !!(ak && ak.versie === KP_AKKOORD_VERSIE);
    if (!akkoord) return { ok: true, akkoord: false, akkoordVersie: KP_AKKOORD_VERSIE, eerderAkkoord: ak ? ak.versie : null, voertuigen: [] };
    const rijen = (await c.db.prepare("SELECT * FROM kp_voertuig WHERE klant_id = ? ORDER BY status, aangemaakt").bind(c.klantId).all()).results || [];
    const telling = async (sql, id) => ((await c.db.prepare(sql).bind(id).first()) || {}).n || 0;
    const voertuigen = [];
    for (const v of rijen) {
      const p = await kpVoertuigPubliek(v, c.sleutel, c.klantId);
      p.aantal = {
        rapporten: await telling("SELECT COUNT(*) AS n FROM kp_rapport WHERE voertuig_id = ?", v.id),
        ritten: await telling("SELECT COUNT(*) AS n FROM kp_rit WHERE voertuig_id = ?", v.id),
        openIssues: await telling("SELECT COUNT(*) AS n FROM kp_issue WHERE voertuig_id = ? AND status = 'open'", v.id)
      };
      p.laatsteRit = await c.db.prepare("SELECT id, start, km, verbruik_l100 FROM kp_rit WHERE voertuig_id = ? ORDER BY start DESC LIMIT 1").bind(v.id).first();
      voertuigen.push(p);
    }
    return { ok: true, akkoord: true, akkoordOp: ak.op, akkoordVersie: KP_AKKOORD_VERSIE, maxActief: KP_MAX_ACTIEF, kentekenBewaarbaar: !!c.sleutel, voertuigen };
  },

  async akkoord(c, b) {
    if (String(b.versie || "") !== KP_AKKOORD_VERSIE)
      return { ok: false, error: "Deze tekst is niet meer de actuele. Laad de app opnieuw.", code: 409 };
    await c.db.prepare("INSERT INTO kp_akkoord (klant_id, versie, op) VALUES (?, ?, ?) ON CONFLICT(klant_id) DO UPDATE SET versie = excluded.versie, op = excluded.op")
      .bind(c.klantId, KP_AKKOORD_VERSIE, kpNu()).run();
    return { ok: true };
  },

  async alles_wissen(c) {
    return { ok: true, gewist: await kpAlleWissen(c.db, c.klantId) };
  },

  async voertuig_opslaan(c, b) {
    const inv = b.voertuig || {};
    const zet = {}, fouten = [];
    Object.keys(inv).forEach((k) => {
      if (k === "id" || k === "kenteken") return;
      if (!KP_VELDEN[k]) return;                          // onbekende velden negeren, niet opslaan
      const r = kpVeld(k, inv[k]);
      if (r.fout) fouten.push(r.fout); else zet[k] = r.waarde;
    });
    if (fouten.length) return { ok: false, error: fouten.join("; "), code: 400 };

    let kentekenOpgeslagen = null;
    if ("kenteken" in inv) {
      const k = kpKentekenNorm(inv.kenteken);
      if (inv.kenteken && !k) return { ok: false, error: "Dit is geen kenteken.", code: 400 };
      if (!k) { zet.kenteken_enc = null; kentekenOpgeslagen = false; }
      else if (!c.sleutel) kentekenOpgeslagen = false;   // niet bewaren is beter dan onversleuteld
      else { zet.kenteken_enc = await kpVersleutel(c.sleutel, k, c.klantId); kentekenOpgeslagen = true; }
    }
    if ("kmstand" in zet) zet.kmstand_op = zet.kmstand == null ? null : kpNu();
    const nu = kpNu();

    if (inv.id) {
      const v = await kpVoertuigVan(c.db, c.klantId, inv.id);
      if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
      const kol = Object.keys(zet);
      if (kol.length) {
        await c.db.prepare("UPDATE kp_voertuig SET " + kol.map((k) => k + " = ?").join(", ") + ", bijgewerkt = ? WHERE id = ? AND klant_id = ?")
          .bind(...kol.map((k) => zet[k]), nu, v.id, c.klantId).run();
      }
      let na = await kpVoertuigVan(c.db, c.klantId, v.id);
      await kpVinDelen(c, na, zet, !!zet.vin_pseudo && zet.vin_pseudo !== v.vin_pseudo);
      na = await kpVoertuigVan(c.db, c.klantId, v.id);
      return { ok: true, voertuig: await kpVoertuigPubliek(na, c.sleutel, c.klantId), kentekenOpgeslagen, uitnodiging: zet.vin_pseudo ? await uitnodigNaAuto(c) : null };
    }

    const tel = await c.db.prepare("SELECT SUM(status = 'actief') AS actief, COUNT(*) AS totaal FROM kp_voertuig WHERE klant_id = ?").bind(c.klantId).first() || {};
    if ((tel.actief || 0) >= KP_MAX_ACTIEF)
      return { ok: false, error: "Je hebt al " + KP_MAX_ACTIEF + " voertuigen. Archiveer er eerst een.", code: 409, limiet: "actief" };
    if ((tel.totaal || 0) >= KP_MAX_TOTAAL)
      return { ok: false, error: "Je archief is vol (" + KP_MAX_TOTAAL + "). Verwijder eerst een gearchiveerd voertuig.", code: 409, limiet: "totaal" };
    const id = kpId();
    const kol = Object.keys(zet);
    await c.db.prepare("INSERT INTO kp_voertuig (id, klant_id, status, aangemaakt, bijgewerkt" + kol.map((k) => ", " + k).join("") +
      ") VALUES (?, ?, 'actief', ?, ?" + kol.map(() => ", ?").join("") + ")")
      .bind(id, c.klantId, nu, nu, ...kol.map((k) => zet[k])).run();
    await kpVinDelen(c, await kpVoertuigVan(c.db, c.klantId, id), zet, !!zet.vin_pseudo);
    const na = await kpVoertuigVan(c.db, c.klantId, id);
    return { ok: true, voertuig: await kpVoertuigPubliek(na, c.sleutel, c.klantId), kentekenOpgeslagen, uitnodiging: zet.vin_pseudo ? await uitnodigNaAuto(c) : null };
  },

  async voertuig_archiveer(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    await c.db.prepare("UPDATE kp_voertuig SET status = 'archief', gearchiveerd_op = ?, bijgewerkt = ? WHERE id = ?").bind(kpNu(), kpNu(), v.id).run();
    return { ok: true };
  },

  async voertuig_herstel(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    if (v.status === "actief") return { ok: true };
    const tel = await c.db.prepare("SELECT COUNT(*) AS n FROM kp_voertuig WHERE klant_id = ? AND status = 'actief'").bind(c.klantId).first() || {};
    if ((tel.n || 0) >= KP_MAX_ACTIEF)
      return { ok: false, error: "Je hebt al " + KP_MAX_ACTIEF + " actieve voertuigen. Archiveer er eerst een.", code: 409, limiet: "actief" };
    await c.db.prepare("UPDATE kp_voertuig SET status = 'actief', gearchiveerd_op = NULL, bijgewerkt = ? WHERE id = ?").bind(kpNu(), v.id).run();
    return { ok: true };
  },

  async voertuig_verwijder(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    // Alleen een gearchiveerd voertuig. Zo gaat historie nooit weg met één
    // tik op het verkeerde voertuig: eerst archiveren, dan pas wissen.
    if (v.status !== "archief") return { ok: false, error: "Archiveer het voertuig eerst.", code: 409 };
    await c.db.batch([
      c.db.prepare("DELETE FROM kp_rapport WHERE voertuig_id = ? AND klant_id = ?").bind(v.id, c.klantId),
      c.db.prepare("DELETE FROM kp_rit WHERE voertuig_id = ? AND klant_id = ?").bind(v.id, c.klantId),
      c.db.prepare("DELETE FROM kp_tank WHERE voertuig_id = ? AND klant_id = ?").bind(v.id, c.klantId),
      c.db.prepare("DELETE FROM kp_issue WHERE voertuig_id = ? AND klant_id = ?").bind(v.id, c.klantId),
      c.db.prepare("DELETE FROM kp_voertuig WHERE id = ? AND klant_id = ?").bind(v.id, c.klantId)
    ]);
    return { ok: true };
  },

  async status_opslaan(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const g = kpJson(b.gezondheid, 8000);
    if (b.gezondheid && !g) return { ok: false, error: "Status te groot.", code: 413 };
    // Alleen meegestuurde velden: een kilometerstand alleen mag de laatst
    // bekende gezondheid niet leegmaken.
    const zet = { laatst_gezien: kpNu() };
    if (b.gezondheid !== undefined) zet.gezondheid = g;
    if (b.kmstand != null) {
      const r = kpVeld("kmstand", b.kmstand);
      // Een gemeten stand mag de opgegeven niet naar beneden halen: dat is
      // precies het patroon van een teruggedraaide teller, en dat hoort een
      // bevinding te zijn en geen stille correctie.
      if (!r.fout && (v.kmstand == null || r.waarde >= v.kmstand)) { zet.kmstand = r.waarde; zet.kmstand_op = kpNu(); }
    }
    const kol = Object.keys(zet);
    await c.db.prepare("UPDATE kp_voertuig SET " + kol.map((k) => k + " = ?").join(", ") + " WHERE id = ?").bind(...kol.map((k) => zet[k]), v.id).run();
    return { ok: true };
  },

  async rapport_opslaan(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const soort = String(b.soort || "").slice(0, 20);
    if (!/^[a-z0-9-]{2,20}$/.test(soort)) return { ok: false, error: "Onbekende rapportsoort.", code: 400 };
    const tekst = String(b.tekst || "");
    if (!tekst.trim()) return { ok: false, error: "Leeg rapport.", code: 400 };
    if (tekst.length > KP_MAX_TEKST) return { ok: false, error: "Rapport te groot om te bewaren.", code: 413 };
    const n = (await c.db.prepare("SELECT COUNT(*) AS n FROM kp_rapport WHERE voertuig_id = ?").bind(v.id).first() || {}).n || 0;
    if (n >= KP_MAX_RAPPORTEN) return { ok: false, error: "Dit voertuig heeft " + KP_MAX_RAPPORTEN + " rapporten. Verwijder er eerst een paar.", code: 409 };
    // Hetzelfde rapport twee keer (opnieuw openen, opnieuw exporteren) wordt
    // niet dubbel bewaard.
    const zelfde = await c.db.prepare("SELECT id FROM kp_rapport WHERE voertuig_id = ? AND soort = ? AND tekst = ? LIMIT 1").bind(v.id, soort, tekst).first();
    if (zelfde) return { ok: true, id: zelfde.id, dubbel: true };
    const id = kpId();
    await c.db.prepare("INSERT INTO kp_rapport (id, klant_id, voertuig_id, soort, titel, tekst, aangemaakt) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(id, c.klantId, v.id, soort, String(b.titel || "").slice(0, 120), tekst, kpNu()).run();
    return { ok: true, id };
  },

  async rapporten(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const lim = Math.min(Math.max(parseInt(b.limiet, 10) || 50, 1), 200);
    const r = await c.db.prepare("SELECT id, soort, titel, aangemaakt, LENGTH(tekst) AS lengte FROM kp_rapport WHERE voertuig_id = ? AND klant_id = ? ORDER BY aangemaakt DESC LIMIT ?")
      .bind(v.id, c.klantId, lim).all();
    return { ok: true, rapporten: r.results || [] };
  },

  async rapport(c, b) {
    const r = await c.db.prepare("SELECT id, voertuig_id, soort, titel, tekst, aangemaakt FROM kp_rapport WHERE id = ? AND klant_id = ?").bind(String(b.id || ""), c.klantId).first();
    return r ? { ok: true, rapport: r } : { ok: false, error: "Rapport niet gevonden.", code: 404 };
  },

  // Eén rapport (id) of meerdere tegelijk (ids, hoogstens 50). Alleen van
  // deze klant: een vreemd id telt gewoon niet mee in `gewist`.
  async rapport_verwijder(c, b) {
    if (Array.isArray(b.ids)) {
      const ids = b.ids.slice(0, 50).map((x) => String(x || "")).filter((x) => x);
      if (!ids.length) return { ok: false, error: "Geen rapporten gekozen.", code: 400 };
      const r = await c.db.prepare("DELETE FROM kp_rapport WHERE klant_id = ? AND id IN (" + ids.map(() => "?").join(", ") + ")").bind(c.klantId, ...ids).run();
      return { ok: true, gewist: (r && r.meta && r.meta.changes) || 0 };
    }
    const r = await c.db.prepare("DELETE FROM kp_rapport WHERE id = ? AND klant_id = ?").bind(String(b.id || ""), c.klantId).run();
    return (r && r.meta && r.meta.changes) ? { ok: true } : { ok: false, error: "Rapport niet gevonden.", code: 404 };
  },

  async rit_opslaan(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const r = b.rit || {};
    const start = String(r.start || "");
    if (isNaN(new Date(start))) return { ok: false, error: "Rit zonder starttijd.", code: 400 };
    const n = (await c.db.prepare("SELECT COUNT(*) AS n FROM kp_rit WHERE voertuig_id = ?").bind(v.id).first() || {}).n || 0;
    if (n >= KP_MAX_RITTEN) return { ok: false, error: "Dit voertuig heeft " + KP_MAX_RITTEN + " ritten.", code: 409 };
    const dezelfde = await c.db.prepare("SELECT id FROM kp_rit WHERE voertuig_id = ? AND start = ?").bind(v.id, start).first();
    if (dezelfde) return { ok: true, id: dezelfde.id, dubbel: true };   // opnieuw verstuurd na een wegvallende verbinding
    const getal = (x, min, max) => { const g = Number(x); return isFinite(g) && g >= min && g <= max ? Math.round(g * 10) / 10 : null; };
    const id = kpId();
    // Een naam die de klant bij "Rit beëindigen" gaf; zelfde schoonmaak als rit_label.
    const label = String(r.label == null ? "" : r.label).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40) || null;
    await c.db.prepare("INSERT INTO kp_rit (id, klant_id, voertuig_id, start, eind, duur_s, km, gem_kmh, max_kmh, verbruik_l100, liters, max_koelwater, min_accu, stationair_pct, codes, bevindingen, extra, label, aangemaakt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, c.klantId, v.id, start, isNaN(new Date(r.eind)) ? null : String(r.eind),
        getal(r.duur_s, 0, 172800), getal(r.km, 0, 5000), getal(r.gem_kmh, 0, 300), getal(r.max_kmh, 0, 300),
        getal(r.verbruik_l100, 0, 60), getal(r.liters, 0, 500), getal(r.max_koelwater, -40, 215), getal(r.min_accu, 0, 20),
        getal(r.stationair_pct, 0, 100), kpJson(r.codes, 2000), kpJson(r.bevindingen, 4000), kpJson(r.extra, 4000), label, kpNu()).run();
    return { ok: true, id };
  },

  // ── De PID-bibliotheek (27-09-2026) ──────────────────────────────
  // Per merk en model: eigen PIDs die een klant heeft gedeeld (bron "klant")
  // en kandidaten die online gevonden zijn (bron "online", met de URL). Elke
  // klant stemt hoogstens één keer per code: werkt of werkt niet, de uitkomst
  // van een test op zijn auto. In de bibliotheek staat geen klant, geen
  // voertuig en geen kenteken — alleen merk, model en de code. De stem draagt
  // de klant-hash (om dubbel stemmen te voorkomen) en gaat mee met alles_wissen.
  // OBDb (#526): het bestand van één merk/model voor PLEigen.zoekObdb(). Via
  // de Worker en niet rechtstreeks uit de app: één cache voor iedereen, en
  // geen module met een eigen fetch (test-plfetch.js). Alleen de commando's
  // gaan terug; de rest van het bestand gebruikt de app niet.
  async obdb_bestand(c, b) {
    const repo = String(b.repo || "");
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{1,60}$/.test(repo)) return { ok: false, error: "Ongeldige OBDb-naam.", code: 400 };
    let r;
    try {
      r = await fetch("https://raw.githubusercontent.com/OBDb/" + repo + "/main/signalsets/v3/default.json", { cf: { cacheTtl: 86400, cacheEverything: true } });
    } catch (e) {
      return { ok: false, error: "OBDb niet bereikbaar: " + String(e && e.message || e), code: 502 };
    }
    if (r.status === 404) return { ok: true, gevonden: false };
    if (!r.ok) return { ok: false, error: "OBDb gaf HTTP " + r.status + ".", code: 502 };
    let data;
    try { data = await r.json(); } catch (e) { return { ok: false, error: "Het OBDb-bestand van " + repo + " is onleesbaar.", code: 502 }; }
    return { ok: true, gevonden: true, data: { commands: Array.isArray(data && data.commands) ? data.commands : [] } };
  },
  // De steunlijst van één bouwjaar (#670): tests/test_cases/<jaar>/
  // command_support.yaml — wat een échte auto per ECU beantwoordde. Een jaar
  // zonder testgeval: het dichtstbijzijnde (±1, ±2). De app leest de tekst
  // zelf (PLEigen.obdbSteun); hier alleen ophalen en begrenzen.
  async obdb_steun(c, b) {
    const repo = String(b.repo || "");
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{1,60}$/.test(repo)) return { ok: false, error: "Ongeldige OBDb-naam.", code: 400 };
    if (!/^\d{4}$/.test(String(b.jaar))) return { ok: false, error: "Ongeldig bouwjaar.", code: 400 };
    const jaar = Number(b.jaar);
    if (!(jaar >= 1990 && jaar <= 2040)) return { ok: false, error: "Ongeldig bouwjaar.", code: 400 };
    for (const j of [jaar, jaar - 1, jaar + 1, jaar - 2, jaar + 2]) {
      let r;
      try {
        r = await fetch("https://raw.githubusercontent.com/OBDb/" + repo + "/main/tests/test_cases/" + j + "/command_support.yaml", { cf: { cacheTtl: 86400, cacheEverything: true } });
      } catch (e) {
        return { ok: false, error: "OBDb niet bereikbaar: " + String(e && e.message || e), code: 502 };
      }
      if (r.status === 404) continue;
      if (!r.ok) return { ok: false, error: "OBDb gaf HTTP " + r.status + ".", code: 502 };
      const tekst = await r.text();
      if (tekst.length > 500000) return { ok: false, error: "De steunlijst van " + repo + " " + j + " is te groot.", code: 502 };
      return { ok: true, gevonden: true, jaar: j, tekst };
    }
    return { ok: true, gevonden: false };
  },
  async pidbib_lijst(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const merk = kpMerkSleutel(v.merk), model = kpModelSleutel(v.model, v.merk);
    if (!merk) return { ok: true, merk: "", model: "", lijst: [] };
    const r = await c.db.prepare(
      "SELECT b.id, b.model, b.code, b.ecu, b.naam, b.formule, b.eenheid, b.bron, b.url, b.bereik_min, b.bereik_max, b.standen, " +
      "SUM(CASE WHEN s.uitkomst = 'werkt' THEN 1 ELSE 0 END) AS werkt, " +
      "SUM(CASE WHEN s.uitkomst = 'werkt_niet' THEN 1 ELSE 0 END) AS werkt_niet, " +
      "MAX(CASE WHEN s.klant_id = ? THEN s.uitkomst ELSE NULL END) AS mijn " +
      "FROM kp_pid_bib b LEFT JOIN kp_pid_stem s ON s.bib_id = b.id " +
      "WHERE b.merk = ? AND (b.model IN (?, ?, ?) OR b.model = '') GROUP BY b.id " +
      "ORDER BY werkt DESC, werkt_niet ASC, b.aangemaakt ASC LIMIT 100").bind(c.klantId, merk, model, ...kpModelAliassen(v.model, v.merk)).all();
    // Het bereik en de standen in de vorm van een eigen PID (min, max, standen).
    const lijst = ((r && r.results) || []).map((x) => {
      const { bereik_min, bereik_max, standen, ...rest } = x;
      if (typeof bereik_min === "number" && typeof bereik_max === "number" && bereik_max > bereik_min) { rest.min = bereik_min; rest.max = bereik_max; }
      if (standen) {
        let st = null;
        try { st = kpStanden(JSON.parse(standen)); }
        catch (e) { console.warn("[pidbib] standen van " + rest.code + " onleesbaar :: " + String(e && e.message || e)); }
        if (st) rest.standen = st;
      }
      return rest;
    });
    return { ok: true, merk, model, lijst };
  },
  async pidbib_deel(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const merk = kpMerkSleutel(v.merk), model = kpModelSleutel(v.model, v.merk);
    if (!merk || !model) return { ok: false, error: "Vul eerst merk en model in bij het profiel.", code: 400 };
    // Alleen wat bij dit voertuig staat: de server neemt de definitie uit het
    // voertuig, niet uit het verzoek.
    const code = String(b.code || "").toUpperCase(), ecu = String(b.ecu || "").toUpperCase();
    const e = (kpLees(v.eigen_pids) || []).find((x) => x.code === code && (x.ecu || "") === ecu);
    if (!e) return { ok: false, error: "Deze code staat niet bij dit voertuig.", code: 404 };
    const id = await kpBibErbij(c.db, merk, model, e, "klant", null);
    await kpBibStem(c.db, id, c.klantId, "werkt");
    return { ok: true, id };
  },
  async pidbib_stem(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const uitkomst = String(b.uitkomst || "");
    if (uitkomst !== "werkt" && uitkomst !== "werkt_niet") return { ok: false, error: "Uitkomst is werkt of werkt_niet.", code: 400 };
    const e = await c.db.prepare("SELECT id FROM kp_pid_bib WHERE id = ? AND merk = ?").bind(String(b.id || ""), kpMerkSleutel(v.merk)).first();
    if (!e) return { ok: false, error: "Niet in de bibliotheek van dit merk.", code: 404 };
    await kpBibStem(c.db, e.id, c.klantId, uitkomst);
    return { ok: true };
  },
  async pidbib_kandidaten(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const merk = kpMerkSleutel(v.merk), model = kpModelSleutel(v.model, v.merk);
    if (!merk || !model) return { ok: false, error: "Vul eerst merk en model in bij het profiel.", code: 400 };
    if (!Array.isArray(b.lijst) || b.lijst.length > 60) return { ok: false, error: "Een lijst van hoogstens 60 kandidaten.", code: 400 };
    // Waar de lijst vandaan komt (#526): OBDb, of de oude AI-zoektocht.
    const bron = b.bron === "obdb" ? "obdb" : "online";
    let erbij = 0, geweigerd = 0;
    for (const k of b.lijst) {
      const e = kpEigenPid(k);
      const url = String((k && k.url) || "").trim().slice(0, 300);
      if (e.fout || !/^https?:\/\/[^\s"<>]+$/.test(url)) { geweigerd++; continue; }
      const al = await c.db.prepare("SELECT id FROM kp_pid_bib WHERE merk = ? AND model IN (?, ?, ?) AND code = ? AND ecu = ?").bind(merk, model, ...kpModelAliassen(v.model, v.merk), e.code, e.ecu || "").first();
      if (al) continue;
      await kpBibErbij(c.db, merk, model, e, bron, url);
      erbij++;
    }
    return { ok: true, erbij, geweigerd };
  },

  // ── Tankbeurten (#469, 10-10-2026) ───────────────────────────────
  // Wat de klant bij het tanken invult: liters, prijs of bedrag, de
  // afgelezen km-stand, of de tank vol is en welk bereik het dashboard
  // gaf vóór (bereik_voor) en na het tanken (bereik_dashboard). bereik_app en tank_voor/tank_na komen van de app (stap 2).
  // Zonder id = nieuw, met id = wijzigen. Elk getal buiten zijn bereik
  // wordt null, niet bewaard; een tankbeurt zonder één ingevuld getal
  // wordt geweigerd. De rekensom (km per cyclus, verbruik) doet de app:
  // die hangt van de ritten af, en die zijn er al.
  async tank_opslaan(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const t = b.tank || {};
    const op = String(t.op || "");
    if (isNaN(new Date(op))) return { ok: false, error: "Tankbeurt zonder datum.", code: 400 };
    const getal = (x, min, max, d) => {
      if (x === null || x === undefined || x === "") return null;
      const g = Number(String(x).replace(",", "."));
      if (!isFinite(g) || g < min || g > max) return null;
      const f = Math.pow(10, d); return Math.round(g * f) / f;
    };
    const soort = t.soort === "laden" ? "laden" : "brandstof";
    const bron = t.bron === "app" ? "app" : "hand";
    const w = {
      liters: getal(t.liters, 0.1, 300, 2), literprijs: getal(t.literprijs, 0.1, 5, 3), bedrag: getal(t.bedrag, 0.1, 2000, 2),
      kwh: getal(t.kwh, 0.1, 300, 2), kmstand: getal(t.kmstand, 0, 2000000, 0), vol: t.vol === true || t.vol === 1 ? 1 : 0,
      bereik_dashboard: getal(t.bereik_dashboard, 0, 3000, 0), bereik_voor: getal(t.bereik_voor, 0, 3000, 0), bereik_app: getal(t.bereik_app, 0, 3000, 0),
      tank_voor: getal(t.tank_voor, 0, 100, 1), tank_na: getal(t.tank_na, 0, 100, 1),
      notitie: String(t.notitie == null ? "" : t.notitie).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200) || null
    };
    if ([w.liters, w.bedrag, w.kwh, w.kmstand, w.bereik_dashboard, w.bereik_voor, w.bereik_app, w.tank_na].every((x) => x === null))
      return { ok: false, error: "Vul minstens één getal in: liters, bedrag, km-stand of bereik.", code: 400 };
    const kol = ["soort", "liters", "literprijs", "bedrag", "kwh", "kmstand", "vol", "bereik_dashboard", "bereik_voor", "bereik_app", "tank_voor", "tank_na", "bron", "notitie"];
    const waarden = kol.map((k) => k === "soort" ? soort : k === "bron" ? bron : w[k]);
    if (t.id) {
      const r = await c.db.prepare("UPDATE kp_tank SET op = ?, " + kol.map((k) => k + " = ?").join(", ") + ", bijgewerkt = ? WHERE id = ? AND voertuig_id = ? AND klant_id = ?")
        .bind(op, ...waarden, kpNu(), String(t.id), v.id, c.klantId).run();
      return (r && r.meta && r.meta.changes) ? { ok: true, id: String(t.id) } : { ok: false, error: "Tankbeurt niet gevonden.", code: 404 };
    }
    const dezelfde = await c.db.prepare("SELECT id FROM kp_tank WHERE voertuig_id = ? AND op = ?").bind(v.id, op).first();
    if (dezelfde) return { ok: true, id: dezelfde.id, dubbel: true };   // opnieuw verstuurd na een wegvallende verbinding
    const n = (await c.db.prepare("SELECT COUNT(*) AS n FROM kp_tank WHERE voertuig_id = ?").bind(v.id).first() || {}).n || 0;
    if (n >= KP_MAX_TANKBEURTEN) return { ok: false, error: "Dit voertuig heeft " + KP_MAX_TANKBEURTEN + " tankbeurten.", code: 409 };
    const id = kpId(), nu = kpNu();
    await c.db.prepare("INSERT INTO kp_tank (id, klant_id, voertuig_id, op, " + kol.join(", ") + ", aangemaakt, bijgewerkt) VALUES (?, ?, ?, ?, " + kol.map(() => "?").join(", ") + ", ?, ?)")
      .bind(id, c.klantId, v.id, op, ...waarden, nu, nu).run();
    // Een afgelezen km-stand is de beste die er is: die gaat het profiel in,
    // maar net als bij status_opslaan nooit stil omlaag.
    if (w.kmstand !== null && !(v.kmstand > w.kmstand))
      await c.db.prepare("UPDATE kp_voertuig SET kmstand = ?, kmstand_op = ? WHERE id = ? AND klant_id = ?").bind(w.kmstand, op, v.id, c.klantId).run();
    return { ok: true, id };
  },

  async tanken(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const lim = Math.min(Math.max(parseInt(b.limiet, 10) || 200, 1), KP_MAX_TANKBEURTEN);
    const r = await c.db.prepare("SELECT * FROM kp_tank WHERE voertuig_id = ? AND klant_id = ? ORDER BY op DESC LIMIT ?").bind(v.id, c.klantId, lim).all();
    return { ok: true, tanken: (r.results || []).map((x) => { const o = Object.assign({}, x); delete o.klant_id; o.vol = !!x.vol; return o; }) };
  },

  async tank_verwijder(c, b) {
    const r = await c.db.prepare("DELETE FROM kp_tank WHERE id = ? AND klant_id = ?").bind(String(b.id || ""), c.klantId).run();
    return (r && r.meta && r.meta.changes) ? { ok: true } : { ok: false, error: "Tankbeurt niet gevonden.", code: 404 };
  },

  // Het label dat de klant aan een rit geeft ("woon-werk", "caravan naar
  // Frankrijk"). Leeg = weg. Alleen tekst, hoogstens 40 tekens.
  async rit_label(c, b) {
    const label = String(b.label == null ? "" : b.label).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 40);
    const r = await c.db.prepare("UPDATE kp_rit SET label = ? WHERE id = ? AND klant_id = ?").bind(label || null, String(b.id || ""), c.klantId).run();
    return (r && r.meta && r.meta.changes) ? { ok: true, label: label || null } : { ok: false, error: "Rit niet gevonden.", code: 404 };
  },

  // Wat de versnellingsindicator op deze auto geleerd heeft (PLGear), zodat
  // het na een herinstallatie of op een ander toestel niet opnieuw hoeft.
  // Het model is een histogram van verhoudingen plus de correcties van de
  // klant; geen locatie, geen tijdreeks. Hoogstens 16 kB.
  async versnelling_opslaan(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const m = b.model;
    if (m !== null && (typeof m !== "object" || Array.isArray(m) || typeof m.hist !== "object"))
      return { ok: false, error: "Geen versnellingsmodel.", code: 400 };
    const s = m === null ? null : kpJson(m, 16000);
    if (m !== null && !s) return { ok: false, error: "Versnellingsmodel te groot.", code: 413 };
    await c.db.prepare("UPDATE kp_voertuig SET gear_model = ? WHERE id = ? AND klant_id = ?").bind(s, v.id, c.klantId).run();
    await kpVinDelen(c, v, { gear_model: s }, false);
    return { ok: true };
  },

  async ritten(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const lim = Math.min(Math.max(parseInt(b.limiet, 10) || 50, 1), 500);
    const r = await c.db.prepare("SELECT * FROM kp_rit WHERE voertuig_id = ? AND klant_id = ? ORDER BY start DESC LIMIT ?").bind(v.id, c.klantId, lim).all();
    return { ok: true, ritten: (r.results || []).map((x) => {
      const o = Object.assign({}, x); delete o.klant_id;
      o.codes = kpLees(x.codes); o.bevindingen = kpLees(x.bevindingen); o.extra = kpLees(x.extra);
      return o;
    }) };
  },

  async issues(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const r = await c.db.prepare("SELECT id, sleutel, soort, titel, ernst, status, eerst_gezien, laatst_gezien, aantal, gesloten_op, notitie FROM kp_issue WHERE voertuig_id = ? AND klant_id = ? ORDER BY status = 'open' DESC, laatst_gezien DESC")
      .bind(v.id, c.klantId).all();
    return { ok: true, issues: r.results || [] };
  },

  /* ops: [{ sleutel, soort, titel, ernst, actie }] — actie is
       gezien    : open houden of openen; aantal +1 bij een nieuwe waarneming
       opgelost  : dicht, door de app (niet meer gezien bij een volledige uitlezing)
       genegeerd : dicht, door de klant
       heropend  : weer open, door de klant
     Wat de app beslist staat in PLGarage.issueOps() — hier alleen of het mag. */
  async issues_bijwerken(c, b) {
    const v = await kpVoertuigVan(c.db, c.klantId, b.voertuig_id);
    if (!v) return { ok: false, error: "Voertuig niet gevonden.", code: 404 };
    const ops = Array.isArray(b.ops) ? b.ops.slice(0, 100) : [];
    const nu = kpNu();
    const stmts = [];
    for (const o of ops) {
      const sleutel = String(o.sleutel || "").slice(0, 60);
      if (!/^[A-Za-z0-9:_.-]{2,60}$/.test(sleutel)) continue;
      const soort = ["dtc", "bevinding", "onderhoud", "keuring"].indexOf(o.soort) >= 0 ? o.soort : "bevinding";
      const ernst = ["laag", "midden", "hoog"].indexOf(o.ernst) >= 0 ? o.ernst : "midden";
      const titel = String(o.titel || sleutel).slice(0, 160);
      if (o.actie === "gezien") {
        stmts.push(c.db.prepare("INSERT INTO kp_issue (id, klant_id, voertuig_id, sleutel, soort, titel, ernst, status, eerst_gezien, laatst_gezien, aantal) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, 1) " +
          "ON CONFLICT(voertuig_id, sleutel) DO UPDATE SET laatst_gezien = excluded.laatst_gezien, aantal = kp_issue.aantal + 1, titel = excluded.titel, ernst = excluded.ernst, " +
          "status = CASE WHEN kp_issue.status = 'genegeerd' THEN 'genegeerd' ELSE 'open' END, gesloten_op = CASE WHEN kp_issue.status = 'genegeerd' THEN kp_issue.gesloten_op ELSE NULL END")
          .bind(kpId(), c.klantId, v.id, sleutel, soort, titel, ernst, nu, nu));
      } else if (o.actie === "opgelost" || o.actie === "genegeerd") {
        stmts.push(c.db.prepare("UPDATE kp_issue SET status = ?, gesloten_op = ?, notitie = COALESCE(?, notitie) WHERE voertuig_id = ? AND sleutel = ? AND klant_id = ? AND status = 'open'")
          .bind(o.actie, nu, o.notitie ? String(o.notitie).slice(0, 300) : null, v.id, sleutel, c.klantId));
      } else if (o.actie === "heropend") {
        stmts.push(c.db.prepare("UPDATE kp_issue SET status = 'open', gesloten_op = NULL WHERE voertuig_id = ? AND sleutel = ? AND klant_id = ?")
          .bind(v.id, sleutel, c.klantId));
      }
    }
    if (stmts.length) await c.db.batch(stmts);
    return { ok: true, verwerkt: stmts.length };
  },

  // ── Meekijken door PidLane (10-10-2026) ────────────────────────────
  // De klant maakt zelf een code; zolang die geldt kan beheer zijn voertuigen
  // inzien en eigen sensoren toevoegen (handleAdminMeekijk). Niets wijzigen,
  // niets verwijderen. Eén code per klant; een nieuwe vervangt de oude.
  async meekijk(c) {
    return { ok: true, meekijk: await kpMeekijkVan(c.db, c.klantId) };
  },
  async meekijk_aan(c) {
    await c.db.prepare("DELETE FROM kp_meekijk WHERE klant_id = ?").bind(c.klantId).run();
    const nu = new Date();
    const verloopt = new Date(nu.getTime() + KP_MEEKIJK_DAGEN * 864e5).toISOString();
    // Een botsing met een bestaande code is bij 31^6 mogelijkheden zeldzaam,
    // maar niet onmogelijk: dan gewoon een nieuwe trekken.
    for (let i = 0; i < 5; i++) {
      const code = kpMeekijkCode();
      const al = await c.db.prepare("SELECT code FROM kp_meekijk WHERE code = ?").bind(code).first();
      if (al) continue;
      await c.db.prepare("INSERT INTO kp_meekijk (code, klant_id, aangemaakt, verloopt) VALUES (?, ?, ?, ?)").bind(code, c.klantId, nu.toISOString(), verloopt).run();
      return { ok: true, meekijk: await kpMeekijkVan(c.db, c.klantId) };
    }
    return { ok: false, error: "Geen vrije code gevonden — probeer het nog eens.", code: 503 };
  },
  async meekijk_uit(c) {
    const r = await c.db.prepare("DELETE FROM kp_meekijk WHERE klant_id = ?").bind(c.klantId).run();
    return { ok: true, ingetrokken: (r && r.meta && r.meta.changes) || 0 };
  },

  // ── De vaste expert (#646) ─────────────────────────────────────────
  // Een eigen akkoord, los van dat van Mijn voertuigen: wie geen expert
  // koppelt, geeft ook niemand doorlopend toegang. De klant ziet en trekt in.
  async experts(c) {
    return { ok: true, experts: await kpExpertsVan(c.db, c.klantId), tekst: KP_EXPERT_TEKST, versie: KP_EXPERT_VERSIE };
  },
  async expert_koppel(c, b) {
    if (b.akkoord !== KP_EXPERT_VERSIE) return { ok: false, error: "Eerst akkoord op de vaste toegang voor deze expert.", akkoordNodig: true, tekst: KP_EXPERT_TEKST, versie: KP_EXPERT_VERSIE, code: 400 };
    const code = kpExpertCodeNorm(b.koppelcode);
    if (!code) return { ok: false, error: "Dat is geen koppelcode (acht tekens).", code: 400 };
    const r = await c.db.prepare("SELECT expert_u, expert_label, verloopt FROM kp_expertcode WHERE code = ?").bind(code).first();
    if (!r || r.verloopt <= kpNu()) return { ok: false, error: "Deze koppelcode bestaat niet of is verlopen.", code: 404 };
    const al = await c.db.prepare("SELECT COUNT(*) AS n FROM kp_expert WHERE klant_id = ?").bind(c.klantId).first();
    if (al && al.n >= KP_EXPERT_MAX) return { ok: false, error: "Je hebt al " + KP_EXPERT_MAX + " vaste experts. Ontkoppel er eerst een.", code: 409 };
    await c.db.batch([
      c.db.prepare("INSERT INTO kp_expert (id, klant_id, expert_u, expert_label, sinds, tekst_versie) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(klant_id, expert_u) DO UPDATE SET expert_label = excluded.expert_label, tekst_versie = excluded.tekst_versie")
        .bind(kpId(), c.klantId, r.expert_u, r.expert_label || r.expert_u, kpNu(), KP_EXPERT_VERSIE),
      // Eén code, één klant: daarna is hij op.
      c.db.prepare("DELETE FROM kp_expertcode WHERE code = ?").bind(code)
    ]);
    return { ok: true, experts: await kpExpertsVan(c.db, c.klantId) };
  },
  async expert_ontkoppel(c, b) {
    const id = String(b.id || "");
    if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Onbekende koppeling.", code: 400 };
    const r = await c.db.prepare("DELETE FROM kp_expert WHERE id = ? AND klant_id = ?").bind(id, c.klantId).run();
    return { ok: true, ingetrokken: (r && r.meta && r.meta.changes) || 0, experts: await kpExpertsVan(c.db, c.klantId) };
  }
};

/* De vaste expert (#646). De tekst staat hier, één keer: de app toont wat de
   server terugstuurt, en de koppeling bewaart de versie. Verandert de tekst,
   dan verandert de versie, en geldt een eerdere ja alleen voor de oude tekst. */
var KP_EXPERT_VERSIE = "2026-10-29";
var KP_EXPERT_TEKST = "Deze expert mag, tot je de koppeling intrekt, meekijken als je je diagnose deelt, en heeft dan meteen volledige toegang: een opname maken, een AI-analyse laten doen (die gebruikt jouw tegoed) en je auto volledig in kaart brengen. Je voertuigen in Mijn voertuigen ziet de expert hiermee niet. Delen start je nog steeds zelf, en Stop delen beëindigt het. Foutcodes wissen of iets aan de auto veranderen kan op afstand nooit. Je VIN gaat alleen als pseudoniem mee, niet ruw.";
var KP_EXPERT_MAX = 3;
var KP_EXPERT_CODE_DAGEN = 7;
function kpExpertCodeNorm(c) {
  const s = String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/.test(s) ? s : null;
}
__name(kpExpertCodeNorm, "kpExpertCodeNorm");
function kpExpertCode() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  let s = "";
  for (let i = 0; i < 8; i++) s += KP_MEEKIJK_TEKENS[b[i] % KP_MEEKIJK_TEKENS.length];
  return s;
}
__name(kpExpertCode, "kpExpertCode");
// Wat de klant van zijn vaste experts ziet: naam en sinds — niet de inlognaam.
async function kpExpertsVan(db, klantId) {
  const r = await db.prepare("SELECT id, expert_label, sinds, tekst_versie FROM kp_expert WHERE klant_id = ? ORDER BY sinds").bind(klantId).all();
  return (r.results || []).map((x) => ({ id: x.id, naam: x.expert_label, sinds: x.sinds, versie: x.tekst_versie }));
}
__name(kpExpertsVan, "kpExpertsVan");
// Personeel (tabel Users): beheer, monteur, gewone gebruiker. Geen klant, geen
// demo, niet de oude gedeelde app-sleutel — die heeft geen eigen naam.
function isPersoneel(p) {
  return !!(p && p.u && p.u !== "legacy" && p.r && p.r !== "klant" && p.r !== "demo");
}
__name(isPersoneel, "isPersoneel");

// ── POST /expert/koppelcode  (ingelogd als personeel) ──
// De expert maakt een code van acht tekens, zeven dagen geldig, één keer te
// gebruiken. De klant voert hem in bij Mijn voertuigen → Vaste expert.
async function handleExpertKoppelcode(request, env) {
  const p = await verifyToken(env, request.headers.get("X-App-Token") || "");
  if (!isPersoneel(p)) return json({ ok: false, error: "Alleen voor een expertaccount." }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "Opslag niet beschikbaar." }, 503);
  const rl = await rateLimit(env, "expert-koppelcode", p.u, { limit: 30, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);
  try {
    const db = env.LOGDB;
    await kpSchema(db);
    await db.prepare("DELETE FROM kp_expertcode WHERE verloopt <= ?").bind(kpNu()).run();
    const verloopt = new Date(Date.now() + KP_EXPERT_CODE_DAGEN * 864e5).toISOString();
    for (let i = 0; i < 5; i++) {
      const code = kpExpertCode();
      const al = await db.prepare("SELECT code FROM kp_expertcode WHERE code = ?").bind(code).first();
      if (al) continue;
      await db.prepare("INSERT INTO kp_expertcode (code, expert_u, expert_label, aangemaakt, verloopt) VALUES (?, ?, ?, ?, ?)").bind(code, p.u, String(p.l || p.u).slice(0, 80), kpNu(), verloopt).run();
      return json({ ok: true, code, verloopt }, 200);
    }
    return json({ ok: false, error: "Geen vrije code gevonden — probeer het nog eens." }, 503);
  } catch (e) {
    return klantFout(e, "Koppelcode maken mislukt.");
  }
}
__name(handleExpertKoppelcode, "handleExpertKoppelcode");

// De vaste experts van een klant voor een nieuwe deelsessie. Mislukt het
// lezen, dan een lege lijst: delen gaat dan gewoon, alleen zonder vaste toegang.
async function vasteExpertsVoorSessie(env, session) {
  if (!session || session.r !== "klant" || !env.LOGDB) return [];
  try {
    await kpSchema(env.LOGDB);
    const klantId = await kpKlantId(session.u);
    const r = await env.LOGDB.prepare("SELECT id, expert_u, expert_label FROM kp_expert WHERE klant_id = ? LIMIT ?").bind(klantId, KP_EXPERT_MAX).all();
    return (r.results || []).map((x) => ({ id: x.id, u: x.expert_u, naam: x.expert_label || x.expert_u }));
  } catch (e) {
    console.error("[sessie] vaste experts niet gelezen :: " + String(e && e.message || e));
    return [];
  }
}
__name(vasteExpertsVoorSessie, "vasteExpertsVoorSessie");

/* Meekijkcode: zes tekens zonder 0/O en 1/I/L, zodat hij over de telefoon
   voor te lezen is. crypto.getRandomValues, niet Math.random: de code is een
   sleutel tot iemands voertuiggegevens. */
var KP_MEEKIJK_DAGEN = 7;
var KP_MEEKIJK_TEKENS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function kpMeekijkCode() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  let s = "";
  for (let i = 0; i < 6; i++) s += KP_MEEKIJK_TEKENS[b[i] % KP_MEEKIJK_TEKENS.length];
  return s;
}
__name(kpMeekijkCode, "kpMeekijkCode");
// De geldende code van een klant; een verlopen code wordt meteen opgeruimd.
async function kpMeekijkVan(db, klantId) {
  const r = await db.prepare("SELECT code, aangemaakt, verloopt, bekeken_op, aantal, erbij FROM kp_meekijk WHERE klant_id = ?").bind(klantId).first();
  if (!r) return null;
  if (r.verloopt <= kpNu()) {
    await db.prepare("DELETE FROM kp_meekijk WHERE klant_id = ?").bind(klantId).run();
    return null;
  }
  return r;
}
__name(kpMeekijkVan, "kpMeekijkVan");

// Wie Mijn voertuigen mag gebruiken (10-10-2026): een klant, en sinds die dag
// ook een beheerder voor zijn eigen auto's. De beheerder krijgt een eigen
// ruimte: kpKlantId("beheer:" + gebruikersnaam). Een gebruikersnaam heeft geen
// @, een klant wel een e-mailadres, dus die twee kunnen nooit dezelfde
// klant-id opleveren. Alleen een ondertekende sessie; de kale ADMIN_TOKEN van
// de beheerpagina telt hier niet. Andere rollen (monteur) niet.
async function platformAuth(request, env) {
  const k = await klantAuth(request, env);
  if (k) return k;
  const p = await verifyToken(env, request.headers.get("X-App-Token") || "");
  if (p && p.r === "admin" && p.u) return Object.assign({}, p, { beheer: true });
  return null;
}
__name(platformAuth, "platformAuth");

// ── POST /klant/platform  { actie, ... }  (ingelogd als klant of beheerder) ──
async function handleKlantPlatform(request, env) {
  const p = await platformAuth(request, env);
  if (!p) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (!env.LOGDB) return json({ ok: false, error: "Opslag niet beschikbaar.", detail: "geen LOGDB-binding" }, 503);

  let body = {};
  try { body = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — body blijft {}, de actie hieronder valideert */ }
  const actie = String(body.actie || "");
  const fn = Object.prototype.hasOwnProperty.call(KP_ACTIES, actie) ? KP_ACTIES[actie] : null;
  if (!fn) return json({ ok: false, error: "Onbekende actie." }, 400);

  const klantId = await kpKlantId(p.beheer ? "beheer:" + p.u : p.u);
  const rl = await rateLimit(env, "klant-platform", klantId, { limit: 600, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  try {
    const db = env.LOGDB;
    await kpSchema(db);
    const c = { db, klantId, sleutel: await kpSleutel(env), env, u: p.beheer ? null : p.u };
    let ak = await db.prepare("SELECT versie FROM kp_akkoord WHERE klant_id = ?").bind(klantId).first();

    // Bij het openen (stand) de accountstatus: geblokkeerd of verwijderd =
    // dicht. Is het account intussen hersteld, dan gaat de blokkade van het
    // verwijderen eraf (het akkoord moet dan opnieuw). Klantentabel
    // onleesbaar = doorgaan en melden: een storing daar mag de eigen
    // voertuigen niet onbereikbaar maken. Sinds 01-10-2026 staat de tabel in
    // D1 en wordt hij bij elke stand gelezen; de vijf minuten van PR #380
    // waren er alleen om Airtable-calls te sparen (#327).
    // Een beheerder heeft geen record in de klantentabel: daar valt niets te
    // controleren, zijn rol stond al in de ondertekende sessie.
    if (actie === "stand" && !p.beheer) {
      try {
        const rec = await klantZoek(env, p.u);
        const pr = rec ? klantToegangProbleem(rec.fields) : { status: 403, code: "onbekend", bericht: "Account niet gevonden." };
        if (pr) return json({ ok: false, error: pr.bericht, code: pr.code }, pr.status);
        if (ak && ak.versie === "verwijderd") {
          await db.prepare("DELETE FROM kp_akkoord WHERE klant_id = ?").bind(klantId).run();
          ak = null;
        }
      } catch (e) {
        console.error("[klantplatform] accountstatus niet te controleren :: " + String(e && e.message || e));
      }
    }
    if (ak && ak.versie === "verwijderd")
      return json({ ok: false, error: "Dit account is op eigen verzoek verwijderd en kan niet meer gebruikt worden.", code: "verwijderd" }, 403);
    // Voorkeuren (tekstgrootte, weergave, …) zijn geen voertuiggegevens en
    // vragen dus niet om het akkoord van Mijn voertuigen.
    if (actie !== "stand" && actie !== "akkoord" && actie !== "alles_wissen" && actie !== "voorkeuren" && actie !== "voorkeuren_opslaan" && actie !== "uitnodiging") {
      if (!ak || ak.versie !== KP_AKKOORD_VERSIE)
        return json({ ok: false, error: "Eerst akkoord op het bewaren van je voertuiggegevens.", akkoordNodig: true }, 403);
    }
    const uit = await fn(c, body);
    const code = uit.code || (uit.ok ? 200 : 400);
    delete uit.code;
    return json(uit, code);
  } catch (e) {
    return klantFout(e, "Opslaan of ophalen mislukt.");
  }
}
__name(handleKlantPlatform, "handleKlantPlatform");

// ── POST /admin/meekijk  { actie, code, ... }  (ingelogd als beheerder) ──
// De andere kant van meekijk_aan (10-10-2026). Alleen met een geldige code
// die de klant zelf maakte; zonder code ziet beheer niets. Twee acties:
//   open       — de voertuigen van die klant (zoals de klant ze ziet) en zijn
//                open punten. Telt mee in "bekeken", dat ziet de klant.
//   pid_erbij  — één eigen sensor toevoegen aan een voertuig. Een sensor die
//                er al staat (zelfde code en ECU) wordt NIET overschreven:
//                wijzigen en verwijderen blijven bij de klant.
async function handleAdminMeekijk(request, env) {
  const s = await auth(request, env);
  if (!s) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (s.r !== "admin") return json({ ok: false, error: "Alleen voor beheerders." }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "Opslag niet beschikbaar." }, 503);
  const rl = await rateLimit(env, "admin-meekijk", s.u || "admin", { limit: 120, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);

  let b = {};
  try { b = await request.json(); } catch (e) { /* stil: kapotte of ontbrekende JSON-body — b blijft {}, de code hieronder valideert */ }
  const actie = String(b.actie || "");
  const code = String(b.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-Z0-9]{6}$/.test(code)) return json({ ok: false, error: "Een meekijkcode heeft zes tekens." }, 400);
  try {
    const db = env.LOGDB;
    await kpSchema(db);
    const m = await db.prepare("SELECT klant_id, verloopt FROM kp_meekijk WHERE code = ?").bind(code).first();
    if (!m || m.verloopt <= kpNu()) return json({ ok: false, error: "Code onbekend, verlopen of ingetrokken." }, 404);
    const klantId = m.klant_id;
    const sleutel = await kpSleutel(env);

    if (actie === "open") {
      const r = await db.prepare("SELECT * FROM kp_voertuig WHERE klant_id = ? ORDER BY status, aangemaakt").bind(klantId).all();
      const voertuigen = [];
      for (const v of (r && r.results) || []) voertuigen.push(await kpVoertuigPubliek(v, sleutel, klantId));
      const iss = await db.prepare("SELECT voertuig_id, sleutel, soort, titel, ernst, laatst_gezien, aantal FROM kp_issue WHERE klant_id = ? AND status = 'open' ORDER BY laatst_gezien DESC LIMIT 200").bind(klantId).all();
      await db.prepare("UPDATE kp_meekijk SET bekeken_op = ?, aantal = aantal + 1 WHERE code = ?").bind(kpNu(), code).run();
      return json({ ok: true, verloopt: m.verloopt, voertuigen, issues: (iss && iss.results) || [] });
    }
    if (actie === "pid_erbij") {
      const v = await kpVoertuigVan(db, klantId, b.voertuig_id);
      if (!v) return json({ ok: false, error: "Voertuig niet gevonden." }, 404);
      const e = kpEigenPid(b.pid);
      if (e.fout) return json({ ok: false, error: e.fout }, 400);
      const lijst = kpLees(v.eigen_pids) || [];
      if (lijst.some((x) => x.code === e.code && (x.ecu || "") === (e.ecu || "")))
        return json({ ok: false, error: e.code + (e.ecu ? " @ " + e.ecu : "") + " staat er al. Wijzigen doet de klant zelf." }, 409);
      if (lijst.length >= KP_VELDEN.eigen_pids.max) return json({ ok: false, error: "Dit voertuig heeft al " + lijst.length + " eigen sensoren; meer past niet in de opslag." }, 409);
      lijst.push(e);
      const tekst = JSON.stringify(lijst);
      await db.prepare("UPDATE kp_voertuig SET eigen_pids = ?, bijgewerkt = ? WHERE id = ? AND klant_id = ?").bind(tekst, kpNu(), v.id, klantId).run();
      // Zoals bij een eigen opslag: de techniek volgt de auto (KP_VIN_TECHNIEK).
      await kpVinDelen({ db, klantId, sleutel }, v, { eigen_pids: tekst }, false);
      await db.prepare("UPDATE kp_meekijk SET erbij = erbij + 1 WHERE code = ?").bind(code).run();
      return json({ ok: true, eigen_pids: lijst });
    }
    return json({ ok: false, error: "Onbekende actie." }, 400);
  } catch (e) {
    return klantFout(e, "Meekijken mislukt.");
  }
}
__name(handleAdminMeekijk, "handleAdminMeekijk");

// ── Batterijmeting van de beheerder (#691, besluit 15-11-2026) ──────
// De app meet bij een beheerderslogin een paar weken mee hoe snel de accu
// leegloopt per toestand (pidlane-batterijmeting.js, als logregel "batterij").
// Wat Android zelf zegt (Instellingen → Batterij → PidLane) kan de app niet
// lezen; dat vult de beheerder in, met een schermafdruk als hij wil. Die komt
// hier: één rij per melding, de foto verkleind tot hoogstens 400 KB als data-URL.
// Alleen de rol admin. Geen klantgegevens, geen kenteken.
const BAT_FOTO_MAX = 400 * 1024;
async function handleAdminBatterij(request, env) {
  const s = await auth(request, env);
  if (!s) return json({ ok: false, error: "Niet ingelogd." }, 401);
  if (s.r !== "admin") return json({ ok: false, error: "Alleen voor beheerders." }, 403);
  if (!env.LOGDB) return json({ ok: false, error: "Opslag niet beschikbaar." }, 503);
  const rl = await rateLimit(env, "admin-batterij", s.u || "admin", { limit: 30, windowMs: 36e5 }, true);
  if (rl.limited) return rateLimitResponse(rl);
  let b = {};
  try { b = await request.json(); } catch (e) { /* stil: kapotte JSON — b blijft {}, de controle hieronder weigert */ }
  const pct = Number(b.pct), uren = b.uren === undefined || b.uren === null || b.uren === "" ? null : Number(b.uren);
  if (!(pct >= 0 && pct <= 100)) return json({ ok: false, error: "Vul het percentage van PidLane in (0–100)." }, 400);
  if (uren !== null && !(uren > 0 && uren <= 168)) return json({ ok: false, error: "Uren tussen 0 en 168." }, 400);
  const foto = typeof b.foto === "string" && b.foto ? b.foto : null;
  if (foto && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto) || foto.length > BAT_FOTO_MAX))
    return json({ ok: false, error: "De schermafdruk is geen afbeelding of groter dan 400 KB." }, 400);
  const notitie = String(b.notitie || "").slice(0, 500);
  const meting = b.meting && typeof b.meting === "object" ? JSON.stringify(b.meting).slice(0, 4000) : null;
  try {
    const db = env.LOGDB;
    await db.prepare("CREATE TABLE IF NOT EXISTS batterij_meting (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, wie TEXT, pct REAL NOT NULL, uren REAL, notitie TEXT, meting TEXT, foto TEXT)").run();
    const r = await db.prepare("INSERT INTO batterij_meting (ts, wie, pct, uren, notitie, meting, foto) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(new Date().toISOString(), String(s.u || "admin").slice(0, 80), pct, uren, notitie, meting, foto).run();
    return json({ ok: true, id: r && r.meta ? r.meta.last_row_id || null : null });
  } catch (e) {
    console.error("[batterij] niet opgeslagen", e && e.message || e);
    return json({ ok: false, error: "Niet opgeslagen." }, 500);
  }
}
__name(handleAdminBatterij, "handleAdminBatterij");

// ── De opruimer ─────────────────────────────────────────────────────
// Draait uit de cron (zie scheduled() onderaan) en uit de adminpagina, zodat
// beide precies hetzelfde doen. Geeft terug wat er weg is en wat er nog wacht.
//
// GEEN STILLE MISLUKKING. Lukt het verwijderen niet, dan komt dat in het
// resultaat én in de log terecht: een opruimer die zwijgend niets doet is
// hier het gevaarlijkst van alles, want dan blijft er persoonsgegeven staan
// terwijl de verklaring zegt dat het weg is.
// De sporen van een klant buiten Mijn voertuigen (01-10-2026). Tot die dag
// stond het e-mailadres als User in elke logregel en als Tester in elk
// veldlabrecord. De app stuurt het sindsdien niet meer mee, maar wat er al
// stond hoort bij het account en gaat mee weg: privacy.html belooft dat het
// account met bijbehorende gegevens binnen de termijn gewist is. Alleen
// tabellen die er al zijn: een opruimronde maakt niets aan en zet niets over.
async function klantSporenWissen(db, email) {
  const adres = String(email || "").trim();
  const uit = { logregels: 0, veldlab: 0 };
  if (!adres || adres.indexOf("@") < 0) return uit;
  const r = await db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('logregels', 'veldlab_sessies')"
  ).all();
  const er = new Set(((r && r.results) || []).map((x) => x.name));
  if (er.has("logregels")) {
    const w = await db.prepare('DELETE FROM logregels WHERE LOWER("User") = LOWER(?)').bind(adres).run();
    uit.logregels = Number((w && w.meta && w.meta.changes) || 0);
  }
  if (er.has("veldlab_sessies")) {
    const w = await db.prepare(
      'DELETE FROM veldlab_sessies WHERE LOWER("Tester") = LOWER(?) OR INSTR(LOWER("JSON"), LOWER(?)) > 0'
    ).bind(adres, adres).run();
    uit.veldlab = Number((w && w.meta && w.meta.changes) || 0);
  }
  return uit;
}
__name(klantSporenWissen, "klantSporenWissen");
async function klantWachtrijOpruimen(env, nu) {
  const grens = (nu || new Date());
  const uit = { bekeken: 0, verwijderd: [], mislukt: [], wacht: [] };

  const rijen = await atAlle(env, "klanten", { waar: '"Status" = ?', waarden: ["verwijderd"] });
  uit.bekeken = rijen.length;

  const rijp = [];
  const emailVan = {};
  for (const rec of rijen) {
    const f = rec.fields || {};
    const weg = klantOpruimMoment(f);
    if (!weg) {
      // Status "verwijderd" zonder bruikbare VerwijderdOp. Niet wissen — we
      // weten niet sinds wanneer, dus de termijn is niet aantoonbaar om. Dit
      // hoort zichtbaar te zijn in plaats van eeuwig blijven hangen.
      uit.mislukt.push({ id: rec.id, reden: "geen bruikbare VerwijderdOp" });
      continue;
    }
    if (weg > grens) { uit.wacht.push({ id: rec.id, definitiefOp: weg.toISOString() }); continue; }
    emailVan[rec.id] = f.Email || "";
    rijp.push(rec.id);
  }

  // EERST HET KLANTPLATFORM, DAN HET ACCOUNT. Voertuigen, ritten en rapporten
  // staan in D1 onder een sleutel die uit het e-mailadres volgt. Is het
  // klantrecord eenmaal weg, dan is dat adres er niet meer en kan niemand
  // die rijen nog vinden. Mislukt het wissen in D1, dan blijft het account
  // dus óók staan — de volgende nacht probeert hij het opnieuw.
  if (rijp.length && env.LOGDB) {
    for (let i = rijp.length - 1; i >= 0; i--) {
      const id = rijp[i];
      try {
        await kpSchema(env.LOGDB);
        const w = await kpAlleWissen(env.LOGDB, await kpKlantId(emailVan[id]));
        const sporen = await klantSporenWissen(env.LOGDB, emailVan[id]);
        uit.platform = uit.platform || [];
        uit.platform.push({ id, gewist: w, sporen });
      } catch (e) {
        uit.mislukt.push({ id, reden: "d1_platform: " + String(e && e.message || e).slice(0, 120) });
        rijp.splice(i, 1);
      }
    }
  }

  for (const id of rijp) {
    try {
      if (await atWis(env, "klanten", id)) uit.verwijderd.push(id);
      else uit.mislukt.push({ id, reden: "niet gevonden" });
    } catch (e) {
      uit.mislukt.push({ id, reden: "d1_" + String(e && e.message || e).slice(0, 120) });
      try {
        console.error("[opruimen] wissen mislukt :: " + String(e && e.message || e));
      } catch (_) { /* stil: melden mag de stroom nooit breken */ }
    }
  }
  return uit;
}
__name(klantWachtrijOpruimen, "klantWachtrijOpruimen");

// ── Het logarchief (01-10-2026) ────────────────────────────────────
//  WAT HET DOET. Logregels ouder dan de bewaartermijn gaan niet zomaar weg:
//  per rit (SessionId) komt er één rij in log_archief met wat ertoe doet —
//  wanneer, hoeveel, welke soorten, de fouten en LET OP's ontdubbeld met hun
//  aantal, en de issues uit de uitkomsten. Regels zonder rit worden per dag
//  gebundeld (sleutel "dag:JJJJ-MM-DD"). Dáárna worden de ruwe regels gewist.
//
//  ALLES OF NIETS. De archiefrijen en het wissen gaan in één batch, en een
//  D1-batch is één transactie. Faalt het schrijven van het archief, dan
//  blijven de regels staan; er kan dus nooit gewist zijn wat niet bewaard is.
//
//  UITKOMSTEN BLIJVEN IN logregels. Dat was de regel van de opruimronde
//  (#260) en dat blijft hij: een regel met een Outcome is het antwoord op een
//  issue. Ze tellen daarom alleen mee in de velden die je vaker kunt
//  uitrekenen zonder dubbel te tellen (uitkomsten = het hoogste aantal,
//  issues = de vereniging); de optellende velden (regels, fouten, …) tellen
//  alleen wat er gewist wordt. Zo kan dezelfde rit elke nacht terugkomen —
//  een rit die over de grens heen loopt komt in twee nachten binnen — zonder
//  dat er iets dubbel staat.
//
//  GEEN PERSOONSGEGEVENS. User, UserId, VIN en VinHash gaan niet mee: het
//  archief blijft staan nadat een klant zijn account liet wissen, en hoort
//  dan niets meer over hem te zeggen.
//
//  IN STUKKEN. Hoogstens LOG_ARCHIEF_STUK regels per ronde, de oudste eerst.
//  Een achterstand van maanden gaat zo over een paar nachten (of een paar
//  keer de knop in beheer.html) in plaats van in één aanroep die de
//  CPU-tijd van de Worker opmaakt.
var LOG_ARCHIEF_SCHEMA = "CREATE TABLE IF NOT EXISTS log_archief (sleutel TEXT PRIMARY KEY, SessionId TEXT, dag TEXT NOT NULL, begonnen TEXT NOT NULL, geeindigd TEXT NOT NULL, regels INTEGER NOT NULL DEFAULT 0, fouten INTEGER NOT NULL DEFAULT 0, opvallend INTEGER NOT NULL DEFAULT 0, bugs INTEGER NOT NULL DEFAULT 0, uitkomsten INTEGER NOT NULL DEFAULT 0, demo INTEGER, soorten TEXT, issues TEXT, merk TEXT, bouwjaar TEXT, versie TEXT, adapter TEXT, protocol TEXT, bevindingen TEXT, gearchiveerd TEXT NOT NULL)";
var LOG_ARCHIEF_STUK = 5000;
var LOG_ARCHIEF_BEVINDINGEN = 25;   // per rij; de rest telt mee in "meer"
var _logArchiefKlaar = false;

// Eén plek voor wat "weg" en "sleutel" betekenen; elke vraag hieronder
// gebruikt dezelfde tekst, anders telt de ene vraag een andere groep dan de
// andere.
var LA_WEG = "(Outcome IS NULL OR Outcome = '')";
var LA_SLEUTEL = "CASE WHEN SessionId IS NOT NULL AND SessionId <> '' THEN SessionId ELSE 'dag:' || substr(ontvangen, 1, 10) END";

async function logArchiefSchema(db) {
  if (_logArchiefKlaar) return;
  await db.prepare(LOG_ARCHIEF_SCHEMA).run();
  _logArchiefKlaar = true;
}
__name(logArchiefSchema, "logArchiefSchema");

// [[type, melding, aantal], …] samenvoegen: zelfde type + melding telt op.
function laBevindingenSamen(oud, nieuw) {
  const m = new Map();
  let meer = 0;
  for (const lijst of [oud, nieuw]) {
    if (!lijst) continue;
    for (const x of lijst.lijst || []) {
      const k = x[0] + "\u0000" + x[1];
      m.set(k, [x[0], x[1], (m.has(k) ? m.get(k)[2] : 0) + (Number(x[2]) || 0)]);
    }
    meer += Number(lijst.meer) || 0;
  }
  const alle = Array.from(m.values()).sort((a, b) => b[2] - a[2]);
  const lijst = alle.slice(0, LOG_ARCHIEF_BEVINDINGEN);
  for (const x of alle.slice(LOG_ARCHIEF_BEVINDINGEN)) meer += x[2];
  return { lijst, meer };
}
__name(laBevindingenSamen, "laBevindingenSamen");

function laJson(t, standaard) {
  if (t === null || t === undefined || t === "") return standaard;
  try { return JSON.parse(t); }
  catch (e) {
    // Niet stil: een kapotte archiefcel betekent dat hij met de hand is
    // bewerkt. Opnieuw beginnen is dan beter dan de ronde laten vastlopen.
    console.warn("[logarchief] onleesbare cel, opnieuw begonnen :: " + String(t).slice(0, 80));
    return standaard;
  }
}
__name(laJson, "laJson");

// opties: { dagen, proef, nu }. Geeft terug wat er gebeurde (of zou gebeuren).
async function logArchiveren(db, opties) {
  const o = opties || {};
  const dagen = Number(o.dagen);
  if (!Number.isFinite(dagen) || dagen < 1) throw new Error("bewaartermijn moet minstens 1 dag zijn");
  const nu = o.nu ? new Date(o.nu) : new Date();
  const grens = new Date(nu.getTime() - dagen * 864e5).toISOString();
  const uit = { proef: !!o.proef, dagen, grens, regels: 0, groepen: 0, gewist: 0, behouden: 0, rest: 0, voorbeeld: [] };
  await logArchiefSchema(db);

  // Tot welk id deze ronde gaat: de oudste LOG_ARCHIEF_STUK regels die weg mogen.
  const top = await db.prepare(
    `SELECT MAX(id) AS m FROM (SELECT id FROM logregels WHERE ontvangen < ? AND ${LA_WEG} ORDER BY id LIMIT ?)`
  ).bind(grens, LOG_ARCHIEF_STUK).first();
  const maxId = top && top.m;
  if (maxId === null || maxId === undefined) return uit;
  // Te wissen regels tot maxId; uitkomstregels ouder dan de grens altijd —
  // ook als ze ná de laatste te wissen regel van hun rit kwamen. Ze tellen
  // alleen in de herhaalbare velden, dus vaker meenemen kan geen kwaad.
  const BINNEN = `ontvangen < ? AND (id <= ? OR NOT ${LA_WEG})`;

  const groepen = ((await db.prepare(
    `SELECT ${LA_SLEUTEL} AS sleutel, MAX(NULLIF(SessionId, '')) AS sid,
            MIN(ontvangen) AS begonnen, MAX(ontvangen) AS geeindigd,
            SUM(CASE WHEN ${LA_WEG} THEN 1 ELSE 0 END) AS regels,
            SUM(CASE WHEN ${LA_WEG} AND Type = 'error' THEN 1 ELSE 0 END) AS fouten,
            SUM(CASE WHEN ${LA_WEG} AND Type = 'opvallend' THEN 1 ELSE 0 END) AS opvallend,
            SUM(CASE WHEN ${LA_WEG} AND Type = 'bug' THEN 1 ELSE 0 END) AS bugs,
            SUM(CASE WHEN ${LA_WEG} THEN 0 ELSE 1 END) AS uitkomsten,
            MAX(Demo) AS demo, MAX(Merk) AS merk, MAX(Year) AS bouwjaar, MAX(AppVersion) AS versie,
            MAX(Adapter) AS adapter, MAX(Protocol) AS protocol
       FROM logregels WHERE ${BINNEN} GROUP BY sleutel
     HAVING SUM(CASE WHEN ${LA_WEG} THEN 1 ELSE 0 END) > 0`
  ).bind(grens, maxId).all()).results) || [];
  const soorten = ((await db.prepare(
    `SELECT ${LA_SLEUTEL} AS sleutel, COALESCE(NULLIF(RecordType, ''), '—') AS k, COUNT(*) AS n
       FROM logregels WHERE ${BINNEN} AND ${LA_WEG} GROUP BY sleutel, k`
  ).bind(grens, maxId).all()).results) || [];
  const bev = ((await db.prepare(
    `SELECT ${LA_SLEUTEL} AS sleutel, Type AS t, substr(COALESCE(Message, ''), 1, 160) AS m, COUNT(*) AS n
       FROM logregels WHERE ${BINNEN} AND ${LA_WEG} AND Type IN ('error', 'opvallend', 'bug')
      GROUP BY sleutel, t, m`
  ).bind(grens, maxId).all()).results) || [];
  const repro = ((await db.prepare(
    `SELECT DISTINCT ${LA_SLEUTEL} AS sleutel, Repro AS r
       FROM logregels WHERE ${BINNEN} AND NOT ${LA_WEG} AND Repro IS NOT NULL AND Repro <> ''`
  ).bind(grens, maxId).all()).results) || [];

  // Wat er al in het archief staat voor deze sleutels, om mee samen te voegen.
  const oud = new Map();
  const sleutels = groepen.map((g) => g.sleutel);
  for (let i = 0; i < sleutels.length; i += 50) {
    const deel = sleutels.slice(i, i + 50);
    const r = await db.prepare(
      `SELECT * FROM log_archief WHERE sleutel IN (${deel.map(() => "?").join(",")})`
    ).bind(...deel).all();
    for (const x of (r && r.results) || []) oud.set(x.sleutel, x);
  }

  const gearchiveerd = nu.toISOString();
  const rijen = groepen.map((g) => {
    const a = oud.get(g.sleutel) || null;
    const so = laJson(a && a.soorten, {});
    for (const x of soorten) if (x.sleutel === g.sleutel) so[x.k] = (Number(so[x.k]) || 0) + Number(x.n);
    const nieuweBev = { lijst: bev.filter((x) => x.sleutel === g.sleutel).map((x) => [x.t, x.m, Number(x.n)]), meer: 0 };
    const bv = laBevindingenSamen(laJson(a && a.bevindingen, null), nieuweBev);
    const iss = new Set(String((a && a.issues) || "").split(" ").filter(Boolean));
    for (const x of repro) if (x.sleutel === g.sleutel) String(x.r).split(/\s+/).filter(Boolean).forEach((i) => iss.add(i));
    const min = (p, q) => (!p ? q : !q ? p : p < q ? p : q);
    const max = (p, q) => (!p ? q : !q ? p : p > q ? p : q);
    const begonnen = min(a && a.begonnen, g.begonnen);
    return {
      sleutel: g.sleutel, SessionId: g.sid || (a && a.SessionId) || null,
      dag: String(begonnen).slice(0, 10), begonnen, geeindigd: max(a && a.geeindigd, g.geeindigd),
      regels: (Number(a && a.regels) || 0) + (Number(g.regels) || 0),
      fouten: (Number(a && a.fouten) || 0) + (Number(g.fouten) || 0),
      opvallend: (Number(a && a.opvallend) || 0) + (Number(g.opvallend) || 0),
      bugs: (Number(a && a.bugs) || 0) + (Number(g.bugs) || 0),
      uitkomsten: Math.max(Number(a && a.uitkomsten) || 0, Number(g.uitkomsten) || 0),
      demo: g.demo !== null && g.demo !== undefined ? Number(g.demo) : (a ? a.demo : null),
      soorten: JSON.stringify(so), issues: Array.from(iss).sort().join(" ") || null,
      merk: g.merk || (a && a.merk) || null, bouwjaar: g.bouwjaar || (a && a.bouwjaar) || null,
      versie: g.versie || (a && a.versie) || null, adapter: g.adapter || (a && a.adapter) || null,
      protocol: g.protocol || (a && a.protocol) || null,
      bevindingen: bv.lijst.length || bv.meer ? JSON.stringify(bv) : null,
      gearchiveerd
    };
  });

  uit.groepen = rijen.length;
  uit.regels = groepen.reduce((t, g) => t + (Number(g.regels) || 0), 0);
  uit.behouden = groepen.reduce((t, g) => t + (Number(g.uitkomsten) || 0), 0);
  uit.voorbeeld = rijen.slice(0, 5);
  const restQ = `SELECT COUNT(*) AS n FROM logregels WHERE ontvangen < ? AND ${LA_WEG} AND id > ?`;
  if (uit.proef) {
    uit.rest = Number(((await db.prepare(restQ).bind(grens, maxId).first()) || {}).n) || 0;
    return uit;
  }

  const KOL = ["sleutel", "SessionId", "dag", "begonnen", "geeindigd", "regels", "fouten", "opvallend", "bugs",
    "uitkomsten", "demo", "soorten", "issues", "merk", "bouwjaar", "versie", "adapter", "protocol", "bevindingen", "gearchiveerd"];
  const stmts = rijen.map((r) => db.prepare(
    `INSERT OR REPLACE INTO log_archief (${KOL.join(", ")}) VALUES (${KOL.map(() => "?").join(", ")})`
  ).bind(...KOL.map((k) => (r[k] === undefined ? null : r[k]))));
  stmts.push(db.prepare(`DELETE FROM logregels WHERE ${BINNEN} AND ${LA_WEG}`).bind(grens, maxId));
  const res = await db.batch(stmts);
  const laatste = res && res[res.length - 1];
  uit.gewist = (laatste && laatste.meta && laatste.meta.changes) || 0;
  uit.rest = Number(((await db.prepare(restQ).bind(grens, maxId).first()) || {}).n) || 0;
  return uit;
}
__name(logArchiveren, "logArchiveren");

// ── De dagelijkse logronde (#260) ──────────────────────────────────
//  WAAROM DIT NIET VANZELF AAN STAAT. Een ronde die elke nacht rijen weggooit
//  hoort een besluit te zijn en geen bijwerking van een deploy. Zonder de var
//  LOG_BEWAARDAGEN gebeurt er niets, en dat zegt hij ook — anders zou een lege
//  logtabel net zo goed kunnen betekenen dat er niets gemeten is.
//
//  SINDS 01-10-2026 ARCHIVEERT HIJ EERST. Wat ouder is dan de termijn komt
//  samengevat in log_archief (zie logArchiveren hierboven) en gaat pas dan
//  uit logregels. Uitkomsten blijven zoals altijd staan.
async function logRondeOpruimen(env) {
  try {
    if (!env || !env.LOGDB) return;
    const dagen = Number(env.LOG_BEWAARDAGEN);
    if (!Number.isFinite(dagen) || dagen <= 0) {
      console.log("[logronde] geen LOG_BEWAARDAGEN ingesteld — er wordt niets gearchiveerd of opgeruimd");
      return;
    }
    const u = await logArchiveren(env.LOGDB, { dagen });
    console.log(`[logronde] ${u.gewist} regel(s) ouder dan ${dagen} dagen gearchiveerd in ${u.groepen} archiefrij(en) en gewist; ` +
      `${u.behouden} uitkomst(en) blijven staan` + (u.rest ? `; nog ${u.rest} te gaan, volgende ronde` : ""));
  } catch (e) {
    // Niet stil: een opruimronde die zwijgend niets doet laat je in de waan
    // dat de bewaartermijn werkt terwijl de tabel doorgroeit.
    try { console.error("[logronde] mislukt :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
  }
}
__name(logRondeOpruimen, "logRondeOpruimen");

// ── Nodig een vriend uit (14-11-2026) ───────────────────────────────
// Uit het gebruik: "nodig een vriend uit, inruil voor AI-credits na
// succesvolle registratie van de vriend". Elke klant krijgt een eigen code
// (PL-XXXXXX, kp_uitnodigcode). Wie zich met die code registreert, krijgt een
// rij in kp_uitnodiging. De beloning volgt NIET bij het registreren, maar bij
// de eerste auto van de vriend die nog niet eerder bij PidLane bekend was:
//   • de vriend: UITNODIG.vriend credits, bovenop het welkomsttegoed;
//   • de uitnodiger: UITNODIG.uitnodiger credits, hoogstens UITNODIG.max keer.
// WAAROM NIET BIJ HET REGISTREREN. Dit tegoed hangt niet
// aan de e-mailbevestiging: tien nepaccounts zijn dan tien keer gratis tegoed. Een auto die nog nooit
// verbond is veel lastiger na te maken. Wat telt als "nieuw":
//   • het pseudoniem staat niet bij een ándere klant in kp_voertuig;
//   • er is geen verbindprofiel van vóór de aanmelding, en wél een van erna
//     (de app stuurt er één bij elke verbinding: er is echt verbonden);
//   • deze auto leverde nog geen beloning op.
// Alles is client-invoer en dus na te bootsen; het plafond per uitnodiger en
// de rate limit op registreren houden de schade dan klein. Zie
// PIDLANE-ARCHIEF.md (14-11-2026).
var UITNODIG = { vriend: 10, uitnodiger: 20, max: 10 };
var UITNODIG_TEKENS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function uitnodigInstel(env) {
  const getal = (v, d) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.round(Number(v)) : d);
  return {
    vriend: getal(env && env.UITNODIG_VRIEND, UITNODIG.vriend),
    uitnodiger: getal(env && env.UITNODIG_UITNODIGER, UITNODIG.uitnodiger),
    max: getal(env && env.UITNODIG_MAX, UITNODIG.max)
  };
}
__name(uitnodigInstel, "uitnodigInstel");
// "pl-7k3pqr", "PL 7K3 PQR" en "7K3PQR" zijn allemaal PL-7K3PQR. Puur.
function uitnodigCodeNorm(v) {
  let c = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.length === 8 && c.slice(0, 2) === "PL") c = c.slice(2);
  return /^[A-HJKMNP-Z2-9]{6}$/.test(c) ? "PL-" + c : null;
}
__name(uitnodigCodeNorm, "uitnodigCodeNorm");
function uitnodigCodeNieuw() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return "PL-" + Array.from(b, (x) => UITNODIG_TEKENS[x % UITNODIG_TEKENS.length]).join("");
}
__name(uitnodigCodeNieuw, "uitnodigCodeNieuw");
// Het oordeel over één auto van de vriend. Puur, zie test-uitnodiging.js.
function uitnodigOordeel(o) {
  if (!o || !/^[0-9a-f]{16}$/.test(String(o.vin || ""))) return { betaal: false, reden: "geen geldige auto" };
  if (o.alBeloond) return { betaal: false, reden: "deze auto leverde al een beloning op" };
  if (o.bijAnder || o.profielVoor) return { betaal: false, reden: "deze auto was al bekend bij PidLane" };
  if (!o.profielNa) return { betaal: false, reden: "nog geen verbinding met deze auto gezien" };
  return { betaal: true, uitnodiger: Number(o.aantalBeloond || 0) < Number(o.max || 0), reden: "" };
}
__name(uitnodigOordeel, "uitnodigOordeel");
async function uitnodigEigenCode(db, klantId, email) {
  const rij = await db.prepare("SELECT code FROM kp_uitnodigcode WHERE klant_id = ?").bind(klantId).first();
  if (rij) return rij.code;
  for (let i = 0; i < 5; i++) {
    const code = uitnodigCodeNieuw();
    const r = await db.prepare("INSERT OR IGNORE INTO kp_uitnodigcode (code, klant_id, klant_u, aangemaakt) VALUES (?, ?, ?, ?)")
      .bind(code, klantId, String(email || "").trim().toLowerCase(), kpNu()).run();
    if (r && r.meta && r.meta.changes) return code;
    const al = await db.prepare("SELECT code FROM kp_uitnodigcode WHERE klant_id = ?").bind(klantId).first();
    if (al) return al.code;   // tegelijk aangemaakt door een tweede verzoek
  }
  throw new Error("geen vrije uitnodigingscode gevonden");
}
__name(uitnodigEigenCode, "uitnodigEigenCode");
// Bij het registreren: de code koppelen. Een onbekende code of je eigen code
// is geen fout voor de registratie; het antwoord zegt alleen of hij telt.
async function uitnodigKoppel(env, email, ruw) {
  const code = uitnodigCodeNorm(ruw);
  if (!code) return { gekoppeld: false, reden: ruw ? "onbekende code" : "" };
  const db = env.LOGDB;
  await kpSchema(db);
  const van = await db.prepare("SELECT klant_u FROM kp_uitnodigcode WHERE code = ?").bind(code).first();
  if (!van) return { gekoppeld: false, reden: "onbekende code" };
  if (van.klant_u === String(email || "").trim().toLowerCase()) return { gekoppeld: false, reden: "eigen code" };
  const r = await db.prepare("INSERT OR IGNORE INTO kp_uitnodiging (vriend_id, code, aangemeld) VALUES (?, ?, ?)")
    .bind(await kpKlantId(email), code, kpNu()).run();
  return { gekoppeld: !!(r && r.meta && r.meta.changes), code };
}
__name(uitnodigKoppel, "uitnodigKoppel");
async function uitnodigTegoedBij(env, email, bedrag, details) {
  if (!(bedrag > 0)) return null;
  const u = await metSaldoSlot(env, email, async () => {
    const rec = await klantZoek(env, email);
    if (!rec) return null;
    const f = rec.fields || {};
    if (klantToegangProbleem(f)) return null;
    const nieuw = Number(f.Saldo || 0) + bedrag;
    await klantPatch(env, rec.id, { Saldo: nieuw });
    return nieuw;
  });
  if (u.bezet) { const e = new Error("saldo-slot bezet"); e.bezet = true; throw e; }
  if (u.result == null) return null;
  await tegoedLog(env, null, { klant: email, soort: "uitnodiging", credits: bedrag, saldoNa: u.result, details });
  return u.result;
}
__name(uitnodigTegoedBij, "uitnodigTegoedBij");
// Probeert de beloning voor deze klant als vriend. Veilig om vaak aan te
// roepen: zonder openstaande uitnodiging is het één SELECT. Eerst de rij
// claimen (beloond IS NULL → gezet), dan pas uitbetalen: twee gelijktijdige
// aanroepen betalen zo nooit twee keer.
async function uitnodigBeloon(c) {
  if (!c || !c.env || !c.u) return null;
  const db = c.db;
  const rij = await db.prepare("SELECT * FROM kp_uitnodiging WHERE vriend_id = ? AND beloond IS NULL").bind(c.klantId).first();
  if (!rij) return null;
  const inst = uitnodigInstel(c.env);
  const autos = await db.prepare("SELECT DISTINCT vin_pseudo FROM kp_voertuig WHERE klant_id = ? AND vin_pseudo IS NOT NULL").bind(c.klantId).all();
  try { await db.prepare(VERBIND_SCHEMA).run(); } catch (e) { console.error("[uitnodiging] verbindprofielen niet aan te maken :: " + String(e && e.message || e)); }
  let laatste = { betaal: false, reden: "nog geen auto met chassisnummer in Mijn voertuigen" };
  for (const a of (autos && autos.results) || []) {
    const vin = a.vin_pseudo;
    const q = (sql, ...w) => db.prepare(sql).bind(...w).first();
    const oordeel = uitnodigOordeel({
      vin,
      alBeloond: !!await q("SELECT 1 AS j FROM kp_uitnodiging WHERE vin_pseudo = ? AND beloond IS NOT NULL", vin),
      bijAnder: !!await q("SELECT 1 AS j FROM kp_voertuig WHERE vin_pseudo = ? AND klant_id != ?", vin, c.klantId),
      profielVoor: !!await q("SELECT 1 AS j FROM verbindprofielen WHERE vin_pseudo = ? AND ontvangen < ?", vin, rij.aangemeld),
      profielNa: !!await q("SELECT 1 AS j FROM verbindprofielen WHERE vin_pseudo = ? AND ontvangen >= ?", vin, rij.aangemeld),
      aantalBeloond: ((await q("SELECT COUNT(*) AS n FROM kp_uitnodiging WHERE code = ? AND uitnodiger_credits > 0", rij.code)) || {}).n,
      max: inst.max
    });
    laatste = oordeel;
    if (!oordeel.betaal) continue;
    const van = await q("SELECT klant_u FROM kp_uitnodigcode WHERE code = ?", rij.code);
    const voorUitnodiger = oordeel.uitnodiger && van ? inst.uitnodiger : 0;
    const claim = await db.prepare("UPDATE kp_uitnodiging SET beloond = ?, vin_pseudo = ?, uitnodiger_credits = ? WHERE vriend_id = ? AND beloond IS NULL")
      .bind(kpNu(), vin, voorUitnodiger, c.klantId).run();
    if (!claim || !claim.meta || claim.meta.changes !== 1) return null;   // een ander verzoek was eerst
    const uit = { beloond: true, credits: inst.vriend, saldo: null };
    try { uit.saldo = await uitnodigTegoedBij(c.env, c.u, inst.vriend, "welkom via uitnodiging " + rij.code); }
    catch (e) {
      console.error("[uitnodiging] tegoed vriend niet bijgeschreven :: " + String(e && e.message || e));
      // Slot bezet (er loopt een analyse): er is niets geschreven, dus de claim
      // gaat terug en de volgende aanroep betaalt alsnog (24-12-2026).
      if (e && e.bezet) {
        await db.prepare("UPDATE kp_uitnodiging SET beloond = NULL, vin_pseudo = NULL, uitnodiger_credits = 0 WHERE vriend_id = ?").bind(c.klantId).run();
        return { beloond: false, reden: "er loopt nog een analyse — je tokens komen zodra je dit scherm opnieuw opent" };
      }
    }
    if (voorUitnodiger) {
      // De vriend is betaald, dus de claim kan niet meer terug: een paar keer
      // proberen, en anders een regel in het kasboek om het recht te zetten.
      for (let poging = 1; poging <= 4; poging++) {
        try { await uitnodigTegoedBij(c.env, van.klant_u, voorUitnodiger, "vriend geregistreerd met " + rij.code); break; }
        catch (e) {
          if (e && e.bezet && poging < 4) { await new Promise((z) => setTimeout(z, Number(c.env.UITNODIG_WACHT_MS || 2000))); continue; }
          console.error("[uitnodiging] tegoed uitnodiger niet bijgeschreven :: " + String(e && e.message || e));
          await tegoedLog(c.env, null, { klant: van.klant_u, soort: "uitnodiging", credits: 0, details: voorUitnodiger + " credits voor " + rij.code + " NIET bijgeschreven :: " + String(e && e.message || e) });
          break;
        }
      }
    }
    return uit;
  }
  return { beloond: false, reden: laatste.reden };
}
__name(uitnodigBeloon, "uitnodigBeloon");
// Wat de klant op het scherm "Nodig een vriend uit" ziet.
async function uitnodigStand(c) {
  const code = await uitnodigEigenCode(c.db, c.klantId, c.u);
  const inst = uitnodigInstel(c.env);
  const tel = await c.db.prepare("SELECT SUM(beloond IS NOT NULL) AS beloond, SUM(beloond IS NULL) AS wacht, SUM(uitnodiger_credits) AS credits FROM kp_uitnodiging WHERE code = ?").bind(code).first() || {};
  const zelf = await c.db.prepare("SELECT beloond FROM kp_uitnodiging WHERE vriend_id = ?").bind(c.klantId).first();
  return {
    // "mijnCode" en niet "code": handleKlantPlatform leest uit.code als HTTP-status.
    ok: true, mijnCode: code, link: "https://app.pidlane.nl/?u=" + encodeURIComponent(code),
    beloond: Number(tel.beloond || 0), wacht: Number(tel.wacht || 0), verdiend: Number(tel.credits || 0),
    max: inst.max, voorJou: inst.uitnodiger, voorVriend: inst.vriend,
    zelfUitgenodigd: zelf ? (zelf.beloond ? "beloond" : "wacht") : null
  };
}
__name(uitnodigStand, "uitnodigStand");

// Na het opslaan van een auto met chassisnummer: een fout in de beloning
// mag het opslaan zelf nooit laten mislukken.
async function uitnodigNaAuto(c) {
  try { return await uitnodigBeloon(c); }
  catch (e) { console.error("[uitnodiging] beloning na opslaan niet beoordeeld :: " + String(e && e.message || e)); return null; }
}
__name(uitnodigNaAuto, "uitnodigNaAuto");

// ── /app-versie (14-11-2026) ────────────────────────────────────────
// Het id van de deploy die nu live staat, uit Cloudflare version metadata
// ([version_metadata] in wrangler.toml). PLVersie (public/pidlane-versie.js)
// vergelijkt het met het id van toen de pagina laadde, en biedt bij verschil
// "Nu bijwerken" aan. Nooit gecachet: een oud antwoord is hier een leugen.
// Openbaar en zonder sessie: er staat niets in dan een deploy-id en een tijd.
function handleAppVersie(env) {
  const m = env && env.CF_VERSION_METADATA;
  const body = m && m.id ? { id: m.id, tag: m.tag || "", tijd: m.timestamp || "" } : { id: null };
  return new Response(JSON.stringify(body), {
    status: m && m.id ? 200 : 503,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS }
  });
}
__name(handleAppVersie, "handleAppVersie");
// ═════════════════════════════════════════════════════════════════════
// BEHEER VIA DE WORKER (06-12-2026)
// ─────────────────────────────────────────────────────────────────────
// beheer.html stond lokaal (npm run admin), en dat vroeg git, node en een
// terminal. Nu: https://app.pidlane.nl/beheer. Zonder geldige ADMIN_TOKEN ziet
// niemand meer dan een tokenveld — de pagina zelf (en dus de lijst endpoints)
// gaat pas mee na de controle, zoals admin/LEESMIJ.md dat sinds 25-08 wil.
//   GET  /beheer           geldige cookie → de pagina; anders het tokenveld
//   POST /beheer           token goed → HttpOnly-cookie (12 u) en terug naar GET
//   POST /beheer/uit       cookie weg
// De cookie is een HMAC over de vervaltijd met SESSION_SECRET; hij geeft
// alleen de HTML. Elke API-route blijft X-Admin-Token eisen.
var BEHEER_COOKIE = "pl_beheer";
var BEHEER_DUUR_S = 12 * 3600;
var BEHEER_KOPPEN = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer"
};
function beheerCookieLees(request) {
  const c = request.headers.get("Cookie") || "";
  const m = c.match(/(?:^|;\s*)pl_beheer=([^;]+)/);
  return m ? m[1] : "";
}
__name(beheerCookieLees, "beheerCookieLees");
async function beheerCookieMaak(env, nu) {
  const tot = Math.floor(nu / 1e3) + BEHEER_DUUR_S;
  return tot + "." + await hmacSign(env.SESSION_SECRET, "beheer|" + tot);
}
__name(beheerCookieMaak, "beheerCookieMaak");
async function beheerCookieGoed(env, waarde, nu) {
  const m = String(waarde || "").match(/^(\d{9,12})\.([A-Za-z0-9_-]+)$/);
  if (!m || !env.SESSION_SECRET) return false;
  if (Number(m[1]) * 1e3 <= nu) return false;
  return safeEqual(m[2], await hmacSign(env.SESSION_SECRET, "beheer|" + m[1]));
}
__name(beheerCookieGoed, "beheerCookieGoed");
function beheerPoort(melding) {
  const fout = melding ? `<p class="f">${melding}</p>` : "";
  return `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>PidLane beheer</title><style>
body{font-family:system-ui,sans-serif;background:#0f1115;color:#e8e8e8;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}
form{background:#1a1d24;padding:28px;border-radius:12px;width:min(340px,90vw)}h1{font-size:18px;margin:0 0 16px}
input{width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #333;background:#0f1115;color:#e8e8e8;font-size:15px}
button{margin-top:14px;width:100%;padding:10px;border:0;border-radius:8px;background:#f59e0b;color:#111;font-weight:600;font-size:15px}.f{color:#f87171;font-size:14px}
</style></head><body><form method="post" action="/beheer" id="f"><h1>PidLane beheer</h1>${fout}
<input type="password" name="token" id="t" placeholder="ADMIN_TOKEN" autocomplete="current-password" autofocus>
<button type="submit">Openen</button></form>
<script>document.getElementById('f').addEventListener('submit',function(){try{sessionStorage.setItem('pl_beheer_tok',document.getElementById('t').value.replace(/[\\s\\u00a0\\u200b]+/g,''));}catch(e){console.warn('beheer: token niet in sessionStorage',e);}});</script>
</body></html>`;
}
__name(beheerPoort, "beheerPoort");
async function handleBeheer(request, env, nu) {
  nu = nu || Date.now();
  const url = new URL(request.url);
  const uitCookie = `${BEHEER_COOKIE}=; Path=/beheer; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
  if (url.pathname === "/beheer/uit" && request.method === "POST")
    return new Response(null, { status: 303, headers: { Location: "/beheer", "Set-Cookie": uitCookie, "Cache-Control": "no-store" } });
  if (url.pathname !== "/beheer") return new Response("Niet gevonden", { status: 404 });
  if (!env.ADMIN_TOKEN || !env.SESSION_SECRET)
    return new Response(beheerPoort("De Worker mist ADMIN_TOKEN of SESSION_SECRET."), { status: 500, headers: BEHEER_KOPPEN });
  if (request.method === "GET") {
    if (await beheerCookieGoed(env, beheerCookieLees(request), nu)) return new Response(BEHEER_HTML, { headers: BEHEER_KOPPEN });
    return new Response(beheerPoort(""), { headers: BEHEER_KOPPEN });
  }
  if (request.method !== "POST") return new Response("Methode niet toegestaan", { status: 405 });
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rem = await rateLimit(env, "beheer-login", ip, RL.beheerLogin, false);
  if (rem.limited) return new Response(beheerPoort("Te veel pogingen. Wacht een minuut."), { status: 429, headers: { ...BEHEER_KOPPEN, "Retry-After": String(rem.retryAfter || 60) } });
  let token = "";
  try { token = String((await request.formData()).get("token") || "").replace(/[\s\u00a0\u200b]+/g, ""); }
  catch (e) { console.warn("beheer: formulier onleesbaar", e); }
  if (!token || !safeEqual(token, env.ADMIN_TOKEN)) {
    await rateLimit(env, "beheer-login", ip, RL.beheerLogin, true);
    return new Response(beheerPoort("Die token klopt niet."), { status: 403, headers: BEHEER_KOPPEN });
  }
  const koek = `${BEHEER_COOKIE}=${await beheerCookieMaak(env, nu)}; Path=/beheer; Max-Age=${BEHEER_DUUR_S}; HttpOnly; Secure; SameSite=Strict`;
  return new Response(null, { status: 303, headers: { Location: "/beheer", "Set-Cookie": koek, "Cache-Control": "no-store" } });
}
__name(handleBeheer, "handleBeheer");
// ── EINDE BEHEER VIA DE WORKER ──

var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/beheer" || url.pathname.startsWith("/beheer/")) return await handleBeheer(request, env);
    if (request.method === "OPTIONS") {
      if (isRestrictedPath(url.pathname)) return lockOrigin(request, new Response(null, { headers: CORS }));
      return new Response(null, { headers: CORS });
    }
    try {
      if (url.pathname === "/auth/login" && request.method === "POST")
        return lockOrigin(request, await handleLogin(request, env, ctx));
      if (url.pathname === "/v1/messages" && request.method === "POST")
        return lockOrigin(request, await handleMessages(request, env, ctx));
      if (url.pathname === "/v1/ping" && request.method === "GET")
        return lockOrigin(request, await handlePing(request, env));
      if (url.pathname === "/v1/dienst" && request.method === "GET")
        return lockOrigin(request, await handleDienst());
      if (url.pathname === "/airtable/log" && request.method === "POST")
        return lockOrigin(request, await handleLog(request, env));
      if (url.pathname === "/airtable/veldlab" && request.method === "POST")
        return lockOrigin(request, await handleVeldlab(request, env));
      if (url.pathname === "/verbind/profiel" && request.method === "POST")
        return lockOrigin(request, await handleVerbindProfiel(request, env));
      if (url.pathname === "/airtable/reference" && request.method === "POST")
        return lockOrigin(request, await handleReferentie(request, env));
      if (url.pathname === "/rit/verslag" && request.method === "POST")
        return lockOrigin(request, await handleRitVerslag(request, env, ctx));
      if (url.pathname === "/rit/vragen" && request.method === "GET")
        return lockOrigin(request, await handleRitVragen(request, env));
      if (url.pathname === "/rit/ruw" && request.method === "GET")
        return lockOrigin(request, await handleRitRuw(request, env));
      if (url.pathname === "/session/create" && request.method === "POST")
        return lockOrigin(request, await handleSessionCreate(request, env));
      if (url.pathname === "/session/telemetry" && request.method === "POST")
        return lockOrigin(request, await handleSessionTelemetry(request, env));
      if (url.pathname === "/session/state" && request.method === "GET")
        return lockOrigin(request, await handleSessionState(request, env));
      if (url.pathname === "/session/connect" && request.method === "GET")
        return await handleSessionConnect(request, env);
      if (url.pathname === "/session/close" && request.method === "POST")
        return lockOrigin(request, await handleSessionClose(request, env));
      if (url.pathname === "/pair/create" && request.method === "POST")
        return lockOrigin(request, await handlePairCreate(request, env));
      if (url.pathname === "/pair/claim" && request.method === "POST")
        return lockOrigin(request, await handlePairClaim(request, env));
      if (url.pathname === "/pair/poll" && request.method === "GET")
        return lockOrigin(request, await handlePairPoll(request, env));
      if (url.pathname === "/expert/koppelcode" && request.method === "POST")
        return lockOrigin(request, await handleExpertKoppelcode(request, env));
      if (url.pathname === "/code/create" && request.method === "POST")
        return lockOrigin(request, await handleCodeCreate(request, env));
      if (url.pathname === "/code/resolve" && request.method === "POST")
        return lockOrigin(request, await handleCodeResolve(request, env));
      if (url.pathname === "/admin/klanten" && request.method === "GET")
        return lockOrigin(request, await handleAdminKlantenGet(request, env));
      if (url.pathname === "/admin/klanten" && request.method === "POST")
        return lockOrigin(request, await handleAdminKlantenPost(request, env, ctx));
      if (url.pathname === "/admin/codes" && request.method === "GET")
        return lockOrigin(request, await handleAdminCodesGet(request, env));
      if (url.pathname === "/admin/codes" && request.method === "POST")
        return lockOrigin(request, await handleAdminCodesPost(request, env));
      if (url.pathname === "/admin/tabel" && request.method === "GET")
        return lockOrigin(request, await handleAdminTabelGet(request, env));
      if (url.pathname === "/admin/tabel" && request.method === "POST")
        return lockOrigin(request, await handleAdminTabelPost(request, env));
      if (url.pathname === "/admin/d1" && request.method === "GET")
        return lockOrigin(request, await handleAdminD1Get(request, env));
      if (url.pathname === "/admin/d1" && request.method === "POST")
        return lockOrigin(request, await handleAdminD1Post(request, env));
      if (url.pathname === "/admin/bronnen" && (request.method === "GET" || request.method === "POST"))
        return lockOrigin(request, await handleAdminBronnen(request, env));
      if (url.pathname === "/admin/meekijk" && request.method === "POST")
        return lockOrigin(request, await handleAdminMeekijk(request, env));
      if (url.pathname === "/admin/batterij" && request.method === "POST")
        return lockOrigin(request, await handleAdminBatterij(request, env));
      if (url.pathname === "/klant/registreer" && request.method === "POST")
        return lockOrigin(request, await handleKlantRegistreer(request, env, ctx));
      if (url.pathname === "/klant/login" && request.method === "POST")
        return lockOrigin(request, await handleKlantLogin(request, env, ctx));
      if (url.pathname === "/klant/onboarding" && request.method === "POST")
        return lockOrigin(request, await handleKlantOnboarding(request, env, ctx));
      if (url.pathname === "/klant/bevestig" && request.method === "POST")
        return lockOrigin(request, await handleKlantBevestig(request, env, ctx));
      if (url.pathname === "/klant/bevestig-aanvraag" && request.method === "POST")
        return lockOrigin(request, await handleKlantBevestigAanvraag(request, env));
      if (url.pathname === "/klant/mij" && request.method === "GET")
        return lockOrigin(request, await handleKlantMij(request, env));
      if (url.pathname === "/klant/verwijder" && request.method === "POST")
        return lockOrigin(request, await handleKlantVerwijder(request, env));
      if (url.pathname === "/klant/reset" && request.method === "POST")
        return lockOrigin(request, await handleKlantReset(request, env));
      if (url.pathname === "/klant/platform" && request.method === "POST")
        return lockOrigin(request, await handleKlantPlatform(request, env));
      if (url.pathname === "/klant/wachtwoord" && request.method === "POST")
        return lockOrigin(request, await handleKlantWachtwoord(request, env));
      if (url.pathname === "/klant/reset-aanvraag" && request.method === "POST")
        return lockOrigin(request, await handleKlantResetAanvraag(request, env));
      if (url.pathname === "/klant/reset-uitvoeren" && request.method === "POST")
        return lockOrigin(request, await handleKlantResetUitvoeren(request, env));
      if (url.pathname === "/klant/admin-wachtwoord" && request.method === "POST")
        return lockOrigin(request, await handleKlantAdminWachtwoord(request, env));
      if (url.pathname === "/credits/redeem" && request.method === "POST")
        return lockOrigin(request, await handleCreditsRedeem(request, env, ctx));
      if (url.pathname === "/proxy" && request.method === "GET")
        return lockOrigin(request, await handleProxy(request, env));
      if (url.pathname === "/weer" && request.method === "GET")
        return lockOrigin(request, await handleWeer(request, env, ctx));
      if (url.pathname === "/api/config") {
        if (request.method === "GET") return lockOrigin(request, await handleConfigGet(request, env, ctx));
        if (request.method === "POST") return lockOrigin(request, await handleConfigPost(request, env, ctx));
      }
      if (url.pathname === "/admin/users") {
        if (request.method === "GET") return lockOrigin(request, await handleUsersGet(request, env));
        if (request.method === "POST") return lockOrigin(request, await handleUsersPost(request, env));
      }
      if (url.pathname === "/download/pidlane.apk" && request.method === "GET")
        return await handleApkDownload(request, env);
      if (url.pathname === "/version.json" && request.method === "GET")
        return await handleVersionJson(request, env);
      if (url.pathname === "/app-versie" && request.method === "GET")
        return handleAppVersie(env);
      if (url.pathname === "/" || url.pathname === "/health")
        return json({ ok: true, service: "pidlane-proxy", ts: (/* @__PURE__ */ new Date()).toISOString() });
      return json({ error: "not_found", path: url.pathname }, 404);
    } catch (e) {
      return json({ error: "worker_exception", message: String(e && e.message || e) }, 500);
    }
  },

  // ── De dagelijkse opruimronde ────────────────────────────────────
  // Ingeroosterd in wrangler.toml ([triggers] crons). Dit is het stuk dat de
  // belofte in privacy.html waarmaakt: een account dat de klant heeft laten
  // verwijderen verdwijnt echt, ook als niemand eraan denkt.
  //
  // WAAROM DIT OOK EEN KNOP IN beheer.html HEEFT. Een cron is onzichtbaar: hij
  // draait of hij draait niet, en het verschil merk je pas als iemand vraagt
  // waarom zijn gegevens er nog staan. De adminpagina toont daarom dezelfde
  // wachtrij en roept dezelfde functie aan, zodat de automaat controleerbaar
  // is in plaats van iets waar je op moet vertrouwen.
  //
  // Fouten gaan naar de log en niet naar /dev/null: een opruimer die stil
  // faalt laat persoonsgegevens staan terwijl de verklaring zegt van niet.
  async scheduled(event, env, ctx) {
    // TWEE RONDES, ONAFHANKELIJK VAN ELKAAR. De klantwachtrij heeft Airtable
    // nodig, de logronde D1. Hier stond tot #262 één return bovenaan voor een
    // ontbrekende AIRTABLE_TOKEN, en dan zou het opruimen van de log stilvallen
    // op een sleutel waar het niets mee te maken heeft.
    const werk = (async () => {
      await logRondeOpruimen(env);
      // Ruwe ritverslagen ouder dan RIT_RUW_DAGEN uit R2 (06-12-2026).
      try {
        const r = await ritOpruimen(env);
        console.log(`[ritronde] ${r.weg} ruw(e) ritverslag(en) ouder dan ${RIT_RUW_DAGEN} dagen uit R2 gehaald`);
      } catch (e) {
        try { console.error("[ritronde] mislukt :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      }
      try {
        const uit = await klantWachtrijOpruimen(env, new Date());
        console.log(
          `[opruimen] ${uit.bekeken} gemarkeerd, ${uit.verwijderd.length} gewist, ` +
          `${uit.wacht.length} nog binnen de termijn, ${uit.mislukt.length} mislukt`
        );
        if (uit.mislukt.length)
          console.error("[opruimen] niet gelukt: " + JSON.stringify(uit.mislukt).slice(0, 400));
      } catch (e) {
        try { console.error("[opruimen] ronde afgebroken :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      }
      // De kennisbronnen (OBDb, RDW, NHTSA): elke nacht een stand, zodat
      // "veranderd sinds" in beheer.html over een dag gaat en niet over het
      // laatste bezoek.
      if (env.LOGDB) {
        try {
          const b = await bronnenControleren(env);
          const s = b.samenvatting;
          console.log(`[bronnen] ${s.gezond} gezond, ${s.traag} traag, ${s.beperkt} beperkt, ${s.kapot} kapot, ${s.nieuw} veranderd`);
          if (s.kapot) console.error("[bronnen] kapot: " + b.bronnen.filter((x) => x.status === "kapot").map((x) => x.sleutel + " (" + x.detail + ")").join("; ").slice(0, 400));
        } catch (e) {
          try { console.error("[bronnen] controle afgebroken :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
        }
      }
      try {
        const n = await klantMeldingenOpruimen(env);
        if (n) console.log(`[opruimen] ${n} klantmeldingen uit Airtable gewist`);
      } catch (e) {
        try { console.error("[opruimen] klantmeldingen niet gewist :: " + String(e && e.message || e)); } catch (_) { /* stil: melden mag de stroom nooit breken */ }
      }
    })();
    // waitUntil zodat de ronde afmaakt nadat scheduled() is teruggekeerd.
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(werk);
    else await werk;
  }
};
export {
  RemoteSessionDO,
  worker_default as default
};
