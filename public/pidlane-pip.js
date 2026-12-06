// ══════════════════════════════════════════════════════════════════
// pidlane-pip.js — de meting in beeld houden (#228)
// ──────────────────────────────────────────────────────────────────
// WAT DIT OPLOST, EN WAAROM DIT DE JUISTE KANDIDAAT IS.
// De WebView-renderer wordt stilgezet zodra hij niet meer zichtbaar is. Dat
// is op 11-09-2026 drie keer gemeten (59, 59 en 60 s aanloop, daarna 18, 251
// en 426 s stilte) en op 17-09 met de split-screenproef uit elkaar getrokken:
//
//   op de achtergrond   verborgen   én niet vooraan  → de lus valt stil
//   in split-screen     ZICHTBAAR   én niet vooraan  → 99 s, nul gaten
//
// Eén verschil tussen die twee, en dat verschil is zichtbaarheid. In
// picture-in-picture blijft de WebView zichtbaar, dus blijft de renderer
// voorgrond en loopt de meetlus door. Dat is kandidaat 2 uit #228, en sinds
// die meting geen gok meer.
//
// WAT DEZE MODULE WEL EN NIET DOET. Android laat PiP alleen aanzetten zolang
// de activiteit nog vooraan staat — in de praktijk vanuit onUserLeaveHint(),
// het moment waarop de gebruiker wegschakelt. Vragen vanuit JS ná
// `visibilitychange` is te laat: dan is de app al weg en weigert het systeem.
//
// Daarom staat het BESLUIT hier en de UITVOERING daar. Deze module rekent uit
// of PiP nu gewenst is en zet die uitkomst als vlag in de native kant; die
// leest de vlag op het moment dat het mag. Native interpreteert niets — zelfde
// scheiding als bij de meetdienst (#18), en daarmee is de beslisregel hier in
// node te toetsen zonder toestel.
//
// DE UITZETKNOP IS EEN HARDE EIS, EN HIJ STAAT BOVENAAN.
// `feat_pip` in de Config (Airtable → beheer.html) zet deze functie uit, en
// die poort valt vóór alle andere. Een venster dat over de navigatie heen
// gaat staan is precies het bezwaar dat in #228 zelf staat: het gebruiksgeval
// ís de kaart op het scherm. Gaat dat in de weg zitten, dan moet het uit
// kunnen zonder een nieuwe build — vandaar de Config en niet een constante.
//
// EN ALS ER GEEN NATIVE KANT IS. In de browser, in de PWA en in elke APK van
// vóór deze ronde bestaat de plugin niet. Dan doet deze module niets en zegt
// hij dat ook: `beschikbaar()` is false en het besluit draagt die reden.
// Niet-beschikbaar stil als "staat uit" lezen is de fout die #18 anderhalve
// week een verkeerd getal liet rapporteren.
// ══════════════════════════════════════════════════════════════════
(function () {
  'use strict';

  // De sleutel in de Config. Eén plek: beheer.html toont hem onder deze naam,
  // featOn() leest hem, en test-pip.js toetst dat ze hetzelfde lezen.
  var SLEUTEL = 'feat_pip';

  var _inPip = false;          // wat de native kant het laatst meldde
  var _laatsteVlag = null;     // wat we het laatst naar native stuurden
  var _laatsteLusSync = 0;     // wanneer de meetlus het besluit het laatst vroeg
  var _laatsteBesluit = null;  // en waarom — voor blok 5 en het verslag
  var _mini = null;            // het kleine venster, pas gemaakt als het moet

  function _log(m, niveau) {
    try { if (typeof log === 'function') log(m, niveau || 'info'); }
    catch (e) { console.warn('PiP-melding niet in de app-log gezet', e); }
  }

  // De plugin, of null. Elke aanroep haalt hem opnieuw op: de Capacitor-bridge
  // is er niet noodzakelijk al als dit bestand laadt, en een eenmalig
  // opgeslagen null zou PiP voorgoed uitzetten.
  function _plug() {
    try {
      var c = window.Capacitor;
      if (!c || !c.Plugins) return null;
      return c.Plugins.PLPip || null;
    } catch (e) {
      console.warn('PiP: Capacitor-bridge niet leesbaar (#228)', e);
      return null;
    }
  }

  function beschikbaar() { return !!_plug(); }

  /* Staat de functie aan in de Config? featOn() woont in pidlane-fuel.js en
     geeft TRUE als de sleutel er niet is — dat is de afspraak in dit project:
     een functie die nooit is uitgezet, staat aan. Ontbreekt featOn zelf (een
     oude schil, of deze module los in een test), dan lezen we de Config
     rechtstreeks met dezelfde regel. Niet stil "uit" aannemen: dan zou een
     ontbrekende functie eruitzien als een beheerdersbesluit. */
  function toggleAan() {
    try {
      if (typeof featOn === 'function') return !!featOn(SLEUTEL);
      var v = (window.PID_CONFIG || {})[SLEUTEL];
      if (v === undefined || v === null || v === '') return true;
      return (v === true || v === 'true' || v === '1' || v === 1);
    } catch (e) {
      console.warn('PiP: Config niet leesbaar — de functie blijft aan (#228)', e);
      return true;
    }
  }

  /* Wat de app op dit moment over zichzelf weet. Apart van besluit(), zodat
     dat besluit een pure functie blijft die in node te draaien is. */
  function feiten() {
    var f = { toggleAan: toggleAan(), beschikbaar: beschikbaar(), verbonden: false, demo: false, sensoren: 0 };
    try { f.verbonden = (typeof connected !== 'undefined') && !!connected; }
    catch (e) { console.warn('PiP: verbindingsstatus onleesbaar (#228)', e); }
    try { f.demo = (typeof demoMode !== 'undefined') && !!demoMode; }
    catch (e) { console.warn('PiP: demostand onleesbaar (#228)', e); }
    try { f.sensoren = (typeof activePIDs !== 'undefined' && activePIDs) ? activePIDs.size : 0; }
    catch (e) { console.warn('PiP: sensorselectie onleesbaar (#228)', e); }
    return f;
  }

  /* HET BESLUIT. Feiten erin, ja/nee eruit, met de reden erbij — en de reden
     is hier geen versiering: "PiP staat niet aan" heeft vier oorzaken die elk
     iets anders betekenen, en zonder dat onderscheid gaat iemand de verkeerde
     zoeken.

     De volgorde is een keuze. De Config staat bovenaan omdat dat de knop van
     de beheerder is: staat hij uit, dan hoort daar "uitgezet" te staan en niet
     "geen native schil", ook al is dat laatste óók waar. */
  function besluit(f) {
    f = f || {};
    if (!f.toggleAan)
      return { aan: false, sleutel: 'uit', reden: 'uitgezet in de Config (`' + SLEUTEL + '`)' };
    if (!f.beschikbaar)
      return { aan: false, sleutel: 'geen-schil', reden: 'deze schil heeft geen picture-in-picture (browser, PWA of een APK van vóór deze ronde)' };
    if (!f.verbonden)
      return { aan: false, sleutel: 'los', reden: 'geen adapter verbonden — er is niets om door te laten lopen' };
    if (f.demo)
      return { aan: false, sleutel: 'demo', reden: 'demomodus — er loopt geen echte meting die stil kan vallen' };
    /* Geen sensoren is GEEN reden meer (22-11-2026). Op een scherm zonder
       ritgegevens (hoofdmenu, garage) staat er niets geselecteerd; dan ging
       het venster niet aan, viel de WebView na het wegschakelen stil en kwam
       de verbinding niet terug. PiP houdt de verbinding in leven, niet alleen
       de meetlus: verbonden is genoeg. */
    return { aan: true, sleutel: 'ja', reden: f.sensoren
      ? 'meting loopt; het venster blijft in beeld zodra je wegschakelt'
      : 'verbonden; het venster houdt de verbinding in leven zodra je wegschakelt' };
  }

  /* De vlag naar de native kant. Wordt aangeroepen bij elke verandering die
     het besluit kan kantelen, en stuurt alleen als er werkelijk iets wijzigt —
     anders staat er bij elke pollronde een bridge-aanroep. */
  function sync() {
    var b = besluit(feiten());
    _laatsteBesluit = b;
    // Nog niet aan de moduswissel gekoppeld? Dan nu, zolang de bridge er is.
    try { koppel(); } catch (e) { console.warn('PiP: koppelen tijdens sync mislukt (#228)', e); }
    var p = _plug();
    if (!p) { _laatsteVlag = null; return Promise.resolve(b); }
    if (_laatsteVlag === b.aan) return Promise.resolve(b);
    _laatsteVlag = b.aan;
    return Promise.resolve(p.zetGewenst({ aan: b.aan }))
      .then(function () { return b; })
      .catch(function (e) {
        // Niet stil: gaat dit mis, dan blijft de oude vlag in native staan en
        // gedraagt de app zich anders dan dit besluit zegt.
        console.warn('PiP: de vlag is niet bij de native kant aangekomen (#228)', e);
        _laatsteVlag = null;
        return b;
      });
  }

  /* Nu meteen naar PiP. Alleen voor de begeleide run en het beheerscherm: in
     het gewone gebruik gaat het via de vlag, want alleen native weet wanneer
     het mag. */
  function nu() {
    var p = _plug();
    if (!p) return Promise.resolve({ ok: false, reden: 'geen native picture-in-picture in deze schil' });
    return Promise.resolve(p.nu())
      .then(function (r) { return r || { ok: true }; })
      .catch(function (e) { return { ok: false, reden: (e && e.message) || String(e) }; });
  }

  function status() {
    var p = _plug();
    if (!p) return Promise.resolve({ beschikbaar: false, ondersteund: false, gewenst: false, inPip: false });
    return Promise.resolve(p.status())
      .then(function (r) { r = r || {}; _inPip = !!r.inPip; return r; })
      .catch(function (e) {
        console.warn('PiP: status onbereikbaar (#228)', e);
        return { beschikbaar: true, ondersteund: false, gewenst: !!_laatsteVlag, inPip: _inPip, reden: 'status onbereikbaar' };
      });
  }

  /* ── HET KLEINE VENSTER: EEN KLOKJE ─────────────────────────────
     Een PiP-venster is klein, en de gewone Live-weergave past er niet in.
     Daarom een eigen weergave: een toerenteller met naald, de snelheid in
     het midden en het koelwater eronder. Vierkant, want PLPip.java vraagt
     het venster sinds 21-10-2026 in 1:1 aan.

     RUSTIG TOT ER IETS IS. De eerste versie had een stip die elke seconde
     knipperde; dat trok de aandacht weg van de navigatie, ook als alles in
     orde was. Nu kleurt het venster alleen bij een afwijking: oranje vanaf
     de waarschuwingsgrens van het koelwater, rood vanaf de alarmgrens. Die
     grenzen komen uit PIDS (wH/dH), niet uit een eigen tabel hier.

     Hij wordt pas gemaakt als hij nodig is, en hij hangt niet in index.html:
     dit is één ding met één betekenis, en het hoort bij deze module. */
  var SCHAAL_MAX = 7000;   // tpm aan het eind van de boog
  var BOOG_GRADEN = 240;   // de boog loopt van 150° tot 390°, onderaan open
  var BOOG_LENGTE = 301.59; // 240/360 van 2π·72 — de straal in het SVG hieronder

  function _grens(pid, sleutel, terugval) {
    try {
      var l = (typeof PIDS !== 'undefined' && PIDS) ? PIDS : (window.PIDS || []);
      for (var i = 0; i < l.length; i++) if (l[i].pid === pid && typeof l[i][sleutel] === 'number') return l[i][sleutel];
    } catch (e) { console.warn('PiP: grens ' + pid + '.' + sleutel + ' niet leesbaar uit PIDS', e); }
    return terugval;
  }

  /* De stand van het klokje uit de ruwe waarden, puur. Apart van het
     tekenen, zodat test-pip.js de grenzen en de naaldhoek kan toetsen zonder
     DOM. Een ontbrekende waarde is null en wordt een streep — niet 0, want
     0 km/u is een meting en een streep is er geen. */
  function meterStand(v) {
    v = v || {};
    var num = function (x) { return (x === undefined || x === null || x === '' || isNaN(x)) ? null : Number(x); };
    var rpm = num(v['010C']), kmh = num(v['010D']), temp = num(v['0105']);
    var frac = rpm === null ? 0 : Math.max(0, Math.min(1, rpm / SCHAAL_MAX));
    var wH = _grens('0105', 'wH', 105), dH = _grens('0105', 'dH', 112);
    var staat = 'rustig', melding = '';
    if (rpm === null && kmh === null && temp === null) { staat = 'leeg'; melding = 'wacht op waarden'; }
    else if (temp !== null && temp >= dH) { staat = 'alarm'; melding = 'motor te heet'; }
    else if (temp !== null && temp >= wH) { staat = 'let'; melding = 'motor warm'; }
    return {
      rpm: rpm, kmh: kmh, temp: temp, staat: staat, melding: melding,
      hoek: 150 + frac * BOOG_GRADEN,
      boog: Math.round(frac * BOOG_LENGTE * 10) / 10
    };
  }

  function _streepjes() {
    var r = '';
    for (var i = 0; i <= 7; i++)
      r += '<line x1="151" y1="100" x2="157" y2="100" transform="rotate(' + (150 + i * BOOG_GRADEN / 7).toFixed(1) + ' 95 100)"></line>';
    return r;
  }

  function _maakMini() {
    if (_mini) return _mini;
    var d = document.createElement('div');
    d.id = 'pipMini';
    d.setAttribute('aria-hidden', 'true');
    var rood = (6000 / SCHAAL_MAX) * BOOG_LENGTE;
    d.innerHTML =
      '<svg viewBox="0 0 190 190" preserveAspectRatio="xMidYMid meet">' +
      '<circle class="pip-baan" cx="95" cy="100" r="72" stroke-dasharray="' + BOOG_LENGTE + ' 452.39" transform="rotate(150 95 100)"></circle>' +
      '<circle class="pip-rood" cx="95" cy="100" r="72" stroke-dasharray="0 ' + rood.toFixed(2) + ' ' + (BOOG_LENGTE - rood).toFixed(2) + ' 452.39" transform="rotate(150 95 100)"></circle>' +
      '<circle id="pipBoog" class="pip-boog" cx="95" cy="100" r="72" stroke-dasharray="0 452.39" transform="rotate(150 95 100)"></circle>' +
      '<g class="pip-streep">' + _streepjes() + '</g>' +
      '<g class="pip-schaal"><text x="58" y="120">0</text><text x="62" y="73">2</text><text x="107" y="58">4</text><text x="138" y="97">6</text></g>' +
      '<g id="pipNaald" transform="rotate(150 95 100)"><line class="pip-naald" x1="88" y1="100" x2="158" y2="100"></line></g>' +
      '<circle class="pip-as" cx="95" cy="100" r="6"></circle><circle class="pip-asgat" cx="95" cy="100" r="2.5"></circle>' +
      '<text id="pipKmh" class="pip-kmh" x="95" y="138">—</text>' +
      '<text class="pip-eenh" x="95" y="154">km/u</text>' +
      '<circle class="pip-tstip" cx="76" cy="176" r="3"></circle>' +
      '<text id="pipTemp" class="pip-temp" x="84" y="180">—</text>' +
      '</svg>';
    var st = document.createElement('style');
    st.id = 'pipMiniCss';
    st.textContent =
      '#pipMini{display:none;position:fixed;inset:0;z-index:9800;background:#12161c;color:#e6edf3;' +
      'font-family:var(--f,system-ui);align-items:center;justify-content:center;box-sizing:border-box}' +
      'body.pl-pip #pipMini{display:flex}' +
      'body.pl-pip>*:not(#pipMini):not(script):not(style){display:none !important}' +
      '#pipMini svg{width:100%;height:100%}' +
      '#pipMini circle{fill:none;stroke-width:8}' +
      '#pipMini .pip-baan{stroke:#252c36;stroke-linecap:round}' +
      '#pipMini .pip-rood{stroke:#f85149;stroke-opacity:.55}' +
      '#pipMini .pip-boog{stroke:#58a6ff;stroke-linecap:round;transition:stroke-dasharray .4s}' +
      '#pipMini .pip-streep line{stroke:#5b6573;stroke-width:2;stroke-linecap:round}' +
      '#pipMini .pip-schaal text{fill:#6e7681;font-size:10px;text-anchor:middle;dominant-baseline:middle}' +
      '#pipMini #pipNaald{transition:transform .4s}' +
      '#pipMini .pip-naald{stroke:#ff7b39;stroke-width:3;stroke-linecap:round}' +
      '#pipMini .pip-as{fill:#ff7b39;stroke:none}' +
      '#pipMini .pip-asgat{fill:#12161c;stroke:none}' +
      '#pipMini .pip-kmh{fill:#e6edf3;font-size:26px;font-weight:700;text-anchor:middle}' +
      '#pipMini .pip-eenh{fill:#8b949e;font-size:10px;text-anchor:middle}' +
      '#pipMini .pip-tstip{fill:#3fb950;stroke:none}' +
      '#pipMini .pip-temp{fill:#c9d1d9;font-size:12px;font-weight:600}' +
      '#pipMini.pip-let{background:#1f1608;box-shadow:inset 0 0 0 3px #d29922}' +
      '#pipMini.pip-let .pip-asgat{fill:#1f1608}' +
      '#pipMini.pip-let .pip-tstip{fill:#f0b43c}#pipMini.pip-let .pip-temp{fill:#f0b43c;font-weight:700}' +
      '#pipMini.pip-alarm{background:#2a0f12;box-shadow:inset 0 0 0 3px #f85149}' +
      '#pipMini.pip-alarm .pip-asgat{fill:#2a0f12}' +
      '#pipMini.pip-alarm .pip-tstip{fill:#ff7b72}#pipMini.pip-alarm .pip-temp{fill:#ff7b72;font-weight:700}' +
      '#pipMini.pip-leeg .pip-naald,#pipMini.pip-leeg .pip-as{opacity:.35}';
    try {
      document.head.appendChild(st);
      document.body.appendChild(d);
    } catch (e) {
      console.warn('PiP: het kleine venster kon niet opgebouwd worden (#228)', e);
      return null;
    }
    _mini = d;
    return d;
  }

  // Het klokje bijwerken. Geen eigen timer: hij hangt aan de tik die er al
  // is (zie de haak onderaan), want een tweede klok naast de meetlus is
  // precies het soort dubbele bron dat hier al drie keer een bug was.
  function ververs() {
    if (!_inPip || !_mini) return;
    try {
      var m = meterStand((typeof pidVals !== 'undefined' && pidVals) ? pidVals : {});
      var el = function (id) { return document.getElementById(id); };
      var n = el('pipNaald'); if (n) n.setAttribute('transform', 'rotate(' + m.hoek.toFixed(1) + ' 95 100)');
      var b = el('pipBoog'); if (b) b.setAttribute('stroke-dasharray', m.boog + ' 452.39');
      var k = el('pipKmh'); if (k) k.textContent = m.kmh === null ? '—' : m.kmh.toFixed(0);
      var t = el('pipTemp'); if (t) t.textContent = m.temp === null ? '—' : m.temp.toFixed(0) + '°';
      _mini.className = m.staat === 'rustig' ? '' : 'pip-' + m.staat;
    } catch (e) {
      console.warn('PiP: het kleine venster is niet bijgewerkt (#228)', e);
    }
  }

  /* DE STOPKNOP IN HET VENSTER (21-10-2026). Android tekent na een tik op
     het venster zijn eigen knoppenlaag; PLPip.java zet daar "Stop meten"
     bij. Die knop komt hier binnen als `pipStop`. Wat hij doet is wat de
     verbreekknop in de app doet — handleConnect(), met saveSession en het
     vrijgeven van de bus — en daarna gaat het venster dicht. Niet andersom:
     dicht eerst en de webview wordt gesmoord voordat de rit bewaard is. */
  function stop() {
    _log('Stop meten vanuit het beeld-in-beeld-venster', 'info');
    var los = Promise.resolve();
    try {
      if (typeof connected !== 'undefined' && connected && typeof handleConnect === 'function')
        los = Promise.resolve(handleConnect());
    } catch (e) { console.warn('PiP: verbreken vanuit het venster mislukt', e); }
    return los
      .catch(function (e) { console.warn('PiP: verbreken vanuit het venster mislukt', e); })
      .then(function () { return sync(); })
      .then(function () {
        var p = _plug();
        if (!p) return { ok: false, reden: 'geen native schil' };
        return Promise.resolve(p.sluit()).then(function () { return { ok: true }; });
      })
      .catch(function (e) {
        console.warn('PiP: het venster ging niet dicht na stop', e);
        return { ok: false, reden: (e && e.message) || String(e) };
      });
  }

  /* De modus is gewijzigd — dit komt van native, via de gebeurtenis of via de
     begeleide run. Twee dingen gebeuren hier, en allebei zijn ze zichtbaar:
     het scherm wisselt van vorm en de app-log zegt het. Zonder die logregel is
     achteraf niet na te gaan of PiP überhaupt aanging tijdens een rit. */
  /* SESSIEBEWIJS (#319, 27-09-2026). Per PiP-periode: hoe lang, hoeveel
     waarden er binnenkwamen, het langste gat tussen twee waarden en hoe lang
     het na de laatste waarde nog stil was tot PiP uit ging. Dat is precies de
     vraag van #319: staat het venster er terwijl de meetlus stilligt? Gemeten
     in updPID zelf, niet met een eigen klok — een klok wordt net zo goed
     afgeknepen als de meetlus, en meet dan zichzelf. */
  var _perioden = [], _open = null;
  function _periodeBegin() {
    var nu = Date.now();
    var verbonden = false;
    try { verbonden = typeof connected !== 'undefined' && !!connected && !(typeof demoMode !== 'undefined' && demoMode); } catch (e) { verbonden = false; }
    var n = 0;
    try { n = (typeof activePIDs !== 'undefined' && activePIDs) ? activePIDs.size : 0; } catch (e) { n = 0; }
    _open = { van: nu, tot: null, n: 0, maxGat: 0, laatste: nu, eindGat: null, verbonden: verbonden, sensoren: n, vlag: _laatsteVlag === true };
  }
  function _periodeEind() {
    if (!_open) return;
    var nu = Date.now();
    _open.tot = nu; _open.eindGat = nu - _open.laatste;
    _open.maxGat = Math.max(_open.maxGat, _open.eindGat);
    _perioden.push(_open); if (_perioden.length > 50) _perioden.shift();
    _open = null;
  }
  function _periodeTel() {
    if (!_open) return;
    var nu = Date.now();
    _open.maxGat = Math.max(_open.maxGat, nu - _open.laatste);
    _open.laatste = nu; _open.n++;
  }
  function perioden() {
    var l = _perioden.slice();
    if (_open) { var nu = Date.now(); l.push(Object.assign({}, _open, { tot: null, lopend: true, maxGat: Math.max(_open.maxGat, nu - _open.laatste), duurMs: nu - _open.van })); }
    return l.map(function (p) { return Object.assign({ duurMs: (p.tot || Date.now()) - p.van }, p); });
  }

  /* Het oordeel voor blok 5 (#319), puur. Een periode telt als hij minstens
     een minuut duurde met een verbonden auto; een gat van meer dan 5 s in die
     periode is een stilgevallen meetlus. */
  var PIP_MIN_MS = 60000, PIP_GAT_MS = 5000;
  function oordeel(perioden, besluit) {
    var lang = (perioden || []).filter(function (p) { return p.verbonden && p.duurMs >= PIP_MIN_MS; });
    if (!lang.length) {
      var b = besluit || {};
      if (b.aan === false && b.sleutel && ['uit', 'geen-schil', 'los', 'demo'].indexOf(b.sleutel) < 0)
        return { staat: 'FOUT', detail: 'beeld-in-beeld kon niet aan: ' + b.reden };
      return { staat: 'LET OP', detail: 'nog geen minuut beeld-in-beeld met een verbonden auto gezien' +
        ((perioden || []).length ? ' (' + perioden.length + ' kortere of zonder verbinding)' : '') +
        '. Nodig: tijdens het rijden een minuut naar een andere app, bijvoorbeeld de navigatie.' + (b.reden ? ' Besluit nu: ' + b.reden + '.' : '') };
    }
    var slecht = lang.filter(function (p) { return p.maxGat > PIP_GAT_MS; });
    var kort = function (p) { return Math.round(p.duurMs / 1000) + ' s, ' + p.n + ' waarden, langste gat ' + (Math.round(p.maxGat / 100) / 10) + ' s' + (p.eindGat != null ? ', stil aan het eind ' + Math.round(p.eindGat / 1000) + ' s' : ''); };
    if (slecht.length)
      return { staat: 'FOUT', detail: 'de meetlus lag stil in beeld-in-beeld: ' + slecht.map(kort).join(' | ') +
        (slecht.some(function (p) { return !p.vlag; }) ? ' — en de vlag stond bij het begin niet aan (besluit te laat)' : '') };
    return { staat: 'ok', detail: lang.length + ' periode' + (lang.length === 1 ? '' : 's') + ' in beeld-in-beeld, de meetlus liep door: ' + lang.map(kort).join(' | ') };
  }

  /* De app-maten voor PLRitverslag (#319, 30-09-2026). De opdracht vroeg om een
     stap "PiP 2 min aan", en die markering zet niets in de app: vier ritten
     bleven op "nog niet" staan terwijl de meting doorliep. Wat hij wilde
     weten staat hierboven al in de perioden. Null = niet gemeten, geen 0. */
  function maat(naam) {
    var lang = perioden().filter(function (p) { return p.verbonden; });
    switch (naam) {
      case 'pip-langst-s':
        return lang.length ? Math.round(Math.max.apply(null, lang.map(function (p) { return p.duurMs; })) / 1000) : 0;
      case 'pip-gat-s': {
        var tellen = lang.filter(function (p) { return p.duurMs >= PIP_MIN_MS; });
        return tellen.length ? Math.round(Math.max.apply(null, tellen.map(function (p) { return p.maxGat; })) / 100) / 10 : null;
      }
      default: return null;
    }
  }

  function modus(inPip) {
    var was = _inPip;
    _inPip = !!inPip;
    try { if (_inPip && !was) _periodeBegin(); else if (!_inPip && was) _periodeEind(); }
    catch (e) { console.warn('PiP: periode niet bijgehouden (#319)', e); }
    try {
      if (_inPip) _maakMini();
      if (document.body) document.body.classList[_inPip ? 'add' : 'remove']('pl-pip');
    } catch (e) {
      console.warn('PiP: de schermvorm is niet omgezet (#228)', e);
    }
    ververs();
    _log(_inPip ? 'Picture-in-picture aan — de meting blijft zichtbaar en loopt door (#228)'
                : 'Picture-in-picture uit — het scherm is weer volledig (#228)', 'ok');
    try { if (typeof btDiag === 'function') btDiag('PiP ' + (_inPip ? 'aan' : 'uit'), 'ok'); }
    catch (e) { console.warn('PiP: de busmelding is niet weggeschreven (#228)', e); }
  }

  // ── Aanhaken op wat het besluit kan kantelen ──────────────────────
  // setConn is de plek waar verbinden en verbreken langskomen; dezelfde haak
  // als de meetdienst gebruikt, en om dezelfde reden: er is geen gebeurtenis.
  try {
    if (typeof setConn === 'function') {
      var _s = setConn;
      setConn = function () {
        var r = _s.apply(this, arguments);
        try { sync(); } catch (e) { console.warn('PiP: sync na setConn mislukt (#228)', e); }
        return r;
      };
      window.setConn = setConn;
    } else {
      console.warn('PiP: setConn ontbreekt — de vlag volgt de verbinding niet (#228)');
    }
  } catch (e) {
    console.warn('PiP: kon setConn niet volgen (#228)', e);
  }

  /* De hartslag van het kleine venster is de meetlus zelf. updPID() is de plek
     waar élke binnengekomen waarde langskomt; daar één booleaanse test bij
     zetten is goedkoper dan een tweede klok, en belangrijker: het venster kan
     dan niet "vers" blijven staan terwijl er niets meer binnenkomt. Precies
     dat verschil — doorlopen of stilstaan — is waar #228 over gaat. */
  try {
    if (typeof updPID === 'function') {
      var _u = updPID;
      updPID = function () {
        var r = _u.apply(this, arguments);
        if (_inPip) {
          try { _periodeTel(); } catch (e) { console.warn('PiP: gat niet gemeten (#319)', e); }
          try { ververs(); } catch (e) { console.warn('PiP: venster niet ververst (#228)', e); }
        }
        /* HET BESLUIT VOLGT OOK DE MEETLUS — 23-09-2026. setConn(true) valt
           in de app vóór de sensorkeuze (rijsituatie, meetopdracht), dus daar
           was het besluit altijd "geen selectie" en vroeg niets het opnieuw:
           op het toestel ging het venster nooit aan. Een binnenkomende waarde
           is het bewijs dat er nu wél gemeten wordt. Hooguit eens per 2 s,
           en alleen zolang de vlag nog niet aan staat. */
        else if (_laatsteVlag !== true) {
          var nu = Date.now();
          if (nu - _laatsteLusSync > 2000) {
            _laatsteLusSync = nu;
            try { sync(); } catch (e) { console.warn('PiP: sync vanuit de meetlus mislukt (#228)', e); }
          }
        }
        return r;
      };
      window.updPID = updPID;
    } else {
      console.warn('PiP: updPID ontbreekt — het kleine venster blijft op streepjes staan (#228)');
    }
  } catch (e) {
    console.warn('PiP: kon de meetlus niet volgen (#228)', e);
  }

  /* De gebeurtenis uit de native kant. addListener/removeAllListeners zijn van
     Capacitor zelf en horen niet in PLPipPlugin.java te staan —
     test-nativeschil.js weet dat en slaat ze over bij de vergelijking.

     WAAROM DIT NIET ÉÉN KEER BIJ HET LADEN GEBEURT. De Capacitor-bridge staat
     er niet noodzakelijk al als dit bestand draait. Koppelden we alleen dan,
     dan zou de app in een venster van 240x135 kunnen belanden met de VOLLEDIGE
     weergave erin — de wissel komt binnen, niemand luistert, en er is geen weg
     terug behalve de app opnieuw openen. Daarom elke sync opnieuw proberen,
     tot het één keer gelukt is. */
  var _gekoppeld = false;
  function koppel() {
    if (_gekoppeld) return true;
    try {
      var p = _plug();
      if (!p || typeof p.addListener !== 'function') return false;
      p.addListener('pipModus', function (ev) { modus(!!(ev && ev.in)); });
      p.addListener('pipStop', function () { stop(); });
      _gekoppeld = true;
      return true;
    } catch (e) {
      console.warn('PiP: kon niet naar de moduswissel luisteren (#228)', e);
      return false;
    }
  }
  koppel();

  // Bij het opstarten één keer de stand doorgeven, zodat native niet met een
  // lege vlag begint terwijl er al een meting loopt (herstart tijdens een rit).
  try {
    document.addEventListener('DOMContentLoaded', function () {
      try { sync(); } catch (e) { console.warn('PiP: eerste sync mislukt (#228)', e); }
    });
  } catch (e) {
    console.warn('PiP: kon niet op het opstarten wachten (#228)', e);
  }

  window.PLPip = {
    beschikbaar: beschikbaar,
    toggleAan: toggleAan,
    feiten: feiten,
    besluit: besluit,
    sync: sync,
    status: status,
    nu: nu,
    modus: modus,
    ververs: ververs,
    meterStand: meterStand,
    stop: stop,
    inPip: function () { return _inPip; },
    perioden: perioden,
    oordeel: oordeel,
    maat: maat,
    laatste: function () { return _laatsteBesluit; },
    _sleutel: function () { return SLEUTEL; }
  };
})();
