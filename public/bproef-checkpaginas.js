// ══════════════════════════════════════════════════════════════════
// bproef-checkpaginas.js — de checkpagina's in stijl Glas (25-12-2026)
// ──────────────────────────────────────────────────────────────────
// Eén opmaak (PLCheck) voor Onderhoud, Accu, Klaar voor vertrek, Wintercheck en
// Diensten: het kruisje is te raken, de ring toont de uitslag, en met 125%
// tekst op 360 px valt er niets weg.
// Draaien vanuit public/:  node bproef-checkpaginas.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
(async () => {
  let app;
  try { app = await startApp({ root: __dirname }); }
  catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  try {
    await app.venster(360, 740);
    await app.ev(`document.getElementById('loginOv').classList.add('hidden'); (document.getElementById('bronBanner') || document.createElement('i')).remove(); window.showToast = function () {};
      PLVerzamel.meet = async function () { return { ai: true, sam: {}, sec: 10 }; }; PLVerzamel.promptBlok = function () { return ''; }; PLVerzamel.aanlevering = function () { return null; }; 'ok'`);
    const uit = (id) => app.ev(`document.getElementById('${id}').style.display = 'none'; 'ok'`);
    // De testbalk (#bronBanner) schuift het kruisje omlaag en komt vanzelf terug; op het echte adres is hij er niet.
    const raak = (id) => app.ev(`(function(){ (document.getElementById('bronBanner') || document.createElement('i')).remove(); var x = document.querySelector('#${id} .fc-x[aria-label="Sluiten"]'), b = x.getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!e && x.contains(e); })()`);
    const kleur = (id) => app.ev(`(function(){ var r = getComputedStyle(document.querySelector('#${id} .fc-ring')), k = function(n){ return r.getPropertyValue(n).trim(); }, z = k('--g-k'); return z === k('--g-beeldgoed') ? 'groen' : z === k('--g-beeldlet') ? 'oranje' : z === k('--g-beeldfout') ? 'rood' : 'rust'; })()`);
    const past = async (id) => { const over = await app.ev(`(function(){ var l = [].slice.call(document.querySelectorAll('#${id} *')).filter(function(e){ return e.getClientRects().length && !e.closest('svg'); });
        l.map(function(e){ return [e, parseFloat(getComputedStyle(e).fontSize)]; }).forEach(function(p){ p[0].style.setProperty('font-size', p[1] * 1.25 + 'px', 'important'); });
        return l.filter(function(e){ return !e.matches('.fc-land,.fc-ring,.fc-doos,.g-in') && (e.getBoundingClientRect().right > innerWidth + 1 || (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)); }).map(function(e){ return e.className || e.tagName; }).slice(0, 4).join(', '); })()`);
      toets(id + ': past op 360 px met 125% tekst', over === '', over); };

    console.log('\n1. Elke pagina: het kruisje vrij, alles past');
    for (const [open, id] of [['openOnderhoud()', 'onderhoudDash'], ['openEVCheck()', 'evDash'], ['openLangeRit()', 'langeRitDash'], ['openClimateCheck()', 'climateDash'], ['PLDienst.open()', 'dienstVenster']]) {
      await app.ev(open + "; 'ok'");
      toets(id + ': het kruisje ligt niet onder de bovenbalk', await raak(id));
      await past(id); await uit(id);
    }

    console.log('\n2. De ring is de uitslag');
    const rit = async (antwoord) => { await app.ev(`window.apiFetch = apiFetch = async function () { return ${JSON.stringify(antwoord)}; }; openLangeRit(); 'ok'`); await app.ev('runLangeRitTech()', { await: true }); return kleur('langeRitDash'); };
    toets('no-go: rood', (await rit('GO / NO-GO: NO-GO, eerst de koeling\nADVIES: niet rijden')) === 'rood');
    toets('go: groen', (await rit('GO / NO-GO: GO\nADVIES: goede reis')) === 'groen');
    toets('TEGENPROEF: geen duidelijk oordeel, dan geen kleur', (await rit('Dat is niet te zeggen.')) === 'rust');
    await uit('langeRitDash');
    await app.ev(`openClimateCheck(); pidVals['0105'] = 44; _climateData.t0 = Date.now(); _climateData.duur = 600; climateRenderLive(); 'ok'`);
    toets('opwarmen: 44 °C is een halve ring', await app.ev(`(function(){ var r = document.querySelector('#climateDash .fc-ring'); return r.querySelector('b').textContent === '44' && r.style.getPropertyValue('--g-deel') === '50%'; })()`));
    await app.ev(`climateRenderResult({ eindCoolant: 70, tijd88: null, voltKoud: 11.7, accu: 'zwak', oordeel: 'Thermostaat blijft open', kleur: 'rood' }, ''); 'ok'`);
    toets('wintercheck, thermostaat fout: rood', (await kleur('climateDash')) === 'rood');
    await past('climateDash');
    await uit('climateDash');

    console.log('\n3. Rit-analyse, fasekeuze en keuzevensters (25-12-2026)');
    await app.ev(`openRitAnalyse('10min'); ritFaseStatus = { 0: 'ok', 1: 'let' }; ritRingBij(); 'ok'`);
    toets('rit-analyse: het kruisje is vrij', await raak('ritDash'));
    toets('elke fase een regel, de afwijking in woorden', await app.ev(`(function(){ var r = document.querySelectorAll('#ritFasen .rit-fase'); return r.length === RIT_FASEN.length && /afwijking/.test(r[1].textContent) && !/afwijking/.test(r[0].textContent); })()`));
    await past('ritDash'); await uit('ritDash');
    const keuze = await app.ev(`(async function(){ var p = pickOnderdelen('Welke fases?', [{ key: 'a', label: 'A' }, { key: 'b', label: 'B', sub: '2 min' }, { key: 'c', label: 'C' }, { key: 'd', label: 'D' }]);
      var ov = document.querySelector('#poList').closest('.plc-ov'); ov.querySelector('[data-k="b"]').click(); var r = ov.querySelector('.fc-ring');
      var stand = r.querySelector('b').textContent + ' ' + r.style.getPropertyValue('--g-deel'); ov.querySelector('#poRun').click(); return stand + ' ' + (await p).join(''); })()`, { await: true });
    toets('fasekeuze: de ring telt mee en alleen het gekozene gaat door', keuze === '3 75% acd', keuze);
    for (const [open, id] of [['openProefritKeuze()', 'proefritKeuzeModal'], ['openKoopKeuze()', 'koopKeuzeModal'], ['showBandenInfo()', 'bandenInfoModal'], ['showRitFocusModal()', 'ritFocusModal']]) {
      await app.ev(open + "; 'ok'"); if (id !== 'ritFocusModal') toets(id + ': het kruisje is vrij', await raak(id)); await past(id); await uit(id);
    }
    console.log('\n4. De koopcheck in de schil');
    await app.ev(`startChoice('lease'); 'ok'`);
    toets('lease: eigen kop, eigen blok, eigen knop', await app.ev(`document.getElementById('koopHeaderTitle').textContent === 'Lease Teruggave' && document.getElementById('koopLeaseBlok').offsetHeight > 0 && document.getElementById('koopInkoopBlok').offsetHeight === 0 && /Lease-check/.test(document.getElementById('koopBtn').textContent) && !!document.querySelector('#koopHeaderIcon svg')`));
    await app.ev(`setKoopRit('ja'); setKoopRitDuur('10min'); 'ok'`);
    toets('de gekozen proefrit licht op', await app.ev(`[].slice.call(document.querySelectorAll('#pane-koop .plc-keus-knop.aan')).map(function(b){ return b.dataset.r; }).join('+') === 'ja+10min'`));
    toets('de weg loopt niet buiten beeld: niet zijwaarts te schuiven', await app.ev(`(function(){ var t = document.querySelector('.tb'); t.scrollLeft = 50; var x = t.scrollLeft; t.scrollLeft = 0; return getComputedStyle(t).overflowX === 'hidden' && !!t.offsetWidth && x <= 50; })()`));
    toets('de bovenbalk van de app blijft staan', await app.ev(`getComputedStyle(document.querySelector('.topbar')).visibility === 'visible'`));
    await past('pane-koop');
    console.log('\n5. Brede controle en Sensoren controleren');
    await app.ev(`demoMode = true; supportedPIDs = new Set(['010C', '0105', '0142', '010D']); window.__h = function (a, b) { return Array(40).fill(0).map(function (x, i) { return { t: Date.now() - 40000 + i * 1000, v: a + (b - a) * (i % 8) / 7 }; }); };
      var sh = { '010C': __h(780, 820), '0105': __h(86, 91), '0142': __h(13.9, 14.1) }, rh = { '010C': __h(1200, 2800), '0105': __h(90, 117), '010D': __h(20, 90) };
      openAnalysis('check'); _tc.stil = { sam: PLVerzamel.vanBron({ hist: sh, pids: Object.keys(sh) }), hist: sh, sec: 40, rijSec: 0, ts: Date.now() }; _tc.rij = { sam: PLVerzamel.vanBron({ hist: rh, pids: Object.keys(rh) }), hist: rh, sec: 40, rijSec: 40, ts: Date.now() }; tcTeken(); 'ok'`);
    const tel = JSON.parse(await app.ev(`JSON.stringify({ ring: document.getElementById('tcRing').className, n: document.querySelector('#tcRing b').textContent, ok: document.getElementById('csOk').textContent, fout: document.getElementById('csBad').textContent, cats: _tcCats().length })`));
    toets('117 °C koelwater: de ring is rood en telt wat goed is', /rood/.test(tel.ring) && tel.n === tel.ok && +tel.fout === 1 && +tel.ok >= 1 && +tel.ok < tel.cats, JSON.stringify(tel));
    await past('pane-check');
    await app.ev(`preAnalysisCheck = async function () { return true; }; openAnalysis('basiccheck'); startBasicCheck(); 'ok'`);
    await new Promise((r) => setTimeout(r, 900));
    toets('tijdens de test: de ring telt de afgeronde tests', await app.ev(`document.querySelector('#bscRing small').textContent === 'van ' + _bscState.list.length + ' afgerond' && document.getElementById('btnBasic').style.display === 'none'`));
    await app.ev(`(function(){ var l = _bscState.list; ['ok', 'ok', 'twijfel'].forEach(function (st, i) { _bscState.stand[l[i].id].st = st; _bscState.stand[l[i].id].v = 1; }); bscStop(false); })(); 'ok'`);
    toets('na afloop: 2 van 3 groen, met twijfel oranje', await app.ev(`document.querySelector('#bscRing b').textContent === '2' && /van 3 groen/.test(document.getElementById('bscRing').textContent) && /oranje/.test(document.getElementById('bscRing').className)`), await app.ev(`document.getElementById('bscRing').outerHTML`));
    await past('pane-basiccheck'); await app.ev(`demoMode = false; 'ok'`);
    console.log('\n6. AI-Monteur, Foutcodes, Brandstof en de AI-uitslag');
    await app.ev(`demoMode = true; openAnalysis('diag'); ensurePIDsActive = async function () {}; document.getElementById('diagDesc').value = 'x';
      demo = function () { return 5; }; pidVals['0106'] = 5; pidVals['0107'] = 5;
      apiFetch = async function () { return JSON.stringify([{ naam: 'Valse "lucht"', kans: 'hoog', uitleg: 'u', check_pids: ['0106', '0107'], check_waarden: { '0106': { min: -100, max: 100 }, '0107': { min: 90, max: 100 } } }]); };
      findCauses(true); 'ok'`);
    await new Promise((r) => setTimeout(r, 700));
    toets('de ring telt de oorzaken', await app.ev(`document.querySelector('#diagRing b').textContent === '1'`));
    await app.ev(`document.querySelector('.cause-card').click(); 'ok'`); await new Promise((r) => setTimeout(r, 700));
    const vd = JSON.parse(await app.ev(`JSON.stringify({ r: document.querySelector('#verdictBox .fc-ring').className, t: document.querySelector('#verdictBox .fc-ring').textContent })`));
    toets('één sensor wijkt af: de uitslag is een oranje ring die er 1 telt', /oranje/.test(vd.r) && /^1van [23]$/.test(vd.t), JSON.stringify(vd));
    await past('pane-diag');
    await app.ev(`openAnalysis('dtc'); dtcCodes = []; renderDTC(); 'ok'`);
    toets('geen codes: groene ring', await app.ev(`/groen/.test(document.getElementById('dtcRing').className)`));
    await app.ev(`dtcCodes = ['P0171', 'P0420']; renderDTC(); 'ok'`);
    toets('twee codes: de ring telt ze en is niet groen', await app.ev(`document.querySelector('#dtcRing b').textContent === '2' && !/groen/.test(document.getElementById('dtcRing').className)`));
    await past('pane-dtc');
    await app.ev(`dtcCodes = []; openAnalysis('fuel'); renderFuelGauges([{ name: 'a', unit: '%', desc: '', ok: [0, 5], val: 9, status: 'bad' }, { name: 'b', unit: '%', desc: '', ok: [0, 5], val: 2, status: 'ok' }, { name: 'c', unit: '%', desc: '', ok: null, val: 2, status: 'ok' }]); 'ok'`);
    toets('een sensor zonder referentie telt niet als goed', await app.ev(`document.getElementById('fuelRing').textContent === '1van 2 goed'`), await app.ev(`document.getElementById('fuelRing').textContent`));
    await past('pane-fuel');
    await app.ev(`activateAIPane(); renderAIText('SAMENVATTING\\nLet op: laat dit binnenkort nakijken.', document.getElementById('aiContent')); 'ok'`);
    toets('de AI-uitslag: oranje ring en één knop naar het rapport', await app.ev(`/oranje/.test(document.querySelector('#aiContent .fc-ring').className) && document.querySelectorAll('#aiContent button').length === 1`), await app.ev(`document.getElementById('aiContent').innerHTML.slice(0, 300)`));
    await past('pane-ai'); await app.ev(`demoMode = false; 'ok'`);
    console.log('\n7. Rit-monitorvenster, diepe analyse en PID-recorder');
    const vrij = (id, kies) => app.ev(`(function(){ (document.getElementById('bronBanner') || document.createElement('i')).remove(); const k = document.querySelector('#${id} ${kies}'), r = k.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && k.contains(e); })()`);
    await app.ev(`demoMode = true; PLMon._order = ['TEST:ECT_HOOG']; PLMon.events = { 'TEST:ECT_HOOG': { code: 'Koelwater te heet', count: 1, redenen: ['117'], fasen: {}, laatste: Date.now() } }; openMonitorView(); 'ok'`);
    toets('één ernstige melding: de ring telt 1 en is rood', await app.ev(`document.querySelector('#monTel b').textContent === '1' && /rood/.test(document.getElementById('monTel').className)`));
    toets('het kruisje van de rit-monitor ligt vrij', await vrij('monVenster', '.fc-x'));
    await past('monVenster'); await app.ev(`PLMon._order = []; PLMon.events = {}; monVensterSluit(); openDeepDiag(); 'ok'`);
    toets('diepe analyse: de ring wijst vraag 1 aan en het kruisje ligt vrij', await app.ev(`document.getElementById('ddProgTxt').textContent === '1'`) && await vrij('deepDiagOv', '.fc-x'));
    await app.ev(`document.getElementById('dd_probleem').value = 'x'; ddNext(); 'ok'`);
    toets('Volgende: vraag 2, met een knop terug', await app.ev(`document.getElementById('ddProgTxt').textContent === '2' && document.getElementById('ddPrev').offsetWidth > 0`));
    await past('deepDiagOv'); await app.ev(`closeDeepDiag(); openPidRecorder(); 'ok'`);
    toets('PID-recorder: het kruisje ligt vrij', await vrij('pidRecOv', '.fc-x'));
    await past('pidRecOv'); await app.ev(`closePidRecorder(); demoMode = false; 'ok'`);
    console.log('\n8. Vragen vooraf');
    await app.ev(`_plVoorvragenAan = () => true; window._srUseContext = null; window._plMeetcontext = null; plVoorAnalyse(true).then(function (r) { window.__voor = r; }); 'ok'`);
    toets('een antwoord aantikken verplaatst de keuze', await app.ev(`(function(){ const k = document.querySelectorAll('#srCtxAsk .pl-vk[data-vraag="_rap"]'); k[1].click(); return k[1].classList.contains('on') && !k[0].classList.contains('on') && getComputedStyle(k[1]).backgroundColor !== getComputedStyle(k[0]).backgroundColor; })()`));
    await past('srCtxAsk');
    await app.ev(`document.querySelector('#srCtxAsk .fc-x').click(); 'ok'`); await new Promise(r => setTimeout(r, 50));
    toets('het kruisje annuleert, en start dus geen analyse', await app.ev(`!!window.__voor && window.__voor.geannuleerd === true`));
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally { await app.stop(); }
  console.log('\nbproef-checkpaginas: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})();
