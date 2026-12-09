import { beforeEach, afterEach, expect, it } from "vitest";
import { NeighborhoodShop } from "../../apps/server/src/shop";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { MatchEngine } from "../../packages/shared/src/match";
import { stations,skuPrice,shopPrice,maxBetsPerRound,stake } from "../../packages/shared/src/content/shop";
import type {ActorState} from "../../packages/shared/src/protocol";

const a:ActorState={id:"customer",name:"Nico",team:0,bot:false,position:{x:0,y:0,z:4},velocity:{x:0,y:0,z:0},yaw:0,
  acknowledged:0,downUntil:0,face:{gazeX:0,gazeY:0,emotion:0,mouth:0}};
let physics:NeighborhoodPhysics,match:MatchEngine,shop:NeighborhoodShop;
beforeEach(async()=>{
  physics=await NeighborhoodPhysics.create();physics.addActor(a.id,a.position);
  match=new MatchEngine(42,false,1);shop=new NeighborhoodShop(match,physics,42);
});
afterEach(()=>physics.dispose());
function clickAt(id:string) {
  const s=stations.find(station=>station.id===id)!;
  physics.correctActor(a.id,{x:s.x,y:0,z:s.z+.82},{x:0,y:0,z:0},0);
  return shop.interact(a,"grab");
}
it("charges at the register and keeps the item on failed placement",()=>{
  expect(clickAt("shelf-power")).toBe(true);
  expect(shop.state.cargo[a.id]).toEqual({sku:"power",paid:false});
  const funds=match.state.houses[0].money;
  expect(clickAt("cash")).toBe(true);
  expect(shop.state.cargo[a.id].paid).toBe(true);
  expect(match.state.houses[0].money).toBe(funds-skuPrice("power"));
  physics.correctActor(a.id,{x:-24,y:0,z:-19},a.velocity,0);
  shop.interact(a,"grab");expect(shop.state.cargo[a.id]).toBeDefined();
  physics.correctActor(a.id,{x:24,y:0,z:-19},a.velocity,0);
  shop.interact(a,"grab");shop.step(.1);
  expect(shop.state.cargo[a.id]).toBeUndefined();
  expect(shop.state.troubles[0]).toMatchObject({source:0,target:1,id:"power"});
});
it("records theft and honors the trailing team discount",()=>{
  for(let i=0;i<3;i++) match.contribute(1);
  expect(shopPrice("power",0,match.state.houses)).toBeLessThan(skuPrice("power"));
  clickAt("shelf-power");
  physics.correctActor(a.id,{x:1,y:0,z:5},a.velocity,0);
  shop.step(1.1);
  expect(match.state.houses[0].fines).toBeGreaterThan(skuPrice("power")*.7);
  expect(shop.state.debts[0]).toBe(shopPrice("power",0,match.state.houses));
});
it("caps bets per round and keeps an off switch for local rules",()=>{
  match.state.houses[0].money=200;
  clickAt("bet-chori");expect(match.state.houses[0].money).toBe(200);
  match.advance(660);expect(match.state.phase).toBe("night");
  for(let i=0;i<maxBetsPerRound;i++) clickAt("bet-neighbor");
  expect(match.state.houses[0].money).toBe(200-maxBetsPerRound*stake);
  clickAt("bet-chori");expect(match.state.houses[0].money).toBe(200-maxBetsPerRound*stake);
  shop=new NeighborhoodShop(match,physics,42,false);
  clickAt("bet-chickens");expect(match.state.houses[0].money).toBe(200-maxBetsPerRound*stake);
});

