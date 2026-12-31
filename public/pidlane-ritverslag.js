// ══════════════════════════════════════════════════════════════════
// pidlane-ritverslag.js — elke rit van de beheerder als één verslag naar de
// worker, waar de ritvragen hem achteraf beoordelen (06-12-2026)
// ──────────────────────────────────────────────────────────────────
// WAAROM. De meetopdrachten, de meetcoach en de campagne vroegen de
// bestuurder tíjdens de rit iets te doen, en een uitkomst telde alleen als
// alle voorwaarden tegelijk klopten. Tien keer dezelfde proef gereden leverde
// dan tien keer niets op. Hier is het omgekeerd: de rit wordt vastgelegd, en
// de vragen (RITVRAGEN in worker.js) lopen er ná de rit over. Elke rit telt
// mee; een vraag die zijn situatie niet zag, zegt welke situatie er ontbrak.
//
// WAT ER MEEGAAT
//   • gebeurtenissen van de toeschouwer (stilstand, rijden, contact, helling)
//     en van modules die PLRitverslag.gebeurtenis() aanroepen (tankvraag)
//   • de app-log en de opvallende BT-regels van deze rit
//   • de PID-reeksen: elke verse waarde uit pidHist, hoogstens één per
//     seconde per PID (pidHist zelf houdt er maar 120)
//   • de app-maten (MATEN): getallen die modules zelf bijhouden
//   • merk, model, versie, adapter en het VIN-pseudoniem (nooit het VIN zelf)
//
// WANNEER. Alleen voor de beheerder, nooit in de demo. Een rit begint bij
// verbinden en eindigt 90 s na het verbreken. Elke vijf minuten, bij het
// verbergen van de app en aan het eind gaat het hele verslag opnieuw: de
// worker overschrijft op het rit-id, dus een herhaling is geen dubbele rit.
//
// EEN VERZOEK. Een vraag die een handeling nodig heeft (een deur openen),
// draagt een verzoektekst. Hoogstens één per rit, pas na 20 s stilstand, met
// Gedaan of Niet nu. Geen timer, geen stappen.
// ══════════════════════════════════════════════════════════════════
(function () {
  'use strict';

  /* ── APP-MATEN (#352, sinds 06-12-2026 hier) ──────────────────────
     Een getal dat een module van de app zelf bijhoudt, opgevraagd met
     `maat(naam)`; null = niet gemeten, en dat is geen 0. Een witte lijst: elke
     naam hoort bij precies één module. Kwam uit pidlane-opdracht.js. */
  var MATEN = {
    'spp-patch':       ['PLSppProef', 'de SPP-patch zit in deze APK (1) of niet (0), aan of voor de proef uit'],
    'spp-draaiend':    ['PLSppProef', 'draaiende SPP-leesdraden bij de laatste draadmeting'],
    'spp-proeven-aan': ['PLSppProef', 'volle SPP-proeven met de patch aan, deze sessie'],
    'spp-proeven-uit': ['PLSppProef', 'volle SPP-proeven met de patch voor de proef uit, deze sessie'],
    'spp-erbij-aan':   ['PLSppProef', 'meeste draaiende draden erbij in een volle proef met de patch aan'],
    // #667 — de tankvraag deze sessie (PLTank.telVraag vanuit tankVraag)
    'tank-vragen':     ['PLTank', 'keren dat de vraag Getankt? kwam deze sessie'],
    'tank-ja':         ['PLTank', 'keren Invullen op de tankvraag'],
    'tank-nee':        ['PLTank', 'keren Nee, niet getankt op de tankvraag'],
    'tank-sprong-max': ['PLTank', 'grootste peilsprong (procentpunt) waarbij de vraag toch kwam'],
    'spp-erbij-uit':   ['PLSppProef', 'meeste draaiende draden erbij in een volle proef met de patch uit'],
    'pip-langst-s':    ['PLPip', 'langste periode beeld-in-beeld met een verbonden auto, in seconden'],
    'pip-gat-s':       ['PLPip', 'langste gat tussen twee waarden in een PiP-periode van minstens een minuut, in seconden'],
    /* De meetrit van 01-10-2026: elke open rit-vraag een getal in plaats van
       een vraag aan de bestuurder. Een vraag als "zag je een rendement boven
       50%?" kreeg "niet gekeken", en dan sloot de opdracht op iets anders. */
    // #302 — de langste onafgebroken verbinding, dezelfde als blok 5 beoordeelt
    'adapter-sessie-min':  ['PLAdapter', 'minuten van de langste verbinding zonder verbreken'],
    'adapter-drift-pct':   ['PLAdapter', 'responstijd aan het eind van die verbinding als % van het begin (130 = ×1,3)'],
    'adapter-proef':       ['PLAdapter', 'de SPP-proef tastte die verbinding aan (1) of niet (0)'],
    'adapter-visueel-pct': ['PLAdapter', '% van die verbinding met Slim visueel in beeld'],
    // #333 — de laatste volledige groepsproef per omstandigheid
    'groep-a-advies': ['PLAdapter', 'adviesgroep van de groepsproef koud en stil (A); 0 = geen schone groep'],
    'groep-a-winst':  ['PLAdapter', '% meer PIDs/s van de adviesgroep dan groep 3, koud en stil (A)'],
    'groep-a-drift':  ['PLAdapter', 'de verbinding veranderde tijdens proef A (1) of niet (0)'],
    'groep-b-advies': ['PLAdapter', 'adviesgroep van de groepsproef warm en stil (B); 0 = geen schone groep'],
    'groep-b-winst':  ['PLAdapter', '% meer PIDs/s van de adviesgroep dan groep 3, warm en stil (B)'],
    'groep-b-drift':  ['PLAdapter', 'de verbinding veranderde tijdens proef B (1) of niet (0)'],
    'groep-c-advies': ['PLAdapter', 'adviesgroep van de groepsproef rijdend boven 50 km/u (C); 0 = geen schone groep'],
    'groep-c-winst':  ['PLAdapter', '% meer PIDs/s van de adviesgroep dan groep 3, rijdend (C)'],
    'groep-c-drift':  ['PLAdapter', 'de verbinding veranderde tijdens proef C (1) of niet (0)'],
    // #337 — de berekende PIDs van deze sessie
    'berekend-n':             ['PLBerekend', 'aantal berekende waarden deze sessie'],
    'berekend-buiten':        ['PLBerekend', 'berekende waarden buiten het bereik van hun tegel'],
    'berekend-rendement-max': ['PLBerekend', 'hoogste rendement (CA10) deze sessie, in %'],
    // #338 — Slim visueel tijdens het rijden
    'visueel-rijdend-min':   ['PLVisueel', 'minuten rijdend met Slim visueel in beeld'],
    'visueel-van-meter':     ['PLVisueel', 'pedaal- of laaddruk-PIDs die tijdens het rijden van de meter vielen'],
    'visueel-herbouw-klant': ['PLVisueel', 'herbouwen van de meter waar geen keuze, testrun of opening achter zat'],
    // #376 — de balk na een schone check
    'check-door-gestart': ['PLFoutcodes', 'keren dat de check vanzelf opende, niets vond en de balk startte'],
    'check-door-vanzelf': ['PLFoutcodes', 'keren dat de balk leegliep en de app zelf naar Live ging'],
    'check-door-gestopt': ['PLFoutcodes', 'keren dat iemand de balk stopte of zelf op Nu naar Live tikte'],
    // #394 — het verbindprofiel van de koude poort, en hoe het de sessie doorkwam
    'verbind-gemeten':       ['PLAdapter', 'de koude poort mat ATST (1) of viel terug op de standaard 400 ms (0)'],
    'verbind-st-ms':         ['PLAdapter', 'het ATST-plafond van deze verbinding, in ms'],
    'verbind-traagst-ms':    ['PLAdapter', 'traagste antwoord in de ATST-meting, in ms'],
    'verbind-groep':         ['PLAdapter', 'groepsgrootte uit de groepsproef bij het verbinden; 0 = niet gemeten'],
    'verbind-groep-nu':      ['PLAdapter', 'groepsgrootte op dit moment'],
    'verbind-fout-pct':      ['PLAdapter', '% verzoeken deze sessie zonder bruikbaar antwoord'],
    'verbind-onvol-pct':     ['PLAdapter', '% groepsverzoeken deze sessie waarin een PID ontbrak'],
    'verbind-weigeringen':   ['PLAdapter', 'verzoeken die de ELM-poort deze sessie weigerde, ook bij het verbinden (voor een stilte: contact-weigeringen)'],
    // De basisstand naast de gewone (31-12-2026): verdwijnen de fouten van een BLE-adapter?
    'basis-vragen':          ['PLAdapter', 'vragen aan de auto via BLE in de basisstand, deze sessie'],
    'basis-can-fouten':      ['PLAdapter', 'daarvan met CAN ERROR'],
    'gewoon-vragen':         ['PLAdapter', 'vragen aan de auto via BLE in de gewone stand, deze sessie'],
    'gewoon-can-fouten':     ['PLAdapter', 'daarvan met CAN ERROR'],
    'gewoon-can-hersteld':   ['PLAdapter', 'CAN ERROR waarbij dezelfde vraag meteen daarna wel antwoord gaf'],
    'verbind-st-stappen':    ['PLAdapter', 'keren dat ATST tijdens deze verbinding omhoog werd bijgestuurd wegens ontbrekende antwoorden, de hele verbinding'],
    // #487 — alleen over de stilte zelf; de verbind-tellers hierboven lopen over de hele verbinding
    'contact-stiltes':       ['PLContact', 'keren dat de ECU stilviel en de app dat als stilte herkende, deze sessie'],
    'contact-terug-anders':  ['PLContact', 'stiltes waarna groep, multi-PID, pollbudget of ATST anders stond dan ervoor; leeg = geen stilte afgerond'],
    'contact-weigeringen':   ['PLContact', 'verzoeken die de ELM-poort weigerde tijdens een stilte; leeg = geen stilte afgerond'],
    'adapter-stil-keren':    ['PLContact', 'keren dat de auto zweeg terwijl de accuspanning zei dat de motor liep'],
    'adapter-stil-hersteld': ['PLContact', 'daarvan door PidLane zelf hersteld; leeg = niet voorgekomen'],
    'antwoordtal-winst-pct': ['PLAdapter', '% sneller met antwoordcijfer dan zonder (mediaan); 0 of minder = het cijfer bespaart niets'],
    'antwoordtal-blokkades': ['PLAdapter', 'keren dat een antwoordcijfer werd uitgezet omdat er met cijfer iets ontbrak'],
    // #443 — het verzamelscherm: geven de vaste grenzen op een gezonde auto te vaak oranje of rood?
    'verzamel-uitslagen':     ['PLVerzamel', 'uitslagen van het verzamelscherm deze sessie'],
    'verzamel-opvallend-max': ['PLVerzamel', 'meeste opvallende sensoren (oranje of rood) in één uitslag'],
    'verzamel-afwijkend':     ['PLVerzamel', 'rode vlaggen (over de alarmgrens) in alle uitslagen samen'],
    'verzamel-koelwater':     ['PLVerzamel', 'uitslagen waarin het koelwater (0105) opviel'],
    'verzamel-accu':          ['PLVerzamel', 'uitslagen waarin de accuspanning (0142) opviel'],
    'verzamel-wacht-s':       ['PLVerzamel', 'langste live meting tot de uitslag, in seconden'],
    'verzamel-hergebruik':    ['PLVerzamel', 'uitslagen zonder nieuwe meting omdat er net verzameld was'],
    'verzamel-na-rit':        ['PLVerzamel', 'uitslagen uit een rit (rijtest, ritrapport, caravan of de rit van zojuist)'],
    'verzamel-ai-pct':        ['PLVerzamel', '% van de beslissingen op het verzamelscherm dat de AI gevraagd werd'],
    // #534 — de snelle scan van het volledige onderzoek op een echte ECU
    'onderzoek-scans':              ['PLOnderzoek', 'snelle scans van het onderzoek deze sessie'],
    'onderzoek-scan-ms':            ['PLOnderzoek', 'duur van de momentopname in de laatste snelle scan, in ms'],
    'onderzoek-ff':                 ['PLOnderzoek', 'de laatste scan las een freeze frame (1) of niet (0)'],
    'onderzoek-ff-trim':            ['PLOnderzoek', 'dat freeze frame had brandstoftrims (1) of niet (0); leeg = geen freeze frame'],
    'onderzoek-bank2':              ['PLOnderzoek', 'de momentopname kreeg lange trim bank 2 (0109) terug (1) of niet (0)'],
    'onderzoek-bankverschil':       ['PLOnderzoek', 'verschil lange trim bank 1 en 2 in de laatste scan, in %-punt'],
    'onderzoek-kaart-stationair-n': ['PLOnderzoek', 'warme stationaire trimmonsters in de rijkste bron (rit, datalog of live)'],
    'onderzoek-kaart-deel-n':       ['PLOnderzoek', 'warme trimmonsters tussen 1800 en 3200 tpm in de rijkste bron'],
    'onderzoek-kaart-afwijking':    ['PLOnderzoek', 'grootste verschil trimkaart tegen de gecontroleerde proef (stationair of 2500 tpm), in %-punt'],
    // 23-10-2026 — de toeschouwer: wat de rit zelf deed, en waar hij niets zag
    'toestand-stil-s':        ['PLToeschouwer', 'seconden stilgestaan (verbonden, snelheid hoogstens 1 km/h) deze sessie'],
    'toestand-rijden-s':      ['PLToeschouwer', 'seconden gereden (snelheid minstens 5 km/h) deze sessie'],
    'toestand-contact-uit-s': ['PLToeschouwer', 'seconden met het contact uit (PLContact stil) deze sessie'],
    'toestand-helling-s':     ['PLToeschouwer', 'seconden op een helling van minstens 2,5° (telefoon vast) deze sessie'],
    'toestand-contact-uit-n': ['PLToeschouwer', 'keren contact uit deze sessie'],
    'toestand-stops':         ['PLToeschouwer', 'keren stilgestaan na rijden of contact, deze sessie'],
    'toestand-wissels':       ['PLToeschouwer', 'gebeurtenissen (stilstand, rijden, contact, helling) deze sessie'],
    'toestand-gat-s':         ['PLToeschouwer', 'langste periode verbonden zonder verse snelheid, in seconden'],
    // 24-10-2026 — #560 methode 1: de vier wielsnelheden uit de ABS-module, deze rit
    'wiel-rijden-s':      ['PLGarage', 'seconden boven 8 km/h met vier wielsnelheden als eigen sensor, deze rit'],
    'wiel-vers-s':        ['PLGarage', 'daarvan seconden met vier verse waarden binnen 2,5 s (vergelijkbaar)'],
    'wiel-vers-pct':      ['PLGarage', 'deel van wiel-rijden-s dat vergelijkbaar was, in %'],
    'wiel-slip-n':        ['PLGarage', 'keren gemeten wielslip (snelste as ≥ 10 % sneller bij gas), deze rit'],
    'wiel-afwijking-pct': ['PLGarage', 'gemiddelde afwijking van de vier wielen samen tegen 010D, in %'],
    // 15-11-2026 — #669: de vaste fout eruit (nulstand zonder gas, deze rit)
    'wiel-schaal-pct':    ['PLGarage', 'vaste schaalfout van de vier wielen tegen 010D (nulstand zonder gas), in %, met teken'],
    'wiel-rest-pct':      ['PLGarage', 'gemiddelde afwijking tegen 010D ná de nulstand van deze rit, in %']
  };

  var CFG = {
    tikMs: 1000,             // één monster per PID per seconde, hoogstens
    stuurMs: 5 * 60e3,       // tussentijds opnieuw sturen
    eindNaMs: 90e3,          // zo lang verbroken = de rit is voorbij
    maxPunten: 250000,       // ± 4 uur × 17 PIDs; daarna geen nieuwe monsters
    maxLog: 3000,
    maxBt: 3000,
    maxGebeurtenissen: 2000,
    verzoekNaStilMs: 20e3
  };

  function maatNamen() { return Object.keys(MATEN); }
  function maatModule(naam) { return MATEN[naam] ? MATEN[naam][0] : null; }
  function maat(naam) {
    var bron = MATEN[naam];
    if (!bron) return null;
    var mod = window[bron[0]];
    if (!mod || typeof mod.maat !== 'function') return null;
    try {
      var w = mod.maat(naam);
      return (typeof w === 'number' && isFinite(w)) ? w : null;
    } catch (e) { console.warn('Ritverslag: app-maat ' + naam + ' onleesbaar', e); return null; }
  }
  function alleMaten() {
    var uit = {};
    maatNamen().forEach(function (n) { var w = maat(n); if (w !== null) uit[n] = w; });
    return uit;
  }

  // ── De kern: puur, zodat test-ritverslag.js hem zonder app kan voeden ──
  function nieuw(nu, rnd) {
    var d = new Date(nu), p2 = function (n) { return String(n).padStart(2, '0'); };
    var id = 'rit-' + d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + '-' + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds()) +
      '-' + (rnd || Math.random().toString(16).slice(2, 6));
    return { id: id, start: nu, reeks: {}, laatst: {}, punten: 0, afgekapt: false, gebeurtenissen: [], verzoek: null };
  }
  function _sec(r, t) { return Math.round((t - r.start) / 100) / 10; }
  function _rond(v) { return Math.abs(v) >= 100 ? Math.round(v * 10) / 10 : Math.round(v * 1000) / 1000; }
  /* Neem de laatste waarde van elke PID uit `hist` ({pid: [{t, v}]}) op als
     hij nieuwer is dan de vorige keer. Geeft het aantal nieuwe monsters. */
  function bemonster(r, hist) {
    var n = 0;
    if (!hist) return 0;
    Object.keys(hist).forEach(function (pid) {
      var a = hist[pid];
      if (!a || !a.length) return;
      var x = a[a.length - 1];
      if (!x || typeof x.v !== 'number' || !isFinite(x.v) || typeof x.t !== 'number') return;
      if (x.t <= (r.laatst[pid] || 0) || x.t < r.start) return;
      r.laatst[pid] = x.t;
      if (r.punten >= CFG.maxPunten) { r.afgekapt = true; return; }
      var s = r.reeks[pid] || (r.reeks[pid] = { t: [], v: [] });
      s.t.push(_sec(r, x.t)); s.v.push(_rond(x.v));
      r.punten++; n++;
    });
    return n;
  }
  function voegToe(r, soort, data, t) {
    if (!r) return null;
    var g = { t: _sec(r, t), soort: String(soort) };
    Object.keys(data || {}).forEach(function (k) { if (data[k] !== undefined) g[k] = data[k]; });
    r.gebeurtenissen.push(g);
    if (r.gebeurtenissen.length > CFG.maxGebeurtenissen) r.gebeurtenissen.shift();
    return g;
  }
  function _regels(lijst, r, max, filter) {
    return (lijst || []).filter(function (x) { return x && typeof x.t === 'number' && x.t >= r.start && (!filter || filter(x)); })
      .slice(-max).map(function (x) { return { t: _sec(r, x.t), type: x.type || '', msg: String(x.msg || '').slice(0, 400) }; });
  }
  // Van de BT-log alleen wat iets zegt: het pollverkeer zelf is te veel en staat in de reeksen.
  var BT_OPVALLEND = /^Opstart:|STOPPED|SEARCHING|UNABLE|BUS (ERROR|INIT)|CAN ERROR|herverbind|verbroken|verbonden|ATST|ATZ|ELM|time-?out/i;
  function _btFilter(x) { return x.type === 'warn' || x.type === 'err' || x.type === 'ok' || x.type === 'device' || BT_OPVALLEND.test(String(x.msg || '')); }
  /* Het verslag zoals het naar de worker gaat. `bron` levert wat buiten de
     kern ligt: meta, maten, log en btLog. */
  function bouw(r, nu, bron) {
    bron = bron || {};
    return {
      v: 1, id: r.id, start: new Date(r.start).toISOString(), eind: new Date(nu).toISOString(), duurS: Math.round((nu - r.start) / 1000),
      meta: bron.meta || {}, maten: bron.maten || {}, gebeurtenissen: r.gebeurtenissen.slice(),
      log: _regels(bron.log, r, CFG.maxLog), btlog: _regels(bron.btLog, r, CFG.maxBt, _btFilter),
      reeks: r.reeks, punten: r.punten, afgekapt: r.afgekapt,
      verbind: _verbind(bron.stapLog, bron.weigerLog, r)
    };
  }

  /* De ATST-stappen en de weigeringen van de ELM-poort (#509), alleen die uit
     deze rit. Eén rit moet kunnen zeggen of ze bij het opstarten, na Maps of
     onderweg vielen; tot 06-12-2026 ging dit mee in het opdrachtbewijs. */
  function _verbind(sl, wl, r) {
    var t0 = r.start, rel = function (t) { return Math.round((Number(t) - t0) / 1000); };
    var inRit = function (x) { return x && Number(x.t) >= t0; };
    var a = (sl || []).filter(inRit).slice(-50), w = (wl || []).filter(inRit).slice(-200);
    if (!a.length && !w.length) return null;
    return {
      atst: a.map(function (x) { return { tS: rel(x.t), van: x.oud, naar: x.nieuw, bron: x.bron || '', achtergrondSindsS: x.achtergrondSindsS === undefined ? null : x.achtergrondSindsS }; }),
      weigeringen: w.map(function (x) { return { tS: rel(x.t), cmd: x.cmd, reden: x.reden, achtergrondSindsS: x.achtergrondSindsS === undefined ? null : x.achtergrondSindsS }; })
    };
  }

  // ── De app-kant ──────────────────────────────────────────────────
  var _rit = null, _weg = 0, _gestuurd = 0, _bezig = null, _verzoeken = null, _stilT = null, _laatsteFout = '';

  function _beheerder() {
    try { return typeof isAdmin === 'function' && !!isAdmin(); }
    catch (e) { console.warn('Ritverslag: isAdmin onleesbaar', e); return false; }
  }
  function _verbonden() {
    try { return typeof connected !== 'undefined' && !!connected && !(typeof demoMode !== 'undefined' && demoMode); }
    catch (e) { console.warn('Ritverslag: verbindingsstand onleesbaar', e); return false; }
  }
  function _lees(mod, fn) {
    try { return (window[mod] && typeof window[mod][fn] === 'function') ? (window[mod][fn]() || []) : []; }
    catch (e) { console.warn('Ritverslag: ' + mod + '.' + fn + ' onleesbaar', e); return []; }
  }
  function _log(m, n) { try { if (typeof log === 'function') log(m, n || 'info'); } catch (e) { console.warn('Ritverslag: log', e); } }

  async function _meta() {
    var v = {};
    try { v = (typeof vehicleInfo !== 'undefined' && vehicleInfo) || {}; } catch (e) { console.warn('Ritverslag: vehicleInfo onleesbaar', e); }
    var vin = '';
    try { if (typeof _plVinVoorLog === 'function') vin = await _plVinVoorLog(v.vin); }
    catch (e) { console.warn('Ritverslag: VIN-pseudoniem niet gemaakt — het verslag gaat zonder', e); }
    var m = { merk: String(v.merk || ''), model: String(v.model || ''), bouwjaar: String(v.year || v.bouwjaar || ''), brandstof: String(v.brandstof || ''), vin: vin };
    try { m.versie = String(typeof APP_VERSION !== 'undefined' ? APP_VERSION : '?'); } catch (e) { m.versie = '?'; }
    try { m.adapter = typeof _plLogAdapter === 'function' ? String(_plLogAdapter() || '') : ''; } catch (e) { console.warn('Ritverslag: adapter onleesbaar', e); }
    try { m.protocol = (typeof selectedNetwork !== 'undefined' && selectedNetwork && selectedNetwork.name) ? String(selectedNetwork.name) : ''; } catch (e) { console.warn('Ritverslag: protocol onleesbaar', e); }
    try { m.bron = (window.PLBron && typeof PLBron.stempel === 'function') ? String(PLBron.stempel()) : ''; } catch (e) { console.warn('Ritverslag: bron onleesbaar', e); }
    return m;
  }
  function _gzip(tekst) {
    if (typeof CompressionStream === 'undefined' || typeof Blob === 'undefined' || typeof Response === 'undefined')
      return Promise.resolve({ gzip: false, body: tekst });
    var cs = new Blob([tekst]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(cs).arrayBuffer().then(function (b) { return { gzip: true, body: new Uint8Array(b) }; });
  }

  /* Het hele verslag sturen. Eén tegelijk; een tweede aanroep wacht op de eerste. */
  function stuur(reden) {
    var r = _rit;
    if (!r) return Promise.resolve({ ok: false, reden: 'geen rit' });
    if (typeof plFetch !== 'function') return Promise.resolve({ ok: false, reden: 'plFetch ontbreekt' });
    var vorige = _bezig || Promise.resolve();
    _bezig = vorige.then(async function () {
      var nu = Date.now();
      var tekst = JSON.stringify(bouw(r, nu, {
        meta: await _meta(), maten: alleMaten(),
        log: (typeof localLog !== 'undefined') ? localLog : [], btLog: (typeof _btLog !== 'undefined') ? _btLog : [],
        stapLog: _lees('PLVerbind', 'stapLog'), weigerLog: _lees('PLElm', 'weigerLog')
      }));
      var z = await _gzip(tekst);
      var resp = await plFetch('/rit/verslag', { method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream', 'X-Rit-Id': r.id, 'X-Rit-Gzip': z.gzip ? '1' : '0' }, body: z.body });
      var d = {};
      try { d = await resp.json(); } catch (e) { console.warn('Ritverslag: antwoord van de worker onleesbaar', e); }
      _gestuurd = nu;
      if (!resp.ok || !d.ok) throw new Error((d && d.error) || ('HTTP ' + resp.status));
      _laatsteFout = '';
      if (reden === 'einde') _log('🚗 Ritverslag verstuurd (' + Math.round(tekst.length / 1024) + ' KB, ' + r.punten + ' metingen) — ' + ((d.antwoorden || 0) + ' ritvragen beoordeeld'), 'ok');
      return { ok: true, antwoorden: d.antwoorden || 0 };
    }).catch(function (e) {
      _gestuurd = Date.now();
      _laatsteFout = (e && e.message) || String(e);
      _log('🚗 Ritverslag niet verstuurd (' + reden + '): ' + _laatsteFout + ' — volgende poging over vijf minuten of aan het eind', 'warn');
      return { ok: false, reden: _laatsteFout };
    });
    return _bezig;
  }

  function _haalVerzoeken() {
    _verzoeken = [];
    if (typeof plFetch !== 'function') return;
    Promise.resolve(plFetch('/rit/vragen?verzoeken=1'))
      .then(function (r) { return r.json(); })
      .then(function (d) { _verzoeken = (d && Array.isArray(d.verzoeken)) ? d.verzoeken : []; })
      .catch(function (e) { console.warn('Ritverslag: verzoeken niet opgehaald — deze rit zonder verzoek', e); });
  }
  async function _vraagVerzoek(r) {
    var v = (_verzoeken || [])[0];
    // Eén verzoek per rit: de enige poort, en hij staat vóór de await.
    if (!v || r.verzoek || typeof plBevestig !== 'function') return;
    r.verzoek = v.vraag;
    var ja = false;
    try { ja = await plBevestig(String(v.tekst || ''), 'Gedaan', 'Niet nu', '📋 Voor ' + (v.issue ? '#' + v.issue : 'een ritvraag')); }
    catch (e) { console.warn('Ritverslag: verzoek niet getoond', e); return; }
    voegToe(r, 'verzoek', { vraag: v.vraag, antwoord: ja ? 'gedaan' : 'niet-nu' }, Date.now());
  }

  function _opToestand(ev) {
    var e = ev && ev.detail;
    if (!_rit || !e) return;
    voegToe(_rit, 'toestand', { naam: e.soort, van: e.van || null, naS: e.naS }, typeof e.t === 'number' ? e.t : Date.now());
    _stilT = e.soort === 'stil' ? Date.now() : null;
  }

  function tik(nu) {
    nu = nu || Date.now();
    if (!_beheerder()) return;
    if (_verbonden()) {
      _weg = 0;
      if (!_rit) { _rit = nieuw(nu); _gestuurd = nu; _haalVerzoeken(); voegToe(_rit, 'begin', {}, nu); }
      try { bemonster(_rit, (typeof pidHist !== 'undefined') ? pidHist : null); }
      catch (e) { console.warn('Ritverslag: bemonsteren mislukt', e); }
      if (_stilT && nu - _stilT >= CFG.verzoekNaStilMs) { _stilT = null; _vraagVerzoek(_rit); }
    } else if (_rit) {
      if (!_weg) _weg = nu;
      else if (nu - _weg >= CFG.eindNaMs) { afronden('verbinding weg'); return; }
    }
    if (_rit && nu - _gestuurd >= CFG.stuurMs) stuur('tussendoor');
  }
  function afronden(reden) {
    if (!_rit) return Promise.resolve({ ok: false, reden: 'geen rit' });
    voegToe(_rit, 'einde', { reden: reden || '' }, Date.now());
    var p = stuur('einde');
    _rit = null; _weg = 0; _stilT = null; _verzoeken = null;
    return p;
  }
  function gebeurtenis(soort, data) { return voegToe(_rit, soort, data, Date.now()); }

  try { window.addEventListener('pl-toestand', _opToestand); }
  catch (e) { console.warn('Ritverslag: luistert niet naar de toeschouwer', e); }
  try {
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && _rit) stuur('verborgen'); });
    window.addEventListener('pagehide', function () { if (_rit) stuur('verborgen'); });
  } catch (e) { console.warn('Ritverslag: stuurt niet bij verbergen', e); }
  if (window.PLRust && typeof PLRust.elke === 'function') PLRust.elke(CFG.tikMs, function () { tik(); }, 'ritverslag');
  else console.warn('Ritverslag: PLRust ontbreekt — er worden geen ritten vastgelegd');

  window.PLRitverslag = {
    maatNamen: maatNamen, maatModule: maatModule, maat: maat, alleMaten: alleMaten,
    gebeurtenis: gebeurtenis, stuur: stuur, afronden: afronden, tik: tik,
    stand: function () { return { rit: _rit ? _rit.id : null, punten: _rit ? _rit.punten : 0, gebeurtenissen: _rit ? _rit.gebeurtenissen.length : 0, fout: _laatsteFout }; },
    CFG: CFG,
    _kern: { nieuw: nieuw, bemonster: bemonster, voegToe: voegToe, bouw: bouw }
  };
})();
