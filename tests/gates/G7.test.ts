import { NeighborhoodShop } from "../../apps/server/src/shop";
import { site } from "../../apps/server/src/construction";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { stations } from "../../packages/shared/src/content/shop";
import { sabotageVoice } from "../../packages/shared/src/content/sabotages";
import type { ActorState } from "../../packages/shared/src/protocol";
import { describe, expect, it, vi } from "vitest";
import { SABOTAGES, DEFENSES, inspectorFine, theftAmount } from "../../packages/shared/src/content/sabotages";
import { MatchEngine, BASE_COMPLETE } from "../../packages/shared/src/match";
import { SabotageSystem } from "../../packages/shared/src/sabotage";

function setup() {
  const match=new MatchEngine(7285,false,1);
  for(let i=0;i<BASE_COMPLETE;i++) match.contribute(1);
  for(const house of match.state.houses) house.money=200;
  const effect=vi.fn();
  const system=new SabotageSystem(match,{effect});
  return { match,system,effect,victim:match.state.houses[1] };
}

describe.each(SABOTAGES)("$name",def=>{
  it("warns before activation, resolves the effect, preserves the house and protects the repaired plot",()=>{
    const {match,system,effect,victim}=setup(), budget=match.state.houses[0].money;
    const expectedCost=system.price(def.id,0);
    expect(system.install(def.id,0,1)).toBe(true);
    expect(match.state.houses[0].money).toBe(budget-expectedCost);
    expect(match.state.headline).toContain(def.warning);
    const t=system.state.troubles[0];
    expect(t.counter).toBe(def.counter);
    expect(t.activeAt).toBeGreaterThan(t.warnedAt);
    system.step(def.warningSeconds-0.001);
    expect(effect).not.toHaveBeenCalled();
    system.step(0.001);
    expect(system.isActive(def.id,1)).toBe(true);
    expect(effect).toHaveBeenCalledExactlyOnceWith(def.id,1,0,true);
    if(def.id==="power" || def.id==="water") expect(victim[def.id]).toBe(false);
    if(def.id==="pizza") expect(victim.door).toBe(false);
    if(def.id==="report") expect(victim.fines).toBe(inspectorFine);
    if(def.id==="theft") expect(victim.money).toBe(200-theftAmount);
    expect(victim.damage).toBe(def.penalty);
    expect(victim.appraisal.damage).toBe(-def.penalty*12);
    expect(system.install(def.id,0,2)).toBe(false);
    expect(system.repair(def.id,1,"Marta")).toBe(true);
    expect(system.repair(def.id,1,"Marta")).toBe(false);
    system.step(def.repairSeconds-0.01);
    expect(system.isActive(def.id,1)).toBe(true);
    system.step(0.01);
    expect(system.state.troubles).toHaveLength(0);
    expect(effect).toHaveBeenLastCalledWith(def.id,1,0,false);
    expect(victim.built).toBe(BASE_COMPLETE);
    expect(victim.water && victim.power && victim.door).toBe(true);
    expect(victim.fines).toBe(0);expect(victim.damage).toBe(0);expect(victim.money).toBe(200);
    expect(system.install(def.id,2,1)).toBe(false);
    system.step(19.99);expect(system.install(def.id,2,1)).toBe(false);
    system.step(0.011);expect(system.install(def.id,2,1)).toBe(true);
  });

  it("supports cooperation, clean expiry and a complete match even when neither player repairs",()=>{
    const {system,match,victim}=setup();
    system.install(def.id,0,1);
    system.step(def.warningSeconds);
    system.repair(def.id,1,"Marta");system.repair(def.id,1,"Lucho");
    const duo=Math.max(3,def.repairSeconds/2);
    expect(duo).toBeLessThan(def.repairSeconds);
    system.step(duo-0.005);expect(system.isActive(def.id,1)).toBe(true);
    system.step(0.006);expect(system.isActive(def.id,1)).toBe(false);
    system.step(80);expect(system.install(def.id,0,1)).toBe(true);
    system.step(def.duration+def.warningSeconds+1);
    expect(system.state.troubles).toHaveLength(0);
    expect(victim.built).toBe(BASE_COMPLETE);
    match.advance(960);expect(match.state.phase).toBe("appraisal");
    expect(match.state.winner).not.toBeNull();
  });
});

it.each(DEFENSES)("$name blocks its named threat and leaves a reachable weakness",def=>{
  const {system,victim}=setup();
  expect(system.addDefense(1,def.id)).toBe(true);
  expect(victim.money).toBe(200-def.cost);
  expect(system.addDefense(1,def.id)).toBe(false);
  expect(system.install(def.blocks[0],0,1)).toBe(false);
  const unguarded=SABOTAGES.find(s=>!(def.blocks as readonly string[]).includes(s.id))!;
  expect(def.weakness).toBeTruthy();
  expect(system.install(unguarded.id,0,1)).toBe(true);
});

