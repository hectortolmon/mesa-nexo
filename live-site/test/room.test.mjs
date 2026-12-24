import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import worker from '../worker/index.js';
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync('drizzle/0000_party_rooms.sql','utf8'));
const env={DB:{prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args)},async run(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}}}}}}}};
const base='https://nexo.test';
async function call(path,body,token){let response=await worker.fetch(new Request(base+path,{method:body===undefined?'GET':'POST',headers:token?{Authorization:'Bearer '+token}:{},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);return {status:response.status,data:await response.json()};}
test('salas: confirmación, reparto único, privacidad, QR, sincronía, ganador',async()=>{
 const created=await call('/api/create',{config:{size:4,boards:2,pace:0,pattern:'line',edition:'all'}});assert.equal(created.status,201);
 const {token:host,room:{code}}=created.data, q='?code='+code;
 const one=(await call('/api/join'+q,{name:'Una'})).data,two=(await call('/api/join'+q,{name:'Dos'})).data;
 const act=(t,op)=>call('/api/action'+q,{op},t),state=t=>call('/api/state'+q,undefined,t);
 assert.equal((await act(host,'start')).status,409);
 await act(one.token,'ready');await act(two.token,'ready');assert.equal((await act(host,'start')).status,200);
 assert.equal((await act(one.token,'next')).status,403);
 const a=(await state(one.token)).data.room,b=(await state(two.token)).data.room,h=(await state(host)).data.room;
 assert.equal(a.boards.length,2);assert.equal(h.boards.length,0);assert.equal(a.total,162);
 assert.equal(new Set([...a.boards,...b.boards].map(b=>[...b].sort().join(','))).size,4);
 assert(!JSON.stringify(a).includes(one.token));assert(!('deck'in a));assert(!('boards'in a.players[0]));
 const qr=await call('/api/qr'+q);assert.equal(qr.status,200);assert(qr.data.matrix.length>=21);
 let latest;for(let i=0;i<162;i++){latest=(await act(host,'next')).data.room;if(latest.phase==='finished')break;}
 assert.equal(latest.phase,'finished');assert(latest.winners.length>=1);
 assert.equal(new Set(latest.called).size,latest.called.length);
 assert.deepEqual((await state(one.token)).data.room.called,latest.called);
 assert.deepEqual((await state(two.token)).data.room.winners,latest.winners);
 assert.equal((await act(host,'reset')).data.room.phase,'lobby');
});
test('assets and code',async()=>{for(const p of ['/','/app.js','/style.css','/art.webp','/hero.jpg','/jotacornia']){const response=await worker.fetch(new Request(base+p),env);assert.equal(response.status,200);assert((await response.arrayBuffer()).byteLength>100);}});
