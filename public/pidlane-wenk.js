/* ══════════════════════════════════════════════════════════════════
   pidlane-wenk.js — PLWenk: tips over wat je niet kunt zien (27-12-2026)

   Vegen, tikken op een getal, je telefoon draaien: dat staat nergens op een
   knop. Een wenk zegt het op het scherm waar het geldt. De regels:

     • één tegelijk, met een pauze ertussen; per keer openen elk hooguit één keer
     • nooit tijdens het rijden, en weg zodra je wegrijdt (de demo mag wel)
     • doe je het gebaar, dan heb je het door en komt hij nooit meer
     • hooguit MAX keer; "Geen tips meer" zet alles uit
     • niets als er een venster over het scherm ligt

   De i-rondjes (PLHelp) leggen uit wat een knop doet die je al ziet; dit gaat
   over wat je niet ziet. Een wenk erbij = een regel in WENKEN; `leer` is de
   selector waarop een tik telt als geleerd, vegen meldt geleerd() zelf.
   kies() is puur; test-wenk.js toetst hem.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SLEUTEL = 'pl_wenken', MAX = 3, PAUZE = 45000, KIJK = 1500, DUUR = 14000;

  var WENKEN = [
    { id: 'draai', ic: 'draai', tekst: 'Draai je telefoon: Hyperlane is liggend op zijn mooist.',
      als: function (s) { return s.scherm === 'visueel' && s.profiel === 'hyperlane' && s.staand; } },
    { id: 'veeg', ic: 'vinger', gebaar: 'veeg', tekst: 'Veeg naar links of rechts voor een ander dashboard.', muis: 'Sleep met de muis, of druk op ← of →, voor een ander dashboard.',
      als: function (s) { return s.scherm === 'visueel'; } },
    { id: 'getal', ic: 'vinger', gebaar: 'tik', doel: '#visp-midden, [id^="vpf-p-"]', tekst: 'Tik op een getal om zelf te kiezen wat daar staat.', leer: '.vis [data-plek], .vis [id^="vpf-p-"]',
      als: function (s) { return s.scherm === 'visueel' && ['telemetrie', 'hyperlane', 'rontgen', 'analoog', 'vermogen', 'landschap', 'rust'].indexOf(s.profiel) < 0; } },
    { id: 'stand', ic: 'vinger', tekst: 'Tik op AUTO in het midden en kies Eco, Sport of Cruise.', leer: '.vhl-modus',
      als: function (s) { return s.scherm === 'visueel' && s.profiel === 'hyperlane'; } },
    { id: 'vol', ic: 'vinger', tekst: 'Met de knop rechtsboven vult de meter het hele scherm.', leer: '.vt-vol',
      als: function (s) { return s.scherm === 'visueel' && !s.vol; } },
    { id: 'grond', ic: 'vinger', tekst: 'Met de knop linksboven kies je een andere achtergrond.', leer: '.vhl-vorm',
      als: function (s) { return s.scherm === 'visueel' && s.vol && ['rontgen', 'analoog', 'vermogen', 'landschap', 'rust'].indexOf(s.profiel) < 0; } },
    { id: 'rond', ic: 'vinger', gebaar: 'veeg', tekst: 'Veeg voor de volgende groep metingen. Met de pauzeknop blijft deze staan.', muis: 'Sleep met de muis, of druk op →, voor de volgende groep metingen. Met de pauzeknop blijft deze staan.',
      als: function (s) { return s.scherm === 'slim' && s.rondgang; } },
    { id: 'status', ic: 'vinger', tekst: 'Tik rechtsboven op de knop met het stipje: daar zie je of alles werkt.', leer: '#sysChip',
      als: function (s) { return s.scherm === 'home' && s.verbonden; } },
    { id: 'thuis', ic: 'home', tekst: 'Zelf kiezen wat hier staat? Meer → Startscherm aanpassen.', leer: '#kbThuis',
      als: function (s) { return s.scherm === 'home' && s.verbonden; } }
  ];

  /* Puur: welke wenk past bij dit scherm? g = { uit, n:{id:keren}, klaar:{id:1} },
     gehad = wat deze keer openen al langskwam. */
  function kies(s, g, gehad) {
    if (!s || !s.scherm || s.rijdt || (g && g.uit)) return null;
    for (var i = 0; i < WENKEN.length; i++) {
      var w = WENKEN[i];
      if (g.klaar[w.id] || gehad[w.id] || (g.n[w.id] || 0) >= MAX) continue;
      if (w.als(s)) return w;
    }
    return null;
  }

  var _g = null, _gehad = {}, _nu = null, _kaart = null, _hand = null, _laatst = 0, _vorig = '', _weg = null;

  function geheugen() {
    if (_g) return _g;
    var r = {};
    try { r = JSON.parse(localStorage.getItem(SLEUTEL) || '{}') || {}; }
    catch (e) { console.warn('PLWenk: geheugen onleesbaar, begint opnieuw', e); }
    _g = { uit: !!r.uit, n: r.n || {}, klaar: r.klaar || {} };
    return _g;
  }
  function bewaar() {
    try { localStorage.setItem(SLEUTEL, JSON.stringify(_g)); }
    catch (e) { console.warn('PLWenk: niet te bewaren; een tip kan terugkomen', e); }
  }

  function bovenop(e) {
    if (!e || !e.isConnected) return false;
    var r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(r.height, innerHeight - r.top) / 2;
    if (!r.width || !r.height || y < 0 || y > innerHeight) return false;
    var b = document.elementFromPoint(x, y);
    return !!b && (e.contains(b) || !!(_kaart && _kaart.contains(b)));
  }
  function stand() {
    var s = { scherm: '' }, kmu = 0, demo = false;
    try { demo = typeof demoMode !== 'undefined' && !!demoMode; kmu = Number(typeof pidVals !== 'undefined' && pidVals['010D']) || 0;
      s.verbonden = demo || (typeof connected !== 'undefined' && !!connected); }
    catch (e) { console.warn('PLWenk: verbinding onleesbaar', e); }
    s.rijdt = !demo && kmu > 3;
    s.staand = innerHeight > innerWidth;
    s.vol = document.body.classList.contains('pl-vis-vol');
    // Een tip komt onderin en ligt dan op, of onder, het Maps-venster.
    if (window.PLVisKaart && PLVisKaart.actief()) return s;
    var vis = document.querySelector('.gg.view-visueel .vis'), rond = document.getElementById('rondDia');
    if (bovenop(vis)) { s.scherm = 'visueel'; s.anker = vis; s.profiel = window.PLVisueel && PLVisueel.profiel ? PLVisueel.profiel() : ''; }
    else if (bovenop(rond)) { s.scherm = 'slim'; s.anker = rond; s.rondgang = true; }
    else if (bovenop(document.getElementById('plThuis'))) s.scherm = 'home';
    return s;
  }

  function toon(w, s) {
    var ic = function (n) { return typeof plIcoon === 'function' ? plIcoon(n) : ''; };
    _nu = w; _gehad[w.id] = 1; _g.n[w.id] = (_g.n[w.id] || 0) + 1; bewaar();
    _kaart = document.createElement('div');
    _kaart.className = 'g-wenk'; _kaart.setAttribute('role', 'status');
    _kaart.innerHTML = '<i>' + ic(w.ic) + '</i><p></p><div><button type="button" data-w="uit">Geen tips meer</button><button type="button" data-w="ok">Begrepen</button></div>';
    _kaart.querySelector('p').textContent = (w.muis && window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) ? w.muis : w.tekst;
    _kaart.addEventListener('click', function (e) {
      var k = e.target.closest('[data-w]'); if (!k) return;
      if (k.getAttribute('data-w') === 'uit') { zetUit(true); sluit(); } else geleerd(w.id);
    });
    document.body.appendChild(_kaart);
    if (w.gebaar && s.anker) {
      var d = w.doel && s.anker.querySelector(w.doel), r = (d || s.anker).getBoundingClientRect();
      _hand = document.createElement('div');
      _hand.className = 'g-wenk-hand'; _hand.setAttribute('data-g', w.gebaar); _hand.setAttribute('aria-hidden', 'true');
      _hand.innerHTML = ic('vinger');
      _hand.style.left = Math.round(r.left + r.width / 2) + 'px';
      // Op een doel wijst de vingertop: die zit 24 px boven het midden van de hand.
      _hand.style.top = Math.round(d ? r.top + r.height / 2 + 24 : r.top + Math.min(r.height, innerHeight - r.top) * .45) + 'px';
      document.body.appendChild(_hand);
    }
    _weg = setTimeout(sluit, DUUR);
  }
  function sluit() {
    if (_weg) { clearTimeout(_weg); _weg = null; }
    if (_kaart) _kaart.remove();
    if (_hand) _hand.remove();
    if (_nu) _laatst = Date.now();
    _kaart = _hand = _nu = null;
  }
  function geleerd(id) {
    var g = geheugen();
    if (!g.klaar[id]) { g.klaar[id] = 1; bewaar(); }
    if (_nu && _nu.id === id) sluit();
  }
  function zetUit(uit) {
    geheugen();
    _g = { uit: !!uit, n: {}, klaar: {} }; _gehad = {}; _laatst = 0; bewaar();
  }

  function kijk() {
    if (document.hidden) return;
    var g = geheugen(); if (g.uit) return;
    var s = stand();
    // Hyperlane al eens liggend gezien? Dan hoeft de tip over draaien niet meer.
    if (s.scherm === 'visueel' && s.profiel === 'hyperlane' && !s.staand) geleerd('draai');
    if (_nu) { if (s.rijdt || !_nu.als(s)) sluit(); return; }
    // Pas als het scherm even blijft staan, en niet over een melding heen.
    var hier = s.scherm + '/' + (s.profiel || '') + '/' + !!s.vol;
    if (hier !== _vorig) { _vorig = hier; return; }
    if (_laatst && Date.now() - _laatst < PAUZE) return;
    // Alleen wat je ziet telt: een open menu van Live ligt soms nog onder Home.
    if ([].some.call(document.querySelectorAll('.g-toast, .plh-tip, .vis-pop, .vt-strook, .vhl-standmenu:not([hidden])'), bovenop)) return;
    var w = kies(s, g, _gehad);
    if (w) toon(w, s);
  }

  function start() {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      WENKEN.forEach(function (w) { if (w.leer && t.closest(w.leer)) geleerd(w.id); });
    }, true);
    // Slaapt mee als de app niet in beeld is (#691).
    if (window.PLRust) PLRust.elke(KIJK, kijk, 'wenk'); else setInterval(kijk, KIJK);
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }

  window.PLWenk = { geleerd: geleerd, opnieuw: function () { zetUit(false); }, sluit: sluit, nu: function () { return _nu ? _nu.id : ''; }, _kern: { kies: kies, WENKEN: WENKEN, MAX: MAX } };
})();
