export const GOAL=24,CHISME_MAX=6,ROUND_MAX=16;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function shuffle(cards,random=Math.random){const a=[...cards];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const add=(p,f=0,c=0)=>{p.fame=Math.max(0,p.fame+f);p.chisme=clamp(p.chisme+c,0,CHISME_MAX);};
export function start(cards,names,random=Math.random,venues=[]){
 need(names.length>=2&&names.length<=8,'De 2 a 8 personas, comadre.');
 need(new Set(cards.map(c=>c.id)).size===cards.length,'IDs repetidos en el mazo.');
 const deck=shuffle(cards.filter(c=>c.pile==='deck'),random),reserve=cards.filter(c=>c.pile==='reserve'),players=names.map((n,i)=>({name:String(n).trim().slice(0,24)||'Comadre '+(i+1),fame:0,chisme:2,hand:[],looks:[],mascot:null}));
 need(deck.length>=4*players.length,'No hay cartas suficientes.');
 for(let i=0;i<4;i++)for(const p of players)p.hand.push(deck.pop());
 const s={deck,reserve,players,discard:[],turn:0,round:1,phase:'pass',pending:null,last:'Que empiece el desmadre.',history:[],winner:null,random,venues:shuffle(venues,random),venue:null};nextVenue(s);return s;
}
function take(s){if(!s.deck.length)s.deck=shuffle(s.discard.splice(0),s.random);return s.deck.pop();}
function takeN(s,p,n){for(let i=0;i<n;i++){const c=take(s);if(c)p.hand.push(c);}}
function active(s){return s.players[s.turn];}
function opponents(s){return s.players.map((p,i)=>({p,i})).filter(x=>x.i!==s.turn);}
function leader(s){return [...opponents(s)].sort((a,b)=>b.p.fame-a.p.fame||a.i-b.i)[0].p;}
function low(s,exclude=false){return s.players.map((p,i)=>({p,i})).filter(x=>!exclude||x.i!==s.turn).sort((a,b)=>a.p.fame-b.p.fame||a.i-b.i)[0].p;}
export function shieldCost(s){return s.venue?.rule==='shield'?1:2;}
function nextVenue(s){s.venue=s.venues.shift()||null;if(s.venue?.rule==='welcome')s.players.forEach(p=>add(p,0,1));if(s.venue?.rule==='comeback')add(low(s),1);}
function winner(s,force=false){const ranked=s.players.map((p,i)=>({p,i})).sort((a,b)=>b.p.fame-a.p.fame||b.p.chisme-a.p.chisme||a.i-b.i);if(force||ranked[0].p.fame>=GOAL){s.winner=ranked[0].i;s.phase='winner';return true;}return false;}
function report(s,msg){s.last=msg;s.history.unshift(msg);s.history=s.history.slice(0,15);}
function finish(s,c,msg,display=false){
 if(display)active(s).looks.push(c);else s.discard.push(c);
 s.pending=null;report(s,msg);s.phase='end';winner(s);
}
export function reveal(s){
 need(s.phase==='pass','No toca revelar la mano.');
 takeN(s,active(s),1);s.phase=active(s).hand.length?'play':'end';
}
export function chooseMascot(s,id){
 need(s.phase==='play','Elige mascota en tu turno.');const p=active(s),i=s.reserve.findIndex(c=>c.id===id);
 need(!p.mascot&&i>=0,'Mascota no disponible.');p.mascot=s.reserve.splice(i,1)[0];
}
export function play(s,id){
 need(s.phase==='play','No puedes jugar ahora.');const p=active(s),i=p.hand.findIndex(c=>c.id===id);need(i>=0,'Carta no disponible.');
 const c=p.hand.splice(i,1)[0],e=c.effect||{},name=p.name;
 if(['shade','match','vote'].includes(c.kind)){
  s.pending={card:c,target:null,voters:[],votes:[]};
  s.phase=c.kind==='vote'?'challenge':'target';return;
 }
 let msg=name+' jugó '+c.name+'.';
 if(c.kind==='show'){
  const bonus=(e.condition==='behind'&&leader(s).fame>p.fame)||(e.condition==='table'&&p.looks.length>=2)||(e.condition==='chisme'&&p.chisme>=3);
  add(p,e.fame+(bonus?e.extra:0)+(s.venue?.rule==='spotlight'?1:0),e.chisme);finish(s,c,msg,true);return;
 }
 if(c.kind==='retro'){add(p,e.fame,e.chisme);takeN(s,p,(e.draw||0)+(s.venue?.rule==='retro'?1:0));finish(s,c,msg);return;}
 if(c.kind==='chaos'){
  if(e.event==='allChisme'){s.players.forEach(q=>add(q,0,e.amount));add(p,1);}
  else if(e.event==='comeback'){add(low(s),e.amount);add(p,0,1);}
  else if(e.event==='giftAll'){s.players.forEach(q=>add(q,e.amount));add(p,0,2);}
  else if(e.event==='swapChisme'){const q=opponents(s).sort((a,b)=>b.p.chisme-a.p.chisme||a.i-b.i)[0].p;[p.chisme,q.chisme]=[q.chisme,p.chisme];add(p,1);}
  if(s.venue?.rule==='after')add(p,0,1);finish(s,c,msg);return;
 }
 // The 96 original deck cards retain their original effects. Mini mascots stay in the reserve.
 if(!['display','event'].includes(c.kind))throw Error('Tipo de carta desconocido.');
 const l=leader(s);let gain=(e.fame||0)+(l.fame>p.fame?(e.bonus||0):0)+(p.looks.length>=2?(e.tableBonus||0):0);
 if(e.steal){const n=Math.min(l.fame,e.steal);add(l,-n);gain+=n;}
 if(e.loss)add(l,-e.loss);
 if(e.all)opponents(s).forEach(({p:q})=>add(q,-e.all));
 if(e.gift)add(low(s,true),1);
 add(p,gain);takeN(s,p,e.draw||0);finish(s,c,msg,c.kind==='display');
}
export function target(s,i){
 need(s.phase==='target'&&Number.isInteger(i)&&i>=0&&i<s.players.length&&i!==s.turn,'Rival inválido.');
 s.pending.target=i;s.phase='response-pass';
}
export function openResponse(s){need(s.phase==='response-pass','No hay respuesta pendiente.');s.phase='response';}
export function respond(s,decision){
 need(s.phase==='response','No hay respuesta pendiente.');const {card:c,target:i}=s.pending,e=c.effect,p=active(s),q=s.players[i];
 if(c.kind==='match'){
  need(['accept','decline'].includes(decision),'Respuesta inválida.');
  if(decision==='accept'){const extra=s.venue?.rule==='match'?1:0;add(p,e.own,extra);add(q,e.other,extra);}else add(p,0,1);
  finish(s,c,decision==='accept'?p.name+' y '+q.name+' hicieron match ficticio.':q.name+' pasó del match. '+p.name+' cosechó chisme.');return;
 }
 need(c.kind==='shade'&&['shield','take'].includes(decision),'Respuesta inválida.');
 const cost=shieldCost(s);if(decision==='shield'){need(q.chisme>=cost,'Te faltan fichas.');add(q,0,-cost);}else add(q,-e.loss);
 add(p,1,e.gain);finish(s,c,decision==='shield'?q.name+' se defendió con '+cost+' chisme.':q.name+' recibió la leída.'); 
}
export function challenge(s,decision){
 need(s.phase==='challenge','No hay reto pendiente.');need(['perform','skip'].includes(decision),'Elige continuar o pasar.');
 if(decision==='skip'){const c=s.pending.card;add(active(s),0,1);finish(s,c,active(s).name+' pasó del reto. +1 chisme.');return;}
 s.pending.voters=opponents(s).map(x=>x.i);s.pending.votes=[];s.phase='vote-pass';
}
export function openVote(s){need(s.phase==='vote-pass','No hay votación pendiente.');s.phase='vote';}
export function ballot(s,v){
 need(s.phase==='vote'&&['yes','no','skip'].includes(v),'Voto inválido.');
 const a=s.pending;a.votes.push(v);
 if(a.votes.length<a.voters.length){s.phase='vote-pass';return;}
 const yes=a.votes.filter(x=>x==='yes').length,no=a.votes.filter(x=>x==='no').length,pass=yes>no;
 add(active(s),pass?(4+(s.venue?.rule==='cabaret'?1:0)):1);
 finish(s,a.card,active(s).name+(pass?' arrasó':' cerró la pasarela')+' · '+yes+' aprobaciones, '+no+' no, '+(a.votes.length-yes-no)+' abstenciones.');
}
export function end(s){
 need(s.phase==='end','Termina primero el efecto.');if(s.turn===s.players.length-1){if(s.round>=ROUND_MAX){winner(s,true);return;}s.round++;nextVenue(s);if(winner(s))return;}
 s.turn=(s.turn+1)%s.players.length;s.phase='pass';
}
