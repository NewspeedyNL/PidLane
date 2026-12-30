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
    // Rust en Analoog (30-12-2026): de tekening blijft boven het vak, de meters staan ernaast.
    const beeld = id => app.ev(`(async function(){ const w=ms=>new Promise(r=>setTimeout(r, ms));
      PLVisProfiel.bewaar('${id}'); setPidView('overzicht'); await w(100); setPidView('visueel'); await w(300); PLVisThema.aan();
      for(let i=0;i<30 && !(PLVisBeeld.stats().id==='${id}' && PLVisBeeld.stats().vlak.length>1);i++) await w(150); await w(600);
      const v=document.querySelector('.vis'), vk=v.querySelector('.vk'), c=v.querySelector('.vbl-doek').getBoundingClientRect(), s=PLVisBeeld.stats();
      const T=s.vlak.map(t=>({ t:t.t, l:c.left+t.l, r:c.left+t.r, b:c.top+t.o, o:c.top+t.b })), raak=(a, k)=>Math.min(a.r, k.right)-Math.max(a.l, k.left)>2 && Math.min(a.o, k.bottom)-Math.max(a.b, k.top)>2;
      const g=vk && vk.getBoundingClientRect(), dub=[]; T.forEach((a, i)=>T.slice(i+1).forEach(b=>{ if(raak(a, { left:b.l, right:b.r, top:b.b, bottom:b.o })) dub.push(a.t+' × '+b.t); }));
      const p=v.querySelector('.vtp'), pr=p && p.getBoundingClientRect();
      return { knop:!!v.querySelector('.vt-kaart'), actief:PLVisKaart.actief(), op:g ? T.filter(a=>raak(a, g)).map(a=>a.t) : null, uit:T.filter(a=>a.l<-1 || a.r>innerWidth+1 || a.o>innerHeight-48).map(a=>a.t), dub,
        naast:g ? T.filter(a=>a.b>g.top-8 && (a.r<=g.left || a.l>=g.right)).length : 0, groot:Math.max.apply(null, T.filter(a=>/^\\d+$/.test(a.t)).map(a=>a.o-a.b)), paneel:pr ? Math.round(pr.height) : 0, paneelOp:!!(pr && g && pr.bottom>g.top+1), fout:s.fout }; })()`);
    for (const [b, h, kant, maat] of [[360, 780, 'r', 0], [360, 780, 'l', 3], [412, 892, 'r', 0]]) {
      await app.venster(b, h); await app.ev(`PLVisKaart.zet({ aan:true, kant:'${kant}', maat:${maat} }); true`);
      for (const id of ['rust', 'analoog']) {
        const r = await beeld(id), n = id + ' ' + b + '×' + h + ' ' + kant + ' maat ' + maat;
        toets(n + ': vak in beeld, geen tekst erop, buiten beeld of over elkaar', r.knop && r.actief && !r.op.length && !r.uit.length && !r.dub.length && !r.fout, JSON.stringify(r));
        toets(n + (id === 'rust' ? ': de snelheid blijft groot' : ': de kleine meters naast de kaart, de snelheid leesbaar'), id === 'rust' ? r.groot > 90 : r.naast >= 6 && r.groot > 24, JSON.stringify(r));
      }
    }
    await app.ev(`toggleSituatie('caravan'); true`); await W(2500);
    const trek = await beeld('analoog');
    toets('met caravan én kaart: het trekpaneel is een strook en ligt niet op de kaart', trek.paneel > 0 && trek.paneel < 130 && !trek.paneelOp && trek.groot > 30 && !trek.dub.length, JSON.stringify(trek));
    await app.ev(`toggleSituatie('caravan'); true`);
    const geen = await beeld('vermogen');
    toets('een weergave zonder plek krijgt geen knop en geen vak', !geen.knop && !geen.actief && geen.op === null, JSON.stringify(geen));
    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\n' + (fouten ? 'bproef-viskaart: ' + fouten + ' FOUT' : 'bproef-viskaart: alles goed'));
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
