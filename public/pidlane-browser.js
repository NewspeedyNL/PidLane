/* ══════════════════════════════════════════════════════════════════
   pidlane-browser.js — PLBrowser: PidLane in een gewone browser
   ──────────────────────────────────────────────────────────────────
   Alles hier geldt ALLEEN buiten de Android-app. In de app vraagt
   niemand deze module iets (connectSerial() kijkt eerst naar env.native).

   Waarom (29-12-2026):
   • Chrome op Windows vroeg altijd eerst om een COM-poort. Een BLE-adapter
     staat daar niet tussen, en dat venster wegklikken stopte het verbinden:
     de Bluetooth-keuze kwam nooit in beeld.
   • Op een iPhone zei de app "gebruik Google Chrome", en juist Chrome kan
     daar geen Bluetooth. Fouten van de browser kwamen in het Engels door.
   • Opslaan is op iOS niet in elke browser-app een download; het deelvenster
     (met "Bewaar in Bestanden") is er wel altijd.

   Geen timers en geen eigen scherm; pure keuzes en teksten.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SLEUTEL = 'pl_webroute';   // 'com' of 'ble': wat hier het laatst werkte
  var ROUTES = { com: 1, ble: 1 };

  function nav() { return window.navigator || {}; }
  /* 'ios' (iPhone, iPad), 'mac' of ''. Een iPad noemt zich Macintosh; alleen
     het aanraakscherm verraadt hem. */
  function apple(n) {
    n = n || nav();
    var ua = String(n.userAgent || '');
    if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
    if (/Macintosh/.test(ua)) return (n.maxTouchPoints || 0) > 1 ? 'ios' : 'mac';
    return '';
  }
  function kan(n) { n = n || nav(); return { com: 'serial' in n, ble: 'bluetooth' in n }; }

  /* Langs welke weg? Zekerste eerst: wat de klant net aantikte, wat hier al
     werkte, het gekozen adaptertype, en een COM-poort die al eens gekozen is
     (wie zo reed, krijgt geen nieuwe vraag). Anders vragen. */
  function route(f) {
    if (!f.com && !f.ble) return '';
    if (!f.com || !f.ble) return f.com ? 'com' : 'ble';
    if (ROUTES[f.gevraagd]) return f.gevraagd;
    if (ROUTES[f.laatst]) return f.laatst;
    if (f.adapter === 'classic') return 'com';
    if (f.adapter === 'ble') return 'ble';
    return f.poorten ? 'com' : 'vraag';
  }
  async function keuze(gevraagd) {
    var k = kan(), f = { com: k.com, ble: k.ble, gevraagd: gevraagd, laatst: '', adapter: '', poorten: 0 };
    if (k.com && k.ble) {
      try { f.laatst = localStorage.getItem(SLEUTEL) || ''; }
      catch (e) { console.warn('PLBrowser: vorige keuze niet te lezen', e); }
      try { f.adapter = window.PLStart ? PLStart.adapterTransport() : ''; }
      catch (e) { console.warn('PLBrowser: adaptertype niet te lezen', e); }
      try { f.poorten = (await nav().serial.getPorts()).length; }
      catch (e) { console.warn('PLBrowser: bekende COM-poorten niet te lezen', e); }
    }
    return route(f);
  }
  function onthoud(r) {
    if (!ROUTES[r]) return;
    try { localStorage.setItem(SLEUTEL, r); }
    catch (e) { console.warn('PLBrowser: keuze niet bewaard — de volgende keer vraagt de app het weer', e); }
  }

  var ALLEEN_BLE = 'Op een iPhone of iPad werkt alleen een BLE-adapter, zoals de Vgate iCar Pro BLE of de OBDLink CX. De OBDLink MX+ en andere Bluetooth Classic-adapters werken er niet.';
  function geenBluetooth(n) {
    var a = apple(n);
    if (a === 'ios') return 'Deze browser kan geen Bluetooth gebruiken. Safari en Chrome kunnen dat op een iPhone of iPad niet.\n\n' +
      'Open app.pidlane.nl in de browser-app Bluefy uit de App Store.\n\n' + ALLEEN_BLE;
    if (a === 'mac') return 'Deze browser kan geen Bluetooth gebruiken.\n\nOpen app.pidlane.nl op je Mac in Google Chrome of Microsoft Edge.';
    return 'Web Bluetooth is niet beschikbaar in deze browser.\n\nGebruik Google Chrome of Microsoft Edge, via https.';
  }
  /* Een fout van de browser in gewone taal, of '' als wij hem niet kennen. */
  function fout(e, n) {
    var naam = String((e && e.name) || ''), t = String((e && e.message) || ''), ios = apple(n) === 'ios';
    if (/adapter (is )?not available|bluetooth (is )?(unavailable|disabled|turned off|off)/i.test(t))
      return 'Bluetooth staat uit of is niet beschikbaar.\n\nZet Bluetooth aan en probeer opnieuw.';
    if (naam === 'SecurityError' && /gesture|activation/i.test(t))
      return 'De browser koppelt alleen na een tik van jou.\n\nTik op Opnieuw proberen.';
    if (naam === 'NotAllowedError' || naam === 'SecurityError')
      return 'De browser mag geen Bluetooth gebruiken.\n\nSta Bluetooth toe voor deze browser in de instellingen van je ' + (ios ? 'iPhone of iPad' : 'computer of telefoon') + '.';
    if (naam === 'NotFoundError')
      return 'Geen adapter gekozen.\n\nStaat hij niet in de lijst? Zet het contact aan en sluit andere apps die de adapter gebruiken.' + (ios ? '\n\n' + ALLEEN_BLE : '');
    if (naam === 'NetworkError')
      return 'De adapter is gevonden, maar verbinden lukte niet.\n\nSluit andere apps die hem gebruiken, haal hem tien seconden los en probeer opnieuw.';
    return '';
  }

  /* Opslaan op iPhone/iPad via het deelvenster. 'klaar', 'geannuleerd', of ''
     als het hier niet kan: dan doet de aanroeper de gewone download. */
  async function bewaar(blob, naam) {
    var n = nav();
    if (apple(n) !== 'ios' || typeof n.share !== 'function' || typeof n.canShare !== 'function') return '';
    try {
      var d = { files: [new File([blob], naam, { type: blob.type || 'application/octet-stream' })] };
      if (!n.canShare(d)) return '';
      await n.share(d);
      return 'klaar';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'geannuleerd';
      console.warn('PLBrowser: deelvenster lukte niet, gewone download', e);
      return '';
    }
  }

  window.PLBrowser = { apple: apple, kan: kan, keuze: keuze, onthoud: onthoud, geenBluetooth: geenBluetooth, fout: fout, bewaar: bewaar,
    ALLEEN_BLE: ALLEEN_BLE, _route: route };
})();
