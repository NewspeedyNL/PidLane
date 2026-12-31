// ══════════════════════════════════════════════════════════════════
// pidlane-rijsituatie.js
// Rijsituatie / bijzonderheden
// Afgesplitst uit index.html (opsplitsronde 2026-07-28). Classic script:
// geen module, geen IIFE — globals blijven globaal voor inline handlers.
// ══════════════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════════
//  RIJSITUATIE / BIJZONDERHEDEN — de situatie van de auto op dít moment
//  ---------------------------------------------------------------
//  Zonder deze context beoordeelt de AI een caravanrit als een zieke auto:
//  verbruik hoog, belasting hoog, koelwater warm, laaddruk hoog → rood.
//  Terwijl dat exact is wat je verwacht met 1300 kg achter je. De vlaggen
//  hieronder vertellen elke analyse twee dingen: wat LOGISCH is bij deze
//  situatie (mag het eindoordeel niet verlagen) en wat juist EXTRA kritisch
//  wordt (koelmarge, olietemperatuur, laadspanning, laaddruk, DPF).
//  Opslag zit in userVehicleData → dus per voertuig (VIN/kenteken) en met
//  tijdstempel; na SITUATIE_TTL_MS vallen de vlaggen automatisch weg.
// ════════════════════════════════════════════════════════════════
function _sitDefs(){ try{ return (window.SITUATIES||[]); }catch(e){ return []; } }
function _sitDef(id){ return _sitDefs().filter(function(s){return s.id===id;})[0]||null; }
function situatieActief(){
  try{
    const ids=(userVehicleData&&Array.isArray(userVehicleData.sit))?userVehicleData.sit:[];
    return ids.map(_sitDef).filter(Boolean);
  }catch(e){ return []; }
}
function _sitVeldTxt(s){
  try{
    if(!s || !s.veld) return '';
    const v=String((userVehicleData||{})[s.veld.key]||'').trim();
    return v?(' — '+v):'';
  }catch(e){ return ''; }
}
// Korte, leesbare samenvatting voor chip, tooltip en logregel.
function situatieKort(){
  try{
    const p=situatieActief().map(function(s){ return s.label+_sitVeldTxt(s); });
    const extra=String((userVehicleData||{}).sitExtra||'').trim();
    if(extra) p.push(extra);
    return p.join(' · ');
  }catch(e){ return ''; }
}
// Badge naast de voertuignaam in de topbar, zodat niemand vergeet dat de
// analyses op dit moment situatie-gecorrigeerd worden.
function situatieChipHtml(){
  try{
    const act=situatieActief();
    const extra=String((userVehicleData||{}).sitExtra||'').trim();
    if(!act.length && !extra) return '';
    const icons=act.map(function(s){return s.icon;}).join('')||'📝';
    const ttl=situatieKort().replace(/"/g,'');
    return ' <span id="vtagSit" title="Rijsituatie: '+ttl+'" style="font-size:11px;font-weight:800;padding:1px 5px;border-radius:3px;background:rgba(94,124,255,.20);color:var(--bl)">'+icons+'</span>';
  }catch(e){ return ''; }
}
function _refreshVtag(){
  try{
    const el=document.getElementById('vtag');
    if(!el || el.style.display==='none') return;
    const naam=((vehicleInfo&&vehicleInfo.merk)||'')+' '+((vehicleInfo&&vehicleInfo.model)||'');
    showVtag(naam.trim()||'Voertuig');
  }catch(e){ console.warn('showVtag mislukt:', e); }
}

// ── Aan/uit zetten. Slaat direct op: geen "vergeten op te slaan"-risico. ──
function toggleSituatie(id){
  try{
    if(!userVehicleData) return;
    if(!Array.isArray(userVehicleData.sit)) userVehicleData.sit=[];
    const i=userVehicleData.sit.indexOf(id);
    if(i>=0) userVehicleData.sit.splice(i,1); else userVehicleData.sit.push(id);
    userVehicleData.sitTs = userVehicleData.sit.length ? Date.now() : 0;
    saveUserVehicleData();
    renderSituatie('sitBlok'); renderSituatie('sitSheetBody');
    _refreshVtag();
    try{ logUsage('situatie', userVehicleData.sit.join(',')||'leeg'); }catch(e){ console.warn('logUsage mislukt:', e); }
  }catch(e){ console.warn('_refreshVtag mislukt:', e); }
}
function sitSetVeld(key,val){
  try{
    if(!userVehicleData) return;
    userVehicleData[key]=String(val||'').trim();
    if(!userVehicleData.sitTs) userVehicleData.sitTs=Date.now();
    saveUserVehicleData();
    if(key==='sitExtra') _refreshVtag();
  }catch(e){ console.warn('_refreshVtag mislukt:', e); }
}
function situatieWis(){
  try{
    if(!userVehicleData) return;
    userVehicleData.sit=[]; userVehicleData.sitExtra='';
    userVehicleData.sitKg=''; userVehicleData.sitPax=''; userVehicleData.sitTs=0;
    saveUserVehicleData();
    renderSituatie('sitBlok'); renderSituatie('sitSheetBody');
    _refreshVtag();
    showToast?.('Rijsituatie gewist — analyses rekenen weer met een lege auto');
  }catch(e){ console.warn('_refreshVtag mislukt:', e); }
}

// ── Chipraster + velden + voorbeeld van wat de AI ermee doet ──
function renderSituatie(hostId){
  const host=document.getElementById(hostId); if(!host) return;
  const defs=_sitDefs();
  if(!defs.length){ host.innerHTML='<div class="fc-uitleg fc-rood">Situatielijst niet geladen — controleer pidlane-data.js.</div>'; return; }
  const u=userVehicleData||{};
  const aan=function(id){ return Array.isArray(u.sit)&&u.sit.indexOf(id)>=0; };
  const esc=function(s){ return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); };

  const chips=defs.map(function(s){
    const a=aan(s.id);
    return '<button type="button" class="chip'+(a?' on':'')+'" aria-pressed="'+a+'" onclick="toggleSituatie(\''+s.id+'\')">'+esc(s.label)+'</button>';
  }).join('');

  // Extra invoervelden alleen tonen bij de situaties die ze nodig hebben.
  const velden=defs.filter(function(s){ return s.veld && aan(s.id); }).map(function(s){
    return PLCheck.veld(s.veld.lbl,'<input value="'+esc(u[s.veld.key])+'" placeholder="'+esc(s.veld.ph)+'" oninput="sitSetVeld(\''+s.veld.key+'\',this.value)">');
  }).join('');

  // Live voorbeeld: wat gaat de AI hier concreet mee doen?
  const act=situatieActief();
  const uniq=function(a){ const o=[]; a.forEach(function(x){ if(o.indexOf(x)<0) o.push(x); }); return o; };
  let verw=[], foc=[];
  act.forEach(function(s){ verw=verw.concat(s.verwacht||[]); foc=foc.concat(s.focus||[]); });
  verw=uniq(verw); foc=uniq(foc);
  let uitleg='';
  if(act.length){
    const li=function(arr,max){ return arr.slice(0,max).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join(''); };
    const meer=function(arr){ return arr.length>4?'<li>+ '+(arr.length-4)+' meer</li>':''; };
    uitleg='<div class="si-uitleg"><b class="fc-ok">'+PLCheck.ic('vink')+'Telt niet als defect (logisch bij deze situatie)</b><ul>'+li(verw,4)+meer(verw)+'</ul>'+
      '<b class="fc-let">'+PLCheck.ic('loep')+'Wordt juist strenger beoordeeld</b><ul>'+li(foc,4)+meer(foc)+'</ul></div>';
  }

  let sinds='';
  if(u.sitTs){
    const d=new Date(u.sitTs);
    const hh=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
    const uren=Math.round(((typeof SITUATIE_TTL_MS!=='undefined'&&SITUATIE_TTL_MS)?SITUATIE_TTL_MS:43200000)/3600000);
    sinds='<div class="fc-uitleg">Ingesteld om '+hh+' — vervalt automatisch na '+uren+' uur, zodat een oude vlag geen nieuwe analyse kleurt.</div>';
  }

  // INGEKLAPT IN HET VOERTUIGOVERZICHT (27-09-2026). Daar stonden elf chips,
  // een tekstveld en de uitleg altijd open, midden in het formulier: "te
  // druk". Dicht zie je alleen wat er aan staat; één tik klapt hem open. Het
  // eigen venster (☰ → Rijsituatie) staat altijd open: daar kom je voor.
  const inklap = hostId==='sitBlok';
  const open = !inklap || window._sitBlokOpen===true;
  const naam='Rijsituatie &amp; bijzonderheden';
  const kop='<div class="fc-bh si-kop">'+
      (inklap?'<button type="button" onclick="situatieKlap()" aria-expanded="'+open+'">'+naam+'<span class="si-pijl">'+PLCheck.ic('verder')+'</span></button>':'<span>'+naam+'</span>')+
      (act.length?'<span class="fc-n">'+act.length+' actief</span>':'')+'</div>';
  const wis=open?'<button type="button" class="fc-k" onclick="situatieWis()">Wissen</button>':'';
  if(!open){
    host.innerHTML=kop+'<div class="fc-uitleg">'+
      (act.length?act.map(function(s){ return esc(s.label); }).join(' · '):'Niets aangetikt. Tik om te kiezen wat er nu speelt (caravan, beladen, bergachtig…).')+'</div>';
    return;
  }
  host.innerHTML=
    kop+
    '<div class="fc-uitleg">Tik aan wat er <b>nu</b> speelt. Elke analyse rekent hiermee: wat logisch is bij deze situatie telt niet als defect, en wat juist kritisch wordt (koeling, laaddruk, laden) weegt zwaarder.</div>'+
    '<div class="chips">'+chips+'</div>'+
    velden+
    '<label class="fc-uitleg" for="uvSitExtra">Overige bijzonderheden voor deze meting</label>'+
    '<textarea id="uvSitExtra" class="diag-ta" rows="2" oninput="sitSetVeld(\'sitExtra\',this.value)" placeholder="bv. rijdt met winterbanden, dakdragers gemonteerd, net getankt bij onbekende pomp">'+esc(u.sitExtra)+'</textarea>'+
    uitleg+sinds+wis;
}

// ── Eigen sheet, bereikbaar via ☰ → 🎒 Rijsituatie (vlak vóór een analyse) ──
function openSituatie(){
  if(!featOn('feat_situatie')){ showToast?.('Functie uitgeschakeld door beheerder'); return; }
  loadUserVehicleData();
  let m=document.getElementById('situatieSheet');
  if(!m){
    m=document.createElement('div'); m.id='situatieSheet';
    PLCheck.ov(m).classList.add('plc-boven');
    document.body.appendChild(m);
  }
  m.innerHTML=PLCheck.pagina(PLCheck.kop({ ic:'caravan', titel:'Rijsituatie', sluit:'closeSituatie()' })+
    '<div id="sitSheetBody" class="fc-blok"></div><button type="button" class="fc-k hoofd" onclick="closeSituatie()">Klaar</button>');
  m.style.display='flex';
  renderSituatie('sitSheetBody');
}
function situatieKlap(){ window._sitBlokOpen=!window._sitBlokOpen; renderSituatie('sitBlok'); }
function closeSituatie(){ const m=document.getElementById('situatieSheet'); if(m) m.style.display='none'; }

// ── Promptblok: gaat mee met ELKE AI-rol (zie apiFetch) ──
// Twee lijsten plus één harde weegregel. De weegregel is het belangrijkste:
// zonder die regel noemt een model het hoge verbruik netjes "verklaarbaar"
// en zet het rapport daarna alsnog op oranje.
function _situatiePromptLine(){
  try{
    const act=situatieActief();
    const extra=String((userVehicleData||{}).sitExtra||'').trim();
    if(!act.length && !extra) return '';
    const uniq=function(a){ const o=[]; a.forEach(function(x){ if(o.indexOf(x)<0) o.push(x); }); return o; };
    let verw=[], foc=[];
    act.forEach(function(s){ verw=verw.concat(s.verwacht||[]); foc=foc.concat(s.focus||[]); });
    verw=uniq(verw); foc=uniq(foc);
    let txt='\n\nRIJSITUATIE / BIJZONDERHEDEN — door de gebruiker opgegeven, LEIDEND voor je interpretatie:\n';
    act.forEach(function(s){ txt+='- '+s.label+_sitVeldTxt(s)+'\n'; });
    if(extra) txt+='- Overig: '+extra+'\n';
    if(verw.length) txt+='\nVERWACHT BIJ DEZE SITUATIE — presenteer dit NIET als defect, maar benoem het als logisch gevolg van de situatie:\n'+verw.map(function(x){return '  - '+x;}).join('\n')+'\n';
    if(foc.length) txt+='\nJUIST EXTRA BELANGRIJK BIJ DEZE SITUATIE — geef dit voorrang en beoordeel het strenger dan normaal:\n'+foc.map(function(x){return '  - '+x;}).join('\n')+'\n';
    txt+='\nWEEGREGEL (hard): verlaag het eindoordeel/stoplicht NIET op grond van verschijnselen die hierboven onder VERWACHT staan — leg in plaats daarvan uit dat de opgegeven situatie ze verklaart. Verschuif je aandacht naar de punten onder EXTRA BELANGRIJK; daar mag je juist eerder aan de bel trekken. Noem de opgegeven situatie expliciet in je rapport en geef per relevante bevinding aan of die door de situatie wordt verklaard of niet. Zijn er geen meetwaarden voor een van de extra belangrijke punten, zeg dat dan eerlijk in plaats van er een oordeel over te geven.';
    return txt;
  }catch(e){ return ''; }
}
try{
  window.situatieActief=situatieActief; window.situatieKort=situatieKort;
  window.openSituatie=openSituatie;     window.closeSituatie=closeSituatie;
  window.toggleSituatie=toggleSituatie; window.situatieWis=situatieWis; window.situatieKlap=situatieKlap;
  window.sitSetVeld=sitSetVeld;         window.renderSituatie=renderSituatie;
  window._situatiePromptLine=_situatiePromptLine;
}catch(e){ console.warn('situatie-functies exporteren naar window mislukt:', e); }

