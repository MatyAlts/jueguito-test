import { SABOTAGES, DEFENSES, laggingDiscount } from "./sabotages";
import type { HouseState, Vec3 } from "../protocol";

export const TOOLS=[
  {id:"pail",name:"Balde",cost:12},{id:"trowel",name:"Cuchara",cost:14},
  {id:"drill",name:"Taladro",cost:22},{id:"cart",name:"Carretilla",cost:18},
  {id:"sneakers",name:"Zapatillas",cost:16},
] as const;
export const BETS=[
  {id:"chickens",name:"Carrera de gallinas",chance:.4,prize:11},
  {id:"sausage",name:"Ruleta de fiambres",chance:.25,prize:17},
  {id:"chori",name:"Tres Choripanes",chance:.125,prize:32},
  {id:"neighbor",name:"Primera casa lista",chance:.25,prize:16},
] as const;
export const stake=5, maxBetsPerRound=3;
export interface Station {id:string;x:number;z:number;label:string;kind:"shelf"|"cash"|"bet";sku:string}
const goods=[...SABOTAGES,...DEFENSES,...TOOLS];
export const stations:Station[]=[
  ...goods.map((item,i):Station=>({
    id:"shelf-"+item.id,sku:item.id,label:item.name,kind:"shelf",
    x:-4.55+(i%10)*1.01,z:-4.3+Math.floor(i/10)*1.95,
  })),
  ...BETS.map((bet,i):Station=>({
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
export function nearestStation(p:Vec3,yaw:number):Station|undefined {
  if(p.y>2 || p.x< -5.6 || p.x>5.6 || p.z< -5.1 || p.z>2.8) return;
  const aimX=p.x-Math.sin(yaw)*.86, aimZ=p.z-Math.cos(yaw)*.86;
  let nearest:Station|undefined,best=1.05;
  for(const station of stations) {
    if(Math.hypot(p.x-station.x,p.z-station.z)>1.6) continue;
    const distance=Math.hypot(aimX-station.x,aimZ-station.z);
    if(distance<best){best=distance;nearest=station;}
  }
  return nearest;
}


export function troublePoint(id:string,team:number):Vec3 {
  const index=SABOTAGES.findIndex(item=>item.id===id), angle=index*Math.PI*2/SABOTAGES.length;
  return {x:(team%2?15:-15)+Math.sin(angle)*1.25,y:0,z:(team<2?-10:18)+Math.cos(angle)*.92};
}
