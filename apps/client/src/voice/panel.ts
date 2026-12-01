import {keyText,type GameSettings} from "../feel/settings";
import {defaultLayout} from "../mapped-layer";
import type {Room} from "@colyseus/sdk";
import type {ActorState,Snapshot} from "../../../../packages/shared/src/protocol";
import {MeshVoice} from "./mesh";

function el<E extends HTMLElement>(id:string){return document.getElementById(id) as E;}
export class VoicePanel {
  private readonly mesh:MeshVoice;
  private readonly abort=new AbortController();
  private readonly devices=el<HTMLSelectElement>("voice-device");
  private readonly ptt=el<HTMLInputElement>("voice-ptt");
  private readonly status=el("voice-state");
  private readonly peerKey=new Map<string,HTMLElement>();
  private keyDown=false;
  private latch=false;
  private readonly mute=el<HTMLButtonElement>("voice-mute");
  private readonly start=el<HTMLButtonElement>("voice-start");
  private readonly stop=el<HTMLButtonElement>("voice-stop");
  private readonly meter=el<HTMLMeterElement>("voice-meter");
  constructor(room:Room,private readonly debug:boolean,layout=defaultLayout,private readonly settings?:GameSettings){
    this.mesh=new MeshVoice(room,text=>{this.status.textContent=text;},layout);
    const config={signal:this.abort.signal};
    el("voice").hidden=false;
    el("voice-options").addEventListener("click",()=>{
      const options=el("voice-settings");options.hidden=!options.hidden;
      el("voice-options").setAttribute("aria-expanded",String(!options.hidden));
    },config);
    const enable=async()=>{
      this.start.disabled=true;
      try{
        await this.mesh.start(this.devices.value);await this.refreshDevices();
        this.status.textContent="Micrófono encendido";this.applyMute();
      }catch(error){
        this.status.textContent=error instanceof DOMException&&error.name==="NotAllowedError"
          ?"Micrófono sin permiso. Mantené Q y hacé clic para abrir las señales. Elegí con el mouse y soltá Q.":"No se pudo abrir el micrófono. Usá HTTPS o localhost y revisá el dispositivo.";
      }finally{this.start.disabled=false;this.sync();}
    };
    this.start.addEventListener("click",enable,config);
    this.devices.addEventListener("change",()=>{if(this.mesh.active)void enable();},config);
    this.stop.addEventListener("click",()=>this.disconnect(),config);
    this.ptt.addEventListener("change",()=>{this.latch=false;this.applyMute();},config);
    this.mute.addEventListener("click",()=>{this.latch=!this.latch;this.applyMute();},config);
    window.addEventListener("keydown",e=>{
      if(document.querySelector("dialog[open]")||e.code!==(settings?.value.keys.KeyV??"KeyV")||e.repeat||!this.mesh.active||e.target instanceof HTMLInputElement&&e.target.type==="text")return;
      e.preventDefault();this.keyDown=true;if(!this.ptt.checked)this.latch=!this.latch;this.applyMute();
    },config);
    window.addEventListener("keyup",e=>{if(e.code===(settings?.value.keys.KeyV??"KeyV")){this.keyDown=false;this.applyMute();}},config);
    window.addEventListener("blur",()=>{this.keyDown=false;this.applyMute();},config);
    this.sync();
  }
  private async refreshDevices(){
    const selected=this.devices.value;
    const all=await navigator.mediaDevices.enumerateDevices();
    const options=all.filter(d=>d.kind==="audioinput").map((d,i)=>new Option(d.label||"Micrófono "+(i+1),d.deviceId));
    this.devices.replaceChildren(new Option("Predeterminado",""),...options);
    this.devices.value=selected;
  }
  private applyMute(){
    const muted=this.latch||this.ptt.checked&&!this.keyDown;
    this.mesh.setMuted(muted);
    const key=keyText(this.settings?.value.keys.KeyV??"KeyV");
    this.mute.textContent=this.latch?"Habilitar voz ("+key+")":this.ptt.checked?"Pulsar "+key:"Silenciar ("+key+")";
    this.mute.setAttribute("aria-pressed",String(muted));
    if(this.mesh.active)this.status.textContent=muted?"Micrófono silenciado":"Micrófono encendido";
  }
  private sync(){
    const active=this.mesh.active;
    this.start.hidden=active;this.stop.hidden=!active;this.meter.hidden=!active;this.mute.hidden=!active;
  }
  frame(state:Snapshot,local:ActorState){
    this.mesh.frame(state,local,this.settings?this.settings.value.master*this.settings.value.voice:1);
    const stats=this.mesh.stats;this.meter.value=Math.min(1,stats.input*6);
    if(this.debug)Object.assign(window,{vecinosVoice:stats});
    for(const [id,element] of this.peerKey){
      if(!stats.peers[id]){element.remove();this.peerKey.delete(id);}
    }
    for(const id of Object.keys(stats.peers)){
      if(this.peerKey.has(id))continue;
      const name=state.actors.find(a=>a.id===id)?.name??"Vecino";
      const row=document.createElement("label");row.append(document.createTextNode(name+" "));
      const volume=document.createElement("input");volume.type="range";volume.min="0";volume.max="1";volume.step=".05";volume.value="1";
      volume.setAttribute("aria-label","Volumen de "+name);
      const mute=document.createElement("button");mute.textContent="Silenciar";let muted=false;
      mute.onclick=()=>{muted=!muted;this.mesh.setVolume(id,muted?0:Number(volume.value));mute.textContent=muted?"Escuchar":"Silenciar";};
      volume.oninput=()=>{if(!muted)this.mesh.setVolume(id,Number(volume.value));};
      row.append(volume,mute);el("voice-players").append(row);this.peerKey.set(id,row);
    }
    return stats.mouth;
  }
  get speaking(){return this.mesh.stats.input>.008 || Object.values(this.mesh.stats.peers).some(p=>p.output>.002);}
  suspend(){this.mesh.suspend();if(this.mesh.active)this.status.textContent="Voz desconectada";this.keyDown=false;}
  reconnect(){this.mesh.reconnect();this.applyMute();}
  disconnect(){this.mesh.close();this.status.textContent="Micrófono apagado";this.sync();}
  dispose(){this.disconnect();this.abort.abort();el("voice").hidden=true;el("voice-players").replaceChildren();}
}

