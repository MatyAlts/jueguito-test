import {expect,it} from "vitest";
import {startGame,launchBrowser} from "../helpers/runtime";

it("shows fifteen different neighborhood events and lets a player read the neighborhood phone",async()=>{
  const runtime=await startGame(12);
  const browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors:string[]=[];
    page.on("pageerror",error=>{if(!errors.includes(error.message)){errors.push(error.message);console.error(error.stack);}});
    await page.goto(runtime.origin);
    await page.locator("#enter:enabled").click();
    await page.evaluate(()=>{
      const label=document.querySelector<HTMLElement>("#district-event")!;
      const found=new Set<string>();
      Object.assign(window,{observedDistrictEvents:found});
      new MutationObserver(()=>{
        if(label.dataset.event && label.textContent?.trim() && !label.hidden)found.add(label.dataset.event);
      }).observe(label,{attributes:true,childList:true,subtree:true});
    });
    await page.locator("#start").click();
    const phone=page.locator("#phone-toggle");
    await phone.waitFor({state:"visible"});
    await phone.click();
    await page.locator("#phone-chat").click();
    await page.locator("#district-feed [data-author]").first().waitFor();
    await page.waitForFunction(()=>document.body.dataset.phase==="appraisal" ||
      (window as unknown as {observedDistrictEvents:Set<string>}).observedDistrictEvents.size>=15,undefined,{timeout:85000});
    const events=await page.evaluate(()=>[...(window as unknown as {observedDistrictEvents:Set<string>}).observedDistrictEvents]);
    console.log("Eventos observados desde el celular y el barrio:",events.join(", "));
    expect(errors).toEqual([]);
    expect(events.length).toBeGreaterThanOrEqual(15);
    await page.locator("#phone-journal").click();
    expect(await page.locator("#district-journal").isVisible()).toBe(true);
  }finally{await browser.close();runtime.stop();}
},100000);
