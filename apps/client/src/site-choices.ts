import { furnitureSpot, hasBackrest, roomSpot } from "../../../packages/shared/src/content/house-extras";
import {defaultLayout,placeLayer} from "./mapped-layer";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { HouseState } from "../../../packages/shared/src/protocol";
import type { MatchHouse } from "../../../packages/shared/src/match";
import { siteOptions } from "../../../packages/shared/src/content/sites";
import { plotPosition } from "./plots";

function makeSign() {
  const canvas=document.createElement("canvas");
  canvas.width=512;canvas.height=100;
  const ctx=canvas.getContext("2d")!;
  const texture=new T.CanvasTexture(canvas); texture.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false}));
  sign.scale.set(1.5,.29,1);
  let last="";
  return {sign, write(label:string) {
    sign.visible=Boolean(label);
    if(label===last) return;
    last=label;
    ctx.clearRect(0,0,512,100);
    ctx.fillStyle="#f9e9bc";ctx.beginPath();ctx.roundRect(3,6,506,88,16);ctx.fill();
    ctx.fillStyle="#294a3e";ctx.font="bold 42px system-ui";ctx.textAlign="center";
    ctx.fillText(label,256,65,480);texture.needsUpdate=true;
  }};
}

export function createSiteChoices(scene:T.Scene,layout=defaultLayout) {
  const plots=Array.from({length:4},(_,team)=>{
    const root=new T.Group(), pos=plotPosition(team);
    root.position.set(pos.x,.05,pos.z);scene.add(root);
    const signs=Array.from({length:3},(_,i)=>{
      const label=makeSign();
      label.sign.position.set((i-1)*2,.45,5.7);root.add(label.sign);
      return label;
    });
    const extra=new T.Group();root.add(extra);
    return {root,signs,extra,key:""};
  });
  const geo=new RoundedBoxGeometry(1,1,1,1,.1);
  const palette=[0xcc8053,0x76b7a7,0xe2c06f,0xcf8073].map(color=>new T.Color(color));
  const material=new T.MeshStandardMaterial();
  const transform=new T.Object3D();
  type Instance={matrix:T.Matrix4;color:T.Color};
  function piece(parts:Instance[],x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.updateMatrix();
    parts.push({matrix:transform.matrix.clone(),color:palette[color]});
  }
  return (houses:HouseState[],localTeam:number,choosing=false)=>{
    for(const [team,plot] of plots.entries()) {
      placeLayer(plot.root,layout().plot(team),.05);
      const h=houses.find(house=>house.team===team) as MatchHouse|undefined;
      // Solo mientras llevás un paquete: es cuando elegís según dónde te parás.
      const options=h && choosing && team===localTeam ? siteOptions(h) : [];
      plot.signs.forEach((s,i)=>s.write(options[i]?.label??""));
      const key=h?[h.style,h.rooms,h.expansions,h.furniture.map(f=>f.id)].join("|"):"";
      if(key===plot.key) continue;
      plot.key=key;
      for(const child of plot.extra.children)if(child instanceof T.InstancedMesh)child.dispose();
      plot.extra.clear();
      if(!h) continue;
      const parts:Instance[]=[];
      for(const [i,room] of h.rooms.entries()) {
        const {x,z}=roomSpot(i);
        piece(parts,x,.48,z,2.2,.9,1.8,(i+h.style)%4);
        if(room==="jardín") piece(parts,x,1.18,z,.75,.8,.75,1);
        else piece(parts,x,1.05,z,2.35,.22,1.95,2);
      }
      for(const [i,f] of h.furniture.entries()) {
        const {x,z}=furnitureSpot(i);
        piece(parts,x,.35,z,.82,.55,.72,f.style%4);
        if(hasBackrest(f.id)) piece(parts,x,.75,z-.29,.82,.53,.18,3);
      }
      for(const addition of h.expansions) {
        if(addition==="segundo piso") piece(parts,0,4.7,0,5,2.1,4,1);
        if(addition==="pileta") piece(parts,5,.21,0,2.3,.32,4,1);
        if(addition==="quincho grande") piece(parts,-5,2.45,-2,3.2,.27,3.1,0);
        if(addition==="terraza") piece(parts,0,4.1,2.25,5,.25,1.6,2);
      }
      if(parts.length){
        const mesh=new T.InstancedMesh(geo,material,parts.length);
        parts.forEach(({matrix,color},index)=>{mesh.setMatrixAt(index,matrix);mesh.setColorAt(index,color);});
        plot.extra.add(mesh);
      }
    }
  };
}
