const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
const asset=(data,type)=>new Response(data,{headers:{...headers,'Content-Type':type}});
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function input(req){const raw=await req.text();if(raw.length>4096)fail('Solicitud demasiado grande.',413);try{return JSON.parse(raw||'{}')}catch{fail('Solicitud inválida.');}}
const validCode=c=>typeof c==='string'&&/^[A-F0-9]{8}$/.test(c);
function qrMatrix(url){const QRCode=qrRequire('./index'),q=new QRCode(-1,0);q.addData(url);q.make();return q.modules;}
export default {async fetch(req,env){
 const u=new URL(req.url),path=u.pathname,now=Date.now();
 try{
 if(path==='/')return asset(HTML,'text/html; charset=utf-8');
 if(path==='/jotacornia')return asset(JOTA,'text/html; charset=utf-8');
 if(path==='/app.js')return asset(UI,'text/javascript; charset=utf-8');
 if(path==='/style.css')return asset(STYLE,'text/css; charset=utf-8');
 if(path==='/art.webp')return asset(bytes(ART),'image/webp');
 if(path==='/hero.jpg')return asset(bytes(HERO),'image/webp');
 if(path==='/api/qr'&&req.method==='GET'){const code=u.searchParams.get('code');if(!validCode(code))fail('Código inválido.');return json({matrix:qrMatrix(u.origin+'/?join='+code)});}
 if(!path.startsWith('/api/'))return new Response('No encontrado',{status:404});
 if(!env.DB)fail('La sala todavía no está disponible.',503);
 if(path==='/api/create'&&req.method==='POST'){
  const body=await input(req);let r=createRoom(body.config,now);
  await env.DB.prepare('DELETE FROM lottery_rooms WHERE expires_at < ?').bind(now).run();
  for(let i=0;i<5;i++)try{await env.DB.prepare('INSERT INTO lottery_rooms (code,revision,expires_at,room_json) VALUES (?,0,?,?)').bind(r.code,now+TTL,JSON.stringify(r)).run();return json({token:r.hostToken,room:snapshot(r,{host:true,id:'host'},now)},201);}catch(e){if(!String(e).toLowerCase().includes('unique'))throw e;r=createRoom(body.config,now);}
  fail('No fue posible crear una sala.',503);
 }
 const code=u.searchParams.get('code');if(!validCode(code))fail('Código de sala inválido.');
 const joining=path==='/api/join'&&req.method==='POST',acting=path==='/api/action'&&req.method==='POST',reading=path==='/api/state'&&req.method==='GET';
 if(!joining&&!acting&&!reading)fail('Ruta no válida.',404);
 const body=joining||acting?await input(req):{};
 for(let attempt=0;attempt<12;attempt++){
  const row=await env.DB.prepare('SELECT revision,expires_at,room_json FROM lottery_rooms WHERE code=?').bind(code).first();
  if(!row||row.expires_at<now)fail('La sala no existe o ha caducado.',404);
  const r=JSON.parse(row.room_json);let a,dirty=false;
  if(joining){a=joinRoom(r,body.name,now);dirty=true;}
  else {a=actor(r,req.headers.get('Authorization')?.replace(/^Bearer /,''));if(!a.host&&now-a.lastSeen>7000){a.lastSeen=now;dirty=true;}}
  dirty=advance(r,now)||dirty;
  if(acting){apply(r,a,body.op,now,CARDS);dirty=true;}
  if(dirty){
   const res=await env.DB.prepare('UPDATE lottery_rooms SET revision=revision+1,expires_at=?,room_json=? WHERE code=? AND revision=?').bind(now+TTL,JSON.stringify(r),code,row.revision).run();
   if(res.meta.changes!==1)continue;
  }
  return json({...(joining?{token:a.token}:{}),room:snapshot(r,a,now)});
 }
 fail('La sala está ocupada. Intenta de nuevo.',409);
 }catch(e){if(!e.status)console.error(e.message);return json({error:e.status?e.message:('No se pudo completar la operación. '+(e.message==='Configuración no válida.'?e.message:'Intenta de nuevo.'))},e.status??(e.message==='Configuración no válida.'?400:500));}
}};
