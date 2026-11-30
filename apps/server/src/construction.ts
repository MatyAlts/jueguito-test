import { BotErrands, errandRoute } from "./bot-errands.js";
import type { NeighborhoodShop } from "./shop.js";
import { building, BASE_COMPLETE } from "../../../packages/shared/src/content/building.js";

import { choiceAtSite } from "../../../packages/shared/src/content/sites.js";
import { nextBaseStage } from "../../../packages/shared/src/content/building.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { ActorState, InputIntent, PropState, Vec3 } from "../../../packages/shared/src/protocol.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";

export function site(team: number) {
  return { x: team % 2 ? 15 : -15, y: 0, z: team < 2 ? -10 : 18 };
}

export const requestedMaterial = (built:number) => nextBaseStage(built)?.material ?? "pintura";

export function applyAction(actor: ActorState, input: InputIntent, physics: NeighborhoodPhysics, match?: MatchEngine, shop?:NeighborhoodShop) {
  if (shop && (input.action==="grab" || input.action==="throw") && shop.interact(actor,input.action)) {
    physics.setIntent(actor.id,{...input,action:"none"});
    return;
  }
  const pose = physics.actor(actor.id);
  if (match && pose && pose.downUntil <= physics.tick && input.action === "grab" && match.state.phase !== "appraisal") {
    const location = physics.layout.site(actor.team);
    const near = [-2,0,2].some(offset=>{
      const target=physics.layout.site(actor.team,offset);
      return Math.hypot(pose.position.x-target.x,pose.position.z-target.z)<2.5;
    });
    if (near && Math.abs(pose.position.y-location.y)<2) {
      const held = physics.held(actor.id);
      if (held) {
        const requested = requestedMaterial(match.state.houses[actor.team].built);
        if (held.material !== requested) return "Acá hace falta " + requested + ". Acercalo desde el corralón.";
        if (!match.contribute(actor.team,choiceAtSite(match.state.houses[actor.team],pose.position,physics.layout.plot(actor.team)))) return "Ya completaste las mejoras que podés pagar.";
        physics.deliver(actor.id);
        physics.setIntent(actor.id, {...input,action:"none"});
        return;
      }
      if (match.ring(actor.team)) {
        physics.setIntent(actor.id, {...input,action:"none"});
        return;
      }
    }
  }
  physics.setIntent(actor.id,input);
}

interface Route {
  goal: string;
  via: Vec3[];
}

// Both trips follow the service alley between the store and the plots. This
// keeps a carrier clear of walls rather than walking through a house collider.
function routeTo(from: Vec3, end: Vec3, side: number): Vec3[] {
  const alley = side * 7;
  return [
    {x:alley,y:0,z:from.z},
    {x:alley,y:0,z:end.z},
    end,
  ].filter((p,i) => i !== 0 || Math.abs(p.x-from.x)>1);
}

interface Personality {
  pace: number;
  stop: number;
  considersBell: number;
  style: number;
  distractedUntil: number;
  nextDistraction: number;
}

export class ConstructionBots {
  private readonly people = new Map<string, Personality>();
  private readonly errands = new BotErrands(()=>this.random());
  private sequence: number;
  constructor(seed = 42) { this.sequence = seed >>> 0; }

