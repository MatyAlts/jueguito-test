import * as T from "three";
import type {ActorState,Snapshot,Vec3} from "../../../../packages/shared/src/protocol";
import type {ResidentId} from "../../../../packages/shared/src/district";
import {districtTarget} from "../../../../packages/shared/src/district-target";
import {createAvatar} from "../avatar";
import {clueModel,dog,truck,model} from "./models";
import {createDistrictEvents} from "./events";
const labels:Record<ResidentId,string>={porota:"Doña Porota",inspector:"Inspector Gutiérrez",rulo:"Rulo, repartidor",chorizo:"Chorizo",patrol:"Patrulla municipal"};
const verbs:Record<ResidentId,string>={porota:"charlar con Doña Porota",inspector:"hablar con el inspector",rulo:"desviar el reparto",chorizo:"darle pan a Chorizo",patrol:"hablar con la patrulla"};
export function createDistrictScene(scene:T.Scene,volume=()=>1,caption?:(name:string,pos:T.Vector3)=>void){
  const group=new T.Group();scene.add(group);
  const nodes=new Map<string,T.Object3D>(),avatars=new Map<string,ReturnType<typeof createAvatar>>();
  const walked=new Map<string,{x:number;z:number;speed:number}>();
  const event=createDistrictEvents(scene,volume,caption),listener=new T.Vector3();
  const lamp=new T.PointLight(0xffcd68,0,4,1.5);group.add(lamp);
  function resident(id:ResidentId){
    if(id==="chorizo")return dog();
    if(id==="rulo"||id==="patrol")return truck(id==="patrol");
    const avatar=createAvatar(labels[id],id==="porota"?2:0,id==="porota"?3:4);
    avatars.set(id,avatar);
    avatar.root.add(id==="inspector"?model(({box})=>{box(.40,.54,.05,0x9b7045,.37,.97,-.21);box(.32,.40,.02,0xe8d9aa,.37,.98,-.25);}):
      model(({box})=>{box(.33,.52,.08,0xf7dfbe,0,.9,-.21);box(.17,.12,.06,0xbd846e,0,.89,-.25);}));
    return avatar.root;
  }
  return {unlock:event.unlock,dispose:event.dispose,frame(snapshot:Snapshot,own:ActorState,now:number,dt:number){
    const district=snapshot.district;
    event.update(district?.event?.id??"",now,listener.copy(own.position));group.visible=!!district;if(!district)return "";
    const seen=new Set<string>();
    function place(id:string,p:Vec3,create:()=>T.Object3D){
      let node=nodes.get(id);
      if(!node){node=create();nodes.set(id,node);group.add(node);node.position.copy(p);}
      node.visible=true;seen.add(id);node.position.lerp(p,1-Math.exp(-dt*13));
      return node;
    }
    for(const r of district.residents){
      const n=place(r.id,r.position,()=>resident(r.id));
      // ODD-08: giro suave, paso según la velocidad real y mirada al vecino que tiene cerca.
      const before=walked.get(r.id)??{x:n.position.x,z:n.position.z,speed:0};
      const measured=dt>0?Math.hypot(n.position.x-before.x,n.position.z-before.z)/dt:0;
      before.speed+=(Math.min(5,measured)-before.speed)*(1-Math.exp(-dt*8));before.x=n.position.x;before.z=n.position.z;
      walked.set(r.id,before);
      const turn=Math.atan2(Math.sin(r.yaw-n.rotation.y),Math.cos(r.yaw-n.rotation.y));
      n.rotation.y+=turn*(1-Math.exp(-dt*10));
      const dx=own.position.x-n.position.x,dz=own.position.z-n.position.z,near=Math.hypot(dx,dz)<6;
      const side=Math.atan2(Math.sin(Math.atan2(-dx,-dz)-n.rotation.y),Math.cos(Math.atan2(-dx,-dz)-n.rotation.y));
      const gaze=near&&Math.abs(side)<1.6?Math.max(-1,Math.min(1,-side/1.2)):Math.sin(now*.001)*.47;
      if(r.id==="chorizo"){n.rotation.z=.045*Math.sin(now*.012);n.position.y+=Math.abs(Math.sin(now*.009))*.025;}
      const yaw=n.rotation.y,velocity={x:-Math.sin(yaw)*before.speed,y:0,z:-Math.cos(yaw)*before.speed};
      avatars.get(r.id)?.update({...own,yaw,position:r.position,velocity,downUntil:0,emote:undefined,placing:undefined,face:{gazeX:gaze,gazeY:0,mouth:.12,brow:.2,emotion:0}},snapshot.tick,now/1000);
    }
    for(const clue of district.clues){
      place(clue.id,clue.position,()=>clueModel(clue.id));
      if(clue.id==="tito-light-1"){lamp.position.copy(clue.position);lamp.position.y+=1.48;lamp.intensity=snapshot.phase==="night"?6:0;}
    }
    for(const [id,node] of nodes)if(!seen.has(id))node.visible=false;
    const carrying=!!snapshot.shop?.cargo[own.id] || snapshot.props.some(prop=>prop.holder===own.id || prop.partner===own.id);
    const target=districtTarget(own,district,snapshot.phase,carrying);
    if(target?.kind==="clue")return "Clic para investigar · "+target.clue.label;
    if(target?.kind==="resident")return "Clic para "+verbs[target.resident.id]+" · "+target.resident.activity;
    return "";
  }};
}


