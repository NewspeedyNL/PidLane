/* ══════════════════════════════════════════════════════════════════
   pidlane-vriend.js — PLVriend: nodig een vriend uit (14-11-2026)
   ──────────────────────────────────────────────────────────────────
   WAAROM. Uit het gebruik: "nodig een vriend uit, inruil voor AI-credits na
   succesvolle registratie vriend". Mond-tot-mondreclame is voor een app
   naast een baan de goedkoopste manier om bekend te worden.

   HOE. Meer → Nodig een vriend uit opent een venster met je eigen code
   (PL-XXXXXX) en een link (app.pidlane.nl/?u=CODE), te delen via het
   deelmenu (WhatsApp e.d.) of te kopiëren. De vriend vult de code in bij
   "Gratis account" — de link vult hem vanzelf in (bewaardeCode()).

   WANNEER ER CREDITS KOMEN. Niet bij het registreren: e-mail wordt niet
   geverifieerd. Pas als de vriend een auto verbindt die nog niet eerder bij
   PidLane bekend was, en die in Mijn voertuigen zet. Dat beslist de worker
   (uitnodigBeloon in worker.js); hier staat alleen wat de klant ziet. De
   bedragen komen van de server, niet uit deze code.

   DE DEELVOET (14-11-2026). Elk rapport dat de app deelt of als PDF
   bewaart, draagt onderaan "Gemaakt met PidLane" met de eigen link: wie een
   aankooprapport doorstuurt naar een koper of verkoper, nodigt die zo meteen
   uit. voet() is synchroon (delen moet in dezelfde tik gebeuren); de code
   staat daarom klaar in pl_mijn_code, per account, en wordt na het inloggen
   op de achtergrond opgehaald (haalCode).

   PUUR (_kern): codeNorm, codeUitUrl, deelTekst, voortgang, deelLink,
   voetTekst. Getoetst in test-vriend.js.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var SLEUTEL = 'pl_uitnodiging';
  var CODE_SLEUTEL = 'pl_mijn_code';

  // ── puur ─────────────────────────────────────────────────────────
  // Dezelfde regel als uitnodigCodeNorm() in worker.js: geen O, 0, I, 1 of L.
  function codeNorm(v) {
    var c = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length === 8 && c.slice(0, 2) === 'PL') c = c.slice(2);
    return /^[A-HJKMNP-Z2-9]{6}$/.test(c) ? 'PL-' + c : '';
  }
  function codeUitUrl(search) {
    var m = /[?&]u=([^&#]*)/.exec(String(search || ''));
    if (!m) return '';
    try { return codeNorm(decodeURIComponent(m[1])); }
    catch (e) { console.warn('PLVriend: code in de link niet te lezen', e); return ''; }
  }
  function deelTekst(d) {
    return 'Ik gebruik PidLane om mijn auto uit te lezen: foutcodes, live meten en AI-uitleg in gewone taal. ' +
      'Maak een gratis account met mijn code ' + d.mijnCode + ' en je krijgt ' + d.voorVriend +
      ' extra AI-credits zodra je je auto verbindt: ' + d.link;
  }
  function voortgang(d) {
    var r = [];
    r.push(d.beloond === 1 ? '1 vriend beloond' : d.beloond + ' vrienden beloond');
    if (d.verdiend) r.push(d.verdiend + ' credits verdiend');
    if (d.wacht) r.push(d.wacht + ' wacht' + (d.wacht === 1 ? '' : 'en') + ' nog op de eerste verbinding');
    var rest = Math.max(0, Number(d.max || 0) - Number(d.beloond || 0));
    r.push(rest ? 'nog ' + rest + ' te gaan' : 'het maximum is bereikt — je vrienden krijgen hun bonus nog wel');
    return r.join(' · ');
  }

  function deelLink(code) { return 'https://app.pidlane.nl' + (code ? '/?u=' + code : ''); }
  function voetTekst(code) { return 'Gemaakt met PidLane — lees je eigen auto gratis uit: ' + deelLink(code); }

  // ── omgeving ─────────────────────────────────────────────────────
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t, ms) { try { if (typeof showToast === 'function') showToast(t, ms || 3500); } catch (e) { console.warn('PLVriend: melding', e); } }
  function lees() { try { return localStorage.getItem(SLEUTEL) || ''; } catch (e) { console.warn('PLVriend: opslag niet te lezen', e); return ''; } }
  function schrijf(v) {
    try { if (v) localStorage.setItem(SLEUTEL, v); else localStorage.removeItem(SLEUTEL); }
    catch (e) { console.warn('PLVriend: opslag niet te schrijven', e); }
  }

  /* Een link met ?u=CODE: de code bewaren tot de registratie (die komt vaak
     pas na de intro en een paar schermen), en de link schoonmaken. */
  function vangLink() {
    try {
      var c = codeUitUrl(location.search);
      if (!c) return '';
      schrijf(c);
      if (window.history && history.replaceState) {
        var u = new URL(location.href); u.searchParams.delete('u');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
      return c;
    } catch (e) { console.warn('PLVriend: uitnodigingslink niet verwerkt', e); return ''; }
  }

  var _d = null, _haalt = false;

  // Wie is er ingelogd: de code hoort bij één account, niet bij het toestel.
  function wie() {
    try { var u = window.currentUser; return u ? String(u.user || u.name || '').toLowerCase() : ''; }
    catch (e) { console.warn('PLVriend: gebruiker niet te lezen', e); return ''; }
  }
  function mijnCode() {
    try {
      var o = JSON.parse(localStorage.getItem(CODE_SLEUTEL) || 'null');
      return (o && o.wie && o.wie === wie()) ? codeNorm(o.code) : '';
    } catch (e) { console.warn('PLVriend: eigen code niet te lezen', e); return ''; }
  }
  function bewaarCode(code) {
    try { if (wie() && codeNorm(code)) localStorage.setItem(CODE_SLEUTEL, JSON.stringify({ wie: wie(), code: codeNorm(code) })); }
    catch (e) { console.warn('PLVriend: eigen code niet te bewaren', e); }
  }
  function isKlant() { try { return !!(window.PLKlant && PLKlant.isKlant && PLKlant.isKlant()); } catch (e) { console.warn('PLVriend: accountsoort niet te lezen', e); return false; } }
  function vraagStand() {
    return Promise.resolve(plFetch('/klant/platform', { method: 'POST', json: { actie: 'uitnodiging' } })).then(function (r) {
      return r.json().then(function (d) { if (!r.ok || !d.ok) throw new Error(d.error || ('server gaf ' + r.status)); return d; });
    }).then(function (d) { bewaarCode(d.mijnCode); return d; });
  }
  /* Op de achtergrond, één keer per sessie: de code voor de deelvoet. */
  function haalCode() {
    if (_haalt || mijnCode() || !isKlant() || typeof plFetch !== 'function') return Promise.resolve(mijnCode());
    _haalt = true;
    return vraagStand().then(function (d) { return d.mijnCode; }, function (e) {
      _haalt = false; console.info('PLVriend: eigen code nog niet opgehaald — de deelvoet krijgt de kale link (' + ((e && e.message) || e) + ')');
      return '';
    });
  }
  /* De regel onder elk gedeeld rapport. Zonder code (nog niet opgehaald,
     geen klantaccount) de kale link: dan blijft het reclame, zonder bonus. */
  function voet() { if (!mijnCode()) haalCode(); return voetTekst(mijnCode()); }
  function voetKort() { return deelLink(mijnCode()).replace(/^https:\/\//, ''); }

  function venster() {
    var o = el('plVriendOv');
    if (o) return o;
    o = document.createElement('div');
    o.id = 'plVriendOv';
    o.className = 'ov g-vol kl-vol hidden';
    o.style.zIndex = '9960';
    document.body.appendChild(o);
    return o;
  }
  function ic(naam) { return typeof plIcoon === 'function' ? plIcoon(naam) : ''; }
  function uitleg(html) { return '<div class="fc-blok"><p>' + html + '</p></div>'; }
  function teken(inhoud) {
    venster().innerHTML =
      '<div class="fc-doos" role="dialog" aria-label="Nodig een vriend uit"><div class="fc-land laag g-weg" aria-hidden="true"></div>' +
        '<div class="fc-kop"><div class="fc-t cv-merk">Pid<span>Lane</span></div>' +
          '<button class="fc-x" id="plVriendSluit" onclick="PLVriend.sluit()" aria-label="Sluiten">' + ic('kruis') + '</button></div>' +
        '<div class="cv-kop"><div class="fc-ring klein" aria-hidden="true">' + ic('cadeau') + '</div><div class="cv-t">Nodig een vriend uit</div></div>' +
        inhoud + '</div>';
  }
  function open() {
    teken(uitleg('Even je code ophalen…'));
    venster().classList.remove('hidden');
    if (!(window.PLKlant && PLKlant.isKlant && PLKlant.isKlant())) {
      teken(uitleg('Uitnodigen kan met een gratis klantaccount. Log uit en kies op het inlogscherm <b>Gratis account</b>.'));
      return Promise.resolve(null);
    }
    if (typeof plFetch !== 'function') { teken(uitleg('Geen verbinding met de server.')); return Promise.resolve(null); }
    return vraagStand().then(function (d) {
      _d = d;
      if (d.beloning && d.beloning.beloond) beloond(d.beloning);
      teken(
        '<div class="kl-code" id="plVriendCode">' + esc(d.mijnCode) + '</div>' +
        '<button class="fc-k hoofd" id="plVriendDeel" onclick="PLVriend.deel()">' + ic('deel') + 'Delen</button>' +
        '<button class="fc-k" id="plVriendKopie" onclick="PLVriend.kopieer()">Link kopiëren</button>' +
        '<p class="kl-noot kl-stand" id="plVriendStand">' + esc(voortgang(d)) + '</p>' +
        uitleg('Jij krijgt <b>' + esc(d.voorJou) + ' AI-credits</b>, je vriend <b>' + esc(d.voorVriend) + ' extra</b> bovenop het welkomsttegoed. ' +
          'Dat gaat vanzelf zodra je vriend een account maakt met jouw code en daarna voor het eerst een auto verbindt en in Mijn voertuigen zet.'));
      return d;
    }).catch(function (e) {
      teken(uitleg('Je code kon niet worden opgehaald: ' + esc((e && e.message) || e)));
      return null;
    });
  }
  function sluit() { var o = el('plVriendOv'); if (o) o.classList.add('hidden'); }
  function deel() {
    if (!_d) return Promise.resolve(false);
    var t = deelTekst(_d);
    try { if (typeof logUsage === 'function') logUsage('vriend', 'deel'); } catch (e) { console.warn('PLVriend: logUsage', e); }
    if (navigator.share) {
      return navigator.share({ title: 'PidLane', text: t }).then(function () { return true; }, function (e) {
        if (e && e.name === 'AbortError') return false;   // de klant sloot het deelmenu
        console.warn('PLVriend: delen mislukt — dan kopiëren', e);
        return kopieer();
      });
    }
    return kopieer();
  }
  function kopieer() {
    if (!_d) return Promise.resolve(false);
    var t = deelTekst(_d);
    if (navigator.clipboard && navigator.clipboard.writeText)
      return navigator.clipboard.writeText(t).then(function () { toast('Gekopieerd — plak het in een bericht'); return true; },
        function (e) { console.warn('PLVriend: kopiëren mislukt', e); toast('Kopiëren lukte niet. Je code: ' + _d.mijnCode, 6000); return false; });
    toast('Je code: ' + _d.mijnCode, 6000);
    return Promise.resolve(false);
  }
  function bewaardeCode() { return codeNorm(lees()); }
  function naRegistratie(u, ingevuld) {
    schrijf('');
    if (u && u.gekoppeld) toast('Uitnodiging gekoppeld: je krijgt extra AI-credits zodra je je auto verbindt en in Mijn voertuigen zet', 6000);
    else if (ingevuld) toast('Die uitnodigingscode werd niet herkend. Je account is wel aangemaakt.', 6000);
  }
  function beloond(b) {
    toast(b.credits + ' AI-credits erbij: welkom via een uitnodiging', 6000);
    try { if (window.PLKlant && PLKlant.verversSaldo) PLKlant.verversSaldo(); }
    catch (e) { console.warn('PLVriend: saldo niet ververst', e); }
  }

  window.PLVriend = {
    open: open, sluit: sluit, deel: deel, kopieer: kopieer, bewaardeCode: bewaardeCode,
    naRegistratie: naRegistratie, beloond: beloond, vangLink: vangLink,
    voet: voet, voetKort: voetKort, haalCode: haalCode, mijnCode: mijnCode,
    _kern: { codeNorm: codeNorm, codeUitUrl: codeUitUrl, deelTekst: deelTekst, voortgang: voortgang, deelLink: deelLink, voetTekst: voetTekst, SLEUTEL: SLEUTEL, CODE_SLEUTEL: CODE_SLEUTEL }
  };
  vangLink();
  // Na een herstelde sessie staat het account er een paar seconden na het
  // laden; dan de code alvast ophalen. Eén keer, geen timer die blijft lopen.
  setTimeout(function () { try { haalCode(); } catch (e) { console.warn('PLVriend: code ophalen niet gestart', e); } }, 8000);
})();
