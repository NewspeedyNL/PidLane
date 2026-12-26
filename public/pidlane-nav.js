/* ═══════════════════════════════════════════════════════════════════
   pidlane-nav.js — PLNav: onderbalk, startscherm en garagemodus
   ───────────────────────────────────────────────────────────────────
   WAAROM DIT BESTAAT (29-09-2026)

   Een evaluatie van de app zei: te veel wegen naar dezelfde functies, en
   juist de belangrijke zitten verstopt. Nageteld waren het 59 ingangen op
   tien plekken, met vijf wegen naar foutcodes en het rapport — waar de
   klant voor betaalt — alleen achter ☰. Het voorstel dat daaruit kwam, en
   dat dit bestand uitvoert:

     • vier bestemmingen die altijd zichtbaar zijn: Mijn auto · Live ·
       Rapporten · Meer (onderzoek NN/g: zichtbare navigatie wordt op
       mobiel anderhalf keer zo vaak gebruikt als een hamburgermenu;
       Material en Apple adviseren allebei 3–5 tabs);
     • één hoofdknop, Check mijn auto, die na een verbinding vanzelf
       draait: nul keuzes vóór de eerste uitkomst;
     • vier "Ik wil…"-tegels die de wizard op zijn eigen tak openen, zodat
       varianten van één vraag stappen worden in plaats van losse kaarten;
     • een garagemodus voor wie de vakgereedschappen wél wil zien. Een
       expert heeft geen last van veel keuzes, een leek met een brandend
       lampje wel — dezelfde plekken, alleen meer knoppen erop.

   WAT HIER NIET IN ZIT

   Er is geen functie verhuisd of verdwenen. De kaarten van de oude deuren
   (wc-…) staan nog in index.html, onder "Alle functies": hun id's dragen de
   featureflags (FEATURE_TOGGLES in pidlane-fuel.js), en de
   tests. Het ☰-menu is het venster achter Meer geworden; zijn items houden
   hun id's, want pasMenuAan(), PLAfsluiten en de testrun zoeken ze op.

   ÉÉN DING, ÉÉN BETEKENIS

   De tab is een bestemming, geen actie (Apple HIG). Welke tab oplicht
   volgt dus uit wat er in beeld stáát (welkeTab), niet uit waar het laatst
   op getikt is: wie via een vervolgknop in de live view belandt, ziet Live
   oplichten.

   PUUR EN NIET PUUR. garageStandaard(), garageAan(), welkeTab() en
   balkZichtbaar() zijn puur; test-nav.js toetst ze met vm. De rest raakt
   de DOM.

   Laadvolgorde: ná pidlane-datalog.js (goHome, openLiveView, reportNav),
   pidlane-archief.js (openReportsOverview), pidlane-uihelpers.js
   (toggleKebab), pidlane-wizard.js en pidlane-foutcodes.js.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var OPSLAG = { garage: 'pl_garagemodus', autocheck: 'pl_autocheck' };

  /* Volledig-schermige dashboards die ónder de balk liggen (z-index 9000) en
     hun eigen knoppen onderaan hebben. Daarover hoort de balk niet te staan.
     Alles op 9600 en hoger ligt er vanzelf al boven. */
  var ONDER_DE_BALK = ['climateDash', 'evDash', 'langeRitDash', 'onderhoudDash'];   // onderhoud sinds 19-11-2026 (PLCheck: alle vier op dezelfde laag)

  // ════════════════════════════════════════════════════════════════
  //  PURE FUNCTIES
  // ════════════════════════════════════════════════════════════════

  /* Wie krijgt de garagemodus zonder erom te vragen? Niemand meer (02-10-2026,
     uit het gebruik). Tot die datum kreeg een ingelogd account dat geen
     consument is hem vanzelf (#49), maar ook een garage begint liever met het
     rustige scherm en zet de vakgereedschappen er zelf bij. De parameters
     blijven: wie hem aanroept hoeft niet te weten dat de regel versimpeld is. */
  function garageStandaard(ingelogd, isKlant) {
    return false;
  }

  // Een eigen keuze wint altijd van de standaard, in beide richtingen.
  function garageAan(opgeslagen, standaard) {
    if (opgeslagen === '1') return true;
    if (opgeslagen === '0') return false;
    return !!standaard;
  }

  /* HET NIVEAU (26-12-2026): hoeveel de app laat zien. Eén bron voor alle
     schermen: garagemodus aan → garage; anders de basis die je bij Startscherm
     aanpassen koos. Basis "garage" zonder garagemodus is geen garage (de
     schakelaar wint), maar ook geen beginner: kenner. Onbekend → bestuurder. */
  var NIVEAUS = ['bestuurder', 'kenner', 'garage'];
  function niveauUit(garageStaatAan, basis) {
    if (garageStaatAan) return 'garage';
    return basis === 'kenner' || basis === 'garage' ? 'kenner' : 'bestuurder';
  }
  // Ziet dit niveau iets dat vanaf `min` hoort te staan? Onbekende ondergrens = voor iedereen.
  function vanafNiveau(nu, min) { return NIVEAUS.indexOf(nu) >= NIVEAUS.indexOf(min); }

  /* Welke tab licht op. Wat bovenop ligt wint: het Meer-venster, dan het
     rapportenoverzicht, dan het startscherm. Is geen van drieën in beeld,
     dan kijk je naar de app zelf — en dat is Live. */
  function welkeTab(st) {
    st = st || {};
    if (st.meer) return 'meer';
    if (st.rapporten) return 'rapporten';
    if (st.welkom) return 'auto';
    return 'live';
  }

  /* De balk hoort bij de app, niet bij het inloggen: wie niet ingelogd is en
     ook geen demo draait, ziet hem niet. En hij wijkt voor de dashboards die
     onder hem zouden verdwijnen. */
  function balkZichtbaar(st) {
    st = st || {};
    return !!(st.ingelogd || st.demo) && !st.dashboard;
  }

  // ════════════════════════════════════════════════════════════════
  //  TOESTAND
  // ════════════════════════════════════════════════════════════════
  function lees(k) {
    try { return localStorage.getItem(k); }
    catch (e) { console.warn('PLNav: opslag niet leesbaar (' + k + ')', e); return null; }
  }
  function schrijf(k, v) {
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
    catch (e) { console.warn('PLNav: opslag niet schrijfbaar (' + k + ')', e); }
  }
  function el(id) { return document.getElementById(id); }
  function zichtbaar(e) {
    if (!e) return false;
    if (e.classList && e.classList.contains('hidden')) return false;
    return getComputedStyle(e).display !== 'none';
  }
  function ingelogd() {
    try { return !!(window.currentUser && (window.currentUser.user || window.currentUser.name)); }
    catch (e) { console.warn('PLNav: gebruiker onbekend', e); return false; }
  }
  function isKlant() {
    try { return !!(window.PLKlant && PLKlant.isKlant()); }
    catch (e) { console.warn('PLNav: rol onbekend', e); return false; }
  }
  function isDemo() {
    try { return typeof demoMode !== 'undefined' && !!demoMode; }
    catch (e) { console.warn('PLNav: demomodus onbekend', e); return false; }
  }

  function garage() { return garageAan(lees(OPSLAG.garage), garageStandaard(ingelogd(), isKlant())); }
  function niveau() {
    var basis = null;
    try { basis = window.PLThuis && PLThuis.basis ? PLThuis.basis() : null; }
    catch (e) { console.warn('PLNav: basis van het startscherm onleesbaar — bestuurder', e); }
    return niveauUit(garage(), basis);
  }
  /* Check na verbinden staat standaard UIT (02-10-2026). Aan betekent sinds
     27-10-2026: één keer per auto per dag (PLOpstart.checkVandaag). Tot dan
     ging hij na één keer vanzelf weer uit; voor "instappen, starten, de rest
     gaat vanzelf" moet hij morgen weer komen. */
  function autoCheck() { return lees(OPSLAG.autocheck) === '1'; }

  function logGebruik(wat, detail) {
    try { logUsage(wat, detail); }
    catch (e) { console.warn('PLNav: logUsage mislukt', e); }
  }

  // ════════════════════════════════════════════════════════════════
  //  ONDERBALK
  // ════════════════════════════════════════════════════════════════
  function staat() {
    var ws = el('welcomeScreen'), ro = el('reportsOverviewSheet'), km = el('kebabMenu');
    var dash = ONDER_DE_BALK.some(function (id) { return zichtbaar(el(id)); });
    return {
      welkom: !!ws && !ws.classList.contains('hidden'),
      rapporten: zichtbaar(ro),
      meer: !!km && km.classList.contains('open'),
      ingelogd: ingelogd(),
      demo: isDemo(),
      dashboard: dash
    };
  }

  // Alleen "geen EV" als de brandstof bekend is: een onbekende auto houdt de kaart.
  function geenEV(vi) {
    var b = String(vi && vi.brandstof || '').toLowerCase();
    return !!b && !/hybr|elektr|phev/.test(b);
  }
  function ververs() {
    var st = staat();
    var aan = balkZichtbaar(st);
    document.body.classList.toggle('pl-nav-aan', aan);
    var niv = niveau();
    document.body.classList.toggle('pl-garage', niv === 'garage');
    document.body.classList.toggle('pl-kenner', vanafNiveau(niv, 'kenner'));
    // Kaarten die nu niet over deze auto of dit seizoen gaan (26-12-2026).
    document.body.classList.toggle('pl-geen-winter', !!(window.PLWinter && PLWinter._kern && PLWinter._kern.seizoen(Date.now()).soort === 'zomer'));
    document.body.classList.toggle('pl-geen-ev', geenEV(typeof vehicleInfo !== 'undefined' ? vehicleInfo : null));
    var nav = el('plNav'); if (!nav) return;
    var tab = welkeTab(st);
    // Sensoren kiezen staat in de topbalk en hoort alleen bij Live (15-10-2026).
    document.body.classList.toggle('pl-op-live', aan && tab === 'live');
    nav.querySelectorAll('.pl-nav-tab').forEach(function (b) {
      var op = b.getAttribute('data-tab') === tab;
      b.classList.toggle('aan', op);
      if (op) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    verversSchakelaars();
  }

  function sluitBovenop() {
    try { if (typeof closeKebab === 'function') closeKebab(); } catch (e) { console.warn('PLNav: closeKebab mislukt', e); }
    try { if (typeof closeReportsOverview === 'function') closeReportsOverview(); } catch (e) { console.warn('PLNav: closeReportsOverview mislukt', e); }
  }

  function tab(naam, ev) {
    if (naam === 'meer') {
      // Zelfde knop, zelfde gedrag als het oude ☰: nog eens tikken sluit.
      try { closeReportsOverview(); } catch (e) { console.warn('PLNav: closeReportsOverview mislukt', e); }
      try { toggleKebab(ev); } catch (e) { console.warn('PLNav: Meer opent niet', e); }
    } else {
      sluitBovenop();
      try {
        if (naam === 'auto') goHome();
        else if (naam === 'live') openLiveView();
        else if (naam === 'rapporten') openReportsOverview();
      } catch (e) { console.warn('PLNav: tab ' + naam + ' opent niet', e); }
    }
    logGebruik('tab', naam);
    ververs();
  }

  // ════════════════════════════════════════════════════════════════
  //  STARTSCHERM
  // ════════════════════════════════════════════════════════════════
  function check() {
    logGebruik('check', 'knop');
    try { PLFoutcodes.open(); }
    catch (e) { console.warn('PLNav: Check mijn auto opent niet', e); if (typeof showToast === 'function') showToast('De check opent nu niet — probeer het opnieuw'); }
  }

  function tegel(t) {
    logGebruik('tegel', t);
    try { PLWizard.open(t); }
    catch (e) { console.warn('PLNav: tegel ' + t + ' opent niet', e); if (typeof showToast === 'function') showToast('Dit opent nu niet — probeer het opnieuw'); }
  }

  /* Expert op afstand, bovenaan Home (17-10-2026): deel opent het deelvenster
     voor de bestuurder, ontvang het codeveld voor de expert. */
  function expert(w) {
    logGebruik('expert', w);
    try { if (w === 'ontvang') PLRemote.openExpert(); else PLRemote.openShare(); }
    catch (e) { console.warn('PLNav: expert op afstand (' + w + ') opent niet', e); if (typeof showToast === 'function') showToast('Meekijken opent nu niet — probeer het opnieuw'); }
  }

  /* Na een verbinding de check vanzelf laten lopen. Aangeroepen vanuit
     wizFinish(), het ene punt waar elke verbinding langskomt: zonder
     samenvatting direct, met samenvatting pas als de klant hem wegtikt — twee
     vensters over elkaar is precies de drukte die hier weg moet. Niet bij
     hervatten (de klant zat midden in iets anders), niet op afstand, niet in
     de demo (daar kiest de reviewer zelf) en niet als het is uitgezet.
     Eén keer per auto per dag (27-10-2026); opties.opstart = de app opende
     vanzelf of na lang geen motor, en gaat dan ook in de garagemodus door
     naar Live. */
  function checkVandaag() {
    try { return !!(window.PLOpstart && PLOpstart.checkVandaag()); }
    catch (e) { console.warn('PLNav: dagcheck niet te lezen — als niet gedaan', e); return false; }
  }
  function naVerbinding(opties) {
    opties = opties || {};
    if (!opties.hervat) kopToon();   // nieuwe verbinding: de kop komt terug
    if (opties.hervat || !autoCheck() || isDemo() || checkVandaag()) return false;
    if (window._remoteVehicleMode) return false;   // meekijken: deze telefoon hangt niet aan de auto
    try { if (window.PLOpstart) PLOpstart.checkGedaan(); }
    catch (e) { console.warn('PLNav: dagcheck niet bewaard — morgen kan hij dubbel komen', e); }
    ververs();
    logGebruik('check', opties.opstart ? 'opstart' : 'na_verbinden');
    setTimeout(function () { try { PLFoutcodes.open({ auto: true, opstart: !!opties.opstart }); } catch (e) { console.warn('PLNav: automatische check opent niet', e); } }, 350);
    return true;
  }

  // ════════════════════════════════════════════════════════════════
  //  SCHAKELAARS IN MEER
  // ════════════════════════════════════════════════════════════════
  function zetGarage(aan) {
    schrijf(OPSLAG.garage, aan ? '1' : '0');
    logGebruik('garagemodus', aan ? 'aan' : 'uit');
    ververs();
    if (typeof showToast === 'function') showToast(aan ? 'Garagemodus aan — alle vakgereedschappen staan erbij' : 'Garagemodus uit');
  }
  function zetAutoCheck(aan) {
    schrijf(OPSLAG.autocheck, aan ? '1' : '0');
    // Opnieuw aangezet = vandaag opnieuw; anders zou hij pas morgen komen.
    if (aan) { try { if (window.PLOpstart) PLOpstart.checkVergeten(); } catch (e) { console.warn('PLNav: dagcheck niet gewist', e); } }
    ververs();
    if (typeof showToast === 'function') showToast(aan ? 'Check na verbinden aan — één keer per auto per dag' : 'Check na verbinden uit');
  }
  function verversSchakelaars() {
    var g = el('kbGarageModus'); if (g) g.setAttribute('aria-checked', garage() ? 'true' : 'false');
    var a = el('kbAutoCheck'); if (a) a.setAttribute('aria-checked', autoCheck() ? 'true' : 'false');
    // Een kopje zonder zichtbare regels eronder weg (Account voor een beheerder).
    document.querySelectorAll('#kebabMenu .kebab-kop').forEach(function (k) {
      var n = k.nextElementSibling, iets = false;
      while (n && !n.classList.contains('kebab-kop') && !n.classList.contains('kebab-sep')) {
        if (n.style.display !== 'none' && getComputedStyle(n).display !== 'none') { iets = true; break; }
        n = n.nextElementSibling;
      }
      k.style.display = iets ? '' : 'none';
    });
  }

  // ════════════════════════════════════════════════════════════════
  //  DE KOP VAN HET STARTSCHERM (27-10-2026)
  // ════════════════════════════════════════════════════════════════
  /* Auto en "… herkend" bovenaan zijn een bevestiging, geen vaste kop: na
     KOP_MS gaan ze weg (klasse pl-kop-weg op .welcome-header) en komen pas
     terug bij de volgende herkenning of verbinding. Een herkenning is elke
     nieuwe tekst in #welcomeTitle — die wordt uit vier modules gezet, en één
     waarnemer mist er geen. `plan` en `wis` zijn er voor de test. */
  var KOP_MS = 10000;
  function maakKop(kop, plan, wis) {
    var t = null;
    function toon() {
      if (!kop) return;
      kop.classList.remove('pl-kop-weg');
      if (t !== null) wis(t);
      t = plan(function () { t = null; kop.classList.add('pl-kop-weg'); }, KOP_MS);
    }
    return { toon: toon };
  }
  var _kop = null;
  function kopToon() { if (_kop) _kop.toon(); }
  function startKop() {
    var kop = document.querySelector && document.querySelector('.welcome-header');
    if (!kop) return;
    _kop = maakKop(kop, setTimeout, clearTimeout);
    _kop.toon();
    var titel = el('welcomeTitle');
    if (titel && window.MutationObserver) {
      try { new MutationObserver(kopToon).observe(titel, { childList: true, characterData: true, subtree: true }); }
      catch (e) { console.warn('PLNav: kop van het startscherm niet gevolgd', e); }
    }
  }

  // ════════════════════════════════════════════════════════════════
  //  OPSTART
  // ════════════════════════════════════════════════════════════════
  function start() {
    startKop();
    ververs();
    // Er is geen event voor "het startscherm ging dicht" of "een rapport werd
    // geopend" — die komen uit twintig modules. Een lichte rondgang is
    // eerlijker dan twintig haakjes waarvan er één vergeten wordt.
    // Alleen in beeld (PLRust, #691): wat de onderbalk toont, ziet niemand
    // met het scherm uit.
    if (window.PLRust) PLRust.elke(700, ververs, 'onderbalk'); else setInterval(ververs, 700);
    var ws = el('welcomeScreen');
    if (ws && window.MutationObserver) {
      try { new MutationObserver(ververs).observe(ws, { attributes: true, attributeFilter: ['class'] }); }
      catch (e) { console.warn('PLNav: startscherm niet gevolgd', e); }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.PLNav = {
    tab: tab,
    check: check,
    tegel: tegel,
    expert: expert,
    naVerbinding: naVerbinding,
    garage: garage,
    zetGarage: zetGarage,
    niveau: niveau,
    vanaf: function (min) { return vanafNiveau(niveau(), min); },
    wisselGarage: function () { zetGarage(!garage()); },
    autoCheck: autoCheck,
    wisselAutoCheck: function () { zetAutoCheck(!autoCheck()); },
    ververs: ververs,
    kopToon: kopToon,
    // pure kern — voor test-nav.js
    _kern: { garageStandaard: garageStandaard, garageAan: garageAan, niveauUit: niveauUit, vanafNiveau: vanafNiveau, geenEV: geenEV, welkeTab: welkeTab, balkZichtbaar: balkZichtbaar, ONDER_DE_BALK: ONDER_DE_BALK, maakKop: maakKop, KOP_MS: KOP_MS }
  };
})();
