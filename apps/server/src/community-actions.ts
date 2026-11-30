import type { Clue } from "../../../packages/shared/src/district.js";
import type { BarrioMap,MapPiece,MapTrigger } from "../../../packages/shared/src/workshop.js";
import type { ActorState,Vec3 } from "../../../packages/shared/src/protocol.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";

export class CommunityActions {
  readonly targets:Clue[]=[];
  private readonly completed=new Set<string>();
  private readonly pieces=new Map<string,MapPiece>();
  private readonly rules=new Map<string,Array<{rule:MapTrigger;index:number}>>();
  constructor(map:BarrioMap|undefined,private match:MatchEngine,private physics:NeighborhoodPhysics,
    private discoveries:Record<string,string[]>,private announce:(text:string)=>void,private notify:(actorId:string,text:string)=>void) {
    if(!map)return;
    for(const [i,rule] of map.triggers.entries()){
      const rows=this.rules.get(rule.piece)??[];
      rows.push({rule,index:i});this.rules.set(rule.piece,rows);
    }
    for(const piece of map.pieces){
      this.pieces.set(piece.id,piece);
      if(piece.kind!=="resident" && piece.kind!=="secret" && !this.rules.get(piece.id)?.some(v=>v.rule.when==="inspect"))continue;
      const name=piece.id.replace(/[-_]+/g," ");
      const label=name.charAt(0).toUpperCase()+name.slice(1);
      const id="map:"+piece.id;
      this.targets.push({id,mystery:id,label,position:{x:piece.x,y:0,z:piece.z},
        hint:piece.kind==="resident"?"Preguntale qué se cuenta por acá.":"Revisá esta pieza del barrio.",solved:false});
    }
  }
  private act(actor:ActorState,rule:MapTrigger,index:number,actors:ActorState[],p:Vec3):string|undefined{
    const token=index+"/"+(rule.action==="reward"?"team"+actor.team:actor.id);
    if(this.completed.has(token))return;
    if(rule.condition==="night" && this.match.state.phase!=="night")return;
    if(rule.condition==="together" && !actors.some(a=>a.id!==actor.id && this.within(a.id,p,3)))return;
    this.completed.add(token);
    if(rule.action==="reward"){
      const h=this.match.state.houses[actor.team];h.money+=10;h.secrets++;this.match.reassess(actor.team);
    }
    if(this.pieces.get(rule.piece)?.kind==="secret"){
      const id="map:"+rule.piece,clue=this.targets.find(c=>c.id===id);
      if(clue)clue.solved=true;
      const recipients=rule.action==="reward"?actors.filter(a=>a.team===actor.team):[actor];
      for(const recipient of recipients){
        const ids=this.discoveries[recipient.id]??=[];
        if(!ids.includes(id))ids.push(id);
      }
    }
    this.announce(rule.text);
    return rule.text;
  }
  private within(actor:string,p:Vec3,radius:number){
    const q=this.physics.actor(actor)?.position;
    return q && Math.abs(q.y-p.y)<=2 && Math.hypot(q.x-p.x,q.z-p.z)<=radius;
  }
  approach(actors:ActorState[]){
    for(const [id,rows] of this.rules){
      const piece=this.pieces.get(id)!,position={x:piece.x,y:0,z:piece.z};
      for(const {rule,index} of rows){
        if(rule.when!=="approach")continue;
        for(const actor of actors){
          if(!this.within(actor.id,position,2.4))continue;
          const message=this.act(actor,rule,index,actors,position);
          if(message && !actor.bot)this.notify(actor.id,message);
        }
      }
    }
  }
  inspect(actor:ActorState,c:Clue,actors:ActorState[]){
    const id=c.id.slice(4),piece=this.pieces.get(id)!;
    const messages:string[]=[];
    for(const {rule,index} of this.rules.get(id)??[]){
      if(rule.when!=="inspect")continue;
      const message=this.act(actor,rule,index,actors,c.position);
      if(message){messages.push(message);c.solved=true;}
    }
    if(messages.length)return messages.join(" ");
    if(this.rules.get(id)?.some(v=>v.rule.when==="inspect"))return "Ya revisaste esto o todavía falta cumplir una condición.";
    const key="visit/"+id+"/"+actor.id,again=this.completed.has(key);this.completed.add(key);
    return piece.kind==="resident" ? again?"El vecino se acuerda de vos: ¡otra vez por acá!":"El vecino saluda: ¡bienvenido a la cuadra!" : "Encontraste la marca del municipio.";
  }
}
