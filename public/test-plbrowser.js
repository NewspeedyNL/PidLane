// ══════════════════════════════════════════════════════════════════
// test-plbrowser.js — vindt plbrowser.js Chromium op een nieuw Playwright-pad?
// ──────────────────────────────────────────────────────────────────
// Op 23-10-2026 zocht vindChromium() alleen in chromium-1194, terwijl het
// image chromium-1243 had: elke browserproef sloeg lokaal over met "geen
// Chromium". Dit bouwt een nep-map met twee versies en laadt de echte
// functie; PLAYWRIGHT_BROWSERS_PATH wijst ernaar.
//
// Draaien vanuit public/:  node test-plbrowser.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

let fouten = 0;
function eis(waar, wat, extra) {
  if (waar) { console.log('  ok   ' + wat); return; }
  fouten++;
  console.log('  FOUT ' + wat + (extra ? '\n       ' + extra : ''));
}

const basis = fs.mkdtempSync(path.join(os.tmpdir(), 'plbrowser-'));
const maak = (...d) => { const p = path.join(basis, ...d); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, ''); return p; };
const oud = maak('chromium-1194', 'chrome-linux', 'chrome');
const nieuw = maak('chromium-1243', 'chrome-linux64', 'chrome');
maak('chromium_headless_shell-1243', 'chrome-headless-shell-linux64', 'chrome-headless-shell');
fs.mkdirSync(path.join(basis, 'chromium-999', 'chrome-linux64'), { recursive: true }); // map zonder binary

delete process.env.PL_CHROME;
process.env.PLAYWRIGHT_BROWSERS_PATH = basis;
const { vindChromium, playwrightPaden, protocol, chromeWeg, STIL_EXIT } = require(path.join(__dirname, '..', 'plbrowser.js'));

const paden = playwrightPaden(basis);
eis(paden.indexOf(nieuw) >= 0 && paden.indexOf(oud) > paden.indexOf(nieuw), 'beide versies gevonden, de nieuwste eerst', paden.join('\n       '));
eis(!paden.some((p) => /headless_shell/.test(p)), 'de headless shell telt niet als Chromium');
eis(vindChromium() === nieuw, 'vindChromium kiest chromium-1243 (chrome-linux64)', vindChromium());
fs.unlinkSync(nieuw);
eis(vindChromium() === oud, 'zonder 1243 valt hij terug op 1194 (chrome-linux)', vindChromium());
eis(playwrightPaden(path.join(basis, 'bestaat-niet')).length === 0, 'een ontbrekende map geeft een lege lijst, geen fout');

