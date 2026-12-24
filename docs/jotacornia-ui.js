import {start,reveal,draw,mascot,play,next} from './jotacornia-engine.js';
const $=id=>document.getElementById(id);
let all=[],s=null;
const node=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;};
function names(){const old=[...$('names').querySelectorAll('input')].map(x=>x.value);$('names').replaceChildren(...Array.from({length:Number($('count').value)},(_,i)=>{const n=node('input');n.value=old[i]||'';n.placeholder='Comadre '+(i+1);n.maxLength=24;n.setAttribute('aria-label','Nombre de jugador '+(i+1));return n;}));}
for(let i=2;i<=8;i++)$('count').append(node('option',String(i)));
$('count').onchange=names;names();
function card(c,click,mini=false){const b=node('button','',mini?'card mini':'card');b.style.backgroundColor=c.color;b.append(node('span',c.icon),node('strong',c.name));if(!mini)b.append(node('small',c.description));b.disabled=!click;if(click)b.onclick=()=>run(click);return b;}
function run(fn){try{fn();$('error').textContent='';render();}catch(e){$('error').textContent=e.message;}}
function render(){
 $('setup').hidden=!!s;$('game').hidden=!s;if(!s)return;
 $('scores').replaceChildren(...s.players.map((p,i)=>{const n=node('div',p.name+(p.mascot?' '+p.mascot.icon:''),'score'+(i===s.turn?' active':''));n.append(node('strong',p.score+' / 18'),node('span',p.hand.length+' cartas · '+p.table.length+' en escaparate'));return n;}));
 $('last').textContent=s.last;$('private').hidden=s.phase!=='pass';$('turn').hidden=['pass','winner'].includes(s.phase);$('winner').hidden=s.phase!=='winner';const p=s.players[s.turn];$('who').textContent=p.name;$('name').textContent=p.name;
 $('phase').textContent=({draw:'1. Roba una carta',play:'2. Juega una carta',end:'3. Termina el turno'})[s.phase]||'';
 $('draw').disabled=s.phase!=='draw';$('next').disabled=s.phase!=='end';
 if(s.phase==='pass'||s.phase==='winner'){$('hand').replaceChildren();$('table').replaceChildren();$('mascots').replaceChildren();}
 else{$('hand').replaceChildren(...p.hand.map(c=>card(c,s.phase==='play'?()=>play(s,c.id):null)));$('table').replaceChildren(...p.table.map(c=>card(c,null)));$('mascots').replaceChildren(...(p.mascot?[card(p.mascot,null,true)]:s.reserve.map(c=>card(c,()=>mascot(s,c.id),true))));}
 if(s.winner!==null)$('winName').textContent=s.players[s.winner].name+' · '+s.players[s.winner].score+' fama';
}
$('start').onclick=()=>run(()=>{s=start(all,[...$('names').querySelectorAll('input')].map(n=>n.value));});
$('reveal').onclick=()=>run(()=>reveal(s));$('draw').onclick=()=>run(()=>draw(s));$('next').onclick=()=>run(()=>next(s));$('restart').onclick=()=>run(()=>{s=null;});$('reset').onclick=()=>{if(confirm('¿Terminar la partida?'))run(()=>{s=null;});};
try{const r=await fetch('./jotacornia.json');if(!r.ok)throw Error();all=(await r.json()).cards;if(all.length!==108)throw Error();$('start').disabled=false;$('load').textContent='108 cartas listas · mascotas opcionales.';}catch{$('load').textContent='No se pudieron cargar las cartas. Actualiza la página.';}
