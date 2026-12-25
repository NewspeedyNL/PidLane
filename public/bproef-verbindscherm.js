// bproef-verbindscherm.js — het verbindscherm in stijl Glas (25-12-2026)
// De ring op de weg is de stand van het verbinden. Hij leest die uit wat eronder
// staat (:has() in pidlane-stijl.css), dus alleen een echte pagina kan zeggen of hij
// klopt: blauw en draaiend zolang de app zoekt, groen bij een vondst, oranje als de
// bestuurder iets moet doen. Daarnaast: met 125% tekst op 360 px valt niets weg.
// TEGENPROEF: twee mutaties in plmutate.sh (ring blijft blauw; kaart breekt niet af).
// Draaien vanuit public/:  node bproef-verbindscherm.js
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
function toets(naam, waar, uitleg) {
  console.log((waar ? '  ok  ' : '  FOUT ') + naam + (!waar && uitleg ? ' — ' + uitleg : ''));
  if (!waar) fouten++;
}
const GOED = 'rgb(95, 220, 155)', LET = 'rgb(255, 192, 92)';
(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  // Kleur en beweging van de ring die nu in beeld is, en wat er met 125% tekst buiten valt.
  const stand = (js) => app.ev(`(function(){ ${js};
    const o = document.getElementById('connOv'), ring = [...o.querySelectorAll('.fc-ring')].find(e => e.offsetParent), s = getComputedStyle(ring, '::after');
    const el = [...o.querySelectorAll('*')].filter(e => !e.closest('svg'));
    el.forEach(e => e.style.removeProperty('font-size'));
    el.map(e => [e, parseFloat(getComputedStyle(e).fontSize)]).forEach(([e, p]) => e.style.setProperty('font-size', p * 1.25 + 'px', 'important'));
    const mis = el.filter(e => e.offsetParent && !e.matches('.fc-land,.fc-ring,.fc-doos,#btLog *') && (e.getBoundingClientRect().right > 361 || (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0))).map(e => (e.id || e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 25));
    return { draait: s.animationName !== 'none', kleur: s.borderBottomColor, mis: mis, tekst: o.querySelector('#connActions').textContent }; })()`);
  const past = (naam, r) => toets(naam + ': niets valt buiten beeld', r.mis.length === 0, r.mis.join(' | '));
  try {
    await app.venster(360, 740);
    await app.ev(`document.getElementById('loginOv').classList.add('hidden'); document.getElementById('connOv').classList.remove('hidden'); 1`);
    let r = await stand(`PLStart.terugNaarKiezer()`);
    toets('stilstaand bij het kiezen van een adapter', !r.draait); past('adapter kiezen', r);
    r = await stand(`PLStart.kies('mxplus'); toggleConnDetails(); btDiagDevice('OBDLink MX+ 12345','00:04:3E:11:22:33',-61); btDiag('Socket mislukt','err')`);
    past('stappen en verbindingsdetails', r);
    r = await stand(`toggleConnDetails(); PLStart.begin(); PLStart.poging('Bluetooth Classic (SPP)', 1); PLStart.poging('Bluetooth zoeken in de buurt', 1)`);
    toets('de ring draait tijdens het zoeken', r.draait); past('zoeken', r);
    r = await stand(`PLStart.mislukt(); showConnError('Geen adapter gevonden. Staat Bluetooth aan?')`);
    toets('mislukt: oranje en stil', !r.draait && r.kleur === LET, r.kleur); past('mislukt', r);
    r = await stand(`toonKentekenStap(); document.getElementById('kentWizInput').value = 'AB-123-CD'`);
    toets('kenteken: opzoeken of overslaan', /Opzoeken en doorgaan/.test(r.tekst) && /Overslaan/.test(r.tekst)); past('kenteken', r);
    const LIJST = (net) => `_kentPoortKlaar = true; ['step1','step3','stepKent'].forEach(i => document.getElementById(i).style.display = 'none'); document.getElementById('step2').style.display = '';
      _gedetecteerdProtocol = ${net}; discoveredNetworks = plProtocolLijst(${net}); selectedNetwork = null; renderNetworkCards()`;
    r = await stand(LIJST(`{ id: '6', name: 'ISO 15765-4 CAN 11/500' }`));
    toets('protocol herkend: groen', r.kleur === GOED && /Gebruik: ISO/.test(r.tekst), r.kleur); past('protocol herkend', r);
    r = await stand(LIJST('null'));
    toets('niets herkend: oranje, en opnieuw scannen eerst', r.kleur === LET && /^\s*Opnieuw scannen/.test(r.tekst), r.kleur + ' ' + r.tekst); past('niets herkend', r);
    r = await stand(`toonAdapterStil()`);
    toets('adapter zwijgt: oranje', r.kleur === LET, r.kleur); past('adapter zwijgt', r);
    r = await stand(`resetToStep1(); PLStart.toonHulp()`);
    await app.ev(`appBack(); 1`);
    toets('de terugknop sluit de uitleg, het verbindscherm blijft', await app.ev(`!document.getElementById('startHulpOv') && !document.getElementById('connOv').classList.contains('hidden')`));
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\n' + (fouten ? 'bproef-verbindscherm: ' + fouten + ' FOUT' : 'bproef-verbindscherm: alles goed'));
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.log('  FOUT ' + (e && e.stack || e)); process.exit(1); });