// ════════════════════════════════════════════════════════════════
//  LOG-CENTRUM — alle logstromen op één plek (via ⋯-menu)
//  App-log (localLog) + BT/verbindingslog (_btLog), met per-log Wissen,
//  Opslaan (bestand), Versturen (mail naar support) en Reset datastroom.
// ════════════════════════════════════════════════════════════════
// openLogCenter() is vervallen — de testrun bevat het app-log, het BT-log en
// de TX/RX-gevallen op één tijdlijn. Zie pidlane-testrun.js.
function decodeVIN(vin){
  const wmi=vin.slice(0,3).toUpperCase();
  const wmiMap={
    'WVW':'Volkswagen','WVG':'Volkswagen','VWV':'Volkswagen',
    'WAU':'Audi','WA1':'Audi',
    'WBA':'BMW','WBS':'BMW','WBY':'BMW',
    'WDD':'Mercedes-Benz','WDC':'Mercedes-Benz','WD4':'Mercedes-Benz',
    'WF0':'Ford','WF1':'Ford','WF2':'Ford',
    'VF1':'Renault','VF3':'Peugeot','VF7':'Citroën',
    'TMB':'Skoda','VSS':'Seat',
    'W0L':'Opel','W0V':'Opel',
    'JHM':'Honda','JN1':'Nissan','JN8':'Nissan',
    'JT2':'Toyota','JT3':'Toyota','JT4':'Toyota',
    'JMZ':'Mazda','JM3':'Mazda','JM1':'Mazda','JM7':'Mazda',
    'KNA':'Kia','KMH':'Hyundai',
    'YV1':'Volvo','YV4':'Volvo',
    'ZAR':'Alfa Romeo','ZFA':'Fiat','ZFF':'Ferrari',
    'SAJ':'Jaguar','SAL':'Land Rover',
    // Europese en andere fabrieken (#588, 22-10-2026). In NL rijden vooral
    // auto's die níét in Japan of Korea gebouwd zijn: een Toyota Corolla of
    // C-HR komt uit Turkije (NMT), een Yaris uit Frankrijk (VNK), een Auris
    // uit Engeland (SB1). Zonder deze regels werd het "Onbekend merk", en viel
    // alles weg wat op het merk leunt (DTC-lookup, kenveldthermostaat, OBDb).
    'SB1':'Toyota','NMT':'Toyota','VNK':'Toyota','JTD':'Toyota','JTE':'Toyota','JTM':'Toyota','JTN':'Toyota',
    'JTH':'Lexus',
    'U5Y':'Kia','KNE':'Kia',
    'TMA':'Hyundai','NLH':'Hyundai','MAL':'Hyundai',
    'UU1':'Dacia',
    'SJN':'Nissan','VSK':'Nissan',
    'TSM':'Suzuki','JSA':'Suzuki',
    'SHH':'Honda','SHS':'Honda',
    'XMC':'Mitsubishi','JMB':'Mitsubishi',
    'VXK':'Opel',
    'VR3':'Peugeot','VR7':'Citroën','VR1':'DS',
    'WV1':'Volkswagen','WV2':'Volkswagen',
    'TRU':'Audi',
    'WDB':'Mercedes-Benz','W1K':'Mercedes-Benz','W1N':'Mercedes-Benz',
    'WMW':'Mini','WME':'Smart',
    'WP0':'Porsche','WP1':'Porsche',
    'XP7':'Tesla','LRW':'Tesla','5YJ':'Tesla',
    'LSJ':'MG','LGX':'BYD','LPS':'Polestar','LYV':'Volvo',   // gebouwd in China
  };
  const merk=wmiMap[wmi]||null;
  // Positie-10 jaarcode heeft een 30-jaars cyclus: dezelfde code staat voor
  // jaar, jaar-30 én jaar+30 (bv. 'D' = 1983, 2013 of 2043). Positie-7
  // onderscheidt de periode: een LETTER betekent modeljaar 2010+, een CIJFER
  // betekent 1980-2009. Zo wordt een 2013-auto niet langer als 1983 gelezen.
  // (RDW/datum eerste toelating blijft de leidende bron en overschrijft dit.)
  const YR_CYCLE='ABCDEFGHJKLMNPRSTVWXY123456789'; // 30 codes, start 1980/2010
  const yc=vin[9]?.toUpperCase();
  const ci=YR_CYCLE.indexOf(yc);
  let year='';
  if(ci>=0){
    const nu=new Date().getFullYear();
    let y;
    if(/^[1-5]/.test(vin)){
      // Noord-Amerika (WMI 1–5): de positie-7-regel is daar voorschrift.
      const p7=vin[6]?.toUpperCase()||'';
      const modern=/[A-Z]/.test(p7); // letter op positie 7 → 2010+
      y=(modern?2010:1980)+ci;
      if(y>nu+1) y-=30; // nooit in de toekomst → vorige cyclus
    } else {
      // Elders geldt die regel niet (#617): een Clio 2020 (VF1RJA0AXL…) heeft
      // een 0 op positie 7 en werd 1990. Neem de jongste cyclus die niet in de
      // toekomst ligt. Voor 1990–1995 kan dat dertig jaar mis zijn; daar
      // overschrijft de RDW het, en positie 10 is bij veel Europese merken
      // toch geen jaarcode.
      y=2010+ci;
      if(y>nu) y-=30;
    }
    year=y.toString();
  }
  return{merk:merk||'Onbekend merk',model:'',year,vin,wmi,brandstof:'',motor:''};
}

// ── PID DEFINITIELIJST BOUWEN NA DISCOVERY ──
// ════════════════════════════════════════
// PID DISCOVERY — 3 methoden met fallback
// ════════════════════════════════════════

// Methode 1: Bitmap — vraag 0100/0120/0140 etc.
// ── HET PROFIEL TEGEN DE STEUNBITS HOUDEN ─────────────────────────
// Op 18-08 bleken vier sensoren in de actieve selectie te staan die deze CX-5
// helemaal niet ondersteunt: 015C, 0146, 015E en 0114. De testrun (blok 6)
// mat het breed: 7 van de 62 PIDs in het profiel worden door de ECU ontkend,
// en dat zijn exact de zeven die in de sweep nooit antwoordden. De controle-PID
// 010C deed het overal wél, dus het lag niet aan het pollen of het batchen.
//
// Oorzaak: zodra het VIN bekend is slaat initConnection() de ontdekking over
// en laadt applyVinProfileIfKnown() de PID-lijst uit localStorage. Dat profiel
// is ooit gemaakt — vermoedelijk door de directe-poll-fallback — en werd
// sindsdien elke sessie hergebruikt zonder ooit tegen de bitmap gehouden te
// worden. Een fout die één keer is opgeslagen bleef daardoor voor altijd staan:
// tegels die nooit iets tonen, en pollbudget dat naar niets gaat.
//
// Deze functie leest alsnog de vier steunvragen (drie tot vier verzoeken, dus
// het snelle-startvoordeel blijft grotendeels overeind), gooit eruit wat de ECU
// ontkent, en schrijft het profiel opnieuw weg zodat het zichzelf herstelt.
//
// Wat de ECU níét noemt (mode 21/22, fabrikant-PIDs) blijft staan: daar bestaan
// geen steunbits voor, dus afwezigheid zegt daar niets.
// ══════════════════════════════════════════════════════════════════
// STEUNBITS — één plek waar staat wat de ECU ontkent
// ══════════════════════════════════════════════════════════════════
// Gemeten op 20-08 en de reden dat PLAN.md punt 1 vier ritten bleef hangen:
//
//   19:36:22  discovery uit de bitmaps      → 55 PIDs, precies conform
//   19:36:26  profiel opgeslagen            → 55 PIDs, schoon
//   19:36:49  applyVehiclePIDPreset()       → 26 PIDs erbij, waaronder 015C
//   19:37:51  blok 6 telt supportedPIDs     → 62, waarvan 7 ontkend
//
// De steunbitcontrole wérkte dus; drieëntwintig seconden later zette de
// merk-preset er `MAZDA: ['015C','0110']` bovenop — en 015C is precies de PID
// waarvan de bitmap NEE zegt en die op deze auto aantoonbaar dood is.
//
// Dit is "een fix die faalt door een fix" in zuivere vorm: de gate zat in
// profielTegenSteunbits(), niet in de preset, dus de preset liep er dwars
// doorheen. Zolang de bitmaps alleen lokaal in die ene functie leefden, kón
// geen andere plek ze raadplegen.
//
// Vandaar deze opslag. Wie een PID wil toevoegen vraagt het hier.
let _steunbits = {};        // blokstart (0,32,…,192) → 32-bits woord

function _steunbitsOnthoud(blokStart, woord){
  if(!isFinite(woord)) return;
  _steunbits[blokStart] = woord >>> 0;
}

// Wat déze sessie gemeten NO DATA gaf (#616, 05-11-2026): een steunblok dat
// niemand aankondigt en NO DATA zegt (status 'nee'), of een PID die
// plMeetBlok() los vroeg en NO DATA kreeg. Op de Nissan Leaf (geen mode 01)
// is dat elk blok — en zette de preset na Snel toch elf PIDs neer.
// Bewust GEEN steunbitwoord: profielTegenSteunbits() verwijdert op een woord,
// en één NO DATA van een trage ECU mag geen opgeslagen sensor kosten. Dit
// houdt alleen de preset tegen; een echt antwoord voegt hem gewoon toe.
let _steunNee = new Set();
function _steunNeeBlok(blokStart){
  for(let k=1;k<=31;k++) _steunNee.add('01'+(blokStart+k).toString(16).toUpperCase().padStart(2,'0'));
}

// true  = de ECU ondersteunt deze PID
// false = de ECU ontkent hem expliciet
// null  = onbekend (blok niet gelezen, of geen mode 01)
function ecuSteunt(pid){
  if(!/^01[0-9A-F]{2}$/i.test(String(pid||''))) return null;   // mode 21/22 heeft geen steunbits
  const n = parseInt(String(pid).slice(2), 16);
  if(!isFinite(n) || n < 1) return null;
  const blok = Math.floor((n - 1) / 32) * 32;
  const w = _steunbits[blok];
  if(w === undefined) return null;                             // niets gelezen → niets beweren
  const positie = n - blok;                                    // 1..32
  return ((w >>> (32 - positie)) & 1) === 1;
}

// Toevoegen mag, tenzij de ECU de PID expliciet ontkent of hij deze sessie
// gemeten NO DATA gaf (_steunNee). Verder telt onbekend als ja:
// afwezigheid van bewijs is hier geen bewijs van afwezigheid, en een te gretige
// zeef is erger dan de kwaal — deze fix verwijdert sensoren.
function magToevoegen(pid){
  const s = ecuSteunt(pid);
  if(s === true) return true;
  return s !== false && !_steunNee.has(String(pid||'').toUpperCase());
}

// WAAR DEZE ZEEF WEL EN NIET HOORT — nagelopen 20-08, alle vijf de plekken
// die supportedPIDs uitbreiden:
//
//   discoverPIDsBitmap()      voegt toe OMDAT de bit aan staat        → geen zeef,
//                             dat is de bron zelf
//   discoverPIDsDirect()      voegt toe NA een echt antwoord          → geen zeef
//   deepRefreshPIDs()         voegt toe NA een echt antwoord          → geen zeef
//   plMeetBlok()              voegt toe NA een echt antwoord          → geen zeef
//                             (blok verwacht maar bitmap onleesbaar, 23-10-2026)
//   profielTegenSteunbits()   vult aan OMDAT de bit aan staat         → geen zeef
//   probeUitgebreid()         mode 21/22, heeft geen steunbits        → geen zeef
//   applyVehiclePIDPreset()   voegt toe op AANNAME (merk + brandstof) → ZEEF
//
// De scheidslijn is niet "welke module" maar "op bewijs of op aanname".
// Een PID die daadwerkelijk antwoordt bestaat, wat de bitmap ook beweert —
// bitmaps liegen soms, een geldig antwoord niet. Alleen wie toevoegt zonder
// te meten moet langs de steunbits.
//
// Voeg je hier ooit een zesde plek toe: bepaal eerst in welke van die twee
// categorieën hij valt. Dat is de vraag die bij de vorige vier fixes is
// overgeslagen.

window.ecuSteunt = ecuSteunt;
window.magToevoegen = magToevoegen;
window.steunbitsRuw = function(){ return Object.assign({}, _steunbits); };
window.steunNeeRuw = function(){ return Array.from(_steunNee).sort(); };

// Puur. De steunbits van ÉÉN bitmapvraag (0100, 0120, …) over alle ECU's
// samen (#586). Op een functionele vraag antwoordt elke emissie-ECU met zijn
// eigen regel: motor, bak, hybride-ECU. Wat één ECU aanbiedt, biedt de auto
// aan; 015B (hybride accu) komt bij Toyota alleen van 7EA. Tot 22-10-2026 las
// de discovery alleen de eerste regel. null = geen enkele leesbare bitmap.
function plSteunbitsUit(raw, q){
  const kop='41'+String(q).slice(2).toUpperCase();
  let w=null;
  String(raw||'').split(/[\r\n]+/).forEach(function(l){
    const hex=l.replace(/[^0-9A-Fa-f]/g,'').toUpperCase();
    const i=hex.indexOf(kop);
    if(i<0) return;
    const d=hex.slice(i+kop.length, i+kop.length+8);
    if(d.length<8) return;
    const v=parseInt(d,16);
    if(!isNaN(v)) w=((w||0)|v)>>>0;
  });
  return w;
}

