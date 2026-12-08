import type {MapPiece} from "../workshop.js";
import {localPoint} from "../layout.js";
import {plotCenter} from "./plots.js";
import type { HouseState, Vec3 } from "../protocol";
import type { MatchHouse } from "../match";
import { additions, BASE_COMPLETE, furnishings, rooms, styles } from "./building";

type Choice = { style?:number; room?:typeof rooms[number]; furnishing?:typeof furnishings[number]["id"]; addition?:typeof additions[number]["id"] };
type Option = {label:string; choice:Choice};
export function siteOptions(house: HouseState): Option[] {
  if(house.built < BASE_COMPLETE) return styles.map((label,style)=>({label,choice:{style}}));
  const options:Option[] = rooms.filter(room=>!house.rooms.includes(room)).map(room=>({label:room,choice:{room}}));
  const owned = house as Partial<MatchHouse>;
  const offset = (house.built-BASE_COMPLETE)%furnishings.length;
  for(let i=0;i<furnishings.length;i++) {
    const item=furnishings[(i+offset)%furnishings.length];
    if(house.money>=item.cost) options.push({label:item.name+" $"+item.cost,choice:{furnishing:item.id}});
  }
  const expansion=additions.find(item=>!owned.expansions?.includes(item.id) && house.money>=item.cost);
  if(expansion) options.splice(2,0,{label:expansion.id+" $"+expansion.cost,choice:{addition:expansion.id}});
  return options.slice(0,3);
}
export function choiceAtSite(house:HouseState, position:Vec3,plot?:MapPiece): Choice {
  const centerX=plotCenter(house.team).x;
  const localX=plot?localPoint(plot,position).x:position.x-centerX;
  const slot=Math.max(0,Math.min(2,Math.round(localX/2)+1));
  return siteOptions(house)[slot]?.choice ?? {};
}

