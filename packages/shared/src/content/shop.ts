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