// ── Een stille Chromium houdt niets vast (31-12-2026, #834) ──
const { spawn, spawnSync } = require('child_process');
const slaap = (ms) => new Promise((r) => setTimeout(r, ms));
const lijn = () => Object.assign(new EventTarget(), { uit: [], send(t) { this.uit.push(JSON.parse(t)); } });
(async () => {
  let gezegd = [];
  let s = lijn(), P = protocol(s, 60, (w) => gezegd.push(w));
  let kreeg = null;
  P.stuur('Page.enable', null, 'S').then((m) => { kreeg = m; });
  eis(s.uit[0].method === 'Page.enable' && s.uit[0].sessionId === 'S' && P.bericht({ id: s.uit[0].id, result: 1 }), 'een antwoord komt bij zijn eigen opdracht');
  await slaap(120);
  eis(kreeg && kreeg.result === 1 && gezegd.length === 0, 'beantwoord: de grens gaat daarna niet alsnog af', gezegd.join());
  P.stuur('Runtime.evaluate'); P.stuur('Runtime.evaluate');
  await slaap(120);
  eis(gezegd.length === 1 && /geen antwoord op Runtime.evaluate/.test(gezegd[0]), 'geen antwoord: één keer gemeld, met welke opdracht', gezegd.join(' | '));

  gezegd = []; s = lijn(); P = protocol(s, 5000, (w) => gezegd.push(w));
  P.stuur('Page.navigate'); s.dispatchEvent(new Event('close'));
  eis(/viel weg/.test(gezegd[0] || ''), 'verbinding weg: meteen gemeld, niet na de hele wachttijd');
  gezegd = []; s = lijn(); P = protocol(s, 5000, (w) => gezegd.push(w));
  P.stuur('Page.navigate'); P.bericht({ method: 'Inspector.targetCrashed' });
  eis(/gecrasht/.test(gezegd[0] || ''), 'pagina gecrasht: meteen gemeld');
  gezegd = []; s = lijn(); P = protocol(s, 60, (w) => gezegd.push(w));
  P.stuur('Page.navigate'); P.dicht(); s.dispatchEvent(new Event('close')); await slaap(120);
  eis(gezegd.length === 0, 'netjes gestopt: geen melding', gezegd.join());

  const doof = spawn(process.execPath, ['-e', "process.on('SIGTERM',()=>{}); console.log('ja'); setInterval(()=>{},1000)"], { stdio: ['ignore', 'pipe', 'ignore'] });
  await new Promise((r) => doof.stdout.once('data', r));
  await Promise.race([chromeWeg(doof, 200), slaap(3000)]);
  eis(doof.signalCode === 'SIGKILL', 'een proces dat SIGTERM negeert gaat toch weg', String(doof.signalCode));
  if (doof.signalCode === null) doof.kill('SIGKILL');

  // Hoe een proef ook eindigt, zijn browser gaat mee (#835). Een nep-Chromium
  // schrijft zijn pid op, start een kind en blijft staan.
  const nep = path.join(basis, 'nep-chrome'), pids = path.join(basis, 'pids');
  fs.writeFileSync(nep, '#!/usr/bin/env bash\n[ -n "$NEP_TRAAG" ] && trap "" TERM   # sluit niet meteen af\nsleep 60 &\necho "$$ $!" >> ' + JSON.stringify(pids) + '\nwait\n', { mode: 0o755 });
  const leeft = (p) => { try { process.kill(p, 0); return !/^State:\s+Z/m.test(fs.existsSync('/proc/' + p + '/status') ? fs.readFileSync('/proc/' + p + '/status', 'utf8') : ''); } catch (e) { return false; } };
  const einde = async (naam, code, traag) => {
    fs.writeFileSync(pids, '');
    const r = spawnSync(process.execPath, ['-e', `const { startApp } = require(${JSON.stringify(path.join(__dirname, '..', 'plbrowser.js'))}), fs = require('fs');
      const start = () => { startApp({ root: ${JSON.stringify(__dirname)} }).catch(() => {}); };
      start(); const k = setInterval(() => { if (!fs.readFileSync(${JSON.stringify(pids)}, 'utf8').includes('\\n')) return; clearInterval(k); ${code} }, 50); setTimeout(() => {}, 15000);`],
    { env: { ...process.env, PL_CHROME: nep, PL_STOP_BIJ_FOUT: '1', NEP_TRAAG: traag || '', TMPDIR: basis }, timeout: 12000, killSignal: 'SIGKILL' });
    await slaap(200);
    const regels = fs.readFileSync(pids, 'utf8').trim().split('\n'), over = regels.join(' ').split(' ').map(Number).filter(leeft);
    eis(regels.length === 1 && regels[0] !== '' && over.length === 0 && r.status !== null, naam, JSON.stringify({ gestart: regels.length, over: over.length, exit: r.status }));
    over.forEach((p) => process.kill(p, 'SIGKILL'));
  };
  await einde('een proef die eindigt zonder stop() laat geen browser achter', 'process.exit(1);');
  await einde('een afgebroken proef (SIGTERM) laat geen browser achter', "process.kill(process.pid, 'SIGTERM');");
  await einde('na de eerste FOUT start er geen browser meer bij', "console.log('  FOUT nep'); start();", '1');

  // plmutate.sh: de echte proef(), met tests die stilvallen, hangen of rood zijn.
  const sh = fs.readFileSync(path.join(__dirname, '..', 'plmutate.sh'), 'utf8');
  const van = sh.indexOf('proef() {'), tot = sh.indexOf('\n}\n', van);
  if (van < 0 || tot < 0) { console.log('  FOUT proef() niet gevonden in plmutate.sh'); process.exit(1); }
  const teller = path.join(basis, 'teller');
  const draai = (code) => {
    fs.writeFileSync(teller, ''); fs.writeFileSync(path.join(basis, 't.js'), "require('fs').appendFileSync(" + JSON.stringify(teller) + ", 'x');" + code);
    const r = spawnSync('bash', ['-c', 'MAX_S=1\n' + sh.slice(van, tot + 3) + 'proef "$1" t.js', '_', basis]);
    return r.status + '/' + fs.readFileSync(teller, 'utf8').length;
  };
  eis(draai('process.exit(1)') === '1/1', 'een rode test telt meteen als gevangen');
  eis(draai('') === '0/1', 'een groene test blijft ontsnapt');
  eis(draai('process.exit(' + STIL_EXIT + ')') === '75/2', 'browser stil: één keer over, en dan niet als gevangen');
  eis(draai("if(require('fs').readFileSync(" + JSON.stringify(teller) + ",'utf8').length<2) process.exit(75); process.exit(1)") === '1/2', 'de tweede keer wel gemeten: die uitslag telt');
  if (spawnSync('bash', ['-c', 'command -v timeout']).status === 0) eis(draai('setInterval(()=>{},1000)') === '75/2', 'een test die hangt wordt afgebroken en telt niet als gevangen');
  else console.log('  LET OP  geen timeout op dit toestel: de grens per test is hier niet gemeten');

  fs.rmSync(basis, { recursive: true, force: true });
  console.log(fouten ? '\n' + fouten + ' FOUT' : '\nAlles goed');
  process.exit(fouten ? 1 : 0);
})();
