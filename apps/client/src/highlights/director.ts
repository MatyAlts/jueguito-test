import * as T from "three";
import type {ActorState,Snapshot} from "../../../../packages/shared/src/protocol";
import type {NeighborhoodLayout} from "../../../../packages/shared/src/layout";
import {mapHalf} from "../../../../packages/shared/src/content/bounds";
import type {Moment} from "./chronicle";

export function createDirector(renderer:T.WebGLRenderer,scene:T.Scene,layout:()=>NeighborhoodLayout) {
  const site=(team:number)=>layout().site(team);
  const ray=new T.Ray(),focus=new T.Vector3(),position=new T.Vector3(),direction=new T.Vector3(),hit=new T.Vector3();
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
      // Los estorbos son las cajas de colisión del barrio (paredes, súper, cercos, puestos) cerca del
      // encuadre. Probar los triángulos de los modelos unificados del barrio frenaba el cuadro >100 ms.
      const reach=range+height+3.2,near:T.Box3[]=[];
      for(const s of layout().solids){
        if(s.width>=mapHalf || s.depth>=mapHalf)continue;
        if(Math.hypot(s.x-focus.x,s.z-focus.z)>reach+Math.max(s.width,s.depth))continue;
        near.push(new T.Box3(new T.Vector3(s.x-s.width/2,s.y-s.height/2,s.z-s.depth/2),new T.Vector3(s.x+s.width/2,s.y+s.height/2,s.z+s.depth/2)));
      }
      let best=-Infinity;
      for(const elevation of [height,height+2.5]) {
        for(const offset of [.34,-.58,1.06,-1.32,2.3,-2.6,Math.PI]){
          const angle=front+offset;
          position.set(focus.x+Math.sin(angle)*range,focus.y+elevation,focus.z+Math.cos(angle)*range);
          direction.copy(position).sub(focus);
          const far=direction.length()+.48;
          ray.set(focus,direction.normalize());
          let closest=far;
          for(const box of near)if(!box.containsPoint(focus) && ray.intersectBox(box,hit)){
            const distance=hit.distanceTo(focus);
            if(distance>.85 && distance<closest)closest=distance;
          }
          const clearance=Math.min(1,closest/far);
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
  /** Saca la foto ya, pero lee los píxeles de la GPU sin bloquear el cuadro. */
  async function photograph(state:Snapshot,actor:ActorState,moment:Moment) {
    const width=800,height=350;cam.aspect=width/height;cam.updateProjectionMatrix();
    target??=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace});
    compose(cam,state,actor,moment);
    const old=renderer.getRenderTarget(),data=new Uint8Array(width*height*4),shot=target;
    try{renderer.setRenderTarget(shot);renderer.render(scene,cam);}
    finally{renderer.setRenderTarget(old);}
    await renderer.readRenderTargetPixelsAsync(shot,0,0,width,height,data);
    const image=document.createElement("canvas");image.width=width;image.height=height;
    const ctx=image.getContext("2d")!,pixels=ctx.createImageData(width,height);
    for(let row=0;row<height;row++){
      const source=(height-row-1)*width*4;
      pixels.data.set(data.subarray(source,source+width*4),row*width*4);
    }
    ctx.putImageData(pixels,0,0);return image;
  }
  /** Compila de antemano los shaders tal como los usa la foto (que se dibuja en una imagen y no en pantalla). */
  function warm() {
    target??=new T.WebGLRenderTarget(800,350,{colorSpace:T.SRGBColorSpace});
    const old=renderer.getRenderTarget();
    // compileAsync arma los programas en el momento con el destino actual; después solo espera a la GPU.
    try{renderer.setRenderTarget(target);return renderer.compileAsync(scene,cam);}finally{renderer.setRenderTarget(old);}
  }
  return {compose,photograph,warm,dispose:()=>target?.dispose()};
}


