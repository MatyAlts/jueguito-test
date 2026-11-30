import { choiceAtSite } from "../../../packages/shared/src/content/sites.js";
import { nextBaseStage } from "../../../packages/shared/src/content/building.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { ActorState, InputIntent, PropState, Vec3 } from "../../../packages/shared/src/protocol.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";

export function site(team: number) {
  return { x: team % 2 ? 15 : -15, y: 0, z: team < 2 ? -10 : 18 };
}

export const requestedMaterial = (built:number) => nextBaseStage(built)?.material ?? "pintura";

export function applyAction(actor: ActorState, input: InputIntent, physics: NeighborhoodPhysics, match?: MatchEngine) {
  const pose = physics.actor(actor.id);
  if (match && pose && pose.downUntil <= physics.tick && input.action === "grab" && match.state.phase !== "appraisal") {
    const location = site(actor.team);
    const near = [-2,0,2].some(offset=>Math.hypot(pose.position.x-location.x-offset, pose.position.z-location.z)<2.5);
    if (near && Math.abs(pose.position.y-location.y)<2) {
      const held = physics.held(actor.id);
      if (held) {
        const requested = requestedMaterial(match.state.houses[actor.team].built);
        if (held.material !== requested) return "Acá hace falta " + requested + ". Acercalo desde el corralón.";
        if (!match.contribute(actor.team,choiceAtSite(match.state.houses[actor.team],pose.position))) return "Ya completaste las mejoras que podés pagar.";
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

export class ConstructionBots {
  private readonly routes = new Map<string, Route>();

  update(actors: ActorState[], physics: NeighborhoodPhysics, match: MatchEngine) {
    const props = physics.props();
    const claimed = new Set<string>();
    for (const actor of actors) {
      if (!actor.bot) continue;
      const pose = physics.actor(actor.id);
      if (!pose) continue;
      const owns = props.find(p => p.holder === actor.id);
      const requested = requestedMaterial(match.state.houses[actor.team].built);
      const wrong = owns && (owns.material ?? (owns.kind === "brick" ? "ladrillos" : "")) !== requested;
      const target = owns ? undefined : this.pick(props, actor.team, pose.position, claimed, requested);
      if (target) claimed.add(target.id);
      if (!owns && !target) continue;
      const depot = { x:actor.team%2 ? 9 : -9, y:0, z:actor.team<2 ? -6 : 6 };
      const destination = wrong ? depot : owns ? site(actor.team) : target!.position;
      const key = wrong ? "devolver" : owns ? "obra" : target!.id;
      let route = this.routes.get(actor.id);
      if (route?.goal !== key) {
        route = { goal:key, via:routeTo(pose.position,destination,actor.team%2 ? 1 : -1) };
        this.routes.set(actor.id, route);
      }
      // A rival can kick a parcel away after a bot has started its trip.
      route.via[route.via.length-1] = destination;
      while (route.via.length>1 && Math.hypot(route.via[0].x-pose.position.x,route.via[0].z-pose.position.z)<.65) {
        route.via.shift();
      }
      const next = route.via[0];
      const dx = next.x-pose.position.x, dz = next.z-pose.position.z;
      const close = route.via.length === 1 && Math.hypot(dx,dz)<(owns ? 1.6 : 1.3);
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
        sequence:physics.tick, forward:close ? 0 : 1, strafe:blocked ? 1 : 0,
        yaw:Math.atan2(-dx,-dz), sprint:false, jump:false, action:close ? "grab" : "none",
        face:{gazeX:0,gazeY:owns ? 0 : -.25,mouth:0,emotion:owns ? 2 : 0},
      };
      actor.yaw=intent.yaw;
      actor.face=intent.face;
      applyAction(actor,intent,physics,match);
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



