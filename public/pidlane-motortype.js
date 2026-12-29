// ══════════════════════════════════════════════════════════════════
// pidlane-motortype.js
// Motortype-splitsing: welke PIDs zijn zinvol voor dit aandrijftype
// ──────────────────────────────────────────────────────────────────
// Afgesplitst uit index.html (opsplitsronde 2026-07-28). Classic script:
// geen module, geen IIFE — globals blijven globaal voor inline handlers.
//
// Heette tot 21-08-2026 `pidlane-scheduler.js`, en die naam was fout. De
// echte scheduler zit in `pidlane-plload.js` (`PLSched`, `pidPollInterval`,
// `pidsDueNow`); wat hier staat is motortype-splitsing, EV-modus en de
// verbindingssamenvatting. Wie de pollvolgorde zocht kwam eerst hier terecht
// en dat kostte elke keer tien minuten.
// ══════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
// MOTORTYPE-SPLITSING POLL-SCHEDULER
// Hybride/EV-auto's hebben andere prioriteiten dan benzine/diesel.
// EV-modus pauzeert verbrandingsmotor-PIDs als motor uit en rijdend.
// ══════════════════════════════════════════════════════
// PIDs die alleen voor een verbrandingsmotor zinvol zijn
const ICE_PIDS_SUFFIX = new Set([
  '0C','0B','10','0A','0E','06','07','08','09','13','14','15','2C','12',
  '3C','3D','3E','3F','34','35','24','25','28','69','6A'
]);

// PIDs die NOOIT mogen wegvallen zolang de EV-modus loopt. Toerental is de
// enige uitgang uit die modus: `_evModeActive` blijft waar zolang 010C onder
// de drempel staat, en dat oordeel komt uit 010C zelf. Wie hem meepauzeert
// maakt van de EV-modus een klem — pidVals['010C'] bevriest dan op zijn
// laatste waarde (onder de drempel), en alleen een snelheid onder 2 km/h kan
// de modus nog openen. Start de verbrandingsmotor terwijl je optrekt, dan
// blijft de app in EV-modus hangen met RPM, MAF, belasting en lambda uit.
// Gemeten 17-09-2026 door de code te lezen; zie PIDLANE.md §11.
//
// Dat de bedoeling er al was blijkt uit pidlane-plload.js zelf: twee regels
// onder het EV-filter staat `['0C','0D'] -> 150` met de opmerking "RPM/
// snelheid altijd snel". Die regel was onbereikbaar.
const EV_ANKER_SUFFIX = new Set(['0C', '0D']);
let _evModeActive = false;

/* Hybride staat VÓÓR elektrisch, en 'ev' telt alleen als los woord
   (07-10-2026). Tot dan stond hier `mt.includes('ev')` als eerste regel, en
   die ving elke motornaam met die twee letters erin: "1.6 GDi HEV", "e:HEV",
   "PHEV" en zelfs "Revolution" heetten volledig elektrisch. De regel
   `mt.includes('phev')` eronder was daardoor nooit bereikbaar. Een hybride is
   hier geen randgeval — het wordt de gewone auto — dus de herkenning moet
   juist daar kloppen. */
function detectEngineType(){
  const bf = (vehicleInfo?.brandstof || '').toLowerCase();
  const mt = (vehicleInfo?.motortype || '').toLowerCase();
  // Mild hybride = zijn verbranding (besluit 07-11-2026): de e-motor helpt
  // alleen, de auto rijdt niet elektrisch. Uit het RDW (aandrijving.vorm) of
  // uit de motornaam ("1.5 eTSI mHEV"). Tot die datum heette een mHEV hier
  // 'hybride', met EV-modus en de hybride-AI-regel erbij.
  if(_isMild(vehicleInfo, mt)) return (bf.includes('diesel') || String(vehicleInfo?.verbranding||'')==='diesel' || /diesel|tdi|cdi|crdi|dci|hdi/.test(mt)) ? 'diesel' : 'benzine';
  if(bf.includes('hybr') || mt.includes('hybr') || /\b(p|m)?hev\b/.test(mt)) return 'hybride';
  if(bf.includes('elektr') || mt.includes('elektr') || /\bb?ev\b/.test(mt)) return 'ev';
  if(bf.includes('diesel')  || mt.includes('diesel') || mt.includes('tdi') || mt.includes('cdi')) return 'diesel';
  return 'benzine';
}