// ── DE STEUNBITMAPS LEZEN — HERHALEN, EN EEN GAT DICHTMETEN (23-10-2026) ──
// Tot deze datum werd elke bitmap precies één keer gevraagd. Kwam 0100 leeg of
// te laat terug terwijl 0120 wél antwoordde, dan was supportedPIDs niet leeg,
// sprong geen enkele terugval aan en ontbrak het hele blok 01–20: toerental,
// snelheid, koelwater, belasting. Dat profiel werd opgeslagen, en de
// profielcontrole kon alleen verwijderen — het gat bleef dus voor altijd.
//
// Drie regels sindsdien:
//   1. Een bitmap die onleesbaar terugkomt (leeg, ERROR, STOPPED, geen kop)
//      wordt tot PL_STEUN_POGINGEN keer gevraagd, met een ruimere time-out.
//      NO DATA wordt alleen geloofd als niets het blok aankondigt. De ELM zegt
//      NO DATA ook als een trage ECU te laat is, dus op 0100 (elke OBD-auto
//      heeft hem) en op een blok dat de vorige bitmap aankondigt (laatste bit
//      aan) wordt het herhaald zoals een leeg antwoord.
//   2. Blijft een blok onleesbaar terwijl het er hoort te zijn (blok 0 altijd,
//      een hoger blok als de vorige bitmap zijn laatste bit aan heeft), dan
//      worden de 31 PIDs van dat blok één voor één gevraagd, via het scanslot
//      (#191): wat antwoordt bestaat.
//   3. 01C0 (C1–E0) hoort erbij; GEEN_SENSOR_PIDS kende hem al.
const PL_STEUN_BLOKKEN = ['0100','0120','0140','0160','0180','01A0','01C0'];
const PL_STEUN_POGINGEN = 3;
const PL_STEUN_MS = [4000, 6000, 8000];

// Wordt dit blok aangekondigd? 0100 altijd; een hoger blok als de vorige
// bitmap gelezen is en zijn laatste bit aan heeft. Puur.
function plBlokVerwacht(q, uitslag){
  const b=parseInt(String(q).slice(2),16);
  if(b===0) return true;
  const v=uitslag && uitslag[b-32];
  return !!(v && v.status==='ok' && (v.w & 1));
}

// {w, status}: status 'ok' (w = woord), 'nee' (blok bestaat niet), 'onleesbaar'.
async function plLeesSteunbitmap(q, verwacht){
  if(verwacht===undefined) verwacht = q==='0100';
  let laatste = '';
  for(let i=0;i<PL_STEUN_POGINGEN;i++){
    let r='';
    try{ r=await sendCmd(q, PL_STEUN_MS[i]||8000); }catch(e){ console.warn('sendCmd '+q+' mislukt:', e); }
    laatste = String(r||'');
    const w=plSteunbitsUit(laatste, q);                    // alle ECU's samen (#586)
    if(w!==null) return { w, status:'ok', pogingen:i+1 };
    if(!verwacht && /NO DATA/i.test(laatste)) return { w:null, status:'nee', pogingen:i+1 };
    if(i<PL_STEUN_POGINGEN-1) await delay(250*(i+1));
  }
  btDiag(`${q}: na ${PL_STEUN_POGINGEN} pogingen geen leesbare bitmap (${laatste.trim().slice(0,30)||'leeg'})`,'warn');
  return { w:null, status:'onleesbaar', pogingen:PL_STEUN_POGINGEN };
}

// Welke onleesbare blokken moeten er zijn? Puur, zodat het te toetsen is.
// uitslag: blokstart → {status, w}
function plBlokkenTeMeten(uitslag){
  const uit=[];
  PL_STEUN_BLOKKEN.forEach(function(q){
    const b=parseInt(q.slice(2),16);
    const u=uitslag[b];
    if(!u || u.status!=='onleesbaar') return;
    if(plBlokVerwacht(q, uitslag)) uit.push(b);
  });
  return uit;
}

// De 31 sensor-PIDs van een blok één voor één (de 32e is de volgende bitmap).
// Via PLScanSlot, net als diep zoeken: lege antwoorden zijn hier de verwachting.
async function plMeetBlok(blok){
  const lijst=[];
  for(let k=1;k<=31;k++) lijst.push('01'+(blok+k).toString(16).toUpperCase().padStart(2,'0'));
  let erbij=0;
  const sweep=async(stuur)=>{
    for(const pid of lijst){
      if(supportedPIDs.has(pid)) continue;
      const r=await stuur(pid,1500);
      const kop='41'+pid.slice(2);
      const hex=String(r||'').replace(/[^0-9A-Fa-f]/g,'').toUpperCase();
      if(r && !/NO DATA|ERROR|UNABLE|STOPPED/i.test(r) && hex.indexOf(kop)>=0){ supportedPIDs.add(pid); erbij++; }
      // Alleen een kale NO DATA is een meting; leeg, ERROR of STOPPED zegt niets.
      else if(r && /NO DATA/i.test(r) && hex.indexOf(kop)<0 && !/ERROR|STOPPED|UNABLE/i.test(r)) _steunNee.add(pid);
    }
  };
  if(window.PLScanSlot && typeof PLScanSlot.doe==='function') await PLScanSlot.doe('bitmapgat '+blok.toString(16), {}, sweep);
  else{
    btDiag('PLScanSlot ontbreekt: het bitmapgat wordt zonder busslot dichtgemeten (#191)','warn');
    await sweep(async (pid,t)=>{ const r=await sendCmd(pid,t); await delay(30); return r; });
  }
  btDiag(`Blok ${blok.toString(16).toUpperCase().padStart(2,'0')}: bitmap onleesbaar, per PID gemeten → +${erbij}`, erbij?'ok':'warn');
  return erbij;
}

async function profielTegenSteunbits(){
  if(typeof supportedPIDs==='undefined' || !supportedPIDs.size) return 0;
  _steunbits = {};                                        // geen woord van een vorige auto laten staan
  _steunNee = new Set();
  const bits={}, uitslag={};
  // Verbinding weg of vervangen: antwoorden van een ander horen niet in dit profiel (#815).
  const voorbij=(typeof plRondeVoorbij==='function') ? plRondeVoorbij() : ()=>false;
  for(const q of PL_STEUN_BLOKKEN){
    const u=await plLeesSteunbitmap(q, plBlokVerwacht(q, uitslag));
    if(voorbij()) return 0;
    uitslag[parseInt(q.slice(2),16)]=u;
    if(u.status==='nee') _steunNeeBlok(parseInt(q.slice(2),16));
    if(u.status!=='ok') continue;
    bits[parseInt(q.slice(2),16)]=u.w;
    _steunbitsOnthoud(parseInt(q.slice(2),16), u.w);   // ook bewaren voor andere modules
  }
  if(!Object.keys(bits).length){
    btDiag('Steunbits niet leesbaar — profiel ongewijzigd gelaten','warn');
    return 0;
  }

  const weg=[];
  Array.from(supportedPIDs).forEach(pid=>{
    if(!/^01[0-9A-F]{2}$/i.test(pid)) return;            // geen mode 01 → geen steunbit
    const n=parseInt(pid.slice(2),16);
    const blok=Math.floor((n-1)/32)*32;
    const w=bits[blok];
    if(w===undefined) return;                            // blok niet gelezen → niets beweren
    const positie=n-blok;                                // 1..32
    if(((w>>>(32-positie))&1)===0) weg.push(pid);
  });

  // En de andere kant op (23-10-2026): wat de bitmap noemt maar het profiel
  // mist, komt erbij. Tot deze datum kon deze controle alleen weghalen, dus een
  // profiel met een gat (0100 één keer gemist) bleef dat gat houden.
  const erbij=[];
  Object.keys(bits).forEach(function(b){
    const blok=+b, w=bits[b];
    for(let i=0;i<32;i++){
      if(!(w&(0x80000000>>>i))) continue;
      const pid='01'+(blok+i+1).toString(16).toUpperCase().padStart(2,'0');
      if(!supportedPIDs.has(pid)) erbij.push(pid);
    }
  });
  erbij.forEach(p=>supportedPIDs.add(p));
  profielTegenSteunbits.erbij=erbij.length;

  if(!weg.length && !erbij.length){ btDiag('Profiel klopt met de steunbits — niets verwijderd of aangevuld','ok'); return 0; }

  weg.forEach(p=>{ supportedPIDs.delete(p); try{ activePIDs.delete(p); }catch(e){ console.warn('activePIDs.delete mislukt:', e); } });
  if(weg.length){
    const namen=weg.map(p=>{ try{ const d=getPidDef(p); return p+(d&&d.name?' ('+d.name+')':''); }catch(e){ return p; } });
    log(`🧹 ${weg.length} sensoren uit het profiel verwijderd — deze auto ondersteunt ze niet: ${namen.join(', ')}`,'ok');
    btDiag(`Profiel opgeschoond: ${weg.join(', ')}`,'ok');
  }
  if(erbij.length){
    log(`➕ ${erbij.length} sensoren aan het profiel toegevoegd — de auto meldt ze, het profiel miste ze: ${erbij.join(', ')}`,'ok');
    btDiag(`Profiel aangevuld: ${erbij.join(', ')}`,'ok');
  }

  // Profiel opnieuw wegschrijven, anders staat dezelfde fout er de volgende
  // sessie gewoon weer.
  try{ if(typeof saveVinProfile==='function' && vehicleInfo?.vin) saveVinProfile(vehicleInfo.vin); }catch(e){ console.warn('saveVinProfile mislukt:', e); }
  try{ herijkPidGate('profiel tegen steunbits gehouden'); }catch(e){ console.warn('herijkPidGate mislukt:', e); }
  return weg.length;
}
profielTegenSteunbits.erbij=0;

// Geeft {uitslag, gemeten, onleesbaar} terug; de aanroeper meldt wat er misging.
async function discoverPIDsBitmap(){
  _steunbits = {};                                        // geen woord van een vorige auto laten staan
  _steunNee = new Set();
  const uitslag={};
  const voorbij=(typeof plRondeVoorbij==='function') ? plRondeVoorbij() : ()=>false;   // #815
  for(const rangeCmd of PL_STEUN_BLOKKEN){
    const base=parseInt(rangeCmd.slice(2),16);
    const u=await plLeesSteunbitmap(rangeCmd, plBlokVerwacht(rangeCmd, uitslag));
    if(voorbij()) return { uitslag, gemeten:0, onleesbaar:[] };
    uitslag[base]=u;
    if(u.status==='nee') _steunNeeBlok(base);
    if(u.status!=='ok') continue;
    const bitmap=u.w;
    const bitmapHex=bitmap.toString(16).toUpperCase().padStart(8,'0');
    // De discovery leest dezelfde bitmaps als profielTegenSteunbits().
    // Hier bewaren betekent dat de preset straks weet wat de ECU ontkent, ook
    // als die controle niet meer apart draait (verse discovery slaat hem over).
    try{ _steunbitsOnthoud(base, bitmap); }catch(e){ console.warn('_steunbitsOnthoud mislukt:', e); }
    if(bitmap===0) continue;

    let found=0;
    for(let i=0;i<32;i++){
      if(bitmap&(0x80000000>>>i)){
        const pn=base+i+1;
        supportedPIDs.add('01'+pn.toString(16).toUpperCase().padStart(2,'0'));
        found++;
      }
    }
    btDiag(`${rangeCmd}: ${bitmapHex} → +${found} PIDs (totaal ${supportedPIDs.size})${u.pogingen>1?' — '+u.pogingen+'e poging':''}`,'info');

    // P6: NIET stoppen op een ontbrekende continuation-bit. Sommige ECU's
    // rapporteren ranges niet-aaneengesloten; door door te pollen vinden we
    // ook hogere PIDs (≥0160) die anders gemist zouden worden. De extra
    // queries kosten weinig en voorkomen "auto kan het wel, maar app vraagt
    // het niet op". (Was: break bij !lastBitSet.)
  }
  const teMeten=plBlokkenTeMeten(uitslag);
  let gemeten=0;
  for(const b of teMeten) gemeten+=await plMeetBlok(b);
  return { uitslag, gemeten, onleesbaar:teMeten };
}

// Methode 2: Directe poll — probeer bekende PIDs één voor één
async function discoverPIDsDirect(){
  const testPIDs=['010C','010D','0105','010B','010F','0111','0104','0146','0142','015C'];
  let found=0;
  const voorbij=(typeof plRondeVoorbij==='function') ? plRondeVoorbij() : ()=>false;   // #815
  for(const pid of testPIDs){
    const resp=await sendCmd(pid);
    if(voorbij()) return;
    if(resp&&!resp.includes('NO DATA')&&!resp.includes('ERROR')&&!resp.includes('UNABLE')&&resp.includes('41')){
      supportedPIDs.add(pid);
      found++;
      btDiag(`Direct poll: ${pid} werkt ✓`,'ok');
    }
    await delay(50);
  }
  btDiag(`Directe poll: ${found} PIDs gevonden`,'info');
}

