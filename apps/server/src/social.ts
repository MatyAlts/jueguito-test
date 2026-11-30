import {NeighborhoodLayout} from "../../../packages/shared/src/layout.js";
import { characters,characterIndex } from "../../../packages/shared/src/content/characters.js";
import { neighborhoodItems } from "../../../packages/shared/src/content/props.js";
import { nextBaseStage } from "../../../packages/shared/src/content/building.js";

import { socialKinds,type SocialEvent,type SocialKind } from "../../../packages/shared/src/social.js";
import type { ActorState,PropState,Vec3,MatchState } from "../../../packages/shared/src/protocol.js";

function aimedAt(actor:ActorState,origin:Vec3,props:PropState[],layout:NeighborhoodLayout) {
  const fx=-Math.sin(actor.yaw),fz=-Math.cos(actor.yaw);
  const points:Array<{label:string;position:Vec3}>=[];
  for(const p of props)if(!p.holder)points.push({label:p.material??(p.item?neighborhoodItems[p.item].name:({brick:"ladrillo",bucket:"balde",ball:"pelota"})[p.kind]),position:p.position});
  const station=layout.station(origin,actor.yaw);
  if(station)return {label:station.label,position:layout.shopPoint({x:station.x,y:.85,z:station.z})};
  for(let i=0;i<4;i++)points.push({label:"parcela "+(i+1),position:layout.site(i)});
  let best:number=Infinity, target:{label:string;position:Vec3}|undefined;
  for(const p of points){
    const dx=p.position.x-origin.x,dz=p.position.z-origin.z,dot=dx*fx+dz*fz;
    const side=Math.abs(dx*fz-dz*fx);
    if(dot<=0 || dot>22 || side>Math.max(.68,dot*.12))continue;
    const score=side*5+dot*.1;if(score<best){best=score;target=p;}
  }
  return target??{label:"este lugar",position:{x:Math.min(42,Math.max(-42,origin.x+fx*5)),y:origin.y,z:Math.min(42,Math.max(-42,origin.z+fz*5))}};
}
export class SocialSignals {
  private sequence=0;
  private readonly last=new Map<string,number>();
  forget(id:string){this.last.delete(id);}
  create(raw:unknown,actor:ActorState,origin:Vec3,props:PropState[],tick:number,match?:MatchState,layout=new NeighborhoodLayout()):SocialEvent|undefined{
    if(!raw || typeof raw!=="object" || Object.keys(raw).length!==1 || !("kind" in raw)
      || !socialKinds.includes(raw.kind as SocialKind) || actor.bot || tick-(this.last.get(actor.id)??-40)<24)return;
    this.last.set(actor.id,tick);
    const kind=raw.kind as SocialKind,character=characterIndex(actor.character),person=characters[character];
    const target=kind==="ping"?aimedAt(actor,origin,props,layout):{label:actor.name,position:{...origin}};
    const material=nextBaseStage(match?.houses[actor.team]?.built??0)?.material??"materiales";
    const text=kind==="ping"?"Mirá: "+target.label+".":kind==="help"?"¡Dame una mano acá!":
      kind==="material"?"¡Traé "+material+" a nuestra obra!":kind==="gesture"?person.greet:kind==="cry"?person.cry:person.laugh;
    return {id:++this.sequence,kind,actorId:actor.id,name:actor.name,team:actor.team,character,text,target:target.label,position:{...target.position}};
  }
}

