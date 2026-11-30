import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { MatchEngine } from "../../packages/shared/src/match";
import type { ActorState } from "../../packages/shared/src/protocol";
import { ConstructionBots, requestedMaterial } from "../../apps/server/src/construction";

// A headless run advances the same authoritative steps as a live room.
export async function simulateNeighborhood(seed:number, short=false) {
  const engine=new MatchEngine(seed,short,1);
  const world=await NeighborhoodPhysics.create();
  const bots=new ConstructionBots();
  const actors:ActorState[]=Array.from({length:8},(_,i)=>{
    const team=i%4;
    return {id:"bot-"+i,name:"Vecino "+i,team,bot:true,acknowledged:0,downUntil:0,
      position:{x:[0,3,-3,6][team],y:0,z:8+Math.floor(i/4)*3},yaw:0,
      velocity:{x:0,y:0,z:0},face:{gazeX:0,gazeY:0,mouth:0,emotion:0}};
  });
  try {
    world.stockMaterials();
    for(const a of actors) world.addActor(a.id,a.position);
    const maxSteps=engine.state.duration*30+2;
    for(let i=0;i<maxSteps && engine.state.phase!=="appraisal";i++) {
      world.syncConstruction(engine.state.houses);
      for(const h of engine.state.houses) world.supply(h.team,requestedMaterial(h.built));
      bots.update(actors,world,engine);
      engine.advance(1/30);
      world.step();
    }
    return engine.state;
  } finally {world.dispose();}
}

