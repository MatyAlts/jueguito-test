const Game=(()=>{
const base={name:'Las Acacias',plots:[[-13,-11],[13,-11],[-13,12],[13,12]],shop:[0,-17],supply:[0,2]};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function valid(m){return m&&typeof m.name==='string'&&m.name.length<=50&&Array.isArray(m.plots)&&m.plots.length===4&&[...m.plots,m.shop,m.supply].every((p,i,all)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=22)&&all.slice(0,i).every(q=>dist(p,q)>8))}
function room(map=base){return {round:1,map,players:{},homes:map.plots.map(()=>({stage:0,power:true,mail:false,shield:0,decor:[],cash:2})),drops:[],end:Date.now()+480000,result:'',event:''}}
function join(s,id,name){let pool=count(s,0)+count(s,1)<4?[0,1]:[2,3];let t=pool.sort((a,b)=>count(s,a)-count(s,b))[0];if(count(s,t)>=2)return false;let [x,z]=s.map.plots[t];s.players[id]={name:String(name||'Vecino').slice(0,16),t,x,z:z+4,yaw:0,pitch:0,hand:'',tickets:0};return true}
function count(s,t){return Object.values(s.players).filter(p=>p.t===t).length}
function targets(s){let [x,z]=s.map.shop;let a=[['wood',...s.map.supply],['store',x-2,z+2],['wheel',x+2,z+2]];s.map.plots.forEach(([x,z],i)=>a.push(['build',x,z+2,i],['switch',x-3,z+2,i],['mail',x+3,z+2,i]));s.drops.forEach(d=>a.push(['drop',d.x,d.z,d.id]));return a}
function action(s,id,a,k){let p=s.players[id];if(!p||s.result)return '';let h=s.homes[p.t];
if(a==='release'&&p.hand){if(s.drops.length>=64)s.drops.shift();s.drops.push({x:p.x,z:p.z,id:Math.random(),item:p.hand});p.hand='';return 'Objeto en el suelo'}
let q=targets(s).find(v=>v[0]===a&&v[3]===k&&dist([p.x,p.z],v.slice(1,3))<3.8);if(!q)return '';
if(a==='wood'&&!p.hand){p.hand='tablón';return 'Llevá el tablón a tu obra o vendelo en el súper'}
if(a==='drop'&&!p.hand){let i=s.drops.findIndex(d=>d.id===k);p.hand=s.drops.splice(i,1)[0].item;return 'Recogiste '+p.hand}
if(a==='store'){if(p.hand==='tablón'){p.hand='';h.cash+=2;p.tickets++;return 'Entrega completa · +$2 y una ficha'}if(!p.hand&&h.cash>=2){h.cash-=2;p.hand='carta';return 'Carta con resorte · dejala en otro buzón'}return 'La carta cuesta $2. Vendé madera para ganar plata.'}
if(a==='wheel'){if(!p.tickets)return 'Necesitás una ficha del súper';const prizes=['flamenco','gnomo','cactus','pato'];
const available=prizes.filter(item=>!h.decor.includes(item));
p.tickets--;
if(!available.length){h.cash+=3;return 'Colección completa · premio de $3'}
const prize=available[Math.floor(Math.random()*available.length)];
h.decor.push(prize);h.cash+=Math.floor(Math.random()*3);
return 'Premio para el jardín · '+prize}
let house=s.homes[k];if(a==='build'){if(k!==p.t)return 'Esta obra pertenece a otra pareja';if(h.stage===3){s.result='¡Inauguró la casa '+(k+1)+'!';return s.result}if(!h.power)return 'Levantá la palanca de luz';if(p.hand!=='tablón')return 'Traé madera de la rotonda';p.hand='';h.stage++;return ['','Paredes listas','Techo listo','Luz instalada · tocá el timbre'][h.stage]}
if(a==='switch'){if(k===p.t){house.power=true;house.shield=Date.now()+8000;return 'Luz conectada'}if(Date.now()<house.shield)return 'La térmica está protegida';house.power=false;return 'Cortaste la luz'}
if(a==='mail'){if(k!==p.t&&p.hand==='carta'){house.mail=true;p.hand='';return 'Carta entregada'}if(k===p.t&&house.mail){house.mail=false;p.shock=Date.now()+3000;s.event=p.name+' abrió la carta. ¡HONK!';return s.event}return 'Buzón de la casa '+(k+1)}
return 'Tenés las manos ocupadas'}
function tick(s){if(!s.result&&Date.now()>=s.end){let ranks=s.homes.map((h,i)=>count(s,i)?h.stage:-1),best=Math.max(...ranks);s.result='Tiempo cumplido · '+ranks.map((v,i)=>v===best?'Casa '+(i+1):'').filter(Boolean).join(' y ')}}
return {base,valid,room,join,targets,action,tick}})();
if(typeof module!=='undefined')module.exports=Game;


