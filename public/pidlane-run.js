/* ═══════════════════════════════════════════════════════════════════
   pidlane-run.js — vierde chip in de topbar: wat draait er nu?
   ───────────────────────────────────────────────────────────────────
   WAAROM DIT BESTAAT

   Er lopen vijf dingen op de achtergrond die de gebruiker aan of uit kan
   zetten, en geen van vijf is van buiten te zien:

     rit-monitor     PLMon         merkt afwijkingen op tijdens het rijden
     bulk-recorder   PLBulk        neemt alles op, 1 Hz
     waakronde       PLWaak        loopt sensoren langs op stille storingen
     caravan-modus   caravanActive gewichts- en vermogensmeting
     rit-analyse     ritActive     fasenmeting van tien minuten

   De waakronde kon aanstaan zonder dat er ergens iets van bleek. De
   bulk-recorder had een eigen scherm, de rit-monitor een knop op zijn
   eigen pane, caravan en rit-analyse zaten in hun sheet. Vijf plekken
   voor één vraag: draait er nu iets, en wat?

   Deze chip beantwoordt die vraag met een kleur. Groen = er loopt iets.

   SCHAKELAARS TEGENOVER SESSIES

   De eerste drie zijn echte schakelaars: aan, uit, klaar. De laatste
   twee zijn sessies met fasen. stopCaravan() maakt meteen het rapport en
   stopRitAnalyse() breekt de fasenreeks af — halverwege uitzetten gooit
   een lopende meting weg. Vandaar de bevestiging bij het stoppen, en
   alleen daar; aanzetten mag zonder.

   HOE DE STAAT WORDT GELEZEN — LET OP

   caravanActive en ritActive zijn top-level `let` in een klassiek script
   zonder IIFE. Die staan in script-scope, niet op window:

     typeof caravanActive !== 'undefined'   werkt
     window.caravanActive                   is ALTIJD undefined

   Wie het paneel op die tweede vorm bouwt, krijgt vijf schakelaars die
   permanent op uit staan en merkt dat pas in de auto. Alle leesfuncties
   hieronder gebruiken daarom de bare naam in een try.

   Dit scherm stuurt alleen bestaande functies aan. Het wrapt niets en
   houdt geen eigen staat bij: wat je ziet is uit de bron gelezen op het
   moment van tekenen.
   ═══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const RUN_VERSIE = '1.0 (21-08-2026)';

  let _tikker = null;      // ververst de dot terwijl de app openstaat
  let _open = false;

  // ── staat lezen ───────────────────────────────────────────────────
  // Elke lezer geeft {aan, uit, detail} of null als de module ontbreekt.
  // null is iets anders dan uit: een ontbrekende module hoort niet als
  // "staat uit" getoond te worden, want dan lijkt hij aanzetbaar.

  function _monitor() {
    if (typeof PLMon === 'undefined' || !PLMon) return null;
    const vanzelf = !!PLMon.vanzelf, stil = typeof PLMon.stil === 'function' && PLMon.stil();
    const gewenst = !!PLMon.userAan || vanzelf;
    const draait = !!PLMon.active;
    return {
      aan: gewenst,
      draait: draait,
      stil: stil,          // loopt mee zonder iets in beeld (26-12-2026)
      detail: gewenst
        ? (stil ? 'let vanzelf op, nog niets gezien' : draait ? 'kijkt mee' : 'aan, maar wacht op een verbinding')
        : 'uit'
    };
  }

  function _bulk() {
    if (typeof PLBulk === 'undefined' || !PLBulk || typeof PLBulk.status !== 'function') return null;
    let s = {};
    try { s = PLBulk.status() || {}; } catch (e) { return null; }
    return {
      aan: !!s.actief,
      draait: !!s.actief && !s.gepauzeerd,
      detail: !s.actief ? 'uit'
        : (s.gepauzeerd ? 'gepauzeerd — ' + (s.regels || 0) + ' regels'
                        : 'neemt op — ' + (s.regels || 0) + ' regels')
    };
  }

  function _waak() {
    if (typeof PLWaak === 'undefined' || !PLWaak || typeof PLWaak.actief !== 'function') return null;
    let aan = false, bevindingen = 0;
    try { aan = !!PLWaak.actief(); } catch (e) { return null; }
    try { bevindingen = (PLWaak.bevindingen() || []).length; } catch(e){ console.warn('PLWaak.bevindingen mislukt:', e); }
    return {
      aan: aan,
      draait: aan,
      detail: !aan ? 'uit' : (bevindingen ? bevindingen + ' sensor(en) om in de gaten te houden' : 'loopt rond, niets bijzonders')
    };
  }

  function _caravan() {
    let aan;
    try { aan = (typeof caravanActive !== 'undefined') ? !!caravanActive : undefined; } catch (e) { aan = undefined; }
    if (aan === undefined) return null;
    return { aan: aan, draait: aan, detail: aan ? 'rit loopt' : 'uit', sessie: true };
  }

  function _rit() {
    let aan;
    try { aan = (typeof ritActive !== 'undefined') ? !!ritActive : undefined; } catch (e) { aan = undefined; }
    if (aan === undefined) return null;
    return { aan: aan, draait: aan, detail: aan ? 'fasenmeting loopt' : 'uit', sessie: true };
  }

  // De volgorde hier is de volgorde in het paneel: eerst wat je tijdens
  // een gewone rit aanzet, dan de twee die een meting starten.
  const ITEMS = [
    { id: 'monitor', icoon: 'radar', naam: 'Let op tijdens het rijden', uitleg: 'waarschuwt als er iets afwijkt',    lees: _monitor,  schakel: _schakelMonitor },
    { id: 'bulk',    icoon: 'opname',  naam: 'Alles opnemen', uitleg: 'neemt elke seconde alle sensoren op',        vanaf: 'kenner', lees: _bulk,     schakel: _schakelBulk },
    { id: 'waak',    icoon: 'kijker', naam: 'Waakronde',      uitleg: 'loopt stille sensoren langs op storingen',   vanaf: 'garage', lees: _waak,     schakel: _schakelWaak },
    { id: 'caravan', icoon: 'caravan', naam: 'Caravan-modus',  uitleg: 'meet trekgewicht en vermogen — hele rit',    lees: _caravan,  schakel: _schakelCaravan },
    { id: 'rit',     icoon: 'route', naam: 'Proefrit',       uitleg: 'fasenmeting van ongeveer tien minuten',      lees: _rit,      schakel: _schakelRit }
  ];

  // ── schakelen ─────────────────────────────────────────────────────
  // Elke schakelfunctie roept alleen bestaande app-functies aan. Er wordt
  // hier niets nagebouwd: gaat er iets mis in de onderliggende module, dan
  // hoort die zijn eigen melding te geven.

  function _schakelMonitor() {
    if (typeof toggleRitMonitor !== 'function') return 'Let op is niet beschikbaar';
    toggleRitMonitor();
    return null;
  }

  function _schakelBulk() {
    const s = _bulk();
    if (!s) return 'Opnemen is niet beschikbaar';
    try {
      if (s.aan) PLBulk.stop(); else PLBulk.start();
    } catch (e) { return 'Opnemen: ' + (e.message || e); }
    return null;
  }

  function _schakelWaak() {
    if (typeof PLWaak === 'undefined' || typeof PLWaak.schakel !== 'function') return 'Waakronde is niet beschikbaar';
    try { PLWaak.schakel(); } catch (e) { return 'Waakronde: ' + (e.message || e); }
    return null;
  }

  function _schakelCaravan() {
    const s = _caravan();
    if (!s) return 'Caravan-modus is niet beschikbaar';
    if (s.aan) {
      if (typeof stopCaravan !== 'function') return 'stopCaravan ontbreekt';
      try { stopCaravan(); } catch (e) { return 'Caravan: ' + (e.message || e); }
    } else {
      if (typeof startCaravan !== 'function') return 'startCaravan ontbreekt';
      try { startCaravan(); } catch (e) { return 'Caravan: ' + (e.message || e); }
    }
    return null;
  }

  function _schakelRit() {
    const s = _rit();
    if (!s) return 'Proefrit is niet beschikbaar';
    if (s.aan) {
      if (typeof stopRitAnalyse !== 'function') return 'stopRitAnalyse ontbreekt';
      try { stopRitAnalyse(); } catch (e) { return 'Proefrit: ' + (e.message || e); }
    } else {
      if (typeof startRitAnalyse !== 'function') return 'startRitAnalyse ontbreekt';
      try { startRitAnalyse(); } catch (e) { return 'Proefrit: ' + (e.message || e); }
    }
    return null;
  }

  // ── verbinding ────────────────────────────────────────────────────
  // Caravan en rit-analyse starten zelf niet zonder adapter (allebei via
  // preAnalysisCheck). Dat vooraf tonen scheelt een toast die niets uitlegt.
  function _verbonden() {
    try {
      const c = (typeof connected !== 'undefined') && connected;
      const d = (typeof demoMode !== 'undefined') && demoMode;
      return !!(c || d);
    } catch (e) { return false; }
  }

  // ── de dot ────────────────────────────────────────────────────────
  function _loopt() {
    const uit = [];
    ITEMS.forEach(function (it) {
      let s = null;
      try { s = it.lees(); } catch(e){ console.warn('it.lees mislukt:', e); }
      if (s && s.draait) uit.push({ naam: it.naam, stil: !!s.stil });
    });
    return uit;
  }

  function verversDot() {
    const dot = document.getElementById('rdot');
    if (!dot) return;
    const loopt = _loopt(), n = loopt.length;
    dot.className = 'tdot' + (n ? ' g' : '');
    const chip = document.getElementById('runChip');
    if (chip) chip.title = n ? n + ' achtergrondtaak/taken actief' : 'Niets actief op de achtergrond';
    const sub = document.getElementById('runSub');
    if (sub) sub.textContent = n ? loopt.map(function (x) { return x.naam; }).join(', ') : 'er loopt niets';
    // Zelfde telling op de samengevoegde systeem-chip — anders is een actieve
    // achtergrondtaak onzichtbaar zolang het statusvenster dicht is.
    const sysTel = document.getElementById('sysTel');
    // Let op dat vanzelf en stil meekijkt telt niet mee: dat hoort er niet bij te staan.
    const luid = loopt.filter(function (x) { return !x.stil; }).length;
    if (sysTel) sysTel.textContent = luid ? String(luid) : '';
    _loopRegels();
  }

  /* Recorder en Let op als regel in het statusvenster, en de rode stip op de
     knop zolang er een opname loopt (28-12-2026, #811). Tot die datum zweefden
     ze rechtsonder over de knoppen van Home. */
  function _loopRegels() {
    const zet = function (id, tekst) {
      const rij = document.getElementById(id), sub = document.getElementById(id + 'Sub');
      if (rij) rij.hidden = !tekst;
      if (sub && tekst) sub.textContent = tekst;
    };
    let b = null, m = null;
    try { b = typeof PLBulk !== 'undefined' && PLBulk ? PLBulk.status() : null; } catch (e) { console.warn('PLRun: recorder onleesbaar', e); }
    try { m = window.PLVisPaneel && window.letopInvoer ? PLVisPaneel.letopModel(window.letopInvoer()) : null; } catch (e) { console.warn('PLRun: Let op onleesbaar', e); }
    zet('recChip', b && b.actief ? opnameTekst(b, Date.now()) : '');
    zet('letopChip', m ? m.tekst.replace('Let op · ', '') : '');
    const stip = document.getElementById('sysRec');
    if (stip) {
      stip.hidden = !(b && b.actief);
      stip.className = 'g-rec' + (b && b.gepauzeerd ? ' pauze' : '');
    }
  }
  // Puur: "5:06 · 306 regels", of "gepauzeerd · 306 regels".
  function opnameTekst(b, nu) {
    const s = Math.max(0, Math.floor((nu - b.gestart) / 1000)), u = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), nul = function (x) { return ('0' + x).slice(-2); };
    return (b.gepauzeerd ? 'gepauzeerd' : (u ? u + ':' + nul(m) : m) + ':' + nul(s % 60)) + ' · ' + (b.regels || 0) + ' regels';
  }

  /* Hoort deze regel op dit niveau? (26-12-2026) Wat loopt staat er altijd:
     anders draait er iets dat je niet meer uit kunt zetten. */
  function _zichtbaar(it) {
    if (!it.vanaf) return true;
    let s = null;
    try { s = it.lees(); } catch(e){ console.warn('it.lees mislukt:', e); }
    if (s && s.aan) return true;
    return !(typeof PLNav !== 'undefined' && PLNav && typeof PLNav.vanaf === 'function') || PLNav.vanaf(it.vanaf);
  }

  // ── het paneel ────────────────────────────────────────────────────
  function _regel(it) {
    let s = null;
    try { s = it.lees(); } catch(e){ console.warn('it.lees mislukt:', e); }
    const ontbreekt = !s;
    const aan = !!(s && s.aan);
    const geblokkeerd = !!(s && s.sessie && !aan && !_verbonden());
    const knopTekst = ontbreekt ? 'n.v.t.' : (aan ? 'AAN' : 'UIT');
    const detail = ontbreekt ? 'module niet geladen'
      : (geblokkeerd ? 'verbind eerst een adapter' : (s.detail || ''));

    return '<div class="fc-rij plc-los"><span class="fc-s">' + PLCheck.ic(it.icoon) + '</span>' +
             '<span>' + it.naam + '<small>' + it.uitleg + '</small><small class="' + (aan ? 'fc-ok' : 'fc-nvt') + '">' + detail + '</small></span>' +
             '<button type="button" class="chip' + (aan ? ' on' : '') + '" ' + (ontbreekt || geblokkeerd ? 'disabled' : 'onclick="PLRun.schakel(\'' + it.id + '\')"') + '>' + knopTekst + '</button></div>';
  }

  /* ── Weergave-schakelaars (#123) ──────────────────────────────────
     Bewust een EIGEN blok en niet een zesde regel in ITEMS. Alles in die lijst
     draait op de achtergrond en kost buscapaciteit — dat staat er letterlijk
     boven. De bevindingenbalk doet geen van beide: hij bepaalt alleen of de
     balk in de live view verschijnt, en de engine eronder draait door, ook als
     hij uit staat. Hem tussen de vijf zetten zou die zin onwaar maken voor één
     regel, en dat is precies het soort dubbele betekenis dat hier al drie keer
     een bug is geweest.

     De knop-id's zijn die van het oude kebab-menu-item. bevindingenMenuBij() in
     pidlane-correlatie.js zet daar de 'on'-klasse op; door ze te hergebruiken
     verhuist de schakelaar zonder dat die module iets hoeft te weten. */
  function _weergaveBlok() {
    let aan = true;
    try { if (typeof bevindingenAan === 'function') aan = !!bevindingenAan(); }
    catch (e) { console.warn('bevindingenAan() mislukt:', e); }
    if (typeof bevindingenZet !== 'function') return '';
    // PLRun.teken() erachteraan: bevindingenZet() zet de knopklasse, en dit blok
    // hoort meteen mee te kleuren in plaats van bij de volgende tikkerronde (4 s).
    return '<h3 class="fc-nu">In beeld</h3><div class="fc-rijen"><div class="fc-rij plc-los"><span class="fc-s">' + PLCheck.ic('ketting') + '</span>' +
               '<span>Bevindingenbalk<small>samenhang tussen sensoren, in de live view</small>' +
                 '<small>staat de balk uit, dan krijgt de AI ze nog steeds mee</small></span></div></div>' +
               '<div class="plc-keus"><button type="button" class="plc-keus-knop' + (aan ? ' aan' : '') + '" id="bevAanBtn" onclick="bevindingenZet(true);PLRun.teken()">Aan</button>' +
                 '<button type="button" class="plc-keus-knop' + (aan ? '' : ' aan') + '" id="bevUitBtn" onclick="bevindingenZet(false);PLRun.teken()">Uit</button></div>';
  }

  function teken() {
    const box = document.getElementById('runLijst');
    if (!box) return;
    box.innerHTML = ITEMS.filter(_zichtbaar).map(_regel).join('');
    const n = box.querySelectorAll('.chip.on').length;
    PLCheck.zetRing('runRing', { getal: String(n), eenheid: 'actief', soort: n ? 'groen' : '' });
    const weer = document.getElementById('runWeergave');
    if (weer) {
      weer.innerHTML = _weergaveBlok();
      // De knoppen zijn zojuist opnieuw gemaakt; de 'on'-klasse zet de eigenaar.
      try { if (typeof bevindingenMenuBij === 'function') bevindingenMenuBij(); }
      catch (e) { console.warn('bevindingenMenuBij() mislukt:', e); }
    }
    verversDot();
  }

  function open() {
    let ov = document.getElementById('runOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'runOv';
      PLCheck.ov(ov); ov.style.zIndex = '9976';
      ov.innerHTML = PLCheck.pagina(PLCheck.kop({ getal: '0', eenheid: 'actief', titel: 'Wat draait er nu', sluit: 'PLRun.sluit()',
        tekst: 'Alles hieronder loopt op de achtergrond en kost buscapaciteit. Wat uit staat, meet niet mee.' }) +
        '<div class="fc-rijen" id="runLijst"></div><div id="runWeergave"></div>');
      ov.querySelector('.fc-ring').id = 'runRing';
      document.body.appendChild(ov);
    }
    ov.style.display = 'flex';
    _open = true;
    teken();
  }

  function sluit() {
    const ov = document.getElementById('runOv');
    if (ov) ov.style.display = 'none';
    _open = false;
    verversDot();
  }

  /* De waakronde zet de garagemodus aan (27-10-2026). Zijn
     uitkomst (de bevindingen) staat bij het vakgereedschap; zonder
     garagemodus draait er iets waarvan je het resultaat niet terugvindt.
     Alleen bij aanzetten, en nooit terug uit: dat blijft een keuze in Meer.
     `voor` is de staat vóór de tik; het aanzetten zelf kan asynchroon zijn,
     dus "stond uit en de schakelaar gaf geen fout" is het teken. */
  // Sinds 26-12-2026 alleen de waakronde: de bulk-recorder hoort vanaf Kenner bij Opnemen en heeft zijn eigen venster.
  const MET_GARAGE = ['waak'];
  function garageNodig(id, voor, garageAan) {
    if (MET_GARAGE.indexOf(id) < 0 || garageAan) return false;
    return !!voor && !voor.aan;
  }

  function schakel(id) {
    const it = ITEMS.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    let s = null;
    try { s = it.lees(); } catch(e){ console.warn('it.lees mislukt:', e); }

    // Een sessie afbreken gooit een lopende meting weg — daar hoort een
    // vraag bij. Aanzetten niet: dat kost hooguit buscapaciteit.
    if (s && s.sessie && s.aan) {
      const ok = window.confirm(it.naam + ' nu stoppen?\n\nDe meting die loopt wordt afgebroken en telt niet meer mee.');
      if (!ok) return;
    }

    let fout = null;
    try { fout = it.schakel(); } catch (e) { fout = it.naam + ': ' + (e.message || e); }
    if (fout) { try { showToast(fout); } catch(e){ /* stil: melding mag nooit de stroom breken */ } }
    else if (typeof PLNav !== 'undefined' && PLNav && typeof PLNav.zetGarage === 'function') {
      let gAan = true;
      try { gAan = !!PLNav.garage(); } catch (e) { console.warn('PLRun: garagemodus niet te lezen', e); }
      if (garageNodig(id, s, gAan)) {
        try { PLNav.zetGarage(true); } catch (e) { console.warn('PLRun: garagemodus niet aan te zetten', e); }
      }
    }

    // De onderliggende modules doen hun werk soms asynchroon (caravan doet
    // een preAnalysisCheck met een dialoog). Twee keer tekenen vangt dat op
    // zonder een eigen wachtlus te bouwen.
    teken();
    setTimeout(teken, 700);
  }

  function tikker() {
    if (_tikker) return;
    var t = function () {
      try {
        verversDot();
        if (_open) teken();
      } catch(e){ console.warn('teken mislukt:', e); }
    };
    // Schermtimer (PLRust, #691): alleen de stip en het paneel.
    _tikker = window.PLRust ? PLRust.elke(4000, t, 'run-stip') : setInterval(t, 4000);
    // De looptijd van de recorder telt per seconde, maar alleen zolang het
    // statusvenster open staat.
    const venster = function () { const d = document.getElementById('tprDetail'); if (d && d.classList.contains('open')) verversDot(); };
    if (window.PLRust) PLRust.elke(1000, venster, 'statusvenster'); else setInterval(venster, 1000);
  }

  // De chip zelf zit in index.html, naast de andere drie. Zodra de DOM er
  // staat kleuren we hem voor het eerst.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { verversDot(); tikker(); });
  } else {
    verversDot(); tikker();
  }

  window.openRunPaneel = open;
  window.PLRun = {
    open: open,
    sluit: sluit,
    schakel: schakel,
    teken: teken,
    verversDot: verversDot,
    staat: function () {
      const uit = {};
      ITEMS.forEach(function (it) {
        let s = null;
        try { s = it.lees(); } catch(e){ console.warn('it.lees mislukt:', e); }
        uit[it.id] = s ? { aan: !!s.aan, draait: !!s.draait, stil: !!s.stil, detail: s.detail } : null;
      });
      return uit;
    },
    versie: RUN_VERSIE,
    _kern: { garageNodig: garageNodig, opnameTekst: opnameTekst, zichtbaar: function (id) { return _zichtbaar(ITEMS.filter(function (x) { return x.id === id; })[0]); } }
  };

  try { if (typeof btDiag === 'function') btDiag('pidlane-run.js geladen — ' + RUN_VERSIE, 'info'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
})();
