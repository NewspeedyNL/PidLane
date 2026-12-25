// ══════════════════════════════════════════════════════════════════
// bproef-strook.js — stil verbinden in de echte app (08-11-2026)
// ──────────────────────────────────────────────────────────────────
// test-strook.js toetst de strook los, test-snelverbinden.js de stand in
// connectSerial(). Wat daar niet in past is de hele weg: protocol → VIN →
// sensoren → foutcodes in de echte pidlane-bt.js, tegen een nep-auto, en
// of er onderweg écht geen venster opengaat.
//
// DE TEGENPROEVEN DIE ERIN ZITTEN
//   • Deel 1: zonder bekende adapter opent de knop het verbindscherm — de
//     eerste keer moet de klant de adapter kiezen.
//   • Deel 2: geen samenvatting (#wizS6), geen keuze Inrichten (#plInOv),
//     geen Check-venster (#plFcOv) en geen verbindscherm.
//   • Deel 3: de foutcodes zijn gelezen en vastgelegd, niet alleen getoond.
//   • Deel 5 (08-11-2026, PLIdentiteit): een nieuwe auto na een andere. Het
//     kenteken van de vorige mag niet opgezocht worden en niet in het
//     profiel van de nieuwe VIN komen. Vóór PLIdentiteit werd de Mazda hier
//     "Peugeot 208, diesel" met kenteken OUD123 in zijn profiel.
//
// Draaien vanuit public/:  node bproef-strook.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
const VLOOT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'nepvloot', 'profielen.json'), 'utf8')).auto;
const NEP = fs.readFileSync(path.join(__dirname, 'nepauto.js'), 'utf8');

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
const rust = (ms) => new Promise(r => setTimeout(r, ms));
const zichtbaar = (sel) => `(function(){ const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; const s=getComputedStyle(e); return s.display!=='none' && s.visibility!=='hidden' && !e.classList.contains('hidden') && !e.hidden; })()`;

