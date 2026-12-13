import {plotFront} from "../../../packages/shared/src/content/plots.js";
import { BotErrands, errandRoute, type Difficulty } from "./bot-errands.js";
import type { NeighborhoodShop } from "./shop.js";
import { building, BASE_COMPLETE } from "../../../packages/shared/src/content/building.js";

import { choiceAtSite } from "../../../packages/shared/src/content/sites.js";
import { inDeliveryZone, placeTicks, progressNotice, requestedMaterial } from "../../../packages/shared/src/content/delivery.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { ActorState, InputIntent, PropState, Vec3 } from "../../../packages/shared/src/protocol.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";

export function site(team: number) {
  return plotFront(team);
}

export { requestedMaterial };

/**
 * Colocar tarda (ODD-08): con el material pedido en la zona de la obra, agarrar arranca la ruedita
 * (`actor.placing`) y stepPlacements la termina o la corta. Mientras tanto agarrar no hace nada más.
 */
export function applyAction(actor: ActorState, input: InputIntent, physics: NeighborhoodPhysics, match?: MatchEngine, shop?:NeighborhoodShop) {
  if (shop && (input.action==="grab" || input.action==="throw") && shop.interact(actor,input.action)) {
    physics.setIntent(actor.id,{...input,action:"none"});
    return;
  }
  const pose = physics.actor(actor.id);
  if (actor.placing && input.action === "grab") {
    physics.setIntent(actor.id,{...input,action:"none"});
    return;
  }
  if (match && pose && pose.downUntil <= physics.tick && input.action === "grab" && match.state.phase !== "appraisal") {
    if (inDeliveryZone(physics.layout,actor.team,pose.position)) {
      const held = physics.held(actor.id);
      if (held) {
        const house = match.state.houses[actor.team];
        const requested = requestedMaterial(house.built);
        if (held.material !== requested) return "Acá hace falta " + requested + ". Acercalo desde el corralón.";
        actor.placing = {at:physics.tick,ticks:placeTicks(house.built)};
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

export interface PlacementEvents {
  /** Se colocó el material: aviso de avance para el que lo puso. */
  placed?(actor: ActorState, notice: string): void;
  /** Se cortó la ruedita, con el motivo. */
  cut?(actor: ActorState, reason: string): void;
}

/** Avanza las ruedas de colocar: se cortan si el vecino sale de la zona, cae, suelta el material o ya no hace falta. */
export function stepPlacements(actors: ActorState[], physics: NeighborhoodPhysics, match: MatchEngine, events: PlacementEvents = {}) {
  for (const actor of actors) {
    const placing = actor.placing;
    if (!placing) continue;
    const pose = physics.actor(actor.id), held = physics.held(actor.id);
    const house = match.state.houses[actor.team];
    const cut = (reason: string) => { delete actor.placing; events.cut?.(actor, reason); };
    if (!pose || match.state.phase === "appraisal") { delete actor.placing; continue; }
    if (pose.downUntil > physics.tick) { cut("Se cortó: te tumbaron. El material sigue con vos."); continue; }
    if (!held) { cut("Se cortó: soltaste el material."); continue; }
    if (held.material !== requestedMaterial(house.built)) { cut("Se cortó: ahora hace falta " + requestedMaterial(house.built) + "."); continue; }
    if (!inDeliveryZone(physics.layout, actor.team, pose.position)) { cut("Se cortó: te alejaste de la obra. Volvé y apretá de nuevo."); continue; }
    if (physics.tick < placing.at + placing.ticks) continue;
    delete actor.placing;
    if (!match.contribute(actor.team, choiceAtSite(house, pose.position, physics.layout.plot(actor.team)))) {
      events.cut?.(actor, "Ya completaste las mejoras que podés pagar.");
      continue;
    }
    physics.deliver(actor.id);
    events.placed?.(actor, progressNotice(match.state.houses[actor.team].built));
  }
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

/** Lo que cada bot recuerda entre una decisión y la siguiente (ODD-08). */
interface Mind {
  yaw: number;
  last: Vec3;
  /** Segundos intentando avanzar sin moverse. */
  stuck: number;
  jumpAt: number;
  dodge: number;
  dodgeUntil: number;
  target?: string;
  down: boolean;
}

const turnPerDecision = 1.0; // radianes cada 0,1 s: dobla en curva, sin volantazos
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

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
  private readonly errands: BotErrands;
  private sequence: number;
  /** difficulty (ODD-10): tranquilos, normales o picantes. */
  constructor(seed = 42, private readonly difficulty: Difficulty = "normal") {
    this.sequence = seed >>> 0;
    this.errands = new BotErrands(()=>this.random(), difficulty);
  }

  private random() {
    this.sequence = (this.sequence + 0x6d2b79f5) >>> 0;
    let v = Math.imul(this.sequence ^ (this.sequence >>> 15), this.sequence | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  }
  private personality(id: string) {
    let p = this.people.get(id);
    if (!p) {
      p = { pace: (.84 + .16*this.random())*(this.difficulty==="calm"?.88:1), stop:.72 + .28*this.random(),
        considersBell: this.random()*110, style:Math.floor(this.random()*3),
        distractedUntil:0, nextDistraction:35 + this.random()*30 };
      this.people.set(id,p);
    }
    return p;
  }
  private readonly routes = new Map<string, Route>();
  private readonly minds = new Map<string, Mind>();
  private mind(actor: ActorState, position: Vec3) {
    let mind = this.minds.get(actor.id);
    if (!mind) {
      mind = { yaw: actor.yaw, last: { ...position }, stuck: 0, jumpAt: -10, dodge: 0, dodgeUntil: -10, down: false };
      this.minds.set(actor.id, mind);
    }
    return mind;
  }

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
      const mind = this.mind(actor, pose.position);
      // Tumbado no decide nada; al despertar arma el camino de nuevo desde donde quedó.
      if (pose.downUntil > physics.tick) { mind.down = true; mind.stuck = 0; continue; }
      if (mind.down) { mind.down = false; this.routes.delete(actor.id); mind.last = { ...pose.position }; }
      // Colocando: quieto, mirando la obra, hasta que la ruedita termine.
      if (actor.placing) {
        const site = physics.layout.site(actor.team);
        const yaw = Math.atan2(-(site.x-pose.position.x), -(site.z-pose.position.z));
        mind.yaw = Math.hypot(site.x-pose.position.x,site.z-pose.position.z) > .4 ? yaw : mind.yaw;
        actor.yaw = mind.yaw;
        physics.setIntent(actor.id,{sequence:physics.tick,forward:0,strafe:0,yaw:mind.yaw,sprint:false,jump:false,action:"none",face:{gazeX:0,gazeY:-.2,mouth:0,emotion:0}});
        continue;
      }
      if (elapsed >= person.nextDistraction) {
        person.distractedUntil = elapsed + .6 + this.random()*2;
        // Los tranquilos se distraen más seguido; los picantes casi nunca.
        person.nextDistraction = elapsed + ({calm:10,normal:18,spicy:40}[this.difficulty]) + this.random()*36;
      }
      if (elapsed < person.distractedUntil) {
        physics.setIntent(actor.id,{sequence:physics.tick,forward:0,strafe:0,yaw:actor.yaw,sprint:false,jump:false,action:"none",face:actor.face});
        continue;
      }
      const owns = props.find(p => p.holder === actor.id);
      const requested = requestedMaterial(match.state.houses[actor.team].built);
      const wrong = owns && (owns.material ?? (owns.kind === "brick" ? "ladrillos" : "")) !== requested;
      const bellTime = !match.state.party && match.state.houses[actor.team].built >= BASE_COMPLETE
        && elapsed >= (match.state.clock?.night ?? building.nightAt * match.state.duration / building.standardSeconds)
          + person.considersBell * match.state.duration / building.standardSeconds;
      const errand = shop && this.errands.plan(actor,match,shop,!!owns);
      const ring = bellTime && !errand;
      if (ring && owns) {
        const toss:InputIntent={sequence:physics.tick,forward:0,strafe:0,yaw:actor.yaw,sprint:false,jump:false,action:"throw",face:actor.face};
        applyAction(actor,toss,physics,match,shop);
        continue;
      }
      const target = owns || ring || errand ? undefined : this.pick(props, actor.team, pose.position, claimed, requested, mind.target);
      mind.target = target?.id;
      if (target) claimed.add(target.id);
      if (!owns && !target && !ring && !errand) continue;
      const depot = physics.layout.dock(actor.team);
      const work = physics.layout.site(actor.team,ring?0:(person.style-1)*2);
      const destination = errand ? errand.destination : wrong ? depot : owns || ring ? work : target!.position;
      const key = errand ? errand.key : wrong ? "devolver" : ring ? "campana" : owns ? "obra" : target!.id;
      let route = this.routes.get(actor.id);
      if (route?.goal !== key || (physics.layout.custom && physics.tick % 90 === 0)) {
        route = { goal:key, via:physics.layout.custom ? physics.layout.route(pose.position,destination,match.state.houses) : errand ? errandRoute(pose.position,destination,errand.inside,errand.approach) : routeTo(pose.position,destination,actor.team%2 ? 1 : -1) };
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
      const left = Math.hypot(dx,dz);
      const close = route.via.length === 1 && left<(errand ? .78 : owns || ring ? person.stop : 1.25);
      const length = Math.max(.001,left);
      // Dobla de a poco hacia el próximo punto y afloja en las curvas cerradas.
      const turn = wrap(Math.atan2(-dx,-dz)-mind.yaw);
      // Cerca del punto gira de una: así nunca queda dando vueltas alrededor.
      const limit = left < 1.5 ? Math.PI : turnPerDecision;
      mind.yaw = wrap(mind.yaw+Math.max(-limit,Math.min(limit,turn)));
      const facing = Math.cos(turn);
      // Frena al llegar en lugar de clavarse encima del objetivo.
      const arrive = route.via.length === 1 ? Math.max(.55,Math.min(1,left/1.1)) : 1;
      let strafe = 0;
      const ahead = close ? undefined : actors.find(other=>{
        if (other.id === actor.id) return false;
        const p = physics.actor(other.id)?.position;
        if (!p) return false;
        const x = p.x-pose.position.x, z = p.z-pose.position.z;
        const forward = (x*dx+z*dz)/length, side = (x*dz-z*dx)/length;
        if (forward > 0 && forward < 1.6 && Math.abs(side) < .8) { strafe = side >= 0 ? 1 : -1; return true; }
        return false;
      });
      const pushing = !close && facing > .3;
      // Trabado contra algo: primero salta y, si sigue, se corre a un costado y busca otro camino.
      const moved = Math.hypot(pose.position.x-mind.last.x,pose.position.z-mind.last.z);
      mind.last = { ...pose.position };
      mind.stuck = pushing && !ahead && moved < .04 ? mind.stuck+.1 : 0;
      let jump = false;
      if (mind.stuck > .6 && elapsed-mind.jumpAt > .8) { jump = true; mind.jumpAt = elapsed; }
      if (mind.stuck > 1.6) {
        mind.dodge = this.random() < .5 ? -1 : 1; mind.dodgeUntil = elapsed+.7; mind.stuck = 0;
        this.routes.delete(actor.id);
      }
      if (elapsed < mind.dodgeUntil) strafe = mind.dodge;
      const intent: InputIntent = {
        sequence:physics.tick, forward:close ? 0 : person.pace*arrive*(facing < 0 ? .4 : .75+.25*facing), strafe,
        // Corre como cualquier vecino (ODD-09): en tramos largos, derecho y con las manos libres; el aguante lo cuenta la física.
        yaw:close ? Math.atan2(-dx,-dz) : mind.yaw, jump, action:close ? "grab" : "none",
        sprint:this.difficulty!=="calm" && !owns && facing > .8
          && Math.hypot(destination.x-pose.position.x,destination.z-pose.position.z) > (this.difficulty==="spicy" ? 7 : 12),
        face:{gazeX:0,gazeY:owns ? 0 : -.25,mouth:0,emotion:owns ? 2 : 0},
      };
      if (close) mind.yaw = intent.yaw;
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

  private pick(props:PropState[],team:number,position:Vec3,claimed:Set<string>, requested:string, previous?:string) {
    const free = props.filter(p=>p.material === requested && !p.holder && !claimed.has(p.id));
    const nearby = free.filter(p=>p.id.startsWith("material-"+team+"-"));
    const choices = nearby.length ? nearby : free;
    const distance = (p: PropState) => Math.hypot(p.position.x-position.x,p.position.z-position.z);
    const best = choices.sort((a,b)=>distance(a)-distance(b))[0];
    // Sigue con el paquete que ya eligió salvo que haya otro mucho más cerca: no zigzaguea entre dos.
    const kept = previous ? choices.find(p=>p.id===previous) : undefined;
    return kept && best && distance(kept)-distance(best) < 4 ? kept : best;
  }
}








