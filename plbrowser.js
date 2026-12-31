// ══════════════════════════════════════════════════════════════════
// plbrowser.js — start de ECHTE app in een echte browser, zonder auto
// ──────────────────────────────────────────────────────────────────
// WAAROM DIT BESTAAT
//
// Op 02-09-2026 stonden er 22 issues open. Vijftien daarvan hadden geen
// auto nodig — ze hadden een DRAAIENDE APP nodig, en die was er alleen
// tijdens een rit. Daardoor ging alles op één hoop: een tekstlabel dat te
// kort werd afgekapt (#95) wachtte net zo lang op een rit als een vraag
// die echt een motor nodig heeft (#20).
//
// De reden dat het zo gegroeid is staat in test-schermranden.js:
//
//   "Playwright kan dit gedrag meten [...] Voor de rest lukt dat hier niet
//    zonder de hele app-boot na te bouwen: openTestrun() weigert zonder
//    isAdmin(), en dat hangt aan een ingelogde sessie die een kale
//    testomgeving niet heeft."
//
// Die conclusie klopte niet, en dat is op 03-09-2026 nagemeten. De app-boot
// hoeft niet nagebouwd te worden — hij kan gewoon DRAAIEN. Alle 57 modules
// laden, alle kernobjecten leven, 146 PIDs staan in de tabel, nul fouten.
// Wat de boot tegenhield was één regel in de <head>: de stylesheet van
// Google Fonts. Een <script> wacht op openstaande CSS, en die CSS kwam in
// een testomgeving zonder internet nooit. Blokkeer extern verkeer en de
// app start in ongeveer vijftien seconden.
//
// WAT DIT WEL EN NIET IS
//
// Wel: de echte index.html, de echte modules, de echte functies, in de
// echte JS-engine. Een proef roept `validateAndSmooth()` aan zoals de app
// hem aanroept — niet een uit de bron geknipte kopie.
//
// Niet: een auto. Er zit geen ECU achter. De adapter is een tabel met
// antwoorden (zie nepAdapter hieronder), en die antwoorden komen bij
// voorkeur uit een ECHT testrunverslag — daar staat elke TX met zijn RX in.
// Wat een echte bus doet onder belasting blijft een vraag voor een rit.
//
// GEEN AFHANKELIJKHEDEN. Geen npm, geen Playwright, geen buildstap. Node
// praat rechtstreeks met Chromium over het debugprotocol; node 22 heeft
// daar een ingebouwde WebSocket voor. Dat is een harde keuze: dit project
// draait op Termux naast een baan, en een testgereedschap dat zelf
// onderhoud vraagt wordt niet gedraaid.
//
// Draaien:  bash plbrowser.sh .
// ══════════════════════════════════════════════════════════════════
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

/* STOPPEN BIJ DE EERSTE FOUT (10-11-2026). Voor de tegenproef: daar is een
   mutatie gevangen zodra één toets rood wordt, en de rest van de proef is
   alleen nog wachttijd. Gemeten: opstarten kost 3,2 s, de proef zelf 6–17 s,
   en 221 van de 2037 mutaties draaien een browserproef. plmutate.sh zet
   PL_STOP_BIJ_FOUT=1; een gewone run (plbrowser.sh, CI) ziet hier niets van.
   Alleen een toetsregel ("  FOUT naam") telt, niet een samenvatting "FOUT:". */
const _chromes = new Set(), _profielen = new Set();
let _stopt = false;
function allesWeg(code) {
  return Promise.all([..._chromes].map(c => chromeWeg(c))).then(() => {
    _profielen.forEach(p => { try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) { console.error('plbrowser: profielmap blijft staan —', e.message); } });
    process.exit(code);
  });
}
/* GEEN BROWSER BLIJFT ACHTER, HOE DE PROEF OOK EINDIGT (31-12-2026, #835).
   Een rode proef eindigt meestal met process.exit() zonder stop(), en dan
   draaide zijn Chromium gewoon door. In de tegenproef worden ze bijna allemaal
   rood: GitHub ruimde na één deel 52 processen op, en precies in zulke delen
   kreeg bproef-rontgen.js geen beeld meer. */
