// ═══════════════════════════════════════════════════════════════════
// bproef-wow.js — de vier momenten van PLWow in de echte app (26-12-2026)
// ───────────────────────────────────────────────────────────────────
// test-wow.js toetst wanneer een moment speelt. Hier: of de schermen het
// ook echt aanroepen, of er na afloop niets blijft bewegen en of de cijfers
// eindigen op wat er hoort te staan. Met BEELD=<map> bewaart hij plaatjes.
// Draaien vanuit public/:  node bproef-wow.js
// ═══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
const toets = (naam, waar, uitleg) => { if (waar) console.log('  ok  ' + naam); else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; } };
const slaap = (ms) => new Promise(r => setTimeout(r, ms));
const BEELD = process.env.BEELD;
const ECU = { '0101': '41 01 00 07 65 00', '03': '43 00', '07': '47 00', '0A': '4A 00', '010C': '41 0C 0C 80', '010D': '41 0D 00', '0105': '41 05 7B' };

(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) { if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); } throw e; }
  try {
    await app.venster(390, 844);
    await app.ev(`(function(){ const bb=document.getElementById('bronBanner'); if(bb) bb.style.display='none'; window.zag=[];
      new MutationObserver(l=>l.forEach(m=>{ const w=m.target.getAttribute('data-wow'); if(w) zag.push(w+':'+(m.target.id||m.target.className)); })).observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-wow']}); return 1; })()`);
    toets('bij het openen zonder auto speelt er niets', await app.ev(`zag.length===0`), await app.ev(`zag.join()`));

    // De demo zonder login laat het inlogscherm weg; daarna terug naar "geen adapter" op Home.
    await app.ev(`plDemoZonderLogin(); 'ok'`); await slaap(1500);
    await app.ev(`(function(){ const m=document.getElementById('demoCarModal'); if(m) m.style.display='none'; demoMode=false; connected=false; setConn(false); goHome(); PLThuis.teken(); return 1; })()`);
    await slaap(2200);
    await app.nepAdapter(ECU);
    await app.ev(`zag.length=0; PLNav.zetGarage(false); connected=true; pidVals['0105']=88; setConn(true); 'ok'`);
    for (let i = 0; i < 30 && !(await app.ev(`zag.length>0`)); i++) await slaap(100);
    if (BEELD) { await slaap(450); await app.schermafdruk(path.join(BEELD, 'verbonden.png')); }
    toets('verbonden: de kaart op Home komt tot leven', await app.ev(`zag.filter(z=>/^verbonden/.test(z)).length===1`), await app.ev(`zag.join()`));
    await slaap(2300);
    const na = await app.ev(`({ a:document.querySelectorAll('[data-wow]').length, t:document.getElementById('plThuisChips').innerText })`);
    toets('na afloop: geen moment meer aan, en het koelwater staat op 88', na.a === 0 && /88/.test(na.t), JSON.stringify(na));

    await app.ev(`document.getElementById('plCheckBtn').click(); 'ok'`);
    for (let i = 0; i < 100 && !(await app.ev(`zag.some(z=>/^uitslag/.test(z))`)); i++) await slaap(100);
    const ring = await app.ev(`(function(){ const r=document.querySelector('#plFcBody .fc-ring'); return { wow:r.getAttribute('data-wow'), an:getComputedStyle(r).animationName, scan:!!PLFoutcodes.staat().scan, masker:getComputedStyle(r,'::before').webkitMaskImage||getComputedStyle(r,'::before').maskImage }; })()`);
    toets('de uitslag van de check loopt vol in de ring', ring.scan && ring.wow === 'uitslag' && ring.an === 'wowVol' && /conic/.test(ring.masker), JSON.stringify(ring));

    if (BEELD) { await slaap(350); await app.schermafdruk(path.join(BEELD, 'uitslag.png')); }
    await app.ev(`PLFoutcodes.sluit(); zag.length=0; PLWow.verbinding(true); ['010C','010D','0105'].forEach(p=>activePIDs.add(p)); PLNav.tab('live'); setPidView('slim'); setPidView('visueel'); 'ok'`); await slaap(400);
    if (BEELD) await app.schermafdruk(path.join(BEELD, 'meter.png'));
    const een = await app.ev(`zag.filter(z=>/^meter/.test(z)).length`);
    await app.ev(`document.querySelector('.vis') && renderGauges(); 'ok'`); await slaap(200);
    toets('de meter zwaait één keer uit, een herbouw doet het niet over', een === 1 && await app.ev(`zag.filter(z=>/^meter/.test(z)).length===1`), een + ' / ' + await app.ev(`zag.join()`));

    const rit = await app.ev(`(async function(){
      const echt=[window.plFetch, window.download, window.PLCredits]; window.PLCredits=null; window.download=function(){}; window._plMeetcontext={}; window._srUseContext=false;
      window.plFetch=async function(){ return { ok:true, headers:{ get:function(){ return null; } }, json:async function(){ return { content:[{type:'text',text:'Alles in orde.'}], stop_reason:'end_turn', usage:{input_tokens:1,output_tokens:1} }; } }; };
      const st=function(ok){ return { '010C':{name:'Toerental',unit:'rpm',min:800,max:4200,avg:1500,trend:2,ok:ok,count:41} }; };
      ritLogs=[{fase:'Stationair',duur:60,stats:st(true)},{fase:'Optrekken',duur:60,stats:st(false)},{fase:'Snelweg',duur:120,stats:st(true)}];
      ritPauzeLog=[]; ritPauzeTotaal=0; ritStartTime=Date.now()-240000; ritMode='2min'; ritSweepFindings=[];
      await generateRitRapport('techniek'); window.plFetch=echt[0]; window.download=echt[1]; window.PLCredits=echt[2];
      const r=document.querySelector('.rit-uitslag-ring'); return r ? { beeld:PLWow.inBeeld(r), t:r.querySelector('.rit-tijd').textContent, let:r.querySelectorAll('.rit-seg-let').length, ok:r.querySelectorAll('.rit-seg-ok').length, wow:zag.some(z=>/^rit/.test(z)) } : null; })()`);
    toets('het ritrapport opent met de ring: 2 van 3 fases in orde, de afwijking oranje', !!rit && rit.t === '2/3' && rit.let === 1 && rit.ok === 2 && rit.wow && rit.beeld, JSON.stringify(rit));
    if (BEELD) { await slaap(900); await app.schermafdruk(path.join(BEELD, 'rit1.png')); await slaap(1600); await app.schermafdruk(path.join(BEELD, 'rit.png')); }
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } catch (e) { console.log('  FOUT de proef gooide — ' + (e.stack || e)); fouten++; }
  finally { await app.stop(); }
  console.log(fouten ? '\n' + fouten + ' FOUT' : '\nAlles goed');
  process.exit(fouten ? 1 : 0);
})();
