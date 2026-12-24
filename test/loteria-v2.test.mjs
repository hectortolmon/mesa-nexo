import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomInt} from 'node:crypto';
import {newLottery,lotteryDraw,matchingPattern,normalizeConfig,PATTERNS,validatePartySpec,partyRound,advanceParty,encodePartySpec,decodePartySpec} from '../src/loteria-engine.js';
const cards=JSON.parse(await readFile(new URL('../collections/loteria-v2.json',import.meta.url),'utf8'));
const players=Array.from({length:8},(_,i)=>({id:'p'+i,name:'P'+i}));
test('162 nombres/IDs únicos; 54 por edición',()=>{
 assert.equal(cards.length,162); assert.equal(new Set(cards.map(x=>x.id)).size,162);assert.equal(new Set(cards.map(c=>c.name)).size,162);
 for(const ed of ['Clásica','Desmadre Nacional','Cabaret de Reinas'])assert.equal(cards.filter(c=>c.edition===ed).length,54);
});
test('tamaños, 32 tablas únicas, mazos independientes y ningún ID repetido',()=>{
 for(const size of [3,4,5])for(const edition of ['all','national','classic','cabaret']){
  const g=newLottery(cards,players,{size,boards:4,edition},randomInt);
  assert.equal(g.deck.length,edition==='all'?162:54);assert.equal(g.deck.length,new Set(g.deck).size);
  const b=g.players.flatMap(p=>p.boards);assert.equal(b.length,32);assert.equal(new Set(b.map(x=>[...x].sort().join(','))).size,32);
  for(const t of b){assert.equal(t.length,size**2);assert.equal(new Set(t).size,t.length);assert.ok(t.every(id=>g.deck.includes(id)));}
 }
 assert.throws(()=>normalizeConfig({boards:5}));assert.throws(()=>normalizeConfig({pace:1}));
});
test('seis combinaciones, ninguna victoria con casilla sin cantar',()=>{
 for(const n of [3,4,5]){const b=Array.from({length:n*n},(_,i)=>i);for(const mode of Object.keys(PATTERNS)){assert.equal(matchingPattern(b,new Set(),n,mode),null);assert.ok(matchingPattern(b,new Set(b),n,mode));}
 assert.ok(matchingPattern(b,new Set([0,n-1,n*(n-1),n*n-1]),n,'corners'));assert.equal(matchingPattern(b,new Set([0,n-1,n*(n-1)]),n,'corners'),null);}
});
test('detecta todos los ganadores simultáneos y bloquea siguiente carta',()=>{
 const g={config:{size:3,pattern:'line'},players:[{id:'a',name:'A',boards:[[1,2,3,4,5,6,7,8,9]]},{id:'b',name:'B',boards:[[1,2,3,10,11,12,13,14,15]]}],deck:[4,3],called:[1,2],winners:[],phase:'running'};
 assert.equal(lotteryDraw(g),3);assert.deepEqual(g.winners.map(w=>w.id),['a','b']);assert.equal(g.phase,'finished');assert.equal(lotteryDraw(g),null);
});
test('600 rondas simuladas: terminan sin repeticiones y simetría de oportunidades por jugador',()=>{
 let seed=0x51dfe33;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 const scores=[0,0,0,0];for(let i=0;i<600;i++){const g=newLottery(cards,players.slice(0,4),{size:4,boards:2,pattern:'line'},random);while(lotteryDraw(g)!==null){}assert.equal(g.phase,'finished');assert.equal(new Set(g.called).size,g.called.length);for(const w of g.winners)scores[Number(w.id.slice(1))]+=1/g.winners.length;}
 for(const s of scores)assert.ok(s>100&&s<200,'Reparto simétrico: '+scores.join(','));
});
test('HTML autónomo completo y script parseable',async()=>{
 const html=await readFile(new URL('../docs/loteria.html',import.meta.url),'utf8');assert.ok(html.includes('LIVE_ENABLED=false'));assert.ok(cards.every(c=>html.includes(c.id)));const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));assert.ok(!html.includes('<script src='));
});
test('fiesta: enlaces reproducen exactamente mazo, reparto y cronograma entre dispositivos',()=>{
 const spec=validatePartySpec({v:6,seed:'a1b2c3d4123456789abcdef0fedcba98',startAt:1700000000000,names:['Mamá 💅','Güera','Álex','Jota'],config:{boards:4,size:4,pattern:'twoLines',pace:5,edition:'all'}});
 const decoded=decodePartySpec(encodePartySpec(spec));assert.deepEqual(decoded,spec);
 const host=partyRound(cards,spec),phone=partyRound(cards,decoded),late=partyRound(cards,decoded);
 assert.deepEqual(host.players,phone.players);assert.deepEqual(host.deck,phone.deck);assert.equal(host.total,162);
 advanceParty(host,spec,spec.startAt-1);assert.equal(host.called.length,0);assert.equal(host.phase,'waiting');
 advanceParty(host,spec,spec.startAt);assert.equal(host.called.length,1);assert.equal(host.phase,'running');
 for(let i=1;i<162;i++){advanceParty(host,spec,spec.startAt+i*5000);advanceParty(phone,decoded,spec.startAt+i*5000);}
 advanceParty(late,decoded,spec.startAt+1000_000);
 assert.equal(host.phase,'finished');assert.deepEqual(host.called,phone.called);assert.deepEqual(host.winners,phone.winners);assert.deepEqual(host.winners,late.winners);assert.deepEqual(host.called,late.called);
 assert.throws(()=>validatePartySpec({...spec,v:99}));assert.throws(()=>validatePartySpec({...spec,config:{...spec.config,pace:0}}));
 assert.throws(()=>decodePartySpec('not_an_invitation'));
});
