import type {Vec3} from "./protocol";
export type ResidentId = "porota" | "inspector" | "rulo" | "chorizo" | "patrol";
export interface Resident { id:ResidentId; position:Vec3; yaw:number; activity:string }
export interface Clue { id:string; mystery:string; label:string; position:Vec3; hint:string; solved:boolean }
export interface Bulletin { seq:number; author:string; text:string; style:"chat"|"audio"|"sticker"|"chain"; at:number }
export interface DistrictState {
  community?:Clue[];
  heat:number; residents:Resident[]; clues:Clue[]; feed:Bulletin[];
  event:{id:string;label:string;until:number}|null;
  discoveries:Record<string,string[]>;
}

