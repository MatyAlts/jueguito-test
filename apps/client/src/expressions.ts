import type { ActorState,Face,Snapshot,Vec3 } from "../../../packages/shared/src/protocol";
const clamp=(n:number)=>Math.max(-1,Math.min(1,n));
export function createExpressionController() {
  const history=new Map<string,Vec3>();
  let lastTick=-1, flying:Vec3|undefined, impactAt=-10000, previousBuilt=0, proudUntil=0;
  let x=0,y=0,previousTime=0;
  return {update(base:Face,actor:ActorState,state:Snapshot,manual:boolean,microphone:number,tracked:Partial<Face>|undefined,now:number):Face {
    const px=actor.position.x,pz=actor.position.z, dt=Math.min(.15,(now-previousTime)/1000);
    previousTime=now;
    if(state.tick!==lastTick) {
      const elapsed=Math.max(1,state.tick-lastTick)/30;
      let fastest=4;flying=undefined;
      for(const prop of state.props){
        const old=history.get(prop.id), p=prop.position;
        if(old && !prop.holder && Math.hypot(p.x-px,p.z-pz)<9 && p.y>.6){
          const speed=Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z)/elapsed;
          if(speed>fastest){fastest=speed;flying=p;impactAt=now;}
        }
        history.set(prop.id,{...p});
      }
      const built=state.match?.houses[actor.team]?.built??0;
      if(built>previousBuilt)proudUntil=now+1400;
      previousBuilt=built;lastTick=state.tick;
    }
    let focus=flying, priority=0;
    if(!focus) for(const other of state.actors){
      if(other.id===actor.id || other.face.mouth<.12) continue;
      const d=Math.hypot(other.position.x-px,other.position.z-pz);
      const score=other.face.mouth/(1+d*.25);
      if(d<10 && score>priority){priority=score;focus={...other.position,y:other.position.y+1.64};}
    }
    let gazeX=base.gazeX,gazeY=base.gazeY;
    if(!manual && focus) {
      const dx=focus.x-px,dz=focus.z-pz,yaw=actor.yaw;
      const side=dx*Math.cos(yaw)-dz*Math.sin(yaw);
      const ahead=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
      gazeX=clamp(side/Math.max(.8,Math.abs(ahead)));
      gazeY=clamp((focus.y-actor.position.y-1.65)/Math.max(.8,Math.hypot(dx,dz)));
    }
    const incident=state.shop?.troubles.find(t=>t.target===actor.team);
    const reaction=actor.downUntil>state.tick?5:now-impactAt<700?1:incident?.id==="trash"?3:
      incident?.id==="goose"?2:incident?4:now<proudUntil?6:0;
    const smooth=1-Math.exp(-Math.max(0,dt)*18);
    x+=(gazeX-x)*smooth;y+=(gazeY-y)*smooth;
    const observed=manual?undefined:tracked;
    return {cross:manual?base.cross??0:0,gazeX:observed?.gazeX??x,gazeY:observed?.gazeY??y,
      mouth:Math.min(1,Math.max(manual?base.mouth:0,observed?.mouth??0,microphone)),
      brow:observed?.brow??base.brow??0,emotion:manual?base.emotion:reaction||base.emotion};
  }};
}