(async () => {
  let app;
  try { app = await startApp({ root: path.join(__dirname) }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  const wacht = async (expr, ms) => {
    for (let i = 0; i < (ms || 8000) / 200; i++) { if (await app.ev(expr)) return true; await rust(200); }
    return false;
  };

  try {
    console.log('\n1. De ingang');
    toets('geen JS-fouten tijdens de boot', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
    toets('PLStrook en plVerbindOpen staan er', await app.ev(`typeof PLStrook === 'object' && typeof plVerbindOpen === 'function'`));
    toets('PLFoutcodes kan stil lezen', await app.ev(`typeof PLFoutcodes.scanStil === 'function'`));
    await app.ev(`localStorage.removeItem('spp_address'); document.getElementById('connOv').classList.add('hidden'); plVerbindOpen(); 'ok'`);
    toets('zonder bekende adapter: het verbindscherm  <- tegenproef: eerste keer kiezen', await app.ev(zichtbaar('#connOv')));
    await app.ev(`closeConnOv(); 'ok'`);

    console.log('\n1b. Tijdens het verbinden is er een uitweg (09-11-2026)');
    // Een poging die loopt (adapter zoeken): daarachter ligt het doek, en
    // zonder Stoppen was de app op dat moment niet meer te gebruiken.
    await app.ev(`PLStrook.start(); 'ok'`);
    toets('tijdens het verbinden: het doek ligt er', await app.ev(zichtbaar('#plStrookDoek')));
    toets('en de strook heeft een knop Stoppen', await app.ev(zichtbaar('#plStrookStop')));
    await app.ev(`document.getElementById('plStrookStop').click(); 'ok'`);
    toets('Stoppen: strook en doek weg', await wacht(`!document.getElementById('plStrook') || document.getElementById('plStrook').hidden`, 3000) && !(await app.ev(zichtbaar('#plStrookDoek'))));
    toets('de poging is als gestopt gemarkeerd', await app.ev(`plPogingGestopt(_plPoging)`));
    await app.ev(`_strook(function(S){ S.fout('nalopende poging'); }); 'ok'`);
    toets('een nalopende poging opent de strook niet opnieuw', await app.ev(`!document.getElementById('plStrook') || document.getElementById('plStrook').hidden`));
    toets('niet verbonden, en de app staat open (geen doek)', await app.ev(`!connected`) && !(await app.ev(zichtbaar('#plStrookDoek'))));
    await app.ev(`_plPoging++; _strook(function(S){ S.start(); }); 'ok'`);
    toets('TEGENPROEF: een nieuwe poging meldt weer gewoon', await app.ev(zichtbaar('#plStrook')));
    await app.ev(`PLStrook.sluit(); 'ok'`);

    console.log('\n2. Stil verbinden met een nieuwe auto: geen enkel venster');
    const p = VLOOT.find(a => a.id === 'cx5_18') || VLOOT[0];
    await app.ev(NEP);
    await app.ev(`window._PL_PROFIEL = ${JSON.stringify(p)}; 'ok'`);
    const route = await app.ev(`(async function(){
      const a = PLNepAuto.maak(window._PL_PROFIEL);
      window._PL_NEPLOG = [];
      window._sendBTOnce = async function(cmd){ window._PL_NEPLOG.push(String(cmd).toUpperCase()); const r = a.stuur(cmd); await new Promise(function(z){ setTimeout(z, Math.min(r.ms, 20)); }); return r.tekst; };
      window._webBtWrite = function(){};
      connected = true; demoMode = false;
      try{ localStorage.removeItem('pl_check_dag'); }catch(e){ console.warn(e); }
      // Wat connectSerial() zet na een gelukte verbinding met de knop.
      window._plHervat = { t: Date.now(), reden: 'stil verbinden', stil: true, ms: 600000 };
      PLStrook.start(); PLStrook.stap('adapter', 'ok', 'nep-adapter');
      const u = { fout: [] };
      try { await initELM327(); } catch (e) { u.fout.push('initELM327: ' + e.message); }
      _kentPoortKlaar = false;   // de gewone stand zou nu het kenteken vragen
      try { await scanNetworks(); } catch (e) { u.fout.push('scanNetworks: ' + e.message); }
      return u;
    })()`);
    toets('de route start zonder fout', route && route.fout.length === 0, JSON.stringify(route));
    toets('de kentekenstap is overgeslagen (geen #stepKent)', !(await app.ev(zichtbaar('#stepKent'))));
    // Wachtmoment (10-11-2026): een nieuwe auto houdt stil bij Auto, met het
    // veld in de strook en het doek erachter; Klaarzetten wacht.
    toets('het verbinden wacht bij Auto op het kenteken', await wacht(`!!document.getElementById('plStrookKent')`, 60000));
    toets('Klaarzetten is nog niet begonnen', await app.ev(`PLStrook.staat().st.stappen.find(function(s){ return s.id==='klaar'; }).status === 'wacht'`));
    toets('het doek ligt erachter: geen meetcoach of Check connectie erdoorheen', await app.ev(zichtbaar('#plStrookDoek')));
    await app.ev(`PLStrook._kentLater(); 'ok'`);
    const klaar = await wacht(`window._plVerbindingKlaar > 0 && PLStrook.staat().st && PLStrook.staat().st.stappen.find(function(s){ return s.id==='codes'; }).status !== 'wacht' && PLStrook.staat().st.stappen.find(function(s){ return s.id==='codes'; }).status !== 'bezig'`, 120000);
    toets('de hele weg komt aan, tot en met de foutcodes', klaar, JSON.stringify(await app.ev(`PLStrook.staat().st && PLStrook.staat().st.stappen.map(function(s){ return s.id+':'+s.status+':'+s.tekst; })`)));
    const st = await app.ev(`Object.fromEntries(PLStrook.staat().st.stappen.map(function(s){ return [s.id, s.status]; }))`);
    toets('Adapter, Protocol en Klaarzetten hebben een vinkje', st.adapter === 'ok' && st.protocol === 'ok' && st.klaar === 'ok', JSON.stringify(st));
    toets('geen samenvatting (#wizS6)', !(await app.ev(zichtbaar('#wizS6'))));
    toets('geen keuze Inrichten (#plInOv)', !(await app.ev(zichtbaar('#plInOv'))));
    toets('geen Check-venster (#plFcOv)', !(await app.ev(zichtbaar('#plFcOv'))));
    toets('geen verbindscherm', !(await app.ev(zichtbaar('#connOv'))));
    toets('geen kentekenblad van PLOpstart (#plOpKent)', !(await app.ev(`!!document.getElementById('plOpKent')`)));
    toets('wel sensoren aan', (await app.ev(`activePIDs.size`)) > 0, String(await app.ev(`activePIDs.size`)));

    console.log('\n3. De foutcodes zijn gelezen en vastgelegd');
    toets('PLFoutcodes heeft een uitslag', await app.ev(`!!PLFoutcodes.staat().scan`));
    toets('de bus kreeg mode 03 en 07', await app.ev(`window._PL_NEPLOG.indexOf('03') >= 0 && window._PL_NEPLOG.indexOf('07') >= 0`));
    toets('de dag is gemarkeerd', await app.ev(`PLOpstart.checkVandaag()`));

    console.log('\n5. Een nieuwe auto na een andere: niet het kenteken van de vorige');
    const vin2 = await app.ev(`(function(){
      const v = (typeof vehicleInfo!=='undefined' && vehicleInfo.vin) || '';
      localStorage.removeItem('pl_vinprof_' + v);   // de Mazda is weer onbekend
      localStorage.setItem('pl_kenteken', 'OUD123');
      localStorage.setItem('pl_id_nu', JSON.stringify({ vin: 'WVWZZZ1KZ6W000001', kenteken: 'OUD123', bron: 'klant' }));
      window._PL_RDW = [];
      const org = window.plFetch;
      window.plFetch = function(u){
        const d = decodeURIComponent(String(u)), m = d.match(/kenteken=([A-Z0-9]+)/i);
        if (m) window._PL_RDW.push(m[1]);
        if (/m9d7-ebf2/.test(d)) return Promise.resolve({ ok: true, json: () => Promise.resolve([{ kenteken: m ? m[1] : '', merk: 'PEUGEOT', handelsbenaming: '208', datum_eerste_toelating: '20120101' }]) });
        if (/8ys7-d773/.test(d)) return Promise.resolve({ ok: true, json: () => Promise.resolve([{ brandstof_omschrijving: 'Diesel' }]) });
        return org.apply(this, arguments);
      };
      return v; })()`);
    await app.ev(`(async function(){
      const a = PLNepAuto.maak(window._PL_PROFIEL);
      window._sendBTOnce = async function(cmd){ const r = a.stuur(cmd); await new Promise(function(z){ setTimeout(z, Math.min(r.ms, 20)); }); return r.tekst; };
      window._plVerbindingKlaar = 0;
      window._plHervat = { t: Date.now(), reden: 'stil verbinden', stil: true, ms: 600000 };
      PLIdentiteit.begin(false);   // wat connectSerial() doet
      PLStrook.start(); PLStrook.stap('adapter', 'ok', 'nep-adapter');
      await initELM327(); _kentPoortKlaar = false; await scanNetworks();
    })()`);
    toets('de tweede verbinding wacht op het kenteken', await wacht(`!!document.getElementById('plStrookKent')`, 60000));
    const na = await app.ev(`(function(){ let p = {}; try { p = JSON.parse(localStorage.getItem('pl_vinprof_' + ${JSON.stringify(vin2)}) || '{}'); } catch (e) { console.warn(e); }
      return { rdw: window._PL_RDW, merk: vehicleInfo.merk, brandstof: vehicleFuelType(), profiel: p.kenteken || '', bekend: PLIdentiteit.bekend(),
        veld: (document.getElementById('plStrookKent') || {}).value || null }; })()`);
    toets('het kenteken van de vorige auto is niet opgezocht  <- tegenproef: vóór PLIdentiteit zes keer', na.rdw.indexOf('OUD123') < 0, JSON.stringify(na.rdw));
    toets('de auto blijft wat zijn VIN zegt, geen Peugeot diesel', na.merk !== 'Peugeot' && na.brandstof !== 'diesel', na.merk + ' / ' + na.brandstof);
    toets('het profiel van de nieuwe VIN krijgt geen kenteken', na.profiel === '', na.profiel);
    toets('de strook vraagt het, met OUD123 alleen als voorinvulling', !na.bekend && na.veld === 'OUD123', JSON.stringify(na));
    await app.ev(`PLStrook._kentLater(); 'ok'`);
    toets('na Later komt de tweede verbinding aan', await wacht(`window._plVerbindingKlaar > 0`, 120000));

    console.log('\n4. De strook zelf');
    const maat = await app.ev(`(function(){ const r=document.getElementById('plStrook').getBoundingClientRect(); return { l:r.left, r:r.right, b:window.innerWidth, t:r.top }; })()`);
    toets('binnen de schermbreedte, bovenin', maat.l >= 0 && maat.r <= maat.b && maat.t < 60, JSON.stringify(maat));
    toets('geen horizontale scroll', await app.ev(`document.documentElement.scrollWidth <= window.innerWidth`));
    // Sinds 14-11-2026 wacht de balk tot het inlogscherm dicht is (magAftellen).
    const login = await app.ev(`(function(){ var lo=document.getElementById('loginOv'); var was=lo && !lo.classList.contains('hidden'); if(lo) lo.classList.remove('hidden'); return was; })()`);
    await app.ev(`PLStrook.aftellen(function(){ window._plAftelGing = 1; }); 'ok'`);
    toets('met het inlogscherm in beeld: geen balk, wachten', await app.ev(`PLStrook.staat().wacht && !document.querySelector('.pl-strook-balk')`));
    await app.ev(`document.getElementById('loginOv').classList.add('hidden'); 'ok'`);
    await rust(600);
    toets('inlogscherm dicht: de balk en Annuleren', await app.ev(`!!document.getElementById('plStrookAnnuleer') && !!document.querySelector('.pl-strook-balk')`));
    await app.ev(`document.getElementById('plStrookAnnuleer').click(); 'ok'`);
    await rust(5600);
    toets('Annuleren: er wordt niet verbonden', !(await app.ev(`!!window._plAftelGing`)));
    if (login) await app.ev(`document.getElementById('loginOv').classList.remove('hidden'); 'ok'`);

    console.log('\n5. Stijl Glas (25-12-2026): bezig = de ring op de weg, klaar = een smalle strook');
    const beeld = () => app.ev(`(function(){ var r = document.querySelector('#plStrook .pl-strook-ring'), d = document.getElementById('plStrookDoek'); return { deel: r ? r.style.getPropertyValue('--g-deel') : null, doek: !!d && !d.hidden && !!d.querySelector('.g-weg') }; })()`);
    await app.ev(`document.getElementById('loginOv').classList.add('hidden'); PLStrook.start(); PLStrook.stap('adapter', 'ok', 'vLinker'); PLStrook.stap('protocol', 'ok', 'CAN'); PLStrook.stap('auto', 'bezig', ''); 'ok'`);
    let b = await beeld(); toets('twee van de vijf stappen klaar: de ring op 40%', b.deel === '40%' && b.doek, JSON.stringify(b));
    toets('een lange uitleg loopt door en wordt niet afgekapt', await app.ev(`(function(){ PLStrook.stap('auto', 'ok', 'Volvo V60'); PLStrook.stap('klaar', 'ok', ''); PLStrook.stap('codes', 'let', '2 foutcodes gevonden, waarvan één bevestigd — tik voor uitleg en advies'); var t = document.querySelector('[data-stap="codes"] .pl-strook-t'); return t.scrollWidth <= t.clientWidth + 1 && getComputedStyle(t).whiteSpace === 'normal'; })()`));
    b = await beeld(); toets('niets loopt meer: geen ring, de app is weer te zien', b.deel === null && !b.doek, JSON.stringify(b));
    await app.ev(`PLStrook.sluit(); 'ok'`);

    toets('de hele rit zonder JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally {
    await app.stop();
  }
  console.log('\n' + (fouten ? fouten + ' FOUT' : 'Alles ok'));
  process.exit(fouten ? 1 : 0);
})();
