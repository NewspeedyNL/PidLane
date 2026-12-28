// ═══════════════════════════════════════════════════════════════════
// pidlane-checkopmaak.js — PLCheck: één opmaak voor de checkpagina's (19-11-2026)
// ───────────────────────────────────────────────────────────────────
// Wintercheck, Onderhoud, Klaar voor vertrek, Accu & elektrisch en Diensten.
// Sinds 25-12-2026 in stijl Glas: een heel scherm (.g-vol) met bovenaan de ring
// op de weg. De ring draait zolang de AI bezig is en neemt de kleur van de
// uitslag over. De CSS staat bij .plc-ov in pidlane-stijl.css.
// Puur: tekst in, HTML uit (op ov() en zetKeus() na). Geen bus-I/O.
// Laadt vóór pidlane-koopcheck.js. Test: test-checkopmaak.js
// ═══════════════════════════════════════════════════════════════════
(function(){
'use strict';
function esc(s){ return String(s===null || s===undefined ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function ic(naam){ return typeof plIcoon==='function' ? plIcoon(naam) : ''; }

/* Het venster zelf: één klasse in plaats van een eigen verloop per check. */
function ov(el){
  if(!el) return el;
  el.className='plc-ov g-vol kl-vol';
  el.style.cssText='';
  return el;
}
/* De kop: merk, ✕ rechtsboven, de ring en eronder titel en één zin uitleg.
   sluit = de onclick-tekst van het kruisje (weglaten: geen kruisje), terug =
   idem voor een stap terug. In de ring het icoon (ic), of een meetwaarde:
   getal + eenheid. soort = groen/oranje/rood/bezig; deel = 0–100 vult de rand.
   tekst mag HTML zijn (eigen invoer gaat er dus ge-escaped in bij de aanroeper). */
function kop(o){
  return '<div class="fc-land laag g-weg" aria-hidden="true"></div>'+
    '<div class="fc-kop"><div class="fc-t cv-merk">Pid<span>Lane</span></div>'+
      (o.terug ? '<button type="button" class="fc-x" onclick="'+esc(o.terug)+'" aria-label="Terug">'+ic('terug')+'</button>' : '')+
      (o.sluit ? '<button type="button" class="fc-x" onclick="'+esc(o.sluit)+'" aria-label="Sluiten">'+ic('kruis')+'</button>' : '')+'</div>'+
    uitslag(o);
}
/* Alleen de ring met titel en uitleg: de uitslag ín een pagina. o als bij kop(). */
function uitslag(o){
  const meter=typeof o.deel==='number';
  return '<div class="cv-kop">'+ring(o, meter)+
    (o.titel ? '<h2 class="cv-t">'+esc(o.titel)+'</h2>' : '')+(o.tekst ? '<div class="cv-sub">'+o.tekst+'</div>' : '')+'</div>';
}
function ring(o, meter){
  return '<div class="fc-ring klein'+(o.soort ? ' '+esc(o.soort) : '')+(meter ? ' plc-meter' : '')+'"'+
      (meter ? ' style="--g-deel:'+Math.max(0, Math.min(100, Math.round(o.deel)))+'%"' : '')+(o.getal===undefined ? ' aria-hidden="true"' : '')+'>'+
      (o.getal===undefined ? ic(o.ic) : '<b'+((String(o.getal).length>4 || o.getal==='100%') ? ' class="smal"' : '')+'>'+esc(o.getal)+'</b><small'+(String(o.eenheid).length>7 ? ' class="smal"' : '')+'>'+esc(o.eenheid)+'</small>')+'</div>';
}
/* Een ring die al op de pagina staat een nieuwe stand geven (o als bij kop). */
function zetRing(id, o){
  const el=document.getElementById(id); if(!el) return;
  const nieuw=document.createElement('div'); nieuw.innerHTML=ring(o, typeof o.deel==='number');
  nieuw.firstChild.id=id; el.replaceWith(nieuw.firstChild);
}
function kaart(html, extra){ return '<div class="fc-blok'+(extra ? ' '+esc(extra) : '')+'">'+html+'</div>'; }
/* Uitleg is een rustige regel; alleen 'let' krijgt een vlak met een icoon. */
function tip(html, soort){
  return soort==='let' ? '<div class="fc-melding oranje" data-soort="let">'+ic('lampje')+'<span>'+html+'</span></div>'
    : '<p class="kl-noot" data-soort="info">'+html+'</p>';
}
/* Eén primaire knop per pagina, de rest secundair. */
function knop(label, onclick, soort, icoon){
  return '<button type="button" class="fc-k'+(soort==='sec' ? '' : ' hoofd')+'" onclick="'+esc(onclick)+'">'+(icoon||'')+esc(label)+'</button>';
}
function stappen(lijst){
  return kaart(lijst.map(function(s, i){
    return '<div class="plc-stap"><span class="plc-nr">'+(i+1)+'</span><div><b>'+esc(s[0])+'</b><small>'+esc(s[1])+'</small></div></div>';
  }).join(''));
}
/* Regels om te lezen, niet om op te tikken: [icoon, titel, uitleg, soort, waarde]. */
function regels(lijst){
  return '<div class="fc-rijen">'+lijst.map(function(r){
    return '<div class="fc-rij plc-los"><div class="fc-s'+(r[3] ? ' '+esc(r[3]) : '')+'">'+r[0]+'</div><span>'+esc(r[1])+(r[2] ? '<small>'+esc(r[2])+'</small>' : '')+'</span>'+
      (r[4]===undefined ? '' : '<b>'+esc(r[4])+'</b>')+'</div>';
  }).join('')+'</div>';
}
/* Een veld met zijn label erin. invoer = de HTML van het veld zelf. */
function veld(label, invoer){ return '<label class="kl-veld"><span>'+esc(label)+'</span>'+invoer+'</label>'; }
/* Keuzeknoppen naast elkaar; de gekozen krijgt .aan. lijst = [[waarde, label]]. */
function keus(naam, lijst, gekozen, onclick, label){
  return (label ? '<div class="plc-keus-t">'+esc(label)+'</div>' : '')+'<div class="plc-keus" role="radiogroup">'+lijst.map(function(x){
    return '<button type="button" class="plc-keus-knop'+(x[0]===gekozen ? ' aan' : '')+'" data-keus="'+esc(naam)+'" data-r="'+esc(x[0])+'"'+
      ' role="radio" aria-checked="'+(x[0]===gekozen)+'" onclick="'+esc(onclick.replace('$', x[0]))+'">'+esc(x[1])+'</button>';
  }).join('')+'</div>';
}
/* De keuze wisselen zonder de pagina opnieuw te tekenen. */
function zetKeus(naam, waarde){
  if(typeof document==='undefined') return;
  document.querySelectorAll('.plc-keus-knop[data-keus="'+naam+'"]').forEach(function(b){
    const aan=b.getAttribute('data-r')===waarde;
    b.classList.toggle('aan', aan); b.setAttribute('aria-checked', String(aan));
  });
}
/* Eén regel stand onder de knoppen; de ring leest data-s mee (bezig, ok, warn, err). */
function stand(soort, tekst){ return '<div class="kl-meld" data-s="'+esc(soort)+'" role="status">'+esc(tekst)+'</div>'; }
/* Het antwoord van de AI. De prompts vragen "KOPJE: tekst" per regel; elk kopje
   wordt een tussenkop. Zonder kopjes blijft het gewoon de hele tekst. */
function antwoord(tekst){
  const d=[];
  String(tekst===null || tekst===undefined ? '' : tekst).split('\n').forEach(function(r){
    const m=/^[\s*#]*([A-Z][A-Z \/-]*[A-Z])[ *]*:[ *]*(.*)$/.exec(r);
    if(m) d.push({ kop:m[1], r:[m[2]] });
    else if(d.length) d[d.length-1].r.push(r);
    else d.push({ kop:'', r:[r] });
  });
  return '<div class="fc-blok plc-antw">'+d.map(function(x){
    const t=x.r.join('\n').trim(); if(!x.kop && !t) return '';
    const go=/^GO \/ NO-?GO$/.test(x.kop) ? /^\W*(NO[- ]?GO|GO)\b/i.exec(t) : null;
    return '<section'+(go ? ' data-go="'+(/^no/i.test(go[1]) ? 'nee' : 'ja')+'"' : '')+'>'+(x.kop ? '<h3>'+esc(x.kop)+'</h3>' : '')+'<p>'+esc(t)+'</p></section>';
  }).join('')+'</div>';
}
/* Een keuzevenster: ring, titel, uitleg en één regel per keuze.
   keuzes = [[icoon, titel, uitleg, onclick], …]. */
function keuzes(o, lijst){
  return pagina(kop(o)+'<div class="fc-rijen">'+lijst.map(function(k){
    return '<button type="button" class="fc-rij" onclick="'+esc(k[3])+'"><div class="fc-s">'+k[0]+'</div><span>'+esc(k[1])+'<small>'+esc(k[2])+'</small></span>'+ic('verder')+'</button>';
  }).join('')+'</div>');
}
/* Een los venster boven de rest (de modal-band); één keer gemaakt, daarna hergebruikt. */
function venster(id, html){
  let m=document.getElementById(id);
  if(!m){ m=ov(document.createElement('div')); m.classList.add('plc-boven'); m.id=id; document.body.appendChild(m); m.innerHTML=html; }
  m.style.display='flex'; m.scrollTop=0;
  return m;
}
function pagina(binnen){ return '<div class="fc-doos">'+binnen+'</div>'; }

window.PLCheck = { esc:esc, ic:ic, ov:ov, kop:kop, uitslag:uitslag, zetRing:zetRing, kaart:kaart, tip:tip, knop:knop, stappen:stappen, regels:regels, veld:veld, keus:keus, zetKeus:zetKeus, stand:stand, antwoord:antwoord, keuzes:keuzes, venster:venster, pagina:pagina };
})();
