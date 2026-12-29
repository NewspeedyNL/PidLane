/* ════════════════════════════════════════════════════════════════════
   PIDLANE-DATA.JS — statische referentiedata, uitgelicht uit index.html
   (build 2026-07-19) om het hoofdbestand te verkleinen.

   LAADVOLGORDE: dit bestand MOET vóór de scripts van index.html laden
   (staat als <script src="pidlane-data.js"> direct na config.js).
   Alles hangt aan window.* zodat bestaande verwijzingen — bare refs én
   typeof-guards — ongewijzigd blijven werken. Volgorde van de blokken is
   de originele volgorde uit index.html (onderlinge verwijzingen intact).

   INHOUD: PIDS · PID_HARD_LIMITS · MODELS/MOTORS · DTCDB · PIDS_EXTRA ·
   analyse-/checklijsten · BSC_TESTS · scenario-presets · ALL_PID_DEFS
   (+ uitgebreide set via Object.assign) · SAE_PID_NAMES · PROTOCOLS ·
   poll-classificatie · demo-voertuigen · AUTO_KENNIS (merk-kennisbank) ·
   SOFTWARE_OORZAKEN (inleren/codering, #426) ·
   HUD_LABEL_DICT. Gedrag: identiek aan vóór de split.
   ════════════════════════════════════════════════════════════════════ */


// ── PIDS (was index.html regel 2720) ──
window.PIDS = [
  {cat:'Motor',     pid:'010C',name:'Motortoerental',        unit:'RPM', min:0,   max:8000, wH:6000},
  {cat:'Motor',     pid:'0104',name:'Motorbelasting',        unit:'%',   min:0,   max:100,  wH:90},
  {cat:'Motor',     pid:'0111',name:'Gasklep positie',       unit:'%',   min:0,   max:100},
  {cat:'Motor',     pid:'010B',name:'Inlaatdruk',            unit:'kPa', min:0,   max:255},
  {cat:'Motor',     pid:'010F',name:'Inlaatlucht temp',      unit:'°C',  min:-40, max:150,  wH:55},
  {cat:'Motor',     pid:'010E',name:'Ontstekingstiming',     unit:'°',   min:-64, max:64},
  {cat:'Motor',     pid:'010A',name:'Brandstofdruk',         unit:'kPa', min:0,   max:765,  wL:200},
  {cat:'Temp',      pid:'0105',name:'Koelwater temp',        unit:'°C',  min:-40, max:215,  wH:105, dH:112},   // = PLKenmerk.KOEL_KLASSIEK/KOEL_HARD (#532)
  {cat:'Temp',      pid:'015C',name:'Motorolie temp',        unit:'°C',  min:-40, max:215,  wH:130, dH:150},
  {cat:'Temp',      pid:'0146',name:'Omgevingstemperatuur',  unit:'°C',  min:-40, max:85},
  {cat:'Brandstof', pid:'012F',name:'Brandstofpeil',         unit:'%',   min:0,   max:100,  wL:10},
  {cat:'Brandstof', pid:'015E',name:'Brandstofverbruik',     unit:'L/h', min:0,   max:50},
  {cat:'Brandstof', pid:'0110',name:'Luchtmassameter (MAF)', unit:'g/s', min:0,   max:500},
  {cat:'Brandstof', pid:'0106',name:'Brandstoftrim kort B1', unit:'%',   min:-30, max:30,   wH:10, wL:-10},
  {cat:'Brandstof', pid:'0107',name:'Brandstoftrim lang B1', unit:'%',   min:-30, max:30,   wH:10, wL:-10},
  {cat:'Rijden',    pid:'010D',name:'Voertuigsnelheid',      unit:'km/h',min:0,   max:280},
  {cat:'Rijden',    pid:'0149',name:'Gaspedaal positie',     unit:'%',   min:0,   max:100},
  {cat:'Electrisch',pid:'0142',name:'Accuspanning',          unit:'V',   min:8,   max:16,   wL:11.5, dL:10.5},
  {cat:'Emissie',   pid:'0114',name:'O2 sensor B1S1',      unit:'V',   min:0,   max:1.3},
  {cat:'Emissie',   pid:'0115',name:'Lambda sensor B1S2',    unit:'V',   min:0,   max:1.3},
  {cat:'Emissie',   pid:'012C',name:'EGR klep positie',      unit:'%',   min:0,   max:100},
];

// ── _B1B2_PAIR (was index.html regel 2786) ──
// 2026-07-26: 0167/0168 en 017A/017B eruit. Die koppelingen gingen ervan uit
// dat 0165-0168 bank1/bank2-uitlaattemperaturen waren; dat bleek onjuist (het
// zijn aux-I/O, MAF, koelvloeistof en inlaatlucht). De katalysatorparen
// 013C-013F kloppen wél en blijven staan.
window._B1B2_PAIR ={'013D':'013C','013F':'013E'};

// ── PID_HARD_LIMITS (was index.html regel 2888) ──
//
// WAT HIER HOORT, EN WAT NIET
//
// Laag 1 in validateAndSmooth() GOOIT WEG wat hier buiten valt: de waarde
// wordt null, verdwijnt uit de meter, uit de historie en uit de AI-analyse.
// Dat is een zwaar middel en het hoort dus maar één ding te betekenen: dit
// getal kan de motor niet geproduceerd hebben, dus is er iets misgegaan bij
// het lezen of parsen.
//
// Wat het NIET mag betekenen is "dit is ongebruikelijk". Een koelwater van
// 135 °C is niet onmogelijk, het is een kokende motor — precies de meting
// waarvoor je het apparaat aansluit. Die weggooien maakt het scherm leeg op
// het moment dat het iets moet laten zien. Ongebruikelijk-maar-echt gaat naar
// PID_LET_OP hieronder: gemeld, onthouden, doorgelaten.
//
// Aanleiding voor de herziening (rit 4-8, Mazda CX-5): "Ontstekingstiming
// -17.5° buiten fysiek bereik (-15–60)". De definitie van 010E zegt -64…64
// (J1979: A/2-64), de harde limiet zei -15. Sterke terugregeling bij
// katalysator-opwarming is normaal gedrag en werd als storing gemeld. De
// grenzen hieronder volgen nu de standaard, niet het gebruikelijke gedrag.
window.PID_HARD_LIMITS = {
  '010C':{min:0,max:10000},  // toerental — spec tot 16383,75; ruimte voor hoogtoerige motoren
  '010D':{min:0,max:255},    // snelheid — één byte, 255 km/h ÍS het maximum
  '0105':{min:-40,max:215},  // koelwater — spec; een oververhitte motor moet leesbaar blijven
  '015C':{min:-40,max:215},  // olietemperatuur — idem
  '0104':{min:0,max:100},'0111':{min:0,max:100},
  '010B':{min:2,max:255},    // MAP — diep vacuüm bij gas loslaten komt onder de 10 kPa
  '010F':{min:-40,max:215},  // inlaatlucht — heat-soak onder de kap gaat ruim over 80 °C
  '012F':{min:0,max:100},
  '0110':{min:0,max:655},    // MAF — spec 655,35 g/s
  '0142':{min:4,max:32},     // boordspanning — startmotordip omlaag, 24V-systemen omhoog
  '0106':{min:-100,max:100}, // korte-termijn trim — spec -100…99,2; de diagnose doet PLWatch
  '0107':{min:-100,max:100}, // lange-termijn trim — idem
  '015E':{min:0,max:200},    // brandstofdebiet — grote motor bij vollast haalt de 40 L/h ruim
  '010E':{min:-40,max:60},   // ontstekingstiming — was -15; koude-startretard valt daaronder
  '0114':{min:0,max:1.3},'0115':{min:0,max:1.3},'012C':{min:0,max:100},
  '0149':{min:0,max:100},'010A':{min:0,max:765},  // brandstofdruk — spec 765 kPa
  '0146':{min:-40,max:80},   // omgevingstemperatuur — sensor in de volle zon
};

// ── PID_LET_OP — laag 1b: opvallend maar echt ──
//
// Deze tabel werd in pidlane-datalog.js regel 47 al uitgelezen maar bestond
// nergens. `typeof PID_LET_OP !== 'undefined'` was dus altijd onwaar en de
// hele laag stond uit — inclusief het voorbeeld dat er in het commentaar bij
// staat ("sterke terugregeling van de ontsteking"). Nu wél gevuld.
//
// min/max beschrijven hier het GEBRUIKELIJKE bereik. Valt een meting daar
// buiten, dan wordt hij gemeld (hooguit één regel per PID per 30 s) en gaat
// hij gewoon door naar de meter en de historie. Geen markOutlier, geen null.
// Zo blijft het onderscheid intact: laag 1 = meetfout, laag 1b = bijzonderheid.
window.PID_LET_OP = {
  // −10 was te streng: een gezonde SkyActiv-G ging op 23-09 naar −20° (#231).
  '010E':{min:-25, max:55,  waarom:'sterke terugregeling van de ontsteking — katalysator-opwarming of klopregeling'},
  '0105':{min:-15, max:112, waarom:'koelwater buiten bedrijfstemperatuur'},   // 112 = PLKenmerk.KOEL_HARD (#532)
  '015C':{min:-15, max:140, waarom:'olietemperatuur boven normaal'},
  '010F':{min:-25, max:70,  waarom:'inlaatlucht warm — heat-soak of hoge buitentemperatuur'},
  '0142':{min:11.5,max:15.2,waarom:'boordspanning buiten het normale laadbereik'},
  '0106':{min:-25, max:25,  waarom:'korte-termijn brandstoftrim ver buiten neutraal', voorwaarden:{ lpg:{ is:false, gangbaar:true } }},
  '0107':{min:-25, max:25,  waarom:'lange-termijn brandstoftrim ver buiten neutraal', voorwaarden:{ lpg:{ is:false, gangbaar:true } }},
  // Boven 110 kPa is gewoon laaddruk op een turbomotor (#532): de bovengrens
  // geldt alleen zonder turbo. maxMet: met turbo ruim boven elke normale laaddruk.
  '010B':{min:15,  max:110, waarom:'inlaatspruitstukdruk buiten het gebruikelijke bereik', maxVoorwaarden:{ turbo:false }, maxMet:300},
  '010C':{min:0,   max:7000,waarom:'toerental boven het gebruikelijke maximum'},
  '015E':{min:0,   max:60,  waarom:'hoog brandstofdebiet'},
  '0146':{min:-25, max:45,  waarom:'omgevingstemperatuur buiten het gebruikelijke bereik'},
};

// Grenzen die van de TOESTAND van de motor afhangen (21-10-2026). Een vaste
// band kent geen start, geen stilstand en geen vol gas; de AI wel, en die noemde
// het oordeel van de app daardoor "te kort door de bocht". Monsters in
// `toestand` (start | stil | rijdend, uit PLVerzamel.toestandUit) gaan langs
// `grenzen` in plaats van de vaste grens en PID_LET_OP. `aandeel`: de
// waarschuwingsgrens telt pas als zo'n deel van de monsters erbuiten ligt.
// Bronnen en uitleg: PIDLANE-ARCHIEF.md, 21-10-2026.
window.PID_TOESTAND = {
  // De startmotor trekt de spanning omlaag; een gezonde accu blijft boven 9,6 V.
  '0142':{toestand:'start',   naam:'tijdens het starten', grenzen:{dL:9.6},
          waarom:'de startmotor trekt de spanning omlaag; pas onder 9,6 V wijst dat op een zwakke accu'},
  // Berekende belasting is per definitie 100 % bij vol gas, ook op een turbo.
  '0104':{toestand:'rijdend', naam:'tijdens het rijden',  grenzen:{},
          waarom:'bij accelereren is hoge belasting normaal — vol gas is per definitie 100 %'},
  // Stilstaand warmt de inlaatlucht op onder de motorkap (heat soak); bij wegrijden zakt hij.
  '010F':{toestand:'stil',    naam:'bij stilstand',       grenzen:{},
          waarom:'stilstaand warmt de inlaatlucht op onder de motorkap; bij wegrijden zakt hij weer'},
  // De kortetermijntrim springt bij elke gasverandering; een blijvende afwijking is het signaal.
  '0106':{aandeel:0.25},
  '0108':{aandeel:0.25},
};

// ── MODELS (was index.html regel 3029) ──
window.MODELS ={Ford:['Focus','Fiesta','Mondeo','Kuga','Puma','Transit','Ranger'],Volkswagen:['Golf','Polo','Passat','Tiguan','T-Roc','ID.3','ID.4'],BMW:['1 Serie','3 Serie','5 Serie','X1','X3','X5','M3'],Mercedes:['A-Klasse','C-Klasse','E-Klasse','GLA','GLC','GLE'],Audi:['A3','A4','A6','Q3','Q5','Q7'],Opel:['Astra','Corsa','Insignia','Mokka'],Peugeot:['208','308','2008','3008'],Renault:['Clio','Megane','Captur','Zoe'],Toyota:['Yaris','Corolla','RAV4','Prius'],Skoda:['Fabia','Octavia','Superb','Karoq'],Seat:['Ibiza','Leon','Ateca'],Hyundai:['i20','i30','Tucson','Kona'],Kia:['Picanto','Ceed','Sportage','EV6'],Volvo:['V60','XC40','XC60','XC90'],Nissan:['Juke','Qashqai','X-Trail','Leaf'],Citroën:['C3','C4','Berlingo'],Fiat:['500','Panda','Tipo'],Honda:['Jazz','Civic','CR-V']};

// ── MOTORS (was index.html regel 3030) ──
window.MOTORS =['1.0 TSI/EcoBoost','1.2 TDI','1.4 TDI','1.5 TDI','1.5 TSI','1.6 TDI/HDI','1.8 TSI','2.0 TDI','2.0 TSI/TFSI','2.0 TDCi','Hybrid','PHEV','Elektrisch'];

// ── DTCDB (was index.html regel 3033) ──
window.DTCDB ={
  // Brandstof & Lucht
  P0087:{desc:'Brandstofdruk te laag',            body:'Brandstofpomp, filter of drukregelaar defect.',               sev:'high'},
  P0088:{desc:'Brandstofdruk te hoog',            body:'Drukregelaar defect of retourleiding geblokkeerd.',           sev:'high'},
  P0171:{desc:'Systeem te mager (bank 1)',         body:'Vacuümlek, MAF vuil, brandstofpomp zwak of injector verstopt.',sev:'med'},
  P0172:{desc:'Systeem te rijk (bank 1)',          body:'Lekkende injector, defecte O2 sensor of hoge brandstofdruk.',sev:'med'},
  P0174:{desc:'Systeem te mager (bank 2)',         body:'Zelfde als P0171 maar bank 2.',                              sev:'med'},
  P0175:{desc:'Systeem te rijk (bank 2)',          body:'Zelfde als P0172 maar bank 2.',                              sev:'med'},
  // Ontsteking
  P0300:{desc:'Willekeurige ontsteking gemist',   body:'Bougies, bobines, brandstofdruk of compressie controleren.',  sev:'high'},
  P0301:{desc:'Cilinder 1 ontsteking gemist',     body:'Bougie, bobine of injector cilinder 1.',                     sev:'high'},
  P0302:{desc:'Cilinder 2 ontsteking gemist',     body:'Bougie, bobine of injector cilinder 2.',                     sev:'high'},
  P0303:{desc:'Cilinder 3 ontsteking gemist',     body:'Bougie, bobine of injector cilinder 3.',                     sev:'high'},
  P0304:{desc:'Cilinder 4 ontsteking gemist',     body:'Bougie, bobine of injector cilinder 4.',                     sev:'high'},
  P0305:{desc:'Cilinder 5 ontsteking gemist',     body:'Bougie, bobine of injector cilinder 5.',                     sev:'high'},
  P0306:{desc:'Cilinder 6 ontsteking gemist',     body:'Bougie, bobine of injector cilinder 6.',                     sev:'high'},
  // MAF & Luchtinlaat
  P0100:{desc:'MAF sensor circuit probleem',      body:'MAF sensor defect of verbindingsprobleem.',                  sev:'med'},
  P0101:{desc:'MAF circuit buiten bereik',        body:'Vuile MAF, luchtfilter verstopt of vacuümlek.',              sev:'med'},
  P0102:{desc:'MAF circuit laag signaal',         body:'MAF sensor of bedrading defect.',                            sev:'med'},
  P0103:{desc:'MAF circuit hoog signaal',         body:'MAF sensor of bedrading defect.',                            sev:'med'},
  // Temperatuursensoren
  P0110:{desc:'Inlaatlucht temp sensor',          body:'IAT sensor of bedrading defect.',                            sev:'low'},
  P0115:{desc:'Koelwater temp sensor circuit',    body:'ECT sensor of bedrading defect.',                            sev:'med'},
  P0116:{desc:'Koelwater temp buiten bereik',     body:'ECT sensor of thermostaat probleem.',                        sev:'med'},
  P0128:{desc:'Koelant temp te laag',             body:'Thermostaat vast open of defect.',                           sev:'low'},
  P0217:{desc:'Motor oververhitting',             body:'Koelvloeistofpeil, waterpomp, thermostaat of radiateur.',    sev:'high'},
  // O2 Sensoren
  P0130:{desc:'O2 sensor circuit B1S1',           body:'Lambda sensor voor-kat defect.',                             sev:'med'},
  P0131:{desc:'O2 sensor laag voltage B1S1',      body:'Lambda sensor of vacuümlek.',                                sev:'med'},
  P0132:{desc:'O2 sensor hoog voltage B1S1',      body:'Lambda sensor of rijk mengsel.',                             sev:'med'},
  P0133:{desc:'O2 sensor traag B1S1',             body:'Lambda sensor versleten of vergiftigd.',                     sev:'med'},
  P0136:{desc:'O2 sensor circuit B1S2',           body:'Lambda sensor na-kat defect.',                               sev:'med'},
  P0141:{desc:'O2 sensor verwarming B1S2',        body:'Verwarmingselement lambda sensor defect.',                   sev:'med'},
  // Nokkenas & Timing
  P0010:{desc:'Nokkenas actuator circuit',        body:'VVT solenoïde of bedrading defect.',                         sev:'high'},
  P0011:{desc:'Nokkenas te vroeg (intake B1)',    body:'VVT solenoïde, oliepeil of kettingspanning.',                sev:'high'},
  P0012:{desc:'Nokkenas te laat (intake B1)',     body:'VVT solenoïde of camshaft positie sensor.',                  sev:'high'},
  P0016:{desc:'Krukas/nokkenas verhouding fout',  body:'Kettingrek, timing of sensor defect.',                       sev:'high'},
  P0340:{desc:'Nokkenas positie sensor circuit',  body:'CMP sensor of toonwiel defect.',                             sev:'high'},
  // Emissie
  P0400:{desc:'EGR stroom probleem',              body:'EGR klep of leiding verstopt.',                              sev:'med'},
  P0401:{desc:'EGR stroom te laag',               body:'EGR klep verstopt of defect.',                               sev:'med'},
  P0420:{desc:'Katalysator efficiëntie laag B1',  body:'Versleten kat of defecte O2 sensor na-kat.',                 sev:'med'},
  P0430:{desc:'Katalysator efficiëntie laag B2',  body:'Zelfde als P0420 maar bank 2.',                              sev:'med'},
  P0440:{desc:'Verdampingssysteem lek',           body:'Tankdop, EVAP systeem of leiding lek.',                      sev:'low'},
  P0442:{desc:'EVAP systeem klein lek',           body:'Tankdop of EVAP leiding lek.',                               sev:'low'},
  P0455:{desc:'EVAP systeem groot lek',           body:'Tankdop los, slang af of purge klep defect.',                sev:'low'},
  // Accu & Laden
  P0560:{desc:'Systeemspanning probleem',         body:'Accu of alternator probleem.',                               sev:'med'},
  P0562:{desc:'Systeemspanning te laag',          body:'Accu zwak of alternator ladt niet.',                         sev:'high'},
  P0563:{desc:'Systeemspanning te hoog',          body:'Spanningsregelaar in alternator defect.',                    sev:'high'},
  // Transmissie
  P0700:{desc:'Transmissie besturing fout',       body:'TCM fout — zie ook transmissie codes.',                      sev:'high'},
  P0715:{desc:'Ingangs/turbine speed sensor',     body:'Speed sensor of bedrading defect.',                          sev:'med'},
  P0720:{desc:'Uitgangs speed sensor',            body:'Speed sensor of bedrading defect.',                          sev:'med'},
  // Communicatie
  U0001:{desc:'CAN bus communicatie fout',        body:'CAN bus bedrading of module defect.',                        sev:'high'},
  U0100:{desc:'Communicatie PCM verloren',        body:'PCM voeding of CAN bus probleem.',                           sev:'high'},
  U0101:{desc:'Communicatie TCM verloren',        body:'TCM of CAN bus probleem.',                                   sev:'high'},
};

