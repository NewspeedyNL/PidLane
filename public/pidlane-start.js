/* ═══════════════════════════════════════════════════════════════════
   pidlane-start.js — het startscherm
   ───────────────────────────────────────────────────────────────────
   WAT ER MIS WAS

   Vijf genummerde stappen, altijd zichtbaar, hard geschreven op de
   OBDLink MX+. Twee problemen tegelijk:

   1. Wie de app dagelijks gebruikt leest die vijf stappen nooit meer.
      Voor hem is het ruis boven de enige knop die hij nodig heeft.
   2. Wie een ándere adapter heeft — een ELM327-kloon, een Vgate — krijgt
      instructies die niet kloppen. "Druk op de pair-knop" bestaat daar
      niet, en een ELM327 vraagt juist om een pincode die hier nergens
      genoemd wordt.

   HOE HET NU WERKT

   Het scherm kent drie toestanden, en welke je krijgt hangt af van wat
   de app over je weet:

     eerste keer     → "Welke adapter heb je?" met vier keuzes, daarna de
                       stappen die bij díé adapter horen
     al eens verbonden → compacte kaart met je adapter en één knop; de
                       instructies zitten achter "Uitleg" (tot 02-10-2026: "Hoe werkt het ook alweer")
     bezig met verbinden → de cascade, live

   Genummerde stappen zijn gebleven waar het écht een volgorde is: het
   koppelen van een adapter is een proces waarin de volgorde uitmaakt
   (eerst pair-knop, dán koppelen). Bij de terugkerende gebruiker is die
   volgorde geen informatie meer, en daar staan ze dus niet.

   DE CASCADE ALS VOORTGANG

   connectSerial() bouwt een keten van transports en loopt die af: SPP
   direct, BLE, SPP-scan, Web Serial, Web Bluetooth — de volgorde hangt
   af van wat de vorige keer werkte. Dat duurt soms twintig seconden en
   tot nu toe zag je in die tijd alleen een knop die "bezig" zei.

   Die keten wordt nu getoond zoals hij is. Geen verzonnen animatie: elke
   regel is een echte poging, en hij kleurt op het moment dat die poging
   werkelijk loopt. Daarmee is wachten te volgen in plaats van te raden,
   en een mislukking wijst zichzelf aan — je ziet wélk transport het niet
   deed. pidlane-bt.js roept PLStart.poging() en PLStart.gelukt() aan;
   die aanroepen staan expliciet in de cascade en zijn geen wrapper.
   ═══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const START_VERSIE = '1.0 (20-08-2026)';

  // ── ADAPTERPROFIELEN ──────────────────────────────────────────────
  // De stappen verschillen echt per adapter, en dat is de reden dat dit
  // bestand bestaat. Wat hieronder staat is niet cosmetisch: een MX+ heeft
  // een pair-knop en geen pincode, een ELM327-kloon heeft geen knop en wél
  // een pincode, en een BLE-adapter wil je juist NIET koppelen in de
  // Android-instellingen — daar wordt hij onzichtbaar van voor de app.
  const ADAPTERS = {
    mxplus: {
      naam: 'OBDLink MX+',
      kort: 'MX+',
      merk: 'OBDLink MX+ of LX',
      sub: 'MX+ · LX',
      transport: 'Bluetooth Classic',
      // Stuurt de vololgorde van de verbindingsketen; zie adapterTransport().
      kanaal: 'classic',
      stappen: [
        'Steek de adapter in de OBD-poort — meestal onder het dashboard, links',
        'Zet het contact aan; de adapter start vanzelf op',
        'Druk op de pair-knop op de adapter — de LED gaat knipperen',
        'Koppel hem in de Bluetooth-instellingen van je telefoon of computer (eenmalig, geen pincode)',
        'Terug naar PidLane en verbinden'
      ],
      tip: 'De pair-knop moet je vóór het koppelen indrukken. Doe je dat niet, dan ' +
           'verschijnt de adapter niet in de lijst.'
    },
    elm327: {
      naam: 'ELM327',
      kort: 'ELM327',
      merk: 'ELM327 (v1.5 / v2.1 en klonen)',
      sub: 'v1.5 · v2.1 · klonen',
      transport: 'Bluetooth Classic',
      kanaal: 'classic',
      stappen: [
        'Steek de adapter in de OBD-poort',
        'Zet het contact aan; er gaat een lampje branden',
        'Koppel hem in de Bluetooth-instellingen van je telefoon of computer (eenmalig)',
        'Vraagt hij een pincode, vul dan 1234 in — anders 0000',
        'Terug naar PidLane en verbinden'
      ],
      tip: 'Goedkope klonen verschillen onderling sterk. De app keurt de adapter bij de eerste ' +
           'verbinding. Live meten en motorfoutcodes lukken meestal; bandenspanning, ABS en airbag ' +
           'niet met elke adapter. Lukt het verbinden niet, ' +
           'trek de adapter er dan even uit en zet het contact opnieuw aan.'
    },
    ble: {
      naam: 'BLE-adapter',
      kort: 'BLE',
      merk: 'Vgate iCar Pro, Veepeak BLE, LELink',
      sub: 'Vgate · Veepeak · LELink',
      transport: 'Bluetooth Low Energy',
      kanaal: 'ble',
      stappen: [
        'Steek de adapter in de OBD-poort',
        'Zet het contact aan',
        'Verbinden — PidLane zoekt hem zelf'
      ],
      tip: 'Koppel een BLE-adapter NIET in de Bluetooth-instellingen van je toestel. ' +
           'Staat hij daar al gekoppeld, verwijder hem dan: gekoppelde BLE-adapters ' +
           'zijn voor apps vaak onbereikbaar.'
    },
    onbekend: {
      naam: 'Weet ik niet',
      kort: 'Onbekend',
      merk: 'PidLane zoekt zelf',
      sub: 'PidLane zoekt zelf',
      transport: 'alles achter elkaar',
      // Bewust leeg: wie het niet weet, krijgt de volledige keten.
      kanaal: '',
      stappen: [
        'Steek de adapter in de OBD-poort',
        'Zet het contact aan',
        'Staat er een pair-knop op de adapter, druk die dan in',
        'Verbinden — PidLane probeert alle manieren achter elkaar'
      ],
      tip: 'Dit werkt bijna altijd, maar duurt langer: elke manier krijgt zijn eigen ' +
           'poging. Weet je na een geslaagde verbinding welk type het was, kies dat ' +
           'dan — de volgende keer is het meteen raak.'
    }
  };

  // Een WiFi-dongle is geen adapter die het straks niet doet: hij kan
  // principieel niet werken, want deze app praat over Bluetooth. Dat hoort
  // vóór de eerste mislukte poging op het scherm te staan, niet erna.
  const WIFI_WAARSCHUWING =
    'WiFi-adapters (ELM327 WiFi) werken niet met PidLane. Die maken een eigen ' +
    'netwerk in plaats van een Bluetooth-verbinding. Je hebt een Bluetooth-adapter nodig.';

  // ── GEHEUGEN ──────────────────────────────────────────────────────
  function gekozenType() {
    try { return localStorage.getItem('pl_adaptertype') || ''; } catch (e) { return ''; }
  }
  function zetType(t) {
    try { localStorage.setItem('pl_adaptertype', t); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  }
  function aantalVerbindingen() {
    try { return Number(localStorage.getItem('pl_verbindingen') || 0); } catch (e) { return 0; }
  }
  function telVerbinding() {
    try { localStorage.setItem('pl_verbindingen', String(aantalVerbindingen() + 1)); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
    try { localStorage.setItem('pl_laatsteVerbinding', String(Date.now())); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  }
  function laatsteAdapterNaam() {
    try { return localStorage.getItem('spp_name') || ''; } catch (e) { return ''; }
  }
  function geledenTekst() {
    let t = 0;
    try { t = Number(localStorage.getItem('pl_laatsteVerbinding') || 0); } catch(e){ /* stil: opslag kan leeg of corrupt zijn */ }
    if (!t) return '';
    const min = Math.floor((Date.now() - t) / 60000);
    if (min < 2) return 'zojuist';
    if (min < 60) return min + ' minuten geleden';
    const uur = Math.floor(min / 60);
    if (uur < 24) return uur === 1 ? 'een uur geleden' : uur + ' uur geleden';
    const dag = Math.floor(uur / 24);
    if (dag === 1) return 'gisteren';
    if (dag < 7) return dag + ' dagen geleden';
    return 'langer geleden';
  }

  function _esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ── DE DRIE TOESTANDEN ────────────────────────────────────────────
  const VAK = document.createElement('div');   // vervangt .msteps
  VAK.id = 'startVak';

  // Sinds 18-11-2026 in klassen (.pls-*, pidlane.css) in plaats van inline
  // stijl: het scherm was een blok tekst tussen strakke schermen. De uitleg
  // is niet weg, hij staat één tik verder (de tip achter "Lukt het niet?",
  // de volle WiFi-zin als title).
  function ic(n) { return typeof plIcoon === 'function' ? plIcoon(n) : ''; }
  const CHIP = { mxplus:'MX+', elm327:'ELM', ble:'BLE', onbekend:'?' };
  function tekenKiezer() {
    const keys = ['mxplus', 'elm327', 'ble', 'onbekend'];
    VAK.innerHTML =
      '<div class="pls">' +
        '<div class="pls-kop">Welke adapter heb je?</div>' +
        '<div class="fc-rijen">' +
          keys.map(function (k) {
            const a = ADAPTERS[k];
            return '<button class="fc-rij" onclick="PLStart.kies(\'' + k + '\')" title="' + _esc(a.merk) + '">' +
              '<span class="fc-s pls-chip">' + _esc(CHIP[k]) + '</span>' +
              '<span>' + _esc(a.naam) + '<small>' + _esc(a.sub) + '</small></span>' + ic('verder') +
              '</button>';
          }).join('') +
        '</div>' +
        '<div class="pls-let" title="' + _esc(WIFI_WAARSCHUWING) + '">WiFi-adapters werken niet — PidLane gebruikt Bluetooth</div>' +
        (window.PLBrowser && PLBrowser.apple() === 'ios' ? '<div class="pls-let">' + _esc(PLBrowser.ALLEEN_BLE) + '</div>' : '') +
      '</div>';
  }

  function tekenStappen(type) {
    const k = ADAPTERS[type] ? type : 'onbekend', a = ADAPTERS[k];
    VAK.innerHTML =
      '<div class="pls fc-blok">' +
        '<div class="pls-rij">' +
          '<span class="fc-s pls-chip">' + _esc(CHIP[k]) + '</span>' +
          '<span class="pls-kol"><b>' + _esc(a.naam) + '</b><small>' + _esc(a.transport) + '</small></span>' +
          '<button class="fc-klein" onclick="PLStart.terugNaarKiezer()">Ander type</button>' +
        '</div>' +
        // Genummerd, want hier is de volgorde echte informatie: de pair-knop
        // moet vóór het koppelen, niet erna.
        '<ol class="pls-stappen">' +
          a.stappen.map(function (s, i) {
            return '<li><span class="pls-nr">' + (i + 1) + '</span><span>' + _esc(s) + '</span></li>';
          }).join('') +
        '</ol>' +
        '<details class="pls-tip"><summary>Lukt het niet?</summary><div>' + _esc(a.tip) + '</div></details>' +
      '</div>';
  }

  function tekenBekend() {
    const type = gekozenType() || 'onbekend';
    const a = ADAPTERS[type] || ADAPTERS.onbekend;
    const naam = laatsteAdapterNaam() || a.naam;
    const wanneer = geledenTekst();
    VAK.innerHTML =
      '<div class="pls fc-blok">' +
        '<div class="pls-rij">' +
          '<span class="fc-s pls-chip">' + _esc(CHIP[type] || CHIP.onbekend) + '</span>' +
          '<span class="pls-kol"><b>' + _esc(naam) + '</b>' +
            '<small>' + (wanneer ? 'laatst verbonden ' + _esc(wanneer) : _esc(a.transport)) + '</small></span>' +
        '</div>' +
        // Gecentreerd, en de verbindingsdetails staan op dezelfde regel
        // (02-10-2026): drie kleine links in plaats van twee plus een knop.
        '<div class="pls-links">' +
          '<button class="fc-klein" onclick="PLStart.terugNaarKiezer()">Andere adapter</button>' +
          '<button class="fc-klein" onclick="PLStart.toonHulp()">Uitleg</button>' +
          '<button class="fc-klein" onclick="toggleConnDetails()">Verbindingsdetails</button>' +
        '</div>' +
      '</div>';
  }

  // ── DE CASCADE, LIVE ──────────────────────────────────────────────
  // Elke regel is een echte poging uit connectSerial(). Ze verschijnen
  // terwijl ze gebeuren, want de keten wordt pas tijdens het verbinden
  // samengesteld: welke transports erin zitten en in welke volgorde hangt
  // af van wat de vorige keer werkte.
  let _pogingen = [];
  function tekenCascade() {
    // De ring erboven leest data-s mee (pidlane-stijl.css): draaien, groen of oranje.
    const TEKEN = { ok: 'vink', fout: 'kruis' };
    const rij = function (p) {
      return '<div class="pls-p" data-s="' + _esc(p.staat) + '"><span class="pls-pt">' + (TEKEN[p.staat] ? ic(TEKEN[p.staat]) : '') + '</span>' +
        '<span>' + _esc(p.label) + (p.detail ? '<small>' + _esc(p.detail) + '</small>' : '') + '</span></div>';
    };
    VAK.innerHTML =
      '<div class="pls fc-blok"><div class="fc-bh">Verbinding zoeken</div>' +
        _pogingen.map(rij).join('') +
        '<small>PidLane probeert de manieren achter elkaar. Dit kan tot een halve minuut duren.</small>' +
      '</div>';
  }

  // Aangeroepen vanuit de cascade in pidlane-bt.js.
  function poging(label, ronde) {
    // Vorige poging afsluiten: die is gepasseerd zonder verbinding.
    for (const p of _pogingen) if (p.staat === 'bezig') p.staat = 'fout';
    _pogingen.push({
      label: String(label || 'onbekend'),
      detail: ronde > 1 ? 'tweede ronde' : '',
      staat: 'bezig'
    });
    tekenCascade();
  }
  function gelukt(label) {
    for (const p of _pogingen) if (p.staat === 'bezig') { p.staat = 'ok'; p.detail = 'verbonden'; }
    telVerbinding();
    tekenCascade();
  }
  function mislukt() {
    for (const p of _pogingen) if (p.staat === 'bezig') p.staat = 'fout';
    tekenCascade();
  }
  function begin() {
    _pogingen = [];
    tekenCascade();
  }

  // De app wacht op een keuze (toonWebKeuze in pidlane-bt.js): dan geen
  // "Verbinding zoeken", want er wordt niets gezocht.
  function wacht() { _pogingen = []; VAK.innerHTML = ''; }

  // ── HULPSCHERM ────────────────────────────────────────────────────
  function toonHulp() {
    const type = gekozenType() || 'onbekend';
    const a = ADAPTERS[type] || ADAPTERS.onbekend;
    let ov = document.getElementById('startHulpOv');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'startHulpOv';
    ov.className = 'g-vol';
    ov.style.cssText = 'display:flex;z-index:10010';
    ov.innerHTML =
      '<div class="fc-doos">' +
        '<div class="fc-kop"><div class="fc-t">' + _esc(a.naam) + '</div>' +
          '<button class="fc-x" aria-label="Sluiten" onclick="document.getElementById(\'startHulpOv\').remove()">' + ic('kruis') + '</button></div>' +
        '<div class="fc-blok"><ol class="pls-stappen">' +
          a.stappen.map(function (s, i) {
            return '<li><span class="pls-nr">' + (i + 1) + '</span><span>' + _esc(s) + '</span></li>';
          }).join('') +
        '</ol></div>' +
        '<div class="fc-melding">' + ic('lampje') + '<span>' + _esc(a.tip) + '</span></div>' +
        '<div class="fc-melding">' + ic('info') + '<span>' + _esc(WIFI_WAARSCHUWING) + '</span></div>' +
      '</div>';
    document.body.appendChild(ov);
  }

  // ── STUREN ────────────────────────────────────────────────────────
  // Welk kanaal hoort bij het gekozen adaptertype? connectSerial() gebruikt dit
  // om de keten te ordenen.
  //
  // Waarom dit bestaat: op 20-08 kostte een verbinding met de OBDLink MX+
  // 44 seconden, waarvan 18 aan een BLE-scan die op een Classic-adapter nooit
  // kan slagen. De keten kende wel pl_lastTransport, maar dat staat er pas ná
  // een geslaagde verbinding — precies niet de eerste keer, wanneer wachten
  // het meest kost en de gebruiker het minst vertrouwen heeft.
  //
  // Het adaptertype is er wél al: dat is het eerste wat het startscherm vraagt.
  // Geen gok, maar wat de gebruiker zelf heeft aangeklikt.
  function adapterTransport() {
    const a = ADAPTERS[gekozenType()];
    return (a && a.kanaal) || '';
  }

  function kies(type) {
    zetType(type);
    tekenStappen(type);
  }
  function terugNaarKiezer() { tekenKiezer(); }

  function ververs() {
    if (aantalVerbindingen() > 0 && gekozenType()) tekenBekend();
    else if (gekozenType()) tekenStappen(gekozenType());
    else tekenKiezer();
  }

  // ── INHAKEN IN HET BESTAANDE SCHERM ───────────────────────────────
  function plaats() {
    const oud = document.querySelector('#step1 .msteps');
    if (!oud) return false;
    oud.parentNode.replaceChild(VAK, oud);
    ververs();
    return true;
  }

  function init() {
    if (!plaats()) return;
    try { if (typeof btDiag === 'function') btDiag('pidlane-start.js geladen — ' + START_VERSIE, 'info'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.PLStart = {
    kies: kies,
    terugNaarKiezer: terugNaarKiezer,
    toonHulp: toonHulp,
    adapterTransport: adapterTransport,
    ververs: ververs,
    begin: begin,
    poging: poging,
    gelukt: gelukt,
    mislukt: mislukt,
    wacht: wacht,
    adapters: ADAPTERS,
    versie: START_VERSIE
  };
})();
