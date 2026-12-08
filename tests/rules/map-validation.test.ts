import { readFileSync } from "node:fs";
import { expect,it } from "vitest";
import { validateMap } from "../../packages/shared/src/map-validation";
import type { BarrioMap } from "../../packages/shared/src/workshop";

function official():BarrioMap {
  return JSON.parse(readFileSync("packages/shared/maps/rotonda.barrio.json","utf8"));
}

it("migrates the six coordinates from the original browser game without losing the map name or author placement",()=>{
  const legacy={name:"Las Acacias",plots:[[-13,-11],[13,-11],[-13,12],[13,12]],shop:[0,-17],supply:[0,2]};
  for(const raw of [legacy,{schemaVersion:1,...legacy}]){
    const map=validateMap(raw);
    expect(map.schemaVersion).toBe(2);
    expect(map.name).toBe(legacy.name);
    for(let team=0;team<4;team++){
      const plot=map.pieces.find(p=>p.kind==="plot" && p.team===team)!;
      expect([plot.x,plot.z]).toEqual(legacy.plots[team]);
    }
    const shop=map.pieces.find(p=>p.kind==="shop")!;
    expect([shop.x,shop.z]).toEqual(legacy.shop);
    expect(validateMap(map)).toEqual(map);
  }
});

it("rejects invalid versions, structural errors, out-of-bounds transforms and broken trigger references",()=>{
  const map=official(), piece=map.pieces[0];
  const invalid:unknown[]=[
    null,[],{...map,schemaVersion:9},{...map,name:""},{...map,extraField:"unexpected"},
    {...map,pieces:[...map.pieces,piece]},
    ...[{kind:"unknown"},{x:Infinity},{z:50},{rotation:1.5},{rotation:4},{scale:.49},{scale:2.01}].map(field=>
      ({...map,pieces:[{...piece,...field},...map.pieces.slice(1)]})),
    {...map,pieces:map.pieces.filter(p=>p.kind!=="depot")},
    {...map,pieces:map.pieces.filter(p=>p.kind!=="spawn")},
    {...map,triggers:[{when:"approach",piece:"unlisted",condition:"always",action:"announce",text:"¿Y la pieza?"}]},
    {...map,triggers:[{when:"inspect",piece:piece.id,condition:"always",action:"unknown",text:"Prueba"}]},
  ];
  for(const item of invalid)expect(()=>validateMap(item)).toThrow();
});
it("rejects a trapped spawn, remote depot and map data exceeding the workshop limits",()=>{
  const map=official();
  const spawn=map.pieces.find(p=>p.kind==="spawn")!;
  const closed={...map,pieces:[...map.pieces,...[
    [-2,0,1],[2,0,1],[0,2,0],[0,-2,0],
  ].map(([x,z,rotation],i)=>({id:"enclosure-"+i,kind:"wall",x:spawn.x+x,z:spawn.z+z,rotation,scale:1.2}))]};
  expect(()=>validateMap(closed)).toThrow();
  const remote={...map,pieces:map.pieces.map(p=>p.kind==="depot" && p.team===0 ? {...p,x:39,z:39}:p)};
  expect(()=>validateMap(remote)).toThrow();
  expect(()=>validateMap({...map,pieces:Array.from({length:129},(_,i)=>({...map.pieces[0],id:"fixed-"+i}))})).toThrow();
  expect(()=>validateMap({...map,name:"p".repeat(49153)})).toThrow();
});

it("checks the transformed partner spawn before indexing the navigation grid",()=>{
  const map=official(),spawn=map.pieces.find(p=>p.kind==="spawn" && p.team===0)!;
  Object.assign(spawn,{x:49,z:0,rotation:1,scale:2});
  expect(()=>validateMap(map)).toThrow(/terreno/);
});
