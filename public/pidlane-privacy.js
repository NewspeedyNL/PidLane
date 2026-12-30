/* ═══════════════════════════════════════════════════════════════════
   pidlane-privacy.js — prominente disclosure + privacyverklaring
   ───────────────────────────────────────────────────────────────────
   WAAROM DIT BESTAAT

   Google Play weigert apps die Bluetooth-permissies vragen zonder een
   "prominent disclosure". De eisen uit de User Data-policy zijn hard en
   letterlijk te controleren:

     · in de app zelf, niet alleen in de storebeschrijving of op een site
     · zichtbaar tijdens normaal gebruik, NIET weggestopt in een menu
     · benoemt WELKE gegevens worden benaderd
     · benoemt HOE ze gebruikt en gedeeld worden
     · staat niet uitsluitend in een privacybeleid
     · staat NIET samen met andere mededelingen die er los van staan

   Die laatste twee bepalen de vorm hier. De disclosure is een eigen
   scherm dat alleen over Bluetooth en voertuiggegevens gaat — er staat
   geen nieuwsbrief, geen tegoed en geen algemene voorwaarden bij. Het
   akkoordscherm van pidlane-klant.js (openOnboarding) blijft bestaan en
   gaat over iets anders: het delen van gepseudonimiseerde meetdata. Ze zijn
   bewust NIET samengevoegd, hoe verleidelijk dat ook is.

   WAAR HET STAAT IN DE FLOW

   Vlak vóór connectSerial() zijn werk doet, dus vóór de eerste keer dat
   Android om "apparaten in de buurt" vraagt. Dat is de plek waar de
   policy hem wil hebben: de gebruiker moet weten waaróm het gevraagd
   wordt vóórdat het systeemdialoog verschijnt, niet erna.

   Eenmalig: na akkoord onthoudt localStorage dat, met versienummer. Gaat
   de tekst inhoudelijk op de schop, dan hoogt DISCLOSURE_VERSIE op en
   ziet iedereen hem opnieuw. Dat is geen pesterij maar dezelfde eis:
   toestemming hoort bij de tekst waarop hij gegeven is.

   WAT ER NIET IN STAAT

   Geen dark pattern. De weigerknop is even zichtbaar als de akkoordknop
   en doet wat hij belooft: niet verbinden, geen permissie vragen. Een
   disclosure met een verstopte weigerknop is een reden tot afwijzing, en
   los daarvan is het gewoon niet netjes.
   ═══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const DISCLOSURE_VERSIE = 3;              // ophogen bij inhoudelijke wijziging
                                            // 3 (27-08-2026): VIN-regel benoemt het pseudoniem
  const SLEUTEL = 'pl_bt_disclosure';
  const PRIVACY_URL = 'https://app.pidlane.nl/privacy.html';

  function gegeven() {
    try { return Number(localStorage.getItem(SLEUTEL) || 0) >= DISCLOSURE_VERSIE; }
    catch (e) { return false; }   // geen opslag = elke keer tonen, liever te vaak dan te weinig
  }
  function bewaar() {
    try { localStorage.setItem(SLEUTEL, String(DISCLOSURE_VERSIE)); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  }

  // ── De tekst ──────────────────────────────────────────────────────
  // Concreet blijven. "Wij hechten waarde aan uw privacy" zegt niets en
  // wordt door een reviewer als ontwijkend gelezen. Benoem het apparaat,
  // de gegevens, de bestemming en de bewaartermijn.
  const REGELS = [
    ['stekker', 'Verbinding met je OBD2-adapter',
      'PidLane gebruikt Bluetooth om te praten met de adapter in de OBD2-poort van je auto. ' +
      'Android noemt die permissie "apparaten in de buurt". Zonder die permissie kan de app niets uitlezen. ' +
      'Staat Bluetooth uit, dan vraagt de app Android om hem aan te zetten; dat mag je weigeren.'],
    ['punt', 'Geen locatiebepaling',
      'PidLane vraagt je locatie niet op en slaat hem niet op. De scanpermissie is aangevraagd met de ' +
      'markering neverForLocation, waarmee Android het gebruik voor plaatsbepaling blokkeert. ' +
      'De ritopname kon tot augustus 2026 optioneel de hoogte meenemen; die functie is verwijderd.'],
    ['auto', 'Wat er uit de auto komt',
      'Foutcodes, sensorwaarden, motorgegevens en het chassisnummer (VIN). Foutcodes, sensorwaarden en ' +
      'motorgegevens gaan naar het scherm en, als je om een AI-analyse vraagt, naar onze server om daar ' +
      'een rapport van te maken. ' +
      'Het chassisnummer zelf blijft op je toestel, ook bij een AI-analyse: waar de app een auto moet ' +
      'herkennen, gaat er een uit dat nummer berekende code mee. Dat is een pseudoniem, geen anonimisering.'],
    ['tablet', 'Sensoren van je telefoon',
      'De weergave Ritlandschap leest de oriëntatie- en bewegingssensor van je telefoon: helling, kanteling en ' +
      'G-kracht. Geen positie. De waarden blijven op je toestel, behalve als je met telemetrie aan om een ' +
      'AI-analyse vraagt; in de gedeelde referentiedata gaan ze niet mee.'],
    ['bewaar', 'Wat er bewaard wordt',
      'Metingen en logboeken staan op je eigen toestel. Vraag je een analyse aan, dan wordt de meting ' +
      'op onze server verwerkt en bewaard bij je account. Je kunt ze daar verwijderen. ' +
      'In de demo wordt niets bewaard en gaat er niets naar onze server.']
  ];

  /* In een browser vraagt Android niets: daar toont de browser zelf een lijst.
     Alleen de uitleg over de vraag verschilt, niet wat er met gegevens gebeurt;
     daarom geen nieuwe versie van het akkoord. */
  const BROWSER = {
    0: 'PidLane gebruikt Bluetooth om te praten met de adapter in de OBD2-poort van je auto. ' +
      'Je browser toont zo een lijst met apparaten; alleen de adapter die je daar kiest, wordt gebruikt.',
    1: 'PidLane vraagt je locatie niet op en slaat hem niet op. ' +
      'De ritopname kon tot augustus 2026 optioneel de hoogte meenemen; die functie is verwijderd.'
  };
  function _regels(native) {
    return native ? REGELS : REGELS.map(function (r, i) { return BROWSER[i] ? [r[0], r[1], BROWSER[i]] : r; });
  }
  function _isNative() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }

  function _esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function _regel(icoon, titel, tekst) {
    return '<div class="fc-melding"><span class="fc-s">' + PLCheck.ic(icoon) + '</span><span><b>' + _esc(titel) + '</b><small>' + _esc(tekst) + '</small></span></div>';
  }

  // ── Het scherm ────────────────────────────────────────────────────
  // Geeft een Promise terug: true = akkoord, false = geweigerd. De
  // aanroeper (connectSerial) stopt bij false.
  function toonDisclosure() {
    return new Promise(function (klaar) {
      let ov = document.getElementById('btDisclosureOv');
      if (ov) ov.remove();
      ov = document.createElement('div');
      ov.id = 'btDisclosureOv';
      PLCheck.ov(ov);
      ov.style.cssText = 'display:flex;z-index:10020';
      ov.innerHTML = PLCheck.pagina(PLCheck.kop({ ic: 'zender', titel: 'Voordat we verbinden', tekst: 'PidLane vraagt zo toegang tot Bluetooth. Dit is waarvoor.' }) +
        '<div class="fc-blok">' + _regels(_isNative()).map(function (r) { return _regel(r[0], r[1], r[2]); }).join('') + '</div>' +
        '<div class="fc-uitleg kl-noot">De volledige privacyverklaring staat op ' +
          '<a href="' + PRIVACY_URL + '" target="_blank" rel="noopener">app.pidlane.nl/privacy</a>. ' +
          'Je kunt deze uitleg later teruglezen via het menu.</div>' +
        '<button type="button" class="fc-k hoofd" id="btDiscOk">Akkoord, verbind met mijn auto</button>' +
        '<button type="button" class="fc-k" id="btDiscNee">Nee, niet verbinden</button>');
      document.body.appendChild(ov);

      function sluit(akkoord) {
        try { ov.remove(); } catch(e){ /* stil: element kan al weg zijn of ondersteunt dit niet */ }
        if (akkoord) bewaar();
        try { if (typeof btDiag === 'function') btDiag('BT-disclosure v' + DISCLOSURE_VERSIE + ': ' + (akkoord ? 'akkoord' : 'geweigerd'), akkoord ? 'ok' : 'warn'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
        klaar(akkoord);
      }
      ov.querySelector('#btDiscOk').onclick = function () { sluit(true); };
      ov.querySelector('#btDiscNee').onclick = function () { sluit(false); };
    });
  }

  // Poortwachter voor connectSerial. Geeft true als er verbonden mag worden.
  async function disclosureOk() {
    if (gegeven()) return true;
    return await toonDisclosure();
  }

  /* De verwijderroute verschilt per rol, en die tekst moet dat volgen.

     Tot 03-09-2026 stond hier één zin voor iedereen: "Je account verwijder je
     onder Mijn account met de knop Account verwijderen". Die knop staat in
     openMijnTokens() ACHTER de isKlant()-poort, en sinds het besluit bij #49
     is het menu-item "Mijn account" weg voor personeel. Een beheeraccount
     kreeg dus een route te lezen die er voor hem niet is — precies de fout die
     #41 al een keer opleverde, alleen toen voor iedereen.

     De vorm is bewust een functie en geen tweede vaste tekst: twee zinnen die
     allebei "de verwijderroute" heten is dezelfde valkuil een trede lager. */
  function _verwijderTekst() {
    const basis = 'Metingen op dit toestel wis je met "Alles wissen" hieronder. ';
    let klant = false;
    try { klant = !!(window.PLKlant && PLKlant.isKlant && PLKlant.isKlant()); }
    catch (e) { console.warn('PLKlant.isKlant() faalde — de verwijdertekst valt terug op de beheervorm:', e); }
    if (klant)
      return basis + 'Je account verwijder je onder Mijn account met de knop ' +
        '"Account verwijderen": je kunt dan meteen niet meer inloggen, en binnen ' +
        '30 dagen wissen wij het definitief.';
    // Personeel (rol `user`) heeft geen klantrecord en dus geen knop; dat account
    // beheert de eigenaar van de omgeving. Verwijzen naar de publieke pagina in
    // plaats van naar een knop die er niet is.
    return basis + 'Dit is een beheeraccount en geen klantaccount: dat beheert de ' +
      'eigenaar van deze PidLane-omgeving. Wil je het laten verwijderen, dan staat ' +
      'op app.pidlane.nl/verwijderen hoe dat gaat, ook zonder de app.';
  }

  // ── Teruglezen via het menu ───────────────────────────────────────
  // Dit is NIET de prominente disclosure — die zit in de flow hierboven.
  // Dit is de plek waar je hem terugvindt als je hem nog eens wilt zien,
  // plus de knop om je keuze in te trekken.
  function openPrivacy() {
    let ov = document.getElementById('privacyOv');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'privacyOv';
    PLCheck.ov(ov);
    ov.style.cssText = 'display:flex;z-index:10015';
    ov.innerHTML = PLCheck.pagina(PLCheck.kop({ ic: 'slot', titel: 'Privacy', sluit: "document.getElementById('privacyOv').remove()" }) +
      '<div class="fc-blok">' + _regels(_isNative()).map(function (r) { return _regel(r[0], r[1], r[2]); }).join('') +
        _regel('bak', 'Je gegevens verwijderen', _verwijderTekst()) + '</div>' +
      '<div class="fc-uitleg kl-noot">Volledige verklaring: <a href="' + PRIVACY_URL + '" target="_blank" rel="noopener">app.pidlane.nl/privacy</a><br>' +
        'Toestemming Bluetooth: <span id="privStatus"></span></div>' +
      '<button type="button" class="fc-k" onclick="PLPrivacy.trekIn()">Toestemming intrekken</button>' +
      '<button type="button" class="fc-k" id="privWis" onclick="PLSchoon.start()">Alles wissen</button>');
    document.body.appendChild(ov);
    const st = ov.querySelector('#privStatus');
    if (st) st.textContent = gegeven() ? 'gegeven (versie ' + DISCLOSURE_VERSIE + ')' : 'nog niet gegeven';
  }

  function trekIn() {
    try { localStorage.removeItem(SLEUTEL); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
    try { showToast('Toestemming ingetrokken — je krijgt de uitleg opnieuw bij het verbinden'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
    const ov = document.getElementById('privacyOv');
    if (ov) ov.remove();
  }

  window.openPrivacy = openPrivacy;
  window.PLPrivacy = {
    open: openPrivacy,
    disclosureOk: disclosureOk,
    gegeven: gegeven,
    trekIn: trekIn,
    versie: DISCLOSURE_VERSIE
  };

  try { if (typeof btDiag === 'function') btDiag('pidlane-privacy.js geladen — disclosure v' + DISCLOSURE_VERSIE, 'info'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
})();
