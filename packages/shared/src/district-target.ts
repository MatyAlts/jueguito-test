import type { ActorState,Phase,Vec3 } from "./protocol";
import type { Clue,DistrictState,Resident } from "./district";

export type DistrictTarget={kind:"clue";clue:Clue}|{kind:"resident";resident:Resident};
export function facesPoint(yaw:number,from:Vec3,to:Vec3) {
  const x=to.x-from.x,z=to.z-from.z,d=Math.hypot(x,z);
  return d<.6 || (-Math.sin(yaw)*x-Math.cos(yaw)*z)/d>.4;
}
export function districtTarget(actor:Pick<ActorState,"position"|"yaw">,district:DistrictState|undefined,
  phase:Phase,carrying:boolean):DistrictTarget|undefined {
  if(!district || phase==="lobby" || phase==="appraisal" || carrying)return;
  let best:DistrictTarget|undefined, nearest=2.2;
  function consider(target:DistrictTarget,position:Vec3) {
    const d=Math.hypot(position.x-actor.position.x,position.z-actor.position.z);
    if(d>2.2 || (best && d>=nearest) || Math.abs(actor.position.y-position.y)>2
      || !facesPoint(actor.yaw,actor.position,position))return;
    best=target;nearest=d;
  }
  for(const clue of district.clues)consider({kind:"clue",clue},clue.position);
  for(const clue of district.community??[])consider({kind:"clue",clue},clue.position);
  for(const resident of district.residents)consider({kind:"resident",resident},resident.position);
  return best;
}

