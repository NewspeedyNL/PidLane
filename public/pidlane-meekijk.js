/* ═══════════════════════════════════════════════════════════════════
   pidlane-meekijk.js — PLMeekijk: beheer kijkt mee met een code van de klant
   ───────────────────────────────────────────────────────────────────
   WAT DIT IS (10-10-2026)
   Een klant maakt in Mijn voertuigen een meekijkcode (zes tekens, zeven
   dagen, intrekbaar). Met die code ziet een beheerder hier de voertuigen van
   die klant, met de open punten en de eigen sensoren, en kan hij eigen
   sensoren (PIDs) toevoegen — zo voorzie je een klant van meer PIDs of kijk je
   mee bij een probleem.

   WAT HET NIET KAN, MET OPZET
   Niets wijzigen en niets verwijderen: een sensor die er al staat weigert de
   server (409). Zonder geldige code is er niets te zien: de toegang hangt aan
   wat de klant zelf aanzette, niet aan de rol beheerder alleen. De klant ziet
   in Mijn voertuigen hoe vaak er gekeken is en hoeveel sensoren erbij kwamen.

   Server: POST /admin/meekijk (handleAdminMeekijk in worker.js), alleen met
   een sessie met rol admin. Test: test-meekijk.js (server), bproef-meekijk.js
   (dit scherm). Laadvolgorde: na pidlane-plfetch.js.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var _st = { code: '', data: null, fout: '', bezig: false, form: null };

  var esc = function (x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function melding(t) { try { if (typeof showToast === 'function') showToast(t); } catch (e) { console.warn('PLMeekijk: melding', e); } }

  async function api(actie, data) {
    if (typeof plFetch !== 'function') throw new Error('plFetch ontbreekt');
    var r = await plFetch('/admin/meekijk', { method: 'POST', json: Object.assign({ actie: actie, code: _st.code }, data || {}) });
    var d = {};
    try { d = await r.json(); } catch (e) { throw new Error('Onleesbaar antwoord van de server (' + r.status + ')'); }
    if (!r.ok || !d.ok) throw new Error(d.error || ('Serverfout ' + r.status));
    return d;
  }

  function open() {
    if (!(typeof isAdmin === 'function' && isAdmin())) { melding('Meekijken is er voor beheerders'); return; }
    var ov = document.getElementById('plMkOv');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'plMkOv';
      PLCheck.ov(ov).classList.add('plc-boven');
      ov.innerHTML = PLCheck.pagina(PLCheck.kop({ ic: 'sleuteltje', titel: 'Voertuigen van een klant', sluit: 'PLMeekijk.sluit()' }) + '<div id="plMkBody"></div>');
      document.body.appendChild(ov);
    }
    ov.style.display = 'flex';
    teken();
  }
  // Dicht = alles weg: een volgende klant begint niet met de gegevens van de vorige.
  function sluit() {
    var ov = document.getElementById('plMkOv'); if (ov) ov.style.display = 'none';
    _st = { code: '', data: null, fout: '', bezig: false, form: null };
  }

  function waarde(v, k) { return v[k] === null || v[k] === undefined || v[k] === '' ? '' : v[k]; }
  function tekenVoertuig(v, issues) {
    var tech = [waarde(v, 'merk'), waarde(v, 'model'), waarde(v, 'bouwjaar'), waarde(v, 'motor'), waarde(v, 'brandstof'), waarde(v, 'transmissie')].filter(Boolean).join(' · ');
    var h = '<div class="fc-blok mk-v" data-vid="' + esc(v.id) + '"><div class="fc-bh mk-naam">' + esc(v.naam || v.merk || 'Voertuig') +
      (v.status === 'archief' ? ' <span class="fc-nvt">(archief)</span>' : '') + '</div>' +
      '<div class="fc-uitleg mk-klein">' + (v.kenteken ? esc(v.kenteken) + ' · ' : '') + esc(tech || '—') + '</div>' +
      '<div class="fc-uitleg mk-klein">' + (v.kmstand ? esc(v.kmstand) + ' km' : 'km onbekend') + (v.apk_tot ? ' · APK tot ' + esc(v.apk_tot) : '') + '</div>';
    var eigen = v.eigen_pids || [];
    h += '<div class="mk-bh">Eigen sensoren (' + eigen.length + ')</div>' + (eigen.length ? '<ul>' + eigen.map(function (e) {
      return '<li><b>' + esc(e.code) + '</b>' + (e.ecu ? ' @ ' + esc(e.ecu) : '') + ' — ' + esc(e.naam) + ' = ' + esc(e.formule) + (e.eenheid ? ' ' + esc(e.eenheid) : '') + '</li>';
    }).join('') + '</ul>' : '<div class="fc-uitleg mk-klein">Nog geen.</div>');
    var mijn = issues.filter(function (i) { return i.voertuig_id === v.id; });
    h += '<div class="mk-bh">Open punten (' + mijn.length + ')</div>' + (mijn.length ? '<ul>' + mijn.map(function (i) {
      return '<li>' + esc(i.titel || i.sleutel) + (i.aantal > 1 ? ' <span class="fc-nvt">(' + esc(i.aantal) + '×)</span>' : '') + '</li>';
    }).join('') + '</ul>' : '<div class="fc-uitleg mk-klein">Geen.</div>');
    if (_st.form === v.id) {
      h += '<div class="mk-bh">Sensor toevoegen</div>' +
        '<div class="mc-form"><input class="mc-veld" id="mkPidCode" placeholder="Code, bv. 222A06" autocomplete="off"><input class="mc-veld" id="mkPidEcu" placeholder="ECU, bv. 720 (mag leeg)" autocomplete="off"></div>' +
        '<div class="mc-form"><input class="mc-veld" id="mkPidNaam" placeholder="Naam, bv. Band rechtsvoor" autocomplete="off"></div>' +
        '<div class="mc-form"><input class="mc-veld" id="mkPidFormule" placeholder="Formule, bv. A*4" autocomplete="off"><input class="mc-veld" id="mkPidEenheid" placeholder="Eenheid, bv. kPa" autocomplete="off"></div>' +
        '<div class="fc-uitleg mk-klein">Alleen leescodes 21xx of 22xxxx. Een sensor die er al staat blijft zoals hij is — wijzigen doet de klant.</div>' +
        '<div class="mc-form"><button class="fc-k hoofd" onclick="PLMeekijk._bewaar(\'' + esc(v.id) + '\')"' + (_st.bezig ? ' disabled' : '') + '>Toevoegen</button>' +
        '<button class="fc-k" onclick="PLMeekijk._form(null)">Annuleren</button></div>';
    } else {
      h += '<div class="mc-form"><button class="fc-k" onclick="PLMeekijk._form(\'' + esc(v.id) + '\')">Sensor toevoegen</button></div>';
    }
    return h + '</div>';
  }

  function teken() {
    var b = document.getElementById('plMkBody');
    if (!b) return;
    var h = '';
    if (_st.fout) h += '<div class="fc-uitleg fc-rood mk-melding">' + esc(_st.fout) + '</div>';
    if (!_st.data) {
      h += '<div class="fc-uitleg mk-sub">Vraag de klant om de meekijkcode uit Mijn voertuigen. Met die code zie je zijn voertuigen en kun je eigen sensoren toevoegen; wijzigen of verwijderen kan niet. De klant ziet dat er is meegekeken.</div>' +
        '<div class="fc-blok"><input id="mkCode" class="mc-veld mk-code" maxlength="6" placeholder="ABC234" autocomplete="off" value="' + esc(_st.code) + '"' +
        ' onkeydown="if(event.key===\'Enter\')PLMeekijk._open()">' +
        '<button class="fc-k hoofd" onclick="PLMeekijk._open()"' + (_st.bezig ? ' disabled' : '') + '>' + (_st.bezig ? 'Bezig…' : 'Openen') + '</button></div>';
      b.innerHTML = h;
      return;
    }
    var d = _st.data;
    h += '<div class="fc-uitleg mk-sub">Code <b>' + esc(_st.code) + '</b> · geldig tot ' + esc(new Date(d.verloopt).toLocaleString('nl')) + ' · ' + d.voertuigen.length + ' voertuig(en)</div>';
    if (!d.voertuigen.length) h += '<div class="fc-uitleg mk-klein">Deze klant heeft nog geen voertuigen.</div>';
    d.voertuigen.forEach(function (v) { h += tekenVoertuig(v, d.issues || []); });
    h += '<div class="mc-form"><button class="fc-k" onclick="PLMeekijk._ander()">Andere code</button></div>';
    b.innerHTML = h;
  }

  async function laad() {
    _st.bezig = true; _st.fout = ''; teken();
    try { _st.data = await api('open'); }
    catch (e) { _st.data = null; _st.fout = e.message; console.warn('PLMeekijk: openen', e); }
    finally { _st.bezig = false; teken(); }
  }

  window.PLMeekijk = {
    open: open,
    sluit: sluit,
    staat: function () { return _st; },
    _open: function () {
      var el = document.getElementById('mkCode');
      _st.code = String((el && el.value) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (_st.code.length !== 6) { _st.fout = 'Een meekijkcode heeft zes tekens.'; teken(); return; }
      laad();
    },
    _ander: function () { _st.data = null; _st.code = ''; _st.fout = ''; _st.form = null; teken(); },
    _form: function (vid) { _st.form = vid; teken(); },
    _bewaar: async function (vid) {
      var lees = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var pid = { code: lees('mkPidCode').toUpperCase(), ecu: lees('mkPidEcu').toUpperCase(), naam: lees('mkPidNaam'), formule: lees('mkPidFormule') || 'A', eenheid: lees('mkPidEenheid') };
      _st.bezig = true; _st.fout = ''; teken();
      try {
        await api('pid_erbij', { voertuig_id: vid, pid: pid });
        melding('Sensor ' + pid.code + ' toegevoegd');
        _st.form = null;
        _st.data = await api('open');
      } catch (e) { _st.fout = e.message; console.warn('PLMeekijk: sensor toevoegen', e); }
      finally { _st.bezig = false; teken(); }
    }
  };
})();
