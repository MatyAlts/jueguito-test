import { expect,it } from "vitest";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { BarrioMap,GalleryEntry } from "../../packages/shared/src/workshop";
import { validateMap } from "../../packages/shared/src/map-validation";
import { launchBrowser,startGame } from "../helpers/runtime";

async function edit(page:Page,id:string,n:number) {
  const input=page.locator(id);
  await input.fill(String(n));await input.press("Tab");
}
it("authors, publishes, downloads, shares and plays the edited layout and trigger via the municipality editor",async()=>{
  const game=await startGame(),browser=await launchBrowser();
  const name="Pasaje del ladrillo zurdo",line="¡Pasaste por la pared del ladrillo zurdo!";
  try{
    const author=await browser.newPage({viewport:{width:1366,height:768},acceptDownloads:true});
    await author.goto(game.origin);
    await author.locator("#municipio").click();
    await author.locator("#map-name").fill(name);
    await author.locator("#map-name").press("Tab");
    await author.locator("#piece-select").selectOption("entrada-0");
    await edit(author,"#piece-x",-5);
    await edit(author,"#piece-z",24);
    await author.locator("#map-kind").selectOption("wall");
    await author.locator("#piece-add").click();
    const wallId=await author.locator("#piece-select").inputValue();
    expect(wallId).toBeTruthy();
    await edit(author,"#piece-x",-5);
    await edit(author,"#piece-z",18);
    await edit(author,"#piece-scale",1.5);
    await author.locator("#piece-copy").click();
    const copy=await author.locator("#piece-select").inputValue();
    expect(copy).not.toBe(wallId);
    await author.locator("#map-undo").click();
    expect(await author.locator(`#piece-select option[value="${copy}"]`).count()).toBe(0);
    await author.locator("#map-redo").click();
    await author.locator("#piece-select").selectOption(copy);
    await author.locator("#piece-delete").click();
    await author.locator("#trigger-piece").selectOption(wallId);
    await author.locator("#trigger-when").selectOption("approach");
    await author.locator("#trigger-condition").selectOption("always");
    await author.locator("#trigger-action").selectOption("announce");
    await author.locator("#trigger-text").fill(line);
    await author.locator("#trigger-add").click();
    const published=author.waitForResponse(r=>new URL(r.url()).pathname==="/gallery" && r.request().method()==="POST");
    await author.locator("#map-publish").click();
    const publication=await published;
    if(!publication.ok()) throw Error("La galería rechazó el barrio del editor: "+await publication.text());
    const entry:GalleryEntry=await publication.json();
    expect(entry.name).toBe(name);expect(entry.code.length).toBeGreaterThanOrEqual(4);
    await expect.poll(()=>author.locator("#map-code").getAttribute("data-code")).toBe(entry.code);
    const link=await author.locator("#map-link").getAttribute("href");
    expect(link).toBeTruthy();
    const share=new URL(link!,author.url());
    expect(share.searchParams.get("mapa")).toBe(entry.code);

    // A fresh browser context has none of the author's local map state.
    const player=await browser.newPage({viewport:{width:1100,height:720},acceptDownloads:true});
    await player.goto(game.origin);
    await player.locator("#municipio").click();
    await player.locator("#gallery-show").click();
    await player.locator("#gallery-query").fill(name);
    await player.locator("#gallery-search").click();
    const item=player.locator("#gallery-entries article").filter({hasText:name});
    await item.getByRole("combobox").selectOption("4");
    const rating=player.waitForResponse(r=>new URL(r.url()).pathname==="/gallery/"+entry.code+"/rate" && r.request().method()==="POST");
    await item.getByRole("button",{name:"Valorar"}).click();
    const rated=await rating;
    expect(rated.ok()).toBe(true);expect(await rated.json()).toMatchObject({rating:4,votes:1});
    await item.getByPlaceholder("Motivo del reporte").fill("Control del mapa de prueba");
    const reported=player.waitForResponse(r=>new URL(r.url()).pathname==="/gallery/"+entry.code+"/report" && r.request().method()==="POST");
    await item.getByRole("button",{name:"Reportar"}).click();
    expect((await reported).ok()).toBe(true);
    const get=player.waitForResponse(r=>new URL(r.url()).pathname==="/gallery/"+entry.code && r.request().method()==="GET");
    await player.locator(`#gallery-entries button[data-load="${entry.code}"]`).click();
    const loaded=await get;
    expect(loaded.ok()).toBe(true);
    await expect.poll(()=>player.locator("#map-name").inputValue()).toBe(name);
    const download=player.waitForEvent("download");
    await player.locator("#map-export").click();
    const file=await download;
    expect(file.suggestedFilename()).toMatch(/\.barrio\.json$/);
    const map:BarrioMap=validateMap(JSON.parse(await readFile((await file.path())!,"utf8")));
    expect(map).toEqual(validateMap(await loaded.json()));
    expect(map.pieces.find(p=>p.id===wallId)).toMatchObject({kind:"wall",x:-5,z:18,scale:1.5});
    expect(map.triggers).toContainEqual({piece:wallId,when:"approach",condition:"always",action:"announce",text:line});

    await player.locator("#map-file").setInputFiles({name:"corrupto.barrio.json",mimeType:"application/json",buffer:Buffer.from("{")});
    await expect.poll(()=>player.locator("#map-status").textContent()).toMatch(/JSON|Unexpected|formato|barrio|archivo/i);
    expect(await player.locator("#map-name").inputValue()).toBe(name);
    await player.locator("#map-name").fill("Borrador sin publicar");
    await player.locator("#map-name").press("Tab");
    await player.locator("#map-file").setInputFiles((await file.path())!);
    await expect.poll(()=>player.locator("#map-name").inputValue()).toBe(name);
    await expect.poll(()=>player.locator("#piece-select option").count()).toBe(map.pieces.length);

    const play=await browser.newPage({viewport:{width:900,height:620}});
    share.searchParams.set("debug","red");
    await play.goto(share.toString());
    await play.locator("#enter:enabled").click();
    await play.waitForURL(url=>url.searchParams.has("sala"));
    await play.locator("#start").click();
    await play.locator("#match-hud").waitFor({state:"visible"});
    const pose=()=>play.evaluate(()=>(window as unknown as {vecinosNetwork:{rendered:{x:number;z:number}}}).vecinosNetwork.rendered);
    await expect.poll(async()=>{const p=await pose();return Math.hypot(p.x+5,p.z-24);},{timeout:5000}).toBeLessThan(.45);
    const notice=play.locator("#context").filter({hasText:line});
    await play.keyboard.down("KeyW");
    let stoppedAt=0;
    try{
      await notice.waitFor({state:"visible",timeout:8000});
      await play.waitForTimeout(1100);
      stoppedAt=(await pose()).z;
      expect(stoppedAt).toBeGreaterThan(18);
      expect(stoppedAt).toBeLessThan(20.4);
      await play.waitForTimeout(500);
      expect(Math.abs((await pose()).z-stoppedAt)).toBeLessThan(.15);
    }finally{await play.keyboard.up("KeyW");}
    console.log("G9", {barrio:name,codigo:entry.code,piezas:map.pieces.length,pared:wallId,spawn:[-5,24],detenidoEnZ:stoppedAt,anuncio:line});
  }finally{await browser.close();game.stop();}
},90000);

it("rejects invalid maps at the public gallery boundary without publishing an entry",async()=>{
  const game=await startGame();
  try{
    const source=JSON.parse(await readFile("packages/shared/maps/rotonda.barrio.json","utf8")) as BarrioMap;
    for(const map of [{...source,schemaVersion:99},{...source,pieces:[]},
      {...source,triggers:[{when:"inspect",piece:"missing",condition:"always",action:"announce",text:"Prueba"}]},
      {...source,triggers:[{when:"approach",piece:source.pieces[0].id,condition:"always",action:"unsupported",text:"Prueba"}]}]){
      const response=await fetch(game.api+"/gallery",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(map)});
      expect(response.status).toBeGreaterThanOrEqual(400);expect(response.status).toBeLessThan(500);
    }
    const list=await fetch(game.api+"/gallery");
    expect(list.ok).toBe(true);expect(await list.json()).toEqual([]);
  }finally{game.stop();}
},30000);





