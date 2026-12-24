import {createLotteryRoutes} from './src/loteria-live.js';
import http from 'node:http';
import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
const rooms = new Map();
const JOTA_LABEL='Jotacornia · Pecado Original';
const jota=JSON.parse(await readFile(new URL('./collections/jotacornia.json',import.meta.url),'utf8')).cards;
const LIMIT = 18 * 1024 * 1024;
const ROOM_IMAGE_LIMIT = 280 * 1024 * 1024;
const GLOBAL_IMAGE_LIMIT = 640 * 1024 * 1024;
const TTL = 6 * 60 * 60 * 1000;
const MAX_CARDS = 3000;
const secret = process.env.HOST_ACCESS_KEY || '';
const publicFiles = new Map([['/','index.html'],['/index.html','index.html'],['/app.js','app.js'],['/style.css','style.css'],['/loteria','loteria-live.html'],['/loteria-v2.js','loteria-v2.js'],['/loteria.js','loteria.js'],['/loteria.css','loteria.css']]);
const contentTypes = { 'loteria-live.html':'text/html; charset=utf-8','loteria-v2.js':'text/javascript; charset=utf-8', 'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8','loteria.html':'text/html; charset=utf-8','loteria.js':'text/javascript; charset=utf-8','loteria.css':'text/css; charset=utf-8' };
const demo = [
 ['Aurora','🌌','Explora posibilidades.','#7459c9',4],['Brújula','🧭','Marca tu próximo destino.','#128e87',4],
 ['Cometa','☄️','Una señal inesperada.','#d57b42',4],['Jardín lunar','🌙','Un rincón de tranquilidad.','#5673b8',4],
 ['Farol','🏮','Ilumina la mesa.','#c8795b',4],['Marea','🌊','El horizonte cambia.','#3485b2',4],
 ['Cristal','💎','Reúne una pieza brillante.','#9863b9',4],['Bosque','🌲','El camino se bifurca.','#4b996e',4]
].map(([name,icon,description,color,copies])=>({name,icon,description,color,copies}));
function fail(status,message){throw Object.assign(new Error(message),{status});}
const clean=(s,max=80)=>String(s??'').trim().slice(0,max);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function code(){let x;do{x=randomBytes(6).toString('hex').toUpperCase();}while(rooms.has(x));return x;}
function player(name,host=false){return {id:randomUUID(),token:randomBytes(32).toString('hex'),name:clean(name,24)||'Invitado',host,hand:[],table:[],score:0};}
function log(r,msg){r.log.unshift({message:msg,time:new Date().toISOString()});r.log=r.log.slice(0,45);}
function refresh(r){r.rev++;r.updated=Date.now();}
function cardView(r,c,face=true){if(!face)return{id:c.id,face:false};const t=r.types.get(c.type);return{id:c.id,face:true,name:t.name,icon:t.icon,description:t.description,color:t.color,hasImage:!!t.img,origin:c.origin||'deck',category:t.category||null};}
function snapshot(r,p){return {room:r.code,revision:r.rev,me:p.id,host:p.host,locked:r.locked,started:r.started,mode:r.mode||'manual',winner:r.winner||null,drawn:!!r.drawn,played:!!r.played,canJota:r.total===108&&r.builtInJota===true&&r.collections.size===1,turn:r.players[r.turn]?.id??null,deckCount:r.deck.length,total:r.total,bytes:r.bytes,reserve:r.reserve.map(c=>cardView(r,c)),collections:p.host?[...r.collections.entries()].map(([name,n])=>({name,...n})):undefined,discard:r.discard.slice(-5).reverse().map(c=>cardView(r,c)),players:r.players.map(q=>({id:q.id,name:q.name,host:q.host,score:q.score,handCount:q.hand.length,table:q.table.map(c=>cardView(r,c,c.face||q.id===p.id)).map((c,i)=>({...c,publicFace:q.table[i].face})),...(q.id===p.id?{hand:q.hand.map(c=>cardView(r,c))}:{})})),log:r.log};}
function roomFor(value){const r=rooms.get(clean(value,24).toUpperCase());if(!r)fail(404,'Sala no encontrada o caducada.');return r;}
function auth(r,token){if(!token)fail(401,'Sesión necesaria.');const p=r.players.find(x=>x.token===token);if(!p)fail(401,'Sesión no válida.');return p;}
function hostOnly(p){if(!p.host)fail(403,'Solo el anfitrión puede hacer esto.');}
function integer(n,min,max){if(!Number.isInteger(n)||n<min||n>max)fail(400,'Cantidad inválida.');return n;}
function active(r){if(!r.started)fail(409,'El anfitrión aún no ha iniciado la mesa.');}
function addDeck(r,items,collection="Colección",defaultPile="deck",trusted=false){
 if(!Array.isArray(items)||!items.length||items.length>1000)fail(400,'Debes importar entre 1 y 1000 tipos.');
 let sum=0,bytes=0; const built=[];
 for(const val of items){
  if(!val||typeof val!=='object')fail(400,'Formato de carta no válido.');
  const name=clean(val.name,100); if(!name)fail(400,'Toda carta necesita un nombre.');
  const copies=integer(Number(val.copies??1),1,100);sum+=copies;
  const pile=val.pile??defaultPile;if(!["deck","reserve"].includes(pile))fail(400,"Zona de importación inválida.");
  const t={id:randomUUID(),name,description:clean(val.description,500),icon:clean(val.icon,8)||'✧',color:/^#[0-9a-f]{6}$/i.test(val.color??'')?val.color:'#6261b0',img:null,mime:null,...(trusted?{category:val.category,kind:val.kind,effect:val.effect}: {})};
  if(val.image){
   if(typeof val.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(val.image))fail(400,'Solo se permiten imágenes PNG, JPEG o WEBP locales.');
   const match=val.image.match(/^data:(image\/(?:png|jpeg|webp));base64,(.*)$/i);t.img=Buffer.from(match[2],'base64');t.mime=match[1].toLowerCase();
   const b=t.img; const valid=t.mime==='image/png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):t.mime==='image/jpeg'?b[0]===255&&b[1]===216: b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP';
   if(!valid||b.length>8*1024*1024)fail(400,'Imagen inválida o mayor de 8 MB.');bytes+=b.length;
  }built.push([t,copies,pile]);
 }
 if(r.total+sum>MAX_CARDS||r.bytes+bytes>ROOM_IMAGE_LIMIT)fail(400,'La sala supera 3000 cartas o 280 MiB de imágenes.');
 if([...rooms.values()].reduce((n,room)=>n+room.bytes,0)+bytes>GLOBAL_IMAGE_LIMIT)fail(503,'Límite de memoria del servidor alcanzado; cierra otras salas o reinicia el servidor.');
 const counts=r.collections.get(collection)||{main:0,reserve:0};
 for(const [t,copies,pile] of built){r.types.set(t.id,t);for(let i=0;i<copies;i++)r[pile].push({id:randomUUID(),type:t.id,face:true,origin:pile});counts[pile==="deck"?"main":"reserve"]+=copies;}
 r.collections.set(collection,counts);r.total+=sum;r.bytes+=bytes;return sum;
}
function cardIn(array,id){const i=array.findIndex(c=>c.id===id);if(i<0)fail(404,'Carta no disponible.');return i;}
function execute(r,p,a){
 if(r.mode==='jotacornia'&&r.started&&a.action!=='reset'){
  if(r.winner)fail(409,'La partida terminó. Reinicia para jugar otra.');
  if(!['draw','play','turn','reserveTake'].includes(a.action))fail(409,'Acción no disponible en las reglas de Jotacornia.');
  if(a.action!=='reserveTake'&&r.players[r.turn]?.id!==p.id)fail(403,'No es tu turno.');
  if(a.action==='draw'&&(r.drawn||r.played))fail(409,'Ya robaste en este turno.');
  if(a.action==='play'&&(!r.drawn||r.played))fail(409,'Roba primero y juega una sola carta.');
  if(a.action==='turn'&&!r.played&&p.hand.length)fail(409,'Juega una carta antes de terminar el turno.');
 }
 switch(a.action){
 case 'import':{
  hostOnly(p);if(a.authorized!==true)fail(400,'Confirma que tienes permiso de uso de tu mazo.');
  const key=clean(a.batchId,64),label=clean(a.collection,60)||'Colección';
  if(key && r.batches.has(key))return;
  if(r.started)fail(409,'Importa antes de iniciar.');
  if(key && !/^[a-f0-9-]{16,64}$/i.test(key))fail(400,'Clave de lote inválida.');
  const amount=addDeck(r,a.cards,label,a.pile??'deck');
  if(key)r.batches.add(key);
  log(r,p.name+' añadió '+amount+' cartas de '+label+'.');break;
 }
 case 'jotacornia':hostOnly(p);if(r.started)fail(409,'La partida ya inició.');if(r.builtInJota)return;log(r,p.name+' añadió '+addDeck(r,jota,JOTA_LABEL,'deck',true)+' cartas de Jotacornia.');r.builtInJota=true;break;
 case 'demo':hostOnly(p);if(r.started)fail(409,'La partida ya inició.');log(r,p.name+' añadió '+addDeck(r,demo,'Demostración original')+' cartas de demostración.');break;
 case 'clear':hostOnly(p);if(r.started)fail(409,'La partida ya inició.');r.deck=[];r.reserve=[];r.types.clear();r.collections.clear();r.batches.clear();r.total=0;r.bytes=0;r.builtInJota=false;log(r,'Se vació el mazo.');break;
 case 'lock':hostOnly(p);r.locked=!!a.value;log(r,r.locked?'Sala cerrada para nuevos invitados.':'Sala abierta con invitación.');break;
 case 'start':hostOnly(p);if(r.started)fail(409,'Ya se inició.');if(r.players.length<2)fail(409,'Espera a un amigo o activa una segunda pestaña.');const n=integer(Number(a.count),0,15);if(a.mode==='jotacornia'&&!(r.builtInJota&&r.total===108&&r.collections.size===1&&n===4))fail(400,'Jotacornia requiere únicamente su mazo original y cuatro cartas iniciales.');r.mode=a.mode==='jotacornia'?'jotacornia':'manual';r.winner=null;r.drawn=false;r.played=false;if(r.deck.length<Math.max(1,n*r.players.length))fail(409,'No hay suficientes cartas.');shuffle(r.deck);for(const q of r.players)for(let i=0;i<n;i++)q.hand.push(r.deck.pop());r.started=true;r.turn=0;r.locked=true;log(r,'La mesa comenzó. Se repartieron '+n+' cartas a cada jugador.');break;
 case 'draw':active(r);if(!r.deck.length&&r.mode==='jotacornia'){r.deck.push(...r.discard.splice(0));shuffle(r.deck);}if(!r.deck.length&&r.mode==='jotacornia'){r.drawn=true;log(r,'No quedan cartas para robar.');break;}if(!r.deck.length)fail(409,'No quedan cartas.');p.hand.push(r.deck.pop());if(r.mode==='jotacornia')r.drawn=true;log(r,p.name+' tomó una carta.');break;
 case 'reserveTake':active(r);{const c=r.reserve.splice(cardIn(r.reserve,a.card),1)[0];c.face=true;if(r.mode==='jotacornia'){if(p.table.some(x=>x.origin==='reserve')){r.reserve.push(c);fail(409,'Ya elegiste una mascota.');}p.table.push(c);log(r,p.name+' eligió '+r.types.get(c.type).name+'.');}else{p.hand.push(c);log(r,p.name+' tomó una carta de la reserva.');}}break;
 case 'reserveReturn':active(r);{const arr=a.zone==='table'?p.table:p.hand;const i=cardIn(arr,a.card);if(arr[i].origin!=='reserve')fail(400,'La carta no pertenece a la reserva.');const c=arr.splice(i,1)[0];c.face=true;r.reserve.push(c);log(r,p.name+' devolvió una carta a la reserva.');}break;
 case 'play':active(r);{const c=p.hand.splice(cardIn(p.hand,a.card),1)[0];if(r.mode==='jotacornia'){
 const t=r.types.get(c.type),e=t.effect||{},others=r.players.filter(q=>q.id!==p.id),leader=[...others].sort((a,b)=>b.score-a.score)[0],last=[...others].sort((a,b)=>a.score-b.score)[0];
 const behind=leader.score>p.score,display=p.table.filter(x=>x.origin!=='reserve').length;
 let gain=(e.fame||0)+(behind?(e.bonus||0):0)+(display>=2?(e.tableBonus||0):0);
 if(e.steal){const stolen=Math.min(leader.score,e.steal);leader.score-=stolen;gain+=stolen;}if(e.loss)leader.score=Math.max(0,leader.score-e.loss);if(e.all)for(const q of others)q.score=Math.max(0,q.score-e.all);if(e.gift)last.score++;
 p.score+=gain;c.face=true;if(t.kind==='display')p.table.push(c);
 for(let i=0;i<(e.draw||0);i++){if(!r.deck.length){r.deck.push(...r.discard.splice(0));shuffle(r.deck);}if(r.deck.length)p.hand.push(r.deck.pop());}
 if(t.kind!=='display')r.discard.push(c);r.played=true;log(r,p.name+' jugó '+t.name+' · '+gain+' fama.');
 const victor=r.players.find(q=>q.score>=18);if(victor){r.winner=victor.id;log(r,'¡'+victor.name+' ganó Jotacornia!');}
 }else{c.face=a.face!==false;p.table.push(c);log(r,p.name+' puso una carta '+(c.face?'visible.':'boca abajo.'));}}break;
 case 'flip':active(r);{const c=p.table[cardIn(p.table,a.card)];c.face=!c.face;log(r,p.name+' volteó una carta.');}break;
 case 'take':active(r);{const c=p.table.splice(cardIn(p.table,a.card),1)[0];p.hand.push(c);log(r,p.name+' recuperó una carta.');}break;
 case 'discard':active(r);{const arr=a.zone==='table'?p.table:p.hand;const c=arr.splice(cardIn(arr,a.card),1)[0];c.face=true;r.discard.push(c);log(r,p.name+' descartó una carta.');}break;
 case 'recycle':hostOnly(p);active(r);if(!r.discard.length)fail(409,'No hay descartes.');for(const c of r.discard.splice(0))r[c.origin||'deck'].push(c);shuffle(r.deck);log(r,'Descartes reintegrados y mazo barajado.');break;
 case 'shuffle':hostOnly(p);shuffle(r.deck);log(r,'El anfitrión barajó el mazo.');break;
 case 'turn':active(r);if(r.players[r.turn]?.id!==p.id&&!p.host)fail(403,'No es tu turno.');r.turn=(r.turn+1)%r.players.length;r.drawn=false;r.played=false;log(r,'Turno de '+r.players[r.turn].name+'.');break;
 case 'score':active(r);p.score=integer(p.score+integer(Number(a.delta),-1,1),-999,999);break;
 case 'reset':hostOnly(p);{for(const c of r.discard.splice(0))r[c.origin||'deck'].push(c);for(const q of r.players){for(const c of [...q.hand.splice(0),...q.table.splice(0)]){c.face=true;r[c.origin||'deck'].push(c);}q.score=0;}r.started=false;r.locked=false;r.turn=0;r.mode='manual';r.winner=null;r.drawn=false;r.played=false;shuffle(r.deck);log(r,'Mesa reiniciada.');}break;
 default:fail(400,'Acción desconocida.');
 }refresh(r);
}
const send=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
function same(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
async function body(req){const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>LIMIT)fail(413,'Archivo demasiado grande.');chunks.push(c);}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{fail(400,'JSON inválido.');}}
function bearer(req){return req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];}
function cardVisible(r,p,id){return p.hand.find(c=>c.id===id)||r.reserve.find(c=>c.id===id)||r.discard.find(c=>c.id===id)||r.players.flatMap(q=>q.table.filter(c=>q.id===p.id||c.face)).find(c=>c.id===id);}
const lotteryRoute=createLotteryRoutes(JSON.parse(await readFile(new URL('./collections/loteria-v2.json',import.meta.url),'utf8')),{send,body,bearer,fail,same,secret});
export const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'");
 try{
 const url=new URL(req.url,'http://localhost');const path=url.pathname;
 if(await lotteryRoute(req,res,path))return;
 if(req.method==='GET'&&publicFiles.has(path)){const f=publicFiles.get(path);res.writeHead(200,{'Content-Type':contentTypes[f],'Cache-Control':'no-store'});return res.end(await readFile(new URL('./public/'+f,import.meta.url)));}
 if(req.method==='GET'&&path==='/api/health')return send(res,200,{ok:true,version:'0.5.0',hostKeyRequired:!!secret});
 if(req.method==='POST'&&path==='/api/create'){
  const a=await body(req);if(secret&&!same(String(a.hostKey??''),secret))fail(403,'Clave de anfitrión incorrecta.');if(rooms.size>=30)fail(503,'Servidor ocupado.');
  const p=player(a.name,true);const r={code:code(),players:[p],deck:[],reserve:[],discard:[],types:new Map(),collections:new Map(),batches:new Set(),total:0,bytes:0,rev:1,updated:Date.now(),started:false,locked:false,turn:0,log:[]};
  rooms.set(r.code,r);log(r,p.name+' creó la mesa.');return send(res,201,{token:p.token,state:snapshot(r,p)});
 }
 if(req.method==='POST'&&path==='/api/join'){
  const a=await body(req),r=roomFor(a.code);if(r.locked||r.started)fail(409,'La sala está cerrada.');if(r.players.length>=8)fail(409,'La sala está llena.');
  const p=player(a.name);r.players.push(p);log(r,p.name+' se unió.');refresh(r);return send(res,200,{token:p.token,state:snapshot(r,p)});
 }
 const m=path.match(/^\/api\/room\/([A-F0-9]{12})\/(state|action|image)(?:\/([a-f0-9-]+))?$/i);
 if(m){const r=roomFor(m[1]);const p=auth(r,bearer(req)||(m[2]==='image'?url.searchParams.get('session'):null));r.updated=Date.now();
  if(m[2]==='state'&&req.method==='GET')return send(res,200,snapshot(r,p));
  if(m[2]==='action'&&req.method==='POST'){execute(r,p,await body(req));return send(res,200,snapshot(r,p));}
  if(m[2]==='image'&&req.method==='GET'){const c=cardVisible(r,p,m[3]);if(!c)fail(404,'Imagen no disponible.');const t=r.types.get(c.type);if(!t.img)fail(404,'Sin imagen.');res.writeHead(200,{'Content-Type':t.mime,'Cache-Control':'private, no-store'});return res.end(t.img);}
 }
 fail(404,'Ruta no encontrada.');
 }catch(e){if(res.headersSent){res.end();return;}if(!e.status)console.error(e);send(res,e.status||500,{error:e.status?e.message:'Error al procesar la solicitud.'});}
});
setInterval(()=>{for(const [k,r] of rooms)if(Date.now()-r.updated>TTL)rooms.delete(k);},60_000).unref();
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const port=Number(process.env.PORT||3000);server.listen(port,'0.0.0.0',()=>{console.log('Mesa Nexo: http://localhost:'+port);for(const arr of Object.values(os.networkInterfaces()))for(const n of arr||[])if(n.family==='IPv4'&&!n.internal)console.log('Red local: http://'+n.address+':'+port);});
}
