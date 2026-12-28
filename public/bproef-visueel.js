// ══════════════════════════════════════════════════════════════════
// bproef-visueel.js — Slim visueel in de draaiende app
// ──────────────────────────────────────────────────────────────────
// WAAROM DEZE PROEF BESTAAT
//
// test-visueel.js rekent de wijzerplaat na op de getallen in G, met een
// geschatte tekstbreedte. Hier staat hij in de echte app, met het echte
// lettertype, en meet getBBox() wat de browser werkelijk tekent. Een eerdere
// poging aan zo'n meter had streepjes buiten de ring en cijfers die scheef
// stonden; dat zie je alleen in een browser, dus hier wordt het gemeten.
//
// En de koppeling, die node niet kan toetsen:
//   • setPidView('visueel') bouwt de meter en zet de rem op de bus aan;
//   • een waarde die via updPID() binnenkomt komt op de meter;
//   • een snelkoppeling in het meldingenvak zet echt iets aan (via PLRun), en
//     daarna staat die functie in het vak in plaats van de snelkoppelingen;
//   • de bevindingenbalk verhuist naar het vak en komt terug in Slim;
//   • terug naar Slim haalt de rem er weer af;
//   • zonder toerental staat er een uitleg met een knop, geen lege meter.
//
// De tegenproef zit erin: schuif één tekst op een andere, en de
// overlapcontrole moet dat zien.
//
// Draaien vanuit public/:  node bproef-visueel.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
const PIDS = ['010C', '010D', '0149', '0104', '0111', '010B', '0110', '0105', '015C', '012F', '0142'];
const WACHT = ms => new Promise(r => setTimeout(r, ms));

// Meet in de pagina: elk tekst- en icoonvak van de meter, in viewBox-eenheden.
// De teksten eerst op hun breedste inhoud, zodat "past net" niet groen staat
// omdat er toevallig een smal getal stond.
const MEET = `(function(){
  const zet = { 'vis-snel':'999', 'visv-links':'118°', 'visv-rechts':'100%',
                'visv-midden':'9999+', 'vise-midden':'l/100 km', 'vis-gear':'10' };
  Object.keys(zet).forEach(function(id){ const e=document.getElementById(id); if(e) e.textContent=zet[id]; });
  // Versnelling en embleem delen één plek en staan nooit samen: meet de
  // versnelling op zijn breedste ("10"), met het embleem weg zoals gearBij() doet.
  const lg=document.getElementById('visg-logo'); if(lg) lg.style.display='none';
  const svg = document.querySelector('.vis-meter');
  if (!svg) return { fout: 'geen .vis-meter in het rooster' };
  const G = PLVisueel.G, uit = [];
  svg.querySelectorAll('text, svg.vis-icoon, svg.vis-logo').forEach(function(e){
    if (e.closest('.afwezig') || e.closest('[style*="display: none"], [style*="display:none"]')) return;
    let b;
    if (e.tagName.toLowerCase() === 'svg') b = { x:+e.getAttribute('x'), y:+e.getAttribute('y'), width:+e.getAttribute('width'), height:+e.getAttribute('height') };
    else {
      // De inkt, niet het regelvak: dat is bij DM Sans hoger dan de cijfers en
      // gaf een botsing die niemand ziet (26-12-2026, met de echte letters).
      const k = e.getBBox(), s = getComputedStyle(e), c = document.createElement('canvas').getContext('2d');
      c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
      const t = c.measureText(e.textContent), basis = k.y + k.height * t.fontBoundingBoxAscent / (t.fontBoundingBoxAscent + t.fontBoundingBoxDescent);
      b = { x:k.x, width:k.width, y:basis - t.actualBoundingBoxAscent, height:t.actualBoundingBoxAscent + t.actualBoundingBoxDescent };
    }
    if (!b.width) return;
    uit.push({ naam: e.id || (e.classList.contains('vis-logo') ? 'embleem' : e.textContent), x0:b.x, y0:b.y, x1:b.x+b.width, y1:b.y+b.height });
  });
  return { vakken: uit, C: G.C, R: G.R_RING,
           streepjes: svg.querySelectorAll('.vis-streep').length };
})()`;

function beoordeel(m) {
  const botsing = [], buiten = [];
  const v = m.vakken;
  for (let i = 0; i < v.length; i++) {
    const a = v[i];
    [[a.x0, a.y0], [a.x1, a.y0], [a.x0, a.y1], [a.x1, a.y1]].forEach(function (p) {
      if (Math.hypot(p[0] - m.C, p[1] - m.C) > m.R - 2) buiten.push(a.naam);
    });
    for (let j = i + 1; j < v.length; j++) {
      const b = v[j];
      if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) botsing.push(a.naam + ' × ' + b.naam);
    }
  }
  return { botsing: botsing, buiten: Array.from(new Set(buiten)) };
}

