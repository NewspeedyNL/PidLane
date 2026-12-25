// ══════════════════════════════════════════════════════════════════
// bproef-inlogscherm.js — het inlogscherm is leeg tot je Geavanceerd opent (10-10-2026)
// ──────────────────────────────────────────────────────────────────
// WAAROM
// Het inlogscherm toonde onder de knoppen nog een account-link, versie,
// buildregel, website, handleiding en "Nieuwste versie laden". Nu staat dat
// achter Geavanceerd, naast "Wachtwoord vergeten?". De demoknop blijft wél
// staan: de Play-reviewnotitie belooft hem direct onder Inloggen.
//
// Gemeten in de browser, niet in de bron: of iets zichtbaar is beslist de CSS,
// en die draait alleen in een echte pagina.
//
// TEGENPROEF: plmutate.sh haalt de verbergregel uit pidlane.css; dan staat de
// voet er meteen en wordt deel 1 rood.
//
// Draaien vanuit public/:  node bproef-inlogscherm.js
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
  try {
    app = await startApp({ root: path.join(__dirname) });
  } catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  // Zichtbaar = er is een vak met hoogte, en geen voorouder op display:none.
  const zie = (sel) => app.ev(`(function(){ var e=document.querySelector(${JSON.stringify(sel)}); return !!e && e.getClientRects().length>0; })()`);
  try {
    await app.venster(412, 915);
    toets('geen JS-fouten tijdens de boot', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
    await app.ev(`document.getElementById('loginOv').classList.add('open'); document.getElementById('loginOv').style.display=''; true`);

    console.log('\n1. Dicht: alleen wat je nodig hebt om binnen te komen');
    toets('Inloggen staat er', await zie('#loginOv .mbtn.p'));
    toets('Wachtwoord vergeten staat er', await zie('#loginOv .lg-vergeten'));
    toets('Geavanceerd staat ernaast', await zie('#lgMeer'));
    toets('Try demo blijft zichtbaar (Play-reviewnotitie)', await zie('#btnDemoLogin'));
    toets('Nog geen account staat er direct (registreren niet achter Geavanceerd)', await zie('#loginOv .lg-nieuw'));
    toets('website en buildregel zijn weg', !(await zie('#loginOv .lg-foot')));
    toets('versie en Nieuwste versie laden staan er altijd (24-11-2026)', await zie('#loginVer') && await zie('#plFrisBtn') && /^v\d+\.\d+\.\d+$/.test(await app.ev(`document.getElementById('loginVer').textContent`)),
      await app.ev(`document.getElementById('loginVer').textContent`));
    toets('Geavanceerd zegt dat hij dicht is', await app.ev(`document.getElementById('lgMeer').getAttribute('aria-expanded') === 'false'`));

    console.log('\n2. Open');
    await app.ev(`document.getElementById('lgMeer').click(); true`);
    toets('website en handleiding verschijnen', await zie('#loginOv .lg-foot') && await zie('#lgHandleiding'));
    toets('Geavanceerd zegt dat hij open is', await app.ev(`document.getElementById('lgMeer').getAttribute('aria-expanded') === 'true'`));

    console.log('\n3. Weer dicht');
    await app.ev(`document.getElementById('lgMeer').click(); true`);
    toets('voet weer weg, versie en registreren blijven', !(await zie('#loginOv .lg-foot')) && await zie('#plFrisBtn') && await zie('#loginOv .lg-nieuw'));
    toets('het menu heeft de regel met het versienummer', await app.ev(`!!document.getElementById('kbVersie') && /^v\\d/.test(document.getElementById('kbVersieNr').textContent)`),
      await app.ev(`(document.getElementById('kbVersieNr')||{}).textContent`));
    toets('het verbindscherm heeft zijn eigen voet nog (geen lg-geav daar)', await app.ev(`!document.querySelector('#connOv .lg-geav')`));

    console.log('\n4. Stijl Glas (25-12-2026): past overal, en de oude tunnel rekent niet mee');
    await app.venster(360, 640);
    toets('360 px breed: niets steekt opzij uit', await app.ev(`(function(){ var o=document.getElementById('loginOv'); return o.scrollWidth <= o.clientWidth; })()`));
    toets('laag scherm: de bovenkant valt niet boven het beeld weg', await app.ev(`(function(){ var o=document.getElementById('loginOv'); o.scrollTop=0; return o.querySelector('.lg-logo').getBoundingClientRect().top >= 0; })()`));
    toets('en Nieuwste versie laden is met scrollen te bereiken', await app.ev(`(function(){ var o=document.getElementById('loginOv'); o.scrollTop=9999; return document.getElementById('plFrisBtn').getBoundingClientRect().bottom <= innerHeight; })()`));
    toets('de weg staat erachter', await zie('#loginOv .lg-land'));
    toets('de tunnel staat uit onder het inlogscherm', !(await zie('#lgWaveBg')));
    toets('de versieknop heeft een lijnicoon en geen emoji', await app.ev(`!!document.querySelector('#plFrisBtn svg') && document.getElementById('plFrisBtn').textContent.trim() === 'Nieuwste versie laden'`),
      await app.ev(`document.getElementById('plFrisBtn').textContent`));
    await app.ev(`document.getElementById('loginOv').classList.add('hidden'); document.getElementById('connOv').classList.remove('hidden'); true`);
    toets('en ook onder het verbindscherm (25-12-2026)', !(await zie('#lgWaveBg')) && await zie('#connOv .fc-land'));
    toets('geen JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally {
    await app.stop();
  }
  console.log('\n' + (fouten ? 'bproef-inlogscherm: ' + fouten + ' FOUT' : 'bproef-inlogscherm: alles goed'));
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.log('  FOUT ' + (e && e.stack || e)); process.exit(1); });
