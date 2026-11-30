const $=id=>document.getElementById(id),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.08,160),ren=new THREE.WebGLRenderer({antialias:true});
document.body.prepend(ren.domElement);ren.setPixelRatio(Math.min(devicePixelRatio,1.6));scene.background=new THREE.Color(0xffddb0);scene.fog=new THREE.FogExp2(0xffdfbd,.011);scene.add(new THREE.HemisphereLight(0xfff2d6,0x99a39a,2.1));const sun=new THREE.DirectionalLight(0xffe2bc,2.4);sun.position.set(-15,24,9);scene.add(sun);
const world=new THREE.Group();scene.add(world);const mats=new Map(),cube=new THREE.BoxGeometry();
function mesh(g,geo,c,x,y,z,w,h,d){if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,flatShading:true}));const o=new THREE.Mesh(geo,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
const box=(g,c,x,y,z,w,h,d)=>mesh(g,cube,c,x,y,z,w,h,d),round=new THREE.CylinderGeometry(1,1,1,24),ball=new THREE.IcosahedronGeometry(1,0),roof=new THREE.ConeGeometry(1,1,4);
function sign(g,str,x,y,z,w,bg='#204435'){let c=document.createElement('canvas');c.width=512;c.height=100;let ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,100);ctx.fillStyle='#fff5cb';ctx.font='900 67px Arial';ctx.textAlign='center';ctx.fillText(str,256,74,490);let tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;let m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/5.12),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));m.position.set(x,y,z);g.add(m);return m}
let map=Game.base,s,id,code='',net=false,active=false,yaw=0,pitch=0,x=0,z=0,look,stage=[],drops=new Map(),avatars=new Map(),keys={},timer=0,pending=null,busy=false,paused=false;
const colors=[0xd56d49,0x5996a1,0xe0aa42,0x9a78a4];
function buildWorld(){world.clear();avatars.clear();drops.clear();stage=[];box(world,0x9ebf70,0,-.3,0,180,.5,180);box(world,0xb79e83,0,-.02,0,8,.12,58);box(world,0xb79e83,0,-.02,0,60,.12,7);let [a,b]=map.supply;mesh(world,round,0xe3d3ae,a,.08,b,4,.2,4);for(let i=0;i<5;i++)box(world,0xb47a45,a,.28+i*.17,b,2.3,.15,.65);sign(world,'MADERA',a,1.8,b+.45,2.4);
let [u,v]=map.shop;box(world,0xf4bc70,u,2,v-2,9,4,5);box(world,0x447777,u,1.7,v+.54,6,2.5,.1);for(let j=0;j<9;j++)box(world,j%2?0xffe2a6:0xda5546,u-4+j,3.4,v+1,1,.23,1.6).rotation.x=.14;sign(world,'SÚPER  •  TITO',u,4.5,v+.62,7,'#ad4933');sign(world,'CAJA',u-2,1.4,v+1.1,1.6);mesh(world,round,0xe38a39,u+2,1.4,v+1.1,.7,.22,.7).rotation.x=Math.PI/2;sign(world,'RULETA',u+2,2.45,v+1,2);
map.plots.forEach(([a,b],i)=>{box(world,0xe3ccaa,a,.11,b,8,.24,6);for(let j=-4;j<=4;j++){box(world,0xe9d9b0,a+j,.58,b-3.8,.26,1.2,.22)}box(world,0xe9d9b0,a,.65,b-3.8,8.6,.17,.15);let walls=box(world,colors[i],a,1.52,b-1,5.1,2.8,3.4),top=mesh(world,roof,0x96533f,a,3.48,b-1,4.4,1.6,3.2);top.rotation.y=Math.PI/4;let door=box(world,0x39645d,a,1.1,b+.73,1.1,2,.12);let glow=box(world,0xffdc65,a+1.6,1.7,b+.73,.9,.85,.15);box(world,0x675745,a-3,.65,b+2,.2,1.3,.25);let lever=box(world,0xe68932,a-3,1.2,b+2,.5,.5,.35);box(world,0x72553e,a+3,.6,b+2,.17,1.2,.17);box(world,colors[i],a+3,1.25,b+2,.65,.5,.7);sign(world,'CASA 0'+(i+1),a,1.65,b+2.3,2.4);const owner=sign(world,'Disponible',a,1.04,b+2.3,3.6);let bird=new THREE.Group();world.add(bird);bird.position.set(a+3,0,b);box(bird,0xeb7c92,0,.9,0,.65,.42,.35);box(bird,0xeb7c92,.28,1.2,0,.15,.7,.17);box(bird,0x423839,.46,1.5,0,.35,.13,.17);box(bird,0xa26a50,0,.45,0,.08,.9,.08);const ornaments={flamenco:bird};
function ornament(name,dx,dz){const group=new THREE.Group();world.add(group);group.position.set(a+dx,0,b+dz);ornaments[name]=group;return group}
let gnome=ornament('gnomo',-3,0);
mesh(gnome,ball,0x466ca2,0,.4,0,.36,.44,.32);
mesh(gnome,ball,0xf0bd92,0,.84,0,.28,.29,.25);
mesh(gnome,roof,0xc84737,0,1.16,0,.38,.6,.38);
let cactus=ornament('cactus',-3,-2);
mesh(cactus,round,0xca7353,0,.24,0,.34,.48,.34);
box(cactus,0x477c4b,0,.9,0,.3,1.05,.3);
box(cactus,0x477c4b,.2,.9,0,.4,.16,.2);
box(cactus,0x477c4b,.37,1,0,.16,.32,.2);
let duck=ornament('pato',3,-2);
mesh(duck,ball,0xf5c449,0,.35,0,.55,.33,.35);
mesh(duck,ball,0xffdc59,.31,.7,0,.26,.26,.24);
box(duck,0xee8737,.56,.65,0,.27,.1,.19);
box(duck,0x342f29,.39,.75,.19,.07,.07,.05);
Object.values(ornaments).forEach(obj=>obj.visible=false);
stage.push({walls,top,door,glow,lever,ornaments,owner})});
for(let i=0;i<84;i++){let th=i*2.39996,r=34+i%8*2,tx=Math.cos(th)*r,tz=Math.sin(th)*r;box(world,0x8a7052,tx,1.2,tz,.55,2.5,.55);mesh(world,ball,[0x699965,0x839c58,0x658766][i%3],tx,3.2,tz,2,2+i%3*.4,2)}
}
function sync(){s.homes.forEach((h,i)=>{let o=stage[i];o.walls.visible=o.door.visible=h.stage>=1;o.top.visible=h.stage>=2;o.glow.visible=h.stage>=3&&h.power;o.lever.rotation.z=h.power?-.5:.5;for(const [name,obj] of Object.entries(o.ornaments))obj.visible=h.decor.includes(name);
const names=Object.values(s.players).filter(p=>p.t===i).map(p=>p.name).join(' y ')||'Disponible';
if(o.owner.userData.label!==names){const texture=o.owner.material.map,canvas=texture.image,ctx=canvas.getContext('2d');ctx.fillStyle='#204435';ctx.fillRect(0,0,512,100);ctx.fillStyle='#fff5cb';ctx.fillText(names,256,74,490);texture.needsUpdate=true;o.owner.userData.label=names}});
for(let [k,o] of drops)if(!s.drops.some(d=>d.id===k)){world.remove(o);drops.delete(k)}for(let d of s.drops)if(!drops.has(d.id))drops.set(d.id,box(world,d.item==='carta'?0xffe2c2:0xad7541,d.x,.21,d.z,1,.25,.5));
for(let [k,o] of avatars)if(!s.players[k]){world.remove(o);avatars.delete(k)}
for(let [k,p] of Object.entries(s.players)){if(k===id)continue;let o=avatars.get(k);if(!o){o=new THREE.Group();world.add(o);avatars.set(k,o);box(o,colors[p.t],0,.95,0,.65,.73,.43);box(o,0xf2bc89,0,1.6,0,.57,.57,.5);box(o,colors[p.t],0,1.91,.04,.65,.15,.65);o.eyes=[];for(let u of [-.15,.15]){box(o,0xfff3d6,u,1.65,-.255,.2,.16,.04);o.eyes.push(box(o,0x252c27,u,1.66,-.285,.085,.09,.02));box(o,0x37495a,u,.34,0,.23,.65,.29)}o.mouth=box(o,0x633b32,0,1.44,-.265,.2,.05,.04);o.held=box(o,0xb47844,.4,.85,-.3,.24,.25,1.3);sign(o,p.name,0,2.3,0,1.4)}
o.position.set(p.x,0,p.z);o.rotation.y=p.yaw;o.eyes.forEach((e,i)=>{e.position.y=1.66+p.pitch*.05;e.position.x=(i?.15:-.15)+Math.sin(yaw-p.yaw)*.04});o.mouth.scale.y=p.shock>Date.now()?.2:.05;o.held.visible=!!p.hand}
}
let sound;function honk(){if(!sound)return;for(let [i,hz] of [370,247,294].entries()){let o=sound.createOscillator(),v=sound.createGain(),at=sound.currentTime+i*.11;o.type='triangle';o.frequency.value=hz;o.connect(v);v.connect(sound.destination);v.gain.setValueAtTime(.15,at);v.gain.exponentialRampToValueAtTime(.001,at+.18);o.start(at);o.stop(at+.2)}}function msg(t){if(!t)return;if(t.includes('HONK')||t.includes('flamenco'))honk();$('notice').textContent=t;$('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,3200)}
async function api(body){let r=await fetch('/api',{method:'POST',body:JSON.stringify(body)}),v=await r.json();if(!r.ok)throw Error(v.error);return v}
let serverOffset=0;function spawn(){keys={};pending=null;look=null;let p=s.players[id];x=p.x;z=p.z;yaw=Math.atan2(x-map.supply[0],z-map.supply[1]);pitch=0}
async function start(network){try{if(window.AudioContext)sound??=new AudioContext();if(network){if(location.protocol==='file:')throw Error('Abrí Jugar.cmd para jugar en red');let v=await api({op:'join',name:$('nick').value,code:$('code').value.trim(),map});serverOffset=v.now-Date.now();({id,code,s}=v);map=s.map}else{id='local';s=Game.room(map);Game.join(s,id,'Vos')}net=network;buildWorld();spawn();active=true;$('menu').hidden=true;for(let n of ['hud','prompt','dot'])$(n).hidden=false;$('mic').hidden=!net;ren.domElement.requestPointerLock()?.catch(()=>{});sync()}catch(e){$('status').textContent=e.message}}
$('solo').onclick=()=>start(false);$('online').onclick=()=>start(true);
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(map,null,2)]));a.download='barrio.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)};
$('upload').onchange=async e=>{try{let m=JSON.parse(await e.target.files[0].text());if(!Game.valid(m))throw Error('Revisá las cuatro parcelas y las distancias del mapa');map=m;buildWorld();$('mapname').textContent=m.name}catch(e){$('status').textContent=e.message}};
function act(){if(!look)return;pending={action:look[0],k:look[3]};if(!net){msg(Game.action(s,id,pending.action,pending.k));pending=null;sync()}}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement){yaw-=e.movementX*.0023;pitch=Math.max(-1.35,Math.min(1.35,pitch-e.movementY*.0023))}});
ren.domElement.onclick=()=>{if(active&&!s.result){if(document.pointerLockElement)act();else ren.domElement.requestPointerLock()?.catch(()=>{})}};
onkeydown=e=>{if(!active||s.result)return;keys[e.code]=true;if(e.repeat)return;if(e.code==='KeyV'&&net)voice();if(e.code==='KeyE'&&document.pointerLockElement)act()};onkeyup=e=>keys[e.code]=false;onblur=()=>keys={};
async function poll(){if(!active||!net||busy)return;busy=true;let a=pending;pending=null;try{let v=await api({id,round:s.round,pos:[x,z,yaw,pitch],...a});let previousRound=s.round;serverOffset=v.now-Date.now();if(s.event!==v.s.event)msg(v.s.event);s=v.s;if(previousRound!==s.round)spawn();sync();msg(v.msg);for(let signal of v.signals)await receive(signal);updatePeers()}catch(e){if(e.message==='Sesión vencida'){sessionStorage.setItem('vecinosRoom',code);location.reload()}else msg(e.message)}finally{busy=false}}
setInterval(poll,110);
$('again').onclick=async()=>{if(net){await api({op:'restart',id,round:s.round});await poll()}else{s=Game.room(map);Game.join(s,id,'Vos');spawn();sync()}};
let stream,muted=false;const peers=new Map();async function voice(){try{if(!stream){stream=await navigator.mediaDevices.getUserMedia({audio:true});for(let [key,pc] of peers){await pc.sender.replaceTrack(stream.getAudioTracks()[0])}}else muted=!muted;stream.getTracks().forEach(t=>t.enabled=!muted);$('mic').textContent=muted?'V · Voz apagada':'V · Voz activa'}catch{msg('El micrófono requiere permiso y localhost o HTTPS')}}$('mic').onclick=voice;
function peer(key){if(peers.has(key))return peers.get(key);let pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});peers.set(key,pc);pc.onicecandidate=e=>{if(e.candidate)api({op:'signal',id,to:key,data:{ice:e.candidate}}).catch(()=>{})};pc.ontrack=e=>{pc.audio=new Audio();pc.audio.srcObject=new MediaStream([e.track]);pc.audio.play().catch(()=>{})};pc.queue=[];return pc}
async function offer(key){let pc=peer(key);pc.sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender;if(stream)await pc.sender.replaceTrack(stream.getAudioTracks()[0]);await pc.setLocalDescription(await pc.createOffer());await api({op:'signal',id,to:key,data:{desc:pc.localDescription}})}
async function receive({from,data}){let pc=peer(from);if(data.desc){await pc.setRemoteDescription(data.desc);if(data.desc.type==='offer'){let tr=pc.getTransceivers()[0];tr.direction='sendrecv';pc.sender=tr.sender;if(stream)await pc.sender.replaceTrack(stream.getAudioTracks()[0]);await pc.setLocalDescription(await pc.createAnswer());await api({op:'signal',id,to:from,data:{desc:pc.localDescription}})}for(let ice of pc.queue)await pc.addIceCandidate(ice);pc.queue=[]}else if(pc.remoteDescription)await pc.addIceCandidate(data.ice);else pc.queue.push(data.ice)}
function updatePeers(){for(let [key,pc] of peers){let p=s.players[key];if(!p){pc.close();peers.delete(key)}else if(pc.audio)pc.audio.volume=Math.max(0,1-Math.hypot(x-p.x,z-p.z)/24)}if(window.RTCPeerConnection)for(let k of Object.keys(s.players))if(k>id&&!peers.has(k))offer(k).catch(()=>{})}
onpageshow=e=>{if(e.persisted)location.reload()};
const lastRoom=sessionStorage.getItem('vecinosRoom');
if(lastRoom){$('code').value=lastRoom;sessionStorage.removeItem('vecinosRoom');$('status').textContent='Volvé a entrar a tu sala.'}
document.addEventListener('pointerlockchange',()=>{keys={}});
onpagehide=()=>{if(net)navigator.sendBeacon('/api',JSON.stringify({op:'leave',id}))};
const labels={wood:'Recoger madera',store:'Comprar carta · $2',wheel:'Girar ruleta',build:'Construir',switch:'Mover palanca',mail:'Abrir buzón',drop:'Recoger objeto',release:'Soltar objeto'};
function blocked(x,z){let [a,b]=map.shop;if(Math.abs(x-a)<4.75&&Math.abs(z-b+2)<2.7)return true;return s.homes.some((h,i)=>h.stage&&Math.abs(x-map.plots[i][0])<2.8&&Math.abs(z-map.plots[i][1]+1)<1.95)}
buildWorld();let prev=performance.now();function frame(t){requestAnimationFrame(frame);leave.hidden=!active||!!s?.result||!!document.pointerLockElement;let dt=Math.min(.05,(t-prev)/1000);prev=t;if(!active){cam.position.set(26,20,30);cam.lookAt(0,1,-4)}else{let p=s.players[id],h=s.homes[p.t];if(!net)Game.tick(s);$('finish').hidden=!s.result;if(s.result){$('winner').textContent=s.result;if(document.pointerLockElement)document.exitPointerLock()}let f=+!!keys.KeyW-!!keys.KeyS,r=+!!keys.KeyD-!!keys.KeyA;if(!document.pointerLockElement||s.result)f=r=0;let speed=6*dt/Math.max(1,Math.hypot(f,r)),nx=Math.max(-30,Math.min(30,x+(Math.cos(yaw)*r-Math.sin(yaw)*f)*speed)),nz=Math.max(-30,Math.min(30,z+(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed));if(!blocked(nx,z))x=nx;if(!blocked(x,nz))z=nz;if(!net)Object.assign(p,{x,z,yaw,pitch});cam.position.set(x,1.72+(f||r?Math.sin(t*.012)*.05:0),z);cam.rotation.order='YXZ';cam.rotation.set(pitch,yaw,0);let best=Infinity;look=null;for(let q of Game.targets(s)){let dx=q[1]-x,dz=q[2]-z,d=Math.hypot(dx,dz),dot=(-dx*Math.sin(yaw)-dz*Math.cos(yaw))/Math.max(.01,d);if(d<3.7&&(dot>.55||d<.72)&&d-dot<best){look=q;best=d-dot}}if(!look&&p.hand)look=['release'];let label=look&&labels[look[0]];if(look?.[0]==='store'&&p.hand==='tablón')label='Vender tablón · +$2';if(look?.[0]==='build'&&h.stage===3)label='Tocar timbre';$('prompt').textContent=!document.pointerLockElement?'Clic para mirar y caminar':label?'E / clic · '+label:'WASD · Caminar';let secs=Math.max(0,Math.ceil((s.end-Date.now()-(net?serverOffset:0))/1000));$('hud').textContent=(net?'Sala '+code:'Práctica')+'  ·  Casa '+(p.t+1)+'  ·  '+h.stage+'/3  ·  $'+h.cash+'  ·  '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+(p.hand?'  ·  '+p.hand:'')}
ren.render(scene,cam)}onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setSize(innerWidth,innerHeight)};onresize();requestAnimationFrame(frame);


async function exitGame(){
  if(!active)return;
  active=false;
  keys={};
  if(document.pointerLockElement)document.exitPointerLock();
  if(net){
    sessionStorage.setItem('vecinosRoom',code);
    try{await api({op:'leave',id})}catch{}
  }
  location.reload();
}
$('leave').onclick=exitGame;
$('exitRound').onclick=exitGame;