// ── DIEP ZOEKEN: hervind PIDs + zoek namen voor naamloze PIDs ──────────
// Volledige SAE J1979 mode-01 standaardnamen (dekt de "PID XX"-gevallen)
// → SAE_PID_NAMES verplaatst naar pidlane-data.js
async function deepRefreshPIDs(){
  const st=document.getElementById('pidRefreshStatus');
  const btn=document.getElementById('pidRefreshBtn');
  if(!connected && !demoMode){ if(st) st.textContent='⚠ Eerst verbinden'; return; }
  if(demoMode){ if(st) st.textContent='Demo: PID-lijst verversen...'; try{ demoRefresh(); }catch(e){ console.warn('demoRefresh mislukt:', e); } if(st) st.textContent='✓ Ververst (demo)'; return; }
  if(btn) btn.disabled=true;
  const before=supportedPIDs.size;
  try{
    if(st) st.textContent='Bitmap-ranges opnieuw scannen...';
    await discoverPIDsBitmap();
    if(st) st.textContent='Directe poll van bekende PIDs...';
    await discoverPIDsDirect();
    /* Extra: poll óók range 01 01..60 één voor één — 96 stuks, en de meeste
       bestaan op een gegeven auto niet.

       DIT LOOPT SINDS #191 VIA PLScanSlot, en dat is geen netheid maar een
       reparatie. De lege antwoorden die deze sweep met opzet oplevert werden
       door PLBus.note() als fout geteld (foutPct naar ~100% → PLBusGate dicht
       → waakronde en watchers melden sensoren als uitgevallen) en door
       trackBtQuality() als een dode socket gelezen (zes lege op rij → volledige
       herverbinding, midden in de scan). Gemeld uit het gebruik: de dip
       leverde meerdere waarschuwingen in rapporten op.

       Het slot doet drie dingen die bij elkaar horen: de bus claimen (zodat de
       pollus er niet doorheen meet én andersom), de scanvlag zetten die die
       twee bewakers stil houdt, en een ATI-hartslag als vangnet — want die
       vlag zet de dode-socket-detectie uit, en dan moet je zelf merken dat de
       verbinding weg is.

       Alleen DEZE sweep gaat erdoorheen. discoverPIDsBitmap() en
       discoverPIDsDirect() hierboven vragen tien bekende PIDs en houden hun
       gewone bescherming; die hebben het probleem niet en hoeven het vangnet
       dus ook niet kwijt. */
    if(st) st.textContent='Diepe poll extra PIDs...';
    const extra=[];
    for(let n=0x01;n<=0x60;n++){ extra.push('01'+n.toString(16).toUpperCase().padStart(2,'0')); }
    const sweep = async (stuur)=>{
      for(const pid of extra){
        if(supportedPIDs.has(pid)) continue;
        const resp=await stuur(pid,800);
        if(resp&&resp.includes('41')&&!/NO DATA|ERROR|UNABLE/.test(resp)){ supportedPIDs.add(pid); }
      }
    };
    if(window.PLScanSlot && typeof PLScanSlot.doe==='function'){
      await PLScanSlot.doe('diep zoeken', {}, sweep);
    }else{
      // Geen slot geladen: dan nog liever de sweep dan geen diep zoeken — maar
      // wél met de melding erbij, want dit is de stand waarin de dip terugkomt.
      console.warn('PLScanSlot ontbreekt — de diepe poll draait zonder busslot en zonder scanvlag (#191)');
      try{ btDiag('PLScanSlot ontbreekt: de diepe poll kan valse waarschuwingen geven (#191)','warn'); }
      catch(e){ console.warn('melding niet gelogd', e); }
      await sweep(async (pid,t)=>{ const r=await sendCmd(pid,t); await delay(30); return r; });
    }
    // Namen invullen voor naamloze PIDs via SAE-tabel
    if(st) st.textContent='Namen opzoeken...';
    let named=0;
    supportedPIDs.forEach(pid=>{
      if(ALL_PID_DEFS[pid]) return;             // heeft al een naam
      const suf=pid.slice(2).toUpperCase();
      if(SAE_PID_NAMES[suf]){
        // unit 'raw', niet '': vanaf 64 zijn bijna alle PIDs blokken die met
        // een steunbitmap beginnen, en b[0] is dan die bitmap — geen meting.
        // Met '' kwam hij als sensor met een geloofwaardig getal in beeld;
        // 'raw' houdt hem op trede 'duidbaar' tegen (pidGate) en laat de naam
        // staan in de lijst van gevonden PIDs (26-09-2026).
        ALL_PID_DEFS[pid]={name:SAE_PID_NAMES[suf],unit:'raw',min:0,max:255,cat:'Overig',parse:b=>b[0]};
        named++;
      }
    });
    // rebuildPidDefsCache() heeft nooit bestaan; de typeof-guard maakte dat
    // onzichtbaar. buildDiscoveredPIDList() hieronder doet het echte werk.
    buildDiscoveredPIDList();
    const gained=supportedPIDs.size-before;
    if(st) st.textContent=`✓ +${gained} PIDs, ${named} namen toegevoegd (totaal ${supportedPIDs.size})`;
    log(`🔄 Diep zoeken: +${gained} PIDs, ${named} namen, totaal ${supportedPIDs.size}`,'ok');
  }catch(e){
    if(st) st.textContent='Fout: '+e.message;
    log('Diep zoeken fout: '+e.message,'err');
  }finally{
    if(btn) btn.disabled=false;
  }
}

// Methode 3: Standaard set — altijd beschikbaar als fallback
function loadDefaultPIDs(){
  // Gebruik voertuiginfo als beschikbaar, anders generieke benzine-set
  const merk = vehicleInfo?.merk || '';
  const brandstof = (vehicleInfo?.brandstof || '').toLowerCase();
  const jaar = parseInt(vehicleInfo?.year) || 0;
  applyVehiclePIDPreset(merk, brandstof, jaar);
}

// ── VOERTUIG-SPECIFIEKE PID PRESET ──────────────────────────────────────────
// Laadt de juiste PID-set op basis van brandstoftype + bouwjaar + merk.
// Roep aan na RDW-lookup (als verbonden) of als fallback bij lege discovery.
// ── De preset als aanname, en wat OBDb erover zegt (#616, #670) ────────
// applyVehiclePIDPreset() voegt op merk en brandstof toe, en "onbekend telt
// als ja" zolang een steunbitblok onleesbaar is. Op de nagebouwde vloot gaf
// dat bij de Nissan Leaf (geen mode 01) elf spook-PIDs. Wat de preset zonder
// bewijs toevoegde, staat hier. Zodra de steunlijst van model en bouwjaar
// binnen is (PLEigen.zoekObdb → mode01), gaat eruit wat daar niet in staat,
// geen steunbit heeft en nooit een geldige waarde gaf. Een PID die wél
// antwoordde blijft, wat OBDb ook zegt: een geldig antwoord liegt niet.
const _presetAanname = new Set();
function presetNaSteun(mode01){
  if(!Array.isArray(mode01)) return [];
  const heeft = new Set(mode01.map(x => String(x).toUpperCase()));
  const weg = [];
  _presetAanname.forEach(p => {
    if(heeft.has(p)) return;
    if(typeof ecuSteunt === 'function' && ecuSteunt(p) === true) return;
    if(typeof _pidHealth !== 'undefined' && _pidHealth && _pidHealth[p] === 'ok') return;
    weg.push(p);
  });
  weg.forEach(p => {
    _presetAanname.delete(p);
    supportedPIDs.delete(p);
    pidOpruimen(p, 'de preset nam hem aan, maar OBDb kent hem niet voor dit model en bouwjaar en de auto bevestigde hem nooit');
  });
  if(weg.length){
    btDiag(`Preset na OBDb: ${weg.length} aangenomen sensoren weg die dit model niet heeft: ${weg.join(', ')}`, 'ok');
    buildDiscoveredPIDList();
  }
  return weg;
}
function presetAanname(){ return Array.from(_presetAanname); }
window.presetNaSteun = presetNaSteun;
window.presetAanname = presetAanname;

function applyVehiclePIDPreset(merk, brandstof, jaar){
  const b = (brandstof||'').toLowerCase();
  const y = parseInt(jaar) || 0;
  const m = (merk||'').toUpperCase();

  // Basis PIDs — altijd aanwezig op elke OBD2 auto (SAE J1979 verplicht)
  const basis = ['010C','010D','0105','010B','010F','0111','0104','0146','0142'];

  // Benzine-specifiek
  const benzine = ['0106','0107','0114','0115','010A','010E','012F','015E','012C'];

  // Diesel-specifiek (geen lambda, wel roetfilter en raildruk)
  const diesel = ['0104','010B','0123','012C','0142','015E'];

  // Hybride/elektrisch extra
  const hybride = ['0142','0143','015B'];

  // Modern (2010+): uitgebreidere set
  const modern = ['0143','015C','015A','014A','0133','0121','011F'];

  // Oud (voor 2004): minder PIDs beschikbaar
  const oud = ['010C','010D','0105','010B','010F','0104'];

  let preset;
  if(b.includes('elektr')){
    preset = [...basis, ...hybride, '015B','0142'];
    btDiag('PID preset: Elektrisch','info');
  } else if(b.includes('hybr')){
    // De verbranding van déze hybride (aandrijfProfiel, 07-11-2026): een
    // diesel-hybride kreeg hier de benzineset met lambda en zonder raildruk.
    // Het gaspedaal hoort erbij: de Energie-meter rekent er het gevraagde
    // vermogen uit, en toerental zegt op een hybride de helft van de tijd 0.
    let dsl=false;
    try{ dsl=(typeof isDieselMotor==='function') && isDieselMotor(); }
    catch(e){ console.warn('PID-preset: verbranding onleesbaar — benzineset', e); }
    preset = [...basis, ...(dsl ? diesel : benzine), ...hybride, '0149', '015A', ...(y>=2010?modern:[])];
    btDiag('PID preset: Hybride ('+(dsl?'diesel':'benzine')+')','info');
  } else if(b.includes('diesel')){
    preset = [...basis, ...diesel, ...(y>=2010?modern:[])];
    btDiag(`PID preset: Diesel ${y>=2010?'(modern)':'(oud)'}`, 'info');
  } else if(y > 0 && y < 2004){
    preset = oud;
    btDiag('PID preset: Pre-2004 (beperkte set)','info');
  } else {
    // Benzine of onbekend
    preset = [...basis, ...benzine, ...(y>=2010?modern:[])];
    btDiag(`PID preset: Benzine ${y>=2010?'(modern)':'(standaard)'}`, 'info');
  }

  // Merk-specifieke aanvullingen — groepering komt uit merkGroep() in
  // pidlane-data.js (ronde 9). Hier stond een eigen kopie van dezelfde
  // groepering; die kende alleen exact gespelde merknamen. merkGroep()
  // normaliseert (accenten, spaties, streepjes) en matcht op voorvoegsel,
  // dus 'Volkswagen Golf', 'VW' en Cupra vallen nu ook in de VAG-bak.
  // De PIDs per bak zijn ongewijzigd. OPEL/VAUXHALL staat er bewust niet
  // in: de oude kopie had voor Opel ook geen aanvulling.
  const MERK_EXTRA_PIDS = {
    BMW:    ['015C','0143'],
    VAG:    ['0123','015C'],
    FORD:   ['0122','015D'],
    MAZDA:  ['015C','0110'],
    TOYOTA: ['015B','015C'],
  };
  const groep = (typeof merkGroep==='function') ? merkGroep(merk) : '';
  if(groep && MERK_EXTRA_PIDS[groep]) preset.push(...MERK_EXTRA_PIDS[groep]);

  // Dedupliceer, en houd elke kandidaat tegen de steunbits.
  //
  // Zonder deze zeef zette de preset PIDs terug die de ECU net had ontkend.
  // Gemeten op 20-08: MAZDA voegt 015C toe (motorolietemperatuur), terwijl
  // 4140FAD08C81 daar NEE voor zegt en de PID op deze CX-5 nooit antwoordt.
  // De tegel verscheen dan wel maar bleef leeg, en het pollbudget ging naar
  // een sensor die niet bestaat.
  //
  // Onbekend telt als toegestaan: is het blok niet gelezen, dan beweert de
  // zeef niets. Een preset die te veel weggooit is erger dan de kwaal.
  const uniq = [...new Set(preset)];
  const geweigerd = [];
  uniq.forEach(p => {
    if(typeof magToevoegen === 'function' && !magToevoegen(p)){ geweigerd.push(p); return; }
    // Alleen een aanname als niets hem bevestigt: niet al ontdekt, geen steunbit.
    if(!supportedPIDs.has(p) && !(typeof ecuSteunt === 'function' && ecuSteunt(p) === true)) _presetAanname.add(p);
    supportedPIDs.add(p);
  });
  const toegevoegd = uniq.length - geweigerd.length;
  btDiag(`Voertuig-preset geladen: ${toegevoegd} PIDs (${m||'onbekend'} ${jaar||'?'} ${b||'benzine'})`, 'ok');
  if(geweigerd.length){
    btDiag(`Preset: ${geweigerd.length} niet toegevoegd, ECU ontkent ze: ${geweigerd.join(', ')}`,'ok');
    log(`🧹 Preset sloeg ${geweigerd.length} sensoren over die deze auto niet heeft: ${geweigerd.join(', ')}`,'ok');
  }
  log(`🔧 PID preset: ${toegevoegd} PIDs voor ${m||'onbekend'} ${b||'benzine'} ${jaar||''}`, 'ok');
  buildDiscoveredPIDList();
}

// ── UITBREIDING: volledige standaard SAE J1979 mode-01 PID database ──
// Geeft alle via bitmap ontdekte PIDs een naam, eenheid en correcte formule
// → ALL_PID_DEFS_EXT verplaatst naar pidlane-data.js

// ══════════════════════════════════════════════════════════════════
// PID-GEZONDHEID — bepaalt bij eerste uitlezing welke PIDs gezond zijn,
// welke twijfelachtig en welke onzin (dood/parsefout/niet bij auto).
// Ongezonde PIDs worden in de lijst uitgegrijsd (niet selecteerbaar),
// tenzij de gebruiker "Toon alles" aanzet.
// ══════════════════════════════════════════════════════════════════
let _pidHealth={};            // pid -> 'ok' | 'twijfel' | 'onzin'
let _showAllPIDs=false;       // toggle: ook ongezonde PIDs selecteerbaar tonen

// Kern-PIDs die — als ze gezond zijn — automatisch geselecteerd worden
// → KERN_PIDS verplaatst naar pidlane-data.js

// Afbreekvlag voor de gezondheidscheck. Wordt gezet door de ✕ in de
// busy-pill (zie showBusyPill in pidlane-theme.js). De lus controleert hem
// per PID, zodat afbreken binnen één request-tijd merkbaar is en niet pas
// na de volle sweep.
let _healthAbort=false;
function healthScanAfbreken(){ _healthAbort=true; }
window.healthScanAfbreken=healthScanAfbreken;

