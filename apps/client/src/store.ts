import {defaultLayout,placeLayer} from "./mapped-layer";
﻿import * as T from "three";
import { createAvatar } from "./avatar";
import { batchNeighborhood } from "./batch-neighborhood";
import { createBetGames } from "./bet-games";
import { createTroubleEffects } from "./trouble-effects";
import { makeProduct } from "./products";
import type { ActorState, Snapshot } from "../../../packages/shared/src/protocol";
import { BETS, maxBetsPerRound, stake, shopPrice, stations } from "../../../packages/shared/src/content/shop";
import { SABOTAGES } from "../../../packages/shared/src/content/sabotages";
import { itemInfo } from "../../../packages/shared/src/content/item-info";
import { createItemCard } from "./item-card";
import { priceSign } from "./price-sign";


function sign(text:string, width:number, height:number) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#255247";ctx.fillRect(0,0,512,96);
  ctx.fillStyle="#fff1c4";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 62px system-ui";
  ctx.fillText(text,256,47,480);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Sprite(new T.SpriteMaterial({map:texture}));
  mesh.scale.set(width,height,1);return mesh;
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
  const roof=new T.Mesh(new T.BoxGeometry(11.5,.28,8),new T.MeshStandardMaterial({color:0x965a3d,transparent:true}));
  roof.position.set(0,3.97,-1.25);interior.add(roof);
  const post=new T.Mesh(new T.CylinderGeometry(.16,.23,1.1,12),new T.MeshStandardMaterial({color:0xf1b348}));
  post.position.set(0,.69,1.5);fixtures.add(post);
  box(.45,.15,.45,0x364e44,0,1.15,1.5);
  let checkout={x:0,z:0};
  for (const station of stations) {
    const {x,z}=station;
    if(station.kind==="shelf"){
      box(.60,.1,.48,0xab7751,x,.67,z);
      box(.10,.54,.10,0x646f5f,x,.38,z);
      const item=table(station.sku);item.position.set(x,.72,z);item.scale.setScalar(.8);
      interior.add(item);
      const info=itemInfo(station.sku)!;
      const sign=priceSign(.96,.42);sign.draw(info.name,"$"+info.price);
      sign.mesh.position.set(x,.55,z+.29);interior.add(sign.mesh);
      goods.set(station.sku,{item,sign,lift:0});
    } else if(station.kind==="cash") {
      checkout={x,z};
      box(.98,.79,.59,0xbf7956,x,.55,z);box(1.08,.12,.68,0xe6c19a,x,1,z);
      box(.42,.18,.29,0x647870,x,1.14,z);box(.31,.24,.1,0x417161,x,1.27,z-.09);
      const label=sign("Caja de Tito",1.5,.29);label.position.set(x,2.47,z);interior.add(label);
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
  for(const [name,x,y,z] of [["Convivencia vecinal",-2.2,2.4,-4.1],["Hogar y obra",-.8,2.34,-.3],["Dudosos",4.8,2.55,-2.1]] as const){
    const label=sign(name,2.1,.39);label.position.set(x,y,z);interior.add(label);
  }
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
    const inside=Math.abs(pos.x)<5.55 && pos.z<2.6 && pos.z> -5.1;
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
  return frame;
}









