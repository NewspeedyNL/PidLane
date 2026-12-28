// ══════════════════════════════════════════════════════════════════
// pidlane-verzamel.js — PLVerzamel: het verzamelscherm vóór een AI-rapport (#443)
// (07-10-2026)
// ══════════════════════════════════════════════════════════════════
// Eén scherm in plaats van drie vragen. Wie op AI-monteur of het AI-rapport
// tikte, kreeg tot nu toe achter elkaar "📡 Sensoren registreren" (een lijst
// van wat nog ontbrak), "Gebruik de meting van zojuist of nog even meten?"
// (een vraag over data die niemand had gezien) en dan de AI. Hier ziet de
// klant wat er binnenkomt, per sensor met waarde en verloop, en daarna wat er
// opviel. Pas dán de vraag of de AI het moet onderzoeken.
//
// DE POORT IS DEZELFDE. Wanneer er genoeg gemeten is, beslist niet dit
// bestand maar plMeetTekort() en plKernStatus() in pidlane-fuel.js — de
// drie-fasenpoort van §16. Dit scherm is er de zichtbare vorm van: dezelfde
// eisen, dezelfde `_meetBeperkt` in de prompt als je eerder stopt.
//
// HET OORDEEL PER SENSOR komt uit tabellen die de app al heeft (geen eigen
// grenzen, zie CLAUDE.md "Verzin geen tabellen"):
//   meetfout   assessPidQuality() zegt `onzin` — fysiek onmogelijk
//   afwijkend  over de alarmgrens van de PID-definitie (dH/dL)
//   let op     over de waarschuwingsgrens (wH/wL) of buiten PID_LET_OP
//   twijfel    assessPidQuality() zegt `twijfel` — vastzittend, te weinig
// en dat over het hele meetvenster (min en max), niet over de laatste waarde.
// "Opvallend" is daarmee een vlag op vaste grenzen, geen diagnose: 13,0 V is
// met draaiende motor verdacht en met de motor uit gewoon. Dat weegt de AI,
// en het scherm zegt dat erbij.
//
// WAT DE AI KRIJGT. promptBlok() zet precies deze samenvatting in de prompt:
// per sensor min–max, gemiddelde en aantal metingen, de opvallende eerst.
// Tot nu toe ging er bij het AI-rapport en de AI-monteur alleen de laatste
// waarde per sensor mee, na een poort die wel een minuut historie eiste.
//
// Tests: test-verzamel.js (samenvatting, fase, promptBlok), bproef-verzamel.js
// (het scherm in de echte app), blok 5.
// ══════════════════════════════════════════════════════════════════
(function () {
  'use strict';

  const TIK_MS = 500;
  // Ook met genoeg historie loopt het scherm even: de klant ziet de waarden
  // binnenkomen en het rapport krijgt de toestand van nú, niet die van een
  // kwartier geleden.
  const MIN_MS = 10000;
  const SPARK_N = 40;
  // Eigen buffer per meting: pidHist houdt 120 monsters per sensor, en dat is
  // voor de snelheid op ~6 Hz maar 20 s. Een rijmeting van 90 s liep daardoor
  // nooit vol en de teller liep terug (rit van 20-10-2026). 4000 monsters op
  // de tik van 2 Hz is ruim een half uur.
  const EIGEN_MAX = 4000;

  /* Rijtijd bijhouden uit losse snelheidsmonsters {t, v}. Puur: acc =
     {ms, t, v}. Zelfde drempels als de poort (MEET_RIJ_KMH, MEET_RIJ_GAT_MS). */
  function rijTel(acc, t, v, kmh, gatMs) {
    if (!getal(t) || !getal(v)) return acc;
    if (acc.t !== null && t > acc.t && t - acc.t <= gatMs && v >= kmh && acc.v >= kmh) acc.ms += t - acc.t;
    if (acc.t === null || t > acc.t) { acc.t = t; acc.v = v; }
    return acc;
  }
  /* De reeksen van vóór de meting (pidHist) aangevuld met de eigen buffer.
     Puur: wat in de eigen buffer zit wint, het oude telt tot de eerste eigen
     tijd. */
  function samenvoeg(oud, eigen) {
    const uit = {}, o = oud || {}, e = eigen || {};
    Object.keys(o).concat(Object.keys(e)).forEach(p => {
      if (uit[p]) return;
      const er = e[p] || [];
      const vanaf = er.length ? er[0].t : Infinity;
      uit[p] = (o[p] || []).filter(m => m && m.t < vanaf).concat(er);
    });
    return uit;
  }
  const RANG = { afwijkend: 0, let: 1, meetfout: 2, twijfel: 3, ok: 4, nodata: 5 };

  const getal = v => typeof v === 'number' && isFinite(v);
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function fmt(v) {
    if (!getal(v)) return '–';
    if (typeof fv === 'function') return fv(v);
    const a = Math.abs(v);
    return String(a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
  }

  /* De toestand van de motor op elk moment, uit de reeksen zelf: toerental
     (010C) en snelheid (010D). Puur. Geeft per tijdstip {start, stil, rijdend},
     elk true/false, of null als de reeks die het moet zeggen er niet is —
     onbekend telt nooit als "in die toestand", dus dan geldt de gewone grens. */
  const TOESTAND_GAT_MS = 3000;          // verder weg dan dit zegt een monster niets over nu
  const START_RPM = 400;                 // daaronder draait de startmotor of staat de motor stil
  const START_VOOR_MS = 5000, START_NA_MS = 3000;
  function toestandUit(hist) {
    const h = hist || {};
    const rij = p => (h[p] || []).filter(m => m && getal(m.t) && getal(m.v)).slice().sort((x, y) => x.t - y.t);
    const rpm = rij('010C'), spd = rij('010D');
    const dichtst = (r, t) => {
      let best = null;
      for (const m of r) if (Math.abs(m.t - t) <= TOESTAND_GAT_MS && (!best || Math.abs(m.t - t) < Math.abs(best.t - t))) best = m;
      return best ? best.v : null;
    };
    const starts = [];
    for (let i = 1; i < rpm.length; i++) if (rpm[i - 1].v < START_RPM && rpm[i].v >= START_RPM) starts.push(rpm[i].t);
    return t => {
      const n = rpm.length ? dichtst(rpm, t) : null, v = spd.length ? dichtst(spd, t) : null;
      return {
        start: rpm.length ? (starts.some(s => t >= s - START_VOOR_MS && t <= s + START_NA_MS) || (n !== null && n > 0 && n < START_RPM)) : null,
        stil: v === null ? null : v <= 2,
        rijdend: v === null ? null : v > 5
      };
    };
  }

  /* Eén sensor over het meetvenster. Puur: alles wat hij weet zit in de
     argumenten. `kwal(pid, waarde)` is assessPidQuality in de app.
     `regel` is PID_TOESTAND[pid] (pidlane-data.js), `toestand` wat
     toestandUit() teruggeeft: monsters in regel.toestand gaan langs
     regel.grenzen in plaats van de vaste grens en PID_LET_OP. */
  /* LOSSE SPRONGEN (#729, 17-11-2026). Koelwater 90 → 215 → 90 °C binnen een
     seconde kan een koelcircuit niet: dat is een verminkt antwoord (0xFF), geen
     oververhitting. 215 valt binnen de harde grens, dus de kwaliteitstoets zag
     het niet, en twee zulke monsters maakten de sensor "afwijkend". Voor
     trage grootheden: een monster dat er sneller uit en weer in gaat dan
     `perS`, met een sprong van minstens `min` heen én terug, en buren die
     onderling kloppen, is een sprong. Die gaat eruit; de rest wordt gewoon
     beoordeeld en het oordeel is minstens twijfel. Alleen met tijden. */
  const SPRONG = {
    '0105': { perS: 5, min: 15 },   // koelwater
    '015C': { perS: 5, min: 15 },   // olie
    '0146': { perS: 2, min: 10 }    // buitenlucht
  };
  function sprongen(pid, paren) {
    const g = SPRONG[pid], weg = new Set();
    if (!g) return weg;
    for (let i = 1; i < paren.length - 1; i++) {
      const a = paren[i - 1], m = paren[i], z = paren[i + 1];
      if (!getal(a.t) || !getal(m.t) || !getal(z.t)) continue;
      const d1 = Math.max(m.t - a.t, 1) / 1000, d2 = Math.max(z.t - m.t, 1) / 1000;
      const heen = Math.abs(m.v - a.v), terug = Math.abs(z.v - m.v);
      if (heen < g.min || terug < g.min) continue;
      if (heen / d1 <= g.perS || terug / d2 <= g.perS) continue;
      if (Math.abs(z.v - a.v) > g.perS * (d1 + d2)) continue;   // geen heen-en-terug
      weg.add(i);
    }
    return weg;
  }

  function beoordeel(pid, reeks, def, letOp, kwal, regel, toestand) {
    const d = def || {};
    const alle = (reeks || []).map(h => (h && typeof h === 'object') ? { t: h.t, v: h.v } : { t: null, v: h }).filter(m => getal(m.v));
    const sprWeg = sprongen(pid, alle);
    const paren = sprWeg.size ? alle.filter((m, i) => !sprWeg.has(i)) : alle;
    const vals = paren.map(m => m.v);
    const r = { pid, naam: d.name || pid, eenheid: d.unit || '', n: vals.length,
                min: null, max: null, gem: null, laatste: null, oordeel: 'nodata', reden: '', buiten: 0,
                reeks: vals.slice(-SPARK_N) };
    if (!vals.length) { r.reden = 'nog geen meting'; return r; }
    r.min = Math.min.apply(null, vals); r.max = Math.max.apply(null, vals);
    r.gem = vals.reduce((a, b) => a + b, 0) / vals.length;
    r.laatste = vals[vals.length - 1];
    r.sprongen = sprWeg.size;
    const sprTekst = sprWeg.size ? sprWeg.size + ' losse sprong' + (sprWeg.size > 1 ? 'en' : '') + ' weggelaten (sneller heen en terug dan fysiek kan — een verminkt antwoord)' : '';
    const zet = (oordeel, reden, buiten) => {
      if (sprTekst && (oordeel === 'ok' || oordeel === 'twijfel')) { oordeel = 'twijfel'; reden = reden ? reden + ' · ' + sprTekst : sprTekst; }
      else if (sprTekst && oordeel !== 'nodata') reden = reden + ' · ' + sprTekst;
      r.oordeel = oordeel; r.reden = reden; r.buiten = buiten || 0; return r;
    };

    // 1. Fysiek onmogelijk: geen afwijking maar een meetfout. Gaat vóór alles,
    //    anders leest een parse- of schaalfout als "koelwater 300 °C".
    if (kwal) {
      // Over álle monsters, ook de weggelaten sprongen: 300 °C blijft een meetfout.
      const av = alle.map(m => m.v);
      for (const v of [r.laatste, Math.min.apply(null, av), Math.max.apply(null, av)]) {
        let q = null;
        try { q = kwal(pid, v); } catch (e) { console.warn('PLVerzamel: kwaliteitsoordeel faalde voor ' + pid, e); }
        if (q && q.status === 'onzin') return zet('meetfout', q.reden || 'fysiek onmogelijke waarde');
      }
    }

    // De grenzen, over een deel van de monsters. Geeft {oordeel, reden, buiten} of null.
    const aandeel = regel && getal(regel.aandeel) ? regel.aandeel : 0;
    const grenzen = (vs, g, lo) => {
      if (!vs.length) return null;
      const mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
      const tel = f => vs.filter(f).length;
      const uit = (oordeel, reden, buiten) => ({ oordeel, reden, buiten });
      // Eén monster over een grens in een volle reeks is een uitschieter, geen
      // toestand: een korte trim van 10,2 % bij gas geven stond op 20-10 als
      // "let op", een startdip van één monster als "afwijkend". Sinds 21-10
      // geldt dat ook voor de alarmgrens: één monster daarover is let op.
      const blijft = b => b >= 2 || vs.length < 10;
      // Een sensor die van nature heen en weer gaat (de kortetermijntrim)
      // zegt pas iets als hij er een deel van de tijd buiten blijft.
      const blijftW = b => blijft(b) && (!aandeel || vs.length < 10 || b >= aandeel * vs.length);
      // 2. Alarmgrens uit de PID-definitie.
      if (getal(g.dH) && mx >= g.dH) { const b = tel(v => v >= g.dH);
        return blijft(b) ? uit('afwijkend', 'hoogste waarde ' + fmt(mx) + ' ' + r.eenheid + ' boven de alarmgrens ' + fmt(g.dH), b)
                         : uit('let', 'één meting van ' + fmt(mx) + ' ' + r.eenheid + ' boven de alarmgrens ' + fmt(g.dH) + ' — een uitschieter, geen toestand', b); }
      if (getal(g.dL) && mn <= g.dL) { const b = tel(v => v <= g.dL);
        return blijft(b) ? uit('afwijkend', 'laagste waarde ' + fmt(mn) + ' ' + r.eenheid + ' onder de alarmgrens ' + fmt(g.dL), b)
                         : uit('let', 'één meting van ' + fmt(mn) + ' ' + r.eenheid + ' onder de alarmgrens ' + fmt(g.dL) + ' — een uitschieter, geen toestand', b); }
      // 3. Waarschuwingsgrens.
      if (getal(g.wH) && mx >= g.wH && blijftW(tel(v => v >= g.wH))) return uit('let', 'hoogste waarde ' + fmt(mx) + ' ' + r.eenheid + ' boven de waarschuwingsgrens ' + fmt(g.wH), tel(v => v >= g.wH));
      if (getal(g.wL) && mn <= g.wL && blijftW(tel(v => v <= g.wL))) return uit('let', 'laagste waarde ' + fmt(mn) + ' ' + r.eenheid + ' onder de waarschuwingsgrens ' + fmt(g.wL), tel(v => v <= g.wL));
      // 4. Buiten het gebruikelijke bereik (PID_LET_OP, laag 1b).
      if (lo && getal(lo.max) && mx > lo.max && blijftW(tel(v => v > lo.max))) return uit('let', lo.waarom || 'boven het gebruikelijke bereik', tel(v => v > lo.max));
      if (lo && getal(lo.min) && mn < lo.min && blijftW(tel(v => v < lo.min))) return uit('let', lo.waarom || 'onder het gebruikelijke bereik', tel(v => v < lo.min));
      return null;
    };

    // Toestand (PID_TOESTAND): monsters in die toestand gaan langs hun eigen
    // grenzen. Zonder tijd of zonder toestandsbron gaat alles langs de gewone.
    let inT = [], gewoon = vals;
    if (regel && regel.toestand && toestand) {
      inT = []; gewoon = [];
      paren.forEach(m => { let z = null;
        try { z = getal(m.t) ? toestand(m.t) : null; } catch (e) { console.warn('PLVerzamel: toestand onleesbaar voor ' + pid, e); }
        (z && z[regel.toestand] === true ? inT : gewoon).push(m.v); });
    }
    const a = grenzen(gewoon, d, letOp && letOp[pid]);
    let b = grenzen(inT, regel && regel.grenzen || {}, null);
    if (b) b.reden += ' (' + (regel.naam || regel.toestand) + ')';
    const erger = (!a ? b : !b ? a : (RANG[b.oordeel] < RANG[a.oordeel] ? b : a));
    if (erger) return zet(erger.oordeel, erger.reden, erger.buiten);

    // 5. Twijfel over de meting zelf.
    if (kwal) {
      let q = null;
      try { q = kwal(pid, r.laatste); } catch (e) { console.warn('PLVerzamel: kwaliteitsoordeel faalde voor ' + pid, e); }
      if (q && q.status === 'twijfel') return zet('twijfel', q.reden || 'meting twijfelachtig');
    }
    // Wat de vaste grens had gevlagd maar in deze toestand normaal is, zegt de
    // reden erbij: de AI ziet de min en max, en hoort dan waarom die geen vlag is.
    if (inT.length && grenzen(inT, d, letOp && letOp[pid])) return zet('ok', inT.length + ' metingen ' + (regel.naam || regel.toestand) + ' langs hun eigen grens: ' + (regel.waarom || ''));
    return zet('ok', '');
  }

  /* De hele set. `bron` = {hist, def(pid), letOp, kwal}; zonder bron leest
     hij de app (pidHist, getPidDef, PID_LET_OP, assessPidQuality). */
  function samenvatting(pids, bron) {
    const b = bron || appBron();
    const regels = b.toestandRegels || {};
    const tst = toestandUit(b.hist);
    const rijen = (pids || []).map(pid => beoordeel(pid, (b.hist || {})[pid], b.def ? b.def(pid) : null, b.letOp, b.kwal, regels[pid], tst));
    rijen.sort((x, y) => (RANG[x.oordeel] - RANG[y.oordeel]) || String(x.naam).localeCompare(String(y.naam)));
    const tel = { afwijkend: 0, let: 0, meetfout: 0, twijfel: 0, ok: 0, nodata: 0 };
    rijen.forEach(r => { tel[r.oordeel]++; });
    return { rijen, tel, opvallend: tel.afwijkend + tel.let };
  }

  function appBron() {
    return {
      hist: (typeof pidHist !== 'undefined' && pidHist) || {},
      def: pid => (typeof getPidDef === 'function' ? getPidDef(pid) : null),
      letOp: window.PID_LET_OP || {},
      toestandRegels: window.PID_TOESTAND || {},
      kwal: (typeof assessPidQuality === 'function') ? assessPidQuality : null
    };
  }

  /* Wat de AI krijgt: dezelfde samenvatting als het scherm, in tekst. */
  function promptBlok(sam, meta) {
    if (!sam || !sam.rijen || !sam.rijen.length) return '';
    const m = meta || {};
    const regel = r => '- ' + r.naam + ': ' + fmt(r.min) + '–' + fmt(r.max) + ' ' + r.eenheid +
      ', gem ' + fmt(r.gem) + ', laatste ' + fmt(r.laatste) + ' (' + r.n + ' metingen' +
      (r.buiten ? '; ' + r.buiten + ' daarvan buiten de grens' : '') + ')' + (r.reden ? ' — ' + r.reden : '');
    const groep = (titel, filter) => {
      const g = sam.rijen.filter(filter);
      return g.length ? '\n' + titel + ':\n' + g.map(regel).join('\n') : '';
    };
    // De samenhang (#446) gaat vóór de getallen: de AI werkt dan vanuit een
    // redenering, en de getallen eronder zijn het bewijs.
    let s = (sam.samenhangTekst || '') + '\n\nGEMETEN OVER HET MEETVENSTER (' + (getal(m.sec) ? m.sec + ' s' : 'duur onbekend') +
      (getal(m.rijSec) && m.rijSec > 0 ? ', waarvan ' + m.rijSec + ' s rijdend' : '') +
      '; dezelfde samenvatting die de gebruiker op het scherm zag — per sensor min–max, gemiddelde, laatste waarde en aantal metingen):';
    s += groep('OPVALLEND (vlag van de app op vaste grenzen — nog geen diagnose)', r => r.oordeel === 'afwijkend' || r.oordeel === 'let');
    s += groep('MEETKWALITEIT TWIJFELACHTIG (eerst de meting of de sensor verifiëren, niet als defect rapporteren)', r => r.oordeel === 'meetfout' || r.oordeel === 'twijfel');
    s += groep('BINNEN HET GEBRUIKELIJKE BEREIK', r => r.oordeel === 'ok');
    const leeg = sam.rijen.filter(r => r.oordeel === 'nodata');
    if (leeg.length) s += '\nGEEN DATA ONTVANGEN: ' + leeg.map(r => r.naam).join(', ') + '. Doe geen uitspraken over wat deze sensoren afdekken.';
    s += '\nREGEL: toets elke opvallende waarde tegen de toestand van de motor (koud/warm, stationair/rijdend, motor aan/uit) voordat je hem een bevinding noemt; een vlag op een vaste grens kan in deze toestand normaal zijn. Een waarde die alleen even buiten de grens kwam (weinig metingen buiten de grens) weegt minder dan een die er bleef. Een waarde die in deze toestand vanzelf constant is — gasklep en snelheid bij stilstand, de langetermijntrim (een geleerde waarde), statuscodes en bitmaps — is geen vastgelopen sensor en geen meetartefact.';
    return s;
  }

  /* Waar staat het scherm? Puur, zodat de overgangen te toetsen zijn.
     t = {verbonden, ok, kernCompleet (true/false/null), verstreken, minMs, maxMs} */
  function fase(t) {
    if (!t.verbonden) return 'los';
    if (t.verstreken < t.minMs) return 'meten';
    if (t.ok && t.kernCompleet !== false) return 'klaar';
    if (t.verstreken >= t.maxMs) return 'tijd';
    return 'meten';
  }

  // ── Het scherm ──────────────────────────────────────────────────
  let lopend = null;     // één tegelijk; een tweede aanroep krijgt dezelfde belofte

  function sensorPids() {
    try { return [...activePIDs].filter(isReportableSensor); }
    catch (e) { console.warn('PLVerzamel: sensorlijst niet leesbaar', e); return []; }
  }

  function spark(reeks) {
    if (!reeks || reeks.length < 2) return '<svg class="vz-spark" viewBox="0 0 60 16" aria-hidden="true"></svg>';
    const mn = Math.min.apply(null, reeks), mx = Math.max.apply(null, reeks), sp = (mx - mn) || 1;
    const pt = reeks.map((v, i) => (i * 60 / (reeks.length - 1)).toFixed(1) + ',' + (15 - (v - mn) / sp * 14).toFixed(1)).join(' ');
    return '<svg class="vz-spark" viewBox="0 0 60 16" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pt + '"/></svg>';
  }
  const LABEL = { afwijkend: 'afwijkend', let: 'let op', meetfout: 'meetfout', twijfel: 'twijfel', ok: '', nodata: 'geen data' };

  function rijHtml(r, quotaVan, uitslag) {
    const quota = quotaVan(r.pid);
    const klaar = r.n >= quota;
    const status = uitslag ? (LABEL[r.oordeel] ? '<span class="vz-tag">' + LABEL[r.oordeel] + '</span>' : '')
                           : '<span class="vz-n">' + (klaar ? plIcoon('vink') : r.n + '/' + quota) + '</span>';
    const waarde = uitslag && r.n ? fmt(r.min) + '–' + fmt(r.max) + ' ' + esc(r.eenheid) : (r.n ? fmt(r.laatste) + ' ' + esc(r.eenheid) : '…');
    return '<div class="vz-rij vz-' + r.oordeel + (klaar ? ' klaar' : '') + '" data-pid="' + esc(r.pid) + '">' +
      '<span class="vz-nm">' + esc(r.naam) + '</span>' + spark(r.reeks) +
      '<span class="vz-w">' + waarde + '</span>' + status +
      (uitslag && r.reden && r.oordeel !== 'ok' ? '<span class="vz-reden">' + esc(r.reden) + (r.buiten ? ' · ' + r.buiten + ' van ' + r.n + ' metingen' : '') + '</span>' : '') +
    '</div>';
  }

  /* Het blok "Samenhang" bovenaan de uitslag (#446). Wat de regels van het
     onderzoek uit de meting lazen: aanwijzingen met hun bewijs (▲ ervoor,
     ▼ ertegen), wat de meting tegenspreekt, en wat niet te beoordelen was. */
  const STATUS = { bevestigd: 'bevestigd', waarschijnlijk: 'aanwijzing', uitgesloten: 'tegengesproken', onwaarschijnlijk: 'onwaarschijnlijk', open: 'open' };
  function samenhangHtml(r) {
    if (!r) return '';
    const kop = '<h3 class="fc-nu vz-sectie">Samenhang</h3>';
    if (r.geen) return kop + '<div class="fc-uitleg vz-noot">Niet bepaald: ' + esc(r.geen) + '.</div>';
    const c = r.conclusie || { top: [], uitgesloten: [] };
    const bew = x => '<ul class="vz-bewijs">' + (x.bewijs || []).map(b => '<li class="' + (b.d > 0 ? 'voor' : 'tegen') + '">' + (b.d > 0 ? '▲ ' : '▼ ') + esc(b.t) + '</li>').join('') + '</ul>';
    let h = kop + (r.regel ? '<div class="fc-uitleg vz-noot vz-toestand">' + esc(r.regel) + '</div>' : '');
    h += !(r.gelezen || []).length
      ? '<div class="fc-uitleg vz-noot">Niets in samenhang te beoordelen: geen stuk van deze meting voldeed aan de voorwaarden. Dat zegt dus ook niet dat alles in orde is.</div>'
      : c.top.length
      ? c.top.map(x => '<div class="vz-sh vz-sh-' + esc(x.status) + '"><div><b>' + esc(x.naam) + '</b> <span class="vz-tag">' + STATUS[x.status] + '</span></div>' + bew(x) + '</div>').join('')
      : '<div class="fc-uitleg vz-noot">Geen verdenking. Wat de regels van het onderzoek in deze meting konden lezen, klopt.</div>';
    if (c.uitgesloten.length) h += '<details class="fc-plan vz-meer"><summary>Tegengesproken door de meting (' + c.uitgesloten.length + ')</summary>' +
      c.uitgesloten.map(x => '<div class="vz-sh vz-sh-uit"><b>' + esc(x.naam) + '</b>' + bew(x) + '</div>').join('') + '</details>';
    if (r.niet.length) h += '<details class="fc-plan vz-meer"><summary>Niet beoordeeld in deze meting (' + r.niet.length + ')</summary><ul class="vz-bewijs">' +
      r.niet.map(n => '<li><b>' + esc(n.titel) + '</b> — ' + esc(n.reden) + '</li>').join('') + '</ul></details>';
    return h;
  }

  /* Hoeveel monsters een sensor nodig heeft: dezelfde maat als de kop
     ("3 van 8 klaar"), dus uit plKernStatus — een trage sensor heeft er één
     nodig. Buiten de kernset de gewone maat. */
  function quotaFn(k, standaard) {
    const per = {};
    ((k && k.items) || []).forEach(i => { per[i.pid] = i.quota; });
    return pid => per[pid] || standaard;
  }

  /* ── Wat dit scherm zelf bijhoudt, voor de meetproef (#443) ──────
     De vraag voor de rit: geven de vaste grenzen op een gezonde auto te vaak
     oranje of rood? Dat is alleen te beantwoorden met getallen, dus elke
     uitslag telt mee en krijgt een logregel met de toestand erbij. maat()
     geeft ze aan een meetopdracht (APPMATEN in pidlane-opdracht.js). */
  const tel = { uitslagen: 0, opvallend: 0, maxOpvallend: 0, afwijkend: 0, ai: 0, besloten: 0,
                hergebruik: 0, rit: 0, langsteMs: null, pid: {} };
  function noteer(sam, info) {
    tel.uitslagen++;
    tel.opvallend += sam.opvallend;
    tel.afwijkend += sam.tel.afwijkend;
    tel.maxOpvallend = Math.max(tel.maxOpvallend, sam.opvallend);
    if (info.hergebruik) tel.hergebruik++;
    if (info.rit) tel.rit++;
    if (getal(info.ms)) tel.langsteMs = Math.max(tel.langsteMs || 0, info.ms);
    sam.rijen.forEach(r => { if (r.oordeel === 'afwijkend' || r.oordeel === 'let') tel.pid[r.pid] = (tel.pid[r.pid] || 0) + 1; });
    const opv = sam.rijen.filter(r => r.oordeel === 'afwijkend' || r.oordeel === 'let')
      .map(r => r.naam + ' ' + fmt(r.min) + '–' + fmt(r.max) + ' ' + r.eenheid + ' (' + LABEL[r.oordeel] + ', ' + r.buiten + '/' + r.n + ')');
    const kw = sam.rijen.find(r => r.pid === '0105' && r.n);
    try {
      log('Verzamelscherm — ' + (info.watVoor || 'analyse') + ': uitslag ' + (info.reden || '') +
          (info.bron ? ' uit ' + info.bron : (getal(info.ms) ? ' na ' + Math.round(info.ms / 1000) + ' s' : '')) +
          ', ' + (sam.rijen.length - sam.tel.nodata) + ' sensoren, ' +
          (opv.length ? 'valt op: ' + opv.join('; ') : 'niets opvallend') +
          (sam.samenhang && sam.samenhang.conclusie && sam.samenhang.conclusie.top.length
            ? ' — samenhang: ' + sam.samenhang.conclusie.top.map(x => x.naam + ' (' + x.status + ')').join(', ') : '') +
          ' — toestand: ' + (getal(info.rijSec) ? info.rijSec + ' s rijdend' : 'rijden onbekend') +
          (kw ? ', koelwater laatste ' + fmt(kw.laatste) + ' °C' : ''), opv.length ? 'warn' : 'info');
    } catch (e) { console.warn('PLVerzamel: logregel niet geschreven', e); }
  }
  function maat(naam) {
    const n = tel.uitslagen;
    switch (naam) {
      case 'verzamel-uitslagen':     return n || null;
      case 'verzamel-opvallend-max': return n ? tel.maxOpvallend : null;
      case 'verzamel-afwijkend':     return n ? tel.afwijkend : null;
      case 'verzamel-koelwater':     return n ? (tel.pid['0105'] || 0) : null;
      case 'verzamel-accu':          return n ? (tel.pid['0142'] || 0) : null;
      case 'verzamel-wacht-s':       return tel.langsteMs === null ? null : Math.round(tel.langsteMs / 1000);
      // Deze twee zijn null tot het geval zich voordeed: geen plan of geen rit
      // gedaan is "niet gemeten", geen 0 die als bevinding leest.
      case 'verzamel-hergebruik':    return tel.hergebruik || null;
      case 'verzamel-na-rit':        return tel.rit || null;
      case 'verzamel-ai-pct':        return tel.besloten ? Math.round(tel.ai * 100 / tel.besloten) : null;
      default: return null;
    }
  }

  /* ── Hoe ver is de meting, in procenten ────────────────────────────
     Vraagt de analyse om rijden, dan is de meting de ene helft en het rijden
     de andere (28-12-2026): de ring stond stilstaand op 100% met "0 van 90 s
     gereden" eronder. Boven de 99 komt hij niet: klaar is de uitslag zelf.
     t: {sec, eisSec, kern (0-1 of null), verstreken, minMs, rijSec, eisRij} */
  function voortgang(t) {
    const deel = (a, b) => b ? Math.max(0, Math.min(1, (a || 0) / b)) : 1;
    const meting = Math.min(deel(t.sec, t.eisSec), getal(t.kern) ? t.kern : 1, deel(t.verstreken, t.minMs));
    const alles = t.eisRij ? (meting + deel(t.rijSec, t.eisRij)) / 2 : meting;
    return Math.max(0, Math.min(99, Math.floor(alles * 100)));
  }

  /* ── De rit van zojuist als meting ─────────────────────────────────
     Een rit bewaart elke fase volledig (ritFaseData); pidHist houdt maar 120
     monsters per sensor, op een rit een paar minuten. Is er net gereden, dan
     ís die rit de meting: de uitslag komt uit de rit, en de poort hoeft niet
     nog eens over de laatste paar minuten. Hoe vers is vers: een half uur
     (#650, besluit 15-11-2026). Op 30-10 zat er na de rit 12 min stilstand en
     een herverbinding vóór het rapport; een kwartier was daarvoor te krap. Een
     herverbinding raakt de rit niet: alleen een nieuwe ritanalyse wist hem. */
  const RIT_GELDIG_MS = 30 * 60 * 1000;
  function ritVanZojuist(eis) {
    let b = null;
    try { b = plRitBron(); } catch (e) { console.warn('PLVerzamel: de rit van zojuist is niet leesbaar', e); return null; }
    if (!b || !getal(b.eind) || Date.now() - b.eind > RIT_GELDIG_MS) return null;
    if (eis && eis.rij && !(getal(b.rijSec) && b.rijSec >= eis.rij)) return null;
    return b;
  }

  // Na "🚗 Rijtest starten" weet de rit niet waar hij vandaan kwam. Dit wel:
  // stopRitAnalyse() vraagt het hier op (naRit) en de analyse begint opnieuw.
  let naRitVervolg = null;
  function naRit() {
    if (!naRitVervolg) return false;
    const f = naRitVervolg; naRitVervolg = null;
    setTimeout(() => { try { f(); } catch (e) { console.warn('PLVerzamel: de analyse na de rit startte niet', e); try { log('Analyse na de proefrit niet gestart: ' + ((e && e.message) || e), 'err'); } catch (e2) { console.warn(e2); } } }, 300);
    return true;
  }

  /* Opent het scherm en lost op met {door, ai, sam, sec, rijSec}.
     opts: {niveau, profiel, watVoor, klacht (voor het rapport), ai:false (geen AI-knop), aiTekst,
            naRit (functie die na een rijtest opnieuw begint), rijtest:false (geen rijtest-knop),
            maxMs (hoe lang hoogstens gemeten wordt),
            bron: {naam, hist, pids?, sec, rijSec} — een meting die er al is
            (een datalog, de ritfases): dan meteen de uitslag, zonder poort} */
  function meet(opts) {
    if (lopend) return lopend;
    const o = opts || {};
    const niveau = plMeetNiveau(o.niveau || 'normaal');
    const prof = (o.profiel === false) ? null : (o.profiel || window._laatstProfiel || null);
    const quota = KERN_REEKS_MIN;
    const eis = MEET_EIS[niveau] || MEET_EIS.normaal;
    // Een gegeven bron, of anders de rit van zojuist. Die laatste mag de klant
    // vervangen door opnieuw te meten; een datalog niet, die ís de vraag.
    let bron = o.bron || null;
    let ritBron = false;
    if (!bron && o.ritBron !== false) { bron = ritVanZojuist(eis); ritBron = !!bron; }
    // Net verzameld (binnen de bevestigingstermijn van de oude poort)? Dan
    // geen tien seconden opnieuw: één meting voor een heel plan.
    const vers = !bron && window._plVerzameld && (Date.now() - window._plVerzameld.ts) < MEET_BEVESTIGD_MS;

    lopend = new Promise(resolve => {
      // FASE 1 van de poort — de juiste sensoren aan. Zelfde stap als het
      // oude meetscherm (tot 13-10-2026); faalt hij, dan meten we wat er
      // aanstaat en zegt de samenvatting welke sensoren niets gaven.
      const aan = (!bron && prof && typeof ensurePIDsActive === 'function')
        ? Promise.resolve().then(() => ensurePIDsActive(prof)).catch(e => {
            console.warn('PLVerzamel: kernprofiel niet geactiveerd', e);
            try { log('Sensoren voor de meting niet aangezet (' + ((e && e.message) || e) + ') — het verzamelscherm meet wat er aanstaat', 'warn'); } catch (e2) { console.warn(e2); }
          })
        : Promise.resolve();

      let ov = document.getElementById('plVzOv');
      if (!ov) { ov = document.createElement('div'); ov.id = 'plVzOv'; document.body.appendChild(ov); }
      ov.className = 'plc-ov plc-boven g-vol kl-vol';
      ov.innerHTML =
        '<div class="fc-doos"><div class="fc-land laag g-weg" aria-hidden="true"></div>' +
          '<div class="fc-kop"><div class="fc-t cv-merk">Pid<span>Lane</span></div>' +
            '<button type="button" class="fc-x" data-a="annuleer" aria-label="Sluiten">' + plIcoon('kruis') + '</button></div>' +
          '<div class="cv-kop"><div class="fc-ring klein" id="plVzRing"></div>' +
            '<h2 class="cv-t" id="plVzKop">Data verzamelen</h2><div class="cv-sub" id="plVzSub"></div></div>' +
          '<div id="plVzKnoppen"></div>' +
          '<div class="vz-lijst" id="plVzLijst"></div>' +
        '</div>';
      ov.style.display = 'flex'; ov.scrollTop = 0;

      let verstreken = 0, laatsteTik = Date.now(), minMs = vers ? 0 : MIN_MS;
      // opts.maxMs: een rijmeting wacht langer, de klant moet nog instappen.
      let maxMs = getal(o.maxMs) ? o.maxMs : eis.sec * 1000 + KERN_MAX_WACHT_MS;
      // opts.rijtest:false — geen "Rijtest starten" (de ritanalyse met fases):
      // de meting zelf loopt door terwijl de klant rijdt (totaalcheck, 20-10).
      const rijtestMag = o.rijtest !== false;
      let staat = 'meten', tik = null, klaar = false, laatste = null, getekend = '', uitslagSam = null;

      // De eigen buffer (zie EIGEN_MAX) en de rijtijd van deze meting.
      const eigen = {}, gezien = {};
      const rij = { ms: 0, t: null, v: null };
      const kmh = (typeof MEET_RIJ_KMH !== 'undefined') ? MEET_RIJ_KMH : null;
      const gatMs = (typeof MEET_RIJ_GAT_MS !== 'undefined') ? MEET_RIJ_GAT_MS : null;
      const verzamel = () => {
        const upd = (typeof _pidLastUpd !== 'undefined' && _pidLastUpd) || {};
        const vals = (typeof pidVals !== 'undefined' && pidVals) || {};
        sensorPids().concat(['010D']).forEach(pid => {
          const t = upd[pid], v = vals[pid];
          if (!getal(t) || !getal(v) || gezien[pid] === t) return;
          gezien[pid] = t;
          const r = eigen[pid] || (eigen[pid] = []);
          if (!r.length || r[r.length - 1].t !== t) { r.push({ t, v }); if (r.length > EIGEN_MAX) r.shift(); }
          if (pid === '010D' && kmh !== null && gatMs !== null) rijTel(rij, t, v, kmh, gatMs);
        });
      };
      const histNu = () => bron ? (bron.hist || {}) : samenvoeg(appBron().hist, eigen);
      const meting = () => {
        const r = plMeetTekort(niveau, { sec: verstreken / 1000, rijSec: rij.t !== null ? rij.ms / 1000 : null });
        const k = prof ? plKernStatus(prof) : null;
        return { r, k };
      };
      const quotaVan = k => quotaFn(k, quota);
      const verbonden = () => (typeof connected !== 'undefined' && connected) || (typeof demoMode !== 'undefined' && demoMode);
      const samNu = () => bron ? vanBron(bron) : samenvatting(sensorPids(), Object.assign(appBron(), { hist: histNu() }));
      const histVoorRapport = (sam) => {
        const h = histNu(), uit = {};
        sam.rijen.map(r => r.pid).concat(PLRapport.TOESTAND_PIDS)
          .forEach(p => { if (h[p] && h[p].length) uit[p] = h[p].slice(); });
        return uit;
      };

      const sluit = (uit) => {
        if (klaar) return; klaar = true;
        if (tik) clearInterval(tik);
        ov.style.display = 'none'; ov.innerHTML = ''; ov.onclick = null;
        lopend = null;
        resolve(uit);
      };
      const uitkomst = (ai) => {
        const sam = uitslagSam || samNu();
        let sec, rijSec;
        if (bron) { sec = bron.sec; rijSec = bron.rijSec; }
        else { const m = laatste || meting(); sec = m.r.st.sec; rijSec = m.r.st.rijSec; }
        const res = { door: true, ai: !!ai, sam, sec, rijSec, bron: bron ? bron.naam : null, beperkt: window._meetBeperkt || '',
                      profiel: bron ? null : prof };
        // Het analyserapport (PLRapport) bouwt zijn tabellen en grafieken uit
        // deze meting: de reeksen zelf, en waarvoor en waarom er gemeten werd.
        window._plVerzameld = { sam, sec, rijSec, beperkt: res.beperkt, bron: res.bron, ts: Date.now(),
                                hist: histVoorRapport(sam), watVoor: o.watVoor || '', klacht: o.klacht || '', eisNaam: bron ? '' : eis.naam };
        window._plMeetBevestigd = Date.now();
        tel.besloten++; if (ai) tel.ai++;
        return res;
      };

      const knoppen = (html) => {
        if (getekend === html) return;
        getekend = html;
        document.getElementById('plVzKnoppen').innerHTML = html;
      };
      // De ring: tijdens het meten hoe ver het is, daarna hoeveel waarden opvallen.
      let ringStand = '';
      const ring = (o) => {
        const k = JSON.stringify(o); if (k === ringStand) return;
        ringStand = k; PLCheck.zetRing('plVzRing', o);
      };
      const tekenMeten = (m, sam) => {
        const st = m.r.st;
        const pct = voortgang({ sec: st.sec, eisSec: eis.sec, kern: m.k ? m.k.pctHaalbaar : null, verstreken, minMs, rijSec: st.rijSec, eisRij: eis.rij });
        const over = Math.max(0, Math.ceil((Math.max(eis.sec - st.sec, (minMs - verstreken) / 1000))));
        ring({ getal: pct + '%', eenheid: 'klaar', deel: pct });
        document.getElementById('plVzSub').innerHTML = 'Voor ' + esc(o.watVoor || 'deze analyse') + ' haal ik de sensoren binnen' +
          (m.k ? ': <b>' + m.k.gereed.length + ' van ' + m.k.haalbaar.length + '</b> zijn klaar' : '') +
          (over ? ' — nog zo’n ' + over + ' s.' : '.') +
          (sam.opvallend ? ' <b class="fc-let">' + sam.opvallend + ' waarde' + (sam.opvallend === 1 ? ' valt' : 'n vallen') + ' nu al op.</b>' : '') +
          (!m.r.rijTekort ? '' : rijtestMag ? '<br>Voor een ' + esc(eis.naam) + ' is rijden nodig; stilstaand loopt dat niet in.'
            : '<br>Rij gewoon weg: <b>' + Math.round(st.rijSec || 0) + ' van ' + eis.rij + ' s</b> gereden. Geen fases, geen route — ik stop vanzelf.');
        // Tijdens het meten op naam: een lijst die elke halve seconde herschikt
        // is niet te lezen. De kleur zegt al wat er opvalt.
        document.getElementById('plVzLijst').innerHTML = '<div class="fc-rijen">' + sam.rijen.slice()
          .sort((x, y) => String(x.naam).localeCompare(String(y.naam)))
          .map(r => rijHtml(r, quotaVan(m.k), false)).join('') + '</div>';
        const rit = rijtestMag && m.r.rijTekort && typeof openRitAnalyse === 'function';
        knoppen((rit ? '<button type="button" class="fc-k hoofd" data-a="rit">Proefrit starten</button>' : '') +
                '<button type="button" class="fc-k" data-a="nu">Nu bekijken met wat er is</button>' +
                '<button type="button" class="fc-k vz-ter" data-a="annuleer">Annuleren</button>');
      };
      const tekenUitslag = (st, k, sam, rijTekort) => {
        const sec = getal(st.sec) ? Math.round(st.sec) : 0, min = Math.floor(sec / 60), s = sec % 60;
        const duur = min ? min + ':' + String(s).padStart(2, '0') + ' min' : sec + ' s';
        const gemeten = sam.rijen.length - sam.tel.nodata;
        const beperkt = !bron && window._meetBeperkt;
        document.getElementById('plVzKop').textContent = beperkt ? 'Data verzameld, met beperking' : 'Data verzameld';
        ring(sam.opvallend ? { getal: sam.opvallend, eenheid: sam.opvallend === 1 ? 'waarde' : 'waarden', soort: sam.tel.afwijkend ? 'rood' : 'oranje' }
          : beperkt ? { ic: 'lampje', soort: 'oranje' } : { ic: 'vink', soort: 'groen' });
        document.getElementById('plVzSub').innerHTML =
          '<b>' + gemeten + '</b> sensor' + (gemeten === 1 ? '' : 'en') + ' gemeten over <b>' + duur + '</b>' +
          (st.rijSec ? ', waarvan ' + Math.round(st.rijSec) + ' s gereden' : '') +
          (bron ? ' — ' + esc(bron.naam || 'een eerdere meting') : '') + '. ' +
          (sam.opvallend ? '<b class="fc-let">' + sam.opvallend + ' waarde' + (sam.opvallend === 1 ? ' valt' : 'n vallen') + ' op</b> — die staan bovenaan.'
                         : 'Geen waarde buiten het gebruikelijke bereik.') +
          (beperkt ? '<br><b class="fc-let">' + esc(window._meetBeperkt) + '</b>' : '');
        const sectie = (titel, filter, open) => {
          const g = sam.rijen.filter(filter);
          if (!g.length) return '';
          const inhoud = g.map(r => rijHtml(r, quotaVan(k), true)).join('');
          return open ? '<h3 class="fc-nu vz-sectie">' + titel + ' (' + g.length + ')</h3><div class="fc-rijen">' + inhoud + '</div>'
                      : '<details class="fc-plan vz-meer"><summary>' + titel + ' (' + g.length + ')</summary><div class="fc-rijen">' + inhoud + '</div></details>';
        };
        document.getElementById('plVzLijst').innerHTML =
          samenhangHtml(sam.samenhang) +
          sectie('Valt op', r => r.oordeel === 'afwijkend' || r.oordeel === 'let', true) +
          (sam.opvallend ? '<div class="fc-uitleg vz-noot">Opvallend is een vlag op vaste grenzen, nog geen defect. Of het in deze toestand van de motor normaal is, weegt de AI.</div>' : '') +
          sectie('Meting twijfelachtig', r => r.oordeel === 'meetfout' || r.oordeel === 'twijfel', true) +
          sectie('Binnen het gebruikelijke bereik', r => r.oordeel === 'ok', false) +
          sectie('Geen data', r => r.oordeel === 'nodata', false);
        const rit = rijtestMag && rijTekort && typeof openRitAnalyse === 'function';
        // Langer meten kan alleen live. De rit van zojuist mag de klant
        // vervangen door een verse meting; een datalog of ritrapport niet.
        const verder = !bron ? '<button type="button" class="fc-k" data-a="langer">Langer meten</button>'
                     : (ritBron ? '<button type="button" class="fc-k" data-a="opnieuw">Opnieuw meten</button>' : '');
        knoppen((o.ai === false ? '<button type="button" class="fc-k hoofd" data-a="door">Verder</button>'
                                : '<button type="button" class="fc-k hoofd" data-a="ai">' + esc(o.aiTekst || 'Laat de AI dit onderzoeken') + '</button>') +
                (rit ? '<button type="button" class="fc-k" data-a="rit">Proefrit starten</button>' : '') +
                verder +
                '<button type="button" class="fc-k vz-ter" data-a="annuleer">' + (o.ai === false ? 'Annuleren' : 'Sluiten zonder AI') + '</button>');
      };

      const naarUitslag = (reden) => {
        staat = 'uitslag';
        if (bron) {
          // De bron ís de meting; een beperking van een vórige live meting
          // hoort niet in dit rapport.
          try { delete window._meetBeperkt; } catch (e) { console.warn('Oude meetbeperking niet opgeruimd', e); }
          uitslagSam = samNu();
          tekenUitslag({ sec: bron.sec, rijSec: bron.rijSec }, null, uitslagSam, false);
          noteer(uitslagSam, { watVoor: o.watVoor, reden: 'klaar', bron: bron.naam, rit: ritBron || !!bron.rit, rijSec: bron.rijSec });
          return;
        }
        const m = laatste || meting();
        // "Nu bekijken" terwijl de poort al gehaald is, is gewoon klaar.
        if (reden === 'nu' && m.r.ok && !(m.k && m.k.compleet === false)) reden = 'klaar';
        if (reden === 'klaar') { try { delete window._meetBeperkt; } catch (e) { console.warn('Oude meetbeperking niet opgeruimd', e); } }
        else if (reden === 'los') window._meetBeperkt = 'verbinding verbroken tijdens het verzamelen';
        else {
          const t = (m.r.tekort || []).slice();
          if (m.k && m.k.stil && m.k.stil.length) t.push('geen data van ' + m.k.stil.map(i => i.naam).join(', '));
          window._meetBeperkt = t.length ? t.join('; ') : 'meting vroegtijdig gestopt';
        }
        uitslagSam = metSamenhang(samNu(), histNu());
        tekenUitslag(m.r.st, m.k, uitslagSam, m.r.rijTekort);
        noteer(uitslagSam, { watVoor: o.watVoor, reden, ms: verstreken, hergebruik: vers && verstreken < MIN_MS, rijSec: m.r.st.rijSec });
      };

      const start = () => {
        laatsteTik = Date.now();
        if (bron) { naarUitslag('klaar'); return; }
        stap();
        tik = setInterval(stap, TIK_MS);
      };

      ov.onclick = (e) => {
        const b = e.target && e.target.closest ? e.target.closest('[data-a]') : null;
        if (!b) return;
        const a = b.getAttribute('data-a');
        if (a === 'annuleer') {
          if (staat === 'uitslag') tel.besloten++;
          try { log('Verzamelscherm gesloten zonder analyse', 'info'); } catch (e2) { console.warn(e2); }
          sluit({ door: false, ai: false });
        }
        else if (a === 'ai') sluit(uitkomst(true));
        else if (a === 'door') sluit(uitkomst(false));
        else if (a === 'nu') naarUitslag('nu');
        else if (a === 'langer') {
          staat = 'meten'; getekend = '';
          document.getElementById('plVzKop').textContent = '📡 Data verzamelen';
          minMs = verstreken + KERN_VERLENG_MS; maxMs = Math.max(maxMs, minMs);
        }
        else if (a === 'opnieuw') {
          // Van de rit van zojuist naar een verse, live meting.
          bron = null; ritBron = false; staat = 'meten'; getekend = ''; uitslagSam = null;
          verstreken = 0; minMs = MIN_MS;
          document.getElementById('plVzKop').textContent = '📡 Data verzamelen';
          const go = (prof && typeof ensurePIDsActive === 'function') ? Promise.resolve().then(() => ensurePIDsActive(prof)).catch(e2 => console.warn('PLVerzamel: kernprofiel niet geactiveerd', e2)) : Promise.resolve();
          go.then(() => { if (!klaar) start(); });
        }
        else if (a === 'rit') {
          naRitVervolg = (typeof o.naRit === 'function') ? o.naRit : null;
          sluit({ door: false, ai: false, rit: true });
          try { openRitAnalyse(eis === MEET_EIS.kortrit ? '2min' : '10min'); }
          catch (e2) { naRitVervolg = null; try { log('Proefrit niet gestart: ' + ((e2 && e2.message) || e2), 'err'); } catch (e3) { console.warn(e3); } }
        }
      };

      const stap = () => {
        if (klaar) return;
        const nu = Date.now();
        // Alleen zichtbare tijd telt: een app op de achtergrond meet niet (§16).
        if (typeof document.visibilityState === 'undefined' || document.visibilityState !== 'hidden') verstreken += nu - laatsteTik;
        laatsteTik = nu;
        if (staat !== 'meten') return;
        if (!bron) verzamel();
        laatste = meting();
        const f = fase({ verbonden: verbonden(), ok: laatste.r.ok, kernCompleet: laatste.k ? laatste.k.compleet : null,
                         verstreken, minMs, maxMs });
        if (f === 'meten') tekenMeten(laatste, samNu());
        else naarUitslag(f);
      };
      aan.then(() => { if (!klaar) start(); });
    });
    return lopend;
  }

  /* Seconden rijdend in een snelheidsreeks [{t, v}], met dezelfde drempels
     als de meetpoort (MEET_RIJ_KMH, MEET_RIJ_GAT_MS in pidlane-fuel.js). Geen
     reeks = null: niet gemeten is geen 0. Voor elke bron dezelfde maat. */
  function rijSecUit(reeks) {
    if (!reeks || !reeks.length) return null;
    let ms = 0;
    for (let i = 1; i < reeks.length; i++) {
      const gat = reeks[i].t - reeks[i - 1].t;
      if (gat <= 0 || gat > MEET_RIJ_GAT_MS) continue;
      if (reeks[i].v >= MEET_RIJ_KMH && reeks[i - 1].v >= MEET_RIJ_KMH) ms += gat;
    }
    return Math.round(ms / 1000);
  }

  /* De samenhang (#446) aan een samenvatting hangen: PLSamenhang leest
     dezelfde reeksen als een monteur — eerst de toestand, dan de regels van
     het volledig onderzoek op de stukken waar ze gelden. */
  function metSamenhang(sam, hist) {
    if (!sam) return sam;
    try {
      sam.samenhang = PLSamenhang.leesApp(hist || {});
      sam.samenhangTekst = PLSamenhang.promptBlok(sam.samenhang);
    } catch (e) { console.warn('PLVerzamel: de samenhang is niet bepaald (#446) — het scherm en de AI krijgen alleen de getallen', e); }
    return sam;
  }

  /* WAT DE MEETFASE AAN DE AI-HAAK DOORGEEFT (20-10-2026). De vijfde
     parameter van apiFetch() — de aanlevering, #188 — werd op elke plek met
     de hand opgeschreven, en het profiel daarin met de hand overgetikt van de
     regel waarin gemeten werd. Dat liep uit de pas: de oorzaakanalyse mat de
     selectie (`profiel:false`) en beloofde de AI een dekking over het
     emissieprofiel. Hier komt het profiel uit de meting zelf; alleen een
     meting uit een gegeven bron (datalog, rit) heeft er geen, en die mag het
     noemen. `zichtbaar` is wat promptBlok() de AI liet zien: daarover gaat
     het kwaliteitsoordeel van de aanlevering, zodat geen aanroeper er een
     eigen DATAKWALITEIT-blok naast hoeft te plakken. */
  function aanlevering(uit, vraag, profiel) {
    const a = { vraag: String(vraag || '').trim() || null };
    const p = (uit && uit.profiel) || (uit && uit.bron ? profiel : null) || null;
    if (p) a.profiel = p;
    const rijen = (uit && uit.sam && Array.isArray(uit.sam.rijen)) ? uit.sam.rijen : [];
    const zichtbaar = rijen.map(r => r && r.pid).filter(Boolean);
    if (zichtbaar.length) a.zichtbaar = zichtbaar;
    return a;
  }

  /* De samenvatting van een gegeven bron ({hist, pids?}), zoals het scherm
     hem toont. Voor een rapport dat de bron zelf heeft (het ritrapport). */
  function vanBron(b) {
    if (!b) return null;
    const pids = (b.pids && b.pids.length) ? b.pids
      : Object.keys(b.hist || {}).filter(p => (b.hist[p] || []).length && isReportableSensor(p));
    return metSamenhang(samenvatting(pids, Object.assign(appBron(), { hist: b.hist || {} })), b.hist);
  }

  /* Reeksen per PID uit een lijst van momentopnames, zoals de klimaatcheck
     en de caravan die bijhouden: [{t, rpm, coolant, …}] met een sleutel→PID-
     tabel. Puur. */
  function histUit(monsters, sleutels) {
    const h = {};
    (monsters || []).forEach(m => {
      Object.keys(sleutels).forEach(k => {
        const v = m && m[k];
        if (getal(v)) (h[sleutels[k]] || (h[sleutels[k]] = [])).push({ t: m.t, v });
      });
    });
    return h;
  }

  window.PLVerzamel = { MIN_MS, RIT_GELDIG_MS, EIGEN_MAX, rijTel, samenvoeg, toestandUit, beoordeel, samenvatting, promptBlok, aanlevering, fase, voortgang, meet, naRit, maat, histUit, vanBron, rijSecUit, metSamenhang,
    open: function () { return !!lopend; } };
})();