// Neemt het bewaarde oordeel uit het voertuigprofiel over i.p.v. opnieuw te
// meten. Alleen aanroepen na expliciete bevestiging van de gebruiker.
// PIDs die in het profiel ontbreken krijgen 'ok' — een onbekende sensor
// mag niet stilzwijgend uitgegrijsd raken.
function healthUitProfiel(health){
  if(!health || typeof health!=='object') return false;
  _pidHealth={};
  let n=0;
  supportedPIDs.forEach(pid=>{
    const h=health[pid];
    _pidHealth[pid] = (h==='ok'||h==='twijfel'||h==='onzin'||h==='nodata') ? h : 'ok';
    if(health[pid]!==undefined) n++;
  });
  btDiag(`⚡ Gezondheid uit profiel overgenomen (${n}/${supportedPIDs.size} bekend) — scan overgeslagen`,'info');
  autoSelectHealthyKern();
  buildDiscoveredPIDList();
  try{ refreshLegeTegels(); }catch(e){ console.warn('refreshLegeTegels mislukt:', e); }
  return true;
}
window.healthUitProfiel=healthUitProfiel;

// ── HERZIENING: een geslaagde meting spreekt het oordeel tegen (#78) ──
// Tot 02-09-2026 werd _pidHealth op precies twee momenten gevuld — de scan bij
// het verbinden, of het bewaarde voertuigprofiel — en daarna nooit meer.
// initialHealthScan() doet één uitvraag per PID met een timeout van 1500 ms;
// komt daar niets uit, dan staat 'nodata' er voor de rest van de sessie.
//
// Dat is niet vrijblijvend: autoSelectHealthyKern() en de PID-gate draaien op
// dit oordeel, dus een sensor die één keer te traag was blijft een sessie lang
// uitgegrijsd. En het profiel wordt bewaard, dus een toevallig misgelopen
// uitvraag wordt een blijvend feit over dit voertuig.
//
// Het bewijs (run van 01-09): 0101, 0121, 012E en 016D stonden als niet-ok in
// blok 11, terwijl blok 3 ze in dezelfde run alle vier gewoon uitlas. 016D is
// een meerframe-antwoord — de meest waarschijnlijke kandidaat om in 1500 ms te
// sneuvelen.
//
// DRIE KEUZES DIE ERIN ZITTEN:
//
//   1. Alleen naar BOVEN herzien. Een 'nodata' of 'onzin' dat wordt
//      tegengesproken vervalt; een 'ok' wordt hier nooit slechter gemaakt. Dat
//      oordeel hoort bij de scan en bij assessPidQuality met history, niet bij
//      één losse meting.
//   2. Dezelfde meetlat als de scan: assessPidQuality(pid, val, true). Een
//      geslaagde párse is niet genoeg — een waarde ver buiten het fysieke
//      bereik blijft onzin, ook al kwam hij netjes binnen.
//   3. Het gaat naar het logboek. "Stilletjes beter worden" is precies de vorm
//      waarin #29 en #74 maandenlang bleven staan; wie het profiel later
//      terugleest moet kunnen zien waarom er iets veranderd is.
//
// De lijstweergave wordt gebundeld bijgewerkt: dit kan tijdens het pollen
// meerdere keren per seconde langskomen, en buildDiscoveredPIDList() is te duur
// om per meting te draaien.
let _healthHerzienT=null;
function plHealthHerzien(pid, val){
  try{
    if(typeof _pidHealth==='undefined' || !_pidHealth) return null;
    const oud=_pidHealth[pid];
    if(oud!=='nodata' && oud!=='onzin') return null;      // niets te herzien
    let q=null;
    try{ q=(typeof assessPidQuality==='function')?assessPidQuality(pid,val,true):null; }
    catch(e){ console.warn('assessPidQuality klapte bij het herzien van '+pid, e); return null; }
    if(!q || q.status!=='ok') return null;                // de meting overtuigt niet
    _pidHealth[pid]='ok';
    const naam=((window.ALL_PID_DEFS||{})[pid]||{}).name||pid;
    try{ log(`🔬 ${pid} (${naam}) gaf alsnog een geldige meting (${val}) — oordeel "${oud}" vervalt`,'ok'); }
    catch(e){ console.warn('herzieningsmelding niet gelogd', e); }
    try{ btDiag(`🔬 ${pid}: ${oud} → ok na een geslaagde meting`,'ok'); }
    catch(e){ console.warn('herzieningsmelding niet in de BT-log', e); }
    if(!_healthHerzienT) _healthHerzienT=setTimeout(function(){
      _healthHerzienT=null;
      try{ buildDiscoveredPIDList(); }catch(e){ console.warn('PID-lijst niet herbouwd na een herzien oordeel', e); }
      try{ refreshLegeTegels(); }catch(e){ console.warn('refreshLegeTegels mislukt na een herzien oordeel', e); }
    },2000);
    return 'ok';
  }catch(e){ console.warn('plHealthHerzien mislukt:', e); return null; }
}
window.plHealthHerzien=plHealthHerzien;

async function initialHealthScan(_tweede){
  _pidHealth={};
  _healthAbort=false;
  if(demoMode){
    supportedPIDs.forEach(pid=>_pidHealth[pid]='ok');
    autoSelectHealthyKern();
    buildDiscoveredPIDList();
    return;
  }
  if(!connected || !supportedPIDs.size) return;
  const pids=[...supportedPIDs];
  btDiag(`🔬 Gezondheidscheck van ${pids.length} sensoren…`,'info');
  let ok=0, geen=0, onzin=0;
  const voorbij=(typeof plRondeVoorbij==='function') ? plRondeVoorbij() : ()=>false;   // #815
  const herkans=[];   // geen of onleesbaar antwoord: één keer te traag is geen oordeel
  // Zware sweep: de bus is hier van ÓNS. De poll-loop slaat z'n rondes over
  // en de stale-watchdog krijgt de pauzetijd als krediet, dus de live view
  // kleurt niet onterecht rood.
  /* Zwijgt de auto halverwege (31-12-2026: 53 van de 55 "niet aanwezig" terwijl
     een Vgate stilviel), dan zegt geen antwoord niets over de sensor. Stoppen,
     het herstel afwachten, en één keer helemaal opnieuw. */
  let stil=false;
  const isStil=()=>{ if(!stil) stil=!!(window.PLContact && PLContact.stil()); return stil; };
  window._plSensorcheck=true;
  try{
  await withBus('gezondheidscheck', async()=>{
  for(const pid of pids){
    if(_healthAbort || voorbij() || isStil()) break;
    try{
      // 1 read per PID in scanMode — history is leeg en irrelevant
      const raw=await sendCmd((typeof pidCmd==='function')?pidCmd(pid,true):('01'+pid.slice(2)+'1'),1500);
      if(voorbij()) break;   // leeg door een weggevallen verbinding is geen oordeel over de sensor
      // NO DATA = sensor niet aanwezig op dit voertuig (grijs maar ander label)
      if(!raw || raw.includes('NO DATA') || raw.includes('UNABLE') || raw.includes('ERROR') || raw.includes('STOPPED')){
        _pidHealth[pid]='nodata'; geen++; herkans.push(pid); continue;
      }
      const val=parsePID(pid, raw);
      if(val==null){ _pidHealth[pid]='onzin'; onzin++; herkans.push(pid); continue; }
      // scanMode=true: alleen harde fysieke onmogelijkheden markeren als onzin
      const q=assessPidQuality(pid,val,true);
      _pidHealth[pid]=q.status;
      // EERST OORDELEN, DAN PAS STEMPELEN (02-09-2026, tweede vondst bij #78).
      // updPID() zet `_pidLastUpd[pid]` — de versheidsbron waar blok 5, blok 14
      // en de stale-watchdog op draaien — en die aanroep stond hiér vóór het
      // oordeel. Gevolg: een sensor die de dummy-detectie afkeurt kreeg tóch
      // een versheidsstempel, en het verslag meldde daarna dat hij "niet-ok
      // staat terwijl hij meet". Gemeten in de run van 02-09 12:05 op 019D
      // (Turbo temp inlaat B): een atmosferische motor antwoordt daar met
      // 0x00 = -40 °C, precies het definitie-minimum, dus 'nodata'.
      //
      // De herziening kan dat niet rechtzetten: plHealthHerzien() legt
      // dezelfde waarde weer langs dezelfde regel en krijgt hetzelfde
      // antwoord. Het is dus geen herziening die niet vuurt maar een stempel
      // die te vroeg staat — en tegelijk hield het een waarde in pidVals en
      // pidHist die de app zelf net had afgekeurd.
      if(q.status==='ok'){ ok++; updPID(pid,val); } else onzin++;
    }catch(e){ _pidHealth[pid]='onzin'; onzin++; }
  }
  // HERKANSING (23-10-2026). De eerste ronde vraagt met het achtervoegsel '1'
  // (wacht op één antwoord) en 1500 ms: snel, maar een meerframe-antwoord
  // (016D) of een ECU die even achterloopt valt daar buiten. Wat leeg, als
  // NO DATA of onleesbaar terugkwam krijgt één tweede vraag: volledig commando,
  // 3000 ms. Zonder dit bleef zo'n sensor de hele sessie grijs (niet kiesbaar,
  // dus ook nooit meer gepollt) en ging dat oordeel het profiel in.
  // Een waarde die de dummy-detectie afkeurt wordt NIET herhaald: dezelfde
  // vraag geeft dezelfde waarde.
  if(!_healthAbort && herkans.length && !isStil()){
    const r2=await _healthHerkans(herkans);
    ok+=r2.ok; geen-=r2.uitGeen; onzin-=r2.uitOnzin;
    isStil();
  }
  }, 8000);
  }finally{ window._plSensorcheck=false; }
  if(stil && !voorbij() && !_healthAbort){
    const terug=await PLContact.klaar(45000);
    if(voorbij()){ btDiag('Gezondheidscheck gestopt: de verbinding viel weg of is vervangen','warn'); return; }
    if(terug && !_tweede){ btDiag('Gezondheidscheck opnieuw: de auto zweeg halverwege','info'); return initialHealthScan(true); }
    btDiag('Gezondheidscheck zonder oordeel: de auto antwoordde niet','warn');
    _pidHealth={}; _healthAbort=true;     // hieronder: alles blijft kiesbaar
  }
  if(voorbij()){ btDiag('Gezondheidscheck gestopt: de verbinding viel weg of is vervangen','warn'); return; }
  // Veiligheidsfallback: als 0 PIDs ok zijn maar wel data was, check gefaald
  if(ok===0 && geen<pids.length){
    btDiag('⚠ Gezondheidscheck: 0 geldig — fallback alles beschikbaar','warn');
    pids.forEach(pid=>{ if(_pidHealth[pid]==='onzin') _pidHealth[pid]='ok'; });
    ok=pids.filter(p=>_pidHealth[p]==='ok').length;
  }
  if(_healthAbort){
    // Afgebroken: alles wat nog niet beoordeeld is krijgt 'ok'. Anders zou een
    // sensor die simpelweg niet aan de beurt kwam als kapot worden getoond —
    // erger dan geen oordeel hebben.
    pids.forEach(pid=>{ if(_pidHealth[pid]===undefined) _pidHealth[pid]='ok'; });
    btDiag(`⏹ Gezondheidscheck afgebroken na ${ok+geen+onzin}/${pids.length} sensoren — rest ongefilterd`,'warn');
    log('⏹ Gezondheidscheck afgebroken — alle sensoren blijven kiesbaar','info');
  } else
  btDiag(`✅ Gezondheidscheck: ${ok} ondersteund, ${geen} niet aanwezig, ${onzin} ongeldig`, 'info');
  autoSelectHealthyKern();
  buildDiscoveredPIDList();
  // Pas hier weten we welke sensoren wél gemeld maar niet geleverd worden.
  // De tegels zijn op dat moment al opgebouwd, dus even bijwerken.
  try{ refreshLegeTegels(); }catch(e){ console.warn('refreshLegeTegels mislukt:', e); }
}

// Tweede vraag voor PIDs zonder bruikbaar antwoord. Claimt de bus NIET zelf:
// de aanroeper heeft hem al (initialHealthScan) of claimt hem (plHerkansNodata).
async function _healthHerkans(pids){
  let ok=0, uitGeen=0, uitOnzin=0;
  const voorbij=(typeof plRondeVoorbij==='function') ? plRondeVoorbij() : ()=>false;   // #815
  for(const pid of pids){
    if(_healthAbort || voorbij() || (window.PLContact && PLContact.stil())) break;
    const voor=_pidHealth[pid];
    let raw='';
    try{ raw=await sendCmd((typeof pidCmd==='function')?pidCmd(pid,false):pid, 3000); }
    catch(e){ console.warn('herkansing '+pid+' mislukt:', e); continue; }
    if(voorbij()) break;
    if(!raw || /NO DATA|UNABLE|ERROR|STOPPED/.test(raw)) continue;
    const val=parsePID(pid, raw);
    if(val==null) continue;
    const q=assessPidQuality(pid,val,true);
    if(q.status!=='ok') continue;
    _pidHealth[pid]='ok'; ok++; updPID(pid,val);
    if(voor==='nodata') uitGeen++; else uitOnzin++;
  }
  btDiag(`🔁 Herkansing: ${ok} van ${pids.length} sensoren antwoordden alsnog`+(ok?' ('+pids.filter(p=>_pidHealth[p]==='ok').join(', ')+')':''), ok?'ok':'info');
  return {ok, uitGeen, uitOnzin};
}