process.on('exit', () => _chromes.forEach(hardWeg));
['SIGTERM', 'SIGINT'].forEach((s, i) => process.once(s, () => { _stopt = true; allesWeg(i ? 130 : 143); }));
if (process.env.PL_STOP_BIJ_FOUT === '1') {
  const schrijf = process.stdout.write.bind(process.stdout);
  process.stdout.write = function (chunk, ...rest) {
    const r = schrijf(chunk, ...rest);
    if (!_stopt && /^\s+FOUT\s/m.test(String(chunk))) {
      _stopt = true;
      // SIGTERM en wachten, niet meteen SIGKILL: na een KILL op het hoofdproces bleven
      // de zygote-kinderen van Chromium als wees doorlopen (nagemeten).
      allesWeg(1);
    }
    return r;
  };
}

/* EEN STILLE CHROMIUM HOUDT DE PROEF NIET VAST (31-12-2026). Op PR #834 stond
   een deel van de tegenproef 14 minuten stil op één proef: er kwam geen
   antwoord meer en cmd() wachtte zonder grens, tot GitHub na 20 minuten alles
   afbrak. Nu heeft elke opdracht een grens, en een gecrashte pagina of een weggevallen
   verbinding telt meteen. De hele proef stopt dan met exit 75: dat is geen
   rode toets maar "niet gemeten", en plmutate.sh doet hem één keer over.
   Een hele proef duurt hooguit anderhalve minuut, dus 2 minuten voor één
   opdracht is ruim. */
const STIL_EXIT = 75, STIL_MS = 120000;
function protocol(sock, maxMs, bijStil) {
  let volgnr = 0, klaar = false;
  const wacht = new Map();
  const stil = (waarom) => {
    if (klaar) return;
    klaar = true;
    wacht.forEach(w => clearTimeout(w.klok)); wacht.clear();
    bijStil(waarom);
  };
  sock.addEventListener('close', () => stil('de verbinding met Chromium viel weg'));
  return {
    nummer: () => ++volgnr,
    dicht: () => { klaar = true; wacht.forEach(w => clearTimeout(w.klok)); wacht.clear(); },
    // Waar als dit bericht hier is afgehandeld.
    bericht(m) {
      if (m.method === 'Inspector.targetCrashed') { stil('de pagina is gecrasht'); return true; }
      const w = m.id && wacht.get(m.id);
      if (!w) return false;
      clearTimeout(w.klok); wacht.delete(m.id); w.klaar(m);
      return true;
    },
    stuur: (method, params, sessie) => new Promise(r => {
      const n = ++volgnr;
      wacht.set(n, { klaar: r, klok: setTimeout(() => stil('geen antwoord op ' + method + ' binnen ' + (maxMs / 1000) + ' s'), maxMs) });
      const bericht = { id: n, method, params: params || {} };
      if (sessie) bericht.sessionId = sessie;
      sock.send(JSON.stringify(bericht));
    })
  };
}

/* Hard, met al zijn kinderen: Chromium draait in zijn eigen procesgroep. */
function hardWeg(ch) {
  try { process.kill(-ch.pid, 'SIGKILL'); }
  catch (e) { if (e.code !== 'ESRCH') console.error('plbrowser: procesgroep niet gestopt —', e.message); ch.kill('SIGKILL'); }
}

/* Chromium weg, ook als hij SIGTERM negeert: eerst netjes, na 3 s hard. Bleef
   hij leven, dan hield zijn open verbinding ook de server van de proef vast. */
function chromeWeg(ch, geduldMs) {
  if (ch.exitCode !== null || ch.signalCode !== null) return Promise.resolve();
  return new Promise(ok => {
    const hard = setTimeout(() => { hardWeg(ch); setTimeout(ok, 1000); }, geduldMs || 3000);
    ch.once('exit', () => { clearTimeout(hard); hardWeg(ch); ok(); });   // ook wat hij aan kinderen achterliet
    ch.kill();
  });
}

// Waar Chromium kan staan. De eerste die bestaat wint. Staat er geen,
// dan meldt startApp() dat met zoveel woorden — hij doet niet alsof.
// Het Playwright-pad draagt een versienummer (chromium-1194, -1243, …) dat
// met elke image verschuift; een vast nummer vond op 23-10-2026 niets meer
// terwijl chromium-1243 er gewoon stond. Daarom: zoeken, nieuwste eerst.
function playwrightPaden(basis) {
  let mappen = [];
  try { mappen = fs.readdirSync(basis); }
  catch (e) { if (e.code !== 'ENOENT') console.warn('plbrowser: kon ' + basis + ' niet lezen — ' + e.message); return []; }
  const nr = (m) => Number((/^chromium-(\d+)$/.exec(m) || [])[1]);
  return mappen.filter((m) => nr(m) > 0).sort((x, y) => nr(y) - nr(x))
    .flatMap((m) => [path.join(basis, m, 'chrome-linux64', 'chrome'), path.join(basis, m, 'chrome-linux', 'chrome')]);
}

