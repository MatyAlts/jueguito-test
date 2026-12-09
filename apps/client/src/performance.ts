import * as T from "three";
import type {Snapshot} from "../../../packages/shared/src/protocol";

interface RenderReading {calls:number;triangles:number;geometries:number;textures:number;programs:number}
export interface RenderProbe {
  frame:RenderReading;
  actors:number;
  houses:number[];
  event:string;
  round:number;
  survey():RenderReading[];
}
declare global { interface Window {vecinosRender?:RenderProbe} }

// Uses the live world and materials, changing only the inspection camera.
// Include all four facades, the shop interior and both diagonals across town.
const views=[
  [0,42,45,0,0,0],[0,42,-45,0,0,0],[34,24,34,-8,0,-8],[-34,24,-34,8,0,8],
  [-15,3,-4,-15,1,-15],[15,3,-4,15,1,-15],[-15,3,24,-15,1,14],[15,3,24,15,1,14],
  [0,2,2,0,1,-3],[0,2,-4,0,1,4],
];
export function createRenderProbe(renderer:T.WebGLRenderer, scene:T.Scene,camera:T.PerspectiveCamera){
  if(new URLSearchParams(location.search).get("debug")!=="render")return ()=>{};
  const read=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,...renderer.info.memory,programs:renderer.info.programs?.length??0});
  const probe:RenderProbe={frame:read(),actors:0,houses:[],event:"",round:0,survey(){
    const original=camera.clone();
    try{return views.map(([x,y,z,tx,ty,tz])=>{
      camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);renderer.render(scene,camera);return read();
    });}finally{camera.copy(original,false);renderer.render(scene,camera);}
  }};
  window.vecinosRender=probe;
  return (snapshot?:Snapshot)=>{
    probe.frame=read();probe.actors=snapshot?.actors.length??0;
    probe.houses=snapshot?.match?.houses.map(h=>h.built)??[];
    probe.round=snapshot?.match?.round??0;probe.event=snapshot?.district?.event?.id??"";
  };
}
