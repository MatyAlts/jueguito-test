import {NeighborhoodLayout} from "./layout.js";
﻿import {mapLimits,pieceKinds,type BarrioMap,type MapPiece,type MapTrigger} from "./workshop.js";
import {mapHalf} from "./content/bounds.js";
const edge=mapHalf-1;
type Dict=Record<string,unknown>;
function reject(text:string):never {throw new Error(text);}
function record(x:unknown):Dict {
  if(!x || typeof x!=="object" || Array.isArray(x) || ![Object.prototype,null].includes(Object.getPrototypeOf(x)))reject("Se esperaba un objeto de mapa.");
  return x as Dict;
}
function keys(x:Dict,allowed:string[]) {
  if(Object.keys(x).some(k=>!allowed.includes(k)))reject("El mapa contiene un campo desconocido.");
}
function words(x:unknown,max:number) {
  if(typeof x!=="string" || !x.trim() || x.length>max || /[<>\u0000-\u001f]/u.test(x))reject("Revisá el texto del mapa.");
  return x.trim().normalize("NFC");
}
function number(x:unknown,min:number,max:number) {
  if(typeof x!=="number" || !Number.isFinite(x) || x<min || x>max)reject("Una medida está fuera de los límites del barrio.");
  return x;
}
function piece(raw:unknown):MapPiece {
  const p=record(raw);keys(p,["id","kind","x","z","rotation","scale","team"]);
  const id=words(p.id,40),kind=p.kind as MapPiece["kind"];
  if(!/^[a-zA-Z0-9_-]+$/.test(id)||!pieceKinds.includes(kind))reject("Pieza fuera de catálogo.");
  const x=number(p.x,-mapHalf+3,mapHalf-3),z=number(p.z,-mapHalf+3,mapHalf-3),rotation=number(p.rotation,0,3),scale=number(p.scale,.5,2);
  if(!Number.isInteger(rotation))reject("Elegí uno de los cuatro giros.");
  if(["spawn","depot","plot"].includes(kind)){
    const team=number(p.team,0,3);
    if(!Number.isInteger(team))reject("Equipo inválido.");
    return {id,kind,x,z,rotation,scale,team};
  }
  if(p.team!==undefined)reject("Esta pieza es de todo el barrio.");
  return {id,kind,x,z,rotation,scale};
}
function trigger(raw:unknown,pieces:MapPiece[]):MapTrigger {
  const t=record(raw);keys(t,["when","piece","condition","action","text"]);
  if(t.when!=="inspect" && t.when!=="approach" || (typeof t.condition!=="string" || !["always","night","together"].includes(t.condition))
      || t.action!=="reward" && t.action!=="announce" || !pieces.some(p=>p.id===t.piece))reject("Disparador desconocido o sin pieza.");
  return {when:t.when,piece:t.piece as string,condition:t.condition as MapTrigger["condition"],action:t.action,text:words(t.text,180)};
}
function migrate(raw:Dict):BarrioMap {
  keys(raw,["schemaVersion","name","plots","supply","shop"]);
  if(!Array.isArray(raw.plots)||raw.plots.length!==4)reject("El formato anterior necesita cuatro parcelas.");
  const points=[...raw.plots,raw.shop,raw.supply].map(p=>{
    if(!Array.isArray(p)||p.length!==2)reject("Coordenadas históricas inválidas.");
    return p.map(n=>number(n,-22,22));
  });
  for(let i=0;i<points.length;i++)for(const p of points.slice(0,i))
    if(Math.hypot(p[0]-points[i][0],p[1]-points[i][1])<=8)reject("Las esquinas históricas se superponen.");
  const pieces:MapPiece[]=[];
  const add=(id:string,kind:MapPiece["kind"],x:number,z:number,team?:number)=>pieces.push({id,kind,x,z,rotation:0,scale:1,...(team===undefined?{}:{team})});
  add("tito","shop",points[4][0],points[4][1]);
  points.slice(0,4).forEach(([x,z],i)=>{
    add("casa-"+i,"plot",x,z,i);add("entrada-"+i,"spawn",x,z+4,i);
    add("deposito-"+i,"depot",points[5][0]+(i%2?2:-2),points[5][1]+(i<2?-2:2),i);
  });
  return {schemaVersion:2,name:words(raw.name,50),pieces,triggers:[]};
}
export function validateMap(input:unknown):BarrioMap {
  const json=typeof input==="string"?input:JSON.stringify(input);
  if(typeof json!=="string" || new TextEncoder().encode(json).length>mapLimits.bytes)reject("Archivo demasiado grande.");
  const raw=record(typeof input==="string"?JSON.parse(json.replace(/^\uFEFF/,"")):input);
  if(raw.schemaVersion===1 || raw.schemaVersion===undefined && "plots" in raw)return validateMap(migrate(raw));
  keys(raw,["schemaVersion","name","pieces","triggers"]);
  if(raw.schemaVersion!==2)reject("Versión de barrio desconocida.");
  if(!Array.isArray(raw.pieces)||raw.pieces.length>mapLimits.pieces || !Array.isArray(raw.triggers)||raw.triggers.length>mapLimits.triggers)
    reject("Revisá la cantidad de piezas y disparadores.");
  const pieces=raw.pieces.map(piece);
  if(new Set(pieces.map(p=>p.id)).size!==pieces.length)reject("Hay identificadores de pieza repetidos.");
  if(pieces.filter(p=>p.kind==="shop").length!==1)reject("Cada barrio necesita un Súper Tito.");
  for(const kind of ["plot","depot","spawn"])for(let i=0;i<4;i++)
    if(pieces.filter(p=>p.kind===kind && p.team===i).length!==1)reject("Cada pareja necesita una parcela, un depósito y un punto de entrada.");
  const map:BarrioMap={schemaVersion:2,name:words(raw.name,50),pieces,triggers:raw.triggers.map(t=>trigger(t,pieces))};
  checkAccess(map);return map;
}
function checkAccess(map:BarrioMap){
  const pieces=map.pieces,layout=new NeighborhoodLayout(map);
  const size=edge*2+1,cells=new Uint8Array(size*size);
  const offset=(x:number,z:number)=>(z+edge)*size+x+edge;
  const block=(x:number,z:number,w:number,d:number)=>{
    for(let iz=Math.max(-edge,Math.ceil(z-d/2-.35));iz<=Math.min(edge,Math.floor(z+d/2+.35));iz++)
      for(let ix=Math.max(-edge,Math.ceil(x-w/2-.35));ix<=Math.min(edge,Math.floor(x+w/2+.35));ix++)
        cells[offset(ix,iz)]=1;
  };
  for(const solid of layout.solids){
    if(solid.y+solid.height/2>.8 && solid.y-solid.height/2<1.7)block(solid.x,solid.z,solid.width,solid.depth);
  }
  const buildings=pieces.filter(p=>p.kind==="plot" || p.kind==="shop");
  // El súper llega 8 m hacia el fondo desde su centro (ODD-06): ocupa más que una parcela.
  const reach=(p:MapPiece)=>(p.kind==="shop"?8.5:4)*p.scale, room=(p:MapPiece)=>(p.kind==="shop"?5.5:3)*p.scale;
  for(const [i,p] of buildings.entries()){
    if(Math.abs(p.x)+reach(p)>edge || Math.abs(p.z)+reach(p)>edge)reject("Una construcci?n sale del terreno.");
    for(const q of buildings.slice(0,i))if(Math.hypot(q.x-p.x,q.z-p.z)<room(p)+room(q))reject("Hay construcciones superpuestas.");
  }
  const points=pieces.filter(p=>["spawn","shop","depot","plot","secret","resident"].includes(p.kind));
  const cell=(p:{x:number;z:number})=>{
    if(Math.abs(p.x)>edge || Math.abs(p.z)>edge)reject("Un punto de juego quedó fuera del terreno.");
    return offset(Math.round(p.x),Math.round(p.z));
  };
  const start=cell(points.find(p=>p.kind==="spawn")!);
  if(cells[start])reject("Una entrada quedó tapada.");
  const queue=[start];cells[start]=2;
  for(let i=0;i<queue.length;i++){
    const k=queue[i],x=k%size;
    for(const n of [k-size,k+size,x>0?k-1:-1,x<size-1?k+1:-1])
      if(n>=0 && n<cells.length && cells[n]===0){cells[n]=2;queue.push(n);}
  }
  // El centro del súper queda dentro de la caja (ODD-09): se pide llegar al frente del mostrador.
  const spot=(p:MapPiece)=>p.kind==="shop"?layout.shopPoint({x:0,y:0,z:1.2}):p;
  for(const p of points)if(cells[cell(spot(p))]!==2)reject("La pieza "+p.id+" quedó fuera de alcance.");
  for(let team=0;team<4;team++){
    for(const target of [layout.site(team),layout.spawn(team,1),layout.dock(team,1)])
      if(cells[cell(target)]!==2)reject("La pareja no puede usar su entrada, dep?sito u obra.");
  }
  for(const p of pieces.filter(p=>p.kind==="plot")){
    const depot=pieces.find(d=>d.kind==="depot" && d.team===p.team)!;
    if(Math.hypot(p.x-depot.x,p.z-depot.z)>55)reject("El corralón queda demasiado lejos de la parcela.");
  }
}
