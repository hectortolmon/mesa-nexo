import {randomBytes,randomInt,randomUUID} from 'node:crypto';
import {normalizeConfig,newLottery,lotteryDraw} from './loteria-engine.js';
export function createLotteryRoutes(cards,{send,body,bearer,fail,same,secret}){
 const rooms=new Map(),ttl=6*3600_000;
 const clean=(s,max=24)=>String(s??'').trim().slice(0,max);
 const makePlayer=(a,host=false)=>({id:randomUUID(),name:clean(a.name)||'Invitada',host,token:randomBytes(32).toString('hex')});
 const find=code=>{const r=rooms.get(clean(code).toUpperCase());if(!r)fail(404,'Sala no encontrada o caducada.');return r;};
 const snapshot=(r,p)=>{
  const g=r.game;return {room:r.code,host:p.host,me:p.id,phase:g?.phase??'lobby',config:r.config,serverNow:Date.now(),nextAt:r.nextAt,total:g?.total??0,called:g?.called??[],winners:g?.winners??[],players:r.players.map(q=>({id:q.id,name:q.name,host:q.host,...(q.id===p.id&&g?{boards:g.players.find(x=>x.id===q.id).boards}:{})}))};
 };
 const start=r=>{r.game=newLottery(cards,r.players.map(({id,name})=>({id,name})),r.config,randomInt);r.nextAt=0;};
 setInterval(()=>{const now=Date.now();for(const [code,r] of rooms){if(now-r.updated>ttl){rooms.delete(code);continue;}if(r.game?.phase==='running'&&now>=r.nextAt){lotteryDraw(r.game);r.nextAt=r.game.phase==='finished'?0:now+r.config.pace*1000;}}},150).unref();
 return async function route(req,res,path){
  if(!path.startsWith('/api/loteria/'))return false;
  if(path==='/api/loteria/create'&&req.method==='POST'){
   const a=await body(req);if(secret&&!same(String(a.hostKey??''),secret))fail(403,'Clave de anfitrión incorrecta.');if(rooms.size>=30)fail(503,'Servidor ocupado.');
   let config;try{config=normalizeConfig(a.config);}catch(e){fail(400,e.message);}
   let code;do{code=randomBytes(6).toString('hex').toUpperCase();}while(rooms.has(code));const p=makePlayer(a,true),r={code,config,players:[p],updated:Date.now(),game:null,nextAt:0};rooms.set(code,r);send(res,201,{token:p.token,state:snapshot(r,p)});return true;
  }
  if(path==='/api/loteria/join'&&req.method==='POST'){
   const a=await body(req),r=find(a.code);if(r.game)fail(409,'La ronda ya comenzó.');if(r.players.length>=8)fail(409,'Sala llena.');const p=makePlayer(a);r.players.push(p);r.updated=Date.now();send(res,200,{token:p.token,state:snapshot(r,p)});return true;
  }
  const m=path.match(/^\/api\/loteria\/room\/([a-f0-9]{12})\/(state|action)$/i);
  if(m){const r=find(m[1]),token=bearer(req),p=r.players.find(q=>q.token===token);if(!p)fail(401,'Sesión no válida.');r.updated=Date.now();
   if(m[2]==='state'&&req.method==='GET'){send(res,200,snapshot(r,p));return true;}
   if(m[2]==='action'&&req.method==='POST'){if(!p.host)fail(403,'Solo el anfitrión puede controlar el cantado.');const a=await body(req),g=r.game;
    switch(a.action){
     case 'start':if(g||r.players.length<2)fail(409,'Necesitas al menos dos personas y una sala nueva.');start(r);break;
     case 'play':if(g?.phase!=='paused'||!r.config.pace)fail(409,'No se puede iniciar.');g.phase='running';r.nextAt=Date.now()+r.config.pace*1000;break;
     case 'pause':if(g?.phase!=='running')fail(409,'El cantado no está activo.');g.phase='paused';r.nextAt=0;break;
     case 'next':if(g?.phase!=='paused')fail(409,'Pausa el cantado primero.');lotteryDraw(g);break;
     case 'reset':if(g?.phase!=='finished')fail(409,'Termina la ronda primero.');start(r);break;
     default:fail(400,'Acción desconocida.');
    }send(res,200,snapshot(r,p));return true;
   }
  }fail(404,'Ruta de lotería no encontrada.');
 };
}
