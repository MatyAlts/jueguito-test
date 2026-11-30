import {defaultLayout} from "./mapped-layer";
﻿import * as T from "three";
import type { ActorState } from "../../../packages/shared/src/protocol";
import { createAvatar } from "./avatar";


export function createInspection(scene:T.Scene,layout=defaultLayout) {
  const model=createAvatar("Inspector Gutiérrez",2);
  const clipboard=new T.Mesh(new T.BoxGeometry(.28,.36,.045),new T.MeshStandardMaterial({color:0x723f31}));
  clipboard.position.set(.34,.73,-.19);clipboard.rotation.x=-.23;model.root.add(clipboard);
  model.root.visible=false;scene.add(model.root);
  const actor:ActorState={id:"inspector",name:"Inspector Gutiérrez",team:2,
    position:{x:0,y:0,z:0},velocity:{x:0,y:0,z:0},yaw:0,
    face:{gazeX:0,gazeY:-.2,mouth:0,emotion:0},acknowledged:0,downUntil:0};
  let start:number|undefined;
  const order=[0,1,3,2];
  return (active:boolean,now:number,tick:number,camera:T.PerspectiveCamera)=>{
    model.root.visible=active;
    if(!active){start=undefined;return;}
    start??=now;
    const time=(now-start)/1000;
    const visit=Math.floor(time/5.2);
    const t=(time%5.2)/5.2, fraction=T.MathUtils.smoothstep(t,.58,1);
    const from=layout().site(order[visit%4]), to=layout().site(order[(visit+1)%4]);
    const x=T.MathUtils.lerp(from.x,to.x,fraction), z=T.MathUtils.lerp(from.z,to.z,fraction)+.6;
    const walking=t>.58;
    actor.position={x,y:0,z};actor.velocity={x:walking?3:0,y:0,z:0};
    actor.yaw=walking?Math.atan2(from.x-to.x,from.z-to.z):Math.sin(time*2)*.16;
    actor.face.mouth=walking?.08:.16+.22*Math.abs(Math.sin(time*6));
    model.root.position.set(x,0,z);model.root.rotation.y=actor.yaw;
    model.update(actor,tick,now/1000);
    camera.position.set(x*.68+1.7,3.75,z+6.5);
    camera.lookAt(x,1.2,z-1.9);
  };
}
