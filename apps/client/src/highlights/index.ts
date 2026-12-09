import {createDirector} from "./director";
import type {NeighborhoodLayout} from "../../../../packages/shared/src/layout";
import * as T from "three";
import type {ActorState,Snapshot} from "../../../../packages/shared/src/protocol";
import {SnapshotBuffer} from "../snapshots";
import {Chronicle,type Moment,type Sample} from "./chronicle";
import {newspaper,type Shot} from "./paper";
import "./style.css";

function button(id:string,label:string,parent:HTMLElement,run:()=>void) {
  const b=document.createElement("button");b.id=id;b.type="button";b.textContent=label;b.onclick=run;parent.append(b);return b;
}
function download(blob:Blob,file:string) {
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=file;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function png(canvas:HTMLCanvasElement,file:string){canvas.toBlob(blob=>{if(blob)download(blob,file);},"image/png");}
export function createHighlights(canvas:HTMLCanvasElement, main:T.PerspectiveCamera, renderer:T.WebGLRenderer,scene:T.Scene,layout:()=>NeighborhoodLayout,
  pose:(state:Snapshot,actor:ActorState,seconds:number,instant?:boolean)=>void, pause:()=>void) {
  const archive=new Chronicle(), lens=new T.PerspectiveCamera().copy(main,false),director=createDirector(renderer,scene,layout);
  const overlay=document.createElement("section");overlay.id="chusma";overlay.hidden=true;document.body.append(overlay);
  const header=document.createElement("header"),title=document.createElement("strong"),status=document.createElement("span");
  const actions=document.createElement("nav"),body=document.createElement("div");body.className="chusma-sheet";
  header.append(title,status);overlay.append(header,body,actions);
  const pauseMenu=document.getElementById("pause-extras")!,results=document.getElementById("appraisal")!;
  const toast=document.createElement("button");toast.id="moment-toast";toast.hidden=true;document.body.append(toast);
  let mode:"photo"|"replay"|"paper"|undefined, latest:Snapshot|undefined, focal="",started=0,end=0;
  let samples:Sample[]=[], saved:Sample[]=[], buffer=new SnapshotBuffer();
  let savedMoment:Moment|undefined, playback:Moment|undefined, pending:Moment|undefined, selected:Moment|undefined, saveAt=0, toastEnd=0;
  let shots:Shot[]=[], film:MediaRecorder|undefined, stream:MediaStream|undefined, round=-1;
  let photoRequest=false,lastTime=0, disposed=false;
  const keys=new Set<string>();
  const events=new AbortController(), opts={signal:events.signal};
  function hide() {
    if(film?.state==="recording")film.stop();
    mode=undefined;keys.clear();overlay.hidden=true;delete document.body.dataset.cameraMode;
    body.replaceChildren();actions.replaceChildren();
  }
  function begin(next:typeof mode,label:string) {
    if(!latest)return false;
    hide();pause();mode=next;document.body.dataset.cameraMode=next;
    overlay.hidden=false;toast.hidden=true;title.textContent=label;status.textContent="";
    return true;
  }
  function back(){button("close-camera","Volver al barrio",actions,hide);}
  function replay(){
    if(!begin("replay","Cámara chusma"))return;
    samples=saved.length>1?saved:archive.clip();
    if(samples.length<2){hide();return;}
    playback=saved.length>1?savedMoment:archive.moment;
    focal=playback?.actor??samples[0].state.actors[0]?.id;
    buffer=new SnapshotBuffer(420);
    for(const sample of samples)buffer.push(sample.state,sample.at);
    started=performance.now();end=samples.at(-1)!.at-samples[0].at;
    button("rewind-replay","Ver de nuevo",actions,()=>{started=performance.now();});
    const exportButton=button("export-replay","Guardar video",actions,()=>{
      if(film?.state==="recording")return;
      const type=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
      if(!type){status.textContent="Este navegador no puede guardar el video.";return;}
      stream=canvas.captureStream(24);film=new MediaRecorder(stream,{mimeType:type});
      const chunks:Blob[]=[];
      film.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      film.onstop=()=>{
        stream?.getTracks().forEach(t=>t.stop());stream=undefined;
        if(chunks.length&&!disposed)download(new Blob(chunks,{type}),"camara-chusma.webm");
        exportButton.disabled=false;film=undefined;
      };
      started=performance.now();film.start();exportButton.disabled=true;
    });
    exportButton.disabled=typeof MediaRecorder==="undefined"||!canvas.captureStream;
    back();
  }
  function photo(){
    if(!begin("photo","Modo foto"))return;
    lens.position.copy(main.position);lens.quaternion.copy(main.quaternion);lens.rotation.order="YXZ";
    status.textContent="WASD para moverte · Arrastrá para mirar · Rueda para acercar";
    button("save-photo","Sacar foto",actions,()=>{photoRequest=true;});back();
  }
  function paper(){
    if(!latest || !begin("paper","Edición de la tasación"))return;
    const front=newspaper(latest,shots,[...archive.cards.values()]);front.id="newspaper-page";
    body.append(front);button("export-paper","Descargar la tapa",actions,()=>png(front,"el-chisme-del-barrio.png"));back();
  }
  button("view-replay","Cámara chusma",pauseMenu,replay);
  button("photo-mode","Modo foto",pauseMenu,photo);
  button("view-paper","Leer El Chisme del Barrio",results,paper);
  button("final-replay","Ver la repetición",results,replay);
  toast.onclick=replay;
  overlay.addEventListener("pointerdown",e=>{if(mode==="photo" && e.target===overlay)overlay.setPointerCapture(e.pointerId);},opts);
  overlay.addEventListener("pointermove",e=>{
    if(mode==="photo" && overlay.hasPointerCapture(e.pointerId)){
      lens.rotation.y-=e.movementX*.004;lens.rotation.x=T.MathUtils.clamp(lens.rotation.x-e.movementY*.004,-1.45,1.45);
    }
  },opts);
  overlay.addEventListener("wheel",e=>{if(mode==="photo"){e.preventDefault();lens.translateZ(Math.sign(e.deltaY));}},{passive:false,...opts});
  window.addEventListener("keydown",e=>{if(mode){if(e.code==="Escape"){hide();return;}keys.add(e.code);}},opts);
  window.addEventListener("keyup",e=>keys.delete(e.code),opts);
  window.addEventListener("blur",()=>keys.clear(),opts);
  function frame(now:number){
    const dt=Math.max(0,Math.min(.12,(now-lastTime)/1000));lastTime=now;
    toast.hidden=!!mode||now>toastEnd||latest?.phase==="appraisal";
    if(!latest)return main;
    lens.aspect=main.aspect;lens.updateProjectionMatrix();
    if(mode==="photo") {
      const stride=(keys.has("ShiftLeft")?12:5)*dt;
      lens.translateX((Number(keys.has("KeyD"))-Number(keys.has("KeyA")))*stride);
      lens.translateZ((Number(keys.has("KeyS"))-Number(keys.has("KeyW")))*stride);
      if(keys.has("Space"))lens.position.y+=stride;
      lens.position.y=T.MathUtils.clamp(lens.position.y,.45,38);
      const actor=latest.actors[0];if(actor)pose(latest,actor,now/1000);
      return lens;
    }
    if(mode!=="replay")return main;
    const elapsed=Math.min(end,(now-started)*.5),at=samples[0].at+elapsed;
    const state=buffer.sample(at+100);
    const actor=state?.actors.find(a=>a.id===focal)??state?.actors[0];
    if(!state||!actor)return main;
    pose(state,actor,at/1000);
    director.compose(lens,state,actor,playback);
    status.textContent=(film?.state==="recording"?"Guardando video · ":"")+"Cámara lenta ×0,5 · "+(elapsed/1000).toFixed(1)+" / "+(end/1000).toFixed(1)+" s";
    overlay.dataset.tick=String(state.tick);
    if(elapsed>=end && film?.state==="recording")film.stop();
    return lens;
  }
  return {
    receive(state:Snapshot,at:number){
      const next=state.match?.round??0;
      if(round!==next){hide();round=next;shots=[];saved=[];pending=undefined;selected=undefined;savedMoment=undefined;saveAt=0;toastEnd=0;}
      latest=state;
      const moment=archive.ingest(state,at);
      if(moment){pending=moment;saveAt=at+1100;selected=moment;
        if(moment.rank>1){toast.textContent="Ver la repetición · "+moment.title;toastEnd=at+4500;}
      }
      if(saveAt && at>=saveAt){saved=archive.clip().filter(s=>s.at>=saveAt-6500);savedMoment=selected;saveAt=0;}
    },
    frame,
    warm:()=>director.warm(),
    afterRender(){
      if(photoRequest){photoRequest=false;png(canvas,"foto-del-barrio.png");}
      if(pending && latest) {
        const actor=latest.actors.find(a=>a.id===pending!.actor);
        if(!actor){pending=undefined;return;}
        pose(latest,actor,pending.at/1000,true);
        const moment=pending,taken=round;pending=undefined;
        void director.photograph(latest,actor,moment).then(image=>{
          // Si mientras se leía la foto empezó otra ronda o se cerró la sala, se descarta.
          if(disposed || taken!==round)return;
          shots=shots.filter(shot=>shot.moment.title!==moment.title);
          shots.push({moment,image});
          if(shots.length>4){
            const lowest=Math.min(...shots.map(s=>s.moment.rank));
            shots.splice(shots.findIndex(s=>s.moment.rank===lowest),1);
          }
        }).catch(()=>undefined);
      }
    },
    dispose(){director.dispose();disposed=true;hide();events.abort();archive.clear();shots=[];samples=[];saved=[];overlay.remove();toast.remove();}
  };
}



