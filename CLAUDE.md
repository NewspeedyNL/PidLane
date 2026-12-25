# CLAUDE.md — werkregels voor deze repo

> Claude Code leest dit bestand automatisch bij elke sessie. Hier staan de
> **harde regels**: wat er moet gebeuren voordat er iets weggaat. De houding en
> de samenwerkingsafspraken staan in `PROJECT-INSTRUCTIES.md` (dat is de tekst
> in het instructieveld van het Claude-project). Bij verschil wint dit bestand,
> want dit is de kant die de code raakt.

## Oriëntatie — in deze volgorde

| bestand | waarvoor |
|---|---|
| GitHub-issues | **wat er nú openstaat** — gelabeld op soort, kant en ernst; dit is de enige stand van zaken |
| `PIDLANE.md` | architectuurkaart — §4 zegt in welk bestand iets zit zonder code te lezen |
| `PIDLANE-CONTRACT.md` | het ontwerp voor meetkwaliteit en sessiedekking (nog niet gebouwd) |
| `PIDLANE-ARCHIEF.md` | **waaróm iets stukging** — het hele oude §11 plus de afgehandelde bevindingen; niet standaard lezen, gericht in zoeken |
| `CHANGELOG-ARCHIEF.md` | bouw-changelog ouder dan vier weken; idem, gericht in zoeken |

Kortlopend werk hoort in een issue, niet in een document. `PIDLANE-WERK.md`
bestond daarvoor en is op 27-08-2026 opgeheven: het groeide tot 40 KB, en de
helft daarvan was verslag van ritten die al afgehandeld waren.

**Op 02-09-2026 bleek §11 datzelfde aan het doen** — 77 KB, met een tabel van
open issues erin. Die tabel noemde #65 als open terwijl hij die ochtend om
09:48 als duplicaat was gesloten, en miste #90 van 11:18: één dag, twee
fouten, in een lijst met de waarschuwing "twee lijsten van hetzelfde lopen uit
de pas" er drie regels boven. De regel is dus niet "beter bijhouden" maar
**geen tweede lijst**: de stand van zaken staat in de issues.

