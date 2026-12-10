import official from "../maps/rotonda.barrio.json";
import { safeRoute } from "./map-route.js";
import type { BarrioMap,MapPiece,PieceKind } from "./workshop.js";
import type { Vec3 } from "./protocol.js";
import { dockSpacing,supplyDock } from "./content/docks.js";
import { dockSolids,plotSolids,streetSolids } from "./content/street.js";
import { plotCenter } from "./content/plots.js";
import { aimAt,nearestStation,shopFixtureSolids,troublePoint,type Station } from "./content/shop.js";
import { ROULETTE_PAIRS,ROULETTE_STAND,counterFront,standPoint,type RouletteSpot } from "./content/roulette.js";
import { neighborhoodSolids } from "./content/movement.js";
import { mapHalf } from "./content/bounds.js";

const qx=[1,0,-1,0],qs=[0,1,0,-1];
export function piecePoint(piece:MapPiece,local:Vec3):Vec3 {
  const r=piece.rotation,s=piece.scale;
  return {x:piece.x+s*(qx[r]*local.x+qs[r]*local.z),y:local.y*s,z:piece.z+s*(qx[r]*local.z-qs[r]*local.x)};
}
export function localPoint(piece:MapPiece,world:Vec3):Vec3 {
  const r=piece.rotation,dx=world.x-piece.x,dz=world.z-piece.z,s=piece.scale;
  return {x:(qx[r]*dx-qs[r]*dz)/s,y:world.y/s,z:(qx[r]*dz+qs[r]*dx)/s};
}
function fallback(kind:PieceKind,x:number,z:number,team?:number):MapPiece {
  return {id:kind+(team??""),kind,x,z,rotation:0,scale:1,team};
}
export interface Solid extends Vec3 {width:number;height:number;depth:number}
const sizes:Partial<Record<PieceKind,readonly [number,number,number]>>={
  wall:[4,1.8,.5],bench:[2,.85,.7],tree:[.8,3.2,.8],kiosk:[3,2.7,3],lamp:[.28,3.4,.28],
};

