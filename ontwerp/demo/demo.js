/* Ontwerpdemo — drie stijlen, dezelfde onderdelen en waarden. Geen app-code. */
'use strict';
{
const I = {
  auto:'<path d="M3 15l1.6-4.8A2 2 0 0 1 6.5 9h11a2 2 0 0 1 1.9 1.2L21 15v3a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-1h-11v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M7.5 14h.01M16.5 14h.01"/>',
  home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  live:'<path d="M3 12h4l2-5 4 10 2-5h6"/>', doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 16h5"/>',
  meer:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>',
  sleutel:'<path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.5-8.5"/><path d="M14.5 6.500a4 4 0 0 1 4-3.300l-2.3 2.5.8 2 2 .8 2.4-2.300a4 4 0 0 1-1.9 5.3"/>',
  rit:'<circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="5.5" r="2.5"/><path d="M8.5 18.500H15a3.5 3.5 0 0 0 0-7H9a3 3 0 0 1 0-6h6.5"/>',
  koop:'<path d="M3 12V4h8l10 10-7.5 7.500z"/><path d="M7.5 8h.01" stroke-width="3"/>',
  koud:'<path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.500L12 7l2.5-2.500M9.5 19.500L12 17l2.5 2.5"/>',
  let:'<path d="M12 4L2.8 20h18.400z"/><path d="M12 10v4.500M12 17.300h.01"/>', ok:'<path d="M4.5 12.500l5 5L20 7"/>',
  accu:'<path d="M3 8h18v11H3zM6.5 5v3M17.5 5v3M7 13.500h3M14 13.500h3M15.5 12v3"/>',
  kal:'<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7"/>', opnieuw:'<path d="M20 11a8 8 0 1 0-1.5 6M20 5v6h-6"/>',
  bewaar:'<path d="M5 4h11l3 3v13H5zM8.5 4v5h6V4M8.5 20v-6h7v6"/>', chip:'<path d="M7 7h10v10H7zM10 3.500V7M14 3.500V7M10 17v3.500M14 17v3.500M3.5 10H7M3.5 14H7M17 10h3.500M17 14h3.5"/>',
  zoek:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.500L21 21"/>', rec:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  onderdeel:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><circle cx="12" cy="12" r="3.2"/>', pijl:'<path d="M9 5l7 7-7 7"/>'
};
const ic = (n, k) => `<svg class="ic ${k || ''}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const nl = (x, d) => x.toLocaleString('nl-NL', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });

/* lo/hi = normale band, a/b = schaal */
const M = {
  koel:{n:'Koelwater',e:'°C',v:86,a:40,b:120,lo:75,hi:105,d:0,j:.6}, span:{n:'Accuspanning',e:'V',v:13.8,a:11,b:16,lo:13.2,hi:14.8,d:1,j:.06},
  last:{n:'Motorbelasting',e:'%',v:38,a:0,b:100,lo:0,hi:85,d:0,j:5}, klep:{n:'Gasklep positie',e:'%',v:21,a:0,b:100,lo:0,hi:90,d:0,j:4},
  trim:{n:'Trim lang B1',e:'%',v:14.8,a:-25,b:25,lo:-10,hi:10,d:1,j:.3}, maf:{n:'Luchtmassa',e:'g/s',v:12.4,a:0,b:60,lo:2,hi:45,d:1,j:1.2},
  peil:{n:'Brandstofpeil',e:'%',v:68,a:0,b:100,lo:10,hi:100,d:0,j:.1}, buiten:{n:'Buitenlucht',e:'°C',v:7,a:-20,b:45,lo:-20,hi:45,d:0,j:.1},
  toer:{n:'Toerental',v:2140,a:0,b:8000,lo:600,hi:6000,d:0,j:210}, snel:{n:'Snelheid',v:52,a:0,b:220,lo:0,hi:220,d:0,j:2}, verb:{n:'Verbruik nu',v:6.1,a:0,b:20,lo:0,hi:20,d:1,j:.4}
};
const basis = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m.v]));
let hist = [18,16,14,13,12,17,25,33,48,62,54,40,31,28,26,29,35,41,52,66,58,39,30,24,21,22,26,27];
const CODES = [['P0171','Systeem te mager (bank 1)','fout'],['P0420','Katalysator efficiëntie laag B1','fout'],['P0300','Willekeurige ontsteking gemist','fout'],['P0133','O2 sensor traag B1S1','let']];
const SNEL = [['sleutel','Er is iets mis','Klacht, lampje of geluid'],['rit','Rit starten','Ritmonitor, zuinig, caravan'],['koop','Kopen of verkopen','Staat, historie en waarde'],['koud','Voorbereiden','Winter, lange rit, onderhoud']];
const NAV = [['home','Home','home'],['live','Live','live'],['doc','Rapporten',''],['meer','Meer','']];
const st = { stijl:'glas', scherm:'home', donker:true, groot:false, mis:true };
{ const t = document.documentElement.dataset.theme; st.donker = t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; }

const klas = m => (m.v < m.lo || m.v > m.hi) ? 'let' : 'ok';
const pct = (m, v) => Math.max(0, Math.min(100, (v - m.a) / (m.b - m.a) * 100));
const val = k => `<span class="cijfer" data-v="${k}">${nl(M[k].v, M[k].d)}</span>`;
const nav = s => `<nav aria-label="Hoofdnavigatie">` + NAV.map(([i, t, g]) => {
  const aan = g === s || (s === 'code' && g === 'home') ? ' aan' : '';
  return st.stijl === 'schijf' ? `<button type="button" class="bol${aan}" data-ga="${g}"><i>${ic(i)}</i>${t}</button>`
    : `<button type="button" class="${aan}" data-ga="${g}">${ic(i)}<span>${t}</span></button>`; }).join('') + '</nav>';
const seg = () => '<div class="seg">' + ['Overzicht','Slim','Visueel','Grafiek'].map((t, i) => `<button type="button" class="${i === 1 ? 'aan' : ''}">${t}</button>`).join('') + '</div>';
const acties = () => `<div class="g2">${knop('sleutel','Oorzaak laten zoeken','hoofd')}${knop('onderdeel','Welk onderdeel?')}</div>${knop('zoek','Grondiger laten kijken')}`;
const knop = (i, t, k) => `<button type="button" class="knop ${k || ''}">${ic(i)}${t}</button>`;
const slot = () => `<details class="t"><summary>${ic('pijl')}Alle details voor de monteur</summary><dl><dt>Lambda bank 1</dt><dd>1,08</dd><dt>Koelwater bij fout</dt><dd>83 °C</dd><dt>Toerental bij fout</dt><dd>800 tpm</dd></dl></details>
  <div class="g2">${knop('opnieuw','Opnieuw uitlezen', st.mis ? '' : 'hoofd')}${knop('bewaar','Bewaren')}</div>${knop('chip','Alle stuurapparaten')}`;
const oordeel = () => st.mis ? ['3 storingen gevonden','Hieronder staat wat de auto meldt. Laat de oorzaak zoeken voordat je er lang mee doorrijdt.'] : ['Alles in orde','Geen foutcodes en alle zelftests zijn klaar.'];
const cta = () => `<button type="button" class="knop cta" data-ga="code">Check mijn auto <span>±30 s</span></button>`;
const onder = () => `<button type="button" class="knop">Alle functies</button><button type="button" class="link">Startscherm aanpassen</button>`;

/* ── 1. Glas ── */
const landschap = () => { const d = st.donker; const [l1,l2,l3,b1,b2,w,s] = d ? ['#3a2f5c','#a2566c','#f3a268','#39304f','#1d2036','#1a1c28','#ffd9a0'] : ['#3f86c6','#86b9e2','#f6cfa8','#55789a','#32566c','#46515e','#fff3d6'];
  return `<svg class="beeld" viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="lu${+d}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l1}"/><stop offset=".6" stop-color="${l2}"/><stop offset="1" stop-color="${l3}"/></linearGradient><linearGradient id="on${+d}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1020" stop-opacity="0"/><stop offset="1" stop-color="#0b1020" stop-opacity=".6"/></linearGradient></defs>
  <rect width="390" height="182" fill="url(#lu${+d})"/><circle cx="292" cy="150" r="17" fill="${s}"/><circle cx="292" cy="150" r="44" fill="${s}" opacity=".22"/>
  <path d="M0 158L48 126L92 150L150 108L206 152L258 134L318 158L390 122V200H0z" fill="${b1}"/><path d="M0 176Q70 152 150 170T300 168T390 160V330H0z" fill="${b2}"/>
  <path d="M172 172H214L420 330H-40z" fill="${w}"/><path d="M191 174h4l3 22h-10zM187 206h13l5 34h-23zM180 254h27l10 76h-47z" fill="#fff" opacity=".5"/><path d="M172 172L-40 330h16L175 172zM214 172L420 330h-16L211 172z" fill="#fff" opacity=".45"/>
  <rect width="390" height="330" fill="url(#on${+d})"/></svg>`; };
const gTegel = (k, extra) => { const m = M[k], c = klas(m); return `<div class="t ${c === 'let' ? 'let' : ''}" data-t="${k}"><small>${m.n}</small><div class="w">${val(k)}<em>${m.e}</em></div><div class="band"><i style="left:${pct(m,m.lo)}%;width:${pct(m,m.hi)-pct(m,m.lo)}%"></i><u data-b="${k}" style="left:${pct(m,m.v)}%"></u></div></div>`; };
const glas = {
  home:() => `<div class="kop"><span class="rond">${ic('auto')}</span><div><span class="dim">Mijn auto · verbonden</span><b>Mazda CX-5 2018</b></div></div>
   ${st.mis ? `<div class="chips"><button type="button" class="chip fout" data-ga="code">${ic('let')}3 foutcodes</button><button type="button" class="chip let">${ic('kal')}APK over 24 dagen</button></div>` : ''}
   <section class="t held">${landschap()}<div class="in"><div class="top"><div class="mega">${val('koel')}°<small>koelwater</small></div><div class="slank">${val('span')} V<small>spanning</small></div></div><img class="auto" src="auto.webp" alt="Witte Mazda CX-5">${cta()}</div></section>
   <div class="g2">${SNEL.map(([i,t,s]) => `<button type="button" class="t snel">${ic(i)}<span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>${onder()}`,
  live:() => `${seg()}<section class="t"><div class="drie">${[['snel','km/h'],['toer','tpm'],['verb','L/100']].map(([k,e]) => `<div><small>${M[k].n}</small><div class="w">${val(k)}</div><small>${e}</small></div>`).join('')}</div>
   <div class="staven" id="staven"></div><div class="as"><span>-2 min</span><span>Toerental</span><span>nu</span></div></section>
   <div class="g2">${['trim','koel','span','last','klep','maf','peil','buiten'].map(gTegel).join('')}</div>${knop('rec','Opnemen')}`,
  code:() => { const [a,b] = oordeel(); return `<div class="kop"><span class="rond">${ic('auto')}</span><div><b>Check mijn auto</b><span class="dim">Mazda CX-5 2018</span></div></div>
   <section class="t oordeel ${st.mis ? 'fout' : 'ok'}">${st.mis ? '<div class="n">3</div>' : `<div class="n">${ic('ok')}</div>`}<div><b>${st.mis ? 'storingen gevonden' : a}</b><p>${b}</p></div></section>
   ${st.mis ? CODES.map(([c,t,k]) => `<button type="button" class="t code ${k}"><strong class="cijfer">${c}</strong><span>${t}${k === 'let' ? '<small>nog niet bevestigd</small>' : ''}</span></button>`).join('') + `<div class="sectie">Wat nu?</div>${acties()}` : ''}${slot()}`; }
};

/* ── 2. Schijf ── */
const punt = (h, r) => { const a = (h - 90) * Math.PI / 180; return [180 + r * Math.cos(a), 172 + r * Math.sin(a)]; };
function wijzer(k) {
  const m = M[k], N = 71, f = pct(m, m.v) / 100; let s = '';
  for (let i = 0; i < N; i++) { const p = i / (N - 1), h = -135 + 270 * p, x = m.a + p * (m.b - m.a), aan = p <= f, bui = x > m.hi;
    const [x1,y1] = punt(h, aan ? 124 : 130), [x2,y2] = punt(h, 150);
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(${bui ? '--fout' : aan ? (k === 'koel' ? '--goed' : '--warm') : '--spoor'})" stroke-width="${aan ? 5 : 3}" stroke-linecap="round"${bui && !aan ? ' opacity=".65"' : ''}/>`; }
  const st6 = k === 'toer' ? [0,1,2,3,4,5,6,7,8].map(x => [x / 8, x]) : [40,60,80,100,120].map(x => [(x - 40) / 80, x]);
  s += st6.filter(([p]) => k === 'toer' || (p > 0 && p < 1)).map(([p,t]) => { const [x,y] = punt(-135 + 270 * p, 167); return `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}">${t}</text>`; }).join('');
  const [bx,by] = punt(-135 + 270 * f, 137); return s + `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="12" fill="var(--ink)"/>`;
}
const plaat = (k, hart) => `<div class="plaat ${k === 'toer' ? 'live' : ''}"><svg class="wijzer" data-w="${k}" viewBox="0 0 360 318" aria-hidden="true">${wijzer(k)}</svg><div class="hart">${hart}</div></div>`;
const boog = (k) => { const m = M[k], C = 2 * Math.PI * 42, l = C * .75; return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-width="8" stroke-linecap="round" transform="rotate(135 50 50)"><circle cx="50" cy="50" r="42" stroke="var(--spoor)" stroke-dasharray="${l} ${C}"/><circle data-r="${k}" cx="50" cy="50" r="42" stroke="var(--k)" stroke-dasharray="${l * pct(m,m.v) / 100} ${C}"/></g></svg>`; };
const ringTests = () => { let s = ''; const n = 8, kl = st.mis ? 6 : 8; for (let i = 0; i < n; i++) { const a0 = -135 + i * 33.75 + 2.5, a1 = a0 + 28.75, [x1,y1] = punt(a0, 138), [x2,y2] = punt(a1, 138);
  s += `<path d="M${x1} ${y1}A138 138 0 0 1 ${x2} ${y2}" fill="none" stroke="var(${i < kl ? '--goed' : '--let'})" stroke-width="18" stroke-linecap="butt"/>`; } return s; };
const schijf = {
  home:() => `<div class="kop"><div><b>Mazda CX-5 2018</b></div><span class="pil">Verbonden</span></div>
   ${plaat('koel', `<div class="naam">Koelwater</div><div class="mega">${val('koel')}°</div>`)}
   <div class="hoeken"><button type="button" class="bol ${st.mis ? 'vol fout' : ''}" data-ga="code"><i>${st.mis ? '3' : ic('ok')}</i><span>${st.mis ? 'foutcodes' : 'geen foutcodes'}</span></button>
   ${st.mis ? `<button type="button" class="bol vol let"><i>24</i><span>dagen tot APK</span></button>` : ''}<div class="bol"><i style="color:var(--ink)">${val('span')}</i><span>volt</span></div></div>
   ${cta()}<div class="vier">${SNEL.map(([i,t]) => `<button type="button" class="bol"><i>${ic(i)}</i><span>${t}</span></button>`).join('')}</div>${onder()}`,
  live:() => `${seg()}${plaat('toer', `<div class="naam">km/h</div><div class="mega">${val('snel')}</div><div class="onder">${val('toer')} tpm</div>`)}
   <div class="mini">${['trim','koel','span','last','klep','maf'].map(k => `<div class="m ${klas(M[k])}" data-t="${k}">${boog(k)}<div class="w">${val(k)}<em>${M[k].e}</em></div><div class="naam">${M[k].n}</div></div>`).join('')}</div>${knop('rec','Opnemen')}`,
  code:() => { const [a,b] = oordeel(); return `<div class="kop"><div><b>Check mijn auto</b></div><span class="pil">Verbonden</span></div>
   <div class="plaat"><svg class="wijzer" viewBox="0 0 360 318" aria-hidden="true">${ringTests()}</svg><div class="hart"><div class="mega" style="color:var(${st.mis ? '--fout' : '--goed'})">${st.mis ? 3 : 0}</div><div class="naam">${st.mis ? 'storingen gevonden' : a}</div><div class="onder">${st.mis ? '6' : '8'} van 8 zelftests klaar</div></div></div>
   ${st.mis ? CODES.map(([c,t,k]) => `<button type="button" class="regel ${k}"><i>${ic('let')}</i><b class="cijfer">${c}${k === 'let' ? '<small>nog niet bevestigd</small>' : ''}</b><span>${t}</span></button>`).join('') + `<div class="sectie">Wat nu?</div>${acties()}` : ''}${slot()}`; }
};

/* ── 3. Vlak ── */
const vTegel = k => { const m = M[k], c = klas(m); return `<div class="t m ${c === 'let' ? 'kl let' : ''}" data-t="${k}"><div class="vul" data-f="${k}" style="transform:scaleX(${pct(m,m.v)/100})"></div><small>${m.n}</small><div class="w">${val(k)}<em>${m.e}</em></div><span class="grens">normaal ${nl(m.lo, m.lo % 1 ? 1 : 0)} tot ${nl(m.hi, m.hi % 1 ? 1 : 0)}</span></div>`; };
const leds = () => { const n = 24, f = pct(M.toer, M.toer.v) / 100; return Array.from({ length:n }, (_, i) => `<i class="${i / n < f ? 'a' : ''} ${i >= 18 ? 'f' : i >= 15 ? 'l' : ''}"></i>`).join(''); };
const vlak = {
  home:() => `<div class="kop"><div><b>Mazda CX-5 2018</b></div><span class="pil">Verbonden</span></div>
   <button type="button" class="t staat kl ${st.mis ? 'fout' : 'ok'}" data-ga="code">${st.mis ? '<div class="mega">3</div><div class="tekst">foutcodes</div>' : `${ic('ok','hok')}<div class="tekst">Alles in orde</div>`}<img src="auto.webp" alt="Witte Mazda CX-5"></button>
   ${st.mis ? `<button type="button" class="t kl let meld">${ic('kal')}APK over 24 dagen</button>` : ''}${cta()}
   <div class="g2"><div class="t"><small>koelwater</small><div class="w">${val('koel')}<em>°C</em></div></div><div class="t"><small>spanning</small><div class="w">${val('span')}<em>V</em></div></div>
   ${SNEL.map(([i,t,s]) => `<button type="button" class="t snel">${ic(i)}<b>${t}</b><small>${s}</small></button>`).join('')}</div>${onder()}`,
  live:() => `${seg()}<section class="t"><div class="leds" id="leds">${leds()}</div><div class="snelheid"><div class="mega">${val('snel')}</div><div><small>km/h</small><div class="w" style="margin-top:12px">${val('toer')}</div><small>tpm</small></div></div></section>
   <div class="g2">${['trim','koel','span','last','klep','maf','peil','buiten'].map(vTegel).join('')}</div>${knop('rec','Opnemen')}`,
  code:() => { const [a,b] = oordeel(); return `<div class="kop"><div><b>Check mijn auto</b></div><span class="pil">Verbonden</span></div>
   <section class="t kl oordeel ${st.mis ? 'fout' : 'ok'}" style="padding:16px"><div class="w">${a}</div><p style="font-size:var(--t3);margin-top:8px">${b}</p></section>
   ${st.mis ? CODES.map(([c,t,k]) => `<button type="button" class="t code ${k}"><strong class="cijfer">${c}</strong><span>${t}${k === 'let' ? '<small>nog niet bevestigd</small>' : ''}</span></button>`).join('') + `<div class="sectie">Wat nu?</div>${acties()}` : ''}${slot()}`; }
};

const STIJL = {
  glas:['Glas', glas, 'Dicht bij Kiosk Glas: matglas over een landschap, je eigen auto als blikvanger, gekleurde chips alleen bij een melding.'],
  schijf:['Schijf', schijf, 'Eén groot instrument per scherm met streepjesring en ronde knoppen, zoals je thermostaatscherm. Rustig en in één blik leesbaar.'],
  vlak:['Vlak', vlak, 'Volle kleurvlakken zonder doorzichtigheid, met de grootste cijfers. Het best leesbaar in fel zonlicht en het lichtst voor de telefoon.']
};
const SCH = { home:'Startscherm', live:'Live', code:'Foutcodes' };
const $ = id => document.getElementById(id);

function staven() { const e = $('staven'); if (!e) return; e.innerHTML = hist.map(x => `<i class="${x < 17 ? 'laag' : x > 55 ? 'hoog' : ''}" style="height:${x / 70 * 100}%"></i>`).join(''); }
function teken() {
  document.body.className = (st.donker ? 'donker ' : '') + (st.groot ? 'groot' : '');
  $('kStijl').innerHTML = Object.keys(STIJL).map(k => `<button type="button" data-stijl="${k}" aria-pressed="${k === st.stijl}">${STIJL[k][0]}</button>`).join('');
  $('kScherm').innerHTML = Object.keys(SCH).map(k => `<button type="button" data-ga="${k}" aria-pressed="${k === st.scherm}">${SCH[k]}</button>`).join('');
  $('bLicht').textContent = st.donker ? 'Nacht → dag' : 'Dag → nacht';
  $('bTekst').textContent = st.groot ? 'Tekst 125% → 100%' : 'Tekst 100% → 125%';
  $('bStaat').textContent = st.mis ? 'Melding → alles goed' : 'Alles goed → melding';
  $('uitleg').textContent = STIJL[st.stijl][2];
  $('podium').innerHTML = Object.keys(SCH).map(s => `<div class="kolom ${s === st.scherm ? 'aan' : ''}"><div class="ph ${st.stijl} ${st.donker ? '' : 'licht'}" data-s="${s}"><div class="rol">${STIJL[st.stijl][1][s]()}</div>${nav(s)}</div></div>`).join('');
  staven();
}
/* Eén keer per seconde: alleen tekst en stand bijwerken, nooit opnieuw opbouwen. */
function tik() {
  if (document.hidden) return;
  for (const k in M) { const m = M[k]; m.v += (basis[k] - m.v) * .35 + (Math.random() - .5) * 2 * m.j; }
  M.trim.v = st.mis ? Math.max(11, M.trim.v) : M.trim.v;
  hist = hist.slice(1).concat(Math.round(M.toer.v / 80));
  document.querySelectorAll('[data-v]').forEach(e => { const m = M[e.dataset.v]; e.textContent = nl(m.v, m.d); });
  document.querySelectorAll('[data-b]').forEach(e => { const m = M[e.dataset.b]; e.style.left = pct(m, m.v) + '%'; });
  document.querySelectorAll('[data-f]').forEach(e => { const m = M[e.dataset.f]; e.style.transform = `scaleX(${pct(m, m.v) / 100})`; });
  document.querySelectorAll('[data-r]').forEach(e => { const m = M[e.dataset.r], C = 2 * Math.PI * 42; e.setAttribute('stroke-dasharray', `${C * .75 * pct(m, m.v) / 100} ${C}`); });
  document.querySelectorAll('[data-w]').forEach(e => { e.innerHTML = wijzer(e.dataset.w); });
  staven(); if ($('leds')) $('leds').innerHTML = leds();
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.stijl) st.stijl = b.dataset.stijl;
  else if (b.dataset.ga) st.scherm = b.dataset.ga;
  else if (b.id === 'bLicht') st.donker = !st.donker;
  else if (b.id === 'bTekst') st.groot = !st.groot;
  else if (b.id === 'bStaat') { st.mis = !st.mis; basis.trim = M.trim.v = st.mis ? 14.8 : 2.1; }
  else return;
  teken();
});
teken();
setInterval(tik, 1000);
window._demo = { st, teken };
}
