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
/** Hacia dónde mira el producto (y de qué lado se para el vecino para agarrarlo). */
export type Facing="+x"|"-x"|"+z"|"-z";
/**
 * stand: qué puesto de ruleta (las ruletas están afuera, en coordenadas del mundo; ver layout.roulettes).
 * section y facing: en qué sección del súper está y hacia qué pasillo mira.
 */
export interface Station {id:string;x:number;z:number;label:string;kind:"shelf"|"cash"|"bet";sku:string;stand?:number;section?:string;facing?:Facing}
const goods=[...SABOTAGES,...DEFENSES,...TOOLS];
type Good=typeof goods[number];
const byCost=(ids:readonly string[])=>goods.filter(g=>ids.includes(g.id)).sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name));
/**
 * El súper ordenado por secciones (maqueta ODD-05 aprobada): góndolas contra las paredes, una isla
 * baja al medio y la Timba en su rincón. Cada sección tiene color, franja en el piso y cartel colgado;
 * adentro, del más barato al más caro leyendo de izquierda a derecha parado frente a la góndola.
 * Coordenadas relativas al centro del súper (+z = calle).
 */
export const SHOP_SECTIONS:readonly {id:string;name:string;hint:string;where:string;arrow:string;color:string;facing:Facing;items:readonly Good[]|null;slot:(i:number)=>{x:number;z:number}}[]=[
  {id:"casa",name:"Cuidá tu casa",hint:"Defensas",where:"Pared izquierda",arrow:"←",color:"#2f7a53",facing:"+x",
    items:byCost(DEFENSES.map(d=>d.id)),slot:i=>({x:-4.95,z:1.2-i*1.2})},
  {id:"obra",name:"Servicios y obra",hint:"Sabotajes · luz, agua, obra",where:"Isla, lado de atrás",arrow:"↑",color:"#c87847",facing:"-z",
    items:byCost(["cement","tool","water","sprinkler","power"]),slot:i=>({x:2.5-i*1.25,z:-3.65})},
  {id:"mugre",name:"Mugre y desorden",hint:"Sabotajes · ensuciar",where:"Isla, lado de adelante",arrow:"↑",color:"#9c3524",facing:"+z",
    items:byCost(["banana","theft","trash","paint","barricade"]),slot:i=>({x:-2.5+i*1.25,z:-3.15})},
  {id:"bromas",name:"Bromas pesadas",hint:"Sabotajes · molestar",where:"Fondo",arrow:"↑",color:"#b54b8a",facing:"+z",
    items:byCost(["letter","helium","sign","pizza","goose","report","bang","gnome"]),slot:i=>({x:-3.85+i*1.1,z:-7.55})},
  {id:"herr",name:"Herramientas",hint:"Para trabajar más rápido",where:"Pared derecha, adelante",arrow:"→",color:"#2d6f9e",facing:"-x",
    items:byCost(TOOLS.map(t=>t.id)),slot:i=>({x:4.95,z:-.6+i*1.2})},
  {id:"timba",name:"La Timba",hint:"De noche · $"+stake,where:"Rincón del fondo, a la derecha",arrow:"↗",color:"#6d3f6b",facing:"-x",
    items:null,slot:i=>({x:4.85,z:-6.6+i*1.4})},
];
/** La caja, al centro entre la puerta y la isla (pedido del usuario al agrandar el súper en ODD-06). */
export const checkout={x:0,z:-.2} as const;
export const stations:Station[]=[
  ...SHOP_SECTIONS.flatMap(section=>(section.items??[]).map((item,i):Station=>({
    id:"shelf-"+item.id,sku:item.id,label:item.name,kind:"shelf",...section.slot(i),section:section.id,facing:section.facing,
  }))),
  ...BETS.filter(bet=>bet.id!=="sausage").map((bet,i):Station=>({
    id:"bet-"+bet.id,sku:bet.id,label:bet.name,kind:"bet",...SHOP_SECTIONS.find(s=>s.id==="timba")!.slot(i),section:"timba",facing:"-x",
  })),
  {id:"cash",sku:"cash",label:"Caja de Don Tito",kind:"cash",...checkout},
];
/**
 * Muebles del súper que frenan a los vecinos (ODD-09), en coordenadas del súper. Salen de las mismas
 * posiciones que dibuja apps/client/src/store.ts: antes se los podía atravesar.
 */
export const shopFixtureSolids=[
  ...stations.map(s=>{
    if(s.kind==="cash")return {x:s.x,y:.53,z:s.z,width:1.08,height:1.06,depth:.68};
    if(s.kind==="bet")return {x:s.x,y:.465,z:s.z,width:.63,height:.93,depth:.55};
    const across=s.facing==="+x"||s.facing==="-x";
    return {x:s.x,y:.36,z:s.z,width:across?.48:.6,height:.72,depth:across?.6:.48};
  }),
  // Respaldos contra las paredes, la isla baja del medio y el pizarrón de la vereda.
  {x:-5.3,y:.85,z:-2.4,width:.12,height:1.7,depth:7.8},
  {x:0,y:.85,z:-7.9,width:8.6,height:1.7,depth:.12},
  {x:5.3,y:.85,z:.6,width:.12,height:1.7,depth:3},
  {x:0,y:.3,z:-3.4,width:6.2,height:.6,depth:1.1},
  {x:3.35,y:.95,z:3.02,width:1.74,height:1.9,depth:.14},
  // Don Tito, parado detrás de la caja.
  {x:checkout.x,y:.85,z:checkout.z-.8,width:.7,height:1.7,depth:.5},
];
/** Dónde pararse para agarrar de una góndola: del lado del pasillo al que mira (lo usan los bots). */
export function stationFront(station:Station,gap=.75):{x:number;z:number} {
  const [nx,nz]=({"+x":[1,0],"-x":[-1,0],"+z":[0,1],"-z":[0,-1]} as const)[station.facing??"+z"];
  return station.kind==="cash"?{x:station.x,z:station.z+.75}:{x:station.x+nx*gap,z:station.z+nz*gap};
}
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
  if(p.y>2 || p.x< -5.6 || p.x>5.6 || p.z< -8.1 || p.z>2.8) return;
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
