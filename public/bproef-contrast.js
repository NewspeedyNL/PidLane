// ══════════════════════════════════════════════════════════════════
// bproef-contrast.js — is de tekst werkelijk te lezen? (#141)
// ──────────────────────────────────────────────────────────────────
// WAAROM DEZE PROEF BESTAAT
//
// #141 zegt: "zichtbaarheid teksten, waardes niet in orde", en noemt twee
// richtingen — een light thema, of een groter lettertype. Beide bleken te
// bestaan en geen van beide werkte:
//
//   het lichte thema   volledig uitgewerkt in pidlane.css, en onbereikbaar:
//                      pidlane-theme.js zette `isDark = true` en gooide de
//                      opgeslagen voorkeur weg
//   lettergrootte L    sneed de onderkant van het scherm af (#192, opgelost)
//
// "Niet in orde" is als klacht niet te toetsen. Een contrastverhouding wel.
// Deze proef rekent voor elke zichtbare tekst uit hoe hij zich verhoudt tot
// de kleur waar hij werkelijk op ligt, en houdt 4,5:1 aan — de WCAG-AA-norm
// voor gewone tekst. Dat maakt van een oordeel een getal.
//
// TWEE KEER MAT DEZE PROEF HET VERKEERDE, EN DAT IS DE LES
//
// 1. De eerste versie nam de eerste laag met alpha > 0 als ondergrond.
//    rgba(255,255,255,.04) werd zo "wit", terwijl het een sluier van 4% over
//    een donkere grond is. Dat gaf 22 bevindingen die geen van alle bestonden.
//    De lagen worden nu echt op elkaar gestapeld tot er iets ondoorzichtigs
//    onder zit.
// 2. De tweede versie liep dwars door een `linear-gradient` heen naar de body,
//    want een verloop staat in background-IMAGE en niet in backgroundColor.
//    In het donkere thema kwam dat toevallig goed uit; in het lichte gaf het
//    tien nieuwe fantomen op panelen die juist een donker verloop dragen.
//    Een tekst boven een verloop telt nu als ONMEETBAAR en niet als goed —
//    dat verschil is het halve punt van deze proef.
//
// Beide keren zag de proef er groen en overtuigend uit. Vandaar dat blok 3
// hieronder een echte fout terugzet en controleert dat hij dán rood wordt.
//
// Draaien vanuit public/:  node bproef-contrast.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));

const NORM = 4.5;                     // WCAG AA, gewone tekst
let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
const rust = (ms) => new Promise(function (r) { setTimeout(r, ms); });

const SCHERMEN = [
  { naam: 'Diep zoeken',   open: 'openDeepDiag',      id: 'deepDiagOv' },
  { naam: 'PID-recorder',  open: 'openPidRecorder',   id: 'pidRecOv' },
  { naam: 'Onderhoud',     open: 'openOnderhoud',     id: 'onderhoudDash' },
  { naam: 'EV-check',      open: 'openEVCheck',       id: 'evDash' },
  { naam: 'Lange rit',     open: 'openLangeRit',      id: 'langeRitDash' },
  { naam: 'Klimaat',       open: 'openClimateCheck',  id: 'climateDash' }
];

