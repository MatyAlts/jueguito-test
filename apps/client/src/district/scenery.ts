import {plotCenter} from "../../../../packages/shared/src/content/plots";
import type {NeighborhoodLayout} from "../../../../packages/shared/src/layout";
import {transformFixture} from "../workshop/scenery";
import * as T from "three";
import {abandonedHouse,poleSpots,standSpots} from "../../../../packages/shared/src/content/street";

export function addStreetDetails(scene:T.Scene,layout:NeighborhoodLayout){
  const palette={wood:0x936844,tile:0xb86950,cream:0xf7ddad,green:0x407b64,blue:0x638f9a,brick:0xcf805a,metal:0x76867c};
  const materials=new Map<number,T.MeshStandardMaterial>();
  function piece(geo:T.BufferGeometry,c:number,x:number,y:number,z:number){
    let mat=materials.get(c);if(!mat){mat=new T.MeshStandardMaterial({color:c,flatShading:true});materials.set(c,mat);}
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);scene.add(mesh);return mesh;
  }
  const box=(w:number,h:number,d:number,c:number,x:number,y:number,z:number)=>piece(new T.BoxGeometry(w,h,d),c,x,y,z);
  const cylinder=(r:number,h:number,c:number,x:number,y:number,z:number)=>piece(new T.CylinderGeometry(r,r,h,10),c,x,y,z);
  function poster(text:string,w:number,h:number,x:number,y:number,z:number,color:string){
    const c=document.createElement("canvas");c.width=768;c.height=158;
    const ctx=c.getContext("2d")!;ctx.fillStyle=color;ctx.fillRect(0,0,768,158);
    ctx.strokeStyle="#ffeecc";ctx.lineWidth=4;ctx.strokeRect(8,8,752,142);
    ctx.fillStyle="#fff0d2";ctx.font="bold 68px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,384,79,716);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);scene.add(m);return m;
  }
  // Shallow counters leave the shopfronts open to pedestrians.
  for(const [x,z,wall,awning,name] of [
    [standSpots.kiosk.x,standSpots.kiosk.z,palette.blue,0xc05748,"KIOSCO LA YAPA"],[standSpots.club.x,standSpots.club.z,0xe6b87b,palette.green,"CLUB DE BOCHAS"],
  ] as const){
    box(6,.06,4.6,0xc1b393,x,.0,z);
    box(5.8,2.4,.24,wall,x,1.4,z-2);
    for(const side of [-1,1]){box(.21,2.5,4,wall,x+side*2.75,1.4,z);cylinder(.09,2.6,palette.wood,x+side*2.66,1.4,z+2);}
    for(let j=0;j<9;j++){
      const strip=box(.66,.15,5.4,j%2?palette.cream:awning,x-2.64+j*.66,2.87,z);strip.rotation.x=.08;
      box(.66,.28,.08,j%2?palette.cream:awning,x-2.64+j*.66,2.47,z+2.66);
    }
    box(2.35,.85,.5,palette.wood,x+.95,.62,z+1.82);
    for(let j=0;j<7;j++)cylinder(.1,.25+.07*(j%3),[0xe7ab55,0x79a178,0xce6b59][j%3],x+.06+j*.29,1.18,z+1.82);
    poster(name,4.4,.76,x,3.4,z+2.48,"#376c5c");
  }
  // The unfinished fifth property has an exposed doorway and bricked-up windows.
  const {x:ax,z:az}=abandonedHouse;
  box(6,.06,5,palette.wood,ax,.02,az);
  for(const side of [-1,1]){
    box(1.42,2.7,.33,palette.brick,ax+side*2.3,1.5,az+1);
    box(.28,2.65,4.6,palette.brick,ax+side*2.9,1.5,az-1);
  }
  box(6,.42,.33,palette.brick,ax,2.96,az+1);
  for(let j=0;j<5;j++)box(.13,1.65,.15,0x767165,ax-2.6+j*1.33,3.42,az-2.9);
  poster("OBRA SUSPENDIDA",3.5,.61,ax,2.82,az+1.2,"#945441");
  // The four clotheslines use the colors of the corresponding houses.
  for(let team=0;team<4;team++){
    const start=scene.children.length;
    const {x,z}=plotCenter(team),line=z-5.3;
    for(const side of [-1,1])cylinder(.075,2.5,palette.wood,x+side*2.6,1.35,line);
    box(5.2,.025,.025,0x595951,x,2.49,line);
    for(let j=0;j<5;j++){
      const px=x-1.96+j*.94,h=.38+(j%3)*.18;
      const shirt=box(.54,h,.07,[0xf0ddba,0xe49576,0x729e9a,0xe9c96f][(j+team)%4],px,2.49-h/2,line);
      shirt.rotation.z=(j%3-1)*.11;
      if(j%2===0)box(.8,.17,.08,0xedddba,px,2.41,line);
    }
    // Garden pots, mailbox, hose spool and a backyard water tank.
    for(let j=0;j<3;j++){
      const px=x+5+j*.7;
      cylinder(.22,.37,0xb77551,px,.215,z+1.6);
      cylinder(.25,.07,0xa4633f,px,.4,z+1.6);
      const shrub=piece(new T.IcosahedronGeometry(.3,0),0x66844b,px,.6,z+1.6);shrub.scale.y=1.4;
    }
    cylinder(.08,1.25,palette.wood,x-6.6,.62,z+5.9);
    box(.56,.35,.39,0x558570,x-6.6,1.29,z+5.9);
    box(.30,.055,.035,0x38433c,x-6.6,1.32,z+6.11);
    for(const side of [-1,1])box(.09,2.3,.1,0x847261,x+5.1+side*.6,1.15,z-4.1);
    cylinder(.76,1.08,0x728e96,x+5.1,2.72,z-4.1);
    cylinder(.80,.12,0x596e79,x+5.1,3.32,z-4.1);
    transformFixture(scene.children.slice(start),layout.plot(team),x,z);
  }
  for(const [i,{x,z}] of poleSpots.entries()){
    cylinder(.13,6.3,palette.wood,x,3.15,z);
    box(2,.15,.15,palette.metal,x,6.1,z);
    const next=poleSpots[i+1];
    if(next)for(const dx of [-.7,.7])box(.025,.025,next.z-z,0x475451,x+dx,6.14,(z+next.z)/2);
  }
  poster("HOY NO SE BALDEA",2.5,.45,-5,1.6,22.45,"#986442");
  const postersStart=scene.children.length;
  poster("OFERTA DE AYER",2,.39,-3.5,2.5,-7.80,"#a4523e");
  poster("FIADO CON TESTIGO",2,.39,2.6,2.4,-7.80,"#415e55");
  for(const side of [-1,1]){
    const wall=5.62*side;
    poster(side===1?"TITO REPARTE":"ALMACÉN DEL BARRIO",3.5,.78,wall,2.48,-1.3,"#44766a").rotation.y=side*Math.PI/2;
    poster("DEJÁ EL CAJÓN",2.5,.37,wall,1.88,-1.3,"#a45940").rotation.y=side*Math.PI/2;
    for(let i=0;i<3;i++){
      const z=-3.8+i*.42;box(.33,.42,.36,0xa47849,wall+side*.27,.27,z);
      for(let k=0;k<3;k++)box(.03,.04,.33,0xd2aa6e,wall+side*.45,.15+k*.13,z);
    }
    cylinder(.06,2.8,0x698981,wall+side*.07,1.46,1.73);
  }
  for(let j=0;j<3;j++){
    box(.48,.31,.32,0xb37854,-3+j*.7,.24,-8.43);
    const sprig=piece(new T.IcosahedronGeometry(.21,0),0x6e9556,-3+j*.7,.52,-8.43);sprig.scale.y=1.35;
  }
  poster("DEPÓSITO",2.3,.57,0,2.6,-8.13,"#4d766c").rotation.y=Math.PI;
  transformFixture(scene.children.slice(postersStart),layout.shop);
  const pennants=[0xeca15f,0x87aba4,0xe6ca75,0xd67c70];
  for(let i=0;i<13;i++){
    const x=-6+i*.96,y=4.8-Math.sin(i/12*Math.PI)*.54;
    const flag=piece(new T.ConeGeometry(.28,.49,3),pennants[i%4],x,y,6.6);
    flag.rotation.z=Math.PI;flag.scale.z=.17;
  }
}

