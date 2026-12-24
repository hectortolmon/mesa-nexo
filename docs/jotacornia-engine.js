export function shuffle(cards,random=Math.random){const a=[...cards];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function start(cards,names,random=Math.random){
 if(names.length<2||names.length>8)throw Error('Elige de 2 a 8 jugadores.');
 const deck=shuffle(cards.filter(c=>c.pile==='deck'),random);
 const players=names.map((name,i)=>({name:name.trim().slice(0,24)||'Comadre '+(i+1),score:0,hand:[],table:[],mascot:null}));
 for(let i=0;i<4;i++)for(const p of players)p.hand.push(deck.pop());
 return {deck,players,reserve:cards.filter(c=>c.pile==='reserve'),discard:[],turn:0,phase:'pass',winner:null,last:'Empieza la partida.',random};
}
function take(s){if(!s.deck.length)s.deck=shuffle(s.discard.splice(0),s.random);return s.deck.pop();}
export function reveal(s){if(s.phase!=='pass'||s.winner!==null)throw Error('No corresponde revelar.');s.phase='draw';}
export function draw(s){if(s.phase!=='draw')throw Error('No corresponde robar.');const c=take(s);if(c)s.players[s.turn].hand.push(c);s.phase=s.players[s.turn].hand.length?'play':'end';}
export function mascot(s,id){const p=s.players[s.turn],i=s.reserve.findIndex(c=>c.id===id);if(s.phase==='pass'||s.phase==='winner'||p.mascot||i<0)throw Error('Mascota no disponible.');p.mascot=s.reserve.splice(i,1)[0];}
export function play(s,id){
 if(s.phase!=='play')throw Error('No puedes jugar ahora.');
 const p=s.players[s.turn],i=p.hand.findIndex(c=>c.id===id);if(i<0)throw Error('Carta no disponible.');
 const c=p.hand.splice(i,1)[0],e=c.effect||{},others=s.players.filter(x=>x!==p),leader=[...others].sort((a,b)=>b.score-a.score)[0],last=[...others].sort((a,b)=>a.score-b.score)[0];
 let gain=(e.fame||0)+(leader.score>p.score?(e.bonus||0):0)+(p.table.length>=2?(e.tableBonus||0):0);
 if(e.steal){const n=Math.min(leader.score,e.steal);leader.score-=n;gain+=n;}
 if(e.loss)leader.score=Math.max(0,leader.score-e.loss);
 if(e.all)for(const q of others)q.score=Math.max(0,q.score-e.all);
 if(e.gift)last.score++;
 p.score+=gain;
 if(c.kind==='display')p.table.push(c);
 for(let j=0;j<(e.draw||0);j++){const t=take(s);if(t)p.hand.push(t);}
 if(c.kind!=='display')s.discard.push(c);
 s.last=p.name+' jugó '+c.name+' · '+gain+' fama.';
 const w=s.players.findIndex(q=>q.score>=18);
 if(w>=0){s.winner=w;s.phase='winner';}else s.phase='end';
 return c;
}
export function next(s){if(s.phase!=='end')throw Error('Termina tu turno primero.');s.turn=(s.turn+1)%s.players.length;s.phase='pass';}
