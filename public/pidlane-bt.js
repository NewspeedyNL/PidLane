/* pidlane-bt.js — uitgelicht uit index.html (build 2026-07-19, splitronde 2).
   Laadt als <script src> op exact de oorspronkelijke positie in de
   documentvolgorde; top-level declaraties zijn in klassieke scripts
   globaal over blokgrenzen heen, dus alle bestaande aanroepen blijven
   ongewijzigd werken. Inhoud: universele Bluetooth-laag: SPP/BLE/Web Serial/Web Bluetooth, mutex, connectie-optimalisatie. */
// ════════════════════════════════════════════════════════════════════
//  PidLane — Universele Bluetooth-verbindingslaag
//  Cascade: SPP (Classic) → BLE → Web Bluetooth.
//  Werkt op telefoons + tablets, oud + nieuw. Logt elke stap.
//  SPP-API: connect/write/read(polling 50ms)/disconnect/requestPermissions
// ════════════════════════════════════════════════════════════════════
/* 28-08-2026 — de SPP-plugin is van @e-is naar @ascentio-it gegaan. Die eerste
   is op 6.0.3 blijven staan (31-12-2024) en is nooit voorbij Capacitor 6
   gekomen; het Android-API-niveau komt uit het Capacitor-template, dus daarmee
   kon de app de Play-eis van 31-08-2026 niet halen. De fork registreert onder
   dezelfde naam BluetoothSerial en heeft dezelfde methodes en hetzelfde
   antwoordformaat ({value:"..."} bij read), dus hieronder verandert niets.
   Die naam is de koppeling: hij staat nergens in een import maar alleen hier. */
function getSPP(){ return window.Capacitor?.Plugins?.BluetoothSerial || null; }
function getBLE(){ const p = window.Capacitor?.Plugins?.BluetoothLe; return p ? _bleLaag(p) : null; }

/* DE PLUGIN KENT ÉÉN OPTIE-OBJECT, GEEN LOSSE ARGUMENTEN (29-12-2026).
   connectBLE() is geschreven op BleClient, het hulpobject uit het npm-pakket.
   Dat pakket laden wij niet: hier is alleen de kale plugin, en die nam van
   connect(id, terugroep) niets aan en gooide de terugroep van de scan weg.
   Een BLE-adapter werd dus nooit gevonden. Dit is de vertaling, en de enige
   plek waar hij staat. Meldingen komen als gebeurtenis; bytes als hextekst. */
