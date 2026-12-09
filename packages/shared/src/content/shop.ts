import {plotFront} from "./plots.js";
import { SABOTAGES, DEFENSES, laggingDiscount } from "./sabotages";
import type { HouseState, Vec3 } from "../protocol";

export const TOOLS=[
  {id:"pail",name:"Balde",cost:12},{id:"trowel",name:"Cuchara",cost:14},
  {id:"drill",name:"Taladro",cost:22},
] as const;
export const BETS=[
  {id:"chickens",name:"Carrera de gallinas",chance:.4,prize:11},
  // La ruleta reparte premios variados (content/roulette.ts); chance y prize indican solo la plata grande.
  {id:"sausage",name:"Ruleta del barrio",chance:.08,prize:25},
  {id:"chori",name:"Tres Choripanes",chance:.125,prize:32},
  {id:"neighbor",name:"Primera casa lista",chance:.25,prize:16},
] as const;
export const stake=5, maxBetsPerRound=3;
/** stand: qué puesto de ruleta (las ruletas están afuera, en coordenadas del mundo; ver layout.roulettes). */
export interface Station {id:string;x:number;z:number;label:string;kind:"shelf"|"cash"|"bet";sku:string;stand?:number}
const goods=[...SABOTAGES,...DEFENSES,...TOOLS];
export const stations:Station[]=[
  ...goods.map((item,i):Station=>({
    id:"shelf-"+item.id,sku:item.id,label:item.name,kind:"shelf",
    x:-4.55+(i%10)*1.01,z:-4.3+Math.floor(i/10)*1.95,
  })),
  ...BETS.filter(bet=>bet.id!=="sausage").map((bet,i):Station=>({
    id:"bet-"+bet.id,sku:bet.id,label:bet.name,kind:"bet",x:4.85,z:-3.65+i*1.35,
  })),
  {id:"cash",sku:"cash",label:"Caja de Don Tito",kind:"cash",x:2.25,z:1.65},
];
export function skuPrice(sku:string) {return goods.find(item=>item.id===sku)?.cost??0;}
export function shopPrice(sku:string,team:number,houses:HouseState[]) {
  const h=houses[team];
  const last=h && houses.some(other=>other.score>h.score) && h.score===Math.min(...houses.map(other=>other.score));
  return Math.ceil(skuPrice(sku)*(last && SABOTAGES.some(item=>item.id===sku) ? laggingDiscount : 1));
}
/** Qué tan bien apunta el vecino al punto (x, z): a menos de 1,6 m y con la mira a menos de 1,05 m. */
export function aimAt(p:Vec3,yaw:number,x:number,z:number) {
  if(Math.hypot(p.x-x,p.z-z)>1.6) return Infinity;
  const distance=Math.hypot(p.x-Math.sin(yaw)*.86-x,p.z-Math.cos(yaw)*.86-z);
  return distance<1.05?distance:Infinity;
}
export function nearestStation(p:Vec3,yaw:number):Station|undefined {
  if(p.y>2 || p.x< -5.6 || p.x>5.6 || p.z< -5.1 || p.z>2.8) return;
  let nearest:Station|undefined,best=Infinity;
  for(const station of stations) {
    const distance=aimAt(p,yaw,station.x,station.z);
    if(distance<best){best=distance;nearest=station;}
  }
  return nearest;
}


export function troublePoint(id:string,team:number):Vec3 {
  const index=SABOTAGES.findIndex(item=>item.id===id), angle=index*Math.PI*2/SABOTAGES.length;
  return {x:plotFront(team).x+Math.sin(angle)*1.25,y:0,z:plotFront(team).z+Math.cos(angle)*.92};
}
