import * as T from "three";
import { batchNeighborhood } from "./batch-neighborhood";
import { stations, stake } from "../../../packages/shared/src/content/shop";
import { PRIZES, ROULETTE_STAND, type PrizeKind, type RouletteSpot } from "../../../packages/shared/src/content/roulette";
import type { ShopState } from "../../../packages/shared/src/protocol";

const prizeLook:Record<PrizeKind,{label:string;color:string}>={
  nothing:{label:"Nada",color:"#5d6b66"},
  small:{label:"$10",color:"#3f8f5a"},
  big:{label:"$25",color:"#2f6f9e"},
  item:{label:"Producto",color:"#d98a2b"},
  decor:{label:"Adorno",color:"#c45a8c"},
  cosmetic:{label:"Accesorio",color:"#8a5cc4"},
  taser:{label:"TASER",color:"#e0c23a"},
};

function canvasTexture(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  draw(canvas.getContext("2d")!);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

/** Tajadas de la rueda en ángulo del mundo (antihorario desde +x), proporcionales a la probabilidad. */
const total=PRIZES.reduce((sum,p)=>sum+p.weight,0);
const slices=(()=>{
  let at=Math.PI/2;
  return PRIZES.map(p=>{const size=p.weight/total*Math.PI*2,slice={kind:p.kind,from:at,to:at+size};at+=size;return slice;});
})();

/** Un puesto de la Ruleta del barrio, entre dos casas y con el frente hacia el súper. */
function createRoulette(scene:T.Scene,calm:()=>boolean,spot:RouletteSpot,index:number){
  const {radius,axle,counter}=ROULETTE_STAND;
  const stand=new T.Group();stand.position.set(spot.x,0,spot.z);stand.rotation.y=spot.rotation;scene.add(stand);
  const wood=new T.MeshStandardMaterial({color:0x7a4a32,flatShading:true});
  const trim=new T.MeshStandardMaterial({color:0xe8b351,flatShading:true});
  // Las piezas fijas se juntan en una sola malla al final (menos llamadas de dibujo); los carteles con textura quedan aparte.
  const fixed=new T.Group();stand.add(fixed);
  const part=(geometry:T.BufferGeometry,material:T.Material,px:number,py:number,pz:number)=>{
    const mesh=new T.Mesh(geometry,material);mesh.position.set(px,py,pz);fixed.add(mesh);return mesh;
  };
  for(const side of [-1,1])part(new T.BoxGeometry(.2,3.2,.2),wood,side*1.25,1.6,0);
  part(new T.BoxGeometry(2.9,.16,.24),wood,0,3.25,0);
  // Cartel arriba de todo, a la altura del techo del súper.
  const title=canvasTexture(768,160,ctx=>{
    ctx.fillStyle="#7d2f2a";ctx.fillRect(0,0,768,160);
    ctx.strokeStyle="#f3d37a";ctx.lineWidth=10;ctx.strokeRect(8,8,752,144);
    ctx.fillStyle="#fff1c4";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold 76px system-ui";ctx.fillText("RULETA DEL BARRIO",384,84,720);
  });
  part(new T.PlaneGeometry(2.9,.6),new T.MeshStandardMaterial({map:title,emissive:0xffffff,emissiveMap:title,emissiveIntensity:.35}),0,3.66,.04);
  part(new T.BoxGeometry(3,.1,.3),trim,0,3.32,0);
  // Mostrador adelante: ahí se para el vecino para tirar.
  part(new T.BoxGeometry(2.3,.86,.5),new T.MeshStandardMaterial({color:0x9a5a3c,flatShading:true}),0,.43,counter);
  part(new T.BoxGeometry(2.4,.1,.6),trim,0,.91,counter);
  // Barandas a los costados: entre el mostrador y la rueda no se pasa.
  for(const side of [-1,1])part(new T.BoxGeometry(.1,.8,counter-.35),wood,side*1.2,.5,(counter+.1)/2);
  const price=canvasTexture(512,128,ctx=>{
    ctx.fillStyle="#255247";ctx.fillRect(0,0,512,128);
    ctx.fillStyle="#fff1c4";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold 52px system-ui";ctx.fillText("$"+stake+" la tirada · de noche",256,66,480);
  });
  part(new T.PlaneGeometry(1.9,.47),new T.MeshStandardMaterial({map:price,emissive:0xffffff,emissiveMap:price,emissiveIntensity:.25}),0,.47,counter+.255);
  // La rueda: cara pintada con una tajada por premio, del tamaño de su probabilidad.
  const face=canvasTexture(1024,1024,ctx=>{
    const c=512,r=500;
    for(const s of slices){
      ctx.beginPath();ctx.moveTo(c,c);ctx.arc(c,c,r,-s.to,-s.from);ctx.closePath();
      ctx.fillStyle=prizeLook[s.kind].color;ctx.fill();
      ctx.strokeStyle="#fff7df";ctx.lineWidth=8;ctx.stroke();
      const mid=(s.from+s.to)/2;
      ctx.save();ctx.translate(c+Math.cos(mid)*r*.62,c-Math.sin(mid)*r*.62);ctx.rotate(-mid);
      ctx.fillStyle="#fffaf0";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font="bold "+(s.kind==="taser"?64:58)+"px system-ui";
      ctx.fillText(prizeLook[s.kind].label,0,0,r*.62);ctx.restore();
    }
    ctx.beginPath();ctx.arc(c,c,r,0,Math.PI*2);ctx.lineWidth=18;ctx.strokeStyle="#f3d37a";ctx.stroke();
  });
  const wheel=new T.Group();wheel.position.set(0,axle,.12);stand.add(wheel);
  const disc=new T.Mesh(new T.CircleGeometry(radius,64),new T.MeshStandardMaterial({map:face,emissive:0xffffff,emissiveMap:face,emissiveIntensity:.3}));
  disc.position.z=.07;wheel.add(disc);
  const rim=new T.Mesh(new T.CylinderGeometry(radius+.05,radius+.05,.12,48),trim);rim.rotation.x=Math.PI/2;wheel.add(rim);
  const hub=new T.Mesh(new T.CylinderGeometry(.13,.13,.24,16),new T.MeshStandardMaterial({color:0x3b3b3b}));
  hub.rotation.x=Math.PI/2;hub.position.z=.1;wheel.add(hub);
  batchNeighborhood(wheel);
  part(new T.BoxGeometry(2.5,.12,.12),wood,0,axle,-.16);
  // Aguja fija arriba: marca el premio.
  const needle=part(new T.ConeGeometry(.12,.34,4),new T.MeshStandardMaterial({color:0xfff3d0,emissive:0x664400}),0,axle+radius+.12,.26);
  needle.rotation.z=Math.PI;
  batchNeighborhood(fixed);
  // Lamparitas alrededor de la rueda, todas en una sola llamada de dibujo: titilan y corren mientras gira.
  const count=20,bulbs=new T.InstancedMesh(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({color:0xffffff}),count);
  const place=new T.Object3D(),glow=new T.Color(),bulbColor=new T.Color(0xffd76a);
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;place.position.set(Math.cos(a)*(radius+.2),axle+Math.sin(a)*(radius+.2),.16);place.updateMatrix();
    bulbs.setMatrixAt(i,place.matrix);bulbs.setColorAt(i,bulbColor);
  }
  stand.add(bulbs);
  let angle=0,from=0,to=0,start=-1,sequence=-1;
  const duration=3200;
  const frame=(result:ShopState["betResult"],now:number)=>{
    if(result?.id==="sausage" && result.seq!==sequence){
      const first=sequence<0;sequence=result.seq;
      // Cada tirada mueve solo la rueda del puesto donde se jugó.
      if((result.stand??0)===index){
      const kind=(result.kind as PrizeKind|undefined)??(result.won?"small":"nothing");
      const slice=slices.find(s=>s.kind===kind)??slices[0];
      // Un punto al azar dentro de la tajada, para que no caiga siempre en el medio.
      const target=Math.PI/2-(slice.from+(slice.to-slice.from)*(.2+.6*Math.random()));
      const turn=Math.PI*2,base=angle-((angle%turn)+turn)%turn;
      from=angle;to=base+((target%turn)+turn)%turn+(first?0:turn*5);
      if(first){angle=to;from=to;}
      start=first?-1:now;
      }
    }
    const spinning=start>=0 && now-start<duration;
    if(spinning){
      const t=(now-start)/duration;
      angle=calm()?to:from+(to-from)*(1-(1-t)**3);
    } else if(start>=0){angle=to;start=-1;}
    wheel.rotation.z=angle;
    for(let i=0;i<count;i++){
      const lit=calm()?1:spinning?(Math.floor(now/70+i)%4===0?1:.45):.75+.25*Math.sin(now*.004+i*1.3);
      bulbs.setColorAt(i,glow.copy(bulbColor).multiplyScalar(lit));
    }
    bulbs.instanceColor!.needsUpdate=true;
  };
  return {frame,dispose:()=>stand.removeFromParent()};
}