function _isMild(vi, mt){
  const vorm = vi && vi.aandrijving && vi.aandrijving.vorm;
  return vorm === 'mild' || (!vorm && /\bmhev\b/.test(String(mt||'').toLowerCase()));
}
/* aandrijfProfiel() — twee vragen, twee antwoorden (07-11-2026).
   detectEngineType() geeft één woord, en 'hybride' verstopt welke motor erin
   zit: een diesel-hybride kreeg overal de benzineroute (luchtmassa met λ=1,
   geen roetfilterteller, benzine-schakeldrempels, lambda in plaats van DPF).
   Daarom apart:
     verbranding  'benzine' | 'diesel' | 'lpg' | '' (geen motor)
                  → alles wat over de VERBRANDINGSMOTOR beslist
     vorm         'verbranding' | 'mild' | 'vol' | 'plugin' | 'serieel' | 'elektrisch' | null
     elektrisch   kan de auto zelf elektrisch rijden (vol, plug-in, serieel, ev)
                  → alles wat over EV-gedrag beslist
   detectEngineType() blijft voor wie één woord wil. Puur: alles komt uit `vi`
   (vehicleInfo) en het motortype; aandrijfProfielLive() leest de app. */
function aandrijfProfiel(vi, motortype){
  vi = vi || {};
  const bf = String(vi.brandstof || '').toLowerCase(), mt = String(motortype || vi.motortype || '').toLowerCase();
  const vorm = (vi.aandrijving && vi.aandrijving.vorm) || (_isMild(vi, mt) ? 'mild' : null);
  const et = vorm === 'mild' ? (bf.includes('diesel') || /diesel|tdi|cdi/.test(mt) ? 'diesel' : 'benzine')
    : (bf.includes('hybr') || mt.includes('hybr') || /\b(p|m)?hev\b/.test(mt)) ? 'hybride'
    : (bf.includes('elektr') || mt.includes('elektr') || /\bb?ev\b/.test(mt)) ? 'ev'
    : (bf.includes('diesel') || mt.includes('diesel') || mt.includes('tdi') || mt.includes('cdi')) ? 'diesel'
    : bf.includes('lpg') || bf.includes('cng') ? 'lpg' : 'benzine';
  let verbranding = String(vi.verbranding || '').toLowerCase();
  if (!/^(benzine|diesel|lpg)$/.test(verbranding)) {
    verbranding = et === 'ev' || vorm === 'elektrisch' ? ''
      : et === 'diesel' || /diesel|tdi|cdi|crdi|dci|hdi|bluehdi|jtd|d-4d/.test(mt) ? 'diesel'
      : et === 'lpg' ? 'lpg' : 'benzine';
  }
  const v = vorm || (et === 'ev' ? 'elektrisch' : et === 'hybride' ? null : 'verbranding');
  const elektrisch = v === 'vol' || v === 'plugin' || v === 'serieel' || v === 'elektrisch' || (v === null && et === 'hybride');
  return { verbranding: verbranding, vorm: v, elektrisch: elektrisch };
}
function aandrijfProfielLive(){
  try{ return aandrijfProfiel((typeof vehicleInfo !== 'undefined' && vehicleInfo) || {}); }
  catch(e){ console.warn('aandrijfProfiel: vehicleInfo onleesbaar — benzine aangenomen', e); return { verbranding:'benzine', vorm:null, elektrisch:false }; }
}
// Beslist iets over de verbrandingsmotor (diesel-route, -drempels, -sensoren)?
function isDieselMotor(){ return aandrijfProfielLive().verbranding === 'diesel'; }

// De vorige getoonde toestand, alleen om één logregel per overgang te maken.
let _laatsteToestand = null;

/* Eén tik van de aandrijfstatus. Wordt door de pollronde aangeroepen zodra er
   iets binnenkwam (pidlane-plload.js) en door de remote-data-tak.

   DIT WAS TOT 17-09-2026 EEN ANDERE FUNCTIE, en het verschil is de moeite van
   het lezen waard. Hij deed één ding — een vlag zetten die ICE-PIDs pauzeert —
   en begon met:

       const engineType = detectEngineType();
       if(engineType !== 'hybride' && engineType !== 'ev') { _evModeActive = false; return; }

   `detectEngineType()` leest `vehicleInfo.brandstof`: een DECLARATIE uit
   RDW-data. Op een benzineauto stopte de functie daar, en dus kon er nooit
   iets over start/stop uitkomen, hoe goed 010C en 010D ook binnenkwamen. De
   meting is nu de bron en de declaratie hoogstens een beginschatting —
   omgekeerd bewijst één waarneming van rijden-met-stille-motor dat er een
   tweede aandrijfbron is, en dat is harder dan wat het kentekenveld zegt.

   De demo-tak deed hetzelfde vanaf de andere kant: `if(!connected || demoMode)
   return;` liet de balk in demo leeg. In demo komt er geen antwoord langs de
   scheduler, dus daar wordt de ouderdom op 0 gezet — anders zou élke
   demowaarde als "te oud" gelden en ONBEKEND opleveren. */
