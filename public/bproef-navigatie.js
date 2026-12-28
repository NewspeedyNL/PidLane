// ══════════════════════════════════════════════════════════════════
// bproef-navigatie.js — onderbalk, startscherm en garagemodus in de echte app
// ──────────────────────────────────────────────────────────────────
// WAAROM DEZE PROEF BESTAAT (29-09-2026)
// test-nav.js toetst de regels los. Wat daar niet in past is de koppeling:
// verschijnt de balk echt pas na het inloggen, licht de goede tab op als een
// ander scherm de app van onderen wegtrekt, sluit Meer als je een andere tab
// kiest, landt een tegel op de goede wizardvraag, en volgt het startscherm
// de schakelaars uit beheer.html. Dat zijn allemaal dingen die in node groen
// staan en in de auto stuk kunnen zijn.
//
// DE TEGENPROEVEN DIE ERIN ZITTEN
//   • Deel 1: vóór het inloggen staat er géén balk — anders ziet een
//     Play-reviewer tabs die nergens heen gaan.
//   • Deel 5: "Alle functies" is weg zodra de garagemodus uitgaat.
//   • Deel 6: een tegel die in beheer aan staat, staat er ook echt.
//   • Deel 9: de automatische check draait één keer per auto per dag.
//
// Draaien vanuit public/:  node bproef-navigatie.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
const rust = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  let app;
  try {
    app = await startApp({ root: path.join(__dirname) });
  } catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  const wacht = async (expr, ms) => {
    for (let i = 0; i < (ms || 8000) / 100; i++) { if (await app.ev(expr)) return true; await rust(100); }
    return false;
  };
  const tab = `[...document.querySelectorAll('.pl-nav-tab.aan')].map(b=>b.dataset.tab).join(',')`;
  const toon = (id) => `(function(){ const e=document.getElementById('${id}'); return !!e && getComputedStyle(e).display!=='none'; })()`;

  try {
    console.log('\n1. Vóór het inloggen: geen balk');
    toets('geen JS-fouten tijdens de boot', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
    toets('PLNav staat er', await app.ev(`typeof PLNav === 'object'`));
    await app.ev(`PLNav.ververs(); 'ok'`);
    toets('de balk staat er niet  <- tegenproef: tabs zonder app erachter', !(await app.ev(`document.body.classList.contains('pl-nav-aan')`)));

    console.log('\n2. Demo gestart: balk, Home licht op, gewone taal bovenin');
    await app.ev(`plDemoZonderLogin(); setTimeout(function(){ startDemoCar(0); }, 700); 'ok'`);
    toets('de balk verschijnt', await wacht(`document.body.classList.contains('pl-nav-aan') && !document.getElementById('welcomeScreen').classList.contains('hidden')`, 15000));
    toets('Home licht op', (await app.ev(tab)) === 'auto', await app.ev(tab));
    toets('de statusregel zegt Demo, niet "Systeem"', (await app.ev(`document.getElementById('sysTxt').textContent`)) === 'Demo');
    // Het statusvenster (26-12-2026): past op een smalle telefoon, vijf regels, en een tik ernaast sluit het.
    const st = await app.ev(`(function(){ document.getElementById('sysChip').click(); const d=document.getElementById('tprDetail'), r=d.getBoundingClientRect();
      const rij=[...d.querySelectorAll('.g-status-r:not([hidden])')]; const uit={ open:getComputedStyle(d).display==='flex', past:r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight, n:rij.length,
        raak:rij.every(x=>x.getBoundingClientRect().height>=44), ic:rij.every(x=>!!x.querySelector('svg')), kop:document.getElementById('sysKop').textContent, breed:rij.filter(x=>x.scrollWidth>x.clientWidth+1).length };
      document.body.click(); uit.dicht=getComputedStyle(d).display==='none'; return uit; })()`);
    toets('het statusvenster: oordeel, vijf regels die passen, en weer dicht', st.open && st.past && st.n === 5 && st.raak && st.ic && st.kop === 'Demo' && !st.breed && st.dicht, JSON.stringify(st));
    toets('de demo zonder login is geen garage', !(await app.ev(`document.body.classList.contains('pl-garage')`)));
    // Het startscherm hertekende zich bij elk beeldje (01-10-2026, #302): de
    // achtergrond had drie oneindige animaties. Nu een vast plaatje; een
    // animatie die toch weer in het startscherm loopt, is hier rood.
    // Dat plaatje is op 25-12-2026 vervangen door een effen grond; de vraag blijft,
    // op Home en bij Alle functies.
    await app.ev(`openDoor('alle'); 'ok'`);
    toets('Alle functies heeft elke regel met een lijnicoon', await app.ev(`(function(){ var k=[].slice.call(document.querySelectorAll('.wm-door-panel .choice-card')); return k.length>20 && k.every(function(e){ return e.querySelector('.choice-icon svg.g-ic').childElementCount>0; }); })()`));
    await app.venster(360, 740);
    const past = await app.ev(`(function(){
      var l=[].slice.call(document.querySelectorAll('.wm-door-panel *')).filter(function(e){ return !e.closest('svg') && e.getClientRects().length; }).map(function(e){ return [e, parseFloat(getComputedStyle(e).fontSize), e.style.fontSize]; });
      l.forEach(function(x){ x[0].style.fontSize=x[1]*1.25+'px'; });
      var uit=[].slice.call(document.querySelectorAll('.wm-door-panel .choice-card')).filter(function(k){ var r=k.getBoundingClientRect(), t=k.querySelector('.choice-title').getBoundingClientRect(); return k.scrollWidth>k.clientWidth || t.right>r.right; }).map(function(k){ return k.id; });
      l.forEach(function(x){ x[0].style.fontSize=x[2]; }); return uit; })()`);
    toets('elke functie past met grote letters', !past.length, past.join(', '));
    await app.venster(412, 915);
    const bewegend = await app.ev(`document.getAnimations().filter(function(a){ var t=a.effect&&a.effect.target; return a.playState==='running' && a.effect.getTiming().iterations===Infinity && t && document.getElementById('welcomeScreen').contains(t); }).map(function(a){ return a.animationName; })`);
    toets('het startscherm heeft geen eindeloos bewegende achtergrond', bewegend.length === 0, bewegend.join(', '));
    await app.ev(`backToDoors(); 'ok'`);
    toets('Admin staat niet in Meer voor de demo', !(await app.ev(toon('admGroupBtn'))));

    console.log('\n3. De tabs gaan waar ze zeggen');
    await app.ev(`PLNav.tab('live'); 'ok'`);
    toets('Live: het startscherm is weg', await app.ev(`document.getElementById('welcomeScreen').classList.contains('hidden')`));
    toets('Live licht op', (await app.ev(tab)) === 'live', await app.ev(tab));
    toets('de live-acties staan in beeld', await app.ev(toon('plLiveActies')));
    // 29-09-2026, gemeld uit het gebruik: de weergavekeuze stond alleen in de
    // garagemodus, en een klant kon vanuit Slim nergens meer heen.
    await app.ev(`PLNav.zetGarage(false); renderGauges(); 'ok'`);
    toets('een klant ziet de weergavekeuze in Live  <- zonder: vast in Slim', await app.ev(toon('pidViewSwitch')));
    const modi = `[...document.querySelectorAll('#pidViewSwitch .pidview-btn')].filter(b=>getComputedStyle(b).display!=='none').map(b=>b.dataset.mode||b.id).join()`;
    toets('een bestuurder kiest tussen Overzicht, Slim en Visueel', (await app.ev(modi)) === 'overzicht,slim,visueel', await app.ev(modi));
    toets('en heeft geen Opnemen, geen Logboek en geen expertregel in Meer', await app.ev(`['plLiveRec','kbLogboek','plExpertOntvang'].every(id=>getComputedStyle(document.getElementById(id)).display==='none')`));
    await app.ev(`window.__basis=PLThuis.basis; PLThuis.basis=()=>'kenner'; PLNav.ververs(); 'ok'`);
    toets('een kenner ziet ook Grafiek, en Opnemen', (await app.ev(modi)) === 'overzicht,slim,visueel,tabGraph' && await app.ev(`getComputedStyle(document.getElementById('plLiveRec')).display!=='none'`), await app.ev(modi));
    toets('Wintercheck en EV-check verdwijnen als ze niet gelden', await app.ev(`(function(){ const c=document.body.classList; c.add('pl-geen-winter','pl-geen-ev'); const u=['wc-seizoen','wc-ev'].every(id=>getComputedStyle(document.getElementById(id)).display==='none'); PLNav.ververs(); return u; })()`));
    await app.ev(`document.querySelector('#pidViewSwitch [data-mode="overzicht"]').click(); 'ok'`);
    toets('en schakelt: Overzicht staat aan', (await app.ev(`pidViewMode`)) === 'overzicht');
    await app.ev(`document.querySelector('#pidViewSwitch [data-mode="slim"]').click(); 'ok'`);
    const rij = await app.ev(`(function(){ const b=[...document.querySelectorAll('#plLiveActies button')].filter(x=>getComputedStyle(x).display!=='none');
      return new Set(b.map(x=>Math.round(x.getBoundingClientRect().top))).size; })()`);
    toets('de live-acties staan op één regel', rij === 1, rij + ' regels');
    // Onder de meter en de tegels (30-09-2026), niet meer tussen de
    // weergavekeuze en de meter.
    const onder = await app.ev(`(function(){ const a=document.getElementById('plLiveActies').getBoundingClientRect(), g=document.getElementById('gGrid').getBoundingClientRect();
      return JSON.stringify({ acties: Math.round(a.top), grid: Math.round(g.bottom) }); })()`);
    toets('de live-acties staan onder de meter en de tegels', JSON.parse(onder).acties >= JSON.parse(onder).grid, onder);
    await app.ev(`PLNav.tab('rapporten'); 'ok'`);
    toets('Rapporten opent het overzicht', await app.ev(toon('reportsOverviewSheet')));
    toets('Rapporten licht op', (await app.ev(tab)) === 'rapporten', await app.ev(tab));
    await app.ev(`PLNav.tab('auto'); 'ok'`);
    toets('Home sluit het overzicht en toont het startscherm',
      !(await app.ev(toon('reportsOverviewSheet'))) && !(await app.ev(`document.getElementById('welcomeScreen').classList.contains('hidden')`)));

    console.log('\n4. Meer opent en gaat weer dicht');
    await app.ev(`document.querySelector('.pl-nav-tab[data-tab="meer"]').click(); 'ok'`);
    toets('Meer staat open', await app.ev(`document.getElementById('kebabMenu').classList.contains('open')`));
    toets('Meer licht op', (await app.ev(tab)) === 'meer', await app.ev(tab));
    // 25-12-2026: ronde knoppen. Smalste telefoon met 25% grotere letters: elk woord past en elke knop heeft zijn icoon.
    await app.venster(360, 740);
    const meer = await app.ev(`(function(){
      var alle=[].slice.call(document.querySelectorAll('#kebabMenu .kebab-item')).filter(function(e){ return !e.closest('#vkToestel'); });
      var was=alle.map(function(e){ return [e, e.style.display]; }); alle.forEach(function(e){ e.style.display=''; }); document.getElementById('admGroup').classList.add('open');
      alle.forEach(function(e){ e.style.fontSize=(14*1.25)+'px'; });
      var breed=alle.filter(function(e){ return e.scrollWidth>e.clientWidth; }).map(function(e){ return e.id||e.textContent; });
      var kaal=alle.filter(function(e){ return !e.querySelector('i > svg.g-ic path, i > svg.g-ic circle'); }).map(function(e){ return e.id||e.textContent; });
      was.forEach(function(w){ w[0].style.display=w[1]; w[0].style.fontSize=''; }); document.getElementById('admGroup').classList.remove('open');
      return { n:alle.length, breed:breed, kaal:kaal }; })()`);
    toets('elke knop in Meer past, ook met grote letters', meer.n > 20 && !meer.breed.length, JSON.stringify(meer));
    const leeg = await app.ev(`(function(){ var g=document.getElementById('plExpertDeel').closest('.kb-groep'), k=[].slice.call(g.querySelectorAll('.kebab-item')), vol=g.offsetHeight; k.forEach(function(e){ e.style.display='none'; }); var weg=g.offsetHeight; k.forEach(function(e){ e.style.display=''; }); return [vol, weg]; })()`);
    toets('een groep zonder knoppen is weg, geen leeg vlak', leeg[0] > 60 && leeg[1] === 0, leeg.join('/'));
    toets('elke knop in Meer heeft een lijnicoon', !meer.kaal.length, meer.kaal.join(', '));
    await app.venster(412, 915);
    await app.ev(`document.querySelector('.pl-nav-tab[data-tab="live"]').click(); 'ok'`);
    toets('een andere tab sluit Meer', !(await app.ev(`document.getElementById('kebabMenu').classList.contains('open')`)));
    toets('en gaat naar Live', (await app.ev(tab)) === 'live', await app.ev(tab));

    // 25-12-2026: de zwevende balk. Alles wat vast onderaan staat rekent met
    // --pl-nav-h; is de balk hoger dan dat, dan ligt er iets onder.
    for (const [b, h] of [[360, 740], [915, 412]]) {
      await app.venster(b, h);
      const m = await app.ev(`(function(){ var s=getComputedStyle(document.body), r=document.getElementById('plNav').getBoundingClientRect(); return { ruimte:parseFloat(s.getPropertyValue('--pl-nav-h')), in:innerHeight-r.top, uit:r.bottom-innerHeight, tik:Math.min.apply(null,[].map.call(document.querySelectorAll('.pl-nav-tab'),function(t){ return Math.min(t.offsetHeight,t.offsetWidth); })) }; })()`);
      toets('de balk past in zijn ruimte en is goed te raken (' + b + '×' + h + ')', m.in <= m.ruimte && m.uit <= 0 && m.tik >= 46, JSON.stringify(m));
    }
    await app.venster(412, 915);

    // 06-11-2026: Expert op afstand staat niet meer op Home (1 % van de tikken),
    // maar in Meer en in het verbindscherm; de ids gingen mee naar Meer.
    console.log('\n4b. Expert op afstand staat in Meer en opent het goede venster');
    const ex = await app.ev(`(function(){
      PLNav.tab('auto');
      const weg=!document.querySelector('#wmDoors #plExpertDeel, #wmDoors .pl-expert') && !!document.querySelector('#kebabMenu #plExpertDeel') && !!document.querySelector('#kebabMenu #plExpertOntvang');
      document.getElementById('plExpertDeel').click();
      const deel=document.getElementById('remShareOv').classList.contains('open');
      PLRemote.closeShare();
      document.getElementById('plExpertOntvang').click();
      const ontv=document.getElementById('remExpertOv').classList.contains('open');
      const ontvDeel=document.getElementById('remShareOv').classList.contains('open');
      document.getElementById('remExpertOv').classList.remove('open');
      return { weg:weg, deel:deel, ontv:ontv, ontvDeel:ontvDeel };
    })()`);
    toets('Expert op afstand staat in Meer en niet meer op Home', ex.weg, JSON.stringify(ex));
    toets('Laat iemand meekijken opent het deelvenster', ex.deel, JSON.stringify(ex));
    toets('Ik ben de expert opent het codeveld, niet het deelvenster', ex.ontv && !ex.ontvDeel, JSON.stringify(ex));

    console.log('\n4c. AI-uitleg in het statusmenu: wat het kost en hoe je tokens aanvraagt (23-10-2026)');
    const aiu = await app.ev(`(function(){
      const echt = window.PLKlant && PLKlant.openMijnTokens, echtK = window.PLKlant && PLKlant.isKlant; let geopend = 0;
      if (window.PLKlant) { PLKlant.isKlant = () => true; PLKlant.openMijnTokens = () => { geopend++; }; }
      document.getElementById('aiChip').click();
      const ov = document.getElementById('plAiUitlegOv'), t = ov ? ov.textContent : '';
      const r = { open: !!ov && ov.style.display === 'flex', koppen: ['Tokens zijn beperkt', 'Tokens aanvragen', 'onvolledige data', 'Disclaimer'].filter(k => t.indexOf(k) < 0),
        geenPrijs: !/€|euro/i.test(t), geenAnoniem: !/anoniem/i.test(t) };
      if (ov) ov.querySelector('#plAiUitlegTokens').click();
      r.dicht = !!ov && ov.style.display === 'none'; r.tokens = geopend;
      if (window.PLKlant) { PLKlant.openMijnTokens = echt; PLKlant.isKlant = echtK; }
      return r;
    })()`);
    toets('tik op AI-uitleg opent het uitlegvenster', aiu.open, JSON.stringify(aiu));
    toets('met tokens, aanvragen, onvolledige data en disclaimer', aiu.koppen.length === 0, JSON.stringify(aiu.koppen));
    toets('zonder prijzen en zonder "anoniem"', aiu.geenPrijs && aiu.geenAnoniem, JSON.stringify(aiu));
    toets('Tokens aanvragen opent voor een klant het tokenscherm', aiu.dicht && aiu.tokens === 1, JSON.stringify(aiu));

    console.log('\n5. Een tegel landt op zijn eigen wizardvraag');
    await app.ev(`PLNav.tab('auto'); document.querySelector('#plThuisTegels [data-snel="storing"]').click(); 'ok'`);
    const vraag = await app.ev(`(document.querySelector('#wizardNieuwOv .wz-vraag')||{}).textContent||''`);
    toets('"Er is iets mis" vraagt meteen wat je merkt', /Wat merk je/.test(vraag), vraag);
    await app.ev(`PLWizard.sluit(); document.querySelector('#plThuisTegels [data-snel="onderweg"]').click(); 'ok'`);
    const rit = await app.ev(`(document.querySelector('#wizardNieuwOv .wz-vraag')||{}).textContent||''`);
    toets('"Rit starten" vraagt of je iets trekt', /Trek je iets/.test(rit), rit);
    await app.ev(`PLWizard.sluit(); 'ok'`);

    console.log('\n6. Garagemodus: Alle functies');
    await app.ev(`PLNav.zetGarage(false); 'ok'`);
    // Sinds 06-11-2026 een blok van PLThuis: de garagemodus begint bij de basis Garage.
    const alles = `(function(){ PLThuis.teken(); const b=document.getElementById('plAllesBtn'); return !!b && !b.closest('[hidden]') && b.getClientRects().length>0; })()`;
    toets('garagemodus uit → geen "Alle functies"  <- tegenproef', !(await app.ev(alles)));
    await app.ev(`PLNav.zetGarage(true); 'ok'`);
    toets('garagemodus aan → "Alle functies" staat er', await app.ev(alles));
    await app.ev(`document.getElementById('plAllesBtn').click(); 'ok'`);
    const panelen = await app.ev(`[...document.querySelectorAll('.wm-door-panel')].filter(p=>getComputedStyle(p).display!=='none').length`);
    toets('alle vijf panelen onder elkaar', panelen === 5, 'zichtbaar: ' + panelen);
    await app.ev(`backToDoors(); PLNav.zetGarage(false); 'ok'`);
    toets('terug: het startscherm weer, de panelen dicht', await app.ev(toon('wmDoors')) &&
      (await app.ev(`[...document.querySelectorAll('.wm-door-panel')].filter(p=>getComputedStyle(p).display!=='none').length`)) === 0);

    console.log('\n7. De tegels volgen de schakelaars uit beheer.html');
    await app.ev(`window.PID_CONFIG = Object.assign({}, window.PID_CONFIG||{}, { door_saving_active:false }); applyConfigToUI(); 'ok'`);
    await app.ev(`PLThuis.teken(); 'ok'`);
    toets('door_saving_active uit → de tegel Rit starten is weg', !(await app.ev(`!!document.querySelector('#plThuisTegels [data-snel="onderweg"]')`)));
    toets('en Kopen of verkopen staat er nog  <- tegenproef', await app.ev(`!!document.querySelector('#plThuisTegels [data-snel="handel"]')`));
    await app.ev(`window.PID_CONFIG.door_saving_active = true; applyConfigToUI(); 'ok'`);

    console.log('\n8. Wat onderaan zweeft, ligt boven de balk');
    const fab = await app.ev(`(function(){ const f=document.getElementById('fabLane'); const n=document.getElementById('plNav');
      if(!f||!n) return null; return { fab: parseFloat(getComputedStyle(f).bottom), nav: n.getBoundingClientRect().height }; })()`);
    toets('#fabLane begint boven de balk', !!fab && fab.fab >= fab.nav, JSON.stringify(fab));

    console.log('\n9. De automatische check na verbinden');
    toets('in de demo niet  <- daar kiest de reviewer zelf', (await app.ev(`PLNav.naVerbinding()`)) === false);
    await app.ev(`demoMode = false; 'ok'`);
    // Sinds 02-10-2026 standaard uit; sinds 27-10-2026 één keer per auto per dag.
    await app.ev(`localStorage.removeItem('pl_check_dag'); vehicleInfo.vin = 'JMZKF6W1A00123456'; 'ok'`);
    toets('standaard uit: een gewone verbinding niet', (await app.ev(`PLNav.naVerbinding()`)) === false);
    await app.ev(`PLNav.wisselAutoCheck(); 'ok'`);
    toets('aangezet: bij hervatten niet', (await app.ev(`PLNav.naVerbinding({hervat:true})`)) === false);
    toets('aangezet: een gewone verbinding wel', (await app.ev(`PLNav.naVerbinding()`)) === true);
    toets('daarna blijft de schakelaar aan', (await app.ev(`PLNav.autoCheck()`)) === true);
    toets('dezelfde auto, dezelfde dag: niet nog eens  <- tegenproef', (await app.ev(`PLNav.naVerbinding({opstart:true})`)) === false);
    toets('een andere auto dezelfde dag: wel', (await app.ev(`vehicleInfo.vin = 'WVWZZZ1KZ6W000001'; PLNav.naVerbinding()`)) === true);
    toets('morgen dezelfde auto weer', (await app.ev(`(function(){ var k=JSON.parse(localStorage.getItem('pl_check_dag')); k['WVWZZZ1KZ6W000001']='2000-01-01'; localStorage.setItem('pl_check_dag', JSON.stringify(k)); return PLNav.naVerbinding(); })()`)) === true);
    toets('het Check-venster opent vanzelf', await wacht(toon('plFcOv'), 3000));
    await app.ev(`PLFoutcodes.sluit(); demoMode = true; 'ok'`);

    toets('de hele rit zonder JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally {
    await app.stop();
  }

  console.log('\n─────────────────────────────────────────');
  if (fouten) { console.log('bproef-navigatie: ' + fouten + ' FOUT\n'); process.exit(1); }
  console.log('bproef-navigatie: goed\n');
  process.exit(0);
})().catch(e => { console.error('bproef-navigatie brak af: ' + e.message); process.exit(1); });
