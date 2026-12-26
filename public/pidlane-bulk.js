/* ═══════════════════════════════════════════════════════════════════
   pidlane-bulk.js — PLBulk: bulk-datarecorder voor lange ritten
   ───────────────────────────────────────────────────────────────────
   WAT DIT IS
   Een PASSIEVE logger. Hij leest 1x per seconde de momentopname uit
   `pidVals` en schrijft die weg. Hij raakt de OBD-bus NOOIT aan: geen
   PLBus.claim, geen sendCmd, geen eigen poll. Precies hetzelfde patroon
   als caravanTick() in pidlane-caravan.js.

   WAAROM PASSIEF
   Twee passieve lezers vechten niet. Daardoor blijft ALLES beschikbaar
   terwijl de recorder loopt: caravan-rittracker, neon, PID-paneel,
   rapporten, Total Check. Je hoeft niet te pauzeren om PidLane normaal
   te gebruiken. Pauzeren kan wel — dan blijft de sessie open en komt er
   een segmentmarkering in de log.

   Voor de ACTIEVE kant (PID-sweep, CALID/CVN, readiness, bitmaps,
   DTC-modes) bestaat vlFullSurvey() in pidlane-veldlab.js al. Die
   claimt netjes het busslot. Draai die stilstaand bij elke tankstop;
   deze module doet het rijgedeelte.

   OPSLAG
   IndexedDB, niet localStorage. 10 uur x 1 Hz x ~30 PIDs past voor geen
   meter in de ~5 MB die localStorage biedt, en veldlab zit daar al voor
   een flink deel in. IndexedDB wordt nergens anders in PidLane gebruikt;
   deze module is de enige gebruiker en ruimt zijn eigen boel op.

   Regels in geheugen bufferen, elke FLUSH_MS wegschrijven in een blok.
   Sessiemeta staat in localStorage, zodat een herstart (telefoon in de
   hitte, browser die de tab weggooit) de sessie hervat in plaats van
   weggooit.

   CRASHVEILIG
   Alles staat in try/catch. Valt de recorder om, dan loopt de rest van
   de app gewoon door. Omgekeerd: als er even geen data is (adapter weg,
   tunnel) blijft de sessie open en gaan er lege regels in met een
   markering, zodat je in de export ziet WAAR het gat zat.

   GEEN LOCATIE — VERWIJDERD 21-08-2026
   Tot deze datum nam de recorder via navigator.geolocation een positie op
   bij elke regel (veld `g`), voor hoogte bij klimbelasting. Dat is eruit,
   en bewust:

     - Het leverde weinig op. De klimdetectie hieronder werkt op
       motorbelasting en snelheid, niet op hoogte; het veld was context,
       geen invoer.
     - Het kostte veel. Locatie is in de Play Store een "sensitive
       permission": eigen disclosure, verklaring in de Data safety-form,
       en bij een bedrijfsvoertuig een AVG-verhaal over herleidbaarheid
       naar de bestuurder.
     - Het wérkte niet eens. ACCESS_FINE_LOCATION stond in het manifest op
       maxSdkVersion=30, dus op elk toestel met Android 12 of hoger kreeg
       watchPosition nooit een fix. Die functie was stil kapot en niemand
       merkte het, want de fout werd in een lege catch opgevangen.

   Een permissie die je niet kunt verdedigen is duurder dan een functie
   die je mist. Wil je hoogte ooit terug, dan is de barometrische druk
   (PID 0133) de weg — die zit al in elke meting.

   Admin-only. Zichtbaar via het kebabmenu.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* ═══════════════════ INSTELLINGEN ═══════════════════ */

var TICK_MS      = 1000;      // meetfrequentie: 1 Hz, zelfde als caravan
var FLUSH_MS     = 30000;     // elke 30 s een blok naar IndexedDB
var BUF_MAX      = 120;       // of eerder, als de buffer vol loopt
var DB_NAAM      = 'pidlane-bulk';
var DB_VERSIE    = 1;
var STORE        = 'blokken';
var META_KEY     = 'pl_bulk_sessie';   // localStorage: lopende sessie
var WAARSCHUW_MB = 200;                // boven deze schatting: waarschuwen

/* Segmentdetectie — drempels. Bewust ruim: liever een segment missen dan
   de hele rit in flip-flop tussen twee labels. */
