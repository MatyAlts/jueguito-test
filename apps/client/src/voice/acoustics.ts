import { neighborhoodSolids } from "../../../../packages/shared/src/content/movement";
import { sabotageVoice } from "../../../../packages/shared/src/content/sabotages";
import type {ActorState,Snapshot,Vec3} from "../../../../packages/shared/src/protocol";

interface Solid {x:number;y:number;z:number;width:number;height:number;depth:number}
function crosses(a:Vec3,b:Vec3,rect:Solid) {
  let enter=0,leave=1;
  for(const [axis,size] of [["x","width"],["y","height"],["z","depth"]] as const){
    const min=rect[axis]-rect[size]/2,max=rect[axis]+rect[size]/2,d=b[axis]-a[axis];
    if(Math.abs(d)<.0001){if(a[axis]<min||a[axis]>max)return false;continue;}
    const p=(min-a[axis])/d,q=(max-a[axis])/d;
    enter=Math.max(enter,Math.min(p,q));leave=Math.min(leave,Math.max(p,q));
    if(leave<=enter)return false;
  }
  return true;
}
function walls(state:Snapshot):Solid[] {
  const solids=[...neighborhoodSolids];
  for(const h of state.match?.houses??[]){
    const x=h.team%2?15:-15,z=h.team<2?-14:14;
    if(h.built>=4)solids.push({x,y:1.78,z:z-2.44,width:8,height:2.7,depth:.18});
    if(h.built>=5)solids.push({x:x-3.95,y:1.78,z,width:.18,height:2.7,depth:5});
    if(h.built>=6)solids.push({x:x+3.95,y:1.78,z,width:.18,height:2.7,depth:5});
    if(h.door)solids.push({x,y:1.5,z:z+2.5,width:1.48,height:2.14,depth:.16});
  }
  return solids;
}
export function voicePath(state:Snapshot,speaker:ActorState,listener:ActorState,charge:number) {
  const a={...speaker.position,y:speaker.position.y+1.5}, b={...listener.position,y:listener.position.y+1.5};
  const distance=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const effects=sabotageVoice(state.shop?.troubles??[],state.match?.elapsed??0,speaker.team,listener.team,speaker.position);
  const occluded=walls(state).some(s=>crosses(a,b,s));
  const item=state.props.find(p=>p.holder===speaker.id)?.item as string|undefined;
  const radio=item==="walkie" && charge>0;
  const intercept=state.props.some(p=>p.holder===listener.id && (p.item as string)==="walkie") && distance<7;
  const gate=(p:Vec3,t:number)=>Math.hypot(p.x-(t%2?15:-15),p.z-(t<2?-10:18))<1.3;
  const intercom=(gate(a,listener.team)&&Math.hypot(b.x-(listener.team%2?15:-15),b.z-(listener.team<2?-14:14))<5);
  const mode=effects.relayed?"gnomo":radio&&(speaker.team===listener.team||intercept)?"walkie":
    intercom?"portero":item==="megaphone"?"megáfono":"cercanía";
  const direct=mode==="walkie"||mode==="gnomo"||mode==="portero";
  const range=mode==="megáfono"?50:28;
  const audible=radio ? speaker.team===listener.team||intercept||effects.relayed : direct||distance<range;
  const gain=direct?.78:(!audible?0:(occluded?.28:1)*Math.max(0,1-distance/range));
  return {mode,distance,audible,occluded:occluded&&!direct,gain,cutoff:direct?3800:occluded?900:18000,
    pitch:effects.pitchRatio,refDistance:direct?100:mode==="megáfono"?8:2};
}

