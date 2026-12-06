/* ═══════════════════════════════════════════════════════════════════
   pidlane-garage.js — PLGarage: "Mijn voertuigen", het klantplatform
   ───────────────────────────────────────────────────────────────────
   WAT DIT IS (27-09-2026)

   Tot nu toe kende de app één auto tegelijk (`vehicleInfo`), en alles wat
   er over die auto gezegd werd — AI-rapporten, foutcodes, ritten — was
   weg zodra de app sloot. Dit bestand maakt er een klantplatform van:

     • één klant, hoogstens drie actieve voertuigen (plus een archief);
     • per voertuig een profiel dat de klant zelf invult of via het RDW
       laat invullen: kenteken, motor, brandstof, turbo, rijprofiel,
       verbruik, kilometerstand, APK en onderhoud;
     • een status per voertuig: open issues, APK, onderhoud, accu,
       koelwater, keuringsstatus — de laatst gemeten stand;
     • rapporten die bewaard blijven (elk rapport dat de app maakt komt
       via registerSessionReport() vanzelf hierheen);
     • ritten die vanzelf worden vastgelegd zolang er een voertuig actief
       is en de auto rijdt — een samenvatting, geen ruwe meting;
     • issues: een foutcode wordt een issue, en gaat vanzelf dicht als hij
       bij een volledige uitlezing niet meer terugkomt;
     • advies dat uit het profiel en de ritten volgt, zonder AI en dus
       zonder tokens.

   WAAR HET STAAT. De bron van waarheid is D1, via POST /klant/platform
   (worker.js, KLANTPLATFORM). De telefoon houdt een kopie van de stand in
   localStorage, zodat het scherm meteen iets toont en ook zonder netwerk
   opent, en een wachtrij voor wat er onderweg niet weg kon. De ruwe
   meting per seconde blijft waar hij al stond: in PLBulk op de telefoon.

   VOOR WIE. Alleen klantaccounts (role 'klant'). Beheer en monteurs
   werken zoals voorheen; voor hen verschijnt er niets.

   PRIVACY. Eerst een eigen akkoord (de Worker weigert zonder). Het
   kenteken staat op de server versleuteld; de VIN gaat alleen als het
   pseudoniem uit _vlVinPseudoniem() de telefoon uit, net als elders.

   PUUR EN NIET PUUR. status(), advies(), issueOps(), ritNieuw()/ritTik()/
   ritKlaar(), rdwNaarProfiel() en profielUitVerbinding() zijn pure
   functies; test-garage.js toetst ze met vm. De rest praat met de server,
   de DOM of de meetwaarden van de app.

   Laadvolgorde: ná pidlane-plfetch.js (plFetch), pidlane-veldlab.js
   (_vlVinPseudoniem) en pidlane-archief.js (registerSessionReport).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CFG = {
    tikMs: 2000,               // hoe vaak de ritwaarnemer pidVals leest
    ritStartKmh: 3,            // een rit begint bij de eerste echte beweging
    ritPauzeMs: 15 * 60 * 1000, // zo lang geen beweging (stilstand, motor uit of geen verbinding) = rit voorbij
    pauzeMinMs: 60 * 1000,     // korter stil is verkeer, langer is een pauze in de rit
    ritMinKm: 0.3,             // korter is geen rit maar verplaatsen op de oprit
    ritGatMaxS: 10,            // een gat in de meting telt niet als afgelegde weg
    ritBewaarMs: 30000,        // lopende rit zo vaak veilig stellen
    wachtrijMax: 50,
    condRitten: 500            // zoveel ritten haalt de conditiescore op (de server geeft er hoogstens 500)
  };
  var OPSLAG = { stand: 'pl_garage_stand', actief: 'pl_garage_actief', rit: 'pl_garage_rit', wachtrij: 'pl_garage_wachtrij', nuNiet: 'pl_garage_nuniet' };

  // ════════════════════════════════════════════════════════════════
  //  PURE FUNCTIES
  // ════════════════════════════════════════════════════════════════

  function dagenTot(datum, nu) {
    if (!datum) return null;
    var d = new Date(String(datum).slice(0, 10) + 'T00:00:00');
    if (isNaN(d)) return null;
    var n = new Date(nu || Date.now()); n.setHours(0, 0, 0, 0);
    return Math.round((d - n) / 864e5);
  }

  /* De status van één voertuig: een kleur en de punten die hem bepalen.
     Rood = nu iets aan doen, oranje = binnenkort of laten nakijken,
     groen = niets bekend. "Niets bekend" is iets anders dan "gezond":
     een voertuig dat nooit is uitgelezen krijgt dat er ook bij. */
  function status(v, nu) {
    v = v || {};
    var p = [];
    var g = v.gezondheid || {};
    var n = v.aantal || {};
    var apk = dagenTot(v.apk_tot, nu);
    if (apk != null && apk < 0) p.push({ ernst: 'rood', tekst: 'APK verlopen sinds ' + (-apk) + ' dag' + (apk === -1 ? '' : 'en') });
    else if (apk != null && apk <= 30) p.push({ ernst: 'oranje', tekst: 'APK verloopt over ' + apk + ' dag' + (apk === 1 ? '' : 'en') });
    if (n.openIssues) p.push({ ernst: g.hoogOpen ? 'rood' : 'oranje', tekst: n.openIssues + ' open punt' + (n.openIssues === 1 ? '' : 'en') });
    if (g.milAan) p.push({ ernst: 'rood', tekst: 'Motorlampje brandt' });
    var od = onderhoudAan(v) ? dagenTot(v.onderhoud_datum, nu) : null;
    if (od != null && od < 0) p.push({ ernst: 'oranje', tekst: 'Onderhoud was gepland ' + (-od) + ' dagen geleden' });
    if (!onderhoudAan(v)) { /* onderhoud bijhouden staat uit: geen punten */ }
    else if (v.onderhoud_km && v.kmstand && v.kmstand >= v.onderhoud_km) p.push({ ernst: 'oranje', tekst: 'Onderhoud: ' + (v.kmstand - v.onderhoud_km).toLocaleString('nl') + ' km over de geplande stand' });
    else if (v.onderhoud_km && v.kmstand && v.onderhoud_km - v.kmstand <= 1000) p.push({ ernst: 'info', tekst: 'Onderhoud over ' + (v.onderhoud_km - v.kmstand).toLocaleString('nl') + ' km' });
    if (typeof g.accuRust === 'number' && g.accuRust < 12.2) p.push({ ernst: 'oranje', tekst: 'Accu zwak in rust (' + nl1(g.accuRust) + ' V)' });
    // Laadspanning en koelwater uit één grens per grootheid (PLKenmerk, #532),
    // met het profiel van dit voertuig: merk, bouwjaar, brandstof, en wat de
    // auto bij de laatste verbinding zelf over het laden zei (g.laadStaat).
    var K = window.PLKenmerk, prof = K ? K.profiel(K.bronVoertuig(v)) : null;
    if (typeof g.accuLopend === 'number') {
      var ls = K ? K.laadspanning(g.accuLopend, 1000, { laad: g.laadStaat ? { staat: g.laadStaat, tekst: g.laadStaat === 'laadt_niet' ? 'de dynamo haalt niet wat de motorregeling vraagt' : '' } : null, prof: prof })
        : (g.laadStaat ? (g.laadStaat === 'laadt_niet' ? { niveau: 'fout' } : null) : ((g.accuLopend < 13.2 || g.accuLopend > 15.2) ? { niveau: 'fout' } : null));
      if (ls && (ls.niveau === 'fout' || ls.niveau === 'letop'))
        p.push({ ernst: 'oranje', tekst: 'Laadspanning ' + nl1(g.accuLopend) + ' V' + (g.laadStaat === 'laadt_niet' ? ' — de dynamo haalt niet wat de motorregeling vraagt' : ls.niveau === 'letop' ? ' (niet zeker voor deze auto)' : '') });
    }
    try { if (window.PLEigen && PLEigen.accuOordeel) PLEigen.accuOordeel({ soc: g.accuSoc, leeftijd: g.accuLeeftijd }).forEach(function (x) { p.push(x); }); }
    catch (e) { console.warn('PLGarage: accuoordeel', e); }
    // De HV-accu (#751): de laatst gelezen SoH, met de datum erbij.
    try { if (window.PLEigen && PLEigen.hvOordeel && typeof g.hvSoh === 'number') PLEigen.hvOordeel({ soh: g.hvSoh }).forEach(function (x) { p.push(x); }); }
    catch (e) { console.warn('PLGarage: HV-accuoordeel', e); }
    if (typeof g.maxKoelwater === 'number') {
      var kw = K ? K.koelwater(g.maxKoelwater, { prof: prof }) : (g.maxKoelwater >= 108 ? { niveau: 'fout', hard: true } : null);
      if (kw && (kw.niveau === 'fout' || kw.niveau === 'letop'))
        p.push({ ernst: kw.hard ? 'rood' : 'oranje', tekst: 'Koelwater liep op tot ' + Math.round(g.maxKoelwater) + ' °C' + (kw.niveau === 'letop' ? ' (niet zeker voor deze auto)' : '') });
    }
    if (Array.isArray(g.readinessNietKlaar) && g.readinessNietKlaar.length) p.push({ ernst: 'info', tekst: g.readinessNietKlaar.length + ' zelftest' + (g.readinessNietKlaar.length === 1 ? '' : 's') + ' nog niet klaar' });
    var gezien = v.laatst_gezien ? Math.round(((nu || Date.now()) - new Date(v.laatst_gezien)) / 864e5) : null;
    if (gezien == null) p.push({ ernst: 'info', tekst: 'Nog nooit uitgelezen' });
    else if (gezien > 60) p.push({ ernst: 'info', tekst: gezien + ' dagen niet uitgelezen' });
    var kleur = p.some(function (x) { return x.ernst === 'rood'; }) ? 'rood' : p.some(function (x) { return x.ernst === 'oranje'; }) ? 'oranje' : 'groen';
    return { kleur: kleur, punten: p };
  }

  function gewogenVerbruik(ritten) {
    var km = 0, l = 0;
    (ritten || []).forEach(function (r) {
      if (typeof r.verbruik_l100 === 'number' && typeof r.km === 'number' && r.km >= 2) { km += r.km; l += r.verbruik_l100 * r.km / 100; }
    });
    return km >= 20 ? { l100: Math.round(l / km * 1000) / 10, km: Math.round(km) } : null;
  }

  function mediaan(lijst) {
    var a = lijst.slice().sort(function (x, y) { return x - y; });
    if (!a.length) return null;
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  /* Advies dat uit het profiel en de ritten volgt — geen AI, geen tokens.
     Elk advies zegt waar het op gebaseerd is; zonder genoeg gegevens komt
     er geen advies, want een gok die eruitziet als een meting is erger dan
     niets. */
  function advies(v, ritten, nu) {
    v = v || {};
    ritten = ritten || [];
    var uit = [];
    var brandstof = String(v.brandstof || '');
    var diesel = brandstof === 'diesel';
    var verb = gewogenVerbruik(ritten);
    if (verb && v.verbruik_opgegeven) {
      var afw = (verb.l100 - v.verbruik_opgegeven) / v.verbruik_opgegeven;
      if (afw > 0.15) uit.push({ soort: 'verbruik', titel: 'Verbruik ' + Math.round(afw * 100) + '% hoger dan je opgaf',
        tekst: 'Gemeten ' + verb.l100.toLocaleString('nl') + ' l/100 km over ' + verb.km + ' km, tegen ' + v.verbruik_opgegeven.toLocaleString('nl') +
          ' opgegeven. Kijk eerst naar de bandenspanning en of er iets meegesleept wordt (dakkoffer, aanhanger). Blijft het hoog, laat dan de brandstoftrims en het luchtfilter nakijken.' });
      else if (afw < -0.1) uit.push({ soort: 'verbruik', titel: 'Zuiniger dan opgegeven',
        tekst: 'Gemeten ' + verb.l100.toLocaleString('nl') + ' l/100 km over ' + verb.km + ' km. Pas je opgave aan als dit je normale rijpatroon is.' });
    } else if (verb && !v.verbruik_opgegeven) {
      uit.push({ soort: 'verbruik', titel: 'Gemeten verbruik: ' + verb.l100.toLocaleString('nl') + ' l/100 km',
        tekst: 'Over ' + verb.km + ' km. Vul in je profiel in wat je normaal verbruikt, dan meldt de app het als dat gaat afwijken.' });
    }
    var kms = ritten.map(function (r) { return r.km; }).filter(function (x) { return typeof x === 'number'; });
    var mk = kms.length >= 5 ? mediaan(kms) : null;
    // De winter (#557/#558): wat het patroon van de ritten zegt. Gaat vóór
    // het algemene advies over korte ritten — één advies, niet twee.
    var WR = window.PLWinterRit, kr = null, th = null;
    if (WR) {
      try { kr = WR.korteRitten(ritten, { nu: nu || Date.now(), diesel: diesel }); th = WR.thermostaat(ritten, { nu: nu || Date.now() }); }
      catch (e) { console.warn('PLGarage: winteradvies uit de ritten', e); }
    }
    if (kr) uit.push(kr);
    if (th) uit.push(th);
    // #560: mogelijk wielslip, met de banden uit het winterprofiel.
    if (WR && typeof WR.tractie === 'function') {
      var tc = null;
      try { tc = WR.tractie(ritten, { nu: nu || Date.now(), banden: window.PLWinter ? (PLWinter.profiel() || {}).banden : null }); }
      catch (e) { console.warn('PLGarage: tractieadvies uit de ritten', e); }
      if (tc) uit.push(tc);
    }
    if (!kr && (v.rijprofiel === 'korte ritten' || (mk != null && mk < 8))) {
      uit.push({ soort: 'rijprofiel', titel: 'Veel korte ritten',
        tekst: (mk != null ? 'De helft van je ritten is korter dan ' + mk.toLocaleString('nl') + ' km. ' : '') +
          (diesel ? 'Een roetfilter regenereert pas na zo’n 15–20 minuten doorrijden. Rij af en toe een stuk snelweg, anders loopt het filter vol.'
                  : 'De motor wordt dan zelden goed warm en de accu laadt nauwelijks bij. Een langere rit per week helpt allebei.') });
    }
    if (v.turbo === 'ja') {
      var snelweg = ritten.some(function (r) { return ritBinnen('kmh', r.max_kmh) && r.max_kmh >= 100; });
      uit.push({ soort: 'turbo', titel: 'Turbo sparen',
        tekst: 'Geef pas vol gas als het koelwater boven de 80 °C is, en laat na een snelwegrit de motor even stationair lopen voor je hem uitzet.' + (snelweg ? '' : '') });
    }
    if (v.rijprofiel === 'aanhanger of caravan') {
      uit.push({ soort: 'aanhanger', titel: 'Met aanhanger of caravan',
        tekst: 'Houd onderweg het koelwater in de gaten: de Caravanrit-coach in de app waarschuwt bij oplopende temperatuur en schakeladvies.' });
    }
    // Eén grens per grootheid (PLKenmerk, #532) met het profiel van dit voertuig.
    var K = window.PLKenmerk, prof = K ? K.profiel(K.bronVoertuig(v)) : null;
    var raak = function (r) { return !!r && (r.niveau === 'fout' || r.niveau === 'letop'); };
    var heet = ritten.filter(function (r) {
      if (typeof r.max_koelwater !== 'number') return false;
      return K ? raak(K.koelwater(r.max_koelwater, { prof: prof })) : r.max_koelwater >= 105;
    });
    if (heet.length) uit.push({ soort: 'koeling', titel: 'Koelwater liep ' + heet.length + '× boven 105 °C',
      tekst: 'Laat het koelvloeistofpeil, de thermostaat en de koelventilator nakijken. Een motor die te heet wordt, kost snel veel geld.' });
    var laag = ritten.filter(function (r) {
      if (!(typeof r.min_accu === 'number' && r.min_accu > 5)) return false;
      var ls = (v.gezondheid || {}).laadStaat;
      return K ? raak(K.laadspanning(r.min_accu, 1000, { prof: prof, laad: ls ? { staat: ls, tekst: '' } : null })) : r.min_accu < 13.0;
    });
    // Wat de auto zelf over het laden zei (laadStaat) zit al in de grens hierboven (#532).
    if (laag.length >= 2) uit.push({ soort: 'laden', titel: 'Laadspanning onder 13 V tijdens het rijden',
      tekst: 'In ' + laag.length + ' ritten. Dat wijst op een dynamo of accu die het niet bijhoudt; laat de laadspanning meten.' });
    var stat = ritten.map(function (r) { return r.stationair_pct; }).filter(function (x) { return typeof x === 'number'; });
    if (stat.length >= 3 && mediaan(stat) > 30) uit.push({ soort: 'stationair', titel: 'Veel stationair draaien',
      tekst: 'Ongeveer ' + Math.round(mediaan(stat)) + '% van de rijtijd staat de motor stil te draaien. Dat kost brandstof zonder dat je opschiet.' });
    var apk = dagenTot(v.apk_tot, nu);
    if (apk != null && apk >= 0 && apk <= 60) uit.push({ soort: 'apk', titel: 'APK over ' + apk + ' dagen',
      tekst: 'Plan de keuring op tijd. Lees vooraf de foutcodes en de keuringsstatus uit, dan weet je of er iets openstaat.' });
    return uit;
  }

  /* Van een uitlezing naar issue-bewerkingen. `open` = de sleutels van de
     issues die nu open staan. Een code die gezien is → 'gezien'. Een open
     dtc-issue dat bij een VOLLEDIGE uitlezing (bevestigd én pending
     gelezen) nergens meer staat → 'opgelost'. Niet volledig gelezen =
     niets sluiten: "niet gelezen" is geen "weg" (#218). */
  function issueOps(open, u, info) {
    u = u || {};
    info = info || function () { return {}; };
    var ops = [], gezien = {};
    var sev = { high: 'hoog', med: 'midden', low: 'laag', warn: 'laag' };
    [['bevestigd', ''], ['pending', ' (in afwachting)'], ['permanent', ' (permanent)']].forEach(function (s) {
      (u[s[0]] || []).forEach(function (code) {
        if (gezien[code]) return;
        gezien[code] = true;
        var i = info(code) || {};
        ops.push({ sleutel: 'dtc:' + code, soort: 'dtc', titel: code + ' — ' + (i.desc || 'onbekende code') + s[1], ernst: sev[i.sev] || 'midden', actie: 'gezien' });
      });
    });
    var volledig = u.gelezen ? (u.gelezen.bevestigd && u.gelezen.pending !== false) : !!u.volledig;
    if (volledig) (open || []).forEach(function (sl) {
      if (/^dtc:/.test(sl) && !gezien[sl.slice(4)]) ops.push({ sleutel: sl, actie: 'opgelost' });
    });
    return ops;
  }

  /* De waakronde van één sessie als tekst voor het voertuigarchief. `hist`
     = PLWaak.historie(); `info(pid)` = { naam, eenheid }. Null als er niets
     gemeten is: een leeg rapport is geen rapport. */
  function waakTekst(hist, info, t) {
    hist = (hist || []).filter(function (h) { return h && h.n > 0; });
    if (!hist.length) return null;
    info = info || function (p) { return { naam: p, eenheid: '' }; };
    var getal = function (v) { return typeof v === 'number' && isFinite(v) ? (Math.round(v * 10) / 10).toLocaleString('nl') : '—'; };
    var bev = hist.filter(function (h) { return h.let > 0; });
    var stil = hist.filter(function (h) { return h.let === 0 && h.ok === 0 && h.stil > 0; });
    var r = ['PidLane — Waakronde', 'Datum: ' + new Date(t || Date.now()).toLocaleString('nl'),
      hist.length + ' sensoren buiten je selectie bewaakt, ' + hist.reduce(function (a, h) { return a + h.n; }, 0) + ' metingen.', ''];
    r.push('=== BEVINDINGEN (' + bev.length + ') ===');
    if (!bev.length) r.push(' geen');
    bev.forEach(function (h) {
      var i = info(h.pid) || {};
      r.push(' ' + (i.naam || h.pid) + ': ' + (h.reden || 'buiten bereik') + ' — ' + h.let + ' van ' + h.n + ' metingen, laatst ' + getal(h.waarde) + ' ' + (i.eenheid || '') +
        ' (min ' + getal(h.min) + ', max ' + getal(h.max) + ')');
    });
    r.push('', '=== ZONDER ANTWOORD (' + stil.length + ') ===');
    r.push(stil.length ? ' ' + stil.map(function (h) { return (info(h.pid) || {}).naam || h.pid; }).join(', ') : ' geen');
    r.push('', '=== NORMAAL ===');
    hist.filter(function (h) { return h.let === 0 && h.ok > 0; }).forEach(function (h) {
      var i = info(h.pid) || {};
      r.push(' ' + (i.naam || h.pid) + ': ' + getal(h.waarde) + ' ' + (i.eenheid || '') + ' (' + h.n + '×, ' + getal(h.min) + '–' + getal(h.max) + ')');
    });
    return r.join('\n');
  }

  /* En terug: de tekst van waakTekst() in delen, zodat het venster er een
     overzicht van kan maken in plaats van de kale tekst (27-09-2026: "als je
     op waakronde klikt krijg je een lelijk data-overzicht"). Leest alleen de
     vorm die waakTekst() schrijft; past een regel niet, dan komt hij onder
     `overig` en gaat er niets verloren. null = dit is geen waakrapport. */
  function waakDelen(tekst) {
    var regels = String(tekst || '').split('\n');
    if (!/^PidLane — Waakronde/.test(regels[0] || '')) return null;
    var uit = { datum: '', kop: '', bevindingen: [], stil: [], normaal: [], overig: [] };
    var deel = null;
    regels.slice(1).forEach(function (r) {
      var m;
      if (/^Datum: /.test(r)) { uit.datum = r.slice(7); return; }
      if ((m = /^=== (BEVINDINGEN|ZONDER ANTWOORD|NORMAAL)/.exec(r))) { deel = m[1]; return; }
      if (!r.trim()) return;
      if (!deel) { uit.kop = uit.kop ? uit.kop + ' ' + r : r; return; }
      if (r.trim() === 'geen') return;
      if (deel === 'BEVINDINGEN' && (m = /^ (.+?): (.*) — (\d+) van (\d+) metingen, laatst (\S+) ?(.*?)\s*\(min (.+?), max (.+?)\)$/.exec(r))) {
        uit.bevindingen.push({ naam: m[1], reden: m[2], let: +m[3], n: +m[4], waarde: m[5], eenheid: m[6], min: m[7], max: m[8] }); return;
      }
      if (deel === 'ZONDER ANTWOORD') { r.trim().split(/,\s*/).forEach(function (x) { if (x) uit.stil.push(x); }); return; }
      if (deel === 'NORMAAL' && (m = /^ (.+?): (\S+) ?(.*?)\s*\((\d+)×, (.+?)–(.+?)\)$/.exec(r))) {
        uit.normaal.push({ naam: m[1], waarde: m[2], eenheid: m[3], n: +m[4], min: m[5], max: m[6] }); return;
      }
      uit.overig.push(r.trim());
    });
    return uit;
  }

  /* Ritlabels. De klant geeft een rit een naam; `labelSom` telt per label de
     ritten en kilometers op, zodat "woon-werk" en "caravan" los te zien zijn. */
  var LABEL_VOORSTEL = ['Woon-werk', 'Zakelijk', 'Vakantie', 'Caravan', 'Beladen', 'Boodschappen', 'Proefrit'];
  /* Per label: ritten, km, liters, verbruik (gewogen, alleen met genoeg
     km — zie gewogenVerbruik) en kosten. `prijs` = € per liter of null. */
  function labelSom(ritten, prijs) {
    var som = {}, lijst = {};
    (ritten || []).forEach(function (r) {
      var l = r && r.label ? String(r.label) : null;
      if (!l) return;
      var s = som[l] = som[l] || { label: l, ritten: 0, km: 0, liters: 0 };
      (lijst[l] = lijst[l] || []).push(r);
      s.ritten++; if (typeof r.km === 'number') s.km += r.km;
      if (typeof r.liters === 'number') s.liters += r.liters;
    });
    return Object.keys(som).map(function (k) {
      var s = som[k];
      s.km = Math.round(s.km * 10) / 10; s.liters = Math.round(s.liters * 100) / 100;
      var v = gewogenVerbruik(lijst[k]);
      s.verbruik = v ? v.l100 : null;
      s.kosten = (prijs > 0 && s.liters > 0) ? Math.round(s.liters * prijs * 100) / 100 : null;
      return s;
    }).sort(function (a, b) { return b.km - a.km; });
  }

  /* Een labelvoorstel voor een rit zonder label: het label van eerdere ritten
     die er op lijken — zelfde soort dag (werkdag of weekend), vertrek binnen
     anderhalf uur, afstand binnen 25% (of 3 km). Pas bij twee gelijkende
     ritten met hetzelfde label; één toevalstreffer is geen patroon. */
  function labelSuggestie(rit, ritten) {
    if (!rit || !rit.start) return null;
    var d = new Date(rit.start); if (isNaN(d)) return null;
    var uur = d.getHours() + d.getMinutes() / 60, weekend = d.getDay() === 0 || d.getDay() === 6;
    var tel = {};
    (ritten || []).forEach(function (r) {
      if (!r || !r.label || r.id === rit.id || !r.start) return;
      var e = new Date(r.start); if (isNaN(e)) return;
      var u2 = e.getHours() + e.getMinutes() / 60, w2 = e.getDay() === 0 || e.getDay() === 6;
      var du = Math.abs(uur - u2); du = Math.min(du, 24 - du);
      if (w2 !== weekend || du > 1.5) return;
      if (typeof rit.km === 'number' && typeof r.km === 'number' && Math.abs(rit.km - r.km) > Math.max(3, 0.25 * r.km)) return;
      tel[r.label] = (tel[r.label] || 0) + 1;
    });
    var beste = null;
    Object.keys(tel).forEach(function (l) { if (tel[l] >= 2 && (!beste || tel[l] > tel[beste])) beste = l; });
    return beste;
  }

  /* De ritten van één label (of alle) als CSV en als tekst. De CSV volgt een
     Nederlandse spreadsheet: puntkomma tussen de velden, komma als decimaal. */
  function ritExport(ritten, label, prijs) {
    var rs = (ritten || []).filter(function (r) { return !label || r.label === label; });
    var getal = function (x, d) { return typeof x === 'number' && isFinite(x) ? x.toFixed(d).replace('.', ',') : ''; };
    var csv = ['datum;vertrek;km;duur_min;liters;verbruik_l100;kosten_eur;label'];
    var tekst = ['PidLane — Ritten' + (label ? ' met label "' + label + '"' : ''), ''];
    var km = 0, l = 0;
    rs.forEach(function (r) {
      var d = new Date(r.start), kost = (prijs > 0 && typeof r.liters === 'number') ? r.liters * prijs : null;
      var dat = isNaN(d) ? '' : d.toISOString().slice(0, 10), tijd = isNaN(d) ? '' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      csv.push([dat, tijd, getal(r.km, 1), r.duur_s ? Math.round(r.duur_s / 60) : '', getal(r.liters, 2), getal(r.verbruik_l100, 1), getal(kost, 2), String(r.label || '').replace(/;/g, ',')].join(';'));
      tekst.push(dat + ' ' + tijd + '  ' + getal(r.km, 1) + ' km' + (r.verbruik_l100 != null ? '  ' + getal(r.verbruik_l100, 1) + ' l/100 km' : '') + (kost != null ? '  € ' + getal(kost, 2) : '') + (r.label ? '  [' + r.label + ']' : ''));
      if (typeof r.km === 'number') km += r.km;
      if (typeof r.liters === 'number') l += r.liters;
    });
    tekst.push('', 'Totaal: ' + rs.length + ' ritten, ' + getal(km, 1) + ' km' + (l ? ', ' + getal(l, 1) + ' liter' : '') + (prijs > 0 && l ? ', € ' + getal(l * prijs, 2) : ''));
    return { csv: csv.join('\n'), tekst: tekst.join('\n'), n: rs.length };
  }

  /* Twee waakrapporten naast elkaar: per sensor de waarde in A en in B, en of
     het oordeel veranderde (normaal ↔ bevinding ↔ geen antwoord). */
  function waakVergelijk(a, b) {
    var rij = {};
    var zet = function (w, kant) {
      (w.bevindingen || []).forEach(function (x) { (rij[x.naam] = rij[x.naam] || { naam: x.naam })[kant] = { staat: 'let', waarde: x.waarde, eenheid: x.eenheid }; });
      (w.normaal || []).forEach(function (x) { (rij[x.naam] = rij[x.naam] || { naam: x.naam })[kant] = { staat: 'ok', waarde: x.waarde, eenheid: x.eenheid }; });
      (w.stil || []).forEach(function (n) { (rij[n] = rij[n] || { naam: n })[kant] = { staat: 'stil' }; });
    };
    zet(a || {}, 'a'); zet(b || {}, 'b');
    return Object.keys(rij).map(function (k) {
      var r = rij[k];
      r.veranderd = !r.a || !r.b || r.a.staat !== r.b.staat;
      return r;
    }).sort(function (x, y) { return (y.veranderd - x.veranderd) || (x.naam < y.naam ? -1 : 1); });
  }

  // ── Plausibiliteit van de rituitersten (07-11-2026) ────────────────
  /* Een rit van een klant (Jeep Avenger, 13-10 en 30-10) had "max 255 km/u"
     bij een gemiddelde van 39–48 km/u, en een andere "accu ≥ 0,0 V". Eén
     monster was genoeg, want het maximum en minimum namen elk monster.
     Wat er speelt (online nagezocht): de randen van de codering zijn wat een
     verkeerd of half antwoord oplevert — 0xFF is 255 km/u, 215 °C koelwater;
     0x00 is −40 °C; een losse byte uit een multi-frame-antwoord van een
     kloon-adapter of een andere ECU geeft een sprong. Ze vallen binnen de
     harde grenzen (PID_HARD_LIMITS), dus die vangen ze niet.
     De regel: een waarde telt voor een uiterste alleen als hij binnen het
     bereik ligt (de rand van de codering niet meegerekend) én fysiek kan
     volgen op de vorige goede waarde. Een auto versnelt of remt niet meer
     dan ~40 km/u per seconde (≈ 1,1 g), koelwater stijgt geen 5 °C per s. */
  var RIT_GRENS = {
    kmh:  { min: 0,   max: 254, sprongPerS: 40, marge: 8 },   // 255 = 0xFF, de top van één byte
    koel: { min: -39, max: 214, sprongPerS: 5,  marge: 3 },   // −40 = 0x00, 215 = 0xFF
    accu: { min: 6,   max: 20,  sprongPerS: 4,  marge: 1 }    // 0 V of ver boven 16 V: geen 12V-net
  };
  /* Puur: ligt v binnen het bereik van deze grootheid? (Ook voor wat al opgeslagen is.) */
  function ritBinnen(soort, v) {
    var g = RIT_GRENS[soort];
    return !!g && typeof v === 'number' && isFinite(v) && v >= g.min && v <= g.max;
  }
  /* Puur: mag `v` op tijd `t` volgen op de vorige goede waarde `vorig` ({v, t})?
     Zonder bruikbare vorige (begin van de rit, of na een meetgat) alleen het bereik. */
  function ritPlausibel(soort, v, t, vorig) {
    if (!ritBinnen(soort, v)) return false;
    if (!vorig || typeof vorig.v !== 'number') return true;
    var dt = (t - vorig.t) / 1000;
    if (!(dt > 0) || dt > CFG.ritGatMaxS) return true;
    var g = RIT_GRENS[soort];
    return Math.abs(v - vorig.v) <= g.sprongPerS * dt + g.marge;
  }
  /* De waarde die telt, en het geheugen erbij: een onmogelijke waarde wordt
     overgeslagen en de vorige goede blijft staan. r.goed = { soort: {v, t} }. */
  function ritGoed(r, soort, v, t) {
    r.goed = r.goed || {};
    if (typeof v !== 'number') return null;
    if (ritPlausibel(soort, v, t, r.goed[soort])) { r.goed[soort] = { v: v, t: t }; return v; }
    r.weg = r.weg || {}; r.weg[soort] = (r.weg[soort] || 0) + 1;
    return null;
  }

  // ── De ritwaarnemer: een rit als optelsom van monsters ─────────────
  function ritNieuw(t) {
    return { start: new Date(t).toISOString(), t0: t, tLaatst: t, tBeweeg: t, km: 0, s: 0, sStat: 0, sBeweeg: 0,
      maxKmh: 0, maxKoel: null, minAccu: null, liters: 0, sLiters: 0, trimSom: 0, trimN: 0, codes: [] };
  }

  /* m: { kmh, rpm, koelwater, accu, lph, maf } — elk mag ontbreken.
     brandstof: 'diesel' rekent niet met de luchtmassa (een diesel loopt
     arm, dan is λ=1 fout); zonder 015E blijft het verbruik daar leeg. */
  function ritTik(r, m, t, brandstof) {
    var dt = (t - r.tLaatst) / 1000;
    r.tLaatst = t;
    if (!(dt > 0)) return r;
    if (dt > CFG.ritGatMaxS) dt = 0;               // een meetgat is geen afgelegde weg
    // Een onmogelijke snelheid telt nergens mee: niet voor het maximum en
    // niet voor de afstand. Voor de afstand loopt de vorige goede snelheid door.
    var ruw = typeof m.kmh === 'number' ? m.kmh : null;
    var kmh = ritGoed(r, 'kmh', ruw, t);
    if (kmh == null && ruw != null && r.goed && r.goed.kmh) kmh = r.goed.kmh.v;
    if (kmh != null) {
      r.km += kmh * dt / 3600;
      if (ruw === kmh) r.maxKmh = Math.max(r.maxKmh, kmh);
      if (kmh >= 2) {
        // Weer rijden na een pauze (tanken, motor uit, even weg): dezelfde
        // rit, met de pauze erin geteld. Of het een pauze wás, weet je pas nu.
        if (t - r.tBeweeg > CFG.pauzeMinMs && r.sBeweeg > 0) { r.pauzes = (r.pauzes || 0) + 1; r.pauzeS = (r.pauzeS || 0) + (t - r.tBeweeg) / 1000; }
        r.sBeweeg += dt; r.tBeweeg = t;
      }
      else if (typeof m.rpm === 'number' && m.rpm > 300) r.sStat += dt;
    }
    r.s += dt;
    var koel = ritGoed(r, 'koel', m.koelwater, t), accu = ritGoed(r, 'accu', m.accu, t);
    if (koel != null) r.maxKoel = r.maxKoel == null ? koel : Math.max(r.maxKoel, koel);
    if (accu != null && typeof m.rpm === 'number' && m.rpm > 300) r.minAccu = r.minAccu == null ? accu : Math.min(r.minAccu, accu);
    var lph = null;
    if (typeof m.lph === 'number') lph = m.lph;
    else if (typeof m.maf === 'number' && brandstof !== 'diesel') lph = m.maf * 3600 / (14.7 * 745);
    if (lph != null && dt > 0) { r.liters += lph * dt / 3600; r.sLiters += dt; }
    if (typeof m.trim === 'number') { r.trimSom += m.trim; r.trimN++; }
    // De meetkenmerken voor de conditiescore (#475): altijd, ook als de score
    // uit staat — dan is er een nulmeting op het moment dat de klant hem aanzet.
    var cd = conditieModule();
    if (cd && dt > 0) r.cd = cd.tik(r.cd, m, dt);
    // De stand bij de laatste beweging. Een rit eindigt waar de auto stilviel,
    // niet een kwartier later toen de app dat pas zeker wist: ritKlaar() knipt
    // de staart eraf.
    if (kmh != null && kmh >= 2) r.bij = { t: t, s: r.s, sStat: r.sStat, liters: r.liters, sLiters: r.sLiters };
    return r;
  }

  /* Waar staat een lopende rit? Eén vraag, drie antwoorden, en de enige plek
     die hem beantwoordt:
       'rijdt'  er was beweging in de laatste pauzeMinMs, en er is verbinding;
       'pauze'  stil of geen verbinding, maar korter dan ritPauzeMs: rijdt de
                auto daarna weer, dan is het dezelfde rit;
       'af'     ritPauzeMs geen beweging: voorbij.
     Motor uit is dus géén einde. Stilvallen en eindigen zijn op het moment
     zelf niet te onderscheiden; pas het wegrijden (of het uitblijven ervan)
     zegt welke van de twee het was. */
  function ritStand(r, nu, verbonden) {
    if (!r) return null;
    var stil = nu - (r.tBeweeg || r.t0 || nu);
    if (stil > CFG.ritPauzeMs) return 'af';
    if (!verbonden || stil > CFG.pauzeMinMs) return 'pauze';
    return 'rijdt';
  }

  function conditieModule() {
    try { return (typeof window !== 'undefined' && window.PLConditie && typeof window.PLConditie.tik === 'function') ? window.PLConditie : null; }
    catch (e) { console.warn('PLGarage: PLConditie', e); return null; }
  }

  function nl1(x) { return (Math.round(x * 10) / 10).toFixed(1).replace('.', ','); }

  function rond(x, d) { var f = Math.pow(10, d || 1); return Math.round(x * f) / f; }

  /* Klaar → de samenvatting die naar de server gaat, of null als het geen
     rit was. Verbruik alleen als het over het grootste deel van de rit
     gemeten is — anders is het een getal over een stukje. */
  function ritKlaar(r) {
    if (!r || r.km < CFG.ritMinKm) return null;
    // Tot de laatste beweging; zie r.bij in ritTik(). Een rit van vóór die
    // regel heeft hem niet, en loopt dan tot de laatste tik zoals voorheen.
    var b = r.bij || { t: r.tLaatst, s: r.s, sStat: r.sStat, liters: r.liters, sLiters: r.sLiters };
    var extra = {};
    if (r.trimN) extra.trimLang = rond(r.trimSom / r.trimN, 1);
    if (r.pauzes) { extra.pauzes = r.pauzes; extra.pauze_s = Math.round(r.pauzeS || 0); }
    if (r.weg) extra.weg = r.weg;   // onmogelijke monsters die niet meetelden (snelheid, koelwater, accu)
    var cd = conditieModule(), cds = cd && r.cd ? cd.samenvat(r.cd) : null;
    if (cds) extra.cd = cds;
    var uit = {
      start: r.start, eind: new Date(b.t).toISOString(), duur_s: Math.round(b.s), km: rond(r.km, 1),
      gem_kmh: r.sBeweeg > 0 ? rond(r.km / (r.sBeweeg / 3600), 1) : null, max_kmh: rond(r.maxKmh, 0),
      max_koelwater: r.maxKoel, min_accu: r.minAccu != null ? rond(r.minAccu, 2) : null,
      stationair_pct: b.s > 0 ? rond(b.sStat / b.s * 100, 0) : null,
      liters: null, verbruik_l100: null, codes: r.codes.slice(0, 20),
      extra: Object.keys(extra).length ? extra : null
    };
    if (b.sLiters >= b.s * 0.7 && r.km >= 1) { uit.liters = rond(b.liters, 2); uit.verbruik_l100 = rond(b.liters / r.km * 100, 1); }
    return uit;
  }

  /* RDW open data → profielvelden. `rij` uit m9d7-ebf2 (gekentekende
     voertuigen), `brandstoffen` uit 8ys7-d773. */
  function rdwNaarProfiel(rij, brandstoffen) {
    rij = rij || {};
    var p = {};
    var dat = function (s) { s = String(s || ''); return /^\d{8}$/.test(s) ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) : null; };
    if (rij.merk) p.merk = String(rij.merk).trim();
    if (rij.handelsbenaming) p.model = String(rij.handelsbenaming).trim();
    var eerste = dat(rij.datum_eerste_toelating);
    if (eerste) p.bouwjaar = parseInt(eerste.slice(0, 4), 10);
    var apk = dat(rij.vervaldatum_apk);
    if (apk) p.apk_tot = apk;
    if (rij.cilinderinhoud) p.cilinderinhoud = parseInt(rij.cilinderinhoud, 10) || null;
    var oms = (brandstoffen || []).map(function (b) { return String(b.brandstof_omschrijving || '').toLowerCase(); });
    var kw = (brandstoffen || []).map(function (b) { return parseFloat(b.nettomaximumvermogen); }).filter(function (x) { return x > 0; });
    if (kw.length) p.vermogen_kw = Math.round(Math.max.apply(null, kw));
    var el = oms.indexOf('elektriciteit') >= 0;
    var fos = oms.filter(function (o) { return o && o !== 'elektriciteit'; })[0];
    // Een mild hybride is zijn verbranding (aandrijfUitRdw, pidlane-voertuigdata.js).
    var ad = (typeof aandrijfUitRdw === 'function') ? aandrijfUitRdw(brandstoffen || [], rij.merk) : null;
    if (typeof aandrijfUitRdw !== 'function') console.warn('PLGarage: aandrijfUitRdw ontbreekt — een mild hybride wordt als hybride opgeslagen');
    // Data voor de grenzen van aandrijfUitRdw (#695): één logregel per model.
    try { if (ad && window.PLKenmerk && PLKenmerk.vormLog) PLKenmerk.vormLog(ad, { merk: rij.merk, model: rij.handelsbenaming, jaar: String(rij.datum_eerste_toelating || '').slice(0, 4) }); }
    catch (e) { console.warn('PLGarage: aandrijfregel niet gelogd (#695)', e); }
    if (ad && ad.vorm === 'mild') p.brandstof = ad.brandstof;
    else if (el && fos) p.brandstof = 'hybride';
    else if (el) p.brandstof = 'elektrisch';
    else if (fos === 'benzine' || fos === 'diesel' || fos === 'lpg' || fos === 'cng') p.brandstof = fos;
    if (p.cilinderinhoud) p.motor = (Math.round(p.cilinderinhoud / 100) / 10).toFixed(1).replace('.', ',') + ' liter' + (p.vermogen_kw ? ', ' + p.vermogen_kw + ' kW (' + Math.round(p.vermogen_kw * 1.36) + ' pk)' : '');
    return p;
  }

  /* Wat de verbonden auto zelf over zijn profiel zegt: merk/model/jaar uit
     vehicleInfo, turbo uit de PID-gate (alleen als het bewijs er is). */
  function profielUitVerbinding(vi, turboBewezen) {
    vi = vi || {};
    var p = {};
    if (vi.merk) p.merk = vi.merk;
    if (vi.model) p.model = vi.model;
    if (vi.year && /^\d{4}$/.test(String(vi.year))) p.bouwjaar = parseInt(vi.year, 10);
    var b = String(vi.brandstof || '').toLowerCase();
    if (/diesel/.test(b)) p.brandstof = 'diesel'; else if (/benzine|gasoline|petrol/.test(b)) p.brandstof = 'benzine';
    if (turboBewezen === true) p.turbo = 'ja';
    return p;
  }

  /* Wat "Voertuig toevoegen" al weet (#476). Het kenteken staat al in de
     verbindingsstap (pl_kenteken, pidlane-bt.js); het nog eens laten typen was
     dubbel werk. Een kenteken dat al bij een voertuig staat vult hij niet in.
     De VIN en het profiel van de verbonden auto alleen via "Nieuw voertuig"
     bij die auto (`onbekend`): anders koppelt een tweede auto de VIN van de
     eerste. Puur. */
  function voorinvulNieuw(onbekend, kenteken, actief) {
    var v = onbekend ? Object.assign({ vin_pseudo: onbekend.pseudo }, onbekend.profiel) : {};
    var norm = function (k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    var k = norm(kenteken);
    var al = (actief || []).some(function (x) { return norm(x.kenteken) === k; });
    if (k.length >= 4 && !al) v.kenteken = k;
    return v;
  }

  // ════════════════════════════════════════════════════════════════
  //  OPSLAG, SERVER, WACHTRIJ
  // ════════════════════════════════════════════════════════════════

  function lees(k, standaard) {
    try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : standaard; }
    catch (e) { console.warn('PLGarage: lokale opslag ' + k + ' onleesbaar', e); return standaard; }
  }
  function schrijf(k, v) {
    try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }
    catch (e) { console.warn('PLGarage: lokale opslag ' + k + ' niet te schrijven', e); }
  }

  function wie() { try { return String((window.currentUser && window.currentUser.user) || '').toLowerCase(); } catch (e) { return ''; } }

  /* Wie Mijn voertuigen heeft: een klant, en sinds 10-10-2026 ook een
     beheerder, voor zijn eigen auto's (de server geeft hem een eigen ruimte,
     platformAuth in worker.js). Een monteur niet. */
  function magPlatform() {
    try { var u = window.currentUser, r = u && String(u.role || '').toLowerCase(); return r === 'klant' || r === 'admin'; }
    catch (e) { return false; }
  }

  async function api(actie, data) {
    if (typeof plFetch !== 'function') throw new Error('plFetch ontbreekt');
    var r = await plFetch('/klant/platform', { method: 'POST', json: Object.assign({ actie: actie }, data || {}) });
    var d = {};
    try { d = await r.json(); } catch (e) { throw new Error('Onleesbaar antwoord van de server (' + r.status + ')'); }
    if (!r.ok || !d.ok) {
      var f = new Error(d.error || ('Serverfout ' + r.status));
      f.status = r.status; f.data = d;
      throw f;
    }
    // Nodig een vriend uit (14-11-2026): de eerste auto van een uitgenodigde
    // vriend levert tegoed op. De worker beslist; hier alleen de melding.
    if (actie === 'voertuig_opslaan' && d.uitnodiging && d.uitnodiging.beloond && window.PLVriend) {
      try { PLVriend.beloond(d.uitnodiging); } catch (e) { console.warn('PLGarage: uitnodigingsbonus niet gemeld', e); }
    }
    return d;
  }

  // Wat onderweg niet weg kon, gaat later. Alleen schrijfacties die veilig
  // twee keer kunnen (rit en rapport ontdubbelt de server zelf).
  function inWachtrij(actie, data) {
    var q = lees(OPSLAG.wachtrij, []);
    q.push({ actie: actie, data: data, t: Date.now() });
    while (q.length > CFG.wachtrijMax) q.shift();
    schrijf(OPSLAG.wachtrij, q);
  }
  var _legen = false;
  async function wachtrijLegen() {
    if (_legen || !magPlatform()) return;
    var q = lees(OPSLAG.wachtrij, []);
    if (!q.length) return;
    _legen = true;
    try {
      var rest = [];
      for (var i = 0; i < q.length; i++) {
        try { await api(q[i].actie, q[i].data); }
        catch (e) {
          // 4xx behalve 401/403/429 = dit wordt nooit iets; weggooien en zeggen.
          if (e.status && e.status >= 400 && e.status < 500 && [401, 403, 429].indexOf(e.status) < 0) console.warn('PLGarage: wachtrij-item geweigerd, weggegooid: ' + q[i].actie + ' — ' + e.message);
          else rest.push(q[i]);
        }
      }
      schrijf(OPSLAG.wachtrij, rest);
    } finally { _legen = false; }
  }

  async function schrijfOfWacht(actie, data) {
    try { return await api(actie, data); }
    catch (e) {
      if (!e.status || e.status >= 500 || e.status === 429) { inWachtrij(actie, data); return { ok: false, inWachtrij: true }; }
      throw e;
    }
  }

  // ════════════════════════════════════════════════════════════════
  //  STAND
  // ════════════════════════════════════════════════════════════════

  var _st = { stand: lees(OPSLAG.stand, null), actiefId: lees(OPSLAG.actief, null), fout: null, bezig: false,
    view: 'lijst', vid: null, tab: 'overzicht', cache: {}, onbekend: null, gekoppeld: null, rit: null };

  function voertuigen(alleActief) {
    var l = (_st.stand && _st.stand.voertuigen) || [];
    return alleActief ? l.filter(function (v) { return v.status === 'actief'; }) : l;
  }
  function voertuig(id) { return voertuigen().filter(function (v) { return v.id === id; })[0] || null; }
  function actief() {
    var v = voertuig(_st.actiefId);
    return v && v.status === 'actief' ? v : null;
  }
  function zetActief(id) {
    _st.actiefId = id; schrijf(OPSLAG.actief, id);
    tekenKaart();
  }

  async function ververs() {
    if (!magPlatform()) return null;
    _st.bezig = true; _st.fout = null;
    try {
      var d = await api('stand');
      d.__u = wie();                                   // van wie deze kopie is
      _st.stand = d; schrijf(OPSLAG.stand, d);
      var act = voertuigen(true);
      if (!actief() && act.length) zetActief(act[0].id);
      wachtrijLegen();
      return d;
    } catch (e) {
      _st.fout = e.message;
      console.warn('PLGarage: stand ophalen mislukt — de bewaarde kopie blijft staan', e);
      return null;
    } finally { _st.bezig = false; teken(); tekenKaart(); }
  }

  // ════════════════════════════════════════════════════════════════
  //  KOPPELINGEN MET DE REST VAN DE APP
  // ════════════════════════════════════════════════════════════════

  /* Elk rapport dat registerSessionReport() ziet. AI-rapporten en
     foutcode-uitlezingen; txt/pdf zijn een ander jasje om hetzelfde. */
  function rapport(rec) {
    try {
      if (!rec || !magBewaren()) return;
      if (rec.type !== 'ai' && rec.type !== 'dtc') return;
      var v = actief();
      if (!rec.text) return;
      schrijfOfWacht('rapport_opslaan', { voertuig_id: v.id, soort: rec.type, titel: rec.title || '', tekst: String(rec.text).slice(0, 120000) })
        .then(function () { if (_st.cache[v.id]) delete _st.cache[v.id].rapporten; })
        .catch(function (e) { console.warn('PLGarage: rapport niet bewaard', e); });
    } catch (e) { console.warn('PLGarage.rapport', e); }
  }

  /* Na een uitlezing (PLFoutcodes of het oude tabblad): issues bijwerken en
     de gezondheid meenemen. `u` = { bevestigd, pending, permanent, gelezen,
     readiness? } */
  async function foutcodes(u) {
    try {
      if (!u || !magBewaren()) return;
      var v = actief();
      var info = function (c) { try { return (typeof dtcInfo === 'function') ? dtcInfo(c) : {}; } catch (e) { return {}; } };
      var bestaand = [];
      try { bestaand = ((await api('issues', { voertuig_id: v.id })).issues || []).filter(function (i) { return i.status === 'open'; }).map(function (i) { return i.sleutel; }); }
      catch (e) { console.warn('PLGarage: open issues niet opgehaald — alleen toevoegen, niets sluiten', e); }
      var ops = issueOps(bestaand, u, info);
      var nieuw = ops.filter(function (o) { return o.actie === 'gezien' && bestaand.indexOf(o.sleutel) < 0; });
      if (nieuw.length && voorkeurMelding('meldingPunten', false)) melding('🔴 ' + nieuw.length + ' nieuw open punt' + (nieuw.length === 1 ? '' : 'en') + ' bij ' + (v.naam || 'je voertuig'));
      if (ops.length) await schrijfOfWacht('issues_bijwerken', { voertuig_id: v.id, ops: ops });
      var g = Object.assign({}, v.gezondheid || {});
      g.codes = (u.bevestigd || []).length + (u.pending || []).length;
      g.hoogOpen = ops.some(function (o) { return o.actie === 'gezien' && o.ernst === 'hoog'; });
      if (u.readiness) { g.milAan = !!u.readiness.mil; g.readinessNietKlaar = u.readiness.nietKlaar || []; }
      g.gemeten = new Date().toISOString();
      await schrijfOfWacht('status_opslaan', { voertuig_id: v.id, gezondheid: g });
      delete _st.cache[v.id];
      ververs();
    } catch (e) { console.warn('PLGarage.foutcodes', e); }
  }

  /* Eerdere rapporten van het actieve voertuig als context voor een analyse
     ("oude data meenemen", Mijn voorkeuren). Opgehaald zodra het voertuig
     bekend is, want de analyse zelf wacht niet op het netwerk. Hoogstens drie,
     van elk alleen de kern (plRapportKern in pidlane-archief.js). */
  var _eerder = { vid: null, blok: '', n: 0, bezig: false };
  async function eerderHalen() {
    var v = actief();
    if (!magBewaren() || !v || _eerder.bezig || _eerder.vid === v.id) return;
    _eerder.bezig = true;
    try {
      var lijst = ((await api('rapporten', { voertuig_id: v.id, limiet: 3 })).rapporten || []).slice(0, 3);
      var delen = [];
      for (var i = 0; i < lijst.length; i++) {
        var r = (await api('rapport', { id: lijst[i].id })).rapport;
        if (r && r.tekst) delen.push('--- ' + (r.titel || r.soort) + ' (' + String(r.aangemaakt).slice(0, 10) + ') ---\n' + (window.plRapportKern ? plRapportKern(r.tekst) : String(r.tekst).slice(0, 600)));
      }
      _eerder = { vid: v.id, n: delen.length, bezig: false,
        blok: delen.length ? '\n\nEERDERE RAPPORTEN VAN DIT VOERTUIG (uit eerdere sessies, nieuwste eerst — vergelijk: wat is verbeterd, verslechterd of nieuw; herhaal ze niet):\n' + delen.join('\n') : '' };
    } catch (e) { _eerder.bezig = false; console.warn('PLGarage: eerdere rapporten niet opgehaald', e); }
  }
  function eerderBlok() { var v = actief(); return (v && !isDemo() && _eerder.vid === v.id) ? _eerder.blok : ''; }
  function eerderAantal() { var v = actief(); return (v && !isDemo() && _eerder.vid === v.id) ? _eerder.n : 0; }

  /* Een demo is een verzonnen auto. Wat daar gemeten, uitgelezen of
     geanalyseerd wordt, hoort nooit bij het actieve (echte) voertuig: geen
     rapport, geen open punt, geen gezondheid, geen dossier, en ook geen
     eerdere rapporten van de echte auto als context voor een demo-analyse. */
  function isDemo() { try { return typeof demoMode !== 'undefined' && !!demoMode; } catch (e) { return false; } }
  function magBewaren() { return !isDemo() && magPlatform() && !!(_st.stand && _st.stand.akkoord) && !!actief(); }

  /* De waakronde vond iets buiten bereik → een open punt bij het voertuig.
     Eén keer per sensor per sessie: een volgende sessie met dezelfde
     bevinding telt de server op via "gezien". */
  var _waakGemeld = {};
  function waakBevinding(pid, titel) {
    try {
      if (!magBewaren() || !pid || _waakGemeld[pid]) return;
      _waakGemeld[pid] = true;
      var v = actief();
      if (voorkeurMelding('meldingPunten', false)) melding('👁 Nieuw open punt bij ' + (v.naam || 'je voertuig') + ': ' + String(titel || pid).slice(0, 80));
      schrijfOfWacht('issues_bijwerken', { voertuig_id: v.id, ops: [{ sleutel: 'waak:' + pid, soort: 'bevinding', titel: String(titel || pid).slice(0, 160), ernst: 'midden', actie: 'gezien' }] })
        .then(function () { if (_st.cache[v.id]) delete _st.cache[v.id].issues; })
        .catch(function (e) { console.warn('PLGarage: waakbevinding niet bewaard', e); });
    } catch (e) { console.warn('PLGarage.waakBevinding', e); }
  }

  // De waakronde stopt → het resultaat als rapport bij het voertuig.
  function waakKlaar(hist, info) {
    try {
      if (!magBewaren()) return;
      var tekst = waakTekst(hist, info);
      if (!tekst) return;
      var v = actief();
      var n = (hist || []).filter(function (h) { return h && h.let > 0; }).length;
      schrijfOfWacht('rapport_opslaan', { voertuig_id: v.id, soort: 'waak', titel: 'Waakronde — ' + (n ? n + ' bevinding' + (n === 1 ? '' : 'en') : 'geen bevindingen'), tekst: tekst })
        .then(function () { if (_st.cache[v.id]) delete _st.cache[v.id].rapporten; })
        .catch(function (e) { console.warn('PLGarage: waakrapport niet bewaard', e); });
    } catch (e) { console.warn('PLGarage.waakKlaar', e); }
  }

  /* Het Voertuigoverzicht (openVehicleOverview in pidlane-voertuigdata.js)
     leest en schrijft voor een klant het actieve voertuig hier, in plaats
     van een tweede lijst in localStorage die met Mijn voertuigen uit de pas
     loopt. */
  /* Het dossier om te tónen (19-11-2026). dossier() gaf alleen iets als er
     ook bewaard mocht worden: geen demo en een akkoord. Daardoor bleef het
     Voertuigoverzicht half leeg (63% compleet, km-stand leeg) terwijl het
     profiel in Mijn voertuigen gewoon geladen was. Lezen mag met elk actief
     voertuig van een ingelogde klant; schrijven blijft achter magBewaren(). */
  function dossierLees() {
    if (!magPlatform()) return null;
    var v = actief();
    return v ? dossierVan(v) : null;
  }
  function dossier() {
    if (!magBewaren()) return null;
    return dossierVan(actief());
  }
  function dossierVan(v) {
    return { id: v.id, naam: v.naam || [v.merk, v.model].filter(Boolean).join(' ') || 'je voertuig',
      km: v.kmstand != null ? String(v.kmstand) : '', beurt: v.onderhoud_laatst || '', distributie: v.distributie || '', bijz: v.notities || '',
      merk: v.merk || '', model: v.model || '', year: v.bouwjaar != null ? String(v.bouwjaar) : '', brandstof: v.brandstof || '' };
  }
  async function dossierBewaar(d) {
    if (!magBewaren()) return null;
    var v = actief();
    var km = String(d.km || '').replace(/[^0-9]/g, '');
    var b = String(d.brandstof || '').toLowerCase().trim();
    var jaar = String(d.year || '').replace(/[^0-9]/g, '');
    var w = { id: v.id, kmstand: km ? parseInt(km, 10) : null, onderhoud_laatst: d.beurt || null, distributie: d.distributie || null,
      notities: d.bijz || null, merk: d.merk || null, model: d.model || null };
    if (/^\d{4}$/.test(jaar)) w.bouwjaar = parseInt(jaar, 10);
    if (['benzine', 'diesel', 'hybride', 'plug-in hybride', 'elektrisch', 'lpg', 'cng'].indexOf(b) >= 0) w.brandstof = b;
    var r = await api('voertuig_opslaan', { voertuig: w });
    delete _st.cache[v.id];
    await ververs();
    return r.voertuig;
  }

  function pv(pid) {
    try { var x = (typeof pidVals !== 'undefined') ? pidVals[pid] : undefined; return typeof x === 'number' && isFinite(x) ? x : undefined; }
    catch (e) { return undefined; }
  }
  /* App-maten voor de meetopdracht van #560 (methode 1): wat de vier
     wielen in DEZE rit deden. null = niet gemeten, geen 0. */
  function maat(naam) {
    var a = _st.rit && _st.rit.cd;
    if (!a) return null;
    switch (naam) {
      case 'wiel-rijden-s': return a.wsR ? Math.round(a.wsR) : null;
      case 'wiel-vers-s': return a.wsR ? Math.round(a.wsD || 0) : null;
      case 'wiel-vers-pct': return a.wsR ? Math.round((a.wsD || 0) / a.wsR * 100) : null;
      case 'wiel-slip-n': return a.wsD ? (a.wsn || 0) : null;
      case 'wiel-afwijking-pct': return a.wvN ? Math.round(a.wvS / a.wvN * 10) / 10 : null;
      // #669: na de nulstand van deze rit (PLConditie, zonder gas geleerd).
      case 'wiel-rest-pct': return a.wrN ? Math.round(a.wrS / a.wrN * 10) / 10 : null;
      case 'wiel-schaal-pct': { var s = window.PLConditie && PLConditie.samenvat ? PLConditie.samenvat(a) : null; return s && typeof s.wf === 'number' ? s.wf : null; }
    }
    return null;
  }

  // De vier wielsnelheden uit de ABS-module (#560, methode 1), met hun
  // updatetijd; null als deze auto ze niet als eigen sensor heeft.
  function wielMeting() {
    try {
      var c = (window.PLEigen && typeof PLEigen.wielCodes === 'function') ? PLEigen.wielCodes() : null;
      if (!c) return null;
      var uit = {};
      Object.keys(c).forEach(function (r) { uit[r] = { v: pv(c[r]), t: pvT(c[r]) }; });
      return uit;
    } catch (e) { console.warn('PLGarage: wielsnelheden niet leesbaar', e); return null; }
  }
  // Wanneer een PID voor het laatst ververst werd (#560): de tractieherkenning
  // telt alleen verse monsters.
  function pvT(pid) {
    try { var t = (typeof _pidLastUpd !== 'undefined') ? _pidLastUpd[pid] : undefined; return typeof t === 'number' ? t : undefined; }
    catch (e) { console.warn('PLGarage: updatetijd van ' + pid + ' niet leesbaar', e); return undefined; }
  }
  /* De toestemming meteen na inloggen vragen (14-10-2026). Daarvóór kwam ze
     pas als je zelf Mijn voertuigen opende; tot dan herkende de app de auto
     niet en zette ze de vaste sensoren en displays van het voertuig niet aan.
     Eén keer per gebruiker en tekstversie: "Nu niet" geldt tot de tekst
     verandert. Puur: test-garage.js toetst hem. */
  function akkoordVragen(stand, demo, nuNiet, u) {
    if (!stand || stand.akkoord || demo) return false;
    return nuNiet !== String(u || '') + '|' + String(stand.akkoordVersie || '');
  }
  function nuNiet() {
    var st = _st.stand;
    if (st && !st.akkoord) schrijf(OPSLAG.nuNiet, wie() + '|' + String(st.akkoordVersie || ''));
    sluit();
  }

  function isVerbonden() { try { return typeof connected !== 'undefined' && !!connected && !(typeof demoMode !== 'undefined' && demoMode); } catch (e) { return false; } }

  // Welke auto hangt er aan? Pseudoniem van de VIN tegen de voertuigen.
  var _vinGezien = null, _selPogingen = 0;
  /* Klaar met verbinden? Pas dan staan de PID-lijst en de standaardset, en
     pas dan past de vaste selectie. Tot 28-09-2026 herkende deze functie de
     auto al op de VIN die de app bij het opstarten uit de vorige sessie
     terugzette — vóór de PID-lijst er was. Er paste niets, en omdat de VIN
     als "gezien" gold, werd het nooit opnieuw geprobeerd. */
  function verbindingKlaar() {
    try {
      var k = window._plVerbindingKlaar;
      if (typeof k === 'number' && k > 0) return true;
      // Een verbindingsweg die de vlag niet zet (remote): na een minuut met
      // een PID-lijst is het verbinden hoe dan ook voorbij.
      return typeof supportedPIDs !== 'undefined' && supportedPIDs.size > 0 && _st.verbondenSinds && Date.now() - _st.verbondenSinds > 60000;
    } catch (e) { console.warn('PLGarage: verbindingsstand onleesbaar', e); return false; }
  }
  /* De sensoren van dit voertuig aanzetten. Eigen en berekende PIDs komen
     ERBIJ (bovenop de standaardset of wat er stond); staan er ook gewone PIDs
     in de vaste selectie (Mijn voorkeuren → Vastleggen), dan vervangt die de
     rest, met de eigen en berekende erbij. Geeft het aantal. */
  function pasSelectieToe(v) {
    try { if (window.PLEigen) PLEigen.zet(v.eigen_pids, v.naam); } catch (e) { console.warn('PLGarage: eigen PIDs niet gezet', e); }
    var sel = Array.isArray(v.pid_selectie) ? v.pid_selectie : [];
    if (!sel.length || !window.PLVoorkeur) return 0;
    var extra = function (p) {
      try { return (window.PLEigen && PLEigen.is(p)) || (typeof plIsBerekend === 'function' && plIsBerekend(p)) || (typeof plIsTelemetrie === 'function' && plIsTelemetrie(p)); }
      catch (e) { console.warn('PLGarage: soort sensor onbekend', e); return false; }
    };
    var basis = sel.filter(function (p) { return !extra(p); });
    return PLVoorkeur.selectieToepassen(sel, v.naam || v.merk, { erbij: !basis.length }) || 0;
  }
  /* Blok 5 (28-09-2026): staan de vaste sensoren van het gekoppelde voertuig
     aan na het verbinden? Alleen wat in de keuzelijst staat telt (een code die
     de auto niet heeft, kan niet aan). Puur: test-garage.js toetst hem.
     `opgeruimd` (09-10-2026): wat de PID-poort onderweg uitzette omdat de
     auto niet antwoordde. Die staat terecht uit; op 09-10 gaf 221E1C (ATF)
     daarvoor een FOUT terwijl blok 14 in dezelfde run de opruiming zag. */
  function selectieOordeel(v, actief, lijst, opgeruimd) {
    if (!v) return { staat: 'LET OP', detail: 'geen voertuig uit Mijn voertuigen gekoppeld (niet herkend op het chassisnummer, of geen klant)' };
    var sel = Array.isArray(v.pid_selectie) ? v.pid_selectie : [];
    if (!sel.length) return { staat: 'LET OP', detail: 'bij ' + (v.naam || 'dit voertuig') + ' zijn geen vaste sensoren vastgelegd' };
    var weg = Array.isArray(opgeruimd) ? opgeruimd : [];
    var kan = sel.filter(function (p) { return lijst.indexOf(p) >= 0; });
    var uit = kan.filter(function (p) { return actief.indexOf(p) < 0; });
    var mist = uit.filter(function (p) { return weg.indexOf(p) < 0; });
    var stil = uit.filter(function (p) { return weg.indexOf(p) >= 0; });
    var d = kan.length + ' van de ' + sel.length + ' vaste sensoren van ' + (v.naam || 'dit voertuig') + ' kan deze verbinding leveren';
    if (mist.length) return { staat: 'FOUT', detail: d + ', maar niet aan: ' + mist.join(', ') };
    if (stil.length) return { staat: 'LET OP', detail: d + '; uit omdat de auto niet antwoordde (opgeruimd): ' + stil.join(', ') };
    if (!kan.length) return { staat: 'LET OP', detail: d + ' — de keuzelijst kent er geen van (eigen PIDs gezet?)' };
    return { staat: 'ok', detail: d + ', en ze staan alle ' + kan.length + ' aan' };
  }
  /* OBDb binnenhalen voor één voertuig: zoeken, en wat bruikbaar is in de
     bibliotheek van dit model zetten. Gratis (geen AI, geen tegoed). De tekst
     zegt ook wat er NIET bruikbaar was en waarom: extended addressing (BMW,
     MINI) en het 29-bit-schema van Volvo kan de app nog niet vragen; een
     ander antwoordadres (VAG, PSA, Opel) wel, sinds 22-10-2026. Kwam de code
     van een zustermodel (Skoda Octavia → Golf), dan zegt de tekst dat. */
  function obdbHaal(repo) { return api('obdb_bestand', { repo: repo }); }
  // De steunlijst van het bouwjaar (#670): alleen wat dit jaar heeft, zonder kap van 60.
  function obdbHaalSteun(repo, jaar) { return api('obdb_steun', { repo: repo, jaar: jaar }); }
  async function obdbBinnenhalen(vid, v) {
    var r = await PLEigen.zoekObdb(v, obdbHaal, obdbHaalSteun);
    if (!r.ok) return { tekst: '✗ ' + r.fout };
    try { if (r.mode01 && typeof presetNaSteun === 'function') presetNaSteun(r.mode01); }
    catch (x) { console.warn('PLGarage: preset na OBDb niet bijgesteld', x); }
    if (!r.repo) return { tekst: 'Dit model staat (nog) niet in OBDb. Gezocht als: ' + (r.geprobeerd || []).join(', ') + '.' };
    var niet = r.nietBruikbaar ? ' ' + r.nietBruikbaar + ' code' + (r.nietBruikbaar === 1 ? '' : 's') + ' uit OBDb gebruik' + (r.nietBruikbaar === 1 ? 't' : 'en') + ' een adressering die de app nog niet kent (BMW, Volvo).' : '';
    var zus = r.tweeling ? ' Je model staat niet in OBDb; deze codes komen van ' + r.repo + ', dezelfde auto onder een ander merk.' : '';
    if (!r.kandidaten.length) return { tekst: 'OBDb kent ' + r.repo + ', maar geen leescode die deze app kan gebruiken.' + niet };
    try {
      // De bibliotheek neemt er 60 per keer (de Worker weigert meer); de
      // zoekronde zelf test er met de steunlijst meer (zie _pzStart).
      var d = await api('pidbib_kandidaten', { voertuig_id: vid, lijst: r.kandidaten.slice(0, 60), bron: 'obdb' });
      return { erbij: d.erbij, tekst: '✓ ' + d.erbij + ' nieuwe kandida' + (d.erbij === 1 ? 'at' : 'ten') + ' in de lijst' +
        (r.kandidaten.length > d.erbij ? ' (' + (r.kandidaten.length - d.erbij) + ' stonden er al of vielen af)' : '') + '. De nuttigste (laadspanning, accu, banden) staan bovenaan; test ze op je auto.' + zus + niet };
    } catch (x) { return { tekst: '✗ ' + x.message }; }
  }
  /* Vanzelf, één keer per voertuig per dertig dagen (17-10-2026): zodra de
     auto herkend is of zijn sensorlijst geopend wordt. Bij de CX-5 moest je
     zelf op "Zoek codes" drukken; wie dat niet weet, krijgt zijn model nooit
     te zien. Zit er al iets uit OBDb in de bibliotheek, dan niet. */
  var OBDB_OPNIEUW_MS = 30 * 864e5;
  async function obdbVanzelf(v, lijst) {
    if (!v || !v.id || !v.merk || !v.model || !window.PLEigen || !PLEigen.zoekObdb) return null;
    var sl = 'pl_obdb_vanzelf_' + v.id, nu = Date.now(), eerder = Number(lees(sl) || 0);
    if (eerder && nu - eerder < OBDB_OPNIEUW_MS) return null;
    if (Array.isArray(lijst) && lijst.some(function (b) { return b.bron === 'obdb'; })) { schrijf(sl, nu); return null; }
    schrijf(sl, nu);
    try {
      var r = await obdbBinnenhalen(v.id, v);
      if (r.erbij) melding('📚 ' + r.erbij + ' codes voor je ' + (v.merk || '') + ' uit OBDb klaargezet — Mijn voertuigen → Sensoren');
      return r;
    } catch (x) { console.warn('PLGarage: OBDb vanzelf ophalen mislukt', x); return null; }
  }

  async function herkenAuto() {
    var vi = (typeof vehicleInfo !== 'undefined' && vehicleInfo) || {};
    if (!(_st.stand && _st.stand.akkoord)) return;
    // Geen chassisnummer na het verbinden (oudere auto, adapter die 0902 niet
    // doorgeeft): dan het actieve voertuig, net als gearKoppel() voor de eigen
    // PIDs. Tot 06-11-2026 ging de aangevinkte selectie dan nooit aan.
    if (!vi.vin) { if (verbindingKlaar()) selectieZonderVin(); return; }
    if (vi.vin === _vinGezien) return;
    if (!verbindingKlaar()) return;
    _vinGezien = vi.vin;
    var ps = null;
    try { ps = (typeof _vlVinPseudoniem === 'function') ? await _vlVinPseudoniem(vi.vin) : null; }
    catch (e) { console.warn('PLGarage: pseudoniem niet te maken', e); }
    if (!ps) return;
    var hit = voertuigen(true).filter(function (v) { return v.vin_pseudo === ps; })[0];
    if (hit) {
      _st.onbekend = null;
      if (_st.actiefId !== hit.id) { zetActief(hit.id); melding('🚗 Verbonden met ' + (hit.naam || hit.merk || 'je voertuig')); }
      _st.gekoppeld = hit.id;
      var kErbij = kentekenErbij(hit, kentVerbinding());
      if (kErbij) kentekenKoppel(hit, kErbij).catch(function (x) { console.warn('PLGarage: kenteken van de verbinding niet bij het voertuig gezet', x); });
      // De kennis van dit model vanzelf binnenhalen (gratis, één keer per maand).
      api('pidbib_lijst', { voertuig_id: hit.id }).then(function (d) { return obdbVanzelf(hit, d && d.lijst); })
        .catch(function (x) { console.warn('PLGarage: bibliotheek voor OBDb vanzelf niet te laden', x); });
      // De vaste sensorselectie van deze auto (Mijn voorkeuren). Alleen na een
      // herkenning op het chassisnummer: de set van een diesel hoort niet op
      // een andere auto terecht te komen.
      var n = 0;
      try { n = pasSelectieToe(hit); } catch (e) { console.warn('PLGarage: vaste sensorselectie niet toegepast', e); }
      // Paste er niets terwijl er wel iets vastligt: nog eens proberen (de
      // keuzelijst kan nog in opbouw zijn), hoogstens vijf keer.
      if (!n && Array.isArray(hit.pid_selectie) && hit.pid_selectie.length && ++_selPogingen < 5) _vinGezien = null;
      else _selPogingen = 0;
      return;
    }
    _st.onbekend = { pseudo: ps, profiel: profielUitVerbinding(vi) };
    melding('🚗 Deze auto staat nog niet in Mijn voertuigen — ☰ → Mijn voertuigen');
    teken();
  }

  /* Zonder chassisnummer herkent het bevestigde kenteken de auto
     (PLIdentiteit, 08-11-2026): de set van het actieve voertuig gaat alleen
     aan als zijn kenteken dat van de verbinding is. Tot die datum ging hij op
     elke auto zonder VIN aan — ook op een andere auto, met de PID-poort als
     enige rem, en die rekende met de brandstof van de vorige. Een auto die
     op zijn VIN níét herkend is (_st.onbekend) krijgt niets. */
  /* Een auto die op zijn chassisnummer herkend is maar in Mijn voertuigen
     geen kenteken heeft, krijgt het bevestigde kenteken van de verbinding
     (PLIdentiteit hangt dat zelf aan deze VIN). Een kenteken dat er al
     staat, overschrijft de verbinding nooit. Puur: het kenteken of null. */
  function kentekenErbij(v, kentVerb) {
    if (!v || String(v.kenteken || '').replace(/[^A-Za-z0-9]/g, '')) return null;
    var k = String(kentVerb || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return k.length >= 4 ? k : null;
  }
  async function kentekenKoppel(v, k) {
    var d = await api('voertuig_opslaan', { voertuig: { id: v.id, kenteken: k } });
    if (d.kentekenOpgeslagen === false) { melding('Het kenteken kon niet versleuteld bewaard worden en is niet opgeslagen'); return; }
    delete _st.cache[v.id];
    await ververs();
    await rdwNaOpslaan(voertuig(v.id) || Object.assign({}, v, { kenteken: k }));
  }
  var GEEN_VIN = '-';
  function kentVerbinding() { return window.PLIdentiteit ? PLIdentiteit.kenteken() : ''; }
  function zelfdeKenteken(a, b) {
    var n = function (k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    return !!n(a) && n(a) === n(b);
  }
  function selectieZonderVin() {
    if (_vinGezien === GEEN_VIN || _st.onbekend) return 0;
    var v = actief(); if (!v) return 0;
    if (!zelfdeKenteken(v.kenteken, kentVerbinding())) return 0;
    _vinGezien = GEEN_VIN;
    var n = 0;
    try { n = pasSelectieToe(v); } catch (e) { console.warn('PLGarage: vaste sensorselectie zonder VIN niet toegepast', e); }
    if (!n && Array.isArray(v.pid_selectie) && v.pid_selectie.length && ++_selPogingen < 5) _vinGezien = null;
    else _selPogingen = 0;
    return n;
  }

  /* De versnellingsindicator hoort bij het voertuig (27-09-2026): wat hij
     leert, bewaart hij bij dít voertuig op de server, en het profiel zegt
     hoeveel versnellingen er zijn en of het een automaat is. Gekoppeld wordt
     het voertuig dat aan de adapter hangt: herkend op het chassisnummer, of —
     zonder chassisnummer in beeld — het actieve voertuig. Een auto die op het
     chassisnummer níét herkend is, krijgt niets: dan leert PLGear onder zijn
     eigen sleutel, zoals voor iedereen zonder Mijn voertuigen. */
  function versnellingsVoertuig() {
    if (!magBewaren() || _st.onbekend) return null;
    var gek = voertuig(_st.gekoppeld); if (gek) return gek;
    // Verbonden zonder herkenning op de VIN: alleen het actieve voertuig als
    // het kenteken van de verbinding het zijne is (PLIdentiteit, 08-11-2026).
    var a = actief();
    if (a && isVerbonden() && !zelfdeKenteken(a.kenteken, kentVerbinding())) return null;
    return a;
  }
  var _gearSleutel = '';
  function gearKoppel() {
    try {
      if (!window.PLGear || typeof PLGear.koppel !== 'function') return;
      var v = versnellingsVoertuig();
      var sleutel = v ? [v.id, v.versnellingen || '', v.transmissie || '', v.naam || '', v.tankinhoud || '', v.brandstofprijs || '', v.verbruik_opgegeven || '', v.vermogen_kw || '', v.brandstof || '', JSON.stringify(v.eigen_pids || [])].join('|') : '';
      if (sleutel === _gearSleutel) return;
      _gearSleutel = sleutel;
      // De eigen PIDs van dit voertuig (dealercodes) horen bij deze auto en
      // bij geen andere: bij ontkoppelen gaan ze weer weg.
      try { if (window.PLEigen) PLEigen.zet(v ? v.eigen_pids : null, v && v.naam); } catch (e) { console.warn('PLGarage: eigen PIDs niet gezet', e); }
      // De berekende PIDs krijgen uit hetzelfde voertuig de literprijs, de
      // tankinhoud, het opgegeven verbruik en het vermogen (voor blok 5).
      try {
        if (window.PLBerekend) PLBerekend.voertuig(v ? { prijs: v.brandstofprijs, tank: v.tankinhoud, verbruik: v.verbruik_opgegeven,
          vermogen: v.vermogen_kw, brandstof: v.brandstof, naam: v.naam || [v.merk, v.model].filter(Boolean).join(' ') } : null);
      } catch (e) { console.warn('PLGarage: berekende PIDs niet aan het voertuig gekoppeld', e); }
      if (!v) { PLGear.koppel(null); return; }
      var vid = v.id;
      PLGear.koppel({ id: vid, naam: v.naam || [v.merk, v.model].filter(Boolean).join(' ') || 'je voertuig',
        versnellingen: v.versnellingen, transmissie: v.transmissie, model: v.gear_model || null,
        bewaar: function (model) { return api('versnelling_opslaan', { voertuig_id: vid, model: model }).then(function () { var x = voertuig(vid); if (x) x.gear_model = model; }); } });
    } catch (e) { console.warn('PLGarage: versnellingsindicator niet gekoppeld', e); }
  }

  // Mijn voorkeuren: of een melding mag (met de standaard van vóór de
  // voorkeuren als die niets zegt) en hoe verbruik getoond wordt.
  function voorkeurMelding(soort, standaard) {
    try { var p = window.PLVoorkeur && PLVoorkeur.huidig(); return p && typeof p[soort] === 'boolean' ? p[soort] : standaard; }
    catch (e) { return standaard; }
  }
  function verbruikNl(l100) {
    try { if (window.PLVoorkeur && PLVoorkeur.verbruik) return PLVoorkeur.verbruik(l100); } catch (e) { console.warn('PLGarage: verbruikseenheid', e); }
    return (Math.round(l100 * 10) / 10).toLocaleString('nl') + ' l/100 km';
  }

  function melding(t) { try { if (typeof showToast === 'function') showToast(t); } catch (e) { console.warn('PLGarage: melding', e); } }

  // ── Tanken herkennen (#469 stap 2, 13-10-2026) ────────────────────
  // PLTank.peilTik() beslist; hier alleen het anker per voertuig bewaren en
  // de vraag stellen. Niet in de demo: daar is geen echte tank.
  var _peil = {};
  function peilSleutel(vid) { return 'pl_tank_peil_' + vid; }
  // Wat dit voertuig leerde van "Nee, niet getankt" (#667): { drempel, nee }.
  function leerSleutel(vid) { return 'pl_tank_leer_' + vid; }
  function tankTik(v, kmh, nu) {
    if (!tankenAan(v) || !window.PLTank || !PLTank.peilTik) return;
    var a = lees(peilSleutel(v.id), null);
    var d = PLTank.drempelVan ? PLTank.drempelVan(lees(leerSleutel(v.id), null)) : undefined;
    var r = PLTank.peilTik(_peil, kmh, pv('012F'), nu, a, d);
    _peil = r.st;
    if (r.anker) schrijf(peilSleutel(v.id), r.anker);
    if (r.sprong) tankVraag(v, r.sprong);
    if (r.geen) tankLog('sprong ' + r.geen.voor + ' → ' + r.geen.na + ' %, geen vraag', r.geen.reden === 'geleerd' ? 'onder de geleerde drempel ' + r.geen.drempel : 'peil zakte terug (helling), drempel ' + r.geen.drempel,
      { wat: 'geen-vraag', reden: r.geen.reden, voor: r.geen.voor, na: r.geen.na, drempel: r.geen.drempel });
  }
  /* #773: elke tankbeslissing laat een spoor na, alleen voor de beheerder
     (zoals de toeschouwer): een markering, en `data` als gebeurtenis 'tank'
     in het ritverslag, zodat de ritvraag van #667 iets af te rekenen heeft. */
  function tankLog(tekst, opm, data) {
    try {
      if (typeof isAdmin !== 'function' || !isAdmin()) return;
      if (typeof plMarkeer === 'function') plMarkeer('tankvraag: ' + tekst, opm);
      if (data && window.PLRitverslag) PLRitverslag.gebeurtenis('tank', data);
    } catch (e) { console.warn('PLGarage: tanklog (#773)', e); }
  }
  async function tankVraag(v, s) {
    var vraag = '⛽ Getankt? Het brandstofpeil ging van ' + Math.round(s.voor) + ' % naar ' + Math.round(s.na) + ' %.\n\nWil je de tankbeurt invullen? De app heeft het peil en zijn eigen bereikschatting al.';
    var ja = false;
    tankLog('gesteld, ' + s.voor + ' → ' + s.na + ' %', 'sprong ' + s.sprong, { wat: 'gesteld', voor: s.voor, na: s.na, sprong: s.sprong });
    try { ja = (typeof plBevestig === 'function') ? await plBevestig(vraag, 'Invullen', 'Nee, niet getankt', '⛽ Tankbeurt') : false; }
    catch (e) { console.warn('PLGarage: tankvraag', e); }
    try { if (PLTank.telVraag) PLTank.telVraag(s, ja); } catch (e) { console.warn('PLGarage: tankvraag niet geteld (#667)', e); }
    if (!ja) {
      // Een "Nee" is een waarneming: dezelfde sprong vraagt op deze auto niet nog eens.
      var geleerd = PLTank.leerNee ? PLTank.leerNee(lees(leerSleutel(v.id), null), s) : null;
      if (geleerd) schrijf(leerSleutel(v.id), geleerd);
      tankLog('antwoord nee', geleerd ? 'geleerd: drempel nu ' + geleerd.drempel + ' (nee ×' + geleerd.nee + ')' : 'niets geleerd',
        { wat: 'nee', sprong: s.sprong, drempel: geleerd ? geleerd.drempel : null });
      melding('Oké — geen tankbeurt. Een sprong als deze vraag ik op deze auto niet meer.');
      return;
    }
    tankLog('antwoord ja', 'formulier geopend', { wat: 'ja', sprong: s.sprong });
    var bereik = pv('CA09');
    open(v.id);
    _st.tab = 'tanken'; _st.tankForm = PLTank.uitSprong(s, typeof bereik === 'number' ? bereik : null);
    teken();
  }

  // ── De rit: elke tik pidVals lezen, niets op de bus zetten ─────────
  function ritTikNu() {
    var v = actief();
    var nu = Date.now();
    if (!magPlatform() || !(_st.stand && _st.stand.akkoord) || !v) return;
    var verbonden = isVerbonden();
    var r = _st.rit;
    // Een geparkeerde rit hoort bij het voertuig waarmee hij begon. Een ander
    // voertuig actief = die rit is voorbij, hoe kort de pauze ook was.
    if (r && r.vid !== v.id) { ritAf('ander voertuig'); r = null; }
    if (r && ritStand(r, nu, verbonden) === 'af') { ritAf('stil'); r = null; }
    if (verbonden) {
      var kmh = pv('010D');
      try { tankTik(v, kmh, nu); } catch (e) { console.warn('PLGarage: tanken herkennen', e); }
      if (!r && typeof kmh === 'number' && kmh >= CFG.ritStartKmh) {
        r = _st.rit = ritNieuw(nu); r.vid = v.id;
        // Een nieuwe rit: het rit-histogram van de versnellingsindicator leeg.
        try { if (window.PLGear) PLGear.ritHist(true); } catch (e) { console.warn('PLGarage: rit-histogram niet geleegd', e); }
      }
      if (r) {
        ritTik(r, { kmh: kmh, rpm: pv('010C'), koelwater: pv('0105'), accu: pv('0142'), lph: pv('015E'), maf: pv('0110'), trim: pv('0107'),
          ltft: pv('0107'), stft: pv('0106'), vervroeg: pv('010E'), last: pv('0104'), raildruk: pv('0123'), buiten: pv('0146'), inlaat: pv('010F'),
          pedaal: pv('0149'), gasklep: pv('0111'), pedaalT: pvT('0149'), gasklepT: pvT('0111'), wielen: wielMeting() }, nu, v.brandstof);
        try { (typeof dtcCodes !== 'undefined' && Array.isArray(dtcCodes) ? dtcCodes : []).forEach(function (c) { if (r.codes.indexOf(c) < 0) r.codes.push(c); }); }
        catch (e) { console.warn('PLGarage: codes van de rit', e); }
        r._weg = false;
        if (!r._bewaard || nu - r._bewaard > CFG.ritBewaarMs) { r._bewaard = nu; schrijf(OPSLAG.rit, r); }
      }
      // Rust- en laadspanning voor de status, ook zonder rit.
      var rpm = pv('010C'), accu = pv('0142');
      if (typeof accu === 'number') {
        var g = (v.gezondheid = v.gezondheid || {});
        if (typeof rpm === 'number' && rpm < 100) g.accuRust = accu;
        else if (typeof rpm === 'number' && rpm > 600) {
          g.accuLopend = accu;
          // Wat de auto zelf over het laden zegt, op hetzelfde moment (16-10-2026).
          try {
            var lo = window.PLEigen && PLEigen.laad ? PLEigen.laad() : null;
            if (lo) g.laadStaat = lo.staat;   // even geen verse waarde: de laatste blijft staan
          } catch (e) { console.warn('PLGarage: laadoordeel', e); }
        }
      }
      try {
        var ln = window.PLEigen && PLEigen.laadNu ? PLEigen.laadNu() : {};
        if (typeof ln.soc === 'number' || typeof ln.leeftijd === 'number') {
          var g2 = (v.gezondheid = v.gezondheid || {});
          if (typeof ln.soc === 'number') g2.accuSoc = Math.round(ln.soc);
          if (typeof ln.leeftijd === 'number') g2.accuLeeftijd = Math.round(ln.leeftijd);
        }
      } catch (e) { console.warn('PLGarage: accusensor', e); }
      try {
        var hn = window.PLEigen && PLEigen.hvNu ? PLEigen.hvNu() : {};
        if (typeof hn.soh === 'number' && hn.soh >= 0 && hn.soh <= 105) {
          var g3 = (v.gezondheid = v.gezondheid || {});
          g3.hvSoh = Math.round(Math.min(hn.soh, 100)); g3.hvSohDatum = new Date().toISOString().slice(0, 10);
        }
      } catch (e) { console.warn('PLGarage: HV-accu', e); }
    } else if (_peil.stil || (_peil.buf && _peil.buf.length)) {
      _peil = {};   // weer verbinden = een nieuwe stilstand, met een nieuw eerste peil
    }
    if (!verbonden && r && !r._weg) {
      // Verbinding weg is géén einde (tot 29-09-2026 wel, en dan werd één rit
      // met een tankstop er twee). De rit blijft staan, veilig op het toestel;
      // ritStand() beslist hierboven wanneer het wachten voorbij is.
      r._weg = true; schrijf(OPSLAG.rit, r);
    }
  }

  /* Rondt de lopende rit af. `label` (optioneel) is de naam die de klant hem
     bij "Rit beëindigen" gaf. Geeft de samenvatting terug, of null als er
     geen rit was of hij te kort was om te bewaren. */
  async function ritAf(reden, label) {
    var r = _st.rit; _st.rit = null; schrijf(OPSLAG.rit, null);
    if (!r) return null;
    var sam = ritKlaar(r);
    // Wat er deze sessie met ritten gebeurde, voor blok 5 (#341): ook de ritten
    // die te kort waren om te bewaren.
    (_st.ritVerslag = _st.ritVerslag || []).push({ einde: reden, km: sam ? sam.km : rond(r.km, 1), pauzes: r.pauzes || 0, bewaard: !!sam });
    if (!sam) return null;
    sam.extra = Object.assign({}, sam.extra || {}, { einde: reden });
    if (label) sam.label = String(label).slice(0, 40);
    // Wat de versnellingsindicator deze rit zag, zodat het model later uit de
    // ritten opnieuw op te bouwen is. Past het niet in de ruimte voor `extra`
    // (4 kB op de server), dan niet: de rit zelf gaat altijd voor.
    try {
      var gh = window.PLGear ? PLGear.ritHist(true) : null;
      if (gh && JSON.stringify(Object.assign({}, sam.extra, { gear: gh })).length <= 3800) sam.extra.gear = gh;
    } catch (e) { console.warn('PLGarage: rit-histogram niet meegegeven', e); }
    var v = voertuig(r.vid);
    try {
      await schrijfOfWacht('rit_opslaan', { voertuig_id: r.vid, rit: sam });
      var g = Object.assign({}, (v && v.gezondheid) || {});
      if (sam.max_koelwater != null) g.maxKoelwater = sam.max_koelwater;
      if (sam.extra && sam.extra.trimLang != null) g.trimLang = sam.extra.trimLang;
      g.gemeten = new Date().toISOString();
      var km = pv('01A6');
      await schrijfOfWacht('status_opslaan', { voertuig_id: r.vid, gezondheid: g, kmstand: typeof km === 'number' ? Math.round(km) : undefined });
      if (voorkeurMelding('meldingRit', true)) melding('🚗 Rit vastgelegd: ' + sam.km.toLocaleString('nl') + ' km' + (sam.verbruik_l100 ? ' · ' + verbruikNl(sam.verbruik_l100) : ''));
      if (_st.cache[r.vid]) delete _st.cache[r.vid];
      ververs();
      conditieNaRit(v);
    } catch (e) { console.warn('PLGarage: rit niet bewaard', e); }
    return sam;
  }

  /* Een rit die bij het afsluiten van de app nog liep. Tot 29-09-2026 werd
     die bij de start altijd afgerond, ook na twee minuten: app dicht bij de
     pomp, weer open, en de rit stond in tweeën. Nu beslist ritStand(): nog
     binnen de pauze = hij loopt door, anders af met de laatste beweging als
     eindtijd. */
  /* Na een bewaarde rit: zakte de conditiescore duidelijk? Eén stille
     melding per daling, alleen als de klant de score aanzette (#475). */
  function gemeldSleutel(vid) { return 'pl_conditie_gemeld_' + vid; }
  async function conditieNaRit(v) {
    var cd = conditieModule();
    if (!cd || !scoreAan(v) || !cd.heeftBasis(v) || isDemo()) return;
    try {
      var d = await api('ritten', { voertuig_id: v.id, limiet: CFG.condRitten });
      var m = cd.beoordeel(v, d.ritten || [], { prijs: literprijs(v).prijs });
      var b = cd.meldBesluit(m.daling, lees(gemeldSleutel(v.id), null), m.score);
      schrijf(gemeldSleutel(v.id), b.gemeld);
      if (b.meld && voorkeurMelding('meldingConditie', true)) {
        melding('📉 Conditiescore ' + m.daling.van + ' → ' + m.daling.naar + (m.oorzaken[0] ? ': ' + m.oorzaken[0].tekst : '') + ' — zie Mijn voertuigen → Conditie');
      }
    } catch (e) { console.warn('PLGarage: conditiescore na de rit', e); }
  }

  function ritHerstel() {
    var r = lees(OPSLAG.rit, null);
    if (!(r && r.vid && r.tLaatst)) return;
    _st.rit = r;
    if (ritStand(r, Date.now(), false) === 'af') ritAf('app gesloten tijdens de rit');
    else r._weg = true;
  }

  // ════════════════════════════════════════════════════════════════
  //  VENSTER
  // ════════════════════════════════════════════════════════════════

  var esc = function (x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function datumNl(s, metTijd) {
    if (!s) return '—';
    var d = new Date(s); if (isNaN(d)) return esc(s);
    return d.toLocaleDateString('nl', { day: 'numeric', month: 'short', year: 'numeric' }) + (metTijd ? ' ' + d.toLocaleTimeString('nl', { hour: '2-digit', minute: '2-digit' }) : '');
  }
  function kentekenNl(k) {
    k = String(k || '');
    if (!k) return '';
    // Sidecode-streepjes: tussen cijfers en letters.
    return k.replace(/([A-Z]+)(\d)/g, '$1-$2').replace(/(\d)([A-Z])/g, '$1-$2');
  }

  var CSS =
    '#plGarOv{position:fixed;inset:0;z-index:var(--z-modal,9600);background:rgba(8,11,17,.92);display:flex;align-items:flex-start;justify-content:center;padding:16px 16px calc(16px + var(--pl-sab,0px));overflow-y:auto}' +
    '#plGarOv .gr-doos{background:var(--sur2);border:1px solid var(--bd);border-radius:14px;padding:14px;max-width:560px;width:100%;margin-top:calc(8px + var(--pl-sat,0px));font-family:var(--f)}' +
    '#plGarOv .gr-kop{display:flex;align-items:center;gap:9px;margin-bottom:8px}' +
    '#plGarOv .gr-t{font:800 16px var(--f);color:var(--tx)}' +
    '#plGarOv .gr-x{margin-left:auto;background:var(--sur);color:var(--tx2);border:1px solid var(--bd);border-radius:8px;width:34px;height:34px;font:700 15px var(--f);cursor:pointer}' +
    '#plGarOv .gr-sub{font-size:12px;color:var(--tx3);margin:2px 0 12px}' +
    '#plGarOv .gr-blok{background:var(--sur);border:1px solid var(--bd);border-radius:11px;padding:11px 12px;margin-bottom:10px}' +
    '#plGarOv .gr-bh{display:flex;align-items:center;gap:8px;font:800 13px var(--f);color:var(--tx);margin-bottom:6px}' +
    '#plGarOv .gr-bh .gr-r{margin-left:auto;font:600 11px var(--f);color:var(--tx3)}' +
    '#plGarOv .gr-auto{display:flex;gap:11px;align-items:center;cursor:pointer}' +
    /* Grote tekst (L plus de lettergrootte van Android): een flexkind krimpt
       standaard niet onder zijn langste woord, en dan duwde de tekstkolom
       ACTIEF en het hele venster over de schermrand (09-11-2026). */
    '#plGarOv .gr-doos{min-width:0} #plGarOv .gr-auto > div{min-width:0;overflow-wrap:anywhere} #plGarOv .gr-auto > .gr-klein{flex:0 0 auto}' +
    '#plGarOv .gr-dot{width:12px;height:12px;border-radius:50%;flex:0 0 12px}' +
    '#plGarOv .gr-foto{width:64px;height:40px;object-fit:contain;flex:0 0 64px} #plGarOv .gr-foto.groot{width:120px;height:72px;flex-basis:120px}' +
    '.gr-dot.groen{background:#22c55e}.gr-dot.oranje{background:#f59e0b}.gr-dot.rood{background:#ef4444}' +
    '#plGarOv .gr-naam{font:800 14px var(--f);color:var(--tx)} #plGarOv .gr-klein{font-size:12px;color:var(--tx3)}' +
    '#plGarOv .gr-kent{display:inline-block;background:#f5c518;color:#111;font:800 12px ui-monospace,monospace;padding:2px 7px;border-radius:4px;border-left:6px solid #1d4ed8;letter-spacing:.5px}' +
    '#plGarOv .gr-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 10px}' +
    '#plGarOv .gr-tab{flex:0 0 auto;padding:7px 11px;border-radius:8px;border:1px solid var(--bd);background:var(--sur);color:var(--tx2);font:700 12px var(--f);cursor:pointer}' +
    '#plGarOv .gr-tab.aan{background:var(--bl,#3b82f6);border-color:var(--bl,#3b82f6);color:#fff}' +
    '#plGarOv .gr-punt{font-size:12px;color:var(--tx2);padding:3px 0}' +
    '#plGarOv .gr-punt.rood{color:#ef4444}#plGarOv .gr-punt.oranje{color:#f59e0b}' +
    '#plGarOv .gr-rij{display:grid;grid-template-columns:1fr auto;gap:3px 10px;font-size:12px;color:var(--tx2)}' +
    '#plGarOv .gr-item{padding:8px 0;border-top:1px solid var(--bd);font-size:12px;color:var(--tx2);cursor:default}' +
    '#plGarOv .gr-item:first-of-type{border-top:0}' +
    '#plGarOv .gr-item.klik{cursor:pointer}' +
    '#plGarOv .gr-knoppen{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}' +
    '#plGarOv .gr-k{flex:1 1 130px;padding:10px 12px;border-radius:9px;border:1px solid var(--bd);background:var(--sur);color:var(--tx);font:700 13px var(--f);cursor:pointer}' +
    '#plGarOv .gr-k.hoofd{background:var(--bl,#3b82f6);border-color:var(--bl,#3b82f6);color:#fff}' +
    // max-width + normale regelafbreking: met flex:0 0 auto nam een lange
    // knoptekst ("Dieper zoeken (9 werkende codes als aanwijzing)") zijn eigen
    // breedte en liep hij de kaart uit (30-09-2026). Nu breekt hij af.
    '#plGarOv .gr-k.klein{flex:0 1 auto;max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:left;padding:6px 10px;font-size:12px}' +
    '#plGarOv .gr-k.gevaar{color:#ef4444;border-color:rgba(239,68,68,.5)}' +
    '#plGarOv .gr-k:disabled{opacity:.45;cursor:not-allowed}' +
    '#plGarOv label.gr-veld{display:block;font-size:11px;color:var(--tx3);margin:8px 0 3px}' +
    '#plGarOv .gr-veld input,#plGarOv .gr-veld select,#plGarOv .gr-veld textarea{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:8px;border:1px solid var(--bd);background:var(--sur2);color:var(--tx);font:500 14px var(--f)}' +
    '#plGarOv .gr-2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}' +
    /* RR-formulier (09-11-2026): het vinkje, de naam en de eenheid stonden
       los door elkaar met een witte systeemkeuzelijst. Eén regel per sensor:
       vinkje + naam links (breekt af), eenheid rechts in vaste breedte. */
    '#plGarOv .gr-chk{display:flex;gap:8px;align-items:center;min-width:0;font:600 13px var(--f);color:var(--tx);cursor:pointer;overflow-wrap:anywhere}' +
    '#plGarOv .gr-chk input{flex:0 0 auto;width:18px;height:18px;margin:0;accent-color:var(--bl)}' +
    '#plGarOv .rr-sens{grid-template-columns:minmax(0,1fr) 96px;align-items:center;padding:6px 0;border-bottom:1px solid var(--bd)}' +
    '#plGarOv .rr-sens > .gr-klein{text-align:center}' +
    '#plGarOv .gr-2 > select,#plGarOv .gr-2 > span > select,#plGarOv .gr-2 > span > input{width:100%;min-width:0;box-sizing:border-box;padding:7px 8px;border-radius:8px;border:1px solid var(--bd);background:var(--sur2);color:var(--tx);font:500 13px var(--f)}' +
    '#plGarOv .gr-melding{font-size:12px;padding:9px 11px;border-radius:9px;margin-bottom:10px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.4);color:var(--tx2)}' +
    '#plGarOv .gr-melding.rood{background:rgba(239,68,68,.1);border-color:rgba(239,68,68,.45)}' +
    '#plGarOv .gr-meekijkcode{font:800 28px ui-monospace,monospace;letter-spacing:.18em;color:var(--tx);text-align:center;padding:8px 0 4px;user-select:all}' +
    '#plGarOv .gr-melding.blauw{background:rgba(59,130,246,.1);border-color:rgba(59,130,246,.45)}' +
    '#plGarOv pre.gr-tekst{white-space:pre-wrap;font:12px/1.5 ui-monospace,monospace;color:var(--tx2);margin:0}' +
    '#plGarOv ul{margin:4px 0 0 18px;padding:0;font-size:12px;color:var(--tx2)} #plGarOv li{margin:4px 0}' +
    '#plGarOv .gr-rapport{display:flex;align-items:center;gap:8px}' +
    '#plGarOv .gr-rapport .klik{cursor:pointer}' +
    '#plGarOv .gr-tegels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}' +
    '#plGarOv .gr-tegel{background:var(--sur2);border:1px solid var(--bd);border-radius:10px;padding:9px;text-align:center}' +
    '#plGarOv .gr-tegel b{display:block;font:800 20px var(--f);color:var(--tx)} #plGarOv .gr-tegel span{font-size:11px;color:var(--tx3)}' +
    '#plGarOv .gr-tegel.let b{color:#f59e0b} #plGarOv .gr-tegel.ok b{color:#22c55e}' +
    '#plGarOv .gr-sec{font:800 11px var(--f);letter-spacing:.04em;text-transform:uppercase;color:var(--tx3);margin:12px 0 6px}' +
    '#plGarOv .gr-vind{border:1px solid rgba(245,158,11,.45);background:rgba(245,158,11,.08);border-radius:9px;padding:8px 10px;margin-bottom:6px;font-size:13px;color:var(--tx)}' +
    '#plGarOv .gr-vind .gr-waarde{float:right}' +
    '#plGarOv .gr-wrij{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd);font-size:13px;color:var(--tx)}' +
    '#plGarOv .gr-wrij .nm{flex:1;min-width:0} #plGarOv .gr-waarde{font:800 14px var(--f);font-variant-numeric:tabular-nums}' +
    '#plGarOv .gr-wbereik{flex:0 0 auto;text-align:right;min-width:92px}' +
    '#plGarOv .gr-stip{width:8px;height:8px;border-radius:50%;flex:0 0 8px} #plGarOv .gr-stip.ok{background:#22c55e}' +
    '#plGarOv .gr-labels{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}' +
    '#plGarOv .gr-lab{padding:6px 10px;border-radius:999px;border:1px solid var(--bd);background:var(--sur2);color:var(--tx2);font:700 12px var(--f);cursor:pointer}' +
    '#plGarOv .gr-lab.aan{background:var(--bl,#3b82f6);border-color:var(--bl,#3b82f6);color:#fff}' +
    '#plGarOv .gr-lab small{font-weight:600;opacity:.8}' +
    '#plGarOv .gr-lab.klein{padding:2px 8px;font-size:11px;cursor:default}' +
    '#plGarOv .gr-labin{margin-top:6px}' +
    '#plGarOv .gr-sens{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid var(--bd);font-size:13px;color:var(--tx);cursor:pointer}' +
    '#plGarOv .gr-sens input{width:20px;height:20px;flex:0 0 20px;margin-top:1px;accent-color:var(--bl,#3b82f6)}' +
    '#plGarOv .gr-sens small{color:var(--tx3);font-size:11px}' +
    '#plGarOv .gr-meer{border-top:1px solid var(--bd)}#plGarOv .gr-meer>summary{padding:9px 0;font-size:13px;font-weight:600;color:var(--bl,#3b82f6);cursor:pointer}' +
    // gr-sgroep, niet gr-groep: die naam is van de groepsknoppen van de grafiek
    // (pidlane.css, white-space:nowrap), en liet hier elke regel uit het venster lopen.
    '#plGarOv .gr-item,#plGarOv .gr-sens>span{min-width:0;overflow-wrap:anywhere}' +
    '#plGarOv .gr-btab{width:100%;border-collapse:collapse;margin:6px 0;font-size:12px;table-layout:fixed}' +
    '#plGarOv .gr-btab th,#plGarOv .gr-btab td{padding:5px 4px;border-top:1px solid var(--bd);text-align:left;vertical-align:top;overflow-wrap:anywhere}' +
    '#plGarOv .gr-btab th{color:var(--tx2);font-weight:600}#plGarOv .gr-btab small{color:var(--tx3);font-size:11px}#plGarOv .gr-bleeg{color:var(--tx3)}' +
    // Sensoren in subtabbladen (01-11-2026)
    '#plGarOv .gr-subtabs{display:flex;gap:4px;margin:0 0 10px;padding:3px;border-radius:10px;background:var(--sur2,var(--sur));border:1px solid var(--bd)}' +
    '#plGarOv .gr-subtab{flex:1 1 0;min-width:0;padding:8px 4px;border:0;border-radius:8px;background:transparent;color:var(--tx2);font:700 12px var(--f);cursor:pointer;overflow-wrap:anywhere}' +
    '#plGarOv .gr-subtab small{font-weight:600;opacity:.75}#plGarOv .gr-subtab.aan{background:var(--bl,#3b82f6);color:#fff}' +
    '#plGarOv .gr-srij{border-top:1px solid var(--bd)}#plGarOv .gr-srij>summary{display:flex;align-items:center;gap:10px;padding:9px 0;list-style:none;cursor:pointer;font-size:13px;color:var(--tx)}' +
    '#plGarOv .gr-srij>summary::-webkit-details-marker{display:none}#plGarOv .gr-srij>summary::after{content:"›";margin-left:auto;color:var(--tx3);font-size:18px;line-height:1;transition:transform .15s}' +
    '#plGarOv .gr-srij[open]>summary::after{transform:rotate(90deg)}#plGarOv .gr-snaam{flex:1;min-width:0;overflow-wrap:anywhere}#plGarOv .gr-snaam small,#plGarOv .gr-sdet small{color:var(--tx3);font-size:11px}' +
    '#plGarOv .gr-sstat{flex:none;font:700 11px var(--f);color:var(--tx3)}#plGarOv .gr-sdet{padding:0 0 10px 30px;font-size:12px;color:var(--tx2);overflow-wrap:anywhere}' +
    '#plGarOv .gr-set{margin-top:0}#plGarOv .gr-zelf{margin-top:8px}#plGarOv .gr-kort .gr-knoppen{margin-top:4px}' +
    /* De balk plakt tegen de onderrand van het venster en loopt door tot de
       schermrand: Chrome laat een sticky element op de padding van #plGarOv
       stoppen (16px + --pl-sab), en daaronder scrolde de lijst zichtbaar door.
       Dicht, en --pl-sab in plaats van env(): die kent de tekstzoom niet en
       telde de veilige zone dubbel (09-11-2026). */
    '#plGarOv .gr-bewaarbalk{position:sticky;bottom:calc(-16px - var(--pl-sab,0px));z-index:2;margin:10px 0 -14px;padding:8px 0 calc(24px + var(--pl-sab,0px));background:var(--sur2);border-top:1px solid var(--bd)}' +
    '#plGarOv .gr-bewaarbalk .gr-k{width:100%}' +
    '#plGarOv .gr-bewaarbalk .gr-k:disabled{opacity:1;background:var(--sur);border-color:var(--bd);color:var(--tx3)}' +
    '#plGarOv .gr-uitleg{margin:4px 0}#plGarOv .gr-uitleg>summary{font-size:12px;color:var(--bl,#3b82f6);cursor:pointer;padding:4px 0}' +
    '#plGarOv .gr-sgroep{margin-top:8px}#plGarOv .gr-gk{font:700 13px var(--f);color:var(--tx);padding:6px 0 2px}#plGarOv .gr-soort{color:var(--tx3);font-style:italic}' +
    '#plGarOv .gr-bib small{color:var(--tx3);font-size:11px}#plGarOv .gr-bib a{color:var(--bl,#3b82f6)}' +
    '#plGarOv .gr-tempo{display:flex;align-items:center;gap:8px;margin:6px 0 0;font-size:12px}#plGarOv .gr-tempo select{width:auto;padding:5px 8px;font-size:13px}' +
    '#plGarOv .gr-kies{width:20px;height:20px;flex:0 0 20px;accent-color:var(--bl,#3b82f6)}' +
    '#plGarOv .gr-vgl{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;padding:6px 0;border-top:1px solid var(--bd);font-size:12px;color:var(--tx2)}' +
    '#plGarOv .gr-vgl-kop{border-top:0;font-weight:800;color:var(--tx3)} #plGarOv .gr-vgl.anders{color:var(--tx)}' +
    '#plGarOv .gr-vgl .w{font-weight:700} #plGarOv .gr-vgl .w.let{color:#f59e0b} #plGarOv .gr-vgl .w.stil{color:var(--tx3);font-weight:500}' +
    '#plGarOv .gr-vgl2{display:grid;grid-template-columns:1fr;gap:0}' +
    '@media (min-width:900px){#plGarOv .gr-doos{max-width:980px}#plGarOv .gr-vgl2{grid-template-columns:1fr 1fr;gap:10px}}' +
    '#plGarageKaart{margin:0 0 12px}' +
    '#plGarageKaart .gk{display:flex;align-items:center;gap:12px;background:#11151f;border:1px solid #232c40;border-radius:14px;padding:13px 14px;cursor:pointer;color:#fff}' +
    '#plGarageKaart .gk-t{font:800 14px var(--f)} #plGarageKaart .gk-d{font-size:12px;opacity:.8;margin-top:2px}' +
    '#plGarageKaart .gk-pijl{margin-left:auto;opacity:.6}' +
    '#plGarageKaart .gk-foto{width:56px;height:34px;object-fit:contain;flex:0 0 56px}';

  function zorgCss() {
    if (document.getElementById('plGarCss')) return;
    var s = document.createElement('style'); s.id = 'plGarCss';
    // De conditiekaart brengt zijn eigen vorm mee (PLConditie.CSS).
    s.textContent = CSS + ((window.PLConditie && PLConditie.CSS) || '');
    document.head.appendChild(s);
  }

  function open(vid) {
    if (!magPlatform()) { melding('Mijn voertuigen is er voor klant- en beheeraccounts'); return; }
    zorgCss();
    var ov = document.getElementById('plGarOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'plGarOv';
      ov.innerHTML = '<div class="gr-doos"><div class="gr-kop"><div class="gr-t" id="plGarTitel">🚗 Mijn voertuigen</div>' +
        '<button class="gr-x" aria-label="Sluiten" onclick="PLGarage.sluit()">✕</button></div><div id="plGarBody"></div></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click', function (e) { if (e.target === ov) sluit(); });
    }
    ov.style.display = 'flex';
    _st.view = vid ? 'voertuig' : 'lijst'; _st.vid = vid || null; _st.tab = 'overzicht';
    _st.meekijk = undefined;   // elke keer vers: "bekeken" kan intussen veranderd zijn
    _st.experts = undefined;
    teken();
    ververs();
  }
  // Een gepauzeerde setup-wizard gaat verder zodra Mijn voertuigen dicht is.
  function sluit() {
    var ov = document.getElementById('plGarOv'); if (ov) ov.style.display = 'none';
    try { if (window.PLInrichten) PLInrichten.naGarage(); } catch (e) { console.warn('PLGarage: setup-wizard niet hervat', e); }
  }
  /* Vanuit de sensorkeuzelijst (#474): meteen het tabblad Sensoren van het
     voertuig aan de adapter. Is er geen voertuig, dan de lijst. */
  // `sub` kiest het subtabblad (de wizard wil 'zoeken': daar staat 🚀).
  function openSensoren(sub) {
    if (!magPlatform()) { open(); return; }
    var v = voertuig(_st.gekoppeld) || actief();
    open(v ? v.id : null);
    // De stand kan nog onderweg zijn: sensState() neemt het subtabblad mee zodra hij tekent.
    if (v) { _st.tab = 'sensoren'; _st.sens = null; _st.sensSubNa = sub || null; teken(); }
  }

  function teken() {
    var body = document.getElementById('plGarBody');
    if (!body) return;
    var st = _st.stand;
    var h = '';
    if (_st.fout && !st) h += '<div class="gr-melding rood">Kon je voertuigen niet ophalen: ' + esc(_st.fout) + '</div>';
    else if (_st.fout) h += '<div class="gr-melding">Offline — je ziet de laatst bewaarde stand. (' + esc(_st.fout) + ')</div>';
    if (!st) { body.innerHTML = h + '<div class="gr-klein">⏳ Ophalen…</div>'; return; }
    if (!st.akkoord) { body.innerHTML = h + tekenAkkoord(st); return; }
    var titel = document.getElementById('plGarTitel');
    if (_st.view === 'voertuig' && voertuig(_st.vid)) { if (titel) titel.textContent = '🚗 ' + (voertuig(_st.vid).naam || 'Voertuig'); body.innerHTML = h + tekenVoertuig(voertuig(_st.vid)); }
    else if (_st.view === 'formulier') { if (titel) titel.textContent = _st.vid ? '✏️ Profiel' : '➕ Nieuw voertuig'; body.innerHTML = h + tekenFormulier(_st.vid ? voertuig(_st.vid) : (_st.voorinvul || {})); }
    else if (_st.view === 'rapport') { if (titel) titel.textContent = '📄 Rapport'; body.innerHTML = h + tekenRapport(); }
    else if (_st.view === 'vergelijk') { if (titel) titel.textContent = '⇄ Vergelijken'; body.innerHTML = h + tekenVergelijk(); }
    else { if (titel) titel.textContent = '🚗 Mijn voertuigen'; body.innerHTML = h + tekenLijst(); }
  }

  function tekenAkkoord(st) {
    return '<div class="gr-sub">Bewaar je auto’s, rapporten en ritten in je account — op elk toestel en in de browser.</div>' +
      '<div class="gr-blok"><div class="gr-bh">Wat we bewaren</div><ul>' +
      '<li><b>Per voertuig</b> het profiel dat je invult: naam, kenteken, merk, model, motor, brandstof, rijprofiel, verbruik, tankinhoud, literprijs, handbak of automaat, kilometerstand, APK en onderhoud.</li>' +
      '<li><b>Je kenteken versleuteld.</b> Het chassisnummer (VIN) alleen als een uit dat nummer berekende code, zoals elders in de app. Dat is pseudonimisering: wie je VIN kent, kan die code narekenen.</li>' +
      '<li><b>Rapporten</b> die de app voor dit voertuig maakt (AI-rapporten en foutcode-uitlezingen).</li>' +
      '<li><b>Ritten als samenvatting:</b> datum, duur, afstand, snelheid, verbruik, temperatuur en accuspanning, en het label dat je er zelf aan geeft. Geen locatie, geen route. De meting per seconde blijft op je telefoon.</li>' +
      '<li><b>Per rit ook een paar meetkenmerken van de motor</b>, voor de conditiescore: brandstoftrim, hoe rustig het stationair toerental is, hoe lang het opwarmen duurt, ontstekingsvervroeging en brandstofdruk bij belasting, laadspanning, of de rit met een koude motor begon en hoe lang je met een koude motor hoge toeren maakte, hoe lang de motor op temperatuur was en hoe warm hij op de snelweg bleef. Ontstekingsmissers alleen als je zelf de monitortests (mode 06) leest. Ook als de score uit staat, zodat hij meteen iets kan zeggen als je hem aanzet.</li>' +
      '<li><b>Je winterprofiel</b>, als je het invult: welke banden eronder zitten (soort, symbool, DOT-week, profiel), welke ruitensproeiervloeistof erin zit en sinds wanneer, en de plaats die je kiest voor het weer. Dat is een stad uit een lijst, niet je adres; je telefoon geeft geen locatie door. Per rit ook de buitentemperatuur die de auto meet, voor de winteradviezen over korte ritten en de thermostaat.</li>' +
      '<li><b>Je onderhoudslogboek</b>, als je de conditiescore aanzet: de datum en km-stand van een beurt, wat er gedaan is, je notitie en het interval uit je onderhoudsboekje.</li>' +
      '<li><b>Tankbeurten die je zelf invult:</b> datum, liters, literprijs of bedrag, de afgelezen kilometerstand, of de tank vol was, het bereik op je dashboard en je notitie. Geen locatie, geen tankstation tenzij je het zelf in de notitie zet.</li>' +
      '<li><b>Wat de versnellingsindicator over je auto leert:</b> de verhouding tussen snelheid en toerental per versnelling, en je correcties. Geen locatie, geen tijdstippen van ritten.</li>' +
      '<li><b>De techniek volgt de auto.</b> Heeft een ander account dezelfde auto (hetzelfde chassisnummer), dan delen jullie de technische gegevens: merk, model, bouwjaar, motor, brandstof, vermogen, handbak of automaat, versnellingen, tankinhoud, de eigen sensoren en wat de versnellingsindicator leerde. Ritten, rapporten, kilometerstand, onderhoud, notities, kenteken en APK blijven van jou. Het andere account ziet niet wie jij bent, en jij niet wie het is.</li>' +
      '<li><b>Open punten</b>: foutcodes en wat de app opvalt, tot ze opgelost zijn.</li></ul></div>' +
      '<div class="gr-blok"><div class="gr-bh">Wat we er níét mee doen</div><ul>' +
      '<li>Niet delen met derden, niet verkopen.</li><li>Niet gebruiken voor de referentiedata onder een pseudoniem — dat is een aparte keuze die je al gemaakt hebt.</li></ul></div>' +
      '<div class="gr-blok"><div class="gr-bh">Wissen</div><div class="gr-klein">Een voertuig verwijder je zelf, met alles erbij. "Alles wissen" onderaan Mijn voertuigen haalt al deze gegevens in één keer weg. Wil je ook dit toestel leeg en opnieuw beginnen: <b>Account resetten</b> in je account. Verwijder je je account, dan gaan ze binnen 30 dagen mee.</div></div>' +
      (st.eerderAkkoord ? '<div class="gr-melding">De tekst is gewijzigd sinds je eerder akkoord gaf. Je gegevens staan er nog; lees en bevestig opnieuw.</div>' : '') +
      '<div class="gr-knoppen"><button class="gr-k hoofd" onclick="PLGarage._akkoord()">Akkoord — bewaar mijn voertuigen</button></div>' +
      '<div class="gr-knoppen"><button class="gr-k" onclick="PLGarage._nuNiet()">Nu niet</button></div>';
  }

  function tekenKentekenEnNaam(v) {
    return '<div class="gr-naam">' + esc(v.naam || [v.merk, v.model].filter(Boolean).join(' ') || 'Voertuig') + '</div>' +
      '<div class="gr-klein">' + (v.kenteken ? '<span class="gr-kent">' + esc(kentekenNl(v.kenteken)) + '</span> ' : '') +
      esc([v.merk, v.model, v.bouwjaar].filter(Boolean).join(' ')) + '</div>';
  }

  function tekenLijst() {
    var st = _st.stand, act = voertuigen(true), arch = voertuigen().filter(function (v) { return v.status === 'archief'; });
    var h = '<div class="gr-sub">Hoogstens ' + (st.maxActief || 3) + ' voertuigen. Het actieve voertuig krijgt de rapporten en ritten van nu.</div>';
    if (_st.onbekend) {
      h += '<div class="gr-melding blauw"><b>Verbonden auto hoort nog bij geen voertuig</b>' +
        (_st.onbekend.profiel.merk ? ' (' + esc([_st.onbekend.profiel.merk, _st.onbekend.profiel.model, _st.onbekend.profiel.bouwjaar].filter(Boolean).join(' ')) + ')' : '') +
        '<div class="gr-knoppen">' + act.filter(function (v) { return !v.vin_pseudo; }).map(function (v) {
          return '<button class="gr-k klein" onclick="PLGarage._koppel(\'' + esc(v.id) + '\')">Is mijn ' + esc(v.naam || v.merk || 'voertuig') + '</button>';
        }).join('') + (act.length < (st.maxActief || 3) ? '<button class="gr-k klein hoofd" onclick="PLGarage._nieuw(true)">➕ Nieuw voertuig</button>' : '') + '</div></div>';
    }
    if (!act.length) h += '<div class="gr-blok"><div class="gr-klein">Nog geen voertuigen. Voeg je auto toe — met het kenteken vult de app de rest in.</div></div>';
    act.forEach(function (v) {
      var s = status(v);
      var rit = v.laatsteRit;
      h += '<div class="gr-blok"><div class="gr-auto" onclick="PLGarage._open(\'' + esc(v.id) + '\')">' +
        '<span class="gr-dot ' + s.kleur + '"></span>' + fotoHtml(v, 'gr-foto') + '<div style="flex:1">' + tekenKentekenEnNaam(v) +
        '<div class="gr-klein" style="margin-top:3px">' + esc(s.punten.length ? s.punten[0].tekst : 'Niets bekend dat aandacht vraagt') + '</div>' +
        '<div class="gr-klein">' + (v.aantal ? v.aantal.rapporten + ' rapporten · ' + v.aantal.ritten + ' ritten' : '') + (rit ? ' · laatste rit ' + datumNl(rit.start) : '') + '</div></div>' +
        (v.id === _st.actiefId ? '<span class="gr-klein" style="color:#22c55e;font-weight:800">ACTIEF</span>' : '') + '</div>' +
        (v.id !== _st.actiefId ? '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._actief(\'' + esc(v.id) + '\')">Maak actief</button></div>' : '') + '</div>';
    });
    h += '<div class="gr-knoppen"><button class="gr-k hoofd" ' + (act.length >= (st.maxActief || 3) ? 'disabled' : '') + ' onclick="PLGarage._nieuw()">➕ Voertuig toevoegen</button></div>';
    if (act.length >= (st.maxActief || 3)) h += '<div class="gr-klein" style="margin-top:6px">Je hebt er ' + act.length + '. Archiveer er een om ruimte te maken — de rapporten blijven bewaard.</div>';
    if (arch.length) {
      h += '<div class="gr-blok" style="margin-top:12px"><div class="gr-bh">Archief<span class="gr-r">' + arch.length + '</span></div>';
      arch.forEach(function (v) {
        h += '<div class="gr-item">' + tekenKentekenEnNaam(v) + '<div class="gr-knoppen">' +
          '<button class="gr-k klein" onclick="PLGarage._open(\'' + esc(v.id) + '\')">Bekijken</button>' +
          '<button class="gr-k klein" onclick="PLGarage._herstel(\'' + esc(v.id) + '\')">Terugzetten</button>' +
          '<button class="gr-k klein gevaar" onclick="PLGarage._verwijder(\'' + esc(v.id) + '\')">Verwijderen</button></div></div>';
      });
      h += '</div>';
    }
    if (st.kentekenBewaarbaar === false) h += '<div class="gr-melding">Kentekens kunnen op dit moment niet versleuteld bewaard worden en worden daarom niet opgeslagen.</div>';
    h += tekenMeekijk();
    h += tekenExpert();
    h += '<div class="gr-knoppen" style="margin-top:14px"><button class="gr-k klein gevaar" onclick="PLGarage._allesWissen()">Alles wissen</button></div>';
    return h;
  }

  /* Meekijken door PidLane (10-10-2026). De klant maakt zelf een code; zolang
     die geldt (7 dagen, intrekbaar) kan beheer zijn voertuigen inzien en eigen
     sensoren toevoegen — niets wijzigen of verwijderen. Zonder code ziet
     beheer niets. Wat er met de code gebeurde (bekeken, sensoren erbij) staat
     hier, zodat de klant het kan nagaan. */
  function tekenMeekijk() {
    var m = _st.meekijk;
    if (m === undefined) { laadMeekijk(); return ''; }
    var h = '<div class="gr-blok" id="grMeekijk" style="margin-top:12px"><div class="gr-bh">🔭 Meekijken door PidLane</div>';
    if (!m) return h + '<div class="gr-klein">Hulp nodig? Met een meekijkcode kan PidLane zeven dagen je voertuigen, open punten en eigen sensoren inzien, en sensoren (PIDs) voor je auto toevoegen. Wijzigen of verwijderen kan PidLane niet, en je trekt de code in wanneer je wilt.</div>' +
      '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._meekijkAan()">Laat PidLane meekijken</button></div></div>';
    return h + '<div class="gr-meekijkcode" aria-label="Meekijkcode">' + esc(m.code) + '</div>' +
      '<div class="gr-klein">Geef deze code aan PidLane. Geldig tot ' + datumNl(m.verloopt, true) + '. ' +
      (m.aantal ? 'Bekeken: ' + m.aantal + '×, laatst ' + datumNl(m.bekeken_op, true) + '.' : 'Nog niet bekeken.') +
      (m.erbij ? ' Sensoren toegevoegd: ' + m.erbij + '.' : '') + '</div>' +
      '<div class="gr-knoppen"><button class="gr-k klein gevaar" onclick="PLGarage._meekijkUit()">Intrekken</button></div></div>';
  }
  /* De vaste expert (#646). Een verkoper of garage die adapter en account
     levert, krijgt met een koppelcode doorlopend volledige toegang als de
     klant deelt — met een eigen akkoord op de tekst die de server meestuurt.
     De klant ziet wie en sinds wanneer, en trekt in wanneer hij wil. */
  function tekenExpert() {
    var x = _st.experts;
    if (x === undefined) { laadExperts(); return ''; }
    if (!x) return '';
    var h = '<div class="gr-blok" id="grExpert" style="margin-top:12px"><div class="gr-bh">🔗 Vaste expert</div>';
    h += (x.lijst || []).map(function (e) {
      return '<div class="gr-rij"><span>' + esc(e.naam) + ' <span class="gr-klein">sinds ' + datumNl(e.sinds, true) + '</span></span>' +
        '<button class="gr-k klein gevaar" onclick="PLGarage._expertUit(\'' + esc(e.id) + '\')">Intrekken</button></div>';
    }).join('');
    h += '<div class="gr-klein">Levert je verkoper of garage de adapter, dan krijg je een koppelcode van acht tekens.</div>' +
      '<div class="gr-veld"><input id="grExpertCode" maxlength="9" autocomplete="off" placeholder="Koppelcode, bv. AB3D EF7H"></div>' +
      '<label class="gr-klein" style="display:block;margin-top:6px"><input type="checkbox" id="grExpertAkkoord"> ' + esc(x.tekst || '') + '</label>' +
      '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._expertKoppel()">Koppel</button></div></div>';
    return h;
  }
  var _expertLaadt = false;
  async function laadExperts() {
    if (_expertLaadt) return;
    _expertLaadt = true;
    try { var d = await api('experts'); _st.experts = { lijst: d.experts || [], tekst: d.tekst, versie: d.versie }; }
    catch (e) { console.warn('PLGarage: vaste experts niet op te halen', e); _st.experts = null; }
    finally { _expertLaadt = false; }
    teken();
  }
  function expertsGewijzigd(d) {
    _st.experts = Object.assign({}, _st.experts || {}, { lijst: d.experts || [] });
    try { if (window.PLRemote && PLRemote._vergeetExperts) PLRemote._vergeetExperts(); }
    catch (e) { console.warn('PLGarage: inleren niet ververst na een gewijzigde koppeling', e); }
  }
  var _meekijkLaadt = false;
  async function laadMeekijk() {
    if (_meekijkLaadt) return;
    _meekijkLaadt = true;
    try { _st.meekijk = (await api('meekijk')).meekijk || null; }
    catch (e) { console.warn('PLGarage: meekijkcode niet op te halen', e); _st.meekijk = null; }
    finally { _meekijkLaadt = false; }
    teken();
  }

  function cacheVan(vid) { return (_st.cache[vid] = _st.cache[vid] || {}); }
  async function laad(vid, wat) {
    var c = cacheVan(vid);
    if (c[wat] || c['_' + wat]) return;
    c['_' + wat] = true;
    try {
      var d = await api(wat, { voertuig_id: vid, limiet: wat === 'ritten' ? 100 : 100 });
      c[wat] = d[wat] || [];
    } catch (e) { c[wat + 'Fout'] = e.message; console.warn('PLGarage: ' + wat + ' ophalen', e); }
    finally { c['_' + wat] = false; teken(); }
  }

  async function laadCondRitten(vid) {
    var c = cacheVan(vid);
    c._condRitten = true;
    try { c.condRitten = (await api('ritten', { voertuig_id: vid, limiet: CFG.condRitten })).ritten || []; }
    catch (e) { c.condRittenFout = e.message; console.warn('PLGarage: ritten voor de conditiescore', e); }
    finally { c._condRitten = false; teken(); }
  }

  /* Tabblad Kenteken: RDW, terugroepacties, milieuklasse, kosten, schema en
     adapter — dezelfde uitslag als de kenteken-check (PLZonder.checkHtml). */
  async function laadRdw(v) {
    var c = cacheVan(v.id);
    c._rdw = true;
    try {
      if (!window.PLZonder || typeof PLZonder.haal !== 'function') throw new Error('kenteken-check niet geladen (pidlane-zonder.js)');
      c.rdw = await PLZonder.haal(v.kenteken);
      if (!c.rdw) c.rdwFout = kentekenNl(v.kenteken) + ' staat niet bij het RDW';
    } catch (e) { c.rdwFout = e.message; console.warn('PLGarage: RDW voor het tabblad Kenteken', e); }
    finally { c._rdw = false; teken(); }
    if (!c.rdw || !window.PLRecall || typeof PLRecall.check !== 'function') return;
    try { c.rdwRecall = PLZonder.recallHtml(await PLRecall.check(v.kenteken)); teken(); }
    catch (e) { console.warn('PLGarage: terugroepacties niet opgehaald — de RDW-vlag blijft staan', e); }
    if (!window.PLApk || typeof PLApk.check !== 'function') return;
    try { c.rdwRecall = (c.rdwRecall || '') + PLApk.html(await PLApk.check(v.kenteken)); teken(); }
    catch (e) { console.warn('PLGarage: APK-geschiedenis niet opgehaald', e); }
  }
  function tekenKenteken(c) {
    if (c.rdwFout) return '<div class="gr-melding">⚠️ ' + esc(c.rdwFout) + '</div><div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._rdwOpnieuw()">Opnieuw</button></div>';
    if (!c.rdw) return '<div class="gr-klein">⏳ RDW opzoeken…</div>';
    try { PLZonder.zorgCss(); } catch (e) { console.warn('PLGarage: opmaak van de kenteken-check', e); }
    var o = c.rdw.overzicht;
    return '<div class="gr-blok plz-los"><div class="gr-klein">' + (o.aandacht ? '⚠️ ' + o.aandacht + ' punt' + (o.aandacht === 1 ? '' : 'en') + ' die aandacht vragen' : '✅ Niets gevonden dat aandacht vraagt') + '</div>' +
      PLZonder.checkHtml(c.rdw, 'grRecall').replace('<div id="grRecall"></div>', '<div id="grRecall">' + (c.rdwRecall || '') + '</div>') + (PLZonder.evHtml ? PLZonder.evHtml(c.rdw) : '') + PLZonder.BRON + '</div>';
  }

  /* ── Recepten (18-11-2026, alleen admin) ──────────────────────────────
     Modulerecepten van PLModuleCmd voor dit voertuig, en een AI-zoektocht
     met de gegevens uit het profiel. Een AI-voorstel is "niet bewezen" tot
     het op een auto van begin tot eind positief beantwoord is; draaien gaat
     altijd via Modulecommando's, met zijn drie remmen. */
  function receptenAan() { return !!window.PLModuleCmd && typeof isAdmin === 'function' && isAdmin(); }
  function receptVanVoertuig(r, v) {
    var m = String(v.merk || '').toLowerCase();
    return !m || !r.merk || String(r.merk).toLowerCase() === m;
  }
  function tekenRecepten(v) {
    var M = window.PLModuleCmd, rs = _st.rec || (_st.rec = { idents: '', vraag: '', bezig: false, fout: '', ai: null, weg: [] });
    var eigen = M.leesRecepten().filter(function (r) { return receptVanVoertuig(r, v); });
    var regel = function (r, i, ai) {
      var stand = r.bewezen ? '✅ bewezen ' + datumNl(r.bewezen.datum, true) : (r.ai ? '🤖 AI-voorstel, niet bewezen' : '⚪ niet bewezen');
      if (r.laatst && r.laatst.staat !== 'ok') stand += ' · laatst ' + esc(r.laatst.staat) + ': ' + esc(r.laatst.tekst);
      return '<div class="gr-item" style="display:block"><b>' + esc(r.naam) + '</b> <span class="gr-klein">' + esc(r.module || '') + '</span>' +
        '<div style="font-family:monospace;font-size:12px">' + esc(r.hdr) + ': ' + esc(r.stappen.map(function (b) { return b.replace(/(..)/g, '$1 ').trim(); }).join(' | ')) + '</div>' +
        '<div class="gr-klein">' + stand + (r.notitie ? '<br>' + esc(r.notitie) : '') + '</div>' +
        (ai ? '<button class="gr-k klein" onclick="PLGarage._recBewaar(' + i + ')">Bewaar als recept</button>'
          : '<button class="gr-k klein" onclick="PLGarage.sluit();PLModuleCmd.open()">Openen in Modulecommando\'s</button>') + '</div>';
    };
    var h = '<div class="gr-blok"><div class="gr-bh">🔎 Zoeken met AI</div>' +
      '<div class="gr-klein">De AI zoekt met merk, model, bouwjaar en motor uit het profiel, plus wat je hieronder invult. Kenteken en VIN gaan niet mee. ' +
      'Een voorstel is pas bewezen als het op een auto positief beantwoord is.</div>' +
      '<div class="gr-veld" style="display:grid;gap:6px;margin:6px 0"><input id="grRecIdents" placeholder="idents van de module (optioneel), bv. PB 95910-1J400" value="' + esc(rs.idents) + '">' +
      '<input id="grRecVraag" placeholder="wat zoek je, bv. airbag foutcodes wissen" value="' + esc(rs.vraag) + '"></div>' +
      '<button class="gr-k" ' + (rs.bezig ? 'disabled ' : '') + 'onclick="PLGarage._recZoek()">' + (rs.bezig ? '⏳ Zoeken…' : '🔎 Zoek recepten') + '</button>' +
      (rs.fout ? '<div class="gr-melding rood">' + esc(rs.fout) + '</div>' : '') + '</div>';
    if (rs.ai) {
      h += '<div class="gr-blok"><div class="gr-bh">Voorstellen</div>' + (rs.ai.length ? rs.ai.map(function (r, i) { return regel(r, i, true); }).join('') : '<div class="gr-klein">De AI kent geen recept met een bron voor dit voertuig.</div>') +
        (rs.weg.length ? '<div class="gr-klein">Afgekeurd: ' + rs.weg.map(function (w) { return esc(w.naam) + ' (' + esc(w.reden) + ')'; }).join(', ') + '</div>' : '') + '</div>';
    }
    h += '<div class="gr-blok"><div class="gr-bh">Bewaarde recepten' + (v.merk ? ' voor ' + esc(v.merk) : '') + '</div>' +
      (eigen.length ? eigen.map(function (r, i) { return regel(r, i, false); }).join('') : '<div class="gr-klein">Nog geen recepten voor dit voertuig.</div>') + '</div>';
    return h;
  }

  function tekenVoertuig(v) {
    var tabs = [['overzicht', 'Overzicht'], ['issues', 'Open punten'], ['ritten', 'Ritten'], ['conditie', 'Conditie'], ['tanken', 'Tankbeurten'], ['kenteken', 'Kenteken'], ['rapporten', 'Rapporten'], ['sensoren', 'Sensoren'], ['recepten', 'Recepten'], ['profiel', 'Profiel']]
      .filter(function (t) { return (t[0] !== 'tanken' || tankenAan(v)) && (t[0] !== 'conditie' || scoreAan(v)) && (t[0] !== 'kenteken' || !!v.kenteken); });
    tabs = tabs.filter(function (t) { return t[0] !== 'recepten' || receptenAan(); });
    if (_st.tab === 'kenteken' && !v.kenteken) _st.tab = 'overzicht';
    if (_st.tab === 'recepten' && !receptenAan()) _st.tab = 'overzicht';
    if (_st.tab === 'tanken' && !tankenAan(v)) _st.tab = 'overzicht';
    if (_st.tab === 'conditie' && !scoreAan(v)) _st.tab = 'overzicht';
    var h = '<div class="gr-knoppen" style="margin:0 0 10px"><button class="gr-k klein" onclick="PLGarage._terug()">← Alle voertuigen</button>' +
      (v.status === 'actief' && v.id !== _st.actiefId ? '<button class="gr-k klein" onclick="PLGarage._actief(\'' + esc(v.id) + '\')">Maak actief</button>' : '') +
      (v.status === 'actief' && window.PLInrichten ? '<button class="gr-k klein" id="grInrichten" onclick="PLGarage.sluit();PLInrichten.open({ opnieuw: true })">🧭 Opnieuw inrichten</button>' : '') + '</div>';
    h += '<div class="gr-blok gr-auto">' + fotoHtml(v, 'gr-foto groot') + '<div>' + tekenKentekenEnNaam(v) + '</div></div>';
    h += '<div class="gr-tabs">' + tabs.map(function (t) {
      return '<button class="gr-tab' + (_st.tab === t[0] ? ' aan' : '') + '" onclick="PLGarage._tab(\'' + t[0] + '\')">' + t[1] + '</button>';
    }).join('') + '</div>';
    var c = cacheVan(v.id);
    if (_st.tab === 'overzicht') {
      if (!c.ritten) laad(v.id, 'ritten');
      var s = status(v);
      h += '<div class="gr-blok"><div class="gr-bh"><span class="gr-dot ' + s.kleur + '"></span> Status<span class="gr-r">' + (v.laatst_gezien ? 'gemeten ' + datumNl(v.laatst_gezien, true) : '') + '</span></div>' +
        (s.punten.length ? s.punten.map(function (p) { return '<div class="gr-punt ' + p.ernst + '">• ' + esc(p.tekst) + '</div>'; }).join('') : '<div class="gr-punt">Niets bekend dat aandacht vraagt.</div>') + '</div>';
      var g = v.gezondheid || {};
      h += '<div class="gr-blok"><div class="gr-bh">Condities</div><div class="gr-rij">' +
        '<div>Kilometerstand</div><div><b>' + (v.kmstand != null ? v.kmstand.toLocaleString('nl') + ' km' : '—') + '</b></div>' +
        '<div>APK tot</div><div><b>' + datumNl(v.apk_tot) + '</b></div>' +
        '<div>Accu in rust</div><div><b>' + (g.accuRust != null ? nl1(g.accuRust) + ' V' : '—') + '</b></div>' +
        '<div>Laadspanning</div><div><b>' + (g.accuLopend != null ? nl1(g.accuLopend) + ' V' : '—') + '</b></div>' +
        '<div>Hoogste koelwater laatste rit</div><div><b>' + (g.maxKoelwater != null ? Math.round(g.maxKoelwater) + ' °C' : '—') + '</b></div>' +
        '<div>Brandstoftrim lang</div><div><b>' + (g.trimLang != null ? g.trimLang.toLocaleString('nl') + ' %' : '—') + '</b></div>' +
        '<div>Zelftests niet klaar</div><div><b>' + (Array.isArray(g.readinessNietKlaar) ? g.readinessNietKlaar.length : '—') + '</b></div>' +
        '</div><div class="gr-klein" style="margin-top:6px">Bijgewerkt na elke rit en elke foutcode-uitlezing met dit voertuig actief.</div></div>';
      var adv = advies(v, c.ritten || []);
      h += '<div class="gr-blok"><div class="gr-bh">💡 Advies</div>' + (adv.length ? adv.map(function (a) {
        return '<div class="gr-item"><b>' + esc(a.titel) + '</b><div class="gr-klein" style="margin-top:2px">' + esc(a.tekst) + '</div>' +
          (a.bron ? '<div class="gr-klein" style="margin-top:3px">Op basis van ' + esc(a.bron) + '</div>' : '') + '</div>';
      }).join('') : '<div class="gr-klein">' + (c.ritten ? 'Nog geen advies. Rij een paar ritten met dit voertuig actief en vul je profiel aan.' : '⏳') + '</div>') + '</div>';
      h += tekenVersnellingen(v);
      h += '<div class="gr-knoppen"><button class="gr-k" onclick="PLGarage.sluit();try{PLFoutcodes.open()}catch(e){console.warn(e)}">🩺 Foutcodes uitlezen</button></div>';
    } else if (_st.tab === 'issues') {
      if (!c.issues) laad(v.id, 'issues');
      var is = c.issues || [];
      var open = is.filter(function (i) { return i.status === 'open'; }), dicht = is.filter(function (i) { return i.status !== 'open'; });
      h += '<div class="gr-blok"><div class="gr-bh">Open<span class="gr-r">' + open.length + '</span></div>' +
        (c.issues ? (open.length ? open.map(function (i) {
          return '<div class="gr-item"><b class="' + (i.ernst === 'hoog' ? 'gr-punt rood' : '') + '">' + esc(i.titel) + '</b><div class="gr-klein">Eerst ' + datumNl(i.eerst_gezien) + ' · laatst ' + datumNl(i.laatst_gezien) + ' · ' + i.aantal + '× gezien</div>' +
            '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._issue(\'' + esc(i.sleutel) + '\',\'opgelost\')">✓ Opgelost</button><button class="gr-k klein" onclick="PLGarage._issue(\'' + esc(i.sleutel) + '\',\'genegeerd\')">Negeren</button></div></div>';
        }).join('') : '<div class="gr-klein">Geen open punten.</div>') : '<div class="gr-klein">⏳</div>') + '</div>';
      if (dicht.length) h += '<div class="gr-blok"><div class="gr-bh">Gesloten<span class="gr-r">' + dicht.length + '</span></div>' + dicht.map(function (i) {
        return '<div class="gr-item">' + esc(i.titel) + '<div class="gr-klein">' + (i.status === 'opgelost' ? 'Opgelost' : 'Genegeerd') + ' ' + datumNl(i.gesloten_op) + '</div>' +
          '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._issue(\'' + esc(i.sleutel) + '\',\'heropend\')">Heropenen</button></div></div>';
      }).join('') + '</div>';
      h += '<div class="gr-klein">Een foutcode die bij een volledige uitlezing niet meer terugkomt, zet de app zelf op opgelost.</div>';
    } else if (_st.tab === 'ritten') {
      if (!c.ritten) laad(v.id, 'ritten');
      var rs = c.ritten || [];
      var verb = gewogenVerbruik(rs);
      var totKm = rs.reduce(function (a, r) { return a + (r.km || 0); }, 0);
      h += '<div class="gr-blok"><div class="gr-rij"><div>Ritten</div><div><b>' + rs.length + '</b></div><div>Samen</div><div><b>' + Math.round(totKm).toLocaleString('nl') + ' km</b></div>' +
        '<div>Gemiddeld verbruik</div><div><b>' + (verb ? verbruikNl(verb.l100) : '—') + '</b></div>' +
        '<div>Opgegeven</div><div><b>' + (v.verbruik_opgegeven ? verbruikNl(v.verbruik_opgegeven) : '—') + '</b></div></div></div>';
      var pr = literprijs(v);
      var som = labelSom(rs, pr.prijs);
      if (som.length) h += '<div class="gr-blok"><div class="gr-bh">🏷 Per label</div><div class="gr-labels">' +
        '<button class="gr-lab' + (!_st.labelFilter ? ' aan' : '') + '" onclick="PLGarage._labelFilter(\'\')">Alle</button>' +
        som.map(function (x) {
          return '<button class="gr-lab' + (_st.labelFilter === x.label ? ' aan' : '') + '" onclick="PLGarage._labelFilter(' + esc(JSON.stringify(x.label)) + ')">' +
            esc(x.label) + ' <small>' + x.ritten + '× · ' + Math.round(x.km).toLocaleString('nl') + ' km</small></button>';
        }).join('') + '</div>' +
        (som.length >= 1 ? '<div class="gr-rij" style="margin-top:8px">' + som.map(function (x) {
          return '<div>' + esc(x.label) + '</div><div><b>' + (x.verbruik != null ? verbruikNl(x.verbruik) : '—') + (x.kosten != null ? ' · € ' + x.kosten.toLocaleString('nl', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '') + '</b></div>';
        }).join('') + '</div><div class="gr-klein" style="margin-top:4px">Verbruik alleen als het over minstens 20 km gemeten is.' + (pr.standaard ? ' Kosten met een standaardprijs van € ' + String(pr.prijs).replace('.', ',') + ' per liter' + (window.PLPompprijs && PLPompprijs.bronTekst() ? ' (' + PLPompprijs.bronTekst() + ')' : '') + ' — vul je eigen prijs in bij Profiel.' : '') + '</div>' : '') +
        '</div>';
      if (rs.length) h += '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._ritExport(\'csv\')">⤓ CSV' + (_st.labelFilter ? ' (' + esc(_st.labelFilter) + ')' : '') + '</button>' +
        '<button class="gr-k klein" onclick="PLGarage._ritExport(\'pdf\')">📕 PDF' + (_st.labelFilter ? ' (' + esc(_st.labelFilter) + ')' : '') + '</button></div>';
      var zicht = _st.labelFilter ? rs.filter(function (r) { return r.label === _st.labelFilter; }) : rs;
      h += '<div class="gr-blok">' + (c.ritten ? (zicht.length ? zicht.map(function (r) {
        return '<div class="gr-item"><b>' + datumNl(r.start, true) + '</b> · ' + (r.km != null ? r.km.toLocaleString('nl') + ' km' : '') + (r.duur_s ? ' · ' + Math.round(r.duur_s / 60) + ' min' : '') +
          (r.label ? ' <span class="gr-lab klein">🏷 ' + esc(r.label) + '</span>' : '') +
          '<div class="gr-klein">' + [r.verbruik_l100 != null ? verbruikNl(r.verbruik_l100) : null,
            (typeof r.liters === 'number' && pr.prijs) ? '€ ' + (r.liters * pr.prijs).toLocaleString('nl', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null,
            ritBinnen('kmh', r.max_kmh) ? 'max ' + r.max_kmh + ' km/u' : null,
            ritBinnen('koel', r.max_koelwater) ? 'koelwater ' + Math.round(r.max_koelwater) + ' °C' : null, ritBinnen('accu', r.min_accu) ? 'accu ≥ ' + nl1(r.min_accu) + ' V' : null,
            (r.codes && r.codes.length) ? 'codes: ' + r.codes.join(', ') : null].filter(Boolean).map(esc).join(' · ') + '</div>' +
          (_st.labelRit === r.id ? tekenLabelInvoer(r, rs) :
            '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._labelOpen(\'' + esc(r.id) + '\')">🏷 ' + (r.label ? 'Label wijzigen' : 'Label geven') + '</button></div>') + '</div>';
      }).join('') : '<div class="gr-klein">' + (rs.length ? 'Geen ritten met dit label.' : 'Nog geen ritten. Een rit wordt vanzelf vastgelegd zodra je rijdt met dit voertuig actief en de adapter verbonden.') + '</div>') : '<div class="gr-klein">⏳</div>') + '</div>';
    } else if (_st.tab === 'conditie') {
      // De conditiescore (#475): de rekensom en het scherm staan in PLConditie.
      // Meer ritten dan het tabblad Ritten: de nulmeting kan ver terug liggen.
      if (!c.condRitten && !c._condRitten && !c.condRittenFout) laadCondRitten(v.id);
      h += window.PLConditie ? PLConditie.html(v, { ritten: c.condRitten || (c.condRittenFout ? [] : null), form: _st.condForm, fout: _st.condFout, logOpen: _st.condForm, prijs: literprijs(v).prijs })
        : '<div class="gr-melding">Conditiescore niet geladen (pidlane-conditie.js).</div>';
      if (c.condRittenFout) h += '<div class="gr-melding">Ritten niet opgehaald: ' + esc(c.condRittenFout) + '</div>';
    } else if (_st.tab === 'tanken') {
      // Tankbeurten (#469): de rekensom en het scherm staan in PLTank; de
      // ritten zijn er voor de km als de klant geen km-stand invulde.
      if (!c.tanken) laad(v.id, 'tanken');
      if (!c.ritten) laad(v.id, 'ritten');
      h += window.PLTank ? PLTank.html(v, { tanken: c.tanken || (c.tankenFout ? [] : null), ritten: c.ritten || [], form: _st.tankForm, fout: c.tankenFout || null })
        : '<div class="gr-melding">Tankbeurten niet geladen (pidlane-tank.js).</div>';
    } else if (_st.tab === 'kenteken') {
      // De kenteken-check van het startscherm (PLZonder), maar hier ook als de
      // adapter verbonden is: daar verdwijnt de kaart "Niet in de auto?".
      if (!c.rdw && !c._rdw && !c.rdwFout) laadRdw(v);
      h += tekenKenteken(c);
    } else if (_st.tab === 'rapporten') {
      h += tekenRR(v);
      if (_st.rrForm) return h;
      if (!c.rapporten) laad(v.id, 'rapporten');
      var rp = c.rapporten || [];
      var kies = _st.kies || {}, nKies = Object.keys(kies).length;
      if (rp.length > 1) h += '<div class="gr-knoppen" style="margin:0 0 8px">' + (_st.kiesModus
        ? '<button class="gr-k klein hoofd" ' + (nKies === 2 ? '' : 'disabled') + ' onclick="PLGarage._vergelijk()">⇄ Vergelijk (' + nKies + '/2)</button>' +
          '<button class="gr-k klein gevaar" ' + (nKies ? '' : 'disabled') + ' onclick="PLGarage._rapportWegKeuze()">🗑 Wis (' + nKies + ')</button>' +
          '<button class="gr-k klein" onclick="PLGarage._kiesModus(false)">Klaar</button>'
        : '<button class="gr-k klein" onclick="PLGarage._kiesModus(true)">☑ Selecteren — vergelijken of meerdere wissen</button>') + '</div>';
      h += '<div class="gr-blok">' + (c.rapporten ? (rp.length ? rp.map(function (r) {
        return '<div class="gr-item gr-rapport">' + (_st.kiesModus ? '<input type="checkbox" class="gr-kies" aria-label="Kies dit rapport" ' + (kies[r.id] ? 'checked ' : '') + 'onchange="PLGarage._kies(\'' + esc(r.id) + '\',this.checked)">' : '') +
          '<div class="klik" style="flex:1;min-width:0" onclick="' + (_st.kiesModus ? 'PLGarage._kies(\'' + esc(r.id) + '\')' : 'PLGarage._rapport(\'' + esc(r.id) + '\')') + '"><b>' + (r.soort === 'ai' ? '🔬 ' : r.soort === 'dtc' ? '🔴 ' : r.soort === 'waak' ? '👁 ' : r.soort === 'rr' ? '🎯 ' : '📄 ') + esc(r.titel || r.soort) + '</b><div class="gr-klein">' + datumNl(r.aangemaakt, true) + '</div></div>' +
          '<button class="gr-k klein gevaar" aria-label="Rapport wissen" title="Rapport wissen" onclick="PLGarage._rapportWegId(\'' + esc(r.id) + '\')">🗑</button></div>';
      }).join('') : '<div class="gr-klein">Nog geen rapporten. Elk AI-rapport, elke foutcode-uitlezing en elke waakronde met dit voertuig actief komt hier vanzelf terecht.</div>') : '<div class="gr-klein">⏳</div>') + '</div>';
    } else if (_st.tab === 'sensoren') {
      h += tekenSensoren(v);
    } else if (_st.tab === 'recepten') {
      h += tekenRecepten(v);
    } else if (_st.tab === 'profiel') {
      h += fotoBlok(v);
      var rijProf = function (l, w) { return '<div>' + l + '</div><div><b>' + (w == null || w === '' ? '—' : esc(w)) + '</b></div>'; };
      h += '<div class="gr-blok"><div class="gr-rij">' +
        rijProf('Kenteken', v.kenteken ? kentekenNl(v.kenteken) : (v.kentekenLeesbaar === false ? 'onleesbaar' : null)) +
        rijProf('Merk en model', [v.merk, v.model].filter(Boolean).join(' ')) + rijProf('Bouwjaar', v.bouwjaar) +
        rijProf('Motor', v.motor) + rijProf('Brandstof', v.brandstof) + rijProf('Turbo', v.turbo) + rijProf('Handbak of automaat', v.transmissie) + rijProf('Aantal versnellingen', v.versnellingen) +
        rijProf('Rijprofiel', v.rijprofiel) + rijProf('Verbruik (opgegeven)', v.verbruik_opgegeven ? v.verbruik_opgegeven.toLocaleString('nl') + ' l/100 km' : null) +
        rijProf('Tankinhoud', v.tankinhoud ? v.tankinhoud + ' liter' : null) + rijProf('Literprijs', v.brandstofprijs ? '€ ' + String(v.brandstofprijs).replace('.', ',') : null) +
        rijProf('Kilometerstand', v.kmstand != null ? v.kmstand.toLocaleString('nl') + ' km' : null) + rijProf('APK tot', v.apk_tot ? datumNl(v.apk_tot) : null) +
        rijProf('Onderhoud bijhouden', onderhoudAan(v) ? 'aan' : 'uit') +
        (onderhoudAan(v) ? rijProf('Laatste onderhoudsbeurt', v.onderhoud_laatst) + rijProf('Distributieriem/-ketting', v.distributie) : '') +
        (!onderhoudAan(v) ? '' : rijProf('Volgend onderhoud', [v.onderhoud_km ? v.onderhoud_km.toLocaleString('nl') + ' km' : null, v.onderhoud_datum ? datumNl(v.onderhoud_datum) : null].filter(Boolean).join(' of '))) +
        rijProf('Conditiescore', scoreAan(v) ? 'aan' : 'uit') +
        (!onderhoudAan(v) ? '' : rijProf('Onderhoudsinterval', [v.onderhoud_interval_km ? v.onderhoud_interval_km.toLocaleString('nl') + ' km' : null, v.onderhoud_interval_mnd ? v.onderhoud_interval_mnd + ' maanden' : null].filter(Boolean).join(' of '))) +
        rijProf('Gekoppeld aan de auto', v.vin_pseudo ? 'ja (via het chassisnummer)' : 'nog niet') +
        // Het winterprofiel (#556) bewerk je in zijn eigen venster (PLWinter).
        rijProf('Banden', v.banden ? v.banden + (v.banden_alpine && v.banden_alpine !== 'weet niet' ? ' · ' + (v.banden_alpine === 'ja' ? 'bergsymbool' : 'alleen M+S') : '') : null) +
        rijProf('Ruitensproeiervloeistof', v.sproeier ? v.sproeier + (v.sproeier === 'winter' && v.sproeier_tot != null ? ' tot ' + v.sproeier_tot + ' °C' : '') : null) +
        rijProf('Plaats voor het weer', v.plaats && window.PLWeer ? PLWeer.naam(v.plaats) : null) +
        '</div>' + (v.notities ? '<div class="gr-klein" style="margin-top:8px">' + esc(v.notities) + '</div>' : '') + '</div>' +
        '<div class="gr-knoppen"><button class="gr-k hoofd" onclick="PLGarage._bewerk(\'' + esc(v.id) + '\')">✏️ Profiel aanpassen</button>' +
        (window.PLWinter && v.id === _st.actiefId ? '<button class="gr-k" onclick="PLGarage.sluit();PLWinter.open()">❄️ Winterprofiel</button>' : '') +
        (window.PLAccu && v.id === _st.actiefId ? '<button class="gr-k" onclick="PLGarage.sluit();PLAccu.open()">🔋 Accutest</button>' : '') + '</div>' +
        (v.status === 'actief' ? '<div class="gr-knoppen"><button class="gr-k" onclick="PLGarage._archiveer(\'' + esc(v.id) + '\')">Archiveren (verkocht of weg)</button></div>' : '');
    }
    return h;
  }

  var KEUZES = {
    brandstof: ['benzine', 'diesel', 'hybride', 'plug-in hybride', 'elektrisch', 'lpg', 'cng', 'onbekend'],
    turbo: ['onbekend', 'ja', 'nee'], transmissie: ['handgeschakeld', 'automaat', 'onbekend'],
    versnellingen: ['4', '5', '6', '7', '8', '9', '10'],
    rijprofiel: ['gemengd', 'stad', 'snelweg', 'korte ritten', 'aanhanger of caravan'],
    tanken: ['uit', 'aan'],
    onderhoud: ['aan', 'uit'],
    score: ['uit', 'aan']
  };
  /* Tankbeurten bijhouden is per voertuig en staat standaard uit (#469,
     13-10-2026): niet iedereen wil het. Uit = geen tabblad, geen vraag
     "Getankt?" en geen export. Wat al bewaard is blijft staan. */
  function tankenAan(v) { return !!v && v.tanken === 'aan'; }
  /* De conditiescore is per voertuig en staat standaard uit (#475,
     13-10-2026). Uit = geen tabblad en geen melding. De ritten verzamelen
     hun kenmerken wel altijd, zodat er een nulmeting is als hij aangaat. */
  function scoreAan(v) { return !!v && v.score === 'aan'; }
  /* Onderhoud bijhouden is per voertuig en staat standaard aan (31-10-2026),
     zoals het altijd was. Uit = geen onderhoudsvelden in het profiel, geen
     punt "onderhoud aan de beurt" en geen melding. Wat er al staat blijft
     bewaard; aanzetten brengt het terug. */
  function onderhoudAan(v) { return !!v && v.onderhoud !== 'uit'; }
  function tekenFormulier(v) {
    v = v || {};
    var inv = function (id, label, w, type, extra) {
      return '<label class="gr-veld">' + label + '<input id="grf_' + id + '" type="' + (type || 'text') + '" value="' + esc(w == null ? '' : w) + '" ' + (extra || '') + '></label>';
    };
    var kies = function (id, label, w) {
      return '<label class="gr-veld">' + label + '<select id="grf_' + id + '">' + ['<option value="">—</option>'].concat(KEUZES[id].map(function (k) {
        return '<option' + (k === String(w == null ? '' : w) ? ' selected' : '') + '>' + k + '</option>';
      })).join('') + '</select></label>';
    };
    return '<div class="gr-sub">Vul in wat je weet. Met het kenteken haalt de app merk, model, bouwjaar, motor, brandstof en APK bij het RDW.</div>' + fotoBlok(v) +
      '<div class="gr-blok">' + inv('naam', 'Naam (zoals jij hem noemt)', v.naam, 'text', 'maxlength="40" placeholder="bijv. Blauwe Mazda"') +
      '<div class="gr-2">' + inv('kenteken', 'Kenteken', v.kenteken ? kentekenNl(v.kenteken) : '', 'text', 'maxlength="10" autocapitalize="characters"') +
      '<label class="gr-veld">&nbsp;<button class="gr-k" style="width:100%" onclick="PLGarage._rdw()">🔎 Haal op bij RDW</button></label></div>' +
      '<div id="grfRdw" class="gr-klein"></div>' +
      '<div class="gr-2">' + inv('merk', 'Merk', v.merk) + inv('model', 'Model', v.model) + '</div>' +
      '<div class="gr-2">' + inv('bouwjaar', 'Bouwjaar', v.bouwjaar, 'number', 'min="1950" max="2100"') + inv('motor', 'Motor', v.motor, 'text', 'placeholder="bijv. 2,0 liter, 121 kW"') + '</div>' +
      '<div class="gr-2">' + kies('brandstof', 'Brandstof', v.brandstof) + kies('turbo', 'Turbo', v.turbo) + '</div>' +
      '<div class="gr-2">' + kies('transmissie', 'Handbak of automaat?', v.transmissie) + kies('versnellingen', 'Hoeveel versnellingen?', v.versnellingen) + '</div>' +
      '<div class="gr-klein">Voor de versnellingsindicator: met het aantal weet hij zeker welke de 1e is. Achteruit telt niet mee.</div>' +
      kies('rijprofiel', 'Hoe rijd je meestal?', v.rijprofiel) +
      '<div class="gr-2">' + inv('verbruik_opgegeven', 'Verbruik (l/100 km)', v.verbruik_opgegeven, 'number', 'step="0.1" min="0" max="50"') + inv('kmstand', 'Kilometerstand', v.kmstand, 'number', 'min="0"') + '</div>' +
      '<div class="gr-2">' + inv('tankinhoud', 'Tankinhoud (liter)', v.tankinhoud, 'number', 'min="10" max="200"') + inv('brandstofprijs', 'Literprijs (€)', v.brandstofprijs, 'number', 'step="0.001" min="0.1" max="5"') + '</div>' +
      '<div class="gr-klein">Tankinhoud geeft het bereik met de tank die erin zit; de literprijs de kosten per rit en per uur.</div>' +
      kies('tanken', 'Tankbeurten bijhouden', v.tanken || 'uit') +
      '<div class="gr-klein">Aan: een tabblad Tankbeurten met beloofd tegenover gereden bereik en export, en na het tanken vraagt de app of je de beurt wilt invullen.</div>' +
      kies('score', 'Conditiescore bijhouden', v.score || 'uit') +
      '<div class="gr-klein">Aan: een tabblad Conditie met een score uit je onderhoud en je ritten, die je zelf opent. Eén keer de laatste beurt invullen; de rest meet de app.</div>' +
      inv('apk_tot', 'APK geldig tot', v.apk_tot, 'date') +
      kies('onderhoud', 'Onderhoud bijhouden', onderhoudAan(v) ? 'aan' : 'uit').replace('<select ', '<select onchange="var d=document.getElementById(\'grfOnderhoud\');if(d)d.style.display=this.value===\'uit\'?\'none\':\'\'" ') +
      '<div class="gr-klein">Uit: geen onderhoudsvelden en geen melding dat onderhoud aan de beurt is. Wat je al invulde blijft bewaard.</div>' +
      '<div id="grfOnderhoud"' + (onderhoudAan(v) ? '' : ' style="display:none"') + '>' +
      '<div class="gr-2">' + inv('onderhoud_interval_km', 'Onderhoudsinterval (km)', v.onderhoud_interval_km, 'number', 'min="1000" max="100000" placeholder="15000"') +
      inv('onderhoud_interval_mnd', 'of (maanden)', v.onderhoud_interval_mnd, 'number', 'min="1" max="60" placeholder="12"') + '</div>' +
      inv('onderhoud_datum', 'Volgend onderhoud (datum)', v.onderhoud_datum, 'date') +
      inv('onderhoud_km', 'Volgend onderhoud (km-stand)', v.onderhoud_km, 'number', 'min="0"') +
      '<div class="gr-2">' + inv('onderhoud_laatst', 'Laatste onderhoudsbeurt', v.onderhoud_laatst, 'text', 'maxlength="80" placeholder="bv. 03-2026 / 135.000 km"') +
      inv('distributie', 'Distributieriem/-ketting', v.distributie, 'text', 'maxlength="80" placeholder="bv. vervangen bij 120.000 km"') + '</div></div>' +
      '<label class="gr-veld">Notities<textarea id="grf_notities" rows="3" maxlength="1000">' + esc(v.notities || '') + '</textarea></label>' +
      (v.cilinderinhoud ? '<input type="hidden" id="grf_cilinderinhoud" value="' + esc(v.cilinderinhoud) + '">' : '') +
      (v.vermogen_kw ? '<input type="hidden" id="grf_vermogen_kw" value="' + esc(v.vermogen_kw) + '">' : '') +
      (v.vin_pseudo ? '<input type="hidden" id="grf_vin_pseudo" value="' + esc(v.vin_pseudo) + '">' : '') +
      '</div><div id="grfFout"></div><div class="gr-knoppen"><button class="gr-k hoofd" onclick="PLGarage._bewaar()">Bewaren</button><button class="gr-k" onclick="PLGarage._terug()">Annuleren</button></div>';
  }

  function tekenRapport() {
    var r = _st.rapport;
    if (!r) return '<div class="gr-klein">⏳</div>';
    return '<div class="gr-knoppen" style="margin:0 0 10px"><button class="gr-k klein" onclick="PLGarage._terugNaar(\'rapporten\')">← Rapporten</button>' +
      '<button class="gr-k klein" onclick="PLGarage._rapportPdf()">📕 PDF</button>' +
      '<button class="gr-k klein" onclick="PLGarage._rapportBewaar()">💾 Opslaan</button><button class="gr-k klein gevaar" onclick="PLGarage._rapportWeg()">Verwijderen</button></div>' +
      '<div class="gr-blok"><div class="gr-bh">' + esc(r.titel || r.soort) + '<span class="gr-r">' + datumNl(r.aangemaakt, true) + '</span></div>' + rapportInhoud(r) + '</div>';
  }

  function tekenVergelijk() {
    var p = _st.vergelijk;
    if (!p) return '<div class="gr-klein">⏳</div>';
    var a = p[0], b = p[1];
    var kop = '<div class="gr-knoppen" style="margin:0 0 10px"><button class="gr-k klein" onclick="PLGarage._terugNaar(\'rapporten\')">← Rapporten</button></div>';
    var wa = a.soort === 'waak' ? waakDelen(a.tekst) : null, wb = b.soort === 'waak' ? waakDelen(b.tekst) : null;
    if (wa && wb) {
      var tel = function (x) { return x ? (x.staat === 'stil' ? 'geen antwoord' : esc(x.waarde) + ' ' + esc(x.eenheid || '')) : '—'; };
      var kl = function (x) { return x ? (x.staat === 'let' ? ' let' : x.staat === 'stil' ? ' stil' : '') : ' stil'; };
      var rijen = waakVergelijk(wa, wb);
      return kop + '<div class="gr-blok"><div class="gr-vgl gr-vgl-kop"><span>Sensor</span><span>' + datumNl(a.aangemaakt, true) + '</span><span>' + datumNl(b.aangemaakt, true) + '</span></div>' +
        rijen.map(function (r) {
          return '<div class="gr-vgl' + (r.veranderd ? ' anders' : '') + '"><span>' + esc(r.naam) + '</span><span class="w' + kl(r.a) + '">' + tel(r.a) + '</span><span class="w' + kl(r.b) + '">' + tel(r.b) + '</span></div>';
        }).join('') + '<div class="gr-klein" style="margin-top:8px">Bovenaan wat er veranderde: een sensor die normaal was en nu een bevinding is, of andersom.</div></div>';
    }
    return kop + '<div class="gr-vgl2">' + [a, b].map(function (r) {
      return '<div class="gr-blok"><div class="gr-bh">' + esc(r.titel || r.soort) + '<span class="gr-r">' + datumNl(r.aangemaakt, true) + '</span></div>' + rapportInhoud(r) + '</div>';
    }).join('') + '</div>';
  }

  /* Een bewaard rapport zoals de app het ook elders toont: een AI-rapport met
     de secties en kleuren van het AI-venster (_aiReportHtml), een waakronde als
     overzicht zoals het waakvenster. Alleen als dat niet lukt de kale tekst. */
  function rapportInhoud(r) {
    try {
      if (r.soort === 'ai' && typeof _aiReportHtml === 'function') return '<div class="gr-ai">' + _aiReportHtml(String(r.tekst || '')) + '</div>';
      if (r.soort === 'waak') { var w = waakDelen(r.tekst); if (w) return tekenWaak(w); }
    } catch (e) { console.warn('PLGarage: rapport niet op te maken, de tekst staat eronder', e); }
    return '<pre class="gr-tekst">' + esc(r.tekst) + '</pre>';
  }
  function tekenWaak(w) {
    var tegel = function (n, l, k) { return '<div class="gr-tegel' + (k ? ' ' + k : '') + '"><b>' + n + '</b><span>' + l + '</span></div>'; };
    var h = '<div class="gr-klein" style="margin-bottom:8px">' + esc(w.kop) + '</div>' +
      '<div class="gr-tegels">' + tegel(w.bevindingen.length, 'bevinding' + (w.bevindingen.length === 1 ? '' : 'en'), w.bevindingen.length ? 'let' : '') +
      tegel(w.normaal.length, 'normaal', 'ok') + tegel(w.stil.length, 'zonder antwoord', 'stil') + '</div>';
    h += '<div class="gr-sec">Bevindingen</div>' + (w.bevindingen.length ? w.bevindingen.map(function (b) {
      return '<div class="gr-vind"><b>' + esc(b.naam) + '</b><span class="gr-waarde">' + esc(b.waarde) + ' ' + esc(b.eenheid) + '</span>' +
        '<div class="gr-klein">' + esc(b.reden) + ' — ' + b.let + ' van ' + b.n + ' metingen · min ' + esc(b.min) + ', max ' + esc(b.max) + '</div></div>';
    }).join('') : '<div class="gr-klein">Niets buiten bereik gezien.</div>');
    if (w.normaal.length) h += '<div class="gr-sec">Normaal</div>' + w.normaal.map(function (x) {
      return '<div class="gr-wrij"><span class="gr-stip ok"></span><span class="nm">' + esc(x.naam) + '</span><span class="gr-waarde">' + esc(x.waarde) + ' ' + esc(x.eenheid) + '</span>' +
        '<span class="gr-klein gr-wbereik">' + esc(x.min) + '–' + esc(x.max) + ' · ' + x.n + '×</span></div>';
    }).join('');
    if (w.stil.length) h += '<div class="gr-sec">Zonder antwoord</div><div class="gr-klein">' + w.stil.map(esc).join(', ') +
      '</div><div class="gr-klein" style="margin-top:4px">Deze sensoren gaven geen antwoord. Dat is meestal een sensor die deze auto niet heeft, geen defect.</div>';
    if (w.overig.length) h += '<pre class="gr-tekst" style="margin-top:8px">' + esc(w.overig.join('\n')) + '</pre>';
    return h;
  }

  /* ── Sensoren per voertuig (27-09-2026) ─────────────────────────────
     De vaste selectie van dit voertuig (kp_voertuig.pid_selectie), met twee
     dingen die elders niet kunnen: berekende PIDs per voertuig aanzetten, en
     eigen PIDs toevoegen — een code van de dealer of uit een forum, met een
     formule. Wat hier staat wordt toegepast zodra de auto op zijn
     chassisnummer herkend wordt (herkenAuto → selectieToepassen). */
  function sensState(v) {
    if (!_st.sens || _st.sens.vid !== v.id) {
      _st.sens = { vid: v.id, sel: (v.pid_selectie || []).slice(), eigen: JSON.parse(JSON.stringify(v.eigen_pids || [])), test: {}, ok: {}, fout: '', gewijzigd: false, bib: null, zoek: '' };
      if (_st.sensSubNa) { _st.sens.sub = _st.sensSubNa; _st.sensSubNa = null; }
    }
    return _st.sens;
  }
  /* Sensoren in drie subtabbladen (01-11-2026, uit het gebruik: "na vier
     pogingen nog steeds een wirwar aan informatie"). Eén vraag per blad:
     wat staat er aan (Mijn sensoren), wat kan er nog bij (Erbij zoeken) en
     wat rekent de app zelf uit (Berekend). Per sensor één regel met vinkje,
     naam en eenheid; code, formule, tempo, testen en weghalen staan achter
     een tik. Banden en wielsnelheid zijn één regel met één vinkje voor alle
     wielen. Alle drie de bladen staan in de DOM (alleen verborgen), zodat
     een vinkje of een test elders niets kwijtraakt; Bewaren blijft in beeld. */
  var SENS_SUB = [['aan', 'Mijn sensoren'], ['zoeken', 'Erbij zoeken'], ['berekend', 'Berekend']];
  function tekenSensoren(v) {
    var S = sensState(v), sub = S.sub || 'aan';
    var B = (window.PLBerekend && PLBerekend.DEFS) || {};
    var koppel = versnellingsVoertuig(), nu = koppel && koppel.id === v.id && isVerbonden();
    var ber = Object.keys(B), berAan = ber.filter(function (p) { return S.sel.indexOf(p) >= 0; });
    var eigenAan = S.eigen.filter(function (e) { return S.sel.indexOf(e.code) >= 0; }).length;
    var tel = { aan: eigenAan + '/' + S.eigen.length, zoeken: '', berekend: berAan.length + '/' + ber.length };
    var h = '<div class="gr-subtabs" role="tablist">' + SENS_SUB.map(function (t) {
      return '<button class="gr-subtab' + (sub === t[0] ? ' aan' : '') + '" role="tab" aria-selected="' + (sub === t[0]) + '" onclick="PLGarage._sensSub(\'' + t[0] + '\')">' +
        t[1] + (tel[t[0]] ? ' <small>' + tel[t[0]] + '</small>' : '') + '</button>';
    }).join('') + '</div>';
    var blad = function (k, inhoud) { return '<div class="gr-subblad" data-sub="' + k + '"' + (sub === k ? '' : ' hidden') + '>' + inhoud + '</div>'; };
    var bibDeel = bibSplits(S.bib && S.bib.lijst, S.eigen);
    h += blad('aan', tekenSensAan(v, S, B, berAan, bibDeel, nu));
    h += blad('zoeken', tekenPidZoek(S, nu) + tekenBib(v, S, nu, bibDeel));
    h += blad('berekend', tekenSensBer(S, B, ber, berAan));
    if (S.fout) h += '<div class="gr-melding rood">' + esc(S.fout) + '</div>';
    h += '<div class="gr-bewaarbalk"><button class="gr-k hoofd" ' + (S.gewijzigd ? '' : 'disabled') + ' onclick="PLGarage._sensBewaar()">' +
      (S.gewijzigd ? 'Bewaren' : 'Alles bewaard') + '</button></div>';
    return h;
  }
  function tekenSensAan(v, S, B, berAan, bibDeel, nu) {
    var F = function (k) { var x = S.form && S.form[k]; return x ? ' value="' + esc(x) + '"' : ''; };
    var h = '<div class="gr-sub">Wat hier aan staat, zet de app aan zodra deze auto verbonden en herkend is. Tik op een sensor voor code, tempo, testen en weghalen.</div>';
    h += '<div class="gr-blok"><div class="gr-bh">🔧 Eigen sensoren<span class="gr-r">' + S.eigen.length + '</span></div>' + eigenVeelMelding(S.eigen.length);
    if (S.eigen.length) {
      var ge = sensGroepen(S.eigen, sensHeeft(S, nu), false), rij = function (r) { return eigenRij(S, r.b, r.i, r.s, bibDeel, nu); };
      h += setBlok(S, 'banden', ge.banden, bibDeel, nu) + setBlok(S, 'wielen', ge.wielen, bibDeel, nu) +
        ['weergave', 'analyse', 'dubbel'].map(function (k) { return sensGroepHtml(k, ge[k], rij, false); }).join('');
    } else h += '<div class="gr-klein">Nog geen eigen sensoren. Kijk bij <a href="#" onclick="PLGarage._sensSub(\'zoeken\');return false">Erbij zoeken</a> wat deze auto geeft.</div>';
    // Zelf een code: ingeklapt, open zolang er iets in staat
    var formOpen = !!(S.test.nieuw || (S.form && Object.keys(S.form).some(function (k) { return S.form[k]; })));
    h += '<details class="gr-meer gr-zelf"' + (formOpen ? ' open' : '') + '><summary>➕ Zelf een code toevoegen</summary>' +
      '<div class="gr-2"><label class="gr-veld">Naam<input id="grsNaam" maxlength="40" placeholder="bijv. Temperatuur automaat"' + F('naam') + '></label>' +
      '<label class="gr-veld">Code<input id="grsCode" maxlength="6" autocapitalize="characters" placeholder="bijv. 221E1C"' + F('code') + '></label></div>' +
      '<div class="gr-2"><label class="gr-veld">Formule<input id="grsFormule" maxlength="80" placeholder="A-40  of  (A*256+B)/10"' + F('formule') + '></label>' +
      '<label class="gr-veld">Eenheid<input id="grsEenheid" maxlength="12" placeholder="°C"' + F('eenheid') + '></label></div>' +
      '<div class="gr-2"><label class="gr-veld">Minimum (mag leeg)<input id="grsMin" type="number"' + F('min') + '></label><label class="gr-veld">Maximum (mag leeg)<input id="grsMax" type="number"' + F('max') + '></label></div>' +
      '<div class="gr-2"><label class="gr-veld">ECU-adres (mag leeg)<input id="grsEcu" maxlength="8" autocapitalize="characters" placeholder="bijv. 7E1"' + F('ecu') + '></label>' +
      '<label class="gr-veld">Hoe vaak' + tempoKeuze('id="grsTempo"', S.form && S.form.tempo) + '</label></div>' +
      '<div class="gr-klein" style="margin-top:4px">Alleen leescodes: 21xx of 22xxxx. A is het eerste antwoordbyte, B het tweede, enzovoort; voorbij H schrijf je [8], [9], …. Codes die iets aansturen of wissen weigert de app. ' +
      'Het ECU-adres is nodig als de code bij één regeleenheid hoort (7E1 is meestal de automaat); leeg = alle regeleenheden. Komt het antwoord van een ander adres, schrijf dan zend&gt;ontvang, bijv. 70E&gt;778 (VW) of 6A2&gt;682 (Peugeot).</div>' +
      '<div class="gr-knoppen">' + (nu ? '<button class="gr-k klein" onclick="PLGarage._sensTest(-1)">▶ Test op de auto</button>' : '<span class="gr-klein">Testen kan als deze auto verbonden is.</span>') +
      '<button class="gr-k klein hoofd" onclick="PLGarage._sensErbij()">➕ Toevoegen</button></div>' +
      (S.test.nieuw ? '<div class="gr-klein" style="margin-top:4px">' + esc(S.test.nieuw) + '</div>' : '') + '</details></div>';
    // De rest in één regel per soort
    var standaard = S.sel.filter(function (p) { return !(B[p]) && !S.eigen.some(function (e) { return e.code === p; }); });
    h += '<div class="gr-blok gr-kort"><div class="gr-bh">🧮 Berekend<span class="gr-r">' + berAan.length + ' aan</span></div>' +
      '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._sensSub(\'berekend\')">Berekende sensoren kiezen</button></div></div>';
    h += '<div class="gr-blok gr-kort"><div class="gr-bh">🎛️ Vaste selectie<span class="gr-r">' + standaard.length + ' sensoren van de auto</span></div>' +
      '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._sensLive()">Neem de huidige live-selectie over</button></div></div>';
    return h;
  }
  function tekenSensBer(S, B, ber, berAan) {
    // Wat aan staat bovenaan; de rest ingeklapt (15-10-2026).
    var berRij = function (pid) {
      return '<label class="gr-sens"><input type="checkbox" ' + (S.sel.indexOf(pid) >= 0 ? 'checked ' : '') + 'onchange="PLGarage._sensKies(\'' + pid + '\',this.checked)">' +
        '<span><b>' + esc(String(B[pid].name).replace(' (berekend)', '')) + '</b> <small>' + esc(B[pid].unit) + '</small><br><small>' + esc(B[pid].uitleg || '') + '</small></span></label>';
    };
    var berUit = ber.filter(function (p) { return berAan.indexOf(p) < 0; });
    return '<div class="gr-blok"><div class="gr-bh">🧮 Berekende sensoren<span class="gr-r">' + berAan.length + ' van ' + ber.length + ' aan</span></div>' +
      (berAan.length ? berAan.map(berRij).join('') : '<div class="gr-klein">Nog geen enkele aan.</div>') +
      (berUit.length ? '<details class="gr-meer"' + (S.berOpen ? ' open' : '') + ' ontoggle="PLGarage._sensBerOpen(this.open)"><summary>Meer berekende sensoren (' + berUit.length + ')</summary>' +
        berUit.map(berRij).join('') + '</details>' : '') +
      '<div class="gr-klein" style="margin-top:6px">De app rekent ze uit. Een berekende sensor verschijnt alleen als de auto de bronnen ervoor geeft.</div></div>';
  }
  /* Eén eigen sensor: een regel met vinkje, naam en eenheid; de rest achter
     een tik (details). Open blijft open na een herteken (S.open). */
  function eigenRij(S, e, i, s, bibDeel, nu) {
    var b = bibDeel.al[e.code], t = b ? S.test['bib:' + b.id] || S.test[e.code] : S.test[e.code];
    var open = S.open && S.open[e.code];
    return '<details class="gr-srij"' + (open ? ' open' : '') + ' ontoggle="PLGarage._sensOpen(\'' + esc(e.code) + '\',this.open)"><summary>' +
      '<input type="checkbox" class="gr-kies" aria-label="' + esc(e.naam) + ' in de meting" ' + (S.sel.indexOf(e.code) >= 0 ? 'checked ' : '') +
      'onchange="PLGarage._sensKies(\'' + esc(e.code) + '\',this.checked)">' +
      '<span class="gr-snaam"><b>' + esc(e.naam) + '</b> <small>' + esc(e.eenheid || '') + '</small></span>' +
      (t ? '<span class="gr-sstat">' + (/^✓/.test(t) ? '✓' : /^✗|^⚠/.test(t) ? '✗' : '…') + '</span>' : '') + '</summary>' +
      '<div class="gr-sdet"><small>' + sensRegel(e) + '</small>' +
      (s.reden ? '<br><small class="gr-soort">' + esc(s.reden) + (s.groep === 'dubbel' ? ' — weghalen maakt een plek vrij' : '') + '</small>' : '') +
      (b ? '<br><small>📚 ' + esc(bibStand(b)) + '</small>' : '') +
      (t ? '<div class="gr-klein" style="margin-top:4px">' + esc(t) + '</div>' : '') +
      '<label class="gr-veld gr-tempo">Hoe vaak' + tempoKeuze('onchange="PLGarage._sensTempo(' + i + ',this.value)"', e.tempo) + '</label>' +
      '<div class="gr-knoppen">' + (nu ? '<button class="gr-k klein" onclick="' + (b ? 'PLGarage._bibTest(\'' + esc(b.id) + '\')' : 'PLGarage._sensTest(' + i + ')') + '">▶ Test</button>' : '') +
      (S.ok[e.code] ? '<button class="gr-k klein" onclick="PLGarage._sensDeel(' + i + ')">📤 Deel met rijders van dit model</button>' : '') +
      '<button class="gr-k klein gevaar" onclick="PLGarage._sensWeg(' + i + ')">Weghalen</button></div></div></details>';
  }
  function sensNieuw() {
    var w = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
    var e = { naam: w('grsNaam'), code: String(w('grsCode')).toUpperCase().replace(/\s+/g, ''), formule: w('grsFormule') || 'A', eenheid: w('grsEenheid'), min: w('grsMin'), max: w('grsMax'),
      ecu: String(w('grsEcu')).toUpperCase().replace(/\s+/g, ''), tempo: w('grsTempo') || '' };
    if (_st.sens && document.getElementById('grsNaam')) _st.sens.form = { naam: e.naam, code: e.code, formule: w('grsFormule'), eenheid: e.eenheid, min: e.min, max: e.max, ecu: e.ecu, tempo: e.tempo };
    return e;
  }
  /* De banden als één blok (23-10-2026): spanning en temperatuur per wiel
     waren acht losse kaarten, elk met Test en Weghalen, en door de sortering
     op waarde stond de ATF ertussen. Een tabel per wiel, één vinkje, één
     test. Staan er twee codes op dezelfde plek, dan zegt de cel dat.
     01-11-2026: de wielsnelheden krijgen hetzelfde (vier kaarten → één regel),
     en het blok is zelf één regel; de tabel staat achter een tik. */
  var BAND_POS = [['VL', 'voor-links'], ['VR', 'voor-rechts'], ['AL', 'achter-links'], ['AR', 'achter-rechts']];
  var SET_SOORT = {
    banden: { kol: [['druk', 'Spanning'], ['temp', 'Temperatuur']], samen: 'spanning + temperatuur', test: 'Test alle banden', weg: 'Banden weghalen',
      pos: function (x) { return x.rol.pos; }, soort: function (x) { return x.rol.soort; } },
    wielen: { kol: [['snel', 'Snelheid']], samen: 'snelheid per wiel', test: 'Test alle wielen', weg: 'Wielen weghalen',
      pos: function (x) { return x.wiel; }, soort: function () { return 'snel'; } }
  };
  function setBlok(S, k, rijen, bibDeel, nu) {
    if (!rijen.length) return '';
    var Z = SET_SOORT[k], G = SENS_GROEP[k];
    var eenheid = function (soort) { var r = rijen.filter(function (x) { return Z.soort(x) === soort; })[0]; return r ? r.b.eenheid || '' : ''; };
    var soorten = Z.kol.filter(function (c) { return rijen.some(function (x) { return Z.soort(x) === c[0]; }); });
    var cel = function (pos, soort) {
      var hier = rijen.filter(function (x) { return Z.pos(x) === pos && Z.soort(x) === soort; });
      if (!hier.length) return '<td class="gr-bleeg">—</td>';
      return '<td>' + hier.map(function (x) {
        var e = x.b, b = bibDeel.al[e.code], t = b ? S.test['bib:' + b.id] || S.test[e.code] : S.test[e.code];
        return '<small>' + esc(e.code) + (e.ecu ? ' @ ' + esc(e.ecu) : '') + '</small>' + (b ? '<br><small>📚 ' + esc(bibStand(b)) + '</small>' : '') +
          (t ? '<br><small>' + esc(t) + '</small>' : '');
      }).join('<br>') + (hier.length > 1 ? '<br><small class="gr-soort">' + hier.length + '× op deze plek — één is genoeg</small>' : '') + '</td>';
    };
    var aan = rijen.filter(function (x) { return S.sel.indexOf(x.b.code) >= 0; }).length;
    var wielen = BAND_POS.filter(function (p) { return rijen.some(function (x) { return Z.pos(x) === p[0]; }); }).length;
    var open = S.open && S.open['set:' + k];
    var tempo = k === 'wielen' ? '<label class="gr-veld gr-tempo">Hoe vaak (alle wielen)' + tempoKeuze('onchange="PLGarage._sensTempoSet(\'wielen\',this.value)"', rijen[0].b.tempo) + '</label>' : '';
    return '<details class="gr-sgroep gr-' + k + ' gr-srij gr-set"' + (open ? ' open' : '') + ' ontoggle="PLGarage._sensOpen(\'set:' + k + '\',this.open)"><summary>' +
      '<input type="checkbox" class="gr-kies" aria-label="' + esc(G.kop) + ' in de meting" ' + (aan ? 'checked ' : '') + 'onchange="PLGarage._sensSet(\'' + k + '\',this.checked)">' +
      '<span class="gr-snaam"><b>' + esc(G.kop) + '</b> <small>' + Z.samen + ' · ' + wielen + ' wielen</small></span>' +
      '<span class="gr-sstat">' + aan + '/' + rijen.length + '</span></summary>' +
      '<div class="gr-sdet"><div class="gr-klein">' + esc(G.uitleg) + '</div>' +
      '<table class="gr-btab"><tr><th></th>' + soorten.map(function (c) {
        return '<th>' + c[1] + (eenheid(c[0]) ? ' <small>' + esc(eenheid(c[0])) + '</small>' : '') + '</th>'; }).join('') + '</tr>' +
      BAND_POS.map(function (p) { return '<tr><th>' + p[1] + '</th>' + soorten.map(function (c) { return cel(p[0], c[0]); }).join('') + '</tr>'; }).join('') + '</table>' + tempo +
      '<div class="gr-knoppen">' + (nu ? '<button class="gr-k klein" onclick="PLGarage._sensTestSet(\'' + k + '\')">▶ ' + Z.test + '</button>' : '') +
      (k === 'banden' && window.PLBanden ? '<button class="gr-k klein" onclick="PLBanden.open()">🛞 Banden bekijken</button>' : '') +
      '<button class="gr-k klein gevaar" onclick="PLGarage._sensWegSet(\'' + k + '\')">' + Z.weg + '</button></div></div></details>';
  }
  // '' = de app kiest: elke 2 s (PLEigen). Een band heeft geen keuze: die
  // vraagt het bandenvenster (#396, 08-10-2026).
  var SENS_TEMPO = { '': 'Standaard', snel: 'Elke seconde', normaal: 'Elke 2 s', traag: 'Elke 10 s', minuut: 'Elke minuut' };
  function bandVan(e) {
    try { return (window.PLEigen && PLEigen.bandRol && PLEigen.bandRol(e.naam)) || null; }
    catch (x) { console.warn('PLGarage: bandRol', x); return null; }
  }
  function isBand(e) { return !!bandVan(e); }
  // De rol voor de laadregeling en de accutest (#675): die lezen alleen opgenomen eigen PIDs.
  function laadVan(e) {
    try { return (window.PLEigen && typeof PLEigen.laadRol === 'function' && PLEigen.laadRol(e.naam)) || null; }
    catch (x) { console.warn('PLGarage: laadRol', x); return null; }
  }
  function wielVan(e) {
    try { return (window.PLEigen && typeof PLEigen.wielRol === 'function' && PLEigen.wielRol(e.naam)) || null; }
    catch (x) { console.warn('PLGarage: wielRol', x); return null; }
  }
  // Hoort deze eigen sensor bij het blok `k` (banden of wielen)?
  function inSet(k, e) { return k === 'banden' ? isBand(e) : !isBand(e) && !!wielVan(e); }
  function tempoKeuze(attr, nu) {
    return '<select ' + attr + '>' + Object.keys(SENS_TEMPO).map(function (k) {
      return '<option value="' + k + '"' + ((nu || '') === k ? ' selected' : '') + '>' + SENS_TEMPO[k] + '</option>'; }).join('') + '</select>';
  }
  function sensRegel(e) {
    return esc(e.code) + (e.ecu ? ' @ ' + esc(e.ecu) : '') + ' · ' + esc(e.formule || 'A');
  }

  /* De bibliotheek per merk en model: codes die andere klanten bewezen
     hebben, en kandidaten die online gevonden zijn. Testen op de eigen auto
     telt als stem (werkt / werkt niet) — anoniem, alleen merk en model. */
  /* De bibliotheek gesplitst (15-10-2026): wat al bij de eigen sensoren
     staat komt daar te staan, met de stand erbij; de bibliotheek toont alleen
     wat nog te proberen is — wat het vaakst werkt bovenaan. Eerst stond elke
     toegevoegde code er twee keer, één keer met en één keer zonder vinkje. */
  function bibSplits(lijst, eigen) {
    var al = {}, nieuw = [];
    (lijst || []).forEach(function (b) {
      if ((eigen || []).some(function (e) { return e.code === b.code; })) { if (!al[b.code]) al[b.code] = b; }
      else nieuw.push(b);
    });
    nieuw.sort(function (x, y) { return ((y.werkt || 0) - (y.werkt_niet || 0)) - ((x.werkt || 0) - (x.werkt_niet || 0)); });
    return { al: al, nieuw: nieuw };
  }
  /* Indeling per code (16-10-2026): met tientallen OBDb-kandidaten werd de
     lijst een stapel zonder volgorde. Drie vragen, in deze volgorde:
     1. dubbel — meet hij wat een standaard-PID van deze auto al geeft?
        22F4xx is per norm (WWH-OBD) de spiegel van 01xx; de rest staat in
        SENS_TWEELING. Alleen dubbel als die tweeling er ook ís (vaste
        selectie of ondersteund): geeft de auto 0146 niet, dan is 22057D
        juist de enige buitentemperatuur.
     2. analyse — sensorspanningen, regelsignalen, tellers: waardevol in een
        ritlog of grafiek, ruis op een meter.
     3. weergave — de rest, op toegevoegde waarde (SENS_WAARDE). */
  var SENS_TWEELING = [
    [/evap(orative)? purge/i, '012E'], [/rear o2 voltage/i, '0115'], [/^(12v |vehicle )?battery voltage/i, '0142'],
    [/throttle control desired|commanded throttle/i, '014C'], [/^accelerator pedal position/i, '0149'],
    [/^throttle position actual/i, '0111'], [/^ambient (air )?temperature(?!.*voltage)/i, '0146'],
    [/^engine load/i, '0104'], [/^fuel trim, short/i, '0106'], [/^fuel trim, long/i, '0107'], [/^manifold pressure/i, '010B']
  ];
  var SENS_ANALYSE = [
    [/voltage|spanning/i, 'sensorspanning — voor storingszoeken', function (b) { return /^v$/i.test(b.eenheid || '') && !/battery|accu|generator/i.test(b.naam); }],
    [/duty|load|control|desired|commanded|field coil|compressor|camshaft|nokkenas|shutter|recirculation|turbocharger|wastegate|koppeling/i, 'regelsignaal — zegt iets in een ritlog, niet op een meter'],
    [/distance|afstand|odometer|\bage\b|leeftijd/i, 'teller — verandert per rit, niet per seconde'],
    [/wheel speed|wielsnelheid/i, 'per wiel — vergelijken tussen wielen (slip, bandomtrek)'],
    [/rempedaal|remvloeistof|brake/i, 'rijstijl — voor de ritanalyse']
  ];
  var SENS_WAARDE = [
    [/battery current|accustroom/i, 90], [/state of charge|\bsoc\b|laadtoestand/i, 85], [/olie|oil temp/i, 85],
    [/automaatbak|\batf\b|transmission temp/i, 80], [/bandenspanning|tire pressure|tyre pressure/i, 80],
    [/boost|turbodruk|ladelucht|charge air/i, 70], [/fuel level|brandstof.*liter/i, 70], [/ambient|buitentemp|omgevingstemp/i, 65],
    [/battery temp|accutemp/i, 60], [/bandtemp|tire temp|tyre temp/i, 60]
  ];
  function sensTweeling(b) {
    var m = /^22F4([0-9A-F]{2})$/i.exec(b.code || '');
    if (m) return '01' + m[1].toUpperCase();
    var t = SENS_TWEELING.find(function (r) { return r[0].test(b.naam || ''); });
    return t ? t[1] : null;
  }
  // heeft(pid): geeft deze auto die standaard-PID? (selectie of ondersteund)
  function sensSoort(b, heeft) {
    var tw = sensTweeling(b);
    if (tw && heeft(tw)) return { groep: 'dubbel', tweeling: tw, waarde: 0, reden: 'meet hetzelfde als ' + tw };
    var a = SENS_ANALYSE.find(function (r) { return r[0].test(b.naam || '') && (!r[2] || r[2](b)); });
    if (a) return { groep: 'analyse', tweeling: tw, waarde: 0, reden: a[1] };
    var w = SENS_WAARDE.find(function (r) { return r[0].test(b.naam || ''); });
    return { groep: 'weergave', tweeling: tw, waarde: w ? w[1] : 40, reden: '' };
  }
  function sensHeeft(S, nu) {
    return function (pid) {
      if (S.sel.indexOf(pid) >= 0) return true;
      try { return !!(nu && typeof supportedPIDs !== 'undefined' && supportedPIDs.has && supportedPIDs.has(pid)); }
      catch (x) { console.warn('PLGarage: supportedPIDs', x); return false; }
    };
  }
  var SENS_GROEP = {
    weergave: { kop: '📊 Voor weergave', uitleg: 'Op toegevoegde waarde, de sterkste bovenaan.' },
    analyse: { kop: '🔬 Voor analyse', uitleg: 'Nuttig in een ritlog of grafiek, niet om steeds naar te kijken.' },
    banden: { kop: '🛞 Banden', uitleg: 'Spanning en temperatuur per wiel. Het bandenvenster vraagt ze samen op; een eigen tempo hebben ze niet.' },
    wielen: { kop: '⚙️ Wielsnelheid', uitleg: 'Snelheid per wiel uit de ABS-module: vergelijken tussen de wielen laat slip en bandomtrek zien. Eén vinkje voor alle vier.' },
    dubbel: { kop: '♻️ Dubbel', uitleg: 'De auto geeft dit al als standaard-PID. Weghalen maakt een plek vrij.' },
    weigert: { kop: '✗ Werkt niet op deze auto', uitleg: 'Getest en geweigerd, of bij anderen met dit model nooit gelukt.' }
  };
  // Verdeelt in groepen; binnen een groep: waarde, dan wat het vaakst werkt.
  function sensGroepen(lijst, heeft, metWeigert) {
    var g = { banden: [], wielen: [], weergave: [], analyse: [], dubbel: [], weigert: [] };
    var stem = function (b) { return (b.werkt || 0) - (b.werkt_niet || 0) + (b.mijn === 'werkt' ? 5 : 0); };
    (lijst || []).forEach(function (b, i) {
      var s = sensSoort(b, heeft);
      var weg = metWeigert && b.mijn !== 'werkt' && (!!b.mijn || (!b.werkt && b.werkt_niet > 0)), rol = bandVan(b), wiel = rol ? null : wielVan(b);
      g[weg ? 'weigert' : rol ? 'banden' : wiel ? 'wielen' : s.groep].push({ b: b, i: i, s: s, rol: rol, wiel: wiel, laad: rol || wiel ? null : laadVan(b) });
    });
    // Banden op plek: voor-links eerst, spanning vóór temperatuur.
    var plek = function (x) { return BAND_POS.map(function (p) { return p[0]; }).indexOf(x.rol.pos) * 2 + (x.rol.soort === 'temp' ? 1 : 0); };
    g.banden.sort(function (x, y) { return (plek(x) - plek(y)) || (x.i - y.i); });
    var wplek = function (x) { return BAND_POS.map(function (p) { return p[0]; }).indexOf(x.wiel); };
    g.wielen.sort(function (x, y) { return (wplek(x) - wplek(y)) || (x.i - y.i); });
    Object.keys(g).forEach(function (k) {
      if (k === 'banden' || k === 'wielen') return;
      g[k].sort(function (x, y) { return (y.s.waarde - x.s.waarde) || (stem(y.b) - stem(x.b)) || (x.i - y.i); });
    });
    return g;
  }
  // Een groep als kop + items; dubbel en weigert ingeklapt.
  function sensGroepHtml(k, rijen, html, open) {
    if (!rijen.length) return '';
    var G = SENS_GROEP[k], kop = esc(G.kop) + ' (' + rijen.length + ')';
    var binnen = '<div class="gr-klein">' + esc(G.uitleg) + '</div>' + rijen.map(html).join('');
    if (k === 'dubbel' || k === 'weigert') return '<details class="gr-meer gr-sgroep"' + (open ? ' open' : '') + '><summary>' + kop + '</summary>' + binnen + '</details>';
    return '<div class="gr-sgroep"><div class="gr-gk">' + kop + '</div>' + binnen + '</div>';
  }
  function bibStand(b) {
    return (b.werkt ? '✓ werkt bij ' + b.werkt : '') + (b.werkt_niet ? (b.werkt ? ' · ' : '') + '✗ niet bij ' + b.werkt_niet : '') +
      (!b.werkt && !b.werkt_niet ? (b.bron === 'obdb' ? 'uit OBDb, nog door niemand getest' : b.bron === 'online' ? 'online gevonden, nog door niemand getest' : 'nog niet getest') : '') +
      (b.mijn ? ' · jij: ' + (b.mijn === 'werkt' ? 'werkt' : 'werkt niet') : '');
  }
  function tekenBib(v, S, nu, deel) {
    if (S.bib === null) { S.bib = 'laden'; sensBibLaad(v.id); }
    // Het RDW zet het merk in het model ("MAZDA CX-5"): niet twee keer tonen.
    var mdl = String(v.model || '').trim(), mk = String(v.merk || '').trim();
    if (mk && mdl.toLowerCase().indexOf(mk.toLowerCase() + ' ') === 0) mdl = mdl.slice(mk.length).trim();
    var titel = [v.merk, mdl.split(/\s+/)[0]].filter(Boolean).join(' ') || 'dit model';
    var h = '<div class="gr-blok"><div class="gr-bh">📚 Codes voor ' + esc(titel) + '<span class="gr-r">nog niet bij je sensoren</span></div>';
    if (!v.merk || !v.model) return h + '<div class="gr-klein">Vul merk en model in bij het profiel; dan zie je hier wat anderen met dezelfde auto gevonden hebben.</div></div>';
    if (S.bib === 'laden') h += '<div class="gr-klein">⏳ Laden…</div>';
    else if (S.bib && S.bib.fout) h += '<div class="gr-melding rood">' + esc(S.bib.fout) + '</div>';
    else if (S.bib && S.bib.lijst) {
      var nAl = Object.keys(deel.al).length;
      if (!S.bib.lijst.length) h += '<div class="gr-klein">Nog niets voor dit model. Zoek in OBDb, of deel een code die bij jou werkt.</div>';
      else if (!deel.nieuw.length) h += '<div class="gr-klein">Alles uit deze lijst staat bij je sensoren.</div>';
      var bibRij = function (r) {
        var b = r.b, t = S.test['bib:' + b.id], stand = bibStand(b);
        return '<div class="gr-item gr-bib"><b>' + esc(b.naam) + '</b> <small>' + esc(b.eenheid || '') + '</small><br><small>' + sensRegel(b) + '</small>' +
          (r.s.reden ? '<div class="gr-klein gr-soort">' + esc(r.s.reden) + '</div>' : '') +
          '<div class="gr-klein">' + esc(stand) + (b.url ? ' · <a href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer">bron</a>' : '') + '</div>' +
          (t ? '<div class="gr-klein" style="margin-top:4px">' + esc(t) + '</div>' : '') +
          '<div class="gr-knoppen">' + (nu ? '<button class="gr-k klein" onclick="PLGarage._bibTest(\'' + esc(b.id) + '\')">▶ Test</button>' : '') +
          '<button class="gr-k klein" onclick="PLGarage._bibErbij(\'' + esc(b.id) + '\')">➕ Toevoegen</button></div></div>';
      };
      var gb = sensGroepen(deel.nieuw, sensHeeft(S, nu), true);
      h += ['banden', 'wielen', 'weergave', 'analyse', 'dubbel', 'weigert'].map(function (k) { return sensGroepHtml(k, gb[k], bibRij); }).join('');
      if (nAl && deel.nieuw.length) h += '<div class="gr-klein" style="margin-top:4px">' + (nAl === 1 ? '1 code uit deze lijst staat' : nAl + ' codes uit deze lijst staan') + ' bij je sensoren (Mijn sensoren).</div>';
    }
    var bew = bewezen(S);
    h += '<div class="gr-knoppen"><button class="gr-k klein" ' + (S.zoek === 'bezig' ? 'disabled' : '') + ' onclick="PLGarage._bibZoek()">' +
      (S.zoek === 'bezig' ? '⏳ Zoeken…' : '🔎 Zoek codes voor dit model in OBDb') + '</button></div>' +
      (S.zoek && S.zoek !== 'bezig' ? '<div class="gr-klein">' + esc(S.zoek) + '</div>' : '') +
      '<details class="gr-uitleg"><summary>Waar komen deze codes vandaan?</summary><div class="gr-klein">De codes komen uit OBDb, een open database (obdb.community, CC BY-SA 4.0); zoeken kost geen tegoed. Wat gevonden wordt komt in deze lijst, voor iedereen met dit model, met de bron erbij. ' +
      'Een test op je auto telt mee als "werkt" of "werkt niet" — zonder naam, kenteken of VIN, alleen merk en model.</div></details>' +
      (nu ? '' : '<div class="gr-klein">Testen kan als deze auto verbonden is.</div>') + '</div>';
    h += tekenScan(S, bew, nu);
    return h;
  }
  /* Alle sensoren zoeken (22-10-2026): elke kandidaat uit de bibliotheek één
     keer op de auto, alleen een plausibele waarde wordt voorgesteld, in de
     indeling van hieronder. De ronde zelf staat in pidlane-pidzoek.js. */
  /* Boven PLEigen.VEEL eigen sensoren: een waarschuwing, geen weigering
     (31-10-2026). De klant kiest zelf hoeveel; de prijs is verversingstempo. */
  function eigenVeel() { return (window.PLEigen && PLEigen.VEEL) || 20; }
  function eigenVeelMelding(n) {
    return n > eigenVeel() ? '<div class="gr-melding">⚠️ ' + n + ' eigen sensoren — meer dan ' + eigenVeel() + '. Dat mag, maar de pollus vraagt er hoogstens twee per ronde: elke eigen sensor ververst dan trager.</div>' : '';
  }
  /* Hoeveel de zoekronde vooraf aanvinkt: tot aan de waarschuwingsgrens. Meer
     aanvinken kan de klant zelf. */
  function pzVrij(S) { return Math.max(0, eigenVeel() - S.eigen.length); }
  function pzGroepen(S, nu) {
    var pz = S.pz, past = PLPidZoek.kandidaten(pz.res.past.map(function (p) { return p.c; }), S.eigen);
    return sensGroepen(past, sensHeeft(S, nu), false);
  }
  function tekenPidZoek(S, nu) {
    if (!window.PLPidZoek || !window.PLEigen) return '';
    var pz = S.pz || {};
    var h = '<div class="gr-blok gr-pz"><div class="gr-bh">🚀 Alle sensoren zoeken<span class="gr-r">' + (nu ? 'verbonden' : 'niet verbonden') + '</span></div>';
    if (pz.bezig) {
      return h + '<div class="gr-klein">⏳ ' + esc(pz.stap || '') + (pz.totaal ? ' ' + pz.gedaan + ' / ' + pz.totaal + ' getest · ' + pz.n + ' met een plausibele waarde' : '') + '</div>' +
        '<div class="gr-knoppen"><button class="gr-k klein gevaar" onclick="PLGarage._pzStop()">■ Stop</button></div></div>';
    }
    if (!pz.res) {
      h += '<details class="gr-uitleg"><summary>Hoe werkt dit?</summary><div class="gr-klein">Vraagt elke bekende code voor dit model één keer aan de auto (OBDb en wat anderen met dit model deelden), keurt het antwoord op een plausibele waarde, en zet wat klopt in een overzicht. Daar kies je wat je opneemt. Alleen lezen; de meting loopt ertussendoor.</div></details>' +
        (pz.fout ? '<div class="gr-melding rood">' + esc(pz.fout) + '</div>' : '') + (pz.tekst ? '<div class="gr-klein">' + esc(pz.tekst) + '</div>' : '') +
        '<div class="gr-knoppen">' + (nu ? '<button class="gr-k hoofd" onclick="PLGarage._pzStart()">🚀 Zoek alle sensoren</button>'
          : '<span class="gr-klein">Verbind eerst met deze auto.</span>') + '</div>';
      return h + '</div>';
    }
    var r = pz.res, g = pzGroepen(S, nu), kies = pz.kies || {};
    var aantal = ['banden', 'wielen', 'weergave', 'analyse', 'dubbel'].reduce(function (n, k) { return n + g[k].filter(function (x) { return kies[PLPidZoek.sleutel(x.b)]; }).length; }, 0);
    var waardeVan = {}; r.past.forEach(function (p) { waardeVan[PLPidZoek.sleutel(p.c)] = p; });
    h += '<div class="gr-klein">' + r.gedaan + ' van ' + r.totaal + ' codes getest' + (r.gestopt ? ' (gestopt)' : '') + (r.afgebroken ? ' — afgebroken: ' + esc(r.afgebroken) : '') + ': <b>' +
      r.past.length + ' plausibel</b>, ' + r.vreemd.length + ' met een vreemde waarde, ' + r.nee.length + ' weigert de auto' + (r.fout.length ? ', ' + r.fout.length + ' met een busfout' : '') + '.</div>';
    var rij = function (x) {
      var k = PLPidZoek.sleutel(x.b), w = waardeVan[k], b = x.b;
      return '<label class="gr-sens"><input type="checkbox" ' + (kies[k] ? 'checked ' : '') + 'onchange="PLGarage._pzKies(\'' + esc(k) + '\',this.checked)">' +
        '<span><b>' + esc(b.naam) + '</b> <small>' + esc(b.eenheid || '') + '</small><br><small>' + esc(b.code) + (b.ecu ? ' @ ' + esc(b.ecu) : '') +
        (w ? ' · nu ' + esc(String(Math.round(w.waarde * 100) / 100).replace('.', ',') + ' ' + (w.eenheid || '')) : '') + '</small>' +
        (x.s.reden ? '<br><small class="gr-soort">' + esc(x.s.reden) + '</small>' : '') + '</span></label>';
    };
    var lijst = ['banden', 'wielen', 'weergave', 'analyse', 'dubbel'].map(function (k) { return sensGroepHtml(k, g[k], rij, false); }).join('');
    h += lijst || '<div class="gr-klein">Niets nieuws met een plausibele waarde.</div>';
    if (r.vreemd.length) h += '<details class="gr-meer gr-sgroep"><summary>⚠️ Vreemde waarde (' + r.vreemd.length + ')</summary><div class="gr-klein">Antwoordt wel, maar het getal klopt niet — vaak een verkeerde formule. Niet voorgesteld.</div>' +
      r.vreemd.map(function (v) { return '<div class="gr-item"><b>' + esc(v.c.naam) + '</b> <small>' + esc(v.c.code) + '</small><br><small>' + esc(v.reden) + '</small></div>'; }).join('') + '</details>';
    if (lijst) h += '<div class="gr-klein" style="margin-top:6px">' + aantal + ' gekozen</div>' + eigenVeelMelding(S.eigen.length + aantal);
    h += '<div class="gr-knoppen">' + (lijst ? '<button class="gr-k hoofd" ' + (aantal ? '' : 'disabled ') + 'onclick="PLGarage._pzOpnemen()">➕ Neem ' + aantal + ' op in mijn sensoren</button>' : '') +
      (nu ? '<button class="gr-k klein" onclick="PLGarage._pzStart()">↻ Opnieuw zoeken</button>' : '') + '</div>';
    if (pz.tekst) h += '<div class="gr-klein">' + esc(pz.tekst) + '</div>';
    return h + '</div>';
  }
  /* Wat op deze auto bewezen werkt: uit de bibliotheek (een "werkt"-stem)
     en de eigen sensoren die deze sessie een geslaagde test hadden. */
  function bewezen(S) {
    var uit = [], gezien = {};
    var erbij = function (b) { var k = b.code + '@' + (b.ecu || ''); if (!gezien[k]) { gezien[k] = 1; uit.push({ code: b.code, ecu: b.ecu || '', naam: b.naam }); } };
    ((S.bib && S.bib.lijst) || []).forEach(function (b) { if (b.werkt > 0 || b.mijn === 'werkt') erbij(b); });
    S.eigen.forEach(function (e) { if (S.ok[e.code]) erbij(e); });
    return uit;
  }
  /* De buurscan: per blok rond werkende codes elke code één keer vragen. */
  function tekenScan(S, bew, nu) {
    if (!window.PLEigen || !PLEigen.scanBlokken) return '';
    var blokken = PLEigen.scanBlokken(bew), sc = S.scan || {};
    if (!blokken.length && !sc.gevonden) return '';
    var h = '<div class="gr-blok"><div class="gr-bh">📡 Buurscan op de auto<span class="gr-r">rond codes die werken</span></div>' +
      '<details class="gr-uitleg"><summary>Hoe werkt dit?</summary><div class="gr-klein">Rond een werkende code liggen vaak meer (222A05 is voor-links, 222A06–08 de andere banden). De scan vraagt elke code in het blok één keer op — alleen lezen, ongeveer een halve minuut per blok. De meting loopt ertussendoor.</div></details>';
    if (sc.bezig) h += '<div class="gr-klein" style="margin-top:6px">⏳ ' + esc(sc.blok) + ': ' + sc.gedaan + ' / 256 · ' + sc.n + ' antwoorden</div>' +
      '<div class="gr-knoppen"><button class="gr-k klein gevaar" onclick="PLGarage._scanStop()">■ Stop</button></div>';
    else h += '<div class="gr-knoppen">' + blokken.map(function (b, i) {
      return '<button class="gr-k klein" ' + (nu ? '' : 'disabled ') + 'onclick="PLGarage._scan(' + i + ')">Scan ' + esc(b.prefix) + 'xx' + (b.ecu ? ' @ ' + esc(b.ecu) : '') + '</button>'; }).join('') +
      (nu ? '' : '<span class="gr-klein">Scannen kan als deze auto verbonden is.</span>') + '</div>';
    if (sc.fout) h += '<div class="gr-melding rood">' + esc(sc.fout) + '</div>';
    if (sc.gevonden) {
      var al = function (c) { return S.eigen.some(function (e) { return e.code === c; }) || bew.some(function (b) { return b.code === c; }); };
      var nieuw = sc.gevonden.filter(function (g) { return !al(g.code); });
      h += '<div class="gr-klein" style="margin-top:6px">' + esc(sc.blok) + ': ' + sc.gevonden.length + ' codes antwoorden, ' + nieuw.length + ' daarvan nieuw' + (sc.gestopt ? ' (gestopt)' : '') + '.</div>';
      nieuw.slice(0, 60).forEach(function (g) {
        h += '<div class="gr-item gr-bib"><b>' + esc(g.code) + '</b>' + (g.ecu ? ' <small>@ ' + esc(g.ecu) + '</small>' : '') +
          '<br><small>' + g.bytes.length + ' byte(s): ' + esc(g.bytes.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16).toUpperCase(); }).join(' ')) + ' — betekenis onbekend</small>' +
          '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._scanErbij(\'' + esc(g.code) + '\')">➕ In het formulier</button></div></div>';
      });
      if (nieuw.length) h += '<div class="gr-klein">Tip: kijk wat er verandert als je iets doet (gas geven, stuur draaien, een deur open). Geef hem daarna in het formulier een naam en een formule.</div>';
    }
    return h + '</div>';
  }
  async function sensBibLaad(vid) {
    var S = _st.sens;
    try {
      var d = await api('pidbib_lijst', { voertuig_id: vid }); if (_st.sens === S) S.bib = { lijst: d.lijst || [] };
      // Nog niets uit OBDb voor dit model: vanzelf ophalen, en daarna de lijst opnieuw.
      var r = await obdbVanzelf(voertuig(vid), d.lijst || []);
      if (r && r.erbij && _st.sens === S) { S.zoek = r.tekst; d = await api('pidbib_lijst', { voertuig_id: vid }); S.bib = { lijst: d.lijst || [] }; }
    }
    catch (x) { if (_st.sens === S) S.bib = { fout: 'Bibliotheek niet te laden: ' + x.message }; }
    if (_st.sens === S) teken();
  }
  /* Wat een code zonder eenheid meeneemt (besluit d, #670): het OBDb-bereik
     als schaal van de meter, en bij een stand zijn lijst. Voor Grondig én de
     bibliotheek, zodat een stand niet langs één weg als kaal getal binnenkomt. */
  function bibExtra(b) {
    var x = {};
    if (!b || b.eenheid) return x;
    if (Number.isFinite(b.min) && Number.isFinite(b.max) && b.max > b.min) { x.min = b.min; x.max = b.max; }
    if (b.standen && typeof b.standen === 'object') x.standen = b.standen;
    return x;
  }
  function bibItem(id) { var S = _st.sens; return S && S.bib && S.bib.lijst ? S.bib.lijst.find(function (b) { return b.id === id; }) : null; }

  // De literprijs uit het profiel, anders de standaardprijs van PLBerekend.
  function literprijs(v) {
    if (v && Number(v.brandstofprijs) > 0) return { prijs: Number(v.brandstofprijs), standaard: false };
    try {
      var t = window.PLBerekend && PLBerekend.PRIJS_STANDAARD;
      var b = (v && v.brandstof) || 'benzine';
      if (t && t[b]) return { prijs: t[b], standaard: true };
    } catch (e) { console.warn('PLGarage: standaardprijs', e); }
    return { prijs: null, standaard: true };
  }

  function tekenVersnellingen(v) {
    var m = v.gear_model || null;
    var gears = (m && Array.isArray(m.gears)) ? m.gears : [];
    var koppel = versnellingsVoertuig();
    var nu = koppel && koppel.id === v.id;
    var st = null;
    try { if (nu && window.PLGear) st = PLGear.status(); } catch (e) { console.warn('PLGarage: status versnellingsindicator', e); }
    var geleerd = st ? st.versnellingen.length : gears.length;
    var metingen = st ? st.metingen : (m && m.totaal) || 0;
    var n = v.versnellingen;
    var h = '<div class="gr-blok"><div class="gr-bh">⚙️ Versnellingen<span class="gr-r">' + (v.transmissie ? esc(v.transmissie) : 'transmissie onbekend') + '</span></div><div class="gr-rij">' +
      '<div>Aantal (profiel)</div><div><b>' + (n ? n : '—') + '</b></div>' +
      '<div>Geleerd</div><div><b>' + geleerd + (n ? ' van ' + n : '') + '</b></div>' +
      '<div>Metingen</div><div><b>' + metingen.toLocaleString('nl') + '</b></div>' +
      '<div>Correcties</div><div><b>' + ((st ? st.ankers : (m && m.ankers ? m.ankers.length : 0)) || 0) + '</b></div></div>' +
      '<div class="gr-klein" style="margin-top:6px">' + (nu ? 'De indicator leert nu voor dit voertuig en bewaart het hier, ook voor een ander toestel.'
        : 'Leert zodra je met dit voertuig verbonden rijdt. Wat hij leert blijft bij dit voertuig bewaard.') +
      (!n || !v.transmissie ? ' Vul bij Profiel in of het een handbak of automaat is en hoeveel versnellingen hij heeft.' : '') + '</div>' +
      tekenRijstijl(nu, m) +
      '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._versnelling()">⚙️ Versnellingsindicator</button>' +
      (!n || !v.transmissie ? '<button class="gr-k klein" onclick="PLGarage._bewerk(\'' + esc(v.id) + '\')">✏️ Handbak/automaat invullen</button>' : '') +
      (nu ? '<button class="gr-k klein" onclick="PLGarage._versnellingUitRitten(\'' + esc(v.id) + '\')">↻ Opnieuw opbouwen uit ritten</button>' : '') +
      ((m || nu) ? '<button class="gr-k klein gevaar" onclick="PLGarage._versnellingWis(\'' + esc(v.id) + '\')">Opnieuw laten leren</button>' : '') + '</div></div>';
    return h;
  }

  // Tijd per versnelling en het rijstijladvies van PLGear (live als dit
  // voertuig gekoppeld is, anders uit het bewaarde model).
  function tekenRijstijl(nu, m) {
    var rs = null;
    try {
      if (window.PLGear) rs = nu ? PLGear.rijstijl() : (m && m.tijd ? PLGear._rijstijl(m.tijd, 'benzine') : null);
    } catch (e) { console.warn('PLGarage: rijstijl', e); }
    if (!rs || !rs.verdeling.length) return '';
    return '<div class="gr-klein" style="margin-top:8px">Tijd per versnelling (' + Math.round(rs.totaalS / 60) + ' min): ' +
      rs.verdeling.map(function (x) { return x.k + 'e ' + x.pct + '%'; }).join(' · ') + '</div>' +
      rs.advies.map(function (a) { return '<div class="gr-klein" style="margin-top:4px">💡 ' + esc(a) + '</div>'; }).join('');
  }

  // De labels om uit te kiezen: eerst wat de klant zelf al gebruikte, dan de vaste voorstellen.
  function labelKeuzes(rs) {
    return labelSom(rs).map(function (x) { return x.label; }).filter(function (l) { return LABEL_VOORSTEL.indexOf(l) < 0; }).concat(LABEL_VOORSTEL);
  }

  function tekenLabelInvoer(r, rs) {
    var voorstel = r.label ? null : labelSuggestie(r, rs);
    return '<div class="gr-labin"><label class="gr-veld">Label voor deze rit<input id="grLabel" maxlength="40" value="' + esc(r.label || voorstel || '') + '" placeholder="bijv. Woon-werk"></label>' +
      (voorstel ? '<div class="gr-klein">💡 Voorstel: <b>' + esc(voorstel) + '</b> — eerdere ritten op dit tijdstip met deze afstand hadden dit label.</div>' : '') +
      '<div class="gr-labels">' + labelKeuzes(rs).map(function (l) {
        return '<button class="gr-lab" onclick="document.getElementById(\'grLabel\').value=' + esc(JSON.stringify(l)) + '">' + esc(l) + '</button>';
      }).join('') + '</div>' +
      '<div class="gr-knoppen"><button class="gr-k klein hoofd" onclick="PLGarage._labelBewaar(\'' + esc(r.id) + '\')">Bewaren</button>' +
      (r.label ? '<button class="gr-k klein gevaar" onclick="PLGarage._labelBewaar(\'' + esc(r.id) + '\',true)">Label weghalen</button>' : '') +
      '<button class="gr-k klein" onclick="PLGarage._labelOpen(null)">Annuleren</button></div></div>';
  }

  // Het kaartje op het startscherm, boven de deuren.
  function tekenKaart() {
    var el = document.getElementById('plGarageKaart');
    if (!el) return;
    if (!magPlatform()) { el.innerHTML = ''; return; }
    zorgCss();
    var st = _st.stand, v = actief();
    var t, d, kleur = null;
    if (!st || !st.akkoord) { t = '🚗 Mijn voertuigen'; d = 'Bewaar je auto’s, rapporten en ritten in je account.'; }
    else if (!v) { t = '🚗 Mijn voertuigen'; d = 'Voeg je eerste voertuig toe.'; }
    else { var s = status(v); kleur = s.kleur; t = v.naam || [v.merk, v.model].filter(Boolean).join(' ') || 'Mijn voertuig'; d = s.punten.length ? s.punten[0].tekst : 'Niets bekend dat aandacht vraagt'; }
    el.innerHTML = '<div class="gk" onclick="PLGarage.open(' + (v ? '\'' + esc(v.id) + '\'' : '') + ')">' +
      (kleur ? '<span class="gr-dot ' + kleur + '" style="width:12px;height:12px;border-radius:50%;flex:0 0 12px"></span>' : '') +
      fotoHtml(v, 'gk-foto') + '<div><div class="gk-t">' + esc(t) + '</div><div class="gk-d">' + esc(d) + '</div></div><span class="gk-pijl">→</span></div>';
    welkomFoto();
  }

  // ── Foto per kenteken (26-10-2026) ─────────────────────────────────
  // Alleen op dit toestel (localStorage, sleutel per kenteken), nooit naar de
  // server: een foto plus kenteken is meer dan het platform nodig heeft.
  var FOTO_SLEUTEL = 'pl_autofoto_';
  var FOTO_STANDAARD = [{ merk: /mazda/i, model: /cx-?5/i, src: 'auto/mazda-cx-5-wit.webp', naam: 'witte Mazda CX-5' }];
  function fotoKenteken(k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function foto(kenteken) {
    var k = fotoKenteken(kenteken);
    if (k.length < 4) return null;
    try { return localStorage.getItem(FOTO_SLEUTEL + k) || null; }
    catch (e) { console.warn('PLGarage: autofoto onleesbaar', e); return null; }
  }
  function fotoZet(kenteken, src) {
    var k = fotoKenteken(kenteken);
    if (k.length < 4) return false;
    try { if (src) localStorage.setItem(FOTO_SLEUTEL + k, src); else localStorage.removeItem(FOTO_SLEUTEL + k); }
    catch (e) { console.warn('PLGarage: autofoto niet bewaard', e); melding('⚠️ De foto kon niet bewaard worden — te weinig ruimte op dit toestel'); return false; }
    welkomFoto();
    return true;
  }
  function fotoAllesWeg() {
    try { Object.keys(localStorage).filter(function (k) { return k.indexOf(FOTO_SLEUTEL) === 0; }).forEach(function (k) { localStorage.removeItem(k); }); }
    catch (e) { console.warn('PLGarage: autofoto\'s niet gewist', e); }
    welkomFoto();
  }
  function fotoStandaard(v) {
    return FOTO_STANDAARD.filter(function (f) { return f.merk.test(v.merk || '') && f.model.test(v.model || ''); })[0] || null;
  }
  // Eigen foto bij het kenteken, anders de standaardfoto van merk en model.
  function fotoVoor(v) {
    if (!v) return null;
    var std = fotoStandaard(v);
    return foto(v.kenteken) || (std ? std.src : null);
  }
  function fotoHtml(v, klas) {
    var s = fotoVoor(v);
    return s ? '<img class="' + klas + '" src="' + esc(s) + '" alt="">' : '';
  }
  function fotoBlok(v) {
    if (!v || !v.id || !v.kenteken) return '';
    var std = fotoStandaard(v), id = esc(v.id), heeft = !!foto(v.kenteken);
    return '<div class="gr-blok"><div class="gr-bh">Foto</div>' +
      (fotoVoor(v) ? fotoHtml(v, 'gr-foto groot') : '<div class="gr-klein">Nog geen foto bij dit kenteken.</div>') +
      '<div class="gr-klein">' + (heeft ? 'Eigen foto bij dit kenteken, alleen op dit toestel.' : std ? 'Standaardfoto van de ' + esc(std.naam) + '. Kies een eigen foto voor dit kenteken.' : 'Hoort bij het kenteken en blijft op dit toestel.') + '</div>' +
      '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._fotoKies(\'' + id + '\')">📷 Kies foto</button>' +
      (std && foto(v.kenteken) !== std.src ? '<button class="gr-k klein" onclick="PLGarage._fotoStandaard(\'' + id + '\')">Gebruik ' + esc(std.naam) + '</button>' : '') +
      (heeft ? '<button class="gr-k klein" onclick="PLGarage._fotoWeg(\'' + id + '\')">Verwijder foto</button>' : '') + '</div></div>';
  }
  // Verkleind tot hoogstens 560 px, zodat localStorage het houdt.
  function fotoVerklein(bestand) {
    return new Promise(function (ok, nee) {
      var r = new FileReader();
      r.onerror = function () { nee(new Error('foto onleesbaar')); };
      r.onload = function () {
        var img = new Image();
        img.onerror = function () { nee(new Error('geen afbeelding')); };
        img.onload = function () {
          var f = Math.min(1, 560 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var u = c.toDataURL('image/webp', 0.82);
          ok(u.indexOf('data:image/webp') === 0 ? u : c.toDataURL('image/jpeg', 0.82));
        };
        img.src = r.result;
      };
      r.readAsDataURL(bestand);
    });
  }
  function fotoKies(id) {
    var v = voertuig(id);
    if (!v || !v.kenteken) return;
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      if (!inp.files || !inp.files[0]) return;
      fotoVerklein(inp.files[0]).then(function (u) { if (fotoZet(v.kenteken, u)) teken(); })
        .catch(function (e) { console.warn('PLGarage: foto kiezen', e); melding('⚠️ ' + e.message); });
    };
    inp.click();
  }
  // De foto op het startscherm: van het actieve voertuig, anders van het
  // kenteken uit de verbindingsstap (pl_kenteken).
  // Zonder voertuig in het platform: de auto die showWelcome() herkende.
  var _welkomAuto = null;
  function welkomFoto(herkend) {
    if (herkend && herkend.merk) _welkomAuto = { merk: herkend.merk, model: herkend.model };
    var img = document.getElementById('welcomeAuto');
    if (!img) return;
    var v = magPlatform() ? actief() : null, s = fotoVoor(v);
    if (!s) {
      var k = '';
      k = kentVerbinding();
      s = foto(k) || (_welkomAuto && fotoStandaard(_welkomAuto) ? fotoStandaard(_welkomAuto).src : null);
    }
    if (s) { img.src = s; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }
  }

  // ── handelingen vanuit het venster ─────────────────────────────────
  async function doe(werk, klaarTekst) {
    try { await werk(); if (klaarTekst) melding(klaarTekst); }
    catch (e) { melding('⚠️ ' + e.message); console.warn('PLGarage', e); }
    finally { await ververs(); }
  }

  function formWaarden() {
    var velden = ['naam', 'kenteken', 'merk', 'model', 'bouwjaar', 'motor', 'brandstof', 'turbo', 'transmissie', 'versnellingen', 'rijprofiel', 'verbruik_opgegeven', 'kmstand', 'tankinhoud', 'brandstofprijs', 'apk_tot', 'onderhoud_datum', 'onderhoud_km', 'onderhoud_laatst', 'distributie', 'notities', 'cilinderinhoud', 'vermogen_kw', 'vin_pseudo', 'tanken', 'onderhoud', 'score', 'onderhoud_interval_km', 'onderhoud_interval_mnd'];
    var uit = {};
    velden.forEach(function (k) { var el = document.getElementById('grf_' + k); if (el) uit[k] = el.value === '' ? null : el.value; });
    return uit;
  }

  async function rdw() {
    var el = document.getElementById('grf_kenteken'), st = document.getElementById('grfRdw');
    var k = String(el && el.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (k.length < 4) { if (st) st.textContent = 'Vul eerst een kenteken in.'; return; }
    if (st) st.textContent = '⏳ RDW…';
    try {
      var q = function (res) { return plFetch('/proxy?url=' + encodeURIComponent('https://opendata.rdw.nl/resource/' + res + '.json?kenteken=' + k)).then(function (r) { if (!r.ok) throw new Error(PLDienst.rdwTekst(r.status)); return r.json(); }); };
      var rij = (await q('m9d7-ebf2'))[0];
      if (!rij) { if (st) st.textContent = 'Dit kenteken staat niet bij het RDW.'; return; }
      var bs = [];
      try { bs = await q('8ys7-d773'); } catch (e) { console.warn('PLGarage: RDW brandstof', e); }
      var p = rdwNaarProfiel(rij, bs);
      Object.keys(p).forEach(function (key) {
        var f = document.getElementById('grf_' + key);
        if (f) f.value = p[key];
        else if (key === 'cilinderinhoud' || key === 'vermogen_kw') {
          var hid = document.createElement('input'); hid.type = 'hidden'; hid.id = 'grf_' + key; hid.value = p[key];
          el.parentNode.appendChild(hid);
        }
      });
      if (st) st.textContent = '✓ Ingevuld vanuit het RDW: ' + [p.merk, p.model, p.bouwjaar].filter(Boolean).join(' ');
    } catch (e) { if (st) st.textContent = e.message; console.warn('PLGarage.rdw', e); }
  }

  /* Een beurt uit het formulier in het tabblad Conditie. `basis`: het eerste
     formulier, dat ook het interval meegeeft. */
  async function condBewaar(basis) {
    var v = voertuig(_st.vid), cd = conditieModule(); if (!v || !cd) return;
    var w = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
    var wat = Array.prototype.slice.call(document.querySelectorAll('input[name="cdWat"]:checked')).map(function (el) { return el.value; });
    var werk = Array.prototype.slice.call(document.querySelectorAll('input[name="cdWerk"]:checked')).map(function (el) { return el.value; });
    var r = cd.beurt({ datum: w('cd_datum'), km: w('cd_km'), wat: wat, werk: werk, notitie: w('cd_notitie') });
    if (r.fout) { _st.condFout = r.fout; teken(); return; }
    var zet = { id: v.id, onderhoud_log: cd.logMet(v.onderhoud_log, r.beurt) };
    if (basis) { zet.onderhoud_interval_km = w('cd_ikm') || null; zet.onderhoud_interval_mnd = w('cd_imnd') || null; }
    try {
      await api('voertuig_opslaan', { voertuig: zet });
      _st.condForm = false; _st.condFout = null;
      melding(basis ? '📊 Conditiescore gestart' : '🔧 Beurt bewaard');
    } catch (e) { _st.condFout = e.message; console.warn('PLGarage: beurt bewaren', e); }
    await ververs();
  }

  /* Het onderhoudsinterval zetten, zonder formulier (#490: het olie-interval
     uit het onderhoudsschema van PLSchema). Dezelfde velden als condBewaar(). */
  /* Een mild hybride die vóór 07-11-2026 als 'hybride' is opgeslagen (toen
     maakte rdwNaarProfiel van elke Benzine + Elektriciteit een hybride). Het
     RDW zegt nu preciezer dat hij niet elektrisch rijdt (aandrijfUitRdw).
     Alleen 'hybride' wordt bijgewerkt: koos de klant iets anders, dan blijft
     dat staan. Puur: het voertuig en de RDW-uitkomst → nieuwe brandstof of null. */
  function mildBesluit(v, ad) {
    if (!v || !ad || ad.vorm !== 'mild' || v.brandstof !== 'hybride') return null;
    return (ad.brandstof === 'benzine' || ad.brandstof === 'diesel') ? ad.brandstof : null;
  }
  async function zetInterval(id, km, mnd) {
    if (!voertuig(id)) throw new Error('dit voertuig staat niet in Mijn voertuigen');
    await api('voertuig_opslaan', { voertuig: { id: id, onderhoud_interval_km: km || null, onderhoud_interval_mnd: mnd || null } });
    await ververs();
  }

  /* ── Voor de setup-wizard (PLInrichten, 04-11-2026) ─────────────
     Wat de wizard uit Mijn voertuigen nodig heeft, zonder de formulieren
     na te bouwen: welke auto aan de adapter hangt, velden bewaren (nieuw
     voertuig of bestaand), een tankbeurt als nulpunt en een foto. Zonder
     chassisnummer geldt het actieve voertuig alleen als het kenteken van de
     verbinding erbij hoort: anders zou de wizard een andere auto inrichten. */
  async function inrichtVoertuig() {
    if (isDemo() || !magPlatform()) return { soort: 'geen' };
    if (!_st.stand) await ververs();
    if (!(_st.stand && _st.stand.akkoord)) return { soort: 'akkoord' };
    try { await herkenAuto(); } catch (e) { console.warn('PLGarage: auto herkennen voor de wizard', e); }
    if (_st.onbekend) return { soort: 'nieuw', profiel: _st.onbekend.profiel || {} };
    var gek = voertuig(_st.gekoppeld);
    if (gek) return { soort: 'voertuig', v: gek };
    var ken = fotoKenteken(kentVerbinding());
    var a = actief();
    if (a && ken && fotoKenteken(a.kenteken) === ken) return { soort: 'voertuig', v: a };
    return { soort: 'nieuw', profiel: {} };
  }
  async function inrichtBewaar(velden) {
    var r = await inrichtVoertuig();
    if (r.soort === 'geen' || r.soort === 'akkoord') throw new Error('Mijn voertuigen staat niet aan');
    var w = Object.assign({}, velden || {});
    if (r.soort === 'voertuig') w.id = r.v.id;
    else {
      var max = (_st.stand && _st.stand.maxActief) || 3;
      if (voertuigen(true).length >= max) throw new Error('Je hebt al ' + max + ' actieve voertuigen — archiveer er eerst een in Mijn voertuigen');
      w = Object.assign({}, r.profiel, w);
      if (_st.onbekend && _st.onbekend.pseudo) w.vin_pseudo = _st.onbekend.pseudo;
    }
    var d = await api('voertuig_opslaan', { voertuig: w });
    if (d.kentekenOpgeslagen === false && w.kenteken) melding('Het kenteken kon niet versleuteld bewaard worden en is niet opgeslagen');
    if (!w.id) { _st.onbekend = null; zetActief(d.voertuig.id); _st.gekoppeld = d.voertuig.id; }
    delete _st.cache[d.voertuig.id];
    await ververs();
    var nv = voertuig(d.voertuig.id) || d.voertuig;
    // Kwam er een kenteken mee, dan nu het RDW erbij (apk, motor, vermogen…),
    // niet pas bij de dagelijkse ronde: anders staat de auto na het inleren
    // half leeg terwijl de voertuigkaart al vol is (18-11-2026).
    if (w.kenteken && await rdwNaOpslaan(nv)) nv = voertuig(nv.id) || nv;
    return nv;
  }
  async function inrichtTank(vid, tank) {
    if (!voertuig(vid)) throw new Error('dit voertuig staat niet in Mijn voertuigen');
    var d = await api('tank_opslaan', { voertuig_id: vid, tank: tank });
    delete cacheVan(vid).tanken;
    return d;
  }
  function fotoKiesVoor(kenteken) {
    return new Promise(function (klaar) {
      if (fotoKenteken(kenteken).length < 4) { klaar(false); return; }
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = function () {
        if (!inp.files || !inp.files[0]) { klaar(false); return; }
        fotoVerklein(inp.files[0]).then(function (u) { klaar(fotoZet(kenteken, u)); })
          .catch(function (e) { console.warn('PLGarage: foto kiezen', e); melding('⚠️ ' + e.message); klaar(false); });
      };
      inp.click();
    });
  }

  async function bewaarFormulier() {
    var w = formWaarden();
    var fout = document.getElementById('grfFout');
    if (_st.vid) w.id = _st.vid;
    try {
      var d = await api('voertuig_opslaan', { voertuig: w });
      if (d.kentekenOpgeslagen === false && w.kenteken) melding('Het kenteken kon niet versleuteld bewaard worden en is niet opgeslagen');
      if (!_st.vid) { zetActief(d.voertuig.id); if (_st.onbekend && _st.voorinvul && _st.voorinvul.vin_pseudo) { _st.onbekend = null; } }
      delete _st.cache[d.voertuig.id];
      _st.voorinvul = null;
      _st.view = 'voertuig'; _st.vid = d.voertuig.id; _st.tab = 'overzicht';
      await ververs();
    } catch (e) {
      if (fout) fout.innerHTML = '<div class="gr-melding rood">' + esc(e.message) + '</div>';
    }
  }

  window.PLGarage = {
    open: open,
    maat: maat,
    openSensoren: openSensoren,
    sluit: sluit,
    ververs: ververs,
    rapport: rapport,
    foutcodes: foutcodes,
    waakBevinding: waakBevinding,
    waakKlaar: waakKlaar,
    eerderBlok: eerderBlok,
    eerderAantal: eerderAantal,
    dossier: dossier,
    dossierLees: dossierLees,
    dossierBewaar: dossierBewaar,
    actief: actief,
    // De tankbeurten van een voertuig, voor PLZonderUit (verbruik zonder adapter).
    tanken: async function (vid) { await laad(vid, 'tanken'); return cacheVan(vid).tanken || []; },
    // De status van één voertuig (APK, open punten, accu …) voor het startscherm (PLThuis).
    status: function (v) { return status(v); },
    foto: foto,
    welkomFoto: welkomFoto,
    _fotoKies: fotoKies,
    _fotoStandaard: function (id) { var v = voertuig(id), f = v && fotoStandaard(v); if (f && fotoZet(v.kenteken, f.src)) teken(); },
    _fotoWeg: function (id) { var v = voertuig(id); if (v && fotoZet(v.kenteken, null)) teken(); },
    zetInterval: zetInterval,
    inrichtVoertuig: inrichtVoertuig,
    inrichtBewaar: inrichtBewaar,
    inrichtTank: inrichtTank,
    fotoKiesVoor: fotoKiesVoor,
    akkoordNu: function () { return !!(_st.stand && _st.stand.akkoord); },
    gekoppeld: function () { return versnellingsVoertuig(); },
    selectieOordeel: selectieOordeel,
    staat: function () { return _st; },
    /* Het winterprofiel (#556, pidlane-winter.js) van het actieve voertuig
       bewaren: alleen de velden die meekomen, de rest blijft staan. */
    winterBewaar: async function (velden) {
      var v = actief();
      if (!v) throw new Error('geen actief voertuig');
      var d = await api('voertuig_opslaan', { voertuig: Object.assign({}, velden, { id: v.id }) });
      var l = (_st.stand && _st.stand.voertuigen) || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === d.voertuig.id) l[i] = d.voertuig;
      tekenKaart();
      return d.voertuig;
    },
    /* De ritten van een voertuig zoals ze al opgehaald zijn, of null. Haalt
       ze op de achtergrond op als ze er nog niet zijn; geen busverkeer. */
    rittenVan: function (vid) {
      if (!vid || !magPlatform()) return null;
      var c = cacheVan(vid);
      if (c.ritten) return c.ritten;
      if (c.condRitten) return c.condRitten;
      if (!c.rittenFout) laad(vid, 'ritten');
      return null;
    },
    /* Voor "Rit beëindigen" (pidlane-afsluiten.js): de lopende rit zoals hij
       nu zou worden vastgelegd, zonder hem af te sluiten. null = geen rit. */
    ritNu: function () {
      var r = _st.rit;
      if (!r || !magPlatform()) return null;
      var c = cacheVan(r.vid);
      if (!c.ritten) laad(r.vid, 'ritten');   // voor het labelvoorstel; komt er later bij
      var rs = c.ritten || [];
      var sam = ritKlaar(r), v = voertuig(r.vid), nu = Date.now();
      return {
        stand: ritStand(r, nu, isVerbonden()), sam: sam, voertuig: v ? (v.naam || v.merk || '') : '',
        stilMin: Math.floor((nu - (r.tBeweeg || nu)) / 60000), pauzeMin: Math.round(CFG.ritPauzeMs / 60000),
        voorstel: sam ? labelSuggestie({ id: null, start: r.start, km: sam.km }, rs) : null, labels: labelKeuzes(rs)
      };
    },
    ritBeeindig: function (label) { return ritAf('handmatig', label); },
    ritVerslag: function () { return (_st.ritVerslag || []).slice(); },
    // Voor test-garage.js: de tik en het herstel bij de start, met de echte staat.
    /* De lopende rit in het kort, voor het vak linksonder van Slim visueel
       (08-10-2026): kilometers en minuten tot nu. null zonder rit. */
    ritKort: function () {
      var r = _st.rit;
      if (!r || typeof r.km !== 'number') return null;
      return { km: rond(r.km, 1), min: Math.max(0, Math.round(((r.tLaatst || r.t0) - r.t0) / 60000)) };
    },
    _ritTikNu: function () { return ritTikNu(); },
    _ritHerstel: function () { return ritHerstel(); },
    tekenKaart: tekenKaart,
    _nuNiet: function () { nuNiet(); },
    _lus: function () { lus(); },
    _akkoord: function () { doe(function () { return api('akkoord', { versie: _st.stand && _st.stand.akkoordVersie }); }, 'Mijn voertuigen staat aan'); },
    /* De PID-bibliotheek van een voertuig (standaard het actieve), met OBDb
       erbij als hij nog leeg is. Voor PLAccu, dat tijdens de accutest de
       laadsensoren tijdelijk aanzet (26-10-2026). Alleen lezen. */
    bibLijst: async function (vid) {
      var v = voertuig(vid) || actief(); if (!v || !v.id) return [];
      var d = await api('pidbib_lijst', { voertuig_id: v.id }), l = (d && d.lijst) || [];
      if (!l.length && v.merk && v.model) { await obdbBinnenhalen(v.id, v); d = await api('pidbib_lijst', { voertuig_id: v.id }); l = (d && d.lijst) || []; }
      return l;
    },
    _open: function (id) { _st.view = 'voertuig'; _st.vid = id; _st.tab = 'overzicht'; teken(); },
    _rdwOpnieuw: function () { var c = cacheVan(_st.vid); c.rdwFout = null; c.rdw = null; teken(); },
    _tab: function (t) { _st.tab = t; _st.rrForm = null; _st.labelRit = null; _st.tankForm = null; _st.condForm = false; _st.condFout = null; _st.kiesModus = false; _st.kies = {}; // Sensoren opnieuw openen = verse stand uit het voertuig en de bibliotheek,
      // behalve als er nog iets onbewaards staat.
      if (t !== 'sensoren' || !(_st.sens && _st.sens.gewijzigd)) _st.sens = null; teken(); },
    _recZoek: async function () {
      var v = voertuig(_st.vid), rs = _st.rec;
      if (!v || !rs || rs.bezig) return;
      var w = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
      rs.idents = w('grRecIdents'); rs.vraag = w('grRecVraag'); rs.bezig = true; rs.fout = ''; teken();
      try {
        var u = await PLModuleCmd.zoekAi(v, rs.idents, rs.vraag);
        if (u.ok) { rs.ai = u.recepten; rs.weg = u.weg; } else rs.fout = u.fout;
      } catch (e) { console.warn('PLGarage: receptzoektocht mislukt', e); rs.fout = 'Zoeken mislukt: ' + ((e && e.message) || e); }
      rs.bezig = false; teken();
    },
    _recBewaar: function (i) {
      var rs = _st.rec, r = rs && rs.ai && rs.ai[i];
      if (!r) return;
      var u = PLModuleCmd.bewaarRecept(r);
      if (u.ok) rs.ai.splice(i, 1); else rs.fout = 'Niet bewaard: ' + u.fout;
      teken();
    },
    _terug: function () { _st.view = _st.view === 'formulier' && _st.vid ? 'voertuig' : 'lijst'; if (_st.view === 'lijst') _st.vid = null; teken(); },
    _terugNaar: function (t) { _st.view = 'voertuig'; _st.tab = t; teken(); },
    _actief: function (id) { zetActief(id); melding('Actief voertuig gewijzigd'); teken(); },
    _nieuw: function (vanVerbinding) {
      _st.view = 'formulier'; _st.vid = null;
      var ken = kentVerbinding();
      _st.voorinvul = voorinvulNieuw(vanVerbinding ? _st.onbekend : null, ken, voertuigen(true));
      teken();
      // Kenteken bekend maar de rest niet: meteen bij het RDW ophalen.
      if (_st.voorinvul.kenteken && !_st.voorinvul.merk) rdw();
    },
    _bewerk: function (id) { _st.view = 'formulier'; _st.vid = id; teken(); },
    _bewaar: bewaarFormulier,
    _rdw: rdw,
    _koppel: function (id) {
      var ps = _st.onbekend && _st.onbekend.pseudo;
      if (!ps) return;
      doe(async function () { await api('voertuig_opslaan', { voertuig: { id: id, vin_pseudo: ps } }); _st.onbekend = null; zetActief(id); }, 'Gekoppeld aan de verbonden auto');
    },
    _archiveer: function (id) {
      if (!confirm('Dit voertuig archiveren? De rapporten en ritten blijven bewaard en het telt niet meer mee voor je drie.')) return;
      doe(function () { return api('voertuig_archiveer', { id: id }); }, 'Gearchiveerd').then(function () { _st.view = 'lijst'; _st.vid = null; teken(); });
    },
    _herstel: function (id) { doe(function () { return api('voertuig_herstel', { id: id }); }, 'Teruggezet'); },
    _verwijder: function (id) {
      if (!confirm('Dit voertuig definitief verwijderen, met al zijn rapporten, ritten en open punten? Dit kan niet ongedaan gemaakt worden.')) return;
      doe(function () { return api('voertuig_verwijder', { id: id }); }, 'Verwijderd');
    },
    _allesWissen: function () {
      if (!confirm('Alle voertuigen, rapporten, ritten en open punten uit je account wissen? Je account en tokens blijven bestaan.')) return;
      doe(async function () { await api('alles_wissen'); schrijf(OPSLAG.actief, null); _st.actiefId = null; _st.cache = {}; _st.meekijk = undefined; _st.experts = undefined; fotoAllesWeg(); }, 'Alles gewist');
    },
    _meekijkAan: function () {
      doe(async function () { _st.meekijk = (await api('meekijk_aan')).meekijk || null; }, 'Meekijkcode gemaakt — geef hem aan PidLane');
    },
    _expertKoppel: function () {
      var c = document.getElementById('grExpertCode'), a = document.getElementById('grExpertAkkoord');
      if (!a || !a.checked) { alert('Vink eerst aan dat je akkoord bent met de vaste toegang voor deze expert.'); return; }
      var x = _st.experts || {};
      doe(async function () { expertsGewijzigd(await api('expert_koppel', { koppelcode: c ? c.value : '', akkoord: x.versie })); }, 'Gekoppeld — deze expert heeft volledige toegang als je deelt');
    },
    _expertUit: function (id) {
      if (!confirm('De koppeling intrekken? Deze expert heeft daarna alleen nog de toegang die je per keer geeft.')) return;
      doe(async function () { expertsGewijzigd(await api('expert_ontkoppel', { id: id })); }, 'Koppeling ingetrokken');
    },
    _meekijkUit: function () {
      if (!confirm('Meekijkcode intrekken? PidLane kan daarna niet meer bij je voertuigen.')) return;
      doe(async function () { await api('meekijk_uit'); _st.meekijk = null; }, 'Meekijkcode ingetrokken');
    },
    _issue: function (sleutel, actie) {
      var vid = _st.vid;
      doe(async function () { await api('issues_bijwerken', { voertuig_id: vid, ops: [{ sleutel: sleutel, actie: actie }] }); delete cacheVan(vid).issues; });
    },
    _rapport: async function (id) {
      _st.view = 'rapport'; _st.rapport = null; teken();
      try { _st.rapport = (await api('rapport', { id: id })).rapport; }
      catch (e) { melding('⚠️ ' + e.message); _st.view = 'voertuig'; }
      teken();
    },
    _rapportBewaar: function () {
      var r = _st.rapport; if (!r) return;
      try { if (typeof plOpslaan === 'function') plOpslaan((typeof plBestandsnaam === 'function') ? plBestandsnaam('rapport', '', Date.parse(r.aangemaakt) || undefined) : 'rapport-' + String(r.aangemaakt).slice(0, 10), r.tekst, { titel: r.titel || 'Rapport' }); }
      catch (e) { console.warn('PLGarage: opslaan', e); }
    },
    _rapportWegId: function (id) {
      if (!id || !confirm('Dit rapport wissen? Dat kan niet ongedaan gemaakt worden.')) return;
      var vid = _st.vid;
      doe(function () { return api('rapport_verwijder', { id: id }); }, 'Rapport gewist').then(function () { delete cacheVan(vid).rapporten; teken(); });
    },
    _sensKies: function (pid, aan) {
      var S = _st.sens; if (!S) return;
      sensNieuw();
      var i = S.sel.indexOf(pid);
      if (aan && i < 0) S.sel.push(pid); else if (!aan && i >= 0) S.sel.splice(i, 1);
      S.gewijzigd = true; teken();
    },
    _sensErbij: function () {
      var S = _st.sens; if (!S) return;
      var e = sensNieuw();
      var r = window.PLEigen ? PLEigen.controleer(e) : { ok: false, fout: 'module ontbreekt' };
      if (!r.ok) { S.test.nieuw = '⚠️ ' + r.fout; teken(); return; }
      if (S.eigen.some(function (x) { return x.code === r.code; })) { S.test.nieuw = '⚠️ ' + r.code + ' staat er al'; teken(); return; }
      e.code = r.code;
      S.eigen.push(e); if (S.sel.indexOf(r.code) < 0) S.sel.push(r.code);
      S.test.nieuw = ''; S.form = null; S.gewijzigd = true; teken();
    },
    _sensWeg: function (i) {
      var S = _st.sens; if (!S || !S.eigen[i]) return;
      sensNieuw();
      var c = S.eigen[i].code;
      S.eigen.splice(i, 1); S.sel = S.sel.filter(function (p) { return p !== c; });
      S.gewijzigd = true; teken();
    },
    // Banden en wielen: één vinkje, één test, één keer weghalen (setBlok).
    _sensSet: function (k, aan) {
      var S = _st.sens; if (!S) return;
      sensNieuw();
      S.eigen.forEach(function (e) {
        if (!inSet(k, e)) return;
        var i = S.sel.indexOf(e.code);
        if (aan && i < 0) S.sel.push(e.code); else if (!aan && i >= 0) S.sel.splice(i, 1);
      });
      S.gewijzigd = true; teken();
    },
    _sensWegSet: function (k) {
      var S = _st.sens; if (!S) return;
      var weg = S.eigen.filter(function (e) { return inSet(k, e); }).map(function (e) { return e.code; });
      if (!weg.length || !confirm('Alle ' + weg.length + (k === 'banden' ? ' bandsensoren' : ' wielsnelheden') + ' weghalen?')) return;
      sensNieuw();
      S.eigen = S.eigen.filter(function (e) { return !inSet(k, e); });
      S.sel = S.sel.filter(function (p) { return weg.indexOf(p) < 0; });
      S.gewijzigd = true; teken();
    },
    // Na elkaar, niet tegelijk: één bus, en elke test zet zijn eigen ATSH.
    _sensTestSet: async function (k) {
      var S = _st.sens; if (!S) return;
      var idx = S.eigen.map(function (e, i) { return inSet(k, e) ? i : -1; }).filter(function (i) { return i >= 0; });
      for (var n = 0; n < idx.length; n++) await window.PLGarage._sensTest(idx[n]);
    },
    _sensTempoSet: function (k, t) {
      var S = _st.sens; if (!S) return;
      S.eigen.forEach(function (e, i) { if (inSet(k, e)) window.PLGarage._sensTempo(i, t); });
    },
    _sensBanden: function (aan) { window.PLGarage._sensSet('banden', aan); },
    _sensWegBanden: function () { window.PLGarage._sensWegSet('banden'); },
    _sensTestBanden: function () { return window.PLGarage._sensTestSet('banden'); },
    _sensSub: function (k) {
      var S = _st.sens; if (!S || !SENS_SUB.some(function (t) { return t[0] === k; })) return;
      sensNieuw(); S.sub = k; teken();
    },
    _sensOpen: function (k, open) { var S = _st.sens; if (!S) return; S.open = S.open || {}; S.open[k] = !!open; },
    _sensTest: async function (i) {
      var S = _st.sens; if (!S || !window.PLEigen) return;
      var nieuw = sensNieuw(), e = i < 0 ? nieuw : S.eigen[i];
      var sleutel = i < 0 ? 'nieuw' : e.code;
      S.test[sleutel] = '⏳ Vragen aan de auto…'; teken();
      try {
        var r = await PLEigen.test(e);
        if (i >= 0) S.ok[e.code] = !!(r.ok && r.waarde !== null);
        S.test[sleutel] = r.ok ? '✓ Antwoord ' + r.raw + ' → ' + (r.waarde === null ? 'formule past niet op ' + r.bytes.length + ' byte(s)' : String(r.waarde).replace('.', ',') + ' ' + (r.eenheid || ''))
          : '✗ ' + r.fout + (r.raw ? ' (' + r.raw + ')' : '');
      } catch (x) { S.test[sleutel] = '✗ ' + x.message; }
      teken();
    },
    _sensBerOpen: function (open) { if (_st.sens) _st.sens.berOpen = !!open; },
    _sensTempo: function (i, t) {
      var S = _st.sens; if (!S || !S.eigen[i]) return;
      sensNieuw();
      if (t && SENS_TEMPO[t]) S.eigen[i].tempo = t; else delete S.eigen[i].tempo;
      S.gewijzigd = true; teken();
    },
    _sensDeel: async function (i) {
      var S = _st.sens; if (!S || !S.eigen[i]) return;
      var e = S.eigen[i];
      if (S.gewijzigd) { S.test[e.code] = '⚠️ Bewaar eerst; delen gaat uit wat er bij het voertuig staat.'; teken(); return; }
      try {
        await api('pidbib_deel', { voertuig_id: S.vid, code: e.code, ecu: e.ecu || '' });
        S.test[e.code] = '📤 Gedeeld — rijders van dit model zien hem nu in de bibliotheek.';
        S.bib = null;
      } catch (x) { S.test[e.code] = '✗ ' + x.message; }
      teken();
    },
    _bibErbij: function (id) {
      var S = _st.sens, b = bibItem(id); if (!S || !b) return;
      sensNieuw();
      if (S.eigen.some(function (e) { return e.code === b.code; })) return;
      var e = Object.assign({ code: b.code, naam: b.naam, formule: b.formule, eenheid: b.eenheid || '', ecu: b.ecu || '' }, bibExtra(b));
      S.eigen.push(e); if (S.sel.indexOf(b.code) < 0) S.sel.push(b.code);
      S.gewijzigd = true; teken();
    },
    _bibTest: async function (id) {
      var S = _st.sens, b = bibItem(id); if (!S || !b || !window.PLEigen) return;
      sensNieuw();
      S.test['bib:' + id] = '⏳ Vragen aan de auto…'; teken();
      var r;
      try { r = await PLEigen.test({ code: b.code, naam: b.naam, formule: b.formule, eenheid: b.eenheid, ecu: b.ecu }); }
      catch (x) { r = { ok: false, fout: x.message }; }
      S.test['bib:' + id] = r.ok ? '✓ Antwoord ' + r.raw + ' → ' + (r.waarde === null ? 'formule past niet op ' + r.bytes.length + ' byte(s)' : String(r.waarde).replace('.', ',') + ' ' + (r.eenheid || ''))
        : '✗ ' + r.fout + (r.raw ? ' (' + r.raw + ')' : '');
      // Alleen een echte uitkomst telt: antwoord met een waarde, of de auto
      // weigert / zwijgt. Niet verbonden of een busprobleem is geen stem.
      var uitkomst = (r.ok && r.waarde !== null) ? 'werkt' : (/weigert|Geen antwoord/.test(r.fout || '') ? 'werkt_niet' : null);
      if (uitkomst) {
        try { await api('pidbib_stem', { voertuig_id: S.vid, id: id, uitkomst: uitkomst }); b.mijn = uitkomst; }
        catch (x) { console.warn('PLGarage: stem niet bewaard', x); }
      }
      teken();
    },
    _scan: async function (i) {
      var S = _st.sens; if (!S || !window.PLEigen) return;
      sensNieuw();
      var b = PLEigen.scanBlokken(bewezen(S))[i]; if (!b) return;
      var naam = b.prefix + 'xx' + (b.ecu ? ' @ ' + b.ecu : '');
      S.scan = { bezig: true, blok: naam, gedaan: 0, n: 0 }; teken();
      var laatst = 0;
      var r = await PLEigen.buurScan(b, { voortgang: function (st) {
        if (_st.sens !== S) return;
        S.scan.gedaan = st.gedaan; S.scan.n = st.gevonden.length;
        if (Date.now() - laatst > 700) { laatst = Date.now(); teken(); }
      } });
      if (_st.sens !== S) return;
      S.scan = r.ok ? { blok: naam, gevonden: r.gevonden, gestopt: r.gestopt } : { blok: naam, fout: r.fout };
      teken();
    },
    _pzStart: async function () {
      var S = _st.sens, v = S && voertuig(S.vid); if (!S || !v || !window.PLPidZoek || !window.PLEigen || (S.pz && S.pz.bezig)) return;
      sensNieuw();
      if (!isVerbonden()) { S.pz = { fout: 'Niet verbonden met een auto' }; teken(); return; }
      S.pz = { bezig: true, stap: 'Bibliotheek laden…', gedaan: 0, totaal: 0, n: 0 }; teken();
      var pz = S.pz, lijst = [];
      try {
        var d = await api('pidbib_lijst', { voertuig_id: S.vid }); lijst = d.lijst || [];
        // Nog niets voor dit model: eerst OBDb, dan de lijst opnieuw.
        if (!lijst.length) {
          pz.stap = 'Codes zoeken in OBDb…'; teken();
          var o = await obdbBinnenhalen(S.vid, v); pz.tekst = o.tekst;
          d = await api('pidbib_lijst', { voertuig_id: S.vid }); lijst = d.lijst || [];
        }
      } catch (x) { if (_st.sens === S) { S.pz = { fout: 'Bibliotheek niet te laden: ' + x.message }; teken(); } return; }
      if (_st.sens !== S) return;
      S.bib = { lijst: lijst };
      // Daarnaast OBDb rechtstreeks, met de steunlijst van dit bouwjaar (#670):
      // de bibliotheek houdt er hoogstens 100, een Tiguan heeft er 300. Wat
      // al in de bibliotheek staat, gaat voor (met zijn stemmen); kandidaten()
      // haalt de dubbelen eruit.
      try {
        pz.stap = 'Codes van dit bouwjaar zoeken…'; teken();
        var direct = await PLEigen.zoekObdb(v, obdbHaal, obdbHaalSteun);
        if (direct && direct.ok && direct.kandidaten && direct.kandidaten.length) lijst = lijst.concat(direct.kandidaten);
        // De mode-01-lijst van dit bouwjaar haalt de aannames van de preset eruit (#616).
        if (direct && direct.mode01 && typeof presetNaSteun === 'function') presetNaSteun(direct.mode01);
      } catch (x) { console.warn('PLGarage: OBDb rechtstreeks niet te halen, alleen de bibliotheek', x); }
      if (_st.sens !== S) return;
      var kand = PLPidZoek.kandidaten(lijst, S.eigen);
      if (!kand.length) { S.pz = { tekst: (pz.tekst ? pz.tekst + ' ' : '') + 'Geen nieuwe codes om te testen voor dit model.' }; teken(); return; }
      pz.stap = 'Testen:'; pz.totaal = kand.length; teken();
      var laatst = 0;
      var res = await PLPidZoek.zoek(kand, {
        test: function (b) { return PLEigen.test({ code: b.code, naam: b.naam, formule: b.formule, eenheid: b.eenheid, ecu: b.ecu }); },
        // Alleen wat in de bibliotheek staat, heeft een id om op te stemmen.
        stem: function (b, uitkomst) { if (!b.id) return Promise.resolve(); return api('pidbib_stem', { voertuig_id: S.vid, id: b.id, uitkomst: uitkomst }).then(function () { b.mijn = uitkomst; }); },
        stop: function () { return !!pz.stop || _st.sens !== S; },
        voortgang: function (st) { pz.gedaan = st.gedaan; pz.n = st.past.length; if (Date.now() - laatst > 700) { laatst = Date.now(); teken(); } }
      });
      if (_st.sens !== S) return;
      var g = sensGroepen(PLPidZoek.kandidaten(res.past.map(function (p) { return p.c; }), S.eigen), sensHeeft(S, true), false), kies = {};
      PLPidZoek.voorkeus(g, pzVrij(S)).forEach(function (k) { kies[k] = true; });
      S.pz = { res: res, kies: kies, tekst: pz.tekst || '' };
      teken();
    },
    _pzStop: function () { var S = _st.sens; if (S && S.pz) S.pz.stop = true; },
    _pzKies: function (k, aan) { var S = _st.sens; if (!S || !S.pz || !S.pz.res) return; sensNieuw(); S.pz.kies = S.pz.kies || {}; if (aan) S.pz.kies[k] = true; else delete S.pz.kies[k]; teken(); },
    _pzOpnemen: async function () {
      var S = _st.sens; if (!S || !S.pz || !S.pz.res) return;
      sensNieuw();
      var kies = S.pz.kies || {}, n = 0;
      var past = PLPidZoek.kandidaten(S.pz.res.past.map(function (p) { return p.c; }), S.eigen);
      past.forEach(function (b) {
        if (!kies[PLPidZoek.sleutel(b)]) return;
        // Een acculeeftijd hoeft niet elke 2 s (#675); een band staat sowieso op verzoek.
        var tp = PLPidZoek.tempo ? PLPidZoek.tempo(laadVan(b)) : '';
        S.eigen.push(Object.assign({ code: b.code, naam: b.naam, formule: b.formule, eenheid: b.eenheid || '', ecu: b.ecu || '' }, tp ? { tempo: tp } : {},
          bibExtra(b)));
        if (S.sel.indexOf(b.code) < 0) S.sel.push(b.code);
        S.ok[b.code] = true; n++;
      });
      if (!n) return;
      S.pz.kies = {}; S.pz.tekst = '✓ ' + n + ' sensor' + (n === 1 ? '' : 'en') + ' opgenomen.';
      S.gewijzigd = true;
      await PLGarage._sensBewaar();
    },
    _scanStop: function () { try { if (window.PLEigen) PLEigen.buurScanStop(); } catch (e) { console.warn('PLGarage: scan stoppen', e); } },
    _scanErbij: function (code) {
      var S = _st.sens; if (!S || !S.scan || !S.scan.gevonden) return;
      var g = S.scan.gevonden.find(function (x) { return x.code === code; }); if (!g) return;
      S.form = { naam: '', code: g.code, formule: 'A', eenheid: '', min: '', max: '', ecu: g.ecu || '', tempo: '' };
      S.test.nieuw = 'Code ' + g.code + ' staat in het formulier. Geef hem een naam en een formule, test hem, en voeg hem toe.';
      // Het formulier staat in Mijn sensoren (01-11-2026): daarheen, anders gebeurt er zichtbaar niets.
      S.sub = 'aan';
      teken();
      setTimeout(function () { var el = document.getElementById('grsNaam'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 50);
    },
    // OBDb in plaats van een AI-zoektocht (#526): gratis en met bron.
    _bibZoek: async function () {
      var S = _st.sens, v = S && voertuig(S.vid); if (!S || !v || S.zoek === 'bezig' || !window.PLEigen) return;
      sensNieuw();
      S.zoek = 'bezig'; teken();
      var r = await obdbBinnenhalen(S.vid, v);
      S.zoek = r.tekst;
      if (r.erbij !== undefined) S.bib = null;
      teken();
    },
    _pasSelectieToe: function (v) { return pasSelectieToe(v); },
    _sensLive: function () {
      var S = _st.sens; if (!S) return;
      sensNieuw();
      var live = [];
      try { live = Array.from(activePIDs || []); } catch (x) { console.warn('PLGarage: live-selectie onleesbaar', x); }
      var B = (window.PLBerekend && PLBerekend.DEFS) || {};
      var houd = S.sel.filter(function (p) { return B[p] || S.eigen.some(function (e) { return e.code === p; }); });
      S.sel = houd.concat(live.filter(function (p) { return houd.indexOf(p) < 0 && /^[0-9A-F]{4,6}$/.test(p); }));
      S.gewijzigd = true; melding(live.length + ' sensoren overgenomen — druk op Bewaren'); teken();
    },
    _sensBewaar: async function () {
      var S = _st.sens; if (!S) return;
      try {
        var d = await api('voertuig_opslaan', { voertuig: { id: S.vid, pid_selectie: S.sel, eigen_pids: S.eigen } });
        var v = voertuig(S.vid); if (v && d.voertuig) { v.pid_selectie = d.voertuig.pid_selectie; v.eigen_pids = d.voertuig.eigen_pids; }
        S.gewijzigd = false; S.fout = '';
        // Hangt deze auto nu aan de adapter, dan meteen toepassen.
        var k = versnellingsVoertuig();
        if (k && k.id === S.vid && isVerbonden()) {
          try { pasSelectieToe(v); } catch (x) { console.warn('PLGarage: selectie', x); }
        }
        melding('🎛️ Sensoren van ' + (v && v.naam || 'dit voertuig') + ' bewaard');
      } catch (x) { S.fout = x.message; }
      teken();
    },
    _kiesModus: function (aan) { _st.kiesModus = !!aan; _st.kies = {}; teken(); },
    _kies: function (id, aan) {
      _st.kies = _st.kies || {};
      if (aan === undefined) aan = !_st.kies[id];
      if (aan) _st.kies[id] = true; else delete _st.kies[id];
      teken();
    },
    _vergelijk: async function () {
      var ids = Object.keys(_st.kies || {});
      if (ids.length !== 2) return;
      _st.view = 'vergelijk'; _st.vergelijk = null; teken();
      try {
        var r = await Promise.all(ids.map(function (id) { return api('rapport', { id: id }); }));
        var p = r.map(function (x) { return x.rapport; }).sort(function (a, b) { return String(a.aangemaakt) < String(b.aangemaakt) ? -1 : 1; });
        _st.vergelijk = p;
      } catch (e) { melding('⚠️ ' + e.message); _st.view = 'voertuig'; _st.tab = 'rapporten'; }
      teken();
    },
    _rapportWegKeuze: function () {
      var ids = Object.keys(_st.kies || {});
      if (!ids.length || !confirm(ids.length + ' rapport' + (ids.length === 1 ? '' : 'en') + ' wissen? Dat kan niet ongedaan gemaakt worden.')) return;
      var vid = _st.vid;
      doe(async function () { var d = await api('rapport_verwijder', { ids: ids }); melding('🗑 ' + (d.gewist || 0) + ' gewist'); }, null)
        .then(function () { delete cacheVan(vid).rapporten; _st.kies = {}; _st.kiesModus = false; teken(); });
    },
    _ritExport: function (soort) {
      var v = voertuig(_st.vid), rs = cacheVan(_st.vid).ritten || [];
      var x = ritExport(rs, _st.labelFilter || null, literprijs(v).prijs);
      var naam = 'ritten-' + String((v && (v.naam || v.merk)) || 'voertuig').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + (_st.labelFilter ? '-' + String(_st.labelFilter).replace(/[^a-z0-9]+/gi, '-').toLowerCase() : '');
      try {
        if (soort === 'csv') { if (typeof download === 'function') download(naam + '.csv', x.csv); }
        else if (typeof plOpslaanPdf === 'function') plOpslaanPdf(naam, x.tekst, { titel: 'Ritten' + (_st.labelFilter ? ' — ' + _st.labelFilter : '') });
      } catch (e) { melding('⚠️ Exporteren mislukt: ' + e.message); console.warn('PLGarage: export', e); }
    },
    // ── Tankbeurten (#469) ──
    _tankForm: function (x) {
      if (x === null) _st.tankForm = null;
      else if (typeof x === 'string') _st.tankForm = (cacheVan(_st.vid).tanken || []).filter(function (t) { return t.id === x; })[0] || null;
      else _st.tankForm = {};
      teken();
    },
    _tankBewaar: async function (id) {
      var t = PLTank.uitFormulier(document);
      if (!t.op) { melding('⚠️ Vul in wanneer je tankte'); return; }
      if (id) t.id = id;
      try {
        // Nieuw mag later (de server ontdubbelt op het tijdstip), wijzigen niet.
        var d = id ? await api('tank_opslaan', { voertuig_id: _st.vid, tank: t }) : await schrijfOfWacht('tank_opslaan', { voertuig_id: _st.vid, tank: t });
        melding(d && d.inWachtrij ? '⛽ Offline — de tankbeurt gaat mee zodra er weer verbinding is' : '⛽ Tankbeurt bewaard');
        _st.tankForm = null; delete cacheVan(_st.vid).tanken;
      } catch (e) { melding('⚠️ ' + e.message); console.warn('PLGarage: tankbeurt bewaren', e); }
      teken();
    },
    // ── De conditiescore (#475) ──
    _condForm: function (aan) { _st.condForm = !!aan; _st.condFout = null; teken(); },
    _condStart: function () { condBewaar(true); },
    _condBeurt: function () { condBewaar(false); },
    _condWeg: function (i) {
      var v = voertuig(_st.vid), cd = conditieModule(); if (!v || !cd) return;
      var log = cd.logboek(v.onderhoud_log), b = log[i]; if (!b) return;
      if (!confirm('De beurt van ' + b.datum + ' wissen?')) return;
      log.splice(i, 1);
      doe(function () { return api('voertuig_opslaan', { voertuig: { id: v.id, onderhoud_log: log } }); }, 'Beurt gewist');
    },
    _condPaspoort: function () {
      var v = voertuig(_st.vid), cd = conditieModule(); if (!v || !cd) return;
      var m = cd.beoordeel(v, cacheVan(v.id).condRitten || [], { prijs: literprijs(v).prijs });
      var naam = 'paspoort-' + String(v.naam || v.merk || 'voertuig').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
      try { if (typeof plOpslaanPdf === 'function') plOpslaanPdf(naam, cd.paspoort(v, m), { titel: 'Gezondheidspaspoort' }); }
      catch (e) { melding('⚠️ PDF mislukt: ' + e.message); console.warn('PLGarage: paspoort', e); }
    },
    // Een mode 06-uitlezing tijdens een rit: de ontstekingsmissers gaan mee.
    mode06: function (res) {
      var r = _st.rit, cd = conditieModule();
      if (!r || !cd) return null;
      var mf = cd.misfire(res);
      if (mf !== null) (r.cd = r.cd || {}).mf = mf;
      return mf;
    },
    _tankWeg: function (id) {
      if (!confirm('Deze tankbeurt wissen?')) return;
      doe(function () { return api('tank_verwijder', { id: id }); }, 'Tankbeurt gewist').then(function () { delete cacheVan(_st.vid).tanken; teken(); });
    },
    // Stap 3: de ritten van één tankcyclus (null = sinds de laatste beurt).
    _tankCyclus: function (totId) {
      var v = voertuig(_st.vid), c = cacheVan(_st.vid);
      var cy = PLTank.cyclusRitten(c.tanken || [], c.ritten || [], totId);
      if (!cy) { melding('Geen tankcyclus om te exporteren'); return; }
      if (!cy.ritten.length) { melding('Geen ritten in deze tankcyclus'); return; }
      var naam = 'tankcyclus-' + String((v && (v.naam || v.merk)) || 'voertuig').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + String(cy.van).slice(0, 10);
      try { if (typeof download === 'function') download(naam + '.csv', ritExport(cy.ritten, null, literprijs(v).prijs).csv); }
      catch (e) { melding('⚠️ Exporteren mislukt: ' + e.message); console.warn('PLGarage: cyclusexport', e); }
    },
    _rrNieuw: function () { var v = voertuig(_st.vid); if (!v) return; _st.rrForm = {}; _st.rrKeuzes = rrKeuzes(v, null); teken(); },
    _rrBewerk: function (id) {
      var v = voertuig(_st.vid), rr = rrLijst(v).filter(function (x) { return x.id === id; })[0]; if (!rr) return;
      _st.rrForm = rr; _st.rrKeuzes = rrKeuzes(v, rr); teken();
    },
    _rrAnnuleer: function () { _st.rrForm = null; teken(); },
    _rrBewaar: async function () {
      var v = voertuig(_st.vid); if (!v || !window.PLRR) return;
      var n = PLRR.normaliseer(PLRR.uitFormulier(document, (_st.rrKeuzes || []).length));
      var fout = document.getElementById('rrFout');
      if (n.fout) { if (fout) fout.innerHTML = '<div class="gr-melding rood">' + esc(n.fout) + '</div>'; return; }
      var l = rrLijst(v).filter(function (x) { return x.id !== n.rr.id; });
      var oud = rrLijst(v).map(function (x) { return x.id; }).indexOf(n.rr.id);
      if (oud >= 0) l.splice(oud, 0, n.rr); else l.push(n.rr);
      try { await api('voertuig_opslaan', { voertuig: { id: v.id, rr: l } }); _st.rrForm = null; await ververs(); melding('🎯 RR ' + n.rr.naam + ' bewaard'); teken(); }
      catch (e) { if (fout) fout.innerHTML = '<div class="gr-melding rood">' + esc(e.message) + '</div>'; }
    },
    _rrWeg: async function (id) {
      var v = voertuig(_st.vid); if (!v) return;
      var rr = rrLijst(v).filter(function (x) { return x.id === id; })[0]; if (!rr) return;
      var ja = (typeof plBevestig === 'function') ? await plBevestig('RR ' + rr.naam + ' wissen? Gemaakte rapporten blijven staan.', 'Wissen', 'Annuleren', '🎯 RR') : true;
      if (!ja) return;
      doe(function () { return api('voertuig_opslaan', { voertuig: { id: v.id, rr: rrLijst(v).filter(function (x) { return x.id !== id; }) } }); }, 'RR gewist');
    },
    _rrStart: function (id) {
      var v = voertuig(_st.vid), rr = rrLijst(v).filter(function (x) { return x.id === id; })[0]; if (!rr || !window.PLRR) return;
      if (!isVerbonden()) melding('🎯 RR loopt, maar er is geen verbinding: hij meet zodra er waarden binnenkomen');
      PLRR.start(rr, v.naam, function (x) { rrKlaar(v, x); teken(); });
      teken();
    },
    _rrStop: function (id) { rrKlaar(voertuig(_st.vid), id); teken(); },
    _rrExport: function (id) {
      var u = _rrUitslag[id]; if (!u) return;
      try { var e = rrExportTekst(u); if (typeof download === 'function') download(rrBestand(u.rr) + '.' + e.ext, e.tekst); }
      catch (x) { melding('⚠️ Exporteren mislukt: ' + x.message); console.warn('PLGarage: RR-export', x); }
    },
    _tankExport: function () {
      var v = voertuig(_st.vid), c = cacheVan(_st.vid);
      var naam = 'tankbeurten-' + String((v && (v.naam || v.merk)) || 'voertuig').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
      try { if (typeof download === 'function') download(naam + '.csv', PLTank.csv(c.tanken || [], c.ritten || [])); }
      catch (e) { melding('⚠️ Exporteren mislukt: ' + e.message); console.warn('PLGarage: tankexport', e); }
    },
    _rapportPdf: function () {
      var r = _st.rapport; if (!r) return;
      try { if (typeof plOpslaanPdf === 'function') plOpslaanPdf('rapport-' + String(r.aangemaakt).slice(0, 10), r.tekst, { titel: r.titel || 'Rapport' }); }
      catch (e) { melding('⚠️ PDF mislukt: ' + e.message); console.warn('PLGarage: pdf', e); }
    },
    _labelOpen: function (id) { _st.labelRit = id; teken(); setTimeout(function () { var el = document.getElementById('grLabel'); if (el) el.focus(); }, 30); },
    _labelFilter: function (l) { _st.labelFilter = l || null; teken(); },
    _labelBewaar: async function (id, weg) {
      var el = document.getElementById('grLabel');
      var label = weg ? '' : String((el && el.value) || '').trim().slice(0, 40);
      try {
        var d = await api('rit_label', { id: id, label: label });
        var rs = cacheVan(_st.vid).ritten || [];
        rs.forEach(function (r) { if (r.id === id) r.label = d.label || null; });
        _st.labelRit = null;
        if (_st.labelFilter && !rs.some(function (r) { return r.label === _st.labelFilter; })) _st.labelFilter = null;
        melding(d.label ? '🏷 Label bewaard' : 'Label weggehaald');
      } catch (e) { melding('⚠️ ' + e.message); console.warn('PLGarage: label', e); }
      teken();
    },
    _versnelling: function () {
      sluit();
      try { if (typeof openGearInstellingen === 'function') openGearInstellingen(); }
      catch (e) { console.warn('PLGarage: versnellingsindicator openen', e); }
    },
    _versnellingUitRitten: async function (id) {
      try {
        var rs = (await api('ritten', { voertuig_id: id, limiet: 100 })).ritten || [];
        var met = rs.filter(function (r) { return r.extra && r.extra.gear && r.extra.gear.n; }).map(function (r) { return { id: 'rit:' + r.id, h: r.extra.gear }; });
        if (!met.length) { melding('Nog geen ritten met versnellingsgegevens — die komen er vanaf nu bij elke rit bij'); return; }
        if (!confirm('Het geleerde model vervangen door wat ' + met.length + ' eerdere rit' + (met.length === 1 ? '' : 'ten') + ' lieten zien? Je correcties blijven staan.')) return;
        var r = PLGear.bouwUitRitten(met);
        melding('⚙️ Opgebouwd uit ' + r.ritten + ' ritten: ' + r.versnellingen + ' versnellingen');
      } catch (e) { melding('⚠️ ' + e.message); console.warn('PLGarage: opbouwen uit ritten', e); }
      teken();
    },
    _versnellingWis: function (id) {
      if (!confirm('De geleerde versnellingen van dit voertuig wissen en opnieuw laten leren?')) return;
      doe(async function () {
        await api('versnelling_opslaan', { voertuig_id: id, model: null });
        var v = voertuig(id); if (v) v.gear_model = null;
        var k = versnellingsVoertuig();
        if (k && k.id === id && window.PLGear) PLGear.leerOpnieuw();
      }, 'Versnellingen worden opnieuw geleerd');
    },
    _rapportWeg: function () {
      var r = _st.rapport; if (!r || !confirm('Dit rapport verwijderen?')) return;
      doe(function () { return api('rapport_verwijder', { id: r.id }); }, 'Rapport verwijderd').then(function () { delete cacheVan(_st.vid).rapporten; _st.view = 'voertuig'; _st.tab = 'rapporten'; teken(); });
    },
    // pure kern — voor test-garage.js
    _kern: { obdbVanzelf: obdbVanzelf, sensSoort: sensSoort, sensGroepen: sensGroepen, tekenPidZoek: tekenPidZoek, status: status, advies: advies, issueOps: issueOps, ritNieuw: ritNieuw, ritTik: ritTik, ritBinnen: ritBinnen, ritKlaar: ritKlaar, ritStand: ritStand,
      rdwNaarProfiel: rdwNaarProfiel, rdwBijwerken: rdwBijwerken, kentekenErbij: kentekenErbij, profielUitVerbinding: profielUitVerbinding, voorinvulNieuw: voorinvulNieuw, gewogenVerbruik: gewogenVerbruik, dagenTot: dagenTot, waakTekst: waakTekst,
      waakDelen: waakDelen, labelSom: labelSom, labelSuggestie: labelSuggestie, ritExport: ritExport, waakVergelijk: waakVergelijk, akkoordVragen: akkoordVragen, bibSplits: bibSplits, cfg: CFG }
  };

  /* ── RR: eigen meetopdrachten per voertuig (31-10-2026) ─────────────
     PLRR (pidlane-rr.js) meet en exporteert; hier de lijst in Rapporten,
     het formulier, en starten/stoppen. Een RR met start "verbinden" begint
     vanzelf bij elke verbinding met dit voertuig en stopt bij verbreken. */
  var _rrUitslag = {}, _rrAuto = {};
  function rrLijst(v) { return Array.isArray(v && v.rr) ? v.rr : []; }
  // Wat er te kiezen valt: de keuzelijst van de verbinding, anders de vaste
  // selectie en de eigen sensoren van dit voertuig, plus wat de RR al heeft.
  function rrKeuzes(v, rr) {
    var uit = [], gezien = {};
    var erbij = function (pid, d) { if (!pid || gezien[pid]) return; gezien[pid] = 1; d = d || {}; uit.push({ pid: pid, name: d.name || pid, unit: d.unit || '' }); };
    var defs = (window.ALL_PID_DEFS) || {};
    try { if (typeof discoveredPIDDefs !== 'undefined' && Array.isArray(discoveredPIDDefs)) discoveredPIDDefs.forEach(function (d) { erbij(d.pid, d); }); }
    catch (e) { console.warn('PLGarage: keuzelijst voor RR', e); }
    (Array.isArray(v.pid_selectie) ? v.pid_selectie : []).forEach(function (p) { erbij(p, defs[p]); });
    (Array.isArray(v.eigen_pids) ? v.eigen_pids : []).forEach(function (e) { erbij(e.code, { name: e.naam, unit: e.eenheid }); });
    ((rr && rr.sensoren) || []).forEach(function (x) { erbij(x.pid, defs[x.pid]); });
    return uit;
  }
  function rrBestand(rr) { return 'rr-' + String(rr.naam || 'meting').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, ''); }
  function rrExportTekst(u) {
    var defs = window.ALL_PID_DEFS || {};
    if (u.rr.export === 'json') return { ext: 'json', tekst: PLRR.json(u.rr, u.st, defs) };
    return { ext: 'csv', tekst: PLRR.csv(u.rr, u.st, defs, u.rr.export === 'csv-int') };
  }
  function rrKlaar(v, id) {
    var u = window.PLRR ? PLRR.stop(id) : null;
    delete _rrAuto[id];
    if (!u) return null;
    _rrUitslag[id] = u;
    if (u.rr.rapport && u.st.n && v) {
      schrijfOfWacht('rapport_opslaan', { voertuig_id: v.id, soort: 'rr', titel: 'RR — ' + u.rr.naam, tekst: PLRR.rapportTekst(u.rr, u.st, window.ALL_PID_DEFS || {}, Date.now()) })
        .then(function () { delete cacheVan(v.id).rapporten; teken(); })
        .catch(function (e) { console.warn('PLGarage: RR-rapport niet bewaard', e); });
    }
    melding('🎯 RR ' + u.rr.naam + ' gestopt: ' + u.st.n + ' meting' + (u.st.n === 1 ? '' : 'en'));
    return u;
  }
  // In de lus: RR's met start "verbinden" van het gekoppelde voertuig.
  function rrLus(verbonden) {
    if (!window.PLRR) return;
    var v = voertuig(_st.gekoppeld) || null;
    if (verbonden && v && !_st.onbekend) {
      rrLijst(v).forEach(function (rr) {
        if (rr.venster && rr.venster.start === 'verbinden' && !_rrAuto[rr.id] && PLRR.loopt().indexOf(rr.id) < 0) {
          if (PLRR.start(rr, v.naam, function (id) { rrKlaar(v, id); teken(); })) _rrAuto[rr.id] = v.id;
        }
      });
    } else if (!verbonden) {
      Object.keys(_rrAuto).forEach(function (id) { rrKlaar(voertuig(_rrAuto[id]), id); });
    }
  }
  // Een lopende RR telt op in beeld: het tabblad Rapporten opnieuw tekenen,
  // hoogstens om de 5 s, en niet terwijl het formulier open staat (dan zou
  // wat je typt verdwijnen).
  var _rrGetekend = 0;
  function rrVerversBeeld(nu) {
    if (!window.PLRR || !PLRR.loopt().length || _st.rrForm || _st.view !== 'voertuig' || _st.tab !== 'rapporten') return;
    if (nu - _rrGetekend < 5000 || !document.getElementById('plGarBody')) return;
    _rrGetekend = nu; teken();
  }
  function tekenRR(v) {
    if (!window.PLRR) return '<div class="gr-melding">RR niet geladen (pidlane-rr.js).</div>';
    if (_st.rrForm) return PLRR.formHtml(_st.rrForm.id ? _st.rrForm : null, _st.rrKeuzes || []);
    var l = rrLijst(v), loopt = PLRR.loopt();
    var h = '<div class="gr-blok"><div class="gr-bh">🎯 RR — eigen meetopdrachten<span class="gr-r">' + l.length + '/' + PLRR.CFG.max + '</span></div>' +
      '<div class="gr-klein">Geen bulkopname maar alleen wat jij wilt: welke sensoren, in welke eenheid, hoe vaak, wanneer, en als spreadsheet of JSON.</div>';
    h += l.map(function (rr) {
      var st = PLRR.stand(rr.id), u = _rrUitslag[rr.id], aan = loopt.indexOf(rr.id) >= 0;
      var regel = aan ? (st && st.open ? '● meet — ' : '◌ wacht — ') + (st ? st.n : 0) + ' metingen' + (st && !st.open && st.reden ? ' · ' + st.reden : '')
        : u ? 'laatste meting: ' + u.st.n + ' metingen' : PLRR.vensterTekst(rr);
      return '<div class="gr-item"><div style="flex:1;min-width:0"><b>' + esc(rr.naam) + '</b><div class="gr-klein">' + esc(rr.sensoren.length + ' sensor' + (rr.sensoren.length === 1 ? '' : 'en') + ' · elke ' + rr.tempo + ' s · ' + regel) + '</div>' +
        (rr.doel ? '<div class="gr-klein">' + esc(rr.doel) + '</div>' : '') + '</div><div class="gr-knoppen">' +
        (aan ? '<button class="gr-k klein hoofd" onclick="PLGarage._rrStop(\'' + esc(rr.id) + '\')">■ Stop</button>'
          : '<button class="gr-k klein hoofd" onclick="PLGarage._rrStart(\'' + esc(rr.id) + '\')">▶ Start</button>') +
        (u && u.st.n ? '<button class="gr-k klein" onclick="PLGarage._rrExport(\'' + esc(rr.id) + '\')">⤓ Export</button>' : '') +
        (aan ? '' : '<button class="gr-k klein" aria-label="RR bewerken" onclick="PLGarage._rrBewerk(\'' + esc(rr.id) + '\')">✎</button><button class="gr-k klein gevaar" aria-label="RR wissen" onclick="PLGarage._rrWeg(\'' + esc(rr.id) + '\')">🗑</button>') +
        '</div></div>';
    }).join('');
    if (l.length < PLRR.CFG.max) h += '<div class="gr-knoppen"><button class="gr-k klein" onclick="PLGarage._rrNieuw()">➕ Nieuwe RR</button></div>';
    return h + '</div>';
  }

  /* RDW elke dag verversen (31-10-2026). Wat het RDW vandaag zegt, tegenover
     wat er bij het voertuig staat. De APK-datum volgt het RDW altijd (die
     schuift na elke keuring); de rest alleen als hij nog leeg is — wat de
     klant zelf invulde, overschrijft het RDW niet. Puur: geeft de velden die
     opgeslagen moeten worden, of {} als er niets verandert. */
  var RDW_LEEG_ALLEEN = ['merk', 'model', 'bouwjaar', 'brandstof', 'motor', 'cilinderinhoud', 'vermogen_kw'];
  function rdwBijwerken(v, p, ad) {
    v = v || {}; p = p || {};
    var uit = {};
    // ad = aandrijfUitRdw(): een oud profiel dat 'hybride' zegt voor een mild hybride wordt zijn verbranding.
    var mild = mildBesluit(v, ad);
    if (mild) uit.brandstof = mild;
    if (p.apk_tot && p.apk_tot !== v.apk_tot) uit.apk_tot = p.apk_tot;
    RDW_LEEG_ALLEEN.forEach(function (k) { if (p[k] != null && p[k] !== '' && (v[k] == null || v[k] === '')) uit[k] = p[k]; });
    return uit;
  }
  /* Eén voertuig bij het RDW naleggen: haalt, slaat op wat rdwBijwerken()
     zegt, en zet het antwoord in de cache. Gooit door bij een fout. */
  async function rdwVoertuig(v) {
    var d = await PLZonder.haal(v.kenteken);
    if (!(d && d.rij)) return {};
    var zet = rdwBijwerken(v, rdwNaarProfiel(d.rij, d.bs), typeof aandrijfUitRdw === 'function' ? aandrijfUitRdw(d.bs || [], d.rij && d.rij.merk) : null);
    if (Object.keys(zet).length) { zet.id = v.id; await api('voertuig_opslaan', { voertuig: zet }); }
    var c = cacheVan(v.id); c.rdw = d; c.rdwFout = null; c.rdwRecall = null;
    return zet;
  }
  /* Meteen na een nieuw kenteken (wizard, verbinding): het RDW voor dit
     voertuig nu, en dan telt de dagelijkse ronde hem vandaag als gedaan.
     Mislukt het, dan neemt die ronde het over. true = er is iets bijgewerkt. */
  async function rdwNaOpslaan(v) {
    if (!v || !v.kenteken || isDemo() || !window.PLZonder || typeof PLZonder.haal !== 'function') return false;
    try {
      var zet = await rdwVoertuig(v);
      schrijf('pl_rdw_dag_' + v.id, dagVan(Date.now()));
      if (!Object.keys(zet).length) return false;
      await ververs();
      return true;
    } catch (e) { console.warn('PLGarage: RDW na het kenteken niet opgehaald — de dagelijkse ronde probeert het opnieuw', e); return false; }
  }
  function dagVan(nu) { var d = new Date(nu); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var _rdwBezig = false, _rdwPoging = 0;
  async function rdwDagelijks() {
    if (_rdwBezig || isDemo() || !_st.stand || !_st.stand.akkoord || !window.PLZonder || typeof PLZonder.haal !== 'function') return;
    var nu = Date.now();
    if (nu - _rdwPoging < 3600e3) return;   // mislukt of net gedaan: hoogstens één ronde per uur
    var vandaag = dagVan(nu);
    var lijst = voertuigen(true).filter(function (v) { return v.kenteken && lees('pl_rdw_dag_' + v.id, '') !== vandaag; });
    if (!lijst.length) return;
    _rdwBezig = true; _rdwPoging = nu;
    try {
      for (var i = 0; i < lijst.length; i++) {
        var v = lijst[i];
        try {
          await rdwVoertuig(v);
          schrijf('pl_rdw_dag_' + v.id, vandaag);
        } catch (e) { console.warn('PLGarage: RDW van ' + (v.naam || v.id) + ' niet ververst — morgen of over een uur opnieuw', e); }
      }
      await ververs();
      teken();
    } catch (e) { console.warn('PLGarage: RDW dagelijks verversen', e); }
    finally { _rdwBezig = false; }
  }

  // Eén keer per sessie: APK of onderhoud dat eraan komt of verlopen is.
  var _apkGemeld = false;
  function apkMelding() {
    if (_apkGemeld || !_st.stand || !_st.stand.akkoord || _st.bezig || !voorkeurMelding('meldingApk', true)) return;
    _apkGemeld = true;
    voertuigen(true).forEach(function (v) {
      var d = dagenTot(v.apk_tot);
      if (d != null && d <= 30) melding('📅 ' + (v.naam || v.merk || 'Je voertuig') + ': APK ' + (d < 0 ? 'verlopen' : 'over ' + d + ' dag' + (d === 1 ? '' : 'en')));
      else if (onderhoudAan(v) && v.onderhoud_km && v.kmstand && v.kmstand >= v.onderhoud_km) melding('🔧 ' + (v.naam || v.merk || 'Je voertuig') + ': onderhoud is aan de beurt');
    });
  }

  // ── De lus: rollen bijhouden, rit meten, auto herkennen ────────────
  var _wasKlant = false, _wasWie = '', _bootKlaar = false;
  function lus() {
    try {
      var k = magPlatform();
      var item = document.getElementById('kbGarage');
      if (item) item.style.display = k ? '' : 'none';
      var sens = document.getElementById('pidGarSens');   // #474: in de sensorkeuzelijst
      if (sens) sens.style.display = k ? '' : 'none';
      // Ook bij een wissel van gebruiker zonder uitloggen ertussen (beheer →
      // klant): sinds beheer ook Mijn voertuigen heeft, mogen ze allebei.
      if (k && (!_wasKlant || wie() !== _wasWie)) {
        // Een kopie van een andere klant op dit toestel: weg, vóór er iets getekend wordt.
        if (_st.stand && _st.stand.__u !== wie()) { _st.stand = null; _st.actiefId = null; schrijf(OPSLAG.stand, null); schrijf(OPSLAG.actief, null); schrijf(OPSLAG.wachtrij, null); schrijf(OPSLAG.rit, null); }
        ververs().then(function (d) { if (akkoordVragen(d, isDemo(), lees(OPSLAG.nuNiet, null), wie())) open(); })
          .catch(function (e) { console.warn('PLGarage: toestemming na inloggen', e); });
        if (!_bootKlaar) { _bootKlaar = true; ritHerstel(); } }
      if (!k && _wasKlant) { _st.stand = null; schrijf(OPSLAG.stand, null); _st.cache = {}; tekenKaart(); gearKoppel(); }
      _wasKlant = k; _wasWie = wie();
      if (!k) return;
      ritTikNu();
      if (isVerbonden()) { if (!_st.verbondenSinds) _st.verbondenSinds = Date.now(); herkenAuto(); }
      else { _vinGezien = null; _st.verbondenSinds = 0; _selPogingen = 0; }
      try { rrLus(isVerbonden()); rrVerversBeeld(Date.now()); } catch (e) { console.warn('PLGarage: RR in de lus', e); }
      gearKoppel();
      eerderHalen();
      rdwDagelijks().catch(function (e) { console.warn('PLGarage: RDW dagelijks', e); });
      apkMelding();
    } catch (e) { console.warn('PLGarage: lus', e); }
  }
  // Meettimer (PLRust.meet, #691): alleen in beeld of met een verbinding: de rit, RR en de sync. Terug in
  // beeld draait hij meteen; de wachtrij heeft daarnaast 'online'.
  if (window.PLRust) PLRust.meet(CFG.tikMs, lus, 'garage'); else setInterval(lus, CFG.tikMs);
  try { document.addEventListener('DOMContentLoaded', function () { tekenKaart(); lus(); }); } catch (e) { console.warn('PLGarage: DOMContentLoaded', e); }
  try { window.addEventListener('online', function () { wachtrijLegen(); }); } catch (e) { console.warn('PLGarage: online-luisteraar', e); }
})();
