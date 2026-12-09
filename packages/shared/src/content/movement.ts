import {yardRoute} from "./yard-route.js";
import {mapHalf} from "./bounds.js";
export const movement = {
  walk: 6.3, sprint: 10, jump: 7.1, coyoteTicks: 4, gravity: -18, capsuleHalfSegment: 0.5, radius: 0.35,
  /** m/s² para arrancar, frenar y corregir el rumbo en el aire: sin esto el vecino arranca y para en seco. */
  accel: 52, brake: 68, airAccel: 20,
  /** Soltar el salto mientras sube corta la velocidad: toque corto, salto bajo. */
  jumpCut: .45,
  /** Gravedad extra al caer, para que el salto no flote. */
  fallGravity: 9,
  /** Un salto apretado justo antes de tocar el piso igual sale. */
  jumpBufferTicks: 5,
  /** Mate cebado: salto más alto por un rato. */
  boostedJump: 9.2,
} as const;

export const neighborhoodSolids = [
  ...yardRoute,
  { x: 0, y: -0.5, z: 0, width: mapHalf*2+4, height: 1, depth: mapHalf*2+4 },
  { x:0,y:2,z:-5,width:11,height:4,depth:.2 },
  ...[-1,1].flatMap(sign=>[
    {x:sign*5.5,y:2,z:-1.25,width:.2,height:4,depth:7.5},
    {x:sign*3.4,y:2,z:2.5,width:4.2,height:4,depth:.18},
  ]),
  {x:0,y:.55,z:1.55,width:.22,height:1.1,depth:.2},
  ...[-1, 1].flatMap(sign => [
    { x: sign * mapHalf, y: 3, z: 0, width: 1, height: 6, depth: mapHalf*2+2 },
    { x: 0, y: 3, z: sign * mapHalf, width: mapHalf*2+2, height: 6, depth: 1 },
  ]),
];