  private random() {
    this.sequence = (this.sequence + 0x6d2b79f5) >>> 0;
    let v = Math.imul(this.sequence ^ (this.sequence >>> 15), this.sequence | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  }
  private personality(id: string) {
    let p = this.people.get(id);
    if (!p) {
      p = { pace: .84 + .16*this.random(), stop:.72 + .28*this.random(),
        considersBell: this.random()*110, style:Math.floor(this.random()*3),
        distractedUntil:0, nextDistraction:35 + this.random()*30 };
      this.people.set(id,p);
    }
    return p;
  }
  private readonly routes = new Map<string, Route>();

  update(actors: ActorState[], physics: NeighborhoodPhysics, match: MatchEngine, shop?:NeighborhoodShop) {
    if (physics.tick % 3 !== 0) return;
    const props = physics.props();
    const claimed = new Set<string>();
    for (const actor of actors) {
      if (!actor.bot) continue;
      const pose = physics.actor(actor.id);
      if (!pose) continue;
      const person = this.personality(actor.id);
      const elapsed = match.state.elapsed;
      if (elapsed >= person.nextDistraction) {
        person.distractedUntil = elapsed + .6 + this.random()*2;
        person.nextDistraction = elapsed + 18 + this.random()*36;
      }
      if (elapsed < person.distractedUntil) {
        physics.setIntent(actor.id,{sequence:physics.tick,forward:0,strafe:0,yaw:actor.yaw,sprint:false,jump:false,action:"none",face:actor.face});
        continue;
      }
      const owns = props.find(p => p.holder === actor.id);
      const requested = requestedMaterial(match.state.houses[actor.team].built);
      const wrong = owns && (owns.material ?? (owns.kind === "brick" ? "ladrillos" : "")) !== requested;
      const bellTime = !match.state.party && match.state.houses[actor.team].built >= BASE_COMPLETE
        && elapsed >= (building.nightAt + person.considersBell) * match.state.duration / building.standardSeconds;
      const errand = shop && this.errands.plan(actor,match,shop,!!owns);
      const ring = bellTime && !errand;
      if (ring && owns) {
        const toss:InputIntent={sequence:physics.tick,forward:0,strafe:0,yaw:actor.yaw,sprint:false,jump:false,action:"throw",face:actor.face};
        applyAction(actor,toss,physics,match,shop);
        continue;
      }
      const target = owns || ring || errand ? undefined : this.pick(props, actor.team, pose.position, claimed, requested);
      if (target) claimed.add(target.id);
      if (!owns && !target && !ring && !errand) continue;
      const depot = physics.layout.dock(actor.team);
      const work = physics.layout.site(actor.team,ring?0:(person.style-1)*2);
      const destination = errand ? errand.destination : wrong ? depot : owns || ring ? work : target!.position;
      const key = errand ? errand.key : wrong ? "devolver" : ring ? "campana" : owns ? "obra" : target!.id;
      let route = this.routes.get(actor.id);
      if (route?.goal !== key || (physics.layout.custom && physics.tick % 90 === 0)) {
        route = { goal:key, via:physics.layout.custom ? physics.layout.route(pose.position,destination,match.state.houses) : errand ? errandRoute(pose.position,destination,errand.inside) : routeTo(pose.position,destination,actor.team%2 ? 1 : -1) };
        this.routes.set(actor.id, route);
      }
      // A rival can kick a parcel away after a bot has started its trip.
      route.via[route.via.length-1] = destination;
      const waypointTolerance=physics.layout.custom ? .3 : .65;
      while (route.via.length>1 && Math.hypot(route.via[0].x-pose.position.x,route.via[0].z-pose.position.z)<waypointTolerance) {
        route.via.shift();
      }
      const next = route.via[0];
      const dx = next.x-pose.position.x, dz = next.z-pose.position.z;
      const close = route.via.length === 1 && Math.hypot(dx,dz)<(errand ? .78 : owns || ring ? person.stop : 1.25);
      const length = Math.max(.001,Math.hypot(dx,dz));
      const blocked = !close && actors.some(other=>{
        if (other.id === actor.id) return false;
        const p = physics.actor(other.id)?.position;
        if (!p) return false;
        const x = p.x-pose.position.x, z = p.z-pose.position.z;
        const ahead = (x*dx+z*dz)/length, side = (x*dz-z*dx)/length;
        return ahead > 0 && ahead < 1.6 && Math.abs(side) < .8;
      });
      const intent: InputIntent = {
        sequence:physics.tick, forward:close ? 0 : person.pace, strafe:blocked ? 1 : 0,
        yaw:Math.atan2(-dx,-dz), sprint:false, jump:false, action:close ? "grab" : "none",
        face:{gazeX:0,gazeY:owns ? 0 : -.25,mouth:0,emotion:owns ? 2 : 0},
      };
      actor.yaw=intent.yaw;
      actor.face=intent.face;
      if (errand && close && shop) {
        this.errands.use(actor,shop);
        physics.setIntent(actor.id,{...intent,action:"none"});
      } else {
        applyAction(actor,intent,physics,match,shop);
      }
    }
  }

  private pick(props:PropState[],team:number,position:Vec3,claimed:Set<string>, requested:string) {
    const free = props.filter(p=>p.material === requested && !p.holder && !claimed.has(p.id));
    const nearby = free.filter(p=>p.id.startsWith("material-"+team+"-"));
    const choices = nearby.length ? nearby : free;
    const distance = (p: PropState) => Math.hypot(p.position.x-position.x,p.position.z-position.z);
    return choices.sort((a,b)=>distance(a)-distance(b))[0];
  }
}








