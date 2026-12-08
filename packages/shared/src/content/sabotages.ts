import {plotFront} from "./plots.js";
import type { Trouble, Vec3 } from "../protocol";

const ids = ["power","water","banana","letter","trash","paint","cement","goose","helium","tool","pizza","sign","sprinkler","gnome","report","theft","bang","barricade"] as const;
export type SabotageId = typeof ids[number];
export interface SabotageDefinition {
  id:SabotageId; name:string; cost:number; duration:number; cooldown:number; repairSeconds:number;
  warning:string; counter:string; phrase:string; penalty:number; warningSeconds:number;
}
function trouble(id:SabotageId,name:string,cost:number,duration:number,cooldown:number,repairSeconds:number,
  warning:string,counter:string,phrase:string,penalty=0): SabotageDefinition {
  return {id,name,cost,duration,cooldown,repairSeconds,warning,counter,phrase,penalty,warningSeconds:id==="bang"?5:1};
}
export const SABOTAGES: readonly SabotageDefinition[] = [
  trouble("power","Bajar la térmica",18,42,32,6,"¡Chispa en el tablero!","Subí la térmica","Qué casualidad, justo se cortó."),
  trouble("water","Cerrar la llave de paso",15,40,30,5,"¡Tosió la canilla!","Reabrí la llave","Sin agua hasta el mate sale seco."),
  trouble("banana","Cáscara de banana",8,22,16,4,"¡Cáscara amarilla en la vereda!","Barré la cáscara","La vereda estrenó pista de patín."),
  trouble("letter","Carta con resorte",10,26,18,4,"¡El buzón hace tic tac!","Trabá el resorte","Llegó una intimación en persona."),
  trouble("trash","Volcar la basura",12,50,26,6,"¡Moscas sobre las bolsas!","Juntá las bolsas","La municipalidad tasó el perfume.",2),
  trouble("paint","Bomba de pintura",16,55,30,8,"¡Tarro chorreando en la pared!","Repintá la pared","Ese fucsia se ve desde el tren.",3),
  trouble("cement","Cemento fresco",12,24,24,5,"¡Huella hundida en la mezcla!","Tirá del brazo","Quedó la firma, faltó el escribano."),
  trouble("goose","Gansos a domicilio",20,38,36,7,"¡Se escucha un graznido en tu patio!","Dales pan","El ganso se autopostuló encargado."),
  trouble("helium","Globo de helio",10,30,20,4,"¡Hay un globo junto al portero!","Tomá soda de Tito","Hasta la queja salió finita."),
  trouble("tool","Esconder herramienta",14,33,28,7,"¡Quedó el mango asomado!","Pedile al perro que olfatee","El taladro se tomó el franco."),
  trouble("pizza","40 pizzas",18,45,30,8,"¡Hay cuarenta cajas en la entrada!","Despejá las cajas","Pidieron media muzza y vino el padrón."),
  trouble("sign","Cartel SE VENDE",13,50,26,5,"¡Flamea un cartel en el frente!","Arrancá el cartel","Hasta la medianera tiene comisión.",4),
  trouble("sprinkler","Regador rebelde",17,35,28,5,"¡El aspersor está girando solo!","Cerrá la canilla","Hidromasaje para el que lleva ladrillos."),
  trouble("gnome","Gnomo espía",22,42,36,6,"¡El gnomo pestañeó!","Pateá el gnomo","Tiene mejor señal que el portero."),
  trouble("report","Denuncia anónima",20,40,36,9,"¡El inspector anotó tu dirección!","Tapá la irregularidad","La denuncia venía con papel de regalo."),
  trouble("theft","Robo a mano",9,26,26,6,"¡Crujió la puerta del depósito!","Recuperá el faltante","Faltó un vuelto y sobró un testigo."),
  trouble("bang","Bomba de estruendo",20,18,34,5,"¡Hay una mecha chisporroteando!","Pateá la mecha","Hasta los cascotes se mudaron."),
  trouble("barricade","Barricada de porquerías",16,46,32,8,"¡Apilaron muebles en la pasada!","Desarmá la barricada","La cómoda pasó a ser obra pública."),
];
export const DEFENSES = [
  {id:"padlock",name:"Candado",cost:22,blocks:["power","tool"],weakness:"La llave de agua queda afuera."},
  {id:"alarm",name:"Alarma de latas",cost:15,blocks:["theft"],weakness:"No avisa si te denuncian desde lejos."},
  {id:"dog",name:"Perro guardián",cost:26,blocks:["goose","gnome"],weakness:"No vigila el tablero."},
  {id:"fence",name:"Reja",cost:28,blocks:["barricade","pizza"],weakness:"Por arriba pasa la pintura."},
  {id:"camera",name:"Cámara trucha",cost:12,blocks:["sign","trash"],weakness:"El buzón queda fuera de cuadro."},
  {id:"trap",name:"Ratonera gigante",cost:18,blocks:["banana","cement"],weakness:"Se ve de lejos con una linterna."},
  {id:"sensor",name:"Sensor de luz",cost:19,blocks:["bang","paint"],weakness:"No escucha los globos del portero."},
] as const;
export type DefenseId = typeof DEFENSES[number]["id"];
export const protectionSeconds = 20;
export const laggingDiscount = 0.7;
export const theftAmount = 12;
export const inspectorFine = 15;

if (new Set(SABOTAGES.map(item=>item.id)).size !== ids.length ||
  SABOTAGES.some(s=>!s.warning || !s.counter || !s.phrase || s.repairSeconds<3 ||
    s.repairSeconds>10 || s.cost<=0 || s.duration<=s.repairSeconds || s.cooldown<=0)) {
  throw Error("Invalid neighborhood sabotage catalog");
}


export const heliumPitchRatio = 1.65;
export const gnomeEarshotMeters = 5;

export function sabotageVoice(troubles:readonly Trouble[], now:number, speakerTeam:number, listenerTeam:number, position:Vec3) {
  let pitchRatio=1, relayed=false;
  for(const t of troubles) {
    if(now<t.activeAt || now>=t.ends) continue;
    if(t.id==="helium" && t.target===speakerTeam) pitchRatio=heliumPitchRatio;
    if(t.id==="gnome" && t.source===listenerTeam && t.source!==speakerTeam) {
      const {x,z}=plotFront(t.target);
      if(Math.hypot(position.x-x,position.y,position.z-z)<=gnomeEarshotMeters) relayed=true;
    }
  }
  return {pitchRatio,relayed};
}

