import type {Solid} from "./layout.js";
import type {Vec3} from "./protocol.js";
import {mapHalf} from "./content/bounds.js";

// The neighborhood is bounded by mapHalf. Explore a one-metre grid with
// eight neighbors; disallow diagonal paths that clip the corner of a wall.
export function safeRoute(from:Vec3,end:Vec3,solids:readonly Solid[]):Vec3[]{
  const barriers=solids.filter(s=>s.y+s.height/2>.4 && s.y-s.height/2<1.6);
  const blocked=(x:number,z:number)=>Math.abs(x)>mapHalf-1 || Math.abs(z)>mapHalf-1 ||
    barriers.some(s=>Math.abs(s.x-x)<s.width/2+.37 && Math.abs(s.z-z)<s.depth/2+.37);
  function clear(a:Vec3,b:Vec3){
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*3));
    for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
    return true;
  }
  if(clear(from,end))return [end];
  const side=mapHalf*2+1;
  const key=(x:number,z:number)=>(x+mapHalf)*side+z+mapHalf;
  const point=(k:number)=>({x:Math.floor(k/side)-mapHalf,y:0,z:k%side-mapHalf});
  // Rounding an actor pressed against a fence can put the origin on its far side.
  const starts:Vec3[]=[];
  for(let x=Math.floor(from.x)-1;x<=Math.ceil(from.x)+1;x++)for(let z=Math.floor(from.z)-1;z<=Math.ceil(from.z)+1;z++){
    const p={x,y:0,z};
    if(!blocked(x,z) && clear(from,p))starts.push(p);
  }
  starts.sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z));
  if(!starts.length)return [from,end];
  const origin=starts[0],first=key(origin.x,origin.z),queue=[first],via=new Map([[first,first]]);
  let goal=first,best=Infinity;
  for(let i=0;i<queue.length;i++){
    const k=queue[i],p=point(k),d=Math.hypot(p.x-end.x,p.z-end.z);
    if(d<best){best=d;goal=k;}
    if(d<1.5 && clear(p,end)){goal=k;break;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const nx=p.x+dx,nz=p.z+dz,n=key(nx,nz);
      if(via.has(n) || blocked(nx,nz) || blocked(p.x+dx*.5,p.z+dz*.5) || dx && dz && (blocked(p.x+dx,p.z)||blocked(p.x,p.z+dz)))continue;
      via.set(n,k);queue.push(n);
    }
  }
  const reverse:Vec3[]=[];
  for(let k=goal;k!==first;k=via.get(k)!)reverse.push(point(k));
  const raw=[origin,...reverse.reverse(),end];
  const result:Vec3[]=[];let last=from;
  for(let i=0;i<raw.length;i++)if(i===raw.length-1||!clear(last,raw[i+1])){result.push(raw[i]);last=raw[i];}
  return result;
}
