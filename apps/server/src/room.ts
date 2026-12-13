import {neighborName,RemovalVotes} from "../../../packages/shared/src/neighbors.js";
﻿import { builtinMaps } from "../../../packages/shared/src/maps.js";
import { validateMap } from "../../../packages/shared/src/map-validation.js";
import type { BarrioMap } from "../../../packages/shared/src/workshop.js";
import { getPublishedMap } from "./gallery.js";
import { NeighborhoodDistrict } from "./district.js";
import { SocialSignals } from "./social.js";
import {characters,characterIndex} from "../../../packages/shared/src/content/characters.js";
import { quantizeFace } from "../../../packages/shared/src/media.js";
import { VoiceSignaling,iceConfiguration } from "./voice.js";
import { randomInt } from "node:crypto";
import { Room, ServerError, type Client } from "@colyseus/core";
import { MatchEngine } from "../../../packages/shared/src/match.js";
import { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import { PROTOCOL_VERSION, isInputIntent, type ActorState, type Snapshot } from "../../../packages/shared/src/protocol.js";
import { NeighborhoodShop } from "./shop.js";
import { advanceNeighborhood } from "./simulation.js";
import { applyAction, ConstructionBots } from "./construction.js";
import { BASE_COMPLETE } from "../../../packages/shared/src/content/building.js";
import { cleanMatchOptions, defaultMatchOptions, type MatchOptions } from "../../../packages/shared/src/content/match-options.js";
import { cleanEquipment, emoteById, type Feat } from "../../../packages/shared/src/content/wardrobe.js";
import { SnapshotEncoder } from "../../../packages/shared/src/snapshot-delta.js";

interface Admission { protocol?: unknown; name?: unknown; character?:unknown; outfit?:unknown; equipment?:unknown }
const botNames=characters.map(c=>c.name);

function fields(value: unknown, keys: string[]): value is Record<string,unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k=>Object.hasOwn(value,k));
}
function testSpeed() {
  if (process.env.NODE_ENV !== "test") return 1;
  const value = Number(process.env.VECINOS_TEST_SPEED ?? 1);
  return Number.isFinite(value) && value >= 1 && value <= 200 ? value : 1;
}

export class NeighborhoodRoom extends Room {
  maxClients = 8;
  maxMessagesPerSecond = 60;
  private map:BarrioMap=builtinMaps[0];
  private readonly lastMapSend=new Map<string,number>();
  private readonly actors = new Map<string, ActorState>();
  private readonly social=new SocialSignals();
  private readonly reserved = new Set<string>();
  private readonly clockSpeed = testSpeed();
  private physics!: NeighborhoodPhysics;
  private match?: MatchEngine;
  private readonly voice=new VoiceSignaling((id,kind,payload)=>{
    this.clients.find(client=>client.sessionId===id)?.send(kind,payload);
  },iceConfiguration(process.env));
  private readonly lastFace=new Map<string,number>();
  private shop?: NeighborhoodShop;
  private district?: NeighborhoodDistrict;
  /** Lo que elige el anfitrión en la sala previa (ODD-10). */
  private options: MatchOptions = { ...defaultMatchOptions };
  private readonly removal=new RemovalVotes();
  private votingDeadline = 0;
  private readonly rematchVotes = new Set<string>();
  private bots = new ConstructionBots();
  private hostId?: string;
  /** Logros: obras terminadas esta ronda y si ya se pagaron las fichas de la tasación. */
  private readonly finished=new Set<number>();
  private paid=false;
  private readonly encoder=new SnapshotEncoder();

