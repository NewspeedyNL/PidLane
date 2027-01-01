/* ══════════════════════════════════════════════════════════════════
   pidlane-rustig.js — PLRustig: de rustige stand voor een Vgate
   ──────────────────────────────────────────────────────────────────
   WAAROM (31-12-2026). Een Vgate iCar Pro gaf in de auto 1 tot 6% CAN
   ERROR en viel daarna stil; de MX+ in dezelfde auto gaf er geen. Losse
   reparaties hielpen telkens een beetje. Deze module volgt daarom één
   werkwijze, die van MeltemiOBD (GPLv3; alleen de werkwijze, geen code):

     • één sensor per vraag, zonder antwoordcijfer;
     • hoogstens RONDE sensoren per ronde, dan RUST_MS niets;
     • een fout overslaan en doorgaan, niets bijstellen.

   PidLane kent meer sensoren dan die app. De vier snelle gaan elke ronde
   mee, de rest wisselt af op de plaatsen die overblijven. De bus krijgt het
   dus niet drukker als je meer sensoren kiest; ze komen alleen minder vaak.

   Kijk je naar Slim visueel, dan gaan toerental en snelheid twee keer mee in
   dezelfde zes vragen (01-01-2027, zie vlot()). Dat kost de andere sensoren
   beurten, de adapter merkt er niets van.

   En de rest van PidLane moet WETEN dat er zo gemeten wordt. Anders leest een
   watcher een overgeslagen beurt als uitval, en de AI een fout van de adapter
   als een defect in de auto. Dat staat hier op één plek: cadans(), onrust(),
   bevestigd(), reden() en aiBlok().

   PLBasis (pidlane-bt.js) beslist óf de stand geldt; deze module zegt wat
   dat betekent. Laadt na pidlane-contact.js en vóór pidlane-plload.js. Leest
   globals pas als er gemeten wordt.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CFG = {
    ronde: 6,            // zoveel vragen per ronde
    rustMs: 250,         // en dan zo lang niets
    rondeMs: 1200,       // aanname tot er een ronde gemeten is
    onrustMs: 10000,     // zo lang na een blijvende fout geen meldingen
    bevestigMs: 15000,   // een bevinding moet minstens zo lang aanhouden
    genoegN: 3,          // zo vaak gemeten is genoeg; een trage sensor één keer
    minMs: 15000, maxMs: 60000   // zo lang wachten we hoogstens op de laatste sensoren
  };
  var TOP = ['010C', '010D'], SNEL = TOP.concat(['0104', '0111']);

  var _beurt = {}, _fout = {}, _sinds = {};
  var _rondeT = 0, _rondeMs = 0, _foutT = 0, _stiltes = 0;
  var _gold = false, _start = null, _stand = '';

  function actief() { return !!(window.PLBasis && PLBasis.actief()); }

  /* Vanuit PLBasis.neemOver(), bij elke nieuwe verbinding. `gold` blijft na
     het verbreken staan: een analyse na de rit gaat nog over deze meting. */
  function begin(aan, stand) {
    _gold = !!aan; _stand = stand || '';
    _beurt = {}; _fout = {}; _sinds = {};
    _rondeT = _rondeMs = _foutT = _stiltes = 0;
    var t = window.PLBasis && PLBasis.tel[_stand];
    _start = t ? { v: t.v, can: t.can } : null;
  }

  /* Toerental en snelheid twee keer per ronde? Alleen als iemand naar Slim
     visueel kijkt, en niet terwijl er een meting loopt: die heeft de andere
     sensoren net zo hard nodig. Bij twijfel de gewone verdeling. */
  function vlot() {
    try {
      if (typeof pidViewMode === 'undefined' || pidViewMode !== 'visueel' || document.hidden) return false;
      if (document.body.classList.contains('pl-pip')) return false;
      var live = document.getElementById('pane-live');
      if (!live || !live.classList.contains('active')) return false;
      if (typeof datalogActive !== 'undefined' && datalogActive) return false;
      if (window.PLVerzamel && PLVerzamel.open()) return false;
      var loopt = window.PLRun ? PLRun.staat() : {};
      return !['bulk', 'waak', 'caravan', 'rit'].some(function (k) { return loopt[k] && loopt[k].aan; });
    } catch (e) { console.warn('PLRustig: scherm niet te lezen, gewone verdeling', e); return false; }
  }
  // Van de plaatsen naast twee keer TOP: de helft voor belasting en gas, en
  // wat de een niet nodig heeft is voor de ander.
  function verdeel(plaatsen, nMid, nGast) {
    var mid = Math.min(nMid, Math.max(Math.floor(plaatsen / 2), plaatsen - nGast));
    return { mid: mid, gast: Math.min(nGast, plaatsen - mid) };
  }

  // Wie is er deze ronde? Snel eerst, dan wie het langst op zijn beurt wacht.
  function ronde(due, nu) {
    if (_rondeT && nu - _rondeT < 10000) {
      var d = nu - _rondeT;
      _rondeMs = _rondeMs ? Math.round(_rondeMs * 0.8 + d * 0.2) : d;
    }
    _rondeT = nu;
    var langst = function (a, b) { return (_beurt[a] || 0) - (_beurt[b] || 0); };
    var snel = due.filter(function (p) { return SNEL.indexOf(p) >= 0; });
    var gast = due.filter(function (p) { return SNEL.indexOf(p) < 0; }).sort(langst);
    var top = vlot() ? due.filter(function (p) { return TOP.indexOf(p) >= 0; }) : [];
    if (!top.length) return snel.concat(gast).slice(0, CFG.ronde);
    var mid = snel.filter(function (p) { return TOP.indexOf(p) < 0; }).sort(langst);
    var v = verdeel(CFG.ronde - 2 * top.length, mid.length, gast.length);
    var rest = mid.slice(0, v.mid).concat(gast.slice(0, v.gast)), half = Math.ceil(rest.length / 2);
    return top.concat(rest.slice(0, half), top, rest.slice(half));
  }
  function gevraagd(pid, nu) { _beurt[pid] = nu; }

  /* Hoe vaak komt deze sensor echt aan de beurt? Niet hoe vaak hij zou willen:
     daarop rekenen maakt van elke gemiste beurt "uitval". */
  function cadans(pid) {
    if (!actief()) return 0;
    var r = _rondeMs || CFG.rondeMs, nTop = 0, nSnel = 0, nGast = 0;
    if (typeof activePIDs !== 'undefined' && activePIDs) activePIDs.forEach(function (p) {
      if (!PLBasis.magPid(p)) return;
      if (TOP.indexOf(p) >= 0) nTop++;
      if (SNEL.indexOf(p) >= 0) nSnel++; else nGast++;
    });
    if (nTop && vlot()) {
      if (TOP.indexOf(pid) >= 0) return Math.round(r / 2);
      var nMid = nSnel - nTop, v = verdeel(CFG.ronde - 2 * nTop, nMid, nGast);
      return SNEL.indexOf(pid) >= 0 ? Math.ceil(nMid / Math.max(1, v.mid)) * r : Math.ceil(Math.max(1, nGast) / Math.max(1, v.gast)) * r;
    }
    if (SNEL.indexOf(pid) >= 0) return r;
    return Math.ceil(Math.max(1, nGast) / Math.max(1, CFG.ronde - nSnel)) * r;
  }
  // Hoe lang moet iets aanhouden als deze sensoren niet tegelijk gemeten zijn?
  function geduld(ms, pids) {
    if (!actief()) return ms;
    return Math.max.apply(null, [ms].concat((pids || []).map(function (p) { return 2 * cadans(p); })));
  }

  /* Is er genoeg gemeten voor een analyse (01-01-2027)? De gewone regel, 70%
     vijf keer gemeten of anders na 12 s, liet een Vgate door met 4 van de 10.
     Hier telt elke sensor die deze adapter kan leveren. Een die niet komt houdt
     het hoogstens vier beurten op; `mist` zegt dan welke het zijn. */
  function traagste(pids) { return pids.reduce(function (m, p) { return Math.max(m, cadans(p)); }, 0); }
  function gemeten(teller, sinds, nu) {
    if (!actief()) return null;
    var pids = Array.from(activePIDs).filter(function (p) { return PLBasis.magPid(p) && !(typeof _pidDead !== 'undefined' && _pidDead.has(p)); });
    var mist = pids.filter(function (p) {
      var traag = typeof FILTERED_PIDS !== 'undefined' && FILTERED_PIDS.has(p);
      return ((teller || {})[p] || 0) < (traag ? 1 : CFG.genoegN);
    });
    var tijdOp = nu - sinds > Math.min(CFG.maxMs, Math.max(CFG.minMs, 4 * traagste(pids)));
    return { klaar: !mist.length || tijdOp, mist: mist, n: pids.length - mist.length, m: pids.length };
  }
  // Hoe lang moet een opname duren om elke sensor genoeg keer te zien?
  function opnameMs(ms) {
    if (!actief()) return ms;
    var pids = Array.from(activePIDs).filter(function (p) { return PLBasis.magPid(p); });
    return Math.max(ms, Math.min(CFG.maxMs, Math.ceil(CFG.genoegN * traagste(pids) / 1000) * 1000));
  }

  // Een fout van de adapter: zegt niets over de sensor die gevraagd werd.
  function adapterfout(pid, raw) {
    if (!actief()) return false;
    var s = String(raw || '').trim();
    if (s && !/ERROR|STOPPED|BUFFER|UNABLE|\?/i.test(s)) return false;
    _fout[pid] = (_fout[pid] || 0) + 1;
    return true;
  }
  // Ook opnieuw vragen hielp niet (_canHerhaal in pidlane-bt.js).
  function mislukt(nu) { _foutT = nu; }
  function onrust(nu) {
    if (!actief()) return false;
    if (window.PLContact && PLContact.stil()) return true;
    return !!_foutT && (nu || Date.now()) - _foutT < CFG.onrustMs;
  }

  /* Een bevinding combineert sensoren die hier niet op hetzelfde moment
     gemeten zijn. Pas als hij langer aanhoudt dan twee keer de traagste
     cadans, zijn alle waarden erin ververst en klopt hij nog steeds. */
  function bevestigd(hits, nu) {
    if (!actief()) return hits;
    if (onrust(nu)) { _sinds = {}; return []; }
    var nieuw = {}, traagst = 0;
    if (typeof activePIDs !== 'undefined' && activePIDs) activePIDs.forEach(function (p) { traagst = Math.max(traagst, cadans(p)); });
    var eis = Math.max(CFG.bevestigMs, 2 * traagst);
    var uit = hits.filter(function (h) { nieuw[h.id] = _sinds[h.id] || nu; return nu - nieuw[h.id] >= eis; });
    _sinds = nieuw;
    return uit;
  }

  // Alles wat de auto opgeeft geldt als aanwezig; de eerste meting oordeelt.
  function sensoren() { return typeof healthUitProfiel === 'function' && healthUitProfiel({}); }

  // ── wat levert deze adapter? ─────────────────────────────────────
  var NIET = ['codes van de fabrikant', 'bandenspanning', 'foutcodes van andere stuurapparaten dan de motor'];
  function getal(ms) { return (ms / 1000).toFixed(1).replace('.', ','); }
  function dekking() {
    var t = window.PLBasis && PLBasis.tel[_stand], v = t && _start ? t.v - _start.v : 0, can = t && _start ? t.can - _start.can : 0;
    return { gold: _gold, actief: actief(), vragen: v, fouten: can, pct: v ? 100 * can / v : null, stiltes: _stiltes,
      rondeMs: _rondeMs || null, niet: NIET.slice() };
  }
  // Waarom is er van deze sensor niets? null = deze module weet het niet.
  function reden(pid) {
    if (!_gold) return null;
    if (!/^01/.test(pid)) return 'niet gevraagd: met deze adapter meet PidLane alleen standaardsensoren';
    if (_fout[pid]) return 'gevraagd, maar de adapter gaf een fout — dit zegt niets over de sensor';
    if (!_beurt[pid]) return 'nog niet aan de beurt geweest — met deze adapter meet PidLane weinig sensoren tegelijk';
    return null;
  }
  function aiBlok() {
    if (!_gold) return '';
    var d = dekking();
    return ['\nADAPTER: een eenvoudige Bluetooth-adapter, uitgelezen in de rustige stand. Eén sensor per vraag, hoogstens ' + CFG.ronde + ' per ronde' +
        (d.rondeMs ? ' van ongeveer ' + getal(d.rondeMs) + ' s' : '') + '. Toerental en snelheid komen het vaakst, daarna belasting en gasklep, de andere sensoren om de beurt.',
      '- De waarden zijn dus NIET op hetzelfde moment gemeten. Een kort verschil tussen twee sensoren is geen tegenspraak.',
      d.vragen ? '- De adapter gaf op ' + d.fouten + ' van de ' + d.vragen + ' vragen een fout (' + d.pct.toFixed(1).replace('.', ',') + '%) en viel ' + d.stiltes + '× stil met lopende motor.' : '- Hoeveel fouten de adapter gaf is niet vastgesteld.',
      '- NIET opgevraagd in deze stand: ' + NIET.join(', ') + '. Dat ze ontbreken is geen uitkomst.'].join('\n');
  }
  function aiRegel() {
    return _gold ? 'Fouten, gaten, stilte en ontbrekende sensoren zijn met deze ADAPTER geen bewijs. Leid er nooit een defecte sensor, stuurapparaat, CAN-bus, bedrading, massa of accu uit, en adviseer daar geen reparatie of onderzoek voor.' : '';
  }
  // Voor het adapterpaneel.
  function tekst() {
    return 'Levert: alle standaardsensoren, om de beurt, en de foutcodes van de motor. Levert niet: ' + NIET.join(', ') + '.';
  }

  if (typeof window.addEventListener === 'function') window.addEventListener('pl-contact', function (e) {
    var d = (e && e.detail) || {};
    if (d.stil && d.oordeel === 'adapter' && _gold) _stiltes++;
  });

  window.PLRustig = { cfg: CFG, actief: actief, begin: begin, ronde: ronde, gevraagd: gevraagd, cadans: cadans, geduld: geduld,
    gemeten: gemeten, opnameMs: opnameMs,
    adapterfout: adapterfout, mislukt: mislukt, onrust: onrust, bevestigd: bevestigd, sensoren: sensoren,
    dekking: dekking, reden: reden, aiBlok: aiBlok, aiRegel: aiRegel, tekst: tekst };
})();
