// ══════════════════════════════════════════════════════════════════
// pidlane-visprofiel.js — vijf weergaven in Slim visueel (02-10-2026)
// ──────────────────────────────────────────────────────────────────
// Uit het gebruik: "5 weergave-mogelijkheden, de basis blijft gelijk, alleen
// de specifieke profielen — temperatuur, emissie, verbruik, motor — krijgen
// een eigen visuele weergave. Via een knop 'volgende weergave' snel
// schakelen." Dat is dit bestand.
//
//   basis        de vaste meter uit pidlane-visueel.js — ongewijzigd
//   temperatuur  GLAS     vijf thermometerbuizen achter mat glas
//   emissie      LICHT    een lichte kaart: lambda op een schaal rond 1,00 en
//                         de brandstoftrims als balk vanuit het midden
//   verbruik     DIGITAAL een LCD-paneel met grote cijfers en segmentbalken
//   motor        NEON     ringen om elkaar heen: toeren, belasting, gasklep
//   hyperlane    HYPER    de blikvanger: neon-tunnel, toeren en snelheid in
//                         perspectief, kleur volgt het rijgedrag (27-10-2026;
//                         de tekening zelf staat in pidlane-hyperlane.js)
//   rontgen, analoog, vermogen, landschap, rust   BEELD  tekent pidlane-visbeeld.js (30-12-2026)
//   klassiek     KLASSIEK een oude auto met weinig sensoren: snelheid,
//                         versnelling en toeren bovenin, de temperaturen die
//                         hij geeft, en het werkgebied last × toeren met de
//                         trim per gebied (22-11-2026; PLWerkgebied rekent)
//
// NIET ALLES STAAT IN HET RONDJE (30-12-2026): RONDE hieronder is wat je bij
// het vegen tegenkomt. Temperatuur, Emissie, Verbruik, Motor en Telemetrie
// staan er niet meer in; hun tekening en tests blijven.
//
// HET KADER BLIJFT. Lampjes bovenaan, meldingen en snelkoppelingen onderaan,
// de trekstrook: dat tekent pidlane-visueel.js zoals altijd. Alleen het vak
// van de meter wisselt. Een profiel is daarmee een tekening en geen tweede
// scherm: wat er loopt en wat er gevonden is staat op dezelfde plek.
//
// WAT HIER STAAT EN WAT NIET. Dit bestand kent de profielen (PROFIELEN), kiest
// per plek de eerste bruikbare PID uit een keten (indeling(), puur: de
// bruikbaarheid komt van buiten), tekent de HTML (html()) en zet één waarde
// op zijn plek (bij()). Welke PIDs aangezet worden, het remmen van de rest,
// "dit antwoord is oud" en het opnieuw opbouwen blijven in pidlane-visueel.js:
// die regels zijn daar al getoetst, en een tweede kopie loopt uit de pas.
//
// Eén waarde mag de tekening niet verstoren: elke vulling is begrensd op
// 0–100 (deel()), een ontbrekende PID is "—" met een lege balk, en de vaste
// maten staan in de CSS (.vpf-…), niet in de meetwaarden.
//
// De keuze wordt onthouden in localStorage (pl_vis_profiel), per toestel.
// test-visprofiel.js toetst indeling(), deel(), tekst() en de volgorde.
// ══════════════════════════════════════════════════════════════════
(function(){
'use strict';

const SLEUTEL = 'pl_vis_profiel';

/* Soorten plekken:
     thermo   staande buis, vult van onder (glas)
     balk     liggende balk vanaf links
     midden   liggende balk vanuit het midden, voor iets dat om nul draait
     lambda   een schaal rond 1,00 met een wijzertje
     segment  een rij van SEG blokjes (digitaal)
     ring     een cirkel om het midden (neon)
     getal    alleen het getal
   lo/hi = het bereik van de vulling; dec = decimalen in de tekst.

   DIESEL (#393, 06-10-2026). Een diesel loopt arm en heeft geen ontsteking:
   lambda rond 1,00, de brandstoftrims, de O₂-sprong na de kat, de
   ontstekingshoek en verbruik uit de luchtmassa zeggen daar niets. Een plek
   met `diesel:{…}` krijgt op een diesel die velden in de plaats (ook rol en
   soort: het is dan een andere plek); `diesel:false` laat hem weg. Welke
   motor het is, komt van buiten (indeling(id, mag, motor)), net als mag. */
const SEG = 20;
const PROFIELEN = [
  { id:'basis', naam:'Basis', stijl:'basis', ondertitel:'De vaste meter' },
  { id:'temp', naam:'Temperatuur', stijl:'glas', ondertitel:'Glas',
    plekken:[
      { rol:'koel',   naam:'Koelwater',   kort:'Koel',    keten:['0105','0167'], eenheid:'°', soort:'thermo', lo:40, hi:130, dec:0 },
      { rol:'olie',   naam:'Motorolie',   kort:'Olie',    keten:['015C'],        eenheid:'°', soort:'thermo', lo:40, hi:150, dec:0, zoek:/olie|oil/i },
      { rol:'inlaat', naam:'Inlaatlucht', kort:'Inlaat',  keten:['010F','0168'],        eenheid:'°', soort:'thermo', lo:-20, hi:80, dec:0,
        // Hybride (07-11-2026): de aandrijfaccu en de inverter zijn de
        // temperaturen die ertoe doen, en standaard-OBD heeft ze niet. De
        // fabriekscodes van OBDb (Toyota, Kia) wel: de naam zoekt ze op.
        // Geen treffer? Dan de inlaatlucht, zoals op elke auto.
        elektrisch:{ rol:'hvtemp', naam:'Aandrijfaccu', kort:'HV-accu', keten:['010F','0168'], lo:-20, hi:70,
          // Echte OBDb-namen: Kia "HV battery temperature, maximum", Toyota
          // "Battery temperature TB1" / "Battery temperature 01", Corolla
          // "Generator inverter temperature". Níét de 12V-accusensor (Kia
          // "Battery temperature, battery sensor").
          zoekEerst:true,
          zoek:/^(?!.*(12 ?v|\baux|battery sensor|hulpaccu)).*((hv|hybrid|hybride|traction|tractie|high voltage|aandrijf)\b.*(batt|accu).*temp|battery temperature (tb\d|\d\d)|inverter.*temp)/i } },
      { rol:'buiten', naam:'Buiten',      kort:'Buiten',  keten:['0146'],        eenheid:'°', soort:'thermo', lo:-20, hi:45, dec:0, zoek:/buiten|omgeving|ambient|outside/i },
      { rol:'kat',    naam:'Katalysator', kort:'Kat',     keten:['013C','013E','017C'], eenheid:'°', soort:'thermo', lo:100, hi:950, dec:0,
        diesel:{ rol:'uitlaat', naam:'Uitlaatgas', kort:'Uitlaat', keten:['0178','017C','013C'], hi:700 } }
    ],
    // Geen lege balk (28-10-2026): heeft de auto een sensor niet, dan eerst
    // een andere temperatuur, en pas dan iets waar de warmte uit volgt.
    reserve:[
      // Geen 0167 of 0168: dat is hetzelfde koelwater en dezelfde inlaatlucht
      // nog een keer ("dubbele temp meters", 28-10-2026, uit de CX-5).
      { pid:'0184', naam:'Spruitstuk',     kort:'Spruitst.', eenheid:'°',   lo:-20, hi:120, dec:0 },
      { pid:'0177', naam:'Tussenkoeler',   kort:'Tussenk.',  eenheid:'°',   lo:-20, hi:120, dec:0 },
      { pid:'0175', naam:'Turbo inlaat',   kort:'Turbo',     eenheid:'°',   lo:-20, hi:80,  dec:0 },
      { pid:'013E', naam:'Katalysator na', kort:'Kat na',    eenheid:'°',   lo:100, hi:950, dec:0 },
      { pid:'0178', naam:'Uitlaatgas',     kort:'Uitlaat',   eenheid:'°',   lo:100, hi:700, dec:0 },
      { pid:'0179', naam:'Uitlaatgas 2',   kort:'Uitlaat 2', eenheid:'°',   lo:100, hi:700, dec:0 },
      { pid:'0104', naam:'Motorbelasting', kort:'Last',      eenheid:'%',   lo:0,   hi:100, dec:0 },
      { pid:'0110', naam:'Luchtmassa',     kort:'Lucht',     eenheid:'g/s', lo:0,   hi:150, dec:0 }
    ] },
  { id:'emissie', naam:'Emissie', stijl:'licht', ondertitel:'Licht',
    plekken:[
      { rol:'lambda', naam:'Lambda',             keten:['0124','0134','0144'], eenheid:'λ', soort:'lambda', lo:0.8, hi:1.2, dec:2,
        diesel:{ rol:'dpf', naam:'Roetfilter drukverschil', keten:['017A','017B'], eenheid:'kPa', soort:'balk', lo:0, hi:30, dec:1 } },
      { rol:'kort',   naam:'Brandstoftrim kort', keten:['0106'], eenheid:'%', soort:'midden', lo:-25, hi:25, dec:1,
        diesel:{ rol:'dpftemp', naam:'Roetfilter temperatuur', keten:['017C','0178','013C'], eenheid:'°C', soort:'balk', lo:100, hi:700, dec:0 } },
      { rol:'lang',   naam:'Brandstoftrim lang', keten:['0107'], eenheid:'%', soort:'midden', lo:-25, hi:25, dec:1,
        diesel:{ rol:'regen', naam:'Regeneratie', keten:['018B'], eenheid:'%', soort:'balk', lo:0, hi:100, dec:0 } },
      { rol:'kat',    naam:'Katalysator',        keten:['013C','013E','017C'], eenheid:'°C', soort:'balk', lo:100, hi:950, dec:0,
        diesel:{ rol:'nox', naam:'NOx', keten:['0183'], eenheid:'ppm', lo:0, hi:1500 } },
      { rol:'o2',     naam:'O₂ na de kat',       keten:['0115'], eenheid:'V', soort:'balk', lo:0, hi:1, dec:2,
        diesel:{ rol:'adblue', naam:'AdBlue', keten:['0185'], eenheid:'%', lo:0, hi:100, dec:0 } },
      { rol:'egr',    naam:'EGR',                keten:['012C'], eenheid:'%', soort:'balk', lo:0, hi:100, dec:0 }
    ],
    // Geen lege balk, net als Temperatuur (28-10-2026): eerst wat bij de uitlaat hoort.
    reserve:[
      { pid:'013E', naam:'Katalysator na', kort:'Kat na',   eenheid:'°C', lo:100, hi:950, dec:0 },
      { pid:'0178', naam:'Uitlaatgas',     kort:'Uitlaat',  eenheid:'°C', lo:100, hi:700, dec:0 },
      { pid:'0114', naam:'O₂ voor de kat', kort:'O₂ voor',  eenheid:'V',  lo:0,   hi:1,   dec:2 },
      { pid:'012E', naam:'Verdamping',     kort:'Verdamp.', eenheid:'%',  lo:0,   hi:100, dec:0 },
      { pid:'0104', naam:'Motorbelasting', kort:'Last',     eenheid:'%',  lo:0,   hi:100, dec:0 }
    ] },
  { id:'verbruik', naam:'Verbruik', stijl:'digitaal', ondertitel:'Digitaal',
    plekken:[
      { rol:'nu',     naam:'Verbruik nu', keten:['CA03','015E','CA02'], eenheid:'', soort:'segment', lo:0, hi:20, dec:1, groot:true,
        // Hybride (07-11-2026): op de accu stond hier 0,0 — waar, maar het
        // leest als een kapotte meting. EV zegt wat er gebeurt.
        elektrisch:{ evTekst:'EV' } },
      { rol:'snel',   naam:'Snelheid',    keten:['010D'], eenheid:'km/u', soort:'getal', lo:0, hi:200, dec:0 },
      { rol:'pedaal', naam:'Gaspedaal',   keten:['0149','015A','014A','0111'], eenheid:'%', soort:'segment', lo:0, hi:100, dec:0 },
      { rol:'maf',    naam:'Luchtmassa',  keten:['0110'], eenheid:'g/s', soort:'segment', lo:0, hi:150, dec:1,
        diesel:{ rol:'laad', naam:'Laaddruk', keten:['0170','0187','010B'], eenheid:'kPa', lo:0, hi:300, dec:0 } },
      { rol:'tank',   naam:'Tank',        keten:['012F'], eenheid:'%', soort:'segment', lo:0, hi:100, dec:0 }
    ] },
  { id:'motor', naam:'Motor', stijl:'neon', ondertitel:'Neon',
    plekken:[
      { rol:'toeren',   naam:'Toerental',   keten:['010C'], eenheid:'rpm', soort:'ring', lo:0, hi:8000, dec:0, groot:true,
        diesel:{ hi:6000 } },
      { rol:'last',     naam:'Belasting',   keten:['0104','0143'], eenheid:'%', soort:'ring', lo:0, hi:100, dec:0 },
      // Een diesel regelt met het pedaal, niet met de gasklep: die staat
      // vrijwel altijd open. De rol blijft 'gasklep' (de ring en zijn kleur).
      { rol:'gasklep',  naam:'Gasklep',     keten:['0111','0149'], eenheid:'%', soort:'ring', lo:0, hi:100, dec:0,
        diesel:{ naam:'Gaspedaal', keten:['0149','015A','014A','0111'] } },
      { rol:'map',      naam:'Inlaatdruk',  keten:['010B'], eenheid:'kPa', soort:'getal', lo:0, hi:255, dec:0,
        diesel:{ naam:'Laaddruk', keten:['0170','0187','010B'], hi:300 } },
      { rol:'timing',   naam:'Ontsteking',  keten:['010E','015D'], eenheid:'°', soort:'getal', lo:-40, hi:60, dec:0,
        diesel:{ naam:'Injectie', keten:['015D'] } },
      { rol:'maf',      naam:'Luchtmassa',  keten:['0110'], eenheid:'g/s', soort:'getal', lo:0, hi:655, dec:1 }
    ],
    // HYBRIDE EN EV (07-10-2026, #435). Op een hybride zegt het toerental de
    // helft van de tijd 0, en gasklep en luchtmassa zijn van een motor die
    // vaak stilstaat. Wat er wél telt is wat een hybride-dashboard ook toont:
    // hoeveel vermogen je vraagt, of hij terugwint, hoe vol de accu is, en of
    // de motor meedoet. Een eigen lijst en geen per-plek-vervanging zoals bij
    // de diesel: het zijn andere grootheden, niet dezelfde onder een andere
    // naam. De energiering heeft geen eigen PID-waarde: pidlane-visueel.js
    // rekent hem uit (vraag uit het pedaal, laden uit de vertraging, net als
    // de vermogensnaald van #432) en zet hem via energie() hieronder.
    hybride:{ naam:'Energie', ondertitel:'Neon', plekken:[
      { rol:'energie', naam:'Vermogen',     keten:['015A','0149','014A'], eenheid:'', soort:'energie', lo:0, hi:100, dec:0 },
      { rol:'hvaccu',  naam:'Aandrijfaccu', keten:['015B'], eenheid:'%', soort:'ring', lo:0, hi:100, dec:0 },
      { rol:'motor',   naam:'Motor',        keten:['010C'], eenheid:'rpm', soort:'ring', lo:0, hi:6000, dec:0 },
      { rol:'snel',    naam:'Snelheid',     keten:['010D'], eenheid:'km/h', soort:'kern', lo:0, hi:250, dec:0 },
      // De drie tegels (#437) zijn afgeleid, geen ruwe PID: pidlane-visueel.js
      // rekent ze uit en zet ze via energie(). De keten zegt alleen welke
      // sensoren er aan moeten. 12V staat al in het accu-lampje rechtsboven.
      { rol:'aandeel', naam:'Aandrijving',  keten:['010D'], eenheid:'% EV', soort:'afgeleid', dec:0 },
      { rol:'versn',   naam:'Versnelling',  keten:['010D'], eenheid:'km/h/s', soort:'afgeleid', dec:1 },
      { rol:'bereik',  naam:'Bereik',       keten:['CA09','015B','012F'], eenheid:'km', soort:'afgeleid', dec:0 }
    ] } },
  // Telemetrie (05-10-2026): de telefoonsensoren van pidlane-telemetrie.js.
  // Tot 06-10-2026 drie losse schermen (Horizon, Offroad, G-kracht); nu één,
  // uit het gebruik: helling en G-kracht horen bij hetzelfde moment, en
  // wisselen achter het stuur kost een tik te veel. De horizon draagt de
  // rollen hz-*: dezelfde PIDs als de autootjes, maar een eigen tekening, dus
  // eigen element-id's. De getallen staan bij de autootjes en de G-cirkel.
  { id:'telemetrie', naam:'Telemetrie', stijl:'telemetrie', ondertitel:'Helling en G-kracht',
    plekken:[
      { rol:'hz-helling',   naam:'Helling',   keten:['TL01'], eenheid:'°', soort:'schuif', lo:-30, hi:30, dec:1 },
      { rol:'hz-kanteling', naam:'Kanteling', keten:['TL02'], eenheid:'°', soort:'draai',  lo:-45, hi:45, dec:1 },
      { rol:'helling',   naam:'Helling',   keten:['TL01'], eenheid:'°', soort:'kantel', lo:-45, hi:45, dec:0, teken:-1 },
      { rol:'kanteling', naam:'Kanteling', keten:['TL02'], eenheid:'°', soort:'kantel', lo:-45, hi:45, dec:0, teken:1 },
      // Kort (15-10-2026): "Lengte-G" brak in het vakje af na het streepje.
      // De eenheid g staat er al onder.
      { rol:'lengte', naam:'Lengte', keten:['TL03'], eenheid:'g', soort:'gy', lo:-1.2, hi:1.2, dec:2 },
      { rol:'dwars',  naam:'Zij',    keten:['TL04'], eenheid:'g', soort:'gx', lo:-1.2, hi:1.2, dec:2 }
    ] },
  // Hyperlane (27-10-2026): de blikvanger voor liggend en volledig scherm.
  // Soort 'hyper' tekent niet hier: bij() geeft de waarde aan PLHyperlane,
  // die afvlakt en op 60 fps tekent. Een diesel krijgt de toerenschaal van
  // de basismeter (#393).
  { id:'hyperlane', naam:'Hyperlane', stijl:'hyper', ondertitel:'Neon-tunnel',
    plekken:[
      { rol:'toeren', naam:'Toerental', keten:['010C'], eenheid:'rpm', soort:'hyper', lo:0, hi:8000, dec:0, diesel:{ hi:6000 },
        // Hybride (07-11-2026): de grote ring is de vermogensvraag (CA18):
        // rechts van nul wat je vraagt, links terugwinnen — net als de
        // energiering van Slim visueel. Toerental staat de helft van de tijd
        // op 0 en zegt dan niets. `eigenRing`: een getal met een eigen schaal,
        // niet het toerental voor kleur, begrenzer of power-up.
        elektrisch:{ naam:'Vermogen', kort:'Vermogen', keten:['CA18','010C'], eenheid:'%', lo:-50, hi:100, dec:0, eigenRing:true } },
      { rol:'snel',   naam:'Snelheid',  keten:['010D'], eenheid:'km/h', soort:'hyper', lo:0, hi:240, dec:0 },
      { rol:'koel',   naam:'Koelwater', kort:'Koelw', keten:['0105','0167'], eenheid:'°C', soort:'hyper', lo:40, hi:130, dec:0 },
      { rol:'gas',    naam:'Gaspedaal', kort:'Gas', keten:['0149','015A','014A','0111'], eenheid:'%', soort:'hyper', lo:0, hi:100, dec:0 },
      // Vierde ronde: power-up bij het starten, en de tanklichtbalk onderin.
      { rol:'accu',     naam:'Accu', kort:'Accu', keten:['0142'], eenheid:'V', soort:'hyper', lo:9, hi:16, dec:1 },
      { rol:'tank',     naam:'Tank',     keten:['012F'], eenheid:'%', soort:'hyper', lo:0, hi:100, dec:0 },
      { rol:'bereik',   naam:'Bereik',   keten:['CA09'], eenheid:'km', soort:'hyper', lo:0, hi:2000, dec:0 },
      { rol:'verbruik', naam:'Verbruik', keten:['CA03'], eenheid:'L/100', soort:'hyper', lo:0, hi:30, dec:1 },
      // De standen (01-11-2026, zie STROOK): deze drie staan alleen in de
      // standen die ze noemen. Koelwater, gas en accu staan er altijd, ook
      // als de strook ze niet toont: alarm, 0–100 en power-up lezen ze.
      { rol:'last',   naam:'Belasting',   kort:'Last',   keten:['0104','0143'], eenheid:'%', soort:'hyper', lo:0, hi:100, dec:0, stand:['eco','sport'] },
      { rol:'olie',   naam:'Motorolie',   kort:'Olie',   keten:['015C'], eenheid:'°C', soort:'hyper', lo:40, hi:150, dec:0, zoek:/olie|oil/i, stand:['sport','cruise'] },
      { rol:'inlaat', naam:'Inlaatlucht', kort:'Inlaat', keten:['010F','0168'], eenheid:'°C', soort:'hyper', lo:-20, hi:80, dec:0, stand:['sport'],
        diesel:{ rol:'laad', naam:'Laaddruk', kort:'Laad', keten:['0170','0187','010B'], eenheid:'kPa', lo:0, hi:300 } },
      // De cockpit (02-11-2026): alleen op een tablet liggend (cockpit:true,
      // zie plekkenVan). Daar staan ook de plekken van alle standen aan: de
      // temperatuurbalken tonen olie en inlaat, de ring de belasting.
      { rol:'kat',    naam:'Katalysator', kort:'Kat', keten:['013C','013E','013D','013F'], eenheid:'°C', soort:'hyper', lo:0, hi:1000, dec:0, cockpit:true },
      { rol:'atf',    naam:'Bakolie (ATF)', kort:'ATF', keten:[], eenheid:'°C', soort:'hyper', lo:0, hi:150, dec:0, cockpit:true,
        zoek:/\batf\b|transmissie|versnellingsbak|gearbox|transmission|\bcvt\b/i },
      // Het rempedaal staat niet in standaard-OBD: een eigen PID met die naam,
      // of met de hand gekozen (tik op de rembalk). Zonder: geschat uit de vertraging.
      { rol:'rem',    naam:'Rempedaal', kort:'Rem', keten:[], eenheid:'%', soort:'hyper', lo:0, hi:100, dec:0, cockpit:true, zoek:/\brem(?!ain)|brake/i },
      { rol:'boost',  naam:'Inlaatdruk (MAP)', kort:'MAP', keten:['010B'], eenheid:'kPa', soort:'hyper', lo:0, hi:255, dec:0, cockpit:true },
      { rol:'gx',        naam:'Zij-G',     keten:['TL04'], eenheid:'g', soort:'hyper', lo:-1.5, hi:1.5, dec:2, cockpit:true },
      { rol:'gy',        naam:'Lengte-G',  keten:['TL03'], eenheid:'g', soort:'hyper', lo:-1.5, hi:1.5, dec:2, cockpit:true },
      { rol:'helling',   naam:'Helling',   keten:['TL01'], eenheid:'°', soort:'hyper', lo:-45, hi:45, dec:0, cockpit:true },
      { rol:'kanteling', naam:'Kanteling', keten:['TL02'], eenheid:'°', soort:'hyper', lo:-45, hi:45, dec:0, cockpit:true }
    ] },
  // Vermogen, Ritlandschap en Rust (30-12-2026): soort 'beeld' tekent hier niet,
  // bij() geeft de waarde aan PLVisBeeld (pidlane-visbeeld.js).
  { id:'analoog', naam:'Analoog', stijl:'beeld', ondertitel:'Sportmeter met naald',
    plekken:[
      { rol:'toeren',   naam:'Toerental',   keten:['010C'], eenheid:'tpm', soort:'beeld', lo:0, hi:8000, dec:0, diesel:{ hi:6000 } },
      { rol:'snel',     naam:'Snelheid',    keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'koel',     naam:'Koelwater',   keten:['0105','0167'], eenheid:'°', soort:'beeld', lo:-40, hi:130, dec:0 },
      { rol:'tank',     naam:'Tank',        keten:['012F'], eenheid:'%', soort:'beeld', lo:0, hi:100, dec:0 },
      { rol:'olie',     naam:'Motorolie',   keten:['015C'], eenheid:'°', soort:'beeld', lo:-40, hi:160, dec:0 },
      { rol:'inlaat',   naam:'Inlaatlucht', keten:['010F','0168'], eenheid:'°', soort:'beeld', lo:-40, hi:100, dec:0 },
      { rol:'verbruik', naam:'Verbruik nu', keten:['CA03'], eenheid:'l/100 km', soort:'beeld', lo:0, hi:50, dec:1 }
    ],
    // Hybride en EV: de naald is wat je vraagt, het toerental staat daar te vaak op 0.
    hybride:{ naam:'Analoog', ondertitel:'Sportmeter met naald', plekken:[
      { rol:'energie',  naam:'Vraag',        keten:['015A','0149','014A'], eenheid:'%', soort:'energie', lo:0, hi:100, dec:0 },
      { rol:'snel',     naam:'Snelheid',     keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'koel',     naam:'Koelwater',    keten:['0105','0167'], eenheid:'°', soort:'beeld', lo:-40, hi:130, dec:0 },
      { rol:'tank',     naam:'Tank',         keten:['012F'], eenheid:'%', soort:'beeld', lo:0, hi:100, dec:0 },
      { rol:'hvaccu',   naam:'Aandrijfaccu', keten:['015B'], eenheid:'%', soort:'beeld', lo:0, hi:100, dec:0 },
      { rol:'inlaat',   naam:'Inlaatlucht',  keten:['010F','0168'], eenheid:'°', soort:'beeld', lo:-40, hi:100, dec:0 },
      { rol:'verbruik', naam:'Verbruik nu',  keten:['CA03'], eenheid:'l/100 km', soort:'beeld', lo:0, hi:50, dec:1 }
    ] } },
  // Röntgen (30-12-2026): de motor zelf in 3D. PLRontgen tekent hem, PLVisBeeld de getallen.
  { id:'rontgen', naam:'Röntgen', stijl:'beeld', ondertitel:'Je motor van binnen',
    plekken:[
      { rol:'toeren',   naam:'Toerental',   keten:['010C'], eenheid:'tpm', soort:'beeld', lo:0, hi:8000, dec:0, diesel:{ hi:6000 } },
      { rol:'snel',     naam:'Snelheid',    keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'last',     naam:'Belasting',   keten:['0104','0143'], eenheid:'%', soort:'beeld', lo:0, hi:100, dec:0 },
      { rol:'koel',     naam:'Koelwater',   keten:['0105','0167'], eenheid:'°', soort:'beeld', lo:-40, hi:130, dec:0 },
      { rol:'olie',     naam:'Motorolie',   keten:['015C'], eenheid:'°', soort:'beeld', lo:-40, hi:160, dec:0 },
      { rol:'inlaat',   naam:'Inlaatlucht', keten:['010F','0168'], eenheid:'°', soort:'beeld', lo:-40, hi:100, dec:0 },
      { rol:'verbruik', naam:'Verbruik nu', keten:['CA03'], eenheid:'l/100 km', soort:'beeld', lo:0, hi:50, dec:1 },
      // ruw: de tekening rekent hier in de eenheid van de sensor (kPa, V, λ).
      { rol:'map',      naam:'Inlaatdruk',  keten:['010B'], eenheid:'kPa', soort:'beeld', lo:0, hi:255, dec:0, ruw:true, diesel:{ keten:['0170','0187','010B'], hi:300 } },
      { rol:'fuel',     naam:'Brandstofdruk', keten:['0123','0122','0159','010A'], eenheid:'kPa', soort:'beeld', lo:0, hi:30000, dec:0, ruw:true, diesel:{ hi:200000 } },
      { rol:'o2v',      naam:'O₂ voor de kat', keten:['0114'], eenheid:'V', soort:'beeld', lo:0, hi:1, dec:2, ruw:true },
      { rol:'lamv',     naam:'Lambda voor de kat', keten:['0124','0134'], eenheid:'λ', soort:'beeld', lo:0.8, hi:1.2, dec:2, ruw:true },
      { rol:'kat',      naam:'Katalysator', keten:['013C','013E'], eenheid:'°C', soort:'beeld', lo:100, hi:950, dec:0, ruw:true },
      { rol:'gas',      naam:'Uitlaatgas',  keten:['0178'], eenheid:'°C', soort:'beeld', lo:100, hi:950, dec:0, ruw:true },
      { rol:'o2n',      naam:'O₂ na de kat', keten:['0115'], eenheid:'V', soort:'beeld', lo:0, hi:1, dec:2, ruw:true }
    ] },
  { id:'vermogen', naam:'Vermogen', stijl:'beeld', ondertitel:'Wat je nu vraagt',
    plekken:[
      { rol:'energie',  naam:'Vraag',       keten:['0149','015A','014A','0111'], eenheid:'%', soort:'energie', lo:0, hi:100, dec:0 },
      { rol:'snel',     naam:'Snelheid',    keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'kw',       naam:'Vermogen',    keten:['CA06'], eenheid:'kW', soort:'beeld', lo:0, hi:600, dec:0 },
      { rol:'verbruik', naam:'Verbruik nu', keten:['CA03'], eenheid:'l/100 km', soort:'beeld', lo:0, hi:50, dec:1 },
      { rol:'koel',     naam:'Koelwater',   keten:['0105','0167'], eenheid:'°', soort:'beeld', lo:-40, hi:130, dec:0 },
      { rol:'bereik',   naam:'Bereik',      keten:['CA09'], eenheid:'km', soort:'beeld', lo:0, hi:3000, dec:0 }
    ],
    // Hybride en EV: hier opent Visueel (#435). Dezelfde bronnen als de
    // energieringen van Motor, die hij vervangt.
    hybride:{ naam:'Vermogen', ondertitel:'Vragen en terugwinnen', plekken:[
      { rol:'energie', naam:'Vraag',        keten:['015A','0149','014A'], eenheid:'%', soort:'energie', lo:0, hi:100, dec:0 },
      { rol:'snel',    naam:'Snelheid',     keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'hvaccu',  naam:'Aandrijfaccu', keten:['015B'], eenheid:'%', soort:'beeld', lo:0, hi:100, dec:0 },
      { rol:'toeren',  naam:'Motor',        keten:['010C'], eenheid:'tpm', soort:'beeld', lo:0, hi:6000, dec:0 },
      { rol:'bereik',  naam:'Bereik',       keten:['CA09','012F'], eenheid:'km', soort:'afgeleid', dec:0 }
    ] } },
  { id:'landschap', naam:'Ritlandschap', stijl:'beeld', ondertitel:'De weg en wat hij kost',
    plekken:[
      { rol:'verbruik',  naam:'Verbruik nu', keten:['CA03'], eenheid:'l/100 km', soort:'beeld', lo:0, hi:50, dec:1 },
      { rol:'snel',      naam:'Snelheid',    keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'helling',   naam:'Helling',     keten:['TL01'], eenheid:'°', soort:'beeld', lo:-45, hi:45, dec:1 },
      { rol:'kanteling', naam:'Kanteling',   keten:['TL02'], eenheid:'°', soort:'beeld', lo:-45, hi:45, dec:1 },
      { rol:'lengte',    naam:'Lengte-G',    keten:['TL03'], eenheid:'g', soort:'beeld', lo:-1.2, hi:1.2, dec:2 },
      { rol:'dwars',     naam:'Zij-G',       keten:['TL04'], eenheid:'g', soort:'beeld', lo:-1.2, hi:1.2, dec:2 },
      { rol:'bereik',    naam:'Bereik',      keten:['CA09'], eenheid:'km', soort:'beeld', lo:0, hi:3000, dec:0 }
    ] },
  { id:'rust', naam:'Rust', stijl:'beeld', ondertitel:'Alleen je snelheid',
    plekken:[
      { rol:'snel',   naam:'Snelheid',  keten:['010D'], eenheid:'km/h', soort:'beeld', lo:0, hi:250, dec:0 },
      { rol:'toeren', naam:'Toerental', keten:['010C'], eenheid:'tpm', soort:'beeld', lo:0, hi:8000, dec:0, diesel:{ hi:6000 } },
      { rol:'koel',   naam:'Koelwater', keten:['0105','0167'], eenheid:'°', soort:'beeld', lo:-40, hi:130, dec:0 }
    ] },
  // Klassiek (22-11-2026): een oude auto met weinig sensoren. Uit het gebruik:
  // "auto met weinig pids, veel lege plekken". Boven een strook met snelheid,
  // versnelling en toeren; daaronder alleen de temperatuurbalken die de auto
  // geeft; onderin het werkgebied (last × toeren) met de trim per gebied en de
  // lambdasonde — wat zo'n auto wél meet, samen gelezen (PLWerkgebied).
  //   hud     alleen het getal          staand  staande balk, vult van onder
  //   voed    geen eigen tekening: gaat naar PLWerkgebied
  //   golf    het spoor van de sonde over de laatste 20 s
  // Een temperatuurbalk of sonde zonder sensor wordt niet getekend (`weg`),
  // en de trimkaart niet zonder trims: lege plekken waren precies de klacht.
  // De strook en het werkgebied staan er altijd, met "—".
  { id:'klassiek', naam:'Klassiek', stijl:'klassiek', ondertitel:'Weinig sensoren',
    plekken:[
      { rol:'snel',   naam:'Snelheid',    keten:['010D'], eenheid:'km/u', soort:'hud', lo:0, hi:240, dec:0 },
      { rol:'toeren', naam:'Toerental',   keten:['010C'], eenheid:'tpm', soort:'ring', lo:0, hi:8000, dec:0, diesel:{ hi:6000 } },
      { rol:'last',   naam:'Last',        keten:['0104','0143'], eenheid:'%', soort:'staand', lo:0, hi:100, dec:0 },
      { rol:'gas',    naam:'Gas',         keten:['0111','0149','015A','014A'], eenheid:'%', soort:'staand', lo:0, hi:100, dec:0,
        diesel:{ keten:['0149','015A','014A','0111'] } },
      { rol:'koel',   naam:'Koelwater',   keten:['0105','0167'], eenheid:'°C', soort:'balk', lo:-40, hi:130, zone:[80,105], dec:0, weg:true },
      { rol:'inlaat', naam:'Inlaatlucht', keten:['010F','0168'], eenheid:'°C', soort:'balk', lo:-20, hi:80, zone:[-10,50], dec:0, weg:true },
      { rol:'accu',   naam:'Accu',        keten:['0142'], eenheid:'V', soort:'balk', lo:10, hi:16, zone:[13.2,14.8], dec:1, weg:true },
      // Een diesel heeft geen trims en geen springende sonde (#393).
      { rol:'kort',   naam:'Trim kort',   keten:['0106'], eenheid:'%', soort:'voed', lo:-25, hi:25, dec:1, diesel:false },
      { rol:'lang',   naam:'Trim lang',   keten:['0107'], eenheid:'%', soort:'voed', lo:-25, hi:25, dec:1, diesel:false },
      { rol:'o2',     naam:'Lambdasonde voor de kat', keten:['0114'], eenheid:'V', soort:'golf', lo:0, hi:1, dec:2, diesel:false, weg:true }
    ] }
];
/* Het rondje van het vegen (30-12-2026), in deze volgorde. Een profiel dat hier
   niet staat is verborgen: niet te bereiken, wel nog te tekenen. */
const RONDE = ['basis','hyperlane','rontgen','analoog','vermogen','landschap','rust','klassiek'];
// De ringen van buiten naar binnen; de straal staat hier en niet in de CSS,
// want de tekening is een SVG met een vaste viewBox.
const RING_R = { toeren:86, last:68, gasklep:50, energie:86, hvaccu:68, motor:50 };
function elektrisch(motor){ return motor==='hybride' || motor==='ev'; }
/* ── De stand van Hyperlane ── (01-11-2026, uit het gebruik: "hij schakelt
   vanzelf van stil naar remmen naar eco … laat de klant kiezen in welke
   stand hij staat, zodat de PID's die in die stand belangrijk zijn in beeld
   staan".) De keuze zelf staat in PLHyperlane.stand(); hier staat wat er per
   stand in de strook onder het midden komt. Een plek met `stand:[…]` hoort
   alleen bij die standen: in een andere stand valt hij uit de indeling en
   wordt hij dus niet aangezet. '*' = alle standen (zie ketens()). */
const STANDEN = ['auto','eco','sport','cruise'];
const STAND_NAAM = { auto:'Auto', eco:'Eco', sport:'Sport', cruise:'Cruise' };
const STROOK = { auto:['koel','gas','accu'], eco:['gas','last','koel'], sport:['olie','inlaat','laad','last'], cruise:['koel','olie','accu'] };
function standNu(){
  try{ return (window.PLHyperlane && typeof PLHyperlane.stand==='function') ? PLHyperlane.stand() : 'auto'; }
  catch(e){ console.warn('PLVisProfiel: stand van Hyperlane onleesbaar — Auto', e); return 'auto'; }
}
function inStand(x, stand){ return !x.stand || stand==='*' || x.stand.indexOf(stand)>=0; }
/* De rollen in de strook voor deze stand, in volgorde; alleen wat het profiel
   voor deze motor heeft (een diesel heeft 'laad' en geen 'inlaat'). Puur. */
function strookRollen(p, stand){
  const r=STROOK[stand] || STROOK.auto;
  return r.filter(function(rol){ return !!plekVan(p, rol); });
}

function zoek(id){ for(let i=0;i<PROFIELEN.length;i++){ if(PROFIELEN[i].id===id) return PROFIELEN[i]; } return null; }
/* De plekken van een profiel voor deze motor. Puur. Een diesel krijgt de
   diesel-velden van een plek in de plaats, of de plek valt weg (false). */
/* De cockpit (02-11-2026): Hyperlane op een tablet liggend. Dan staan de
   plekken van álle standen aan en de cockpit-plekken erbij; op een telefoon
   vraagt geen van die plekken bustijd. */
function cockpitNu(){
  try{ return !!(window.PLHyperlane && typeof PLHyperlane.cockpitNu==='function' && PLHyperlane.cockpitNu()); }
  catch(e){ console.warn('PLVisProfiel: cockpit onbekend — telefoonindeling', e); return false; }
}
/* Is de verbrandingsmotor van deze hybride een diesel? (aandrijfProfiel,
   07-11-2026) Een diesel-hybride kreeg hier lambda en trims in plaats van
   roetfilter en AdBlue, omdat 'hybride' de diesel verstopte. */
function dieselHybride(motor){
  if(!elektrisch(motor) || typeof aandrijfProfielLive!=='function') return false;
  try{ return aandrijfProfielLive().verbranding==='diesel'; }
  catch(e){ console.warn('PLVisProfiel: verbranding onleesbaar — benzineplekken', e); return false; }
}
function plekkenVan(p, motor, stand){
  if(!p || !p.plekken) return null;
  if(elektrisch(motor) && p.hybride) return p.hybride.plekken;
  const st=stand || 'auto', ck=p.id==='hyperlane' && cockpitNu();
  let hier=p.plekken.filter(function(x){ return x.cockpit ? ck : (ck || inStand(x, st)); });
  if(motor==='diesel' || dieselHybride(motor))
    hier=hier.filter(function(x){ return x.diesel!==false; })
      .map(function(x){ return x.diesel ? Object.assign({}, x, x.diesel) : x; });
  // Een auto die elektrisch rijdt: per plek een eigen variant (07-11-2026),
  // naast de eigen lijst van Motor (p.hybride) — waar de grootheid dezelfde
  // blijft maar een andere bron beter past.
  if(elektrisch(motor))
    hier=hier.map(function(x){ return x.elektrisch ? Object.assign({}, x, x.elektrisch, { _basis:x }) : x; });
  return hier;
}
/* Het profiel zoals deze motor het ziet: dezelfde velden, andere plekken. */
/* `stand` mag weg: dan de stand die nu gekozen is (standNu()). */
function voor(id, motor, stand){
  const p=zoek(id);
  if(!p || !p.plekken) return p;
  const h=(elektrisch(motor) && p.hybride) ? { naam:p.hybride.naam, ondertitel:p.hybride.ondertitel } : {};
  return Object.assign({}, p, h, { plekken:plekkenVan(p, motor, stand || standNu()) });
}
function geldig(id){ return !!zoek(id); }
/* Het profiel na `id`, rond. Onbekend = het eerste na de basis. */
function volgende(id, motor){
  const R=ronde(motor), i=R.indexOf(id);
  return R[(i<0 ? 1 : i+1) % R.length];
}
/* Het rondje van deze auto. Vermogen draait om terugwinnen en de aandrijfaccu;
   op een gewone benzine of diesel blijft er weinig meer over dan het gaspedaal
   (30-12-2026, uit het gebruik). Zonder `motor` het hele rondje. Puur. */
const ALLEEN_ELEKTRISCH = ['vermogen'];
// Röntgen toont een verbrandingsmotor: een volledig elektrische auto heeft er geen.
const ALLEEN_MOTOR = ['rontgen'];
function ronde(motor){
  if(motor==='ev') return RONDE.filter(function(id){ return ALLEEN_MOTOR.indexOf(id)<0; });
  return motor && !elektrisch(motor) ? RONDE.filter(function(id){ return ALLEEN_ELEKTRISCH.indexOf(id)<0; }) : RONDE;
}
/* Het profiel vóór `id`, rond (vegen naar rechts, 15-10-2026). Onbekend = de basis. */
function vorige(id, motor){
  const R=ronde(motor), i=R.indexOf(id);
  return R[i<0 ? 0 : (i-1+R.length) % R.length];
}
// Wie een weergave gekozen had die uit het rondje is, komt uit op zijn opvolger
// (30-12-2026). Temperatuur en Emissie hebben er geen: die vallen terug op de
// standaard. De tel-* zijn de losse telemetrieschermen van vóór 06-10-2026.
const OUD_PROFIEL = { 'tel-horizon':'landschap', 'tel-offroad':'landschap', 'tel-g':'landschap', telemetrie:'landschap', verbruik:'landschap', motor:'vermogen' };
/* `motor` mag weg. Heeft de bestuurder nog niets gekozen, dan opent een
   hybride of EV op de energieweergave (#435); een eigen keuze gaat altijd voor. */
function standaard(motor){ return elektrisch(motor) ? 'vermogen' : 'basis'; }
// Een verborgen weergave opent alleen als hij in deze sessie bij naam is gezet
// (bewaar(), de browserproeven): na een herstart geldt de opvolger.
let _gezet=null;
function lees(motor){
  try{ let v=localStorage.getItem(SLEUTEL); if(v===_gezet && geldig(v)) return v; if(OUD_PROFIEL[v]) v=OUD_PROFIEL[v]; return ronde(motor).indexOf(v)>=0 ? v : standaard(motor); }
  catch(e){ console.warn('PLVisProfiel: keuze niet te lezen, standaard', e); return standaard(motor); }
}
function bewaar(id){
  _gezet=id;
  try{ localStorage.setItem(SLEUTEL, id); }
  catch(e){ console.warn('PLVisProfiel: keuze niet op te slaan', e); }
}

/* ── EEN PLEK ZELF INVULLEN (06-10-2026) ──────────────────────────
   Uit het gebruik, op de CX-5: "bij de 2 lege balkjes wil ik zelf een sensor
   kiezen. 5 sensoren is vol, 2 lege balkjes is niets." Twee wegen:

   AUTOMATISCH. Een plek met `zoek` neemt ook een sensor uit `opts.defs` (de
   keuzelijst: eigen en berekende sensoren erbij) waarvan de naam past. De
   CX-5 geeft geen 015C, maar wel een eigen "Motorolietemperatuur" (221310):
   die hoort op OLIE, met het label en de schaal van de plek.

   MET DE HAND. Tik op een plek en kies een sensor (pidlane-visueel.js tekent
   de lijst). De keuze staat per profiel en plek in localStorage
   (pl_vis_keuze, {"temp/buiten":"0142"}) en gaat vóór de keten. Een gekozen
   sensor met een andere betekenis krijgt zijn eigen naam en, als de
   definitie er een heeft, zijn eigen schaal (vervang). Is hij er op deze auto
   niet, dan valt de plek terug op de keten: een keuze maakt nooit iets
   leger dan automatisch. */
const KEUZE_SLEUTEL = 'pl_vis_keuze';
function keuzes(){
  try{
    const r=JSON.parse(localStorage.getItem(KEUZE_SLEUTEL)||'{}');
    return (r && typeof r==='object' && !Array.isArray(r)) ? r : {};
  }catch(e){ console.warn('PLVisProfiel: eigen keuzes onleesbaar — automatisch', e); return {}; }
}
function zetKeuze(id, rol, pid){
  const k=keuzes(), sl=id+'/'+rol;
  if(pid) k[sl]=String(pid).toUpperCase(); else delete k[sl];
  try{ localStorage.setItem(KEUZE_SLEUTEL, JSON.stringify(k)); }
  catch(e){ console.warn('PLVisProfiel: keuze niet bewaard — geldt tot de app sluit', e); }
  return k;
}
/* Puur. De keten van één plek met de keuze ervoor en de naamtreffers erachter,
   en helemaal achteraan de reserve van het profiel (28-10-2026). */
const RESERVE_SOORT = ['thermo', 'balk'];
function ketenVan(id, x, opts, reserve){
  const k=[], kz=opts && opts.keuze && opts.keuze[id+'/'+x.rol];
  if(kz) k.push(kz);
  const zoekHits=function(){ if(x.zoek && opts && Array.isArray(opts.defs)) opts.defs.forEach(function(d){
    if(d && d.pid && k.indexOf(d.pid)<0 && x.zoek.test(String(d.name||''))) k.push(d.pid);
  }); };
  // zoekEerst (07-11-2026): de naam is de betere bron, de keten de terugval
  // (de HV-accu van een hybride, met de inlaatlucht als die er niet is).
  if(x.zoekEerst) zoekHits();
  x.keten.forEach(function(q){ if(k.indexOf(q)<0) k.push(q); });
  if(!x.zoekEerst) zoekHits();
  // Alleen een balk of buis: een lambdaschaal of een trim vanuit het midden met
  // een temperatuur erin zegt iets anders dan hij toont.
  if(RESERVE_SOORT.indexOf(x.soort)>=0) (reserve||[]).forEach(function(r){ if(k.indexOf(r.pid)<0) k.push(r.pid); });
  return k;
}
/* Een kort label voor een sensor met zijn eigen naam. Tot 02-11-2026 de
   eerste negen tekens: "Engine Oil Temperature" werd "ENGINE OI…" in de
   strook van Hyperlane. Nu eerst wat de eenheid of de plek al zegt eraf
   (motor, temperatuur) en het Engels naar het Nederlands; past het dan nog
   niet, dan het eerste woord. Puur. */
const KORT_WOORD = [
  [/^(engine|motor)\s*/i, ''], [/\b(engine|motor)\s+/ig, ''], [/(temperature|temperatuur|temp)\b\.?/ig, ''],
  [/\boil\b/ig, 'olie'], [/\bcoolant\b/ig, 'koelw'], [/\bintake( air)?\b/ig, 'inlaat'], [/\bfuel\b/ig, 'brandst'],
  [/\bpressure\b/ig, 'druk'], [/\btransmission\b/ig, 'bak'], [/\bbrake\b/ig, 'rem'], [/\bpedal\b/ig, 'pedaal'],
  [/\bposition\b/ig, 'pos'], [/\bexhaust\b/ig, 'uitlaat'], [/\bbattery\b/ig, 'accu'], [/[()]/g, '']
];
function kortVan(naam){
  const n=String(naam||'').trim();
  let k=n;
  KORT_WOORD.forEach(function(r){ k=k.replace(r[0], r[1]); });
  k=k.replace(/\s+/g, ' ').trim();
  if(!k) k=n;
  if(k.length>10){ const w=k.split(' ')[0]; k=w.length>10 ? w.slice(0,9)+'…' : w; }
  return k.charAt(0).toUpperCase()+k.slice(1);
}
/* Welke PID staat op welke plek? Per plek de eerste uit zijn keten (met de
   keuze ervoor en de naamtreffers erachter) waarvoor `mag(pid)` waar is en
   die nog niet op een andere plek staat, anders null. Puur. `motor` =
   detectEngineType(). `opts` = { keuze, defs } en mag weg: dan is het de
   indeling van vóór 06-10-2026. */
function indeling(id, mag, motor, opts){
  const st=standNu(), p=voor(id, motor, st);
  if(!p || !p.plekken) return null;
  const uit={ id:p.id, motor:motor||null, stand:st, plekken:{}, vervang:{}, weergave:{}, basis:{} }, bezet=[];
  const def=function(q){ return (opts && Array.isArray(opts.defs)) ? opts.defs.filter(function(d){ return d && d.pid===q; })[0] : null; };
  // Wat elke plek uit zijn EIGEN keten zou halen. Dezelfde PID op twee
  // plekken mag als beide ketens hem noemen (de telemetrie zet TL01 op de
  // horizon én op het autootje); een keuze of naamtreffer neemt nooit een
  // PID die al ergens staat of die een andere plek uit zijn keten haalt.
  const eigen=p.plekken.map(function(x){ for(let i=0;i<x.keten.length;i++){ if(mag(x.keten[i])) return x.keten[i]; } return null; });
  p.plekken.forEach(function(x){
    const k=ketenVan(p.id, x, opts, p.reserve);
    let pid=null;
    for(let i=0;i<k.length;i++){
      const q=k[i];
      if(!mag(q)) continue;
      if(x.keten.indexOf(q)<0 && (bezet.indexOf(q)>=0 || eigen.indexOf(q)>=0)) continue;
      pid=q; break;
    }
    uit.plekken[x.rol]=pid;
    if(pid) bezet.push(pid);
    // #716: de elektrische variant viel terug op de bron van de gewone plek
    // (hybride zonder CA18: 010C). Dan ook de gewone plek — naam, schaal en
    // rol — en niet het toerental onder "Vermogen %" op −50…100.
    if(pid && x._basis && pid!==x.keten[0] && x._basis.keten.indexOf(pid)>=0) uit.basis[x.rol]=true;
    // Met de hand gekozen en niet uit de eigen keten of de naamtreffers: een
    // andere grootheid, dus zijn eigen naam en (zo bekend) zijn eigen schaal.
    const kz=opts && opts.keuze && opts.keuze[p.id+'/'+x.rol];
    const zoekTreffer=pid && x.zoek && def(pid) && x.zoek.test(String(def(pid).name||''));
    if(pid && pid===kz && x.keten.indexOf(pid)<0 && !zoekTreffer){
      const d=def(pid) || {};
      const v={ naam:d.name||pid, kort:kortVan(d.name||pid), eenheid:d.unit||'' };
      if(typeof d.min==='number' && typeof d.max==='number' && isFinite(d.min) && isFinite(d.max) && d.max>d.min && d.max-d.min<1e6){ v.lo=d.min; v.hi=d.max; }
      uit.vervang[x.rol]=v;
    }
    // Uit de reserve: een verwante sensor met zijn eigen naam en schaal, zodat
    // een balk nooit leeg staat en nooit iets anders zegt dan hij toont.
    else if(pid && x.keten.indexOf(pid)<0 && !zoekTreffer){
      const r=(p.reserve||[]).filter(function(y){ return y.pid===pid; })[0];
      if(r) uit.vervang[x.rol]={ naam:r.naam, kort:r.kort, eenheid:r.eenheid, lo:r.lo, hi:r.hi, dec:r.dec, reserve:true };
    }
    // De eigen weergave van die sensor (PLToon, pl_weergave): eenheid, factor,
    // schaal en decimalen gaan vóór alles wat hierboven gekozen is.
    const w=pid && opts && opts.weergave && opts.weergave[pid];
    if(w) uit.weergave[x.rol]=w;
  });
  return uit;
}
/* De ketens van een profiel: wat pidlane-visueel.js erbij moet zetten. */
/* `opts.ruim` = de bus kan het makkelijk aan (PLLoad 'snel'): dan de plekken
   van álle standen, zodat wisselen meteen een getal geeft. Anders alleen de
   stand van nu: op een trage adapter vraagt een verborgen plek geen bustijd. */
function ketens(id, motor, opts){
  const p=voor(id, motor, opts && opts.ruim ? '*' : standNu());
  // Zonder de reserve: die zet PLVisueel.reserveKetens() aan, één per lege plek.
  return (p && p.plekken) ? p.plekken.map(function(x){ return ketenVan(p.id, x, opts); }) : [];
}
/* Het profiel zoals deze indeling het tekent: een vervangen plek met zijn
   eigen naam en schaal. */
function voorInd(id, ind){
  const p=voor(id, ind && ind.motor, ind && ind.stand);
  if(!p || !p.plekken || !ind || (!ind.vervang && !ind.weergave && !ind.basis)) return p;
  return Object.assign({}, p, { plekken:p.plekken.map(function(x){
    if(ind.basis && ind.basis[x.rol] && x._basis) x=x._basis;
    const v=ind.vervang && ind.vervang[x.rol], w=ind.weergave && ind.weergave[x.rol];
    const y=v ? Object.assign({}, x, v) : x;
    return w ? Object.assign({}, y, weergaveVelden(w, y)) : y;
  }) });
}
/* Puur. Een eigen weergave (PLToon.schoon) als velden van plek `x`. Een
   factor zonder eigen schaal rekent de schaal van de plek mee om, anders
   staat een omgerekende waarde op een schaal in de oude eenheid. */
function weergaveVelden(w, x){
  const u={};
  if(w.eenheid) u.eenheid=w.eenheid;
  if(typeof w.min==='number' && typeof w.max==='number'){ u.lo=w.min; u.hi=w.max; }
  else if(typeof w.factor==='number' && x && typeof x.lo==='number' && typeof x.hi==='number'){
    const a=x.lo*w.factor, b=x.hi*w.factor; u.lo=Math.min(a, b); u.hi=Math.max(a, b);
  }
  if(typeof w.dec==='number') u.dec=w.dec;
  return u;
}
/* Hoe ver gevuld, 0–100. Niet te lezen = null. */
function deel(v, lo, hi){
  const n=Number(v);
  if(v===null || v===undefined || v==='' || !isFinite(n) || !(hi>lo)) return null;
  return Math.max(0, Math.min(100, (n-lo)/(hi-lo)*100));
}
/* De tekst bij een waarde: komma als decimaalteken, "—" als hij ontbreekt.
   Begrensd op vijf tekens voor het teken: een kapotte waarde van 65535
   duwt het vak niet open. */
function tekst(v, dec){
  const n=Number(v);
  if(v===null || v===undefined || v==='' || !isFinite(n)) return '—';
  if(Math.abs(n)>=100000) return n<0 ? '−99k+' : '99k+';
  return n.toFixed(dec||0).replace('.',',').replace('-','−');
}
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
function plekVan(p, rol){ for(let i=0;i<p.plekken.length;i++){ if(p.plekken[i].rol===rol) return p.plekken[i]; } return null; }

// ── DE TEKENINGEN ─────────────────────────────────────────────────
function titel(x, pid){ return esc(x.naam)+(pid ? ' ('+pid+')' : ': niet beschikbaar op deze auto'); }

function htmlGlas(p, ind){
  return '<div class="vpf-buizen">'+p.plekken.map(function(x){
    const pid=ind.plekken[x.rol];
    return '<div class="vpf-buis'+(pid?'':' leeg')+'" id="vpf-p-'+x.rol+'" title="'+titel(x, pid)+'">'+
      '<b class="vpf-w" id="vpf-w-'+x.rol+'">—</b>'+
      '<span class="vpf-tube"><i class="vpf-f" id="vpf-f-'+x.rol+'" style="height:0%"></i></span>'+
      '<span class="vpf-bol"></span>'+
      '<small>'+esc(x.kort||x.naam)+'</small></div>';
  }).join('')+'</div>';
}
function htmlLicht(p, ind){
  // Op een diesel is er geen lambdaschaal (#393): dan alleen de rijen.
  const l=p.plekken.filter(function(x){ return x.soort==='lambda'; })[0], lp=l ? ind.plekken[l.rol] : null;
  let h=!l ? '' : '<div class="vpf-lambda'+(lp?'':' leeg')+'" id="vpf-p-lambda" title="'+titel(l, lp)+'">'+
      '<small>Lambda — 1,00 is de ideale verbranding</small>'+
      '<b class="vpf-w" id="vpf-w-lambda">—</b>'+
      '<span class="vpf-schaal"><i class="vpf-rijk">rijk</i><i class="vpf-een"></i><i class="vpf-arm">arm</i>'+
        '<i class="vpf-wijzer" id="vpf-f-lambda" style="left:50%"></i></span></div>';
  h+='<div class="vpf-rijen">'+p.plekken.filter(function(x){ return x.soort!=='lambda'; }).map(function(x){
    const pid=ind.plekken[x.rol];
    return '<div class="vpf-rij '+x.soort+(pid?'':' leeg')+'" id="vpf-p-'+x.rol+'" title="'+titel(x, pid)+'">'+
      '<small>'+esc(x.naam)+'</small>'+
      '<span class="vpf-baan">'+(x.soort==='midden' ? '<i class="vpf-nul"></i>' : '')+
        '<i class="vpf-f" id="vpf-f-'+x.rol+'" style="'+(x.soort==='midden' ? 'left:50%;width:0%' : 'width:0%')+'"></i></span>'+
      '<b class="vpf-w" id="vpf-w-'+x.rol+'">—</b><i class="vpf-e">'+esc(x.eenheid)+'</i></div>';
  }).join('')+'</div>';
  return h;
}
function segmenten(rol){
  let s='';
  for(let i=0;i<SEG;i++) s+='<i></i>';
  return '<span class="vpf-seg" id="vpf-f-'+rol+'" data-n="0">'+s+'</span>';
}
function htmlDigitaal(p, ind){
  const g=p.plekken.filter(function(x){ return x.groot; })[0], gp=ind.plekken[g.rol];
  let h='<div class="vpf-lcd-groot'+(gp?'':' leeg')+'" id="vpf-p-'+g.rol+'" title="'+titel(g, gp)+'">'+
    '<small>'+esc(g.naam)+'</small>'+
    '<b class="vpf-w" id="vpf-w-'+g.rol+'">—</b><i class="vpf-e" id="vpf-e-'+g.rol+'">'+(gp==='CA03' ? 'l/100 km' : gp ? 'l/u' : '')+'</i>'+
    segmenten(g.rol)+'</div>';
  h+='<div class="vpf-lcd-rijen">'+p.plekken.filter(function(x){ return !x.groot; }).map(function(x){
    const pid=ind.plekken[x.rol];
    return '<div class="vpf-lcd-rij'+(pid?'':' leeg')+'" id="vpf-p-'+x.rol+'" title="'+titel(x, pid)+'">'+
      '<small>'+esc(x.naam)+'</small><b class="vpf-w" id="vpf-w-'+x.rol+'">—</b><i class="vpf-e">'+esc(x.eenheid)+'</i>'+
      (x.soort==='segment' ? segmenten(x.rol) : '')+'</div>';
  }).join('')+'</div>';
  return h;
}
function htmlNeon(p, ind){
  const ringen=p.plekken.filter(function(x){ return x.soort==='ring' || x.soort==='energie'; });
  let svg='<svg class="vpf-ringen" viewBox="0 0 200 200" role="img" aria-label="'+esc(ringen.map(function(x){ return x.naam; }).join(', '))+'">';
  ringen.forEach(function(x){
    const r=RING_R[x.rol], pid=ind.plekken[x.rol];
    // Een cirkel als pad met pathLength=100, begin linksonder (zeven uur):
    // de vulling is dan stroke-dasharray, net als op de basismeter.
    svg+='<g class="vpf-ring r-'+x.rol+(pid?'':' leeg')+'" id="vpf-p-'+x.rol+'"><title>'+titel(x, pid)+'</title>'+
      '<circle class="vpf-ring-bak" cx="100" cy="100" r="'+r+'" pathLength="100" stroke-dasharray="75 100" transform="rotate(135 100 100)"/>'+
      '<circle class="vpf-ring-vul vpf-f" id="vpf-f-'+x.rol+'" cx="100" cy="100" r="'+r+'" pathLength="100" stroke-dasharray="0 100" transform="rotate(135 100 100)"/></g>';
  });
  if(plekVan(p, 'energie')){
    // Het midden van een hybride: wat de aandrijving doet, met de snelheid
    // eronder. Toestand en snelheid zijn tekst; ze komen via energie() en bij().
    svg+='<text class="vpf-neon-toestand" id="vpf-w-toestand" x="100" y="96" text-anchor="middle">—</text>'+
         '<text class="vpf-neon-groot klein vpf-w" id="vpf-w-snel" x="100" y="126" text-anchor="middle">—</text>'+
         '<text class="vpf-neon-eenheid" x="100" y="142" text-anchor="middle">km/h</text></svg>';
  } else {
    svg+='<text class="vpf-neon-groot vpf-w" id="vpf-w-toeren" x="100" y="104" text-anchor="middle">—</text>'+
         '<text class="vpf-neon-eenheid" x="100" y="124" text-anchor="middle">rpm</text></svg>';
  }
  const leg='<div class="vpf-legenda">'+ringen.filter(function(x){ return !x.groot; }).map(function(x){
    return '<span class="r-'+x.rol+'"><i></i>'+esc(x.naam)+' <b class="vpf-w" id="vpf-w-'+x.rol+'">—</b>'+esc(x.eenheid)+'</span>';
  }).join('')+'</div>';
  const getallen='<div class="vpf-neon-getallen">'+p.plekken.filter(function(x){ return x.soort==='getal' || x.soort==='afgeleid'; }).map(function(x){
    const pid=ind.plekken[x.rol];
    return '<div class="'+(pid?'':'leeg')+'" id="vpf-p-'+x.rol+'" title="'+titel(x, pid)+'"><small>'+esc(x.naam)+'</small>'+
      '<b class="vpf-w" id="vpf-w-'+x.rol+'">—</b><i class="vpf-e">'+esc(x.eenheid)+'</i></div>';
  }).join('')+'</div>';
  return svg+leg+getallen;
}
/* ── Telemetrie ── De getallen onder elke tekening; de tekening zelf draait
   via bij() hieronder (soort schuif/draai/kantel/gx/gy). */
function telGetallen(p, ind, rollen){
  return '<div class="vpf-tel-getallen">'+p.plekken.filter(function(x){ return !rollen || rollen.indexOf(x.rol)>=0; }).map(function(x){
    const pid=ind.plekken[x.rol];
    return '<div class="'+(pid?'':'leeg')+'" id="vpf-p-'+x.rol+'" title="'+titel(x, pid)+'"><small>'+esc(x.naam)+'</small>'+
      '<b class="vpf-w" id="vpf-w-'+x.rol+'">—</b><i class="vpf-e">'+esc(x.eenheid)+'</i></div>';
  }).join('')+'</div>';
}
/* `pre` = het voorvoegsel van de rollen ('' los, 'hz-' in het samengevoegde
   scherm); `getallen` = de getallen eronder of niet. */
function htmlHorizon(p, ind, pre, getallen){
  pre=pre||'';
  let ladder='';
  [-20,-10,10,20].forEach(function(d){
    const y=100-d*3, w=d%20 ? 18 : 30;
    ladder+='<line x1="'+(100-w)+'" y1="'+y+'" x2="'+(100+w)+'" y2="'+y+'"/><text x="'+(100+w+4)+'" y="'+(y+3)+'">'+Math.abs(d)+'</text>';
  });
  return '<svg class="vpf-horizon-svg" viewBox="0 0 200 200" role="img" aria-label="Kunstmatige horizon: helling en kanteling">'+
    '<defs><clipPath id="vpf-hz-clip"><circle cx="100" cy="100" r="92"/></clipPath></defs>'+
    '<g clip-path="url(#vpf-hz-clip)"><g class="vpf-f" id="vpf-f-'+pre+'kanteling" transform="rotate(0 100 100)">'+
      '<g class="vpf-f" id="vpf-f-'+pre+'helling" transform="translate(0 0)">'+
        '<rect class="vpf-hz-lucht" x="-150" y="-260" width="500" height="360"/>'+
        '<rect class="vpf-hz-grond" x="-150" y="100" width="500" height="360"/>'+
        '<line class="vpf-hz-lijn" x1="-150" y1="100" x2="350" y2="100"/>'+
        '<g class="vpf-hz-ladder">'+ladder+'</g></g></g></g>'+
    '<circle class="vpf-hz-rand" cx="100" cy="100" r="92"/>'+
    '<path class="vpf-hz-auto" d="M60 100 H86 L92 108 H108 L114 100 H140"/><circle class="vpf-hz-auto-stip" cx="100" cy="100" r="3"/>'+
    '</svg>'+(getallen===false ? '' : telGetallen(p, ind));
}
function htmlOffroad(p, ind){
  // Van opzij (helling) en van achteren (kanteling): de auto kantelt mee,
  // de grond blijft liggen. Zoals de hellingmeter in een terreinwagen.
  const zij='<g class="vpf-f vpf-or-auto" id="vpf-f-helling" transform="rotate(0 100 112)">'+
      '<path d="M38 112 V96 L58 94 L74 76 H128 L146 94 L164 98 V112 Z"/>'+
      '<circle cx="66" cy="114" r="11"/><circle cx="138" cy="114" r="11"/></g>';
  const achter='<g class="vpf-f vpf-or-auto" id="vpf-f-kanteling" transform="rotate(0 100 112)">'+
      '<path d="M54 112 V90 L66 70 H134 L146 90 V112 Z"/><rect class="vpf-or-ruit" x="72" y="76" width="56" height="14" rx="2"/>'+
      '<rect x="50" y="104" width="16" height="18" rx="3"/><rect x="134" y="104" width="16" height="18" rx="3"/></g>';
  function vak(rol, tekening, wat){
    const x=plekVan(p, rol), pid=ind.plekken[rol];
    return '<div class="vpf-or-vak'+(pid?'':' leeg')+'" id="vpf-p-'+rol+'" title="'+titel(x, pid)+'">'+
      '<svg viewBox="0 0 200 140" role="img" aria-label="'+esc(wat)+'"><line class="vpf-or-grond" x1="10" y1="126" x2="190" y2="126"/>'+tekening+'</svg>'+
      '<small>'+esc(x.naam)+'</small><b class="vpf-w" id="vpf-w-'+rol+'">—</b><i class="vpf-e">°</i></div>';
  }
  return '<div class="vpf-or">'+vak('helling', zij, 'De auto van opzij')+vak('kanteling', achter, 'De auto van achteren')+'</div>';
}
/* Het G-vizier (28-10-2026, was de G-cirkel): ringen per kwart g, een
   lichtspoor van de laatste anderhalve seconde, en aan elke kant de hoogste
   uitslag van deze rit (gMax). Rechtsaf staat links: de stip volgt het
   gevoel (zie gPunt). */
function htmlGcirkel(p, ind, rollen){
  let streep='';
  for(let a=0;a<360;a+=10){
    const r=a*Math.PI/180, l=a%30 ? 84 : 88, x1=100+Math.sin(r)*80, y1=100-Math.cos(r)*80, x2=100+Math.sin(r)*l, y2=100-Math.cos(r)*l;
    streep+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'"/>';
  }
  const kant=function(k, x, y, label){
    return '<text class="vpf-g-label" x="'+x+'" y="'+y+'" text-anchor="middle">'+label+'</text>'+
      '<text class="vpf-g-max" id="vpf-g-max-'+k+'" x="'+x+'" y="'+(y+12)+'" text-anchor="middle">—</text>';
  };
  return '<svg class="vpf-g-svg" viewBox="-30 -26 260 252" role="img" aria-label="G-vizier: lengte- en zij-versnelling">'+
    '<defs><radialGradient id="vpf-g-gloed"><stop offset="0" stop-color="currentColor" stop-opacity=".16"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>'+
    '<circle class="vpf-g-gloed" cx="100" cy="100" r="96" fill="url(#vpf-g-gloed)"/>'+
    '<circle class="vpf-g-ring half" cx="100" cy="100" r="20"/><circle class="vpf-g-ring half" cx="100" cy="100" r="40"/>'+
    '<circle class="vpf-g-ring half" cx="100" cy="100" r="60"/><circle class="vpf-g-ring" cx="100" cy="100" r="80"/>'+
    '<g class="vpf-g-streep">'+streep+'</g>'+
    '<line class="vpf-g-as" x1="100" y1="14" x2="100" y2="186"/><line class="vpf-g-as" x1="14" y1="100" x2="186" y2="100"/>'+
    '<text class="vpf-g-schaal" x="103" y="58">0,5</text><text class="vpf-g-schaal" x="103" y="18">1 g</text>'+
    kant('voor', 100, -14, 'OPTREKKEN')+kant('rem', 100, 202, 'REMMEN')+kant('rechts', -8, 96, 'RECHTSAF')+kant('links', 208, 96, 'LINKSAF')+
    '<polyline class="vpf-g-spoor" id="vpf-f-gspoor" points=""/>'+
    '<circle class="vpf-g-piek weg" id="vpf-f-gpiek" cx="100" cy="100" r="9"/>'+
    '<circle class="vpf-g-stip vpf-f" id="vpf-f-gstip" cx="100" cy="100" r="7"/>'+
    '<text class="vpf-g-tot" id="vpf-g-tot" x="100" y="160" text-anchor="middle">—</text></svg>'+telGetallen(p, ind, rollen);
}
/* Het samengevoegde scherm (28-10-2026): het G-vizier is het instrument; de
   horizon en de auto van opzij en van achteren staan ernaast (liggend) of
   eronder (staand). */
function htmlTelemetrie(p, ind){
  return '<div class="vpf-tel-g">'+htmlGcirkel(p, ind, ['lengte','dwars'])+'</div>'+
    '<div class="vpf-tel-zij"><div class="vpf-tel-hz">'+htmlHorizon(p, ind, 'hz-', false)+'</div>'+htmlOffroad(p, ind)+'</div>'+
    // Nulstellen hier en niet alleen in de sensorlijst (06-10-2026): je kijkt
    // naar dit scherm als je ziet dat de auto scheef staat.
    '<button type="button" class="vpf-tel-nul" onclick="PLVisProfiel.nulstellen()">📐 Nulstellen <small>auto stil op vlakke grond</small></button>'+
    // Waarom alles dof staat (28-10-2026: "doet niet wat het zegt" — de metingen stonden er, grijs, zonder uitleg)
    '<p class="vpf-tel-los" id="vpf-tel-los">Telefoon niet vast in de houder: deze metingen tellen niet mee. Zet hem vast en tik op Nulstellen.</p>';
}
function nulstellen(){
  let ok=false;
  try{ ok=!!(window.PLTelemetrie && window.PLTelemetrie.nulstellen()); }
  catch(e){ console.warn('PLVisProfiel: nulstellen mislukt', e); }
  try{ if(typeof showToast==='function') showToast(ok ? '📐 Nulstand vastgelegd' : 'Geen meting van de telefoon — nulstellen lukte niet'); }
  catch(e){ console.warn('PLVisProfiel: melding na nulstellen', e); }
  return ok;
}
/* De HTML van het vak voor een profiel (niet de basis). */
/* ── Hyperlane ── Het vak; wat beweegt (tunnel, ringen, lampjes) tekent
   pidlane-hyperlane.js. Het getal van een ring staat ook als tekst
   (.vhl-sr): de schermlezer en de proeven lezen dat. */
function htmlHyper(p, ind){
  const tank=function(){ return tankHtml(p, ind); };
  const pod=function(rol, kant){
    const x=plekVan(p, rol), pid=ind.plekken[rol];
    return '<div class="vhl-pod '+kant+(pid?'':' leeg')+'" id="vpf-p-'+rol+'" title="'+titel(x, pid)+'">'+
      '<canvas class="vhl-ring" data-ring="'+rol+'" aria-hidden="true"></canvas><b class="vpf-w vhl-sr" id="vpf-w-'+rol+'">—</b></div>';
  };
  // Het label komt van de plek: een met de hand gekozen sensor brengt zijn
  // eigen naam en eenheid mee (ind.vervang via voorInd). Tot 27-10-2026 stond
  // hier een vaste tekst, en bleef "GAS %" staan boven een ontstekingshoek.
  const strook=function(rol){
    const x=plekVan(p, rol), pid=ind.plekken[rol];
    const label=esc(String(x.kort || kortVan(x.naam)).toUpperCase()+(x.eenheid ? ' '+x.eenheid : ''));
    return '<div class="'+(pid?'':'leeg')+'" id="vpf-p-'+rol+'" title="'+titel(x, pid)+'"><b class="vpf-w" id="vpf-w-'+rol+'">—</b><span>'+label+'</span></div>';
  };
  return '<canvas class="vhl-bg" aria-hidden="true"></canvas>'+
    '<div class="vhl-podium">'+pod('toeren', 'l')+
      '<div class="vhl-mid"><div class="vhl-merk"></div><div class="vhl-leds">'+new Array(11).join('<i></i>')+'</div>'+
        '<div class="vhl-kop"><span class="vhl-modus" role="button" tabindex="0" aria-haspopup="menu" aria-label="Stand kiezen">ECO</span><span class="vhl-gear"></span><span class="vhl-pijl" aria-hidden="true">▲</span></div>'+
        // Het hoofdgetal: per scène wat er toe doet (PLHyperlane.held)
        '<div class="vhl-held"><div><b class="vhl-held-w">—</b><span class="vhl-held-e"></span></div><small class="vhl-held-l"></small></div>'+
        '<div class="vhl-strook">'+strookRollen(p, ind.stand).map(strook).join('')+'</div></div>'+
      pod('snel', 'r')+'</div>'+
    '<div class="vhl-rand l"></div><div class="vhl-rand r"></div><div class="vhl-flits"></div><div class="vhl-badge"></div>'+
    '<div class="vhl-score" aria-live="polite"></div><div class="vhl-power" aria-live="polite"></div>'+
    // De achtergrond kiezen (PLHyperlane.VORMEN); de lus zet de tekst.
    '<button type="button" class="vhl-vorm" aria-label="Achtergrond wisselen"></button>'+
    '<button type="button" class="vhl-midden" aria-label="Midden: slim getal of versnelling"></button>'+
    '<button type="button" class="vhl-ritknop" aria-label="Ritoverzicht tonen of sluiten">🏁</button>'+
    // Het standmenu (PLHyperlane.STANDEN): tik op het standlabel.
    '<div class="vhl-standmenu" role="menu" hidden>'+STANDEN.map(function(k){
      return '<button type="button" role="menuitemradio" data-stand="'+k+'"'+(k===(ind.stand||'auto') ? ' aria-checked="true" class="aan"' : ' aria-checked="false"')+'>'+STAND_NAAM[k]+'</button>';
    }).join('')+'</div>'+
    tank()+cockpitHtml(p, ind);
}
/* ── De cockpit ── (02-11-2026, uit het gebruik: "op een tablet in full
   screen alle schermen bij elkaar".) Altijd in het vak als het profiel de
   cockpit-plekken heeft; pidlane.css toont hem alleen op een tablet liggend
   in volledig scherm. Wat beweegt tekent pidlane-hyperlane.js (cockpitBij).
   Geen vpf-w-id's: koelwater en olie staan ook in de strook, en een id is
   uniek. Alleen de rembalk draagt vpf-p-rem: tikken kiest de sensor. */
const TEMP_ROLLEN = ['koel','olie','inlaat','kat','atf'];
function cockpitHtml(p, ind){
  if(!plekVan(p, 'rem')) return '';
  const lab=function(rol){ const x=plekVan(p, rol); return esc(String(x.kort || kortVan(x.naam)).toUpperCase()); };
  const temps=TEMP_ROLLEN.filter(function(rol){ return !!plekVan(p, rol); }).map(function(rol){
    return '<div class="vhl-tb'+(ind.plekken[rol] ? '' : ' leeg')+'" data-rol="'+rol+'"><span>'+lab(rol)+'</span><i><u></u></i><b>—</b></div>';
  }).join('');
  const remPid=ind.plekken.rem, rx=plekVan(p, 'rem');
  const doos=function(k){ return '<div class="vhl-3d-doos '+k+'">'+new Array(7).join('<i></i>')+'</div>'; };
  return '<div class="vhl-ck">'+
    '<div class="vhl-ck-rand" aria-hidden="true"></div>'+
    '<div class="vhl-ck-mod vhl-ck-graf" data-mod="graf" role="button" aria-label="Grafiek van de laatste minuut, tik om te vergroten">'+
      '<canvas aria-hidden="true"></canvas><div class="vhl-ck-leg"><span class="t">TOEREN</span><span class="v">KM/H</span><span class="g">GAS</span><span class="r">REM</span></div></div>'+
    '<div class="vhl-ck-links">'+
      '<div class="vhl-ck-mod vhl-ck-g" data-mod="g" role="button" aria-label="G-krachten, tik om te vergroten"><canvas aria-hidden="true"></canvas>'+
        '<div class="vhl-ck-gw"><b>0,00</b> g<small>piek <span>0,00</span></small></div></div>'+
      '<div class="vhl-ped">'+
        '<div class="vhl-pd gas"><i><u></u></i><span>GAS</span></div>'+
        '<div class="vhl-pd rem'+(remPid ? '' : ' geschat')+'" id="vpf-p-rem" title="'+titel(rx, remPid)+(remPid ? '' : ' — geschat uit de vertraging; tik om een sensor te kiezen')+'"><i><u></u></i>'+
          '<span>REM'+(remPid ? '' : ' ~')+'</span></div>'+
      '</div></div>'+
    '<div class="vhl-ck-mod vhl-ck-temps" data-mod="temps" role="button" aria-label="Temperaturen, tik om te vergroten">'+temps+'</div>'+
    '<div class="vhl-ck-mod vhl-ck-3d" data-mod="3d" role="button" aria-label="Helling en kanteling, tik om te vergroten">'+
      '<div class="vhl-3d-sc"><div class="vhl-3d-vloer"></div><div class="vhl-3d-auto">'+doos('romp')+doos('kap')+
        '<b class="w lv"></b><b class="w rv"></b><b class="w la"></b><b class="w ra"></b></div></div>'+
      '<div class="vhl-3d-w"><span>HELLING <b class="h">—</b></span><span>KANTEL <b class="k">—</b></span></div></div>'+
  '</div>';
}
/* De tanklichtbalk onderin: peil, bereik en verbruik op één regel. */
function tankHtml(p, ind){
  const vak=function(rol, voor){
    const x=plekVan(p, rol), pid=ind.plekken[rol], v=ind.vervang && ind.vervang[rol];
    // Een vervangen plek zegt wat hij is: het ⛽ hoort alleen bij de tank.
    return '<span class="'+(pid?'':'leeg')+'" id="vpf-p-'+rol+'" title="'+titel(x, pid)+'">'+(v ? esc(x.kort || kortVan(x.naam))+' ' : voor)+
      '<b class="vpf-w" id="vpf-w-'+rol+'">—</b>'+(x.eenheid ? ' '+esc(x.eenheid) : '')+'</span>';
  };
  return '<div class="vhl-tank geen"><div class="vhl-tank-label">'+vak('tank', '⛽ ')+vak('bereik', '')+vak('verbruik', '')+'</div>'+
    '<div class="vhl-tank-balk"><i></i></div></div>';
}
/* De Hyperlane-schil (28-10-2026, uit het gebruik: "bouw de andere schermen
   om naar dezelfde look"). Een profiel met een stijl uit SCHIL krijgt de
   achtergrond, de kleur van het rijgedrag en het knopje van Hyperlane; zijn
   eigen instrument blijft, in neonstijl (pidlane.css .vhl-schil). De lus is
   die van pidlane-hyperlane.js; bij() voedt hem met toeren, snelheid en gas. */
/* ── KLASSIEK (22-11-2026) ── */
function klPlek(x, pid, binnen, extra){
  return '<div class="vkl-'+x.soort+(pid?'':' leeg')+'" id="vpf-p-'+x.rol+'" title="'+titel(x, pid)+'"'+(extra||'')+'>'+binnen+'</div>';
}
function htmlKlassiek(p, ind){
  const P=function(r){ return plekVan(p, r); }, pid=function(r){ return ind.plekken[r]; };
  const staand=function(x){ return !x ? '' : klPlek(x, pid(x.rol),
    '<span class="vkl-buis"><i class="vpf-f" id="vpf-f-'+x.rol+'" style="height:0%"></i></span><small>'+esc(x.naam)+'</small>'); };
  const t=P('toeren'), s=P('snel');
  let h='<div class="vkl-strook">'+
    klPlek(s, pid('snel'), '<b class="vpf-w" id="vpf-w-snel">—</b><small>'+esc(s.eenheid)+'</small>')+
    staand(P('last'))+
    klPlek(t, pid('toeren'),
      '<svg class="vkl-gear" viewBox="0 0 120 120" aria-hidden="true">'+
        '<circle class="vkl-ring-bak" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="75 100" transform="rotate(135 60 60)"/>'+
        '<circle class="vkl-ring-vul vpf-f" id="vpf-f-toeren" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="0 100" transform="rotate(135 60 60)"/></svg>'+
      '<span class="vkl-g"><small>versn.</small><b id="vpf-kl-gear"></b></span>', ' data-rol="gear"')+
    staand(P('gas'))+
    '<div class="vkl-strook-rechts"><b class="vpf-w" id="vpf-w-toeren">—</b><small>'+esc(t.eenheid)+'</small></div>'+
  '</div>';
  // Alleen de balken die deze auto geeft (`weg`): geen lege plekken.
  const balken=p.plekken.filter(function(x){ return x.soort==='balk' && (!x.weg || pid(x.rol)); });
  if(balken.length) h+='<div class="vkl-temps">'+balken.map(function(x){
    const a=deel(x.zone ? x.zone[0] : null, x.lo, x.hi), b=deel(x.zone ? x.zone[1] : null, x.lo, x.hi);
    return klPlek(x, pid(x.rol),
      '<span class="vkl-n">'+esc(x.naam)+'<i>'+esc(pid(x.rol)||'')+'</i></span>'+
      '<span class="vkl-baan">'+(a!==null && b!==null ? '<i class="vkl-zone" style="left:'+a.toFixed(1)+'%;width:'+(b-a).toFixed(1)+'%"></i>' : '')+
        '<i class="vpf-f" id="vpf-f-'+x.rol+'" style="width:0%"></i></span>'+
      '<b class="vpf-w" id="vpf-w-'+x.rol+'">—</b><i class="vkl-e">'+esc(x.eenheid)+'</i>');
  }).join('')+'</div>';
  // Het werkgebied: een vast raster, de vulling zet klassiekTeken().
  const W=window.PLWerkgebied, nx=W ? W.NX : 12, ny=W ? W.NY : 8;
  let r='';
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++)
    r+='<rect id="vkl-c-'+(j*nx+i)+'" x="'+(i*10+1)+'" y="'+((ny-1-j)*10+1)+'" width="8" height="8" rx="1.6"/>';
  h+='<div class="vkl-kaart vkl-werk"><div class="vkl-kop"><small>Werkgebied · deze rit</small><span class="vkl-nu">● nu</span></div>'+
    '<div class="vkl-raster"><span class="vkl-as-y">last →</span>'+
      '<svg viewBox="0 0 '+(nx*10)+' '+(ny*10)+'" preserveAspectRatio="none" role="img" aria-label="Tijd per vak van last en toerental">'+r+
      '<circle id="vkl-punt" class="vkl-punt" cx="-20" cy="-20" r="3.2"/></svg></div>'+
    '<div class="vkl-as-x"><span>0</span><span>toeren →</span><span>'+tekst(t.hi, 0)+'</span></div></div>';
  // Trim per gebied: alleen als deze auto trims geeft (een diesel nooit).
  if(pid('kort') || pid('lang')){
    const W2=W ? W.GEBIEDEN : ['stationair','deellast','zwaar'], naam=W ? W.GEBIED_NAAM : {};
    h+='<div class="vkl-kaart vkl-trim" id="vkl-trim"><div class="vkl-kop"><small>Trim per gebied</small><span class="vkl-oordeel" id="vkl-trim-o">meet nog</span></div>'+
      W2.map(function(g){ return '<div class="vkl-trimrij"><span>'+esc(naam[g]||g)+'</span>'+
        '<span class="vkl-baan midden"><i class="vkl-zone" style="left:30%;width:40%"></i><i class="vkl-nul"></i><i class="vkl-tv" id="vkl-t-'+g+'" style="left:50%;width:0%"></i></span>'+
        '<b id="vkl-tw-'+g+'">—</b></div>'; }).join('')+
      '<p class="vkl-uitleg" id="vkl-trim-u"></p></div>';
  }
  const o=P('o2');
  if(o && pid('o2')) h+=klPlek(o, pid('o2'),
    '<div class="vkl-kop"><small>Lambda voor de kat · '+esc(pid('o2')||'0114')+'</small><span class="vkl-oordeel" id="vkl-o2-o">meet nog</span></div>'+
    '<svg class="vkl-golfsvg" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><rect class="vkl-zone" x="0" y="16" width="200" height="12"/>'+
      '<line x1="0" x2="200" y1="22" y2="22" class="vkl-mid"/><polyline id="vkl-golf" points=""/></svg>'+
    '<p class="vkl-uitleg" id="vkl-o2-u"></p>', '').replace('class="vkl-golf', 'class="vkl-kaart vkl-golf');
  return h;
}
/* Het werkgebied, de trims en de sonde op het scherm. Het raster hooguit één
   keer per seconde (KL_MS); het puntje en het spoor bij elke waarde. */
const KL_MS = 1000;
let _klTeken=0;
function klassiekTeken(p, nu){
  const W=window.PLWerkgebied; if(!W) return;
  const L=W.live(nu), m=L.model;
  const pt=el('vkl-punt');
  if(pt){
    const c=L.rpm!==null && L.last!==null;
    pt.setAttribute('cx', c ? (Math.min(1, L.rpm/L.rpmMax)*W.NX*10).toFixed(1) : '-20');
    pt.setAttribute('cy', c ? ((1-Math.min(1, Math.max(0, L.last/100)))*W.NY*10).toFixed(1) : '-20');
  }
  const g=el('vkl-golf');
  if(g){
    const v=W.O2_VENSTER;
    g.setAttribute('points', L.o2.filter(function(q){ return nu-q.t<=v; }).map(function(q){
      return (200-(nu-q.t)/v*200).toFixed(1)+','+(40-klem(q.v, 0, 1)*40).toFixed(1); }).join(' '));
  }
  if(nu-_klTeken<KL_MS) return;
  _klTeken=nu;
  let max=0; m.ms.forEach(function(x){ if(x>max) max=x; });
  m.ms.forEach(function(x, i){
    const c=el('vkl-c-'+i); if(!c) return;
    const a=max>0 && x>0 ? (0.12+0.83*Math.sqrt(x/max)).toFixed(2) : '';
    if(c.style.fillOpacity!==a) c.style.fillOpacity=a;
    c.classList.toggle('aan', !!a);
  });
  if(el('vkl-trim')){
    const t=W.trimPerGebied(m), o=W.trimOordeel(t);
    W.GEBIEDEN.forEach(function(gb){
      const v=t[gb], b=el('vkl-t-'+gb);
      zetTekst('vkl-tw-'+gb, v===null ? '—' : (v>0 ? '+' : '')+tekst(v, 1)+'%');
      if(b){
        const d=v===null ? 50 : deel(v, -25, 25), a=Math.min(d, 50), z=Math.max(d, 50);
        b.style.left=a.toFixed(1)+'%'; b.style.width=(z-a).toFixed(1)+'%';
        b.className='vkl-tv '+(v===null ? '' : Math.abs(v)>=20 ? 'slecht' : Math.abs(v)>=10 ? 'let' : 'ok');
      }
    });
    klOordeel('vkl-trim', o);
  }
  if(el('vkl-o2-o')) klOordeel('vkl-o2', W.o2Oordeel(L.o2, nu, L.warm));
}
function klOordeel(pre, o){
  const e=el(pre+'-o');
  if(e){ e.className='vkl-oordeel '+o.st; zetTekst(pre+'-o', '● '+o.tekst+(o.bereik ? ' · '+o.bereik : '')); }
  zetTekst(pre+'-u', o.uitleg);
}

/* Vermogen, Ritlandschap en Rust: een canvas, en elke waarde ook als tekst voor
   de schermlezer en de proeven. De knop Nulstellen staat alleen bij het
   landschap, want daar bepaalt hij de hoogte van de weg. */
function htmlBeeld(p, ind){
  const t=plekVan(p, 'toeren');
  // Het landschap ligt op de bewegende achtergrond van Hyperlane (30-12-2026).
  const land=p.id==='landschap', gl=p.id==='rontgen';
  return (land ? '<canvas class="vhl-bg" aria-hidden="true"></canvas><button type="button" class="vhl-vorm" aria-label="Achtergrond wisselen"></button>' : gl ? '<canvas class="vhl-bg vrg-doek" aria-hidden="true"></canvas>' : '')+
    '<canvas class="'+(land || gl ? '' : 'vhl-bg ')+'vbl-doek" aria-hidden="true"'+(t ? ' data-hi="'+t.hi+'"' : '')+'></canvas><div class="vhl-sr">'+
    p.plekken.map(function(x){ return '<span id="vpf-p-'+x.rol+'">'+esc(x.naam)+' <b id="vpf-w-'+x.rol+'">—</b> '+esc(x.eenheid)+'</span>'; }).join(' ')+'</div>'+
    (land ? '<div class="vbl-voet"><button type="button" class="vbl-nul" hidden onclick="PLVisProfiel.nulstellen()">Nulstellen</button><span class="vbl-uitleg"></span></div>' : '');
}

const SCHIL = ['glas','licht','digitaal','neon','telemetrie'];
function html(id, ind){
  const p=voorInd(id, ind);
  if(!p || !p.plekken || !ind) return '';
  const schil=SCHIL.indexOf(p.stijl)>=0, beeld=p.stijl==='beeld';
  const binnen = beeld ? htmlBeeld(p, ind) : p.stijl==='glas' ? htmlGlas(p, ind) : p.stijl==='licht' ? htmlLicht(p, ind)
               : p.stijl==='digitaal' ? htmlDigitaal(p, ind) : p.stijl==='telemetrie' ? htmlTelemetrie(p, ind)
               : p.stijl==='hyper' ? htmlHyper(p, ind) : p.stijl==='klassiek' ? htmlKlassiek(p, ind) : htmlNeon(p, ind);
  const geen=p.plekken.every(function(x){ return !ind.plekken[x.rol]; });
  const ck=p.stijl==='hyper' && !!plekVan(p, 'rem');
  return '<div class="vpf vpf-'+p.stijl+(schil || beeld ? ' vhl-schil' : '')+(ck ? ' vhl-tablet' : '')+'" data-profiel="'+p.id+'">'+
    (schil ? '<canvas class="vhl-bg" aria-hidden="true"></canvas><button type="button" class="vhl-vorm" aria-label="Achtergrond wisselen"></button>' : '')+binnen+
    (geen ? '<p class="vpf-geen">Deze auto geeft geen van de sensoren voor '+esc(p.naam.toLowerCase())+'. Veeg opzij voor een andere weergave.</p>' : '')+'</div>';
}

// ── EEN WAARDE OP ZIJN PLEK ───────────────────────────────────────
function el(id){ return document.getElementById(id); }
/* De verbrandingsmotor staat stil terwijl de auto rijdt (PLAandrijving:
   rijden op de accu). Alleen voor de EV-tekst; zonder aandrijfstatus nee. */
function motorStil(){
  try{ const r=window.PLAandrijving && typeof PLAandrijving.laatste==='function' ? PLAandrijving.laatste() : null; return !!(r && r.toestand==='ACCU_RIJDT'); }
  catch(e){ console.warn('PLVisProfiel: aandrijving onleesbaar — het getal in plaats van EV', e); return false; }
}
function zetTekst(id, t){ const e=el(id); if(e && e.textContent!==t) e.textContent=t; }
/* `st` = het oordeel (ok/warn/danger/geen), van buiten aangereikt. */
function bij(id, ind, pid, val, st){
  const p=voorInd(id, ind);
  if(!p || !p.plekken || !ind) return;
  // Het getal op het scherm: pedaal vanaf de rust, tank gedempt — dezelfde
  // regel als Overzicht, Slim en de basismeter (PLToon). De energiering
  // rekent zelf met de ruwe waarde (energie()).
  val=PLToon.waarde(pid, val);
  // De schil krijgt toeren, snelheid en gas mee voor de kleur en de scènes
  if(SCHIL.indexOf(p.stijl)>=0 && window.PLHyperlane && typeof PLHyperlane.voed==='function') PLHyperlane.voed(pid, val, st);
  p.plekken.forEach(function(x){
    if(ind.plekken[x.rol]!==pid) return;
    // De energiering is geen ruwe pedaalwaarde: die zet energie().
    if(x.soort==='energie' || x.soort==='afgeleid') return;
    // In de eigen eenheid (PLToon.omgerekend); het oordeel `st` bleef op de ruwe waarde.
    const w=ind.weergave && ind.weergave[x.rol], vx=w ? PLToon.omgerekend(val, w) : val;
    // Klassiek: het werkgebied rekent met de ruwe waarde in de eenheid van de
    // keten, nooit met een omgerekende of een met de hand gekozen sensor.
    if(p.stijl==='klassiek' && window.PLWerkgebied && x.keten.indexOf(pid)>=0)
      PLWerkgebied.voed(x.rol, val, Date.now(), x.rol==='toeren' ? x.hi : 0);
    const d=deel(vx, x.lo, x.hi);
    // De ring van het toerental: 0–8000, op een diesel 0–6000 (#393), net
    // als de schaal van de basismeter.
    // Een stand (aan/uit, versnelling) als woord, zolang er geen eigen weergave op zit.
    const t=(x.evTekst && motorStil()) ? x.evTekst : ((!w && typeof standTekst==='function' && standTekst(val, pid)) || tekst(vx, x.dec));
    // In een buis staat de eenheid achter het getal (90°); elders heeft hij een eigen vakje.
    zetTekst('vpf-w-'+x.rol, x.soort==='thermo' && t!=='—' ? t+x.eenheid : t);
    const f=el('vpf-f-'+x.rol), plek=el('vpf-p-'+x.rol);
    if(plek){ plek.classList.remove('warn','danger','oud'); if(st==='warn' || st==='danger') plek.classList.add(st); }
    // Telemetrie: de tekening draait of schuift met de waarde zelf, begrensd.
    if(x.soort==='schuif' || x.soort==='draai' || x.soort==='kantel' || x.soort==='gx' || x.soort==='gy'){ telBij(x, vx); return; }
    // Hyperlane tekent zelf, vloeiend: hier alleen de waarde doorgeven.
    // Hyperlane tekent zelf; een vervangen plek telt alleen als getal, niet als
    // gas, koelwater of snelheid in de scènes (27-10-2026).
    if(x.soort==='hyper'){ if(window.PLHyperlane) PLHyperlane.zet(x.rol, vx, st, !!(ind.vervang && ind.vervang[x.rol]) || !!(w && w.factor) || !!x.eigenRing); return; }
    if(x.soort==='beeld'){ if(window.PLVisBeeld) PLVisBeeld.zet(x.rol, x.ruw ? val : vx, st); return; }
    if(!f) return;
    const v=d===null ? 0 : d;
    if(x.soort==='thermo' || x.soort==='staand') f.style.height=v.toFixed(1)+'%';
    else if(x.soort==='balk') f.style.width=v.toFixed(1)+'%';
    else if(x.soort==='midden'){
      // Vanuit het midden: links van 50% is negatief (rijker), rechts positief.
      const a=Math.min(v,50), b=Math.max(v,50);
      f.style.left=a.toFixed(1)+'%'; f.style.width=(b-a).toFixed(1)+'%';
    }
    else if(x.soort==='lambda') f.style.left=v.toFixed(1)+'%';
    else if(x.soort==='segment'){ const n=String(Math.round(v/100*SEG)); if(f.getAttribute('data-n')!==n) f.setAttribute('data-n', n); }
    else if(x.soort==='ring') f.setAttribute('stroke-dasharray', (v*0.75).toFixed(1)+' 100');
  });
  if(p.stijl==='klassiek') klassiekTeken(p, Date.now());
}
function klem(v, lo, hi){ const n=Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : 0; }
/* De G-cirkel (#407, 06-10-2026).
   • Zij-G volgt het GEVOEL: rechts sturen duwt je lijf naar links, dus gaat
     de stip naar links. TL04 zelf meet de kracht op de auto (rechts = +) en
     blijft zo; alleen de tekening draait om. Lengte-G heeft dat verschil
     niet: optrekken drukt je in de stoel, en de stip gaat omhoog.
   • Het piekballetje blijft G_PIEK_MS staan op de grootste afstand tot het
     midden, zodat je een hard rem- of stuurmoment ziet zonder op het scherm
     te blijven kijken. Daarna, of bij Nulstellen, valt het terug. */
const G_PIEK_MS = 3000;
let _gNu = { x:0, y:0 }, _gPiek = null;
/* Puur. `piek` = {x,y,t} of null; x = zij-G, y = lengte-G, in g. */
function gPiek(piek, x, y, t){
  if(!piek || t-piek.t > G_PIEK_MS || Math.hypot(x, y) >= Math.hypot(piek.x, piek.y)) return { x:x, y:y, t:t };
  return piek;
}
/* Het lichtspoor: de punten van de laatste G_SPOOR_MS. Puur. */
const G_SPOOR_MS = 1500, G_MAX_PAUZE_MS = 15*60*1000;
let _gHist = [], _gMax = null;
function gSpoorBij(hist, x, y, t){
  const h=(hist||[]).filter(function(q){ return t-q.t<=G_SPOOR_MS; });
  h.push({ x:x, y:y, t:t });
  return h;
}
function gSpoorPunten(hist){ return (hist||[]).map(function(q){ const g=gPunt(q.x, q.y); return g.cx+','+g.cy; }).join(' '); }
/* De hoogste uitslag per richting van deze rit, in g. Een kwartier zonder
   meting is een nieuwe rit (dezelfde pauze als het scorebord). Puur. */
function gMax(m, x, y, t){
  const o=(!m || t-m.t>G_MAX_PAUZE_MS) ? { voor:0, rem:0, rechts:0, links:0, t:t } : Object.assign({}, m, { t:t });
  if(y>0) o.voor=Math.max(o.voor, y); else o.rem=Math.max(o.rem, -y);
  if(x>0) o.rechts=Math.max(o.rechts, x); else o.links=Math.max(o.links, -x);
  return o;
}
/* In px: 1 g = 80 px (de buitenste ring). Zij-G gespiegeld, zie boven. */
function gPunt(x, y){ return { cx:(100-x*80).toFixed(1), cy:(100-y*80).toFixed(1) }; }
function gTeken(){
  const s=el('vpf-f-gstip'), pk=el('vpf-f-gpiek');
  const nu=gPunt(_gNu.x, _gNu.y);
  if(s){ s.setAttribute('cx', nu.cx); s.setAttribute('cy', nu.cy); }
  if(!pk) return;
  const weg=!_gPiek || Math.hypot(_gPiek.x-_gNu.x, _gPiek.y-_gNu.y) < 0.05;
  if(!weg){ const p=gPunt(_gPiek.x, _gPiek.y); pk.setAttribute('cx', p.cx); pk.setAttribute('cy', p.cy); }
  pk.classList.toggle('weg', weg);
  const sp=el('vpf-f-gspoor'); if(sp) sp.setAttribute('points', gSpoorPunten(_gHist));
  zetTekst('vpf-g-tot', tekst(Math.hypot(_gNu.x, _gNu.y), 2)+' g');
  ['voor','rem','rechts','links'].forEach(function(k){
    const v=_gMax ? _gMax[k] : 0;
    zetTekst('vpf-g-max-'+k, v>=0.05 ? tekst(v, 2) : '—');
  });
}
function gWis(){ _gNu={ x:0, y:0 }; _gPiek=null; _gHist=[]; _gMax=null; gTeken(); }
try{ if(typeof window.addEventListener==='function') window.addEventListener('pl:telemetrie-genuld', gWis); }
catch(e){ console.warn('PLVisProfiel: Nulstellen wist het piekballetje niet', e); }
function telBij(x, val){
  if(x.soort==='gx' || x.soort==='gy'){
    if(x.soort==='gx') _gNu.x=klem(val, x.lo, x.hi); else _gNu.y=klem(val, x.lo, x.hi);
    const nu=Date.now();
    _gPiek=gPiek(_gPiek, _gNu.x, _gNu.y, nu);
    _gHist=gSpoorBij(_gHist, _gNu.x, _gNu.y, nu);
    _gMax=gMax(_gMax, _gNu.x, _gNu.y, nu);
    gTeken();
    return;
  }
  const f=el('vpf-f-'+x.rol); if(!f) return;
  const v=klem(val, x.lo, x.hi);
  // Horizon: neus omhoog = de horizon zakt (3 px per graad); rechts omlaag =
  // de horizon draait linksom. Offroad: de auto kantelt zelf, met het teken
  // van de tekening (van opzij wijst de neus naar rechts).
  if(x.soort==='schuif') f.setAttribute('transform', 'translate(0 '+(v*3).toFixed(1)+')');
  else if(x.soort==='draai') f.setAttribute('transform', 'rotate('+(-v).toFixed(1)+' 100 100)');
  else f.setAttribute('transform', 'rotate('+((x.teken||1)*v).toFixed(1)+' 100 112)');
}
/* Het woord in het midden van de energieweergave. Puur. `res` = de uitkomst
   van PLAandrijving, `stand` = vermogenStand() uit pidlane-visueel.js.
   Laden wint: dat is het moment waar een hybride om draait. "Motor" en niet
   "Hybride" als de motor draait: of de accu dan meehelpt, ziet standaard-OBD
   niet, en een woord dat iets beweert wat niet gemeten is hoort hier niet. */
const TOESTAND_TEKST = { ACCU_RIJDT:'EV', ZEILEN:'Zeilt', DRAAIT_RIJDT:'Motor', DRAAIT_STIL:'Motor', START:'Start',
                         STARTSTOP:'Stil', UIT_VOOR_START:'Stil' };
/* Met een rijbeeld (PLAandrijving.beweging, #717) beslist dat: één
   gestabiliseerd oordeel. Zonder rijbeeld het oude gedrag. */
const BEELD_TEKST = { ev:'EV', motor:'Motor', zeilen:'Zeilt', laden:'Laden', start:'Start', stil:'Stil', onbekend:'—' };
function toestandTekst(res, stand, beeld){
  if(beeld && BEELD_TEKST[beeld]) return BEELD_TEKST[beeld];
  if(stand && stand.laden) return 'Laden';
  const t=res && res.toestand;
  return (t && TOESTAND_TEKST[t]) || '—';
}
/* De energiering en het midden bijwerken. Eén ring, twee betekenissen: blauw
   gevuld met de vraag, of groen gevuld met het laden. */
/* De tekst van een afgeleide tegel. Puur. */
function tegelTekst(rol, extra){
  const e=extra||{};
  if(rol==='aandeel') return (typeof e.aandeel==='number') ? String(Math.round(e.aandeel)) : '—';
  if(rol==='versn'){
    if(typeof e.versnelling!=='number' || !isFinite(e.versnelling)) return '—';
    const v=Math.max(-99, Math.min(99, e.versnelling));
    return (v>0.04 ? '+' : '')+tekst(v, 1);
  }
  if(rol==='bereik') return (e.bereik && typeof e.bereik.totaal==='number') ? tekst(e.bereik.totaal, 0) : '—';
  return '—';
}
/* `extra` = {aandeel, versnelling, bereik:{totaal, brandstof, elektrisch}}. */
function energie(id, ind, stand, res, extra){
  const p=voorInd(id, ind);
  if(!p || !p.plekken || !plekVan(p, 'energie')) return;
  const f=el('vpf-f-energie'), g=el('vpf-p-energie');
  const v=!stand || stand.leeg ? 0 : (stand.laden ? stand.laad : stand.vraag);
  if(f) f.setAttribute('stroke-dasharray', (Math.max(0, Math.min(100, v))*0.75).toFixed(1)+' 100');
  if(g){ g.classList.toggle('laden', !!(stand && stand.laden)); g.classList.toggle('leeg', !stand || stand.leeg); }
  zetTekst('vpf-w-energie', stand ? stand.tekst : '—');
  const t=toestandTekst(res, stand, extra && extra.beeld), m=el('vpf-w-toestand');
  if(p.stijl==='beeld' && window.PLVisBeeld) PLVisBeeld.energie(stand, Object.assign({}, extra, { elektrisch:elektrisch(ind.motor), woord:t }));
  zetTekst('vpf-w-toestand', t);
  if(m) m.setAttribute('data-t', t);
  ['aandeel','versn','bereik'].forEach(function(r){ zetTekst('vpf-w-'+r, tegelTekst(r, extra)); });
  // Het bereik vertelt waar het uit bestaat; zonder tankinhoud zegt hij hoe je hem krijgt.
  const b=extra && extra.bereik, bp=el('vpf-p-bereik');
  if(bp) bp.setAttribute('title', b
    ? 'Brandstof '+(b.brandstof===null ? '— (vul de tankinhoud in bij Mijn voertuigen)' : b.brandstof+' km')+
      ', accu '+(b.elektrisch===null ? 'nog niet geleerd (rijd een stuk op de accu)' : b.elektrisch+' km')
    : 'Bereik: vul de tankinhoud in bij Mijn voertuigen, en rijd een stuk op de accu');
}

/* Dof zetten wat oud is. `oud(pid)` komt uit pidlane-visueel.js. */
function dof(id, ind, oud){
  const p=voorInd(id, ind);
  if(!p || !p.plekken || !ind) return;
  let losTeller=0;
  p.plekken.forEach(function(x){
    const pid=ind.plekken[x.rol], e=el('vpf-p-'+x.rol);
    if(!e || !pid) return;
    e.classList.toggle('oud', !!oud(pid));
    // Telefoon niet vast in de houder: telt niet mee, dus heel dof (06-10-2026).
    let l=false;
    try{ l=!!(window.PLTelemetrie && window.PLTelemetrie.los(pid)); }catch(err){ console.warn('PLVisProfiel: PLTelemetrie.los', err); }
    e.classList.toggle('los', l);
    if(l) losTeller++;
  });
  const h=el('vpf-tel-los'); if(h) h.classList.toggle('aan', losTeller>0);
}
function pids(ind){
  const s=new Set();
  if(ind) Object.keys(ind.plekken).forEach(function(k){ if(ind.plekken[k]) s.add(ind.plekken[k]); });
  return s;
}

window.PLVisProfiel = {
  PROFIELEN:PROFIELEN, RONDE:RONDE, ronde:ronde, SEG:SEG, SLEUTEL:SLEUTEL, SCHIL:SCHIL,
  zoek:zoek, voor:voor, geldig:geldig, plekkenVan:plekkenVan, volgende:volgende, vorige:vorige, lees:lees, bewaar:bewaar,
  standaard:standaard, energie:energie, toestandTekst:toestandTekst, tegelTekst:tegelTekst,
  indeling:indeling, ketens:ketens, deel:deel, tekst:tekst, html:html, bij:bij, dof:dof, pids:pids,
  STANDEN:STANDEN, STAND_NAAM:STAND_NAAM, STROOK:STROOK, strookRollen:strookRollen, inStand:inStand,
  KEUZE_SLEUTEL:KEUZE_SLEUTEL, keuzes:keuzes, zetKeuze:zetKeuze, ketenVan:ketenVan, voorInd:voorInd, weergaveVelden:weergaveVelden, nulstellen:nulstellen, kortVan:kortVan, cockpitHtml:cockpitHtml, TEMP_ROLLEN:TEMP_ROLLEN,
  klassiekTeken:klassiekTeken, KL_MS:KL_MS,
  G_PIEK_MS:G_PIEK_MS, gPiek:gPiek, gPunt:gPunt, gWis:gWis, G_SPOOR_MS:G_SPOOR_MS, G_MAX_PAUZE_MS:G_MAX_PAUZE_MS, gSpoorBij:gSpoorBij, gSpoorPunten:gSpoorPunten, gMax:gMax
};
})();
