/* ═══════════════════════════════════════════════════════════════════
   pidlane-foutcodes.js — PLFoutcodes: foutcodes en keuringsstatus
   ───────────────────────────────────────────────────────────────────
   WAAROM ER EEN TWEEDE FOUTCODESCHERM IS (26-09-2026)

   Het bestaande DTC-tabblad (scanDTC/clearDTC in pidlane-graph.js) is
   het eerste wat een monteur of klant opent, en het is het dunst
   uitgewerkte scherm van de app:

     • het leest alleen mode 03 — bevestigde codes. Een storing die zich
       aan het opbouwen is (07, pending) en een code die je niet kúnt
       wissen (0A, permanent) ziet de gebruiker niet;
     • het freeze frame — de toestand van de motor op het moment van de
       storing — bestaat alleen in PLMon, en alleen voor codes die tíjdens
       de sessie ontstaan. Voor codes die er al stonden: nooit;
     • de keuringsstatus (readiness) wordt nergens getoond; van 0101 leest
       de app alleen het MIL-bit;
     • "Wis codes" vraagt confirm(), stuurt 04, kijkt NIET of er 44
       terugkomt en maakt de lijst hoe dan ook leeg. Weigert de ECU (motor
       draait), dan ziet de gebruiker toch "geen codes".

   Dit bestand bouwt hoe het wél hoort, als eigen venster naast het oude.
   Er is niets weggehaald: werkt dit, dan kunnen de andere plekken hierop
   overstappen.

   HOE HET WISSEN HOORT

   Wissen is de enige schrijfactie van de app, en de enige die iets
   onherroepelijk weggooit: de codes, het freeze frame, de readiness-
   monitors én de teller "afstand sinds wissen". Daarom:

     1. eerst uitlezen — zonder verse uitlezing is er geen wisknop;
     2. laten zien wat er verloren gaat, met de uitlezing om te bewaren;
     3. poorten die de app zélf kan meten: contact aan, motor uit (010C),
       stilstand (010D), niet op afstand, verbonden;
     4. 04 sturen en het antwoord LEZEN: 44 = gewist, 7F 04 xx = geweigerd
       mét reden, niets = onbekend;
     5. altijd opnieuw uitlezen en voor/na naast elkaar zetten. Een code die
       meteen terugkomt is nog actief; een permanente code blijft staan tot
       de ECU zelf de reparatie heeft bevestigd — dat is geen fout.

   WAT HIER PUUR IS EN WAT NIET

   parseDtc, parseReadiness, oordeelReadiness, wisUitslag, magWissen en
   vergelijk zijn pure functies: test-foutcodes.js laadt dit bestand met
   vm en toetst ze tegen pidlane-data.js. Alles wat de bus raakt loopt
   via één `stuur(cmd, ms)`, zodat de test een nep-ECU kan aanbieden en
   de demomodus een gesimuleerde auto.

   Laadvolgorde: ná pidlane-bt.js (sendCmd, dtcInfo), pidlane-data.js
   (withBus, ALL_PID_DEFS) en pidlane-diagbundel.js (splitBatchResponse).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CFG = {
    cmdTimeoutMs: 6000,     // 03/07/0A: meerdere ECU's, soms multiframe
    pidTimeoutMs: 3000,
    wisTimeoutMs: 8000,     // 04: sommige ECU's doen er seconden over
    naWissenMs: 1500,       // de ECU even laten bijkomen vóór het na-uitlezen
    busWachtMs: 6000,
    scanGeldigMs: 5 * 60 * 1000,  // ouder dan dit: eerst opnieuw uitlezen
    doorMs: 5000                  // niets gevonden na verbinden: zo lang tot Live
  };

  var BRONNEN = [
    { mode: '03', kop: '43', soort: 'bevestigd', label: 'Bevestigd',
      uitleg: 'Storing is vastgesteld; zet meestal het motorlampje aan.' },
    { mode: '07', kop: '47', soort: 'pending', label: 'In afwachting',
      uitleg: 'Eén keer gezien. Komt hij bij een volgende rit terug, dan wordt hij bevestigd.' },
    { mode: '0A', kop: '4A', soort: 'permanent', label: 'Permanent',
      uitleg: 'Niet te wissen. Verdwijnt vanzelf als de ECU na de reparatie zelf vaststelt dat het over is.' }
  ];

  // Freeze-frame-PIDs: mode 02 met dezelfde codering als mode 01, dus de
  // parse komt uit ALL_PID_DEFS — hier staat alleen wélke.
  var FF_PIDS = ['0105', '010C', '010D', '0104', '0111', '0106', '0107'];

  // ── Readiness (J1979, PID 0101 bytes B–D) ─────────────────────────
  // B: bit 0-2 ondersteund (misfire/brandstof/onderdelen), bit 3 = diesel,
  //    bit 4-6 NIET klaar. C: ondersteund, D: NIET klaar — per bit.
  var CONTINU = [
    { id: 'misfire', naam: 'Ontstekingsfouten (misfire)' },
    { id: 'brandstof', naam: 'Brandstofsysteem' },
    { id: 'onderdelen', naam: 'Overige onderdelen' }
  ];
  var MON_VONK = ['Katalysator', 'Verwarmde katalysator', 'Verdampingssysteem (EVAP)',
    'Secundaire lucht', 'Airco-koudemiddel', 'Lambdasonde', 'Lambdasondeverwarming', 'EGR / VVT'];
  var MON_DIESEL = ['NMHC-katalysator', 'NOx-nabehandeling (SCR)', null,
    'Laaddruk', null, 'Uitlaatgassensor', 'Roetfilter (DPF)', 'EGR / VVT'];

  var NRC = {
    '11': 'de ECU kent dit commando niet',
    '12': 'niet ondersteund in deze vorm',
    '22': 'voorwaarden niet juist — meestal draait de motor',
    '31': 'buiten bereik',
    '33': 'toegang geweigerd (beveiliging)',
    '78': 'de ECU is nog bezig'
  };

  var esc = function (x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var pauze = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function diag(msg, lvl) {
    try { if (typeof btDiag === 'function') btDiag('[foutcodes] ' + msg, lvl || 'info'); }
    catch (e) { console.warn('PLFoutcodes: btDiag faalde', e); }
  }

  // ════════════════════════════════════════════════════════════════
  //  PURE FUNCTIES
  // ════════════════════════════════════════════════════════════════

  /* Ruwe ELM-tekst → berichten. Eén bericht = één antwoord van één ECU.
     Multiframe (ISO-TP, meer dan 2 codes op CAN) ziet er zo uit:
        00A
        0: 43 04 01 71 04
        1: 20 01 33 03 00 00 00
     De oude parser las per regel en zocht '43' — bij multiframe mist hij
     dan alles na frame 0. Hier worden de frames eerst aan elkaar gezet en
     op de opgegeven lengte afgekapt. */
  function berichten(raw) {
    var uit = [];
    var huidig = null;
    String(raw || '').split(/[\r\n]+/).forEach(function (r) {
      var l = r.replace(/>/g, '').trim().toUpperCase();
      if (!l || /SEARCHING|BUS INIT|^OK$/.test(l)) return;
      var ff = l.match(/^([0-9A-F]{3})$/);
      if (ff) { huidig = { hex: '', lengte: parseInt(ff[1], 16) }; uit.push(huidig); return; }
      var fr = l.match(/^[0-9A-F]:\s*(.*)$/);
      if (fr && huidig) { huidig.hex += fr[1].replace(/[^0-9A-F]/g, ''); return; }
      huidig = null;
      uit.push({ hex: l.replace(/[^0-9A-F]/g, ''), lengte: null });
    });
    uit.forEach(function (b) { if (b.lengte != null) b.hex = b.hex.slice(0, b.lengte * 2); });
    return uit.filter(function (b) { return b.hex.length; });
  }

  function woordNaarCode(w) {
    return ['P', 'C', 'B', 'U'][(w >> 14) & 3] + ((w >> 12) & 3) +
      ((w >> 8) & 0xF).toString(16).toUpperCase() +
      ('0' + (w & 0xFF).toString(16).toUpperCase()).slice(-2);
  }

  function isFoutTekst(raw) {
    return /ERROR|UNABLE|STOPPED|BUFFER|CAN ERROR|\?/.test(String(raw || '').toUpperCase());
  }

  /* → null  : geen bruikbaar antwoord (leeg, ERROR, ?) — "niet gelezen"
     → []    : NO DATA of een antwoord zonder codes — "gelezen, leeg"
     → [...] : de codes, uniek, in volgorde van binnenkomst
     Het onderscheid tussen null en [] is het hele punt: "niet gelezen" mag
     nooit als "geen foutcodes" in beeld komen (#218). */
  function parseDtc(raw, kop, isCAN) {
    var t = String(raw || '').toUpperCase();
    if (!t.trim()) return null;
    if (/NO DATA/.test(t)) return [];
    if (isFoutTekst(t)) return null;
    var codes = [], gezien = false;
    berichten(t).forEach(function (b) {
      var hex = b.hex, i = -1;
      if (hex.indexOf(kop) === 0) i = 0;
      else if (/^[0-9A-F]{3}/.test(hex) && hex.indexOf(kop, 3) === 3) i = 3;      // header 7E8
      else if (/^[0-9A-F]{3}/.test(hex) && hex.indexOf(kop, 5) === 5) i = 5;      // header + PCI
      if (i < 0) return;
      gezien = true;
      var body = hex.slice(i + 2);
      if (isCAN && body.length >= 2) {
        var n = parseInt(body.slice(0, 2), 16);
        if (n >= 0 && body.length - 2 >= n * 4) body = body.slice(2, 2 + n * 4);
        else body = body.slice(2);
      }
      for (var j = 0; j + 4 <= body.length; j += 4) {
        var w = parseInt(body.slice(j, j + 4), 16);
        if (!w || isNaN(w)) continue;
        var c = woordNaarCode(w);
        if (codes.indexOf(c) < 0) codes.push(c);
      }
    });
    return gezien ? codes : null;
  }

  /* bytesPerEcu: [[A,B,C,D], ...] — elke ECU die op 0101 antwoordde.
     Samengevoegd: een monitor is ondersteund als één ECU hem draagt, en
     niet klaar als één ondersteunende ECU hem niet klaar meldt. */
  function parseReadiness(bytesPerEcu) {
    var lijst = (bytesPerEcu || []).filter(function (b) { return b && b.length >= 4; });
    if (!lijst.length) return null;
    var mil = false, aantal = 0, diesel = false;
    lijst.forEach(function (b) {
      if (b[0] & 0x80) mil = true;
      aantal = Math.max(aantal, b[0] & 0x7F);
      if (b[1] & 0x08) diesel = true;
    });
    var mons = [];
    CONTINU.forEach(function (m, bit) {
      var ond = lijst.some(function (b) { return b[1] & (1 << bit); });
      var niet = lijst.some(function (b) { return (b[1] & (1 << bit)) && (b[1] & (1 << (bit + 4))); });
      mons.push({ id: m.id, naam: m.naam, continu: true, ondersteund: ond, klaar: ond ? !niet : null });
    });
    var namen = diesel ? MON_DIESEL : MON_VONK;
    for (var bit = 0; bit < 8; bit++) {
      if (!namen[bit]) continue;
      var ond = lijst.some(function (b) { return b[2] & (1 << bit); });
      var niet = lijst.some(function (b) { return (b[2] & (1 << bit)) && (b[3] & (1 << bit)); });
      mons.push({ id: 'm' + bit, naam: namen[bit], continu: false, ondersteund: ond, klaar: ond ? !niet : null });
    }
    var periodiek = mons.filter(function (m) { return !m.continu && m.ondersteund; });
    return {
      mil: mil, aantal: aantal, brandstof: diesel ? 'diesel' : 'benzine',
      monitors: mons,
      ondersteund: periodiek.length,
      nietKlaar: periodiek.filter(function (m) { return !m.klaar; }).map(function (m) { return m.naam; })
    };
  }

  /* De zin die de gebruiker leest. `sinds` = {km, warm, min} uit 0131/0130/014E,
     elk mag null zijn. Oordeelt niet over "komt hij door de keuring": dat
     hangt af van de keuring. Zegt wat het betekent. */
  function oordeelReadiness(rd, sinds, zelfGewist) {
    if (!rd) return { niveau: 'onbekend', kop: 'Keuringsstatus niet gelezen',
      tekst: 'De auto gaf geen antwoord op 0101. Dat zegt niets over de monitors, alleen dat ze niet gemeten zijn.' };
    sinds = sinds || {};
    var vers = (sinds.km != null && sinds.km < 100) || (sinds.warm != null && sinds.warm < 5);
    var sindsTekst = [];
    if (sinds.km != null) sindsTekst.push(sinds.km + ' km');
    if (sinds.warm != null) sindsTekst.push(sinds.warm + '× warmgedraaid');
    if (!rd.ondersteund) return { niveau: 'onbekend', kop: 'Geen monitors gemeld',
      tekst: 'De ECU meldt geen periodieke monitors. Bij oudere of niet-Europese auto\'s komt dat voor.' };
    if (!rd.nietKlaar.length) return { niveau: 'ok', kop: 'Alle ' + rd.ondersteund + ' monitors klaar',
      tekst: 'De auto heeft al zijn zelftests afgerond sinds het laatste wissen' +
        (sindsTekst.length ? ' (' + sindsTekst.join(', ') + ' geleden)' : '') + '.' };
    var t = rd.nietKlaar.length + ' van ' + rd.ondersteund + ' niet klaar: ' + rd.nietKlaar.join(', ') + '. ';
    if (zelfGewist) t += 'Dat hoort zo: je hebt net gewist. Na een paar ritten (koude start, stationair, constant rijden) ' +
      'staan ze weer op klaar. Blijft er één hangen, dan kan dat systeem zelf een probleem hebben.';
    else if (vers) t += 'Het geheugen is kort geleden gewist (' + sindsTekst.join(', ') + ' geleden) — ' +
      'dat kan een accuwissel of reparatie zijn, maar ook dat er vlak vóór deze uitlezing codes weggepoetst zijn.';
    else t += 'Na wissen of een losgekoppelde accu duurt het meestal een paar ritten (koude start, stationair, ' +
      'constant rijden) voor alles weer klaar staat. Blijft één monitor hangen, dan kan dat systeem zelf een probleem hebben.';
    return { niveau: 'let-op', kop: rd.nietKlaar.length + ' monitor' + (rd.nietKlaar.length === 1 ? '' : 's') + ' niet klaar', tekst: t, vers: vers };
  }

  /* Eén oordeel over de hele uitlezing: het stoplicht bovenaan Check mijn auto
     (29-09-2026). De details eronder blijven wat ze waren; dit is de regel die
     een klant leest voordat hij besluit of hij verder moet kijken.
       rood   — een bevestigde of permanente code, of het motorlampje brandt
       oranje — een code in afwachting, een zelftest die niet klaar is, of een
                soort code die niet gelezen kon worden
       groen  — alles gelezen, niets gevonden, alle zelftests klaar
     "Niet gelezen" is nooit groen: dat is dezelfde regel als in tekenCodes(). */
  function uniek(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function stoplicht(s) {
    if (!s) return { kleur: 'grijs', kop: 'Nog niet uitgelezen', tekst: '' };
    var c = s.codes || {}, g = s.gelezen || {}, rd = s.readiness;
    // Eén code kan bevestigd én permanent zijn (P0420 in de demo): tel hem één keer.
    var vast = uniek([].concat(c.bevestigd || [], c.permanent || [])).length;
    var wacht = (c.pending || []).length;
    var nietKlaar = rd && rd.nietKlaar ? rd.nietKlaar.length : 0;
    var ongelezen = ['bevestigd', 'pending', 'permanent'].filter(function (k) { return !g[k]; }).length;
    var mv = function (n, een, meer) { return n + ' ' + (n === 1 ? een : meer); };
    if (vast || (rd && rd.mil)) {
      return { kleur: 'rood', kop: vast ? mv(vast, 'storing gevonden', 'storingen gevonden') : 'Het motorlampje brandt',
        tekst: 'Hieronder staat wat de auto meldt. Laat de oorzaak zoeken voordat je er lang mee doorrijdt.' };
    }
    if (wacht || nietKlaar || ongelezen) {
      var d = [];
      if (wacht) d.push(mv(wacht, 'code die zich nog moet bevestigen', 'codes die zich nog moeten bevestigen'));
      if (nietKlaar) d.push(mv(nietKlaar, 'zelftest is nog niet klaar', 'zelftests zijn nog niet klaar'));
      if (ongelezen) d.push(mv(ongelezen, 'soort code kon niet gelezen worden', 'soorten codes konden niet gelezen worden'));
      return { kleur: 'oranje', kop: 'Let op', tekst: d.join('; ') + '.' };
    }
    return { kleur: 'groen', kop: 'Alles in orde', tekst: 'Geen foutcodes' + (rd && rd.ondersteund ? ' en alle zelftests zijn klaar.' : '.') };
  }

  /* Mag de automatische check na het verbinden vanzelf door naar Live
     (01-10-2026)? Alleen als er niets te lezen valt dat de klant moet zien:
     alle drie de soorten gelezen, geen enkele code, geen motorlampje. Een
     zelftest die nog niet klaar is houdt hem níét tegen — dat is na een
     losgekoppelde accu heel gewoon, staat in de details en in het rapport, en
     is geen reden om de klant op een readinesslijst te laten landen. */
  function magDoor(s) {
    if (!s || !s.gelezen || !s.codes) return false;
    var g = s.gelezen, c = s.codes;
    if (!g.bevestigd || !g.pending || !g.permanent) return false;
    if ((c.bevestigd || []).length || (c.pending || []).length || (c.permanent || []).length) return false;
    return !(s.readiness && s.readiness.mil);
  }
  /* Zelf op Check mijn auto getikt (10-10-2026, op verzoek van de eigenaar):
     bij groen na 5 s vanzelf terug naar het hoofdscherm. Strenger dan magDoor:
     alleen echt groen. "Let op" (een zelftest die nog niet klaar is) blijft
     staan, want wie zelf tikt, kijkt ook naar die regel. */
  function magTerug(s) { return magDoor(s) && stoplicht(s).kleur === 'groen'; }

  /* Antwoord op 04 → wat er gebeurd is. Géén antwoord is NIET "gewist". */
  function wisUitslag(raw) {
    var t = String(raw || '').toUpperCase();
    var bs = berichten(t).map(function (b) { return b.hex; });
    var weiger = null, ok = false;
    bs.forEach(function (h) {
      // optioneel een CAN-header (7E8) en een PCI-byte (01–07) vóór het antwoord
      var m = h.match(/^(?:[0-9A-F]{3})?(?:0[1-7])?(44|7F04([0-9A-F]{2}))/);
      if (!m) return;
      if (m[1] === '44') ok = true;
      else weiger = m[2];
    });
    if (ok && weiger == null) return { staat: 'bevestigd', tekst: 'De ECU bevestigde het wissen (44).' };
    if (ok) return { staat: 'deels', tekst: 'Eén ECU wiste, een andere weigerde: ' + (NRC[weiger] || 'code ' + weiger) + '.' };
    if (weiger != null) return { staat: 'geweigerd', nrc: weiger,
      tekst: 'De ECU weigerde (7F 04 ' + weiger + '): ' + (NRC[weiger] || 'onbekende reden') + '.' };
    return { staat: 'geen-antwoord', tekst: t.trim() ? 'Onverwacht antwoord: ' + t.trim().slice(0, 40) :
      'Geen antwoord op 04. Of er gewist is, weet de app niet — de uitlezing hieronder zegt het.' };
  }

  /* ctx: {verbonden, demo, remote, rpm, snelheid, scanLeeftijdMs, codesGelezen}
     blokkades = de knop gaat niet aan; waarschuwingen = mag, maar lees dit. */
  function magWissen(ctx) {
    ctx = ctx || {};
    var blok = [], waarsch = [];
    if (ctx.remote) blok.push('Op afstand is de app alleen-lezen. Wissen kan alleen op de telefoon die aan de auto hangt.');
    if (!ctx.verbonden && !ctx.demo) blok.push('Niet verbonden met de adapter.');
    if (ctx.scanLeeftijdMs == null) blok.push('Lees eerst uit — dan zie je wat er verloren gaat.');
    else if (ctx.scanLeeftijdMs > CFG.scanGeldigMs) blok.push('De uitlezing is ouder dan 5 minuten. Lees opnieuw uit.');
    if (ctx.codesGelezen === false) blok.push('De foutcodes zijn niet gelezen. Zonder uitlezing is wissen blind.');
    if (typeof ctx.rpm === 'number' && ctx.rpm > 0) blok.push('De motor draait (' + Math.round(ctx.rpm) + ' tpm). Zet de motor uit en het contact aan.');
    if (typeof ctx.snelheid === 'number' && ctx.snelheid > 0) blok.push('De auto rijdt. Wissen alleen bij stilstand.');
    if (ctx.rpm == null && !ctx.remote && (ctx.verbonden || ctx.demo)) waarsch.push('Het toerental is niet te lezen. Controleer zelf: contact aan, motor uit.');
    return { mag: !blok.length, blokkades: blok, waarschuwingen: waarsch };
  }

  function vergelijk(voor, na) {
    var v = voor || {}, n = na || {};
    var alle = function (s) { return [].concat(s.bevestigd || [], s.pending || [], s.permanent || []); };
    var va = alle(v), nb = alle(n);
    return {
      weg: va.filter(function (c) { return nb.indexOf(c) < 0; }),
      terug: (v.bevestigd || []).filter(function (c) { return (n.bevestigd || []).indexOf(c) >= 0 || (n.pending || []).indexOf(c) >= 0; }),
      permanent: (n.permanent || []).slice(),
      nieuw: nb.filter(function (c) { return va.indexOf(c) < 0; })
    };
  }

  /* Wat er verloren gaat, als lijst zinnen — gebouwd uit de uitlezing zelf. */
  function verlies(s) {
    if (!s) return [];
    var r = [];
    var n = (s.codes.bevestigd || []).length + (s.codes.pending || []).length;
    if (n) r.push(n + ' foutcode' + (n === 1 ? '' : 's') + ' (' + [].concat(s.codes.bevestigd || [], s.codes.pending || []).join(', ') + ')');
    if (s.freeze && s.freeze.code) r.push('het freeze frame van ' + s.freeze.code + ' — de enige momentopname van de motor tijdens de storing');
    if (s.readiness && s.readiness.ondersteund) r.push('de keuringsstatus: alle ' + s.readiness.ondersteund + ' monitors gaan naar "niet klaar"');
    if (s.sinds && s.sinds.km != null) r.push('de teller "afstand sinds wissen" (nu ' + s.sinds.km + ' km) gaat naar 0');
    if (s.sinds && s.sinds.milKm) r.push('de teller "gereden met motorlampje aan" (nu ' + s.sinds.milKm + ' km)');
    return r;
  }

  // ════════════════════════════════════════════════════════════════
  //  BUS
  // ════════════════════════════════════════════════════════════════

  function isCanNu() {
    // plProtocolBits (pidlane-bt.js): 'A5' is automatisch gevonden KWP, geen CAN (#584)
    try { return plProtocolBits((typeof selectedNetwork !== 'undefined' && selectedNetwork && selectedNetwork.id) || '6') > 0; }
    catch (e) { console.warn('PLFoutcodes: protocol onbekend, ga uit van CAN', e); return true; }
  }

  function pidBytes(raw, pid) {
    // Alle ECU's die antwoordden, per regel. splitBatchResponse kent de
    // headers en frame-nummers; hij krijgt één bericht tegelijk.
    var uit = [];
    berichten(raw).forEach(function (b) {
      var hex = b.hex, kop = '41' + pid.slice(2);
      var i = hex.indexOf(kop);
      if (i < 0 || i > 5) return;
      var bytes = [];
      for (var j = i + 4; j + 2 <= hex.length; j += 2) bytes.push(parseInt(hex.slice(j, j + 2), 16));
      if (bytes.length) uit.push(bytes);
    });
    return uit;
  }

  function pidWaarde(raw, pid) {
    var b = pidBytes(raw, pid)[0];
    var def = (typeof ALL_PID_DEFS !== 'undefined') ? ALL_PID_DEFS[pid] : null;
    if (!b || !def || typeof def.parse !== 'function') return null;
    try { var v = def.parse(b); return (typeof v === 'number' && isFinite(v)) ? v : null; }
    catch (e) { console.warn('PLFoutcodes: parse ' + pid + ' faalde', e); return null; }
  }

  function ffWaarde(raw, pid) {
    // Mode 02: 42 PP FF data — dezelfde codering als mode 01.
    var hex = berichten(raw).map(function (b) { return b.hex; }).join('');
    var kop = '42' + pid.slice(2) + '00';
    var i = hex.indexOf(kop);
    if (i < 0) return null;
    var bytes = [];
    for (var j = i + 6; j + 2 <= hex.length; j += 2) bytes.push(parseInt(hex.slice(j, j + 2), 16));
    if (pid === '0102') return bytes.length >= 2 ? ((bytes[0] << 8) | bytes[1]) : null;
    var def = (typeof ALL_PID_DEFS !== 'undefined') ? ALL_PID_DEFS[pid] : null;
    if (!bytes.length || !def || typeof def.parse !== 'function') return null;
    try { return def.parse(bytes); } catch (e) { console.warn('PLFoutcodes: ff ' + pid, e); return null; }
  }

  function echteStuur(cmd, ms) {
    if (typeof sendCmd !== 'function') return Promise.reject(new Error('sendCmd niet beschikbaar'));
    return sendCmd(cmd, ms);
  }

  /* Uitlezen. `stuur` is optioneel (test / demo). Geeft een uitlezing
     terug waarin elk onderdeel zegt óf het gelezen is. */
  async function leesUit(stuur, onStap) {
    stuur = stuur || echteStuur;
    onStap = onStap || function () { };
    var isCAN = stuur.isCAN != null ? stuur.isCAN : isCanNu();
    var s = { tijd: Date.now(), codes: {}, gelezen: {}, readiness: null, sinds: {}, freeze: null, fouten: [] };

    async function vraag(cmd, ms) {
      try { return String(await stuur(cmd, ms) || ''); }
      catch (e) { s.fouten.push(cmd + ': ' + (e.message || e)); diag(cmd + ' faalde: ' + (e.message || e), 'warn'); return ''; }
    }

    onStap('Keuringsstatus (0101)');
    var r01 = await vraag('0101', CFG.pidTimeoutMs);
    s.readiness = parseReadiness(pidBytes(r01, '0101'));

    for (var i = 0; i < BRONNEN.length; i++) {
      var b = BRONNEN[i];
      onStap(b.label + ' (' + b.mode + ')');
      var r = await vraag(b.mode, CFG.cmdTimeoutMs);
      var c = parseDtc(r, b.kop, isCAN);
      s.gelezen[b.soort] = c !== null;
      s.codes[b.soort] = c || [];
    }

    onStap('Sinds het laatste wissen');
    s.sinds.km = pidWaarde(await vraag('0131', CFG.pidTimeoutMs), '0131');
    s.sinds.warm = pidWaarde(await vraag('0130', CFG.pidTimeoutMs), '0130');
    s.sinds.min = pidWaarde(await vraag('014E', CFG.pidTimeoutMs), '014E');
    s.sinds.milKm = pidWaarde(await vraag('0121', CFG.pidTimeoutMs), '0121');

    // Freeze frame alleen als er iets opgeslagen kan zijn: het kost een
    // handvol commando's en zonder bevestigde of pending code is er geen.
    if ((s.codes.bevestigd || []).length || (s.codes.pending || []).length) {
      onStap('Freeze frame (mode 02)');
      var w = ffWaarde(await vraag('020200', CFG.pidTimeoutMs), '0102');
      if (w) {
        s.freeze = { code: woordNaarCode(w), waarden: {} };
        for (var k = 0; k < FF_PIDS.length; k++) {
          var p = FF_PIDS[k];
          var v = ffWaarde(await vraag('02' + p.slice(2) + '00', CFG.pidTimeoutMs), p);
          if (typeof v === 'number' && isFinite(v)) s.freeze.waarden[p] = v;
        }
      }
    }

    onStap('Toerental en snelheid');
    s.rpm = pidWaarde(await vraag('010C', CFG.pidTimeoutMs), '010C');
    s.snelheid = pidWaarde(await vraag('010D', CFG.pidTimeoutMs), '010D');
    return s;
  }

  async function wis(stuur) {
    stuur = stuur || echteStuur;
    var raw = '';
    try { raw = String(await stuur('04', CFG.wisTimeoutMs) || ''); }
    catch (e) { diag('04 faalde: ' + (e.message || e), 'warn'); return { staat: 'geen-antwoord', tekst: 'Versturen mislukte: ' + (e.message || e) }; }
    var u = wisUitslag(raw);
    u.ruw = raw.trim().slice(0, 60);
    diag('04 → ' + u.staat + ' (' + u.ruw + ')', u.staat === 'bevestigd' ? 'ok' : 'warn');
    return u;
  }

  // ── demo: een gesimuleerde auto met iets om te laten zien ─────────
  // `gezond`: alles klaar en geen codes, voor de demo-auto's zonder storing.
  function demoStuur(gezond) {
    var gewist = false;
    var f = function (cmd) {
      var A = {
        '0101': gewist ? '41 01 00 07 65 65' : '41 01 82 07 65 04',
        '03': gewist ? '43 00' : '43 02 01 71 04 20',
        '07': gewist ? '47 00' : '47 01 03 01',
        '0A': '4A 01 04 20',
        '0131': gewist ? '41 31 00 00' : '41 31 0B B8',
        '0130': gewist ? '41 30 00' : '41 30 FF',
        '014E': gewist ? '41 4E 00 00' : '41 4E 12 34',
        '0121': gewist ? '41 21 00 00' : '41 21 00 2A',
        '020200': '42 02 00 01 71',
        '020500': '42 05 00 7B', '020C00': '42 0C 00 0C 80', '020D00': '42 0D 00 00',
        '020400': '42 04 00 40', '021100': '42 11 00 22', '020600': '42 06 00 99', '020700': '42 07 00 A0',
        '010C': '41 0C 00 00', '010D': '41 0D 00'
      };
      if (gezond) Object.assign(A, { '0101': '41 01 00 07 65 00', '03': '43 00', '07': '47 00', '0A': '4A 00', '0121': '41 21 00 00' });
      if (cmd === '04') { gewist = true; return pauze(600).then(function () { return '44'; }); }
      if ((gewist || gezond) && /^02/.test(cmd)) return pauze(80).then(function () { return 'NO DATA'; });
      return pauze(120).then(function () { return A[cmd] || 'NO DATA'; });
    };
    f.isCAN = true;
    return f;
  }

  // ════════════════════════════════════════════════════════════════
  //  VENSTER
  // ════════════════════════════════════════════════════════════════

  var _st = { door: null, doorGewild: false, scan: null, voor: null, na: null, uitslag: null, bezig: false, stap: '', fout: null, akkoord: false, fase: 'lijst' };
  var _demo = null;

  function isDemo() { try { return typeof demoMode !== 'undefined' && !!demoMode; } catch (e) { return false; } }
  function isVerbonden() { try { return typeof connected !== 'undefined' && !!connected; } catch (e) { return false; } }
  function isRemote() { return !!window._remoteVehicleMode; }
  function stuurNu() { if (isDemo()) { _demo = _demo || demoStuur(window._demoStoring === false); return _demo; } return echteStuur; }

  /* Een andere auto: de uitlezing en de demo-ECU van de vorige weg. */
  function vergeet() { _demo = null; _st.scan = _st.voor = _st.na = _st.uitslag = _st.fout = null; _st.fase = 'lijst'; }

  function info(code) {
    try { if (typeof dtcInfo === 'function') return dtcInfo(code) || {}; }
    catch (e) { console.warn('PLFoutcodes: dtcInfo faalde voor ' + code, e); }
    return {};
  }

  function metBus(werk) {
    if (isDemo()) return werk();
    if (typeof withBus === 'function') return withBus('foutcodes', werk, CFG.busWachtMs);
    return werk();
  }

  function ctxNu() {
    var s = _st.scan;
    return {
      verbonden: isVerbonden(), demo: isDemo(), remote: isRemote(),
      rpm: s ? s.rpm : null, snelheid: s ? s.snelheid : null,
      scanLeeftijdMs: s ? Date.now() - s.tijd : null,
      codesGelezen: s ? !!s.gelezen.bevestigd : null
    };
  }

  var CSS =
    '#plFcOv{position:fixed;inset:0;z-index:var(--z-modal,9600);background:rgba(8,11,17,.92);display:flex;align-items:flex-start;justify-content:center;padding:16px 16px calc(16px + var(--pl-sab,0px));overflow-y:auto}' +
    '#plFcOv .fc-doos{background:var(--sur2);border:1px solid var(--bd);border-radius:14px;padding:14px;max-width:520px;width:100%;margin-top:calc(8px + var(--pl-sat,0px));font-family:var(--f)}' +
    '#plFcOv .fc-kop{display:flex;align-items:center;gap:9px}' +
    '#plFcOv .fc-t{font:800 16px var(--f);color:var(--tx)}' +
    '#plFcOv .fc-x{margin-left:auto;background:var(--sur);color:var(--tx2);border:1px solid var(--bd);border-radius:8px;width:34px;height:34px;font:700 15px var(--f);cursor:pointer}' +
    '#plFcOv .fc-sub{font-size:13.5px;color:var(--tx2);margin:2px 0 12px}' +
    '#plFcOv .fc-blok{background:var(--sur);border:1px solid var(--bd);border-radius:11px;padding:11px 12px;margin-bottom:10px}' +
    '#plFcOv .fc-bh{display:flex;align-items:center;gap:8px;font:800 14px var(--f);color:var(--tx);margin-bottom:6px}' +
    '#plFcOv .fc-bh .fc-n{margin-left:auto;font:700 12px var(--f);color:var(--tx3)}' +
    '#plFcOv .fc-uitleg{font-size:12.5px;color:var(--tx2);margin-bottom:7px}' +
    '#plFcOv .fc-code{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--bd)}' +
    '#plFcOv .fc-code:first-of-type{border-top:0}' +
    '#plFcOv .fc-plan{margin-top:6px;font-size:12.5px;color:var(--tx2)} #plFcOv .fc-plan summary{cursor:pointer;font-weight:700;color:var(--tx)} #plFcOv .fc-plan ol{margin:6px 0 4px 18px;padding:0} #plFcOv .fc-plan li{margin:2px 0} #plFcOv .fc-plan-n{font-size:11.5px;color:var(--tx3)}' +
    '#plFcOv .fc-kost{margin-top:6px;padding:7px 10px;border-radius:9px;border:1px solid rgba(56,189,248,.35);background:rgba(56,189,248,.08);color:var(--tx);font-family:var(--f);font-size:12.5px;font-weight:700;cursor:pointer;text-align:left}' +
    '#plFcOv .fc-cc{font:800 14px ui-monospace,monospace;color:var(--tx);min-width:56px}' +
    '#plFcOv .fc-cd{font-size:13.5px;color:var(--tx)} #plFcOv .fc-cb{font-size:12.5px;color:var(--tx2);margin-top:2px}' +
    '#plFcOv .fc-leeg{font-size:13px;color:var(--tx2)} #plFcOv .fc-ok{color:var(--gr,#22c55e)} #plFcOv .fc-let{color:var(--or,#f59e0b)} #plFcOv .fc-rood{color:var(--rd,#ef4444)}' +
    '#plFcOv .fc-mon{display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-size:13px;color:var(--tx2)}' +
    '#plFcOv .fc-mon .fc-nvt{color:var(--tx3)}' +
    '#plFcOv .fc-ff{display:grid;grid-template-columns:1fr auto;gap:3px 10px;font-size:13px;color:var(--tx2)}' +
    '#plFcOv .fc-knoppen{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}' +
    '#plFcOv .fc-k{flex:1 1 140px;padding:12px 12px;border-radius:10px;border:1px solid var(--bd);background:var(--sur);color:var(--tx);font:700 14px var(--f);cursor:pointer}' +
    '#plFcOv .fc-k.hoofd{background:var(--bl,#3b82f6);border-color:var(--bl,#3b82f6);color:#fff}' +
    '#plFcOv .fc-k.gevaar{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.5);color:var(--rd,#ef4444)}' +
    '#plFcOv .fc-k:disabled{opacity:.45;cursor:not-allowed}' +
    '#plFcOv ul{margin:4px 0 0 18px;padding:0;font-size:13px;color:var(--tx2)} #plFcOv li{margin:3px 0}' +
    '#plFcOv .fc-vink{display:flex;gap:9px;align-items:flex-start;font-size:13px;color:var(--tx2);margin:10px 0}' +
    '#plFcOv .fc-vink input{width:18px;height:18px;margin-top:1px}' +
    '#plFcOv .fc-melding{font-size:13px;padding:9px 11px;border-radius:9px;margin-bottom:10px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.4);color:var(--tx2)}' +
    '#plFcOv .fc-melding.rood{background:rgba(239,68,68,.1);border-color:rgba(239,68,68,.45)}' +
    '#plFcOv .fc-melding.groen{background:rgba(34,197,94,.1);border-color:rgba(34,197,94,.45)}' +
    // Check mijn auto (29-09-2026): het oordeel bovenaan en de details eronder.
    '#plFcOv .fc-oordeel{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:14px;margin-bottom:12px;border:1px solid var(--bd);background:var(--sur)}' +
    '#plFcOv .fc-lamp{flex:0 0 18px;width:18px;height:18px;border-radius:50%;margin-top:3px;background:var(--tx3)}' +
    '#plFcOv .fc-oordeel.groen .fc-lamp{background:var(--gn,#22c55e);box-shadow:0 0 0 4px var(--gns,rgba(34,197,94,.18))}' +
    '#plFcOv .fc-oordeel.oranje .fc-lamp{background:var(--or,#f59e0b);box-shadow:0 0 0 4px var(--ors,rgba(245,158,11,.18))}' +
    '#plFcOv .fc-oordeel.rood .fc-lamp{background:var(--rd,#ef4444);box-shadow:0 0 0 4px var(--rds,rgba(239,68,68,.18))}' +
    '#plFcOv .fc-oordeel.groen{border-color:var(--gn,#22c55e)} #plFcOv .fc-oordeel.oranje{border-color:var(--or,#f59e0b)} #plFcOv .fc-oordeel.rood{border-color:var(--rd,#ef4444)}' +
    '#plFcOv .fc-ok-kop{font:800 17px var(--f);color:var(--tx);margin-bottom:3px}' +
    '#plFcOv .fc-ok-tekst{font-size:14px;line-height:1.45;color:var(--tx2)}' +
    '#plFcOv .fc-kort{margin:0 0 12px;padding:0;list-style:none}' +
    '#plFcOv .fc-kort li{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--bd);font-size:14px;color:var(--tx)}' +
    '#plFcOv .fc-kort li:first-child{border-top:0}' +
    '#plFcOv .fc-kort b{font:800 14px ui-monospace,monospace;min-width:58px}' +
    '#plFcOv .fc-nu{font:800 12px var(--f);letter-spacing:.06em;text-transform:uppercase;color:var(--tx2);margin:4px 0 8px}' +
    '#plFcOv details.fc-det{margin:12px 0}' +
    '#plFcOv details.fc-det>summary{cursor:pointer;font:700 14px var(--f);color:var(--tx2);padding:10px 2px;list-style-position:inside}' +
    '#plFcOv details.fc-det[open]>summary{margin-bottom:8px}' +
    '#plFcOv .fc-soort{font-style:normal;color:var(--tx2)}' +
    // Door naar Live (01-10-2026): de balk loopt leeg in CFG.doorMs.
    '#plFcOv .fc-door{border:1px solid var(--bd);border-radius:12px;padding:11px 12px 12px;margin-bottom:12px;background:var(--sur)}' +
    '#plFcOv .fc-door-t{font:700 14px var(--f);color:var(--tx);margin-bottom:8px}' +
    '#plFcOv .fc-door-balk{height:6px;border-radius:3px;background:var(--bd);overflow:hidden;margin-bottom:10px}' +
    '#plFcOv .fc-door-balk>i{display:block;height:100%;width:100%;background:var(--bl,#3b82f6);transform-origin:left;animation:plFcDoor linear forwards}' +
    '@keyframes plFcDoor{from{transform:scaleX(1)}to{transform:scaleX(0)}}' +
    '@media (prefers-reduced-motion:reduce){#plFcOv .fc-door-balk>i{animation:none}}';

  function zorgCss() {
    if (document.getElementById('plFcCss')) return;
    var st = document.createElement('style');
    st.id = 'plFcCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* opties.auto: geopend door PLNav.naVerbinding(), niet door een tik op de
     knop. Dan gaat het venster bij niets gevonden door naar Live. Tot
     10-10-2026 bleef het bij een eigen tik staan ("wie zelf tikt wil de
     uitslag lezen"); de eigenaar wil ook dan bij groen na 5 s terug naar het
     hoofdscherm — "Blijf hier" en elke aanraking houden het tegen. */
  function open(opties) {
    opties = opties || {};
    zorgCss();
    var ov = document.getElementById('plFcOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'plFcOv';
      ov.innerHTML = '<div class="fc-doos"><div class="fc-kop"><div class="fc-t">🩺 Check mijn auto</div>' +
        '<button class="fc-x" aria-label="Sluiten" onclick="PLFoutcodes.sluit()">✕</button></div>' +
        '<div class="fc-sub">Foutcodes en keuringsstatus, in ongeveer een halve minuut.</div>' +
        '<div id="plFcBody"></div></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click', function (e) { if (e.target === ov) sluit(); });
      // Elke aanraking in het venster — scrollen, details openen, een knop —
      // betekent "ik kijk hier": dan gaat het aftellen niet door.
      ov.addEventListener('pointerdown', function (e) {
        if (_st.door && !(e.target.closest && e.target.closest('.fc-door'))) stopDoor();
      });
    }
    stopDoor(true);
    _st.doorDoel = opties.auto ? 'live' : 'thuis';
    // Een opstart (PLOpstart, 27-10-2026) gaat ook in de garagemodus door:
    // bulk en waak zetten die aan, en dan kwam een klant nooit meer vanzelf
    // op Live.
    _st.doorGewild = !isGarage() || !!opties.opstart;
    ov.style.display = 'flex';
    _st.fase = 'lijst';
    teken();
    nietBedekt(ov);
    // Verbonden en nog niets gelezen: meteen uitlezen — dat is waarvoor je
    // dit venster opent.
    if (!_st.scan && !_st.bezig && (isVerbonden() || isDemo()) && !isRemote()) scan();
  }

  /* #714: op de telefoon "deed de knop niets" terwijl hij in Chromium het
     venster opent. Ligt er iets over het venster, dan zeggen we dat (met de
     naam van wat erboven ligt) en zetten we het venster erboven. */
  function nietBedekt(ov) {
    // Wat pas ná het openen verscheen (Alle stuurapparaten, snel getikt) hoort
    // er juist boven te liggen (24-12-2026).
    var al = Array.prototype.slice.call(document.body.children);
    setTimeout(function () {
      try {
        var d = ov.querySelector('.fc-doos'); if (!d || ov.style.display !== 'flex') return;
        var q = d.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + Math.min(20, q.height / 2));
        if (!t || t.closest('#plFcOv')) return;
        var top = t; while (top.parentElement && top.parentElement !== document.body) top = top.parentElement;
        if (top.parentElement === document.body && al.indexOf(top) < 0) return;
        var w = t.closest('[id]'), naam = w ? '#' + w.id : t.tagName, z = 0;
        for (var e = t; e && e !== document.body; e = e.parentElement) { var zi = parseInt(getComputedStyle(e).zIndex, 10); if (zi > z) z = zi; }
        console.warn('PLFoutcodes: het checkvenster lag onder ' + naam + ' (z ' + z + ') — erboven gezet');
        ov.style.zIndex = String(Math.max(9600, z + 1));
      } catch (e) { console.warn('PLFoutcodes: bedekking van het checkvenster niet te bepalen', e); }
    }, 250);
  }

  function sluit() {
    stopDoor(true);
    var ov = document.getElementById('plFcOv');
    if (ov) ov.style.display = 'none';
  }

  /* Een verse uitlezing vastleggen: in de staat, het rapportarchief en Mijn
     voertuigen. Eén plek voor scan() en scanStil(), zodat een stille
     uitlezing na het verbinden (PLStrook) hetzelfde achterlaat. */
  function neemScan(s) {
    _st.scan = s;
    try { if (typeof registerSessionReport === 'function') registerSessionReport({ type: 'dtc', title: 'Foutcodes & keuringsstatus', text: alsTekst(s) }); }
    catch (e) { console.warn('PLFoutcodes: archiveren faalde', e); }
    // Mijn voertuigen: codes worden issues, keuringsstatus gaat in de status.
    try { if (window.PLGarage && PLGarage.foutcodes) PLGarage.foutcodes({ bevestigd: s.codes.bevestigd, pending: s.codes.pending, permanent: s.codes.permanent, gelezen: s.gelezen, readiness: s.readiness }); }
    catch (e) { console.warn('PLFoutcodes: doorgeven aan Mijn voertuigen faalde', e); }
  }
  /* Zonder venster, na het verbinden (PLStrook, 08-11-2026). Wel vastgelegd,
     anders zou de check van die dag nergens staan. Null bij een fout. */
  async function scanStil() {
    if (_st.bezig) return null;
    _st.bezig = true;
    try {
      var s = await metBus(function () { return leesUit(stuurNu()); });
      neemScan(s);
      return s;
    } catch (e) {
      console.warn('PLFoutcodes.scanStil', e);
      return null;
    } finally { _st.bezig = false; }
  }

  async function scan() {
    if (_st.bezig) return;
    stopDoor(true);
    _st.bezig = true; _st.fout = null; _st.stap = 'verbinden…';
    teken();
    try {
      var s = await metBus(function () {
        return leesUit(stuurNu(), function (t) { _st.stap = t; teken(); });
      });
      neemScan(s);
      if (_st.doorGewild && (_st.doorDoel === 'thuis' ? magTerug(s) : magDoor(s))) startDoor();
      _st.doorGewild = false;   // één keer: opnieuw uitlezen is een eigen keuze
      return s;
    } catch (e) {
      _st.fout = 'Uitlezen mislukt: ' + (e.message || e);
      console.warn('PLFoutcodes.scan', e);
      return null;
    } finally {
      _st.bezig = false; _st.stap = '';
      teken();
    }
  }

  // ── Door naar Live ─────────────────────────────────────────────────
  var _doorTimer = null;
  /* Wat er met de balk gebeurde, deze sessie (#376). Gestart: de check opende
     vanzelf en vond niets. Vanzelf: de balk liep leeg en de app ging door.
     Knop: "Nu naar Live". Gestopt: een aanraking, "Blijf hier", sluiten of
     opnieuw uitlezen. Voor de meetopdracht: is 5 s lang genoeg om "Alles in
     orde" te lezen, of grijpt de bestuurder steeds in? */
  var _door = { gestart: 0, vanzelf: 0, knop: 0, gestopt: 0 };
  function startDoor() {
    _door.gestart++;
    _st.door = { start: Date.now(), ms: CFG.doorMs };
    _doorTimer = setTimeout(function () { naarLive('vanzelf'); }, CFG.doorMs);
  }
  // stil: alleen opruimen, niet opnieuw tekenen (het venster gaat dicht of
  // wordt toch al opnieuw getekend).
  function stopDoor(stil, hoe) {
    if (_doorTimer) { clearTimeout(_doorTimer); _doorTimer = null; }
    if (!_st.door) return;
    _door[hoe === 'vanzelf' || hoe === 'knop' ? hoe : 'gestopt']++;
    _st.door = null;
    if (!stil) teken();
  }
  function naarLive(hoe) {
    stopDoor(true, hoe === 'vanzelf' ? 'vanzelf' : 'knop');
    sluit();
    if (_st.doorDoel === 'thuis') {
      try { if (typeof goHome === 'function') goHome(); }
      catch (e) { console.warn('PLFoutcodes: terug naar het hoofdscherm mislukt', e); }
      return;
    }
    try {
      openLiveView();
      setPidView('visueel');
    } catch (e) { console.warn('PLFoutcodes: door naar Live mislukt', e);
      if (typeof showToast === 'function') showToast('Live opent nu niet — tik onderin op Live'); }
  }
  function tekenDoor() {
    var d = _st.door;
    // Na een hertekening loopt de balk verder waar hij was, niet opnieuw vol.
    var al = Math.min(d.ms, Date.now() - d.start);
    var thuis = _st.doorDoel === 'thuis';
    return '<div class="fc-door" role="status"><div class="fc-door-t">' + (thuis ? 'Je gaat zo terug naar het hoofdscherm' : 'Je gaat zo door naar Live') + '</div>' +
      '<div class="fc-door-balk"><i style="animation-duration:' + d.ms + 'ms;animation-delay:-' + al + 'ms"></i></div>' +
      '<div class="fc-knoppen"><button class="fc-k hoofd" onclick="PLFoutcodes._naarLive()">' + (thuis ? 'Nu terug' : 'Nu naar Live') + '</button>' +
      '<button class="fc-k" onclick="PLFoutcodes._blijf()">Blijf hier</button></div></div>';
  }

  function naarWissen() {
    stopDoor(true);
    _st.fase = 'wissen'; _st.akkoord = false; _st.uitslag = null; _st.voor = null; _st.na = null;
    teken();
  }

  async function voerWisUit() {
    var m = magWissen(ctxNu());
    if (!m.mag || !_st.akkoord || _st.bezig) return;
    _st.bezig = true; _st.stap = 'foutcodes wissen (04)…'; _st.voor = _st.scan;
    teken();
    try {
      await metBus(async function () {
        var st = stuurNu();
        // Toerental op het laatste moment opnieuw: de uitlezing kan minuten
        // oud zijn en in de tussentijd kan iemand gestart hebben.
        var rpm = pidWaarde(String(await st('010C', CFG.pidTimeoutMs) || ''), '010C');
        if (typeof rpm === 'number' && rpm > 0) {
          _st.uitslag = { staat: 'geblokkeerd', tekst: 'De motor draait nu (' + Math.round(rpm) + ' tpm). Niets verstuurd.' };
          return;
        }
        _st.uitslag = await wis(st);
        _st.stap = 'opnieuw uitlezen…'; teken();
        await pauze(CFG.naWissenMs);
        _st.na = await leesUit(st, function (t) { _st.stap = 'na het wissen: ' + t; teken(); });
        _st.scan = _st.na;
      });
      try { if (typeof log === 'function') log('Foutcodes wissen: ' + (_st.uitslag && _st.uitslag.staat), _st.uitslag && _st.uitslag.staat === 'bevestigd' ? 'ok' : 'warn'); }
      catch (e) { console.warn('PLFoutcodes: log faalde', e); }
    } catch (e) {
      _st.uitslag = { staat: 'fout', tekst: 'Wissen liep niet af: ' + (e.message || e) };
      console.warn('PLFoutcodes.wis', e);
    } finally {
      _st.bezig = false; _st.stap = ''; _st.fase = 'na';
      teken();
    }
  }

  function bewaar() {
    var s = _st.scan;
    if (!s) return;
    var tekst = alsTekst(s);
    try {
      // Elke keer een andere naam (#326): zie plBestandsnaam().
      var basis = (typeof plBestandsnaam === 'function') ? plBestandsnaam('foutcodes') : 'PidLane-foutcodes-' + Date.now();
      if (typeof plOpslaan === 'function') { plOpslaan(basis, tekst, { titel: 'Foutcodes & keuringsstatus' }); return; }
      if (typeof download === 'function') { download(basis + '.txt', tekst); return; }
    } catch (e) { console.warn('PLFoutcodes: opslaan faalde', e); }
    try { if (typeof showToast === 'function') showToast('Opslaan is hier niet beschikbaar'); } catch (e) { console.warn(e); }
  }

  function alsTekst(s) {
    var v = {};
    try { if (typeof getVehicle === 'function') v = getVehicle() || {}; } catch (e) { console.warn('PLFoutcodes: voertuig onbekend', e); }
    var r = ['PidLane — Foutcodes & keuringsstatus', 'Datum: ' + new Date(s.tijd).toLocaleString('nl')];
    if (v.merk) r.push('Voertuig: ' + [v.merk, v.model, v.year].filter(Boolean).join(' '));
    BRONNEN.forEach(function (b) {
      r.push('', '=== ' + b.label.toUpperCase() + ' (mode ' + b.mode + ') ===');
      if (!s.gelezen[b.soort]) { r.push(' niet gelezen'); return; }
      if (!s.codes[b.soort].length) { r.push(' geen'); return; }
      s.codes[b.soort].forEach(function (c) { r.push(' ' + c + ' — ' + (info(c).desc || '?')); });
    });
    r.push('', '=== FREEZE FRAME ===');
    if (s.freeze) {
      r.push(' veroorzaakt door ' + s.freeze.code);
      Object.keys(s.freeze.waarden).forEach(function (p) {
        var d = (typeof ALL_PID_DEFS !== 'undefined' && ALL_PID_DEFS[p]) || {};
        r.push(' ' + (d.name || p) + ': ' + fmt(s.freeze.waarden[p]) + ' ' + (d.unit || ''));
      });
    } else r.push(' geen');
    r.push('', '=== KEURINGSSTATUS ===');
    var o = oordeelReadiness(s.readiness, s.sinds);
    r.push(' ' + o.kop + '. ' + o.tekst);
    if (s.readiness) s.readiness.monitors.filter(function (m) { return m.ondersteund; }).forEach(function (m) {
      r.push(' ' + (m.klaar ? '[klaar]      ' : '[niet klaar] ') + m.naam);
    });
    var adv = softwareAdvies(s);
    if (adv.length) {
      r.push('', '=== MOGELIJK SOFTWARE, GEEN KAPOT ONDERDEEL ===');
      adv.forEach(function (a) {
        r.push(' ' + a.naam + (a.sterkte === 'zwak' ? ' (zwakke aanwijzing)' : ''),
          '  waarom: ' + a.bewijs.join('; '), '  ' + a.inleren);
        if (a.tools.length) r.push('  software voor dit merk: ' + a.tools.join(', '));
        if (a.waarschuwing) r.push('  let op: ' + a.waarschuwing);
      });
    }
    // De andere stuurapparaten (PLUds), als die in dezelfde zit gelezen zijn:
    // een uitlezing van gisteren hoort niet onder de codes van vandaag.
    var u = (window.PLUds && typeof PLUds.laatste === 'function') ? PLUds.laatste() : null;
    if (u && Math.abs(u.tijd - s.tijd) < 30 * 60000) {
      r.push('', '=== ALLE STUURAPPARATEN (UDS 19 02) ===');
      PLUds.alsTekst(u).forEach(function (l) { r.push(' ' + l); });
    }
    r.push('', '=== SINDS HET LAATSTE WISSEN ===',
      ' afstand: ' + (s.sinds.km != null ? s.sinds.km + ' km' : 'onbekend'),
      ' warmgedraaid: ' + (s.sinds.warm != null ? s.sinds.warm + '×' : 'onbekend'),
      ' met motorlampje aan: ' + (s.sinds.milKm != null ? s.sinds.milKm + ' km' : 'onbekend'));
    return r.join('\n');
  }

  function fmt(v) { return (Math.round(v * 10) / 10).toLocaleString('nl'); }

  function tekenCodes(s, b) {
    var h = '<div class="fc-blok"><div class="fc-bh">' +
      (b.soort === 'bevestigd' ? '🔴' : b.soort === 'pending' ? '🟠' : '🔒') + ' ' + esc(b.label) +
      '<span class="fc-n">mode ' + b.mode + '</span></div><div class="fc-uitleg">' + esc(b.uitleg) + '</div>';
    if (!s.gelezen[b.soort]) return h + '<div class="fc-leeg fc-let">Niet gelezen — de auto gaf geen bruikbaar antwoord. Dat is níét hetzelfde als "geen codes".</div></div>';
    if (!s.codes[b.soort].length) return h + '<div class="fc-leeg fc-ok">Geen</div></div>';
    s.codes[b.soort].forEach(function (c) {
      var i = info(c);
      h += '<div class="fc-code"><div class="fc-cc">' + esc(c) + '</div><div><div class="fc-cd">' + esc(i.desc || 'Onbekende code') + '</div>' +
        (i.body ? '<div class="fc-cb">' + esc(i.body) + '</div>' : '') + planHtml(i.plan) + kostKnop(c, i.plan) + '</div></div>';
    });
    return h + '</div>';
  }

  /* Kostenindicatie en controleplan per code (DTC_PLAN in pidlane-data.js,
     via dtcInfo). Ingeklapt; in de garagemodus open. Geen plan = niets tonen. */
  function planHtml(p) {
    if (!p || !p.stappen || !p.stappen.length) return '';
    var wie = (window.DTC_PLAN_WIE && DTC_PLAN_WIE[p.wie]) || '';
    var kost = p.kost ? '€ ' + p.kost[0].toLocaleString('nl') + ' – ' + p.kost[1].toLocaleString('nl') : 'prijs via de dealer';
    return '<details class="fc-plan"' + (isGarage() ? ' open' : '') + '><summary>💶 ' + esc(kost) + (wie ? ' · ' + esc(wie) : '') + '</summary>' +
      '<ol>' + p.stappen.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
      '<div class="fc-plan-n">Indicatie voor onderdelen en arbeid (' + esc(tariefNaam()) + '). De echte prijs hangt af van auto en oorzaak.</div></details>';
  }
  function tariefNaam() {
    return window.PLKosten ? PLKosten.tarief().naam.toLowerCase() + ', incl. btw' : 'gewone garage';
  }

  /* De kostenkaart (PLKosten) bij een code die naar een onderdeel wijst:
     uitleg, waar het zit, of je kunt doorrijden. Het bedrag zelf staat al
     in het plan hierboven en komt uit dezelfde bron. */
  function kostKnop(code, plan) {
    var v = window.PLKosten ? PLKosten.voorCode(code) : null;
    if (!v || !v.onderdeel) return '';
    // Zonder plan (een code buiten de families) staat het bedrag nergens
    // anders, dus dan op de knop zelf.
    var bedrag = plan ? '' : PLKosten.euro(PLKosten.schat(v.onderdeel).totaal) + ' · ';
    return '<button class="fc-kost" onclick="PLKosten.open(null,{code:\'' + esc(code) + '\'})">💶 ' + esc(bedrag) + 'Wat betekent dit en wat kost het?</button>';
  }

  function tekenFreeze(s) {
    var h = '<div class="fc-blok"><div class="fc-bh">📸 Freeze frame<span class="fc-n">mode 02</span></div>' +
      '<div class="fc-uitleg">De toestand van de motor op het moment dat de storing werd opgeslagen.</div>';
    if (!s.freeze) return h + '<div class="fc-leeg">' + ((s.codes.bevestigd || []).length || (s.codes.pending || []).length ? 'De ECU heeft geen freeze frame opgeslagen.' : 'Niet van toepassing: geen codes.') + '</div></div>';
    h += '<div class="fc-uitleg">Opgeslagen bij <b>' + esc(s.freeze.code) + '</b></div><div class="fc-ff">';
    Object.keys(s.freeze.waarden).forEach(function (p) {
      var d = (typeof ALL_PID_DEFS !== 'undefined' && ALL_PID_DEFS[p]) || {};
      h += '<div>' + esc(d.name || p) + '</div><div><b>' + esc(fmt(s.freeze.waarden[p])) + '</b> ' + esc(d.unit || '') + '</div>';
    });
    return h + '</div></div>';
  }

  /* Wijst deze uitlezing op inleren of codering in plaats van een kapot
     onderdeel (#426)? De kennis en het oordeel staan in softwareOorzaken()
     (pidlane-data.js); hier alleen wat de uitlezing meegeeft. Direct na
     zelf wissen niet: dan hangt elke monitor, en dat hoort zo. */
  function softwareAdvies(s, zelfGewist) {
    if (!s || zelfGewist) return [];
    var v = {};
    try { if (typeof getVehicle === 'function') v = getVehicle() || {}; } catch (e) { console.warn('PLFoutcodes: voertuig onbekend', e); }
    var c = s.codes || {}, rd = s.readiness;
    return softwareOorzaken({
      merk: v.merk, brandstof: rd ? rd.brandstof : v.brandstof,
      nietKlaar: rd ? rd.nietKlaar : [], sinds: s.sinds,
      dtc: uniek([].concat(c.bevestigd || [], c.pending || [], c.permanent || [])),
      vervangen: typeof plVervangenRecent === 'function' ? plVervangenRecent() : [],
      vinAfwijkend: typeof plVinAfwijkend === 'function' && plVinAfwijkend()
    });
  }

  function tekenSoftware(s, zelfGewist) {
    var adv = softwareAdvies(s, zelfGewist);
    if (!adv.length) return '';
    var h = '<div class="fc-cd" style="font-weight:700;margin-top:10px">🧩 Mogelijk software, geen kapot onderdeel</div>' +
      '<div class="fc-cb">Wat de auto meldt past bij een onderdeel dat niet (goed) bij de motorcomputer is ingeleerd of gecodeerd. ' +
      'PidLane past daar niets aan; dat doet een garage of de software voor dit merk.</div>';
    adv.forEach(function (a) {
      h += '<div class="fc-cd" style="margin-top:6px">' + esc(a.naam) +
        (a.sterkte === 'zwak' ? ' <span class="fc-nvt">· zwakke aanwijzing</span>' : '') + '</div>' +
        '<div class="fc-cb">Waarom: ' + esc(a.bewijs.join('; ')) + '.</div>' +
        '<div class="fc-cb">' + esc(a.inleren) + '</div>' +
        (a.tools.length ? '<div class="fc-cb">Software voor dit merk: ' + esc(a.tools.join(', ')) + '.</div>' : '') +
        (a.waarschuwing ? '<div class="fc-cb fc-let">' + esc(a.waarschuwing) + '</div>' : '');
    });
    return h;
  }

  function tekenReadiness(s, zelfGewist) {
    var o = oordeelReadiness(s.readiness, s.sinds, zelfGewist);
    var kl = o.niveau === 'ok' ? 'fc-ok' : o.niveau === 'let-op' ? 'fc-let' : '';
    var h = '<div class="fc-blok"><div class="fc-bh">🚦 Keuringsstatus (readiness)<span class="fc-n">0101</span></div>' +
      '<div class="fc-cd ' + kl + '" style="font-weight:700">' + esc(o.kop) + '</div>' +
      '<div class="fc-cb" style="margin-bottom:8px">' + esc(o.tekst) + '</div>';
    if (s.readiness) {
      if (s.readiness.mil) h += '<div class="fc-cd fc-rood" style="margin-bottom:6px">Motorlampje staat AAN (' + s.readiness.aantal + ' code' + (s.readiness.aantal === 1 ? '' : 's') + ' volgens de ECU)</div>';
      h += '<div class="fc-mon">';
      s.readiness.monitors.forEach(function (m) {
        if (!m.ondersteund) return;
        h += '<div>' + esc(m.naam) + (m.continu ? ' <span class="fc-nvt">· doorlopend</span>' : '') + '</div>' +
          '<div class="' + (m.klaar ? 'fc-ok' : 'fc-let') + '">' + (m.klaar ? '✓ klaar' : '… niet klaar') + '</div>';
      });
      h += '</div>';
    }
    h += tekenSoftware(s, zelfGewist);
    var sd = s.sinds || {};
    h += '<div class="fc-uitleg" style="margin:9px 0 0">Sinds het laatste wissen: ' +
      (sd.km != null ? sd.km + ' km' : 'afstand onbekend') + ' · ' +
      (sd.warm != null ? sd.warm + '× warmgedraaid' : 'warmdraaien onbekend') +
      (sd.milKm ? ' · ' + sd.milKm + ' km met motorlampje aan' : '') + '</div>';
    return h + '</div>';
  }

  function isGarage() {
    try { return !!(window.PLNav && PLNav.garage()); } catch (e) { console.warn('PLFoutcodes: garagemodus onbekend', e); return false; }
  }

  // Het stoplicht, de codes in één regel per stuk, en wat je nu kunt doen.
  function tekenOordeel(s) {
    var o = stoplicht(s);
    var h = '<div class="fc-oordeel ' + o.kleur + '"><span class="fc-lamp" aria-hidden="true"></span><div>' +
      '<div class="fc-ok-kop">' + esc(o.kop) + '</div><div class="fc-ok-tekst">' + esc(o.tekst) + '</div></div></div>';
    var alle = uniek([].concat(s.codes.bevestigd || [], s.codes.permanent || [], s.codes.pending || []));
    if (alle.length) {
      h += '<ul class="fc-kort">';
      // Een code die nog moet bevestigen telt niet mee in de kop ("2 storingen"),
      // dus hij krijgt hier zijn eigen label — anders telt de klant er drie.
      alle.forEach(function (c) {
        var soort = (s.codes.bevestigd || []).indexOf(c) > -1 ? '' :
          (s.codes.permanent || []).indexOf(c) > -1 ? 'blijft staan tot na reparatie' : 'nog niet bevestigd';
        h += '<li><b>' + esc(c) + '</b><span>' + esc(info(c).desc || 'Onbekende code') +
          (soort ? ' <em class="fc-soort">· ' + soort + '</em>' : '') + '</span></li>';
      });
      h += '</ul>';
    }
    h += '<div class="fc-nu">Wat nu?</div><div class="fc-knoppen">';
    if (o.kleur === 'rood' || o.kleur === 'oranje') {
      h += '<button class="fc-k hoofd" onclick="PLFoutcodes._vervolg(\'oorzaak\')">🔧 Oorzaak laten zoeken</button>';
      if (alle.length) h += '<button class="fc-k" onclick="PLFoutcodes._vervolg(\'onderdeel\')">🔩 Welk onderdeel?</button>';
    }
    // Groen is "niets gevonden", niet "niets mis" (#434): het volledige
    // onderzoek kan dan toch de brede ronde doen.
    else if (o.kleur === 'groen' && window.PLOnderzoek) h += '<button class="fc-k hoofd" onclick="PLFoutcodes._vervolg(\'controle\')">🧭 Toch grondig onderzoeken</button>';
    h += '<button class="fc-k" onclick="PLFoutcodes._vervolg(\'grondig\')">🩺 Grondiger laten kijken</button></div>';
    return h;
  }

  // De vervolgstappen openen elk hun eigen scherm; dit venster gaat eerst dicht.
  function vervolg(wat) {
    sluit();
    try {
      // Sinds #428 het volledige onderzoek, met deze uitlezing als eerste stap:
      // de lijst losse modules achter de wizard was precies het probleem.
      if (wat === 'oorzaak') { if (window.PLOnderzoek) PLOnderzoek.open({ scan: _st.scan }); else PLWizard.open('storing'); }
      else if (wat === 'controle') PLOnderzoek.open({ scan: _st.scan, controle: true });
      else if (wat === 'grondig') PLWizard.open('conditie');
      else if (wat === 'onderdeel') {
        var w = document.getElementById('welcomeScreen'); if (w) w.classList.add('hidden');
        openOnderdeelCheck();
      }
    } catch (e) { console.warn('PLFoutcodes: vervolgstap ' + wat + ' opent niet', e);
      if (typeof showToast === 'function') showToast('Dit opent nu niet — probeer het via het startscherm'); }
  }

  function tekenLijst() {
    var s = _st.scan;
    var h = '';
    if (isRemote()) h += '<div class="fc-melding">Op afstand: dit venster leest de auto niet uit. Open het op de telefoon die aan de auto hangt.</div>';
    else if (!isVerbonden() && !isDemo()) {
      h += '<div class="fc-melding">Niet verbonden. Steek de adapter in de OBD-poort, zet het contact aan en verbind.</div>' +
        '<div class="fc-knoppen" style="margin-bottom:10px"><button class="fc-k hoofd" onclick="PLFoutcodes.sluit();try{connectSerial()}catch(e){console.warn(e)}">🔌 Verbinden</button></div>';
    }
    if (isDemo()) h += '<div class="fc-melding">Demomodus — een gesimuleerde auto, geen echte uitlezing.</div>';
    if (_st.fout) h += '<div class="fc-melding rood">' + esc(_st.fout) + '</div>';
    if (_st.bezig) h += '<div class="fc-melding">⏳ Bezig: ' + esc(_st.stap) + '</div>';
    if (s) {
      if (_st.door) h += tekenDoor();
      h += tekenOordeel(s);
      // De volledige uitlezing staat ingeklapt voor een klant en open in de
      // garagemodus: vijf blokken uitleg is voor een monteur informatie en
      // voor een consument een muur van tekst (evaluatie 29-09-2026).
      h += '<details class="fc-det"' + (isGarage() ? ' open' : '') + '><summary>Alle details voor de monteur</summary>' +
        '<div class="fc-uitleg">Uitgelezen om ' + new Date(s.tijd).toLocaleTimeString('nl', { hour: '2-digit', minute: '2-digit' }) + '</div>';
      BRONNEN.forEach(function (b) { h += tekenCodes(s, b); });
      h += tekenFreeze(s) + tekenReadiness(s);
      // Wissen is de enige schrijfactie van de app. Hij staat bij de details,
      // niet naast "Wat nu?": wissen is geen vervolgstap voor wie net hoort
      // dat er iets mis is, en een rode knop onder een rood oordeel nodigt uit.
      h += '<div class="fc-knoppen" style="margin-top:8px"><button class="fc-k gevaar" ' + (_st.bezig ? 'disabled' : '') +
        ' onclick="PLFoutcodes.naarWissen()">🗑 Foutcodes wissen…</button></div></details>';
    }
    var kan = (isVerbonden() || isDemo()) && !isRemote() && !_st.bezig;
    h += '<div class="fc-knoppen">' +
      '<button class="fc-k hoofd" ' + (kan ? '' : 'disabled') + ' onclick="PLFoutcodes.scan()">' + (s ? '🔄 Opnieuw uitlezen' : '🔍 Uitlezen') + '</button>' +
      (s ? '<button class="fc-k" onclick="PLFoutcodes.bewaar()">💾 Bewaren</button>' : '') +
      // Mode 03 hoort alleen motor en bak; ABS, airbag en de rest vraagt PLUds apart.
      (s && window.PLUds ? '<button class="fc-k" id="plFcUds" ' + (kan ? '' : 'disabled') + ' onclick="PLUds.open()">🧩 Alle stuurapparaten</button>' : '') +
      '</div>';
    return h;
  }

  function tekenWissen() {
    var s = _st.scan;
    var m = magWissen(ctxNu());
    var h = '<div class="fc-blok"><div class="fc-bh">🗑 Foutcodes wissen</div>' +
      '<div class="fc-cd" style="margin-bottom:6px">Wissen repareert niets. Is de oorzaak er nog, dan komt de code terug en gaat het lampje weer aan.</div>' +
      '<div class="fc-cd" style="font-weight:700;margin-top:8px">Wat er verloren gaat</div><ul>';
    var v = verlies(s);
    if (!v.length) h += '<li>Er staat niets dat verloren gaat.</li>';
    v.forEach(function (x) { h += '<li>' + esc(x) + '</li>'; });
    h += '</ul>';
    if ((s && s.codes.permanent || []).length) h += '<div class="fc-cb" style="margin-top:6px">Permanente codes (' + esc(s.codes.permanent.join(', ')) + ') blijven staan — die kun je niet wissen.</div>';
    h += '<div class="fc-cb" style="margin-top:8px">Verkoop of keuring in zicht? Na wissen staan de monitors een paar ritten op "niet klaar", en dat ziet elk uitleesapparaat.</div></div>';

    if (m.blokkades.length) {
      h += '<div class="fc-melding rood"><b>Nu niet mogelijk</b><ul>';
      m.blokkades.forEach(function (b) { h += '<li>' + esc(b) + '</li>'; });
      h += '</ul></div>';
    }
    m.waarschuwingen.forEach(function (w) { h += '<div class="fc-melding">' + esc(w) + '</div>'; });
    if (!m.blokkades.length) h += '<div class="fc-melding groen">✓ Contact aan, motor uit, stilstand — de voorwaarden zijn in orde.</div>';

    h += '<label class="fc-vink"><input type="checkbox" id="plFcAkkoord" ' + (_st.akkoord ? 'checked' : '') +
      ' onchange="PLFoutcodes._akkoord(this.checked)"><span>Ik heb de uitlezing bewaard of heb hem niet meer nodig, en de oorzaak is verholpen.</span></label>';
    if (_st.bezig) h += '<div class="fc-melding">⏳ ' + esc(_st.stap) + '</div>';
    h += '<div class="fc-knoppen"><button class="fc-k" onclick="PLFoutcodes.bewaar()">💾 Eerst bewaren</button>' +
      '<button class="fc-k gevaar" id="plFcWisKnop" ' + (m.mag && _st.akkoord && !_st.bezig ? '' : 'disabled') + ' onclick="PLFoutcodes.voerWisUit()">🗑 Nu wissen</button></div>' +
      '<div class="fc-knoppen" style="margin-top:8px"><button class="fc-k" ' + (_st.bezig ? 'disabled' : '') + ' onclick="PLFoutcodes._terug()">← Terug naar de uitlezing</button></div>';
    return h;
  }

  function tekenNa() {
    var u = _st.uitslag || { staat: 'fout', tekst: 'Geen uitslag.' };
    var kl = u.staat === 'bevestigd' ? 'groen' : (u.staat === 'geweigerd' || u.staat === 'fout' || u.staat === 'geblokkeerd') ? 'rood' : '';
    var h = '<div class="fc-melding ' + kl + '"><b>' +
      ({ bevestigd: '✓ Gewist', deels: 'Deels gewist', geweigerd: '✕ Niet gewist', 'geen-antwoord': '? Onbekend', geblokkeerd: '✕ Niet verstuurd', fout: '✕ Mislukt' }[u.staat] || u.staat) +
      '</b><br>' + esc(u.tekst) + '</div>';
    if (_st.voor && _st.na) {
      var d = vergelijk(_st.voor.codes, _st.na.codes);
      h += '<div class="fc-blok"><div class="fc-bh">Voor en na</div><ul>';
      h += '<li>Weg: ' + (d.weg.length ? esc(d.weg.join(', ')) : 'niets') + '</li>';
      if (d.terug.length) h += '<li class="fc-let">Meteen terug: ' + esc(d.terug.join(', ')) + ' — de storing is nog actief. Zoek de oorzaak.</li>';
      if (d.permanent.length) h += '<li>Blijft staan (permanent): ' + esc(d.permanent.join(', ')) + ' — verdwijnt pas als de ECU de reparatie zelf bevestigt.</li>';
      if (d.nieuw.length) h += '<li class="fc-let">Nieuw verschenen: ' + esc(d.nieuw.join(', ')) + '</li>';
      h += '</ul>';
      if (u.staat === 'geen-antwoord' && !d.weg.length && (_st.voor.codes.bevestigd || []).length) h += '<div class="fc-cb fc-let" style="margin-top:6px">De codes staan er nog: er is waarschijnlijk niet gewist.</div>';
      h += '</div>';
    }
    if (_st.scan) {
      h += tekenReadiness(_st.scan, !!_st.uitslag && (_st.uitslag.staat === 'bevestigd' || _st.uitslag.staat === 'deels'));
      BRONNEN.forEach(function (b) { h += tekenCodes(_st.scan, b); });
    }
    h += '<div class="fc-knoppen"><button class="fc-k hoofd" onclick="PLFoutcodes._terug()">Klaar</button>' +
      '<button class="fc-k" onclick="PLFoutcodes.bewaar()">💾 Bewaren</button></div>';
    return h;
  }

  function teken() {
    var body = document.getElementById('plFcBody');
    if (!body) return;
    body.innerHTML = _st.fase === 'wissen' ? tekenWissen() : _st.fase === 'na' ? tekenNa() : tekenLijst();
  }

  window.PLFoutcodes = {
    planHtml: planHtml,
    open: open,
    sluit: sluit,
    scan: scan,
    bewaar: bewaar,
    naarWissen: naarWissen,
    voerWisUit: voerWisUit,
    staat: function () { return _st; },
    _akkoord: function (v) { _st.akkoord = !!v; teken(); },
    _terug: function () { if (_st.bezig) return; _st.fase = 'lijst'; teken(); },
    _vervolg: vervolg,
    _naarLive: function () { naarLive('knop'); },
    // De app-maten voor PLRitverslag (#376). Null zolang de check nooit vanzelf
    // doorging: dan is er over de balk niets gemeten.
    maat: function (naam) {
      switch (naam) {
        case 'check-door-gestart': return _door.gestart;
        case 'check-door-vanzelf': return _door.gestart ? _door.vanzelf : null;
        case 'check-door-gestopt': return _door.gestart ? _door.gestopt + _door.knop : null;
        default: return null;
      }
    },
    _startDoor: startDoor,
    _blijf: function () { stopDoor(); },
    stoplicht: stoplicht,
    magDoor: magDoor,
    magTerug: magTerug,
    // Uitlezen zonder venster, voor het volledige onderzoek (PLOnderzoek, #428):
    // dezelfde bus, dezelfde demo-ECU, dezelfde keten als scan().
    leesStil: function () { return metBus(function () { return leesUit(stuurNu()); }); },
    scanStil: scanStil,
    // pure kern en bus — voor test-foutcodes.js
    parseDtc: parseDtc,
    parseReadiness: parseReadiness,
    oordeelReadiness: oordeelReadiness,
    softwareAdvies: softwareAdvies,
    _tekenReadiness: tekenReadiness,
    _tekenOordeel: tekenOordeel,
    wisUitslag: wisUitslag,
    magWissen: magWissen,
    vergelijk: vergelijk,
    verlies: verlies,
    leesUit: leesUit,
    wis: wis,
    alsTekst: alsTekst,
    demoStuur: demoStuur,
    vergeet: vergeet,
    cfg: CFG
  };
})();