(async () => {
  let app;
  try {
    app = await startApp({ root: __dirname });
  } catch (e) {
    if (e.message === 'GEEN_CHROMIUM') {
      console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]);
      process.exit(0);
    }
    throw e;
  }

  try {
    console.log('\n1. De meter staat er');
    await app.venster(412, 915);
    await app.ev(`startDemoCar(0); true`);
    await new Promise(r => setTimeout(r, 1500));
    await app.ev(`(function(){ ${JSON.stringify(PIDS)}.forEach(function(p){ activePIDs.add(p); }); setPidView('visueel'); return true; })()`);
    await new Promise(r => setTimeout(r, 2500));
    // Bulk-recorder en waakronde zijn vakgereedschap sinds 26-12-2026; de niveaus zelf toetst test-visueel.js.
    await app.ev(`PLNav.zetGarage(true); PLNav.ververs(); PLVisueel.tik(); 'ok'`);
    await new Promise(r => setTimeout(r, 1200));
    const staat = await app.ev(`(function(){ const s=PLVisueel.staat(); return { modus: pidViewMode,
      meter: !!document.querySelector('#gGrid .vis-meter'), aan: s.aan,
      plekken: s.ind && s.ind.plekken,
      links: document.getElementById('visv-links').textContent, rechts: document.getElementById('visv-rechts').textContent,
      vak: !!document.getElementById('visp-vak'), bogen: document.querySelectorAll('#gGrid .vis-boog').length,
      snel: document.querySelectorAll('#visMeld .vis-snelk button').length,
      snelTekst: document.getElementById('visMeld').textContent,
      knoppen: document.querySelectorAll('.vis-trekknop, .vis-trekerbij').length,
      balkjes: document.querySelectorAll('#gGrid .vis-balk, #gGrid .vis-rij').length,
      accuLamp: (document.getElementById('vis-lamp-accu')||{}).textContent || '', accuKlasse: (document.getElementById('vis-lamp-accu')||{}).className || '',
      knop: (function(){
        const was=document.body.classList.contains('pl-garage'); document.body.classList.add('pl-garage');
        const d=function(){ return { rec:getComputedStyle(document.getElementById('plLiveRec')).display, waak:getComputedStyle(document.getElementById('plLiveWaak')).display }; };
        const uit={ visueel:d() }; setPidView('slim'); uit.slim=d(); setPidView('visueel');
        if(!was) document.body.classList.remove('pl-garage');
        return uit; })() }; })()`);
    toets('setPidView("visueel") bouwt de meter', staat.modus === 'visueel' && staat.meter, JSON.stringify(staat));
    toets('de rem staat aan zolang de weergave open is', staat.aan === true);
    toets('koelwater op de boog links, brandstof op de boog rechts (08-10-2026)', staat.plekken && staat.plekken.links === '0105' &&
      staat.plekken.rechts === '012F', JSON.stringify(staat.plekken));
    toets('twee bogen onderin en het vak linksonder, geen balkjes meer', staat.bogen === 2 && staat.vak && staat.balkjes === 0,
      JSON.stringify({ bogen: staat.bogen, vak: staat.vak, balkjes: staat.balkjes }));
    toets('de accuspanning staat rechtsboven als lampje, met V erachter', /Accu/.test(staat.accuLamp) && /\d,\d V/.test(staat.accuLamp) && !/leeg/.test(staat.accuKlasse),
      JSON.stringify({ t: staat.accuLamp, k: staat.accuKlasse }));
    toets('Opnemen en Bewaken staan niet onder Slim visueel, ook niet in de garagemodus (#371)',
      staat.knop.visueel.rec === 'none' && staat.knop.visueel.waak === 'none', JSON.stringify(staat.knop));
    toets('…en in Slim staan ze er allebei (de PID-recorder blijft een eigen functie)',
      staat.knop.slim.rec !== 'none' && staat.knop.slim.waak !== 'none', JSON.stringify(staat.knop));
    toets('de bogen tonen een getal, geen streepje', /^\d+°$/.test(staat.links) && /^\d+%$/.test(staat.rechts), staat.links + ' / ' + staat.rechts);
    toets('niets actief: snelkoppelingen in het meldingenvak', staat.snel >= 2, 'knoppen: ' + staat.snel);
    toets('geen snelkoppeling, knop of tekst voor de caravanrit of trekmodus (27-09)',
      !/Caravan|trekmodus/i.test(staat.snelTekst) && staat.knoppen === 0, JSON.stringify({ t: staat.snelTekst, k: staat.knoppen }));

    console.log('\n2. Gemeten in de browser: alles binnen de ring, niets over elkaar');
    const m = await app.ev(MEET);
    if (m.fout) { toets('de meter is te meten', false, m.fout); throw new Error(m.fout); }
    toets('17 streepjes', m.streepjes === 17, 'gevonden: ' + m.streepjes);
    toets('er is iets gemeten (' + m.vakken.length + ' vakken)', m.vakken.length >= 15, 'te weinig vakken — dan meet de rest niets');
    const b = beoordeel(m);
    toets('alles binnen de ring', b.buiten.length === 0, b.buiten.join(', '));
    toets('geen tekst of icoon raakt een ander', b.botsing.length === 0, b.botsing.join(', '));

    console.log('\n3. Tegenproef — ziet de controle een echte overlap?');
    const tegen = await app.ev(`(function(){
      const s=document.getElementById('vis-snel'); const oud=s.getAttribute('y');
      s.setAttribute('y', String(PLVisueel.G.Y_KMH));
      const m=${MEET}; s.setAttribute('y', oud); return m; })()`);
    toets('de snelheid op km/h geschoven wordt als botsing gezien',
      beoordeel(tegen).botsing.some(x => /vis-snel/.test(x)), 'de overlapcontrole bleef stil');

    console.log('\n3b. Trekmodus: caravan of beladen');
    const trek = await app.ev(`(async function(){
      ['0104','010F'].forEach(function(p){ activePIDs.delete(p); });
      if (situatieActief().some(function(x){ return x.id === 'beladen'; })) toggleSituatie('beladen');
      toggleSituatie('beladen');
      await new Promise(function(r){ setTimeout(r, 1500); });
      const t = document.getElementById('visTrek');
      const aan = { tegels: t ? t.querySelectorAll('.vtp-helling, .vtp-schakel, .vtp-last, .vtp-temp').length : 0, tekst: (t||{}).textContent || '',
                    rad: !!(t && t.querySelector('.vtp-rad')), weg: !!(t && t.querySelector('.vtp-weg')),
                    breed: t ? Math.round(t.getBoundingClientRect().width) : 0, scroll: document.documentElement.scrollWidth - innerWidth,
                    gebruik: PLVisueel.staat().gebruik, actief: ['0104','010F'].filter(function(p){ return activePIDs.has(p); }) };
      toggleSituatie('beladen'); await new Promise(function(r){ setTimeout(r, 1500); });
      const uit = { strook: !!document.getElementById('visTrek'), knop: !!document.querySelector('.vis-trekknop') };
      return { aan: aan, uit: uit };
    })()`);
    toets('rijsituatie beladen: het trekpaneel verschijnt vanzelf: helling, schakelen, belasting en temperaturen', trek.aan.tegels >= 5 && trek.aan.rad && trek.aan.weg, JSON.stringify(trek.aan));
    toets('het paneel past op het scherm (geen zijwaarts scrollen)', trek.aan.breed > 200 && trek.aan.scroll <= 0, JSON.stringify({ b: trek.aan.breed, s: trek.aan.scroll }));
    toets('en zet de sensoren van de strook zelf aan (belasting, inlaatlucht)', trek.aan.actief.length === 2, JSON.stringify(trek.aan.actief));
    toets('koelwater, olie en belasting staan erop', /Koelwater/.test(trek.aan.tekst) && /Motorolie/.test(trek.aan.tekst) && /belasting/i.test(trek.aan.tekst), trek.aan.tekst);
    toets('de belasting (0104) wordt dan niet geremd', trek.aan.gebruik.indexOf('0104') >= 0, JSON.stringify(trek.aan.gebruik));
    toets('rijsituatie weer uit: de strook is weg, en er staat geen knop voor in de plaats', !trek.uit.strook && !trek.uit.knop, JSON.stringify(trek.uit));

    console.log('\n3c. Versnelling in het midden, de bogen, sensoren zelf aan (27-09)');
    const mid = await app.ev(`(async function(){
      const logo = function(){ const g=document.getElementById('visg-logo'); return !!g && g.style.display !== 'none'; };
      const gear = function(){ return document.getElementById('vis-gear').textContent; };
      // De meter vraagt toonbaar(), niet waarde() (30-09-2026): een cijfer dat
      // nog niet zeker is, geeft het embleem.
      const echt = PLGear.toonbaar, echtW = PLGear.waarde, uitW = PLGear.uit; const uit = {};
      PLGear.uit = false;
      PLGear.toonbaar = function(){ return null; }; PLVisueel.tik(); uit.onbekend = { logo: logo(), gear: gear() };
      PLGear.uit = true; PLVisueel.tik(); uit.indUit = { logo: logo(), gear: gear() }; PLGear.uit = false;
      PLGear.toonbaar = function(){ return 3; };    PLVisueel.tik(); uit.drie = { logo: logo(), gear: gear() };
      PLGear.toonbaar = function(){ return -1; };   PLVisueel.tik(); uit.achteruit = gear();
      PLGear.toonbaar = function(){ return 0; };    PLVisueel.tik(); uit.neutraal = gear();
      PLGear.waarde = function(){ return 4; }; PLGear.toonbaar = function(){ return null; }; PLVisueel.tik();
      uit.onzeker = { logo: logo(), gear: gear() };
      PLGear.toonbaar = echt; PLGear.waarde = echtW; PLGear.uit = uitW;
      // De topbalk: in Slim visueel geen tweede versnelling (28-09-2026).
      const toonWas = PLGear.toon, uitWas = PLGear.uit;
      PLGear.uit = false; PLGear.toon = 3; PLGear._render();
      const pg = document.getElementById('plGear');
      uit.topbalk = { visueel: getComputedStyle(pg).display, logo: getComputedStyle(document.querySelector('.topbar .logo')).display };
      document.body.classList.remove('pl-visueel');
      uit.topbalk.slim = getComputedStyle(pg).display;
      document.body.classList.add('pl-visueel');
      PLGear.toon = toonWas; PLGear.uit = uitWas; PLGear._render();
      const h = function(id){ return +String(document.getElementById(id).getAttribute('stroke-dasharray')).split(' ')[0]; };
      PLVisueel.bij('0105', 130); uit.koelVol = h('viss-links');
      PLVisueel.bij('0105', 40);  uit.koelLeeg = h('viss-links');
      // De tank gaat door PLToon (07-10-2026), gedempt over de laatste drie
      // metingen. Daarom een vaste historie, en niet wat de demo al mat.
      var nu = Date.now();
      pidHist['012F'] = [50, 50, 50].map(function(v, i){ return { t: nu - (3 - i) * 60000, v: v }; });
      PLVisueel.bij('012F', 50);  uit.tankHalf = h('viss-rechts');
      uit.H = 100;
      activePIDs.delete('0105'); manualPIDs.delete('0105'); setPidView('slim'); setPidView('visueel');
      await new Promise(function(r){ setTimeout(r, 500); });
      uit.koelWeer = activePIDs.has('0105'); uit.handmatig = manualPIDs.has('0105');
      return uit;
    })()`);
    toets('zonder bekende versnelling blijft het midden leeg (indicator aan)', !mid.onbekend.logo && mid.onbekend.gear === '', JSON.stringify(mid.onbekend));
    toets('met de indicator uit staat het embleem er', mid.indUit.logo && mid.indUit.gear === '', JSON.stringify(mid.indUit));
    toets('met een versnelling staat die in het midden, het embleem is weg', !mid.drie.logo && mid.drie.gear === '3', JSON.stringify(mid.drie));
    toets('een versnelling die nog niet zeker is: leeg, geen cijfer', !mid.onzeker.logo && mid.onzeker.gear === '', JSON.stringify(mid.onzeker));
    toets('in Slim visueel staat de versnelling niet ook nog in de topbalk (daarbuiten wel)',
      mid.topbalk.visueel === 'none' && mid.topbalk.slim !== 'none', JSON.stringify(mid.topbalk));
    toets('achteruit is R en neutraal N (niet "-1" en "0")', mid.achteruit === 'R' && mid.neutraal === 'N', JSON.stringify(mid));
    toets('de koelwaterboog: 130 °C vol, 40 °C leeg', mid.koelVol === mid.H && mid.koelLeeg === 0, JSON.stringify(mid));
    toets('de brandstofboog: 50% is half', Math.abs(mid.tankHalf - mid.H / 2) < 0.05, JSON.stringify(mid));
    toets('Slim visueel openen zet een uitgezette sensor van de meter weer aan, niet als handmatige keuze', mid.koelWeer && !mid.handmatig, JSON.stringify(mid));
    const alarm = await app.ev(`(function(){
      PLVisueel._nieuweSessie();
      let trilde = 0; const echt = navigator.vibrate; try { navigator.vibrate = function(){ trilde++; return true; }; } catch (e) {}
      const nu = Date.now();
      const a = PLVisueel.koelAlarm(101, 2.5, nu), b = PLVisueel.koelAlarm(103, 3, nu + 60000), c = PLVisueel.koelAlarm(104, 3, nu + PLVisueel.ALARM_MS + 1);
      try { navigator.vibrate = echt; } catch (e) {}
      return { a: a, b: b, c: c, n: PLVisueel.sessie().alarmen, trilde: trilde, fouten: 0 };
    })()`);
    toets('waarschuwing: de eerste klinkt en trilt', alarm.a === true && alarm.trilde >= 1, JSON.stringify(alarm));
    toets('binnen drie minuten niet nog eens (geen piepconcert op een lange klim)', alarm.b === false, JSON.stringify(alarm));
    toets('daarna weer wel, en de sessie telt ze', alarm.c === true && alarm.n === 2, JSON.stringify(alarm));

    console.log('\n4. De getallen sturen, en komen niet buiten de schaal');
    const naald = await app.ev(`(function(){
      function hoek(){ const t=document.getElementById('vis-naald').style.transform; const m=/rotate\\((-?[\\d.]+)deg\\)/.exec(t); return m?+m[1]:null; }
      PLVisueel.bij('010C', 99999); const hoog=hoek();
      PLVisueel.bij('010C', -500); const laag=hoek();
      PLVisueel.bij('010C', 4000); const mid=hoek();
      return { hoog:hoog, laag:laag, mid:mid, G:[PLVisueel.G.A0, PLVisueel.G.A1] };
    })()`);
    toets('99999 rpm: de naald stopt op het laatste streepje', naald.hoog === naald.G[1], JSON.stringify(naald));
    toets('−500 rpm: de naald stopt op het eerste streepje', naald.laag === naald.G[0], JSON.stringify(naald));
    toets('4000 rpm: recht omhoog', Math.abs(naald.mid) < 0.01, JSON.stringify(naald));
    const snel = await app.ev(`(function(){ updPID('010D', 123); return document.getElementById('vis-snel').textContent; })()`);
    toets('een snelheid via updPID() komt op de meter', snel === '123', 'kreeg "' + snel + '"');

    console.log('\n5. Het meldingenvak');
    const meld = await app.ev(`(function(){
      const voor=Array.from(document.querySelectorAll('#visMeld .vis-snelk button')).map(b=>b.textContent);
      PLVisueel.schakel('monitor');
      const aan=PLRun.staat().monitor.aan;
      const tekst=document.getElementById('visMeld').textContent;
      const knoppen=Array.from(document.querySelectorAll('#visMeld .vis-snelk button')).map(b=>b.textContent);
      // Dubbel in beeld (schermafdruk 25-09): de zwevende pil van de
      // rit-monitor hoort weg zolang de rail hem draagt, en terug in Slim.
      // In demo komt de monitor niet verder dan "wacht op verbinding", en dan
      // komt er nooit een pil: zonder deze vlag bewijst de proef niets.
      // Sinds 20-11-2026 neemt de rit-pil (#ritPil) die plek in Slim over:
      // één regel met de stand, tik = terug naar Slim visueel.
      const wasActief=PLMon.active; PLMon.active=true;
      // In rust geen pil (#811), dus hier met één melding.
      const wasOrder=PLMon._order; PLMon._order=[];
      const zicht=function(id){ const e=document.getElementById(id); return !!e && getComputedStyle(e).display!=='none'; };
      try{ _ritPilTick(); }catch(e){}
      const chip=!!document.querySelector('#visMeld .vis-rail .vis-chip[data-id="monitor"]');
      const pilWeg=!zicht('ritPil');
      setPidView('slim'); try{ _ritPilTick(); }catch(e){}
      const pilRust=zicht('ritPil');
      PLMon._order=['PROEF']; try{ _ritPilTick(); }catch(e){}
      const pilTerug=zicht('ritPil');
      const pilTekst=(document.getElementById('ritPil')||{}).textContent||'';
      try{ ritPilOpen(); }catch(e){}
      const pilTik=pidViewMode==='visueel' && !zicht('ritPil');
      setPidView('slim'); try{ _ritPilTick(); }catch(e){}
      PLMon.active=wasActief; PLMon._order=wasOrder; try{ _ritPilTick(); }catch(e){}
      setPidView('visueel');
      PLVisueel.schakel('monitor');
      return { admin:isAdmin(), voor:voor, aan:aan, tekst:tekst, knoppen:knoppen, uit:!PLRun.staat().monitor.aan,
               chip:chip, pilWeg:pilWeg, pilRust:pilRust, pilTerug:pilTerug, pilTekst:pilTekst, pilTik:pilTik };
    })()`);
    toets('de bulk-recorder staat als snelkoppeling, ook zonder beheer (#478)',
      meld.voor.some(k => /Alles opnemen/.test(k)), 'admin ' + meld.admin + ': ' + meld.voor.join(', '));
    toets('de snelkoppeling zet de rit-monitor echt aan (via PLRun)', meld.aan === true, JSON.stringify(meld));
    toets('daarna staat de rit-monitor in het vak', /Let op/.test(meld.tekst), meld.tekst);
    // Twee tegelijk (15-10-2026): de recorder kan er nog bij, een tweede monitor niet.
    toets('geen snelkoppeling meer naar caravanrit of rit-monitor, de bulk-recorder kan er nog bij',
      !meld.knoppen.some(k => /Caravanrit|Let op/.test(k)) && meld.knoppen.some(k => /Alles opnemen/.test(k)), meld.knoppen.join(', '));
    toets('de waakronde kan er nog bij', meld.knoppen.some(k => /Waakronde/.test(k)), meld.knoppen.join(', '));
    toets('nog een keer tikken zet hem weer uit', meld.uit === true);
    toets('de rit-monitor staat als chip op de rail', meld.chip, JSON.stringify(meld));
    toets('…en zijn zwevende pil is weg zolang Slim visueel open is', meld.pilWeg, JSON.stringify(meld));
    toets('…en in Slim komt de rit-pil pas bij een melding (#811)', !meld.pilRust && meld.pilTerug && /Let op · 1 melding/.test(meld.pilTekst), JSON.stringify(meld));
    toets('…en een tik op de rit-pil opent Slim visueel', meld.pilTik, JSON.stringify(meld));
    const dubbel = await app.ev(`(function(){
      const w=document.getElementById('wkStrook'), a=document.getElementById('aandrijfBalk');
      const weg=function(e){ return !e || getComputedStyle(e).display==='none'; };
      if(window.PLAandrijfbalk && window.PLAandrijving) PLAandrijfbalk.ververs(PLAandrijving.laatste() || { toestand:'DRAAIT_STIL', label:'Stationair', zekerheid:'hoog' });
      PLVisueel.tik();
      const lamp=document.getElementById('vis-lamp-motor');
      return { balkWeg: weg(a), strookWeg: weg(w), lamp: lamp ? lamp.className : null,
               lampTekst: lamp ? lamp.textContent : '', toestand: (PLAandrijving.laatste()||{}).toestand };
    })()`);
    toets('de aandrijfbalk staat niet óók nog boven de meter', dubbel.balkWeg, JSON.stringify(dubbel));
    toets('de waakstrook staat niet óók nog boven de meter', dubbel.strookWeg, JSON.stringify(dubbel));
    toets('het motorlampje brandt met de toestand van PLAandrijving',
      !dubbel.toestand || dubbel.toestand === 'ONBEKEND' || (dubbel.lamp && !/leeg/.test(dubbel.lamp) && /Motor|Start/.test(dubbel.lampTekst)),
      JSON.stringify(dubbel));
    const bev = await app.ev(`(function(){
      bevindingenZet(true);
      _bevHits=[{id:'proef', naam:'Proefbevinding', uitleg:'alleen voor bproef-visueel', ernst:2, rang:0}];
      _bevToonBij(); PLVisueel.tik();
      const balk=document.getElementById('corrBanner');
      const pop=document.getElementById('visPop');
      const r={ balkWeg: !balk || balk.style.display==='none', geenKaart: !document.querySelector('#visMeld .vis-meld'),
                chip: !!document.querySelector('#visMeld .vis-chip[data-id="bev"]'),
                pop: !!pop && pop.classList.contains('aan') && /Proefbevinding/.test(pop.textContent) };
      PLVisueel.popWeg();
      setPidView('slim');
      const b2=document.getElementById('corrBanner');
      r.balkTerug = !!b2 && b2.style.display!=='none';
      // Opruimen zonder naklank: de proefbevinding hoort niet 5 s na te blijven staan.
      _bevHits=[]; Object.keys(_bevSinds).forEach(function(k){ delete _bevSinds[k]; }); _bevToonBij(); setPidView('visueel');
      return r;
    })()`);
    toets('19-11: een nieuwe bevinding komt als pop-upbalk bovenin, niet als kaart in het vak', bev.pop && bev.geenKaart, JSON.stringify(bev));
    toets('…en blijft daarna als chip op de rail', bev.chip, JSON.stringify(bev));
    toets('…en niet óók nog in de balk bovenaan (verhuisd, niet verdubbeld)', bev.balkWeg, JSON.stringify(bev));
    toets('terug in Slim staat de balk er weer', bev.balkTerug, JSON.stringify(bev));

    console.log('\n5b. De rit-monitor onder de meter (19-11-2026)');
    const rm = await app.ev(`(async function(){
      const was = !!(PLRun.staat().monitor||{}).aan;
      if (!was) PLRun.schakel('monitor');
      await new Promise(function(r){ setTimeout(r, 1300); });
      const v = document.querySelector('#visRitMon .vrm');
      const r = { paneel: !!v, seg: v ? v.querySelectorAll('.vrm-seg').length : 0, tests: (PLWatch.tests||[]).length,
                  chipWeg: (function(){ const c=document.querySelector('.vis-chip[data-id="monitor"]'); return !c || getComputedStyle(c).display==='none'; })(),
                  tekst: v ? v.textContent : '' };
      // Tik op de ring: het venster met de waarschuwingen (19-11-2026, vervangt pane-monitor)
      // Vers opzoeken: de ring wordt elke seconde opnieuw getekend als zijn tekst verandert,
      // en een tik op een losgekoppeld element doet niets (zo ging het op een volle runner).
      const ringNu = document.querySelector('#visRitMon .vrm'); if (ringNu) ringNu.click();
      const mv = document.getElementById('monVenster');
      // Het venster schuift omhoog (0,25 s); op een volle runner duurt dat langer. Wacht tot het stilstaat.
      for (let i = 0; i < 40; i++) {
        const sh = mv && mv.querySelector('.mv-sheet');
        if (sh && (!sh.getAnimations || !sh.getAnimations().length)) break;
        await new Promise(function(r){ setTimeout(r, 50); });
      }
      const vr = mv ? mv.querySelector('.mv-sheet').getBoundingClientRect() : null;
      r.v = { open: !!mv && mv.classList.contains('open'), ring: !!(mv && mv.querySelector('#monRing .vrm')), lijst: !!(mv && mv.querySelector('#monWarnLijst')),
              b: vr ? Math.round(vr.width) : 0, onder: vr ? Math.round(vr.bottom) : 0, h: innerHeight, body: !!mv && mv.parentElement === document.body };
      r.venster = r.v.open && r.v.ring && r.v.lijst && r.v.b > 200 && r.v.onder <= r.v.h + 1 && r.v.body;
      r.oudScherm = !!document.getElementById('pane-monitor');
      const x = mv && mv.querySelector('.mv-x'); if (x) x.click();
      r.dicht = !!mv && !mv.classList.contains('open');
      if (!was) PLRun.schakel('monitor');
      await new Promise(function(r){ setTimeout(r, 1300); });
      r.weg = !document.querySelector('#visRitMon .vrm');
      return r;
    })()`);
    toets('rit-monitor aan: een ring met één segment per controle', rm.paneel && rm.seg === rm.tests && rm.tests > 0, JSON.stringify(rm));
    toets('…met wat de ECU zegt', /ECU|motorlampje|foutcode/.test(rm.tekst), rm.tekst);
    toets('…en niet óók nog als chip op de rail', rm.chipWeg, JSON.stringify(rm));
    toets('rit-monitor uit: het paneel is weg', rm.weg, JSON.stringify(rm));
    toets('tik op de ring: het venster met de ring en de waarschuwingen, in beeld', rm.venster, JSON.stringify(rm));
    toets('het oude rit-monitorscherm bestaat niet meer', !rm.oudScherm, JSON.stringify(rm));
    toets('het ✕ sluit het venster', rm.dicht, JSON.stringify(rm));
    await WACHT(300);

    console.log('\n6. De rem op de bus');
    const rem = await app.ev(`(function(){
      const open={ belasting:pidPollInterval('0104'), klep:pidPollInterval('0111'), rpm:pidPollInterval('010C'), pedaal:pidPollInterval('0149') };
      setPidView('slim');
      const dicht={ belasting:pidPollInterval('0104'), klep:pidPollInterval('0111'), rpm:pidPollInterval('010C'), aan:PLVisueel.staat().aan };
      setPidView('visueel');
      return { open:open, dicht:dicht, rem:PLVisueel.REM_MS };
    })()`);
    // Sinds 08-10-2026 staat het pedaal niet meer vanzelf op de meter: geremd
    // zoals de gasklep. Het toerental op de naald blijft vlot.
    toets('open: gasklep en pedaal geremd (niet op de meter), het toerental niet',
      rem.open.klep >= rem.rem && rem.open.pedaal >= rem.rem && rem.open.rpm < rem.rem, JSON.stringify(rem));
    toets('open: de motorbelasting staat bij het motorlampje en wordt niet geremd', rem.open.belasting < rem.rem, JSON.stringify(rem));
    toets('open: toerental ongemoeid', rem.open.rpm < rem.rem, JSON.stringify(rem));
    toets('terug naar Slim: de rem is eraf', rem.dicht.aan === false && rem.dicht.klep < rem.rem, JSON.stringify(rem));

    console.log('\n6b. Schakeladvies op de meter (14-11-2026)');
    const sch = await app.ev(`(function(){
      const g=document.getElementById('vis-leds'), r={ leds:g ? g.children.length : 0, zichtbaar:!!g && getComputedStyle(g).display!=='none' };
      const lb=g && g.getBoundingClientRect(), mb=document.querySelector('#gGrid .vis-meter').getBoundingClientRect();
      r.binnen=!!lb && lb.width>0 && lb.left>=mb.left && lb.right<=mb.right && lb.top>=mb.top;
      const tik=document.getElementById('vis-gear-tik');
      r.tikbaar=!!tik && getComputedStyle(tik).pointerEvents!=='none';
      tik.dispatchEvent(new MouseEvent('click', { bubbles:true }));
      r.uit=getComputedStyle(g).display==='none' && document.getElementById('kbSchakelAdvies').getAttribute('aria-checked')==='false';
      r.kiesOpen=!!document.getElementById('plVisKies') && getComputedStyle(document.getElementById('plVisKies')).display!=='none';
      PLVisueel.wisselSchakel(true);
      r.aan=getComputedStyle(g).display!=='none' && document.getElementById('kbSchakelAdvies').getAttribute('aria-checked')==='true';
      return r;
    })()`);
    toets('tien schakellampjes in beeld, binnen de meter', sch.leds === 10 && sch.zichtbaar && sch.binnen, JSON.stringify(sch));
    toets('tik op de versnelling zet ze uit, en de menuschakelaar volgt', sch.tikbaar && sch.uit, JSON.stringify(sch));
    toets('…zonder dat de plekkeuze opengaat', !sch.kiesOpen, JSON.stringify(sch));
    toets('en weer aan', sch.aan, JSON.stringify(sch));

    console.log('\n7. Zonder toerental gaat de meter tóch open, met de vermogensnaald (#432)');
    const zonder = await app.ev(`(function(){
      // Alleen uitgezet: dat herstelt Slim visueel zelf (27-09). Verborgen
      // is een keuze van de klant, en die blijft staan.
      activePIDs.delete('010C'); renderGauges();
      const r={ zelfTerug: activePIDs.has('010C') && !!document.querySelector('#gGrid .vis-meter') };
      hiddenPIDs.add('010C'); renderGauges();
      r.uitleg=!!document.querySelector('#gGrid .vis-leeg'); r.meter=!!document.querySelector('#gGrid .vis-meter');
      r.vraagboog=!!document.getElementById('vis-vraagboog'); r.toerenboog=!!document.getElementById('vis-toerenboog');
      r.verborgen=hiddenPIDs.has('010C');
      hiddenPIDs.delete('010C'); renderGauges(); r.terug=!!document.getElementById('vis-toerenboog'); return r;
    })()`);
    toets('010C alleen uitgezet: Slim visueel zet hem zelf weer aan', zonder.zelfTerug, JSON.stringify(zonder));
    toets('010C verborgen: de meter staat er, geen uitlegscherm', zonder.meter && !zonder.uitleg, JSON.stringify(zonder));
    toets('…met de vermogensnaald in plaats van de toerenplaat', zonder.vraagboog && !zonder.toerenboog, JSON.stringify(zonder));
    toets('…en 010C blijft verborgen', zonder.verborgen);
    toets('met 010C terug: de toerenplaat staat er weer', zonder.terug);

    console.log('\n8. Een hybride krijgt de vermogensnaald, ook mét toerental (#432)');
    const hyb = await app.ev(`(async function(){
      const echt=window.detectEngineType;
      window.detectEngineType=function(){ return 'hybride'; };
      try{
        renderGauges(); PLVisueel.tik(); await new Promise(function(r){ setTimeout(r, 50); });
        const r={ vraagboog:!!document.getElementById('vis-vraagboog'), toerenboog:!!document.getElementById('vis-toerenboog') };
        const hoek=function(){ const m=/rotate\\((-?[\\d.]+)deg\\)/.exec(document.getElementById('vis-naald').style.transform); return m?+m[1]:null; };
        PLVisueel.bij('0149', 0); r.rust=hoek();       // het laagste dat hij zag: dat is nul
        PLVisueel.bij('0149', 75); r.vol=hoek();
        r.waarden=PLVisueel.indeling().naaldSoort;
        return r;
      } finally { window.detectEngineType=echt; renderGauges(); PLVisueel.tik(); }
    })()`);
    toets('hybride: vermogensplaat, geen toerenplaat', hyb.vraagboog && !hyb.toerenboog, JSON.stringify(hyb));
    toets('hybride: de naald staat in rust op nul en gaat naar rechts bij gas', hyb.rust !== null && hyb.vol > hyb.rust + 100, JSON.stringify(hyb));

    console.log('\n9. Een hybride zonder eigen keuze opent op de energieweergave (#435)');
    const en = await app.ev(`(async function(){
      const echt=window.detectEngineType;
      window.detectEngineType=function(){ return 'hybride'; };
      try{
        try{ localStorage.removeItem(PLVisProfiel.SLEUTEL); }catch(e){}
        setPidView('slim'); setPidView('visueel');
        await new Promise(function(r){ setTimeout(r, 50); });
        const r={ naam:PLVisProfiel.voor(PLVisueel.profiel(), 'hybride').naam,
                  toestand:!!document.getElementById('vpf-w-toestand'), ring:!!document.getElementById('vpf-f-energie'),
                  toerenGetal:!!document.getElementById('vpf-w-toeren') };
        PLVisueel.bij('0149', 0); PLVisueel.bij('0149', 60);
        r.vol=document.getElementById('vpf-f-energie').getAttribute('stroke-dasharray');
        r.tekst=(document.getElementById('vpf-w-energie')||{}).textContent;
        return r;
      } finally {
        window.detectEngineType=echt;
        try{ localStorage.removeItem(PLVisProfiel.SLEUTEL); }catch(e){}
        setPidView('slim'); setPidView('visueel');
      }
    })()`);
    toets('hybride: de weergave heet Energie', en.naam === 'Energie', JSON.stringify(en));
    toets('hybride: toestand en energiering in beeld, geen toerental-getal', en.toestand && en.ring && !en.toerenGetal, JSON.stringify(en));
    toets('gas geven vult de energiering', /^[1-9]/.test(en.vol || '') && /%$/.test(en.tekst || ''), JSON.stringify(en));

    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally {
    if (app) await app.stop();
  }

  console.log(fouten === 0 ? '\nbproef-visueel: alles goed' : '\nbproef-visueel: ' + fouten + ' fout(en)');
  process.exit(fouten === 0 ? 0 : 1);
})().catch(e => { console.log('  FOUT  proef brak af — ' + e.message); process.exit(1); });
