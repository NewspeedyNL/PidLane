/* ══════════════════════════════════════════════════════════════════
   pidlane-thuis.js — PLThuis: het startscherm in drie lagen (06-11-2026)
   ──────────────────────────────────────────────────────────────────
   Tot deze datum stond Home vol losse kaarten die elk door een eigen module
   bovenaan gezet werden: Mijn voertuigen, Niet in de auto?, winter, Expert
   op afstand, en pas daaronder Check mijn auto. Zestien knoppen, zes
   kaartstijlen, en verbonden geen enkele waarde in beeld.

   Nu, in de vormtaal van Hyperlane (één held, de rest stil eromheen):
     1. De auto (vast): naam, verbindingspil, statusring en drie chips, met
        één hoofdknop die met de toestand meegaat — Verbind adapter, Check
        mijn auto, of Naar Live als de check vandaag al gedaan is.
     2. Voor jou nu: hoogstens één kaart, de urgentste (open punt, APK,
        winter, koude motor, herinnering). "›" bladert naar de volgende.
     3. Snel naar: vier tot zes doelen; de klikdata van sept–nov 2026 zette
        de volgorde (storing 94, onderweg 43, handel 30, voorbereiding 24).
   Zelf in te delen via Meer → Startscherm aanpassen: blokken aan/uit en in
   volgorde, Snel naar kiezen, of beginnen vanaf Bestuurder/Kenner/Garage.
   Een klant bewaart dat in zijn account (PLVoorkeur, sleutel `thuis`),
   anderen op dit toestel.

   Alleen lezen: pidVals, PLGarage, PLFoutcodes, PLOpstart, PLZonder,
   PLHerinner. Geen busverkeer. Expert op afstand staat sinds deze datum in
   het verbindscherm en in Meer (1 % van de tikken). De oude kaarten
   #plGarageKaart en #plZonderKaart blijven bestaan voor hun eigen modules,
   maar staan niet meer in beeld; #plWinterKaart verhuist naar laag 2.
   Laadt ná pidlane-winter.js en pidlane-herinner.js. Test: test-thuis.js,
   proef: bproef-thuis.js.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  // ── De kern (puur) ───────────────────────────────────────────────
  var BLOKKEN = {
    nu: { naam: 'Voor jou nu', uitleg: 'APK, open punten, winter en wat nu speelt' },
    snel: { naam: 'Snel naar', uitleg: 'je vaste doelen' },
    fav: { naam: 'Favorieten', uitleg: 'je eigen snelstart' },
    alle: { naam: 'Alle functies', uitleg: 'de volle lijst, voor de vakman' }
  };
  var SNEL = {
    storing: { t: 'Er is iets mis', ic: 'sleutel', d: 'Klacht, lampje of geluid', on: "PLNav.tegel('storing')" },
    onderweg: { t: 'Rit starten', ic: 'route', d: 'Ritmonitor, zuinig, caravan', on: "PLNav.tegel('onderweg')", cfg: 'door_saving_active' },
    handel: { t: 'Kopen of verkopen', ic: 'label', d: 'Staat, historie en waarde', on: "PLNav.tegel('handel')", cfg: 'door_deal_active' },
    voorbereiding: { t: 'Voorbereiden', ic: 'sneeuw', d: 'Winter, lange rit, onderhoud', on: "PLNav.tegel('voorbereiding')", cfg: 'door_prep_active' },
    live: { t: 'Live data', ic: 'pols', d: 'Alle sensoren nu', on: "PLNav.tab('live')" },
    rapporten: { t: 'Rapporten', ic: 'rapport', d: 'Wat eerder gemaakt is', on: "PLNav.tab('rapporten')" },
    voertuigen: { t: 'Mijn voertuigen', ic: 'auto', d: 'Profiel, ritten, sensoren', on: 'PLGarage.open()', klant: true },
    kenteken: { t: 'Kenteken-check', ic: 'kaartje', d: 'APK, NAP, terugroep', on: 'PLZonder.kenteken()' },
    lampje: { t: 'Lampje brandt?', ic: 'lampje', d: 'Mag ik doorrijden?', on: 'PLLampjes.open()' }
  };
  // `cfg`: de schakelaar in de externe config (TEGEL_SLEUTELS in pidlane-fuel.js) die deze tegel uitzet.
  var SNEL_MAX = 6;
  var BASIS = {
    bestuurder: { naam: 'Bestuurder', blokken: ['nu', 'snel', '-fav', '-alle'], snel: ['storing', 'onderweg', 'handel', 'voorbereiding'] },
    kenner: { naam: 'Kenner', blokken: ['nu', 'snel', 'fav', '-alle'], snel: ['storing', 'onderweg', 'live', 'rapporten'] },
    garage: { naam: 'Garage', blokken: ['snel', 'alle', 'nu', '-fav'], snel: ['storing', 'handel', 'live', 'voertuigen'] }
  };
  // Eén sleutel in het account: b:<blok> (aan), -b:<blok> (uit), s:<doel>, p:<basis>.
  var PATROON = /^-?[bsp]:[a-z]{2,14}$/;

  /* Waar staat de auto? geen | demo | verbonden | gecheckt */
  function toestand(c) {
    c = c || {};
    if (c.demo) return 'demo';
    if (!c.verbonden) return 'geen';
    return c.checkVandaag ? 'gecheckt' : 'verbonden';
  }
  /* De ene hoofdknop: zonder verbinding verbinden, verbonden eerst de check,
     daarna Live. De demo krijgt de check: daar kiest de reviewer zelf. */
  function hoofdknop(t) {
    if (t === 'geen') return 'verbind';
    if (t === 'gecheckt') return 'live';
    return 'check';
  }

  function nl1(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  /* De drie chips. Verbonden: foutcodes, laadspanning, koelwater uit de
     meting van nu. Zonder verbinding: wat er van de auto bekend is. Een
     waarde die er niet is, staat er als "—" en niet als 0. */
  function chips(c) {
    c = c || {};
    var u = [], pv = c.pidVals || {};
    if (c.verbonden || c.demo) {
      var f = c.foutcodes;
      u.push(f == null ? { k: 'fout', w: '—', l: 'foutcodes', n: 'stil' } : { k: 'fout', w: String(f), l: f === 1 ? 'foutcode' : 'foutcodes', n: f ? 'rood' : 'ok' });
      var v = Number(pv['0142']);
      u.push(isFinite(v) && v > 0 ? { k: 'volt', w: nl1(v) + ' V', l: 'spanning', n: (v < 12 || v > 15.2) ? 'let' : 'ok' } : { k: 'volt', w: '—', l: 'spanning', n: 'stil' });
      var kw = Number(pv['0105']);
      u.push(isFinite(kw) && pv['0105'] != null ? { k: 'koel', w: Math.round(kw) + '°', l: 'koelwater', n: kw >= 110 ? 'rood' : kw < 60 ? 'let' : 'ok' } : { k: 'koel', w: '—', l: 'koelwater', n: 'stil' });
      return u;
    }
    var o = c.open;
    u.push(o == null ? { k: 'open', w: '—', l: 'open punten', n: 'stil' } : { k: 'open', w: String(o), l: o === 1 ? 'open punt' : 'open punten', n: o ? 'let' : 'ok' });
    var a = c.apkDagen;
    u.push(a == null ? { k: 'apk', w: '—', l: 'tot APK', n: 'stil' } : { k: 'apk', w: a < 0 ? 'verlopen' : a + ' d', l: 'tot APK', n: a < 0 ? 'rood' : a <= 30 ? 'let' : 'ok' });
    var g = c.gezienDagen;
    u.push(g == null ? { k: 'gezien', w: 'nooit', l: 'uitgelezen', n: 'stil' } : { k: 'gezien', w: g === 0 ? 'vandaag' : g + ' d', l: 'geleden gelezen', n: g > 60 ? 'let' : 'ok' });
    return u;
  }
  /* De kleur van de ring: rood boven oranje boven groen; zonder gegevens stil. */
  function ringKleur(lijst) {
    var n = (lijst || []).map(function (x) { return x.n; });
    if (n.indexOf('rood') >= 0) return 'rood';
    if (n.indexOf('let') >= 0) return 'let';
    if (n.indexOf('ok') >= 0) return 'ok';
    return 'stil';
  }

  // Wat de auto nú zegt (koude motor) gaat voor seizoensadvies.
  var GEWICHT = { rood: 30, oranje: 20, live: 16, winter: 15, info: 5, vraag: 4, herinner: 3 };
  /* Wat er nu speelt, urgentste eerst. `punten` komt uit PLGarage.status():
     "Nog nooit uitgelezen" en "N dagen niet uitgelezen" staan al als chip en
     tellen hier niet. Gelijke urgentie houdt de volgorde van de bron. */
  function kandidaten(c) {
    c = c || {};
    var u = [];
    (c.punten || []).forEach(function (p, i) {
      if (!p || !p.tekst || /uitgelezen$/.test(p.tekst)) return;
      var soort = p.ernst === 'rood' ? 'rood' : p.ernst === 'oranje' ? 'oranje' : 'info';
      u.push({ id: 'punt' + i, soort: soort, titel: p.tekst, tekst: soort === 'rood' ? 'Laat dit snel nakijken' : 'Bekijk het in Mijn voertuigen', actie: 'garage', gewicht: GEWICHT[soort] });
    });
    if (c.winter) u.push({ id: 'winter', soort: 'winter', gewicht: GEWICHT.winter });
    var kw = c.pidVals ? Number(c.pidVals['0105']) : NaN;
    if ((c.verbonden || c.demo) && c.pidVals && c.pidVals['0105'] != null && isFinite(kw) && kw < 60)
      u.push({ id: 'koud', soort: 'live', titel: 'Motor nog koud (' + Math.round(kw) + ' °C)', tekst: 'Rustig optrekken tot het koelwater rond 70 °C is', gewicht: GEWICHT.live });
    // De aandrijfvorm is een schatting uit RDW (#695): één vraag per auto.
    if (c.vormVraag && c.vormVraag.id)
      u.push({ id: 'vorm', soort: 'vraag', titel: c.vormVraag.vraag, tekst: 'RDW noemt alleen vermogens; daaruit schatten we ' + (c.vormVraag.naam || 'de aandrijving') + '. Jouw antwoord maakt het zeker, en bepaalt welke metingen en bevindingen gelden.', kenmerk: c.vormVraag.id, gewicht: GEWICHT.vraag });
    // "Niet nodig" verbergt hem blijvend voor dit account (#715).
    if (c.herinner && !c.herinner.aan && !c.herinnerWeg)
      u.push({ id: 'herinner', soort: 'herinner', titel: 'Herinner me aan de APK', tekst: 'Ook onderhoud en terugroepacties, 30 en 7 dagen vooraf', actie: 'herinner', gewicht: GEWICHT.herinner });
    return u.map(function (x, i) { x._i = i; return x; })
      .sort(function (a, b) { return b.gewicht - a.gewicht || a._i - b._i; });
  }

  /* De indeling uit de opgeslagen lijst, aangevuld tot hij compleet is. Een
     onbekend blok of doel valt weg; een blok dat ontbreekt komt achteraan,
     uit. Zonder lijst: de basis. Geeft { basis, blokken:[{id,aan}], snel }. */
  function indeling(lijst, standaard) {
    var basisId = BASIS[standaard] ? standaard : 'bestuurder';
    var l = Array.isArray(lijst) ? lijst.filter(function (x) { return PATROON.test(String(x)); }) : [];
    l.forEach(function (x) { var m = /^p:(.+)$/.exec(x); if (m && BASIS[m[1]]) basisId = m[1]; });
    var bron = l.some(function (x) { return /^-?b:/.test(x); }) ? l : BASIS[basisId].blokken.map(function (x) { return x.charAt(0) === '-' ? '-b:' + x.slice(1) : 'b:' + x; });
    var blokken = [], gezien = {};
    bron.forEach(function (x) {
      var m = /^(-?)b:(.+)$/.exec(x);
      if (!m || !BLOKKEN[m[2]] || gezien[m[2]]) return;
      gezien[m[2]] = true; blokken.push({ id: m[2], aan: !m[1] });
    });
    Object.keys(BLOKKEN).forEach(function (id) { if (!gezien[id]) blokken.push({ id: id, aan: false }); });
    var snel = l.filter(function (x) { return /^s:/.test(x); }).map(function (x) { return x.slice(2); })
      .filter(function (x, i, a) { return SNEL[x] && a.indexOf(x) === i; });
    if (!l.some(function (x) { return /^s:/.test(x); })) snel = BASIS[basisId].snel.slice();
    return { basis: basisId, blokken: blokken, snel: snel.slice(0, SNEL_MAX) };
  }
  function naarLijst(ind) {
    var u = ['p:' + ind.basis];
    ind.blokken.forEach(function (b) { u.push((b.aan ? '' : '-') + 'b:' + b.id); });
    ind.snel.slice(0, SNEL_MAX).forEach(function (s) { u.push('s:' + s); });
    // Alles uitgezet is een keuze: zonder s:-regel zou het laden de standaard teruggeven.
    if (!ind.snel.length) u.push('s:geen');
    return u;
  }
  /* Een blok of doel één plek op of neer. Puur: geeft een nieuwe lijst. */
  function verschuif(lijst, i, stap) {
    var j = i + stap, l = lijst.slice();
    if (i < 0 || j < 0 || i >= l.length || j >= l.length) return l;
    var x = l[i]; l[i] = l[j]; l[j] = x;
    return l;
  }

  // ── De app ───────────────────────────────────────────────────────
  var el = function (id) { return document.getElementById(id); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function melding(t) { try { if (typeof showToast === 'function') showToast(t); } catch (e) { console.warn('PLThuis: melding', e); } }
  function wie() { try { return String((window.currentUser && window.currentUser.user) || '').toLowerCase(); } catch (e) { return ''; } }
  /* Waar een tik op de auto heen gaat (18-11-2026). Tot dan alleen naar Mijn
     voertuigen bij rol 'klant'; elke andere rol kwam zonder verbinding op de
     Kenteken-check uit, terwijl de kaart zijn auto toont. Een voertuig wint. */
  function autoDoel(o) { return o.voertuig ? 'garage' : o.verbonden ? 'live' : 'kenteken'; }
  function isKlant() { try { var u = window.currentUser; return !!(u && String(u.role || '').toLowerCase() === 'klant'); } catch (e) { return false; } }
  function isDemo() { try { return typeof demoMode !== 'undefined' && !!demoMode; } catch (e) { return false; } }
  function isVerbonden() { try { return typeof connected !== 'undefined' && !!connected && !isDemo(); } catch (e) { return false; } }
  function cfgAan(d) { try { return !d.cfg || typeof featOn !== 'function' || featOn(d.cfg); } catch (e) { console.warn('PLThuis: config onleesbaar', e); return true; } }
  function garageModus() { try { return document.body.classList.contains('pl-garage'); } catch (e) { return false; } }

  var LOKAAL = 'pl_thuis';
  // Kaarten in "Voor jou nu" die je met "Niet nodig" wegzette (#715), per
  // account op dit toestel: { u: <account>, ids: [...] }.
  var WEG = 'pl_thuis_weg';
  function wegLijst() {
    try { var k = JSON.parse(localStorage.getItem(WEG) || 'null'); return k && k.u === wie() && Array.isArray(k.ids) ? k.ids : []; }
    catch (e) { console.warn('PLThuis: weggezette kaarten onleesbaar', e); return []; }
  }
  function wegGezet(id) { return wegLijst().indexOf(id) >= 0; }
  function zetWeg(id) {
    var l = wegLijst(); if (l.indexOf(id) < 0) l.push(id);
    try { localStorage.setItem(WEG, JSON.stringify({ u: wie(), ids: l })); }
    catch (e) { console.warn('PLThuis: kaart niet blijvend verborgen', e); melding('Verborgen tot de app sluit — niet bewaard op dit toestel'); }
  }
  function opgeslagen() {
    try { var p = window.PLVoorkeur && PLVoorkeur.huidig && PLVoorkeur.huidig(); if (isKlant() && p && Array.isArray(p.thuis)) return p.thuis; }
    catch (e) { console.warn('PLThuis: voorkeur onleesbaar', e); }
    try { var k = JSON.parse(localStorage.getItem(LOKAAL) || 'null'); if (k && k.u === wie() && Array.isArray(k.l)) return k.l; }
    catch (e) { console.warn('PLThuis: indeling op dit toestel onleesbaar', e); }
    return null;
  }
  function huidig() { return indeling(opgeslagen(), garageModus() ? 'garage' : 'bestuurder'); }

  function apkDagen(datum) {
    if (!datum) return null;
    var d = Date.parse(String(datum).length === 8 ? String(datum).replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3') : datum);
    return isFinite(d) ? Math.round((d - Date.now()) / 864e5) : null;
  }
  function context() {
    var c = { verbonden: isVerbonden(), demo: isDemo(), pidVals: null, foutcodes: null, punten: [], open: null, apkDagen: null, gezienDagen: null, naam: '', sub: '', foto: null, winter: false, herinner: null, herinnerWeg: false, vormVraag: null };
    try { c.pidVals = typeof pidVals !== 'undefined' ? pidVals : null; } catch (e) { c.pidVals = null; }
    try { c.checkVandaag = !!(c.verbonden && window.PLOpstart && PLOpstart.checkVandaag()); } catch (e) { console.warn('PLThuis: dagcheck onleesbaar', e); }
    try {
      var s = window.PLFoutcodes && PLFoutcodes.staat().scan;
      if (s && s.codes) {
        // Bevestigd én permanent is één code, net als in PLFoutcodes.stoplicht().
        c.foutcodes = new Set([].concat(s.codes.bevestigd || [], s.codes.permanent || [])).size;
      }
    } catch (e) { console.warn('PLThuis: foutcodes onleesbaar', e); }
    var v = null;
    try { v = window.PLGarage && PLGarage.actief ? PLGarage.actief() : null; } catch (e) { console.warn('PLThuis: voertuig onleesbaar', e); }
    // Verbonden met een auto die niet het actieve voertuig is: dan de auto aan de adapter.
    var vi = null; try { vi = typeof vehicleInfo !== 'undefined' ? vehicleInfo : null; } catch (e) { vi = null; }
    var gekoppeld = null; try { gekoppeld = window.PLGarage && PLGarage.gekoppeld ? PLGarage.gekoppeld() : null; } catch (e) { gekoppeld = null; }
    if ((c.verbonden || c.demo) && vi && vi.merk && !(gekoppeld && v && gekoppeld.id === v.id)) {
      c.naam = [vi.merk, vi.model, vi.year].filter(Boolean).join(' ');
      c.sub = c.demo ? 'Gesimuleerd — er wordt niets bewaard' : 'Herkend aan de adapter';
      v = c.demo ? null : (gekoppeld || null);
    }
    if (v) {
      c.naam = c.naam || v.naam || [v.merk, v.model].filter(Boolean).join(' ') || 'Mijn voertuig';
      if (!c.sub) c.sub = v.kenteken ? String(v.kenteken).toUpperCase() : [v.merk, v.model].filter(Boolean).join(' ');
      try { var st = PLGarage.status ? PLGarage.status(v) : null; if (st) c.punten = st.punten; } catch (e) { console.warn('PLThuis: status onleesbaar', e); }
      c.open = (v.aantal && typeof v.aantal.openIssues === 'number') ? v.aantal.openIssues : null;
      c.apkDagen = apkDagen(v.apk_tot);
      c.gezienDagen = v.laatst_gezien ? Math.max(0, Math.round((Date.now() - new Date(v.laatst_gezien)) / 864e5)) : null;
    } else if (!c.naam) {
      var m = null; try { m = window.PLZonder && PLZonder.mijnAuto ? PLZonder.mijnAuto() : null; } catch (e) { console.warn('PLThuis: mijn auto onleesbaar', e); }
      if (m && m.kent) { c.naam = [m.merk, m.model].filter(Boolean).join(' ') || m.kent; c.sub = m.kent; c.apkDagen = apkDagen(m.keuring); }
    }
    try { var img = el('welcomeAuto'); if (img && !img.hidden && img.getAttribute('src')) c.foto = img.getAttribute('src'); } catch (e) { c.foto = null; }
    try { var w = el('plWinterKaart'); c.winter = !!(w && w.innerHTML.trim()); } catch (e) { c.winter = false; }
    try { c.herinner = window.PLHerinner ? PLHerinner.regel() : null; } catch (e) { console.warn('PLThuis: herinnering onleesbaar', e); }
    c.herinnerWeg = wegGezet('herinner');
    try { c.vormVraag = window.PLKenmerk && PLKenmerk.vormVraagLive ? PLKenmerk.vormVraagLive() : null; } catch (e) { console.warn('PLThuis: vormvraag onleesbaar', e); }
    return c;
  }

  // De opmaak staat in pidlane-stijl.css (stijl Glas, 25-12-2026). Hier geen kleuren: test-stijl.js keurt ze af.
  function ic(naam) { return window.plIcoon ? plIcoon(naam) : ''; }
  var LAND = '<svg class="th-land" id="plThuisLand" viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="thLucht" x1="0" y1="0" x2="0" y2="1"><stop class="l1" offset="0"/><stop class="l2" offset=".6"/><stop class="l3" offset="1"/></linearGradient></defs>' +
    '<rect width="390" height="182" fill="url(#thLucht)"/><circle class="zon" cx="292" cy="150" r="17"/><circle class="zon" cx="292" cy="150" r="44" opacity=".22"/>' +
    '<path class="b1" d="M0 158L48 126L92 150L150 108L206 152L258 134L318 158L390 122V200H0z"/><path class="b2" d="M0 176Q70 152 150 170T300 168T390 160V330H0z"/>' +
    '<path class="weg" d="M172 172H214L420 330H-40z"/><path class="str" d="M191 174h4l3 22h-10zM187 206h13l5 34h-23zM180 254h27l10 76h-47zM172 172L-40 330h16L175 172zM214 172L420 330h-16L211 172z"/></svg>';
  // Zonder foto een getekende auto, van achteren: hij rijdt de weg op.
  var WAGEN = '<svg class="th-wagen" id="plThuisWagen" viewBox="0 0 200 142" aria-hidden="true"><ellipse class="w" cx="100" cy="132" rx="92" ry="9" opacity=".45"/><rect class="w" x="22" y="98" width="30" height="36" rx="7"/><rect class="w" x="148" y="98" width="30" height="36" rx="7"/>' +
    '<path class="k2" d="M48 12Q100 2 152 12Q162 34 170 54H30Q38 34 48 12z"/><path class="r" d="M55 19Q100 11 145 19Q152 34 158 50H42Q48 34 55 19z"/><path class="rg" d="M60 22Q82 17 104 17L84 48H48Q53 34 60 22z" opacity=".35"/>' +
    '<path class="k" d="M30 52H170Q184 58 185 76V104Q185 114 175 114H25Q15 114 15 104V76Q16 58 30 52z"/><path class="k2" d="M18 96H182V104Q182 118 170 118H30Q18 118 18 104z"/>' +
    '<path class="a" d="M17 66Q34 62 54 66L50 80H16zM183 66Q166 62 146 66L150 80H184z"/><rect class="p" x="74" y="76" width="52" height="14" rx="2.5"/></svg>';
  var PIL = { geen: 'Geen adapter', demo: 'Simulatie', verbonden: 'Live', gecheckt: 'Live · gecheckt' };
  var NU_ICOON = { rood: 'lampje', oranje: 'lampje', live: 'koelwater', info: 'info', herinner: 'info' };

  var _nuI = 0, _sleutel = '', _nuLijst = [];
  function bouw() {
    var doel = el('plThuis');
    if (!doel || doel.dataset.gebouwd) return !!doel;
    doel.dataset.gebouwd = '1';
    doel.innerHTML =
      '<section class="th-held" id="plThuisHeld" aria-label="Je auto">' +
        '<div class="th-kop"><div class="th-auto" id="plThuisAuto" onclick="PLThuis.auto()"><span class="th-ring" id="plThuisRing" data-k="stil">' + ic('auto') + '</span>' +
          '<div class="th-namen"><div class="th-kop-t" id="plThuisKopT">Mijn auto</div><div class="th-naam" id="plThuisNaam">Mijn auto</div></div></div>' +
          '<button type="button" class="th-pil" id="plThuisPil" onclick="PLThuis.pil()"></button></div>' +
        '<div class="th-sub" id="plThuisSub"></div>' +
        '<div class="th-beeld" id="plThuisBeeld">' + LAND +
          '<div class="th-chips" id="plThuisChips"></div>' +
          '<div class="th-rijder" onclick="PLThuis.auto()"><img class="th-foto" id="plThuisFoto" alt="" hidden>' + WAGEN + '</div>' +
          '<button type="button" class="g-knop hoofd th-cta" id="plVerbindBtn" onclick="PLThuis.verbind()" hidden>' + ic('stekker') + 'Verbind adapter</button>' +
          '<button type="button" class="g-knop hoofd th-cta" id="plCheckBtn" onclick="PLNav.check()" hidden>Check mijn auto <small>±30 s</small></button>' +
          '<button type="button" class="g-knop hoofd th-cta" id="plLiveBtn" onclick="PLNav.tab(\'live\')" hidden>Naar Live</button>' +
        '</div>' +
        '<div class="th-mini" id="plThuisMini"></div>' +
      '</section>' +
      '<div id="plThuisBlokken">' +
        '<section class="th-blok" data-blok="nu" id="plThuisNu"><div id="plThuisNuKaart"></div></section>' +
        '<section class="th-blok" data-blok="snel" id="plThuisSnel"><div class="g-kop">Snel naar</div><div class="th-tegels" id="plThuisTegels"></div></section>' +
        '<section class="th-blok" data-blok="fav" id="plThuisFav"><button type="button" class="g-tegel g-melding" onclick="PLThuis.favorieten()">' + ic('ster') + '<b class="th-nu-tx">Favorieten</b>' + ic('verder') + '</button></section>' +
        '<section class="th-blok" data-blok="alle" id="plThuisAlle"><button type="button" class="g-tegel g-rij" id="plAllesBtn" onclick="openDoor(\'alle\')">Alle functies' + ic('verder') + '</button></section>' +
      '</div>' +
      '<button type="button" class="th-aanpas" id="plThuisAanpas" onclick="PLThuis.aanpassen()">Startscherm aanpassen</button>';
    // De winterkaart hoort voortaan in laag 2; PLWinter blijft hem zelf tekenen.
    var w = el('plWinterKaart'); if (w) el('plThuisNu').appendChild(w);
    return true;
  }

  function miniKnoppen(t) {
    if (t === 'geen') return [['Kenteken-check', 'PLZonder.kenteken()'], ['Foutcode opzoeken', 'PLZonder.foutcode()'], ['Probeer demo', 'PLZonder.simuleer()']];
    if (t === 'demo') return [['Live', "PLNav.tab('live')"], ['Rapporten', "PLNav.tab('rapporten')"], ['Stop simulatie', 'PLZonder.stopDemo()']];
    return t === 'gecheckt' ? [['Check opnieuw', 'PLNav.check()'], ['Rapporten', "PLNav.tab('rapporten')"], ['Laat meekijken', "PLNav.expert('deel')"]]
      : [['Live', "PLNav.tab('live')"], ['Rapporten', "PLNav.tab('rapporten')"], ['Laat meekijken', "PLNav.expert('deel')"]];
  }

  function teken() {
    if (!bouw()) return;
    var c = context(), t = toestand(c), hk = hoofdknop(t), ch = chips(c), ind = huidig();
    // Zonder auto (geen adapter, geen demo) krijgt elke meetkaart onder Alle
    // functies een 🔌 (pidlane.css, #705): wat er na het verbinden vrijkomt.
    document.body.classList.toggle('pl-zonder-auto', t === 'geen');
    var nu = kandidaten(c);
    var snel = ind.snel.filter(function (id) { return (!SNEL[id].klant || isKlant()) && cfgAan(SNEL[id]); });
    var sleutel = JSON.stringify([t, hk, ch, c.naam, c.sub, c.foto, nu.map(function (x) { return x.id + x.titel; }), ind, snel, isKlant(), _nuI]);
    if (sleutel === _sleutel) return;
    _sleutel = sleutel;
    el('plThuisHeld').dataset.t = t;
    var pil = el('plThuisPil'); pil.textContent = PIL[t]; pil.dataset.t = t;
    pil.setAttribute('aria-label', t === 'geen' ? 'Geen adapter verbonden — tik om te verbinden' : 'Verbindingspaneel openen');
    el('plThuisNaam').textContent = c.naam || 'Mijn auto';
    el('plThuisKopT').hidden = !c.naam;   // anders staat er twee keer "Mijn auto"
    el('plThuisSub').textContent = c.sub || (t === 'geen' ? 'Verbind je adapter of kies hieronder wat zonder kan' : '');
    var foto = el('plThuisFoto'), ring = el('plThuisRing');
    if (c.foto) { if (foto.getAttribute('src') !== c.foto) foto.src = c.foto; foto.hidden = false; } else foto.hidden = true;
    ring.dataset.k = ringKleur(ch);
    // Een eigen foto (data-URI, PLGarage) heeft een achtergrond en vult het beeld; de standaardfoto's zijn uitgeknipt.
    var eigen = /^data:/.test(c.foto || '');
    el('plThuisBeeld').dataset.foto = c.foto ? (eigen ? 'eigen' : 'los') : 'geen';
    el('plThuisWagen').style.display = c.foto ? 'none' : ''; el('plThuisLand').style.display = eigen ? 'none' : '';
    el('plThuisChips').innerHTML = ch.map(function (x) { return '<div class="th-chip" data-k="' + x.k + '" data-n="' + x.n + '"><b>' + esc(x.w) + '</b><small>' + esc(x.l) + '</small></div>'; }).join('');
    el('plVerbindBtn').hidden = hk !== 'verbind';
    el('plCheckBtn').hidden = hk !== 'check';
    el('plLiveBtn').hidden = hk !== 'live';
    el('plThuisMini').innerHTML = miniKnoppen(t).map(function (b) { return '<button type="button" class="g-knop" onclick="' + b[1] + '">' + esc(b[0]) + '</button>'; }).join('');
    // Laag 2: één kaart. De winterkaart is een eigen element van PLWinter.
    _nuLijst = nu;
    if (_nuI >= nu.length) _nuI = 0;
    var k = nu[_nuI], w = el('plWinterKaart'), kaart = el('plThuisNuKaart');
    var volg = nu.length > 1 ? '<button type="button" class="g-knop th-volgende" onclick="event.stopPropagation();PLThuis.volgende()" aria-label="Volgende melding">' + (_nuI + 1) + '/' + nu.length + ic('verder') + '</button>' : '';
    if (w) w.hidden = !(k && k.soort === 'winter');
    if (!k || k.soort === 'winter') kaart.innerHTML = k && nu.length > 1 ? '<div class="th-volg-los">' + volg + '</div>' : '';
    // De herinnering vraagt een keuze (#715): Aanzetten of Niet nodig, de uitleg achter ⓘ.
    else if (k.soort === 'herinner') kaart.innerHTML = '<div class="g-tegel g-melding th-nu" data-s="herinner" data-nu="' + esc(k.id) + '">' + ic(NU_ICOON.herinner) + '<span class="th-nu-tx"><b>' + esc(k.titel) +
      ' <button type="button" class="th-info" aria-label="Uitleg" aria-expanded="false" onclick="PLThuis._info(this)">' + ic('info') + '</button></b><small hidden>' + esc(k.tekst) + '</small>' +
      '<span class="th-keus"><button type="button" class="g-knop accent th-k-ja" onclick="PLThuis.nuActie()">Aanzetten</button><button type="button" class="g-knop th-k-nee" onclick="PLThuis.nietNodig()">Niet nodig</button></span></span>' + volg + '</div>';
    // De vormvraag (#695): Ja of Nee, de uitleg achter ⓘ. Het antwoord blijft per auto (PLWaarneming).
    else if (k.soort === 'vraag') kaart.innerHTML = '<div class="g-tegel g-melding th-nu" data-s="info" data-nu="' + esc(k.id) + '">' + ic(NU_ICOON.info) + '<span class="th-nu-tx"><b>' + esc(k.titel) +
      ' <button type="button" class="th-info" aria-label="Uitleg" aria-expanded="false" onclick="PLThuis._info(this)">' + ic('info') + '</button></b><small hidden>' + esc(k.tekst) + '</small>' +
      '<span class="th-keus"><button type="button" class="g-knop accent th-k-ja" onclick="PLThuis.antwoord(true)">Ja</button><button type="button" class="g-knop th-k-nee" onclick="PLThuis.antwoord(false)">Nee</button></span></span>' + volg + '</div>';
    else kaart.innerHTML = '<button type="button" class="g-tegel g-melding th-nu" data-s="' + k.soort + '" data-nu="' + esc(k.id) + '" onclick="PLThuis.nuActie()">' + ic(NU_ICOON[k.soort] || 'info') + '<span class="th-nu-tx"><b>' + esc(k.titel) + '</b><small>' + esc(k.tekst) + '</small></span>' + volg + '</button>';
    // Laag 3: de blokken in hun volgorde.
    var bl = el('plThuisBlokken');
    ind.blokken.forEach(function (b, i) {
      var s = bl.querySelector('[data-blok="' + b.id + '"]'); if (!s) return;
      s.style.order = i;
      s.hidden = !b.aan || (b.id === 'nu' && !nu.length) || (b.id === 'snel' && !snel.length);
    });
    el('plThuisTegels').innerHTML = snel.map(function (id) {
      var d = SNEL[id];
      return '<button type="button" class="g-tegel th-tegel" data-snel="' + id + '" onclick="' + d.on + '">' + ic(d.ic) + '<b>' + esc(d.t) + '</b><small>' + esc(d.d) + '</small></button>';
    }).join('');
  }

  // ── Handelingen ──────────────────────────────────────────────────
  function verbind() {
    try { if (typeof logUsage === 'function') logUsage('thuis', 'verbind'); } catch (e) { console.warn('PLThuis: logUsage', e); }
    try { if (typeof obdChipTap === 'function') { obdChipTap(); return; } el('connOv').classList.remove('hidden'); }
    catch (e) { console.warn('PLThuis: verbindscherm opent niet', e); melding('Het verbindscherm opent nu niet — probeer het opnieuw'); }
  }
  function nuActie() {
    var k = _nuLijst[_nuI]; if (!k) return;
    try { if (typeof logUsage === 'function') logUsage('thuis_nu', k.id); } catch (e) { console.warn('PLThuis: logUsage', e); }
    try {
      if (k.actie === 'herinner' && window.PLHerinner) PLHerinner.zet(true);
      else if (k.actie === 'garage' && window.PLGarage) { var v = PLGarage.actief(); PLGarage.open(v ? v.id : undefined); }
    } catch (e) { console.warn('PLThuis: actie ' + k.id + ' mislukt', e); melding('Dit opent nu niet — probeer het opnieuw'); }
  }

  // ── De editor ────────────────────────────────────────────────────
  var _form = null;
  function aanpassen() {
    try { if (typeof closeKebab === 'function') closeKebab(); } catch (e) { console.warn('PLThuis: Meer niet gesloten', e); }
    _form = JSON.parse(JSON.stringify(huidig()));
    var ov = el('plThuisOv');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'plThuisOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Startscherm aanpassen');
      document.body.appendChild(ov);
      ov.addEventListener('click', function (e) { if (e.target === ov) sluit(); });
    }
    ov.hidden = false;
    tekenForm();
  }
  function sluit() { var ov = el('plThuisOv'); if (ov) ov.hidden = true; _form = null; }
  function knopOpNeer(soort, i, n) {
    return '<button type="button" class="g-knop rond th-pk" aria-label="Omhoog" onclick="PLThuis._schuif(\'' + soort + '\',' + i + ',-1)"' + (i === 0 ? ' disabled' : '') + '>' + ic('omhoog') + '</button>' +
      '<button type="button" class="g-knop rond th-pk" aria-label="Omlaag" onclick="PLThuis._schuif(\'' + soort + '\',' + i + ',1)"' + (i === n - 1 ? ' disabled' : '') + '>' + ic('omlaag') + '</button>';
  }
  function tekenForm() {
    var ov = el('plThuisOv'); if (!ov || !_form) return;
    var f = _form, h = '<div class="th-doos"><div class="th-ek"><b>Startscherm aanpassen</b><button type="button" class="g-knop rond th-x" aria-label="Sluiten" onclick="PLThuis._sluit()">' + ic('kruis') + '</button></div>';
    h += '<div class="g-kop">Beginnen vanaf</div><div class="th-basis">' + Object.keys(BASIS).map(function (b) {
      return '<button type="button" class="g-knop" aria-pressed="' + (f.basis === b) + '" onclick="PLThuis._basis(\'' + b + '\')">' + esc(BASIS[b].naam) + '</button>';
    }).join('') + '</div>';
    h += '<div class="g-kop">Blokken</div><div class="g-tegel th-er"><div class="tx"><b>De auto</b><small>status en hoofdknop, altijd bovenaan</small></div><span class="th-vast">VAST</span></div>';
    f.blokken.forEach(function (b, i) {
      h += '<div class="g-tegel th-er" data-blok="' + b.id + '"><input type="checkbox" id="thB_' + b.id + '" ' + (b.aan ? 'checked ' : '') + 'onchange="PLThuis._blok(\'' + b.id + '\',this.checked)">' +
        '<label class="tx" for="thB_' + b.id + '"><b>' + esc(BLOKKEN[b.id].naam) + '</b><small>' + esc(BLOKKEN[b.id].uitleg) + '</small></label>' + knopOpNeer('blok', i, f.blokken.length) + '</div>';
    });
    h += '<div class="g-kop">Snel naar · ' + f.snel.length + ' van hoogstens ' + SNEL_MAX + '</div>';
    f.snel.forEach(function (id, i) {
      h += '<div class="g-tegel th-er" data-snel="' + id + '"><input type="checkbox" id="thS_' + id + '" checked onchange="PLThuis._snel(\'' + id + '\',this.checked)"><label class="tx" for="thS_' + id + '"><b>' + esc(SNEL[id].t) + '</b><small>' + esc(SNEL[id].d) + '</small></label>' + knopOpNeer('snel', i, f.snel.length) + '</div>';
    });
    Object.keys(SNEL).filter(function (id) { return f.snel.indexOf(id) < 0 && (!SNEL[id].klant || isKlant()); }).forEach(function (id) {
      h += '<div class="g-tegel th-er" data-snel="' + id + '"><input type="checkbox" id="thS_' + id + '" onchange="PLThuis._snel(\'' + id + '\',this.checked)"' + (f.snel.length >= SNEL_MAX ? ' disabled' : '') + '><label class="tx" for="thS_' + id + '"><b>' + esc(SNEL[id].t) + '</b><small>' + esc(SNEL[id].d) + '</small></label></div>';
    });
    h += '<div class="th-uitleg">Wat je verbergt blijft bereikbaar via Meer en de wizard.' + (isKlant() ? ' Je indeling staat in je account en geldt op elk toestel.' : ' Je indeling staat op dit toestel.') + '</div>';
    h += '<button type="button" class="g-knop hoofd accent th-bewaar" onclick="PLThuis._bewaar()">Bewaren</button></div>';
    ov.innerHTML = h;
  }
  async function bewaar() {
    if (!_form) return;
    var l = naarLijst(_form);
    try { localStorage.setItem(LOKAAL, JSON.stringify({ u: wie(), l: l })); } catch (e) { console.warn('PLThuis: indeling niet op dit toestel bewaard', e); }
    var waar = 'op dit toestel';
    if (isKlant() && window.PLVoorkeur && PLVoorkeur.zetEen) {
      try { await PLVoorkeur.zetEen('thuis', l); waar = 'in je account'; }
      catch (e) { console.warn('PLThuis: indeling niet in het account bewaard', e); melding('⚠️ Niet in je account bewaard (' + (e && e.message || e) + ') — wel op dit toestel'); }
    }
    try { if (typeof logUsage === 'function') logUsage('thuis_indeling', l.join(',')); } catch (e) { console.warn('PLThuis: logUsage', e); }
    sluit(); _sleutel = ''; teken();
    melding('✓ Startscherm bewaard ' + waar);
  }

  function start() {
    teken();
    var tik = function () {
      try { var ws = el('welcomeScreen'); if (ws && !ws.classList.contains('hidden')) teken(); }
      catch (e) { console.warn('PLThuis: verversen mislukt', e); }
    };
    // Alleen in beeld (PLRust, #691).
    if (window.PLRust) PLRust.elke(1000, tik, 'startscherm'); else setInterval(tik, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.PLThuis = {
    teken: function () { _sleutel = ''; teken(); },
    verbind: verbind,
    aanpassen: aanpassen,
    auto: function () {
      try {
        var v = window.PLGarage && PLGarage.actief && PLGarage.actief();
        var doel = autoDoel({ voertuig: !!v, verbonden: isVerbonden() || isDemo() });
        if (doel === 'garage') PLGarage.open(v.id);
        else if (doel === 'live') PLNav.tab('live');
        else if (window.PLZonder) PLZonder.kenteken();
      } catch (e) { console.warn('PLThuis: auto opent niet', e); }
    },
    pil: function () { if (isVerbonden() || isDemo()) { try { obdChipTap(); } catch (e) { console.warn('PLThuis: verbindingspaneel', e); } } else verbind(); },
    favorieten: function () { var b = el('favBtn'); if (b) b.click(); },
    nietNodig: function () {
      var k = _nuLijst[_nuI]; if (!k) return;
      try { if (typeof logUsage === 'function') logUsage('thuis_nu_weg', k.id); } catch (e) { console.warn('PLThuis: logUsage', e); }
      zetWeg(k.id); _nuI = 0; _sleutel = ''; teken();
    },
    antwoord: function (ja) {
      var k = _nuLijst[_nuI]; if (!k || !k.kenmerk) return;
      try { if (typeof logUsage === 'function') logUsage('thuis_vraag', k.kenmerk + ':' + (ja ? 'ja' : 'nee')); } catch (e) { console.warn('PLThuis: logUsage', e); }
      var ok = false;
      try { ok = !!(window.PLKenmerk && PLKenmerk.antwoord(k.kenmerk, !!ja)); } catch (e) { console.warn('PLThuis: antwoord niet bewaard', e); }
      melding(ok ? 'Bewaard voor deze auto' : 'Niet bewaard — probeer het opnieuw');
      _nuI = 0; _sleutel = ''; teken();
    },
    _info: function (b) {
      var sm = b && b.closest('.th-nu-tx') && b.closest('.th-nu-tx').querySelector('small'); if (!sm) return;
      sm.hidden = !sm.hidden; b.setAttribute('aria-expanded', String(!sm.hidden));
    },
    volgende: function () { _nuI = _nuLijst.length ? (_nuI + 1) % _nuLijst.length : 0; _sleutel = ''; teken(); },
    nuActie: nuActie,
    _sluit: sluit,
    _bewaar: bewaar,
    _basis: function (b) { if (!BASIS[b]) return; _form = indeling(['p:' + b], b); tekenForm(); },
    _blok: function (id, aan) { _form.blokken.forEach(function (b) { if (b.id === id) b.aan = !!aan; }); tekenForm(); },
    _snel: function (id, aan) {
      var i = _form.snel.indexOf(id);
      if (aan && i < 0 && _form.snel.length < SNEL_MAX) _form.snel.push(id);
      else if (!aan && i >= 0) _form.snel.splice(i, 1);
      tekenForm();
    },
    _schuif: function (soort, i, stap) {
      if (soort === 'blok') _form.blokken = verschuif(_form.blokken, i, stap);
      else _form.snel = verschuif(_form.snel, i, stap);
      tekenForm();
    },
    _kern: { BLOKKEN: BLOKKEN, SNEL: SNEL, SNEL_MAX: SNEL_MAX, BASIS: BASIS, PATROON: PATROON, toestand: toestand, hoofdknop: hoofdknop, chips: chips, ringKleur: ringKleur, kandidaten: kandidaten, indeling: indeling, naarLijst: naarLijst, verschuif: verschuif, miniKnoppen: miniKnoppen, autoDoel: autoDoel }
  };
})();
