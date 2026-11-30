import * as T from "three";
import {yardRoute} from "../../../packages/shared/src/content/yard-route";

export function addYardRoute(scene:T.Scene) {
  function board(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    mesh.position.set(x,y,z);scene.add(mesh);
  }
  for(const piece of yardRoute) {
    const {kind,x,y,z,width,height,depth}=piece;
    if(kind==="pallet") {
      const rows=Math.round(height/.32);
      for(let i=0;i<rows;i++){
        for(const side of [-.34,0,.34]) board(x+side*width,(i+.55)*height/rows,z,.21,height/rows,depth,0x8a623c);
        for(let j=0;j<5;j++)board(x,(i+1)*height/rows-.04,z+(j-2)*depth/5,width,.08,depth*.18,0xc89862);
      }
    }else if(kind==="roof"){
      board(x,y,z,width,height,depth,0x60897f);
      for(let i=0;i<15;i++)board(x+(i-7)*.38,y+.12,z,.07,.06,depth,0x82a59a);
    }else{
      board(x,y,z,width,height,depth,kind==="wall"?0xb89d79:0xd19672);
      if(kind==="fence")for(let i=0;i<7;i++)board(x-2.7+i*.9,y*2+.04,z,.85,.09,.34,0xb57551);
    }
  }
  // A mate and thermos left by the roofer mark the top landing.
  board(30,2.59,3,.70,.11,.38,0xc7935b);
  for(const [x,r,h,c] of [[30.14,.09,.42,0x416958],[29.84,.09,.14,0x8d5a36]]) {
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r*.86,h,10),new T.MeshStandardMaterial({color:c}));
    mesh.position.set(x,2.65+h/2,3);scene.add(mesh);
  }
}