function updateEVMode(){
  if(!window.PLAandrijving){ _evModeActive = false; return null; }

  // Geen verbinding: de volgende keer is een NIEUWE sessie. "De motor heeft
  // gedraaid" mag geen feit worden dat een herverbinding overleeft.
  if(typeof connected !== 'undefined' && !connected){
    PLAandrijving.reset();
    _laatsteToestand = null;
    _evModeActive = false;
    if(window.PLAandrijfbalk) PLAandrijfbalk.ververs(null);
    return null;
  }

  const inDemo = (typeof demoMode !== 'undefined' && demoMode);
  const res = PLAandrijving.tik((typeof pidVals !== 'undefined') ? pidVals : {},
    inDemo ? { ouderdomMs: 0 } : {});

  const wasEV = _evModeActive;
  // De pauzeerrem zit in de module: accurijden moet even aanhouden voordat de
  // pollronde krimpt. Eén verkeerd gelezen monster hoort geen halve
  // sensorlijst uit de ronde te snoeien.
  _evModeActive = PLAandrijving.evPauzeGerust(res);
  if(_evModeActive !== wasEV){
    btDiag(_evModeActive
      ? '🔋 EV-modus — verbrandingsmotor-PIDs gepauzeerd (toerental en snelheid blijven)'
      : '🔥 Verbrandingsmotor actief — alle PIDs hervatten', 'info');
  }
  if(res.toestand !== _laatsteToestand){
    _laatsteToestand = res.toestand;
    btDiag('⚙️ Aandrijving: ' + res.label + (res.waarom ? ' (' + res.waarom + ')' : ''), 'info');
  }
  if(window.PLAandrijfbalk) PLAandrijfbalk.ververs(res);
  return res;
}

// (pidPollInterval met motortype-logica is samengevoegd in de hoofddefinitie hierboven)

// ══════════════════════════════════════════════════════
// AI-AUTOMONTEUR — lokale kennisbank + AI-interpretatie
// Combineert voertuiginfo + live PID-data + DTC's + merk-kennis
// ══════════════════════════════════════════════════════
// Compacte merk-kennisbank: bekende zwakke punten per merk, gekoppeld aan
// relevante PIDs en symptomen. Uitbreidbaar. Focus op merken die NL-dealers
// rond Dordrecht het meest binnenkrijgen.
// → AUTO_KENNIS verplaatst naar pidlane-data.js

// merk-lookup + brandstof-filter: laat alleen zwak-punten zien die passen bij
// de bevestigde brandstof (null=geen tag -> altijd tonen). Onbekende brandstof
// -> alles tonen (kunnen we niet uitsluiten).
/* auto = { cc, jaar } (optioneel, #491): een zwak punt met een cilinderinhoud
   of bouwjaren geldt alleen binnen die grenzen. Weten we cc of jaar niet, dan
   blijft het staan met "(bij sommige motoren)" erachter: verbergen zou een
   bekend probleem wegpoetsen omdat wij iets niet weten. */
function autoKennisVoorMerk(merk, brandstof, auto){
  if(!merk) return null;
  const m=merk.toLowerCase().trim();
  let hit=null;
  for(const k in AUTO_KENNIS){ if(m===k||m.includes(k)||k.includes(m)){ hit={merk:k,...AUTO_KENNIS[k]}; break; } }
  if(!hit) return null;
  const bf=(brandstof||'').toLowerCase();
  let fuelClass=null;
  if(/diesel/.test(bf)) fuelClass='diesel';
  else if(/benzine|petrol/.test(bf)) fuelClass='benzine';
  else if(/hybr/.test(bf)) fuelClass='hybride';
  const pt=z=>Array.isArray(z)?{t:z[0],bs:z[1]}:z;
  const cc=(auto&&Number(auto.cc))||null, jaar=(auto&&Number(auto.jaar))||null;
  const binnen=(r,w)=>!r||w==null||(w>=r[0]&&(r[1]==null||w<=r[1]));
  const tekst=p=>p.t+(((p.cc&&!cc)||(p.jaar&&!jaar))?' (bij sommige motoren)':'');
  const alle=hit.zwak.map(pt);
  const opBrandstof=alle.filter(p=>!fuelClass||!p.bs||p.bs===fuelClass);
  // let_op volgt dezelfde grenzen (24-12-2026): een CX-5 op benzine kreeg de
  // SkyActiv-D-tip over het roetfilter. Naar buiten blijft het één tekst.
  const letOp=[].concat(hit.let_op||[]).map(z=>typeof z==='string'?{t:z}:pt(z))
    .filter(p=>(!fuelClass||!p.bs||p.bs===fuelClass)&&binnen(p.cc,cc)&&binnen(p.jaar,jaar)).map(p=>p.t).join(' ');
  const zwak=(opBrandstof.length?opBrandstof:alle).filter(p=>binnen(p.cc,cc)&&binnen(p.jaar,jaar)).map(tekst);
  return {...hit, zwak, let_op:letOp};
}

