import type { Vec3 } from "../protocol";

type Spot = readonly [number,number];
export type Condition = "together"|"night"|"converged";
interface Trigger {
  when:"inspect"; label:string; hint:string; locations:readonly Spot[]; condition?:Condition;
}
interface MysteryDefinition {
  id:string; title:string; reward:number; action:"award"|"passage"; steps:readonly Trigger[];
}
export const mysteries:readonly MysteryDefinition[]=[
  {id:"gnomes",title:"Los enanos de jardín",reward:18,action:"award",steps:[
    {when:"inspect",label:"Enano del mate",hint:"Mientras nadie los ve, avanzan hacia la rotonda.",locations:[[-16,6],[-12,1]]},
    {when:"inspect",label:"Enano del balde",hint:"Reuní a los tres cerca del súper. Date vuelta para que caminen.",locations:[[15,9],[13,2]]},
    {when:"inspect",label:"Enano del casco",hint:"Cuando lleguen los tres a la rotonda, tocá el casco.",locations:[[-9,14],[12,15]],condition:"converged"},
  ]},
  {id:"ernesto",title:"La obra de Don Ernesto",reward:24,action:"award",steps:[
    {when:"inspect",label:"Permiso de obra vencido",hint:"En la quinta parcela quedó una caja pesada. Buscá ayuda para abrirla.",locations:[[-23,-17],[-24,-21]]},
    {when:"inspect",label:"Caja de Ernesto",hint:"Dos vecinos juntos levantan la tapa y encuentran los planos.",locations:[[-26,-19],[-26,-17]],condition:"together"},
  ]},
  {id:"phone",title:"El teléfono del chusma",reward:14,action:"award",steps:[
    {when:"inspect",label:"Teléfono que suena",hint:"El teléfono anuncia un sabotaje y te da la esquina para encontrar la prueba.",locations:[[2.2,7]]},
    {when:"inspect",label:"Recibo del próximo sabotaje",hint:"La letra del recibo coincide con la voz del teléfono.",locations:[[-20,7],[19,6],[21,-8]]},
  ]},
  {id:"tunnel",title:"El túnel bajo la rotonda",reward:20,action:"passage",steps:[
    {when:"inspect",label:"Rejilla de entrada",hint:"Hay aire debajo de la calle. Buscá la otra rejilla con un vecino.",locations:[[-18,7],[-19,-7]]},
    {when:"inspect",label:"Rejilla de salida",hint:"Hagan palanca entre dos. Las rejillas conectan los patios.",locations:[[18,-7],[19,7]],condition:"together"},
  ]},
  {id:"tito-light",title:"La luz del depósito",reward:22,action:"award",steps:[
    {when:"inspect",label:"Factura de luz",hint:"Alguien deja una lámpara encendida en el depósito. Volvé de noche.",locations:[[3.7,-3.9],[-3.8,-4.1]]},
    {when:"inspect",label:"Lámpara del depósito",hint:"De noche, tocá la lámpara. ¡Tito tiene un invernadero de albahaca!",locations:[[-2,-4],[2,-4]],condition:"night"},
  ]},
];
export function seededChoice(state:{seed:number}, length:number):number {
  state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;
  return Math.floor((state.seed/4294967296)*length);
}
export function spot(point:Spot):Vec3 { return {x:point[0],y:0,z:point[1]}; }
