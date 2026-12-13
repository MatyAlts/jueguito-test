// 2: guardarropa (equipment), emotes y avisos de logros (ODD-06).
// 3: fotos parciales entre una completa por segundo (patch, ODD-07).
export const PROTOCOL_VERSION = 6;
export type Phase = "lobby" | "morning" | "afternoon" | "night" | "appraisal";
export interface Vec3 { x: number; y: number; z: number }
export interface Face { cross?:number; brow?:number; gazeX: number; gazeY: number; mouth: number; emotion: number }
export interface InputIntent {
  sequence: number;
  forward: number;
  strafe: number;
  yaw: number;
  sprint: boolean;
  jump: boolean;
  action: "none" | "grab" | "charge" | "throw";
  face: Face;
}
export interface ActorState {
  id: string;
  name: string;
  bot?: boolean;
  character?: number;
  outfit?: number;
  team: number;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  face: Face;
  acknowledged: number;
  downUntil: number;
  /** Accesorio ganado en la ruleta (sombrero, lentes…). */
  cosmetic?: string;
  /** Lo que se puso en el guardarropa (una prenda por lugar). */
  equipment?: import("./content/wardrobe").Equipment;
  /** Emote en curso y el tic en que empezó. */
  emote?: { id: string; at: number };
  /** Colocando material en la obra: tic en que empezó y cuántos tics tarda (ODD-08). */
  placing?: { at: number; ticks: number };
  /** Aguante para correr en segundos y si se quedó sin aire (ODD-09). */
  stamina?: number;
  winded?: boolean;
}
export interface Rotation extends Vec3 { w: number }
export interface PropState { battery?:number; item?:import("./content/props").NeighborhoodItem; partner?:string; material?:string; rotation: Rotation; id: string; position: Vec3; holder: string | null; kind: "brick" | "bucket" | "ball" }
export interface HouseState {
  team:number; money:number; built:number; power:boolean; water:boolean; door:boolean; guests:number;
  score:number; damage:number; fines:number; secrets:number; style:number; rooms:string[];
  /** Adornos ganados en la ruleta; suman en la tasación. */
  decor?:string[];
}
export interface GuestState { team:number; position:Vec3; yaw:number; inside:boolean }
export interface MatchState {
  guest?:GuestState;
  phase:Phase; elapsed:number; duration:number; houses:HouseState[]; winner:number|null;
  party:{team:number; ends:number}|null; round:number; headline:string;
  /** Opciones elegidas en la sala previa y los momentos de la partida que salen de ellas (ODD-10). */
  options?:import("./content/match-options").MatchOptions;
  clock?:import("./content/match-options").MatchClock;
}
export interface Trouble {
  position?:Vec3; yaw?:number; sourceName?:string; witnessName?:string;
  id:string; target:number; source:number; warnedAt:number; activeAt:number; ends:number; repair:number;
}
export interface ShopState {
  betResult?:{seq:number;id:string;team:number;won:boolean;actor?:string;prize?:string;kind?:string;stand?:number};
  cargo:Record<string,{sku:string;paid:boolean}>; troubles:Trouble[]; notices:string[];
  defenses:string[][]; tools:string[][]; gambling:boolean; debts:number[];
  /** Tasers por vecino: usos que quedan y el tic desde el que vuelve a disparar. */
  tasers?:Record<string,{uses:number;readyAt:number}>;
  /** Huevos de pascua encontrados por cada vecino en esta ronda. */
  eggs?:Record<string,string[]>;
  /** Vecinos con una tirada gratis de la ruleta. */
  freeSpins?:string[];
}
/** Disparo de taser para dibujar el rayo. */
export interface ZapEvent { from:Vec3; to:Vec3; shooter:string; target:string }
export interface Snapshot {
  /** Foto parcial: ver snapshot-delta.ts. */
  patch?:import("./snapshot-delta").SnapshotPatch;
  district?:import("./district").DistrictState;
  shop?:ShopState;
  hostId?:string;
  /** En la sala previa: lo que va eligiendo el anfitrión, para que todos lo vean (ODD-10). */
  lobby?:import("./content/match-options").MatchOptions;
  match?: MatchState;
  props: PropState[];
  tick: number;
  phase: Phase;
  actors: ActorState[];
}

function hasFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === fields.length && fields.every(key => Object.hasOwn(value, key));
}
function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}
export function isInputIntent(value: unknown): value is InputIntent {
  if (!hasFields(value, ["sequence", "forward", "strafe", "yaw", "sprint", "jump", "action", "face"])) return false;
  const face = value.face;
  if(!face || typeof face!=="object" || Array.isArray(face))return false;
  const facial=face as Record<string,unknown>;
  const core=["gazeX","gazeY","mouth","emotion"];
  if(!core.every(key=>Object.hasOwn(facial,key)) || Object.keys(facial).some(k=>!core.includes(k)&&k!=="brow"&&k!=="cross"))return false;
  return (!Object.hasOwn(facial,"brow") || inRange(facial.brow,-1,1)) && (!Object.hasOwn(facial,"cross") || inRange(facial.cross,0,1))
    && inRange(facial.gazeX, -1, 1) && inRange(facial.gazeY, -1, 1)
    && inRange(facial.mouth, 0, 1) && inRange(facial.emotion, 0, 7) && Number.isInteger(facial.emotion)
    && inRange(value.sequence, 0, Number.MAX_SAFE_INTEGER) && Number.isInteger(value.sequence)
    && inRange(value.forward, -1, 1) && inRange(value.strafe, -1, 1)
    && typeof value.yaw === "number" && Number.isFinite(value.yaw)
    && typeof value.sprint === "boolean" && typeof value.jump === "boolean"
    && (value.action === "none" || value.action === "grab" || value.action === "charge" || value.action === "throw");
}