export function createBetGames(scene:T.Scene,world:T.Scene,spots:()=>readonly RouletteSpot[],model:(sku:string)=>T.Mesh,calm:()=>boolean=()=>false){
  const games=new Map<string,T.Object3D[]>();
  for(const s of stations.filter(s=>s.kind==="bet")){
    const pieces:T.Object3D[]=[];
    if(s.sku==="chickens"){
      for(let i=0;i<2;i++){const bird=model("goose");bird.scale.setScalar(.35);bird.position.set(s.x+.12*i,.94,s.z);pieces.push(bird);}
    } else if(s.sku==="chori"){
      for(let i=0;i<3;i++){
        const reel=new T.Mesh(new T.CylinderGeometry(.11,.11,.14,8),new T.MeshStandardMaterial({color:[0xeeb657,0xb86341,0xe7d5b7][i],flatShading:true}));
        reel.position.set(s.x-.18+i*.18,1,s.z);reel.rotation.z=Math.PI/2;pieces.push(reel);
      }
    } else {
      const flag=model("sign");flag.position.set(s.x,.92,s.z);flag.scale.setScalar(.63);pieces.push(flag);
    }
    games.set(s.sku,pieces);scene.add(...pieces);
  }
  // Los puestos salen del mapa: si cambia el mapa, se rearman en su lugar nuevo.
  let roulettes:ReturnType<typeof createRoulette>[]=[],placed="";
  let sequence=-1,start=-1;
  return (result:ShopState["betResult"],now:number)=>{
    const key=JSON.stringify(spots());
    if(key!==placed){roulettes.forEach(r=>r.dispose());roulettes=spots().map((spot,i)=>createRoulette(world,calm,spot,i));placed=key;}
    roulettes.forEach(r=>r.frame(result,now));
    if(!result)return;
    if(result.seq!==sequence){sequence=result.seq;start=now;}
    const t=Math.min((now-start)/2100,1), pieces=games.get(result.id);
    if(!pieces)return;
    const station=stations.find(s=>s.kind==="bet"&&s.sku===result.id)!;
    pieces.forEach((piece,i)=>{
      const w=result.won?1:-1, anim=Math.sin(t*Math.PI);
      if(result.id==="chickens"){
        piece.position.z=station.z-.22+t*(i===Number(result.won)?.43:.29);
        piece.position.y=.94+Math.abs(Math.sin(t*26+i))*.07*anim;
      }
      if(result.id==="chori")piece.rotation.x=(1-(1-t)**2)*Math.PI*(12+i*.45+w*.65);
    });
  };
}
