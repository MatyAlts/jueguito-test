import { afterEach, beforeEach, expect, it } from "vitest";
import { ConstructionBots, applyAction, requestedMaterial, site, stepPlacements } from "../../apps/server/src/construction";
import { MatchEngine } from "../../packages/shared/src/match";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import type { ActorState, InputIntent } from "../../packages/shared/src/protocol";

let physics: NeighborhoodPhysics;
let match: MatchEngine;
const action: InputIntent = {sequence:1,forward:0,strafe:0,yaw:0,jump:false,sprint:false,action:"grab",
  face:{gazeX:0,gazeY:0,mouth:0,emotion:0}};
function actor(id:string,team:number):ActorState {
  return {id,name:id,bot:true,team,position:{x:team*1.2,y:0,z:8},velocity:{x:0,y:0,z:0},
    yaw:0,acknowledged:0,downUntil:0,face:action.face};
}
beforeEach(async()=>{
  physics=await NeighborhoodPhysics.create();
  physics.stockMaterials();
  match=new MatchEngine(42,true,1);
});
afterEach(()=>physics.dispose());

it("rejects a held brick at the cement stage without consuming it",()=>{
  const human=actor("Vecina",0);
  physics.addActor(human.id,{x:0,y:0,z:8});
  for(let i=0;i<10;i++) physics.step();
  applyAction(human,action,physics,match);
  physics.step();
  expect(physics.held(human.id)?.material).toBe("ladrillos");
  physics.correctActor(human.id,site(0),{x:0,y:0,z:0},0);
  expect(applyAction(human,action,physics,match)).toContain("cemento");
  expect(physics.held(human.id)?.material).toBe("ladrillos");
  expect(match.state.houses[0].built).toBe(0);
});

it("requires physical pickups and deliveries by visible bots in every quadrant",()=>{
  const bots=new ConstructionBots();
  const actors=[0,1,2,3].map(team=>actor("bot-"+team,team));
  for(const bot of actors) physics.addActor(bot.id,bot.position);
  let carrying=false;
  for(let i=0;i<3000;i++) { // ODD-08: cada entrega suma 3 s de ruedita
    for(const house of match.state.houses) physics.supply(house.team,requestedMaterial(house.built));
    bots.update(actors,physics,match);
    stepPlacements(actors,physics,match);
    physics.step();
    match.advance(1/30);
    carrying ||= physics.props().some(p=>p.holder?.startsWith("bot-"));
    if(match.state.houses.every(h=>h.built>=4)) break;
  }
  expect(carrying).toBe(true);
  for(const house of match.state.houses) expect(house.built).toBeGreaterThanOrEqual(4);
});