  async onCreate(options:{map?:unknown;mapCode?:unknown}={}): Promise<void> {
    if(options.map!==undefined && options.mapCode!==undefined)throw new ServerError(4002,"Elegí un solo origen para el barrio.");
    if(options.mapCode!==undefined){
      if(typeof options.mapCode!=="string" || !/^[A-Z0-9]{4,12}$/i.test(options.mapCode)) throw new ServerError(4002,"Código de barrio inválido.");
      this.map=validateMap(await getPublishedMap(options.mapCode.toUpperCase()));
    }else if(options.map!==undefined){this.map=validateMap(options.map);}
    if(options.mapCode!==undefined || options.map!==undefined)await this.setPrivate(true);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    this.roomId = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    this.physics = await NeighborhoodPhysics.create(this.map);
    // Los materiales se ven desde la sala previa; cada ronda los vuelve a acomodar.
    this.physics.stockMaterials();
    this.onMessage("map-request",(client,raw)=>{
      if(!fields(raw,[]) || this.physics.tick-(this.lastMapSend.get(client.sessionId)??-30)<30)return;
      this.lastMapSend.set(client.sessionId,this.physics.tick);client.send("map",this.map);
    });
    this.onMessage("social",(client,raw:unknown)=>{
      const actor=this.actors.get(client.sessionId), pose=this.physics.actor(client.sessionId);
      if(!actor||!pose)return;
      const event=this.social.create(raw,actor,pose.position,this.physics.props(),this.physics.tick,this.match?.state,this.physics.layout);
      if(event)this.broadcast("social",event);
    });
    this.onMessage("voice-join",(client,v)=>{if(fields(v,[])) this.voice.join(client.sessionId);});
    this.onMessage("voice-leave",(client,v)=>{if(fields(v,[])) this.voice.leave(client.sessionId);});
    this.onMessage("voice-signal",(client,v)=>this.voice.relay(client.sessionId,v));
    this.onMessage("input", (client, message: unknown) => {
      const actor = this.actors.get(client.sessionId);
      if (!actor || actor.bot || !isInputIntent(message) || message.sequence <= actor.acknowledged) return;
      // Correr (ODD-09): lo limita el aguante, que cuenta la física.
      const value = {...message, sprint: Boolean(message.sprint)};
      actor.acknowledged = value.sequence;
      // Moverse, saltar o agarrar algo corta el emote.
      if(actor.emote && (value.forward || value.strafe || value.jump || value.action!=="none")) delete actor.emote;
      actor.yaw = Math.atan2(Math.sin(value.yaw), Math.cos(value.yaw));
      if(this.physics.tick-(this.lastFace.get(actor.id)??-2)>=2) {
        actor.face=quantizeFace(value.face);
        this.lastFace.set(actor.id,this.physics.tick);
      }
      const interaction=this.district?.interact(actor,value,[...this.actors.values()],note=>client.send("clue-note",note));
      if(interaction){
        this.physics.setIntent(actor.id,{...value,action:"none"});
        client.send("notice",interaction);return;
      }
      // En la sala previa los paquetes se miran: llevarlos no construye nada.
      const pose=this.physics.actor(actor.id)?.position;
      if(!this.match && value.action==="grab" && pose && [0,1,2,3].some(team=>{
        const dock=this.physics.layout.dock(team);return Math.hypot(pose.x-dock.x,pose.z-dock.z)<3;
      })){
        this.physics.setIntent(actor.id,{...value,action:"none"});
        client.send("notice",client.sessionId===this.hostId?"Para construir, empezá la partida arriba a la derecha":"La obra arranca cuando empiece la partida");
        return;
      }
      const notice=applyAction(actor,value,this.physics,this.match,this.shop);
      if (notice) client.send("notice",notice);
    });
    this.onMessage("emote",(client,value:unknown)=>{
      const actor=this.actors.get(client.sessionId),pose=this.physics.actor(client.sessionId);
      if(!actor || !pose || !fields(value,["id"]) || typeof value.id!=="string" || !emoteById(value.id)) return;
      if(pose.downUntil>this.physics.tick) return;
      // Sin cuentas no se puede saber si es suyo: el emote es solo de muestra y no da ventaja.
      actor.emote={id:value.id,at:this.physics.tick};
    });
    this.onMessage("taser",(client,value:unknown)=>{
      const actor=this.actors.get(client.sessionId);
      if(!actor || !fields(value,[])) return;
      if(!this.shop || !this.match){client.send("notice","El taser se usa durante la partida.");return;}
      const shot=this.shop.taser(actor,[...this.actors.values()]);
      if(shot.notice) client.send("notice",shot.notice);
      if(shot.zap) this.broadcast("zap",shot.zap);
    });
    // El anfitrión va eligiendo: todos lo ven en la sala previa.
    this.onMessage("options", (client,value:unknown) => {
      if (this.match || client.sessionId!==this.hostId) return;
      this.options=cleanMatchOptions(value,this.options);
    });
    this.onMessage("start", (client,value:unknown) => {
      if (this.match || client.sessionId!==this.hostId || !value || typeof value!=="object") return;
      const start=value as {short?:unknown;options?:unknown};
      // Compatibilidad: {short} de antes elige 10 o 15 minutos.
      if (typeof start.short==="boolean") this.options={...this.options,minutes:start.short?10:15};
      if (start.options!==undefined) this.options=cleanMatchOptions(start.options,this.options);
      this.startRound();
    });
    this.onMessage("rematch", (client,value:unknown) => {
      if (this.match?.state.phase!=="appraisal" || !fields(value,[])) return;
      this.rematchVotes.add(client.sessionId);
      const humanCount = [...this.actors.values()].filter(actor=>!actor.bot).length;
      if (this.rematchVotes.size >= humanCount) this.startRound();
      else if (this.rematchVotes.size > humanCount/2 && !this.votingDeadline) this.votingDeadline = this.physics.tick + 60;
    });
    this.onMessage("ping",(client,v:unknown)=>{
      if(fields(v,["stamp"]) && typeof v.stamp==="number" && Number.isFinite(v.stamp))client.send("pong",v.stamp);
    });
    this.onMessage("vote-remove",(client,v:unknown)=>{
      if(!fields(v,["target"]) || typeof v.target!=="string")return;
      const humans=[...this.actors.values()].filter(a=>!a.bot);
      const vote=this.removal.cast(client.sessionId,v.target,humans.map(a=>a.id),this.physics.tick/30);
      if(!vote)return;
      const target=this.clients.find(c=>c.sessionId===v.target);
      this.broadcast("vote-status","Expulsión de "+this.actors.get(v.target)?.name+" · "+vote.count+"/"+vote.needed+" votos");
      if(vote.passed)target?.leave(4004,"La sala votó tu salida.");
    });
    this.onMessage("debug-phase",(client,v:unknown)=>{
      if(!fields(v,[]) || client.sessionId!==this.hostId || !this.match)return;
      if(process.env.VECINOS_DEBUG!=="1" && process.env.NODE_ENV!=="test"){client.send("notice","Esta sala tiene el reloj municipal en horario normal.");return;}
      const state=this.match.state;
      const next=[300/960,660/960,1].map(t=>t*state.duration).find(t=>t>state.elapsed+.01);
      if(next)this.match.advance(next-state.elapsed);
    });
    this.onMessage("team", (client,value:unknown) => {
      if (this.match || !fields(value,["team"]) || typeof value.team!=="number" || !Number.isInteger(value.team)) return;
      const actor=this.actors.get(client.sessionId);
      if (!actor || value.team<0 || value.team>3 || this.members(value.team).length>=2) return;
      actor.team=value.team;
    });

    let accrued = 0;
    this.setSimulationInterval(delta => {
      accrued += Math.min(delta, 250);
      while (accrued >= 1000/30) {
        if (this.match && this.match.state.phase!=="appraisal") {
          const actors=[...this.actors.values()];
          advanceNeighborhood(actors,this.physics,this.match,this.bots,this.clockSpeed/30,this.shop,this.district,this.placements);
        } else this.physics.step();
        this.progress();
        if (this.votingDeadline && this.physics.tick >= this.votingDeadline) this.startRound();
        accrued -= 1000/30;
      }
    }, 1000/30);
    // Una foto completa por segundo y, entre medio, solo lo que cambió (ODD-07).
    this.clock.setInterval(() => this.broadcast("snapshot", this.encoder.encode(this.snapshot())), 50);
  }