// Bekend voertuig, scan overgeslagen: het oordeel komt uit het profiel. Wat
// daar als nodata/onzin in staat krijgt toch die ene herkansing — een profiel
// van vóór 23-10-2026 is gemaakt zonder, en anders blijft een sensor die ooit
// één keer te traag was voorgoed grijs. Licht: alleen de afgekeurde PIDs.
async function plHerkansNodata(){
  if(!connected || demoMode || typeof _pidHealth==='undefined') return 0;
  const lijst=[...supportedPIDs].filter(p=>_pidHealth[p]==='nodata'||_pidHealth[p]==='onzin');
  if(!lijst.length) return 0;
  _healthAbort=false;
  let r={ok:0};
  await withBus('herkansing', async()=>{ r=await _healthHerkans(lijst); }, 8000);
  if(r.ok){
    try{ buildDiscoveredPIDList(); }catch(e){ console.warn('PID-lijst niet herbouwd na de herkansing', e); }
    try{ refreshLegeTegels(); }catch(e){ console.warn('refreshLegeTegels mislukt na de herkansing', e); }
  }
  return r.ok;
}
window.plHerkansNodata=plHerkansNodata;

// Selecteer automatisch de gezonde kern-PIDs (optie 3 + alleen gezonde)
function autoSelectHealthyKern(){
  // Live-scherm leeg laten bij opstarten — gebruiker kiest zelf of wizard selecteert
  const cnt=document.getElementById('pidCnt'); if(cnt) cnt.textContent=activePIDs.size;
}

// Standaard uitgebreide PID-set voor wizard (geen exotische sensoren)
// Motor + Temp + Brandstof + Emissie — maar geen turbo/DPF/AdBlue/NOx/raildruk/hybride
// → STANDAARD_PIDS verplaatst naar pidlane-data.js

function selectStandardSet(){
  // Selecteer alleen PIDs die de auto ondersteunt, gezond zijn, en in de standaard-set zitten
  const _voor=plSelectieVoor();                 // #31
  let n=0;
  STANDAARD_PIDS.forEach(pid=>{
    // meldt de auto hem — staat los van de ladder. Uitzondering: accuspanning
    // die de adapter meet (ATRV) als de ECU 0142 ontkent.
    if(!supportedPIDs.has(pid) && !(pid==='0142' && typeof plAccuViaAdapter==='function' && plAccuViaAdapter())) return;
    if(!pidGate(pid,'kiesbaar')) return;
    activePIDs.add(pid); manualPIDs.add(pid); n++;
  });
  const cnt=document.getElementById('pidCnt'); if(cnt) cnt.textContent=activePIDs.size;
  // De eigen telregel is vervangen door de gedeelde melder: die telt wat er
  // ECHT bij kwam. `n` telt de treffers in de standaardset, en dat is iets
  // anders zodra er al iets aan stond.
  plSelectieMeld(_voor,'standaardset');
  buildPIDList(); renderGauges?.(); rebuildGSel?.();
  return n;
}

// Toggle "Toon alles" — ook ongezonde PIDs selecteerbaar maken
function toggleShowAllPIDs(){
  _showAllPIDs=!_showAllPIDs;
  buildPIDList(document.getElementById('psrch')?.value||'');
}

// Activeer alle gezonde PIDs van één categorie in één klik
function selectCategoryPIDs(cat, uit){
  const _voor=plSelectieVoor();                 // #31
  let added=0;
  discoveredPIDDefs.forEach(p=>{
    if((p.cat||'Overig')===cat){
      if(uit){ activePIDs.delete(p.pid); manualPIDs.delete(p.pid); return; }
      // force volgt "Toon alles": stond dat aan, dan kon je een dode sensor al
      // handmatig aanvinken maar sloeg '+ Alles' hem over. Nu consistent.
      if(!activePIDs.has(p.pid) && pidGate(p.pid,'kiesbaar',{force:_showAllPIDs})){ activePIDs.add(p.pid); manualPIDs.add(p.pid); added++; }
    }
  });
  buildPIDList(document.getElementById('psrch')?.value||'');
  const cnt=document.getElementById('pidCnt'); if(cnt) cnt.textContent=activePIDs.size;
  if(added) showToast?.(`📡 ${added} ${cat}-sensoren toegevoegd`);
  plSelectieMeld(_voor,'categorie '+cat);
  renderGauges?.(); rebuildGSel?.();
}

// PIDs die een auto wél als "ondersteund" meldt, maar die geen sensor zijn.
// 0100/0120/0140/0160/0180/01A0/01C0 zijn de ondersteuningsbitmaps: de
// inhoudsopgave van mode 01, niet de inhoud. 0102 is de freeze frame-DTC.
// Ze horen thuis in de ontdekkingsroutine hierboven, niet in een lijst waar
// je ze kunt aanvinken om te monitoren.
//
// 31-07-2026 — stonden hier gewoon tussen en verschenen als aankruisbare
// "PID 0120 · raw" in het sensorkeuzescherm. 0101 blijft er BEWUST uit: dat is
// de monitorstatus met het motorlampje erin, en die gebruiken we echt.
const GEEN_SENSOR_PIDS = new Set(['0100','0120','0140','0160','0180','01A0','01C0','0102']);

function buildDiscoveredPIDList(){
  discoveredPIDDefs=[];
  const catOrder={Motor:0,Temp:1,Brandstof:2,Rijden:3,Electrisch:4,Emissie:5,Overig:9};

  supportedPIDs.forEach(pid=>{
    if(!pidGate(pid,'bestaat')) return;
    // Fantoomsensoren (AdBlue/NOx/SCR op benzine, verbrandingsmotor-PIDs op
    // een EV) er hier al uit. Dit filter draaide alleen in isReportableSensor
    // — dus aan de uitvoerkant, bij het rapport. Gevolg: ze stonden in de
    // keuzelijst, werden gepollt en kostten busbandbreedte die de echte
    // sensoren nodig hadden. selectStandardSet() hieronder doet dit al goed.
    const def=ALL_PID_DEFS[pid];
    if(def){
      discoveredPIDDefs.push({pid,...def});
    } else {
      discoveredPIDDefs.push({pid,name:`PID ${pid}`,unit:'raw',cat:'Overig',min:0,max:255,parse:b=>b[0]});
    }
  });

  // Berekende PIDs (pidlane-berekend.js): alleen die waarvan de bronnen op
  // deze auto bestaan. Ze staan NIET in supportedPIDs — dat is de lijst die
  // de sweeps en de waakronde bij de auto opvragen.
  try{ if(typeof plBerekendDefs==='function') plBerekendDefs().forEach(d=>{ if(!discoveredPIDDefs.some(x=>x.pid===d.pid)) discoveredPIDDefs.push(d); }); }
  catch(e){ console.warn('Berekende PIDs niet in de keuzelijst gezet', e); }
  // Accuspanning via de adapter (ATRV) als de ECU 0142 ontkent (pidlane-plload.js).
  try{ if(typeof plAccuAdapterDefs==='function') plAccuAdapterDefs().forEach(d=>{ if(!discoveredPIDDefs.some(x=>x.pid===d.pid)) discoveredPIDDefs.push(d); }); }
  catch(e){ console.warn('Accuspanning via de adapter niet in de keuzelijst gezet', e); }
  // Telefoonsensoren (pidlane-telemetrie.js): alleen als het toestel ze heeft.
  try{ if(typeof plTelemetrieDefs==='function') plTelemetrieDefs().forEach(d=>{ if(!discoveredPIDDefs.some(x=>x.pid===d.pid)) discoveredPIDDefs.push(d); }); }
  catch(e){ console.warn('Telefoonsensoren niet in de keuzelijst gezet', e); }
  // Eigen PIDs van het voertuig dat aan de adapter hangt (pidlane-uitgebreid.js).
  // Banden op verzoek niet (#396): die acht zijn samen één vraag, en die staat
  // in het bandenvenster — niet als acht tegels met elk een trend.
  try{ if(typeof plEigenDefs==='function') plEigenDefs().forEach(d=>{ if(d.tempo!=='opverzoek' && !discoveredPIDDefs.some(x=>x.pid===d.pid)) discoveredPIDDefs.push(d); }); }
  catch(e){ console.warn('Eigen PIDs niet in de keuzelijst gezet', e); }

  // Sorteer: eerst per onderdeel (Motor voorop, Overig achteraan), daarbinnen
  // in de samengestelde volgorde van ALL_PID_DEFS (toerental eerst) i.p.v.
  // alfabetisch — dat is de volgorde die een monteur verwacht.
  const defIdx={}; Object.keys(ALL_PID_DEFS).forEach((pid,i)=>{ defIdx[pid]=i; });
  discoveredPIDDefs.sort((a,b)=>(catOrder[a.cat]??9)-(catOrder[b.cat]??9)||(defIdx[a.pid]??999)-(defIdx[b.pid]??999)||(a.pid>b.pid?1:-1));
  buildPIDList();
  document.getElementById('pidCnt').textContent=activePIDs.size;
}

