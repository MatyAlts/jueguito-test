import {defaultLayout} from "./mapped-layer";
﻿import * as T from "three";
import type { HouseState, Phase } from "../../../packages/shared/src/protocol";
import { plotPosition } from "./plots";

const weather = {
  lobby:[0xc1e0db,0xffedca,2.3,2,.009],
  morning:[0xc1e0db,0xffedca,2.3,2,.009],
  afternoon:[0xf3b99a,0xffbd79,1.95,1.45,.013],
  night:[0x29334c,0x829bcc,.55,.72,.023],
  appraisal:[0xbdd7d7,0xffe5b8,2,1.85,.011],
} as const;

/** lite: calidad Baja, sin linterna ni lamparitas (cada luz extra se calcula en cada píxel de la pantalla). */
export function createLighting(scene:T.Scene,layout=defaultLayout,lite=false) {
  const sun=scene.children.find((light):light is T.DirectionalLight=>light instanceof T.DirectionalLight)!;
  const fillLight=scene.children.find((light):light is T.HemisphereLight=>light instanceof T.HemisphereLight)!;
  const fog=scene.fog as T.FogExp2, background=scene.background as T.Color;
  const flashlight=new T.SpotLight(0xffedbd,0,19,.52,.5,1.25);
  if(!lite)scene.add(flashlight,flashlight.target);
  const bulbs:T.PointLight[]=[];
  for(let i=0;i<(lite?0:5);i++) {
    const bulb=new T.PointLight(0xffdba0,0,11,1.15);
    const pt=i===4?{x:0,z:-1}:plotPosition(i);
    bulb.position.set(pt.x,i===4?3.8:2,pt.z+3.15);
    bulbs.push(bulb);scene.add(bulb);
  }
  const tone=new T.Color(), direction=new T.Vector3();
  /** sky (ODD-10): «day» o «night» fijan la luz; el reloj de la partida sigue igual. */
  return (phase:Phase, houses:HouseState[],camera:T.PerspectiveCamera,dt:number,event?:string,calm=false,sky:"cycle"|"day"|"night"="cycle")=>{
    const blackout=event==="blackout",rain=event==="rain";
    const playing=phase==="morning"||phase==="afternoon"||phase==="night";
    const look:Phase=playing&&sky==="day"?"morning":playing&&sky==="night"?"night":phase;
    const [horizon,light,key,fill,density]=weather[blackout?"night":look];
    const t=1-Math.exp(-dt*(calm?.65:2));
    background.lerp(tone.setHex(rain?0x8facae:horizon),t);fog.color.copy(background);
    fog.density=T.MathUtils.lerp(fog.density,rain?.025:density,t);
    sun.color.lerp(tone.setHex(light),t);
    sun.intensity=T.MathUtils.lerp(sun.intensity,key,t);
    fillLight.intensity=T.MathUtils.lerp(fillLight.intensity,rain?fill*.7:fill,t);
    const night=look==="night"||blackout;
    bulbs.forEach((bulb,i)=>{
      bulb.position.copy(i===4?layout().shopPoint({x:0,y:3.8,z:2.15}):layout().piecePoint(layout().plot(i),{x:0,y:2,z:3.15}));
      const powered=i===4||houses.find(h=>h.team===i)?.power;
      bulb.intensity=T.MathUtils.lerp(bulb.intensity,night&&!blackout&&powered?15:0,t);
    });
    flashlight.intensity=T.MathUtils.lerp(flashlight.intensity,night?25:0,t);
    flashlight.position.copy(camera.position);
    flashlight.target.position.copy(camera.position).add(camera.getWorldDirection(direction).multiplyScalar(8));
  };
}