  private startRound() {
    const seed=randomInt(0x7fffffff);
    this.match=new MatchEngine(seed,this.options,(this.match?.state.round??0)+1,this.physics.layout);
    this.rematchVotes.clear();
    this.votingDeadline = 0;
    this.bots=new ConstructionBots(seed,this.options.difficulty);
    this.shop=new NeighborhoodShop(this.match,this.physics,seed,process.env.VECINOS_TIMBA!=="off",
      (id,text)=>this.clients.find(c=>c.sessionId===id)?.send("notice",text),(id,feat)=>this.feat(id,feat));
    this.finished.clear();this.paid=false;
    this.district?.dispose();
    this.district=new NeighborhoodDistrict(this.match,this.physics,seed,this.shop,(id,text)=>this.clients.find(c=>c.sessionId===id)?.send("notice",text));
    for (const actor of [...this.actors.values()]) this.physics.removeActor(actor.id);
    this.fillBots();
    this.physics.stockMaterials();
    for (const actor of this.actors.values()) {
      const index=this.members(actor.team).indexOf(actor);
      this.physics.addActor(actor.id,this.spawn(actor.team,index),!actor.bot);
      delete actor.placing;
    }
  }

  /** Ruedita de colocar (ODD-08): el aviso le llega al que colocaba y la entrega cuenta para los logros. */
  private readonly placements={
    placed:(actor:ActorState,notice:string)=>{
      this.tell(actor.id,notice);
      this.feat(actor.id,{stat:"deliveries"});
      if(this.district?.state.event?.id==="rain")this.feat(actor.id,{stat:"rain"});
    },
    cut:(actor:ActorState,reason:string)=>this.tell(actor.id,reason),
  };
  private tell(id:string,notice:string){ this.clients.find(client=>client.sessionId===id)?.send("notice",notice); }
  /** Avisa un hecho para los logros; los bots no tienen perfil. */
  private feat(id:string,feat:Feat) {
    if(this.actors.get(id)?.bot) return;
    this.clients.find(client=>client.sessionId===id)?.send("feat",feat);
  }
  /** Obras terminadas, puestos de la tasación y fin de los emotes. */
  private progress() {
    const tick=this.physics.tick;
    for(const actor of this.actors.values()){
      const emote=actor.emote&&emoteById(actor.emote.id);
      if(actor.emote && (!emote || tick>actor.emote.at+emote.seconds*30 || (this.physics.actor(actor.id)?.downUntil??0)>tick)) delete actor.emote;
      if(actor.placing && (!this.match || this.match.state.phase==="appraisal")) delete actor.placing;
    }
    if(!this.match) return;
    for(const house of this.match.state.houses){
      if(house.built<BASE_COMPLETE || this.finished.has(house.team)) continue;
      this.finished.add(house.team);
      for(const member of this.members(house.team)){
        this.feat(member.id,{stat:"housesDone"});
        if(this.finished.size===1)this.feat(member.id,{stat:"firstDone"});
      }
    }
    if(this.match.state.phase!=="appraisal" || this.paid) return;
    this.paid=true;
    const houses=this.match.state.houses,winner=this.match.state.winner;
    for(const actor of this.actors.values()){
      const own=houses[actor.team];
      const place=actor.team===winner?1:1+houses.filter(h=>h.team!==own.team && (h.team===winner || h.score>own.score)).length;
      this.feat(actor.id,{place,of:houses.length});
    }
  }
  private spawn(team:number,index:number) {
    return this.physics.layout.spawn(team,index);
  }
  private members(team:number) {
    return [...this.actors.values()].filter(actor=>actor.team===team);
  }
  private add(id:string,name:string,team:number,bot:boolean,character=0,outfit=0,equipment={}) {
    const position=this.spawn(team,this.members(team).length);
    this.physics.addActor(id,position,!bot);
    this.actors.set(id,{id,name,team,bot,character,outfit,equipment,position,velocity:{x:0,y:0,z:0},yaw:0,
      face:{gazeX:0,gazeY:0,mouth:0,emotion:0},acknowledged:-1,downUntil:0});
  }
  /** Completa cada pareja hasta los bots elegidos; sobra un bot si entra un humano. */
  private fillBots() {
    for(let team=0;team<4;team++) {
      for(const extra of this.members(team).filter(a=>a.bot && !this.reserved.has(a.id)).slice(Math.max(0,this.options.bots-this.members(team).filter(a=>!a.bot||this.reserved.has(a.id)).length)))
        this.remove(extra.id);
      while(this.members(team).length<this.options.bots) {
        const slot=this.actors.has("bot-"+team+"-0") ? 1 : 0;
        this.add("bot-"+team+"-"+slot,botNames[team*2+slot],team,true,team*2+slot);
      }
    }
  }
  private remove(id:string) {
    this.physics.removeActor(id);
    this.actors.delete(id);
  }

