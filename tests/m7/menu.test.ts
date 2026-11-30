import {spawn} from "node:child_process";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {expect,it} from "vitest";
import {freePort,launchBrowser} from "../helpers/runtime";

it("serves the production menu, gallery and live room from a single origin",async()=>{
  const port=await freePort(),origin="http://127.0.0.1:"+port;
  const gallery=await mkdtemp(path.join(tmpdir(),"vecinos-menu-"));
  const browser=await launchBrowser();
  const server=spawn(process.execPath,["scripts/production.mjs"],{
    env:{...process.env,PORT:String(port),VECINOS_GALLERY_DIR:gallery},stdio:"inherit",windowsHide:true,
  });
  try{
    await expect.poll(async()=>{
      try{return (await fetch(origin+"/health")).ok;}catch{return false;}
    },{timeout:10000}).toBe(true);
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const sockets:string[]=[];
    page.on("websocket",ws=>sockets.push(ws.url()));
    await page.goto(origin,{waitUntil:"commit"});
    await page.locator("#enter:enabled").waitFor();
    const ms=await page.evaluate(()=>performance.now());
    expect(ms).toBeLessThan(5000);
    console.log("Menú de producción listo en "+Math.round(ms)+" ms");
    const res=await page.request.get(origin+"/gallery");
    expect(res.ok()).toBe(true);expect(await res.json()).toEqual([]);
    await page.locator("#enter").click();
    await page.locator("#short").click();
    await page.locator("#match-hud").waitFor({state:"visible"});
    expect(sockets.some(url=>new URL(url).host===new URL(origin).host)).toBe(true);
  }finally{
    server.kill();await browser.close();await rm(gallery,{recursive:true,force:true});
  }
},30000);
