import {defaultLayout,placeLayer} from "./mapped-layer";
﻿import * as T from "three";
import { createAvatar } from "./avatar";
import { batchNeighborhood } from "./batch-neighborhood";
import { createBetGames } from "./bet-games";
import { createTroubleEffects } from "./trouble-effects";
import { makeProduct } from "./products";
import type { ActorState, Snapshot } from "../../../packages/shared/src/protocol";
import { BETS, SHOP_SECTIONS, maxBetsPerRound, stake, shopPrice, skuPrice, stations } from "../../../packages/shared/src/content/shop";
import { SABOTAGES } from "../../../packages/shared/src/content/sabotages";
import { itemInfo } from "../../../packages/shared/src/content/item-info";
import { createItemCard } from "./item-card";
import { priceSign } from "./price-sign";



/** Cartel colgado de una sección: fondo de color, borde blanco y nombre; se lee derecho de los dos lados. */
function sectionSign(text:string,color:string,width:number,height:number) {
  const front=signFace(text,color,width,height), back=signFace(text,color,width,height);
  back.rotation.y=Math.PI;
  const group=new T.Group();group.add(front,back);return group;
}
function signFace(text:string,color:string,width:number,height:number) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=Math.round(512*height/width);
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle=color;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#ffffff";ctx.lineWidth=10;ctx.strokeRect(5,5,canvas.width-10,canvas.height-10);
  ctx.fillStyle="#ffffff";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="800 "+Math.round(canvas.height*.52)+"px system-ui";ctx.fillText(text,256,canvas.height/2+2,470);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}));
}

/** Pizarrón de la vereda con cada sección: flecha, dónde queda, para qué es y el rango de precios. */
function directoryBoard(width:number,height:number) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=Math.round(512*height/width);
  const ctx=canvas.getContext("2d")!,rows=SHOP_SECTIONS.length,top=78,row=(canvas.height-top-14)/rows;
  ctx.fillStyle="#183f37";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#f2bc69";ctx.lineWidth=12;ctx.strokeRect(6,6,canvas.width-12,canvas.height-12);
  ctx.fillStyle="#ffd15a";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 46px Georgia";
  ctx.fillText("¿Qué buscás?",256,46);
  SHOP_SECTIONS.forEach((section,i)=>{
    const y=top+i*row;
    ctx.fillStyle="#24554a";ctx.fillRect(24,y+4,464,row-8);
    ctx.fillStyle=section.color;ctx.fillRect(24,y+4,14,row-8);
    ctx.textAlign="center";ctx.fillStyle="#fff3ce";ctx.font="bold 30px system-ui";ctx.fillText(section.arrow,66,y+row/2);
    ctx.textAlign="left";ctx.font="bold 25px system-ui";ctx.fillText(section.name,92,y+row*.36,280);
    ctx.fillStyle="#c9d8bd";ctx.font="17px system-ui";ctx.fillText(section.where,92,y+row*.72,280);
    const prices=(section.items??[]).map(item=>skuPrice(item.id));
    ctx.textAlign="right";ctx.fillStyle="#ffd15a";ctx.font="bold 24px system-ui";
    ctx.fillText(prices.length?"$"+Math.min(...prices)+"–"+Math.max(...prices):"$"+stake,476,y+row/2,110);
  });
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}));
}

