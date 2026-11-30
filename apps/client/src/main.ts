/// <reference types="vite/client" />
import { neighborhoodItems } from "../../../packages/shared/src/content/props";

import * as T from "three";
import { Client, type Room } from "@colyseus/sdk";
import { PROTOCOL_VERSION, type InputIntent, type Snapshot, type Vec3 } from "../../../packages/shared/src/protocol";
import { BASE_COMPLETE } from "../../../packages/shared/src/content/building";
import { quantizeFace } from "../../../packages/shared/src/media";
import { VoicePanel } from "./voice/panel";
import { createFaceCamera } from "./face-camera";
import { createExpressionController } from "./expressions";
import { createCasting } from "./casting";
import { createGuest } from "./guest";
import { createSiteChoices } from "./site-choices";
import { createMatchView } from "./match-view";
import { createLighting } from "./lighting";
import { createInspection } from "./inspection";
import { createPlots } from "./plots";
import type {SocialEvent} from "../../../packages/shared/src/social";
import { createSocialCues } from "./social-cues";
import {createDistrictScene} from "./district/scene";
import {createDistrictPanel} from "./district/phone";
import type {Clue} from "../../../packages/shared/src/district";
import { Controls } from "./controls";
import { createStore } from "./store";
import { createPopulation, propNames } from "./population";
import { LocalPrediction } from "./prediction";
import { SnapshotBuffer } from "./snapshots";
import { createNeighborhood } from "./world";
import "./style.css";

function element<E extends HTMLElement>(id:string) { return document.getElementById(id) as E; }
const canvas=element<HTMLCanvasElement>("world");
const button=element<HTMLButtonElement>("enter");
const status=element("status"), welcome=element("welcome"), hud=element("walk");
const context=element("context"), info=element("room-info"), pauseMenu=element("pause");

