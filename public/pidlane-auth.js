// ══════════════════════════════════════════════════════════════════
// pidlane-auth.js
// Login, tokens, admin-paneel, gebruikersbeheer
// Afgesplitst uit index.html (opsplitsronde 2026-07-28). Classic script:
// geen module, geen IIFE — globals blijven globaal voor inline handlers.
// ══════════════════════════════════════════════════════════════════
// ══════════════════════════════════════════════════════
// 🔐 LOGIN & CONFIG
// Laad uit config.js als beschikbaar, anders fallback hier
// ══════════════════════════════════════════════════════

// Fallback — werkt als config.js niet laadt
// USERS wordt overschreven door config.js als die wel laadt
// Wachtwoorden staan als SHA-256-hash (passHash), nooit meer plaintext.
if(typeof USERS === 'undefined'){
  // SECURITY: geen admin-hash in de client — niet in index.html én niet in
  // config.js. Echte accounts leven uitsluitend in de Worker (secret USERS_JSON)
  // en worden via POST /auth/login gecontroleerd. Deze lokale tabel is puur een
  // offline-vangnet en bevat alleen Demo.
  window.USERS = {
    'Demo':  { passHash: '2a97516c354b68848cdbd8f54a226a0a55b21ed138e207ad6c5cbb9c00aa5aea', apiKey: '', role: 'demo', label: 'Demo' } // wachtwoord: demo
  };
}

// SHA-256 van een string als hex. Vereist secure context (https / capacitor) —
// dat zijn GitHub Pages én de APK-WebView allebei.
async function sha256hex(s){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}

// ══════════════════════════════════════════════════════════════════
// 🔑 SERVER-LOGIN (Cloudflare Worker)
// Wachtwoord-hashes staan NIET meer in de client. De Worker controleert het
// wachtwoord tegen zijn eigen secrets en geeft een ONDERTEKEND, tijdelijk
// sessietoken terug. Dat token gaat als X-App-Token mee naar élke proxy-route
// (AI, RDW, Airtable) en verloopt vanzelf. Een gestolen token is dus beperkt
// geldig en er staat niets geheims meer in config.js of index.html.
// ══════════════════════════════════════════════════════════════════
const TOK_KEY='pl_tok';

// Hoe lang we op /auth/login wachten voordat we het opgeven. Zonder grens kan
// een Worker die de verbinding openhoudt zonder te antwoorden het inlogscherm
// voorgoed op "bezig" laten staan: fetch geeft dan nooit een fout, dus er komt
// nooit een uitweg. 12 s is ruim voor een koude Worker-start.
const LOGIN_TIMEOUT_MS = 12000;

// ── Meldingen op het inlogscherm ────────────────────────────────────
// #loginErr deed twee dingen tegelijk. Het toont fouten — en het vakje heeft
// inline `color:var(--rd)` in index.html — maar het diende óók als
// wachtindicator: daar stond letterlijk `err.textContent = '…'`. Drie rode
// puntjes onder het wachtwoordveld lezen als een storing, niet als "even
// geduld", en bij een hangende fetch bleven ze staan zonder dat iemand wist
// waarom. Eén setter nu, met de kleur aan de soort gekoppeld:
//   'bezig'  grijs, dit is een status
//   'fout'   rood, er is echt iets mis
//   'leeg'   veld leegmaken
// `data-soort` staat erop zodat de testrun het van buitenaf kan aflezen.
function plLoginMeld(el, tekst, soort){
  if(!el) return;
  const s = soort || 'leeg';
  el.dataset.soort = s;
  el.style.color = (s === 'bezig') ? 'var(--tx3,#7c8aa5)' : 'var(--rd)';
  el.textContent = tekst || '';
}
window.plLoginMeld = plLoginMeld;

// ── Uitlogvlag ──────────────────────────────────────────────────────
// Nico, 25-08: "na uitloggen wordt er automatisch weer ingelogd."
// Hij logde niet opnieuw in — hij is nooit uitgelogd geraakt. logout()
// vraagt een admin eerst of de volledige log bewaard moet worden, en dat
// opent een deel- of bestandsvenster. De app gaat daarmee naar de
// achtergrond, Android herlaadt de WebView bij terugkomst, en op dát moment
// staan pl_session en het sessietoken er nog gewoon: het wissen gebeurde
// pas ná de export. Het sessieherstel in pidlane-theme.js vindt een geldig
// token, roept finishLogin() aan, en je bent weer binnen.
//
// Waarom niet simpelweg alles vóór de export wissen: de export leunt op
// window.APP_TOKEN, en tokClear() maakt die leeg. Dan zou de logbundel
// stukgaan — precies de reden dat de vraag oorspronkelijk vooraan stond.
//
// Deze vlag scheidt de twee: de opgeslagen sessie is meteen dood, het
// token in het geheugen blijft leven tot de export klaar is. Herstart de
// app tussendoor, dan vindt het herstel niets. De vlag verdwijnt bij het
// einde van logout() en bij een volgende geslaagde login.
const UITLOG_KEY='pl_uitloggen';
function uitlogVlagAan(){ try{ localStorage.setItem(UITLOG_KEY,'1'); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ } }
function uitlogVlagWeg(){ try{ localStorage.removeItem(UITLOG_KEY); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ } }
function uitlogBezig(){ try{ return localStorage.getItem(UITLOG_KEY)==='1'; }catch(e){ return false; } }