  onAuth(_client:Client,options:Admission):boolean {
    if(options?.protocol!==PROTOCOL_VERSION) throw new ServerError(4001,"Tenemos versiones distintas. Actualizá la página.");
    return true;
  }
  onJoin(client:Client,options:Admission) {
    let team:number;
    if(this.match) {
      const bot=[...this.actors.values()].find(actor=>actor.bot && !this.reserved.has(actor.id));
      if(bot) {team=bot.team;this.remove(bot.id);}
      else {
        // Con menos bots (ODD-10) puede haber lugar libre: entra a la pareja con menos vecinos.
        const counts=[0,1,2,3].map(n=>this.members(n).length);
        if(Math.min(...counts)>=2) throw new ServerError(4003,"La cuadra está llena.");
        team=counts.indexOf(Math.min(...counts));
      }
    } else {
      const counts=[0,1,2,3].map(n=>this.members(n).length);
      team=counts.indexOf(Math.min(...counts));
    }
    this.hostId??=client.sessionId;
    this.add(client.sessionId,neighborName(options.name),team,false,characterIndex(options.character),
      typeof options.outfit==="number" && Number.isInteger(options.outfit) && options.outfit>=0 && options.outfit<=3 ? options.outfit:0,
      cleanEquipment(options.equipment));
  }