var SEG = {
  stilMinSec  : 120,   // <2 km/h langer dan dit -> 'stil' (file of pauze)
  stilKmh     : 2,
  klimLoad    : 70,    // motorbelasting % ...
  klimMinKmh  : 45,    // ... bij deze snelheid ...
  klimMinSec  : 30,    // ... aangehouden -> 'klim'
  motorUitSec : 45     // geen rpm zo lang -> 'motor-uit' (tankstop)
};

/* ═══════════════════ STAAT ═══════════════════ */

var _blkS = {
  actief    : false,
  gepauzeerd: false,
  sessieId  : null,
  gestart   : 0,
  timer     : null,
  flushTimer: null,
  buf       : [],       // regels die nog niet weggeschreven zijn
  nRegels   : 0,        // totaal weggeschreven + gebufferd
  nBlokken  : 0,
  bytes     : 0,        // ruwe schatting
  seg       : 'start',
  segSinds  : 0,
  _stilSinds: 0,
  _klimSinds: 0,
  _motorUit : 0,
  _laatsteTick: 0,
  db        : null,
  fout      : ''
};

/* ═══════════════════ KLEINE HULPJES ═══════════════════ */

function _blkEl(id) { try { return document.getElementById(id); } catch (e) { return null; } }

function toast(m) {
  try { if (typeof showToast === 'function') { showToast(m); return; } } catch(e){ /* stil: melding mag nooit de stroom breken */ }
  try { console.log('[PLBulk] ' + m); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
}

function logg(m, lvl) {
  try { if (typeof log === 'function') { log('📼 ' + m, lvl || 'info'); return; } } catch(e){ /* stil: melding mag nooit de stroom breken */ }
  try { console.log('[PLBulk] ' + m); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
}

function _blkNu() { return Date.now(); }

function tijdKort(ms) {
  var s = Math.max(0, Math.floor(ms / 1000));
  var u = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  var r = s % 60;
  if (u > 0) return u + ':' + String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  return m + ':' + String(r).padStart(2, '0');
}

function mb(bytes) { return (bytes / 1048576).toFixed(1); }

/* Momentopname van alle PID-waarden die de app op dit moment heeft.
   We kopiëren wat er IS — niet wat we denken dat er zou moeten zijn.
   Zo logt de recorder automatisch mee met wat de scheduler doet.

   TWEE POORTEN (26-09-2026). "Wat er is" bleek ruimer dan wat er gemeten
   wordt. pidVals houdt de laatste waarde van elke PID vast, ook van een
   PID die één keer antwoordde (een sweep, een herkansing) en daarna niet
   meer. De recorder schreef die waarde elke seconde opnieuw weg: NOx-
   doseerpomp en AdBlue-druk op een auto zonder SCR, 600 "metingen" van
   hetzelfde getal, 100% dekking. Nu gaat een waarde alleen mee als
     1. de PID-gate hem op dit voertuig toelaat (pidGate 'kiesbaar': past bij
        de brandstof en turbo, is een sensor, levert geen onzin) — dezelfde
        poort die de live view en de keuzelijst al gebruiken; en
     2. hij vers is: bijgewerkt in de laatste VERS_MS. Een oude waarde is
        geen meting meer, en een gat in de reeks is eerlijker dan een
        herhaling die eruitziet als een vlakke lijn. */
var VERS_MS = 30000;
function magMee(k, nu) {
  try {
    if (typeof pidGate === 'function' && !pidGate(k, 'kiesbaar')) return false;
  } catch (e) { console.warn('pidGate(' + k + ') mislukt in de recorder:', e); }
  try {
    var t = (typeof _pidLastUpd !== 'undefined' && _pidLastUpd) ? _pidLastUpd[k] : 0;
    if (t && nu - t > VERS_MS) return false;
  } catch (e) { console.warn('_pidLastUpd onleesbaar in de recorder:', e); }
  return true;
}
function pakPidVals() {
  var uit = {}, nu = _blkNu();
  try {
    if (typeof pidVals === 'undefined' || !pidVals) return uit;
    for (var k in pidVals) {
      if (!Object.prototype.hasOwnProperty.call(pidVals, k)) continue;
      if (!magMee(k, nu)) continue;
      var v = pidVals[k];
      if (v === undefined || v === null) continue;
      if (typeof v === 'number') { if (isFinite(v)) uit[k] = Math.round(v * 1000) / 1000; }
      else if (typeof v === 'string' || typeof v === 'boolean') uit[k] = v;
    }
  } catch(e){ console.warn('pidVals-snapshot opbouwen — anders lijkt een gedeeltelijk resultaat compleet mislukt:', e); }
  return uit;
}

function getPid(p) {
  try { if (typeof pidVals !== 'undefined' && pidVals) return pidVals[p]; } catch(e){ /* stil: pidVals kan nog niet bestaan vóór de eerste meting */ }
  return undefined;
}

/* ═══════════════════ INDEXEDDB ═══════════════════ */
/* Bewust minimaal: één store, autoIncrement, append-only. Geen indexen,
   geen migraties. Wat erin gaat is een blok regels; wat eruit komt is
   diezelfde blokken in volgorde. */

function dbOpen() {
  return new Promise(function (res, rej) {
    try {
      if (!('indexedDB' in window) || !window.indexedDB) { rej(new Error('IndexedDB niet beschikbaar')); return; }
      var rq = window.indexedDB.open(DB_NAAM, DB_VERSIE);
      rq.onupgradeneeded = function (ev) {
        try {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { autoIncrement: true });
        } catch(e){ console.warn('IndexedDB-store aanmaken (onupgradeneeded) mislukt:', e); }
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror   = function () { rej(rq.error || new Error('open mislukt')); };
      rq.onblocked = function () { rej(new Error('IndexedDB geblokkeerd')); };
    } catch (e) { rej(e); }
  });
}

async function dbKlaar() {
  if (_blkS.db) return _blkS.db;
  _blkS.db = await dbOpen();
  return _blkS.db;
}

function dbSchrijf(blok) {
  return new Promise(function (res, rej) {
    try {
      var tx = _blkS.db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).add(blok);
      tx.oncomplete = function () { res(true); };
      tx.onerror    = function () { rej(tx.error || new Error('schrijffout')); };
      tx.onabort    = function () { rej(tx.error || new Error('afgebroken')); };
    } catch (e) { rej(e); }
  });
}

function dbAlles() {
  return new Promise(function (res, rej) {
    try {
      var tx = _blkS.db.transaction(STORE, 'readonly');
      var rq = tx.objectStore(STORE).getAll();
      rq.onsuccess = function () { res(rq.result || []); };
      rq.onerror   = function () { rej(rq.error || new Error('leesfout')); };
    } catch (e) { rej(e); }
  });
}

function dbWis() {
  return new Promise(function (res, rej) {
    try {
      var tx = _blkS.db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = function () { res(true); };
      tx.onerror    = function () { rej(tx.error || new Error('wisfout')); };
    } catch (e) { rej(e); }
  });
}

/* ═══════════════════ SEGMENTDETECTIE ═══════════════════ */
/* Automatisch, want tijdens het rijden met een caravan druk je niks in.
   Volgorde is een prioriteitsladder: motor-uit wint van stil, stil wint
   van klim, klim wint van rijden. */

function bepaalSegment() {
  var t = _blkNu();
  var kmh = getPid('010D');
  var rpm = getPid('010C');
  var load = getPid('0104');

  var heeftRpm = (typeof rpm === 'number' && isFinite(rpm) && rpm > 200);
  var heeftKmh = (typeof kmh === 'number' && isFinite(kmh));

  /* motor uit */
  if (!heeftRpm) { if (!_blkS._motorUit) _blkS._motorUit = t; }
  else _blkS._motorUit = 0;
  if (_blkS._motorUit && (t - _blkS._motorUit) / 1000 >= SEG.motorUitSec) return 'motor-uit';

  /* stilstand: file of pauze langs de weg */
  if (heeftKmh && kmh <= SEG.stilKmh) { if (!_blkS._stilSinds) _blkS._stilSinds = t; }
  else _blkS._stilSinds = 0;
  if (_blkS._stilSinds && (t - _blkS._stilSinds) / 1000 >= SEG.stilMinSec) return 'stil';

  /* klim: hoge belasting die aanhoudt bij reissnelheid */
  var klimNu = (typeof load === 'number' && load >= SEG.klimLoad &&
                heeftKmh && kmh >= SEG.klimMinKmh);
  if (klimNu) { if (!_blkS._klimSinds) _blkS._klimSinds = t; }
  else _blkS._klimSinds = 0;
  if (_blkS._klimSinds && (t - _blkS._klimSinds) / 1000 >= SEG.klimMinSec) return 'klim';

  if (heeftKmh && kmh > SEG.stilKmh) return 'rijden';
  return 'onbekend';
}

/* ═══════════════════ DE TICK ═══════════════════ */

function tick() {
  if (!_blkS.actief || _blkS.gepauzeerd) return;
  if (typeof demoMode !== 'undefined' && demoMode) return;   // demo midden in een opname: die seconden niet
  try {
    var t = _blkNu();
    var seg = bepaalSegment();
    if (seg !== _blkS.seg) {
      logg('segment: ' + _blkS.seg + ' → ' + seg);
      _blkS.seg = seg;
      _blkS.segSinds = t;
    }

    var vals = pakPidVals();
    var regel = {
      t   : t,
      seg : seg,
      n   : Object.keys(vals).length,
      v   : vals
    };
    /* Geen enkele PID-waarde binnen: markeer het gat expliciet, zodat je
       in de export ziet WAAR de adapter of de bus wegviel. */
    if (regel.n === 0) regel.gat = 1;

    _blkS.buf.push(regel);
    _blkS.nRegels++;
    _blkS._laatsteTick = t;

    if (_blkS.buf.length >= BUF_MAX) flush();
    chipBij();
  } catch (e) {
    _blkS.fout = String(e && e.message || e);
  }
}

/* ═══════════════════ FLUSH ═══════════════════ */

async function flush() {
  if (!_blkS.buf.length) return;
  /* Welke auto (27-09-2026): de voertuigsleutel van de versnellingsindicator
     (het voertuig in Mijn voertuigen, of het VIN-pseudoniem — nooit de ruwe
     VIN). Zo weet "Leren uit opnames" of een opname van deze auto is. */
  var voertuig = null;
  try { voertuig = (window.PLGear && window.PLGear.sleutel) || null; } catch (e) { console.warn('bulk: voertuigsleutel onleesbaar', e); }
  var blok = {
    sessie : _blkS.sessieId,
    voertuig : voertuig,
    van    : _blkS.buf[0].t,
    tot    : _blkS.buf[_blkS.buf.length - 1].t,
    regels : _blkS.buf
  };
  _blkS.buf = [];
  try {
    await dbKlaar();
    await dbSchrijf(blok);
    _blkS.nBlokken++;
    try { _blkS.bytes += JSON.stringify(blok).length; } catch(e){ /* stil: waarde kan niet-serialiseerbaar zijn */ }
    if (_blkS.bytes > WAARSCHUW_MB * 1048576) {
      toast('Opname van alle sensoren: al ' + mb(_blkS.bytes) + ' MB opgeslagen — exporteer tussendoor');
      _blkS.bytes = 0;   // niet blijven zeuren
    }
    metaBewaar();
  } catch (e) {
    /* Wegschrijven mislukt: regels teruggeven aan de buffer, maar begrensd,
       anders vreet een kapotte DB al het geheugen op. */
    _blkS.fout = String(e && e.message || e);
    if (_blkS.buf.length < 2000) _blkS.buf = blok.regels.concat(_blkS.buf);
    logg('wegschrijven mislukt: ' + _blkS.fout, 'warn');
  }
}

/* ═══════════════════ SESSIEMETA (herstart overleven) ═══════════════════ */

function metaBewaar() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({
      id      : _blkS.sessieId,
      gestart : _blkS.gestart,
      actief  : _blkS.actief,
      pauze   : _blkS.gepauzeerd,
      regels  : _blkS.nRegels,
      blokken : _blkS.nBlokken,
      seg     : _blkS.seg
    }));
  } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
}