function closeAutoExpert(){ document.getElementById('autoExpertSheet').classList.add('hidden'); }

// De sensoren voor de AI-Automonteur, als dezelfde samenvatting die elk
// ander rapport krijgt (#565): min–max, gemiddelde en het oordeel per sensor
// over wat pidHist nog bewaart, in plaats van alleen de laatste waarde. Geen
// verzamelscherm ervoor: dit is een vraag-en-antwoordvenster, en tien seconden
// meten vóór elke vraag maakt dat een formulier. Wat er wél gemeten is, krijgt
// zo hetzelfde oordeel als overal.
function _aexMeting(){
  const hist=(typeof pidHist!=='undefined'&&pidHist)||{};
  const pids=[...activePIDs].filter(p=>isReportableSensor(p)&&(hist[p]||[]).length);
  let t0=Infinity, t1=0;
  pids.forEach(p=>{ const h=hist[p]; t0=Math.min(t0,h[0].t); t1=Math.max(t1,h[h.length-1].t); });
  const sam=pids.length?PLVerzamel.vanBron({hist, pids}):null;
  return { sam, bron:'de historie van de app', sec:t1>t0?Math.round((t1-t0)/1000):null };
}

// Bouwt de context-string: voertuig + sensoren + DTC's + merk-kennis
function buildAutoExpertContext(meting){
  const v=getVehicle()||{};
  const lines=[];
  const merkModel=[v.merk,v.model,v.year].filter(Boolean).join(' ');
  lines.push(`VOERTUIG: ${merkModel||'onbekend'}${v.brandstof?' ('+v.brandstof+')':''}`);   // geen VIN: die gaat nooit ruw de telefoon uit
  try{ const _sit=situatieKort(); if(_sit) lines.push('RIJSITUATIE NU: '+_sit); }catch(e){ console.warn('situatieKort mislukt:', e); }
  // Brandstof-context zodat de monteur geen verbrandingsonderdelen aanhaalt bij een EV
  const _ft=vehicleFuelType();
  if(_ft==='elektrisch') lines.push('AANDRIJVING: volledig elektrisch — geen verbrandingsmotor, brandstof, trim, lambda of uitlaat. Praat niet over brandstofzaken.');
  else if(_ft==='diesel') lines.push('AANDRIJVING: diesel — let op DPF/roetfilter, AdBlue/SCR en NOx waar relevant.');
  // Sensoren: de samenvatting over het venster (zie _aexMeting).
  const m=meting||_aexMeting();
  const blok=m.sam?PLVerzamel.promptBlok(m.sam,{sec:m.sec}):'';
  if(blok) lines.push(blok.trim());
  else lines.push('SENSORDATA: (nog geen actieve sensoren)');
  // DTC's
  if(typeof dtcCodes!=='undefined' && dtcCodes.length){
    lines.push('ACTIEVE FOUTCODES:');
    dtcCodes.forEach(c=>{ const i=(typeof DTCDB!=='undefined')?dtcInfo(c):null; lines.push(`  ${c}${i?' — '+i.desc:''}`); });
  } else lines.push('ACTIEVE FOUTCODES: geen / niet gescand');
  // Lokale merk-kennis
  const know=autoKennisVoorMerk(v.merk, v.brandstof, { jaar: v.year });
  if(know){
    lines.push(`BEKENDE ${know.merk.toUpperCase()}-ZWAKKE PUNTEN: ${know.zwak.join('; ')}`);
    if(know.let_op) lines.push(`LET OP: ${know.let_op}`);
  }
  // Het DATAKWALITEIT-blok over de selectie zet de aanlevering erbij (#188);
  // tot 20-10-2026 stond het hier een tweede keer.
  return lines.join('\n');
}