let _bleLaagVan = null, _bleLaagNu = null;
function _bleLaag(p){
  if (_bleLaagVan === p) return _bleLaagNu;
  const luister = new Map();
  const uit = async (naam) => { const h = luister.get(naam); luister.delete(naam); if (h) await (await h).remove(); };
  const aan = async (naam, fn) => { await uit(naam); luister.set(naam, p.addListener(naam, fn)); await luister.get(naam); };
  const meld = (id, svc, ch) => `notification|${id}|${svc}|${ch}`;
  _bleLaagVan = p;
  _bleLaagNu = {
    initialize: (o) => p.initialize(o),
    requestEnable: () => p.requestEnable(),
    async requestLEScan(o, fn){ await aan('onScanResult', fn); return p.requestLEScan(o); },
    async stopLEScan(){ await uit('onScanResult'); return p.stopLEScan(); },
    async connect(id, weg){ await aan('disconnected|' + id, () => weg(id)); return p.connect({ deviceId: id }); },
    disconnect: (id) => p.disconnect({ deviceId: id }),
    async startNotifications(id, svc, ch, fn){
      await aan(meld(id, svc, ch), (e) => fn({ value: _hexNaarView(e && e.value) }));
      return p.startNotifications({ deviceId: id, service: svc, characteristic: ch });
    },
    async getServices(id){ return ((await p.getServices({ deviceId: id })) || {}).services || []; },
    async stopNotifications(id, svc, ch){
      await uit(meld(id, svc, ch));
      return p.stopNotifications({ deviceId: id, service: svc, characteristic: ch });
    },
    write: (id, svc, ch, view) => p.write({ deviceId: id, service: svc, characteristic: ch, value: _viewNaarHex(view) })
  };
  return _bleLaagNu;
}
function _viewNaarHex(v){
  return [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function _hexNaarView(h){
  const paren = String(h || '').replace(/[^0-9a-f]/gi, '').match(/../g) || [];
  return new DataView(Uint8Array.from(paren, x => parseInt(x, 16)).buffer);
}

// ── BLE service/kanaal-definities ──────────────────────────────────
// fff0 = standaard, ffe0 = veel ELM327-klonen, e7810a71 = oudere Vgate
const BLE_SERVICE  = '0000fff0-0000-1000-8000-00805f9b34fb';
const BLE_WRITE    = '0000fff2-0000-1000-8000-00805f9b34fb';
const BLE_NOTIFY   = '0000fff1-0000-1000-8000-00805f9b34fb';
const BLE_SERVICE2 = 'e7810a71-73ae-499d-8c15-faa9aef0c3f2';
// Het ene kenmerk van die dienst, voor lezen én schrijven (Vgate iCar Pro, vLinker).
const BLE_CHAR2    = 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f';
// [service, notifyChar, writeChar] — in volgorde van waarschijnlijkheid
const BLE_CHANNELS = [
  ['0000fff0-0000-1000-8000-00805f9b34fb','0000fff1-0000-1000-8000-00805f9b34fb','0000fff2-0000-1000-8000-00805f9b34fb'],
  ['0000ffe0-0000-1000-8000-00805f9b34fb','0000ffe1-0000-1000-8000-00805f9b34fb','0000ffe1-0000-1000-8000-00805f9b34fb'],
  [BLE_SERVICE2, BLE_CHAR2, BLE_CHAR2],
  // Vgate iCar Pro volgens gebruikers van ABRP (29-12-2026); niet op een echte adapter gezien
  ['000018f0-0000-1000-8000-00805f9b34fb','00002af0-0000-1000-8000-00805f9b34fb','00002af1-0000-1000-8000-00805f9b34fb'],
];

/* ── DE RUSTIGE STAND (31-12-2026) ──────────────────────────────────
   Een Vgate iCar Pro gaf in de auto 1 tot 6% CAN ERROR en viel daarna stil.
   Eerst was dit een proef met een schakelaar (de basisstand); nu is het de
   vaste werkwijze voor zo'n adapter: ATZ, vast 200 ms, één standaardsensor
   per vraag zonder antwoordcijfer, kleine rondes met rust ertussen, geen
   bijsturing en geen zware controles bij het verbinden. Wat dat voor de rest
   van de app betekent staat in pidlane-rustig.js.

   Gaat vanzelf aan bij een Vgate, aan de naam te zien; de keuze Aan of Uit
   in het adapterpaneel wint. De MX+ en een COM-poort krijgen hem nooit. Wordt
   bij het verbinden overgenomen en blijft dan staan: halverwege omzetten zou
   twee standen in één meting mengen. */
const BASIS_SLEUTEL='pl_basisstand', BASIS_ST_HEX='32', BASIS_PAUZE_MS=50, BASIS_LOG_MS=60000, BASIS_FOUTRUST_MS=250;
// IOS-Vlink en Android-Vlink zijn de twee namen van een Vgate. Een vLinker is
// een andere adapter, en die viel bij anderen niet stil.
const isVgate=(naam)=>/^(ios|android)-?vlink|vgate|\bicar/i.test(String(naam||'')) && !/vlinker/i.test(String(naam||''));
const PLBasis={
  _aan:false, _klaarT:0, _logT:0, firmware:null,   // null = niet gevraagd, '' = geen antwoord
  tel:{ basis:{ v:0, can:0, nd:0, her:0 }, gewoon:{ v:0, can:0, nd:0, her:0 }, klassiek:{ v:0, can:0, nd:0, her:0 } },
  // '' = vanzelf, '1' = altijd, '0' = nooit
  gekozen(){ try{ const k=localStorage.getItem(BASIS_SLEUTEL); return k==='1'||k==='0' ? k : ''; }catch(e){ console.warn('Rustige stand: keuze onleesbaar', e); return ''; } },
  zet(k){
    try{ if(k==='1'||k==='0') localStorage.setItem(BASIS_SLEUTEL,k); else localStorage.removeItem(BASIS_SLEUTEL); return true; }
    catch(e){ btDiag('Rustige stand niet bewaard: '+(e.message||e),'warn'); return false; }
  },
  naam(){ return (window._sppConn||window._bleConn||{}).name || (window._webBtWrite && window._webBtNaam) || ''; },
  wil(naam){ const k=this.gekozen(); return k ? k==='1' : isVgate(naam); },
  ble(){ return !!(window._bleConn || window._webBtWrite) && !window._sppConn && !window._webSerialWrite; },
  // Via gewone Bluetooth alleen een Vgate, ook als de keuze op Aan staat.
  kan(){ return this.ble() || (!!window._sppConn && !window._webSerialWrite && isVgate(this.naam())); },
  actief(){ return this._aan && this.kan(); },
  // Aan het begin van elke init: geldt de stand voor deze verbinding?
  neemOver(){
    this._aan=this.kan() && this.wil(this.naam());
    this._klaarT=0; this.firmware=null;
    if(window.PLRustig) PLRustig.begin(this._aan, this.stand());
    if(this._aan) btDiag('🌿 Rustige stand'+(this.gekozen()?'':' (vanzelf, voor een Vgate)')+': één standaardsensor per vraag, kleine rondes, geen bijsturing','info');
    return this._aan;
  },
  /* Welke firmware? ATI zegt bij een Vgate alleen "ELM327 v2.3"; zijn eigen
     versie komt op VTVERS (changelog van Vgate, 4.0.00). Hoe dat antwoord eruit
     ziet is nergens vastgelegd: daarom ongekeurd tonen wat er terugkomt. Alleen
     aan een Vgate vragen, en een fout mag het verbinden nooit tegenhouden. */
  async leesFirmware(vraag){
    if(!isVgate(this.naam())) return;
    let r='';
    try{ r=String(await vraag('VTVERS',1500)||''); }catch(e){ btDiag('Firmware vragen mislukt: '+(e.message||e),'warn'); }
    r=r.replace(/^\s*VTVERS/i,'').replace(/[^\x20-\x7e]+|>/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
    this.firmware=/^$|^\?|NO ?DATA|ERROR|STOPPED|UNABLE/i.test(r) ? '' : r;
    btDiag(this.firmwareTekst()+(r && !this.firmware ? ' ("'+r+'")' : ''),'info');
  },
  firmwareTekst(){ return this.firmware===null ? '' : 'Firmware van de adapter: '+(this.firmware||'niet doorgegeven'); },
  // Een gewone OBD-vraag (mode 01/09…), geen fabrikantcode of telefoonsensor.
  magPid(pid){ return !this.actief() || /^01[0-9A-F]{2}$/i.test(String(pid||'')); },
  // 18F0 is het kanaal dat andere apps bij een Vgate gebruiken: dat eerst.
  kanalen(lijst, naam){
    if(!this.wil(naam)) return lijst;
    const is18=(k)=>k[0].slice(4,8)==='18f0';
    return lijst.filter(is18).concat(lijst.filter(k=>!is18(k)));
  },
  wachtMs(nu){ return (this.actief() && this._klaarT) ? Math.max(0, Math.min(BASIS_PAUZE_MS, this._klaarT+BASIS_PAUZE_MS-nu)) : 0; },
  async pauze(){ const ms=this.wachtMs(Date.now()); if(ms) await delay(ms); },
  // Elke vraag aan de auto telt, apart per stand. Gewone Bluetooth telt apart
  // mee: zo zijn de twee ingangen van één Vgate te vergelijken (PLRoute).
  stand(){ return this.ble() ? (this._aan?'basis':'gewoon') : window._sppConn ? 'klassiek' : ''; },
  noteer(cmd, raw, nu){
    const stand=this.stand();
    if(!stand || !/^[0-9A-F]+$/i.test(String(cmd||''))) return;
    const t=this.tel[stand], r=String(raw||'');
    t.v++;
    if(/CAN ?ERROR/i.test(r)) t.can++; else if(/NO ?DATA/i.test(r)) t.nd++;
    if(!this._logT) this._logT=nu;
    if(nu-this._logT>=BASIS_LOG_MS){ this._logT=nu; btDiag('📊 '+this.tekst(stand),'info'); }
  },
  hersteld(){ const s=this.stand(); if(s) this.tel[s].her++; },
  tekst(stand){
    const t=this.tel[stand], naam={ basis:'Rustige stand', gewoon:'Gewone stand', klassiek:'Gewone Bluetooth' }[stand];
    if(!t.v) return naam+': nog niet gemeten';
    return naam+': '+t.v+' vragen, '+t.can+' CAN ERROR ('+(100*t.can/t.v).toFixed(1).replace('.',',')+'%), '+t.nd+' NO DATA'+(t.her?', '+t.her+' keer hielp opnieuw vragen':'');
  }
};
window.PLBasis=PLBasis;
// Welke kanalen heeft deze adapter? Alleen in de rustige stand; lukt het lezen
// niet of staat er niets bekends bij, dan proberen we ze allemaal zoals altijd.
async function _bleKanalen(ble, id, naam){
  const lijst=PLBasis.kanalen(BLE_CHANNELS, naam);
  if(!PLBasis.wil(naam)) return lijst;
  try{
    const d=await ble.getServices(id);
    btDiag('BLE diensten: '+d.map(s=>s.uuid.slice(4,8)).join(', '),'info');
    const past=lijst.filter(([svc,lees,schrijf])=>{
      const s=d.find(x=>x.uuid.toLowerCase()===svc), c=s?s.characteristics.map(x=>x.uuid.toLowerCase()):[];
      return c.includes(lees) && c.includes(schrijf);
    });
    if(past.length) return past;
    btDiag('BLE: geen bekend kanaal in de lijst — alle kanalen proberen','warn');
  }catch(e){ btDiag('BLE diensten niet te lezen ('+(e.message||e)+') — alle kanalen proberen','warn'); }
  return lijst;
}
const OBD_NAME_RX = /obd|elm|vgate|mx\+|icar|viecar|konnwei|v-?link|obdii|obd2|eobd|scantool/i;
// Apparaten die zéker geen OBD2-adapter zijn — nooit als kandidaat scoren.
// Voorkomt dat PidLane verbindt met een Shelly-stekker, oordopjes, TV, etc.
const NON_OBD_RX = /shelly|govee|buds|airpod|watch|band|mi\s?smart|tv|cast|chromecast|speaker|soundbar|soundlink|bose|jbl|headphone|headset|tile|tracker|printer|mouse|keyboard|fitbit|garmin|tag|beacon|lamp|bulb|hue|led|thermo|kettle|plug|socket/i;
// Eén oordeel over "lijkt dit op een OBD2-adapter", voor de scanlijst én de
// keuze in connectSPP(). Die twee hadden elk een eigen lijst, en die van SPP
// had een kale 'link' en 'scan': op 19-10-2026 verbond de app eerst met een
// "LE-Bose Revolve SoundLink" en kostte dat een tweede scanronde.
function isObdNaam(name){
  const n = String(name || '');
  return OBD_NAME_RX.test(n) && !NON_OBD_RX.test(n);
}

/* ── TWEE INGANGEN OP ÉÉN ADAPTER (31-12-2026) ──────────────────────
   Een Vgate iCar Pro meldt zich twee keer: "Android-Vlink" voor gewone
   Bluetooth en "IOS-Vlink" voor BLE. De zoekactie voor gewone Bluetooth ziet
   ze allebei, en PidLane pakte de eerste: IOS-Vlink. Dat kostte 12 seconden
   en liet Android waarschijnlijk om een pincode vragen.
   PLRoute is daarnaast de schakelaar: automatisch, of vast één van de twee.
   Alleen waar de app ze allebei heeft (Android); elders verandert er niets. */
const BLE_INGANG_RX = /^ios[-_ ]?v-?link/i;
const ROUTE_SLEUTEL = 'pl_route';
const PLRoute = {
  NAAM: { '': 'Automatisch', classic: 'Android-Vlink', ble: 'IOS-Vlink' },
  kan(){ return !!window.Capacitor?.isNativePlatform?.() && !!getSPP() && !!getBLE(); },
  gekozen(){
    if(!this.kan()) return '';
    try{ const w=localStorage.getItem(ROUTE_SLEUTEL); return w==='classic'||w==='ble' ? w : ''; }
    catch(e){ console.warn('Route: keuze onleesbaar', e); return ''; }
  },
  zet(w){
    try{ if(w==='classic'||w==='ble') localStorage.setItem(ROUTE_SLEUTEL,w); else localStorage.removeItem(ROUTE_SLEUTEL); return true; }
    catch(e){ btDiag('Route niet bewaard: '+(e.message||e),'warn'); return false; }
  },
  nu(){ return window._sppConn ? 'classic' : window._bleConn ? 'ble' : ''; },
  // Uit de zoekactie voor gewone Bluetooth: nooit de BLE-ingang.
  kiesKlassiek(lijst){ return lijst.find(d => isObdNaam(d.name) && !BLE_INGANG_RX.test(d.name)); }
};
window.PLRoute = PLRoute;

// ── Omgevingsdump bovenaan de log (voor triage) ────────────────────
function btEnvDump(){
  const c = window.Capacitor;
  const native = !!c?.isNativePlatform?.();
  const plat   = c?.getPlatform?.() || 'web';
  const m = navigator.userAgent.match(/Android\s+([\d.]+)/);
  const androidVer = m ? m[1] : (plat === 'android' ? '?' : 'n.v.t.');
  btDiag(`Omgeving: ${plat}${native ? ' (native APK)' : ' (browser)'}`, 'proto');
  if (androidVer !== 'n.v.t.') btDiag(`Android ${androidVer}`, 'info');
  btDiag(`Transports: SPP=${!!getSPP()}  BLE=${!!getBLE()}  Web=${'bluetooth' in navigator}`, 'info');
  return { native, plat, androidVer: parseFloat(androidVer) || 0 };
}

// ════════════════════════════════════════════════════════════════════
//  ENTRY — bouwt de cascade en probeert transports ná elkaar
// ════════════════════════════════════════════════════════════════════
/* HERVATTEN (#229, 24-09-2026). Een automatische herverbinding — na een
   rendercrash, een dode socket of terugkeer naar de app — liep de hele
   eerste-keer-flow door: kenteken bevestigen, protocol bevestigen, "voertuig
   bekend, overslaan?" en "Klaar voor gebruik". Vier tikken, tijdens het
   rijden, voor antwoorden die de vorige verbinding al gaf (proef van 24-09,
   19:08). In deze stand kiest elke stap zelf wat er de vorige keer gold, en
   zegt dat in de BT-log. Een verbinding met de knop kan een andere auto
   zijn: sinds 08-11-2026 vraagt hij niets meer (stil verbinden), maar begint
   hij wel met een onbekend kenteken (PLIdentiteit.begin) — dat van de vorige
   auto wordt nooit stil overgenomen.
   Drie minuten, dan vervalt hij: een hervatting die zo lang duurt, is geen
   hervatting meer. */
const HERVAT_MS = 180000;
function _hervatActief(){
  const h = window._plHervat;
  return !!(h && (Date.now() - h.t) < (h.ms || HERVAT_MS));
}
function _isHerstel(){ return _hervatActief() && window._plHervat.reden==='adapter stil'; }
function _isOpstart(){ return _hervatActief() && window._plHervat.reden==='opstart'; }
/* STIL VERBINDEN (08-11-2026): zie STIL_MS bij het snelle verbinden. */
function _isStil(){ return _hervatActief() && !!window._plHervat.stil; }
/* Het kenteken komt uit het profiel van deze VIN, en anders ná het verbinden
   in de strook — niet vóór het protocol. Bij een opstart én bij stil
   verbinden: in beide gevallen kan het een andere auto zijn dan de vorige. */
function _kentNaVerbinden(){ return _isOpstart() || _isStil(); }

/* SNEL VERBINDEN (19-10-2026). Ingelogd, een adapter die al eens verbond,
   een bevestigd kenteken, een onthouden protocol en een voertuigprofiel:
   dan loopt de knop als een hervatting, zonder kentekenvraag,
   protocolkeuze, scanvraag of samenvatting, en het venster toont alleen
   "Verbinden met voertuig…". Leest de VIN een andere auto, dan is er
   geen profiel en draait de scan zoals altijd. Elk punt waar de app iets
   moet vragen (geen protocol, adapter stil, mislukt) zet het gewone
   venster terug via _snelUit(). */
/* STIL VERBINDEN (08-11-2026). Elke verbinding met de knop loopt zonder
   vensters, niet alleen de snelle; de voortgang staat in de strook bovenin
   (PLStrook, pidlane-strook.js). Een eerste verbinding met volle scan duurt
   langer dan de drie minuten van een hervatting, vandaar STIL_MS. */
const STIL_MS = 600000;
/* STOPPEN TIJDENS HET VERBINDEN (09-11-2026). Met de strook en het doek
   erachter was er tijdens het verbinden niets meer aan te raken: een adapter
   die niet antwoordde was een doodlopende weg. Elke connectSerial() is een
   poging met een nummer; plVerbindStop() markeert de lopende als gestopt.
   Die poging loopt soms nog even na (een socket die net opengaat), maar
   meldt niets meer en sluit wat er alsnog openging. */
let _plPoging = 0, _plGestopt = 0;
function plPogingGestopt(p){ return p <= _plGestopt; }
function _strook(fn){
  // Na Stoppen (plVerbindStop) meldt een poging die nog naloopt niets meer:
  // anders sprong de strook met "Verbinden lukte niet" terug open.
  if(_plPoging <= _plGestopt) return;
  try{ if(window.PLStrook && !demoMode) fn(window.PLStrook); }
  catch(e){ btDiag('Verbindstrook niet bijgewerkt: '+(e.message||e),'warn'); }
}
function plSnelBekend(lees, sleutels, ingelogd){
  if(!ingelogd) return false;
  if(!lees('spp_address') || !lees('pl_kenteken') || !lees('pl_proto_id')) return false;
  return (sleutels||[]).some(function(k){ return String(k).indexOf('pl_vinprof_')===0; });
}
function _snelMag(){
  try{
    const ls=window.localStorage;
    const sleutels=[]; for(let i=0;i<ls.length;i++) sleutels.push(ls.key(i));
    return plSnelBekend(function(k){ return ls.getItem(k); }, sleutels, !!(window.currentUser && window.currentUser.user));
  }catch(e){
    btDiag('Snel verbinden niet beoordeeld — gewone flow: '+(e.message||e),'warn');
    return false;
  }
}
// Lijnicoon uit pidlane-data.js; zonder dat bestand (de losse tests) alleen de tekst.
function _btIc(naam){ return typeof plIcoon==='function' ? plIcoon(naam) : ''; }
function _snelScherm(aan){
  const ov=document.getElementById('connOv');
  const stil=!!(window._plHervat && window._plHervat.stil);
  if(ov && ov.classList){
    ov.classList.toggle('pl-snel', !!aan && !stil);
    ov.classList.toggle('pl-stil', !!aan && stil);
  }
}
function _snelUit(reden){
  const h=window._plHervat;
  if(!(h && (h.snel || h.stil))) return;
  window._plHervat=null;
  _snelScherm(false);
  // Stil verbinden: het verbindscherm was dicht. De vraag moet in beeld.
  if(h.stil){
    const ov=document.getElementById('connOv');
    if(ov) ov.classList.remove('hidden');
    _strook(function(S){ S.naarVenster('protocol', reden+' — kies in het verbindscherm'); });
  }
  btDiag((h.stil?'Stil':'Snel')+' verbinden gestopt: '+reden+' — gewone vensters terug','warn');
}

/* Het slot van een hervatting. "Klaar voor gebruik" deed twee dingen: een
   samenvatting tonen en de standaardset aanzetten (_wizStep6). Het eerste
   hoort bij een hervatting niet, het tweede wel — anders staan er na een crash
   géén sensoren aan. Dat gebeurde in de eerste versie van deze stand (#287):
   het scherm werd overgeslagen en de selectie ermee. Eerst wat er vóór de
   crash stond, anders de standaardset. */
function _hervatAfronden(h){
  let n=0, bron='de selectie van vóór de herlaad';
  try{ n=plSelectieHerstel(); }
  catch(e){ btDiag('Hervatten: bewaarde selectie niet teruggezet: '+(e.message||e),'warn'); }
  if(!n){
    bron='de standaardset';
    try{ n=selectStandardSet(); }
    catch(e){ btDiag('Hervatten: ook de standaardset lukte niet — kies sensoren met de hand: '+(e.message||e),'warn'); }
  }
  try{ wizFinish(); }
  catch(e){ btDiag('Hervatten: PID-lijst niet bijgewerkt — open hem één keer met de hand: '+(e.message||e),'warn'); }
  const duurS=Math.round((Date.now()-h.t)/1000);
  window._plLaatsteHervat={ reden:h.reden, s:duurS, t:Date.now(), sensoren:n, bron:bron };   // voor blok 5
  log(`Hervat na ${h.reden} — zonder vragen, in ${duurS} s, ${n} sensoren uit ${bron} (#229)`,'ok');
  return n;
}

async function connectSerial(opt){
  const _poging = ++_plPoging;
  // Alleen een expliciete hervatting zet de stand; elke andere aanroep (de
  // knop, een klik-event) wist hem.
  // Een bekende adapter + auto (plSnelBekend) loopt sinds 19-10-2026 ook zo.
  // Een automatische herverbinding na lang geen motor is een nieuwe start
  // (PLOpstart, 27-10-2026): dan wél de check, maar nog steeds geen vragen.
  let _reden = (opt && typeof opt.hervat === 'string') ? opt.hervat : null;
  if(_reden && window.PLOpstart){
    try{ _reden = PLOpstart.reden(_reden); }
    catch(e){ btDiag('Opstart of herlaad niet te bepalen — als hervatting: '+(e.message||e),'warn'); }
  }
  window._plHervat = _reden ? { t: Date.now(), reden: _reden }
    : (_snelMag() ? { t: Date.now(), reden: 'bekende auto', snel: true, stil: true, ms: STIL_MS }
      : { t: Date.now(), reden: 'stil verbinden', stil: true, ms: STIL_MS });
  // Het kenteken van de auto aan de adapter: onbekend bij elke nieuwe
  // verbinding, behalve bij een echte hervatting (PLIdentiteit, 08-11-2026).
  try{ if(window.PLIdentiteit) PLIdentiteit.begin(!!_reden && _reden!=='opstart'); }
  catch(e){ btDiag('Kenteken van de vorige verbinding niet gewist: '+(e.message||e),'warn'); }
  if(_reden==='opstart') btDiag('Opstart: de motor liep al een tijd niet — nieuwe start, zonder vragen','info');
  _snelScherm(!!(window._plHervat && (window._plHervat.snel || window._plHervat.stil)));
  _strook(function(S){ S.start(); });
  if(window._plHervat && window._plHervat.snel) btDiag('Snel verbinden: bekende adapter en auto — geen vragen','info');
  // Prominente disclosure vóór álles. Google Play eist dat de gebruiker weet
  // waarom Bluetooth wordt gevraagd vóórdat het systeemdialoog verschijnt —
  // niet erna, en niet weggestopt in een menu. Eenmalig; PLPrivacy onthoudt
  // het akkoord per versie van de tekst.
  //
  // Faalt de module (niet geladen), dan gaan we door: een ontbrekend
  // privacyscherm mag de app niet onbruikbaar maken. Dat het ontbreekt is
  // zichtbaar in de testrun, niet hier.
  try{
    if(window.PLPrivacy && typeof PLPrivacy.disclosureOk === 'function'){
      const mag = await PLPrivacy.disclosureOk();
      if(!mag){
        try{ btDiag('Verbinden afgebroken — geen toestemming voor Bluetooth','warn'); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
        return;
      }
    }
  }catch(e){ try{ btDiag('Disclosure overgeslagen: '+(e.message||e),'warn'); }catch(_){ /* stil: melding mag nooit de stroom breken */ } }

  // Desktop/Chrome: Web Bluetooth werkt alleen in een secure context.
  if(window.PIDLANE_DESKTOP && !window.isSecureContext && !/^(localhost|127\.)/.test(location.hostname)){
    showConnError('Web Bluetooth vereist een beveiligde verbinding.\nOpen PidLane via https:// (GitHub Pages) of via http://localhost.\nEen dubbelgeklikt file://-bestand kan geen Bluetooth gebruiken.');
    return;
  }
  // Zombie poll-loop van vorige sessie stoppen
  stopPoll();
  try{ PLBus.breek('nieuwe verbinding'); }catch(e){ window._pollBusy=false; }
  // Een poort uit de vorige sessie zou de init van déze verbinding blokkeren.
  // Bewust ná PLBus.breek(): dezelfde plek, dezelfde reden.
  try{ _elmPoortOpen('nieuwe verbinding'); window._reinitBusy=false; }
  catch(e){ console.warn('ELM-poort openen mislukt: '+(e.message||e)); }
  try{ PLBus.batchReset(); PLBus.resetStats(); }
  catch(e){ console.warn('Busstatistieken resetten mislukt: '+(e.message||e)); }
  connected = false;
  window._btGen = (window._btGen || 0) + 1;   // oude commando's ongeldig maken
  // Deze verbinding is nu eigenaar van de socket: sppReconnectGuard() blijft
  // er de komende VERBIND_EIGENAAR_MS af (08-10-2026, zie daar).
  window._plVerbindSinds = Date.now();
  /* Wanneer begon deze verbindingspoging? (#86, 03-09-2026)
     Blok 1 van de testrun vraagt of een voertuigprofiel bij het verbinden
     geladen had moeten worden. Dat hing aan een leeftijdsdrempel van 0.1 uur,
     en die drempel is bij een begeleide rit altijd te krap: tussen verbinden
     en meten zit dan een kwartier rijden. De marge oprekken verschuift het
     probleem alleen — bij een rit van veertig minuten is het weer mis.
     De vraag is niet hoe oud het profiel is maar of het ná dit verbinden is
     ontstaan, en dat is precies wat dit stempel beantwoordt. Hier gezet en
     niet bij `connected = true`: een profiel dat ná het BEGIN van de poging is
     weggeschreven kan bij díé poging niet geladen zijn, en dat is de grens die
     de proef nodig heeft. */
  window._plVerbondenT = Date.now();
  window._batchSupported = undefined;         // multi-PID opnieuw testen bij nieuwe auto
  _btQueue = Promise.resolve();               // commandowachtrij leegmaken

  // API-key uit het startscherm overnemen (ongewijzigd gedrag)
  const apiVal = document.getElementById('startApiKey').value.trim();
  if (apiVal?.startsWith('sk-ant-')){
    window.anthropicKey = apiVal;
    try { localStorage.setItem('ns_api_key', apiVal); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
    updateApiPill();
  }

  const btn = document.getElementById('btnConnect');
  setConnectingUI(true);   // beide knoppen "bezig" — voorkomt herhaald klikken

  const env = btEnvDump();
  const spp = getSPP(), ble = getBLE();
  const haveCfgMac = (typeof OBDLINK_ADDRESS !== 'undefined' && OBDLINK_ADDRESS);

  // Volgorde: bekend MAC → SPP-direct eerst (geen scan/locatie). Anders BLE eerst.
  // FAST LANE: is er eerder succesvol via SPP verbonden (opgeslagen adres) en
  // was SPP het laatst gebruikte transport, dan proberen we dát adres direct —
  // zonder BLE-scan (12s) en zonder SPP-discovery. Dit maakt herverbinden na
  // een app-herstart vrijwel direct: Android houdt de bond vast en een directe
  // connect op een gekoppeld adres slaagt binnen enkele seconden. Mislukt de
  // directe poging (adapter weg/andere auto), dan valt de cascade gewoon
  // terug op de normale volgorde.
  const savedAddr = (()=>{ try{ return localStorage.getItem('spp_address'); }catch(e){ return null; } })();
  const savedName = (()=>{ try{ return localStorage.getItem('spp_name'); }catch(e){ return null; } })() || 'OBD2-adapter';
  // Wat werkte de vorige keer? Leeg bij de eerste verbinding — en dan valt de
  // keuze terug op het adaptertype dat de gebruiker in het startscherm heeft
  // aangeklikt. Zonder dat begint elke eerste verbinding met een BLE-scan van
  // 12 tot 18 seconden, ook bij een adapter die aantoonbaar Classic is.
  let lastTransport = (()=>{ try{ return localStorage.getItem('pl_lastTransport'); }catch(e){ return null; } })();
  if(!lastTransport){
    try{
      const kanaal = (window.PLStart && typeof PLStart.adapterTransport==='function') ? PLStart.adapterTransport() : '';
      if(kanaal==='classic'){ lastTransport='spp'; btDiag('Keten: Classic eerst (gekozen adaptertype)','proto'); }
      else if(kanaal==='ble'){ lastTransport='ble'; btDiag('Keten: BLE eerst (gekozen adaptertype)','proto'); }
    }catch(e){ /* stil: adaptertype nog niet gekozen, keten valt terug op de standaardvolgorde */ }
  }
  // De schakelaar in De verbinding: vast gekozen is ook echt alleen die weg.
  const route = PLRoute.gekozen();
  if (route) btDiag('Route vast gekozen: ' + (route==='ble' ? 'BLE (IOS-Vlink)' : 'gewone Bluetooth (Android-Vlink)'), 'proto');
  const chain = [];
  if (spp && route !== 'ble' && savedAddr && lastTransport !== 'ble' && !haveCfgMac)
                          chain.push(['SPP (laatst gebruikte adapter)', async () => {
                            btDiag(`Direct herverbinden: ${savedName} (${savedAddr})`, 'info');
                            try { await doSPPConnect(spp, savedAddr, savedName); }
                            catch(e){
                              // Vlak na een app-herstart/socket-dood houdt de
                              // adapter de oude socket soms nog vast — één keer
                              // kort wachten en nogmaals direct proberen.
                              btDiag(`Directe poging mislukt (${e.message}) — 1,5s wachten, nogmaals...`, 'warn');
                              await delay(1500);
                              await doSPPConnect(spp, savedAddr, savedName);
                            }
                          }]);
  // Volgorde afhankelijk van het laatst gebruikte transport: was dat SPP,
  // dan SPP-routes vóór BLE — zo blokkeert de 12s BLE-scan een herverbinding
  // met een bekende Classic-adapter (OBDLink MX+) niet.
  const sppEntries = [];
  if (spp && route !== 'ble' && haveCfgMac)  sppEntries.push(['SPP (Classic · direct MAC)', () => connectSPP(spp)]);
  if (spp && route !== 'ble' && !haveCfgMac) sppEntries.push(['SPP (Classic · scan)',       () => connectSPP(spp)]);
  if (spp && lastTransport === 'spp'){
    chain.push(...sppEntries);
    if (ble && route !== 'classic') chain.push(['BLE', () => connectBLE(ble)]);
  } else {
    if (ble && route !== 'classic') chain.push(['BLE', () => connectBLE(ble)]);
    chain.push(...sppEntries);
  }
  // Desktop (Chrome): Web Serial eerst — de OBDLink MX+ verschijnt op Windows
  // als seriële Bluetooth-COM-poort en werkt daar het betrouwbaarst.
  // Kan de browser beide, dan kiest PLBrowser er één (29-12-2026): achter
  // elkaar kon niet, want de COM-kiezer wegklikken stopte de hele keten.
  const web = (!env.native && window.PLBrowser) ? PLBrowser : null;
  const webRoute = web ? await web.keuze(opt && opt.route) : '';
  if (plPogingGestopt(_poging)) return;
  if (webRoute === 'vraag'){ toonWebKeuze(''); return; }
  if (('serial' in navigator) && !env.native && webRoute !== 'ble')
                          chain.push(['Web Serial (COM-poort)',     () => connectWebSerial()]);
  if (('bluetooth' in navigator) && !env.native && webRoute !== 'com')
                          chain.push(['Web Bluetooth',              () => connectWebBluetooth()]);

  if (!chain.length){
    btDiag('Geen Bluetooth-transport beschikbaar', 'err');
    resetConnectBtn();
    showConnError(web ? web.geenBluetooth() : ('bluetooth' in navigator)
      ? 'Kon geen verbinding maken.\nSteek de adapter in de auto, zet het contact aan en kies hem in de lijst van de browser.'
      : 'Web Bluetooth is niet beschikbaar in deze browser.\nGebruik Google Chrome (of Edge) op de desktop, via https.');
    return;
  }

  // Bluetooth uit: niet de hele keten aflopen (#359). Alleen in de app; in
  // de browser vraagt Chrome er zelf om.
  if (env.native && spp){
    if (await btAanVoorKeten(spp, ble) === 'uit'){
      btDiag('Keten niet gestart: Bluetooth staat uit (#359)', 'err');
      resetConnectBtn();
      showConnError(BT_UIT_TEKST);
      return;
    }
  }

  // Startscherm laten zien dat de keten begint. De keten is hier pas
  // samengesteld — welke transports erin zitten hangt af van wat de vorige
  // keer werkte — dus dit kan niet eerder.
  try{ if(window.PLStart) PLStart.begin(); }
  catch(e){ btDiag('Startscherm (begin) mislukt: '+(e.message||e),'warn'); }

  // Snel: de adapter is bekend, dus geen BLE-scan en geen tweede ronde.
  // Antwoordt hij niet, dan staat hij vrijwel altijd niet op pair.
  const snel = !!(window._plHervat && window._plHervat.snel);
  if (snel && chain.length && /laatst gebruikte adapter/.test(chain[0][0])) chain.splice(1);
  // In de browser geen tweede ronde: die opent de kiezer nog eens zonder tik.
  const rondes = (snel || web) ? 1 : 2;

  let lastErr = null;
  let permissionBlocked = false;
  // 2 pogingen: de eerste scan mist de adapter vaak (BLE-cache koud);
  // een automatische tweede ronde vindt 'm dan meestal wel. Dit maakt het
  // bekende "tweede keer verbinden lukt wel" onzichtbaar voor de gebruiker.
  for (let pass = 1; pass <= rondes && !connected && !permissionBlocked && !plPogingGestopt(_poging); pass++){
    if (pass === 2) btDiag('↻ Automatische tweede scanronde...', 'proto');
    for (const [label, fn] of chain){
      btDiag(`▶ Poging${pass>1?' (ronde '+pass+')':''}: ${label}`, 'proto');
      try{ if(window.PLStart) PLStart.poging(label, pass); }
      catch(e){ btDiag('Startscherm (poging) mislukt: '+(e.message||e),'warn'); }
      try {
        await fn();
        if (plPogingGestopt(_poging)){
          btDiag('Verbinden gestopt door de klant — wat alsnog openging wordt gesloten','warn');
          await _plVerbindingDicht();
          return;
        }
        if (connected){
          btDiag(`✓ Verbonden via ${label}`, 'ok');
          if (web) web.onthoud(webRoute);
          /* DE WENS OM VERBONDEN TE BLIJVEN (#229). Drie paden herverbinden
             vanzelf: na een herlaad (rendercrash, proceskill), na zes lege
             antwoorden, en bij terugkeer naar de app. Alle drie lezen deze
             vlag, en tot 24-09-2026 zette niets hem — alleen handleConnect()
             en logout() wisten hem. Na elke rendercrash moest er dus met de
             hand op Verbinden gedrukt worden. Bewust verbreken wist hem nog
             steeds; dat is het verschil tussen "weg" en "weggevallen". */
          try{ localStorage.setItem('pl_autoconn','1'); }
          catch(e){ btDiag('Herverbindvlag niet bewaard — na een herlaad verbindt de app niet vanzelf (#229): '+(e.message||e),'warn'); }
          try{ if(window.PLStart) PLStart.gelukt(label); }
          catch(e){ btDiag('Startscherm (gelukt) mislukt: '+(e.message||e),'warn'); }
          _strook(function(S){ S.stap('adapter','ok', (window._sppConn&&window._sppConn.name) || label); S.stap('protocol','bezig','zoeken — contact aan'); });
          return;
        }
        btDiag(`${label}: geen verbinding — volgende transport`, 'warn');
      } catch(e){
        lastErr = e;
        btDiag(`✗ ${label}: ${e.message}`, 'err');
        // Gebruiker annuleerde de poortkiezer → stil stoppen, geen tweede
        // (lege) kiezer openen en geen foutmelding.
        if (e.__plCancel){
          btDiag('Poortkeuze geannuleerd — cascade gestopt', 'warn');
          resetConnectBtn();
          // 'al bezig' (dubbeltik) is geen keuze: dan staat de kiezer nog open.
          if (web && e.name === 'NotFoundError') webFout('Geen COM-poort gekozen.');
          else if (web && web.fout(e)) webFout(web.fout(e));
          return;
        }
        // COM-poort geselecteerd maar openen mislukte → dit is de bedoelde
        // route; NIET doorvallen naar de Web Bluetooth-kiezer.
        if (e.__plTerminal){
          btDiag('COM-poort openen mislukt — cascade gestopt', 'warn');
          permissionBlocked = true;   // hergebruikt: stopt beide lussen
          break;
        }
        // Bluetooth uit (#359): geen volgende transport en geen tweede ronde,
        // en de melding zegt dat het aan de telefoon ligt.
        if (e.__plBtUit || btUitFout(e.message)){
          btDiag('Bluetooth staat uit — cascade gestopt (#359)', 'warn');
          lastErr = new Error(BT_UIT_TEKST);
          permissionBlocked = true;   // hergebruikt: stopt beide lussen
          break;
        }
        // Een fout van de browser zelf: in gewone taal, en niet de Android-uitleg
        // over machtigingen hieronder.
        const webTekst = web ? web.fout(e) : '';
        if (webTekst){
          connected = false; webBtDicht();
          resetConnectBtn();
          webFout(webTekst);
          return;
        }
        // Permissie permanent geweigerd → doorgaan is zinloos
        if (/denied|permission|toestemming|geweigerd/i.test(e.message || '')){
          btDiag('Permissie-blokkade gedetecteerd — cascade gestopt', 'warn');
          lastErr = new Error(
            'Bluetooth-permissie geweigerd.\n\n' +
            'Ga naar Instellingen → Apps → PidLane → Machtigingen en sta ' +
            '"Bluetooth/Apparaten in de buurt" toe. Op oudere toestellen ook "Locatie".'
          );
          permissionBlocked = true;
          break;
        }
      }
      connected = false; // tussen pogingen schoon beginnen
    }
    if (!connected && !permissionBlocked && pass === 1) await delay(800);
  }

  // Keten helemaal afgelopen zonder verbinding: de laatste poging in het
  // startscherm nog van "bezig" naar "mislukt" zetten, anders blijft daar een
  // regel staan pulseren terwijl er niets meer gebeurt.
  try{ if(window.PLStart) PLStart.mislukt(); }
  catch(e){ btDiag('Startscherm (mislukt) mislukt: '+(e.message||e),'warn'); }

  window._plHervat = null;   // mislukt is geen hervatting meer; de volgende poging vraagt weer
  resetConnectBtn();
  if (snel && !permissionBlocked){
    showConnError('De adapter antwoordt niet.\n\nDruk op de pair-knop van de adapter en tik op Opnieuw proberen.');
    return;
  }
  (web ? webFout : showConnError)((lastErr?.message || 'Geen OBD2-adapter gevonden.') +
    '\n\n💡 Open 📡 Log en kopieer de inhoud voor diagnose.');
}

/* BLUETOOTH UIT (#359, 06-10-2026)
   Met Bluetooth uit liep de hele keten door — SPP, BLE (12 s scannen), en
   dan een tweede ronde — en eindigde op "Adapter in OBD-poort? Contact aan?".
   Anderhalve minuut, en de melding stuurt je naar de auto terwijl het aan de
   telefoon ligt. De SPP-plugin weet het al: scan() gooit "Bluetooth is
   disabled". */
// Alleen wat over Bluetooth zélf gaat: "Location services are not enabled"
// is een andere fout, en die hoort niet als "Bluetooth staat uit" te lezen.
const BT_UIT_RX = /\b(bluetooth|ble)\b( adapter)? (is |staat )?(disabled|turned off|off|uit|not enabled)\b/i;
const BT_UIT_TEKST = 'Bluetooth staat uit.\n\nZet Bluetooth aan en tik opnieuw op Verbinden.';
function btUitFout(msg){ return BT_UIT_RX.test(String(msg || '')); }

/* Vóór de keten: staat Bluetooth aan? 'aan', 'uit' of 'onbekend'. Staat hij
   uit, dan eerst Android om aanzetten laten vragen (BLE-plugin:
   requestEnable, de systeemvraag; vanaf Android 13 is dat de enige weg) en
   daarna opnieuw kijken. 'onbekend' laat de keten gewoon lopen zoals
   vroeger: liever een gemiste kortere weg dan een auto die niet verbindt
   omdat een plugin iets anders antwoordt dan verwacht. */
async function btAanVoorKeten(spp, ble){
  if(!spp || typeof spp.isEnabled !== 'function') return 'onbekend';
  const aan = async () => { const r = await spp.isEnabled(); return !!(r && r.enabled); };
  try{
    if(await aan()) return 'aan';
  }catch(e){ btDiag('Bluetooth-stand niet uit te lezen ('+(e.message||e)+') — keten loopt zoals altijd', 'warn'); return 'onbekend'; }
  btDiag('Bluetooth staat uit — Android vragen om aanzetten', 'warn');
  try{
    if(ble && typeof ble.requestEnable === 'function') await ble.requestEnable();
    else if(typeof spp.enable === 'function') await spp.enable();
  }catch(e){ btDiag('Aanzetten van Bluetooth niet gelukt of geweigerd: '+(e.message||e), 'warn'); }
  try{
    if(await aan()){ btDiag('Bluetooth staat nu aan', 'ok'); return 'aan'; }
  }catch(e){ btDiag('Bluetooth-stand na aanzetten niet uit te lezen: '+(e.message||e), 'warn'); return 'onbekend'; }
  return 'uit';
}

function resetConnectBtn(){
  setConnectingUI(false);          // topbar #cbtn weer klikbaar
  const btn = document.getElementById('btnConnect');
  if (!btn) return;
  btn.disabled = false;
  btn.textContent = '📡 Verbinden via Bluetooth';
}

// ════════════════════════════════════════════════════════════════════
//  MODUS 1 — SPP (Bluetooth Classic, @ascentio-it/capacitor-bluetooth-serial)
//  Werkende API: connect/write/read(polling 50ms)/disconnect/requestPermissions
//  Gooit een error bij mislukken — de cascade vangt 'm op.
// ════════════════════════════════════════════════════════════════════
async function connectSPP(spp){
  btDiag('Bluetooth Classic SPP starten...', 'info');

  try { await spp.requestPermissions(); btDiag('SPP permissies OK', 'ok'); }
  catch(pe){
    // Alleen oranje (warn) bij een échte weigering; anders grijs (info).
    // Veel toestellen gooien hier een onschuldige "already granted"-achtige
    // melding die ten onrechte als waarschuwing oplichtte.
    const real = /denied|geweigerd|not granted|toestemming/i.test(pe.message || '');
    btDiag('SPP permissie: ' + pe.message, real ? 'warn' : 'info');
  }

  const cfgAddress = (typeof OBDLINK_ADDRESS !== 'undefined' && OBDLINK_ADDRESS) ? OBDLINK_ADDRESS : null;
  const cfgName    = (typeof OBDLINK_NAME    !== 'undefined' && OBDLINK_NAME)    ? OBDLINK_NAME    : 'OBD2-adapter';

  // Voorkeursroute: direct op bekend MAC (geen scan, geen locatie nodig)
  if (cfgAddress){
    btDiag(`Direct: ${cfgName} (${cfgAddress})`, 'info');
    btDiagDevice(cfgName, cfgAddress, null);
    await doSPPConnect(spp, cfgAddress, cfgName);   // gooit bij fout
    return;
  }

  // Fallback: discovery (vereist op 12+ locatie/SCAN-permissie)
  btDiag('SPP scannen...', 'info');
  let devices = [];
  try {
    const result = await spp.scan();
    devices = result?.devices || [];
    btDiag(`${devices.length} apparaten`, 'info');
    devices.forEach(d => btDiagDevice(d.name || '?', d.address || d.id || '', null));
  } catch(se){
    btDiag('SPP scan: ' + se.message, 'warn');
    // "Bluetooth is disabled" is geen "adapter niet gevonden" (#359).
    if (btUitFout(se.message)){ const f = new Error(BT_UIT_TEKST); f.__plBtUit = true; throw f; }
  }

  // ALLEEN verbinden met iets dat op een OBD2-adapter lijkt. De oude fallback
  // "pak dan maar het eerste apparaat" verbond met Shelly's en smartwatches —
  // en de echte adapter ontbreekt vaak juist in de scan omdat de OS-verbinding
  // nog bestaat. Daarom: naam-match → opgeslagen adres → anders eerlijk falen.
  // Bekende niet-OBD apparaten (Shelly, watches, buds...) nooit als kandidaat.
  let target = PLRoute.kiesKlassiek(devices);
  if (target && /v-?link/i.test(target.name))
    btDiag('Vraagt Android om een pincode voor ' + target.name + ': 1234, anders 0000', 'info');

  if (!target){
    try {
      const sa = localStorage.getItem('spp_address');
      const sn = localStorage.getItem('spp_name');
      if (sa){ target = { address: sa, name: sn || 'OBD2-adapter' }; btDiag('Geen OBD2-naam in scan — opgeslagen adres proberen...', 'info'); }
    } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  }

  if (!target) throw new Error(
    'Geen SPP OBD2-adapter gevonden.\n\n• Adapter in OBD-poort?\n• Contact aan?\n• Eenmalig gekoppeld via Android Bluetooth-instellingen?'
  );

  await doSPPConnect(spp, target.address || target.id, target.name || 'OBD2-adapter');
}

/* EEN VERBINDING DIE NOG OPENSTAAT, EERST DICHT (30-09-2026)
   Een herlaad van de pagina (een update, een hervatting na een crash) sluit
   de Bluetooth-socket NIET: die leeft in de plugin, in het Android-proces,
   en dat draait door. De nieuwe pagina weet er niets van en verbindt
   opnieuw. Een OBDLink MX+ neemt maar één verbinding tegelijk aan, dus die
   poging mislukt zolang de oude hem vasthoudt — tot iemand op de knop van de
   adapter drukt. Een plugin zonder de patch van #352 sloot de oude ook bij
   het opnieuw verbinden niet, en liet dan nog een draaiende draad achter.
   Hier dus eerst vragen of er nog iets openstaat, en zo ja: dicht, en in het
   logboek, zodat te zien is hoe vaak het gebeurt. Nooit langer dan
   SPP_OPRUIM_MS: een plugin die niet antwoordt mag het verbinden niet
   ophouden. */
const SPP_OPRUIM_MS=1500;
async function sppOudeSluiten(spp, address){
  const binnen=(p)=>Promise.race([p, new Promise(res=>setTimeout(()=>res('__traag'), SPP_OPRUIM_MS))]);
  if(!spp || typeof spp.isConnected!=='function' || !address) return false;
  let c=null;
  try{ c=await binnen(spp.isConnected({address})); }
  catch(e){ console.warn('SPP: isConnected vóór verbinden mislukt — gewoon verbinden', e); return false; }
  if(c==='__traag'){ btDiag('SPP: isConnected antwoordt niet binnen '+SPP_OPRUIM_MS+' ms — gewoon verbinden','warn'); return false; }
  if(!(c && (c.connected===true || c.isConnected===true))) return false;
  try{ await binnen(spp.disconnect({address})); }
  catch(e){ console.warn('SPP: oude verbinding sluiten mislukt — de plugin probeert het bij connect() zelf', e); }
  btDiag('SPP: er stond nog een verbinding open met '+address+' — eerst gesloten','warn');
  const waar=window._sppConn ? 'van de vorige verbinding' : 'van vóór de herlaad';
  log('🔌 Er stond nog een Bluetooth-verbinding met de adapter open ('+waar+') — eerst gesloten, anders moet je op de knop van de adapter drukken','warn');
  await delay(300);
  return true;
}
window.sppOudeSluiten=sppOudeSluiten;

async function doSPPConnect(spp, address, name){
  btDiag(`Verbinden met ${name}...`, 'info');
  // Altijd: ook binnen één pagina laat het dode-socketpad van
  // trackBtQuality() de oude socket open (#352).
  await sppOudeSluiten(spp, address);
  await spp.connect({ address });               // gooit bij fout
  _sppNieuweSocket();                           // events staan per socket aan
  btDiag('Verbonden ✓', 'ok');

  try { localStorage.setItem('spp_address', address); localStorage.setItem('spp_name', name); localStorage.setItem('pl_lastTransport', 'spp'); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }

  window._sppConn = { spp, address, name };     // read()-polling gebruikt dit in sendBT
  if (demoMode) plDemoStop(); connected = true; demoMode = false;
  btDiag(`SPP actief: ${name}`, 'ok');
  log(`SPP verbonden: ${name}`, 'ok');
  try { logToSheets('connect', `SPP verbonden: ${name}`, { address }); } catch(e){ /* stil: melding mag nooit de stroom breken */ }
  setConn(true);
  await initELM327();
  await scanNetworks();
}

// ════════════════════════════════════════════════════════════════════
//  MODUS 2 — BLE (capacitor-community/bluetooth-le)
//  Eén gecombineerde scan, kandidaten op RSSI-score, vroege stop.
//  Gooit een error bij mislukken — de cascade vangt 'm op.
// ════════════════════════════════════════════════════════════════════
async function connectBLE(ble){
  btDiag('BLE initialiseren...', 'info');
  try {
    // androidNeverForLocation: op 12+ geen locatie-permissie nodig
    await ble.initialize({ androidNeverForLocation: true });
  } catch(e){
    throw new Error('BLE init/permissie geweigerd: ' + (e.message || e) +
      ' — sta Bluetooth (en op oudere toestellen Locatie) toe.');
  }

  // Eén scan; kandidaten verzamelen en scoren
  const cands = new Map();
  btDiag('BLE scannen (max 12s)...', 'proto');
  let scanErr = null;
  try {
    await ble.requestLEScan({ allowDuplicates: false }, (r) => {
      const id   = r.device.deviceId;
      const name = r.device.name || '';
      const adv  = (r.uuids || r.serviceUuids || []).map(u => String(u).toLowerCase());
      const uuidHit = adv.some(u => /fff0|ffe0|e7810a71|000018f0/.test(u));
      const nameHit = OBD_NAME_RX.test(name);
      btDiagDevice(name || '?', id, r.rssi);
      // Bekend NIET-OBD apparaat (Shelly/buds/watch/tv...)? Nooit kandidaat,
      // ook niet als het toevallig een fff0/ffe0-service adverteert.
      if (NON_OBD_RX.test(name)){
        btDiag(`Genegeerd (geen OBD2): ${name}`, 'info');
        return;
      }
      if (uuidHit || nameHit){
        const score = (r.rssi || -999) + (uuidHit ? 20 : 0) + (nameHit ? 10 : 0);
        const prev = cands.get(id);
        if (!prev || score > prev.score) cands.set(id, { id, name: name || id, score });
      }
    });
  } catch(e){ scanErr = e; }

  // Wachten: vroege stop bij sterk signaal, anders 12s timeout
  await new Promise(res => {
    const t0 = Date.now();
    const c  = setInterval(() => {
      const best = [...cands.values()].sort((a,b) => b.score - a.score)[0];
      if ((best && best.score > -50) || (Date.now() - t0 > 12000)){ clearInterval(c); res(); }
    }, 300);
  });
  await ble.stopLEScan().catch(() => {});

  if (scanErr && !cands.size) throw new Error('BLE scan mislukt: ' + scanErr.message);

  // Alle kandidaten op score (sterkste eerst) — we proberen er max 4,
  // want de sterkste hoeft niet de OBD2-adapter te zijn (kan een buur-BLE zijn).
  const ranked = [...cands.values()].sort((a,b) => b.score - a.score).slice(0, 4);
  if (!ranked.length) throw new Error(
    'Geen BLE OBD2-adapter gevonden.\n\n• Adapter in poort + contact aan?\n• Niet al verbonden met een ander toestel/app?'
  );
  btDiag(`${ranked.length} kandidaat(en): ${ranked.map(c=>c.name).join(', ')}`, 'info');

  let lastBleErr = null;
  for (const cand of ranked){
    btDiag(`▶ Kandidaat: ${cand.name} (score ${cand.score})`, 'proto');
    let connectedThis = false;
    try {
      await ble.connect(cand.id, () => {
        connected = false; setConn(false);
        const vt = document.getElementById('vtag'); if (vt) vt.style.display = 'none';
        btDiag('BLE verbroken', 'err');
      });
      connectedThis = true;
      btDiag(`BLE gekoppeld: ${cand.name}`, 'ok');

      // Samsung-toestellen (o.a. S22) hebben soms tijd nodig tot GATT
      // service-discovery klaar is; direct startNotifications kan NATIVE crashen.
      await delay(600);

      // Kanaal-detectie: bekende service/characteristic-combinaties, met retry
      let notifyOk = false;
      for (const [svc, notify, write] of await _bleKanalen(ble, cand.id, cand.name)){
        for (let attempt = 1; attempt <= 2 && !notifyOk; attempt++){
          try {
            await ble.startNotifications(cand.id, svc, notify, (val) => {
              btBuffer += new TextDecoder().decode(val.value);
            });
            window._bleConn = { ble, id: cand.id, svc, write, name: cand.name || 'BLE-adapter zonder naam' };
            notifyOk = true;
            btDiag(`BLE kanaal: ${svc.slice(4,8)}`, 'proto');
          } catch(e){
            btDiag(`Kanaal ${svc.slice(4,8)} poging ${attempt} mislukt`, 'warn');
            await delay(400);
          }
        }
        if (notifyOk) break;
      }
      if (!notifyOk) throw new Error('geen communicatiekanaal');

      // ── ELM-VERIFICATIE — bewijs dat dit écht een OBD2-adapter is ──
      // Stuur ATI/ATZ en eis een ELM/OBD-achtig antwoord. Zonder dit zou
      // PidLane "verbonden" melden met een willekeurig BLE-apparaat.
      if (demoMode) plDemoStop(); connected = true; demoMode = false; // tijdelijk, zodat sendCmd werkt
      const ok = await bleVerifyELM();
      if (!ok){
        connected = false;
        throw new Error('geen ELM327-antwoord (geen OBD2-adapter)');
      }

      // Bevestigd!
      btDiag(`✓ ELM327 bevestigd: ${cand.name}`, 'ok');
      log('BLE verbonden: ' + cand.name, 'ok');
      try { localStorage.setItem('pl_lastTransport', 'ble'); } catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
      setConn(true);
      await initELM327();
      await scanNetworks();
      return; // klaar — cascade in connectSerial stopt hier
    } catch(e){
      lastBleErr = e;
      btDiag(`✗ ${cand.name}: ${e.message} — volgende kandidaat`, 'warn');
      // Net geopende verbinding/notify netjes loslaten vóór de volgende
      try { if (window._bleConn) await ble.stopNotifications(window._bleConn.id, window._bleConn.svc, BLE_CHANNELS.find(c=>c[0]===window._bleConn.svc)?.[1]||window._bleConn.svc).catch(()=>{}); } catch(_){ /* stil: opruimen: we zijn al aan het afbreken */ }
      try { if (connectedThis) await ble.disconnect(cand.id).catch(()=>{}); } catch(_){ /* stil: opruimen: we zijn al aan het afbreken */ }
      window._bleConn = null;
      connected = false;
      await delay(300);
    }
  }

  throw new Error(
    (lastBleErr ? 'Geen werkende OBD2-adapter: ' + lastBleErr.message : 'Geen OBD2-adapter gevonden.') +
    '\n\nControleer of de adapter in de poort zit, contact aan staat, en niet met een ander toestel verbonden is.'
  );
}

// Stuurt ATI (en ATZ als fallback) en controleert of het antwoord op een
// ELM327/STN-adapter wijst. Voorkomt "verbonden" met een niet-OBD apparaat.
async function bleVerifyELM(){
  const looksElm = (s) => /ELM\s?327|OBD|STN\d|v\d\.\d/i.test(String(s||''));
  try {
    let r = await sendBT('ATI', 2500);
    btDiag(`ATI → "${(r||'').slice(0,40)}"`, 'info');
    if (looksElm(r)) return true;
    r = await sendBT('ATZ', 3000);
    btDiag(`ATZ → "${(r||'').slice(0,40)}"`, 'info');
    if (looksElm(r)) return true;
    // Laatste kans: vraag of het OBD2-protocol antwoordt
    r = await sendBT('0100', 3000);
    btDiag(`0100 → "${(r||'').slice(0,40)}"`, 'info');
    return /41\s?00/i.test(String(r||''));
  } catch(e){
    btDiag('ELM-verificatie fout: ' + e.message, 'warn');
    return false;
  }
}

// ════════════════════════════════════════════════════════════════════
//  MODUS 2b — Web Serial (Chrome desktop, OBDLink MX+ via COM-poort)
//  De MX+ verschijnt op Windows als seriële Bluetooth-poort. Web Serial geeft
//  een poortkiezer en een stabiele stroom; de reader vult dezelfde btBuffer
//  als de andere transports, zodat sendBT/initELM327/scanNetworks meewerken.
// ════════════════════════════════════════════════════════════════════
// Globale Web Serial-staat: poort, writer, en een lopende leesbuffer die de
// dedicated reader-loop vult. _webSerialSend() leest hieruit tot de '>'-prompt.
let _wsPort=null, _wsWriter=null, _wsReader=null, _wsBuf='', _wsReadAbort=false;
let _wsConnecting=false;   // guard: voorkomt gestapelde connect-pogingen (cascade)

// Volledige, idempotente teardown van de Web Serial-poort. Zonder deze close()
// bleef de COM-poort na een verbroken sessie open staan -> de volgende connect
// gaf "The port is already open" en alleen een page-reload hielp. Veilig om
// dubbel aan te roepen; elke stap is geguard.
async function disconnectWebSerial(){
  _wsReadAbort = true;                           // stopt de reader-loop
  if (_wsReader){
    try{ await _wsReader.cancel(); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ }
    try{ _wsReader.releaseLock(); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ }
    _wsReader = null;
  }
  if (_wsWriter){
    try{ await _wsWriter.close(); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ }
    try{ _wsWriter.releaseLock(); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ }
    _wsWriter = null;
  }
  if (_wsPort){
    try{ await _wsPort.close(); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ }       // <- dit ontbrak: poort echt sluiten
    _wsPort = null;
  }
  _wsBuf = '';
  window._webSerialWrite = null;
  window._webSerialPort = null;
}

async function connectWebSerial(){
  // Guard: een automatische tweede scanronde of dubbelklik mag geen tweede
  // open() stapelen op een poort die nog bezig is — dat voedde de cascade.
  if (_wsConnecting){ const e=new Error('Web Serial verbinden is al bezig'); e.__plCancel=true; throw e; }
  _wsConnecting = true;
  try{
  // Altijd eerst een eventuele oude poort netjes sluiten, zodat een
  // herverbinding nooit op een nog-open COM-poort stuit.
  await disconnectWebSerial();
  _wsReadAbort = false;

  log('Web Serial: poort kiezen...', 'info');
  // Poortkiezer. Annuleren (NotFoundError) mag NIET doorvallen naar de
  // Web Bluetooth-kiezer — dat gaf het "lege connect-scherm". Markeer als
  // gebruikersannulering zodat de cascade stopt.
  try{
    // Android Chrome ziet Bluetooth-adapters (SPP/RFCOMM) alleen als je het
    // service-UUID meegeeft. SPP = 00001101-...; hiermee verschijnt de MX+ in
    // de poortkiezer op de telefoon. Op desktop is dit onschadelijk: er staat
    // GEEN filter, dus gewone COM-poorten blijven zichtbaar, en oudere browsers
    // negeren deze optie gewoon.
    _wsPort = await navigator.serial.requestPort({
      allowedBluetoothServiceClassIds: ['00001101-0000-1000-8000-00805f9b34fb']
    });                                                    // Chrome-poortkiezer
  }catch(e){ e.__plCancel = true; throw e; }
  // OBDLink MX+ op Windows: standaard 115200. Bij twijfel is 38400 de bewezen
  // fallback, maar de MX+ COM-poort draait vast op 115200 (fabrikant-default).
  // Openen kan op Windows falen als de COM-poort nog bezet is (vorige sessie /
  // ander programma). Dan is de COM-poort de bedoelde route — NIET doorvallen
  // naar een lege Bluetooth-kiezer; toon een gerichte fout met opnieuw-knop.
  try{
    await _wsPort.open({ baudRate: 115200, bufferSize: 4096 });
  }catch(e){
    // Poort tóch nog open (restant van een eerdere cascade of ander programma):
    // forceer één keer sluiten en probeer opnieuw voordat we opgeven.
    if (/already open/i.test((e && e.message) || '')){
      try{ await _wsPort.close(); }catch(_){ /* stil: opruimen: we zijn al aan het afbreken */ }
      try{
        await _wsPort.open({ baudRate: 115200, bufferSize: 4096 });
      }catch(e2){
        e2.__plTerminal = true;
        e2.message = 'COM-poort kon niet worden geopend.\nSluit andere programma\'s die de poort gebruiken (of trek de adapter kort los) en probeer opnieuw.\n\nDetail: ' + (e2.message || e2);
        throw e2;
      }
    } else {
      e.__plTerminal = true;
      e.message = 'COM-poort kon niet worden geopend.\nSluit andere programma\'s die de poort gebruiken (of trek de adapter kort los) en probeer opnieuw.\n\nDetail: ' + (e.message || e);
      throw e;
    }
  }
  log('Web Serial poort geopend (115200)', 'ok');

  const encoder = new TextEncoder();
  _wsWriter = _wsPort.writable.getWriter();
  _wsBuf=''; _wsReadAbort=false;

  // Dedicated reader-loop: vult _wsBuf byte-voor-byte. Losgekoppeld van de
  // oude btBuffer-polling; _webSerialSend leest synchroon tot de prompt.
  const decoder = new TextDecoder();
  (async () => {
    while (_wsPort && _wsPort.readable && !_wsReadAbort) {
      let reader;
      try { reader = _wsPort.readable.getReader(); _wsReader = reader; }
      catch(e){ break; }
      try {
        while (true){
          const { value, done } = await reader.read();
          if (done) break;
          if (value) _wsBuf += decoder.decode(value, {stream:true});
        }
      } catch(e){ /* onderbroken */ }
      finally { try{ reader.releaseLock(); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ } }
    }
  })();

  // Schrijf-hook (rauw) — het echte protocol loopt via _webSerialSend hieronder.
  window._webSerialWrite = async (str) => { await _wsWriter.write(encoder.encode(str)); };
  window._webSerialPort = _wsPort;

  _wsPort.addEventListener('disconnect', () => {
    log('Web Serial verbroken', 'warn');
    connected = false; setConn(false);
    const vt = document.getElementById('vtag'); if (vt) vt.style.display = 'none';
    // Volledige teardown (incl. port.close) zodat een reconnect schoon start.
    disconnectWebSerial();
  });

  if (demoMode) plDemoStop(); connected = true; demoMode = false;
  log('Web Serial verbonden', 'ok');
  setConn(true);
  await initELM327Serial();   // bewezen ELM327-init voor de COM-poort
  await scanNetworks();
  } finally { _wsConnecting = false; }
}

// ── Kern: stuur één commando en lees TOT de '>'-prompt (OBDLink-spec) ──
// Geen vaste delays; we wachten op wat de adapter zelf als "klaar" signaleert.
// SEARCHING... wordt netjes overgeslagen; timeout voorkomt eeuwig hangen.
async function _webSerialSend(cmd, timeoutMs){
  if(!_wsWriter){ return ''; }
  const TIMEOUT = timeoutMs || 5000;
  _wsBuf = '';                                   // buffer leeg vóór verzenden
  const enc = new TextEncoder();
  try { await _wsWriter.write(enc.encode(cmd + '\r')); }
  catch(e){ btDiag('serial write fout: '+(e.message||e),'err'); return ''; }
  btDiag('TX(serial): '+cmd,'info');

  const start = Date.now();
  // Lees tot de prompt '>' (0x3E) in de buffer staat, of tot timeout.
  while (Date.now() - start < TIMEOUT){
    if (_wsBuf.includes('>')) break;
    await delay(15);
  }
  // Response opschonen: echo, CR/LF, SEARCHING en de prompt eruit.
  let out = _wsBuf
    .replace(/\r/g,'\n')
    .split('\n')
    .map(s=>s.trim())
    .filter(s=>s && s!==cmd && !/^SEARCHING/i.test(s) && s!=='>')
    .join(' ')
    .replace(/>/g,'')
    .trim();
  btDiag('RX(serial): "'+out.slice(0,70)+'"', out?'info':'warn');
  return out;
}

// ── ELM-INIT BUSSLOT ──
// De reinit-reeks (ATZ/ATWS...ATSP0) bestaat uit meerdere losse commando's,
// elk een eigen entry in _btQueue. Zonder een geclaimd slot kan de poll-loop
// tussen die entries door zijn eigen PID-request queuen — en dat commando
// landt dan soms vlak ná ATSP0, middenin de protocoldetectie (SEARCHING...,
// ~10 s foute/rommelige data per keer, op een lange rit soms tientallen
// keren). withBus() (pidlane-data.js) claimt 'elm-init' als eigenaar zodat
// de eigen poging van de poll-loop (withBusOfNiets('poll'), sinds #115) faalt
// en die cyclus overslaat i.p.v. ertussen te kruipen. Fallback op ongated uitvoeren als
// PLBus/withBus (nog) niet geladen is — zelfde defensieve stijl als de
// bestaande PLBus-aanroepen elders in dit bestand.
// ── DE ELM-POORT (hard) ──
// Het busslot hierboven is ADVISEREND: het werkt alleen voor aanroepers die
// eerst PLBus.claim() doen. Drie gaten bleven daardoor open:
//   1. sppReconnectGuard plant de re-init met setTimeout(60) buiten de queue —
//      de poll-loop geeft zijn slot vrij en kan in dat gat één vuile batch op
//      een net gereset ELM zetten (echo aan, spaties aan, geen protocol).
//   2. PLBus.wait() geeft na 8s 0 terug en de aanroeper gaat TOCH door. Houdt
//      een survey/sweep de bus langer vast, dan draait de init ongelokt — het
//      oorspronkelijke gedrag, alleen zeldzamer.
//   3. PLBus.breek() (connectSerial) breekt élke houder open, ook een lopende
//      elm-init.
// Plus de aanroepers die PLBus überhaupt niet raken (03/04 in graph.js, de
// AT-baseline-rollback in btflow.js).
//
// Daarom een tweede, hárde poort die niet om medewerking vraagt: zolang de
// poort dicht staat weigert sendCmd/sendBT ALLES wat niet met een eenmalig
// doorlaatbewijs komt. Alleen de init-reeks zelf heeft dat bewijs (_elmSend).
//
// Waarom een one-shot en geen "init loopt"-boolean: de init doet awaits, en
// tijdens zo'n await draait andere code. Een periode-vlag zou die code óók
// doorlaten. Het bewijs wordt daarom synchroon gezet vlak vóór de aanroep en
// synchroon gewist bij binnenkomst — daar zit geen await tussen, dus er kan
// niets tussen glippen.
//
// Vervaltijd: een init die vastloopt mag de bus niet permanent dichtgooien.
// Na ELM_POORT_MAX_MS gaat de poort vanzelf open, met een melding in het log.
const ELM_POORT_MAX_MS = 15000;
let _elmPoortTot = 0;    // 0 = open; anders het tijdstip waarop hij vanzelf opengaat
let _elmPas      = false; // eenmalig doorlaatbewijs voor de init-reeks zelf
// Hoeveel commando's de poort sinds het laden weigerde (#388). Een geweigerd
// commando komt terug als '' — dezelfde lege string als een uitgebleven
// antwoord. De poll-lus kan die twee alleen uit elkaar houden door deze teller
// vóór en na een verzoek te lezen: verschilt hij, dan ging het verzoek nooit de
// bus op en zegt het lege antwoord niets over de auto.
let _elmWeigeringen = 0;
// Waaróm de poort dicht stond toen hij weigerde (#509): op 14-10 waren het er
// 27, en de vraag "opstarten of herverbinden na Maps?" was niet te beantwoorden.
// Per weigering de reden van de sluiting en of de app net uit de achtergrond kwam.
let _elmPoortReden = '';
const _elmWeigerLog = [];
const ELM_WEIGER_LOG_MAX = 40;
function _elmWeiger(cmd){
  _elmWeigeringen++;
  let acht = null;
  try{
    const A = window.PLAchtergrond;
    if(A){
      const lp = typeof A.laatste === 'function' ? A.laatste() : null;
      acht = (typeof A.weg === 'function' && A.weg()) ? 0 : (lp && lp.tot ? Math.round((Date.now() - lp.tot) / 1000) : null);
    }
  }catch(e){ console.warn('PLAchtergrond niet leesbaar bij een weigering (#509)', e); }
  _elmWeigerLog.push({ t: Date.now(), cmd: String(cmd || '').slice(0, 12), reden: _elmPoortReden, achtergrondSindsS: acht });
  if(_elmWeigerLog.length > ELM_WEIGER_LOG_MAX) _elmWeigerLog.shift();
}

function _elmPoortDicht(reden){
  _elmPoortReden = String(reden || '');
  _elmPoortTot = Date.now() + ELM_POORT_MAX_MS;
  btDiag('ELM-poort dicht ('+reden+') — overig busverkeer wordt geweigerd','warn');
}
function _elmPoortOpen(reden){
  if(!_elmPoortTot) return;
  _elmPoortTot = 0;
  btDiag('ELM-poort open ('+reden+')','ok');
}
function _elmPoortDicht_(){    // interne lezer: regelt ook het vanzelf opengaan
  if(!_elmPoortTot) return false;
  if(Date.now() >= _elmPoortTot){
    _elmPoortTot = 0;
    btDiag('ELM-poort stond langer dan '+(ELM_POORT_MAX_MS/1000)+'s dicht — vervallen, verkeer weer toegestaan','warn');
    return false;
  }
  return true;
}

// Poortstatus naar buiten voor de testrun. Broncode-inspectie op window.sendCmd
// werkt hier niet: pidlane-remote.js wrapt sendCmd, dus je leest de wrapper.
window.PLElm = {
  poortDicht: function(){ try{ return _elmPoortDicht_(); }catch(e){ return null; } },
  weigeringen: function(){ return _elmWeigeringen; },
  weigerLog: function(){ return _elmWeigerLog.slice(); },
  heeftPoort: true
};

// Zenden mét doorlaatbewijs. Alleen de init-reeks gebruikt dit.
function _elmSend(cmd, timeoutMs){ _elmPas = true; return sendCmd(cmd, timeoutMs); }

async function _metElmBus(fn){
  _elmPoortDicht('elm-init');
  try{
    // Het busslot blijft staan: het houdt nette aanroepers netjes buiten, wat
    // beter is dan ze te laten afketsen op de poort. De poort is het vangnet
    // voor iedereen die zich er niets van aantrekt.
    if(typeof withBus==='function') return await withBus('elm-init', fn, 8000); // 8s: ruimer dan de default 4s, een lopende poll mag uitlopen tot zijn eigen timeout
    return await fn();
  } finally {
    _elmPoortOpen('elm-init klaar');
  }
}

// ── Bewezen ELM327-init voor Web Serial (ATZ-patroon) ──
// Op een COM-poort mag ATZ (volledige reset) — anders dan bij Android-SPP waar
// ATZ de BT-module sloopt. Volgorde volgt python-OBD/ELMduino/ScanDoc.
async function initELM327Serial(){
  await _metElmBus(async()=>{
    btDiag('ELM327 init (serial)...','proto');
    await _webSerialSend('ATZ', 3000);   // volledige reset
    await delay(1000);
    await _webSerialSend('ATE0', 2000);  // echo uit
    await _webSerialSend('ATL0', 2000);  // linefeeds uit
    await _webSerialSend('ATS0', 2000);  // spaties uit
    await _webSerialSend('ATH0', 2000);  // headers uit (standaard OBD)
    await _webSerialSend('ATSP0', 2000); // protocol auto
    const v = await _webSerialSend('ATRV', 2000); // accuspanning als levensteken
    log('ELM327 serial klaar'+(v?(' — accu: '+v):''),'ok');
  });
}

// ════════════════════════════════════════════════════════════════════
//  MODUS 3 — Web Bluetooth (browser-fallback)
//  Gooit een error bij mislukken — de cascade vangt 'm op.
// ════════════════════════════════════════════════════════════════════
/* DE VERBINDING ECHT SLUITEN (29-12-2026). Verbreken wiste alleen onze eigen
   verwijzing; de browser hield de adapter vast en de oude luisteraar bleef
   hangen. De volgende verbinding kreeg dezelfde kenmerkobjecten terug, met
   twee luisteraars: elke byte dubbel, protocol "A6A6" en spooksensoren.
   Eerst de luisteraars eraf, dan pas dicht: anders zet het afscheid van de
   oude verbinding de nieuwe op "verbroken". */
let _webBt = null;
function webBtDicht(){
  const w = _webBt;
  _webBt = null; window._webBtWrite = null;
  if (!w) return;
  if (w.notify) w.notify.removeEventListener('characteristicvaluechanged', w.opData);
  w.device.removeEventListener('gattserverdisconnected', w.opWeg);
  try { w.device.gatt.disconnect(); }
  catch(e){ btDiag('Web Bluetooth sluiten mislukt (kan al weg zijn): '+(e.message||e),'warn'); }
}

async function connectWebBluetooth(){
  webBtDicht();   // ook na een zwijgende adapter: daar ging geen Verbreken aan vooraf
  log('Web Bluetooth zoeken...', 'info');
  // Eerst gefilterd (nette lijst). OBDLink MX+ heet vaak "OBDLink MX+ 9xxxx"
  // → namePrefix 'OBDLink'/'OBDL' toegevoegd. Vindt de scan niets, dan een
  // tweede poging met acceptAllDevices zodat élke adapter kiesbaar is.
  const OPT_SVC = BLE_CHANNELS.map(c => c[0]);   // wat hier niet staat, verbergt de browser
  let device;
  try {
    device = await navigator.bluetooth.requestDevice({
      filters: [
        { services: [BLE_SERVICE] },
        { namePrefix: 'OBDLink' }, { namePrefix: 'OBDL' },
        { namePrefix: 'OBDII' }, { namePrefix: 'OBD2' }, { namePrefix: 'ELM327' },
        { namePrefix: 'Vgate' }, { namePrefix: 'IOS-Vlink' }, { namePrefix: 'MX+' }, { namePrefix: 'iCar' }
      ],
      optionalServices: OPT_SVC
    });
  } catch(e) {
    if (e && e.name === 'NotFoundError') {
      log('Geen match op filter — toon alle Bluetooth-apparaten...', 'info');
      device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: OPT_SVC
      });
    } else { throw e; }
  }
  log('Apparaat: ' + device.name, 'ok');

  const w = _webBt = {
    device, notify: null,
    opData: e => { btBuffer += new TextDecoder().decode(e.target.value); },
    opWeg: () => {
      connected = false; setConn(false);
      const vt = document.getElementById('vtag'); if (vt) vt.style.display = 'none';
      log('Web BT verbroken', 'warn');
      // Vanzelf terugkomen kan hier niet: zeg het, anders staan de tegels stil.
      try{ showToast('Verbinding met de adapter viel weg. Tik op Verbinden om verder te gaan.', 6000); }
      catch(e){ btDiag('Melding verbinding weg niet getoond: '+(e.message||e),'warn'); }
    }
  };
  const server = await device.gatt.connect();
  let writeChar = null, notifyChar = null;
  let services = [];
  try { services = await server.getPrimaryServices(); }
  catch(e){
    // Zo zegt de browser dat er geen dienst van onze lijst op zit. Hetzelfde
    // foutnummer als "niets gekozen", dus hier al vertalen.
    if (!e || e.name !== 'NotFoundError') throw e;
    btDiag('Web BT: geen bekende dienst op deze adapter ('+(e.message||e)+')','warn');
    throw new Error('PidLane kent het Bluetooth-kanaal van deze adapter niet: ' + (device.name || 'zonder naam') + '.');
  }
  // Eerst een bekend kanaal, op volledig nummer: een adapter kan meer diensten
  // hebben, en schrijven op de ene en luisteren op de andere levert niets op.
  const perDienst = new Map();
  for (const svc of services) perDienst.set(svc.uuid, await svc.getCharacteristics());
  for (const [svc, lees, schrijf] of PLBasis.kanalen(BLE_CHANNELS, device.name)){
    const chars = perDienst.get(svc) || [];
    const n = chars.find(c => c.uuid === lees), w2 = chars.find(c => c.uuid === schrijf);
    if (n && w2){ notifyChar = n; writeChar = w2; btDiag('Web BT kanaal: ' + (svc === BLE_SERVICE2 ? 'e7810a71' : svc.slice(4,8)), 'proto'); break; }
  }
  // Anders wat erop lijkt, met in het log wat de adapter wél aanbiedt.
  if (!writeChar) for (const chars of perDienst.values()){
    for (const ch of chars){
      if (!writeChar  && (ch.properties.write || ch.properties.writeWithoutResponse)) writeChar  = ch;
      if (!notifyChar && (ch.properties.notify || ch.properties.indicate))           notifyChar = ch;
    }
    btDiag('Web BT kenmerken: ' + chars.map(c => c.uuid.slice(4,8)).join(', '), 'info');
    if (writeChar && notifyChar) break;
  }
  if (!writeChar) throw new Error('Geen write-karakteristiek gevonden.');

  if (notifyChar){
    await notifyChar.startNotifications();
    w.notify = notifyChar;
    notifyChar.addEventListener('characteristicvaluechanged', w.opData);
  }
  device.addEventListener('gattserverdisconnected', w.opWeg);

  window._webBtWrite = writeChar; window._webBtNaam = device.name || '';
  if (demoMode) plDemoStop(); connected = true; demoMode = false;
  log('Web BT verbonden: ' + device.name, 'ok');
  setConn(true);
  await initELM327();
  await scanNetworks();
}

// ════════════════════════════════════════
// STUREN & ONTVANGEN
// SPP: write({address,value}) + read({address}) polling elke 50ms
// readUntil gaf lege responses — read() polling is de enige werkende methode
// Promise.race timeouts annuleren readUntil NIET → hangende reads aten responses op
// BLE/WebBT: accumulator patroon met veilige null-checks
// ════════════════════════════════════════
// Globale BT mutex — één commando tegelijk op de socket.
// Parallelle sendBT calls stelen anders elkaars response-chunks.
let _btQueue=Promise.resolve();

async function sendBT(cmd, timeoutMs){
  // Vangnet voor de vier directe sendBT-aanroepen (ATI/ATZ/0100 bij de
  // BLE-kandidaatcontrole). Die lopen buiten sendCmd om en zouden de poort
  // anders passeren. sendCmd heeft het bewijs hierboven al gewist, dus deze
  // check ziet alleen nog écht ongelokt verkeer.
  const _pas = _elmPas; _elmPas = false;
  if(!_pas && _elmPoortDicht_()){
    _elmWeiger(cmd);
    btDiag(`sendBT "${cmd}" geweigerd: ELM-herinitialisatie bezig`,'warn');
    return '';
  }
  const run=_btQueue.then(()=>_sendBTRaw(cmd,timeoutMs));
  _btQueue=run.catch(()=>{}); // ketting nooit laten breken
  return run;
}

/* ── DE BUS VRIJGEVEN BIJ VERBREKEN (29-09-2026) ──────────────────────
   ATPC = Protocol Close. Op een K-lijn (ISO 9141, KWP2000) houdt de ELM de
   sessie met de ECU zelf open met keep-alives; ATPC stopt die, zodat de ECU
   niet op een tester blijft wachten die er niet meer is. Op CAN houdt een
   tester de bus niet vast en is het vooral netjes. Het volgende commando na
   een herverbinding opent het protocol vanzelf weer.

   WAAROM NIET ATZ OF ATLP. ATZ reset op OBDLink ook de Bluetooth-module (zie
   de init hieronder); ATLP (slaapstand) doen klonen elk op hun eigen manier.
   ATPC is een gewoon ELM-commando dat een kloon hoogstens met "?" beantwoordt.

   Nooit blijven hangen: hoogstens PL_ATPC_MS, ook als er nog een groepsverzoek
   voor in de rij staat. Wat de ECU er werkelijk van merkt is een vraag voor
   een rit (CAMPAGNE), niet voor een browserproef. */
const PL_ATPC_MS=1500;
async function plBusVrijgeven(){
  let r=null;
  try{
    r=await Promise.race([sendBT('ATPC', PL_ATPC_MS), new Promise(res=>setTimeout(()=>res(null), PL_ATPC_MS+500))]);
  }catch(e){ console.warn('ATPC bij verbreken mislukt:', e); return false; }
  const ok=/OK/i.test(String(r||''));
  btDiag(`ATPC (bus vrijgeven) → ${r==null?'geen antwoord binnen '+PL_ATPC_MS+' ms':'"'+String(r).trim().slice(0,30)+'"'}`, ok?'ok':'warn');
  return ok;
}
window.plBusVrijgeven=plBusVrijgeven;

async function _sendBTRaw(cmd, timeoutMs){
  let res=await _sendBTOnce(cmd,timeoutMs);
  // STOPPED = ons commando onderbrak een lopende protocol search.
  // Even wachten en één keer opnieuw — de search is dan afgebroken.
  if(res==='STOPPED'){
    btDiag(`"${cmd}" → STOPPED (search onderbroken) — retry`,'warn');
    await delay(300);
    res=await _sendBTOnce(cmd,timeoutMs);
  }
  return res;
}

/* ── SPP: ANTWOORDEN PER EVENT IN PLAATS VAN POLLEN (#302, 28-09-2026) ──
   WAAROM. De SPP-plugin heeft een eigen leesdraad die alles wat binnenkomt in
   een buffer zet. Wij haalden die buffer op met delay(50) + read() tot er een
   '>' in stond. Elk commando kostte daardoor minstens 50 ms, ook als het
   antwoord er na 20 ms al was, plus gemiddeld 25 ms wachten op de volgende
   poll. De plugin kan het ook zelf zeggen: startNotifications({delimiter:'>'})
   laat de leesdraad elk compleet antwoord als 'onRead'-event afleveren, zodra
   de '>' binnen is.

   WAT ER ANDERS KAN GAAN, EN WAT ER DAN GEBEURT
   - De events staan per socket aan, niet per app. Na elke spp.connect (ook de
     stille herverbinding in sppReconnectGuard) moeten ze opnieuw aan: daarom
     het teken `_sppTeken()` met de generatie en een socketteller.
   - Events en read() delen één buffer. In eventstand leest read() daarom
     alleen nog wat er NIET met een '>' eindigt: de opruimread vóór het
     schrijven (sinds 01-10-2026 alleen na een onnette ronde, zie
     _sppAltijdFlush), en een half antwoord als de tijd om is. Dat laatste is ook hoe
     SEARCHING... nog steeds de deadline oprekt tot 13 s.
   - Een antwoord dat binnenkomt terwijl er niets gevraagd is (te laat, na
     een time-out aan onze kant) wordt weggegooid en gelogd, niet aan het
     volgende commando geplakt.
   - Drie time-outs op rij in eventstand: terug naar pollen voor deze socket,
     met de reden in het BT-log. Weigert de plugin startNotifications: idem.
   - localStorage 'pl_spp_poll' = '1' dwingt pollen af, zonder deploy. */
const SPP_EV_MISSERS=3;
const _sppEv={ aan:false, teken:null, uitVoor:null, handle:null, wacht:null, missers:0, reden:'', vuil:false, vragen:0, flushes:0, flushVond:0, openstaand:false, vreemd:0 };
function _sppTeken(address){ return (window._btGen||0)+':'+(window._sppSocketNr||0)+':'+address; }
function _sppNieuweSocket(){ window._sppSocketNr=(window._sppSocketNr||0)+1; _sppEv.aan=false; }
function plSppModus(){
  return { modus:(_sppEv.aan && window._sppConn && _sppEv.teken===_sppTeken(window._sppConn.address)) ? 'event' : 'poll',
           reden:_sppEv.reden, missers:_sppEv.missers,
           // De opruimread (01-10-2026): hoeveel commando's er per event gingen,
           // hoe vaak er vooraf geruimd werd, en hoe vaak dat iets opleverde.
           vragen:_sppEv.vragen, flushes:_sppEv.flushes, flushVond:_sppEv.flushVond, vreemd:_sppEv.vreemd, altijdFlush:_sppAltijdFlush() };
}
window.plSppModus=plSppModus;

/* ── VRAAG EN ANTWOORD BLIJVEN BIJ ELKAAR (22-12-2026) ──────────────────
   Een goedkope kloon (naam "OBDII") was na een time-out nog bezig met de vorige
   vraag. De app stuurde door, en daarna hoorde elk antwoord bij de vraag ervóór:
   410C op 010D, "OK" op 010C. Dat bleef zo, tientallen seconden lang. Twee lagen:
     1. na een time-out eerst op de openstaande prompt wachten (SPP_NAIJL_MS):
        wat je stuurt terwijl hij bezig is, slikt een kloon in en breekt een
        echte ELM af met STOPPED;
     2. een antwoord dat aantoonbaar bij een andere vraag hoort weggooien en
        doorwachten op het eigen antwoord.
   Zie PIDLANE-ARCHIEF.md, 22-12-2026. */
const SPP_NAIJL_MS=2000, SPP_VREEMD_MAX=8;
// Puur. Alleen true als het zeker niet bij `cmd` hoort; bij twijfel false.
// Een kloon kent vaak een deel van de AT-commando's niet en zegt dan '?'. In
// het logboek stond alleen "ATCRA728 klaar: 31ms, 2 tekens": niet te zien dat
// het filter er nooit stond. Zo'n regel blijft ook bij het afkappen bewaard.
function plAtGeweigerd(cmd, ruw){
  return /^AT/i.test(cmd) && /^\s*\?/.test(String(ruw||'').replace(/>/g,'')) ? ' — geweigerd (?)' : '';
}
function plAndermansAntwoord(cmd, ruw){
  const c=String(cmd||'').toUpperCase().replace(/\s+/g,'');
  const regels=String(ruw||'').toUpperCase().replace(/>/g,'').split(/[\r\n]+/).map(r=>r.replace(/\s+/g,'')).filter(Boolean);
  if(!regels.length || regels.includes(c)) return false;
  if(c.startsWith('AT')){
    if(/^AT(MA|MR|MT|MP|BD|RD)/.test(c)) return false;   // die geven zelf busdata
    return regels.every(r=>r==='NODATA' || /^(41|61|62|5902)[0-9A-F]{4,}$/.test(r));
  }
  if(!/^[0-9A-F]+$/.test(c)) return false;
  if(regels.every(r=>r==='OK')) return true;
  const modus=c.slice(0,2);
  if(!['01','21','22'].includes(modus)) return false;
  const eigen={'01':'41','21':'61','22':'62'}[modus], breed=modus==='22'?4:2, pids=[];
  for(let i=2;i+breed<=c.length;i+=breed) pids.push(c.slice(i,i+breed));
  let gezien=0;
  for(const r of regels){
    const m=r.match(/^(?:[0-9A-F]{3}0:|0:)?(41|61|62)([0-9A-F]{2,})/);
    if(!m) continue;
    gezien++;
    if(m[1]===eigen && pids.includes(m[2].slice(0,breed))) return false;
  }
  return gezien>0;
}
window.plAndermansAntwoord=plAndermansAntwoord;

// Wacht op de prompt die een vorige vraag nog schuldig is. Hoogstens één keer
// per time-out, dus een dode adapter kost dit niet bij elk commando opnieuw.
async function _sppNaijl(){
  _sppEv.openstaand=false;
  const t0=Date.now();
  let t=null;
  const v=await Promise.race([new Promise(r=>{ _sppEv.wacht=r; }), new Promise(r=>{ t=setTimeout(()=>r(null), SPP_NAIJL_MS); })]);
  clearTimeout(t);
  _sppEv.wacht=null;
  if(v===null){ btDiag(`Geen prompt meer na een time-out (${SPP_NAIJL_MS} ms gewacht)`,'warn'); return; }
  _sppEv.missers=0;   // hij leeft, hij was alleen nog bezig
  btDiag(`Laat antwoord op de vorige vraag afgewacht (${Date.now()-t0} ms): "${v.replace(/[\r\n]+/g,' ').slice(0,40)}"`,'info');
}

function _sppOntvang(r){
  const v=(r&&r.value!=null)?String(r.value):'';
  const w=_sppEv.wacht;
  if(!w){
    _sppEv.vuil=true;   // zo'n ronde is niet netjes geëindigd; volgende keer ruimen
    _sppEv.openstaand=false;   // de prompt die nog kwam, is er nu
    if(v.trim()) btDiag(`RX zonder vraag weggegooid (te laat antwoord): "${v.replace(/[\r\n]+/g,' ').slice(0,40)}"`,'warn');
    return;
  }
  _sppEv.wacht=null;
  w(v);
}

async function _sppEventsUit(spp, reden){
  const teken=_sppEv.teken;
  _sppEv.aan=false; _sppEv.wacht=null;
  if(reden){ _sppEv.uitVoor=teken; _sppEv.reden=reden; btDiag(`SPP: terug naar read()-polling — ${reden}`,'warn'); }
  const h=_sppEv.handle; _sppEv.handle=null;
  try{ if(h) await h.remove(); }catch(e){ console.warn('SPP: onRead-luisteraar niet verwijderd', e); }
  try{ if(teken && spp) await spp.stopNotifications({ address:String(teken).split(':').slice(2).join(':') }); }
  catch(e){ console.warn('SPP: stopNotifications mislukt — de socket is waarschijnlijk al weg', e); }
}

// Staan de events aan voor déze socket? Zo niet, één poging per socket.
async function _sppEventsKlaar(spp, address){
  const teken=_sppTeken(address);
  if(_sppEv.aan && _sppEv.teken===teken) return true;
  if(_sppEv.uitVoor===teken) return false;
  try{ if(localStorage.getItem('pl_spp_poll')==='1'){ _sppEv.uitVoor=teken; _sppEv.reden='pl_spp_poll staat aan'; return false; } }
  catch(e){ console.warn('SPP: pl_spp_poll niet leesbaar — events worden geprobeerd', e); }
  if(typeof spp.startNotifications!=='function' || typeof spp.addListener!=='function'){
    _sppEv.uitVoor=teken; _sppEv.reden='de plugin kent geen startNotifications'; return false;
  }
  if(_sppEv.handle || _sppEv.teken) await _sppEventsUit(spp);
  try{
    _sppEv.handle=await spp.addListener('onRead', _sppOntvang);
    await spp.startNotifications({ address, delimiter:'>' });
    // Wat er nog half in de buffer stond, hoort bij niets meer.
    try{ await spp.read({address}); }catch(e){ console.warn('SPP: opruimread na startNotifications mislukt', e); }
    _sppEv.aan=true; _sppEv.teken=teken; _sppEv.missers=0; _sppEv.openstaand=false; _sppEv.reden='';
    btDiag('SPP: antwoorden komen nu per event binnen, niet meer per 50 ms-poll','ok');
    return true;
  }catch(e){
    _sppEv.teken=teken;
    await _sppEventsUit(spp, 'startNotifications geweigerd: '+((e&&e.message)||e));
    return false;
  }
}

/* ── DE OPRUIMREAD ALLEEN NOG ALS ER IETS TE RUIMEN KAN ZIJN (01-10-2026) ──
   Vóór elk commando stond hier een read() die een half antwoord uit de vorige
   ronde weghaalde. In eventstand kan daar alleen iets liggen als de vorige
   ronde niet netjes eindigde: een time-out (de rest kan na onze read nog
   binnenkomen), een mislukte write, of een antwoord waar niemand op wachtte.
   Een compleet antwoord haalt de plugin zelf al weg; dat wordt het event.

   Die read is een rondgang over de Capacitor-brug, en die loopt terug via de
   JS-draad: hoe drukker die is, hoe duurder. Op 01-10-2026 (CX-5, 32
   sensoren) zat er tussen twee verzoeken 70–100 ms terwijl de adapter in
   27–34 ms antwoordde, en in ~900 verzoeken vond de flush nooit iets: geen
   enkele "RX flush"-regel. Hij kostte dus elke keer, en ving niets.

   Daarom staat `_sppEv.vuil` aan na zo'n onnette afloop, en alleen dan wordt
   er geruimd. Een nieuwe socket ruimt zelf al (opruimread in
   _sppEventsKlaar). localStorage 'pl_spp_flush' = '1' zet de oude
   elke-keer-flush terug, zonder deploy — om het verschil te meten. */
function _sppAltijdFlush(){
  try{ return localStorage.getItem('pl_spp_flush')==='1'; }
  catch(e){ console.warn('SPP: pl_spp_flush niet leesbaar — alleen flushen na een onnette ronde', e); return false; }
}

async function _sppVraagEvent(spp, address, cmd, str, TIMEOUT, myGen){
  // Half antwoord uit een vorige ronde (zonder '>') weghalen — alleen als die
  // ronde niet netjes eindigde, of als de oude stand afgedwongen is.
  _sppEv.vragen++;
  if(_sppEv.openstaand){
    await _sppNaijl();
    if((window._btGen||0)!==myGen){ btDiag(`"${cmd}" afgebroken: nieuwe verbindsessie gestart`,'warn'); return ''; }
  }
  if(_sppEv.vuil || _sppAltijdFlush()){
    _sppEv.vuil=false; _sppEv.flushes++;
    try{
      const stale=await spp.read({address});
      const s=(stale?.value!=null)?String(stale.value):'';
      if(s) _sppEv.flushVond++;
      if(s) btDiag(`RX flush: "${s.slice(0,40)}"`,'warn');
    }catch(e){ btDiag(`flush read() fout: ${e.message}`,'warn'); }
  }
  btDiag(`TX: ${cmd}`,'info');
  const start=Date.now();
  const luister=()=>new Promise(r=>{ _sppEv.wacht=r; });
  let antwoord=luister(), vreemd=0;
  try{ await spp.write({address, value:str}); }
  catch(we){
    _sppEv.wacht=null; _sppEv.vuil=true;
    btDiag(`write() fout na ${Date.now()-start}ms: ${we.message}`,'err');
    await sppReconnectGuard(spp,address,cmd,true);
    return '';
  }
  let buf='', deadline=start+TIMEOUT, searchExtended=false, v=null;
  for(;;){
    let t=null;
    v=await Promise.race([antwoord, new Promise(r=>{ t=setTimeout(()=>r(null), Math.max(0,deadline-Date.now())); })]);
    clearTimeout(t);
    if(v!==null){
      if(vreemd>=SPP_VREEMD_MAX || !plAndermansAntwoord(cmd,buf+v)) break;
      vreemd++; _sppEv.vreemd++;
      btDiag(`Antwoord op een andere vraag weggegooid bij "${cmd}": "${v.replace(/[\r\n]+/g,' ').slice(0,40)}"`,'warn');
      buf=''; antwoord=luister();
      continue;
    }
    if((window._btGen||0)!==myGen){ _sppEv.wacht=null; btDiag(`"${cmd}" afgebroken: nieuwe verbindsessie gestart`,'warn'); return ''; }
    // Tijd om zonder '>'. Wat er half binnen is, staat nog in de plugin.
    try{
      const r=await spp.read({address});
      const c=(r?.value!=null)?String(r.value):'';
      if(c){ buf+=c; btDiag(`RX zonder prompt: "${c.slice(0,60)}"`,'info'); }
    }catch(re){ btDiag(`read() fout na time-out: ${re.message}`,'err'); }
    if(!searchExtended && buf.includes('SEARCHING')){ searchExtended=true; deadline=start+13000; continue; }
    break;
  }
  _sppEv.wacht=null;
  if(v===null){
    _sppEv.vuil=true;   // de rest van dit antwoord kan nog onderweg zijn
    _sppEv.openstaand=true;
    _sppEv.missers++;
    if(_sppEv.missers>=SPP_EV_MISSERS) await _sppEventsUit(spp, `${_sppEv.missers} time-outs op rij in eventstand`);
  } else _sppEv.missers=0;
  const ruw=buf+(v||'');
  btDiag(`${cmd} klaar: ${Date.now()-start}ms, ${ruw.length} tekens, event${plAtGeweigerd(cmd,ruw)}`,'info');
  if(!ruw) await sppReconnectGuard(spp,address,cmd);
  let out=ruw.replace(/>/g,'').trim();
  if(out.toUpperCase().startsWith(cmd.toUpperCase())) out=out.slice(cmd.length).trim();
  return out;
}

/* Wachten op '>' bij BLE en Web Bluetooth: dezelfde regels als bij SPP
   (29-12-2026). Hier stond vast 4 s, wat de aanroeper ook vroeg. Een K-lijn-
   auto zoekt langer; het volgende commando brak dat zoeken af (STOPPED) en
   de app vond geen protocol. */
async function _bleAntwoord(cmd, timeoutMs, myGen, soort){
  const start=Date.now();
  let eind=start+timeoutMs;
  while(Date.now()<eind){
    await delay(50);
    // Zonder deze regel leest een commando uit de vórige sessie hier de
    // buffer van de nieuwe leeg, en is dat antwoord spoorloos.
    if((window._btGen||0)!==myGen){
      btDiag(`"${cmd}" afgebroken: nieuwe verbindsessie gestart (${soort})`,'warn');
      return '';
    }
    if(btBuffer.includes('>')) break;
    if(btBuffer.includes('SEARCHING')) eind=Math.max(eind, start+13000);
  }
  const raw=btBuffer;
  btBuffer='';
  PLBasis._klaarT=Date.now();
  return raw.replace(/>/g,'').trim();
}

async function _sendBTOnce(cmd, timeoutMs){
  if(!window._sppConn&&!window._bleConn&&!window._webBtWrite&&!window._webSerialWrite){
    btDiag(`sendBT "${cmd}" geblokkeerd: GEEN actieve verbinding (spp=${!!window._sppConn} ble=${!!window._bleConn} web=${!!window._webBtWrite} serial=${!!window._webSerialWrite})`,'err');
    return '';
  }
  if(!cmd) return '';
  const myGen=window._btGen||0;
  const str=cmd+'\r';
  const TIMEOUT=timeoutMs||6000;

  // Web Serial (desktop): gebruik de bewezen prompt-gebaseerde transportlaag.
  // 0100 (protocoldetectie) krijgt automatisch meer tijd voor SEARCHING...
  if(window._webSerialWrite){
    const isSearch = /^01/.test(cmd);
    const _r = await _webSerialSend(cmd, isSearch ? Math.max(TIMEOUT, 10000) : TIMEOUT);
    // Antwoord van een commando uit de vorige sessie niet doorgeven: het hoort
    // bij een andere adapterstaat. Zelfde regel als in de andere drie takken.
    if((window._btGen||0)!==myGen){
      btDiag(`"${cmd}" verworpen: nieuwe verbindsessie gestart (serial)`,'warn');
      return '';
    }
    return _r;
  }

  try{
    if(window._sppConn){
      const {spp,address}=window._sppConn;
      if(await _sppEventsKlaar(spp,address)) return await _sppVraagEvent(spp,address,cmd,str,TIMEOUT,myGen);

      // Oude data wegspoelen zodat vorige (late) responses niet meegelezen worden
      try{
        const stale=await spp.read({address});
        const staleStr=(stale?.value!=null)?String(stale.value):((stale?.data!=null)?String(stale.data):'');
        if(staleStr) btDiag(`RX flush: "${staleStr.slice(0,40)}"`,'warn');
      }catch(e){ btDiag(`flush read() fout: ${e.message}`,'warn'); }

      btDiag(`TX: ${cmd}`,'info');
      const start=Date.now();
      try{
        await spp.write({address, value:str});
      }catch(we){
        btDiag(`write() fout na ${Date.now()-start}ms: ${we.message}`,'err');
        await sppReconnectGuard(spp,address,cmd,true);
        return '';
      }

      // Polling: elke 50ms read() tot '>' prompt of timeout
      // ⚠ KRITIEK: read() geeft {value:"..."} terug, NIET {data:"..."}!
      // Dit was maandenlang de oorzaak van "lege" responses.
      let buf='';
      let pollCount=0;
      let deadline=start+TIMEOUT;
      let searchExtended=false;
      while(Date.now()<deadline){
        await delay(50);
        pollCount++;
        // Verouderd commando uit vorige sessie? Direct stoppen — en vooral
        // NIET de reconnect-guard draaien (die zou de nieuwe socket slopen)
        if((window._btGen||0)!==myGen){
          btDiag(`"${cmd}" afgebroken: nieuwe verbindsessie gestart`,'warn');
          return '';
        }
        try{
          const r=await spp.read({address});
          if(pollCount===1) btDiag(`read() #1 → ${JSON.stringify(r).slice(0,80)}`,'info');
          const chunk=(r?.value!=null)?String(r.value):((r?.data!=null)?String(r.data):'');
          if(chunk.length>0){
            buf+=chunk;
            btDiag(`RX chunk: "${chunk.slice(0,60)}"`,'info');
            // Protocol search bezig? NIET onderbreken — volgende commando
            // zou STOPPED veroorzaken. Deadline verlengen tot search klaar is.
            if(!searchExtended&&buf.includes('SEARCHING')){
              searchExtended=true;
              deadline=start+13000;
            }
          }
        }catch(re){
          btDiag(`read() fout (poll #${pollCount}): ${re.message}`,'err');
          break;
        }
        if(buf.includes('>')) break;
      }

      btDiag(`${cmd} klaar: ${Date.now()-start}ms, ${buf.length} tekens, ${pollCount} polls${plAtGeweigerd(cmd,buf)}`,'info');

      // Reconnect-guard: lege buffer kan stille socket-dood betekenen
      if(!buf){
        await sppReconnectGuard(spp,address,cmd);
      }

      // Echo van eigen commando strippen (adapter echoot tot ATE0 actief is)
      let out=buf.replace(/>/g,'').trim();
      if(out.toUpperCase().startsWith(cmd.toUpperCase())) out=out.slice(cmd.length).trim();
      return out;

    } else if(window._bleConn){
      await PLBasis.pauze();
      if(!window._bleConn) return '';          // weggevallen tijdens de pauze
      btBuffer='';
      const data=new TextEncoder().encode(str);
      const {ble,id,svc,write}=window._bleConn;
      await ble.write(id,svc,write,new DataView(data.buffer));
      return await _bleAntwoord(cmd, TIMEOUT, myGen, 'BLE');

    } else if(window._webBtWrite){
      await PLBasis.pauze();
      if(!window._webBtWrite) return '';
      btBuffer='';
      const data=new TextEncoder().encode(str);
      const ch=window._webBtWrite;
      // Niet elke browser heeft de nieuwere schrijffunctie; zonder deze
      // controle stond er "verbonden" terwijl er geen byte de lucht in ging.
      if(ch.properties?.writeWithoutResponse && typeof ch.writeValueWithoutResponse==='function') await ch.writeValueWithoutResponse(data);
      else await ch.writeValue(data);
      return await _bleAntwoord(cmd, TIMEOUT, myGen, 'Web BT');
    }

  }catch(e){
    log('BT fout: '+e.message,'err');
    btDiag('BT fout: '+e.message,'err');
    return '';
  }
  return '';
}

// Reconnect-guard: na lege response checken of de SPP socket nog leeft.
// Max 1 herverbindpoging per 10 sec om loops te voorkomen.
//
// ÉÉN HERVERBINDER TEGELIJK (08-10-2026). Na een stekker eruit en erin liepen
// er twee: deze guard (socket opnieuw open, en 60 ms later initELM327 met
// ATWS) en connectSerial() vanuit zes lege antwoorden of de terugkeer naar
// de app (doSPPConnect: oude socket dicht, init, protocoldetectie met 0100).
// De warme reset van de guard kwam midden in die 0100, de detectie gaf niets,
// en de app vroeg om een protocol. Op de Aygo werd dat ISO 9141-2 op een
// CAN-auto, tot de pair-knop één schone verbinding deed. Nu wijkt de guard:
//   • zolang een volledige verbinding loopt of gepland staat (_reconnBusy,
//     of minder dan VERBIND_EIGENAAR_MS sinds connectSerial begon);
//   • en zodra er tijdens zijn eigen herverbinding een nieuwe verbinding
//     begint (_btGen verandert): dan geen connect en geen re-init meer.
const VERBIND_EIGENAAR_MS = 30000;
function _verbindingHeeftEigenaar(nu){
  return !!window._reconnBusy || (!!window._plVerbindSinds && nu - window._plVerbindSinds < VERBIND_EIGENAAR_MS);
}
async function sppReconnectGuard(spp,address,cmd,force){
  try{
    // Zelfde reden als in trackBtQuality: een lege buffer op een adres dat
    // niet bestaat is een meetresultaat, geen kapotte socket. Een write()-fout
    // (force) is dat wél, en die blijft dus ook tijdens een scan doorgaan.
    if(window._plScanActief && !force) return;
    const now=Date.now();
    if(window._lastSppReconnect&&now-window._lastSppReconnect<10000) return;
    if(_verbindingHeeftEigenaar(now)){ btDiag(`Lege respons op "${cmd}" — een volledige verbinding loopt al, de guard wijkt`,'info'); return; }
    const gen=window._btGen;
    const overgenomen=()=>window._btGen!==gen;

    // force=true (bv. na een write()-fout): socket is zéker kapot — de
    // isConnected-check overslaan, die rapporteert dan soms nog "verbonden".
    let alive=!force;
    if(!force){
      try{
        const c=await spp.isConnected({address});
        alive=(c?.isConnected!==false&&c?.connected!==false&&c!==false);
      }catch(e){ alive=false; }
    }

    if(!alive){
      window._lastSppReconnect=now;
      // Poort NU dicht, niet pas in de setTimeout hieronder. Vanaf dit moment
      // is de ELM-interpreter niet meer in de staat die de app denkt: de
      // nieuwe socket komt met echo aan, spaties aan en zonder vergrendeld
      // protocol. Alles wat tussen hier en het einde van de re-init de bus op
      // wil, levert rommel. De vervaltijd dekt het geval dat de herverbinding
      // faalt en de re-init dus nooit start.
      _elmPoortDicht('socket dood — herverbinden');
      btDiag(`Socket dood na "${cmd}" — herverbinden...`,'warn');
      try{ await spp.disconnect({address}); }catch(e){ /* stil: opruimen: we zijn al aan het afbreken */ }
      // Direct herverbinden op hetzelfde (gebonde) adres: 3 pogingen met
      // oplopende pauze. Vlak na een socket-dood houdt de adapter de oude
      // socket vaak nog even vast — even wachten en opnieuw proberen slaagt
      // vrijwel altijd, en voorkomt de trage volledige cascade (12s BLE-scan,
      // discovery, verkeerde apparaten). De pair-knop is hierbij NOOIT nodig:
      // een gebonded adapter accepteert een directe connect zonder discoverable
      // te zijn.
      let _rcOk=false,_rcErr=null;
      for(let _a=1;_a<=3&&!_rcOk;_a++){
        await delay(_a===1?500:1500);
        if(overgenomen()){ btDiag('Guard stopt: een volledige verbinding nam het over','info'); return; }
        try{ await spp.connect({address}); _rcOk=true; _sppNieuweSocket(); }
        catch(_e){ _rcErr=_e; btDiag(`Herverbindpoging ${_a}/3 mislukt: ${_e.message}`,'warn'); }
      }
      if(!_rcOk) throw (_rcErr||new Error('herverbinden mislukt'));
      if(overgenomen()){ btDiag('Guard stopt na zijn connect: een volledige verbinding nam het over','info'); return; }
      btDiag('Herverbonden ✓','ok');
      log('SPP automatisch herverbonden','warn');
      // De ritwaarnemer telt herverbindingen door `connected` te bemonsteren, en
      // een socket die tussen twee tikken sterft en herstelt glipt daar doorheen
      // (#103). Hier weten we zeker DAT het gebeurde, dus melden we het. PLRit
      // woont in pidlane-testrun.js en laadt later dan dit bestand — vandaar de
      // typeof-guard, en vandaar dat PLRit.meldHerverbinding in KRITIEK staat:
      // verdwijnt hij, dan telt de app stil weer nul.
      try{ if(typeof PLRit!=='undefined' && PLRit && typeof PLRit.meldHerverbinding==='function') PLRit.meldHerverbinding('spp-guard'); }
      catch(e){ console.warn('PLRit.meldHerverbinding faalde — deze herverbinding ontbreekt in blok 14: '+(e.message||e)); }
      // Nieuwe socket = ELM327-interpreter is gereset. Opnieuw initialiseren zodat
      // de gebruiker niets hoeft te doen. BELANGRIJK: buiten de BT-queue plannen
      // (initELM327 stuurt zelf commando's → in de queue zou dat deadlocken).
      setTimeout(async()=>{
        // Elke uitgang moet de poort weer opendoen, ook de vroege return:
        // stond hij dicht en gebeurde er niets meer, dan lag de bus stil tot
        // de vervaltijd. _metElmBus doet dat zelf voor het normale pad; deze
        // twee gevallen komen daar niet eens.
        if(window._reinitBusy){ return; }   // andere init loopt al → die doet de poort
        // Een volledige verbinding begon intussen: die doet zijn eigen init en
        // detectie. Een ATWS van hier zou die midden in 0100 resetten.
        if(overgenomen()){ btDiag('Re-init na herverbinden overgeslagen: een volledige verbinding nam het over','info'); return; }
        window._reinitBusy=true;
        try{
          if(connected){ await initELM327({herstelProtocol:true}); btDiag('ELM327 opnieuw klaar na herverbinden','ok'); }
          else { _elmPoortOpen('geen verbinding meer — re-init overgeslagen'); }
        }
        catch(e){ btDiag('Re-init na herverbinden faalde: '+e.message,'warn'); _elmPoortOpen('re-init gefaald'); }
        finally{ window._reinitBusy=false; }
      },60);
    }
  }catch(e){
    btDiag('Herverbinden mislukt: '+e.message,'err');
  }
}

async function sendCmd(cmd, timeoutMs){
  // Vangrail: een berekende PID (CA.., pidlane-berekend.js) gaat nooit de bus
  // op. Vóór PLBus.note(): een weigering is geen busfout.
  if(/^CA[0-9A-F]{2}1?$/i.test(String(cmd||'').trim())){
    btDiag(`"${cmd}" geweigerd: berekende PID, niet voor de auto`,'warn');
    // Tellen met het pad erbij: blok 5 zegt dan welke module het probeerde.
    try{ if(window.PLBerekend) window.PLBerekend.weiger(cmd); }catch(e){ console.warn('weigering berekende PID niet geteld', e); }
    return '';
  }
  // Idem voor de telefoonsensoren (TL.., pidlane-telemetrie.js).
  if(/^TL[0-9A-F]{2}1?$/i.test(String(cmd||'').trim())){
    btDiag(`"${cmd}" geweigerd: telefoonsensor, niet voor de auto`,'warn');
    try{ if(window.PLTelemetrie) window.PLTelemetrie.weiger(cmd); }catch(e){ console.warn('weigering telefoonsensor niet geteld', e); }
    return '';
  }
  if(demoMode){ btDiag(`sendCmd "${cmd}" geblokkeerd: demoMode staat AAN`,'warn'); return ''; }
  // Doorlaatbewijs synchroon lezen én wissen: één aanroep, geen await ertussen.
  const _pas = _elmPas; _elmPas = false;
  if(!_pas && _elmPoortDicht_()){
    _elmWeiger(cmd);
    btDiag(`"${cmd}" geweigerd: ELM-herinitialisatie bezig`,'warn');
    // BEWUST vóór PLBus.note() en trackBtQuality(): een geweigerd commando is
    // geen busfout en al helemaal geen lege respons. Zou het wél meetellen,
    // dan schoot _emptyStreak binnen zes weigeringen naar de "verbinding dood"-
    // drempel en trok de app een volledige herverbinding op gang — een
    // reconnect-lus veroorzaakt door de bescherming tegen reconnects.
    return '';
  }
  const _t0 = Date.now();
  // Bewijs doorzetten naar sendBT: dat is de tweede poort, en die weet niet
  // dat sendCmd het al had. Zonder deze regel weigert de backstop de
  // init-reeks zelf — de fix die zichzelf sloopt. sendBT wordt hieronder
  // SYNCHROON aangeroepen (het await geldt de terugkeer, niet de aanroep),
  // dus er kan niets tussen deze regel en die check glippen.
  if(_pas) _elmPas = true;
  let r = await sendBT(cmd, timeoutMs);
  _boekVraag(cmd, r, _t0);
  if(!_pas) r = await _canHerhaal(cmd, timeoutMs, r);
  trackBtQuality(cmd, r);
  return r;
}

/* ── EEN LOSSE CAN ERROR ÉÉN KEER OPNIEUW VRAGEN (31-12-2026) ─────────
   Een Vgate gaf stilstaand op 2% van de vragen CAN ERROR, soms halverwege een
   antwoord. Dezelfde vraag erna lukte meestal gewoon. Alleen lezen (mode 01),
   en na drie vergeefse herhalingen op rij niet meer tot er weer een schoon
   antwoord is: dan is het geen losse fout en verdubbelt dit alleen de drukte.

   In de rustige stand mag het ook bij de foutcodes (03, 07, 0A), en gaat er
   eerst even niets en dan ATPC aan vooraf: vier van de vijf keer dat de Vgate
   stilviel kwam dat direct na een CAN ERROR, en ATPC met opnieuw opzetten
   haalde hem er steeds uit. AndrOBD doet het ook zo. Of het de stiltes echt
   voorkomt moet een rit laten zien. */
let _canMis=0;
async function _canHerhaal(cmd, timeoutMs, r){
  const rustig=PLBasis.actief(), c=String(cmd||'');
  if(!(rustig ? /^(0[1379][0-9A-F]*|0A)$/i : /^01[0-9A-F]+$/i).test(c)) return r;
  const kop=new RegExp('4'+c[1]+'[0-9A-F]{2}','i'), goed=(x)=>kop.test(String(x||'').replace(/\s/g,''));
  if(!/CAN ?ERROR/i.test(String(r||''))){ if(goed(r)) _canMis=0; return r; }
  if(window._plScanActief) return r;
  if(_canMis>=3){ if(rustig && window.PLRustig) PLRustig.mislukt(Date.now()); return r; }
  await delay(rustig ? BASIS_FOUTRUST_MS : 40);
  if(rustig) await sendBT('ATPC', 1500);
  const t0=Date.now(), r2=await sendBT(cmd, timeoutMs);
  if(!r2) return r;                       // geweigerd of weggevallen: het eerste antwoord telt
  _boekVraag(cmd, r2, t0);
  if(/CAN ?ERROR/i.test(r2) || !goed(r2)){ _canMis++; if(rustig && window.PLRustig) PLRustig.mislukt(Date.now()); return r2; }
  _canMis=0; PLBasis.hersteld();
  return r2;
}
function _boekVraag(cmd, r, t0){
  // Telemetrie (fase 4): hoe lang duurde dit commando en kwam er iets zinnigs
  // terug? Voedt het busdiagnose-scherm (polls/sec, gem. ms, ECU-belasting).
  try{
    const slecht = !r || !String(r).trim() || /NO DATA|ERROR|UNABLE|STOPPED|BUFFER/i.test(String(r));
    PLBus.note(cmd, Date.now()-t0, slecht);
  }catch(e){ console.warn('PLBus.note mislukt - busstatistieken lopen achter: '+(e.message||e)); }
  PLBasis.noteer(cmd, r, Date.now());
}

// ── VERBINDINGSKWALITEIT — knipperende pill bij matige dataverwerking ──
const _btQual=[]; let _qualWarned=false;
function trackBtQuality(cmd, r){
  if(!connected || demoMode) return;
  // EEN SCAN VRAAGT ADRESSEN DIE NIET BESTAAN, EN DAT IS GEEN DODE SOCKET.
  // _emptyStreak telt écht lege responses; zes op rij betekent hier "de
  // verbinding is weg" en trekt een volledige herverbinding op gang. Een
  // adresscan over 700-7FF levert die zes moeiteloos op — de scan sloopte
  // dus zijn eigen verbinding, halverwege, met de adapter op een gezet
  // header. Wie scant, bewaakt de verbinding zelf: PLKaart doet dat met een
  // ATI-hartslag en breekt af als die óók stil blijft.
  if(window._plScanActief) return;
  // Alleen data-PIDs tellen. LET OP: echte polls zijn '010C1' ('1'-suffix voor
  // snelle terugkeer) en batches '010C0D05...' — de oude regex /^01XX$/ matchte
  // die nooit, waardoor kwaliteitspill én dode-socket-detectie nooit draaiden.
  // Sinds #302 dragen batches ook een antwoordcijfer ('010C0D052', zie
  // PLAntwoordtal): één hexcijfer achteraan, niet alleen een '1'.
  if(!/^01([0-9A-F]{2})+[0-9A-F]?$/i.test(cmd)) return;
  // Contact uit (pidlane-contact.js): de adapter antwoordt nog, de ECU niet.
  // Dat is geen slechte verbinding, dus ook geen waarschuwing daarover.
  let _ecuStil=false;
  try{ _ecuStil = !!(window.PLContact && PLContact.noteAntwoord(cmd, r)); }
  catch(e){ console.warn('PLContact.noteAntwoord mislukt — contact uit wordt niet herkend', e); }
  // Stille socketdood: een dode socket geeft NIETS terug (geen bytes), terwijl
  // 'NO DATA' juist betekent dat de adapter wél leeft. Tel daarom alleen écht
  // lege responses. Meerdere achter elkaar = verbinding feitelijk weg.
  const noResponse = !r || !r.trim();
  if(noResponse){ window._emptyStreak=(window._emptyStreak||0)+1; } else { window._emptyStreak=0; }
  if(window._emptyStreak>=6 && connected && !demoMode){
    window._emptyStreak=0;
    btDiag('6× lege respons achtereen — verbinding lijkt dood','err');
    log('Verbinding lijkt weggevallen — herverbinden...','warn');
    connected=false; setConn(false);                   // UI eerlijk bijwerken
    // Automatisch herverbinden als de gebruiker niet bewust verbroken heeft
    if(localStorage.getItem('pl_autoconn')==='1' && getSPP() && !window._reconnBusy){
      window._reconnBusy=true;
      setTimeout(async()=>{ try{ if(!connected) await connectSerial({ hervat: 'dode socket' }); } finally{ window._reconnBusy=false; } },800);
    }
    return;
  }
  if(_ecuStil) return;
  const bad = !r || !r.trim() || r.includes('NO DATA') || r.includes('ERROR') || r.includes('STOPPED');
  _btQual.push(bad?1:0); if(_btQual.length>20) _btQual.shift();
  if(_btQual.length<10) return;
  const ratio=_btQual.reduce((a,b)=>a+b,0)/_btQual.length;
  const pill=document.querySelector('.pill');
  if(ratio>=0.3){
    if(pill && !pill.classList.contains('attn')){
      if(!pill.dataset.origTitle) pill.dataset.origTitle=pill.title||'';
      pill.classList.add('attn');
      pill.title=PLBasis.actief() ? 'De adapter geeft veel fouten — dit zegt niets over de auto' : 'Veel lege antwoorden van de ECU — PidLane regelt het tempo automatisch bij';
      // Ook op de samengevoegde systeem-chip: anders verdwijnt deze waarschuwing
      // zodra de vier losse chips zijn ingeklapt.
      try{ document.getElementById('sysChip')?.classList.add('attn'); }catch(e){ /* stil: sysChip bestaat pas na de topbar-splitsing */ }
    }
    if(!_qualWarned){
      // Tijdens discovery/health-scan/survey levert de ECU van nature veel
      // NO DATA: we proberen dan juist PIDs uit die de auto níét heeft.
      // Waarschuwen is dan onzin. En de oude tekst verwees naar "🤖 Optimaliseer",
      // wat sinds PLLoad geen keuze meer is maar automatisch gebeurt.
      let scanBezig=false;
      try{ scanBezig = (typeof _busyPillUntil!=='undefined' && Date.now() < _busyPillUntil); }
      catch(e){ /* stil: _busyPillUntil bestaat pas na de eerste scan */ }
      if(!scanBezig){
        _qualWarned=true;
        showToast?.(PLBasis.actief() ? '⚠ De adapter geeft veel fouten. Dit zegt niets over de auto.' : '⚠ Veel lege antwoorden van de ECU — tempo wordt automatisch teruggeschroefd', 5000);
      }
    }
  } else if(ratio<=0.1 && pill && pill.classList.contains('attn')){
    pill.classList.remove('attn');
    pill.title=pill.dataset.origTitle||'';
    try{ document.getElementById('sysChip')?.classList.remove('attn'); }catch(e){ /* stil: sysChip bestaat pas na de topbar-splitsing */ }
  }
}

// ══════════════════════════════════════════════════════════════════
// CONNECTIE-OPTIMALISATIE — meet adaptersnelheid, stelt readiness-
// strategie voor (Snel/Gebalanceerd/Conservatief), toont compacte status
// in de topbar. Draait na verbinden + lichte hercontrole vóór elke analyse.
// ══════════════════════════════════════════════════════════════════
let _connSpeed=null;        // {readsPerSec, avgMs, protocol, pids, ts}
let _connStrategy=null;     // 'snel' | 'gebalanceerd' | 'conservatief'

// → STRATEGIE_INFO verplaatst naar pidlane-data.js

// Meet de werkelijke doorvoer: stuur N PID-reads en klok de tijd.
async function measureConnSpeed(samples=8){
  if(demoMode){
    _connSpeed={readsPerSec:25, avgMs:40, protocol:'Demo', pids:supportedPIDs.size, ts:Date.now()};
    return _connSpeed;
  }
  if(!connected) return null;
  // BT-OPTIMALISATIE-VOLGORDE: nooit snelheid meten terwijl de Full Survey de
  // bus bezet houdt — dat geeft valse (trage) responstijden en dus een
  // verkeerde poll-strategie. Wachten tot de bus vrij is (max 2 min);
  // tijdens discovery/survey doet strategie er toch niet toe.
  for(let _w=0;_w<120&&typeof _vlSvBusy!=='undefined'&&_vlSvBusy;_w++){
    await new Promise(r=>setTimeout(r,1000));
    if(!connected) return null;
  }
  // Kies een bestaande, gezonde PID om mee te testen (RPM of eerste supported)
  let testPid='010C';
  if(!supportedPIDs.has(testPid)) testPid=[...supportedPIDs][0]||'010C';
  let proto='?';
  try{ const dp=await sendCmd('ATDP',1500); if(dp) proto=dp.replace(/[\r\n>]/g,'').trim(); }
  catch(e){ /* stil: ATDP is optioneel, de protocolnaam blijft dan leeg */ }
  const times=[];
  for(let i=0;i<samples;i++){
    const t0=performance.now();
    try{ await sendCmd('01'+testPid.slice(2)+'1',2000); }
    catch(e){ /* stil: opwarmvraag, een misser hier zegt niets */ }
    times.push(performance.now()-t0);
  }
  const valid=times.filter(t=>t>0);
  const avgMs=valid.length?Math.round(valid.reduce((a,b)=>a+b,0)/valid.length):999;
  const readsPerSec=avgMs>0?+(1000/avgMs).toFixed(1):0;
  _connSpeed={readsPerSec, avgMs, protocol:proto, pids:supportedPIDs.size, ts:Date.now()};
  return _connSpeed;
}

function suggestStrategy(speed){
  if(!speed) return 'gebalanceerd';
  if(speed.readsPerSec>=12) return 'snel';
  if(speed.readsPerSec>=5)  return 'gebalanceerd';
  return 'conservatief';
}

// Past de gekozen strategie toe op de poll-intervallen (via globale multiplier)
let _pollMult=1.0;
function applyStrategy(strat){
  _connStrategy=strat;
  _pollMult=STRATEGIE_INFO[strat]?.mult||1.0;
  updateConnStatusBar();
  window._connReady=true;
  try{ updateConnGate(); }
  catch(e){ btDiag('updateConnGate mislukt — de verbindknop kan in de verkeerde stand staan: '+(e.message||e),'warn'); }
}

// Compacte status in de topbar-statusregel
function updateConnStatusBar(){
  const txt=document.getElementById('stxt'); if(!txt) return;
  if(!connected){ return; }
  if(_connSpeed && _connStrategy){
    const s=STRATEGIE_INFO[_connStrategy];
    txt.innerHTML=`${demoMode?'Demo':'Verbonden'} · ⚡${_connSpeed.readsPerSec}/s · 📡${_connSpeed.pids} · ${s.emoji}${s.label}`;
  }
}

// Hoofd-flow: meet → stel voor → laat bevestigen via overlay
async function optimizeConnection(silent=false){
  if(!connected && !demoMode){ showToast?.('Verbind eerst een adapter'); return; }
  const txt=document.getElementById('stxt'); if(txt && !silent) txt.textContent='⏳ Verbinding meten…';
  const speed=await measureConnSpeed();
  if(!speed){ if(txt) txt.textContent='Verbonden'; return; }
  const voorstel=suggestStrategy(speed);
  if(silent){ applyStrategy(_connStrategy||voorstel); return; }
  showStrategyConfirm(speed, voorstel);
}

// Vroeger een overlay met drie knoppen ("Kies een poll-strategie"). Sinds
// PLLoad de busbezetting meet en het pollbudget zelf bijregelt is die vraag
// zinloos: wat de gebruiker ook koos, de regelkring corrigeerde het binnen
// ~8 seconden naar dezelfde uitkomst. We passen het gemeten voorstel nu stil
// toe als startpunt en melden alleen nog de uitkomst.
function showStrategyConfirm(speed, voorstel){
  applyStrategy(voorstel);
  const s=STRATEGIE_INFO[voorstel];
  try{ if(typeof showToast==='function') showToast(`⚡ ${speed.readsPerSec} reads/s · ${speed.avgMs}ms — tempo wordt automatisch geregeld`); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
  try{ btDiag(`Verbinding gemeten: ${speed.readsPerSec} reads/s, ${speed.avgMs}ms → startpunt ${s?s.label:voorstel}; PLLoad regelt vanaf hier`,'ok'); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
}


// Lichte hercontrole vóór een analyse: snelle gezondheids-check zonder popup,
// tenzij de verbinding merkbaar verslechterd is.
// Lichte gate vóór analyse: vereist een expliciete connectie-check (knop) zodat
// de optimalisatie-popup niet meer vanzelf midden in een analyse verschijnt.
async function preAnalysisCheck(){
  if(demoMode) return true;
  if(!connected){ showToast?.('Verbind eerst een adapter'); return false; }
  if(window._connReady) return true;
  showToast?.('Klik eerst \ud83d\udd0c Check connectie'); pulseConnGate(); return false;
}
// De échte check + optimalisatie — gekoppeld aan de "Check connectie"-knop.
async function runConnectionCheck(){
  if(demoMode){ window._connReady=true; updateConnGate(); return true; }
  if(!connected){ showToast?.('Verbind eerst een adapter'); return false; }
  if(!_connStrategy){ await optimizeConnection(false); return false; } // gebruiker kiest strategie -> applyStrategy zet _connReady
  const before=_connSpeed?.readsPerSec||0;
  const speed=await measureConnSpeed(3);
  updateConnStatusBar();
  if(speed && before && speed.readsPerSec < before*0.5 && speed.readsPerSec<5){
    showStrategyConfirm(speed, suggestStrategy(speed));
    return false;
  }
  window._connReady=true; updateConnGate(); return true;
}
// Connectie-gate UI: knop verschijnt als verbonden maar nog niet gecheckt.
function updateConnGate(){
  let g=document.getElementById('connGate');
  const need = connected && !demoMode && !window._connReady;
  if(!g){
    if(!need) return;
    g=document.createElement('div'); g.id='connGate';
    g.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(80px + var(--pl-sab,0px) + var(--pl-nav-h,0px));z-index:var(--z-zwevend,9400);background:#1a6fff;color:#fff;font:800 13px/1 var(--f,sans-serif);padding:11px 16px;border-radius:24px;cursor:pointer;box-shadow:0 4px 16px rgba(26,111,255,.45);border:none;transition:transform .15s';
    g.textContent='\ud83d\udd0c Check connectie';
    g.onclick=async()=>{ g.textContent='\u23f3 Checken\u2026'; const ok=await runConnectionCheck(); if(ok){ showToast?.('\u2705 Klaar voor analyse'); } else { g.textContent='\ud83d\udd0c Check connectie'; } };
    document.body.appendChild(g);
  }
  g.style.display = need ? 'block' : 'none';
}
function pulseConnGate(){
  updateConnGate();
  const g=document.getElementById('connGate'); if(!g) return;
  g.style.transform='translateX(-50%) scale(1.12)';
  setTimeout(()=>{ if(g) g.style.transform='translateX(-50%) scale(1)'; },180);
}

// Complete OBD2 PID definitiedatabase met parse functies
// → ALL_PID_DEFS verplaatst naar pidlane-data.js

function showConnError(msg){
  const _stilFout = !!(window.PLStrook && PLStrook.actief() && !demoMode);
  _snelScherm(false);
  if(_stilFout){
    // Stil verbinden: de fout in de strook, het verbindscherm blijft dicht
    // (Details opent het).
    _strook(function(S){ S.fout(msg); });
    const ov=document.getElementById('connOv'); if(ov) ov.classList.add('hidden');
  }
  document.getElementById('step1').style.display='';
  document.getElementById('step2').style.display='none';
  document.getElementById('step3').style.display='none';
  document.getElementById('connActions').innerHTML=`
    <div class="cv-fout">${_btIc('info')}<span>${msg}</span></div>
    <button class="mbtn p" id="btnConnect">${_btIc('ververs')}Opnieuw proberen</button>
    ${PLRoute.gekozen() ? `<button class="mbtn s" id="btnRouteAuto">${_btIc('zender')}Niet alleen ${PLRoute.NAAM[PLRoute.gekozen()]}: zoek automatisch</button>` : ''}
    <button class="mbtn s" id="btnDemo">${_btIc('start')}Demo modus</button>`;
  // Scoped bedraden: er bestaat óók een #btnConnect/#btnDemo op de hub
  // (dubbele id) — getElementById pakt de eerste en liet deze knoppen dood.
  const _ca=document.getElementById('connActions');
  _ca.querySelector('#btnConnect').onclick=()=>connectSerial();
  const _ra=_ca.querySelector('#btnRouteAuto');
  if(_ra) _ra.onclick=()=>{ if(PLRoute.zet('')) connectSerial(); };
  _ca.querySelector('#btnDemo').onclick=()=>startDemo();
}

/* COM-POORT OF BLUETOOTH (29-12-2026). Alleen in een browser die beide kan:
   Chrome en Edge op Windows. Elke knop is een verse tik, en die eist de
   browser voor zijn kiezer. */
function toonWebKeuze(msg){
  try{ if(window.PLStart) PLStart.wacht(); }
  catch(e){ btDiag('Startscherm (keuze) mislukt: '+(e.message||e),'warn'); }
  window._plHervat = null;
  _snelScherm(false);
  resetConnectBtn();
  resetToStep1();
  const ov=document.getElementById('connOv'); if(ov) ov.classList.remove('hidden');
  _strook(function(S){ S.sluit(); });   // de vraag staat in het verbindscherm; twee vragen tegelijk is er één te veel
  const ca=document.getElementById('connActions');
  ca.innerHTML=`
    <div class="cv-fout">${_btIc('info')}<span>${msg ? msg+'\n\n' : ''}Hoe is de adapter verbonden?</span></div>
    <button class="mbtn p" id="btnWebBle">${_btIc('zender')}Bluetooth (BLE)</button>
    <button class="mbtn s" id="btnWebCom">${_btIc('stekker')}COM-poort (OBDLink MX+ of USB)</button>
    <button class="mbtn s" id="btnDemo">${_btIc('start')}Demo modus</button>`;
  ca.querySelector('#btnWebBle').onclick=()=>connectSerial({ route:'ble' });
  ca.querySelector('#btnWebCom').onclick=()=>connectSerial({ route:'com' });
  ca.querySelector('#btnDemo').onclick=()=>startDemo();
}
// Na een fout in de browser: waar beide wegen kunnen, beide aanbieden.
function webFout(msg){
  const k=PLBrowser.kan();
  if(k.com && k.ble) toonWebKeuze(msg); else { window._plHervat=null; showConnError(msg); }
}

// ── PROTOCOLGEHEUGEN ──────────────────────────────────────────────────────
// ATWS reset de interpreter en ATSP0 zet het protocol expliciet terug op AUTO.
// Bij een koude start is dat precies goed: scanNetworks() detecteert daarna en
// vergrendelt met ATSP<id>. Maar het herverbindpad (sppReconnectGuard) roept
// alleen initELM327() aan en gaat NIET door naar scanNetworks(). De adapter
// bleef daardoor in zoekmodus staan, waarna élk volgend commando opnieuw
// "SEARCHING..." deed — ~5 seconden per commando, vaak eindigend in
// UNABLE TO CONNECT. In het veldlog van 4-8 kostte dat 8,8 minuten wachttijd
// over 101 commando's, plus de vervolgschade (pollbudget naar 17%, multi-PID
// helemaal uit) omdat de regelkringen een verzadigde bus zágen die er niet was.
//
// Oplossing: onthoud het gedetecteerde protocol en vergrendel het na een
// herverbinding opnieuw, in plaats van terug te vallen op AUTO.

// Eén plek voor "is dit een bruikbaar ELM-protocol-id". Stond als losse regex
// in _bekendProtocolId(); nu ook nodig bij de herdetectie na een afwijking.
// ELM327 kent 1..C, en ATDPN zet er een 'A' voor bij automatisch gevonden
// ("A6"); ATSPA6 is de geldige manier om dat te vergrendelen.
function _schoonProtocolId(id){
  const v=String(id||'').trim().toUpperCase();
  if(!v||v==='?'||v==='0'||v==='A0') return '';
  return /^A?[0-9A-C]$/.test(v) ? v : '';
}

function _onthoudProtocol(id){
  const v=String(id||'').trim().toUpperCase();
  if(!v||v==='?'||v==='0') return;          // '0' = AUTO, dat is geen vergrendeling
  try{ localStorage.setItem('pl_proto_id', v); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
}

function _bekendProtocolId(){
  // Voorkeur: de netwerkkeuze van deze sessie. Valt terug op de opgeslagen
  // waarde, zodat ook een herstart + direct herverbinden meteen goed zit.
  let v='';
  try{ v=String(selectedNetwork?.id||'').trim().toUpperCase(); }
  catch(e){ /* stil: nog geen netwerk gekozen */ }
  if(!v||v==='?'||v==='0'){
    try{ v=String(localStorage.getItem('pl_proto_id')||'').trim().toUpperCase(); }catch(e){ v=''; }
  }
  if(!v||v==='?'||v==='0'||v==='A0') return null;
  // ELM327 kent protocol 1..C. ATDPN zet er een 'A' voor als het protocol
  // automatisch gevonden is ("A6"), en ATSPA6 is de geldige manier om dat
  // te vergrendelen. Beide vormen moeten dus door de controle komen.
  if(!/^A?[0-9A-C]$/.test(v)) return null;
  return v;
}

// ══════════════════════════════════════════════════════════════════
// VERBINDPROFIEL (#388) — de app meet per auto wat adapter en ECU aankunnen
// ──────────────────────────────────────────────────────────────────
// Ontwerp en afwegingen: PIDLANE-VERBINDPROFIEL.md. Kort:
//
// ATST stond voor élke auto op 64 (400 ms). Op de CX-5 antwoordt de ECU in
// 25 ms en merk je dat nooit; een verzoek dat via een gateway gerouteerd wordt
// (VAG) kan erlangs, en dan is het antwoord niet traag maar weg. Van de acht
// knoppen die het tempo bepalen was dit de enige zonder eigenaar.
//
// De koude poort meet daarom direct na het vergrendelen van het protocol, vóór
// het VIN uitlezen (dat zelf al een zwaar mode-22-verzoek is):
//   - ATST: acht solo-verzoeken met ATSTFF open, plafond = twee keer de op één
//     na traagste rondrit, geklemd op 48…1020 ms;
//   - de groepsgrootte: lukt een groep van 2, dan 3? Dat wordt het startpunt
//     én het plafond van PLBus, in plaats van optimistisch op 3 te beginnen.
// De bestaande regelkringen (groep krimpen, batch uit, PLAntwoordtal, PLLoad)
// houden het gezag en mogen altijd omlaag. Een merknaam raakt geen knop.
//
// Daarna: het profiel gaat mee in het voertuigprofiel (geheugen: ATST gaat bij
// een bekende auto nooit lager dan de vorige keer nodig bleek) en, onder het
// pseudoniem, naar D1 (verbindprofielen). Zo vult de kennis per merk zich uit
// echte verbindingen in plaats van uit een tabel die niemand gemeten heeft.
// ══════════════════════════════════════════════════════════════════
const ST_BODEM_MS=48, ST_TOP_MS=1020, ST_STANDAARD_HEX='64';
const ST_GEHEUGEN_MAX_MS=180*24*3600*1000;   // een half jaar
let _plSt={ hex:ST_STANDAARD_HEX, bron:'standaard' };
function plStHex(){ return _plSt.hex; }
window.plStHex=plStHex;
// Rechtstreeks, niet via een wrapper die plAtStand() aanroept (#399): dit
// bestand draait in de globale scope, dus `function plAtStand` ÍS al
// window.plAtStand. Een wrapper overschrijft hem en roept dan zichzelf aan.
window.plAtStand=plAtStand;

// Puur, zie test-verbindprofiel.js. Uit de rondrittijden (ms) van geslaagde
// solo-verzoeken het ATST-plafond. null = te weinig metingen, niets zetten.
function plStUitMetingen(ms){
  const ok=(Array.isArray(ms)?ms:[]).filter(x=>typeof x==='number'&&isFinite(x)&&x>0).sort((a,b)=>a-b);
  if(ok.length<3) return null;
  // De op één na traagste, niet de traagste: één haper van de Bluetooth-
  // verbinding (een rondrit van 600 ms tussen zeven van 40) is geen ECU die zo
  // traag antwoordt, en zou op een snelle auto élke misser een seconde laten
  // kosten. Onder de vijf metingen telt wel de traagste: dan is er te weinig
  // om een uitschieter van een patroon te onderscheiden.
  const ref = ok.length>=5 ? ok[ok.length-2] : ok[ok.length-1];
  const doel=Math.min(ST_TOP_MS, Math.max(ST_BODEM_MS, ref*2));
  const eenheden=Math.min(255, Math.ceil(doel/4));   // ATST telt in stappen van 4 ms
  return { n:ok.length, traagstMs:Math.round(ok[ok.length-1]), refMs:Math.round(ref),
           ms:eenheden*4, hex:eenheden.toString(16).toUpperCase().padStart(2,'0') };
}

// Puur. 11- of 29-bits CAN uit het ELM-protocolnummer; 0 = geen CAN (K-lijn,
// J1850). 'A6' is automatisch gevonden protocol 6. B en C zijn door de
// gebruiker in te stellen en staan standaard op 11 bits.
function plProtocolBits(id){
  const v=String(id||'').trim().toUpperCase().replace(/^A(?=.)/,'');
  if(v==='6'||v==='8'||v==='B'||v==='C') return 11;
  if(v==='7'||v==='9'||v==='A') return 29;
  return 0;
}

// Puur. De CAN-adressen die bij deze bus horen. Voorbereiding op mode 22
// (PIDLANE-VERBINDPROFIEL.md §5.8): een fabrikant-PID gaat fysiek naar één
// ECU, en dat adres verschilt tussen 11 en 29 bits. Mode 01 gebruikt het
// functionele adres; mode 22 straks het motoradres. null = geen CAN.
function plAdressen(bits){
  if(bits===11) return { functioneel:'7DF', motor:'7E0', motorAntwoord:'7E8' };
  if(bits===29) return { functioneel:'18DB33F1', motor:'18DA10F1', motorAntwoord:'18DAF110' };
  return null;
}

// Puur. Kwam er op een solo-verzoek een echt antwoord op déze PID?
// '010C' → zoekt 410C. Een foutmelding met toevallig 41 erin telt niet.
function plSoloAntwoord(raw, pid){
  const r=String(raw||'').replace(/\s+/g,'').toUpperCase();
  if(!r || /NODATA|ERROR|UNABLE|STOPPED|SEARCHING|BUFFER|\?/.test(r)) return false;
  return r.indexOf('4'+String(pid||'').slice(1).toUpperCase())!==-1;
}

// Puur. Kwam elke gevraagde PID terug in het ontlede groepsantwoord?
function plGroepCompleet(parsed, grp){
  return Array.isArray(grp) && grp.length>0 && grp.every(p=>parsed && Object.prototype.hasOwnProperty.call(parsed,p));
}

// Puur. Mag een bewaard profiel de ATST van nu verhogen? Alleen als het
// gemeten is, op dezelfde bus (protocol) en via hetzelfde soort adapter, en
// niet ouder dan een half jaar. Het geheugen verlaagt nooit: een auto die
// eerder trager bleek dan vandaag, krijgt de ruimte van toen.
// Alleen bron 'gemeten' (#414). 'geheugen' en 'bijgestuurd' telden tot
// 06-10-2026 ook, en dat was een ratel: een misser tijdens de rit (motor uit,
// een ECU die een groep overslaat) zette de ATST een trede hoger, dat ging het
// geheugen in, en de volgende verbinding nam het over als bodem. De CX-5 kwam
// zo op 0xFF (1020 ms) bij een traagste antwoord van 81 ms.
function plStUitGeheugen(nu, bewaard, protoId, adapter, tijd){
  const b=bewaard && bewaard.st;
  if(!b || b.bron!=='gemeten' || !/^[0-9A-F]{2}$/.test(String(b.hex||''))) return null;
  const zelfde=v=>String(v||'').toUpperCase().replace(/^A(?=.)/,'');
  if(zelfde(bewaard.protocol && bewaard.protocol.id)!==zelfde(protoId)) return null;
  if(String(bewaard.adapter||'')!==String(adapter||'')) return null;
  const t=(typeof tijd==='number')?tijd:Date.now();
  if(!(bewaard.gemetenOp>0) || t-bewaard.gemetenOp>ST_GEHEUGEN_MAX_MS) return null;
  const msNu = (nu && nu.bron==='gemeten') ? nu.ms : null;
  if(msNu!=null && !(b.ms>msNu)) return null;
  return { hex:b.hex, ms:b.ms, bron:'geheugen', traagstMs:b.traagstMs, refMs:b.refMs, n:b.n };
}

// Puur (#414). Wat er van het verbindprofiel het geheugen in gaat: alles,
// maar als ATST alleen wat de koude poort deze verbinding mat. Wat het geheugen
// of het bijsturen daarna van de ATST maakte, geldt voor deze verbinding en
// niet voor de volgende. Mat de poort deze keer niets, dan blijft de vorige
// meting staan, met haar eigen datum: een mislukte meting wist geen kennis.
function plVerbindVoorGeheugen(profiel, gemeten, vorig){
  if(!profiel) return null;
  if(!(gemeten && gemeten.bron==='gemeten') && vorig && vorig.st && vorig.st.bron==='gemeten') return JSON.parse(JSON.stringify(vorig));
  const v=JSON.parse(JSON.stringify(profiel));
  v.st = gemeten ? Object.assign({}, gemeten) : { hex:ST_STANDAARD_HEX, bron:'standaard' };
  return v;
}

// ── DE VERBINDING MET DE HAND (#394, 04-10-2026) ───────────────────
// In het adapterpaneel, onder ✋ Handmatig: protocol, ATST en adaptieve
// timing zelf kiezen. Eén betekenis: Handmatig is de hele verbinding met de
// hand, 🤖 Automaat geeft alles terug (PLVerbind.handWis). De keuze blijft
// staan over herverbinden en herstarten heen (localStorage) tot je hem
// teruggeeft — een handmatige stand die stil verdwijnt is geen handmatige stand.
//
// Wat er bewust NIET bij staat: headers, spaties en echo. De hele parser gaat
// uit van ATH0/ATS0/ATE0; die met de hand omzetten maakt elke meting stuk.
// En baudrate: via Bluetooth bepaalt de BT-verbinding de snelheid, niet de
// seriële baud van de chip. De CAN-snelheid (500 of 250 kbit/s) kies je met
// het protocol.
const PL_HAND_SLEUTEL='pl_verbind_hand';
const PL_PROTOCOLLEN=[
  ['0','Automatisch'],['1','J1850 PWM'],['2','J1850 VPW'],['3','ISO 9141-2'],['4','KWP 5-baud'],['5','KWP snel'],
  ['6','CAN 11-bit 500k'],['7','CAN 29-bit 500k'],['8','CAN 11-bit 250k'],['9','CAN 29-bit 250k'],['A','J1939'],['B','CAN gebruiker 1'],['C','CAN gebruiker 2']];
let _plAt='1';
function plAtStand(){ return _plAt; }

// Puur, zie test-verbindprofiel.js. Wat er van een handmatige keuze overblijft
// na keuring; onbekende of foute velden vallen weg in plaats van door te gaan.
function plHandSchoon(h){
  const r={};
  if(!h || typeof h!=='object') return r;
  const st=String(h.st||'').toUpperCase();
  if(/^[0-9A-F]{2}$/.test(st) && parseInt(st,16)>=0x0C) r.st=st;    // nooit onder de 48 ms-bodem
  const at=String(h.at==null?'':h.at);
  if(/^[012]$/.test(at)) r.at=at;
  const pr=String(h.proto||'').toUpperCase();
  if(/^[0-9A-C]$/.test(pr)) r.proto=pr;
  return r;
}
function _plHandLees(){
  try{ return plHandSchoon(JSON.parse(localStorage.getItem(PL_HAND_SLEUTEL)||'null')); }
  catch(e){ console.warn('Handmatige verbinding onleesbaar — genegeerd', e); return {}; }
}

// ── ATST BIJSTUREN TIJDENS DE RIT (#394, 04-10-2026) ──────────────
// De koude poort meet stationair. Onder belasting kan een ECU trager worden,
// en een antwoord boven het ATST-plafond is weg. Deze regelaar ziet dat aan
// het enige signaal dat over de auto gaat en niet over de PID-lijst: een PID
// die kort geleden nog antwoordde en nu ontbreekt (mistBekend, zie
// plGroepOordeel in pidlane-plload.js). Gebeurt dat in 3 of meer van de
// laatste 20 verzoeken, dan één stap omhoog.
//
// Alleen omhoog, hoogstens één stap per minuut, nooit als de hand het stuur
// heeft. Meer ruimte kost hooguit wat tempo; te weinig kost data. Op de CX-5
// grijpt hij niet in: 0% verlies over 22 min met snelweg (D1, 03-10-2026).
const ST_TRAP=['0C','19','32','64','C8','FF'];          // 48, 100, 200, 400, 800, 1020 ms
const ST_VENSTER=20, ST_DREMPEL=3, ST_RUST_MS=60000;

// Puur. De eerstvolgende trede boven de huidige ATST; null = al op de top.
function plStVolgende(hex){
  const nu=parseInt(String(hex||''),16);
  if(!(nu>=0)) return ST_TRAP[0];
  for(const t of ST_TRAP) if(parseInt(t,16)>nu) return t;
  return null;
}
// Puur. Moet ATST omhoog? Alleen met een vol venster, genoeg missers en
// genoeg rust sinds de vorige stap.
function plStMoetOmhoog(venster, nu, laatsteStap){
  if(!Array.isArray(venster) || venster.length<ST_VENSTER) return false;
  if(laatsteStap>0 && nu-laatsteStap<ST_RUST_MS) return false;
  return venster.slice(-ST_VENSTER).filter(Boolean).length>=ST_DREMPEL;
}

// Puur. Is de app net terug uit de achtergrond (#509)? Android bevriest de
// timers van de WebView; bij terugkomst missen de eerste antwoorden, en dat is
// de telefoon, geen timing van de bus. Zolang de app weg is, en tot
// ST_NA_ACHTERGROND_MS erna, telt een misser niet voor de ATST-regelaar.
// Zelfde redenering als PLContact.stil() hieronder in noteAntwoord().
const ST_NA_ACHTERGROND_MS=15000;
function plStNaAchtergrond(achtergrond, nu){
  if(!achtergrond) return false;
  try{
    if(typeof achtergrond.weg==='function' && achtergrond.weg()) return true;
    const p=typeof achtergrond.laatste==='function' ? achtergrond.laatste() : null;
    return !!(p && p.tot>0 && nu-p.tot>=0 && nu-p.tot<ST_NA_ACHTERGROND_MS);
  }catch(e){ console.warn('PLAchtergrond niet leesbaar — de ATST-regelaar telt door (#509)', e); return false; }
}

// De randen van een contactstilte (#509, rit 30-10-2026). Een uitlopende motor
// antwoordt nog af en toe: elk antwoord met data zet de reeks van PLContact op
// nul, en de momentopname van vóór de stilte komt pas bij de laatste reeks —
// na de ATST-stap. Gemeten: drie stappen 0x16 → 0x64, 3 s en 1 s vóór
// "Contact uit" en 2 s na "antwoordt weer". Daarom draait de regelaar zelf
// terug wat in ST_RAND_VOOR_MS vóór de stilte gezet werd, en telt hij tot
// ST_NA_CONTACT_MS na de stilte niet: dan wordt de ECU nog wakker.
const ST_RAND_VOOR_MS=10000, ST_NA_CONTACT_MS=15000;
// Puur. Welke stappen uit het stappenlog vielen in de rand? null = geen.
// Geeft de stand van vóór de vroegste daarvan en hoeveel het er zijn.
function plStRandTerug(log, nu, randMs){
  const weg=(Array.isArray(log)?log:[]).filter(x=>x && nu-x.t>=0 && nu-x.t<randMs);
  if(!weg.length) return null;
  return { hex:weg[0].oud, bron:weg[0].bron, n:weg.length };
}
// Puur. Is de stilte net voorbij?
function plStNaContact(eind, nu){
  return eind>0 && nu-eind>=0 && nu-eind<ST_NA_CONTACT_MS;
}

// De PIDs waarmee de groepsproef werkt: data-PIDs die vrijwel elke auto heeft.
// Geen bitmaps — die weigeren op de CX-5 elke groep (zie _pollRonde).
const PL_PROEF_PIDS=['010C','010D','0105','0104','0111','010B','010F'];

const PLVerbind={
  profiel:null,
  _oogstGen:-1,
  vergeet(){
    _plSt={ hex:ST_STANDAARD_HEX, bron:'standaard' };
    _plAt='1';
    this._gemeten=null;
    this._venster=[]; this._laatsteStap=0; this._stappen=0;
    this._stapLog=[]; this._inStil=false; this._stilEind=0;
    this.profiel=null;
    try{ if(window.PLBus && PLBus.batchPlafondWis) PLBus.batchPlafondWis(); }
    catch(e){ console.warn('PLBus.batchPlafondWis mislukt — het plafond van de vorige verbinding blijft staan', e); }
  },
  adapter(){
    return window._webSerialWrite?'serial':window._sppConn?'spp':window._bleConn?'ble':window._webBtWrite?'webbt':'?';
  },
  // Direct na ATSP<id>, vóór het VIN. Kost op een snelle auto onder een
  // seconde: acht keer ~40 ms, een handvol solo's en twee à vier groepen.
  async koudePoort(protoId){
    if(demoMode || !connected) return null;
    if(_plSt.bron==='basis'){          // rustige stand: niets meten, geen groepen
      const bits=plProtocolBits(protoId);
      this.profiel={ bron:'basis', protocol:{ id:String(protoId||''), bits, adressen:plAdressen(bits) },
        st:Object.assign({}, _plSt), groep:null, adapter:this.adapter(), gemetenOp:Date.now() };
      return this.profiel;
    }
    const run=async()=>{
      const bits=plProtocolBits(protoId);

      // ── ATST ──
      const metingen=[]; let meetPid=null;
      await sendCmd('ATSTFF',1500);
      for(const pid of ['010C','0100']){
        metingen.length=0;
        for(let i=0;i<8 && connected;i++){
          const t0=performance.now();
          const raw=await sendCmd(pid+'1',2500);
          const ms=performance.now()-t0;
          if(plSoloAntwoord(raw,pid)) metingen.push(ms);
          else if(i>=3 && !metingen.length) break;   // deze PID antwoordt hier niet
        }
        if(metingen.length>=3){ meetPid=pid; break; }
      }
      const st=plStUitMetingen(metingen);
      _plSt = st ? { hex:st.hex, ms:st.ms, traagstMs:st.traagstMs, refMs:st.refMs, n:st.n, bron:'gemeten' }
                 : { hex:ST_STANDAARD_HEX, bron:'standaard' };
      await sendCmd('ATST'+_plSt.hex,1500);
      if(!st) btDiag('Verbindprofiel: te weinig antwoorden om ATST te meten ('+metingen.length+') — blijft 0x'+ST_STANDAARD_HEX,'warn');

      // ── groepsgrootte, alleen op CAN ──
      let groep=null;
      if(bits){
        const leeft=[];
        for(const pid of PL_PROEF_PIDS){
          if(leeft.length>=3 || !connected) break;
          if(pid===meetPid){ leeft.push(pid); continue; }
          if(plSoloAntwoord(await sendCmd(pid+'1',2500),pid)) leeft.push(pid);
        }
        if(leeft.length>=2){
          let start=1, plafond=null;
          for(const n of [2,3]){
            if(leeft.length<n) break;          // niet te toetsen: geen plafond op grond van gebrek
            const grp=leeft.slice(0,n);
            let gelukt=false;
            for(let poging=0;poging<2 && !gelukt && connected;poging++){
              const raw=await sendCmd('01'+grp.map(p=>p.slice(2)).join(''),2500);
              gelukt=plGroepCompleet(splitBatchResponse(raw,grp),grp);
            }
            if(gelukt) start=n; else { plafond=start; break; }
          }
          groep={ start, plafond };
          try{ PLBus.batchStart(start, plafond); }
          catch(e){ console.warn('PLBus.batchStart mislukt — de groep start op de oude stand', e); }
        }
      }

      this.profiel={
        bron: st ? 'gemeten' : 'standaard',
        protocol:{ id:String(protoId||''), bits, adressen:plAdressen(bits) },
        st:Object.assign({}, _plSt),
        groep,
        adapter:this.adapter(),
        gemetenOp:Date.now()
      };
      this._gemeten=Object.assign({}, _plSt);
      await this._handToepassen();
      btDiag(`🔧 Verbindprofiel: protocol ${protoId} (${bits?bits+'-bit CAN':'geen CAN'}) · ATST 0x${_plSt.hex}`+
        (st?` (${st.ms} ms; traagste antwoord ${st.traagstMs} ms over ${st.n})`:' (standaard)')+
        ` · groep ${groep?groep.start+(groep.plafond!=null?' (plafond '+groep.plafond+')':''):'niet gemeten'}`,'ok');
      return this.profiel;
    };
    try{
      return (typeof withBus==='function') ? await withBus('verbindprofiel', run, 8000) : await run();
    }catch(e){
      btDiag('Verbindprofiel: koude poort mislukt ('+(e.message||e)+') — ATST 0x'+plStHex(),'warn');
      return null;
    }
  },
  // ── bijsturen tijdens de rit ──
  _venster:[], _laatsteStap:0, _stappen:0, _stapLog:[], _inStil:false, _stilEind:0,
  stappen(){ return this._stappen; },
  stapLog(){ return (this._stapLog||[]).slice(); },
  // Eén verzoek uit de pollronde: ontbrak er een PID die kort geleden nog
  // antwoordde? Synchroon en goedkoop; de ATST-wissel gaat erachteraan.
  noteAntwoord(mist){
    if(demoMode || !connected || !this.profiel || this.profiel.bron==='basis' || _plSt.bron==='handmatig') return;
    // Contact uit: elke PID "mist", maar dat is geen timing (pidlane-contact.js).
    // Bij het begin de rand ervóór terugdraaien, erna even niet tellen (#509).
    if(window.PLContact && PLContact.stil()){ this.stilteBegin(Date.now()); return; }
    if(this._inStil){ this._inStil=false; this._stilEind=Date.now(); }
    if(plStNaContact(this._stilEind, Date.now())){ this._venster=[]; return; }
    // Net terug uit de achtergrond: ook geen timing (#509). Wat er vóór de
    // achtergrond in het venster stond, hoort niet bij wat erna komt.
    if(plStNaAchtergrond(window.PLAchtergrond, Date.now())){ this._venster=[]; return; }
    this._venster.push(!!mist);
    if(this._venster.length>ST_VENSTER) this._venster.shift();
    if(!plStMoetOmhoog(this._venster, Date.now(), this._laatsteStap)) return;
    const nieuw=plStVolgende(_plSt.hex);
    const n=this._venster.filter(Boolean).length;
    this._venster=[]; this._laatsteStap=Date.now();
    if(!nieuw){ btDiag('🔧 ATST staat al op de top (0x'+_plSt.hex+') en toch ontbreken antwoorden ('+n+' van '+ST_VENSTER+') — dit is geen timing meer','warn'); return; }
    const oud=_plSt.hex;
    this._stappen++;
    let _achtS=null;
    try{ const lp0=window.PLAchtergrond && PLAchtergrond.laatste ? PLAchtergrond.laatste() : null; _achtS=lp0&&lp0.tot ? Math.round((Date.now()-lp0.tot)/1000) : null; }
    catch(e){ console.warn('PLAchtergrond niet leesbaar bij een ATST-stap (#509)', e); }
    (this._stapLog||(this._stapLog=[])).push({ t:this._laatsteStap, oud, nieuw, bron:_plSt.bron, achtergrondSindsS:_achtS });
    _plSt={ hex:nieuw, ms:parseInt(nieuw,16)*4, bron:'bijgestuurd', traagstMs:_plSt.traagstMs, refMs:_plSt.refMs, n:_plSt.n };
    this.profiel.st=Object.assign({}, _plSt);
    btDiag(`🔧 ATST bijgestuurd 0x${oud} → 0x${nieuw} (${_plSt.ms} ms): ${n} van de laatste ${ST_VENSTER} verzoeken misten een PID die kort geleden nog antwoordde`,'warn');
    // Naar D1 (#509): tot 24-10-2026 stond dit alleen in het BT-log op de
    // telefoon, en was de vraag "kwam dit na Maps?" alleen met de hand te
    // beantwoorden. Nu staat het naast de contact- en connect-regels.
    try{
      const lp=window.PLAchtergrond && PLAchtergrond.laatste ? PLAchtergrond.laatste() : null;
      if(typeof logToSheets==='function') logToSheets('verbind', `ATST bijgestuurd 0x${oud} → 0x${nieuw}`, { missers:n, venster:ST_VENSTER, achtergrondSindsS: lp&&lp.tot ? Math.round((Date.now()-lp.tot)/1000) : null, achtergrondS: lp ? lp.s : null });
    }catch(e){ console.warn('ATST-bijsturing niet naar D1 — #509 ziet hem niet', e); }
    Promise.resolve(sendCmd('ATST'+nieuw,1500)).catch(e=>btDiag('ATST bijsturen: adapter niet bijgewerkt ('+(e.message||e)+')','warn'));
    // Bewust niet bewaren (#414): bijsturen geldt voor deze verbinding. In het
    // geheugen werd het de bodem van de volgende, en zo klom de ATST blijvend.
  },
  // Begin van een contactstilte: de rand ervóór terugdraaien, één keer per
  // stilte. Ook vanuit plStilteTerug (de contactkern), niet alleen vanuit de
  // volgende pollronde: kwam er in de stilte geen ronde langs, dan bleef de
  // stap staan en telde hij mee (#509, rit 22-11-2026, derde contact uit).
  stilteBegin(nu){
    if(this._inStil) return;
    this._inStil=true;
    this._randTerug(nu||Date.now());
  },
  // De stappen in de rand vóór een stilte waren een uitlopende motor, geen
  // timing (#509): terug naar de stand ervóór, en ze tellen niet meer mee.
  _randTerug(nu){
    const r=plStRandTerug(this._stapLog, nu, ST_RAND_VOOR_MS);
    if(!r || _plSt.bron==='handmatig') return;
    this._stapLog=this._stapLog.slice(0, this._stapLog.length-r.n);
    this._stappen=Math.max(0, this._stappen-r.n);
    this._laatsteStap=this._stapLog.length ? this._stapLog[this._stapLog.length-1].t : 0;
    this._venster=[];
    const oud=_plSt.hex;
    _plSt=Object.assign({}, _plSt, { hex:r.hex, ms:parseInt(r.hex,16)*4, bron:r.bron||_plSt.bron });
    if(this.profiel) this.profiel.st=Object.assign({}, _plSt);
    btDiag(`🔧 ATST terug 0x${oud} → 0x${r.hex}: ${r.n} stap(pen) vlak vóór contact uit`,'info');
    try{ if(typeof logToSheets==='function') logToSheets('verbind', `ATST terug 0x${oud} → 0x${r.hex} (rand van contact uit)`, { stappen:r.n }); }
    catch(e){ console.warn('ATST-terugdraai niet naar D1 — #509 ziet hem niet', e); }
    // De contactkern kan hem al teruggezet hebben (stTerug); dan niet nog eens sturen.
    if(oud!==r.hex) Promise.resolve(sendCmd('ATST'+r.hex,1500)).catch(e=>btDiag('ATST terugdraaien: adapter niet bijgewerkt ('+(e.message||e)+')','warn'));
  },
  // Terug naar de ATST van vóór de stilte (pidlane-contact.js). Wat in de
  // eerste seconde van een contact-uit werd bijgestuurd, was geen timing.
  stTerug(hex){
    if(!hex || hex===_plSt.hex || _plSt.bron==='handmatig') return false;
    const oud=_plSt.hex;
    _plSt=Object.assign({}, _plSt, { hex, ms:parseInt(hex,16)*4 });
    if(this.profiel) this.profiel.st=Object.assign({}, _plSt);
    this._venster=[];
    btDiag(`🔧 ATST terug 0x${oud} → 0x${hex}: bijgestuurd tijdens een stille ECU (contact uit)`,'info');
    Promise.resolve(sendCmd('ATST'+hex,1500)).catch(e=>btDiag('ATST terugzetten: adapter niet bijgewerkt ('+(e.message||e)+')','warn'));
    return true;
  },
  // ── met de hand ──
  _gemeten:null,
  handStand(){ return _plHandLees(); },
  protocollen(){ return PL_PROTOCOLLEN.slice(); },
  // Wat er nu in de adapter staat, voor het paneel.
  nu(){ return { st:_plSt.hex, stMs:_plSt.ms||parseInt(_plSt.hex,16)*4, stBron:_plSt.bron, at:_plAt,
                 proto:String((typeof selectedNetwork!=='undefined'&&selectedNetwork&&selectedNetwork.id)||'?') }; },
  async _handToepassen(){
    const h=_plHandLees();
    if(h.st){ _plSt={ hex:h.st, ms:parseInt(h.st,16)*4, bron:'handmatig' }; await sendCmd('ATST'+h.st,1500); }
    if(h.at){ _plAt=h.at; await sendCmd('ATAT'+h.at,1500); }
    if(this.profiel){ this.profiel.st=Object.assign({}, _plSt); }
    if(h.st||h.at) btDiag('✋ Verbinding met de hand: '+(h.st?'ATST 0x'+h.st+' ':'')+(h.at?'ATAT'+h.at:''),'info');
  },
  // Eén instelling zetten. Onder het busslot, zodat er geen poll tussen komt.
  async zetHand(veld, waarde){
    if(!connected || demoMode) return { ok:false, reden:'niet verbonden met een auto' };
    const h=_plHandLees(); h[veld]=waarde;
    const schoon=plHandSchoon(h);
    if(schoon[veld]==null) return { ok:false, reden:'ongeldige waarde '+waarde };
    if(veld==='proto') return this.zetProtocol(schoon.proto);
    try{ localStorage.setItem(PL_HAND_SLEUTEL, JSON.stringify(schoon)); }
    catch(e){ btDiag('Handmatige keuze niet bewaard ('+(e.message||e)+') — geldt alleen deze verbinding','warn'); }
    const run=()=>this._handToepassen();
    try{ (typeof withBus==='function') ? await withBus('verbind-hand', run, 8000) : await run(); }
    catch(e){ return { ok:false, reden:e.message||String(e) }; }
    return { ok:true };
  },
  // Protocol wisselen, en alleen houden als de auto erop antwoordt. Anders
  // terug naar wat er stond: een verkeerd protocol is een stille bus, en dat
  // ziet eruit als een auto zonder sensoren.
  async zetProtocol(id){
    const oud=String((typeof selectedNetwork!=='undefined'&&selectedNetwork&&selectedNetwork.id)||'0').replace(/^A/,'')||'0';
    const run=async()=>{
      await sendCmd('ATSP'+id,1500);
      await delay(200);
      const r=await sendCmd('0100',12000);
      const ok=r && /41\s*00/.test(r) && !/UNABLE|ERROR|STOPPED|NO DATA/i.test(r);
      if(!ok){
        await sendCmd('ATSP'+oud,1500); await delay(200);
        try{ await sendCmd('0100',12000); }catch(e){ btDiag('Terugzetten protocol: 0100 faalde ('+(e.message||e)+')','warn'); }
        return { ok:false, reden:'de auto antwoordt niet op protocol '+id+' — terug naar '+oud };
      }
      let nieuw=id;
      try{ nieuw=_schoonProtocolId((await sendCmd('ATDPN',1500)).replace(/[^0-9A-Fa-f]/g,''))||id; }
      catch(e){ btDiag('ATDPN na protocolwissel faalde ('+(e.message||e)+') — ATSP-keuze wordt aangenomen','warn'); }
      try{ if(typeof selectedNetwork!=='undefined' && selectedNetwork) selectedNetwork.id=nieuw; else window.selectedNetwork={ id:nieuw, name:'protocol '+nieuw }; }
      catch(e){ console.warn('selectedNetwork niet bijgewerkt', e); }
      if(id!=='0') _onthoudProtocol(nieuw);
      const h=_plHandLees(); if(id==='0') delete h.proto; else h.proto=id;
      try{ localStorage.setItem(PL_HAND_SLEUTEL, JSON.stringify(h)); }catch(e){ btDiag('Protocolkeuze niet bewaard ('+(e.message||e)+')','warn'); }
      try{ if(window.PLLoad && PLLoad.herstelNaProtocolLock) PLLoad.herstelNaProtocolLock(); }
      catch(e){ console.warn('herstelNaProtocolLock mislukt', e); }
      btDiag('✋ Protocol met de hand: '+id+' → actief '+nieuw,'ok');
      return { ok:true, actief:nieuw };
    };
    try{ return (typeof withBus==='function') ? await withBus('verbind-hand', run, 15000) : await run(); }
    catch(e){ return { ok:false, reden:e.message||String(e) }; }
  },
  // Alles terug naar de automaat: de gemeten ATST, ATAT1. Het protocol blijft
  // wat er werkt; een herverbinding detecteert opnieuw.
  async handWis(){
    try{ localStorage.removeItem(PL_HAND_SLEUTEL); }catch(e){ console.warn('Handmatige verbinding niet gewist', e); }
    if(!connected || demoMode) return;
    _plSt=this._gemeten ? Object.assign({}, this._gemeten) : { hex:ST_STANDAARD_HEX, bron:'standaard' };
    _plAt='1';
    if(this.profiel) this.profiel.st=Object.assign({}, _plSt);
    const run=async()=>{ await sendCmd('ATST'+_plSt.hex,1500); await sendCmd('ATAT1',1500); };
    try{ (typeof withBus==='function') ? await withBus('verbind-hand', run, 8000) : await run(); }
    catch(e){ btDiag('Terug naar automaat: adapter niet bijgewerkt ('+(e.message||e)+')','warn'); }
    btDiag('🤖 Verbinding terug naar de automaat: ATST 0x'+_plSt.hex+', ATAT1','info');
  },
  // Na het VIN: het geheugen raadplegen. Verhoogt ATST hoogstens, zie
  // plStUitGeheugen. Raakt de groep niet: die is net gemeten.
  async naVin(vin){
    if(demoMode || !this.profiel || this.profiel.bron==='basis' || typeof vinProfileKey!=='function') return;
    let bewaard=null;
    try{ const r=localStorage.getItem(vinProfileKey(vin)); bewaard=r?(JSON.parse(r).verbind||null):null; }
    catch(e){ btDiag('Verbindprofiel: bewaard profiel onleesbaar ('+(e.message||e)+')','warn'); return; }
    if(_plSt.bron==='handmatig') return;   // met de hand gezet: de hand wint
    const g=plStUitGeheugen(_plSt, bewaard, this.profiel.protocol.id, this.profiel.adapter);
    if(!g) return;
    _plSt=g;
    this.profiel.st=Object.assign({}, g);
    await sendCmd('ATST'+g.hex,1500);
    btDiag(`🔧 Verbindprofiel: ATST naar 0x${g.hex} (${g.ms} ms) — deze auto had die ruimte de vorige keer nodig`,'info');
  },
  // In het bestaande voertuigprofiel bijschrijven. Na saveVinProfile(), dat het
  // profiel zonder dit veld opnieuw opbouwt.
  bewaar(vin){
    if(demoMode || !this.profiel || this.profiel.bron==='basis' || typeof vinProfileKey!=='function') return;
    try{
      const k=vinProfileKey(vin), r=localStorage.getItem(k);
      if(!r) return;                       // geen voertuigprofiel: dan ook geen geheugen
      const prof=JSON.parse(r);
      prof.verbind=plVerbindVoorGeheugen(this.profiel, this._gemeten, prof.verbind);
      localStorage.setItem(k, JSON.stringify(prof));
    }catch(e){ btDiag('Verbindprofiel niet bewaard: '+(e.message||e),'warn'); }
  },
  // Eén record per verbinding naar D1, onder het pseudoniem. Nooit de VIN of
  // het kenteken: de VIN gaat door _vlVinPseudoniem() zoals elk uitgaand pad.
  async oogst(vin){
    const gen=window._btGen||0;
    if(demoMode || !this.profiel || this.profiel.bron==='basis' || this._oogstGen===gen) return;
    if(typeof window.plFetch!=='function' || typeof _vlVinPseudoniem!=='function') return;
    this._oogstGen=gen;
    try{
      const p=this.profiel, schoon=String(vin||'').toUpperCase();
      const rec={
        vin_pseudo: schoon.length===17 ? await _vlVinPseudoniem(schoon) : null,
        wmi: schoon.length===17 ? schoon.slice(0,3) : null,
        merk:String(vehicleInfo.merk||''), model:String(vehicleInfo.model||''),
        jaar:String(vehicleInfo.year||''), brandstof:String(vehicleInfo.brandstof||''),
        adapter:p.adapter, protocol:p.protocol.id, bits:p.protocol.bits,
        st_hex:p.st.hex, st_ms:p.st.ms||null, traagst_ms:p.st.traagstMs||null, st_bron:p.st.bron,
        groep:p.groep?p.groep.start:null, groep_plafond:p.groep?p.groep.plafond:null,
        pids_ondersteund:(typeof supportedPIDs!=='undefined'&&supportedPIDs)?supportedPIDs.size:null,
        reads_per_sec:(typeof _connSpeed!=='undefined'&&_connSpeed)?_connSpeed.readsPerSec:null
      };
      const res=await window.plFetch('/verbind/profiel',{ method:'POST', json:rec });
      if(!res || !res.ok) btDiag('Verbindprofiel niet naar de kennisbank: HTTP '+(res?res.status:'?'),'warn');
    }catch(e){ btDiag('Verbindprofiel niet naar de kennisbank: '+(e.message||e),'warn'); }
  }
};
window.PLVerbind=PLVerbind;

// ── BLUETOOTH SEND/RECEIVE ──
// opts.herstelProtocol : vergrendel na de init het eerder gedetecteerde
//                        protocol i.p.v. ATSP0. Gebruikt door het
//                        herverbindpad, niet door de eerste verbinding.
async function initELM327(opts){
  const _herstel = !!(opts && opts.herstelProtocol);
  await _metElmBus(async()=>{
    btDiag('ELM327 initialiseren...','proto');

    // Stap 1: Warm start — ATWS ipv ATZ!
    // ATZ is een volledige hardware reset die op OBDLink (STN chip) ook de
    // Bluetooth module reset → SPP socket sterft stil. ATWS reset alleen de
    // ELM327 interpreter en houdt de BT verbinding in leven.
    // De rustige stand doet via BLE wél ATZ, zoals andere apps: dat is geen MX+.
    // Herstel halverwege neemt geen nieuwe keuze over: dat mengt twee standen.
    const _basis=_herstel ? PLBasis.actief() : PLBasis.neemOver();
    if(_basis && PLBasis.ble()) await _elmSend('ATZ',3000); else await _elmSend('ATWS');
    await delay(1000); // ELM327 heeft tijd nodig na reset
    btDiag(_basis && PLBasis.ble()?'ATZ reset gedaan (rustige stand)':'ATWS warm start OK','ok');

    // Stap 2: Basisinstellingen
    await _elmSend('ATE0');  // Echo uit
    await _elmSend('ATL0');  // Linefeeds uit
    await _elmSend('ATS0');  // Spaties uit
    await _elmSend('ATH0');  // Headers uit (standaard)
    if(!_herstel) await PLBasis.leesFirmware(_elmSend);
    await _elmSend('ATAT'+plAtStand()); // Adaptive timing — 1, tenzij met de hand anders gezet (#394)
    // Het plafond komt uit het verbindprofiel (#388). Vóór de eerste meting
    // van deze verbinding is dat 64 (400 ms), het oude vaste getal; na de
    // koude poort is het wat deze auto en deze adapter nodig bleken te hebben.
    // Een herverbinding houdt dus de gemeten waarde in plaats van terug te
    // vallen op 400 ms.
    // Een nieuwe verbinding kan een andere auto zijn: dan eerst weer het
    // vertrekpunt. Een kort plafond van de vorige auto zou de protocoldetectie
    // hieronder kunnen afkappen. Alleen het herverbindpad houdt de meting.
    if(!_herstel || _basis) PLVerbind.vergeet();
    if(_basis) _plSt={ hex:BASIS_ST_HEX, ms:200, bron:'basis' };
    await _elmSend('ATST'+plStHex());

    // Stap 3: Protocol instellen
    const _proto = _herstel ? _bekendProtocolId() : null;
    if(_proto){
      // Herverbinding met een bekend protocol: direct vergrendelen. Scheelt de
      // volledige SEARCHING-cyclus bij élk volgend commando.
      await _elmSend('ATSP'+_proto);
      await delay(200);

      // Verifiëren dat de adapter de vergrendeling ook echt overnam. ATDPN
      // kost ~60ms en geeft in het log harde zekerheid i.p.v. een aanname.
      let _bevestigd='';
      try{
        _bevestigd=(await _elmSend('ATDPN')).replace(/[^0-9A-Fa-f]/g,'').trim().toUpperCase();
      }catch(e){ /* stil: bevestiging via ATDPN is extra zekerheid, geen voorwaarde */ }
      if(_bevestigd && _bevestigd.replace(/^A/,'') === _proto.replace(/^A/,'')){
        btDiag(`Protocol opnieuw vergrendeld: ${_proto} (bevestigd via ATDPN)`,'ok');
      }else if(_bevestigd){
        // Adapter zegt iets anders. Alleen ATSP0 sturen was hier de val: het
        // herverbindpad gaat NIET door naar scanNetworks(), dus de adapter
        // bleef in zoekmodus staan en élk volgend commando deed opnieuw
        // "SEARCHING..." — precies de 8,8 minuten over 101 commando's uit het
        // veldlog van 4-8, veroorzaakt door de fix die dat moest voorkomen.
        // Nu: terug naar AUTO én de detectie hier zelf afmaken, zodat de
        // adapter vergrendeld achterblijft in plaats van zoekend.
        btDiag(`Protocolvergrendeling week af (gevraagd ${_proto}, kreeg ${_bevestigd}) — terug naar AUTO`,'warn');
        try{ localStorage.removeItem('pl_proto_id'); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }   // fout onthouden protocol niet nóg eens proberen
        await _elmSend('ATSP0');
        await delay(200);
        // 0100 dwingt de automatische detectie af; ruime timeout want dit is
        // precies het commando dat de SEARCHING-cyclus doorloopt.
        let _det='';
        try{ _det=await _elmSend('0100', 12000); }
        catch(e){ /* stil: hier wordt juist getest OF de bus antwoordt */ }
        if(_det && /41/.test(_det) && !/UNABLE|ERROR|STOPPED|NO DATA/i.test(_det)){
          let _nieuw='';
          try{ _nieuw=_schoonProtocolId((await _elmSend('ATDPN')).replace(/[^0-9A-Fa-f]/g,'')); }
          catch(e){ /* stil: protocolnummer opvragen mag mislukken, dan blijft de oude staan */ }
          if(_nieuw){
            _onthoudProtocol(_nieuw);
            // ÓÓK selectedNetwork bijwerken: _bekendProtocolId() geeft daar
            // voorrang aan boven localStorage. Zonder deze regel wist de
            // opslag het goede id en probeerde de volgende herverbinding
            // alsnog het foute — de fix die zichzelf overslaat.
            try{ if(selectedNetwork) selectedNetwork.id=_nieuw; }
            catch(e){ /* stil: selectedNetwork kan al opgeruimd zijn */ }
            btDiag(`Protocol opnieuw gedetecteerd na afwijking: ${_nieuw} — vergrendeld`,'ok');
          }else{
            btDiag('Detectie gelukt maar ATDPN gaf geen bruikbaar id — AUTO aangehouden','warn');
          }
        }else{
          btDiag('Herdetectie na afwijking gaf geen antwoord — AUTO aangehouden','warn');
        }
      }else{
        btDiag(`Protocol ${_proto} gestuurd, ATDPN gaf geen antwoord — voorlopig aangehouden`,'warn');
      }

      // De regelkringen hebben zich aangepast aan een bus die traag léék.
      // Nu de oorzaak weg is: budget en multi-PID meteen terugzetten, anders
      // blijft de app minutenlang onnodig in een lage stand hangen.
      try{ if(window.PLLoad&&PLLoad.herstelNaProtocolLock) PLLoad.herstelNaProtocolLock(); }
      catch(e){ btDiag('PLLoad herstellen na protocol-lock mislukt — het pollbudget kan laag blijven hangen: '+(e.message||e),'warn'); }
    }else{
      // Koude start (of geen bekend protocol): AUTO, scanNetworks() detecteert.
      await _elmSend('ATSP0');
      await delay(200);
    }

    btDiag(_proto?'ELM327 klaar — protocol hersteld':'ELM327 klaar — klaar voor protocol detectie','ok');
    log('ELM327 initialisatie klaar','ok');
  });
}

// ── STAP 2: NETWERK SCAN ──
// → PROTOCOLS verplaatst naar pidlane-data.js

// ── STAP 1b — DE KENTEKENPOORT (26-08-2026) ──────────────────────────
// Het kenteken stond op de voertuigkaart, dus ná de volledige discovery. Maar
// het bepaalt merk, model, bouwjaar en brandstof, en dat voedt merkGroep(), de
// DTC-lookup (§14) en de brandstofafhankelijke PID-gates. Achteraf invullen
// betekent dat de discovery draait op een voertuig zonder eigenschappen —
// precies de "Voertuig — mist: model, bouwjaar, brandstof" uit testrun 4.7.
//
// De poort zit in scanNetworks() en niet in de vier transports (SPP, BLE,
// WebSerial, WebBT) die er allemaal op uitkomen: één beslisplek, geen vier
// kopieën die uiteen kunnen lopen.
//
// Overslaan mag en is zichtbaar. Een buitenlands kenteken, een RDW die plat
// ligt of een telefoon zonder bereik mag een diagnose nooit blokkeren; de VIN
// wordt straks alsnog gelezen. Wat NIET meer kan is er ongemerkt langslopen.
let _kentPoortKlaar = false;
function kentPoortReset(){ _kentPoortKlaar = false; }

// Wat de adapter zelf herkende, of null. Apart van discoveredNetworks omdat die
// lijst sinds 26-08 óók de handmatige alternatieven bevat.
let _gedetecteerdProtocol = null;

// Staat de handmatige lijst open? Zie de uitleg boven renderNetworkCards().
// Per scan opnieuw dicht: een volgende auto is een volgend oordeel.
let _protoHandmatigOpen = false;
function protoHandmatigToggle(){
  _protoHandmatigOpen = !_protoHandmatigOpen;
  renderNetworkCards();
}

function toonKentekenStap(){
  ['step1','step2','step3'].forEach(function(id){
    const el=document.getElementById(id); if(el) el.style.display='none';
  });
  const st=document.getElementById('stepKent'); if(st) st.style.display='';
  const inp=document.getElementById('kentWizInput');
  const stat=document.getElementById('kentWizStatus');
  if(stat) stat.textContent='';
  if(inp){
    // Voorvullen met het laatst gebruikte kenteken, maar de gebruiker moet het
    // wél bevestigen. Tot nu toe werd dat kenteken stilzwijgend hergebruikt op
    // élke auto waarmee je verbond — de plaat van gisteren op de auto van nu.
    // Sinds 08-11-2026 uit PLIdentiteit: het kenteken van deze verbinding
    // (alleen bij een hervatting bekend), anders het laatst bevestigde als
    // voorinvulling met "controleer".
    const _id=window.PLIdentiteit;
    const nu=_id ? _id.kenteken() : '';
    const vorig=nu || (_id ? _id.laatst() : '');
    inp.value=vorig;
    if(vorig && stat) stat.textContent='Laatst gebruikt — controleer of dit de auto is waar je nu in zit';
    try{ inp.focus(); inp.select(); }catch(e){ /* stil: focus mag falen op een verborgen veld */ }
    // Opstart (27-10-2026): geen vraag, en ook niet het vorige kenteken — dit
    // kan een andere auto zijn. Het kenteken volgt uit de VIN (PLIdentiteit.naVin).
    if(_kentNaVerbinden()){
      if(inp) inp.value='';
      btDiag((_isOpstart()?'Opstart':'Stil verbinden')+': kentekenstap overgeslagen — het kenteken volgt uit de VIN','info');
      _kentPoortKlaar=true;
      scanNetworks();
      return;
    }
    // PidLane verbindt zelf opnieuw (PLContact): de auto is dezelfde en op het
    // kenteken was al Later gezegd. Niemand tikte, dus hier niet blijven wachten.
    if(!nu && _isHerstel()){
      btDiag('Hervatten ('+window._plHervat.reden+'): zonder kenteken, net als daarvoor','info');
      kentekenOverslaan();
      return;
    }
    // Hervatten: dezelfde auto als een paar minuten geleden, dus niet vragen.
    if(nu && _hervatActief()){
      btDiag('Hervatten ('+window._plHervat.reden+'): kenteken '+vorig+' van de vorige verbinding, zonder te vragen','info');
      // Geen bereik of de RDW ligt plat: dan niet op dit scherm blijven
      // wachten maar overslaan — de VIN komt straks alsnog.
      Promise.resolve(kentekenBevestig()).then(function(){
        if(!_kentPoortKlaar && _hervatActief()){
          btDiag('Hervatten: kenteken opzoeken lukte niet — overgeslagen, de VIN volgt','warn');
          kentekenOverslaan();
        }
      }).catch(function(e){ btDiag('Hervatten: kentekenstap mislukt: '+((e&&e.message)||e),'warn'); });
      return;
    }
  }
  const acts=document.getElementById('connActions');
  if(acts) acts.innerHTML=
    '<button class="mbtn p" id="kentOkBtn" onclick="kentekenBevestig()">'+_btIc('loep')+'Opzoeken en doorgaan</button>'+
    '<button class="mbtn s" onclick="kentekenOverslaan()">Overslaan — geen kenteken</button>';
  btDiag('Kentekenstap — wacht op invoer vóór de protocolscan','info');
}

async function kentekenBevestig(){
  const inp=document.getElementById('kentWizInput');
  const stat=document.getElementById('kentWizStatus');
  const btn=document.getElementById('kentOkBtn');
  const kent=String((inp&&inp.value)||'').replace(/[\s-]/g,'').toUpperCase();
  if(kent.length<4){
    if(stat) stat.textContent='Voer een geldig kenteken in (minimaal 4 tekens)';
    return;
  }
  if(btn){ btn.disabled=true; btn.textContent='Opzoeken...'; }
  let r=null;
  try{
    r=await rdwLookup(false,{kenteken:kent, statusEl:stat});
  }catch(e){
    if(stat) stat.textContent='Opzoeken mislukt: '+(e.message||e);
    btDiag('RDW-opzoeking in de kentekenstap mislukte: '+(e.message||e),'warn');
  }
  if(btn){ btn.disabled=false; btn.innerHTML=_btIc('loep')+'Opzoeken en doorgaan'; }
  if(!r||!r.ok){
    // rdwLookup heeft de reden al in stat gezet (niet gevonden, RDW down,
    // typefout). Niet doorstappen: de gebruiker kan corrigeren of overslaan.
    return;
  }
  _kentPoortKlaar=true;
  await scanNetworks();
}

function kentekenOverslaan(){
  _kentPoortKlaar=true;
  btDiag('Kenteken overgeslagen — merk/model/brandstof komen straks alleen uit de VIN','warn');
  try{ log('Kenteken overgeslagen bij het verbinden','warn'); }catch(e){ /* stil: melding mag de stroom niet breken */ }
  scanNetworks();
}

async function scanNetworks(){
  // Herkent het antwoord op 0100 een protocol? Een '4100' met bitmap, geen
  // foutmelding van de adapter. Hier binnen en niet los: de tests knippen
  // scanNetworks() er als geheel uit.
  const PL_0100_POGINGEN=3;
  const plProtoAntwoordOk=function(r){
    r=String(r||'');
    if(!r || /UNABLE|NO DATA|ERROR|STOPPED|BUSY|BUFFER FULL|\?/.test(r)) return false;
    return /41\s*00/.test(r);
  };
  // De poort. Demo heeft geen echte auto en stelt zijn eigen kenteken in.
  if(!_kentPoortKlaar && !demoMode){ toonKentekenStap(); return; }
  const _sk=document.getElementById('stepKent'); if(_sk) _sk.style.display='none';
  document.getElementById('step1').style.display='none';
  document.getElementById('step2').style.display='';
  document.getElementById('step3').style.display='none';
  document.getElementById('step2Title').textContent='Protocol detecteren...';
  document.getElementById('step2Sub').textContent='Zet contact aan — even geduld (max 15 sec)';
  document.getElementById('networkList').innerHTML='<div class="cv-bezig">Protocol zoeken...</div>';
  document.getElementById('connActions').innerHTML=`<button class="mbtn s" onclick="resetToStep1()">${_btIc('ververs')}Opnieuw beginnen</button>`;
  discoveredNetworks=[];
  _gedetecteerdProtocol=null;
  _protoHandmatigOpen=false;

  // 0100 triggert automatische protocol detectie — kan 3-8 seconden duren
  // Verhoog sendBT timeout tijdelijk naar 12 seconden voor deze stap
  btDiag('Protocol detectie — 0100 sturen (wacht max 12 sec)...','info');
  await sendCmd('ATSP0');
  await delay(300);

  // Stuur 0100 met extra lange timeout (12 sec) via de normale sendCmd —
  // geen aparte readUntil meer, die gaf lege responses
  // Eén verstoord antwoord is geen auto zonder protocol (#614). Een ECU die
  // nog wakker wordt zegt één keer NO DATA, een kloon één keer BUS BUSY; tot
  // 25-10 viel de app dan meteen terug op de handmatige lijst, met CAN 11-bit
  // voorgeselecteerd — bij een 29-bit Fiat 18 van de 39 PIDs. Daarom tot twee
  // keer opnieuw. Een léég antwoord niet: dat is de adapter zelf (#476), en
  // die heeft al 12 s gekost.
  let autoResp='';
  for(let poging=1; poging<=PL_0100_POGINGEN; poging++){
    try{
      autoResp=await sendCmd('0100', 12000);
    }catch(e){ autoResp=''; btDiag('0100 mislukt: '+(e.message||e),'warn'); }
    btDiag(`0100 response${poging>1?' ('+poging+'e poging)':''}: "${autoResp||'(geen)'}"`, 'info');
    if(plProtoAntwoordOk(autoResp) || !autoResp || !String(autoResp).trim()) break;
    if(poging<PL_0100_POGINGEN) await delay(1000);
  }

  if(plProtoAntwoordOk(autoResp)){
    // Succesvol — protocol gevonden
    const protoResp=(await sendCmd('ATDPN')).replace(/[^0-9A-Fa-f]/g,'').trim()||'6';
    const protoName=(await sendCmd('ATDP')).replace(/[>\r\n]/g,'').trim()||'Auto-detected';
    _gedetecteerdProtocol={
      id:protoResp, name:protoName, icon:'✅',
      desc:'Automatisch herkend door ELM327'
    };
    log(`Protocol: ${protoName} (${protoResp})`,'ok');
    btDiag(`Protocol gevonden: ${protoName}`,'ok');
    _onthoudProtocol(protoResp);   // zodat een herverbinding niet terugvalt op AUTO
    _strook(function(S){ S.stap('protocol','ok', protoName); });
    // Inventaris opschonen zodra bekend is wat de auto levert + welk type het is.
    // Heette purgeImplausiblePids(); die functie is in ronde 5b vervangen door
    // herijkPidGate(), maar deze aanroep bleef staan — binnen een stille catch,
    // dus de ReferenceError verdween en het opschonen gebeurde nooit meer.
    try{ herijkPidGate('protocol gevonden'); }
    catch(e){ btDiag('Herijking na protocolvondst mislukt — de PID-zeef draait op oude kennis: '+(e.message||e),'warn'); }
  } else if(_isOpstart() && window.PLOpstart && PLOpstart.herhaalMag(window._plHervat.t)){
    // Opstart (27-10-2026): de app is er vaak eerder dan de motor. Tot een
    // minuut stil opnieuw zoeken voordat er om een protocol gevraagd wordt.
    btDiag('Opstart: nog geen protocol — over '+(PLOpstart.HERHAAL_STAP_MS/1000)+' s opnieuw zoeken','warn');
    await delay(PLOpstart.HERHAAL_STAP_MS);
    return scanNetworks();
  } else if(_hervatActief() && !window._plHervat.herscan){
    // Een automatische herverbinding (08-10-2026): eerst zelf nog één keer
    // zoeken voordat er om een protocol gevraagd wordt. Wie net de stekker
    // terugstak, staat met de motor aan; een adapter die net opstart mist de
    // eerste 0100 soms. Vragen kost een tik tijdens het rijden, en een
    // verkeerde keuze kost de hele verbinding.
    window._plHervat.herscan = true;
    btDiag('Hervatten ('+window._plHervat.reden+'): geen protocol herkend — over 2 s nog één keer zoeken','warn');
    await delay(2000);
    return scanNetworks();
  } else {
    // Geen auto-detect — geen contact of auto reageert niet
    btDiag('Geen auto-detect response — contact aan?','warn');
    // Of de adapter zelf zwijgt (#476): dan is een protocol kiezen zinloos.
    if(typeof plAdapterStil==='function' && plAdapterStil(autoResp, '')){
      let ati='';
      try{ ati=await sendCmd('ATI', 3000); }catch(e){ ati=''; btDiag('ATI na een lege 0100 mislukt: '+(e.message||e),'warn'); }
      btDiag(`ATI na lege 0100: "${ati||'(geen)'}"`, 'info');
      if(plAdapterStil(autoResp, ati)){ toonAdapterStil(); return; }
    }
    if(!autoResp||autoResp.length===0){
      document.getElementById('step2Sub').textContent='Zet contact aan en probeer opnieuw';
    }
  }

  // Het gedetecteerde protocol bovenaan, daarna de handmatige alternatieven uit
  // PROTOCOLS. De opbouw zelf staat als pure functie in pidlane-data.js zodat
  // test-protocolkeuze.js hem zonder DOM kan toetsen.
  discoveredNetworks = (typeof plProtocolLijst==='function')
    ? plProtocolLijst(_gedetecteerdProtocol)
    : (_gedetecteerdProtocol ? [Object.assign({auto:true},_gedetecteerdProtocol)] : []);
  if(discoveredNetworks.length<=1 && _gedetecteerdProtocol)
    btDiag('PROTOCOLS-tabel ontbreekt — alleen het gedetecteerde protocol is kiesbaar','warn');
  renderNetworkCards();
}

/* De adapter zwijgt (#476): geen protocollijst maar wat er wél helpt. Meestal
   staat hij niet op pair of half aan; opnieuw verbinden lost het op. Wie het
   beter weet kan toch zelf een protocol kiezen. */
function toonAdapterStil(){
  _snelUit('adapter antwoordt niet op 0100');
  _strook(function(S){ S.fout('De adapter reageert niet.\nZet hem aan of op pair en tik op Opnieuw.'); });
  btDiag('Adapter reageert niet op 0100 en ATI — geen protocolkeuze, maar opnieuw verbinden','warn');
  document.getElementById('step2Title').textContent='Adapter reageert niet';
  document.getElementById('step2Sub').textContent='Zet de adapter aan of op pair, en verbind opnieuw. Een protocol kiezen helpt hier niet.';
  document.getElementById('networkList').innerHTML='';
  document.getElementById('connActions').innerHTML=
    `<button class="mbtn p" id="btnAdapterOpnieuw" onclick="adapterOpnieuw()">${_btIc('stekker')}Opnieuw verbinden</button>`+
    `<button class="mbtn s" onclick="adapterTochKiezen()">Toch zelf een protocol kiezen</button>`+
    `<button class="mbtn s" onclick="resetToStep1()">${_btIc('terug')}Terug</button>`;
}
function adapterTochKiezen(){
  discoveredNetworks = (typeof plProtocolLijst==='function') ? plProtocolLijst(null) : [];
  renderNetworkCards();
}
async function _plVerbindingDicht(){
  connected=false;
  try{ stopPoll(); }catch(e){ btDiag('Pollus stoppen mislukt: '+(e.message||e),'warn'); }
  try{ PLBus.breek('verbinden gestopt'); }catch(e){ window._pollBusy=false; }
  window._btGen = (window._btGen || 0) + 1;   // wat nog in de rij staat is ongeldig
  try{ if(window._sppConn) await window._sppConn.spp.disconnect({address:window._sppConn.address}); }
  catch(e){ btDiag('Socket sluiten mislukt (kan al weg zijn): '+(e.message||e),'warn'); }
  try{ if(window._bleConn) await window._bleConn.ble?.disconnect?.(window._bleConn.id); }
  catch(e){ btDiag('BLE sluiten mislukt (kan al weg zijn): '+(e.message||e),'warn'); }
  try{ if(window._webSerialWrite && typeof disconnectWebSerial==='function') await disconnectWebSerial(); }
  catch(e){ btDiag('Web Serial sluiten mislukt: '+(e.message||e),'warn'); }
  webBtDicht();
  window._sppConn=null; window._bleConn=null;
  try{ if(typeof setConn==='function') setConn(false); }catch(e){ btDiag('Verbindingsstand niet bijgewerkt: '+(e.message||e),'warn'); }
}
/* De knop Stoppen in de strook. Geen herverbinden na een herlaad: dit is
   bewust stoppen, net als Verbreken (pl_autoconn weg). */
async function plVerbindStop(){
  _plGestopt = _plPoging;
  window._plHervat = null;
  try{ localStorage.removeItem('pl_autoconn'); }
  catch(e){ btDiag('Herverbindvlag niet gewist: '+(e.message||e),'warn'); }
  try{ const ov=document.getElementById('connOv'); if(ov) ov.classList.add('hidden'); }
  catch(e){ btDiag('Verbindscherm niet gesloten: '+(e.message||e),'warn'); }
  try{ if(window.PLStrook) PLStrook.sluit(); }
  catch(e){ btDiag('Strook niet gesloten: '+(e.message||e),'warn'); }
  btDiag('Verbinden gestopt door de klant','warn');
  await _plVerbindingDicht();
  return true;
}
window.plVerbindStop=plVerbindStop;
window.plPogingGestopt=plPogingGestopt;

async function adapterOpnieuw(){
  btDiag('Opnieuw verbinden na een zwijgende adapter: socket dicht en opnieuw open','info');
  try{ if(window._sppConn) await window._sppConn.spp.disconnect({address:window._sppConn.address}); }
  catch(e){ btDiag('Socket sluiten mislukt (kan al weg zijn): '+(e.message||e),'warn'); }
  try{ if(window._bleConn) await window._bleConn.ble?.disconnect?.(window._bleConn.id); }
  catch(e){ btDiag('BLE sluiten mislukt (kan al weg zijn): '+(e.message||e),'warn'); }
  try{ if(window._webSerialWrite && typeof disconnectWebSerial==='function') await disconnectWebSerial(); }
  catch(e){ btDiag('Web Serial sluiten mislukt: '+(e.message||e),'warn'); }
  webBtDicht();
  window._sppConn=null; window._bleConn=null;
  resetToStep1();
  return connectSerial();
}

function renderNetworkCards(){
  // 26-08-2026 — GEEN AUTOMATISCHE DOORSTAP MEER. Hier stond: bij precies één
  // netwerk niet laten kiezen maar na 1,5 s vanzelf startDiscovery() aanroepen.
  // Omdat scanNetworks() er altijd precies één in de lijst zette, kwam de
  // gebruiker dus nooit aan een keuze toe — het protocol was al vergrendeld
  // (ATSP) voor je het scherm had gelezen, en zat de detectie ernaast dan was
  // de enige uitweg opnieuw beginnen. De adapter doet nog steeds het voorwerk
  // en zijn vondst staat bovenaan en voorgeselecteerd; de bevestiging is nu
  // van de gebruiker.
  //
  // 30-08-2026 (issue #59) — die keuze werd te duur betaald. Alle negen
  // protocollen stonden onder elkaar, dus het scherm was ruim twee keer een
  // telefoonhoogte lang en de knoppen eronder waren onbereikbaar zonder
  // scrollen. Terwijl in verreweg de meeste gevallen de bovenste kaart al het
  // antwoord is. Nu staat alleen de vondst in beeld, met eronder één knop die
  // de handmatige lijst openklapt. De keuze is dus nog steeds van de
  // gebruiker, alleen niet meer op zijn kosten.
  //
  // Herkende de adapter niets, dan is die lijst het enige wat er te zien is
  // en staat hij meteen open — een dichtgeklapte lijst zou daar een lege
  // pagina zijn.
  const auto=discoveredNetworks.filter(function(n){ return n.auto; });
  const heeftAuto=auto.length>0;
  const handmatig=discoveredNetworks.filter(function(n){ return n.handmatig; });
  const lijstOpen=_protoHandmatigOpen || !heeftAuto;

  document.getElementById('step2Title').textContent=
    !discoveredNetworks.length ? 'Geen protocol gevonden' :
    heeftAuto ? 'Protocol herkend' : 'Kies het protocol handmatig';
  document.getElementById('step2Sub').textContent=
    !discoveredNetworks.length ? 'Controleer verbinding en contact' :
    heeftAuto ? 'Bevestig de herkenning, of kies zelf een ander protocol'
              // De oorzaak staat sinds 15-10-2026 als kaart bovenaan de lijst
              // (#protoContactHint): als grijze ondertitel las niemand hem.
              : 'Niets herkend — kijk eerst hieronder';

  const list=document.getElementById('networkList');
  list.innerHTML='';

  if(discoveredNetworks.length===0){
    list.innerHTML=`
      <div class="cv-geen">
        Geen protocol gevonden.<br>
        <small>Controleer of contact aan staat en adapter goed zit.</small>
      </div>`;
    document.getElementById('connActions').innerHTML=`
      <button class="mbtn p" onclick="scanNetworks()">${_btIc('ververs')}Opnieuw scannen</button>
      <button class="mbtn s" onclick="resetToStep1()">${_btIc('terug')}Terug</button>`;
    return;
  }

  // Mislukte detectie komt meestal doordat het contact uit staat. Handmatig
  // kiezen kan, maar is zelden wat je nodig hebt — dus eerst de oorzaak, groot
  // en bovenaan, dan pas de lijst (15-10-2026, uit het gebruik).
  if(!heeftAuto){
    const hint=document.createElement('div');
    hint.id='protoContactHint';
    hint.className='proto-hint';
    hint.innerHTML='<b>'+_btIc('sleuteltje')+'Waarschijnlijk staat het contact uit</b>'+
      '<span>Draai de sleutel op AAN (of druk op start zonder rem) — de motor hoeft niet te draaien. Tik daarna op Opnieuw scannen.</span>'+
      '<small>Lukt het dan nog niet, kies hieronder zelf een protocol.</small>';
    list.appendChild(hint);
  }

  // Wat er getekend wordt: de vondst altijd, de handmatige lijst alleen als
  // hij openstaat. De volgorde blijft die van discoveredNetworks, zodat de
  // voorselectie (index 0) hetzelfde blijft betekenen.
  const zichtbaar=lijstOpen ? discoveredNetworks : auto;

  const kaart=function(net){
    const card=document.createElement('div');
    card.className='network-card'+(net===selectedNetwork?' sel':'');
    card.id='ncard-'+discoveredNetworks.indexOf(net);
    const badge=net.auto
      ? '<div class="network-badge nb-ok">Herkend</div>'
      : '<div class="network-badge">Handmatig</div>';
    card.innerHTML=`
      <span class="cv-rond"></span>
      <div class="cv-kol">
        <div class="network-name">${net.name}</div>
        <div class="network-desc">${net.desc}</div>
      </div>
      ${badge}`;
    card.onclick=()=>{
      document.querySelectorAll('.network-card').forEach(c=>c.classList.remove('sel'));
      card.classList.add('sel');
      selectedNetwork=net;
      updateNetworkBtn(net);
    };
    return card;
  };

  // De voorselectie: wat de gebruiker al koos zolang dat nog in beeld staat,
  // anders de eerste zichtbare kaart. Zonder deze regel bleef na het
  // dichtklappen een handmatig protocol geselecteerd dat nergens meer stond —
  // de knop onderin zei dan iets anders dan het scherm liet zien.
  if(zichtbaar.indexOf(selectedNetwork)<0) selectedNetwork=zichtbaar[0];

  zichtbaar.forEach(function(net,i){
    // Kopje boven het handmatige deel, zodat "herkend" en "zelf kiezen" niet
    // als één ononderscheiden rij kaarten lezen.
    if(net.handmatig && (i===0 || !zichtbaar[i-1].handmatig)){
      const kop=document.createElement('div');
      kop.className='cv-kopje';
      kop.textContent=heeftAuto?'Of kies handmatig':'Beschikbare protocollen';
      list.appendChild(kop);
    }
    list.appendChild(kaart(net));
  });

  // De knop die de lijst opent. Alleen zinvol als er een vondst is om in te
  // klappen — zonder vondst staat de lijst sowieso open.
  if(heeftAuto && handmatig.length){
    const kn=document.createElement('button');
    kn.type='button';
    kn.id='protoHandmatigBtn';
    kn.className='fc-klein cv-meer';
    kn.textContent=lijstOpen
      ? 'Verberg de handmatige lijst'
      : 'Handmatig kiezen (' + handmatig.length + ' protocollen)';
    kn.onclick=protoHandmatigToggle;
    list.appendChild(kn);
  }

  updateNetworkBtn(selectedNetwork);

  // Hervatten: de adapter herkende het protocol, en dat is wat de vorige
  // verbinding ook gebruikte. Alleen een herkenning gaat vanzelf door; een
  // handmatige keuze blijft van de gebruiker.
  if(heeftAuto && selectedNetwork && selectedNetwork.auto && _hervatActief() && !window._plHervat.protocol){
    window._plHervat.protocol = true;   // één keer: opnieuw tekenen is geen tweede start
    btDiag('Hervatten ('+window._plHervat.reden+'): herkend protocol '+String(selectedNetwork.name||'')+' zonder te vragen','info');
    startDiscovery();
  } else if(!(window._plHervat && window._plHervat.protocol)){
    _snelUit('protocol niet herkend');
  }
}

function updateNetworkBtn(net){
  const handmatig=net&&net.handmatig;
  const kiesKnop=`<button class="mbtn ${_gedetecteerdProtocol?'p':'s'}" onclick="startDiscovery()">${_btIc(handmatig?'tandwiel':'vink')}${handmatig?'Forceer':'Gebruik'}: ${String(net.name||'').slice(0,28)}</button>`;
  const scanKnop=`<button class="mbtn ${_gedetecteerdProtocol?'s':'p'}" onclick="scanNetworks()">${_btIc('ververs')}Opnieuw scannen</button>`;
  // Herkende de adapter niets, dan is opnieuw scannen (na het contact aanzetten)
  // vrijwel altijd het juiste vervolg en handmatig forceren de uitzondering.
  // Dan staat die knop dus vooraan, en niet andersom.
  document.getElementById('connActions').innerHTML=
    _gedetecteerdProtocol ? kiesKnop+scanKnop : scanKnop+kiesKnop;
}

function resetToStep1(){
  // Terug naar het begin betekent ook: de kentekenpoort weer scherp. Een
  // volgende verbinding kan een andere auto zijn.
  kentPoortReset();
  const _sk=document.getElementById('stepKent'); if(_sk) _sk.style.display='none';
  document.getElementById('step1').style.display='';
  document.getElementById('step2').style.display='none';
  document.getElementById('step3').style.display='none';
  document.getElementById('connActions').innerHTML=`
    <button class="mbtn p" id="btnConnect">${_btIc('stekker')}Verbinden via Bluetooth</button>
    <button class="mbtn s" id="btnDemo">${_btIc('start')}Probeer demo</button>
    <button class="mbtn s" data-pl="zonder" onclick="PLZonder.verder()">${_btIc('auto')}Zonder adapter</button>
    <button class="mbtn s" data-pl="expertdeel" onclick="PLNav.expert('deel')">${_btIc('zender')}Laat iemand meekijken</button>
    <button class="mbtn s" data-pl="expertjoin" onclick="PLRemote.openExpert()">${_btIc('kijker')}Meekijken met een sessie (voor de expert)</button>`;
  // Scoped bedraden: er bestaat óók een #btnConnect/#btnDemo op de hub
  // (dubbele id) — getElementById pakt de eerste en liet deze knoppen dood.
  const _ca=document.getElementById('connActions');
  _ca.querySelector('#btnConnect').onclick=()=>connectSerial();
  _ca.querySelector('#btnDemo').onclick=()=>startDemo();
}

// ── STAP 3: PID DISCOVERY + VIN ──
/* HOORT DEZE RONDE NOG BIJ DE VERBINDING? (#815, 29-12-2026)
   Een sensorronde duurt een halve minuut en kan op het kenteken wachten. Viel
   de verbinding intussen weg, dan liep hij gewoon door en zette aan zijn eind
   "verbonden", startte de pollus en wiste de stand van de nieuwe verbinding.
   Geeft een functie terug die na elke await zegt of het voorbij is. De
   stille SPP-herverbinding (sppReconnectGuard) verhoogt _btGen niet: die
   ronde hoort door te lopen. */
function plRondeVoorbij(){
  const poging=_plPoging, gen=window._btGen||0, demo=demoMode;
  return ()=> _plPoging!==poging || (window._btGen||0)!==gen || demoMode!==demo || !connected;
}

async function startDiscovery(){
  const net=selectedNetwork;
  btDiag(`Discovery start — spp=${!!window._sppConn} demo=${demoMode} connected=${connected} net=${net?.id}`,'info');

  // Zelfherstel: verbinding weg (bijv. via Verbreken-knop)? Automatisch
  // herverbinden op het opgeslagen adres en ELM opnieuw initialiseren.
  if(!window._sppConn&&!window._bleConn&&!window._webBtWrite&&!window._webSerialWrite&&!demoMode){
    btDiag('Geen actieve verbinding bij discovery — automatisch herverbinden...','warn');
    const spp=getSPP();
    const sa=localStorage.getItem('spp_address');
    if(spp&&sa&&PLRoute.gekozen()!=='ble'){
      try{
        window._btGen=(window._btGen||0)+1;
        await spp.connect({address:sa});
        _sppNieuweSocket();
        window._sppConn={spp,address:sa,name:localStorage.getItem('spp_name')||'OBD2-adapter'};
        if(demoMode) plDemoStop(); connected=true; demoMode=false;
        setConn(true);
        btDiag('Herverbonden ✓ — ELM opnieuw initialiseren','ok');
        await initELM327();
      }catch(e){
        btDiag('Automatisch herverbinden mislukt: '+e.message,'err');
        document.getElementById('step3Msg').textContent='Geen verbinding — verbind opnieuw';
        return;
      }
    } else {
      btDiag('Geen opgeslagen adapter-adres — verbind eerst opnieuw','err');
      return;
    }
  }
  // Pas hier: het herverbinden hierboven begint zelf een nieuwe sessie.
  const _voorbij=plRondeVoorbij(), _poging=_plPoging, _gen=window._btGen||0;
  const _weg=()=>{
    if(!_voorbij()) return false;
    btDiag('Sensorronde gestopt: '+(connected?'een nieuwe verbinding nam het over':'de verbinding viel weg'),'warn');
    // Alleen opruimen als er niets nieuws begon: de rest is dan van de ander.
    if(!connected && _plPoging===_poging && (window._btGen||0)===_gen){
      window._plHervat=null;
      if(window.PLStrook && PLStrook.actief()) showConnError('De verbinding viel weg tijdens het klaarzetten.');
      else { _snelScherm(false); resetToStep1(); }
    }
    return true;
  };
  document.getElementById('step1').style.display='none';
  document.getElementById('step2').style.display='none';
  document.getElementById('step3').style.display='';
  document.getElementById('connActions').innerHTML='';
  document.getElementById('step3Msg').textContent=`Netwerk: ${net.name}`;

  const prog=document.getElementById('step3Progress');
  prog.innerHTML='';
  const addProg=(icon,msg)=>{
    const el=document.createElement('div');
    el.className='step-prog';
    el.dataset.s=icon==='vink'?'goed':icon==='info'?'let':'';
    el.innerHTML=`<span class="sp-icon">${_btIc(icon)}</span><span>${msg}</span>`;
    prog.appendChild(el);
    prog.scrollTop=prog.scrollHeight;
  };

  // Stel protocol in
  const protoId=net.id==='?'?'0':net.id;
  await sendCmd('ATSP'+protoId);
  await delay(200);
  if(_weg()) return;
  _onthoudProtocol(protoId);   // herverbindpad kan hier straks op terugvallen
  addProg('vink',`Protocol ingesteld: ${net.name}`);

  // Koude poort (#388): meten wat deze auto en adapter aankunnen vóórdat er
  // ander verkeer de bus op gaat — ook vóór het VIN, dat zelf al een zwaar
  // verzoek is. Zie PLVerbind hierboven en PIDLANE-VERBINDPROFIEL.md.
  if(!demoMode){
    addProg('klok','Verbinding inmeten...');
    const _vp=await PLVerbind.koudePoort(protoId==='0' ? (_bekendProtocolId()||'0') : protoId);   // AUTO gekozen: het gevonden protocol
    if(_vp) addProg('vink',`Ingemeten: ATST ${_vp.st.ms?_vp.st.ms+' ms':'standaard'}${_vp.groep?', groep '+_vp.groep.start:''}`);
    // Eén keer per adapter: wat kan hij echt (#786)? Alleen als de auto net
    // antwoordde, anders keur je een slapende ECU. Mislukken houdt niets op.
    if(_vp && _vp.bron==='gemeten' && window.PLAdapterkeur){
      addProg('loep','Adapter keuren...');
      const _ak=await PLAdapterkeur.bijVerbinden(_vp.protocol.bits);
      if(_ak) addProg('vink',PLAdapterkeur.NIVEAU_TEKST[PLAdapterkeur.niveau(_ak)]);
    }
  }

  if(_weg()) return;
  // VIN uitlezen
  _strook(function(S){ S.stap('protocol','ok'); S.stap('auto','bezig','VIN lezen'); });
  addProg('loep','VIN uitlezen...');
  const vinInfo=await tryReadVIN();
  if(_weg()) return;
  if(vinInfo?.vin){
    try{ await PLVerbind.naVin(vinInfo.vin); }
    catch(e){ btDiag('Verbindprofiel-geheugen overgeslagen: '+(e.message||e),'warn'); }
  }
  // Het kenteken hoort bij de VIN (PLIdentiteit): het bevestigde kenteken
  // van deze VIN, en anders onbekend — nooit dat van de vorige auto. Vóór de
  // brandstofpoort, zodat die het niet hoeft te vragen. Hoogstens 8 s.
  let _kentVin='';
  try{ if(window.PLIdentiteit) _kentVin=PLIdentiteit.naVin(vinInfo?.vin||''); }
  catch(e){ btDiag('Kenteken bij de VIN niet bepaald: '+(e.message||e),'warn'); }
  if(_kentVin){
    try{ await Promise.race([rdwLookup(false,{kenteken:_kentVin}), delay(8000)]); }
    catch(e){ btDiag('Kenteken '+_kentVin+' niet opgezocht bij de RDW: '+(e.message||e),'warn'); }
  }
  if(_weg()) return;
  if(vinInfo?.vin){
    addProg('vink',`VIN: ${vinInfo.vin}`);
    if(vinInfo.merk) addProg('auto',`${vinInfo.merk}${vinInfo.year?' '+vinInfo.year:''}`);
  } else {
    addProg('info','VIN niet beschikbaar (wordt overgeslagen)');
  }

  // ── PID DISCOVERY met fallback strategie ──
  // Gebaseerd op PiOBDII aanpak: per lijn strippen, chained discovery
  supportedPIDs=new Set();
  discoveredPIDDefs=[];
  // Het verbinden loopt: wat erna de selectie zet (PLGarage → de vaste
  // selectie van het voertuig) wacht tot "Verbinding compleet" hieronder.
  window._plVerbindingKlaar=0;

  // ── IDEE 1: bekend voertuig? Laad PID-profiel en sla discovery over ──
  const knownVin = vinInfo?.vin && /^[A-HJ-NPR-Z0-9]{17}$/.test(vinInfo.vin);
  let usedProfile=false;
  if(knownVin && applyVinProfileIfKnown(vinInfo.vin)){
    addProg('start',`Bekend voertuig — ${supportedPIDs.size} PIDs uit profiel (snelle start)`);
    usedProfile=true;
    // Het profiel wordt hier NIET blind vertrouwd. Zie profielTegenSteunbits()
    // in pidlane-rijsituatie.js: op 18-08 bleken 7 van de 62 PIDs in dit
    // profiel door de ECU ontkend te worden, en die stonden er al maanden in.
    // Vier verzoeken, dus de snelle start blijft snel.
    try{
      const weg=await profielTegenSteunbits();
      if(weg) addProg('schoon',`${weg} sensoren verwijderd die deze auto niet ondersteunt`);
      if(profielTegenSteunbits.erbij) addProg('plus',`${profielTegenSteunbits.erbij} sensoren aangevuld die het profiel miste`);
    }catch(e){ btDiag('Steunbitcontrole overgeslagen: '+(e.message||e),'warn'); }
  } else {
    addProg('loep','PIDs ophalen (0100, 0120, 0140...)');
    // Stap 1: probeer discovery via bitmap methode. Een onleesbare bitmap
    // wordt herhaald en zo nodig per PID dichtgemeten (zie plLeesSteunbitmap).
    const _ds = await discoverPIDsBitmap();
    if(_ds && _ds.onleesbaar && _ds.onleesbaar.length)
      addProg('ververs',`${_ds.onleesbaar.length} bitmap(s) onleesbaar — per sensor nagemeten, +${_ds.gemeten} PIDs`);

    // Stap 2: als geen PIDs gevonden → probeer directe PID polling (fallback)
    if(_weg()) return;
    if(supportedPIDs.size===0){
      addProg('info','Bitmap methode gaf 0 PIDs — directe poll fallback');
      btDiag('PID bitmap leeg — directe poll proberen','warn');
      await discoverPIDsDirect();
    }

    // Stap 3: als nog steeds leeg → gebruik ingebouwde standaard set
    if(supportedPIDs.size===0){
      addProg('info','Geen PIDs via polling — standaard set laden');
      btDiag('Geen PIDs gevonden — standaard set gebruiken','warn');
      loadDefaultPIDs();
    }
  }

  if(_weg()) return;
  addProg('vink',`${supportedPIDs.size} PIDs gevonden`);
  buildDiscoveredPIDList();
  addProg('vink',`${discoveredPIDDefs.length} sensoren beschikbaar`);

  // Voertuiggegevens (merk/model/brandstof/motor uit VIN+NHTSA) nu al vastleggen,
  // zódat de gezondheidsscan hieronder het brandstoftype kent en diesel/SCR- of
  // turbo-fantoomsensoren correct kan wegfilteren op een benzineauto.
  // De lookup die hier eventueel start, moet klaar zijn vóór saveVinProfile()
  // verderop. Zie de uitleg bij updateVehicleCard().
  const _rdwBezig = updateVehicleCard(vinInfo);

  // Brandstoftype vaststellen vóórdat de gate erop gaat beslissen. Zie
  // brandstofPoort() in pidlane-voertuigdata.js: eerst kijken of het al
  // bekend is, dan de auto zelf vragen (0151), en pas als laatste de
  // gebruiker om een kenteken. Stond dit er niet, dan draaide de scan
  // hieronder blind en werd het kenteken pas in de wizard gevraagd —
  // ruim ná de beslissingen die het had moeten sturen.
  try{
    if(typeof brandstofPoort === 'function'){
      const bp = await brandstofPoort();
      if(bp && bp.type && bp.type !== 'onbekend') addProg('brandstof', `Brandstof: ${bp.type} (${bp.bron})`);
      else addProg('info', 'Brandstoftype onbekend — sommige sensoren zijn niet te filteren');
    }
  }catch(e){ btDiag('Brandstofpoort overgeslagen: '+(e.message||e), 'warn'); }

  if(_weg()) return;
  // Wachtmoment (10-11-2026): een nieuwe auto zonder kenteken houdt hier
  // stil tot Opzoeken of Later in de strook — vóór Klaarzetten, zodat de RDW-
  // brandstof de scan nog stuurt. Rijdend wacht hij niet (wachtKenteken()).
  let _kentWacht=null;
  _strook(function(S){
    if(window.PLIdentiteit && !PLIdentiteit.bekend()){
      if(_isHerstel()) S.stap('auto','ok', 'zonder kenteken verder');
      else if(typeof S.wachtKenteken==='function') _kentWacht=S.wachtKenteken();
      else S.stap('auto','let', vinInfo?.vin ? 'nieuwe auto — kenteken volgt' : 'geen VIN — kenteken volgt');
    }
    else S.stap('auto','ok', S.autoTekst());
  });
  if(_kentWacht){
    btDiag('Verbinden wacht op het kenteken in de strook','info');
    try{ const _k=await _kentWacht; btDiag('Kentekenstap: '+(_k?'kenteken bevestigd':'zonder kenteken verder'),'info'); }
    catch(e){ btDiag('Kentekenstap mislukt — zonder kenteken verder: '+((e&&e.message)||e),'warn'); }
  }
  if(_weg()) return;
  _strook(function(S){ S.stap('klaar','bezig', supportedPIDs.size+' sensoren nakijken'); });
  // Eerste gezondheidsscan: lees elke PID 1x en beoordeel of die gezond/bij
  // de auto hoort. Ongezonde/dode PIDs worden in de lijst uitgegrijsd.
  //
  // BEKEND VOERTUIG → EERST VRAGEN (2026-08-02)
  // Bij een profiel-start weten we het antwoord al: het oordeel van de vorige
  // keer zit in het profiel. De scan opnieuw draaien kost 30-60s zware bus
  // voor informatie die er al is. Toch niet stilzwijgend overslaan — na een
  // reparatie of een nieuwe sensor wil je juist wél verse meting. Dus vragen.
  // Geen profiel-health beschikbaar (oud profiel van vóór deze wijziging) →
  // gewoon scannen, geen vraag.
  // Rustige stand: geen check van alle sensoren achter elkaar, geen meting van
  // de snelheid. Wat de auto opgeeft geldt, tot de eerste echte meting.
  const _rustig=!!(PLBasis.actief() && window.PLRustig);
  let _slaScanOver=_rustig, _herkanst=0;
  const _ph=(typeof profielHealth==='function')?profielHealth():null;
  if(_rustig){
    btDiag('Rustige stand: sensorcheck en snelheidsmeting overgeslagen','info');
  } else if(usedProfile && _ph && Object.keys(_ph).length && _hervatActief() && !demoMode){
    // Hervatten: het oordeel van een paar minuten geleden staat nog. Een halve
    // minuut zware bus is precies wat je na een crash niet wilt.
    _slaScanOver=true;
    btDiag('Hervatten ('+window._plHervat.reden+'): gezondheidscheck overgeslagen, oordeel uit het profiel','info');
  } else if(usedProfile && _ph && Object.keys(_ph).length && !demoMode && window.PLVoorkeur && PLVoorkeur.scanBekend()!=='vragen'){
    // Mijn voorkeuren: de klant heeft deze vraag al één keer beantwoord.
    _slaScanOver = PLVoorkeur.scanBekend()==='overslaan';
    btDiag('Bekende auto: sensorscan '+(_slaScanOver?'overgeslagen':'gedraaid')+' volgens Mijn voorkeuren','info');
  } else if(usedProfile && _ph && Object.keys(_ph).length && typeof plBevestig==='function' && !demoMode){
    try{
      _slaScanOver = await plBevestig(
        `Dit voertuig is bekend en ${supportedPIDs.size} sensoren zijn al eerder beoordeeld.\n\nDe gezondheidscheck opnieuw draaien duurt ongeveer een halve minuut met zware busbelasting. Overslaan?`,
        'Overslaan', 'Toch scannen', '⚡ Voertuig bekend');
    }catch(e){ _slaScanOver=false; }
  }

  if(_weg()) return;
  if(_rustig){
    PLRustig.sensoren();
    addProg('start','Rustige stand — sensoren worden tijdens het meten beoordeeld');
  } else if(_slaScanOver && typeof healthUitProfiel==='function' && healthUitProfiel(_ph)){
    addProg('start','Gezondheidscheck overgeslagen — oordeel uit profiel');
    // Wat het profiel afkeurde krijgt één herkansing: licht, alleen die PIDs.
    try{
      const _hk = (typeof plHerkansNodata==='function') ? await plHerkansNodata() : 0;
      if(_hk){ _herkanst=_hk; addProg('ververs',`${_hk} sensoren antwoordden alsnog — weer kiesbaar`); }
    }catch(e){ btDiag('Herkansing van afgekeurde sensoren overgeslagen: '+(e.message||e),'warn'); }
  } else {
    // ✕ in de pill breekt de scan af; de flow loopt daarna gewoon door.
    try{showBusyPill('⚡ Hoge busactiviteit — sensoren en voertuig in kaart brengen…',60000,
      ()=>{ try{ healthScanAfbreken(); }
            catch(_){ btDiag('Gezondheidsscan afbreken mislukt: '+(_.message||_),'warn'); } });}
    catch(_){ btDiag('Afbreekknop tonen mislukt: '+(_.message||_),'warn'); }
    await initialHealthScan();
    try{ hideBusyPill(); }
    catch(_){ console.warn('hideBusyPill mislukt: '+(_.message||_)); }
  }

  if(_weg()) return;
  // Connectie-snelheid meten en strategie STIL toepassen (geen popup hier).
  // De strategie-keuze komt pas later in de wizard (na PID-verbetering),
  // niet als losse popup vóór de wizard opent.
  try{
    const _sp=_rustig ? null : await measureConnSpeed(demoMode?0:6);
    if(_rustig) applyStrategy('gebalanceerd');
    else if(_sp && !_voorbij()) applyStrategy(suggestStrategy(_sp));
  }catch(e){ btDiag('Snelheidsmeting overgeslagen: '+e.message,'warn'); }
  if(_weg()) return;

  // ── IDEE 1: nieuw voertuig met verse discovery? Profiel opslaan ──
  // Ook opslaan als we WEL van een profiel startten maar de gebruiker de
  // gezondheidscheck toch liet draaien: dan is er een vers oordeel dat het
  // oude in het profiel hoort te vervangen. Zonder deze tweede voorwaarde
  // bleef een profiel na de allereerste scan voor altijd bevroren.
  /* ── Eerst de RDW-opzoeking afmaken, dan pas opslaan ────────────────
     Wachten kost tijd op het verbindscherm, maar een profiel dat halverwege
     een lookup wordt weggeschreven is maanden fout gebleven zonder dat
     iemand het zag. Liever een paar seconden langer.

     Twaalf seconden is de grens. Daarna is er geen internet of ligt de
     RDW-dienst plat, en dan is doorgaan beter dan blijven staan — maar
     opslaan doen we dán niet: het profiel zou merk, model en brandstof
     missen en dat blijft hangen tot de volgende volle discovery. Er komt
     een aandachtspunt in het voertuigdossier zodat het terug te vinden is.  */
  let _rdwOk = true;
  if(_rdwBezig && typeof _rdwBezig.then === 'function'){
    try{
      const _r = await Promise.race([
        _rdwBezig,
        new Promise(res => setTimeout(() => res({ok:false, reason:'timeout'}), 12000))
      ]);
      _rdwOk = !(_r && _r.ok === false);
      if(!_rdwOk) btDiag('RDW-opzoeking mislukt ('+((_r&&_r.reason)||'onbekend')+') — voertuigprofiel NIET opgeslagen','warn');
    }catch(e){
      _rdwOk = false;
      btDiag('RDW-opzoeking klapte: '+(e.message||e)+' — voertuigprofiel NIET opgeslagen','warn');
    }
  }

  if(_weg()) return;
  if(!_rdwOk){
    try{
      if(typeof plVoertuigLet==='function')
        plVoertuigLet('rdw', 'De kentekenopzoeking lukte niet bij het verbinden. Merk, model en brandstof kunnen onvolledig zijn, en het voertuigprofiel is daarom niet opgeslagen. Vul het kenteken opnieuw in als je online bent.');
    }catch(e){ btDiag('aandachtspunt zetten mislukt: '+(e.message||e),'warn'); }
  } else {
    try{ if(typeof plVoertuigLet==='function') plVoertuigLet('rdw', null); }
    catch(e){ console.warn('Aandachtspunt opheffen mislukt: '+(e.message||e)); }
  }

  if(knownVin && supportedPIDs.size>0 && _rdwOk && (!usedProfile || !_slaScanOver || _herkanst)) saveVinProfile(vinInfo.vin);
  // Na saveVinProfile(): dat bouwt het profiel opnieuw op zonder dit veld.
  if(knownVin) PLVerbind.bewaar(vinInfo.vin);
  PLVerbind.oogst(knownVin?vinInfo.vin:'');   // niet afwachten: de kennisbank mag de flow niet ophouden
  // Nieuwe sessie-stats beginnen
  _sessionStats={};

  await delay(600);
  if(_weg()) return;

  // Sluit verbind-modal, open wizard
  document.getElementById('connOv').classList.add('hidden');
  _snelScherm(false);
  resetToStep1();
  setConn(true);
  startPoll();
  // Open de verbinding-wizard (toont stap-voor-stap wat er gevonden is).
  // Hervatten: geen samenvatting om weg te tikken, wel wat wizFinish() doet.
  const _hervat = _hervatActief() ? window._plHervat : null;
  window._plHervat = null;
  if(_hervat && _hervat.stil && !usedProfile){
    // Stil verbinden met een auto zonder profiel: de standaardset, zoals na
    // "Meteen rijden". Een bewaarde selectie hoort bij een andere auto.
    try{ if(!demoMode) selectStandardSet(); wizFinish(); }
    catch(e){ btDiag('Stil verbinden: standaardset niet gezet — kies sensoren met de hand: '+(e.message||e),'warn'); }
  } else if(_hervat){
    _hervatAfronden(_hervat);
  }
  if(_hervat && window.PLStrook && !demoMode){
    // Geen samenvatting, geen keuzevenster, geen Check-venster: de strook
    // zegt wat er klaarstaat, leest de foutcodes stil en vraagt zo nodig
    // het kenteken (in stilstand). Inrichten staat in Meer.
    const _echteHervat = !_hervat.stil && _hervat.reden!=='opstart';
    _strook(function(S){
      S.stap('klaar','ok', discoveredPIDDefs.length+' sensoren');
      S.naVerbinding({ hervat:_echteHervat, opstart:_hervat.reden==='opstart' });
    });
  } else if(_hervat){
    // Zonder strook (module niet geladen): het oude gedrag.
    if(_hervat.reden==='opstart' || _hervat.snel || _hervat.stil){
      try{ if(window.PLNav) PLNav.naVerbinding({ opstart: _hervat.reden==='opstart' }); }
      catch(e){ btDiag('Automatische check niet gestart — tik zelf op Check mijn auto: '+(e.message||e),'warn'); }
    }
    if(_hervat.reden==='opstart'){
      try{ if(window.PLOpstart) PLOpstart.kentekenLater(); }
      catch(e){ btDiag('Opstart: kentekenvraag niet ingepland: '+(e.message||e),'warn'); }
    }
  } else if(window.PLInrichten && PLInrichten.vraagNaVerbinding()){
    // Eerste verbinding met dit voertuig (04-11-2026): het keuzevenster van de
    // setup-wizard (pidlane-inrichten.js) in plaats van de samenvatting. De
    // standaardset gaat er meteen aan, zodat "Meteen rijden" ook iets toont.
    try{ if(!demoMode) selectStandardSet(); wizFinish(); }
    catch(e){ btDiag('Setup-wizard: standaardset niet gezet — kies sensoren met de hand: '+(e.message||e),'warn'); }
  } else if(window.PLVoorkeur && !PLVoorkeur.samenvatting()){
    // Mijn voorkeuren: geen samenvatting. De standaardset staat al aan
    // (wizGo(6) hierboven); wizFinish() doet de rest zonder scherm.
    try{ wizFinish(); }catch(e){ btDiag('Zonder samenvatting afronden mislukt — open de PID-lijst één keer met de hand: '+(e.message||e),'warn'); }
    // Check mijn auto draait vanzelf (29-09-2026). Met samenvatting gebeurt dat
    // pas als die weggetikt is (de knop in #wizS6): twee vensters tegelijk is
    // precies de drukte die het nieuwe startscherm weg moest nemen.
    try{ if(window.PLNav) PLNav.naVerbinding(); }catch(e){ btDiag('Automatische check niet gestart — tik zelf op Check mijn auto: '+(e.message||e),'warn'); }
  } else {
    wizShow();
  }
  // Vanaf hier staan de PID-lijst en de standaardset (of de hervatte
  // selectie). Mijn voertuigen zet de vaste selectie van de auto pas nu:
  // eerder paste er niets en werd het nooit opnieuw geprobeerd (28-09-2026).
  window._plVerbindingKlaar=Date.now();
  log(`Verbinding compleet — ${discoveredPIDDefs.length} PIDs beschikbaar`,'ok');
  showWelcome(vehicleInfo&&vehicleInfo.merk?vehicleInfo:null);  // land op de hub, niet op live view
  // Fabrikant-PIDs (mode 21) staan niet in de mode-01 bitmap en kunnen dus
  // alleen gevonden worden door ze te vragen. Bewust NA showWelcome en zonder
  // await: de probe claimt zelf het busslot en mag de verbindingsflow niet
  // ophouden. Zie pidlane-uitgebreid.js.
  // Dit is de aanroep die maandenlang stil kon falen: PLAN.md punt 4 stond
  // op "mode 21 wordt nergens opgevraagd" terwijl het hier gebeurde, in een
  // lege catch.
  try{ if(typeof probeUitgebreid==='function') probeUitgebreid(); }
  catch(e){ btDiag('probeUitgebreid mislukt — uitgebreide PIDs (mode 21/22) niet onderzocht: '+(e.message||e),'warn'); }
}

// ── VOERTUIGKAART LINKS BOVENIN ──
function updateVehicleCard(vinInfo){
  // Basis-object; velden worden via de merge-laag (bronprioriteit) gevuld,
  // zodat een latere RDW-lookup ze netjes kan verrijken i.p.v. botsen.
  //
  // De voorwaarde was `vehicleInfo.vin===(vinInfo?.vin||'')`: alles weggooien
  // zodra de binnenkomende VIN niet gelijk was aan wat er stond. Een LEGE oude
  // VIN telde daarbij als ongelijk, dus het lezen van de VIN wiste op dat
  // moment alles wat er al bekend was. Zolang de VIN het eerste was wat de app
  // over een auto wist, viel dat niet op; met de kentekenstap vóór de
  // protocolscan staat er dan al RDW-data (merk, model, jaar, brandstof) en die
  // is sterker dan wat de VIN oplevert. Zie plAnderVoertuig().
  const _anderVoertuig = (typeof plAnderVoertuig==='function')
    ? plAnderVoertuig(vehicleInfo && vehicleInfo.vin, vinInfo?.vin)
    : !(vehicleInfo && vehicleInfo.vin===(vinInfo?.vin||''));
  if(!vehicleInfo || _anderVoertuig){
    vehicleInfo = { merk: 'Onbekend', model:'', year:'', vin:'', brandstof:'', motor:'' };
    // Ander voertuig → ook de bron-rangen leeg, anders houdt een veld de rang
    // van de vórige auto vast en weigert het de nieuwe (zwakkere) bron.
    try{ resetVehicleSources(); }catch(e){ /* stil: module kan ontbreken in een deelbuild */ }
  }
  vehicleInfo.vin = vinInfo?.vin || vehicleInfo.vin || '';
  // vinInfo bevat reeds ge-merancte data uit tryReadVIN; hier alleen aanvullen
  // voor het geval updateVehicleCard los wordt aangeroepen.
  if(vinInfo){ mergeVehicleData('vin', vinInfo); }
  // De naam van de auto, niet de VIN (06-10-2026): die kwam zo rechtsboven.
  showVtag((vehicleInfo.merk && vehicleInfo.merk!=='Onbekend') ? (vehicleInfo.merk+' '+(vehicleInfo.model||'')).trim() : 'Verbonden');
  const card=document.getElementById('vehicleCard');
  // Het kenteken van déze auto (PLIdentiteit), niet het laatst gebruikte:
  // dat zocht tot 08-11-2026 bij een nieuwe auto het kenteken van de vorige
  // op, en de RDW-gegevens wonnen het dan van de VIN.
  const savedKent=(window.PLIdentiteit ? PLIdentiteit.kenteken() : '')||'';
  const vinValid=/^[A-HJ-NPR-Z0-9]{17}$/.test(vehicleInfo.vin||'');
  if(!vinValid) vehicleInfo.vin='';
  card.innerHTML=`
    <div style="display:flex;flex-direction:column;gap:3px;">
      <div class="vic-row"><span class="vic-label">Merk</span><span class="vic-val" id="vicMerk">${vehicleInfo.merk}${vehicleInfo.model?' '+vehicleInfo.model:''}</span></div>
      ${vehicleInfo.year?`<div class="vic-row"><span class="vic-label">Jaar</span><span class="vic-val">${vehicleInfo.year}</span></div>`:''}
      <div class="vic-row"><span class="vic-label">PIDs</span><span class="vic-val">${supportedPIDs.size} beschikbaar</span></div>
      ${vehicleInfo.vin?`<div class="vic-vin" style="opacity:.85">VIN: ${vehicleInfo.vin}</div>`:''}
      <div id="kentWrap" style="display:block">
        <div style="display:flex;gap:4px;margin-top:6px;align-items:center">
          <input id="kentInput" placeholder="Kenteken" value="${savedKent}" maxlength="8"
            onkeydown="if(event.key==='Enter')rdwLookup(true)"
            style="flex:1;min-width:0;padding:5px 7px;border-radius:6px;border:1px solid var(--bd);background:var(--sur2);color:var(--tx);font-size:12px;text-transform:uppercase">
          <button onclick="rdwLookup(true)" style="padding:5px 9px;border-radius:6px;border:1px solid var(--bd);background:var(--sur2);color:var(--tx2);font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap">🇳🇱 RDW</button>
        </div>
        <div id="kentStatus" style="font-size:12px;color:var(--tx3)"></div>
        <div style="font-size:11px;color:var(--tx3);margin-top:2px">Vul kenteken in voor merk, model en bouwjaar via RDW</div>
      </div>
    </div>`;
  // Opgeslagen kenteken? Direct automatisch opzoeken (ook bij geldige VIN,
  // om merk/model/jaar aan te vullen die de VIN-decoder niet kon bepalen).
  //
  // De Promise wordt TERUGGEGEVEN, sinds 21-08-2026. Tot die dag liep deze
  // aanroep los: rdwLookup() is async en niemand wachtte erop. Gevolg was een
  // race met saveVinProfile() verderop in initConnection — de preset kon
  // supportedPIDs bijwerken vlak vóór het opslaan, en zo kwamen er zeven PIDs
  // in het profiel die de ECU ontkent. Die stonden er maanden in.
  // Aanroepers die niets met de Promise doen (btflow, demo) merken er niets
  // van; initConnection wacht er nu wél op.
  if(savedKent && (!vehicleInfo.vin || !vehicleInfo.model)) return rdwLookup();
  return null;
}

// VIN-regel aangetikt → kenteken-invoer tonen/verbergen

// RDW open data: voertuiggegevens op Nederlands kenteken (gratis, geen key)
// `opties` (26-08-2026) laat een aanroeper het kenteken en het meldingsvakje
// meegeven in plaats van ze uit #kentInput/#kentStatus te lezen. Dat is er
// bijgekomen voor de kentekenstap in de verbindwizard, die zijn eigen invoer
// heeft. BEWUST géén tweede element met id 'kentInput': dat is precies de fout
// die pidlane-motortype.js documenteert ("stap 4 vroeg het kenteken in een
// tweede invoerveld, naast kentInput"). Eén veld per plek, één functie die het
// opzoekwerk doet. Zonder opties gedraagt hij zich exact als voorheen.
async function rdwLookup(showOverview, opties){
  const inp=document.getElementById('kentInput');
  const st=(opties&&opties.statusEl)||document.getElementById('kentStatus');
  const ruw=(opties&&opties.kenteken!==undefined&&opties.kenteken!==null)
    ? opties.kenteken
    : (inp?inp.value:null);
  if(ruw===null||ruw===undefined) return {ok:false,reason:'no-input'};
  const kent=String(ruw).replace(/[\s-]/g,'').toUpperCase();
  if(kent.length<4){ if(st) st.textContent='Voer een geldig kenteken in (minimaal 4 tekens)'; return {ok:false,reason:'invalid'}; }
  if(st) st.textContent='RDW opzoeken...';
  try{
    const r=await plFetch('/proxy?url='+encodeURIComponent(`https://opendata.rdw.nl/resource/m9d7-ebf2.json?kenteken=${encodeURIComponent(kent)}`));
    if(!r.ok){ if(st) st.textContent=PLDienst.rdwTekst(r.status); return {ok:false,reason:'http',http:r.status}; }
    const data=await r.json();
    if(!data||!data.length){
      if(st) st.textContent=`Kenteken "${kent}" niet gevonden bij de RDW — controleer op een typefout`;
      logUsage('rdw_kwaliteit', 'notfound');
      return {ok:false,reason:'notfound',kent};
    }
    const v=data[0];
    // Valideer alle RDW-velden: onzin (rotzooi-namen, ongeldige data) eruit.
    const val=validateRdwVehicle(v);
    const f=val.velden;
    // Via centrale merge: RDW heeft hoogste prioriteit voor merk/jaar, maar
    // overschrijft nooit met leegte en normaliseert (MAZDA -> Mazda).
    mergeVehicleData('rdw', { merk:f.merk, model:f.model, year:f.year });
    // Brandstof staat in een APARTE RDW-tabel (8ys7-d773), niet in m9d7-ebf2.
    // Zonder deze call blijft brandstof leeg -> 'diesel bij benzine' + verkeerde kenteken-info.
    try{
      const rb=await plFetch('/proxy?url='+encodeURIComponent(`https://opendata.rdw.nl/resource/8ys7-d773.json?kenteken=${encodeURIComponent(kent)}`));
      if(rb.ok){
        const bd=await rb.json();
        if(Array.isArray(bd)&&bd.length){
          // Brandstof én aandrijfvorm uit dezelfde rijen (aandrijfUitRdw in
          // pidlane-voertuigdata.js): een mild hybride wordt zijn verbranding.
          const ad=aandrijfUitRdw(bd, f.merk||vehicleInfo.merk);
          if(ad && ad.brandstof){
            mergeVehicleData('rdw', { brandstof:ad.brandstof, verbranding:ad.verbranding, aandrijving:ad });
            try{ log('RDW brandstof: '+vehicleInfo.brandstof+(ad.vorm && ad.vorm!=='verbranding' ? ' · aandrijving: '+ad.vorm+' ('+ad.bron+')' : ''),'info'); }catch(_){ /* stil: melding mag nooit de stroom breken */ }
          }
        }
      }
    }catch(e){ try{ log('RDW brandstof-ophalen mislukt: '+(e.message||e),'warn'); }catch(_){ /* stil: melding mag nooit de stroom breken */ } }
    const jaar=f.year||vehicleInfo.year||'';
    // f komt uit de RDW-tabel m9d7-ebf2 en bevat GEEN brandstof — die staat in
    // 8ys7-d773 en is hierboven al via mergeVehicleData gezet. f.brandstof was
    // dus altijd leeg, waardoor het log "brandstof:?" meldde terwijl het veld
    // wél goed stond. Op de rit van 16-08 leek dat op een niet-gevulde
    // brandstof; het was alleen de logregel. Nu uit de echte bron lezen.
    const brandstof=vehicleInfo.brandstof||f.brandstof||'';
    // Opzoeken = bevestigen: elke aanroep komt van de klant of van het
    // profiel van deze VIN (PLIdentiteit). Een demo-kenteken is niet jouw auto.
    if(!demoMode){ if(window.PLIdentiteit) PLIdentiteit.bevestig(kent); else localStorage.setItem('pl_kenteken',kent); }
    // PLRecall haakt hierop in en haalt de terugroepdetails op (welke actie,
    // welk risico, welke status) bovenop de ja/nee-vlag die we al hadden.
    try{ window.dispatchEvent(new CustomEvent('pl:kenteken-geladen',{detail:{kenteken:kent}})); }catch(e){ /* stil: element kan weg zijn */ }
    // Sla ook gevalideerde extra RDW velden op voor Koopcheck/rapport
    _koopRdwData = { ...v, _kent: kent, _val: val };
    // Prefill Koopcheck kenteken input
    const ki = document.getElementById('koopKentInput');
    if(ki && !ki.value) ki.value = kent;
    // handmatige invoer blijft leidend
    try{ loadUserVehicleData(); applyUserOverrides(); }
    catch(e){ btDiag('Handmatige voertuiginvoer toepassen mislukt — RDW-gegevens kunnen jouw invoer overschrijven: '+(e.message||e),'warn'); }
    const naam=`${vehicleInfo.merk||''} ${vehicleInfo.model||''}`.trim()||'Voertuig';
    const merkEl=document.getElementById('vicMerk');
    if(merkEl) merkEl.textContent=naam;
    // Statusregel + eventuele waarschuwing over weggelaten velden
    let stTxt=`✓ ${naam}${jaar?' ('+jaar+')':''}${f.kleur?' — '+f.kleur:''}`.trim();
    if(val.weggelaten.length){
      stTxt+=`  ·  ⚠️ ${val.weggelaten.length} veld(en) door RDW onbetrouwbaar — weggelaten`;
    }
    if(st) st.textContent=stTxt;
    showVtag(naam);
    log(`RDW: ${naam} ${jaar} brandstof:${brandstof||'?'} (${kent})`,'ok');
    if(val.weggelaten.length){
      val.weggelaten.forEach(w=>log(`RDW weggelaten — ${w.label}: ${w.reden}`,'warn'));
    }
    // Geen kenteken in dit usage-event — alleen een merk/model-trend (AVG).
    // Let op: logToSheets() hangt er zelf nog kolommen aan (Merk, Year, VIN,
    // User). Die VIN is sinds 27-08-2026 een pseudoniem, geen ruw nummer —
    // zie _plVinVoorLog() in pidlane-auth.js. Dit commentaar beweerde tot
    // die datum dat er niets herleidbaars meeging, en dat was onjuist.
    logUsage('rdw_kwaliteit', `${vehicleInfo.merk||'?'} ${vehicleInfo.model||''} ${jaar||'?'} brandstof=${brandstof||'?'} weggelaten=${val.weggelaten.length}`);
    // Pas voertuig-specifieke PID-preset toe als verbinding al actief is
    // kenteken gewijzigd → scenario-PIDs verversen
    try{ scenarioRefreshIfOpen(); }
    catch(e){ btDiag('Scenario verversen na kentekenwijziging mislukt: '+(e.message||e),'warn'); }
    if(demoMode){
      // In demo: herbouw de PID-lijst naar het RDW-brandstoftype, zodat de
      // simulatie (verbranding vs EV) klopt met het ingevoerde kenteken.
      try{
        const pids=demoPIDsForFuel(brandstof||vehicleInfo.brandstof);
        supportedPIDs=new Set(pids);
        activePIDs.clear(); manualPIDs.clear();
        pids.slice(0,16).forEach(p=>{ activePIDs.add(p); manualPIDs.add(p); });
        buildDiscoveredPIDList(); buildPIDList();
        const c=document.getElementById('pidCnt'); if(c) c.textContent=activePIDs.size;
        renderGauges(); rebuildGSel(); startPoll(); initialHealthScan(); renderDemoBar();
        log('Demo: PID-lijst herbouwd naar '+(brandstof||'?')+' ('+pids.length+' PIDs)','ok');
      }catch(e){ console.warn('Demo: PID-lijst herbouwen mislukt: '+(e.message||e)); }
    } else if(connected && vehicleInfo.merk){
      applyVehiclePIDPreset(vehicleInfo.merk, brandstof, jaar);
    }
    // overzicht van alle bekende data + aanvullen
    try{ if(showOverview) openVehicleOverview(); }
    catch(e){ btDiag('Voertuigoverzicht openen mislukt: '+(e.message||e),'warn'); }
    return {ok:true,kent,v,val};
  }catch(e){
    if(st) st.textContent='RDW tijdelijk niet bereikbaar — controleer je internet en probeer opnieuw';
    return {ok:false,reason:'network',error:e.message};
  }
}

function getVehicle(){
  return vehicleInfo;
}

// ── VIN UITLEZEN EN DECODEREN ──
async function tryReadVIN(){
  // Multi-frame ISO-TP respons → VIN. Per REGEL parsen: het CAN-header (7E8)
  // is 3 hex-tekens (oneven!) waardoor naïef aan elkaar plakken alle
  // byte-paren laat verschuiven — dát produceerde eerder de garbage-VINs.
  const extractVIN=(raw)=>{
    if(!raw||raw.includes('NO DATA')||raw.includes('ERROR')) return null;
    // ── Frames scheiden (fase 4-fix) ───────────────────────────────
    // De vorige versie splitste alleen op regeleindes. Deze adapter levert
    // een multiframe-respons echter op ÉÉN regel — net als bij de batch-
    // parser. Gevolg: alleen de EERSTE CAN-header werd gestript en de
    // headers van frame 2 en 3 bleven midden in de bytestroom staan, wat
    // een onleesbare VIN opleverde. Beide vormen komen voor:
    //   "7E8 10 14 4902.. 7E8 21 .. 7E8 22 .."   (headers aan)
    //   "014 0:4902.. 1:.. 2:.."                 (framemarkers)
    const frames=[];
    for(const line of String(raw).split(/[\r\n]+/)){
      if(!line.trim()) continue;
      if(/[0-9A-Fa-f]\s*:/.test(line)){          // framemarkers: deel 0 = lengte
        const d=line.split(/[0-9A-Fa-f]\s*:/);
        for(let k=1;k<d.length;k++) frames.push(d[k]);
        continue;
      }
      const plat=line.replace(/[^0-9A-Fa-f]/g,'').toUpperCase();
      if(!plat) continue;
      if((plat.match(/7E[89A-F]/g)||[]).length>1)
        frames.push(...plat.split(/(?=7E[89A-F])/).filter(Boolean));
      else if((plat.match(/18DA/g)||[]).length>1)
        frames.push(...plat.split(/(?=18DA)/).filter(Boolean));
      else frames.push(plat);
    }
    let vin='';
    for(const frame of frames){
      let hex=frame.replace(/[^0-9A-Fa-f]/g,'').toUpperCase();
      if(!hex) continue;
      // CAN-header strippen: 11-bit (7E8/7E9... = 3 tekens) of 29-bit (18DAF1xx = 8)
      if(/^18DA/.test(hex)) hex=hex.slice(8);
      else if(/^7E[89A-F]/.test(hex)) hex=hex.slice(3);
      // ISO-TP PCI strippen: First Frame (1x xx) = 4 tekens, Consecutive (2x) = 2
      if(/^1[0-9A-F]/.test(hex)) hex=hex.slice(4);
      else if(/^2[0-9A-F]/.test(hex)) hex=hex.slice(2);
      // Respons-markers strippen: mode 09 (4902 + telbyte) of UDS (62F190)
      if(hex.startsWith('4902')) hex=hex.slice(4);
      if(hex.startsWith('62F190')) hex=hex.slice(6);
      if(/^0[0-9A-F]/.test(hex)&&vin==='') hex=hex.slice(2); // telbyte na 4902
      for(let i=0;i+2<=hex.length;i+=2){
        const c=parseInt(hex.slice(i,i+2),16);
        if(c>=32&&c<=126) vin+=String.fromCharCode(c);
      }
    }
    vin=vin.replace(/[^A-HJ-NPR-Z0-9]/g,'').slice(0,17);
    return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin)?vin:null;
  };

  let vin=null;
  const ruw={};        // ruwe antwoorden bewaren voor diagnose bij mislukking
  try{
    await sendCmd('ATH1');

    // Poging 1: standaard mode 09 via broadcast (7DF)
    ruw['0902 broadcast']=await sendCmd('0902',4000);
    vin=extractVIN(ruw['0902 broadcast']);
    if(vin) btDiag('VIN via standaard 0902 ✓','ok');

    // Poging 2: zelfde verzoek maar rechtstreeks aan de motor-ECU (7E0).
    // Sommige ECU's (o.a. Mazda) vullen de VIN alleen bij fysieke adressering.
    if(!vin){
      btDiag('VIN leeg via broadcast — fysiek adres 7E0 proberen','info');
      await sendCmd('ATSH7E0');
      ruw['0902 via 7E0']=await sendCmd('0902',4000);
      vin=extractVIN(ruw['0902 via 7E0']);
      if(vin) btDiag('VIN via 7E0 + 0902 ✓','ok');
    }

    // Poging 3: UDS 22 F190 (ReadDataByIdentifier VIN) — moderne standaard,
    // respons begint met 62F190 gevolgd door 17 ASCII-bytes.
    if(!vin){
      btDiag('VIN via UDS 22F190 proberen','info');
      const r=await sendCmd('22F190',4000);
      ruw['22F190']=r;
      if(r&&r.replace(/[^0-9A-Fa-f]/g,'').includes('62F190')){
        const hex=r.replace(/[^0-9A-Fa-f]/g,'');
        vin=extractVIN(hex.slice(hex.indexOf('62F190')+6));
        if(vin) btDiag('VIN via UDS 22F190 ✓','ok');
      }
    }

    // Adressering en headers altijd netjes herstellen
    await sendCmd('ATSH7DF');
    await sendCmd('ATH0');

    if(!vin){
      log('Geen geldige VIN ontvangen (auto geeft hem niet vrij) — gebruik kenteken/RDW','info');
      // Ruwe antwoorden in de APP-log, niet de BT-log: die rolt binnen een
      // minuut om, waardoor de VIN-poging bij exporteren altijd al weg was en
      // niet te beoordelen viel of de auto zwijgt of de parser faalt.
      try{
        Object.keys(ruw).forEach(k=>{
          const r=String(ruw[k]==null?'':ruw[k]).replace(/\s+/g,' ').trim().slice(0,140);
          log('   VIN-poging ['+k+'] → '+(r||'(leeg)'),'info');
        });
      }catch(e){ /* stil: dit is alleen de logweergave van de ruwe VIN-pogingen */ }
      return null;
    }
    // De VIN gaat NIET ruw de logbuffer in (#102, 03-09-2026). Die buffer wordt
    // integraal geëxporteerd in het testrunverslag, en dat verslag is bedoeld
    // om gedeeld te worden — naar een issue, een chat, een bestand op een pc.
    // §7 kende twee uitgaande paden; dit was het derde, en het is het pad waar
    // de GEBRUIKER de bestemming kiest in plaats van ik.
    //
    // Wat er wél in staat is genoeg om je eigen auto te herkennen (de laatste
    // zes tekens, zoals blok 1 van de testrun al deed) plus het pseudoniem, dat
    // hetzelfde staartje draagt als de Airtable-logkolom — zo blijft een
    // logregel te koppelen aan een Veldlab-sessie.
    log('VIN: …'+String(vin).slice(-6)+' ('+(await _plVinVoorLog(vin))+')','ok');
    // Bron-tracking alleen resetten bij een AANTOONBAAR ander voertuig. Stond
    // hier onvoorwaardelijk: dan verloor een RDW-lookup die vóór de VIN liep
    // (de kentekenstap) zijn rang, en overschreef het zwakkere WMI-merk uit de
    // VIN het sterkere RDW-merk alsnog. Zie plAnderVoertuig().
    if(typeof plAnderVoertuig!=='function' || plAnderVoertuig(vehicleInfo&&vehicleInfo.vin, vin)){
      resetVehicleSources();
    } else if(vehicleInfo && vehicleInfo.merk && vehicleInfo.merk!=='Onbekend'){
      log('   VIN hoort bij de al bekende voertuigdata — bronrangen blijven staan','info');
    }
    const info=decodeVIN(vin);
    mergeVehicleData('vin', info);       // WMI-merk/jaar als basis
    // NHTSA API als merk onbekend — gratis, officieel, 2000+ merken.
    // Haalt naast merk/model/jaar ook brandstoftype en motorgegevens op,
    // zodat PID-filtering en rapporten ook zonder kenteken kloppen.
    if(!info.merk||info.merk==='Onbekend merk'){
      try{
        const resp=await plFetch('/proxy?url='+encodeURIComponent(`https://vpic.nhtsa.dot.gov/api/vehicles/decodevin/${vin}?format=json`));
        if(resp.ok){
          const data=await resp.json();
          const get=v=>(data.Results||[]).find(r=>r.Variable===v)?.Value||'';
          const ok=s=>s&&s!=='Not Applicable'&&s!=='Not Available'&&s!=='0';
          const make=get('Make'),model=get('Model'),year=get('Model Year');
          if(ok(make)){
            info.merk=make.charAt(0)+make.slice(1).toLowerCase();
            info.model=model||''; info.year=year||info.year;
            mergeVehicleData('nhtsa', { merk:info.merk, model:info.model, year:info.year });
            log(`NHTSA: ${info.merk} ${info.model} ${info.year}`,'ok');
          }
          // Brandstoftype → normaliseren naar 'benzine'/'diesel' woordkeus
          // die vehicleFuelType() herkent. Alleen vullen als nog leeg.
          const fuel=get('Fuel Type - Primary');
          if(ok(fuel)&&!info.brandstof){
            const f=fuel.toLowerCase();
            if(/diesel/.test(f)) info.brandstof='diesel';
            else if(/gasoline|petrol|flexible|ethanol|e85/.test(f)) info.brandstof='benzine';
            else if(/electric/.test(f)) info.brandstof='elektrisch';
            else info.brandstof=f;
            mergeVehicleData('nhtsa', { brandstof:info.brandstof });
          }
          // Motortype samenstellen: cilinders + cilinderinhoud (L)
          const cyl=get('Engine Number of Cylinders');
          const disp=get('Displacement (L)');
          const cfg=get('Engine Configuration');
          const mp=[];
          if(ok(disp)) mp.push(parseFloat(disp).toFixed(1)+'L');
          if(ok(cyl)) mp.push(cyl+'-cil');
          if(ok(cfg)) mp.push(cfg);
          if(mp.length&&!info.motor){ info.motor=mp.join(' '); mergeVehicleData('nhtsa', { motor:info.motor }); }
          if(info.motor) log(`NHTSA motor: ${info.motor}${info.brandstof?' ('+info.brandstof+')':''}`,'ok');
        }
      }catch(e){ log('NHTSA API offline — lokale VIN database gebruikt','info'); }
    }
    return info;
  }catch(e){ log('VIN fout: '+e.message,'warn'); return null; }
}

// ── CILINDERAANTAL & FANTOOM-MISFIRE GATE ──
// Een cilinderspecifieke misfire-code (ontsteking P030X of injector P020X)
// voor een cilindernummer hoger dan het werkelijke aantal cilinders is fysiek
// onmogelijk (bv. P0306 'cilinder 6' op een 3-cilinder Ford 1.5 EcoBoost).
// Net als _powertrainPhantom() markeren we die als onwaarschijnlijk i.p.v.
// hem als echte storing uit te (laten) leggen.
function vehicleCylinderCount(){
  try{
    const m=String(vehicleInfo?.motor||'').match(/(\d+)\s*-?\s*cil/i);
    if(m) return parseInt(m[1],10);
    const rdw=(typeof _koopRdwData!=='undefined'&&_koopRdwData)?_koopRdwData.aantal_cilinders:null;
    const n=parseInt(rdw,10);
    if(!isNaN(n)&&n>0&&n<=16) return n;
  }catch(e){ /* stil: cilinderaantal is een gok uit losse bronnen, mag ontbreken */ }
  return 0; // onbekend → geen gate
}
function _misfireCylNo(code){
  const m=String(code||'').toUpperCase().match(/^P0([23])(0[1-9]|1[0-6])$/);
  return m?parseInt(m[2],10):0;
}
function _implausibleMisfire(code){
  const cyl=_misfireCylNo(code), total=vehicleCylinderCount();
  return cyl>0 && total>0 && cyl>total;
}
// Zoekt de DTC-omschrijving in drie stappen, in deze volgorde:
//   1. de merkbucket van dít voertuig  (Mazda krijgt Mazda-tekst)
//   2. de generieke tabel              (Mazda krijgt bij P0128 de neutrale tekst)
//   3. een willekeurig ander merk      (behoudt dekking van unieke merkcodes
//      als P2015, met een noot erbij dat de tekst van een ander merk komt)
function _dtcBron(code){
  const merk = (typeof vehicleInfo!=='undefined'&&vehicleInfo) ? vehicleInfo.merk : '';
  const groep = (typeof merkGroep==='function') ? merkGroep(merk) : '';
  const M = (typeof DTC_MERK!=='undefined') ? DTC_MERK : null;
  if(groep&&M&&M[groep]&&M[groep][code]) return {rij:M[groep][code],noot:''};
  if(typeof DTCDB!=='undefined'&&DTCDB[code])   return {rij:DTCDB[code],noot:''};
  if(typeof DTC_OMSCHRIJVING!=='undefined'&&DTC_OMSCHRIJVING[code]) return {rij:DTC_OMSCHRIJVING[code],noot:''};
  // Lenen van een ander merk alleen bij een ALGEMENE code. Een fabrikantcode
  // (P1xxx, P30–P33, en bij B/C/U een 1 of 2) betekent per merk iets anders:
  // een Peugeot met P1340 kreeg hier de BMW-uitleg "krukassensor"
  // (22-10-2026). Dan liever de opbouwuitleg. Dezelfde regel als hieronder
  // in _dtcStructuur — tot 23-10-2026 stond hier een eigen kopie die B2/C2/U2
  // als algemeen las.
  const algemeen=/^[PCBU][0-3][0-9A-F]{3}$/.test(code) && !_dtcFabrikant(code);
  if(M && algemeen){
    for(const g of Object.keys(M)){
      if(M[g][code]){
        const lab=(typeof DTC_MERK_LABEL!=='undefined'&&DTC_MERK_LABEL[g])?DTC_MERK_LABEL[g]:g;
        return {rij:M[g][code],noot:` (tekst van ${lab})`};
      }
    }
  }
  return null;
}
// Wat de opbouw van een code zegt als hij in geen tabel staat (SAE J2012):
// letter = systeem, tweede teken = generiek of fabrikant, bij P0/P1 het
// derde teken = deelsysteem. "Onbekende code" blijft vooraan staan: daar
// leunen PLZonder en de stoplichten op (15-10-2026).
const _DTC_SYS={P:'aandrijving',C:'onderstel',B:'carrosserie',U:'netwerk'};
const _DTC_DEEL={'0':'brandstof en lucht','1':'brandstof en lucht','2':'brandstof en lucht','3':'ontsteking','4':'emissie','5':'snelheid en stationair','6':'regeleenheid en uitgangen','7':'versnellingsbak','8':'versnellingsbak','9':'versnellingsbak','A':'hybride'};
// SAE J2012: bij P is 1 (en P30–P33) van de fabrikant, bij B/C/U de 1 en de 2.
function _dtcFabrikant(code){
  const c=String(code||'').toUpperCase().trim(), l=c[0], d=c[1];
  return l==='P' ? (d==='1'||(d==='3'&&c[2]<'4')) : (d==='1'||d==='2');
}
function _dtcStructuur(code){
  const c=String(code||'').toUpperCase().trim();
  if(!/^[PCBU][0-3][0-9A-F]{3}$/.test(c)) return '';
  const l=c[0], d=c[1];
  const fabr = _dtcFabrikant(c);
  const deel = (l==='P'&&(d==='0'||d==='1')) ? _DTC_DEEL[c[2]] : '';
  return (fabr?'fabrikantspecifiek':'generiek')+', '+_DTC_SYS[l]+(deel?': '+deel:'');
}
function dtcInfo(code){
  const bron=_dtcBron(code);
  const st=bron?'':_dtcStructuur(code);
  const base=bron
    ? Object.assign({},bron.rij)
    : {desc:'Onbekende code'+(st?' — '+st:''),body:st&&/^fabrikant/.test(st)?'Fabrikantspecifieke code: de betekenis verschilt per merk. Raadpleeg de fabrikantdocumentatie.':'Raadpleeg fabrikantdocumentatie.',sev:'med'};
  if(bron&&bron.noot) base.desc=base.desc+bron.noot;
  if(_implausibleMisfire(code)){
    const total=vehicleCylinderCount();
    base.desc=base.desc+` — ⚠️ onwaarschijnlijk (voertuig heeft ${total} cilinder(s))`;
    base.body=`Cilindernummer hoger dan het aantal cilinders (${total}). Vrijwel zeker een uitlees-/communicatiefout of restcode, geen echte storing op deze cilinder.`;
    base.sev='warn';
  }
  // Kostenindicatie en controleplan (DTC_PLAN, pidlane-data.js). Geen plan bij
  // een onwaarschijnlijke misfire: dan is er niets te repareren.
  base.plan=(!_implausibleMisfire(code)&&typeof dtcPlan==='function')?dtcPlan(code):null;
  return base;
}
function formatDtcCodes(arr){
  if(!arr||!arr.length) return 'geen';
  return arr.map(c=>_implausibleMisfire(c)
    ? `${c} (LET OP: voertuig heeft ${vehicleCylinderCount()} cilinders — onwaarschijnlijk, niet als echte cilinderstoring behandelen)`
    : c
  ).join(', ');
}
