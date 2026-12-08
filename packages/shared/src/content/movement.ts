import {yardRoute} from "./yard-route.js";
import {mapHalf} from "./bounds.js";
export const movement = {
  walk: 6.3, sprint: 10, jump: 7.1, coyoteTicks: 4, gravity: -18, capsuleHalfSegment: 0.5, radius: 0.35,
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


