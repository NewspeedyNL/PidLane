// ══════════════════════════════════════════════════════════════════
// bproef-thuis.js — het startscherm in de echte app (PLThuis, 06-11-2026)
// ──────────────────────────────────────────────────────────────────
// test-thuis.js toetst de kern. Dit toetst de koppeling: dat de held de
// toestand van de app volgt (geen adapter → Verbind, demo → Check, verbonden
// en gecheckt → Naar Live), dat de chips uit pidVals lezen, dat de
// winterkaart in laag 2 staat, dat Expert op afstand van Home weg is en in
// het verbindscherm en Meer staat, en dat een bewaarde indeling voor een
// klant in het account landt zonder de andere voorkeuren te wissen.
//
// Draaien vanuit public/:  node bproef-thuis.js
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
  const wacht = async (expr, ms) => {
    for (let i = 0; i < (ms || 6000) / 100; i++) { if (await app.ev(expr)) return true; await new Promise(r => setTimeout(r, 100)); }
    return false;
  };
  const zicht = id => `(function(){ const e=document.getElementById('${id}'); return !!e && !e.closest('[hidden]') && e.getClientRects().length > 0; })()`;

  try {
    console.log('\n── 1. zonder adapter ──');
    toets('geen JS-fouten tijdens de boot', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
    await app.ev(`plDemoZonderLogin(); 'ok'`);
    await new Promise(r => setTimeout(r, 2500));
    // De demo zonder login opent eerst de autokeuze; die dicht, en naar Home zoals "Verder zonder adapter".
    await app.ev(`(function(){ const m=document.getElementById('demoCarModal'); if(m) m.style.display='none'; demoMode=false; connected=false; goHome(); PLThuis.teken(); return 'ok'; })()`);
    toets('Home staat in beeld', await wacht(`!document.getElementById('welcomeScreen').classList.contains('hidden')`, 5000));
    toets('de held staat er, met "Verbind adapter" als enige hoofdknop',
      await wacht(`${zicht('plVerbindBtn')} && !${zicht('plCheckBtn')} && !${zicht('plLiveBtn')}`),
      await app.ev(`document.getElementById('plThuisHeld') ? document.getElementById('plThuisHeld').textContent.slice(0,160) : 'geen held'`));
    // Niet het attribuut maar wat je ziet: zonder de CSS-regel voor [hidden] stonden alle drie er.
    toets('precies één hoofdknop is echt zichtbaar', await app.ev(`[...document.querySelectorAll('#plThuisHeld .th-cta')].filter(b => b.getClientRects().length > 0 && b.offsetHeight > 0).length === 1`));
    toets('de pil zegt dat er geen adapter is', await app.ev(`document.getElementById('plThuisPil').dataset.t === 'geen'`));
    toets('Expert op afstand staat niet meer op Home', await app.ev(`!document.getElementById('plExpert') && !/Ik ben de expert/.test(document.getElementById('wmDoors').textContent)`));
    toets('…maar wel in Meer en in het verbindscherm',
      await app.ev(`!!document.querySelector('#kebabMenu #plExpertDeel') && !!document.querySelector('#kebabMenu #plExpertOntvang') && !!document.querySelector('#connActions [onclick*="expert(\\'deel\\')"]') && !!document.querySelector('#connActions [onclick*="openExpert"]')`));
    toets('de oude kaarten (Mijn voertuigen, Niet in de auto?) staan niet meer los in beeld', !(await app.ev(zicht('plZonderKaart'))) && !(await app.ev(zicht('plGarageKaart'))));
    toets('de winterkaart hangt in laag 2 (Voor jou nu)', await app.ev(`!!document.querySelector('#plThuisNu #plWinterKaart')`));
    await app.ev(`PLThuis.verbind(); 'ok'`);
    toets('Verbind adapter opent het verbindscherm', await wacht(`!document.getElementById('connOv').classList.contains('hidden')`, 3000));
    await app.ev(`closeConnOv(); 'ok'`);

    console.log('\n── 2. verbonden ──');
    const live = await app.ev(`(async function(){
      connected = true; demoMode = false;
      pidVals['0142'] = 14.1; pidVals['0105'] = 42;
      const echt = PLOpstart.checkVandaag; PLOpstart.checkVandaag = () => false;
      PLThuis.teken(); await new Promise(r => setTimeout(r, 1200));   // de tellers lopen eerst op (PLWow)
      const r1 = { check: !document.getElementById('plCheckBtn').hidden, verbind: !document.getElementById('plVerbindBtn').hidden,
        chips: [...document.querySelectorAll('#plThuisChips .th-chip')].map(x => x.dataset.k + '=' + x.querySelector('b').textContent).join(' '),
        nu: (document.querySelector('#plThuisNuKaart .th-nu') || {}).textContent || '', pil: document.getElementById('plThuisPil').dataset.t };
      PLOpstart.checkVandaag = () => true; PLThuis.teken(); await new Promise(r => setTimeout(r, 50));
      r1.live = !document.getElementById('plLiveBtn').hidden && document.getElementById('plCheckBtn').hidden;
      PLOpstart.checkVandaag = echt; connected = false; delete pidVals['0142']; delete pidVals['0105']; PLThuis.teken();
      return r1;
    })()`);
    toets('verbonden zonder check vandaag: Check mijn auto, geen Verbind', live.check && !live.verbind && live.pil === 'verbonden', JSON.stringify(live));
    toets('de chips lezen pidVals: 14,1 V en 42°', /volt=14,1 V/.test(live.chips) && /koel=42°/.test(live.chips), live.chips);
    toets('met koude motor zegt Voor jou nu dat de motor nog koud is', /Motor nog koud/.test(live.nu), live.nu);
    toets('na de check van vandaag: Naar Live', live.live, JSON.stringify(live));

    console.log('\n── 3. startscherm aanpassen (geen klant: op dit toestel) ──');
    await app.ev(`document.getElementById('kbThuis').click(); 'ok'`);
    toets('Meer → Startscherm aanpassen opent de editor', await wacht(zicht('plThuisOv'), 3000));
    const aanpas = await app.ev(`(async function(){
      PLThuis._blok('alle', true);
      PLThuis._snel('voorbereiding', false);
      PLThuis._schuif('blok', 1, -1);            // Snel naar boven Voor jou nu
      await PLThuis._bewaar();
      const ls = JSON.parse(localStorage.getItem('pl_thuis') || 'null');
      const orde = id => Number(document.querySelector('#plThuisBlokken [data-blok="' + id + '"]').style.order);
      return { ls: ls && ls.l, alle: !document.getElementById('plThuisAlle').hidden, tegels: [...document.querySelectorAll('#plThuisTegels [data-snel]')].map(x => x.dataset.snel),
        snelVoorNu: orde('snel') < orde('nu'), dicht: document.getElementById('plThuisOv').hidden };
    })()`);
    toets('bewaard op dit toestel, editor dicht', Array.isArray(aanpas.ls) && aanpas.ls.indexOf('b:alle') >= 0 && aanpas.dicht, JSON.stringify(aanpas));
    toets('Alle functies staat nu op Home, Voorbereiden niet meer', aanpas.alle && aanpas.tegels.indexOf('voorbereiding') < 0 && aanpas.tegels.length === 3, JSON.stringify(aanpas.tegels));
    toets('de volgorde volgt de keuze: Snel naar boven Voor jou nu', aanpas.snelVoorNu, JSON.stringify(aanpas));
    toets('een tik op een Snel-tegel opent de wizard op zijn tak', await app.ev(`(function(){ let t=null; const e=PLWizard.open; PLWizard.open=x=>{t=x;}; document.querySelector('#plThuisTegels [data-snel="storing"]').click(); PLWizard.open=e; return t==='storing'; })()`));

    console.log('\n── 4. een klant: de indeling gaat naar het account, de rest blijft ──');
    const klant = await app.ev(`(async function(){
      const gestuurd = []; const echt = window.plFetch;
      window.plFetch = async function(pad, o){
        if (String(pad).indexOf('/klant/platform') < 0) return echt(pad, o);
        const b = (o && o.json) || {}; gestuurd.push(b);
        const d = b.actie === 'voorkeuren' ? { ok:true, voorkeur:{ druk:'psi' } } : b.actie === 'voorkeuren_opslaan' ? { ok:true, voorkeur:b.voorkeur } : { ok:true };
        return { ok:true, status:200, json: async () => d };
      };
      window.currentUser = { user:'k@voorbeeld.nl', role:'klant', label:'K' };
      try {
        PLThuis.aanpassen(); PLThuis._basis('kenner'); await PLThuis._bewaar();
      } finally { window.plFetch = echt; }
      const opslaan = gestuurd.filter(x => x.actie === 'voorkeuren_opslaan').pop();
      return { opslaan: opslaan && opslaan.voorkeur, huidig: PLVoorkeur.huidig() };
    })()`);
    toets('bewaren stuurt thuis mee, en de bestaande voorkeur (druk psi) blijft staan',
      !!klant.opslaan && Array.isArray(klant.opslaan.thuis) && klant.opslaan.thuis.indexOf('p:kenner') >= 0 && klant.opslaan.druk === 'psi', JSON.stringify(klant));
    toets('de app leest daarna de indeling uit het account', await app.ev(`document.querySelectorAll('#plThuisTegels [data-snel="live"]').length === 1`));

    // 26-12-2026: de basis is ook het niveau van de app.
    const niv = await app.ev(`(async function(){
      const was = window.currentUser; window.currentUser = null;
      const u = [], zie = () => PLNav.niveau() + ':' + document.body.classList.contains('pl-kenner') + ':' + document.body.classList.contains('pl-garage');
      for (const b of ['bestuurder', 'kenner', 'garage', 'bestuurder']) { PLThuis.aanpassen(); PLThuis._basis(b); await PLThuis._bewaar(); u.push(zie()); }
      window.currentUser = was; PLNav.ververs();
      return u.join(' ');
    })()`);
    toets('de gekozen basis is het niveau van de hele app, garage zet de garagemodus aan en weer uit',
      niv === 'bestuurder:false:false kenner:true:false garage:true:true bestuurder:false:false', niv);

    console.log('\n── 5. smalle telefoon ──');
    await app.venster(360, 740);
    await app.ev(`PLThuis.teken(); 'ok'`);
    toets('geen horizontale scroll op 360 px', await app.ev(`document.documentElement.scrollWidth <= 361`), String(await app.ev('document.documentElement.scrollWidth')));
    toets('de hoofdknop staat boven de vouw (in de duimzone, boven de onderbalk)',
      await app.ev(`(function(){ const b=[...document.querySelectorAll('#plThuisHeld .th-cta')].find(x=>!x.hidden); if(!b) return false; const r=b.getBoundingClientRect(); return r.bottom < innerHeight - 60; })()`),
      await app.ev(`JSON.stringify([...document.querySelectorAll('#plThuisHeld .th-cta')].filter(x=>!x.hidden).map(x=>x.getBoundingClientRect().bottom))`));

    console.log('\n── 6. herinnerkaart: Aanzetten of Niet nodig, uitleg achter ⓘ (#715) ──');
    const her = await app.ev(`(function(){
      const echt = PLHerinner.regel, echtZet = PLHerinner.zet; let gezet = null;
      localStorage.removeItem('pl_thuis_weg');
      PLHerinner.regel = () => ({ aan: false, aantal: 1, plugin: false });
      PLHerinner.zet = v => { gezet = v; };
      try {
        PLThuis.teken();
        const kaart = () => document.querySelector('#plThuisNuKaart [data-nu="herinner"]');
        // Hij staat onderaan "Voor jou nu": blader er met › naartoe.
        for (let i = 0; i < 6 && !kaart(); i++) PLThuis.volgende();
        const k = kaart(); const r = { kaart: !!k };
        if (!k) return r;
        r.knoppen = [...k.querySelectorAll('.th-keus button')].map(b => b.textContent);
        r.uitlegVerborgen = k.querySelector('small').hidden;
        k.querySelector('.th-info').click(); r.uitlegOpen = !k.querySelector('small').hidden;
        k.querySelector('.th-k-ja').click(); r.gezet = gezet;
        kaart().querySelector('.th-k-nee').click();
        r.wegNaNee = !kaart();
        PLThuis.teken(); let weg = !kaart();
        for (let i = 0; i < 6; i++) { PLThuis.volgende(); weg = weg && !kaart(); }
        r.blijftWeg = weg;
        localStorage.removeItem('pl_thuis_weg'); PLThuis.teken();
        for (let i = 0; i < 6 && !kaart(); i++) PLThuis.volgende();
        r.tegenproef = !!kaart();
        return r;
      } finally { PLHerinner.regel = echt; PLHerinner.zet = echtZet; localStorage.removeItem('pl_thuis_weg'); PLThuis.teken(); }
    })()`);
    toets('de kaart heeft twee keuzes: Aanzetten en Niet nodig', her.kaart && JSON.stringify(her.knoppen) === '["Aanzetten","Niet nodig"]', JSON.stringify(her));
    toets('de uitleg staat achter ⓘ: dicht, en een tik opent hem', her.uitlegVerborgen && her.uitlegOpen, JSON.stringify(her));
    toets('Aanzetten zet de herinneringen aan', her.gezet === true, JSON.stringify(her));
    toets('Niet nodig verbergt de kaart, ook na opnieuw tekenen', her.wegNaNee && her.blijftWeg, JSON.stringify(her));
    toets('tegenproef: zonder de bewaarde keuze staat hij er weer', her.tegenproef, JSON.stringify(her));

    console.log('\n── 6b. de vormvraag: Ja of Nee, het antwoord blijft bij de auto (#695) ──');
    const vv = await app.ev(`(function(){
      const echtVraag = PLKenmerk.vormVraagLive, echtAntw = PLKenmerk.antwoord; let gegeven = null, open = true;
      PLKenmerk.vormVraagLive = () => open ? ({ id: 'elektrischweg', vraag: 'Kan deze auto elektrisch wegrijden, zonder dat de motor aanslaat?', naam: 'volhybride' }) : null;
      PLKenmerk.antwoord = (id, ja) => { gegeven = { id: id, ja: ja }; open = false; return true; };
      try {
        PLThuis.teken();
        const kaart = () => document.querySelector('#plThuisNuKaart [data-nu="vorm"]');
        for (let i = 0; i < 6 && !kaart(); i++) PLThuis.volgende();
        const k = kaart(); const r = { kaart: !!k };
        if (!k) return r;
        r.knoppen = [...k.querySelectorAll('.th-keus button')].map(b => b.textContent);
        r.uitlegVerborgen = k.querySelector('small').hidden;
        k.querySelector('.th-k-nee').click(); r.gegeven = gegeven;
        let weg = !kaart(); for (let i = 0; i < 6; i++) { PLThuis.volgende(); weg = weg && !kaart(); }
        r.weg = weg;
        return r;
      } finally { PLKenmerk.vormVraagLive = echtVraag; PLKenmerk.antwoord = echtAntw; PLThuis.teken(); }
    })()`);
    toets('de vormvraag staat als kaart met Ja en Nee', vv.kaart && JSON.stringify(vv.knoppen) === '["Ja","Nee"]' && vv.uitlegVerborgen, JSON.stringify(vv));
    toets('Nee gaat als antwoord naar PLKenmerk (elektrischweg, false)', vv.gegeven && vv.gegeven.id === 'elektrischweg' && vv.gegeven.ja === false, JSON.stringify(vv));
    toets('na het antwoord is de kaart weg', vv.weg, JSON.stringify(vv));

    console.log('\n── 7. demo via Probeer demo → autokeuze, dan een échte tik op Check mijn auto (#714) ──');
    await app.venster(390, 844);
    // Op de telefoon is de klant ingelogd; hier staat het inlogscherm nog.
    await app.ev(`document.getElementById('loginOv').classList.add('hidden'); localStorage.removeItem('pl_thuis_weg'); PLThuis.teken(); 'ok'`);
    const demoGestart = await app.ev(`(async function(){
      const b = [...document.querySelectorAll('#plThuisMini button')].find(x => /demo/i.test(x.textContent)); if (!b) return 'geen Probeer demo';
      b.click(); await new Promise(r => setTimeout(r, 1500));
      const k = [...document.querySelectorAll('[onclick]')].find(x => x.offsetParent && /startDemoCar\\(0/.test(x.getAttribute('onclick') || ''));
      if (!k) return 'geen autokeuze'; k.click(); await new Promise(r => setTimeout(r, 2500));
      document.getElementById('loginOv').classList.add('hidden'); PLThuis.teken();
      return typeof demoMode !== 'undefined' && !!demoMode;
    })()`);
    toets('de demo loopt na Probeer demo en de autokeuze', demoGestart === true, String(demoGestart));
    const punt = await app.ev(`(function(){ const b = document.getElementById('plCheckBtn'); if (!b || b.hidden) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    toets('Check mijn auto is de hoofdknop in de demo', !!punt, JSON.stringify(punt));
    if (punt) {
    // De previewbalk (PLBron) staat alleen op een testadres en ligt met opzet over alles heen.
    await app.ev(`(function(){ const bb = document.getElementById('bronBanner'); if (bb) bb.style.display = 'none'; return 1; })()`);
      await app.tik(punt.x, punt.y);
      await new Promise(r => setTimeout(r, 1200));
      const fc = await app.ev(`(function(){ const o = document.getElementById('plFcOv'); if (!o) return { open: false };
        const d = o.querySelector('.fc-doos').getBoundingClientRect(), top = document.elementFromPoint(d.left + d.width / 2, d.top + 20);
        return { open: o.style.display === 'flex', bovenop: !!(top && top.closest('#plFcOv')) }; })()`);
      toets('een vingertik opent het checkvenster', fc.open, JSON.stringify(fc));
      toets('…en niets ligt eroverheen', fc.bovenop, JSON.stringify(fc));
      // Ligt er toch iets over (zoals op de telefoon), dan zet het venster zich erboven.
      const bedekt = await app.ev(`(async function(){
        PLFoutcodes.sluit();
        const d = document.createElement('div'); d.id = 'proefDeken'; d.style.cssText = 'position:fixed;inset:0;z-index:9700;background:transparent';
        document.body.appendChild(d);
        try {
          PLFoutcodes.open(); await new Promise(r => setTimeout(r, 600));
          const o = document.getElementById('plFcOv'), q = o.querySelector('.fc-doos').getBoundingClientRect();
          const top = document.elementFromPoint(q.left + q.width / 2, q.top + 20);
          return { z: o.style.zIndex, bovenop: !!(top && top.closest('#plFcOv')) };
        } finally { d.remove(); }
      })()`);
      toets('ligt er iets over het checkvenster, dan komt het erboven', bedekt.bovenop, JSON.stringify(bedekt));
      await app.ev(`PLFoutcodes.sluit(); PLZonder.stopDemo(); 'ok'`);
    }
    // Liggend staan er twee kolommen (25-12-2026): de schermbrede weg dekte de tegels rechts af.
    await app.venster(915, 412);
    const lig = await app.ev(`(function(){ goHome(); PLThuis.teken(); const h = document.querySelector('.th-held'), t = document.querySelector('#plThuisTegels .th-tegel'); t.scrollIntoView({ block: 'center' });
      const r = t.getBoundingClientRect(), p = document.elementFromPoint(r.left + 20, r.top + r.height / 2); return { naast: r.left >= h.getBoundingClientRect().right, knipt: getComputedStyle(h).overflowX, tegel: !!(p && p.closest('.th-tegel')) }; })()`);
    toets('liggend blijft de weg binnen de linkerkaart', lig.naast && lig.knipt === 'hidden' && lig.tegel, JSON.stringify(lig));
    await app.venster(412, 915);
    const breed = await app.ev(`(function(){ const s = document.querySelector('.welcome-scroll'); return [s.scrollWidth - s.clientWidth, Math.round(document.getElementById('plThuisLand').getBoundingClientRect().width)]; })()`);
    toets('staand vult de weg de breedte zonder dat Home opzij schuift', breed[0] === 0 && breed[1] >= 400, JSON.stringify(breed));
    toets('de app draait nog zonder fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  } finally {
    await app.stop();
  }
  console.log('\nbproef-thuis: ' + (fouten ? fouten + ' FOUT' : 'goed'));
  process.exit(fouten ? 1 : 0);
})();
