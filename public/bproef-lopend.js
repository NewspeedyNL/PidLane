// ══════════════════════════════════════════════════════════════════
// bproef-lopend.js — recorder en Let op liggen niet over Home (#811)
// ──────────────────────────────────────────────────────────────────
// Uit de auto (28-12-2026): twee pillen rechtsonder dekten op Home de
// knoppen af. Nu staan ze in de status bovenin; alleen een melding zweeft.
// Draait de echte app op 360 px. De recorder weigert de demo-auto, dus zijn
// status is nep; al het andere is echt.
// Tegenproef: ritPilModel() die ook in rust een pil geeft maakt 1 rood.
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
function toets(naam, waar, uitleg) { if (waar) console.log('  ok  ' + naam); else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; } }
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) { if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); } throw e; }
  try {
    await app.venster(360, 740);
    await app.ev(`window.currentUser = { user:'proef', role:'klant', label:'proef' }; startDemoCar(0); true`); await W(2000);
    await app.ev(`(function(){ const o=document.getElementById('loginOv'); if(o) o.style.display='none'; PLNav.tab('auto');
      const echt=PLBulk.status, begin=Date.now()-306500; PLBulk.status=function(){ return Object.assign(echt.call(PLBulk), { actief:true, gepauzeerd:false, regels:306, gestart:begin }); };
      PLMon.userAan=true; Object.defineProperty(PLMon,'active',{ configurable:true, get:function(){ return true; }, set:function(){} });   // in de demo zet de app hem steeds uit
      // De demo-auto geeft soms zelf een melding; die hoort niet bij deze proef (rood op GitHub, 30-12-2026).
      window._proefOrde=[]; Object.defineProperty(PLMon,'_order',{ configurable:true, get:function(){ return window._proefOrde.slice(); }, set:function(){} }); return true; })()`);
    const lees = () => app.ev(`(function(){ const z=e=>!!e && getComputedStyle(e).display!=='none' && e.getBoundingClientRect().height>0;
      const c=document.getElementById('sysChip').getBoundingClientRect(), d=document.getElementById('tprDetail'), r=d.getBoundingClientRect();
      return { zweeft:[...document.getElementById('fabLane').children].filter(z).map(e=>e.id), tel:document.getElementById('sysTel').textContent, stip:z(document.getElementById('sysRec')),
        chipPast:c.left>=0 && c.right<=innerWidth, rec:z(document.getElementById('recChip')) ? document.getElementById('recChipSub').textContent : '', letop:z(document.getElementById('letopChip')) ? document.getElementById('letopChipSub').textContent : '',
        past:r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight, iconen:['recChip','letopChip'].every(i=>!!document.querySelector('#'+i+' svg')) }; })()`);
    await W(1500);
    await app.ev(`_ritPilTick(); PLRun.verversDot(); true`);
    let r = await lees();
    console.log('\n1. Home, recorder en Let op lopen');
    toets('er zweeft niets over de knoppen', r.zweeft.length === 0, JSON.stringify(r));
    toets('de statusknop telt er twee, met een rode stip, en past', r.tel === '2' && r.stip && r.chipPast, JSON.stringify(r));
    console.log('\n2. Het statusvenster');
    await app.ev(`document.getElementById('sysChip').click(); true`);
    r = await lees();
    toets('de recorder met tijd en aantal, Let op met zijn stand', /^5:\d\d · 306 regels$/.test(r.rec) && r.letop === 'niets bijzonders', JSON.stringify(r));
    toets('het venster past nog en de regels hebben een icoon', r.past && r.iconen, JSON.stringify(r));
    const voor = r.rec; await W(2300); r = await lees();
    toets('de tijd loopt door zolang het venster open is', r.rec !== voor, voor + ' → ' + r.rec);
    await app.ev(`document.getElementById('recChip').click(); true`);
    const o = await app.ev(`({ dash:(document.getElementById('blkOverlay')||{style:{}}).style.display, dicht:!document.getElementById('tprDetail').classList.contains('open') })`);
    toets('een tik op Recorder opent de opname en sluit het venster', o.dash === 'flex' && o.dicht, JSON.stringify(o));
    await app.ev(`PLBulk.sluit(); true`);
    console.log('\n3. Een melding zweeft wel');
    await app.ev(`window._proefOrde=['PROEF']; true`); await W(1500);
    r = await lees();
    toets('alleen de pil van Let op', r.zweeft.join() === 'ritPil', JSON.stringify(r));
    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\n' + (fouten ? 'bproef-lopend: ' + fouten + ' FOUT' : 'bproef-lopend: alles goed'));
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
