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
  /** Planta a la altura del cuerpo (ODD-09): lo que se dibuja entre y0 e y1 y no tapa ninguna caja de choque. */
  slice(solids:{x:number;y:number;z:number;width:number;height:number;depth:number}[],y0?:number,y1?:number):{image:string;spots:{x:number;z:number;size:number;what:string}[]};
  /** Mide cuánto tarda dibujar un cuadro (CPU + GPU, esperando a la GPU) en las vistas de survey, con la resolución dada. */
  bench(frames?:number,ratio?:number):{ms:number;views:number[]};
  /** Qué se dibuja: mallas visibles agrupadas por el primer padre con nombre (o su tipo). */
  census():Record<string,number>;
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
  const probe:RenderProbe={slice:()=>({image:"",spots:[]}),frame:read(),actors:0,houses:[],event:"",round:0,census(){
    const out:Record<string,number>={};
    scene.traverseVisible(o=>{
      if(!(o as T.Mesh).isMesh && !(o as T.Sprite).isSprite)return;
      let p:T.Object3D|null=o,label="";
      while(p && !label){label=p.name;p=p.parent;}
      const m=(o as T.Mesh).material as T.Material;
      const key=(label||"(sin nombre)")+" · "+o.type+" · "+(m?.type??"")+((m as T.MeshStandardMaterial)?.map?" +map":"");
      out[key]=(out[key]??0)+1;
    });
    return Object.fromEntries(Object.entries(out).sort((a,b)=>b[1]-a[1]));
  },bench(frames=20,ratio=renderer.getPixelRatio()){
    const gl=renderer.getContext(),original=camera.clone(),before=renderer.getPixelRatio();
    renderer.setPixelRatio(ratio);
    try{
      const per=views.map(([x,y,z,tx,ty,tz])=>{
        camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);renderer.render(scene,camera);gl.finish();
        const t0=performance.now();
        for(let i=0;i<frames;i++)renderer.render(scene,camera);
        gl.finish();return (performance.now()-t0)/frames;
      });
      return {ms:+(per.reduce((a,b)=>a+b,0)/per.length).toFixed(2),views:per.map(v=>+v.toFixed(2))};
    }finally{renderer.setPixelRatio(before);camera.copy(original,false);renderer.render(scene,camera);}
  },survey(){
    const original=camera.clone();
    try{return views.map(([x,y,z,tx,ty,tz])=>{
      camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);renderer.render(scene,camera);return read();
    });}finally{camera.copy(original,false);renderer.render(scene,camera);}
  }};
  probe.slice=(solids,y0=.3,y1=1.5)=>{
    const half=54,size=864,cell=half*2/size;
    const top=new T.OrthographicCamera(-half,half,half,-half,0,y1-y0);
    top.position.set(0,y1,0);top.up.set(0,0,-1);top.lookAt(0,y0,0);top.updateMatrixWorld();
    const target=new T.WebGLRenderTarget(size,size),white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});
    const hidden:T.Object3D[]=[];
    scene.traverse(o=>{if(o.visible && !(o as T.Mesh).isMesh && ((o as T.Sprite).isSprite||(o as T.Line).isLine||(o as T.Points).isPoints)){o.visible=false;hidden.push(o);}});
    const background=scene.background,fog=scene.fog;
    const boxes=new T.Group(),black=new T.MeshBasicMaterial({color:0x000000});
    for(const b of solids){const m=new T.Mesh(new T.BoxGeometry(b.width,b.height,b.depth),black);m.position.set(b.x,b.y,b.z);boxes.add(m);}
    const pixels=new Uint8Array(size*size*4);
    try{
      scene.background=new T.Color(0);scene.fog=null;scene.overrideMaterial=white;
      renderer.setRenderTarget(target);renderer.render(scene,top);
      scene.overrideMaterial=null;renderer.autoClear=false;
      const only=new T.Scene();only.add(boxes);renderer.render(only,top);
      renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
    }finally{
      renderer.autoClear=true;renderer.setRenderTarget(null);scene.background=background;scene.fog=fog;
      for(const o of hidden)o.visible=true;target.dispose();white.dispose();black.dispose();
      boxes.traverse(o=>(o as T.Mesh).geometry?.dispose());
    }
    // Manchas blancas que quedan: se agrupan y se devuelven en metros del mundo.
    const seen=new Uint8Array(size*size),spots:{x:number;z:number;size:number;what:string}[]=[];
    const on=(i:number)=>pixels[i*4]>128;
    for(let i=0;i<size*size;i++){
      if(seen[i]||!on(i))continue;
      const stack=[i];seen[i]=1;let n=0,sx=0,sy=0;
      while(stack.length){const k=stack.pop()!,x=k%size,y=(k-x)/size;n++;sx+=x;sy+=y;
        for(const j of [k-1,k+1,k-size,k+size])if(j>=0&&j<size*size&&!seen[j]&&on(j)&&Math.abs((j%size)-x)<=1){seen[j]=1;stack.push(j);}}
      if(n>=6)spots.push({x:-half+(sx/n+.5)*cell,z:half-(sy/n+.5)*cell,size:Math.round(n*cell*cell*100)/100,what:""});
    }
    // Qué hay en cada mancha: el primer objeto que toca un rayo vertical, con sus padres.
    const ray=new T.Raycaster();ray.camera=top;
    for(const spot of spots.slice(0,120)){
      ray.set(new T.Vector3(spot.x,y1,spot.z),new T.Vector3(0,-1,0));ray.far=y1-y0+.2;
      const hit=ray.intersectObject(scene,true).find(h=>(h.object as T.Mesh).isMesh);
      const names:string[]=[];for(let o:T.Object3D|null=hit?.object??null;o&&names.length<4;o=o.parent)names.push(o.name||o.type);
      spot.what=names.join(" < ");
    }
    const canvas=document.createElement("canvas");canvas.width=canvas.height=size;
    const ctx=canvas.getContext("2d")!,img=ctx.createImageData(size,size);
    for(let y=0;y<size;y++)img.data.set(pixels.subarray(y*size*4,(y+1)*size*4),(size-1-y)*size*4);
    ctx.putImageData(img,0,0);
    return {image:canvas.toDataURL("image/png"),spots:spots.sort((a,b)=>b.size-a.size)};
  };
  window.vecinosRender=probe;
  return (snapshot?:Snapshot)=>{
    probe.frame=read();probe.actors=snapshot?.actors.length??0;
    probe.houses=snapshot?.match?.houses.map(h=>h.built)??[];
    probe.round=snapshot?.match?.round??0;probe.event=snapshot?.district?.event?.id??"";
  };
}
