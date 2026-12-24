// ═══════════════════════════════════════════════════════════════
// bproef-naamfouten.js — drie plekken die op een niet-bestaande naam klapten
// ───────────────────────────────────────────────────────────────
// Gevonden op 24-12-2026 met een statische controle. Een naam die nergens
// bestaat geeft pas een fout als de regel draait, dus dit draait ze:
//   1. PLOpstart.vraagKenteken(): "Welke auto is dit?" kwam nooit;
//   2. runDeepDiag(): eindigde altijd met een ReferenceError;
//   3. PLRemote.shareStart(): stuurde nooit mee welke auto het is.
// Draaien vanuit public/:  node bproef-naamfouten.js
// ═══════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}

(async function () {
  const app = await startApp({ root: __dirname });
  try {
    console.log('\n1. De kentekenvraag bij een onbekende auto');
    const k = JSON.parse(await app.ev(`(function(){
      const u={};
      try{ PLOpstart.vraagKenteken(); u.open=document.querySelectorAll('#plOpKent').length;
        PLOpstart.vraagKenteken(); u.dubbel=document.querySelectorAll('#plOpKent').length;
        document.getElementById('plOpKentNee').click(); u.dicht=document.querySelectorAll('#plOpKent').length;
        PLOpstart.vraagKenteken(); u.weer=document.querySelectorAll('#plOpKent').length;
        document.getElementById('plOpKentNee').click(); }catch(e){ u.fout=String(e); }
      return JSON.stringify(u); })()`));
    toets('de vraag komt, maar één keer tegelijk, en na Later kan hij opnieuw', !k.fout && k.open === 1 && k.dubbel === 1 && k.dicht === 0 && k.weer === 1, JSON.stringify(k));

    console.log('\n2. De diepe storingsanalyse loopt tot het eind');
    const d = JSON.parse(await app.ev(`(async function(){
      const u={}, meet=PLVerzamel.meet, blok=PLVerzamel.promptBlok, aan=PLVerzamel.aanlevering, api=window.apiFetch;
      const doos=document.createElement('div'); doos.innerHTML='<textarea id="dd_probleem">trilt stationair</textarea><div id="dd_result"></div>';
      const vrij=!document.getElementById('dd_probleem'); if(vrij) document.body.appendChild(doos); else document.getElementById('dd_probleem').value='trilt stationair';
      PLVerzamel.meet=async function(){ return { ai:true, sam:{}, sec:1, rijSec:0 }; };
      PLVerzamel.promptBlok=function(){ return ''; }; PLVerzamel.aanlevering=function(){ return {}; };
      apiFetch=async function(){ u.gevraagd=true; return 'MOGELIJKE OORZAAK\\nProefantwoord'; };
      try{ await runDeepDiag(); u.klaar=true; u.tekst=/Proefantwoord/.test((document.getElementById('dd_result')||{}).textContent||''); }catch(e){ u.fout=String(e); }
      PLVerzamel.meet=meet; PLVerzamel.promptBlok=blok; PLVerzamel.aanlevering=aan; apiFetch=api; if(vrij) doos.remove();
      return JSON.stringify(u); })()`));
    toets('het antwoord staat er en er volgt geen fout', d.gevraagd && d.tekst && d.klaar && !d.fout, JSON.stringify(d));

    console.log('\n3. Delen zegt om welke auto het gaat');
    const r = JSON.parse(await app.ev(`(async function(){
      const u={ lijven:[] }, f=window.plFetch, t=window.APP_TOKEN, vi=vehicleInfo;
      window.APP_TOKEN='proef';
      plFetch=async function(p,o){ if(p==='/session/create') u.lijven.push(o.json); return { ok:false, status:503, json:async function(){ return { error:'proef' }; } }; };
      try{
        vehicleInfo={ merk:'MAZDA', model:'CX-5', kenteken:'XX999X', vin:'JMZPROEF000000001' }; await PLRemote.shareStart();
        vehicleInfo={}; await PLRemote.shareStart();
      }catch(e){ u.fout=String(e); }
      vehicleInfo=vi; plFetch=f; window.APP_TOKEN=t;
      return JSON.stringify(u); })()`));
    toets('merk en model gaan mee', !r.fout && r.lijven.length === 2 && r.lijven[0].vehicle === 'MAZDA CX-5', JSON.stringify(r));
    toets('kenteken en VIN gaan niet mee', r.lijven.length === 2 && !/XX999X|JMZPROEF/.test(JSON.stringify(r.lijven)), JSON.stringify(r));
    toets('TEGENPROEF: een onbekende auto blijft leeg', r.lijven.length === 2 && r.lijven[1].vehicle === null, JSON.stringify(r));
  } finally { await app.stop(); }
  console.log(fouten ? 'bproef-naamfouten: ' + fouten + ' FOUT' : 'bproef-naamfouten: alles goed');
  process.exit(fouten ? 1 : 0);
})().catch(function (e) { console.log('  FOUT  proef brak af — ' + (e && e.message || e)); process.exit(1); });
