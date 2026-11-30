import * as T from "three";
import type {MapPiece} from "../../../../packages/shared/src/workshop";
export function transformFixture(objects:T.Object3D[],piece:MapPiece,x=0,z=0){
  const matrix=new T.Matrix4().makeTranslation(piece.x,0,piece.z)
    .multiply(new T.Matrix4().makeRotationY(piece.rotation*Math.PI/2))
    .multiply(new T.Matrix4().makeScale(piece.scale,piece.scale,piece.scale))
    .multiply(new T.Matrix4().makeTranslation(-x,0,-z));
  for(const object of objects)object.applyMatrix4(matrix);
}
export function catalogueScenery(scene:T.Scene,p:MapPiece){
  if(["plot","shop","depot","spawn"].includes(p.kind))return;
  const start=scene.children.length;
  function add(g:T.BufferGeometry,color:number,x:number,y:number,z:number){
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,flatShading:true}));mesh.position.set(x,y,z);scene.add(mesh);return mesh;
  }
  const block=(w:number,h:number,d:number,c:number,x:number,y:number,z:number)=>add(new T.BoxGeometry(w,h,d),c,x,y,z);
  const tube=(r:number,h:number,c:number,x:number,y:number,z:number)=>add(new T.CylinderGeometry(r,r,h,10),c,x,y,z);
  const ball=(r:number,c:number,x:number,y:number,z:number)=>add(new T.IcosahedronGeometry(r,1),c,x,y,z);
  switch(p.kind){
    case "wall":
      block(4,1.74,.5,0xbd8b6c,0,.87,0);block(4.1,.12,.6,0xe0ad84,0,1.78,0);
      for(let j=0;j<3;j++)block(3.9,.035,.51,0xd1ab86,0,.36+j*.47,0);break;
    case "bench":
      for(const x of [-.8,.8])block(.16,.5,.64,0x68766a,x,.25,0);
      block(2,.13,.67,0xbb8552,0,.54,0);block(2,.32,.1,0xc89555,0,.82,-.28);break;
    case "tree":
      tube(.4,2.9,0x8c6849,0,1.45,0);ball(1.24,0x6e955c,.45,2.95,0);ball(1.35,0x668b5b,-.55,3.15,-.12);break;
    case "kiosk":
      block(3,2.3,3,0xcead74,0,1.15,0);block(2.35,.95,.09,0x4e8076,0,1.5,1.52);
      for(let j=0;j<7;j++)block(.47,.18,3.35,j%2?0xc85c48:0xf1dca2,-1.41+j*.47,2.50,0);
      block(2.5,.12,.42,0xa5794d,0,1.04,1.58);break;
    case "lamp":tube(.14,3.2,0x53665f,0,1.6,0);ball(.32,0xffdda0,0,3.35,0);tube(.34,.1,0x486258,0,3.59,0);break;
    case "secret":block(.73,.41,.46,0xb68d58,0,.23,0);block(.80,.10,.51,0x946d47,0,.47,0);block(.13,.16,.04,0xf2ca6a,0,.32,.25);break;
    case "resident":
      for(const x of [-.15,.15])tube(.105,.52,0x546961,x,.28,0);
      tube(.28,.74,0x678d87,0,.86,0);ball(.34,0xd5a776,0,1.46,0);tube(.35,.14,0x9a784e,0,1.65,0);
      for(const x of [-.13,.13]){ball(.08,0xf0e1b6,x,1.48,.26);ball(.036,0x453c37,x,1.48,.32);}break;
  }
  transformFixture(scene.children.slice(start),p);
}
