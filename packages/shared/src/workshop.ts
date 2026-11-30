export const pieceKinds=["plot","shop","depot","spawn","resident","secret","wall","bench","tree","kiosk","lamp"] as const;
export type PieceKind=typeof pieceKinds[number];
export interface MapPiece {id:string;kind:PieceKind;x:number;z:number;rotation:number;scale:number;team?:number}
export interface MapTrigger {when:"inspect"|"approach";piece:string;condition:"always"|"night"|"together";action:"reward"|"announce";text:string}
export interface BarrioMap {schemaVersion:2;name:string;pieces:MapPiece[];triggers:MapTrigger[]}
export interface GalleryEntry {code:string;name:string;preview:string;rating:number;votes:number}
export interface WorkshopProvider {
  list(query:string):Promise<GalleryEntry[]>;
  load(code:string):Promise<BarrioMap>;
  publish(map:BarrioMap):Promise<GalleryEntry>;
}
export const mapLimits={bytes:49152,pieces:128,triggers:32,radius:40};
