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
  try { app = await startApp({ root: __dirname, gl: true }); }
  catch (e) { if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); } throw e; }
  try {
    await app.venster(640, 320);
    await app.ev(`startDemoCar(0); true`); await new Promise(r => setTimeout(r, 1200));
    const r = await app.ev(`(async function(){
      const wacht=ms=>new Promise(r=>setTimeout(r, ms)), tot=async(f, n)=>{ window.__stap=String(f).slice(0, 70); for(let i=0;i<(n||60) && !f();i++) await wacht(100); return f(); }, uit={};
      const lo=document.getElementById('loginOv'); if(lo) lo.classList.add('hidden'); document.getElementById('welcomeScreen').classList.add('hidden'); sw('live', null);
      vehicleInfo.motor='2,0 liter, 4 cilinders'; dtcCodes=[];
      const S=()=>PLRontgen.stats(), open=async()=>{ PLVisProfiel.bewaar('rontgen'); setPidView('overzicht'); await wacht(80); setPidView('visueel'); await tot(()=>S().beelden>2); PLRontgen._zet({ kwaliteit:0, t:9 }); };
      await open(); uit.gl=S().gl; uit.n=S().bouw && S().bouw.n; if(!uit.gl) return uit;   // zonder WebGL valt er niets te meten: rood, niet wachten
      // Steeds opnieuw voeden: de meter kan zijn vak tussendoor opnieuw opbouwen.
      const echt=PLVisBeeld.zet; PLVisBeeld.zet=()=>{}; const nu={}, voer=setInterval(()=>Object.keys(nu).forEach(k=>echt(k, nu[k])), 40), z=o=>Object.assign(nu, o);
      try{
        z({ toeren:3000, snel:80, last:70, koel:90, verbruik:6 }); await tot(()=>S().toeren>2700 && S().fel>.7); uit.fel=S().fel;
        // Tegen de tijd van het beeld zelf: een drukke machine slaat beelden over.
        let a=S(), t=a.tijd, som=0; for(let i=0;i<10;i++){ await wacht(60); const b=S(); som+=(b.theta-a.theta+720)%720; a=b; } uit.tempo=som/(a.tijd-t);
        // Wat staat er op het doek? Binnen hetzelfde beeld lezen, daarna is het gewist.
        const c=()=>document.querySelector('.vrg-doek'), lees=async()=>{ window.__stap='wachten op een nieuw beeld (lees)'; const n=S().beelden; const eind=performance.now()+8000; return await new Promise(function(klaar){ (function kijk(){ requestAnimationFrame(function(){ if(S().beelden===n && performance.now()<eind) return kijk(); const d=document.createElement('canvas'); d.width=160; d.height=80; const x=d.getContext('2d'); x.drawImage(c(), 0, 0, 160, 80); const p=x.getImageData(0, 0, 160, 80).data; let licht=0, rood=0, gloed=0; for(let i=0;i<p.length;i+=4){ if(p[i]+p[i+1]+p[i+2]>150) licht++; if(p[i]>110 && p[i]>p[i+1]*1.7 && p[i]>p[i+2]*1.7) rood++; const px=i/4%160; if(px>=92 && px<=112 && i/640>35 && i/640<62 ) gloed+=Math.max(0, p[i]-p[i+2])/100;   // hoeveel oranje er in het uitlaatvak staat
          } klaar({ licht:licht, rood:rood, gloed:Math.round(gloed) }); }); })(); }); };
        // De uitlaat: elke waarde op het scherm, in bar en volt; een hete katalysator gloeit.
        const W=()=>PLVisBeeld.stats().vlak.map(v=>v.t); z({ map:78, fuel:5200, o2v:.72, o2n:.66, kat:250, gas:null, olie:98, inlaat:24 }); await tot(()=>W().includes('250°')); uit.koud=await lees();
        z({ kat:890 }); await tot(()=>W().includes('890°')); uit.heet=await lees(); uit.uitlaat=W();
        z({ verbruik:0 }); await tot(()=>S().fel<.02); uit.gratis=S().fel; const T=()=>PLVisBeeld.stats().vlak.map(v=>v.t); await tot(()=>T().includes('Geen brandstof, je rolt gratis')); uit.zin=T(); uit.gewoon=await lees();
        dtcCodes=['P0303']; await tot(()=>T().includes('Foutcode op cilinder 3')); uit.defect=await lees(); await tot(()=>T().includes('Foutcode op cilinder 3')); uit.foutzin=T(); dtcCodes=[];
        // Rustig rijden met een motor die cilinders kan uitzetten; bij gas geven meteen weer op vier.
        const ga=PLGarage.actief; let kan='nee'; PLGarage.actief=()=>({ cilinderuit:kan }); z({ verbruik:4, last:25 }); await tot(()=>S().fel>.4); await wacht(2500); uit.nietUit=S().slaap;
        kan='ja'; await tot(()=>S().slaap>.9); uit.slaap=S().slaap; await tot(()=>T().includes('Rijdt waarschijnlijk op 2 cilinders')); uit.slaapzin=T();
        z({ last:75 }); await tot(()=>S().slaap<.1); uit.wakker=S().slaap; PLGarage.actief=ga;
        z({ verbruik:6 }); await tot(()=>S().toeren>2700);
        // De app zet 'oud' zelf ook aan en uit; vasthouden, anders wint de een of de ander.
        const niets=()=>{}, vast=()=>{ const p=document.getElementById('vpf-p-toeren'); if(p) Object.defineProperty(p, 'classList', { configurable:true, value:{ contains:q=>q==='oud', add:niets, remove:niets, toggle:niets } }); return p; };
        // Een seconde lang stil: net na een herbouw staat de motor ook heel even op nul.
        let stil=0; uit.oud=await tot(()=>{ vast(); stil=S().toeren<200 ? stil+1 : 0; return stil>=10; }, 120); delete vast().classList;
        uit.glfout=S().glfout;
        // Een herbouw van het vak: de motor draait door, de opbouw speelt niet opnieuw.
        await tot(()=>S().toeren>2700); const oudDoek=c(); setPidView('overzicht'); setPidView('visueel'); await tot(()=>S().actief && c()!==oudDoek); uit.verder={ open:S().open, toeren:S().toeren, nieuw:c()!==oudDoek };
        await tot(()=>S().beelden>2);
        // Een kwijtgeraakte context komt terug.
        const gl=c().getContext('webgl'), x=gl.getExtension('WEBGL_lose_context'); x.loseContext(); await tot(()=>!S().gl, 20); uit.kwijt=!S().gl; await wacht(100); x.restoreContext(); uit.terug=await tot(()=>S().gl, 30);
        const laatste=c().getContext('webgl'); setPidView('overzicht'); await tot(()=>!S().actief && laatste.isContextLost(), 40); uit.vrij=laatste.isContextLost(); uit.weg=!S().actief;
      } finally { clearInterval(voer); PLVisBeeld.zet=echt; }
      // Zonder WebGL: de getallen blijven, met uitleg.
      const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(s){ return s==='webgl' ? null : g.apply(this, arguments); };
      try{ PLVisProfiel.bewaar('rontgen'); setPidView('visueel'); await tot(()=>PLVisBeeld.stats().vlak.length>3); uit.zonder=PLVisBeeld.stats(); uit.zonder={ fout:uit.zonder.fout, t:uit.zonder.vlak.map(v=>v.t) }; }
      finally { HTMLCanvasElement.prototype.getContext=g; }
      return uit; })()`);
    const j = JSON.stringify(r);
    if (!r.gl) throw new Error('deze browser geeft geen WebGL, dus Röntgen is niet gemeten');
    toets('WebGL tekent een motor met vier cilinders', r.gl && r.n === 4 && r.gewoon.licht > 300 && r.glfout === 0, j);
    toets('3000 toeren: de krukas draait 40 keer vertraagd mee (450° per seconde)', r.tempo > 330 && r.tempo < 560, String(r.tempo));
    toets('onder belasting brandt hij, zonder brandstof gaat het vuur uit', r.fel > .7 && r.gratis < .02 && r.zin.includes('Geen brandstof, je rolt gratis'), j);
    toets('inlaatdruk, brandstofdruk, katalysator en beide sondes staan erbij', ['78 kPa', '52 bar', '890°', '0,72 V', '0,66 V', 'O₂ voor kat', 'O₂ na kat', 'Katalysator'].every(t => r.uitlaat.includes(t)), JSON.stringify(r.uitlaat));
    toets('een hete katalysator gloeit', r.heet.gloed > r.koud.gloed + 40, JSON.stringify([r.koud, r.heet]));
    toets('P0303: cilinder 3 kleurt rood en het staat erbij', r.defect.rood > r.gewoon.rood + 20 && r.foutzin.includes('Foutcode op cilinder 3'), j);
    toets('rustig rijden: twee cilinders doven, met waarschijnlijk erbij, en bij gas geven niet meer', r.nietUit < .01 && r.slaap > .9 && r.slaapzin.includes('Rijdt waarschijnlijk op 2 cilinders') && r.wakker < .1, j);
    toets('een oud toerental laat de motor niet doordraaien', r.oud === true, j);
    toets('een kwijtgeraakte WebGL-context komt terug', r.kwijt && r.terug === true, j);
    toets('na een andere weergave is de context teruggegeven', r.weg === true && r.vrij === true, j);
    toets('een herbouw van het vak begint de opbouw niet opnieuw', r.verder.nieuw && r.verder.open > 5 && r.verder.toeren > 1500, j);
    toets('zonder WebGL: getallen en uitleg, geen fout', !r.zonder.fout && r.zonder.t.some(t => /niet in 3D/.test(t)) && r.zonder.t.includes('km/h'), j);
    toets('geen fouten in de console', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log(fouten ? '\nbproef-rontgen: ' + fouten + ' fout(en)' : '\nbproef-rontgen: alles goed'); process.exit(fouten ? 1 : 0);
})().catch(e => { console.log('  FOUT  proef brak af — ' + e.message); process.exit(1); });