const METER = `(function(sel, norm){
  function rgba(c){
    const m = c.match(/[\\d.]+/g); if(!m) return null;
    return { r:+m[0], g:+m[1], b:+m[2], a: m.length>3 ? parseFloat(m[3]) : 1 };
  }
  function over(voor, achter){
    const a = voor.a + achter.a*(1-voor.a);
    if (!a) return { r:0, g:0, b:0, a:0 };
    return { a:a,
      r:(voor.r*voor.a + achter.r*achter.a*(1-voor.a))/a,
      g:(voor.g*voor.a + achter.g*achter.a*(1-voor.a))/a,
      b:(voor.b*voor.a + achter.b*achter.a*(1-voor.a))/a };
  }
  function ondergrond(el){
    let n = el, laag = { r:0, g:0, b:0, a:0 };
    while (n && n !== document.documentElement) {
      const st = getComputedStyle(n);
      if (st.backgroundImage && st.backgroundImage !== 'none') return { verloop:true };
      const c = rgba(st.backgroundColor);
      if (c && c.a > 0) { laag = over(laag, c); if (laag.a >= 0.99) break; }
      n = n.parentElement;
    }
    const hs = rgba(getComputedStyle(document.documentElement).backgroundColor);
    return over(laag, (hs && hs.a > 0) ? hs : { r:255, g:255, b:255, a:1 });
  }
  function lum(c){
    const v = ['r','g','b'].map(k=>{ const x=c[k]/255; return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4); });
    return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];
  }
  const root = document.getElementById(sel);
  if (!root) return { fout:'geen #'+sel };
  const slecht = []; let onmeetbaar = 0, gekeken = 0;
  root.querySelectorAll('*').forEach(function(el){
    if (!Array.from(el.childNodes).some(n=>n.nodeType===3 && n.textContent.trim())) return;
    const r = el.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1) return; // 1 px is tekst voor de schermlezer
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.1) return;
    const tc = rgba(cs.color); if (!tc || tc.a === 0) return;
    const bg = ondergrond(el);
    if (bg.verloop) { onmeetbaar++; return; }
    gekeken++;
    const tv = lum(over(tc, bg)), bv = lum(bg);
    const ratio = (Math.max(tv,bv)+0.05)/(Math.min(tv,bv)+0.05);
    if (ratio < norm) slecht.push({ ratio: Math.round(ratio*100)/100, kleur: cs.color,
      tekst: (el.textContent||'').trim().slice(0,30) });
  });
  return { aantal: slecht.length, gekeken: gekeken, onmeetbaar: onmeetbaar, lijst: slecht.slice(0,3) };
})`;

function zeg(m) {
  return m.lijst.map(function (x) { return '"' + x.tekst + '" ' + x.ratio + ':1 (' + x.kleur + ')'; }).join(', ');
}

