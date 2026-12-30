// bproef-rontgen.js — Röntgen in de echte app (30-12-2026)
//
// Wat test-rontgen.js niet ziet: of WebGL de motor tekent, of hij draait met het
// toerental, het vuur uitgaat zonder brandstof, een oud toerental hem stilzet,
// en of de context bij het weggaan wordt teruggegeven (een browser houdt er maar
// een paar vast; daarna blijft de weergave zwart). De tekst staat in bproef-visbeeld.js.
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
function toets(naam, waar, uitleg) { if (waar) console.log('  ok  ' + naam); else { fouten++; console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); } }
(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) { if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); } throw e; }
  try {
    await app.venster(640, 320);
    await app.ev(`startDemoCar(0); true`); await new Promise(r => setTimeout(r, 1200));
    const r = await app.ev(`(async function(){
      const wacht=ms=>new Promise(r=>setTimeout(r, ms)), tot=async(f, n)=>{ for(let i=0;i<(n||60) && !f();i++) await wacht(100); return f(); }, uit={};
      const lo=document.getElementById('loginOv'); if(lo) lo.classList.add('hidden'); document.getElementById('welcomeScreen').classList.add('hidden'); sw('live', null);
      vehicleInfo.motor='2,0 liter, 4 cilinders'; dtcCodes=[];
      const S=()=>PLRontgen.stats(), open=async()=>{ PLVisProfiel.bewaar('rontgen'); setPidView('overzicht'); await wacht(80); setPidView('visueel'); await tot(()=>S().beelden>2); PLRontgen._zet({ kwaliteit:0, t:9 }); };
      await open(); uit.gl=S().gl; uit.n=S().bouw && S().bouw.n;
      const echt=PLVisBeeld.zet; PLVisBeeld.zet=()=>{}; const z=(o)=>Object.keys(o).forEach(k=>echt(k, o[k]));
      try{
        z({ toeren:3000, snel:80, last:70, koel:90, verbruik:6 }); await tot(()=>S().toeren>2700 && S().fel>.7); uit.fel=S().fel;
        let a=S().theta, t=performance.now(), som=0; for(let i=0;i<10;i++){ await wacht(60); const b=S().theta; som+=(b-a+720)%720; a=b; } uit.tempo=som/((performance.now()-t)/1000);
        // Wat staat er op het doek? Binnen hetzelfde beeld lezen, daarna is het gewist.
        const c=document.querySelector('.vrg-doek'), lees=async()=>{ const n=S().beelden; return await new Promise(function(klaar){ (function kijk(){ requestAnimationFrame(function(){ if(S().beelden===n) return kijk(); const d=document.createElement('canvas'); d.width=160; d.height=80; const x=d.getContext('2d'); x.drawImage(c, 0, 0, 160, 80); const p=x.getImageData(0, 0, 160, 80).data; let licht=0, rood=0; for(let i=0;i<p.length;i+=4){ if(p[i]+p[i+1]+p[i+2]>150) licht++; if(p[i]>110 && p[i]>p[i+1]*1.7 && p[i]>p[i+2]*1.7) rood++; } klaar({ licht:licht, rood:rood }); }); })(); }); };
        z({ verbruik:0 }); await tot(()=>S().fel<.02); uit.gratis=S().fel; uit.zin=PLVisBeeld.stats().vlak.map(v=>v.t); uit.gewoon=await lees();
        dtcCodes=['P0303']; await wacht(500); uit.defect=await lees(); uit.foutzin=PLVisBeeld.stats().vlak.map(v=>v.t); dtcCodes=[];
        const p=document.getElementById('vpf-p-toeren'); z({ verbruik:6 }); await tot(()=>S().toeren>2700);
        const H=setInterval(()=>p.classList.add('oud'), 5); uit.oud=await tot(()=>S().toeren<200, 50); clearInterval(H); p.classList.remove('oud');
        uit.glfout=S().glfout;
        // Een kwijtgeraakte context komt terug.
        const gl=c.getContext('webgl'), x=gl.getExtension('WEBGL_lose_context'); x.loseContext(); await tot(()=>!S().gl, 20); uit.kwijt=!S().gl; await wacht(100); x.restoreContext(); uit.terug=await tot(()=>S().gl, 30);
        setPidView('overzicht'); await tot(()=>!S().actief, 20); uit.weg=!S().actief && gl.isContextLost();
      } finally { PLVisBeeld.zet=echt; }
      // Zonder WebGL: de getallen blijven, met uitleg.
      const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(s){ return s==='webgl' ? null : g.apply(this, arguments); };
      try{ PLVisProfiel.bewaar('rontgen'); setPidView('visueel'); await tot(()=>PLVisBeeld.stats().vlak.length>3); uit.zonder=PLVisBeeld.stats(); uit.zonder={ fout:uit.zonder.fout, t:uit.zonder.vlak.map(v=>v.t) }; }
      finally { HTMLCanvasElement.prototype.getContext=g; }
      return uit; })()`);
    const j = JSON.stringify(r);
    toets('WebGL tekent een motor met vier cilinders', r.gl && r.n === 4 && r.gewoon.licht > 300 && r.glfout === 0, j);
    toets('3000 toeren: de krukas draait 40 keer vertraagd mee (450° per seconde)', r.tempo > 330 && r.tempo < 560, String(r.tempo));
    toets('onder belasting brandt hij, zonder brandstof gaat het vuur uit', r.fel > .7 && r.gratis < .02 && r.zin.includes('Geen brandstof, je rolt gratis'), j);
    toets('P0303: cilinder 3 kleurt rood en het staat erbij', r.defect.rood > r.gewoon.rood + 20 && r.foutzin.includes('Foutcode op cilinder 3'), j);
    toets('een oud toerental laat de motor niet doordraaien', r.oud === true, j);
    toets('een kwijtgeraakte WebGL-context komt terug', r.kwijt && r.terug === true, j);
    toets('na een andere weergave is de context teruggegeven', r.weg === true, j);
    toets('zonder WebGL: getallen en uitleg, geen fout', !r.zonder.fout && r.zonder.t.some(t => /niet in 3D/.test(t)) && r.zonder.t.includes('km/h'), j);
    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log(fouten ? '\nbproef-rontgen: ' + fouten + ' fout(en)' : '\nbproef-rontgen: alles goed'); process.exit(fouten ? 1 : 0);
})().catch(e => { console.log('  FOUT  proef brak af — ' + e.message); process.exit(1); });
