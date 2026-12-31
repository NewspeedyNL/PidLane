/* ═══════════════════════════════════════════════════════════════════
   pidlane-contact.js — PLContact: contact uit is geen storing
   ───────────────────────────────────────────────────────────────────
   WAAROM (13-10-2026). Bij de supermarkt de motor uit, en de app ging
   "de verbinding controleren": foutmeldingen, een rommelige bus. Het
   logboek van 23:20 laat zien wat er echt gebeurde. Om 23:20:04 was het
   laatste antwoord 664 tpm bij 0 km/u en 14,1 V: stationair, stilstand.
   Daarna gaf de ECU alleen nog NO DATA terug. De adapter leefde nog en
   antwoordde binnen 220 ms. Binnen een halve seconde las de app dat als
   een slechte bus:

     23:20:04  Multi-PID groep verkleind naar 2
     23:20:04  ATST bijgestuurd 0x1C → 0x32
     23:20:05  Multi-PID groep verkleind naar 1
     23:20:05  Multi-PID herhaald onvolledig — tijdelijk uit
     23:20:08  Pollbudget verlaagd naar 74%

   Elk van die stappen leert iets van een antwoord waar niets in zat. En
   met het contact weer aan begon de app daardoor trager dan hij was
   gestopt.

   WAT DIT DOET
     • noteAntwoord(cmd, raw) zit in trackBtQuality(), dus ziet elk
       mode-01-antwoord. Een antwoord zonder één 41-payload, op een
       verzoek met een PID die kort geleden nog antwoordde, telt als stil.
       Een leeg antwoord telt niet mee: dan is de adapter weg, niet de
       ECU, en dat pad heeft zijn eigen herverbinding.
     • Bij het eerste stille antwoord legt hij vast hoe de bus ervoor
       stond (stand()) en wat de auto toen deed (laatst()). Na
       CFG.reeks stille antwoorden over minstens CFG.minMs is het
       "stil". Dan zet hij de stand van vóór de stilte terug, en hij zegt
       wat het was:
         contact_uit — de laatste snelheid lag onder CFG.rijdtKmh, of
                       de motor draaide al niet meer;
         storing     — de auto reed nog: dan is stilvallen geen keuze;
         onbekend    — er was geen snelheid of toerental bekend.
     • Zolang het stil is staan de bijstellers stil (batchDip, ATST,
       pollbudget, snoeien; elk vraagt stil()). De poll-lus vraagt dan
       alleen elke CFG.hartslagMs het toerental. Komt er weer een
       41-payload, dan meet de app gewoon verder.

   STIL MET EEN LOPENDE MOTOR (31-12-2026). Een Vgate viel in tien minuten
   vier keer stil terwijl de motor liep, en deze module noemde dat "contact
   uit" en wachtte. De adapter meet de accuspanning zelf (ATRV), ook als de
   auto zwijgt: vanaf CFG.draaitV laadt de dynamo, dus loopt de motor. Dan is
   het de adapter en gaat maakHerstel() aan het werk: 0100 vragen, het
   protocol opnieuw opzetten, en als laatste helemaal opnieuw verbinden.

   PUUR. maak(omg) is de kern; omg geeft de tijd, de stand en de
   meldingen. test-contact.js voert de kern met een nep-omg.
   Laadvolgorde: na pidlane-busgate.js. Bij het laden heeft hij niets
   nodig; pas als er verkeer is leest hij globals.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CFG = {
    reeks: 6,           // zoveel stille antwoorden achter elkaar...
    minMs: 1000,        // ...over minstens zo lang; een hik is korter
    rijdtKmh: 5,        // de laatste snelheid hierboven: de auto reed nog
    uitRpm: 300,        // toerental hieronder: de motor draaide niet meer
    hartslagMs: 2000,   // zolang stil: zo vaak het toerental vragen
    draaitV: 13.2,      // accuspanning vanaf hier: de dynamo laadt, de motor loopt
    herstelRustMs: 60000,    // na een mislukte ronde: zo lang wachten
    opnieuwMinMs: 120000     // helemaal opnieuw verbinden: niet vaker dan dit
  };

  function getal(x) { return typeof x === 'number' && isFinite(x) ? x : null; }

  /* '010C0D492' → ['010C','010D','0149']. Het antwoordcijfer achteraan
     (PLAntwoordtal, de '1' van een solo-verzoek) is één hexcijfer. */
  function pidsUit(cmd) {
    var c = String(cmd || '').toUpperCase().replace(/\s/g, '');
    if (!/^01([0-9A-F]{2})+[0-9A-F]?$/.test(c)) return [];
    var rest = c.slice(2);
    if (rest.length % 2) rest = rest.slice(0, -1);
    var uit = [];
    for (var i = 0; i < rest.length; i += 2) uit.push('01' + rest.slice(i, i + 2));
    return uit;
  }

  /* Zit er minstens één mode-01-antwoord in? Spaties weg: sommige
     adapters zetten '41 0C 0A 62' neer. */
  function heeftData(raw) {
    return /41[0-9A-F]{2}/i.test(String(raw || '').replace(/\s/g, ''));
  }

  /* Wat was het, gegeven wat de auto deed vlak vóór de stilte. */
  function oordeel(laatst) {
    var l = laatst || {};
    var kmh = getal(l.kmh), rpm = getal(l.rpm);
    if (kmh !== null && kmh >= CFG.rijdtKmh) return 'storing';
    if (kmh !== null) return 'contact_uit';
    if (rpm !== null && rpm < CFG.uitRpm) return 'contact_uit';
    return 'onbekend';
  }

  /* Kwam de bus terug zoals hij vóór de stilte stond? Alleen wat de
     bijstellers van #487 verknoeiden: groep, multi-PID, pollbudget en ATST.
     De tijdstempels en de dip-teller lopen gewoon door en zeggen niets. */
  function standGelijk(a, b) {
    if (!a || !b) return null;
    return a.groep === b.groep && a.batchAan === b.batchAan && a.mult === b.mult && (a.st || null) === (b.st || null);
  }

  /* ── WAT EEN MEETOPDRACHT HIERVAN KAN VRAGEN (14-10-2026) ──────────
     De eerste rit voor #487 vroeg PLElm.weigeringen() en PLVerbind.stappen()
     met een band van 0–0. Allebei tellen ze de hele verbinding, ook het
     opstarten en de wissels naar Google Maps, en kwamen ze uit op 27 en 2
     terwijl beide stiltes van die rit schoon verliepen. Deze tellers lopen
     alleen over de stilte zelf: van het eerste stille antwoord tot het
     eerste antwoord met data. */
  function maak(omg) {
    var st = { reeks: 0, sinds: 0, snap: null, laatst: null, stil: false, oordeel: null, weig0: null };
    var tel = { stiltes: 0, terugAnders: 0, terugGemeten: 0, weigeringen: 0 };

    function _weig() {
      var w = omg.weigeringen ? omg.weigeringen() : null;
      return getal(w);
    }

    function noteAntwoord(cmd, raw) {
      if (!String(raw || '').trim()) return st.stil;
      if (heeftData(raw)) {
        if (st.stil) {
          var duur = omg.nu() - st.sinds;
          st.stil = false;
          var g = standGelijk(st.snap, omg.stand());
          if (g !== null) { tel.terugGemeten++; if (!g) tel.terugAnders++; }
          var w1 = _weig();
          if (w1 !== null && st.weig0 !== null) tel.weigeringen += Math.max(0, w1 - st.weig0);
          omg.weer(st.oordeel, duur);
        }
        st.reeks = 0; st.sinds = 0; st.snap = null; st.laatst = null; st.oordeel = null; st.weig0 = null;
        return false;
      }
      if (st.stil) return true;
      // Een PID die deze auto niet heeft geeft altijd NO DATA. Dat is geen
      // stilte, en hij mag een lopende reeks ook niet afbreken.
      var pids = pidsUit(cmd);
      if (!pids.some(function (p) { return omg.kortOk(p); })) return false;
      if (st.reeks === 0) { st.sinds = omg.nu(); st.snap = omg.stand(); st.laatst = omg.laatst(); st.weig0 = _weig(); }
      st.reeks++;
      if (st.reeks >= CFG.reeks && omg.nu() - st.sinds >= CFG.minMs) {
        st.stil = true;
        st.oordeel = oordeel(st.laatst);
        tel.stiltes++;
        omg.terug(st.snap);
        omg.meld(st.oordeel, st.laatst);
      }
      return st.stil;
    }

    return {
      noteAntwoord: noteAntwoord,
      stil: function () { return st.stil; },
      herzie: function (o) { if (st.stil) st.oordeel = o; },
      stand: function () {
        return { stil: st.stil, oordeel: st.oordeel, reeks: st.reeks, sinds: st.sinds, laatst: st.laatst };
      },
      reset: function () { st.reeks = 0; st.sinds = 0; st.snap = null; st.laatst = null; st.stil = false; st.oordeel = null; st.weig0 = null; },
      /* null = niet gemeten. Zonder stilte is er niets om terug te zetten,
         en dan is 0 "anders" geen bewijs dat het terugzetten werkt. */
      maat: function (naam) {
        switch (naam) {
          case 'contact-stiltes': return tel.stiltes;
          case 'contact-terug-anders': return tel.terugGemeten ? tel.terugAnders : null;
          case 'contact-weigeringen': return tel.terugGemeten ? tel.weigeringen : null;
          default: return null;
        }
      }
    };
  }

  /* Wat te doen als het stil is. Geeft de uitslag terug:
       uit        — de spanning zegt dat de motor niet loopt: niets doen;
       terug      — de auto antwoordt weer;
       gestopt    — niet meer verbonden, of een ander werk heeft de bus;
       onbekend   — de spanning was niet te lezen en één poging hielp niet.
     Met een lopende motor blijft hij het proberen, met rust ertussen. */
  function maakHerstel(omg) {
    var s = { bezig: false, zoekt: false, laatstOpnieuw: null, pogingen: 0, gelukt: 0 };

    async function stappen(lijst) {
      for (var i = 0; i < lijst.length; i++) {
        if (!omg.stil()) return 'terug';
        if (!omg.mag()) return 'gestopt';
        if (lijst[i] === 'opnieuw') {
          if (!omg.kanOpnieuw() || (s.laatstOpnieuw !== null && omg.nu() - s.laatstOpnieuw < CFG.opnieuwMinMs)) continue;
          s.laatstOpnieuw = omg.nu();
        }
        await omg.stap(lijst[i]);
      }
      return omg.stil() ? null : 'terug';
    }

    async function ronde() {
      var eerste = true;
      for (;;) {
        var v = await omg.volt();
        s.zoekt = false;
        if (!omg.stil()) return 'terug';
        if (!omg.mag()) return 'gestopt';
        if (v !== null && v < CFG.draaitV) { omg.uit(v); return 'uit'; }
        if (v === null) {
          omg.uit(null);
          return (await stappen(['vraag', 'bus'])) || 'onbekend';
        }
        if (eerste) { s.pogingen++; omg.begin(v); eerste = false; }
        var r = await stappen(['vraag', 'bus', 'bus', 'opnieuw']);
        if (r) { if (r === 'terug') s.gelukt++; return r; }
        omg.mislukt();
        await omg.wacht(CFG.herstelRustMs);
        if (!omg.stil()) { s.gelukt++; return 'terug'; }
        if (!omg.mag()) return 'gestopt';
      }
    }

    return {
      start: async function () {
        if (s.bezig) return null;
        s.bezig = true; s.zoekt = true;
        try { return await ronde(); }
        finally { s.bezig = false; s.zoekt = false; }
      },
      bezig: function () { return s.bezig; },
      zoekt: function () { return s.zoekt; },
      tel: function () { return { pogingen: s.pogingen, gelukt: s.gelukt }; }
    };
  }

  // ── de koppeling met de app ─────────────────────────────────────────
  function _waarde(pid) {
    try { return (typeof pidVals !== 'undefined' && pidVals) ? getal(pidVals[pid]) : null; }
    catch (e) { console.warn('PLContact: pidVals onleesbaar', e); return null; }
  }

  function _meldTekst(soort, l) {
    var kmh = l && getal(l.kmh);
    if (soort === 'adapter') return '🔄 De adapter kreeg geen antwoord meer terwijl de motor loopt — PidLane herstelt de verbinding met de auto.';
    if (soort === 'storing') return '⚠ De auto antwoordt niet meer terwijl je reed' + (kmh !== null ? ' (' + Math.round(kmh) + ' km/u)' : '') + ' — vastgelegd als storing. Zodra hij weer antwoordt meet PidLane verder.';
    if (soort === 'contact_uit') return '🔑 Contact uit — meting gepauzeerd. Zet het contact aan, dan meet PidLane vanzelf verder.';
    return '🔑 De auto antwoordt niet meer — staat het contact uit? Zodra hij weer antwoordt meet PidLane verder.';
  }

  function _overal(type, tekst, logNiveau, extra) {
    try { if (typeof log === 'function') log(tekst, logNiveau); } catch (e) { console.warn('PLContact: log mislukt', e); }
    try { if (typeof showToast === 'function') showToast(tekst, 6000); } catch (e) { console.warn('PLContact: toast mislukt', e); }
    // Naar de server: de rit van 13-10 stond alleen in het logboek op de
    // telefoon. Zonder deze regel is een contact-uit achteraf niet terug te
    // vinden.
    try { if (typeof logToSheets === 'function') logToSheets(type, tekst, extra || {}); } catch (e) { console.warn('PLContact: logToSheets mislukt', e); }
  }

  var app = maak({
    nu: function () { return Date.now(); },
    kortOk: function (pid) {
      try {
        // Tijdens de sensorcheck antwoordde nog niets. De auto zegt dan zelf
        // welke sensoren hij heeft; zes daarvan zonder antwoord is stilte.
        if (window._plSensorcheck && typeof supportedPIDs !== 'undefined' && supportedPIDs.has(pid)) return true;
        return typeof _plKortGeledenOk === 'function' && _plKortGeledenOk(pid);
      }
      catch (e) { console.warn('PLContact: _plKortGeledenOk mislukt', e); return false; }
    },
    stand: function () {
      try { return (typeof plStilteStand === 'function') ? plStilteStand() : null; }
      catch (e) { console.warn('PLContact: plStilteStand mislukt', e); return null; }
    },
    laatst: function () { return { rpm: _waarde('010C'), kmh: _waarde('010D'), volt: _waarde('0142') }; },
    weigeringen: function () {
      try { return (window.PLElm && typeof window.PLElm.weigeringen === 'function') ? window.PLElm.weigeringen() : null; }
      catch (e) { console.warn('PLContact: PLElm.weigeringen mislukt — de stilte telt geen weigeringen', e); return null; }
    },
    terug: function (snap) {
      if (!snap) return;
      try { if (typeof plStilteTerug === 'function') plStilteTerug(snap); }
      catch (e) { console.warn('PLContact: plStilteTerug mislukt — de bus blijft zoals de stilte hem zette', e); }
    },
    meld: function (soort, l) {
      var d = 'tpm ' + (l && l.rpm != null ? Math.round(l.rpm) : '—') + ', ' + (l && l.kmh != null ? Math.round(l.kmh) : '—') + ' km/u, ' + (l && l.volt != null ? l.volt.toFixed(1) : '—') + ' V';
      try { if (typeof btDiag === 'function') btDiag('ECU stil (' + soort + ') — laatste waarden: ' + d + '; busstand van vóór de stilte terug, bijstellen gepauzeerd', soort === 'storing' ? 'warn' : 'info'); }
      catch (e) { console.warn('PLContact: btDiag mislukt', e); }
      _open = { soort: soort, l: l, d: d };
      herstel.start().then(function (r) { if (r) _diag('Stilte afgehandeld: ' + r, 'info'); })
        .catch(function (e) { _diag('Herstel van een stille adapter mislukt: ' + ((e && e.message) || e), 'warn'); });
    },
    weer: function (soort, duur) {
      if (soort === 'adapter') _rit('terug');
      _open = null;
      _overal('contact', '✅ De auto antwoordt weer — meten gaat verder (' + Math.round(duur / 1000) + ' s stil).', 'ok', { oordeel: soort, stil_s: Math.round(duur / 1000) });
      try { window.dispatchEvent(new CustomEvent('pl-contact', { detail: { stil: false, oordeel: soort } })); }
      catch (e) { console.warn('PLContact: event mislukt', e); }
    }
  });

  // ── het herstel in de app ───────────────────────────────────────────
  var _open = null, _gen = 0;
  function _diag(t, n) { try { if (typeof btDiag === 'function') btDiag(t, n); } catch (e) { console.warn('PLContact: btDiag mislukt', e); } }
  // Eén keer per stilte naar buiten, pas als de spanning bekend is.
  function _zeg(soort, v) {
    if (!_open) return;
    var o = _open; _open = null;
    _overal('contact', _meldTekst(soort || o.soort, o.l), soort === 'adapter' || o.soort === 'storing' ? 'warn' : 'info',
      { oordeel: soort || o.soort, laatst: o.d, accu: v });
    try { window.dispatchEvent(new CustomEvent('pl-contact', { detail: { stil: true, oordeel: soort || o.soort } })); }
    catch (e) { console.warn('PLContact: event mislukt', e); }
  }
  function _rit(wat) {
    try { if (window.PLRitverslag && PLRitverslag.gebeurtenis) PLRitverslag.gebeurtenis('adapter-stil', { wat: wat }); }
    catch (e) { console.warn('PLContact: ritverslag niet bijgewerkt', e); }
  }
  var herstel = maakHerstel({
    nu: function () { return Date.now(); },
    wacht: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
    stil: app.stil,
    mag: function () {
      return typeof connected !== 'undefined' && !!connected && !(typeof demoMode !== 'undefined' && demoMode) &&
        !window._plScanActief && (window._btGen || 0) === _gen;
    },
    // De plek zonder klik: alleen in de app. Een browser wil voor opnieuw
    // verbinden een tik van de gebruiker zien.
    kanOpnieuw: function () { return !!(window._bleConn || window._sppConn) && !!(window.PLAdapter && PLAdapter.herverbind); },
    volt: async function () {
      _gen = window._btGen || 0;
      if (typeof sendCmd !== 'function' || typeof plAtrvVolt !== 'function') return null;
      var v = plAtrvVolt(await sendCmd('ATRV', 1500));
      _diag('Stilte: accuspanning volgens de adapter ' + (v === null ? 'onleesbaar' : v.toFixed(1) + ' V'), 'info');
      return v;
    },
    uit: function (v) { _zeg(null, v); },
    begin: function (v) { app.herzie('adapter'); _zeg('adapter', v); _rit('stil'); },
    mislukt: function () {
      _rit('mislukt');
      _overal('contact', '⚠ De adapter krijgt nog steeds geen antwoord van de auto. Druk hem steviger in de stekker, of haal hem er even uit. PidLane probeert het over een minuut weer.', 'warn', { oordeel: 'adapter' });
    },
    stap: async function (wat) {
      _diag('Herstel: ' + ({ vraag: 'de auto opnieuw vragen', bus: 'verbinding met de auto opnieuw opzetten', opnieuw: 'helemaal opnieuw verbinden' })[wat], 'warn');
      if (wat === 'opnieuw') { await PLAdapter.herverbind('adapter stil'); _gen = window._btGen || 0; return; }
      if (wat === 'bus') { await plBusVrijgeven(); await initELM327({ herstelProtocol: true }); }
      // Het antwoord loopt via trackBtQuality() en maakt de stilte zelf af.
      await sendCmd('0100', 6000);
    }
  });

  window.PLContact = {
    noteAntwoord: app.noteAntwoord,
    stil: app.stil,
    stand: app.stand,
    reset: app.reset,
    maat: function (naam) {
      if (naam === 'adapter-stil-keren') return herstel.tel().pogingen;
      if (naam === 'adapter-stil-hersteld') return herstel.tel().pogingen ? herstel.tel().gelukt : null;
      return app.maat(naam);
    },
    /* Stil, maar niet door het contact: de motor loopt, of dat wordt net nagekeken. */
    motorLoopt: function () { return app.stil() && (herstel.zoekt() || app.stand().oordeel === 'adapter'); },
    /* Wacht tot de auto weer antwoordt of duidelijk is dat herstel nu niet lukt. true = hij antwoordt. */
    klaar: async function (maxMs) {
      var tot = Date.now() + maxMs;
      while (app.stil() && herstel.bezig() && Date.now() < tot) await new Promise(function (r) { setTimeout(r, 200); });
      return !app.stil();
    },
    cfg: CFG,
    _kern: { maak: maak, maakHerstel: maakHerstel, oordeel: oordeel, pidsUit: pidsUit, heeftData: heeftData, standGelijk: standGelijk }
  };
})();