function tokLoad(){
  // Midden in een uitlogpoging nooit een sessie teruggeven, ook al staat er
  // een geldig token. Dit is het enige punt waar het herstel in
  // pidlane-theme.js langskomt (regel 277: tokLoad()).
  if(uitlogBezig()) return null;
  try{
    const t=JSON.parse(localStorage.getItem(TOK_KEY)||'null');
    if(!t||!t.token||!t.exp) return null;
    if(Date.now() >= t.exp*1000){ localStorage.removeItem(TOK_KEY); return null; }
    return t;
  }catch(e){ return null; }
}
function tokSave(t){
  uitlogVlagWeg();                 // verse login = uitloggen is voorbij
  try{ localStorage.setItem(TOK_KEY, JSON.stringify(t)); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  window.APP_TOKEN = t.token;
}
function tokClear(){
  try{ localStorage.removeItem(TOK_KEY); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  window.APP_TOKEN = '';
}

// Vraagt de Worker om een sessietoken. Retourneert:
//   object  = gelukt   ({token, exp, user, role, label})
//   null    = verkeerde gebruikersnaam/wachtwoord
//   throw   = server/netwerk onbereikbaar (→ lokale fallback)
async function serverLogin(user, pass){
  const base = (typeof PROXY_URL!=='undefined' && PROXY_URL) ? String(PROXY_URL).replace(/\/$/,'') : '';
  if(!base) throw new Error('PROXY_URL ontbreekt');
  // Afbreken na LOGIN_TIMEOUT_MS. Een afgebroken poging komt hieronder naar
  // buiten als een gewone Error zonder .status en .code, en valt in doLogin dus
  // in dezelfde tak als "netwerk onbereikbaar" — precies waar hij hoort.
  const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const kap = ctl ? setTimeout(function(){ ctl.abort(); }, LOGIN_TIMEOUT_MS) : null;
  let r;
  try{
    // geenToken: dit IS het inloggen. Een kop uit een oude sessie hoort hier
    // niet mee te gaan.
    r = await plFetch('/auth/login',{
      method:'POST',
      geenToken:true,
      json:{user:String(user||''), pass:String(pass||'')},
      signal: ctl ? ctl.signal : undefined
    });
  }catch(e){
    if(e && e.name === 'AbortError') throw new Error('login-server antwoordde niet binnen '+Math.round(LOGIN_TIMEOUT_MS/1000)+' s');
    throw e;
  }finally{
    if(kap) clearTimeout(kap);
  }
  if(r.status===401) return null;
  if(!r.ok){
    // Worker-foutcode meenemen zodat doLogin de ÉCHTE oorzaak kan tonen
    // i.p.v. een misleidend "wachtwoord onjuist" via de lokale fallback.
    let code=''; try{ code=(await r.json())?.error||''; }catch(_){ /* stil: foutbody hoeft geen geldige JSON te zijn, code blijft dan leeg */ }
    const e = new Error('login-server gaf '+r.status+(code?' ('+code+')':''));
    e.status = r.status; e.code = code;
    throw e;
  }
  const j = await r.json();
  if(!j || !j.token) throw new Error('ongeldig antwoord van login-server');
  return j;
}

let currentUser = null;

// Centrale admin-check. LET OP: `let currentUser` maakt GEEN window.currentUser
// aan — daarom faalden alle checks op `window.currentUser` altijd ("Alleen voor
// admin" ondanks admin-login). doLogin/logout zetten window.currentUser nu
// expliciet, en élke admin-check loopt via deze ene helper (hoofdletter-ongevoelig).
function isAdmin(){
  try{
    const u = window.currentUser || currentUser;
    return !!(u && String(u.role||'').toLowerCase()==='admin');
  }catch(e){ return false; }
}
window.isAdmin = isAdmin;

/* Ontwikkelaar (28-09-2026): een klant die van de beheerder de ontwikkeltools
   kreeg (beheer → Klanten → Ontwikkelaar aan). Blijft klant: isAdmin() blijft
   false, dus Mijn voertuigen, tegoed en afrekenen werken zoals voor elke
   klant. De vlag komt uit /klant/mij (PLKlant.mij), niet uit het toestel. */
function isOntwikkelaar(){
  try{
    const u = window.currentUser || currentUser;
    return !!(u && String(u.role||'').toLowerCase()==='klant' && u.ontwikkelaar===true);
  }catch(e){ console.warn('isOntwikkelaar: gebruiker onleesbaar', e); return false; }
}
/* Mag deze gebruiker de ontwikkeltools zien? De beheerder of een klant met de
   vlag. Beheer zelf (beheer.html, Copiloot) blijft alleen voor admin: dat
   toetst de Worker, niet deze functie. */
function magOntwikkelen(){ return isAdmin() || isOntwikkelaar(); }
window.isOntwikkelaar = isOntwikkelaar;
window.magOntwikkelen = magOntwikkelen;

async function doLogin(){
  let user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  const err  = document.getElementById('loginErr');

  // ── STAP 0: klantaccount (zelf-geregistreerd, tabel Klanten) ────
  // Alleen bij een e-mailadres. Zakelijke logins uit de tabel Users hebben
  // een gebruikersnaam zonder @, dus die lopen hieronder exact dezelfde weg
  // als voorheen — deze stap raakt ze niet. Klopt het wachtwoord niet, of is
  // de server onbereikbaar, dan valt hij door naar de normale route.
  //
  // 28-08-2026 — "valt door naar de normale route" gold alleen bij een
  // uitzondering (server onbereikbaar), niet bij een afwijzing. Een afgewezen
  // klantlogin deed `return`, en daarmee was de Users-route onbereikbaar voor
  // iedereen met een @ in zijn gebruikersnaam. Een medewerker met een
  // e-mailadres als gebruikersnaam kon dus niet inloggen — en dat is precies
  // de vorm die je bij een testronde uitdeelt. Nu valt ook een afwijzing door;
  // alleen een blokkade stopt hard, want doorlopen zou daar het slot omzeilen.
  let klantAfgewezen = false;
  if(user.includes('@') && window.PLKlant){
    plLoginMeld(err, '⏳ Inloggen…', 'bezig');
    try{
      const k = await PLKlant.login(user, pass);
      if(k){
        plLoginMeld(err, '', 'leeg');
        PLKlant.neemSessie(k, user);
        return;
      }
      // Afgewezen, maar niet klaar: dit kan een Users-account zijn dat
      // toevallig een e-mailadres als gebruikersnaam heeft. Nog geen melding
      // tonen — die zou een seconde later door de Users-route overschreven
      // worden. Onthouden dat het een e-mailadres was, zodat de foutmelding
      // straks de juiste woorden gebruikt.
      klantAfgewezen = true;
      try{ log('Klantlogin afgewezen — Users-route proberen','warn'); }catch(_){ /* stil: melding mag nooit de stroom breken */ }
    }catch(e){
      if(/geblokkeerd|Te veel/i.test(e && e.message || '')){ plLoginMeld(err, '⚠ '+e.message, 'fout'); return; }
      try{ log('Klantlogin niet gelukt ('+(e&&e.message||e)+') — normale route proberen','warn'); }catch(_){ /* stil: melding mag nooit de stroom breken */ }
    }
  }

  // ── STAP 1: server-login (Worker) ──────────────────────────────
  // Dit is de normale weg. Alleen als de Worker onbereikbaar is vallen we
  // terug op de lokale USERS-tabel — die bevat uitsluitend het Demo-account.
  plLoginMeld(err, '⏳ Inloggen…', 'bezig');
  try{
    const s = await serverLogin(user, pass);
    if(s === null){
      // Beide routes wijzen af. Wie een e-mailadres intikte is vrijwel zeker
      // een klant met een verkeerd wachtwoord, dus krijgt die de melding die
      // bij zijn scherm past.
      plLoginMeld(err, klantAfgewezen ? '⚠ E-mailadres of wachtwoord onjuist'
                                      : '⚠ Gebruikersnaam of wachtwoord onjuist', 'fout');
      document.getElementById('loginPass').value = '';
      document.getElementById('loginPass').focus();
      return;
    }
    tokSave(s);
    plLoginMeld(err, '', 'leeg');
    finishLogin(s.user || user, { role: s.role || 'user', label: s.label || s.user || user, apiKey: '' });
    try{ log('Server-login ok — sessie geldig tot '+new Date(s.exp*1000).toLocaleString('nl-NL'),'ok'); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
    return;
  }catch(e){
    // Configuratiefouten van de Worker NIET maskeren met de lokale fallback —
    // dat gaf "wachtwoord onjuist" terwijl het probleem server-side zat.
    if(e && e.code==='no_session_secret'){
      plLoginMeld(err, '⚠ Worker mist secret SESSION_SECRET — zet die in Cloudflare en deploy', 'fout');
      return;
    }
    if(e && e.status===429){
      plLoginMeld(err, '⚠ Te veel loginpogingen — wacht 1 minuut', 'fout');
      return;
    }
    if(e && e.status>=500){
      plLoginMeld(err, '⚠ Login-server fout: '+(e.code||e.status)+' — check Worker-secrets (USERS_JSON / SESSION_SECRET)', 'fout');
      return;
    }
    // Écht onbereikbaar (netwerk/offline/tijdslimiet) → lokale fallback (Demo).
    try{ log('Login-server onbereikbaar ('+(e?.message||e)+') — alleen lokale accounts','warn'); }catch(_){ /* stil: melding mag nooit de stroom breken */ }
  }
  plLoginMeld(err, '', 'leeg');

  // ── STAP 2: lokale fallback (offline / Demo) ───────────────────
  // Tolerante login: eerst exacte match; anders hoofdletter-ongevoelig op de
  // sleutel of het label, waarbij spaties en underscores gelijkwaardig zijn.
  // Zo werken "nico"/"Nico" en "Autobedrijf Pieters"/"Autobedrijf_Pieters"
  // allebei. Het wachtwoord blijft exact (hoofdlettergevoelig).
  const _norm=s=>String(s||'').trim().toLowerCase().replace(/[\s_]+/g,'');
  const _key=Object.keys(USERS).find(k=>k===user)
         || Object.keys(USERS).find(k=>_norm(k)===_norm(user))
         || Object.keys(USERS).find(k=>_norm(USERS[k].label||'')===_norm(user));
  const account = _key ? USERS[_key] : undefined;
  if(_key) user=_key;   // canonieke sleutel gebruiken voor sessie/logs

  // Wachtwoordcontrole: passHash (SHA-256, nieuw) heeft voorrang; accounts die
  // nog niet gemigreerd zijn vallen terug op het oude plaintext password-veld.
  let passOk = false;
  try{
    if(account){
      if(account.passHash){
        passOk = (await sha256hex(pass)) === String(account.passHash).trim().toLowerCase();
      } else if(account.password){
        passOk = (account.password === pass);
      }
    }
  }catch(e){
    plLoginMeld(err, '⚠ Login-fout: '+(e?.message||e), 'fout');
    return;
  }
  if(!account || !passOk){
    plLoginMeld(err, '⚠ Login-server onbereikbaar — offline werkt alleen Demo/demo', 'fout');
    document.getElementById('loginPass').value = '';
    document.getElementById('loginPass').focus();
    return;
  }
  plLoginMeld(err, '', 'leeg');
  finishLogin(user, account);
}

// Alles ná geslaagde wachtwoordcontrole. Apart zodat het sessieherstel dit
// direct kan aanroepen zonder wachtwoord (de gebruiker is op dit apparaat
// al eens geverifieerd) — met hashes kán het wachtwoord niet meer worden
// teruggelezen uit USERS.
function finishLogin(user, account){
  // Login geslaagd
  currentUser = {name: user, ...account};
  window.currentUser = currentUser; // expliciet — `let` maakt geen window-property aan
  // Rol: 'user' = alleen basisfuncties; 'admin' (default) = alles
  document.body.classList.toggle('role-user',(account.role||'admin')==='user');
  try{ localStorage.setItem('pl_session', user); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ } // sessie onthouden over herlaads heen

  // API key instellen — via window zodat het altijd beschikbaar is
  // Voorrang: handmatig ingevoerde key op login-scherm > account-key
  const manualKey = (document.getElementById('loginApiKey')?.value || '').trim();
  if(manualKey && manualKey.startsWith('sk-ant-')){
    window.anthropicKey = manualKey;
    try{ localStorage.setItem('ns_api_key', manualKey); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
    log('API key handmatig ingevoerd voor '+user,'ok');
  } else if(account.apiKey && account.apiKey.startsWith('sk-ant-')){
    window.anthropicKey = account.apiKey;
    try{ localStorage.setItem('ns_api_key', account.apiKey); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
    log('API key geladen voor '+user,'ok');
  } else {
    window.anthropicKey = '';
    log('AI via proxy actief — sleutel staat veilig server-side','ok');
  }

  // Login scherm sluiten, connect modal openen
  // Inlogscherm vervaagt, verbindscherm komt op — de golfachtergrond blijft
  // staan zodat het één doorlopend scherm lijkt in plaats van twee losse.
  // De achtergrond gaat pas uit als het verbindscherm sluit (zie closeConnOv).
  (function(){
    const lo=document.getElementById('loginOv');
    if(lo) lo.classList.add('lg-leave');
    setTimeout(()=>{ if(lo){ lo.classList.add('hidden'); lo.classList.remove('lg-leave'); } }, 260);
  })();
  // Na het inloggen het hoofdmenu, niet het verbindscherm (08-11-2026): de
  // app werkt zonder auto. Een bekende adapter krijgt de aftelstrook
  // (PLStrook), de rest verbindt via de knop. Zonder strook het oude gedrag.
  if(window.PLStrook){
    try{ closeConnOv(); }catch(e){ console.warn('Verbindscherm niet gesloten na inloggen:', e); }
    try{ if(typeof goHome==='function') goHome(); }catch(e){ console.warn('Hoofdmenu niet geopend na inloggen:', e); }
    // Een herlaad met een lopende verbinding herverbindt zelf als hervatting
    // (pidlane-theme.js, _plHervatBijBoot): dan hier niet ook aftellen.
    try{ if(!window._plHervatBijBoot && PLStrook.verbindMag()) PLStrook.aftellen(function(){ PLStrook.verbind(); }); }
    catch(e){ console.warn('Aftellen naar verbinden niet gestart:', e); }
  } else {
    document.getElementById('connOv').classList.remove('hidden');
  }

  // Verberg API key veld in connect modal — niet nodig na login
  const apiRow = document.getElementById('connApiRow');
  if(apiRow) apiRow.style.display = 'none';

  updateApiPill();
  log(`Ingelogd als ${user} (${account.role})`,'ok');
  try{
    const _v=(typeof APP_VERSION!=='undefined')?APP_VERSION:'?';
    log('Config geladen: v'+_v+' \u2014 '+Object.keys(USERS).length+' gebruikers','info');
  }catch(e){ console.warn('Configregel niet gelogd na login', e); }
  log('Klik "Verbinden" of "Demo modus" om te starten.','info');

  // Remote config NU pas ophalen. Bij boot bestond het sessietoken nog niet,
  // dus die eerste poging kon 401 opleveren. Hier is het token gegarandeerd
  // gezet: zowel de verse login (tokSave -> finishLogin) als het herstel van
  // een onthouden sessie (window.APP_TOKEN=_tok.token -> finishLogin) zetten
  // het ervoor. Zonder deze aanroep bereiken de admin-toggles de app nooit.
  try{ loadRemoteConfig(); }catch(e){ log('Serverconfig niet geladen — admin-instellingen bereiken de app mogelijk niet: '+(e.message||e),'warn'); }

  // Admin krijgt ALTIJD de beste (crash-vaste) live-log — geen drempel.
  try{
    if((account.role||'admin')==='admin'){
      liveLogStart({silent:true});
      log('🛠 Admin: crash-vaste live-log automatisch actief','ok');
    }
  }catch(e){ log('Crash-vaste live-log niet gestart voor admin: '+(e.message||e),'warn'); }

  // Menu op de rol zetten: het adminitem hoort alleen bij een beheerder te
  // staan. Hier, want dit is het enige punt waar zowel een verse login als
  // het herstel van een onthouden sessie langskomt.
  try{ if(window.PLKlant && PLKlant.pasMenuAan) PLKlant.pasMenuAan(); }catch(e){ log('Menu niet aangepast aan de rol — het adminitem kan verkeerd staan: '+(e.message||e),'warn'); }

  // En de tokenchip om exact dezelfde reden (#52). PLCredits.chip() bestond al
  // als publieke ingang maar werd door niemand aangeroepen: de chip werd
  // getekend bij het LADEN van de pagina, dus vóór de login, en daarna keek
  // niets er meer naar. Een beheerder hield zo een chip die niet bij hem hoort.
  // Hier, want dit is het enige punt waar zowel een verse login als een
  // herstelde sessie langskomt — en het is de rol die de chip bepaalt.
  try{ window.PLCredits?.chip?.(); }catch(e){ log('Tokenchip niet bijgewerkt na inloggen: '+(e.message||e),'warn'); }
  try{ if(typeof updateTokenPill==='function') updateTokenPill(false); }catch(e){ log('Sessieteller niet bijgewerkt na inloggen: '+(e.message||e),'warn'); }

  // Klant erbij: haal het echte saldo op. De chip toont anders het afschrift uit
  // localStorage, en dat is bij een herstelde sessie (Android herlaadt de
  // WebView) het getal van de vorige keer — er komt geen /klant/mij aan te pas
  // tot iemand "Mijn tokens" opent. De server is de bron, dus vragen we het.
  try{
    if(window.PLKlant?.isKlant?.() && PLKlant.verversSaldo)
      PLKlant.verversSaldo().catch(function(e){ console.warn('Saldo niet opgehaald na inloggen', e); });
  }catch(e){ log('Saldo niet opgehaald na inloggen: '+(e.message||e),'warn'); }

  // Proxy-modus: test de AI-keten via de proxy (sleutel staat server-side)
  testApiKey();
}

async function testApiKey(){
  // Zelfde key-prioriteit als apiFetch
  let key = '';
  try{
    if(currentUser && typeof USERS!=='undefined' && USERS[currentUser?.name||currentUser]?.apiKey?.startsWith('sk-ant-')){
      key = USERS[currentUser?.name||currentUser].apiKey;
    }
  }catch(e){ console.warn('Accountsleutel niet uitgelezen, val terug op window.anthropicKey', e); }
  if(!key) key = window.anthropicKey||'';
  if(!key) try{ key=localStorage.getItem('ns_api_key')||''; }catch(e){ /* stil: opslag kan leeg of corrupt zijn */ }

  const keyStart=key?.slice(0,15)||'(leeg)';
  log(`API test — key: ${keyStart}... (${key.length} tekens)`,'info');

  // Proxy-modus: geen sk-ant- sleutel meer nodig in de app — de Worker houdt 'm server-side.

  // NAAR /v1/ping EN NIET NAAR /v1/messages (#179). Deze controle draait bij
  // elke login, en élke call naar /v1/messages kost minstens één credit — ook
  // eentje die "ping" stuurt en drie woorden terugkrijgt, want de Worker heeft
  // een minimumtarief. Het saldo van het reviewaccount zakte daardoor met 1 per
  // login. /v1/ping loopt door dezelfde poorten (sessie, rol, sleutel) maar
  // raakt het model niet aan, en kost dus structureel niets.
  try{
    const resp=await plFetch('/v1/ping');
    if(resp.ok){
      const data=await resp.json().catch(()=>({}));
      const waar=(data&&data.sleutel==='app')?'de app':'de Worker';
      log(`AI-keten OK ✅ — sleutel staat server-side bij ${waar}, geen tokens verbruikt`,'ok');
      // Sla werkende key op
      window.anthropicKey=key;
      try{localStorage.setItem('ns_api_key',key);}catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
      const pill=document.getElementById('apiPill');
      if(pill){pill.textContent='🤖 AI-sleutel ✓';pill.className='api-pill kebab-item set';}
    } else {
      const errData=await resp.json().catch(()=>({}));
      const errMsg=errData?.error?.message||errData?.error||`HTTP ${resp.status}`;
      log(`AI-keten fout (${resp.status}): ${errMsg}`,'err');
      const pill=document.getElementById('apiPill');
      if(pill){pill.textContent='🤖 AI-sleutel ❌';pill.className='api-pill kebab-item unset';}
    }
  }catch(e){
    log('AI-keten niet te bereiken: '+e.message,'warn');
  }
}

async function logout(){
  // Admin logt uit → ALTIJD eerst vragen of de volledige log bewaard moet
  // worden. Pas daarna uitloggen. De vraag wordt gesteld vóór het wissen van
  // currentUser/voertuigdata zodat de geëxporteerde log compleet is.
  // (Het oude inlog-vinkje 'Extra logfunctie' is hiermee vervallen.)
  // Eerst de opgeslagen sessie doden, dán pas exporteren. Zie de uitleg bij
  // UITLOG_KEY hierboven: de export kan een venster openen, en een herstart
  // op dat moment mag niets meer vinden om te herstellen. window.APP_TOKEN
  // blijft nog even staan zodat de export zelf gewoon werkt.
  uitlogVlagAan();
  try{ localStorage.removeItem('pl_session'); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  try{ localStorage.removeItem('pl_autoconn'); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ }
  // Het tegoed hoort bij de klant, niet bij het toestel. Zonder deze regel ziet
  // de volgende gebruiker op een gedeeld werkplaatstoestel het saldo van de
  // vorige staan tot de eerste verversSaldo(). De sleutelnamen staan bewust
  // NIET hier maar in PLCredits — zie vergeetKlant() daar.
  try{ window.PLCredits?.vergeetKlant?.(); }
  catch(e){ console.warn('saldo van de vorige gebruiker wissen mislukt:', e); }

  // Geen vraag meer bij uitloggen (11-09-2026, op verzoek). Hier stond een
  // window.confirm die de admin aanbood de volledige log te bewaren vóór het
  // uitloggen. In de Android-APK bleef dat venster staan en werd er dus nooit
  // uitgelogd. De log bewaren kan gewoon vooraf met de hand, via Admin → log
  // delen; uitloggen hoeft daar niet naar te vragen. Gedrag is nu gelijk aan
  // wat "Annuleren" deed: direct uitloggen, niets exporteren.
  // Het live-log hoort bij de beheerder die inlogde (liveLogStart bij het
  // inloggen). Zonder stop schreef het door in de sessie van wie er daarna
  // inlogde, en liep zijn timer van 4 s nooit af (06-10-2026). Niet
  // afwachten: de laatste regels gaan nog mee, uitloggen wacht er niet op.
  try{ if(typeof liveLogStop==='function') Promise.resolve(liveLogStop()).catch(e=>console.warn('Live-log niet netjes gestopt bij uitloggen', e)); }
  catch(e){ console.warn('Live-log niet gestopt bij uitloggen — hij schrijft door tot de app sluit', e); }
  currentUser = null;
  window.currentUser = null;
  // Chip opnieuw beoordelen, en pas HIER (#52). vergeetKlant() hierboven doet
  // dat ook, maar dat is te vroeg: op dat moment staat currentUser nog op de
  // klant, dus de chip wordt netjes opnieuw getekend — met "tokens onbekend"
  // erin, en die bleef daarna op het loginscherm staan. Na deze twee regels
  // klopt het antwoord van _vrijgesteld() pas.
  try{ window.PLCredits?.chip?.(); }catch(e){ console.warn('Tokenchip niet opgeruimd bij uitloggen:', e); }
  try{ if(typeof updateTokenPill==='function') updateTokenPill(false); }catch(e){ console.warn('Sessieteller niet opgeruimd bij uitloggen:', e); }
  tokClear();                                       // sessietoken ongeldig maken
  try{ localStorage.removeItem('pl_appstate'); }catch(e){ /* stil: opslag kan vol of geblokkeerd zijn */ } // sessiestaat niet meenemen naar volgende login
  uitlogVlagWeg();                                  // uitloggen is af; het loginscherm mag weer werken
  window.anthropicKey = '';
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
  plLoginMeld(document.getElementById('loginErr'), '', 'leeg');
  closeConnOv();
  document.getElementById('loginOv').classList.remove('hidden');
  try{ document.getElementById('lgWaveBg').classList.remove('off'); }catch(e){ /* stil: element kan al weg zijn */ } // golfachtergrond terug bij uitloggen
  // Alleen verbreken als er iets te verbreken is (#261). handleConnect() is een
  // schakelaar: zonder verbinding opent hij het verbindingsscherm. Na het
  // afmelden stond dat dan open, en de app leek gewoon door te gaan.
  if(typeof connected!=='undefined' && connected) handleConnect();
}

// ── Sluit de app (#261) ─────────────────────────────────────────────
// Een bewuste handeling uit het menu (sinds 29-09-2026 via "Rit beëindigen"
// in pidlane-afsluiten.js), en daarom wél toegestaan waar de
// terugknop het niet mag (zie _plBackHandler in pidlane-archief.js). Eerst de
// verbinding netjes verbreken, zodat de sessie bewaard wordt en de adapter
// vrijkomt; dan App.exitApp(). In de browser bestaat afsluiten niet — daar
// blijft de knop verborgen.
async function plSluitApp(){
  const App=window.Capacitor?.Plugins?.App;
  if(!App || typeof App.exitApp!=='function'){
    console.warn('Sluit de app: geen Capacitor-schil, afsluiten kan hier niet');
    return false;
  }
  // Afsluiten mag nooit blijven hangen op een adapter die niet antwoordt:
  // elke stap krijgt hoogstens _PL_SLUIT_MS, daarna gaat de app toch dicht.
  const binnen=(p)=>Promise.race([Promise.resolve(p), new Promise(r=>setTimeout(r,_PL_SLUIT_MS))]);
  try{ showToast?.('Verbinding verbreken…',1500); }catch(e){ console.warn('showToast mislukt:', e); }
  // 1. De verbinding. handleConnect() bewaart de sessie en verbreekt SPP en BLE.
  try{ if(typeof connected!=='undefined' && connected) await binnen(handleConnect()); }
  catch(e){ console.warn('verbinding verbreken vóór afsluiten mislukt:', e); }
  // 2. Een verbinding die nog opgebouwd werd telt ook: dan is connected nog
  //    false, maar houdt de socket de adapter al vast.
  try{
    if(window._sppConn) await binnen(window._sppConn.spp.disconnect({address:window._sppConn.address}));
    if(window._bleConn) await binnen(window._bleConn.ble?.disconnect?.(window._bleConn.id));
    window._sppConn=null; window._bleConn=null;
  }catch(e){ console.warn('half opgebouwde verbinding niet verbroken:', e); }
  // 3. De meetdienst. Die houdt het proces (en daarmee de BT-socket) in leven
  //    nadat de activity weg is; exitApp() alleen stopt hem niet.
  try{ const md=window.PLMeetdienst; if(md && typeof md.stop==='function') await binnen(md.stop()); }
  catch(e){ console.warn('meetdienst stoppen vóór afsluiten mislukt:', e); }
  try{ await App.exitApp(); return true; }
  catch(e){ console.warn('App.exitApp mislukt:', e); return false; }
}
const _PL_SLUIT_MS=3000;
window.plSluitApp=plSluitApp;
// De eigen menuknop "Sluit de app" is op 29-09-2026 opgegaan in het venster
// "Rit beëindigen" (pidlane-afsluiten.js). Dat toont de keuze alleen in de APK.

// ══════════════════════════════════════════════════════
// ⚙️ CONFIGURATIE — zie config.js
// ════════════════════════════════════════
// DATA
// ════════════════════════════════════════
// → PIDS verplaatst naar pidlane-data.js

// ── VOERTUIG-PLAUSIBILITEIT + PID-GATE ──────────────────────────────
// → verplaatst naar pidlane-pidgate.js (ronde 7). Daar staan nu
//   vehicleFuelType(), vehiclePlausiblePid(), pidGate(), herijkPidGate(),
//   pidToevoegen(), de turbo-detectie, de herijkstempel, isReportableSensor()
//   en getPidDef(). Zie PIDLANE.md §15.

// Harde validatiegrens per PID (buiten = onzin, weggooien)
// → PID_HARD_LIMITS verplaatst naar pidlane-data.js

// ── DATAKWALITEIT ───────────────────────────────────────────────────
// → verplaatst naar pidlane-kwaliteit.js (ronde 8). Daar staan nu
//   assessPidQuality(), buildQualityReport(), _qualityBlokFor(),
//   RAPPORT_DISCLAIMER en _withDisclaimer(). Zie PIDLANE.md §15.

// → MODELS verplaatst naar pidlane-data.js
// → MOTORS verplaatst naar pidlane-data.js
const YEARS=Array.from({length:22},(_,i)=>(2024-i).toString());

// → DTCDB verplaatst naar pidlane-data.js

// ── UITGEBREIDE STANDAARD OBD2 PID DEFINITIES ──
// Incl. fabrikant-specifieke PIDs (mode 21/22)
// → PIDS_EXTRA verplaatst naar pidlane-data.js

// ════════════════════════════════════════
// STATE
// ════════════════════════════════════════
let port=null, reader=null, writer=null, connected=false, demoMode=false;

let activePIDs=new Set(), pidVals={}, pidHist={};
// ── P4: handmatige PID-keuzes scheiden van analyse-toevoegingen ──
// manualPIDs = door de gebruiker zelf aangevinkte sensoren; die blijven
// altijd staan, ook als een analyse de set naar zijn eigen profiel reset.
let manualPIDs=new Set();
// ── P5: per-PID poll-scheduler — wanneer elk PID weer aan de beurt is ──
let _pidNextPoll={};            // pid -> ms-timestamp wanneer weer pollen
// ── Idee 5: klacht-gestuurde focus — PIDs tijdelijk op hoog tempo ──
let _focusPIDs=new Set();       // deze PIDs krijgen het snelste interval
// ── Idee 1/2/3: sessie-stats verzameld tijdens de huidige rit ──
let _sessionStats={};           // pid -> {n,sum,min,max,last}
let dtcCodes=[], pollTimer=null;
let diagCauses=[], selectedCause=null;
let selectedProto='0';
if(!window.anthropicKey) window.anthropicKey=''; // Niet overschrijven als login al key heeft gezet

// Globale foutafhandeling — crashes zichtbaar in log ipv stil falen
window.addEventListener('unhandledrejection', e=>{
  const msg = e.reason?.message || String(e.reason) || 'Onbekende fout';
  console.error('Unhandled promise rejection:', msg);
  try{ log('App fout: '+msg,'err'); }catch(le){ /* stil: melding mag nooit de stroom breken */ }
  try{ btDiag('Crash: '+msg,'err'); }catch(be){ /* stil: melding mag nooit de stroom breken */ }
  try{ liveLogFlush(); }catch(fe){ console.warn('Live-log niet geflusht bij een unhandled rejection — de crashregel kan ontbreken in het geëxporteerde logbestand', fe); }
  e.preventDefault(); // Voorkom app crash
});
window.addEventListener('error', e=>{
  const msg = e.message || 'Onbekende fout';
  console.error('Global error:', msg);
  try{ log('Script fout: '+msg,'err'); }catch(le){ /* stil: melding mag nooit de stroom breken */ }
  try{ liveLogFlush(); }catch(fe){ console.warn('Live-log niet geflusht bij een globale fout — de crashregel kan ontbreken in het geëxporteerde logbestand', fe); }
});
let dataStable=false, stabilityCount={};
let slCollapsed=false, srCollapsed=false;
let isDark=false, currentZoom=1.0, currentFont=13;

// ════════════════════════════════════════
// DEMO DATA GENERATOR
// ════════════════════════════════════════
const _ds={};
// Scenario-override (admin-only, demo-modus): handmatig gezette PID-waarden,
// DTC-codes en voertuiggegevens om de beoordeling/het rapport te testen.
// Alles wat hier gezet wordt, wordt in de UI als "MANUEEL" gelabeld.
let _scenario={ enabled:false, pids:{}, dtcs:[], vehicle:null };
const _demoT0=Date.now();   // klok voor de motorlooptijd (011F) in de demo
function demo(pid){
  const d=getPidDef(pid); if(!d) return null;
  // ── SCENARIO-OVERRIDE (admin, demo-modus) ──
  // Heeft de admin voor deze PID handmatig een waarde gezet? Gebruik die,
  // met lichte ruis eromheen zodat het realistisch oogt i.p.v. kaarsrecht.
  if(_scenario.enabled && _scenario.pids[pid]!==undefined){
    const base=_scenario.pids[pid];
    const r=(d.max-d.min)||Math.abs(base)||1;
    let v=base+(Math.random()-.5)*r*0.012;   // ±0.6% ruis
    v=Math.max(d.min,Math.min(d.max,v));
    return Math.round(v*100)/100;
  }
  if(_ds[pid]===undefined) _ds[pid]=(d.min+d.max)/2;
  const r=d.max-d.min;
  _ds[pid]+=(Math.random()-.5)*r*.03;
  _ds[pid]=Math.max(d.min,Math.min(d.max,_ds[pid]));

  // ── Mazda CX-5 2018 2.0 SkyActiv-G — realistische rijsimulatie ──
  const t=Date.now();
  const rijcyclus=Math.sin(t/8000);  // langzame rijcyclus

  // Motor
  if(pid==='010C') _ds[pid]=800+(rijcyclus*0.5+0.5)*900+Math.random()*40; // 800-1740 RPM — gezonde stadsrit, blijft boven stationair
  if(pid==='010D') _ds[pid]=Math.max(0,45+rijcyclus*35+Math.random()*5); // 10-80 km/h
  if(pid==='0104') _ds[pid]=Math.max(5,22+rijcyclus*28+Math.random()*5); // 5-50% belasting
  if(pid==='0111') _ds[pid]=Math.max(5,18+rijcyclus*22+Math.random()*4); // gasklep 5-40%
  if(pid==='0149') _ds[pid]=Math.max(2,15+rijcyclus*20+Math.random()*5); // gaspedaal
  if(pid==='010E') _ds[pid]=8+rijcyclus*6+Math.random()*2;               // timing 2-14°
  if(pid==='010B') _ds[pid]=98+rijcyclus*12+Math.random()*3;             // MAP 86-110 kPa
  if(pid==='010F') _ds[pid]=22+Math.sin(t/30000)*5;                      // IAT 17-27°C

  // MAF — realistisch voor 2.0L
  if(pid==='0110') _ds[pid]=Math.max(2,8+rijcyclus*14+Math.random()*2);  // 2-22 g/s

  // Temperatuur
  if(pid==='0105') _ds[pid]=89+Math.sin(t/20000)*4+Math.random()*1;      // koelwater 85-93°C
  if(pid==='015C') _ds[pid]=95+Math.sin(t/25000)*8;                      // olie 87-103°C warmer
  if(pid==='0146') _ds[pid]=19+Math.sin(t/60000)*3;                      // buiten 16-22°C

  // Brandstof
  if(pid==='012F') _ds[pid]=68;                                           // tank 68% vol
  if(pid==='015E') _ds[pid]=Math.max(0.5,6.5+rijcyclus*4+Math.random()); // verbruik 2.5-10.5 L/h
  if(pid==='0106') _ds[pid]=(Math.random()-.5)*4;                        // STFT ±2%
  if(pid==='0107') _ds[pid]=1.5+Math.random()*2;                         // LTFT +1.5-3.5%
  // De demo-auto met storing geeft P0171 (te mager): dan hoort de lange trim dat te laten zien.
  if(pid==='0107' && typeof _demoStoring!=='undefined' && _demoStoring===true) _ds[pid]=16+Math.random()*2;
  if(pid==='010A') _ds[pid]=330+Math.random()*10;                        // brandstofdruk 330 kPa

  // O2 sensoren — moderne auto (Mazda CX-5): B1S1 upstream is BREEDBAND.
  // De smalband-spanning B1S1 = PID 0114 staat daarom dood/plat (~0.05V); de
  // echte B1S1-waarde komt van breedband 0124 in lambda. 0115 (B1S2 na-kat) is
  // wél smalband. 0113 is GEEN spanning maar de "O2-sensoren aanwezig"-bitmap.
  if(pid==='0114') _ds[pid]=0.05+Math.random()*0.02;                    // smalband B1S1 upstream afwezig/plat
  if(pid==='0113') _ds[pid]=51;                                         // bitmap: sensoren aanwezig (0x33)
  if(pid==='0124') _ds[pid]=1.0+Math.sin(t/2500)*0.06+Math.random()*0.01;// breedband B1S1 ~1.00 λ
  if(pid==='0134') _ds[pid]=1.0+Math.sin(t/2500)*0.06;                   // idem (stroom-variant)
  if(pid==='0115') _ds[pid]=0.72+Math.sin(t/4000)*.05;                   // O2 B1S2 stabiel ~0.72V

  // Electrisch
  if(pid==='0142') _ds[pid]=13.9+Math.sin(t/4000)*.2+Math.random()*.1;   // accu 13.7-14.1V
  if(pid==='0143') _ds[pid]=Math.max(5,22+rijcyclus*28);                  // abs belasting

  // Emissie/overig
  if(pid==='0133') _ds[pid]=101+Math.random()*.5;                        // barometer ~101 kPa
  if(pid==='012C') _ds[pid]=Math.max(0,12+rijcyclus*8);                  // EGR 4-20%

  // ── De rest van het echte CX-5-pakket (15-11-2026) ──
  // Zonder eigen regel liep elke PID hierboven als ruis rond het midden van
  // zijn bereik: een motorlampje dat aan en uit ging, 600 °C uitlaatdebiet.
  // Status-PID's staan vast op een gezonde waarde.
  if(pid==='0101') _ds[pid]=0;                                            // MIL uit, geen codes
  if(pid==='0103') _ds[pid]=2;                                            // closed loop
  if(pid==='011C') _ds[pid]=6;                                            // EOBD
  if(pid==='0141') _ds[pid]=0;                                            // monitors: niets mis
  if(pid==='0151') _ds[pid]=1;                                            // benzine
  if(pid==='0108') _ds[pid]=(Math.random()-.5)*4;                         // STFT B2 ±2%
  if(pid==='0109') _ds[pid]=1+Math.random()*1.5;                          // LTFT B2
  if(pid==='0119') _ds[pid]=0.7+Math.sin(t/4300)*.05;                     // O2 B2S2 ~0.7V
  if(pid==='011F') _ds[pid]=Math.round((t-_demoT0)/1000)+420;             // looptijd: 7 min + sinds start
  if(pid==='0121') _ds[pid]=0;                                            // geen km met MIL
  if(pid==='0130') _ds[pid]=38;                                           // warmlopen sinds wissen
  if(pid==='0131') _ds[pid]=1240;                                         // km sinds wissen
  if(pid==='0132') _ds[pid]=-400+Math.sin(t/9000)*150;                    // EVAP-dampdruk, licht vacuüm
  if(pid==='012E') _ds[pid]=Math.max(0,10+Math.sin(t/7000)*8);            // EVAP-spoelklep 2-18%
  if(pid==='013C') _ds[pid]=520+rijcyclus*120;                            // kat B1S1 400-640 °C
  if(pid==='013D') _ds[pid]=510+rijcyclus*115;                            // kat B2S1
  if(pid==='0144') _ds[pid]=1.0;                                          // lambda-doel stoichiometrisch
  if(pid==='0145') _ds[pid]=Math.max(2,12+rijcyclus*18);                  // relatieve gasklep
  if(pid==='0147') _ds[pid]=Math.max(8,20+rijcyclus*20);                  // absolute gasklep B
  if(pid==='014A') _ds[pid]=Math.max(1,7+rijcyclus*10);                   // pedaal E (tweede sensor, half)
  if(pid==='014C') _ds[pid]=Math.max(3,14+rijcyclus*20);                  // gasklep gestuurd
  if(pid==='0155') _ds[pid]=(Math.random()-.5)*2;                         // sec. trim kort
  if(pid==='0156') _ds[pid]=0.8;                                          // sec. trim lang
  if(pid==='0123'||pid==='0159') _ds[pid]=7000+rijcyclus*2500;            // directe inspuiting 4,5-9,5 MPa
  if(pid==='016D') _ds[pid]=7+rijcyclus*2.5;                              // idem in MPa
  if(pid==='0162') _ds[pid]=Math.max(0,18+rijcyclus*25);                  // werkelijk koppel
  if(pid==='0163') _ds[pid]=210;                                          // referentiekoppel 2.0 SkyActiv-G
  if(pid==='0167') _ds[pid]=89+Math.sin(t/20000)*4;                       // koelwater, tweede sensor
  if(pid==='0168') _ds[pid]=22+Math.sin(t/30000)*5;                       // inlaatlucht, tweede sensor
  if(pid==='018E') _ds[pid]=9+Math.random();                              // wrijvingskoppel
  if(pid==='019E') _ds[pid]=Math.max(8,40+rijcyclus*35);                  // uitlaatgasdebiet 8-75 kg/h

  // De aandrijving van de demo-auto (07-11-2026): zonder deze laag draaide
  // elke demo als de CX-5 hierboven — toerental nooit 0, dus een "hybride"
  // demo liet niets hybrides zien.
  try{
    const ap=(typeof aandrijfProfielLive==='function') ? aandrijfProfielLive() : null;
    // Een hybride zonder bekende vorm (de Yaris-demo) rijdt als volhybride.
    const o=demoAandrijving(pid, ap && (ap.vorm || (ap.elektrisch ? 'vol' : null)), t, _ds[pid]);
    if(o!==undefined) _ds[pid]=o;
  }catch(e){ console.warn('Demo: aandrijflaag mislukt — gewone verbrandingsmotor', e); }
  return Math.round(_ds[pid]*100)/100;
}
/* demoAandrijving(pid, vorm, t, waarde) → nieuwe waarde, of undefined als
   deze aandrijving er niets aan verandert. Puur: alles hangt aan de klok.
     vol      de motor alleen bij veel vraag (stadsritme), anders op de accu
     plugin   bijna altijd op de accu; de motor alleen bij de hoogste vraag
     serieel  de motor laadt in een eigen ritme (laag accuniveau), los van
              de snelheid, op een vast toerental — ook stilstaand
     mild     de motor gaat uit als de auto uitrolt (zeilen)
   Wat bij een stilstaande motor hoort: toerental, belasting, luchtmassa,
   verbruik en gasklep op 0. Het accuniveau 015B ademt mee. */
function demoAandrijving(pid, vorm, t, waarde){
  if(!vorm || vorm==='verbranding' || vorm==='elektrisch') return undefined;
  const rij=Math.sin(t/8000), dalend=Math.cos(t/8000)<0;
  let motor;
  if(vorm==='vol') motor=rij>0.25;
  else if(vorm==='plugin') motor=rij>0.85;
  else if(vorm==='serieel') motor=Math.sin(t/20000)>0.2;
  else if(vorm==='mild') motor=!(dalend && rij>-0.2 && rij<0.6);
  else return undefined;
  if(pid==='015B') return Math.round((vorm==='plugin' ? 62 : 55)+Math.sin(t/30000)*8);
  if(!motor){
    if(pid==='010C' || pid==='0104' || pid==='0110' || pid==='015E' || pid==='0111' || pid==='0143') return 0;
    return undefined;
  }
  // Serieel: de motor is een generator. Zijn toerental volgt de laadvraag,
  // niet de snelheid.
  if(vorm==='serieel' && pid==='010C') return 2200+Math.sin(t/3000)*150;
  return undefined;
}

// ════════════════════════════════════════
// GOOGLE SHEETS LOGGING
// ════════════════════════════════════════
// 🔄 AUTO-UPDATE SYSTEEM — VERWIJDERD (21-07-2026). Klanten krijgen
// updates voortaan per mail met changelog; geen banner/versie-check meer.
// APP_VERSION (config.js) blijft in gebruik voor logging + loginscherm.

function showToast(msg, duration=3000){
  document.getElementById('pidToast')?.remove();
  const t=document.createElement('div');
  t.id='pidToast';
  t.style.cssText='position:fixed;bottom:calc(100px + var(--pl-sab,0px) + var(--pl-nav-h,0px));left:50%;transform:translateX(-50%);background:rgba(0,0,0,.85);color:#fff;padding:12px 20px;border-radius:10px;font-family:var(--f);font-size:13px;z-index:9999;max-width:80%;text-align:center;white-space:pre-line;box-shadow:0 4px 20px rgba(0,0,0,.3);';
  t.textContent=msg;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), duration);
}

// ════════════════════════════════════════
// AIRTABLE LOGGING
// ════════════════════════════════════════
// AIRTABLE_TOKEN, AIRTABLE_BASE, AIRTABLE_TABLE, AIRTABLE_URL → config.js

// Buffer — stuur in batches van max 10 om rate limit te vermijden
const _atBuffer=[];
let _atTimer=null;
// Het sessietoken waarop de Worker een 401 gaf (#360). Zonder sessie, of met
// een token dat al geweigerd is, gaat er niets de deur uit: de regels blijven
// in de buffer tot er een (nieuwe) sessie is. Tot 06-10-2026 werd het elke
// 15 s opnieuw geprobeerd — 25× een 401 in zes minuten demo.
let _atGeweigerdToken=null;

/* ── WAT DE LAATSTE POGING DEED ──────────────────────────────────────
   NAGEMETEN OP 17-09-2026, EN DAT IS DE REDEN DAT DIT ER STAAT.
   De logtabel telde die avond 722 regels en NUL daarvan kwam van een
   testrun, terwijl het live-pad diezelfde middag was opgeleverd (#235).
   Gewone regels kwamen wél binnen — "Data stabiel" stond er om 18:44 nog
   in — dus het kanaal deed het en de testrun kwam er niet doorheen.

   Dat verschil was van buiten niet te zien. flushAirtable() meldde een
   mislukte batch alleen met console.warn, op een telefoon waar niemand bij
   kan, en gaf de aanroeper niets terug: geen uitzondering, geen retour,
   niets. Precies de vorm uit §19 — een fout die niemand ziet blijft staan.

   Dit is geen tweede logkanaal en geen tweede lijst. Het is één veld met
   de laatste poging erin, zodat blok 5 van de testrun kan vragen of de
   verbinding werkelijk aankomt in plaats van aan te nemen dat hij het doet.
   Wat hier NIET in staat is wat er verstuurd is: dat staat in Airtable, en
   twee plekken met dezelfde inhoud lopen uit de pas. */
let _atLaatste=null;
function _atNoteer(ok,status,aantal,fout,geschreven){
  _atLaatste={
    tijd:   Date.now(),
    ok:     !!ok,
    status: (status==null?null:Number(status)),
    aantal: Number(aantal)||0,
    /* Hoeveel regels er WERKELIJK zijn weggeschreven, volgens de Worker zelf.
       Tot 22-09-2026 stond hier niets en werd alleen de HTTP-status bewaard —
       en juist daardoor las {ok:true,status:"logging_paused"} met HTTP 200 als
       succes terwijl er niets in de tabel kwam. `null` betekent: de Worker zei
       het niet, en dan weten we het dus niet. Zie #262. */
    geschreven: (geschreven==null?null:Number(geschreven)),
    fout:   fout?String(fout).slice(0,200):''
  };
}
/* De enige manier om er van buiten bij te komen. Een kopie, want de beller
   hoort de toestand van de log niet te kunnen verzetten. */
function plLiveLogStatus(){ return _atLaatste?Object.assign({},_atLaatste):null; }

// Lichte usage-event helper bovenop logToSheets — geen nieuwe Airtable-kolommen
// nodig, hergebruikt Type='usage' + Message. Best-effort, faalt nooit hardop.
function logUsage(action, detail){
  try{ logToSheets('usage', `${action}${detail?': '+detail:''}`); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
}

/* ── Ook hier gaat de VIN niet ruw weg ────────────────────────────────
   Op 25-08-2026 is de ruwe VIN uit de Veldlab-sync gehaald
   (_vlSchoonVoorVerzending in pidlane-veldlab.js). Dit pad is toen gemist,
   en het was het ergere van de twee: logToSheets() schreef de volledige VIN
   in een EIGEN Airtable-kolom — niet weggestopt in een JSON-blob — op élke
   logregel, met in dezelfde rij de kolom `User`. VIN plus gebruikersnaam in
   één record is via het RDW herleidbaar tot een kentekenhouder, en het
   akkoordscherm van pidlane-klant.js beloofde het tegendeel.

   Wat er nu in de kolom `VIN` staat: `<WMI>:<16 hex>`, bijvoorbeeld
   `JM3:9f2c…`. Dezelfde pseudoniemfunctie als Veldlab, dus dezelfde auto
   krijgt in beide tabellen hetzelfde staartje en logregels blijven te
   koppelen aan een Veldlab-sessie — precies waarvoor de kolom werd gebruikt.

   De kolomNAAM blijft `VIN`. Een nieuwe naam zou een veld zijn dat in de
   Airtable-logtabel niet bestaat, en `typecast:true` maakt geen velden aan:
   dat geeft 422 UNKNOWN_FIELD_NAME en dan valt álle logging om. De inhoud
   is veranderd, de kolom niet.

   Lukt het pseudonimiseren niet (geen crypto.subtle buiten een secure
   context, of pidlane-veldlab.js niet geladen), dan blijft alleen de WMI
   staan — de fabrikantcode, die niets over een individueel voertuig zegt.
   Wat er in geen enkel geval nog gebeurt, is terugvallen op de ruwe VIN. */
async function _plVinVoorLog(vin){
  const ruw=String(vin||'');
  if(!ruw) return '';
  const wmi=ruw.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g,'').slice(0,3);
  try{
    if(typeof _vlVinPseudoniem!=='function') return wmi;   // module niet geladen
    const id=await _vlVinPseudoniem(ruw);
    return id ? wmi+':'+id : wmi;
  }catch(e){
    // Melden, en terugvallen op alleen de WMI — nooit op de ruwe VIN.
    try{ console.warn('VIN niet gepseudonimiseerd voor de log — alleen de WMI gaat mee', e); }catch(_){ /* stil: console kan ontbreken */ }
    return wmi;
  }
}

/* ── DE KOLOMMEN DIE DE LOGTABEL ECHT HEEFT ────────────────────────
   `logToSheets(type, message, extra)` nam dat derde argument al sinds het
   begin aan, en gebruikte het nergens. Vijf aanroepers geven er iets in mee
   — de PID en de reden bij een uitschieter, het adapteradres bij een
   verbinding, de telling bij "data stabiel" — en dat verdween allemaal
   stilletjes. De log toonde een zin zonder de meetwaarde erachter, en niets
   wees erop dat er iets weg was.

   Waarom het niet zomaar meegestuurd kan worden: Airtable weigert een
   onbekende veldnaam met een 422, en dan komt de hele batch van tien regels
   terug de buffer in. Die probeert het elke vijftien seconden opnieuw, dus
   één verkeerde sleutel legt niet één regel maar de hele log plat. Vandaar
   deze lijst: wat erin staat gaat als veld mee, de rest gaat als tekst
   achter het bericht aan. Verloren gaat er niets meer.

   Verandert de tabel, dan verandert deze lijst mee — hij staat hier en niet
   in de Worker, want de Worker laat met opzet alles door (hij kent de tabel
   niet en hoort hem niet te kennen). */
const AT_KOLOMMEN = new Set(['RecordType','SchemaVersion','SessionId','UserId','Model',
  'VinHash','Adapter','DTC','PIDs','AiQuery','AiDiagnose','Outcome','Feedback',
  'Demo','Repro','Device']);

/* ── WAT DE APP ZELF BIJ ELKE LOGREGEL HOORT TE ZETTEN (#256) ──────
   Sinds #241 is de logtabel geen archief meer maar de bron waarop de volgende
   meetopdracht gebouwd wordt, en wie hem van buiten leest heeft de app er niet
   omheen staan. Tot 18-09 vulde alleen `_liveSchrijf()` in de testrun
   `RecordType` en `SessionId`; alles wat de app zelf logde kwam dus binnen
   zonder sessienummer. Gemeten: 61 rijen in drie dagen, waaronder de
   verbindingsregels en de uitschieters van de rit zelf. De conclusie van de
   testrun en het bewijs eronder waren daarmee niet aan elkaar te knopen.

   Dezelfde vorm die pidlane-aanlevering.js koos voor de meetkwaliteit: het
   oordeel op ÉÉN plek, niet bij twintig aanroepers die eraan moeten denken.
   Wie het anders wil, geeft het in `extra` mee — dat wint, want het staat in
   de spreiding ná deze velden. */
let _plAppSessie=null;
/* DE SESSIE OVERLEEFT EEN HERLAAD (#229, 24-09-2026). Een rendercrash bouwt de
   pagina opnieuw op, en tot nu toe begon daarmee een nieuwe sessie: vóór de
   crash `2026-09-24-1906-2`, erna `app-2026-09-24-1908`. De rit liep door, de
   verbinding kwam vanzelf terug — en in de logtabel stond hij in twee stukken.
   Het laatst gebruikte nummer staat daarom in de opslag, met een tijd. Wie
   binnen twee minuten weer logt, zit in dezelfde rit; na een gewone herstart
   van de app de volgende ochtend is het ruim ouder en begint er een nieuwe. */
const SESSIE_HERLAAD_MS=120000;
let _plSessieBewaard=0;
function _plSessieOnthoud(id){
  const nu=Date.now();
  if(nu-_plSessieBewaard<5000) return;          // niet bij elke regel schrijven
  _plSessieBewaard=nu;
  try{ localStorage.setItem('pl_sessie', JSON.stringify({ id:id, t:nu })); }
  catch(e){ console.warn('Sessienummer niet bewaard — na een crash begint een nieuwe sessie (#229)', e); }
}
function _plSessieId(){
  // Loopt er een testrun, dan hoort alles van díé rit onder hetzelfde nummer
  // te staan — dat is het hele punt: conclusie en bewijs onder één sessie.
  // `huidigeRit()` maakt met opzet geen nieuw nummer aan; `ritId()` doet dat
  // wel, en dan zou elke logregel buiten een run er een verzinnen.
  try{
    const r=(window.PLTestrunLive&&typeof PLTestrunLive.huidigeRit==='function')?PLTestrunLive.huidigeRit():null;
    if(r){ _plSessieOnthoud(r); return r; }
  }catch(e){ console.warn('Sessienummer van de testrun niet leesbaar — deze regel krijgt het app-nummer (#256)', e); }
  if(!_plAppSessie){
    const d=new Date(), p2=n=>String(n).padStart(2,'0');
    _plAppSessie='app-'+d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'-'+p2(d.getHours())+p2(d.getMinutes());
  }
  _plSessieOnthoud(_plAppSessie);
  return _plAppSessie;
}
/* Bij het laden, één keer: was er binnen twee minuten nog een sessie, dan is
   dit dezelfde rit. De testrun neemt het nummer over via
   window._plDoorlopendeSessie (één keer; een nieuwe opdracht kiezen begint
   daarna gewoon een nieuwe sessie). */
function _plSessieNaHerlaad(){
  let vorige=null;
  try{ vorige=JSON.parse(localStorage.getItem('pl_sessie')||'null'); }
  catch(e){ console.warn('Bewaard sessienummer niet leesbaar — er begint een nieuwe sessie (#229)', e); return null; }
  if(!vorige || !vorige.id || (Date.now()-(vorige.t||0))>=SESSIE_HERLAAD_MS) return null;
  _plAppSessie=String(vorige.id);
  window._plDoorlopendeSessie=_plAppSessie;
  return _plAppSessie;
}
try{
  if(_plSessieNaHerlaad()) setTimeout(function(){
    try{ if(typeof log==='function') log('Sessie '+_plAppSessie+' loopt door na de herlaad (#229)','info'); }
    catch(e){ console.warn('Melding over de doorlopende sessie niet gelogd (#229)', e); }
  }, 0);
  // De hartslag: een stille rit logt soms minutenlang niets, en dan zou het
  // bewaarde nummer bij een crash al te oud zijn om door te lopen.
  setInterval(function(){
    try{
      const rit=(window.PLTestrunLive&&typeof PLTestrunLive.huidigeRit==='function')?PLTestrunLive.huidigeRit():null;
      if(rit||_plAppSessie) _plSessieId();
    }catch(e){ console.warn('Sessiehartslag mislukt (#229)', e); }
  }, 30000);
}catch(e){ console.warn('Doorlopende sessie na herlaad niet opgezet (#229)', e); }
/* Een proef van blok 5 schiet met opzet onmogelijke waarden in de meetketen.
   Die regels mogen bestaan — de proef heeft echt gedraaid — maar ze mogen
   nooit als meting aan een auto te lezen zijn. `_zonderSporen()` zet deze vlag
   en de soort verandert mee. Zie #256: de markering eromheen stond tot nu toe
   alleen in de app-log en reisde niet mee naar de tabel. */
function _plLogSoort(){
  try{ if(window._plProefWaarden) return 'proefwaarde'; }
  catch(e){ console.warn('Proefwaarde-vlag niet leesbaar — deze regel gaat als gewone app-regel mee (#256)', e); }
  return 'app';
}
/* De adapter stond in AT_KOLOMMEN en werd nergens gevuld, terwijl hij dé
   variabele is in #217 en #254: welke adapter erin zat moest uit een tekstregel
   van blok 12 gevist worden. */
function _plLogAdapter(){
  try{
    if(window.PLAdapter&&typeof PLAdapter.adapterNaam==='function'){
      const n=PLAdapter.adapterNaam(); if(n) return String(n).slice(0,80);
    }
  }catch(e){ console.warn('Adapternaam niet leesbaar voor de log (#256)', e); }
  try{ if(window._sppConn&&_sppConn.name) return String(_sppConn.name).slice(0,80); }
  catch(e){ console.warn('SPP-naam niet leesbaar voor de log (#256)', e); }
  return '';
}

async function logToSheets(type, message, extra={}){
  // Controleer of Airtable geconfigureerd is. NB: verzending loopt via de
  // Worker (X-App-Token) — de Airtable-token hoort server-side en de client
  // gate op AIRTABLE_TOKEN is vervallen (die schakelde logging stil uit
  // zodra config.js geen token meer bevat — wat juist de bedoeling is).
  if(typeof AIRTABLE_URL==='undefined'||!AIRTABLE_URL) return;
  try{
    const v=vehicleInfo||{};
    // Tijdstip vóór de await pakken: het pseudonimiseren duurt een tick en
    // anders schuift de Timestamp op ten opzichte van het moment dat de
    // regel werd gelogd.
    const ts=new Date().toISOString();
    // Net als de tijdstempel: vóór de await pakken. `_plProefWaarden` staat
    // maar een paar milliseconden aan, en het pseudonimiseren duurt een tick —
    // daarna is de vlag alweer uit en zou de regel als gewone meting binnenkomen.
    const soort=_plLogSoort(), sessie=_plSessieId(), adapter=_plLogAdapter();
    // Demo: geen regel (#360). Tot 06-10-2026 ging hij mee met de kolom Demo
    // aan en zonder merk of VIN, maar de zandbak belooft "er wordt niets
    // bewaard", en met een sessie kwamen de regels van een verzonnen auto
    // tóch in D1. De demopoort in pidlane-demo.js houdt /airtable/log ook
    // tegen; dit is de eerste lijn, die het pseudonimiseren al overslaat.
    if(typeof demoMode!=='undefined' && demoMode) return;
    const vinId=await _plVinVoorLog(v.vin);
    // Het derde argument uitpakken: bekende kolommen als veld, de rest als
    // staart achter het bericht. Zie AT_KOLOMMEN hierboven.
    const velden={}, staart=[];
    try{
      Object.keys(extra||{}).forEach(function(k){
        const w=extra[k];
        if(w===undefined||w===null) return;
        if(AT_KOLOMMEN.has(k)) velden[k]=(typeof w==='boolean'||typeof w==='number')?w:String(w);
        else staart.push(k+'='+(typeof w==='object'?JSON.stringify(w):String(w)));
      });
    }catch(e){ console.warn('Extra logvelden niet uitgepakt — de regel gaat zonder die context mee', e); }
    // Geen e-mailadres in de logtabel (01-10-2026): niet als gebruiker en niet
    // in de tekst. De regel staat in pidlane-veldlab.js; ontbreekt die
    // module, dan gaat er géén gebruiker en géén tekst met een @ mee.
    const geenMail=(typeof _vlGeenEmail==='function') ? _vlGeenEmail : function(){ return ''; };
    const mailUit=(typeof _vlEmailUitTekst==='function') ? _vlEmailUitTekst : function(t){ return String(t||'').indexOf('@')>=0 ? '' : String(t||''); };
    const bericht=mailUit(String(message||'')+(staart.length?' · '+staart.join(' '):''));
    _atBuffer.push({
      fields:{
        Timestamp:  ts,
        Type:       String(type||'info'),
        Message:    bericht.slice(0,500),
        Merk:       String(v.merk||''),
        Year:       String(v.year||''),
        VIN:        vinId,
        Protocol:   String(selectedNetwork?.name||''),
        ActivePIDs: [...(activePIDs||[])].join(' '),
        // Terugval was '2.1' — dan staat er in Airtable een versienummer dat
        // nooit heeft bestaan en zoek je bij een bugmelding in de verkeerde
        // build. '?' is eerlijk en valt op.
        AppVersion: String(typeof APP_VERSION!=='undefined'?APP_VERSION:'?'),
        User:       geenMail(currentUser?.name||''),
        Role:       String(currentUser?.role||''),
        RecordType: soort,
        SessionId:  sessie,
        Adapter:    adapter,
        ...velden,
      }
    });
    clearTimeout(_atTimer);
    _atTimer=setTimeout(flushAirtable, 3000);
  }catch(e){ console.warn('Logregel niet in de logbuffer gezet — deze regel gaat niet mee naar D1 (logregels)', e); }
}

async function flushAirtable(){
  if(!_atBuffer.length) return;
  if(typeof AIRTABLE_URL==='undefined'||!AIRTABLE_URL) return;
  // Zonder sessie weigert de Worker hoe dan ook (#360). Niet versturen, niet
  // opnieuw inplannen; de eerstvolgende logregel ná het inloggen neemt de
  // buffer mee. De cap geldt hier ook, anders groeit hij zonder sessie door.
  const tok=(typeof window.APP_TOKEN==='string' && window.APP_TOKEN) || '';
  if(!tok || tok===_atGeweigerdToken){
    while(_atBuffer.length>200) _atBuffer.shift();
    return;
  }
  const batch=_atBuffer.splice(0,10);
  try{
    // AIRTABLE_URL is een absolute URL en gaat door plFetch heen zoals hij is;
    // de tokenkop komt er wel bij.
    const resp=await plFetch(AIRTABLE_URL,{
      method:'POST',
      // Airtable verwacht: {"records":[{"fields":{...}},{"fields":{...}}]}
      json:{records:batch,typecast:true}
    });
    if(!resp.ok){
      const err=await resp.json().catch(()=>({}));
      // De demopoort van plFetch: deze regels horen nergens heen, dus ook
      // niet terug in de buffer — anders gaan ze na de demo alsnog mee.
      if(err && err.demo===true){
        _atNoteer(false,resp.status,batch.length,'demo: niet verstuurd');
        return;
      }
      const reden=(typeof err?.error==='string') ? err.error : (err?.error?.message||'');
      console.warn('D1-log fout:',resp.status,reden);
      _atNoteer(false,resp.status,batch.length,reden||('HTTP '+resp.status));
      // Zet terug in buffer bij fout
      _atBuffer.unshift(...batch);
      // Een 401 komt niet vanzelf goed: wachten op een nieuwe sessie.
      if(resp.status===401){ _atGeweigerdToken=tok; while(_atBuffer.length>200) _atBuffer.shift(); return; }
    }else{
      /* HTTP 200 is niet hetzelfde als "weggeschreven" — dat is precies de
         vergissing die van 20-09 tot 22-09 live stond. Sinds #262 zegt de
         Worker hoeveel regels hij in D1 zette; staat dat getal er niet, of is
         het lager dan wat we stuurden, dan is dit geen geslaagde verzending en
         gaat de batch terug in de buffer. */
      const uit=await resp.json().catch(()=>({}));
      const g=Number(uit&&uit.geschreven);
      if(Number.isFinite(g)&&g>=batch.length){
        _atNoteer(true,resp.status,batch.length,'',g);
      }else{
        const gezien=Number.isFinite(g)?g:0;
        console.warn('Live-log: de Worker antwoordde ok maar schreef '+gezien+' van '+batch.length+' regels weg');
        _atNoteer(false,resp.status,batch.length,
          'aangenomen maar niet weggeschreven: '+gezien+' van '+batch.length,gezien);
        _atBuffer.unshift(...batch);
      }
    }
  }catch(e){
    console.warn('D1-log netwerkfout:',e.message);
    _atNoteer(false,null,batch.length,e.message||'netwerkfout');
    // Netwerkfout: batch niet weggooien maar terugzetten (was: stil verlies)
    _atBuffer.unshift(...batch);
  }
  // FIX: cap tegen onbegrensde groei als Airtable lang onbereikbaar is
  while(_atBuffer.length>200) _atBuffer.shift();
  // FIX: opnieuw inplannen — voorheen bleef een mislukte/resterende batch
  // hangen tot de vólgende log-event; nu wordt er vanzelf opnieuw geprobeerd.
  if(_atBuffer.length){ clearTimeout(_atTimer); _atTimer=setTimeout(flushAirtable, 15000); }
}

// ════════════════════════════════════════
//  BUGMELDER — Airtable (Type=bug) + e-mail-fallback
// ════════════════════════════════════════
/* De verbindstaat voor de bugmelding (06-10-2026). Tot die datum las
   _bugDiag() `isConnected`, een naam die nergens bestaat: elke bugmelding zei
   "Verbinding: onbekend". De vlag heet `connected`, en de demo telt apart —
   een melding uit de demo is geen melding over een echte auto. Puur genoeg om
   los te toetsen: test-bugdiag.js. */
function _bugVerbinding(){
  if(typeof connected==='undefined') return 'onbekend';
  if(!connected) return 'niet verbonden';
  return (typeof demoMode!=='undefined' && demoMode) ? 'demo' : 'verbonden';
}
function _bugDiag(){
  let android='?', plat='web', native=false;
  try{ const c=window.Capacitor; native=!!c?.isNativePlatform?.(); plat=c?.getPlatform?.()||'web';
    const m=navigator.userAgent.match(/Android\s+([\d.]+)/); if(m) android=m[1]; }catch(e){ console.warn('Android-versie niet uit te lezen voor de bugmelding, blijft op "?"', e); }
  const v=(typeof vehicleInfo!=='undefined'&&vehicleInfo)||{};
  let conn='onbekend';
  try{ conn=_bugVerbinding(); }catch(e){ console.warn('Verbindingsstatus niet uit te lezen voor de bugmelding, blijft op "onbekend"', e); }
  let lastErr='';
  try{ lastErr=(_btLog||[]).filter(l=>l.type==='err'||l.type==='warn').slice(-3).map(l=>l.msg).join(' | '); }catch(e){ console.warn('Laatste fouten niet uit de BT-log te halen voor de bugmelding', e); }
  return {
    device:`${plat}${native?' APK':' browser'} · Android ${android}`,
    app:String(typeof APP_VERSION!=='undefined'?APP_VERSION:'?'),
    user:String((typeof currentUser!=='undefined'&&currentUser?.name)||''),
    role:String((typeof currentUser!=='undefined'&&currentUser?.role)||''),
    merk:String(v.merk||''), model:String(v.model||''), year:String(v.year||''),
    voertuig:[v.merk,v.model,v.year].filter(Boolean).join(' ')||'—',
    protocol:String((typeof selectedNetwork!=='undefined'&&selectedNetwork?.name)||'—'),
    conn, lastErr
  };
}

/* De VIN gaat met de bugmelding mee als WMI:pseudoniem, precies zoals in de
   logkolom (_plVinVoorLog, §7 van PIDLANE.md) — nooit ruw. _bugDiag() zelf
   draagt de VIN niet meer, zodat een nieuw veld of een nieuwe weergave hem
   niet per ongeluk ruw kan oppakken. Async: het pseudoniem is een SHA-256. */
async function _bugDiagMetVin(){
  const d=_bugDiag();
  const v=(typeof vehicleInfo!=='undefined'&&vehicleInfo)||{};
  d.vin=await _plVinVoorLog(v.vin);
  return d;
}

async function openBugReport(){
  try{ const m=document.getElementById('btLogModal'); if(m) m.style.display='none'; }catch(e){ /* stil: element kan al weg zijn */ }
  try{ if(typeof closeKebab==='function') closeKebab(); }catch(e){ console.warn('Kebabmenu niet gesloten bij het openen van de bugmelding', e); }
  const d=await _bugDiagMetVin();
  let ov=document.getElementById('bugModal');
  if(!ov){ ov=document.createElement('div'); ov.id='bugModal';
    ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9700;display:flex;align-items:center;justify-content:center;padding:16px';
    document.body.appendChild(ov); }
  ov.innerHTML=`
    <div style="background:var(--sur);border:1px solid var(--bd);border-radius:14px;max-width:520px;width:100%;max-height:88vh;display:flex;flex-direction:column;overflow:hidden">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--bd)">
        <strong style="font-size:15px">🐞 Meld een bug</strong>
        <button onclick="document.getElementById('bugModal').style.display='none'" style="border:none;background:none;color:var(--tx3);font-size:20px;cursor:pointer">✕</button>
      </div>
      <div style="overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:12px">
        <div style="font-size:12px;color:var(--tx3);line-height:1.5;background:var(--sur2);border:1px solid var(--bd);border-radius:8px;padding:8px 10px">
          📎 Automatisch meegestuurd: ${d.device} · app ${d.app} · ${d.voertuig} · ${d.protocol} · ${d.conn}${d.user?' · je account ('+d.user+')':''}${d.vin?' · voertuig-ID '+d.vin+' (pseudoniem van het chassisnummer, niet het nummer zelf)':''}
        </div>
        <div>
          <label style="font-size:13px;font-weight:700;display:block;margin-bottom:5px">Wat ging er mis? *</label>
          <textarea id="bugDesc" rows="3" placeholder="Beschrijf de bug…" style="width:100%;padding:10px;background:var(--sur2);border:1.5px solid var(--bd2);border-radius:8px;font-size:13px;color:var(--tx);outline:none;resize:vertical;box-sizing:border-box"></textarea>
        </div>
        <div>
          <label style="font-size:13px;font-weight:700;display:block;margin-bottom:5px">Hoe kunnen we het nadoen?</label>
          <textarea id="bugRepro" rows="3" placeholder="Stap 1… Stap 2… Wat gebeurde er, en wat verwachtte je?" style="width:100%;padding:10px;background:var(--sur2);border:1.5px solid var(--bd2);border-radius:8px;font-size:13px;color:var(--tx);outline:none;resize:vertical;box-sizing:border-box"></textarea>
        </div>
        <div id="bugMsg" style="font-size:12px;min-height:16px"></div>
        <div style="display:flex;gap:8px">
          <button onclick="submitBugReport(this)" style="flex:1;padding:11px;border-radius:9px;border:none;background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;font-size:14px;font-weight:800;cursor:pointer">Verstuur</button>
          <button onclick="bugEmailFallback()" title="Open je e-mail naar support" style="padding:11px 12px;border-radius:9px;border:1px solid var(--bd);background:var(--sur2);color:var(--tx2);font-size:13px;font-weight:700;cursor:pointer">✉ E-mail</button>
        </div>
      </div>
    </div>`;
  ov.style.display='flex';
  setTimeout(()=>{ try{ document.getElementById('bugDesc').focus(); }catch(e){ /* stil: element kan al weg zijn */ } },50);
}

async function submitBugReport(btn){
  const desc=(document.getElementById('bugDesc')?.value||'').trim();
  const repro=(document.getElementById('bugRepro')?.value||'').trim();
  const msgEl=document.getElementById('bugMsg');
  if(!desc){ if(msgEl){ msgEl.style.color='var(--rd)'; msgEl.textContent='Vul eerst een korte beschrijving in.'; } return; }
  const d=await _bugDiagMetVin();
  if(btn){ btn.disabled=true; btn.textContent='Versturen…'; }
  const rec={ fields:{
    Timestamp:new Date().toISOString(), Type:'bug', Message:desc.slice(0,500),
    Repro:repro.slice(0,2000), Device:d.device, AppVersion:d.app,
    User:d.user, Role:d.role, Merk:d.merk, Model:d.model, Year:d.year, VIN:d.vin,
    Protocol:d.protocol, DTC:(d.lastErr||'').slice(0,500)
  }};
  let ok=false;
  try{
    if(typeof AIRTABLE_URL!=='undefined' && AIRTABLE_URL){
      const resp=await plFetch(AIRTABLE_URL,{ method:'POST',
        json:{records:[rec],typecast:true} });
      ok=resp.ok;
    }
  }catch(e){ ok=false; }
  if(ok){
    if(msgEl){ msgEl.style.color='var(--gn)'; msgEl.textContent='✓ Bug gemeld — bedankt!'; }
    try{ if(typeof showToast==='function') showToast('🐞 Bug gemeld, bedankt!',3000); }catch(e){ /* stil: melding mag nooit de stroom breken */ }
    setTimeout(()=>{ try{ document.getElementById('bugModal').style.display='none'; }catch(e){ /* stil: element kan al weg zijn */ } },1200);
  }else{
    if(msgEl){ msgEl.style.color='var(--or)'; msgEl.innerHTML='Verzenden lukte niet. Gebruik de <b>✉ E-mail</b>-knop om het naar support te sturen.'; }
    if(btn){ btn.disabled=false; btn.textContent='Opnieuw'; }
  }
}

function bugEmailFallback(){
  const desc=(document.getElementById('bugDesc')?.value||'').trim();
  const repro=(document.getElementById('bugRepro')?.value||'').trim();
  const d=_bugDiag();
  const body=
'-- Bugmelding PidLane --\n\n'+
'Wat ging er mis:\n'+(desc||'(niet ingevuld)')+'\n\n'+
'Hoe na te doen:\n'+(repro||'(niet ingevuld)')+'\n\n'+
'-- Automatische info --\n'+
'App: '+d.app+'\n'+
'Toestel: '+d.device+'\n'+
'Gebruiker: '+d.user+' ('+d.role+')\n'+
'Voertuig: '+d.voertuig+'\n'+
'Protocol: '+d.protocol+'\n'+
'Verbinding: '+d.conn+'\n'+
'Laatste fouten: '+(d.lastErr||'—');
  const url='mailto:support@pidlane.nl?subject='+encodeURIComponent('PidLane bug - '+(desc.slice(0,50)||'melding'))+'&body='+encodeURIComponent(body);
  try{ window.location.href=url; }catch(e){ try{ window.open(url,'_blank'); }catch(_){ log('Geen mailclient gevonden — mail de melding zelf naar support@pidlane.nl','warn'); } }
}

// ════════════════════════════════════════
// API KEY UI
// ════════════════════════════════════════
// ════════════════════════════════════════
// API KEY UI
// ════════════════════════════════════════
function updateApiPill(){
  const p=document.getElementById('apiPill'); if(!p) return;
  // Proxy-modus: AI loopt via de Worker (sleutel server-side) -> altijd beschikbaar.
  if(typeof PROXY_URL!=='undefined' && PROXY_URL){
    p.textContent='🤖 AI ✓ (proxy)';
    p.className='api-pill kebab-item set';
    return;
  }
  const hasKey=window.anthropicKey?.startsWith('sk-ant-');
  p.textContent=hasKey?'🤖 AI-sleutel ✓':'🤖 AI-sleutel';
  p.className='api-pill kebab-item '+(hasKey?'set':'unset');
}

const localLog=[];
// Uitleesbaar maken voor pidlane-logboek.js. Bewust een kopie: het logboek
// mag lezen, nooit schrijven of afkappen.
window.plLokaalLog=function(){ return localLog.slice(); };
// ── De geheugen-cap van de app-log (#72, 02-09-2026) ──────────────────
// Hier stond `if(localLog.length>500) localLog.shift();` — een ringbuffer die
// STIL afkapte. Wie het logboek opensloeg na een rit van een half uur zag een
// lijst die er compleet uitzag en dat niet was: het begin ontbrak, zonder dat
// er iets over gezegd werd. En wat er als eerste uit rolt is juist het oudste:
// de opstart, de protocolkeuze, de eerste opruimacties.
//
// Dat is dezelfde vorm waarin #29 maanden bleef staan — een bron die stil
// minder oplevert dan hij belooft, zonder dat er iets fout gaat. Drie lezers
// hebben er last van: het logboekscherm, de gebundelde logexport, en de
// bugmelding.
//
// De BT-log doet dit al goed (`pidlane-btflow.js`): kop én staart bewaren met
// een zichtbare regel ertussen. Hier nu hetzelfde, met de getallen naar het
// volume van deze log geschaald — de app-log is de rustigste van de twee, dus
// een hogere cap kost weinig geheugen en dekt een lange rit compleet.
const APPLOG_CAP=1200, APPLOG_KOP=300, APPLOG_STAART=700;
function log(msg,type='',opties){
  const bar=document.getElementById('logbar');
  const ts=new Date().toTimeString().slice(0,8);
  const row=document.createElement('div'); row.className='le';
  row.innerHTML=`<span class="lt2">${ts}</span><span class="lm ${type}">${msg}</span>`;
  bar.appendChild(row); bar.scrollTop=bar.scrollHeight;
  while(bar.children.length>100) bar.removeChild(bar.firstChild);
  // `t` is de epoch-tijd erbij (#75). `ts` is alleen "HH:MM:SS" en dus niet te
  // vergelijken met een starttijd — de testrun telde daardoor de hele
  // ringbuffer als "meldingen sinds het begin van deze run", inclusief regels
  // van vóór de run. Zie PIDLANE-CONTRACT.md §6: tijden zijn epoch, de
  // kloktijd is voor het scherm.
  localLog.push({ts,t:Date.now(),type,msg});
  try{ liveLogWrite(`[${ts}] [${(type||'info').toUpperCase()}] ${msg}`); }catch(e){ console.warn('liveLogWrite() faalde — deze regel ontbreekt in het live logbestand', e); }
  if(localLog.length>APPLOG_CAP){
    const kop=localLog.slice(0,APPLOG_KOP), staart=localLog.slice(-APPLOG_STAART);
    const weg=localLog.length-kop.length-staart.length;
    localLog.length=0;
    localLog.push(...kop,{ts,t:Date.now(),type:'info',msg:`… ${weg} regels weggelaten (geheugen-cap) …`},...staart);
  }
  /* WIE ZIJN EIGEN REGEL AL STUURT, STUURT HEM NIET TWEE KEER (#256).
     `validateAndSmooth()` doet zelf een logToSheets('outlier', …) mét pid,
     waarde en reden erbij. De doorgifte hieronder stuurde diezelfde
     gebeurtenis nog een keer, kaler, en dan telt elke telling over de tabel
     dubbel. */
  if(opties&&opties.geenAirtable) return;
  if(type==='err')  logToSheets('error',  msg);
  /* DE HAAKJES (#256). Hier stond `type==='warn'&&a||b||c`, en `&&` bindt
     sterker dan `||` — dus élke regel met "sprong" of "outlier" erin ging als
     uitschieter mee, ongeacht het niveau. Vandaag viel er niets in, maar het
     is een substringtoets op Nederlandse woorden: "oorsprong" bevat "sprong". */
  if(type==='warn'&&(msg.includes('buiten')||msg.includes('sprong')||msg.includes('outlier'))) logToSheets('outlier',msg);
}
