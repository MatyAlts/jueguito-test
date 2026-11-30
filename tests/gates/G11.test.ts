import {expect,it} from "vitest";
import {characters} from "../../packages/shared/src/content/characters";
import {SABOTAGES} from "../../packages/shared/src/content/sabotages";
import {districtEvents} from "../../packages/shared/src/content/district-events";
import {mysteries} from "../../packages/shared/src/content/mysteries";
import {DIALOGUE} from "../../packages/shared/src/content/dialogue";
import "../m5/district-ui.test";

it("counts distinct authored content and checks every mystery has discoverable steps",()=>{
  const counts={
    personajes:new Set(characters.map(c=>c.name)).size,
    sabotajes:new Set(SABOTAGES.map(s=>s.id)).size,
    eventos:new Set(districtEvents.map(e=>e.id)).size,
    misterios:new Set(mysteries.map(m=>m.id)).size,
    frases:new Set(Object.values(DIALOGUE).flat().map(s=>s.normalize("NFC").trim().toLocaleLowerCase("es"))).size,
  };
  console.log("Contenido original",counts);
  expect(counts.personajes).toBeGreaterThanOrEqual(8);
  expect(counts.sabotajes).toBeGreaterThanOrEqual(18);
  expect(counts.eventos).toBeGreaterThanOrEqual(15);
  expect(counts.misterios).toBeGreaterThanOrEqual(5);
  expect(counts.frases).toBeGreaterThanOrEqual(300);
  for(const mystery of mysteries){
    expect(mystery.steps.length).toBeGreaterThanOrEqual(2);
    expect(mystery.steps.some(s=>s.locations.length>1)).toBe(true);
    for(const step of mystery.steps)expect(step.locations.length).toBeGreaterThan(0);
  }
});
it("ships distinct, playable neighborhoods that pass the same validator as the editor and server",async()=>{
  const {readdir,readFile}=await import("node:fs/promises");
  const {validateMap}=await import("../../packages/shared/src/map-validation");
  const {builtinMaps}=await import("../../packages/shared/src/maps");
  const directory="packages/shared/maps";
  const files=(await readdir(directory)).filter(name=>name.endsWith(".barrio.json"));
  expect(files).toEqual(expect.arrayContaining(["rotonda.barrio.json","pasaje.barrio.json"]));
  expect(files.length).toBeGreaterThanOrEqual(2);
  const maps=await Promise.all(files.map(async name=>validateMap(JSON.parse(await readFile(directory+"/"+name,"utf8")))));
  expect(new Set(maps.map(map=>map.name)).size).toBe(maps.length);
  expect(new Set(maps.map(map=>JSON.stringify(map.pieces))).size).toBe(maps.length);
  for(const map of maps) {
    expect(Object.values(builtinMaps).some(builtin=>JSON.stringify(validateMap(builtin))===JSON.stringify(map))).toBe(true);
    expect(map.schemaVersion).toBe(2);
    expect(new Set(map.pieces.filter(p=>p.kind==="plot").map(p=>p.team)).size).toBe(4);
  }
  console.log("Barrios jugables",maps.map(map=>({nombre:map.name,piezas:map.pieces.length,disparadores:map.triggers.length})));
});
