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
export interface Station {id:string;x:number;z:number;label:string;kind:"shelf"|"cash"|"bet";sku:string;outdoor?:boolean}
/**
 * Puesto de la Ruleta del barrio: afuera, a la derecha del súper y alineado con su frente,
 * entre la calle lateral (x = 7) y el corralón. Coordenadas relativas a la pieza del súper.
 */
export const rouletteStand={x:10.5,z:-1.6,radius:.9,axle:1.7,width:2.8,depth:2.5,height:3.2,counter:1.9} as const;
/** Solido del puesto (rueda, postes y mostrador) para que no se lo atraviese caminando. */
export const rouletteSolid={x:rouletteStand.x,y:rouletteStand.height/2,z:rouletteStand.z+.9,
  width:rouletteStand.width,height:rouletteStand.height,depth:rouletteStand.depth};
const goods=[...SABOTAGES,...DEFENSES,...TOOLS];
export const stations:Station[]=[
  ...goods.map((item,i):Station=>({
    id:"shelf-"+item.id,sku:item.id,label:item.name,kind:"shelf",
    x:-4.55+(i%10)*1.01,z:-4.3+Math.floor(i/10)*1.95,
  })),
  ...BETS.filter(bet=>bet.id!=="sausage").map((bet,i):Station=>({
    id:"bet-"+bet.id,sku:bet.id,label:bet.name,kind:"bet",x:4.85,z:-3.65+i*1.35,
  })),
  // Frente del mostrador, a unos 2,7 m de la rueda: con la cámara (54°) se ve entera, aguja incluida.
  {id:"bet-sausage",sku:"sausage",label:"Ruleta del barrio",kind:"bet",x:rouletteStand.x,z:rouletteStand.z+rouletteStand.counter+.15,outdoor:true},
  {id:"cash",sku:"cash",label:"Caja de Don Tito",kind:"cash",x:2.25,z:1.65},
];
export function skuPrice(sku:string) {return goods.find(item=>item.id===sku)?.cost??0;}
export function shopPrice(sku:string,team:number,houses:HouseState[]) {
  const h=houses[team];
  const last=h && houses.some(other=>other.score>h.score) && h.score===Math.min(...houses.map(other=>other.score));
  return Math.ceil(skuPrice(sku)*(last && SABOTAGES.some(item=>item.id===sku) ? laggingDiscount : 1));
}
export function nearestStation(p:Vec3,yaw:number):Station|undefined {
  if(p.y>2) return;
  // Las góndolas solo desde adentro (no a través de la pared); la ruleta solo desde afuera.
  const indoor=p.x>= -5.6 && p.x<=5.6 && p.z>= -5.1 && p.z<=2.8;
  const aimX=p.x-Math.sin(yaw)*.86, aimZ=p.z-Math.cos(yaw)*.86;
  let nearest:Station|undefined,best=1.05;
  for(const station of stations) {
    if(Boolean(station.outdoor)===indoor) continue;
    if(Math.hypot(p.x-station.x,p.z-station.z)>1.6) continue;
    const distance=Math.hypot(aimX-station.x,aimZ-station.z);
    if(distance<best){best=distance;nearest=station;}
  }
  return nearest;
}


export function troublePoint(id:string,team:number):Vec3 {
  const index=SABOTAGES.findIndex(item=>item.id===id), angle=index*Math.PI*2/SABOTAGES.length;
  return {x:plotFront(team).x+Math.sin(angle)*1.25,y:0,z:plotFront(team).z+Math.cos(angle)*.92};
}
