import {expect,it} from "vitest";
import type {Page} from "@playwright/test";
import {launchBrowser,startGame} from "../helpers/runtime";
type Reading={rendered:{x:number;z:number};pitch:number;yaw:number;fov:number;pixelRatio:number;audio:{phase:string;beat:number;duck:number;rms:number;music:number;effects:number}};
function measurement(p:Page){return p.evaluate(()=>(window as unknown as {vecinosNetwork:Reading}).vecinosNetwork);}
async function slider(page:Page,id:string,end:"Home"|"End"){
  await page.locator("#pref-"+id).focus();await page.keyboard.press(end);
}

it("applies and remembers input, graphics and audio options during normal play",async()=>{
 const game=await startGame(),browser=await launchBrowser();
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}}),errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(game.origin+"/?debug=red");await page.locator("#welcome-settings").click();
  await page.locator("#tab-screen").click();
  await slider(page,"fov","End");await slider(page,"text","End");
  await page.locator("#pref-calm").check();await page.locator("#pref-colors").check();await page.selectOption("#pref-quality","low");
  await page.locator("#tab-mouse").click();await slider(page,"sensitivity","End");await page.locator("#pref-invert").check();
  await page.locator("#tab-keys").click();await page.locator("#bind-KeyW").click();await page.keyboard.press("i");
  await page.locator("#options-close").click();await page.locator("#enter").click();await page.locator("#start").click();
  await page.waitForFunction(()=>(window as unknown as {vecinosNetwork?:Reading}).vecinosNetwork?.audio.phase==="morning");
  expect((await measurement(page)).fov).toBe(95);expect((await measurement(page)).pixelRatio).toBeCloseTo(.72);
  expect(await page.locator("html").getAttribute("class")).toContain("distinct-colors");
  expect(await page.locator("#controls").textContent()).toContain("IASD");
  const before=await measurement(page);
  await page.keyboard.down("w");await page.waitForTimeout(350);await page.keyboard.up("w");
  expect(Math.abs((await measurement(page)).rendered.z-before.rendered.z)).toBeLessThan(.12);
  await page.keyboard.down("i");await page.waitForTimeout(400);await page.keyboard.up("i");
  await expect.poll(async()=>(await measurement(page)).rendered.z).toBeLessThan(before.rendered.z-1);
  await page.locator("#world").dispatchEvent("mousemove",{buttons:1,movementX:20,movementY:20});
  await expect.poll(async()=>(await measurement(page)).pitch).toBeCloseTo(.1,2);
  expect((await measurement(page)).yaw).toBeCloseTo(before.yaw-.1,2);
  await expect.poll(async()=>(await measurement(page)).audio.rms).toBeGreaterThan(.0001);
  await page.keyboard.press("Space");await expect.poll(async()=>await page.locator("#directional-caption").textContent()).toContain("Salto");
  await page.keyboard.press("Escape");await page.locator("#pause-settings").click();await page.locator("#tab-sound").click();
  await slider(page,"music","Home");await slider(page,"effects","Home");await page.locator("#pref-captions").uncheck();
  await page.locator("#options-close").click();await page.locator("#resume").click();
  await expect.poll(async()=>(await measurement(page)).audio.music).toBeLessThan(.0001);
  await expect.poll(async()=>(await measurement(page)).audio.effects).toBeLessThan(.0001);
  await expect.poll(async()=>(await measurement(page)).audio.rms).toBeLessThan(.00001);
  expect(await page.locator("#directional-caption").isHidden()).toBe(true);
  await page.goto(game.origin);await page.locator("#welcome-settings").click();
  expect(await page.locator("#bind-KeyW").textContent()).toBe("I");expect(await page.locator("#pref-fov").inputValue()).toBe("95");
  expect(errors).toEqual([]);
 }finally{await browser.close();game.stop();}
},90000);

it("guides the first wall for 60–90 match seconds and lets a neighbor skip or restart",async()=>{
 const game=await startGame(7),browser=await launchBrowser();
 try{
  const page=await browser.newPage();await page.goto(game.origin);await page.locator("#enter").click();await page.locator("#start").click();
  await page.locator("#tutorial").waitFor({state:"visible"});expect(await page.locator("#tutorial-line").textContent()).toMatch(/Movete|Buscá/);
  await page.locator("#tutorial-skip").click();await page.locator("#tutorial").waitFor({state:"hidden"});
  await page.keyboard.press("Escape");await page.locator("#tutorial-again").click();
  await page.locator("#tutorial").waitFor({state:"visible"});await expect.poll(async()=>await page.locator("#tutorial-line").textContent(),{timeout:6000}).toContain("corralón");
  await expect.poll(async()=>Number(await page.locator("#tutorial-progress").getAttribute("value")),{timeout:18000}).toBeGreaterThan(59);
  await page.locator("#tutorial").waitFor({state:"hidden",timeout:10000});
  expect(Number(await page.locator("#tutorial-progress").getAttribute("value"))).toBeLessThanOrEqual(90);
 }finally{await browser.close();game.stop();}
},60000);

it("explains the desktop requirement on a touch phone",async()=>{
 const game=await startGame(),browser=await launchBrowser();
 try{const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await page.goto(game.origin);
   await expect.poll(async()=>await page.locator("#status").textContent()).toContain("computadora con teclado y mouse");
   expect(await page.locator("#enter").isVisible()).toBe(false);
 }finally{await browser.close();game.stop();}
},30000);
