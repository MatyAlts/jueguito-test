import {it,expect} from "vitest";
import type {Page} from "@playwright/test";
import type {} from "../../apps/client/src/performance";
import {startGame,launchBrowser} from "../helpers/runtime";

async function enter(page:Page,origin:string) {
  const errors:string[]=[];
  page.on("pageerror",error=>{errors.push(error.message);console.error("Error del navegador durante G10",error.message);});
  await page.goto(origin+"?debug=render");
  await page.locator("#enter:enabled").click();
  await page.locator("#start").click();
  await page.waitForFunction(()=>window.vecinosRender?.actors===8);
  return errors;
}

it("renders ten demanding views of four completed plots, eight players and an active neighborhood event",async()=>{
  const game=await startGame(1),browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    const errors=await enter(page,game.origin);
    // ODD-08: cada material tarda 3–5 s en colocarse, así que los bots necesitan más tiempo para las cuatro casas.
    await page.waitForFunction(()=>{const p=window.vecinosRender!;return p.houses.length===4 && Math.min(...p.houses)>=12 && !!p.event;},undefined,{timeout:480000});
    await page.keyboard.down("KeyQ");
    const result=await page.evaluate(()=>{const p=window.vecinosRender!;return {houses:p.houses,actors:p.actors,event:p.event,views:p.survey()};});
    const calls=Math.max(...result.views.map(v=>v.calls)),triangles=Math.max(...result.views.map(v=>v.triangles));
    console.log("Escena 1080p",JSON.stringify({casas:result.houses,actores:result.actors,evento:result.event,vistas:result.views.length,calls,triangles}));
    expect(result.views.every(v=>v.calls>0 && v.triangles>0)).toBe(true);
    expect(calls).toBeLessThan(300);expect(triangles).toBeLessThan(500000);
    expect(errors).toEqual([]);
  }finally{await browser.close();game.stop();}
},520000);

it("stabilizes collected heap and resident WebGL resources through ten actual rematches",async()=>{
  const game=await startGame(120),browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const cdp=await page.context().newCDPSession(page);
    const errors=await enter(page,game.origin);
    const url=page.url(),heap:number[]=[],backing:number[]=[],geometries:number[]=[],textures:number[]=[];
    for(let round=1;round<=11;round++){
      try{await page.locator("#appraisal").waitFor({state:"visible",timeout:60000});}
      catch(error){
        console.error("Ronda esperada",round,"fase",await page.locator("body").getAttribute("data-phase"),"servidor",game.logs.slice(-4));
        throw error;
      }
      await page.waitForFunction(n=>window.vecinosRender?.round===n,round);
      const resources=await page.evaluate(()=>window.vecinosRender!.survey().at(-1)!);
      await cdp.send("HeapProfiler.collectGarbage");
      const usage=await cdp.send("Runtime.getHeapUsage");
      heap.push(usage.usedSize);backing.push(usage.backingStorageSize);
      geometries.push(resources.geometries);textures.push(resources.textures);
      if(round<=10){
        await page.locator("#rematch").click();
        await page.waitForFunction(n=>window.vecinosRender?.round===n,round+1);
      }
    }
    expect(page.url()).toBe(url);
    const mib=(v:number)=>+(v/1048576).toFixed(2);
    console.log("Diez revanchas, heap pos-GC MiB",heap.map(mib),"memoria de respaldo MiB",backing.map(mib),"geometrías",geometries,"texturas",textures);
    // Resources load lazily on their first event. Compare the final 6 rounds
    // within a fixed envelope and bound growth from the first measured game.
    const growth=(a:number[])=>a.at(-1)!-a[0];
    expect(Math.max(...heap.slice(5))-Math.min(...heap.slice(5))).toBeLessThan(8*1048576);
    expect(growth(heap)).toBeLessThan(12*1048576);
    expect(Math.max(...backing.slice(5))-Math.min(...backing.slice(5))).toBeLessThan(8*1048576);
    expect(growth(geometries)).toBeLessThanOrEqual(24);
    expect(growth(textures)).toBeLessThanOrEqual(8);
    expect(Math.max(...geometries.slice(5))-Math.min(...geometries.slice(5))).toBeLessThanOrEqual(8);
    expect(Math.max(...textures.slice(5))-Math.min(...textures.slice(5))).toBeLessThanOrEqual(4);
    expect(errors).toEqual([]);
  }finally{await browser.close();game.stop();}
},180000);