**En op 22-09-2026 was §11 alsnog 394 KB** — driekwart van `PIDLANE.md`. De
regel "twee weken oud gaat naar het archief" stond er, en werd niet gehaald;
tussen 02-09 en 22-09 groeide het hoofdstuk van 77 naar 394 KB. Daarom staat
het er nu niet meer: §11 is in zijn geheel naar `PIDLANE-ARCHIEF.md` gegaan en
de uitleg bij nieuwe bevindingen schrijf je daar meteen in, met een datumkop.
Een hoofdstuk dat je moet blijven opschonen wordt niet opgeschoond (#265).

Zoek gericht (`grep`, `sed -n`) in plaats van hele bestanden te laden.
Gemeten op 06-11-2026, na de derde changelogsnede. Op 16-10 stonden hier
getallen die binnen drie weken 20–55% te laag waren; meet opnieuw
(`wc -c`) voordat je erop vertrouwt:

| bestand | KB |
|---|---|
| `public/pidlane-testrun.js` | 832 |
| `PIDLANE-ARCHIEF.md` | 698 |
| `worker.js` | 398 |
| `public/pidlane.css` | 377 |
| `PIDLANE.md` | 209 |
| `public/index.html` | 207 |
| `CHANGELOG.md` | 160 |

**De vier weken van `CHANGELOG.md` zijn sinds 06-11-2026 een poort.** De
regel werd twee keer niet gehaald (363 KB op 16-10, 313 KB op 06-11).
`test-changelogsnede.js` wordt rood zodra het bestand meer dan zes weken
overspant; `node plsnede.js --schrijf` doet dan de snede. Dat is een eigen,
mechanische commit.

Weet je niet welke module?
Kijk eerst in §4 van `PIDLANE.md`. Een ruw testrun-verslag hoort ook niet heel
de sessie in: haal er `FOUT` en `LET OP` met hun blokkop uit, en plak dat.

## Vóór elke commit — lokaal smal, in CI breed (#265)

```
node --check <het bestand dat je aanraakte>
node public/test-<het onderwerp>.js
```

**Dat is genoeg om te committen.** De volledige reeks is het werk van CI, niet
van jou: `.github/workflows/tests.yml` draait `plcheck.sh`, de tegenproef
(`plmutate.sh`) en de sleutelscan als drie eigen jobs op elke PR. Die draaien
op een schone checkout en slaan nooit een stap over — een mens of een
taalmodel wel.

**Waarom dit sinds 22-09-2026 zo staat.** `plcheck.sh` duurt 37 seconden en
draait 128 tests, de browserproeven en 415 mutaties over werk dat vaak één
bestand raakt. Dat is niet fout, het is alleen op de verkeerde plek: het kost
elke sessie tijd en tokens aan een uitkomst die CI toch nog eens berekent. De
poort is niet weg, hij staat alleen waar hij hoort.

```
bash plcheck.sh .
```

**Draai hem lokaal wél** als je aan de bedrading, de modulevolgorde of de
`index.html` zelf zit, en vóórdat je een PR opent. Exit 0 blijft de norm; het
is alleen niet meer de prijs van elke commit.

**Raak je `pidlane.css` of een schermmodule aan, draai dan vóór de push ook
`bash plbrowser.sh .` en `bash plmutate.sh . --sinds origin/main`, en lees de
hele uitvoer** — niet `| tail`. Op 10-11-2026 stond "1 ontsnapt" boven de
laatste zes regels en ging de PR rood naar CI: een smallere chip maakte een
browserproef tandeloos, en dat zie je alleen met de browser erbij.

**Rood op GitHub: eerst die ene, dan pushen (26-12-2026).** Alle twaalf laatste
rode runs waren rood op de browserproeven, meestal door letters: elke machine
gebruikte zijn eigen systeemletter. De proeven laden nu de echte letters uit
`letters/`, dus lokaal en GitHub meten hetzelfde.
- Onderaan de log van een rood deel staat welke proef stuk is en hoe je alleen
  die overdoet: `cd public && node bproef-<naam>.js`.
- Push je de reparatie, dan draait de tegenproef alleen nog wat sinds de laatste
  groene tegenproef op die PR veranderde (`bepaalSinds` in `kort-besluit.js`),
  zonder label. `plcheck` en de browserproeven draaien altijd helemaal: een
  reparatie op scherm A kan scherm B breken. Op `main` is alles vol.
- *Re-run failed jobs* op GitHub doet dezelfde commit over: alleen zinnig bij een
  hapering, niet na een reparatie.

**Een vraag die een rit moet beantwoorden is een ritvraag (sinds 06-12-2026).**
Meetopdrachten, meetcoach, meetkamer, `CAMPAGNE` en de begeleide rit zijn weg.
De app neemt elke beheerdersrit op (`pidlane-ritverslag.js`) en stuurt hem naar
`POST /rit/verslag`; de Worker legt elke vraag uit `RITVRAGEN` in `worker.js`
eronder en bewaart het antwoord. Er valt niets te starten en niets te keuren.

- **Een vraag erbij is een regel in `RITVRAGEN`** met een `beoordeel(verslag)`
  die `beantwoord`, `tegenbewijs`, `niet-gezien` of `beoordelen` zegt, plus een
  toets in `test-ritvragen.js`. Heeft hij iets nodig wat je niet vanzelf doet,
  dan krijgt hij een `verzoek`: de app vraagt dat één keer per rit, bij
  stilstand.
- **Ontbreekt er iets in het verslag** (een maat, een gebeurtenis), dan hoort
  het in de module die het weet, via `PLRitverslag.gebeurtenis()` of een naam
  in `MATEN` — niet in een tweede verzamelaar.
- De stand staat in beheer.html → Ritvragen. Het ruwe verslag blijft 30 dagen
  in R2 (nachtronde `ritOpruimen`); de antwoorden in D1 blijven.

**Blok 5 draait in CI, niet meer in de app.** `PROEVEN_B5` in
`pidlane-proeven.js` blijft, en `bproef-blok5.js` draait hem op elke PR in de
échte app: een FOUT is rood, LET OP niet. Wat op 06-12-2026 al rood stond
staat bij naam in `BEKEND_ROOD` (#778); repareer je er een, haal hem daar weg. Een entry erbij is welkom bij een
bevinding die de app zonder auto kan nagaan, maar **niet meer verplicht bij
elke oplevering**. Elke entry draagt `issue`, `naam`, `waarom` en `proef`;
schrijf geen opsomming van wat erbij kwam (dat is een vraag voor `git log`).
`test-blok5lijst.js` bewaakt de vorm van de lijst.

## Als je aan tests werkt

```
bash plmutate.sh . --sinds origin/main    # lokaal: alleen wat je branch raakte
bash plmutate.sh .                        # de volle tabel, zoals CI hem draait
```

Geen commit-poort — `plcheck.sh` blijft dat. Dit is de vraag eronder: *stelt
die poort iets voor?* Het script zet elke nagebouwde fout uit zijn tabel één
voor één in de bron, draait telkens de test die daarvan rood hoort te worden, en zet het
bestand terug. Exit 0 = alles gevangen. Exit 1 = er kwam er een doorheen, en
dan dekt die test minder dan zijn naam belooft.

Draai hem als je een test toevoegt of verbouwt, en als je wilt weten of een
groene reeks nog iets betekent. Lokaal is `--sinds origin/main` genoeg: dan
draaien alleen de mutaties op bestanden en tests die je branch raakte, plus de
tabelregels die erbij kwamen. De volle tabel draait in CI als eigen job, dus
vergeten kan niet. Een deelrun zegt dat in zijn laatste regel; lees hem niet
als volle run, want een wijziging in bestand A kan een test op B stil breken.

Hij werkt in een eigen `git worktree` per werker (`--parallel N`, standaard
het aantal kernen tot 4) en raakt je werkmap dus niet aan. Hij weigert wel op
niet-vastgelegde wijzigingen: een worktree is HEAD, dus je zou de vorige versie
toetsen. Sinds 29-09-2026; daarvóór duurde de volle tabel (732 mutaties) zo'n
16 minuten, waarvan 13 op de 49 mutaties met een browserproef.

**Verandert er gedrag dat in de tabel staat, dan verandert de mutatie mee.**
Een anker dat niet meer past bouwt niets na, en dat is óók exit 1 — met de
naam van de mutatie erbij. Repareer het anker (er een regel bij nemen met `\n`
maakt hem langer en dus unieker) of haal de mutatie weg met de reden erbij.
Nieuwe mutatie? Neem een fout die je écht had kunnen maken. De vraag is niet
"kan ik dit stukmaken" maar "welke stille fout hoort gevangen te worden".

**Nagemeten op 02-09-2026, en dat is de reden dat dit script bestaat.** Vier
plausibele fouten in de meetketen — een off-by-one in de header-echo van
`parsePID`, de harde fysieke limiet uitgezet, de `NO DATA`-poort van de
waakronde open, en het oordeel over onbekende sensoren omgedraaid — en
`plcheck.sh` meldde `65 stuks, allemaal exit 0` met *"Alles goed — veilig om te
committen"* eronder. Elke push naar `main` is deployen. De uitleg staat in
`PIDLANE-ARCHIEF.md`.

## Als iets een draaiende app nodig heeft

```
bash plbrowser.sh .
```

Start de **echte** `index.html` in Chromium en draait de `bproef-*.js`-reeks
ertegenaan. Geen npm, geen Playwright, geen buildstap: node praat rechtstreeks
met het debugprotocol. Geen Chromium op dit toestel? Dan slaat hij over met
exit 0 en zegt erbij dat er niets gemeten is. In CI draait hij als eigen job,
en daar is overslaan een fout — anders gaat "overgeslagen" stilletijk "goed"
betekenen.

**Waarom dit er is, gemeten op 03-09-2026.** Er stonden 22 issues open.
Vijftien daarvan hadden geen auto nodig maar een dráaiende app, en die was er
alleen tijdens een rit. Daardoor stond een te kort afgekapt tekstlabel (#95)
in dezelfde wachtrij als een vraag die echt een motor nodig heeft (#20).

De reden dat het zo gegroeid was staat in `test-schermranden.js`: *"lukt hier
niet zonder de hele app-boot na te bouwen"*. Dat klopte niet. De boot hoeft
niet nagebouwd te worden, hij kan gewoon draaien — alle 57 modules, alle
kernobjecten, 146 PIDs, nul fouten, in vijftien seconden. Wat het tegenhield
was één regel in de `<head>`: de stylesheet van Google Fonts. Een `<script>`
wacht op openstaande CSS, en die CSS kwam zonder internet nooit.

**De werkregel die daarmee verandert.** "Kan iets alleen in de auto getoetst
worden, dan is het een vraag voor een rit" stond er al, en is de goede
regel — maar hij werd op alles toegepast. Voortaan:

| de vraag gaat over | waar hij thuishoort |
|---|---|
| een functie los | `test-*.js` (node) |
| de koppeling tussen modules, de DOM, de opstartvolgorde | `bproef-*.js` (browser) |
| wat een echte ECU of een volle bus doet | een ritvraag in `RITVRAGEN` (`worker.js`) |

Naar een ritvraag verhuizen is dus een **besluit met een reden**, geen
restcategorie. Staat er "wachten op een rit" bij een issue, dan hoort erbij
waarom een browserproef het niet kan.

**Wat een browserproef níét is.** Er zit geen auto achter. De nep-adapter
vervangt `_sendBTOnce()` — het laagste punt waar één commando één antwoord
krijgt — zodat alles erboven (`sendBT` met zijn herhaalgedrag, `sendCmd` met
`PLBus.note()` en `trackBtQuality()`) échte code blijft. De antwoorden komen
bij voorkeur uit een echt testrunverslag: daar staat elke TX met zijn RX in.
Wat een bus onder belasting doet blijft een vraag voor een rit.

Dezelfde regel als bij de andere tests geldt hier dubbel: **een proef zonder
tegenproef telt niet.** `bproef-meetketen.js` is nagemeten door laag 1 uit te
zetten; hij wordt dan rood met de gemeten waarde erbij.

## Branch, PR, deploy

- Werk op een eigen branch. Nooit rechtstreeks naar `main`, nooit force-pushen.
- **Snijd elke nieuwe branch van de huidige `main`**, niet van waar je toevallig
  stond: `git fetch origin main && git checkout -B <naam> origin/main`. Een
  branch waarvan de PR al samengevoegd is, is klaar — daar komt geen tweede PR
  op. Stapelen levert een PR op die commits toont die al lang live staan, en dat
  is precies hoe #80 er compleet uitzag terwijl hij het niet was.
- **De conflicten in `PIDLANE.md` en `CHANGELOG.md` lossen zichzelf op.**
  `.gitattributes` zet die twee op `merge=union`: bij een botsing bewaart git
  beide kanten in plaats van te stoppen. Gemeten op 10-09-2026 was dat zes van
  de zeven inhaalmerges van die week — altijd hetzelfde blok bovenaan, altijd
  dezelfde oplossing. Twee dingen horen erbij:

  - **Union geldt alleen voor proza.** Op code zou een botsing stil een regel
    verdubbelen. Botst `plmutate.sh` of een `.js`, dan is dat handwerk, en dat
    hoort zo. `public/test-gitattributes.js` bewaakt die grens.
  - **Lees na een inhaalmerge de diff van die twee bestanden.** Union verliest
    nooit tekst maar kan hem verdubbelen; raakten beide takken dezelfde alinea,
    dan staat die er nu twee keer.
  - **De tak moet `.gitattributes` zélf hebben.** Git leest de attributen uit
    de werkmap waarin hij samenvoegt, niet uit wat er binnenkomt. Nagemeten op
    10-09-2026 tegen PR #173: dezelfde twee takken, `PIDLANE.md` botst niet
    vanuit de tak die het bestand heeft en botst wél vanuit de tak die het niet
    heeft. Een tak van vóór 10-09 botst dus nog één keer; daarna niet meer.
- **Inhalen doe je met `node plinhaal.js`, niet met `git merge`** (08-10-2026).
  Hij haalt `origin/main` binnen en lost een botsing zelf op als beide
  takken op dezelfde plek alleen regels *toevoegden* — onderaan de tabel in
  `plmutate.sh`, bovenaan `PROEVEN_B5`. Dat was 9 van de 11 botsende
  inhaalmerges sinds 01-09, en de handmatige oplossing ging daar één keer
  mis (#154/#155: twee blok 5-proeven aan elkaar geplakt). Veranderden beide
  kanten hetzelfde stuk, dan blijft dat handwerk en zegt hij welk bestand.
  Hij commit niet: draai je test en commit dan zelf.

  **Twee gewoontes die botsingen voorkomen in plaats van oplossen:**
  - Een nieuwe mutatie gaat **bij zijn onderwerp** in `plmutate.sh` — onder
    de mutaties van hetzelfde bestand of dezelfde test — en niet onderaan.
    Onderaan schrijft iedereen, dus daar botst iedereen.
  - **Haal main binnen vlak vóór je de PR opent**, niet pas als GitHub het
    conflict meldt. Een PR die al bij is, botst alleen nog met wat er
    daarna landt.
- Open pas een PR als het werk af is en `plcheck.sh` groen staat.
- **Automerge is opt-in sinds 03-09-2026: het label `klaar`.** Zonder dat
  label wordt er niets samengevoegd, hoe groen de gate ook staat. `klaar`
  betekent één ding: **dit werk is af en álles staat gepusht.** Wie het label
  zet, zegt dat.

  **Claude zet dat label niet uit zichzelf — besluit 17-09-2026.** Dit is de
  enige rem tussen "de gate staat groen" en een deploy naar 100% van het
  verkeer, en een rem hoort bij een andere partij dan degene die het werk
  deed. Zet ik hem zelf, dan staat er weer niemand tussen de merge en de
  klant — precies de toestand die op 03-09 gemeten werd en die deze omkering
  moest wegnemen. De uitzondering is even smal als de regel: zeg je in díé
  sessie dat dit werk af is, dan mag ik hem zetten. Niet op grond van een
  eerdere keer, en niet omdat de testrun groen staat.

  | label | betekenis |
  |---|---|
  | `klaar` | af en gepusht — samenvoegen zodra *Tests* groen is |
  | `handmatig` | hard veto, wint van `klaar` |
  | `kort` | tegenproef alleen over wat de PR raakt (`kort-besluit.js`); vol bij workflow, `worker.js`, `index.html`, css of testgereedschap |
  | (geen label) | blijft liggen; de workflow zegt dat op de PR |

  Een draft blijft ook liggen, en een PR uit een fork wordt nooit door de bot
  samengevoegd.

  **Waarom omgekeerd, nagemeten op 03-09-2026 over 56 samengevoegde PR's.**
  De mediaan van openen tot samenvoegen was **29 seconden**; 43 ervan gingen
  binnen 40 seconden, de snelste in 9. Er was dus geen moment waarop iemand
  kon ingrijpen — en elke merge is hier een deploy naar 100% van het verkeer.
  Daar bovenop volgde er **14 keer binnen twee uur nóg een PR op dezelfde
  branch** (`rico-test` zes keer, `testrun-log-prep` vier keer, met gaten van
  12 en 17 minuten). Deels legitiem nieuw werk, maar PR #80 hieronder is
  dezelfde vorm en dat was het niet.

  **PR #80, 01-09-2026.** Geopend om 20:52:56, gemerged om 20:53:08: twaalf
  seconden, op één van de twee commits. De titel was die van de eerste commit,
  en dat is precies wat het zo makkelijk maakt om te missen — de PR zag er
  compleet uit. Testrun 6.0 bleef achter op de branch terwijl `main` op 5.9
  stond, en de deploy die eruit volgde bevatte alleen een bijgewerkte
  `PIDLANE.md`.

  Daar stond tot 03-09 een gedragsregel onder — *"af, groen, gepusht, dán pas
  de PR"* — en die regel is goed. Maar hij draaide op oplettendheid, en dat
  ging te vaak mis. Nu is het een mechanisme: geen label, geen merge.
- **De basis mag niet zijn opgeschoven.** Een testrun op een PR toetst je
  branch samengevoegd met `main` *zoals `main` toen was*. Landt er daarna iets
  anders, dan is die groene vlag verlopen. De workflow blokkeert daarop —
  **en haalt de basis sinds 18-09-2026 zelf binnen** (#238). Die push start wél
  een testrun, want hij gaat met een token van een GitHub App en niet met
  `GITHUB_TOKEN`. Alleen als dat binnenhalen mislukt (meestal een conflict, of
  er is intussen gepusht) vraagt hij je om **Update branch**.

  Tot die datum stond hier dat hij dat met opzet niet deed, en die reden was
  goed: met `GITHUB_TOKEN` krijg je een bijgewerkte branch die nooit getoetst
  wordt. De reden is weg, niet de zorg — vandaar het App-token.
- **Het besluit staat in `automerge-besluit.js`, niet in de YAML.** Als inline
  script was het niet te toetsen, en een fout daar merk je pas als er iets
  verkeerds live staat. `public/test-automerge.js` voert de echte functie uit;
  vier mutaties in `plmutate.sh` houden hem scherp. Verandert de strategie, dan
  verandert die test mee — en de tabel hierboven.
- **Een automerge leverde géén Tests-run op `main`, en dat is sinds 18-09-2026
  opgelost.** Nagemeten op 03-09-2026: GitHub start geen workflows voor pushes
  die met de standaard `GITHUB_TOKEN` gedaan zijn (de rem tegen oneindige
  lussen). PR #120 werd door een mens gemerged en gaf run 173; #121 ging via
  automerge en gaf niets.

  De workflow draait nu op een App-token, en zo'n push heeft die rem niet — dus
  een automerge start wél *Tests* op `main`. Cloudflare Workers Builds is een
  aparte integratie en deployt sowieso.

  De dekking leunde daarvóór volledig op de PR-run plus de achterstand-poort,
  en dat was geen gat: de PR-run toetst het samenvoegresultaat. Het verschil is
  dat de Actions-pagina nu ook zegt wat er op `main` staat.
- **Elke push naar `main` die code raakt is deployen.** Cloudflare Workers
  Builds bouwt en draait `wrangler deploy`; die deployment krijgt meteen 100%
  van het verkeer. Er zit geen mens tussen die merge en de klant — dat is de
  reden dat de gate vóór de push groen moet zijn. Geldt ook voor een directe
  commit op `main` (bijvoorbeeld via de webeditor), niet alleen voor een merge.

  **"Die code raakt" is sinds 17-09-2026 een echte voorwaarde.** De build watch
  paths staan op Include `*`, Exclude `*.md`, dus een commit die alleen
  `PIDLANE.md`, `CHANGELOG.md` of dit bestand raakt bouwt niet en deployt niet.
  Dat is hier ruwweg de helft van de commits. Reken er niet omgekeerd op: een
  PR die proza én code draagt is één commit op `main` die wél deployt.

  **Een push naar een branch bouwt wél, maar deployt niet.** Workers Builds
  draait op élke branch, met sinds 17-09 dezelfde `*.md`-uitzondering. Maar
  zo'n build wordt geen deployment. Nagemeten op 28-08-2026: zeven builds
  sinds middernacht, vier deployments, en die vier vallen exact samen met de
  vier keer dat er iets op `main` kwam.

  **Dat branch-builds aanstaan is geen restje — de preview-bron (#242) hangt
  eraan.** Het adres in `bron_preview` is de preview-URL die Cloudflare bij
  een branch-build neerzet. Zet je *Builds for non-production branches* uit,
  dan komt er voor een nieuwe tak geen adres meer en is "een tak rijden zonder
  deploy" er niet meer — zonder dat er ergens iets rood wordt. Dat is op 17-09
  bijna gebeurd: het vinkje ging uit om bouwtijd te besparen, een halve dag
  nadat #242 gemerged was. De besparing zit in de `*.md`-exclude hierboven;
  dit vinkje is de prijs van de preview en die is betaald.

  **Waar dit twee keer misging** (#35, gesloten): de Cloudflare-bot zet onder
  elke PR "✅ Deployment successful", óók voor een branch-build die nooit
  verkeer heeft gezien. Die tekst is een bouwstatus, geen bewijs dat er iets
  live staat. Ik las hem als het laatste, concludeerde dat branches
  rechtstreeks naar productie gingen, en herschreef deze regel — twee keer,
  in de verkeerde richting. De regel die er stond klopte gewoon.

  De les is niet de uitkomst maar de vorm: **een geruststellende of
  alarmerende melding van een bot is een waarneming, geen conclusie.** Zoek de
  bron op — hier: Deployments → View all deployments — vóórdat je een werkregel
  omgooit. Dat kostte hier drie PR's aan documentatie die niets verbeterde.

  De instelling die dit bepaalt staat overigens níét in deze repo maar in
  Cloudflare → Workers → `pidlane-proxy` → Settings → Builds. Verandert daar
  iets, dan is dat hier onzichtbaar; bij twijfel kijk je het na met dezelfde
  Deployments-lijst.
- Bij tegoed- of API-wijzigingen moeten `worker.js` en `public/` in **dezelfde**
  push mee. Loopt de een voor, dan draait er even een versie waarin niemand
  betaalt of juist dubbel.

## Codeafspraken

- **Nederlands**: commentaar, commitberichten, PR-titels, UI-teksten, changelog.
- Commitbericht = één regel die zegt wat er inhoudelijk veranderde, niet welk
  bestand. Stijl: `Testrun 4.9: blok 14 meet de rit, blok 13 meldt de omstandigheden`.
- **Hoogstens drie regels, de attributie niet meegeteld** (#265). Eén
  onderwerpregel, en alleen als het echt nodig is twee regels waarom. Een
  commitbericht dat een alinea nodig heeft, beschrijft werk dat in twee
  commits hoorde — of uitleg die in `PIDLANE-ARCHIEF.md` thuishoort, waar hij
  ook terug te vinden is. `git log --oneline` moet leesbaar blijven.
- Bouw-changelog bovenaan `CHANGELOG.md` bijwerken (niet meer in `index.html`
  zelf sinds 28-08-2026: die tekst veranderde bij elke oplevering mee terwijl
  `build-apk.yml` op elke wijziging aan `index.html` een Android-build start).
- **Mechanisch en inhoudelijk wijzigen nooit in dezelfde commit.** Hernoemen,
  verplaatsen en herindelen is een eigen commit, los van gedragswijziging.
- Geen stille `catch`-blokken. Een fout die niemand ziet, is de fout die maanden
  blijft staan — zie §19 van `PIDLANE.md` (626 stille catches).
- Geen buildstap, geen frameworks, geen `src/`-map. Onderhoudslast is een harde
  ontwerprandvoorwaarde: dit is een soloproject naast een baan.
- **Raak je een knop, menuregel of venster aan dat in de handleiding staat, pas dan
  `public/pidlane-help-inhoud.js` in dezelfde commit aan.** `test-help.js` vangt een
  hernoemd anker of knoplabel; wat een knop *doet* ziet hij niet — dat lees je na.
  Zet daarna `gecontroleerd` op de datum en de versie. Geen prijzen in die tekst.
- Eén ding heeft één betekenis. Een class, een vlag of een element met twee
  rollen is hier al drie keer een bug geweest.

## worker.js is zijn eigen bron

Het bestand ziet eruit als build-uitvoer, maar de esbuild-invoer bestaat niet
meer en komt niet terug. Bewerk hem rechtstreeks.

- Elke top-level `function X` krijgt `__name(X, "X");` erachter — dat is wat er
  in een Cloudflare-stacktrace terechtkomt.
- Niet opnieuw bundelen: dat herschrijft het hele bestand, maakt de diff
  onleesbaar en gooit het Nederlandse commentaar weg. Dat commentaar is hier de
  dure helft.
- Geen lokale `wrangler`, geen secrets in de repo. Secrets gaan via het
  Cloudflare-dashboard.

## Privacy — de regel die niet buigt

Een VIN is via het RDW herleidbaar tot een persoon. Hij gaat **nooit ruw** de
telefoon uit: beide uitgaande paden lopen via `_vlVinPseudoniem()`
(`SHA-256(zout + VIN)`, eerste 16 hextekens). Zie §7 van `PIDLANE.md`.

Dit is **pseudonimisering, geen anonimisering** — het zout staat in clientcode.
Noem het in gebruikersteksten dus nooit "anoniem"; `test-toestemmingstekst.js`
bewaakt dat. Verandert de verwerking, dan verandert de toestemmingstekst mee, en
dan is een eerder gegeven akkoord niet meer geldig.

## Tests

- Een controle zonder tegenproef telt niet. Bouw de fout na en laat zien dat de
  test dán rood wordt; anders weet je alleen dat hij groen kán staan. Staat de
  fout in `plmutate.sh`, dan blijft die tegenproef ook draaien als jij er niet
  meer aan denkt.
- **Een test laadt zijn onderwerp, hij schrijft het niet over.** Lees de echte
  functie in met `vm` of `new Function` en knip erop met een anker dat de test
  laat stoppen als het verdwijnt. Een test met een eigen kopie van de logica
  kan per definitie niet rood worden — en de kopie loopt uit de pas zonder dat
  iemand het ziet. `test-healthgate.js` stond maanden groen op een
  `healthUitProfiel()` met twee parameters die een object teruggaf, terwijl de
  app er één heeft en `true`/`false` geeft.
- **Verzin geen tabellen die de app ook heeft.** `test-waakronde.js` rekende
  met `HARD={'0105':{min:-20,max:130}}` en bewees daarmee dat 215 °C koelwater
  een bevinding is. Echt staat `PID_HARD_LIMITS['0105']` op −40…215, en méér
  dan 215 komt er uit één byte niet uit: het bewijs ging over een geval dat
  niet bestaat. Laad `pidlane-data.js`; dan toets je de tabel meteen mee.
- **De toets moet onderscheiden, niet alleen kloppen.** Op de echte bron
  richten is niet genoeg. `antwoordHerkend('0105','NO DATA')` zegt niets over
  de tekstpoort — in "NO DATA" zit toch al geen geldige header, dus de
  controle eronder keurt hem hoe dan ook af. Pas `'SEARCHING...41055A'` en
  `'41055A STOPPED'` laten zien of die poort werkelijk iets doet. Vraag bij
  elke toets: welke fout zou hier rood worden, en welke glipt erdoor?
- Blok 5 toetst **gedrag**, geen broncode. Broncode lezen mag alleen waar een
  gedragstest onmogelijk is, en dan met de reden erbij.
- Een test die altijd rood staat wordt genegeerd. Ontbreken de voorwaarden
  (niet verbonden, pagina onzichtbaar), dan is dat LET OP, geen FOUT.
- "Niet geladen" in blok 5 is twee keer de HTTP-cache geweest. Eerst herladen,
  dan concluderen.

## Documentatie bijwerken hoort bij het werk

In dezelfde PR:

- **`PIDLANE-ARCHIEF.md`** — de uitleg bij bevindingen die blijven staan, ook
  die je níét gerepareerd hebt: waarom het stukging, wat er al geprobeerd is,
  welke conclusie achteraf fout bleek. Bovenaan, met een datumkop. **Geen
  stand van zaken en geen lijst van open punten** — die staat in de issues.
- **`PIDLANE.md`** alleen bij een structuur-, contract- of
  architectuurwijziging. Hij is de kaart en niet het logboek; sinds 22-09-2026
  staat er geen bevindingenhoofdstuk meer in (#265).
- Verplaatsen tussen die twee is een eigen commit: dat is mechanisch werk, en
  dat gaat hier nooit samen met een gedragswijziging.
- **Een GitHub-issue** voor wat af te ronden valt: een fix die nog getoetst moet
  worden, een vraag die alleen tijdens een rit te beantwoorden is.
- Een eerdere conclusie die fout blijkt, wordt **herzien vastgelegd, niet
  weggepoetst**. De `ATI`-vergissing (§1) is bewaard omdat de fout leerzamer is
  dan de correctie.

## Wat je niet doet

- Bugs die je onderweg vindt: **vastleggen in `PIDLANE-ARCHIEF.md` of als issue,
  niet in dezelfde sessie repareren** — tenzij er expliciet om gevraagd wordt.
  Eén onderwerp per PR.
- Geen bestanden verwijderen, hernoemen of verplaatsen zonder te vragen.
- Geen "opruimacties" of stijlrefactors erbij die niemand gevraagd heeft.
- Niets live zetten wat niet getoetst is. Kan iets alleen in de auto getoetst
  worden, dan is het een ritvraag in `RITVRAGEN`, geen aanname in de code.