  onDrop(client:Client) {
    this.voice.leave(client.sessionId);
    const actor=this.actors.get(client.sessionId);
    if(actor) {
      actor.bot=true;
      this.reserved.add(actor.id);
    }
    this.allowReconnection(client,15).catch(()=>{});
  }

  onReconnect(client:Client) {
    const actor=this.actors.get(client.sessionId);
    if(actor) actor.bot=false;
    this.reserved.delete(client.sessionId);
  }

  onLeave(client:Client) {
    this.removal.leave(client.sessionId);
    this.social.forget(client.sessionId);
    this.voice.leave(client.sessionId);
    this.lastFace.delete(client.sessionId);
    this.lastMapSend.delete(client.sessionId);
    this.rematchVotes.delete(client.sessionId);
    this.reserved.delete(client.sessionId);
    this.remove(client.sessionId);
    if(this.hostId===client.sessionId) this.hostId=[...this.actors.values()].find(a=>!a.bot)?.id;
    if(this.match) this.fillBots();
  }

  onDispose() { this.district?.dispose();this.physics?.dispose(); }

  private snapshot():Snapshot {
    const actors=Array.from(this.actors.values(),actor=>({...actor,...this.physics.actor(actor.id)}));
    return {tick:this.physics.tick,hostId:this.hostId,phase:this.match?.state.phase??"lobby",lobby:this.match?undefined:this.options,
      match:this.match?.state,shop:this.shop?.state,district:this.district?.state,actors,props:this.physics.props()};
  }
}













