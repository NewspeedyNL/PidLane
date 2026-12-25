/* ══════════════════════════════════════════════════════════════════
   pidlane-strook.js — PLStrook: verbinden zonder vensters (08-11-2026)
   ──────────────────────────────────────────────────────────────────
   WAAROM. Verbinden was venster na venster: adapter kiezen, kenteken,
   protocol, "voertuig bekend, overslaan?", de keuze Inrichten of Meteen
   rijden, de samenvatting en daarna het Check-venster. Voor iemand die
   alleen wil rijden zijn dat zes tikken op vragen waarvan de app het
   antwoord meestal al weet. Wens van de eigenaar: bijna alles onzichtbaar,
   alleen een paar stappen die een vinkje krijgen.

   WAT HET IS. Een smalle strook bovenin met vijf regels:
       Adapter → Protocol → Auto → Klaarzetten → Foutcodes
   Elke regel is wacht / bezig / ok / let / fout. De app blijft eronder
   gewoon bruikbaar, maar zolang het verbinden loopt ligt er een doek
   achter (#plStrookDoek, afdekken()): de schermen eronder springen dan
   heen en weer. Staat alles op ok, dan verdwijnt hij na KLAAR_MS.
   Alleen een regel die iets van de klant nodig heeft houdt hem open:
     • Auto zonder kenteken  → invoerveld in de strook, alleen in stilstand,
                               voorgevuld met het laatst bevestigde kenteken
                               en "controleer" (PLIdentiteit, nooit blind);
     • Nieuwe auto           → knop Inrichten / Niet nu (PLInrichten.nodig());
     • Foutcodes rood/oranje → tik opent Check mijn auto;
     • een fout              → uitleg plus Opnieuw.

   DE STILLE STAND. De stappen zelf draaien in pidlane-bt.js. Daar is
   `_plHervat.stil` de vlag die zegt: niets vragen (zie connectSerial()).
   Kan een stap niet zonder vraag — geen protocol herkend, adapter stil —
   dan valt hij terug op het gewone verbindscherm (`_snelUit()`), en zegt
   de strook dat.

   AFTELLEN. Bij het openen van de app met een bekende adapter: "Verbinden
   met je auto" met een balk die in AFTEL_MS volloopt, met Nu verbinden en
   Annuleren. Altijd, zonder uitzondering (14-11-2026): het vinkje "altijd
   automatisch" verbond meteen, en wie de app wilde sluiten kreeg eerst
   "Adapter zoeken". De balk loopt pas als de intro weg is, het inlogscherm
   dicht is en de app in beeld staat (magAftellen); gaat de app tussendoor
   naar de achtergrond, dan begint hij bij terugkeer opnieuw.

   PUUR (_kern): nieuw, zet, inklappen, magWeg, afdekken, foutcodeRegel, aftelDeel,
   magKentekenVragen, bekendeAdapter, magAftellen. Getoetst in test-strook.js.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var STAPPEN = [
    { id: 'adapter', naam: 'Adapter' },
    { id: 'protocol', naam: 'Protocol' },
    { id: 'auto', naam: 'Auto' },
    { id: 'klaar', naam: 'Klaarzetten' },
    { id: 'codes', naam: 'Foutcodes' }
  ];
  var STATUS = ['wacht', 'bezig', 'ok', 'let', 'fout', 'over'];
  var AFTEL_MS = 5000;
  var KLAAR_MS = 4000;
  var LET_MS = 8000;   // een "let" mag iets langer gelezen worden
  var STIL_KMH = 2;

  // ── puur ─────────────────────────────────────────────────────────
  function nieuw() {
    return { stappen: STAPPEN.map(function (s) { return { id: s.id, naam: s.naam, status: 'wacht', tekst: '' }; }), fout: null, vraag: null };
  }
  function zet(st, id, status, tekst) {
    if (STATUS.indexOf(status) < 0) throw new Error('PLStrook: onbekende status ' + status);
    var gevonden = false;
    st.stappen.forEach(function (s) {
      if (s.id !== id) return;
      gevonden = true; s.status = status;
      if (tekst != null) s.tekst = String(tekst);
    });
    if (!gevonden) throw new Error('PLStrook: onbekende stap ' + id);
    return st;
  }
  /* Mag de strook dicht? Alleen als niets nog loopt of iets vraagt. Een
     "let" bij Foutcodes of Auto houdt hem open: daar moet de klant iets zien.
     Net zo de knop Inrichten bij een nieuwe auto: ingeklapt zie je hem niet. */
  function inklappen(st) {
    if (!st || st.fout || st.vraag || st.inricht) return false;
    return st.stappen.every(function (s) { return s.status === 'ok' || s.status === 'over'; });
  }
  /* Mag de strook helemaal weg (10-11-2026)? Hij bleef bovenin hangen met
     "Verbinden ▾" zodra er één regel op "let" stond (foutcodes niet gelezen,
     kenteken later, het verbindscherm nam over) — ook als de auto allang
     verbonden was. Nu: zolang er iets loopt of iets van de klant vraagt
     (fout, kenteken, Inrichten) blijft hij; staat de verbinding en loopt er
     niets meer, dan gaat hij weg. Een "let" is dan informatie, en die staat
     ook in Check mijn auto en bij Rapporten. */
  function magWeg(st, verbonden) {
    if (!st) return true;
    if (st.fout || st.vraag || st.inricht) return false;
    if (st.stappen.some(function (s) { return s.status === 'bezig'; })) return false;
    return inklappen(st) || !!verbonden;
  }
  /* Het stoplicht van PLFoutcodes → een regel. Grijs is "niet gelezen", en
     dat is nooit ok: dezelfde regel als in stoplicht() zelf. */
  function foutcodeRegel(sl) {
    if (!sl || !sl.kleur) return { status: 'let', tekst: 'Niet gelezen' };
    if (sl.kleur === 'groen') return { status: 'ok', tekst: sl.kop || 'Geen foutcodes' };
    if (sl.kleur === 'rood') return { status: 'fout', tekst: sl.kop || 'Storing gevonden' };
    if (sl.kleur === 'oranje') return { status: 'let', tekst: sl.kop || 'Let op' };
    return { status: 'let', tekst: sl.kop || 'Niet gelezen' };
  }
  /* Moet de app achter de strook afgedekt? Alleen zolang het verbinden
     loopt: de schermen eronder springen dan heen en weer (wens eigenaar,
     09-11-2026). Een fout, of het verbindscherm dat overneemt (st.venster,
     naarVenster()), haalt het doek weg: dan moet de klant de app zien.
     10-11-2026: een "let" haalt het doek níét meer weg. "Auto: nieuwe auto —
     kenteken volgt" stond op let terwijl Klaarzetten nog liep, en dan kwamen
     de meetcoach en "Check connectie" er halverwege doorheen (screenshot
     eigenaar). De kentekenvraag zelf houdt het doek ook aan: de strook staat
     erboven, het veld is te bereiken — behalve tijdens het rijden. */
  function afdekken(st, rijdt) {
    if (!st || st.fout || st.venster) return false;
    if (st.vraag === 'kenteken') return !rijdt;
    return st.stappen.some(function (s) { return s.status === 'wacht' || s.status === 'bezig'; });
  }
  function aftelDeel(start, nu, ms) {
    var d = (Number(nu) - Number(start)) / (ms || AFTEL_MS);
    if (!isFinite(d) || d < 0) return 0;
    return d > 1 ? 1 : d;
  }
  /* Nooit een invoerveld tijdens het rijden. Geen snelheid bekend = stilstand,
     zoals stilstand() in PLOpstart. */
  function magKentekenVragen(kmh) {
    var s = Number(kmh);
    return !(isFinite(s) && s > STIL_KMH);
  }
  /* Een adapter die al eens verbond: dan hoeft het verbindscherm niet open.
     Alleen in de app (SPP met een bewaard adres); in de browser vraagt Chrome
     de poort bij elke verbinding, en dat moet op een tik. */
  function bekendeAdapter(lees, native) {
    return !!native && !!lees('spp_address');
  }
  /* Mag de aftelbalk nu lopen (14-11-2026)? Niet onder de intro, niet op
     het inlogscherm en niet met de app op de achtergrond: dan liep hij af
     zonder dat iemand hem zag, en verbond de app "vanzelf" terwijl je nog
     moest inloggen of hem juist wilde sluiten. */
  function magAftellen(o) {
    return !!o && !o.intro && !o.login && !o.verborgen;
  }

  // ── omgeving ─────────────────────────────────────────────────────
  function lees(k) { try { return localStorage.getItem(k); } catch (e) { console.warn('PLStrook: opslag niet te lezen', e); return null; } }
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function diag(t, soort) { try { if (typeof btDiag === 'function') btDiag('Strook: ' + t, soort || 'info'); } catch (e) { console.warn('PLStrook: diag', e); } }
  function native() { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (e) { console.warn('PLStrook: platform niet te lezen', e); return false; } }
  function isDemo() { try { return typeof demoMode !== 'undefined' && !!demoMode; } catch (e) { console.warn('PLStrook: demoMode niet te lezen', e); return false; } }
  function isVerbonden() { try { return typeof connected !== 'undefined' && !!connected; } catch (e) { console.warn('PLStrook: connected niet te lezen', e); return false; } }
  function snelheid() {
    try { return (typeof pidVals !== 'undefined' && pidVals) ? pidVals['010D'] : null; }
    catch (e) { console.warn('PLStrook: snelheid niet te lezen', e); return null; }
  }
  function aftelOmgeving() {
    var o = { intro: false, login: false, verborgen: false };
    try { o.intro = !!(window.PLIntro && typeof PLIntro.bezig === 'function' && PLIntro.bezig()); }
    catch (e) { console.warn('PLStrook: intro niet te lezen', e); }
    try {
      var lo = el('loginOv');
      o.login = !!lo && !lo.classList.contains('hidden') && !lo.classList.contains('lg-leave');
    } catch (e) { console.warn('PLStrook: inlogscherm niet te lezen', e); }
    try { o.verborgen = document.visibilityState === 'hidden'; }
    catch (e) { console.warn('PLStrook: zichtbaarheid niet te lezen', e); }
    return o;
  }
  // vehicleInfo staat met let in pidlane-btflow.js: dus niet op window.
  function veh() {
    try { return (typeof vehicleInfo !== 'undefined' && vehicleInfo) ? vehicleInfo : {}; }
    catch (e) { console.warn('PLStrook: vehicleInfo niet te lezen', e); return {}; }
  }

  // ── staat ────────────────────────────────────────────────────────
  var _st = null, _open = false, _ingeklapt = false, _dichtT = null, _aftel = null, _kentT = null, _pollT = null;

  function wortel() {
    var w = el('plStrook');
    if (w) return w;
    w = document.createElement('div');
    w.id = 'plStrook';
    w.className = 'pl-strook';
    w.setAttribute('role', 'status');
    w.setAttribute('aria-live', 'polite');
    w.hidden = true;
    document.body.appendChild(w);
    return w;
  }

  function ic(naam) { return typeof plIcoon === 'function' ? plIcoon(naam) : ''; }
  // wacht, bezig en over tekent de stijl zelf (een punt, een draaiende boog, een streep).
  function stapTeken(st) { return st === 'ok' ? ic('vink') : st === 'let' ? ic('lampje') : st === 'fout' ? ic('kruis') : ''; }

  function doek(aan) {
    var d = el('plStrookDoek');
    if (!d && !aan) return;
    if (!d) {
      d = document.createElement('div');
      d.id = 'plStrookDoek';
      d.className = 'pl-strook-doek';
      d.innerHTML = '<div class="pl-strook-land g-weg"></div>';
      d.setAttribute('aria-hidden', 'true');
      document.body.appendChild(d);
    }
    d.hidden = !aan;
  }

  function teken() {
    var w = wortel();
    var vol = !!(_open && !_aftel && afdekken(_st, !magKentekenVragen(snelheid())));
    doek(vol);
    // Een herteken (een stap die klaar is) mag getypte invoer niet wissen.
    var inv = el('plStrookKent'), getypt = inv ? inv.value : null, focus = !!inv && document.activeElement === inv;
    if (!_open) { w.hidden = true; return; }
    w.hidden = false;
    w.classList.toggle('in', _ingeklapt); w.classList.toggle('vol', vol && !_ingeklapt);
    var h = '';
    if (_aftel && _aftel.start !== null) {
      var d = aftelDeel(_aftel.start, Date.now(), _aftel.ms);
      var rest = Math.max(0, Math.ceil((_aftel.ms - (Date.now() - _aftel.start)) / 1000));
      h += '<div class="pl-strook-kop"><b>Verbinden met je auto</b><span>over ' + rest + ' s</span></div>' +
        '<div class="pl-strook-balk"><i style="width:' + Math.round(d * 100) + '%"></i></div>' +
        '<div class="pl-strook-knoppen">' +
          '<button type="button" class="pl-strook-k p" id="plStrookNu" onclick="PLStrook._nu()">Nu verbinden</button>' +
          '<button type="button" class="pl-strook-k" id="plStrookAnnuleer" onclick="PLStrook._annuleer()">Annuleren</button>' +
        '</div>';
      w.innerHTML = h;
      return;
    }
    if (!_st) { w.hidden = true; return; }
    var lopend = _st.stappen.filter(function (s) { return s.status === 'bezig'; })[0];
    var kop = _st.fout ? 'Verbinden lukte niet' : (inklappen(_st) ? 'Verbonden' : (_st.vraag === 'kenteken' ? 'Kenteken van deze auto' : (lopend ? lopend.naam + '…' : 'Verbinden')));
    // Is de app afgedekt, dan is de ring het beeld: hij loopt per stap vol.
    if (vol && !_ingeklapt) {
      var klaar = _st.stappen.filter(function (s) { return s.status !== 'wacht' && s.status !== 'bezig'; }).length;
      h += '<div class="pl-strook-merk">Pid<span>Lane</span></div><div class="pl-strook-ring" aria-hidden="true" style="--g-deel:' + Math.round(klaar / _st.stappen.length * 100) + '%">' + ic('auto') + '</div>';
    }
    h += '<button type="button" class="pl-strook-kop" id="plStrookKop" onclick="PLStrook._wissel()" aria-expanded="' + (!_ingeklapt) + '">' +
      '<b>' + esc(kop) + '</b>' + ic('verder') + '</button>';
    if (!_ingeklapt) {
      h += '<div class="pl-strook-lijst">';
      _st.stappen.forEach(function (s) {
        var tik = (s.id === 'codes' && (s.status === 'let' || s.status === 'fout' || s.status === 'ok')) ? ' onclick="PLStrook._codes()" role="button" tabindex="0"' : '';
        h += '<div class="pl-strook-r s-' + s.status + '" data-stap="' + s.id + '"' + tik + '>' +
          '<span class="pl-strook-i" aria-hidden="true">' + stapTeken(s.status) + '</span>' +
          '<span class="pl-strook-n">' + esc(s.naam) + '</span>' +
          '<span class="pl-strook-t">' + esc(s.tekst) + '</span></div>';
        if (s.id === 'auto' && _st.vraag === 'kenteken') h += kentekenVeld();
      });
      h += '</div>';
      if (_st.fout) {
        h += '<div class="pl-strook-fout">' + esc(_st.fout).replace(/\n/g, '<br>') + '</div>' +
          '<div class="pl-strook-knoppen">' +
            '<button type="button" class="pl-strook-k p" id="plStrookOpnieuw" onclick="PLStrook._opnieuw()">Opnieuw</button>' +
            '<button type="button" class="pl-strook-k" onclick="PLStrook._details()">Details</button>' +
            '<button type="button" class="pl-strook-k" onclick="PLStrook.sluit()">Sluiten</button>' +
          '</div>';
      }
      // Tijdens het verbinden is de app afgedekt: dan moet hier een uitweg
      // staan (09-11-2026). Stoppen sluit wat openstaat; de app werkt verder
      // zonder adapter.
      if (afdekken(_st)) {
        h += '<div class="pl-strook-knoppen" id="plStrookLoopt">' +
          '<button type="button" class="pl-strook-k" id="plStrookStop" onclick="PLStrook._stop()">Stoppen</button>' +
          '<span class="pl-strook-t">De app werkt ook zonder adapter</span></div>';
      }
      if (_st.inricht && !_st.fout) {
        h += '<div class="pl-strook-knoppen" id="plStrookInricht"><span class="pl-strook-t">Nieuwe auto — even inrichten?</span>' +
          '<button type="button" class="pl-strook-k p" onclick="PLStrook._inrichten()">Inrichten</button>' +
          '<button type="button" class="pl-strook-k" onclick="PLStrook._nietNu()">Niet nu</button></div>';
      }
    }
    w.innerHTML = h;
    var na = el('plStrookKent');
    if (na && getypt !== null) { na.value = getypt; if (focus) try { na.focus(); } catch (e) { console.warn('PLStrook: focus', e); } }
  }
  function kentekenVeld() {
    if (!magKentekenVragen(snelheid())) {
      return '<div class="pl-strook-kent"><span class="pl-strook-t">Kenteken invullen kan zodra de auto stilstaat</span></div>';
    }
    // Het laatst bevestigde kenteken als voorinvulling: één tik als het
    // dezelfde auto is, maar altijd met "controleer" — nooit stil overnemen.
    var sug = laatst();
    return '<div class="pl-strook-kent">' +
      (sug ? '<span class="pl-strook-t">Laatst gebruikt: ' + esc(sug) + ' — controleer of dit deze auto is</span>' : '') +
      '<input id="plStrookKent" placeholder="Kenteken" maxlength="8" autocomplete="off" autocapitalize="characters" enterkeyhint="search" aria-label="Kenteken" onkeydown="if(event.key===\'Enter\')PLStrook._kenteken()" value="' + esc(sug) + '">' +
      '<button type="button" class="pl-strook-k p" id="plStrookKentOk" onclick="PLStrook._kenteken()">Opzoeken</button>' +
      '<button type="button" class="pl-strook-k" onclick="PLStrook._kentLater()">Later</button>' +
      '<div class="pl-strook-t" id="plStrookKentSt"></div></div>';
  }
  function plan() {
    clearTimeout(_dichtT);
    if (!_open || !_st || _aftel) return;
    // Alles klaar: de strook verdwijnt helemaal (wens eigenaar, 09-11-2026).
    // _st blijft staan: blok 5 leest de laatste verbinding uit staat().
    if (magWeg(_st, isVerbonden())) { _dichtT = setTimeout(weg, inklappen(_st) ? KLAAR_MS : LET_MS); return; }
    // Wacht hij alleen nog op de verbinding: straks opnieuw kijken. Niet elke
    // stap meldt zich bij de strook (het gewone verbindscherm bijvoorbeeld).
    if (!_st.fout && !_st.vraag && !_st.inricht && !_pollT) {
      _pollT = setInterval(function () {
        if (!_open || !_st || _aftel) { clearInterval(_pollT); _pollT = null; return; }
        if (magWeg(_st, isVerbonden())) { clearInterval(_pollT); _pollT = null; plan(); }
      }, 2000);
    }
  }
  function weg() {
    if (!magWeg(_st, isVerbonden())) { plan(); return; }
    _open = false; _ingeklapt = false; teken();
  }

  // ── openbaar: de stappen ─────────────────────────────────────────
  function start() {
    if (isDemo()) return;
    stopAftel();
    _st = nieuw(); _open = true; _ingeklapt = false;
    zet(_st, 'adapter', 'bezig', 'zoeken');
    teken();
  }
  function stap(id, status, tekst) {
    if (!_st) return;
    try { zet(_st, id, status, tekst); }
    catch (e) { console.warn(e); return; }
    if (status === 'bezig') _st.fout = null;
    teken(); plan();
  }
  /* Na een fout: wat nog niet klaar was, wordt "over"; de stap die bezig
     was, krijgt het kruis. Zonder lopende stap: de adapter. */
  function fout(msg) {
    if (!_st) start();
    if (!_st) return;
    var bezig = _st.stappen.filter(function (s) { return s.status === 'bezig'; })[0];
    _st.stappen.forEach(function (s) {
      if (s === bezig) s.status = 'fout';
      else if (s.status === 'wacht') s.status = 'over';
    });
    if (!bezig) zet(_st, 'adapter', 'fout');
    _st.fout = String(msg || 'Onbekende fout');
    klaarWacht(false);
    _open = true; _ingeklapt = false;
    clearTimeout(_dichtT);
    teken();
  }
  /* Een stap kan niet zonder vraag: het gewone verbindscherm neemt over.
     De strook blijft staan en zegt waar de vraag is. */
  function naarVenster(id, tekst) {
    if (_st) _st.venster = true;
    stap(id, 'let', tekst || 'kies in het verbindscherm');
  }
  function sluit() {
    clearTimeout(_dichtT); stopAftel(); klaarWacht(false);
    _open = false; _st = null;
    teken();
  }
  function actief() { return !!(_open && _st && !inklappen(_st)); }

  // ── de kentekenregel ─────────────────────────────────────────────
  function vraagKenteken() {
    if (!_st) return;
    _st.vraag = 'kenteken';
    zet(_st, 'auto', 'let', 'kenteken nodig');
    _open = true; _ingeklapt = false;
    teken();
    // Rijdt de auto, dan elke 3 s kijken of hij stilstaat; dan pas het veld.
    clearInterval(_kentT);
    _kentT = setInterval(function () {
      if (!_st || _st.vraag !== 'kenteken') { clearInterval(_kentT); return; }
      var heeftVeld = !!el('plStrookKent');
      if (heeftVeld !== magKentekenVragen(snelheid())) teken();
    }, 3000);
  }
  /* WACHTMOMENT (10-11-2026, wens eigenaar). Het kenteken werd pas gevraagd
     ná Klaarzetten en Foutcodes, en tot die tijd stond er "kenteken volgt".
     Nu houdt het verbinden stil bij Auto: veld zichtbaar, doek aan, en
     Klaarzetten begint pas na Opzoeken of Later. Het kenteken geeft de RDW-
     brandstof, en die stuurt de sensorscan — dus vóór de scan is ook beter.
     Rijdt de auto, dan geen wachtmoment: dan komt de vraag na het verbinden
     (naVerbinding), zoals voorheen. Geeft een belofte: true = kenteken. */
  var _kentWacht = null;
  function klaarWacht(ok) {
    var f = _kentWacht; _kentWacht = null;
    if (f) f(!!ok);
  }
  function wachtKenteken() {
    if (!_st || kentekenBekend()) return Promise.resolve(kentekenBekend());
    if (!magKentekenVragen(snelheid())) {
      zet(_st, 'auto', 'let', 'kenteken volgt — in stilstand');
      teken();
      return Promise.resolve(false);
    }
    klaarWacht(false);
    vraagKenteken();
    return new Promise(function (res) { _kentWacht = res; });
  }
  function kentekenOk(tekst) {
    if (!_st) return;
    _st.vraag = null; _st.kentGevraagd = true; clearInterval(_kentT);
    zet(_st, 'auto', 'ok', tekst || '');
    // Zonder VIN is het kenteken nu de herkenning: de lus van PLGarage
    // (herkenAuto → selectieZonderVin) zet de selectie bij de volgende tik.
    inrichtVraag();
    teken(); plan();
    klaarWacht(true);
  }
  function _kenteken() {
    var inp = el('plStrookKent'), st = el('plStrookKentSt');
    var k = String((inp && inp.value) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (k.length < 4) { if (st) st.textContent = 'Minimaal 4 tekens'; return Promise.resolve(false); }
    if (typeof rdwLookup !== 'function') { if (st) st.textContent = 'Opzoeken kan nu niet'; return Promise.resolve(false); }
    if (st) st.textContent = 'Opzoeken bij de RDW…';
    return Promise.resolve(rdwLookup(false, { kenteken: k, statusEl: st })).then(function (r) {
      if (!(r && r.ok)) return false;
      // Brandstof is nu bekend: de zeef opnieuw, en het profiel met kenteken bewaren.
      try { if (typeof herijkPidGate === 'function') herijkPidGate('kenteken uit de strook'); }
      catch (e) { diag('herijking na kenteken mislukt: ' + (e.message || e), 'warn'); }
      try { var v = veh().vin; if (v && typeof saveVinProfile === 'function') saveVinProfile(v); }
      catch (e) { diag('profiel niet bijgewerkt met kenteken: ' + (e.message || e), 'warn'); }
      kentekenOk(autoTekst());
      return true;
    }, function (e) { if (st) st.textContent = 'Opzoeken mislukt: ' + ((e && e.message) || e); return false; });
  }
  function _kentLater() {
    if (!_st) return;
    _st.vraag = null; _st.kentGevraagd = true; clearInterval(_kentT);
    zet(_st, 'auto', 'let', 'zonder kenteken — later via Mijn auto');
    teken();
    klaarWacht(false);
  }
  function kentekenNu() { return window.PLIdentiteit ? PLIdentiteit.kenteken() : ''; }
  function kentekenBekend() { return !!(window.PLIdentiteit && PLIdentiteit.bekend()); }
  function laatst() { return window.PLIdentiteit ? PLIdentiteit.laatst() : ''; }
  /* De wizard bij een nieuwe auto: geen venster (besluit 08-11), wel een
     knop. Alleen als de auto herkend is (VIN of bevestigd kenteken): anders
     zou hij onder de gedeelde sleutel 'onbekend' bewaren. */
  var _hervatNu = false;
  function inrichtVraag() {
    if (!_st) return;
    var v = veh();
    if (!(v.vin || kentekenBekend())) { _st.inricht = false; return; }
    try { _st.inricht = !!(window.PLInrichten && PLInrichten.nodig && PLInrichten.nodig({ hervat: _hervatNu })); }
    catch (e) { diag('setup-wizard niet te beoordelen: ' + (e.message || e), 'warn'); _st.inricht = false; }
  }
  function _inrichten() {
    if (_st) _st.inricht = false; teken();
    try { if (window.PLInrichten) PLInrichten.open(); } catch (e) { diag('setup-wizard opent niet: ' + (e.message || e), 'warn'); }
  }
  function _nietNu() {
    if (_st) _st.inricht = false; teken(); plan();
    try { if (window.PLInrichten && PLInrichten.rijdenStil) PLInrichten.rijdenStil(); } catch (e) { diag('keuze niet bewaard: ' + (e.message || e), 'warn'); }
  }
  function autoTekst() {
    var v = veh();
    var k = kentekenNu();
    var naam = [v.merk, v.model].filter(Boolean).join(' ');
    return [naam, k].filter(Boolean).join(' · ') || (v.vin ? 'VIN herkend' : 'herkend');
  }

  // ── na het verbinden: auto, kenteken en foutcodes ───────────────
  /* Vanuit startDiscovery(), als alles klaarstaat. opties: { hervat, opstart }.
     Vervangt de vensters die daar stonden (samenvatting, keuze Inrichten,
     Check mijn auto). */
  function naVerbinding(opties) {
    opties = opties || {};
    if (!_st) { _st = nieuw(); _open = true; }
    ['adapter', 'protocol'].forEach(function (id) {
      var s = _st.stappen.filter(function (x) { return x.id === id; })[0];
      if (s && s.status !== 'ok') s.status = 'ok';
    });
    _hervatNu = !!opties.hervat;
    // Een echte verbinding telt mee voor de review-vraag (PLReview, 14-11-2026).
    if (!opties.hervat) { try { if (window.PLReview) PLReview.verbonden(); } catch (e) { console.warn('PLStrook: PLReview.verbonden', e); } }
    // Al gevraagd bij het wachtmoment (en Later gekozen): niet nog eens.
    if (!kentekenBekend() && !_st.kentGevraagd) vraagKenteken();
    else if (_st.stappen[2].status !== 'ok') zet(_st, 'auto', 'ok', autoTekst());
    inrichtVraag();
    teken();
    return codes(opties).then(function () { plan(); });
  }
  /* Foutcodes: één keer per auto per dag, stil. Een hervatting midden in de
     rit leest niet opnieuw; meekijken op afstand ook niet. Heeft de klant
     "Check na verbinden" aan, dan opent PLNav het venster zoals altijd. */
  function codes(opties) {
    var nee = function (t) { stap('codes', 'over', t); return Promise.resolve(null); };
    if (opties.hervat && !opties.opstart) return nee('hervat — niet opnieuw gelezen');
    if (window._remoteVehicleMode) return nee('meekijken op afstand');
    if (!window.PLFoutcodes || typeof PLFoutcodes.scanStil !== 'function') return nee('niet beschikbaar');
    try {
      if (window.PLNav && PLNav.autoCheck && PLNav.autoCheck() && PLNav.naVerbinding(opties)) {
        stap('codes', 'ok', 'Check mijn auto geopend');
        return Promise.resolve(null);
      }
    } catch (e) { diag('Check na verbinden niet geopend: ' + (e.message || e), 'warn'); }
    var vandaag = false;
    try { vandaag = !!(window.PLOpstart && PLOpstart.checkVandaag()); }
    catch (e) { diag('dagcheck niet te lezen — toch lezen: ' + (e.message || e), 'warn'); }
    if (vandaag) {
      var vorig = (PLFoutcodes.staat && PLFoutcodes.staat().scan) || null;
      var r0 = vorig ? foutcodeRegel(PLFoutcodes.stoplicht(vorig)) : { status: 'ok', tekst: '' };
      stap('codes', r0.status, (r0.tekst ? r0.tekst + ' · ' : '') + 'vandaag al gelezen');
      return Promise.resolve(vorig);
    }
    stap('codes', 'bezig', 'uitlezen');
    return Promise.resolve(PLFoutcodes.scanStil()).then(function (s) {
      if (!s) { stap('codes', 'let', 'uitlezen lukte niet — tik om opnieuw te proberen'); return null; }
      try { if (window.PLOpstart) PLOpstart.checkGedaan(); }
      catch (e) { diag('dagcheck niet bewaard: ' + (e.message || e), 'warn'); }
      var r = foutcodeRegel(PLFoutcodes.stoplicht(s));
      stap('codes', r.status, r.tekst);
      // Geen foutcodes: een goed moment om om een beoordeling te vragen.
      if (r.status === 'ok') { try { if (window.PLReview) PLReview.goedMoment('foutcodes groen'); } catch (e) { console.warn('PLStrook: PLReview.goedMoment', e); } }
      return s;
    }, function (e) {
      stap('codes', 'let', 'uitlezen mislukt: ' + ((e && e.message) || e));
      return null;
    });
  }

  // ── aftellen bij het openen ──────────────────────────────────────
  function stopAftel() {
    if (!_aftel) return;
    clearInterval(_aftel.tik); _aftel = null;
  }
  /* fn = het verbinden: na AFTEL_MS, tenzij Annuleren. Altijd met de balk.
     Zolang magAftellen() nee zegt wacht hij zonder iets te tonen (start =
     null); valt het tussendoor weer weg, dan begint hij straks opnieuw.
     Geeft true als er straks verbonden wordt. */
  function aftellen(fn, opties) {
    opties = opties || {};
    if (typeof fn !== 'function') return false;
    stopAftel();
    _open = false; _st = null; _ingeklapt = false;
    _aftel = { start: null, ms: opties.ms || AFTEL_MS, fn: fn, tik: null };
    _aftel.tik = setInterval(aftelTik, 200);
    aftelTik();
    return true;
  }
  function aftelTik() {
    if (!_aftel) return;
    if (!magAftellen(aftelOmgeving())) {
      if (_aftel.start !== null) { _aftel.start = null; _open = false; teken(); }
      return;
    }
    if (_aftel.start === null) { _aftel.start = Date.now(); _open = true; _st = null; _ingeklapt = false; }
    if (Date.now() - _aftel.start >= _aftel.ms) { var f = _aftel.fn; stopAftel(); f(); return; }
    teken();
  }
  function _nu() { if (!_aftel || _aftel.start === null) return; var f = _aftel.fn; stopAftel(); f(); }
  function _annuleer() {
    stopAftel(); _open = false; teken();
    try { if (typeof logUsage === 'function') logUsage('strook', 'annuleer'); } catch (e) { console.warn('PLStrook: logUsage', e); }
  }

  // ── de ingang: één knop "Verbind met je auto" ────────────────────
  /* Bekende adapter in de app: meteen verbinden, het verbindscherm blijft
     dicht. Anders het verbindscherm (eerste keer: adaptertype en de
     Bluetooth-keuze van Android). */
  function verbind() {
    if (isVerbonden() || isDemo()) return false;
    if (bekendeAdapter(lees, native()) && typeof connectSerial === 'function') {
      start();
      Promise.resolve(connectSerial()).catch(function (e) { fout('Verbinden mislukt: ' + ((e && e.message) || e)); });
      return true;
    }
    try { el('connOv').classList.remove('hidden'); }
    catch (e) { console.warn('PLStrook: verbindscherm opent niet', e); }
    return false;
  }
  function _opnieuw() {
    var w = _st; sluit();
    if (w && typeof connectSerial === 'function') { start(); Promise.resolve(connectSerial()).catch(function (e) { fout('Verbinden mislukt: ' + ((e && e.message) || e)); }); }
  }
  function _stop() {
    try {
      if (typeof window.plVerbindStop === 'function') return Promise.resolve(window.plVerbindStop());
    } catch (e) { diag('stoppen mislukt: ' + (e.message || e), 'warn'); }
    sluit();
    return Promise.resolve(false);
  }
  function _details() {
    try { el('connOv').classList.remove('hidden', 'pl-stil', 'pl-snel'); }
    catch (e) { console.warn('PLStrook: verbindscherm opent niet', e); }
  }
  function _codes() {
    try { if (window.PLFoutcodes) PLFoutcodes.open(); }
    catch (e) { console.warn('PLStrook: Check mijn auto opent niet', e); }
  }
  function _wissel() {
    // Inklappen is wegdoen zodra er niets meer loopt of vraagt: een strook
    // die alleen nog "Verbinden ▾" zegt, hoort niet in beeld te blijven.
    if (!_ingeklapt && magWeg(_st, isVerbonden())) { clearTimeout(_dichtT); _open = false; _ingeklapt = false; teken(); return; }
    _ingeklapt = !_ingeklapt;
    if (!_ingeklapt) clearTimeout(_dichtT);
    teken();
    if (!_ingeklapt) plan();
  }

  /* Mag er na het inloggen afgeteld worden? Alleen met een bekende adapter,
     niet verbonden, niet in de demo. */
  function verbindMag() { return !isVerbonden() && !isDemo() && bekendeAdapter(lees, native()); }

  window.plVerbindOpen = verbind;
  window.PLStrook = {
    start: start, stap: stap, fout: fout, naarVenster: naarVenster, sluit: sluit, actief: actief,
    vraagKenteken: vraagKenteken, wachtKenteken: wachtKenteken, naVerbinding: naVerbinding, aftellen: aftellen, verbind: verbind, verbindMag: verbindMag,
    autoTekst: autoTekst,
    staat: function () { return { st: _st, open: _open, ingeklapt: _ingeklapt, aftel: !!(_aftel && _aftel.start !== null), wacht: !!(_aftel && _aftel.start === null) }; },
    _nu: _nu, _annuleer: _annuleer, _stop: _stop, _opnieuw: _opnieuw, _details: _details,
    _codes: _codes, _wissel: _wissel, _kenteken: _kenteken, _kentLater: _kentLater, _inrichten: _inrichten, _nietNu: _nietNu,
    _kern: { STAPPEN: STAPPEN, AFTEL_MS: AFTEL_MS, KLAAR_MS: KLAAR_MS, LET_MS: LET_MS, nieuw: nieuw, zet: zet, inklappen: inklappen, magWeg: magWeg, afdekken: afdekken,
      foutcodeRegel: foutcodeRegel, aftelDeel: aftelDeel, magKentekenVragen: magKentekenVragen, bekendeAdapter: bekendeAdapter, magAftellen: magAftellen }
  };
})();
