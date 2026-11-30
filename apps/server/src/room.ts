import { randomInt } from "node:crypto";
import { Room, ServerError, type Client } from "@colyseus/core";
import { MatchEngine } from "../../../packages/shared/src/match.js";
import { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import { PROTOCOL_VERSION, isInputIntent, type ActorState, type Snapshot } from "../../../packages/shared/src/protocol.js";
import { NeighborhoodShop } from "./shop.js";
import { advanceNeighborhood } from "./simulation.js";
import { applyAction, ConstructionBots } from "./construction.js";

interface Admission { protocol?: unknown; name?: unknown }
const botNames = ["Walter", "Marce", "Kevin", "La Tota", "Nico", "Ramón", "Yani", "Brian"];

function displayName(value: unknown): string {
  if (typeof value !== "string") return "Vecino";
  return value.normalize("NFC").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 24) || "Vecino";
}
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
  private readonly actors = new Map<string, ActorState>();
  private readonly reserved = new Set<string>();
  private readonly clockSpeed = testSpeed();
  private physics!: NeighborhoodPhysics;
  private match?: MatchEngine;
  private shop?: NeighborhoodShop;
  private short = false;
  private votingDeadline = 0;
  private readonly rematchVotes = new Set<string>();
  private bots = new ConstructionBots();
  private hostId?: string;

  async onCreate(): Promise<void> {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    this.roomId = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    this.physics = await NeighborhoodPhysics.create();
    this.onMessage("input", (client, value: unknown) => {
      const actor = this.actors.get(client.sessionId);
      if (!actor || actor.bot || !isInputIntent(value) || value.sequence <= actor.acknowledged) return;
      actor.acknowledged = value.sequence;
      actor.yaw = Math.atan2(Math.sin(value.yaw), Math.cos(value.yaw));
      actor.face = {...value.face};
      const notice=applyAction(actor,value,this.physics,this.match,this.shop);
      if (notice) client.send("notice",notice);
    });
    this.onMessage("start", (client,value:unknown) => {
      if (this.match || client.sessionId!==this.hostId || !fields(value,["short"]) || typeof value.short!=="boolean") return;
      this.short=value.short;
      this.startRound();
    });
    this.onMessage("rematch", (client,value:unknown) => {
      if (this.match?.state.phase!=="appraisal" || !fields(value,[])) return;
      this.rematchVotes.add(client.sessionId);
      const humanCount = [...this.actors.values()].filter(actor=>!actor.bot).length;
      if (this.rematchVotes.size >= humanCount) this.startRound();
      else if (this.rematchVotes.size > humanCount/2 && !this.votingDeadline) this.votingDeadline = this.physics.tick + 60;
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
          advanceNeighborhood(actors,this.physics,this.match,this.bots,this.clockSpeed/30,this.shop);
        } else this.physics.step();
        if (this.votingDeadline && this.physics.tick >= this.votingDeadline) this.startRound();
        accrued -= 1000/30;
      }
    }, 1000/30);
    this.clock.setInterval(() => this.broadcast("snapshot", this.snapshot()), 50);
  }

  private startRound() {
    const seed=randomInt(0x7fffffff);
    this.match=new MatchEngine(seed,this.short,(this.match?.state.round??0)+1);
    this.rematchVotes.clear();
    this.votingDeadline = 0;
    this.bots=new ConstructionBots(seed);
    this.shop=new NeighborhoodShop(this.match,this.physics,seed,process.env.VECINOS_TIMBA!=="off");
    for (const actor of [...this.actors.values()]) this.physics.removeActor(actor.id);
    this.fillBots();
    this.physics.stockMaterials();
    for (const actor of this.actors.values()) {
      const index=this.members(actor.team).indexOf(actor);
      this.physics.addActor(actor.id,this.spawn(actor.team,index));
    }
  }

  private spawn(team:number,index:number) {
    return {x:[0,3,-3,6][team],y:0,z:8+index*3};
  }
  private members(team:number) {
    return [...this.actors.values()].filter(actor=>actor.team===team);
  }
  private add(id:string,name:string,team:number,bot:boolean) {
    const position=this.spawn(team,this.members(team).length);
    this.physics.addActor(id,position);
    this.actors.set(id,{id,name,team,bot,position,velocity:{x:0,y:0,z:0},yaw:0,
      face:{gazeX:0,gazeY:0,mouth:0,emotion:0},acknowledged:-1,downUntil:0});
  }
  private fillBots() {
    for(let team=0;team<4;team++) {
      while(this.members(team).length<2) {
        const slot=this.actors.has("bot-"+team+"-0") ? 1 : 0;
        this.add("bot-"+team+"-"+slot,botNames[team*2+slot],team,true);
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
      if(!bot) throw new ServerError(4003,"La cuadra está llena.");
      team=bot.team;
      this.remove(bot.id);
    } else {
      const counts=[0,1,2,3].map(n=>this.members(n).length);
      team=counts.indexOf(Math.min(...counts));
    }
    this.hostId??=client.sessionId;
    this.add(client.sessionId,displayName(options.name),team,false);
  }

  onDrop(client:Client) {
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
    this.rematchVotes.delete(client.sessionId);
    this.reserved.delete(client.sessionId);
    this.remove(client.sessionId);
    if(this.hostId===client.sessionId) this.hostId=[...this.actors.values()].find(a=>!a.bot)?.id;
    if(this.match) this.fillBots();
  }

  onDispose() { this.physics?.dispose(); }

  private snapshot():Snapshot {
    const actors=Array.from(this.actors.values(),actor=>({...actor,...this.physics.actor(actor.id)}));
    return {tick:this.physics.tick,hostId:this.hostId,phase:this.match?.state.phase??"lobby",
      match:this.match?.state,shop:this.shop?.state,actors,props:this.physics.props()};
  }
}