function chroomPaden() {
  const basis = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  return [
    process.env.PL_CHROME,
    path.join(basis, 'chromium'),
    ...playwrightPaden(basis),
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
}

function vindChromium() {
  for (const p of chroomPaden()) {
    try { if (fs.existsSync(p) && fs.statSync(p).isFile()) return p; }
    catch (e) { console.warn('plbrowser: kon ' + p + ' niet nakijken — ' + e.message); }
  }
  return null;
}

const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
               '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png',
               '.woff2':'font/woff2',
               '.webmanifest':'application/manifest+json' };

// Extern verkeer gaat er in een proef NIET uit. Twee redenen, en de tweede
// is de belangrijkste: (1) zonder internet hangt de boot op de font-CSS,
// (2) een proef die het net op kan is niet herhaalbaar — dan meet je de
// dag, niet de code.
const GEBLOKKEERD = ['*fonts.googleapis.com*', '*fonts.gstatic.com*',
                     '*workers.dev*', '*anthropic.com*', '*airtable.com*',
                     '*google-analytics.com*'];

/* ── DE LETTERS ─────────────────────────────────────────────────────
   Google Fonts blijft dicht, maar de letters zelf komen uit letters/ (26-12-2026).
   Zonder dat viel elke machine terug op zijn eigen systeemletter: hier smal,
   op de runner van GitHub breed. Een kop paste dan hier wel en daar niet, en
   geen van beide was wat de telefoon toont. */
const LETTERS = [
  ['Figtree', '300 700', 'figtree.woff2'],
  ['DM Sans', '300 700', 'dmsans.woff2'],
  ['DM Mono', '400', 'dmmono-400.woff2'],
  ['DM Mono', '500', 'dmmono-500.woff2']
];
const LETTERPAD = '/__letters/';
function lettersCode() {
  return `(function(){ window._plLetters = Promise.all(${JSON.stringify(LETTERS)}.map(function(l){
    var f = new FontFace(l[0], 'url(' + location.origin + '${LETTERPAD}' + l[2] + ')', { weight: l[1] });
    document.fonts.add(f);
    return f.load().then(function(){ return ''; }, function(e){ return l[2] + ': ' + e.message; });
  })).then(function(u){ return u.filter(Boolean).join(', '); }); })();`;
}

/* ── DE NEP-ADAPTER ────────────────────────────────────────────────
   Vervangt _sendBTOnce(): het laagste punt in pidlane-bt.js waar één
   commando één antwoord krijgt. BEWUST daar en niet hoger: alles erboven
   — sendBT met zijn herhaalgedrag, sendCmd met PLBus.note() en
   trackBtQuality() — blijft dan de echte code en wordt dus meegetoetst.

   `tabel` is {commando: antwoord}. Een commando dat er niet in staat
   krijgt 'NO DATA', want dat is wat een ECU doet met een PID die hij niet
   kent — niet een lege string, want dat betekent iets anders (dode
   socket) en dan zou de proef het verkeerde geval nabouwen. */
function nepAdapterCode(tabel, vertraagMs) {
  return `(function(){
    const T = ${JSON.stringify(tabel)};
    window._plNepLog = [];
    window._sendBTOnce = async function(cmd){
      const c = String(cmd||'').toUpperCase();
      window._plNepLog.push(c);
      ${vertraagMs ? `await new Promise(r=>setTimeout(r,${vertraagMs}));` : ''}
      if (Object.prototype.hasOwnProperty.call(T, c)) return T[c];
      // '010C1' → '010C', en sinds #302 ook '010C0D2' → '010C0D': een oneven
      // aantal hextekens betekent één antwoordcijfer achteraan.
      const kaal = (/^[0-9A-F]+$/.test(c) && c.length % 2 === 1) ? c.slice(0, -1) : c;
      if (Object.prototype.hasOwnProperty.call(T, kaal)) return T[kaal];
      return 'NO DATA';
    };
    window.connected = true;
    window.demoMode  = false;
    return window._sendBTOnce.length >= 0;
  })()`;
}

