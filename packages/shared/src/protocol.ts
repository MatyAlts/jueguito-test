export const PROTOCOL_VERSION = 1;
export type Phase = "lobby" | "morning" | "afternoon" | "night" | "appraisal";
export interface Vec3 { x: number; y: number; z: number }
export interface Face { gazeX: number; gazeY: number; mouth: number; emotion: number }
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
  team: number;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  face: Face;
  acknowledged: number;
  downUntil: number;
}
export interface Rotation extends Vec3 { w: number }
export interface PropState { material?:string; rotation: Rotation; id: string; position: Vec3; holder: string | null; kind: "brick" | "bucket" | "ball" }
export interface HouseState {
  team:number; money:number; built:number; power:boolean; water:boolean; door:boolean; guests:number;
  score:number; damage:number; fines:number; secrets:number; style:number; rooms:string[];
}
export interface GuestState { team:number; position:Vec3; yaw:number; inside:boolean }
export interface MatchState {
  guest?:GuestState;
  phase:Phase; elapsed:number; duration:number; houses:HouseState[]; winner:number|null;
  party:{team:number; ends:number}|null; round:number; headline:string;
}
export interface Snapshot {
  hostId?:string;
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
  return hasFields(face, ["gazeX", "gazeY", "mouth", "emotion"])
    && inRange(face.gazeX, -1, 1) && inRange(face.gazeY, -1, 1)
    && inRange(face.mouth, 0, 1) && inRange(face.emotion, 0, 7) && Number.isInteger(face.emotion)
    && inRange(value.sequence, 0, Number.MAX_SAFE_INTEGER) && Number.isInteger(value.sequence)
    && inRange(value.forward, -1, 1) && inRange(value.strafe, -1, 1)
    && typeof value.yaw === "number" && Number.isFinite(value.yaw)
    && typeof value.sprint === "boolean" && typeof value.jump === "boolean"
    && (value.action === "none" || value.action === "grab" || value.action === "charge" || value.action === "throw");
}





