export const PATTERNS={line:'Una línea',corners:'Cuatro esquinas',x:'Una X',frame:'Marco',twoLines:'Dos líneas',full:'Tabla llena'};
export function normalizeConfig(a={}){
 const cfg={size:Number(a.size??4),boards:Number(a.boards??2),pattern:a.pattern??'line',pace:Number(a.pace??5),edition:a.edition??'all'};
 if(![3,4,5].includes(cfg.size)||![1,2,3,4].includes(cfg.boards)||!Object.hasOwn(PATTERNS,cfg.pattern)||![0,3,5,8,12].includes(cfg.pace)||!['all','classic','national'].includes(cfg.edition))throw Error('Configuración no válida.');
 return cfg;
}
export function shuffleLottery(list,rng){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function browserRandom(max){
 const a=new Uint32Array(1),limit=Math.floor(4294967296/max)*max;
 do{crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%max;
}
export function patternLines(n){
 return [...Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>r*n+c)),...Array.from({length:n},(_,c)=>Array.from({length:n},(_,r)=>r*n+c)),Array.from({length:n},(_,i)=>i*n+i),Array.from({length:n},(_,i)=>i*n+n-1-i)];
}
export function matchingPattern(board,called,n,mode){
 const lines=patternLines(n),has=i=>called.has(board[i]),done=a=>a.every(has),combine=a=>[...new Set(a.flat())];
 if(mode==='line'||mode==='twoLines'){const complete=lines.filter(done);return complete.length>=(mode==='line'?1:2)?combine(complete):null;}
 let slots=[];
 if(mode==='corners')slots=[0,n-1,n*(n-1),n*n-1];
 if(mode==='x')slots=combine(lines.slice(-2));
 if(mode==='frame')slots=Array.from({length:n*n},(_,i)=>i).filter(i=>i<n||i>=n*(n-1)||i%n===0||i%n===n-1);
 if(mode==='full')slots=Array.from({length:n*n},(_,i)=>i);
 return slots.length&&done(slots)?slots:null;
}
export function newLottery(cards,players,raw,rng=browserRandom){
 const config=normalizeConfig(raw);if(!players.length||players.length>8||new Set(players.map(p=>p.id)).size!==players.length)throw Error('Jugadores no válidos.');
 const pool=cards.filter(c=>config.edition==='all'||c.edition===(config.edition==='classic'?'Clásica':'Desmadre Nacional')).map(c=>c.id);
 if(new Set(pool).size!==pool.length||pool.length<config.size**2)throw Error('Mazo no válido.');
 const taken=new Set();
 const tables=players.map(p=>({...p,boards:Array.from({length:config.boards},()=>{let b,key,attempt=0;do{if(++attempt>1000)throw Error('No fue posible repartir tablas únicas.');b=shuffleLottery(pool,rng).slice(0,config.size**2);key=[...b].sort().join(',');}while(taken.has(key));taken.add(key);return b;})}));
 return {config,players:tables,deck:shuffleLottery(pool,rng),called:[],winners:[],phase:'paused',total:pool.length};
}
export function lotteryDraw(round){
 if(round.winners.length||!round.deck.length)return null;
 const id=round.deck.pop();round.called.push(id);const seen=new Set(round.called);
 round.winners=round.players.flatMap(p=>{const boards=p.boards.flatMap((b,i)=>{const slots=matchingPattern(b,seen,round.config.size,round.config.pattern);return slots?[{index:i,slots}]:[]});return boards.length?[{id:p.id,name:p.name,boards}]:[]});
 if(round.winners.length||!round.deck.length)round.phase='finished';
 return id;
}