export function createStore(scene:T.Scene,layout=defaultLayout,calm:()=>boolean=()=>false) {
  const goods=new Map<string,{item:T.Mesh;sign:ReturnType<typeof priceSign>;lift:number}>();
  const card=createItemCard();
  const carriedAt=new Map<string,number>();
  const interior=new T.Scene();
  const fixtures=new T.Scene(), templates=new Map<string,T.Mesh>();
  const table=(sku:string)=>{
    let mesh=templates.get(sku);if(!mesh){mesh=makeProduct(sku);templates.set(sku,mesh);}
    return mesh.clone();
  };
  function box(w:number,h:number,d:number,c:number,x:number,y:number,z:number) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
    mesh.position.set(x,y,z);fixtures.add(mesh);return mesh;
  }
  const roof=new T.Mesh(new T.BoxGeometry(11.5,.28,11),new T.MeshStandardMaterial({color:0x965a3d,transparent:true}));
  roof.position.set(0,3.97,-2.75);interior.add(roof);
  let checkout={x:0,z:0};
  // Hacia dónde mira cada góndola: el cartel de precio queda del lado del pasillo.
  const normal={"+x":[1,0],"-x":[-1,0],"+z":[0,1],"-z":[0,-1]} as const;
  for (const station of stations) {
    const {x,z}=station;
    if(station.kind==="shelf"){
      const [nx,nz]=normal[station.facing??"+z"],across=nx!==0;
      const color=new T.Color(SHOP_SECTIONS.find(s=>s.id===station.section)?.color??"#ab7751").getHex();
      box(across?.48:.6,.1,across?.6:.48,0xab7751,x,.67,z);
      box(.10,.54,.10,0x646f5f,x,.38,z);
      // Canto del color de la sección, del lado del pasillo.
      box(across?.04:.6,.1,across?.6:.04,color,x+nx*.25,.67,z+nz*.25);
      const item=table(station.sku);item.position.set(x,.72,z);item.scale.setScalar(.8);item.rotation.y=Math.atan2(nx,nz);
      interior.add(item);
      const info=itemInfo(station.sku)!;
      // Carteles de 0,82 m: con productos a 1,1–1,4 m entre sí ya no se tocan.
      const sign=priceSign(.82,.38);sign.draw(info.name,"$"+info.price);
      sign.mesh.position.set(x+nx*.29,.55,z+nz*.29);sign.mesh.rotation.y=Math.atan2(nx,nz);interior.add(sign.mesh);
      goods.set(station.sku,{item,sign,lift:0});
    } else if(station.kind==="cash") {
      checkout={x,z};
      box(.98,.79,.59,0xbf7956,x,.55,z);box(1.08,.12,.68,0xe6c19a,x,1,z);
      box(.42,.18,.29,0x647870,x,1.14,z);box(.31,.24,.1,0x417161,x,1.27,z-.09);
      // Cartel en el frente del mostrador: colgado arriba tapaba los carteles del fondo vistos desde la puerta.
      const label=sectionSign("Caja de Tito","#255247",.9,.24);label.position.set(x,.68,z+.31);interior.add(label);
    } else {
      box(.58,.67,.5,0x744c4b,x,.47,z);box(.63,.12,.55,0xe8b351,x,.87,z);
      const bet=BETS.find(b=>b.id===station.sku)!;
      const label=priceSign(.5,.22);
      label.draw(bet.id==="neighbor"?"Tu casa primera":bet.name,
        "$"+stake+(bet.id==="neighbor"?"":" · "+String(100*bet.chance).replace(".",",")+" %"));
      // En el frente de la mesa, hacia el pasillo: el juego de arriba queda a la vista.
      label.mesh.position.set(x-.31,.56,z);label.mesh.rotation.y=-Math.PI/2;interior.add(label.mesh);
    }
  }
  // Muebles de cada sección: respaldos contra las paredes, la isla baja del medio y franjas en el piso.
  box(.12,1.7,7.8,0x8d6141,-5.3,.85,-2.4);
  box(8.6,1.7,.12,0x8d6141,0,.85,-7.9);
  box(.12,1.7,3.0,0x8d6141,5.3,.85,.6);
  box(6.2,.6,1.1,0x9b6a47,0,.3,-3.4);
  // Franjas opacas (color de la sección mezclado con el piso): así se juntan con el resto de los muebles.
  const floor=new T.Color(0xd4c5a7);
  const stripe=(id:string,x:number,z:number,w:number,d:number)=>
    box(w,.01,d,floor.clone().lerp(new T.Color(SHOP_SECTIONS.find(s=>s.id===id)!.color),.42).getHex(),x,.145,z);
  stripe("casa",-4.25,-2.4,.7,7.8);stripe("bromas",0,-7.03,8.6,.45);stripe("obra",0,-4.1,6.2,.35);
  stripe("mugre",0,-2.68,6.2,.35);stripe("herr",4.3,.6,.6,3.0);stripe("timba",4.3,-5.2,.7,3.6);
  // Carteles colgados a la vista desde la puerta, con el color de cada sección (los dos lados se leen).
  for(const [id,x,y,z,w] of [["bromas",0,3.55,-7.5,3.2],["obra",-1.6,2.35,-3.9,2.2],["mugre",1.9,2.45,-2.9,1.9],
    ["casa",-4.1,2.7,-2.4,1.8],["timba",4.6,3.5,-5.2,1.5],["herr",3.9,2.2,.6,1.4]] as const){
    const section=SHOP_SECTIONS.find(s=>s.id===id)!;
    const hanging=sectionSign(section.name,section.color,w,.4);hanging.position.set(x,y,z);interior.add(hanging);
    for(const side of [-1,1])box(.02,3.83-y-.2,.02,0x333333,x+side*w*.3,(3.83+y+.2)/2,z);
  }
  // Pizarrón «¿Qué buscás?» en la vereda, al lado de la puerta.
  const board=directoryBoard(1.7,1.4);board.position.set(3.35,1.2,3.05);board.rotation.x=-.08;interior.add(board);
  for(const side of [-1,1])box(.07,1.9,.07,0x5a4632,3.35+side*.8,.95,3.0);
  batchNeighborhood(fixtures);
  interior.add(...[...fixtures.children]);
  const tito=createAvatar("Don Tito",1);
  const clerk:ActorState={id:"tito",name:"Don Tito",team:1,position:{x:checkout.x,y:.05,z:checkout.z-.8},
    velocity:{x:0,y:0,z:0},yaw:Math.PI,face:{gazeX:0,gazeY:0,mouth:0,emotion:0},downUntil:0,acknowledged:0};
  tito.root.position.copy(clerk.position);tito.root.rotation.y=clerk.yaw;interior.add(tito.root);
  const apron=box(.46,.53,.07,0xf3e2b9,0,.80,-.18);tito.root.add(apron);
  const drawBets=createBetGames(interior,scene,()=>layout().roulettes,table,calm);
  scene.add(interior);
  const installed=new Map<string,T.Mesh>();
  const drawEffects=createTroubleEffects(scene,table,layout), carried=new Map<string,T.Mesh>();
  const halo=new T.Mesh(new T.TorusGeometry(.37,.035,6,20),new T.MeshBasicMaterial({color:0xffdf84}));
  halo.rotation.x=Math.PI/2;halo.visible=false;interior.add(halo);
  let lastNotice="";
  const notices=document.getElementById("shop-notice")!;
  function frame(snapshot:Snapshot,local:ActorState,now:number,dt:number) {
    placeLayer(interior,layout().shop);
    const pos=layout().localShop(local.position);
    const inside=Math.abs(pos.x)<5.55 && pos.z<2.6 && pos.z> -8.1;
    // Lejos del súper no se dibuja el interior (productos, carteles, muebles): eran ~75 llamadas de dibujo
    // que no se veían a través de las paredes. Cerca de la puerta sí, porque se ve adentro.
    const near=inside || Math.hypot(pos.x,pos.z-2.5)<16;
    if(near!==shown){shown=near;for(const detail of details)detail.visible=near;}
    const mat=roof.material;
    mat.opacity=T.MathUtils.lerp(mat.opacity,inside?.10:1,1-Math.exp(-dt*8));
    mat.depthWrite=!inside;
    clerk.face.gazeX=T.MathUtils.clamp((pos.x-checkout.x)*.25,-1,1);
    clerk.face.mouth=inside?.12+.1*Math.sin(now*.006):.04;
    tito.update(clerk,snapshot.tick,now/1000);
    const station=layout().station(local.position,local.yaw);
    halo.visible=Boolean(station)&&inside;
    if(station)halo.position.set(station.x,.77,station.z);
    const shop=snapshot.shop;
    const houses=snapshot.match?.houses;
    const ease=1-Math.exp(-dt*14);
    let phase=0;
    for(const [sku,good] of goods){
      const focused=inside&&station?.sku===sku;
      const info=itemInfo(sku)!;
      const price=houses?shopPrice(sku,local.team,houses):info.price;
      good.sign.draw(info.name,"$"+price,focused);
      // En espera flota suave; el apuntado sube y crece.
      good.lift=calm()?Number(focused):T.MathUtils.lerp(good.lift,Number(focused),ease);
      phase+=1.7;
      const idle=calm()?0:.025+.025*Math.sin(now*.0026+phase);
      good.item.position.y=.72+idle+.15*good.lift;
      good.item.rotation.y=calm()?0:.12*Math.sin(now*.0013+phase);
      good.item.scale.setScalar(.8*(1+.22*good.lift));
    }
    const price=station&&station.kind!=="cash"&&houses&&station.kind==="shelf"?shopPrice(station.sku,local.team,houses):undefined;
    card(inside&&station&&station.kind!=="cash"&&snapshot.phase!=="appraisal"?station.sku:undefined,price,
      !shop||!snapshot.match?"":station?.kind==="bet"?"apostar $"+stake:"agarrar y pagar en la caja");
    drawEffects(shop?.troubles??[],snapshot.tick,now);
    drawBets(shop?.betResult,now);
    const defended=new Set<string>();
    shop?.defenses.forEach((defenses,team)=>defenses.forEach((id,slot)=>{
      const key=team+":"+id;defended.add(key);
      if(!installed.has(key)){
        const item=table(id), plot=layout().plot(team);
        item.scale.setScalar(1.75);item.position.copy(layout().piecePoint(plot,{x:-3.45+slot*1.03,y:.05,z:3.1}));
        installed.set(key,item);scene.add(item);
      }
    }));
    for(const [key,item] of installed)if(!defended.has(key)){item.removeFromParent();installed.delete(key);}
    const people=new Set<string>();
    for(const [id,cargo] of Object.entries(shop?.cargo??{})){
      const actor=id===local.id?local:snapshot.actors.find(a=>a.id===id);if(!actor)continue;
      people.add(id);
      let item=carried.get(id);
      if(!item||item.name!==cargo.sku){
        item?.removeFromParent();item=table(cargo.sku);item.name=cargo.sku;carried.set(id,item);scene.add(item);
        carriedAt.set(id,now);
      }
      item.position.set(actor.position.x-.78*Math.sin(actor.yaw)+.28*Math.cos(actor.yaw),actor.position.y+.91,
        actor.position.z-.78*Math.cos(actor.yaw)-.28*Math.sin(actor.yaw));
      item.scale.setScalar(.85);item.rotation.y=actor.yaw;
      const grab=calm()?1:Math.min(1,(now-(carriedAt.get(id)??now))/220);
      if(grab<1){item.scale.multiplyScalar(.45+.55*grab);item.position.y+=.3*Math.sin(Math.PI*grab)-.4*(1-grab);}
      else if(!calm()){
        const stride=Math.min(1,Math.hypot(actor.velocity.x,actor.velocity.z)/5);
        item.position.y+=.07*stride*Math.abs(Math.sin(now*.0084));item.rotation.z=.07*stride*Math.sin(now*.0084);
      }
    }
    for(const [id,item] of carried)if(!people.has(id)){item.removeFromParent();carried.delete(id);carriedAt.delete(id);}
    const incidents=(shop?.troubles??[]).filter(t=>t.target===local.team).sort((a,b)=>b.warnedAt-a.warnedAt);
    const elapsed=snapshot.match?.elapsed??0;
    const current=incidents.map(incident=>{
      const rule=SABOTAGES.find(s=>s.id===incident.id)!;
      const witness=incident.witnessName && incident.sourceName
        ?" "+incident.witnessName+" vio a "+incident.sourceName+".":"";
      const fuse=incident.id==="bang" && elapsed<incident.activeAt;
      return {text:(fuse?"¡MECHA! "+Math.ceil(incident.activeAt-elapsed)+" s · ":"")+rule.warning+" "+rule.counter+"."+witness,fuse};
    });
    const pinned=current.filter(n=>n.fuse), rest=current.filter(n=>!n.fuse);
    const recent=(shop?.notices??[]).slice(-3).reverse().map(text=>({text,fuse:false}));
    const feed=[...pinned,...rest,...recent];
    const key=JSON.stringify(feed);
    if(key!==lastNotice){
      const rows=feed.map(entry=>{
        const line=document.createElement("div");line.textContent=entry.text;
        if(entry.fuse)line.className="danger-fuse";
        return line;
      });
      notices.replaceChildren(...rows);lastNotice=key;
    }
    notices.hidden=!feed.length || snapshot.phase==="appraisal";
    if(!shop || !snapshot.match || snapshot.phase==="appraisal") return "";
    const inventory=shop.cargo[local.id];
    if(station){
      if(station.kind==="cash")return inventory&&!inventory.paid?"Clic para pagar en la caja":inventory?"Caja de Don Tito · Ya está pago":"Caja de Don Tito · Agarrá algo en la góndola";
      if(station.kind==="bet"){
        const bet=BETS.find(item=>item.id===station.sku)!;
        if(!shop.gambling)return "Timba cerrada";
        if(snapshot.phase!=="night")return bet.id==="sausage"?"Ruleta del barrio · Abre a la noche · $"+stake+" la tirada":"Pasillo Dudosos · La timba abre a la noche";
        if(bet.id==="neighbor") {
          const own=snapshot.match.houses.find(h=>h.team===local.team)!;
          const lead=Math.max(...snapshot.match.houses.filter(h=>h.team!==local.team).map(h=>h.built));
          return "Clic: $"+stake+" a tu casa · Paga $"+bet.prize+" si termina primera · Tu obra "+own.built+" / rival "+lead;
        }
        if(bet.id==="sausage")return station.label+" · "+(shop.freeSpins?.includes(local.id)?"¡Tirada gratis del gato!":"$"+stake+" la tirada")
          +" · Plata, productos, adornos, accesorios… o el taser · Tope "+maxBetsPerRound;
        return shop.gambling?station.label+" · Apostá $"+stake+" · "+100*bet.chance+"% de cobrar $"+bet.prize+" · Tope "+maxBetsPerRound:"Timba cerrada";
      }
      if(inventory)return "Llevás "+(stations.find(s=>s.sku===inventory.sku)?.label??inventory.sku)+(inventory.paid?" · Paquete pago":" · Pasá por caja");
      return "Clic para agarrar "+station.label+" · $"+shopPrice(station.sku,local.team,snapshot.match.houses);
    }
    const issue=shop.troubles.filter(t=>t.target===local.team).map(t=>{
      const p=t.id==="goose" && t.position?t.position:layout().trouble(t.id,t.target);return {t,d:Math.hypot(p.x-local.position.x,p.z-local.position.z)};
    }).filter(item=>item.d<1.75).sort((a,b)=>a.d-b.d)[0]?.t;
    if(issue){
      const rule=SABOTAGES.find(s=>s.id===issue.id);
      if(issue.id==="letter" && issue.repair===0){
        const p=layout().plot(issue.target);
        const box=layout().localPoint(p,layout().trouble(issue.id,issue.target));
        return layout().localPoint(p,local.position).z>=box.z-.6?"Clic para abrir el buzón · Hace tic-tac":"Clic para trabar el resorte por atrás";
      }
      if(rule)return issue.repair>0?"Reparando · "+Math.round(100*issue.repair)+"%":"Clic para reparar · "+rule.counter;
    }
    if(inventory){
      const label=stations.find(s=>s.sku===inventory.sku)?.label??inventory.sku;
      const rival=SABOTAGES.some(s=>s.id===inventory.sku);
      const atHouse=snapshot.match.houses.find(h=>{const p=layout().site(h.team);return Math.hypot(local.position.x-p.x,local.position.z-p.z)<3.4;});
      if(inventory.paid && atHouse && (rival?atHouse.team!==local.team:atHouse.team===local.team))return "Clic para usar "+label+" en esta parcela";
      return inventory.paid?"Llevás "+label+(rival?" · Buscá el frente de una casa rival":" · Volvé al frente de tu casa"):"Llevás "+label+" · Pasá por la caja";
    }
    return "";
  }
  // Todo lo de adentro menos el techo (es parte del edificio) y el halo (se prende y apaga solo).
  const details=interior.children.filter(child=>child!==roof && child!==halo);
  let shown=true;
  return frame;
}