it("applies last-place discount and never charges for paid stock twice",()=>{
  const {match,system}=setup();
  expect(system.price("power",0)).toBeLessThan(system.price("power",1));
  match.state.houses[0].money=0;
  expect(system.install("power",0,1)).toBe(false);
  expect(system.install("power",0,1,true)).toBe(true);
  expect(system.addDefense(0,"alarm",true)).toBe(true);
  expect(match.state.houses[0].money).toBe(0);
});

it("disarms the visible fuse before any physical impulse",()=>{
  const {system,effect}=setup();
  system.install("bang",0,1);
  system.repair("bang",1,"Pato");
  system.step(5);
  expect(effect).not.toHaveBeenCalled();
  expect(system.state.troubles).toHaveLength(0);
});

it("does not create an electricity installation on an empty plot",()=>{
  const {system,match}=setup();
  system.install("power",1,0);
  system.step(90);
  expect(match.state.houses[0].power).toBe(false);
});

it.each(SABOTAGES)("moves $name through the real shelf, checkout, placement and world effects",async def=>{
  const {match,victim}=setup();
  const physics=await NeighborhoodPhysics.create();
  try {
    const shop=new NeighborhoodShop(match,physics,923);
    const target=site(1), zero={x:0,y:0,z:0};
    const actor:ActorState={id:"profe",name:"Marce",team:0,position:zero,velocity:zero,acknowledged:0,
      downUntil:0,yaw:0,face:{gazeX:0,gazeY:0,mouth:0,emotion:0}};
    const occupant={...actor,id:"rulo",name:"Rulo",team:1};
    physics.addActor(actor.id,zero);physics.addActor(occupant.id,target);
    shop.observe(occupant);
    shop.state.tools[1].push("drill");
    for(const sku of [def.id,"cash"]) {
      const station=stations.find(s=>s.sku===sku)!;
      physics.correctActor(actor.id,{x:station.x,y:0,z:station.z+0.86},zero,0);
      expect(shop.interact(actor,"grab")).toBe(true);
      expect(shop.state.cargo[actor.id]).toEqual({sku:def.id,paid:sku==="cash"});
    }
    const paid=match.state.houses[0].money;
    physics.correctActor(actor.id,target,zero,0);
    expect(shop.interact(actor,"grab")).toBe(true);
    expect(shop.state.cargo[actor.id]).toBeUndefined();
    expect(match.state.houses[0].money).toBe(paid);
    physics.correctActor(actor.id,{x:0,y:0,z:0},zero,0);
    shop.step(def.warningSeconds);
    expect(shop.state.troubles).toHaveLength(1);
    if(def.id==="letter"){
      expect(physics.actor(occupant.id)!.downUntil).toBe(0);
      expect(shop.interact(occupant,"grab")).toBe(true);
    }
    const down=physics.actor(occupant.id)!.downUntil-physics.tick;
    if(["banana","cement","goose","letter","bang","sprinkler"].includes(def.id)) {
      expect(down).toBeGreaterThan(0);
      expect(down/30).toBeLessThanOrEqual(3);
    }
    if(def.id==="tool") expect(shop.state.tools[1]).not.toContain("drill");
    if(def.id==="helium" || def.id==="gnome") {
      const modifiers=sabotageVoice(shop.state.troubles,def.warningSeconds,1,0,target);
      if(def.id==="helium") expect(modifiers.pitchRatio).toBeGreaterThan(1);
      else {
        expect(modifiers.relayed).toBe(true);
        expect(sabotageVoice(shop.state.troubles,def.warningSeconds,1,3,target).relayed).toBe(false);
        expect(sabotageVoice(shop.state.troubles,def.warningSeconds,1,0,zero).relayed).toBe(false);
      }
    }
    if(def.id==="letter") for(let i=0;i<=down;i++) physics.step();
    function walkThroughEntrance() {
      physics.correctActor(occupant.id,{x:target.x,y:0,z:target.z+1.8},zero,0);
      for(let n=0;n<32;n++){
        physics.setIntent(occupant.id,{sequence:n,strafe:0,forward:1,jump:false,sprint:false,action:"none",yaw:0,face:actor.face});
        physics.step();
      }
      return physics.actor(occupant.id)!.position.z;
    }
    const barrier=def.id==="pizza" || def.id==="barricade";
    if(barrier) expect(walkThroughEntrance()).toBeGreaterThan(target.z-0.8);
    physics.correctActor(occupant.id,target,zero,0);
    expect(shop.interact(occupant,"grab")).toBe(true);
    shop.step(def.repairSeconds);
    expect(shop.state.troubles).toHaveLength(0);
    expect(victim.built).toBe(BASE_COMPLETE);
    if(barrier) expect(walkThroughEntrance()).toBeLessThan(target.z-1.8);
    if(def.id==="tool") expect(shop.state.tools[1]).toEqual(["drill"]);
  } finally { physics.dispose(); }
});