async function autoExpertAsk(mode){
  const ansEl=document.getElementById('aexAnswer');
  let vraag='';
  if(mode==='vrij'){
    vraag=(document.getElementById('aexQuestion').value||'').trim();
    if(!vraag){ ansEl.innerHTML='<div class="aex-empty">Typ eerst een vraag.</div>'; return; }
  } else if(mode==='problemen'){
    vraag='Wat zijn de meest waarschijnlijke en bekende problemen voor dit specifieke merk/model/bouwjaar? Koppel ze waar mogelijk aan de live sensordata.';
  } else if(mode==='livedata'){
    vraag='Beoordeel de live sensordata. Wat valt op, wat is normaal, en wat wijst mogelijk op een probleem? Wees concreet over welke waarden afwijken en waarom.';
  } else if(mode==='dtc'){
    vraag='Leg de actieve foutcodes uit in begrijpelijke taal, geef per code de waarschijnlijke oorzaak (merk-specifiek waar relevant) en de aanbevolen vervolgstap.';
  }
  ansEl.innerHTML='<div class="ai-ld" style="padding:20px;text-align:center"><div class="spin"></div> Automonteur denkt na...</div>';
  const meting=_aexMeting();
  const context=buildAutoExpertContext(meting);
  const sys='Jij bent de PidLane AI-Automonteur: een ervaren, no-nonsense Nederlandse automonteur die OBD2-data leest en merk-specifieke kennis heeft. Antwoord in helder Nederlands, kort en praktisch. Gebruik de meegeleverde sensordata, foutcodes en merk-kennis. Structureer met korte kopjes waar nuttig. Respecteer de meegeleverde MEETKWALITEIT- en DATAKWALITEIT-secties strikt.\n'+pidlaneBasisRegels();
  const prompt=`${context}\n\nVRAAG VAN DE DEALER: ${vraag}`;
  try{
    // Geen profiel: de AI-Automonteur draait op wat er op DIT moment in de
    // selectie staat, welke dat ook is. Een profielnaam zou hier een dekking
    // beloven over een set die deze vraag nooit heeft opgevraagd — en een
    // verkeerde dekking is erger dan geen. De onderbrekingen, de datakwaliteit
    // en de weegregels gaan wél gewoon mee (#188).
    const txt=await apiFetch(prompt, 1100, sys, null, PLVerzamel.aanlevering(meting, vraag));
    ansEl.innerHTML='';
    if(typeof renderAIText==='function'){ renderAIText(txt, ansEl); }
    else ansEl.textContent=txt;
    logUsage('ai_rapport', 'auto-expert/'+mode);
  }catch(e){
    // Klanten hebben geen AI-sleutel; de fout zelf zegt wat er is (24-12-2026).
    ansEl.innerHTML='<div class="aex-empty"></div>';
    ansEl.firstChild.textContent=(e&&e.plAfgebroken) ? 'Vraag geannuleerd. Er is niets afgeschreven.' : '⚠️ '+((e&&e.message)||'Er ging iets mis')+' — probeer het zo opnieuw.';
    if(!(e&&e.plAfgebroken)) console.warn('AI-Automonteur:', e);
  }
}

// ══════════════════════════════════════════════════════════════════
// VERBINDING-WIZARD — 6 stappen na protocol-detectie
// Stap 1: Verbonden · 2: Adapter · 3: PIDs · 4: Voertuig · 5: Check · 6: Klaar
// ══════════════════════════════════════════════════════════════════
let _wizStep=0;

// ══════════════════════════════════════════════════════════════════
// DE WIZARD — teruggebracht tot één scherm (20-08-2026)
// ══════════════════════════════════════════════════════════════════
// Er waren zes stappen, en vier ervan lieten iets zien dat al gebeurd was.
// initConnection() doet ALLES — protocol, VIN, discovery, health-scan,
// snelheidsmeting, profiel opslaan — en roept daarna pas wizShow() aan.
//
//   stap 1  toonde adapter en protocol, en wachtte 2 seconden voor niets.
//           Het startscherm toont de adapter nu zelf, met de cascade live.
//   stap 2  mat de bussnelheid NOG EENS. initConnection deed dat al op
//           regel 1721 van pidlane-bt.js, inclusief applyStrategy. Acht
//           extra metingen op de bus voor een getal dat al bekend was.
//   stap 3  toonde een voortgangsbalk voor een discovery die klaar was.
//   stap 4  vroeg het kenteken in een tweede invoerveld, naast kentInput
//           in de voertuigkaart. De brandstofpoort vraagt het nu al, en
//           alleen wanneer het echt nodig is — zie brandstofPoort() in
//           pidlane-voertuigdata.js.
//   stap 5  toonde een voortgangsbalk voor een health-scan die klaar was.
//           Er zat zelfs een deadline van 4 seconden in om te voorkomen
//           dat de nep-animatie bleef hangen.
//
// Wat overblijft is stap 6: de samenvatting. Die doet echt werk
// (selectStandardSet) en vertelt de gebruiker wat er is gevonden.
//
// De HTML van wizS1 t/m wizS5 blijft in index.html staan maar wordt nooit
// meer getoond. Weghalen raakt de div-balans en is een aparte, mechanische
// opruimstap — niet mengen met een gedragswijziging.
function wizShow(){
  document.getElementById('wizardOv').classList.remove('hidden');
  // Stappenbalk verbergen: met één stap zegt "1 van 6" niets meer.
  wizGo(6);
}
function wizHide(){
  document.getElementById('wizardOv').classList.add('hidden');
}
function wizFinish(){
  wizHide();
  // Zorg dat PID-lijst bijgewerkt is
  buildPIDList();
  refreshAllReadiness();
}

