import * as T from "three";
import { batchNeighborhood } from "./batch-neighborhood";

// Every prop is modeled in the same tabletop-scale coordinate system.
export function makeProduct(sku:string) {
  const template = new T.Scene();
  const colors={wood:0x9c653f,metal:0x829491,red:0xe3614d,yellow:0xfac04e,green:0x6a9c58,cream:0xf0e2c0,ink:0x364848};
  function add(shape:T.BufferGeometry,c:number,x:number,y:number,z:number) {
    const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color:c,flatShading:true}));
    mesh.position.set(x,y,z);template.add(mesh);return mesh;
  }
  const box=(w:number,h:number,d:number,c:number,x=0,y=0,z=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z);
  const orb=(r:number,c:number,x=0,y=0,z=0)=>add(new T.IcosahedronGeometry(r,1),c,x,y,z);
  const cone=(r:number,h:number,c:number,x=0,y=0,z=0)=>add(new T.ConeGeometry(r,h,8),c,x,y,z);
  const cyl=(r:number,h:number,c:number,x=0,y=0,z=0)=>add(new T.CylinderGeometry(r,r,h,12),c,x,y,z);
  const {wood,metal,red,yellow,green,cream,ink}=colors;
  switch(sku) {
    case "power": box(.52,.6,.18,metal,0,.3);box(.16,.32,.14,red,0,.31,.15).rotation.x=.38;break;
    case "water": cyl(.09,.46,metal,0,.23);cyl(.25,.06,red,0,.48);break;
    case "banana":
      for(let i=0;i<3;i++) {
        const angle=i*Math.PI*2/3;
        const peel=cone(.12,.48,yellow,Math.cos(angle)*.13,.11,Math.sin(angle)*.13);
        peel.rotation.z=Math.cos(angle)*1.08;peel.rotation.x=-Math.sin(angle)*1.08;
      }
      break;
    case "letter": box(.62,.08,.39,cream,0,.08);orb(.10,red,0,.15,.03);break;
    case "trash": orb(.28,ink,0,.27);cone(.13,.13,green,0,.58);break;
    case "paint": cyl(.24,.40,metal,0,.21);cyl(.25,.08,0xab4c9e,0,.42);break;
    case "cement": box(.54,.27,.38,0x92958a,0,.15);box(.22,.015,.24,cream,0,.29);break;
    case "goose":
      orb(.24,cream,0,.26);cyl(.08,.38,cream,.16,.48);orb(.13,cream,.16,.70);
      cone(.085,.20,yellow,.20,.70,-.11).rotation.x=-Math.PI/2;break;
    case "helium": orb(.3,0xa15fc4,0,.60).scale.y=1.2;cyl(.013,.30,cream,0,.16);break;
    case "tool": box(.14,.5,.1,wood,0,.26);box(.42,.13,.16,metal,0,.5);break;
    case "pizza": cyl(.30,.045,wood,0,.06);cyl(.27,.032,yellow,0,.10);
      for(const x of [-.12,.12]) cyl(.056,.02,red,x,.128,0);break;
    case "sign": box(.07,.65,.07,wood,0,.32);box(.62,.27,.04,red,0,.52);box(.4,.04,.02,cream,0,.52,.032);break;
    case "sprinkler": cyl(.21,.08,green,0,.05);cyl(.06,.25,metal,0,.21);box(.54,.07,.07,green,0,.32);break;
    case "gnome": orb(.18,green,0,.18);orb(.15,cream,0,.42);cone(.19,.37,red,0,.68);break;
    case "report": box(.42,.48,.06,wood,0,.29);box(.32,.39,.03,cream,0,.27,.052);for(let i=0;i<3;i++)box(.20,.015,.012,ink,0,.18+.065*i,.075);break;
    case "theft": box(.49,.27,.34,wood,0,.14);box(.52,.07,.38,metal,0,.30);break;
    case "bang": orb(.23,ink,0,.24);cyl(.025,.19,wood,.06,.50).rotation.z=-.48;orb(.065,yellow,.12,.59);break;
    case "barricade": for(const sign of [-1,1])box(.12,.64,.09,wood,sign*.19,.33).rotation.z=sign*.4;box(.63,.13,.10,yellow,0,.44,.08);break;
    case "padlock": orb(.17,metal,0,.40);box(.4,.26,.2,yellow,0,.19);break;
    case "alarm": for(const side of [-1,1])cyl(.12,.3,metal,side*.14,.23);box(.49,.02,.03,wood,0,.42);break;
    case "dog": orb(.22,wood,0,.29);orb(.16,wood,.20,.48);cone(.07,.18,ink,.17,.65);cone(.07,.18,ink,.29,.65);break;
    case "fence": for(const x of [-.2,0,.2])box(.055,.55,.06,ink,x,.28);box(.59,.06,.08,metal,0,.35);break;
    case "camera": box(.39,.19,.17,cream,0,.35);orb(.085,ink,0,.35,-.11);box(.08,.24,.08,metal,0,.15);break;
    case "trap": box(.48,.08,.35,wood,0,.08);box(.32,.06,.22,metal,0,.17);cone(.11,.15,yellow,0,.24);break;
    case "sensor": cyl(.16,.16,ink,0,.16);orb(.13,cream,0,.29);break;
    case "pail": cyl(.22,.34,red,0,.19);cyl(.18,.04,metal,0,.37);break;
    case "trowel": cone(.17,.34,metal,0,.24).rotation.z=.4;box(.08,.28,.09,wood,.08,.45);break;
    case "drill": box(.38,.2,.18,yellow,0,.35);box(.12,.23,.12,ink,0,.19);box(.23,.035,.035,metal,.28,.36);break;
    case "cart": box(.41,.23,.3,green,0,.32);orb(.10,ink,.18,.135);box(.34,.055,.06,wood,-.20,.25);break;
    case "sneakers": for(const x of [-.13,.13]){box(.18,.12,.39,cream,x,.12);box(.15,.09,.19,red,x,.21,.05);}break;
    default: {
      const seed=Array.from(sku).reduce((n,ch)=>n+ch.charCodeAt(0),0);
      const hue=[green,metal,red,yellow,wood][seed%5];
      box(.38,.38,.26,hue,0,.2);box(.21,.1,.07,cream,0,.24,.16);
      cyl(.12,.065,ink,0,.421);break;
    }
  }
  batchNeighborhood(template);
  const mesh=template.children[0] as T.Mesh;
  mesh.removeFromParent();return mesh;
}