function boot() {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
  const scene=createNeighborhood(), population=createPopulation(scene);
  const social=createSocialCues(scene),district=createDistrictScene(scene),phone=createDistrictPanel();
  let selfieUntil=0;
  const drawPlots=createPlots(scene);
  const shop=createStore(scene);
  const weather=createLighting(scene), inspect=createInspection(scene);
  const drawGuest=createGuest(scene);
  const drawChoices=createSiteChoices(scene);
  drawPlots([],BASE_COMPLETE,-1); drawChoices([],-1);
  const camera=new T.PerspectiveCamera(54,1,.08,170);
  scene.add(camera);
  const casting=createCasting(camera);
  camera.rotation.order="YXZ";
  camera.position.set(23,18,35); camera.lookAt(-4,.7,2);
  const buffer=new SnapshotBuffer();
  const view=new T.Vector3();
  const pending:InputIntent[]=[];
  const debugNetwork=new URLSearchParams(location.search).get("debug")==="red";
  let room: Room | undefined, prediction: LocalPrediction | undefined;
  let latest:Snapshot | undefined, predicted:Vec3 | undefined;
  const faceCamera=createFaceCamera(), expressions=createExpressionController();
  let voice:VoicePanel|undefined, nextFaceAt=0, facePayload=quantizeFace({gazeX:0,gazeY:0,brow:0,mouth:0,emotion:0});
  let connected=false;
  let previous=performance.now(), budget=0, feedbackEnd=0;
  const matchView=createMatchView((kind,data)=>room?.send(kind,data));
  function feedback(message:string) {
    context.textContent=message; feedbackEnd=performance.now()+650;
  }
  function pause() {
    if (!room || latest?.phase==="appraisal") return;
    controls.enabled=false; controls.clear();
    if (document.pointerLockElement) document.exitPointerLock();
    pauseMenu.hidden=false; hud.hidden=true;
    element("resume").focus();
  }
  const controls=new Controls(canvas,feedback,pause,kind=>{if(connected)room?.send("social",{kind});});
  function resume() {
    if (!room) return;
    controls.enabled=true; pauseMenu.hidden=true; hud.hidden=false;
    canvas.requestPointerLock?.()?.catch(()=>{});
  }
  element("resume").onclick=resume;
  document.addEventListener("pointerlockchange",()=>{
    if (!document.pointerLockElement && controls.enabled) pause();
  });
  element("invite").onclick=async()=>{
    const field=element("invite-status");
    try { await navigator.clipboard.writeText(location.href); field.textContent="¡Invitación copiada!"; }
    catch { field.textContent=location.href; }
  };
  function receive(snapshot:Snapshot) {
    const local=snapshot.actors.find(actor=>actor.id===room?.sessionId);
    if (!local || !prediction) return;
    const first=!latest;
    phone.update(snapshot.district,local.id,snapshot.match?.round,{position:local.position,yaw:controls.yaw});
    latest=snapshot; buffer.push(snapshot,performance.now());
    while (pending.length && pending[0].sequence<=local.acknowledged) pending.shift();
    prediction.syncConstruction(snapshot.match?.houses??[]);
    prediction.reset(local.position,local.velocity.y);
    predicted=local.position;
    if (local.downUntil<=snapshot.tick) {
      for (const input of pending) predicted=prediction.step(input,1/30);
    }
    if (first) { controls.yaw=local.yaw; view.copy(predicted); }
    drawPlots(snapshot.match?.houses??[],BASE_COMPLETE,local.team,snapshot.props.some(p=>p.holder===local.id && p.material),local.position);
    if(snapshot.phase==="appraisal" && room && snapshot.match)casting.reward(room.roomId+"-"+snapshot.match.round);
    drawGuest(snapshot.district ? undefined : snapshot.match);
    drawChoices(snapshot.match?.houses??[],local.team);
    matchView.update(snapshot,local,()=>{
      controls.clear(); controls.enabled=false; if(document.pointerLockElement) document.exitPointerLock();
      hud.hidden=true;pauseMenu.hidden=true;
    },()=>{controls.enabled=true;hud.hidden=false;});
    info.textContent="Sala "+room!.roomId+" · "+snapshot.actors.length+" / 8";
  }
  button.onclick=async()=>{
    social.unlock();district.unlock();
    button.disabled=true; status.textContent="Abriendo la tranquera…";
    try {
      prediction ??= await LocalPrediction.create();
      const ws=location.protocol==="https:"?"wss:":"ws:";
      const port=import.meta.env.VITE_SERVER_PORT ?? "2567";
      const endpoint=location.protocol==="https:" ? "wss://"+location.host+"/salas" : ws+"//"+location.hostname+":"+port;
      const client=new Client(endpoint);
      const query=new URL(location.href);
      const code=query.searchParams.get("sala");
      const options={ protocol:PROTOCOL_VERSION, character:casting.value,outfit:casting.outfit, name:element<HTMLInputElement>("nickname").value.trim() };
      room=code ? await client.joinById(code.toUpperCase(),options) : await client.joinOrCreate("barrio",options);
      query.searchParams.set("sala",room.roomId); history.replaceState(null,"",query);
      element("invite-code").textContent="Invitá a tu pareja con el código "+room.roomId+".";
      voice=new VoicePanel(room,debugNetwork);
      room.onMessage<Snapshot>("snapshot",receive);
      room.onMessage<Clue>("clue-note",clue=>phone.note(clue));
      room.onMessage<SocialEvent>("social",event=>{
        social.receive(event);population.signal(event);
        if(event.actorId===room?.sessionId && ["gesture","cry","laugh"].includes(event.kind))selfieUntil=performance.now()+1200;
      });
      room.onMessage<string>("notice",message=>feedback(message));
      connected=true;
      room.onDrop(()=>{voice?.suspend();connected=false;budget=0;pending.length=0;controls.clear();feedback("Se cortó la conexión. Volviendo al barrio…");});
      room.onReconnect(()=>{voice?.reconnect();connected=true;budget=0;feedback("¡Volviste!");});
      room.onLeave(()=>{
        voice?.dispose();faceCamera.dispose();phone.update(undefined,"");connected=false;
        controls.clear(); controls.enabled=false;
        for(const id of ["lobby","match-hud","appraisal"]) element(id).hidden=true;
        hud.hidden=true; info.hidden=true; pauseMenu.hidden=true; welcome.hidden=false;
        status.textContent="Se cerró la sala. Actualizá para volver a entrar.";
        if(document.pointerLockElement) document.exitPointerLock();
      });
      welcome.hidden=true; info.hidden=false;
      controls.enabled=true; hud.hidden=false;
    } catch {
      status.textContent="No pudimos entrar. Revisá el código, la conexión y si queda lugar.";
      button.disabled=false;
    }
  };
  function resize() {
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    camera.aspect=window.innerWidth/window.innerHeight; camera.updateProjectionMatrix();
  }
  window.addEventListener("resize",resize); resize();
  window.addEventListener("pagehide",()=>{ social.dispose();district.dispose();voice?.dispose();faceCamera.dispose(); if(room) void room.leave(); });
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.1,(now-previous)/1000); previous=now;
    const actor=latest?.actors.find(item=>item.id===room?.sessionId);
    if (room && latest && actor && predicted && prediction) {
      const microphone=voice?.frame(latest,{...actor,yaw:controls.yaw})??0;
      const face=expressions.update(controls.face,actor,latest,controls.keys.has("KeyQ")||controls.keys.has("KeyE"),microphone,faceCamera.sample(),now);
      if(now>=nextFaceAt){facePayload=quantizeFace(face);nextFaceAt=now+1000/12;}
      if (connected) budget+=dt;
      while(budget>=1/30) {
        budget-=1/30;
        const input=controls.next(); input.face=facePayload;room.send("input",input); pending.push(input);
        if (pending.length>90) pending.shift();
        if (actor.downUntil<=latest.tick) predicted=prediction.step(input,1/30);
      }
      const state=buffer.sample(now)!;
      view.lerp(predicted,1-Math.exp(-dt*22));
      const own={...actor,position:view,yaw:controls.yaw,face};
      const selfie=controls.keys.has("KeyQ")||now<selfieUntil;
      social.update(now);
      population.update(state,own,selfie,now/1000);
      if(debugNetwork) Object.assign(window,{vecinosNetwork:{
        selfId:actor.id,rendered:{x:view.x,y:view.y,z:view.z},players:Object.fromEntries(state.actors.map(a=>[a.id,{...a.position}])),
        tick:latest.tick,acknowledged:actor.acknowledged,faces:Object.fromEntries(state.actors.map(a=>[a.id,{...a.face}])),
      }});
      const down=actor.downUntil>latest.tick;
      if (selfie) {
        camera.position.set(view.x-Math.sin(controls.yaw)*2.4,view.y+1.8,view.z-Math.cos(controls.yaw)*2.4);
        camera.lookAt(view.x,view.y+1.42,view.z);
      } else {
        camera.position.set(view.x,view.y+(down?.67:1.62),view.z);
        camera.rotation.set(controls.pitch,controls.yaw,down?.37:0);
      }
      const districtHint=district.frame(latest,own,now,dt),shopHint=shop(latest,own,now,dt);
      inspect(latest.phase==="appraisal",now,latest.tick,camera);
      weather(latest.phase,latest.match?.houses??[],camera,dt,latest.district?.event?.id);
      const charge=element<HTMLProgressElement>("charge");
      charge.hidden=!controls.charging || !latest.props.some(prop=>prop.holder===own.id || prop.partner===own.id);
      if (controls.charging) charge.value=Math.min(1,(now-controls.chargedAt)/1000);
      if (now>feedbackEnd) {
        const carried=latest.props.find(prop=>prop.holder===own.id);
        const nearby=population.closest(own,latest.props);
        const goal=matchView.objective(latest,own,carried);
        context.textContent=down?"¡Qué porrazo! Ya te levantás.":districtHint?districtHint:shopHint?shopHint:goal?goal:carried?"Tenés "+(carried.material??(carried.item?neighborhoodItems[carried.item].name:propNames[carried.kind]))+" · Mantené clic derecho y soltá para revolear":
          nearby && nearby.distance<1.7?"Clic para agarrar "+(nearby.prop.material??(nearby.prop.item?neighborhoodItems[nearby.prop.item].name:propNames[nearby.prop.kind])):"Acercate a los materiales de la rotonda";
      }
    }
    casting.frame(!welcome.hidden,now);
    renderer.render(scene,camera);
  });
  button.disabled=false; status.textContent="";
}
try {
  if (matchMedia("(pointer: coarse) and (max-width: 850px)").matches) {
    status.textContent="Para jugar necesitás una computadora con teclado y mouse.";
  } else boot();
} catch {
  status.textContent="El barrio necesita WebGL 2. Activá la aceleración gráfica o probá con otro navegador de escritorio.";
}






