function wizGo(n){
  _wizStep=n;
  // Er is nog één scherm: de samenvatting. De stappenbalk en wizS1..wizS5 zijn
  // op 21-08 uit index.html gehaald, dus hier valt niets meer te tonen of te
  // markeren. Een aanroep met een ander nummer is een fout die je wilt zien.
  const s6=document.getElementById('wizS6');
  if(s6) s6.classList.remove('hidden');
  if(n===6) _wizStep6();
  else if(typeof btDiag==='function') btDiag('wizGo('+n+') — die stap bestaat niet meer','warn');
}

// wizNext(), wizRdwLookup(), _wizRefreshKnown() en wizToggleDetail() zijn op
// 21-08 verwijderd. Ze hoorden bij wizS4 (kenteken) en wizS5 (sensordetail) en
// werden alleen aangeroepen door onclick-handlers in die HTML. Nu die HTML weg
// is, zijn het dode functies — en dode functies maken de dode-knoppencontrole
// waardeloos, want die kan dan niet meer het verschil zien tussen "bestaat nog
// voor een knop" en "bestaat nog omdat niemand hem opruimde".
//
// Het kenteken vraagt brandstofPoort() nu, en alleen wanneer de brandstof
// anders onbekend blijft (pidlane-voertuigdata.js).

// Hoofdletter aan begin (brandstof-labels netjes weergeven)
function cap(s){ s=String(s||''); return s? s.charAt(0).toUpperCase()+s.slice(1) : s; }

// STAP 6 — Klaar: samenvatting + standaard set selecteren
function _wizStep6(){
  // Selecteer standaard uitgebreide set (geen exotica)
  const n=demoMode?0:selectStandardSet();
  const v=getVehicle()||{};
  const pids=typeof supportedPIDs!=='undefined'?[...supportedPIDs]:[];
  const ok=pids.filter(p=>_pidHealth[p]==='ok').length;
  const strat=typeof _connStrategy!=='undefined'&&_connStrategy?STRATEGIE_INFO[_connStrategy]:null;
  document.getElementById('wizSummary').innerHTML=
    `<b class="fc-bh">${v.merk&&v.merk!=='Onbekend'?v.merk+' '+v.model+(v.year?' '+v.year:''):'Voertuig onbekend'}</b>${v.brandstof?cap(v.brandstof)+'<br>':''}`+
    (v.motor?`Motor: <b>${v.motor}</b><br>`:'')+
    `<b>${ok}</b> sensoren actief · <b>${n||activePIDs.size}</b> geselecteerd<br>`+
    (strat?`Poll-strategie: <b>${strat.label}</b><br>`:'')+
    `Standaard set geladen — pas aan via de PID-lijst`;
}

function openAnalysis(name){
  sw(name,null);
  const tb=document.querySelector('.tb'); if(tb) tb.scrollTop=0;
  document.querySelectorAll('.ai-launch-btn').forEach(b=>b.classList.toggle('active', b.dataset.target===name));
  refreshAllReadiness();
  setLeftPanelForMode(name);
}
function toggleSL(){
  // In vergrendelde modus betekent een tik: tijdelijk de sensoren tonen
  if(_slLocked && slCollapsed){ revealLeftPanel(); updateSLToggleIcon(); return; }
  slCollapsed=!slCollapsed;
  document.getElementById('appGrid').classList.toggle('sl-col',slCollapsed);
  updateSLToggleIcon();
  try{localStorage.setItem('ns_sl',slCollapsed);}catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  if(!slCollapsed) armSLAutoHide(); else clearSLAutoHide();
}
function updateSLToggleIcon(){
  const btn=document.getElementById('slToggle');
  if(!btn) return;
  if(_slLocked && slCollapsed){ btn.textContent='📡'; btn.title='Sensoren tonen'; }
  else { btn.textContent=slCollapsed?'▶':'◀'; btn.title='PID-lijst in-/uitklappen'; }
}