// ── VOORINSTELLINGEN VOOR DE PID-KEUZE (27-07-2026) ───────────────────
// Vult de keuzelijst en past een samenstelling toe. Elke voorinstelling is
// "kern + focus": de basis blijft altijd staan, zodat je nooit naar een paar
// losse sensoren zit te kijken zonder de context om ze te beoordelen.
// PIDs die dit voertuig niet ondersteunt worden er stil uitgefilterd; wat er
// overblijft wordt gemeld, zodat je weet waaróm je er minder ziet dan verwacht.
// TIKBARE DOELEN (02-10-2026, uit het gebruik: "selectie moet slimmer,
// user-vriendelijk"). Tot die datum een keuzelijst met acht regels die
// allemaal met "Basis + focus" begonnen, ook diesel op een benzineauto. Nu
// een rij chips met een korte naam, alleen de doelen die bij deze motorsoort
// passen, en het doel dat nu geldt licht op. Onder de chips één regel: hoeveel
// sensoren er gekozen zijn, en of dat er zoveel zijn dat de meters trager
// verversen — de bus haalt grofweg vijftien antwoorden per seconde, verdeeld
// over álles wat aanstaat.
const PID_VEEL = 20;               // vlot bij te houden, zolang de adapter niet gemeten is
let _pidPresetNu = null;           // het laatst toegepaste doel (id)
let _pidPresetSet = '';            // en welke PIDs dat toen waren
function _pidMotor(){
  try{ return (typeof detectEngineType==='function') ? (detectEngineType()||'benzine') : 'benzine'; }
  catch(e){ console.warn('Motorsoort onbekend voor de doelen — alle doelen getoond', e); return ''; }
}
/* Welke doelen passen bij deze motorsoort? Puur: `motor` leeg = alles. */
function _pidDoelen(presets, motor){
  return (presets||[]).filter(pr=>!pr.alleen || !motor || pr.alleen.indexOf(motor)>=0);
}
function _pidSetSleutel(){ return [...activePIDs].sort().join(','); }
function _pidDoelenBij(){
  const vak=document.getElementById('pidDoelen');
  if(!vak || !window.PID_PRESETS) return;
  const nu=(_pidPresetNu && _pidPresetSet===_pidSetSleutel()) ? _pidPresetNu : null;
  const h=_pidDoelen(PID_PRESETS, _pidMotor()).map(pr=>
    '<button type="button" class="sk-doel'+(pr.id===nu?' aan':'')+'" aria-pressed="'+(pr.id===nu)+'" data-doel="'+pr.id+'" onclick="applyPidPreset(\''+pr.id+'\')" title="'+
      String(pr.tip||'').replace(/"/g,'&quot;')+'"><i>'+plIcoon(pr.ic)+'</i>'+(pr.kort||pr.naam)+'</button>').join('');
  if(vak._h!==h){ vak.innerHTML=h; vak._h=h; }
  const n=activePIDs.size, tip=document.getElementById('pidPresetTip'), ring=document.getElementById('pidRing');
  // Hoe vol zit de adapter? Dezelfde rekensom als Max haalbaar: wat de keuze
  // per seconde vraagt tegen wat deze adapter haalt. Een aantal zegt weinig:
  // tien temperaturen kosten minder dan één toerental. Wat een weergave
  // zelf aanzet telt mee in de ring, maar is geen reden om de klant te waarschuwen.
  let vol=0, zelf=0;
  try{
    // De kern staat altijd aan, ook boven het budget: de grens is wat Max haalbaar zelf kiest.
    // Zonder meting van déze adapter is de som een gok: dan telt het aantal.
    const mx=_pidMax((window.PID_PRESETS||[]).find(x=>x.max)), gok=mx.cap.bron==='schatting';
    const budget=gok ? Math.max(PID_VEEL, mx.ids.length) : Math.max(1, mx.budget, mx.kost);
    activePIDs.forEach(p=>{ const k=(gok ? 1 : _pidMaxKost(p))/budget; vol+=k; if(manualPIDs.has(p)) zelf+=k; });
  }
  catch(e){ console.warn('Belasting van de adapter niet te berekenen', e); }
  const teveel=zelf>1.05, bij=[...activePIDs].filter(p=>!manualPIDs.has(p)).length;
  if(ring){
    document.getElementById('pidCnt').textContent=n;
    ring.style.setProperty('--g-deel', Math.min(100, Math.round(vol*100))+'%');
    ring.classList.toggle('let', teveel);
  }
  if(!tip) return;
  tip.classList.toggle('let', teveel);
  // De uitleg van een doel blijft staan zolang precies die keuze staat.
  if(tip._bij && tip._bij===_pidSetSleutel()) return;
  tip._bij='';
  tip.innerHTML = !n ? '<b>Nog niets gekozen</b>Kies een doel, of vink zelf sensoren aan.'
    : '<b>'+(n===1?'sensor':'sensoren')+' gekozen</b>'+(teveel ? 'Meer dan je adapter vlot bijhoudt: de meters verversen trager.'
      : vol>1.05 ? 'Jouw keuze past. De weergave zet er zelf '+bij+' bij.'
      : vol>.85 ? 'Je adapter zit vol, maar houdt het vlot bij.' : 'Je adapter houdt dit makkelijk bij, er kan nog meer bij.');
}
/* Uitleg bij een toegepaste keuze: vet wat het is, eronder wat erbij hoort. */
function _pidTip(kop, regel){
  const tip=document.getElementById('pidPresetTip'); if(!tip) return;
  tip.innerHTML='<b>'+_pidEsc(kop)+'</b>'+_pidEsc(regel||'');
  tip._bij=_pidSetSleutel();
}
// ── MAX HAALBAAR (26-10-2026) ─────────────────────────────────────────
// "Hoe beter de adapter, hoe beter de app werkt." Een vaste lijst klopt dus
// nooit: een MX+ haalt zo'n honderd PIDs per seconde, een goedkope kloon er
// zes. Dit doel rekent uit hoeveel er past en vult op volgorde van belang:
// kern, eigen PIDs (bewust door de klant gekozen), de `extra` van dit doel,
// de focusblokken van de andere doelen, dan de rest van de keuzelijst.
//
// Capaciteit in PIDs/s, de beste bron die er is:
//   1. de groepsproef — meet PIDs/s rechtstreeks;
//   2. de snelheidstest — schone verzoeken/s × de groep;
//   3. de live responstijd — 1000 / ms per verzoek × de groep;
//   4. anders PID_MAX_STANDAARD: wat de bus grofweg haalt.
// Kosten per PID = 1000 / zijn grondtempo (PID_POLL_CLASS, eigen PID: het
// tempo dat erbij gekozen is), zónder de rem van PLLoad — die volgt juist uit
// de selectie. Budget = capaciteit × MARGE × REK: wat over is na een kwart
// reserve, en de snelle meters mogen hoogstens half zo vaak verversen.
// De kern blijft altijd staan (zie de kop hierboven), ook als hij alleen al
// het budget overschrijdt: dan is het antwoord "alleen de kern".
const PID_MAX_MARGE = 0.75, PID_MAX_REK = 2, PID_MAX_STANDAARD = 15;
/* Capaciteit uit wat de app al gemeten heeft. Puur: `b` = {gp, snel, stats}. */
function _pidMaxCapaciteit(b){
  b=b||{};
  const gp=b.gp && b.gp.advies, groepen=(gp && gp.groepen)||[];
  const gpBest=groepen.filter(x=>x.groep===gp.groep)[0];
  if(gpBest && gpBest.pidsPerSec>0) return {pidsPerSec:gpBest.pidsPerSec, bron:'groepsproef'};
  const st=b.stats||{}, groep=Math.max(1, st.batchGroep||1);
  const sn=b.snel && b.snel.advies;
  if(sn && sn.veiligPerSec>0) return {pidsPerSec:+(sn.veiligPerSec*Math.max(1,b.snel.groep||groep)).toFixed(1), bron:'snelheidstest'};
  // Live: pas na genoeg verkeer om een gemiddelde te vertrouwen (2/s over 10 s).
  if(st.venGemMs>0 && st.perSec>=2) return {pidsPerSec:+(1000/st.venGemMs*groep*(1-(st.onvolPct||0)/100)).toFixed(1), bron:'live'};
  return {pidsPerSec:PID_MAX_STANDAARD, bron:'schatting'};
}
/* Wat één PID per seconde van de bus vraagt; 0 = niet van de bus (berekend,
   telefoon). Leest dezelfde tabellen als pidPollInterval(). */
function _pidMaxKost(pid){
  pid=String(pid);
  try{ if(window.PLEigen && PLEigen.is(pid)) return 1000/Math.max(80, PLEigen.interval(pid)||1000); }
  catch(e){ console.warn('PLEigen.interval mislukt — eigen PID telt als 1/s', e); return 1; }
  if(/^01[0-9A-F]{2}$/i.test(pid)) return 1000/((window.PID_POLL_CLASS||{})[pid.slice(2).toUpperCase()]||1000);
  if(/^2[12]/i.test(pid)) return 0.1;
  return 0;
}
/* De keuze zelf. Puur: volgorde (uniek, op belang), kern, kostfunctie, budget.
   Kern altijd; daarna elke PID die nog past — een dure die niet past slaat
   over, zodat een trage temperatuur erna nog mee kan. */
function _pidMaxKies(volgorde, kern, kost, budget){
  const k=new Set(kern||[]), uit=[]; let som=0;
  (volgorde||[]).forEach(p=>{
    const c=kost(p);
    if(k.has(p) || c===0 || som+c<=budget){ uit.push(p); som+=c; }
  });
  return {ids:uit, kost:+som.toFixed(1)};
}
/* Alles samen, tegen de echte app. */
function _pidMax(pr){
  const beschikbaar=(discoveredPIDDefs||[]).map(d=>d.pid).filter(p=>pidGate(p,'plausibel'));
  const heeft=new Set(beschikbaar);
  let eigen=[];
  try{ if(window.PLEigen) eigen=beschikbaar.filter(p=>PLEigen.is(p)); }
  catch(e){ console.warn('PLEigen.is mislukt — eigen PIDs zonder voorrang', e); }
  const focus=[];
  _pidDoelen(window.PID_PRESETS, _pidMotor()).forEach(x=>{ if(x!==pr) focus.push(...(x.extra||[])); });
  const volgorde=[...new Set([...(window.KERN_PIDS||[]), ...eigen, ...((pr&&pr.extra)||[]), ...focus, ...beschikbaar])].filter(p=>heeft.has(p));
  const kern=(window.KERN_PIDS||[]).filter(p=>heeft.has(p));
  const b={};
  try{ if(window.PLAdapter){ b.gp=PLAdapter.laatsteGroepsproef(); b.snel=PLAdapter.laatsteMeting(); } }
  catch(e){ console.warn('PLAdapter onleesbaar — max zonder proefmeting', e); }
  try{ if(window.PLBus) b.stats=PLBus.stats(); }
  catch(e){ console.warn('PLBus.stats onleesbaar — max zonder live meting', e); }
  const cap=_pidMaxCapaciteit(b);
  const budget=cap.pidsPerSec*PID_MAX_MARGE*PID_MAX_REK;
  return Object.assign(_pidMaxKies(volgorde, kern, _pidMaxKost, budget), {cap:cap, budget:+budget.toFixed(1), van:volgorde.length});
}
function applyPidPreset(id){
  if(!id) return;
  const pr=(window.PID_PRESETS||[]).find(x=>x.id===id);
  if(!pr) return;
  const kern=(window.KERN_PIDS||[]);
  const mx=pr.max ? _pidMax(pr) : null;
  const gewenst=mx ? mx.ids : [...new Set([...kern, ...(pr.extra||[])])];
  // Alleen wat dit voertuig daadwerkelijk kan leveren.
  const beschikbaar=new Set((discoveredPIDDefs||[]).map(d=>d.pid));
  // Nog geen health-controle: dat is ronde 3. Trede 'plausibel' houdt het
  // gedrag exact zoals het was.
  const bruikbaar=gewenst.filter(p=>beschikbaar.has(p) && pidGate(p,'plausibel'));
  const ontbreekt=mx ? mx.van-bruikbaar.length : gewenst.length-bruikbaar.length;
  if(!bruikbaar.length){
    _pidTip(pr.kort||pr.naam, 'Geen van deze sensoren is op dit voertuig beschikbaar.');
    return;
  }
  // Zelfde route als togglePID() gebruikt, zodat scheduler, tegels en
  // grafiekkeuze allemaal meegaan.
  const _voor=plSelectieVoor();                 // #31
  activePIDs.clear(); manualPIDs.clear();
  bruikbaar.forEach(p=>{ activePIDs.add(p); manualPIDs.add(p); });
  try{ buildPIDList(document.getElementById('psrch')?.value||''); }catch(e){ console.warn('buildPIDList mislukt:', e); }
  try{ document.getElementById('pidCnt').textContent=activePIDs.size; }catch(e){ /* stil: element bestaat niet of DOM is nog niet klaar */ }
  try{ renderGauges(); rebuildGSel(); }catch(e){ console.warn('rebuildGSel mislukt:', e); }
  plSelectieMeld(_voor,'preset '+(pr.naam||id));
  _pidPresetNu=id; _pidPresetSet=_pidSetSleutel();
  try{ _pidDoelenBij(); }catch(e){ console.warn('_pidDoelenBij mislukt:', e); }
  // Bij max is "ontbreekt" wat de adapter niet bijhoudt, niet wat de auto mist.
  _pidTip(pr.kort||pr.naam, mx
    ? 'De adapter haalt ±'+Math.round(mx.cap.pidsPerSec)+' PIDs/s ('+mx.cap.bron+')'+(ontbreekt?'; '+ontbreekt+' sensoren laten we weg zodat de meters vlot blijven.':'.')
    : pr.tip+(ontbreekt?' '+ontbreekt+' niet beschikbaar op deze auto.':''));
  try{ showToast?.('🎚️ '+pr.naam+' — '+bruikbaar.length+' sensoren actief'); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
}

// ── EIGEN SELECTIES OP NAAM (26-10-2026) ─────────────────────────────
// Uit het gebruik: "huidige PID-selectie opslaan als een naam, en kunnen
// wisselen". De hele actieve selectie gaat onder een zelfgekozen naam naar
// dit toestel (localStorage, net als de rest van de keuze); een tik op de
// naam zet hem terug. Zelfde route als applyPidPreset(): wat deze auto niet
// levert valt eruit, en dat wordt gemeld. Zelfde naam = overschrijven.
const PID_BUNDEL_SLEUTEL='pl_pid_bundels', PID_BUNDEL_MAX=30;
let _pidBundelNu='';                // naam van de laatst toegepaste
let _pidBundelSet='';               // en welke PIDs dat toen waren
/* Puur: lijst schoonmaken (onleesbaar, leeg, dubbel). */
function _pidBundelsSchoon(l){
  if(!Array.isArray(l)) return [];
  const gezien=new Set(), uit=[];
  l.forEach(b=>{
    const naam=String((b&&b.naam)||'').trim().slice(0,40), k=naam.toLowerCase();
    const pids=Array.isArray(b&&b.pids) ? [...new Set(b.pids.map(String))] : [];
    if(!naam || !pids.length || gezien.has(k)) return;
    gezien.add(k); uit.push({naam, pids});
  });
  return uit.slice(0,PID_BUNDEL_MAX);
}
/* Puur: bewaren onder naam; dezelfde naam (hoofdletters los) wordt vervangen. */
function _pidBundelZet(l, naam, pids){
  naam=String(naam||'').trim().slice(0,40);
  pids=[...new Set((pids||[]).map(String))];
  if(!naam || !pids.length) return _pidBundelsSchoon(l);
  const rest=_pidBundelsSchoon(l).filter(b=>b.naam.toLowerCase()!==naam.toLowerCase());
  return _pidBundelsSchoon([{naam, pids}].concat(rest));
}
/* Puur: weghalen op naam. */
function _pidBundelWeg(l, naam){
  const k=String(naam||'').trim().toLowerCase();
  return _pidBundelsSchoon(l).filter(b=>b.naam.toLowerCase()!==k);
}
function _pidBundels(){
  try{ return _pidBundelsSchoon(JSON.parse(localStorage.getItem(PID_BUNDEL_SLEUTEL)||'[]')); }
  catch(e){ console.warn('Eigen selecties onleesbaar — lijst leeg', e); return []; }
}
function _pidBundelsSchrijf(l){
  try{ localStorage.setItem(PID_BUNDEL_SLEUTEL, JSON.stringify(_pidBundelsSchoon(l))); return true; }
  catch(e){ console.warn('Eigen selecties niet bewaard', e); try{ showToast?.('⚠️ Selectie niet bewaard: opslag vol of geblokkeerd'); }catch(e2){ console.warn('showToast mislukt', e2); } return false; }
}
const _pidEsc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function _pidBundelsBij(){
  const vak=document.getElementById('pidBundels');
  if(!vak) return;
  const l=_pidBundels();
  const nu=(_pidBundelNu && _pidBundelSet===_pidSetSleutel()) ? _pidBundelNu.toLowerCase() : '';
  // Bewaren verschijnt pas als er iets te bewaren is: een keuze die nog geen naam heeft.
  const eigen=activePIDs.size>0 && !nu && !(_pidPresetNu && _pidPresetSet===_pidSetSleutel());
  const h=l.map((b,i)=>
    '<span class="sk-chip'+(b.naam.toLowerCase()===nu?' aan':'')+'">'+
      '<button type="button" onclick="pidBundelToepassen('+i+')" title="'+b.pids.length+' sensoren">'+_pidEsc(b.naam)+'</button>'+
      '<button type="button" class="sk-weg" onclick="pidBundelWeg('+i+')" aria-label="'+_pidEsc(b.naam)+' weghalen">'+plIcoon('kruis')+'</button></span>').join('')+
    (eigen ? '<details class="sk-nieuw"><summary>'+plIcoon('bewaar')+'Deze keuze bewaren</summary><span><input type="text" id="pidBundelNaam" maxlength="40" placeholder="Naam" aria-label="Naam voor deze selectie" '+
      'onkeydown="if(event.key===\'Enter\')pidBundelBewaar()"><button type="button" class="g-knop accent" onclick="pidBundelBewaar()">Opslaan</button></span></details>' : '');
  if(vak._h!==h){
    const inv=document.getElementById('pidBundelNaam'), w=inv?inv.value:'', f=inv&&document.activeElement===inv;
    vak.innerHTML=h; vak._h=h;
    const nw=document.getElementById('pidBundelNaam');
    if(nw){ nw.value=w; if(f) nw.focus(); }
  }
}
function pidBundelBewaar(){
  const inv=document.getElementById('pidBundelNaam');
  const naam=String((inv&&inv.value)||'').trim();
  if(!naam){ try{ showToast?.('Geef de selectie eerst een naam'); }catch(e){ console.warn('showToast mislukt', e); } if(inv) inv.focus(); return; }
  if(!activePIDs.size){ try{ showToast?.('Er staan geen sensoren aan om te bewaren'); }catch(e){ console.warn('showToast mislukt', e); } return; }
  const oud=_pidBundels(), bestond=oud.some(b=>b.naam.toLowerCase()===naam.toLowerCase());
  if(!_pidBundelsSchrijf(_pidBundelZet(oud, naam, [...activePIDs]))) return;
  _pidBundelNu=naam; _pidBundelSet=_pidSetSleutel();
  if(inv) inv.value='';
  _pidBundelsBij();
  try{ showToast?.('💾 '+naam+(bestond?' bijgewerkt':' bewaard')+' — '+activePIDs.size+' sensoren'); }catch(e){ console.warn('showToast mislukt', e); }
}
function pidBundelWeg(i){
  const b=_pidBundels()[i];
  if(!b) return;
  if(typeof confirm==='function' && !confirm('Selectie "'+b.naam+'" weghalen?')) return;
  if(_pidBundelsSchrijf(_pidBundelWeg(_pidBundels(), b.naam))) _pidBundelsBij();
}
function pidBundelToepassen(i){
  const b=_pidBundels()[i];
  if(!b) return;
  const beschikbaar=new Set((discoveredPIDDefs||[]).map(d=>d.pid));
  const bruikbaar=b.pids.filter(p=>beschikbaar.has(p) && pidGate(p,'plausibel'));
  if(!bruikbaar.length){ _pidTip(b.naam, 'Geen sensor uit deze selectie is op dit voertuig beschikbaar.'); return; }
  const _voor=plSelectieVoor();
  activePIDs.clear(); manualPIDs.clear();
  bruikbaar.forEach(p=>{ activePIDs.add(p); manualPIDs.add(p); });
  try{ buildPIDList(document.getElementById('psrch')?.value||''); }catch(e){ console.warn('buildPIDList mislukt:', e); }
  try{ const c=document.getElementById('pidCnt'); if(c) c.textContent=activePIDs.size; }catch(e){ console.warn('pidCnt bijwerken mislukt', e); }
  try{ renderGauges(); rebuildGSel(); }catch(e){ console.warn('rebuildGSel mislukt:', e); }
  plSelectieMeld(_voor,'eigen selectie '+b.naam);
  _pidPresetNu=null;
  _pidBundelNu=b.naam; _pidBundelSet=_pidSetSleutel();
  try{ _pidDoelenBij(); _pidBundelsBij(); }catch(e){ console.warn('_pidBundelsBij mislukt:', e); }
  const mist=b.pids.length-bruikbaar.length;
  _pidTip(b.naam, bruikbaar.length+' sensoren actief'+(mist?', '+mist+' niet beschikbaar op deze auto':''));
  try{ showToast?.('📁 '+b.naam+' — '+bruikbaar.length+' sensoren actief'); }catch(e){ console.warn('showToast mislukt', e); }
}

// ── PID PANEL — nu dynamisch vanuit discovery ──
function buildPIDList(filter=''){
  try{ _pidDoelenBij(); }catch(e){ console.warn('_pidDoelenBij mislukt:', e); }
  try{ _pidBundelsBij(); }catch(e){ console.warn('_pidBundelsBij mislukt:', e); }
  // Onzin-sensoren horen niet eens in de keuzelijst: een benzineauto met een
  // AdBlue-regel erin ziet er kapot uit, ook als je hem nooit aanvinkt.
  const el=document.getElementById('pidList');
  el.innerHTML=''; el._set=_pidSetSleutel();

  const source=discoveredPIDDefs, f=filter.toLowerCase().trim();
  // Wat deze auto niet bruikbaar levert staat niet tussen de keuzes, maar
  // achter "Toon alles" onderaan. Wie ernaar zoekt vindt het wel, uitgegrijsd.
  // Of een regel mee mag beslist de gate; dat is de enige plek (PIDLANE.md §15).
  const dood=p=>!activePIDs.has(p.pid) && !pidGate(p.pid,'kiesbaar');
  const nDood=source.filter(dood).length, alles=document.getElementById('showAllPidBtn');
  if(alles){
    alles.hidden=!nDood; alles.setAttribute('aria-pressed', _showAllPIDs?'true':'false');
    document.getElementById('showAllPidSub').textContent=_showAllPIDs?'Staat aan: ook wat deze auto niet bruikbaar levert':nDood+(nDood===1?' sensor levert':' sensoren leveren')+' op deze auto niets bruikbaars';
  }
  if(!source.length){ el.innerHTML='<p class="sk-leeg">Verbind de adapter, dan staan hier de sensoren van je auto.</p>'; return; }
  const filtered=source.filter(p=>f ? p.name.toLowerCase().includes(f)||p.pid.includes(f.toUpperCase()) : (_showAllPIDs||!dood(p)));

  // Vaste volgorde per motoronderdeel; onbekende PIDs als laatste onder 'Overig'.
  const CAT_ORDER=['Motor','Temp','Brandstof','Rijden','Electrisch','Emissie','Overig'];
  const present=[...new Set(filtered.map(p=>p.cat||'Overig'))];
  const cats=[...CAT_ORDER.filter(c=>present.includes(c)), ...present.filter(c=>!CAT_ORDER.includes(c))];
  cats.forEach(cat=>{
    const items=filtered.filter(p=>(p.cat||'Overig')===cat), gekozen=items.filter(p=>activePIDs.has(p.pid));
    const open=!!f || _pidCatOpen.has(cat);                     // bij zoeken alles open
    const groep=document.createElement('section'); groep.className='sk-groep'; groep.dataset.cat=cat;
    // De kop zegt dicht al genoeg: wat staat er aan, en hoeveel is er.
    const kop=document.createElement('button'); kop.type='button'; kop.className='sk-kop'; kop.setAttribute('aria-expanded', open?'true':'false');
    kop.innerHTML='<i>'+plIcoon(PID_CAT_IC[cat]||'punt')+'</i><span><b>'+_pidEsc(PID_CAT_NAAM[cat]||cat)+'</b><small>'+
      (gekozen.length?_pidEsc(gekozen.map(p=>p.name).join(', ')):'Niets gekozen')+'</small></span><em'+(gekozen.length?' class="aan"':'')+'>'+gekozen.length+'/'+items.length+'</em>'+plIcoon('verder');
    const vak=document.createElement('div'); vak.className='sk-vakje'; vak.hidden=!open;
    kop.onclick=()=>{
      const nu=vak.hidden; vak.hidden=!nu; kop.setAttribute('aria-expanded', nu?'true':'false');
      if(nu) _pidCatOpen.add(cat); else _pidCatOpen.delete(cat);
    };
    const knoppen=document.createElement('div'); knoppen.className='sk-acties';
    const knop=(tekst,titel,doe)=>{ const b=document.createElement('button'); b.type='button'; b.textContent=tekst; b.title=titel; b.onclick=doe; knoppen.appendChild(b); };
    // Telemetrie: de huidige stand van de telefoon als 0° vastleggen.
    if(cat==='Telemetrie' && window.PLTelemetrie) knop('Nulstellen','Auto stil op vlakke grond: de huidige stand wordt 0°',()=>{
      const ok=PLTelemetrie.nulstellen();
      if(typeof showToast==='function') showToast(ok?'📐 Nulstand vastgelegd':'Geen meting van de telefoon — nulstellen lukte niet');
    });
    if(!f && gekozen.length) knop('Alles uit','Alle '+cat+'-sensoren uitzetten',()=>selectCategoryPIDs(cat,true));
    if(!f && items.some(p=>!activePIDs.has(p.pid) && pidGate(p.pid,'kiesbaar',{force:_showAllPIDs}))) knop('Alles aan','Alle bruikbare '+cat+'-sensoren selecteren',()=>selectCategoryPIDs(cat));
    items.forEach(p=>{
      const health=_pidHealth[p.pid]||'ok', aan=activePIDs.has(p.pid);
      const dim=!pidGate(p.pid,'kiesbaar',{force:_showAllPIDs});
      const waarom=health==='nodata'?'Levert deze auto niet':health==='onzin'?'Ongeldige waarde':health==='twijfel'?'Twijfelachtige meting':'';
      // Meet dit PID hetzelfde als een standaard-PID via een ander kanaal? Dan
      // hoort dat hier te staan, anders lijken twee net verschillende
      // koelwatertemperaturen op een fout.
      const altP=(window.PID_ALT_KANAAL||{})[p.pid];
      const row=_pidRij(p.name, waarom||(altP?'Ander kanaal dan '+altP:aan&&!manualPIDs.has(p.pid)?'Aangezet door de app':''), aan, p.unit||p.pid);
      row.dataset.pid=p.pid;
      if(waarom) row.classList.add('let');
      if(altP && window.pidAltKanaalTip) row.title=pidAltKanaalTip(p.pid);
      // Een gekozen sensor kun je altijd weer uitzetten, ook als hij intussen afgekeurd is.
      if(dim && !aan){ row.disabled=true; row.title='Zet "Toon alles" aan om hem toch te kiezen'; }
      else row.onclick=()=>togglePID(p.pid);
      vak.appendChild(row);
    });
    if(knoppen.children.length) vak.appendChild(knoppen);
    groep.appendChild(kop); groep.appendChild(vak); el.appendChild(groep);
  });
  // De banden als één regel (#396): acht PIDs, één vraag. Het vinkje is de
  // ronde van vijf minuten van PLBanden, geen PID in activePIDs.
  let br=null;
  try{
    br=(window.PLBanden && PLBanden.lijstRegel) ? PLBanden.lijstRegel(f) : null;
    if(br){
      const groep=document.createElement('section'); groep.className='sk-groep';
      const row=_pidRij(br.naam, br.eenheid, br.aan, '', 'band'); row.classList.add('pr-banden');
      row.title='Druk en temperatuur van de vier banden, in één beurt. Aangevinkt: elke vijf minuten, ook tijdens het rijden. Het bandenvenster en ↻ vragen altijd.';
      row.onclick=()=>{ PLBanden.zetAan(!PLBanden.aan()); buildPIDList(filter); };
      groep.appendChild(row); el.appendChild(groep);
    }
  }catch(e){ console.warn('Bandenregel niet in de sensorlijst gezet', e); }
  if(!cats.length && !br) el.innerHTML='<p class="sk-leeg">Geen sensor gevonden met "'+_pidEsc(filter)+'".</p>';
  _pidWaarden();
}
const _pidCatOpen=new Set();       // welke groepen openstaan; dicht is de rust
const PID_CAT_IC={Motor:'motor',Temp:'koelwater',Temperatuur:'koelwater',Mazda:'auto',Status:'info',Brandstof:'brandstof',Rijden:'route',Electrisch:'accu',Emissie:'pols',Berekend:'grafiek',Telemetrie:'kompas',Overig:'punt'};
const PID_CAT_NAAM={Temp:'Temperatuur',Electrisch:'Elektrisch'};
/* Eén sensorregel: naam, eventueel een bijzin, de waarde en het vinkje. */
function _pidRij(naam, bij, aan, eenheid, ic){
  const row=document.createElement('button'); row.type='button';
  row.className='pr'+(aan?' sel':''); row.setAttribute('role','checkbox'); row.setAttribute('aria-checked', aan?'true':'false');
  row.innerHTML=(ic?'<i>'+plIcoon(ic)+'</i>':'')+'<span class="pn">'+_pidEsc(naam)+(bij?'<small>'+_pidEsc(bij)+'</small>':'')+'</span><span class="sk-w" data-e="'+_pidEsc(eenheid)+'">'+_pidEsc(eenheid)+'</span><span class="sk-v">'+plIcoon('vink')+'</span>';
  return row;
}
/* De waarde van nu achter elke gekozen sensor: dan zie je meteen of hij leeft. */
function _pidWaarden(){
  document.querySelectorAll('#pidList .pr[data-pid]').forEach(r=>{
    const w=r.querySelector('.sk-w'), e=w.dataset.e, v=activePIDs.has(r.dataset.pid) ? pidVals[r.dataset.pid] : undefined;
    const t=(typeof v==='number' && isFinite(v) && !pidIsTekst(r.dataset.pid)) ? fv(v, r.dataset.pid)+' '+(e===r.dataset.pid?'':e) : e;
    if(w.textContent!==t) w.textContent=t;
  });
}
/* Loopt alleen zolang het scherm open is, en stopt zichzelf. */
let _pidTik=null;
function plSensorTik(){
  clearTimeout(_pidTik);
  const p=document.getElementById('slPanel');
  if(!p || !p.classList.contains('lade-open')) return;
  // Een weergave zet zelf sensoren bij (pidToevoegen); de vinkjes horen dat te tonen.
  if(document.getElementById('pidList')._set!==_pidSetSleutel()) buildPIDList(document.getElementById('psrch')?.value||'');
  _pidWaarden();
  _pidTik=setTimeout(plSensorTik, 1000);
}

// ── PID PARSING — gebruikt discoveredPIDDefs parse functies ──
// Aantal databytes per mode-01 PID (SAE J1979). Nodig om een multi-PID
// respons (41 0C .. 41 0D .. 41 05 ..) correct in stukken te knippen.
// → PID_BYTE_LEN verplaatst naar pidlane-data.js
// Opzoekvolgorde sinds 2026-07-26: wat op DIT voertuig gemeten is gaat vóór de
// J1979-tabel. De tabel is de startgok voor een auto die we nog niet kennen.
function pidByteLen(suffix){
  const s=String(suffix).toUpperCase();
  try{ const g=window.PLPidLen&&window.PLPidLen.lengte(s); if(g) return g; }catch(e){ console.warn('PLPidLen.lengte mislukt:', e); }
  return PID_BYTE_LEN[s]||1;
}

// Knip een multi-PID respons op in losse {pid,bytes}-blokken.
// Ondersteunt twee formaten:
//  A) los: "410C0A98 410D00 410584" (elk PID herhaalt 41)
//  B) Mazda/ISO-TP multiframe: "00E 0:410C0B95 0469 1:11200B24..." 
//     één 41, dan per PID: nummer + databytes aaneengeregen
