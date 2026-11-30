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
it("ships two playable neighborhoods in the workshop format",async()=>{
  const {readdir,readFile}=await import("node:fs/promises");
  const directory="packages/shared/maps";
  const maps=(await readdir(directory)).filter(name=>name.endsWith(".barrio.json"));
  expect(maps.length).toBeGreaterThanOrEqual(2);
  for(const name of maps)expect(JSON.parse(await readFile(directory+"/"+name,"utf8")).schemaVersion).toBeGreaterThan(0);
});
