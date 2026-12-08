import {plotCenter} from "../../../packages/shared/src/content/plots";
import {defaultLayout,placeLayer} from "./mapped-layer";
import {batchNeighborhood} from "./batch-neighborhood";
import {detailHouse} from "./house-details";
﻿import * as T from "three";
import type { HouseState } from "../../../packages/shared/src/protocol";

export const houseNames = ["◆ Los Ladrillos", "● Los Baldes", "▲ Las Tejas", "★ Los Planos"];
export const houseColors = [0xde765a, 0x709dad, 0xdda84e, 0x9d83a2];

export function plotPosition(team:number) {
  return plotCenter(team);
}

const dropSeconds=.55;

export function createPlots(scene:T.Scene,layout=defaultLayout,calm:()=>boolean=()=>false) {
  const plots = houseColors.map((color,team) => {
    const root=new T.Group();
    const {x,z}=plotPosition(team);
    root.position.set(x,.05,z); scene.add(root);
    const parts: T.Mesh[]=[];
    const ghost=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(8,2.8,5)),
      new T.LineBasicMaterial({color:0x406b72,transparent:true,opacity:.79}));
    ghost.position.y=1.45; root.add(ghost);
    const add=(geometry:T.BufferGeometry, tint:number, px:number,py:number,pz:number) => {
      const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({color:tint,flatShading:true}));
      mesh.position.set(px,py,pz);root.add(mesh);parts.push(mesh);return mesh;
    };
    for (let i=0;i<3;i++) add(new T.BoxGeometry(2.64,.08,5),0xbeb2a1,(i-1)*2.66,.04,0);
    add(new T.BoxGeometry(8,2.7,.18),color,0,1.48,-2.44);
    add(new T.BoxGeometry(.18,2.7,5),color,-3.95,1.48,0);
    add(new T.BoxGeometry(.18,2.7,5),color,3.95,1.48,0);
    const gable=new T.Shape([new T.Vector2(-4.35,0),new T.Vector2(0,2.1),new T.Vector2(4.35,0)]);
    for (let i=0;i<3;i++) add(new T.ExtrudeGeometry(gable,{depth:1.92,bevelEnabled:false}),0xac6245,0,2.86,-2.87+1.92*i);
    add(new T.CylinderGeometry(.12,.12,2.25,8),0x829b90,3.24,1.35,2.62);
    add(new T.SphereGeometry(.23,8,6),0xf9da78,.9,2.22,2.66);
    add(new T.BoxGeometry(1.48,2.14,.16),0x486f60,0,1.2,2.5);
    detailHouse(parts,color);
    for (const part of parts) part.visible=false;
    const bell=new T.Mesh(new T.ConeGeometry(.3,.5,8),new T.MeshStandardMaterial({color:0xdfaa44}));
    bell.position.set(0,1.35,4); root.add(bell);
    const marker=document.createElement("canvas");marker.width=512;marker.height=96;
    const ctx=marker.getContext("2d")!;
    ctx.fillStyle="#22473f";ctx.fillRect(0,0,512,96);ctx.fillStyle="#fff1c9";
    ctx.font="bold 51px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(houseNames[team],256,47,490);
    const texture=new T.CanvasTexture(marker);texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Sprite(new T.SpriteMaterial({map:texture}));
    sign.position.set(0,3.15,4);sign.scale.set(3.4,.64,1);root.add(sign);
    const facades=Array.from({length:3},()=>new T.Group());
    root.add(...facades);
    const trim=(style:number, tint:number, x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:tint}));
      mesh.position.set(x,y,z);facades[style].add(mesh);return mesh;
    };
    // Corrugated siding and a slanted lean-to roof.
    for(let i=0;i<8;i++) trim(0,i%2?0x7fafa9:0x63978f,-3.45+i*.35,1.35,2.48,.25,2.5,.12);
    trim(0,0x648681,-2.25,2.86,3,3.4,.17,1.55).rotation.x=.16;
    // Tall openings and a long veranda for the casa chorizo.
    for(const px of [-3.5,-1.5,1.5,3.5]) {
      trim(1,0xeee0b6,px,1.42,3.1,.17,2.84,.17);
      trim(1,0xeaab6c,px,2.67,2.55,.8,.3,.3);
    }
    trim(1,0xb36846,0,2.95,2.9,8.3,.24,1.3);
    // Timber gable, shutters and chimney for the seaside chalet.
    trim(2,0x9c5541,2.8,3.48,-.8,.76,2.8,.76);
    for(const side of [-1,1]) {
      trim(2,0x794e37,side*1.9,3.69,2.68,4.35,.19,.18).rotation.z=-side*.46;
      trim(2,0x619a9a,side*2.35,1.59,2.51,1.45,1.02,.16);
    }
    for(const facade of facades)batchNeighborhood(facade);
    const outlineMaterial=new T.MeshBasicMaterial({color:0xffea82,wireframe:true,transparent:true,opacity:.6});
    const socket=new T.Mesh(parts[0].geometry,outlineMaterial);socket.visible=false;root.add(socket);
    const dust=new T.Mesh(new T.TorusGeometry(1,.09,5,28),new T.MeshBasicMaterial({color:0xe9dcc0,transparent:true,depthWrite:false}));
    dust.rotation.x=Math.PI/2;dust.visible=false;root.add(dust);
    const rest=parts.map(part=>part.position.y);
    return {root,parts,ghost,sign,bell,facades,socket,dust,rest,shown:-1,drop:undefined as {index:number;at?:number}|undefined};
  });
  function settle(plot:typeof plots[number]) {
    if(plot.drop){const part=plot.parts[plot.drop.index];part.position.y=plot.rest[plot.drop.index];part.scale.set(1,1,1);}
    plot.drop=undefined;plot.dust.visible=false;
  }
  /** La pieza recién colocada cae, rebota y levanta polvo. */
  function frame(seconds:number) {
    for(const plot of plots) {
      const drop=plot.drop;if(!drop)continue;
      drop.at??=seconds;
      const t=(seconds-drop.at)/dropSeconds;
      if(t>=1||t<0||calm()){settle(plot);continue;}
      const part=plot.parts[drop.index],base=plot.rest[drop.index];
      const fall=Math.min(1,t/.5),bounce=t<.5?0:Math.sin((t-.5)*Math.PI*4)*(1-t)*.5;
      part.position.y=base+1.8*(1-fall*fall);
      part.scale.set(1+bounce*.12,1-bounce*.28,1+bounce*.12);
      plot.dust.visible=t>=.5;
      plot.dust.position.set(part.position.x,.35,part.position.z);
      plot.dust.scale.setScalar(.6+(t-.5)*4);
      plot.dust.material.opacity=Math.max(0,1.6*(1-t));
    }
  }
  const draw=(houses:HouseState[], target:number, team:number, holding=false, position?:{x:number;z:number}, instant=false) => {
    for (const [index,plot] of plots.entries()) {
      const own=houses.find(h=>h.team===index);
      const ratio=own?Math.min(1,own.built/target):0;
      const count=Math.min(plot.parts.length,Math.ceil(ratio*plot.parts.length));
      plot.parts.forEach((part,i)=>{part.visible=i<count;});
      if(!instant){
        // Solo se anima una colocación vista en vivo, no al entrar ni al volver de una repetición.
        if(plot.shown>=0 && count>plot.shown && count-plot.shown<=2 && !calm()){settle(plot);plot.drop={index:count-1};}
        else if(count<plot.shown)settle(plot);
        plot.shown=count;
      }
      plot.facades.forEach((facade,i)=>{facade.visible=Boolean(own && own.built>=6 && own.style===i);});
      placeLayer(plot.root,layout().plot(index),.05);
      const point=layout().site(index);
      plot.socket.visible=Boolean(holding && index===team && count<plot.parts.length && position &&
        Math.hypot(position.x-point.x,position.z-point.z)<5);
      if(plot.socket.visible) {
        const next=plot.parts[count];
        plot.socket.geometry=next.geometry;plot.socket.position.copy(next.position);
        plot.socket.rotation.copy(next.rotation);plot.socket.scale.setScalar(1.02);
      }
      plot.ghost.visible=count<plot.parts.length;
      plot.bell.visible=ratio>=1;
      plot.sign.material.color.set(index===team?0xffe197:0xffffff);
    }
  };
  return Object.assign(draw,{frame});
}