export class NeighborhoodLayout {
  readonly shop:MapPiece;
  readonly custom:boolean;
  readonly solids:Solid[]=[];
  /** Puestos de la Ruleta del barrio: cada uno a mitad de camino entre dos casas, con el frente hacia el súper. */
  readonly roulettes:RouletteSpot[]=[];
  private readonly plots:MapPiece[]=[];
  private readonly docks:MapPiece[]=[];
  private readonly spawns:MapPiece[][]=[];
  constructor(readonly map?:BarrioMap) {
    const pieces=map?.pieces??[];
    this.shop=pieces.find(p=>p.kind==="shop")??fallback("shop",0,0);
    const changed=(a:MapPiece,b:MapPiece)=>a.x!==b.x || a.z!==b.z || a.rotation!==b.rotation || a.scale!==b.scale;
    let modified=changed(this.shop,fallback("shop",0,0));
    for(let team=0;team<4;team++){
      const plot=fallback("plot",plotCenter(team).x,plotCenter(team).z,team);
      const depot=supplyDock(team),dock=fallback("depot",depot.x,depot.z,team);
      this.plots[team]=pieces.find(p=>p.kind==="plot" && p.team===team)??plot;
      this.docks[team]=pieces.find(p=>p.kind==="depot" && p.team===team)??dock;
      const spawns=pieces.filter(p=>p.kind==="spawn" && p.team===team);
      this.spawns[team]=spawns.length?spawns:[fallback("spawn",[0,3,-3,6][team],8,team)];
      modified ||= changed(this.plots[team],plot) || changed(this.docks[team],dock);
    }
    this.custom=modified || Boolean(map && JSON.stringify(map.pieces)!==JSON.stringify(official.pieces));
    for(const s of neighborhoodSolids){
      // Paredes del súper: se mueven con la pieza del súper (llega hasta z = −8).
      const insideShop=Math.abs(s.x)<6 && s.z>-9 && s.z<6 && s.width<20;
      this.solids.push(insideShop?this.solid(this.shop,s):s);
    }
    for(const s of shopFixtureSolids)this.solids.push(this.solid(this.shop,s));
    this.solids.push(...streetSolids);
    for(const p of this.plots)for(const s of plotSolids)this.solids.push(this.solid(p,s));
    this.docks.forEach((p,team)=>{for(const s of dockSolids(team))this.solids.push(this.solid(p,s));});
    for(const p of pieces){
      const size=sizes[p.kind];
      if(size)this.solids.push(this.solid(p,{x:0,y:size[1]/2,z:0,width:size[0],height:size[1],depth:size[2]}));
    }
    for(const [a,b] of ROULETTE_PAIRS)this.placeRoulette(this.plots[a],this.plots[b]);
  }
  /**
   * Ruleta a mitad de camino entre dos casas. Si ahí estorba (una entrada, un banco…), se corre por la
   * mediatriz, alejándose del súper: sigue quedando igual de lejos de las dos casas.
   */
  private placeRoulette(p:MapPiece,q:MapPiece){
    const midX=(p.x+q.x)/2,midZ=(p.z+q.z)/2;
    let nx=p.z-q.z,nz=q.x-p.x;const length=Math.hypot(nx,nz)||1;nx/=length;nz/=length;
    if(nx*(midX-this.shop.x)+nz*(midZ-this.shop.z)<0){nx=-nx;nz=-nz;}
    const {width,height,counter}=ROULETTE_STAND,depth=counter+.6;
    const stand=(x:number,z:number)=>{
      const dx=this.shop.x-x,dz=this.shop.z-z;
      // Frente hacia el súper, en cuartos de vuelta: así el sólido queda alineado con los ejes.
      const rotation=Math.abs(dz)>=Math.abs(dx)?(dz>=0?0:Math.PI):(dx>=0?Math.PI/2:-Math.PI/2);
      const center=standPoint({x,z,rotation},{x:0,z:(counter-.1)/2}),side=Math.abs(Math.sin(rotation))>.5;
      return {spot:{x,z,rotation},solid:{x:center.x,y:height/2,z:center.z,width:side?depth:width,height,depth:side?width:depth}};
    };
    // Entradas (con el lugar del segundo vecino), obras, corralones y el súper quedan libres.
    const keep=[0,1,2,3].flatMap(team=>[this.spawn(team,0),this.spawn(team,1),this.site(team),this.dock(team,0),this.dock(team,1),{x:this.shop.x,y:0,z:this.shop.z}]);
    const fits=({solid}:ReturnType<typeof stand>)=>{
      const pad=.6,halfW=solid.width/2+pad,halfD=solid.depth/2+pad;
      if(Math.abs(solid.x)+halfW>mapHalf-1 || Math.abs(solid.z)+halfD>mapHalf-1) return false;
      if(keep.some(k=>Math.abs(k.x-solid.x)<halfW+1.5 && Math.abs(k.z-solid.z)<halfD+1.5)) return false;
      return !this.solids.some(s=>s.y+s.height/2>.1 && s.y-s.height/2<2.5 && s.width<mapHalf
        && Math.abs(s.x-solid.x)<halfW+s.width/2 && Math.abs(s.z-solid.z)<halfD+s.depth/2);
    };
    let chosen=stand(midX,midZ);
    for(let step=0;step<=12;step++){
      const option=stand(midX+nx*step*1.5,midZ+nz*step*1.5);
      if(fits(option)){chosen=option;break;}
    }
    this.roulettes.push(chosen.spot);this.solids.push(chosen.solid);
  }
  route(from:Vec3,to:Vec3,houses:readonly {team:number;built:number}[]) {
    const barriers=[...this.solids];
    for(const h of houses){
      const p=this.plot(h.team);
      if(h.built>=4)barriers.push(this.solid(p,{x:0,y:1.5,z:-2.44,width:8,height:3,depth:.18}));
      if(h.built>=5)barriers.push(this.solid(p,{x:-3.95,y:1.5,z:0,width:.18,height:3,depth:5}));
      if(h.built>=6)barriers.push(this.solid(p,{x:3.95,y:1.5,z:0,width:.18,height:3,depth:5}));
    }
    return safeRoute(from,to,barriers);
  }
  readonly piecePoint=piecePoint;
  readonly localPoint=localPoint;
  plot(team:number){return this.plots[team];}
  site(team:number,offset=0){return piecePoint(this.plot(team),{x:offset,y:0,z:4});}
  // Dos columnas; la segunda fila queda detrás.
  dock(team:number,slot=0){return piecePoint(this.docks[team],{x:(team%2?1:-1)*(slot%2)*dockSpacing.x,y:.4,z:slot>1?-dockSpacing.z:0});}
  spawn(team:number,slot=0) {
    const list=this.spawns[team],i=slot%list.length;
    return piecePoint(list[i],{x:0,y:0,z:Math.floor(slot/list.length)*3});
  }
  shopPoint(pos:Vec3){return piecePoint(this.shop,pos);}
  localShop(pos:Vec3){return localPoint(this.shop,pos);}
  station(pos:Vec3,yaw:number):Station|undefined{
    const inside=nearestStation(this.localShop(pos),yaw-this.shop.rotation*Math.PI/2);
    if(inside || pos.y>2) return inside;
    let best=Infinity,found:Station|undefined;
    this.roulettes.forEach((spot,stand)=>{
      const front=counterFront(spot),distance=aimAt(pos,yaw,front.x,front.z);
      if(distance<best){best=distance;found={id:"bet-sausage",sku:"sausage",label:"Ruleta del barrio",kind:"bet",x:front.x,z:front.z,stand};}
    });
    return found;
  }
  trouble(id:string,team:number) {
    const p=troublePoint(id,team);
    return piecePoint(this.plot(team),{x:p.x-plotCenter(team).x,y:p.y,z:p.z-plotCenter(team).z});
  }
  solid(piece:MapPiece,s:Solid):Solid{
    const center=piecePoint(piece,s),odd=piece.rotation%2===1,k=piece.scale;
    return {...center,width:(odd?s.depth:s.width)*k,height:s.height*k,depth:(odd?s.width:s.depth)*k};
  }
}


