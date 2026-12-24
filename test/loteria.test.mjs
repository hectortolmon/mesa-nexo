import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const script=await readFile(new URL('../public/loteria.js',import.meta.url),'utf8');
const pure=script.split('let state;')[0].replace('const $=id=>document.getElementById(id);','');
const ctx=vm.createContext({});
vm.runInContext(pure+'\nthis.api={CARDS,newRound,wins};',ctx);
const {CARDS,newRound,wins}=ctx.api;
test('54 pregones y ocho tablas únicas, sin cartas repetidas dentro de una tabla',()=>{
 assert.equal(CARDS.length,54);assert.equal(new Set(CARDS.map(x=>x[0])).size,54);
 for(let k=0;k<100;k++){const g=newRound(8,'line');assert.equal(new Set(g.deck).size,54);assert.equal(new Set(g.boards.map(b=>[...b.cards].sort().join(','))).size,8);for(const b of g.boards)assert.equal(new Set(b.cards).size,16);}
});
test('la lotería solo acepta patrones completos con casillas marcadas y cantadas',()=>{
 const g=newRound(1,'line'),b=g.boards[0];
 for(const i of [0,1,2,3])b.marks.add(i);assert.equal(wins(b,[],'line'),false);
 assert.equal(wins(b,b.cards.slice(0,4),'line'),true);
 assert.equal(wins(b,b.cards,'full'),false);
 b.marks.clear();for(const i of [0,3,12,15])b.marks.add(i);
 assert.equal(wins(b,b.cards,'corners'),true);
 for(let i=0;i<16;i++)b.marks.add(i);assert.equal(wins(b,b.cards,'full'),true);
});
