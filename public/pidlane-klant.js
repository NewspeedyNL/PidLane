/* ═══════════════════════════════════════════════════════════════════════
   pidlane-klant.js — klantaccounts: registreren, inloggen, herstel, tokens
   ───────────────────────────────────────────────────────────────────────
   DOEL
     De app zit volledig achter een login. Deze module maakt daar een tweede
     deur naast: bezoekers kunnen zichzelf gratis registreren, krijgen
     proeftegoed, en kopen alleen tokens als ze verder willen. Kopen is
     nooit verplicht.

   TWEE SOORTEN ACCOUNTS, BEWUST GESCHEIDEN
     - Tabel Users   → jouw eigen B2B-logins (gebruikersnaam). Abonnement,
                       dus GEEN tokenverbruik.
     - Tabel Klanten → zelf-geregistreerde consumenten (e-mailadres).
                       Tokentegoed, verbruik per analyse.
     Het inlogveld herkent het verschil aan de @ in het e-mailadres.

   SALDO STAAT OP DE SERVER
     Zodra iemand als klant is ingelogd, is het saldo in Airtable de waarheid
     en is localStorage alleen nog een cache. Anders verliest een klant zijn
     tokens bij het wissen van browsergegevens of op een tweede apparaat.

   RAAKT DE BESTAANDE LOGIN NIET
     Alles hier is additief. Een gebruikersnaam zonder @ loopt exact dezelfde
     route als voorheen. Zie de haak in pidlane-auth.js → doLogin().

   CHANGELOG
     2026-07-30  v1.0  Registratie, klantlogin, wachtwoordherstel via mail,
                       herstellink-afhandeling, scherm "Mijn tokens".
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const CFG = {
    // Proeftegoed na e-mailbevestiging; gelijk aan KLANT_START_SALDO_STANDAARD
    // in worker.js (test-onboarding-tegoed.js bewaakt dat).
    startTokens: 60,

    // Wat één token kost bij verkoop. Alleen voor de tekst in het scherm —
    // de echte prijs staat op de code in Airtable.
    euroPerToken: 0.05,
    supportMail: 'support@pidlane.nl',

    // Tokenpakket dat je aanbiedt.
    pakketTokens: 100,
    pakketPrijs: 4.99,

    // ── Betaallinks ────────────────────────────────────────────────
    // Stonden tot 28-08-2026 hardcoded in dit bestand, in een publieke repo
    // (#24). Ze komen nu uit de Config-tabel in Airtable, via /api/config, en
    // zijn te beheren in beheer.html onder Instellingen → "Betaallinks".
    //
    // Waarom dat beter is: niet omdat een Tikkie-link geheim zou zijn — wie
    // hem heeft kan alleen betalen, niet incasseren. Maar een link in de code
    // kun je niet wisselen zonder een deploy, en dat is precies wat je wilt
    // kunnen als er een verkeerde rondgaat.
    //
    // GETTERS, geen vaste waarden: de config komt pas ná het inloggen binnen
    // (/api/config vraagt een sessietoken). Een vaste waarde zou hier de stand
    // bij het laden van dit bestand bevriezen, en dat is altijd leeg.
    get tikkieKopen()   { return _betaallink('tikkie_kopen'); },
    get tikkieDonatie() { return _betaallink('tikkie_donatie'); }
  };

  // Alleen een echte Tikkie-link doorlaten. Dit is geen nette-invoer-controle
  // maar een veiligheidsgrens: de waarde komt uit Airtable en belandt in een
  // href. Zonder deze toets zet iemand met schrijfrechten op die tabel er
  // `javascript:...` in, en dan voert een klik dat uit. _esc() dekt dat niet —
  // die ontsnapt HTML, niet het schema van een URL.
  //
  // Leeg of niet-herkend geeft een lege string, en dat is een bestaande,
  // getoetste toestand: het scherm toont dan "Tokens aanvragen" per mail in
  // plaats van een koopknop.
  function _betaallink(sleutel) {
    // ── DE SCHILGRENS (10-09-2026) ───────────────────────────────
    // In de Play-schil komt hier nooit een link uit, wat er ook in de
    // Config-tabel staat.
    //
    // WAAROM DIT EEN GRENS IN CODE IS EN GEEN AFSPRAAK. De waarde komt uit
    // Airtable, via /api/config. Wie die tabel vult, kan de knop "N tokens
    // kopen — €X" laten verschijnen in dezelfde app die Play beoordeeld
    // heeft: geen commit, geen plcheck.sh, geen nieuwe build, niets dat het
    // ziet. Tokens zijn digitale content die in de app verbruikt wordt, en
    // daar wil Google zijn eigen betaalsysteem voor. Een beleidswijziging die
    // van buiten de repo aangezet kan worden is geen beleid.
    //
    // De browser houdt de link wél. Die versie wordt niet door Play
    // gedistribueerd, dus daar speelt de vraag niet. Dat is meteen de reden
    // dat de grens hier zit en niet bij de knoppen: dit is het enige punt
    // waar zo'n link de app binnenkomt, en het geldt daarmee voor beide —
    // kopen én doneren. Een tweede plek zou een tweede waarheid zijn.
    //
    // Wat de schil overhoudt is wat er nu al staat als de tabel leeg is:
    // "Tokens aanvragen" per mail, met de code met de hand terug (#42).
    try {
      const c = window.Capacitor;
      if (c && c.isNativePlatform && c.isNativePlatform()) return '';
    } catch (e) {
      // Bij twijfel dicht. Een knop die ten onrechte wegblijft kost een
      // mailtje; een knop die ten onrechte verschijnt kost de inzending.
      console.warn('schildetectie mislukt — betaallink blijft uit', e);
      return '';
    }

    let v = '';
    try { v = String((window.PID_CONFIG || {})[sleutel] || '').trim(); }
    catch (e) { return ''; }
    return /^https:\/\/tikkie\.me\/[^\s"'<>]*$/.test(v) ? v : '';
  }

  const _esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const _nl = (n) => Number(n || 0).toLocaleString('nl-NL');
  const _log = (m, t) => { try { (window.log || function () {})(m, t || 'info'); } catch(e){ /* stil: melding mag nooit de stroom breken */ } };

  function _base() {
    try {
      if (typeof PROXY_URL !== 'undefined' && PROXY_URL) return String(PROXY_URL).replace(/\/$/, '');
    } catch(e){ /* stil: PROXY_URL kan nog niet geladen zijn */ }
    return '';
  }
  function _tok() { try { return window.APP_TOKEN || ''; } catch (e) { return ''; } }

  // Is de ingelogde gebruiker een klant (en dus tokenplichtig)?
  function isKlant() {
    try {
      const u = window.currentUser;
      return !!(u && String(u.role || '').toLowerCase() === 'klant');
    } catch (e) { return false; }
  }

  // ── Serveraanroepen ──────────────────────────────────────────────────
  async function _post(pad, body, metToken) {
    const r = await plFetch(pad, { method: 'POST', geenToken: !metToken, json: body || {} });
    const ruw = await r.text();
    let d = {}; try { d = JSON.parse(ruw); } catch(e){ /* stil: JSON kan corrupt of leeg zijn */ }
    return { status: r.status, ok: r.ok && d && d.ok !== false, data: d || {}, ruw: ruw };
  }

  async function klantLogin(email, pass) {
    const r = await _post('/klant/login', { email, pass });
    if (r.status === 401) return null;                 // verkeerde gegevens
    if (r.status === 429) {
      const min = Math.ceil((Number(r.data.retryAfter) || 60) / 60);
      throw new Error('Te veel inlogpogingen — probeer het over ' + min + ' minuten opnieuw.');
    }
    if (r.status === 403) throw new Error(r.data.error || 'Account geblokkeerd.');
    if (!r.ok) {
      const e = new Error(r.data.error || ('loginserver gaf ' + r.status));
      e.status = r.status;
      throw e;
    }
    return r.data;
  }

  async function klantRegistreer(email, pass, naam, uitnodiging) {
    return await _post('/klant/registreer', uitnodiging ? { email, pass, naam, uitnodiging } : { email, pass, naam });
  }

  async function klantMij() {
    const b = _base();
    if (!b || !_tok()) return null;
    try {
      const r = await plFetch('/klant/mij');
      const d = await r.json();
      const k = (r.ok && d && d.ok) ? d.klant : null;
      // De ontwikkelaarsvlag (beheer → Klanten) op de ingelogde gebruiker, en
      // het menu meteen bijwerken als hij veranderde.
      try {
        const u = window.currentUser;
        if (k && u && isKlant() && u.ontwikkelaar !== (k.ontwikkelaar === true)) { u.ontwikkelaar = k.ontwikkelaar === true; pasMenuAan(); }
      } catch (e) { console.warn('PLKlant: ontwikkelaarsvlag niet gezet', e); }
      // Tegoed uit (beheer → Klanten): de Worker boekt dan niets af, dus de
      // tokenchip en de kostencontrole vooraf horen weg.
      try {
        const u = window.currentUser;
        if (k && u && isKlant() && u.tegoedUit !== (k.tegoedUit === true)) {
          u.tegoedUit = k.tegoedUit === true;
          if (window.PLCredits && PLCredits.chip) PLCredits.chip();
        }
      } catch (e) { console.warn('PLKlant: tegoed-uit-vlag niet gezet', e); }
      return k;
    } catch (e) { console.warn('PLKlant: /klant/mij mislukt', e); return null; }
  }

  // ── Overlay-hulp — gebruikt de bestaande .ov/.modal-stijl ─────────────
  function _ov(id) {
    let o = document.getElementById(id);
    if (!o) {
      o = document.createElement('div');
      o.id = id;
      o.className = 'ov hidden';
      o.style.zIndex = '9960';
      document.body.appendChild(o);
    }
    return o;
  }
  function _sluit(id) { const o = document.getElementById(id); if (o) o.classList.add('hidden'); }

  function _veld(id, type, ph, autoc) {
    return '<div class="lg-field" style="margin-bottom:10px">' +
      '<input class="api-inp" id="' + id + '" type="' + type + '" placeholder="' + _esc(ph) + '" ' +
      'autocomplete="' + (autoc || 'off') + '"></div>';
  }

  function _kop(titel, sub) {
    return '<div class="mh"><div class="mttl">' + _esc(titel) + '</div>' +
      '<div class="msub">' + _esc(sub) + '</div></div>';
  }

  // ── Registratie ──────────────────────────────────────────────────────
  function openRegistratie() {
    const gratis = CFG.startTokens;
    const o = _ov('klantRegOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('Gratis account', 'Proeftegoed, geen abonnement, geen betaalgegevens') +
        '<div class="lg-form">' +
          '<div style="font-size:12px;color:var(--tx2);line-height:1.6;margin-bottom:14px">' +
            'Je krijgt <b style="color:var(--tx)">' + gratis + ' tokens</b> om de AI-analyses uit te ' +
            'proberen, zodra je je e-mailadres hebt bevestigd. Daarna kun je bijkopen ' +
            'als je wilt. Je hoeft niets.' +
          '</div>' +
          _veld('regEmail', 'email', 'E-mailadres', 'email') +
          _veld('regNaam', 'text', 'Naam of bedrijf (optioneel)', 'name') +
          _veld('regPass', 'password', 'Wachtwoord (min. 10 tekens)', 'new-password') +
          _veld('regPass2', 'password', 'Wachtwoord herhalen', 'new-password') +
          // Nodig een vriend uit (14-11-2026): voorgevuld uit de link (?u=…).
          _veld('regUitnodiging', 'text', 'Uitnodigingscode (optioneel)', 'off') +
          '<div style="font-size:11px;color:var(--tx3,#7c8aa5);line-height:1.5;margin-bottom:4px">' +
            'Tip: een korte zin van een paar woorden is veiliger dan een kort ' +
            'wachtwoord met tekens, en makkelijker te onthouden.' +
          '</div>' +
          '<div id="regErr" style="font-size:12px;min-height:18px;text-align:center;margin-top:6px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mact">' +
        '<button class="mbtn" id="regTerug">Terug</button>' +
        '<button class="mbtn p" id="regGo">Account aanmaken</button>' +
      '</div></div>';

    o.querySelector('#regTerug').onclick = () => _sluit('klantRegOv');
    o.querySelector('#regGo').onclick = _doeRegistratie;
    try { const u = window.PLVriend ? PLVriend.bewaardeCode() : ''; if (u) o.querySelector('#regUitnodiging').value = u; }
    catch (e) { console.warn('PLKlant: uitnodigingscode niet voorgevuld', e); }
    o.querySelector('#regPass2').onkeydown = (e) => { if (e.key === 'Enter') _doeRegistratie(); };
    o.classList.remove('hidden');
    setTimeout(() => { try { o.querySelector('#regEmail').focus(); } catch(e){ /* stil: element kan al weg zijn of ondersteunt dit niet */ } }, 80);
  }

  function _zetMelding(el, soort, tekst) {
    const kleur = soort === 'ok' ? 'var(--gn,#22c55e)' : soort === 'warn' ? 'var(--or,#f59e0b)' : 'var(--rd,#ef4444)';
    el.style.color = kleur;
    el.style.whiteSpace = 'pre-wrap';
    el.textContent = tekst;
  }

  async function _doeRegistratie() {
    const o = document.getElementById('klantRegOv');
    const err = o.querySelector('#regErr');
    const email = (o.querySelector('#regEmail').value || '').trim().toLowerCase();
    const naam = (o.querySelector('#regNaam').value || '').trim();
    const p1 = o.querySelector('#regPass').value;
    const p2 = o.querySelector('#regPass2').value;

    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return _zetMelding(err, 'warn', 'Vul een geldig e-mailadres in.');
    if (p1.length < 10) return _zetMelding(err, 'warn', 'Wachtwoord moet minstens 10 tekens zijn.');
    if (p1 !== p2) return _zetMelding(err, 'warn', 'De twee wachtwoorden zijn niet gelijk.');

    _zetMelding(err, 'ok', 'Account aanmaken\u2026');
    o.querySelector('#regGo').disabled = true;
    try {
      const uitn = ((o.querySelector('#regUitnodiging') || {}).value || '').trim();
      const r = await klantRegistreer(email, p1, naam, uitn);
      if (r.status === 429) {
        o.querySelector('#regGo').disabled = false;
        const min = Math.ceil((Number(r.data.retryAfter) || 3600) / 60);
        return _zetMelding(err, 'warn',
          'Te veel pogingen vanaf dit netwerk. Probeer het over ' + min + ' minuten opnieuw.');
      }
      if (!r.ok) {
        o.querySelector('#regGo').disabled = false;
        let uitleg = r.data.error ||
          (r.ruw ? ('server gaf ' + r.status + ': ' + String(r.ruw).slice(0, 120))
                 : ('server gaf ' + r.status));
        // De Worker stuurt bij een onverwachte fout de echte oorzaak mee.
        if (r.data.detail) uitleg += '\n(' + String(r.data.detail).slice(0, 160) + ')';
        _log('Registratie mislukt \u2014 ' + uitleg, 'err');
        return _zetMelding(err, 'err', uitleg);
      }
      // Meteen inloggen met de sessie die de server teruggaf.
      _zetMelding(err, 'ok', 'Gelukt \u2014 je wordt ingelogd\u2026');
      try { if (window.PLVriend) PLVriend.naRegistratie(r.data.uitnodiging, uitn); }
      catch (e) { console.warn('PLKlant: uitnodiging na registratie niet gemeld', e); }
      _sluit('klantRegOv');
      _neemSessie(r.data, email);
    } catch (e) {
      o.querySelector('#regGo').disabled = false;
      const m = 'Geen verbinding met de server (' + (e && e.message || 'onbekend') + ')';
      _log('Registratie: ' + m, 'err');
      _zetMelding(err, 'err', m);
    }
  }

  // Sessie overnemen en de bestaande app-loginroutine afmaken.
  function _neemSessie(d, email) {
    try {
      if (typeof tokSave === 'function') tokSave(d);
      else { window.APP_TOKEN = d.token; }
    } catch (e) { window.APP_TOKEN = d.token; }

    const k = d.klant || {};
    try {
      if (window.PLCredits && PLCredits.zetServerSaldo) PLCredits.zetServerSaldo(k.saldo);
    } catch(e){ console.warn('PLCredits.zetServerSaldo mislukt:', e); }

    try {
      if (typeof finishLogin === 'function') {
        finishLogin(k.email || email, { role: 'klant', label: k.naam || k.email || email, apiKey: '' });
      }
    } catch (e) { _log('finishLogin faalde: ' + e.message, 'warn'); }
    // Testaccount met Schone start (beheer → Klanten): de Worker wiste het
    // platform al, PLSchoon wist het toestel en herstart de app.
    try { if (k.schoneStart === true && window.PLSchoon) PLSchoon.naLogin(k); }
    catch (e) { _log('Schone start na inloggen mislukt: ' + e.message, 'warn'); }
    _log('Klantlogin ok \u2014 ' + (k.email || email) + ', ' + (k.saldo || 0) + ' tokens', 'ok');

    // Nog geen akkoord, of het akkoord staat nog op de inmiddels
    // achterhaalde omschrijving van de meetdata als anoniem?
    // Dan eerst (opnieuw) de akkoorden. akkoordActueel komt van de server
    // (klantPubliek() in worker.js) en vergelijkt AkkoordOp met het moment
    // waarop de tekst is gecorrigeerd — geen aparte versie bijhouden aan
    // deze kant.
    // Het proeftegoed telt hier niet mee: dat hangt aan de bevestigingsmail.
    if (k.akkoordActueel !== true) {
      setTimeout(function () { openOnboarding(k.saldo || 0, k.startTegoed === true || (k.akkoorden || []).length > 0); }, 400);
    }
    pasMenuAan();
  }

  // ── Akkoorden + proeftegoed ──────────────────────────────────────────
  // Verschijnt na registratie, en opnieuw bij inloggen zolang er geen geldig
  // akkoord ligt. De tokens volgen na de klik in de bevestigingsmail. Bewust géén wegklik-kruisje: zonder
  // akkoord op het uitlezen en het delen van de meetdata kan de app zijn
  // werk niet doen. De nieuwsbrief staat er los onder en is optioneel — een
  // beloning koppelen aan marketingtoestemming maakt die toestemming
  // juridisch aanvechtbaar.
  //
  // PSEUDONIEM, NIET ANONIEM — 27-08-2026.
  // Dit scherm noemde de meetdata tot vandaag anoniem. Dat dekte de lading
  // niet meer sinds _vlSchoonVoorVerzending() in pidlane-veldlab.js de VIN
  // vervangt door SHA-256(zout + VIN): het zout staat in clientcode en is dus
  // niet geheim, wie een VIN al kent kan hem toetsen, en het vinkje `vinId`
  // koppelt alle metingen van dezelfde auto aan elkaar. Dat is precies de
  // definitie van pseudonimisering (AVG overweging 26) en een pseudoniem
  // blijft een persoonsgegeven. De tekst hieronder zegt dat nu ook.
  //
  // De sleutels op de lijn (`anon` in de body, `anondata` in de Airtable-
  // kolom Akkoorden) blijven bewust hun oude naam houden: die staan in
  // bestaande records en hernoemen zou de administratie in tweeën knippen.
  // Alleen de tekst die de gebruiker leest is veranderd.
  // `heraccorderen` = true wanneer het proeftegoed al is uitgekeerd en dit
  // scherm alleen terugkomt omdat AkkoordOp op de oude tekst staat (zie
  // akkoordActueel in _neemSessie). Kop, knoptekst en de melding na afloop
  // zijn dan anders: er komen geen tokens meer, dus dat mag het scherm niet
  // beloven.
  function openOnboarding(saldoNu, heraccorderen) {
    const gratis = CFG.startTokens;
    const o = _ov('klantOnbOv');
    o.dataset.heraccorderen = heraccorderen ? '1' : '';
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        (heraccorderen
          ? _kop('Onze voorwaarden zijn aangescherpt', 'Je tokens blijven gewoon staan \u2014 lees de bijgewerkte tekst en ga opnieuw akkoord')
          : _kop('Nog \u00e9\u00e9n stap', 'Daarna mailen we je een link voor je ' + gratis + ' tokens')) +
        '<div class="lg-form">' +

          _vink('onbSurvey', 'Uitlezen van mijn voertuig',
            'Na het verbinden voert PidLane een volledige uitlezing uit: foutcodes, ' +
            'sensorwaarden en ECU-gegevens. Daar draait de diagnose op.') +

          _vink('onbAnon', 'Meetdata delen onder een pseudoniem',
            'Meetwaarden gaan mee zonder je naam, e-mailadres of kenteken. In ' +
            'plaats van het chassisnummer (VIN) gaat er een uit dat nummer ' +
            'berekende code mee, zodat metingen van dezelfde auto bij elkaar ' +
            'blijven horen. Daarmee bouwen we referentiewaarden per merk en ' +
            'model op \u2014 daar wordt de diagnose voor iedereen scherper van, ' +
            'ook voor jou. Onder diezelfde code gaat ook mee hoe de verbinding met ' +
            'jouw auto is ingemeten (protocol, wachttijd, hoeveel sensoren per ' +
            'vraag), zodat PidLane leert hoe het elk merk het best uitleest. ' +
            'Dat is pseudonimisering en geen anonimisering: wie ' +
            'jouw chassisnummer al kent, kan die code narekenen. Onder de AVG ' +
            'blijven het dus persoonsgegevens \u2014 je kunt ze laten verwijderen.') +

          '<div style="height:8px"></div>' +
          _vink('onbNieuws', 'Updates en nieuws per mail',
            'Af en toe bericht over nieuwe functies. Optioneel \u2014 je tokens ' +
            'krijg je hoe dan ook.', true) +

          '<div id="onbErr" style="font-size:12px;min-height:18px;text-align:center;margin-top:8px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mact"><button class="mbtn p" id="onbGo" style="width:100%">' +
        (heraccorderen ? 'Ga akkoord met de bijgewerkte tekst' : 'Akkoord \u2014 stuur mij de link') +
      '</button></div></div>';

    o.querySelector('#onbGo').onclick = _doeOnboarding;
    o.classList.remove('hidden');
  }

  // Vinkje met uitleg eronder. `los` = optioneel, visueel afgezonderd.
  function _vink(id, titel, uitleg, los) {
    return '<label style="display:flex;gap:10px;align-items:flex-start;padding:11px 12px;margin-bottom:9px;' +
      'border-radius:9px;cursor:pointer;background:var(--sur2,#1b2333);' +
      'border:1px solid ' + (los ? 'var(--bd,#28324a)' : 'var(--bd2,#3a4663)') + '">' +
      '<input type="checkbox" id="' + id + '" style="margin-top:2px;flex:none;width:17px;height:17px;' +
      'accent-color:var(--bl,#4d82ff)">' +
      '<span style="min-width:0">' +
        '<span style="display:block;font-size:13px;font-weight:700;color:var(--tx,#eef2fa)">' + _esc(titel) +
          (los ? ' <span style="font-weight:400;color:var(--tx3,#5b6783)">(optioneel)</span>' : '') + '</span>' +
        '<span style="display:block;font-size:11.5px;color:var(--tx2,#9aa6bd);line-height:1.55;margin-top:3px">' +
          _esc(uitleg) + '</span>' +
      '</span></label>';
  }

  async function _doeOnboarding() {
    const o = document.getElementById('klantOnbOv');
    const err = o.querySelector('#onbErr');
    const survey = o.querySelector('#onbSurvey').checked;
    const anon = o.querySelector('#onbAnon').checked;
    const nieuwsbrief = o.querySelector('#onbNieuws').checked;

    if (!survey || !anon)
      return _zetMelding(err, 'warn', 'De eerste twee zijn nodig om PidLane te kunnen gebruiken.');

    _zetMelding(err, 'ok', 'Bezig\u2026');
    o.querySelector('#onbGo').disabled = true;
    try {
      const r = await _post('/klant/onboarding', { survey, anon, nieuwsbrief }, true);
      if (!r.ok) {
        o.querySelector('#onbGo').disabled = false;
        let m = r.data.error || 'Opslaan mislukt.';
        if (r.data.detail) m += '\n(' + String(r.data.detail).slice(0, 160) + ')';
        return _zetMelding(err, 'err', m);
      }
      try { if (window.PLCredits) PLCredits.zetServerSaldo(r.data.saldo); } catch(e){ console.warn('PLCredits.zetServerSaldo mislukt:', e); }
      const heraccorderen = o.dataset.heraccorderen === '1';
      _sluit('klantOnbOv');
      if (r.data.bevestigMail !== undefined) {
        try { (window.showToast || function () {})(r.data.bevestigMail
          ? '\u2709\uFE0F Kijk in je mail: na bevestigen krijg je ' + CFG.startTokens + ' tokens'
          : 'De bevestigingsmail is niet verstuurd. Probeer het opnieuw via Mijn account.', 7000); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
      } else if (heraccorderen) {
        // Geen tokens deze keer \u2014 dit was een heraccordering op de bijgewerkte
        // tekst, geen eerste keer. Zonder deze melding lijkt de knop niets te
        // hebben gedaan.
        try { (window.showToast || function () {})('Voorwaarden geaccepteerd'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
      }
      _log('Akkoorden vastgelegd \u2014 saldo ' + r.data.saldo, 'ok');
    } catch (e) {
      o.querySelector('#onbGo').disabled = false;
      _zetMelding(err, 'err', 'Geen verbinding met de server.');
    }
  }

  // ── Wachtwoord vergeten ──────────────────────────────────────────────
  function openHerstelAanvraag() {
    const o = _ov('klantHerstelOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('Wachtwoord vergeten', 'We mailen je een link om een nieuw wachtwoord te kiezen') +
        '<div class="lg-form">' +
          _veld('hstEmail', 'email', 'E-mailadres van je account', 'email') +
          '<div id="hstErr" style="font-size:12px;min-height:18px;text-align:center;margin-top:6px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mact">' +
        '<button class="mbtn" id="hstTerug">Terug</button>' +
        '<button class="mbtn p" id="hstGo">Stuur link</button>' +
      '</div></div>';

    o.querySelector('#hstTerug').onclick = () => _sluit('klantHerstelOv');
    o.querySelector('#hstGo').onclick = async () => {
      const err = o.querySelector('#hstErr');
      const email = (o.querySelector('#hstEmail').value || '').trim().toLowerCase();
      if (!email) return _zetMelding(err, 'warn', 'Vul je e-mailadres in.');
      _zetMelding(err, 'ok', 'Versturen\u2026');
      try {
        const r = await _post('/klant/reset-aanvraag', { email });
        if (r.data && r.data.error === 'mail_not_configured') {
          return _zetMelding(err, 'warn', 'Herstelmail is nog niet ingeschakeld. Mail ' + CFG.supportMail + '.');
        }
        if (r.status === 429) {
          const min = Math.ceil((Number(r.data.retryAfter) || 3600) / 60);
          return _zetMelding(err, 'warn', 'Al een paar keer aangevraagd. Wacht ' + min + ' minuten.');
        }
        if (!r.ok) {
          let m = r.data.error || 'Versturen mislukt.';
          if (r.data.detail) m += '\n(' + String(r.data.detail).slice(0, 160) + ')';
          return _zetMelding(err, 'err', m);
        }
        _zetMelding(err, 'ok', r.data.bericht || 'Check je mail.');
      } catch (e) {
        _zetMelding(err, 'err', 'Geen verbinding met de server.');
      }
    };
    o.classList.remove('hidden');
  }

  // Komt de gebruiker binnen via de link uit de mail (?herstel=...)?
  // Dan meteen het formulier voor een nieuw wachtwoord tonen, vóór de login.
  function checkHerstelLink() {
    let token = '';
    try { token = new URLSearchParams(location.search).get('herstel') || ''; } catch(e){ /* stil: browser-API kan ontbreken of geweigerd worden */ }
    if (!/^[0-9a-f]{64}$/.test(token)) return;

    const o = _ov('klantNieuwPwOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('Nieuw wachtwoord', 'Kies een nieuw wachtwoord voor je account') +
        '<div class="lg-form">' +
          _veld('npPass', 'password', 'Nieuw wachtwoord (min. 10 tekens)', 'new-password') +
          _veld('npPass2', 'password', 'Herhaal het wachtwoord', 'new-password') +
          '<div id="npErr" style="font-size:12px;min-height:18px;text-align:center;margin-top:6px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mact"><button class="mbtn p" id="npGo" style="width:100%">Opslaan</button></div></div>';

    o.querySelector('#npGo').onclick = async () => {
      const err = o.querySelector('#npErr');
      const p1 = o.querySelector('#npPass').value;
      const p2 = o.querySelector('#npPass2').value;
      if (p1.length < 10) return _zetMelding(err, 'warn', 'Minstens 10 tekens.');
      if (p1 !== p2) return _zetMelding(err, 'warn', 'De twee wachtwoorden zijn niet gelijk.');
      _zetMelding(err, 'ok', 'Opslaan\u2026');
      try {
        const r = await _post('/klant/reset-uitvoeren', { token, pass: p1 });
        if (!r.ok) return _zetMelding(err, 'err', r.data.error || 'Opslaan mislukt.');
        _zetMelding(err, 'ok', 'Gelukt. Je kunt nu inloggen.');
        setTimeout(() => {
          _sluit('klantNieuwPwOv');
          try { history.replaceState(null, '', location.pathname); } catch(e){ /* stil: browser-API kan ontbreken of geweigerd worden */ }
        }, 1600);
      } catch (e) {
        _zetMelding(err, 'err', 'Geen verbinding met de server.');
      }
    };
    o.classList.remove('hidden');
  }

  // ── E-mailadres bevestigen (24-12-2026) ──────────────────────────────
  // Via de link uit de mail (?bevestig=…). Werkt zonder login: de mail gaat
  // vaak in een andere browser open dan de app.
  async function checkBevestigLink() {
    let token = '';
    try { token = new URLSearchParams(location.search).get('bevestig') || ''; } catch(e){ /* stil: browser-API kan ontbreken of geweigerd worden */ }
    if (!token) return;
    const o = _ov('klantBevestigOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('E-mailadres bevestigen', 'Voor je proeftegoed') +
        '<div class="lg-form"><div id="bvMeld" style="font-size:13px;min-height:18px;text-align:center"></div></div>' +
      '</div><div class="mact"><button class="mbtn p" id="bvSluit" style="width:100%">Verder</button></div></div>';
    o.querySelector('#bvSluit').onclick = () => _sluit('klantBevestigOv');
    o.classList.remove('hidden');
    const meld = o.querySelector('#bvMeld');
    _zetMelding(meld, 'ok', 'Bezig\u2026');
    try {
      const r = await _post('/klant/bevestig', { token });
      if (!r.ok) return _zetMelding(meld, 'err', r.data.error || 'Bevestigen mislukt.');
      try { history.replaceState(null, '', location.pathname); } catch(e){ /* stil: browser-API kan ontbreken of geweigerd worden */ }
      _zetMelding(meld, 'ok', r.data.toegekend > 0
        ? 'Bevestigd. Er staan ' + r.data.toegekend + ' tokens op je account.'
        : 'Je e-mailadres was al bevestigd.');
      await verversSaldo();
    } catch (e) {
      console.warn('PLKlant: bevestigen mislukt', e);
      _zetMelding(meld, 'err', 'Geen verbinding met de server. Open de link opnieuw.');
    }
  }

  async function _bevestigOpnieuw(knop, meld) {
    knop.disabled = true;
    try {
      const r = await _post('/klant/bevestig-aanvraag', {}, true);
      if (r.ok) return _zetMelding(meld, 'ok', r.data.al ? 'Je e-mailadres is al bevestigd.' : 'Verstuurd. Kijk ook bij ongewenste mail.');
      knop.disabled = false;
      _zetMelding(meld, 'warn', r.status === 429 ? 'Al een paar keer verstuurd. Probeer het over een uur opnieuw.' : (r.data.error || 'Versturen mislukt.'));
    } catch (e) {
      knop.disabled = false;
      console.warn('PLKlant: bevestigingsmail niet aangevraagd', e);
      _zetMelding(meld, 'err', 'Geen verbinding met de server.');
    }
  }

  // ── De handmatige route (#42, eerste fase) ───────────────────────────
  // Er staat geen koopknop in de app zolang `tikkie_kopen` leeg is, en dat
  // blijft voorlopig zo: tokens verkopen ín de app is precies wat Google's
  // betaalregels raken, en die vraag is niet beantwoord. De aanvraag loopt dus
  // per mail en de beheerder stuurt de code met de hand terug.
  //
  // Wat deze functie doet is de enige echte verbetering die daar mogelijk is:
  // de mail vooraf invullen. Het e-mailadres van het account MOET erin, want
  // een code wordt op een account bijgeschreven en de afzender van een mail is
  // niet per se de houder van dat account.
  function _aanvraagMail(k) {
    // Het scherm geeft het klantrecord mee; wordt deze mail elders opgebouwd
    // (het codevenster in PLCredits), dan is er geen record maar wel een
    // ingelogde klant. finishLogin() zet diens e-mailadres in currentUser.name.
    let adres = (k && k.email) || '';
    if (!adres && isKlant()) {
      try { adres = String((window.currentUser || {}).name || ''); }
      catch(e){ console.warn('e-mailadres van de ingelogde klant niet leesbaar:', e); }
    }
    const regels = [
      'Ik wil graag tokens voor PidLane.',
      '',
      'Account: ' + (adres || '(vul hier je e-mailadres in)'),
      'Aantal: ' + CFG.pakketTokens + ' tokens (\u20ac' + CFG.pakketPrijs.toFixed(2).replace('.', ',') + ')',
      '',
      'De activatiecode kan naar dit adres.'
    ];
    return 'mailto:' + CFG.supportMail +
      '?subject=' + encodeURIComponent('Tokens voor PidLane' + (adres ? ' \u2014 ' + adres : '')) +
      '&body=' + encodeURIComponent(regels.join('\n'));
  }

  // ── Scherm "Mijn tokens" ─────────────────────────────────────────────
  async function openMijnTokens() {
    const o = _ov('klantTokenOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('Mijn tokens', 'Tegoed voor AI-analyses') +
        '<div class="lg-form" id="mtBody">' +
          '<div style="font-size:12px;color:var(--tx2)">Saldo ophalen\u2026</div>' +
        '</div>' +
      '</div>' +
      '<div class="mact"><button class="mbtn" id="mtSluit" style="width:100%">Sluiten</button></div></div>';
    o.querySelector('#mtSluit').onclick = () => _sluit('klantTokenOv');
    o.classList.remove('hidden');

    const body = o.querySelector('#mtBody');

    // Deze tekst beloofde een abonnement dat niet bestaat ("analyses zitten in
    // je abonnement"). Het besluit bij #49 zegt wat een niet-klant wél is:
    // personeel. Zijn analyses lopen op de sleutel van de beheerder, en daar
    // hoort geen tegoedscherm bij. Het menu-item is sinds datzelfde besluit
    // verborgen voor niet-klanten (pasMenuAan hieronder); dit blijft staan
    // voor het geval het scherm langs een andere weg wordt geopend.
    if (!isKlant()) {
      body.innerHTML =
        '<div style="font-size:12.5px;color:var(--tx2);line-height:1.65">' +
          'Dit is een beheeraccount, geen klantaccount. Er hoort geen tegoed bij: ' +
          'analyses lopen op de sleutel van de beheerder.' +
        '</div>';
      return;
    }

    const k = await klantMij();
    const saldo = k ? k.saldo : (window.PLCredits ? PLCredits.saldo() : 0);
    if (k && window.PLCredits && PLCredits.zetServerSaldo) PLCredits.zetServerSaldo(k.saldo);

    const euro = (saldo * CFG.euroPerToken);
    body.innerHTML =
      '<div style="text-align:center;padding:14px 0 4px">' +
        '<div style="font-size:40px;line-height:1">\u26A1</div>' +
        '<div style="font-size:34px;font-weight:800;line-height:1.1;color:var(--bl,#6366f1)">' + _nl(saldo) + '</div>' +
        '<div style="font-size:11.5px;color:var(--tx3,#7c8aa5);margin-top:3px">tokens beschikbaar' +
          (saldo > 0 ? ' \u00b7 ongeveer \u20ac' + euro.toFixed(2).replace('.', ',') + ' waarde' : '') + '</div>' +
      '</div>' +

      (k ? '<div style="font-size:11.5px;color:var(--tx3,#7c8aa5);text-align:center;margin-bottom:14px">' +
        _esc(k.email) + (k.totaal ? ' \u00b7 ooit bijgekocht: ' + _nl(k.totaal) : '') + '</div>' : '') +

      (k && k.startTegoed !== true
        ? '<div style="font-size:11.5px;color:var(--tx2);line-height:1.55;margin-bottom:14px">' +
            'Bevestig je e-mailadres via de link in je mail, dan krijg je ' + CFG.startTokens + ' tokens.' +
            '<button class="mbtn" id="mtBevestig" style="width:100%;margin-top:9px">Mail opnieuw sturen</button>' +
            '<div id="mtBevMeld" style="min-height:18px;text-align:center;margin-top:6px"></div></div>'
        : '') +

      (saldo <= 5
        ? '<div style="background:var(--ors,rgba(245,158,11,.12));border-left:3px solid var(--or,#f59e0b);' +
          'padding:10px 12px;border-radius:8px;font-size:11.5px;color:var(--tx2);line-height:1.55;margin-bottom:14px">' +
          (saldo <= 0 ? 'Je tegoed is op. ' : 'Je tegoed is bijna op. ') +
          'Vul een activatiecode in om verder te kunnen.</div>'
        : '') +

      '<button class="mbtn p" id="mtCode" style="width:100%;margin-bottom:9px">Activatiecode invullen</button>' +

      (CFG.tikkieKopen
        ? '<button class="mbtn" id="mtKoop" style="width:100%;margin-bottom:9px">' +
            CFG.pakketTokens + ' tokens kopen \u2014 \u20ac' +
            CFG.pakketPrijs.toFixed(2).replace('.', ',') + '</button>'
        // GEEN koopknop in de app: dat is de stand van de eerste fase (#42).
        // Zolang `tikkie_kopen` leeg is in de Config-tabel gaat het aanvragen
        // per mail en verstuurt de beheerder de code met de hand. Die mail
        // draagt daarom het account waar de tokens op moeten — zonder dat
        // begint elke aanvraag met "en wie ben jij?" en duurt hij een dag
        // langer. Zie _aanvraagMail() hierboven voor wat erin staat.
        : '<a class="mbtn" style="width:100%;display:block;text-align:center;text-decoration:none;box-sizing:border-box;margin-bottom:9px" ' +
            'href="' + _esc(_aanvraagMail(k)) + '">Tokens aanvragen</a>' +
          '<div style="font-size:11px;color:var(--tx3,#7c8aa5);line-height:1.55;margin-bottom:9px">' +
            'Codes worden met de hand verstuurd, meestal binnen een dag. ' +
            'Je mailprogramma opent met je account er al in.</div>') +

      (CFG.tikkieDonatie
        ? '<button class="mbtn" id="mtDonatie" style="width:100%;font-weight:400">' +
            '\u2615 Ontwikkelaar trakteren</button>'
        : '') +

      '<div style="font-size:11px;color:var(--tx3,#7c8aa5);line-height:1.6;margin-top:14px;' +
        'padding-top:12px;border-top:1px solid var(--bd,#26304a)">' +
        'Een analyse kost meestal 5 tot 10 tokens, afhankelijk van hoeveel meetdata je ' +
        'meestuurt. Vóór elke analyse zie je precies wat het kost en waarom.' +
      '</div>' +

      // Account verwijderen (#41). Hij hoort hier omdat privacy.html al naar
      // "Mijn account" wees voor precies dit, en dat was tot 29-08-2026 een
      // belofte zonder knop. Bewust onderaan en zonder nadruk: dit is niets
      // wat je per ongeluk aanraakt, maar het moet wel vindbaar zijn — Google
      // eist een verwijderoptie in de app zelf.
      '<div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--bd,#26304a)">' +
        '<button class="mbtn" id="mtReset" style="width:100%;font-weight:400;margin-bottom:8px">' +
          'Account resetten</button>' +
        '<button class="mbtn" id="mtWeg" style="width:100%;font-weight:400;color:var(--rd,#ef4444)">' +
          'Account verwijderen</button>' +
      '</div>';

    const cb = body.querySelector('#mtCode');
    if (cb) cb.onclick = () => {
      _sluit('klantTokenOv');
      try { if (window.PLCredits) PLCredits.openVerzilver(); } catch(e){ console.warn('PLCredits.openVerzilver mislukt:', e); }
    };
    const bb = body.querySelector('#mtBevestig');
    if (bb) bb.onclick = () => _bevestigOpnieuw(bb, body.querySelector('#mtBevMeld'));
    const kb = body.querySelector('#mtKoop');
    if (kb) kb.onclick = () => openKoop(k);
    const db = body.querySelector('#mtDonatie');
    if (db) db.onclick = openDonatie;
    const wb = body.querySelector('#mtWeg');
    if (wb) wb.onclick = () => { _sluit('klantTokenOv'); openVerwijderAccount(k); };
    const rb = body.querySelector('#mtReset');
    if (rb) rb.onclick = () => { _sluit('klantTokenOv'); openResetAccount(); };
  }

  // ── Account resetten (17-11-2026) ─────────────────────────────────────
  // Alles van auto's weg, het account blijft: op het platform voertuigen,
  // rapporten, ritten, tankbeurten, open punten, voorkeuren en koppelingen
  // (/klant/reset), op het toestel alles wat PLSchoon niet bewaart. Login,
  // tegoed, akkoord, uitnodigcode, adapter en weergave blijven. Tijdens een
  // verbinding niet: dan schrijft de meetlus de auto meteen weer terug.
  function openResetAccount() {
    const o = _ov('klantResetOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('Account resetten', 'Alles van je auto\'s gaat weg, je account blijft') +
        '<div class="lg-form">' +
          '<div style="background:var(--rds,rgba(239,68,68,.12));border-left:3px solid var(--rd,#ef4444);' +
            'padding:11px 13px;border-radius:8px;font-size:12px;color:var(--tx2,#9aa6bd);line-height:1.6">' +
            'Weg gaan: je voertuigen, rapporten, ritten, tankbeurten, open punten, voorkeuren, ' +
            'meekijk- en expertkoppelingen, en op dit toestel de sensoren, profielen en geschiedenis ' +
            'van eerdere auto\'s. Dit kun je niet terugdraaien.' +
          '</div>' +
          '<div style="font-size:11.5px;color:var(--tx3,#7c8aa5);line-height:1.6;margin:12px 0 4px">' +
            'Je login, tegoed, adapter en weergave blijven. De app start daarna opnieuw.' +
          '</div>' +
          '<label style="display:block;font-size:11.5px;color:var(--tx2,#9aa6bd);margin:12px 0 5px">' +
            'Vul je wachtwoord in om te bevestigen</label>' +
          '<input type="password" id="rsPass" autocomplete="current-password" class="lg-in" placeholder="Wachtwoord">' +
          '<div id="rsErr" style="min-height:16px;font-size:11.5px;margin-top:8px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mact">' +
        '<button class="mbtn" id="rsNee" style="flex:1">Annuleren</button>' +
        '<button class="mbtn" id="rsJa" style="flex:1;color:var(--rd,#ef4444)">Resetten</button>' +
      '</div></div>';
    o.classList.remove('hidden');
    const err = o.querySelector('#rsErr');
    o.querySelector('#rsNee').onclick = () => _sluit('klantResetOv');
    o.querySelector('#rsJa').onclick = async () => {
      const pass = o.querySelector('#rsPass').value || '';
      if (!pass) return _zetMelding(err, 'err', 'Vul je wachtwoord in.');
      let verbonden = false;
      try { verbonden = typeof connected !== 'undefined' && !!connected; } catch (e) { console.warn('Reset: verbindingsstand onleesbaar', e); }
      if (verbonden) return _zetMelding(err, 'err', 'Verbreek eerst de verbinding met de auto.');
      if (!window.PLSchoon || typeof PLSchoon.naReset !== 'function') return _zetMelding(err, 'err', 'De app is niet volledig geladen — herstart hem en probeer opnieuw.');
      o.querySelector('#rsJa').disabled = true;
      _zetMelding(err, 'ok', 'Bezig…');
      try {
        const r = await _post('/klant/reset', { pass: pass }, true);
        if (!r.ok) {
          o.querySelector('#rsJa').disabled = false;
          return _zetMelding(err, 'err', r.data.error || 'Resetten mislukt.');
        }
        _log('Account gereset op eigen verzoek', 'ok');
        await PLSchoon.naReset();
      } catch (e) {
        o.querySelector('#rsJa').disabled = false;
        _zetMelding(err, 'err', 'Geen verbinding met de server (' + (e && e.message || 'onbekend') + ')');
      }
    };
  }

  // ── Account verwijderen ──────────────────────────────────────────────
  // Het recht op verwijdering uit de AVG, en de knop die Google Play eist voor
  // elke app waarin je een account kunt aanmaken.
  //
  // WAAROM HET WACHTWOORD ERBIJ MOET. De sessie is al geldig — daar zit je mee
  // in dit scherm. Maar een onomkeerbare actie hoort niet te lukken op een
  // toestel dat even onbeheerd op de werkbank ligt. De Worker eist hem ook, dus
  // dit veld is geen schijnzekerheid die de client zelf verzint.
  //
  // WAT DE TEKST MOET ZEGGEN, en dit is waar zo'n scherm meestal liegt: het
  // account is meteen onbruikbaar, maar het record staat er nog dertig dagen.
  // Dat staat er dus letterlijk bij. "Direct en voorgoed verwijderd" zou korter
  // zijn en niet waar.
  function openVerwijderAccount(k) {
    const o = _ov('klantWegOv');
    const saldo = (k && Number(k.saldo)) || 0;
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('Account verwijderen', 'Dit kun je niet zelf terugdraaien') +
        '<div class="lg-form">' +
          '<div style="background:var(--rds,rgba(239,68,68,.12));border-left:3px solid var(--rd,#ef4444);' +
            'padding:11px 13px;border-radius:8px;font-size:12px;color:var(--tx2,#9aa6bd);line-height:1.6">' +
            'Je kunt hierna niet meer inloggen en je opgeslagen rapporten zijn niet meer op te vragen.' +
            (saldo > 0
              ? ' Je hebt nog <b style="color:var(--tx,#eef2fa)">' + _nl(saldo) + ' tokens</b> — ' +
                'die vervallen en worden niet terugbetaald.'
              : '') +
          '</div>' +
          '<div style="font-size:11.5px;color:var(--tx3,#7c8aa5);line-height:1.6;margin:12px 0 4px">' +
            'Je gegevens worden binnen 30 dagen definitief gewist. In die periode kun je ze nog ' +
            'terug laten zetten via ' + _esc(CFG.supportMail) + '; daarna is dat niet meer mogelijk.' +
          '</div>' +
          '<label style="display:block;font-size:11.5px;color:var(--tx2,#9aa6bd);margin:12px 0 5px">' +
            'Vul je wachtwoord in om te bevestigen</label>' +
          '<input type="password" id="wgPass" autocomplete="current-password" class="lg-in" ' +
            'placeholder="Wachtwoord">' +
          '<div id="wgErr" style="min-height:16px;font-size:11.5px;margin-top:8px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mact">' +
        '<button class="mbtn" id="wgNee" style="flex:1">Annuleren</button>' +
        '<button class="mbtn" id="wgJa" style="flex:1;color:var(--rd,#ef4444)">Verwijderen</button>' +
      '</div></div>';
    o.classList.remove('hidden');

    const err = o.querySelector('#wgErr');
    o.querySelector('#wgNee').onclick = () => _sluit('klantWegOv');

    o.querySelector('#wgJa').onclick = async () => {
      const pass = o.querySelector('#wgPass').value || '';
      if (!pass) return _zetMelding(err, 'err', 'Vul je wachtwoord in.');
      o.querySelector('#wgJa').disabled = true;
      _zetMelding(err, 'ok', 'Bezig…');
      try {
        const r = await _post('/klant/verwijder', { pass: pass }, true);
        if (!r.ok) {
          o.querySelector('#wgJa').disabled = false;
          return _zetMelding(err, 'err', r.data.error || 'Verwijderen mislukt.');
        }
        _log('Account verwijderd op eigen verzoek — definitief weg op ' +
             String(r.data.definitiefOp || '').slice(0, 10), 'ok');
        _sluit('klantWegOv');
        try { (window.showToast || function () {})('Account verwijderd'); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
        // Uitloggen hoort erbij: blijven zitten met een sessie op een account
        // dat niet meer bruikbaar is geeft alleen maar foutmeldingen.
        try { if (typeof logout === 'function') logout(); } catch(e){ console.warn('uitloggen na verwijderen mislukt:', e); }
      } catch (e) {
        o.querySelector('#wgJa').disabled = false;
        _zetMelding(err, 'err', 'Geen verbinding met de server (' + (e && e.message || 'onbekend') + ')');
      }
    };
  }

  // ── Tokens kopen ─────────────────────────────────────────────────────
  // Een persoonlijke Tikkie heeft geen koppeling met de app: er komt geen
  // seintje binnen als iemand betaalt. Daarom is dit bewust een handmatige
  // route — de klant betaalt en zet zijn e-mailadres in de omschrijving, jij
  // ziet dat in je Tikkie-app en stuurt een code. Eerlijk zo opgeschreven,
  // zodat niemand op een automatische levering zit te wachten.
  function openKoop(k) {
    const o = _ov('klantKoopOv');
    const mail = (k && k.email) || '';
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop(CFG.pakketTokens + ' tokens', '\u20ac' + CFG.pakketPrijs.toFixed(2).replace('.', ',') +
          ' \u2014 ongeveer ' + Math.floor(CFG.pakketTokens / 4) + ' analyses') +
        '<div class="lg-form">' +
          '<ol style="font-size:12.5px;color:var(--tx2,#9aa6bd);line-height:1.75;padding-left:20px;margin:4px 0 14px">' +
            '<li>Betaal met Tikkie</li>' +
            '<li>Zet <b style="color:var(--tx,#eef2fa)">' + _esc(mail || 'je e-mailadres') +
              '</b> in de omschrijving</li>' +
            '<li>Je activatiecode komt per mail</li>' +
          '</ol>' +
          '<div style="background:var(--sur2,#1b2333);border-left:3px solid var(--bl,#4d82ff);' +
            'padding:10px 12px;border-radius:8px;font-size:11.5px;color:var(--tx2,#9aa6bd);line-height:1.55">' +
            'Codes worden met de hand verstuurd, meestal binnen een dag. ' +
            'Duurt het langer? Mail ' + CFG.supportMail + '.' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="mact">' +
        '<button class="mbtn" id="kpTerug">Terug</button>' +
        '<a class="mbtn p" href="' + _esc(CFG.tikkieKopen) + '" target="_blank" rel="noopener" ' +
          'style="text-align:center;text-decoration:none;box-sizing:border-box">Betalen met Tikkie</a>' +
      '</div></div>';
    o.querySelector('#kpTerug').onclick = () => _sluit('klantKoopOv');
    o.classList.remove('hidden');
  }

  // ── Donatie ──────────────────────────────────────────────────────────
  function openDonatie() {
    const o = _ov('klantDonOv');
    o.innerHTML =
      '<div class="modal"><div class="modal-scroll">' +
        _kop('\u2615 Bedankt', 'PidLane wordt in de avonduren gebouwd') +
        '<div class="lg-form">' +
          '<div style="font-size:12.5px;color:var(--tx2,#9aa6bd);line-height:1.7">' +
            'PidLane is een eenmansproject. Heb je er iets aan gehad en wil je ' +
            'iets terugdoen, dan is een bijdrage welkom \u2014 maar het hoeft ' +
            'echt niet. Je krijgt er ook geen tokens voor; gebruik daarvoor de ' +
            'gewone koopknop.' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="mact">' +
        '<button class="mbtn" id="dnTerug">Terug</button>' +
        '<a class="mbtn p" href="' + _esc(CFG.tikkieDonatie) + '" target="_blank" rel="noopener" ' +
          'style="text-align:center;text-decoration:none;box-sizing:border-box">Bijdragen</a>' +
      '</div></div>';
    o.querySelector('#dnTerug').onclick = () => _sluit('klantDonOv');
    o.classList.remove('hidden');
  }

  // ── Menu aanpassen op rol ────────────────────────────────────────────
  // Het adminitem stond altijd in het kebabmenu, ook voor gewone gebruikers.
  // Het opende weliswaar niets zonder admin-token, maar het hoort er niet te
  // staan: het verklapt dat er een beheerdersgedeelte is en nodigt uit tot
  // proberen. Dit is cosmetisch, geen beveiliging — die zit in de Worker,
  // die elk beheerverzoek toetst aan X-Admin-Token.
  function pasMenuAan() {
    try {
      let admin = false;
      // Het ontwikkelmenu: de beheerder, of een klant met de ontwikkelaarsvlag.
      try { admin = (typeof magOntwikkelen === 'function') ? magOntwikkelen() : ((typeof isAdmin === 'function') && isAdmin()); } catch(e){ console.warn('magOntwikkelen mislukt:', e); }
      // De kaart "Bulk-recorder" in de deur Live data hoort hier sinds #478
      // niet meer bij: de recorder is voor iedereen.
      ['admGroupBtn', 'admGroup', 'kbSchoon'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.style.display = admin ? '' : 'none';
      });
      // "Mijn account" hoort bij een klantaccount, om dezelfde reden als
      // hierboven (#49): een beheeraccount heeft geen record in Klanten en
      // geen tegoed, dus het item opende een scherm dat alleen kon uitleggen
      // dat er niets te zien was. Ook cosmetisch, geen beveiliging.
      const acc = document.getElementById('kbAccount');
      if (acc) acc.style.display = isKlant() ? '' : 'none';
      // Nodig een vriend uit (14-11-2026): de code hoort bij een klantaccount.
      const vr = document.getElementById('kbVriend');
      if (vr) vr.style.display = isKlant() ? '' : 'none';
      // De eigen code alvast ophalen voor de deelvoet onder rapporten.
      if (isKlant() && window.PLVriend && PLVriend.haalCode) PLVriend.haalCode();
      // Klap een geopend adminmenu dicht bij het wisselen van gebruiker.
      if (!admin) {
        const g = document.getElementById('admGroup');
        if (g) g.classList.remove('open');
      }
    } catch(e){ /* stil: element kan al weg zijn of ondersteunt dit niet */ }
  }

  // ── Saldo verversen na het inwisselen van een code ───────────────────
  async function verversSaldo() {
    if (!isKlant()) return null;
    const k = await klantMij();
    if (k && window.PLCredits && PLCredits.zetServerSaldo) PLCredits.zetServerSaldo(k.saldo);
    return k;
  }

  // ── Publieke API ─────────────────────────────────────────────────────
  window.PLKlant = {
    isKlant: isKlant,
    login: klantLogin,
    registreer: klantRegistreer,
    mij: klantMij,
    neemSessie: _neemSessie,
    openRegistratie: openRegistratie,
    openHerstelAanvraag: openHerstelAanvraag,
    openMijnTokens: openMijnTokens,
    aanvraagMail: _aanvraagMail,
    openVerwijderAccount: openVerwijderAccount,
    openOnboarding: openOnboarding,
    openKoop: openKoop,
    openDonatie: openDonatie,
    pasMenuAan: pasMenuAan,
    checkHerstelLink: checkHerstelLink,
    checkBevestigLink: checkBevestigLink,
    verversSaldo: verversSaldo,
    CFG: CFG
  };

  // Herstellink uit de mail direct oppakken.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkHerstelLink);
    document.addEventListener('DOMContentLoaded', checkBevestigLink);
  } else {
    checkHerstelLink();
    checkBevestigLink();
  }

  _log('pidlane-klant.js geladen', 'info');
})();
