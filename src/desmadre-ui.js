const $=id=>document.getElementById(id);
let s=null;
const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n;};
function btn(text,fn,secondary=false){const b=el('button',text,secondary?'secondary':'primary');b.onclick=()=>run(fn);return b;}
function run(fn){try{fn();$('errors').textContent='';render();}catch(e){$('errors').textContent=e.message;}}
function nameFields(){const old=[...$('names').querySelectorAll('input')].map(n=>n.value);$('names').replaceChildren(...Array.from({length:Number($('count').value)},(_,i)=>{const n=el('input');n.value=old[i]||'';n.placeholder='Comadre '+(i+1);n.maxLength=24;n.setAttribute('aria-label','Jugador '+(i+1));return n;}));}
function card(c,fn){const box=el(fn?'button':'div','','card');box.style.backgroundColor=c.color||'#584279';box.append(el('div',(c.category||'Original')+(c.region?' · '+c.region:''),'tag'),el('span',c.icon||'✨','icon'),el('strong',c.name),el('small',c.description||''));if(c.region&&c.flavor)box.append(el('small',c.flavor,'flavor'));if(fn)box.onclick=()=>run(fn);return box;}
function pane(title,txt,buttons){$('action').append(el('h2',title),el('p',txt),...buttons);}
function render(){
 $('setup').hidden=!!s;$('game').hidden=!s;if(!s)return;
 $('round').textContent='Ronda '+s.round+' / '+ROUND_MAX+' · '+s.deck.length+' en mazo';
 $('scores').replaceChildren(...s.players.map((p,i)=>{const x=el('div','','score'+(i===s.turn?' current':''));x.append(el('strong',p.name+(p.mascot?' '+p.mascot.icon:'')),el('b',p.fame+' / '+GOAL),el('small','🫖 '+p.chisme+' chisme · '+p.hand.length+' cartas · '+p.looks.length+' looks'));return x;}));
 $('venue').hidden=!s.venue;$('venue').textContent=s.venue?'📍 '+s.venue.state+' · '+s.venue.name+' — '+s.venue.description:'';
 $('last').textContent=s.last;$('action').replaceChildren();$('hand').replaceChildren();$('mascots').replaceChildren();$('looks').replaceChildren();$('yourStuff').hidden=true;
 const p=s.players[s.turn],q=s.pending;
 if(s.phase==='winner'){pane('¡La jota coronada! 👑',s.players[s.winner].name+' · '+s.players[s.winner].fame+' fama', [btn('Otra noche',()=>{s=null;})]);return;}
 if(s.phase==='pass'){pane('Pasa el teléfono',p.name+', es tu turno. Nadie más debe mirar tu mano.',[btn('Soy '+p.name+' · ver mano',()=>reveal(s))]);return;}
 if(s.phase==='play'){
  pane(p.name+', sirve el drama','Ya robaste. Elige una carta. Las cartas de match, veneno y cabaret abren decisiones.',[]);
  $('yourStuff').hidden=false;$('hand').replaceChildren(...p.hand.map(c=>card(c,()=>play(s,c.id))));
  $('mascots').replaceChildren(...(p.mascot?[card(p.mascot)]:s.reserve.map(c=>card(c,()=>chooseMascot(s,c.id)))));$('looks').replaceChildren(...p.looks.map(c=>card(c)));return;
 }
 if(s.phase==='target'){pane('¿A quién, comadre?',q.card.name+' · '+q.card.description,s.players.map((r,i)=>i===s.turn?null:btn(r.name,()=>target(s,i))).filter(Boolean));return;}
 if(s.phase==='response-pass'){pane('Pasa el teléfono',s.players[q.target].name+', tienes una decisión pendiente.',[btn('Ver decisión',()=>openResponse(s))]);return;}
 if(s.phase==='response'){
  const rival=s.players[q.target],match=q.card.kind==='match';
  const b=match?[btn('¡Sí al match ficticio!',()=>respond(s,'accept')),btn('Paso, gracias',()=>respond(s,'decline'),true)]:[btn('Pagar '+shieldCost(s)+' chisme y defenderme',()=>respond(s,'shield')),btn('Recibir la leída',()=>respond(s,'take'),true)];
  if(!match&&rival.chisme<shieldCost(s))b[0].disabled=true;
  pane(q.card.name,match?'Una alianza de personajes, no una cita real. Puedes decir que no sin perder puntos.':q.card.description,b);return;
 }
 if(s.phase==='challenge'){pane(q.card.name,q.card.effect.prompt,[btn('Acepto el reto ficticio',()=>challenge(s,'perform')),btn('Paso · +1 chisme',()=>challenge(s,'skip'),true)]);return;}
 if(s.phase==='vote-pass'){pane('El jurado decide',s.players[q.voters[q.votes.length]].name+', toma el teléfono. Tu voto no se muestra individualmente.',[btn('Ver boleta',()=>openVote(s))]);return;}
 if(s.phase==='vote'){pane(q.card.name,'¿El personaje sirvió el reto creativo? Vota sobre el acto, no sobre la persona.',[btn('Sirvió ✨',()=>ballot(s,'yes')),btn('Le faltó brillo',()=>ballot(s,'no'),true),btn('Me abstengo',()=>ballot(s,'skip'),true)]);return;}
 if(s.phase==='end'){pane('Turno cerrado',s.last,[btn('Siguiente comadre →',()=>end(s))]);}
}
for(let i=2;i<=8;i++)$('count').append(el('option',String(i)));
$('count').onchange=nameFields;nameFields();
$('start').onclick=()=>run(()=>{const mixed=$('mixed').checked;const data=ALL_CARDS.filter(c=>(mixed||c.id.startsWith('D')||c.id.startsWith('A')||c.pile==='reserve')&&($('afterPack').checked||!c.id.startsWith('A')));s=start(data,[...$('names').querySelectorAll('input')].map(n=>n.value),Math.random,$('tour').checked?PLAZAS:[]);});
$('reset').onclick=()=>{if(confirm('¿Cerrar esta partida?'))run(()=>{s=null;});};
$('catalog').onclick=()=>{$('catalogue').hidden=!$('catalogue').hidden;if(!$('catalogue').hidden)$('catalogue').replaceChildren(...ALL_CARDS.filter(c=>c.id.startsWith('D')||c.id.startsWith('A')).map(c=>card(c)));};
