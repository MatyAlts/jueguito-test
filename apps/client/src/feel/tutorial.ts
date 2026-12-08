import type {ActorState,Snapshot} from "../../../../packages/shared/src/protocol";
import type {NeighborhoodLayout} from "../../../../packages/shared/src/layout";
import {nextBaseStage} from "../../../../packages/shared/src/content/building";
import {inDeliveryZone} from "../../../../packages/shared/src/content/delivery";
import type {GameSettings} from "./settings";
import {keyText} from "./settings";

export function createTutorial(settings:GameSettings){
 const panel=document.getElementById("tutorial")!,line=document.getElementById("tutorial-line")!,progress=document.getElementById("tutorial-progress") as HTMLProgressElement;
 const key="vecinos.primera-pared.v1";
 let seen=false;try{seen=localStorage.getItem(key)!==null;}catch{/* Keep tutorial session-local. */}
 let start:number|undefined,hadMaterial=false,delivered=false,oldBuilt=0,round=-1,restart=false;
 function finish(){panel.hidden=true;seen=true;start=undefined;try{localStorage.setItem(key,"1");}catch{/* Still skipped. */}}
 document.getElementById("tutorial-skip")!.onclick=finish;
 document.getElementById("tutorial-again")!.onclick=()=>{restart=true;seen=false;start=undefined;document.getElementById("resume")!.click();};
 function bearing(local:ActorState,destination:{x:number;z:number}){
   const dx=destination.x-local.position.x,dz=destination.z-local.position.z,a=Math.atan2(dx,-dz)+local.yaw;
   return ["adelante","a la derecha","atrás","a la izquierda"][(Math.round(a/(Math.PI/2))%4+4)%4]+" a "+Math.round(Math.hypot(dx,dz))+" m";
 }
 return {hide(){panel.hidden=true;},update(s:Snapshot,local:ActorState,layout:NeighborhoodLayout){
   const m=s.match;if(!m||s.phase==="appraisal"||s.phase==="lobby"){panel.hidden=true;return;}
   if(seen){panel.hidden=true;return;}
   const h=m.houses.find(v=>v.team===local.team);if(!h)return;
   if(start===undefined||round!==m.round||restart){start=m.elapsed;round=m.round;hadMaterial=false;delivered=false;oldBuilt=h.built;restart=false;}
   const elapsed=m.elapsed-start,held=s.props.find(p=>p.holder===local.id&&p.material);
   const site=layout.site(local.team);
   if(hadMaterial&&!held&&h.built>oldBuilt&&inDeliveryZone(layout,local.team,local.position))delivered=true;
   oldBuilt=h.built;hadMaterial=!!held;
   // Queda aprendida recién al colocar un paquete; si no, vuelve en la próxima partida.
   if(delivered&&elapsed>=60){finish();return;}
   if(elapsed>=90){panel.hidden=true;return;}
   panel.hidden=false;progress.value=elapsed;const stage=nextBaseStage(h.built);
   const action=delivered?"¡Ahí encastró! Arrimá otro paquete o llamá a tu pareja con "+keyText(settings.value.keys.KeyQ)+" y clic.":held?"Traé "+held.material+" a tu parcela, "+bearing(local,site)+". Pisá la zona amarilla y hacé clic.":
     elapsed<12?"Movete con "+["KeyW","KeyA","KeyS","KeyD"].map(k=>keyText(settings.value.keys[k as "KeyW"])).join(" / ")+". Girá con el mouse y buscá el cartel Corralón.":
     "Buscá "+(stage?.material??"material")+" en el corralón, "+bearing(local,layout.dock(local.team))+". Acercate y hacé clic para levantar el paquete.";
   line.textContent=action;
 }};
}
