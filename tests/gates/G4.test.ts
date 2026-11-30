import "../m7/experience.test";
import "../m7/highlights.test";
import "../m7/moderation.test";
import { it, expect } from "vitest";
import type { Page } from "@playwright/test";
import { startGame, launchBrowser } from "../helpers/runtime";

it("eight browser players move, finish the short match and request a rematch",async()=>{
  const runtime=await startGame(20);
  const browser=await launchBrowser();
  const errors:string[]=[];
  const clients:Page[]=[];
  try {
    for(let index=0;index<8;index++) {
      const page=await browser.newPage({viewport:{width:800,height:500}});
      clients.push(page);
      page.on("pageerror",error=>(console.error("Browser",index,error.message),errors.push(error.message)));
      page.on("console",message=>{if(message.type()==="error") errors.push(message.text());});
      await page.goto(index===0?runtime.origin+"?debug=red":clients[0].url());
      await page.locator("#nickname").fill("Vecino "+(index+1));
      await page.locator("#enter:enabled").click();
      await page.waitForURL(url=>url.searchParams.has("sala"));
      await page.locator("#room-info").waitFor({state:"visible"});
      await page.waitForFunction(()=>document.querySelector("#room-info")?.textContent?.includes(" / 8"),{},{timeout:15000});
    }
    const host=clients[0];
    await expect.poll(()=>host.locator("#room-info").innerText()).toMatch(/8\s*\/\s*8/);
    await host.locator("#short").click();
    await Promise.all(clients.map(async page=>{
      await page.locator("#match-hud").waitFor({state:"visible"});
      const before=await page.evaluate(()=> {
        const net=(window as unknown as {vecinosNetwork:{selfId:string;players:Record<string,{x:number;z:number}>}}).vecinosNetwork;
        return net.players[net.selfId];
      });
      await page.keyboard.down("KeyW");
      await page.keyboard.press("Space",{delay:80});
      await page.waitForFunction((start)=>{
        const net=(window as unknown as {vecinosNetwork:{selfId:string;players:Record<string,{x:number;z:number}>}}).vecinosNetwork;
        const player=net.players[net.selfId];
        return Math.hypot(player.x-start.x,player.z-start.z)>.15;
      },before,{timeout:12000});
      await page.keyboard.up("KeyW");
      await page.mouse.click(410,255);
    }));
    await Promise.all(clients.map(page=>page.locator("#appraisal").waitFor({state:"visible",timeout:120000})));
    const results=await Promise.all(clients.map(page=>page.locator("#scores").innerText()));
    expect(new Set(results).size).toBe(1);
    expect(results[0].trim().length).toBeGreaterThan(20);
    await Promise.all([...clients.slice(1),host].map(page=>page.locator("#rematch").click()));
    await Promise.all(clients.map(page=>page.waitForFunction(()=>Number(document.body.dataset.round)>=2)));
    expect(errors).toEqual([]);
    console.log("8/8 clientes, tasación coincidente, ocho pedidos de revancha, ronda 2, errores de consola:",errors.length);
  } finally { await browser.close();runtime.stop(); }
},240000);


