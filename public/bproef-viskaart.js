// ══════════════════════════════════════════════════════════════════
// bproef-viskaart.js — het Kaartvak in de echte app (28-12-2026)
// ──────────────────────────────────────────────────────────────────
// Het venster van Google Maps kan hier niet nagebouwd worden; wel dat er op
// zijn plek niets anders ligt. Meet op twee schermen, links en rechts en in
// de kleinste en grootste maat: meter, lampjes en vakken blijven naast het
// gat, en de meter benut de ruimte. Of het op een toestel precies past, zie
// je alleen op dat toestel.
// Tegenproef: zonder de berekening in volPas() blijft de meter klein (rood).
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
    await app.venster(360, 780);
    await app.ev(`document.documentElement.style.setProperty('--safe-area-inset-bottom','48px'); localStorage.removeItem('pl_vis_kaart');
      window.currentUser={ user:'proef', role:'klant', label:'proef' }; startDemoCar(0); true`); await W(2000);
    await app.ev(`(function(){ const o=document.getElementById('loginOv'); if(o) o.style.display='none'; PLNav.tab('live');
      localStorage.setItem('pl_vis_profiel','basis'); setPidView('slim'); setPidView('visueel'); return true; })()`);
    const zicht = `const z=e=>!!e && getComputedStyle(e).display!=='none' && e.getBoundingClientRect().height>0;`;
    toets('buiten het volle scherm geen kaartknop', await app.ev(`(function(){ ${zicht} return !z(document.querySelector('.vt-kaart')); })()`));
    await app.ev(`PLVisThema.aan(); true`);
    toets('op het volle scherm wel, en het vak staat nog uit', await app.ev(`(function(){ ${zicht} return z(document.querySelector('.vt-kaart')) && !document.querySelector('.vk') && !PLVisKaart.actief(); })()`));
    await app.ev(`document.querySelector('.vt-kaart').click(); true`);
    const meet = () => app.ev(`(function(){ ${zicht} const v=document.querySelector('.vis'), q=s=>v.querySelector(s), g=q('.vk-gat').getBoundingClientRect();
      const raakt=e=>{ const r=e.getBoundingClientRect(); return r.left<g.right-1 && r.right>g.left+1 && r.top<g.bottom-1 && r.bottom>g.top+1; };
      const los=['.vis-meter','.vis-lampen','.vis-vak','.vis-lamp-banden','.vk-rit','.vk-kop'].filter(s=>z(q(s))), l=q('.vis-lampen').getBoundingClientRect(), k=q('.vk-kop button').getBoundingClientRect(), k2=q('.vk-kop button:last-child').getBoundingClientRect(), m=q('.vis-meter').getBoundingClientRect();
      return { op:los.filter(s=>raakt(q(s))), uit:los.concat('.vk-gat').filter(s=>{ const r=q(s).getBoundingClientRect(); return r.left<-1 || r.right>innerWidth+1 || r.bottom>innerHeight-48; }),
        lampKnop:l.left<k2.right && l.right>k.left, meter:Math.round(m.width), onder:Math.round(m.bottom), regel:Math.round(l.top), kant:g.left>innerWidth/3 ? 'r' : 'l',
        rit:q('.vk-rit').children.length, ritPast:q('.vk-rit').scrollHeight<=q('.vk-rit').clientHeight+1 }; })()`);
    for (const [b, h] of [[360, 780], [412, 892]]) for (const [kant, maat] of [['r', 0], ['l', 0], ['r', 3]]) {
      await app.venster(b, h);
      await app.ev(`PLVisKaart.zet({ kant:'${kant}', maat:${maat} }); true`);
      let r = null; for (let i = 0; i < 12; i++) { await W(300); r = await meet(); if (r.meter >= (maat ? 0 : b * 0.85) && i > 3) break; }
      const n = b + '×' + h + ' ' + kant + ' maat ' + maat;
      toets(n + ': niets op de plek van de kaart, niets buiten beeld', !r.op.length && !r.uit.length && r.kant === kant, JSON.stringify(r));
      toets(n + ': lampjes en knoppen naast elkaar, meter erboven', !r.lampKnop && r.onder <= r.regel + 2, JSON.stringify(r));
      toets(n + ': vier ritvakjes die passen', r.rit === 4 && r.ritPast, JSON.stringify(r));
      if (!maat) toets(n + ': de meter benut de breedte', r.meter >= b * 0.85, JSON.stringify(r));
    }
    await app.ev(`document.querySelector('.vis').style.setProperty('--vis-pas','0.6'); true`); await W(1600);
    const terug = await meet();
    toets('een meter die even kromp groeit vanzelf terug', terug.meter > 412 * 0.6, JSON.stringify(terug));
    await app.ev(`document.querySelector('[data-vk="kant"]').click(); document.querySelector('[data-vk="maat"]').click(); true`);
    toets('de knoppen wisselen kant en maat, en na de grootste komt de kleinste', JSON.stringify(await app.ev(`PLVisKaart.stand()`)) === '{"aan":true,"kant":"l","maat":0}');
    await app.ev(`window.__open=null; window.open=function(u){ window.__open=u; }; document.querySelector('[data-vk="maps"]').click(); true`);
    toets('Open Maps opent Google Maps', /^https:\/\/www\.google\.com\/maps/.test(await app.ev(`window.__open`)));
    await app.ev(`setPidView('slim'); setPidView('visueel'); PLVisThema.aan(); true`);
    toets('een herbouw houdt het vak', await app.ev(`document.querySelectorAll('.vis .vk').length===1`));
    await app.ev(`document.querySelector('.vt-kaart').click(); true`);
    toets('nog een tik en alles staat weer als eerst', await app.ev(`!document.querySelector('.vk') && !document.querySelector('.met-kaart')`));
    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\n' + (fouten ? 'bproef-viskaart: ' + fouten + ' FOUT' : 'bproef-viskaart: alles goed'));
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
