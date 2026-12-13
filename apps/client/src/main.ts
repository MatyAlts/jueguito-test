/// <reference types="vite/client" />
import { createHighlights } from "./highlights/index";
import {createSettings,keyText} from "./feel/settings";
import { Profile } from "../../../packages/shared/src/profile";
import type { Feat } from "../../../packages/shared/src/content/wardrobe";
import { createWardrobe, createAchievementToasts } from "./wardrobe-ui";
import { createEmoteWheel } from "./emote-wheel";
import {createTutorial} from "./feel/tutorial";
import {applyViewSettings,roomFailure} from "./feel/view";
import {createSoundscape} from "./feel/soundscape";
import {createGait} from "./feel/gait";
import "./feel/style.css";
import {builtinMaps} from "../../../packages/shared/src/maps";
import {validateMap} from "../../../packages/shared/src/map-validation";
import {NeighborhoodLayout} from "../../../packages/shared/src/layout";
import type {BarrioMap} from "../../../packages/shared/src/workshop";
import {createEditor} from "./workshop/editor";
import {createRoomPanel} from "./room-panel";
import { neighborhoodItems } from "../../../packages/shared/src/content/props";

import * as T from "three";
import { Client, type Room } from "@colyseus/sdk";
import { PROTOCOL_VERSION, type ActorState, type InputIntent, type Snapshot, type Vec3, type ZapEvent } from "../../../packages/shared/src/protocol";
import { BASE_COMPLETE } from "../../../packages/shared/src/content/building";
import { quantizeFace } from "../../../packages/shared/src/media";
import { VoicePanel } from "./voice/panel";
import { createFaceCamera } from "./face-camera";
import { createExpressionController } from "./expressions";
import { createCasting } from "./casting";
import { createGuest } from "./guest";
import { createSiteChoices } from "./site-choices";
import {createDeliveryZone} from "./delivery-zone";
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
import { createExtras } from "./extras";
import { TASER } from "../../../packages/shared/src/content/roulette";
import { createPopulation, propNames } from "./population";
import { LocalPrediction } from "./prediction";
import { SnapshotBuffer } from "./snapshots";
import { createNeighborhood } from "./world";
import { createRenderProbe } from "./performance";
import { createWarmup } from "./warmup";
import { createAutoQuality } from "./feel/auto-quality";
import { SnapshotAssembler } from "../../../packages/shared/src/snapshot-delta";
import "../../../design-system/tokens.css";
import "./style.css";
import "./ui.css";
import {createHand} from "./hand";
import {createMaterialMarkers,planMarkers} from "./material-markers";
import {createPlacing} from "./placing";
import {createFullscreen} from "./fullscreen";
import {movement} from "../../../packages/shared/src/content/movement";
import {nextBaseStage} from "../../../packages/shared/src/content/building";

function element<E extends HTMLElement>(id:string) { return document.getElementById(id) as E; }
const canvas=element<HTMLCanvasElement>("world");
const button=element<HTMLButtonElement>("enter");
const status=element("status"), welcome=element("welcome"), hud=element("walk");
const context=element("context"), info=element("room-info"), pauseMenu=element("pause");