// ── PID-scherm auto-verbergen na 15s inactiviteit ──────────────
let _slHideTimer=null;
const SL_HIDE_MS=15000;
function clearSLAutoHide(){ if(_slHideTimer){ clearTimeout(_slHideTimer); _slHideTimer=null; } }
function armSLAutoHide(){
  clearSLAutoHide();
  if(slCollapsed) return;
  _slHideTimer=setTimeout(()=>{
    if(!slCollapsed){
      slCollapsed=true;
      document.getElementById('appGrid').classList.add('sl-col');
      const btn=document.getElementById('slToggle'); if(btn) btn.textContent='▶';
      try{localStorage.setItem('ns_sl','true');}catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
    }
  }, SL_HIDE_MS);
}
// Reset timer bij elke interactie binnen het PID-paneel
function initSLActivityReset(){
  const panel=document.getElementById('slPanel');
  if(!panel) return;
  ['click','input','scroll','touchstart','mousemove'].forEach(ev=>
    panel.addEventListener(ev,()=>{ if(!slCollapsed) armSLAutoHide(); }, {passive:true}));
}
function toggleSR(){
  srCollapsed=!srCollapsed;
  document.getElementById('appGrid').classList.toggle('sr-col',srCollapsed);
  const btn=document.getElementById('srToggle');
  btn.textContent=srCollapsed?'◀':'▶';
  try{localStorage.setItem('ns_sr',srCollapsed);}catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
}
// ── Native opslaan/delen via Capacitor (Filesystem + Share plugins) ──
// De Capacitor WebView heeft géén download-afhandeling: blob-links en
// navigator.share met bestanden doen daar niets. Het Android-deelmenu
// (met daarin ook "Opslaan in Bestanden/Drive") is de betrouwbare route.
//
// ── MAAR NIET TIJDENS EEN VERBINDING (#132, 11-09-2026) ──────────────
// De deelkaart duwt de app naar de achtergrond, en dat kost binnen seconden
// de SPP-socket. Zeven van de zeven afwezigheden in de logboeken van 11-09
// lieten dat zien, elke keer met een herverbinding 2 tot 7 seconden ná het
// wegschakelen:
//
//   10:44:51  weg (77 s)    → 10:44:53 herverbonden   +2 s
//   10:47:29  weg (310 s)   → 10:47:32 herverbonden   +3 s
//   10:54:24  weg (485 s)   → 10:54:28 herverbonden   +4 s
//   12:30:02  weg (123 s)   → 12:30:05 herverbonden   +3 s
//   … en drie meer, alle binnen 7 s
//
// De meetdienst uit #18 neemt dit niet weg: die houdt het PROCES in leven,
// niet de socket. Het proces liep aantoonbaar door — de app logde de
// herverbinding zelf, en dat kan alleen als hij draaide.
//
// Daarom gaat het bestand RECHTSTREEKS naar een vaste map en komt er geen
// venster tussen. Tot 27-09 gold dat alleen tijdens een verbinding — zie de
// kop boven download() voor waarom dat onderscheid weg is.
const PL_OPSLAGMAP = 'PidLane';

async function _blobNaarB64(blob){
  return new Promise((res,rej)=>{
    const r=new FileReader();
    r.onload=()=>res(r.result.split(',')[1]);
    r.onerror=()=>rej(new Error('Lezen mislukt'));
    r.readAsDataURL(blob);
  });
}

/* Rechtstreeks wegschrijven, zonder deelkaart en dus zonder vensterwissel.
   Geeft het pad terug als het lukt, anders null — de aanroeper valt dan terug
   op de deelkaart, want een bestand dat nergens landt is erger dan een
   herverbinding. */
async function nativeSchrijfDirect(blob,fname){
  const FS=window.Capacitor?.Plugins?.Filesystem;
  if(!FS) return null;
  try{
    const b64=await _blobNaarB64(blob);
    await FS.writeFile({ path:PL_OPSLAGMAP+'/'+fname, data:b64,
                         directory:'DOCUMENTS', recursive:true });
    return 'Documenten/'+PL_OPSLAGMAP+'/'+fname;
  }catch(e){
    // De reden vasthouden (#326): plBewaarBestand zegt hem tegen de klant
    // vóór het deelvenster opengaat, en hij staat met de naam in het logboek.
    _plOpslagFout = String(e && e.message || e);
    log('Rechtstreeks opslaan van '+fname+' in Documenten/'+PL_OPSLAGMAP+' mislukt ('+_plOpslagFout+') — terug naar de deelkaart','warn');
    return null;
  }
}
let _plOpslagFout = '';
/* Blok 5 (#326): kwam elke opslag deze sessie rechtstreeks in Documenten?
   Puur. `st` = { gelukt, mislukt:[{naam, reden}] }. */
function plOpslagOordeel(st){
  st=st||{ gelukt:0, mislukt:[] };
  const m=st.mislukt||[];
  if(!st.gelukt && !m.length) return { staat:'LET OP', detail:'deze sessie niets opgeslagen — druk bij de foutcodes twee keer op Bewaren' };
  if(m.length) return { staat:'FOUT', detail:m.length+' van '+(m.length+st.gelukt)+' keer niet in Documenten/PidLane: '+m.slice(0,3).map(x=>x.naam+' ('+x.reden+')').join('; ') };
  return { staat:'ok', detail:st.gelukt+' keer rechtstreeks in Documenten/PidLane, zonder deelvenster' };
}
window.plOpslagOordeel=plOpslagOordeel;

