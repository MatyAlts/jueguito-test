import type * as T from "three";
import { createAvatar } from "./avatar";
import type { MatchState } from "../../../packages/shared/src/protocol";

export function createGuest(scene:T.Scene) {
  const avatar=createAvatar("Doña Porota",3);
  avatar.root.visible=false;scene.add(avatar.root);
  return (match:MatchState|undefined)=>{
    const guest=match?.guest;
    avatar.root.visible=Boolean(guest);
    if(!guest || !match) return;
    avatar.root.position.copy(guest.position);
    avatar.root.rotation.y=guest.yaw;
    avatar.update({id:"guest",name:"Doña Porota",team:3,position:guest.position,yaw:guest.yaw,
      face:{gazeX:0,gazeY:.1,mouth:.22,emotion:6},velocity:{x:0,y:0,z:guest.inside?0:1},
      downUntil:0,acknowledged:0},Math.floor(match.elapsed*30),match.elapsed);
  };
}