function boot() {
  const settings=createSettings();
  // El suavizado de bordes solo se elige al crear el renderizador: en calidad Baja va apagado.
  const renderer=new T.WebGLRenderer({canvas,antialias:settings.value.quality!=="low",powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
  // Revisar el log de cada shader frena el cuadro hasta que termina de compilar: solo en desarrollo.
  renderer.debug.checkShaderErrors=import.meta.env.DEV;
  let activeLayout=new NeighborhoodLayout(builtinMaps[0]);
  const scene=createNeighborhood(activeLayout);
  let staticMeshes=scene.children.filter(n=>n instanceof T.Mesh),mapKey=JSON.stringify(builtinMaps[0]);
  const layout=()=>activeLayout;
  const tutorial=createTutorial(settings),sounds=createSoundscape(settings);
  const calm=()=>settings.value.calm;
  const population=createPopulation(scene,calm);
  const drawHand=createHand(settings),markers=createMaterialMarkers(),placing=createPlacing();
  const effectsVolume=()=>settings.value.master*settings.value.effects*(voice?.speaking ? .28 : 1);
  const social=createSocialCues(scene,effectsVolume),district=createDistrictScene(scene,effectsVolume,sounds.announce),phone=createDistrictPanel(effectsVolume);
  let selfieUntil=0;
  const drawPlots=createPlots(scene,layout,calm);
  const shop=createStore(scene,layout,calm), extras=createExtras(scene,layout,calm);
  const weather=createLighting(scene,layout,settings.value.quality==="low"), inspect=createInspection(scene,layout);
  const drawGuest=createGuest(scene);
  const drawChoices=createSiteChoices(scene,layout),deliveryZone=createDeliveryZone(scene);
  drawPlots([],BASE_COMPLETE,-1); drawChoices([],-1);
  const camera=new T.PerspectiveCamera(54,1,.08,170);
  scene.add(camera);
  applyViewSettings(settings,renderer,camera,scene);
  let storage:Storage|undefined;
  try{storage=localStorage;}catch{/* Sin almacenamiento: el perfil dura la sesión. */}
  const profile=new Profile(storage);
  const casting=createCasting(camera,profile);
  let wardrobeOpen=false;
  const wardrobe=createWardrobe(profile,{changed:()=>casting.refresh(),preview:id=>casting.preview(id),open:on=>{wardrobeOpen=on;}});
  const toasts=createAchievementToasts();
  const emoteWheel=createEmoteWheel(()=>keyText(settings.value.keys.KeyB));
  const measureRender=createRenderProbe(renderer,scene,camera);
  const warmup=createWarmup(renderer,scene,camera,()=>highlights.warm());
  camera.rotation.order="YXZ";
  camera.position.set(23,18,35); camera.lookAt(-4,.7,2);
  const buffer=new SnapshotBuffer();
  const view=new T.Vector3(), gait=createGait();
  // ODD-08: el propio vecino se dibuja entre el paso anterior y el último de la simulación (30 por segundo),
  // y las correcciones del servidor se absorben de a poco en vez de dar un tirón.
  const stepFrom=new T.Vector3(), stepTo=new T.Vector3(), correction=new T.Vector3(), blended=new T.Vector3();
  let ownVelocity={x:0,y:0,z:0};
  const pending:InputIntent[]=[];
  const debugNetwork=new URLSearchParams(location.search).get("debug")==="red";
  let room: Room | undefined, prediction: LocalPrediction | undefined;
  let latest:Snapshot | undefined, predicted:Vec3 | undefined;
  const faceCamera=createFaceCamera(), expressions=createExpressionController();
  let roomPanel:ReturnType<typeof createRoomPanel>|undefined;
  let voice:VoicePanel|undefined, nextFaceAt=0, facePayload=quantizeFace({gazeX:0,gazeY:0,brow:0,mouth:0,emotion:0});
  let connected=false;
  let previous=performance.now(), budget=0, feedbackEnd=0, lastFrame=0;
  const autoQuality=createAutoQuality(renderer,settings);
  const matchView=createMatchView((kind,data)=>room?.send(kind,data),layout);
  function feedback(message:string,milliseconds=650) {
    context.textContent=message; feedbackEnd=performance.now()+milliseconds;
  }
  let pausedAt=0, leaving=false;
  function confirmLeave(asking:boolean) {
    element("pause-main").hidden=asking; element("pause-confirm").hidden=!asking;
    element(asking?"stay":"resume").focus();
  }
  function waitingHint(snapshot:Snapshot,own:ActorState) {
    const house=snapshot.match?.houses.find(h=>h.team===own.team);
    if(!house || snapshot.phase==="lobby")return snapshot.hostId===room?.sessionId
      ?"Para construir, empezá la partida arriba a la derecha":"La obra arranca cuando empiece la partida";
    const stage=nextBaseStage(house.built);
    if(!stage)return "Casa lista · Sumá ambientes o tocá la campana";
    const dock=activeLayout.dock(own.team);
    return "Buscá "+stage.material+" en tu corralón · "+Math.ceil(Math.hypot(own.position.x-dock.x,own.position.z-dock.z))+" m";
  }
  function pause() {
    if (!room || latest?.phase==="appraisal") return;
    controls.enabled=false; controls.clear();
    if (document.pointerLockElement) document.exitPointerLock();
    pauseMenu.hidden=false; hud.hidden=true; element("item-card").hidden=true;
    pausedAt=performance.now(); confirmLeave(false);
  }
  const controls=new Controls(canvas,feedback,pause,kind=>{if(connected)room?.send("social",{kind});},settings);
  controls.emotes={open:()=>emoteWheel.open(profile.wheel),choose:i=>emoteWheel.choose(i),hide:()=>emoteWheel.hide(),
    get size(){return emoteWheel.size;},send:i=>{const id=emoteWheel.emote(i);if(id&&connected)room?.send("emote",{id});}};
  function resume() {
    if (!room) return;
    controls.enabled=true; pauseMenu.hidden=true; hud.hidden=false;
    canvas.requestPointerLock?.()?.catch(()=>{});
  }
  element("resume").onclick=resume;
  createFullscreen(resume);
  // Barrita de aguante (ODD-09): se ve solo cuando no está lleno.
  const staminaBar=element("stamina"),staminaFill=element("stamina-fill"),staminaLabel=element("stamina-label"),staminaKey=element("stamina-key");
  let carryHintAt=0;
  function drawStamina(stamina:{stamina:number;winded:boolean},runKey:string,now:number,carrying:boolean,wantsRun:boolean){
    const full=stamina.stamina>=movement.stamina-.01 && !stamina.winded;
    staminaBar.hidden=full;
    if(full)return;
    staminaFill.style.width=(100*stamina.stamina/movement.stamina).toFixed(1)+"%";
    staminaBar.dataset.state=stamina.winded?"winded":"";
    staminaLabel.textContent=stamina.winded?"Sin aire":"Correr";
    staminaKey.textContent=runKey;
    if(carrying && wantsRun && now>carryHintAt){carryHintAt=now+4000;feedback("Con algo en la mano se camina",1400);}
  }
  // El taser va por un mensaje aparte: no viaja en cada paquete de movimiento.
  window.addEventListener("keydown",event=>{
    if(event.repeat || !controls.enabled || settings.key(event.code)!=="KeyF")return;
    if(document.querySelector("dialog[open]") || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)return;
    if(connected)room?.send("taser",{});
  });
  const taserHud=element("taser"), knockout=element("knockout");
  function flash(){
    if(settings.value.calm)return;
    knockout.classList.remove("zapped");void knockout.offsetWidth;knockout.classList.add("zapped");
  }
  function drawTaser(snapshot:Snapshot,own:ActorState){
    const gun=snapshot.shop?.tasers?.[own.id];
    taserHud.hidden=!gun || snapshot.phase==="appraisal";
    if(gun){
      const wait=Math.max(0,Math.ceil((gun.readyAt-snapshot.tick)/30));
      taserHud.dataset.ready=String(wait===0);
      element("taser-uses").textContent=gun.uses+(gun.uses===1?" uso":" usos");
      element("taser-state").textContent=wait?"Recargando "+Math.floor(wait/60)+":"+String(wait%60).padStart(2,"0"):"Listo · tecla "+keyText(settings.value.keys.KeyF);
      element<HTMLProgressElement>("taser-charge").value=wait?1-wait/TASER.rechargeSeconds:1;
    }
    const left=(own.downUntil-snapshot.tick)/30;
    knockout.hidden=left<=3;
    if(left>3)element("knockout-time").textContent=String(Math.ceil(left));
  }
  element("leave").onclick=()=>confirmLeave(true);
  element("stay").onclick=()=>{confirmLeave(false);element("leave").focus();};
  element("leave-yes").onclick=async()=>{
    leaving=true;
    // Si la conexión está caída, la salida no espera al servidor.
    await Promise.race([room?.leave(),new Promise(done=>setTimeout(done,1500))]).catch(()=>{});
    const url=new URL(location.href);
    for(const key of ["sala","mapa","municipio"])url.searchParams.delete(key);
    location.assign(url);
  };
  // Con el menú abierto, la tecla de pausa vuelve un paso. Se atiende antes que los controles del juego.
  window.addEventListener("keydown",event=>{
    if(pauseMenu.hidden || event.repeat || settings.key(event.code)!=="Escape")return;
    if(document.querySelector("dialog[open]") || document.body.dataset.cameraMode)return;
    event.preventDefault();event.stopImmediatePropagation();
    // El mismo Esc que soltó el mouse no tiene que cerrar el menú recién abierto.
    if(performance.now()-pausedAt<250)return;
    if(!element("pause-confirm").hidden){confirmLeave(false);return;}
    resume();feedback("Hacé clic para volver a mirar");
  },true);
  document.addEventListener("pointerlockchange",()=>{
    if (!document.pointerLockElement && controls.enabled) pause();
  });
  element("invite").onclick=async()=>{
    const field=element("invite-status");
    try { await navigator.clipboard.writeText(location.href); field.textContent="¡Invitación copiada!"; }
    catch { field.textContent=location.href; }
  };
  const highlights=createHighlights(canvas,camera,renderer,scene,layout,(state,actor,time,instant)=>{
    population.update(state,actor,true,time);
    drawPlots(state.match?.houses??[],BASE_COMPLETE,actor.team,false,actor.position,instant);
  },pause);
  function receive(snapshot:Snapshot) {
    const local=snapshot.actors.find(actor=>actor.id===room?.sessionId);
    if (!local || !prediction) return;
    highlights.receive(snapshot,performance.now());
    const first=!latest;
    tutorial.update(snapshot,local,activeLayout);sounds.update(snapshot,local,activeLayout);
    phone.update(snapshot.district,local.id,snapshot.match?.round,{position:local.position,yaw:controls.yaw});
    roomPanel?.update(snapshot);
    latest=snapshot; buffer.push(snapshot,performance.now());
    while (pending.length && pending[0].sequence<=local.acknowledged) pending.shift();
    prediction.syncConstruction(snapshot.match?.houses??[]);
    const alpha=Math.min(1,budget*30), shownBefore=blended.lerpVectors(stepFrom,stepTo,alpha).clone();
    prediction.reset(local.position,local.velocity,local);
    predicted=local.position;
    let from=local.position;
    if (local.downUntil<=snapshot.tick) {
      for (const input of pending) { from=predicted; predicted=prediction.step(input,1/30); }
    }
    ownVelocity=local.downUntil<=snapshot.tick?prediction.velocity():local.velocity;
    stepFrom.set(from.x,from.y,from.z); stepTo.set(predicted.x,predicted.y,predicted.z);
    if (first) { controls.yaw=local.yaw; view.copy(predicted); stepFrom.copy(stepTo); correction.set(0,0,0); }
    else {
      correction.add(shownBefore.sub(blended.lerpVectors(stepFrom,stepTo,alpha)));
      // Un salto grande (reaparecer, quedar inconsciente) no se suaviza: se ve directo.
      if (correction.lengthSq()>4) correction.set(0,0,0);
    }
    drawPlots(snapshot.match?.houses??[],BASE_COMPLETE,local.team,snapshot.props.some(p=>p.holder===local.id && p.material),local.position);
    if(snapshot.phase!=="appraisal")toasts.reset();
    drawGuest(snapshot.district ? undefined : snapshot.match);
    drawChoices(snapshot.match?.houses??[],local.team,snapshot.props.some(p=>p.holder===local.id && p.material));
    drawHand(snapshot,local,controls.charging,activeLayout);
    matchView.update(snapshot,local,()=>{
      controls.clear(); controls.enabled=false; if(document.pointerLockElement) document.exitPointerLock();
      hud.hidden=true;pauseMenu.hidden=true;
    },()=>{controls.enabled=true;hud.hidden=false;});
    info.textContent="Sala "+room!.roomId+" · "+snapshot.actors.length+" / 8"+(activeLayout.map?" · "+activeLayout.map.name:"");
    element("pause-title").textContent=activeLayout.map?.name??"El barrio";
  }
  const backendPort=import.meta.env.VITE_SERVER_PORT??"2567";
  const api=import.meta.env.PROD?location.origin:location.protocol==="https:"?location.origin+"/salas":"http://"+location.hostname+":"+backendPort;
  let chosen: BarrioMap|undefined,chosenCode="";
  async function applyMap(map:BarrioMap){
    const key=JSON.stringify(map);
    if(key===mapKey && prediction)return;
    const newPrediction=await LocalPrediction.create(map);
    if(mapKey!==key){
      activeLayout=new NeighborhoodLayout(map);
      canvas.setAttribute('aria-label','Vista de '+map.name);
      const base=createNeighborhood(activeLayout);
      for(const mesh of staticMeshes){
        mesh.removeFromParent();mesh.geometry.dispose();
        for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){
          if("map" in material && material.map instanceof T.Texture)material.map.dispose();
          material.dispose();
        }
      }
      staticMeshes=base.children.filter(n=>n instanceof T.Mesh);
      scene.add(...staticMeshes);mapKey=key;
    }
    prediction?.dispose();prediction=newPrediction;pending.length=0;predicted=undefined;
  }
  const editor=createEditor(api,(map,code)=>{
    chosen=map;chosenCode=code;
    try{sessionStorage.setItem("vecinos.plano-prueba",JSON.stringify({map,code}));element("return-editor").hidden=false;}catch{/* The room remains playable without browser storage. */}
    const url=new URL(location.href);url.searchParams.delete("sala");if(code)url.searchParams.set("mapa",code);else url.searchParams.delete("mapa");
    history.replaceState(null,"",url);button.click();
  });
  element("return-editor").onclick=()=>{
    const url=new URL(location.href);url.searchParams.delete("sala");url.searchParams.delete("mapa");url.searchParams.set("municipio","1");location.assign(url);
  };
  const resumed=new URL(location.href);
  if(resumed.searchParams.has("municipio")){
    try{const previous=JSON.parse(sessionStorage.getItem("vecinos.plano-prueba")??"null");if(previous)editor.resume(previous.map,previous.code??"");}catch{/* An expired draft can be reopened from a file. */}
    resumed.searchParams.delete("municipio");history.replaceState(null,"",resumed);
  }
  button.onclick=async()=>{
    social.unlock();district.unlock();sounds.unlock();
    button.disabled=true; status.textContent="Abriendo la tranquera…";
    try {
      await applyMap(chosen??builtinMaps[0]);
      const ws=location.protocol==="https:"?"wss:":"ws:";
      const endpoint=ws+api.slice(location.protocol.length);
      const client=new Client(endpoint);
      const query=new URL(location.href);
      const code=query.searchParams.get("sala");
      const options={ protocol:PROTOCOL_VERSION, character:casting.value,equipment:profile.equipped, name:element<HTMLInputElement>("nickname").value.trim() };
      room=code ? await client.joinById(code.toUpperCase(),options) : chosen ? await client.create("barrio",{...options,...(chosenCode?{mapCode:chosenCode}:{map:chosen})}) : await client.joinOrCreate("barrio",options);
      query.searchParams.set("sala",room.roomId); history.replaceState(null,"",query);
      const roomCode=document.createElement("b");roomCode.textContent=room.roomId;
      element("invite-code").replaceChildren("Código de sala ",roomCode);
      voice=new VoicePanel(room,debugNetwork,layout,settings);
      room.onMessage<BarrioMap>("map",data=>{void applyMap(validateMap(data)).catch(()=>feedback("No pudimos abrir el plano de esta sala."));});
      room.send("map-request",{});
      roomPanel=createRoomPanel(room,debugNetwork);
      // Las fotos parciales se completan al llegar, en orden; hasta la primera completa no hay base.
      const assembler=new SnapshotAssembler();
      room.onMessage<Snapshot>("snapshot",s=>{const whole=assembler.accept(s);if(whole)roomPanel?.schedule(()=>receive(whole),true);});
      room.onMessage<Clue>("clue-note",clue=>phone.note(clue));
      room.onMessage<SocialEvent>("social",event=>{
        social.receive(event);population.signal(event);if(["cry","laugh","gesture"].includes(event.kind))sounds.announce(event.text,event.position);
        if(event.actorId===room?.sessionId && ["gesture","cry","laugh"].includes(event.kind))selfieUntil=performance.now()+1200;
      });
      room.onMessage<string>("notice",message=>{
        placing.notice(message,Boolean(latest?.actors.find(a=>a.id===room?.sessionId)?.placing)||message.startsWith("✓"));
        feedback(message,message.length>60?4200:2500);
      });
      room.onMessage<Feat>("feat",feat=>{
        const result=profile.apply(feat);
        toasts.show(feat,result.awards,profile.coins);
        if(result.awards.length)sounds.play("achievement");
        wardrobe.unlocked(result.awards.flatMap(award=>award.unlocked));
      });
      room.onMessage<ZapEvent>("zap",event=>{extras.zap(event);sounds.play("zap",event.to);if(event.target===room?.sessionId)flash();});
      connected=true;
      room.onDrop(()=>{roomPanel?.suspend();voice?.suspend();connected=false;budget=0;pending.length=0;controls.clear();feedback("Se cortó la conexión. Volviendo al barrio…");});
      room.onReconnect(()=>{roomPanel?.resume();voice?.reconnect();connected=true;budget=0;feedback("¡Volviste!");});
      room.onLeave((code)=>{
        if(leaving)return;
        roomPanel?.dispose();
        tutorial.hide();sounds.dispose();voice?.dispose();faceCamera.dispose();phone.update(undefined,"");connected=false;
        controls.clear(); controls.enabled=false;
        for(const id of ["lobby","match-hud","appraisal","item-card","taser","knockout"]) element(id).hidden=true;
        markers.clear();
        hud.hidden=true; info.hidden=true; pauseMenu.hidden=true; welcome.hidden=false;
        status.textContent=code===4004?"La sala votó tu salida.":"Se cerró la sala. Actualizá para volver a entrar.";
        if(document.pointerLockElement) document.exitPointerLock();
      });
      welcome.hidden=true; info.hidden=false;
      controls.enabled=true; hud.hidden=false;
    } catch(error) {
      status.textContent=roomFailure(error);
      button.disabled=false;
    }
  };
  function resize() {
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    camera.aspect=window.innerWidth/window.innerHeight; camera.updateProjectionMatrix();
  }
  window.addEventListener("resize",resize); resize();
  window.addEventListener("pagehide",()=>{ highlights.dispose();social.dispose();district.dispose();sounds.dispose();voice?.dispose();faceCamera.dispose(); if(room) void room.leave(); });
  renderer.setAnimationLoop(now=>{
    // Tope de cuadros: 60 en la partida y 30 en el menú. Las pantallas de 120/144 Hz dibujaban el doble
    // o el triple sin que se note, y el menú redibujaba el barrio entero detrás de una pantalla quieta.
    const step=1000/(room?60:30), elapsed=now-lastFrame;
    if(elapsed<step-1)return;
    if(room && lastFrame)autoQuality.frame(elapsed,step);
    // Lo que sobra pasa al cuadro siguiente: en 144 Hz alterna cuadros y el promedio queda en 60.
    lastFrame=elapsed>step*3?now:now-elapsed%step;
    const dt=Math.min(.1,(now-previous)/1000); previous=now;
    const actor=latest?.actors.find(item=>item.id===room?.sessionId);
    if (room && latest && actor && predicted && prediction) {
      const microphone=voice?.frame(latest,{...actor,yaw:controls.yaw})??0;
      const face=expressions.update(controls.face,actor,latest,controls.keys.has("KeyQ")||controls.keys.has("KeyE"),microphone,faceCamera.sample(),now);
      if(now>=nextFaceAt){facePayload=quantizeFace(face);nextFaceAt=now+1000/12;}
      if (connected) budget+=dt;
      while(budget>=1/30) {
        budget-=1/30;
        const input=controls.next();sounds.action(input); input.face=facePayload;
        // Cargando algo se camina (ODD-09): no se pide correr, así la predicción coincide con el servidor.
        if(input.sprint && latest.props.some(p=>p.holder===actor.id || p.partner===actor.id)) input.sprint=false;roomPanel?.schedule(()=>room?.send("input",input),false); pending.push(input);
        if (pending.length>90) pending.shift();
        if (actor.downUntil<=latest.tick) {
          stepFrom.copy(stepTo); predicted=prediction.step(input,1/30); stepTo.set(predicted.x,predicted.y,predicted.z);
          ownVelocity=prediction.velocity();
        }
      }
      const state=buffer.sample(now)!;
      correction.multiplyScalar(Math.exp(-dt*10));
      view.lerpVectors(stepFrom,stepTo,Math.min(1,budget*30)).add(correction);
      const own={...actor,position:view,velocity:actor.downUntil<=latest.tick?ownVelocity:actor.velocity,yaw:controls.yaw,face};
      sounds.frame(own,voice?.speaking??false);
      // Con un emote en curso la cámara se aleja para que te veas.
      const selfie=controls.keys.has("KeyQ")||now<selfieUntil||Boolean(actor.emote);
      social.update(now);
      population.update(state,own,selfie,now/1000);
      if(debugNetwork) Object.assign(window,{vecinosNetwork:{
        selfId:actor.id,rendered:{x:view.x,y:view.y,z:view.z},players:Object.fromEntries(state.actors.map(a=>[a.id,{...a.position}])),
        fov:camera.fov,pixelRatio:renderer.getPixelRatio(),yaw:own.yaw,pitch:controls.pitch,audio:sounds.stats(),mapName:activeLayout.map?.name,tick:latest.tick,acknowledged:actor.acknowledged,faces:Object.fromEntries(state.actors.map(a=>[a.id,{...a.face}])),
      }});
      const down=actor.downUntil>latest.tick;
      const sway=gait.frame(view,dt,down||settings.value.calm);
      if (selfie) {
        // Con un emote la cámara se aleja más: se ve el cuerpo entero bailando.
        const back=actor.emote?4.4:2.4, rise=actor.emote?1.55:1.8, aim=actor.emote?1.0:1.42;
        camera.position.set(view.x-Math.sin(controls.yaw)*back,view.y+rise,view.z-Math.cos(controls.yaw)*back);
        camera.lookAt(view.x,view.y+aim,view.z);
      } else {
        camera.position.set(view.x+sway.side*Math.cos(controls.yaw),view.y+(down&&!settings.value.calm?.67:1.62)+sway.lift,view.z-sway.side*Math.sin(controls.yaw));
        camera.rotation.set(controls.pitch+sway.nod,controls.yaw,down&&!settings.value.calm?.37:sway.roll);
      }
      const districtHint=district.frame(latest,own,now,dt),shopHint=shop(latest,own,now,dt),eggHint=extras.frame(latest,own,now);
      drawTaser(latest,actor);
      drawPlots.frame(now/1000);
      deliveryZone.frame(latest,own,activeLayout,now/1000,calm());
      if(pauseMenu.hidden && !selfie)markers.frame(planMarkers(latest,own,activeLayout),camera);
      else{markers.clear();element("item-card").hidden=true;}
      placing.frame({...state,tick:latest.tick},actor,camera,now,!pauseMenu.hidden||selfie);
      const carrying=latest.props.some(p=>p.holder===actor.id || p.partner===actor.id);
      drawStamina(actor.downUntil<=latest.tick?prediction.stamina():{stamina:actor.stamina??movement.stamina,winded:actor.winded??false},
        keyText(settings.value.keys.ShiftLeft),now,carrying,controls.keys.has("ShiftLeft"));
      inspect(latest.phase==="appraisal",now,latest.tick,camera);
      weather(latest.phase,latest.match?.houses??[],camera,dt,latest.district?.event?.id,settings.value.calm,latest.match?.options?.sky);
      const charge=element<HTMLProgressElement>("charge");
      charge.hidden=!controls.charging || !latest.props.some(prop=>prop.holder===own.id || prop.partner===own.id);
      if (controls.charging) charge.value=Math.min(1,(now-controls.chargedAt)/1000);
      if (now>feedbackEnd) {
        const carried=latest.props.find(prop=>prop.holder===own.id);
        const nearby=population.closest(own,latest.props);
        const goal=matchView.objective(latest,own,carried);
        context.textContent=down?(actor.downUntil-latest.tick>90?"Estás inconsciente":"¡Qué porrazo! Ya te levantás."):districtHint?districtHint:shopHint?shopHint:eggHint?eggHint:goal?goal:carried?"Tenés "+(carried.material??(carried.item?neighborhoodItems[carried.item].name:propNames[carried.kind]))+" · Mantené clic derecho y soltá para revolear":
          nearby && nearby.distance<1.7?"Clic para agarrar "+(nearby.prop.material??(nearby.prop.item?neighborhoodItems[nearby.prop.item].name:propNames[nearby.prop.kind])):waitingHint(latest,own);
      }
    }
    casting.frame(!welcome.hidden||wardrobeOpen,now,wardrobe.stage());
    warmup(now);
    renderer.render(scene,highlights.frame(now));
    highlights.afterRender();
    measureRender(latest);
  });
  const sharedCode=new URL(location.href).searchParams.get("mapa");
  if(sharedCode){
    editor.openCode(sharedCode).then(map=>{chosen=map;chosenCode=sharedCode;status.textContent="Barrio: "+map.name;button.disabled=false;})
      .catch(error=>{status.textContent=error instanceof Error?error.message:"No encontramos ese barrio.";});
  }else{button.disabled=false;status.textContent="";}
}
try {
  if (matchMedia("(pointer: coarse) and (max-width: 850px)").matches) {
    for(const item of welcome.querySelectorAll("select, label, details, input, button"))(item as HTMLElement).hidden=true;
    status.textContent="Para jugar necesitás una computadora con teclado y mouse. Abrí este mismo link desde el escritorio.";
  } else boot();
} catch {
  status.textContent="El barrio necesita WebGL 2. Activá la aceleración gráfica o probá con otro navegador de escritorio.";
}

























