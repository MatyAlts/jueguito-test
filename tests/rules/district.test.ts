import { afterEach,beforeEach,expect,it } from "vitest";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { MatchEngine } from "../../packages/shared/src/match";
import { NeighborhoodShop } from "../../apps/server/src/shop";
import { NeighborhoodDistrict } from "../../apps/server/src/district";
import { districtEvents,eventInterval } from "../../packages/shared/src/content/district-events";
import { mysteries } from "../../packages/shared/src/content/mysteries";
import { checkout } from "../../packages/shared/src/content/shop";
import type { ActorState,InputIntent,Vec3 } from "../../packages/shared/src/protocol";

let physics:NeighborhoodPhysics,match:MatchEngine,shop:NeighborhoodShop,district:NeighborhoodDistrict;
const face={gazeX:0,gazeY:0,mouth:0,emotion:0};
const click:InputIntent={face,sequence:1,forward:0,strafe:0,yaw:0,sprint:false,jump:false,action:"grab"};
const actor:ActorState={id:"yani",team:0,name:"Yani",face,yaw:0,position:{x:0,y:0,z:8},velocity:{x:0,y:0,z:0},downUntil:0,acknowledged:0};
const partner:ActorState={...actor,id:"walter",name:"Walter",position:{x:6,y:0,z:8}};
const zero={x:0,y:0,z:0};
beforeEach(async()=>{
  physics=await NeighborhoodPhysics.create();physics.stockMaterials();
  match=new MatchEngine(5,false,1);shop=new NeighborhoodShop(match,physics,5);district=new NeighborhoodDistrict(match,physics,5,shop);
  for(const a of [actor,partner]) physics.addActor(a.id,a.position);
});
afterEach(()=>physics.dispose());
function stand(a:ActorState,where:Vec3){physics.correctActor(a.id,{...where,y:0},zero,0);}
function point(id:string){return district.state.clues.find(c=>c.id===id)!.position;}

it("rotates the complete event deck with effective blackouts, physical deliveries, sales and audible vendors",()=>{
  const ids:string[]=[],times:number[]=[],audio=new Set<string>();
  const built=match.state.houses[0];built.built=12;built.power=true;
  let previous:string|undefined;
  // Advance one second of game time in thirty normal Rapier steps.
  for(let tick=0;tick<30*(12+eventInterval*15);tick++){
    district.step(1/30,[actor]);match.advance(1/30);physics.step();
    if(tick%30)continue;
    const event=district.state.event;
    if(event && previous!==event.id){
      ids.push(event.id);times.push(match.state.elapsed);previous=event.id;
      if(["icecream","sharpener","gas"].includes(event.id)){
        expect(district.state.feed.some(line=>line.style==="audio" && line.text===districtEvents.find(e=>e.id===event.id)!.message)).toBe(true);
        audio.add(event.id);
      }
      if(event.id==="blackout")expect(built.power).toBe(false);
      if(event.id==="truck" || event.id==="delivery")expect(physics.props().some(p=>p.id.startsWith("delivery-"))).toBe(true);
      if(event.id==="sale"){
        shop.state.cargo[actor.id]={paid:false,sku:"banana"};
        stand(actor,{...checkout,y:0});
        expect(district.interact(actor,click,[actor])).toContain("devolvió tres pesos");
        expect(shop.state.cargo[actor.id]?.paid).toBe(true);
        delete shop.state.cargo[actor.id];
      }
    }
    if(!event)previous=undefined;
    if(ids.length===15 && !event)break;
  }
  expect(new Set(ids)).toEqual(new Set(districtEvents.map(e=>e.id)));
  expect(audio.size).toBe(3);
  expect(built.power).toBe(true);
  expect(times.slice(1).every((t,i)=>t-times[i]<30)).toBe(true);
  expect(district.state.feed.length).toBeLessThanOrEqual(12);
});

