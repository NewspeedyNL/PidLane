// ════════════════════════════════════════════════════════════════
// bproef-intro.js — de opstart-intro in de echte app
// ────────────────────────────────────────────────────────────────
// WAAROM DEZE PROEF BESTAAT
// test-intro.js toetst het besluit en de timers in node. Wat daar niet kan:
// of de CSS-tijdlijn echt afspeelt (een verschreven keyframe-naam laat het
// logo gewoon onzichtbaar, zonder fout), en of het vlak na afloop werkelijk
// niets meer afdekt. Dat laatste is de fout die de app onbruikbaar maakt:
// het donkere vlak staat al in de HTML vóór elk script.
//
// Onder automatisering slaat de intro zichzelf over (navigator.webdriver),
// zodat de andere browserproeven de app meten en niet de intro. Hier wordt
// hij daarom na de boot gericht gestart met PLIntro.start({forceer:true}).
//
// Draaien vanuit public/:  node bproef-intro.js
// ════════════════════════════════════════════════════════════════
'use strict';

const path = require('path');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}
const wacht = ms => new Promise(r => setTimeout(r, ms));

// Wat er ligt op het midden van het gebruikersnaamveld: het veld zelf, of
// iets van de intro.
const WAT_LIGT_ER = `(function(){
  var v = document.getElementById('loginUser');
  var r = v.getBoundingClientRect();
  var e = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
  if (!e) return 'niets';
  if (e.closest('#plIntro')) return 'intro';
  return e.id || e.tagName;
})()`;

// Zet elke animatie van de intro op `ms` na de start en houdt hem daar stil.
// Tot 31-10-2026 wachtte de proef op de wandklok (1,7 s, 2,9 s). Op een
// belaste CI-machine loopt de CSS-tijdlijn dan achter en las hij opaciteit 0
// (#657). Een verschreven keyframe-naam levert geen animatie op, dus die
// blijft hier rood: er valt niets te zetten en het logo staat op 0.
const OP = ms => `(function(){
  var n = 0;
  document.getAnimations().forEach(function (a) {
    var t = a.effect && a.effect.target;
    if (t && t.closest && t.closest('#plIntro')) { a.pause(); a.currentTime = ${ms}; n++; }
  });
  return n;
})()`;

(async () => {
  let app;
  try {
    app = await startApp({ root: __dirname });
  } catch (e) {
    if (e.message === 'GEEN_CHROMIUM') {
      console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]);
      process.exit(0);
    }
    throw e;
  }

  try {
    console.log('\n1. Na de boot dekt de intro niets af');
    toets('PLIntro is geladen', await app.ev(`typeof PLIntro === 'object' && typeof PLIntro.start === 'function'`));
    toets('overgeslagen onder automatisering — het vlak is verborgen',
      await app.ev(`document.getElementById('plIntro').hidden === true`));
    const eerst = await app.ev(WAT_LIGT_ER);
    toets('het gebruikersnaamveld is aan te tikken', eerst === 'loginUser', 'op die plek ligt: ' + eerst);

    console.log('\n2. Gericht gestart: hij speelt, en ligt over het inlogscherm');
    toets('start({forceer:true}) speelt', (await app.ev(`PLIntro.start({forceer:true})`)) === '');
    const tijdens = await app.ev(WAT_LIGT_ER);
    toets('tijdens het spelen ligt de intro erover', tijdens === 'intro', 'op die plek ligt: ' + tijdens);
    const n = await app.ev(OP(1700));
    toets('de intro speelt CSS-animaties af', n > 0, n + ' animaties');
    // Op 1,7 s moet het logo in beeld staan. Een verschreven keyframe-naam
    // geeft géén fout: het logo blijft dan op zijn begin-opaciteit 0 staan.
    const logo = await app.ev(`parseFloat(getComputedStyle(document.querySelector('#plIntro .pli-logo')).opacity)`);
    toets('op 1,7 s staat het logo in beeld', logo > 0.9, 'opaciteit ' + logo);
    // 26-12-2026 (uit het gebruik): de zwarte tegel en de getekende weg pasten niet op de foto.
    const los = await app.ev(`(function(){ const s=document.querySelector('#plIntro .pli-logo svg'), r=s.getBoundingClientRect();
      const vol=[...s.querySelectorAll('svg > :not(defs), svg > g > *')].filter(e=>{ const b=e.getBoundingClientRect(); return b.width>r.width*.97 && b.height>r.height*.97; }).length;
      const b=s.querySelector('.pli-ballon').getBoundingClientRect(); return { vol, weg:s.querySelectorAll('.pli-wegdek').length, midden:Math.abs((b.left+b.right)/2-innerWidth/2) }; })()`);
    toets('het logo staat los op de foto: geen tegel, geen tweede weg, en in het midden', los.vol === 0 && los.weg === 0 && los.midden < 3, JSON.stringify(los));
    const naam = await app.ev(`parseFloat(getComputedStyle(document.querySelector('#plIntro .pli-naam')).opacity)`);
    toets('op 1,7 s staat "PidLane" in beeld', naam > 0.5, 'opaciteit ' + naam);
    toets('onthouden voor deze sessie', await app.ev(`sessionStorage.getItem(PLIntro.SLEUTEL) === '1'`));

    // Korter en rustiger (14-11-2026): geen kaarten meer over de rijbaan, en
    // "PidLane" blijft staan tot de doorzoom op 2,45 s.
    toets('geen kaarten meer in de intro', await app.ev(`document.querySelectorAll('#plIntro .pli-kaart, #plIntro .pli-h').length === 0`));
    await app.ev(OP(2200));
    const naam2 = await app.ev(`parseFloat(getComputedStyle(document.querySelector('#plIntro .pli-naam')).opacity)`);
    toets('op 2,2 s staat "PidLane" nog in beeld', naam2 > 0.9, 'opaciteit ' + naam2);
    // Verbergen gaat op een timer van DUUR_MS (3,1 s), niet op de animatie: daar wel de klok
    for (let i = 0; i < 50 && !(await app.ev(`document.getElementById('plIntro').hidden === true`)); i++) await wacht(200);
    toets('na afloop verborgen', await app.ev(`document.getElementById('plIntro').hidden === true`));
    const na = await app.ev(WAT_LIGT_ER);
    toets('na afloop is het veld weer aan te tikken', na === 'loginUser', 'op die plek ligt: ' + na);

    console.log('\n3. Eén tik en hij is weg');
    await app.ev(`PLIntro.start({forceer:true})`);
    await wacht(400);
    await app.ev(`document.elementFromPoint(innerWidth/2, innerHeight/2)
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles:true, cancelable:true }))`);
    await wacht(450);
    toets('binnen een halve seconde verborgen', await app.ev(`document.getElementById('plIntro').hidden === true`));
    const naTik = await app.ev(WAT_LIGT_ER);
    toets('en het veld is weer aan te tikken', naTik === 'loginUser', 'op die plek ligt: ' + naTik);

    const eigen = app.fouten.filter(f => /PLIntro|plIntro|pli-/.test(f));
    toets('geen fouten uit de intro in de console', eigen.length === 0, eigen.join(' | '));
  } finally {
    await app.stop();
  }

  console.log('\n' + (fouten ? fouten + ' FOUT' : 'allemaal goed'));
  process.exit(fouten ? 1 : 0);
})().catch(e => { console.log('  FOUT ' + e.message); process.exit(1); });
