// bekijk.js — schermbeelden om het uiterlijk te beoordelen: elk scherm op 412 en 360 px breed, met 100 en 125% tekst.
//   node ontwerp/bekijk.js <map> [scherm …]      zonder naam: alle schermen
// Een scherm erbij is een regel in SCHERMEN. Geen test: hij oordeelt niet, hij meldt alleen tekst die niet past.
const fs = require('fs'), path = require('path');
const { startApp } = require('../plbrowser.js');
const SCHERMEN = {
  home: `backToDoors();goHome()`,
  meer: `backToDoors();goHome();['kbAccount','kbGarage','kbVriend','admGroupBtn'].forEach(function(i){document.getElementById(i).style.display=''});toggleKebab()`,
  alle: `goHome();openDoor('alle')`,
  live: `PLNav.tab('live')`,
  rapporten: `PLNav.tab('rapporten')`
};
const map = process.argv[2], namen = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(SCHERMEN);
if (!map || namen.some(n => !SCHERMEN[n])) { console.log('gebruik: node ontwerp/bekijk.js <map> [' + Object.keys(SCHERMEN).join(' ') + ']'); process.exit(1); }
const rust = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(map, { recursive: true });
  const app = await startApp({ root: path.join(__dirname, '../public'), zonderTestrun: true, rustMs: 1200 });
  try {
    // Zonder inlog haalt PLNav de balk steeds weg; hier houden we hem vast.
    await app.ev(`document.getElementById('loginOv').classList.add('hidden');document.getElementById('lgWaveBg').style.display='none';setInterval(function(){document.body.classList.add('pl-nav-aan');var b=document.getElementById('bronBanner');if(b)b.style.display='none'},5);1`);
    for (const naam of namen) for (const [b, h] of [[412, 915], [360, 740]]) for (const f of [1, 1.25]) {
      await app.venster(b, h);
      await app.ev(`closeKebab();try{closeReportsOverview()}catch(e){console.warn(e)}${SCHERMEN[naam]};1`);
      await rust(400);
      const breed = await app.ev(`(function(){var l=[].filter.call(document.body.querySelectorAll('*'),function(e){return e.getClientRects().length&&!e.closest('svg')}).map(function(e){return [e,parseFloat(getComputedStyle(e).fontSize),e.style.fontSize]});
        if(${f}>1)l.forEach(function(x){x[0].style.setProperty('font-size',x[1]*${f}+'px','important')});window._terug=l;
        return l.filter(function(x){var e=x[0];return e.clientWidth>0&&[].some.call(e.childNodes,function(n){return n.nodeType===3&&n.nodeValue.trim()})&&e.scrollWidth>e.clientWidth+2}).slice(0,6).map(function(x){return x[0].id||String(x[0].className)||x[0].tagName})})()`);
      await rust(120);
      const uit = naam + '-' + b + '-' + f * 100 + '.png';
      await app.schermafdruk(path.join(map, uit));
      await app.ev(`_terug.forEach(function(x){x[0].style.fontSize=x[2]});1`);
      console.log(uit + (breed.length ? '  past niet: ' + breed.join(', ') : ''));
    }
  } finally { await app.stop(); }
})().catch(e => { console.error(e); process.exit(1); });