function metaLees() {
  try { return JSON.parse(localStorage.getItem(META_KEY) || 'null'); } catch (e) { return null; }
}

function metaWeg() {
  try { localStorage.removeItem(META_KEY); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
}

/* ═══════════════════ ZWEVENDE CHIP ═══════════════════ */
/* Zelfde baan als de wizard-chip en de totalcheck-chip: #fabLane regelt
   positie en stapeling, de chip zelf doet alleen zijn eigen uiterlijk. */

function _blkChipMaak() {
  var c = _blkEl('blkChipFab');
  if (c) return c;
  c = document.createElement('div');
  c.id = 'blkChipFab';
  c.style.cssText = 'display:none;align-items:center;gap:7px;background:var(--sur,#151b24);' +
    'border:1.5px solid var(--bd,#26303b);color:var(--tx,#e6e9ef);border-radius:22px;' +
    'padding:7px 13px;font-family:var(--f);font-size:13px;font-weight:800;' +
    'box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer;user-select:none;' +
    '-webkit-tap-highlight-color:transparent';
  c.title = 'Opname openen';
  c.onclick = function () { openDash(); };
  var lane = _blkEl('fabLane');
  if (lane) lane.appendChild(c); else document.body.appendChild(c);
  return c;
}

function chipBij() {
  var c = _blkEl('blkChipFab');
  if (!c) return;
  if (!_blkS.actief) { c.style.display = 'none'; return; }
  c.style.display = 'flex';
  var bol = _blkS.gepauzeerd ? '⏸️' : '🔴';
  var tekst = _blkS.gepauzeerd ? 'gepauzeerd' : tijdKort(_blkNu() - _blkS.gestart);
  c.innerHTML = '<span>' + bol + '</span><span>Recorder ' + tekst + '</span>' +
    '<span style="opacity:.7;font-weight:600">' + _blkS.nRegels + '</span>';
}

function chipWeg() {
  var c = _blkEl('blkChipFab');
  if (c) c.style.display = 'none';
}

/* ═══════════════════ PUBLIEKE BEDIENING ═══════════════════ */

async function start(stil) {
  // Sinds #478 voor iedereen: de opname blijft op het toestel, er gaat niets
  // naar de Worker, dus er valt niets af te schermen.
  if (_blkS.actief) { toast('Recorder loopt al'); return false; }
  if (typeof demoMode !== 'undefined' && demoMode) { toast('De recorder neemt geen demo op — verbind een echte auto'); return false; }
  try { await dbKlaar(); }
  catch (e) { toast('Opslag niet beschikbaar: ' + (e && e.message || e)); return false; }

  _blkS.actief = true;
  _blkS.gepauzeerd = false;
  // Lokale klok, niet UTC (#17). De regel die hieronder in het logboek komt
  // draagt dezelfde tijd; met toISOString() scheelde dat twee uur en leek het
  // om twee verschillende momenten te gaan. Het epoch-getal staat in
  // _blkS.gestart en in elk blok (van/tot) — dát is de tijd die telt.
  // Eén klokmoment voor allebei: twee keer lezen gaf op 09-10-2026 een id dat
  // 1 ms voor `gestart` lag, en blok 5 (#17) vergelijkt die twee exact.
  _blkS.gestart = _blkNu();
  _blkS.sessieId = 'blk-' + plStempelLokaal(_blkS.gestart);
  _blkS.buf = [];
  _blkS.nRegels = 0;
  _blkS.nBlokken = 0;
  _blkS.bytes = 0;
  _blkS.seg = 'start';
  _blkS.segSinds = _blkS.gestart;
  _blkS._stilSinds = _blkS._klimSinds = _blkS._motorUit = 0;
  _blkS.fout = '';

  _blkS.timer      = setInterval(tick, TICK_MS);
  _blkS.flushTimer = setInterval(function () { flush(); }, FLUSH_MS);
  _blkChipMaak(); chipBij();
  metaBewaar();
  logg('bulk-recorder gestart (' + _blkS.sessieId + ')', 'ok');
  if (!stil) toast('Recorder loopt — PidLane blijft gewoon bruikbaar');
  return true;
}

function pauzeer() {
  if (!_blkS.actief || _blkS.gepauzeerd) return;
  _blkS.gepauzeerd = true;
  _blkS.buf.push({ t: _blkNu(), seg: 'pauze', n: 0, v: {}, mark: 'pauze-start' });
  flush();
  metaBewaar(); chipBij(); dashBij();
  logg('gepauzeerd', 'info');
}

function hervat() {
  if (!_blkS.actief || !_blkS.gepauzeerd) return;
  _blkS.gepauzeerd = false;
  _blkS._stilSinds = _blkS._klimSinds = _blkS._motorUit = 0;   // drempels opnieuw opbouwen
  _blkS.buf.push({ t: _blkNu(), seg: 'hervat', n: 0, v: {}, mark: 'pauze-eind' });
  metaBewaar(); chipBij(); dashBij();
  logg('hervat', 'ok');
}

async function stop() {
  if (!_blkS.actief) return;
  _blkS.actief = false;
  _blkS.gepauzeerd = false;
  if (_blkS.timer)      { clearInterval(_blkS.timer);      _blkS.timer = null; }
  if (_blkS.flushTimer) { clearInterval(_blkS.flushTimer); _blkS.flushTimer = null; }
  await flush();
  metaWeg();
  chipWeg(); dashBij();
  logg('gestopt — ' + _blkS.nRegels + ' regels in ' + _blkS.nBlokken + ' blokken', 'ok');
  toast('Recorder gestopt. Vergeet niet te exporteren.');
}

/* Handmatige markering — één knop, alleen te gebruiken als je stilstaat. */
function markeer(tekst) {
  if (!_blkS.actief) return;
  _blkS.buf.push({ t: _blkNu(), seg: _blkS.seg, n: 0, v: {}, mark: String(tekst || 'markering').slice(0, 60) });
  toast('Markering gezet');
  dashBij();
}

/* ═══════════════════ EXPORT ═══════════════════ */
/* NDJSON: één regel JSON per meting. Groeit lineair, is met elke tekst-
   editor te openen, en een half kapot bestand blijft voor 99% leesbaar —
   in tegenstelling tot één grote JSON-array. */

async function exporteer() {
  try {
    await flush();
    await dbKlaar();
    var blokken = await dbAlles();
    if (!blokken.length) { toast('Niets om te exporteren'); return; }

    var uit = [];
    uit.push(JSON.stringify({
      type   : 'pidlane-bulk',
      schema : 1,
      app    : (typeof APP_VERSION !== 'undefined') ? String(APP_VERSION) : '?',
      export : new Date().toISOString(),
      veh    : (typeof vehicleInfo !== 'undefined' && vehicleInfo) ? {
                 merk: vehicleInfo.merk || '', model: vehicleInfo.model || '',
                 jaar: vehicleInfo.year || '', vin: vehicleInfo.vin || '',
                 brandstof: vehicleInfo.brandstof || ''
               } : {}
    }));
    blokken.sort(function (a, b) { return (a.van || 0) - (b.van || 0); });
    for (var i = 0; i < blokken.length; i++) {
      var r = blokken[i].regels || [];
      for (var j = 0; j < r.length; j++) {
        r[j].s = blokken[i].sessie;
        uit.push(JSON.stringify(r[j]));
      }
    }
    var body = uit.join('\n');
    // Ook hier de lokale dag (#17): met toISOString() krijgt een export om
    // half één 's nachts de datum van gisteren mee.
    var naam = 'pidlane-bulk-' + plDatumLokaal() + '.ndjson';
    bewaarBestand(naam, body);
    toast('Geëxporteerd: ' + uit.length + ' regels (' + mb(body.length) + ' MB)');
  } catch (e) {
    toast('Export mislukt: ' + (e && e.message || e));
  }
}

function bewaarBestand(naam, body) {
  try { if (typeof download === 'function') { download(naam, body); return; } } catch(e){ console.warn('download mislukt:', e); }
  try {
    var b = new Blob([body], { type: 'application/x-ndjson' });
    var u = URL.createObjectURL(b);
    var a = document.createElement('a');
    a.href = u; a.download = naam;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  } catch(e){ /* stil: element kan al weg zijn */ }
}

async function wisAlles() {
  if (_blkS.actief) { toast('Stop eerst de recorder'); return; }
  if (!confirm('Alle opgenomen bulk-data wissen? Dit kan niet terug.')) return;
  try {
    await dbKlaar();
    await dbWis();
    _blkS.nRegels = 0; _blkS.nBlokken = 0; _blkS.bytes = 0;
    metaWeg(); dashBij();
    toast('Bulk-opslag gewist');
  } catch (e) { toast('Wissen mislukt'); }
}

/* ═══════════════════ DASHBOARD ═══════════════════ */

function openDash() {
  var o = _blkEl('blkOverlay');
  if (!o) { o = bouwDash(); }
  o.style.display = 'flex';
  dashBij();
}

function sluitDash() {
  var o = _blkEl('blkOverlay');
  if (o) o.style.display = 'none';
  if (_blkS.actief) { _blkChipMaak(); chipBij(); }
}

function bouwDash() {
  var o = document.createElement('div');
  o.id = 'blkOverlay';
  PLCheck.ov(o).classList.add('plc-boven');
  o.style.display = 'none';
  o.innerHTML = PLCheck.pagina(PLCheck.kop({ ic: 'opname', titel: 'Alle sensoren opnemen',
      tekst: 'Passieve logger op 1 Hz. Raakt de OBD-bus niet aan — caravan-tracker en de rest van PidLane blijven gewoon werken.' }) +
      '<button type="button" id="blkStart" class="fc-k hoofd"></button>' +
      '<div class="fc-blok"><div id="blkStat"></div></div>' +
      '<div class="fc-knoppen"><button type="button" id="blkPauze" class="fc-k"></button>' +
        '<button type="button" id="blkMark" class="fc-k">Markeer moment</button>' +
        '<button type="button" id="blkExp" class="fc-k">Exporteer</button></div>' +
      // De analyse opent sinds 26-09-2026 alleen nog hier: een opname bekijk
      // je vanuit de recorder die hem maakte, niet via een losse kaart.
      '<button type="button" id="blkAna" class="fc-k">Analyse van de opname</button>' +
      '<button type="button" id="blkWis" class="fc-k gevaar">Opslag wissen</button>' +
      '<div class="fc-uitleg">Voor de PID-sweep, CALID/CVN en readiness: gebruik <b>Full function test</b> bij stilstand, ' +
        'bijvoorbeeld bij elke tankstop. Die claimt wél het busslot.</div>');
  o.querySelector('.fc-ring').id = 'blkRing';
  o.querySelector('.fc-kop').insertAdjacentHTML('beforeend', '<button type="button" class="fc-x" id="blkX" aria-label="Sluiten">' + PLCheck.ic('kruis') + '</button>');
  document.body.appendChild(o);

  _blkEl('blkX').onclick     = sluitDash;
  _blkEl('blkStart').onclick = function () { if (_blkS.actief) stop(); else start(); };
  _blkEl('blkPauze').onclick = function () { if (_blkS.gepauzeerd) hervat(); else pauzeer(); };
  _blkEl('blkMark').onclick  = function () { markeer('handmatig'); };
  _blkEl('blkExp').onclick   = function () { exporteer(); };
  _blkEl('blkAna').onclick   = function () {
    try {
      if (typeof window.openBulkAnalyse !== 'function') { toast('De analyse van de opname is niet geladen'); return; }
      sluitDash(); window.openBulkAnalyse();
    } catch (e) { console.warn('bulk-analyse openen mislukt:', e); toast('Analyse van de opname openen mislukt'); }
  };
  _blkEl('blkWis').onclick   = function () { wisAlles(); };
  return o;
}

function dashBij() {
  var st = _blkEl('blkStat');
  // Rood = er wordt opgenomen, zoals op elke recorder.
  PLCheck.zetRing('blkRing', { ic: 'opname', soort: _blkS.actief ? (_blkS.gepauzeerd ? 'oranje' : 'rood') : '' });
  if (st) {
    var duur = _blkS.actief ? tijdKort(_blkNu() - _blkS.gestart) : '—';
    st.innerHTML =
      '<div><b>Status</b> · ' + (_blkS.actief ? (_blkS.gepauzeerd ? 'gepauzeerd' : 'opnemen') : 'gestopt') + '</div>' +
      '<div><b>Looptijd</b> · ' + duur + '</div>' +
      '<div><b>Segment</b> · ' + _blkS.seg + '</div>' +
      '<div><b>Regels</b> · ' + _blkS.nRegels + ' &nbsp;<span class="fc-nvt">(' + _blkS.nBlokken + ' blokken, buffer ' + _blkS.buf.length + ')</span></div>' +
      (_blkS.fout ? '<div class="fc-let"><b>Laatste fout</b> · ' + _blkS.fout + '</div>' : '');
  }
  var b1 = _blkEl('blkStart'); if (b1) b1.textContent = _blkS.actief ? 'Stop opname' : 'Start opname';
  var b2 = _blkEl('blkPauze');
  if (b2) {
    b2.textContent = _blkS.gepauzeerd ? 'Hervat' : 'Pauzeer';
    b2.disabled = !_blkS.actief;
  }
}

/* Elke seconde de chip en (indien open) het dashboard bijwerken. Los van
   de meet-tick, zodat een trage DOM de meting nooit ophoudt. Alleen zolang
   de app in beeld is (#691): de opname zelf loopt in de meet-tick door. */
(function () {
  var tik = function () {
    try {
      if (_blkS.actief) chipBij();
      var o = _blkEl('blkOverlay');
      if (o && o.style.display !== 'none') dashBij();
    } catch(e){ console.warn('dashBij mislukt:', e); }
  };
  if (typeof window !== 'undefined' && window.PLRust) PLRust.elke(1000, tik, 'bulkdashboard'); else setInterval(tik, 1000);
})();

/* ═══════════════════ HERSTART OVERLEVEN ═══════════════════ */
/* Telefoon in een hete auto, browser die de tab weggooit: dan is de
   sessie in localStorage het enige wat we nog hebben. De al weggeschreven
   blokken staan veilig in IndexedDB; we openen simpelweg een NIEUWE
   sessie-id en gaan door. Bij export staan ze netjes op tijd gesorteerd
   achter elkaar. */

function herstelPoging() {
  try {
    if (_blkS.actief) return;              // handmatig gestart binnen de 3 s: niks doen
    var m = metaLees();
    if (!m || !m.actief) return;
    var mins = Math.round((_blkNu() - (m.gestart || _blkNu())) / 60000);
    toast('De opname liep nog (' + mins + ' min) — hervat');
    logg('sessie hervat na herstart', 'warn');
    start(true);
  } catch(e){ console.warn('start mislukt:', e); }
}

try {
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', function () { setTimeout(herstelPoging, 3000); });
  else setTimeout(herstelPoging, 3000);
} catch(e){ /* stil: element bestaat niet of DOM is nog niet klaar */ }

/* Laatste kans om de buffer te redden als de pagina weggaat. */
try {
  window.addEventListener('pagehide', function () { try { if (_blkS.actief) { metaBewaar(); flush(); } } catch(e){ console.warn('flush mislukt:', e); } });
  document.addEventListener('visibilitychange', function () {
    try { if (document.visibilityState === 'hidden' && _blkS.actief) flush(); } catch(e){ console.warn('flush mislukt:', e); }
  });
} catch(e){ /* stil: element bestaat niet of DOM is nog niet klaar */ }

/* ═══════════════════ EXPORT NAAR GLOBALE SCOPE ═══════════════════ */

window.PLBulk = {
  start    : start,
  stop     : stop,
  pauzeer  : pauzeer,
  hervat   : hervat,
  markeer  : markeer,
  exporteer: exporteer,
  // LEZEN — nodig voor het analysevenster (pidlane-bulkvenster.js). Zonder
  // dit luik kon je de opname alleen als bestand naar buiten krijgen: de app
  // schreef tien uur data weg en kon er zelf niets over zeggen. Een tweede
  // IndexedDB-opener naast deze module zou twee waarheden over hetzelfde
  // bestand maken, dus het gaat hierlangs. Eerst flushen, anders mist de
  // analyse precies de laatste minuut — de minuut waar je meestal naar zoekt.
  lees     : async function () {
    try { await flush(); } catch (e) { console.warn('flush voor lezen mislukt:', e); }
    await dbKlaar();
    return await dbAlles();
  },
  wis      : async function () { await dbKlaar(); return await dbWis(); },
  open     : openDash,
  sluit    : sluitDash,
  _pakPidVals: pakPidVals, VERS_MS: VERS_MS,
  status   : function () {
    // `gestart` is epoch-ms en dus de tijd die telt (PIDLANE-CONTRACT.md §6);
    // `sessie` draagt dezelfde tijd als etiket, in de lokale klok. Blok 5 legt
    // die twee naast elkaar — zonder het epoch-getal erbij valt er niets te
    // vergelijken dan de klok van dit moment, en die is uren later (#17).
    return { actief: _blkS.actief, gepauzeerd: _blkS.gepauzeerd, regels: _blkS.nRegels,
             blokken: _blkS.nBlokken, segment: _blkS.seg, sessie: _blkS.sessieId,
             gestart: _blkS.gestart, fout: _blkS.fout };
  }
};

/* Losse globale voor de kebab-regel in index.html (inline on*-handler). */
window.openBulkRecorder = openDash;

})();