it("rejects remote and out-of-order clues, requires witnesses/night and awards each mystery only once",()=>{
  const actors=[actor,partner],notes:string[]=[];
  stand(actor,{x:39,y:0,z:39});
  expect(district.mysteries.inspect(actor,"phone-1",actors)).toBe("");
  stand(actor,point("phone-1"));expect(district.interact(actor,click,actors)).toContain("Primero");
  // Leave all gnomes unobserved long enough to meet in the square.
  for(let i=0;i<200;i++)district.mysteries.step(.2,[]);
  for(const definition of mysteries){
    for(let i=0;i<definition.steps.length;i++){
      const id=definition.id+"-"+i,p=point(id);stand(actor,p);
      const condition=definition.steps[i].condition;
      if(condition==="together"){
        stand(partner,{x:40,y:0,z:40});
        expect(district.interact(actor,click,actors)).toContain("otro vecino");stand(partner,p);
      }
      if(condition==="night"){
        expect(district.interact(actor,click,actors)).toContain("noche");
        match.advance(670);
      }
      const message=district.interact(actor,click,actors,n=>notes.push(n.id));
      expect(message).toBeTruthy();
      if(i===definition.steps.length-1){
        expect(district.state.discoveries[actor.id]).toContain(definition.id);
        expect(district.state.discoveries[partner.id]).toContain(definition.id);
        if(definition.id==="phone"){
          expect(shop.state.cargo[actor.id]?.paid).toBe(true);delete shop.state.cargo[actor.id];
        }
        if(definition.id==="tunnel"){
          const before=physics.actor(actor.id)!.position;
          expect(district.interact(actor,click,actors)).toContain("otro lado");
          expect(Math.abs(physics.actor(actor.id)!.position.x-before.x)).toBeGreaterThan(20);
        }
      }
    }
  }
  expect(new Set(notes).size).toBe(district.state.clues.length);
  expect(match.state.houses[actor.team].secrets).toBe(5);
  expect(match.state.houses[actor.team].appraisal.secrets).toBeGreaterThan(0);
});

it("moves gnomes when unwatched and varies clue locations by match seed",()=>{
  const first=point("gnomes-0");const before={...first};
  actor.yaw=0;stand(actor,{x:first.x,y:0,z:first.z+2});
  district.mysteries.step(1,[actor]);expect(first).toEqual(before);
  actor.yaw=Math.PI;district.mysteries.step(1,[actor]);expect(first).not.toEqual(before);
  actor.yaw=0;
  const other=new NeighborhoodDistrict(match,physics,11,shop);
  expect(other.state.clues.map(c=>c.position)).not.toEqual(district.state.clues.map(c=>c.position));
});

it("registers a witnessed incident, summons the patrol and remembers a dog's friend and truck detour",()=>{
  const witness=district.residents.find("porota")!;
  Object.assign(witness.position,{x:24,y:0,z:-19});
  const culprit={...actor,team:2,name:"Elena"};
  stand(culprit,witness.position);
  for(const id of ["power","water","banana","paint","letter"] as const){
    const innocent={...partner,team:culprit.team,name:"Inocente"};
    stand(innocent,witness.position);
    stand(culprit,{...witness.position,x:witness.position.x+1.2});
    shop.state.cargo[culprit.id]={sku:id,paid:true};
    expect(shop.interact(culprit,"grab")).toBe(true);
    shop.step(.01);district.residents.witness([innocent,culprit],shop);
  }
  expect(district.residents.heat).toBe(5);
  expect(district.residents.find("patrol")).toBeDefined();
  expect(shop.state.troubles.every(t=>t.witnessName==="Doña Porota" && t.sourceName==="Elena")).toBe(true);
  expect(district.residents.visit(actor,"chorizo",undefined)).toContain("te sigue");
  stand(actor,district.residents.find("chorizo")!.position);district.residents.step(.2,[actor],undefined);
  expect(district.residents.find("chorizo")!.activity).toContain("pan");
  expect(district.residents.visit(actor,"rulo",undefined)).toContain("paquete");
  for(let i=0;i<300;i++)district.residents.step(.2,[actor],undefined);
  expect(physics.props().some(p=>p.id==="delivery-0")).toBe(true);
});

it("keeps the installer's identity out of public alerts when nobody witnesses the placement",()=>{
  const target={x:24,y:0,z:-19};
  Object.assign(district.residents.find("porota")!.position,{x:-27,y:0,z:27});
  stand(actor,target);
  shop.state.cargo[actor.id]={sku:"sign",paid:true};
  expect(shop.interact(actor,"grab")).toBe(true);
  shop.step(.01);district.residents.witness([actor],shop);
  const incident=shop.state.troubles[0];
  expect(shop.placement(incident)?.id).toBe(actor.id);
  expect(incident.sourceName).toBeUndefined();
  expect(incident.witnessName).toBeUndefined();
  expect(shop.state.notices.join(" ")).not.toContain(actor.name);
  expect(district.state.feed.some(b=>b.text.includes(actor.name))).toBe(false);
});
