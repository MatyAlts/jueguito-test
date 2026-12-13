import {it,expect} from "vitest";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {launchBrowser,startGame} from "../helpers/runtime";
import {Chronicle} from "../../apps/client/src/highlights/chronicle";
import type {Snapshot} from "../../packages/shared/src/protocol";

it("retains twenty seconds of state history and releases samples from the preceding round",()=>{
  const archive=new Chronicle();
  const base:Snapshot={actors:[],props:[],tick:0,phase:"lobby"};
  for(let i=0;i<650;i++)archive.ingest({...base,tick:i},i*50);
  const frames=archive.clip();
  expect(frames.at(-1)!.at-frames[0].at).toBe(20000);
  expect(frames[0].state.tick).toBe(249);expect(frames).toHaveLength(401);
  archive.clear();expect(archive.clip()).toEqual([]);expect(archive.cards.size).toBe(0);
});

it("plays a real slow-motion clip, exports a silent video on request and downloads the photographed front page",async()=>{
  const game=await startGame(35), browser=await launchBrowser();
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768},acceptDownloads:true});
    await page.addInitScript(()=>{
      const recordings:Array<string[]>=[];
      Object.assign(window,{captureKinds:recordings});
      window.MediaRecorder=class extends MediaRecorder {
        constructor(s:MediaStream,options?:MediaRecorderOptions){super(s,options);recordings.push(s.getTracks().map(t=>t.kind));}
      };
    });
    page.on("pageerror",e=>console.error("Error del juego",e.message));
    const encodes=()=>page.evaluate(()=>(window as unknown as {captureKinds:string[][]}).captureKinds);
    await page.goto(game.origin);await page.locator("#nickname").fill("Mabel");
    await page.locator("#enter:enabled").click();await page.locator("#start").click();
    await page.locator("#match-hud").waitFor();
    await page.keyboard.press("Escape");await page.locator("#photo-mode").click();
    await expect.poll(()=>page.locator("body").getAttribute("data-camera-mode")).toBe("photo");
    const photograph=async()=>{
      const download=page.waitForEvent("download");
      await page.locator("#save-photo").click();
      const result=await download;expect(result.suggestedFilename()).toBe("foto-del-barrio.png");
      return readFile((await result.path())!);
    };
    const still=await photograph();
    await page.keyboard.down("KeyW");await page.waitForTimeout(400);await page.keyboard.up("KeyW");
    await page.mouse.move(650,320);await page.mouse.down();await page.mouse.move(790,240,{steps:10});await page.mouse.up();
    const moved=await photograph();expect(still.equals(moved)).toBe(false);
    await page.locator("#close-camera").click();
    await page.locator("#resume").click();
    await page.keyboard.down("KeyW");await page.waitForTimeout(350);await page.keyboard.up("KeyW");
    await page.locator("#appraisal").waitFor({state:"visible",timeout:35000});
    expect(await encodes()).toEqual([]);
    await page.locator("#view-paper").click();
    const front=page.locator("#newspaper-page");await front.waitFor();
    const photoColors=await front.evaluate((el:HTMLCanvasElement)=>{
      const p=el.getContext("2d")!.getImageData(60,360,990,330).data,colors=new Set<number>();
      for(let i=0;i<p.length;i+=60) colors.add(p[i]*65536+p[i+1]*256+p[i+2]);return colors.size;
    });
    expect(photoColors).toBeGreaterThan(50);
    const paper=page.waitForEvent("download");await page.locator("#export-paper").click();
    const issue=await paper, png=await readFile((await issue.path())!);
    expect(issue.suggestedFilename()).toBe("el-chisme-del-barrio.png");
    expect(png.subarray(1,4).toString()).toBe("PNG");expect(png.readUInt32BE(16)).toBe(1120);
    if(process.env.VECINOS_CAPTURE_M7){
      await page.setViewportSize({width:1920,height:1080});
      await page.screenshot({path:path.resolve("docs/capturas/M7-1920x1080.png")});
      await page.setViewportSize({width:1366,height:768});
    }
    await page.locator("#close-camera").click();await page.locator("#final-replay").click();
    await page.waitForFunction(()=>document.body.dataset.cameraMode==="replay");
    const stamp=Number(await page.locator("#chusma").getAttribute("data-tick"));
    await expect.poll(async()=>Number(await page.locator("#chusma").getAttribute("data-tick"))).toBeGreaterThan(stamp);
    if(process.env.VECINOS_CAPTURE_M7)await page.screenshot({path:path.resolve("docs/capturas/M7-1366x768.png")});
    expect(await encodes()).toEqual([]);
    const clip=page.waitForEvent("download",{timeout:45000});await page.locator("#export-replay").click();
    const movie=await clip, webm=await readFile((await movie.path())!);
    expect(movie.suggestedFilename()).toBe("camara-chusma.webm");
    expect(await encodes()).toEqual([["video"]]);
    expect(webm.readUInt32BE(0)).toBe(0x1a45dfa3);
    const decoded=await page.evaluate(async b64=>{
      const data=Uint8Array.from(atob(b64),s=>s.charCodeAt(0)),v=document.createElement("video");
      const url=URL.createObjectURL(new Blob([data],{type:"video/webm"}));
      try{
        v.src=url;v.muted=true;await v.play();
        await new Promise<void>(resolve=>v.requestVideoFrameCallback(()=>resolve()));
        return {width:v.videoWidth,height:v.videoHeight,time:v.currentTime};
      }finally{v.pause();v.removeAttribute("src");v.load();URL.revokeObjectURL(url);}
    },webm.toString("base64"));
    expect(decoded.width).toBeGreaterThan(0);expect(decoded.height).toBeGreaterThan(0);
    console.log("Cámara chusma",{tapaPNG:png.length,coloresEnFoto:photoColors,videoWebM:webm.length,video:decoded,pistas:await encodes()});
  }finally{await browser.close();game.stop();}
},110000);

