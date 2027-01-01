#!/data/data/com.termux/files/usr/bin/bash
# ══════════════════════════════════════════════════════════════════
# plmutate.sh — de tegenproef onder plcheck.sh
# ──────────────────────────────────────────────────────────────────
# WAAROM DIT BESTAAT
#
# `plcheck.sh` meldt "65 stuks, allemaal exit 0". Dat is een uitspraak over
# hoeveel tests er GEDRAAID zijn, niet over wat ze zouden merken. Op
# 02-09-2026 is dat verschil gemeten: vier plausibele fouten in de meetketen
# — een off-by-one in de header-echo van parsePID, de harde fysieke limiet
# uitgezet, de NO DATA-poort van de waakronde open, en het oordeel over
# onbekende sensoren omgedraaid — en de volledige reeks bleef groen, met
# "Alles goed — veilig om te committen" eronder.
#
# De werkregel in CLAUDE.md zegt het al voor gewone tests: *een controle
# zonder tegenproef telt niet — bouw de fout na en laat zien dat de test dán
# rood wordt.* Dit script past diezelfde regel toe op de gate zelf.
#
# HOE HET WERKT
# Elke regel in de tabel hieronder is één nagebouwde fout: een bestand, een
# stuk tekst dat vervangen wordt, en de test die daarvan rood hoort te
# worden. Het script zet de fout erin, draait die ene test, verwacht exit 1,
# en zet het bestand daarna terug.
#
# Exit 0 = elke nagebouwde fout is gevangen.
# Exit 1 = er is een fout doorheen gekomen (die test dekt minder dan hij lijkt),
#          of een anker paste niet meer en die fout is dus niet eens nagebouwd.
#
# WANNEER JE HEM DRAAIT
# Niet bij elke commit — `plcheck.sh` blijft de poort vóór het committen.
# Draai hem als je een test toevoegt of verbouwt, en als je wilt weten of
# een groene reeks nog iets betekent.
#
# EEN MUTATIE TOEVOEGEN
# Neem een fout die je écht had kunnen maken, geen kunstmatige. De vraag is
# niet "kan ik deze code stukmaken" maar "welke stille fout hoort gevangen
# te worden". Zet de vervangtekst tussen @@ en houd hem uniek in het bestand.
#
# Draaien:  bash plmutate.sh                      (vanuit de repo-root)
#           bash plmutate.sh ~/PidLane
#           bash plmutate.sh . --sinds origin/main   alleen wat je branch raakte
#           bash plmutate.sh . --parallel 4          vier tegelijk (standaard:
#                                                    het aantal kernen, hoogstens 4)
#           bash plmutate.sh . --deel 2/4            het tweede kwart (CI-matrix)
#
# SNELLER SINDS 29-09-2026. De tabel telde 732 mutaties en een volledige run
# duurde zo'n 16 minuten. De tijd zat bijna helemaal in de 49 mutaties op een
# browserproef: elk daarvan start Chromium en de hele app (15–20 s), terwijl
# de 683 op een node-test samen twee à drie minuten kosten. Twee dingen:
#
#   --parallel N  elke werker krijgt een eigen `git worktree` van HEAD en pakt
#                 de volgende mutatie uit een gedeelde rij. Jouw werkmap wordt
#                 dus nooit meer aangeraakt, ook niet halverwege een Ctrl-C.
#                 De uitvoer blijft in tabelvolgorde. De browserproeven kunnen
#                 naast elkaar: plbrowser.js kiest zelf een vrije poort en een
#                 eigen profielmap.
#   --sinds REF   alleen de mutaties waarvan het bronbestand of de test sinds
#                 de splitsing met REF veranderde, plus de tabelregels die er
#                 sindsdien bij kwamen of veranderden. Dat is de vraag die je
#                 lokaal hebt: vangt mijn test iets? Het is GEEN vervanging van
#                 de volle run — een wijziging in bestand A kan een test op
#                 bestand B stil stukmaken, en dat ziet alleen de volle run.
#                 Daarom draait CI hem altijd helemaal, en zegt een deelrun dat
#                 in zijn laatste regel.
#   --deel K/N    (14-10-2026) alleen het K-de van N stukken. Voor CI: de volle
#                 tabel duurde daar 14 minuten op één runner, en N runners naast
#                 elkaar delen dat door N. Samen dekken de N delen de tabel
#                 precies één keer. Browser- en node-mutaties worden elk apart
#                 om en om verdeeld, anders kan één deel alle trage krijgen.
# ══════════════════════════════════════════════════════════════════

REPO=""; SINDS=""; PARALLEL=""; DEEL=""
while [ $# -gt 0 ]; do
  case "$1" in
    --sinds)      SINDS="$2"; shift 2 ;;
    --sinds=*)    SINDS="${1#*=}"; shift ;;
    --parallel|-j) PARALLEL="$2"; shift 2 ;;
    --parallel=*) PARALLEL="${1#*=}"; shift ;;
    --deel)       DEEL="$2"; shift 2 ;;
    --deel=*)     DEEL="${1#*=}"; shift ;;
    -*)           echo "Onbekende optie: $1 (bekend: --sinds REF, --parallel N, --deel K/N)"; exit 2 ;;
    *)            REPO="$1"; shift ;;
  esac
done
[ -n "$REPO" ] || REPO="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$REPO" && pwd)"
PUB="$REPO/public"
[ -d "$PUB" ] || { echo "Geen public/ in $REPO"; exit 2; }

ROOD=$'\033[31m'; GROEN=$'\033[32m'; GEEL=$'\033[33m'; GRIJS=$'\033[90m'; UIT=$'\033[0m'

# ── De tabel ──────────────────────────────────────────────────────
# bestand @@ zoek @@ vervang @@ test @@ omschrijving
# Het bestandspad is relatief aan de repo-root.
MUTATIES=(
"public/pidlane-bt.js@@  if(!b || b.bron!=='gemeten' || !/^[0-9A-F]{2}$/@@  if(!b || b.bron==='standaard' || !/^[0-9A-F]{2}$/@@test-verbindprofiel.js@@het geheugen neemt een bijgestuurde ATST over als bodem: de ratel van #414, de CX-5 op 1020 ms"
"public/pidlane-bt.js@@      prof.verbind=plVerbindVoorGeheugen(this.profiel, this._gemeten, prof.verbind);@@      prof.verbind=JSON.parse(JSON.stringify(this.profiel));@@test-verbindprofiel.js@@het geheugen bewaart de bijgestuurde ATST in plaats van de koude meting — #414"
"public/pidlane-bt.js@@  v.st = gemeten ? Object.assign({}, gemeten) : { hex:ST_STANDAARD_HEX, bron:'standaard' };@@@@test-verbindprofiel.js@@het geheugen krijgt de ATST van de sessie mee in plaats van de meting — #414"
"public/pidlane-bt.js@@  if(!(gemeten && gemeten.bron==='gemeten') && vorig && vorig.st && vorig.st.bron==='gemeten') return JSON.parse(JSON.stringify(vorig));@@@@test-verbindprofiel.js@@een verbinding zonder meting wist de vorige meting uit het geheugen — #414"
"public/pidlane-diagbundel.js@@const ds=idx+hdr.length;@@const ds=idx+hdr.length-2;@@test-parser.js@@parsePID slaat de header-echo één byte te vroeg over"
"public/pidlane-diagbundel.js@@  if(idx<0) return null;\n  const ds=idx+hdr.length;@@  const ds=idx<0?4:idx+hdr.length;@@test-parser.js@@een weigering van de auto (7F0111) wordt een meetwaarde: koelwater -23 °C (#820)"
"public/pidlane-diagbundel.js@@  return /^7F(01|21|22)[0-9A-F]{2}/i.test(@@  return /^7F(05)[0-9A-F]{2}/i.test(@@test-pollritme.js@@een weigering telt als gemiste vraag en rekt de wachttijd van de adapter op (#820)"
"public/pidlane-diagbundel.js@@if(/[0-9A-Fa-f]\s*:/.test(line)){@@if(false){@@test-parser.js@@de batch-splitser ziet de framemarkers niet meer"
"public/pidlane-datalog.js@@if(lim&&(rawVal<lim.min||rawVal>lim.max)){@@if(false){@@test-parser.js@@laag 1 laat fysiek onmogelijke waarden door"
"public/pidlane-data.js@@  '012E': 'spoelklep stationair dicht',@@  '012X': 'spoelklep stationair dicht',@@test-healthherziening.js@@een dichte spoelklep stationair heet weer waarschijnlijk niet aanwezig (#585)"
"public/pidlane-data.js@@'0105':{min:-40,max:215},@@'0105':{min:-400,max:2150},@@test-parser.js@@de harde limiet van koelwater is opgerekt"

# ── Laag 2+3 zijn op 10-09-2026 weggehaald (zie §11). Deze twee mutaties
# bouwen precies terug wat er weg is: de middeling over twee monsters, en het
# tegenhouden van een sprong op een traag signaal. Ze staan hier omdat het
# geen verzonnen fouten zijn — die code stond er tot vandaag, en een
# "voorzichtige" hand zet zoiets zo weer terug.
"public/pidlane-datalog.js@@  return Math.round(rawVal*100)/100;\n}@@  if(FILTERED_PIDS.has(pid)){ pidSmooth[pid]=(pidSmooth[pid]||[]).concat(rawVal).slice(-2); return Math.round(pidSmooth[pid].reduce((a,b)=>a+b,0)/pidSmooth[pid].length*100)/100; }\n  return Math.round(rawVal*100)/100;\n}@@test-parser.js@@de middeling van laag 3 is terug: de app slaat weer een waarde op die de sensor niet kan geven"
"public/pidlane-datalog.js@@  return Math.round(rawVal*100)/100;\n}@@  if(FILTERED_PIDS.has(pid)&&pidVals[pid]!=null&&Math.abs(rawVal-pidVals[pid])/Math.max(1e-6,(def?.max??255)-(def?.min??0))*100>35) return null;\n  return Math.round(rawVal*100)/100;\n}@@test-parser.js@@het spike-filter van laag 2 is terug: een echte sprong wordt weer als NO DATA geboekt"
"public/pidlane-waakronde.js@@if (/NO DATA|ERROR|UNABLE|STOPPED|SEARCHING|\?/i.test(s)) return false;@@if (false) return false;@@test-waakronde.js@@de waakronde leest een foutmelding als een antwoord"
"public/pidlane-waakronde.js@@const marge = (d.max - d.min) * 0.02;@@const marge = 0;@@test-waakronde.js@@de 2%-marge op het verwachte bereik is weg"
"public/pidlane-waakronde.js@@      if (r === null || r === undefined || !isFinite(r)) return { staat: 'stil', v: undefined, reden: 'antwoord zonder waarde' };@@@@test-waakronde.js@@een regelblok zonder waarde (016D met het bit uit) wordt weer een oranje 'buiten fysiek bereik'"
"public/pidlane-rijsituatie.js@@    'SB1':'Toyota','NMT':'Toyota','VNK':'Toyota',@@    'SB1':'Toyota',@@test-vinmerk.js@@een Corolla uit Turkije en een Yaris uit Frankrijk heten weer Onbekend merk (#588)"
"public/pidlane-rijsituatie.js@@    if(/^[1-5]/.test(vin)){@@    if(true){@@test-vinmerk.js@@de Noord-Amerikaanse positie-7-regel geldt weer overal: een Clio 2020 wordt 1990 (#617)"
"public/pidlane-rijsituatie.js@@    if(!isNaN(v)) w=((w||0)|v)>>>0;@@    if(!isNaN(v) && w===null) w=v>>>0;@@test-steunbits.js@@de discovery leest weer alleen de eerste ECU: 015B van de hybride-ECU valt weg (#586)"
"public/pidlane-rijsituatie.js@@    if(!isNaN(v)) w=((w||0)|v)>>>0;@@    if(!isNaN(v) && w===null) w=v>>>0;@@bproef-merken.js@@de discovery leest weer alleen de eerste ECU: de Toyota-hybride mist 015B (#586)"
"public/pidlane-rijsituatie.js@@_pidHealth[pid] = (h==='ok'||h==='twijfel'||h==='onzin'||h==='nodata') ? h : 'ok';@@_pidHealth[pid] = h;@@test-healthgate.js@@een onbekende sensor wordt uitgegrijsd in plaats van kiesbaar"
"public/pidlane-rijsituatie.js@@    if(k.has(p) || c===0 || som+c<=budget){@@    if(c===0 || som+c<=budget){@@test-pidmax.js@@max haalbaar laat de kern vallen op een trage adapter: geen toerental meer"
"public/pidlane-rijsituatie.js@@...(window.KERN_PIDS||[]), ...eigen, ...@@...(window.KERN_PIDS||[]), ...@@test-pidmax.js@@eigen PIDs krijgen geen voorrang meer en vallen als eerste weg bij max haalbaar"
"public/pidlane-rijsituatie.js@@1000/st.venGemMs*groep*@@1000/st.venGemMs*@@test-pidmax.js@@de live capaciteit vergeet de groep: een MX+ krijgt een derde van wat hij haalt"
"public/pidlane-rijsituatie.js@@if(ok===0 && geen<pids.length){@@if(false){@@test-healthgate.js@@de veiligheidsfallback van de gezondheidscheck staat uit"
"public/pidlane-rijsituatie.js@@const PL_STEUN_POGINGEN = 3;@@const PL_STEUN_POGINGEN = 1;@@test-beschikbaarheid.js@@een 0100 die één keer stil blijft kost weer heel blok 01–20"
"public/pidlane-rijsituatie.js@@    if(!verwacht && /NO DATA/i.test(laatste))@@    if(/NO DATA/i.test(laatste))@@test-beschikbaarheid.js@@een aangekondigd blok dat één keer NO DATA zegt wordt geloofd en valt weg"
"public/pidlane-rijsituatie.js@@    if(plBlokVerwacht(q, uitslag)) uit.push(b);@@    void 0;@@test-beschikbaarheid.js@@een onleesbare bitmap wordt niet meer per PID dichtgemeten"
"public/pidlane-rijsituatie.js@@'0180','01A0','01C0'];@@'0180','01A0'];@@test-beschikbaarheid.js@@01C0 (PIDs C1–E0) wordt weer nooit gevraagd"
"public/pidlane-rijsituatie.js@@  _steunbits = {};                                        // geen woord van een vorige auto laten staan\n  _steunNee = new Set();\n  const uitslag={};@@  _steunNee = new Set();\n  const uitslag={};@@test-beschikbaarheid.js@@de steunbits van de vorige auto blijven staan na een nieuwe discovery"
"public/pidlane-rijsituatie.js@@  erbij.forEach(p=>supportedPIDs.add(p));@@  void 0;@@test-beschikbaarheid.js@@het profiel kan tegen de steunbits weer alleen verwijderen: een gat blijft voorgoed"
"public/pidlane-rijsituatie.js@@      if(voorbij()) break;   // leeg@@      // leeg@@test-beschikbaarheid.js@@een sensorcheck die zijn verbinding verliest keurt de sensor af (#815)"
"public/pidlane-rijsituatie.js@@if(!_healthAbort && herkans.length && !isStil()){@@if(false){@@test-beschikbaarheid.js@@de gezondheidscheck geeft een trage sensor geen tweede kans: sessie lang grijs"
"public/pidlane-rijsituatie.js@@sendCmd((typeof pidCmd==='function')?pidCmd(pid,false):pid, 3000)@@sendCmd((typeof pidCmd==='function')?pidCmd(pid,true):pid, 1500)@@test-beschikbaarheid.js@@de herkansing stelt dezelfde snelle vraag die net al mislukte"
"public/pidlane-rijsituatie.js@@.filter(p=>_pidHealth[p]==='nodata'||_pidHealth[p]==='onzin');@@.filter(p=>true);@@test-beschikbaarheid.js@@de herkansing bij een profiel-start vraagt ook wat al ok was"

# ── De twee vensters bij de achtergrondgereedschappen. Zes fouten die je in
# een scherm maakt zonder dat iemand het ziet: een balkje staat altijd ergens,
# een grafiek ziet er altijd uit als een grafiek, en een zin met een getal
# erin leest als een meting. De VIN-mutatie staat er apart bij — dat is geen
# weergavefout maar een privacylek, en de enige regel hier die niet buigt.
"public/pidlane-waakvenster.js@@    var pos = Math.max(0, Math.min(1, frac)) * 100;@@    var pos = frac * 100;@@test-waakvenster.js@@de bereikmeter klemt niet meer: de marker schuift buiten zijn baan"
"public/pidlane-waakvenster.js@@    var frac = (v - d.min) / (d.max - d.min);@@    var frac = v / d.max;@@test-waakvenster.js@@de bereikmeter negeert de ondergrens en schaalt alles op max"
"public/pidlane-waakvenster.js@@        veh = { merk: vehicleInfo.merk || '', model: vehicleInfo.model || '',@@        veh = { vin: vehicleInfo.vin || '', merk: vehicleInfo.merk || '', model: vehicleInfo.model || '',@@test-waakvenster.js@@de VIN lekt ruw mee in de waakronde-export"
"public/pidlane-bulkvenster.js@@      var lo = blok[0], hi = blok[0];@@      var lo = blok[0], hi = blok[0]; if (1) { uit.push(blok[0]); continue; }@@test-bulkvenster.js@@het uitdunnen pakt elke n-de meting en eet de koelwaterpiek op"
"public/pidlane-bulkvenster.js@@      } else gatLoop = 0;@@      } else { }@@test-bulkvenster.js@@het langste gat wordt nooit teruggezet en telt de hele rit door"
"public/pidlane-bulkvenster.js@@  var MIN_KLIMREGELS = 50;@@  var MIN_KLIMREGELS = 0;@@test-bulkvenster.js@@de klimvergelijking meldt een verschil uit een handvol regels"

# ── De bestandsnaam (#207). Vier fouten die je maakt in code die een mens laat
# typen: de verbodenlijst vergeten, de terugval vergeten, de extensie dubbel
# laten staan, en de lengte niet afkappen. Alle vier leveren een bestand op dat
# niet opent of niet terug te vinden is, en geen van vier geeft een foutmelding.
"public/pidlane-export.js@@  if (!/[a-z0-9]/i.test(t)) return terugval;@@  if (false) return terugval;@@test-export.js@@een leeggetypte bestandsnaam levert een bestand zonder naam op"
"public/pidlane-export.js@@  t = t.slice(0, 80).replace(/[. ]+$/, '').trim();@@  t = t.trim();@@test-export.js@@een geplakte alinea wordt een bestandsnaam van vierhonderd tekens"
"public/pidlane-export.js@@  t = t.replace(/\.(txt|pdf)$/i, '');@@  t = t;@@test-export.js@@een zelf getypte extensie blijft staan en het bestand heet rapport.txt.txt"
"public/pidlane-export.js@@  t = t.replace(/^\.+/, '');@@  t = t;@@test-export.js@@een naam die met een punt begint blijft een verborgen bestand"
"public/pidlane-archief.js@@sluit:'window._srCtxDismiss&&window._srCtxDismiss()'@@sluit:'srCtxSkip.click()'@@bproef-checkpaginas.js@@het kruisje van de vragen vooraf start alsnog een betaalde analyse"
"public/pidlane-archief.js@@  if(a.bus&&!_srBusKlaar()){@@  if(false){@@test-rapportaanvraag.js@@een meetrapport start zonder adapter en hangt op de eerste busvraag"
"public/pidlane-archief.js@@start:()=>startChoice('check') },@@start:()=>PLOnderzoek.open({}) },@@test-rapportaanvraag.js@@Brede controle start een gewoon onderzoek dat om een klacht vraagt"
"public/pidlane-archief.js@@      _srAanvraagBlok()+\n@@@@test-rapportaanvraag.js@@de knop Rapport aanvragen staat niet meer in Rapporten"
"public/pidlane-archief.js@@  return PL_AANVRAAG.filter(a=>{ try{ return !!a.kan(); }@@  return PL_AANVRAAG.filter(a=>{ try{ return true; }@@test-rapportaanvraag.js@@een rapport waarvan de module niet geladen is staat er toch, en de knop gooit een fout"
"public/pidlane-export.js@@  if (!k.ok) throw new Error(_keuringTekst(k));@@  if (false) throw new Error(_keuringTekst(k));@@test-export.js@@een rapport met NaN of grens 0–0 wordt toch een PDF voor de klant (29-10-2026)"
"public/pidlane-export.js@@  { re: /\\b(NaN|undefined|Infinity)\\b/,@@  { re: /\\b(NaN)\\b/,@@test-export.js@@\"undefined\" gaat als woord in een klantrapport"
"public/pidlane-export.js@@  { re: /grens (-?\\d+(?:[.,]\\d+)?)\\s?[–-]\\s?\\1(?![\\d.,])/,@@  { re: /grens nooit/,@@test-export.js@@een grens van 0 tot 0 gaat weer als oordeel het rapport in (Mazda 5)"
"public/pidlane-export.js@@  if (!keuring.ok) { _weiger(keuring); return false; }\n  const blob@@  const blob@@test-export.js@@Mijn voertuigen → PDF slaat de keuring over en de klant krijgt kapotte data"
"public/pidlane-export.js@@    if (_PDF_VERTAAL[c] !== undefined) { uit += _PDF_VERTAAL[c]; continue; }@@@@test-export.js@@het minteken valt weg of wordt een \" in de PDF"
"public/pidlane-export.js@@  const proza = o.proza != null ? !!o.proza : /^=== .+ ===\\s*$/m.test(String(tekst || ''));@@  const proza = false;@@test-export.js@@het klantrapport is weer een courier-dump met === erin"
"public/pidlane-rapport.js@@      if (k.redenen.length) throw@@      if (false) throw@@test-export.js@@het AI-, aankoop- of accurapport tekent NaN in een tabelcel"

# ── De km-check (PLKm). Zes fouten die je écht kunt maken in een module die
# uit vier bytes een oordeel over fraude trekt: de schaal verkeerd vastzetten,
# het fysieke bereik loslaten, het verschil niet meer wegen, de speling
# oprekken, het patroon omdraaien, en de adapter op één stuurapparaat laten
# staan. Die laatste is de stilste: de check klopt, en de rést van de app
# krijgt daarna niets meer terug.
"public/pidlane-kmcheck.js@@      if (binnen.length === 1) {@@      if (binnen.length >= 1) {@@test-kmcheck.js@@het anker zet een schaal vast terwijl beide lezingen passen"
"public/pidlane-kmcheck.js@@plausibel: km >= CFG.kmMin && km <= CFG.kmMax@@plausibel: true@@test-kmcheck.js@@de fysieke grens aan een tellerstand staat uit, dus geen enkele schaal valt af"
"public/pidlane-kmcheck.js@@      if (groepen.length >= 2 && verschil > tol) {@@      if (false) {@@test-kmcheck.js@@twee stuurapparaten die elkaar tegenspreken leveren geen bevinding op"
"public/pidlane-kmcheck.js@@    return Math.max(CFG.tolVastKm, Math.round(hoogste * CFG.tolPct));@@    return Math.max(CFG.tolVastKm, Math.round(hoogste * CFG.tolPct * 100));@@test-kmcheck.js@@de speling tussen twee stuurapparaten is honderd keer zo ruim"
"public/pidlane-kmcheck.js@@        if (TELLERGROEPEN[laagste.groep] && !TELLERGROEPEN[hoogste.groep]) {@@        if (TELLERGROEPEN[hoogste.groep] && !TELLERGROEPEN[laagste.groep]) {@@test-kmcheck.js@@het patroon van een teruggedraaide teller staat omgekeerd"
"public/pidlane-kmcheck.js@@      try { await sendCmd('ATSH7DF', CFG.atTimeoutMs); }@@      try { if (0) await sendCmd('ATSH7DF', CFG.atTimeoutMs); }@@test-kmcheck.js@@de adapter blijft op het laatste stuurapparaat staan"
"public/pidlane-kmcheck.js@@      var n = h.indexOf('7F' + vraagSid);@@      var n = h.indexOf('7F' + kop.slice(0, 2));@@test-kmcheck.js@@een geweigerde identifier wordt niet als weigering herkend"

# ── De kaartmaker (PLKaart) en de laag eronder. Geen verzonnen fouten: dit
# zijn precies de vier die elke vorige scan lieten mislukken, plus de twee
# die test-kaart.js bij zijn eerste run zelf vond. Ze staan hier zodat ze
# niet nog een keer stilletjes terug kunnen komen.
"public/pidlane-kaart.js@@      await stuur('ATH1', CFG.atTimeoutMs);      // DE belangrijkste regel van dit bestand@@      await stuur('ATH0', CFG.atTimeoutMs);      // DE belangrijkste regel van dit bestand@@test-kaart.js@@de headers staan uit: een antwoord is weer anoniem"
"public/pidlane-kaart.js@@        if ((p & 0xF0) === 0x20) uit += fr.slice(2);@@        if ((p & 0xF0) === 0x20) uit += fr;@@test-kaart.js@@de ISO-TP-teller gaat als databyte mee en verschuift elk lang antwoord"
"public/pidlane-kaart.js@@        if (nr % 0x20 === 0) continue;@@        if (false) continue;@@test-kaart.js@@de bitmap-PID zelf wordt als datapunt geteld"
"public/pidlane-kaart.js@@    if (LEZEND.indexOf(sid) < 0) return { mag: false, reden: 'service ' + sid + ' staat niet op de leeslijst' };@@    if (false) return { mag: false, reden: 'service ' + sid + ' staat niet op de leeslijst' };@@test-kaart.js@@de leeslijst beslist niet meer: een onbekende service mag de bus op"
"public/pidlane-kaart.js@@      var herstel = ['ATSH' + (K.bits === 29 ? '18DB33F1' : '7DF'), 'ATCRA', 'ATH0', 'ATAT1', @@      var herstel = ['ATCRA']; void [@@test-kaart.js@@de adapter blijft na de scan in scanstand staan"
"public/pidlane-kaart.js@@        if (!levend) throw new Error('verbinding weg: ATI gaf twee keer niets terug');@@        if (false) throw new Error('verbinding weg: ATI gaf twee keer niets terug');@@test-kaart.js@@een dode adapter wordt niet meer opgemerkt: de scan draait door op niets"
"public/pidlane-kaart.js@@          for (var di = 0; di < tredeDids.length && !_stop; di++) {@@          for (var di = 0; di < tredeDids.length; di++) {@@test-kaart.js@@de stopknop doet niets meer tijdens de DID-sweep"
"public/pidlane-bt.js@@  if(window._plScanActief) return;@@  if(false) return;@@test-elmpoort.js@@een scan telt zijn eigen lege antwoorden weer als een dode socket"
"public/pidlane-data.js@@    S.since=nu();\n    return true;@@    return true;@@test-busslot.js@@raak() vernieuwt niets: lang werk wordt weer als vastgelopen afgebroken"

# ── Wat de rit van 04-09-2026 op de CX-5 blootlegde. Achttien
# stuurapparaten, afgebroken na 171 s bij 193 van de 2944 identifiers op de
# eerste module — en het verslag zei van de zeventien andere "geen enkele
# identifier bestaat hier". Deze drie houden die lessen vast.
"public/pidlane-kaart.js@@      for (var ti = 0; ti < trap.length && !_stop; ti++) {@@      for (var ti = trap.length - 1; ti >= 0 && !_stop; ti--) {@@test-kaart.js@@de trap loopt achterstevoren: het speculatiefste blok gaat voor de identificatie"
"public/pidlane-kaart.js@@          m2.trede[trede.naam] = (gedaan >= tredeDids.length) ? 'volledig'@@          m2.trede[trede.naam] = 'volledig' || (gedaan >= tredeDids.length) ? 'volledig'@@test-kaart.js@@een afgebroken trede meldt zich als volledig afgezocht"
"public/pidlane-kaart.js@@        if (!antw.trim() || /\\?/.test(antw)) mislukt.push(@@        if (false) mislukt.push(@@test-kaart.js@@een geweigerd herstelcommando telt weer als geslaagd"
"public/pidlane-kaart.js@@            if (d.soort === 'geweigerd' && d.nrc === '78') {@@            if (false) {@@test-kaart.js@@\"antwoord volgt later\" wordt weer als weigering weggegooid"

# ── De ronde na de tweede rit (04-09, 13:43). De VIN stond vier keer rauw
# in het testrunlogboek — het derde VIN-pad uit §11, opnieuw geopend. En
# "waarvan 0 bewegend" stond er achttien keer terwijl de tweede pas nooit
# liep: niet-gemeten als gemeten, één laag hoger dan de vorige keer.
"public/pidlane-kaart.js@@    if (!tekst) return { bytes: hex, len: bytes.length };@@    if (true) return { bytes: hex, len: bytes.length };@@test-kaart.js@@de VIN-poort laat alles door: de ruwe VIN komt weer in de kaart"
"public/pidlane-kaart.js@@    return { bytes: null, len: bytes.length, vin: true, vinStaart: k.staart, vinId: k.id };@@    return { bytes: hex, len: bytes.length, vin: true, vinStaart: k.staart, vinId: k.id };@@test-kaart.js@@de VIN wordt gemaskeerd getoond maar tóch bewaard"
"public/pidlane-kaart.js@@          var herlezen = m.dids.filter(function (d) { return d.bytes2 != null; });@@          var herlezen = m.dids;@@test-kaart.js@@een niet-gedraaide tweede pas meldt zich als 0 bewegend"
"public/pidlane-kaart.js@@        if (keuze && keuze.indexOf(m.rx) < 0) { m.didOvergeslagen = 'niet gevraagd@@        if (false) { m.didOvergeslagen = 'niet gevraagd@@test-kaart.js@@een gerichte scan loopt alsnog alle stuurapparaten af"
"public/pidlane-kmcheck.js@@    if (sleutels.length > 1) {@@    if (false) {@@test-kmcheck.js@@twee verschillende voertuignummers in één auto leveren geen bevinding op"
"public/pidlane-kmcheck.js@@      if (uit.niveau === 'ok' || uit.niveau === 'onbevestigd') uit.niveau = 'let-op';@@      if (false) uit.niveau = 'let-op';@@test-kmcheck.js@@een blanco voertuignummer verdwijnt uit het oordeel"
"public/pidlane-kmcheck.js@@  var VIN_TEKENS = /^[A-HJ-NPR-Z0-9]{17}$/;@@  var VIN_TEKENS = /^[A-Z0-9]{17}$/;@@test-kmcheck.js@@de VIN-herkenning accepteert een O en een I, die in geen enkele VIN voorkomen"
"public/pidlane-kmcheck.js@@    return !!(laatste && laatste.vin && vin && laatste.vin === vin && laatste.niveau === 'kritiek');@@    return !!(laatste && laatste.niveau === 'kritiek');@@test-softwareoorzaak.js@@de km-check van een andere auto telt als VIN-afwijking voor deze (#426)"
# ── PLUds: foutcodes van alle stuurapparaten (UDS 0x19, 15-10-2026)
"public/pidlane-uds.js@@        try { await stuur(kop('7DF'), CFG.atTimeoutMs); }@@        try { }@@test-uds.js@@na de UDS-scan blijft de adapter op het laatste stuurapparaat staan"
"public/pidlane-uds.js@@  var ZELFDE_VANAF = 3;@@  var ZELFDE_VANAF = 99;@@test-uds.js@@een kloon geeft elk stuurapparaat weer dezelfde foutcode (#786)"
"public/pidlane-uds.js@@      if (van === rxVan(m.hdr)) continue;@@@@test-uds.js@@codes die echt van elk stuurapparaat komen heten onbetrouwbaar"
"public/pidlane-uds.js@@        try { await stuur('ATH0', CFG.atTimeoutMs); }@@        try { }@@test-uds.js@@na de afzendervraag blijven de headers aanstaan"
"public/pidlane-uitgebreid.js@@      if (cmd !== code && await probeer(@@      if (false && await probeer(@@test-mode21.js@@een stuurapparaat dat het antwoordcijfer niet verdraagt blijft NO DATA (#786)"
"public/pidlane-uitgebreid.js@@await sendCmd('ATAR', 1500);@@void 0;@@test-mode21.js@@een kloon blijft op het ontvangstfilter van de banden staan"
"public/pidlane-uitgebreid.js@@      if (++w.mis >= 2) w.op = true;@@@@test-mode21.js@@een zwijgend stuurapparaat kost elke ronde drie vragen"
"public/pidlane-uds.js@@      if (!w || isNaN(w) || !(st & FOUTBITS)) continue;@@      if (!w || isNaN(w)) continue;@@test-uds.js@@een record met status 0 telt weer als foutcode"
"public/pidlane-uds.js@@  var FOUTBITS = 0x01 | 0x02 | 0x04 | 0x08 | 0x20 | 0x80;@@  var FOUTBITS = 0xFF;@@test-uds.js@@\"test nog niet gedraaid\" telt weer als foutcode (Mazda: elf codes in beeld)"
"public/pidlane-foutcodes.js@@    if (u && Math.abs(u.tijd - s.tijd) < 30 * 60000) {@@    if (u) {@@test-uds.js@@een UDS-uitlezing van uren eerder komt onder de codes van nu"
"public/pidlane-foutcodes.js@@    if (u && Math.abs(u.tijd - s.tijd) < 30 * 60000) {@@    if (false) {@@test-uds.js@@het bewaarde foutcoderapport noemt de andere stuurapparaten niet"
"public/pidlane-uds.js@@    _laatste = res;@@@@test-uds.js@@de laatste UDS-uitlezing is nergens meer op te vragen"
"public/pidlane-mode06.js@@        registerSessionReport({ type: 'm06'@@        ({ type: 'm06'@@test-onderzoek.js@@een losse mode 06-uitlezing verdwijnt als het venster dicht gaat"
"public/pidlane-uds.js@@      v.style.cssText = 'display:flex;z-index:var(--z-modal-hoog,9800)@@      v.style.cssText = 'display:flex;z-index:9000@@bproef-panelen.js@@het stuurapparatenpaneel ligt weer onder Check mijn auto"
"public/pidlane-mode06.js@@      PLCheck.ov(v).classList.add('plc-boven');@@      PLCheck.ov(v).style.zIndex = '9000';@@bproef-panelen.js@@het mode 06-paneel ligt weer onder de topbalk en de onderbalk (15-10-2026)"
"public/pidlane-uds.js@@    if (body == null) return weiger ?@@    if (body == null) return false ?@@test-uds.js@@een weigering (7F 19 11) heet weer stilte"
"public/pidlane-uds.js@@  function rxVan(hdr) { return (parseInt(hdr, 16) + 8)@@  function rxVan(hdr) { return (parseInt(hdr, 16) + 0)@@test-uds.js@@het ontvangstfilter staat op het zendadres in plaats van adres + 8"
"public/pidlane-uds.js@@      if (!/^A?[68]$/i.test(res.protocol)) { res.nietCan = true; return; }@@@@test-uds.js@@op een bus zonder CAN wordt toch per adres gevraagd"
"public/pidlane-modulecmd.js@@  function schrijft(bytes) { return !dienst(bytes).lees; }@@  function schrijft(bytes) { return false; }@@test-modulecmd.js@@een schrijvend commando gaat zonder vraag en zonder poort (modulecmd)"
"public/pidlane-modulecmd.js@@'04': ['OBD foutcodes WISSEN', false]@@'04': ['OBD foutcodes WISSEN', true]@@test-modulecmd.js@@foutcodes wissen (04) telt als lezend (modulecmd)"
"public/pidlane-modulecmd.js@@    if (rpm >= 50) return@@    if (rpm >= 5000) return@@test-modulecmd.js@@met draaiende motor gaat een schrijvend commando toch weg (modulecmd)"
"public/pidlane-modulecmd.js@@        if (nrc === '78') return false;@@        if (false) return false;@@test-modulecmd.js@@7F .. 78 (bezig) telt als weigering (modulecmd)"
"public/pidlane-modulecmd.js@@    if (schrijvend && !(await vraag(@@    if (false && !(await vraag(@@test-modulecmd.js@@schrijvend zonder bevestiging (modulecmd)"
"public/pidlane-modulecmd.js@@          if (o.staat !== 'ok') { res.staat@@          if (o.staat === 'fout') { res.staat@@test-modulecmd.js@@een weigering stopt de reeks niet: na 7F 27 33 gaat 11 01 toch (modulecmd)"
"public/pidlane-modulecmd.js@@    if (!/^[0-9A-F]+$/.test(b)) return@@    if (false) return@@test-modulecmd.js@@AT-commando's komen door de keuring (modulecmd)"
"public/pidlane-modulecmd.js@@hdr: t.hdr, stappen: t.stappen.join(@@hdr: t.hdr, stappen: t.stappen.slice(1).join(@@test-modulecmd.js@@een sjabloon verliest zijn eerste stap (sessie) (modulecmd)"
"public/pidlane-modulecmd.js@@      if (res.staat === 'ok') y.bewezen = { datum: wanneer };@@      if (res.staat !== 'afgebroken') y.bewezen = { datum: wanneer };@@test-modulecmd.js@@een geweigerd recept telt als bewezen (modulecmd)"
"public/pidlane-modulecmd.js@@      if (buiten.length) { weg.push(@@      if (false) { weg.push(@@test-modulecmd.js@@een AI-voorstel met 27, 2E of 31 komt door de keuring (modulecmd)"
"public/pidlane-modulecmd.js@@      if (zeker !== 'hoog' && zeker !== 'middel') {@@      if (false) {@@test-modulecmd.js@@een AI-gok met zekerheid laag wordt een voorstel (modulecmd)"
"public/pidlane-modulecmd.js@@r('Transmissie', v.transmissie) +@@r('Transmissie', v.transmissie) + r('Kenteken', v.kenteken) +@@test-modulecmd.js@@het kenteken gaat mee in de AI-vraag (modulecmd)"
"public/pidlane-garage.js@@    tabs = tabs.filter(function (t) { return t[0] !== 'recepten' || receptenAan(); });@@    tabs = tabs.filter(function (t) { return true; });@@bproef-garage.js@@een klant ziet de tab Recepten met schrijvende modulecommando's"
"public/pidlane-rijsituatie.js@@if(q.status==='ok'){ ok++; updPID(pid,val); } else onzin++;@@updPID(pid,val);\n      if(q.status==='ok') ok++; else onzin++;@@test-healthherziening.js@@de gezondheidscheck stempelt de versheidsbron vóór het oordeel"
"public/pidlane-achtergrond.js@@if (tot - van < DREMPEL_MELDEN) return null;@@if (false) return null;@@test-achtergrond.js@@elke vensterwissel wordt als bevriezing geboekt"
"public/pidlane-data.js@@if(this._iemandWacht(naam)) return 0;@@@@test-busslot.js@@de pollus dringt weer voor: een wachter op het busslot verhongert"
"public/pidlane-data.js@@S.wacht=S.wacht.filter(w=>t-w.sinds < this.WACHT_MAX_MS);@@@@test-busslot.js@@een wachter die zijn beurt niet pakt gijzelt de bus voor altijd"
"public/pidlane-achtergrond.js@@sppReconnectGuard(c.spp, c.address, 'terug na ' + s + ' s achtergrond')@@sppReconnectGuard(c.spp, c.address, 'terug na ' + s + ' s achtergrond', true)@@test-achtergrond.js@@de socketcontrole sloopt een gezonde verbinding in plaats van hem na te kijken"
# ── #18, de hartslag (08-09-2026). De reparatie van deze ronde is dat "weg" en
#    "stil" twee getallen zijn. Elke mutatie hieronder gooit dat onderscheid op
#    één van de manieren om waarop het werkelijk fout ging of kon gaan.
"public/pidlane-achtergrond.js@@      p.stil = Math.round(stilMs / 1000);@@      p.stil = Math.round((tot - van) / 1000);@@test-achtergrond.js@@de melding boekt de afwezigheid weer als stilte, precies de fout van 02-09"
"public/pidlane-achtergrond.js@@              door: null, stil: null, na: null,@@              door: 0, stil: 0, na: 0,@@test-achtergrond.js@@een niet-gemeten stilte leest als nul, dus als \"er was niets aan de hand\""
"public/pidlane-achtergrond.js@@    if (staart >= _stilMs) return { ms: staart, van: _laatste };@@    if (false) return { ms: staart, van: _laatste };@@test-achtergrond.js@@de staart telt niet mee: een bevriezing die tot het eind duurt wordt nul"
"public/pidlane-achtergrond.js@@    try { if (_timer !== null && typeof clearInterval === 'function') clearInterval(_timer); }@@    try { if (false) clearInterval(_timer); }@@test-achtergrond.js@@de hartslag blijft doorlopen als de app weer in beeld is"
"public/pidlane-proeven.js@@PLAchtergrond.stilsteS(m.ms - 2000) : null;@@PLAchtergrond.totaalS(m.ms - 2000) : null;@@test-achtergrondproef.js@@blok 5 vergelijkt het gat weer met de afwezigheid in plaats van met de stilte"
"public/pidlane-proeven.js@@return typeof x.na === 'number' && x.na >= 3; });@@return typeof x.na === 'number' && x.na >= 99999; });@@test-achtergrondproef.js@@afknijpen wordt niet meer herkend en gaat als bevriezing het verslag in"

# ── #18, de native meetdienst (11-09-2026). De dienst is tegelijk de
#    kandidaat-oplossing en het meetinstrument dat moet zeggen of hij werkt.
#    Elke mutatie hieronder laat hem er nog steeds uitzien alsof hij meet,
#    terwijl er iets anders gemeten wordt of niets. Dat is de vorm die hier
#    telt: #18 ging anderhalve week fout omdat een getal ergens anders over
#    ging dan de melding beweerde.
"public/pidlane-meetdienst.js@@    if (staart >= r.stilMs) return { ms: staart, van: r.laatste };@@    if (false) return { ms: staart, van: r.laatste };@@test-meetdienst.js@@de staart telt niet mee: een proces dat bevroren blijft tot het eind meet nul"
"public/pidlane-meetdienst.js@@    var leeg = { gemeten: false, reden: null, door: null, stil: null, na: null, slagen: null, hartslagMs: null };@@    var leeg = { gemeten: false, reden: null, door: 0, stil: 0, na: 0, slagen: 0, hartslagMs: null };@@test-meetdienst.js@@een niet-gemeten native periode leest als nul, dus als \"er was niets aan de hand\""
"public/pidlane-meetdienst.js@@    return nodig() ? start() : stop();@@    return start();@@test-meetdienst.js@@de meetdienst blijft draaien zonder verbinding, ook in demo"
"public/pidlane-meetdienst.js@@        _laatsteReden = r.reden || null;@@        _laatsteReden = null;@@test-meetdienst.js@@een geweigerde foreground service valt stil weg zonder reden"
"public/pidlane-meetdienst.js@@    var stilMs = st.ms >= SLAGEN_MINIMAAL * hb ? st.ms : 0;@@    var stilMs = st.ms;@@test-meetdienst.js@@de gewone speling van een timer wordt als bevriezing geboekt"
"public/pidlane-achtergrond.js@@      if (window.PLMeetdienst && typeof PLMeetdienst.nulstel === 'function') PLMeetdienst.nulstel();@@      if (false) PLMeetdienst.nulstel();@@test-achtergrond.js@@de native teller wordt niet op nul gezet en meet over een vreemd venster"
"public/pidlane-achtergrond.js@@              native: null };@@              native: { gemeten: true, door: 0, stil: 0, na: 0 } };@@test-achtergrond.js@@een periode zonder native meting doet alsof er wel een is"
"native/PLMeetdienst.java@@public static final long HARTSLAG_MS = 1000L;@@public static final long HARTSLAG_MS = 5000L;@@test-nativeschil.js@@de twee hartslagen tikken verschillend, dus het aantal slagen is niet meer te vergelijken"
"native/PLMeetdienst.java@@                startForeground(MELDING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);@@                startForeground(MELDING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);@@test-nativeschil.js@@het servicetype in de code past niet meer bij het manifest: SecurityException bij het verbinden"
"native/PLMeetdienst.java@@            Log.w(TAG, \"hartslagdraad niet netjes gestopt (#18)\", e);@@            /* stil */@@test-nativeschil.js@@een catch in de service zwijgt, en in een foreground service is dat onzichtbaar"
"native/PLMeetdienstPlugin.java@@    name = \"PLMeetdienst\",@@    name = \"PLMeting\",@@test-nativeschil.js@@de plugin heet anders dan wat de app opzoekt: Capacitor.Plugins.PLMeetdienst bestaat niet"
"native/PLMeetdienstPlugin.java@@    public void rapport(PluginCall call) {@@    public void verslag(PluginCall call) {@@test-nativeschil.js@@de app roept een methode aan die niet meer bestaat en krijgt een belofte die niets doet"
".github/workflows/build-apk.yml@@     - 'native/**'@@     - 'native-uit/**'@@test-nativeschil.js@@een wijziging aan de native meetdienst start geen build meer"
".github/workflows/build-apk.yml@@              print(\"FOUT: de meetdienst staat niet in de bundel — dan bevriest de app nog steeds (#18)\")@@              print(\"let op: geen meetdienst gevonden\")@@test-nativeschil.js@@de bundelpoort laat een .aab zonder meetdienst door"
"public/index.html@@<script src=\"pidlane-meetdienst.js\"></script>@@@@test-nativeschil.js@@de module hangt niet meer in index.html en de dienst start dus nooit"
"native/PLMeetdienst.java@@        stopSelf();\n        super.onTaskRemoved(rootIntent);@@        super.onTaskRemoved(rootIntent);@@test-nativeschil.js@@de melding blijft staan nadat de app uit het overzicht is geveegd"
"public/pidlane-meetdienst.js@@    if (!_meldingGevraagd) {@@    if (true) {@@test-meetdienst.js@@de meldingpermissie wordt bij elke herverbinding opnieuw gevraagd, dus tijdens het rijden"

# ── #18, de wake lock en de duiding (11-09-2026). Allebei gemeten werk: de
#    hartslag haperde bij een afwezigheid van acht minuten, en de melding
#    daarover beweerde meer dan hij gemeten had.
"native/PLMeetdienst.java@@        wakeAan();\n        synchronized (SLOT) { sDraait = true; }@@        synchronized (SLOT) { sDraait = true; }@@test-nativeschil.js@@de wake lock wordt niet meer geclaimd: de hartslag hapert zodra het toestel slaapt"
"native/PLMeetdienst.java@@            wakeLock.setReferenceCounted(false);\n            wakeLock.acquire();@@            wakeLock.setReferenceCounted(false);\n            wakeLock.acquire(60000L);@@test-nativeschil.js@@de lock krijgt een tijdslimiet en stopt midden in een rit stilletjes met beschermen"
".github/workflows/build-apk.yml@@<uses-permission android:name=\"android.permission.WAKE_LOCK\" />@@<uses-permission android:name=\"android.permission.NIETS\" />@@test-nativeschil.js@@de WAKE_LOCK-permissie valt uit het manifest: acquire() gooit een SecurityException"
"public/pidlane-meetdienst.js@@      venster: Math.round((r.nu - r.van) / 1000),@@      venster: 0,@@test-meetdienst.js@@het meetvenster is weg, dus de duiding kan geen verhouding meer noemen"
"public/pidlane-meetdienst.js@@      if (!venster || nat.stil * 2 >= venster)@@      if (true)@@test-meetdienst.js@@elke hapering heet weer een bevriezing, de fout van 11-09 terug"
"public/pidlane-meetdienst.js@@      if (!venster || nat.stil * 2 >= venster)@@      if (false)@@test-meetdienst.js@@een proces dat wél het grootste deel stillag wordt weggeschreven als hapering"

# ── #18, welke schil draait dit (11-09-2026). Twee keer op een dag was de
#    vraag of een meting op de nieuwe of de oude APK draaide, en het verslag
#    gaf geen antwoord. Elke mutatie hieronder maakt dat antwoord weer stil
#    onbetrouwbaar in plaats van afwezig -- dat is de gevaarlijke vorm.
"public/pidlane-schil.js@@    return isFinite(b) ? b : null;@@    return isFinite(b) ? b : 0;@@test-schil.js@@een onleesbare build leest als 0 in plaats van als onbekend"
"public/pidlane-schil.js@@    if (hier === null || !isFinite(daar)) return null;@@    if (false) return null;@@test-schil.js@@de achterstand wordt berekend zonder dat er twee getallen zijn"
"public/pidlane-schil.js@@    if (_nieuwste && !opnieuw) return Promise.resolve(_nieuwste);@@    if (false) return Promise.resolve(_nieuwste);@@test-schil.js@@elke vraag naar de nieuwste build doet een eigen netwerkaanroep"
"public/pidlane-schil.js@@        if (!r || !r.ok) {@@        if (!r) {@@test-schil.js@@een 404 van de Worker gaat door als geldig antwoord"
"public/pidlane-schil.js@@    return window.plFetch('/version.json', { geenToken: true })@@    return window.plFetch('/version.json')@@test-schil.js@@de versiecheck stuurt het sessietoken mee waar dat niet hoort"
"public/pidlane-proeven.js@@      if (achter > 0)@@      if (false)@@test-schilproef.js@@een achterlopende schil levert geen waarschuwing meer op"
"public/pidlane-proeven.js@@      if (achter < 0)@@      if (false)@@test-schilproef.js@@een zelf gebouwde schil die voorloopt wordt niet meer gemeld"

# ── #191, het scanslot (11-09-2026). Gemeld uit het gebruik: diep zoeken gaf
#    een dip met valse waarschuwingen. De reparatie zet twee bewakers stil, en
#    dat mag alleen mét vangnet. Elke mutatie hieronder haalt een van de twee
#    helften weg -- de vlag die de dip wegneemt, of het vangnet dat hem
#    vervangt. De tweede soort is de stilste en daarom de belangrijkste.
"public/pidlane-scanslot.js@@    window._plScanActief = true;@@    window._plScanActief = alAan;@@test-scanslot.js@@de scanvlag gaat niet meer aan: de dip met valse waarschuwingen is terug"
"public/pidlane-scanslot.js@@      if (!alAan) window._plScanActief = false;@@      if (false) window._plScanActief = false;@@test-scanslot.js@@de scanvlag blijft na afloop aan en de bewakers zijn voorgoed doof"
"public/pidlane-scanslot.js@@    var alAan = !!window._plScanActief;@@    var alAan = false;@@test-scanslot.js@@een geneste scan zet het vangnet van de lopende scan terug"
"public/pidlane-scanslot.js@@        if (!levend) throw new Error('verbinding weg: ATI gaf twee keer niets terug');@@        if (false) throw new Error('x');@@test-scanslot.js@@de scan ploetert stilletjes door op een dode socket"
"public/pidlane-scanslot.js@@      if (!String(r || '').trim()) leegReeks++; else leegReeks = 0;@@      leegReeks = 0;@@test-scanslot.js@@lege antwoorden tellen niet meer, dus de hartslag komt er nooit aan te pas"
"public/pidlane-scanslot.js@@      try { if (raakTimer !== null) clearInterval(raakTimer); }@@      try { if (false) clearInterval(raakTimer); }@@test-scanslot.js@@de raak-timer blijft lopen en tikt een slot aan dat al vergeven is"
"public/pidlane-scanslot.js@@      try { if (tok && window.PLBus && PLBus.release) PLBus.release(tok); }@@      try { if (false) PLBus.release(tok); }@@test-scanslot.js@@het busslot wordt nooit teruggegeven: elke houder valt buiten de noodrem"
# ── #560 methode 2, meeluisteren op CAN (24-10-2026). De stilste fouten:
#    tester-verkeer als uitzending tellen (elke gateway-auto heet dan open),
#    stilte vastleggen, en de headers aan laten staan na de proef.
"public/pidlane-meeluister.js@@      if (_isDiag(id, bits)) { uit.diag++; return; }@@      if (false) { uit.diag++; return; }@@test-meeluister.js@@antwoorden op eigen vragen (7E8) tellen als uitzending: een gateway-auto heet open"
"public/pidlane-meeluister.js@@    var idLen = bits === 29 ? 8 : 3, gezien = {};@@    var idLen = 3, gezien = {};@@test-meeluister.js@@29-bit knipt een id van drie tekens: verschillende zenders vallen samen"
"public/pidlane-meeluister.js@@      if (r.oordeel === 'open' && window.PLWaarneming) {@@      if (window.PLWaarneming) {@@test-meeluister.js@@een stille bus wordt vastgelegd als open"
"public/pidlane-meeluister.js@@          var h0 = String(await stuur('ATH0', AT_MS) || '');@@          var h0 = 'OK';@@test-meeluister.js@@de headers blijven aan na de proef: elke parser in de app leest daarna verkeerd"
"public/pidlane-meeluister.js@@          if (!levend.trim() || /STOPPED|\?/.test(levend)) mislukt@@          if (!levend.trim()) mislukt@@test-meeluister.js@@een adapter die nog STOPPED zegt geldt als hersteld"
"public/pidlane-meeluister.js@@        if (!_bits(proto)) return ontleed('', proto);@@        if (false) return ontleed('', proto);@@test-meeluister.js@@op een K-lijn gaat er toch ATMA de bus op"
"public/pidlane-rijsituatie.js@@      await PLScanSlot.doe('diep zoeken', {}, sweep);@@      await sweep(async (pid,t)=>await sendCmd(pid,t));@@test-diepzoeken.js@@diep zoeken gaat weer buiten het scanslot om (de fout zoals hij gemeld is)"
"public/pidlane-ritwaarnemer.js@@  var kent = !!perioden;@@  var kent = true;@@test-gatduiding.js@@zonder PLAchtergrond wordt \"niet te zeggen\" toch een uitspraak over #18"
"public/pidlane-ritwaarnemer.js@@  var SPELING = 12000;@@  var SPELING = 0;@@test-gatduiding.js@@de speling tussen de twee tijdassen is weg, dus bijna elk gat valt buiten"
"public/pidlane-testrun.js@@if (q && q !== '\\u2014' && uit.indexOf(q) === -1) uit.push(q);@@uit.push(q);@@test-blok5lijst.js@@de dekking van blok 5 ontdubbelt niet meer en laat de streep staan"
"public/pidlane-proeven.js@@    issue: '#29',@@    issue: '',@@test-blok5lijst.js@@een proef in blok 5 is zijn issue kwijt en valt daarmee uit de dekking"
"public/pidlane-uitgebreid.js@@schoon.indexOf(hdr) >= 0;@@true;@@test-mode21.js@@de uitgebreide probe accepteert elk antwoord"
"public/pidlane-uitgebreid.js@@      if (!force && _herkansT < PROBE_HERKANS && connected) {@@      if (false) {@@test-mode21.js@@een probe die de bus bezet trof komt die sessie nooit meer terug"
"public/pidlane-uitgebreid.js@@  const UITGEBREID_DEFS = {\n@@  const UITGEBREID_DEFS = {\n    '2101': { name: 'Motorolie temp', unit: '°C', cat: 'Temperatuur', min: -40, max: 150, merk: 'MAZDA', vervangt: '015C', parse: b => b[0] - 40 },\n@@test-mode21.js@@2101 staat weer als Mazda-vervanger van 015C, terwijl hij op de CX-5 NO DATA geeft (19-08-2026)"
"public/pidlane-uihelpers.js@@'T' + _plTweeCijfers(d.getHours())@@'T' + _plTweeCijfers(d.getUTCHours())@@test-tijdklok.js@@de stempel valt terug op het UTC-uur (#17)"
"public/pidlane-privacy.js@@    if (klant)@@    if (true)@@test-account-verwijderen.js@@personeel wordt weer naar een knop gestuurd die het niet heeft (#69)"
"public/pidlane-uihelpers.js@@'-' + String(d.getMilliseconds()).padStart(3,'0');@@'-' + String(d.getMilliseconds());@@test-tijdklok.js@@milliseconden verliezen hun voorloopnullen en sorteren verkeerd (#17)"
"public/pidlane-uihelpers.js@@  return { reach: mis>=AI_MIS_ROOD ? false : (st ? st.reach : null), mis:mis };@@  return { reach:false, mis:mis };@@test-aibereik.js@@de AI-stip wordt weer rood van één mislukte ping onderweg"
"public/pidlane-uihelpers.js@@window.plProxyGezien=function(){ if(_aiReach!==true || _aiMis) _aiZet(true); };@@window.plProxyGezien=function(){};@@test-aibereik.js@@een geslaagde AI-vraag haalt de rode stip niet meer weg"
"public/pidlane-uihelpers.js@@  if(was!==false && _aiReach===false) console.warn(@@  if(false) console.warn(@@test-aibereik.js@@de omslag naar \"AI niet bereikbaar\" is weer stil"
"public/pidlane-uihelpers.js@@function plDatumLokaal(ms){\n  const d = (ms===undefined || ms===null) ? new Date() : new Date(ms);\n  return d.getFullYear() + '-' + _plTweeCijfers(d.getMonth()+1) + '-' + _plTweeCijfers(d.getDate());@@function plDatumLokaal(ms){\n  const d = (ms===undefined || ms===null) ? new Date() : new Date(ms);\n  return d.toISOString().slice(0,10);@@test-tijdklok.js@@de exportdatum staat weer op de UTC-dag (#17)"
# ── de ronde van 08-09-2026 (#112, #140) ──
"public/pidlane-veldlab.js@@    try{ download('pidlane-survey-'+plDatumLokaal(t0)+'.json',@@    try{ download('pidlane-survey-'+new Date(t0).toISOString().slice(0,10)+'.json',@@test-tijdklok.js@@een exportnaam bouwt zichzelf weer op de UTC-klok (#112)"
"public/pidlane-logboek.js@@    met.sort(function (a, b) { return a.ms - b.ms; });@@    met.sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });@@test-logboeksort.js@@het logboek sorteert weer op de kloktijd en keert de nacht om (#140)"
"public/pidlane-logboek.js@@      if (vorige !== null && sec > vorige) dagen++;  // klok liep terugkijkend vooruit@@      if (false) dagen++;@@test-logboeksort.js@@een bron zonder epoch verliest de dagsprong weer (#140)"
# ── de veiligemarge-ronde van 08-09-2026 (#134, #135) ──
"public/pidlane.css@@.ai-sheet-b:last-child { padding-bottom:calc(14px + var(--pl-sab)); }@@.ai-sheet-b:last-child { padding-bottom:14px; }@@test-schermranden.js@@een vel zonder voettekst verliest zijn marge onder de knoppenbalk (#134)"
"public/pidlane.css@@#welcomeScreen .welcome-scroll { padding-bottom:calc(24px + var(--pl-sab)); }@@#welcomeScreen .welcome-scroll { padding-bottom:24px; }@@test-schermranden.js@@de onderste kaart van het keuzescherm valt weer achter de knoppenbalk (#135)"
"public/pidlane.css@@.ov#loginOv:not(.lg-open) .lg-geav{ display:none; }@@.ov#loginOv:not(.lg-open) .lg-geav{ }@@bproef-inlogscherm.js@@het inlogscherm toont account, versie en Nieuwste versie laden weer zonder dat je Geavanceerd opent"
"public/index.html@@<button class=\"mbtn s g-knop\" id=\"btnDemoLogin\"@@<button class=\"mbtn s g-knop lg-geav\" id=\"btnDemoLogin\"@@bproef-inlogscherm.js@@de demoknop verdwijnt mee achter Geavanceerd: een Play-reviewer zonder account ziet hem niet meer"
"public/index.html@@<a href=\"#\" class=\"lg-nieuw g-knop\" onclick@@<a href=\"#\" class=\"lg-nieuw g-knop lg-geav\" onclick@@bproef-inlogscherm.js@@Nog geen account verdwijnt weer achter Geavanceerd: nieuwe gebruikers vinden registreren niet"
"public/pidlane-stijl.css@@#step2:has(#protoContactHint, .cv-geen,@@#step2:has(.cv-geen,@@bproef-verbindscherm.js@@niets herkend, maar de ring op het verbindscherm blijft blauw alsof alles goed gaat"
"public/pidlane-stijl.css@@#connOv .cv-merk1 { box-sizing:border-box; max-width:100%;@@#connOv .cv-merk1 { box-sizing:border-box; min-width:400px;@@bproef-verbindscherm.js@@met 125% tekst lopen de verbindingsdetails uit beeld"
"public/pidlane-stijl.css@@body:has(#loginOv:not(.hidden)) #lgWaveBg { display:none; }@@@@bproef-inlogscherm.js@@de oude WebGL-tunnel rekent onzichtbaar door onder het nieuwe inlogscherm"
"public/pidlane-stijl.css@@max-height:none; margin:0; border-radius:0; background:none;@@max-height:none; margin:-60px 0 0; border-radius:0; background:none;@@bproef-inlogscherm.js@@op een lage telefoon valt het logo boven het inlogscherm weg"
"public/pidlane-versie.js@@(el('plFrisTxt') || k).textContent@@k.textContent@@bproef-inlogscherm.js@@PLVersie schrijft over het lijnicoon van de versieknop heen"
"public/pidlane-logboek.js@@        t: r.t || '',\n        ms: (typeof r.ms === 'number' ? r.ms : null),\n        bron: 'PID',@@        t: r.ts || r.tijd || '',\n        ms: (typeof r.ms === 'number' ? r.ms : null),\n        bron: 'PID',@@test-logboeksort.js@@de PID-regels lezen weer een veldnaam die de diagring niet heeft"
# ── de vier reparaties van 03-09-2026 (#103 t/m #106) ──
"public/pidlane-testrun.js@@    if (gezien.has(sleutel)) return;@@@@test-opruimmelding.js@@dezelfde opruiming in beide logs telt weer dubbel (#104)"
"public/pidlane-ritwaarnemer.js@@      if (vorigVerbonden === false) return false;   // tik() heeft de val gezien en telt hem zelf@@@@test-rit.js@@een gemelde herverbinding komt bovenop de bemonstering (#103)"
"public/pidlane-ritwaarnemer.js@@      herverbindingen++;\n      vorigVerbonden = true;@@      vorigVerbonden = true;@@test-rit.js@@een gemelde herverbinding wordt niet meer geteld (#103)"
"public/pidlane-testrun.js@@  if (prof && prof.ts && typeof verbondenT === 'number' && prof.ts >= verbondenT)@@  if (false)@@test-profielmelding.js@@het profieloordeel kijkt weer naar leeftijd in plaats van naar het verbindingsmoment (#86)"
"public/pidlane-testrun.js@@    return new Set(_trHerstel.actief);@@    return new Set(activePIDs);@@test-stille-selectie.js@@de gebruikersselectie leest tijdens een run weer de sweeplijst (#90)"
"public/pidlane-testrun.js@@  const inSelectie = _gebruikersSelectie().has(pid);@@  const inSelectie = activePIDs.has(pid);@@test-stille-selectie.js@@_waaromNiet duidt weer op de sweeplijst (#90)"
"public/pidlane-plload.js@@const batchable=due.filter(p=>!isBitmapPid(p)&&_m01(p));@@const batchable=due.filter(p=>!isBitmapPid(p));@@test-mode21.js@@mode 21 gaat weer stilzwijgend mee in een mode-01-batch"
"public/pidlane-pids.js@@const sigma=Math.max(b.std, Math.abs(b.mean)*BASE_SIGMA_MIN, 1e-9);@@const sigma=Math.max(b.std, 1e-9);@@test-baseline.js@@de sigma-bodem is weg; strakke historie laat alles afgaan"
"public/pidlane-pids.js@@const BASE_DREMPEL = 3;@@const BASE_DREMPEL = 2.5;@@test-baseline.js@@de bevindingsdrempel is terug naar 2,5 sigma"
"public/pidlane-pids.js@@  if(baselineRijgedrag(pid)) return null;\n@@@@test-baseline.js@@snelheid en rempedaal heten weer afwijkend t.o.v. normaal (#473)"
"public/pidlane-pids.js@@const BASE_MIN_RITTEN     = 5;@@const BASE_MIN_RITTEN     = 3;@@test-baseline.js@@drie ritten is weer genoeg voor een normaal (#473)"
"public/pidlane-pids.js@@  if(Date.now()-sessieKlok(Date.now()).start<BASE_RIT_MIN_MS) return null;\n@@@@test-baseline.js@@drie minuten stationair en dan gas is weer een afwijking (#473)"
"public/pidlane-pids.js@@loadSessions().filter(sessieTeltVoorNormaal)@@loadSessions()@@test-baseline.js@@sessies op de oprit tellen weer mee voor het normaal (#473)"
"public/pidlane-pids.js@@    if(k.rijT) k.gereden+=Math.min(nu-k.rijT, 10000);@@    if(k.rijT) k.gereden+=nu-k.rijT;@@test-baseline.js@@een gat in de verbinding telt helemaal als gereden tijd (#473)"
"public/pidlane-pids.js@@if(v!==undefined && v!==null && pidOordeel(d,v,pid)!=='ok') return 'groot';\n  const h=pidHist[pid];@@const h=pidHist[pid];@@test-slimmeweergave.js@@een waarschuwing die vastligt zakt naar de rustige strook in plaats van omhoog"
"public/pidlane-pids.js@@const SLIM_MAAT_MIN = 24;@@const SLIM_MAAT_MIN = 4;@@test-slimmeweergave.js@@stilstand wordt al na vier metingen vastgesteld"
"public/pidlane-pids.js@@if(card && card.parentNode && card.parentNode.id==='slimVak-rustig'\n     && (st!=='ok' || slimBeweegt(pid,d))) slimPlaats(pid);@@if(card) slimPlaats(pid);@@test-slimmeweergave.js@@elke meting deelt opnieuw in, dus de indeling verspringt tijdens het rijden"
"public/pidlane-pids.js@@if(tel[kort].length<2) return;@@return;@@test-slimmeweergave.js@@twee meters op de tellerplaat mogen weer dezelfde afkorting dragen"
"public/pidlane-neon.js@@    const laatst=mapped[mapped.length-1];\n    const eerder=mapped.slice(0,-1);\n    const over=MAX-laatst.length-eerder.length;      // de spaties meegerekend\n    const perWoord=Math.floor(over/eerder.length);\n    if(perWoord>=3){\n      const combo=eerder.map(function(w){ return w.slice(0,perWoord); }).join(' ')+' '+laatst;\n      if(combo.length<=MAX) return combo;\n    }@@    const a=mapped[0].slice(0,6), b=mapped[1].slice(0,4);\n    const combo=(a+' '+b);\n    if(combo.length<=MAX+1) return combo;@@test-slimmeweergave.js@@stap 3 kapt weer in het informatieve woord: \"ABS. MOTO\" (#95)"
"public/pidlane-neon.js@@  if(acc.indexOf(grootheid)<0 && grootheid.length<=MAX) return grootheid;@@@@test-slimmeweergave.js@@een naam die alleen de bepaling overhoudt (\"ABS.\") komt er weer door (#95)"
"public/pidlane-pids.js@@    if(hiddenPIDs.has(pid)) pidToon(pid); else pidVerberg(pid);@@    pidDeselect(pid);@@test-verbergen.js@@een dubbeltik op een tegel zet de sensor weer uit in plaats van hem te verbergen"
"public/pidlane-pids.js@@    if(hiddenPIDs.has(pid)) return;@@@@test-verbergen.js@@een verborgen PID krijgt tóch een tegel"
"public/pidlane-pids.js@@  hiddenPIDs.forEach(function(p){ if(!activePIDs.has(p)) hiddenPIDs.delete(p); });@@@@test-verbergen.js@@een opnieuw aangevinkte sensor blijft onzichtbaar door een achtergebleven verborgen-stand"
"public/pidlane-pids.js@@weg.onclick=function(ev){ if(ev&&ev.stopPropagation) ev.stopPropagation(); pidDeselect(pid); };@@weg.onclick=function(ev){ if(ev&&ev.stopPropagation) ev.stopPropagation(); pidVerberg(pid); };@@test-verbergen.js@@het kruisje in de verborgen-strook zet niets uit"
"worker.js@@          const r1 = await atHaal(env, \"klanten\", id);\n          if (!r1) return { fout: \"Klant niet gevonden.\", status: 404 };\n          const huidig@@          const r1 = r0;\n          const huidig@@test-bijboeken.js@@bijboeken rekent met de lezing van vóór het slot in plaats van een verse"
"worker.js@@      if (uitkomst.bezet)\n        return json({ ok: false, code: \"saldo_bezet\", error: \"Er loopt al een andere tegoedwijziging voor deze klant. Probeer het zo nog eens.\" }, 409);@@@@test-bijboeken.js@@een bezet saldo-slot laat het bijboeken toch doorlopen"
"worker.js@@      if (!email)\n        return json({ ok: false, code: \"saldo_geen_email\", error: \"Deze klant heeft geen e-mailadres; het tegoed kan niet veilig gewijzigd worden.\" }, 409);@@@@test-bijboeken.js@@bijboeken zet het slot op een leeg e-mailadres in plaats van te weigeren"
"admin/beheer.html@@  if(code === 'saldo_bezet')@@  if(code === 'saldo_bezet_oud')@@test-bijboeken.js@@beheer.html kent de code voor een bezet saldo-slot niet meer"

# ── saldo ZETTEN door hetzelfde slot (03-09-2026, #93) ──
"worker.js@@          if (saldoWas !== null && huidig !== saldoWas)@@          if (saldoWas !== null && huidig === saldoWas)@@test-bijboeken.js@@de voorwaarde bij saldo zetten staat omgekeerd: een verschoven saldo wordt juist overschreven"
"worker.js@@          const z1 = await atHaal(env, \"klanten\", id);\n          if (!z1) return { fout: \"Klant niet gevonden.\", status: 404 };\n          const huidig@@          const z1 = z0;\n          const huidig@@test-bijboeken.js@@saldo zetten vergelijkt met de lezing van vóór het slot in plaats van een verse"
"admin/beheer.html@@saldo:n, saldoWas:huidig }@@saldo:n }@@test-bijboeken.js@@de knop stuurt de voorwaarde niet mee, dus de Worker vergelijkt niets"
"admin/beheer.html@@  if(code === 'saldo_verschoven')@@  if(code === 'saldo_verschoven_oud')@@test-bijboeken.js@@beheer.html kent de code voor een verschoven saldo niet"
"admin/beheer.html@@  const code = (body && (body.code || body.error)) || '';@@  const code = (body && body.error) || '';@@test-bijboeken.js@@beheer.html leest de foutcode uit de leesbare tekst: de afhandeling staat er, maar wordt nooit bereikt"

# ── het kasboek TokenLog (08-09-2026, #83) ──
# Acht fouten die je bij een kasboek écht maakt. De eerste drie gaan over
# rékenen: wie -kosten boekt in plaats van wat er werkelijk af ging, krijgt een
# kolom die niet meer optelt tegen SaldoNa — en dat merk je pas als je hem
# nodig hebt. De vierde is de belangrijkste: een kasboek dat de call meesleurt
# als Airtable hapert, is erger dan geen kasboek, want dan kost de administratie
# de klant zijn analyse. De laatste twee bewaken de leeskant: een boek dat je
# vanaf de beheerpagina kunt bijstellen bewijst alleen nog wat erin staat.
"worker.js@@credits: -afgeboekt, saldoNa, details: \"analyse afgeboekt\" + voor + tekort@@credits: -kosten, saldoNa, details: \"analyse afgeboekt\" + voor + tekort@@test-kasboek.js@@het kasboek boekt de volle prijs terwijl er minder van het saldo af ging (#83)"
"worker.js@@credits: 0, saldoNa: saldoVers,@@credits: -kosten, saldoNa: saldoVers,@@test-kasboek.js@@een mislukte afboeking wordt geboekt alsof hij gelukt is (#83)"
"worker.js@@if (na !== null) velden.SaldoNa = na;@@velden.SaldoNa = na || 0;@@test-kasboek.js@@een onbekend saldo komt als 0 in het kasboek en leest later als een leeg account (#83)"
"worker.js@@  async obdb_bestand(c, b) {\n    const repo = String(b.repo || \"\");\n    if (!/^[A-Za-z0-9][A-Za-z0-9-]{1,60}$/.test(repo)) return@@  async obdb_bestand(c, b) {\n    const repo = String(b.repo || \"\");\n    if (false) return@@test-klantplatform.js@@een OBDb-naam met / of .. gaat ongezien het net op, naar een ander pad op GitHub (#526)"
"worker.js@@  async obdb_steun(c, b) {\n    const repo = String(b.repo || \"\");\n    if (!/^[A-Za-z0-9][A-Za-z0-9-]{1,60}$/.test(repo)) return@@  async obdb_steun(c, b) {\n    const repo = String(b.repo || \"\");\n    if (false) return@@test-klantplatform.js@@obdb_steun met een naam met / of .. gaat ongezien het net op (#670)"
"worker.js@@  if (payload.tools !== undefined) return@@  if (false) return@@test-kasboek.js@@web_search en andere tools gaan weer ongezien naar Anthropic (#526)"
"worker.js@@  if (AI_MODELLEN.indexOf(payload.model) < 0) return@@  if (false) return@@test-kasboek.js@@elk model mag weer, ook Opus, tegen het Sonnet-tarief (#526)"
"worker.js@@  if (!(Number.isInteger(d) && d >= 2 && d <= 9)) return rol;@@  return rol;@@test-kasboek.js@@een vervolgdeel bij max_tokens leest in het kasboek weer als een nieuwe analyse (#526)"
"public/pidlane-fuel.js@@Number(maxTokens)||2048)*2);@@Number(maxTokens)||2048));@@test-vervolgdeel.js@@deel 1 stopt weer op het plafond van de aanroeper en de volle invoer gaat opnieuw (#526)"
"public/pidlane-fuel.js@@      if(/^[\\s:—–\\-]*$/.test(rest)) hit=@@      if(/^/.test(rest)) hit=@@test-aisecties.js@@een kopwoord midden in een zin (\"geen foutcodes en …\") wordt weer een sectiekop"
"public/pidlane-fuel.js@@  uit.push(huidig);\n  return uit.map@@  return uit.map@@test-aisecties.js@@de laatste sectie van het AI-rapport valt weg"
"public/pidlane-rapport.js@@      .replace(/<\\/?rapport>/gi, '')@@      .replace(/<\\/?rapportX>/gi, '')@@test-aisecties.js@@een losse </rapport> blijft in bijlage B staan"
"public/pidlane-fuel.js@@      if(part>0) body.pl_deel=part+1;@@      if(false) body.pl_deel=part+1;@@test-vervolgdeel.js@@apiFetch meldt het vervolgdeel niet meer aan het kasboek (#526)"
"worker.js@@  for (const k of Object.keys(payload)) if (AI_VELDEN.indexOf(k) < 0) delete payload[k];@@@@test-kasboek.js@@onbekende velden gaan weer mee naar Anthropic (#526)"
"worker.js@@  if (r.ok && env && env.LOGDB)\n    await tegoedLog(@@  if (false && env && env.LOGDB)\n    await tegoedLog(@@test-kasboek.js@@calls van personeel en de beheerder laten weer geen spoor na (#526)"
"worker.js@@            kasboek: r.ok ? aiVerbruikRegel(session.u, text, rol, \"tegoed uit\") : null@@            kasboek: null@@test-kasboek.js@@tegoed uit laat weer geen spoor na in het kasboek (#526)"
"worker.js@@    } catch (e) {\n      try {\n        console.error(\"[kasboek] regel niet weggeschreven :: \" + String(e && e.message || e));\n      } catch (_) { /* stil: melden mag de stroom nooit breken */ }\n    }\n  })();@@    } catch (e) {\n      throw e;\n    }\n  })();@@test-kasboek.js@@een kapot kasboek sleurt de analyse mee: administratie kost de klant zijn antwoord (#83)"
"worker.js@@if (uit && uit.kasboek) await tegoedLog(env, ctx, uit.kasboek);@@@@test-kasboek.js@@de AI-afboeking laat geen spoor meer na — precies de toestand van vóór #83"
"worker.js@@    if (res.body.ok && res.body.toegekend > 0)@@    if (res.body.ok && res.body.toegekend >= 0)@@test-kasboek.js@@elke tweede klik op de bevestigingslink schrijft een lege regel van 0 credits (#83)"
"worker.js@@          const saldoNa = Math.max(0, saldoVers - kosten);@@          const saldoNa = Math.max(0, saldoVoor - kosten);@@test-kasboek.js@@een bijboeking tijdens een lange AI-call wordt overschreven door de afboeking"
"worker.js@@Regels komen uitsluitend uit tegoedLog().\n    schrijven: false,@@Regels komen uitsluitend uit tegoedLog().\n    schrijven: true,@@test-adminbron.js@@het kasboek is vanaf de beheerpagina te bewerken (#83)"
"worker.js@@    naam: \"Kasboek (tokenmutaties)\", motor: \"d1\", d1: \"kasboek\", at: \"kasboek\",@@    naam: \"Kasboek (tokenmutaties)\", motor: \"d1\", d1: \"klanten\", at: \"kasboek\",@@test-adminbron.js@@de kasboekbron leest de klantentabel; \"leeg\" ziet er hetzelfde uit als \"niets gebeurd\" (#83)"
"worker.js@@if (a.length !== b.length) return false;@@if (a.length !== b.length) return true;@@test-token.js@@safeEqual keurt ongelijke lengtes goed"
"worker.js@@if (!safeEqual(sig, await hmacSign(env.SESSION_SECRET, payload))) return null;\\n    const p = JSON.parse(b64urlToString(payload));\\n    if (!p.exp@@const p = JSON.parse(b64urlToString(payload));\\n    if (!p.exp@@test-token.js@@verifyToken controleert de handtekening niet meer"
"worker.js@@if (!p.exp || Math.floor(Date.now() / 1e3) >= p.exp) return null;@@@@test-token.js@@een verlopen sessietoken blijft geldig"
"worker.js@@const legacyEnabled = String(env.ALLOW_LEGACY_APP_TOKEN || \"\").toLowerCase() === \"true\";@@const legacyEnabled = true;@@test-token.js@@het legacy-token werkt zonder dat de schakelaar aanstaat"
# ── de buspoort van 03-09-2026 (#115) ──
# Alle vier de fouten die een handgeschreven claim/finally écht maakte: het
# slot niet teruggeven als het werk klapt, de uitslag van de claim negeren,
# alsnog gaan wachten waar dat niet mag, en ergens weer een eigen claim
# neerzetten.
"public/pidlane-data.js@@try{ return await fn(); }\n  finally{ window.PLBus.release(tok); }@@const uit=await fn(); window.PLBus.release(tok); return uit;@@test-busslot.js@@de poort geeft het slot niet terug als het werk er met een fout uitspringt"
"public/pidlane-data.js@@  if(!tok) return (typeof alsBezet==='function')?await alsBezet():undefined;@@@@test-busslot.js@@de poort negeert een bezette bus en praat er dwars doorheen"
"public/pidlane-data.js@@    if(lim<=0) return this.claim(naam);@@@@test-busslot.js@@de hersteltik gaat tóch staan wachten in plaats van eenmalig te proberen"
"public/pidlane-monitor.js@@    return await withBusOfNiets('monitor', ()=>this._cycleWerk());@@    const t = PLBus.claim('monitor'); if (!t) return; return await this._cycleWerk();@@test-busslot.js@@een module claimt het busslot weer met de hand, buiten de poort om"
# ── het uitpakken van een 41-antwoord (#116) ──
# De fout die hier telt is niet "de decoder rekent verkeerd" maar "de decoder
# gaat om de helper heen". Dat valt alleen op bij antwoordvormen die zijn
# eigen indexOf-lus niet kende: framemarkers midden in de regel.
"public/pidlane-verify.js@@    const b=splitBatchResponse(String(r), ['01'+pp])['01'+pp];\n    if (!b || !b.length) return null;\n    const A=b[0];\n    const B=b.length>=2 ? b[1] : 0;@@    const hex=String(r).replace(/[^0-9A-Fa-f]/g,'').toUpperCase();\n    const i=hex.indexOf('41'+pp);\n    if (i<0 || hex.length<i+6) return null;\n    const A=parseInt(hex.slice(i+4,i+6),16);\n    const B=hex.length>=i+8 ? parseInt(hex.slice(i+6,i+8),16) : 0;@@test-uitpakken.js@@de focus-decoder pakt zijn antwoord weer zelf uit"
"public/pidlane-veldlab.js@@    const b=splitBatchResponse(String(raw||''), ['0101'])['0101'];\n    if(!b||b.length<4) return null;\n    const A=b[0], B=b[1], C=b[2], D=b[3];@@    const h=_svNormHex(raw); const i=h.indexOf('4101');\n    if(i===-1||h.length<i+12) return null;\n    const A=parseInt(h.slice(i+4,i+6),16), B=parseInt(h.slice(i+6,i+8),16),\n          C=parseInt(h.slice(i+8,i+10),16), D=parseInt(h.slice(i+10,i+12),16);@@test-uitpakken.js@@de readiness-decoder pakt zijn 0101 weer zelf uit"
"public/pidlane-data.js@@  'A6':4\n};@@  'A6':1\n};@@test-uitpakken.js@@de odometer krijgt weer één byte in plaats van vier"
"public/pidlane-testrun.js@@        const b = splitBatchResponse(String(rk), ['0105'])['0105'];\n        if (b && b.length) koel = b[0] - 40;@@        const h = hex(rk), i = h.indexOf('4105');\n        if (i >= 0) koel = parseInt(h.substr(i + 4, 2), 16) - 40;@@test-uitpakken.js@@de testrun pakt zijn koelwater-anker weer zelf uit"
# ── de ene plek waar de app het net op gaat (#117) ──
# Elk van deze vier is een beslissing die plFetch juist wegneemt.
"public/pidlane-plfetch.js@@  return b + (p.charAt(0)==='/' ? p : '/'+p);@@  return b + p;@@test-plfetch.js@@een pad zonder beginslash plakt weer aan de host vast"
"public/pidlane-plfetch.js@@  if(!zonder && t && !kop['X-App-Token']) kop['X-App-Token']=t;@@  if(!zonder && t) kop['X-App-Token']=t;@@test-plfetch.js@@de helper overschrijft een tokenkop die de aanroeper zelf meegaf"
"public/pidlane-plfetch.js@@  try{ if(window.PLCredits && PLCredits.volgServer) PLCredits.volgServer(resp.headers, null); }@@  try{ if(false) PLCredits.volgServer(resp.headers, null); }@@test-plfetch.js@@het serversaldo uit X-PidLane-Saldo blijft weer liggen"
"public/pidlane-plfetch.js@@  if(resp.status===401) diag('Server weigert (401) bij '+pad+' — sessie verlopen of ongeldig','warn');@@@@test-plfetch.js@@een verlopen sessie is weer stil"
"public/pidlane-plfetch.js@@  try{ if(!/^https?:@@  try{ if(true||!/^https?:@@test-aibereik.js@@een antwoord van een andere host telt als bereikbaarheid van de eigen proxy"
"public/pidlane-klant.js@@    const r = await plFetch(pad, { method: 'POST', geenToken: !metToken, json: body || {} });@@    const r = await fetch(_base() + pad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });@@test-plfetch.js@@een module doet zijn serveraanroep weer zelf, buiten de helper om"
# ── het scherm dat de gebruiker ziet als de app niet laadt ──
# Alle drie zijn stille fouten: de workflow bouwt gewoon door, de bundel ziet
# er goed uit, en je merkt het pas op een toestel zonder netwerk. Dat is het
# toestel waarop niemand meer kijkt — en bij een Play-review is het het
# toestel van de reviewer.
"capacitor.config.json@@    \"cleartext\": false,\n    \"errorPath\": \"error.html\"@@    \"cleartext\": false@@test-foutpagina.js@@de schil is zijn errorPath kwijt en valt terug op de kale WebView-fout"
".github/workflows/build-apk.yml@@cat > www/error.html@@cat > www/offline.html@@test-foutpagina.js@@de foutpagina is hernoemd zonder capacitor.config.json mee te nemen"
".github/workflows/build-apk.yml@@          <title>Geen verbinding — PidLane</title>@@          <title>Geen verbinding — PidLane</title>\n          <link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Inter\">@@test-foutpagina.js@@de foutpagina haalt een lettertype van het net dat er juist niet is"
# ── de knop waar de reviewnotitie naar wijst ──
# De halve schakelaar: één van de twee demoknoppen gedekt. Dat is precies hoe
# hij er tot 03-09 in stond, en de fout is onzichtbaar zolang feat_demo aan is.
"public/pidlane-fuel.js@@  feat_demo:         ['[id=\"btnDemo\"]','[id=\"btnDemoLogin\"]'],@@  feat_demo:         ['[id=\"btnDemo\"]'],@@test-demo-toegang.js@@feat_demo laat de demoknop op het loginscherm als dode knop staan"
# ── de tekst die in de Play Console geplakt wordt ──
# Drie fouten in een markdownbestand waar niets in de repo op afgaat: een
# dode link in een verplicht veld, een afvinklijst die een oude versie
# bevestigt, en het woord dat de hele Data safety-form onjuist maakt.
"PLAY-INZENDING.md@@\`\`\`\nhttps://app.pidlane.nl/privacy.html\n\`\`\`@@\`\`\`\nhttps://pidlane.nl/privacy.html\n\`\`\`@@test-playteksten.js@@de privacy-URL wijst naar een andere host dan de app zelf gebruikt"
"package.json@@  \"version\": \"3.7.0\",@@  \"version\": \"3.8.0\",@@test-playteksten.js@@de afvinklijst bevestigt een versienummer dat niet meer gebouwd wordt"
"PLAY-INZENDING.md@@| URL | \`https://app.pidlane.nl/verwijderen.html\` |@@| URL | \`https://pidlane.nl/verwijderen.html\` |@@test-playteksten.js@@de verwijder-URL wijst naar een andere host dan de app zelf gebruikt"
"PLAY-INZENDING.md@@## 8. Ads@@De gedeelde meetdata is geanonimiseerd.\n\n## 8. Ads@@test-playteksten.js@@het inzenddocument noemt de meetdata weer anoniem in plaats van gepseudonimiseerd"
# ── de poort voor automerge (03-09-2026) ──
# Dit is de stilste plek in de opzet om iets stuk te hebben: een verkeerd
# besluit hier voegt iets samen wat niet af is, en elke merge is een deploy.
# De vierde is de subtielste en daarom belangrijk: de poort blijft dicht maar
# zegt het niet meer, en dan blijft een PR liggen zoals vóór automerge.
"automerge-besluit.js@@  if (!heeftLabel(labels, LABEL_KLAAR)) {@@  if (false) {@@test-automerge.js@@de klaar-poort staat open: alles wordt weer vanzelf samengevoegd"
"automerge-besluit.js@@  return (labels || []).some(l => String(l).trim().toLowerCase() === gezocht);@@  return (labels || []).indexOf(naam) >= 0;@@test-automerge.js@@labels weer hoofdlettergevoelig: \`Klaar\` doet niets meer"
"automerge-besluit.js@@  if (f.testsGroen !== true) {@@  if (false) {@@test-automerge.js@@via de labelroute wordt er samengevoegd zonder dat de testgate groen staat"
"kort-besluit.js@@  const zwaar = lijst.filter(b => ZWAAR.some(r => r.test(b)));@@  const zwaar = [];@@test-kort.js@@een PR die de workflow of worker.js raakt draait toch kort"
"kort-besluit.js@@  if (!lijst.length) return { kort: false,@@  if (false) return { kort: false,@@test-kort.js@@zonder bestandenlijst (API-fout) draait hij kort in plaats van vol"
"kort-besluit.js@@    if (b.kort) return { sinds: groen,@@    if (true) return { sinds: groen,@@test-kort.js@@een reparatie die worker.js of de workflow raakt slaat de volle tegenproef over"
"kort-besluit.js@@    const b = besluit([LABEL_KORT], sindsGroen);@@    const b = besluit(labels, sindsGroen);@@test-kort.js@@een reparatieronde draait zonder label weer de hele tabel"
".github/workflows/tests.yml@@        deel: [1, 2, 3, 4]@@        deel: [1, 2, 3]@@test-testgate.js@@een kwart van de browserproeven draait nooit, en alles staat groen"
"kort-besluit.js@@  if (!heeftLabel(labels, LABEL_KORT)) return@@  if (false) return@@test-kort.js@@elke PR draait kort, ook zonder label"
"kort-besluit.js@@  /^public\/index\.html$/,    // bedrading@@  /^public\/index\.htm$/,    // bedrading@@test-kort.js@@een wijziging aan index.html draait kort"
".github/workflows/automerge.yml@@        with:\n          ref: \${{ github.event.repository.default_branch }}@@@@test-automerge.js@@de checkout pakt bij een label-event de PR-head: een PR schrijft zijn eigen mergeregels"
".github/workflows/automerge.yml@@  pull_request:\n    types: [labeled]@@@@test-automerge.js@@het label doet niets meer als je het ná de testrun zet"
"automerge-besluit.js@@  if (f.headRepo !== f.eigenRepo) {@@  if (false) {@@test-automerge.js@@een PR uit een fork wordt weer samengevoegd door de bot"
"automerge-besluit.js@@  if (typeof f.achterstand === 'number' && f.achterstand > 0) {@@  if (false) {@@test-automerge.js@@een verlopen groene vlag telt weer: de basis mag opgeschoven zijn"
"automerge-besluit.js@@             melden: true, sleutel: 'geen-klaar' };@@             melden: false, sleutel: 'geen-klaar' };@@test-automerge.js@@een PR zonder label blijft stil liggen in plaats van het te zeggen"
# ── welke testrun de poort mag beantwoorden (17-09-2026) ──
# Deze vier bouwen na wat er die middag écht misging: PR #235 ging om 17:26:49
# via de labelroute mee terwijl zijn PR-run rood stond, omdat de groene
# push-run op dezelfde commit meetelde. De eerste is die fout zelf; de laatste
# zet het oordeel terug in de YAML, waar het niet te toetsen is.
"automerge-besluit.js@@    r && r.event === 'pull_request' && r.status === 'completed');@@    r && r.status === 'completed');@@test-automerge.js@@de push-run telt weer mee: een groene tak overstemt een rode PR-run"
"automerge-besluit.js@@  return vanDePR.every(r => r.conclusion === 'success');@@  return vanDePR.some(r => r.conclusion === 'success');@@test-automerge.js@@één groene run naast een rode telt weer als groen"
"automerge-besluit.js@@  if (!vanDePR.length) return null;@@  if (!vanDePR.length) return true;@@test-automerge.js@@geen PR-run gevonden geldt weer als toestemming in plaats van als twijfel"
".github/workflows/automerge.yml@@                return testsGroenUitRuns(data.workflow_runs || []);@@                const a = (data.workflow_runs || []).filter(r => r.status === 'completed');\n                return a.length ? a.some(r => r.conclusion === 'success') : null;@@test-automerge.js@@de workflow beslist weer zelf welke run telt, buiten het bereik van de toets"
# ── de ingangen van de testgate (18-09-2026) ──
# Sinds #245 telt alleen de PR-run en sinds #238 draait de push-run niet meer
# op takken. Die twee maken tests.yml zelf een poort: valt de pull_request-
# ingang weg, dan blijft élke PR stil liggen.
".github/workflows/tests.yml@@  pull_request:\n  workflow_dispatch:@@  workflow_dispatch:@@test-automerge.js@@de PR-run verdwijnt: de labelpoort vindt nooit meer een uitslag en elke PR blijft stil liggen"
".github/workflows/tests.yml@@  push:\n    branches: [main]@@  push:\n    branches: ['**']@@test-automerge.js@@de push-run draait weer op elke tak: de dubbele testtijd is terug"
# ── de namen waar de ruleset op wacht (18-09-2026) ──
# De ruleset op main eist vier checks op naam, en die lijst staat op GitHub.
# Hernoem je hier een job, dan wacht hij op een naam die nooit meer komt: geen
# rood kruis, alleen "Expected — waiting for status to be reported", en elke PR
# blokkeert. Deze twee bouwen dat na.
".github/workflows/tests.yml@@    name: browserproeven (de echte app in een echte browser)@@    name: browserproeven@@test-testgate.js@@een jobnaam is ingekort: de ruleset wacht op een naam die niet meer gerapporteerd wordt"
".github/workflows/tests.yml@@    timeout-minutes: 15\n@@@@test-testgate.js@@een vastgelopen browserproef hangt uren door zonder rood te worden"
".github/workflows/tests.yml@@    name: Geen sleutels in de repo@@    name: Sleutelscan@@test-testgate.js@@de sleutelscan heet anders: elke PR blokkeert stil op de oude naam"
".github/workflows/tests.yml@@    needs: tegenproef-deel\n    if: always()@@    needs: tegenproef-deel@@test-testgate.js@@de verplichte tegenproef draait niet bij een rood deel: skipped telt als geslaagd"
".github/workflows/tests.yml@@        deel: [1, 2, 3, 4, 5, 6, 7, 8]@@        deel: [1, 2, 3, 4]@@test-testgate.js@@de matrix telt vier delen bij --deel K/8: de helft van de tegenproef draait nooit"
# ── de tak zelf bijwerken (18-09-2026, spoor 2 van #238) ──
# De duurste is de derde: het besluit zegt dan wel bijwerken, maar de workflow
# doet er niets mee. De poort staat dan groen getoetst dode code te zijn, en de
# PR blijft wachten op een mens — precies de toestand die dit moest opheffen.
"automerge-besluit.js@@    return { samenvoegen: false, bijwerken: true,@@    return { samenvoegen: false, bijwerken: false,@@test-automerge.js@@de achterstand wordt niet meer bijgewerkt: de PR wacht weer op een mens"
"automerge-besluit.js@@             melden: false, sleutel: 'achterstand' };@@             melden: true, sleutel: 'achterstand' };@@test-automerge.js@@de bot meldt weer wat hij zelf oplost: vals alarm op elke bijgewerkte PR"
".github/workflows/automerge.yml@@              if (b.bijwerken) {@@              if (false) {@@test-automerge.js@@de workflow negeert het bijwerk-besluit: de poort is dode code"
".github/workflows/automerge.yml@@          github-token: \${{ steps.app.outputs.token }}\n          script: |@@          script: |@@test-automerge.js@@github-script valt terug op GITHUB_TOKEN: de bijwerk-push start geen testrun"
".github/workflows/automerge.yml@@                    owner, repo, pull_number: pr.number, expected_head_sha: pr.head.sha@@                    owner, repo, pull_number: pr.number@@test-automerge.js@@bijwerken zonder expected_head_sha: een commit die deze run niet beoordeeld heeft gaat mee"
# ── het icoon en de buildtrigger (03-09-2026) ──
# Twee lijsten over hetzelfde, en de koppeling moet van beide kanten kloppen:
# een pad dat uit de trigger valt, én een kandidaat die erbij komt zonder dat
# de trigger meegaat. Allebei leveren een APK met het oude logo op zonder dat
# er iets rood staat.
".github/workflows/build-apk.yml@@     - 'public/icon-512.png'\n@@@@test-icoonpad.js@@het icoon in public/ start weer geen build (de fout zoals hij was)"
".github/workflows/build-apk.yml@@ICON=\$(ls icon-512.png public/icon-512.png icon-1024.png@@ICON=\$(ls icon-512.png public/icon-512.png icon-1024.png public/logo.png@@test-icoonpad.js@@er komt een iconkandidaat bij die geen build start"
# ── de weg van de build naar de telefoon (03-09-2026) ──
# Drie fouten die allemaal een groene buildhistorie naast een oude app
# opleveren, en de derde is de ergste: een branch-build wordt de publieke
# download, dus ongetoetste code als \"de app\".
".github/workflows/build-apk.yml@@zet \"apk/pidlane.apk\"@@zet \"apk/app.apk\"@@test-apkpad.js@@de build schrijft een andere R2-sleutel dan de Worker leest"
".github/workflows/build-apk.yml@@          poging npx --yes wrangler@4 r2 object get \"\$BUCKET/apk/pidlane.apk\" \\\n            --file=/tmp/terug.apk --remote@@          true@@test-apkpad.js@@de upload wordt niet meer teruggelezen: \"ok\" van het gereedschap telt weer als bewijs"
".github/workflows/build-apk.yml@@        if: github.ref == 'refs/heads/main'\n@@@@test-apkpad.js@@een branch-build mag de publieke APK-download overschrijven"

# ── de locatiepermissie in de BUNDEL (10-09-2026) ──
# Vier vormen van dezelfde fout, en de eerste twee zijn de fout zoals hij er
# echt stond: het app-manifest noemde de permissie niet, dus de merge nam de
# ongegrensde variant van de BT-plugins over en de .aab vroeg locatie op elke
# Android-versie. De oude toets liep met .every() over een lege lijst en stond
# daarom groen. De laatste twee bewaken de poort zelf: leest hij het
# samengevoegde manifest, en eist hij dat de permissie er ís?
".github/workflows/build-apk.yml@@<uses-permission android:name=\"android.permission.ACCESS_FINE_LOCATION\" android:maxSdkVersion=\"30\" />'@@'@@test-geen-gps.js@@de bundel krijgt de locatiepermissie weer ongegrensd van de plugins (de fout zoals hij was)"
".github/workflows/build-apk.yml@@android:name=\"android.permission.ACCESS_FINE_LOCATION\" android:maxSdkVersion=\"30\"@@android:name=\"android.permission.ACCESS_FINE_LOCATION\"@@test-geen-gps.js@@de grens valt van de locatiepermissie af: sensitive permission zonder disclosure"
".github/workflows/build-apk.yml@@android/app/build/intermediates/merged_manifests@@android/app/src@@test-geen-gps.js@@de poort kijkt weer naar het app-manifest en dus langs alles wat een plugin meebrengt"
".github/workflows/build-apk.yml@@              if not regels:\n                  print(\"FOUT: %s staat niet in het samengevoegde manifest.\" % naam)@@              if False:\n                  print(\"FOUT: %s ontbreekt.\" % naam)@@test-geen-gps.js@@de poort staat weer groen als hij niets vindt: geen bewijs telt weer als bewijs"
".github/workflows/build-apk.yml@@<uses-permission android:name=\"android.permission.CAMERA\" />'@@<uses-permission android:name=\"android.permission.CAMERA\" />'\n              '\\n    <uses-permission android:name=\"android.permission.RECORD_AUDIO\" />'@@test-privacydekking.js@@er komt een permissie in de bundel die de privacyverklaring niet noemt (de fout zoals CAMERA hem was)"
"public/privacy.html@@houdt de app de processor wakker@@houdt de app de processor in bedrijf@@test-privacydekking.js@@het woord waarmee een lezer de WAKE_LOCK-alinea vindt verdwijnt uit de verklaring"

# ── de schilgrenzen van de Play-app (10-09-2026) ──
# Twee dingen die §16a beloofde en die niemand nakeek. De eerste twee mutaties
# zetten de betaalroute buiten Play weer open vanuit een Airtable-veld; de
# derde zet een APK-download in de app, en dat is distributie buiten Play om
# door een app die Play zelf distribueert.
"public/pidlane-klant.js@@      if (c && c.isNativePlatform && c.isNativePlatform()) return '';@@      if (false) return '';@@test-schilgrenzen.js@@de koopknop kan weer vanuit Airtable in de Play-schil aangezet worden"
"public/pidlane-klant.js@@      console.warn('schildetectie mislukt — betaallink blijft uit', e);\n      return '';@@      console.warn('schildetectie mislukt — betaallink blijft uit', e);@@test-schilgrenzen.js@@een kapotte schildetectie laat de betaallink door in plaats van hem dicht te houden"
"public/pidlane-btflow.js@@'Een nieuwe APK-build (met Filesystem- en Share-plugins) lost dit definitief op.<br><br>'+@@'Een nieuwe APK-build (met Filesystem- en Share-plugins) lost dit definitief op. <a href=\"/download/pidlane.apk\">Nu downloaden</a><br><br>'+@@test-schilgrenzen.js@@de app biedt zelf een APK aan: een Play-app die buiten Play om distribueert"

# ── de adminbrowser: /admin/tabel (04-09-2026) ──
# Eén route die in zeven tabellen leest en in vijf schrijft. De fouten die
# hier tellen zijn niet rekenfouten maar weggevallen grendels: ze geven geen
# foutmelding, ze geven méér dan de bedoeling was.
"worker.js@@    if (geheim.indexOf(k) >= 0) {@@    if (false) {@@test-adminbron.js@@de wachtwoordhash en het resettoken gaan mee naar de beheerpagina"
"worker.js@@  const verboden = (b.def.beschermd || []).concat(b.def.geheim || []);@@  const verboden = [];@@test-adminbron.js@@Saldo en PassHash zijn hierlangs tóch te schrijven, buiten het saldoslot om"
# Het anker draagt de laatste commentaarregel mee: sinds het kasboek erbij
# kwam (#83) staat "schrijven: false" twee keer in ADMIN_BRONNEN, en dan bouwt
# een korter anker niets meer na.
"worker.js@@bedoeld. Wijzigen doe je op de configkaart.\n    schrijven: false,@@bedoeld. Wijzigen doe je op de configkaart.\n    schrijven: true,@@test-adminbron.js@@AppConfig is hierlangs te schrijven, langs de sleutelkeuring en de JSON-opslag van /api/config heen"
"worker.js@@  if (Number(m[1]) * 1e3 <= nu) return false;\n  return safeEqual@@  return safeEqual@@test-beheerroute.js@@de beheercookie verloopt nooit: een gestolen cookie geeft voor altijd de pagina"
"worker.js@@  return safeEqual(m[2], await hmacSign(env.SESSION_SECRET, \"beheer|\" + m[1]));@@  return m[2].length > 10;@@test-beheerroute.js@@elke cookie van de goede vorm opent de beheerpagina, zonder handtekening"
"worker.js@@  if (!token || !safeEqual(token, env.ADMIN_TOKEN)) {@@  if (!token) {@@test-beheerroute.js@@elke token opent /beheer"
"worker.js@@Path=/beheer; Max-Age=\${BEHEER_DUUR_S}; HttpOnly; Secure; SameSite=Strict@@Path=/; Max-Age=\${BEHEER_DUUR_S}; Secure@@test-beheerroute.js@@de beheercookie is leesbaar voor script en gaat mee naar de hele app"
"worker.js@@  if (rem.limited) return new Response(beheerPoort(\"Te veel@@  if (false) return new Response(beheerPoort(\"Te veel@@test-beheerroute.js@@de token is onbeperkt te raden"
"worker.js@@    if (await beheerCookieGoed(env, beheerCookieLees(request), nu)) return new Response(BEHEER_HTML@@    if (true) return new Response(BEHEER_HTML@@test-beheerroute.js@@GET /beheer geeft de pagina met alle endpoints zonder token"
"public/.well-known/assetlinks.json@@\"/\": \"/beheer\",\n            \"exclude\": true@@\"/\": \"/beheer\",\n            \"exclude\": false@@test-assetlinks.js@@een link naar /beheer opent de app in plaats van de beheerpagina"
"public/.well-known/assetlinks.json@@\"/\": \"/beheer/*\",\n            \"exclude\": true@@\"/\": \"*\",\n            \"exclude\": true@@test-assetlinks.js@@de uitzondering pakt heel app.pidlane.nl: geen enkele link opent nog de app"
".github/workflows/build-apk.yml@@<data android:pathPrefix=\"/beheer\" />@@<data android:pathPrefix=\"/klant\" />@@test-assetlinks.js@@het manifest sluit het verkeerde pad uit: /beheer opent in de app"

# ── een klant aanmaken vanuit het beheer (04-09-2026) ──
"worker.js@@      if (await klantZoek(env, email))\n        return json({ ok: false, error: \"Dit e-mailadres is al geregistreerd.\" }, 409);@@@@test-klant-aanmaken.js@@hetzelfde adres levert een tweede klantrij op: login pakt de eerste, jij boekt op de tweede bij"
"worker.js@@      if (pass) velden.PassHash = await hashPassword(pass, env);@@      if (pass) velden.PassHash = pass;@@test-klant-aanmaken.js@@het wachtwoord gaat ruw naar Airtable in plaats van gehasht"
"worker.js@@  if (actie !== \"opruimen\" && actie !== \"aanmaken\" && !/^rec[A-Za-z0-9]{14}$/.test(id))@@  if (false)@@test-klant-aanmaken.js@@de uitzondering op de id-eis is te ruim: bijboeken zonder id wordt een PATCH op niets"
"worker.js@@{ fields: { Email: email, Naam: naam || \"\", Opmerking: KLANT_MELDING_MERK } }@@{ fields: { Email: email, Naam: naam || \"\", Opmerking: KLANT_MELDING_MERK, PassHash: \"x\" } }@@test-klantmelding.js@@de melding aan Airtable neemt meer mee dan de mail nodig heeft"
"worker.js@@  for (let i = 0; i < ids.length; i += 10) {\n    const q = ids.slice(i, i + 10)@@  for (let i = 0; i < ids.length; i += 25) {\n    const q = ids.slice(i, i + 25)@@test-klantmelding.js@@de opruimer wist meer dan tien records per verzoek, wat Airtable weigert"
"worker.js@@      if (f.Opmerking === KLANT_MELDING_MERK && Date.parse(rec.createdTime) <= grens) ids.push(rec.id);@@      if (f.Opmerking === KLANT_MELDING_MERK) ids.push(rec.id);@@test-klantmelding.js@@de opruimer wist een melding vóór de mail eruit kon zijn"
"worker.js@@      if (f.Opmerking === KLANT_MELDING_MERK && Date.parse(rec.createdTime) <= grens) ids.push(rec.id);@@      if (Date.parse(rec.createdTime) <= grens) ids.push(rec.id);@@test-klantmelding.js@@de opruimer wist ook de oude klantrijen van vóór de overzet"
"worker.js@@    const melding = klantMeldingAirtable(env, email, naam).catch(@@    const melding = Promise.resolve().catch(@@test-klantmelding.js@@de registratie meldt de nieuwe klant niet meer, de mail naar Support valt weer stil"

# ── De escaping naar Airtable en naar de HTML van de expert (#142, 08-09-2026).
# Allebei dezelfde vorm: er stáát een wachter, maar hij dekt net niet alles af.
# Dat is het soort fout dat groen blijft staan, want de gewone invoer gaat er
# gewoon doorheen — alleen de rand niet.
"worker.js@@  return \"%\" + String(q).replace(/[\\\\%_]/g, (t) => \"\\\\\" + t) + \"%\";@@  return \"%\" + String(q) + \"%\";@@test-formule-escape.js@@een % of _ in het zoekvak van beheer vindt elke rij in plaats van wat er staat (sinds #327 de opvolger van #142)"
"public/pidlane-remote.js@@+getal(r.mn)+@@+r.mn+@@test-remote-tabel.js@@een cijferkolom van de opnametabel gaat weer ruw de HTML in"
"public/pidlane-remote.js@@+getal(r.n)+@@+r.n+@@test-remote-tabel.js@@het aantal metingen gaat weer ruw de HTML in"
"public/pidlane-remote.js@@      o.veh=Object.assign({merk:v.merk||'',@@      o.veh=Object.assign({vin:v.vin||'',merk:v.merk||'',@@test-vstate-vin.js@@de ruwe VIN gaat weer mee in de vstate naar de expert"
"public/pidlane-remote.js@@    return{wmi:vin.slice(0,3),vin_pseudo:_vinPs.ps};@@    return{wmi:vin.slice(0,3),vin_pseudo:_vinPs.ps,vin:vin};@@test-vstate-vin.js@@_vinVoorExpert geeft de VIN zelf mee naast het pseudoniem"
"public/pidlane-remote.js@@        _vlVinPseudoniem(vin).then(ps=>{if(_vinPs.vin===vin&&ps){_vinPs.ps=ps;sendVStateSoon();}})@@        _vlVinPseudoniem(vin).then(ps=>{if(_vinPs.vin===vin&&ps){_vinPs.ps=ps;}})@@test-vstate-vin.js@@het pseudoniem komt nooit bij de expert: na het berekenen volgt geen nieuwe vstate"
"public/pidlane-remote.js@@    let codes=null,err='';@@    let codes=[],err='';@@test-remote-lus.js@@een niet-verbonden telefoon meldt de expert weer 'geen foutcodes'"
"public/pidlane-remote.js@@delete S.pending[id];rej(new Error('telefoon antwoordde niet binnen 15 s'));@@delete S.pending[id];res([]);@@test-remote-lus.js@@een time-out op de foutcodes wordt weer 'alle systemen OK' bij de expert"
"public/pidlane-remote.js@@    return (nu-laatste)>STIL_MS?'stil':'live';@@    return 'live';@@test-remote-lus.js@@de expert ziet stilgevallen live data weer als live"
"public/pidlane-remote.js@@    if(sec>5)return {soort:'stil'@@    if(sec>500)return {soort:'stil'@@test-klantscherm.js@@het meekijkscherm zegt weer 'live' terwijl er niets meer verstuurd wordt"
"public/pidlane-remote.js@@      case 'request-analyze': return 'vraagt een AI-analyse van de opname — dit gebruikt jouw tegoed';@@      case 'request-analyze': return 'vraagt een AI-analyse van de opname';@@test-klantscherm.js@@de klant ziet niet meer dat een AI-analyse van de expert zijn tegoed gebruikt"
"public/pidlane-remote.js@@<span>'+esc(l.tijd)+'</span> '+esc(l.tekst)+'</div>'@@<span>'+l.tijd+'</span> '+l.tekst+'</div>'@@test-klantscherm.js@@expert-acties gaan weer ruw de HTML van het meekijkscherm in"
"public/pidlane-remote.js@@    const basis=[...eigen].filter(p=>!expAlleen.has(p));@@    const basis=[...eigen];@@test-remote-restpunten.js@@de poll-set van de klant groeit weer bij elk verzoek van de expert"
"public/pidlane-remote.js@@    if(!tok)throw new Error('bus bezet — probeer het zo opnieuw');@@    if(!tok){}@@test-remote-restpunten.js@@een expert-verzoek gaat weer tóch de bus op als die bezet is"
"public/pidlane-graph.js@@  if(!r) throw new Error('geen antwoord van de auto op mode 03');@@  if(!r) return codes;@@test-remote-restpunten.js@@geen antwoord op mode 03 wordt weer 'geen foutcodes'"
"public/pidlane-remote.js@@        const sfx=[...new Set((m.pids||[]).map(remPid).filter(Boolean))].slice(0,24);@@        const sfx=[...new Set((m.pids||[]).map(s=>'01'+String(s).toUpperCase().slice(-2)))].slice(0,24);@@test-remote-restpunten.js@@de opname plakt weer 01 voor CA05 en mode 21"
"public/pidlane-remote.js@@    S.dirty[k]=Math.round(val*100)/100;@@    S.dirty[String(pid).slice(2).toUpperCase()]=Math.round(val*100)/100;@@test-remote-sleutel.js@@telemetrie stuurt weer alleen het achtervoegsel: mode-21 210C overschrijft toerental bij de expert"
"public/pidlane-remote.js@@    if(/^[0-9A-F]{2}$/.test(s))return '01'+s;\n    return /^[0-9A-Z]{4,8}$/.test(s)?s:null;@@    return '01'+s;@@test-remote-sleutel.js@@de expert plakt weer altijd 01 voor de sleutel"
"worker.js@@    delete veh.vin;\n    if (!veh.wmi && ruw)@@    if (!veh.wmi && ruw)@@test-vstate-vin.js@@de Worker bewaart een ruwe VIN van een oude app weer in de opslag"
"worker.js@@      if (!verzoekToegestaan(req, socketNiveau(att, this._meta))) {@@      if (false) {@@test-toestemming.js@@de Worker stuurt een opname of AI-analyse weer door zonder toestemming van de klant"
"worker.js@@  if (niveau == null) return true;\n@@\n@@test-toestemming.js@@een local van vóór #645 kan ineens geen opname of analyse meer"
"worker.js@@  if (!t || t.niveau !== \"volledig\" || t.blijvend) return t;@@  return t;@@test-toestemming.js@@volledige toegang blijft staan na een verbindingsprobleem zonder vinkje"
"worker.js@@        verbroken = experts === 0;@@        verbroken = true;@@test-toestemming.js@@één expert die weggaat neemt de toestemming van de andere mee"
"worker.js@@      await this.zetToestemming({ niveau, blijvend: niveau === \"volledig\" && m.blijvend === true });@@      await this.zetToestemming({ niveau, blijvend: m.blijvend === true });@@test-toestemming.js@@blijvend hangt weer los van het niveau"
"worker.js@@      if (!d) {\n        try {\n          ws.send(JSON.stringify({ type: \"vstate-rejected\"@@      if (false) {\n        try {\n          ws.send(JSON.stringify({ type: \"vstate-rejected\"@@test-toestemming.js@@een te grote vstate verdwijnt weer stil in de Durable Object"
"public/pidlane-remote.js@@    'request-analyze':'volledig','request-kaart':'volledig'};@@    'request-analyze':'basis','request-kaart':'volledig'};@@test-toestemming.js@@app en Worker lopen uit de pas: de app laat een AI-analyse toe op basis"
"public/pidlane-remote.js@@      +(v.reden?'<p class=\"rem-stat\">„'+esc(v.reden)+'”</p>':'')@@      +(v.reden?'<p class=\"rem-stat\">„'+v.reden+'”</p>':'')@@test-toestemming.js@@de reden van de expert gaat ruw de HTML van de klant in"
"public/pidlane-remote.js@@    if(Array.isArray(uit.pids)&&uit.pids.length>120){uit.pids=uit.pids.slice(0,120);weg.push('sensorlijst');}@@    if(Array.isArray(uit.pids)&&uit.pids.length>120){uit.pids.length=120;weg.push('sensorlijst');}@@test-toestemming.js@@inkorten voor de server knipt weer in de echte sensorlijst van de app"
"public/pidlane-expertwerk.js@@  function nietsGemeten(vs) { return !vs.scan && !arr(vs.dtc).length && !(vs.voorkennis && vs.voorkennis.mode06); }@@  function nietsGemeten(vs) { return false; }@@test-toestemming.js@@een lege auto heet weer gezond op de werkplek"
"public/pidlane-expertwerk.js@@      var g = s.gelezen || {}, niet = ['bevestigd', 'pending', 'permanent'].filter(function (k) { return g[k] !== true; });@@      var g = s.gelezen || {}, niet = [];@@test-toestemming.js@@een niet gelezen soort foutcodes telt weer als 'geen codes'"
"public/pidlane-remote.js@@    if(/^request-/.test(m.type)&&!verzoekToegestaan(m,m.vast===true?'volledig':S.niveau)){@@    if(false){@@bproef-toestemming.js@@de app van de klant laat een AI-analyse door zonder toestemming"
"public/pidlane-remote.js@@!verzoekToegestaan(m,m.vast===true?'volledig':S.niveau)@@!verzoekToegestaan(m,S.niveau)@@bproef-toestemming.js@@de app van de klant houdt de vaste expert toch tegen"
"public/pidlane-remote.js@@    if(!o||!o.verbonden||o.demo||o.remote||!o.sleutel)return false;@@    if(!o||!o.verbonden||!o.sleutel)return false;@@test-vasteexpert.js@@inleren start ook in demo of als expert op afstand"
"public/pidlane-remote.js@@    return !(o.gedaan&&o.gedaan[o.sleutel]);@@    return true;@@test-vasteexpert.js@@dezelfde auto wordt bij elke verbinding opnieuw ingeleerd"
"public/pidlane-remote.js@@    return !(b.discovery>0||b.health>0||b.kaart);@@    return true;@@bproef-kaart.js@@het inleren start midden in een trage gezondheidscheck"
"public/pidlane-remote.js@@    if(kaartLoopt)return '⏸ Volledige kaart bezig@@    if(false)return '⏸ Volledige kaart bezig@@test-vasteexpert.js@@tijdens de volledige kaart krijgt de expert weer het alarm 'app op de achtergrond'"
"public/pidlane-remote.js@@        try{stap({kaart:'stap',stap:stappen[i][0],nr:i+1,van:stappen.length});}catch(e){console.warn('Voortgang van de kaart niet gemeld',e);}@@@@bproef-kaart.js@@de klant en de expert zien de stappen van de kaart niet meer"
"worker.js@@      const v = vasteExpertVan(p, this._meta);@@      const v = this._meta && Array.isArray(this._meta.vast) ? this._meta.vast[0] : null;@@test-vasteexpert.js@@elke expert die zich meldt krijgt de vaste toegang, niet alleen de gekoppelde"
"worker.js@@  return !!(p && p.u && p.u !== \"legacy\" && p.r && p.r !== \"klant\" && p.r !== \"demo\");@@  return !!(p && p.u);@@test-vasteexpert.js@@een klant of demo kan een koppelcode maken of als vaste expert doorgaan"
"worker.js@@    if (b.akkoord !== KP_EXPERT_VERSIE) return@@    if (false) return@@test-vasteexpert.js@@koppelen kan weer zonder akkoord van de klant"
"worker.js@@      c.db.prepare(\"DELETE FROM kp_expertcode WHERE code = ?\").bind(code)@@      c.db.prepare(\"SELECT ?\").bind(code)@@test-vasteexpert.js@@een koppelcode is meer dan één keer te gebruiken"
"worker.js@@        this._meta.vast = [];\n        await this.ctx.storage.put(\"meta\", this._meta);@@        await this.ctx.storage.put(\"meta\", this._meta);@@test-vasteexpert.js@@intrekken midden in de sessie laat de vaste toegang in de sessie staan"
"public/pidlane-voorkennis.js@@            vd[h].score += KENNIS_DUW; vd[h].bekend = true; raakt = true;@@            vd[h].bekend = true; raakt = true;@@test-voorkennis.js@@merkkennis duwt niet meer: een bekend zwak punt met bewijs gaat niet voor"
"public/pidlane-voorkennis.js@@    var rapporten = (ctx.rapporten || []).filter(function (r) { return r && r.id && !r.demo && r.type !== 'pdf'; })@@    var rapporten = (ctx.rapporten || []).filter(function (r) { return r && r.id; })@@test-voorkennis.js@@een demorapport gaat als echt rapport naar de expert"
"public/pidlane-voorkennis.js@@      if (r && r.id === id && !r.demo && r.type !== 'pdf') {@@      if (r && r.id === id) {@@test-voorkennis.js@@de expert kan de tekst van een demorapport opvragen"
"public/pidlane-voorkennis.js@@        h += '<div class=\"rem-stat\"><b>' + (i + 1) + '. ' + esc(k.naam) + '</b>'@@        h += '<div class=\"rem-stat\"><b>' + (i + 1) + '. ' + k.naam + '</b>'@@test-voorkennis.js@@de naam van een verdenking van de peer gaat ruw de HTML van de expert in"
"public/pidlane-voorkennis.js@@          (opties.knop && /^sr\\d+_\\d+$/.test(id) ?@@          (opties.knop ?@@test-voorkennis.js@@een rapport-id van de peer belandt ongetoetst in een onclick"
# ── het proeftegoed hangt aan het account, niet aan het toestel (#113, 08-09-2026) ──
# StartTegoedGegeven is de hele grendel. Legt iemand alGehad plat, dan keert
# elke klik op de link opnieuw KLANT_START_SALDO uit — hetzelfde gat als het
# oude localStorage-tegoed, alleen verplaatst van het toestel naar de route.
"worker.js@@      const alGehad = f.StartTegoedGegeven === true;@@      const alGehad = false;@@test-onboarding-tegoed.js@@de vlag doet niets meer: elke klik op de link keert opnieuw proeftegoed uit"
"worker.js@@    if (!email || !safeEqual(m[3], await bevestigTeken(env, m[1], m[2], email))) return ongeldig();@@    if (!email) return ongeldig();@@test-onboarding-tegoed.js@@een zelfgemaakte bevestigingslink geeft proeftegoed"
"worker.js@@  if (rl.limited) return { ok: false, code: \"te_vaak\", rl };@@@@test-onboarding-tegoed.js@@de bevestigingsmail is onbeperkt te versturen"
"public/pidlane-credits.js@@    creditPer1kOut: 1.75,@@    creditPer1kOut: 3.50,@@test-kasboek.js@@het kostenvenster rekent met een ander tarief dan de afboeking"
"public/pidlane-stijl.css@@.kl-vol:has(> .fc-doos > .kl-meld[data-s=\"err\"]) .fc-ring@@.kl-vol:has(> .fc-doos > .kl-meld[data-s=\"fout\"]) .fc-ring@@bproef-bevestig.js@@versturen mislukt, maar de ring op het wachtwoordscherm blijft blauw"
"public/pidlane-klant.js@@saldo <= 0 ? 'rood' : saldo <= 5 ? 'oranje' : 'vol'@@saldo <= 0 ? 'rood' : 'vol'@@bproef-bevestig.js@@het tegoed is bijna op en de ring in Mijn tokens blijft blauw"
"public/pidlane-stijl.css@@.kl-vol .fc-ring .lang { font-size:21px; letter-spacing:-.03em; }@@@@bproef-bevestig.js@@een saldo van vijf cijfers loopt over de rand van de ring heen"
"public/pidlane-klant.js@@_zetMelding(err, 'bezig', 'Versturen@@_zetMelding(err, 'ok', 'Versturen@@bproef-bevestig.js@@de ring staat al op groen terwijl de herstelmail nog verstuurd wordt"
"public/pidlane-stijl.css@@:has(#onbSurvey:checked):has(#onbAnon:checked)@@:has(#onbSurvey:checked)@@bproef-bevestig.js@@het akkoordscherm wordt groen terwijl een verplicht vinkje ontbreekt"
"public/pidlane-klant.js@@    if (k.akkoordActueel !== true) {@@    if (k.startTegoed !== true || k.akkoordActueel !== true) {@@bproef-bevestig.js@@wie zijn mail nog niet bevestigde moet bij elke login opnieuw akkoord geven"

# ── FILTERED_PIDS op de vorm die de meetketen doorgeeft (#158, 09-09-2026) ──
# De tabel stond op suffixen ('05') terwijl validateAndSmooth() de volledige
# pid toetst, dus laag 2+3 draaiden nergens. Twee kanten om het terug te
# breken, en allebei zijn ze plausibel: één regel in de oude vorm terugzetten,
# of de .slice(2) in fuel.js weer opvoeren die de suffixvorm compenseerde.
# ── Deze mutatie wees tot 10-09-2026 naar test-parser.js, want een suffix in
# FILTERED_PIDS liet laag 2+3 overslaan. Die lagen zijn weg, en toen ontsnapte
# hij: de lijst heeft nog één lezer, pidlane-fuel.js, en de test dáárvan had een
# overgetypte kopie van de tabel. Die kopie is nu de echte lijst uit de bron, en
# daarmee is dit weer een fout die gevangen wordt.
"public/pidlane-datalog.js@@  '0105', // koelwatertemperatuur@@  '05', // koelwatertemperatuur@@test-kerndekking.js@@FILTERED_PIDS staat weer op een suffix, dus een trage sensor telt als dynamisch en heeft ineens een volle reeks nodig"
"public/pidlane-fuel.js@@      const traag=traagSet.has(pid);@@      const traag=traagSet.has(pid.slice(2).toUpperCase());@@test-kerndekking.js@@de kerndekking zoekt weer een suffix in een lijst met volledige PIDs, dus elke trage sensor telt als dynamisch"

# ── De kostenraming hangt aan de uitvoer, niet aan het plafond (08-09-2026) ──
# Vier fouten die je bij deze verbouwing écht kunt maken. Ze delen één gevolg:
# de raming gaat weer met het plafond mee, en dan blokkeert de saldopoort
# klanten zodra iemand max_tokens verhoogt — precies wat deze wijziging moest
# wegnemen. De laatste is de stilste van de vier: geen verkeerd getal maar een
# NaN, en een NaN-vergelijking in preflight() is altijd false.
"public/pidlane-credits.js@@    if (k.uitN > 0) return Math.round(Math.min(max, k.uitGem));@@    if (k.uitN > 0) return Math.round(k.uitGem);@@test-uitvoerschatting.js@@het plafond is geen bovengrens meer voor de raming"
"public/pidlane-credits.js@@    const bak = k.perMax && k.perMax[String(max)];@@    const bak = null;@@test-uitvoerschatting.js@@elk plafond deelt weer één gemiddelde, dus een hulpvraag trekt het rapport omlaag"
"public/pidlane-credits.js@@          gem: bak && bak.n > 0 ? (bak.gem * (1 - wb) + uitTok * wb) : uitTok,@@          gem: bak && bak.n > 0 ? (bak.gem * (1 - wb) + (uitTok / maxTokens) * wb) : (uitTok / maxTokens),@@test-uitvoerschatting.js@@er wordt weer een verhouding tot het plafond opgeslagen in plaats van de echte uitvoer"
"public/pidlane-credits.js@@        if (!isFinite(o.uf) || o.uf <= 0) o.uf = CFG.uitvoerFactor;@@        if (false) o.uf = CFG.uitvoerFactor;@@test-uitvoerschatting.js@@een opslag van vóór deze wijziging geeft NaN in plaats van een raming"

# ── Het meetgat naast het loopgat (#133, 10-09-2026) ──
# De rit van 10-09: de adapter viel 39 s weg terwijl `connected` true bleef,
# en PLRit.gaten() (het loopgat) zag er niets van. Het meetgat vangt dat op
# door te tellen of een al bekende PID deze tik een verschoven stempel had.
# Twee fouten die je hier echt kunt maken: de bekendeTik-guard weglaten (dan
# meldt de openingstik van elke rit zichzelf als meetgat), en het sluiten van
# het interval weglaten (dan groeit een meetgat door tot ver na het herstel).
# De derde is de duurste en is met de hand nagemeten: bij een bevriezing staan
# de pollus en de tiklus samen stil, dus de eerste tik terug leest oude
# stempels. Zonder de loopgat-uitzondering geeft 90 s bevriezing een loopgat
# van 90 s én een meetgat van 5 s — en dan wijst blok 14 tegelijk naar de
# achtergrondkwestie en naar de bus. Dat is de vorm van #77 en #103.
"public/pidlane-ritwaarnemer.js@@if (bekendeTik > 0 && gemetenTik === 0) {@@if (gemetenTik === 0) {@@test-rit.js@@de openingstik van een rit telt zichzelf als meetgat"
"public/pidlane-ritwaarnemer.js@@} else if (meetgatSinds) {@@} else if (false) {@@test-rit.js@@een meetgat sluit niet meer af en groeit door tot na het herstel"
"public/pidlane-ritwaarnemer.js@@if (!loopgatNu) {@@if (true) {@@test-rit.js@@een achtergrondbevriezing opent ook een meetgat en wijst zo naar de bus"

# ── De begeleide run kost alleen nog wat een rit kost (#166, 10-09-2026) ──
# Vier fouten die je bij precies deze verbouwing maakt. De eerste twee zijn de
# terugval: een stilstaande stap weer in de ritronde zetten "omdat het er toch
# bij hoort", en de oogstpoort laten sluiten zonder dat er onder belasting
# gemeten is — dan was de optrekstap voor niets weggehaald. De derde is de
# ladderfout die #64 op 10-09 de kop kostte: het venster opent achter het
# testrunscherm. De vierde is de stille: de poort gaat open op een auto die
# nooit gereden heeft, omdat één waarneming al meetelt.

# ── Vier lezers van hetzelfde gat (#170, 10-09-2026) ──
# Alle vier komen uit de twee verslagen van 10-09 en zijn daar gemeten, niet
# bedacht. De eerste is de oudste en de stilste: de guard die tijdens een run
# het bemonsteren overslaat, returnde vóór `laatstT = nu`, dus boekte de tik ná
# de run een gat ter grootte van die run — en blok 14 stuurde je daarmee naar
# "de adapter, de bus of een vastgelopen sweep". De tweede is de stap die #133
# moet toetsen en alleen het loopgat las, precies het gat dat een losgetrokken
# adapter NIET maakt. De derde draait de duiding van een meetgat om: binnen de
# achtergrond is het de afknijping (#18), niet de bus. De vierde zet de lat van
# tien minuten terug in de #19-proef, die daarmee voor elke ronde onhaalbaar werd.
"public/pidlane-ritwaarnemer.js@@if (zelfOvergeslagen) { laatstLoop = nu; return; }@@if (zelfOvergeslagen) { return; }@@test-rit.js@@een testrun boekt weer zijn eigen loopgat en stuurt je naar de bus"
"public/pidlane-ritwaarnemer.js@@        ? ' — alle meetgaten vallen binnen een periode waarin de app weg was: dan is dit de afgeknepen '@@        ? ' — alle meetgaten vallen buiten elke periode waarin de app weg was: dan is dit de '@@test-gatduiding.js@@een meetgat in de achtergrond wordt weer aan de bus toegeschreven"
"public/pidlane-proeven.js@@      if (blind.length) tekort.push(blind.join(' en ') + ' stond niet in de pollronde');@@      if (blind.length) tekort.push(blind.join(' en ') + ' stond niet in de pollronde');\n      if (duur < 600) tekort.push('maar ' + Math.round(duur / 60) + ' min gereden van de tien');@@test-blok5lijst.js@@de tien minuten staan weer als drempel in de #19-proef"

# ── De onderrand: bereikbaar of vast achter de balk (#172, 10-09-2026) ──
# Deze proef meldde vanaf 01-09 elke rit FOUT, terwijl de bestuurder op 10-09
# in de toestelronde "Alles vrij — er valt niets weg" antwoordde. De meting
# vroeg of #appGrid PASTE in plaats van of je erbij KUNT, en op een pagina die
# scrollt is dat altijd waar en nooit iets waard. De twee fouten die je hier
# echt kunt maken zijn allebei een terugval naar die oude vraag: de
# scrollruimte niet meewegen, of hem wél lezen maar niet aftrekken.
"public/pidlane-ritwaarnemer.js@@  var vast = tekort - rest;                         // wat er ook uitgescrold blijft staan@@  var vast = tekort;                                // wat er ook uitgescrold blijft staan@@test-schermranden.js@@de scrollruimte telt niet meer mee: elke scrollende pagina is weer een bevinding"
"public/pidlane-ritwaarnemer.js@@  var rest = Math.max(0, scrollRest || 0);          // hoeveel er nog te scrollen valt@@  var rest = 1e9;                                   // hoeveel er nog te scrollen valt@@test-schermranden.js@@er is altijd genoeg scrollruimte, dus een echt onbereikbare onderrand valt weg"
# ── Geen wachtwoord in de Play-inzending (#174, 10-09-2026) ──
# Deze repository is PUBLIEK, en §7 van PLAY-INZENDING.md vraagt om een
# reviewaccount met tegoed erop. De sleutelscan in CI zoekt naar API-sleutels
# en tokens, niet naar een wachtwoord in lopende tekst — die vangt dit dus
# niet. De fout die je hier echt maakt is de regex zo smal maken dat hij alleen
# het verzonnen voorbeeld uit zijn eigen tegenproef nog herkent; de controle
# staat dan groen op een document dat wel degelijk lekt.
"public/test-playteksten.js@@[:|=]\\s*([^\\s|*_\\x60]{8,})/i.test(nep);@@[:|=]\\s*(NOOITZOGENOEMD)/i.test(nep);@@test-playteksten.js@@de wachtwoordwachter herkent een echt wachtwoord niet meer"
# ── Union op de verkeerde bestanden (10-09-2026) ──
# .gitattributes haalt de handmatige conflictreparatie weg die op 10-09 in zes
# van zeven inhaalmerges nodig was. Beide fouten hieronder zijn stil: de eerste
# brengt die reparaties terug zonder dat er iets rood wordt, de tweede laat git
# bij een botsing twee keer dezelfde regel JS wegschrijven — en dat is precies
# de klasse fout die hier maanden blijft staan.
".gitattributes@@PIDLANE.md            merge=union@@PIDLANE.md            -merge@@test-gitattributes.js@@PIDLANE.md valt niet meer onder union, dus de conflicten komen terug"
".gitattributes@@CHANGELOG.md          merge=union@@CHANGELOG.md          merge=union\n*.js                  merge=union@@test-gitattributes.js@@union uitgebreid naar JS, waar een verdubbelde regel stil breekt"
# ── de vier weken van CHANGELOG.md (06-11-2026) ──
# Twee echte fouten: een snede die van boven zoekt en zo een nieuwer blok
# meesleept, en een oud blok dat bovenaan geplakt wordt in plaats van gesneden.
"plsnede.js@@  for (let i = k.length - 1; i >= 0 && k[i].dag < grens; i--) van = k[i].regel;@@  for (let i = 0; i < k.length; i++) if (k[i].dag < grens) { van = k[i].regel; break; }@@test-changelogsnede.js@@de snede zoekt van boven en verhuist ook een blok van binnen vier weken"
"CHANGELOG.md@@> oplevering (zie CLAUDE.md), alleen voortaan hier.@@> oplevering (zie CLAUDE.md), alleen voortaan hier.\n\n ═════════════════════════════\n 01-01-2026 — vergeten te snijden\n ═════════════════════════════@@test-changelogsnede.js@@CHANGELOG.md overspant maanden en de test merkt het niet"
# ── plinhaal.js: alleen toevoegingen vanzelf oplossen (08-10-2026) ──
# Elke rem eruit, en de toets moet het zien. Zonder de eerste lost hij een
# echte botsing op door beide versies te houden; zonder de telling plakt hij
# twee blok 5-proeven aan elkaar zoals de handmatige merge van 10-09 deed.
"plinhaal.js@@    if (heeftBasis && basis.length === 0 && !dubbel && einde < regels.length) {@@    if (!dubbel && einde < regels.length) {@@test-plinhaal.js@@een regel die beide takken veranderden wordt opgelost door beide versies te houden"
"plinhaal.js@@    if (heeftBasis && basis.length === 0 && !dubbel && einde < regels.length) {@@    if (heeftBasis && basis.length === 0 && einde < regels.length) {@@test-plinhaal.js@@dezelfde mutatie die beide takken toevoegden staat er na het inhalen twee keer"
"plinhaal.js@@    if ((R.get(r) || 0) !== (O.get(r) || 0) + (H.get(r) || 0) - (B.get(r) || 0)) return r;@@    if (false) return r;@@test-plinhaal.js@@de telling kijkt niet meer: het slot van een proef komt er stil twee keer in"
"plinhaal.js@@      if (c.status !== 0) {@@      if (false) {@@test-plinhaal.js@@na het oplossen ongeldige JS, en de merge blijft gewoon staan"
"plinhaal.js@@  if (git(['status', '--porcelain', '--untracked-files=no']).stdout.trim()) {@@  if (false) {@@test-plinhaal.js@@inhalen begint over niet-vastgelegd werk heen"
"plbrowser.js@@    document.fonts.add(f);@@@@bproef-letters.js@@de browserproeven meten stil met de systeemletter van de machine"
"plbrowser.js@@.sort((x, y) => nr(y) - nr(x))@@.sort((x, y) => nr(x) - nr(y))@@test-plbrowser.js@@de browserproeven kiezen de oudste Playwright-Chromium in plaats van de nieuwste"
"plbrowser.js@@klok: setTimeout(() => stil('geen antwoord op '@@klok: setTimeout(() => void ('geen antwoord op '@@test-plbrowser.js@@een Chromium die geen antwoord geeft houdt de proef weer eindeloos vast"
"plbrowser.js@@  sock.addEventListener('close', () => stil('de verbinding met Chromium viel weg'));@@@@test-plbrowser.js@@een weggevallen Chromium wordt pas na de volle wachttijd gemerkt"
"plbrowser.js@@process.on('exit', () => _chromes.forEach(hardWeg));@@@@test-plbrowser.js@@een rode proef laat zijn browser draaien, tot de runner volloopt en andere proeven stilvallen"
"plbrowser.js@@process.once(s, () => { _stopt = true; allesWeg(i ? 130 : 143); })@@void s@@test-plbrowser.js@@een afgebroken proef laat zijn browser draaien"
"plbrowser.js@@  if (_stopt) return new Promise(() => {});   // de proef stopt al: geen browser meer erbij@@@@test-plbrowser.js@@na een vroege stop starten er nog browsers bij"
"plbrowser.js@@    const hard = setTimeout(() => { hardWeg(ch); setTimeout(ok, 1000); }, geduldMs || 3000);@@    const hard = 0;@@test-plbrowser.js@@een Chromium die SIGTERM negeert blijft draaien en houdt de proef vast"
"plmutate.sh@@    case \$code in 75|124|137) ;; *) rm -f \"\$map/.stil\"; return \$code ;; esac@@    return \$code@@test-plbrowser.js@@een stilgevallen browser telt als gevangen fout, zonder dat er iets gemeten is"
"plbrowser.js@@    ...playwrightPaden(basis),@@@@test-plbrowser.js@@vindChromium zoekt weer niet in de Playwright-versiemappen"
# ── Opnieuw verbinden uit het verbindingspaneel (#302, 26-09-2026) ──
"public/pidlane-adapter.js@@      await handleConnect();@@      await Promise.resolve();@@bproef-adapterpaneel.js@@Opnieuw verbinden hervat bovenop een open verbinding in plaats van eerst te verbreken"
"public/pidlane-adapter.js@@        localStorage.setItem('pl_selectie', JSON.stringify({ pids: [...activePIDs], t: Date.now() }));@@        void 0;@@bproef-adapterpaneel.js@@Opnieuw verbinden bewaart de selectie niet: de hervatstand kan de standaardset van 26 PIDs terugzetten"
"public/pidlane-adapter.js@@    if (nu >= 150 && nu >= min * 1.6) return@@    if (nu >= 150 && nu >= min * 2) return@@test-adapterpaneel.js@@de aanwijzing komt pas bij een verdubbeling en mist de 150 → 272 ms van de rit van 26-09"
# ── Oplevering 26-09: tien punten uit de proefrit (#300) ──
# Elke regel is een fout die bij dit werk echt gemaakt had kunnen worden, en
# die niemand ziet tot hij in de auto zit.
"public/pidlane-archief.js@@  try{ const x=_plBovensteSluitKnop(); if(x){ x.click(); return true; } }@@  try{ const x=null; if(x){ x.click(); return true; } }@@bproef-terugknop.js@@de terugknop kent weer alleen de vaste lijst: de waakronde en de bulkvensters gaan er niet mee dicht"
# (Geen mutatie op de z-index-vergelijking in _plBovensteSluitKnop: nagemeten
# op 26-09-2026 dat die bij overlappende vensters nooit beslist — een ✕ onder
# een ander venster valt al af op elementFromPoint(). bproef-terugknop.js 2b
# toetst het gelijke-z-geval wel, als gedrag.)
"public/pidlane-correlatie.js@@if(rest>0){ uit.push(_bevLaatst[id]);@@if(rest>BEV_MIN_MS){ uit.push(_bevLaatst[id]);@@test-bevindingen.js@@een bevinding die weer goed is verdwijnt meteen: één seconde in beeld, zoals vóór 26-09"
"public/pidlane-credits.js@@    chipTonen: false,@@    chipTonen: true,@@test-tokenchip.js@@de zwevende tokenteller hangt weer in beeld bij klanten"
"public/pidlane-credits.js@@    if (groot || (!klein && !_nietMeerVragen)) {@@    if (!klein && !_nietMeerVragen) {@@test-grotecall.js@@\"niet meer vragen\" slaat ook een call van 85 tokens over (#524)"
"public/pidlane-credits.js@@        jaKnop.disabled = true;@@        jaKnop.disabled = false;@@test-grotecall.js@@een grote call gaat weer door op één tik, zonder het getal over te typen (#524)"
"public/pidlane-credits.js@@      if (groot && !(await _sheet(a, { groot: true, vrij: true }))) throw AfgebrokenFout();@@      @@test-grotecall.js@@de beheerder ziet een grote call weer niet, terwijl hij hem betaalt (#524)"
"public/pidlane-credits.js@@      res.kosten = kosten;@@      res.kosten = kosten; _log('Tegoed afgeboekt: -' + kosten + ' (saldo ' + saldo() + ')', 'info');@@test-grotecall.js@@de afboekregel komt weer vóór het serversaldo en noemt de tussenstand (#524)"
"public/pidlane-auth.js@@  try{ const md=window.PLMeetdienst; if(md && typeof md.stop==='function') await binnen(md.stop()); }@@  try{ }@@test-afmelden.js@@Sluit de app laat de meetdienst draaien: het proces en de BT-socket blijven leven na exitApp()"
"public/pidlane-graph.js@@  w.classList.toggle('buiten', !ok);@@  w.classList.toggle('buiten', false);@@bproef-grafiek.js@@een waarde buiten het normaalbereik staat in de grafiek niet meer in het rood"
"public/pidlane-graph.js@@const GR_MAX = 3;@@const GR_MAX = 6;@@bproef-grafiek.js@@een groep zet weer zes lijnen in de grafiek in plaats van hoogstens drie"
"public/pidlane-totalcheck.js@@  if(!nu.has(sit)) mis.push(@@  if(false) mis.push(@@bproef-systeemtest.js@@de systeemtest kijkt niet meer naar de situatie: rijtests meten en falen tijdens stilstand"
"public/pidlane-totalcheck.js@@  if(typeof window!=='undefined' && window.PLRust) PLRust.elke(1000, tik, 'monitorchip'); else setInterval(tik, 1000);@@  setInterval(tik, 1000);@@bproef-rust.js@@de monitorchip tikt met het scherm uit elke seconde door"
"public/pidlane-totalcheck.js@@if(t.sit==='koud' && koudBijStart===false)@@if(false)@@bproef-systeemtest.js@@de koude-starttest blijft op een warme motor eeuwig wachten in plaats van eerlijk niet getest te heten"
"public/pidlane-bulk.js@@  _blkEl('blkAna').onclick   = function () {@@  _blkEl('blkAna').onclick   = function () { return;@@bproef-vensters.js@@de knop Analyse in de bulk-recorder doet niets: de bulk-analyse is dan nergens meer te openen"
"public/pidlane-btflow.js@@b.style.cssText='position:fixed;bottom:calc(10px + var(--pl-sab,0px) + var(--pl-nav-h,0px));@@b.style.cssText='position:fixed;bottom:10px;@@bproef-schermranden.js@@de balk van de scenariotest valt weer achter de Android-knoppen"
"public/pidlane-sppproef.js@@bottom:calc(12px + var(--pl-sab,0px));z-index:9000;@@bottom:12px;z-index:9000;@@bproef-schermranden.js@@de uitslag van de SPP-proef zakt weer achter de knoppenbalk: de drukste draden zijn onleesbaar (#302)"
# ── De tests gaan mee naar app.pidlane.nl (26-09-2026) ──
# public/.assetsignore houdt 2,3 MB aan tests van de site af. Te smal en een
# testsoort staat alsnog openbaar; te breed en een module van de app wordt niet
# geüpload. Allebei stil tot het live staat.
"public/.assetsignore@@bproef-*.js@@bproef-*.txt@@test-assetsignore.js@@de browserproeven gaan weer mee online"
"public/.assetsignore@@test-*.js@@test-*.js\npidlane-t*.js@@test-assetsignore.js@@een patroon te breed: pidlane-testrun.js en pidlane-theme.js worden niet geüpload"
# ── Een pagina wijst naar een bestand dat er niet is (26-09-2026) ──
# index.html wees maandenlang naar vier iconen die nooit bestaan hebben: vier
# 404's per paginalading, onzichtbaar tot het pre-launch-rapport van Play.
"public/index.html@@<link rel=\"apple-touch-icon\" href=\"apple-touch-icon.png\">@@<link rel=\"apple-touch-icon\" href=\"apple-touch-icon-180.png\">@@test-verwijzingen.js@@index.html wijst naar een icoon dat niet bestaat"
"public/manifest.webmanifest@@\"sizes\": \"192x192\"@@\"sizes\": \"144x144\"@@test-verwijzingen.js@@het manifest belooft een maat die het icoon niet heeft"
# ── §14 belooft iets wat §3 niet kent (10-09-2026) ──
# De release notes zijn een ingedikte §3, met de hand. Een functie erbij zetten
# zonder hem in de beschrijving te noemen is precies de vorm die §16 de kop
# kostte: twee velden die een reviewer allebei leest, met verschillende
# beloftes. Het valt niemand op tot het in de Console staat.
"PLAY-INZENDING.md@@Met Check mijn auto, Slim en Accu & laadsysteem.@@Met Check mijn auto en wielophangingsscanner.@@test-playteksten.js@@de release notes beloven een functie die de beschrijving niet opsomt"
# En andersom: §3 hernoemt een functie, §14 blijft de oude naam beloven. Dat is
# de stillere van de twee — je verbetert de beschrijving en raakt het veld
# ernaast niet aan.
"PLAY-INZENDING.md@@• Conditiescore — hoe je auto@@• Gezondheidsscore — hoe je auto@@test-playteksten.js@@§3 hernoemt een functie en §14 belooft de oude naam nog"
# ── Inloggen kost geen credit meer (#179, 10-09-2026) ──
# Vijf fouten die deze reparatie ongedaan maken, en ze zijn geen van vijven
# verzonnen: de eerste is precies hoe het er tot vandaag in stond, en de
# tweede is de verleiding die hem terugbrengt ("even zeker weten dat het
# model antwoordt"). De laatste drie zijn de stille kant: de ping blijft
# gratis maar gaat groen melden waar /v1/messages weigert, en dan belooft de
# chip een keten die de eerste echte analyse niet waarmaakt.
# ── De inzending is nl-NL only (#177, 10-09-2026) ──
# Niet "er staat een Engels blok in het document" is de fout, maar "de velden
# lopen niet gelijk": dat is precies hoe #177 eruitzag — §1, §2 en §14 met een
# en-US-blok en §3 zonder. Vandaar twee mutaties, één per richting. De tweede
# is de stillere: je vertaalt de volledige beschrijving en vergeet de twee
# velden ernaast, en dan leest een reviewer alsnog twee talen door elkaar.
"PLAY-INZENDING.md@@Je auto live op je scherm: foutcodes, diagnose en je monteur kijkt mee.\n\`\`\`\n@@Je auto live op je scherm: foutcodes, diagnose en je monteur kijkt mee.\n\`\`\`\n\n**Engels (en-US), als je een tweede taal aanzet:**\n\n\`\`\`\nRead your car through an OBD2 adapter and get a diagnosis in plain language.\n\`\`\`\n@@test-playteksten.js@@§2 krijgt een tweede taal terug terwijl §3 er geen heeft (#177)"
"PLAY-INZENDING.md@@De volledige privacyverklaring: app.pidlane.nl/privacy.html\nVragen: support@pidlane.nl\n\`\`\`\n@@De volledige privacyverklaring: app.pidlane.nl/privacy.html\nVragen: support@pidlane.nl\n\`\`\`\n\n**en-US:**\n\n\`\`\`\nPidLane connects over Bluetooth to an OBD2 adapter in your car.\n\`\`\`\n@@test-playteksten.js@@§3 wordt als enige vertaald en loopt weg bij de velden ernaast (#177)"
"public/privacy.html@@<a href=\"mailto:support@pidlane.nl\">support@pidlane.nl</a>@@<a href=\"mailto:info@pidlane.nl\">info@pidlane.nl</a>@@test-playteksten.js@@de privacyverklaring noemt weer een ander contactadres dan de verwijderpagina: een verwijderverzoek valt in de verkeerde bus"
"public/pidlane-auth.js@@    const resp=await plFetch('/v1/ping');@@    const resp=await plFetch('/v1/messages',{method:'POST',json:{model:'claude-sonnet-5',max_tokens:20,messages:[{role:'user',content:'ping'}]}});@@test-inlogkosten.js@@testApiKey() doet bij elke login weer een echte AI-call (#179)"
"worker.js@@  return json({ ok: true, sleutel: clientKey ? \"app\" : \"worker\", rol: session.r, kosten: 0 });@@  await fetch(\"https://api.anthropic.com/v1/messages\", { method: \"POST\", headers: { \"x-api-key\": apiKey }, body: \"{}\" });\n  return json({ ok: true, sleutel: clientKey ? \"app\" : \"worker\", rol: session.r, kosten: 0 });@@test-inlogkosten.js@@de ping toetst de keten weer door het model écht aan te roepen (#179)"
"worker.js@@  if (session.r === \"demo\" || session.u === \"legacy\")\n    return json({ ok: false, error: \"forbidden_role\", hint: \"Dit account heeft geen AI-toegang.\" }, 403);@@@@test-inlogkosten.js@@de ping meldt een werkende AI-keten aan een account dat geen AI mag gebruiken (#179)"
"worker.js@@  if (!apiKey)\n    return json({ ok: false, error: { message: \"Geen API-key beschikbaar in de Worker (check ANTHROPIC_API_KEY secret)\" } }, 401);@@@@test-inlogkosten.js@@de ping meldt groen terwijl er geen sleutel in de Worker staat (#179)"
"worker.js@@      if (url.pathname === \"/v1/ping\" && request.method === \"GET\")\n        return lockOrigin(request, await handlePing(request, env));\n@@@@test-inlogkosten.js@@de pingroute hangt niet meer in de router, dus elke login zet de chip op rood (#179)"

# ── De aanlevering naar de AI (#188, 11-09-2026). Deze module is de enige plek
# die een model vertelt hoe goed de meting was waar hij een oordeel over geeft.
# Een fout hier levert geen foutmelding op maar een verkeerd rapport, en dat is
# de duurste soort: er staat een factuur onder. Vijf fouten die je hier echt kunt
# maken, en die alle vijf stil zijn.
"public/pidlane-aanlevering.js@@      uit.stilsteS = (uit.gemetenPerioden) ? A.stilsteS(0) : null;@@      uit.stilsteS = A.stilsteS(0);@@test-aanlevering.js@@een niet-gemeten stilte gaat als 0 naar de AI: niet gemeten wordt niets aan de hand (#18)"
"public/pidlane-aanlevering.js@@      if (sup && !sup.has(pid)) reden = 'deze auto ondersteunt de sensor niet';\n      else if (act && !act.has(pid))@@      if (act && !act.has(pid)) reden = 'staat niet in de PID-selectie en is dus niet uitgevraagd';\n      else if (sup && !sup.has(pid))@@test-aanlevering.js@@een sensor die de auto niet heeft wordt gemeld als niet-geselecteerd, en de monteur zoekt een knop die niet helpt"
"public/pidlane-aanlevering.js@@      ondersteuningBekend: sup ? true : null,@@      ondersteuningBekend: !!sup,@@test-aanlevering.js@@een ongescande auto leest als een auto die de sensor niet kan: elke ontbrekende sensor wordt weggeverklaard"
"public/pidlane-aanlevering.js@@    if (!m.vraag && !m.set && !m.dekking && !m.gemeten) return '';@@    if (!m.gemeten) return '';@@test-aanlevering.js@@een analyse over een meting die er niet is krijgt geen enkele waarschuwing mee"
"public/pidlane-aanlevering.js@@            if (q && q.status === 'onzin') reden = 'gemeten, maar uitgesloten: ' + q.reden;@@            if (false) reden = q.reden;@@test-aanlevering.js@@een fysiek onmogelijke waarde telt als geleverde dekking terwijl het kwaliteitsblok hem uitsluit"

# ── En de aanroepkant ervan (#188, tweede ronde). De aanroepplekken geven geen
# PID-lijst mee maar de profielnaam die ze tóch al noemen in ensurePIDsActive().
# Die vertaling van naam naar set is de plek waar het stil misgaat: klopt hij
# niet, dan meldt de dekking iets over andere sensoren dan de analyse gebruikte.
"public/pidlane-aanlevering.js@@    basis.concat(prof).forEach@@    [].concat(prof).forEach@@test-aanlevering.js@@BASIS_PIDS loopt niet meer mee: de dekking mist de motorcontext die elke analyse gebruikt"
"public/pidlane-aanlevering.js@@    if (!Array.isArray(prof)) return null;@@    if (!Array.isArray(prof)) return [];@@test-aanlevering.js@@een onbekende profielnaam levert een lege dekking in plaats van geen dekking"
"public/pidlane-fuel.js@@verhelpen?','brandstof'));@@verhelpen?','brandstoff'));@@test-aanlevering.js@@een typefout in een profielnaam: de brandstofanalyse verliest stil haar dekking"

# ── Het ritrapport (#196, 11-09-2026). Hier eindigt de keten: de aanlevering
# hierboven bereikt pas een model als dit rapport overeind blijft. Op de rit van
# 11-09 deed het dat niet — dertien minuten meten, en één regel in het logboek.
# Vijf fouten die alle vijf geen foutmelding opleveren maar een slechter rapport.
"public/pidlane-rit.js@@  ritPauzeLog.push({t:Date.now(), sec:s, faseIdx:ritFaseIdx});@@  ritLogs.push({t:Date.now(), type:'onderbreking', sec:s});@@test-ritrapport.js@@de onderbrekingsregel staat weer tussen de fases: het rapport valt om op Object.values(undefined) (#196)"
"public/pidlane-rit.js@@ (min \${fv(s.min)}, max \${fv(s.max)}, \${s.count} metingen\${!s.ok?', BUITEN NORM':''})\`@@\`@@test-ritrapport.js@@de AI krijgt alleen het gemiddelde: een piek van 4200 rpm onder een gemiddelde van 1500 is onzichtbaar"
"public/pidlane-rit.js@@  const g=(ritPauzeLog||[]).filter(p=>p.faseIdx===i);@@  const g=[];@@test-ritrapport.js@@de weggevallen seconden worden aan geen enkele fase meer toegewezen: een dunne fase leest als een sensor die uitvalt"
"public/pidlane-rit.js@@faseIdx:ritFaseIdx});@@faseIdx:ritFaseIdx+1});@@test-ritrapport.js@@het gat hangt aan de volgende fase: het rapport wijst de verkeerde reeks aan als onbetrouwbaar"
"public/pidlane-rit.js@@    log(\`Rit rapport: de AI-analyse mislukte — \${msg}\`,'err');@@    ;@@test-ritrapport.js@@de stille catch is terug: een mislukte analyse zegt alleen dat er geen rapport is, niet waarom"
"public/pidlane-rit.js@@        .map(l=>l.aiAnalyse ? \`\${l.fase}: \${l.aiAnalyse}\` : '')@@        .map(l=>\`\${l.fase}: \${l.samenvatting||l.desc||''}\`)@@test-ritrapport.js@@de proefrit geeft de koopcheck weer fasenamen zonder bevindingen — een lege uitslag die er gevuld uitziet"

# ── Tekstgrootte en de onderrand (#192, 11-09-2026). S/M/L schalen de app met
# `zoom` op body. `zoom` vermenigvuldigt de UITKOMST van een berekening terwijl
# 100dvh de hele viewport blijft, dus elke hoogte die rechtstreeks uit de
# viewport komt is bij L 13% te lang en valt er onderaan uit. Vier fouten die
# geen foutmelding geven maar een half scherm.
#
# De gedragskant staat in bproef-schermranden.js en NIET hier: plmutate kent
# geen overslaan, en op een toestel zonder Chromium zou die proef exit 0 geven
# en als ONTSNAPT geboekt worden. Die proef draagt zijn eigen tegenproef, zoals
# het commentaar bovenin hem uitlegt. Wat hieronder staat is de broncontrole.
"public/pidlane.css@@  --pl-vh:  calc(100dvh / var(--pl-zoom));@@  --pl-vh:  100dvh;@@test-schermranden.js@@de viewport wordt niet meer door de zoom gedeeld: bij tekstgrootte L is elke schermhoge maat 13% te lang"
"public/pidlane.css@@  zoom: var(--pl-zoom);@@  zoom: 1;@@test-schermranden.js@@de zoomfactor en het getal staan los van elkaar: S en L schalen niets meer, of straks weer het verkeerde"
"public/pidlane.css@@height:var(--pl-top); display:flex; align-items:center; justify-content:space-between; gap:8px; position:sticky;@@height:calc(46px + var(--pl-sat)); display:flex; align-items:center; justify-content:space-between; gap:8px; position:sticky;@@test-schermranden.js@@de topbalk schrijft zijn hoogte weer apart op, dus .app wordt precies het verschil te lang (#58)"
"public/pidlane.css@@body.uiS{ --pl-zoom:0.9; } body.uiL{ --pl-zoom:1.13; --pl-topbar:42px; }@@body.uiS{ --pl-zoom:0.9; } body.uiL{ --pl-zoom:1.13; }@@test-schermranden.js@@tekstgrootte L rekent met een balk van 46px terwijl hij er 42 tekent"

# ── De opslagroute (#132, 11-09-2026). De deelkaart van Android duwt de app
# naar de achtergrond, en dat kost binnen 2 tot 7 seconden de SPP-socket —
# zeven van de zeven afwezigheden in de logboeken van 11-09. Staat er een
# verbinding, dan gaat het bestand daarom rechtstreeks naar een map — sinds
# 27-09 ook zonder, zodat txt en PDF hetzelfde doen. Fouten die geen
# foutmelding geven maar een herverbinding, een venster of een zoekgeraakt
# bestand.
"public/pidlane-motortype.js@@  const pad=await nativeSchrijfDirect(blob,name);@@  const pad=_plVerbindingStaat()?await nativeSchrijfDirect(blob,name):null;@@test-opslagroute.js@@zonder verbinding opent weer de deelkaart: de txt-knoppen doen iets anders dan de PDF-exports (27-09)"
"public/pidlane-motortype.js@@  const pad=await nativeSchrijfDirect(blob,name);@@  const pad=null;@@test-opslagroute.js@@de deelkaart gaat weer open tijdens een rit: elke export kost een herverbinding (#132)"
"public/pidlane-motortype.js@@    if(typeof demoMode!=='undefined' && demoMode) return false;@@@@test-opslagroute.js@@demo telt als verbinding: het logboek beweert dat er een socket gespaard is die er niet is"
"public/pidlane-motortype.js@@  if(pad){@@  if(true){@@test-opslagroute.js@@een mislukt rechtstreeks schrijven meldt succes: het bestand landt nergens en niemand ziet het"

# ── De dubbeltik-tip (#145, 11-09-2026). Hij hing aan renderGauges() en kwam
# dus op het keuzescherm voorbij, waar geen tegel staat — en daarna nooit meer,
# want het slot in localStorage staat dan dicht. Beide fouten hieronder zijn
# stil: de tip verschijnt gewoon niet.
"public/pidlane-pids.js@@  var g = document.getElementById('gGrid');@@  var g = document.getElementById('gauges');@@test-tegeltip.js@@de tip zoekt een container die niet bestaat en verschijnt stil nooit meer"
"public/pidlane-uihelpers.js@@  if(name==='live'){ try{ _tegelTipEenmalig(); }catch(e){ console.warn('Dubbeltik-tip niet getoond:', e); } }@@@@test-tegeltip.js@@de haak op de Live view is weg en niets roept de tip nog aan"

# ── Geld en privacy hadden geen tegenproef (11-09-2026) ──
# Vier van de zwaarste tests in deze repo stonden groen zonder dat iemand ooit
# gemeten had of ze rood kúnnen worden: het saldoslot, het proeftegoed, de
# VIN-pseudonimisering en de toestemmingstekst. Dat zijn precies de vier waar
# een stille fout niet "een knop doet het niet" betekent maar "de klant betaalt
# dubbel" of "een chassisnummer verlaat het toestel".

# Het saldoslot. Beide fouten hieronder zijn de vriendelijke soort: iemand die
# een harde stop wegneemt omdat hij hem overdreven vindt.
"worker.js@@  if (!env.REMOTE_SESSION) throw new Error(\"geen REMOTE_SESSION-binding — saldo kan niet veilig gemuteerd worden\");@@  if (!env.REMOTE_SESSION) return { bezet: false, result: await fn() };@@test-saldo-slot.js@@zonder binding gaat de saldomutatie onbeschermd door in plaats van te stoppen"
"worker.js@@  if (!grendel.ok) return { bezet: true, result: void 0 };@@  if (!grendel.ok) console.log(\"slot bezet, toch proberen\");@@test-saldo-slot.js@@een mislukte grendel wordt genegeerd: twee verzoeken muteren tegelijk hetzelfde saldo"

# Het proeftegoed. De eerste is letterlijk de bug van #49 terug: onbekend saldo
# als proeftegoed lezen, waarna elke wis-actie 25 tokens uitdeelt.
"public/pidlane-credits.js@@    if (raw === null || raw === '') return 0;@@    if (raw === null || raw === '') return 25;@@test-proeftegoed.js@@onbekend saldo leest weer als proeftegoed: wissen deelt tokens uit (#49)"
"public/pidlane-credits.js@@    return !(raw === null || raw === '');@@    return true;@@test-proeftegoed.js@@de derde toestand valt weg: een toestel dat nooit een saldo zag denkt dat het er een heeft"

# De VIN. De tweede is de fout die je niet ziet: alles blijft werken, het
# pseudoniem blijft 16 hextekens en blijft stabiel — maar zonder zout rekent
# een tabel een VIN terug, en dan klopt de toestemmingstekst niet meer.
"public/pidlane-veldlab.js@@    delete v.vin;@@@@test-vin-anoniem.js@@het chassisnummer blijft in het verzonden record staan"
"public/pidlane-veldlab.js@@  const buf=new TextEncoder().encode(VL_VIN_ZOUT+':'+schoon);@@  const buf=new TextEncoder().encode(schoon);@@test-vin-anoniem.js@@het zout valt weg: het pseudoniem is een kale SHA-256 van de VIN en dus terug te rekenen"

# De bugmelding (30-09-2026). Het record en de mail gaan buiten _plVinVoorLog
# om de deur uit; een "handige" VIN erbij voor support is de fout die past.
"public/pidlane-auth.js@@  d.vin=await _plVinVoorLog(v.vin);@@  d.vin=String(v.vin||'');@@test-bugmelding-vin.js@@de bugmelding stuurt en toont het chassisnummer ruw in plaats van het pseudoniem"
"public/pidlane-auth.js@@'Voertuig: '+d.voertuig+@@'Voertuig: '+d.voertuig+' '+String((vehicleInfo||{}).vin||'')+@@test-bugmelding-vin.js@@de mail-terugval zet het chassisnummer achter het voertuig"

# De toestemmingstekst. Beide zijn een redactionele verbetering die de
# juridische lading omgooit — en een eerder gegeven akkoord ongeldig maakt.
"public/pidlane-klant.js@@Dat is pseudonimisering en geen anonimisering: wie ' +@@Dat is volledig anoniem: wie ' +@@test-toestemmingstekst.js@@het akkoordscherm belooft anonimisering die de app niet levert"
"public/pidlane-klant.js@@_vink('onbAnon', 'Meetdata delen onder een pseudoniem',@@_vink('onbAnon', 'Meetdata anoniem delen',@@test-toestemmingstekst.js@@de kop van het vinkje zegt anoniem terwijl de uitleg eronder pseudoniem zegt"

# De pakketnaam (12-09-2026). Het enige veld in de bundel dat na de eerste
# Play-upload onomkeerbaar vastligt, en tot vandaag keek er niets naar. De
# eerste mutatie is de fout die de inzending tegenhield; de tweede haalt de
# poort weg die dat voortaan vóór de upload zichtbaar maakt.
"capacitor.config.json@@\"appId\": \"nl.pidlane.app\",@@\"appId\": \"nl.PidLane.app\",@@test-nativeschil.js@@een hoofdletter in de pakketnaam: Play weigert de bundel met \"Voer een geldige pakketnaam in\""
"capacitor.config.json@@\"appId\": \"nl.pidlane.app\",@@\"appId\": \"pidlane\",@@test-nativeschil.js@@een pakketnaam van één deel, en dat is geen pakketnaam"
".github/workflows/build-apk.yml@@              print(\"── Pakketnaam in de bundel ──\")@@              print(\"── pakket ──\")@@test-nativeschil.js@@de bundelpoort leest de pakketnaam niet meer uit het gebouwde manifest"
# ── de ronde van 16-09-2026 (#210, #211, #212) ──
# Voor het eerst met een andere adapter gemeten: een goedkope ELM327-kloon
# herhaalt frames binnen één antwoord. De parser plakte die echo aan dezelfde
# hexstroom en leverde daardoor niet alleen gaten op maar ook één plausibel
# verkeerd getal — 0110 op 166,51 g/s terwijl een losse 0110 in dezelfde
# seconde 1,45 gaf, binnen de harde limiet en zonder MIST. De eerste vier
# mutaties bouwen elk één helft van die reparatie terug af.
"public/pidlane-diagbundel.js@@if(_pakLen(h, 8) && lenGezien>1 && hex){ echo=true; break; }@@_pakLen(h, 8);@@test-parser.js@@een tweede lengteregel wordt weer genegeerd: de echo schuift de laatste PID eruit"
"public/pidlane-diagbundel.js@@if(_pakLen(delen[0], 2) && lenGezien>1 && hex){ echo=true; break; }@@_pakLen(delen[0], 2);@@test-parser.js@@een lengte vóór een framemarker stopt niet meer: dezelfde echo op één regel glipt erdoor"
"public/pidlane-diagbundel.js@@const kand=kort?[pidByteLen(suf)]:[pidByteLen(suf),1,2,4];@@const kand=[pidByteLen(suf),1,2,4];@@test-parser.js@@op een afgekapt antwoord wordt een PID weer ingekort tot hij past (0134 als één byte)"
"public/pidlane-diagbundel.js@@if(/^7E[0-9A-F]$/.test(laatste)) return false;@@@@test-parser.js@@een CAN-header telt weer als lengte-indicator en de stop slaat bij frame 0 toe"
"public/pidlane-diagbundel.js@@if(echo){ try{ if(window.PLBus && typeof PLBus.noteEcho==='function') PLBus.noteEcho(); }@@if(false){ try{ if(window.PLBus && typeof PLBus.noteEcho==='function') PLBus.noteEcho(); }@@test-parser.js@@de echoteller loopt niet meer: de stop werkt, maar niemand kan zien dát hij werkt"
# En de regelkring eromheen. Het gevaarlijkste hier is niet dat een knop niet
# werkt maar dat hij wél lijkt te werken: een handmatige stand die stilletjes
# weggeregeld wordt, of een advies dat bij een echoënde adapter juist harder
# gaat pollen.
"public/pidlane-plload.js@@mult(){ return this._handmatig ? this._handMult : this._mult; },@@mult(){ return this._mult; },@@test-adapterpaneel.js@@de handmatige stand komt nergens aan: het schuifje beweegt en het tempo niet"
"public/pidlane-plload.js@@    if(this._handmatig || window.PLBasis?.actief()){   // rustige stand: meten, niet regelen\n      this._vorigEcho=s.echoTot; this._vorigVenMs=s.venGemMs;@@    if(false){\n      this._vorigEcho=s.echoTot; this._vorigVenMs=s.venGemMs;@@test-adapterpaneel.js@@de automaat regelt een handmatige keuze binnen twee tikken weer weg"
"public/pidlane-plload.js@@    echoBodem:2,        // hier stopt de automatische krimp@@    echoBodem:1,        // hier stopt de automatische krimp@@test-adapterpaneel.js@@de echo-krimp zakt door naar groep 1 en derdeelt het tempo zonder dat iemand dat koos"
"public/pidlane-plload.js@@    if(erbij>=this.cfg.echoOp){@@    if(erbij>=1){@@test-adapterpaneel.js@@één herhaling is al genoeg om te krimpen: de groep staat binnen een minuut altijd op 2"
"public/pidlane-plload.js@@  if(s!==null) return s===false;@@  if(s!==null) return s===true;@@test-accuatrv.js@@de ATRV-terugval draait om: de i20 zonder 0142 houdt een lege accutegel en een auto mét 0142 krijgt de adapterwaarde"
"public/pidlane-plload.js@@    if(pid==='0142' && plAccuViaAdapter()) continue;@@@@test-accuatrv.js@@0142 gaat naar een ECU die hem ontkent, elke ronde NO DATA naast de ATRV-waarde"
"public/pidlane-plload.js@@  if(!connected || !activePIDs.has('0142')) return false;@@  if(!connected) return false;@@test-accuatrv.js@@ATRV elke twee seconden op de bus, ook als niemand de accuspanning wil zien"
"public/pidlane-adapter.js@@    if (metEcho.length === st.length) {@@    if (false) {@@test-adapterpaneel.js@@het advies negeert herhaalde frames en adviseert harder pollen — precies de verkeerde kant op"
"public/pidlane-data.js@@  batchKleiner(){\n    if(S.batchVast) return false;@@  batchKleiner(){@@test-adapterpaneel.js@@een vastgezette groep wordt alsnog door de automaat verkleind"

# ── 28-09-2026: groep 4–6 en onvolledige antwoorden (#333). De fouten die de
# automaat stil boven de 3 laten komen, een onvolledig antwoord weer als goed
# laten tellen, of de groepsproef iets anders laten meten dan hij zegt.
"public/pidlane-plload.js@@    oordeel: gekregen===0 ? 'leeg' : (mistBekend.length ? 'onvolledig' : 'goed')@@    oordeel: gekregen===0 ? 'leeg' : 'goed'@@test-groepsgrootte.js@@een antwoord met 4 van de 6 PIDs telt weer als geslaagd (#211)"
"public/pidlane-plload.js@@    return typeof w==='number' && w>0 && (t-w)<GROEP_BEKEND_MS;@@    return typeof w==='number' && w>0;@@test-groepsgrootte.js@@een PID van de auto van een uur geleden telt bij deze auto als bekend en laat de groep krimpen"
"public/pidlane-plload.js@@  if(n<GROEP_ONVOL_DREMPEL || groep<=GROEP_ONVOL_BODEM) return false;@@  if(n<GROEP_ONVOL_DREMPEL) return false;@@test-groepsgrootte.js@@onvolledige antwoorden laten de groep doorzakken naar 1 en verdrievoudigen het aantal verzoeken"
"public/pidlane-plload.js@@  if(groep!==_groepVensterN){ _groepVenster=[]; _groepVensterN=groep; }@@  _groepVensterN=groep;@@test-groepsgrootte.js@@groep 3 krimpt op wat groep 4 misdeed"
"public/pidlane-plload.js@@  if(Date.now()>=_groepHoudTot) PLBus.batchGroter();@@  PLBus.batchGroter();@@test-groepsgrootte.js@@na een krimp klimt de groep binnen seconden terug en schommelt hij op een kloon tussen 2 en 3"
"public/pidlane-plload.js@@          if(oordeel.oordeel==='onvolledig') _groepTel(true, oordeel);@@          if(false) _groepTel(true, oordeel);@@bproef-groepsproef.js@@de pollus ziet onvolledige antwoorden niet en blijft op groep 3 met een kloon die de laatste PID laat vallen"
"public/pidlane-data.js@@    const max=vast ? this.GROEP_HAND_MAX : this.GROEP_AUTO_MAX;@@    const max=this.GROEP_HAND_MAX;@@test-groepsgrootte.js@@terug naar de automaat laat de groep op 6 staan"
"public/pidlane-data.js@@    if(S.batchGroep>=this.batchPlafond()) return false;@@    if(S.batchGroep>=this.GROEP_HAND_MAX) return false;@@test-groepsgrootte.js@@de automaat klimt zelf naar groep 6 zonder dat een rit dat bewees"
"public/pidlane-adapter.js@@    for (let i = 1; i < schoon.length; i++) if (schoon[i].pidsPerSec >= best.pidsPerSec * 1.05) best = schoon[i];@@    for (let i = 1; i < schoon.length; i++) if (schoon[i].pidsPerSec >= best.pidsPerSec) best = schoon[i];@@test-groepsgrootte.js@@de groepsproef adviseert een grotere groep voor een winst binnen de meetruis"
"public/pidlane-adapter.js@@        schoon: onvolPct <= 2 && leegPct === 0 && p.echo === 0,@@        schoon: leegPct === 0,@@test-groepsgrootte.js@@de groepsproef adviseert een groep die PIDs verliest of frames herhaalt"
"public/pidlane-adapter.js@@      tok = await PLBus.wait('groepsproef', GP_BUS_WACHT_MS);@@      tok = -1;@@bproef-groepsproef.js@@de groepsproef meet dwars door de pollus heen in plaats van met de bus vast"
"public/pidlane-adapter.js@@        if (typeof plMarkeer === 'function') plMarkeer('groepsproef klaar',@@        if (typeof plMarkeer === 'function') plMarkeer('groepsproef',@@bproef-groepsproef.js@@de groepsproef zet een andere markering dan de meetopdracht voor #333 verwacht, en die blijft voor altijd op nog niet"
"public/pidlane-adapter.js@@    if (!uit.afgebroken) {\n      try {\n        if (typeof plMarkeer@@    if (true) {\n      try {\n        if (typeof plMarkeer@@bproef-groepsproef.js@@een afgebroken groepsproef telt voor de meetopdracht als gedraaid"

# Het antwoordcijfer op groepsverzoeken (#302). Een ELM met ATAT1 zit na elk
# groepsantwoord zijn geleerde wachttijd uit; het cijfer slaat die over. De
# fouten die ertoe doen: het cijfer te vroeg of te laag zetten (dan kapt de
# adapter een antwoord af), het niet meer bijleren, of het niet meer sturen —
# dat laatste is precies de toestand van vóór 28-09 en die is onzichtbaar.
"public/pidlane-plload.js@@      if(!e || e.zeker<ANTWOORDTAL_LEER || !(e.n>=1 && e.n<=15)) return basis;@@      if(!e || !(e.n>=1 && e.n<=15)) return basis;@@test-antwoordtal.js@@het cijfer gaat mee na één antwoord, voordat bekend is of er een tweede ECU meepraat"
"public/pidlane-plload.js@@      else if(f>e.n){ e.n=f; e.zeker=1; }@@      else { e.n=f; e.zeker=1; }@@test-antwoordtal.js@@één antwoord met een ontbrekende PID verlaagt het cijfer, en het volgende antwoord wordt afgekapt"
"public/pidlane-plload.js@@        if(e && oordeel!=='goed' && /41[0-9A-F]{2}/i.test(String(raw||''))){@@        if(false){@@test-antwoordtal.js@@een cijfer dat antwoorden afkapt blijft staan"
"public/pidlane-plload.js@@      if(++e.sinds>=ANTWOORDTAL_HERIJK){ e.sinds=0; return basis; }@@      ++e.sinds;@@test-antwoordtal.js@@het cijfer wordt nooit meer nagemeten, en een ECU die later meepraat wordt afgekapt"
"public/pidlane-plload.js@@    if(/^[0-9A-Fa-f]{4,}$/.test(hex)) n++;       // data; \"008\" (3 tekens) is een lengte@@    if(/^[0-9A-Fa-f]{3,}$/.test(hex)) n++;@@test-antwoordtal.js@@de lengteregel telt als frame en het cijfer is één te hoog, zodat de adapter alsnog zijn wachttijd uitzit"
"public/pidlane-plload.js@@          let cmd=PLAntwoordtal.cmd(basis);@@          let cmd=basis;@@bproef-antwoordtal.js@@de pollus stuurt het geleerde cijfer niet mee en de responstijd loopt weer op zoals in #302"

# De kloon van 22-12-2026: drie PIDs plus cijfer gaf altijd NO DATA.
"public/pidlane-plload.js@@      if(this._lengteUit(basis)) return basis;@@@@test-antwoordtal.js@@een adapter die het cijfer niet kan krijgt het toch, en elke groep van drie kost een seconde NO DATA"
"public/pidlane-plload.js@@    if(!lukt) return;   @@    if(false) return;   @@test-antwoordtal.js@@een stille ECU zet het antwoordcijfer uit op een adapter die het wel kan"

# SPP-antwoorden per event (#302). De browserproeven vervangen _sendBTOnce
# helemaal, dus alleen test-sppevents.js ziet deze laag. De fouten die ertoe
# doen: het eventpad niet gebruiken (terug op 50 ms per commando), na een
# herverbinding op een socket blijven wachten die geen events meer stuurt, een
# SEARCHING afkappen, of nooit terugvallen naar pollen.
"public/pidlane-bt.js@@      if(await _sppEventsKlaar(spp,address)) return await _sppVraagEvent(spp,address,cmd,str,TIMEOUT,myGen);\n@@@@test-sppevents.js@@de SPP-tak pollt weer elke 50 ms en elk commando kost minstens 50 ms"
"public/pidlane-bt.js@@function _sppNieuweSocket(){ window._sppSocketNr=(window._sppSocketNr||0)+1; _sppEv.aan=false; }@@function _sppNieuweSocket(){ }@@test-sppevents.js@@na een herverbinding wacht de app op events van een socket waar ze niet aan staan"
"public/pidlane-bt.js@@    if(!searchExtended && buf.includes('SEARCHING')){ searchExtended=true; deadline=start+13000; continue; }@@    if(false){ }@@test-sppevents.js@@een protocolzoektocht wordt na de gewone deadline afgekapt en het antwoord erna gaat verloren"
"public/pidlane-bt.js@@    if(_sppEv.missers>=SPP_EV_MISSERS) await _sppEventsUit(@@    if(false) await _sppEventsUit(@@test-sppevents.js@@een toestel dat geen events aflevert valt nooit terug naar pollen en elk commando loopt in de time-out"
"public/pidlane-bt.js@@  if(_sppEv.uitVoor===teken) return false;@@  if(false) return false;@@test-sppevents.js@@een plugin die startNotifications weigert, krijgt die vraag vóór elk commando opnieuw"
"public/pidlane-bt.js@@    _sppEv.openstaand=true;@@@@test-sppevents.js@@na een time-out gaat de volgende vraag naar een adapter die nog bezig is, en die slikt haar in"
"public/pidlane-bt.js@@      if(vreemd>=SPP_VREEMD_MAX || !plAndermansAntwoord(cmd,buf+v)) break;@@      break;@@test-sppevents.js@@een verschoven antwoord wordt als het eigen antwoord aangenomen"
# De opruimread alleen na een onnette ronde (01-10-2026): weer elke keer
# flushen kost een brugrondgang per commando, nooit meer flushen laat een half
# laat antwoord aan het volgende plakken.
"public/pidlane-bt.js@@  if(_sppEv.vuil || _sppAltijdFlush()){@@  if(true){@@test-sppevents.js@@vóór elk commando weer een read() over de brug, ook als er niets te ruimen is"
"public/pidlane-bt.js@@    _sppEv.vuil=true;   // de rest van dit antwoord kan nog onderweg zijn@@    // weg@@test-sppevents.js@@na een time-out wordt er niet geruimd en plakt de rest van het late antwoord aan het volgende commando"

# En de laatste meter van die keten: van PLLoad.mult() naar het interval dat de
# scheduler werkelijk gebruikt. Blok 5 dacht op 17-09-2026 dat die meter stuk
# was en meldde FOUT; in werkelijkheid mat de proef tegen de automaat in plaats
# van tegen de handmatige stand (zie §11). Deze twee mutaties zetten vast wat
# er dan wél kapot zou zijn geweest.
"public/pidlane-plload.js@@  const lm=(window.PLLoad&&typeof PLLoad.mult==='function')?PLLoad.mult():1;@@  const lm=1;@@test-adapterpaneel.js@@het schuifje verzet de multiplier wel maar pidPollInterval() kijkt er niet naar"
"public/pidlane-plload.js@@    if(nieuwStand) this._handMult=this._mult;@@    if(nieuwStand) this._handMult=1.0;@@test-adapterpaneel.js@@overnemen springt naar vol tempo in plaats van de stand over te nemen die er stond"

# ── "Welk onderdeel?" wees een gezonde sensor aan (16-09-2026) ──
# De melding kwam uit het gebruik met een schermafdruk erbij: brandstofpeil en
# afstand-met-MIL-aan als "sterke aanwijzing: draadbreuk, stekker of sensor".
# Elke mutatie hieronder zet één van de vier poorten terug waarop dat misging.
# Ze delen één vorm: de module blijft precies zo overtuigd klinken, maar het
# bewijs eronder is weg -- en dat is de dure kant, want deze tekst stuurt
# iemand naar de garage voor een onderdeel dat het doet.
"public/pidlane-onderdeel.js@@      var drempel=Math.max(R.min, iv*R.factor);@@      var drempel=R.min;@@test-onderdeel.js@@de vaste 8-secondendrempel is terug: elke trage sensor is weer kapot (de fout zoals hij gemeld is)"
"public/pidlane-onderdeel.js@@      if(!gevraagd){ uit.wacht.push(pid); return; }@@      if(false){ uit.wacht.push(pid); return; }@@test-onderdeel.js@@stilte telt weer als uitval, ook zonder dat er iets gevraagd is"
"public/pidlane-onderdeel.js@@      if(TELLER_PIDS.has(pid)){ uit.tellers.push(pid); return; }@@      if(false){ uit.tellers.push(pid); return; }@@test-onderdeel.js@@een teller van de ECU krijgt weer een draadbreuk toegedicht"
"public/pidlane-onderdeel.js@@      var stilMs=nu-t-busKrediet(pid);@@      var stilMs=nu-t;@@test-onderdeel.js@@de bus-pauze telt weer als stilte van de sensor: elke sweep levert defecte sensoren op"
"public/pidlane-onderdeel.js@@  if(!S || typeof S.interval!=='function' || typeof S.laatstePoging!=='function') return uit;@@  if(!S){ S={interval:function(){return 1000;},laatstePoging:function(){return Date.now();},laatsteSucces:function(){return 0;},dood:function(){return false;}}; }@@test-onderdeel.js@@zonder cadansregister wordt er alsnog geoordeeld, op een verzonnen tempo"
"public/pidlane-onderdeel.js@@  try{ if(typeof dtcCodes!=='undefined' && Array.isArray(dtcCodes)) codes=dtcCodes.slice(); }@@  try{ if(typeof window._laatsteDTC!=='undefined') codes=window._laatsteDTC.slice(); }@@test-onderdeel.js@@de foutcodes komen weer uit een bron die niet bestaat: de halve module doet niets"
"public/pidlane-onderdeel.js@@        if(c.draait!==true) return null;\n        var map=V('010B');\n        if(map===null||c.rpm===null) return null;\n        if(c.rpm>1200) return null;@@        var map=V('010B');\n        if(map===null||c.rpm===null) return null;\n        if(c.rpm>1200) return null;@@test-onderdeel.js@@met de motor uit leest de inlaatdruk de buitenlucht en dat heet weer een vacuümlek"
"public/pidlane-onderdeel.js@@        if(c.looptijd!==null) return c.looptijd>=600;@@        if(c.looptijd!==null) return true;@@test-onderdeel.js@@elke koude start is weer een kapotte thermostaat"
"public/pidlane-onderdeel.js@@        return reeksOordeel(aanhoudend('0105', function(v){ return v<75; }, 600000, 10));@@        return true;@@test-onderdeel.js@@zonder motorlooptijd wordt koud koelwater weer zonder meer een thermostaat"
"public/pidlane-onderdeel.js@@  if(!R.length && !rails.length && !uitvalKaart){@@  if(!R.length){@@test-onderdeel.js@@het scherm zegt weer \"geen enkel onderdeel aan te wijzen\" boven een rode kaart die er wel een aanwijst"
"public/pidlane-onderdeel.js@@      var n=aanhoudend(pid, function(w){ return Math.abs(w-r.v)<tol; }, RAIL_MIN_MS, RAIL_MIN_N);\n      if(!n) return;@@      var n=1;@@test-onderdeel.js@@één misgelezen frame tegen de eindwaarde is weer genoeg voor een diagnose"
"public/pidlane-onderdeel.js@@      var tol=(typeof r.tol==='number')?r.tol:RAIL_TOL;@@      var tol=RAIL_TOL;@@test-onderdeel.js@@de speling van 0,6 geldt weer voor een signaal dat tot 1,275 loopt: een vette meting is een kortsluiting"
"public/pidlane-onderdeel.js@@        return c.ect===null?null:kmKoelRaak(c.ect);\n      }, {xor:'temp'})@@        return c.ect===null?null:kmKoelRaak(c.ect);\n      })@@test-onderdeel.js@@te koud en te warm straffen elkaar weer af, dus de thermostaatregel haalt de ondergrens nooit"
"public/pidlane-onderdeel.js@@  if(eis==='warmbelast') return c.draait===true && c.warm===true &&\n                                c.belasting!==null && c.belasting>=20;@@  if(eis==='warmbelast') return c.draait===true && c.warm===true;@@test-onderdeel.js@@uitrollen met afgesloten inspuiting levert weer een dode lambdasonde op"
# De ruisdrempel is uit de browserproef gekomen en niet uit het hoofd: op de
# demo-auto, die niets mankeert, stond "EGR-klep" op het scherm op grond van
# één voorwaarde van gewicht 2. Zet hem terug en die kaart komt terug.
"public/pidlane-onderdeel.js@@    var draagt = voor.length>=2 || zwaarste>=3;@@    var draagt = true;@@test-onderdeel.js@@één losse hint van gewicht 2 maakt weer een verdachte"

# ── De testrun levert tijdens de rit aan (17-09-2026, fase 1) ──
# Twee kanten, en de gevaarlijkste is niet "er komt niets" maar "er komt te
# veel": een onbekende veldnaam levert een 422 van Airtable op, waarna de hele
# batch van tien terugkomt in de buffer en elke vijftien seconden opnieuw
# faalt. Dan legt één verkeerde sleutel de hele log plat en niet één regel.
"public/pidlane-auth.js@@        if(AT_KOLOMMEN.has(k)) velden[k]=(typeof w==='boolean'||typeof w==='number')?w:String(w);\n        else staart.push(k+'='+(typeof w==='object'?JSON.stringify(w):String(w)));@@        velden[k]=w;@@test-livelog.js@@elke sleutel gaat als veld naar Airtable: één onbekende naam legt de hele log plat"
"public/pidlane-auth.js@@    const bericht=mailUit(String(message||'')+(staart.length?' · '+staart.join(' '):''));@@    const bericht=mailUit(String(message||''));@@test-livelog.js@@de context achter het bericht valt weer weg — precies de stille fout van vóór vandaag"
"public/pidlane-auth.js@@        Message:    bericht.slice(0,500),@@        Message:    bericht,@@test-livelog.js@@een lange staart omzeilt de grens van 500 tekens"
"public/pidlane-testrun.js@@  if (st === 'FOUT' || st === 'LET OP' || st === 'LETOP') {@@  if (true) {@@test-livelog.js@@elke stap gaat naar de live-log: vijftig regels per rit en de tabel loopt vol"
"public/pidlane-testrun.js@@    _liveSchrijf(st === 'FOUT' ? 'error' : 'opvallend',@@    if (st === 'FOUT') _liveSchrijf('error',@@test-livelog.js@@een LET OP komt onderweg niet meer naar buiten"
"public/pidlane-testrun.js@@  if (blok !== _liveBlok) {\n    _liveBlokKlaar();@@  if (blok !== _liveBlok) {@@test-livelog.js@@een blok wordt nooit afgesloten: er valt onderweg niets af te vinken"
"public/pidlane-testrun.js@@      Demo: !!(typeof demoMode !== 'undefined' && demoMode)@@      Demo: false@@test-livelog.js@@een demo-run komt als echte meting in de tabel"
"public/pidlane-testrun.js@@  } catch (e) {\n    console.warn('Testrun: regel niet naar de live-log gestuurd — de run gaat gewoon door', e);\n    return false;\n  }@@  } finally { }@@test-livelog.js@@een kapotte log sleurt de hele testrun mee"

# ── KWAM HET AAN? (#235, 17-09-2026, nagemeten aan de andere kant van de lijn)
# De logtabel telde die avond 722 regels en nul daarvan kwam van een testrun,
# terwijl gewone regels er diezelfde avond nog in kwamen. Het live-pad was dus
# opgeleverd en niemand kon zien dat er niets doorheen kwam: een mislukte batch
# ging alleen naar console.warn, op een telefoon, tijdens een rit.
# Blok 5 vraagt het nu aan plLiveLogStatus(). Deze vijf fouten laten die vraag
# allemaal een geruststellend antwoord geven dat nergens op slaat.
"public/pidlane-auth.js@@        _atNoteer(true,resp.status,batch.length,'',g);@@        void 0;@@test-livelog.js@@een geslaagde verzending laat geen spoor na: blok 5 ziet nooit een uitslag en kan niets onderscheiden"
"public/pidlane-auth.js@@_atNoteer(false,resp.status,batch.length,reden||('HTTP '+resp.status));@@_atNoteer(true,resp.status,batch.length,reden||('HTTP '+resp.status));@@test-livelog.js@@een geweigerde batch wordt als geslaagd vastgelegd — precies de fout die de hele log platlegt, nu met groen ervoor"
"public/pidlane-auth.js@@      if(Number.isFinite(g)&&g>=batch.length){@@      if(true){@@test-livelog.js@@de Worker mag weer ok zeggen zonder te melden dat hij iets wegschreef: logging_paused leest weer als succes"
"public/pidlane-auth.js@@    _atNoteer(false,null,batch.length,e.message||'netwerkfout');@@    void 0;@@test-livelog.js@@een netwerkfout laat de vorige uitslag staan: de log is weg en blok 5 meldt de verzending van tien minuten geleden"
"public/pidlane-auth.js@@function plLiveLogStatus(){ return _atLaatste?Object.assign({},_atLaatste):null; }@@function plLiveLogStatus(){ return _atLaatste; }@@test-livelog.js@@de beller krijgt de toestand zelf in handen en kan zijn eigen uitslag groen maken"
"public/pidlane-auth.js@@  if(!_atBuffer.length) return;@@  if(false) return;@@test-livelog.js@@een lege buffer telt als geslaagde verzending: 'er stond niets klaar' leest als 'het is aangekomen'"

# En de andere helft: de proef zelf. Deze drie laten hem iets zeggen dat niet
# klopt zonder dat er ook maar iets omvalt — een vals alarm of een vals groen
# tijdens een rit, en dat is precies het soort proef dat genegeerd gaat worden.
"public/pidlane-proeven.js@@      if (na.status === 401 || na.status === 403)@@      if (false)@@test-livelog.js@@een sessie zonder app-token levert FOUT in plaats van LET OP: de proef staat rood op elke run zonder login"
"public/pidlane-proeven.js@@      while ((!na || (voor && na.tijd === voor.tijd)) && gewacht < 5000) {@@      while (!na && gewacht < 5000) {@@test-livelog.js@@een geslaagde verzending van vóór deze proef telt als bewijs: de proef keurt zijn eigen regel goed zonder dat die verstuurd is"
"public/pidlane-proeven.js@@        return { staat: 'LET OP', detail: 'er is geen logadres ingesteld (AIRTABLE_URL leeg)@@        return { staat: 'FOUT', detail: 'er is geen logadres ingesteld (AIRTABLE_URL leeg)@@test-livelog.js@@een ontbrekende voorwaarde wordt als kapot kanaal gemeld"

# ── DE METING IN BEELD HOUDEN (#228, 17-09-2026). Acht fouten die het venster
# stil laten uitvallen of juist stil laten opkomen. Geen ervan geeft een
# foutmelding: het enige symptoom is dat de meetlus tijdens een rit alsnog
# stilvalt, en dat merk je pas bij het lezen van het verslag.
"public/pidlane-pids.js@@  return uit.concat(pool.slice(0,vrij).map(k=>k.pid));@@  return uit.concat(pool.map(k=>k.pid));@@test-overzicht.js@@Overzicht geeft elke bewegende tegel een trendlijn: het maximum van vier is weg en het tekenwerk van Trends terug (#302)"
"public/pidlane-pids.js@@  const pool=kand.filter(k=>uit.indexOf(k.pid)<0 && k.score>SLIM_BEWEEG_DEEL)@@  const pool=kand.filter(k=>uit.indexOf(k.pid)<0)@@test-overzicht.js@@een sensor die stil ligt krijgt toch een trendlijn: een rechte streep die een plek van vier inneemt"
"public/pidlane-pids.js@@  if(_sparkGepland) return;\n  _sparkGepland=true;@@  _sparkGepland=true;@@test-overzicht.js@@elke meetwaarde plant zijn eigen tekenbeurt: zestig per seconde in plaats van vier (#302)"
"public/pidlane-pids.js@@    if(!svg || !svg.getClientRects || svg.getClientRects().length===0) return;@@    if(!svg) return;@@test-overzicht.js@@trendlijnen die niet in beeld zijn worden toch getekend"
"public/pidlane-pip.js@@    if (!f.toggleAan)@@    if (false)@@test-pip.js@@de uitzetknop in de Config doet niets meer: de beheerder zet hem om en het venster komt toch op"
"public/pidlane-pip.js@@    return { aan: true, sleutel: 'ja', reden: f.sensoren@@    if (!f.sensoren) return { aan: false, sleutel: 'geen-selectie', reden: '' };\n    return { aan: true, sleutel: 'ja', reden: f.sensoren@@test-pip.js@@verbonden zonder sensoren gaat het venster niet aan: op het hoofdmenu valt de WebView na wegschakelen stil en komt de verbinding niet terug"
"public/pidlane-pip.js@@      if (v === undefined || v === null || v === '') return true;@@      if (v === undefined || v === null || v === '') return false;@@test-pip.js@@een Config zonder de sleutel leest als UIT: de functie staat nergens aan tot iemand hem expliciet inschakelt"
"public/pidlane-pip.js@@    if (_laatsteVlag === b.aan) return Promise.resolve(b);@@    if (false) return Promise.resolve(b);@@test-pip.js@@elke sync stuurt opnieuw naar de bridge, ook als er niets veranderd is"
"public/pidlane-pip.js@@    return Promise.resolve(p.zetGewenst({ aan: b.aan }))@@    return Promise.resolve(p.zetGewenst({ aan: true }))@@test-pip.js@@de vlag gaat nooit meer uit: de app springt in een klein venster terwijl er niets gemeten wordt"
"public/pidlane-pip.js@@      if (document.body) document.body.classList[_inPip ? 'add' : 'remove']('pl-pip');@@      if (document.body) document.body.classList.add('pl-pip');@@test-pip.js@@de PiP-weergave gaat er nooit meer af: na een keer wegschakelen is de app een zwart scherm met drie getallen"
"public/pidlane-pip.js@@      p.addListener('pipModus', function (ev) { modus(!!(ev && ev.in)); });@@      p.addListener('pipMode', function (ev) { modus(!!(ev && ev.in)); });@@test-pip.js@@de gebeurtenis heet anders dan wat java stuurt: het kleine venster verschijnt nooit en de volle weergave staat in 240x135"
"public/pidlane-pip.js@@    else if (temp !== null && temp >= wH) { staat = 'let';@@    else if (temp !== null && temp > wH) { staat = 'let';@@test-pip.js@@het klokje kleurt pas een graad boven de waarschuwingsgrens: op 105 °C precies blijft het rustig"
"public/pidlane-pip.js@@    var frac = rpm === null ? 0 : Math.max(0, Math.min(1, rpm / SCHAAL_MAX));@@    var frac = rpm === null ? 0 : rpm / SCHAAL_MAX;@@test-pip.js@@boven 7000 tpm draait de naald voorbij het eind van de boog door"
"public/pidlane-pip.js@@        los = Promise.resolve(handleConnect());@@        los = Promise.resolve();@@test-pip.js@@de stopknop sluit het venster zonder te verbreken: de meting loopt onzichtbaar door"
"native/PLPipPlugin.java@@        notifyListeners(\"pipStop\", new JSObject());@@        notifyListeners(\"pipStoppen\", new JSObject());@@test-nativeschil.js@@de stopknop vertrekt onder een andere naam dan waarop de app luistert: hij doet niets"
"public/pidlane-pip.js@@      var n = el('pipNaald'); if (n) n.setAttribute('transform', 'rotate(' + m.hoek.toFixed(1) + ' 95 100)');@@      var n = el('pipNaald');@@bproef-pip.js@@de naald blijft op nul staan terwijl de meetlus waarden binnenkrijgt: het venster lijkt dood"
"native/PLPip.java@@        if (!gewenst) return;@@        if (false) return;@@test-nativeschil.js@@het venster komt op ongeacht wat de app besloot — ook met de functie uitgezet in de Config"
".github/workflows/build-apk.yml@@                  \"        PLPip.leaveHint(this);\",@@                  \"        // haak eruit\",@@test-nativeschil.js@@de enige haak waarop Android PiP toestaat valt weg: alles lijkt in orde en het venster gaat nooit aan"
# ── #277: één rit, alle opdrachten, en groen is gesloten (23-09-2026) ──
# Op 23-09 sloot "adapter eruit" zonder onderbreking en was het scherm groen
# terwijl de knop NOG NIET zei. Eén rit telt wél voor elke opdracht.
# ── #229: een rendercrash neemt het proces niet mee (22-09-2026) ──
"native/PLRender.java@@                return true;\n            }\n        });@@                return false;\n            }\n        });@@test-nativeschil.js@@de luisteraar geeft false: Capacitor geeft dat door en Android schiet het proces af, meetdienst en al"
".github/workflows/build-apk.yml@@                  \"        PLRender.koppel(this, getBridge());\",\n@@@@test-nativeschil.js@@de luisteraar hangt niet meer aan de Java-MainActivity: de plugin bestaat, maar niemand vangt de rendercrash af"
"native/PLRender.java@@                noteer(act, crash);\n@@@@test-nativeschil.js@@de crash wordt niet meer vastgelegd: na de herstart vermomt hij zich als een bevroren proces"
"public/pidlane-render.js@@log(m, 'err')@@log(m, 'warn')@@test-nativeschil.js@@de melding na een rendercrash is een waarschuwing en komt niet meer in D1"
"public/pidlane-render.js@@    _stuurStartregel().then(function () { return p.proef(); }).catch(@@    Promise.resolve(p.proef()).catch(@@test-nativeschil.js@@de proefcrash wacht niet meer op D1: de startregel sterft met de pagina en de crash lijkt onbesteld (23-09-2026 gemeten)"
"public/pidlane-render.js@@    }), plafond]);@@    })]);@@test-nativeschil.js@@geen plafond meer: bij een hangende verbinding gaat de proefcrash nooit af"

# ── DE MEETOPDRACHT VAN BUITEN (#241, 17-09-2026). De keurder is het enige wat
# tussen een rij in Airtable en een meting op een rijdende auto staat. Elke
# fout hieronder laat iets door dat daarna wordt uitgevoerd, en geen ervan
# geeft een foutmelding: de rit draait, het verslag komt binnen, en alleen de
# waarden kloppen niet met wat er gevraagd was.
"public/pidlane-toeschouwer.js@@    if (typeof w.kmh !== 'number' || !isFinite(w.kmh)) return 'onbekend';@@    if (typeof w.kmh !== 'number' || !isFinite(w.kmh)) return 'stil';@@test-toeschouwer.js@@een meetgat telt als stilstand: de voorwaarde stilgestaan raakt vervuld midden op de snelweg (#594)"
"public/pidlane-toeschouwer.js@@        var wacht = (t === 'contact-uit' || k.toestand === null) ? 0 : CFG.minS * 1000;@@        var wacht = 0;@@test-toeschouwer.js@@twee seconden 0 km/h telt als stop: elke dip in de file wordt een gebeurtenis (#594)"
"public/pidlane-toeschouwer.js@@Math.min(nu - k.laatst, CFG.dtMaxMs)@@(nu - k.laatst)@@test-toeschouwer.js@@een bevroren timer in de achtergrond boekt een uur rijden (#594)"
"public/pidlane-toeschouwer.js@@      if (k.toestand !== null) k.gat += dt;@@      k.gat += dt;@@test-toeschouwer.js@@de opstart vóór de eerste verse snelheid telt weer als meetgat: toestand-gat-s 20 op een rit zonder gat (#650)"
"public/pidlane-toeschouwer.js@@    if (_beheerder()) {@@    if (true) {@@test-toeschouwer.js@@een klant krijgt markeringen van een testmiddel in zijn log (#594)"
# ── OP WELKE BRON DRAAIT DE APP (#242, 17-09-2026). Een preview draait dezelfde
# app met andere code; van buiten is het verslag van de twee niet te
# onderscheiden. Elke fout hieronder haalt precies dat onderscheid weg, en geen
# ervan geeft een foutmelding -- je merkt het pas bij het lezen van een rit die
# je opnieuw moet doen.
"public/pidlane-bron.js@@  function isProductie() { return huidige() === PRODUCTIE; }@@  function isProductie() { return huidige().indexOf('pidlane') >= 0; }@@test-bron.js@@een adres met pidlane in de naam telt als productie: de banner blijft weg op een preview"
"public/pidlane-bron.js@@    if (!/^https:\/\/[a-z0-9.-]+(\/|$)/i.test(ruw)) {@@    if (false) {@@test-bron.js@@elk stuk tekst uit de Config wordt een navigatie, ook javascript: en data:"
"public/pidlane-bron.js@@    if (isProductie()) return null;@@    if (false) return null;@@test-bron.js@@de previewbanner staat ook op productie: een waarschuwing die er altijd staat wordt genegeerd"
"public/pidlane-bron.js@@    var doel = isProductie() ? preview() : PRODUCTIE;@@    var doel = preview();@@test-bron.js@@vanaf een preview kom je niet meer terug naar de live-app"
"public/pidlane-bron.js@@      b.textContent = '⚠ PREVIEW — ' + huidige() + ' · dit is niet de live app';@@      b.textContent = 'PREVIEW';@@test-bron.js@@de banner noemt het adres niet meer: je ziet dat het een preview is maar niet welke"
"public/pidlane-onderdeel.js@@    r.vc.forEach(function(vc){ if(voor.indexOf(vc.tekst)>=0 && vc.w>zwaarste) zwaarste=vc.w; });@@    r.vc.forEach(function(vc){ if(vc.w>zwaarste) zwaarste=vc.w; });@@test-onderdeel.js@@het zwaarste gewicht wordt uit alle voorwaarden gehaald in plaats van uit de voorwaarden die aansloegen"
"public/pidlane-onderdeel.js@@        var perL=maf/l;\n        return (perL<0.2) || (perL>2.5);@@        var perL=maf;\n        return (perL<2) || (perL>7);@@test-onderdeel.js@@de oude MAF-grens 2–7 g/s zonder motorinhoud is terug: een gezonde 2,0 liter stationair heet weer defect (#232)"
"public/pidlane-onderdeel.js@@        if(c.rpm===null || c.rpm>1000) return null;\n        if(c.snelheid!==null@@        if(c.rpm===null) return null;\n        if(c.snelheid!==null@@test-onderdeel.js@@de MAF-regel oordeelt weer buiten stationair: vol gas op 91 g/s past dan niet (#232)"
"public/pidlane-onderdeel.js@@        return a===null?null:(a<-25||a>45);@@        return a===null?null:(a<-5||a>45);@@test-onderdeel.js@@de ontstekingsgrens staat weer op −5°: een warme motor die tot −20° terugneemt heet weer een versleten ketting (#231)"
"public/pidlane-onderdeel.js@@    _scanMislukt=false;\n    render();@@    _scanMislukt=false;@@test-onderdeel.js@@na het uitlezen vanuit het paneel wordt er niet opnieuw getekend: er staat nog steeds dat de foutcodes niet uitgelezen zijn (#233)"
"public/pidlane-onderdeel.js@@  h+=softwareHtml(software());\n@@@@test-onderdeel.js@@Welk onderdeel zegt niet meer dat het software kan zijn (#426)"
"public/pidlane-onderdeel.js@@      vinAfwijkend: typeof plVinAfwijkend==='function' && plVinAfwijkend() });@@      vinAfwijkend: false });@@test-onderdeel.js@@Welk onderdeel negeert twee VIN's uit de km-check (#426)"
"public/pidlane-onderdeel.js@@        if(kmLaad(V('0142'), c.rpm)==='onbeslist') return null;\n        return reeksOordeel(aanhoudend('0142', function(v){ var n=kmLaad(v, c.rpm); return n==='fout'||n==='letop'; }, 5000, 3));@@        return reeksOordeel(aanhoudend('0142', function(v){ return v<13.2; }, 5000, 3));@@test-onderdeel.js@@de onderdelenzoeker wijst de dynamo weer aan bij 12,6 V op een auto die slim laadt"
# ── #218: de DTC-vlag zegt "er is gekeken" (22-09-2026) ──
# De vlag ging aan op de eerste regel van scanDTC(); het onderdeelpaneel zei dan
# tijdens de scan en na een fout "geen foutcodes" in plaats van "niet uitgelezen".
"public/pidlane-graph.js@@async function scanDTC(){\n  document.getElementById('bscan').disabled=true;@@async function scanDTC(){\n  window._didDTCScan=true;\n  document.getElementById('bscan').disabled=true;@@test-dtcvlag.js@@de DTC-vlag gaat weer aan vóór het antwoord: tijdens de scan en na een fout heet het geen foutcodes"
"public/pidlane-graph.js@@        body=body.slice(2,2+cnt*4);@@        body=body.slice(0,cnt*4);@@bproef-merken.js@@op CAN telt de telbyte na 43 weer mee als foutcode: de Peugeot met P0420 krijgt P0104"
"public/pidlane-graph.js@@    const isCAN=plProtocolBits(selectedNetwork?.id||'6')>0;@@    const isCAN=/^[6-9A-Ca-c]/.test(String(selectedNetwork?.id||'6'));@@test-dtcprotocol.js@@de A van AUTO maakt K-lijn weer CAN: P0170 + P1570 wordt C3015"
"public/pidlane-graph.js@@    const isCAN=plProtocolBits(selectedNetwork?.id||'6')>0;@@    const isCAN=/^[6-9A-Ca-c]/.test(String(selectedNetwork?.id||'6'));@@bproef-merken.js@@de A van AUTO maakt K-lijn weer CAN: de Mercedes uit 2000 krijgt een spookcode"
# ── #261: afmelden opent geen verbindingsscherm, sluiten verbreekt eerst (22-09-2026) ──
"public/pidlane-auth.js@@  if(typeof connected!=='undefined' && connected) handleConnect();\n}@@  handleConnect();\n}@@test-afmelden.js@@afmelden roept de verbindingsschakelaar weer blind aan en opent zonder verbinding het verbindingsscherm"
"public/pidlane-auth.js@@  try{ if(typeof connected!=='undefined' && connected) await binnen(handleConnect()); }@@  try{ }@@test-afmelden.js@@Sluit de app sluit met een open verbinding: de sessie wordt niet bewaard en de adapter blijft bezet"
"public/pidlane-archief.js@@  if(window._plBackMelding) return;@@  window.plSluitApp?.();\n  if(window._plBackMelding) return;@@test-terugknop.js@@de terugknop gaat via Sluit de app alsnog naar de uitgang"

# ── De aandrijfstatus (17-09-2026). Zes fouten die de balk bovenin de
# Live-weergave stil verkeerd laten staan — en "stil" is hier het punt: een
# toestandsbalk ziet er altijd uit alsof hij iets weet. De eerste is een
# regressie en geen verzinsel: die klem zat er tot vandaag in.
"public/pidlane-plload.js@@     && !(typeof EV_ANKER_SUFFIX!=='undefined' && EV_ANKER_SUFFIX.has(suf))) return 999999;@@     ) return 999999;@@test-aandrijving.js@@de EV-klem is terug: toerental wordt meegepauzeerd en de EV-modus kan zichzelf niet meer opheffen"
"public/pidlane-aandrijving.js@@    return g.heeftGedraaid ? 'STARTSTOP' : 'UIT_VOOR_START';@@    return 'UIT_VOOR_START';@@test-aandrijving.js@@de voorgeschiedenis doet niet meer mee: een start/stop-stop leest als een auto die nog niet gestart is"
"public/pidlane-aandrijving.js@@    if (lt !== null && lt > 0) { uit.heeftGedraaid = true; uit.bronGedraaid = 'looptijd'; return uit; }@@    if (false) { uit.heeftGedraaid = true; uit.bronGedraaid = 'looptijd'; return uit; }@@test-aandrijving.js@@motorlooptijd telt niet meer mee, dus aankoppelen tijdens een start/stop-stop wordt 'motor uit'"
"public/pidlane-aandrijving.js@@    var dood = (nu.ecuLeeft === false) || rpm === null || spd === null ||\n      (_getal(nu.ouderdomMs) !== null && nu.ouderdomMs > D.versMs);@@    var dood = false;@@test-aandrijving.js@@een wegvallende bus wordt als motor-uit gelezen in plaats van als onbekend"
"public/pidlane-aandrijving.js@@      motorDraait = (v && v.motorDraait) ? (rpm > D.rpmUit) : (rpm >= D.rpmAan);@@      motorDraait = (rpm >= D.rpmAan);@@test-aandrijving.js@@de hysterese op het toerental is weg: de balk knippert rond de drempel"
"public/pidlane-aandrijving.js@@      } else if (v.kandidaat === rauw && (t - v.kandidaatSinds) >= D.stabielMs) {@@      } else if (true) {@@test-aandrijving.js@@de stabilisatie staat uit: één mislukt monster verandert de getoonde toestand"

# ── De start/stop-waarneming die het meetcontextvenster voorvult (#64,
# 17-09-2026). Die vraag stond tot vandaag blind in een venster vlak vóór een
# betaalde analyse; nu vult de app hem voor uit wat hij zelf gezien heeft. Drie
# fouten die geen foutmelding geven maar een prompt die iets beweert dat
# niemand gemeten heeft — en dat is precies wat die vraag moest voorkomen.
"public/pidlane-aandrijving.js@@      startStopGezien: !!((v && v.startStopGezien) || toestand === 'STARTSTOP'),@@      startStopGezien: toestand === 'STARTSTOP',@@test-aandrijving.js@@de waarneming verdwijnt zodra de motor weer aanslaat: het venster stelt alleen 'ja' voor als je toevallig bij een stoplicht op Analyseer drukt"
"public/pidlane-aandrijving.js@@      startStopGezien: !!((v && v.startStopGezien) || toestand === 'STARTSTOP'),@@      startStopGezien: !!((v && v.startStopGezien) || toestand === 'STARTSTOP' || toestand === 'UIT_VOOR_START'),@@test-aandrijving.js@@'motor uit vóór de eerste start' telt als start/stop: contact aan is genoeg voor een 'ja' in de prompt"
"public/pidlane-motortype.js@@  if(bf.includes('elektr') || mt.includes('elektr') || /\\bb?ev\\b/.test(mt)) return 'ev';@@  if(bf.includes('elektr') || mt.includes('elektr') || mt.includes('ev')) return 'ev';@@test-hybridebasis.js@@'ev' telt weer als stukje woord: \"Revolution\" heet een elektrische auto"
"public/pidlane-motortype.js@@  if(bf.includes('hybr') || mt.includes('hybr') || /\\b(p|m)?hev\\b/.test(mt)) return 'hybride';@@  if(bf.includes('hybr') || mt.includes('hybr')) return 'hybride';@@test-hybridebasis.js@@een motornaam met HEV of PHEV wordt niet meer als hybride herkend (Kia, Hyundai, Honda e:HEV)"
"public/pidlane-totalcheck.js@@  else if(et!=='ev') g.add('benzine');@@  else if(et==='benzine') g.add('benzine');@@test-hybridebasis.js@@een hybride verliest de benzinetests weer, terwijl hij een benzinemotor heeft"
"public/pidlane-totalcheck.js@@  if(bscMotorTest(t) && !nu.has('motorstabiel')){@@  if(false){@@test-hybridebasis.js@@motortests meten weer zonder draaiende motor: misfire op accurijden geeft twijfel op een gezonde hybride"
"public/pidlane-totalcheck.js@@  return venster.length>=3 && venster.every(x=>typeof x.v==='number' && x.v>400);@@  return venster.length>=3;@@test-hybridebasis.js@@de wachttijd na een motorstart is weg: de basislijn loopt weer over de aanloop"
"public/pidlane-totalcheck.js@@  if(hist[0].t>van) return false;   // de historie reikt niet ver genoeg terug@@@@test-hybridebasis.js@@een motor die net aansloeg heet meteen stabiel zolang er nog geen 6 s historie is"
"public/pidlane-data.js@@{id:'misfire', sit:'constant', motor:true,@@{id:'misfire', sit:'constant',@@test-hybridebasis.js@@de misfire-test mag weer meten terwijl de auto op de accu rijdt"
"public/pidlane-data.js@@     blijft bestaan in bscGroepen(), zodat zo'n test er zonder meer bij kan. */@@     blijft bestaan in bscGroepen(), zodat zo'n test er zonder meer bij kan. */\n  {id:'hv_soc', sit:'contact', groep:'hybride', naam:'HV-batterij SOC', pids:['015B'], uitleg:'SOC blijft binnen 30–80 %', hold:4, band:{lo:25,hi:85}},@@test-hybridebasis.js@@de SOC-test is terug: 015B als laadtoestand keurt een nieuwe hybride-accu af (#430)"
"public/pidlane-voertuigdata.js@@    if(_vb) _setField('verbranding', _vb, src);\n@@@@test-voertuigreset.js@@het RDW zegt diesel-hybride, maar de diesel raakt weer kwijt (#430)"
"public/pidlane-voertuigdata.js@@  const gd=_dossierLees();\n  const pct=dossierPct(gd);@@  const gd=(window.PLGarage&&PLGarage.dossier)?PLGarage.dossier():null;\n  const pct=dossierPct(gd);@@bproef-garage.js@@het voertuigoverzicht blijft in de demo half leeg terwijl het profiel geladen is"
"public/pidlane-voertuigdata.js@@  if(!(d && d.onderhoud===false)){@@  if(true){@@test-dossierpct.js@@onderhoud op uit telt weer mee: het auto-dossier komt nooit boven de 75% en de stip blijft oranje"
"public/pidlane-fuel.js@@    bar.style.display=_aiRingInBeeld() ? 'none' : 'flex';@@    bar.style.display='flex';@@bproef-aanlevering.js@@tijdens de analyse staan de grote ring en de balk onderaan weer allebei in beeld"
"public/pidlane-voertuigdata.js@@const AANDRIJF_MILD_KW = 15;@@const AANDRIJF_MILD_KW = 20;@@test-aandrijfvorm.js@@een Jeep Avenger e-Hybrid (15,6 kW, rijdt elektrisch) heet weer mild"
"public/pidlane-voertuigdata.js@@  if(kwElektrisch!==null && kwElektrisch<=AANDRIJF_MILD_KW && verbranding){@@  if(false){@@test-aandrijfvorm.js@@een mild hybride heet weer hybride en krijgt de EV-logica"
"public/pidlane-voertuigdata.js@@  if(/^OVC/.test(klasse||'')){@@  if(false){@@test-aandrijfvorm.js@@een plug-in met weinig kW wordt mild of serieel: de stekker telt niet meer"
"public/pidlane-garage.js@@    kmh:  { min: 0,   max: 254,@@    kmh:  { min: 0,   max: 255,@@test-garage.js@@de rand van de codering (255 km/u) telt weer als echte snelheid"
"public/pidlane-garage.js@@    var kmh = ritGoed(r, 'kmh', ruw, t);@@    var kmh = ruw;@@test-garage.js@@een losse 255 km/u (0xFF) wordt weer de topsnelheid van een rit"
"public/pidlane-garage.js@@    return Math.abs(v - vorig.v) <= g.sprongPerS * dt + g.marge;@@    return true;@@test-garage.js@@een sprong naar 180 km/u in twee seconden telt weer als topsnelheid"
"public/pidlane-garage.js@@    if (w.kenteken && await rdwNaOpslaan(nv)) nv = voertuig(nv.id) || nv;@@    // RDW pas bij de dagelijkse ronde@@test-garage.js@@na het inleren staat het voertuig weer half leeg tot de dagelijkse RDW-ronde"
"public/pidlane-garage.js@@    if (!v || String(v.kenteken || '').replace(/[^A-Za-z0-9]/g, '')) return null;@@    if (!v) return null;@@test-garage.js@@het kenteken van de verbinding overschrijft weer een kenteken dat bij het voertuig staat"
"public/pidlane-garage.js@@    var koel = ritGoed(r, 'koel', m.koelwater, t), accu = ritGoed(r, 'accu', m.accu, t);@@    var koel = m.koelwater, accu = m.accu;@@test-garage.js@@koelwater 215 °C en accu 0 V tellen weer als uiterste van de rit"
"public/pidlane-garage.js@@    if (ritPlausibel(soort, v, t, r.goed[soort])) { r.goed[soort] = { v: v, t: t }; return v; }@@    if (true) { r.goed[soort] = { v: v, t: t }; return v; }@@test-garage.js@@de plausibiliteitsregel doet niets meer: elke waarde telt"
"public/pidlane-garage.js@@    if (mild) uit.brandstof = mild;@@@@test-garage.js@@een oud profiel dat hybride zegt voor een mild hybride blijft hybride na de RDW-ronde"
"public/pidlane-voertuigdata.js@@  if(!ecvt && kwMotor!==null && kwElektrisch>=kwMotor*AANDRIJF_SERIEEL_FACTOR){@@  if(!ecvt && kwMotor!==null && kwElektrisch>=kwMotor*0.9){@@test-aandrijfvorm.js@@een Corolla (70/72 kW) heet serieel"
"public/pidlane-kenmerk.js@@    if (vorm === 'mild') p.hybride = k(false, 'bewezen', 'mild hybride: ' + vb);@@    if (false) p.hybride = k(false, 'bewezen', 'mild hybride: ' + vb);@@test-aandrijfvorm.js@@PLKenmerk ziet een mild hybride met profiel 'hybride' als volhybride"
"public/pidlane-samenhang.js@@    if (g.vorm === 'serieel' && !(getal(snel) && snel > g.rijKmh)) return 'laden';@@@@test-samenhang.js@@een seriële hybride die stilstaand laadt telt weer als 2500-tpm-proef"
"public/pidlane-samenhang.js@@, liters: O && O.liters ? O.liters(v) : null, vorm: vormLive() });@@, liters: O && O.liters ? O.liters(v) : null });@@test-samenhang.js@@leesApp geeft de aandrijfvorm niet meer door"
"public/pidlane-aandrijving.js@@    if (rijdt) return nu.vorm === 'mild' ? 'ZEILEN' : 'ACCU_RIJDT';@@    if (rijdt) return 'ACCU_RIJDT';@@test-hybridewoorden.js@@een mild hybride die uitrolt heet weer Rijdt op accu en bewijst een hybride"
"public/pidlane-aandrijving.js@@    var lab = (nu.vorm === 'serieel' && LABELS_SERIEEL[toestand]) || LABELS[toestand];@@    var lab = LABELS[toestand];@@test-hybridewoorden.js@@een seriële hybride die stilstaand laadt heet weer Stationair"
"public/pidlane-aandrijving.js@@    var dt = Math.max(0, Math.min(5000, t - vorigT));@@    var dt = Math.max(0, t - vorigT);@@test-hybridewoorden.js@@een gat in de meting verzint minuten rijden op de accu voor de AI"
"public/pidlane-gear.js@@ && p.rpm>=MOTOR_UIT_RPM && !p.los){@@ && !p.los){@@test-gear.js@@rijden op de accu toont weer N bij 50 km/u"
"public/pidlane-gear.js@@      if (this._zonderVersnellingen()){ this._buf=[]; this._zet(null); return; }@@@@test-gear.js@@een e-CVT leert weer nep-versnellingen"
"public/pidlane-archief.js@@  if(rit && rit.accuMs>=10000){@@  if(false){@@test-hybridewoorden.js@@de AI hoort niet meer dat de motor tijdens het rijden uit stond"
"public/pidlane-pidgate.js@@    if(hybride && String(vehicleInfo.verbranding||'')==='diesel') return 'diesel';\n@@@@test-hybridebasis.js@@een diesel-hybride verliest DPF en AdBlue weer als benzinefantoom (#430)"
"public/pidlane-pidgate.js@@    if(ft===19) return 'diesel';\n@@@@test-hybridebasis.js@@0151 hybride diesel valt weer op onbekend (#430)"
"public/pidlane-totalcheck.js@@  if(et==='diesel' || (et==='hybride' && brandstof==='diesel')) g.add('diesel');@@  if(et==='diesel') g.add('diesel');@@test-hybridebasis.js@@een diesel-hybride krijgt weer de benzinetests (#430)"
"public/pidlane-data.js@@  if(motor!=='hybride') return basis;@@  return basis;@@test-hybridebasis.js@@een hybride krijgt weer alleen 'laat hem stationair draaien' (#430)"
"public/pidlane-visueel.js@@  if(elektrisch && heeftVraag) return 'vermogen';@@  if(false) return 'vermogen';@@test-visueel.js@@een hybride houdt de toerennaald die op 0 staat terwijl hij 50 rijdt (#432)"
"public/pidlane-visueel.js@@const VRAAG_KETEN = ['015A','0149','014A'];@@const VRAAG_KETEN = ['015A','0149','014A','0111'];@@test-visueel.js@@de gasklep telt als vermogensvraag: op de accu optrekken staat dan op nul"
"public/pidlane-visueel.js@@  if(extra.contactUit && motor!=='ev'){@@  if(false){@@test-visueel.js@@contact uit en het motorlampje zegt nog Motor aan met de laatste belasting"
"public/pidlane-visprofiel.js@@if(RESERVE_SOORT.indexOf(x.soort)>=0) (reserve||[]).forEach(function(r){ if(k.indexOf(r.pid)<0) k.push(r.pid); });@@@@test-visprofiel.js@@de reserve van Temperatuur doet niets: een ontbrekende sensor laat weer een lege balk"
"public/pidlane-visprofiel.js@@const RESERVE_SOORT = ['thermo', 'balk'];@@const RESERVE_SOORT = ['thermo', 'balk', 'lambda', 'midden'];@@test-visprofiel.js@@de lambdaschaal en de trims krijgen een temperatuur als reserve: ze tonen iets anders dan ze zeggen"
"public/pidlane-visprofiel.js@@      if(r) uit.vervang[x.rol]={ naam:r.naam,@@      if(false) uit.vervang[x.rol]={ naam:r.naam,@@test-visprofiel.js@@een reservesensor staat er met het label van de plek: motorbelasting als KAT in graden"
"public/pidlane-visueel.js@@profielKetens().concat(reserveKetens(heeft, verborgen)).concat(atf ? [[atf.pid]] : []));@@profielKetens().concat(atf ? [[atf.pid]] : []));@@bproef-hyperlane.js@@de reserve wordt nooit aangezet: de lege balk blijft leeg in de echte app"
"public/pidlane-visueel.js@@  if(vorige.soort!==l.soort) return 'grens';\n@@@@test-visueel.js@@een accu die van goed naar laag gaat pulst even zacht als een nieuwe spanning"
"public/pidlane-toon.js@@    if (leer.min === null || leer.min === undefined || n < leer.min) leer.min = n;@@    if (leer.min === null || leer.min === undefined) leer.min = 0;@@test-visueel.js@@de rustwaarde van het pedaal wordt niet geleerd: 0149 staat stil op 25% vraag"
"public/pidlane-visueel.js@@  if(b.v<VERMOGEN.LAAD_MIN_KMH) return 0;@@@@test-visueel.js@@de laadzone slaat uit bij het laatste stukje stilvallen, waar niets meer terugwint"
"public/pidlane-visueel.js@@  return !gear || !!gear.uit;@@  return true;@@test-visueel.js@@het embleem staat weer midden in de meter terwijl de indicator nog over de versnelling nadenkt"
"public/pidlane-visueel.js@@  if(heeftV && vraag>VERMOGEN.RUST){@@  if(heeftV && vraag>VERMOGEN.RUST && !(heeftL && laad>0)){@@test-visueel.js@@vertragen wint van gas geven: de naald slaat naar laden terwijl je optrekt na een bocht"
"public/pidlane-visueel.js@@  if(heeftVraag) return 'vermogen';\n  return null;@@  return null;@@test-visueel.js@@zonder toerental weer geen naald, ook als het pedaal er is"
"public/pidlane-visueel.js@@  if(vis && vis.querySelector && vis.querySelector('.vt-strook')) return false;@@@@test-visueel.js@@met de themakeuze open veegt de duim door de weergaven in plaats van door de thema's"
"public/pidlane-visprofiel.js@@  if(elektrisch(motor) && p.hybride) return p.hybride.plekken;\n@@@@test-visprofiel.js@@een hybride krijgt weer de benzine-Neon: toerental 0 in het midden terwijl hij 50 rijdt (#435)"
"public/pidlane-visprofiel.js@@function standaard(motor){ return elektrisch(motor) ? 'vermogen' : 'basis'; }@@function standaard(motor){ return 'basis'; }@@test-visprofiel.js@@een hybride opent weer op de toerennaald in plaats van de energieweergave"
"public/pidlane-expertwerk.js@@    if (!(getal(omg.breed) >= LAPTOP_BREED)) redenen.push@@    if (false) redenen.push@@test-expertwerk.js@@een telefoon met een muis in een smal venster krijgt de laptopwerkplek"
"public/pidlane-expertwerk.js@@    if (stand === 'uit') return false;@@@@test-expertwerk.js@@de expert zet de werkplek uit en hij komt op een laptop toch terug"
"public/pidlane-expertwerk.js@@      .filter(function (s) { return s && !s.altijdEerst && s.test && (s.test[h] || 0) >= STAP_MIN; })@@      .filter(function (s) { return s && s.test; })@@test-expertwerk.js@@elke meetstap komt in elke procedure, ook als hij het probleem niet toetst"
"public/pidlane-expertwerk.js@@        if (!p || !arr(p.stappen).length) return;@@        if (!p || !arr(p.stappen).length || true) return;@@test-expertwerk.js@@een foutcode krijgt geen controleplan meer bij de expert"
"public/pidlane.css@@#remExpertOv.pl-expertwerk .rem-card { max-width:none; width:100%;@@#remExpertOv.pl-expertwerk .rem-card { max-width:560px; width:100%;@@bproef-expertwerk.js@@de werkplek blijft het smalle telefoonvel op een laptop"
"public/pidlane-expertwerk.js@@      try { if (window.PLNav && !PLNav.garage()) PLNav.zetGarage(true); }@@      try { }@@bproef-expertwerk.js@@de werkplek opent zonder garagemodus"
"public/pidlane-visthema.js@@  try{ const v=localStorage.getItem(SLEUTEL); return geldig(v) ? v : STANDAARD; }@@  try{ return localStorage.getItem(SLEUTEL) || STANDAARD; }@@test-visthema.js@@een onbekende themakeuze komt ongekeurd op de meter"
"public/pidlane-visthema.js@@function themaVoor(gekozen){ return geldig(gekozen) ? gekozen : STANDAARD; }@@function themaVoor(gekozen){ return STANDAARD; }@@test-visthema.js@@het gekozen thema geldt nergens meer"
"public/pidlane-hyperlane.js@@  if(v===null || v===undefined || v==='' || !isFinite(Number(v))) return { st:s, tijd:null };\n@@@@test-hyperlane.js@@een ontbrekende snelheid telt als stilstand en start de 0–100-meting"
"public/pidlane-hyperlane.js@@  s.bpm=volg(s.bpm, doel, dt, .5);@@  s.bpm=doel;@@test-hyperlane.js@@de pols springt bij elke toerenmeting meteen naar zijn doel"
"public/pidlane-hyperlane.js@@  for(let i=0;i<s.x.length;i++) s.x[i]-=dt*POLS_PAPIER;@@  for(let i=0;i<s.x.length;i++) s.x[i]-=dt*POLS_PAPIER*s.bpm/POLS_RUST;@@test-hyperlane.js@@het papier loopt sneller met de pols: de slagen verspringen bij elke toerenmeting (het oude stotteren)"
"public/pidlane-hyperlane.js@@  return !!run && ((run.km>=RUN_KM && run.rijS>=RUN_S)@@  return !!run && ((run.km>=SCORE_KM)@@test-hyperlane.js@@het scorebord komt weer bij elk stoplicht na 0,3 km"
"public/pidlane-hyperlane.js@@((d<0)===!!TREND_LAGER[x.sleutel] ? 'beter' : 'slechter')@@((d>0)===!!TREND_LAGER[x.sleutel] ? 'beter' : 'slechter')@@test-hyperlane.js@@de trend draait om: sneller en zuiniger heten slechter"
"public/pidlane-hyperlane.js@@  if(q.pts.length>PROF_N){@@  if(false){@@test-hyperlane.js@@het snelheidsverloop groeit zonder grens (een lange rit vult het geheugen en het grafiekje)"
"public/pidlane-hyperlane.js@@  else if(stil && !s.power && !s.scoreDicht && mooieRun(_run)){@@  else if(stil && !s.power && mooieRun(_run)){@@bproef-hyperlane.js@@een tik op het bord sluit het, maar het komt meteen weer terug"
"public/pidlane-hyperlane.js@@  const van=punt*LED_VAN;@@  const van=punt*.4;@@test-hyperlane.js@@de schakellampjes branden al ver onder het schakelpunt"
"public/pidlane-hyperlane.js@@  return klem(.65*t+.35*g, 0, 1);@@  return klem(.35*t+.65*g, 0, 1);@@test-hyperlane.js@@het gaspedaal kleurt het scherm sterker dan het toerental: intrappen bij 1500 rpm is al SPORT"
"public/pidlane-visprofiel.js@@    if(x.soort==='hyper'){ if(window.PLHyperlane) PLHyperlane.zet(x.rol, vx, st, !!(ind.vervang && ind.vervang[x.rol]) || !!(w && w.factor) || !!x.eigenRing); return; }@@    if(x.soort==='hyper'){ return; }@@test-hyperlane.js@@Hyperlane krijgt geen meetwaarden: de ringen staan stil"
"public/pidlane-visprofiel.js@@PLHyperlane.zet(x.rol, vx, st, !!(ind.vervang && ind.vervang[x.rol]) || !!(w && w.factor) || !!x.eigenRing); return; }@@PLHyperlane.zet(x.rol, vx, undefined, !!(ind.vervang && ind.vervang[x.rol]) || !!(w && w.factor) || !!x.eigenRing); return; }@@test-hyperlane.js@@het oordeel van het koelwater gaat niet mee: een te hete motor geeft geen alarm"
"public/pidlane-hyperlane.js@@  if(i.koelSt==='danger' || (n(i.koel) && i.koel>=HEET_C)) return 'alarm';\n@@@@test-hyperlane.js@@een te hete motor geeft geen alarmbeeld"
"public/pidlane-hyperlane.js@@i.versn<=-REM_KMHS@@i.versn<=REM_KMHS@@test-hyperlane.js@@elke rustige rit kleurt remlicht-rood"
"public/pidlane-hyperlane.js@@  if(n(i.koel) && i.koel<KOUD_C && !i.motorStil) return 'koud';@@  if(!(i.koel>=KOUD_C) && !i.motorStil) return 'koud';@@test-hyperlane.js@@een auto zonder koelwatersensor staat altijd op MOTOR KOUD"
"public/pidlane-hyperlane.js@@ || (s.los!==null && t-s.los>1)@@@@test-hyperlane.js@@gewoon wegrijden met wat gas blijft LAUNCH tot de volgende stop"
"public/pidlane-hyperlane.js@@ && t-s.stil<=2) s.start=s.stil;@@ && t-s.stil<=2) s.start=t;@@test-hyperlane.js@@de 0–100-tijd begint pas bij de eerste meting met vol gas: elke launch een paar tienden te snel"
"public/pidlane-hyperlane.js@@  if(aan && s.motor===false && s.hist.length){@@  if(aan && !s.motor && s.hist.length){@@test-hyperlane.js@@elke keer Hyperlane openen met draaiende motor geeft een power-up"
"public/pidlane-hyperlane.js@@  if(rit.kmV>=SCORE_KM) t.push(@@  t.push(@@test-hyperlane.js@@een auto zonder verbruiksmeting krijgt een tegel met NaN L/100"
"public/pidlane-hyperlane.js@@return n<10 ? 'leeg'@@return n<5 ? 'leeg'@@test-hyperlane.js@@de tankbalk wordt pas rood bij 5%: te laat om nog rustig te tanken"
"public/pidlane-hyperlane.js@@    uit.push(-g*.55*(1-a*.88), -.46+a*.24);@@    uit.push(g*.55*(1-a*.88), -.46+a*.24);@@test-hyperlane.js@@het G-spoor gaat de verkeerde kant op: tegen het gevoel in, anders dan de G-cirkel"
"public/pidlane-hyperlane.js@@    if(dt>0 && dt<=3){\n      const dk=v*dt/3600;@@    if(dt>0 && dt<=30){\n      const dk=v*dt/3600;@@test-hyperlane.js@@een gemiste meting verzint kilometers in de rit-samenvatting"
"public/pidlane-hyperlane.js@@  if(!rit || !(rit.km>=SCORE_KM)) return null;@@  if(!rit) return null;@@test-hyperlane.js@@elke parkeermanoeuvre geeft een scorebord"
"public/pidlane-hyperlane.js@@  const dt=r.tv==null ? 0 : t-r.tv;@@  const dt=t-r.t;@@test-hyperlane.js@@elke toerenmeting zet de rit-klok terug: de rit blijft op 0 km en het scorebord komt nooit"
"public/pidlane-hyperlane.js@@  if(n(x.versn) && x.versn>=(vorig==='ACCELERATIE' ? ACC_UIT_KMHS : ACC_KMHS)) return@@  if(n(x.versn) && Math.abs(x.versn)>=(vorig==='ACCELERATIE' ? ACC_UIT_KMHS : ACC_KMHS)) return@@test-hyperlane.js@@zacht afremmen heet ACCELERATIE in het hoofdgetal"
"public/pidlane-hyperlane.js@@  if(sc==='alarm' && n(x.koel)) return { w:tekst(x.koel, 0), e:'°C', l:'KOELWATER' };\n@@@@test-hyperlane.js@@een te hete motor toont acceleratie of verbruik in het midden in plaats van de temperatuur"
"public/pidlane-visprofiel.js@@    const label=esc(String(x.kort || kortVan(x.naam)).toUpperCase()+(x.eenheid ? ' '+x.eenheid : ''));@@    const label=({ koel:'KOELW °C', gas:'GAS %', accu:'ACCU V' })[rol];@@test-hyperlane.js@@een zelfgekozen sensor houdt het oude label: GAS % boven een ontstekingshoek"
"public/pidlane-visprofiel.js@@PLHyperlane.zet(x.rol, vx, st, !!(ind.vervang && ind.vervang[x.rol]) || !!(w && w.factor) || !!x.eigenRing); return; }@@PLHyperlane.zet(x.rol, vx, st, false); return; }@@test-hyperlane.js@@een zelfgekozen sensor telt als gas of koelwater: de ontstekingshoek kleurt het scherm en start de 0–100"
"public/pidlane-hyperlane.js@@e[r]=s.verv[r] ? null : @@e[r]=@@test-hyperlane.js@@een vervangen plek telt toch mee in kleur, scènes en rit"
# 10-11-2026: de mutatie "Hartslag gaat naar de tunnel" (actieveVorm) is weg:
# Hartslag staat niet meer in VORMEN, dus die regel bouwt niets meer na.
"public/pidlane-hyperlane.js@@const VORMEN = ['aurora','pulsen','sterren','stil','tunnel'];@@const VORMEN = ['aurora','hartslag','pulsen','sterren','stil','tunnel'];@@test-hyperlane.js@@Hartslag staat weer in de keuze van de achtergrond"
"public/pidlane.css@@.vhl-kop .vhl-modus { font-size:min(3.4cqh, 1.05cqw);@@.vhl-kop .vhl-modus { font-size:3.4cqh;@@bproef-hyperlane.js@@MOTOR KOUD en KOELWATER HEET worden afgekapt naast het versnellingslabel"
"public/pidlane.css@@body.pl-vis-vol .vhl-mid { padding-top:calc(8cqh + var(--pl-sat, 0px)); }@@body.pl-vis-vol .vhl-mid { }@@bproef-hyperlane.js@@liggend met statusbalk en grote tekst schuiven de schakellampjes onder de lampjesbalk"
"public/pidlane-hyperlane.js@@const VS_VENSTER = 1.5, VS_MIN = 0.6;@@const VS_VENSTER = 0.15, VS_MIN = 0;@@test-hyperlane.js@@de versnelling komt weer uit twee metingen: constant 80 km/h geeft ACCELERATIE en REMMEN van 0,4 g"
"public/pidlane-hyperlane.js@@(vorig==='ACCELERATIE' ? ACC_UIT_KMHS : ACC_KMHS)@@ACC_KMHS@@test-hyperlane.js@@het hoofdgetal knippert rond 4 km/h/s tussen ACCELERATIE en verbruik"
"public/pidlane.css@@  body.pl-vis-vol .vhl-pod { width:min(46cqw, 27cqh); }@@  body.pl-vis-vol .vhl-pod { width:74cqw; }@@bproef-hyperlane.js@@staand lopen de ringen over elkaar en van het scherm af"
"public/pidlane.css@@  body.pl-vis-vol .vhl-pod { width:min(46cqw, 27cqh); }@@  body.pl-vis-vol .vhl-pod { width:min(46cqw, 9cqh); }@@bproef-hyperlane.js@@staand krimpen de ringen weer tot 70 px op een telefoon met een hoge lampjesbalk (16-11-2026)"
"public/pidlane.css@@  body.pl-vis-vol .vhl-podium { display:grid; grid-template-columns:1fr 1fr; grid-template-areas:\"l r\" \"m m\";@@  body.pl-vis-vol .vhl-podium { display:grid; grid-template-columns:1fr 1fr; grid-template-areas:\"l l\" \"m m\";@@bproef-hyperlane.js@@staand liggen de twee ringen weer op elkaar in plaats van naast elkaar"
"public/pidlane-hyperlane.js@@  if(midden!=='versnelling' || sc==='alarm' || !gear) return h;@@  if(midden!=='versnelling' || !gear) return h;@@test-hyperlane.js@@in de stand Versnelling verdwijnt een te heet koelwater uit het midden"
"public/pidlane-hyperlane.js@@  if(midden!=='versnelling' || sc==='alarm' || !gear) return h;@@  if(midden!=='versnelling' || sc==='alarm') return h;@@test-hyperlane.js@@een onbekende versnelling geeft een leeg midden"
"public/pidlane-hyperlane.js@@  if(kh) kh.addEventListener('click', wissel);@@@@bproef-hyperlane.js@@een tik op het grote getal wisselt het midden niet meer"
"public/pidlane-hyperlane.js@@    if(k && t){ k.textContent=t; _s.middenT=t; }\n@@@@bproef-hyperlane.js@@het knopje van het midden zegt pas bij de volgende frame wat je koos: in een belaste tab seconden later (#657)"
"public/pidlane-visprofiel.js@@const SCHIL = ['glas','licht','digitaal','neon','telemetrie'];@@const SCHIL = [];@@test-hyperlane.js@@de profielen vallen terug op hun oude kaart zonder achtergrond"
"public/pidlane-hyperlane.js@@  return (j<0 || i<=j) ? 'gas' : null;@@  return 'gas';@@test-hyperlane.js@@in de schil vecht de gasklep met het gaspedaal: de kleur springt heen en weer"
"public/pidlane-hyperlane.js@@querySelector('.vpf-hyper, .vhl-schil, .vhl-basis');@@querySelector('.vpf-hyper, .vhl-basis');@@bproef-hyperlane.js@@de schil start niet: de profielen zonder achtergrond en zonder kleur"
"public/pidlane.css@@  body.pl-vis-vol .vis:is(:has(.vpf-hyper, .vhl-schil), .vhl-basis) .vis-lampen { top:calc(var(--pl-sat, 0px) + 84px); }@@@@bproef-hyperlane.js@@staand vallen de lampjes over het achtergrondknopje en het kruisje"
"public/pidlane.css@@gap:1.5cqh; padding:calc(var(--pl-sat, 0px) + 132px) 0@@gap:1.5cqh; padding:calc(var(--pl-sat, 0px) + 56px) 0@@bproef-lagen.js@@staand ligt de statusbalk weer over de toerenring (28-10-2026, uit de auto)"
"public/pidlane.css@@body:not(.pl-vis-vol) .vis:is(:has(.vpf-hyper, .vhl-schil), .vhl-basis) .vt-knoppen { left:auto; right:0; transform:none; }@@@@bproef-lagen.js@@⛶ ligt in de gewone weergave weer midden over de lampjes"
"public/pidlane-visueel.js@@    try{ PLHyperlane.voed(pid, PLToon.waarde(pid, val), oordeel(pid, val)); }@@    try{ }@@bproef-hyperlane.js@@de basismeter krijgt geen toeren of gas: de kleur staat stil op rustig"
"public/pidlane-hyperlane.js@@querySelector('.vpf-hyper, .vhl-schil, .vhl-basis');@@querySelector('.vpf-hyper, .vhl-schil');@@bproef-hyperlane.js@@de basismeter blijft zonder achtergrond en kleur"
"public/pidlane-visthema.js@@vis.classList.contains('vhl-basis') ? STANDAARD : themaVoor(lees())@@themaVoor(lees())@@bproef-visthema.js@@de basismeter krijgt weer een thema tot de volgende herbouw (de race van 28-10-2026)"
"public/pidlane-visthema.js@@  if(_st.strook && !vis.querySelector('.vt-strook')) vis.insertAdjacentHTML('beforeend', strookHtml(lees()));\n@@@@bproef-visthema.js@@een herbouw van Slim visueel gooit de open themastrook weg: wat je wilde kiezen is ineens verdwenen (#657)"
"public/pidlane-viskaart.js@@MARGE = 16, SPELING = 6;@@MARGE = 16, SPELING = -6;@@test-viskaart.js@@het Maps-venster past niet in het kader dat ervoor gemaakt is"
"public/pidlane-visbeeld.js@@    onder=Math.min(onder, a.t-10); kaart=@@    kaart=@@bproef-viskaart.js@@de ring van Analoog loopt onder het venster van Google Maps door"
"public/pidlane-viskaart.js@@const BEELD = ['rust','analoog'];@@const BEELD = ['rust','analoog','vermogen'];@@bproef-viskaart.js@@een weergave die er niet op gemaakt is biedt toch een Kaartvak aan"
"public/pidlane-visueel.js@@    if(window.PLVisKaart && PLVisKaart.actief()){@@    if(false){@@bproef-viskaart.js@@met het Kaartvak blijft een gekrompen ring klein en is de helft van het scherm leeg"
"public/pidlane.css@@  body.pl-vis-vol .met-kaart[data-kaartkant=\"l\"] > .vk { right:auto; left:var(--vk-rand); }@@@@bproef-viskaart.js@@de kaart naar links zetten laat het kader rechts staan, over de ritcijfers"
"public/pidlane-wow.js@@    if (document.hidden) return true;\n    return !!window.matchMedia@@    return false && !!window.matchMedia@@test-wow.js@@wie minder beweging vraagt krijgt toch de volle show"
"public/pidlane-wow.js@@    if (!_wek || !inBeeld(@@    if (!_wek || false && !inBeeld(@@test-wow.js@@het moment na het verbinden speelt onzichtbaar achter de check"
"public/pidlane-wow.js@@      if (e.textContent !== laatst) return;@@@@test-wow.js@@de oplopende teller schrijft over een verse meting heen"
"public/pidlane-wow.js@@    if (snelheid > 0) return false;\n@@@@test-wow.js@@verbinden tijdens het rijden toont anderhalve tel een verzonnen toerental"
"public/pidlane-foutcodes.js@@window.PLWow) PLWow.uitslag(@@window.PLWow) void (@@bproef-wow.js@@de ring van de check springt meteen op groen"
"public/pidlane-rit.js@@    document.getElementById('welcomeScreen')?.classList.add('hidden');\n    const aiContent@@    const aiContent@@bproef-wow.js@@het ritrapport staat klaar achter Home en je ziet het niet"
"public/pidlane-rit.js@@some(function(x){ return !x.ok; }) ? 'let' : 'ok'@@some(function(x){ return !x.ok; }) ? 'ok' : 'ok'@@test-ritring.js@@een fase met een afwijking telt in de ring mee als in orde"
"public/pidlane.css@@.vis:is(:has(.vpf-hyper, .vhl-schil), .vhl-basis) .vt-thema, .vis:is(:has(.vpf-hyper, .vhl-schil), .vhl-basis) .vt-strook { display:none !important; }@@@@bproef-hyperlane.js@@het palet staat weer op de basismeter"
"public/pidlane-hyperlane.js@@  if(!s.wortel.isConnected || !s.wortel.getClientRects().length){ stop(); return; }@@@@bproef-hyperlane.js@@de tekenlus draait door in een weggegooid of verborgen vak en kost accu"
# Rustig in het midden (30-10-2026): de wachttijd, de directe uitzondering, vol gas en de versnelling die blijft staan.
"public/pidlane-hyperlane.js@@if(h.l!==s.l && (HELD_DIRECT[h.l] || s.t>=HELD_MIN_S)) return nieuw;@@if(h.l!==s.l) return nieuw;@@test-hyperlane.js@@het slimme getal wisselt weer bij elke tik naar wat held() nu kiest"
"public/pidlane-hyperlane.js@@if(h.l!==s.l && (HELD_DIRECT[h.l] || s.t>=HELD_MIN_S)) return nieuw;@@if(h.l!==s.l && s.t>=HELD_MIN_S) return nieuw;@@test-hyperlane.js@@een te heet koelwater wacht zes seconden op zijn beurt"
"public/pidlane-hyperlane.js@@  if(n(x.gas) && x.gas>=VOLGAS) return (n(x.versn)@@  if(false) return (n(x.versn)@@test-hyperlane.js@@bij vol gas staat het verbruik weer in het midden"
"public/pidlane-hyperlane.js@@if(!g){ s.leeg+=dt; s.kand=''; s.kt=0; if(s.leeg>=GEAR_LEEG_S) s.toon=''; return s; }@@if(!g){ s.toon=''; return s; }@@test-hyperlane.js@@een versnelling die even onbekend is, maakt meteen plaats voor het slimme getal"
"public/pidlane-hyperlane.js@@  const nodig=s.toon ? 0 : s.ooit ? GEAR_TERUG_S : 0;@@  const nodig=0;@@test-hyperlane.js@@na twaalf seconden onbekend springt de versnelling bij de eerste meting terug"
"public/pidlane-hyperlane.js@@  const nodig=s.toon ? 0 : s.ooit ? GEAR_TERUG_S : 0;@@  const nodig=s.toon ? .6 : s.ooit ? GEAR_TERUG_S : 0;@@test-hyperlane.js@@na het schakelen wacht het midden weer 0,6 s bovenop PLGear"
# Schakellampjes en de pijl (31-10-2026): naar het schakelpunt van CA11, de rode streep bij hard werk, geen pijl in de hoogste.
"public/pidlane-hyperlane.js@@  return { aan:Math.round(klem((t-van)/(punt-van), 0, 1)*n), max:t>=punt };@@  return { aan:Math.round(klem((t-van)/(punt-van), 0, 1)*n), max:t>=punt*1.1 };@@test-hyperlane.js@@de lampjes knipperen pas ruim voorbij het schakelpunt"
"public/pidlane-hyperlane.js@@  if(hard || !(eco>0)) return race;@@  if(!(eco>0)) return race;@@test-hyperlane.js@@vol gas knipperen de lampjes al op het ecopunt van 2400 tpm"
"public/pidlane-hyperlane.js@@  return !top && punt>0 && toeren!==null@@  return punt>0 && toeren!==null@@test-hyperlane.js@@de pijl omhoog staat er ook in de hoogste versnelling"
"public/pidlane-hyperlane.js@@  if(pe && pe.classList.contains('aan')!==op) pe.classList.toggle('aan', op);@@@@bproef-hyperlane.js@@de pijl omhoog verschijnt nooit op het scherm"
"public/pidlane-berekend.js@@  const d=profiel().verbranding==='diesel', o=voorwaarden(), uit=[];@@  const d=motor()==='diesel', o=voorwaarden(), uit=[];@@test-aandrijfprofiel.js@@een diesel-hybride rekent brandstof weer uit de luchtmassa met λ=1"
"public/pidlane-berekend.js@@  if (b && KWH_PER_L[b] && !/hybr/.test(b)) return b;@@  if (b && KWH_PER_L[b]) return b;@@test-aandrijfprofiel.js@@een diesel-hybride krijgt weer de benzineprijs"
"public/pidlane-berekend.js@@  if (d.automaat && o.elektrisch) return null;@@@@test-aandrijfprofiel.js@@een e-CVT-hybride krijgt weer een koppelomvormer-slip"
"public/pidlane-berekend.js@@ return isLpg ? v['0110']*3600/(STOICH_LPG*LPG_G_PER_L) : v['0110']@@ return v['0110']@@test-aandrijfprofiel.js@@LPG rekent de luchtmassa weer om met benzine-constanten"
"public/pidlane-plload.js@@      if(['42','5B'].includes(suf)) basis=500;@@      if(['42','5B','5C'].includes(suf)) basis=500;@@test-aandrijfprofiel.js@@de olietemperatuur telt weer als hybride-accu in de pollus"
"public/pidlane-plload.js@@    if(basis===null && ap && ap.verbranding==='diesel'){@@    if(basis===null && ap && ap.verbranding==='diesel' && !ap.elektrisch){@@test-aandrijfprofiel.js@@een diesel-hybride verliest weer de raildruk-voorrang"
"public/pidlane-motortype.js@@      : et === 'diesel' || /diesel|tdi|cdi|crdi|dci|hdi|bluehdi|jtd|d-4d/.test(mt) ? 'diesel'@@      : et === 'diesel' ? 'diesel'@@test-aandrijfprofiel.js@@een hybride met een dieselmotornaam heet weer benzine"
"public/pidlane-berekend.js@@  return Math.max(g.vanaf, Math.ceil(g.na*ratios[gear+1]/ratios[gear]));@@  return Math.max(g.vanaf, Math.ceil(g.na*ratios[gear]/ratios[gear+1]));@@test-berekend.js@@de lampjes zeggen schakelen bij een toerental waarop het advies nog blijven zegt"
"public/pidlane-berekend.js@@  if (zwaar && na!==null && na<=g.max && (o.rpm<g.min || zakt)) return gear-1;@@  if (zwaar && na!==null && na<=g.max && o.rpm<g.min) return gear-1;@@test-trekschakel.js@@vol gas op een klim terwijl de snelheid wegzakt: geen terugschakeladvies, alleen onder min tpm"
"public/pidlane-berekend.js@@  const na=r[gear-1] ? o.rpm*r[gear]/r[gear-1] : null;@@  const na=r[gear-1] ? o.rpm*r[gear-1]/r[gear] : null;@@test-trekschakel.js@@toerental na terugschakelen omgedraaid: terug naar een versnelling die de motor boven max jaagt"
"public/pidlane-berekend.js@@  if (o.klim) return gear;\n  return schakelAdvies(@@  return schakelAdvies(@@test-trekschakel.js@@bergop met een caravan zegt de app opschakelen"
"public/pidlane-caravan.js@@  if(B&&typeof B.schakelTrek==='function'&&typeof ctx.gear==='number'&&ctx.ratios){@@  if(false){@@test-trekschakel.js@@de caravanrit negeert de bekende versnelling en geeft geen doelversnelling"
"public/pidlane-caravan.js@@  return (!diesel && typeof t==='number' && isFinite(t)) ? t : null;@@  return (typeof t==='number' && isFinite(t)) ? t : null;@@test-caravancoach.js@@op een diesel telt de gasklep weer als gas: een afdaling wordt nooit herkend"
"public/pidlane-caravan.js@@  if(t>=CARAVAN_KOEL.stijgVanaf&&typeof ago==='number'&&t-ago>=CARAVAN_KOEL.stijgGraden)@@  if(t>=CARAVAN_KOEL.stijgVanaf)@@test-caravancoach.js@@de coach waarschuwt bij elk koelwater boven 95 °C, ook als het stabiel is"
"public/pidlane-caravan.js@@ && !CARAVAN_LABEL.test(String(r.label||''))){ km+=r.km;@@){ km+=r.km;@@test-caravancoach.js@@de caravanritten tellen mee in het eigen verbruik: het richtverbruik loopt elke rit verder op"
"public/pidlane-caravan.js@@  if(r&&r.niveau==='fout') return@@  if(false) return@@test-caravancoach.js@@koelwater boven de harde grens geeft geen melding zolang het niet stijgt"
"public/pidlane-caravan.js@@  if(o.situatie && !o.actief && !o.bezig && o.klaar && !o.handUit) return 'start';@@  if(o.situatie && !o.actief && !o.bezig && o.klaar) return 'start';@@test-caravanrit.js@@een met de hand gestopte caravanrit start twee seconden later weer vanzelf"
"public/pidlane-caravan.js@@  if(!o.situatie && o.actief && o.auto) return 'stop';@@  if(!o.situatie && o.actief) return 'stop';@@test-caravanrit.js@@een met de hand gestarte caravanrit stopt zodra de rijsituatie uit staat"
"public/pidlane-caravan.js@@  if(o.situatie && !o.actief && !o.bezig && o.klaar@@  if(o.situatie && !o.actief && !o.bezig@@test-caravanrit.js@@de caravanrit probeert te starten zonder klare adapter (elke 2 s een melding)"
"public/pidlane-hyperlane.js@@  if(HELD_LOPEND[s.l] || s.wt>=HELD_WAARDE_S){ s.w=oud.w;@@  if(true){ s.w=oud.w;@@test-hyperlane.js@@het verbruik krijgt weer elke tik een nieuw getal"
"public/pidlane-hyperlane.js@@  if(STAND_TEKST[st] && !STAND_VOORRANG[sc]) return STAND_TEKST[st];@@  if(STAND_TEKST[st]) return STAND_TEKST[st];@@test-hyperlane.js@@in een gekozen stand verdwijnt het koelwateralarm achter ECO of SPORT"
"public/pidlane-hyperlane.js@@  return MODUS_WOORD[gewoon] && !STAND_TEKST[st] ? 'AUTO · '+gewoon : gewoon;@@  return gewoon;@@test-hyperlane.js@@in Auto staat er weer kaal CRUISE of SPORT: het lijkt een gekozen stand"
"public/pidlane-hyperlane.js@@  if(n(x.verbruik) && st!=='sport') return@@  if(n(x.verbruik)) return@@test-hyperlane.js@@Sport toont toch het verbruik in het midden"
"public/pidlane-visprofiel.js@@  let hier=p.plekken.filter(function(x){ return x.cockpit ? ck : (ck || inStand(x, st)); });@@  let hier=p.plekken.filter(function(x){ return x.cockpit ? ck : true; });@@test-hyperlane.js@@elke stand vraagt de sensoren van alle standen: een trage adapter krijgt olie en belasting erbij die niemand ziet"
"public/pidlane-visprofiel.js@@  const p=voor(id, motor, opts && opts.ruim ? '*' : standNu());@@  const p=voor(id, motor, standNu());@@test-hyperlane.js@@een snelle bus vraagt alleen de stand van nu: wisselen geeft eerst een leeg vak"
"public/pidlane-visprofiel.js@@return x.cockpit ? ck : (ck || inStand(x, st));@@return x.cockpit ? true : (ck || inStand(x, st));@@test-cockpit.js@@een telefoon vraagt rempedaal, G en kat erbij: bustijd voor een cockpit die er niet staat"
"public/pidlane-hyperlane.js@@function cockpitKeuze(b, h, sim){ return sim ? Number(b)>Number(h) : cockpitMaat(b, h); }@@function cockpitKeuze(b, h, sim){ return cockpitMaat(b, h); }@@test-cockpit.js@@de schakelaar tablet simuleren doet niets: op de telefoon nooit een cockpit"
"public/pidlane-hyperlane.js@@function cockpitKeuze(b, h, sim){ return sim ? Number(b)>Number(h) : cockpitMaat(b, h); }@@function cockpitKeuze(b, h, sim){ return sim ? true : cockpitMaat(b, h); }@@test-cockpit.js@@met de simulatie aan wordt ook een staande telefoon een cockpit"
"public/pidlane-hyperlane.js@@function cockpitMaat(b, h){ return Number(b)>=COCKPIT_B && Number(h)>=COCKPIT_H && Number(b)>Number(h); }@@function cockpitMaat(b, h){ return Number(b)>=COCKPIT_B && Number(b)>Number(h); }@@test-cockpit.js@@een telefoon liggend wordt een cockpit: alles staat op elkaar"
"public/pidlane-hyperlane.js@@  return n < (rust ? RUST_MS : BEELD_MS) - BEELD_SPEL_MS;@@  return n < (rust ? RUST_MS : BEELD_MS);@@test-cockpit.js@@zonder speling valt op een scherm van 60 Hz af en toe een beeld weg"
"public/pidlane-hyperlane.js@@  if(bit && (n===0 || n===1)) return n;\n@@@@test-cockpit.js@@een remschakelaar (0/1) toont 1% rem: de balk blijft leeg bij elke rem"
"public/pidlane-hyperlane.js@@  if(!heldN(a) || !heldN(snel) || Number(snel)<3) return 0;@@  if(!heldN(a)) return 0;@@test-cockpit.js@@de geschatte rem slaat uit bij stilstand: ruis in de snelheid is remmen"
"public/pidlane-hyperlane.js@@  s.aan=s.warm || leeg;@@  s.aan=s.gem>ZUINIG_DT || leeg;@@test-cockpit.js@@zuinig zonder vasthouden: de tunnel knippert tussen zuinig en vol"
"public/pidlane-hyperlane.js@@  if(sc==='koud' && ((heldN(x.gas)@@  if(sc==='rijden' && ((heldN(x.gas)@@test-cockpit.js@@de oranje rand komt bij elke keer gas geven en niet bij een koude motor"
"public/pidlane-visprofiel.js@@  KORT_WOORD.forEach(function(r){ k=k.replace(r[0], r[1]); });\n@@@@test-cockpit.js@@een eigen sensor heet weer ENGINE OI… in de strook"
"public/pidlane-visprofiel.js@@'<div class=\"vhl-pd rem'+(remPid ? '' : ' geschat')+'\" id=\"vpf-p-rem\"@@'<div class=\"vhl-pd rem'+(remPid ? '' : ' geschat')+'\"@@test-cockpit.js@@tikken op de rembalk kiest geen sensor meer"
"public/pidlane.css@@  body.pl-hl-tabsim.pl-vis-vol .vpf-hyper.vhl-tablet .vhl-ck { display:block;@@  body.pl-hl-tabsim.pl-vis-vol .vpf-hyper.vhl-tablet .vhl-ck { display:none;@@bproef-cockpit.js@@tablet simuleren staat aan, maar de telefoon toont de cockpit niet"
"public/pidlane.css@@@media (orientation:landscape) and (min-width:800px) and (min-height:540px) {@@@media (orientation:landscape) and (min-width:800px) {@@test-cockpit.js@@de CSS toont de cockpit op een telefoon liggend terwijl de lus en de bus hem daar niet voeden"
"public/pidlane.css@@  body.pl-vis-vol .vpf-hyper.vhl-tablet .vhl-podium { inset:calc(var(--pl-sat, 0px) + 19cqh) 0 26cqh 0; }\n@@@@bproef-cockpit.js@@de ringen houden hun telefoonmaat en vallen over de cockpit"
"public/pidlane.css@@.vhl-leds { display:flex; justify-content:center; gap:min(1.1cqw, 3%); width:100%; max-width:26cqw; }@@.vhl-leds { display:flex; gap:1.1cqw; }@@bproef-hyperlane.js@@de ronde schakellampjes houden hun oude vaste maat en lopen over de toeren- en snelheidsring"
"public/pidlane-visueel.js@@    themaBij(g); wowBij(g);\n    try{ if(window.PLHyperlane) PLHyperlane.wek(g); }@@    try{ if(window.PLHyperlane) PLHyperlane.wek(g); }@@bproef-visthema.js@@een herbouw van een profiel gooit de knop volledig scherm weg"
"public/pidlane-visueel.js@@  popWeg(); _popGezien=null;\n  try{ if(window.PLVisThema) PLVisThema.uit(); }@@  popWeg(); _popGezien=null;\n  try{ }@@bproef-visthema.js@@een andere weergave kiezen laat het volle scherm over de app liggen"
"public/pidlane.css@@body.pl-vis-vol .vis { position:fixed; inset:0; z-index:var(--z-modal);@@body.pl-vis-vol .vis { position:fixed; inset:0; z-index:9000;@@bproef-visthema.js@@het volle scherm ligt onder de navigatiebalk"
"public/pidlane-visprofiel.js@@  if(stand && stand.laden) return 'Laden';\n@@@@test-visprofiel.js@@terugwinnen met draaiende motor heet 'Motor': het moment waar een hybride om draait is onzichtbaar"
"public/pidlane-visprofiel.js@@    if(x.soort==='energie' || x.soort==='afgeleid') return;\n@@@@test-visprofiel.js@@de ruwe pedaalwaarde overschrijft de energiering: in rust staat hij op 15% vraag"
"public/pidlane-onderzoek.js@@soort: t.status === 'bevestigd' ? 'rood' : 'oranje'@@soort: 'groen'@@bproef-onderzoek.js@@de ring van een onderzoek met een gevonden oorzaak is groen"
"public/pidlane-onderzoek.js@@    if (ks.indexOf('controle') >= 0 && /diesel/i.test(String(ctx.brandstof || '')))@@    if (false)@@test-onderzoek.js@@een diesel zonder klacht wordt niet op roetfilter en EGR gecontroleerd (#434)"
"public/pidlane-onderzoek.js@@          if (pl < 0.2) r.push({ h: 'maf', d: 1.5,@@          if (pl < 0.9) r.push({ h: 'maf', d: 1.5,@@test-onderzoek.js@@de luchtmassa stationair heet weer laag onder 0,9 g/s per liter: elke gezonde CX-5 2.0 wordt verdacht op een vuile MAF"
"public/pidlane-onderzoek.js@@          else if (pl <= 2.5) r.push({ h: 'maf', d: -0.5,@@          else if (pl < 3) r.push({ h: 'maf', d: -0.5,@@test-onderzoek.js@@5,6 g/s stationair op 2,0 liter spreekt de MAF weer vrij"
"public/pidlane-onderzoek.js@@      h: ['valselucht', 'maf', 'lambda', 'kat', 'thermostaat', 'accu', 'laad', 'misfire'] }@@      h: ['valselucht', 'maf', 'lambda', 'thermostaat', 'accu', 'laad', 'misfire'] }@@test-onderzoek.js@@de brede ronde slaat de katalysator over: zonder klacht een gat in de controle"
"public/pidlane-foutcodes.js@@    if (o.kleur === 'groen') return h + @@    if (false) return h + @@test-onderzoek.js@@bij een groene check is de brede controle geen hoofdknop meer (#434)"
"public/pidlane-visueel.js@@  else if(toestand==='DRAAIT_RIJDT') uit.rijMs+=dt;@@  else uit.rijMs+=dt;@@test-visueel.js@@stilstaan voor het stoplicht telt als rijden: het EV-aandeel zakt bij elke stop (#437)"
"public/pidlane-visueel.js@@  const dt=(st && typeof st.t==='number') ? Math.max(0, Math.min(5000, nu-st.t)) : 0;@@  const dt=(st && typeof st.t==='number') ? Math.max(0, nu-st.t) : 0;@@test-visueel.js@@tien minuten op de achtergrond tellen als tien minuten elektrisch rijden"
"public/pidlane-visueel.js@@  if(toestand==='ACCU_RIJDT' && typeof kmh==='number' && isFinite(kmh) && kmh>0){@@  if(typeof kmh==='number' && isFinite(kmh) && kmh>0){@@test-visueel.js@@km met de motor aan tellen mee in het accubereik: het accubereik wordt veel te groot"
"public/pidlane-visueel.js@@  return Math.round((b.v-a.v)/dt*10)/10;@@  return Math.round((a.v-b.v)/dt*10)/10;@@test-visueel.js@@de versnelling staat andersom: remmen heet optrekken"
"public/pidlane-visueel.js@@  return { totaal:Math.round((b||0)+(e||0)),@@  return { totaal:Math.round(b||e||0),@@test-visueel.js@@het bereik telt brandstof of accu, niet allebei"
"public/pidlane-visprofiel.js@@    if(x.soort==='energie' || x.soort==='afgeleid') return;@@    if(x.soort==='energie') return;@@test-visprofiel.js@@de ruwe snelheid overschrijft de tegel van de versnelling"
"public/pidlane-pids.js@@  if(motor==='hybride') return ['rijden','elektrisch','motor',@@  if(motor==='hybride') return ['rijden','motor','elektrisch',@@test-overzicht.js@@een hybride leest weer eerst de motor: de aandrijfaccu staat onderaan (#439)"
"public/pidlane-pids.js@@const OVZ_PID_CAT = { '010F':'temp' };@@const OVZ_PID_CAT = {};@@test-overzicht.js@@inlaatlucht staat weer onder Motor in plaats van bij de temperaturen"
"public/pidlane-pids.js@@  const heeft=!!d && (typeof d.wL==='number' || typeof d.wH==='number');@@  const heeft=!!d;@@test-overzicht.js@@een sensor zonder bekende grens krijgt toch een groen vlak: de band beweert normaal zonder grond"
"public/pidlane-pids.js@@    return sa!==sb ? sa-sb : ovzRang(a, ord)-ovzRang(b, ord);@@    return ovzRang(a, ord)-ovzRang(b, ord);@@test-overzicht.js@@een afwijkende sensor blijft onderaan zijn kaart staan"
"public/pidlane-pids.js@@  if(hoog!==null) return 'Boven de '+ernst+' van '+f(hoog)+e;@@  if(hoog!==null) return '';@@test-overzicht.js@@te warm koelwater wordt oranje zonder te zeggen waarom"
"public/pidlane-stijl.css@@grid-template-columns:minmax(min(6.6em,38%),1fr) minmax(24px,20%) auto 36px 24px;@@grid-template-columns:minmax(0,1fr) 24% 86px 40px 24px;@@bproef-overzicht.js@@in Compact wijkt de naam weer voor de band: bij tekstgrootte L op 384 px staat er Sne… en Toe…"
"public/pidlane-pids.js@@    if(typeof plIsTelemetrie==='function' && plIsTelemetrie(pid)) return;@@    void 0;@@bproef-overzicht.js@@telemetrie staat weer in Overzicht: vier rijen met een streepje onder Rijden"
"public/pidlane-dashboard.js@@.filter(function(d){ return op.indexOf(d.pid)<0 && !telefoon(d.pid) && @@.filter(function(d){ return op.indexOf(d.pid)<0 && @@bproef-overzicht.js@@telemetrie is weer te kiezen als tegel op het Slim-dashboard"
# ── Rondgang in Slim (pidlane-rondgang.js, 15-10-2026) ──
"public/pidlane-rondgang.js@@  if(a>=0){@@  if(false){@@test-rondgang.js@@een rode waarde haalt zijn categorie niet meer in beeld: de rondgang rolt eroverheen"
"public/pidlane-rondgang.js@@  if(s.pauze){ s.start=Math.max(s.start, nu); return s; }@@  void 0;@@test-rondgang.js@@Pauze houdt de dia niet meer vast"
"public/pidlane-rondgang.js@@  return { i:i, start:nu+HOLD_MS,@@  return { i:i, start:nu,@@test-rondgang.js@@een dia die je met de hand koos wisselt meteen weer weg"
"public/pidlane-rondgang.js@@  const kop=KOP.map(function(s){ return tegel(s, true); }).filter(Boolean);@@  const kop=[];@@test-rondgang.js@@snelheid en toerental staan niet meer bovenaan elke dia"
"public/pidlane-rondgang.js@@    if(d.tegels.length===1 && vorig && @@    if(false && vorig && @@test-rondgang.js@@een categorie met één sensor wordt weer een eigen, bijna lege dia"
"public/pidlane-rondgang.js@@  return u.length>=CAT_IDS.length ? [] : u;@@  return u;@@test-rondgang.js@@alle vinkjes uit geeft een lege rondgang"
"public/pidlane-rondgang.js@@  const nodig=pidsVan(_ind.kop)\n@@  const nodig=pidsVan(_ind.kop).concat(nogUit())\n@@bproef-rondgang.js@@de rondgang zet stil de sensoren van alle categorieën aan, over de selectie van het voertuig heen"
"public/pidlane-rondgang.js@@  _ind=indeling(motor(), { heeft:actief,@@  _ind=indeling(motor(), { heeft:levert,@@bproef-rondgang.js@@een dia toont sensoren die uit staan: lege tegels met een streepje"
"public/pidlane-rondgang.js@@  return f<0 ? { links:50+f*50, breed:-f*50 } : { links:50, breed:f*50 };@@  return { links:50, breed:Math.abs(f)*50 };@@test-rondgang.js@@een negatieve trim vult naar rechts: arm en rijk zien er hetzelfde uit"
"public/pidlane-rondgang.js@@    if((t.soort==='staaf' || t.soort==='mid' || t.soort==='meter') && tel[sleutel(t)]===1) t=@@    if(false) t=@@test-rondgang.js@@een losse trim krijgt een eigen, bijna leeg paneel in plaats van een rij"
"public/pidlane-rondgang.js@@t.soort==='mid' || t.soort==='meter') && tel@@t.soort==='mid') && tel@@test-rondgang.js@@een losse meter vult weer maar de helft van zijn paneel"
"public/pidlane-rondgang.js@@    if(typeof s.lo==='number' && typeof s.hi==='number' && s.hi>s.lo){ t.lo=s.lo; t.hi=s.hi; }@@    void 0;@@test-rondgang.js@@abs. belasting staat weer op 0–400 % naast de gewone belasting: de staven kloppen niet tegen elkaar"
"public/pidlane-rondgang.js@@      vorig.duid=vorig.duid.concat(@@      void vorig.duid.concat(@@test-rondgang.js@@een samengevoegde pagina verliest de duiding van de pagina die erbij kwam"
"public/pidlane-rondgang.js@@    if(getal(koel) && koel<70) return 'Motor nog koud@@    if(false) return 'Motor nog koud@@test-rondgang.js@@de trims van een koude motor krijgen een oordeel (valse lucht) terwijl de regelkring nog open staat"
"public/pidlane-rondgang.js@@      if(u>=12.2) return 'Laadspanning '+U+': met een slimme laadregeling@@      if(false) return 'Laadspanning '+U+': met een slimme laadregeling@@test-rondgang.js@@een slimme dynamo die even niet laadt heet een defecte dynamo"
"public/pidlane-rondgang.js@@    const d=(map-baro)/100;@@    const d=(map-baro)/1000;@@test-rondgang.js@@het drukverschil staat een factor tien te klein in bar"
"public/pidlane-rondgang.js@@    if(getal(ped) && ped<1 && getal(rpm) && rpm>1300 && getal(kmh) && kmh>20)@@    if(getal(ped) && ped<1)@@test-rondgang.js@@stationair in stilstand heet gas los, de motor remt mee"
"public/pidlane-rondgang.js@@function duidBij(){\n  const el=document.getElementById('rondDuid')@@function duidBij(){ return;\n  const el=document.getElementById('rondDuid')@@bproef-rondgang.js@@de regel wat dit zegt blijft leeg in de echte app"
"public/pidlane-rondgang.js@@    const d=dias.filter(function(x){ return x.cat===bron.id; }).pop();@@    const d=dias.filter(function(x){ return x.cat===bron.id; }).shift();@@test-rondgang.js@@een eigen sensor komt midden in de eerste pagina van zijn categorie, tussen de vaste panelen"
"public/pidlane-rondgang.js@@  const aan=volg.filter(function(d){ return uit.indexOf(d.cat)<0; });@@  const aan=volg.filter(function(d){ return uit.indexOf(d.id)<0; });@@test-rondgang.js@@een categorie uitvinken haalt alleen zijn eerste pagina weg"
"public/pidlane-rondgang.js@@n=nogUit(c).length;\n  if(!n) return '';@@n=nogUit(c).length;\n  return '';@@bproef-rondgang.js@@een dia zegt niet meer dat er sensoren van zijn categorie uit staan"
"public/pidlane-dashboard.js@@  if(window.PLRond && PLRond.aan() && !_bewerk){ PLRond.bij(pid, val); return; }@@  void 0;@@bproef-rondgang.js@@een waarde komt niet in de rondgang aan: de panelen blijven op een streepje"
"public/pidlane-rondgang.js@@ || op(_st.i)) return false;@@) return false;@@bproef-rondgang.js@@de sensoren van de dia die in beeld is worden op de bus geremd"
"public/pidlane-rondgang.js@@  if(o.vullen){\n@@  if(false){\n@@test-rondgang.js@@een dia met drie sensoren blijft een half leeg scherm: er komt niets verwants bij"
"public/pidlane-rondgang.js@@        if(d.tegels.length>=VUL_TOT) return;@@        void 0;@@test-rondgang.js@@het aanvullen houdt niet op: een volle dia krijgt er nog verwante rijen bij"
"public/pidlane-rondgang.js@@ && hier.indexOf(p)<0 && inKop@@ && inKop@@test-rondgang.js@@een verwante sensor komt dubbel op een dia waar hij al staat"
"public/pidlane-rondgang.js@@  pasIn(); volgMaat(r); voortBij(); startKlok();@@  voortBij(); startKlok();@@bproef-rondgang.js@@een volle dia steekt onder de navigatie uit: niet alles is af te lezen"
"public/pidlane-stijl.css@@ .g-live .rond-boven.klein:has(~ .rond-dia.dicht3) .g-lv-ring { width:34px; height:34px; font-size:12px; }@@@@bproef-rondgang.js@@de volste dia steekt met de echte letters weer onder de menubalk uit"
"public/pidlane.css@@.rond-dia.dicht2 .rk { padding:5px 12px; }\n.rond-dia.dicht2 .rk h4 { margin-bottom:2px; }\n.rond-dia.dicht2 .rm { padding:0; line-height:1.15; }\n.rond-dia.dicht2 .rm-w b { font-size:14px; }\n@@@@bproef-rondgang.js@@bij een arm mengsel past de dia ook op de dichtste stand niet"
"public/pidlane-rondgang.js@@  _maat.observe(r);@@@@bproef-rondgang.js@@een dia die na het tekenen groeit loopt onder de navigatie door"
"public/pidlane-rondgang.js@@    _maatBeeld=requestAnimationFrame(function(){ _maatBeeld=0; pasIn(); });@@    pasIn();@@bproef-rondgang.js@@de dia past zich aan binnen zijn eigen meting: ResizeObserver loop"
"public/pidlane-correlatie.js@@  if(hoog()!==was && window.PLRond && typeof PLRond.pasIn==='function') PLRond.pasIn();@@@@bproef-rondgang.js@@de samenhangmelding duwt de rondgang onder de navigatie"
"public/pidlane-rondgang.js@@    eigen[c].forEach(function(p){ if(!gebruikt[p] && heeft(p)){ gebruikt[p]=1; handmatig.push@@    eigen[c].forEach(function(p){ if(!gebruikt[p] && heeft(p)){ handmatig.push@@test-rondgang.js@@een met de hand gekozen sensor staat ook nog op zijn gewone plek"
"public/pidlane-rondgang.js@@      if(typeof p!=='string' || !/^[0-9A-Za-z_:.-]{2,24}$/.test(p) || gezien[p]) return false;@@      if(typeof p!=='string' || !/^[0-9A-Za-z_:.-]{2,24}$/.test(p)) return false;@@test-rondgang.js@@schoonEigen laat één PID in twee categorieën staan"
"public/pidlane-rondgang.js@@  if(erbij && !actief(p) && typeof pidToevoegen==='function'){@@  if(false){@@bproef-rondgang.js@@een sensor die je bij een categorie zet, blijft uit en verschijnt dus nergens"
"public/pidlane-plload.js@@  try{ if(window.PLRond && PLRond.remt(pid)) ms=@@  try{ if(false) ms=@@bproef-rondgang.js@@de rondgang remt de bus niet meer: alle categorieën vechten om het snelle tempo"
"public/pidlane-dashboard.js@@  if(window.PLRond && PLRond.aan() && !_bewerk){\n    _tegels=[];@@  if(false){\n    _tegels=[];@@bproef-rondgang.js@@Slim opent weer als vast dashboard: de rondgang is niet bereikbaar"
"public/pidlane-banden.js@@(mist && mist.temp.indexOf(p) >= 0 ? 'geen temp.' : '')@@''@@bproef-banden.js@@een band zonder temperatuursensor toont weer een los punt voor zijn afwijking"
"public/pidlane-banden.js@@      if (POS.some(p => ind[p][k])) POS.forEach(@@      POS.forEach(@@test-banden.js@@een auto zonder bandtemperatuur krijgt bij alle vier de banden geen temp. en een melding dat hij ontbreekt"
"public/pidlane-plload.js@@  return stil>Math.max(OUD_ONGEVRAAGD_MS, 2*OUD_FACTOR*verwacht);@@  return true;@@bproef-overzicht.js@@een trage sensor die nog niet aan de beurt was gaat weer grijs (07-10-2026)"
"public/pidlane-plload.js@@  return stil>Math.max(OUD_ONGEVRAAGD_MS, 2*OUD_FACTOR*verwacht);@@  return false;@@test-visueel.js@@een sensor die nooit meer gevraagd wordt blijft eeuwig vers staan"
"public/pidlane-plload.js@@  const verwacht=Math.max(tempo, plGemetenTempo(pid));@@  const verwacht=tempo;@@test-visueel.js@@een sensor die trager binnenkomt dan zijn tempo gaat grijs bij elk gat"
"public/pidlane-plload.js@@  if(tempo>=999999) return false;                    // op verzoek@@  if(false) return false;                    // op verzoek@@test-visueel.js@@een sensor op verzoek (banden) gaat grijs tussen twee vragen in"
"public/pidlane-plload.js@@  if(poging>laatste) return true;@@  if(false) return true;@@test-visueel.js@@een sensor die gevraagd is en niets teruggaf blijft een minuut vers staan"
"public/pidlane-pids.js@@      const stale=plOud(pid, now);@@      const stale=(now-(_pidLastUpd[pid]||0))>Math.max(3*pidPollInterval(pid),5000);@@bproef-overzicht.js@@Overzicht heeft weer een eigen regel voor grijs, op het nominale tempo"
"public/pidlane-pids.js@@  '0108':'Trim kort B2', '0109':'Trim lang B2', '0124':'Lambda B1S1',@@  '0108':'Trim kort B2', '0109':'Trim lang B2', '0124':'Lambda B1S1', '0106':'Brandstoftrim kort B1', '0107':'Brandstoftrim lang B1',@@test-overzicht.js@@de brandstoftrims krijgen weer hun lange naam: drie rijen 'Brandsto…' onder elkaar"
"public/pidlane-pids.js@@  return OVZ_MOTORLOOP.indexOf(pid)>-1 && !!aandr && aandr.motorDraait===false &&@@  return !!aandr && aandr.motorDraait===false &&@@test-overzicht.js@@ook snelheid en de aandrijfaccu zeggen uit als de motor stilstaat (#718)"
"public/pidlane-pids.js@@    !!aandr.toestand && aandr.toestand!=='ONBEKEND';@@    true;@@test-overzicht.js@@een onbekende aandrijfstatus (bus kwijt) leest als motor uit (#718)"
"public/pidlane-pids.js@@  if(!n.totaal || n.leeg>=n.totaal) return@@  if(!n.totaal) return@@test-overzicht.js@@de ring zegt Alles normaal terwijl er niets vers gemeten is"
"public/pidlane-pids.js@@b.classList.toggle('aan', aan); }@@b.classList.toggle('aan', false); }@@bproef-livekop.js@@de smalle balk komt niet als de ring uit beeld schuift"
"public/pidlane-pids.js@@'g-live', !!document.querySelector('#gGrid .g-lv-kop')@@'g-live', true@@bproef-livekop.js@@de weg blijft staan achter Visueel en Mijn dashboard"
"public/pidlane-rondgang.js@@o.indexOf('warn')>-1 ? 'let' : 'ok'@@'ok'@@bproef-livekop.js@@de ring in Slim blijft groen terwijl de dia een waarschuwing toont"
"public/pidlane-rondgang.js@@    _ringKlein=true; boven.classList.add('klein');@@    boven.classList.add('klein');@@bproef-rondgang.js@@de ring springt per dia van klein naar groot"
"public/pidlane-pids.js@@  const gv=document.getElementById('gv-'+pid); if(gv) gv.textContent=uit ? 'uit' : (@@  const gv=document.getElementById('gv-'+pid); if(gv) gv.textContent=false ? 'uit' : (@@bproef-overzicht.js@@Overzicht toont weer 0 bij een stilstaande motor (#718)"
"public/pidlane-archief.js@@    return {waarde:'', reden:'geen start/stop-stop gezien; dat kan ook betekenen dat je niet lang genoeg stilstond met een warme motor'};@@    return {waarde:'nee', reden:'geen start/stop-stop gezien'};@@test-meetcontext.js@@niets-gezien wordt als 'nee' voorgesteld, en dan leest de AI een normale start/stop-stop als afslaan"
"public/pidlane-archief.js@@        gekozen[v]=b.dataset.waarde;\n        geklikt[v]=true;@@        gekozen[v]=b.dataset.waarde;@@test-meetcontext.js@@een aangeklikt antwoord is niet meer van een blijven-staand voorstel te onderscheiden: punt 3 van #64 meet zichzelf kapot"

# ── Het register van waarnemingen per auto (#225, 17-09-2026). De autolaag
# naast de sessielaag: "deze auto HEEFT start/stop" verandert nooit en hoort
# dus niet elke verbinding weggegooid te worden. Vijf fouten die geen
# foutmelding geven — alleen een venster dat weer iets vraagt wat de app al
# wist, of erger, iets beweert wat niemand gemeten heeft.
"public/pidlane-waarneming.js@@        wat: wat, status: 'onbekend', bron: null, wanneer: null, bewijs: null,@@        wat: wat, status: 'weerlegd', bron: null, wanneer: null, bewijs: null,@@test-waarneming.js@@een leeg register leest als 'deze auto heeft het niet' — niet-gemeten wordt stilletjes nee"
"public/pidlane-waarneming.js@@      if (oud.weerlegdOp && nieuw.wanneer <= oud.weerlegdOp) return;@@      if (false) return;@@test-waarneming.js@@een oudere waarneming heropent de weerlegging: de gebruiker kan de app niet meer corrigeren"
"public/pidlane-waarneming.js@@      if (oud.status === 'gezien') return;@@      if (false) return;@@test-waarneming.js@@elke volgende waarneming schuift het moment op, en dan is een valse positief achteraf niet meer te herkennen"
"public/pidlane-waarneming.js@@    _sleutel = k;\n    _bewaard = false;\n    _reg = k ? _laad(k) : {};@@    _sleutel = k;\n    _bewaard = false;@@test-waarneming.js@@de volgende auto begint met de waarnemingen van de vorige — in een werkplaats is dat de normale gang van zaken"
"public/pidlane-aandrijving.js@@    if (_stand.startStopGezien && !gezienWas) _promoveer(_stand, nu);@@    if (false) _promoveer(_stand, nu);@@test-waarneming.js@@de waarneming wordt niet meer naar de auto gepromoveerd: alles blijft groen en de vraag komt volgende rit gewoon terug"
"public/pidlane-aandrijving.js@@    houdMs: 1500,   // zo lang moet een nieuw beeld aanhouden@@    houdMs: 0,   // zo lang moet een nieuw beeld aanhouden@@test-aandrijving.js@@het rijbeeld springt weer per monster: een losse snelheidsdip zegt meteen Laden (#717)"
"public/pidlane-aandrijving.js@@    if (laad !== null && los && laad >= (wasLaden ? B.ladenUit : B.ladenIn)) return 'laden';@@    if (laad !== null && los && laad >= B.ladenIn) return 'laden';@@test-aandrijving.js@@laden zonder hysterese: een zwakkere vertraging midden in het remmen breekt Laden af (#717)"
"public/pidlane-visprofiel.js@@  if(beeld && BEELD_TEKST[beeld]) return BEELD_TEKST[beeld];@@  if(false) return BEELD_TEKST[beeld];@@test-visprofiel.js@@de energieweergave negeert het rijbeeld en volgt weer de losse laadstand (#717)"
"public/pidlane-archief.js@@    if(w && w.status==='weerlegd')@@    if(w && w.status!=='gezien')@@test-meetcontext.js@@een register dat niets weet levert 'nee' op, en dan leest de AI een normale start/stop-stop als afslaan"

# ── De meetkamer (#246, 18-09-2026). Het scherm dat de vraag van de rit
# toont is gevaarlijker dan geen scherm zodra het iets anders zegt dan het
# verslag: je stopt met het verslag lezen. Deze tien bouwen die stille
# afwijking na — plus de fout die de eerste versie onleesbaar maakte: elk
# issue tonen in plaats van alleen wat deze rit aangaat.

# ── Meerdere vragen per rit (#248, 18-09-2026). Een rit is hier de schaarste:
# wie #217 en #19 wil weten reed tot nu toe twee keer. Deze zeven bouwen de
# stille fouten na die dat weer zouden weggooien — een sessie die niet splitst,
# een afgekeurde rij die stil verdwijnt, en een keuze die de vorige opdracht
# laat staan terwijl je denkt dat je gewisseld bent.

# ── De knop die het live oordeel vastlegt (19-09-2026). Op 19-09 zijn dertien
# opdrachten achter elkaar gekozen en van elk het oordeel op het scherm
# gelezen; in de logtabel stond er nul van terug. Deze vier bouwen na wat die
# knop weer waardeloos zou maken: niets versturen, dubbel versturen, nooit
# meer mogen, of het verkeerde woord op de knop zetten.

"public/pidlane-toeschouwer.js@@          if (van) _sluit(k, van, k.sinds, k.ep);\n          k.ep = 0;@@          if (van) _sluit(k, van, k.sinds, k.ep);@@test-toeschouwer.js@@de lopende periode wordt niet nulgezet: twee korte stiltes tellen als één lange"
# ── Het ritverslag en de ritvragen (06-12-2026). Wat hier stil mis kan gaan:
# een verslag van een klant of de demo, het VIN ruw, een waarde die dubbel
# telt, een tweede verzoek per rit, een vraag die "klaar" zegt ondanks
# tegenbewijs, een herhaalde upload die oude antwoorden laat staan, en een
# contact-uit dat als snelheidsgat telt.
"public/pidlane-ritverslag.js@@    if (!_beheerder()) return;\n    if (_verbonden()) {@@    if (_verbonden()) {@@test-ritverslag.js@@een klant stuurt ook ritverslagen"
"public/pidlane-ritverslag.js@@ && !(typeof demoMode !== 'undefined' && demoMode); }@@; }@@test-ritverslag.js@@de demo stuurt een ritverslag"
"public/pidlane-ritverslag.js@@    try { if (typeof _plVinVoorLog === 'function') vin = await _plVinVoorLog(v.vin); }@@    vin = String(v.vin || '');@@test-ritverslag.js@@het VIN gaat ruw in het verslag"
"public/pidlane-ritverslag.js@@      if (x.t <= (r.laatst[pid] || 0) || x.t < r.start) return;@@      if (x.t < r.start) return;@@test-ritverslag.js@@dezelfde waarde telt bij elke tik opnieuw"
"public/pidlane-ritverslag.js@@    if (!v || r.verzoek || typeof plBevestig@@    if (!v || typeof plBevestig@@test-ritverslag.js@@meer dan één verzoek per rit"
"public/pidlane-ritverslag.js@@    var inRit = function (x) { return x && Number(x.t) >= t0; };@@    var inRit = function (x) { return !!x; };@@test-weigerlog.js@@ATST-stappen van vóór de rit gaan mee in het verslag"
"worker.js@@  if (laatste && laatste.uitkomst === \"tegenbewijs\") stand = \"tegenbewijs\";\n  else if@@  if@@test-ritvragen.js@@een vraag staat op klaar terwijl de laatste rit tegenbewijs gaf"
"worker.js@@      db.prepare(\"DELETE FROM rit_antwoord WHERE rit_id = ?\").bind(id),\n@@@@test-ritvragen.js@@een herhaalde upload laat de antwoorden van de vorige staan"
"worker.js@@    if (uit.some(([x, y]) => a >= x - 2 && b <= y + 5)) continue;\n@@@@test-ritvragen.js@@contact uit telt als gat in de snelheid"
"worker.js@@  if (String(s.r || \"\").toLowerCase() !== \"admin\") return json(@@  if (false) return json(@@test-ritvragen.js@@een klant mag ritverslagen sturen"
"worker.js@@  if (!RIT_ID.test(id)) return json({ ok: false, error: \"Ongeldig rit-id.\" }, 400);\n  const ruw = @@  const ruw = @@test-ritvragen.js@@een rit-id gaat ongekeurd als R2-sleutel"

# ── Wat er in de logtabel terechtkomt (#256, 18-09-2026). Die tabel is sinds
# #241 de bron waarop de volgende meetopdracht gebouwd wordt. Deze vijf bouwen
# de fouten na die er op 18-09 werkelijk in stonden: proefwaarden als echte
# metingen, elke uitschieter dubbel, en 61 rijen zonder sessienummer.
"public/pidlane-auth.js@@        SessionId:  sessie,@@        SessionId:  '',@@test-logvelden.js@@de gewone logregels komen weer binnen zonder sessienummer: de conclusie van de testrun en het bewijs eronder zijn niet aan elkaar te knopen"
"public/pidlane-auth.js@@  try{ if(window._plProefWaarden) return 'proefwaarde'; }@@  try{ if(false) return 'proefwaarde'; }@@test-logvelden.js@@de 300 °C die blok 5 met opzet inschiet staat weer als echte meting in de tabel, op een auto die 91–93 °C loopt"
"public/pidlane-auth.js@@        Adapter:    adapter,@@        Adapter:    '',@@test-logvelden.js@@de adapter blijft weer leeg terwijl hij dé variabele is in #217 en #254: welke adapter erin zat moet weer uit een tekstregel gevist worden"
"public/pidlane-auth.js@@  if(opties&&opties.geenAirtable) return;@@  if(false) return;@@test-logvelden.js@@elke harde-limietmelding staat weer twee keer in de tabel en elke telling telt dubbel"
"public/pidlane-auth.js@@  if(type==='warn'&&(msg.includes('buiten')||msg.includes('sprong')||msg.includes('outlier'))) logToSheets('outlier',msg);@@  if(type==='warn'&&msg.includes('buiten')||msg.includes('sprong')||msg.includes('outlier')) logToSheets('outlier',msg);@@test-logvelden.js@@de haakjes zijn weg: && bindt sterker dan ||, dus elke regel met \"oorsprong\" erin gaat als uitschieter naar Airtable"
"public/pidlane-veldlab.js@@    log=function(msg,type){ _plOrigLog.apply(this,arguments); _plEvalCapture(msg,type); };@@    log=function(msg,type){ _plOrigLog(msg,type); _plEvalCapture(msg,type); };@@bproef-meetketen.js@@de omhulling van het veldlab laat het derde argument weer vallen: geenAirtable komt nooit aan en elke harde-limietmelding staat weer twee keer in D1 (#256)"

# ── Voorwaarden en het driewaardige oordeel (#257, 18-09-2026). Negen van de
# twintig LET OP-regels van 18-09 gingen niet over de auto maar over
# omstandigheden die er niet waren. Deze vijf halen dat onderscheid weer weg.

# ── De logtabel staat sinds #262 in D1 en niet meer in Airtable, en dat
# verandert één ding wezenlijk: Airtable maakte een onbekend veld vanzelf aan,
# SQLite niet. De veldnamen staan daardoor op twee plekken — AT_KOLOMMEN in de
# app en schema.sql — en dat is in dit project de vorm die al twee documenten
# de kop kostte. Deze twee bouwen precies de twee kanten van die vergissing na:
# iemand zet een veld in de app en vergeet het schema, of hernoemt een kolom in
# het schema en vergeet de app. Beide keren raakt er data stil weg.
"public/pidlane-auth.js@@  'Demo','Repro','Device']);@@  'Demo','Repro','Device','Koelwater']);@@test-logschema.js@@een nieuw logveld in de app zonder kolom in D1: die waarde belandt stil in \`onbekend\`"
"public/pidlane-bt.js@@          try{ localStorage.setItem('pl_autoconn','1'); }@@          try{ }@@test-herverbinden.js@@niets zet de herverbindvlag: na elke rendercrash weer met de hand op Verbinden, zoals tot 24-09 (#229)"
"public/pidlane-uihelpers.js@@    try{ localStorage.removeItem('pl_autoconn'); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ } // bewust verbroken@@    // bewust verbroken@@test-herverbinden.js@@bewust verbreken wist de wens niet: de app verbindt opnieuw terwijl je hem net losmaakte (#229)"
"public/pidlane-bt.js@@    if(nu && _hervatActief()){@@    if(false){@@test-hervatten.js@@na een crash vraagt de app weer het kenteken: een tik tijdens het rijden (#229)"
"public/pidlane-bt.js@@    if(_kentNaVerbinden()){\n      if(inp) inp.value='';@@    if(false){\n      if(inp) inp.value='';@@test-hervatten.js@@een opstart zoekt het kenteken van gisteren op: in een andere auto staat de verkeerde plaat erbij (27-10-2026)"
"public/pidlane-bt.js@@function _isOpstart(){ return _hervatActief() && window._plHervat.reden==='opstart'; }@@function _isOpstart(){ return _hervatActief(); }@@test-hervatten.js@@elke hervatting telt als opstart: na een crash midden in een rit vergeet hij het kenteken"
"public/pidlane-bt.js@@  if(heeftAuto && selectedNetwork && selectedNetwork.auto && _hervatActief() && !window._plHervat.protocol){@@  if(false){@@test-hervatten.js@@na een crash moet het protocol weer met de hand bevestigd worden (#229)"
"public/pidlane-bt.js@@    window._plHervat.protocol = true;@@    void 0;@@test-hervatten.js@@elke hertekening start de protocolscan opnieuw: twee scans door elkaar op de bus (#229)"
"public/pidlane-bt.js@@          kentekenOverslaan();\n        }\n      }).catch(@@        }\n      }).catch(@@test-hervatten.js@@zonder bereik blijft een hervatting op het kentekenscherm hangen (#229)"
"public/pidlane-bt.js@@  let _reden = (opt && typeof opt.hervat === 'string') ? opt.hervat : null;@@  let _reden = (opt && opt.hervat) || 'altijd';@@test-herverbinden.js@@ook de knop slaat de vragen over: een andere auto krijgt het kenteken van gisteren (#229)"
"public/pidlane-auth.js@@  if(!vorige || !vorige.id || (Date.now()-(vorige.t||0))>=SESSIE_HERLAAD_MS) return null;@@  return null;@@test-sessiedoorloop.js@@na een crash begint weer een nieuwe sessie: de rit staat in twee stukken in de logtabel (#229)"
"public/pidlane-testrun.js@@  if (window._plDoorlopendeSessie) {@@  if (false) {@@test-sessiedoorloop.js@@de testrun negeert de doorlopende sessie: meetopdrachten na de crash krijgen een ander nummer dan de rest (#229)"
"public/pidlane-testrun.js@@    window._plDoorlopendeSessie = null;\n@@@@test-sessiedoorloop.js@@een nieuwe opdracht kiezen na een crash valt terug op het oude nummer: twee vragen onder een sessie (#229)"
"public/pidlane-pidgate.js@@  try{ localStorage.setItem('pl_selectie', JSON.stringify({ pids:[...nu], t:Date.now() })); }@@  try{ }@@test-sessiedoorloop.js@@de selectie wordt niet bewaard: na een crash staat de standaardset aan in plaats van wat er liep (#229)"
"public/pidlane-pidgate.js@@    if(!supportedPIDs.has(pid) && !inLijst.has(pid)) return;\n    if(!pidGate(pid,'kiesbaar')) return;\n    activePIDs.add(pid); manualPIDs.add(pid); n++;\n  });\n  plSelectieMeld(voor,'hervatten@@    if(!pidGate(pid,'kiesbaar')) return;\n    activePIDs.add(pid); manualPIDs.add(pid); n++;\n  });\n  plSelectieMeld(voor,'hervatten@@test-sessiedoorloop.js@@de teruggezette selectie neemt sensoren mee die deze auto niet heeft (#229)"
"public/pidlane-bt.js@@  if(!n){\n    bron='de standaardset';@@  if(false){\n    bron='de standaardset';@@test-sessiedoorloop.js@@een hervatting zonder bewaarde selectie zet nul sensoren aan: de meting staat stil, de fout van de eerste versie (#229)"
"public/pidlane-stijl.css@@14px calc(24px + var(--pl-sab)); }@@14px 24px; }@@bproef-schermranden.js@@Start analyse valt weer half achter de Android-knoppenbalk (#286)"
"public/pidlane-theme.js@@  wcBind('wc-waak',()=>openWaakvenster());@@  wcBind('wc-waak',()=>{});@@bproef-vensters.js@@de kaart Waakronde doet niets: hij staat nergens meer, ook niet in het menu (#286)"
"public/pidlane-klant.js@@      ['admGroupBtn', 'admGroup', 'kbSchoon'].forEach(function (id) {@@      ['admGroupBtn', 'admGroup', 'kbSchoon', 'wc-bulkrec'].forEach(function (id) {@@bproef-vensters.js@@een klant ziet de bulk-recorder weer niet in de deur Live data (#478)"
"public/pidlane-bulk.js@@function openDash() {\n@@function openDash() {\n  if (!(typeof isAdmin === 'function' && isAdmin())) { toast('Alleen voor ontwikkelaars'); return; }\n@@bproef-vensters.js@@het recordervenster weigert een klant weer met 'Alleen voor ontwikkelaars' (#478)"
"public/pidlane-archief.js@@  const vraagContext   = (window._plMeetcontext===null) && _plVoorvragenAan(opties);@@  const vraagContext   = (window._plMeetcontext===null);@@test-meetcontext.js@@de vier vragen komen weer vóór elke analyse in beeld, ook vóór de oorzakenlijst die alleen de klachttekst leest"
"public/pidlane-archief.js@@    window._srCtxDismiss=()=>{ gekozen._rap='nee'; done(false, true); };@@    window._srCtxDismiss=()=>{ gekozen._rap='nee'; done(false); };@@test-meetcontext.js@@terug of wegklikken vóór de analyse betekent weer ga door: de analyse en het tegoed lopen toch"
"public/pidlane-archief.js@@    if(!m){ m=_plMeetcontextUitMeting(); bron=@@    if(!m){ m={}; bron=@@test-meetcontext.js@@zonder vragen krijgt de AI niets meer over start/stop en gaten: een start/stop-stop leest weer als afslaan"
"public/pidlane-fuel.js@@    if(_ant && _ant.geannuleerd){@@    if(false){@@bproef-aanlevering.js@@een geannuleerde analyse wordt alsnog verstuurd"
"public/pidlane-fuel.js@@    if(e && e.plAfgebroken) throw e;                 // bewuste keuze van de gebruiker\n    console.warn('Eerdere rapporten@@    console.warn('Eerdere rapporten@@bproef-aanlevering.js@@de annulering wordt ingeslikt door de catch om de rapportenvraag heen en de analyse loopt door"
"public/pidlane-fuel.js@@    if(e && e.plAfgebroken){\n      contentEl.innerHTML=@@    if(false){\n      contentEl.innerHTML=@@test-analysestart.js@@een geannuleerde analyse krijgt een noodrapport alsof de AI stuk was"
"public/pidlane-stijl.css@@right:calc(10px + var(--pl-sar)); bottom:calc(10px + var(--pl-sab)); display:flex@@right:calc(10px + var(--pl-sar)); bottom:10px; display:flex@@bproef-schermranden.js@@de balk AI analyseert valt weer achter de Android-knoppenbalk"
"public/pidlane-diagnose.js@@  if(!uit || !uit.ai) return;\n  const v=getVehicle();\n  const desc=@@  const v=getVehicle();\n  const desc=@@test-analysestart.js@@de AI-monteur werkt een oorzaak weer uit zonder dat de klant op het verzamelscherm ja zei"
"schema.sql@@  Message       TEXT,@@  Bericht       TEXT,@@test-logschema.js@@een kolom in D1 hernoemd zonder de app mee te nemen: het berichtveld komt nergens meer aan"
# ── De logroute schrijft sinds #262 naar D1. Deze drie bouwen de fouten na
# die deze route al eens gemaakt heeft of makkelijk weer maakt, en ze gaan
# alle drie over hetzelfde: een mislukking die zich als succes voordoet. Die
# stond hier van 20-09 17:12 tot 22-09 live — `{ok:true}` met HTTP 200 terwijl
# er niets werd weggeschreven — en de proef in blok 5 die juist dat kanaal
# bewaakt keurde het goed. Een kanaal dat stil faalt is erger dan geen kanaal.
"worker.js@@async function handleLog(request, env) {\n  if (!await appTokenOk(request, env)) return json({ error: \"unauthorized\" }, 401);@@async function handleLog(request, env) {\n  return json({ ok: true, status: \"logging_paused\" }, 200);\n  if (!await appTokenOk(request, env)) return json({ error: \"unauthorized\" }, 401);@@test-logroute.js@@de logstop van 20-09 is terug: de route meldt 200 ok en schrijft niets — precies wat blok 5 niet zag"
"worker.js@@    return json({ error: \"schrijven_mislukt\", detail: String(e && e.message || e) }, 502);@@    return json({ ok: true }, 200);@@test-logroute.js@@een mislukte schrijfactie heet weer geslaagd: de app gooit de batch weg en niemand mist de regels"
"worker.js@@    if (Object.keys(rest).length && kolommen.has(\"onbekend\")) {@@    if (false) {@@test-logroute.js@@het vangnet is weg: een veld zonder kolom verdwijnt stil in plaats van in \`onbekend\` te landen"

# ── De opruimkant van D1 (#260). Bij Airtable kon bulkwissen niet, dus deze
# fouten konden daar ook niet bestaan; nu wel, en ze zijn alle drie
# onomkeerbaar. De eerste is de ergste: een regel met een Outcome is het
# antwoord op een issue, en daar is een rit voor gereden.
"worker.js@@    if (body.ookUitkomsten !== true && kol.has(\"Outcome\"))@@    if (false)@@test-adminbron-d1.js@@opruimen neemt de uitkomsten mee: het antwoord op een issue verdwijnt samen met de ruis"
"worker.js@@    const proef = body.proef !== false;@@    const proef = body.proef === true;@@test-adminbron-d1.js@@opruimen wist meteen in plaats van eerst te tellen — een vergissing kost dan rijen en geen getal"
"worker.js@@    if (!waar.length)@@    if (false)@@test-adminbron-d1.js@@een opruimregel zonder enkele voorwaarde komt erdoor, en dat is de hele tabel"

# ── /admin/d1 (24-09-2026): de SQL-console en de meetopdrachten ──
# De console belooft alleen te lezen, en die belofte rust op twee lagen: de
# vraag als subquery, en de tekstkeuring ervóór. Elke laag apart uitzetten
# moet rood worden — anders hangt "alleen lezen" aan één regel zonder dat
# iemand het weet. De opdrachtmutaties bouwen 22-09 na: negen actieve rijen,
# en de verkeerde won.
"worker.js@@db.prepare(ingepakt).bind(D1_SQL_MAX_RIJEN + 1).all()@@db.prepare(kern).all()@@test-admind1.js@@de console draait de vraag kaal in plaats van als subquery: zonder de tekstkeuring schrijft hij"
"worker.js@@  const m = kaal.match(D1_SQL_VERBODEN);@@  const m = null;@@test-admind1.js@@de tekstkeuring laat schrijfwoorden door: alleen de subquery houdt de console nog op lezen"
"worker.js@@  const skelet = d1SqlSkelet(tekst);@@  const skelet = tekst;@@test-admind1.js@@de keuring leest tekstwaarden mee: een zoekvraag op '%DELETE%' wordt geweigerd"
"worker.js@@  if (weg.length) { u.status = \"kapot\";@@  if (false) { u.status = \"kapot\";@@test-bronnen.js@@een RDW-kolom die de app leest is weg en de bron heet toch gezond"
"worker.js@@    if (vreemd.length) { u.status = \"kapot\";@@    if (false) { u.status = \"kapot\";@@test-bronnen.js@@een RDW-woordenlijst krijgt een waarde die de app niet kent, en de bron heet toch gezond"
"public/pidlane-recall.js@@    if (c === 'P') return true;\n@@@@test-rdwwaarden.js@@code P (herstel gemeld) beslist niet meer: de tekst moet het redden"
"public/pidlane-recall.js@@    if (c === 'O') return false;\n@@@@test-rdwwaarden.js@@code O (open) beslist niet meer: \"nog niet hersteld\" leest als afgehandeld"
"public/pidlane-recall.js@@'hersteld', 'herstel gemeld', @@'hersteld', @@test-rdwwaarden.js@@zonder code is \"Producent heeft herstel gemeld\" weer een open recall"
"public/pidlane-recall.js@@        open: !afgehandeld(statusTekst, st && st.code_status),@@        open: !afgehandeld(statusTekst),@@test-rdwwaarden.js@@de code_status gaat niet mee naar het oordeel"
"public/pidlane-koopcheck.js@@    if(RDW_TELLEROORDELEN.indexOf(to.toLowerCase())>=0) out.velden.tellerstandoordeel=to;@@    if(/logisch/i.test(to)) out.velden.tellerstandoordeel=to;@@test-rdwwaarden.js@@de koopcheck gooit Geen oordeel en Niet geregistreerd weg als onbekende RDW-status"
"public/pidlane-koopcheck.js@@  if(o==='geen oordeel') return@@  if(o==='xx') return@@test-rdwwaarden.js@@Geen oordeel krijgt geen uitleg: de AI leest het als onbekend of als fraude"
"worker.js@@  const nieuw = !!(v && v.vingerafdruk && uitslag.vingerafdruk && v.vingerafdruk !== uitslag.vingerafdruk);@@  const nieuw = !!(uitslag.vingerafdruk && (!v || v.vingerafdruk !== uitslag.vingerafdruk));@@test-bronnen.js@@de eerste meting van een bron telt als update: dan is alles altijd nieuw"
"worker.js@@    bewaarVinger: uitslag.vingerafdruk || (v && v.vingerafdruk) || null@@    bewaarVinger: uitslag.vingerafdruk || null@@test-bronnen.js@@een mislukte meting wist de vingerafdruk, en de volgende gezonde meting lijkt een update"
"worker.js@@  if (h.http === 403 || h.http === 429) {@@  if (h.http === 429) {@@test-bronnen.js@@de GitHub-limiet (403) heet kapot in plaats van beperkt"
"worker.js@@    if (request.method === \"POST\") return json(await bronnenControleren(env));@@    return json(await bronnenControleren(env));@@test-bronnen.js@@de laatste stand opvragen (GET) stuurt alle aanvragen naar buiten"
"worker.js@@      if (/^[A-Za-z0-9][A-Za-z0-9-]{1,60}$/.test(repo) && uit.indexOf(repo) < 0) uit.push(repo);@@      if (repo && uit.indexOf(repo) < 0) uit.push(repo);@@test-bronnen.js@@een url uit de bibliotheek gaat ongekeurd als repo-naam naar GitHub"
# ── het logarchief (01-10-2026) ──
# Oude logregels worden samengevat en dan gewist. De fouten die ertoe doen:
# uitkomsten mee wissen, bij een tweede ronde het archief overschrijven of
# dubbel tellen, archiveren en wissen los van elkaar (dan kan een halve ronde
# een archiefrij achterlaten die de volgende ronde nog eens telt), en een
# beheerknop die zonder te vragen wist.
"worker.js@@  stmts.push(db.prepare(\`DELETE FROM logregels WHERE \${BINNEN} AND \${LA_WEG}\`)@@  stmts.push(db.prepare(\`DELETE FROM logregels WHERE \${BINNEN}\`)@@test-logarchief.js@@de archiefronde wist ook de uitkomstregels: het antwoord op een issue is weg"
"worker.js@@      regels: (Number(a && a.regels) || 0) + (Number(g.regels) || 0),@@      regels: (Number(g.regels) || 0),@@test-logarchief.js@@een tweede ronde op dezelfde rit overschrijft het aantal regels in plaats van op te tellen"
"worker.js@@      uitkomsten: Math.max(Number(a && a.uitkomsten) || 0, Number(g.uitkomsten) || 0),@@      uitkomsten: (Number(a && a.uitkomsten) || 0) + (Number(g.uitkomsten) || 0),@@test-logarchief.js@@de uitkomsten die blijven staan worden elke ronde opnieuw bij het archief opgeteld"
"worker.js@@  const BINNEN = \`ontvangen < ? AND (id <= ? OR NOT \${LA_WEG})\`;@@  const BINNEN = \`ontvangen < ? AND id <= ?\`;@@test-logarchief.js@@een uitkomst na de laatste gewiste regel van een rit valt buiten het archief: issues en uitkomsten ontbreken"
"worker.js@@  const res = await db.batch(stmts);@@  const res = []; for (const st of stmts) res.push(await st.run());@@test-logarchief.js@@archiveren en wissen in losse stappen: faalt het wissen, dan blijft er een archiefrij die de volgende ronde dubbel telt"
"worker.js@@proef: b0.proef !== false@@proef: b0.proef === true@@test-logarchief.js@@de beheerknop wist zonder proef:false — een klik zonder proefdraaien gooit regels weg"
"admin/beheer.html@@  if(AR.proefDagen !== dagen){@@  if(false){@@bproef-beheerpagina.js@@archiveren met een andere termijn dan de proef: je wist iets anders dan je net hebt gezien"
"admin/beheer.html@@  const volgorde = { kapot:0, traag:1, beperkt:2, gezond:3 };@@  const volgorde = { kapot:3, traag:1, beperkt:2, gezond:0 };@@bproef-beheerpagina.js@@een kapotte bron zakt onderaan de lijst, onder de gezonde: wie de eerste regels leest ziet niets mis"
"admin/beheer.html@@  else if(tel('kapot')) toon_msg(m, 'err',@@  else if(false) toon_msg(m, 'err',@@bproef-beheerpagina.js@@de melding boven de bronnen zwijgt over wat kapot is"
# De beheerpagina zelf (bproef-beheerpagina.js): het vangnet verdwijnt uit
# beeld, of een dag zonder regels valt weg uit de reeks.
"admin/beheer.html@@  if(vangnet) waarsch.push(@@  if(false) waarsch.push(@@bproef-beheerpagina.js@@regels in het vangnet \`onbekend\` staan niet meer in beeld: een ontbrekende kolom valt niemand op"
"admin/beheer.html@@    uit.push([d, x[1], x[2]]);@@    if(x[1]) uit.push([d, x[1], x[2]]);@@bproef-beheerpagina.js@@een dag zonder regels valt weg uit de dagreeks: juist het gat is onzichtbaar"
# ── de opstart-intro (24-09-2026) ──
# De vorige splash ging op 26-07 weg omdat hij elke start ophield. Elke
# voorwaarde die dat nu voorkomt is een stille fout als hij wegvalt, en een
# vlak dat blijft staan maakt de hele app onbruikbaar.
"public/pidlane-intro.js@@    if (o.verminderd) return 'minder beweging';\n@@@@test-intro.js@@de intro speelt ook bij minder beweging in het besturingssysteem"
"public/pidlane-intro.js@@    bezig = true;\n    onthoud();@@    bezig = true;@@test-intro.js@@de intro wordt niet onthouden en speelt bij elke herlaadbeurt opnieuw in plaats van één keer per sessie"
"public/pidlane-intro.js@@    if (o.wachtMs > MAX_WACHT_MS) return@@    if (false) return@@test-intro.js@@na een trage opstart komt er nog eens bijna drie seconden intro bovenop"
"public/pidlane.css@@animation:hlgVloer 1.1s linear 60;@@animation:hlgVloer 1.1s linear infinite;@@test-hyperlanedeur.js@@de tunnel achter het inlogscherm blijft eindeloos bewegen, ook als het scherm uren aan staat"
"public/index.html@@<div class=\"hlg-horizon\"></div>@@<div></div>@@test-hyperlanedeur.js@@de horizon verdwijnt uit de tunnel en niemand ziet het"
"public/pidlane-intro.js@@    if (ev && ev.type === 'pointerdown') { ev.preventDefault(); ev.stopPropagation(); }@@@@test-intro.js@@de tik die de intro overslaat drukt ook de knop eronder in, bijvoorbeeld de demo"
"public/pidlane-intro.js@@  var DUUR_MS = 3100;@@  var DUUR_MS = 2600;@@test-intro.js@@de JS-timer ruimt de intro op midden in de doorzoom: het logo verdwijnt met een knip"
"public/index.html@@<div class=\"g-donker\"></div><div class=\"g-weg pli-licht\"></div>@@<div class=\"g-weg pli-licht\"></div><div class=\"g-donker\"></div>@@test-intro.js@@de donkere weg ligt over de lichtsporen: de intro blijft donker"
"public/pidlane-stijl.css@@--g-hor:calc(var(--g-w)*1.36 - 148px);@@--g-hor:calc(100% - 252px);@@test-stijl.js@@de weg achter de auto valt buiten beeld: een % telt in background-position anders"
"public/pidlane.css@@#plIntro .pli-gloed{ position:absolute; inset:0; opacity:0; }@@#plIntro .pli-gloed{ position:absolute; inset:0; opacity:0; background:#0b1430; }@@test-stijl.js@@een losse kleur van de intro komt terug in pidlane.css"
"public/pidlane-intro.js@@    return { Z: t * .22, D: Math.min(1, .35 + t / 1.2), beweegt: !rust && ms < DEUR_MS };@@    return { Z: t * .22, D: Math.min(1, .35 + t / 1.2), beweegt: !rust };@@test-intro.js@@de tunnel achter inloggen blijft eindeloos bewegen en kost accu"
"public/pidlane.css@@#plIntro:not(.pli-speel){ animation:pliNood .01s@@#plIntro:not(.pli-speel){ animation:pliKlaar .01s@@test-intro.js@@noodrem en eindregel delen één keyframe: Chromium telt de 2,85 s dan vanaf het laden en de intro valt midden in het beeld weg"
"public/pidlane.css@@#plIntro.pli-speel .pli-logo{ animation:pliOverend @@#plIntro.pli-speel .pli-logo{ animation:pliOverEnd @@bproef-intro.js@@een verschreven keyframe-naam: geen fout in de console, maar het logo blijft de hele intro onzichtbaar"
"public/pidlane-pids.js@@return /^-?\d+\.\d+$/.test(t) ? t.replace('.', ',') : t;@@return t;@@bproef-livetaal.js@@Overzicht en Slim tonen 14.09 naast 14,1 in Visueel"
"public/pidlane-privacy.js@@id=\"privWis\" onclick=\"PLSchoon.start()\"@@id=\"privWis\"@@bproef-livetaal.js@@de knop Alles wissen bij Privacy doet niets"
"public/pidlane-rondgang.js@@ico:'motor', vul@@ico:'⚙️', vul@@bproef-rondgang.js@@een categorie in Slim heeft geen icoon"
"public/pidlane-wenk.js@@if (!s || !s.scherm || s.rijdt || (g && g.uit)) return null;@@if (!s || !s.scherm || (g && g.uit)) return null;@@test-wenk.js@@een tip verschijnt tijdens het rijden"
"public/pidlane-wenk.js@@if (_nu) { if (s.rijdt || !_nu.als(s)) sluit(); return; }@@if (_nu) { if (!_nu.als(s)) sluit(); return; }@@bproef-wenk.js@@een tip blijft in beeld staan terwijl je wegrijdt"
"public/pidlane-visueel.js@@try{ if(window.PLWenk) PLWenk.geleerd('veeg'); }@@try{ }@@bproef-wenk.js@@wie al veegt krijgt de tip over vegen toch steeds weer"
"public/pidlane-wenk.js@@(g.n[w.id] || 0) >= MAX@@false@@test-wenk.js@@een tip blijft eeuwig terugkomen"
"public/pidlane.css@@.pidview-switch { display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr);@@.pidview-switch { display:grid; grid-template-columns:repeat(4,minmax(0,1fr));@@bproef-wenk.js@@Slim en Visueel vullen maar de halve balk"
"public/pidlane.css@@padding:var(--pl-sat) calc(14px + var(--pl-sar)) 0 calc(14px + var(--pl-sal));@@padding:var(--pl-sat) 14px 0;@@bproef-zijkant.js@@liggend valt de autonaam in de topbalk onder de Android-knoppen"
"public/pidlane.css@@top:calc(var(--pl-sat, 0px) + 10px); right:calc(12px + var(--pl-sar, 0px));@@top:calc(var(--pl-sat, 0px) + 10px); right:12px;@@bproef-zijkant.js@@het kruisje van Visueel op volscherm ligt liggend onder de Android-knoppen"
"public/pidlane-stijl.css@@  .pl-nav-tab svg { order:-2; } .pl-nav-tel { position:relative; order:-1; left:auto; top:-9px; margin:0 -7px 0 -19px; }\n@@@@bproef-zijkant.js@@liggend staat de teller midden in het woord Rapporten"
"public/index.html@@<g mask=\"url(#pliHap)\"><path class=\"pli-glas\"@@<rect x=\"56\" y=\"-10\" width=\"400\" height=\"400\" fill=\"#0A0E14\"/><g mask=\"url(#pliHap)\"><path class=\"pli-glas\"@@bproef-intro.js@@het logo van de intro staat weer op een zwarte tegel midden in de foto"
"public/pidlane-uihelpers.js@@  if(!s.verbonden) return { t:'Niet verbonden', k:'stil' };\n@@@@test-nav.js@@het statusvenster zegt Alles in orde zonder verbinding"
"public/pidlane-run.js@@    const luid = loopt.filter(function (x) { return !x.stil; }).length;@@    const luid = loopt.length;@@test-run.js@@Let op dat stil meekijkt geeft altijd een getal op de statusknop"
"public/pidlane-stijl.css@@width:min(360px,calc(100vw - 20px)); max-height:calc(100dvh - 110px);@@width:560px; max-height:calc(100dvh - 110px);@@bproef-navigatie.js@@het statusvenster valt links van het scherm op een telefoon"
# ── #297: het log staat in D1, en het scherm zegt dat ──
# ── PID-tabel naar SAE J1979 (26-09-2026) ──
# Vanaf 0169 stonden namen en formules op de verkeerde nummers, en lazen de
# formules de steunbitmap als databyte. De fouten hieronder zijn die van toen.
"public/pidlane-data.js@@max:400,                     parse:b=>((b[0]*256+b[1])*100/255)}@@max:400,                     parse:b=>((b[0]*256+b[1])/655.35)}@@test-piddefs.js@@0143 rekent weer met de deler 655,35: absolute belasting 256x te laag (21-08-2026)"
"public/pidlane-data.js@@  '019E':{name:'Uitlaatgasdebiet',       unit:'kg/h',cat:'Emissie',  min:0,max:1311, parse:b=>((b[0]*256+b[1])/50)},@@  '019E':{name:'Turbo temp uitlaat A',   unit:'°C',  cat:'Temp',     min:-40,max:215,parse:b=>(b[0]-40)},@@test-piddefs.js@@019E is weer een turbotemperatuur van −38 °C op een auto zonder turbo"
"public/pidlane-data.js@@parse:b=>((b[0]&4)?(b[5]*100/255):null)},@@parse:b=>(b[5]*100/255)},@@test-piddefs.js@@AdBlue-tankniveau leest ook als het steunbit uit staat, en geeft dan een getal dat nergens op slaat"
"public/pidlane-data.js@@  '014A':{name:'Gaspedaal positie E',    @@  '014A':{name:'Gaspedaal positie D',    @@test-piddefs.js@@twee pedaalsensoren heten allebei D en de derde staat onder de naam van de tweede"
"public/pidlane-pidgate.js@@'0183','0185','0186','018B']);@@'0183','0186','018B']);@@test-bulkrecorder.js@@het AdBlue-tankniveau komt op een benzineauto weer in de opname"
"public/pidlane-rijsituatie.js@@ALL_PID_DEFS[pid]={name:SAE_PID_NAMES[suf],unit:'raw',@@ALL_PID_DEFS[pid]={name:SAE_PID_NAMES[suf],unit:'',@@test-diepzoeken.js@@een PID met alleen een SAE-naam verschijnt als sensor en toont zijn steunbitmap als meetwaarde"
# ── Rit-monitor: geen UITVAL als de app zelf niet meet (26-09-2026) ──
"public/pidlane-watchers.js@@PLAchtergrond.weg()) return 'app op de achtergrond';@@false) return 'app op de achtergrond';@@test-watcherpauze.js@@even wegschakelen levert weer een rij UITVAL-meldingen op, en twintig seconden later evenveel 'hersteld'"
"public/pidlane-watchers.js@@PLElm.poortDicht()) return 'adapter herstart';@@false) return 'adapter herstart';@@test-watcherpauze.js@@een ELM-herinitialisatie telt als uitval van elke snelle sensor"
"public/pidlane-watchers.js@@((vorige && nu-vorige > 3*this.cfg.tickMs) ? 'meetlus lag stil' : null)@@null@@test-watcherpauze.js@@na een bevroren WebView staat weg() alweer op false en rolt de uitval er bij terugkomst alsnog uit"
"public/pidlane-watchers.js@@      if(nu-Math.max(s.lastT, stilVanaf)>drempel){@@      if(nu-s.lastT>drempel){@@test-watcherpauze.js@@na een pauze telt de stilte van vóór de pauze mee: de trage groep valt 'uit' voordat hij terug kan zijn"
# ── Rit-monitor: niet melden bij schakelen, drempels voor moderne auto's, 👎 Klopt niet (04-10-2026) ──
"public/pidlane-watchers.js@@for(let j=Math.max(0,i-_SCHAKEL_SPAN);j<i;j++)@@for(let j=i-1;j<i;j++)@@test-watcherschakel.js@@een schakeling over vier metingen telt weer niet als schakelen, en RPM_CONST en RATIO_CONST melden onrust tijdens gewoon schakelen"
"public/pidlane-watchers.js@@      if(t.aandrijving && schakelRust) continue;@@@@test-watcherschakel.js@@de aandrijflijn-tests draaien door vlak na een schakelmoment"
"public/pidlane-watchers.js@@      if(gasLos && pid!=='010D') { delete this._flatCand[pid]; continue; }@@@@test-watcherschakel.js@@gasklep en belasting heten bevroren bij uitrollen met gas los"
"public/pidlane-watchers.js@@rpmBereik>=this.cfg.refVarMin && rpmBereik>=this.cfg.refVarRel*Math.max(1,rpmMid);@@rpmBereik>=40;@@test-watcherschakel.js@@60 rpm ruis bij constant rijden maakt de snelheid weer bevroren"
"public/pidlane-watchers.js@@        if(r.niveau==='onbeslist'){ PLKenmerk.noteer@@        if(false){ PLKenmerk.noteer@@test-watcherschakel.js@@een laadspanning die niet te beoordelen is (12,4 V, onbekende auto) geeft toch een melding"
"public/pidlane-watchers.js@@        const rw=c.win('010C',30000); if(rw.length<2 || Math.min(...rw)<500) return null;\n@@@@test-accutest.js@@een i-stop in het venster van 30 s heet weer: de dynamo laadt niet"
"public/pidlane-watchers.js@@          if(!b || !b.ja){ PLKenmerk.noteer@@          if(false){ PLKenmerk.noteer@@test-accutest.js@@één lage laadspanning is weer meteen een melding (de poort van twee bewijzen open)"
"public/pidlane-kenmerk.js@@    if (u > laadHoog(ctx.temp)) return@@    if (u > LAAD_HARD_HOOG) return@@test-accutest.js@@15,4 V bij vorst heet weer: de regelaar knijpt niet af"
"public/pidlane-accutest.js@@    if (o.elektrisch && (rpm === null || rpm < 400) && u >= 13.2) {@@    if (false) {@@test-accutest.js@@een hybride op READY heet weer: motor uit, de accu levert alles"
"public/pidlane-accutest.js@@    if (elektrischNu()) return;\n    const st = stand();@@    const st = stand();@@test-accutest.js@@elke motorstart van een hybride telt weer als startdip en rustmeting"
"public/pidlane-accutest.js@@    if (elektrischNu()) {\n      _t.start = verwerk(@@    if (false) {\n      _t.start = verwerk(@@test-accutest.js@@de starttest op een hybride zoekt weer een startdip die er niet is"
"public/pidlane-accutest.js@@    const plateau = mediaan(dip);@@    const plateau = Math.min.apply(null, dip);@@test-accutest.js@@de inschakelpiek van de startmotor beslist weer over de accu"
"public/pidlane-accutest.js@@    if (min === null || min < RUST_MIN) return@@    if (min !== null && min < 0) return@@test-accutest.js@@een rustspanning vlak na het rijden of van onbekende duur telt weer als oordeel"
"public/pidlane-accutest.js@@  const dU20 = (s) => s.dU / kouFactor(s.temp);@@  const dU20 = (s) => s.dU;@@test-accutest.js@@een diepere startdip door vorst heet weer: de accu gaat achteruit"
"public/pidlane-accutest.js@@    if (dagen.length >= 2) return@@    if (dagen.length >= 1) return@@test-accutest.js@@één bewijs op één dag is weer bevestigd"
"public/pidlane-accutest.js@@      if (m[i].t - m[i - 1].t > DIP_MAX_GAT) return@@      if (m[i].t - m[i - 1].t > 1e9) return@@test-accutest.js@@een startdip met gaten van 500 ms wordt weer beoordeeld"
"public/pidlane-accutest.js@@    if (mi.length >= BELAST_MIN_MONSTERS && mi.every((x) => x.i < -2))@@    if (mi.length >= BELAST_MIN_MONSTERS && mi.every((x) => x.i < -99))@@test-accutest.js@@de accusensor meet stroom uit de accu met de motor aan, en de belastingproef ziet het niet"
"public/pidlane-accutest.js@@      uit.volgt = afw >= -0.5;@@      uit.volgt = true;@@test-accutest.js@@een dynamo die 1,6 V onder de gevraagde spanning blijft heet weer: volgt de vraag"
"public/pidlane-accutest.js@@    const grens = Math.max(minMs || 15000, iv > 0 && iv < 999999 ? 3 * iv : 0);@@    const grens = minMs || 15000;@@test-accutest.js@@de accuspanning (tempo 30 s) valt op Live weer elke halve minuut weg"
"public/pidlane-accutest.js@@  function tempo(pid) { return _open && SNEL[pid] ? SNEL[pid] : null; }@@  function tempo(pid) { return null; }@@bproef-accutest.js@@de accupagina vraagt de accuspanning weer maar eens per 30 s"
"public/pidlane-plload.js@@  try{ const t=window.PLAccu && PLAccu.tempo && PLAccu.tempo(pid); if(t) return t; }catch(e){ console.warn('PLAccu.tempo mislukt:', e); }\n@@@@bproef-accutest.js@@de pollus luistert niet meer naar het tempo van de accupagina"
"public/pidlane-accutest.js@@    else if (!gemeten) kleur = 'grijs';@@@@test-accutest.js@@een rapport zonder één meting heet weer: accu en laadsysteem in orde"
"public/pidlane-rapport.js@@.replace(/≈/g, '~')@@@@test-accutest.js@@het teken ≈ komt weer als onleesbaar teken in de PDF"
"public/pidlane-theme.js@@  wcBind('wc-accu',()=>{ if(window.PLAccu) PLAccu.open('test'); });\n@@@@bproef-accutest.js@@de kaart Accu en laadsysteem in de deur Voorbereiden doet niets meer"
"public/pidlane-accutest.js@@        if (t && t.ok && inBereik(k.rol, t.waarde)) {@@        if (t && t.ok) {@@test-accutest.js@@een kandidaat-PID met een onmogelijke waarde (250 % laadtoestand) wordt toch aangezet"
"public/pidlane-accutest.js@@      if (window.PLEigen) PLEigen.zet(h.lijst, h.naam);@@@@test-accutest.js@@de tijdelijk aangezette laadsensoren blijven na het sluiten bij het voertuig hangen"
"public/pidlane-accutest.js@@      if (!b || !b.code || b.mijn === 'werkt_niet') return;@@      if (!b || !b.code) return;@@test-accutest.js@@een code waarvan je zelf zei dat hij niet werkt, wordt toch gekozen"
"public/pidlane-accutest.js@@    const bron = Object.keys(tel).sort((a, b) => tel[b] - tel[a])[0];@@    const bron = (starts || []).filter((s) => s && s.ok).map((s) => s.bron).pop();@@test-accutest.js@@één begeleide test na tien gemeten starts zet de trend weer op nul"
"public/pidlane-stijl.css@@#plAccuTest { z-index:9990; }@@#plAccuTest { z-index:9000; }@@bproef-accutest.js@@de accupagina opent weer achter Mijn voertuigen en de kop van de app"
"public/pidlane-visueel.js@@id=\"vis-lamp-motor\"></span>'+\n        '<span class=\"vis-lamp leeg\" id=\"vis-lamp-accu\" role=\"button\" tabindex=\"0\" onclick=\"window.PLAccu&&PLAccu.open()\"@@id=\"vis-lamp-motor\"></span>'+\n        '<span class=\"vis-lamp leeg\" id=\"vis-lamp-accu\" role=\"button\" tabindex=\"0\"@@bproef-accutest.js@@het accu-lampje in Slim visueel opent de accupagina niet meer"
"public/pidlane-watchers.js@@const t=c.val('0105'), GRENS=112, DIRECT=118;@@const t=c.val('0105'), GRENS=108, DIRECT=118;@@test-watcherschakel.js@@110 °C op een VAG bij deellast geeft weer een rode oververhittingsmelding"
"public/pidlane-watchers.js@@        const aanhoudend = w.length>=2 && w[w.length-1].t-w[i].t>=20000;@@        const aanhoudend = w.length>=2;@@test-watcherschakel.js@@een korte piek van 113 °C na stilstaan geeft al een oververhittingsmelding"
"public/pidlane-watchers.js@@        if(!r || r.niveau==='ok') { PLKenmerk.wisNotitie@@        if(!r) { PLKenmerk.wisNotitie@@test-watcherschakel.js@@de rit-monitor meldt dynamo terwijl de auto zelf die lage spanning vraagt"
"public/pidlane-watchers.js@@        if(g && g.uitkomst==='geldt_niet') continue;@@@@test-watcherschakel.js@@een watcher draait ook als de auto het kenmerk aantoonbaar niet heeft (vacuüm op een diesel)"
"public/pidlane-watchers.js@@        const spread=r3-r1;@@        const spread=q3-q1;@@test-stationair-airco.js@@STAT_RPM meet de schommeling weer op de ruwe reeks: een toerental dat na een stop wegzakt heet ruw stationair (#567)"
"public/pidlane-watchers.js@@.filter(([,v])=>v>=q1-hek && v<=q3+hek);@@.filter(()=>true);@@test-stationair-airco.js@@één parse-hik trekt het verloop van STAT_RPM scheef en wordt zelf een melding over ruw stationair"
"public/pidlane-totalcheck.js@@const _MON_ERNSTIG=/^(ECT_HOOG|TEST:ECT_HOOG|@@const _MON_ERNSTIG=/^(ECT_HOOG|@@test-watcherschakel.js@@oververhitting komt in de rit-monitor weer oranje binnen, zonder Verifieer-knop"
"public/pidlane-monitor.js@@Outcome:(reden==='bug'?'bug':'vals')@@Outcome:'vals'@@test-watcherschakel.js@@een app-bug is in de logtabel niet meer te scheiden van een valse melding"
"public/pidlane-monitor.js@@    if (!ev || !this.FEEDBACK_REDENEN[reden]) return false;@@    if (!ev) return false;@@test-watcherschakel.js@@een willekeurige reden komt als feedback in de logtabel"
# ── Bulk-recorder: alleen verse metingen van PIDs die bij dit voertuig passen (26-09-2026) ──
"public/pidlane-bulk.js@@    if (typeof pidGate === 'function' && !pidGate(k, 'kiesbaar')) return false;@@@@test-bulkrecorder.js@@de recorder schrijft NOx en AdBlue weg op een benzineauto, 600 keer hetzelfde getal"
"public/pidlane-bulk.js@@    if (t && nu - t > VERS_MS) return false;@@@@test-bulkrecorder.js@@een PID die één keer antwoordde staat de hele rit als meting in de opname"
"public/pidlane-bulkvenster.js@@        if (!plausibel(pid)) { uit.nietPlausibel[pid] = true; continue; }@@@@test-bulkrecorder.js@@een oude opname toont in de analyse nog NOx en AdBlue op een benzineauto"
# ── Slim visueel (25-09-2026) ──
# Een vaste meter die de getallen niet mogen laten ontsporen, een keuze die bij
# een dode of trage PID moet doorvallen, een rem op de bus die precies zo lang
# duurt als de weergave open staat, en een meldingenvak dat leest en niets bewaart.
"public/pidlane-visueel.js@@  return Math.max(0, Math.min(100, (n-lo)/(hi-lo)*100));@@  return (n-lo)/(hi-lo)*100;@@test-visueel.js@@de vulling is niet meer begrensd: 99999 rpm zet de naald voorbij het laatste streepje"
"public/pidlane-visueel.js@@  R_CIJFER: 100, FS_CIJFER: 17,@@  R_CIJFER: 110, FS_CIJFER: 17,@@test-visueel.js@@de cijfers schuiven naar buiten en vallen over de streepjes"
"public/pidlane-visueel.js@@Y_SNEL: 192, Y_KMH: 222,@@Y_SNEL: 192, Y_KMH: 214,@@test-visueel.js@@km/h valt over het snelheidsgetal"
"public/pidlane-visueel.js@@  R_PLEK: 106, ICOON_PLEK: 14,@@  R_PLEK: 128, ICOON_PLEK: 14,@@test-visueel.js@@de waarde van een boog schuift naar buiten, op de boog zelf"
"public/pidlane-visueel.js@@  Y_MID: 250, FS_MID: 22,@@  Y_MID: 228, FS_MID: 22,@@test-visueel.js@@het getal onder de snelheid schuift op km/h"
"public/pidlane-visueel.js@@    if(window.PLSched && window.PLSched.dood(pid)) return false;\n@@@@test-visueel.js@@een dode PID houdt zijn plek op de meter in plaats van door te vallen naar de volgende"
"public/pidlane-visueel.js@@if(h[i] && typeof h[i].t==='number' && h[i].t>=vanaf) t.push@@if(h[i] && typeof h[i].t==='number') t.push@@test-visueel.js@@metingen van vóór het openen (ander tempo) laten het pedaal ten onrechte van de onderboog vallen"
"public/pidlane-visueel.js@@    const p=VRAAG_KETEN[i];\n    if(bruikbaar(p) && !_staat.traag.has(p)) return p;@@    const p=VRAAG_KETEN[i];\n    if(bruikbaar(p)) return p;@@test-visueel.js@@een vraag die op deze auto te traag binnenkomt blijft onder de vermogensnaald staan en schokt"
"public/pidlane-visueel.js@@  if(t) _staat.turboVast=true;@@@@test-visueel.js@@de laaddruk verdwijnt uit de trekstrook zodra het turbobewijs even wegvalt"
"public/pidlane-visueel.js@@  if(!def || ANKERS.has(p)) return false;@@  if(!def) return false;@@test-visueel.js@@toerental en snelheid staan in de keuzelijst van een plek, terwijl de meter ze al toont"
"public/pidlane-visueel.js@@    return n<KOEL_KOUD ? 'koud' : 'ok';@@    return 'ok';@@test-visueel.js@@een koude motor kleurt niet meer blauw"
"public/pidlane-visueel.js@@    if(isFinite(r) && r>MOTOR_DRAAIT && n<ACCU_LAADT) return 'warn';@@@@test-visueel.js@@een dynamo die niet laadt blijft grijs: 12,5 V bij draaiende motor leest als goed"
"public/pidlane-plload.js@@  const stil=nu-laatste-krediet;@@  const stil=nu-laatste;@@test-visueel.js@@de meter wordt dof zodra een andere lezer de bus even bezet"
"public/pidlane-visueel.js@@  if(hoofd.length<HOOFD_MAX) HOOFD.forEach(@@  HOOFD.forEach(@@test-visueel.js@@met rit-monitor én recorder aan staan er nog snelkoppelingen naar een derde"
"public/pidlane-visueel.js@@    if(MONITOREN.indexOf(h.id)>-1 && hoofd.some(@@    if(false && hoofd.some(@@test-visueel.js@@terwijl de caravanrit loopt staat er een snelkoppeling naar de rit-monitor"
"public/pidlane-visueel.js@@const HOOFD_MAX = 2;@@const HOOFD_MAX = 1;@@test-visueel.js@@met de recorder aan is de rit-monitor niet meer te starten"
"public/pidlane-visueel.js@@icoon:'opname', snel:true, vanaf:'kenner' },@@icoon:'opname', snel:true, admin:true },@@test-visueel.js@@een gewone gebruiker krijgt de snelkoppeling naar de bulk-recorder weer niet (#478)"
"public/pidlane-visueel.js@@  Y_LOGO: 112, LOGO_B: 56,@@  Y_LOGO: 140, LOGO_B: 56,@@test-visueel.js@@het embleem zakt op de naaf en de naald draait er niet meer omheen maar erdoorheen"
"public/pidlane-visueel.js@@    const b=draait ? pct(extra.belasting) : null;@@    const b=pct(extra.belasting);@@test-visueel.js@@in een start/stop-stop staat er een motorbelasting bij een motor die stilstaat"
"public/pidlane-visueel.js@@  if(ind.lamp){ if(ind.lamp.belasting) s.add(ind.lamp.belasting);@@  if(false){ if(ind.lamp.belasting) s.add(ind.lamp.belasting);@@test-visueel.js@@de belasting op het lampje wordt geremd tot eens per twee seconden en loopt achter op het gaspedaal"
"public/pidlane-visueel.js@@  diesel:  { max:6000, rood:4500 }@@  diesel:  { max:8000, rood:null }@@test-visueel.js@@een diesel krijgt weer de benzineplaat tot 8000 en het oranje pas bij 6000"
"public/pidlane-visueel.js@@  if(motor==='hybride' || motor==='ev' || (res && res.bewijstHybride)){@@  if(motor==='hybride' || motor==='ev'){@@test-visueel.js@@een auto die elektrisch rijdt maar als benzine op het kenteken staat krijgt geen dubbele accu"
"public/pidlane-visueel.js@@  hoofd.forEach(function(h){ uit.lopend.push(@@  hoofd.slice(0,1).forEach(function(h){ uit.lopend.push(@@test-visueel.js@@rit-monitor en recorder lopen samen en de rail toont er maar één — de recorder hangt weer als losse pil ernaast"
"public/pidlane-visueel.js@@  return !_staat.gebruik.has(pid);@@  return true;@@test-visueel.js@@de rem raakt ook wat op de meter staat"
"public/pidlane-plload.js@@  try{ if(window.PLVisueel && PLVisueel.remt(pid)) ms=Math.max(ms, PLVisueel.REM_MS); }@@  try{ }@@test-visueel.js@@de rem is losgekoppeld: de dubbele gasklep- en belasting-PIDs blijven de bus vullen"
"public/pidlane-correlatie.js@@  if(!_bevAan || !hits.length || inVak){@@  if(!_bevAan || !hits.length){@@bproef-visueel.js@@de bevindingen staan in Slim visueel twee keer: in het vak én in de balk erboven"
"public/pidlane-correlatie.js@@    if(o && (o.niveau==='fout' || o.niveau==='letop')) lines.push(@@    if(o) lines.push(@@bproef-kenmerk.js@@wat niet te beoordelen is gaat toch als bevinding naar de AI"
"public/pidlane-correlatie.js@@      if(o && o.niveau==='onbeslist') PLKenmerk.noteer('bev_'+r.id, r.naam, o.geldt || null);@@      if(false) PLKenmerk.noteer('bev_'+r.id, r.naam, o.geldt || null);@@bproef-kenmerk.js@@onbeslist wordt niet genoteerd: de AI hoort niet dat het niet te beoordelen is"
# ── Het foutcodevenster (PLFoutcodes, 26-09-2026). Vijf van de zes zijn de
#    fouten van het oude DTC-scherm, hier teruggezet; de zesde is de poort
#    op het laatste moment voor een motor die na de uitlezing gestart is.
"public/pidlane-foutcodes.js@@if (fr && huidig) { huidig.hex +=@@if (fr && huidig) { return; huidig.hex +=@@test-foutcodes.js@@multiframe: alles na frame 0 valt weg, zoals in realScanDTC()"
"public/pidlane-foutcodes.js@@    return gezien ? codes : null;@@    return codes;@@test-foutcodes.js@@geen antwoord op 03 leest als \"geen foutcodes\" (#218)"
"public/pidlane-foutcodes.js@@return (b[2] & (1 << bit)) && (b[3] & (1 << bit));@@return (b[3] & (1 << bit));@@test-foutcodes.js@@een niet-klaar-bit telt ook voor een monitor die de auto niet heeft"
"public/pidlane-foutcodes.js@@if (ok && weiger == null) return@@if (weiger == null) return@@test-foutcodes.js@@geen antwoord op 04 leest als gewist, zoals in clearDTC()"
"public/pidlane-foutcodes.js@@if (typeof ctx.rpm === 'number' && ctx.rpm > 0) blok.push(@@if (false) blok.push(@@test-foutcodes.js@@wissen mag terwijl de motor draait"
"public/pidlane-foutcodes.js@@        if (typeof rpm === 'number' && rpm > 0) {@@        if (false) {@@test-foutcodes.js@@de motor is na de uitlezing gestart en er gaat toch 04 de bus op"
"public/pidlane-foutcodes.js@@    if ((c.bevestigd || []).length || (c.pending || []).length || (c.permanent || []).length) return false;@@    if ((c.bevestigd || []).length || (c.permanent || []).length) return false;@@test-foutcodes.js@@een code in afwachting en de check gaat toch vanzelf door naar Live"
"public/pidlane-foutcodes.js@@    return !(s.readiness && s.readiness.mil);@@    return true;@@test-foutcodes.js@@het motorlampje brandt en de check gaat toch vanzelf door naar Live"
"public/pidlane-foutcodes.js@@        if (_st.door && !(e.target.closest && e.target.closest('.fc-door'))) stopDoor();@@        if (false) stopDoor();@@bproef-foutcodes.js@@de klant tikt in het venster en wordt toch naar Live gestuurd"
# ── Kostenindicatie en controleplan per foutcode (DTC_PLAN, 14-10-2026)
"public/pidlane-data.js@@  for (var n = 5; n >= 1; n--) {@@  for (var n = 1; n <= 5; n++) {@@test-dtcplan.js@@kortste voorvoegsel wint: P0128 krijgt een bredere familie dan de thermostaat"
"public/pidlane-data.js@@stappen: p.stappen.slice() };@@stappen: p.stappen };@@test-dtcplan.js@@dtcPlan geeft de tabel zelf terug: een aanroeper die stappen toevoegt, verandert hem voor iedereen"
"public/pidlane-bt.js@@  base.plan=(!_implausibleMisfire(code)&&typeof dtcPlan@@  base.plan=(typeof dtcPlan@@test-dtcplan.js@@een onmogelijke misfire (cilinder 6 op een viercilinder) krijgt toch een reparatieplan"
"public/pidlane-foutcodes.js@@'<li>' + esc(t) + '</li>'@@'<li>' + t + '</li>'@@test-dtcplan.js@@stappen ongeëscapet in het venster"
"public/pidlane-bt.js@@  if(typeof DTC_OMSCHRIJVING!=='undefined'&&DTC_OMSCHRIJVING[code]) return@@  if(false) return@@test-dtcomschrijving.js@@P0421, P2096 en de UDS-codes heten weer \"Onbekende code\" (Mazda CX-5, 15-10-2026)"
# ── Wat kost dit? (PLKosten, pidlane-kosten.js, 25-11-2026). Zes stille fouten
# in het bedrag: de btw kwijt, het tarief niet begrensd, OBDex vóór de familie,
# een tweede bron in dtcPlan, een merkcode met een bedrag, de som in het
# aankooprapport van alleen de bovenkant.
"public/pidlane-kosten.js@@    var uur = t.exBtw * (1 + BTW);\n    return [rond5(@@    var uur = t.exBtw;\n    return [rond5(@@test-kosten.js@@de btw valt weg uit de arbeid: elk bedrag is een vijfde te laag"
"public/pidlane-kosten.js@@isFinite(r.exBtw) && r.exBtw >= TARIEF_MIN && r.exBtw <= TARIEF_MAX)@@isFinite(r.exBtw))@@test-kosten.js@@een tikfout in het eigen tarief (5000) rekent mee in plaats van terug te vallen"
"public/pidlane-kosten.js@@    if (f && f.onderdeel && KOSTEN[f.onderdeel]) return { onderdeel: f.onderdeel, via: 'familie' };@@@@test-kosten.js@@OBDex wint van de familie: P0171 (te arm) wordt een lambdasonde in plaats van een vacuümlek"
"public/pidlane-data.js@@      if (window.PLKosten && typeof PLKosten.kostCode === 'function') kost = PLKosten.kostCode(c);\n      else if (p.kost)@@      if (p.kost)@@test-kosten.js@@dtcPlan rekent weer met een eigen bedrag: de foutcodelijst en de kostenkaart zeggen iets anders"
"public/pidlane-kosten.js@@    if (/^P[13]/.test(c) || /^P0A/.test(c)) return@@    if (false) return@@test-kosten.js@@een merkcode of hybridecode krijgt een generiek bedrag via OBDex of de familie"
"public/pidlane-aankooprapport.js@@[s[0] + r.totaal[0], s[1] + r.totaal[1]]@@[s[0] + r.totaal[1], s[1] + r.totaal[1]]@@test-kosten.js@@de som in het aankooprapport telt de bovenkant twee keer: de koper ziet geen ondergrens"
# Het schema als doorzichtige auto (26-11-2026): het onderdeel moet op zijn échte plek oplichten.
"public/pidlane-kosten.js@@kat: [158, 144, 30, 12, 'Kat']@@kat: [158, 104, 30, 12, 'Kat']@@test-kosten.js@@de kat licht op in de motorruimte in plaats van onder de vloer"
"public/pidlane-kosten.js@@      h += '<rect class=\"pk-aan\" x=\"'@@      h += '<rect class=\"pk-sdeel\" x=\"'@@test-kosten.js@@het onderdeel van de kaart licht niet meer op in het schema"
"public/pidlane-kosten.js@@'<linearGradient id=\"pkG' + n + '\"@@'<linearGradient id=\"pkG1\"@@test-kosten.js@@twee schema's op één pagina delen hetzelfde verloop-id"
"public/pidlane-bt.js@@(d==='1'||(d==='3'&&c[2]<'4'))@@(d==='1')@@test-dtcomschrijving.js@@P30–P33 heten weer generiek terwijl ze per merk verschillen"
"public/pidlane-bt.js@@  const st=bron?'':_dtcStructuur(code);@@  const st='';@@test-dtcomschrijving.js@@een onbekende code zegt weer niets over wat voor code het is"
# ── Mijn voertuigen (klantplatform, 27-09-2026). Worker: de fouten die een
#    klant bij een ander laten binnenkijken of een persoonsgegeven onversleuteld
#    laten staan. App: de fouten die een rit, een issue of een rapport stil
#    verkeerd laten vastleggen.
"worker.js@@  return db.prepare(\"SELECT * FROM kp_voertuig WHERE id = ? AND klant_id = ?\").bind(String(id), klantId).first();@@  return db.prepare(\"SELECT * FROM kp_voertuig WHERE id = ?\").bind(String(id)).first();@@test-klantplatform.js@@een klant kan het voertuig van een andere klant wijzigen"
"worker.js@@    if ((tel.actief || 0) >= KP_MAX_ACTIEF)@@    if (false)@@test-klantplatform.js@@een vierde actief voertuig mag"
"worker.js@@      else if (!c.sleutel) kentekenOpgeslagen = false;   // niet bewaren is beter dan onversleuteld@@      else if (!c.sleutel) { zet.kenteken_enc = k; kentekenOpgeslagen = true; }@@test-klantplatform.js@@zonder sleutel gaat het kenteken leesbaar de database in"
"worker.js@@      if (!ak || ak.versie !== KP_AKKOORD_VERSIE)\n        return json({ ok: false, error: \"Eerst akkoord@@      if (false)\n        return json({ ok: false, error: \"Eerst akkoord@@test-klantplatform.js@@schrijven zonder akkoord op het bewaren"
"worker.js@@        rijp.splice(i, 1);@@@@test-klantplatform.js@@D1 faalt en het account wordt toch gewist — de sleutel naar de voertuigdata is dan weg"
"worker.js@@(v.kmstand == null || r.waarde >= v.kmstand)@@true@@test-klantplatform.js@@een gemeten kilometerstand zet de opgegeven stil lager"
# Tankbeurten (#469, 10-10-2026): wat de klant invult blijft van hem, gaat mee
# met wissen, en de rekensom in PLTank telt eerlijk.
"worker.js@@\"kp_rit\", \"kp_tank\", \"kp_issue\",@@\"kp_rit\", \"kp_issue\",@@test-klantplatform.js@@de opruimer en alles_wissen laten de tankbeurten staan"
"worker.js@@DELETE FROM kp_tank WHERE id = ? AND klant_id = ?\").bind(String(b.id || \"\"), c.klantId)@@DELETE FROM kp_tank WHERE id = ?\").bind(String(b.id || \"\"))@@test-klantplatform.js@@een klant wist de tankbeurt van een ander"
"worker.js@@    if (w.kmstand !== null && !(v.kmstand > w.kmstand))@@    if (w.kmstand !== null)@@test-klantplatform.js@@een oude tankbeurt zet de km-stand van het profiel stil lager"
"worker.js@@vol: t.vol === true || t.vol === 1 ? 1 : 0,@@vol: t.vol ? 1 : 0,@@test-klantplatform.js@@vol wordt bewaard als wat er ook maar in staat"
"public/pidlane-tank.js@@    if (ka !== null && kb !== null && kb > ka && kb - ka <= CFG.kmMax) {@@    if (false) {@@test-tank.js@@de afgelezen km-standen worden genegeerd en de ritten tellen"
"public/pidlane-tank.js@@        c.opgemaakt = c.restBekend ? bel - c.rest : bel;@@        c.opgemaakt = bel;@@test-tank.js@@gehaald vergeet wat er bij het tanken nog in de tank zat"
"public/pidlane-tank.js@@          if (l === null) { heel = false; break; }@@          if (l === null) continue;@@test-tank.js@@een beurt zonder liters maakt het volle-tankverbruik te laag"
"public/pidlane-tank.js@@    var d = leer && typeof leer.drempel === 'number' && isFinite(leer.drempel) ? leer.drempel : CFG.sprongMin;@@    var d = CFG.sprongMin;@@test-tank.js@@een Nee op de tankvraag leert niets: dezelfde scheve sprong vraagt na elke contact uit/aan opnieuw — #667"
"public/pidlane-tank.js@@Math.max(oud, Math.round((sp + CFG.leerMarge) * 10) / 10)@@Math.round((sp + CFG.leerMarge) * 10) / 10@@test-tank.js@@een kleine onterechte sprong verlaagt de geleerde drempel weer — #667"
"public/pidlane-tank.js@@        for (var j = start + 1; j <= i; j++) {@@        for (var j = i; j <= i; j++) {@@test-tank.js@@de halve beurt tussen twee volle tanken telt niet mee"
"public/pidlane-tank.js@@      if (isNaN(s) || s < van || s >= tot || typeof r.km !== 'number') return;@@      if (isNaN(s) || typeof r.km !== 'number') return;@@test-tank.js@@ritten buiten de tankcyclus tellen mee"
"public/pidlane-tank.js@@'<div class=\"gr-klein\">' + gi('rapport') + esc(t.notitie)@@'<div class=\"gr-klein\">' + gi('rapport') + t.notitie@@test-tank.js@@een notitie komt als HTML op het scherm"
"public/pidlane-tank.js@@    if (d < (typeof drempel === 'number' && isFinite(drempel) ? drempel : CFG.sprongMin)) return null;@@    if (d < 0) return null;@@test-tank.js@@een paar procent klotsen heet weer tanken (#469)"
# De conditiescore (#475, 13-10-2026): meet onder de juiste omstandigheden,
# vergelijkt de auto eerlijk met zichzelf en meldt een daling één keer.
"public/pidlane-conditie.js@@    var warm = k !== null && k >= CFG.warm;@@    var warm = k !== null;@@test-conditie.js@@de trim telt ook met een koude motor, als de regeling nog in open lus staat"
"public/pidlane-conditie.js@@if (a.k0 !== undefined && a.k0 < CFG.koudStart && a.ow === undefined@@if (a.k0 !== undefined && a.ow === undefined@@test-conditie.js@@een warm begonnen rit krijgt een opwarmtijd"
"public/pidlane-conditie.js@@if (!t || t.mid < 0xA2 || t.mid > 0xAD@@if (!t || t.mid > 0xAD@@test-conditie.js@@misfires tellen ook de katalysator- en sondetests mee"
"public/pidlane-conditie.js@@    if (n[12]) return som[12];\n    return null;@@    if (n[12]) return som[12];\n    return 0;@@test-conditie.js@@geen misfire-monitor wordt nul missers in plaats van onbekend"
"public/pidlane-conditie.js@@    if (tijd(dat) > (nu || Date.now()) + 864e5) return@@    if (false) return@@test-conditie.js@@een beurt in de toekomst zet de score alvast op 100"
"public/pidlane-conditie.js@@    return Math.max(0, 80 - (f - 1) / 0.5 * 80);@@    return 80;@@test-conditie.js@@olie ver over het interval kost niet meer dan olie net over het interval"
"public/pidlane-conditie.js@@    var l = klem((d - k.dood) / (k.vol - k.dood), 0, 1);@@    var l = klem(d / k.vol, 0, 1);@@test-conditie.js@@ruis binnen de dode zone kost toch punten"
"public/pidlane-conditie.js@@? k : Object.assign({}, k, { vloer: null }, k.zonderVloer || {});@@? k : Object.assign({}, k, { vloer: null });@@test-conditie.js@@slim laden krijgt weer 0,2 V dode zone: een gezonde CX-5 verliest accupunten (#475)"
"public/pidlane-conditie.js@@soort: 'daling_pct', dood: 20, vol: 45,@@soort: 'daling_pct', dood: 5, vol: 25,@@test-conditie.js@@raildruk krijgt weer 5 % dode zone terwijl een gezonde auto 25 % schommelt (#475)"
"public/pidlane-conditie.js@@return g === null ? null : g < 40 ? 'stad' : g < 70 ? 'gemengd' : 'snelweg';@@return g === null ? null : 'alle';@@test-conditie.js@@een week file telt als slijtage: verbruik van verschillende soorten ritten door elkaar"
"public/pidlane-conditie.js@@    if (rs.length < N + R) return@@    if (rs.length < N) return@@test-conditie.js@@een score uit vijf ritten, waarvan nulmeting en stand nu dezelfde zijn"
"public/pidlane-conditie.js@@    var tot = (ritten || []).filter(function (r) { var s = tijd(r.start); return s !== null && s <= nu; });@@    var tot = (ritten || []).filter(function (r) { var s = tijd(r.start); return s !== null; });@@test-conditie.js@@de scorelijn kijkt vooruit: elk punt kent alle ritten"
"public/pidlane-conditie.js@@    if (getal(gemeld) !== null && score > gemeld - CFG.dalingPunten) return@@    if (false) return@@test-conditie.js@@na elke rit opnieuw dezelfde melding over dezelfde daling"
"public/pidlane-conditie.js@@getal(r.km) !== null && (sinds === null || tijd(r.start) > sinds); })@@getal(r.km) !== null && true; })@@test-conditie.js@@de oliebelasting telt ritten van vóór de laatste olie mee"
"public/pidlane-conditie.js@@(b.notitie ? ' · ' + esc(b.notitie) : '')@@(b.notitie ? ' · ' + b.notitie : '')@@test-conditie.js@@een notitie in het onderhoudslogboek komt als HTML op het scherm"
"public/pidlane-garage.js@@    if (cd && dt > 0) r.cd = cd.tik(r.cd, m, dt);@@    if (false) r.cd = cd.tik(r.cd, m, dt);@@test-garage.js@@de ritten verzamelen geen conditiekenmerken (#475)"
"worker.js@@  if (new Date(datum).getTime() > Date.now() + 864e5) return@@  if (false) return@@test-klantplatform.js@@de server bewaart een onderhoudsbeurt in de toekomst"
"worker.js@@KP_ONDERHOUD_WAT.indexOf(x) >= 0 && l.indexOf(x) === i@@l.indexOf(x) === i@@test-klantplatform.js@@de server bewaart elk onderdeel dat de client stuurt in het logboek"
"public/pidlane-tank.js@@    if (rijdt) {\n      st.rij.push(pct);@@    if (false) {\n      st.rij.push(pct);@@test-tank.js@@het peil tijdens het rijden telt weer mee voor tanken (#469)"
"public/pidlane-tank.js@@        uit.anker = peil; st.kand = null; st.gevraagd = true;@@        uit.anker = peil; st.gevraagd = true;@@test-tank.js@@tanken met contact aan vraagt het bij elke tik opnieuw (#469)"
"public/pidlane-tank.js@@    return { op: new Date(s.op || Date.now()).toISOString(), vol: s.na >= CFG.volVanaf,@@    return { op: new Date(s.op || Date.now()).toISOString(), vol: true,@@test-tank.js@@een half gevulde tank heet weer vol en het volle-tankverbruik klopt niet (#469)"
"public/pidlane-tank.js@@    var rs = (ritten || []).filter(function (r) { var s = new Date(r.start).getTime(); return !isNaN(s) && s >= van && s < tot; });@@    var rs = (ritten || []).filter(function (r) { var s = new Date(r.start).getTime(); return !isNaN(s) && s >= van; });@@test-tank.js@@de cyclusexport neemt de ritten na de volgende tankbeurt mee (#469)"
"public/pidlane-tank.js@@      if (a.vol && b.vol && c.rit && c.rit.litersVolledig@@      if (c.rit && c.rit.litersVolledig@@test-tank.js@@tankcyclus: een halve tankbeurt telt als verbruik en de app lijkt te veel te meten"
"public/pidlane-tank.js@@      if (a.vol && b.vol && c.rit && c.rit.litersVolledig && c.rit.liters > 0@@      if (a.vol && b.vol && c.rit && c.rit.liters > 0@@test-tank.js@@tankcyclus: een rit zonder liters maakt de app-meting stil te laag tegenover getankt"
"public/pidlane-tank.js@@      if (isNaN(s) || s < van || s >= tot) return;\n      n++;@@      if (isNaN(s) || s < van || s > tot) return;\n      n++;@@test-tank.js@@tankcyclus: de rit op het tankmoment zelf telt in twee cycli"
"public/pidlane-tank.js@@      l100: kmL >= CFG.ritL100MinKm ?@@      l100: kmL > 0 ?@@test-tank.js@@tankcyclus: een paar korte ritten geven toch een verbruik"
"public/pidlane-tank.js@@    if (tankSprong(anker, nuPeil, drempel)) st.kand = { m: [], rij: 0, sinds: nu, op: nu };@@    var s0 = tankSprong(anker, nuPeil, drempel); if (s0) { st.gevraagd = true; uit.sprong = s0; }@@test-tank.js@@helling of drempel: een scheef peil in stilstand is meteen een tankvraag"
"public/pidlane-tank.js@@    if (st.gevraagd || nu < st.pauzeTot) return uit;@@    if (st.gevraagd) return uit;@@test-tank.js@@na een tankvraag komt er binnen drie kwartier alweer een"
"public/pidlane-tank.js@@    if (!st.buf.length && st.rij.length >= CFG.peilN) {@@    if (false) {@@test-tank.js@@het anker komt weer uit een (scheve) stilstand in plaats van het rijden ervoor"
"public/pidlane-tank.js@@    _tel.vragen++; if (ja) _tel.ja++; else _tel.nee++;@@    _tel.vragen++;@@test-tank.js@@ja en nee op de tankvraag worden niet meer geteld: de meetopdracht van #667 kan niet sluiten"
"public/pidlane-contact.js@@      if (!pids.some(function (p) { return omg.kortOk(p); })) return false;@@@@test-contact.js@@NO DATA van een PID die de auto niet heeft maakt na zes rondes contact uit (#487)"
"public/pidlane-rust.js@@      taken.slice().forEach(function (t) {@@      taken.forEach(function (t) {@@test-rust.js@@een taak die zich bij terugkeer afmeldt laat de volgende schermtimer stilstaan"
"public/pidlane-rust.js@@if (taken.indexOf(t) >= 0) start(t);@@start(t);@@test-rust.js@@een afgemelde taak krijgt bij terugkeer in beeld toch weer een timer"
"public/pidlane-rust.js@@        if (!mag(t)) stop(t);@@        if (false) stop(t);@@test-rust.js@@uit beeld blijft de timer staan en maakt de processor wakker"
"public/pidlane-rust.js@@    function mag(t) { return !omg.verborgen() || (t.meet && verbonden()); }@@    function mag(t) { return !omg.verborgen(); }@@test-rust.js@@een meettimer stopt uit beeld ook tijdens een rit: met Maps ervoor meet de app niets"
"public/pidlane-rust.js@@    function mag(t) { return !omg.verborgen() || (t.meet && verbonden()); }@@    function mag(t) { return !omg.verborgen() || t.meet; }@@test-rust.js@@een meettimer loopt uit beeld ook zonder verbinding: elke 200 ms wakker voor niets"
"public/pidlane-rust.js@@  app.zicht = function () { cssRust(); return _zicht.apply(this, arguments); };@@  app.zicht = _zicht;@@bproef-rust.js@@uit beeld lopen de eindeloze CSS-animaties weer door (#691)"
"public/pidlane-testrunlader.js@@    if (!_p && n <= ADMIN_MAX && isBeheerder()) laad('beheerder');@@    if (false) laad('beheerder');@@bproef-testrunlader.js@@de beheerder krijgt de testrun niet meer vanzelf: de meetcoach kijkt niet mee tijdens de rit (#690)"
"public/pidlane-testrunlader.js@@    _wachtrij.push(m);@@    void m;@@bproef-testrunlader.js@@een markering vóór het laden van de testrun gaat verloren (#690)"
"public/pidlane-batterijmeting.js@@    if (!o.beheerder || o.nooit@@    if (o.nooit@@test-batterijmeting.js@@een klant krijgt de vraag naar het Android-batterijverbruik (#691)"
"public/pidlane-batterijmeting.js@@      if (!a || !b || a.laden || b.laden || !uit[a.toestand]) continue;@@      if (!a || !b || !uit[a.toestand]) continue;@@test-batterijmeting.js@@laden telt mee als verbruik: de %/uur klopt niet meer (#691)"
"worker.js@@  if (s.r !== \"admin\") return json({ ok: false, error: \"Alleen voor beheerders.\" }, 403);\n  if (!env.LOGDB) return json({ ok: false, error: \"Opslag niet beschikbaar.\" }, 503);\n  const rl = await rateLimit(env, \"admin-batterij\"@@  if (!env.LOGDB) return json({ ok: false, error: \"Opslag niet beschikbaar.\" }, 503);\n  const rl = await rateLimit(env, \"admin-batterij\"@@test-batterijmeting.js@@een klant kan batterijmetingen met een foto in D1 zetten (#691)"
"public/pidlane-gear.js@@    this._timer=window.PLRust ? PLRust.meet(CFG.tickMs, t, 'versnelling') : setInterval(t, CFG.tickMs);@@    this._timer=setInterval(t, CFG.tickMs);@@bproef-rust.js@@de versnellingsindicator tikt weer elke 200 ms, ook uit beeld zonder verbinding"
"public/pidlane-nav.js@@    if (window.PLRust) PLRust.elke(700, ververs, 'onderbalk'); else setInterval(ververs, 700);@@    setInterval(ververs, 700);@@bproef-rust.js@@de onderbalk ververst elke 0,7 s, ook met het scherm uit"
"public/index.html@@window._wakeSyncTimer=window.PLRust ? PLRust.elke(15000,sync,'scherm-aan') : setInterval(sync,15000);@@window._wakeSyncTimer=setInterval(sync,15000);@@bproef-rust.js@@de scherm-aan-bewaking tikt elke 15 s, ook uit beeld zonder verbinding"
"public/pidlane-contact.js@@      if (st.reeks >= CFG.reeks && omg.nu() - st.sinds >= CFG.minMs) {@@      if (st.reeks >= CFG.reeks) {@@test-contact.js@@een hik van een halve seconde heet contact uit (#487)"
"public/pidlane-contact.js@@    if (kmh !== null && kmh >= CFG.rijdtKmh) return 'storing';@@@@test-contact.js@@stilvallen bij 80 km/u heet contact uit in plaats van storing (#487)"
"public/pidlane-contact.js@@        omg.terug(st.snap);@@        omg.terug(omg.stand());@@test-contact.js@@de busstand wordt pas na de stilte opgevraagd, dus komt de verknoeide stand terug (#487)"
"public/pidlane-contact.js@@        if (v !== null && v < CFG.draaitV) { omg.uit(v); return 'uit'; }@@@@test-herstel.js@@contact echt uit: de app blijft de adapter resetten"
"public/pidlane-contact.js@@        if (s.bezig) return null;@@@@test-herstel.js@@twee herstellen tegelijk op dezelfde bus"
"public/pidlane-contact.js@@omg.nu() - s.laatstOpnieuw < CFG.opnieuwMinMs)@@false)@@test-herstel.js@@een kapotte adapter verbindt elke minuut helemaal opnieuw"
"public/pidlane-contact.js@@    begin: function (v) { app.herzie('adapter');@@    begin: function (v) {@@bproef-ble.js@@een stille adapter met lopende motor heet weer contact uit"
"public/pidlane-contact.js@@await plBusVrijgeven(); await initELM327({ herstelProtocol: true });@@@@bproef-ble.js@@het herstel zet het protocol niet opnieuw op"
"public/pidlane-toeschouwer.js@@ && !(PLContact.motorLoopt && PLContact.motorLoopt())@@@@bproef-ble.js@@de toeschouwer noemt een stille adapter contact uit"
"public/pidlane-bt.js@@  if(!_pas) r = await _canHerhaal(cmd, timeoutMs, r);@@@@bproef-ble.js@@een losse CAN ERROR wordt niet opnieuw gevraagd"
"public/pidlane-bt.js@@  if(_canMis>=3){ @@  if(false){ @@test-herstel.js@@een adapter die alles met CAN ERROR beantwoordt krijgt alles dubbel"
"public/pidlane-bt.js@@    if(!nu && _isHerstel()){@@    if(false){@@bproef-ble.js@@automatisch opnieuw verbinden blijft hangen op de kentekenvraag"
"public/pidlane-rijsituatie.js@@  const isStil=()=>{ if(!stil) stil=!!(window.PLContact && PLContact.stil()); return stil; };@@  const isStil=()=>false;@@bproef-ble.js@@een stille adapter keurt tijdens de sensorcheck alle sensoren af"
"public/pidlane-contact.js@@      if (!String(raw || '').trim()) return st.stil;@@@@test-contact.js@@een leeg antwoord (adapter weg) telt als stille ECU (#487)"
"public/pidlane-plload.js@@  window._batchSupported=s.batchAan; _batchOffSince=s.batchUitSinds; _batchDips=s.dips;@@  _batchOffSince=s.batchUitSinds; _batchDips=s.dips;@@test-contact.js@@multi-PID blijft uit na een contact-uit (#487)"
"public/pidlane-contact.js@@          if (w1 !== null && st.weig0 !== null) tel.weigeringen += Math.max(0, w1 - st.weig0);@@          if (w1 !== null) tel.weigeringen = w1;@@test-contact.js@@contact-weigeringen telt de hele verbinding in plaats van de stilte, zoals de rit van 14-10 (#487)"
"public/pidlane-contact.js@@          if (g !== null) { tel.terugGemeten++; if (!g) tel.terugAnders++; }@@          if (g !== null) { tel.terugGemeten++; }@@test-contact.js@@een stilte waarna ATST bijgestuurd bleef telt niet als anders (#487)"
"public/pidlane-garage.js@@    if (!tankenAan(v) || !window.PLTank || !PLTank.peilTik) return;@@    if (!window.PLTank || !PLTank.peilTik) return;@@bproef-garage.js@@tankbeurten bijhouden staat uit, en toch vraagt de app na het tanken (#469)"
"public/pidlane-garage.js@@      .filter(function (t) { return (t[0] !== 'tanken' || tankenAan(v)) && (t[0] !== 'conditie' || scoreAan(v)) && (t[0] !== 'kenteken' || !!v.kenteken); });@@      .filter(function (t) { return (t[0] !== 'conditie' || scoreAan(v)) && (t[0] !== 'kenteken' || !!v.kenteken); });@@bproef-garage.js@@het tabblad Tankbeurten staat er ook als het uit staat (#469)"
"public/pidlane-garage.js@@      .filter(function (t) { return (t[0] !== 'tanken' || tankenAan(v)) && (t[0] !== 'conditie' || scoreAan(v)) && (t[0] !== 'kenteken' || !!v.kenteken); });@@      .filter(function (t) { return (t[0] !== 'tanken' || tankenAan(v)) && (t[0] !== 'kenteken' || !!v.kenteken); });@@bproef-garage.js@@het tabblad Conditie staat er ook als de score uit staat (#475)"
"public/pidlane-garage.js@@      h += tekenKenteken(c);@@      h += '';@@bproef-garage.js@@het tabblad Kenteken blijft leeg: de kenteken-check is verbonden weer onbereikbaar"
"public/pidlane-garage.js@@    if (!vi.vin) { if (verbindingKlaar()) selectieZonderVin(); return; }@@    if (!vi.vin) return;@@bproef-garage.js@@zonder VIN gaan de aangevinkte sensoren van het actieve voertuig weer nooit aan"
"public/pidlane-garage.js@@      if (_st.sensSubNa) { _st.sens.sub = _st.sensSubNa; _st.sensSubNa = null; }@@      _st.sensSubNa = null;@@bproef-garage.js@@wizard Grondig zoekt weer onzichtbaar in het subtabblad Mijn sensoren"
"public/pidlane-garage.js@@    if (dt > CFG.ritGatMaxS) dt = 0;@@@@test-garage.js@@een meetgat telt als afgelegde weg"
"public/pidlane-garage.js@@        ververs().then(function (d) { if (akkoordVragen(d, isDemo(), lees(OPSLAG.nuNiet, null), wie())) open(); })@@        ververs().then(function (d) { })@@test-garage.js@@de toestemming wordt pas gevraagd als de klant zelf Mijn voertuigen opent"
"public/pidlane-garage.js@@    return nuNiet !== String(u || '') + '|' + String(stand.akkoordVersie || '');@@    return !nuNiet;@@test-garage.js@@\"Nu niet\" geldt ook voor een nieuwe tekst of een ander account"
"public/pidlane-garage.js@@    else if (typeof m.maf === 'number' && brandstof !== 'diesel')@@    else if (typeof m.maf === 'number')@@test-garage.js@@een dieselverbruik uit de luchtmassa"
"public/pidlane-garage.js@@    if (b.sLiters >= b.s * 0.7 && r.km >= 1)@@    if (b.sLiters > 0 && r.km >= 1)@@test-garage.js@@verbruik over een stukje van de rit geldt als ritverbruik"
"public/pidlane-garage.js@@    var volledig = u.gelezen ? (u.gelezen.bevestigd && u.gelezen.pending !== false) : !!u.volledig;@@    var volledig = true;@@test-garage.js@@een issue gaat dicht na een uitlezing die niet volledig was (#218)"
"public/pidlane-garage.js@@      if (!rec || !magBewaren()) return;@@      if (!rec) return;@@test-garage.js@@een rapport gaat zonder akkoord de server op"
"public/pidlane-garage.js@@    return km >= 20 ? {@@    return km >= 0 ? {@@test-garage.js@@een verbruiksoordeel op één korte rit"
"worker.js@@    if (ak && ak.versie === \"verwijderd\")\n      return json(@@    if (false)\n      return json(@@test-klantplatform.js@@een verwijderd account houdt met zijn lopende token toegang tot Mijn voertuigen"
"worker.js@@  for (const s of KP_MIGRATIES) {\n    try { await db.prepare(s).run(); }\n    catch (e) { if (!/duplicate column/i.test(String(e && e.message || e))) throw e; }@@  for (const s of KP_MIGRATIES) {\n    try { await db.prepare(s).run(); }\n    catch (e) { }@@test-klantplatform.js@@een migratie die om een andere reden faalt, wordt stil ingeslikt"
"worker.js@@  for (const s of KP_MIGRATIES) {@@  for (const s of []) {@@test-klantplatform.js@@de nieuwe kolommen komen er op een bestaande tabel nooit bij"
"public/pidlane-garage.js@@      if (!magBewaren() || !pid || _waakGemeld[pid]) return;@@      if (!magBewaren() || !pid) return;@@test-garage.js@@elke ronde met dezelfde waakbevinding stuurt hem opnieuw"
"public/pidlane-garage.js@@    if (['benzine', 'diesel', 'hybride', 'plug-in hybride', 'elektrisch', 'lpg', 'cng'].indexOf(b) >= 0) w.brandstof = b;@@    w.brandstof = b;@@test-garage.js@@vrije tekst uit het Voertuigoverzicht gaat als brandstof de server op"
"worker.js@@    else if (d.soort === \"janee\") { if (w === true || w === false) uit[k] = w; else fouten.push(k); }@@    else if (d.soort === \"janee\") { uit[k] = w; }@@test-klantplatform.js@@\"true\" als tekst wordt als ja/nee-voorkeur bewaard"
"worker.js@@var KP_KLANT_TABELLEN = [\"kp_rapport\", \"kp_rit\", \"kp_tank\", \"kp_issue\", \"kp_voertuig\", \"kp_voorkeur\", \"kp_pid_stem\", \"kp_meekijk\", \"kp_expert\", \"kp_akkoord\"];@@var KP_KLANT_TABELLEN = [\"kp_rapport\", \"kp_rit\", \"kp_tank\", \"kp_issue\", \"kp_voertuig\", \"kp_pid_stem\", \"kp_meekijk\", \"kp_expert\", \"kp_akkoord\"];@@test-klantplatform.js@@alles wissen (en het verwijderde account) laat de voorkeuren staan"
"public/pidlane-voorkeur.js@@      if (p[x[0]] === true && s && !s.aan) uit.push(x[1]);@@      if (s && typeof p[x[0]] === 'boolean' && s.aan !== p[x[0]]) uit.push(x[1]);@@test-voorkeur.js@@een voorkeur \"uit\" zet een achtergrondfunctie uit die de klant net aanzette"
"public/pidlane-voorkeur.js@@    if (p.adapterAdres && !toestel.adapterAdres) zet(@@    if (p.adapterAdres) zet(@@test-voorkeur.js@@het adres uit het account overschrijft een gekoppelde adapter op dit toestel"
"public/pidlane-voorkeur.js@@    if (!passend.length) return 0;@@@@test-voorkeur.js@@past er niets van de vaste selectie, dan staan er ineens geen sensoren meer aan"
"public/pidlane-voorkeur.js@@    scanBekend: function () { return (_pref && _pref.scanBekend) || 'vragen'; },@@    scanBekend: function () { return (_pref && _pref.scanBekend) || 'overslaan'; },@@test-voorkeur.js@@zonder voorkeur wordt de sensorscan bij een bekende auto stil overgeslagen"

# ── Versnellingsindicator (pidlane-gear.js). Drie fouten die stil een verkeerd
# cijfer of een lek opleveren: snelheid en toerental van verschillende momenten
# als paar, een oude cachewaarde als verse meting, en de ruwe VIN als sleutel.
"public/pidlane-gear.js@@    if (Math.abs(ts-tr)>CFG.alignMaxMs) return {los:true, kmh:s.v, rpm:r.v};@@@@test-gear.js@@snelheid en toerental van verschillende momenten tellen als één paar"
"public/pidlane-gear.js@@    if (t-ts>CFG.versMaxMs || t-tr>CFG.versMaxMs) return {oud:true};@@@@test-gear.js@@een oude cachewaarde levert nog een versnelling op"
"public/pidlane-gear.js@@      this._wissel(ps ? 'v_'+ps : 'onbekend');@@      this._wissel(ps ? 'v_'+vin : 'onbekend');@@test-gear.js@@het model wordt onder de ruwe VIN opgeslagen"
# Snelle weergave (31-10-2026): het cijfer volgt de schakeling, maar stationair met de koppeling in is geen versnelling.
"public/pidlane-gear.js@@      const snel = (geldig && !achteruit) ? this._snel() : undefined;@@      const snel = undefined;@@test-gear.js@@na het schakelen staat de oude versnelling er nog anderhalve seconde"
"public/pidlane-gear.js@@    if (x.rpm<CFG.neutraalRpm || v.rpm<CFG.neutraalRpm) return undefined;@@@@test-gear.js@@koppeling in rond stationair: een verhouding die op een hogere versnelling valt, staat er meteen"

# ── 27-09-2026: versnelling aan het voertuig, de knop Fout, berekende PIDs,
# de trekmodus, ritlabels, nette rapporten en de terugknop op een gescrold
# venster. Elk een fout die stil blijft: een correctie die niets verschuift, een
# servermodel dat een verder gekomen model overschrijft, een CA-PID op de bus.
"public/pidlane-gear.js@@    return best.k+(idx-best.idx);@@    return idx+1;@@test-gear.js@@de knop Fout onthoudt het anker maar de nummering schuift niet mee"
"public/pidlane-gear.js@@    if (r===null || nu()-this._laatsteRT>CFG.ankerVersMs)\n      return { ok:false, reden:'Rij eerst een paar seconden rustig in die@@    if (r===null)\n      return { ok:false, reden:'Rij eerst een paar seconden rustig in die@@test-gear.js@@een correctie pakt een verouderde verhouding van een schakelmoment of stilstand"
"public/pidlane-gear.js@@    if (daar>hier || (daar===hier && ankersDaar>ankersHier)){@@    if (true){@@test-gear.js@@een kleiner model van de server overschrijft wat dit toestel al geleerd had"
"public/pidlane-plload.js@@    // Een berekende PID (CA..) rekent de app uit; de auto kent hem niet.\n    if(typeof plIsBerekend==='function' && plIsBerekend(pid)) continue;@@    // Een berekende PID (CA..) rekent de app uit; de auto kent hem niet.@@bproef-berekend.js@@de pollus stuurt een berekende PID (CA01) als commando naar de auto"
"public/pidlane-bt.js@@  if(/^CA[0-9A-F]{2}1?$/i.test(String(cmd||'').trim())){@@  if(false){@@bproef-berekend.js@@sendCmd laat een berekende PID door naar de adapter"
"public/pidlane-berekend.js@@    if (isDiesel && set.indexOf('0110')>=0) continue;@@@@test-berekend.js@@een dieselverbruik uit de luchtmassa (een diesel loopt arm)"
"public/pidlane-berekend.js@@      if (l===null || typeof kmh!=='number' || kmh<5) return null;@@      if (l===null || typeof kmh!=='number' || kmh<=0) return null;@@test-berekend.js@@liters per 100 km bij stapvoets rijden: delen door bijna nul"
"public/pidlane-berekend.js@@  return (nu-(x.t||0))<=max ? { v:x.v, t:x.t||0 } : undefined;@@  return { v:x.v, t:x.t||0 };@@bproef-berekend.js@@een berekende PID rekent door op bronwaarden van tien seconden oud"
"public/pidlane-visueel.js@@  if(p.length<5 || p[p.length-1].t-p[0].t<20000) return null;@@  if(p.length<2) return null;@@test-visueel.js@@de koelwatertrend spreekt zich uit op vier metingen"
"public/pidlane-visueel.js@@    if(t.turbo && !turbo) return;\n    let pid=null;@@    let pid=null;@@test-visueel.js@@de laaddruk staat in de trekstrook van een auto zonder turbo"
"public/pidlane-garage.js@@    if (!/^PidLane — Waakronde/.test(regels[0] || '')) return null;@@@@test-garage.js@@elk rapport wordt als waakrapport gelezen"
"public/pidlane-garage.js@@      if (!l) return;\n      var s = som[l]@@      var s = som[l]@@test-garage.js@@ritten zonder label tellen als een label \"null\""
"worker.js@@    const s = m === null ? null : kpJson(m, 16000);@@    const s = m === null ? null : JSON.stringify(m);@@test-klantplatform.js@@een versnellingsmodel zonder groottegrens"
"worker.js@@    const r = await c.db.prepare(\"UPDATE kp_rit SET label = ? WHERE id = ? AND klant_id = ?\")@@    const r = await c.db.prepare(\"UPDATE kp_rit SET label = ? WHERE id = ? AND klant_id = klant_id\")@@test-klantplatform.js@@een klant kan het label van andermans rit zetten"
"public/pidlane-archief.js@@  if(!weg) return false;@@  return false;@@bproef-terugknop.js@@terug doet niets op Mijn voertuigen zodra het ✕ weggescrold is"
# 28-09-2026, testrun 8.3: zo stond hij er, en het Run-venster bleef staan.
"public/pidlane-archief.js@@  if(_PL_SLUIT_TEKST.test(t) || _PL_SLUIT_WOORD.test(t)) return true;@@  if(_PL_SLUIT_TEKST.test(t)) return true;@@bproef-terugknop.js@@een knop \"Sluiten\" telt niet als sluitknop: terug laat het Run-venster staan"

# ── 27-09-2026, ronde 2: de voorstellen en de sluitende meetproeven. De
# gevaarlijkste is de eerste: een schakeladvies dat ooit TERUG adviseert, op de
# top van een klim. Daarna de meetproeven zelf: een oordeel dat een fout niet
# meer ziet is erger dan geen proef, want dan staat er "ok" onder een rit.
"public/pidlane-berekend.js@@  if (rpm<g.vanaf) return gear;@@  if (rpm<g.vanaf) return Math.max(1, gear-1);@@test-berekend.js@@het schakeladvies zegt terugschakelen bij laag toerental (op de top van een klim precies verkeerd)"
"public/pidlane-berekend.js@@  const heet=typeof m.temp==='number' && m.temp>=DPF.heet && !(typeof m.belasting==='number' && m.belasting>DPF.maxBelasting);@@  const heet=typeof m.temp==='number' && m.temp>=DPF.heet;@@test-berekend.js@@een hete uitlaat bij het trekken telt als roetfilterregeneratie"
"public/pidlane-berekend.js@@  if ((s.geweigerd||[]).length) fout.push(@@  if (false) fout.push(@@test-berekend.js@@de blok-5-proef ziet niet meer dat een CA-PID naar de adapter ging"
"public/pidlane-berekend.js@@      if (k===null || l===null || !(e>0) || l<0.5 || k<REND_MIN_KW) return null;@@      if (k===null || l===null || !(e>0) || l<=0 || k<REND_MIN_KW) return null;@@test-berekend.js@@rendement bij bijna nul debiet: delen door bijna nul"
"public/pidlane-gear.js@@      if (achteruit){\n        doel='R';@@      if (achteruit){\n        doel=undefined;@@test-gear.js@@een geleerde achteruit wordt nooit getoond: de klant ziet geen R"
"public/pidlane-gear.js@@    if (een && Math.abs(r-een)/een<=CFG.matchTol)@@    if (false)@@test-gear.js@@R met dezelfde verhouding als de 1e wordt geaccepteerd en maakt de 1e tot achteruit"
"public/pidlane-gear.js@@    return s>60 ? null : Math.max(0, Math.round(s*10)/10);@@    return s>60 ? null : Math.round(s*10)/10;@@test-gear.js@@koppelomvormer-slip wordt negatief bij uitrollen"
"public/pidlane-gear.js@@  if (pct<70) return { staat:'FOUT'@@  if (pct<0) return { staat:'FOUT'@@test-gear.js@@de blok-5-proef keurt een indicator goed die bij 60% van de metingen niet past"
"public/pidlane-pip.js@@    _open.maxGat = Math.max(_open.maxGat, nu - _open.laatste);\n    _open.laatste = nu; _open.n++;@@    _open.laatste = nu; _open.n++;@@test-pip.js@@een stilgevallen meetlus in beeld-in-beeld wordt niet gemeten (#319)"
"public/pidlane-pip.js@@    var slecht = lang.filter(function (p) { return p.maxGat > PIP_GAT_MS; });@@    var slecht = [];@@test-pip.js@@de #319-proef zegt ok bij een meetlus die acht seconden stillag"
"public/pidlane-pip.js@@        return tellen.length ? Math.round(Math.max.apply(null, tellen.map(function (p) { return p.maxGat; })) / 100) / 10 : null;@@        return tellen.length ? 0 : null;@@test-pip.js@@de meetopdracht van #319 hoort nooit een stil venster: pip-gat-s zegt altijd 0"
"public/pidlane-pip.js@@    var lang = perioden().filter(function (p) { return p.verbonden; });@@    var lang = perioden();@@test-pip.js@@een PiP-periode zonder verbinding haalt de voorwaarde van #319: 2 minuten klein op de oprit telt als meting"
"public/pidlane-rijmodus.js@@  function normStand(s) { return s === 'aan' ? 'aan' : 'uit'; }@@  function normStand(s) { return s === 'uit' ? 'uit' : 'aan'; }@@test-rijmodus.js@@de rijmodus staat standaard aan: wie hem nooit koos krijgt toch de hele app verborgen"
"public/pidlane-rijmodus.js@@    if (normStand(f.stand) !== 'aan') return { modus: 'normaal'@@    if (normStand(f.stand) !== 'aan' && !f.verbonden) return { modus: 'normaal'@@test-rijmodus.js@@verbinden zet de rijmodus vanzelf aan: weer een automaat in plaats van een keuze"
"public/pidlane-rijmodus.js@@    if (h < GRENS.h || w < GRENS.w) return 'compact';@@    if (h < GRENS.h && w < GRENS.w) return 'compact';@@test-rijmodus.js@@en- in plaats van of-: een portret-split van 412 breed krijgt de ruime indeling in een half scherm"
"public/pidlane-rijmodus.js@@    if (vorige === 'compact' && (h < GRENS.h + GRENS.marge@@    if (false && (h < GRENS.h + GRENS.marge@@test-rijmodus.js@@geen hysterese: slepen aan de deler laat de indeling heen en weer klapperen"
"public/pidlane-rijmodus.js@@    if (hard && (v < hard.min || v > hard.max)) return 'meetfout';@@    if (false) return 'meetfout';@@test-rijmodus.js@@een vastgelopen sensor (buiten de harde limiet) kleurt rood in plaats van grijs: de bestuurder schrikt van een meetfout"
"public/pidlane-rijmodus.js@@    if (typeof ouderdomMs === 'number' && ouderdomMs > OUD_MS) return 'oud';@@    if (false) return 'oud';@@test-rijmodus.js@@een waarde die niet meer ververst staat er als actueel"
"public/pidlane-rijmodus.js@@    return buiten >= ROOD_FRACTIE * (lo.max - lo.min) ? 'alarm' : 'letop';@@    return 'alarm';@@test-rijmodus.js@@elke LET_OP-overschrijding is meteen rood: oranje betekent niets meer"
"public/pidlane-rijmodus.js@@    if (_cache[k] === waarde) return false;@@    if (false) return false;@@test-rijmodus.js@@elke tik herschrijft alles, ook als er niets veranderde (de oude waakronde-bug)"
"public/pidlane-rijmodus.js@@        if (meldLuid && reden) {@@        if (reden) {@@test-rijmodus.js@@ook stille PLMon-events komen in de banner"
"public/pidlane-rijmodus.js@@    if (typeof aantal !== 'number' || isNaN(aantal)) return { tekst: '—', klasse: 'leeg' };@@    if (false) return { tekst: '—', klasse: 'leeg' };@@test-rijmodus.js@@niet uitgelezen leest als OK: de statustegel belooft een gezonde motor zonder dat er iets gelezen is"
"public/pidlane-rijmodus.js@@      var s = !d || !d.runs ? 'wacht' : (d.hits > 0 ? 'hit' : 'ok');@@      var s = !d ? 'wacht' : (d.hits > 0 ? 'hit' : 'ok');@@test-rijmodus.js@@een test die nooit aan bod kwam wordt een groene stip: n.v.t. leest als geslaagd"
"public/pidlane-rijmodus.js@@    if (f.caravan) return 'caravan';\n    if (f.rit) return 'rit';@@    if (f.rit) return 'rit';\n    if (f.caravan) return 'caravan';@@test-rijmodus.js@@met caravan én rit-monitor aan krijgt de caravanrijder de teststippen in plaats van zijn schakeladvies"
"public/pidlane-rijmodus.js@@        _carCtx = ctx || null;@@        _carCtx = null;@@test-rijmodus.js@@het caravanpaneel leest de coach niet mee: radertje en boog blijven leeg terwijl de coach rekent"
"public/pidlane.css@@body[data-modus=\"rij\"] > *:not(#rijModus):not(script):not(style) { display:none !important; }@@body[data-modus=\"rij\"] > .geen-element { display:none !important; }@@bproef-rijmodus.js@@de rijweergave komt bovenop de volle app in plaats van ervoor in de plaats: in een half scherm zie je allebei half"
"public/pidlane-caravan.js@@  if(ctx.rpm>upRpm&&ctx.load<45&&ctx.climb!=='klim') return { advies:'op', doel:null };@@  if(ctx.rpm>upRpm&&ctx.load<45) return { advies:'op', doel:null };@@test-rijmodus.js@@op een klim zegt het radertje opschakelen"
"public/pidlane-adapter.js@@        for (let j = i - 3; j <= i + 3; j++)@@        for (let j = i; j < i; j++)@@test-adapterpaneel.js@@de stap ligt een paar monsters te vroeg en noemt de verkeerde oorzaak (#302)"
"public/pidlane-adapter.js@@    if (!(g.factor >= 1.3)) return@@    if (!(g.factor >= 3)) return@@test-adapterpaneel.js@@de drift van 150 naar 270 ms heet deze rit niet opgetreden (#302)"
"public/pidlane-visueel.js@@  if(nu-_laatsteAlarm<ALARM_MS) return false;@@@@bproef-visueel.js@@de koelwaterwaarschuwing piept elke tik op een lange klim"
"public/pidlane-visueel.js@@  const viel=(S.traag||[]).filter(function(p){ return VRAAG_KETEN.indexOf(p)>=0; });@@  const viel=[];@@test-visueel.js@@de #294-proef ziet niet dat de vraag onder de vermogensnaald van de meter viel"
"public/pidlane-garage.js@@    Object.keys(tel).forEach(function (l) { if (tel[l] >= 2 &&@@    Object.keys(tel).forEach(function (l) { if (tel[l] >= 1 &&@@test-garage.js@@één toevallig gelijkende rit geeft al een labelvoorstel"
"public/pidlane-garage.js@@String(r.label || '').replace(/;/g, ',')].join(';'));@@String(r.label || '')].join(';'));@@test-garage.js@@een puntkomma in een ritlabel breekt de CSV-export"
"worker.js@@\"DELETE FROM kp_rapport WHERE klant_id = ? AND id IN (\"@@\"DELETE FROM kp_rapport WHERE (klant_id = ? OR 1) AND id IN (\"@@test-klantplatform.js@@meerdere rapporten wissen raakt ook die van een andere klant"
"worker.js@@    return { waarde: Math.round(n * 1000) / 1000 };@@    return { waarde: Math.round(n * 10) / 10 };@@test-klantplatform.js@@een literprijs van 1,959 wordt 2,0"

# ── 27-09-2026, ronde 3: leren uit opnames en ritten, uit = alleen niet tonen,
# het auto-icoon en de ingeklapte rijsituatie.
"public/pidlane-gear.js@@(vorige && x.t-vorige.t>2500)@@(false)@@test-gear.js@@een gat in de opname telt als doorlopend stabiel stuk"
"public/pidlane-gear.js@@    if (bron && m.bronnen[bron]) return@@    if (false) return@@test-gear.js@@dezelfde opname telt twee keer: het model gaat scheef naar die ene rit"
"public/pidlane-gear.js@@    m.ankers=oud.ankers||[]; m.achteruit=oud.achteruit;@@    m.ankers=[]; m.achteruit=oud.achteruit;@@test-gear.js@@opnieuw opbouwen uit ritten gooit de correcties van de klant weg"
"public/pidlane-gear.js@@      if (!verbonden()){ this._zet(null); this._buf=[]; return; }@@      if (this.uit || !verbonden()){ this._zet(null); this._buf=[]; return; }@@test-gear.js@@met de indicator uit leert hij niet meer, en is hij bij aanzetten weer leeg"
"public/pidlane-rijsituatie.js@@  const open = !inklap || window._sitBlokOpen===true;@@  const open = true;@@bproef-garage.js@@de rijsituatie staat weer altijd open in het Voertuigoverzicht"

# ── 27-09-2026, ronde 4: eigen PIDs per voertuig, Slim visueel zonder knoppen,
# het Voertuigoverzicht zonder tweede formulier, direct opslaan.
"public/pidlane-uitgebreid.js@@  const EIGEN_CODE = /^(21[0-9A-F]{2}|22[0-9A-F]{4})$/;@@  const EIGEN_CODE = /^[0-9A-F]{4,8}$/;@@test-mode21.js@@een eigen PID mag een schrijfcode (2E) of een routine (31) zijn"
"public/pidlane-uitgebreid.js@@return (b) => (b && typeof b[k] === 'number') ? b[k] : null; }@@return (b) => (b && b[k]) || 0; }@@test-mode21.js@@een kort antwoord rekent met 0 voor de ontbrekende byte: een geloofwaardig maar verzonnen getal"
# De nagebouwde vloot en de dekking (#670). De generator leest OBDb; een fout
# in de ISO-TP-lezing geeft stil te korte antwoorden, en de telling moet een
# spook-PID echt zien. De derde: VAG/PSA met een ander antwoordadres valt
# weer weg uit de fabriekscodes — de Golf zakt onder zijn vloer.
"plnepvloot.js@@    if ((pci >> 4) === 2) { data.push(...b.slice(1)); continue; }@@    if ((pci >> 4) === 2) continue;@@test-nepvloot.js@@de generator vergeet de vervolgframes van ISO-TP: een lang antwoord wordt stil afgekapt"
"public/bproef-dekking.js@@  const spook = [...na].filter((x) => m01.indexOf(x) < 0);@@  const spook = [];@@test-nepvloot.js@@de dekkingsproef ziet geen spook-PIDs meer (#616)"
"public/pidlane-uitgebreid.js@@    return /^[0-9A-F]{3}$/.test(rax) ? hdr + '>' + rax : null;@@    return null;@@bproef-dekking.js@@een ander antwoordadres (VAG 710 → 77A) valt weer weg uit de OBDb-kandidaten: de Golf zakt onder zijn vloer"
# VAG 29-bit 17FC00xx>17FE00xx (#670): zonder ATCP gaat de vraag op
# prioriteit 18 en hoort de ID.3 niets; zonder het adres of de steunsleutel
# vallen 173 codes weer weg; de nepauto mag geen 29-bit antwoord op een
# 11-bit bus geven, en moet ATCP echt toepassen.
"public/pidlane-uitgebreid.js@@    if (cp) await sendCmd('ATCP' + p[0].slice(0, 2), 1500);\n@@@@test-mode21.js@@VAG 29-bit zonder ATCP: de vraag gaat op prioriteit 18 en de ID.3 hoort niets"
"public/pidlane-uitgebreid.js@@    if (hdr === 'FC00') return obdbVag29(c.pri, c.tst, rax);\n@@@@test-mode21.js@@VAG FC00 valt weer weg uit de OBDb-kandidaten: de ID.3 terug naar 21 %"
"public/pidlane-uitgebreid.js@@          tx = a.split('>')[0];\n        }\n        // Volvo:@@          tx = a;\n        }\n        // Volvo:@@test-mode21.js@@de steunlijst sleutelt FC00 op tx>rx in plaats van het zendadres: geen enkele ID.3-code past dit jaar"
"public/nepauto.js@@ || (bit29nu() && fysiekVan(e) === st.cp + st.sh)) && (e.ea@@ || fysiekVan(e) === st.cp + st.sh) && (e.ea@@test-nepauto.js@@de nepauto beantwoordt een 29-bit vraag op een 11-bit bus"
# Volvo 29-bit en de HV-accu (#751): adres, protocolwissel heen en terug, steunlijst, oordeel.
"public/pidlane-uitgebreid.js@@    if (/^D0[0-9A-F]{2}$/.test(hdr)) return obdbVolvo(c.pri, hdr, c.tst, rax);\n@@@@test-hvaccu.js@@Volvo D016 valt weer weg uit de OBDb-kandidaten: geen SoH voor een XC40 Recharge"
"public/pidlane-uitgebreid.js@@    const wissel = p[0].length === 8 && (bus === '6'@@    const wissel = false && (bus === '6'@@test-hvaccu.js@@geen ATSP7: de Volvo-vraag gaat als 11-bit de bus op en de BECM hoort niets"
"public/pidlane-uitgebreid.js@@cp ? ['ATCP18'] : [], wissel ? ['ATSP' + bus] : [], [functioneel]);@@cp ? ['ATCP18'] : [], [functioneel]);@@test-hvaccu.js@@na de Volvo-vraag blijft de ELM op protocol 7 staan en zwijgt de 11-bit pollus"
"public/pidlane-uitgebreid.js@@(y, j) => j === lijst.length - 1 || (j >= lijst.indexOf(c) && /^ATSP/.test(y))@@(y, j) => j === lijst.length - 1@@test-hvaccu.js@@mislukt ATSP6 bij het terugzetten, dan haalt niemand het in"
"public/pidlane-uitgebreid.js@@ && !(kort && steun.codes[code + '@' + kort])@@@@test-hvaccu.js@@de korte Volvo-steunlijst (S60 2019) gooit elke Volvo-code weg"
"public/pidlane-uitgebreid.js@@    if (soh < HV_GARANTIE) uit.push@@    if (soh <= HV_GARANTIE) uit.push@@test-hvaccu.js@@SoH van precies 70 % heet al onder de garantiegrens"
"public/pidlane-uitgebreid.js@@starter|service battery)/.test(n)) return null;@@starter|service battery)/.test(n)) return 'soh';@@test-hvaccu.js@@een 12V-accu met een state of health telt als de HV-accu"
"public/nepauto.js@@      if (gekozen !== proto && !op29()) {@@      if (gekozen !== proto) {@@test-hvaccu.js@@de gemengde bus van de nep-Volvo zwijgt ook op protocol 7"
# Dienstenstand (20-11-2026, RDW 530): welke dienst stoort, één melding per omslag.
"worker.js@@.find((i) => i && Array.isArray(i.components) && i.components.some(@@.find((i) => i || Array.isArray(i.components) && i.components.some(@@test-dienst.js@@elk incident op de statuspagina telt als AI-storing, ook een inlogprobleem bij claude.ai"
"public/pidlane-dienst.js@@      if (mis >= DIENST_MIS_ROOD) s.server@@      if (mis >= 1) s.server@@test-dienst.js@@één gemiste check op 5G en de bovenbalk zegt al dat de server weg is"
"public/pidlane-dienst.js@@      if (!was[m.dienst] && !_gemeld[m.dienst]) {@@      if (true) {@@test-dienst.js@@elke check van vijf minuten herhaalt dezelfde storingsmelding"
"public/pidlane-dienst.js@@    if (online === false) return [{ dienst: 'net'@@    if (online === null) return [{ dienst: 'net'@@test-dienst.js@@zonder internet staan er drie storingen in plaats van één: geen internet"
"worker.js@@/^Claude API\\b/.test(c.name)@@c.name === \"Claude API\"@@test-dienst.js@@de hernoemde component \"Claude API (api.anthropic.com)\" wordt niet gevonden en een storing bij claude.ai heet weer een AI-verstoring (26-11-2026)"
"worker.js@@  if (heeftLijst && !api) return { status: \"onbekend\", detail: \"component Claude API niet gevonden op de statuspagina\" };\n@@@@test-dienst.js@@een lijst zonder API-component valt terug op de algemene indicator, die vooral over claude.ai gaat"
"worker.js@@  return { status: \"onbekend\", detail: \"statuspagina niet te lezen\" };@@  return { status: \"storing\", detail: \"statuspagina niet te lezen\" };@@test-dienst.js@@is de statuspagina van Anthropic zelf weg, dan meldt de app een AI-storing"
"worker.js@@  if (h.http === 429) return { status: \"traag\", detail: \"overbelast (429)\" };\n@@@@test-dienst.js@@het RDW dat even afremt (429) heet een storing"
"public/pidlane-plfetch.js@@ && window.PLDienst) PLDienst.zie('rdw', resp.status); }@@ && false) PLDienst.zie('rdw', resp.status); }@@test-dienst.js@@plFetch geeft een RDW-storing niet meer door: de bovenbalk blijft groen bij 530"
"public/nepauto.js@@{ st.cp = a.slice(2); return 'OK'; }@@{ return 'OK'; }@@test-nepauto.js@@de nepauto negeert ATCP: zonder prioriteit 17 antwoordt de ID.3 toch niet, of altijd"
"plnepvloot.js@@  return ta && c ? { tx: (c + 'FC00' + ta).toUpperCase(), rx: (c + a.rx).toUpperCase() } : null;@@  return ta && c ? { tx: ('18FC00' + ta).toUpperCase(), rx: (c + a.rx).toUpperCase() } : null;@@test-nepvloot.js@@de generator negeert c=: de ID.3 krijgt prioriteit 18 en de proef meet een auto die niet bestaat"
# BMW/MINI extended addressing 6F1:xx>6yy (#670): zonder ATCEA hoort geen
# ECU de vraag; zonder het adresbyte in de flow control breekt een lang
# antwoord af; een Toyota met eigen antwoordbyte mag niet als BMW door.
"public/pidlane-uitgebreid.js@@    if (ea) await sendCmd('ATCEA' + ea, 1500);\n@@@@test-mode21.js@@BMW zonder ATCEA: de kop 6F1 zonder adresbyte, geen enkele ECU antwoordt"
"public/pidlane-uitgebreid.js@@'ATFCSD' + ea + '300000'@@'ATFCSD300000'@@test-mode21.js@@BMW-flow control zonder het adresbyte: elk antwoord langer dan zes bytes breekt af"
"public/pidlane-uitgebreid.js@@    return (ea ? ['ATCEA'] : []).concat(@@    return [].concat(@@test-mode21.js@@ATCEA blijft na een BMW-code aan: elke volgende vraag draagt een verkeerd eerste byte"
"public/pidlane-uitgebreid.js@@tst = String(tst || (hdr === '6F1' ? 'F1' : '')).toUpperCase();@@tst = String(tst || 'F1').toUpperCase();@@test-mode21.js@@een Toyota zonder tst gaat als BMW door: F1 als antwoordbyte, terwijl hij 2A draagt"
"public/pidlane-uitgebreid.js@@ && tst === 'F1' ? hdr + ':' + eax + '>' + rax : null;@@ ? hdr + ':' + eax + '>' + rax : null;@@test-mode21.js@@een Toyota met eigen antwoordbyte (ATCER) gaat als BMW door en hoort zijn antwoord nooit"
"public/nepauto.js@@ && (e.ea || null) === st.cea) : opBus;@@) : opBus;@@test-nepauto.js@@de nepauto laat elke BMW-ECU op 6F1 antwoorden, met of zonder ATCEA"
"plnepvloot.js@@    if (rx && h.startsWith(rx)) h = h.slice(rx.length + (ext ? 2 : 0));@@    if (rx && h.startsWith(rx)) h = h.slice(rx.length);@@test-nepvloot.js@@de generator houdt het F1-byte van BMW in de data: elke nagebouwde waarde schuift een byte"
# Besluit d (#670): getallen zonder eenheid zijn data, ruw en onbekend niet.
"public/pidlane-uitgebreid.js@@        const getal = fmt.unit === 'scalar' && !OBDB_RUW.test(String(g.name || ''));@@        const getal = false;@@test-mode21.js@@getallen zonder eenheid (misfire- en kloptellers) vallen weer weg uit de OBDb-kandidaten"
"public/pidlane-uitgebreid.js@@        const getal = fmt.unit === 'scalar' && !OBDB_RUW.test(String(g.name || ''));@@        const getal = fmt.unit === 'scalar';@@test-mode21.js@@een ruwe waarde (raw count) komt als sensor in de lijst, zonder omrekening"
"public/pidlane-uitgebreid.js@@(b.w - a.w) || (b.e - a.e) || (a.i - b.i)@@(b.w - a.w) || (a.i - b.i)@@test-mode21.js@@een kaal getal wint van een signaal mét eenheid in hetzelfde commando"
"public/pidlane-pidzoek.js@@    if (!u && c && Number.isFinite(c.min) && Number.isFinite(c.max) && (w < c.min || w > c.max)) return@@    if (false) return@@test-pidzoek.js@@een getal zonder eenheid wordt niet meer op het OBDb-bereik gekeurd: elke verkeerde formule gaat door"
"plnepvloot.js@@  return sigs.some((g) => !RUW.test(g.name) && (g.map || (g.unit && g.unit !== 'unknown')));@@  return true;@@test-nepvloot.js@@een onbekende eenheid of ruwe waarde telt weer in de noemer van de dekking"
# Het OBDb-bereik ook met eenheid (06-11-2026): daarboven kapt OBDb af, dus de schaal klopt niet.
"public/pidlane-pidzoek.js@@      if (Number.isFinite(c.obdbMax) && w > c.obdbMax + marge(c.obdbMax)) return@@      if (false) return@@test-pidzoek.js@@een sensorspanning van 321 V (Mazda 22038E) komt weer door de keuring en de wizard vinkt hem aan"
"public/pidlane-pidzoek.js@@    if (c && u && u === String(c.eenheid || '').trim()) {@@    if (c && u) {@@test-pidzoek.js@@na een drukomrekening (kPa naar bar) keurt de app op het kPa-bereik: een gezonde druk wordt vreemd"
"public/pidlane-uitgebreid.js@@ && Number(fmt.max) > 1) k.obdbMax = Number(fmt.max);@@) k.obdbMax = Number(fmt.max);@@test-mode21.js@@max 1, de plaatshouder van OBDb, keurt een kilometerstand van 114 633 km af (Golf 2218B6)"
"public/pidlane-uitgebreid.js@@        if (!getal && !standen && !OBDB_OM[fmt.unit]) {@@        if (!getal && !standen) {@@test-mode21.js@@na een omrekening (°F, mijl, mV) keurt de app op het bereik in de oude eenheid"
# Besluit d deel 2: standen (aan/uit, ja/nee, keuzelijst) via een bitveld [b:n].
"public/pidlane-uitgebreid.js@@            v = v * 2 + ((x >> (7 - (k & 7))) & 1);@@            v = v * 2 + ((x >> (k & 7)) & 1);@@test-mode21.js@@het bitveld telt de bits van onderen in plaats van zoals OBDb bix: elke stand leest een buurbit"
"public/pidlane-uitgebreid.js@@        const standen = obdbStanden(fmt);@@        const standen = null;@@test-mode21.js@@standen (aan/uit, keuzelijst) vallen weer weg uit de OBDb-kandidaten"
"public/pidlane-uitgebreid.js@@      if (f.blsb || f.sign || bix + len > 2048) return null;@@      if (bix + len > 2048) return null;@@test-mode21.js@@een bitveld met omgekeerde bytevolgorde of teken krijgt een formule die beide negeert"
"public/pidlane-pidzoek.js@@    if (!u && c && c.standen && typeof c.standen === 'object' && !Object@@    if (false && !Object@@test-pidzoek.js@@een stand wordt niet op zijn lijst gekeurd: een verkeerd bitveld met een waarde tussen twee standen telt als werkend"
"worker.js@@ || !kpBitveldenGoed(f)) return@@) return@@test-klantplatform.js@@de Worker keurt elk bitveld goed, ook [0:33] of een losse dubbele punt die de app niet kan lezen"
"worker.js@@    o.standen = st;\n@@@@test-klantplatform.js@@de Worker gooit de standen van een eigen PID weg: na opslaan toont de meter weer een kaal getal"
"public/pidlane-pids.js@@  if(st!==null) return st;\n@@@@bproef-garage.js@@de meter toont een stand weer als kaal getal: 2 in plaats van Second gear"
"public/pidlane-garage.js@@    if (b.standen && typeof b.standen === 'object') x.standen = b.standen;\n@@@@bproef-garage.js@@een stand uit de bibliotheek of Grondig verliest zijn lijst bij het opnemen"
"worker.js@@e.standen ? JSON.stringify(e.standen) : null).run();@@null).run();@@test-klantplatform.js@@de bibliotheek bewaart de standen van een OBDb-code niet: elke volgende klant krijgt een kaal getal"
"worker.js@@        if (st) rest.standen = st;\n@@@@test-klantplatform.js@@de bibliotheek geeft de bewaarde standen niet terug"
# De steunlijst van het bouwjaar (#670): zonder filter of mét de kap van 60
# is het weer de gok die op de vloot 1515 weigeringen gaf; de Worker die
# alleen het gevraagde jaar probeert vindt bij een gat in OBDb niets.
"public/pidlane-uitgebreid.js@@      if (steun && !steun.codes[code + '@' + hdr.split('>')[0]] && @@      if (false && @@test-mode21.js@@de steunlijst filtert niet meer: weer codes die dit bouwjaar niet heeft"
"public/pidlane-uitgebreid.js@@    const kap = steun ? uit.length : 60;@@    const kap = 60;@@test-mode21.js@@ook met een steunlijst weer de kap van 60: een Tiguan houdt een vijfde van zijn codes over"
# De preset als aanname (#616): een geldige waarde moet blijven, en zonder
# geheugen van wat aangenomen was haalt de steunlijst niets weg.
"public/pidlane-rijsituatie.js@@_pidHealth[p] === 'ok') return;@@_pidHealth[p] === 'ok') {}@@test-presetsteun.js@@een sensor die een geldige waarde gaf gaat weg omdat OBDb hem niet kent"
"public/pidlane-rijsituatie.js@@    if(u.status==='nee') _steunNeeBlok(base);\n@@@@bproef-dekking.js@@een steunblok dat NO DATA zegt houdt de preset niet meer tegen: de Leaf heeft na Snel weer elf spook-PIDs (#616)"
"public/pidlane-rijsituatie.js@@      else if(r && /NO DATA/i.test(r) && hex.indexOf(kop)<0 && !/ERROR|STOPPED|UNABLE/i.test(r)) _steunNee.add(pid);\n@@@@test-presetsteun.js@@een PID die bij het meten NO DATA gaf telt niet meer als gemeten: de preset zet hem toch neer (#616)"
"public/pidlane-rijsituatie.js@@else if(r && /NO DATA/i.test(r) && hex.indexOf(kop)<0 && !/ERROR|STOPPED|UNABLE/i.test(r)) _steunNee.add(pid);@@else if(hex.indexOf(kop)<0) _steunNee.add(pid);@@test-presetsteun.js@@een leeg antwoord of STOPPED telt als NO DATA: één storing kost de preset een echte sensor"
"public/pidlane-rijsituatie.js@@  return s !== false && !_steunNee.has(String(pid||'').toUpperCase());@@  return s !== false;@@test-presetsteun.js@@magToevoegen() kijkt niet naar wat deze sessie NO DATA gaf (#616)"
"public/pidlane-rijsituatie.js@@  if(s === true) return true;\n  return s !== false@@  return s !== false@@test-presetsteun.js@@een NO DATA wint van een steunbit: de ECU zegt zelf dat hij de PID heeft"
"public/pidlane-rijsituatie.js@@ecuSteunt(p) === true)) _presetAanname.add(p);@@ecuSteunt(p) === true)) {}@@test-presetsteun.js@@de preset onthoudt zijn aannames niet: de spook-PIDs van de Leaf blijven staan"
# Getallen met teken (#670): S8( )…S32( ) in de formuletaal. Fout gelezen is
# een stroom van −2 A als 65,5 A — geloofwaardig genoeg om niet op te vallen.
"public/pidlane-uitgebreid.js@@return w >= n / 2 ? w - n : w; };@@return w; };@@test-mode21.js@@S16( ) laat het teken weg: FF38 wordt 65336 in plaats van −200"
"public/pidlane-uitgebreid.js@@    if (f.sign) x = 'S' + len + '(' + x + ')';@@    if (false) x = 'S' + len + '(' + x + ')';@@test-mode21.js@@een OBDb-code met teken krijgt weer een formule zonder teken: negatief leest als heel groot"
"public/pidlane-uitgebreid.js@@    millivolts: ['V', '(', ')/1000'], milliamps@@    millivolts: ['V', '(', ')'], milliamps@@test-mode21.js@@millivolt niet omgerekend: 12 V leest als 12000 V"
"worker.js@@ || /S(?!(8|16|24|32)\\()/.test(f) || !kpBitveldenGoed(f)) return@@ || !kpBitveldenGoed(f)) return@@test-klantplatform.js@@de Worker keurt elke S in een formule goed, ook S12( ) die de app niet kan lezen"
"worker.js@@    for (const j of [jaar, jaar - 1, jaar + 1, jaar - 2, jaar + 2]) {@@    for (const j of [jaar]) {@@test-klantplatform.js@@obdb_steun probeert alleen het gevraagde jaar: een model met een gat in OBDb krijgt geen steunlijst"
"public/nepauto.js@@        (st.sh && /^[0-9A-F]{3}$/.test(st.sh) && m.adres === (parseInt(st.sh, 16) + 8).toString(16).toUpperCase()));@@        false);@@test-nepvloot.js@@de nepauto laat het antwoord op kop + 8 weer vallen: de bandenspanning van de CX-5 lijkt onbereikbaar"
"public/pidlane-uitgebreid.js@@      if (window.ALL_PID_DEFS && ALL_PID_DEFS[r.code] && !ALL_PID_DEFS[r.code].eigen) return;@@      void 0;@@test-mode21.js@@een eigen PID overschrijft een definitie die de app al kent"
"public/pidlane-uitgebreid.js@@    (Array.isArray(lijst) ? lijst : []).forEach(e => {@@    (Array.isArray(lijst) ? lijst : []).slice(0, EIGEN_VEEL).forEach(e => {@@test-mode21.js@@de app kapt eigen sensoren stil af bij 20 terwijl de klant er meer koos (31-10-2026)"
"worker.js@@  eigen_pids: { soort: \"eigenpids\", max: 500 },@@  eigen_pids: { soort: \"eigenpids\", max: 20 },@@test-klantplatform.js@@de server weigert weer meer dan 20 eigen sensoren (31-10-2026)"
"worker.js@@.test(code)) return { fout: \"alleen leescodes@@.test(code) && false) return { fout: \"alleen leescodes@@test-klantplatform.js@@de server bewaart een schrijfcode als eigen PID en stuurt hem naar elk toestel"
"public/pidlane-voorkeur.js@@      return (supportedPIDs.has(pid) || inLijst(pid)) &&@@      return (supportedPIDs.has(pid)) &&@@test-voorkeur.js@@de vaste selectie laat eigen en berekende PIDs van het voertuig stil vallen"
"public/pidlane-plload.js@@  try{ if(window.PLEigen && PLEigen.is(pid)) return PLEigen.interval(pid); }@@  try{ if(false) return PLEigen.interval(pid); }@@bproef-garage.js@@een eigen PID valt op het trage tempo van mode 22 (10 s)"
"public/pidlane-garage.js@@return x ? ' value=\"' + esc(x) + '\"' : '';@@return '';@@bproef-garage.js@@na een foutmelding is wat de klant in het formulier typte weg"
"public/pidlane-voertuigdata.js@@    const w=a||{};@@    const w={};@@bproef-garage.js@@het Voertuigoverzicht toont de gegevens uit Mijn voertuigen niet"
"public/pidlane-visueel.js@@function trekAan(){ return caravanLoopt() || trekSituatie(); }@@function trekAan(){ return caravanLoopt(); }@@test-visueel.js@@rijsituatie caravan of beladen zet de trekstrook niet meer aan"
"public/pidlane-visueel.js@@      if(heeft.has(p) && !verborgen.has(p)){@@      if(heeft.has(p)){@@test-visueel.js@@Slim visueel zet een sensor terug die de klant verborgen heeft"
"public/pidlane-visueel.js@@  return g===0 ? 'N' : g===-1 ? 'R' : String(g);@@  return g===0 ? 'N' : String(g);@@test-visueel.js@@achteruit staat als -1 in het midden van de meter"
"public/pidlane-visueel.js@@  if(t.length<=m) return t;@@  return t;@@test-visueel.js@@een te breed getal op een plek loopt buiten zijn vak en over de boog ernaast"
"public/pidlane-uitgebreid.js@@      if (typeof t === 'number' && nu - t < grens) ok.push(@@      if (typeof t === 'number') ok.push(@@test-mode21.js@@blok 5 noemt een eigen PID die een minuut niets meer zei nog steeds goed"
"public/pidlane-uitgebreid.js@@    finally { await adresTerug(terug, code); }@@    finally { }@@test-mode21.js@@na een vraag met ECU-adres blijft de adapter op 7E1 staan: de motor antwoordt niet meer"
"public/pidlane-uitgebreid.js@@    const functioneel = sh(p[0].length === 8 && !wissel ? '18DB33F1' : '7DF');@@    const functioneel = sh('7DF');@@test-mode21.js@@een 29-bit auto krijgt na een eigen PID het 11-bit functionele adres terug"
"public/pidlane-uitgebreid.js@@    if (_terug) { const t = _terug; _terug = null; for (const c of t) await sendCmd(c, 1500); }@@    _terug = null;@@test-mode21.js@@mislukt het terugzetten één keer, dan blijft de adapter op het fysieke adres staan"
"public/pidlane-plload.js@@  if(window.PLEigen && PLEigen.is(pid)) return PLEigen.vraag(pid);@@  if(false) return PLEigen.vraag(pid);@@bproef-garage.js@@de pollus negeert het ECU-adres van een eigen PID"
"worker.js@@var KP_EIGEN_ECU = /^(7[0-9A-F]{2}|18DA[0-9A-F]{2}F1|[67][0-9A-F]{2}>[0-9A-F]{3}|[0-9A-F]{2}FC00[0-9A-F]{2}>[0-9A-F]{2}FE00[0-9A-F]{2}|[67][0-9A-F]{2}:[0-9A-F]{2}>[67][0-9A-F]{2})$/;@@var KP_EIGEN_ECU = /^[0-9A-Z;>]{3,20}$/;@@test-klantplatform.js@@de server bewaart een AT-commando als ECU-adres en stuurt het naar elk toestel"
"worker.js@@\"kp_voorkeur\", \"kp_pid_stem\", \"kp_meekijk\", \"kp_expert\", \"kp_akkoord\"];@@\"kp_voorkeur\", \"kp_meekijk\", \"kp_expert\", \"kp_akkoord\"];@@test-klantplatform.js@@alles wissen laat de stemmen in de PID-bibliotheek staan"
"worker.js@@    const e = (kpLees(v.eigen_pids) || []).find((x) => x.code === code && (x.ecu || \"\") === ecu);@@    const e = (kpLees(v.eigen_pids) || []).find((x) => true);@@test-klantplatform.js@@delen zet een code in de bibliotheek die niet bij het voertuig staat"
"public/pidlane-garage.js@@(/weigert|Geen antwoord/.test(r.fout || '') ? 'werkt_niet' : null)@@'werkt_niet'@@bproef-garage.js@@\"niet verbonden\" telt in de bibliotheek als \"werkt niet\""
"public/pidlane-garage.js@@      (S.ok[e.code] ? '<button class=\"gr-k klein\" onclick=\"PLGarage._sensDeel(@@      (true ? '<button class=\"gr-k klein\" onclick=\"PLGarage._sensDeel(@@bproef-garage.js@@een nooit geteste code kan gedeeld worden als bewezen"
"public/pidlane-garage.js@@      else nieuw.push(b);@@      nieuw.push(b);@@test-garage.js@@een toegevoegde code staat weer twee keer in Sensoren: eigen én bibliotheek"
"public/pidlane-garage.js@@berAan = ber.filter(function (p) { return S.sel.indexOf(p) >= 0; });@@berAan = ber;@@bproef-garage.js@@alle berekende sensoren staan weer uitgeklapt, ook wat uit staat"
"public/pidlane-stijl.css@@#plGarOv .gr-naam { margin-bottom:3px; font-size:18px; font-weight:700; line-height:1.2; white-space:normal; }@@#plGarOv .gr-naam { margin-bottom:3px; font-size:18px; font-weight:700; line-height:1.2; white-space:nowrap; overflow:hidden; }@@bproef-garage.js@@de voertuignaam in Mijn voertuigen breekt niet af en duwt ACTIEF over de rand"
"public/pidlane-stijl.css@@, #plGarOv .gr-chk { display:flex;@@, #plGarOv .gr-chk-weg { display:flex;@@bproef-garage.js@@in het RR-formulier staat het vinkje weer los boven de sensornaam"
"public/pidlane-stijl.css@@#plGarOv .gr-bh { display:flex; flex-wrap:wrap;@@#plGarOv .gr-bh { display:flex;@@bproef-garage.js@@met 125% tekst loopt de kop van een blok in Mijn voertuigen uit beeld"
"public/pidlane-stijl.css@@#plGarOv .rood { --g-k:var(--g-fout);@@#plGarOv .rood { --g-k:var(--g-goed);@@bproef-garage.js@@een auto met verlopen APK krijgt een groene ring"
"public/pidlane-stijl.css@@#plGarOv .gr-2 > select, #plGarOv .gr-twee@@#plGarOv .gr-2-weg > select, #plGarOv .gr-twee@@bproef-garage.js@@de eenheidkeuze in het RR-formulier is weer een lichte systeemlijst"
"public/pidlane-garage.js@@rol = bandVan(b), wiel = rol ? null : wielVan(b);@@rol = null, wiel = rol ? null : wielVan(b);@@test-garage.js@@de banden staan weer los tussen de andere sensoren, met de ATF ertussen"
"public/pidlane-garage.js@@        if (!inSet(k, e)) return;\n        var i = S.sel.indexOf(e.code);@@        var i = S.sel.indexOf(e.code);@@bproef-garage.js@@het bandenvinkje haalt ook de andere eigen sensoren uit de meting"
"public/pidlane-uitgebreid.js@@    const tempo = band ? 'opverzoek' : (EIGEN_TEMPO[e.tempo] ? e.tempo : 'normaal');@@    const tempo = EIGEN_TEMPO[e.tempo] ? e.tempo : 'normaal';@@test-mode21.js@@acht bandensensoren worden elke 2 s via een ander ECU-adres gevraagd"
# ── banden op verzoek, buiten de pollus (#396, 06-10-2026) ──
"public/pidlane-uitgebreid.js@@    const tempo = band ? 'opverzoek' : (EIGEN_TEMPO[e.tempo] ? e.tempo : 'normaal');@@    const tempo = band ? 'minuut' : (EIGEN_TEMPO[e.tempo] ? e.tempo : 'normaal');@@test-banden.js@@de banden gaan weer elke minuut als acht losse PIDs de pollus in — #396"
"public/pidlane-uitgebreid.js@@    const tempo = band ? 'opverzoek' : (EIGEN_TEMPO[e.tempo] ? e.tempo : 'normaal');@@    const tempo = EIGEN_TEMPO[e.tempo] ? e.tempo : (band ? 'opverzoek' : 'normaal');@@test-banden.js@@een band met een gekozen tempo staat weer los in de keuzelijst, naast de bundel in het bandenvenster"
"public/pidlane-plload.js@@    try{ if(window.PLEigen && window.PLEigen.opVerzoek && window.PLEigen.opVerzoek(pid)) continue; }@@    try{ if(false) continue; }@@test-banden.js@@een band op verzoek die nog in activePIDs staat gaat toch de pollus in — #396"
"public/pidlane-rijsituatie.js@@if(d.tempo!=='opverzoek' && !discoveredPIDDefs.some(@@if(!discoveredPIDDefs.some(@@test-banden.js@@de acht banden staan weer als losse tegels met een trend in de keuzelijst — #396"
"public/pidlane-banden.js@@    if (_gen === (window._btGen || 0)) return Promise.resolve({ ok: true, al: true });@@    if (false) return Promise.resolve({ ok: true, al: true });@@test-banden.js@@elke keer dat Slim visueel opbouwt worden de acht banden opnieuw gevraagd — #396"
"public/pidlane-banden.js@@    if (_bezig) return _bezig;\n    const pids = vraagPids@@    const pids = vraagPids@@test-banden.js@@twee keer tikken op ↻ vraagt de banden twee keer achter elkaar — #396"
"public/pidlane-banden.js@@  const OUD_MS = 30 * 60000;@@  const OUD_MS = 180000;@@test-banden.js@@op verzoek gevraagd en na drie minuten al dof: het lampje is grijs zolang je rijdt — #396"
# ── de regel die werkelijk wint (opruim-PR, 06-10-2026) ──
"public/pidlane.css@@#fabLane { bottom:calc(14px + var(--pl-sab) + var(--pl-nav-h)); }@@#fabLane { bottom:calc(14px + var(--pl-sab)); }@@test-schermranden.js@@de zwevende chips vallen achter de navigatiebalk: de regel die wint vergeet --pl-nav-h"
# ── geen PID twee keer in één tabel (06-10-2026) ──
"public/pidlane-data.js@@  '017D':{name:'NOx NTE status',@@  '017C':{name:'DPF temperatuur inlaat B1', unit:'°C', cat:'Emissie', min:-40,max:6513,parse:b=>null},\n  '017D':{name:'NOx NTE status',@@test-dubbelesleutels.js@@017C komt er een tweede keer in ALL_PID_DEFS bij en overschrijft de eerste stil"
# ── reparaties na de brede controle van 06-10-2026 ──
"public/pidlane-auth.js@@  try{ if(typeof liveLogStop==='function') Promise.resolve(liveLogStop())@@  try{ if(false) Promise.resolve(liveLogStop())@@test-afmelden.js@@het live-log van de beheerder schrijft door in de sessie van wie daarna inlogt"
"public/pidlane-auth.js@@  if(typeof connected==='undefined') return 'onbekend';@@  if(typeof isConnected==='undefined') return 'onbekend';@@test-meldregels.js@@de bugmelding zegt weer altijd \"Verbinding: onbekend\""
"public/pidlane-auth.js@@  return (typeof demoMode!=='undefined' && demoMode) ? 'demo' : 'verbonden';@@  return 'verbonden';@@test-meldregels.js@@een bugmelding uit de demo zegt dat er een echte auto verbonden was"
"public/pidlane-fuel.js@@  const d=(typeof _pidDead!=='undefined' && _pidDead) ? _pidDead : null;@@  const d=window._deadPIDs || null;@@test-meldregels.js@@het rapport meldt nooit meer dat PIDs herhaald geen data gaven"
"public/pidlane-banden.js@@  function oudNu() { return _aan ? OUD_AUTO_MS : OUD_MS; }@@  function oudNu() { return OUD_MS; }@@test-banden.js@@met de ronde van vijf minuten blijft een band een half uur groen op een meting die niemand ververst"
"public/pidlane-banden.js@@stand(ind, v, t, Date.now(), oudNu())@@stand(ind, v, t, Date.now())@@test-banden.js@@het lampje en het venster negeren de kortere grens van de ronde van vijf minuten"
# ── banden: één regel in de sensorlijst, elke vijf minuten (#396, 06-10-2026) ──
"public/pidlane-banden.js@@    return !!(aan && klaar && heeft && nu - (laatst || 0) >= AUTO_MS);@@    return !!(aan && klaar && heeft);@@test-banden.js@@de bandenronde draait elke tik van 30 s in plaats van elke vijf minuten — #396"
"public/pidlane-banden.js@@!(typeof demoMode !== 'undefined' && demoMode) && !!window._plVerbindingKlaar; }@@!(typeof demoMode !== 'undefined' && demoMode); }@@test-banden.js@@de bandenronde vraagt de bus midden in het verbinden, tijdens de koude poort — #396"
"public/pidlane-banden.js@@    if (_aan) _laatstGevraagd = 0;@@@@test-banden.js@@het vinkje aanzetten vraagt de banden pas vijf minuten later — #396"
"public/pidlane-banden.js@@    if (f && 'banden bandenspanning bandtemperatuur tpms'.indexOf(f) < 0 && !pids@@    if (f && false && !pids@@test-banden.js@@zoeken op \"olie\" toont de bandenregel toch — #396"
"public/pidlane-rijsituatie.js@@PLBanden.lijstRegel) ? PLBanden.lijstRegel(f) : null;@@PLBanden.lijstRegel) ? null : null;@@bproef-banden.js@@de acht banden verdwijnen uit de sensorlijst zonder dat er een regel voor terugkomt — #396"
"public/pidlane-rijsituatie.js@@    'LSJ':'MG','LGX':'BYD',@@    'LGX':'BYD',@@test-vinmerk.js@@een MG uit China heet weer Onbekend merk"
"public/pidlane-uitgebreid.js@@    const aan = defs.filter(d => d.tempo === 'opverzoek' || actief.indexOf(d.pid) >= 0);@@    const aan = defs.filter(d => actief.indexOf(d.pid) >= 0);@@test-banden.js@@blok 5 zegt bij banden op verzoek dat er geen enkele eigen sensor aanstaat — #396"
"public/pidlane-uitgebreid.js@@    if (!DRUK_KPA[van] || !DRUK_KPA[doel] || van === doel) return null;@@    return null;@@test-mode21.js@@de bandenspanning blijft in psi, wat de klant ook kiest"
"public/pidlane-uitgebreid.js@@    if (voor === achter || links === rechts) return null;\n    return { pos:@@    if (false) return null;\n    return { pos:@@test-mode21.js@@een naam zonder duidelijke plek wordt toch een band (en staat dan op de verkeerde)"
"public/pidlane-uitgebreid.js@@.eenheid || '').toLowerCase()]) delete pidVals[c]; });@@.eenheid || '').toLowerCase()]) void 0; });@@test-mode21.js@@na een andere drukeenheid staat de oude waarde er een minuut lang met de nieuwe eenheid"
"public/pidlane-banden.js@@        if (a <= -GEVAAR) w[p].ernst = 'danger'; else if (a <= -WARN) w[p].ernst = 'warn';@@        if (a <= -GEVAAR) w[p].ernst = 'danger';@@test-banden.js@@een band die 10–20% zachter is dan de rest geeft geen melding"
"public/pidlane-banden.js@@oud: !(typeof t === 'number' && nu - t < grens) };@@oud: false };@@test-banden.js@@een bandenspanning van een kwartier geleden telt mee in het oordeel"
"public/pidlane-banden.js@@    if (vers.length >= 3) {@@    if (vers.length >= 1) {@@test-banden.js@@met twee banden gemeten oordeelt het venster al over alle vier"
"public/pidlane-visueel.js@@  e.style.display=l.toon ? '' : 'none';@@  e.style.display='';@@bproef-banden.js@@een auto zonder bandensensoren krijgt een leeg bandenlampje"
"worker.js@@var KP_EIGEN_TEMPO = [\"snel\", \"normaal\", \"traag\", \"minuut\"];@@var KP_EIGEN_TEMPO = [\"snel\", \"normaal\", \"traag\"];@@test-klantplatform.js@@de server gooit het tempo \"elke minuut\" weg"
"worker.js@@  if (e.tempo && KP_EIGEN_TEMPO.indexOf(e.tempo) >= 0) o.tempo = e.tempo;@@  if (e.tempo && KP_EIGEN_TEMPO.indexOf(e.tempo) >= 0 && e.tempo !== \"normaal\") o.tempo = e.tempo;@@test-klantplatform.js@@een gekozen \"elke 2 s\" voor een band wordt weer elke minuut"
"public/pidlane-uitgebreid.js@@: Math.max(30000, 2.5 * (EIGEN_TEMPO[d.tempo] || EIGEN_TEMPO.normaal));@@: 30000;@@test-mode21.js@@blok 5 noemt een eigen PID met tempo elke minuut na 50 s stil"
"public/pidlane-banden.js@@    if (st.ernst === 'ok') return { staat: 'ok', detail: d + ' — ' + st.uitleg };@@    if (st.ernst !== 'geen') return { staat: 'ok', detail: d + ' — ' + st.uitleg };@@test-banden.js@@blok 5 meldt een zachte band als ok"
"public/pidlane-uitgebreid.js@@    if (u === '%') return { min: 0, max: 100 };\n@@@@test-banden.js@@een eigen rempedaal in % zonder bereik kan weer niet op een boog (#472)"
"public/pidlane-pidgate.js@@    if(!supportedPIDs.has(pid) && !inLijst.has(pid)) return;@@    if(!supportedPIDs.has(pid)) return;@@test-sessiedoorloop.js@@hervatten laat eigen en berekende sensoren weer vallen"
"public/pidlane-garage.js@@PLVoorkeur.selectieToepassen(sel, v.naam || v.merk, { erbij: !basis.length })@@PLVoorkeur.selectieToepassen(sel, v.naam || v.merk, { erbij: false })@@bproef-garage.js@@de eigen sensoren van het voertuig vervangen de standaardset: geen toerental meer"
"public/pidlane-voorkeur.js@@    if (!erbij) {@@    if (true) {@@bproef-garage.js@@\"erbij\" wist toch de hele selectie"
"public/pidlane-voorkeur.js@@    var klant = isKlant();\n    var ov@@    var klant = isKlant();\n    if (!klant) return;\n    var ov@@bproef-voorkeur.js@@Mijn voorkeuren opent weer niet voor een beheerder: Garagemodus en de andere schakelaars zijn voor hem onbereikbaar"
"public/pidlane-voorkeur.js@@ plek.appendChild(t); t.hidden = false; }@@ plek.appendChild(t); }@@bproef-voorkeur.js@@het blok Op dit toestel verhuist naar het venster maar blijft verborgen"
"public/pidlane-garage.js@@    if (mist.length) return { staat: 'FOUT'@@    if (false) return { staat: 'FOUT'@@test-garage.js@@blok 5 ziet niet dat de vaste sensoren na het verbinden ontbreken"
"public/pidlane-uitgebreid.js@@    if (!/^(21|22[0-9A-F]{2})$/.test(prefix)) return@@    if (false) return@@test-mode21.js@@de buurscan scant ook een blok met schrijfcodes (2E)"
"public/pidlane-uitgebreid.js@@            if (ecu) await adresTerug(terug, 'buurscan ' + prefix);@@            if (false) await adresTerug(terug, 'buurscan ' + prefix);@@test-mode21.js@@na de buurscan blijft de adapter op ECU-adres 720 staan"
"public/pidlane-uitgebreid.js@@    if (!rax || parseInt(rax, 16) === parseInt(hdr, 16) + 8) return@@    if (true) return@@test-mode21.js@@een OBDb-code met een ander antwoordadres (70E>778) wordt weer als 70E gevraagd, en de app luistert op het verkeerde (#526)"
"public/pidlane-uitgebreid.js@@    if (c.eax) return obdbExt(hdr, c.eax, rax, c.tst);@@    if (c.eax) return null;@@test-mode21.js@@BMW/MINI met extended addressing vallen weer weg uit de OBDb-kandidaten: de Mini terug naar 44 % (#670)"
# (05-11-2026) Hier stond "een signed OBDb-waarde krijgt een formule zonder teken": sinds #670
# krijgt zo'n waarde S16( ). Dezelfde fout bouwt nu de mutatie met `if (false) x = 'S'` na.
"public/pidlane-uitgebreid.js@@      const w = f.blsb ? k : n - 1 - k;@@      const w = n - 1 - k;@@test-mode21.js@@little-endian uit OBDb wordt big-endian gelezen: de kilometerstand klopt niet (#526)"
"public/pidlane-uitgebreid.js@@    if (van !== undefined && tot !== undefined) return tot >= van ? (j >= van && j <= tot) : (j <= tot || j >= van);@@    if (van !== undefined && tot !== undefined) return j >= van && j <= tot;@@test-mode21.js@@het OBDb-jaarfilter \"t/m 2016 of vanaf 2022\" laat geen enkel jaar meer door (#526)"
"public/pidlane-garage.js@@lijst: r.kandidaten.slice(0, 60), bron: 'obdb' });@@lijst: r.kandidaten.slice(0, 60) });@@bproef-garage.js@@codes uit OBDb staan in de bibliotheek als \"online gevonden\" (#526)"
"worker.js@@        if (b.ontwikkelaar !== true && b.ontwikkelaar !== false) return json(@@        if (false) return json(@@test-bijboeken.js@@een \"ja\" uit een kapotte pagina maakt iemand stil ontwikkelaar"
"public/pidlane-auth.js@@==='klant' && u.ontwikkelaar===true);@@==='klant' && !!u.ontwikkelaar);@@test-rolmenu.js@@een vlag \"ja\" geeft de ontwikkeltools"
"public/pidlane-klant.js@@      try { admin = (typeof magOntwikkelen === 'function') ? magOntwikkelen() :@@      try { admin = false ? magOntwikkelen() :@@test-rolmenu.js@@een klant met de ontwikkelaarsvlag ziet het ontwikkelmenu niet"
"worker.js@@WHERE vin_pseudo = ? AND id != ? AND \" + mee)@@WHERE vin_pseudo = ? AND id != ? AND ? IS NOT NULL\")@@test-klantplatform.js@@de techniek gaat ook naar een account dat het delen niet akkoord gaf"
"worker.js@@  if (nieuwKoppel) {@@  if (false) {@@test-klantplatform.js@@wie een bekende auto koppelt, begint toch weer leeg"
"worker.js@@  \"transmissie\", \"versnellingen\", \"tankinhoud\", \"eigen_pids\", \"gear_model\"];@@  \"transmissie\", \"versnellingen\", \"tankinhoud\", \"eigen_pids\", \"gear_model\", \"kmstand\", \"notities\"];@@test-klantplatform.js@@km-stand en notities gaan via de VIN naar een ander account"
"public/pidlane-gear.js@@if (nieuw && top) nieuw.scrollTop=top;@@void 0;@@bproef-garage.js@@het versnellingsvenster springt elke seconde terug naar boven"
"public/pidlane-gear.js@@    m.ankers.forEach(a=>{ if (plek(a.r)<0)@@    m.ankers.slice(-1).forEach(a=>{ if (plek(a.r)<0)@@test-gear.js@@alleen het laatste aangegeven anker telt; de eerdere tikken zijn weg"
"public/pidlane-gear.js@@    lijst.sort((a,b)=>(b.steun-a.steun)||(b.n-a.n)||(b.laatst-a.laatst));@@    lijst.sort((a,b)=>(b.laatst-a.laatst));@@test-gear.js@@één verkeerde tik overstemt twee goede"
"public/pidlane-gear.js@@    m.hist[b]=(m.hist[b]||0)+CFG.ankerGewicht; m.totaal+=CFG.ankerGewicht;@@    void 0;@@test-gear.js@@een tik telt niet mee in het histogram en het leren blijft traag"
"public/pidlane.css@@body.pl-visueel #plGear { display:none; }@@@@bproef-visueel.js@@in Slim visueel staat de versnelling ook nog in de topbalk"
"public/pidlane-plload.js@@return ++eigen<=EIGEN_PER_RONDE; }@@return true; }@@test-mode21.js@@acht banden in één ronde: seconden zonder toerental"
"public/pidlane-plload.js@@const OUD_MIN_MS=5000,@@const OUD_MIN_MS=3000,@@test-visueel.js@@elke hapering van 3 s maakt de meter dof: knipperen"
"public/pidlane-visueel.js@@  if(perMin>1 || @@  if(perMin>100 || @@test-visueel.js@@blok 5 ziet een knipperende meter niet"
"public/pidlane-visueel.js@@  '0105':[40,130], '0167':[40,130],@@  '0167':[40,130],@@test-visueel.js@@koelwater op de boog krijgt de schaal −40…215: bij 90 °C nog geen halve boog"
"public/pidlane-uihelpers.js@@  const s=plStempelLokaal(ms).slice(0,16).replace('T','_');@@  const s=plStempelLokaal(ms).slice(0,10);@@test-tijdklok.js@@een bestandsnaam met alleen de datum: de tweede keer dezelfde naam en het deelvenster"
"public/pidlane-motortype.js@@  if(_plOpslagFout){@@  if(false){@@test-opslagroute.js@@het deelvenster gaat open zonder dat de klant hoort waarom"
"public/pidlane-motortype.js@@  if(m.length) return { staat:'FOUT'@@  if(false) return { staat:'FOUT'@@test-opslagroute.js@@blok 5 noemt een mislukte opslag goed"
"public/pidlane-fuel.js@@  return plBewaarBestand(blob,fname);@@  return nativeShareFile(blob,fname);@@test-opslagroute.js@@een PDF-export opent weer het deelmenu in plaats van op te slaan"

# ── de login tegen de gebruikerstabel in D1 (#327). Tot 01-10-2026 stonden
# hier vier mutaties op de cache van 28-09; die cache is weg sinds de tabel
# in D1 staat en lezen niets meer kost.
"worker.js@@      if (f.Active === false) continue;\n      out[name] = {@@      out[name] = {@@test-inlogcache.js@@een via beheer uitgezette gebruiker komt er gewoon in — zoals bij Airtable, waar een uitgevinkt vakje nooit false was"
"worker.js@@    await atPatch(env, \"gebruikers\", recId, { PassHash: hash });@@@@test-inlogcache.js@@een oud sha256-wachtwoord wordt nooit herhasht en blijft voorgoed op het zwakke formaat staan"
"worker.js@@    if (hit) await atPatch(env, \"gebruikers\", hit.id, fields);\n    else await atMaak(env, \"gebruikers\", fields);@@    if (!hit) await atMaak(env, \"gebruikers\", fields);@@test-inlogcache.js@@een gewijzigd wachtwoord in beheer zegt ok maar wordt niet opgeslagen"
"worker.js@@    if (p.w && !await sessieGeldig(env, p)) return null;@@@@test-wachtwoordsessie.js@@een oude sessie blijft na een nieuw wachtwoord tot twaalf uur geldig"
"worker.js@@  if (oud && Date.now() - oud.t < SESSIE_CACHE_MS && past(oud.stand)) return true;@@  if (oud && Date.now() - oud.t < SESSIE_CACHE_MS) return past(oud.stand);@@test-wachtwoordsessie.js@@een verouderde cache weigert het token van na de wijziging"
"worker.js@@&& s.r === p.r, \"past\"@@, \"past\"@@test-wachtwoordsessie.js@@een verlaagde rol houdt zijn beheerderstoken"
"worker.js@@      if (cur && typeof cur === \"object\" && cur.wie !== wie) return;@@@@test-saldo-slot.js@@een verlopen eigenaar geeft het saldoslot van zijn opvolger vrij"
"worker.js@@        return json({ ok: false, code: \"tegoed_bezet\", error: \"Er loopt nog een analyse op je account.@@        await atPatch(env, \"codes\", rec.id, { Gebruikt: true });\n        return json({ ok: false, code: \"tegoed_bezet\", error: \"Er loopt nog een analyse op je account.@@test-codeverzilver.js@@een code inwisselen tijdens een analyse kost de code zonder tokens"
"worker.js@@  if (!p || p.sid !== sid) return json({ error: \"unauthorized\" }, 401);\n  const role@@  if (!p && !(await auth(request, env))) return json({ error: \"unauthorized\" }, 401);\n  const role@@test-sessietoegang.js@@ingelogd zijn en het sessie-id kennen is genoeg om mee te kijken"

# ── 28-09-2026: Tegoed uit voor een klant met Ontwikkelaar aan. De fouten die
# gratis AI geven aan wie dat niet hoort te krijgen, of de schakelaar stil
# laten staan terwijl de ontwikkelaarsrechten al weg zijn.
"worker.js@@  return !!(f && f.Ontwikkelaar === true && f.TegoedUit === true);@@  return !!(f && f.TegoedUit === true);@@test-tegoeduit.js@@Tegoed uit geeft gratis AI zonder Ontwikkelaar"
"worker.js@@        if (klantTegoedUit(kf)) {@@        if (false) {@@test-tegoeduit.js@@Tegoed uit boekt toch af"
"worker.js@@      if (b.ontwikkelaar === false) f.TegoedUit = false;@@@@test-tegoeduit.js@@Ontwikkelaar uit laat Tegoed uit in Airtable staan"
"worker.js@@      if (f.TegoedUit === true && b.ontwikkelaar !== true) {@@      if (false) {@@test-tegoeduit.js@@Tegoed uit is te zetten bij een klant zonder Ontwikkelaar"
"worker.js@@    tegoedUit: klantTegoedUit(f)@@    tegoedUit: f.TegoedUit === true@@test-tegoeduit.js@@/klant/mij meldt tegoed uit terwijl de Worker wel afboekt"
"public/pidlane-credits.js@@    try { return window.currentUser.tegoedUit === true; }@@    try { return !!window.currentUser.tegoedUit; }@@test-tokenchip.js@@een vlag \"ja\" zet in de app de kostencontrole uit"
"public/pidlane-credits.js@@      res.gemeld = true;\n      const kosten = res.kosten || res.credits;@@      const kosten = res.kosten || res.credits;@@test-saldokop.js@@een afboeking komt twee keer in het logboek: wie de kosten optelt, telt dubbel (#524)"
"public/pidlane-credits.js@@saldo() + ' tokens (laatst bekend op dit toestel, nog niet bij de server nagevraagd)'@@saldo() + ' tokens'@@test-saldokop.js@@de laadregel brengt het getal van dit toestel als feit, en het logboek leest daarna als een rekenfout (#524)"

# ── 28-09-2026: een demo-auto laat niets achter. Elke mutatie haalt één
# demotoets weg; de fout die dan stil gebeurt staat erachter.
"public/pidlane-garage.js@@  function magBewaren() { return !isDemo() && magPlatform()@@  function magBewaren() { return magPlatform()@@test-garage.js@@demo-foutcodes, -rapporten en -waakrondes komen bij het echte actieve voertuig"
"public/pidlane-pids.js@@  if(typeof demoMode!=='undefined' && demoMode) return; // een demo-auto heeft geen dossier\n@@@@test-demoopslag.js@@een demosessie komt in het voertuigdossier van de demo-VIN"
"public/pidlane-waarneming.js@@      if (typeof demoMode !== 'undefined' && demoMode) return null;\n@@@@test-demoopslag.js@@een kentekendemo schrijft in het profiel van een echte auto van hetzelfde type"
"public/pidlane-berekend.js@@  if (typeof demoMode!=='undefined' && demoMode) return;   // demo: de teller@@  void 0;   // demo: de teller@@test-demoopslag.js@@de roetfilterteller van een demo-diesel wordt bewaard"
"public/pidlane-voertuigdata.js@@  if(typeof demoMode!=='undefined' && demoMode) return;\n  try{ localStorage.setItem(_uvKey()@@  try{ localStorage.setItem(_uvKey()@@test-demoopslag.js@@wat je in een demo invult, komt in het dossier onder je eigen kenteken"
"public/pidlane-voertuigdata.js@@  if(typeof demoMode!=='undefined' && demoMode) return;\n  try{ const s=localStorage.getItem(_uvKey())@@  try{ const s=localStorage.getItem(_uvKey())@@test-demoopslag.js@@een kentekendemo neemt het dossier van je eigen auto over"
"public/pidlane-diagnose.js@@function _diagDemo(){ try{ return typeof demoMode!=='undefined' && !!demoMode; }@@function _diagDemo(){ try{ return false; }@@test-demoopslag.js@@een AI-antwoord op demowaarden wordt veertien dagen aan echte auto's van dat type gegeven"
"public/pidlane-pidgate.js@@  if(!(typeof demoMode!=='undefined' && demoMode)){\n    try{ localStorage.setItem('pl_selectie'@@  if(true){\n    try{ localStorage.setItem('pl_selectie'@@test-demoopslag.js@@na een crash krijgt de echte auto de sensorselectie van de demo terug"
"public/pidlane-gear.js@@    if (typeof demoMode!=='undefined' && demoMode) return;\n    lsSet(LS_MODEL+this.sleutel@@    lsSet(LS_MODEL+this.sleutel@@test-demoopslag.js@@een ingetikte versnelling in demo komt in het model van het echte voertuig"
# (De mutatie "demologregels komen als echte ritten met merk en VIN in de
# logtabel" is weg sinds #360: een demoregel wordt niet meer geschreven. De
# fout die hij nabouwde vangt nu "logToSheets zet in de demo weer regels in
# de buffer" hieronder.)
"public/pidlane-demo.js@@  vehicleInfo={ merk:'Onbekend', model:'', year:'', vin:'', brandstof:'', motor:'' };\n  // De aandrijfstand hoort bij déze demo-auto@@  // De aandrijfstand hoort bij déze demo-auto@@test-demoopslag.js@@na de demo meet een echte auto zonder VIN door als de demo-auto"
# ── 29-09-2026: Rit beëindigen. Motor uit is een pauze, geen einde; het
# venster rondt de rit af vóór de verbinding weg is; ATPC geeft de bus vrij.
"public/pidlane-garage.js@@    if (stil > CFG.ritPauzeMs) return 'af';@@    if (stil > 3 * 60 * 1000) return 'af';@@test-garage.js@@drie minuten stil is weer het einde van de rit: één rit met een tankstop wordt er twee"
"public/pidlane-garage.js@@    if (!verbonden || stil > CFG.pauzeMinMs) return 'pauze';@@    if (!verbonden) return 'af';\n    if (stil > CFG.pauzeMinMs) return 'pauze';@@test-garage.js@@verbinding weg beëindigt de rit meteen"
"public/pidlane-garage.js@@    if (!verbonden && r && !r._weg) {@@    if (!verbonden && r) { ritAf('verbinding weg'); } else if (false) {@@test-garage.js@@de lus rondt de rit af zodra de verbinding wegvalt"
"public/pidlane-garage.js@@    if (kmh != null && kmh >= 2) r.bij = {@@    if (false) r.bij = {@@test-garage.js@@de rit eindigt een kwartier na aankomst in plaats van bij de laatste beweging"
"public/pidlane-garage.js@@if (t - r.tBeweeg > CFG.pauzeMinMs && r.sBeweeg > 0)@@if (t - r.tBeweeg > 0 && r.sBeweeg > 0)@@test-garage.js@@elk stoplicht telt als pauze in de rit"
"public/pidlane-garage.js@@    if (label) sam.label = String(label).slice(0, 40);\n@@@@test-garage.js@@de naam uit Rit beëindigen gaat niet mee de server op"
"public/pidlane-garage.js@@    if (ritStand(r, Date.now(), false) === 'af') ritAf('app gesloten tijdens de rit');@@    ritAf('app gesloten tijdens de rit');@@test-garage.js@@de app even dicht bij de pomp splitst de rit in tweeën"
"public/pidlane-garage.js@@    if (r && r.vid !== v.id) { ritAf('ander voertuig'); r = null; }\n@@@@test-garage.js@@een geparkeerde rit loopt door op een ander voertuig"
"public/pidlane-garage.js@@    var mist = uit.filter(function (p) { return weg.indexOf(p) < 0; });@@    var mist = uit;@@test-garage.js@@een vaste sensor die de PID-poort opruimde telt weer als FOUT"
"public/pidlane-testrun.js@@    if (typeof plIsBerekend === 'function' && plIsBerekend(p)) return false;\n@@@@test-sweeplijst.js@@de PID-sweep vraagt berekende waarden aan de adapter"
"public/pidlane-testrun.js@@    if (typeof plIsTelemetrie === 'function' && plIsTelemetrie(p)) return false;\n@@@@test-sweeplijst.js@@de PID-sweep vraagt telefoonsensoren aan de adapter"
"worker.js@@kpJson(r.extra, 4000), label, kpNu()).run();@@kpJson(r.extra, 4000), null, kpNu()).run();@@test-klantplatform.js@@de naam van een rit gaat op de server verloren"
"worker.js@@  if (p && p.r === \"admin\" && p.u) return Object.assign({}, p, { beheer: true });@@  if (p && p.u) return Object.assign({}, p, { beheer: true });@@test-klantplatform.js@@elke ingelogde rol (ook een monteur) komt in Mijn voertuigen"
"worker.js@@  const klantId = await kpKlantId(p.beheer ? \"beheer:\" + p.u : p.u);@@  const klantId = await kpKlantId(p.u);@@test-klantplatform.js@@de ruimte van beheer valt samen met die van een klant met dezelfde naam"
"worker.js@@    if (!m || m.verloopt <= kpNu()) return json({ ok: false, error: \"Code onbekend, verlopen of ingetrokken.\" }, 404);@@    if (!m) return json({ ok: false, error: \"Code onbekend, verlopen of ingetrokken.\" }, 404);@@test-meekijk.js@@een verlopen meekijkcode geeft beheer nog steeds de voertuigen van de klant"
"worker.js@@  if (s.r !== \"admin\") return json({ ok: false, error: \"Alleen voor beheerders.\" }, 403);\n  if (!env.LOGDB) return json({ ok: false, error: \"Opslag niet beschikbaar.\" }, 503);\n  const rl = await rateLimit(env, \"admin-meekijk\"@@  if (!env.LOGDB) return json({ ok: false, error: \"Opslag niet beschikbaar.\" }, 503);\n  const rl = await rateLimit(env, \"admin-meekijk\"@@test-meekijk.js@@elke ingelogde klant of monteur met een code kan bij de voertuigen van een ander"
"worker.js@@      if (lijst.some((x) => x.code === e.code && (x.ecu || \"\") === (e.ecu || \"\")))@@      if (false)@@test-meekijk.js@@beheer zet een tweede sensor met dezelfde code naast die van de klant in plaats van te weigeren"
"worker.js@@\"kp_pid_stem\", \"kp_meekijk\", \"kp_expert\"@@\"kp_pid_stem\", \"kp_expert\"@@test-meekijk.js@@Alles wissen laat de meekijkcode staan: beheer kan na het wissen nog binnen"
"worker.js@@\"kp_meekijk\", \"kp_expert\", \"kp_akkoord\"];@@\"kp_meekijk\", \"kp_akkoord\"];@@test-vasteexpert.js@@alles wissen laat de koppeling met een vaste expert staan"
"worker.js@@      const v = await kpVoertuigVan(db, klantId, b.voertuig_id);\n      if (!v) return json({ ok: false, error: \"Voertuig niet gevonden.\" }, 404);\n      const e = kpEigenPid(b.pid);@@      const v = await db.prepare(\"SELECT * FROM kp_voertuig WHERE id = ?\").bind(String(b.voertuig_id || \"\")).first();\n      if (!v) return json({ ok: false, error: \"Voertuig niet gevonden.\" }, 404);\n      const e = kpEigenPid(b.pid);@@test-meekijk.js@@met de code van de ene klant een sensor bij de auto van een andere klant zetten"
"public/pidlane-afsluiten.js@@    if (ctx.rit) st.push('rit');\n    var sluit = keuze.na === 'sluit' && !!ctx.schil;\n    if (ctx.verbonden && (keuze.na === 'verbreek' || sluit || keuze.uitloggen)) st.push('verbreek');@@    var sluit = keuze.na === 'sluit' && !!ctx.schil;\n    if (ctx.verbonden && (keuze.na === 'verbreek' || sluit || keuze.uitloggen)) st.push('verbreek');\n    if (ctx.rit) st.push('rit');@@test-afsluiten.js@@de verbinding gaat weg vóór de rit af is, en de garage parkeert hem"
"public/pidlane-afsluiten.js@@    var sluit = keuze.na === 'sluit' && !!ctx.schil;@@    var sluit = keuze.na === 'sluit';@@test-afsluiten.js@@\"App sluiten\" in de browser, waar afsluiten niet bestaat"
"public/pidlane-afsluiten.js@@    return vlagVooraf === '1' && stappen.indexOf('sluit') >= 0 && stappen.indexOf('uitlog') < 0;@@    return false;@@test-afsluiten.js@@na \"App sluiten\" verbindt de app de volgende keer niet meer vanzelf"
"public/pidlane-afsluiten.js@@          if (!dicht) { schrijf('pl_autoconn', null); gedaan.push@@          if (!dicht) { gedaan.push@@test-afsluiten.js@@na een mislukte exitApp() verbindt de app vanzelf weer terwijl je net losmaakte"
"public/pidlane-schoon.js@@    if (k.indexOf('pl_') !== 0) return true;@@    if (k.indexOf('pl_') !== 0) return false;@@test-schoon.js@@schone start wist ook de thema-, adapter- en API-sleutels zonder pl_"
"public/pidlane-schoon.js@@  var BEWAAR_VOORVOEGSEL = ['pl_credits_', 'pl_livelog'];@@  var BEWAAR_VOORVOEGSEL = ['pl_livelog'];@@test-schoon.js@@schone start wist het tegoed, en het proeftegoed groeit terug"
"public/pidlane-schoon.js@@    'pl_session', 'pl_sessie', 'pl_tok', 'pl_uitloggen',@@    'pl_session', 'pl_sessie', 'pl_uitloggen',@@test-schoon.js@@na de schone start is de gebruiker uitgelogd"
"public/pidlane-schoon.js@@    for (i = 0; i < opslag.length; i++) { k = opslag.key(i); if (k !== null && !bewaar(k)) weg.push(k); }\n    for (i = 0; i < weg.length; i++) opslag.removeItem(weg[i]);@@    for (i = 0; i < opslag.length; i++) { k = opslag.key(i); if (k !== null && !bewaar(k)) { weg.push(k); opslag.removeItem(k); } }@@test-schoon.js@@wissen tijdens het aflopen slaat elke tweede sensorsleutel van de vorige auto over"
"public/pidlane-schoon.js@@    if (verbonden()) { melding('Verbreek eerst de verbinding met de auto'); return false; }@@@@test-schoon.js@@schone start midden in een verbinding, terwijl de app nog naar de auto schrijft"
"public/pidlane-schoon.js@@    if (k.akkoordActueel === true) herstart();@@    herstart();@@test-schoon.js@@de herstart klikt het akkoordscherm van een testaccount weg"
"public/pidlane-schoon.js@@    if (!k || k.schoneStart !== true) return false;@@    if (!k) return false;@@test-schoon.js@@elke klantlogin wist het toestel, ook zonder de vlag"
"public/pidlane-schoon.js@@    try { localStorage.setItem(MERK, String(Date.now())); }@@    try { void MERK; }@@test-schoon.js@@na het wissen geen merkteken: wat pagehide terugschrijft (pl_appstate met de vorige auto) blijft staan"
"public/pidlane-schoon.js@@window.PLSchoon = { start: start, naLogin: naLogin, naReset: naReset, bijStart: bijStart, lokaalWissen: lokaalWissen, bewaar: bewaar, BEWAAR: BEWAAR, MERK: MERK };\n  bijStart();@@window.PLSchoon = { start: start, naLogin: naLogin, naReset: naReset, bijStart: bijStart, lokaalWissen: lokaalWissen, bewaar: bewaar, BEWAAR: BEWAAR, MERK: MERK };@@test-schoon.js@@de start kijkt niet naar het merkteken: de vorige auto laadt weer in"
"worker.js@@    if (f.Status === \"verwijderd\") return json({ ok: false, error: \"Dit account is verwijderd.\" }, 403);\n\n    const res = await verifyPassword(pass, f.PassHash);\n    if (!res.ok) {@@    if (f.Status === \"verwijderd\") return json({ ok: false, error: \"Dit account is verwijderd.\" }, 403);\n\n    const res = await verifyPassword(pass, f.PassHash);\n    if (false) {@@test-schoon.js@@account resetten zonder geldig wachtwoord: een onbeheerd toestel wist alles"
"worker.js@@    const gewist = await klantSchoneStart(env, p.u);@@    const gewist = {};@@test-schoon.js@@de reset zegt ok maar wist op het platform niets: na de herstart laadt Mijn voertuigen de oude auto weer"
"worker.js@@    if (f.SchoneStart === true) await klantSchoneStart(env, email);@@@@test-schoon.js@@het testaccount begint niet leeg: Mijn voertuigen staat er nog van de vorige keer"
"worker.js@@    if (f.SchoneStart === true) await klantSchoneStart(env, email);@@    await klantSchoneStart(env, email);@@test-schoon.js@@elke klantlogin wist de voertuigen en rapporten van die klant"
"worker.js@@  return kpAlleWissen(db, await kpKlantId(email), { behoudAkkoord: true });@@  return kpAlleWissen(db, await kpKlantId(email));@@test-schoon.js@@elke testlogin vraagt het akkoord voor Mijn voertuigen opnieuw"
"worker.js@@    for (const v of def.later || []) {@@    for (const v of []) {@@test-schoon.js@@de kolom SchoneStart komt nooit op de bestaande klantentabel en elke klantlogin geeft een 500"
"public/pidlane-klant.js@@    try { if (k.schoneStart === true && window.PLSchoon) PLSchoon.naLogin(k); }@@    try { }@@test-schoon.js@@het testaccount wist het platform maar het toestel houdt de vorige auto"
"public/pidlane-afsluiten.js@@    return Promise.race([Promise.resolve(p), new Promise(function (r) { setTimeout(function () { r('tijd'); }, AFSLUIT_STAP_MS); })]);@@    return Promise.resolve(p);@@test-afsluiten.js@@een adapter die niet antwoordt houdt het venster vast"
"public/pidlane-afsluiten.js@@    var dicht = _bezig || ctx.lopend.length > 0 || !stappen.length;@@    var dicht = _bezig || !stappen.length;@@bproef-afsluiten.js@@een caravanrit die nog loopt wordt bij afsluiten stil weggegooid"
"public/pidlane-uihelpers.js@@    if(!_wasDemo && typeof plBusVrijgeven==='function') await plBusVrijgeven();@@    void 0;@@bproef-afsluiten.js@@bij verbreken blijft de bus bezet: geen ATPC"
"public/pidlane-uihelpers.js@@  try{ if(window.PLAfsluiten) PLAfsluiten.verversMenu(); }@@  try{ if(false) PLAfsluiten.verversMenu(); }@@bproef-afsluiten.js@@het menu zegt \"Afsluiten\" terwijl er een rit loopt"
"public/pidlane-uihelpers.js@@    try{ if(window._webSerialWrite && typeof disconnectWebSerial==='function') await disconnectWebSerial(); }@@    try{ if(false) await disconnectWebSerial(); }@@bproef-afsluiten.js@@bewust verbreken laat een Web Serial-poort open: de volgende verbinding stuit op \"port already open\""

# ── De navigatie (29-09-2026). Fouten die je maakt bij het verbouwen van een
# startscherm: de volgorde van de tabs, wie de garagemodus krijgt, een tegel
# die naar een knoop wijst die er niet is, een beheerschakelaar die niets meer
# doet, en een stoplicht dat "niet gelezen" als groen telt.
"public/pidlane-nav.js@@    if (st.rapporten) return 'rapporten';\n    if (st.welkom) return 'auto';@@    if (st.welkom) return 'auto';\n    if (st.rapporten) return 'rapporten';@@test-nav.js@@het startscherm wint van het rapportenoverzicht: Rapporten licht nooit op"
"public/pidlane-nav.js@@  function garageStandaard(ingelogd, isKlant) {\n    return false;@@  function garageStandaard(ingelogd, isKlant) {\n    return !isKlant;@@test-nav.js@@de demo zonder login krijgt de garagemodus (en de reviewer het vakgereedschap)"
"public/pidlane-nav.js@@    if (opgeslagen === '0') return false;@@    if (opgeslagen === '0') return !!standaard;@@test-nav.js@@wie de garagemodus uitzet, krijgt hem terug zodra de standaard aan is"
"public/pidlane-run.js@@    return !!voor && !voor.aan;@@    return false;@@test-run.js@@bulk-recorder of waakronde aan, maar de garagemodus blijft uit: het resultaat staat waar je het niet ziet"
"public/pidlane-nav.js@@    return !!(st.ingelogd || st.demo) && !st.dashboard;@@    return !st.dashboard;@@test-nav.js@@de balk staat er al op het inlogscherm"
"public/pidlane-nav.js@@    return basis === 'kenner' || basis === 'garage' ? 'kenner' : 'bestuurder';@@    return basis || 'bestuurder';@@test-nav.js@@met de garagemodus uit krijgt basis Garage toch het vakgereedschap"
"public/pidlane-nav.js@@  function vanafNiveau(nu, min) { return NIVEAUS.indexOf(nu) >= NIVEAUS.indexOf(min); }@@  function vanafNiveau(nu, min) { return nu === min; }@@test-nav.js@@de garage ziet niet wat een kenner wel ziet"
"public/pidlane-thuis.js@@PLNav.zetGarage(basis === 'garage'); else if@@void 0; else if@@bproef-thuis.js@@wie bij het startscherm Garage kiest, krijgt de garagemodus niet"
"public/pidlane-nav.js@@      if (t !== null) wis(t);@@@@test-nav.js@@twee herkenningen kort na elkaar: de eerste timer verbergt de kop al na een paar seconden"
"public/pidlane-nav.js@@  var KOP_MS = 10000;@@  var KOP_MS = 1000;@@test-nav.js@@de kop van het startscherm flitst maar een seconde in beeld"
"public/pidlane-wizard.js@@  voorbereiding: {nu:'voorb_wat',       set:{doel:'voorbereiding'}},@@  voorbereiding: {nu:'voorb_klaar',      set:{doel:'voorbereiding'}},@@test-wizardtakken.js@@de tegel Voorbereiden wijst naar een knoop die niet bestaat"
"public/pidlane-wizard.js@@run:function(){ PLAccu.open('test'); }@@run:function(){ openEVCheck(); }@@test-functienamen.js@@Accu en laadsysteem opent in het plan weer iets anders dan in Rapporten"
"public/pidlane-wizard.js@@  evaccu:'feat_ev'@@  accu:'feat_ev', evaccu:'feat_ev'@@test-functienamen.js@@de EV-check uitzetten in beheer haalt ook de accutest uit het plan"
"public/pidlane-visueel.js@@naam:'Proefrit',@@naam:'Rit-analyse',@@test-functienamen.js@@de proefrit heet onder de meter weer anders dan in de rest van de app"
"public/pidlane-wizard.js@@function(k){ return moduleAan(k) && (@@function(k){ return (@@test-wizardtakken.js@@een functie die beheer uitzet, blijft in het wizardplan staan"
"public/index.html@@pidview-btn vanaf-kenner\" id=\"tabGraph\"@@pidview-btn\" id=\"tabGraph\"@@bproef-navigatie.js@@een bestuurder krijgt de Grafiek toch te zien"
"public/index.html@@pidview-btn\" data-mode=\"overzicht\"@@pidview-btn vanaf-kenner\" data-mode=\"overzicht\"@@bproef-navigatie.js@@Overzicht is er alleen voor een kenner of in de garagemodus"
"public/pidlane-stijl.css@@.pidview-btn { flex-direction:column; gap:1px;@@.pidview-btn { flex-direction:row; gap:6px;@@bproef-knoptekst.js@@in de weergaverij valt Overzicht buiten zijn knop bij vier weergaven"
"public/pidlane.css@@font-size:12.5px; line-height:1.15; text-wrap:balance; }@@font-size:12.5px; line-height:1.15; white-space:nowrap; }@@bproef-knoptekst.js@@Let op tijdens het rijden loopt weer uit zijn knop"
"public/pidlane-stijl.css@@font-size:clamp(20px,8.2cqw,34px)@@font-size:34px@@bproef-knoptekst.js@@een toerental van vier cijfers raakt de ring bij grote letters"
"public/pidlane-wizard.js@@  if(o.vanaf && !vanafNiv(o.vanaf)) return false;@@@@test-wizardtakken.js@@inkoop, lease en occasion staan ook bij een bestuurder"
"public/pidlane-wizard.js@@  if(een && !vanafNiv('kenner')){@@  if(false){@@bproef-onderzoek.js@@een bestuurder krijgt bij een klacht weer de hele lijst losse analyses"
"public/pidlane-koopcheck.js@@  closePidRecorder(); openBulkRecorder();@@  closePidRecorder();@@bproef-vensters.js@@Alle sensoren in het venster Opnemen doet niets"
"public/pidlane-wizard.js@@    v:'Trek je iets?',@@    v:'Wat wil je onderweg?',@@test-wizardtakken.js@@Rit starten vraagt weer naar functies in plaats van of je iets trekt"
"public/pidlane-onderzoek.js@@        soms: opt.lampje === 'soms' || (opt.wanneer || []).indexOf('soms') >= 0 }@@        soms: false }@@bproef-onderzoek.js@@bij een storing die komt en gaat biedt de conclusie geen opname aan"
"public/pidlane-wizard.js@@  if(o.als==='winter' && !winterNu()) return false;@@@@test-wizardtakken.js@@de winterkeuze staat er ook in juli"
"public/pidlane-run.js@@    if (s && s.aan) return true;@@@@test-run.js@@een lopende waakronde verdwijnt bij een bestuurder uit het paneel en is niet meer uit te zetten"
"public/pidlane-visueel.js@@ || !mag(h.vanaf)) return;@@) return;@@test-visueel.js@@de bulk-recorder staat als snelkoppeling bij een bestuurder"
"public/pidlane-wizard.js@@set:{rol:'koop'},     next:'handel_kenteken'@@set:{rol:'koop'},     next:'handel_tijd'@@test-wizardtakken.js@@kopen vraagt weer eerst hoe lang je meet, vóór er iets over de auto bekend is"
"public/pidlane-wizard.js@@  zet('koopKentInput', j.kenteken); zet('koopKmInput', j.km);@@  zet('koopKentInput', j.kenteken);@@bproef-koopstroom.js@@de kilometerstand uit de wizard gaat weer nergens heen en de koopcheck vraagt hem opnieuw"
"public/pidlane-wizard.js@@if(koopKlaar) return;@@@@bproef-koopstroom.js@@de koopcheck nog eens openen wist een gereden proefrit (setKoopMode)"
"public/pidlane-wizard.js@@    if(meting.start && job.doel==='handel' && typeof startKoopProefrit==='function'){@@    if(false){@@bproef-koopstroom.js@@een proefrit uit het plan komt weer niet terug in het koopoordeel"
"public/pidlane-wizard.js@@if(nu===hier && m.leeg && !m.blokken.length){@@if(false){@@bproef-koopstroom.js@@een lege kaart blijft staan als een tik voor niets"
"public/pidlane-weten.js@@ en de laatste uitlezing — alleen voor je eigen auto\n    if (tak !== 'handel') {@@ en de laatste uitlezing — alleen voor je eigen auto\n    if (true) {@@test-weten.js@@de auto die je wilt kopen krijgt jouw dossier en foutcodes op zijn kaart"
"public/pidlane-weten.js@@{ kw: /dpf|roetfilter/i, last: true,@@{ kw: /dpf|roetfilter/i, last: false,@@test-weten.js@@een roetfilterprobleem geeft geen advies meer om onder belasting te meten"
"public/pidlane-weten.js@@    var c = kent && _net[tak + '|' + kent];@@    var c = null;@@bproef-koopstroom.js@@terugbladeren in de wizard vraagt het RDW elke keer opnieuw"
"public/pidlane-foutcodes.js@@    var ongelezen = ['bevestigd', 'pending', 'permanent'].filter(function (k) { return !g[k]; }).length;@@    var ongelezen = 0;@@test-foutcodes.js@@het stoplicht telt een niet-gelezen soort code als \"geen codes\" en wordt groen"
"public/pidlane-foutcodes.js@@    var vast = uniek([].concat(c.bevestigd || [], c.permanent || [])).length;@@    var vast = [].concat(c.bevestigd || [], c.permanent || []).length;@@test-foutcodes.js@@een code die bevestigd én permanent is, telt twee keer in de kop"
"public/pidlane-nav.js@@    try { if (window.PLOpstart) PLOpstart.checkGedaan(); }@@    try { void 0; }@@bproef-navigatie.js@@de dagcheck wordt niet onthouden: dezelfde auto krijgt bij elke verbinding opnieuw de check (27-10-2026: één keer per auto per dag)"
"public/pidlane-nav.js@@    if (opties.hervat || !autoCheck() || isDemo() || checkVandaag()) return false;@@    if (opties.hervat || !autoCheck() || isDemo()) return false;@@bproef-navigatie.js@@de dagcheck wordt bewaard maar niet gelezen: elke verbinding opnieuw de check"
"public/pidlane-opstart.js@@    return (nu - l) > OPSTART_MS ? 'opstart' : 'herlaad';@@    return 'herlaad';@@test-opstart.js@@de app opent 's ochtends vanzelf, maar telt als hervatting: geen check (27-10-2026)"
"public/pidlane-opstart.js@@    if (ruw === 'dode socket') return ruw;@@@@test-opstart.js@@een dode socket na een lange stilstand telt als opstart: midden in een rit springt de check open"
"public/pidlane-opstart.js@@    return !(kaart && kaart[sleutel] === vandaag);@@    return !(kaart && Object.keys(kaart).length);@@test-opstart.js@@de dagcheck geldt per toestel in plaats van per auto: de tweede auto van de dag krijgt geen check"
"public/pidlane-opstart.js@@      return v > 0 && (nu - t) < VERS_MS;@@      return v > 0;@@test-opstart.js@@een oud toerental houdt pl_laatst_actief vers: na een nacht stilstand toch geen opstart"
"public/pidlane-opstart.js@@  var _vraagOpen = false;\n@@@@bproef-naamfouten.js@@de kentekenvraag bij een onbekende auto klapt en komt nooit"
"public/pidlane-remote.js@@    const naam=[v.merk,v.model]@@    const naam=[v.merk,v.model,v.kenteken]@@bproef-naamfouten.js@@het kenteken gaat mee naar de meekijker"
"public/pidlane-remote.js@@    if(naam)return naam.slice(0,60);\n@@@@bproef-naamfouten.js@@de meekijker ziet altijd voertuig onbekend"
"public/pidlane-identiteit.js@@    if (!uit.kenteken && norm(profielKent).length >= 4) { uit.kenteken = norm(profielKent); uit.bron = 'profiel'; }@@@@test-identiteit.js@@een bekende VIN neemt het kenteken uit zijn profiel niet meer: elke opstart vraagt opnieuw"
"public/pidlane-nav.js@@    try { if (w === 'ontvang') PLRemote.openExpert(); else PLRemote.openShare(); }@@    try { PLRemote.openShare(); }@@bproef-navigatie.js@@Ik ben de expert opent het deelvenster: de expert krijgt een code om zelf te delen in plaats van een codeveld"
"public/pidlane-thuis.js@@    if (t === 'geen') return 'verbind';@@    if (t === 'geen') return 'check';@@test-thuis.js@@zonder adapter zegt Home toch Check mijn auto"
"public/pidlane-thuis.js@@      u.push(f == null ? { k: 'fout', w: '—', l: 'foutcodes', n: 'stil' }@@      u.push(f == null ? { k: 'fout', w: '0', l: 'foutcodes', n: 'ok' }@@test-thuis.js@@nooit uitgelezen staat als 0 foutcodes, groen"
"public/pidlane-thuis.js@@    if (!ind.snel.length) u.push('s:geen');@@@@test-thuis.js@@alle Snel-doelen uitgezet komt na herladen terug als de standaard"
"public/pidlane-thuis.js@@  var GEWICHT = { rood: 30, oranje: 20, live: 16, winter: 15, info: 5, vraag: 4, herinner: 3 };@@  var GEWICHT = { rood: 30, oranje: 20, live: 12, winter: 15, info: 5, vraag: 4, herinner: 3 };@@test-thuis.js@@het winteradvies duwt de koude motor van nu weg"
"public/pidlane-stijl.css@@.th-sub:empty { display:none; }@@.th-sub:empty { display:none; } .th-sub { color:#c9cedb; }@@test-stijl.js@@een losse kleur buiten het tokenblok: in de dagstand onleesbaar"
"public/pidlane-stijl.css@@#plThuisNuKaart:empty { display:none; }@@#plThuisNuKaart:empty { display:none; } .tab { color:var(--g-ink); }@@test-stijl.js@@de nieuwe stijl kleurt een onderdeel van Live mee"
"public/pidlane-stijl.css@@  --g-staaf:#4b7fd0; --g-onder:#0a0e16;@@  --g-staaf:#4b7fd0; --g-onder:#0a0e16; --tx:#fff;@@test-stijl.js@@een oud token overschreven, dus heel Live verandert mee"
"public/pidlane-thuis.js@@herinner: 'info' };@@herinner: 'bel' };@@test-stijl.js@@een melding op Home met een icoon dat niet bestaat"
"public/pidlane-thuis.js@@    var w = el('plWinterKaart'); if (w) el('plThuisNu').appendChild(w);@@@@bproef-thuis.js@@de winterkaart blijft los boven Home staan in plaats van in Voor jou nu"
"public/pidlane-stijl.css@@border-radius:var(--g-h3); overflow:hidden; }\n}@@border-radius:var(--g-h3); }\n}@@bproef-thuis.js@@liggend dekt de schermbrede weg de tegels in de rechterkolom af"
"public/pidlane-stijl.css@@#plThuis [hidden], #plThuisOv[hidden] { display:none!important; }@@#plThuisOv[hidden] { display:none!important; }@@bproef-thuis.js@@verborgen hoofdknoppen staan toch in beeld: drie knoppen tegelijk"
"public/pidlane-voorkeur.js@@    var nieuw = Object.assign({}, _pref || {}); nieuw[k] = w;@@    var nieuw = {}; nieuw[k] = w;@@bproef-thuis.js@@het startscherm bewaren wist de andere voorkeuren van de klant"
# 06-11-2026 weg: "de knoppen van Expert op afstand staan weer onder elkaar" — het blok
# .pl-expert staat niet meer op Home (PLThuis); de knoppen zijn regels in Meer.
"public/pidlane-stijl.css@@gap:7px; min-width:min-content;@@gap:7px; max-width:33%; min-width:0;@@bproef-navigatie.js@@een lang woord in Meer loopt met grote letters uit zijn knop in plaats van een eigen rij te krijgen"
"public/pidlane-stijl.css@@.kb-groep:not(:has(.kebab-item:not([style*=\"none\"]))) { display:none; }@@@@bproef-navigatie.js@@wie een groep in Meer niet mag zien, ziet een leeg vlak"
"public/pidlane-help-inhoud.js@@<b>Meer → Logboek</b>@@<b>Meer → Logboeken</b>@@test-help.js@@de handleiding stuurt naar een menuregel die niet bestaat: zonder emoji herkende de test hem niet meer"
"public/index.html@@<i data-ic=\"kompas\"></i>Setup-wizard</button>@@<i data-ic=\"compas\"></i>Setup-wizard</button>@@test-stijl.js@@een tikfout in een icoonnaam: de menuregel staat er zonder icoon"
"public/pidlane.css@@body.pl-nav-aan { --pl-nav-h:78px;@@body.pl-nav-aan { --pl-nav-h:62px;@@bproef-navigatie.js@@de zwevende onderbalk is hoger dan de ruimte die de rest ervoor vrijhoudt: de onderste knop in Live ligt eronder"
"public/pidlane-datalog.js@@  if(typeof PROXY_URL!=='undefined' && PROXY_URL){ openAiUitleg(); return; }@@  if(typeof PROXY_URL!=='undefined' && PROXY_URL){ showToast('🤖 AI ✓ Actief via proxy'); return; }@@bproef-navigatie.js@@AI-uitleg in het statusmenu is weer alleen een toast"
"public/pidlane-stijl.css@@linear-gradient(var(--g-top),transparent); pointer-events:none; }@@linear-gradient(var(--g-top),transparent); pointer-events:none; animation:softblink 2.6s ease-in-out infinite; }@@bproef-navigatie.js@@de achtergrond van het startscherm beweegt weer eindeloos: de telefoon tekent hem bij elk beeldje opnieuw (#302)"
"public/pidlane-stijl.css@@grid-template-columns:48px minmax(0,max-content) 0 minmax(24px,1fr) 40px;@@grid-template-columns:48px auto auto minmax(180px,1fr) 40px;@@bproef-navigatie.js@@Alle functies loopt op een smalle telefoon rechts uit beeld"
"public/pidlane-thuis.js@@, cfg: 'door_saving_active' }@@, cfg: 'door_saving_actief' }@@bproef-navigatie.js@@de beheerschakelaar voor Rit starten wijst naar een sleutel die er niet is: de tegel blijft staan"
"admin/beheer.html@@  ['door_saving_active','door_deal_active','door_prep_active'].forEach(k => zetToggle(k, c[k], true));@@  ['door_saving_active','door_deal_active','door_prep_active'].forEach(k => zetToggle(k, c[k], false));@@bproef-beheerpagina.js@@beheer toont een nooit opgeslagen tegel als uit, en Alles opslaan zet hem dan echt uit"
"public/pidlane.css@@.pl-live-acties { display:flex; gap:6px; margin:12px 0 calc(64px + var(--pl-sab, 0px)); }@@.pl-live-acties { display:flex; gap:6px; margin:12px 0 calc(64px + var(--pl-sab, 0px)); }\nbody:not(.pl-garage) #pidViewSwitch { display:none !important; }@@bproef-navigatie.js@@de weergavekeuze in Live staat alleen in de garagemodus: een klant zit vast in Slim"
"public/pidlane-uihelpers.js@@  if(t && !isVin) return t;@@  if(t) return t;@@test-nav.js@@de statusregel bovenin toont het chassisnummer (VIN) in plaats van merk en model"
"public/pidlane-uihelpers.js@@  if(!s.ai) return 'AI niet bereikbaar';\n  return s.naam || 'Verbonden';@@  return s.naam || 'Verbonden';@@test-nav.js@@de statusregel toont de autonaam terwijl de AI weg is"
# ── De demo-zandbak (29-09-2026) ──
# In de demo wordt niets bewaard, en toch werkt alles. Elke mutatie hieronder
# is een manier waarop dat stil stukgaat: er gaat weer iets naar de AI of het
# account, een demorapport blijft staan, een echte instelling verdwijnt in de
# laag, of een demo zonder login eindigt achter de login.
"public/pidlane-plfetch.js@@      if(besluit !== 'door') return PLDemo.weigerAntwoord(besluit);@@      if(false) return PLDemo.weigerAntwoord(besluit);@@test-demozandbak.js@@de demopoort in plFetch staat open: de AI rekent weer op een verzonnen auto"
"public/pidlane-fuel.js@@  if(window.PLDemo && PLDemo.actief() && !PLDemo.volledig()) return PLDemo.aiVoorbeeld(prompt, extra);@@  void 0;@@test-demozandbak.js@@apiFetch geeft in de demo geen voorbeeldrapport maar vraagt de echte AI (en rekent tegoed af)"
"public/pidlane-motortype.js@@  if(window.PLDemo && PLDemo.actief() && !PLDemo.volledig()){@@  if(false){@@test-demozandbak.js@@de demo schrijft weer bestanden naar Documenten/PidLane"
"public/pidlane-archief.js@@      demo:_demo,@@      demo:false,@@test-demozandbak.js@@een demorapport is niet als demo gemerkt en blijft na de demo in het overzicht staan"
"public/pidlane-demo.js@@      return LEES_ACTIES.indexOf(actie) >= 0 ? 'door' :@@      return true ? 'door' :@@test-demozandbak.js@@de demo mag weer schrijven naar het klantplatform: rapporten, ritten en open punten van een verzonnen auto"
"public/pidlane-demo.js@@    function vangt(self, k) { return self === opslag && actief() &&@@    function vangt(self, k) { return self === opslag &&@@test-demozandbak.js@@demoMode uit zonder plDemoStop: een echte instelling verdwijnt stil in de demolaag"
"public/pidlane-demo.js@@  var DOORLAAT = ['pl_session', 'pl_sessie', 'pl_tok', 'pl_uitloggen', 'ns_api_key'];@@  var DOORLAAT = ['pl_tok', 'pl_uitloggen', 'ns_api_key'];@@test-demozandbak.js@@wie tijdens de demo inlogt, is na het herladen weer uitgelogd"
"public/pidlane-demo.js@@  var DOORLAAT = ['pl_session', 'pl_sessie', 'pl_tok', 'pl_uitloggen', 'ns_api_key'];@@  var DOORLAAT = ['pl_session', 'pl_sessie', 'ns_api_key'];@@test-demozandbak.js@@uitloggen tijdens de demo wordt bij plDemoStop teruggedraaid: het sessietoken blijft op het toestel"
# ── de demo stuurt geen logregels, en geen 401-lus zonder sessie (#360) ──
"public/pidlane-demo.js@@,\n    { re: /\\/airtable\\/log\\b/, reden:@@,\n    { re: /\\/airtable\\/logXX\\b/, reden:@@test-demozandbak.js@@de demopoort laat /airtable/log weer door: logregels van een verzonnen auto komen in D1"
"public/pidlane-auth.js@@    if(typeof demoMode!=='undefined' && demoMode) return;\n    const vinId@@    const vinId@@test-demoopslag.js@@logToSheets zet in de demo weer regels in de buffer"
"public/pidlane-auth.js@@  if(!tok || tok===_atGeweigerdToken){@@  if(false){@@test-livelog.js@@zonder sessie wordt de log weer verstuurd, en elke keer een 401"
"public/pidlane-auth.js@@      if(resp.status===401){ _atGeweigerdToken=tok;@@      if(false){ _atGeweigerdToken=tok;@@test-livelog.js@@na een 401 wordt elke 15 s opnieuw geprobeerd met hetzelfde token"
"public/pidlane-auth.js@@      if(err && err.demo===true){@@      if(false){@@test-livelog.js@@een demoweigering zet de batch terug, en na de demo gaan de regels alsnog mee"
"public/pidlane-proeven.js@@      if (typeof window.APP_TOKEN !== 'string' || !window.APP_TOKEN)@@      if (false)@@test-livelog.js@@zonder login staat de live-logproef weer rood op elke CI-run (#778)"
"public/pidlane-auth.js@@        User:       geenMail(currentUser?.name||''),@@        User:       String(currentUser?.name||''),@@test-logvelden.js@@het e-mailadres van een klant staat weer als User in elke logregel"
"public/pidlane-auth.js@@    const bericht=mailUit(String(message||'')@@    const bericht=(String(message||'')@@test-logvelden.js@@een e-mailadres in de tekst van een logregel gaat ongezien mee"
"public/pidlane-veldlab.js@@  try{ kopie=JSON.parse(_vlEmailUitTekst(JSON.stringify(rec))); }@@  try{ kopie=JSON.parse(JSON.stringify(rec)); }@@test-vin-anoniem.js@@een e-mailadres ergens in het veldlabrecord (foutregels, survey) gaat mee in het JSON-blob"
"public/pidlane-veldlab.js@@  if(kopie && 'tester' in kopie) kopie.tester=_vlGeenEmail(rec.tester);@@  if(kopie && 'tester' in kopie) kopie.tester=kopie.tester;@@test-vin-anoniem.js@@de Tester van een klant gaat als \"[e-mail]\" mee in plaats van leeg"
# ── Geen VIN naar de AI (08-10-2026). De Auto-expert en Optimaliseer stuurden
# hem ruw mee; apiFetch() is nu het vangnet voor wat er nog in sluipt.
"public/pidlane-fuel.js@@  prompt=plZonderVin(prompt); sys=plZonderVin(sys);@@@@test-vin-anoniem.js@@het vangnet in apiFetch staat uit: een VIN in een prompt gaat ruw naar de AI"
"public/pidlane-fuel.js@@const PL_VIN_PATROON=/\\b(?=[A-HJ-NPR-Z0-9]*\\d)(?=[A-HJ-NPR-Z0-9]*[A-HJ-NPR-Z])@@const PL_VIN_PATROON=/\\b(?=[A-HJ-NPR-Z0-9]*\\d)@@test-vin-anoniem.js@@het vangnet eist geen letter meer: een getal van 17 cijfers in een prompt wordt weggepoetst"
"worker.js@@        const sporen = await klantSporenWissen(env.LOGDB, emailVan[id]);@@        const sporen = null;@@test-klantsporen.js@@een verwijderd account laat zijn logregels en veldlabrecords met zijn e-mailadres staan"
"worker.js@@ OR INSTR(LOWER(\"JSON\"), LOWER(?)) > 0@@ OR ? IS NULL@@test-klantsporen.js@@een veldlabrecord met het adres alleen in het JSON-blob blijft na verwijderen staan"
"public/pidlane-demo.js@@      if (Array.isArray(l)) for (var i = l.length - 1; i >= 0; i--) if (l[i] && l[i].demo) l.splice(i, 1);@@      void 0;@@test-demozandbak.js@@demorapporten blijven na de demo in het overzicht — en gaan als eerdere rapporten mee naar de AI"
"public/pidlane-demo.js@@  demoMode=true; connected=true; dataStable=true;\n  plDemoAan();\n  _demoFoutcodes(!!(car@@  demoMode=true; connected=true; dataStable=true;\n  _demoFoutcodes(!!(car@@test-demozandbak.js@@de gewone demostart zet de zandbak niet aan"
"public/pidlane-demo.js@@    if(!ingelogd) setTimeout(()=>{ try{@@    if(false) setTimeout(()=>{ try{@@bproef-demozandbak.js@@een demo zonder login eindigt op een verbindscherm achter de login"
"public/pidlane-demo.js@@    : demoPIDsForFuel(vehicleInfo.brandstof||demoVin.brandstof, vehicleInfo.verbranding);@@    : demoPIDsForFuel('benzine');@@bproef-demozandbak.js@@elke demo-auto krijgt weer de sensoren van een benzine: lambdasondes op een diesel"
"public/pidlane-thuis.js@@c.foutcodes = new Set([].concat(s.codes.bevestigd || [], s.codes.permanent || [])).size;@@c.foutcodes = [].concat(s.codes.bevestigd || [], s.codes.permanent || []).length;@@bproef-demozandbak.js@@Home telt een bevestigde en permanente foutcode dubbel"
"public/pidlane-demo.js@@  _demoFoutcodes(!!(car && car.storing));@@@@bproef-demozandbak.js@@de uitlezing van de vorige demo-auto blijft staan bij de volgende"
# ── Zonder adapter (29-09-2026) ──
# De kenteken-check zegt dingen waar iemand op handelt. Een verkeerde kleur
# hier is geen cosmetiek: "verzekerd" op een onverzekerde auto, of "logisch"
# op een onlogische tellerstand, is een verkeerd koopadvies.
"public/pidlane-zonder.js@@    else if (nee(rij.wam_verzekerd)) r('🛡️', 'WAM-verzekerd', 'nee — volgens het RDW niet verzekerd', 'rood');@@    else if (nee(rij.wam_verzekerd)) r('🛡️', 'WAM-verzekerd', 'nee — volgens het RDW niet verzekerd', null);@@test-zonder.js@@een onverzekerde auto staat niet in het rood"
"public/pidlane-zonder.js@@r('⏱️', 'Tellerstand (NAP)'@@r('⏱️', 'Teller (NAP)'@@test-weten.js@@het NAP-oordeel heet anders en valt stil uit de kaart \"Wat we al weten\""
"public/pidlane-zonder.js@@      var onlog = /onlogisch/i.test(teller), logisch = !onlog && /logisch/i.test(teller);@@      var onlog = false, logisch = /logisch/i.test(teller);@@test-zonder.js@@een onlogische tellerstand wordt als logisch gelezen (\"onlogisch\" bevat \"logisch\")"
"public/pidlane-zonder.js@@    if (dagen <= 30) return { ernst: 'oranje'@@    if (dagen <= 3) return { ernst: 'oranje'@@test-zonder.js@@een APK die over drie weken verloopt, staat in het groen"
"public/pidlane-zonder.js@@    if (/^[0-9][0-9A-F]{3}$/.test(s)) s = 'P' + s;@@    void 0;@@test-zonder.js@@een foutcode zonder letter (0301, zoals op een werkbon) wordt niet gevonden"
"public/pidlane-zonder.js@@    if (st.verbonden) return [];@@    if (false) return [];@@test-zonder.js@@de kaart zonder adapter staat er ook als de auto verbonden is"
"public/pidlane-zonder.js@@    var onbekend = !info.desc || /^Onbekende code/.test(info.desc);@@    var onbekend = !info.desc;@@test-zonder.js@@een onbekende foutcode krijgt de standaardernst van dtcInfo als oordeel"
# ── PLWijzer: milieuklasse, kosten, klachtenwijzer, adapter (13-10-2026) ──
# "Past" is een uitspraak waar iemand op handelt: een adapter in de la. Een
# geschatte emissieklasse mag nooit als feit in beeld staan.
"public/pidlane-wijzer.js@@    var uitleg = ek.bron === 'schatting' && soort !== 'elektrisch' ? 'Emissieklasse geschat@@    var uitleg = false ? 'Emissieklasse geschat@@test-wijzer.js@@een uit het bouwjaar geschatte emissieklasse staat er als feit"
"public/pidlane-wijzer.js@@    if (el && d) return 'hybride-diesel';@@    if (false) return 'hybride-diesel';@@test-wijzer.js@@een diesel-hybride ontloopt de dieselzones"
"public/pidlane-wijzer.js@@    if (d >= grens) {@@    if (d > grens) {@@test-wijzer.js@@een auto van precies de OBD-plichtdatum heet \"waarschijnlijk\""
"public/pidlane-wijzer.js@@if (w) kwh = w / 1000; }@@if (w) kwh = w; }@@test-wijzer.js@@het stroomverbruik in Wh/km wordt als kWh/km gerekend: duizend keer te duur"
"public/pidlane-wijzer.js@@    if (s && st.gedaan.indexOf(id) < 0) O.verwerk(st, s, { w: w });@@    if (s) O.verwerk(st, s, { w: w });@@test-wijzer.js@@een dubbel antwoord in de klachtenwijzer telt twee keer mee"
"public/pidlane-wijzer.js@@    return top[1] + Math.ceil((kg - top[0]) / 100) * per100;@@    return top[1] + (kg - top[0]) / 100 * per100;@@test-wijzer.js@@de wegenbelasting rekent per kilo in plaats van per begonnen 100 kg: 1.001 kg kost bijna niets meer dan 1.000 (#505)"
"public/pidlane-wijzer.js@@    if (soort === 'diesel' || soort === 'hybride-diesel') basis += tarief(MRB.diesel, MRB.dieselPer100, kg);@@    if (soort === 'diesel' || soort === 'hybride-diesel') basis += tarief(MRB.diesel, MRB.dieselPer100, kg) * opc;@@test-wijzer.js@@de dieseltoeslag krijgt de opcenten van het rijksdeel erbij: een diesel lijkt ruim de helft duurder dan de wet zegt (#505)"
"public/pidlane-berekend.js@@const PRIJS_STANDAARD = { benzine:2.64,@@const PRIJS_STANDAARD = { benzine:1.95,@@test-wijzer.js@@de ritkosten rekenen met een oude benzineprijs terwijl de kosten per maand de nieuwe hebben (#505)"
"public/pidlane-zonder.js@@    var k = ['kenteken', 'klacht', 'lampje', 'foutcode'];@@    var k = ['kenteken', 'lampje', 'foutcode'];@@test-zonder.js@@de klachtenwijzer verdwijnt van de kaart zonder adapter"
# ── Herinneringen en de lampjesgids (29-09-2026) ──
# Een herinnering die op de verkeerde dag komt, dubbel, of vanuit de demo, is
# erger dan geen; een lampjesgids die bij rood "doorrijden" zegt, is gevaarlijk.
"public/pidlane-herinner.js@@    var nieuw = eerste ? [] : acties.filter(@@    var nieuw = acties.filter(@@test-herinner.js@@de eerste terugroepronde meldt acties die al jaren openstaan (#493)"
"public/pidlane-herinner.js@@    if (!res || !res.merk) return { telt: false@@    if (!res) return { telt: false@@test-herinner.js@@een mislukte RDW-opzoeking telt als eerste keer, en de dag erna is alles nieuw (#493)"
"public/pidlane-herinner.js@@    var nieuw = eerste ? [] : acties.filter(function (a) { return a.open && !set[a.referentiecode]; });@@    var nieuw = eerste ? [] : acties.filter(function (a) { return !set[a.referentiecode]; });@@test-herinner.js@@een afgehandelde terugroepactie geeft toch een melding (#493)"
"public/pidlane-herinner.js@@      if (allesGelukt) schrijf(OPSLAG.recallDag, vandaag);@@      schrijf(OPSLAG.recallDag, vandaag);@@test-herinner.js@@een mislukte terugroepronde telt als gedaan, en het kenteken wacht een dag extra (#493)"
"public/pidlane-herinner.js@@allowWhileIdle: true }, isExactNotification: false, extra: { sleutel: x.sleutel }@@allowWhileIdle: true }, extra: { sleutel: x.sleutel }@@test-herinner.js@@de plugin plant exact en opent bij elke start het scherm Alarmen en herinneringen"
"public/pidlane-herinner.js@@  var TREDEN = [30, 7, 0];@@  var TREDEN = [30, 7];@@test-herinner.js@@op de dag zelf komt er geen herinnering meer"
"public/pidlane-herinner.js@@        if (isNaN(d) || d.getTime() <= nu) return;@@        if (isNaN(d)) return;@@test-herinner.js@@herinneringen voor een datum die al voorbij is, worden toch ingepland"
"public/pidlane-herinner.js@@    if (mijn && mijn.kent && datum8(mijn.keuring) && !gehad[kent(mijn.kent)]) {@@    if (mijn && mijn.kent && datum8(mijn.keuring)) {@@test-herinner.js@@een kenteken dat ook in Mijn voertuigen staat, krijgt twee APK-herinneringen"
"public/pidlane-herinner.js@@    if (isDemo() || _bezig) return { gedaan: false, reden: isDemo() ? 'demo' : 'bezig' };@@    if (_bezig) return { gedaan: false, reden: 'bezig' };@@test-herinner.js@@de demo plant echte Android-meldingen voor een verzonnen auto"
"public/pidlane-herinner.js@@        if (perm && perm.display === 'granted') {\n          await LN.schedule({ notifications: p.map(@@        if (true) {\n          await LN.schedule({ notifications: p.map(@@test-herinner.js@@zonder toestemming wordt er toch ingepland (en Android gooit een fout die niemand ziet)"
"public/pidlane-herinner.js@@    return (h >>> 1) || 1;@@    return h | 0;@@test-herinner.js@@een melding-id kan negatief zijn: Android weigert hem"
# ── Foto van het dashboard (#492, 14-10-2026) ──
"public/pidlane-lampjes.js@@function (id) { if (bekend[id] && ids.indexOf(id) < 0 && ids.length < 3) ids.push(id); }@@function (id) { if (ids.indexOf(id) < 0 && ids.length < 3) ids.push(id); }@@test-lampjes.js@@een id dat de AI verzint, opent een lampje dat niet bestaat (#492)"
"public/pidlane-fuel.js@@    if(extra && extra.afbeelding && extra.afbeelding.data)@@    if(false)@@bproef-lampfoto.js@@de foto gaat niet mee naar de AI: hij kijkt naar niets en raadt (#492)"
"public/pidlane-lampjes.js@@      if (data.length > 230000) data = await verklein(bestand, 560, 0.6);\n@@      data = data + data + data;\n@@bproef-lampfoto.js@@een te grote foto gaat ongewijzigd naar de Worker, die hem weigert (#492)"
# ── Het onderhoudsschema van de AI (#490, 14-10-2026) ──
"public/pidlane-schema.js@@      if (!r || !naam[r.id] || gehad[r.id]) return;@@      if (!r || gehad[r.id]) return;@@test-schema.js@@een onderdeel dat de app niet kent, komt toch in het schema (#490)"
"public/pidlane-schema.js@@items.push({ id: r.id, naam: naam[r.id], km: geheel(r.km, 1000, 400000), mnd: geheel(r.mnd, 1, 240),@@items.push({ id: r.id, naam: naam[r.id], km: r.km, mnd: r.mnd,@@test-schema.js@@een onzinnig interval van de AI (3 km, 999 maanden) wordt overgenomen (#490)"
"public/pidlane-schema.js@@    var km = o.km && o.km <= 100000 ? o.km : null, mnd = o.mnd && o.mnd <= 60 ? o.mnd : null;@@    var km = o.km, mnd = o.mnd;@@test-schema.js@@overnemen stuurt een interval dat de Worker weigert (#490)"
"public/pidlane-inrichten.js@@    if (ctx.demo || ctx.hervat) return false;@@    if (ctx.demo) return false;@@test-inrichten.js@@de setup-wizard springt open bij een hervatting na een herlaad (04-11-2026)"
"public/pidlane-inrichten.js@@    if (id === 'adapter' || id === 'sensoren') return !!ctx.verbonden;@@    if (id === 'adapter' || id === 'sensoren') return true;@@test-inrichten.js@@de wizard vraagt een busmeting terwijl er geen adapter verbonden is (04-11-2026)"
"public/pidlane-inrichten.js@@    var v = schoonVin(o.vin); if (v) return OPSLAG + 'v' + v;@@    var v = '';@@test-inrichten.js@@de wizardstand hangt aan het kenteken, een tweede auto zonder kenteken erft hem (04-11-2026)"
"public/pidlane-inrichten.js@@      if (dt > 0 && dt <= LEER_DT_MAX) st.rijMs += dt;@@      if (dt > 0) st.rijMs += dt;@@test-inrichten.js@@de leerrit telt de tijd met de app op de achtergrond mee (04-11-2026)"
# ── Bekende kwalen per motor en bouwjaar (#491, 14-10-2026) ──
"public/pidlane-motortype.js@@  const binnen=(r,w)=>!r||w==null||(w>=r[0]&&(r[1]==null||w<=r[1]));@@  const binnen=(r,w)=>!r||w==null||(w>=r[0]);@@test-autokennis.js@@een zwak punt van tot 2013 geldt ook voor een auto van 2016 (#491)"
"public/pidlane-motortype.js@@  const binnen=(r,w)=>!r||w==null||(@@  const binnen=(r,w)=>!r||(@@test-autokennis.js@@een onbekende cilinderinhoud verbergt een bekend probleem in plaats van het voorbehoud te tonen (#491)"
"public/pidlane-motortype.js@@  const tekst=p=>p.t+(((p.cc&&!cc)||(p.jaar&&!jaar))?@@  const tekst=p=>p.t+(((p.jaar&&!jaar))?@@test-autokennis.js@@het voorbehoud \"bij sommige motoren\" valt weg als alleen het bouwjaar bekend is (#491)"
"public/pidlane-motortype.js@@    .filter(p=>(!fuelClass||!p.bs||p.bs===fuelClass)&&@@    .filter(p=>@@test-autokennis.js@@een benzineauto krijgt de dieseltip weer (SkyActiv-D, roetfilter)"
"public/pidlane-lampjes.js@@  var GROEN = { cruise: 1, mist: 1 };@@  var GROEN = {};@@test-lampjes.js@@cruisecontrol en mistlicht worden blauw getekend, terwijl ze in de auto groen zijn (#495)"
"public/pidlane-lampjes.js@@  handrem: '<circle@@  parkeer: '<circle@@test-lampjes.js@@een lampje zonder pictogram, of een pictogram zonder lampje (#495)"
"public/pidlane-lampjes.js@@    return '<svg class=\"pll-svg\" viewBox=\"0 0 48 48\" width@@    return '<svg class=\"pll-svg\" width@@test-lampjes.js@@het pictogram verliest zijn viewBox en tekent op de verkeerde schaal (#495)"
"public/pidlane-lampjes.js@@      doorrijden: 'nee', obd: null, zoek: 'olie oliepeil smering kannetje' },@@      doorrijden: 'voorzichtig', obd: null, zoek: 'olie oliepeil smering kannetje' },@@test-lampjes.js@@bij het oliedruklampje zegt de gids dat je voorzichtig door kunt rijden"
"public/pidlane-lampjes.js@@      doorrijden: 'nadat', obd: null, zoek: 'gordel riem piepen' },@@      doorrijden: 'ja', obd: null, zoek: 'gordel riem piepen' },@@test-lampjes.js@@een rood lampje zegt \"je kunt doorrijden\""
"public/pidlane-lampjes.js@@      return (l.naam + ' ' + l.vorm + ' ' + (l.zoek || '')).toLowerCase().indexOf(t) >= 0;@@      return l.naam.toLowerCase().indexOf(t) >= 0;@@test-lampjes.js@@zoeken op wat je ziet (schildpad, spiraaltje) vindt niets meer"
".github/workflows/build-apk.yml@@<uses-permission android:name=\"android.permission.SCHEDULE_EXACT_ALARM\" tools:node=\"remove\" />'@@'@@test-privacydekking.js@@de bundel vraagt SCHEDULE_EXACT_ALARM, een permissie die Play alleen wekker- en agenda-apps toestaat"
# ── de SPP-plugin laat geen draaiende leesdraden achter (#352, 30-09-2026) ──
# Een mislukte verbindpoging kostte een processorkern tot de app herstartte.
# De patch, zijn schakelaar voor de proef, en de proef die de bus bewerkt
# zonder dat de app het voor een storing aanziet.
"plspppatch.js@@if (!connection.verbonden())@@if (false)@@test-spppatch.js@@een mislukte poging komt als verbinding in de lijst en krijgt een draad — alleen de nieuwe lus houdt hem dan nog tegen"
"plspppatch.js@@private static volatile boolean PATCH_AAN = true;@@private static volatile boolean PATCH_AAN = false;@@test-spppatch.js@@de patch zit in de APK maar staat standaard uit"
"plspppatch.js@@oudGedrag || (status == ConnectionStatus.CONNECTED && !isInterrupted())@@oudGedrag || true@@test-spppatch.js@@de leesdraad stopt niet meer na disconnect(): de lege lus is terug, alleen later"
"public/pidlane-sppproef.js@@    if (_verbonden() && window.PLScanSlot) {@@    if (false) {@@test-sppproef.js@@de nep-connect blokkeert de plugindraad buiten het busslot: de pollus ziet zes lege antwoorden en herverbindt"
"public/pidlane-sppproef.js@@    if (!p.patch) _markeer(@@    if (false) _markeer(@@test-sppproef.js@@na een nabootsing zonder patch weet de app niet dat de bus aangetast is — het drift-oordeel geeft FOUT op de proef"
"public/pidlane-sppproef.js@@      if (erbij !== null && erbij > 0) { r.staat = 'FOUT';@@      if (erbij !== null && erbij > 0) { r.staat = 'OK';@@test-sppproef.js@@een patch-APK die toch een draad achterlaat heet in orde"
"public/pidlane-sppproef.js@@    const heeftPatch = !!(patch && patch.patch && patch.aan !== false);@@    const heeftPatch = !!(patch && patch.patch);@@test-sppproef.js@@een patch die voor de proef uitstaat telt als patch: de A/B-proef oordeelt verkeerd om"
"public/pidlane-adapter.js@@    if (g.proef) return@@    if (false) return@@test-adapterpaneel.js@@de oploop door de SPP-proef telt als de drift van #302"
".github/workflows/build-apk.yml@@(PLDradenPlugin.class)@@(PLDraden.class)@@test-nativeschil.js@@de draadmeting wordt niet geregistreerd: Capacitor.Plugins.PLDraden bestaat niet in de APK"
".github/workflows/build-apk.yml@@run: node plspppatch.js node_modules/@ascentio-it/capacitor-bluetooth-serial@@run: echo overgeslagen@@test-nativeschil.js@@de APK wordt gebouwd zonder de SPP-patch, zonder dat iets rood wordt"
# ── een meetopdracht over de app zelf, en twee schermfouten (#352, 30-09-2026) ──
"public/pidlane-sppproef.js@@      _volle.push({ t: Date.now(), patch: !!patch.patch, aan: !!(patch.patch && patch.aan !== false),@@      _volle.push({ t: Date.now(), patch: !!patch.patch, aan: !!patch.patch,@@test-sppproef.js@@een volle proef met de patch uit telt als proef met de patch aan: de tegenproef verdwijnt uit de meetopdracht"
"public/pidlane-stijl.css@@.g-vol .srRegel, .g-vol .srAanvraag, .g-vol .srMeet { display:flex; flex-wrap:wrap;@@.g-vol .srRegel, .g-vol .srAanvraag, .g-vol .srMeet { display:flex;@@bproef-regelruimte.js@@de knoppen van een rapport staan weer naast de titel, en op een telefoon met grote tekst valt alles over elkaar"
"public/pidlane-fuel.js@@const kleur={green:'groen',amber:'oranje',red:'rood'}[vd.dataset.s]||''@@const kleur='groen'@@bproef-aanvraag.js@@een AI-rapport met \"niet rijden\" krijgt een groene ring"
"public/pidlane-stijl.css@@.g-vol .srAanvraag .srTekst { flex-basis:15em;@@.g-vol .srAanvraag .srTekst { min-width:20em;@@bproef-aanvraag.js@@met 125% tekst loopt Rapport aanvragen uit beeld"
"public/pidlane-garage.js@@    h += tekenMeekijk();\n@@@@bproef-meekijk.js@@de klant kan nergens een meekijkcode maken of intrekken"
"public/pidlane-garage.js@@      if (k && (!_wasKlant || wie() !== _wasWie)) {@@      if (k && !_wasKlant) {@@bproef-garage.js@@wie van beheer naar klant wisselt zonder uit te loggen, ziet de auto's van beheer"
"public/pidlane-garage.js@@return r === 'klant' || r === 'admin'; }@@return r === 'klant'; }@@bproef-garage.js@@een beheerder ziet Mijn voertuigen weer niet"
"public/pidlane-garage.js@@    if (v) { _st.tab = 'sensoren'; _st.sens = null; _st.sensSubNa = sub || null; teken(); }@@@@bproef-garage.js@@de knop Eigen in de sensorkeuzelijst opent het overzicht in plaats van Sensoren (#474)"
"public/pidlane-garage.js@@    if (k.length >= 4 && !al) v.kenteken = k;@@@@test-garage.js@@Voertuig toevoegen vraagt het kenteken van de verbinding opnieuw (#476)"
"public/pidlane-garage.js@@      _st.voorinvul = voorinvulNieuw(vanVerbinding ? _st.onbekend : null, ken, voertuigen(true));@@      _st.voorinvul = voorinvulNieuw(vanVerbinding ? _st.onbekend : null, '', voertuigen(true));@@bproef-garage.js@@het formulier leest het kenteken van de verbinding niet (#476)"
"public/pidlane-garage.js@@    if (tw && heeft(tw)) return { groep: 'dubbel'@@    if (tw) return { groep: 'dubbel'@@test-garage.js@@een code heet dubbel ook als de auto de standaard-PID niet geeft (22057D zonder 0146)"
"public/pidlane-garage.js@@    var m = /^22F4([0-9A-F]{2})$/i.exec(b.code || '');@@    var m = null;@@test-garage.js@@22F4xx wordt niet meer als spiegel van 01xx herkend"
"public/pidlane-garage.js@@      g[k].sort(function (x, y) { return (y.s.waarde - x.s.waarde) || @@      g[k].sort(function (x, y) { return @@test-garage.js@@weergave staat niet meer op toegevoegde waarde"
"public/pidlane-garage.js@@      if (ls && (ls.niveau === 'fout' || ls.niveau === 'letop'))@@      if (ls && ls.niveau !== 'ok')@@test-garage.js@@de garagestatus kleurt oranje op een laadspanning die niet te beoordelen is"
"public/pidlane-garage.js@@      return K ? raak(K.laadspanning(r.min_accu, 1000, { prof: prof, laad: ls ? { staat: ls, tekst: '' } : null })) : r.min_accu < 13.0;@@      return K ? raak(K.laadspanning(r.min_accu, 1000, { prof: prof, laad: null })) : r.min_accu < 13.0;@@test-garage.js@@het ritadvies vergeet wat de auto zelf over het laden zei"
"public/pidlane-garage.js@@      return K ? raak(K.koelwater(r.max_koelwater, { prof: prof })) : r.max_koelwater >= 105;@@      return r.max_koelwater >= 105;@@test-garage.js@@het ritadvies meldt 109 °C op een Golf weer als te heet"
"public/pidlane-meekijk.js@@    if (!(typeof isAdmin === 'function' && isAdmin())) { melding('Meekijken is er voor beheerders'); return; }@@@@bproef-meekijk.js@@een klant opent het beheervenster voor de voertuigen van anderen"
"public/pidlane-meekijk.js@@    _st = { code: '', data: null, fout: '', bezig: false, form: null };\n  }\n\n  function waarde@@  }\n\n  function waarde@@bproef-meekijk.js@@na sluiten staan de voertuigen van de vorige klant er nog"
# ── het anker van de BT-log na een herlaad (30-09-2026) ──
"public/pidlane-btflow.js@@Object.assign({},e,{vorige:true})@@Object.assign({},e)@@test-btlogcap.js@@teruggezette regels zijn niet meer herkenbaar: na een herlaad houdt het anker weer de vorige sessie vast en valt de VIN weg"
"public/pidlane-btflow.js@@const eigen=log.filter(r=>r && !r.vorige && !r.cap);@@const eigen=log.filter(r=>r && !r.cap);@@test-btlogcap.js@@de cap telt de vorige sessie mee als eigen regels: het anker is weer het pollverkeer van vóór de herlaad"
"public/pidlane-adapterkeur.js@@        if (b.length && b.some((x) => x !== plus8(leeg))) vals++; else goed++;@@        goed++;@@test-adapterkeur.js@@een adapter die ATSH negeert heet volledig: overal weer het antwoord van de motor (#786)"
"public/pidlane-adapterkeur.js@@          if (door && dicht) { K.filter = soort; break; }@@          if (door) { K.filter = soort; break; }@@test-adapterkeur.js@@een filter dat OK zegt en niets doet geldt als werkend"
"public/pidlane-adapterkeur.js@@            if ((await wie()).length) { K.wis = w; open = true; break; }@@            K.wis = w; open = true; break;@@test-adapterkeur.js@@een filter dat niet weg wil blijft staan: na de keuring is de motor stil"
"public/pidlane-adapterkeur.js@@      if (antwoordt(p3) && heeft(p3, 1)) K.lang = true;@@      if (antwoordt(p3) && frames(p3) >= 2) K.lang = true;@@test-adapterkeur.js@@twee losse eerste frames gelden als een compleet lang antwoord"
"public/pidlane-adapterkeur.js@@    if (!opnieuw && oud && oud.v === VERSIE) {@@    if (false) {@@test-adapterkeur.js@@elke verbinding keurt de adapter opnieuw: seconden langer verbinden"
"public/pidlane-adapterkeur.js@@    window._plScanActief = scan || 'adapterkeur';@@@@test-adapterkeur.js@@de keuring laat de verbinding als slecht of dood tellen"
"public/pidlane-adapterkeur.js@@    if (!opnieuw && oud && oud.mislukt >= MAX_MISLUKT)@@    if (false)@@test-adapterkeur.js@@een adapter die niet te keuren is kost elke verbinding opnieuw seconden"
"public/pidlane-adapterkeur.js@@      if (!van.length) return null; @@      @@test-adapterkeur.js@@een slapende auto geeft een afgekeurde adapter"
"public/pidlane-uitgebreid.js@@      w.filter = true;@@@@test-adapterkeur.js@@22402B vraagt elke keer eerst mis, drie vragen per meting (#786)"
"public/pidlane-uitgebreid.js@@      if (!zetten.length || String(r@@      if (true || String(r@@test-adapterkeur.js@@een bewezen sensor valt weg zodra een ander apparaat eerst antwoordt (22402B, 23-12)"
"public/pidlane-adapterkeur.js@@    if (K.adres === false && !K.filter && !K.rond) return false;@@    if (K.adres === false) return false;@@test-adapterkeur.js@@de app zegt weer dat een kloon geen banden kan terwijl het filter ze doorlaat"
"public/pidlane-uds.js@@    if (res.rond) r.push(ROND);@@@@test-adapterkeur.js@@een stil stuurapparaat via de omweg leest als geen codes"
"public/pidlane-uitgebreid.js@@    if (van.length && van.every(a => a === rx)) {@@    if (van.length) {@@test-adapterkeur.js@@een getal van de motor gaat door voor bandenspanning"
"public/pidlane-uitgebreid.js@@    if (keur && keur.zonderAdres()) return rondvraag(code, cmd, ecu, keur);@@    if (keur && keur.zonderAdres()) return 'NO DATA';@@test-adapterkeur.js@@een kloon zonder ATSH verliest ook de motorwaarden (keuring 1)"
"public/pidlane-uitgebreid.js@@    if (w.mis >= 2) return 'NO DATA';@@@@test-adapterkeur.js@@een onleesbare code blijft de bus bezetten"
"public/pidlane-uitgebreid.js@@(d.tempo === 'opverzoek' || rondVan(c).mis >= 2)@@(d.tempo === 'opverzoek')@@test-adapterkeur.js@@een onleesbare code blijft in de meting en drukt de datakwaliteit"
"public/pidlane-adapterkeur.js@@      for (const vorm of Object.keys(SH)) {@@      for (const vorm of ['kort']) {@@test-adapterkeur.js@@een kloon die alleen ATSH000720 begrijpt wordt afgekeurd"
"public/pidlane-uds.js@@    if (keuring() && keuring().kan('apparaten') === false) {@@    if (false) {@@test-adapterkeur.js@@Alle stuurapparaten leest via een adapter die alleen de motor bereikt"
"public/pidlane-adapter.js@@      _keurBlok() +@@@@bproef-adapterpaneel.js@@het paneel zegt niet wat deze adapter kan"
"public/pidlane-btflow.js@@    if(BTLOG_VERKEER.test(msg)) continue;@@    continue;@@test-btlogcap.js@@bij het afkappen valt alles uit het midden weg: na vijf minuten rijden is de uitkomst van de banden en de stuurapparaten uit het logboek (#786)"
"public/pidlane-btflow.js@@    if(per[soort]<=BTLOG_SOORT) uit.push(midden[i]);@@    uit.push(midden[i]);@@test-btlogcap.js@@een foutmelding die zich honderden keren herhaalt verdringt de uitkomst van de banden alsnog"
"public/pidlane-btflow.js@@{ts:eind.ts||ts,t:eind.t||Date.now(),msg@@{ts,t:Date.now(),msg@@test-btlogcap.js@@de markering van het gat staat in het logboek tussen de nieuwste regels in plaats van bij het gat"
"public/pidlane-bt.js@@  return /^AT/i.test(cmd) && @@  return false && @@test-sppevents.js@@een kloon die een AT-commando weigert staat in het logboek als gewoon klaar"
"public/pidlane-banden.js@@' gaven antwoord — ' + rauw.join(' '), goed ?@@' gaven antwoord', goed ?@@test-banden.js@@het logboek zegt 0 van 8 banden, maar niet wat de adapter antwoordde"
"public/pidlane-btflow.js@@  stand.weg+=eigen.length-kop.length-meld.length-staart.length;@@  stand.weg=eigen.length-kop.length-meld.length-staart.length;@@test-btlogcap.js@@de markering telt alleen de laatste ronde: \"301 regels weggelaten\" na tien minuten pollen"
# ── de accountstatus bij stand, elke keer vers uit D1 (#327, 01-10-2026) ──
# Hier stonden drie mutaties op de bewaartijd van PR #380; die is dezelfde
# dag weer weggehaald toen de klantentabel naar D1 ging.
"worker.js@@        if (pr) return json({ ok: false, error: pr.bericht, code: pr.code }, pr.status);\n        if (ak && ak.versie === \"verwijderd\") {@@        if (ak && ak.versie === \"verwijderd\") {@@test-klantstatus.js@@een geblokkeerde klant ziet gewoon zijn voertuigen: stand kijkt niet meer naar de status"
"worker.js@@  return await atZoek(env, \"klanten\", \"Email\", String(email || \"\").trim(), { lower: true });@@  return await atZoek(env, \"klanten\", \"Email\", String(email || \"\").trim());@@test-klantstatus.js@@een klant die zich met hoofdletters registreerde, wordt niet meer gevonden"
# ── AppConfig in D1, één keer overgezet (#327, 01-10-2026) ──
"worker.js@@  if (await db.prepare(\"SELECT 1 AS j FROM d1_overzet WHERE naam = 'appconfig'\").first()) return db;@@@@test-appconfig.js@@elke opstart leest AppConfig weer uit Airtable, ook na de overzet"
"worker.js@@      if (f.Key) rijen.push([String(f.Key), JSON.stringify(f.Value ?? \"\"),@@      if (f.Key) rijen.push([String(f.Key), String(f.Value ?? \"\"),@@test-appconfig.js@@een vinkje uit Airtable komt als tekst \"false\" terug, en dat leest de app als waar"
"worker.js@@    if (!r.ok) throw new Error(\"airtable_config_\" + r.status);@@@@test-appconfig.js@@een mislukte overzet wordt als gelukt genoteerd: de tabel blijft voorgoed leeg"
"worker.js@@    offset = d.offset || \"\";\n  } while (offset);\n  const nu@@    offset = \"\";\n  } while (offset);\n  const nu@@test-appconfig.js@@de tweede pagina uit Airtable valt weg bij de overzet"
# ── de D1-laag voor de rest van Airtable (#327, 01-10-2026) ──
"worker.js@@D1_TABELLEN.veldlab.velden[k])))];\n  if (onbekend.length) return json(@@D1_TABELLEN.veldlab.velden[k])))];\n  if (false) return json(@@test-veldlabroute.js@@een batch met één fout veld wordt half weggeschreven en komt bij de volgende poging dubbel"
"worker.js@@      gemaakt.push(await atUpsert(env, \"referentie\", \"RefID\", r2.fields));@@      gemaakt.push(await atMaak(env, \"referentie\", r2.fields));@@test-veldlabroute.js@@referentie maakt bij elke bevestiging een nieuwe rij in plaats van de oude bij te werken"
"worker.js@@  if (def && def.recId) return /^rec[A-Za-z0-9]{14}$/.test(String(v)) ? String(v) : null;@@  if (def && def.recId) return String(v);@@test-adminbron.js@@een willekeurige tekst gaat als id de WHERE in bij wissen in beheer"
"worker.js@@    offset = d.offset || \"\";\n  } while (offset);\n  const velden@@    offset = \"\";\n  } while (offset);\n  const velden@@test-d1laag.js@@bij de overzet van Klanten valt alles na de eerste honderd weg"
"worker.js@@    if (!al && env.AIRTABLE_TOKEN) await d1Overzet(env, db, sleutel, def);@@    if (env.AIRTABLE_TOKEN) await d1Overzet(env, db, sleutel, def);@@test-d1laag.js@@elke nieuwe isolate leest de hele Airtable-tabel opnieuw, ook na de overzet"
"worker.js@@    if (!r.ok) throw new Error(\`airtable_overzet_\${sleutel}_\${r.status}\`);@@@@test-d1laag.js@@een mislukte overzet wordt genoteerd als gelukt: de klantentabel blijft voorgoed leeg"
"worker.js@@    if (!r || !r.meta || !r.meta.changes) throw new Error(\`d1_niet_gevonden_\${def.d1}_\${id}\`);@@@@test-d1laag.js@@een saldowijziging op een klant die niet bestaat zegt gelukt"
"worker.js@@  if (soort === \"b\") return v === 1 || v === true;@@  if (soort === \"b\") return v === 1 || v === true || undefined;@@test-d1laag.js@@een uitgezet vinkje komt weer als \"geen veld\" terug, zoals bij Airtable, en uitzetten doet niets"
"worker.js@@  if (!Object.prototype.hasOwnProperty.call(def.velden, veld)) throw@@  if (false) throw@@test-d1laag.js@@een onbekend veld gaat ongezien als kolomnaam de SQL in"

"worker.js@@omschrijving = COALESCE(excluded.omschrijving, app_config.omschrijving)@@omschrijving = excluded.omschrijving@@test-appconfig.js@@opslaan in beheer zonder omschrijving wist de omschrijving"
# ── het element #btLog blijft begrensd (#302, 01-10-2026) ──
"public/pidlane-btflow.js@@logEl.appendChild(line); btLogDomAfkappen(logEl); @@logEl.appendChild(line); @@test-btlogdom.js@@het element #btLog groeit weer met elke regel mee: na tien minuten pollen kost elke btDiag 10 ms op de hoofddraad"
"public/pidlane-btflow.js@@  let weg=el.childElementCount-BTLOG_DOM;@@  let weg=0;@@test-btlogdom.js@@de afkapping staat erin maar haalt nooit iets weg"
# ── de snelheidsproef, stap voor stap (30-09-2026) ──
"public/pidlane-snelproef.js@@    if (nr !== verwacht) {@@    if (false) {@@test-snelproef.js@@een stap die niet aan de beurt is meet toch: stap 3 vóór stap 1 vergelijkt met niets"
"public/pidlane-snelproef.js@@      _zetPoll(was);\n      _zetStand('leesmanier terugzetten…');@@      _zetStand('leesmanier terugzetten…');@@test-snelproef.js@@na stap 3 blijft de app op de proefstand lezen, zonder dat iemand het weet"
"public/pidlane-snelproef.js@@    if (stap.actie === 'herstart' && !(await _herstartGezien())) {@@    if (false) {@@test-snelproef.js@@stap 6 telt zonder herstart: de uitslag zegt dat een herstart hielp terwijl er niets herstart is"
"public/pidlane-snelproef.js@@    window._lastSppReconnect = Date.now();\n    connected = false;@@    connected = false;@@test-snelproef.js@@de bewaker van de socket herverbindt mee tijdens het verversen: twee verbindingen door elkaar"
"public/pidlane-snelproef.js@@      try { await spp.disconnect({ address: adres }); }@@      try { }@@test-snelproef.js@@stap 2 opent een nieuwe socket zonder de oude te sluiten — dat is het pad van 01:11, geen verse verbinding"
"public/pidlane-snelproef.js@@    if (snel && ervoor > DOEL_MS) return@@    if (snel) return@@test-snelproef.js@@elke stap na de oplossing zegt ook \"dit hielp\": de uitslag wijst de verkeerde ingreep aan"
"public/pidlane-snelproef.js@@    if (typeof m.atrv === 'number') return m.atrv;\n    if (typeof m.ms === 'number') return m.ms;@@    if (typeof m.ms === 'number') return m.ms;\n    if (typeof m.atrv === 'number') return m.atrv;@@test-snelproef.js@@de tijd per groepsverzoek gaat voor de ATRV: een snelle adapter met een drukke bus heet traag"
"public/pidlane-snelproef.js@@    const rt = _rt(m);\n    if (rt === null)@@    const rt = (m && m.perSec >= 10) ? 1 : 999;\n    if (rt === null)@@test-snelproef.js@@het oordeel gaat weer over verzoeken/s: 9,7/s bij 54 ms heet traag, en een tempowissel heet een oplossing"
# ── een socket die nog openstaat eerst dicht (30-09-2026) ──
"public/pidlane-bt.js@@  await sppOudeSluiten(spp, address);\n  await spp.connect({ address });@@  await spp.connect({ address });@@test-sppoudsluiten.js@@na een herlaad verbindt de app over een socket heen die nog openstaat: de MX+ weigert tot iemand op zijn knop drukt"
"public/pidlane-bt.js@@  if(!(c && (c.connected===true || c.isConnected===true))) return false;@@  if(c===false) return false;@@test-sppoudsluiten.js@@een onduidelijk antwoord van isConnected telt als open: de app sluit op een gok een verbinding die er niet is"
# ── versnelling: N alleen als het zeker is, de meter alleen een zeker cijfer (30-09-2026) ──
"public/pidlane-gear.js@@        doel = this._neutraal(r, p.rpm) ? 'N' : undefined;@@        doel = this._match(r) ? undefined : 'N';@@test-gear.js@@bij optrekken rond 1000 tpm staat er weer N terwijl je gas geeft"
"public/pidlane-gear.js@@    if (w===null || this.afwijking || !this.nummeringZeker()) return null;@@    if (w===null) return null;@@test-gear.js@@de meter toont een versnelling die bij afwijking of onzekere nummering niet klopt"
"public/pidlane-visueel.js@@window.PLGear.toonbaar() : null; }@@window.PLGear.waarde() : null; }@@bproef-visueel.js@@de meter vraagt weer waarde(): een onzeker cijfer in plaats van het embleem"
# ── live-acties onder de meter, bandenlampje rechtsonder (30-09-2026) ──
"public/pidlane.css@@.vis-lamp-banden { position:absolute; right:0; bottom:0; z-index:1; pointer-events:auto;@@.vis-lamp-banden { pointer-events:auto;@@bproef-banden.js@@het bandenlampje staat niet meer rechtsonder in de hoek van de meter"
# ── Slim visueel volgens #371 (30-09-2026): rijen, acculampje, autootje ──
"public/pidlane-visueel.js@@    if(x.soort==='boog' ? boogSchaal(kz, def) : getalKan(kz, def)) k.push(kz);@@    k.push(kz);@@test-visueel.js@@een gekozen tekst-PID of sensor zonder bereik komt toch op een boog"
"public/pidlane-visueel.js@@    return (alle || !!(def && def.eigen)) && getalKan(d.pid, def) && !boogSchaal(d.pid, def);@@    return false;@@test-visueel.js@@een eigen sensor zonder schaal valt stil van de boog af, zonder reden erbij (#472)"
"public/pidlane-visueel.js@@  ketens.push([ACCU_PID]);@@@@test-visueel.js@@Slim visueel zet de accuspanning niet meer aan, en het acculampje blijft leeg"
"public/pidlane-visueel.js@@  const vSt=plekOordeel('accu', extra.volt, null, extra.rpm);@@  const vSt=plekOordeel('accu', extra.volt, null);@@test-visueel.js@@het acculampje ziet niet meer dat een draaiende dynamo niet laadt"
"public/pidlane-visueel.js@@  } else if(volt){@@  } else if(volt && m){@@test-visueel.js@@het acculampje brandt alleen als er ook een motoroordeel is: zonder PLAandrijving geen spanning"
"public/pidlane-banden.js@@      uit[p] = (!st || st.ernst === 'geen' || !d || d.waarde === null || d.oud) ? 'geen' : w.ernst;@@      uit[p] = w ? w.ernst : 'geen';@@test-banden.js@@het autootje kleurt een band van een kwartier geleden groen"
"public/pidlane-pidzoek.js@@    if (bytes.every(function (b) { return b === 0xFF; })) return@@    if (false) return@@test-pidzoek.js@@een antwoord van alleen FF (sensor niet beschikbaar) wordt als werkende sensor voorgesteld"
"public/pidlane-pidzoek.js@@        if (p.ok && o.stem) await stem(o, c, 'werkt');@@        if (o.stem) await stem(o, c, 'werkt');@@test-pidzoek.js@@een code met een onmogelijke waarde krijgt in de bibliotheek een werkt-stem voor iedereen met dit model"
"public/pidlane-pidzoek.js@@    if (u === '°C' && w <= -40) return@@    if (false) return@@test-pidzoek.js@@een ontbrekende temperatuursensor (−40 °C) wordt voorgesteld"
# De voorselectie op ROL (#675): wat het bandenvenster, de laadregeling en de
# slipanalyse lezen, moet opgenomen zijn — anders blijven ze na de wizard leeg.
"public/pidlane-pidzoek.js@@    (groepen.banden || []).forEach(function (r) { erbij(r.b); });\n@@@@test-pidzoek.js@@de wizard vinkt de banden weer niet aan: het bandenvenster blijft leeg (#675)"
"public/pidlane-pidzoek.js@@    LAAD_ROL.forEach(function (rol) { if (laad[rol] && plek > 0 && erbij(laad[rol])) plek--; });\n@@@@test-pidzoek.js@@de gevraagde laadspanning wordt niet meer aangevinkt: de laadregeling valt terug op de vaste grens (#675)"
"public/pidlane-pidzoek.js@@    if (vier.every(Boolean) && plek >= 4)@@    if (plek >= 4)@@test-pidzoek.js@@een halve set wielen wordt aangevinkt: wielCodes() geeft null en de plekken zijn weg (#675)"
"public/pidlane-pidzoek.js@@  function tempo(laadrol) { return laadrol === 'leeftijd' ? 'minuut' :@@  function tempo(laadrol) { return laadrol === 'leeftijd' ? '' :@@test-pidzoek.js@@de acculeeftijd gaat weer elke 2 s de bus op (#675)"
"public/pidlane-garage.js@@laad: rol || wiel ? null : laadVan(b) });@@laad: null });@@bproef-wizard.js@@de garage geeft de laadrol niet meer door aan de voorselectie: in de echte app vinkt de wizard de laadregeling weer niet aan (#675)"
"public/pidlane-survey2.js@@    if (b[0] >= 2 && over >= 0 && (over <= 6 || b[1 + b[0] * 2] === 0x49)) b = b.slice(1, 1 + b[0] * 2);@@    if (over === 0) b = b.slice(1);@@test-survey2.js@@IUPR knipt weer op de lengte: met ISO-TP-opvulling geeft de echte Auris 5120 ritten (#587)"
"public/pidlane-survey2.js@@    if (b[0] >= 2 && over >= 0 && (over <= 6 || b[1 + b[0] * 2] === 0x49)) b = b.slice(1, 1 + b[0] * 2);@@@@test-survey2.js@@de telbyte van IUPR wordt als teller gelezen: elke monitor schuift een plek op"
"public/pidlane-survey2.js@@      if (!d || d.st !== 'ok' || typeof d.val !== 'number') return false;@@      if (!d || typeof d.val !== 'number') return false;@@test-survey2.js@@een PID die NO DATA gaf telt mee als plaatshouder"
"public/pidlane-survey2.js@@      : rij('Mode 06', !m6.aantalTests ? '✗' : m6.aantalGezakt ? '~' : '✓'@@      : rij('Mode 06', m6.aantalGezakt ? '~' : '✓'@@test-survey2.js@@een auto zonder één monitortest krijgt een vinkje bij mode 06 in de campagnetabel"
"public/pidlane.css@@body.pl-visueel #plLiveWaak, body.pl-visueel #plLiveRec { display:none !important; }@@@@bproef-visueel.js@@Bewaken en Opnemen staan weer onder Slim visueel, naast de waakronde en de recorder in het vak"
# ── helling en G-kracht op één scherm (06-10-2026) ──
"public/pidlane-visprofiel.js@@    '<div class=\"vpf-tel-zij\"><div class=\"vpf-tel-hz\">'+htmlHorizon(p, ind, 'hz-', false)@@    '<div class=\"vpf-tel-zij\"><div class=\"vpf-tel-hz\">'+htmlHorizon(p, ind, '', false)@@test-visprofiel.js@@de horizon en de autootjes delen hun element-id's: de horizon beweegt niet en een autootje draait verkeerd"
"public/pidlane-visprofiel.js@@  try{ let v=localStorage.getItem(SLEUTEL); if(v===_gezet && geldig(v)) return v; if(OUD_PROFIEL[v]) v=OUD_PROFIEL[v];@@  try{ let v=localStorage.getItem(SLEUTEL); if(v===_gezet && geldig(v)) return v;@@test-visprofiel.js@@wie een van de oude telemetrieschermen gekozen had, valt terug op Basis"
# ── het emissiescherm is donker (06-10-2026) ──
"public/pidlane.css@@.vpf-licht { background:#02030a;@@.vpf-licht { background:#f7f8fb;@@test-visprofiel.js@@het emissiescherm is weer wit en verblindt 's avonds in de auto"
"public/pidlane.css@@.wz-body:has(+ .wz-foot:empty){ padding-bottom:calc(24px + var(--pl-sab, 0px)); }@@@@bproef-onderzoek.js@@de laatste keuze van de wizard verdwijnt weer achter de Android-knoppen"
# ── nooit een VIN als voertuignaam rechtsboven (06-10-2026) ──
"public/pidlane-uihelpers.js@@  el.dataset.naam = t ? (sysNaam(t, merk, vi.model) || 'Voertuig') : '';@@  el.dataset.naam = t||'';@@test-nav.js@@showVtag bewaart een VIN als naam: rechtsboven staan 17 tekens in plaats van de auto"
# ── het acculampje flitst niet meer weg bij een oude spanning (06-10-2026) ──
"public/pidlane-visueel.js@@  return { v:pidVals[pid], oud:isOud(pid, nu) };@@  return isOud(pid, nu) ? null : { v:pidVals[pid], oud:false };@@test-visueel.js@@een oude accuspanning gooit het lampje weg: de accu flitst weg tot de volgende meting"
"public/pidlane-visueel.js@@soort:'accu '+vSt+(extra.voltOud ? ' oud' : ''),@@soort:'accu '+vSt,@@test-visueel.js@@een oude accuspanning staat er even fel als een verse"
# ── G-cirkel: zij-G volgt het gevoel, piekballetje (#407) ──
"public/pidlane-visprofiel.js@@function gPunt(x, y){ return { cx:(100-x*80)@@function gPunt(x, y){ return { cx:(100+x*80)@@test-visprofiel.js@@rechts sturen zet de stip weer rechts, tegen het gevoel in"
"public/pidlane-visprofiel.js@@  if(!piek || t-piek.t > G_PIEK_MS || Math.hypot(x, y) >= Math.hypot(piek.x, piek.y)) return@@  if(true) return@@test-visprofiel.js@@het piekballetje volgt gewoon de stip: een hard remmoment is na het loslaten al weg"
"public/pidlane-visprofiel.js@@  if(!piek || t-piek.t > G_PIEK_MS ||@@  if(!piek ||@@test-visprofiel.js@@het piekballetje blijft eeuwig op de hardste rem van de rit staan"
"public/pidlane-visprofiel.js@@  if(x>0) o.rechts=Math.max(o.rechts, x); else o.links=Math.max(o.links, -x);@@  if(x>0) o.links=Math.max(o.links, x); else o.rechts=Math.max(o.rechts, -x);@@test-visprofiel.js@@het G-vizier zet de hoogste bocht aan de verkeerde kant: rechtsaf telt als linksaf"
"public/pidlane-visprofiel.js@@  const h=(hist||[]).filter(function(q){ return t-q.t<=G_SPOOR_MS; });@@  const h=(hist||[]).slice();@@test-visprofiel.js@@het lichtspoor groeit de hele rit door en wordt een kluwen over het vizier"
"public/pidlane-visprofiel.js@@function gWis(){ _gNu={ x:0, y:0 }; _gPiek=null; _gHist=[]; _gMax=null; gTeken(); }@@function gWis(){ _gNu={ x:0, y:0 }; _gHist=[]; _gMax=null; gTeken(); }@@test-visprofiel.js@@Nulstellen laat het piekballetje van de oude stand staan"
# ── een gekozen berekende PID houdt zijn bronnen (#392) ──
"public/pidlane-berekend.js@@  if (_bronPoging[pid] && nu-_bronPoging[pid] < BRON_OPNIEUW_MS) return;@@  if (_bronPoging[pid]) return;@@test-berekendbronnen.js@@een bron die wegvalt komt niet terug: de tegel van de berekende PID blijft leeg tot een herstart"
"public/pidlane-berekend.js@@  if (_bronPoging[pid] && nu-_bronPoging[pid] < BRON_OPNIEUW_MS) return;\n  _bronPoging[pid]=nu;@@  _bronPoging[pid]=nu;@@test-berekendbronnen.js@@de bronnen worden bij elke tik opnieuw aangeboden: een logregel per 400 ms"
"public/pidlane-berekend.js@@      if (!set){ if (gekozen) nietTeBerekenen(pid, heeftNu); return; }@@      if (!set) return;@@test-berekendbronnen.js@@een gekozen berekende PID die op deze auto niet kan blijft leeg zonder te zeggen waarom"
"public/pidlane-berekend.js@@  if (r.weg && r.weg.length && !_bronGemeld['weg:'+pid]){\n    _bronGemeld['weg:'+pid]=true;@@  if (r.weg && r.weg.length){@@test-berekendbronnen.js@@een weigering van de sensorpoort komt elke 5 s opnieuw in het log"
# ── de koopcheck laat jouw kenteken staan (#331) ──
"public/pidlane-koopcheck.js@@(tellerLogisch ? 'groen' : '')@@'groen'@@test-koopcheck-kenteken.js@@Geen oordeel over de tellerstand staat er groen bij in de koopcheck"
"public/pidlane-koopcheck.js@@  PLCheck.zetKeus('koopRitDuur', d);\n@@@@bproef-checkpaginas.js@@de gekozen proefritduur licht niet op in de koopcheck"
"public/pidlane-koopcheck.js@@_kent: kent, _val: val };\n@@_kent: kent, _val: val };\n    localStorage.setItem('pl_kenteken', kent);\n@@test-koopcheck-kenteken.js@@een koopcheck schrijft het kenteken van de gecheckte auto in pl_kenteken: je dossier hoort dan bij een vreemde auto"
# ── Bluetooth uit is geen "adapter niet gevonden" (#359) ──
"public/pidlane-bt.js@@    if (await btAanVoorKeten(spp, ble) === 'uit'){@@    if (false){@@test-btuit.js@@met Bluetooth uit start de keten toch: anderhalve minuut scannen en dan Contact aan?"
"public/pidlane-bt.js@@        if (e.__plBtUit || btUitFout(e.message)){@@        if (false){@@test-btuit.js@@een Bluetooth-is-uit-fout in de keten laat BLE en een tweede ronde nog lopen"
"public/pidlane-bt.js@@    if (btUitFout(se.message)){ const f@@    if (false){ const f@@test-btuit.js@@de SPP-scan zegt Bluetooth is disabled en de app zegt geen adapter gevonden"
"public/pidlane-bt.js@@const BT_UIT_RX = /\\b(bluetooth|ble)\\b( adapter)? @@const BT_UIT_RX = /( adapter)? @@test-btuit.js@@locatie uit leest als Bluetooth uit: de gebruiker zet iets aan dat al aan stond"
"public/pidlane-bt.js@@    if(ble && typeof ble.requestEnable === 'function') await ble.requestEnable();@@    if(false) await ble.requestEnable();@@test-btuit.js@@Android wordt niet gevraagd om Bluetooth aan te zetten, ook waar dat kan"
"public/pidlane-bt.js@@  return OBD_NAME_RX.test(n) && !NON_OBD_RX.test(n);@@  return OBD_NAME_RX.test(n) || /link|scan/i.test(n);@@test-obdnaam.js@@de oude SPP-lijst terug: een SoundLink-speaker telt als adapter en krijgt de eerste verbindpoging"
"public/pidlane-bt.js@@  let target = PLRoute.kiesKlassiek(devices);@@  let target = devices.find(d => d.name && d.name !== '?');@@test-obdnaam.js@@connectSPP pakt weer het eerste apparaat met een naam, adapter of niet"
"public/pidlane-bt.js@@isObdNaam(d.name) && !BLE_INGANG_RX.test(d.name)@@isObdNaam(d.name)@@test-obdnaam.js@@gewone Bluetooth probeert weer de BLE-ingang van de Vgate, met pincodevraag"
"public/pidlane-bt.js@@    if (ble && route !== 'classic') chain.push(['BLE', () => connectBLE(ble)]);\n    chain.push(...sppEntries);@@    if (ble) chain.push(['BLE', () => connectBLE(ble)]);\n    chain.push(...sppEntries);@@test-snelverbinden.js@@Android-Vlink gekozen, en de app verbindt toch via BLE"
"public/pidlane-bt.js@@if (spp && route !== 'ble' && !haveCfgMac)@@if (spp && !haveCfgMac)@@test-snelverbinden.js@@IOS-Vlink gekozen, en de app zoekt toch via gewone Bluetooth"
"public/pidlane-bt.js@@    if(!this.kan()) return '';@@@@test-snelverbinden.js@@een vaste route geldt ook waar de telefoon maar één weg heeft: niets te verbinden"
"public/pidlane-bt.js@@ : window._sppConn ? 'klassiek' : ''; },@@ : ''; },@@test-basisstand.js@@CAN ERROR via Android-Vlink wordt niet geteld: niets te vergelijken"
"public/pidlane-bt.js@@, name: cand.name || 'BLE-adapter zonder naam' };@@ };@@bproef-ble.js@@via BLE krijgt een Vgate de naam van de vorige adapter"
"public/pidlane-adapter.js@@return herverbind('andere Bluetooth-ingang');@@return true;@@bproef-ble.js@@de routeknop bewaart de keuze maar wisselt niet"
"public/pidlane-bt.js@@  if(!lees('spp_address') || !lees('pl_kenteken') || !lees('pl_proto_id')) return false;@@  if(!lees('spp_address')) return false;@@test-snelverbinden.js@@een nieuwe auto met een oude adapter krijgt geen kentekenvraag en het kenteken van gisteren"
"public/pidlane-bt.js@@  if(!ingelogd) return false;@@  if(false) return false;@@test-snelverbinden.js@@zonder login loopt de snelle stand toch"
"public/pidlane-bt.js@@  const rondes = (snel || web) ? 1 : 2;@@  const rondes = 2;@@test-snelverbinden.js@@een bekende adapter die niet antwoordt kost weer twee volle rondes"
"public/pidlane-bt.js@@      : { t: Date.now(), reden: 'stil verbinden', stil: true, ms: STIL_MS });@@      : null);@@test-snelverbinden.js@@verbinden met de knop is weer venster na venster: kenteken, protocol, samenvatting (08-11-2026)"
"public/pidlane-bt.js@@function _kentNaVerbinden(){ return _isOpstart() || _isStil(); }@@function _kentNaVerbinden(){ return _isOpstart(); }@@test-snelverbinden.js@@stil verbinden vraagt het kenteken weer vóór het protocol, in een venster"
"public/pidlane-bt.js@@  return !!(h && (Date.now() - h.t) < (h.ms || HERVAT_MS));@@  return !!(h && (Date.now() - h.t) < HERVAT_MS);@@test-snelverbinden.js@@een eerste verbinding met volle scan valt na drie minuten terug op de vensters"
"public/pidlane-bt.js@@      else if(typeof S.wachtKenteken==='function') _kentWacht=S.wachtKenteken();@@      else if(false) _kentWacht=S.wachtKenteken();@@bproef-strook.js@@een nieuwe auto wacht niet op het kenteken: Klaarzetten loopt door en het kenteken komt pas aan het eind"
"public/pidlane-bt.js@@  if(_hervat && window.PLStrook && !demoMode){@@  if(false){@@bproef-strook.js@@na stil verbinden springt het Check-venster toch open"
"public/pidlane-identiteit.js@@    return hervat && oud ? { vin: oud.vin || '', kenteken: oud.kenteken || '', bron: oud.bron || '' } : leeg();@@    return oud ? { vin: oud.vin || '', kenteken: oud.kenteken || '', bron: oud.bron || '' } : leeg();@@test-identiteit.js@@een nieuwe verbinding houdt het kenteken van de vorige auto"
"public/pidlane-identiteit.js@@    if (uit.vin && uit.vin !== v) { uit.kenteken = ''; uit.bron = ''; }@@@@test-identiteit.js@@een andere VIN houdt het kenteken van de vorige auto"
"public/pidlane-identiteit.js@@    return (!id.vin || id.vin === v) ? id.kenteken : '';@@    return id.kenteken;@@test-identiteit.js@@het profiel van een nieuwe VIN krijgt het kenteken van een andere auto"
"public/pidlane-bt.js@@  const savedKent=(window.PLIdentiteit ? PLIdentiteit.kenteken() : '')||'';@@  const savedKent=localStorage.getItem('pl_kenteken')||'';@@bproef-strook.js@@de voertuigkaart zoekt bij een nieuwe auto het kenteken van de vorige op: Mazda wordt Peugeot diesel"
"public/pidlane-strook.js@@    if (!kentekenBekend() && !_st.kentGevraagd) vraagKenteken();@@    if (false) vraagKenteken();@@test-strook.js@@de strook vraagt het kenteken van een nieuwe auto nooit"
"public/pidlane-strook.js@@    if (st.vraag === 'kenteken') return !rijdt;@@    if (st.vraag === 'kenteken') return false;@@test-strook.js@@tijdens de kentekenvraag valt het doek weg en springen de schermen eronder in beeld"
"public/pidlane-strook.js@@    teken(); plan();\n    klaarWacht(true);@@    teken(); plan();@@test-strook.js@@na Opzoeken blijft het verbinden eeuwig op het kenteken wachten"
"public/pidlane-strook.js@@    klaarWacht(false);\n    vraagKenteken();\n    return new Promise@@    klaarWacht(false);\n    return new Promise@@test-strook.js@@het wachtmoment wacht zonder dat er een kentekenveld staat"
"public/pidlane-strook.js@@    if (!(v.vin || kentekenBekend())) { _st.inricht = false; return; }@@@@test-strook.js@@Inrichten verschijnt voor een auto zonder VIN en kenteken: bewaard onder de sleutel onbekend"
"public/pidlane-garage.js@@    if (!zelfdeKenteken(v.kenteken, kentVerbinding())) return 0;@@@@bproef-garage.js@@een auto zonder VIN krijgt de sensorset van het actieve voertuig, ook als het een andere auto is"
"public/pidlane-strook.js@@    return !(isFinite(s) && s > STIL_KMH);@@    return true;@@test-strook.js@@het kentekenveld verschijnt ook tijdens het rijden"
"public/pidlane-strook.js@@    if (sl.kleur === 'groen') return { status: 'ok', tekst: sl.kop || 'Geen foutcodes' };@@    if (sl.kleur !== 'rood') return { status: 'ok', tekst: sl.kop || 'Geen foutcodes' };@@test-strook.js@@niet gelezen of oranje krijgt een vinkje in de strook"
"public/pidlane-strook.js@@    if (opties.hervat && !opties.opstart) return nee('hervat — niet opnieuw gelezen');@@@@test-strook.js@@een hervatting midden in de rit leest de foutcodes opnieuw: bus vol tijdens het rijden"
"public/pidlane-strook.js@@    doek(vol);@@    doek(false);@@test-strook.js@@tijdens het verbinden springt de app achter de strook weer heen en weer"
"public/pidlane-strook.js@@    if (!st || st.fout || st.venster) return false;@@    if (!st || st.fout) return false;@@test-strook.js@@het doek blijft liggen terwijl het verbindscherm een keuze vraagt"
"public/pidlane-strook.js@@{ plan(); return; }\n    _open = false; _ingeklapt = false; teken();@@{ plan(); return; }\n    _ingeklapt = true; teken();@@test-strook.js@@na het verbinden blijft de balk Verbonden bovenin hangen"
"public/pidlane-strook.js@@s.status !== 'wacht' && s.status !== 'bezig'; }).length;@@s.status !== 'wacht'; }).length;@@bproef-strook.js@@de ring telt een stap die nog loopt al als klaar"
"public/pidlane-strook.js@@      if (afdekken(_st)) {\n        h += '<div class=\"pl-strook-knoppen\" id=\"plStrookLoopt\">'@@      if (false) {\n        h += '<div class=\"pl-strook-knoppen\" id=\"plStrookLoopt\">'@@test-strook.js@@tijdens het verbinden is er weer niets aan te raken: geen knop Stoppen achter het doek"
"public/pidlane-bt.js@@  if(_plPoging <= _plGestopt) return;\n@@@@bproef-strook.js@@na Stoppen springt de strook terug open met de fout van een nalopende poging"
"public/pidlane-strook.js@@    if (vandaag) {@@    if (false) {@@test-strook.js@@de foutcodes worden bij elke verbinding gelezen in plaats van één keer per dag"
"public/pidlane-strook.js@@    return !!o && !o.intro && !o.login && !o.verborgen;@@    return !!o && !o.login && !o.verborgen;@@test-strook.js@@de aftelbalk loopt onder de intro af en de app verbindt voordat iemand iets zag"
"public/pidlane-strook.js@@      o.login = !!lo && !lo.classList.contains('hidden') && !lo.classList.contains('lg-leave');@@      o.login = false;@@test-strook.js@@op het inlogscherm begint het verbinden al voordat je op Inloggen drukt"
"public/pidlane-strook.js@@      if (_aftel.start !== null) { _aftel.start = null; _open = false; teken(); }\n      return;@@      return;@@test-strook.js@@de app naar de achtergrond en de balk loopt door: hij verbindt terwijl je de app wilde sluiten"
"public/pidlane-neon.js@@    if(!was) return;\n@@@@test-terugkeer.js@@bij elke terugkeer naar de app meteen Adapter zoeken, ook na Annuleren of op het inlogscherm"
"public/pidlane-neon.js@@          try{ PLStrook.aftellen(ga); return; }@@          try{ ga(); return; }@@test-terugkeer.js@@herverbinden na terugkeer slaat de aftelbalk over"
"public/pidlane-versie.js@@    return !o.verbonden && !o.intro && o.zichtbaar !== false;@@    return !o.intro && o.zichtbaar !== false;@@test-versie.js@@de updatekaart midden in een rit: bijwerken herlaadt en verbreekt de verbinding"
"public/pidlane-versie.js@@      _live = id;\n      return beoordeel();@@      _geladen = id; _live = id;\n      return beoordeel();@@test-versie.js@@de geladen versie schuift mee met elke controle: na een deploy komt er nooit een kaart"
"public/pidlane-versie.js@@    if (o.later && o.later === o.live) return false;@@@@test-versie.js@@Later helpt niet: de kaart komt bij elke terugkeer naar de app terug"
"public/pidlane-versie.js@@  function beoordeel() {\n    markeer();@@  function beoordeel() {@@test-versie.js@@een nieuwe deploy laat de knop op het inlogscherm en de menuregel niet meer oplichten"
"public/pidlane-versie.js@@     k.classList.toggle('nieuw', l.nieuw); }@@ }@@test-versie.js@@de knop op het inlogscherm zegt nooit dat er een nieuwe versie klaar staat"
"public/pidlane-vriend.js@@    schrijf('');\n    if (u && u.gekoppeld)@@    if (u && u.gekoppeld)@@test-vriend.js@@de uitnodigingscode blijft na de registratie staan en vult het volgende account ook in"
"public/pidlane-klant.js@@      const r = await klantRegistreer(email, p1, naam, uitn);@@      const r = await klantRegistreer(email, p1, naam);@@test-vriend.js@@de ingevulde uitnodigingscode gaat nooit mee naar de server"
"public/pidlane-export.js@@  if (o.ruw || !window.PLVriend || typeof PLVriend.voet !== 'function') return tekst;@@  if (!window.PLVriend || typeof PLVriend.voet !== 'function') return tekst;@@test-vriend.js@@een testrun of logboek voor de ontwikkelaar krijgt reclame en een uitnodigingslink onderaan"
"public/pidlane-vriend.js@@      return (o && o.wie && o.wie === wie()) ? codeNorm(o.code) : '';@@      return o ? codeNorm(o.code) : '';@@test-vriend.js@@na een accountwissel deelt het toestel de uitnodigingslink van de vorige gebruiker"
"public/pidlane-review.js@@    if ((st.verbindingen || 0) < MIN_VERBINDINGEN) return false;@@@@test-review.js@@de review-vraag komt al voordat iemand de app echt gebruikt heeft"
"public/pidlane-review.js@@    if (st.laatst && nu - st.laatst < NA_DAGEN * DAG) return false;@@@@test-review.js@@Later helpt niet: de review-vraag komt bij elke groene foutcodelezing terug"
"public/pidlane-review.js@@  function rustigMoment(o) { return !!o && !o.rijdt && !o.strook && !o.intro; }@@  function rustigMoment(o) { return !!o && !o.strook && !o.intro; }@@test-review.js@@de review-vraag springt tijdens het rijden in beeld"
"public/pidlane-strook.js@@      if (r.status === 'ok') { try { if (window.PLReview)@@      if (r.status !== 'fout') { try { if (window.PLReview)@@test-review.js@@de review-vraag komt ook na een lezing met foutcodes"
"public/pidlane-strook.js@@    return !!native && !!lees('spp_address');@@    return !!lees('spp_address');@@test-strook.js@@in de browser opent de knop geen poortkeuze meer en verbindt niets"
"public/pidlane-strook.js@@    return inklappen(st) || !!verbonden;@@    return inklappen(st);@@test-strook.js@@de strook blijft met Verbinden bovenin hangen terwijl de auto al verbonden is"
"public/pidlane-strook.js@@    if (st.fout || st.vraag || st.inricht) return false;\n    if (st.stappen.some@@    if (st.fout) return false;\n    if (st.stappen.some@@test-strook.js@@de strook verdwijnt terwijl hij nog om het kenteken of Inrichten vraagt"
"public/pidlane-visueel.js@@  const b=(l.balk===null || l.balk===undefined) ? null : Math.max(0, Math.min(100,@@  const b=(l.balk===null || l.balk===undefined) ? null : Math.max(0, Math.min(1000,@@test-visueel.js@@de ring van een lampje loopt verder dan rond"
"public/pidlane-foutcodes.js@@      var s = await metBus(function () { return leesUit(stuurNu()); });\n      neemScan(s);@@      var s = await metBus(function () { return leesUit(stuurNu()); });@@bproef-strook.js@@de stille uitlezing komt niet in de staat, het archief of Mijn voertuigen"
"public/pidlane-bt.js@@  if (snel && !permissionBlocked){@@  if (false){@@test-snelverbinden.js@@adapter niet op pair en de melding zegt niet dat je op de pair-knop moet drukken"
"public/pidlane-bt.js@@— keten loopt zoals altijd', 'warn'); return 'onbekend'; }@@— keten loopt zoals altijd', 'warn'); return 'uit'; }@@test-btuit.js@@een plugin die de stand niet geeft houdt elke verbinding tegen"
# ── eigen PIDs krijgen een standaardbereik: banden en olie (30-09-2026) ──
"public/pidlane-uitgebreid.js@@['wH', 'dH', 'dL'].forEach@@['wH'].forEach@@test-mode21.js@@een bandtemperatuur van 70 °C en een band op 1 bar blijven groen: de gevarengrenzen gaan niet mee (#370)"
"public/pidlane-uitgebreid.js@@      min: heeftBereik ? min : std ? std.min : -1e9, max: heeftBereik ? max : std ? std.max : 1e9,@@      min: heeftBereik ? min : -1e9, max: heeftBereik ? max : 1e9,@@test-mode21.js@@de banden en de olie staan weer op −1e9…1e9 en de balk in Slim blijft leeg"
"public/pidlane-uitgebreid.js@@return { min: 0, max: inU(4), dL: inU(1.5), dH: inU(3.5) };@@return { min: 0, max: 4, dL: 1.5, dH: 3.5 };@@test-mode21.js@@de bandenspanning in psi krijgt de grenzen in bar: 30 psi leest als te hoog"
"public/pidlane-pids.js@@  const top = (d && typeof d.balkVol==='number') ? d.balkVol\n            : (d && typeof d.dH==='number') ? d.dH@@  const top = (d && typeof d.dH==='number') ? d.dH@@test-mode21.js@@de balk van de bandtemperatuur loopt in Slim vol op 65 in plaats van 80 (#370)"
"public/pidlane-uitgebreid.js@@{ min: -40, max: 80, dH: 65, balkVol: 80 }@@{ min: 0, max: 80, dH: 65, balkVol: 80 }@@test-mode21.js@@een winterband van precies 0 °C leest als dummywaarde"
"public/pidlane-uitgebreid.js@@      if (u < g - LAAD_MARGE) return { staat: 'laadt_niet'@@      if (u < g - 5) return { staat: 'laadt_niet'@@test-mode21.js@@een dynamo die ver onder de gevraagde spanning blijft, heet toch in orde"
"public/pidlane-uitgebreid.js@@      if (l && Date.now() - l.t > 20000) return null;@@      if (false) return null;@@test-mode21.js@@een minuut oude gevraagde spanning beslist nog over de spanning van nu"
"public/pidlane-uitgebreid.js@@    if (LAAD_NIET.test(n)) return null;@@    if (false) return null;@@test-mode21.js@@een drempel of de tractie-accu telt als laadsignaal (state of charge too low for start/stop als laadtoestand)"
"public/pidlane-uitgebreid.js@@    if (/(state of charge|\\bsoc\\b|laadtoestand|laadniveau|charge level)/.test(n)) return (accu && ACCU_12V.test(n)) ||@@    if (/(state of charge|\\bsoc\\b|laadtoestand|laadniveau|charge level)/.test(n)) return accu ||@@test-mode21.js@@een laadtoestand zonder 12V-kenmerk (op een hybride de tractie-accu) telt als die van de 12V-accu"
"public/pidlane-uitgebreid.js@@    uit.sort((a, b) => (b.waarde - a.waarde) || (a.i - b.i));@@@@test-mode21.js@@OBDb-kandidaten zonder volgorde: de accucodes vallen bij een groot model weer af bij 60"
"public/pidlane-uitgebreid.js@@    if (/^DA[0-9A-F]{2}$/.test(hdr)) return@@    if (false) return@@test-mode21.js@@de korte 29-bitsnotatie van OBDb (DA10) wordt weer weggegooid: Fiat en Honda zonder kandidaten"
"public/pidlane-uitgebreid.js@@    if (ml.indexOf(mks.toUpperCase()) === 0 && ml.length > mks.length) {@@    if (false) {@@test-obdbkoppel.js@@het merk blijft in het RDW-model staan: TOYOTA AYGO vindt de Aygo niet"
"public/pidlane-uitgebreid.js@@  const OBDB_MERK = { opel: ['VauxhallOpel'], vauxhall: ['VauxhallOpel'],@@  const OBDB_MERK = { vauxhall: ['VauxhallOpel'],@@test-obdbkoppel.js@@Opel zoekt weer onder zijn eigen naam en OBDb heeft hem als VauxhallOpel"
"public/pidlane-uitgebreid.js@@(hyb && /hybrid/i.test(x)) || (ev && evS.indexOf(_sl(x)) >= 0) ? 1 : 0@@(hyb && /hybrid/i.test(x)) || false ? 1 : 0@@test-obdbkoppel.js@@een elektrische Niro krijgt weer de codes van de benzine-Niro"
"public/pidlane-uitgebreid.js@@    await sendCmd('ATCRA' + p[1], 1500);\n@@@@bproef-adres.js@@zonder ontvangstfilter komt het antwoord van 77A nooit door"
"public/pidlane-uitgebreid.js@@    for (const c of ['ATFCSH' + tx, 'ATFCSD' + ea + '300000', 'ATFCSM1']) {@@    for (const c of []) {@@bproef-adres.js@@zonder flow control breekt een antwoord van twee frames af"
"public/pidlane-uitgebreid.js@@        i += m[0].length; const k = Number(m[1]);@@        i += m[0].length; const k = Number(m[1]) - 1;@@test-mode21.js@@[n] telt vanaf 1 in plaats van 0: elke waarde voorbij H schuift een byte"
"public/pidlane-uitgebreid.js@@    return /^[0-9A-F]{3}$/.test(rax) ? hdr + '>' + rax : null;@@    return null;@@test-mode21.js@@een ander antwoordadres valt weer weg: VAG en PSA krijgen geen codes"
"public/pidlane-uitgebreid.js@@      sigs.sort((a, b) => (b.w - a.w) || (b.e - a.e) || (a.i - b.i));\n@@@@test-mode21.js@@per commando weer het eerste signaal: de HV-laadtoestand van de Kona valt weg"
"public/pidlane-apk.js@@    const m = (meldingen || []).filter(x => !x.soort_melding_ki_omschrijving || /periodiek/i.test(x.soort_melding_ki_omschrijving)).map(@@    const m = (meldingen || []).map(@@test-apk.js@@een tachograafmelding met eigen vervaldatum geeft weer een vals APK-gat"
"public/pidlane-apk.js@@/^\\d{8}$/.test(v.verval)).map(v => v.verval);@@/^\\d{8}$/.test(v.verval)).map(v => v.datum);@@test-apk.js@@de APK-historie rekent vanaf de vorige keuring in plaats van de vervaldatum: elke keuring heet te laat"
"public/pidlane-pompprijs.js@@      return typeof v === 'number' && v >= PLAUSIBEL[k][0] && v <= PLAUSIBEL[k][1];@@      return typeof v === 'number';@@test-pompprijs.js@@een CBS-regel met een komma-fout wordt weer de standaardprijs per liter"
"worker.js@@\"vpic.nhtsa.dot.gov\", \"opendata.cbs.nl\"]@@\"vpic.nhtsa.dot.gov\"]@@test-pompprijs.js@@de Worker laat de CBS-pompprijs weer niet door"
"public/pidlane-apk.js@@const isAdvies = id => /^AC/i.test(String(id || ''));@@const isAdvies = id => false;@@test-apk.js@@een adviespunt bij de APK telt weer als afkeur"
"public/pidlane-evdata.js@@  const WLTP_VERLIES = 1.1;@@  const WLTP_VERLIES = 1;@@test-evdata.js@@de accu uit de RDW-actieradius vergeet het laadverlies en kiest de verkeerde uitvoering"
"public/pidlane-recall.js@@    herstel:      ['beschrijving_van_het_herstel'],@@    herstel:      [],@@test-rdwwaarden.js@@bij een terugroepactie staat weer niet wat de dealer herstelt"
"public/pidlane-diagbundel.js@@  const cleaned=plIsoTpHex(raw);@@  const cleaned=raw.replace(/[^0-9A-Fa-f]/g,'');@@test-parser.js@@framenummers van een meer-frame mode 22-antwoord belanden weer in de data"
"public/pidlane-garage.js@@    if (eerder && nu - eerder < OBDB_OPNIEUW_MS) return null;@@@@test-garage.js@@OBDb wordt bij elke herkenning opnieuw gezocht"
"public/pidlane-kenmerk.js@@  var ECVT_MERK = /^(toyota|lexus|ford|suzuki)\\b/;@@  var ECVT_MERK = /./;@@test-kenmerk.js@@elke hybride heet weer e-CVT, ook een Kia met DCT (#589)"
"public/pidlane-watchers.js@@voorwaarden:{ cvt:{ is:false, gangbaar:true }, hybride:{ is:false, gangbaar:true } },\n      fase:['constant'], warm:null, pids:['010C','010D'], duurMs:5000@@voorwaarden:{ cvt:{ is:false, gangbaar:true } },\n      fase:['constant'], warm:null, pids:['010C','010D'], duurMs:5000@@test-kenmerk.js@@RPM_CONST meet weer op een hybride zonder e-CVT, waar de motor ontkoppelt (#589)"
"public/pidlane-data.js@@    oordeel:()=>{ if(!_mafLaagZelfdeMoment(Date.now())) return null;\n      const n=_bevPoort({ hybride:{ is:false, gangbaar:true } }); return n ? {niveau:n} : null; },@@    oordeel:()=>{ if(!_mafLaagZelfdeMoment(Date.now())) return null;\n      return {niveau:'fout'}; },@@test-kenmerk.js@@de MAF-bevinding gaat weer af op een hybride die op de accu rijdt"
"public/pidlane-data.js@@    if(d<=1000 && (!b || d<Math.abs(b.t-t))) b=h[i]; if(h[i].t<t-1000) break; }@@    if(!b || d<Math.abs(b.t-t)) b=h[i]; }@@test-kenmerk.js@@de MAF-bevinding koppelt weer een luchtmassa van stationair aan een vers toerental: elke wegrit heet vuile MAF"
"public/pidlane-data.js@@  if(m.length<2 || m[m.length-1].t-m[0].t<1000) return false;@@  if(!m.length) return false;@@test-kenmerk.js@@één MAF-monster is weer genoeg voor de bevinding vuile MAF"
"public/pidlane-kenmerk.js@@    if (u === 'waarschijnlijk') return 'letop';@@    if (u === 'waarschijnlijk') return ruw;@@test-kenmerk.js@@een regel die alleen waarschijnlijk geldt meldt toch een harde fout (afzwakken weg)"
"public/pidlane-kenmerk.js@@    if (u === 'onbekend') return 'onbeslist';@@    if (u === 'onbekend') return ruw;@@test-kenmerk.js@@een regel waarvan het kenmerk onbekend is oordeelt toch (de derde poort open)"
"public/pidlane-kenmerk.js@@    if (u < LAAD_HARD_LAAG) return {@@    if (false) return {@@test-kenmerk.js@@onder 12,2 V laden is niet meer op elke auto fout"
"public/pidlane-kenmerk.js@@    if (km.waarde === null || km.waarde === undefined) return gangbaar ? 'waar' : 'onbekend';@@    if (km.waarde === null || km.waarde === undefined) return 'onbekend';@@test-kenmerk.js@@gangbaar wordt genegeerd: de LPG-regel zwijgt voor elke auto"
"public/pidlane-kenmerk.js@@    return klopt ? 'waarschijnlijk' : 'onbekend';@@    return 'waarschijnlijk';@@test-kenmerk.js@@een aanwijzing voor het tegendeel zwakt niet af maar laat de regel staan"
"public/pidlane-kenmerk.js@@    p.kenveldthermostaat = uitMens('kenveldthermostaat') ||@@    p.kenveldthermostaat =@@test-kenmerk.js@@het antwoord van een mens over de thermostaat telt niet"
"public/pidlane-kenmerk.js@@      (merk ? (KENVELD_MERK.test(merk) ?@@      (merk ? (false ?@@test-kenmerk.js@@VAG/BMW krijgen geen kenveldthermostaat meer: 108 °C op een Golf is weer te heet"
"public/pidlane-kenmerk.js@@      Object.keys(_onbeslist).forEach(function (x) { if (_onbeslist[x].open.indexOf(id) > -1) delete _onbeslist[x]; });@@@@test-kenmerk.js@@een beantwoorde vraag blijft als onbeslist staan"
"public/pidlane-kenmerk.js@@      var nv = mens.elektrischweg ? (vorm === 'mild' ? 'vol' : vorm) : 'mild';@@      var nv = vorm;@@test-kenmerk.js@@een mens zegt dat de auto niet elektrisch wegrijdt en de vorm blijft volhybride (#695)"
"public/pidlane-kenmerk.js@@    if (!v || v.zeker !== 'waarschijnlijk') return null;@@    if (!v) return null;@@test-kenmerk.js@@de vormvraag blijft staan na een antwoord, en komt ook bij een plug-in die vaststaat (#695)"
"public/pidlane-kenmerk.js@@    if (l.indexOf(r.sleutel) >= 0) return false;@@@@test-kenmerk.js@@elk kenteken van hetzelfde model wordt opnieuw een aandrijfregel: D1 telt populaire modellen dubbel (#695)"
"public/pidlane-kenmerk.js@@      if (id === 'elektrischweg') { var an = _autoNu(); vormLog(an.ad, an, !!ja); }@@@@test-kenmerk.js@@het antwoord van een mens op de vormvraag gaat niet naar D1: de grens krijgt geen grondwaarheid (#695)"
# ── geen ruwe VIN in een profielmelding (30-09-2026) ──
"public/pidlane-pids.js@@btDiag('Geen profiel onder '+_vinSleutelVoorLog(vin)+' — volle discovery','warn')@@btDiag('Geen profiel onder '+sleutel+' — volle discovery','warn')@@test-vin-meldingen.js@@de VIN staat weer voluit in het BT-log, en daarmee in elk gedeeld logboek"
"public/pidlane-pids.js@@function _vinSleutelVoorLog(vin){ return 'pl_vinprof_…'+String(vin||'').toUpperCase().slice(-6); }@@function _vinSleutelVoorLog(vin){ return vinProfileKey(vin); }@@test-vin-meldingen.js@@de maskerfunctie geeft de hele sleutel terug: elke melding lekt de VIN zonder dat de aanroepen veranderen"
"public/pidlane-sppproef.js@@      for (let i = 0; i < 120 && !klaar; i++) {@@      for (let i = 0; i < 0 && !klaar; i++) {@@test-sppproef.js@@de dode-socketknop meet weer midden in het opzetten van de verbinding, en noemt de duur van connectSerial"
# ── het proces, niet de pagina (30-09-2026, 12:31) ──
"native/PLDradenPlugin.java@@                    boolean rond = p >= 50;@@                    boolean rond = true;@@test-pldraden.js@@elke leesdraad telt als draaiend: de telling van 12:31 met \"5 draaiende draad\" is terug"
"native/PLDradenPlugin.java@@                r.put(\"pid\", android.os.Process.myPid());@@// pid weg@@test-pldraden.js@@het proces-ID ontbreekt: een nieuwe WebView in hetzelfde proces telt weer als herstart"
"public/pidlane-sppproef.js@@        if (a && a.proces && _procesNu && a.proces !== _procesNu) { localStorage.removeItem(SLEUTEL); }@@        if (false) { }@@test-sppproef.js@@een markering van een vorig proces blijft gelden: na een echte herstart blijft de bus \"aangetast\""
"public/pidlane-sppproef.js@@      if (_procesNu) localStorage.setItem(SLEUTEL, JSON.stringify(a));@@      if (false) localStorage.setItem(SLEUTEL, JSON.stringify(a));@@test-sppproef.js@@de markering staat weer in sessionStorage: wegvegen wist hem terwijl de draad blijft draaien"
"public/pidlane-sppproef.js@@    if (p && typeof p.beeindig === 'function') { await p.beeindig(); return true; }@@    /* beeindig weg */@@test-sppproef.js@@de knop beëindigt het proces niet en sluit alleen af — de draden blijven"
"public/pidlane-snelproef.js@@    if (nu && was) return nu !== was;@@    /* proces-ID weg */@@test-snelproef.js@@stap 6 telt wegvegen weer als herstart zolang sessionStorage leeg is"
"public/pidlane-plload.js@@  return Math.max(POLL_WACHT_MIN, Math.min(POLL_WACHT_MAX, eerste-now));@@  return POLL_WACHT_MAX;@@test-pollritme.js@@de pollus tikt weer vast om de 100 ms: de snelle klasse zakt naar 5 Hz en de bus staat half leeg"
"public/pidlane-plload.js@@  if(!connected||!activePIDs.size) return POLL_WACHT_MAX;@@@@test-pollritme.js@@zonder verbinding blijft alles aan de beurt en wordt de pollus 250 keer per seconde wakker"
"public/pidlane-plload.js@@    if(gen!==_pollGen) return;   // intussen gestopt of opnieuw gestart@@@@test-pollritme.js@@een stop tijdens een ronde plant toch de volgende: de app pollt door na het verbreken"
"public/pidlane-plload.js@@bezet?POLL_BEZET_MS:_pollWacht(Date.now())@@_pollWacht(Date.now())@@test-pollritme.js@@een bezette bus wordt elke paar ms opnieuw geprobeerd"
"public/pidlane-plload.js@@    const t=_pidDead.has(pid) ? (_pidDeadSince[pid]||0)+PID_REPROBE_MS : (_pidNextPoll[pid]||0);@@    const t=(_pidNextPoll[pid]||0);@@test-pollritme.js@@een gesnoeide PID staat altijd aan de beurt en houdt de pollus wakker voor niets"
"public/pidlane-data.js@@  if(!tok && naam!=='poll' && window.PLBus.owner()==='poll')@@  if(false)@@test-busslot.js@@de monitor grijpt naast het gat tussen twee pollrondes en komt er vrijwel nooit meer tussen"
"public/pidlane-data.js@@  if(!tok && naam!=='poll' && window.PLBus.owner()==='poll')@@  if(!tok && naam!=='poll')@@test-busslot.js@@ook achter een zware lezer gaat iedereen in de rij staan"

# De handleiding (30-09-2026). Drie fouten die gewoon gebeuren: een knop krijgt
# een andere id, een menuregel een andere tekst, en er sluipt een prijs in de
# tekst. De eerste twee laten een ! of een beschrijving stil verouderen.
"public/index.html@@id=\"wc-liveshare\"@@id=\"wc-livedelen\"@@test-help.js@@een knop met een uitroepteken is hernoemd en de tip vindt hem niet meer"
"public/index.html@@</i>Check na verbinden<span@@</i>Check na het verbinden<span@@test-help.js@@een menuregel is hernoemd en de handleiding noemt de oude tekst"
"public/pidlane-help-inhoud.js@@Codes worden met de hand verstuurd.@@Codes kosten € 4,99.@@test-help.js@@er staat een prijs in de handleiding"
# De beeldtaal (22-10-2026): een knoplabel in een stappenkaart veroudert net zo
# stil als een in de tekst, en de weergave kan het beeld laten vallen.
"public/pidlane-help-inhoud.js@@<b>Start opname</b>' }@@<b>Begin opname</b>' }@@test-help.js@@een knoplabel in een stappenkaart is verouderd en de test leest alleen de tekst"
"public/pidlane-help-inhoud.js@@icoon: 'motor'@@icoon: 'verkeerslicht'@@test-help.js@@een onderwerp in de handleiding krijgt een leeg rondje in plaats van een icoon"
"public/pidlane-help.js@@(beeld ? '<details class=\"plh-meer\">@@(false ? '<details class=\"plh-meer\">@@test-help.js@@de lange tekst staat weer open onder de stappen in plaats van onder Meer uitleg"
"public/pidlane-help.js@@    return svg ? svg.outerHTML : '';@@    return '';@@test-help.js@@het balkschema tekent zonder de echte iconen van de onderbalk"
# ── berekende PIDs uit bronnen van één moment (#337, 01-10-2026) ──
"public/pidlane-berekend.js@@      if (!samen(tijden)){@@      if (false){@@test-berekend.js@@bronnen van verschillende momenten rekenen weer samen: 96,7% rendement bij gas los"
"public/pidlane-berekend.js@@  return Math.max.apply(null, t)-Math.min.apply(null, t)<=SAMEN_MS;@@  return Math.max.apply(null, t)-Math.min.apply(null, t)<=VERS_MS;@@test-berekend.js@@de bronnen van één berekening mogen weer 3 s uit elkaar liggen"
"public/pidlane-berekend.js@@      return r1(Math.min(DEFS.CA03.max, Math.max(0, l/kmh*100)));@@      return r1(Math.min(99, Math.max(0, l/kmh*100)));@@test-berekend.js@@CA03 klemt weer op 99 en elk optrekken telt als buiten bereik"
"public/pidlane-berekend.js@@      return namen.length ? namen.reduce((a,k)=>a+p[k].buiten, 0) : null;@@      return namen.length ? 0 : null;@@test-berekend.js@@de app-maat berekend-buiten ziet een waarde buiten bereik niet"
"public/pidlane-berekend.js@@l<0.5 || k<REND_MIN_KW) return null;@@l<0.5 || k<=0) return null;@@test-berekend.js@@rendement stationair en bij gas los weer gerekend: 99 % uit frictie en lucht zonder brandstof (#457)"
"public/pidlane-berekend.js@@    (s.pids.CA10.buitenBij ? ' (hoogste bij '+bronTekst(s.pids.CA10.buitenBij.bronnen)+')' : ''));@@    '');@@test-berekend.js@@het rendementsoordeel zegt weer niet bij welke bronwaarden het misging (#457)"
"public/pidlane-berekend.js@@    const p=_s.pids[k]; if (!p.buiten) return;@@    const p=_s.pids[k]; if (!p.buiten || k==='CA10') return;@@test-berekend.js@@het bewijs zegt weer alleen de som van berekend-buiten, niet welke CA-code (#650)"
# ── Slim visueel: tempo alleen rijdend, herbouw met reden (#338, 01-10-2026) ──
"public/pidlane-visueel.js@@  if(!rijdtNu() || !inBeeld()) return;\n  const t=gemetenTempo(pid,@@  if(!inBeeld()) return;\n  const t=gemetenTempo(pid,@@test-visueel.js@@een stilstand haalt het pedaal weer voor de hele rit van de meter"
"public/pidlane-visueel.js@@  const gat=_staat.laatsteTik>0 && nu-_staat.laatsteTik>3*VIS_TIK_MS;@@  const gat=false;@@test-visueel.js@@157 s op de achtergrond telt weer mee in het tempo van het pedaal"
"public/pidlane-visueel.js@@  const bus=_staat.pauze!==null && pauze!==_staat.pauze;@@  const bus=false;@@test-visueel.js@@een groepsproef of waakronde die de bus had, laat het pedaal van de meter vallen"
"public/pidlane-visueel.js@@  const t=gemetenTempo(pid, Math.max(_staat.rijdtSinds||0, Date.now()-VIS_VENSTER_MS));@@  const t=gemetenTempo(pid);@@test-visueel.js@@het tempo-oordeel kijkt weer over de hele sessie in plaats van het rijvenster"
"public/pidlane-visueel.js@@  if(selectieSleutel()!==_staat.selectie) return 'selectie';@@@@test-visueel.js@@een herbouw door een nieuwe sensorkeuze telt als knipperen dat de klant niet vroeg"
"public/pidlane-visueel.js@@      bouw(g, selectieSleutel()!==_staat.selectie ? undefined : 'indeling'); return;@@      bouw(g, 'indeling'); return;@@test-visueel.js@@een diagnose die sensoren aanzet telt in de tik weer als knipperen (#457)"
"public/pidlane-visueel.js@@  if(!rijdtNu() || !inBeeld()) return;\n  const t=gemetenTempo(pid,@@  if(!rijdtNu()) return;\n  const t=gemetenTempo(pid,@@test-visueel.js@@in beeld-in-beeld of op de achtergrond, met de meetdienst wakker, valt het pedaal van de meter"
"public/pidlane-visueel.js@@  if(perMin>1 || klant>herbouwMax) return@@  if(perMin>1 || (S.herbouw||0)>herbouwMax) return@@test-visueel.js@@de herbouwen van de testrun zelf maken de knipperproef weer rood"
# ── app-maten voor de meetrit: #302, #333, #376 (01-10-2026) ──
"public/pidlane-adapter.js@@    if (!uit.afgebroken && uit.situatie) _gpPer[uit.situatie] = uit;@@    if (uit.situatie) _gpPer[uit.situatie] = uit;@@test-adapterpaneel.js@@een afgebroken groepsproef telt als uitslag voor A, B of C"
"public/pidlane-adapter.js@@    if (koel >= 75) return 'b';@@    if (koel >= 50) return 'b';@@test-adapterpaneel.js@@een lauwe motor telt als warm, en proef B zegt dan iets over een koude bus"
"public/pidlane-adapter.js@@    if (kmh >= 50) return 'c';@@    if (kmh >= 5) return 'c';@@test-adapterpaneel.js@@stapvoets rijden telt als proef C op constante snelheid"
"public/pidlane-adapter.js@@    const g = (a.groepen || []).slice().sort(function (x, y) { return y.minuten - x.minuten; })[0] || null;\n    if (!g) return null;\n    switch (naam) {@@    const g = (a.groepen || []).slice(-1)[0] || null;\n    if (!g) return null;\n    switch (naam) {@@test-adapterpaneel.js@@de #302-maat kijkt naar de laatste verbinding in plaats van de langste, en een herverbinding wist de drift"
"public/pidlane-foutcodes.js@@    _door[hoe === 'vanzelf' || hoe === 'knop' ? hoe : 'gestopt']++;@@    _door.vanzelf++;@@test-foutcodes.js@@Blijf hier telt als vanzelf doorgegaan, en de meetopdracht van #376 sluit op ingrijpen"
# ── verbindprofiel (#388, 03-10-2026) ──
"public/pidlane-plload.js@@if(_plWeigeringen()!==_w0){ _plGeweigerdeRonde(cmd); break; }@@if(false){ _plGeweigerdeRonde(cmd); break; }@@test-pollritme.js@@een door de ELM-poort geweigerd groepsverzoek telt weer als lege batch (dip, PIDs stil) — #388"
"public/pidlane-plload.js@@if(_plPoortDicht()) return;@@if(false) return;@@test-pollritme.js@@de pollronde loopt door terwijl de ELM-poort dicht staat — #388"
"public/pidlane-bt.js@@const ref = ok.length>=5 ? ok[ok.length-2] : ok[ok.length-1];@@const ref = ok[ok.length-1];@@test-verbindprofiel.js@@één Bluetooth-haper bepaalt het ATST-plafond van een snelle auto"
"public/pidlane-bt.js@@const doel=Math.min(ST_TOP_MS, Math.max(ST_BODEM_MS, ref*2));@@const doel=Math.min(ST_TOP_MS, Math.max(ST_BODEM_MS, ref));@@test-verbindprofiel.js@@ATST zonder marge: het traagste antwoord valt precies op het plafond"
"public/pidlane-bt.js@@if(msNu!=null && !(b.ms>msNu)) return null;@@@@test-verbindprofiel.js@@het verbindgeheugen verlaagt ATST onder wat vandaag gemeten is"
"public/pidlane-bt.js@@if(String(bewaard.adapter||'')!==String(adapter||'')) return null;@@@@test-verbindprofiel.js@@het verbindgeheugen geldt ook over een andere adapter heen"
"public/pidlane-data.js@@if(S.batchGroep>=this.batchPlafond()) return false;@@if(S.batchGroep>=this.GROEP_AUTO_MAX) return false;@@test-verbindprofiel.js@@de groep klimt boven het plafond uit de groepsproef"
"public/pidlane-data.js@@c==='ATST64' ? 'ATST'+st :@@c==='ATST64' ? 'ATST64' :@@test-verbindprofiel.js@@de terugrol zet ATST weer op 400 ms in plaats van de gemeten waarde"
"worker.js@@vin_pseudo: vorm(b.vin_pseudo, /^[0-9a-f]{16}@@vin_pseudo: vorm(b.vin_pseudo, /^[0-9A-Za-z]{16,17}@@test-verbindprofiel.js@@een ruwe VIN komt als pseudoniem in de kennisbank (privacy)"
# ── verbindprofiel als app-maat (#394, 03-10-2026) ──
"public/pidlane-adapter.js@@(hand ? '' : 'ad-balk')@@'ad-balk'@@bproef-adapterpaneel.js@@onder Handmatig plakt het knoppenvak weer over de getallen"
"public/pidlane-adapter.js@@!m[3] || rest ? '' :@@!m[3] ? '' :@@test-adapterpaneel.js@@het effect van een wijziging krijgt een oordeel voordat het venster van 10 s om is"
"public/pidlane-btflow.js@@      adapter:optAdapter(),@@      adapter:'OBDLink MX+ (STN-chip, ELM327 v1.4b compatibel)',@@bproef-ble.js@@het AI-advies over de verbinding gaat altijd over een MX+, ook met een Vgate"
"public/pidlane-adapter.js@@    if (window._webBtWrite) return String(window._webBtNaam || 'Bluetooth-adapter zonder naam');@@@@bproef-ble.js@@een Vgate in de browser heet op het paneel en in de log naar de vaste adapter van de app (OBDLink MX+)"
# ── verbinding met de hand (#394, 04-10-2026) ──
"public/pidlane-bt.js@@&& parseInt(st,16)>=0x0C) r.st=st;@@) r.st=st;@@test-verbindprofiel.js@@met de hand kan ATST onder de 48 ms-bodem — #394"
"public/pidlane-data.js@@(c==='ATAT1' ? 'ATAT'+at : c)@@c@@test-verbindprofiel.js@@de terugrol zet een met de hand gekozen ATAT weer op 1 — #394"
# ── ATST bijsturen tijdens de rit (#394, 04-10-2026) ──
"public/pidlane-bt.js@@return venster.slice(-ST_VENSTER).filter(Boolean).length>=ST_DREMPEL;@@return venster.slice(-ST_VENSTER).filter(Boolean).length>=1;@@test-verbindprofiel.js@@één ontbrekende PID zet ATST al omhoog — #394"
"public/pidlane-bt.js@@if(laatsteStap>0 && nu-laatsteStap<ST_RUST_MS) return false;@@@@test-verbindprofiel.js@@de ATST-regelaar stapt zonder rust, elke paar verzoeken een trede — #394"
"public/pidlane-bt.js@@for(const t of ST_TRAP) if(parseInt(t,16)>nu) return t;@@for(const t of ST_TRAP) if(parseInt(t,16)!==nu) return t;@@test-verbindprofiel.js@@de ATST-regelaar kan omlaag stappen — #394"
"public/pidlane-bt.js@@    if(plStNaAchtergrond(window.PLAchtergrond, Date.now())){ this._venster=[]; return; }@@@@test-verbindprofiel.js@@missers vlak na Maps sturen ATST weer omhoog en de stand blijft de hele verbinding staan (#509)"
"public/pidlane-bt.js@@    if(typeof achtergrond.weg==='function' && achtergrond.weg()) return true;@@@@test-verbindprofiel.js@@zolang de app op de achtergrond staat telt elke misser voor de ATST (#509)"
"public/pidlane-bt.js@@    if(window.PLContact && PLContact.stil()){ this.stilteBegin(Date.now()); return; }@@    if(window.PLContact && PLContact.stil()){ this._inStil=true; return; }@@test-verbindprofiel.js@@een ATST-stap vlak vóór contact uit blijft de hele verbinding staan (#509)"
"public/pidlane-bt.js@@    this._inStil=true;\n    this._randTerug(nu||Date.now());@@    this._inStil=true;@@test-verbindprofiel.js@@de contactkern meldt de stilte, maar de rand ervóór blijft staan: de derde keer contact uit op 22-11 (#509)"
"public/pidlane-plload.js@@  try{ if(window.PLVerbind && typeof window.PLVerbind.stilteBegin==='function') window.PLVerbind.stilteBegin(Date.now()); }@@  try{ }@@test-contact.js@@plStilteTerug ruimt de rand niet op: zonder pollronde in de stilte telt de ATST-stap mee (#509, 22-11)"
"public/pidlane-bt.js@@    if(plStNaContact(this._stilEind, Date.now())){ this._venster=[]; return; }@@@@test-verbindprofiel.js@@missers terwijl de ECU na contact aan wakker wordt sturen ATST omhoog (#509, 30-10)"
"public/pidlane-bt.js@@    this._stappen=Math.max(0, this._stappen-r.n);@@@@test-verbindprofiel.js@@een teruggedraaide stap telt nog als bijsturing in verbind-st-stappen (#509, 30-10)"
"public/pidlane-bt.js@@      if(typeof logToSheets==='function') logToSheets('verbind',@@      if(false) logToSheets('verbind',@@test-verbindprofiel.js@@een ATST-bijsturing staat weer alleen in het BT-log op de telefoon (#509)"
"public/pidlane-plload.js@@_plNoteVerbind(oordeel.mistBekend && oordeel.mistBekend.length>0);@@_plNoteVerbind(false);@@test-pollritme.js@@de pollronde meldt een verdwenen PID niet aan de ATST-regelaar — #394"
# ── de vensterhaken (#399, 04-10-2026) ──
"public/pidlane-bt.js@@window.plAtStand=plAtStand;@@window.plAtStand=function(){ return plAtStand(); };@@test-verbindprofiel.js@@de vensterhaak plAtStand roept zichzelf aan: stack overflow bij elke ELM-init, de app verbindt met geen enkele auto — #399"
"public/pidlane-telemetrie.js@@  return { helling:r1(asin(dot(u, voor))), kanteling:r1(asin(-dot(u, rechts))) };@@  return { helling:r1(asin(dot(u, voor))), kanteling:r1(asin(dot(u, rechts))) };@@test-telemetrie.js@@de kanteling heeft het omgekeerde teken: rechts omlaag leest als links omlaag"
"public/pidlane-telemetrie.js@@function beschikbaar(){ return _events>0 || _mEvents>0; }@@function beschikbaar(){ return true; }@@test-telemetrie.js@@de groep Telemetrie staat in de keuzelijst van een toestel zonder sensor: tegels die altijd — zeggen"
"public/pidlane-telemetrie.js@@  return vers() ? hoeken(_u, _nul || standaardNul(_u), _voor) : null;@@  return _u ? hoeken(_u, _nul || standaardNul(_u), _voor) : null;@@test-telemetrie.js@@een zwijgende sensor houdt zijn laatste hoek op de tegel alsof hij nog meet"
"public/pidlane-telemetrie.js@@  const kand=geleerd || (Math.abs(nul[2])<0.7 ? [0,0,-1] : [0,1,0]);@@  const kand=geleerd || [0,0,-1];@@test-telemetrie.js@@een plat liggende telefoon heeft geen vooruit: helling en kanteling worden onzin"
"public/pidlane-plload.js@@    // Een telefoonsensor (TL..) evenmin.\n    if(typeof plIsTelemetrie==='function' && plIsTelemetrie(pid)) continue;@@    // Een telefoonsensor (TL..) evenmin.@@bproef-telemetrie.js@@de pollus stuurt een telefoonsensor (TL01) als commando naar de auto"
"public/pidlane-bt.js@@  if(/^TL[0-9A-F]{2}1?$/i.test(String(cmd||'').trim())){@@  if(false){@@bproef-telemetrie.js@@sendCmd laat een telefoonsensor door naar de adapter"
"public/pidlane-telemetrie.js@@  if (!houderNu().vast) return null;\n  const h=nu();@@  const h=nu();@@test-telemetrie.js@@hellingVast() geeft een helling terwijl de telefoon los ligt: de caravanrit rekent met de bewegingen van je schoot"
"public/pidlane-caravan.js@@  if(!bruikbaar) return { climb:caravanDetectClimb(load,speed,throttle,trend), bron:'obd' };@@  if(!bruikbaar) return { climb:'vlak', bron:'obd' };@@test-helling.js@@zonder helling valt de caravanrit niet meer terug op de motorregel: elke klim leest als vlak"
"public/pidlane-caravan.js@@(trend===null || Math.abs(trend)<=CARAVAN_HELLING.maxTrend)@@true@@test-helling.js@@de helling telt ook bij optrekken en remmen, waar de hoek versnelling meet en geen weg"
"public/pidlane-caravan.js@@  const climb = helling>=CARAVAN_HELLING.drempel ? 'klim' : helling<=-CARAVAN_HELLING.drempel ? 'afdaling' : 'vlak';@@  const climb = helling<=-CARAVAN_HELLING.drempel ? 'klim' : helling>=CARAVAN_HELLING.drempel ? 'afdaling' : 'vlak';@@test-helling.js@@klim en afdaling omgedraaid: bergop krijg je de uitroltip"
"public/pidlane-caravan.js@@  if(!tot || !b.helling) return 'inschatting@@  if(!tot) return 'inschatting@@test-helling.js@@het caravanrapport zegt \"gemeten met de helling\" terwijl er geen helling was"
"public/pidlane-rit.js@@  const stijgend=Object.entries(stats).filter(([pid,s])=>pid!=='TL01'&&s.trend>15)@@  const stijgend=Object.entries(stats).filter(([pid,s])=>s.trend>15)@@test-helling.js@@de ritanalyse meldt dat de helling \"opliep, normaal bij opwarmen\""
"public/pidlane-bt.js@@        if(overgenomen()){ btDiag('Guard stopt: een volledige@@        if(false){ btDiag('Guard stopt: een volledige@@test-herverbindguard.js@@de guard verbindt toch terwijl een volledige verbinding begon: twee sockets op één adapter"
"public/pidlane-bt.js@@        if(overgenomen()){ btDiag('Re-init na herverbinden overgeslagen@@        if(false){ btDiag('Re-init na herverbinden overgeslagen@@test-herverbindguard.js@@de warme reset van de guard valt midden in de protocoldetectie van een nieuwe verbinding — de Aygo van 07-10"
"public/pidlane-bt.js@@    if(_verbindingHeeftEigenaar(now)){@@    if(false){@@test-herverbindguard.js@@de guard herverbindt terwijl connectSerial al loopt of gepland staat"
"public/pidlane-bt.js@@  } else if(_hervatActief() && !window._plHervat.herscan){@@  } else if(false){@@test-herverbindguard.js@@een automatische herverbinding vraagt meteen om een protocol, zonder eerst zelf nog eens te zoeken"
"public/pidlane-bt.js@@      if(plAdapterStil(autoResp, ati)){ toonAdapterStil(); return; }\n@@@@bproef-adapterstil.js@@een adapter die niet op pair staat krijgt weer de protocolkeuze (#476)"
"public/pidlane-data.js@@  return !schoon(autoResp) && !schoon(atiResp);@@  return !schoon(autoResp);@@test-protocolkeuze.js@@een adapter die op ATI antwoordt heet toch stil (#476)"
"public/pidlane-bt.js@@  if(!heeftAuto){\n    const hint=document.createElement('div');@@  if(false){\n    const hint=document.createElement('div');@@test-protocolkeuze.js@@een mislukte detectie zegt niet meer groot dat het contact waarschijnlijk uit staat"
"public/pidlane-bt.js@@return p ? _bleLaag(p) : null; }@@return p || null; }@@bproef-ble.js@@de BLE-plugin krijgt weer losse argumenten: geen enkele BLE-adapter wordt gevonden"
"public/pidlane-bt.js@@ && typeof ch.writeValueWithoutResponse==='function') await@@) await@@bproef-ble.js@@een browser zonder de nieuwere schrijffunctie meldt weer verbonden zonder dat er iets verstuurd wordt"
"public/pidlane-bt.js@@  try { w.device.gatt.disconnect(); }@@  try { void 0; }@@bproef-ble.js@@Verbreken laat de adapter in de browser niet los: een andere app of telefoon komt er niet bij"
"public/pidlane-bt.js@@  return ()=> _plPoging!==poging || (window._btGen||0)!==gen || demoMode!==demo || !connected;@@  return ()=> false;@@bproef-ble.js@@een oude sensorronde loopt door na een weggevallen verbinding en wist de stand van de nieuwe (#815)"
"public/pidlane-uihelpers.js@@PLStrook.actief()) PLStrook.sluit(); }@@PLStrook.actief()) void 0; }@@bproef-ble.js@@na Verbreken tijdens het verbinden blijft de strook om het kenteken vragen (#815)"
"public/pidlane-bt.js@@if (web && e.name === 'NotFoundError') webFout(@@if (false) webFout(@@bproef-ble.js@@op Windows de COM-lijst wegklikken loopt weer dood: een BLE-adapter komt nooit in beeld"
"public/pidlane-browser.js@@    if (ROUTES[f.laatst]) return f.laatst;@@    void 0;@@test-browser.js@@de browser vraagt bij elke verbinding opnieuw: COM-poort of Bluetooth"
"public/pidlane-browser.js@@return f.poorten ? 'com' : 'vraag';@@return 'vraag';@@test-browser.js@@wie al via een COM-poort reed krijgt ineens een vraag"
"public/pidlane-browser.js@@if (e && e.name === 'AbortError') return 'geannuleerd';@@if (false) return '';@@test-browser.js@@deelvenster gesloten op een iPhone: er komt alsnog een download achteraan"
"public/pidlane-bt.js@@  webBtDicht();   // ook na@@  // ook na@@bproef-ble.js@@herverbinden na een zwijgende adapter laat de oude luisteraar hangen: elk antwoord dubbel"
"public/pidlane-bt.js@@this._aan=this.kan() && this.wil(this.naam());@@this._aan=this.wil(this.naam());@@test-basisstand.js@@de rustige stand neemt ook een COM-poort of de MX+ over"
"public/pidlane-bt.js@@return k ? k==='1' : isVgate(naam);@@return k==='1';@@test-basisstand.js@@een Vgate krijgt de rustige stand niet vanzelf"
"public/pidlane-bt.js@@ && !/vlinker/i.test(String(naam||''));@@;@@test-basisstand.js@@een vLinker wordt behandeld als een Vgate"
"public/pidlane-pids.js@@health:window.PLBasis?.actief() ? _vorigProfiel(vin).health||null@@health:false ? null@@test-basisstand.js@@de rustige stand bewaart sensoren als goedgekeurd terwijl er niets gekeurd is"
"public/pidlane-bt.js@@  if(rustig) await sendBT('ATPC', 1500);@@@@test-herstel.js@@na CAN ERROR gaat het protocol niet opnieuw open: de stap vóór een stilte"
"public/pidlane-bt.js@@    const _sp=_rustig ? null : await@@    const _sp=await@@bproef-ble.js@@de rustige stand meet bij het verbinden toch de snelheid"
"public/pidlane-bt.js@@  if(_rustig){\n    PLRustig.sensoren();@@  if(false){\n    PLRustig.sensoren();@@bproef-ble.js@@de rustige stand loopt bij het verbinden toch alle sensoren na"
"public/pidlane-rustig.js@@return (_beurt[a] || 0) - (_beurt[b] || 0);@@return 0;@@test-rustig.js@@altijd dezelfde twee gasten: de andere sensoren komen nooit aan de beurt"
"public/pidlane-rustig.js@@    return top.concat(rest.slice(0, half), top, rest.slice(half));@@    return top.concat(rest, top, gast.slice(0, 2));@@test-rustig.js@@Visueel vraagt meer dan zes sensoren per ronde: de adapter krijgt het toch drukker"
"public/pidlane-rustig.js@@loopt[k] && loopt[k].aan;@@false;@@test-rustig.js@@een opname of proefrit krijgt de helft van zijn sensoren niet omdat Visueel openstaat"
"public/pidlane-rustig.js@@    if (nTop && vlot()) {@@    if (false) {@@test-rustig.js@@de cadans kent de dubbele beurt niet: een gemiste beurt wordt weer uitval"
"public/pidlane-rustig.js@@    _fout[pid] = (_fout[pid] || 0) + 1;\n    return true;@@    return false;@@test-rustig.js@@een fout van de adapter telt als een sensor die niet antwoordt"
"public/pidlane-datalog.js@@if(r ? r.klaar : (@@if((@@test-rustig.js@@de AI gaat met een Vgate weer open na 12 s, met een deel van de sensoren"
"public/pidlane-rustig.js@@klaar: !mist.length || tijdOp,@@klaar: !mist.length,@@test-rustig.js@@één sensor die niet komt houdt de AI eeuwig dicht"
"public/pidlane-rustig.js@@return Math.max(ms, Math.min(CFG.maxMs,@@return Math.min(ms, Math.min(CFG.maxMs,@@test-rustig.js@@AI Datalog stopt voordat elke sensor aan de beurt was"
"public/pidlane-bt.js@@    if(!isVgate(this.naam())) return;\n    let r='';@@    let r='';@@test-basisstand.js@@elke adapter krijgt een vraag die alleen een Vgate kent"
"public/pidlane-bt.js@@    if(!_herstel) await PLBasis.leesFirmware(_elmSend);\n@@@@bproef-ble.js@@de firmware van de Vgate wordt nooit gevraagd"
"public/pidlane-rustig.js@@return nu - nieuw[h.id] >= eis;@@return true;@@test-rustig.js@@waarden van verschillende momenten geven meteen een valse bevinding"
"public/pidlane-rustig.js@@    if (!_gold) return '';@@    if (!actief()) return '';@@test-rustig.js@@na het verbreken hoort de AI niet meer dat de adapter de fouten gaf"
"public/pidlane-plload.js@@  if(window.PLRustig && PLRustig.actief()) return PLRustig.cfg.rustMs;\n@@@@bproef-ble.js@@de rustige stand rust niet tussen de rondes"
"public/pidlane-foutcodes.js@@PLBasis.actief()) c = null;@@PLBasis.actief()) void 0;@@bproef-ble.js@@een stille adapter geeft geen foutcodes in plaats van niet gelezen"
"public/pidlane-aanlevering.js@@    if (rustig && rustig.aiBlok()) r.push(rustig.aiBlok());@@@@bproef-ble.js@@de AI weet niet wat de adapter wel en niet levert"
"public/pidlane-bt.js@@if(_basis && PLBasis.ble()) await _elmSend('ATZ',3000); else @@@@bproef-ble.js@@de rustige stand start toch met ATWS"
"public/pidlane-bt.js@@    if(_plSt.bron==='basis'){ @@    if(false){ @@bproef-ble.js@@de rustige stand meet toch zelf een wachttijd en groepen"
"public/pidlane-bt.js@@  PLBasis._klaarT=Date.now();@@@@bproef-ble.js@@de pauze van de rustige stand doet niets"
"public/pidlane-bt.js@@    if(past.length) return past;@@@@test-basisstand.js@@de rustige stand probeert kanalen weer blind"
"public/pidlane-bt.js@@if(/CAN ?ERROR/i.test(r)) t.can++; else @@@@test-basisstand.js@@CAN ERROR wordt niet geteld: beide ritten lijken foutloos"
"public/pidlane-plload.js@@&&!window.PLBasis?.actief();@@;@@bproef-ble.js@@de rustige stand vraagt toch groepen"
"public/pidlane-uitgebreid.js@@    if (window.PLBasis && PLBasis.actief()) {@@    if (false) {@@bproef-ble.js@@de rustige stand vraagt toch fabrikantcodes"
"public/pidlane-bt.js@@  ['000018f0-@@  ['000018ff-@@bproef-ble.js@@een Vgate met dienst 18F0 wordt gevonden maar gaat nooit open"
"public/pidlane-bt.js@@    if (!e || e.name !== 'NotFoundError') throw e;\n    btDiag('Web BT: geen@@    throw e;\n    btDiag('Web BT: geen@@bproef-ble.js@@een adapter met een onbekend kanaal meldt weer dat er niets gekozen is"
"public/pidlane-bt.js@@  [BLE_SERVICE2, BLE_CHAR2, BLE_CHAR2],@@  [BLE_SERVICE2, BLE_SERVICE2, BLE_SERVICE2],@@bproef-ble.js@@het Vgate-kanaal vraagt weer het dienstnummer als kenmerk en gaat nooit open"
"public/pidlane-bt.js@@  let eind=start+timeoutMs;\n  while(Date.now()<eind){@@  let eind=start+4000;\n  while(Date.now()<start+4000){@@bproef-ble.js@@BLE wacht weer vast 4 s: het zoeken van een K-lijn-auto wordt afgebroken"
"public/pidlane-bt.js@@  const PL_0100_POGINGEN=3;@@  const PL_0100_POGINGEN=1;@@bproef-storing.js@@één NO DATA op de eerste 0100 en de Fiat 500 (29-bit) draait weer op CAN 11-bit (#614)"
"public/pidlane-bt.js@@  if(M && algemeen){@@  if(M){@@test-dtcomschrijving.js@@een Peugeot met P1340 krijgt weer de BMW-uitleg"
"public/pidlane-bt.js@@(d==='1'||d==='2');@@d==='1';@@test-dtcomschrijving.js@@een U2-netwerkcode van één merk leent weer de tekst van een ander merk"
"public/pidlane-bt.js@@  if(window._emptyStreak>=6 && connected && !demoMode){@@  if(window._emptyStreak>=600 && connected && !demoMode){@@bproef-storing.js@@een stille adapter wordt niet meer gemerkt: de pollus blijft verbonden en vraagt door in het niets"
"public/pidlane-bt.js@@  _elmWeigerLog.push({ t: Date.now(), cmd: String(cmd || '').slice(0, 12), reden: _elmPoortReden,@@  _elmWeigerLog.push({ t: Date.now(), cmd: String(cmd || '').slice(0, 12), reden: '',@@test-weigerlog.js@@een weigering zegt weer niet waarom de poort dicht stond: opstarten en herverbinden zijn niet te scheiden (#509)"
"public/pidlane-bt.js@@      acht = (typeof A.weg === 'function' && A.weg()) ? 0 :@@      acht = false ? 0 :@@test-weigerlog.js@@een weigering terwijl de app in de achtergrond ligt telt niet als achtergrond (#509)"
"public/pidlane-telemetrie.js@@  const u=zwaarte(ag, aL, aD, ax.voor, ax.rechts);@@  const u=zwaarte(ag, 0, aD, ax.voor, ax.rechts);@@test-telemetrie.js@@remmen leest weer als voorover hellen: de rijversnelling gaat er niet af — #404"
"public/pidlane-telemetrie.js@@  const aD=(versD && typeof kmh==='number') ? -(kmh/3.6)*_gier : 0;@@  const aD=(versD && typeof kmh==='number') ? (kmh/3.6)*_gier : 0;@@test-telemetrie.js@@de bochtcorrectie heeft het verkeerde teken: een bocht leest als dubbele kanteling — #404"
"public/pidlane-telemetrie.js@@  _voor=null; _leer={ som:[0,0,0], n:0 };@@  _leer={ som:[0,0,0], n:0 };@@test-telemetrie.js@@na nulstellen in een andere houder blijft de oude rijrichting staan — #404"
"public/pidlane-visprofiel.js@@  else if(x.soort==='draai') f.setAttribute('transform', 'rotate('+(-v).toFixed(1)+' 100 100)');@@  else if(x.soort==='draai') f.setAttribute('transform', 'rotate('+(v).toFixed(1)+' 100 100)');@@test-visprofiel.js@@de kunstmatige horizon draait de verkeerde kant op: rechts omlaag leest als links omlaag"
"public/pidlane-visprofiel.js@@  const v=klem(val, x.lo, x.hi);@@  const v=Number(val)||0;@@test-visprofiel.js@@een onzinwaarde schuift de horizon uit het beeld"
"public/pidlane-functietest.js@@    if(/^tel(-|emetrie$)/.test(p.id)) return;@@    void 0;@@test-functietest.js@@de Full function test rekent de auto de telefoonweergaven aan als ongeschikt"
"public/pidlane-telemetrie.js@@  const gL=dot(lin, ax.voor)/G, gD=dot(lin, ax.rechts)/G;@@  const gL=dot(lin, ax.voor)/G, gD=-dot(lin, ax.rechts)/G;@@test-telemetrie.js@@de G-cirkel zet een bocht naar links aan de rechterkant"
"public/pidlane-telemetrie.js@@      if (hz.vast){ updPID(pid, w[pid]); _s.n++; }@@      if (true){ updPID(pid, w[pid]); _s.n++; }@@test-telemetrie.js@@een telefoon op schoot of los in een vakje telt mee in rapport, AI en bevindingen"
"public/pidlane-telemetrie.js@@  if (!o.genuld) return { vast:false, reden:'geen-nulstand' };\n@@@@test-telemetrie.js@@zonder nulstand geldt de telefoon als vast, ook al heeft niemand gezegd dat hij in een houder zit"
"public/pidlane-telemetrie.js@@    wiebelBij([w[0]-wg*ref[0], w[1]-wg*ref[1], w[2]-wg*ref[2]], nu);@@    wiebelBij(w, nu);@@test-telemetrie.js@@gieren telt als wiebel: elke rotonde maakt de telefoon in de houder onbetrouwbaar"
"public/pidlane-telemetrie.js@@  if (!(o.okMs>=HOUDER.rustMs)) return { vast:false, reden:'wacht' };\n@@@@test-telemetrie.js@@een telefoon die net is teruggezet telt meteen weer mee, zonder 2 s rust"
"public/pidlane-telemetrie.js@@  if (!houderNu().vast) return;\n  if (_nul && aL!==null)@@  if (_nul && aL!==null)@@test-telemetrie.js@@hard remmen telt als rijsituatie terwijl de telefoon los wiebelt"
"public/pidlane-telemetrie.js@@  if (typeof o.wiebel!=='number' || o.wiebelMs>=HOUDER.wiebelMs) return@@  if (typeof o.wiebel!=='number' || o.wiebel>HOUDER.maxWiebel) return@@test-telemetrie.js@@één drempel of kuil maakt de telefoon in de houder 5 s grijs: de auto knikt, niet de houder"
"public/pidlane-telemetrie.js@@  const vMs=typeof o.verschovenMs==='number' ? o.verschovenMs : Infinity;@@  const vMs=Infinity;@@test-telemetrie.js@@een remstoot of drempel maakt de kanteling meteen grijs: verschoven telt zonder dat hij aanhoudt"
"public/pidlane-telemetrie.js@@  const aD=(versD && typeof kmh==='number')@@  const aD=(vers && typeof kmh==='number')@@test-telemetrie.js@@een bocht op een volle bus (010D ouder dan 2 s) geeft weer een schijnkanteling en grijs"
"public/pidlane-telemetrie.js@@        _houderS.redenMs[hz.reden]=(_houderS.redenMs[hz.reden]||0)+dt;\n@@@@test-telemetrie.js@@het verslag zegt niet meer waaróm de telefoon niet vast was: de volgende rit bewijst niets"
"public/pidlane-telemetrie.js@@  const rest=p-Math.max(-m, Math.min(m, p));@@  const rest=p;@@test-telemetrie.js@@heuvelaf telt de helling weer als een verschoven telefoon"
# ── de beheerdersdemo (#409) ──
"public/pidlane-demo.js@@    try { return typeof window.isAdmin === 'function' && !!window.isAdmin(); }@@    try { return true; }@@test-demozandbak.js@@elke demo is een beheerdersdemo: een reviewer zonder login laat de echte AI rekenen — #409"
"public/pidlane-demo.js@@    if (!isDemo()) return false;\n    try { return typeof window.isAdmin@@    try { return typeof window.isAdmin@@test-demozandbak.js@@een beheerder buiten de demo telt als beheerdersdemo — #409"
"public/pidlane-demo.js@@ && !(beheer && WEIGER[i].beheer)) return WEIGER[i].reden;@@ && !beheer) return WEIGER[i].reden;@@test-demozandbak.js@@de beheerdersdemo stuurt verzonnen ritten naar de referentiedata en de applog — #409"
"public/pidlane-demo.js@@reden: 'de AI rekent niet op een verzonnen auto', beheer: true },@@reden: 'de AI rekent niet op een verzonnen auto' },@@test-demozandbak.js@@de beheerdersdemo krijgt toch het voorbeeldrapport: de AI-aanroep blijft dicht — #409"
"public/pidlane-plfetch.js@@PLDemo.netBesluit(pad, opties, PLDemo.volledig())@@PLDemo.netBesluit(pad, opties)@@test-demozandbak.js@@plFetch geeft de beheerdersdemo niet door: apiFetch vraagt de AI en krijgt een 403 — #409"
"public/pidlane-fuel.js@@ && !PLDemo.volledig()) return PLDemo.aiVoorbeeld(prompt, extra);@@) return PLDemo.aiVoorbeeld(prompt, extra);@@test-demozandbak.js@@de beheerdersdemo krijgt het voorbeeldrapport in plaats van de AI — #409"
"public/pidlane-motortype.js@@  if(window.PLDemo && PLDemo.actief() && !PLDemo.volledig()){@@  if(window.PLDemo && PLDemo.actief()){@@test-demozandbak.js@@de beheerdersdemo slaat geen bestanden op — #409"
# ── diesel: eigen sensoren op dezelfde weergaven (#393) ──
"public/pidlane-motortype.js@@  if(_isMild(vehicleInfo, mt)) return@@  if(false) return@@test-hybridebasis.js@@een mHEV heet weer hybride en krijgt de EV-logica"
"public/pidlane-motortype.js@@  return vorm === 'mild' || (!vorm && /\bmhev\b/.test(String(mt||'').toLowerCase()));@@  return vorm === 'mild';@@test-aandrijfprofiel.js@@de motornaam mHEV maakt geen mild hybride meer"
"public/pidlane-demo.js@@  if(car && car.aandrijving){ vehicleInfo.aandrijving=car.aandrijving;@@  if(false){ vehicleInfo.aandrijving=car.aandrijving;@@bproef-demoaandrijving.js@@de demo-auto krijgt zijn aandrijfvorm niet: elke demo-hybride is een gewone hybride"
"public/pidlane-auth.js@@    const o=demoAandrijving(pid, ap && (ap.vorm || (ap.elektrisch ? 'vol' : null)), t, _ds[pid]);@@    const o=undefined;@@bproef-demoaandrijving.js@@demo() rijdt weer elke auto als een benzine-CX-5"
"public/pidlane-auth.js@@  if(pid==='0101') _ds[pid]=0; @@  if(pid==='0101') _ds[pid]=Math.random()>.5?1:0; @@test-demopakket.js@@het motorlampje in de demo knippert aan en uit"
"public/pidlane-auth.js@@  if(pid==='013C') _ds[pid]=520+rijcyclus*120; @@  @@test-demopakket.js@@de katalysatortemperatuur in de demo is weer ruis rond 580 °C"
"public/pidlane-data.js@@'018E','019E'] },@@'018E','019E','015C'] },@@test-demopakket.js@@de demo-Mazda krijgt een PID die de echte CX-5 niet meldt"
"public/pidlane-demo.js@@    ? car.pids.filter(p=>getPidDef(p))@@    ? demoPIDsForFuel(vehicleInfo.brandstof||demoVin.brandstof, vehicleInfo.verbranding)@@test-demopakket.js@@de demo negeert het eigen pakket van de demo-auto"
"public/pidlane-visprofiel.js@@  if(elektrisch(motor))\n    hier=hier.map(@@  if(false)\n    hier=hier.map(@@test-hybridemeters.js@@de elektrische variant per plek valt weg: Hyperlane toont weer toerental 0 op een hybride"
"public/pidlane-visprofiel.js@@  if(x.zoekEerst) zoekHits();@@@@test-hybridemeters.js@@de HV-accu verliest weer van de inlaatlucht"
"public/pidlane-visprofiel.js@@zoek:/^(?!.*(12 ?v|\baux|battery sensor|hulpaccu)).*(@@zoek:/^.*(@@test-hybridemeters.js@@de 12V-accusensor komt weer op de HV-accuplek"
"public/pidlane-visprofiel.js@@  if(motor==='diesel' || dieselHybride(motor))@@  if(motor==='diesel')@@test-hybridemeters.js@@een diesel-hybride krijgt weer lambda in plaats van roetfilter"
"public/pidlane-visprofiel.js@@(x.evTekst && motorStil()) ?@@(false) ?@@test-hybridemeters.js@@op de accu staat weer 0,0 L/100"
"public/pidlane-hyperlane.js@@  if(n(i.koel) && i.koel<KOUD_C && !i.motorStil) return 'koud';@@  if(n(i.koel) && i.koel<KOUD_C) return 'koud';@@test-hybridemeters.js@@een plug-in op de accu zegt weer de hele rit MOTOR KOUD"
"public/pidlane-hyperlane.js@@  return t>=(doel>r.i ? MODUS_OP_S : MODUS_AF_S) ? uit(doel, doel, 0) : uit(r.i, doel, t);@@  return uit(doel, doel, 0);@@test-hyperlane.js@@de rijstijl in Auto springt weer bij elk tikje gas: de wachttijd is weg"
"public/pidlane-hyperlane.js@@  while(i<3 && m>=MODUS_GRENS[i]+MODUS_HYST) i++;@@  while(i<3 && m>=MODUS_GRENS[i]) i++;@@test-hyperlane.js@@de hysterese omhoog is weg: net boven een grens wisselt het label al"
"public/pidlane.css@@.vis.vhl-menu-open .vis-lampen { visibility:hidden; }@@@@bproef-hyperlane.js@@het standmenu valt weer achter de lampjes van motor en accu"
"public/pidlane-hyperlane.js@@  if(x.ev) return { w:'EV', e:'', l:'ELEKTRISCH' };@@@@test-hyperlane.js@@een hybride op de accu toont verbruik 0,0 of gas groot in het midden — #716"
"public/pidlane-hyperlane.js@@  if(hard && trek>0) return race ? Math.min(trek, race) : trek;@@@@test-hyperlane.js@@trekmodus vergeten: met een caravan lopen de lampjes bij vol gas weer naar het racepunt — #742"
"public/pidlane-hyperlane.js@@  if(hard && trek>0) return race ? Math.min(trek, race) : trek;@@  if(hard && trek>0) return trek;@@test-hyperlane.js@@trekmodus voorbij het racepunt: de lampjes lopen voorbij 90% van de rode streep — #742"
# 19-11-2026 weggehaald: "staand op volledig scherm ligt een bevinding midden over het hoofdgetal" (#716).
# Sinds #746 staat een bevinding niet meer als kaart in het vak (een pop-up bovenin), en staand vult
# Hyperlane de hoogte vanaf boven: zonder position:fixed komt het vak boven de ringen en niet over het
# middengetal. De mutatie bouwde dus geen fout meer na. Het trekpaneel bij Hyperlane: bproef-volscherm.js.
"public/pidlane-berekend.js@@  if (hv && vraag>VRAAG_RUST) return@@  if (false) return@@test-hybridemeters.js@@de vermogensvraag ziet het pedaal niet meer: alleen nog laden"
"public/pidlane-berekend.js@@  if (d.elektrisch && !o.elektrisch) return null;@@@@test-hybridemeters.js@@de vermogensvraag verschijnt ook op een auto zonder elektrische aandrijving"
"public/pidlane-visprofiel.js@@  if(motor==='diesel' || dieselHybride(motor))@@  if(false)@@test-visprofiel.js@@een diesel krijgt weer lambda rond 1,00, de brandstoftrims en de ontsteking — #393"
"public/pidlane-visprofiel.js@@  const p=voor(id, motor, opts && opts.ruim ? '*' : standNu());@@  const p=zoek(id);@@test-visprofiel.js@@Slim visueel zet op een diesel de roetfilter-PIDs niet aan: het scherm blijft leeg — #393"
"public/pidlane-visueel.js@@PF().indeling(pr, bruikbaar, motor, profielOpts())@@PF().indeling(pr, bruikbaar, undefined, profielOpts())@@test-visprofiel.js@@Slim visueel geeft de motorsoort niet door: een diesel ziet de benzinekaart — #393"
# ── Slim visueel: een plek zelf invullen (06-10-2026) ──
"public/pidlane-visprofiel.js@@eenheid:'°', soort:'thermo', lo:40, hi:150, dec:0, zoek:/olie|oil/i },@@eenheid:'°', soort:'thermo', lo:40, hi:150, dec:0 },@@test-visprofiel.js@@OLIE blijft leeg op de CX-5 terwijl de eigen motorolietemperatuur er is"
"public/pidlane-visprofiel.js@@      if(x.keten.indexOf(q)<0 && (bezet.indexOf(q)>=0 || eigen.indexOf(q)>=0)) continue;@@@@test-visprofiel.js@@een gekozen sensor staat twee keer in beeld, op zijn eigen plek en op de gekozen"
"public/pidlane-visprofiel.js@@  if(kz) k.push(kz);@@@@test-visprofiel.js@@de eigen keuze voor een plek wordt bewaard maar nooit getekend"
"public/pidlane-visprofiel.js@@function html(id, ind){\n  const p=voorInd(id, ind);@@function html(id, ind){\n  const p=voor(id, ind && ind.motor);@@test-visprofiel.js@@een gekozen accuspanning staat op BUITEN met het label Buiten en de schaal in graden"
"public/pidlane-visueel.js@@      if(t) kiesPlek(t.id.slice(6));@@      if(t) void 0;@@bproef-visplek.js@@tikken op een plek van Slim visueel doet niets: de keuzelijst opent nooit"
"public/pidlane-visprofiel.js@@((!w && typeof standTekst==='function' && standTekst(val, pid)) || tekst(vx, x.dec))@@(tekst(vx, x.dec))@@bproef-visplek.js@@een versnelling op een plek van Visueel staat er als 2 in plaats van Second gear — #683"
"public/pidlane-visprofiel.js@@        diesel:{ hi:6000 } },@@        diesel:{} },@@test-visprofiel.js@@de neonring van een diesel loopt tot 8000 tpm: 3000 staat er als bijna stationair — #393"
"public/pidlane-visueel.js@@  if(Math.abs(dx)<VEEG_MIN || Math.abs(dx)<1.5*Math.abs(dy)) return 0;@@  if(Math.abs(dx)<VEEG_MIN) return 0;@@test-visueel.js@@een schuine scroll over de meter wisselt de weergave"
"public/pidlane-visueel.js@@  return dx<0 ? 1 : -1;@@  return dx<0 ? -1 : 1;@@test-visueel.js@@naar links vegen gaat terug in plaats van verder"
"public/pidlane-visprofiel.js@@  return R[i<0 ? 0 : (i-1+R.length) % R.length];@@  return R[i<0 ? 0 : Math.max(0, i-1)];@@test-visprofiel.js@@naar rechts vegen blijft op Basis hangen in plaats van rond te gaan"
# ── Vermogen, Ritlandschap en Rust (30-12-2026) ──
"public/pidlane-visprofiel.js@@  return motor && !elektrisch(motor) ? RONDE.filter(@@  return motor && elektrisch(motor) ? RONDE.filter(@@test-visprofiel.js@@Vermogen staat bij benzine en is bij een hybride weg"
"public/pidlane-visueel.js@@P.volgende(profielNu(), motor);@@P.volgende(profielNu());@@bproef-visbeeld.js@@vegen op een benzineauto komt toch langs Vermogen"
"public/pidlane-visprofiel.js@@const RONDE = ['basis','hyperlane',@@const RONDE = ['basis','temp','hyperlane',@@test-visprofiel.js@@een verborgen weergave staat weer in het rondje"
"public/pidlane-visprofiel.js@@    if(x.soort==='beeld'){ if(window.PLVisBeeld) PLVisBeeld.zet(x.rol, x.ruw ? val : vx, st); return; }@@    if(x.soort==='beeld') return;@@bproef-visbeeld.js@@de waarden bereiken het doek niet: Rust toont een streepje"
"public/pidlane-rontgen.js@@  const gratis=draait && isN(d.verbruik)@@  const gratis=false && isN(d.verbruik)@@test-rontgen.js@@de motor brandt door terwijl er geen brandstof in gaat"
"public/pidlane-rontgen.js@@vuur:orde.indexOf(i+1)*720/aantal@@vuur:i*720/aantal@@test-rontgen.js@@de cilinders ontsteken op volgorde in plaats van 1-3-4-2"
"public/pidlane-rontgen.js@@if(k && k<=n && r.indexOf(k)<0)@@if(k && r.indexOf(k)<0)@@test-rontgen.js@@een code voor een cilinder die er niet is kleurt toch iets rood"
"public/pidlane-rontgen.js@@  if(!isN(d.toeren)) return zeg('Toerental niet gemeten', '');@@@@test-rontgen.js@@zonder toerental heet de motor stil te staan"
"public/pidlane-visbeeld.js@@  if(oud('toeren')) d.toeren=null;@@@@bproef-rontgen.js@@de motor draait door op een oud toerental"
"public/pidlane-rontgen.js@@const VERDER_MS = 4000;@@const VERDER_MS = 0;@@bproef-rontgen.js@@bij elke herbouw van de meter valt de motor uit elkaar en bouwt hij zich weer op"
"public/pidlane-rontgen.js@@return volt>.45 ? 'rijk' : 'arm';@@return volt>.45 ? 'arm' : 'rijk';@@test-rontgen.js@@de lambdasondes kleuren arm als rijk"
"public/pidlane-rontgen.js@@const b=kpa/100; return b<10@@const b=kpa; return b<10@@test-rontgen.js@@brandstofdruk staat in kPa met bar erachter"
"public/pidlane-rontgen.js@@f<370 || f>480 || !(kracht>0) ? 0@@f<370 || f>480 ? 0@@test-rontgen.js@@de verstuivers spuiten door terwijl je gratis rolt"
"public/pidlane-visbeeld.js@@const R=lig ? ['Dit toestel kan', 'de motor niet in 3D', 'tekenen'] :@@const R=false ? [] :@@bproef-visbeeld.js@@zonder WebGL is de uitleg tussen de getallen onleesbaar klein"
"public/pidlane-visbeeld.js@@kat:isN(d.kat) ? vers('kat') : vers('gas'), @@@@bproef-rontgen.js@@de katalysator blijft koud getekend, hoe heet hij ook is"
"public/pidlane-rontgen.js@@const s=nu ? 1 : 0;@@const s=0;@@test-rontgen.js@@op de grens springen de cilinders steeds aan en uit"
"public/pidlane-rontgen.js@@const eerste=b.n===4 && !/mazda/i.test(String(merk||'')) ? 1 : 0;@@const eerste=0;@@test-rontgen.js@@een VW dooft de buitenste cilinders in plaats van 2 en 3"
"public/pidlane-rontgen.js@@return d.koel>=70 && d.koel<HEET@@return !(d.koel>=HEET)@@test-rontgen.js@@met een koude motor of zonder koelwater beweert hij toch dat er cilinders uit staan"
"public/pidlane-visbeeld.js@@return v && v.cilinderuit ? v.cilinderuit==='ja'@@return v && v.cilinderuit ? true@@bproef-rontgen.js@@Nee bij Mijn voertuigen dooft toch cilinders"
"worker.js@@  cilinderuit: { soort: \"keuze\", uit: [\"ja\", \"nee\"] },@@@@test-klantplatform.js@@de keuze cilinders uitzetten wordt niet bewaard"
"public/pidlane-rontgen.js@@if(x) x.loseContext(); }@@}@@bproef-rontgen.js@@elke keer openen houdt een WebGL-context vast"
"public/pidlane-garage.js@@    if (v.motor && p.motor && p.motor !== v.motor && p.motor.replace(/, \d+ cilinders?$/, '') === v.motor) uit.motor = p.motor;@@    if (v.motor && p.motor && p.motor !== v.motor) uit.motor = p.motor;@@test-garage.js@@het RDW overschrijft de motornaam die de klant zelf typte"
"public/pidlane-visbeeld.js@@function isDag(t){ return zonHoogte(t)>0; }@@function isDag(t){ const u=new Date(t).getUTCHours(); return u>=5 && u<20; }@@test-visbeeld.js@@een vast uur in plaats van de zon: de witte ring verblindt op een decemberavond"
"public/pidlane-visbeeld.js@@RING[isDag(_klok || Date.now()) ? 'dag' : 'nacht']@@RING.dag@@bproef-visbeeld.js@@Analoog blijft 's avonds wit"
"public/pidlane-visbeeld.js@@dt<=0 || dt>GAT_S) return m;@@dt<=0) return m;@@test-visbeeld.js@@een gat in de meting telt als gereden afstand"
"public/pidlane-visbeeld.js@@p.g>HELT ? 'op' : p.g<-HELT ? 'af' : 'vlak'@@p.g>HELT ? 'af' : p.g<-HELT ? 'op' : 'vlak'@@test-visbeeld.js@@klimmen en dalen zijn verwisseld"
"public/pidlane-visbeeld.js@@  return d>=.6 ? 'weg' : d<=.3 ? 'verbruik' : (vorig || 'verbruik');@@  return 'weg';@@test-visbeeld.js@@zonder telefoon in de houder beweert het landschap toch een weg"
"public/pidlane-visbeeld.js@@isN(x.verbruik) && x.verbruik<.3 ? 'Je rolt gratis' : 'Gas los'@@'Je rolt gratis'@@test-visbeeld.js@@gas los heet altijd gratis, ook als er brandstof gaat"
"public/pidlane-visbeeld.js@@  if(k===null) return GRIJS;@@  if(k===null) k=-1;@@test-visbeeld.js@@onbekend verbruik kleurt zuinig"
"public/pidlane-visbeeld.js@@  const P=[]; let e=r ? r.km*1000-r.buf.m : 0;@@  const P=[]; let e=0;@@test-visbeeld.js@@het lint ligt niet op de plek waar je het reed"
"public/pidlane-visbeeld.js@@    if(a<0) return { s:s, h:P[0].h, l:null, echt:false };@@@@test-visbeeld.js@@vóór het begin van de rit verzint het landschap een gereden weg met verbruik"
"public/pidlane-hyperlane.js@@ && !w.querySelector('.vhl-vorm')) return;@@) return;@@bproef-visbeeld.js@@het Ritlandschap staat weer op een dood zwart vlak"
"public/pidlane-visbeeld.js@@  if(s.advies==='terug') return@@  if(s.advies==='terug' && !t) return@@test-visbeeld.js@@een coachtip verdringt het advies om terug te schakelen op de klim"
"public/pidlane-visueel.js@@  try{ if(window.PLVisBeeld) PLVisBeeld.trek(m); }@@  try{ }@@bproef-visbeeld.js@@met een caravan komt het rijadvies niet in het Ritlandschap"
"public/pidlane-visbeeld.js@@k.r>a-8 && k.l<b+8 ? Math.max(m, k.b+10) : m; }, sat)@@m; }, sat)@@bproef-visbeeld.js@@de getallen staan achter de lampjes en de knoppen"
"public/pidlane-functietest.js@@    if(p.id==='rust'){ r.oordeel=r.indeling.snel ? 'goed' : 'ongeschikt';@@    if(p.id==='rust'){ r.oordeel='ongeschikt';@@test-functietest.js@@de Full function test keurt Rust altijd af"
"public/pidlane-functietest.js@@    plekkenVan(p, brandstof).forEach(@@    p.plekken.forEach(@@test-functietest.js@@de Full function test beoordeelt een diesel op de benzinekaart — #393"
"public/pidlane-functietest.js@@(brandstof==='elektrisch' ? KERN_EV : KERN)@@KERN@@test-functietest.js@@een EV wordt weer afgerekend op toerental, koelwater en motorlast"

# ── Software als oorzaak (#426, 07-10-2026). Drie fouten die een vers gewiste
# auto, een benzineauto of een gewone sensorcode naar "inleren" zouden sturen.
"public/pidlane-data.js@@  const hangt = (sinds.km != null && sinds.km >= grens.km) || (sinds.warm != null && sinds.warm >= grens.warm);@@  const hangt = true;@@test-softwareoorzaak.js@@een monitor 40 km na wissen telt al als hangen: elke verse wis wordt een inleerprobleem"
"public/pidlane-conditie.js@@      if (t < van || t > (nu || Date.now()) + 864e5) return;@@      if (t > (nu || Date.now()) + 864e5) return;@@test-conditie.js@@een gasklep van jaren terug telt nog als onlangs vervangen (#426)"
"public/pidlane-conditie.js@@    if (werk.length) b.werk = werk;@@@@test-conditie.js@@het andere werk valt weg bij het bewaren van een beurt (#426)"
"public/pidlane-conditie.js@@if (a.bt === undefined && a.bti === undefined && il !== null && a.k0 !== undefined && a.k0 < CFG.koudStart && a.t <= 60)@@if (a.bt === undefined && a.bti === undefined && il !== null && a.t <= 60)@@test-winterrit.js@@de inlaatlucht van een warme start telt als buitentemperatuur"
"public/pidlane-conditie.js@@    if (a.wg && k !== null && kmh !== null && kmh >= CFG.snelweg) {@@    if (k !== null && kmh !== null && kmh >= CFG.snelweg) {@@test-winterrit.js@@een koude motor op de snelweg telt als teruggezakt koelwater"
"public/pidlane-winterrit.js@@r.max_koelwater < CFG.warmGrens;\n    });@@warmGeweest(r) === false;\n    });@@test-winterrit.js@@een rit die in de vrieskou lang over opwarmen deed, heet een openhangende thermostaat"
"public/pidlane-winterrit.js@@    kzGrens: 75,@@    kzGrens: 92,@@test-winterrit.js@@een kenveldthermostaat op de snelweg (90 °C) wordt afgekeurd"
"public/pidlane-winterrit.js@@    if (!k.koud) return null;@@@@test-winterrit.js@@korte ritten in de zomer geven een winteradvies"
"public/pidlane-conditie.js@@    if (a.tcK !== undefined) { if (zelfde(r, a.tcK)) a.tcn@@    if (a.tcK !== undefined) { if (true) a.tcn@@test-winterrit.js@@elke opschakeling van een automaat telt weer als tractie-ingrijpen"
"public/pidlane-conditie.js@@      m.pedaalT !== a.tcPt && m.gasklepT !== a.tcGt;@@      true;@@test-winterrit.js@@een gaspedaal dat al seconden niet ververst is, telt weer als vastgehouden"
"public/pidlane-conditie.js@@    if ((a.tcD || 0) >= CFG.tc.minS) o.tc = a.tcn || 0;@@    o.tc = a.tcn || 0;@@test-winterrit.js@@een auto zonder gaspedaal-PID heet weer nul keer wielslip in plaats van niet gemeten"
"public/pidlane-winterrit.js@@    if (!koud && nAl < CFG.tcMinWarm) return null;@@    if (!koud && nAl < 1) return null;@@test-winterrit.js@@zonder vorst komt het slipadvies weer na twee keer, met dezelfde drempel als bij gladheid"
"public/pidlane-winterrit.js@@    if (min !== null && min < CFG.kzGrens) return@@    if (false) return@@test-winterrit.js@@de wintercheck ziet een thermostaat die na het opwarmen openblijft weer als OK (#558)"
"public/pidlane-conditie.js@@ (hi - lo) / lo >= c.slip && ped !== null && ped >= c.pedaal;@@ (hi - lo) / lo >= c.slip;@@test-winterrit.js@@remmen met een verschil tussen de assen telt als wielslip (#560 methode 1)"
"public/pidlane-conditie.js@@    if (tMax - tMin > c.spreidMs || tMax === a.wsT) return;@@    if (tMax === a.wsT) return;@@test-winterrit.js@@vier wielsnelheden van verschillende momenten worden met elkaar vergeleken (#560 methode 1)"
"public/pidlane-conditie.js@@    if (slipt && !a.wsAan) a.wsn = (a.wsn || 0) + 1;@@    if (slipt) a.wsn = (a.wsn || 0) + 1;@@test-winterrit.js@@één slipmoment van drie tikken telt drie keer (#560 methode 1)"
"public/pidlane-winterrit.js@@return ts !== null ? ts : getal(c.tc); };@@return getal(c.tc) !== null ? getal(c.tc) : ts; };@@test-winterrit.js@@afgeleid gaat weer voor gemeten aan de wielen (#560 methode 1)"
"public/pidlane-uitgebreid.js@@if (!/(wheel ?speed|wielsnelheid|wiel ?snelheid|\\bvss\\b)/.test(n)) return null;@@@@test-mode21.js@@elke sensor met voor/achter/links/rechts in de naam (bandenspanning) wordt een wiel (#560 methode 1)"
"public/pidlane-conditie.js@@a.wvS = (a.wvS || 0) + Math.abs((vr + ac) / 2 - kmh) / kmh * 100;@@a.wvS = (a.wvS || 0) + ((vr + ac) / 2 - kmh) / kmh * 100;@@test-winterrit.js@@te snelle en te trage wielen middelen elkaar weg: een verkeerde schaal valt niet op (#560 meetopdracht)"
"public/pidlane-conditie.js@@    a.wsR = (a.wsR || 0) + dt;@@    a.wsR = (a.wsR || 0);@@test-winterrit.js@@de noemer van wiel-vers-pct blijft 0: de proef kan nooit iets zeggen (#560 meetopdracht)"
"public/pidlane-garage.js@@    _rrGetekend = nu; teken();@@    _rrGetekend = nu;@@bproef-garage.js@@een lopende RR telt niet op in beeld: de lijst blijft op nul staan tot je iets aanraakt"
"public/pidlane-garage.js@@  function onderhoudAan(v) { return !!v && v.onderhoud !== 'uit'; }@@  function onderhoudAan(v) { return !!v; }@@test-garage.js@@onderhoud bijhouden uit geeft toch een punt onderhoud aan de beurt"
"public/pidlane-garage.js@@    if (p.apk_tot && p.apk_tot !== v.apk_tot) uit.apk_tot = p.apk_tot;@@    if (p.apk_tot && !v.apk_tot) uit.apk_tot = p.apk_tot;@@test-garage.js@@RDW dagelijks: een nieuwe APK-datum na de keuring komt niet in het profiel"
"public/pidlane-garage.js@@rol = bandVan(b), wiel = rol ? null : wielVan(b);@@rol = bandVan(b), wiel = null;@@test-garage.js@@de vier wielsnelheden staan weer als vier losse regels in Voor analyse"
"public/pidlane-garage.js@@  function inSet(k, e) { return k === 'banden' ? isBand(e) : !isBand(e) && !!wielVan(e); }@@  function inSet(k, e) { return k === 'banden' ? isBand(e) : false; }@@bproef-garage.js@@het ene vinkje van Wielsnelheid doet niets: de vier wielen blijven gemeten"
"public/pidlane-garage.js@@    var blad = function (k, inhoud) { return '<div class=\"gr-subblad\" data-sub=\"' + k + '\"' + (sub === k ? '' : ' hidden') + '>' + inhoud + '</div>'; };@@    var blad = function (k, inhoud) { return '<div class=\"gr-subblad\" data-sub=\"' + k + '\">' + inhoud + '</div>'; };@@bproef-garage.js@@de subbladen staan alle drie open onder elkaar: weer één lange lijst"
"public/pidlane-garage.js@@      S.sub = 'aan';\n      teken();@@      teken();@@bproef-garage.js@@'In het formulier' bij de buurscan zet de code in een verborgen blad: er gebeurt zichtbaar niets"
# De wizard als keten (bproef-wizard.js, 05-11-2026): zonder steunlijst vraagt
# Grondig niet naar het bouwjaar; zonder toepassen na bewaren staat er niets aan.
"public/pidlane-garage.js@@        var direct = await PLEigen.zoekObdb(v, obdbHaal, obdbHaalSteun);@@        var direct = await PLEigen.zoekObdb(v, obdbHaal);@@bproef-wizard.js@@Grondig in de wizard vraagt de steunlijst van het bouwjaar niet meer: weer de gok met de kap van 60"
"public/pidlane-garage.js@@          try { pasSelectieToe(v); } catch (x) { console.warn('PLGarage: selectie', x); }@@          try { } catch (x) { console.warn('PLGarage: selectie', x); }@@bproef-wizard.js@@opnemen bewaart de sensoren wel, maar zet ze niet aan: de pollus vraagt ze pas na een nieuwe verbinding"
"public/pidlane-garage.js@@s = v ? fotoVoor(v) : foto(kentVerbinding());@@s = fotoVoor(v) || foto(kentVerbinding());@@test-autofoto.js@@Home toont de foto van een andere auto dan de actieve (#812)"
"public/pidlane-garage.js@@return /^data:image\\//.test(s) ? s : null; }@@return s || null; }@@test-autofoto.js@@wie de oude standaardfoto koos krijgt een gebroken plaatje (#812)"
"public/pidlane-conditie.js@@    if (s.t1 === t) return s.v1;\n    if (s.t0 === undefined@@    return s.v1;\n    if (s.t0 === undefined@@test-winterrit.js@@de assen worden weer op verschillende momenten vergeleken: elke optrekking telt als slip (rit 24-10, #560)"
"public/pidlane-conditie.js@@hi - lo >= c.minKmh && @@@@test-winterrit.js@@bij lage snelheid telt één km/h verschil als 10 % slip (#560)"
# De conditiekaart (30-10-2026): de ring, een lege meting, de oorzaak en het teken van het verloop.
"public/pidlane-conditie.js@@rond(klem(s, 0, 100) / 100 * RING_C, 1)@@rond(klem(s, 0, 100) * RING_C, 1)@@test-conditie.js@@de ring van de kaart vult zich met de score in plaats van het percentage"
"public/pidlane-conditie.js@@(leeg ? (d[0] !== 'onderhoud' && !c.klaar ? 'nog ' + c.nodig : '—') : s)@@(leeg ? 0 : s)@@test-conditie.js@@een deel zonder meting staat op de kaart als 0"
"public/pidlane-conditie.js@@<div class=\"cdk-oorzaak\">' + esc(oz.tekst)@@<div class=\"cdk-oorzaak\">' + oz.tekst@@test-conditie.js@@de grootste oorzaak komt als HTML op de kaart"
"public/pidlane-conditie.js@@(vs > 0 ? '+' : '−')@@(vs > 0 ? '−' : '+')@@test-conditie.js@@een zakkende score krijgt op de kaart een plus"
"public/pidlane-conditie.js@@    if (Q !== null) ac = ac / Q;@@@@test-winterrit.js@@een vaste as-verhouding (andere bandmaat voor en achter) telt bij elke optrekking als wielslip — #669"
"public/pidlane-koopcheck.js@@    else if(minNaWarm==null||s.coolant<minNaWarm) minNaWarm=s.coolant;@@    else {}@@test-winterrit.js@@de wintercheck geeft het terugzakken na het opwarmen niet door: één oordeel op papier, twee in de praktijk (#558)"
"public/pidlane-rr.js@@      if (!ok) return { open: false, reden:@@      if (false) return { open: false, reden:@@test-rr.js@@RR: de voorwaarden van het venster tellen niet, hij meet altijd"
"public/pidlane-rr.js@@      rij.push(x === null ? null :@@      rij.push(x === null ? 0 :@@test-rr.js@@RR: een sensor zonder waarde wordt een nul in de export"
"public/pidlane-rr.js@@    if (st.laatst && nu - st.laatst < rr.tempo * 1000 - 50) return st;@@@@test-rr.js@@RR: het tempo telt niet, de lus schrijft elke seconde een rij"
"public/pidlane-rr.js@@    return { pid: k.pid, naam: k.naam, eenheid: k.eenheid, n: a ? a.n : 0, min: a ? a.min : null, gem: a && a.n ? a.som / a.n : null@@    return { pid: k.pid, naam: k.naam, eenheid: k.eenheid, n: a ? a.n : 0, min: a ? a.min : null, gem: a && a.n ? a.som / st.n : null@@test-rr.js@@RR: het gemiddelde deelt door alle metingen, ook die zonder waarde"
"worker.js@@  if (KP_RR.tempo.indexOf(tempo) < 0) return { fout: \"een tempo@@  if (false) return { fout: \"een tempo@@test-rr.js@@de Worker bewaart een RR met een tempo dat de app niet kent"
"public/pidlane-weer.js@@    return nu - c.t >= CACHE_MS || lokaleDatum(c.t) !== lokaleDatum(nu);@@    return nu - c.t >= CACHE_MS;@@test-weer.js@@een verwachting van gisteren blijft staan zolang hij geen uur oud is"
"public/pidlane-weer.js@@d.datum >= vandaag && (getal@@true && (getal@@test-weer.js@@de verwachting van gisteren telt mee in de komende dagen"
"public/pidlane-weer.js@@return m !== null && m <= CFG.gladMin && (@@return m !== null && (@@test-weer.js@@regen bij 4 °C heet kans op gladheid"
"worker.js@@const p = Object.prototype.hasOwnProperty.call(WEER_PLAATSEN, id) ? WEER_PLAATSEN[id] : null;@@const p = WEER_PLAATSEN[id] || null;@@test-weer.js@@__proto__ als plaats gaat door naar Open-Meteo"
"worker.js@@const sleutel = new Request(\"https://weer.pidlane.intern/\" + id);@@const sleutel = new Request(request.url);@@test-weer.js@@de cachesleutel is de vraag van de klant in plaats van de plaats"
"worker.js@@  plaats: { soort: \"keuze\", uit: Object.keys(WEER_PLAATSEN) },@@  plaats: { soort: \"tekst\", max: 60 },@@test-klantplatform.js@@een adres als plaats komt de database in"
"public/pidlane-winter.js@@    if (ctx.gezien === s.sleutel) return null;@@    if (false) return null;@@test-winter.js@@de seizoensbanner komt elke keer terug"
"public/pidlane-winter.js@@    if (ctx.gezien === s.sleutel) return null;@@    if (false) return null;@@bproef-winter.js@@Later zet de banner in de echte app niet weg"
"public/pidlane-winter.js@@      var grens = p.sproeier === 'winter' ? (getal(p.sproeier_tot) !== null ? p.sproeier_tot : CFG.sproeierWinter) : CFG.sproeierZomer;@@      var grens = p.sproeier === 'winter' ? (getal(p.sproeier_tot) !== null ? p.sproeier_tot : CFG.sproeierZomer) : CFG.sproeierZomer;@@test-winter.js@@wintervloeistof zonder opgegeven grens slaat bij elke vorst alarm"
"public/pidlane-winter.js@@if (w && w.onderOmslag && p.banden === 'zomer') {@@if (w && w.onderOmslag && p.banden !== 'winter') {@@test-winter.js@@all-season krijgt het advies om winterbanden te nemen"
"public/pidlane-winter.js@@    winter: [[-20, 1], [7, 1], [15, 0.7], [25, 0.4], [45, 0.3]],@@    winter: [[-20, 1], [7, 1], [20, 1], [25, 0.4], [45, 0.3]],@@test-winter.js@@een winterband bij 17 °C heet past goed"
"public/pidlane-winter.js@@    return PLWeer.haal(p.plaats, { forceer: true })@@    return PLWeer.haal(p.plaats)@@bproef-winter.js@@de verversknop haalt binnen het uur niets nieuws: hij geeft de oude verwachting terug"
"worker.js@@  if (werk.length) o.werk = werk;@@@@test-klantplatform.js@@de Worker gooit het andere werk van een beurt weg (#426)"
"worker.js@@  if (o.bijAnder || o.profielVoor) return { betaal: false, reden: \"deze auto was al bekend bij PidLane\" };@@  if (o.bijAnder) return { betaal: false, reden: \"deze auto was al bekend bij PidLane\" };@@test-uitnodiging.js@@een auto die al jaren verbindt levert bij elk nieuw account opnieuw uitnodigingstegoed op"
"worker.js@@  if (!o.profielNa) return { betaal: false, reden: \"nog geen verbinding met deze auto gezien\" };@@@@test-uitnodiging.js@@een verzonnen chassispseudoniem zonder verbinding levert tegoed op"
"worker.js@@  return { betaal: true, uitnodiger: Number(o.aantalBeloond || 0) < Number(o.max || 0), reden: \"\" };@@  return { betaal: true, uitnodiger: true, reden: \"\" };@@test-uitnodiging.js@@de uitnodiger krijgt tegoed boven het plafond"
"worker.js@@    if (!claim || !claim.meta || claim.meta.changes !== 1) return null;   // een ander verzoek was eerst@@@@test-uitnodiging.js@@dezelfde vriend levert bij elke volgende auto opnieuw tegoed op"
"worker.js@@      if (e && e.bezet) {\n        await db.prepare(\"UPDATE kp_uitnodiging SET beloond = NULL@@      if (false) {\n        await db.prepare(\"UPDATE kp_uitnodiging SET beloond = NULL@@test-uitnodiging.js@@de beloning voor een vriend verdwijnt als er net een analyse loopt"
"worker.js@@          if (e && e.bezet && poging < 4) {@@          if (false) {@@test-uitnodiging.js@@de uitnodiger krijgt niets als er net een analyse loopt"
"worker.js@@  if (van.klant_u === String(email || \"\").trim().toLowerCase()) return { gekoppeld: false, reden: \"eigen code\" };@@@@test-uitnodiging.js@@je eigen code werkt bij een tweede account"
"worker.js@@  if (!o.behoudAkkoord) {\n    const code = await db.prepare(\"SELECT code FROM kp_uitnodigcode@@  if (false) {\n    const code = await db.prepare(\"SELECT code FROM kp_uitnodigcode@@test-uitnodiging.js@@na het verwijderen van een account blijven de uitnodigingsrijen met zijn code staan"
"public/pidlane-data.js@@    return PLConditie.recentVervangen(v, Date.now());@@    return [];@@test-softwareoorzaak.js@@het onderhoudslogboek komt nooit bij softwareOorzaken() aan (#426)"
"public/pidlane-foutcodes.js@@      vervangen: typeof plVervangenRecent === 'function' ? plVervangenRecent() : [],\n@@@@test-softwareoorzaak.js@@Foutcodes geeft het logboek niet mee (#426)"
"public/pidlane-data.js@@    if (f.brandstof && (brandstof === 'diesel' || brandstof === 'benzine') && f.brandstof !== brandstof) return null;@@@@test-softwareoorzaak.js@@een benzineauto krijgt het roetfilter-inleren voorgeschoteld"
"public/pidlane-data.js@@    if (!bewijs.length) return null;@@@@test-softwareoorzaak.js@@elke inleerfunctie verschijnt zonder enig bewijs, ook bij een gewone sensorcode"
"public/pidlane-data.js@@    if (f.sterkte === 'zwak' && !aanleiding) return null;@@@@test-softwareoorzaak.js@@een gewone P0420 komt als \"adaptaties wissen\" op het scherm: de sensorkant wordt software"
"public/pidlane-data.js@@      const lang=(typeof loop==='number') ? loop>=600 :@@      const lang=true||@@test-kenmerk.js@@de thermostaatbevinding gaat af op een motor die net draait"
"public/pidlane-data.js@@   band:{lo:70,hi:112}, trend:'stijgend'},@@   band:{lo:70,hi:105}, trend:'stijgend'},@@test-kenmerk.js@@de opwarmtest keurt een kenveldthermostaat weer af (eigen grens naast KOEL_HARD)"
"public/pidlane-foutcodes.js@@    h += tekenSoftware(s, zelfGewist);\n@@@@test-foutcodes.js@@de keuringsstatus in Check mijn auto zegt nooit dat het software kan zijn — #426"
"public/pidlane-foutcodes.js@@    if (!s || zelfGewist) return [];@@    if (!s) return [];@@test-foutcodes.js@@direct na zelf wissen wijst elke hangende monitor naar inleren — #426"

# ── Het volledige onderzoek (#428, 07-10-2026). Wat de onderzoeker beslist:
# een andere richting op gaan, verbreden, doorpakken bij samenhang, de
# 2500-tpm-scheiding, het gewicht van een code in afwachting en de
# klachtherkenning. Plus de deur vanuit Check mijn auto.
"public/pidlane-onderzoek.js@@        speel(st, b.h, stap.titel);\n        stuk.nieuw.push(b.h);@@        return;@@test-onderzoek.js@@een foutcode die ergens anders naar wijst opent geen nieuwe richting"
"public/pidlane-onderzoek.js@@    if (st.verbreed) return false;@@    return false;@@test-onderzoek.js@@alles bij de klacht uitgesloten: hij verbreedt nooit"
"public/pidlane-onderzoek.js@@    if (samen) return true;@@@@test-onderzoek.js@@na \"accu zwak\" stopt hij zonder te kijken of de dynamo laadt"
"public/pidlane-onderzoek.js@@        if (s > 8 && t < s / 2) return [@@        if (s > 8 && t > s / 2) return [@@test-onderzoek.js@@de 2500-tpm-proef leest lek en luchtmassameter omgekeerd"
"public/pidlane-onderzoek.js@@      var gevonden = false, f = vast.indexOf(code) >= 0 ? 1 : 0.6;@@      var gevonden = false, f = 1;@@test-onderzoek.js@@een code in afwachting weegt even zwaar als een bevestigde"
"public/pidlane-onderzoek.js@@      if (KLACHTEN[k].kw.some(function (w) { return t.indexOf(' ' + w) >= 0; })) r.push(k);@@      if (KLACHTEN[k].kw.some(function (w) { return t.indexOf(w) >= 0; })) r.push(k);@@test-onderzoek.js@@\"verbruikt\" wordt rook: er staat \"ruikt\" in"
"public/pidlane-onderzoek.js@@  function nogOpen(c) { return c.open.filter(@@  function nogOpen(c) { return [].filter(@@test-onderzoek.js@@tegenstrijdig bewijs verdwijnt onder \"open\" uit de conclusie"
"public/pidlane-onderzoek.js@@    if (stap.garage && !st.ctx.garage) return false;@@@@test-onderzoek.js@@een klant krijgt de opdracht om tijdens het rijden vol op te trekken"
"public/pidlane-onderzoek.js@@      h += tekenInzichten(st) + tekenVerdenkingen(st)@@      if (st.ctx.garage) h += tekenInzichten(st) + tekenVerdenkingen(st)@@bproef-onderzoek.js@@een klant ziet het oorzakenbord en wat de auto al wist weer niet"
"public/pidlane-onderzoek.js@@    if (heeftTrim && tr > 15 && stil) r.push(@@    if (heeftTrim && tr > 15) r.push(@@test-onderzoek.js@@freeze frame: mager onder last wordt een vacuümlek"
"public/pidlane-onderzoek.js@@    if (b1 != null && b2 != null && Math.abs(b1 - b2) > 10) {@@    if (b1 != null && b2 != null && Math.abs(b1 - b2) > 100) {@@test-onderzoek.js@@verschil tussen de banken valt niet op: luchtmassameter en brandstofdruk blijven verdacht"
"public/pidlane-onderzoek.js@@    if (!warm) return r;@@@@test-onderzoek.js@@de lange trim van een koude motor telt als bijstuurgeheugen"
"public/pidlane-onderzoek.js@@if (tc == null || tc < CFG.grens.warmC) return; }@@if (tc == null) return; }@@test-onderzoek.js@@de trimkaart telt een koude motor mee"
"public/pidlane-onderzoek.js@@      return Math.abs(beste.t - t) <= 2000 &&@@      return Math.abs(beste.t - t) <= 1e9 &&@@test-onderzoek.js@@de trimkaart koppelt een trim aan een toerental van een heel ander moment"
"public/pidlane-onderzoek.js@@  var VOORAF_MAX = 1.5;@@  var VOORAF_MAX = 3;@@test-onderzoek.js@@twee antwoorden op \"wanneer\" bevestigen samen een ontstekingsprobleem"
"public/pidlane-onderzoek.js@@  function versGewist(sd) { return sd.km != null && sd.km < 200 &&@@  function versGewist(sd) { return sd.km != null && sd.km < 0 &&@@test-onderzoek.js@@kort geleden gewiste foutcodes vallen niet meer op"
"public/pidlane-onderzoek.js@@? 1 : 0) : null;\n    _m.bank2@@? 1 : 0) : 0;\n    _m.bank2@@test-onderzoek.js@@meetopdracht #534: geen freeze frame telt als \"freeze frame zonder trims\""
"public/pidlane-onderzoek.js@@Math.round(Math.max.apply(null, a) * 10) / 10 : null;@@Math.round(Math.min.apply(null, a) * 10) / 10 : null;@@test-onderzoek.js@@meetopdracht #534: de trimkaart heet eens met de proef zodra één vak klopt"
"public/pidlane-onderzoek.js@@    kennisInSpel(st, ks);\n@@\n@@test-onderzoek.js@@de merkkennis komt niet meer in het onderzoek: een bekende ketting wordt nooit getoetst"
"public/pidlane-onderzoek.js@@  var KENNIS_GEWICHT = 3;@@  var KENNIS_GEWICHT = 1;@@test-onderzoek.js@@een bekend zwak punt telt mee maar komt nooit eerder aan de beurt"
"public/pidlane-onderzoek.js@@    { re: /\\begr/i, h: ['egr'] },@@    { re: /egr/i, h: ['egr'] },@@test-onderzoek.js@@\"degradatie\" bevat egr: een hybride accu wordt een EGR-verdenking"
"public/pidlane-onderzoek.js@@h: ['distributie'], alleen: true },@@h: ['distributie'] },@@test-onderzoek.js@@een ketting op een 1.4 Turbo wordt ook een turboverdenking"
"public/pidlane-onderzoek.js@@      if (breed) return true;\n      return ks.some(@@      return true;\n      return ks.some(@@test-onderzoek.js@@bij een accuklacht toetst het onderzoek ook alle merkzwaktes van de motor"
"public/pidlane-onderzoek.js@@    { re: /^P00(0[89]|1[6-9])$/, h: 'distributie', d: 3,@@    { re: /^P00(0[89])$/, h: 'distributie', d: 3,@@test-onderzoek.js@@P0016 (nokkenas/krukas niet gelijk) wijst niet meer naar de distributie"
"public/pidlane-onderzoek.js@@      if (per[top] >= M06_MIS_MIN && per[top] >= M06_MIS_FACTOR * Math.max(1, restMax)) {@@      if (per[top] >= M06_MIS_MIN) {@@test-onderzoek.js@@mode 06: missers verdeeld over alle cilinders heten weer één slechte cilinder"
"public/pidlane-onderzoek.js@@    st.m06 = u.m06;@@@@test-onderzoek.js@@de mode 06-uitlezing gaat niet mee naar het rapport: geen tabel met zelftests"
"public/pidlane-mode06.js@@      if (ku !== ks) signed = ks;@@@@test-onderzoek.js@@grenzen 0x8000…0x05DC staan weer als 32768 – 1500 en het oordeel is onzeker (#515)"
"public/pidlane-mode06.js@@soort: 'bank',  h: 'distributie', kort: 'kleptiming' },@@soort: 'bank',  h: 'egr', kort: 'EGR' },@@test-onderzoek.js@@een gezakte VVT-test weegt weer als bewijs voor de EGR-klep (#515)"
"public/pidlane-mode06.js@@    if (f.soort === 'sonde') return@@    if (false) return@@test-onderzoek.js@@lambdasondes heten weer sonde 1…16 in plaats van bank en positie"
"public/pidlane-onderzoek.js@@      else if (f.sluitUit && (f.h !== 'misfire' || cil.length < 2)) r.push(@@      else if ((f.h !== 'misfire' || cil.length < 2)) r.push(@@test-onderzoek.js@@een geslaagde VVT-test strept een gerekte ketting weg"
"public/pidlane-mode06.js@@      return p(a) - p(b) || (a.marge ?? 1) - (b.marge ?? 1);@@      return 0;@@test-onderzoek.js@@de zelftests in het rapport staan in scanvolgorde, gezakt niet bovenaan"
"public/pidlane-mode06.js@@    const geenMax = signed ? max === 0x7FFF : max === 0xFFFF;@@    const geenMax = false;@@test-mode06.js@@een bovengrens van 65535 telt weer als grens: 0 ontstekingsmissers heet krap"
"public/pidlane-mode06.js@@    if (leeg) zeker = false;@@@@test-onderzoek.js@@een test met waarde 0 en grens 0–0 geeft weer een zeker oordeel (Mazda 5, 29-10-2026)"
"public/pidlane-mode06.js@@    if (leeg || min === max) marge = null;@@    if (false) marge = null;@@test-onderzoek.js@@waarde 0 met grens 0–0 heet weer krap: zestien keer \"bijna kapot\" in het klantrapport"
"public/pidlane-mode06.js@@        if (t.leeg) continue;@@@@test-onderzoek.js@@de lege mode 06-tests staan weer elk als \"0 ruw, grens 0–0\" in het rapport"
"public/pidlane-onderzoek.js@@        if (v >= RUST_MAX_V) return@@        if (false) return@@test-onderzoek.js@@14,1 V met draaiende motor heet weer \"rustspanning — de accu is vol\""
"public/pidlane-onderzoek.js@@ + (tegenbewijs(x) || '')@@ + ((x.bewijs[0] || {}).t || '')@@test-onderzoek.js@@uitgesloten noemt weer het eerste bewijs, ook als dat vóór de fout pleit"
"public/pidlane-onderzoek.js@@    if (bep.length) { r.push('', '=== WAT DIT OORDEEL BEPERKT ===');@@    if (false) { r.push('', '=== WAT DIT OORDEEL BEPERKT ===');@@test-onderzoek.js@@\"geen oorzaak gevonden\" na vers gewiste codes zegt niet dat het voorlopig is"
"public/pidlane-onderzoek.js@@      r.push(' ' + (++nr) + '. ' + l.titel@@      r.push(' ' + (st.log.indexOf(l)) + '. ' + l.titel@@test-onderzoek.js@@het verloop slaat een nummer over bij elke verbreding"
"public/pidlane-mode06.js@@    else if (!geenMin) marge = klem((lees(waarde) - lees(min)) / Math.max(1, Math.abs(lees(min))));@@    else if (!geenMin) marge = null;@@test-mode06.js@@een echte ondergrens zonder bovengrens wordt nooit krap, ook niet vlak erboven"
"public/pidlane-mode06.js@@    const geenMin = signed ? min === 0x8000 : min === 0;@@    const geenMin = false;@@test-onderzoek.js@@mode 06: nul missers heet krap binnen de grens en telt als bewijs vóór een ontstekingsprobleem"
"public/pidlane-onderzoek.js@@    [0x0B, 0x0C].forEach(function (tid) {@@    [0x0C, 0x0B].forEach(function (tid) {@@test-onderzoek.js@@mode 06: één rit met missers wint van het gemiddelde over tien ritten"
"public/pidlane-onderzoek.js@@return inGroep(t, f) && t.oordeelZeker; });@@return inGroep(t, f); });@@test-onderzoek.js@@mode 06: een test met onbekende schaal telt toch als oordeel over de sonde"
"public/pidlane-onderzoek.js@@          if (q < 0.85) r.push(@@          if (q < 0.5) r.push(@@test-onderzoek.js@@een raildruk die 30 % wegzakt bij meer toeren valt niet op (#428)"
"public/pidlane-onderzoek.js@@          else if (q >= 0.95 && !teLaag) r.push(@@          else if (q >= 0.95) r.push(@@test-onderzoek.js@@een te lage brandstofdruk wordt vrijgesproken omdat hij stabiel te laag is (#428)"
"public/pidlane-onderzoek.js@@    return !b || (stap.nodig || stap.pids).some(@@    return !b || stap.pids.some(@@test-onderzoek.js@@een auto zonder raildruk krijgt de raildrukstap omdat hij toeren levert (#428)"
"public/pidlane-onderzoek.js@@        if (sp != null && sp < 0.02) r.push({ h: 'lambda'@@        if (sp != null && sp < 0) r.push({ h: 'lambda'@@test-onderzoek.js@@een breedbandsonde die stilstaat valt niet op (#428)"
"public/pidlane-onderzoek.js@@        return laadBewijs(v, 2.5, -2);@@        return v < 13.0 ? [{ h: 'laad', d: 2.5, t: 'laadspanning ' + r1(v) + ' V — de dynamo laadt niet genoeg' }] : [];@@test-onderzoek.js@@het rapport zegt weer dat de dynamo niet genoeg laadt op een auto die slim laadt"
"public/pidlane-onderzoek.js@@  var MOMENT_LEZINGEN = 2;@@  var MOMENT_LEZINGEN = 3;@@test-onderzoek.js@@de momentopname vraagt weer drie keer per PID: 8,4 s op een V-motor met een trage adapter (#538)"
"public/pidlane-onderzoek.js@@Math.min(VOORAF_MAX, oud + rg.d * 0.5)@@oud + rg.d@@test-onderzoek.js@@een opgegeven foutcode bevestigt zelf een verdenking, zonder dat de auto iets zei"
"public/pidlane-onderzoek.js@@    (opt.klachten || []).forEach(function (k) { if (KLACHTEN[k] && ks.indexOf(k) < 0) ks.push(k); });@@@@bproef-onderzoek.js@@de tegels uit de wizard gaan verloren: het onderzoek kent alleen de tekst"
"public/pidlane-onderzoek.js@@    if (best !== null && (eerder === null || best > eerder)) _m.vak[vak] = best;@@    if (best !== null) _m.vak[vak] = best;@@test-onderzoek.js@@de trimkaarttelling zakt weer als de live-historie doorschuift: de voorwaarde flappert (#738)"
"public/pidlane-onderzoek.js@@      if (v && (best === null || v[vak].length > best)) best = v[vak].length;@@      if (v && best === null) best = v[vak].length;@@test-onderzoek.js@@de eerste bron telt in plaats van de rijkste per vak (#738)"
"public/pidlane-foutcodes.js@@      if (wat === 'oorzaak') { if (window.PLOnderzoek) PLOnderzoek.open({ scan: _st.scan }); else PLWizard.open('storing'); }@@      if (wat === 'oorzaak') PLWizard.open('storing');@@bproef-onderzoek.js@@Oorzaak laten zoeken opent weer de lijst losse modules in plaats van het onderzoek"
"public/pidlane-foutcodes.js@@  function magTerug(s) { return magDoor(s) && stoplicht(s).kleur === 'groen'; }@@  function magTerug(s) { return magDoor(s); }@@test-foutcodes.js@@zelf getikt met een zelftest die nog niet klaar is: het venster gaat toch vanzelf dicht en de Let op-regel is weg"
"public/pidlane-foutcodes.js@@      if (gezond) Object.assign(@@      if (false) Object.assign(@@test-foutcodes.js@@een gezonde demo-auto geeft weer foutcodes"
"public/pidlane-stijl.css@@.g-vol .fc-los { margin-bottom:var(--g-a4); }@@.g-vol .fc-los { margin-bottom:var(--g-a4); } .g-vol .fc-los > .fc-blok { margin:0; background:none; }@@bproef-foutcodes.js@@Bevestigd, In afwachting en Permanent lopen weer in elkaar over"
"public/pidlane-foutcodes.js@@!n ? '' : b.soort === 'bevestigd' ? 'rood'@@b.soort === 'bevestigd' ? 'rood'@@bproef-foutcodes.js@@een rood icoon bij Bevestigd terwijl er geen code is"
"public/pidlane-stijl.css@@#plAdapterBody .ad-balk { position:sticky; z-index:2; bottom:0;@@#plAdapterBody .ad-balk { position:sticky; z-index:2; bottom:calc(-16px - var(--pl-sab));@@bproef-adapterpaneel.js@@de knoppenbalk op de OBD-pagina plakt weer achter de Android-knoppen"
"public/pidlane-stijl.css@@.plw-form .plw-blok { margin-top:var(--g-a3); padding:14px; border-radius:var(--g-h2); background:var(--g-vak); }@@.plw-form .plw-blok { margin-top:var(--g-a3); border-top:1px solid var(--g-rand); }@@test-stijl.js@@onderwerpen in Winterprofiel weer alleen door een lijntje gescheiden"
"public/pidlane-foutcodes.js@@    var b = _st.bezig;\n@@    var b = true;\n@@bproef-foutcodes.js@@de ring in Check mijn auto blijft draaien nadat er een uitslag is"
"public/pidlane-stijl.css@@.g-vol .fc-rij > span:nth-child(2), .g-vol .fc-det > summary > span:nth-child(2) { flex:1; min-width:0; }@@.g-vol .fc-rij > span:nth-child(2), .g-vol .fc-det > summary > span:nth-child(2) { flex:1; white-space:nowrap; }@@bproef-foutcodes.js@@met 125% tekst loopt een regel in Check mijn auto uit beeld"
"public/pidlane-foutcodes.js@@    _st.doorGewild = !isGarage() ||@@    _st.doorGewild = !!opties.auto && !isGarage() ||@@bproef-foutcodes.js@@zelf op Check mijn auto getikt en alles groen: het venster blijft weer staan"
"public/pidlane-foutcodes.js@@    _st.doorGewild = !isGarage() || !!opties.opstart;@@    _st.doorGewild = !isGarage();@@bproef-foutcodes.js@@bulk of waak zet de garagemodus aan, en dan komt een klant na het starten nooit meer vanzelf op Live (27-10-2026)"
"public/index.html@@onclick=\"PLFoutcodes.open();PLFoutcodes.scan()\" id=\"bscan\"@@onclick=\"scanDTC()\" id=\"bscan\"@@bproef-foutcodes.js@@de knop in het foutcode-tabblad leest weer alleen mode 03, zonder 07, 0A en keuringsstatus"
# ── Het verzamelscherm (#443, 07-10-2026). De poort is die van §16; wat hier stil
# kan breken is wat de klant ziet en wat de AI krijgt.
"public/pidlane-verzamel.js@@        if (q && q.status === 'onzin') return zet('meetfout'@@        if (false) return zet('meetfout'@@test-verzamel.js@@koelwater 300 °C staat weer als afwijking op het scherm in plaats van als meetfout"
"public/pidlane-verzamel.js@@      if (getal(g.dH) && mx >= g.dH) {@@      if (getal(g.dH) && r.laatste >= g.dH) {@@test-verzamel.js@@het oordeel kijkt weer alleen naar de laatste waarde: een uitschieter onderweg verdwijnt"
"public/pidlane-verzamel.js@@        return blijft(b) ? uit('afwijkend', 'hoogste waarde '@@        return true ? uit('afwijkend', 'hoogste waarde '@@test-verzamel.js@@één meting boven de alarmgrens staat weer als afwijkend: een uitschieter kleurt de conditiecheck rood"
"public/pidlane-verzamel.js@@        (z && z[regel.toestand] === true ? inT : gewoon).push(m.v); });@@        (false ? inT : gewoon).push(m.v); });@@test-toestandgrens.js@@de toestand telt niet meer: de startdip van de accu staat weer als afwijkend"
"public/pidlane-verzamel.js@@(!aandeel || vs.length < 10 || b >= aandeel * vs.length)@@(true)@@test-toestandgrens.js@@een kortetermijntrim die even heen en weer gaat staat weer als let op"
"public/pidlane-verzamel.js@@    for (let i = 1; i < rpm.length; i++) if (rpm[i - 1].v < START_RPM && rpm[i].v >= START_RPM) starts.push(rpm[i].t);@@@@test-toestandgrens.js@@het aanslaan van de motor wordt niet meer herkend"
"public/pidlane-data.js@@  '0104':{toestand:'rijdend',@@  '0104':{toestand:'stil',@@test-toestandgrens.js@@de belastingsgrens geldt weer bij vol gas en niet meer stationair"
"public/pidlane-data.js@@P0311:{desc:'Misfire cilinder 11'@@P0311:{desc:'Misfire cilinder 10'@@test-dtcsae.js@@een foutcode staat met de tekst van zijn buurcode, zoals in de bronlijst"
"public/pidlane-verzamel.js@@    const alles = t.eisRij ? (meting + deel(t.rijSec, t.eisRij)) / 2 : meting;@@    const alles = meting;@@test-verzamel.js@@Data verzamelen staat stilstaand weer op 100% terwijl het rijden nog moet"
"public/pidlane-verzamel.js@@    if (t.verstreken < t.minMs) return 'meten';\n@@@@test-verzamel.js@@met genoeg historie springt het scherm meteen naar de uitslag: de klant ziet niets binnenkomen"
"public/pidlane-verzamel.js@@    if (t.ok && t.kernCompleet !== false) return 'klaar';@@    if (t.ok) return 'klaar';@@test-verzamel.js@@het scherm is klaar terwijl de kernsensoren nog niet binnen zijn"
"public/pidlane-verzamel.js@@(r.buiten ? '; ' + r.buiten + ' daarvan buiten de grens'@@(false ? '; ' + r.buiten + ' daarvan buiten de grens'@@test-verzamel.js@@de AI hoort niet meer hoe vaak een waarde buiten de grens kwam: een piek weegt even zwaar als een blijvende afwijking"
# ── De totaalcheck in twee delen (20-10-2026): stilstand en rijden gesplitst,
# verdiepen alleen waar iets afwijkt, niet gemeten is nooit goed.
"public/pidlane-totalcheck.js@@        return soort === 'rij' ? v > kmh : v <= kmh;@@        return true;@@test-totaalcheck.js@@stilstand en rijden krijgen weer dezelfde monsters: 13,1 V rijdend leest als stilstaand"
"public/pidlane-totalcheck.js@@        if (v === null) return false;@@        if (v === null) return true;@@test-totaalcheck.js@@een monster zonder snelheid in de buurt telt weer mee, in beide delen"
"public/pidlane-totalcheck.js@@focus: oordeel === 'afwijkend' || oordeel === 'let', open: oordeel !== 'ok'@@focus: true, open: true@@test-totaalcheck.js@@elke categorie gaat weer open met een focusmeting, ook als hij klopt"
"public/pidlane-logimport.js@@'Voertuig: ' + (imp.kop.auto || 'onbekend')@@'Voertuig: ' + JSON.stringify(imp.kop)@@test-scenariolog.js@@de verwachting uit de kop gaat mee de prompt in: de AI krijgt het antwoord voorgezegd"
"public/pidlane-logimport.js@@'f>c': v => (v - 32) * 5 / 9,@@'f>c': v => v,@@test-scenariolog.js@@een Amerikaanse log: 194 °F leest als 194 °C koelwater"
"public/pidlane-logimport.js@@return NAAR[van + '>' + doel] || null;@@return NAAR[van + '>' + doel] || (v => v);@@test-scenariolog.js@@een onbekende eenheid wordt stil als die van de app gelezen"
"public/pidlane-logimport.js@@schoon = w.replace(VIN_RE, '[VIN verwijderd]');@@schoon = w;@@test-scenariolog.js@@een VIN in de AUTO-regel van de kop gaat ruw mee de prompt in (§7)"
"public/pidlane-logimport.js@@const x = d.T.deelHist(hist, k, d.kmh, d.gat);@@const x = { hist, zonderSnelheid: true };@@test-scenariolog.js@@stilstand en rijden krijgen dezelfde monsters: een trim die alleen stationair afwijkt is niet meer te zien"
"public/pidlane-logimport.js@@const okCat = !b.cat ||@@const okCat = true ||@@test-scenariolog.js@@het basisoordeel klopt ook bij de verkeerde categorie"
"public/pidlane-logimport.js@@return { ok: ok && zichtbaar,@@return { ok: ok,@@test-scenariolog.js@@een signaal telt als gezien, ook als het niet in de prompt staat"
"public/pidlane-logimport.js@@if (b) { v.brandstof = b[1].toLowerCase(); t = t.replace(b[0], ' '); }@@if (b) { v.brandstof = b[1].toLowerCase(); }@@test-scenariolog.js@@de brandstof blijft in de modelnaam staan: Golf 1.4 TSI benzine"
"public/pidlane-fuel.js@@const _ext=(aanlevering&&aanlevering.extern)||null;@@const _ext=null;@@bproef-logimport.js@@een ingelezen log krijgt weer het voertuig, dossier en de live toestand van de verbonden auto mee"
"public/pidlane-archief.js@@if(!rec.extern) try{ if(window.PLGarage && PLGarage.rapport)@@try{ if(window.PLGarage && PLGarage.rapport)@@bproef-logimport.js@@het rapport over een ingelezen log gaat het dossier van het actieve voertuig in"
"public/pidlane-rapport.js@@if (ext) Object.assign(ctx, {@@if (false) Object.assign(ctx, {@@bproef-logimport.js@@het PDF-rapport over een ingelezen log staat op naam en kenteken van de verbonden auto"
"public/pidlane-totalcheck.js@@[dtc.licht.kleur] || 'nodata';@@[dtc.licht.kleur] || 'ok';@@test-totaalcheck.js@@foutcodes die niet uitgelezen zijn heten weer goed"
"public/pidlane-totalcheck.js@@      rijden: afw.length > 0 && afw.every(p => !afStil(p) && p.rij)@@      rijden: false@@test-totaalcheck.js@@een afwijking die alleen rijdend zat krijgt een focusmeting stilstaand, waar er niets te zien is"
"public/pidlane-totalcheck.js@@ + titel + ': NIET GEMETEN. ' + uitleg; return; }@@ + ''; return; }@@test-totaalcheck.js@@de AI hoort niet meer dat rijden niet gemeten is en mag er dus over oordelen"
"public/pidlane-totalcheck.js@@  const s=PLTotaal.stand(_tc);\n  if(!s.aiMag) return;\n@@  const s=PLTotaal.stand(_tc);\n@@test-totaalcheck.js@@het AI-rapport gaat weer weg zonder meting"
"public/pidlane-totalcheck.js@@watVoor:'het rijdeel van de totaalcheck', ai:false, rijtest:false,@@watVoor:'het rijdeel van de totaalcheck', ai:false,@@test-totaalcheck.js@@het rijdeel biedt weer de ritanalyse met fases van twee minuten aan"
# Uit de rit van 20-10-2026: rijtijd bleef op 20 s, vaste waarden heetten
# bevroren, een trimpiek heette "let op", een warme motor reed "koud".
"public/pidlane-fuel.js@@  if(typeof x.rijSec==='number' && isFinite(x.rijSec) && (st.rijSec===null || x.rijSec>st.rijSec)) st.rijSec=Math.round(x.rijSec);@@@@test-totaalcheck.js@@de poort ziet weer alleen de 20 s snelheid uit pidHist: een rijmeting loopt nooit vol"
"public/pidlane-verzamel.js@@ && v >= kmh && acc.v >= kmh) acc.ms += t - acc.t;@@ && v >= kmh && acc.v >= kmh) acc.ms += 0;@@test-totaalcheck.js@@het verzamelscherm telt zijn eigen rijtijd niet meer"
"public/pidlane-verzamel.js@@      const blijft = b => b >= 2 || vs.length < 10;@@      const blijft = b => true;@@test-totaalcheck.js@@één trimpiek van 10,2 % staat weer als let op"
"public/pidlane-kwaliteit.js@@['0C','0D','04','11','0B','10','06','14','24','34']@@['0C','0D','04','11','0B','10','06','07','14','24','34']@@test-totaalcheck.js@@een langetermijntrim die vast staat heet weer een bevroren sensor"
"public/pidlane-kwaliteit.js@@ && !(stilNu && (kort==='0D'||kort==='11')) && !motorUitMag;@@ && !motorUitMag;@@test-totaalcheck.js@@gasklep 11 % bij stationair heet weer vastgelopen"
"public/pidlane-kwaliteit.js@@        motorUitMag=stilNu || rijdendUit;@@        motorUitMag=true;@@test-motoruit.js@@toerental 0 bij 50 km/h op een gewone benzineauto heet niet meer verdacht"
"public/pidlane-kwaliteit.js@@ && !(stilNu && (kort==='0D'||kort==='11')) && !motorUitMag;@@ && !(stilNu && (kort==='0D'||kort==='11'));@@test-motoruit.js@@een hybride op de accu heet weer een dode toerentalsensor"
"public/pidlane-samenhang.js@@    const ect = traag(tl, '0105', i);@@    const ect = v('0105');@@test-samenhang.js@@een warme motor met traag koelwater rijdt weer koud"
"public/pidlane-rapport.js@@    if (m && m.beperkt) grenzenMeting.push('Meting: ' + m.beperkt);@@    if (sh && !sh.geen) (sh.niet || []).forEach(x => grenzenMeting.push(x.titel + ': ' + x.reden));\n    if (m && m.beperkt) grenzenMeting.push('Meting: ' + m.beperkt);@@test-rapport.js@@het rapport somt weer elke proef op die niet gevraagd en niet uitgevoerd is"
"public/pidlane-totalcheck.js@@    hist:rm.hist, watVoor:'de totaalcheck'@@    hist:{}, watVoor:'de totaalcheck'@@test-totaalcheck.js@@het rapport van de totaalcheck draagt weer niet de monsters van beide delen"
"public/pidlane-fuel.js@@  if(!uit || !uit.ai) return;\n  activateAIPane();@@  if(!uit) return;\n  activateAIPane();@@test-verzamel.js@@sluiten zonder AI op het verzamelscherm verstuurt toch een betaald rapport"
"public/pidlane-fuel.js@@  const v=getVehicle();\n  const meetBlok=PLVerzamel.promptBlok(uit.sam,{sec:uit.sec, rijSec:uit.rijSec});@@  const v=getVehicle();\n  const meetBlok='';@@test-verzamel.js@@het AI-rapport krijgt de samenvatting van het scherm niet meer mee"
"public/pidlane-verzamel.js@@soort: sam.tel.afwijkend ? 'rood' : 'oranje'@@soort: 'oranje'@@bproef-verzamel.js@@de ring van het verzamelscherm noemt een afwijking alleen let op"
"public/pidlane-wizard.js@@    if(GEEN_MEETEIS[k] || EIGEN_METING[k] || typeof PLVerzamel@@    if(GEEN_MEETEIS[k] || typeof PLVerzamel@@bproef-verzamel.js@@de AI-monteur krijgt weer een meetscherm zonder AI-knop vóór zijn eigen verzamelscherm"
"public/pidlane-wizard.js@@    if(GEEN_MEETEIS[k] || EIGEN_METING[k] || typeof PLVerzamel!=='object'){ open(); return; }@@    if(true){ open(); return; }@@bproef-verzamel.js@@de Systeemtest uit het plan draait weer zonder meting"
"public/pidlane-wizard.js@@    PLVerzamel.meet({ niveau:'normaal', profiel:MODULE_PROFIEL[k] || false, watVoor:M.v||M.n, ai:false,@@    PLVerzamel.meet({ niveau:'normaal', profiel:MODULE_PROFIEL[k] || false, watVoor:M.v||M.n,@@bproef-verzamel.js@@de Systeemtest krijgt een AI-knop terwijl er geen AI-vraag bij hoort"
"public/pidlane-wizard.js@@  if(heeft('koud') || heeft('vocht') || heeft('soms')) return 'monitor';@@  if(heeft('koud') || heeft('vocht')) return 'monitor';@@test-wizardtakken.js@@wie zegt dat het onvoorspelbaar is, krijgt weer een stilstaande meting in plaats van meelopen"
"public/pidlane-wizard.js@@ var c = m[1].toUpperCase(); if(r.indexOf(c)<0) r.push(c);@@ var c = m[1]; if(r.indexOf(c)<0) r.push(c);@@test-wizardtakken.js@@een getypte p0171 gaat in kleine letters naar het onderzoek en past op geen enkele coderegel"
"public/pidlane-wizard.js@@wanneer: (job.wanneer||[]).filter(function(w){ return !WANNEER_EXTRA[w] || w==='soms'; }),@@wanneer: [],@@bproef-onderzoek.js@@het moment uit de wizard komt niet meer aan in het onderzoek"
"public/pidlane-wizard.js@@    if(adapterNodig(k)){ toonAdapterNodig(k); return; }\n@@@@bproef-zonderadapter.js@@zonder adapter verzamelt de sensorcontrole weer 0 sensoren in 0 s en meldt een verbroken verbinding"
"public/pidlane-wizard.js@@    if(adapterNodig()){ toonAdapterNodig(null); return; }\n@@@@bproef-zonderadapter.js@@Beginnen zonder adapter start weer een meting zonder auto"
"public/pidlane-wizard.js@@function adapterNodig(k){ return !(k && ZONDER_ADAPTER[k]) && !heeftAuto(); }@@function adapterNodig(k){ return !(k && ZONDER_ADAPTER[k]); }@@bproef-zonderadapter.js@@ook in de demo en verbonden houdt de adapterkaart de module tegen"
"public/pidlane-zonderuit.js@@      if ((iv.nietEv && ev) || (iv.alleen === 'benzine' && !benzine)) return;@@      if (iv.alleen === 'benzine' && !benzine) return;@@test-zonderuit.js@@een EV krijgt weer olie, luchtfilter en distributieriem in zijn onderhoudslijst"
"public/pidlane-zonderuit.js@@staat: staat === 'nu' ? 'nagaan' : staat,@@staat: staat,@@test-zonderuit.js@@zonder factuur heet een riem van een oude auto weer \"nu nodig\" in plaats van \"nagaan\""
"public/pidlane-zonderuit.js@@: oordeel === 'papier-ok' ? 'Op papier niets gevonden@@: oordeel === 'groen' ? 'Op papier niets gevonden@@test-zonderuit.js@@het papierenrapport verliest zijn zin over de niet uitgelezen elektronica"
"public/pidlane-zonderuit.js@@    var echt = km > 0 && l > 0 ? l / km * 100 : getal(reeks[reeks.length - 1].l100);@@    var echt = getal(reeks[reeks.length - 1].l100);@@test-zonderuit.js@@het echte verbruik is alleen de laatste tank in plaats van gewogen over alle km"
"public/pidlane-aankooprapport.js@@    if (rc && rc.niveau === 'ok' && !rc.aantalTotaal && v.rdw && ja(v.rdw.openstaande_terugroepactie_indicator)) rc = null;\n@@@@test-zonderuit.js@@een leeg opgezochte terugroepactie wint weer van de RDW-vlag: groen terwijl er een actie openstaat"
"public/pidlane-theme.js@@      try{ if(window.PLZonderUit && PLZonderUit.poortKaart(id,@@      try{ if(false && PLZonderUit.poortKaart(id,@@bproef-zonderadapter.js@@een kaart onder Alle functies opent zonder adapter weer een dashboard dat niets meet"
"public/pidlane-thuis.js@@    document.body.classList.toggle('pl-zonder-auto', t === 'geen');\n@@@@bproef-zonderadapter.js@@zonder adapter staat er geen 🔌 meer bij de meetkaarten"
"public/pidlane-thuis.js@@    if (c.herinner && !c.herinner.aan && !c.herinnerWeg)@@    if (c.herinner && !c.herinner.aan)@@test-thuis.js@@Niet nodig bij de APK-herinnering helpt niet: de kaart komt bij elke start terug — #715"
"public/pidlane-thuis.js@@PLThuis.antwoord(false)@@PLThuis.antwoord(true)@@bproef-thuis.js@@Nee op de vormvraag op Home wordt als Ja bewaard (#695)"
"public/pidlane-foutcodes.js@@        if (top.parentElement === document.body && al.indexOf(top) < 0) return;\n@@@@bproef-panelen.js@@Check mijn auto springt over een venster heen dat je er net uit opende"
"public/pidlane-foutcodes.js@@    teken();\n    nietBedekt(ov);@@    teken();@@bproef-thuis.js@@ligt er op de telefoon iets over het checkvenster, dan doet Check mijn auto zichtbaar niets — #714"
"public/pidlane-wijzer.js@@    if (_w.gekozen.length) { verder(); if (_w.st) return; }\n@@@@bproef-zonderadapter.js@@de klachtenwijzer vraagt opnieuw wat je merkt terwijl je dat in de wizard al koos"
"public/pidlane-wizard.js@@    (uitSoort ? '<div class=\"wz-plan-item\" id=\"wzZonderUit\"@@    (false ? '<div class=\"wz-plan-item\" id=\"wzZonderUit\"@@bproef-zonderadapter.js@@de adapterkaart in de wizard biedt het papierenrapport niet meer aan"
# ── #443 ronde 2: alle analyses via het scherm, de rit en de datalog als bron.
"public/pidlane-verzamel.js@@    if (!bron && o.ritBron !== false) { bron = ritVanZojuist(eis); ritBron = !!bron; }@@@@test-verzamel.js@@na een rijtest meet het scherm opnieuw over de laatste minuten in plaats van de rit te nemen"
"public/pidlane-verzamel.js@@    if (!b || !getal(b.eind) || Date.now() - b.eind > RIT_GELDIG_MS) return null;@@    if (!b) return null;@@test-verzamel.js@@een rit van een uur geleden telt nog als de meting van nu"
"public/pidlane-verzamel.js@@  const RIT_GELDIG_MS = 30 * 60 * 1000;@@  const RIT_GELDIG_MS = 15 * 60 * 1000;@@test-verzamel.js@@de rit van zojuist vervalt weer na een kwartier: na stilstand en herverbinding ziet het verzamelscherm hem niet (#650)"
"public/pidlane-verzamel.js@@    if (eis && eis.rij && !(getal(b.rijSec) && b.rijSec >= eis.rij)) return null;\n@@@@test-verzamel.js@@een rit met een halve minuut rijden haalt de rij-eis van een verbruiksanalyse"
"public/pidlane-verzamel.js@@(Date.now() - window._plVerzameld.ts) < MEET_BEVESTIGD_MS;@@true;@@test-verzamel.js@@een meting van een kwartier geleden wordt hergebruikt zonder opnieuw te meten"
"public/pidlane-verzamel.js@@          naRitVervolg = (typeof o.naRit === 'function') ? o.naRit : null;@@          naRitVervolg = null;@@test-verzamel.js@@na de rijtest uit het scherm komt de analyse niet terug"
"public/pidlane-verzamel.js@@    const f = naRitVervolg; naRitVervolg = null;@@    const f = naRitVervolg;@@test-verzamel.js@@elke volgende rit start de vorige analyse opnieuw"
"public/pidlane-verzamel.js@@      case 'verzamel-hergebruik':    return tel.hergebruik || null;@@      case 'verzamel-hergebruik':    return tel.hergebruik;@@test-verzamel.js@@geen plan gedaan leest in de meetproef als hergebruik dat faalde (0 in plaats van niet gemeten)"
"public/pidlane-koopcheck.js@@watVoor:'het onderhoudsadvies'});\n  if(!uit || !uit.ai){ res.innerHTML=''; return; }@@watVoor:'het onderhoudsadvies'});@@test-verzamelroutes.js@@sluiten zonder AI op het onderhoudsscherm vraagt toch een betaald advies"
"public/pidlane-koopcheck.js@@  if(mm){\n    window._ddSteps=@@  if(false){\n    window._ddSteps=@@bproef-koopstroom.js@@de diepe storingsanalyse vraagt weer merk en model terwijl de app ze kent"
"public/pidlane-koopcheck.js@@'onbekend';\n  // Wat de AI over de sensoren hoort is wat de klant net zag: de samenvatting\n  // over het meetvenster, niet de laatste waarde per sensor (#443).\n  const pdata=PLVerzamel.promptBlok(@@'onbekend';\n  const pdata=String(@@test-verzamelroutes.js@@de EV-check stuurt de samenvatting van het scherm niet meer mee"
"public/pidlane-koopcheck.js@@||'geen'}\n\${_evAccuRegel(hv)}\n\nFocus op: accu@@||'geen'}\${_qualityBlokFor([])}\n\${_evAccuRegel(hv)}\n\nFocus op: accu@@test-verzamelroutes.js@@de EV-check plakt weer een eigen DATAKWALITEIT-blok naast dat van de aanlevering: hetzelfde oordeel twee keer betaald"
"public/pidlane-verzamel.js@@    if (zichtbaar.length) a.zichtbaar = zichtbaar;@@@@test-verzamelroutes.js@@de meetfase zegt niet meer welke sensoren de AI zag: het kwaliteitsoordeel krimpt stil tot het profiel"
"public/pidlane-aanlevering.js@@      kwaliteit: kwaliteit(kwaliteitsPids(dek, o.zichtbaar)),@@      kwaliteit: kwaliteit(dek ? dek.geleverd : null),@@test-aanlevering.js@@een sensor uit de samenvatting krijgt weer een tweede kwaliteitsoordeel, op zijn live waarde van nu"
"public/pidlane-aanlevering.js@@      if (pids === null || pids === undefined) {@@      if (!lijst.length) {@@test-aanlevering.js@@staat alles in de samenvatting, dan valt het kwaliteitsblok terug op de hele selectie en oordeelt het alsnog dubbel"
"public/pidlane-koopcheck.js@@  // Geen ensurePIDsActive ná de meetfase: zie het onderhoudsadvies (#565).\n  const v=getVehicle();\n  const ft=@@  await ensurePIDsActive('accu');\n  const v=getVehicle();\n  const ft=@@test-verzamelroutes.js@@de EV-check zet na de meting opnieuw het profiel aan: bustijd voor niets, en na een rit een dekking over sensoren die de rit nooit had"
"public/pidlane-motortype.js@@  const blok=m.sam?PLVerzamel.promptBlok(m.sam,{sec:m.sec}):'';@@  const blok='';@@test-verzamelroutes.js@@de AI-Automonteur krijgt de samenvatting over het venster niet meer mee"
"public/pidlane-totalcheck.js@@PLTotaal.promptBlok(_tc, cats, PLVerzamel.promptBlok)@@PLTotaal.promptBlok(_tc, cats, null)@@test-totaalcheck.js@@de totaalcheck geeft de samenvatting van het scherm niet door aan de AI"
"public/pidlane-totalcheck.js@@      if(g && g.uitkomst==='geldt_niet') continue;\n      if(g && g.uitkomst==='onbekend')@@      if(g && g.uitkomst==='onbekend')@@test-hybridebasis.js@@de systeemtest toetst de benzinetrims ook op een auto die op LPG rijdt"
"public/pidlane-fuel.js@@    if(!uit || !uit.ai) return;\n  }\n  activateAIPane();@@    if(!uit) return;\n  }\n  activateAIPane();@@test-verzamelroutes.js@@nee op het scherm van de verbruiksanalyse verstuurt toch een rapport"
"public/pidlane-fuel.js@@watVoor:'de verbruiksanalyse', naRit:runFuelAnalysis});@@watVoor:'de verbruiksanalyse'});@@test-verzamelroutes.js@@na de rijtest voor de verbruiksanalyse komt de analyse niet terug"
"public/pidlane-datalog.js@@  const uit=await PLVerzamel.meet({bron, watVoor:'de datalog-analyse'});@@  const uit=await PLVerzamel.meet({watVoor:'de datalog-analyse'});@@test-verzamelroutes.js@@de datalog-analyse meet opnieuw in plaats van de datalog te tonen"
"public/pidlane-caravan.js@@  if(!uit || !uit.ai) ai='(Geen AI-analyse@@  if(false) ai='(Geen AI-analyse@@test-verzamelroutes.js@@nee op het scherm na een caravanrit vraagt toch de AI"
"public/pidlane-koopcheck.js@@  if(uit && uit.ai){\n    try{\n      const prompt = buildWinterPrompt@@  if(true){\n    try{\n      const prompt = buildWinterPrompt@@test-verzamelroutes.js@@nee op het scherm van de klimaatcheck vraagt toch de AI"
"public/pidlane-koopcheck.js@@  if(!uit || !uit.ai) return;\n  try{ ['ddProgRow',@@  try{ ['ddProgRow',@@test-verzamelroutes.js@@nee op het scherm van de diepe analyse vraagt toch de AI"
"public/pidlane-koopcheck.js@@  if(letters<1) return /^(#\\d{1,3}|\\d[\\d-]{1,5}\\+?)$/.test(t);@@  if(letters<1) return false;@@test-rdwnaam.js@@elke Peugeot heet weer een onbetrouwbare modelnaam"
"public/pidlane-koopcheck.js@@  var res=document.getElementById('dd_result');\n  if(res){@@  btn.disabled=true; var res=document.getElementById('dd_result');\n  if(res){@@bproef-naamfouten.js@@de diepe storingsanalyse klapt op een knop die niet bestaat"
"public/pidlane-fuel.js@@'+foutTekst(e)+'</div></div>'@@'+((e&&e.message)||e)+'</div></div>'@@test-fouttekst.js@@een foutmelding van buiten wordt als HTML getoond"
"public/pidlane-data.js@@  return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;')@@  return String(t).replace(/&/g,'&amp;')@@test-fouttekst.js@@foutTekst laat een tag door"
"public/pidlane-rit.js@@  if(!_uit || !_uit.ai){@@  if(false){@@test-ritrapport.js@@nee op het scherm na de rit maakt toch een betaald ritrapport"
"public/pidlane-rit.js@@    try{ const _rb=plRitBron(); _rs=PLVerzamel.vanBron(_rb);@@    try{ const _rb=null; _rs=PLVerzamel.vanBron(_rb);@@test-ritrapport.js@@het ritrapport krijgt de samenvatting over de hele rit niet meer"
# ── #446: de samenhang. Elk van deze is een fout die een monteur niet zou maken.
"public/pidlane-samenhang.js@@      if (gesloten) { const g = geslotenOp(tl, i); if (g === false) continue; }@@@@test-samenhang.js@@trims worden in open lus gelezen: een koude of vollast-motor leest als een lek"
"public/pidlane-samenhang.js@@    if (rpm > STATIONAIR_MAX) return 'stil_gas';@@@@test-samenhang.js@@stilstaand gas geven telt als stationair: een paar tikken op het gas lezen als overslaan"
"public/pidlane-samenhang.js@@    if (uitgelijnd || !hist) {@@    if (true) {@@test-samenhang.js@@de lambdasonde wordt op het tempo van het toerental afgetast: een regelende sonde lijkt stil te staan"
"public/pidlane-samenhang.js@@    return n >= 3 ? gelijk / n >= 0.8 : null;@@    return true;@@test-samenhang.js@@zonder buitentemperatuur wordt toch aangenomen dat de auto lang stilstond"
"public/pidlane-samenhang.js@@        return a.length >= VAST_MIN && Math.max.apply(null, a) === Math.min.apply(null, a);@@        return false;@@test-samenhang.js@@een lambdasonde die exact stilstaat leest als een defecte sonde"
"public/pidlane-samenhang.js@@      if (k.ms < l.minMs) {@@      if (false) {@@test-samenhang.js@@een stap wordt op een paar seconden data beoordeeld"
"public/pidlane-samenhang.js@@    if (warm && rpm >= 2200 && rpm <= 2900) return 'toeren2500';@@@@test-samenhang.js@@de scheidingstest bij 2500 tpm wordt nooit gelezen: lek en luchtmassameter blijven op één hoop"
"public/pidlane-samenhang.js@@    if (!r.gelezen.length) s += @@    if (false) s += @@test-samenhang.js@@een meting waarin niets te lezen viel, gaat naar de AI als \"geen verdenking\""
"public/pidlane-verzamel.js@@        uitslagSam = metSamenhang(samNu(), histNu());@@        uitslagSam = samNu();@@bproef-verzamel.js@@het scherm toont de samenhang niet meer"
"public/pidlane-verzamel.js@@    let s = (sam.samenhangTekst || '') + @@    let s = '' + @@test-verzamel.js@@de AI krijgt de samenhang niet meer"
"public/pidlane-verzamel.js@@      if (Math.abs(z.v - a.v) > g.perS * (d1 + d2)) continue;   // geen heen-en-terug@@@@test-verzamel.js@@een trap omhoog (90 → 112 en blijven) telt als sprong en verdwijnt: een echte oververhitting wordt twijfel (#729)"
"public/pidlane-verzamel.js@@      if (sprTekst && (oordeel === 'ok' || oordeel === 'twijfel')) { oordeel = 'twijfel';@@      if (false) {@@test-verzamel.js@@sprongen gaan stil uit de reeks: de sensor heet ok terwijl hij verminkte antwoorden gaf (#729)"
"public/pidlane-verzamel.js@@      const av = alle.map(m => m.v);@@      const av = vals;@@test-verzamel.js@@300 °C wordt als sprong weggelaten in plaats van meetfout te heten (#729)"
# ── 07-10-2026: wat een weergave toont (PLToon). Pedaal "vast op 20" en een tank die per scherm verschilde.
"public/pidlane-toon.js@@      if (ABSOLUUT.indexOf(pid) >= 0 && val < ABS_ONDER) return 0;\n@@@@test-toon.js@@een verminkte 0 van het absolute pedaal verpest de geleerde rust: los leest daarna als 20 %"
"public/pidlane-toon.js@@        .filter(v => ABSOLUUT.indexOf(pid) < 0 || v >= ABS_ONDER);@@;@@test-toon.js@@een verminkte 0 in de historie wordt als rust geleerd"
"public/pidlane-toon.js@@      return a.length >= TANK_N ? mediaan(a) : val;@@      return val;@@test-toon.js@@de tank klotst weer mee: elk scherm vangt een ander moment"
"public/pidlane-toon.js@@      _leer[pid] = { min: a.length ? Math.min.apply(null, a) : null,@@      _leer[pid] = { min: null,@@test-toon.js@@de rust wordt niet uit de historie gehaald: het eerste getal is een gok"
"public/pidlane-toon.js@@    if (s !== _sleutel) { _leer = {}; _sleutel = s; }@@    if (s !== _sleutel) { _sleutel = s; }@@test-toon.js@@een andere auto in dezelfde sessie houdt de rust van de vorige: zijn losgelaten pedaal leest als ingetrapt"
"public/pidlane-toon.js@@    if (lo !== null && hi !== null && hi > lo) { u.min = lo; u.max = hi; }@@    if (lo !== null || hi !== null) { u.min = lo; u.max = hi; }@@test-weergave.js@@een halve eigen schaal (alleen een minimum) wordt bewaard: de boog deelt door null"
"public/pidlane-toon.js@@    if (f !== null && f !== 0 && f !== 1) u.factor = f;@@    if (f !== null && f !== 1) u.factor = f;@@test-weergave.js@@een factor van 0 wordt bewaard: elke waarde op die plek leest als 0"
"public/pidlane-toon.js@@    _w = alle;\n@@@@test-weergave.js@@een bewaarde of gewiste weergave geldt pas na een herstart: de cache blijft de oude"
"public/pidlane-visprofiel.js@@    if(w) uit.weergave[x.rol]=w;@@@@test-weergave.js@@de eigen weergave bereikt de profielplek niet: raildruk blijft kPa op 0–655350"
"public/pidlane-visprofiel.js@@  else if(typeof w.factor==='number' && x && typeof x.lo==='number' && typeof x.hi==='number'){@@  else if(false){@@test-weergave.js@@alleen een factor: de omgerekende waarde staat op een schaal in de oude eenheid"
"public/pidlane-visprofiel.js@@    if(ind.basis && ind.basis[x.rol] && x._basis) x=x._basis;@@@@test-visprofiel.js@@een hybride zonder CA18 toont het toerental in de vermogensring: 1588 op een schaal van −50…100 % — #716"
"public/pidlane-visprofiel.js@@balken=p.plekken.filter(function(x){ return x.soort==='balk' && (!x.weg || pid(x.rol)); });@@balken=p.plekken.filter(function(x){ return x.soort==='balk'; });@@test-visprofiel.js@@Klassiek tekent weer een lege inlaat- en accubalk op een auto die ze niet geeft"
"public/pidlane-visprofiel.js@@  if(pid('kort') || pid('lang')){@@  if(P('kort') || P('lang')){@@test-visprofiel.js@@Klassiek zet een lege trimkaart neer op een auto zonder brandstoftrims"
"public/pidlane-visprofiel.js@@if(p.stijl==='klassiek' && window.PLWerkgebied && x.keten.indexOf(pid)>=0)@@if(p.stijl==='klassiek' && window.PLWerkgebied)@@test-visprofiel.js@@een met de hand gekozen sensor op Last (3 bar) gaat als 3% last het werkgebied in"
"public/pidlane-werkgebied.js@@const dt=Math.min(DT_MAX, t-m.t);@@const dt=t-m.t;@@test-werkgebied.js@@een gat van een minuut in de meting telt als een minuut stationair in het werkgebied"
"public/pidlane-werkgebied.js@@k!==null && k>=WARM && getal(s.rpm)>400@@getal(s.rpm)>400@@test-werkgebied.js@@de trim van een koude motor (open loop, geen sonde) telt mee en maakt stationair arm"
"public/pidlane-werkgebied.js@@if(s!==null && d!==null && s>=10 && s-d>=8)@@if(s!==null && s>=10)@@test-werkgebied.js@@overal even arm heet valse lucht: de klant zoekt een lek terwijl het de luchtmassameter is"
"public/pidlane-werkgebied.js@@  if(warm===false) return@@  if(false) return@@test-werkgebied.js@@een koude motor in open loop krijgt het oordeel hangt arm op de lambdasonde"
"public/pidlane-werkgebied.js@@  const last=vers('last', nu, VERS_MS);@@  const last=vers('last', nu, 1e12);@@test-werkgebied.js@@een last van seconden oud hoort bij een nieuw toerental: het werkgebied klopt niet meer"
"public/pidlane-visueel.js@@  if(w && typeof w.min==='number' && getalKan(p, def)) return [w.min, w.max];@@@@test-weergave.js@@een eigen schaal maakt een sensor niet plaatsbaar op een boog van de Basismeter"
"public/pidlane-visueel.js@@  if(w && typeof w.min==='number' && getalKan(p, def)) return [w.min, w.max];@@  if(w && typeof w.min==='number') return [w.min, w.max];@@test-weergave.js@@met een eigen schaal komt het toerental op een boog, dat al de naald is"
"public/pidlane-toon.js@@    if (HEEL.indexOf(pid) < 0 || !getal(val)) return null;@@    return null;@@test-toon.js@@Overzicht toont weer 7.80 waar Visueel 8% zegt"
"public/pidlane-toon.js@@    if (VERBRUIK.indexOf(pid) >= 0) return gemiddeldRecent(h, val, VERBRUIK_MS);\n@@@@test-toon.js@@verbruik nu springt weer bij elk tikje gas"
"public/pidlane-pids.js@@  val=PLToon.waarde(pid,val);\n  let aandr=null;@@  let aandr=null;@@bproef-toon.js@@Overzicht toont het ruwe pedaal (20) waar Visueel 0 zegt"
"public/pidlane-pids.js@@    const dicht=k.kl==='uit' && sec.dataset.open!=='1';@@    const dicht=false;@@bproef-overzicht.js@@de motorcategorie van een hybride op de accu blijft open met een rij nullen die uit zeggen — #718"
"public/pidlane-visueel.js@@  // als Overzicht en Slim (PLToon). De naald rekent zelf met de ruwe waarde.\n  val=PLToon.waarde(pid, val);@@  // als Overzicht en Slim (PLToon). De naald rekent zelf met de ruwe waarde.@@bproef-toon.js@@Visueel toont het ruwe pedaal (20) waar Overzicht 0 zegt"
"public/pidlane-visueel.js@@  if(!aanGezet || !H || typeof H.leds!=='function') return null;@@  if(!H || typeof H.leds!=='function') return null;@@test-visueel.js@@schakeladvies uitzetten doet niets: de lampjes blijven branden"
"public/pidlane-visueel.js@@  if(soort!=='vermogen') s+=schakelTekening();@@  s+=schakelTekening();@@test-visueel.js@@schakellampjes op de vermogensnaald van een hybride, waar geen toerental is"
"public/pidlane-visueel.js@@  Y_LEDS: 82, R_LED: 3@@  Y_LEDS: 96, R_LED: 3@@test-visueel.js@@de schakellampjes staan door de versnelling heen"
"public/pidlane-vispaneel.js@@style=\"transform:rotate('+(-t.hoek)+'deg)\">@@style=\"transform:rotate('+(t.hoek)+'deg)\">@@test-vispaneel.js@@het trekpaneel tekent een klim als afdaling"
"public/pidlane-vispaneel.js@@  hist.forEach(function(x){ if(x && x.t>=van && getal(x.v)!==null){@@  hist.forEach(function(x){ if(x && getal(x.v)!==null){@@test-vispaneel.js@@de duurbelasting telt een zware klim van een half uur geleden mee"
"public/pidlane-vispaneel.js@@  const st=!i.draait ? 'wacht' : (i.ernstig || i.mil===true) ? 'ernstig'@@  const st=!i.draait ? 'wacht' : i.ernstig ? 'ernstig'@@test-vispaneel.js@@het motorlampje brandt en de rit-monitor zegt kijkt mee"
"public/pidlane-vispaneel.js@@    return { id:t.id, naam:t.naam||t.id, staat:!d || !d.runs ? 'wacht'@@    return { id:t.id, naam:t.naam||t.id, staat:!d ? 'wacht'@@test-vispaneel.js@@een controle die nooit draaide telt als getoetst"
"public/pidlane-vispaneel.js@@  if(!c || !(c.t>(nu||Date.now())-TIP_MS)) return null;@@  if(!c) return null;@@test-vispaneel.js@@een coachtip van een uur geleden blijft in beeld staan"
"public/pidlane-vispaneel.js@@  if(i.visueelInBeeld) return null;\n  const c=caravanModel(i.caravan);@@  const c=caravanModel(i.caravan);@@test-vispaneel.js@@de rit-pil staat óók in Slim visueel, naast het paneel dat hetzelfde zegt"
"public/pidlane-vispaneel.js@@  const st=!mo.draait ? 'wacht' : (mo.ernstig || mo.mil===true) ? 'ernstig'@@  const st=!mo.draait ? 'wacht' : mo.ernstig ? 'ernstig'@@test-vispaneel.js@@het motorlampje brandt en de rit-pil zegt kijkt mee"
"public/pidlane-vispaneel.js@@  return m && (m.st==='let' || m.st==='ernstig') ? m : null;@@  return m;@@test-vispaneel.js@@de pil zegt weer niets bijzonders en ligt over de knoppen van Home (#811)"
"public/pidlane-run.js@@      stip.hidden = !(b && b.actief);@@      stip.hidden = true;@@test-run.js@@een opname loopt en nergens is dat te zien (#811)"
"public/pidlane-stijl.css@@.sk-acties button { min-height:44px;@@.sk-acties button { height:18px;@@bproef-panelen.js@@de knopjes in het sensorpaneel zijn 18 px hoog en niet te raken"
"public/pidlane-stijl.css@@--g-kop:21px;@@--g-kop:16px;@@test-stijl.js@@de kop van een blok is niet groter dan de regels eronder"
"public/pidlane-rijsituatie.js@@  if(document.getElementById('pidList')._set!==_pidSetSleutel()) buildPIDList(document.getElementById('psrch')?.value||'');@@@@bproef-sensorkeuze.js@@de vinkjes lopen achter als een weergave zelf een sensor aanzet"
"public/pidlane-rijsituatie.js@@(_showAllPIDs||!dood(p))@@true@@bproef-sensorkeuze.js@@sensoren die de auto niet levert staan weer tussen de keuzes"
"public/pidlane.css@@  body.pl-vis-vol .vpf-hyper .vhl-standmenu { top:42%; }@@@@bproef-volscherm.js@@op volledig scherm staand valt het standmenu van Hyperlane over de ringen (#767)"
"public/pidlane-testrun.js@@(m.oud >= 3 ? ', ' + m.oud + ' s oud' : '')@@''@@test-markeringen.js@@contact uit toont een oud toerental alsof de motor nog liep (#772)"
"public/pidlane-testrun.js@@    if (!b.length || def.parse(b) != null) return false;@@    return true;@@test-markeringen.js@@de sweep noemt elke parserfout een te kort antwoord (#775)"
"public/pidlane-totalcheck.js@@  const tik=()=>{ try{ _ritPilTick(); }catch(e){ console.warn('_ritPilTick mislukt:', e); } @@  const tik=()=>{ @@bproef-volscherm.js@@de rit-pil wordt nooit getekend: buiten Slim visueel zie je niet dat de caravanrit loopt"
"public/pidlane-monitor.js@@  if (was || !PLMon.userAan) return;@@  return;@@bproef-volscherm.js@@de rit-monitor aanzetten laat je in Overzicht staan, waar het paneel niet is"
"public/pidlane-monitor.js@@  if (was || !PLMon.userAan) return;@@  if (!PLMon.userAan && false) return;@@bproef-volscherm.js@@de rit-monitor uitzetten springt ook naar Slim visueel en overschrijft je eigen keuze"
"public/pidlane-visueel.js@@  const nieuw=(bev||[]).filter(function(b){ return b && b.id!==undefined && !gezien.has(String(b.id)); });@@  const nieuw=(bev||[]).filter(function(b){ return b && b.id!==undefined; });@@test-visueel.js@@dezelfde bevinding popt bij elke tik opnieuw op"
"public/pidlane-visueel.js@@  if(nu-uit.t>=SCHAKEL_STABIEL_MS) uit.toon=s;@@  uit.toon=s;@@test-visueel.js@@de schakelpijl springt bij elke kuil heen en weer"
"public/pidlane-visueel.js@@    if(!pid && t.zoek) return;@@@@test-visueel.js@@zonder bakoliesensor staat er een lege rij Bakolie in het trekpaneel"
"public/pidlane-visueel.js@@    if(z!==nu) v.style.setProperty('--vis-pas', String(z));@@    if(false) v.style.setProperty('--vis-pas', String(z));@@bproef-volscherm.js@@op het volle scherm loopt het trekpaneel weer onder de navigatiebalk door"
"public/pidlane.css@@body:not(.pl-vis-vol) .gg.view-visueel .vis { padding-bottom:0; }@@.gg.view-visueel .vis { padding-bottom:0; }@@bproef-volscherm.js@@op het volle scherm valt de ruimte voor de navigatiebalk weg: de meter loopt onder de Android-knoppen door"
"public/pidlane.css@@.vis:not(.vhl-basis) .vis-ritmon, body.pl-vis-vol .vis .vis-ritmon { display:none; }@@@@bproef-volscherm.js@@de rit-monitor staat weer in volledig scherm en in elk profiel over de meters"
# 22-11-2026: "rit-monitor over de tanklichtbalk bij Hyperlane" weggehaald — de
# rit-monitor staat in volledig scherm en in profielen niet meer in beeld (bproef-volscherm §4 toetst dat).
# 22-11-2026: ook "rit-monitor bij Hyperlane over het middengetal" weggehaald — de ruimte die hij daar kreeg is weg.
"public/pidlane-monitor.js@@  if (!was && typeof caravanActive!=='undefined' && caravanActive){@@  if (false){@@test-ritexclusief.js@@de rit-monitor gaat tijdens een caravanrit gewoon aan"
"public/pidlane-monitor.js@@ && nu-this._verbSinds>=this.cfg.rustMs;@@;@@test-letop.js@@Let op begint meteen na het verbinden en oordeelt over een bus die nog inregelt"
"public/pidlane-monitor.js@@  PLMon._onthoud(!was);\n@@@@test-letop.js@@Let op uitgezet, en bij de volgende rit loopt hij gewoon weer"
"public/pidlane-monitor.js@@!this._reported && !this.stil()) this.report();@@!this._reported) this.report();@@test-letop.js@@na elke rit ligt er een rapport over niets in Rapporten"
"public/pidlane-visueel.js@@run[h.id].aan && !run[h.id].stil; });@@run[h.id].aan; });@@test-visueel.js@@Let op neemt stil een van de twee plaatsen in, en de bulk-recorder kan er niet meer bij"
"worker.js@@      if (meld.length) return { uitkomst: \"beoordelen\"@@      if (false) return { uitkomst: \"beoordelen\"@@test-ritvragen.js@@een loze melding van Let op telt als een geslaagde rit (#800)"
"public/pidlane-monitor.js@@  if (!PLMon.userAan && !PLMon.vanzelf) return false;@@  if (!PLMon.userAan && !PLMon.vanzelf) return false; return true;@@test-ritexclusief.js@@de caravanrit start en de rit-monitor blijft ernaast lopen"
"public/pidlane-caravan.js@@  try{ if(typeof ritMonitorUitVoorCaravan==='function') ritMonitorUitVoorCaravan(); }@@  try{ }@@bproef-volscherm.js@@de caravanrit start en de rit-monitor blijft ernaast lopen (in de echte app)"
"public/pidlane-rit.js@@              staat:status[i] ? status[i] : (actief && i===idx ? 'bezig' : 'wacht') };@@              staat:status[i] ? status[i] : (i<=idx ? 'ok' : 'wacht') };@@test-ritring.js@@de rit-analyse toont een fase als in orde voordat ze geanalyseerd is"
"public/pidlane-rit.js@@  const t=Math.max(0, Math.min(tot, sec||0));@@  const t=Math.max(0, sec||0);@@test-ritring.js@@de klok van de rit-analyse loopt na afloop door voorbij het totaal"
"public/pidlane-checkopmaak.js@@  el.className='plc-ov g-vol kl-vol';@@  el.className='pl-check';@@test-checkopmaak.js@@de checkpagina's krijgen de klasse van de knop Check mijn auto en worden een knop"
"public/pidlane-rit.js@@let:['oranje','afwijking']@@let:['groen','in orde']@@test-ritring.js@@een fase met een afwijking staat als in orde in de rit-analyse"
"public/pidlane-fuel.js@@const metRef=measurements.filter(m=>m.ok&&@@const metRef=measurements.filter(m=>@@bproef-checkpaginas.js@@een brandstofsensor zonder referentie telt in de ring als goed"
"public/pidlane-graph.js@@if(!dtcCodes.length){ PLCheck.zetRing@@if(dtcCodes.length<3){ PLCheck.zetRing@@bproef-checkpaginas.js@@het foutcodescherm toont een groene ring terwijl er codes staan"
"public/index.html@@mv-ov plc-ov plc-boven g-vol@@mv-ov plc-ov g-vol@@bproef-checkpaginas.js@@het kruisje van de rit-monitor ligt onder de bovenbalk"
"public/pidlane-totalcheck.js@@(tel.fout?'rood':tel.let?'oranje':'groen')@@(tel.let?'oranje':'groen')@@bproef-checkpaginas.js@@een systeem met een probleem geeft een groene ring in de brede controle"
"public/pidlane-totalcheck.js@@bscRing(ok, getest, 'groen', tw?'oranje'@@bscRing(ok, R.length, 'groen', false?'oranje'@@bproef-checkpaginas.js@@de systeemtest telt niet-geteste tests mee en verzwijgt de twijfel in de ring"
"public/pidlane-totalcheck.js@@ring.querySelector('b').textContent=n;@@@@bproef-checkpaginas.js@@de ring van de fasekeuze telt niet mee met de vinkjes"
"public/pidlane-stijl.css@@.topbar { visibility:hidden; }@@.topbar { visibility:visible; }@@bproef-checkpaginas.js@@de bovenbalk van Live ligt weer over het kruisje van een checkpagina"
"public/pidlane-stijl.css@@.plc-ov:has([data-go=\"nee\"]) .fc-ring@@.plc-ov:has([data-go=\"no\"]) .fc-ring@@bproef-checkpaginas.js@@een no-go voor een lange rit kleurt de ring niet rood"
"public/pidlane-checkopmaak.js@@/^no/i.test(go[1]) ? 'nee' : 'ja'@@'ja'@@test-checkopmaak.js@@de AI zegt NO-GO voor een lange rit en de ring wordt groen"
"public/pidlane-nav.js@@'langeRitDash', 'onderhoudDash'];@@'langeRitDash'];@@test-nav.js@@de navigatiebalk staat over de onderhoudspagina heen"
"public/pidlane.css@@  body.pl-vis-vol .vis:has(.vpf-hyper):has(.vtp) .vhl-mid { visibility:hidden; }@@@@bproef-volscherm.js@@bij Hyperlane ligt het trekpaneel over het middengetal heen"
"public/pidlane.css@@  body:not(.pl-vis-vol) .vpf-hyper { aspect-ratio:auto; height:max(440px, calc(var(--pl-vh) - 320px)); }@@@@bproef-vulling.js@@staand is Hyperlane in de gewone weergave weer een liggende strook met ringen van 140 px"
"public/pidlane.css@@  body:not(.pl-vis-vol) .vpf-glas .vpf-tube { flex:1; height:auto; min-height:170px; width:14px; }@@@@bproef-vulling.js@@de buizen van Temperatuur blijven 170 px en de onderste helft van het scherm leeg"
"public/pidlane-visueel.js@@function trekRijTonen(rol, pid){ return !!pid || rol==='koel'; }@@function trekRijTonen(rol, pid){ return true; }@@test-visueel.js@@een sensor die de auto niet heeft staat als lege rij met een streep in het trekpaneel"
"public/pidlane-visueel.js@@  sleepAan(vis, function(d){ return veegMag(d, vis); }, function(r){ wissel(r); geleerd('veeg'); });@@@@bproef-muis.js@@op een laptop zonder aanraakscherm is in Visueel niet te wisselen door te slepen"
"public/pidlane-visueel.js@@  if(vakBovenop(vis)){@@  if(vis){@@bproef-muis.js@@een pijltje wisselt de meter achter een open venster"
"public/pidlane.css@@.vis-leds circle { fill:rgba(255,255,255,.08); transition:fill .12s; }@@.vis-leds { display:none; }\n.vis-leds circle { fill:rgba(255,255,255,.08); transition:fill .12s; }@@bproef-visueel.js@@de schakellampjes staan in de tekening maar zijn nooit te zien"
"public/pidlane-rapport.js@@      let kleur = gemeten.length ? STATUS_KLEUR[ergste.oordeel] : 'grijs';@@      let kleur = gemeten.length ? STATUS_KLEUR[ergste.oordeel] : 'groen';@@test-rapport.js@@het analyserapport kleurt een systeem zonder data groen: niet gemeten leest als goed"
"public/pidlane-rapport.js@@      uitkomst: UITKOMST[tekst(h && h.uitkomst).toLowerCase()] ? tekst(h.uitkomst).toLowerCase() : 'open',@@      uitkomst: tekst(h && h.uitkomst).toLowerCase() || 'open',@@test-rapport.js@@het analyserapport neemt elke uitkomst van de AI over, ook een die het niet kent"
"public/pidlane-rapport.js@@      .filter(g => getal(d[g[0]]) && d[g[0]] >= lo - span && d[g[0]] <= hi + span)@@      .filter(g => getal(d[g[0]]))@@test-rapport.js@@een grafiek trekt een grens ver buiten de meting en drukt de lijn plat"
"public/pidlane-rapport.js@@      const opv = sam ? sam.rijen.filter(r => r.oordeel !== 'ok' && r.oordeel !== 'nodata') : [];@@      const opv = sam ? sam.rijen.filter(r => r.oordeel !== 'nodata') : [];@@test-rapport.js@@wat opviel in het rapport bevat ook de sensoren die normaal zijn"
"public/pidlane-rapport.js@@      (d.permanent || []).filter(x => (d.bevestigd || []).indexOf(x) < 0).forEach(@@      (d.permanent || []).forEach(@@test-rapport.js@@een foutcode die bevestigd en permanent is, staat twee keer in het rapport"
"public/pidlane-rapport.js@@    for (let i = 1; i <= n; i++) {\n      doc.setPage(i);@@    for (let i = 1; i < n; i++) {\n      doc.setPage(i);@@test-rapport.js@@de laatste pagina van het rapport krijgt geen voettekst"
"public/pidlane-rapport.js@@    const kleur = f.oordeel || c.verdict || 'grijs';@@    const kleur = f.oordeel || c.verdict || 'groen';@@test-rapport.js@@een rapport zonder oordeel zegt op het voorblad dat er geen urgente problemen zijn"
"public/pidlane-rapport.js@@  const W = 210, H = 297, M = 15, CW = W - 2 * M, ONDER = 278;@@  const W = 210, H = 297, M = 15, CW = W - 2 * M, ONDER = 289;@@test-rapport.js@@de inhoud van het rapport loopt door in de voettekst"
"public/pidlane-aankooprapport.js@@    const versKm = kmW !== null && kmW < CFG.versWisKm;@@    const versKm = kmW !== null && kmW <= CFG.versWisKm;@@test-aankooprapport.js@@het aankooprapport noemt een auto op precies de wisgrens vers gewist"
"public/pidlane-aankooprapport.js@@    if (check && !check.kanOordelen) return 'grijs';@@    // (geen poort op volledigheid)@@test-aankooprapport.js@@het aankooprapport geeft groen op een meting waarin de zelftests nooit gelezen zijn"
"public/pidlane-aankooprapport.js@@s('permanent', 'Permanente foutcodes', vers ? 'rood' : 'oranje',@@s('permanent', 'Permanente foutcodes', 'oranje',@@test-aankooprapport.js@@een permanente code na vers wissen blijft oranje: de schoonpoets valt niet op"
"public/pidlane-aankooprapport.js@@    const ernstigNietGereed = nietGereed.filter(m => MONITOR_MILD.indexOf(m) < 0);@@    const ernstigNietGereed = nietGereed.slice();@@test-aankooprapport.js@@alleen EVAP niet gereed wordt al een aandachtspunt"
"public/pidlane-aankooprapport.js@@    } else if (o.kmMetMil !== null && o.kmMetMil > 0 && o.kmMetMil < CFG.tellerMax) {@@    } else if (o.kmMetMil !== null && o.kmMetMil > 0) {@@test-aankooprapport.js@@een vastgelopen teller (65535) leest als gereden met het storingslampje aan"
"public/pidlane-aankooprapport.js@@    if ((sig || []).some(x => x.kleur === 'rood')) return 'rood';@@    // (rood wacht op volledigheid)@@test-aankooprapport.js@@een gevonden rode vlag verdwijnt achter grijs zodra één onderdeel niet gelezen is"
"public/pidlane-fuel.js@@    const text=await apiFetch(prompt+PLRapport.instructie(),4000,null,null,aanlevering);@@    const text=await apiFetch(prompt,4000,null,null,aanlevering);@@test-rapport.js@@de gedeelde AI-trechter vraagt het rapportblok niet meer: het PDF-rapport valt terug op de koppen"
"public/pidlane-fuel.js@@if(!_ext) try{ if(window.PLKenmerk) sys += PLKenmerk.blok(); }@@if(!_ext) try{ if(false) sys += PLKenmerk.blok(); }@@bproef-kenmerk.js@@de AI hoort niet welke regels voor deze auto niet te beoordelen zijn"
"public/pidlane-verzamel.js@@                                hist: histVoorRapport(sam), watVoor@@                                hist: null, watVoor@@bproef-rapport.js@@het verzamelscherm geeft zijn reeksen niet mee: het analyserapport heeft geen grafieken"
)

echo
echo "PidLane — tegenproef op de testreeks"
echo "─────────────────────────────────────────"

# Een vuile werkmap wordt niet meer beschadigd (de werkers draaien in hun eigen
# worktree), maar hij zou ook niet getoetst worden: een worktree is HEAD. Wie
# net een test verbouwde en niet committe, zou "gevangen" lezen over de oude.
if [ -n "$(git -C "$REPO" status --porcelain --untracked-files=no 2>/dev/null)" ]; then
  echo "${ROOD}  De werkmap heeft niet-vastgelegde wijzigingen.${UIT}"
  echo "  De tegenproef toetst wat er in HEAD staat, niet wat er in je werkmap"
  echo "  staat. Commit of stash je werk eerst, anders toets je de vorige versie."
  echo
  exit 2
fi

# ── Welke mutaties ────────────────────────────────────────────────
veld() {   # veld <regel> <n>: het n-de veld (0 = bestand … 4 = omschrijving)
  local r="$1" i
  for ((i=0; i<$2; i++)); do r="${r#*@@}"; done
  [ "$2" -lt 4 ] && r="${r%%@@*}"
  printf '%s' "$r"
}

KEUZE=()
if [ -n "$SINDS" ]; then
  basis=$(git -C "$REPO" merge-base "$SINDS" HEAD 2>/dev/null) || {
    echo "${ROOD}  --sinds $SINDS: geen gemeenschappelijke basis met HEAD gevonden.${UIT}"
    echo "  Haal hem eerst binnen (git fetch origin main) of noem een andere ref."
    exit 2
  }
  GEWIJZIGD=$'\n'"$(git -C "$REPO" diff --name-only "$basis" HEAD)"$'\n'
  # Tabelregels die sinds de basis bij kwamen of veranderden. Bash leest ze
  # zelf in, net als de tabel hierboven: dan is \" in de diff hetzelfde als "
  # in de array, en vergelijk je dezelfde vorm.
  eval "NIEUWE=( $(git -C "$REPO" diff -U0 "$basis" HEAD -- plmutate.sh | sed -n 's/^+"/"/p') )"
  NIEUW=$'\n'; for m in "${NIEUWE[@]}"; do NIEUW+="$m"$'\n'; done
  for i in "${!MUTATIES[@]}"; do
    m="${MUTATIES[$i]}"
    b=$(veld "$m" 0); t=$(veld "$m" 3)
    if [[ "$GEWIJZIGD" == *$'\n'"$b"$'\n'* || "$GEWIJZIGD" == *$'\n'"public/$t"$'\n'* || "$NIEUW" == *$'\n'"$m"$'\n'* ]]; then
      KEUZE+=("$i")
    fi
  done
  echo "${GRIJS}  deelrun: ${#KEUZE[@]} van ${#MUTATIES[@]} mutaties raken wat sinds $SINDS veranderde${UIT}"
else
  KEUZE=("${!MUTATIES[@]}")
fi

# --deel K/N: browser- en node-mutaties elk om en om, zodat de trage
# browsermutaties gelijk over de delen vallen.
if [ -n "$DEEL" ]; then
  [[ "$DEEL" =~ ^([1-9][0-9]*)/([1-9][0-9]*)$ ]] && [ "${BASH_REMATCH[1]}" -le "${BASH_REMATCH[2]}" ] \
    || { echo "--deel verwacht K/N met 1 ≤ K ≤ N, niet '$DEEL'"; exit 2; }
  DK=$(( BASH_REMATCH[1] - 1 )); DN=${BASH_REMATCH[2]}
  ALLES=${#KEUZE[@]}; DEZE=(); nb=0; nn=0
  for i in "${KEUZE[@]}"; do
    if [[ "$(veld "${MUTATIES[$i]}" 3)" == bproef-* ]]; then
      [ $(( nb++ % DN )) -eq "$DK" ] && DEZE+=("$i")
    else
      [ $(( nn++ % DN )) -eq "$DK" ] && DEZE+=("$i")
    fi
  done
  KEUZE=("${DEZE[@]}")
  echo "${GRIJS}  deel $DEEL: ${#KEUZE[@]} van $ALLES mutaties${UIT}"
fi

if [ -z "$PARALLEL" ]; then
  PARALLEL=$( (nproc || getconf _NPROCESSORS_ONLN || echo 1) 2>/dev/null | head -1 )
  [ "$PARALLEL" -gt 4 ] 2>/dev/null && PARALLEL=4
fi
[[ "$PARALLEL" =~ ^[1-9][0-9]*$ ]] || { echo "--parallel verwacht een getal vanaf 1, niet '$PARALLEL'"; exit 2; }
[ "$PARALLEL" -gt "${#KEUZE[@]}" ] && PARALLEL=${#KEUZE[@]}

if [ "${#KEUZE[@]}" -eq 0 ] && [ -n "$DEEL" ] && [ -z "$SINDS" ]; then
  echo "  Deel $DEEL is leeg."; exit 0
fi
if [ "${#KEUZE[@]}" -eq 0 ]; then
  echo "  Niets te doen: geen enkele mutatie raakt wat sinds $SINDS veranderde."
  echo
  echo "${GEEL}Deelrun zonder mutaties — dit zegt niets over de volle tabel.${UIT}"
  exit 0
fi
echo "${GRIJS}  ${#KEUZE[@]} mutaties, $PARALLEL tegelijk${UIT}"

# ── De werkers ────────────────────────────────────────────────────
WERK="$(mktemp -d "${TMPDIR:-/tmp}/plmutate.XXXXXX")"
WERKERS=()
opruimen() {
  for p in "${WERKERS[@]}"; do kill "$p" 2>/dev/null; done
  wait 2>/dev/null
  for ((k=1; k<=PARALLEL; k++)); do
    [ -d "$WERK/w$k" ] && git -C "$REPO" worktree remove --force "$WERK/w$k" >/dev/null 2>&1
  done
  git -C "$REPO" worktree prune >/dev/null 2>&1
  rm -rf "$WERK"
}
trap 'opruimen; echo; echo "${GEEL}Afgebroken — de werkmap is niet aangeraakt.${UIT}"; exit 130' INT TERM

mkdir -p "$WERK/rij" "$WERK/uit"
for ((k=1; k<=PARALLEL; k++)); do
  git -C "$REPO" worktree add --detach --quiet "$WERK/w$k" HEAD || { echo "${ROOD}  git worktree add mislukte${UIT}"; opruimen; exit 2; }
done

# Eén test, met een grens (31-12-2026). Exit 75 is "de browser viel stil"
# (plbrowser.js), 124 en 137 zijn deze grens zelf. Dat is geen gevangen fout:
# er is niets gemeten. Eén keer over; lukt het dan weer niet, dan rood.
MAX_S=300
proef() {
  local map="$1" test="$2" code poging grens=()
  STIL=""
  command -v timeout >/dev/null && grens=(timeout --kill-after=10 "$MAX_S")
  for poging in 1 2; do
    ( cd "$map" && PL_STOP_BIJ_FOUT=1 "${grens[@]}" node "$test" >/dev/null 2>"$map/.stil" )
    code=$?
    case $code in 75|124|137) ;; *) rm -f "$map/.stil"; return $code ;; esac
    STIL="$STIL poging $poging: exit $code $(grep -h 'viel stil' "$map/.stil" | tail -1);"
  done
  rm -f "$map/.stil"
  return 75
}

# Eén mutatie in één worktree. Schrijft de uitslag naar $WERK/uit/<i>:
# regel 1 is gevangen/ontsnapt/overgeslagen, regel 2 de toelichting.
draai() {
  local w="$1" i="$2" regel="${MUTATIES[$2]}"
  local bestand zoek vervang test uit="$WERK/uit/$2" raak uitkomst
  bestand=$(veld "$regel" 0); zoek=$(veld "$regel" 1); vervang=$(veld "$regel" 2); test=$(veld "$regel" 3)
  if [ ! -f "$w/$bestand" ]; then printf 'overgeslagen\n%s bestaat niet\n' "$bestand" > "$uit.tmp"; mv "$uit.tmp" "$uit"; return; fi
  if [ ! -f "$w/public/$test" ]; then printf 'overgeslagen\n%s bestaat niet\n' "$test" > "$uit.tmp"; mv "$uit.tmp" "$uit"; return; fi

  # Vervangen met python: de zoektekst bevat regex-tekens en aanhalingstekens
  # die sed zouden laten struikelen. count=1 dwingt af dat het anker uniek
  # genoeg is; is het dat niet, dan moet de tabel scherper.
  raak=$(ZOEK="$zoek" VERVANG="$vervang" python3 - "$w/$bestand" <<'PY'
import os, sys
pad = sys.argv[1]
# \n in de tabel is een echte nieuwe regel: zo blijft elke mutatie op
# één tabelregel staan, ook als het anker meerdere regels moet omvatten
# om uniek te zijn.
zoek = os.environ['ZOEK'].replace('\\n', '\n')
vervang = os.environ['VERVANG'].replace('\\n', '\n')
bron = open(pad, encoding='utf8').read()
n = bron.count(zoek)
if n != 1:
    print(n); sys.exit(0)
open(pad, 'w', encoding='utf8').write(bron.replace(zoek, vervang, 1))
print(1)
PY
)
  if [ "$raak" != "1" ]; then
    git -C "$w" checkout --quiet -- "$bestand"
    printf 'overgeslagen\nanker %s× gevonden in %s (moet 1× zijn)\n' "$raak" "$bestand" > "$uit.tmp"; mv "$uit.tmp" "$uit"; return
  fi
  proef "$w/public" "$test"
  uitkomst=$?
  git -C "$w" checkout --quiet -- "$bestand"
  if [ $uitkomst -eq 75 ]; then printf 'overgeslagen\n%s viel twee keer stil: niet gemeten.%s\n' "$test" "$STIL" > "$uit.tmp"
  elif [ $uitkomst -ne 0 ]; then printf 'gevangen\n%s werd rood\n' "$test" > "$uit.tmp"
  else printf 'ontsnapt\n%s bleef groen — die test dekt dit niet\n' "$test" > "$uit.tmp"; fi
  mv "$uit.tmp" "$uit"
}

# Een werker loopt de rij af en claimt elke mutatie met mkdir: dat is atomair,
# dus twee werkers pakken nooit dezelfde. De trage (browserproeven) verdelen
# zich zo vanzelf.
werker() {
  local w="$1" i
  for i in "${KEUZE[@]}"; do
    mkdir "$WERK/rij/$i" 2>/dev/null || continue
    draai "$w" "$i"
  done
}
for ((k=1; k<=PARALLEL; k++)); do
  werker "$WERK/w$k" &
  WERKERS+=($!)
done

# ── Het verslag, in tabelvolgorde ─────────────────────────────────
gevangen=0; ontsnapt=0; overgeslagen=0
ONTSNAPT_LIJST=""
OVERGESLAGEN_LIJST=""
for i in "${KEUZE[@]}"; do
  while [ ! -f "$WERK/uit/$i" ]; do
    # Een werker die stierf laat zijn mutatie nooit af: niet eeuwig wachten.
    levend=0; for p in "${WERKERS[@]}"; do kill -0 "$p" 2>/dev/null && levend=1; done
    [ $levend -eq 0 ] && [ ! -f "$WERK/uit/$i" ] && { echo "${ROOD}  werkers gestopt vóór mutatie $i klaar was${UIT}"; opruimen; exit 2; }
    sleep 0.2
  done
  omschrijving=$(veld "${MUTATIES[$i]}" 4)
  { read -r soort; read -r uitleg; } < "$WERK/uit/$i"
  case "$soort" in
    gevangen)
      echo "${GROEN}  gevangen${UIT}      $omschrijving"
      echo "                ${GRIJS}$uitleg${UIT}"
      gevangen=$((gevangen+1)) ;;
    ontsnapt)
      echo "${ROOD}  ONTSNAPT${UIT}      $omschrijving"
      echo "                ${GRIJS}$uitleg${UIT}"
      ontsnapt=$((ontsnapt+1))
      ONTSNAPT_LIJST="$ONTSNAPT_LIJST\n    - $omschrijving ($(veld "${MUTATIES[$i]}" 3))" ;;
    *)
      echo "${GEEL}  OVERGESLAGEN${UIT}  $omschrijving"
      echo "                ${GRIJS}$uitleg${UIT}"
      overgeslagen=$((overgeslagen+1))
      OVERGESLAGEN_LIJST="$OVERGESLAGEN_LIJST\n    - $omschrijving ($uitleg)" ;;
  esac
done
wait
trap - INT TERM
opruimen

echo "─────────────────────────────────────────"
echo "$gevangen gevangen, $ontsnapt ontsnapt, $overgeslagen overgeslagen"

# Laatste zekerheid: de werkmap moet zijn zoals hij was.
if [ -n "$(git -C "$REPO" status --porcelain --untracked-files=no 2>/dev/null)" ]; then
  echo "${ROOD}  LET OP: de werkmap is niet schoon achtergelaten.${UIT}"
  git -C "$REPO" status --short
  exit 2
fi

# Een overgeslagen mutatie is precies het stille falen waar dit script tegen
# bestaat: het anker past niet meer, dus die fout wordt niet meer nagebouwd, en
# de regel eronder meldt vrolijk "gevangen" over alles wat er nog wél in stond.
# Vandaar exit 1 en niet een gele regel. Repareer het anker (een \n erbij maakt
# hem langer en dus unieker) of haal de mutatie weg met de reden erbij.
if [ $overgeslagen -gt 0 ]; then
  echo
  echo "${ROOD}Er is een mutatie niet uitgevoerd:${UIT}"
  printf "$OVERGESLAGEN_LIJST\n"
  echo
  echo "Een mutatie die niet meer past bouwt niets na. Zolang dit zo staat"
  echo "zegt \"alles gevangen\" minder dan het lijkt."
  echo
  exit 1
fi

if [ $ontsnapt -gt 0 ]; then
  echo
  echo "${ROOD}Er is een nagebouwde fout doorheen gekomen:${UIT}"
  printf "$ONTSNAPT_LIJST\n"
  echo
  echo "Dat is geen reden om de mutatie te schrappen. De test die groen bleef"
  echo "dekt minder dan zijn naam belooft — daar hoort een controle bij."
  echo
  exit 1
fi

if [ -n "$DEEL" ] && [ -z "$SINDS" ]; then
  echo "${GROEN}Elke nagebouwde fout in deel $DEEL is gevangen.${UIT}"
  echo "${GEEL}Deel $DEEL: ${#KEUZE[@]} mutaties. Alleen alle delen samen zijn de volle tabel.${UIT}"
elif [ -n "$SINDS" ]; then
  echo "${GROEN}Elke nagebouwde fout in deze deelrun is gevangen.${UIT}"
  echo "${GEEL}Deelrun: ${#KEUZE[@]} van ${#MUTATIES[@]}. De volle tabel draait in CI.${UIT}"
else
  echo "${GROEN}Elke nagebouwde fout is gevangen.${UIT}"
fi
echo
exit 0
