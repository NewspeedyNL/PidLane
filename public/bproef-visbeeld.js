// bproef-visbeeld.js — Vermogen, Ritlandschap en Rust in de echte app (30-12-2026)
//
// Wat test-visbeeld.js niet ziet: of het doek getekend wordt, of de tekst
// binnen het scherm en vrij van de lampjes en knoppen valt (staand, liggend,
// gewoon en vol), of vegen het rondje volgt en of Nulstellen er staat als er
// een telefoonsensor is. De app houdt bij waar zijn tekst staat (stats().vlak).
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
function toets(naam, waar, uitleg) { if (waar) console.log('  ok  ' + naam); else { fouten++; console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); } }
// Een rit over heuvels, waar klimmen meer kost.
const HEUVELS = `(function(){ const B=PLVisBeeld; let m=B.leegRit(0), t=0; for(let i=0;i<400;i++){ t+=1000; const g=3*Math.sin(i/40); m=B.ritStap(m, { v:62, l:Math.max(0, 6+g*1.5), h:g }, t); } m.t=Date.now(); return m; })()`;

(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) { if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); } throw e; }
  try {
    await app.venster(915, 412);
    await app.ev(`startDemoCar(0); true`);
    await new Promise(r => setTimeout(r, 1500));
    await app.ev(`(function(){ const lo=document.getElementById('loginOv'); if(lo) lo.classList.add('hidden');
      const bb=document.getElementById('bronBanner'); if(bb) bb.style.display='none';
      document.getElementById('welcomeScreen').classList.add('hidden'); sw('live', null); return 1; })()`);

    for (const [bw, bh] of [[915, 412], [412, 892]]) {
      await app.venster(bw, bh);
      for (const id of ['rontgen', 'analoog', 'vermogen', 'landschap', 'rust']) for (const vol of [true, false]) {
        const r = await app.ev(`(async function(){
          const wacht=ms=>new Promise(r=>setTimeout(r, ms));
          PLVisBeeld._zetRit(${HEUVELS}, 'weg');
          PLVisProfiel.bewaar('${id}'); setPidView('overzicht'); await wacht(100); setPidView('visueel'); await wacht(300);
          ${vol} ? PLVisThema.aan() : PLVisThema.uit();
          let s; for(let i=0;i<40;i++){ await wacht(150); s=PLVisBeeld.stats(); if(i>7 && s.vlak.length) break; }
          const c=document.querySelector('.vbl-doek'), q=c.getBoundingClientRect(), z=q.width/c.clientWidth;
          const d=c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let licht=0; for(let i=0;i<d.length;i+=16) if(d[i]>200 && d[i+1]>200) licht++;
          const V=s.vlak.map(v=>({ t:v.t, l:q.left+v.l*z, r:q.left+v.r*z, b:q.top+v.b*z, o:q.top+v.o*z }));
          const uit=V.filter(v=>v.l<q.left-1 || v.r>q.right+1 || v.o<q.top-1 || v.b>q.bottom+1).map(v=>v.t);
          const K=[...document.querySelectorAll('.vis .vis-lamp:not(.leeg), .vis .vt-knop, .vis .vhl-vorm, .vis .vbl-uitleg')].map(e=>e.getBoundingClientRect()).filter(k=>k.width>2);
          const raak=(a, k)=>Math.min(a.r, k.right)-Math.max(a.l, k.left)>3 && Math.min(a.b, k.bottom)-Math.max(a.o, k.top)>3;
          const bots=V.filter(v=>K.some(k=>raak(v, k))).map(v=>v.t);
          const dub=[]; V.forEach((a, i)=>V.slice(i+1).forEach(b=>{ if(raak(a, { left:b.l, right:b.r, top:b.o, bottom:b.b })) dub.push(a.t+' × '+b.t); }));
          return { id:s.id, n:V.length, getal:s.vlak.some(v=>v.o<v.b-26 && /^\\d+$/.test(v.t)), licht, uit, bots, dub, fout:s.fout, hoog:Math.round(q.height), snel:(document.getElementById('vpf-w-snel')||{}).textContent };
        })()`);
        const n = id + ' ' + bw + '×' + bh + (vol ? ' vol' : ' gewoon');
        toets(n + ': getekend, met een snelheid', r.id === id && r.licht > 50 && r.getal && !r.fout && /^\d+$/.test(r.snel || ''), JSON.stringify(r));
        toets(n + ': alle tekst in beeld, vrij van knoppen en van elkaar', r.n > 1 && !r.uit.length && !r.bots.length && !r.dub.length, JSON.stringify(r));
      }
    }

    // Zonder WebGL staat er uitleg in beeld; die mag geen getal raken (rood op GitHub, 30-12-2026).
    for (const [bw, bh] of [[915, 412], [412, 892]]) for (const vol of [true, false]) {
      await app.venster(bw, bh);
      const r = await app.ev(`(async function(){
        const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(s){ return s==='webgl' ? null : g.apply(this, arguments); };
        try{
          PLVisProfiel.bewaar('rontgen'); setPidView('overzicht'); await new Promise(r=>setTimeout(r, 100)); setPidView('visueel'); ${vol} ? PLVisThema.aan() : PLVisThema.uit();
          let V=[]; for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r, 150)); V=PLVisBeeld.stats().vlak; if(i>7 && V.length>5) break; }
          const dub=[]; V.forEach((a, i)=>V.slice(i+1).forEach(b=>{ if(Math.min(a.r, b.r)-Math.max(a.l, b.l)>3 && Math.min(a.b, b.b)-Math.max(a.o, b.o)>3) dub.push(a.t+' × '+b.t); }));
          const u=V.find(v=>/niet in 3D/.test(v.t)); return { uitleg:!!u, hoog:u ? Math.round(u.b-u.o) : 0, dub, n:V.length };
        } finally { HTMLCanvasElement.prototype.getContext=g; } })()`);
      toets('rontgen zonder WebGL ' + bw + '×' + bh + (vol ? ' vol' : ' gewoon') + ': leesbare uitleg, vrij van de getallen', r.uitleg && r.hoog >= 10 && r.n > 5 && !r.dub.length, JSON.stringify(r));
    }

    console.log('\nHet rondje en Nulstellen');
    const rond = await app.ev(`(async function(){
      const wacht=ms=>new Promise(r=>setTimeout(r, ms));
      PLVisThema.uit(); PLVisProfiel.bewaar('basis'); setPidView('overzicht'); await wacht(100); setPidView('visueel'); await wacht(300);
      const uit=[PLVisueel.profiel()]; for(let i=0;i<7;i++){ PLVisueel.volgende(); uit.push(PLVisueel.profiel()); await wacht(60); }
      return uit; })()`);
    toets('vegen gaat op een benzineauto langs zeven weergaven, zonder Vermogen', rond.join() === 'basis,hyperlane,rontgen,analoog,landschap,rust,klassiek,basis', rond.join());
    const nul = await app.ev(`(async function(){
      const wacht=ms=>new Promise(r=>setTimeout(r, ms)), T=PLTelemetrie, e1=T.beschikbaar, e2=T.nulstellen; let n=0;
      PLVisProfiel.bewaar('landschap'); setPidView('overzicht'); await wacht(100); setPidView('visueel'); await wacht(600);
      const k=document.querySelector('.vbl-nul'), zonder=k.hidden;
      T.beschikbaar=()=>true; T.nulstellen=()=>{ n++; return true; }; await wacht(400);
      const met=!k.hidden, b=k.getBoundingClientRect(); k.click(); T.beschikbaar=e1; T.nulstellen=e2;
      return { zonder, met, n, hoog:Math.round(b.height), past:b.left>=0 && b.right<=innerWidth, uitleg:document.querySelector('.vbl-uitleg').textContent }; })()`);
    toets('Nulstellen staat er alleen met een telefoonsensor, is te raken en doet het', nul.zonder && nul.met && nul.n === 1 && nul.hoog >= 44 && nul.past, JSON.stringify(nul));
    toets('het landschap zegt wat het reliëf is', nul.uitleg.length > 10, JSON.stringify(nul));
    // Hetzelfde beeld als Hyperlane: de bewegende achtergrond ligt eronder, en alleen hier.
    const bg = await app.ev(`(async function(){
      const wacht=ms=>new Promise(r=>setTimeout(r, ms)), uit={};
      for(const id of ['landschap','vermogen']){
        PLVisProfiel.bewaar(id); setPidView('overzicht'); await wacht(100); setPidView('visueel');
        const w=()=>document.querySelector('.vpf-beeld'), k=()=>w() && w().querySelector('.vhl-vorm');
        for(let i=0;i<20 && !(w() && w().style.getPropertyValue('--vhl-c'));i++) await wacht(100);
        const d=document.querySelector('.vbl-doek'), h=w().getBoundingClientRect(), q=d.getBoundingClientRect();
        uit[id]={ lus:!!w().style.getPropertyValue('--vhl-c'), knop:k() ? k().textContent : null, doeken:w().querySelectorAll('canvas').length, vol:Math.abs(h.height-q.height)<4 && Math.abs(h.width-q.width)<4 };
      }
      return uit; })()`);
    toets('het landschap ligt op de achtergrond van Hyperlane, met de knop om hem te wisselen', bg.landschap.lus && !!bg.landschap.knop && bg.landschap.doeken === 2 && bg.landschap.vol, JSON.stringify(bg));
    toets('Vermogen houdt zijn eigen, stille achtergrond', !bg.vermogen.lus && bg.vermogen.knop === null && bg.vermogen.doeken === 1, JSON.stringify(bg));
    // Met de caravan: het advies groot onder de helling, het trekpaneel als strook eronder.
    // Caravan uit = rit klaar: na genoeg meting legt de app het rapport over het hele scherm. Hier niet de vraag.
    await app.ev(`generateCaravanRapport=async function(){}; true`);
    for (const [bw, bh] of [[915, 412], [412, 892]]) {
      await app.venster(bw, bh);
      const t = await app.ev(`(async function(){
        const wacht=ms=>new Promise(r=>setTimeout(r, ms)), aan=()=>situatieActief().some(x=>x.id==='caravan'), P=PLVisPaneel, echt=P.trekModel;
        if(!aan()) toggleSituatie('caravan');
        P.trekModel=i=>{ const m=echt(i); m.schakel=Object.assign({}, m.schakel, { advies:'terug', doel:3 }); return m; };
        try{
          PLVisBeeld._zetRit(${HEUVELS}, 'weg'); PLVisProfiel.bewaar('landschap'); setPidView('overzicht'); await wacht(100); setPidView('visueel'); await wacht(300); PLVisThema.aan();
          const heeft=()=>PLVisBeeld.stats().vlak.some(v=>v.t==='Schakel terug naar 3');
          for(let i=0;i<40 && !(heeft() && document.querySelector('.vtp-limiet'));i++) await wacht(150);
          await wacht(300);
          const s=PLVisBeeld.stats(), c=document.querySelector('.vbl-doek').getBoundingClientRect(), p=document.querySelector('.vtp').getBoundingClientRect(), l=document.querySelector('.vtp-limiet').getBoundingClientRect();
          const laag=Math.max.apply(null, s.vlak.map(v=>v.b)), raak=document.elementFromPoint(l.left+l.width/2, l.top+l.height/2);
          return { advies:heeft(), max:s.vlak.some(v=>/^MAX \\d+$/.test(v.t)), onder:Math.round(p.top-c.top-laag), in:p.bottom<=innerHeight+1 && p.left>=0 && p.right<=innerWidth, hoog:Math.round(p.height), knop:!!(raak && raak.closest('.vtp-limiet')), maat:Math.round(l.height), helling:document.querySelector('.vtp-helling').getClientRects().length };
        } finally { P.trekModel=echt; if(aan()) toggleSituatie('caravan'); PLVisThema.uit(); await wacht(200); } })()`);
      toets('caravan ' + bw + '×' + bh + ': het schakeladvies en de limiet staan in het landschap', t.advies && t.max, JSON.stringify(t));
      toets('caravan ' + bw + '×' + bh + ': het trekpaneel is een strook onder de tekening, met een limiet die je kunt raken', t.onder >= 0 && t.in && t.hoog < 130 && t.knop && t.maat >= 44 && !t.helling, JSON.stringify(t));
    }
    const ring = await app.ev(`(async function(){
      const wacht=ms=>new Promise(r=>setTimeout(r, ms));
      PLVisProfiel.bewaar('analoog'); setPidView('overzicht'); await wacht(100); setPidView('visueel'); await wacht(600);
      const licht=()=>{ const c=document.querySelector('.vbl-doek'), d=c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n=0; for(let i=0;i<d.length;i+=16) if(d[i]>220 && d[i+1]>220 && d[i+2]>220) n++; return n/(d.length/16); };
      // Net na een herbouw is het doek even leeg, en leeg leest als donker: daarom een seconde lang meten.
      const tot=async f=>{ for(let i=0;i<60 && !f();i++) await wacht(100); };
      PLVisBeeld._zetKlok(Date.UTC(2026,11,30,12)); await tot(()=>licht()>.1); const dag=licht();
      PLVisBeeld._zetKlok(Date.UTC(2026,11,30,17)); await wacht(200); await tot(()=>licht()<.05); let avond=0; for(let i=0;i<10;i++){ await wacht(100); avond=Math.max(avond, licht()); } PLVisBeeld._zetKlok(null);
      const echt=PLGear.toonbaar, tekst=()=>PLVisBeeld.stats().vlak.filter(v=>v.b-v.o>22).map(v=>v.t);
      PLGear.toonbaar=()=>4; await wacht(200); const vier=tekst(); PLGear.toonbaar=()=>null; await wacht(200); const geen=tekst(); PLGear.toonbaar=echt;
      return { dag, avond, vier, geen }; })()`);
    toets('Analoog: overdag een witte ring, op een decemberavond om zes uur donker', ring.dag > .1 && ring.avond < .05, JSON.stringify(ring));
    toets('Analoog: de versnelling staat in het midden, en is weg als hij onbekend is', ring.vier.length === ring.geen.length + 1 && ring.vier.includes('4'), JSON.stringify(ring));
    const na = await app.ev(`(async function(){ setPidView('overzicht'); await new Promise(r=>setTimeout(r, 300)); return PLVisBeeld.stats().actief; })()`);
    toets('na een andere weergave tekent hij niet door', na === false);
    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log(fouten ? '\nbproef-visbeeld: ' + fouten + ' fout(en)' : '\nbproef-visbeeld: alles goed');
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.log('  FOUT  proef brak af — ' + e.message); process.exit(1); });