/* ── STARTEN ───────────────────────────────────────────────────────
   Geeft een handvat terug met ev() om iets in de app te vragen, plus de
   verzamelde fouten en dialogen. Alles wat misgaat wordt gemeld; er zit
   geen stille catch in dit bestand. */
async function startApp(opties) {
  const o = opties || {};
  const root = path.resolve(o.root || 'public');
  // Welke pagina er gestart wordt. Standaard de app zelf; de adminpagina
  // staat buiten public/ en heeft dus een eigen wortel én een eigen pad.
  // Zonder deze twee knoppen zou een proef op admin/beheer.html de hele boot
  // moeten namaken — precies de redenering die dit harnas moest vervangen.
  const pagina = o.pagina || '/index.html';
  const chrome = vindChromium();
  if (!chrome) {
    const e = new Error('GEEN_CHROMIUM');
    e.uitleg = 'Geen Chromium gevonden. Gezocht in: ' + chroomPaden().join(', ') +
               '\nZet PL_CHROME naar het pad, of sla de browserproeven over.';
    throw e;
  }

  const verzoeken = [], gemist = [];
  const srv = http.createServer((rq, rs) => {
    let p = decodeURIComponent(rq.url.split('?')[0]);
    if (p === '/') p = pagina;
    const letter = p.startsWith(LETTERPAD);
    if (!letter) verzoeken.push(p);
    fs.readFile(letter ? path.join(__dirname, 'letters', path.basename(p)) : path.join(root, p), (err, data) => {
      if (err) { gemist.push(p); rs.writeHead(404); rs.end('niet gevonden'); return; }
      rs.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      rs.end(data);
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const appUrl = 'http://127.0.0.1:' + srv.address().port + pagina;

  if (_stopt) return new Promise(() => {});   // de proef stopt al: geen browser meer erbij
  const profiel = fs.mkdtempSync(path.join(require('os').tmpdir(), 'plbrowser-'));
  _profielen.add(profiel);
  const ch = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu',
    // Een nieuwe Chrome geeft zonder deze vlag geen WebGL op een machine zonder videokaart (GitHub).
    ...(opties && opties.gl ? ['--enable-unsafe-swiftshader'] : []),
    '--disable-dev-shm-usage', '--remote-debugging-port=0',
    '--user-data-dir=' + profiel, '--window-size=412,915', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'], detached: true });
  _chromes.add(ch); ch.once('exit', () => _chromes.delete(ch));

  let wsUrl = null, stderr = '';
  ch.stderr.on('data', d => {
    stderr += d;
    const m = /ws:\/\/[^\s]+/.exec(stderr);
    if (m && !wsUrl) wsUrl = m[0];
  });

  // WAAROM 90 SECONDEN EN NIET 30 — gemeten op de CI-runner van 03-09-2026.
  //
  // In die run brak de EERSTE browserproef af op precies 30 s, terwijl de vier
  // proeven daarna in de ZELFDE job elk in ongeveer 3 s startten, op dezelfde
  // Chromium. Het is dus geen kapotte browser en geen ontbrekende poort: het is
  // een koude start. De eerste keer betaalt de runner voor het inlezen van het
  // binaire bestand en zijn bibliotheken en voor het aanmaken van het profiel;
  // daarna staat dat in de paginacache van de kernel en is het weg.
  //
  // Dat maakt dit een grens die per definitie alleen de eerste proef raakt, en
  // die dus willekeurig lijkt: op een warme runner haalt hij het wél. "Flake"
  // is hier geen oorzaak maar een naam voor niet gekeken hebben.
  //
  // Ophogen kost niets als het goed gaat: de lus stopt zodra de ws-regel er is,
  // dus een warme start blijft ~3 s. De enige prijs is dat een Chromium die
  // écht niet kan starten er langer over doet om dat te melden, en dat is de
  // goedkopere kant om fout te zitten dan een reeks die om de zoveel run rood
  // staat zonder dat er iets stuk is.
  const WACHT_START_MS = 90000;
  const TIK = 250;
  for (let i = 0; i < WACHT_START_MS / TIK && !wsUrl; i++) await new Promise(r => setTimeout(r, TIK));

  if (!wsUrl) {
    // SIGTERM en, als dat niet aankomt, SIGKILL. Een Chromium die nog aan het
    // opstarten is pakt het eerste signaal niet altijd op: in de run van
    // 03-09 meldde de runner na afloop "Terminate orphan process: chrome" voor
    // precies deze mislukte start. Dat proces liep dus nog dóór tijdens de vier
    // proeven erna en vocht daar om dezelfde processor — een mislukte eerste
    // proef maakte de rest van de reeks zo trager dan nodig.
    ch.kill();
    setTimeout(() => { try { ch.kill('SIGKILL'); } catch (e) {
      console.warn('plbrowser: Chromium liet zich niet afsluiten na een mislukte start —', e.message);
    } }, 2000).unref();
    srv.close();

    // De dbus-regels hieronder zijn op een headless runner normaal en zeggen
    // niets over de oorzaak. Dat er expliciet bij, want ze staan bovenaan de
    // melding en sturen je anders een uur de verkeerde kant op.
    throw new Error('Chromium gaf geen debugpoort binnen ' + (WACHT_START_MS / 1000) + ' s.\n' +
      'Meldingen hieronder; "Failed to connect to the bus" is normaal zonder desktop\n' +
      'en is niet de oorzaak.\n' + stderr.slice(0, 800));
  }

  const sock = new WebSocket(wsUrl);
  const P = protocol(sock, o.maxMs || STIL_MS, waarom => {
    if (_stopt) return;
    _stopt = true;
    // Eén laatste vraag: antwoordt de pagina zelf nog, en waar was de proef?
    // Zonder dit zei het log op 31-12-2026 alleen dát hij stilstond.
    const n = P.nummer();
    const laatste = new Promise(r => {
      setTimeout(() => r('de pagina antwoordt ook niet meer'), 4000);
      sock.addEventListener('message', e => {
        const m = JSON.parse(e.data);
        if (m.id === n) r('de pagina antwoordt nog, bij: ' + (m.result && m.result.result && m.result.result.value));
      });
    });
    if (sock.readyState === 1) sock.send(JSON.stringify({ id: n, sessionId: sessieId, method: 'Runtime.evaluate', params: { expression: 'String(window.__stap || "onbekende stap")' } }));
    laatste.then(waar => {
      console.error('plbrowser: Chromium viel stil — ' + waarom + '; ' + waar + '. Niet gemeten; dit zegt niets over de app.');
      return allesWeg(STIL_EXIT);
    });
  });
  const fouten = [], dialogen = [];
  let geladen = false, sessieId = null;
  // De beeldstroom (screencast, 15-11-2026): voor opnames in marketing/. Elk
  // getekend beeld komt als JPEG binnen, met zijn eigen tijdstempel.
  const stroom = { map: null, n: 0, ms: [] };

  sock.addEventListener('message', ev => {
    let m;
    try { m = JSON.parse(ev.data); }
    catch (e) { console.warn('plbrowser: onleesbaar bericht van Chromium — ' + e.message); return; }
    if (P.bericht(m)) return;
    if (m.method === 'Page.screencastFrame') {
      const p = m.params;
      const ack = { id: P.nummer(), method: 'Page.screencastFrameAck', params: { sessionId: p.sessionId } };
      if (sessieId) ack.sessionId = sessieId;
      sock.send(JSON.stringify(ack));
      if (stroom.map) {
        fs.writeFileSync(path.join(stroom.map, String(stroom.n++).padStart(4, '0') + '.jpg'), Buffer.from(p.data, 'base64'));
        stroom.ms.push(p.metadata.timestamp * 1000);
      }
      return;
    }
    if (m.method === 'Page.loadEventFired') geladen = true;
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      fouten.push(((d.exception && d.exception.description) || d.text || '').split('\n')[0]);
    }
    if (m.method === 'Page.javascriptDialogOpening') {
      // Wegklikken, maar wél melden: een alert() tijdens de boot is zelf een
      // bevinding. Stil accepteren zou precies het soort fout verbergen dat
      // deze harnas moet vinden.
      dialogen.push(m.params.type + ': ' + String(m.params.message).slice(0, 120));
      sock.send(JSON.stringify({ id: P.nummer(), method: 'Page.handleJavaScriptDialog',
                                 params: { accept: true }, sessionId: sessieId }));
    }
  });
  await new Promise(r => sock.addEventListener('open', r));

  // sessionId pas meesturen zodra we ergens aan gehecht zijn. Een expliciete
  // `sessionId: null` is voor het debugprotocol geen "laat maar weg" maar een
  // ongeldige sessie, en dan komt er een foutantwoord zonder result terug.
  const cmd = (method, params) => P.stuur(method, params, sessieId);

  // Elk antwoord nakijken in plaats van blind .result te lezen: een fout van
  // het debugprotocol komt terug als {error:{message}}, en die melding is het
  // enige wat vertelt wat er mis is.
  function uit(antwoord, wat) {
    if (!antwoord || !antwoord.result) {
      const m = antwoord && antwoord.error ? antwoord.error.message : 'geen antwoord';
      throw new Error('Chromium weigerde ' + wat + ': ' + m);
    }
    return antwoord.result;
  }
  const doel = uit(await cmd('Target.createTarget', { url: 'about:blank' }), 'Target.createTarget');
  const gehecht = uit(await cmd('Target.attachToTarget',
                                { targetId: doel.targetId, flatten: true }), 'Target.attachToTarget');
  sessieId = gehecht.sessionId;

  await cmd('Page.enable');
  await cmd('Runtime.enable');
  await cmd('Inspector.enable');   // meldt een gecrashte pagina
  await cmd('Network.enable');
  /* De vensterbreedte instellen via het debugprotocol en niet via
     --window-size. Nagemeten op 03-09-2026: met alleen die vlag rapporteerde
     window.innerWidth 500 in plaats van 412, en dat is precies het soort stille
     fout waar dit harnas voor bestaat — een proef die een tekstlabel opmeet zou
     dan de verkeerde telefoon meten en te ruim concluderen.
     412x915 is een gangbare telefoon; deviceScaleFactor 2 en mobile:true zorgen
     dat media queries en rem-maten zich ook als telefoon gedragen. */
  await cmd('Emulation.setDeviceMetricsOverride',
            { width: o.breedte || 412, height: o.hoogte || 915,
              deviceScaleFactor: 2, mobile: true });
  await cmd('Network.setBlockedURLs', { urls: GEBLOKKEERD });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: lettersCode() });
  // o.vooraf: een script dat vóór de eerste module draait (08-11-2026, #691).
  // bproef-rust.js telt er élke setInterval van de boot mee, ook de timers
  // die een module bij het laden zet en die een ev() achteraf niet meer ziet.
  if (o.vooraf) await cmd('Page.addScriptToEvaluateOnNewDocument', { source: String(o.vooraf) });
  await cmd('Page.navigate', { url: appUrl });

  const tot = o.wachtMs || 30000;
  for (let i = 0; i < tot / 250 && !geladen; i++) await new Promise(r => setTimeout(r, 250));
  if (!geladen) {
    ch.kill(); srv.close();
    throw new Error('De app gaf binnen ' + (tot / 1000) + ' s geen load-event. ' +
      'Opgehaald: ' + verzoeken.length + ' bestanden, gemist: ' + JSON.stringify(gemist));
  }
  // De modules hangen onderaan de body en draaien hun eigen opstart nog even
  // door na het load-event (PLRit.start(), bedradingscontrole, thema).
  await new Promise(r => setTimeout(r, o.rustMs || 2000));

  async function ev(expressie) {
    const r = await cmd('Runtime.evaluate',
      { expression: expressie, returnByValue: true, awaitPromise: true });
    const res = r.result || {};
    if (res.exceptionDetails) {
      const d = res.exceptionDetails;
      throw new Error('fout in de app: ' +
        ((d.exception && d.exception.description) || d.text || 'onbekend').split('\n')[0]);
    }
    return res.result ? res.result.value : undefined;
  }
  const letterfout = await ev('window._plLetters');
  if (letterfout !== '') {
    ch.kill(); srv.close();
    throw new Error('De letters uit letters/ laden niet (' + letterfout + '): dan meet elke machine iets anders.');
  }

  // De testrun laadt sinds 15-11-2026 pas bij
  // gebruik of voor de beheerder (#690, pidlane-testrunlader.js). De proeven
  // draaien als de beheerder: die heeft ze er na de login vanzelf. Wie de
  // klantkant wil zien (bproef-testrunlader.js) zet o.zonderTestrun.
  if (!o.zonderTestrun) {
    try { await ev("window.PLTestrunLader ? PLTestrunLader.laad('proef').then(function(){ return true; }) : true"); }
    catch (e) { ch.kill(); srv.close(); throw new Error('De testrun laadt niet na de boot: ' + e.message); }
  }

  return {
    ev,
    cdp: cmd,   // echte muis- en toetsgebeurtenissen (bproef-muis.js)
    fouten, dialogen, verzoeken, gemist,
    // De nep-adapter aanzetten. Geeft terug hoeveel commando's er in de
    // tabel staan, zodat een proef kan controleren dat hij echt aan staat.
    async nepAdapter(tabel, vertraagMs) {
      await ev(nepAdapterCode(tabel || {}, vertraagMs || 0));
      return Object.keys(tabel || {}).length;
    },
    /* Het venster onder de app vandaan verkleinen, zonder opnieuw op te
       starten. Een paneel dat op 412x915 ruim in beeld staat, kan op een korter
       scherm moeten scrollen — en pas dán blijkt of de onderrand de
       knoppenbalk meetelt (#144). Opnieuw opstarten kost vijftien seconden per
       maat; dit kost niets. Geeft de gemeten window.innerHeight terug, zodat
       de aanroeper kan controleren dát het venster werkelijk meeging. */
    async venster(breedte, hoogte, dichtheid) {
      await cmd('Emulation.setDeviceMetricsOverride',
                { width: breedte, height: hoogte, deviceScaleFactor: dichtheid || 2, mobile: true });
      return await ev('window.innerHeight');
    },
    /* Een schermafdruk als PNG, om een UI-wijziging met eigen ogen te zien
       (29-09-2026). Geen toets: een proef oordeelt met ev(), niet met pixels. */
    /* Een échte vingertik op (x, y) in CSS-pixels (#714, 15-11-2026): touchStart
       en touchEnd via het debugprotocol, zodat de browser zelf bepaalt welk
       element er bovenop ligt en of er een click uit volgt — zoals op de
       telefoon. Een el.click() slaat dat allemaal over. */
    async tik(x, y) {
      await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x, y: y }] });
      await cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    // Eindigt pad op .jpg, dan JPEG: voor opnames (marketing/) ruim drie keer
    // sneller dan PNG, en daar telt elk beeld per seconde.
    /* De beeldstroom naar een map: map/NNNN.jpg, elk beeld zodra Chromium het
       tekent. Veel sneller dan schermafdruk() in een lus (± 5 tegen 20+ per s
       op Hyperlane). Stop geeft de tijden in ms vanaf het eerste beeld. */
    async stroomStart(map, maxB, maxH) {
      fs.mkdirSync(map, { recursive: true });
      Object.assign(stroom, { map, n: 0, ms: [] });
      if (!stroom.aan) { await cmd('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1, maxWidth: maxB || 1920, maxHeight: maxH || 1920 }); stroom.aan = true; }
    },
    async stroomStop() {
      const ms = stroom.ms.map(t => t - (stroom.ms[0] || 0));
      stroom.map = null;
      if (stroom.aan) { await cmd('Page.stopScreencast'); stroom.aan = false; }
      return ms;
    },
    async schermafdruk(pad) {
      const jpg = /\.jpe?g$/i.test(pad);
      const r = await cmd('Page.captureScreenshot', jpg ? { format: 'jpeg', quality: 88 } : { format: 'png' });
      fs.writeFileSync(pad, Buffer.from((r.result || r).data, 'base64'));
      return pad;
    },
    async stop() {
      P.dicht();   // vanaf hier hoort de verbinding weg te vallen
      try { sock.close(); } catch (e) { console.warn('plbrowser: socket sluiten mislukt — ' + e.message); }
      // Wachten tot Chromium echt weg is voordat de profielmap weggaat: hij
      // schrijft bij het afsluiten nog naar Default/, en dan geeft rmSync
      // ENOTEMPTY. Dat is geen echte fout, maar wel elke keer een regel ruis.
      await chromeWeg(ch);
      await new Promise(r => { srv.close(r); srv.closeAllConnections(); });
      // Chromium schrijft bij het afsluiten nog even door in Default/. Twee
      // pogingen met een pauze ertussen; lukt het dan nog niet, dan melden we
      // het en laten we de map staan — een achtergebleven tijdelijke map is
      // geen reden om een proef te laten mislukken.
      let opgeruimd = false;
      for (let poging = 0; poging < 2 && !opgeruimd; poging++) {
        if (poging) await new Promise(r => setTimeout(r, 500));
        try { fs.rmSync(profiel, { recursive: true, force: true }); opgeruimd = true; }
        catch (e) {
          if (poging) console.warn('plbrowser: profielmap ' + profiel + ' bleef staan — ' + e.message);
        }
      }
    }
  };
}

module.exports = { protocol, chromeWeg, STIL_EXIT, startApp, vindChromium, playwrightPaden };
