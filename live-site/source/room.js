import {normalizeConfig,newLottery,lotteryDraw} from './engine.js';
export const TTL=6*60*60*1000;
export const online=(p,now)=>now-p.lastSeen<25000;
export function fail(message,status=400){throw Object.assign(new Error(message),{status});}
export function randomHex(n){return [...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export function createRoom(config,now){return {code:randomHex(4).toUpperCase(),hostToken:randomHex(24),config:normalizeConfig(config),created:now,players:[],game:null,nextAt:0};}
export function actor(r,t){if(t===r.hostToken)return {host:true,id:'host'};const p=r.players.find(p=>p.token===t);if(!p)fail('Tu sesión no existe. Vuelve a entrar.',401);return p;}
export function joinRoom(r,name,now){
 if(r.game)fail('La partida ya comenzó.',409);
 if(r.players.length>=8)fail('La sala está llena.',409);
 name=String(name??'').trim().replace(/\s+/g,' ');
 if(!name||name.length>24)fail('Escribe un apodo de 1 a 24 caracteres.');
 if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('Ese apodo ya está en la sala.',409);
 const p={id:randomHex(8),token:randomHex(24),name,ready:false,lastSeen:now};r.players.push(p);return p;
}
export function advance(r,now){
 let dirty=false;const g=r.game;
 while(g?.phase==='running'&&r.nextAt&&now>=r.nextAt){lotteryDraw(g);r.nextAt=g.phase==='finished'?0:r.nextAt+r.config.pace*1000;dirty=true;}
 return dirty;
}
export function apply(r,a,op,now,cards){
 if(op==='ready'){if(a.host||r.game)fail('No puedes confirmar ahora.',409);a.ready=!a.ready;return;}
 if(op==='leave'){if(a.host)fail('El anfitrión no puede abandonar así.');if(r.game)fail('Espera a la siguiente ronda.',409);r.players=r.players.filter(p=>p.id!==a.id);return;}
 if(!a.host)fail('Solo la cantadora controla la partida.',403);
 if(op==='start'){
  if(r.game||r.players.length<2||!r.players.every(p=>p.ready&&online(p,now)))fail('Necesitas al menos dos jugadores conectados y listos.',409);
  r.game=newLottery(cards,r.players.map(({id,name})=>({id,name})),r.config);
  if(r.config.pace){r.game.phase='running';r.nextAt=now+3000;}return;
 }
 if(op==='reset'){r.game=null;r.nextAt=0;r.players.forEach(p=>p.ready=false);return;}
 if(op==='clean'){if(r.game)fail('La partida ya comenzó.',409);r.players=r.players.filter(p=>online(p,now));return;}
 const g=r.game;if(!g||g.phase==='finished')fail('No hay partida activa.',409);
 if(op==='pause'){g.phase='paused';r.nextAt=0;}
 else if(op==='resume'){if(!r.config.pace)fail('Modo manual.');g.phase='running';r.nextAt=now+r.config.pace*1000;}
 else if(op==='next'){lotteryDraw(g);r.nextAt=g.phase==='running'?now+r.config.pace*1000:0;}
 else fail('Acción desconocida.');
}
export function snapshot(r,a,now){
 const g=r.game;
 return {code:r.code,config:r.config,serverNow:now,nextAt:r.nextAt,phase:g?.phase??'lobby',total:g?.total??null,called:g?.called??[],winners:g?.winners?.map(({id,name,boards})=>({id,name,boards:boards.map(b=>b.index+1)}))??[],players:r.players.map(p=>({id:p.id,name:p.name,ready:p.ready,online:online(p,now)})),me:a.id,host:!!a.host,boards:g?.players.find(p=>p.id===a.id)?.boards??[]};
}
