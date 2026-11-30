const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),G=require('./game');
const rooms=new Map(),sessions=new Map();
function leave(id){const u=sessions.get(id);if(!u)return;const s=rooms.get(u.code);G.action(s,id,'release');delete s.players[id];sessions.delete(id);if(!Object.keys(s.players).length)rooms.delete(u.code)}
setInterval(()=>{for(const [id,u] of sessions)if(Date.now()-u.time>45000)leave(id)},5000).unref();
http.createServer(async(req,res)=>{try{
if(req.method==='POST'&&req.url==='/api'){let raw='';for await(const part of req){raw+=part;if(raw.length>65536)throw Error('Datos demasiado grandes')}const b=JSON.parse(raw);let out={};
if(b.op==='join'){const code=String(b.code||crypto.randomBytes(3).toString('hex')).toUpperCase();if(!/^[A-Z0-9]{1,12}$/.test(code))throw Error('Código inválido');if(!rooms.has(code))rooms.set(code,G.room(G.valid(b.map)?b.map:G.base));const s=rooms.get(code),id=crypto.randomUUID();if(!G.join(s,id,b.name))throw Error('Sala llena');sessions.set(id,{code,time:Date.now(),signals:[]});out={id,code,s}}
else{const u=sessions.get(b.id);if(!u)throw Error('Sesión vencida');u.time=Date.now();let s=rooms.get(u.code),p=s.players[b.id];G.tick(s);
if(b.op==='leave')leave(b.id);
else if(b.op==='signal'){let other=sessions.get(b.to);if(other?.code===u.code&&other.signals.length<200)other.signals.push({from:b.id,data:b.data})}
else{const current=b.round===s.round;if(current&&!s.result&&Array.isArray(b.pos)&&b.pos.length===4&&b.pos.every(Number.isFinite)){[p.x,p.z,p.yaw,p.pitch]=b.pos;p.x=Math.max(-30,Math.min(30,p.x));p.z=Math.max(-30,Math.min(30,p.z))}
if(current&&b.op==='restart'&&s.result){let fresh=G.room(s.map);fresh.round=s.round+1;for(const [key,v] of Object.entries(s.players)){G.join(fresh,key,v.name);let [x,z]=s.map.plots[v.t];Object.assign(fresh.players[key],{t:v.t,x,z:z+4})}rooms.set(u.code,s=fresh)}
out={msg:current&&b.action?G.action(s,b.id,b.action,b.k):'',s,signals:u.signals.splice(0)}}}
out.now=Date.now();res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out));return}
let file={'/':'index.html','/three.min.js':'three.min.js','/game.js':'game.js','/client.js':'client.js'}[req.url];if(!file){res.writeHead(404).end();return}res.setHeader('Content-Type',file.endsWith('js')?'application/javascript':'text/html; charset=utf-8');fs.createReadStream(path.join(__dirname,file)).pipe(res)
}catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}))}}).listen(process.env.PORT||4173,'0.0.0.0',()=>console.log('Vecinos en Obra · http://localhost:'+(process.env.PORT||4173)));

