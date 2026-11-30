import * as T from "three";
import {batchNeighborhood} from "../batch-neighborhood";
import {makeProduct} from "../products";
export function model(build:(p:ReturnType<typeof pieces>)=>void){
  const scene=new T.Scene();build(pieces(scene));batchNeighborhood(scene);return scene.children[0];
}
function pieces(scene:T.Scene){
  function piece(g:T.BufferGeometry,c:number,x:number,y:number,z:number){
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,flatShading:true}));m.position.set(x,y,z);scene.add(m);return m;
  }
  return {
    box:(w:number,h:number,d:number,c:number,x:number,y:number,z:number)=>piece(new T.BoxGeometry(w,h,d),c,x,y,z),
    ball:(w:number,h:number,d:number,c:number,x:number,y:number,z:number)=>{const m=piece(new T.IcosahedronGeometry(1,1),c,x,y,z);m.scale.set(w,h,d);return m;},
    tube:(r:number,h:number,c:number,x:number,y:number,z:number)=>piece(new T.CylinderGeometry(r,r,h,10),c,x,y,z),
    cone:(r:number,h:number,c:number,x:number,y:number,z:number)=>piece(new T.ConeGeometry(r,h,10),c,x,y,z)
  };
}
export function truck(patrol:boolean){
  return model(({box,tube,ball})=>{
    const c=patrol?0xe9e1c9:0xd58248;const ink=0x374743;
    box(1.7,.57,3.25,c,0,.69,0);box(1.45,.81,1.25,0x87aaa9,0,1.28,-.55);
    box(1.67,.14,1.46,c,0,1.71,-.55);box(1.64,.20,.08,ink,0,.54,-1.67);
    ball(.18,.2,.18,0xce8b68,-.34,1.36,-.86);box(.41,.09,.06,0x384540,-.34,1.46,-1);
    for(const s of [-1,1]){
      box(.32,.18,.06,0xffdfa1,s*.59,.84,-1.66);
      for(const z of [-1.04,1.05])tube(.37,.26,ink,s*.84,.42,z).rotation.z=Math.PI/2;
      if(patrol){box(.03,.25,2.9,0x5a8394,s*.861,.78,0);ball(.15,.18,.21,s===1?0x678fda:0xe36c57,s*.26,1.87,-.51);}
    }
    if(!patrol)for(let j=0;j<5;j++)box(.66,.42,.50,j%2?0xae734e:0xb1a181,(j%2-.5)*.69,1.14+Math.floor(j/4)*.42,.46+Math.floor(j%4/2)*.53);
  });
}
export function dog(){return model(({ball,tube})=>{
  const fur=0xad7447;ball(.26,.36,.63,fur,0,.56,0);ball(.31,.31,.33,fur,0,.85,-.4);
  ball(.21,.15,.23,0xe0ae79,0,.77,-.65);ball(.10,.08,.08,0x433d35,0,.82,-.82);
  for(const s of [-1,1]){ball(.10,.23,.18,0x77503c,s*.24,.81,-.38);ball(.038,.047,.04,0x332e2b,s*.13,.93,-.67);
    for(const z of [-.36,.36])tube(.07,.36,fur,s*.17,.22,z);}
  const tail=ball(.075,.09,.29,fur,0,.67,.67);tail.rotation.x=-.65;
});}
export function clueModel(id:string){
  if(id.startsWith("gnomes")){const g=makeProduct("gnome");g.scale.setScalar(1.5);return g;}
  return model(({box,tube,ball,cone})=>{
    const ink=0x384d52, yellow=0xe8ae55;
    if(id==="phone-0"){
      tube(.18,1.4,ink,0,.75,0);box(.78,.90,.46,0x388879,0,1.48,0);
      box(.84,.12,.60,yellow,0,1.98,0);box(.36,.25,.04,0xd0dbc3,.12,1.64,.25);
      const handset=box(.13,.37,.09,ink,-.2,1.55,.31);handset.rotation.z=.13;
      for(const dy of [-.18,.18])ball(.1,.08,.10,ink,-.2,1.55+dy,.33);
      for(let j=0;j<9;j++)box(.06,.04,.04,0xcfbd91,.05+j%3*.083,1.48-Math.floor(j/3)*.058,.26);
    }else if(id.startsWith("tunnel")){
      tube(.68,.16,ink,0,.14,0);for(let j=-2;j<3;j++)box(.09,.04,1.03,0x9faba3,j*.20,.24,0);
    }else if(id==="ernesto-1"){
      box(.95,.52,.62,0x926643,0,.30,0);box(1.02,.12,.68,0xb88e55,0,.61,0);box(.13,.19,.05,yellow,0,.48,.34);
    }else if(id==="tito-light-1"){
      tube(.08,1.5,ink,0,.8,0);ball(.20,.23,.20,0xffcb6d,0,1.48,0);cone(.36,.30,0x4b786d,0,1.74,0);
    }else{
      tube(.06,.87,0x977251,0,.46,0);box(.62,.45,.07,0xf5db9e,0,1,0);
      for(let j=0;j<3;j++)box(.37-j*.06,.024,.02,ink,0,1.09-j*.078,.045);
    }
  });
}
