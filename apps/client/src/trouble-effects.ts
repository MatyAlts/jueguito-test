import * as T from "three";
import type {ActorState, Trouble} from "../../../packages/shared/src/protocol";
import { createAvatar } from "./avatar";
import { troublePoint } from "../../../packages/shared/src/content/shop";

export function createTroubleEffects(scene:T.Scene, product:(sku:string)=>T.Mesh){
  const tint=new T.MeshStandardMaterial({color:0xe059bd,roughness:.8});
  const bugMaterial=new T.MeshBasicMaterial({color:0x342820});
  const paint=new T.CircleGeometry(1,12),bug=new T.SphereGeometry(.039,5,4);
  type Effect={root:T.Group;item:T.Mesh;flies:T.Mesh[];inspector?:ReturnType<typeof createAvatar>};
  const active=new Map<string,Effect>();
  function add(issue:Trouble):Effect{
    const root=new T.Group(),item=product(issue.id);
    root.add(item);scene.add(root);
    item.scale.setScalar(1.4);
    const effect:Effect={root,item,flies:[]};
    if(issue.id==="paint"){
      for(let i=0;i<17;i++){
        const mark=new T.Mesh(paint,tint);
        mark.position.set(Math.sin(i*4.4)*3.3,.8+Math.sin(i*5.2)*.62,-1.42);
        mark.scale.set(.38+(i%3)*.14,.48+(i%4)*.11,1);root.add(mark);
      }
    }
    if(issue.id==="trash"){
      for(const x of [-.59,.5]){
        const bag=product("trash");bag.position.set(x,0,.15);root.add(bag);
      }
      for(let i=0;i<6;i++){
        const fly=new T.Mesh(bug,bugMaterial);root.add(fly);effect.flies.push(fly);
      }
    }
    if(issue.id==="report"){
      const visitor=createAvatar("Inspector Gutiérrez",2);
      visitor.root.position.set(.75,0,0);root.add(visitor.root);effect.inspector=visitor;
    }
    return effect;
  }
  return (troubles:Trouble[],tick:number,now:number)=>{
    const live=new Set<string>();
    for(const issue of troubles){
      const key=issue.target+":"+issue.id;live.add(key);
      let e=active.get(key);
      if(!e){e=add(issue);active.set(key,e);}
      const position=issue.position??troublePoint(issue.id,issue.target);
      e.root.position.set(position.x,position.y+.24,position.z);
      e.item.position.y=.06+.09*Math.abs(Math.sin(now*.007));
      e.item.rotation.y=issue.yaw??Math.sin(now*.002)*.3;
      e.flies.forEach((fly,i)=>fly.position.set(Math.sin(now*.008+i)*.54,.75+Math.sin(now*.009+i)*.24,Math.cos(now*.007+i*.4)*.46));
      if(e.inspector){
        const actor:ActorState={id:"inspector",name:"Inspector Gutiérrez",team:2,position,velocity:{x:0,y:0,z:0},
          yaw:0,face:{gazeX:Math.sin(now*.001),gazeY:-.2,mouth:.25,emotion:4},downUntil:0,acknowledged:0};
        e.inspector.update(actor,tick,now/1000);
      }
    }
    for(const [key,e] of active)if(!live.has(key)){e.inspector?.dispose();e.root.removeFromParent();active.delete(key);}
  };
}

