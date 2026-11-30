import { expect,it } from "vitest";
import { launchBrowser,startGame } from "../helpers/runtime";

declare global {
  interface Window { cameraTestTracks:()=>Array<{kind:string;state:string}> }
}

it("loads the local face reader only with consent and stops its only media track",async()=>{
  const game=await startGame();
  const browser=await launchBrowser(["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]);
  try {
    const page=await browser.newPage();
    const cameraAssets:string[]=[];
    const external:string[]=[];
    page.on("request",request=>{
      if (/vision_wasm_internal|face_landmarker\.task/.test(request.url())) cameraAssets.push(request.url());
      if (/^https?:/.test(request.url()) && ![game.origin,game.api].includes(new URL(request.url()).origin)) external.push(request.url());
    });
    await page.addInitScript(()=>{
      const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      const requests:MediaStream[]=[];
      Object.assign(window,{cameraTestTracks:()=>requests.flatMap(s=>s.getTracks().map(t=>({kind:t.kind,state:t.readyState})))});
      navigator.mediaDevices.getUserMedia=async constraints=>{
        const stream=await original(constraints);
        requests.push(stream);
        return stream;
      };
    });
    const tracks=()=>page.evaluate(()=>window.cameraTestTracks());
    await page.goto(game.origin);
    await page.locator("#enter:enabled").click();
    await page.waitForFunction(()=>document.body.dataset.phase==="lobby");
    await page.keyboard.press("Escape");
    await page.locator("#face-camera-pause summary").click();
    expect(await tracks()).toEqual([]);
    expect(cameraAssets).toHaveLength(0);
    await page.locator("#face-camera-pause button").click();
    await page.waitForFunction(()=>document.querySelector("#face-camera-pause [role=status]")?.textContent?.includes("Acercá la cara"),{},{timeout:60_000});
    expect(await tracks()).toEqual([{kind:"video",state:"live"}]);
    expect(cameraAssets.some(url=>url.endsWith("/models/face_landmarker.task"))).toBe(true);
    expect(cameraAssets.some(url=>url.includes(".wasm"))).toBe(true);
    expect(external).toEqual([]);
    await page.locator("#camera-indicator").click();
    expect(await tracks()).toEqual([{kind:"video",state:"ended"}]);
    expect(await page.locator("#camera-indicator").isVisible()).toBe(false);
  } finally { await browser.close();game.stop(); }
},90_000);

