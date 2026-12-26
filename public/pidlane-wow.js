/* ══════════════════════════════════════════════════════════════════
   pidlane-wow.js — PLWow: vier momenten die mogen opvallen (26-12-2026)

     verbonden   de auto komt tot leven op Home: licht over de weg, tellers lopen op
     uitslag     de ring van een oordeel loopt vol en krijgt zijn teken
     meter       de naald zwaait één keer uit, één keer per verbinding
     rit         de ring van de rit bouwt zich fase voor fase op

   Regels: elk moment is eenmalig en eindig, doet niets met gegevens en
   schrijft nooit een andere eindwaarde dan er al stond. Wie minder beweging
   vraagt of het scherm niet ziet, krijgt meteen het eindbeeld. De beweging
   staat in pidlane-wow.css achter [data-wow]; hier staat alleen wanneer.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var DUUR = { verbonden: 1800, uitslag: 1300, meter: 1500, rit: 2200 };
  var _wek = false, _meter = false;

  function rustig() {
    if (document.hidden) return true;
    return !!window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  }
  /* Ligt er iets overheen? Na het verbinden opent vaak meteen de check; dan
     wacht het moment tot Home weer te zien is. */
  function inBeeld(e) {
    if (!e || !e.isConnected) return false;
    var r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!r.width || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    var b = document.elementFromPoint(x, y);
    return !!b && (e.contains(b) || b.contains(e));
  }
  function speel(e, soort) {
    if (!e || rustig()) return false;
    e.setAttribute('data-wow', soort);
    setTimeout(function () { if (e.getAttribute('data-wow') === soort) e.removeAttribute('data-wow'); }, DUUR[soort]);
    return true;
  }

  /* Van nul naar het getal dat er staat, met evenveel decimalen. Schrijft een
     ander intussen een nieuwe waarde, dan wint die. */
  function tel(e, ms) {
    var eind = e && e.textContent, m = /^(\D*?)(\d+)(?:([.,])(\d+))?(.*)$/.exec(eind || '');
    if (!m || rustig()) return false;
    var doel = parseFloat(m[2] + '.' + (m[4] || '0')), dec = (m[4] || '').length, start = 0, laatst = eind;
    if (!doel) return false;
    function stap(t) {
      if (e.textContent !== laatst) return;
      if (!start) start = t;
      var f = Math.min(1, (t - start) / ms), g = 1 - Math.pow(1 - f, 3);
      laatst = f >= 1 ? eind : m[1] + (doel * g).toFixed(dec).replace('.', m[3] || '.') + m[5];
      e.textContent = laatst;
      if (f < 1) requestAnimationFrame(stap);
    }
    requestAnimationFrame(stap);
    return true;
  }

  /* PLThuis meldt elke overgang van toestand; het moment speelt zodra Home te zien is. */
  function thuis(held, van, naar) {
    if (van === 'geen' && naar !== 'geen') _wek = true;
    if (naar === 'geen') _wek = false;
    if (!_wek || !inBeeld(held && held.querySelector('.th-ring'))) return false;
    _wek = false;
    if (!speel(held, 'verbonden')) return false;
    held.querySelectorAll('.th-chip b').forEach(function (b) { tel(b, 900); });
    return true;
  }
  function uitslag(ring) {
    if (!speel(ring, 'uitslag')) return false;
    var b = ring.querySelector('b'); if (b) tel(b, 800);
    return true;
  }
  /* setConn meldt de verbinding; daarna mag de meter één keer uitzwaaien.
     Niet tijdens het rijden: dan staat er anderhalve tel een verzonnen naald. */
  function verbinding(aan) { _meter = !!aan; }
  function meter(vis, snelheid) {
    if (!_meter || !vis) return false;
    _meter = false;
    if (snelheid > 0) return false;
    if (!speel(vis, 'meter')) return false;
    var s = vis.querySelector('svg.vis-meter');
    if (s) { s.classList.add('vt-sweep'); setTimeout(function () { s.classList.remove('vt-sweep'); }, DUUR.meter); }
    return true;
  }
  function rit(ring) {
    if (!ring) return false;
    ring.querySelectorAll('.rit-seg').forEach(function (s, i) { s.style.setProperty('--wow-i', i); });
    return speel(ring, 'rit');
  }

  window.PLWow = { DUUR: DUUR, rustig: rustig, inBeeld: inBeeld, tel: tel, thuis: thuis, uitslag: uitslag, verbinding: verbinding, meter: meter, rit: rit };
})();
