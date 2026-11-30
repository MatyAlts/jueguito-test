import * as T from "three";
import type {ActorState,Snapshot,Vec3} from "../../../../packages/shared/src/protocol";
import type {Moment} from "./chronicle";

export function createDirector(renderer:T.WebGLRenderer,scene:T.Scene,site:(team:number)=>Vec3) {
  const ray=new T.Raycaster(),focus=new T.Vector3(),position=new T.Vector3(),direction=new T.Vector3();
  const previous=new T.Vector3(Infinity,0,0);
  let previousId="",bearing=0,height=0,range=0;
  let target:T.WebGLRenderTarget|undefined;
  const cam=new T.PerspectiveCamera(48,16/9,.08,160);
  function compose(lens:T.PerspectiveCamera,state:Snapshot,actor:ActorState,moment:Moment|undefined) {
    const construction=moment?.team!==undefined;
    const p=construction?site(moment.team!):actor.position;
    focus.set(p.x,p.y+(construction?1.5:1.04),p.z);
    if(construction && Math.hypot(actor.position.x-p.x,actor.position.z-p.z)<7){
      focus.x+=.48*(actor.position.x-p.x);focus.z+=.48*(actor.position.z-p.z);
      focus.y=actor.position.y+1.18;
    }
    if(previousId!==moment?.id || previous.distanceToSquared(focus)>2.25) {
      scene.updateMatrixWorld(true);
      previous.copy(focus);previousId=moment?.id??"";
      // Show a new build from the street side, and people from in front of their face.
      const front=construction?Math.atan2(-p.x,3-p.z):actor.yaw+Math.PI;
      range=construction?7.4:4.4;height=construction?4.3:3.1;
      let best=-Infinity;
      for(const elevation of [height,height+2.5]) {
        for(const offset of [.34,-.58,1.06,-1.32,2.3,-2.6,Math.PI]){
          const angle=front+offset;
          position.set(focus.x+Math.sin(angle)*range,focus.y+elevation,focus.z+Math.cos(angle)*range);
          direction.copy(position).sub(focus);
          ray.near=.85;ray.far=direction.length()+.48;ray.camera=lens;
          ray.set(focus,direction.normalize());
          const hits=ray.intersectObjects(scene.children,true);
          const obstruction=hits.find(hit=>{
            let n:T.Object3D|null=hit.object;
            while(n){if(!n.visible || n instanceof T.Camera)return false;n=n.parent;}
            return true;
          });
          const clearance=obstruction?Math.min(1,obstruction.distance/ray.far):1;
          const score=clearance*20-Math.abs(offset)*.24-elevation*.04;
          if(score>best){best=score;bearing=angle;height=elevation;}
        }
        if(best>19)break;
      }
    }
    lens.position.set(focus.x+Math.sin(bearing)*range,focus.y+height,focus.z+Math.cos(bearing)*range);
    lens.lookAt(focus);
    void state;
  }
  function photograph(state:Snapshot,actor:ActorState,moment:Moment) {
    const width=800,height=350;cam.aspect=width/height;cam.updateProjectionMatrix();
    target??=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace});
    compose(cam,state,actor,moment);
    const old=renderer.getRenderTarget(),data=new Uint8Array(width*height*4);
    try{
      renderer.setRenderTarget(target);renderer.render(scene,cam);
      renderer.readRenderTargetPixels(target,0,0,width,height,data);
    }finally{renderer.setRenderTarget(old);}
    const image=document.createElement("canvas");image.width=width;image.height=height;
    const ctx=image.getContext("2d")!,pixels=ctx.createImageData(width,height);
    for(let row=0;row<height;row++){
      const source=(height-row-1)*width*4;
      pixels.data.set(data.subarray(source,source+width*4),row*width*4);
    }
    ctx.putImageData(pixels,0,0);return image;
  }
  return {compose,photograph,dispose:()=>target?.dispose()};
}


