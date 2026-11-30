import { facesPoint } from "../../../packages/shared/src/district-target.js";
import { mysteries, seededChoice, spot } from "../../../packages/shared/src/content/mysteries.js";
import type {Clue} from "../../../packages/shared/src/district.js";
import type {ActorState,Vec3} from "../../../packages/shared/src/protocol.js";
import type {MatchEngine} from "../../../packages/shared/src/match.js";
import type {NeighborhoodPhysics} from "../../../packages/shared/src/physics.js";

export type ClueNote=Pick<Clue,"id"|"mystery"|"label"|"hint">;
export const distance=(a:Vec3,b:Vec3)=>Math.hypot(a.x-b.x,a.z-b.z);
export function facing(actor:ActorState,from:Vec3,to:Vec3){
  return facesPoint(actor.yaw,from,to);
}
export class DistrictMysteries {
  readonly clues:Clue[]=[];
  readonly discoveries:Record<string,string[]>={};
  private readonly progress=new Map<string,number>();
  private readonly tunnelAt=new Map<string,number>();
  constructor(private match:MatchEngine,private physics:NeighborhoodPhysics,seed:number) {
    const rng={seed};
    for(const def of mysteries) for(const [i,step] of def.steps.entries()){
      const original=spot(step.locations[seededChoice(rng,step.locations.length)]);
      const position=def.id==="tito-light"?physics.layout.shopPoint(original):original;
      this.clues.push({id:def.id+"-"+i,mystery:def.id,label:step.label,position,hint:step.hint,solved:false});
    }
  }
  step(dt:number,actors:ActorState[]) {
    const gnomes=this.clues.filter(c=>c.mystery==="gnomes");
    for(const [i,c] of gnomes.entries()){
      const watched=actors.some(a=>{
        const pose=this.physics.actor(a.id);
        return pose && distance(pose.position,c.position)<14 && facing(a,pose.position,c.position);
      });
      if(watched) continue;
      const end={x:(i-1)*1.65,y:0,z:5.1}, d=distance(c.position,end);
      const t=Math.min(1,.6*dt/Math.max(.01,d));
      c.position.x+=(end.x-c.position.x)*t;c.position.z+=(end.z-c.position.z)*t;
    }
  }
  inspect(actor:ActorState,id:string,actors:ActorState[],note?:(n:ClueNote)=>void):string {
    const c=this.clues.find(item=>item.id===id),pose=this.physics.actor(actor.id);
    if(!c || !pose || distance(pose.position,c.position)>2.2 || Math.abs(pose.position.y)>2 || !facing(actor,pose.position,c.position))return "";
    const def=mysteries.find(m=>m.id===c.mystery)!;
    const subset=this.clues.filter(k=>k.mystery===def.id),index=subset.indexOf(c);
    const key=actor.team+"/"+def.id, next=this.progress.get(key)??0;
    if(next===subset.length){
      if(def.action==="passage" && this.physics.tick>=(this.tunnelAt.get(actor.id)??0)){
        const out=subset[(index+1)%subset.length].position;
        this.physics.correctActor(actor.id,{...out,z:out.z+.8},{x:0,y:0,z:0},0);
        this.tunnelAt.set(actor.id,this.physics.tick+45);
        return "¡Saliste al patio del otro lado!";
      }
      return "Este secreto ya está en el cuaderno.";
    }
    if(next!==index)return "Primero revisá: "+subset[next].label+".";
    const rule=def.steps[index];
    if(rule.condition==="night" && this.match.state.phase!=="night") return "La lámpara se prende recién de noche.";
    if(rule.condition==="together" && !actors.some(other=>other.id!==actor.id && distance(this.physics.actor(other.id)?.position??{x:9999,y:0,z:9999},c.position)<3.2))return "Hace falta otro vecino al lado para levantar esto.";
    if(rule.condition==="converged" && subset.some(item=>distance(item.position,{x:0,y:0,z:5.1})>2.4))return "Los enanos todavía vienen en camino. Mirá para otro lado.";
    this.progress.set(key,next+1);
    c.solved=true;
    const nextClue=subset[index+1];
    let hint=c.hint;
    if(nextClue)hint+=" Próxima pista: "+nextClue.label+" ("+Math.round(nextClue.position.x)+", "+Math.round(nextClue.position.z)+").";
    note?.({id:c.id,mystery:def.id,label:c.label,hint});
    if(nextClue)return hint;
    const h=this.match.state.houses[actor.team];
    h.money+=def.reward;h.secrets++;this.match.reassess(actor.team);
    for(const member of actors.filter(a=>a.team===actor.team)){
      const list=this.discoveries[member.id]??=[];
      if(!list.includes(def.id))list.push(def.id);
    }
    return "¡Resolvieron "+def.title+"! $"+def.reward+" para la casa.";
  }
}