// ── DTC_OMSCHRIJVING — generieke codes met alleen een omschrijving ──
// (15-10-2026) DTCDB heeft 56 codes, en elke code daarin moet een herstelplan
// hebben (test-dtcplan.js). Op een Mazda CX-5 stonden daardoor P0421, P2096,
// P0524 en P2119 als "Onbekende code" in beeld, en via UDS (pidlane-uds.js)
// ook elke ABS-, airbag- of netwerkcode. Deze tabel geeft alleen de tekst;
// een plan volgt nog steeds op voorvoegsel uit DTC_PLAN, als dat er is.
// dtcInfo() zoekt hier ná DTCDB en vóór de tekst van een ander merk.
window.DTC_OMSCHRIJVING = {
  P0106:{desc:'MAP-sensor bereik/prestatie', body:'Inlaatdruksensor, slang of vacuümlek.', sev:'med'},
  P0107:{desc:'MAP-sensor laag signaal', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0108:{desc:'MAP-sensor hoog signaal', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0112:{desc:'Inlaatluchttemperatuursensor laag signaal', body:'IAT-sensor of bedrading.', sev:'low'},
  P0113:{desc:'Inlaatluchttemperatuursensor hoog signaal', body:'IAT-sensor, stekker los of bedrading.', sev:'low'},
  P0117:{desc:'Koelvloeistoftemperatuursensor laag signaal', body:'ECT-sensor of bedrading.', sev:'med'},
  P0118:{desc:'Koelvloeistoftemperatuursensor hoog signaal', body:'ECT-sensor, stekker los of bedrading.', sev:'med'},
  P0121:{desc:'Gasklepstandsensor A bereik/prestatie', body:'Gasklephuis of sensor.', sev:'med'},
  P0122:{desc:'Gasklepstandsensor A laag signaal', body:'Sensor of bedrading.', sev:'med'},
  P0123:{desc:'Gasklepstandsensor A hoog signaal', body:'Sensor of bedrading.', sev:'med'},
  P0125:{desc:'Koelvloeistof te koud voor gesloten regeling', body:'Thermostaat of temperatuursensor.', sev:'low'},
  P0135:{desc:'Lambdasondeverwarming circuit B1S1', body:'Verwarmingselement van de sonde, zekering of bedrading.', sev:'med'},
  P0137:{desc:'Lambdasonde laag voltage B1S2', body:'Sonde achter de katalysator, of een uitlaatlek.', sev:'med'},
  P0138:{desc:'Lambdasonde hoog voltage B1S2', body:'Sonde achter de katalysator of bedrading.', sev:'med'},
  P0139:{desc:'Lambdasonde traag B1S2', body:'Verouderde sonde achter de katalysator.', sev:'low'},
  P0155:{desc:'Lambdasondeverwarming circuit B2S1', body:'Verwarmingselement van de sonde of bedrading.', sev:'med'},
  P0161:{desc:'Lambdasondeverwarming circuit B2S2', body:'Verwarmingselement van de sonde of bedrading.', sev:'med'},
  P0201:{desc:'Injector circuit cilinder 1', body:'Injector, stekker of bedrading.', sev:'high'},
  P0202:{desc:'Injector circuit cilinder 2', body:'Injector, stekker of bedrading.', sev:'high'},
  P0203:{desc:'Injector circuit cilinder 3', body:'Injector, stekker of bedrading.', sev:'high'},
  P0204:{desc:'Injector circuit cilinder 4', body:'Injector, stekker of bedrading.', sev:'high'},
  P0221:{desc:'Gasklepstandsensor B bereik/prestatie', body:'Gasklephuis of sensor.', sev:'med'},
  P0222:{desc:'Gasklepstandsensor B laag signaal', body:'Sensor of bedrading.', sev:'med'},
  P0223:{desc:'Gasklepstandsensor B hoog signaal', body:'Sensor of bedrading.', sev:'med'},
  P0234:{desc:'Turbo overdruk', body:'Wastegate, laaddrukregelaar of vacuümslang.', sev:'high'},
  P0299:{desc:'Te weinig laaddruk', body:'Lek in de laadluchtleiding, wastegate of turbo.', sev:'high'},
  P0307:{desc:'Cilinder 7 ontsteking gemist', body:'Bougie, bobine of injector van cilinder 7.', sev:'high'},
  P0308:{desc:'Cilinder 8 ontsteking gemist', body:'Bougie, bobine of injector van cilinder 8.', sev:'high'},
  P0325:{desc:'Klopsensor 1 circuit (bank 1)', body:'Klopsensor of bedrading.', sev:'med'},
  P0335:{desc:'Krukaspositiesensor A circuit', body:'CKP-sensor of bedrading — de motor kan afslaan of niet starten.', sev:'high'},
  P0336:{desc:'Krukaspositiesensor A bereik/prestatie', body:'CKP-sensor, vervuild of beschadigd triggerwiel.', sev:'high'},
  P0341:{desc:'Nokkenaspositiesensor A bereik/prestatie (bank 1)', body:'CMP-sensor, of een verlopen distributie.', sev:'med'},
  P0351:{desc:'Bobine A primair/secundair circuit', body:'Bobine of bedrading van cilinder 1.', sev:'high'},
  P0352:{desc:'Bobine B primair/secundair circuit', body:'Bobine of bedrading van cilinder 2.', sev:'high'},
  P0353:{desc:'Bobine C primair/secundair circuit', body:'Bobine of bedrading van cilinder 3.', sev:'high'},
  P0354:{desc:'Bobine D primair/secundair circuit', body:'Bobine of bedrading van cilinder 4.', sev:'high'},
  P0380:{desc:'Gloeibougie circuit A', body:'Gloeibougie, gloeirelais of bedrading.', sev:'med'},
  P0402:{desc:'EGR-stroom te hoog', body:'EGR-klep blijft open hangen.', sev:'med'},
  P0403:{desc:'EGR-aansturing circuit', body:'EGR-klep of bedrading.', sev:'med'},
  P0404:{desc:'EGR bereik/prestatie', body:'EGR-klep vervuild of positiesensor.', sev:'med'},
  P0410:{desc:'Secundaire luchtinjectie systeem', body:'Luchtpomp, klep of relais.', sev:'med'},
  P0411:{desc:'Secundaire luchtinjectie onjuiste stroom', body:'Luchtpomp of terugslagklep.', sev:'med'},
  P0421:{desc:'Opwarmkatalysator rendement te laag (bank 1)', body:'Katalysator dicht bij de motor verouderd, of een lambdasonde wijkt af.', sev:'med'},
  P0441:{desc:'EVAP onjuiste spoelstroom', body:'Spoelklep of slang.', sev:'low'},
  P0443:{desc:'EVAP spoelklep circuit', body:'Spoelklep of bedrading.', sev:'low'},
  P0446:{desc:'EVAP ontluchtingsklep circuit', body:'Ontluchtingsklep of koolstoffilter.', sev:'low'},
  P0456:{desc:'EVAP zeer klein lek', body:'Tankdop, slang of koolstoffilter.', sev:'low'},
  P0457:{desc:'EVAP lek: tankdop los of ontbreekt', body:'Tankdop vastdraaien of vervangen.', sev:'low'},
  P0460:{desc:'Brandstofniveausensor A circuit', body:'Vlotter in de tank of bedrading.', sev:'low'},
  P0461:{desc:'Brandstofniveausensor A bereik/prestatie', body:'Vlotter in de tank hangt of geeft sprongen.', sev:'low'},
  P0462:{desc:'Brandstofniveausensor A laag signaal', body:'Vlotter of bedrading.', sev:'low'},
  P0463:{desc:'Brandstofniveausensor A hoog signaal', body:'Vlotter of bedrading.', sev:'low'},
  P0480:{desc:'Koelventilator 1 aansturing circuit', body:'Ventilatorrelais, zekering of motor — kans op oververhitting.', sev:'high'},
  P0500:{desc:'Snelheidssensor voertuig A', body:'Snelheidssensor of ABS-signaal.', sev:'med'},
  P0505:{desc:'Stationairregeling', body:'Stationairklep of gasklephuis vervuild.', sev:'med'},
  P0506:{desc:'Stationair toerental lager dan verwacht', body:'Gasklephuis vervuild of vacuümlek.', sev:'low'},
  P0507:{desc:'Stationair toerental hoger dan verwacht', body:'Vacuümlek of gasklephuis.', sev:'low'},
  P0520:{desc:'Oliedruksensor of -schakelaar circuit', body:'Sensor of bedrading.', sev:'med'},
  P0521:{desc:'Oliedruksensor bereik/prestatie', body:'Sensor, oliepeil of oliepomp.', sev:'med'},
  P0522:{desc:'Oliedruksensor laag signaal', body:'Sensor of bedrading — controleer eerst het oliepeil.', sev:'med'},
  P0523:{desc:'Oliedruksensor hoog signaal', body:'Sensor of bedrading.', sev:'med'},
  P0524:{desc:'Motoroliedruk te laag', body:'Oliepeil, oliepomp of lagerslijtage — stop met rijden als het lampje brandt.', sev:'high'},
  P0601:{desc:'Regeleenheid: geheugen checksumfout', body:'Software of de regeleenheid zelf.', sev:'high'},
  P0603:{desc:'Regeleenheid: KAM-geheugenfout', body:'Accu is los geweest of de regeleenheid.', sev:'med'},
  P0606:{desc:'Regeleenheid: processorfout', body:'De regeleenheid zelf, of een voedings- of massaprobleem.', sev:'high'},
  P0641:{desc:'Sensorreferentiespanning A circuit', body:'Kortsluiting in een sensor op de 5V-lijn.', sev:'high'},
  P0651:{desc:'Sensorreferentiespanning B circuit', body:'Kortsluiting in een sensor op de 5V-lijn.', sev:'high'},
  P0705:{desc:'Keuzestandsensor (PRNDL) circuit', body:'Keuzeschakelaar van de bak of bedrading.', sev:'med'},
  P0730:{desc:'Verkeerde overbrengingsverhouding', body:'Slip in de bak, olie of hydrauliek.', sev:'high'},
  P0741:{desc:'Koppelomvormer-lockup blijft open', body:'Lockup-klep of olie van de bak.', sev:'med'},
  P0750:{desc:'Schakelmagneetventiel A', body:'Magneetventiel of bedrading van de bak.', sev:'high'},
  P2002:{desc:'Roetfilter rendement te laag (bank 1)', body:'Roetfilter beschadigd of drukverschilsensor.', sev:'med'},
  P2004:{desc:'Inlaatspruitstukkleppen blijven open (bank 1)', body:'Spruitstukkleppen of hun aansturing.', sev:'low'},
  P2096:{desc:'Brandstoftrim na katalysator te mager (bank 1)', body:'Uitlaatlek vóór de achterste sonde, of een sonde wijkt af.', sev:'med'},
  P2097:{desc:'Brandstoftrim na katalysator te rijk (bank 1)', body:'Sonde wijkt af, of te rijk mengsel.', sev:'med'},
  P2098:{desc:'Brandstoftrim na katalysator te mager (bank 2)', body:'Uitlaatlek vóór de achterste sonde, of een sonde wijkt af.', sev:'med'},
  P2099:{desc:'Brandstoftrim na katalysator te rijk (bank 2)', body:'Sonde wijkt af, of te rijk mengsel.', sev:'med'},
  P2101:{desc:'Gasklepmotor circuit bereik/prestatie', body:'Gasklephuis of bedrading — de motor kan in noodloop gaan.', sev:'high'},
  P2107:{desc:'Gasklepaansturing: processorfout', body:'Regeleenheid of gasklephuis — noodloop.', sev:'high'},
  P2111:{desc:'Gasklep blijft open hangen', body:'Gasklephuis vervuild of defect.', sev:'high'},
  P2112:{desc:'Gasklep blijft dicht hangen', body:'Gasklephuis vervuild of defect.', sev:'high'},
  P2119:{desc:'Gasklephuis bereik/prestatie', body:'Gasklephuis vervuild of defect — noodloop mogelijk.', sev:'high'},
  P2135:{desc:'Gasklepstandsensor A/B correlatie', body:'Gasklephuis of bedrading.', sev:'high'},
  P2138:{desc:'Gaspedaalsensor D/E correlatie', body:'Gaspedaal of bedrading.', sev:'high'},
  P2187:{desc:'Systeem te mager stationair (bank 1)', body:'Vacuümlek of ontluchting carter.', sev:'med'},
  P2188:{desc:'Systeem te rijk stationair (bank 1)', body:'Injector lekt of spoelklep blijft open.', sev:'med'},
  P2195:{desc:'Lambdasonde blijft mager B1S1', body:'Sonde of vacuümlek.', sev:'med'},
  P2196:{desc:'Lambdasonde blijft rijk B1S1', body:'Sonde of te rijk mengsel.', sev:'med'},
  P2270:{desc:'Lambdasonde blijft mager B1S2', body:'Sonde achter de katalysator of uitlaatlek.', sev:'med'},
  P2271:{desc:'Lambdasonde blijft rijk B1S2', body:'Sonde achter de katalysator.', sev:'med'},
  P242F:{desc:'Roetfilter: asophoping', body:'Roetfilter vol met as — regeneratie helpt niet meer.', sev:'med'},
  P2463:{desc:'Roetfilter: roetophoping', body:'Roetfilter vol — regeneratie nodig.', sev:'med'},
  U0073:{desc:'Communicatiebus uitgeschakeld (bus off)', body:'CAN-bedrading, kortsluiting of een regeleenheid.', sev:'high'},
  U0121:{desc:'Geen communicatie met ABS', body:'ABS-regeleenheid, voeding of CAN-bedrading.', sev:'high'},
  U0140:{desc:'Geen communicatie met carrosseriemodule (BCM)', body:'BCM, voeding of CAN-bedrading.', sev:'med'},
  U0151:{desc:'Geen communicatie met airbagmodule', body:'Airbagmodule, voeding of CAN-bedrading.', sev:'high'},
  U0155:{desc:'Geen communicatie met instrumentenpaneel', body:'Instrumentenpaneel, voeding of CAN-bedrading.', sev:'med'},
  C0035:{desc:'Wielsnelheidsensor linksvoor circuit', body:'Sensor, bedrading of vuil op de sensorring — ABS kan uitvallen.', sev:'high'},
  C0040:{desc:'Wielsnelheidsensor rechtsvoor circuit', body:'Sensor, bedrading of vuil op de sensorring — ABS kan uitvallen.', sev:'high'},
  C0045:{desc:'Wielsnelheidsensor linksachter circuit', body:'Sensor, bedrading of vuil op de sensorring — ABS kan uitvallen.', sev:'high'},
  C0050:{desc:'Wielsnelheidsensor rechtsachter circuit', body:'Sensor, bedrading of vuil op de sensorring — ABS kan uitvallen.', sev:'high'},
};

// ── DTC_OMSCHRIJVING, aanvulling: 212 algemene P0/P2-codes (23-10-2026) ──
// Algemene codes (SAE J2012) betekenen bij elk merk hetzelfde. De tekst komt
// uit mytrile/obd-trouble-codes (MIT, © 2014 Dimitar Kostov), vertaald — maar
// níét op het codenummer van die lijst: daar staat 252 van de 377 vergeleken
// codes een of meer plaatsen verschoven (P0205 heet er cilinder 4, P0600
// zegt er iets anders dan "seriële verbinding"). Elke regel hieronder is
// alleen opgenomen als zijn inhoud — onderdeel, letter, cilinder, bank en
// sensor, soort storing — overeenkomt met wat python-OBD bij díé code zegt.
// Uitleg in PIDLANE-ARCHIEF.md (23-10-2026). test-dtcsae.js toetst dat.
Object.assign(window.DTC_OMSCHRIJVING, {
  P0104:{desc:'Luchtmassameter (MAF) storing met tussenpozen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0105:{desc:'Inlaatspruitstukdruk/luchtdruk (MAP/BARO) circuitstoring', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0109:{desc:'Inlaatspruitstukdruk/luchtdruk (MAP/BARO) storing met tussenpozen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0119:{desc:'Koelvloeistoftemperatuur storing met tussenpozen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0126:{desc:'Koelvloeistof te koud voor stabiel bedrijf (thermostaat?)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0134:{desc:'Lambdasonde circuit geen activiteit (bank 1, sensor 1)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0140:{desc:'Lambdasonde circuit geen activiteit (bank 1, sensor 2)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0143:{desc:'Lambdasonde spanning te laag (bank 1, sensor 3)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0144:{desc:'Lambdasonde spanning te hoog (bank 1, sensor 3)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0146:{desc:'Lambdasonde circuit geen activiteit (bank 1, sensor 3)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0151:{desc:'Lambdasonde spanning te laag (bank 2, sensor 1)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0152:{desc:'Lambdasonde spanning te hoog (bank 2, sensor 1)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0154:{desc:'Lambdasonde circuit geen activiteit (bank 2, sensor 1)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0157:{desc:'Lambdasonde spanning te laag (bank 2, sensor 2)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0158:{desc:'Lambdasonde spanning te hoog (bank 2, sensor 2)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0160:{desc:'Lambdasonde circuit geen activiteit (bank 2, sensor 2)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0163:{desc:'Lambdasonde spanning te laag (bank 2, sensor 3)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0164:{desc:'Lambdasonde spanning te hoog (bank 2, sensor 3)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0166:{desc:'Lambdasonde circuit geen activiteit (bank 2, sensor 3)', body:'Sonde, stekker of bedrading; een uitlaatlek vóór de sonde geeft hetzelfde beeld.', sev:'low'},
  P0170:{desc:'Brandstofcorrectie buiten bereik (bank 1)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0173:{desc:'Brandstofcorrectie buiten bereik (bank 2)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0176:{desc:'Brandstofsamenstellingssensor (ethanol) circuitstoring', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0177:{desc:'Brandstofsamenstellingssensor (ethanol) circuit bereik/werking', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0178:{desc:'Brandstofsamenstellingssensor (ethanol) signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0180:{desc:'Brandstoftemperatuursensor A circuitstoring', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0181:{desc:'Brandstoftemperatuursensor A circuit bereik/werking', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0182:{desc:'Brandstoftemperatuursensor A signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0183:{desc:'Brandstoftemperatuursensor A signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0184:{desc:'Brandstoftemperatuursensor A storing met tussenpozen', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0185:{desc:'Brandstoftemperatuursensor B circuitstoring', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0186:{desc:'Brandstoftemperatuursensor B circuit bereik/werking', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0187:{desc:'Brandstoftemperatuursensor B signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0188:{desc:'Brandstoftemperatuursensor B signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0190:{desc:'Raildruksensor circuitstoring', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0192:{desc:'Raildruksensor signaal te laag', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0193:{desc:'Raildruksensor signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0194:{desc:'Raildruksensor storing met tussenpozen', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0195:{desc:'Olietemperatuursensor storing', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0196:{desc:'Olietemperatuursensor bereik/werking', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0197:{desc:'Olietemperatuursensor te laag', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0198:{desc:'Olietemperatuursensor te hoog', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0213:{desc:'Koudstartinjector 1 storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0214:{desc:'Koudstartinjector 2 storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0215:{desc:'Afslagklep motor storing', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0220:{desc:'Gasklep/pedaalpositiesensor B circuitstoring', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0224:{desc:'Gasklep/pedaalpositiesensor B storing met tussenpozen', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0225:{desc:'Gasklep/pedaalpositiesensor C circuitstoring', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0226:{desc:'Gasklep/pedaalpositiesensor C circuit bereik/werking', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0227:{desc:'Gasklep/pedaalpositiesensor C signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0228:{desc:'Gasklep/pedaalpositiesensor C signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0230:{desc:'Brandstofpomp, primair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0231:{desc:'Brandstofpomp, secundair circuit te laag', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0232:{desc:'Brandstofpomp, secundair circuit te hoog', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0233:{desc:'Brandstofpomp, secundair circuit storing met tussenpozen', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0251:{desc:'Doseerregeling inspuitpomp A storing (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0252:{desc:'Doseerregeling inspuitpomp A bereik/werking (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0253:{desc:'Doseerregeling inspuitpomp A te laag (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0254:{desc:'Doseerregeling inspuitpomp A te hoog (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0255:{desc:'Doseerregeling inspuitpomp A storing met tussenpozen (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0256:{desc:'Doseerregeling inspuitpomp B storing (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0257:{desc:'Doseerregeling inspuitpomp B bereik/werking (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0258:{desc:'Doseerregeling inspuitpomp B te laag (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0260:{desc:'Doseerregeling inspuitpomp B storing met tussenpozen (nok/rotor/injector)', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0261:{desc:'Injectorcircuit cilinder 1 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0262:{desc:'Injectorcircuit cilinder 1 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0263:{desc:'Cilinder 1 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0264:{desc:'Injectorcircuit cilinder 2 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0265:{desc:'Injectorcircuit cilinder 2 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0266:{desc:'Cilinder 2 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0267:{desc:'Injectorcircuit cilinder 3 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0268:{desc:'Injectorcircuit cilinder 3 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0270:{desc:'Injectorcircuit cilinder 4 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0271:{desc:'Injectorcircuit cilinder 4 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0272:{desc:'Cilinder 4 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0273:{desc:'Injectorcircuit cilinder 5 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0274:{desc:'Injectorcircuit cilinder 5 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0275:{desc:'Cilinder 5 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0276:{desc:'Injectorcircuit cilinder 6 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0277:{desc:'Injectorcircuit cilinder 6 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0278:{desc:'Cilinder 6 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0280:{desc:'Injectorcircuit cilinder 7 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0281:{desc:'Cilinder 7 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0282:{desc:'Injectorcircuit cilinder 8 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0283:{desc:'Injectorcircuit cilinder 8 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0284:{desc:'Cilinder 8 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0285:{desc:'Injectorcircuit cilinder 9 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0286:{desc:'Injectorcircuit cilinder 9 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0287:{desc:'Cilinder 9 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0288:{desc:'Injectorcircuit cilinder 10 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0290:{desc:'Cilinder 10 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0291:{desc:'Injectorcircuit cilinder 11 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0292:{desc:'Injectorcircuit cilinder 11 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0293:{desc:'Cilinder 11 levert te weinig bijdrage (balans)', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0294:{desc:'Injectorcircuit cilinder 12 te laag', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0295:{desc:'Injectorcircuit cilinder 12 te hoog', body:'Injector, stekker of bedrading van die cilinder.', sev:'high'},
  P0310:{desc:'Misfire cilinder 10', body:'Bougie, bobine of injector van die cilinder; doorrijden kan de katalysator beschadigen.', sev:'high'},
  P0311:{desc:'Misfire cilinder 11', body:'Bougie, bobine of injector van die cilinder; doorrijden kan de katalysator beschadigen.', sev:'high'},
  P0320:{desc:'Toerentalsignaal ontsteking/verdeler storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0321:{desc:'Toerentalsignaal ontsteking/verdeler bereik/werking', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0322:{desc:'Toerentalsignaal ontsteking/verdeler geen signaal', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0323:{desc:'Toerentalsignaal ontsteking/verdeler storing met tussenpozen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0337:{desc:'Krukassensor A signaal te laag', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0338:{desc:'Krukassensor A signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0350:{desc:'Bobine, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0355:{desc:'Bobine E, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0356:{desc:'Bobine F, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0357:{desc:'Bobine G, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0358:{desc:'Bobine H, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0360:{desc:'Bobine J, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0361:{desc:'Bobine K, primair/secundair circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0370:{desc:'Hoge-resolutie referentiesignaal A storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0371:{desc:'Hoge-resolutie referentiesignaal A te veel pulsen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0372:{desc:'Hoge-resolutie referentiesignaal A te weinig pulsen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0373:{desc:'Hoge-resolutie referentiesignaal A onregelmatige pulsen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0375:{desc:'Hoge-resolutie referentiesignaal B storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0376:{desc:'Hoge-resolutie referentiesignaal B te veel pulsen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0377:{desc:'Hoge-resolutie referentiesignaal B te weinig pulsen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0378:{desc:'Hoge-resolutie referentiesignaal B onregelmatige pulsen', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0381:{desc:'Gloeibougie-controlelampje, circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0385:{desc:'Krukassensor B circuitstoring', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0386:{desc:'Krukassensor B circuit bereik/werking', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0387:{desc:'Krukassensor B signaal te laag', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0388:{desc:'Krukassensor B signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'high'},
  P0405:{desc:'EGR-sensor A signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0406:{desc:'EGR-sensor A signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0407:{desc:'EGR-sensor B signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0412:{desc:'Omschakelklep secundaire lucht A circuitstoring', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0413:{desc:'Omschakelklep secundaire lucht A circuit onderbroken', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0414:{desc:'Omschakelklep secundaire lucht A circuit kortgesloten', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0415:{desc:'Omschakelklep secundaire lucht B circuitstoring', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0416:{desc:'Omschakelklep secundaire lucht B circuit onderbroken', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0417:{desc:'Omschakelklep secundaire lucht B circuit kortgesloten', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0422:{desc:'Hoofdkatalysator rendement te laag (bank 1)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0423:{desc:'Verwarmde katalysator rendement te laag (bank 1)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0424:{desc:'Verwarmde katalysator te koud (bank 1)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0426:{desc:'Katalysatortemperatuursensor bereik/werking (bank 1)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0427:{desc:'Katalysatortemperatuursensor signaal te laag (bank 1)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0431:{desc:'Voorkatalysator rendement te laag (bank 2)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0432:{desc:'Hoofdkatalysator rendement te laag (bank 2)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0433:{desc:'Verwarmde katalysator rendement te laag (bank 2)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0434:{desc:'Verwarmde katalysator te koud (bank 2)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0436:{desc:'Katalysatortemperatuursensor bereik/werking (bank 2)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0437:{desc:'Katalysatortemperatuursensor signaal te laag (bank 2)', body:'Katalysator verouderd, of een lambdasonde die verkeerd meet.', sev:'low'},
  P0444:{desc:'EVAP-spoelklep circuit onderbroken', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0445:{desc:'EVAP-spoelklep circuit kortgesloten', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0447:{desc:'EVAP-ontluchtingsklep circuit onderbroken', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0448:{desc:'EVAP-ontluchtingsklep circuit kortgesloten', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0450:{desc:'EVAP-druksensor storing', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0451:{desc:'EVAP-druksensor bereik/werking', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0452:{desc:'EVAP-druksensor signaal te laag', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0453:{desc:'EVAP-druksensor signaal te hoog', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0454:{desc:'EVAP-druksensor storing met tussenpozen', body:'Dampopvang van de tank: klep, slang of tankdop.', sev:'low'},
  P0470:{desc:'Uitlaatgasdruksensor storing', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0471:{desc:'Uitlaatgasdruksensor bereik/werking', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0472:{desc:'Uitlaatgasdruksensor te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0473:{desc:'Uitlaatgasdruksensor te hoog', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0474:{desc:'Uitlaatgasdruksensor storing met tussenpozen', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0475:{desc:'Uitlaatdrukregelklep storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0476:{desc:'Uitlaatdrukregelklep bereik/werking', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0477:{desc:'Uitlaatdrukregelklep te laag', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0478:{desc:'Uitlaatdrukregelklep te hoog', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0481:{desc:'Koelventilator 2, stuurcircuit storing', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0482:{desc:'Koelventilator 3, stuurcircuit storing', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0483:{desc:'Koelventilator, plausibiliteitscontrole storing', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0484:{desc:'Koelventilator, overstroom in circuit', body:'Onderdeel, stekker of bedrading.', sev:'high'},
  P0550:{desc:'Stuurbekrachtiging druksensor circuitstoring', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0551:{desc:'Stuurbekrachtiging druksensor circuit bereik/werking', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0552:{desc:'Stuurbekrachtiging druksensor signaal te laag', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0553:{desc:'Stuurbekrachtiging druksensor signaal te hoog', body:'Sensor, stekker of bedrading.', sev:'med'},
  P0561:{desc:'Boordspanning instabiel', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0565:{desc:'Cruise control, signaal aan storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0566:{desc:'Cruise control, signaal uit storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0567:{desc:'Cruise control, signaal hervatten storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0568:{desc:'Cruise control, signaal instellen storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0571:{desc:'Remschakelaar A (cruise control) circuitstoring', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0572:{desc:'Remschakelaar A (cruise control) signaal te laag', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0573:{desc:'Remschakelaar A (cruise control) signaal te hoog', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0600:{desc:'Seriële communicatieverbinding storing', body:'Regeleenheid zelf, of de voeding en de verbinding ernaartoe.', sev:'med'},
  P0602:{desc:'Regeleenheid: programmeerfout', body:'Regeleenheid zelf, of de voeding en de verbinding ernaartoe.', sev:'med'},
  P0604:{desc:'Regeleenheid: werkgeheugen (RAM) defect', body:'Regeleenheid zelf, of de voeding en de verbinding ernaartoe.', sev:'high'},
  P0605:{desc:'Regeleenheid: programmageheugen (ROM) defect', body:'Regeleenheid zelf, of de voeding en de verbinding ernaartoe.', sev:'high'},
  P0608:{desc:'Regeleenheid, snelheidsuitgang A storing', body:'Regeleenheid zelf, of de voeding en de verbinding ernaartoe.', sev:'low'},
  P0620:{desc:'Dynamo, stuurcircuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0654:{desc:'Toerentaluitgang, circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0655:{desc:'Controlelampje motor te heet, circuit Malfucntion', body:'Onderdeel, stekker of bedrading.', sev:'low'},
  P0701:{desc:'Automaatregeling bereik/werking', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0702:{desc:'Automaatregeling elektrisch', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0704:{desc:'Koppelingsschakelaar, circuit storing', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0706:{desc:'Keuzehendelsensor (PRNDL), circuit bereik/werking', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0707:{desc:'Keuzehendelsensor (PRNDL), circuit signaal te laag', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0708:{desc:'Keuzehendelsensor (PRNDL), circuit signaal te hoog', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0721:{desc:'Uitgaande-asturensensor automaat bereik/werking', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0722:{desc:'Uitgaande-asturensensor automaat geen signaal', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0723:{desc:'Uitgaande-asturensensor automaat storing met tussenpozen', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0724:{desc:'Remschakelaar B (koppelomvormer) signaal te hoog', body:'Onderdeel, stekker of bedrading.', sev:'med'},
  P0725:{desc:'Toerentalsignaal naar de automaat storing', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0726:{desc:'Toerentalsignaal naar de automaat bereik/werking', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0727:{desc:'Toerentalsignaal naar de automaat geen signaal', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0731:{desc:'Versnelling 1: verkeerde overbrengingsverhouding', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0732:{desc:'Versnelling 2: verkeerde overbrengingsverhouding', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0733:{desc:'Versnelling 3: verkeerde overbrengingsverhouding', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0734:{desc:'Versnelling 4: verkeerde overbrengingsverhouding', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0735:{desc:'Versnelling 5: verkeerde overbrengingsverhouding', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0742:{desc:'Lock-up koppelomvormer, circuit blijft aan', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0743:{desc:'Lock-up koppelomvormer, circuit elektrisch', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0744:{desc:'Lock-up koppelomvormer, circuit storing met tussenpozen', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0751:{desc:'Schakelmagneet A werking of blijft uit', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0752:{desc:'Schakelmagneet A blijft aan', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0753:{desc:'Schakelmagneet A elektrisch', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0754:{desc:'Schakelmagneet A storing met tussenpozen', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0755:{desc:'Schakelmagneet B storing', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
  P0756:{desc:'Schakelmagneet B werking of blijft uit', body:'Automatische bak: magneetklep, sensor, bedrading of olie.', sev:'med'},
});

// ── DTC_MERK — merkspecifieke codes en teksten ──
// Gesplitst van DTCDB op 31-07-2026: 7 codes (P0011, P0012, P0016, P0128,
// P0340, P0401, P0420) stonden zowel generiek als merkspecifiek in één
// objectliteraal. De laatste won, dus een Mazda kreeg BMW-tekst bij P0128.
// dtcInfo() in pidlane-bt.js kiest nu op merk en valt terug op generiek.
window.DTC_MERK = {
  // ── MAZDA SPECIFIEK (CX-5, Mazda3, Mazda6, CX-30) ──
  MAZDA: {
    P2006:{desc:'Inlaatspruitstuk klep gesloten (bank 1)',  body:'IMRC actuator of bedrading. CX-5 2.0/2.5: vacuümsysteem controleren.',sev:'med'},
    P2004:{desc:'Inlaatspruitstuk klep vast open',          body:'IMRC klep mechanisch vastgelopen.',                   sev:'med'},
    P2187:{desc:'Systeem te mager bij stationair (bank 1)', body:'Vacuümlek of brandstofsysteem. Mazda SkyActiv: inlaatgasket controleren.',sev:'med'},
    P0AA6:{desc:'Hybride accupakket spanning laag',         body:'Mazda M Hybrid: 24V mild-hybrid systeem fout.',       sev:'high'},
    P1260:{desc:'Diefstalbeveiliging actief',               body:'Immobiliser probleem — contactsleutel of transponder.',sev:'high'},
    P0A0F:{desc:'Aandrijfsysteem noodloopprogramma',        body:'Mazda M Hybrid: systeem vereist diagnose.',           sev:'high'},
    C1155:{desc:'ABS linksvoor wielsnelheid sensor',        body:'Wielsnelheidsensor of tand-ring defect.',             sev:'high'},
    C1165:{desc:'ABS rechtsvoor wielsnelheid sensor',       body:'Wielsnelheidsensor of tand-ring defect.',             sev:'high'},
    // B1318 stond tot 22-10-2026 in de algemene DTCDB; het is een Ford/Mazda-code.
    B1318:{desc:'Accu spanning laag',                       body:'Accu, alternator of lekstroom.',                      sev:'med'},
  },
  // ── VOLKSWAGEN / AUDI / SKODA / SEAT (VAG) ──
  VAG: {
    P0299:{desc:'Turbo/compressor ondervermogen',    body:'Turbo defect, intercooler lek of wastegate probleem.',      sev:'high'},
    P2015:{desc:'Inlaatspruitstuk positiesensor',    body:'Beroemd VW 2.0 TDI probleem — kleppenvlinder kapot.',      sev:'med'},
    P0401:{desc:'EGR onvoldoende doorstroom',        body:'EGR klep vastgelopen of vuil. Veel bij VW TDI.',           sev:'med'},
    P0420:{desc:'Katalysator efficiëntie laag (bank 1)',body:'Katalysator versleten of O2 sensor defect.',            sev:'med'},
    P0411:{desc:'Secundaire luchtinjectie fout',     body:'Secundaire luchtpomp of klep defect. VW/Audi benzine.',    sev:'med'},
    P0507:{desc:'Stationair toerental te hoog',      body:'Gasklep of luchtstroom meting fout.',                      sev:'med'},
    P1296:{desc:'Koelvloeistof temperatuursensor',   body:'CTS wisselt — veel bij VW/Audi 1.8/2.0 TSI.',             sev:'med'},
  },
  // ── TOYOTA / LEXUS ──
  TOYOTA: {
    P3000:{desc:'HV accusysteem fout',              body:'Hybride accupakket of BMS systeem.',                        sev:'high'},
    P0A80:{desc:'Vervang hybride accu',             body:'Toyota Prius/Auris/Yaris hybride: accu versleten.',         sev:'high'},
    P0500:{desc:'Voertuigsnelheid sensor',          body:'VSS sensor of bedrading defect.',                          sev:'med'},
    C1201:{desc:'Motorbesturing systeem fout',      body:'Toyota: ABS lamp + motorlamp samen — vaak MAP/TPS fout.',  sev:'high'},
    P1120:{desc:'Gasklep positiesensor',            body:'Toyota: TPS sub-sensor buiten bereik.',                    sev:'med'},
  },
  // ── FORD ──
  FORD: {
    P0191:{desc:'Brandstofdruk sensor bereik',      body:'Ford 1.0 EcoBoost: brandstofdruksensor of pomp.',          sev:'med'},
    P0340:{desc:'Nokkenas positiesensor circuit A', body:'CMP sensor of kettingrek. Ford 1.6 TDCi veel voorkomend.',sev:'high'},
    P246A:{desc:'Dieselroetfilter te vol',          body:'Ford TDCi: DPF regeneratie mislukt — snelweg rijden.',     sev:'med'},
    P2263:{desc:'Turbo/supercharger boost sensor',  body:'Ford EcoBoost: boost sensor of inlaatleiding lek.',        sev:'med'},
    B1318:{desc:'Accu spanning laag',               body:'Accu, alternator of lekstroom.',                            sev:'med'},
  },
  // ── OPEL / VAUXHALL ──
  OPEL: {
    P0597:{desc:'Thermostaat verwarmingselement',   body:'Thermostaat met elektrische verwarming defect. Veel Opel.', sev:'med'},
    P0016:{desc:'Krukas/nokkenas koppeling (bank 1 inlaat)',body:'Kettingrek of variabele klepdistributie fout.',     sev:'high'},
    P0017:{desc:'Krukas/nokkenas koppeling (bank 1 uitlaat)',body:'Kettingrek of VVT magneetventiel.',                sev:'high'},
  },
  // ── BMW / MINI ──
  BMW: {
    P0012:{desc:'A nokkenas timing over-teruggetrokken',body:'BMW: VANOS actuator of oliepeil te laag.',             sev:'high'},
    P0011:{desc:'A nokkenas timing over-gevorderd',  body:'BMW: VANOS magneetventiel of oliedruk.',                  sev:'high'},
    P0128:{desc:'Koelwater te laag (thermostaat)',   body:'Thermostaat vast open — veel BMW/Mini.',                  sev:'med'},
    P1340:{desc:'Ontstekingssysteem krukas sensor',  body:'BMW: CKP sensor of vliegwiel tand.',                      sev:'high'},
  },
};

// Labels voor in de tekst als een code van een ánder merk wordt geleend.
window.DTC_MERK_LABEL = {
  MAZDA: 'Mazda',
  VAG: 'VW/Audi/Skoda/Seat',
  TOYOTA: 'Toyota/Lexus',
  FORD: 'Ford',
  OPEL: 'Opel/Vauxhall',
  BMW: 'BMW/Mini',
};

// ── merkGroep() — één plek waar merknamen op een bucket worden gemapt ──
// Gebruikt door pidlane-bt.js en, sinds ronde 9, door applyVehiclePIDPreset()
// in pidlane-rijsituatie.js. Nieuwe merkregels horen hier en nergens anders.
//
// 26-08-2026 — ASYMMETRIE WEG. Twee van de negen merkregels toetsten op
// GELIJKHEID (m==='BMW', m==='VW'), de rest op prefix. Dat verschil zie je niet
// tot er een model in het merkveld staat: de normalisatie hieronder stript
// spaties en cijfers, dus 'BMW 320D' wordt 'BMWD' en 'VW GOLF' wordt 'VWGOLF'.
// Allebei mislukten ze de ===-vergelijking en vielen terug op '' — geen groep,
// dus geen merk-specifieke DTC-lookup (§14) en geen merk-preset. 'MINI COOPER'
// zat er via zijn prefix wél gewoon in. Alleen het kále merk werkte dus bij BMW
// en VW, en dat is net het geval dat je op een testbank invult en in de praktijk
// zelden binnenkrijgt — RDW levert 'merk' en 'handelsbenaming' apart, maar
// handmatige invoer en VIN-decoders zetten er wél een model achter.
//
// Testrun 4.7 vond de BMW-helft; VW kwam pas boven bij het narekenen, want
// blok 11 probeerde alleen MINI en BMW. Vandaar dat de regel nu STRUCTUREEL
// gelijk is voor alle merken in plaats van per merk goedgezet: er is geen
// tweede vorm meer die stil kan gaan afwijken. Bewaakt door test-merkgroep.js.
window.merkGroep = function merkGroep(merk){
  const m = String(merk||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
                            .toUpperCase().replace(/[^A-Z]/g,'');
  if(!m) return '';
  // Elk merk matcht op PREFIX. Geen enkele uitzondering — zie de comment boven
  // deze functie: twee ===-vergelijkingen lieten 'BMW 320D' en 'VW GOLF' vallen.
  const start = function(){
    for(let i=0;i<arguments.length;i++) if(m.indexOf(arguments[i])===0) return true;
    return false;
  };
  if(start('MAZDA')) return 'MAZDA';
  if(start('VOLKSWAGEN','VW','AUDI','SKODA','SEAT','CUPRA')) return 'VAG';
  if(start('TOYOTA','LEXUS')) return 'TOYOTA';
  if(start('FORD')) return 'FORD';
  if(start('OPEL','VAUXHALL')) return 'OPEL';
  if(start('BMW','MINI')) return 'BMW';
  return '';
};


// ── PIDS_EXTRA (was index.html regel 3142) ──
window.PIDS_EXTRA = {
  // Mazda CX-5 2018 specifieke PIDs (mode 21 — de comment zei ooit 22)
  // LET OP: dit object wordt NERGENS gelezen. De werkende definities staan
  // in pidlane-uitgebreid.js (UITGEBREID_DEFS), inclusief parse-functies en
  // een probe. Hier laten staan als historische referentie; niet uitbreiden.
  // 2101 is op 19-08-2026 op de CX-5 2018 gemeten: NO DATA. Hij is daarom uit
  // UITGEBREID_DEFS gehaald (de tabel die wél gelezen wordt). Hier blijft hij
  // staan als waarschuwing, want deze regel is precies de bron waaruit hij ooit
  // is overgenomen. Niet naar UITGEBREID_DEFS kopiëren.
  '2101':{name:'Motorolie temp (DOOD op CX-5 2018)', unit:'°C', min:-40, max:150, cat:'Mazda'},
  '2102':{name:'Turbodruk actueel',   unit:'kPa',min:0,   max:250, cat:'Mazda'},
  '210C':{name:'Klep timing inlaat',  unit:'°',  min:-50, max:50,  cat:'Mazda'},
  '210D':{name:'Klep timing uitlaat', unit:'°',  min:-50, max:50,  cat:'Mazda'},
  // Algemeen mode 01 extra
  '0149':{name:'Gaspedaal positie',   unit:'%',  min:0,   max:100, cat:'Rijden'},
  // 015A/015B stonden hier als "Hybride accu %" en "Hybride accu temp". J1979:
  // 015A is het relatieve gaspedaal, 015B de resterende levensduur van de
  // hybride accu in %. Rechtgezet op 26-09-2026 zodat niemand dit overneemt.
  '015A':{name:'Relatief gaspedaal',  unit:'%',  min:0,   max:100, cat:'Rijden'},
  '015B':{name:'Hybride accu %',      unit:'%',  min:0,   max:100, cat:'Electrisch'},
  '0143':{name:'Abs motorbelasting',  unit:'%',  min:0,   max:400, cat:'Motor'},   // max mee met ALL_PID_DEFS, zie daar
  '0146':{name:'Omgevingstemperatuur',unit:'°C', min:-40, max:60,  cat:'Temperatuur'},
  '015E':{name:'Brandstofverbruik',   unit:'L/h',min:0,   max:20,  cat:'Brandstof'},
  '015C':{name:'Motorolie temp',      unit:'°C', min:-40, max:150, cat:'Temperatuur'},
};

// ── BASIS_PIDS (was index.html regel 5150) ──
window.BASIS_PIDS = ['010C','0105','0104','010F','0142'];

// ── ANALYSE_PIDS (was index.html regel 5152) ──
window.ANALYSE_PIDS ={
  basis:     ['010C','0105','0104','0111','010D','0142','010F','010B'],
  brandstof: ['010C','010D','0104','0106','0107','0110','010B','010F','0144','0124','0115','015E','012F'],
  emissie:   ['0106','0107','0114','0115','0124','0134','0144','013C','013E','012E','0121'],
  rit:       ['010C','010D','0104','0111','0105','0110','010B','0106','0107','0149'],
  totaal:    ['010C','0105','0104','0111','010D','0142','010F','010B','0106','0107','0115','010E','011F'],
  // Accu-check: schakel naar accuspanning + laadcontext; basis blijft meelopen.
  accu:      ['0142','010C','0104','0105','0146','015B']
};

// ── ANALYSE_CATS (was index.html regel 5169) ──
window.ANALYSE_CATS = {
  basis:     ['Motor','Temp','Brandstof'],
  brandstof: ['Motor','Brandstof','Emissie'],
  emissie:   ['Emissie','Brandstof'],
  rit:       ['Motor','Brandstof','Temp','Emissie'],
  totaal:    ['Motor','Temp','Brandstof','Emissie','Overig'],
  accu:      ['Motor','Temp'],
};

// ── CORRELATION_RULES (was index.html regel 5605) ──
// ── De derde poort (#532, 16-10-2026) ──
// Een regel heeft nu een oordeel() met een NIVEAU: 'fout', 'letop' (de
// regel geldt waarschijnlijk, niet zeker voor deze auto) of 'onbeslist'
// (de regel gaat uit van een kenmerk dat hier onbekend is). test() blijft
// voor de oude lezers: waar bij fout of let op. Laadspanning en koelwater
// komen uit één functie (PLKenmerk.laadLive / koelLive) in plaats van een
// eigen grens per plek; de rest gaat door PLKenmerk.geldtLive(voorwaarden).
// Ontbreekt PLKenmerk (laadt laat, of een test zonder), dan de oude grens.
function _bevPoort(voorwaarden){
  try{ return (window.PLKenmerk && PLKenmerk.geldtLive) ? PLKenmerk.toepassen('fout', PLKenmerk.geldtLive(voorwaarden)) : 'fout'; }
  catch(e){ console.warn('bevinding: kenmerkpoort onleesbaar — oud gedrag', e); return 'fout'; }
}
// Het monster van pid dat het dichtst bij tijdstip t ligt, binnen 1 s; anders null.
function _bevBij(pid, t){
  const h=pidHist[pid]||[]; let b=null;
  for(let i=h.length-1;i>=0;i--){ const d=Math.abs(h[i].t-t);
    if(d<=1000 && (!b || d<Math.abs(b.t-t))) b=h[i]; if(h[i].t<t-1000) break; }
  return b;
}
function _mafLaagZelfdeMoment(nu){
  const m=(pidHist['0110']||[]).filter(x=>x.t>=nu-5000 && x.t<=nu);
  if(m.length<2 || m[m.length-1].t-m[0].t<1000) return false;
  return m.every(x=>{ const r=_bevBij('010C', x.t), l=_bevBij('0104', x.t);
    return x.v<3 && r && r.v>1500 && l && l.v>40; });
}
function _bevRegel(r){
  r.test=function(){ const o=r.oordeel(); return !!o && (o.niveau==='fout' || o.niveau==='letop'); };
  return r;
}
window.CORRELATION_RULES =[
  _bevRegel({
    id:'alternator',
    naam:'Mogelijk dynamo-/laadprobleem',
    oordeel:()=>{ const v=pidVals['0142'], rpm=pidVals['010C'];
      if(v===undefined||rpm===undefined||rpm<=1000) return null;
      // Eén momentopname is geen bewijs (25-10-2026): pas bij twee bewijzen.
      if(window.PLAccu && !PLAccu.bevestigd('dynamo')) return null;
      if(!window.PLKenmerk) return v<13.0 ? {niveau:'fout'} : null;
      const r=PLKenmerk.laadLive(v, rpm);
      return (r && r.niveau!=='ok') ? {niveau:r.niveau, tekst:r.tekst, geldt:r.geldt} : null; },
    uitleg:'Accuspanning blijft laag terwijl de motor draait — dynamo laadt mogelijk onvoldoende.'
  }),
  _bevRegel({
    id:'vacuumlek',
    naam:'Mogelijk vacuümlek',
    // Op LPG zeggen de trims van de benzine-ECU niets; zonder bewijs het gewone geval.
    oordeel:()=>{ const stft=pidVals['0106'], ltft=pidVals['0107'], tps=pidVals['0111'];
      if(!(stft!==undefined&&ltft!==undefined&&(stft+ltft)>18&&(tps===undefined||tps<15))) return null;
      const n=_bevPoort({ lpg:{ is:false, gangbaar:true } }); return n ? {niveau:n} : null; },
    uitleg:'Brandstoftrims staan hoog positief bij gesloten gasklep — wijst op bijgemengde valse lucht (vacuümlek).'
  }),
  _bevRegel({
    id:'maf',
    naam:'Mogelijk vuile MAF / verstopt luchtfilter',
    // Een hybride rijdt elektrisch met toerental en belasting van vlak ervoor
    // nog in pidVals, en de luchtmassa al op nul (15-11-2026, Hyundai-demo):
    // dan ging dit af tijdens het rijden op de accu. Zonder bewijs het gewone geval.
    // Tot 23-11-2026 een momentopname uit pidVals: elke testrit op de CX-5
    // ging hij af. Bij wegrijden zijn toerental en belasting al vers terwijl
    // de luchtmassa nog de stationaire 1–2 g/s van een tel eerder draagt
    // (dezelfde vorm als #337). Nu: minstens twee luchtmassamonsters over
    // ≥ 1 s in de laatste 5 s, elk < 3 g/s, en elk met een toerental > 1500
    // en belasting > 40 % van binnen 1 s. Kost dekking bij een trage MAF.
    oordeel:()=>{ if(!_mafLaagZelfdeMoment(Date.now())) return null;
      const n=_bevPoort({ hybride:{ is:false, gangbaar:true } }); return n ? {niveau:n} : null; },
    uitleg:'Luchtmassa blijft laag bij hoog toerental en belasting — mogelijk vervuilde MAF of luchtfilter.'
  }),
  _bevRegel({
    id:'thermostaat',
    naam:'Mogelijk thermostaatprobleem',
    // Tot 16-10-2026: "meer dan 40 monsters". Bij een snelle pollus is dat
    // een halve minuut, en een koude motor is dan gewoon nog koud. Nu: de
    // motor draait minstens 10 minuten (011F, anders de lengte van de reeks).
    // Een hybride zet de motor tussendoor uit; zonder bewijs het gewone geval.
    oordeel:()=>{ const ect=pidVals['0105'], rpm=pidVals['010C'], h=pidHist['0105']||[];
      if(ect===undefined||ect>=70||!(rpm>400)) return null;
      const loop=pidVals['011F'];
      const lang=(typeof loop==='number') ? loop>=600 : (h.length>1 && h[h.length-1].t-h[0].t>=600000);
      if(!lang) return null;
      const n=_bevPoort({ hybride:{ is:false, gangbaar:true } }); return n ? {niveau:n} : null; },
    uitleg:'Koelwater blijft na tien minuten draaien onder bedrijfstemperatuur — thermostaat mogelijk vast open.'
  }),
  _bevRegel({
    id:'oververhitting',
    naam:'Koelwater loopt op',
    oordeel:()=>{ const ect=pidVals['0105']; if(ect===undefined) return null;
      if(!window.PLKenmerk) return ect>105 ? {niveau:'fout'} : null;
      const r=PLKenmerk.koelLive(ect);
      return (r && r.niveau!=='ok') ? {niveau:r.niveau, tekst:r.tekst, geldt:r.geldt} : null; },
    uitleg:'Koelvloeistoftemperatuur is hoog — controleer koeling vóór doorrijden.'
  }),
];

// ── CHK_CAT_META (was index.html regel 5699) ──
window.CHK_CAT_META ={Motor:{l:'Motor',ic:'motor'},Temp:{l:'Temperatuur',ic:'koelwater'},Brandstof:{l:'Brandstof',ic:'brandstof'},Emissie:{l:'Emissie',ic:'schoon'},Electrisch:{l:'Electrisch',ic:'accu'},Rijden:{l:'Rijden',ic:'auto'},Overig:{l:'Overig',ic:'lijst'},Foutcodes:{l:'Foutcodes',ic:'lampje'},Bestuurder:{l:'Bestuurder',ic:'persoon'}};

// ── CHK_CAT_ORDER (was index.html regel 5700) ──
window.CHK_CAT_ORDER =['Motor','Temp','Brandstof','Emissie','Electrisch','Rijden','Overig','Foutcodes','Bestuurder'];

// ── BSC_TESTS (was index.html regel 5953) ──
// sit: de situatie waarin de test kan meten (zie BSC_SIT in pidlane-totalcheck.js).
// De systeemtest zet alle tests tegelijk klaar en meet elke test zodra zijn
// situatie zich voordoet; warm:true eist daarbij een bedrijfswarme motor.
window.BSC_TESTS = [
  // ── UNIVERSEEL ──────────────────────────────────────────────────
  {id:'idle_stab', sit:'stationair', warm:true, groep:'universeel', naam:'Stationair stabiliteit', pids:['010C'],
   uitleg:'RPM stabiel binnen ±50 rpm', hold:5,
   band:(v,h)=>{ const b=bscBaseline(h['010C'],3); return b==null?null:{lo:b-50,hi:b+50,ref:b}; }},
  {id:'cool_warm', sit:'draaiend', groep:'universeel', naam:'Koelvloeistof opwarmen', pids:['0105'],
   uitleg:'Geleidelijke stijging naar bedrijfstemperatuur (80–100 °C, bij een kenveldthermostaat tot 112 °C)', hold:4,
   // hi 112 = PLKenmerk.KOEL_HARD (#532): VAG/BMW draaien bewust 105–112 °C.
   band:{lo:70,hi:112}, trend:'stijgend'},
  /* 27-07-2026 — deze test toetste tegen de LAADband (13,3-15,0 V) maar had
     geen enkele voorwaarde. Met de motor uit staat een gezonde accu op ~12,5 V
     en zakte hij dus altijd. De laadspanning wordt al correct getest door
     x_laadspanning (mét eis motorDraait); deze meet nu waar hij goed in is:
     de rustspanning, juist mét de motor UIT. Samen dekken ze het hele beeld.
     12,6 V = vol · 12,4 V = ~75% · onder 12,0 V = diep ontladen. */
  {id:'batt_rust', sit:'motoruit', groep:'universeel', naam:'Accuspanning in rust', pids:['0142'],
   uitleg:'Contact aan maar motor uit: een gezonde accu staat op 12,4-12,8 V. Onder 12,2 V is hij half leeg of versleten.',
   hold:4,
   // hi 13,3 (#532): net na het rijden staat er een oppervlaktelading op de
   // accu en een AGM/EFB rust hoger. 12,9 keurde een volle accu af.
   band:{lo:12.2,hi:13.3, ref:12.6}},
  // groep benzine (#532): een diesel heeft geen gasklep en staat stationair op
  // ≈ buitenluchtdruk; als "universeel" zakte elke diesel voor deze test.
  {id:'map_idle', sit:'stationair', groep:'benzine', naam:'MAP-druk stationair', pids:['010B'],
   uitleg:'30–40 kPa stationair = geen vacuümlek', hold:4, band:{lo:25,hi:45}},
  {id:'tps_lin', sit:'draaiend', groep:'universeel', naam:'Gasklep respons', pids:['0111'],
   uitleg:'Trap gas rustig in: 0→100 % vloeiend', hold:3, band:{lo:0,hi:100}, dynamiek:true},
  {id:'iat_amb', sit:'koud', groep:'universeel', naam:'Inlaatlucht bij koude start', pids:['010F','0146'],
   uitleg:'IAT ≈ buitentemperatuur bij koude motor', hold:3,
   band:(v)=>{ const amb=v['0146']; return amb==null?{lo:-10,hi:45}:{lo:amb-8,hi:amb+15,ref:amb}; }},
  {id:'ltft', sit:'draaiend', warm:true, groep:'universeel', naam:'Brandstoftrim (LTFT)', pids:['0107'],
   uitleg:'Lange trim tussen −10 % en +10 %', hold:4, band:{lo:-10,hi:10},
   voorwaarden:{ lpg:{ is:false, gangbaar:true } }},   // op LPG zeggen de benzinetrims niets (#532)
  {id:'misfire', sit:'constant', motor:true, groep:'universeel', naam:'Misfire-monitor', pids:['010C','0104'],
   uitleg:'RPM mag niet plots inzakken onder lichte belasting (indirecte misfire)', hold:5,
   band:(v,h)=>{ const b=bscBaseline(h['010C'],4); return b==null?null:{lo:b-120,hi:b+400,ref:b}; }},
  /* ── 27-07-2026 — LAMBDA: twee sensortypen, twee verschillende tests ──
     Deze test ging uit van één PID: 0114, de klassieke smalband-spanning.
     Vanaf ongeveer 2012 leveren veel motoren (o.a. Mazda SkyActiv-G) de
     vóórste sensor helemaal niet als spanning maar als breedband-lambda,
     via 0124-012B (lambda + spanning) of 0134-013B (lambda + stroom).
     Op de CX-5 2018 uit de diagnosebundel ontbreekt 0114 volledig; die auto
     heeft 0134 en 0115. De test wachtte dus op data die nooit kon komen.

     Belangrijker dan alleen het PID: een breedbandsensor SCHAKELT NIET.
     Een smalbandsensor pendelt tussen 0,1 en 0,9 V; een breedbandsensor
     houdt in closed loop juist lambda ≈ 1,00 aan met een kleine rimpel.
     De oscillatie-eis op een gezonde breedbandsensor loslaten zou hem dus
     ten onrechte laten zakken. Vandaar twee losse tests met eigen criteria.
     Ze sluiten elkaar vanzelf uit: welke van de twee wordt gekozen hangt af
     van welke PID de auto daadwerkelijk levert. */
  {id:'o2_switch', sit:'stationair', warm:true, groep:'universeel', naam:'Lambdasensor schakelt (smalband)', pids:['0114'],
   uitleg:'Motor warm en stationair: de voorste smalbandsensor hoort meerdere keren per seconde tussen 0,1 en 0,9 V te pendelen.',
   hold:4,
   band:{lo:0.05,hi:0.95}, oscilleren:true,
   // Een breedbandauto kan 0114 als dode plaatshouder aanbieden (b1s1Line).
   voorwaarden:{ breedband_b1s1:{ is:false, gangbaar:true } }},
  /* Achterste sensor (ná de katalysator). Die hoort zich juist ANDERS te
     gedragen dan de voorste: een werkende kat buffert zuurstof, waardoor de
     achterste sensor traag en vlak rond 0,6-0,8 V blijft hangen. Gaat hij
     mee schakelen met de voorste, dan is de kat op — een van de sterkste
     aanwijzingen die je zonder demontage kunt krijgen.
     Let op: dit is bewust GEEN oscillatietest maar het omgekeerde. */
  {id:'o2_rear', sit:'stationair', warm:true, groep:'universeel', naam:'Katalysator — achterste sensor', pids:['0115','0116'],
   uitleg:'Motor warm en stationair: achter de katalysator hoort de spanning traag en vlak rond 0,6-0,8 V te blijven staan. Schommelt hij net zo hard als de voorste sensor, dan buffert de kat geen zuurstof meer.',
   hold:5,
   band:{lo:0.55,hi:0.85, ref:0.70}},
  {id:'o2_wide', sit:'stationair', warm:true, groep:'universeel', naam:'Lambdaregeling (breedband)', pids:['0124','0134','0125','0135'],
   uitleg:'Motor warm en stationair: een breedbandsensor pendelt niet, maar houdt lambda rond 1,00. Blijft de waarde daar netjes omheen, dan regelt het brandstofsysteem goed.',
   hold:4,
   band:{lo:0.97,hi:1.03, ref:1.00}},
  {id:'spd_rpm', sit:'constant', motor:true, groep:'universeel', naam:'Snelheid vs toerental', pids:['010D','010C'],
   uitleg:'Rij constant: snelheid en RPM lopen lineair mee (koppeling/automaat OK)', hold:4,
   band:{lo:0,hi:280}},
  {id:'fuel_flow', sit:'constant', motor:true, groep:'universeel', naam:'Verbruik bij constante snelheid', pids:['015E'],
   uitleg:'Verbruik stabiel bij gelijkmatig rijden', hold:4, band:{lo:0,hi:50}},
  {id:'fan_act', sit:'draaiend', warm:true, groep:'universeel', naam:'Koelventilator-venster', pids:['0105'],
   uitleg:'Bij 95–105 °C hoort de fan te schakelen', hold:3, band:{lo:60,hi:115}, ref:100},

  // ── BENZINE ─────────────────────────────────────────────────────
  {id:'maf_curve', sit:'draaiend', groep:'benzine', naam:'MAF luchtflow', pids:['0110','010C'],
   uitleg:'MAF stijgt vloeiend met RPM', hold:4, band:{lo:1,hi:500}},
  {id:'ign_time', sit:'optrekken', motor:true, groep:'benzine', naam:'Ontstekingstiming', pids:['010E'],
   uitleg:'Timing verandert bij accelereren', hold:3, band:{lo:-15,hi:50}, dynamiek:true},
  {id:'stft_resp', sit:'draaiend', groep:'benzine', naam:'STFT op gasstoot', pids:['0106'],
   uitleg:'Korte positieve piek, daarna terug naar ~0 %', hold:3, band:{lo:-15,hi:20}, dynamiek:true},
  {id:'cat_eff', sit:'draaiend', warm:true, groep:'benzine', naam:'Katalysator-efficiëntie', pids:['0115'],
   uitleg:'Achterste O2 stabiel rond 0,6–0,8 V', hold:5, band:{lo:0.5,hi:0.85}},
  {id:'fuel_lvl', sit:'contact', groep:'benzine', naam:'Tankniveau plausibel', pids:['012F'],
   uitleg:'Geen abrupte sprongen in tankniveau', hold:4, band:{lo:0,hi:100}, stabiel:true},

  // ── DIESEL ──────────────────────────────────────────────────────
  {id:'rail_stab', sit:'stationair', groep:'diesel', naam:'Raildruk stabiliteit', pids:['0159','0123'],
   uitleg:'Stationair stabiel, stijgt netjes bij gas', hold:4, band:{lo:200,hi:2200}},
  {id:'egr_flow', sit:'rijden', groep:'diesel', naam:'EGR-flow', pids:['012C'],
   uitleg:'EGR-positie verandert bij lichte belasting', hold:3, band:{lo:0,hi:100}, dynamiek:true},
  {id:'boost', sit:'optrekken', groep:'diesel', naam:'Turbo-boost curve', pids:['0170','010B'],
   uitleg:'Boost stijgt vloeiend, geen pieken', hold:4, band:{lo:0,hi:300}},
  // Stond op 017C + 016B ("roetlast 0–45 %"): 016B is de EGR-temperatuur, en
  // een roetlast in procent levert generieke OBD niet. Het drukverschil over
  // het filter wel; de band is ruim en nog niet aan een echte diesel getoetst.
  {id:'dpf_soot', sit:'draaiend', warm:true, groep:'diesel', naam:'DPF drukverschil', pids:['017A'],
   uitleg:'Drukverschil over het roetfilter blijft binnen een normale band', hold:3, band:{lo:0,hi:30}},
  {id:'nox_plaus', sit:'rijden', groep:'diesel', naam:'NOx plausibiliteit', pids:['0183'],
   uitleg:'NOx-waarden stijgen bij accelereren', hold:3, band:{lo:0,hi:2000}, dynamiek:true},

  // ── HYBRIDE ─────────────────────────────────────────────────────
  /* Leeg sinds 08-10-2026 (#430). Hier stonden drie tests die op een hybride
     niets zeiden, of het omgekeerde van wat ze beloofden:
       hv_soc  las 015B als laadtoestand met band 25–85 %. Volgens J1979 is
               015B de resterende levensduur van het pakket: een nieuwe accu
               (~100 %) werd afgekeurd.
       ev_ice  band 0–6000 tpm op 010C: slaagde altijd.
       regen   mat 0142, de 12V-spanning. Die komt bij een hybride uit de
               DC/DC-omvormer en zegt niets over terugwinnen.
     Een test die niet kan zakken of een gezonde auto afkeurt, is erger dan
     geen test. Wat een merk in 015B zet is een ritvraag (#452); pas als dat
     bekend is, komt hier een test die iets onderscheidt. De groep 'hybride'
     blijft bestaan in bscGroepen(), zodat zo'n test er zonder meer bij kan. */
];

// ── COMPLAINT_FOCUS (was index.html regel 6264) ──
window.COMPLAINT_FOCUS =[
  {kw:['start','aanslaan','starten','opstart'],           pids:['0105','010A','0106','0107','010C']},
  {kw:['stationair','onrustig','schommel','idle'],        pids:['010C','010E','0106','0107','0110']},
  {kw:['accelerat','optrekk','vermogen','trekt','puff'],  pids:['010B','0110','010A','0104','010C']},
  {kw:['verbruik','benzine','zuinig','dorst'],            pids:['015E','0110','0114','0115','0106','0107']},
  {kw:['oververhit','heet','temperatuur','koel'],         pids:['0105','015C','0104']},
  {kw:['rook','uitlaat','stink'],                         pids:['0106','0107','0114','012C','0110']},
  {kw:['accu','start niet','laden','dynamo','spanning'],  pids:['0142','010C','0104']},
  {kw:['trilling','schok','schakel'],                     pids:['010C','0104','010D','0111']},
];

// ── FUEL_PIDS (was index.html regel 6854) ──
window.FUEL_PIDS =[
  {pid:'0106',name:'Brandstoftrim kort B1',unit:'%',ok:[-5,5],desc:'Hoog=vacuümlek/MAF. Laag=injector.'},
  {pid:'0107',name:'Brandstoftrim lang B1',unit:'%',ok:[-5,5],desc:'Langdurige afwijking=structureel probleem.'},
  {pid:'0110',name:'MAF Luchtmassameter',unit:'g/s',ok:null,desc:'Te laag=vuile MAF of luchtfilter.'},
  {pid:'010E',name:'Ontstekingstiming',unit:'°',ok:[5,25],desc:'Afwijking=minder efficiënte verbranding.'},
  {pid:'0105',name:'Koelwater temp',unit:'°C',ok:[80,100],desc:'Te koud=10-20% meer verbruik.'},
  {pid:'0142',name:'Accuspanning',unit:'V',ok:[13.5,14.8],desc:'Laag=alternator belasting verhoogd.'},
  {pid:'015E',name:'Live brandstofverbruik',unit:'L/h',ok:null,desc:'Directe verbruiksmeting.'},
];

// ── ELM_BASELINE (was index.html regel 7992) ──
window.ELM_BASELINE =['ATE0','ATL0','ATS0','ATH0','ATAT1','ATST64']; // bekende goede staat
// De bekende goede staat van déze verbinding (#388): ATST zoals de koude poort
// hem mat (plStHex, pidlane-bt.js), niet het vaste 64. Een terugrol naar 400 ms
// zou op een trage auto precies weer de antwoorden afkappen die de meting
// binnenhaalde. ELM_BASELINE zelf blijft het vertrekpunt van vóór de meting.
window.plElmBaseline = function(){
  const st=(typeof window.plStHex==='function') ? window.plStHex() : '64';
  const at=(typeof window.plAtStand==='function') ? window.plAtStand() : '1';
  return ELM_BASELINE.map(c=>c==='ATST64' ? 'ATST'+st : (c==='ATAT1' ? 'ATAT'+at : c));
};

// ── SCENARIO_PID_SUGGEST (was index.html regel 8251) ──
window.SCENARIO_PID_SUGGEST =['010C','010D','0105','015C','0104','0142','0106','0107','0110','010B','010F','0114','0115','012F','015E','010A','012C'];

// ── SCENARIO_PRESETS (was index.html regel 8256) ──
window.SCENARIO_PRESETS =[
  {id:'waterpomp',  label:'💧 Waterpomp / koelcirculatie', desc:'Geen circulatie, koelwater loopt op',  fuels:['benzine','diesel'], pids:{'0105':118,'015C':127,'010C':850,'0104':30}, dtcs:['P0128','P0217']},
  {id:'thermostaat',label:'🌡️ Thermostaat hangt open',     desc:'Motor wordt niet op temperatuur',       fuels:['benzine','diesel'], pids:{'0105':61,'015C':57}, dtcs:['P0128']},
  {id:'oververhit', label:'🔥 Oververhitting',              desc:'Koelwater + olie te heet onder last',   fuels:['benzine','diesel'], pids:{'0105':120,'015C':129,'010C':3000,'0104':85}, dtcs:['P0217']},
  {id:'dynamo',     label:'🔋 Dynamo / laadspanning laag',  desc:'Accuspanning zakt weg, niet laden',                                pids:{'0142':11.7,'010C':1600}, dtcs:['P0562','P0620']},
  {id:'overspanning',label:'⚡ Spanningsregelaar overlaadt',desc:'Te hoge laadspanning',                                             pids:{'0142':15.7}, dtcs:['P0563']},
  {id:'arm',        label:'🫧 Mengsel te arm',              desc:'Vacuümlek of MAF — positieve trim',     fuels:['benzine'], pids:{'0106':23,'0107':20,'0124':1.16}, dtcs:['P0171']},
  {id:'rijk',       label:'⛽ Mengsel te rijk',             desc:'Negatieve trim',                        fuels:['benzine'], pids:{'0106':-22,'0107':-19,'0124':0.84}, dtcs:['P0172']},
  {id:'misfire',    label:'💥 Ontstekingsfout (misfire)',  desc:'Onregelmatig stationair toerental',     fuels:['benzine'], pids:{'010C':760,'0104':26}, dtcs:['P0300','P0301']},
  {id:'kat',        label:'♻️ Katalysator rendement laag', desc:'B1S2 volgt B1S1 te veel',               fuels:['benzine'], pids:{'0114':0.6,'0115':0.58}, dtcs:['P0420']},
  {id:'egr',        label:'🌀 EGR vast / verstopt',         desc:'EGR reageert niet',                     fuels:['diesel','benzine'], pids:{'012C':0,'0105':96}, dtcs:['P0401']},
];

// ── STRATEGIE_INFO (was index.html regel 9388) ──
window.STRATEGIE_INFO ={
  snel:         {label:'Snel',         emoji:'🚀', mult:0.7, desc:'Agressief pollen — alle sensoren, korte intervallen'},
  gebalanceerd: {label:'Gebalanceerd', emoji:'⚖️', mult:1.0, desc:'Standaard tempo — goede balans snelheid/stabiliteit'},
  conservatief: {label:'Conservatief', emoji:'🐢', mult:1.8, desc:'Rustig pollen — voorkomt timeouts op trage adapters'},
};

// ── ALL_PID_DEFS (was index.html regel 9544) ──
window.ALL_PID_DEFS ={
  '010C':{name:'Motortoerental',       unit:'RPM', cat:'Motor',      min:0,   max:8000, wH:6000,           parse:b=>((b[0]*256+b[1])/4)},
  '0104':{name:'Motorbelasting',       unit:'%',   cat:'Motor',      min:0,   max:100,  wH:90,             parse:b=>(b[0]*100/255)},
  '0111':{name:'Gasklep positie',      unit:'%',   cat:'Motor',      min:0,   max:100,                     parse:b=>(b[0]*100/255)},
  '010B':{name:'Inlaatdruk',           unit:'kPa', cat:'Motor',      min:0,   max:255,                     parse:b=>b[0]},
  '010F':{name:'Inlaatlucht temp',     unit:'°C',  cat:'Motor',      min:-40, max:150,  wH:55,             parse:b=>(b[0]-40)},
  '010E':{name:'Ontstekingstiming',    unit:'°',   cat:'Motor',      min:-64, max:64,                      parse:b=>(b[0]/2-64)},
  '010A':{name:'Brandstofdruk',        unit:'kPa', cat:'Motor',      min:0,   max:765,                     parse:b=>(b[0]*3)},
  '0145':{name:'Relatieve gasklep',    unit:'%',   cat:'Motor',      min:0,   max:100,                     parse:b=>(b[0]*100/255)},
  '014C':{name:'Gasklep gestuurd',     unit:'%',   cat:'Motor',      min:0,   max:100,                     parse:b=>(b[0]*100/255)},
  '0105':{name:'Koelwater temp',       unit:'°C',  cat:'Temp',       min:-40, max:215,  wH:100, dH:110,   parse:b=>(b[0]-40)},
  '015C':{name:'Motorolie temp',       unit:'°C',  cat:'Temp',       min:-40, max:215,  wH:130, dH:150,   parse:b=>(b[0]-40)},
  '0146':{name:'Omgevingstemperatuur', unit:'°C',  cat:'Temp',       min:-40, max:85,                      parse:b=>(b[0]-40)},
  '0133':{name:'Barometerdruk',        unit:'kPa', cat:'Temp',       min:0,   max:255,                     parse:b=>b[0]},
  '012F':{name:'Brandstofpeil',        unit:'%',   cat:'Brandstof',  min:0,   max:100,  wL:10,             parse:b=>(b[0]*100/255)},
  '015E':{name:'Brandstofverbruik',    unit:'L/h', cat:'Brandstof',  min:0,   max:50,                      parse:b=>((b[0]*256+b[1])/20)},
  '0110':{name:'MAF luchtmassameter',  unit:'g/s', cat:'Brandstof',  min:0,   max:500,                     parse:b=>((b[0]*256+b[1])/100)},
  '0106':{name:'Brandstoftrim kort B1',unit:'%',   cat:'Brandstof',  min:-30, max:30,   wH:10, wL:-10,    parse:b=>(b[0]/1.28-100)},
  '0107':{name:'Brandstoftrim lang B1',unit:'%',   cat:'Brandstof',  min:-30, max:30,   wH:10, wL:-10,    parse:b=>(b[0]/1.28-100)},
  '0108':{name:'Brandstoftrim kort B2',unit:'%',   cat:'Brandstof',  min:-30, max:30,   wH:10, wL:-10,    parse:b=>(b[0]/1.28-100)},
  '0109':{name:'Brandstoftrim lang B2',unit:'%',   cat:'Brandstof',  min:-30, max:30,   wH:10, wL:-10,    parse:b=>(b[0]/1.28-100)},
  // 0155/0156 ontbraken hier: de sweep meldde ze letterlijk als "PID 0155" /
  // "PID 0156" en de rauwe byte kwam eruit (415580 → 128). Secundaire trim,
  // byte A = bank 1, byte B = bank 3 — zelfde schaal als 0106/0107, dus 128
  // → 0%, een gezonde trim.
  '0155':{name:'Sec. brandstoftrim kort B1',unit:'%', cat:'Brandstof',  min:-30, max:30,   wH:10, wL:-10,    parse:b=>(b[0]/1.28-100)},
  '0156':{name:'Sec. brandstoftrim lang B1',unit:'%', cat:'Brandstof',  min:-30, max:30,   wH:10, wL:-10,    parse:b=>(b[0]/1.28-100)},
  '010D':{name:'Voertuigsnelheid',     unit:'km/h',cat:'Rijden',     min:0,   max:280,                     parse:b=>b[0]},
  '0149':{name:'Gaspedaal positie',    unit:'%',   cat:'Rijden',     min:0,   max:100,                     parse:b=>(b[0]*100/255)},
  '0142':{name:'Accuspanning',         unit:'V',   cat:'Electrisch', min:8,   max:16,   wL:11.5, dL:10.5, parse:b=>((b[0]*256+b[1])/1000)},
  // 0143 stond er 256x naast. De deler was 655.35 (= 65535/100, de schaal voor
  // "0-100% over zestien bits") terwijl PID 43 volgens SAE J1979
  // (A x 256 + B) x 100 / 255 is; de juiste deler is dus 2.55. Drie veldmetingen
  // op de CX-5, alle drie exact verklaard door de oude deler:
  //   41430048 (B=72)  toonde 0,11  hoort 28,2 %
  //   41430029 (B=41)  toonde 0,06  hoort 16,1 %
  //   41430038 (B=56)  toonde 0,09  hoort 22,0 %   (21-08, stationair)
  // Waarom het nooit opviel: pidlane-auth.js:532 voedt de demo met kant-en-klare
  // procenten (22 tot 50), dus in demomodus zag deze sensor er altijd goed uit.
  // max was 100 en moest mee: absolute belasting loopt bij een atmosferische
  // motor tot ~95%, maar bij overdruk tot een paar honderd procent. Met max 100
  // zou de gerepareerde waarde op een turbo meteen als "buiten bereik" gemeld
  // worden door veldlab en koopcheck - een nieuw vals alarm in ruil voor het
  // oude. 400 dekt elke personenauto; SAE laat formeel 25700% toe.
  '0143':{name:'Abs. motorbelasting',  unit:'%',   cat:'Electrisch', min:0,   max:400,                     parse:b=>((b[0]*256+b[1])*100/255)},
  '015B':{name:'Hybride accu %',       unit:'%',   cat:'Electrisch', min:0,   max:100,                     parse:b=>(b[0]*100/255)},
  '0113':{name:'O2-sensoren aanwezig', unit:'',   cat:'Emissie',    min:0,   max:255,  bitmap:true,         parse:b=>b[0]},
  '0115':{name:'O2 sensor B1S2',       unit:'V',   cat:'Emissie',    min:0,   max:1.3,                     parse:b=>(b[0]/200)},
  '0117':{name:'O2 sensor B1S4',       unit:'V',   cat:'Emissie',    min:0,   max:1.3,                     parse:b=>(b[0]/200)},
  '0119':{name:'O2 sensor B2S2',       unit:'V',   cat:'Emissie',    min:0,   max:1.3,                     parse:b=>(b[0]/200)},
  '012C':{name:'EGR klep positie',     unit:'%',   cat:'Emissie',    min:0,   max:100,                     parse:b=>(b[0]*100/255)},
  '012D':{name:'EGR fout',             unit:'%',   cat:'Emissie',    min:-100,max:100,                     parse:b=>(b[0]/1.28-100)},
};

// ── PROTOCOLS (was index.html regel 9622) ──
window.PROTOCOLS =[
  {id:'6',name:'CAN 11-bit 500k (ISO 15765)',icon:'📡',desc:'Meeste auto\'s 2008+'},
  {id:'7',name:'CAN 29-bit 500k (ISO 15765)',icon:'📡',desc:'Sommige CAN varianten'},
  {id:'8',name:'CAN 11-bit 250k (ISO 15765)',icon:'📡',desc:'Langzame CAN'},
  {id:'9',name:'CAN 29-bit 250k (ISO 15765)',icon:'📡',desc:'Langzame CAN varianten'},
  {id:'3',name:'ISO 9141-2',                 icon:'📟',desc:'Oudere Europese auto\'s'},
  {id:'4',name:'ISO 14230 KWP (5baud)',       icon:'🔧',desc:'K-Line langzame init'},
  {id:'5',name:'ISO 14230 KWP (fast)',        icon:'🔧',desc:'K-Line snelle init'},
  {id:'1',name:'SAE J1850 PWM',              icon:'🔌',desc:'Oudere Ford modellen'},
  {id:'2',name:'SAE J1850 VPW',              icon:'🔌',desc:'Oudere GM modellen'},
];

// ── plProtocolLijst() — wat komt er in de protocolkeuze te staan ──────
// 26-08-2026. PROTOCOLS hierboven werd door NIETS gelezen: scanNetworks() zette
// alleen het automatisch gevonden protocol in de lijst, dus stond er altijd
// precies één ding en sloeg het keuzescherm zichzelf over (het stapte na 1,5 s
// vanzelf door). "Kiezen uit meerdere protocollen" was daarmee onbereikbaar
// terwijl de tabel er al lag.
//
// De ELM327 detecteert goed maar niet onfeilbaar — op een bus met meerdere
// snelheden, achter een gateway die 11-bit naar 29-bit spiegelt, of op een auto
// die CAN én K-Line voert kan de eerste treffer de verkeerde zijn. Dan moet je
// er handmatig langs kunnen zonder opnieuw te beginnen.
//
// Volgorde: het gedetecteerde protocol bovenaan (de beste gok van de adapter
// zelf), daarna PROTOCOLS in zijn eigen volgorde — die staat al van meest naar
// minst waarschijnlijk, CAN 11-bit 500k voorop.
//
// Pure functie, geen DOM: bewaakt door test-protocolkeuze.js.
// Zwijgt de adapter zelf, of alleen de auto? (#476, 13-10-2026) Stond de
// adapter niet op pair, dan kwam de verbinding wél tot stand, gaf 0100 niets
// en vroeg de app om een protocol — dat bij een zwijgende adapter niets
// oplost. Alles wat terugkomt (UNABLE TO CONNECT, NO DATA, "?", een
// versienummer op ATI) betekent dat de adapter leeft. De echo van het
// commando zelf en de prompt tellen niet.
window.plAdapterStil = function plAdapterStil(autoResp, atiResp){
  const schoon = function(r){ return String(r==null?'':r).replace(/ATSP0|ATI|0100/gi,'').replace(/[>\s]/g,''); };
  return !schoon(autoResp) && !schoon(atiResp);
};
// "Laat de motor stationair draaien" klopt niet voor een volle hybride (#430):
// die zet de benzinemotor zelf uit zodra het kan. Eén tekst, gebruikt door
// het onderzoek (motor_aan) en de systeemtest (situatie stationair).
window.plStationairUitleg = function plStationairUitleg(motor, basis){
  if(motor!=='hybride') return basis;
  return basis + ' Een hybride zet de motor vaak zelf uit: zet de kachel en de ontwaseming op vol. ' +
    'Blijft hij uit, gebruik dan de onderhoudsmodus van het merk (bij Toyota: Inspection mode).';
};
window.plProtocolLijst = function plProtocolLijst(gedetecteerd, tabel){
  // ATDPN zet een 'A' voor een automatisch gevonden protocol ("A6"). Die hoort
  // niet bij het id zelf, dus zonder strippen zou het gedetecteerde protocol
  // ook nog eens als handmatige optie verschijnen.
  const norm = function(id){ return String(id==null?'':id).replace(/^A/i,'').toUpperCase(); };
  const uit = [], gezien = new Set();
  if(gedetecteerd && gedetecteerd.id!=null && String(gedetecteerd.id)!==''){
    uit.push({
      id: gedetecteerd.id,
      name: gedetecteerd.name || 'Automatisch herkend',
      icon: gedetecteerd.icon || '✅',
      desc: gedetecteerd.desc || 'Automatisch herkend door de adapter',
      auto: true, handmatig: false
    });
    gezien.add(norm(gedetecteerd.id));
  }
  const bron = Array.isArray(tabel) ? tabel : (window.PROTOCOLS || []);
  bron.forEach(function(p){
    if(!p || p.id==null) return;
    if(gezien.has(norm(p.id))) return;
    gezien.add(norm(p.id));
    uit.push({ id:p.id, name:p.name, icon:p.icon, desc:p.desc, auto:false, handmatig:true });
  });
  return uit;
};

// ── SAE_PID_NAMES (was index.html regel 10596) ──
window.SAE_PID_NAMES ={
  '04':'Motorbelasting berekend','05':'Koelvloeistof temp','06':'Korte trim bank1','07':'Lange trim bank1',
  '08':'Korte trim bank2','09':'Lange trim bank2','0A':'Brandstofdruk','0B':'Inlaatspruitstuk druk',
  '0C':'Motortoerental','0D':'Voertuigsnelheid','0E':'Ontstekingstiming','0F':'Inlaatlucht temp',
  '10':'Luchtmassa (MAF)','11':'Gasklep positie','12':'Secundaire lucht status','13':'O2 sensoren aanwezig',
  '14':'O2 sensor 1','15':'O2 sensor 2','16':'O2 sensor 3','17':'O2 sensor 4','1C':'OBD standaard',
  '1F':'Looptijd sinds start','21':'Afstand met MIL aan','22':'Brandstofrail druk (rel)','23':'Brandstofrail druk (dir)',
  '24':'O2 sensor 1 (breed)','2C':'EGR commando','2D':'EGR fout','2E':'Verdamping purge','2F':'Brandstofniveau',
  '30':'Warm-ups sinds wis','31':'Afstand sinds wis','32':'Verdampingsdruk','33':'Barometrische druk',
  '34':'O2 sensor 1 (lambda)','3C':'Katalysator temp B1S1','3D':'Katalysator temp B2S1','42':'Boordspanning',
  '43':'Absolute belasting','44':'Brandstof equivalentie','45':'Relatieve gasklep','46':'Omgevingstemp',
  '47':'Absolute gasklep B','49':'Gaspedaal positie D','4A':'Gaspedaal positie E','4C':'Commando gasklep',
  '4D':'Tijd met MIL aan','4E':'Tijd sinds wis','5C':'Motorolie temp','5E':'Brandstofverbruik','5F':'Emissie eis',
  '60':'Beschikbare PIDs 61-80','61':'Rijder koppelwens','62':'Werkelijk koppel','63':'Referentiekoppel',
  // 26-09-2026: vanaf 64 rechtgezet naar SAE J1979 (zie de correctie bij
  // ALL_PID_DEFS 0169–01A6). Hier stonden o.a. 6D als turbodruk (is raildruk),
  // 75/76 als turbotoerental (zijn turbotemperaturen) en A6 als verbruik (is
  // de kilometerstand).
  '64':'Motor koppeldata','65':'Hulpinputs','66':'MAF sensorblok','67':'Koelwater temp sensorblok',
  '68':'Inlaatlucht temp sensorblok','69':'EGR blok','6A':'Inlaatluchtklep diesel','6B':'EGR temperatuur',
  '6C':'Gasklep blok','6D':'Brandstofraildruk blok','6E':'Injectiedruk blok','6F':'Compressor inlaatdruk',
  '70':'Laaddruk blok','71':'VGT blok','72':'Wastegate blok','73':'Uitlaatdruk','74':'Turbotoerental',
  '75':'Turbo A temperaturen','76':'Turbo B temperaturen','77':'Tussenkoeler temp',
  '78':'Uitlaatgas temp bank 1','79':'Uitlaatgas temp bank 2','7A':'DPF druk B1','7B':'DPF druk B2',
  '7C':'DPF temperatuur','7D':'NOx NTE status','7E':'PM NTE status','7F':'Motorlooptijd',
  '80':'Beschikbare PIDs 81-A0','83':'NOx sensor','84':'Inlaatspruitstuk temp','85':'AdBlue systeem',
  '86':'Roetsensor','87':'Inlaatdruk blok','8B':'Diesel nabehandeling','8D':'Gasklep G',
  '8E':'Motorwrijvingskoppel','9A':'Hybride/EV accudata','9B':'AdBlue sensor','9D':'Brandstofdebiet',
  '9E':'Uitlaatgasdebiet','A0':'Beschikbare PIDs A1-C0','A2':'Brandstof per cilinderslag',
  'A4':'Versnelling','A5':'AdBlue dosering','A6':'Kilometerstand'
};

// ── ALL_PID_DEFS_EXT (was index.html regel 10735) ──
Object.assign(ALL_PID_DEFS,{
  '0101':{name:'Motorlampje (MIL)',      unit:'aan/uit',cat:'Emissie',  min:0,max:1,    parse:b=>((b[0]&0x80)?1:0)},
  '0103':{name:'Brandstofsysteem status',unit:'code',cat:'Brandstof',min:0,max:255,  parse:b=>b[0]},
  '0112':{name:'Secundaire lucht status',unit:'code',cat:'Emissie',  min:0,max:255,  parse:b=>b[0]},
  '0114':{name:'O2 sensor B1S1',         unit:'V',   cat:'Emissie',  min:0,max:1.3,  parse:b=>(b[0]/200)},
  '0116':{name:'Lambda B1S3 spanning',   unit:'V',   cat:'Emissie',  min:0,max:1.3,  parse:b=>(b[0]/200)},
  '0118':{name:'Lambda B2S1 spanning',   unit:'V',   cat:'Emissie',  min:0,max:1.3,  parse:b=>(b[0]/200)},
  '011A':{name:'Lambda B2S3 spanning',   unit:'V',   cat:'Emissie',  min:0,max:1.3,  parse:b=>(b[0]/200)},
  '011B':{name:'Lambda B2S4 spanning',   unit:'V',   cat:'Emissie',  min:0,max:1.3,  parse:b=>(b[0]/200)},
  '011C':{name:'OBD norm',               unit:'code',cat:'Overig',   min:0,max:255,  parse:b=>b[0]},
  '011E':{name:'PTO status',             unit:'code',cat:'Overig',   min:0,max:255,  parse:b=>b[0]},
  '011F':{name:'Motorlooptijd',          unit:'s',   cat:'Motor',    min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  '0121':{name:'Afstand met MIL aan',    unit:'km',  cat:'Emissie',  min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  '0122':{name:'Raildruk (relatief)',    unit:'kPa', cat:'Brandstof',min:0,max:5178, parse:b=>((b[0]*256+b[1])*0.079)},
  '0123':{name:'Raildruk (direct)',      unit:'kPa', cat:'Brandstof',min:0,max:655350,parse:b=>((b[0]*256+b[1])*10)},
  '0124':{name:'Lambda B1S1 (breedband)',unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '0125':{name:'Lambda B1S2 (breedband)',unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '0126':{name:'Lambda B1S3 (breedband)',unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '0128':{name:'Lambda B2S1 (breedband)',unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '012E':{name:'EVAP spoelklep',         unit:'%',   cat:'Emissie',  min:0,max:100,  parse:b=>(b[0]*100/255)},
  '0130':{name:'Warmlopen sinds wissen', unit:'x',   cat:'Overig',   min:0,max:255,  parse:b=>b[0]},
  '0131':{name:'Afstand sinds wissen',   unit:'km',  cat:'Overig',   min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  '0132':{name:'EVAP dampdruk',          unit:'Pa',  cat:'Emissie',  min:-8192,max:8192,parse:b=>{const v=(b[0]<<8)|b[1];return (v>32767?v-65536:v)/4;}},
  '0134':{name:'Lambda B1S1 (stroom)',   unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '0135':{name:'Lambda B1S2 (stroom)',   unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '0138':{name:'Lambda B2S1 (stroom)',   unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '013C':{name:'Katalysator temp B1S1',  unit:'°C',  cat:'Temp',     min:-40,max:1200,wH:900,parse:b=>((b[0]*256+b[1])/10-40)},
  '013D':{name:'Katalysator temp B2S1',  unit:'°C',  cat:'Temp',     min:-40,max:1200,wH:900,parse:b=>((b[0]*256+b[1])/10-40)},
  '013E':{name:'Katalysator temp B1S2',  unit:'°C',  cat:'Temp',     min:-40,max:1200,wH:900,parse:b=>((b[0]*256+b[1])/10-40)},
  '013F':{name:'Katalysator temp B2S2',  unit:'°C',  cat:'Temp',     min:-40,max:1200,wH:900,parse:b=>((b[0]*256+b[1])/10-40)},
  '0141':{name:'Monitors deze rit',      unit:'code',cat:'Overig',   min:0,max:255,  parse:b=>b[0]},
  '0144':{name:'Lambda doelwaarde',      unit:'λ',   cat:'Emissie',  min:0,max:2,    parse:b=>((b[0]*256+b[1])*2/65536)},
  '0147':{name:'Absolute gasklep B',     unit:'%',   cat:'Motor',    min:0,max:100,  parse:b=>(b[0]*100/255)},
  '0148':{name:'Absolute gasklep C',     unit:'%',   cat:'Motor',    min:0,max:100,  parse:b=>(b[0]*100/255)},
  '014A':{name:'Gaspedaal positie E',    unit:'%',   cat:'Rijden',   min:0,max:100,  parse:b=>(b[0]*100/255)},
  '014B':{name:'Gaspedaal positie F',    unit:'%',   cat:'Rijden',   min:0,max:100,  parse:b=>(b[0]*100/255)},
  '014D':{name:'Tijd met MIL aan',       unit:'min', cat:'Emissie',  min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  '014E':{name:'Tijd sinds wissen',      unit:'min', cat:'Overig',   min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  '0151':{name:'Brandstoftype',          unit:'code',cat:'Brandstof',min:0,max:255,  parse:b=>b[0]},
  '0152':{name:'Ethanol percentage',     unit:'%',   cat:'Brandstof',min:0,max:100,  parse:b=>(b[0]*100/255)},
  '0159':{name:'Raildruk (absoluut)',    unit:'kPa', cat:'Brandstof',min:0,max:655350,parse:b=>((b[0]*256+b[1])*10)},
  '015A':{name:'Relatief gaspedaal',     unit:'%',   cat:'Rijden',   min:0,max:100,  parse:b=>(b[0]*100/255)},
  '015D':{name:'Injectietiming',         unit:'°',   cat:'Motor',    min:-210,max:302,parse:b=>(((b[0]*256+b[1])-26880)/128)},
  '0161':{name:'Gevraagd koppel',        unit:'%',   cat:'Motor',    min:-125,max:130,parse:b=>(b[0]-125)},
  '0162':{name:'Werkelijk koppel',       unit:'%',   cat:'Motor',    min:-125,max:130,parse:b=>(b[0]-125)},
  '0163':{name:'Referentiekoppel',       unit:'Nm',  cat:'Motor',    min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  // ── Uitgebreide PID-database (PIDs 0164–01FF) — fix voor "PID 01XX raw" ──
  '0164':{name:'Motorvrijloop koppel',   unit:'%',   cat:'Motor',    min:-125,max:130,parse:b=>(b[0]-125)},
  // ── 2026-07-26 — CORRECTIE 0165-0168 (+ 016D, 0178, 0179 verderop) ──
  // Deze hele familie stond als "Uitlaatgas temp" met parse b[0]*256+b[1].
  // Dat klopt voor geen van allen. Het zijn J1979-BLOKKEN die beginnen met een
  // support-bitmap; de app las die bitmap als hoge databyte en schoof daarmee
  // alles één byte op. De uitkomst was telkens een geloofwaardig ogend getal,
  // en juist daarom viel het niemand op. De echte uitlaatgastemperatuur zit op
  // 0178/0179, niet hier.
  //
  // Aangetoond op de diagnosebundel van 26-07 (Mazda CX-5 2018, benzine):
  //   0165  RX 1040        oud: 376 °C "uitlaatgas"   → is een bitmap, geen sensor
  //   0167  RX 03 82 7F    oud: 49,8 °C "uitlaatgas"  → koelvloeistof 90 / 87 °C
  //   0168  RX 03 3D 43 …  oud: 43 °C "uitlaatgas"    → inlaatlucht 21 / 27 °C
  // 0166/0178/0179 zijn op dit voertuig niet ondersteund en dus NIET met
  // meetdata bevestigd — die volgen puur de J1979-structuur.
  //
  // Byte 0 is overal de bitmap die zegt wélke sensoren bestaan. Staat de bit
  // uit, dan geven we null terug in plaats van een verzonnen waarde.
  '0165':{name:'Aux in/uit ondersteund',  unit:'',   cat:'Status',   min:0,max:65535,parse:b=>(b[0]*256+b[1])},
  '0166':{name:'Massaluchtstroom sens.A', unit:'g/s',cat:'Motor',    min:0,max:2048, parse:b=>((b[0]&1)?((b[1]*256+b[2])/32):((b[0]&2)?((b[3]*256+b[4])/32):null))},
  '0167':{name:'Koelvloeistoftemp sens.', unit:'°C', cat:'Temp',     min:-40,max:215, parse:b=>((b[0]&1)?(b[1]-40):((b[0]&2)?(b[2]-40):null))},
  '0168':{name:'Inlaatluchttemp sensor',  unit:'°C', cat:'Temp',     min:-40,max:215, parse:b=>((b[0]&1)?(b[1]-40):((b[0]&2)?(b[2]-40):null))},
  // ── 2026-09-26 — CORRECTIE 0169–01A6 naar SAE J1979 ─────────────────
  // Vanaf 0169 stond hier een verzonnen of verschoven lijst: de namen hoorden
  // bij andere nummers (0169 "Dieselroetfilter druk" is EGR, 019A "Turbo
  // RPM A" is hybride-accudata, 01A6 "Brandstof verbruik abs" is de
  // kilometerstand), en de formules lazen de steunbitmap als databyte —
  // dezelfde fout als 0165–0168 hierboven, die in juli al rechtgezet was.
  // Gezien op 26-09 in de bulk-analyse van een benzineauto: "NOx doseerpomp"
  // en "AdBlue injectiedruk" (echt: motorwrijvingskoppel en versnelling), en
  // "Turbo temp uitlaat A −38 °C" (echt: uitlaatgasdebiet).
  //
  // Bron: de SAE-indeling zoals python-OBD, ELMduino, react-native-obd2-reader
  // en AndrOBD (pids.csv + conversions.csv, per veld de byte-offset) hem
  // eensluidend geven. Byte 0 is bij de blokken de steunbitmap; bit n hoort
  // bij veld n. Staat het bit uit, dan null — geen verzonnen waarde.
  //
  // Wat hier NIET meer staat, staat er met opzet niet: PIDs waarvan de
  // indeling niet vaststaat (0174 turbotoerental: de bronnen verschillen een
  // factor honderd; 019A hybride-accu; 01A4 versnelling), en statusblokken
  // zonder meetwaarde (AECD-timers 81/82/89/8A, SCR 88, WWH-OBD 90–94). Een
  // PID zonder definitie valt door de PID-gate op 'duidbaar' en komt dus
  // nergens als sensor in beeld. Een foute naam met een fout getal is erger.
  '0169':{name:'EGR A positie',          unit:'%',   cat:'Emissie',  min:0,max:100,  parse:b=>((b[0]&2)?(b[2]*100/255):null)},
  '016A':{name:'Inlaatluchtklep A positie',unit:'%', cat:'Motor',    min:0,max:100,  parse:b=>((b[0]&2)?(b[2]*100/255):null)},
  '016B':{name:'EGR temperatuur A',      unit:'°C',  cat:'Temp',     min:-40,max:215,parse:b=>((b[0]&1)?(b[1]-40):null)},
  '016C':{name:'Gasklep A positie (blok)',unit:'%',  cat:'Motor',    min:0,max:100,  parse:b=>((b[0]&2)?(b[2]*100/255):null)},
  // 016D is 11 bytes (zie PID_BYTE_LEN): bitmap + commanded/actual raildruk.
  // Bevestigd door de meting: b1..b2 en b3..b4 lopen strak parallel
  // (1000/1002 … 1743/1783), precies wat een gesloten regelkring doet, en
  // 10 kPa/bit geeft 10,0-17,4 MPa — normaal voor SkyActiv-G directe inspuiting.
  // Getoond wordt de WERKELIJKE druk; de gevraagde waarde zit in b1..b2.
  '016D':{name:'Brandstofraildruk',      unit:'MPa', cat:'Motor',    min:0,max:655,  parse:b=>((b[0]&1)?(((b[3]*256+b[4])*10)/1000):null)},
  '016E':{name:'Injectiedruk A',         unit:'MPa', cat:'Brandstof',min:0,max:655,  parse:b=>((b[0]&2)?(((b[3]*256+b[4])*10)/1000):null)},
  '016F':{name:'Compressor inlaatdruk A',unit:'kPa', cat:'Motor',    min:0,max:255,  parse:b=>((b[0]&1)?b[1]:null)},
  '0170':{name:'Laaddruk A',             unit:'kPa', cat:'Motor',    min:0,max:2048, parse:b=>((b[0]&2)?((b[3]*256+b[4])/32):null)},
  '0171':{name:'VGT positie A',          unit:'%',   cat:'Motor',    min:0,max:100,  parse:b=>((b[0]&2)?(b[2]*100/255):null)},
  '0172':{name:'Wastegate positie A',    unit:'%',   cat:'Motor',    min:0,max:100,  parse:b=>((b[0]&2)?(b[2]*100/255):null)},
  '0173':{name:'Uitlaatdruk B1',         unit:'kPa', cat:'Emissie',  min:0,max:655,  parse:b=>((b[0]&1)?((b[1]*256+b[2])/100):null)},
  '0175':{name:'Turbo A compressor inlaat',unit:'°C',cat:'Temp',     min:-40,max:215,parse:b=>((b[0]&1)?(b[1]-40):null)},
  '0176':{name:'Turbo B compressor inlaat',unit:'°C',cat:'Temp',     min:-40,max:215,parse:b=>((b[0]&1)?(b[1]-40):null)},
  '0177':{name:'Tussenkoeler temp B1S1', unit:'°C',  cat:'Temp',     min:-40,max:215,parse:b=>((b[0]&1)?(b[1]-40):null)},
  // 0178/0179 zijn de ECHTE uitlaatgastemperaturen (blok van 9 bytes: bitmap +
  // vier 16-bits waarden op 0,1 °C met -40 offset). 0178 = bank 1, 0179 = bank 2
  // — niet B1S3/B1S4 zoals hier stond. Op dit voertuig niet ondersteund, dus
  // niet met meetdata bevestigd.
  '0178':{name:'Uitlaatgastemp B1S1',    unit:'°C',  cat:'Temp',     min:-40,max:6513,parse:b=>((b[0]&1)?(((b[1]*256+b[2])*0.1)-40):null)},
  '0179':{name:'Uitlaatgastemp B2S1',    unit:'°C',  cat:'Temp',     min:-40,max:6513,parse:b=>((b[0]&1)?(((b[1]*256+b[2])*0.1)-40):null)},
  '017A':{name:'DPF drukverschil B1',    unit:'kPa', cat:'Emissie',  min:0,max:655,  parse:b=>((b[0]&1)?((b[1]*256+b[2])/100):null)},
  '017B':{name:'DPF drukverschil B2',    unit:'kPa', cat:'Emissie',  min:0,max:655,  parse:b=>((b[0]&1)?((b[1]*256+b[2])/100):null)},
  // 017C (27-09-2026): DPF-temperatuur. Zelfde blok als 0178 (9 bytes: bitmap
  // plus vier 16-bits waarden op 0,1 °C met -40); hier de inlaat van bank 1.
  // Voedt de roetfilterteller CA12 in pidlane-berekend.js. Niet met meetdata
  // bevestigd — de blok-5-proef "Berekende PIDs" zegt of hij antwoordt.
  // 017C stond hier tot 06-10-2026 twee keer (Emissie en Temp); de tweede won
  // stil. Die blijft, zodat de app niets anders toont dan hij deed.
  '017C':{name:'DPF inlaattemp B1',      unit:'°C',  cat:'Temp',     min:-40,max:6513,parse:b=>((b[0]&1)?(((b[1]*256+b[2])*0.1)-40):null)},
  '017D':{name:'NOx NTE status',         unit:'code',cat:'Emissie',  min:0,max:255,  parse:b=>b[0]},
  '017E':{name:'PM NTE status',          unit:'code',cat:'Emissie',  min:0,max:255,  parse:b=>b[0]},
  '017F':{name:'Motorlooptijd totaal',   unit:'s',   cat:'Overig',   min:0,max:4294967295,parse:b=>((b[0]&1)?(((b[1]<<24)>>>0)+(b[2]<<16)+(b[3]<<8)+b[4]):null)},
  // 0180 stond hier als "Motor looptijd totaal", maar 0x80 is de steunbitmap
  // voor PIDs 81-A0 — geen meting. GEEN_SENSOR_PIDS (pidlane-rijsituatie.js)
  // hield 'm al buiten de keuzelijst; deze foute definitie is verwijderd
  // zodat geen enkel pad dat rechtstreeks ALL_PID_DEFS leest 'm alsnog als
  // sensor oppakt.
  '0183':{name:'NOx concentratie B1S1',  unit:'ppm', cat:'Emissie',  min:0,max:65535,parse:b=>((b[0]&1)?(b[1]*256+b[2]):null)},
  '0184':{name:'Inlaatspruitstuk temp',  unit:'°C',  cat:'Temp',     min:-40,max:215,parse:b=>(b[0]-40)},
  '0185':{name:'AdBlue tankniveau',      unit:'%',   cat:'Emissie',  min:0,max:100,  parse:b=>((b[0]&4)?(b[5]*100/255):null)},
  '0186':{name:'Roetconcentratie B1',    unit:'mg/m³',cat:'Emissie', min:0,max:820,  parse:b=>((b[0]&1)?((b[1]*256+b[2])/80):null)},
  '0187':{name:'Inlaatdruk A (blok)',    unit:'kPa', cat:'Motor',    min:0,max:2048, parse:b=>((b[0]&1)?((b[1]*256+b[2])/32):null)},
  '018B':{name:'DPF regeneratie-trigger',unit:'%',   cat:'Emissie',  min:0,max:100,  parse:b=>((b[0]&2)?(b[2]*100/255):null)},
  '018D':{name:'Gasklep positie G',      unit:'%',   cat:'Motor',    min:0,max:100,  parse:b=>(b[0]*100/255)},
  '018E':{name:'Motorwrijvingskoppel',   unit:'%',   cat:'Motor',    min:-125,max:130,parse:b=>(b[0]-125)},
  '019E':{name:'Uitlaatgasdebiet',       unit:'kg/h',cat:'Emissie',  min:0,max:1311, parse:b=>((b[0]*256+b[1])/50)},
  // 01A0 stond hier als "Tussenkoeler temp A", maar 0xA0 is de steunbitmap
  // voor PIDs A1-C0 — geen meting. Zelfde reden en aanpak als bij 0180
  // hierboven: verwijderd, GEEN_SENSOR_PIDS blijft de ene waarheid.
  '01A2':{name:'Brandstof per cilinderslag',unit:'mg',cat:'Brandstof',min:0,max:2048, parse:b=>((b[0]*256+b[1])/32)},
  '01A6':{name:'Kilometerstand',         unit:'km',  cat:'Overig',   min:0,max:429496730,parse:b=>((((b[0]<<24)>>>0)+(b[1]<<16)+(b[2]<<8)+b[3])/10)}
});

// ── KERN_PIDS (was index.html regel 10861) ──
window.KERN_PIDS =['010C','010D','0105','0104','010B','0106','0107','0142','010F','0111'];

// ── STANDAARD_PIDS (was index.html regel 10911) ──
window.STANDAARD_PIDS =[
  // Motor
  '010C','010D','0104','0111','010B','010E','011F','0143',
  // Temperatuur
  '0105','015C','010F','0146',
  // Brandstof
  '0106','0107','0110','0114','0115','012F','015E','0134','0124',
  // Emissie & diagnose
  '0142','0121','012E','013C','0149','014C','0147',
  // Overig standaard
  '011C','0151','0133',
];

// ── PID_NUL_NORMAAL — nul is hier de GEZONDE waarde (02-09-2026, #78) ──
// Voor de meeste sensoren is een waarde die exact op het definitie-minimum
// staat een sterk signaal dat de sensor er niet is: een turbotemperatuur van
// -40 °C, een AdBlue-niveau van 0. assessPidQuality() gebruikt dat als
// dummy-detectie en zet zo'n PID op 'nodata'.
//
// Voor de MIL-familie klopt die redenering precies omgekeerd. "Motorlampje
// uit", "0 km gereden met het lampje aan" en "0 minuten met het lampje aan"
// zijn niet het bewijs dat de sensor ontbreekt — dat is het antwoord dat je
// hoopt te krijgen. Een auto zonder storing meldt hier altijd nul.
//
// Wat dat kostte (#78): de gezondheidscheck zette 0101 en 0121 op 'nodata' bij
// een gezonde auto, waarna de PID-gate ze een sessie lang uitgrijsde én het
// oordeel in het voertuigprofiel bewaarde. Blok 14 van de testrun wist het al
// beter — daar staan dezelfde PIDs in MAG_STIL, "hoort stil te staan". Twee
// plekken die iets tegenstrijdigs wisten over dezelfde PID; deze lijst is nu
// de ene plek, en blok 14 leest hem mee.
//
// BEWUST KLEIN GEHOUDEN. Alleen PIDs waarvan nul de goede uitkomst is. 0113
// (O2-sensoren aanwezig) staat er níét in: dat is een bitmasker, en nul
// betekent daar wel degelijk "geen enkele gemeld".
window.PID_NUL_NORMAAL = {
  '0101': 'motorlampje uit',
  '0121': 'geen afstand gereden met het lampje aan',
  '014D': 'geen tijd met het lampje aan',
  // Stationair dicht (#585, 22-10-2026). Gevonden met bproef-merken.js op alle
  // zestien nagebouwde auto's; de échte opname van een Toyota Auris hybride
  // geeft 41 2C 00 en 41 2E 00. Een EGR-klep en een spoelklep die bij
  // stationair dicht staan zijn gezond, niet afwezig.
  '012C': 'EGR-klep stationair dicht',
  '012E': 'spoelklep stationair dicht',
  '0169': 'EGR-klep stationair dicht'
};

// ── PID_ALT_KANAAL — dezelfde grootheid, andere bron (27-07-2026) ──────
// Een aantal J1979-blokken meet iets wat óók een eigen standaard-PID heeft.
// Sinds de correctie van 0165-0168/016D leveren die blokken echte waarden op,
// en dan staan er ineens twee koelwatertemperaturen of twee raildrukken in
// beeld die net niet gelijk zijn — want het zijn andere sensoren, of dezelfde
// sensor via een ander kanaal van de ECU. Zonder markering lijkt dat een fout.
// Sleutel = het alternatieve kanaal, waarde = het standaard-PID ernaast.
window.PID_ALT_KANAAL = {
  '0166':'0110',   // massaluchtstroom sensor A  ←→ standaard MAF
  '0167':'0105',   // koelvloeistof sensorblok   ←→ standaard koelwatertemp
  '0168':'010F',   // inlaatlucht sensorblok     ←→ standaard inlaatluchttemp
  '016D':'0123',   // raildruk regelblok         ←→ standaard raildruk
  '0178':'013C',   // uitlaatgastemp bank 1      ←→ katalysatortemp B1S1
  '0179':'013D'    // uitlaatgastemp bank 2      ←→ katalysatortemp B2S1
};
// Korte omschrijving voor de tooltip.
window.pidAltKanaalTip = function(pid){
  try{
    const alt=(window.PID_ALT_KANAAL||{})[pid]; if(!alt) return '';
    const d=(window.ALL_PID_DEFS||{})[alt];
    return 'Ander kanaal: meet hetzelfde als '+alt+(d&&d.name?' ('+d.name+')':'')
         + '. Afwijkende waarden zijn normaal — het is een andere sensor of een andere uitleesweg.';
  }catch(e){ return ''; }
};

// ── PID_BYTE_LEN (was index.html regel 11049) ──
window.PID_BYTE_LEN ={
  // Volledige SAE J1979 mode-01 bytelengtes (00–80 + hogere bitmaps).
  // 2026-07-26 — CORRECTIE 6D/6E. PID 6D stond op 6 bytes, J1979 zegt 11.
  // Bewijs uit de eigen diagnosebundel (26-07, Mazda CX-5): op een losse
  // aanvraag "016D" antwoordt de ECU met ISO-TP lengte 0x00D = 13 bytes =
  // 1 (0x41) + 1 (0x6D) + 11 databytes. Precies passend. Met 6 verloor de
  // parser na 6D de synchronisatie en vond hij het VOLGENDE PID in dezelfde
  // batch niet meer: elke batch waarin 6D niet als laatste stond leverde een
  // valse "mist" op (4 van de 4 keer, o.a. 0168 zakte daardoor naar
  // kwaliteit 84 en liep risico als dood gesnoeid te worden). De backtracking
  // van route 1 kon dit niet repareren: die probeert alleen tabelwaarde, 1, 2
  // en 4 bytes — 11 zat er nooit bij. 6E is meegenomen (5 -> 9) op dezelfde
  // spec-grond; die is op dit voertuig niet in gebruik, dus preventief.
  // BELANGRIJK: ook bitmaps (00/20/40/60/80), status-PIDs (01/41) en de
  // O2-trim PIDs (53–58) horen erin. De batch-parser brak vroeger af op het
  // eerste ONBEKENDE PID-nummer en gooide dan de complete respons weg —
  // dat gaf valse "dips" (bv. 01414445, 01555659) die multi-PID onterecht
  // uitschakelden terwijl de data gewoon geldig binnenkwam.
  '00':4,'01':4,'02':2,'03':2,'04':1,'05':1,'06':1,'07':1,'08':1,'09':1,
  '0A':1,'0B':1,'0C':2,'0D':1,'0E':1,'0F':1,'10':2,'11':1,'12':1,'13':1,
  '14':2,'15':2,'16':2,'17':2,'18':2,'19':2,'1A':2,'1B':2,'1C':1,'1D':1,
  '1E':1,'1F':2,'20':4,'21':2,'22':2,'23':2,'24':4,'25':4,'26':4,'27':4,
  '28':4,'29':4,'2A':4,'2B':4,'2C':1,'2D':1,'2E':1,'2F':1,'30':1,'31':2,
  '32':2,'33':1,'34':4,'35':4,'36':4,'37':4,'38':4,'39':4,'3A':4,'3B':4,
  '3C':2,'3D':2,'3E':2,'3F':2,'40':4,'41':4,'42':2,'43':2,'44':2,'45':1,
  '46':1,'47':1,'48':1,'49':1,'4A':1,'4B':1,'4C':1,'4D':2,'4E':2,'4F':4,
  '50':4,'51':1,'52':1,'53':2,'54':2,'55':2,'56':2,'57':2,'58':2,'59':2,
  '5A':1,'5B':1,'5C':1,'5D':2,'5E':2,'5F':1,'60':4,'61':1,'62':1,'63':2,
  '64':5,'65':2,'66':5,'67':3,'68':7,'69':7,'6A':5,'6B':5,'6C':5,'6D':11,
  '6E':9,'6F':3,'70':9,'71':5,'72':5,'73':5,'74':5,'75':7,'76':7,'77':5,
  '78':9,'79':9,'7A':7,'7B':7,'7C':9,'7D':1,'7E':1,'7F':13,'80':4,'A0':4,'C0':4,
  // 26-09-2026: de PIDs boven 80 die sinds de correctie een definitie hebben
  // (zie ALL_PID_DEFS). Lengtes uit de SAE-indeling: steunbyte plus velden.
  '83':9,'84':1,'85':10,'86':5,'87':5,'8B':7,'8D':1,'8E':1,'9E':2,'A2':2,
  // A6 = odometer, 4 bytes (J1979). Stond er niet in, en daardoor viel
  // pidByteLen('A6') terug op de bodem van één byte. Zolang veldlab dat PID
  // zelf uitpakte viel dat niet op; sinds #116 loopt het via
  // splitBatchResponse() en dan is die ene byte het verschil tussen 248.000 km
  // en 24 km.
  'A6':4
};

// ── PLPidLen — zelfcorrigerende bytelengtes (2026-07-26) ──────────────
// De tabel hierboven is vanaf nu een STARTGOK, geen waarheid. Voertuigen
// wijken af (Mazda SkyActiv geeft PID 55/56 in 1 byte i.p.v. 2) en de tabel
// zelf kan fout staan (6D stond op 6, moest 11). Beide gevallen hebben
// dezelfde oplossing: de ECU vertelt in de ISO-TP lengte-indicator exact
// hoeveel bytes hij stuurt. splitBatchResponse() gebruikt dat als harde
// randvoorwaarde en meldt hier wat hij daadwerkelijk gemeten heeft.
//
// Betrouwbaarheid van een meting:
//   'solo'  = één PID gevraagd én lengte bekend → lengte = declared - 2.
//             Ondubbelzinnig, meteen geldig.
//   'batch' = afgeleid uit de lengtevergelijking van een batch. Sterk, maar
//             leunt op de tabelwaarde van de ándere PIDs in die batch →
//             pas geldig na 2 overeenstemmende waarnemingen.
// Alles wordt per voertuig bewaard (VIN, anders merk|model|jaar), zodat een
// andere auto nooit met andermans afwijkingen begint.
window.PLPidLen = (function(){
  var LEER={}, AFW={}, SLEUTEL=null;
  function sleutel(){
    try{
      var v=(typeof vehicleInfo!=='undefined'&&vehicleInfo)||{};
      return v.vin || [v.merk,v.model,v.year].filter(Boolean).join('|') || null;
    }catch(e){ return null; }
  }
  function laad(){
    var k=sleutel(); if(!k||k===SLEUTEL) return;
    SLEUTEL=k; LEER={};
    try{ LEER=JSON.parse(localStorage.getItem('pl_pidlen_'+k)||'{}')||{}; }catch(e){ LEER={}; }
  }
  function bewaar(){
    if(!SLEUTEL) return;
    try{ localStorage.setItem('pl_pidlen_'+SLEUTEL, JSON.stringify(LEER)); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  }
  return {
    // Gemeten lengte melden. Alleen aanroepen vanuit een parse die volledig
    // én exact op de opgegeven lengte uitkwam — anders leren we ruis aan.
    melden: function(suf, n, bron){
      suf=String(suf).toUpperCase();
      if(!(n>=1&&n<=64)) return;
      laad();
      var tbl=(window.PID_BYTE_LEN||{})[suf];
      if(tbl!=null && n!==tbl){
        AFW[suf]=AFW[suf]||{tabel:tbl,gemeten:n,n:0};
        AFW[suf].gemeten=n; AFW[suf].n++;
      }
      var e=LEER[suf];
      if(!e){ LEER[suf]={n:n, hits:1, bron:bron||'batch', conflict:0}; }
      else if(e.n===n){ e.hits++; if(bron==='solo') e.bron='solo'; }
      else {
        // Tegenspraak met wat we eerder maten. Eerder verving één afwijkende
        // solo-meting de opgeslagen waarde meteen én werd hij direct
        // vertrouwd — één verminkte respons vergiftigde die PID dan permanent.
        // Nu telt de tegenspraak mee en moet de nieuwe waarde opnieuw bevestigd
        // worden voor hij gebruikt wordt, ongeacht de bron.
        LEER[suf]={n:n, hits:1, bron:'batch', conflict:(e.conflict||0)+1};
      }
      bewaar();
    },
    // Geleerde lengte, of null als er nog te weinig bewijs is.
    lengte: function(suf){
      laad();
      var e=LEER[String(suf).toUpperCase()];
      if(!e) return null;
      // Na een eerdere tegenspraak nooit meer op één meting vertrouwen.
      if(e.conflict) return (e.hits>=2) ? e.n : null;
      return (e.bron==='solo' || e.hits>=2) ? e.n : null;
    },
    // Voor Busdiagnose: waar wijkt dit voertuig af van de tabel?
    afwijkingen: function(){
      return Object.keys(AFW).map(function(s){
        return {pid:'01'+s, tabel:AFW[s].tabel, gemeten:AFW[s].gemeten, n:AFW[s].n};
      });
    },
    geleerd: function(){ laad(); return JSON.parse(JSON.stringify(LEER)); },
    wis: function(){ LEER={}; AFW={}; bewaar(); }
  };
})();

// ── PLPidVorm — structuurverdenking (2026-07-26) ──────────────────────
// Bytelengte is objectief af te leiden uit de transportlaag (zie PLPidLen).
// BETEKENIS niet. 016D staat in deze app als "Afgastemp dieselfilter" met
// parse b[0]*256+b[1], terwijl de Mazda daar het J1979-regelblok "fuel
// pressure control system" op teruggeeft. Het resultaat is een geloofwaardig
// ogend getal (~140 °C) dat nergens op slaat en tóch in AI-rapporten belandt.
//
// Zoiets valt niet automatisch te CORRIGEREN, maar wel te WANTROUWEN. Twee
// goedkope structuursignalen die 016D er direct uitpikken:
//   A. byte 0 is over alle metingen constant terwijl er verderop wél variatie
//      zit → dat is een support-bitmap, geen meetwaarde.
//   B. de 16-bits paren (B,C) en (D,E) lopen strak parallel → commanded-
//      versus-actual, dus een regelblok en geen enkelvoudige sensor.
// Verdicht: markeren en melden. NIET automatisch herlabelen of wegfilteren —
// een sensor stilletjes uit een diagnose laten vallen op grond van een
// heuristiek is een ergere fout dan de fout die we opsporen.
window.PLPidVorm = (function(){
  var S={}, MIN=15, SLEUTEL=null;
  // Per voertuig, net als PLPidLen. Zonder deze sleutel liepen de byte-
  // statistieken van twee auto's in één sessie door elkaar heen — in een
  // werkplaats waar je achter elkaar aankoppelt is dat geen randgeval maar de
  // normale gang van zaken, en het levert onzinnige oordelen op.
  function check(){
    var k=null;
    try{
      var v=(typeof vehicleInfo!=='undefined'&&vehicleInfo)||{};
      k=v.vin || [v.merk,v.model,v.year].filter(Boolean).join('|') || null;
    }catch(e){ /* stil: vehicleInfo kan nog niet bestaan bij het eerste gebruik */ }
    if(k && k!==SLEUTEL){ SLEUTEL=k; S={}; }
  }
  return {
    zie: function(pid, bytes){
      check();
      if(!bytes || bytes.length<3) return;
      // Drempel op 3 bytes, niet 5: PID 0167 is een blok van 3 (bitmap + twee
      // 1-byte temperaturen) en viel er anders doorheen. De 4-bytes lambda-
      // PIDs zijn wél echte scalars, en dáár staat de hoge byte van een
      // verhouding rond 1,00 bijna stil — die zouden vals alarm geven en
      // worden daarom overgeslagen.
      var nr=parseInt(String(pid).slice(2),16);
      if(bytes.length===4 && ((nr>=0x24&&nr<=0x2B)||(nr>=0x34&&nr<=0x3B))) return;
      var k=String(pid).slice(2).toUpperCase();
      var s=S[k];
      if(!s){ s=S[k]={n:0, kop:bytes[0], kopVast:true, varieert:false, paar:0, paarN:0, vorig:null}; }
      s.n++;
      if(bytes[0]!==s.kop) s.kopVast=false;
      if(s.vorig){
        for(var i=1;i<bytes.length && i<s.vorig.length;i++){
          if(bytes[i]!==s.vorig[i]){ s.varieert=true; break; }
        }
      }
      s.vorig=bytes.slice(0,12);
      var a=bytes[1]*256+bytes[2], b=bytes[3]*256+bytes[4];
      if(a>0 && b>0){ s.paarN++; if(Math.abs(a-b) <= 0.15*Math.max(a,b)) s.paar++; }
    },
    // Waarom verdacht, of null als er geen bezwaar is.
    reden: function(pid){
      var s=S[String(pid).slice(2).toUpperCase()];
      if(!s || s.n<MIN) return null;
      if(!(s.kopVast && s.varieert)) return null;
      var parallel = s.paarN>=MIN && (s.paar/s.paarN)>0.8;
      return parallel
        ? 'byte 0 constant (support-bitmap) + parallelle 16-bits paren → regelblok, geen enkelvoudige sensor'
        : 'byte 0 constant over alle metingen terwijl de rest varieert → waarschijnlijk een support-bitmap';
    },
    verdacht: function(){
      var uit=[], self=this;
      Object.keys(S).forEach(function(k){
        var r=self.reden('01'+k);
        if(r) uit.push({pid:'01'+k, n:S[k].n, reden:r});
      });
      return uit;
    },
    wis: function(){ S={}; }
  };
})();
// ── PID_PRESETS — voorinstellingen voor de PID-keuze (27-07-2026) ──────
// Bewust GEEN kleine setjes van drie sensoren: daar heb je in de praktijk
// niets aan, want je mist dan altijd de context om te zien of iets klopt.
// Elke voorinstelling is daarom "basis + focus": de tien kern-PIDs blijven
// altijd staan, en daar komt een blok bovenop dat bij de vraag past.
// Niet-ondersteunde PIDs worden er bij het toepassen uitgefilterd.
// `kort` en `ico` staan op de doel-chips in de sensorkeuze (02-10-2026);
// `alleen` = alleen tonen bij deze motorsoorten (detectEngineType()).
window.PID_PRESETS = [
  {id:'basis', naam:'Basis', kort:'Basis', ic:'kompas', tip:'De tien kernwaarden die je bij elke rit wilt zien.',
   extra:[]},
  // `max` (26-10-2026): geen vaste lijst maar zoveel als deze adapter
  // haalt — kern, dan eigen PIDs, dan `extra` hieronder, dan de rest. Was
  // 'Aanbevolen' met alleen deze zeven extra's. Zie _pidMax() in
  // pidlane-rijsituatie.js.
  {id:'plus', naam:'Max haalbaar', kort:'Max haalbaar', ic:'schuif', max:true, tip:'Zoveel sensoren als deze adapter zonder haperen bijhoudt, op volgorde van belang — eigen PIDs tellen mee.',
   extra:['0110','010E','0143','015C','0146','0133','014C']},
  {id:'verbruik', naam:'Basis + focus verbruik', kort:'Verbruik', ic:'brandstof', tip:'Alles wat meeweegt in brandstofverbruik en rijstijl.',
   extra:['0110','0166','015E','0123','016D','0162','0163','0145','0149','014C','012F','0131']},
  {id:'elektrisch', naam:'Basis + focus elektrisch', kort:'Elektrisch', ic:'hybride', alleen:['hybride','ev'], tip:'Boordnet, accu en aandrijving van EV of hybride.',
   extra:['0142','015B','0146','0105','0104','0162','0163']},
  {id:'motor', naam:'Basis + focus motor & belasting', kort:'Motor', ic:'motor', tip:'Vullingsgraad, koppel en belasting onder alle omstandigheden.',
   extra:['0143','0144','0162','0163','0164','010E','0110','0166','0187','0170','010B','0133']},
  {id:'temp', naam:'Basis + focus temperatuur', kort:'Temperatuur', ic:'koelwater', tip:'Alle temperaturen die de app kan uitlezen, in één beeld.',
   extra:['0105','010F','0146','015C','0167','0168','013C','013D','013E','013F','0178','0179','016B','0177','0184']},
  {id:'emissie', naam:'Basis + focus emissie & lambda', kort:'Emissie', ic:'pols', tip:'Brandstoftrim, lambda en nabehandeling — voor APK en storingzoeken.',
   extra:['0106','0107','0108','0109','0113','0114','0115','0124','0134','0135','012E','012F','013C','013D','0169','016B','017A','017C']},
  {id:'diesel', naam:'Basis + focus diesel & roetfilter', kort:'Diesel', ic:'olie', alleen:['diesel'], tip:'Raildruk, EGR en roetfilter — alleen zinvol op een diesel.',
   extra:['0123','016D','0169','016A','016B','016C','017A','017C','0178','0179','0185','0170','015E']}
];

// ── PID_POLL_CLASS (was index.html regel 11209) ──
window.PID_POLL_CLASS ={
  // ⚡ SNEL (120ms) — verandert continu, wil je vloeiend zien
  '0C':120,'0D':120,'11':120,'04':120,'49':120,'45':120,'5A':120,
  // 🔴 SNEL-MEDIUM (300ms) — druk/lucht/timing
  '0B':300,'10':300,'0A':300,'0E':300,'22':300,'23':300,'59':300,
  // 🟠 MEDIUM (1s) — trims, lambda, verbruik
  '06':1000,'07':1000,'08':1000,'09':1000,'13':1000,'14':1000,'15':1000,
  '24':1000,'34':1000,'44':1000,'5E':1000,'2C':1000,
  // 🟡 TRAAG (10s) — temperaturen
  '05':10000,'0F':10000,'5C':10000,'46':10000,'3C':10000,'3D':10000,'33':10000,
  // 🟢 ZELDEN (60s) — peil, tellers, spanning(ECU-stabiel)
  '2F':60000,'42':30000,'31':60000,'21':60000,'30':60000,'1F':30000,
};

// ── DEMO_VEHICLES (was index.html regel 11435) ──
window.DEMO_VEHICLES ={
  benzine:    {merk:'Mazda',      model:'CX-5',    year:'2018', brandstof:'Benzine',    motor:'2.0 SkyActiv-G 165pk', vin:'JM3KFBCL8J0123456'},
  diesel:     {merk:'Volkswagen', model:'Passat',  year:'2017', brandstof:'Diesel',     motor:'2.0 TDI 150pk',        vin:'WVWZZZ3CZHE000000'},
  hybride:    {merk:'Toyota',     model:'Prius',   year:'2019', brandstof:'Hybride',    motor:'1.8 VVT-i Hybrid',     vin:'JTDKB3FUXG3000000'},
  elektrisch: {merk:'Tesla',      model:'Model 3', year:'2021', brandstof:'Elektrisch', motor:'EV Long Range',        vin:'5YJ3E1EA7MF000000'},
};

// ── DEMO_CARS (was index.html regel 11479) ──
window.DEMO_CARS =[
  // De Mazda rijdt met het echte pakket van een CX-5 2018 (15-11-2026): de
  // mode 01-PIDs die de motor-ECU 7E8 meldt, uit het nepauto-profiel cx5
  // (OBDb Mazda-CX-5 2018), minus wat de app niet kent (0102, 019D).
  // test-demopakket.js houdt deze lijst gelijk aan dat profiel.
  { merk:'Mazda',      model:'CX-5',  year:'2018', brandstof:'benzine', vin:'JM3KFBCL8J0123456', wmi:'JM3', motortype:'2.0 SkyActiv-G 165pk', icon:'🚙',
    storing:true,   // de enige demo-auto met foutcodes (P0171, P0420); de rest is gezond (24-12-2026)
    pids:['0101','0103','0104','0105','0106','0107','0108','0109','010B','010C','010D','010E','010F','0110','0111','0113','0115','0119',
          '011C','011F','0121','0123','012E','012F','0130','0131','0132','0133','0134','013C','013D','0141','0142','0143','0144','0145',
          '0146','0147','0149','014A','014C','0151','0155','0156','0159','0162','0163','0167','0168','016D','018E','019E'] },
  { merk:'Volkswagen', model:'Golf',  year:'2017', brandstof:'benzine', vin:'WVWZZZAUZHW123456', wmi:'WVW', motortype:'1.4 TSI 125pk',        icon:'🚗' },
  { merk:'Toyota',     model:'Yaris', year:'2019', brandstof:'hybride', vin:'VNKKD3D310A123456', wmi:'VNK', motortype:'1.5 Hybrid 100pk',     icon:'🚕' },
  { merk:'Volvo',      model:'V40',   year:'2016', brandstof:'diesel',  vin:'YV1MV7431G2123456', wmi:'YV1', motortype:'D2 120pk',             icon:'🚘' },
  // Per aandrijfvorm (07-11-2026), zodat elk scherm per vorm te bekijken is.
  // `aandrijving` en `verbranding` zoals het RDW ze zou geven (aandrijfUitRdw).
  { merk:'Ford',       model:'Puma',  year:'2022', brandstof:'benzine', vin:'WF0FXXWPCFN123456', wmi:'WF0', motortype:'1.0 EcoBoost mHEV 125pk', icon:'🍃',
    verbranding:'benzine', aandrijving:{ vorm:'mild', bron:'demo: NOVC-HEV, 8,7 kW elektrisch' } },
  { merk:'Nissan',     model:'Qashqai e-Power', year:'2023', brandstof:'hybride', vin:'SJNFAAJ11U1123456', wmi:'SJN', motortype:'1.5 e-Power 190pk', icon:'🔌',
    verbranding:'benzine', aandrijving:{ vorm:'serieel', bron:'demo: NOVC-HEV, 140 kW elektrisch boven 116 kW motor' } },
  { merk:'Kia',        model:'Niro PHEV', year:'2020', brandstof:'hybride', vin:'KNACC81CGL5123456', wmi:'KNA', motortype:'1.6 GDi PHEV 141pk', icon:'🔋',
    verbranding:'benzine', aandrijving:{ vorm:'plugin', bron:'demo: OVC-HEV (met stekker)' } },
  { merk:'Peugeot',    model:'508 HYbrid4', year:'2014', brandstof:'hybride', vin:'VF38EBHZ8EL123456', wmi:'VF3', motortype:'2.0 HDi Hybrid4 200pk', icon:'⛽',
    verbranding:'diesel', aandrijving:{ vorm:'vol', bron:'demo: diesel-hybride' } },
];

// ── ANALYSE_PID_SETS (was index.html regel 11810) ──
window.ANALYSE_PID_SETS = {
  totaal:  ['010C','010D','0105','015C','0104','010B','010F','0110','0111',
             '0106','0107','0114','0124','010A','015E','012F','0142'],
  monteur: ['010C','010D','0105','015C','0104','010B','0110','0106','0107',
             '0114','0124','010A','010E','012F','0142'],
  dtc:     ['010C','0105','0104','0142'],
  koop:    ['010C','010D','0105','015C','0104','010B','0110','0106','0107',
             '0114','0124','010A','015E','012F','0142','013C'],
  rit:     ['010C','010D','0105','015C','0104','010B','010F','0110','0111',
             '0106','0107','0114','0124','010A','015E','012F','0142','010E','012C'],
};

// ── AUTO_KENNIS (was index.html regel 11946) ──
window.AUTO_KENNIS = {
  // Elk zwak-punt: [tekst, brandstof] — brandstof: 'diesel'|'benzine'|null (null = alle/onbekend).
  // Of (sinds 14-10-2026, #491) een object { t, bs, cc:[min,max], jaar:[van,tot|null], motor }:
  // dan geldt het alleen voor die cilinderinhoud en bouwjaren. Ingevuld door de AI,
  // nagekeken door de eigenaar; zie autoKennisVoorMerk() in pidlane-motortype.js.
  'volkswagen': {zwak:[['EGR-klep vervuiling (TDI)','diesel'],['DPF-regeneratie problemen','diesel'],{t:'distributieketting-spanner (1.2/1.4 TSI EA111)',bs:'benzine',cc:[1150,1450],jaar:[2006,2013],motor:'EA111'},{t:'distributieketting rek (1.8/2.0 TSI EA888 gen1–2)',bs:'benzine',cc:[1750,2050],jaar:[2008,2014],motor:'EA888'},['waterpomp lekkage',null]],pids:['0106','0107','017A','016D','0105'],let_op:[{t:'1.4 TSI tot ±2014: ketting-spanner.',bs:'benzine',jaar:[null,2014]},['TDI: roetfilter en EGR.','diesel']]},
  'audi':       {zwak:[{t:'olieverbruik (1.8/2.0 TFSI EA888 gen2)',bs:'benzine',cc:[1750,2050],jaar:[2008,2012],motor:'EA888'},{t:'distributieketting (1.8/2.0 TFSI EA888)',bs:'benzine',cc:[1750,2050],jaar:[2008,2014],motor:'EA888'},['DPF/EGR (TDI)','diesel'],['carbon-opbouw inlaatkleppen',null]],pids:['0106','0107','010B','017A'],let_op:[{t:'2.0 TFSI EA888 gen2: berucht olieverbruik via zuigerveren.',bs:'benzine',jaar:[2008,2012]}]},
  'skoda':      {zwak:[['EGR/DPF (TDI)','diesel'],{t:'TSI ketting-spanner (1.2/1.4 EA111)',bs:'benzine',cc:[1150,1450],jaar:[2006,2013],motor:'EA111'},{t:'DSG-mechatronic (7-traps DQ200)',bs:null,jaar:[2008,2014]}],pids:['0106','0107','017A'],let_op:'Deelt motoren met VW/Audi — zelfde aandachtspunten.'},
  'seat':       {zwak:[{t:'TSI ketting (1.2/1.4 EA111)',bs:'benzine',cc:[1150,1450],jaar:[2006,2013],motor:'EA111'},['DPF (TDI)','diesel'],{t:'DSG (7-traps DQ200)',bs:null,jaar:[2008,2014]}],pids:['0106','0107','017A'],let_op:'VAG-platform, zie VW.'},
  'bmw':        {zwak:[['koelsysteem (waterpomp/thermostaat)',null],['VANOS-magneetkleppen','benzine'],{t:'distributieketting achterzijde motor (N47 diesel)',bs:'diesel',cc:[1550,2050],jaar:[2007,2014],motor:'N47'},['DISA-klep','benzine'],['olielekkage kleppendeksel',null]],pids:['0105','010E','010C','0142'],let_op:[{t:'N47 diesel: ketting achterzijde motor, dure reparatie.',bs:'diesel',jaar:[2007,2014]},['Controleer hoe het koelwater op temperatuur komt.',null]]},
  'mercedes':   {zwak:[{t:'balanceer-as tandwiel (M272 V6)',bs:'benzine',cc:[2450,3550],jaar:[2004,2008],motor:'M272'},['roestkettingstrekker',null],['luchtvering',null],['injectoren (CDI diesel)','diesel'],['EGR-koeler','diesel']],pids:['0105','0106','0107','017A'],let_op:[['CDI diesel: let op lekkende injectoren.','diesel'],['Let op de koelwatertemperatuur.',null]]},
  'toyota':     {zwak:[['hybride accu-degradatie','hybride'],['EGR-vervuiling (diesel)','diesel'],{t:'olieverbruik (1.8 VVT-i 1ZZ-FE)',bs:'benzine',cc:[1750,1850],jaar:[1999,2006],motor:'1ZZ-FE'},['inverterkoeling','hybride']],pids:['015B','0105','0142','0106'],let_op:[['Hybride: controleer de lading en temperatuur van de hybride-accu en inverter. Laat de verbrandingsmotor meelopen bij de meting.','hybride']]},
  'mazda':      {zwak:[{t:'inlaatklep-vervuiling (SkyActiv-D diesel)',bs:'diesel',jaar:[2012,null],motor:'SkyActiv-D'},['DPF kortritten','diesel'],['roest wielkasten oudere modellen',null],['breedband-lambda B1S1',null]],pids:['0124','0134','0106','017A'],let_op:[['SkyActiv-D: gevoelig voor korte ritten (roetfilter).','diesel'],['De voorste lambdasonde is een breedbandsonde (PID 0124).',null]]},
  'ford':       {zwak:[{t:'koelvloeistof-verlies (1.0 EcoBoost)',bs:'benzine',cc:[950,1050],jaar:[2012,2018],motor:'1.0 EcoBoost'},['DPF (TDCi)','diesel'],{t:'distributieriem in olie (1.0 EcoBoost)',bs:'benzine',cc:[950,1050],jaar:[2012,2020],motor:'1.0 EcoBoost'},{t:'versnellingsbak PowerShift (DPS6, automaat)',bs:null,jaar:[2011,2017]}],pids:['0105','0106','017A','0142'],let_op:[['1.0 EcoBoost: let op koelvloeistofverlies en de distributieriem in olie.','benzine']]},
  'opel':       {zwak:[{t:'distributieketting (1.4 Turbo A14NET)',bs:'benzine',cc:[1350,1450],jaar:[2010,2015],motor:'A14NET'},['thermostaat',null],['waterpomp',null],['EGR (CDTi)','diesel']],pids:['0105','010C','0106'],let_op:[{t:'1.4 Turbo: een opgerekte ketting geeft foutcodes; controleer de distributietiming.',bs:'benzine',jaar:[2010,2015]}]},
  'renault':    {zwak:[['injectoren (dCi diesel)','diesel'],['EGR-klep','diesel'],['DPF','diesel'],['turbo-actuator',null]],pids:['0106','0107','017A','0170'],let_op:[['dCi: let op injectoren en EGR; gevoelig voor korte ritten.','diesel']]},
  'peugeot':    {zwak:[{t:'distributieriem in olie (1.2 PureTech)',bs:'benzine',cc:[1150,1250],jaar:[2014,2022],motor:'EB2'},['EGR/DPF (HDi)','diesel'],{t:'AdBlue-systeem (BlueHDi)',bs:'diesel',jaar:[2014,null]},{t:'olieslib (1.2 PureTech)',bs:'benzine',cc:[1150,1250],jaar:[2014,2022],motor:'EB2'}],pids:['0106','017A','0185','0105'],let_op:[{t:'1.2 PureTech: distributieriem in olie — controleer riem en olie.',bs:'benzine',jaar:[2014,2022]}]},
  'citroen':    {zwak:[{t:'distributieriem in olie (1.2 PureTech)',bs:'benzine',cc:[1150,1250],jaar:[2014,2022],motor:'EB2'},['HDi DPF','diesel'],{t:'AdBlue (BlueHDi)',bs:'diesel',jaar:[2014,null]},['ophanging',null]],pids:['0106','017A','0185'],let_op:'Deelt motoren met Peugeot — zelfde PureTech/HDi aandachtspunten.'},
  'volvo':      {zwak:[{t:'PCV-systeem (5-cilinder)',bs:null,cc:[2300,2600],jaar:[1997,2010]},['DPF (diesel)','diesel'],['PHEV accu-balancering','hybride'],['turbo',null]],pids:['0106','017A','015B','0170'],let_op:[['Plug-in (XC60/XC90): laat de verbrandingsmotor meedraaien voor een volledige meting.','hybride']]}
};

// ── SOFTWARE_OORZAKEN — wanneer het de software is en niet de sensor (#426) ──
// 07-10-2026. Aanleiding: een BMW-diesel zonder roetfilter waarvan de ECU dat
// nooit verteld is. De ECU verwacht een DPF, die monitor wordt nooit klaar, en
// de keuringsstatus blijft op "niet klaar". Wie dan naar de sensoren kijkt,
// zoekt op de verkeerde plek: geen sensor is kapot, de configuratie klopt niet.
//
// Elk merk heeft software die zoiets aan de ECU vertelt (ISTA, BimmerCode,
// FORScan, VCDS, …). PidLane schrijft daar NIET in en gaat dat niet doen. Deze
// tabel is kennis: welke inleer- of coderingsfunctie bestaat er, en welk
// symptoom verklaart hij. Daarmee kan een analyse zeggen "dit wijst op
// software/configuratie" in plaats van "vervang de sensor".
//
// Opzet als PLOnderdeel: bewijs, geen gok. softwareOorzaken() geeft alleen een
// functie terug als er iets gemeten is dat erbij past, met dat bewijs erbij.
//   sterk — het symptoom alleen is genoeg (een monitor die blijft hangen, een
//           code die alleen bij een verkeerde configuratie voorkomt)
//   zwak  — dezelfde codes komen veel vaker van het onderdeel zelf; alleen als
//           er onlangs iets vervangen is, telt het als software. Anders zou een
//           gewone P0420 als "adaptaties wissen" op het scherm komen.
//
// Monitornamen zijn letterlijk die uit parseReadiness() in
// pidlane-foutcodes.js (MON_VONK / MON_DIESEL); test-softwareoorzaak.js laadt
// beide en zakt als een naam hier niet meer bestaat.
//
// Wat hier NOOIT in komt: een roetfilter, EGR of AdBlue "wegcoderen". Een
// verwijderd roetfilter is niet toegestaan en valt op bij de deeltjestest van
// de APK; een ECU die het ontbreken verbergt maakt de auto niet legaal.
window.SOFTWARE_OORZAKEN = [
  { id:'dpf', naam:'Roetfilter niet (goed) bij de ECU geregistreerd', sterkte:'sterk', brandstof:'diesel',
    monitors:['Roetfilter (DPF)'],
    // Alleen "rendement te laag": dat ziet de ECU bij een filter dat hij niet
    // (goed) kent. Drukvoelercircuits (P2452–P2455) en roetophoping (P2463)
    // wijzen naar een sensor of een vol filter — die horen hier juist niet.
    dtc:/^P(2002|2003)$/,
    vervangen:['roetfilter','dpf'],
    inleren:'Na het vervangen of reinigen van het roetfilter moet de ECU dat weten: nieuw filter registreren, asbelading op nul, daarna een (geforceerde) regeneratie. Gebeurt dat niet, dan rekent de ECU met het oude filter en wordt de monitor nooit klaar.',
    waarschuwing:'Is het roetfilter verwijderd, dan is dat het probleem — niet de codering. Verwijderen is niet toegestaan en valt op bij de deeltjestest van de APK; software die het ontbreken verbergt maakt dat niet anders.' },
  { id:'scr', naam:'AdBlue/SCR-onderdeel niet ingeleerd', sterkte:'sterk', brandstof:'diesel',
    monitors:['NOx-nabehandeling (SCR)'],
    dtc:/^P(20EE|2BAD)$/,
    vervangen:['adblue','nox-sensor','noxsensor','scr','doseermodule'],
    inleren:'Na het vervangen van een NOx-sensor, doseermodule of AdBlue-pomp de adaptatie resetten of het nieuwe onderdeel inleren; anders rekent de ECU met de waarden van het oude.',
    waarschuwing:'Een uitgeschakeld SCR-systeem is niet toegestaan, net als bij het roetfilter.' },
  { id:'egr', naam:'EGR-klep niet ingeleerd', sterkte:'zwak', brandstof:null,
    monitors:['EGR / VVT'],
    dtc:/^P040[0-9]$/,
    vervangen:['egr'],
    inleren:'Na het vervangen of reinigen van de EGR-klep de aanslagen opnieuw inleren (basisinstelling).',
    waarschuwing:'EGR-codes hebben vaker een mechanische oorzaak (vervuiling, vastzittende klep). Pas als dat uitgesloten is, of als de klep net vervangen is, ligt inleren voor de hand.' },
  { id:'gasklep', naam:'Gasklep niet ingeleerd', sterkte:'zwak', brandstof:'benzine',
    monitors:[],
    dtc:/^P(0506|0507|0638|2111|2112|2119)$/,
    vervangen:['gasklep','smoorklep','accu'],
    inleren:'Na het reinigen of vervangen van de gasklep, of na een losgekoppelde accu, de gasklep opnieuw inleren. Veel auto\'s doen dat zelf na contact aan en een tijd stationair; anders via de merktool.',
    waarschuwing:null },
  { id:'injectoren', naam:'Injectorcodes niet ingevoerd', sterkte:'zwak', brandstof:'diesel',
    monitors:[],
    dtc:/^P(030[0-8]|0263|0266|0269|0272)$/,
    vervangen:['injector','verstuiver'],
    inleren:'Elke diesel-injector heeft een correctiecode (IMA/QR) op de behuizing. Na het vervangen of verwisselen moet die code in de ECU; anders loopt de motor onrustig en komen er misfire- of cilinderbalanscodes.',
    waarschuwing:'Zonder recente injectorwissel is een mechanische of elektrische oorzaak waarschijnlijker.' },
  { id:'adaptaties', naam:'Brandstofadaptaties niet gewist na reparatie', sterkte:'zwak', brandstof:'benzine',
    monitors:['Katalysator','Lambdasonde'],
    dtc:/^P(0171|0172|0174|0175|0420|0430)$/,
    vervangen:['katalysator','lambdasonde','luchtmassameter','maf'],
    inleren:'Na het vervangen van katalysator, lambdasonde of luchtmassameter de geleerde brandstofadaptaties wissen (bij Ford heet dat de KAM-reset). De ECU corrigeert anders nog voor het oude onderdeel.',
    waarschuwing:'Zonder recente vervanging wijzen deze codes eerder op het onderdeel zelf, of op een luchtlek.' },
  { id:'ecu', naam:'ECU vervangen of niet (goed) gecodeerd', sterkte:'sterk', brandstof:null,
    monitors:[], vin:true,
    dtc:/^P(0602|0610|0630|0633)$/,
    vervangen:['ecu','motorstuurapparaat','dde','dme'],
    inleren:'Een vervangen of gebruikte ECU moet het chassisnummer, de variantcodering (welke onderdelen deze auto heeft) en de startonderbreker aangeleerd krijgen. Een verkeerde variant laat monitors hangen voor onderdelen die er niet zijn, of mist onderdelen die er wel zijn.',
    waarschuwing:null },
  { id:'accu', naam:'Nieuwe accu niet geregistreerd', sterkte:'zwak', brandstof:null,
    monitors:[],
    dtc:null,
    vervangen:['accu'],
    inleren:'Bij auto\'s met accubewaking (BMW, VAG, Ford en andere met start-stop) moet een nieuwe accu geregistreerd worden. Anders laadt de dynamo nog voor de oude accu: de nieuwe veroudert sneller en start-stop werkt soms niet.',
    waarschuwing:'Niet elke auto heeft dit nodig; het staat in de werkplaatsgegevens van het model.' }
];

// Een monitor die na zoveel rijden sinds het wissen nog niet klaar is, hangt.
// AANNAME (#426): een gewone rijcyclus is binnen enkele ritten rond; deze
// grens is ruim genomen en nog niet tegen echte uitlezingen getoetst.
window.SOFTWARE_MONITOR_HANGT = { km:300, warm:15 };

// Welke software er per merkgroep (merkGroep()) bestaat. Of een bepaalde
// functie erin zit verschilt per tool, versie en model — dit is waar je kijkt,
// geen belofte dat het er staat.
window.SOFTWARE_TOOLS = {
  BMW:    ['ISTA (dealer)', 'BimmerLink', 'BimmerCode', 'Carly'],
  VAG:    ['ODIS (dealer)', 'VCDS', 'OBDeleven'],
  FORD:   ['FDRS / IDS (dealer)', 'FORScan'],
  OPEL:   ['GDS2 / Tech2 (dealer)', 'OP-COM'],
  TOYOTA: ['Techstream (dealer)'],
  MAZDA:  ['MDARS / IDS (dealer)', 'FORScan']
};

/* ctx: { merk, brandstof ('diesel'|'benzine'|…), nietKlaar: [monitornamen],
          sinds: { km, warm } uit 0131/0130, dtc: ['P2463', …],
          vinAfwijkend: true als de ECU een ander chassisnummer draagt,
          vervangen: ['accu', …] — wat er onlangs aan de auto gedaan is }
   Geeft per passende functie { id, naam, sterkte, bewijs:[…], inleren,
   waarschuwing, tools:[…] }. Zonder bewijs komt een functie er niet in. */
/* Wat de laatste km-check van déze auto over de VIN's zei (#426). Staat hier
   en niet in elke aanroeper: drie modules vragen het, en ontbreekt PLKm (een
   test, een losse pagina), dan is het antwoord "geen aanwijzing". */
window.plVinAfwijkend = function plVinAfwijkend(){
  try{ return !!(window.PLKm && typeof PLKm.vinAfwijkend==='function' && PLKm.vinAfwijkend()); }
  catch(e){ console.warn('plVinAfwijkend: PLKm gaf een fout', e); return false; }
};
/* Wat er onlangs aan de actieve auto vervangen is, uit het onderhoudslogboek
   in Mijn voertuigen (#426). Zonder klantaccount, actief voertuig of
   PLConditie is het antwoord een lege lijst: geen aanwijzing, geen fout. */
window.plVervangenRecent = function plVervangenRecent(){
  try{
    const v = window.PLGarage && typeof PLGarage.actief==='function' ? PLGarage.actief() : null;
    if (!v || !window.PLConditie) return [];
    return PLConditie.recentVervangen(v, Date.now());
  }catch(e){ console.warn('plVervangenRecent: logboek niet te lezen', e); return []; }
};
window.softwareOorzaken = function softwareOorzaken(ctx){
  ctx = ctx || {};
  const groep = merkGroep(ctx.merk);
  const sinds = ctx.sinds || {};
  const grens = SOFTWARE_MONITOR_HANGT;
  const hangt = (sinds.km != null && sinds.km >= grens.km) || (sinds.warm != null && sinds.warm >= grens.warm);
  const brandstof = String(ctx.brandstof || '').toLowerCase();
  const niet = ctx.nietKlaar || [];
  const dtc = (ctx.dtc || []).map(function(c){ return String(c).trim().toUpperCase(); });
  const vervangen = (ctx.vervangen || []).map(function(v){ return String(v).toLowerCase(); });
  const sindsTekst = [sinds.km != null ? sinds.km + ' km' : null,
                      sinds.warm != null ? sinds.warm + '× warmgedraaid' : null].filter(Boolean).join(', ');
  return SOFTWARE_OORZAKEN.map(function(f){
    // Alleen filteren als de brandstof bekend én een van de twee is; een
    // hybride of onbekende brandstof sluit niets uit.
    if (f.brandstof && (brandstof === 'diesel' || brandstof === 'benzine') && f.brandstof !== brandstof) return null;
    const bewijs = [];
    if (hangt) f.monitors.forEach(function(m){
      if (niet.indexOf(m) >= 0) bewijs.push('monitor "' + m + '" nog niet klaar na ' + sindsTekst + ' sinds het wissen');
    });
    if (f.dtc) dtc.forEach(function(c){ if (f.dtc.test(c)) bewijs.push('foutcode ' + c); });
    if (f.vin && ctx.vinAfwijkend) bewijs.push('het chassisnummer in de ECU wijkt af van dat van de auto');
    let aanleiding = false;
    vervangen.forEach(function(v){
      if (f.vervangen.some(function(w){ return v.indexOf(w) >= 0; })) { aanleiding = true; bewijs.push('onlangs vervangen: ' + v); }
    });
    if (!bewijs.length) return null;
    if (f.sterkte === 'zwak' && !aanleiding) return null;
    return { id:f.id, naam:f.naam, sterkte:f.sterkte, bewijs:bewijs, inleren:f.inleren,
             waarschuwing:f.waarschuwing, tools:(SOFTWARE_TOOLS[groep] || []).slice() };
  }).filter(Boolean);
};

// ── HUD_LABEL_DICT (was index.html regel 12763) ──
window.HUD_LABEL_DICT ={
  'brandstoftrim':'B.TRIM','brandstof':'BRANDST','koelvloeistof':'KOELVLST',
  'koelvloeistoftemp':'KOELTEMP','temperatuur':'TEMP','temp':'TEMP',
  'inlaatlucht':'INLAAT','inlaat':'INLAAT','aanzuiglucht':'AANZUIG',
  'absolute':'ABS','absoluut':'ABS','motorbelasting':'MOTORBELAST',
  'belasting':'BELAST','gasklep':'GASKLEP','gaspedaal':'GASPED',
  'toerental':'RPM','snelheid':'SNELH','barometerdruk':'BARO',
  'inlaatdruk':'INL.DRUK','luchtmassa':'MAF','luchtstroom':'MAF',
  'ontstekingstiming':'TIMING','timing':'TIMING','lambda':'LAMBDA',
  'breedband':'BREEDB','smalband':'SMALB','zuurstofsensor':'O2-SENS',
  'accuspanning':'ACCU','spanning':'SPANNING','voltage':'VOLT',
  'dieselroetfilter':'DPF','dieselpartikel':'DPF','adblue':'ADBLUE',
  'katalysator':'KAT','uitlaat':'UITLAAT','afgas':'AFGAS',
  'afgastemp':'AFGASTEMP','olietemp':'OLIETEMP','olie':'OLIE',
  'verbruik':'VERBR','bank':'B','positie':'POS','niveau':'NIVEAU',
  'kort':'K','lang':'L','status':'STAT','systeem':'SYS','sensor':'SENS',
  'druk':'DRUK','motor':'MOTOR','turbo':'TURBO','compressor':'COMPR',
};

/* ════════════════════════════════════════════════════════════════════
   PID_TEKST — PIDs die géén meetwaarde zijn maar een CODE of BITVLAG.
   (toegevoegd 2026-07-22)

   Een sparkline of een cijfer van 32px is verspilde ruimte bij zulke PIDs:
   "Brandstoftype 4" zegt niemand iets, "Brandstoftype · Diesel" wel. Deze
   tabel vertaalt de ruwe code naar gewone woorden; de live view zet ze in
   een compact tekstblok in plaats van in een tegel.

   vast:true  → verandert niet tijdens een sessie (brandstoftype, OBD-norm)
   vast:false → wel een code/vlag, maar kan wisselen tijdens het rijden
                (brandstofsysteem open/gesloten lus, motorlampje)
   map        → directe code→woord vertaling
   fn         → decoder voor bitvlaggen/samengestelde waarden

   Bewust ADDITIEF: de bestaande PID-definities blijven ongewijzigd, dit is
   een aparte opzoektabel. Een PID hier toevoegen is genoeg om hem uit de
   tegelweergave te halen.
   ════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  // SAE J1979 PID 51/8B — brandstoftype
  const BRANDSTOF = {
    0:'Niet opgegeven', 1:'Benzine', 2:'Methanol', 3:'Ethanol', 4:'Diesel',
    5:'LPG', 6:'CNG (aardgas)', 7:'Propaan', 8:'Elektrisch',
    9:'Bifuel — rijdt op benzine', 10:'Bifuel — rijdt op methanol',
    11:'Bifuel — rijdt op ethanol', 12:'Bifuel — rijdt op LPG',
    13:'Bifuel — rijdt op CNG', 14:'Bifuel — rijdt op propaan',
    15:'Bifuel — rijdt elektrisch', 16:'Bifuel — elektrisch + verbranding',
    17:'Hybride benzine', 18:'Hybride ethanol', 19:'Hybride diesel',
    20:'Hybride elektrisch', 21:'Hybride — elektrisch + verbranding',
    22:'Hybride regeneratief', 23:'Bifuel — rijdt op diesel'
  };
  // SAE J1979 PID 1C — welke OBD-norm de auto volgt
  const OBDNORM = {
    1:'OBD-II (Californië ARB)', 2:'OBD (federaal EPA)', 3:'OBD en OBD-II',
    4:'OBD-I', 5:'Niet OBD-compliant', 6:'EOBD (Europa)', 7:'EOBD en OBD-II',
    8:'EOBD en OBD', 9:'EOBD, OBD en OBD-II', 10:'JOBD (Japan)',
    11:'JOBD en OBD-II', 12:'JOBD en EOBD', 13:'JOBD, EOBD en OBD-II',
    17:'EMD', 18:'EMD+', 19:'HD OBD-C (zwaar transport)', 20:'HD OBD',
    21:'WWH OBD', 23:'HD EOBD-I', 24:'HD EOBD-I N', 25:'HD EOBD-II',
    26:'HD EOBD-II N', 28:'OBDBr-1 (Brazilië)', 29:'OBDBr-2',
    30:'KOBD (Korea)', 31:'IOBD I (India)', 32:'IOBD II', 33:'HD EOBD-IV'
  };
  // Bitvlaggen → lijstje woorden. Geen enkele vlag gezet = null.
  function vlaggen(v, tabel){
    const uit=[];
    Object.keys(tabel).forEach(bit=>{ if(v & Number(bit)) uit.push(tabel[bit]); });
    return uit.length ? uit.join(' · ') : null;
  }
  // O2-sensoren aanwezig (PID 13): bit 0-3 = bank 1 sensor 1-4, bit 4-7 = bank 2
  function o2Bank2x4(v){
    const b1=[],b2=[];
    for(let i=0;i<4;i++){ if(v&(1<<i)) b1.push(i+1); }
    for(let i=4;i<8;i++){ if(v&(1<<i)) b2.push(i-3); }
    const d=[];
    if(b1.length) d.push('bank 1: sensor '+b1.join(', '));
    if(b2.length) d.push('bank 2: sensor '+b2.join(', '));
    return d.length ? d.join(' · ') : null;
  }
  // O2-sensoren aanwezig (PID 1D): 2 sensoren per bank, 4 banken
  function o2Bank4x2(v){
    const d=[];
    for(let bank=0;bank<4;bank++){
      const s=[];
      if(v&(1<<(bank*2)))   s.push(1);
      if(v&(1<<(bank*2+1))) s.push(2);
      if(s.length) d.push('bank '+(bank+1)+': sensor '+s.join(', '));
    }
    return d.length ? d.join(' · ') : null;
  }

  window.PID_TEKST = {
    // ── Vast: verandert niet tijdens een sessie ──
    '0151':{ vast:true,  map:BRANDSTOF },
    '011C':{ vast:true,  map:OBDNORM },
    '0113':{ vast:true,  fn:o2Bank2x4, leeg:'Geen O2-sensoren gemeld' },
    '011D':{ vast:true,  fn:o2Bank4x2, leeg:'Geen O2-sensoren gemeld' },
    // ── Code/vlag, maar kan wisselen tijdens het rijden ──
    '0101':{ vast:false, map:{0:'Uit', 1:'AAN — motorlampje brandt'} },
    '0103':{ vast:false, leeg:'Geen status gemeld', fn:v=>vlaggen(v,{
              1:'Open lus — motor nog te koud',
              2:'Gesloten lus — O2-regeling actief',
              4:'Open lus — vollast of gas los',
              8:'Open lus — systeemstoring',
              16:'Gesloten lus — storing in de regelkring'}) },
    '0112':{ vast:false, leeg:'Geen status gemeld', fn:v=>vlaggen(v,{
              1:'Naar uitlaat (upstream)',
              2:'Na katalysator (downstream)',
              4:'Uit / naar buitenlucht',
              8:'Naar inlaat (diagnose)'}) },
    '011E':{ vast:false, map:{0:'Uit', 1:'Actief'} }
  };

  /* ── SLIMME WEERGAVE — welke tegel hoort in welk vak (#61, #68) ───────
     Vier vakken, en de indeling is een inhoudelijke keuze, geen opmaak:

       dash  Dashboard-achtige waarden: wat er in een auto op de teller
             staat en rustig beweegt. Groot cijfer, geen trendlijn — een
             sparkline van een brandstofmeter is een rechte streep.
             Toerental, pedaalstand, gasklep en motorbelasting staan hier
             BEWUST niet in: die springen alle kanten op en zijn als
             tellerstand niet te lezen. Ze vallen in 'meter'.
       temp  Alles met eenheid °C — koelwater, olie, inlaatlucht, kat, DPF,
             uitlaatgas. Samen in één balkdiagram in plaats van tien losse
             tegels; zie slimTempSchaal() in pidlane-pids.js voor waar die
             balk tegen afgezet wordt.
       meter Toerental, gaspedaal, gasklep en motorbelasting: de signalen die
             de BESTUURDER stuurt en die tijdens het rijden voortdurend op en
             neer gaan. Ze stonden sinds #61 in 'rest' met een trendlijn, en
             dat was de klacht van #68: als losse tegels tussen de rest zijn
             ze niet met elkaar te vergelijken, terwijl je ze juist naast
             elkaar wilt lezen (staat het pedaal ingedrukt terwijl de klep
             dicht blijft?). Ze krijgen daarom één tellerplaat met verticale
             meters, hetzelfde idee als het temperatuurdiagram maar dan
             rechtop — zie slimMeterSchaal() in pidlane-pids.js.
       rest  De rest, compact, met trendlijn — maar alleen als het signaal
             ook echt beweegt.

     Deze lijsten zijn ALLOWLISTS en geen uitsluitlijsten: een PID die er niet
     in staat valt vanzelf in 'rest', wat de veilige kant is. */
  window.SLIM_DASH = ['010D','012F','015E','0142'];
  /* De tellerplaat (#68). Alles wat het gaspad meet, van pedaal tot
     motorbelasting, plus het toerental dat eruit volgt. De EGR-klep (012C) en
     de EVAP-spoelklep (012E) staan er BEWUST niet in: die zijn ook een
     kleppositie in %, maar ze horen bij de emissieregeling en niet bij wat de
     bestuurder doet — naast een gaspedaal gelegd nodigen ze uit tot een
     vergelijking die niets betekent. Ze blijven in 'rest'. */
  window.SLIM_METER = ['010C','0104','0143','0111','0145','0147','0148','014C','0149','014A','014B'];
  window.slimGroep = function(pid, def){
    const d = def || (window.ALL_PID_DEFS && window.ALL_PID_DEFS[pid]) || null;
    if(d && d.unit === '\u00b0C') return 'temp';
    if(window.SLIM_DASH.indexOf(pid) > -1) return 'dash';
    if(window.SLIM_METER.indexOf(pid) > -1) return 'meter';
    return 'rest';
  };

  /* ── SENSORICOONTJES (Slim visueel, 25-09-2026) ───────────────────────
     Lijntekeningen op een raster van 24×24, lijn 1,7, kleur currentColor —
     dus ze kleuren mee met het oordeel en met het thema. Zelf getekend naar
     de symbolen op een echt dashboard; geen afbeeldingen of lettertypes van
     buiten, en dus geen licentie en geen netwerkverzoek.

     Alleen de icoontjes die een weergave ook echt gebruikt staan hier. Een
     icoon voor een sensor die nergens getoond wordt is een tweede lijst die
     niemand bijhoudt. */
  window.PL_ICOON = {
    vinger:    '<path d="M9 13.5V5a1.6 1.6 0 0 1 3.2 0v5.6l4.9 1a2.4 2.4 0 0 1 1.9 2.4V16a5 5 0 0 1-5 5h-1.4a5 5 0 0 1-3.9-1.9l-3.3-4.2a1.5 1.5 0 0 1 2.2-2z"/>',
    meter:     '<path d="M5.2 18.5a9 9 0 1 1 13.6 0"/><path d="m12 13 4-4.5"/><circle cx="12" cy="13" r="1.4"/>',
    draai:     '<rect x="3" y="9" width="8" height="12" rx="1.6"/><path d="M14 21h5.4a1.6 1.6 0 0 0 1.6-1.6V15a1.6 1.6 0 0 0-1.6-1.6H14"/><path d="M10 4h4.5a3.5 3.5 0 0 1 3.5 3.5V10M15.6 7.8 18 10.2l2.4-2.4"/>',
    koelwater: '<path d="M10.5 3.5a1.5 1.5 0 0 1 3 0V11a3 3 0 1 1-3 0z"/><path d="M13.5 5.5h2M13.5 8h2"/><path d="M2.5 20.5c1.6-1.1 3.2-1.1 4.8 0s3.2 1.1 4.7 0 3.2-1.1 4.7 0 3.2 1.1 4.8 0"/>',
    olie:      '<path d="M3 11h9.5l2.2 2 5.8-3.4-5.6 6.9H3z"/><path d="M6.5 11V8.6h4V11M5 8.6h7"/><path d="M20.6 15.8c0 .9-.6 1.5-1.3 1.5s-1.3-.6-1.3-1.5c0-.8 1.3-2.3 1.3-2.3s1.3 1.5 1.3 2.3z"/><path d="M4 20h8"/>',
    brandstof: '<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15"/><path d="M3.5 20h12"/><path d="M7 8h5"/><path d="M14 10h2a1.5 1.5 0 0 1 1.5 1.5v4a1 1 0 0 0 2 0V8.5L17 6"/>',
    accu:      '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M6.5 7V5h3v2M14.5 7V5h3v2"/><path d="M6.5 13h3M8 11.5v3M14.5 13h3"/>',
    pedaal:    '<path d="M9.2 3.5h5.6a1.5 1.5 0 0 1 1.5 1.7l-1.6 11.6a1.5 1.5 0 0 1-1.5 1.3H8.9a1.5 1.5 0 0 1-1.5-1.7L8.9 4.8a1.5 1.5 0 0 1 .3-1.3z"/><path d="M10.2 7.5h4M9.8 10.5h4M9.4 13.5h4"/><path d="M4 21h16"/>',
    gasklep:   '<circle cx="12" cy="12" r="8"/><path d="M7 17 17 7"/><circle cx="12" cy="12" r="1.3"/><path d="M12 2v2M12 20v2"/>',
    turbo:     '<circle cx="11" cy="13" r="7"/><path d="M11 13a3 3 0 1 1 3-3"/><path d="M15.5 7.6 18 5h4v4.5"/>',
    verbruik:  '<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/><path d="M9 15.5a3 3 0 0 1 5.6-1.5"/><path d="M12 15.5l2.2-2.2"/>',
    // De lampjes boven de meter: motorblok, het start/stop-teken (een A in
    // een pijl die rondgaat) en een bliksem voor de elektromotor.
    motor:     '<path d="M7 8h7l2 2h2.5V8.5H21v7h-2.5V14H16l-2 3H8.5L7 15H4.5v-5H7z"/><path d="M9.5 8V5.5h5M12 5.5V8"/><path d="M2.5 10.5v4"/>',
    startstop: '<path d="M19.5 9A8 8 0 1 0 20 13"/><path d="M20.5 4.5V9H16"/><path d="M9.5 15.5 12 8.5l2.5 7M10.4 13h3.2"/>',
    hybride:   '<path d="M13 2.5 5.5 13.5H11l-1 8 8-11h-5.5z"/>',
    // Twee accu's naast elkaar (#371): links de hoge, met de bliksem, voor de
    // aandrijving; rechts de lage met een plus voor het 12V-net.
    accudubbel:'<rect x="2" y="6" width="9.5" height="14" rx="1.5"/><path d="M5 6V4.2h3.5V6"/><path d="M7.6 9 5.4 13.2h2.8L6.2 17"/><rect x="13.5" y="10" width="8.5" height="10" rx="1.5"/><path d="M15.5 10V8.4h1.8M18.5 10V8.4h1.5"/><path d="M15.8 15h3.9M17.75 13.1v3.8"/>',
    // Band (27-09-2026): de band met velg, en profielstreepjes op de buitenkant.
    band:      '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
    // Knoppen en tegels in de stijl Glas (25-12-2026), in plaats van emoji.
    auto:      '<path d="M3 15l1.6-4.8A2 2 0 0 1 6.5 9h11a2 2 0 0 1 1.9 1.2L21 15v3a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-1h-11v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M7.5 14h.01M16.5 14h.01"/>',
    stekker:   '<path d="M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0zM12 17v4"/>',
    sleutel:   '<path d="M15.8 3.4a4.8 4.8 0 0 0-5.6 6.4L3.6 16.400a2.3 2.3 0 0 0 0 3.200l.8.8a2.3 2.3 0 0 0 3.2 0l6.6-6.600a4.8 4.8 0 0 0 6.4-5.600l-3 3-3.2-.8-.8-3.200z"/>',
    route:     '<circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="5.5" r="2.5"/><path d="M8.5 18.5H15a3.5 3.5 0 0 0 0-7H9a3 3 0 0 1 0-6h6.5"/>',
    label:     '<path d="M3.5 12V4h8l9.5 9.5-8 8z"/><path d="M8 8.5h.01"/>',
    sneeuw:    '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
    zon:       '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.700M5.3 18.7 7 17M17 7l1.7-1.7"/>',
    pols:      '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    rapport:   '<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 16h5"/>',
    kaartje:   '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M6.5 7v10M10 12h7.5"/>',
    lampje:    '<path d="M12 4 2.8 20h18.400z"/><path d="M12 10v4.5M12 17.300h.01"/>',
    info:      '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    ster:      '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.900L12 16.900l-5.2 2.8 1-5.900L3.5 9.700l5.9-.8z"/>',
    verder:    '<path d="m9 5 7 7-7 7"/>',
    omhoog:    '<path d="M12 19V5M6 11l6-6 6 6"/>',
    omlaag:    '<path d="M12 5v14M6 13l6 6 6-6"/>',
    kruis:     '<path d="M6 6l12 12M18 6 6 18"/>',
    // Alle functies en het menu Meer (25-12-2026).
    radar:     '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12 18 6"/>',
    opname:    '<rect x="2.5" y="6" width="19" height="12.5" rx="2"/><circle cx="8" cy="12.2" r="2.2"/><circle cx="16" cy="12.2" r="2.2"/><path d="M8 14.5h8"/>',
    punt:      '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',
    moer:      '<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z"/><circle cx="12" cy="12" r="3.6"/>',
    microscoop:'<path d="m9 3.5 4 1.2-2.4 8-4-1.2zM11.8 8.6a6 6 0 0 1 2.2 11.4M5 20h14M6 16h6"/>',
    stoplicht: '<rect x="7" y="2.5" width="10" height="19" rx="4"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    grafiek:   '<path d="M4 4v16h16"/><path d="m7.5 15 3.5-5 3 3 5-7"/>',
    schild:    '<path d="M12 3 19.5 6v5.5c0 4.5-3 7.7-7.5 9.5-4.5-1.8-7.5-5-7.5-9.5V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.5"/>',
    caravan:   '<path d="M3 17V9a3 3 0 0 1 3-3h9a4 4 0 0 1 4 4v7M3 17h4M11 17h10.5"/><circle cx="9" cy="17.5" r="2"/><path d="M6 9.5h4.5v3H6zM14 17V9.5h2.5V17"/>',
    klok:      '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.3 2"/>',
    kalender:  '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    home:      '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    persoon:   '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.7-4 3.7-6 7.5-6s6.8 2 7.5 6"/>',
    cadeau:    '<path d="M4 11.5h16V20H4zM3 7.5h18v4H3zM12 7.5V20"/><path d="M12 7.5C9 7.5 7 6.6 7 5s2.8-2.4 5 2.5c2.2-4.9 5-4.1 5-2.5s-2 2.5-5 2.5z"/>',
    zender:    '<circle cx="12" cy="9" r="1.8"/><path d="M12 11v10M8.3 12.7a5.2 5.2 0 0 1 0-7.4M15.7 5.3a5.2 5.2 0 0 1 0 7.4M5.5 15.5a9.2 9.2 0 0 1 0-13M18.5 2.5a9.2 9.2 0 0 1 0 13"/>',
    kijker:    '<circle cx="6.5" cy="16" r="3.8"/><circle cx="17.5" cy="16" r="3.8"/><path d="M10.3 15.5c1-.7 2.4-.7 3.4 0M3 14.5 5.5 6h3l1.8 8M21 14.5 18.5 6h-3l-1.8 8"/>',
    tandwiel:  '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.3-1.3L14 3h-4l-.3 2.5a7 7 0 0 0-2.3 1.3l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.3 1.3L10 21h4l.3-2.5a7 7 0 0 0 2.3-1.3l2.3 1 2-3.4-2-1.5c.1-.4.1-.9.1-1.3z"/>',
    kompas:    '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    boek:      '<path d="M12 6.5C10 5 7 4.5 3.5 4.5V18c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
    kever:     '<path d="M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM9 7.3 7 4.5M15 7.3l2-2.8M8 11H3.5M8 15l-3.5 2.5M16 11h4.5M16 15l3.5 2.5M12 11v8"/>',
    lijst:     '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    ververs:   '<path d="M19.5 9A8 8 0 0 0 5 7.5L3.5 9.5M4.5 15A8 8 0 0 0 19 16.5l1.5-2"/><path d="M3.5 4.5v5h5M20.5 19.5v-5h-5"/>',
    schuif:    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    sleuteltje:'<circle cx="7.5" cy="15.5" r="4"/><path d="M10.5 12.5 19.5 3.5M16 7l3 3"/>',
    kolf:      '<path d="M9.5 3.5h5M10.5 3.5v6L5 19a1 1 0 0 0 .9 1.5h12.2A1 1 0 0 0 19 19l-5.5-9.5v-6M7.8 14.5h8.4"/>',
    loep:      '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    map:       '<path d="M3 19V5h6l2 2.5h10V19z"/>',
    munt:      '<circle cx="12" cy="12" r="8.5"/><path d="M15.3 8.8a4 4 0 1 0 0 6.4M7.8 11h5.2M7.8 13.2h4.7"/>',
    koffer:    '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8.5 8V4.5h7V8M3 13.5h18M12 12v3"/>',
    schoon:    '<path d="M11 3.5l1.8 5.7L18.5 11l-5.7 1.8L11 18.5l-1.8-5.7L3.5 11l5.7-1.8z"/><path d="M18.5 16v5M16 18.5h5"/>',
    potlood:   '<path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z"/><path d="m14 6.5 3.5 3.5"/>',
    start:     '<path d="M8 5l11 7-11 7z"/>',
    pauze:     '<path d="M9 5.5v13M15 5.5v13"/>',
    stop:      '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    wissel:    '<path d="M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4"/>',
    terug:     '<path d="M20 12H4.5M10.5 6l-6 6 6 6"/>',
    ketting:   '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>',
    foto:      '<path d="M3 8h4l1.5-2.5h7L17 8h4v11.5H3z"/><circle cx="12" cy="13.5" r="3.5"/>',
    plus:      '<path d="M12 5v14M5 12h14"/>',
    deel:      '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v8.5h14V12"/>',
    laden:     '<path d="M12 3.5V15M7.5 10.5 12 15l4.5-4.5M5 16v4.5h14V16"/>',
    vink:      '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    koffie:'<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12.5 3v3"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>',
    slot:      '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    bewaar:    '<path d="M4 4h12.5L20 7.5V20H4zM8 4v5h7V4M7.5 20v-6.5h9V20"/>',
    bak:       '<path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5 7 20.5h10l1-14M10 10.5v6M14 10.5v6"/>',
    chip:      '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21"/>',
    uit:       '<path d="M12 3.5v8M7 6.3a7.8 7.8 0 1 0 10 0"/>',
    tablet:    '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 16h3"/>',
    vlag:      '<path d="M5.5 21V4M5.5 4.5c4-2 7 2 13 0v9c-6 2-9-2-13 0"/>'
  };
  /* Een icoon als onderdeel van de stijl (.g-ic in pidlane-stijl.css). De
     naam staat er altijd naast als tekst of aria-label, dus zelf stil. */
  window.plIcoon = function(naam){
    const p = window.PL_ICOON[naam];
    if(!p){ console.warn('plIcoon: onbekend icoon', naam); return ''; }
    return '<svg class="g-ic" viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
  };
  /* In index.html staat een icoon als <i data-ic="naam"></i>; hier wordt hij getekend. */
  if(typeof document !== 'undefined' && document.addEventListener) document.addEventListener('DOMContentLoaded', function(){
    document.querySelectorAll('i[data-ic]').forEach(function(i){ i.innerHTML = window.plIcoon(i.getAttribute('data-ic')); });
  });

  /* Staat deze PID in het tekstblok in plaats van in een tegel? */
  window.pidIsTekst = function(pid){
    return !!(window.PID_TEKST && window.PID_TEKST[pid]);
  };
  /* Ruwe waarde → gewone woorden. Altijd een string, nooit null. */
  window.pidTekstWaarde = function(pid, val){
    const t = window.PID_TEKST && window.PID_TEKST[pid];
    if(!t) return null;
    if(val===undefined || val===null || (typeof val==='number' && isNaN(val))) return '—';
    const n = Math.round(Number(val));
    if(!isFinite(n)) return '—';
    if(typeof t.fn==='function'){
      let r=null; try{ r=t.fn(n); }catch(e){ console.warn('t.fn mislukt:', e); }
      return r || t.leeg || ('code '+n);
    }
    if(t.map && t.map[n]!==undefined) return t.map[n];
    return 'onbekende code ('+n+')';
  };
})();


/* ═══════════════════════════════════════════════════════════════════
   PLBus — ÉÉN SLOT OP DE OBD-BUS   (fase 1)
   ───────────────────────────────────────────────────────────────────
   Waarom: de fast-lane poll-loop én een handvol losse lezers (verificatie,
   gezondheidscheck, rit-sweep, veldlab-survey, monitor, remote) duwden
   allemaal commando's in dezelfde seriële _btQueue. De scheduler liep dan
   seconden achter en ÁLLE PIDs werden tegelijk stale — precies het patroon
   uit de veldlogs. Het oude window._pollBusy was een kale boolean: iedere
   houder zette 'm in z'n finally op false, dus houder B gaf het slot van
   houder A vrij.
   Nu: echt slot met eigenaar + token. Alleen wie het token heeft mag
   vrijgeven. Een houder die langer dan MAX_HOLD_MS blijft hangen wordt
   afgebroken (noodrem, geen deadlock). window._pollBusy blijft als spiegel
   bestaan zodat oude checks blijven werken.
   Extra: pausedTotal() telt hoeveel ms de bus door NIET-poll-eigenaren
   bezet was. De stale-watchdog trekt dat eraf, zodat tegels niet rood
   knipperen tijdens een sweep die ze zelf veroorzaakt.
   ═══════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const S={
  owner:null, token:0, since:0, seq:1,
  wacht:[],                  // wie er netjes op het slot staat te wachten (#98)
  pausedTotal:0, pauseStart:0, wildSinds:0,
  tx:0, ok:0, bad:0, msSom:0, msN:0,
  perPid:Object.create(null),
  reqTot:0, reqOnvol:0,      // requests totaal / met ontbrekende PIDs
  // Antwoorden waarin splitBatchResponse() een TWEEDE bericht aantrof (#210,
  // 16-09-2026). Dat is geen busfout en geen ECU-eigenschap maar een
  // adaptereigenschap: een goedkope ELM-kloon die frames herhaalt. Hij hoort
  // dus niet in foutPct en niet in onvolPct, maar hij moet wel érgens staan,
  // want hij is de oorzaak onder een deel van die onvolledige antwoorden.
  echoTot:0, echoSinds:0,
  batchGroep:3, batchGoed:0, batchVast:false,
  hist:[]
};
const nu=()=>Date.now();
function diag(m,l){ try{ if(typeof btDiag==='function') btDiag(m,l||'info'); }catch(e){ /* stil: melding mag nooit de stroom breken */ } }

window.PLBus={
  MAX_HOLD_MS:180000,      // 3 min: daarna geldt een houder als vastgelopen
  LEGACY_MAX_MS:10000,     // verweesde window._pollBusy: na 10s negeren
  WACHT_MAX_MS:15000,      // een wachter die het slot niet pakt, remt nooit langer dan dit (#98)

  claim(naam){
    if(S.owner){
      if(nu()-S.since>this.MAX_HOLD_MS){
        diag('Busslot van "'+S.owner+'" hing '+Math.round((nu()-S.since)/1000)+'s — afgebroken door '+naam,'warn');
        this._release(S.token,true);
      } else return 0;
    }
    // Legacy-houder die window._pollBusy zelf zette (module die ik gemist heb).
    // MET noodrem: zonder eigenaar grijpt de MAX_HOLD_MS-check hierboven niet,
    // dus een verweesde true zou de bus permanent dichtzetten — precies het
    // geval waarvoor die check bestaat, en juist daar werkte hij niet. Nu
    // wordt het moment van signaleren onthouden en na LEGACY_MAX_MS de vlag
    // weggegooid: één module die zich misdraagt mag de hele bus niet gijzelen.
    if(!S.owner && window._pollBusy===true){
      if(!S.wildSinds){ S.wildSinds=nu(); diag('window._pollBusy staat aan zonder eigenaar — noodrem loopt','warn'); return 0; }
      if(nu()-S.wildSinds < this.LEGACY_MAX_MS) return 0;
      diag('Verweesde _pollBusy stond '+Math.round((nu()-S.wildSinds)/1000)+'s aan — genegeerd door '+naam,'warn');
      window._pollBusy=false; S.wildSinds=0;
    } else if(S.wildSinds){ S.wildSinds=0; }
    // OPZIJ VOOR WIE AL STAAT TE WACHTEN (#98, 02-09-2026).
    // Zonder deze regel verhongert een wachter op een drukke bus. wait() kijkt
    // elke 50 ms of het slot vrij is; de pollus geeft het vrij en pakt het in
    // dezelfde tel weer terug. Het slot is dan een paar milliseconden vrij en
    // de wachter kijkt er net naast. Gemeten in de rit van 02-09 22:15, de
    // eerste met vier aanvragers: de sweep kreeg het slot in 8 seconden niet
    // en mat daarna naast de pollus — 1250 ms per PID in plaats van 200.
    //
    // Het is dus GEEN kwestie van te kort wachten. Langer wachten maakt de
    // kans alleen groter, niet zeker; dit maakt hem zeker. Wie eenmaal in de
    // rij staat, krijgt de eerstvolgende vrije beurt.
    //
    // De noodrem zit in _iemandWacht(): een wachter die zijn beurt niet pakt
    // wordt na WACHT_MAX_MS vergeten. Eén module die zich misdraagt mag de bus
    // niet gijzelen — dezelfde regel als bij de verweesde _pollBusy hierboven.
    if(this._iemandWacht(naam)) return 0;
    S.owner=naam||'?'; S.token=++S.seq; S.since=nu();
    if(S.owner!=='poll') S.pauseStart=S.since;
    window._pollBusy=true;
    return S.token;
  },

  /* RAAK — de houder meldt dat hij nog leeft.

     MAX_HOLD_MS is een noodrem tegen een houder die HANGT, niet tegen werk
     dat lang duurt. Dat onderscheid bestond niet: een adresscan die vijf
     minuten legitiem bezig is, werd na drie minuten door de volgende
     aanvrager afgebroken — midden in een ATSH-reeks, met de adapter op een
     enkel stuurapparaat. De scan merkte daar niets van en mat verder aan een
     bus die hij niet meer bezat.

     Een houder die zich blijft melden is per definitie niet vastgelopen. De
     noodrem blijft dus staan en meet vanaf de laatste melding in plaats van
     vanaf de claim. Wie niet raakt, valt onveranderd na drie minuten om. */
  raak(tok){
    if(!S.owner || !tok || tok!==S.token) return false;
    S.since=nu();
    return true;
  },

  release(tok){ return this._release(tok,false); },

  _release(tok,forceer){
    if(!S.owner) return false;
    if(!forceer && tok!==S.token) return false;   // niet jouw slot → niet vrijgeven
    if(S.owner!=='poll' && S.pauseStart) S.pausedTotal += nu()-S.pauseStart;
    S.pauseStart=0; S.owner=null; S.token=0; S.since=0;
    window._pollBusy=false;
    return true;
  },

  /* De wachtrij (#98). Alleen wie via wait() binnenkomt staat erin; een losse
     claim() is een gok en hoort geen voorrang te krijgen. */
  _wachtAan(naam){ S.wacht.push({naam:naam||'?', sinds:nu()}); },
  _wachtAf(naam){
    const i=S.wacht.findIndex(w=>w.naam===(naam||'?'));
    if(i>=0) S.wacht.splice(i,1);
  },
  /* Staat er iemand ANDERS te wachten? Verlopen wachters worden hier vergeten,
     zodat een wachter die zijn beurt nooit pakt de bus niet dichtzet. */
  _iemandWacht(naam){
    if(!S.wacht.length) return false;
    const t=nu(), voor=S.wacht.length;
    S.wacht=S.wacht.filter(w=>t-w.sinds < this.WACHT_MAX_MS);
    if(S.wacht.length<voor) diag('Wachter(s) op het busslot verlopen na '+Math.round(this.WACHT_MAX_MS/1000)+'s — genegeerd','warn');
    return S.wacht.some(w=>w.naam!==(naam||'?'));
  },
  wachtenden(){ return S.wacht.map(w=>w.naam); },

  /* Wacht netjes op het slot. Geeft 0 terug als het niet lukt binnen maxMs —
     de aanroeper gaat dan tóch door (functionaliteit boven discipline). */
  async wait(naam,maxMs){
    const t0=nu(), lim=(maxMs===undefined?4000:maxMs);
    // lim<=0 betekent "pakken als hij vrij is, maar niet wachten". Zonder deze
    // afslag sliep de lus eerst 50 ms en pas dáárna keek hij op de klok, en dan
    // meldde hij ook nog "niet vrij na 0ms" in het logboek — een mislukte
    // wachtbeurt terwijl er niet gewacht is. Ook GEEN plek in de wachtrij: wie
    // niet wacht hoort geen voorrang te krijgen, zelfde regel als bij een losse
    // claim().
    if(lim<=0) return this.claim(naam);
    this._wachtAan(naam);
    try{
      for(;;){
        const t=this.claim(naam);
        if(t) return t;
        if(nu()-t0>lim){ diag('Bus niet vrij voor "'+naam+'" na '+lim+'ms (houder: '+(S.owner||'?')+') — gaat tóch door','warn'); return 0; }
        await new Promise(r=>setTimeout(r,50));
      }
    } finally { this._wachtAf(naam); }
  },

  busy(){ return !!S.owner; },
  owner(){ return S.owner; },
  heldMs(){ return S.owner?(nu()-S.since):0; },
  pausedTotal(){ return S.pausedTotal + (S.pauseStart?(nu()-S.pauseStart):0); },
  breek(reden){
    if(S.owner) diag('Busslot geforceerd vrij ('+reden+'), was van "'+S.owner+'"','warn');
    this._release(0,true); S.pausedTotal=0; S.pauseStart=0;
  },

  /* ── telemetrie (voedt het busdiagnose-scherm) ── */
  note(cmd,ms,bad){
    // Een adresscan vraagt duizenden adressen die niet bestaan. Die tellen
    // hier als 'bad', schieten foutPct naar ~100% en zetten PLBusGate dicht —
    // waarna de waakronde en de watchers sensoren als uitgevallen melden
    // terwijl er niets uitgevallen is. Een scan meet zijn eigen kwaliteit
    // zelf; deze statistiek gaat over de gewone pollus.
    if(window._plScanActief) return;
    S.tx++; if(bad) S.bad++; else S.ok++;
    if(ms>0){ S.msSom+=ms; S.msN++; }
    S.hist.push({t:nu(),ms:ms||0,bad:!!bad});
    if(S.hist.length>400) S.hist.splice(0,S.hist.length-400);
    // Let op: de per-PID boekhouding zat hier met een regex die ALLEEN losse
    // commando's matchte (/^01xx1?$/). Batches als "016D68" vielen er dus
    // buiten — en omdat vrijwel alles in batches gaat, telde perPid maar een
    // fractie mee en bleef `mis` structureel op 0 staan. Dát is de reden dat
    // de 6D-desync maanden onzichtbaar bleef: hij verscheen in geen enkele
    // KPI. De boekhouding staat nu in notePids(), die vanuit de pollus wordt
    // aangeroepen met de volledige gevraagd/gekregen-vergelijking.
  },

  /* Per-PID telemetrie op basis van wat er GEVRAAGD en GEKREGEN is.
     `gevraagd` = array PIDs in deze request, `gekregen` = object uit
     splitBatchResponse. Werkt voor batches én voor groepen van één. */
  notePids(gevraagd, ms, gekregen){
    if(!Array.isArray(gevraagd)||!gevraagd.length) return;
    const per=Math.round((ms||0)/gevraagd.length);
    let ontbrak=0;
    for(const p of gevraagd){
      const e=S.perPid[p]||(S.perPid[p]={n:0,msSom:0,mis:0});
      if(gekregen && (p in gekregen)){ e.n++; e.msSom+=per; }
      else { e.mis++; ontbrak++; }
    }
    // Een respons waarin gevraagde PIDs ontbreken is niet per se een
    // TRANSPORTfout (een niet-ondersteunde PID hoort er ook niet in), dus dit
    // gaat NIET in `bad`/foutPct. Wel in een eigen teller, zodat een
    // systematische parse-desync zichtbaar wordt zonder de foutgraad te
    // vervuilen.
    S.reqTot++; if(ontbrak) S.reqOnvol++;
  },

  /* De parser trof een tweede lengte-indicator aan en heeft daar gestopt.
     Alleen tellen, niet loggen: op een echoënde adapter gebeurt dit een paar
     keer per seconde. `echoSinds` bewaart het eerste moment, zodat het paneel
     "sinds 14:02" kan zeggen in plaats van alleen een kaal getal. */
  noteEcho(){
    if(!S.echoSinds) S.echoSinds=nu();
    S.echoTot++;
  },
  stats(){
    const t=nu(), w=S.hist.filter(h=>t-h.t<10000);
    const n=w.length, badN=w.filter(h=>h.bad).length;
    const msSom=w.reduce((a,h)=>a+h.ms,0);
    const bezet=Math.min(100,Math.round(msSom/100));   // 10s venster → % bustijd
    return {
      totaal:S.tx, ok:S.ok, bad:S.bad,
      gemMs: S.msN?Math.round(S.msSom/S.msN):0,
      venGemMs: n?Math.round(msSom/n):0,
      perSec: +(n/10).toFixed(1),
      foutPct: n?Math.round(badN/n*100):0,
      belasting: bezet,
      batchGroep:S.batchGroep,
      reqTot:S.reqTot, reqOnvol:S.reqOnvol,
      onvolPct: S.reqTot?Math.round(S.reqOnvol/S.reqTot*100):0,
      echoTot:S.echoTot, echoSinds:S.echoSinds,
      echoPct: S.reqTot?Math.round(S.echoTot/S.reqTot*100):0,
      perPid:S.perPid
    };
  },
  resetStats(){
    S.tx=S.ok=S.bad=S.msSom=S.msN=0; S.reqTot=S.reqOnvol=0;
    S.echoTot=0; S.echoSinds=0;
    S.perPid=Object.create(null); S.hist=[];
    // Ook de geleerde bytelengtes en structuurverdenkingen wissen: die horen
    // bij dít voertuig en deze sessie. Zonder deze weg terug bleef een eenmaal
    // verkeerd geleerde lengte permanent in localStorage staan.
    try{ window.PLPidLen && window.PLPidLen.wis(); }catch(e){ console.warn('PLPidLen.wis mislukt:', e); }
    try{ window.PLPidVorm && window.PLPidVorm.wis(); }catch(e){ console.warn('PLPidVorm.wis mislukt:', e); }
  },

  /* ── adaptieve batchgrootte (fase 2) ──
     Twee plafonds (28-09-2026). J1979 staat op CAN tot zes PIDs per verzoek
     toe; de automaat blijft op hoogstens 3, want dat hij hoger mag moet eerst
     een rit bewijzen (de groepsproef in het adapterpaneel, zie CAMPAGNE). Met
     de hand mag 4–6 wel: dat is een keuze met een naam eronder, en de meting
     zelf heeft die stand nodig. */
  GROEP_AUTO_MAX:3,
  GROEP_HAND_MAX:6,
  batchGroep(){ return S.batchGroep; },
  /* Staat de groep met de hand vast (#211, 16-09-2026), dan houdt de automaat
     zijn handen eraf. Zonder deze vlag zou een handmatige keuze binnen twee
     tikken weer weggeregeld zijn en zou het paneel een knop tonen die niets
     doet — precies de vorm van dode knop waar blok 5 op controleert. */
  batchVast(){ return !!S.batchVast; },
  batchZet(n, vast){
    // `Number(n)||3` stond hier, en dat maakte van groep 0 een groep 3: nul is
    // falsy. Buiten het bereik bestaat er geen groep, dus afkappen is goed — maar
    // afkappen naar de MAXIMUMwaarde bij een te lage invoer is het tegendeel
    // van wat er gevraagd werd. Gevonden door test-adapterpaneel.js.
    // Het bereik hangt aan `vast`: met de hand tot 6, de automaat tot 3.
    const ruw=Number(n);
    const max=vast ? this.GROEP_HAND_MAX : this.GROEP_AUTO_MAX;
    const g=Math.max(1,Math.min(max,Math.round(isFinite(ruw)?ruw:3)));
    S.batchGroep=g; S.batchGoed=0; S.batchVast=!!vast;
    diag('Multi-PID groep '+(vast?'handmatig':'automatisch')+' op '+g,'info');
    return g;
  },
  batchKleiner(){
    if(S.batchVast) return false;
    S.batchGoed=0;
    if(S.batchGroep>1){ S.batchGroep--; diag('Multi-PID groep verkleind naar '+S.batchGroep,'warn'); return true; }
    return false;
  },
  /* Startpunt en plafond uit de koude poort (#388). De groepsproef bij het
     verbinden zegt hoe groot een groep op deze auto werkelijk mag zijn; de
     automaat begint daar en klimt er niet boven. null als plafond = niet
     getoetst (de auto had te weinig PIDs voor een groep van 3), dan geldt
     GROEP_AUTO_MAX. Een vastgezette groep blijft staan. */
  batchStart(start, plafond){
    const max=this.GROEP_AUTO_MAX;
    const pl=(plafond==null) ? null : Math.max(1,Math.min(max,Math.round(Number(plafond)||1)));
    S.batchPlafond=pl;
    if(S.batchVast) return S.batchGroep;
    S.batchGroep=Math.max(1,Math.min(pl==null?max:pl, Math.round(Number(start)||1)));
    S.batchGoed=0;
    diag('Multi-PID groep ingemeten op '+S.batchGroep+(pl!=null?' (plafond '+pl+')':''),'info');
    return S.batchGroep;
  },
  batchPlafond(){ return S.batchPlafond==null ? this.GROEP_AUTO_MAX : S.batchPlafond; },
  batchPlafondWis(){ S.batchPlafond=null; },
  batchGroter(){
    if(S.batchVast) return false;
    if(S.batchGroep>=this.batchPlafond()) return false;
    if(++S.batchGoed<25) return false;
    S.batchGoed=0; S.batchGroep++; diag('Multi-PID groep terug omhoog naar '+S.batchGroep,'ok'); return true;
  },
  batchReset(){ if(S.batchVast) return; S.batchGroep=this.batchPlafond(); S.batchGoed=0; }
};

/* Handige wrapper: alles binnen fn() draait met de bus geclaimd. Lukt het
   claimen binnen maxWachtMs niet, dan gaat het werk TOCH door (functionaliteit
   boven discipline) — zie wait(). maxWachtMs=0 betekent: pakken als hij vrij
   is, niet wachten, en hoe dan ook meten. */
window.withBus=async function(naam,fn,maxWachtMs){
  const tok=await window.PLBus.wait(naam,maxWachtMs);
  try{ return await fn(); }
  finally{ if(tok) window.PLBus.release(tok); }
};

/* Dezelfde slotgarantie, maar voor wie zijn beurt liever OVERSLAAT dan
   voordringt: is de bus bezet, dan draait fn() niet en komt `alsBezet()`
   terug (of undefined als die er niet is).
   ─────────────────────────────────────────────────────────────────────
   WAAROM DIT ER IS (#115, 03-09-2026). Er liepen twee vormen van dezelfde
   poort naast elkaar: withBus() hierboven, en op vijf plekken een
   handgeschreven PLBus.claim() met een eigen finally eromheen — de pollus,
   de monitor, de waakronde, de uitgebreide probe en een hersteltik in de
   testrun. Die vijf deden allemaal hetzelfde: proberen, bij bezet de beurt
   overslaan, en aan het eind netjes vrijgeven. Vier keer hetzelfde met de
   hand naschrijven is vier kansen om dat finally te vergeten, en een houder
   die nooit vrijgeeft valt buiten élke noodrem die PLBus heeft: MAX_HOLD_MS
   breekt hem pas na drie minuten af en WACHT_MAX_MS (#98) gaat alleen over
   wachters, niet over houders. Deze helper kan het niet vergeten.
   Ze wachten bewust NIET: dit zijn ronde-lussen die elke tik terugkomen.
   Wachten zou de bus voor een zware lezer dichthouden voor werk dat over
   100 ms net zo goed kan.

   UITZONDERING: DE POLLUS (30-09-2026). Sinds de pollus zijn volgende ronde
   plant op de eerste PID die aan de beurt is (pidlane-plload.js,
   _pollWacht), is de bus tussen twee rondes soms maar een paar ms vrij. Een
   monitor die om de 20 s één keer probeert, zou er dan vrijwel altijd naast
   grijpen. Een ronde van de pollus is kort, dus wie hém bezig treft gaat in
   de rij van #98 staan en krijgt de eerstvolgende vrije beurt. Een zware
   lezer blijft een reden om over te slaan, zoals hierboven. */
window.WACHT_OP_POLL_MS=1500;
window.withBusOfNiets=async function(naam,fn,alsBezet){
  let tok=window.PLBus.claim(naam);
  if(!tok && naam!=='poll' && window.PLBus.owner()==='poll')
    tok=await window.PLBus.wait(naam, window.WACHT_OP_POLL_MS);
  if(!tok) return (typeof alsBezet==='function')?await alsBezet():undefined;
  try{ return await fn(); }
  finally{ window.PLBus.release(tok); }
};
})();

/* ═══════════════════════════════════════════════════════════════════
   POLL_PROFIELEN — pollstrategie per situatie   (fase 3)
   ───────────────────────────────────────────────────────────────────
   Eén universeel tempo werkt niet: de accucheck wil 0142 elke halve
   seconde, terwijl de rit-monitor juist een rustige bus wil zodat de
   ECU-buffers gelezen kunnen worden. mult = globale vermenigvuldiger op
   álle intervallen; ovr = harde override per PID-suffix (ms).
   ═══════════════════════════════════════════════════════════════════ */
window.POLL_PROFIELEN={
  basis:   {label:'Basis',       emoji:'⚖️', mult:1.0,  ovr:{}, desc:'Standaardtempo'},
  live:    {label:'Live view',   emoji:'📊', mult:0.85, ovr:{'0C':120,'0D':120,'11':120,'04':150},
            desc:'Vloeiende tegels — toeren/snelheid/gas voorop'},
  expert:  {label:'Expert',      emoji:'🔬', mult:1.0,  ovr:{}, desc:'Alles bevraagbaar, geen inperking'},
  monitor: {label:'Let op', emoji:'🔔', mult:1.4,  ovr:{'0C':250,'0D':250,'05':5000,'42':5000},
            desc:'Bus rustig houden zodat de ECU-buffers ruimte krijgen'},
  caravan: {label:'Caravan',     emoji:'🚐', mult:1.1,  ovr:{'0C':200,'0D':200,'04':300,'10':400,'05':5000,'5C':10000},
            desc:'Belasting/koeling voorop, rest rustig'},
  accu:    {label:'Accucheck',   emoji:'🔋', mult:1.2,  ovr:{'42':500,'0C':300,'04':1000,'05':10000},
            desc:'Accuspanning snel, motorcontext traag'},
  rustig:  {label:'Rustig',      emoji:'🐢', mult:2.2,  ovr:{}, desc:'Voor trage adapters of kieskeurige ECU\u2019s'}
};

/* Welke analyse kiest automatisch welk pollprofiel? */
window.ANALYSE2POLL={ basis:'basis', brandstof:'basis', emissie:'basis',
                      rit:'monitor', totaal:'basis', accu:'accu' };

/* ═══════════════════════════════════════════════════════════════════
   SITUATIES — rijomstandigheden / bijzonderheden   (build 2026-07-26)
   ───────────────────────────────────────────────────────────────────
   Een analyse is alleen bruikbaar als hij de situatie van de auto kent.
   Veel verbruik met een caravan achter de auto is geen defect maar een
   natuurwet; koelmarge en laaddruk zijn op dat moment juist wél kritisch.
   Per situatie leggen we daarom twee dingen vast:
     verwacht  → verschijnselen die logisch zijn en NIET als defect mogen
                 worden gepresenteerd (mogen het stoplicht niet verlagen)
     focus     → waar de AI juist strenger op moet oordelen
   De gebruiker zet deze vlaggen aan bij de auto-gegevens; ze worden per
   voertuig bewaard en verlopen automatisch (zie SITUATIE_TTL_MS).
   ═══════════════════════════════════════════════════════════════════ */
window.SITUATIE_TTL_MS = 12*60*60*1000;   // 12 uur; daarna automatisch uit

window.SITUATIES = [
  { id:'caravan', icon:'🚐', label:'Caravan / aanhanger', zwaar:true,
    veld:{ key:'sitKg', lbl:'Gewicht aanhanger', ph:'bv. 1300 kg' },
    verwacht:[
      'fors hoger brandstofverbruik — met caravan/aanhanger ligt l/100 km al snel 40–80% boven normaal',
      'hoge berekende motorbelasting (60–95%) en langdurig vollastbedrijf, ook op vlak terrein',
      'hogere inlaatdruk/laaddruk (MAP/boost) en hogere MAF-waarden bij dezelfde snelheid',
      'hoger toerental: de auto schakelt later op en eerder terug',
      'hogere koelvloeistof-, olie- en uitlaatgastemperatuur; koelventilator draait vaker of continu',
      'tragere acceleratie en een lagere gemiddelde snelheid'
    ],
    focus:[
      'koelmarge: blijft de koelvloeistoftemperatuur onder duurbelasting STABIEL, of klimt hij door? Doorklimmen is wél een echte bevinding',
      'olietemperatuur en, bij een automaat, transmissietemperatuur',
      'laadspanning onder de extra verbruikers van de aanhanger (verlichting, koelkast)',
      'bij turbo: houdt de laaddruk zijn waarde vast onder vollast of zakt hij weg (wastegate, lek, verstopte intercooler)?',
      'bij benzine: terugname van de ontstekingsvervroeging door de klopregeling onder vollast',
      'bij diesel: roetlading van het DPF en of een regeneratie kan afronden',
      'beoordeel brandstoftrim op DEELLAST, niet op de vollastmomenten met de aanhanger'
    ]},

  { id:'beladen', icon:'📦', label:'Zwaar beladen / vol', zwaar:true,
    veld:{ key:'sitPax', lbl:'Belading', ph:'bv. 5 personen + bagage' },
    verwacht:[
      'hoger brandstofverbruik (grofweg 10–30% afhankelijk van gewicht en terrein)',
      'hogere motorbelasting bij optrekken en op hellingen; langere acceleratietijden',
      'iets hogere koelvloeistof- en olietemperatuur bij duurbelasting',
      'lager schakelpunt / hoger toerental bij dezelfde snelheid'
    ],
    focus:[
      'temperatuurgedrag onder duurbelasting: stabiliseren of doorklimmen',
      'laadspanning wanneer er veel verbruikers aan hangen',
      'rem- en koelgedrag bij afdalingen (niet volledig via OBD2 meetbaar — benoem dit als handmatige controle)',
      'bandenspanning en ophanging horen bij deze belading handmatig gecontroleerd te worden; presenteer dat als advies, niet als meting'
    ]},

  { id:'dakkoffer', icon:'🎿', label:'Dakkoffer / fietsendrager',
    verwacht:[
      'boven ± 90 km/u een 10–25% hoger verbruik door luchtweerstand',
      'hogere motorbelasting op de snelweg bij gelijke snelheid',
      'meer windgeruis — geen technische klacht'
    ],
    focus:[
      'de verbruiksafwijking hoort SNELHEIDSAFHANKELIJK te zijn. Is het verbruik ook bij lage snelheid of stationair verhoogd, dan ligt de oorzaak in de techniek en niet in de dakbelading — zeg dat expliciet'
    ]},

  { id:'berg', icon:'⛰️', label:'Bergachtig / veel klimmen', zwaar:true,
    verwacht:[
      'lange vollastperiodes met hoge belasting en hoge temperaturen',
      'momentaan verbruik zeer hoog tijdens klimmen en vrijwel nul tijdens afdalen (overrun-afsluiting)',
      'op hoogte lagere absolute luchtdruk: lagere MAF- en MAP-waarden en minder vermogen bij atmosferisch aangezogen motoren',
      'een turbomotor werkt op hoogte harder om dezelfde laaddruk te halen'
    ],
    focus:[
      'koelmarge tijdens de klim en hoe snel de temperatuur daarna herstelt',
      'motorrem/terugschakelgedrag bij afdaling (remmen zijn niet via OBD2 te meten — benoem als handmatige controle)',
      'klopregeling en uitlaatgastemperatuur onder langdurige vollast',
      'laaddrukopbouw op hoogte'
    ]},

  { id:'snelweg', icon:'🛣️', label:'Lange snelwegrit / hoge snelheid',
    verwacht:[
      'constante duurbelasting van grofweg 40–70%',
      'hoger verbruik boven ± 120 km/u',
      'stabiel hoge koelvloeistof- en olietemperatuur'
    ],
    focus:[
      'temperatuurstabiliteit over langere tijd, niet één momentopname',
      'laadspanning en accuconditie tijdens langdurig rijden',
      'trillings- of geluidsklachten zijn hier snelheidsafhankelijk; koppel ze aan de gemeten snelheid'
    ]},

  { id:'stad', icon:'🏙️', label:'Stadsverkeer / korte ritten',
    verwacht:[
      'hoog verbruik per 100 km en veel stationair-tijd',
      'de motor komt mogelijk niet of laat op bedrijfstemperatuur',
      'de accu laadt onvoldoende bij, zeker met veel start-stop'
    ],
    focus:[
      'bij diesel: roetlading van het DPF en niet-afgeronde regeneraties — dit is bij dit rijprofiel de belangrijkste kandidaat',
      'accuconditie en laadbalans',
      'stationaire loopkwaliteit en misfire-telling bij stationair',
      'werking van de koelventilator bij stilstand'
    ]},

  { id:'koud', icon:'❄️', label:'Koud weer / koude start',
    verwacht:[
      'verrijking en afwijkende korte-termijn brandstoftrim tot de motor bedrijfswarm is',
      'verhoogd stationair toerental en trage opwarming',
      'hoger verbruik en een lagere accuspanning tijdens het starten'
    ],
    focus:[
      'bereikt de motor überhaupt bedrijfstemperatuur? Blijft hij steken, dan is de thermostaat de eerste verdachte',
      'de spanningsdip tijdens het starten',
      'beoordeel brandstoftrim, lambda en emissiegerelateerde waarden pas als de motor aantoonbaar bedrijfswarm is'
    ]},

  { id:'hitte', icon:'🌡️', label:'Hitte / hoge buitentemperatuur',
    verwacht:[
      'hogere koelvloeistof- en inlaatluchttemperatuur',
      'koelventilator die vaker of continu draait',
      'de airco belast de motor extra en verhoogt het verbruik'
    ],
    focus:[
      'hoe dicht zit de koelvloeistoftemperatuur bij het ingrijppunt en houdt hij zich daar',
      'werking en inschakelmoment van de koelventilator',
      'hoge inlaatluchttemperatuur bij turbo wijst op beperkte intercoolerwerking'
    ]},

  { id:'airco', icon:'🧊', label:'Airco / verwarming continu aan',
    verwacht:[
      '5–10% hoger brandstofverbruik',
      'hogere stationaire belasting en een licht verhoogd stationair toerental',
      'sprongen in belasting en toerental doordat de aircocompressor in- en uitschakelt'
    ],
    focus:[
      'die sprongen in belasting/toerental zijn compressorschakelingen — presenteer ze NIET als misfire of als een onrustig stationair toerental',
      'koelvloeistoftemperatuur bij stilstand met de airco aan'
    ]},

  { id:'lpg', icon:'⛽', label:'LPG / CNG-installatie',
    verwacht:[
      'de brandstoftrim van de benzine-ECU kan tijdens gasbedrijf structureel afwijken (vaak positief)',
      'verbruikswaarden die uit MAF of injectietijd worden afgeleid kloppen niet in l/100 km tijdens gasbedrijf',
      'licht afwijkende lambda-regeling'
    ],
    focus:[
      'beoordeel brandstoftrim en lambda alleen als de auto aantoonbaar op benzine loopt; zeg er anders bij dat het oordeel niet betrouwbaar is',
      'klepspeling en klepslijtage zijn bij LPG een bekend aandachtspunt',
      'presenteer verbruikscijfers uit de app hier nadrukkelijk niet als hard feit'
    ]},

  { id:'tuning', icon:'🔧', label:'Chiptuning / softwareaanpassing',
    verwacht:[
      'hogere laaddruk dan de fabrieksspecificatie',
      'afwijkende brandstoftrim en een hogere uitlaatgastemperatuur',
      'hogere belasting- en koppelwaarden dan standaard'
    ],
    focus:[
      'standaardreferentiewaarden gelden hier niet zonder meer — benoem dat expliciet bij elk oordeel',
      'klopregeling, uitlaatgastemperatuur en koelmarge onder vollast',
      'duurzaamheid van koppeling, automaat en turbo bij het verhoogde koppel'
    ]}
];

// ── DTC_PLAN — kostenindicatie en controleplan per codefamilie (14-10-2026) ──
// Het idee van Carly ("wat kost dit") en OBDeleven ("repair plan"), zonder AI
// en zonder tegoed. Per FAMILIE, niet per code: 81 losse codes bijhouden
// loopt uit de pas, twintig families niet. dtcPlan() kiest het langste
// voorvoegsel dat past (P0128 wint van P012), en geeft null als er geen
// familie is — merkcodes (P1xxx, P3xxx) krijgen bewust geen plan, want daar
// is een generiek bedrag eerder misleidend dan nuttig.
//   onderdeel  id in KOSTEN (pidlane-kosten.js) — het bedrag komt daarvandaan,
//         met het uurtarief dat de klant koos (sinds 25-11-2026: één bron)
//   kost  [min, max] in euro, alleen voor een familie zonder aanwijsbaar
//         onderdeel (P013/P014 laten de code beslissen via OBDex, P021, P050,
//         C1); null = alleen via de dealer te zeggen
//   wie   'zelf' | 'beide' | 'garage'
//   stappen  3–5 controles, goedkoopste en meest voorkomende eerst
// Tests: test-dtcplan.js
window.DTC_PLAN_WIE = { zelf: 'Zelf te doen', beide: 'Zelf of garage', garage: 'Garage' };
window.DTC_PLAN = {
  P001:{ onderdeel:'vvt', wie:'garage', stappen:['Olieniveau en olieviscositeit controleren (verkeerde olie verstoort de nokkenasverstelling)','Stekker en bedrading van de VVT-klep nakijken','VVT-klep laten meten of vervangen','Distributieketting of -riem laten controleren op rek']},
  P008:{ onderdeel:'brandstofdruk', wie:'garage', stappen:['Brandstoffilter controleren (diesel: water afvoeren)','Brandstofdruk laten meten tegen de specificatie','Hogedrukpomp en drukregelaar laten testen']},
  P010:{ onderdeel:'maf', wie:'beide', stappen:['Luchtfilter en luchtinlaat controleren op scheuren of losse slangen','Luchtmassameter reinigen met MAF-reiniger (niet aanraken)','Stekker en bedrading van de luchtmassameter nakijken','Luchtmassameter vervangen als de waarde stationair nog afwijkt']},
  P011:{ onderdeel:'sensor', wie:'beide', stappen:['Stekker van de temperatuursensor controleren op corrosie','Waarde in Live vergelijken met de buitentemperatuur bij koude motor','Sensor vervangen']},
  P0128:{ onderdeel:'thermostaat', wie:'beide', stappen:['Koelvloeistofpeil controleren','In Live kijken of de motor binnen 10–15 min boven 80 °C komt','Thermostaat vervangen (blijft vaak open hangen)']},
  P013:{ kost:[100,350], wie:'beide', stappen:['Uitlaat vóór de sensor controleren op lekkage','Stekker en bedrading van de lambdasensor nakijken','Sensorspanning in Live bekijken: moet bij warme motor wisselen','Lambdasensor vervangen']},
  P014:{ kost:[100,350], wie:'beide', stappen:['Zekering van de sensorverwarming controleren','Stekker en bedrading van de lambdasensor nakijken','Lambdasensor vervangen']},
  P017:{ onderdeel:'vacuumlek', wie:'beide', stappen:['Vacuümslangen en inlaat controleren op lekkage (sissend geluid)','Luchtmassameter reinigen','Brandstoftrims in Live bekijken: hoog stationair en lager bij toeren wijst op een lek','Brandstofdruk en injectoren laten controleren']},
  P0191:{ onderdeel:'brandstofdruk', wie:'garage', stappen:['Stekker van de raildruksensor controleren','Raildruk in Live vergelijken met de gewenste waarde','Brandstofdruk laten meten, daarna sensor of pomp']},
  P021:{ kost:[50,800], wie:'garage', stappen:['Stop met rijden en laat de motor afkoelen — doorrijden kan de motor beschadigen','Koelvloeistofpeil controleren bij koude motor','Koelventilator en waterpomp laten controleren','Koppakking laten testen bij wit uitlaatgas of borrelend koelwater']},
  P0299:{ onderdeel:'turbo', wie:'garage', stappen:['Turbo- en intercoolerslangen controleren op scheuren of losse klemmen','Laaddruk in Live vergelijken met de gewenste waarde','Wastegate of VGT-verstelling laten controleren','Turbo laten beoordelen']},
  P226:{ onderdeel:'turbo', wie:'garage', stappen:['Turbo- en intercoolerslangen controleren op scheuren of losse klemmen','Vacuümslangen naar de turbo-actuator controleren','Laaddruk laten meten']},
  P030:{ onderdeel:'ontsteking', wie:'beide', stappen:['Kijk welke cilinder misfire geeft (P0301 = cilinder 1, P0300 = wisselend)','Bougie van die cilinder controleren en vervangen','Bobine verwisselen met een andere cilinder: verhuist de storing mee, dan is de bobine kapot','Injector en compressie laten controleren als de storing blijft']},
  P034:{ onderdeel:'krukas_nok', wie:'beide', stappen:['Stekker en bedrading van de nokkenassensor nakijken','Sensor reinigen (metaalgruis)','Nokkenassensor vervangen']},
  P040:{ onderdeel:'egr', wie:'garage', stappen:['EGR-klep en leidingen laten controleren op vervuiling','EGR-klep laten reinigen','EGR-klep vervangen als hij vastzit']},
  P0411:{ onderdeel:'secundairelucht', wie:'garage', stappen:['Zekering en relais van de secundaire luchtpomp controleren','Slangen en terugslagklep nakijken','Luchtpomp laten testen']},
  P042:{ onderdeel:'kat', wie:'garage', stappen:['Eerst andere storingen oplossen (misfire of mengsel beschadigt de katalysator)','Uitlaat controleren op lekkage vóór de achterste lambdasensor','Achterste lambdasensor laten testen — vaak de goedkopere oorzaak','Katalysator laten beoordelen']},
  P043:{ onderdeel:'kat', wie:'garage', stappen:['Eerst andere storingen oplossen (misfire of mengsel beschadigt de katalysator)','Uitlaat controleren op lekkage vóór de achterste lambdasensor','Achterste lambdasensor laten testen — vaak de goedkopere oorzaak','Katalysator laten beoordelen']},
  P044:{ onderdeel:'evap', wie:'beide', stappen:['Tankdop controleren: goed dichtdraaien tot hij klikt, rubber niet gescheurd','Storing wissen en een paar ritten afwachten','Slangen van het koolstoffilter nakijken','Purgeklep of rookproef bij de garage']},
  P045:{ onderdeel:'evap', wie:'beide', stappen:['Tankdop controleren: goed dichtdraaien tot hij klikt, rubber niet gescheurd','Storing wissen en een paar ritten afwachten','Slangen van het koolstoffilter nakijken','Purgeklep of rookproef bij de garage']},
  P050:{ kost:[50,300], wie:'beide', stappen:['Gasklephuis reinigen','Inlaat controleren op vacuümlek','Snelheidssensor en bedrading laten controleren']},
  P056:{ onderdeel:'accu', wie:'beide', stappen:['Accupolen controleren op corrosie en vast zitten','Accuspanning meten: motor uit ≥12,4 V, motor aan 13,5–14,7 V','Accu laten testen (belastingtest)','Dynamo laten testen als de spanning bij draaiende motor afwijkt']},
  P0597:{ onderdeel:'thermostaat', wie:'garage', stappen:['Stekker van de elektronische thermostaat controleren','Thermostaat vervangen']},
  P07:{ onderdeel:'automaat', wie:'garage', stappen:['Versnellingsbakolie controleren (peil, kleur, geur)','Stekkers op de versnellingsbak nakijken','Bak laten uitlezen met merkspecifieke software']},
  P0A:{ kost:null, wie:'garage', stappen:['Laat de auto uitlezen door een dealer of hybride-specialist','Hoogspanningssysteem nooit zelf openen']},
  P200:{ onderdeel:'swirl', wie:'garage', stappen:['Stekker en vacuümslang van de inlaatklepverstelling nakijken','Werking van de actuator laten testen','Inlaatspruitstuk laten controleren op vastgelopen kleppen']},
  P201:{ onderdeel:'swirl', wie:'garage', stappen:['Stekker en vacuümslang van de inlaatklepverstelling nakijken','Werking van de actuator laten testen','Inlaatspruitstuk laten controleren op vastgelopen kleppen']},
  P218:{ onderdeel:'vacuumlek', wie:'beide', stappen:['Vacuümslangen en inlaat controleren op lekkage','Luchtmassameter reinigen','Brandstofdruk en injectoren laten controleren']},
  P24:{ onderdeel:'roetfilter', wie:'garage', stappen:['Een rit van 20 min boven 2500 tpm op de snelweg (regeneratie)','Differentiaaldruksensor en slangen laten controleren','Roetfilter laten reinigen of vervangen']},
  B1318:{ onderdeel:'accu', wie:'beide', stappen:['Accu laden of laten testen','Accupolen en massakabel controleren','Lekstroom laten meten als de accu steeds leegloopt']},
  C1:{ kost:[80,300], wie:'beide', stappen:['Wielsnelheidssensor en bedrading bij dat wiel controleren op schade','Sensor en tandring reinigen','Sensor vervangen']},
  U0:{ onderdeel:'communicatie', wie:'garage', stappen:['Accuspanning controleren — lage spanning geeft vaak communicatiecodes','Stekkers en massapunten van de genoemde module laten nakijken','Module en CAN-bus laten doormeten']}
};
window.dtcPlan = function (code) {
  var c = String(code || '').toUpperCase().trim();
  if (!/^[PBCU][0-9A-F]{4}$/.test(c)) return null;
  for (var n = 5; n >= 1; n--) {
    var p = window.DTC_PLAN[c.slice(0, n)];
    if (p) {
      // Het bedrag komt uit PLKosten (één bron); zonder die module of zonder
      // onderdeel geldt de eigen kost van de familie, en anders null.
      var kost = null;
      if (window.PLKosten && typeof PLKosten.kostCode === 'function') kost = PLKosten.kostCode(c);
      else if (p.kost) kost = p.kost.slice();
      return { familie: c.slice(0, n), onderdeel: p.onderdeel || null, kost: kost, wie: p.wie, stappen: p.stappen.slice() };
    }
  }
  return null;
};

// Een foutmelding als tekst, klaar om in innerHTML te zetten (24-12-2026). De
// melding komt van buiten (AI-dienst, proxy, netwerk) en kan opmaak bevatten.
function foutTekst(e){
  const t = (e && e.message) || e || 'onbekende fout';
  return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
