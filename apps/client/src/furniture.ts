import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {batchNeighborhood} from "./batch-neighborhood";
import { neighborhoodItems,type NeighborhoodItem } from "../../../packages/shared/src/content/props";

export function furnishItem(mesh:T.Mesh,id:NeighborhoodItem) {
  const item=neighborhoodItems[id];
  const metal=0x849997,wood=0xb17a4e,black=0x45514e,cream=0xeee0c5;
  const bodyColor={megaphone:0xd6a247,walkie:black,beam:wood,fridge:0xb8d2bb,toilet:cream,sofa:0xd38d68,trolley:metal,
    wheelbarrow:0x5c9a87,bicycle:0xd9945b,mower:0x8da15d}[id];
  function box(w:number,h:number,d:number,x:number,y:number,z:number,c:number) {
    const piece=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,.04),new T.MeshStandardMaterial({color:c}));
    piece.position.set(x,y,z);mesh.add(piece);return piece;
  }
  mesh.geometry=new RoundedBoxGeometry(item.w,item.h*(item.heavy?1:.23),item.d,1,.045);
  mesh.material=new T.MeshStandardMaterial({color:bodyColor});
  if(id==="megaphone"){
    const horn=new T.Mesh(new T.ConeGeometry(.29,.43,12),new T.MeshStandardMaterial({color:cream}));
    horn.rotation.x=Math.PI/2;mesh.add(horn);box(.11,.2,.12,0,-.15,.12,black);
  }else if(id==="walkie"){
    box(.21,.36,.13,0,.12,0,black);box(.035,.24,.035,.08,.39,0,metal);box(.16,.09,.025,0,.16,-.08,0x87a481);
  }else if(id==="fridge"){
    box(.04,.36,.05,-.28,.14,.42,black);box(.79,.028,.025,0,.28,.411,black);
  }else if(id==="sofa"){
    box(1.7,.66,.19,0,.43,-.34,bodyColor);for(const side of [-1,1])box(.22,.44,.78,side*.78,.27,0,bodyColor);
  }else if(id==="toilet"){
    box(.62,.55,.24,0,.54,-.3,cream);box(.4,.05,.43,0,.4,.09,0x8eaaa1);
  }else if(!item.heavy){
    const wheel=(x:number,z:number,r:number)=>{
      const part=new T.Mesh(new T.CylinderGeometry(r,r,.10,10),new T.MeshStandardMaterial({color:black}));
      part.rotation.z=Math.PI/2;part.position.set(x,-item.h*.3,z);mesh.add(part);
    };
    if(id==="bicycle"){
      wheel(0,-.57,.29);wheel(0,.57,.29);box(.22,.11,.3,0,.28,.18,black);
    }else{
      for(const x of [-.31,.31])for(const z of [-.36,.36])wheel(x,z,id==="wheelbarrow"?.24:.17);
    }
    if(id==="trolley" || id==="wheelbarrow"){
      for(const side of [-1,1]) box(.06,.34,item.d,side*(item.w*.48),.22,0,metal);
      box(item.w,.34,.06,0,.22,-item.d*.46,metal);
    }
    for(const x of [-.23,.23])box(.055,.5,.06,x,.35,.42,metal);
    box(.7,.08,.09,0,.59,.42,black);
  }
  const parts=new T.Group();
  parts.add(new T.Mesh(mesh.geometry,mesh.material),...[...mesh.children]);
  batchNeighborhood(parts);
  const merged=parts.children[0] as T.Mesh;
  mesh.geometry=merged.geometry;mesh.material=merged.material;
}

