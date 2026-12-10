import { DEFENSES, SABOTAGES } from "../../../packages/shared/src/content/sabotages.js";
import { shopPrice, stationFront, stations } from "../../../packages/shared/src/content/shop.js";
import type { ActorState, Vec3 } from "../../../packages/shared/src/protocol.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";
import type { NeighborhoodShop } from "./shop.js";

interface Trip { sku:string; target:number; expires:number }
/** approach: dónde pararse frente a la góndola, del lado del pasillo (ODD-09: los muebles ya frenan). */
export interface ErrandGoal { key:string; destination:Vec3; inside:boolean; interact:boolean; approach?:Vec3 }

export type Difficulty = "calm" | "normal" | "spicy";
/** Cada cuánto van al súper y cuánto se defienden, según cómo juegan (ODD-10). */
const temper = {
  calm: { first: 35, every: 1.6, defend: .55, leader: false },
  normal: { first: 18, every: 1, defend: .35, leader: false },
  spicy: { first: 10, every: .6, defend: .3, leader: true },
} as const;

export class BotErrands {
  private readonly trips = new Map<string,Trip>();
  private readonly nextVisit = new Map<string,number>();
  constructor(private readonly random:()=>number, private readonly difficulty:Difficulty="normal") {}

  plan(actor:ActorState,match:MatchEngine,shop:NeighborhoodShop,carrying:boolean):ErrandGoal|undefined {
    if(carrying) return;
    const t=match.state.elapsed;
    const plot=(team:number)=>shop.layout.site(team);
    let trip=this.trips.get(actor.id);
    const cargo=shop.state.cargo[actor.id];
    const overBudget = cargo && !cargo.paid && shopPrice(cargo.sku,actor.team,match.state.houses)>match.state.houses[actor.team].money;
    if(trip && (t>=trip.expires || overBudget)) {
      if(cargo) shop.interact(actor,"throw");
      this.trips.delete(actor.id);
      return;
    }
    if(!trip && !cargo && shop.state.troubles.some(s=>s.target===actor.team)) {
      return {key:"repair",destination:plot(actor.team),inside:false,interact:true};
    }
    const mood=temper[this.difficulty];
    if(!this.nextVisit.has(actor.id)) this.nextVisit.set(actor.id,mood.first+this.random()*45);
    if(!trip && t>=this.nextVisit.get(actor.id)!) {
      this.nextVisit.set(actor.id,t+(65+this.random()*65)*mood.every);
      const house=match.state.houses[actor.team];
      const defend=this.random()<mood.defend;
      const goods=defend?DEFENSES.filter(d=>!shop.state.defenses[actor.team].includes(d.id)):SABOTAGES;
      const affordable=goods.filter(d=>d.cost<=house.money);
      if(!affordable.length) return;
      const item=affordable[Math.floor(this.random()*affordable.length)];
      const targets=match.state.houses.filter(h=>h.team!==actor.team);
      // Los picantes le apuntan al que va primero.
      const leader=targets.reduce((a,b)=>b.score>a.score||b.built>a.built?b:a);
      const target=mood.leader?leader.team:targets[Math.floor(this.random()*targets.length)].team;
      trip={sku:item.id,target:defend?actor.team:target,expires:t+45};
      this.trips.set(actor.id,trip);
    }
    if(!trip) return;
    if(cargo?.paid) {
      const party=match.state.party;
      if(party && party.team!==actor.team && SABOTAGES.some(s=>s.id===cargo.sku)) trip.target=party.team;
      return {key:"install-"+trip.target,destination:plot(trip.target),inside:false,interact:true};
    }
    const station=stations.find(s=>cargo?s.kind==="cash":s.sku===trip.sku)!;
    const front=stationFront(station);
    return {key:station.id,destination:shop.layout.shopPoint({x:station.x,y:0,z:station.z}),inside:true,interact:true,
      approach:shop.layout.shopPoint({x:front.x,y:0,z:front.z})};
  }

  use(actor:ActorState,shop:NeighborhoodShop) {
    const wasPaid=shop.state.cargo[actor.id]?.paid;
    shop.interact(actor,"grab");
    if(wasPaid) {
      if(shop.state.cargo[actor.id]) shop.interact(actor,"throw");
      this.trips.delete(actor.id);
    }
  }
}

/**
 * Adentro del súper (ODD-09) se rodea la caja por un costado y, para lo que está detrás de la isla,
 * se baja por el pasillo lateral: los muebles ya no se atraviesan.
 */
function aisles(front:Vec3):Vec3[] {
  const side=front.x<0?-1:1, via:Vec3[]=[];
  if(front.z<-.6) via.push({x:side*1.7,y:0,z:.9},{x:side*1.7,y:0,z:-1.3});
  if(front.z<-2.4) via.push({x:side*3.9,y:0,z:-1.6},{x:side*3.9,y:0,z:front.z});
  return via;
}
export function errandRoute(from:Vec3,end:Vec3,inside:boolean,approach?:Vec3):Vec3[] {
  const inShop=Math.abs(from.x)<5.3 && from.z<2.7 && from.z>-8;
  const front=approach??end, walk=[...aisles(front),...(approach?[approach]:[]),end];
  // Ya adentro: si pasó la caja, no vuelve a rodearla.
  if(inside && inShop) return [...aisles(front).slice(from.z<-.6 && front.z<-.6?2:0),...(approach?[approach]:[]),end];
  const side=Math.sign(from.x)||1;
  const entrance={x:-.7,y:0,z:3.8};
  const threshold={x:-.7,y:0,z:1.8};
  const outsideDoor={x:side*7,y:0,z:3.8};
  if(inside) return [{x:side*7,y:0,z:from.z},outsideDoor,entrance,threshold,...walk];
  const alley=Math.sign(end.x)*7;
  const outside=[{x:alley,y:0,z:inShop?3.8:from.z},{x:alley,y:0,z:end.z},end];
  return inShop?[threshold,entrance,...outside]:outside;
}