async function nativeShareFile(blob,fname){
  const C=window.Capacitor;
  const FS=C?.Plugins?.Filesystem, SH=C?.Plugins?.Share;
  if(!FS||!SH) return false; // plugins niet aanwezig → web-fallback
  try{
    const b64=await _blobNaarB64(blob);
    const w=await FS.writeFile({path:fname,data:b64,directory:'CACHE'});
    await SH.share({title:fname,files:[w.uri]});
    return true;
  }catch(e){
    if(String(e.message||e).toLowerCase().includes('cancel')) return true; // gebruiker sloot deelmenu
    log('Native delen mislukt: '+(e.message||e),'warn');
    return false;
  }
}

/* Staat er een verbinding die een vensterwissel zou kosten? Demo telt niet:
   daar is geen socket om kwijt te raken. */
function _plVerbindingStaat(){
  try{
    if(typeof demoMode!=='undefined' && demoMode) return false;
    return typeof connected!=='undefined' && !!connected;
  }catch(e){ console.warn('Verbindingsstand onleesbaar bij het opslaan', e); return false; }
}

/* SINDS 27-09-2026 OOK ZONDER VERBINDING RECHTSTREEKS. De keuze hierboven
   ("zonder verbinding is de deelkaart gratis") klopte voor de socket, maar
   niet voor de gebruiker: de PDF-exports (_bewaar in pidlane-export.js)
   schreven altijd rechtstreeks naar Documenten/PidLane/, de txt-knoppen
   alleen tijdens een rit. Dezelfde knopsoort deed dus twee dingen, en het
   foutcodevenster van testrun 8.2 — meestal zonder verbinding gebruikt —
   opende daardoor weer een venster. De deelkaart blijft de terugval als
   het schrijven mislukt; de verbinding bepaalt alleen nog de logregel. */
async function download(name,content){
  return plBewaarBestand(new Blob([content],{type:'text/plain'}), name);
}
/* Elk bestand, niet alleen tekst (27-09-2026): ook een PDF of CSV gaat
   rechtstreeks naar Documenten/PidLane/, zonder keuzescherm waarheen. De
   deelkaart blijft alleen de terugval als het schrijven mislukt. */
// Wat er deze sessie met opslaan gebeurde, voor blok 5 (#326).
window._plOpslag = window._plOpslag || { gelukt:0, mislukt:[] };
async function plBewaarBestand(blob,name){
  // Demo: niets vastleggen, ook geen bestand (de zandbak in pidlane-demo.js).
  // De beheerdersdemo (#409) slaat wél op: daar wil je de export laten zien.
  if(window.PLDemo && PLDemo.actief() && !PLDemo.volledig()){
    log('Demo: '+name+' niet opgeslagen — in de demo wordt niets bewaard','info');
    try{ showToast?.('🧪 Demo — er wordt niets opgeslagen. Met je eigen auto komt hier het bestand.'); }catch(e){ console.warn('Demomelding niet getoond:', e); }
    return false;
  }
  const pad=await nativeSchrijfDirect(blob,name);
  try{
    if(pad) window._plOpslag.gelukt++;
    else if(window.Capacitor?.Plugins?.Filesystem) window._plOpslag.mislukt.push({ naam:name, reden:_plOpslagFout||'onbekend' });
  }catch(e){ console.warn('Opslagtelling niet bijgewerkt:', e); }
  if(pad){
    const waarom=_plVerbindingStaat()?' — geen deelvenster, dus de verbinding blijft staan (#132)':'';
    log('💾 Opgeslagen in '+pad+waarom,'ok');
    try{ showToast?.('💾 Opgeslagen in '+pad); }catch(e){ console.warn('Opslagmelding niet getoond:', e); }
    return true;
  }
  // Mislukt het rechtstreeks schrijven, dan eerst zeggen waarom (#326), en
  // pas daarna het deelvenster — anders lijkt het alsof de knop iets anders
  // doet dan beloofd.
  if(_plOpslagFout){
    try{ showToast?.('Opslaan in Documenten lukte niet ('+_plOpslagFout+') — kies waar het heen moet'); }catch(e){ console.warn('Opslagmelding niet getoond:', e); }
    _plOpslagFout='';
  }
  if(await nativeShareFile(blob,name)) return true;
  if(window.Capacitor?.isNativePlatform?.()){ showNeedsUpdate(); return false; }
  // iPhone/iPad in de browser: het deelvenster ("Bewaar in Bestanden").
  const via=window.PLBrowser ? await PLBrowser.bewaar(blob,name) : '';
  if(via) return via==='klaar';
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{ try{ URL.revokeObjectURL(a.href); a.remove(); }catch(e){ console.warn('Downloadlink opruimen mislukt', e); } },30000);
  return true;
}
function delay(ms){return new Promise(r=>setTimeout(r,ms));}
