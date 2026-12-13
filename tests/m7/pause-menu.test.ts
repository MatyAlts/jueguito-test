import {expect,it} from "vitest";
import {launchBrowser,startGame} from "../helpers/runtime";

it("shows the empty hand, steps back with Escape and leaves the room only after confirming",async()=>{
 const game=await startGame(),browser=await launchBrowser();
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}}),errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(game.origin);await page.locator("#enter").click();await page.locator("#start").click();
  await page.locator("#hand").waitFor({state:"visible"});
  await expect.poll(async()=>await page.locator("#hand-name").textContent()).toBe("Nada");
  await page.keyboard.press("Escape");await page.locator("#pause").waitFor({state:"visible"});
  await page.waitForTimeout(400);
  await page.locator("#leave").click();await page.locator("#pause-confirm").waitFor({state:"visible"});
  await page.keyboard.press("Escape");await page.locator("#pause-main").waitFor({state:"visible"});
  await page.keyboard.press("Escape");await page.locator("#pause").waitFor({state:"hidden"});
  await page.keyboard.press("Escape");await page.locator("#leave").click();await page.locator("#leave-yes").click();
  await page.locator("#welcome").waitFor({state:"visible"});await page.locator("#enter:enabled").waitFor();
  expect(new URL(page.url()).searchParams.has("sala")).toBe(false);
  expect(errors).toEqual([]);
 }finally{await browser.close();game.stop();}
},90000);
