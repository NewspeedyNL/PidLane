/* ══════════════════════════════════════════════════════════════════
   pidlane-adapterkeur.js — PLAdapterkeur: wat kan deze adapter echt? (#786)
   ──────────────────────────────────────────────────────────────────
   WAAROM. Een kloon zegt "ELM327 v2.1" en antwoordt OK op commando's die hij
   niet uitvoert. Naam, versie en OK zeggen dus niets. Bij een nieuwe adapter
   vraagt de app daarom één keer dingen waarvan het antwoord vaststaat, en
   kiest daarna de werkwijze die bewezen werkt:

     adres    praat hij met het stuurapparaat dat je kiest (ATSH)? Tegenproef:
              een adres waar niemand woont moet stil blijven. Antwoordt de
              motor toch, dan stuurt hij alles naar iedereen.
     filter   houdt ATCRA (of ATCF/ATCM) andere afzenders tegen, en krijgt hij
              dat filter weer weg?
     drie     gaat een vraag van drie bytes (22xxxx) heel de bus op?
     lang     komt een antwoord van meer dan één frame compleet terug?
     cijfer   mag er een antwoordcijfer achter 2 of 3 PIDs?

   Het blijft bij de adapter bewaard; de volgende keer kost het niets.
   true = bewezen, false = weerlegd, null = niet te zeggen. Null zet nooit
   iets uit: dan werkt de app zoals hij al deed.

   Leest alleen. Raakt de instellingen van de adapter en zet ze terug; lukt
   dat niet, dan zegt `hersteld:false` het en stelt bt.js hem opnieuw in.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const VERSIE = 2, SLEUTEL = 'pl_adapterkeur', MAX_ADAPTERS = 8;
  const MAX_MS = 9000, AT_MS = 1000, VRAAG_MS = 1500, POGINGEN = 2, BANDEN_MIS = 3, MAX_LEEG = 3, MAX_MISLUKT = 2;

  function diag(m, soort) { try { if (typeof btDiag === 'function') btDiag(m, soort || 'info'); } catch (e) { console.warn('PLAdapterkeur: diag', e); } }

  // ── Puur: antwoorden lezen ───────────────────────────────────────
  const plat = (raw) => String(raw || '').toUpperCase().replace(/>/g, '');
  function onbekend(raw) { return /^\s*\?/.test(plat(raw)); }
  function antwoordt(raw) { return /41\s*0/.test(plat(raw)) && !/NO ?DATA|ERROR|UNABLE|STOPPED/.test(plat(raw)); }
  /* Wie antwoordde er op 0100, met koppen aan? 11-bit: "7E8 06 41 00 …". */
  function afzenders(raw) {
    const uit = [];
    plat(raw).split(/[\r\n]+/).forEach((r) => {
      const m = r.replace(/[^0-9A-F]/g, '').match(/^(7[0-9A-F]{2})0[1-7]41/);
      if (m && uit.indexOf(m[1]) < 0) uit.push(m[1]);
    });
    return uit;
  }
  const plus8 = (h) => (parseInt(h, 16) + 8).toString(16).toUpperCase();
  const min8 = (h) => (parseInt(h, 16) - 8).toString(16).toUpperCase();
  /* Schrijfwijzen van "stuur naar dit adres". Een klein deel van de klonen
     begrijpt er maar één; de rest zegt OK en blijft op 7DF staan. */
  const SH = { kort: (h) => 'ATSH' + h, lang: (h) => 'ATSH000' + h, spatie: (h) => 'AT SH ' + h };
  // Een motoradres waar op deze auto niemand antwoordde.
  function leegAdres(van) { return ['7E7', '7E6', '7E5', '7E4', '7E3'].find((a) => van.indexOf(plus8(a)) < 0) || ''; }

  // ── De keuring ───────────────────────────────────────────────────
  /* stuur(cmd, ms) → Promise<string>. ctx: { groep, frames(raw), nu() }.
     Geeft het profiel, of null als de auto zelf niet antwoordde. */
  async function keur(stuur, ctx) {
    ctx = ctx || {};
    const nu = ctx.nu || Date.now, start = nu();
    const K = { v: VERSIE, tijd: start, ati: '', stn: false, adres: null, sh: 'kort', spoor: '', filter: '', wis: ['ATCRA'], drie: null, lang: null, cijferUit: [], hersteld: true };
    const at = (c) => stuur(c, AT_MS);
    const vraag = async (c) => {
      if (nu() - start > MAX_MS) throw new Error('duurt te lang');
      const r = await stuur(c, VRAAG_MS);
      // Niets is iets anders dan NO DATA: dan zwijgt de adapter zelf.
      if (!plat(r).trim() && ++leegTel >= MAX_LEEG) throw new Error('de adapter zwijgt');
      return r;
    };
    let ruw = '', leegTel = 0;
    const wie = async () => afzenders(ruw = await vraag('0100'));
    let geraakt = false;
    try {
      K.ati = plat(await at('ATI')).replace(/\s+/g, ' ').trim().slice(0, 40);
      const sti = plat(await at('STI'));
      K.stn = /STN/.test(sti);

      geraakt = true;
      await at('ATH1');
      let van = await wie();
      if (!van.length) van = await wie();
      if (!van.length) return null;                 // geen afzender te zien: niets te keuren
      const motor = van.indexOf('7E8') >= 0 ? '7E8' : van[0], leeg = leegAdres(van);

      // ── adres ── fout is pas fout als het twee keer fout ging
      const naar = (h) => at(SH[K.sh](h));
      let zeker = 0;
      for (const vorm of Object.keys(SH)) {
        K.sh = vorm;
        let goed = 0, vals = 0;
        for (let i = 0; i < POGINGEN && !goed; i++) {
          await naar(min8(motor));
          const a = await wie();
          K.spoor += ' ' + vorm + ':' + min8(motor) + '→' + (a.join('+') || '-');
          if (a.length !== 1 || a[0] !== motor) { vals++; continue; }
          if (!leeg) break;
          await naar(leeg);
          const b = await wie();
          K.spoor += ',' + leeg + '→' + (b.join('+') || '-');
          if (b.length && b.some((x) => x !== plus8(leeg))) vals++; else goed++;
        }
        if (goed) { K.adres = true; break; }
        if (vals >= POGINGEN) zeker++;
        if (!leeg) break;                            // niets om tegen te toetsen: een andere schrijfwijze zegt ook niets
      }
      if (!K.adres) { K.adres = zeker === Object.keys(SH).length ? false : null; K.sh = 'kort'; }
      await naar('7DF');

      // ── filter ── met het filter op de motor: antwoord. Op niemand: stil.
      if (leeg) {
        const zet = { cra: (rx) => ['ATCRA' + rx], cf: (rx) => ['ATCF' + rx, 'ATCM7FF'] };
        for (const soort of ['cra', 'cf']) {
          let kent = true;
          for (const c of zet[soort](motor)) if (onbekend(await at(c))) kent = false;
          const door = kent && (await wie()).indexOf(motor) >= 0;
          for (const c of zet[soort](plus8(leeg))) if (onbekend(await at(c))) kent = false;
          const dicht = kent && !(await wie()).length && /NO ?DATA/.test(plat(ruw));
          // Terug: het kale ATCRA, en wat er overblijft als een kloon dat niet kent.
          let open = false;
          for (const w of [['ATCRA'], ['ATCRA', 'ATAR'], ['ATCF700', 'ATCM700']]) {
            for (const c of w) await at(c);
            if ((await wie()).length) { K.wis = w; open = true; break; }
          }
          if (!open) { K.hersteld = false; K.filter = ''; break; }
          if (door && dicht) { K.filter = soort; break; }
        }
      }
      if (!K.hersteld) return K;
      await at('ATH0');

      // ── drie bytes ── DID 0000 bestaat niet: "31" (buiten bereik) is goed,
      // "13" (verkeerde lengte) betekent dat er een byte afviel.
      if (K.adres) {
        await naar(min8(motor));
        const m = plat(await vraag('220000')).replace(/[^0-9A-F]/g, '');
        K.drie = /7F2231|^620000/.test(m) ? true : (/7F2213/.test(m) ? false : null);
        await naar('7DF');
      }

      // ── lang ── een groep van drie past al niet in één frame
      // Kijken naar het volgnummer ("1:", "2:"), niet naar het aantal frames:
      // twee stuurapparaten met elk alleen een eerste frame tellen ook tot twee.
      const frames = ctx.frames || (typeof window !== 'undefined' && window.plFrames) || (() => 0);
      const heeft = (raw, nr) => new RegExp('(^|[^0-9A-F])' + nr + '\\s*:|[0-9A-F]{12}' + nr + '\\s*:').test(plat(raw));
      const p3 = await vraag('010C0D04');
      if (antwoordt(p3) && heeft(p3, 1)) K.lang = true;
      else {
        const v = await vraag('0902');               // het VIN: alleen de vorm, nooit bewaren of loggen
        K.lang = heeft(v, 2) ? true : (heeft(v, 0) ? false : null);
      }

      // ── antwoordcijfer ──
      for (const basis of ['010C0D', '010C0D04']) {
        const zonder = await vraag(basis), n = antwoordt(zonder) ? frames(zonder) : 0;
        if (n < 1 || n > 15) continue;
        const met = basis + n.toString(16).toUpperCase();
        if (antwoordt(await vraag(met)) || antwoordt(await vraag(met))) continue;
        if (antwoordt(await vraag(basis))) K.cijferUit.push((basis.length - 2) / 2);
      }
      return K;
    } finally {
      if (geraakt) {
        try {
          for (const c of K.wis.concat([SH[K.sh]('7DF'), 'ATH0'])) await at(c);
          const r = await stuur('0100', VRAAG_MS);
          if (!antwoordt(r) || afzenders(r).length) K.hersteld = false;
        } catch (e) { K.hersteld = false; console.warn('PLAdapterkeur: terugzetten mislukt', e); }
      }
    }
  }

  // ── Puur: wat betekent het? ──────────────────────────────────────
  function niveau(K) {
    if (!K || K.adres === null || K.adres === undefined) return 'onbekend';
    if (K.adres === false && K.filter) return 'omweg';
    return (K.adres === false || K.drie === false) ? 'basis' : (K.lang === false ? 'beperkt' : 'volledig');
  }
  /* true / false / null voor 'apparaten' (ABS, airbag, …) en 'banden'. Banden
     zijn pas "ja" als er druk binnenkwam: niet elke auto heeft ze. */
  function kan(K, wat) {
    if (!K) return null;
    // Gezien gaat voor beredeneerd: een rondvraag kan een band toch opleveren.
    if (wat === 'banden' && K.banden && K.banden.goed) return true;
    // Geen adres maar wel een filter: iedereen vragen en één antwoord doorlaten
    // (de OBDII-kloon van 23-12 leest zo de banden en het ABS). Bewezen of nog niet.
    if (K.adres === false && !K.filter && !K.rond) return false;
    if (wat === 'banden') {
      if (K.drie === false) return false;
      const b = K.banden || {};
      return ((b.mis || 0) >= BANDEN_MIS ? false : null);
    }
    return K.adres === null ? null : (K.adres === true || K.rond ? true : null);
  }
  const NIVEAU_TEKST = {
    volledig: 'Volledig: ook losse stuurapparaten zijn te lezen.',
    beperkt: 'Beperkt: lange antwoorden komen niet compleet binnen. Foutcodelijsten en het chassisnummer kunnen ontbreken.',
    omweg: 'Via een omweg: de adapter kan geen stuurapparaat kiezen, dus de app vraagt alles tegelijk en laat alleen het juiste antwoord door. Bandenspanning en ABS kunnen zo lukken.',
    basis: 'Basis: live meten en motorfoutcodes werken. Bandenspanning, ABS, airbag en andere stuurapparaten niet.',
    onbekend: 'Nog niet gekeurd. De app werkt gewoon door.'
  };
  /* Voor het adapterpaneel: [[naam, true|false|null], …]. */
  function lijst(K) {
    return [
      ['Live meten en motorfoutcodes', K ? true : null],
      ['Stuurapparaten apart (ABS, airbag)', kan(K, 'apparaten')],
      ['Bandenspanning per band', kan(K, 'banden')],
      ['Lange antwoorden', K ? K.lang : null]
    ];
  }
  /* De regel in het bandenvenster, of '' als er niets te melden is. */
  function bandenTekst(K) {
    if (kan(K, 'banden') !== false) return '';
    const adv = ' Met een OBDLink MX+ is het wel getest.';
    if ((K.adres === false && !K.filter && !K.rond) || K.drie === false) return 'Deze adapter kan de bandenmodule niet aanspreken, dus bandenspanning werkt hier niet mee.' + adv;
    return 'Deze adapter gaf ' + K.banden.mis + ' keer geen bandenspanning. Rijd eerst een paar minuten: de sensoren slapen als de auto stilstaat. Blijft het leeg, dan ligt het waarschijnlijk aan de adapter.' + adv;
  }

  // ── Bewaren, per adapter ─────────────────────────────────────────
  function leesAlles() {
    try { return JSON.parse(localStorage.getItem(SLEUTEL) || '{}') || {}; }
    catch (e) { console.warn('PLAdapterkeur: bewaarde keuringen onleesbaar', e); return {}; }
  }
  function sleutel() {
    const s = window._sppConn, b = window._bleConn;
    return String((s && s.address) || (b && b.id) || '');   // zonder vast adres niet bewaren: het kan elke adapter zijn
  }
  function bewaar(id, K) {
    if (!id) return;
    const a = leesAlles();
    a[id] = K;
    Object.keys(a).sort((x, y) => (a[y].tijd || 0) - (a[x].tijd || 0)).slice(MAX_ADAPTERS).forEach((k) => { delete a[k]; });
    try { localStorage.setItem(SLEUTEL, JSON.stringify(a)); }
    catch (e) { console.warn('PLAdapterkeur: keuring niet bewaard — volgende keer opnieuw', e); }
  }

  let _K = null, _gen = null, _bezig = false;
  // Alleen de keuring van déze verbinding: een vorige adapter zegt hier niets.
  function huidig() { return _K && _gen === (window._btGen || 0) ? _K : null; }

  function pasToe(K) {
    (K.cijferUit || []).forEach((n) => {
      try { if (window.PLAntwoordtal && PLAntwoordtal.zetUit) PLAntwoordtal.zetUit(n); }
      catch (e) { console.warn('PLAdapterkeur: antwoordcijfer niet uitgezet', e); }
    });
  }
  function samenvatting(K) {
    const j = (x) => x === true ? 'ja' : (x === false ? 'nee' : '?');
    return 'niveau=' + niveau(K) + ';adres=' + j(K.adres) + (K.sh && K.sh !== 'kort' ? '(' + K.sh + ')' : '') + ';filter=' + (K.filter || 'geen') + ';wis=' + K.wis.join('+') + ';drie=' + j(K.drie) +
      ';lang=' + j(K.lang) + ';cijferuit=' + (K.cijferUit.join('/') || '-') + ';hersteld=' + j(K.hersteld);
  }

  /* Vanuit het verbinden, na de koude poort. Bekende adapter: nul vragen.
     opnieuw = de knop in het paneel. Geeft het profiel, of null. */
  async function bijVerbinden(bits, opnieuw) {
    if (_bezig || (typeof demoMode !== 'undefined' && demoMode) || typeof connected === 'undefined' || !connected) return null;
    const gen = window._btGen || 0, id = sleutel(), oud = id ? leesAlles()[id] : null;
    if (!opnieuw && oud && oud.v === VERSIE) {
      _K = oud; _gen = gen; pasToe(oud);
      diag('Adapterkeuring bekend: ' + samenvatting(oud));
      return oud;
    }
    if (!opnieuw && oud && oud.mislukt >= MAX_MISLUKT) { _K = null; return null; }   // niet elke keer weer wachten; de knop kan het nog
    if (bits !== 11) { _K = null; return null; }      // KWP en 29-bit adresseren anders: niets beweren
    _bezig = true;
    // De keuring vraagt met opzet naar niemand; dat is geen slechte verbinding.
    const scan = window._plScanActief;
    window._plScanActief = scan || 'adapterkeur';
    try {
      const doe = () => keur((c, ms) => sendCmd(c, ms));
      const K = (typeof withBus === 'function') ? await withBus('adapterkeur', doe, 8000) : await doe();
      if (!K) { diag('Adapterkeuring: geen afzender te zien, niet gekeurd', 'warn'); return null; }
      if (gen !== (window._btGen || 0)) return null;   // tussendoor opnieuw verbonden
      if (opnieuw !== 'schoon' && oud && oud.v === VERSIE && oud.banden) K.banden = oud.banden;
      if (!K.hersteld) {
        diag('Adapterkeuring: de adapter kwam niet terug in zijn beginstand — opnieuw instellen', 'warn');
        K.filter = '';
        if (typeof initELM327 === 'function') await initELM327({ herstelProtocol: true });
      }
      if (K.adres !== true || K.sh !== 'kort') diag('Adapterkeuring, wie antwoordde:' + K.spoor);
      delete K.spoor;
      _K = K; _gen = gen;
      bewaar(id, K); pasToe(K);
      diag('Adapterkeuring (' + K.ati + (K.stn ? ', STN' : '') + '): ' + samenvatting(K), niveau(K) === 'volledig' ? 'ok' : 'warn');
      try { if (typeof logToSheets === 'function') logToSheets('usage', 'adapterkeur: ' + samenvatting(K)); }
      catch (e) { console.warn('PLAdapterkeur: niet gemeld', e); }
      if (niveau(K) !== 'volledig') { try { if (typeof showToast === 'function') showToast('Adapter gekeurd. ' + NIVEAU_TEKST[niveau(K)]); } catch (e) { console.warn('PLAdapterkeur: toast', e); } }
      return K;
    } catch (e) {
      diag('Adapterkeuring afgebroken: ' + ((e && e.message) || e) + ' — de app werkt zoals hij deed', 'warn');
      if (!(oud && oud.v)) bewaar(id, { tijd: Date.now(), mislukt: ((oud && oud.mislukt) || 0) + 1 });
      return null;
    } finally { _bezig = false; window._plScanActief = scan; }
  }
  function opnieuwMet(bits) { return bijVerbinden(bits, 'schoon'); }
  async function opnieuw() {
    return opnieuwMet((window.PLVerbind && PLVerbind.profiel && PLVerbind.profiel.protocol) ? PLVerbind.profiel.protocol.bits : null);
  }

  // ── Voor de modules die een stuurapparaat aanspreken ─────────────
  /* De commando's voor "alleen dit antwoordadres"; [] = deze adapter kan het niet. */
  function filterCmds(rx) {
    const K = huidig();
    if (!K || K.adres === null) return ['ATCRA' + rx];     // niet gekeurd: zoals het altijd ging
    return K.filter === 'cra' ? ['ATCRA' + rx] : (K.filter === 'cf' ? ['ATCF' + rx, 'ATCM7FF'] : []);
  }
  function shCmd(h) { const K = huidig(); return SH[(K && K.sh) || 'kort'](h); }
  function wisCmds() { const K = huidig(); return K ? K.wis.slice() : ['ATCRA']; }
  function bandenUitslag(goed) {
    const K = huidig();
    if (!K) return;
    const b = K.banden || (K.banden = { goed: 0, mis: 0 }), was = kan(K, 'banden');
    if (goed > 0) { b.goed++; b.mis = 0; } else if (!b.goed) b.mis++;
    bewaar(sleutel(), K);
    if (kan(K, 'banden') !== was) {
      try { if (typeof logToSheets === 'function') logToSheets('usage', 'adapterkeur_banden: ' + (goed > 0 ? 'ja' : 'nee')); }
      catch (e) { console.warn('PLAdapterkeur: banden niet gemeld', e); }
    }
  }
  function zonderAdres() { const K = huidig(); return !!K && K.adres === false; }
  // Een ander stuurapparaat dan de motor antwoordde aantoonbaar op de rondvraag.
  function rondGezien(rx) {
    const K = huidig();
    if (!K || K.rond || /^7E[89A-F]$/.test(rx)) return;
    K.rond = true; bewaar(sleutel(), K);
  }
  // De pollus ontdekte onderweg dat het cijfer niet kan: volgende keer meteen goed.
  function cijferGeleerd(n) {
    const K = huidig();
    if (!K || K.cijferUit.indexOf(n) >= 0) return;
    K.cijferUit.push(n); bewaar(sleutel(), K);
  }

  window.PLAdapterkeur = {
    VERSIE, NIVEAU_TEKST, keur, niveau, lijst, afzenders, leegAdres, samenvatting, bijVerbinden, opnieuw, opnieuwMet, huidig, zonderAdres, rondGezien, shCmd, filterCmds, wisCmds, bandenUitslag, cijferGeleerd,
    kan: (wat) => kan(huidig(), wat), bandenTekst: () => bandenTekst(huidig()),
    _kern: { kan, bandenTekst },
    bezig: () => _bezig
  };
})();