(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }

  try {
    await app.venster(412, 915);

    console.log('\n1. Het themamechaniek klopt — de weg erheen is dicht (#141)');
    toets('plThemaZet() bestaat', await app.ev(`typeof plThemaZet === 'function'`),
          'de functie blijft staan; alleen de knoppen in het menu zijn weg tot licht af is');
    toets('de app start donker, ook met een opgeslagen lichte voorkeur',
          await app.ev(`(function(){
            try{ localStorage.setItem('ns_theme','licht'); }catch(e){}
            return document.documentElement.classList.contains('dark'); })()`),
          'wie vandaag op Licht klikte zou anders morgen nog naar donkere tekst op donker kijken');
    await app.ev(`plThemaZet('licht'); true`);
    toets('licht zet de dark-class uit',
          await app.ev(`!document.documentElement.classList.contains('dark')`));
    toets('en onthoudt dat', await app.ev(`localStorage.getItem('ns_theme') === 'licht'`));
    await app.ev(`plThemaZet('donker'); true`);
    toets('donker zet hem weer aan',
          await app.ev(`document.documentElement.classList.contains('dark')`));
    toets('het lichte palet is compleet — --bg verschilt per thema',
          await app.ev(`(function(){
            const h=document.documentElement, was=h.className;
            const d=getComputedStyle(h).getPropertyValue('--bg').trim();
            plThemaZet('licht');
            const l=getComputedStyle(h).getPropertyValue('--bg').trim();
            h.className=was; plThemaZet('donker');
            return !!d && !!l && d!==l; })()`),
          'staan beide thema\'s op dezelfde kleur, dan schakelt er niets');

    /* Tegels vullen: zonder data staat het hoofdscherm leeg en meet blok 2 niets.

       GEEN STILLE CATCH MEER — 17-09-2026, #236. Hier stond drie keer
       `try{ ... }catch(e){}` omheen. Mislukte de tabwissel of het vullen van
       `activePIDs`, dan ging de proef gewoon door en mat hij een scherm dat
       niet stond zoals hij dacht. In CI leverde dat een FOUT op in blok 3 die
       over contrast leek te gaan en in werkelijkheid over een onzichtbare
       knop ging; dat kostte een uur uitzoeken. De regel uit CLAUDE.md —
       geen stille catch-blokken — geldt ook voor het gereedschap. */
    /* GEEN OVERGANGEN TIJDENS HET METEN — 22-09-2026, #236.
       `.tab` en `.pidview-btn` hebben `transition: all .15s`. Na een
       themawissel of een ingespoten kleur schuift de kleur dus in 150 ms naar
       zijn eindwaarde, en getComputedStyle geeft onderweg de tussenwaarde.
       Hier stond daarna een vaste rust(200). Op een drukke CI-runner lopen de
       frames niet altijd door, en dan meet de proef de kleur van vóór de
       wissel: in de rode runs de donkere tabbladtekst op de lichte grond
       (basislijn 3) en een ingespoten kleur die nog niet begonnen was (3 → 3).
       Nagebouwd door de overgang op 5 s te zetten: precies die uitslag.
       Deze proef meet de eindtoestand, dus de overgangen gaan uit. `:root *`
       en als laatste in de head, zodat hij wint van `.pidview-btn{transition:…}`. */
    const stil = await app.ev(`(function(){
      const st = document.createElement('style'); st.id = 'plProefGeenOvergang';
      st.textContent = ':root *, :root *::before, :root *::after{ transition:none !important; animation:none !important; }';
      document.head.appendChild(st);
      const t = document.querySelector('#pidViewSwitch .pidview-btn');
      if (!t) return 'de weergaverij staat er niet: #pidViewSwitch .pidview-btn vond niets';
      const d = getComputedStyle(t).transitionDuration;
      return d === '0s' ? true : 'de overgang op .pidview-btn staat nog op ' + d; })()`);
    toets('de overgangen staan uit, dus er wordt een eindtoestand gemeten', stil === true, String(stil));

    const opzet = await app.ev(`(function(){
      const w=document.getElementById('welcomeScreen'); if(w) w.classList.add('hidden');

      if (typeof sw !== 'function') return 'sw() bestaat niet in de app';
      try{ sw('live', null); }catch(e){ return 'sw(live) mislukte: ' + (e.message||e); }
      if (typeof activePIDs === 'undefined') return 'activePIDs bestaat nog niet';
      ['010C','0105','0104','010D','0111','0142'].forEach(function(p,i){
        activePIDs.add(p);
        /* VASTE WAARDEN, GEEN Math.random(). Met willekeur hing het van het
           toeval af of een tegel over een waarschuwingsdrempel viel en dus
           oranje werd -- en dan faalde blok 3 hieronder soms wel en soms niet,
           op iets dat niets met de proef te maken had. Een toets die per run
           een ander antwoord geeft, wordt genegeerd. */
        pidVals[p] = 42 + i*9;
      });
      if (!activePIDs.size) return 'activePIDs bleef leeg na het vullen';
      try{ renderGauges(); }catch(e){ return 'renderGauges mislukte: ' + (e.message||e); }
      return true; })()`);
    toets('de opzet is gelukt', opzet === true, String(opzet));
    await rust(300);
    // .dt: Slim is sinds #439 een eigen dashboard met eigen tegels; .rk: de
    // panelen van de rondgang, waarin Slim sinds 15-10-2026 opent.
    const tegels = await app.ev(`document.querySelectorAll('#gGrid .gc, #gGrid .dt, #gGrid .rk').length`);
    toets('er staan tegels om aan te meten', tegels > 0,
          'zonder tegels meet blok 2 een leeg scherm en staat hij groen om de verkeerde reden');

    /* ALLEEN DONKER, EN DAT IS EEN CORRECTIE OP DEZELFDE DAG.
       Hier stond ['donker','licht'], en beide kwamen groen uit. Op het toestel
       bleek licht toch onleesbaar: koppen donker op donker, want een groot deel
       van de app schildert zijn eigen donkere achtergrond terwijl de tekst wél
       meeschakelt. Die teksten liggen boven een verloop en telde deze proef als
       ONMEETBAAR — en op grond van dat groen is de knop bereikbaar gemaakt.

       Een thema dat niet te bereiken is, hoort hier niet als groen te staan:
       dan leest de volgende lezer het als "licht is getoetst". Licht komt terug
       zodra de panelen hun eigen kleur niet meer opschrijven (#141), en dan met
       een meting die door een verloop heen kijkt. */
    for (const thema of ['donker']) {
      console.log('\n2a. Elke tekst haalt ' + NORM + ':1 — thema ' + thema);
      await app.ev(`plThemaZet('${thema}'); true`);
      await rust(200);

      for (const g of ['m', 's', 'l']) {
        await app.ev(`setUiScale('${g}'); true`);
        await rust(180);
        const m = await app.ev(`${METER}('appGrid', ${NORM})`);
        if (m.fout) { toets('hoofdscherm ' + g.toUpperCase() + ': meetbaar', false, m.fout); continue; }
        toets('hoofdscherm ' + g.toUpperCase() + ' (' + m.gekeken + ' teksten)', m.aantal === 0, zeg(m));
      }
      await app.ev(`setUiScale('m'); true`);

      for (const v of SCHERMEN) {
        if (!await app.ev(`typeof ${v.open} === 'function'`)) { toets(v.naam + ': ' + v.open + '() bestaat', false); continue; }
        await app.ev(`${v.open}(); true`);
        await rust(420);
        const m = await app.ev(`${METER}('${v.id}', ${NORM})`);
        if (m.fout) { toets(v.naam + ': meetbaar', false, m.fout); }
        else toets(v.naam + ' (' + m.gekeken + ' gemeten, ' + m.onmeetbaar + ' boven een verloop)',
                   m.aantal === 0, zeg(m));
        await app.ev(`(function(){ const e=document.getElementById('${v.id}'); if(e) e.style.display='none'; return true; })()`);
      }
    }

    console.log('\n3. Tegenproef — betrapt deze proef een echte fout?');
    /* Zonder dit blok bewijst alles hierboven alleen dat er nullen uit komen.
       De kleur die hier teruggezet wordt is de kleur die #141 opleverde: een
       tekstkleur uit het donkere palet, met de hand opgeschreven, op een
       lichte grond. */
    await app.ev(`plThemaZet('licht'); true`);
    await rust(200);
    /* EERST DE BASISLIJN, EN DAT IS EEN REPARATIE VAN 11-09-2026.

       De tweede helft van dit blok eiste een SCHOON scherm na het weghalen van
       de ingebouwde fout. Dat kan hier niet: dit blok meet in het LICHTE thema,
       en blok 2 hierboven meet licht met opzet niet omdat dat thema nog niet af
       is -- "een groot deel van de app schildert zijn eigen donkere achtergrond".
       De eis was dus strenger dan wat het project zelf waar houdt, en hij viel
       om zodra een tegel toevallig oranje werd.

       Wat dit blok moet bewijzen is niet dat het lichte scherm smetteloos is,
       maar dat DEZE proef een fout ziet komen en weer gaan. Dat is een verschil
       ten opzichte van de stand van vlak ervoor. */
    /* EERST: STAAT DE KNOP WAAR DE FOUT OP KOMT EIGENLIJK OP HET SCHERM?
       (#236, 17-09-2026.) Dit blok zet zijn fout op de Trends-knop (tot 26-09
       was dat de waakronde-knop, die uit deze rij is gehaald). Die
       knop zit in `#pidViewSwitch`, en die rij staat in index.html op
       `display:none`; alleen `renderGauges()` zet hem aan, en alleen zolang
       `activePIDs` gevuld is. De opzet hierboven vult die selectie zelf —
       maar dit blok draait seconden later, en rondt de app-boot in die tijd
       alsnog iets af dat de selectie wist, dan verbergt `renderGauges()` de
       rij weer.

       Wat je dan krijgt is geen lege uitslag maar een misleidende: de
       ingespoten kleur doet niets (het element is onzichtbaar), er blijven
       drie zichtbare teksten over in #appGrid — de tabbladlabels — en die
       vallen in het lichte thema op contrast om. De melding gaat dan over
       contrast terwijl het over zichtbaarheid ging.

       `querySelectorAll` had dit niet gevangen: die vindt een element ook als
       zijn container verborgen is. `offsetParent === null` is wél de vraag
       die hier gesteld moet worden. Zelfde regel als #227: niet gemeten is
       iets anders dan gemeten en niets gevonden. */
    /* Sinds 27-12-2026 staat de weergaverij van Slim op de avondweg, ook in het
       lichte thema; daar is deze kleur gewoon leesbaar. De fout gaat dus op een
       naam in een paneel, dat wél een lichte grond heeft. */
    const knopZichtbaar = await app.ev(`(function(){
      const b = document.querySelector('#appGrid .rond-dia :is(.rk h4, .rm > span)');
      if (!b) return 'er staat geen paneelnaam in de dia van Slim';
      if (b.offsetParent === null) return 'de tekst staat er wel maar is onzichtbaar' +
        ' (#pidViewSwitch display=' + (document.getElementById('pidViewSwitch')||{style:{}}).style.display +
        ', activePIDs=' + (typeof activePIDs !== 'undefined' ? activePIDs.size : '?') + ')';
      return true; })()`);
    toets('de tekst waarop de tegenproef zijn fout zet staat op het scherm',
          knopZichtbaar === true,
          String(knopZichtbaar) + ' — dan meet dit blok iets anders dan het zegt te meten');

    const basis = await app.ev(`${METER}('appGrid', ${NORM})`);
    await app.ev(`(function(){
      const st = document.createElement('style'); st.id = 'plProefSlechtContrast';
      st.textContent = '#appGrid .rond-dia :is(.rk h4, .rm > span){ color:#7f93b8 !important; }';
      document.head.appendChild(st); return true; })()`);
    await rust(200);
    const kapot = await app.ev(`${METER}('appGrid', ${NORM})`);
    toets('een handgeschreven donkere tekstkleur op een lichte grond wordt betrapt',
          !kapot.fout && kapot.aantal > basis.aantal,
          'de meting ziet hem niet — dan zegt blok 2 niets (basis ' + basis.aantal +
          ', met de fout erin ' + JSON.stringify(kapot) + ')');
    await app.ev(`(function(){ const e=document.getElementById('plProefSlechtContrast'); if(e) e.remove(); return true; })()`);

    // En de andere kant: zonder die regel is hij weer schoon. Anders zou blok 3
    // groen kunnen staan om een fout die er sowieso al was.
    await rust(200);
    const heel = await app.ev(`${METER}('appGrid', ${NORM})`);
    toets('en zonder die regel is hij weer op de basislijn',
          !heel.fout && heel.aantal === basis.aantal,
          'basis was ' + basis.aantal + ', nu ' + heel.aantal + ' — ' + zeg(heel));
    await app.ev(`plThemaZet('donker'); true`);

    /* ── 4. Tegenproef op de poort van blok 3 (#236) ──────────────────
       De poort hierboven is er omdat CI twee keer rood stond op een geval
       dat níét over contrast ging. Zonder deze tegenproef zou die poort
       alleen maar groen kúnnen staan — precies de fout die dit hele bestand
       moet vermijden.

       Hier wordt de situatie uit CI nagebouwd: de knoppenrij verdwijnt
       (zoals renderGauges() hem verbergt zodra activePIDs leeg is) en dan
       moet blijken dat (a) de poort dat ziet, en (b) de meting eronder
       zonder die poort inderdaad stilletjes iets anders zou meten. */
    console.log('\n4. Tegenproef — ziet de poort van blok 3 een verborgen knop?');
    const verstopt = await app.ev(`(function(){
      const r = document.getElementById('pidViewSwitch');
      if (!r) return 'pidViewSwitch bestaat niet';
      r.dataset.plWas = r.style.display; r.style.display = 'none';
      const b = document.querySelector('.pidview-btn[data-mode="visueel"]');
      return { erNog: !!b, zichtbaar: !!(b && b.offsetParent !== null) }; })()`);
    toets('de knop staat er dan nog wél in de DOM', verstopt.erNog === true,
          'anders toetst de tegenproef iets anders dan het geval uit CI');
    toets('maar hij is onzichtbaar — en dát is wat de poort meet',
          verstopt.zichtbaar === false, JSON.stringify(verstopt));

    // En de kern: met de rij verborgen verandert de ingespoten fout niets
    // meer aan de telling. Dat is het beeld uit de rode CI-run, hier
    // opzettelijk nagebouwd.
    await app.ev(`plThemaZet('licht'); true`);
    await rust(200);
    const vBasis = await app.ev(`${METER}('appGrid', ${NORM})`);
    await app.ev(`(function(){
      const st = document.createElement('style'); st.id = 'plProefSlechtContrast2';
      st.textContent = '.pidview-btn[data-mode="visueel"]{ color:#7f93b8 !important; }';
      document.head.appendChild(st); return true; })()`);
    await rust(200);
    const vKapot = await app.ev(`${METER}('appGrid', ${NORM})`);
    toets('met de rij verborgen doet de ingespoten fout niets — precies het beeld uit CI',
          !vKapot.fout && vKapot.aantal === vBasis.aantal,
          'basis ' + vBasis.aantal + ', met de fout erin ' + vKapot.aantal +
          ' — als dit verschilt, dan meet blok 3 niet wat #236 beschrijft');

    // Opruimen: stijl weg, rij terug, thema terug.
    await app.ev(`(function(){
      const e=document.getElementById('plProefSlechtContrast2'); if(e) e.remove();
      const r=document.getElementById('pidViewSwitch');
      if (r) { r.style.display = r.dataset.plWas || ''; delete r.dataset.plWas; }
      plThemaZet('donker'); return true; })()`);

  } finally { await app.stop(); }

  console.log(fouten ? '\nbproef-contrast: ' + fouten + ' FOUT' : '\nbproef-contrast: alles goed');
  process.exit(fouten ? 1 : 0);
})();
