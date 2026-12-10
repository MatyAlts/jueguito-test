import "../m4/camera.test";
import { PROTOCOL_VERSION } from "../../packages/shared/src/protocol";
import {Client,type Room} from "@colyseus/sdk";
import { expect,it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Browser, Page } from "@playwright/test";
import { launchBrowser,startGame } from "../helpers/runtime";
import { writeVoiceFixture } from "../helpers/voice-fixture";
import type { Vec3,Snapshot } from "../../packages/shared/src/protocol";

interface Peer {
  connection:string;input:number;output:number;distance:number;occluded:boolean;mouth:number;mode:string;
}
interface Debug {
  audioPeers:RTCPeerConnection[];
  vecinosNetwork:{selfId:string;rendered:Vec3;acknowledged:number};
  vecinosVoice:{input:number;mouth:number;peers:Record<string,Peer>};
}
const net=(page:Page)=>page.evaluate(()=>(window as unknown as Debug).vecinosNetwork);
const voice=(page:Page)=>page.evaluate(()=>(window as unknown as Debug).vecinosVoice);
async function join(page:Page,url:string,name:string,character?:string) {
  await page.goto(url);
  if(character) await page.locator("#character").selectOption(character);
  await page.locator("#nickname").fill(name);
  await page.locator("#enter:enabled").click();
  await page.waitForFunction(()=>Boolean((window as unknown as Debug).vecinosNetwork?.selfId));
}
async function deniedPage(browser:Browser,origin:string) {
  const context=await browser.newContext({viewport:{width:900,height:620}});
  const page=await context.newPage(),devtools=await context.newCDPSession(page);
  const {targetInfo}=await devtools.send("Target.getTargetInfo");
  await devtools.send("Browser.setPermission",{permission:{name:"microphone"},setting:"denied",origin,
    browserContextId:targetInfo.browserContextId});
  await devtools.detach();
  return page;
}
async function checkDenial(page:Page) {
  await page.locator("#voice-start").click();
  await expect.poll(()=>page.locator("#voice-state").textContent()).toMatch(/sin permiso/i);
  expect(await page.evaluate(async()=>(await navigator.permissions.query({name:"microphone" as PermissionName})).state)).toBe("denied");
}
async function move(page:Page,x:number,z:number) {
  for(const [axis,target,negative,positive] of [["x",x,"KeyA","KeyD"],["z",z,"KeyW","KeyS"]] as const) {
    for(let attempt=0;attempt<18;attempt++) {
      const p=(await net(page)).rendered;
      const delta=target-p[axis];
      if(Math.abs(delta)<0.15) break;
      const key=delta<0?negative:positive;
      await page.keyboard.down(key);
      try { await page.waitForTimeout(Math.min(1000,Math.max(34,Math.abs(delta)*150))); }
      finally { await page.keyboard.up(key); }
      await page.waitForTimeout(230);
    }
    expect(Math.abs((await net(page)).rendered[axis]-target),`caminar a ${axis}=${target}`).toBeLessThan(0.22);
  }
}

async function sample(page:Page,peerId:string) {
  const readings=await page.evaluate(async id=>{
    const values:Peer[]=[];
    for(let i=0;i<22;i++) {
      const peer=(window as unknown as Debug).vecinosVoice.peers[id];
      values.push({...peer});
      await new Promise(resolve=>setTimeout(resolve,75));
    }
    return values;
  },peerId);
  const average=(key:"input"|"output"|"mouth"|"distance")=>
    readings.reduce((sum,v)=>sum+v[key],0)/readings.length;
  return { input:average("input"),output:average("output"),mouth:average("mouth"),distance:average("distance"),
    occluded:readings.every(v=>v.occluded), clear:readings.every(v=>!v.occluded),mouths:readings.map(v=>v.mouth) };
}

it("carries microphone samples and a synchronized mouth over WebRTC, spatializes received audio and permits play without a mic",async()=>{
  const game=await startGame();
  const temp=mkdtempSync(path.join(tmpdir(),"vecinos-g8-")),wav=path.join(temp,"vecino.wav");
  writeVoiceFixture(wav);
  const browser=await launchBrowser(["--use-fake-device-for-media-stream",`--use-file-for-fake-audio-capture=${wav}`,
    "--autoplay-policy=no-user-gesture-required"]);
  let witness:Room|undefined;
  try {
    const context=await browser.newContext({permissions:["microphone"],viewport:{width:640,height:400}});
    await context.addInitScript(()=>{
      const connections:RTCPeerConnection[]=[];
      Object.assign(window,{audioPeers:connections});
      window.RTCPeerConnection=class extends RTCPeerConnection {
        constructor(config?:RTCConfiguration){super(config);connections.push(this);}
      };
    });
    const speaker=await context.newPage(),listener=await context.newPage();
    await join(speaker,game.origin+"?debug=red","Habla Rulo");
    await join(listener,speaker.url(),"Escucha Tito");
    const speakerId=(await net(speaker)).selfId;
    const code=new URL(speaker.url()).searchParams.get("sala")!;
    witness=await new Client(game.ws).joinById(code,{name:"Testigo del cable",protocol:PROTOCOL_VERSION});
    const mouthOnWire:number[]=[];
    witness.onMessage<Snapshot>("snapshot",snap=>{
      const mouth=snap.actors.find(a=>a.id===speakerId)?.face.mouth;
      if(mouth!==undefined) mouthOnWire.push(mouth);
    });
    await speaker.locator("#voice-start").click();
    await listener.locator("#voice-start").click();
    const listenerId=(await net(listener)).selfId;
    await expect.poll(async()=>(await voice(listener))?.peers?.[speakerId]?.connection,{timeout:20000}).toBe("connected");
    try {
      await expect.poll(async()=>(await voice(listener)).peers[speakerId].input,{timeout:15000}).toBeGreaterThan(.005);
    } catch(error) {
      for(const page of [speaker,listener]) console.error("Audio",await voice(page),await page.evaluate(async()=>{
        const detail=[];
        for(const pc of (window as unknown as Debug).audioPeers) {
          const stats=await pc.getStats();
          for(const report of stats.values()) if(["outbound-rtp","inbound-rtp","media-source"].includes(report.type)) detail.push(report);
        }
        return detail;
      }));
      throw error;
    }
    await expect.poll(async()=>(await voice(speaker)).peers[listenerId].input,{timeout:15000}).toBeGreaterThan(.005);
    const receivedPackets=await listener.evaluate(async()=>{
      let packets=0;
      for(const pc of (window as unknown as Debug).audioPeers) {
        (await pc.getStats()).forEach(report=>{
          if(report.type==="inbound-rtp" && report.kind==="audio") packets+=report.packetsReceived;
        });
      }
      return packets;
    });
    expect(receivedPackets).toBeGreaterThan(0);
    await listener.locator("#voice-mute").click();
    // Reach the interior through the open door. Both listeners look north.
    await move(speaker,.75,0);
    await move(listener,.75,5);
    const near=await sample(listener,speakerId);
    expect(near.clear).toBe(true);expect(near.input).toBeGreaterThan(.005);
    expect(near.output).toBeGreaterThan(.0002);expect(near.mouth).toBeGreaterThan(.03);
    await move(listener,.75,15);
    const far=await sample(listener,speakerId);
    expect(far.clear).toBe(true);
    expect(far.distance).toBeGreaterThan(near.distance*2);
    expect(far.output/far.input).toBeLessThan(near.output/near.input*.78);
    await move(listener,3,5);
    await move(speaker,3,0);
    const wall=await sample(listener,speakerId);
    expect(wall.occluded).toBe(true);
    expect(Math.abs(wall.distance-near.distance)).toBeLessThan(.48);
    expect(wall.output/wall.input).toBeLessThan(near.output/near.input*.70);
    await speaker.locator("#voice-mute").click();
    await expect.poll(async()=>(await voice(listener)).peers[speakerId].input,{timeout:10000}).toBeLessThan(.003);
    const quiet=await sample(listener,speakerId);
    expect(quiet.mouth).toBeLessThan(near.mouth*.15);
    expect(quiet.output).toBeLessThan(wall.output*.2);
    await speaker.locator("#voice-mute").click();
    await expect.poll(async()=>(await voice(listener)).peers[speakerId].mouth,{timeout:10000}).toBeGreaterThan(.03);
    // Browser-managed denial, applied to its actual origin. No fake navigator or getUserMedia.
    const guest=await deniedPage(browser,game.origin);
    await join(guest,speaker.url(),"Sin micrófono");
    await checkDenial(guest);
    const previous=await net(guest);
    await guest.keyboard.down("KeyS");
    try { await expect.poll(async()=>Math.abs((await net(guest)).rendered.z-previous.rendered.z),{timeout:5000}).toBeGreaterThan(1); }
    finally { await guest.keyboard.up("KeyS"); }
    expect(mouthOnWire.some(v=>v>0.03)).toBe(true);
    expect(mouthOnWire).toContain(0);
    expect(mouthOnWire.every(v=>Math.abs(Math.round(v*63)-v*63)<1e-8)).toBe(true);
    const report=(s:Awaited<ReturnType<typeof sample>>)=>({distance:s.distance,in:s.input,out:s.output,mouth:s.mouth,occluded:s.occluded});
    console.log("G8 WebRTC", {near:report(near),far:report(far),wall:report(wall),muted:report(quiet),
      receivedPackets,quantizedSnapshots:mouthOnWire.length,denialKeptGamePlayable:true});
  } finally {
    if(witness) await witness.leave();
    await browser.close();game.stop();rmSync(temp,{recursive:true,force:true});
  }
},150000);







it("delivers a contextual world ping and quick phrases with both microphones denied",async()=>{
  const game=await startGame(),browser=await launchBrowser();
  try{
    const sender=await deniedPage(browser,game.origin),receiver=await deniedPage(browser,game.origin);
    await join(sender,game.origin+"?debug=red","Pepa","3");
    await join(receiver,sender.url(),"Lucho");
    await checkDenial(sender);await checkDenial(receiver);
    async function signal(index:number,label:string,kind:string) {
      const center={x:450,y:310}, angle=index*Math.PI/3-Math.PI/2;
      await sender.mouse.move(center.x,center.y);
      await sender.keyboard.down("KeyQ");
      try{
        await sender.mouse.click(center.x,center.y);
        await expect.poll(()=>sender.locator("#wheel").getAttribute("data-page")).toBe("barrio");
        await sender.mouse.move(center.x+Math.round(62*Math.cos(angle)),center.y+Math.round(62*Math.sin(angle)));
        await expect.poll(()=>sender.locator("#wheel .selected").textContent()).toMatch(new RegExp(label,"i"));
      }finally{await sender.keyboard.up("KeyQ");}
      const message=receiver.locator(`#social-feed [data-kind="${kind}"]`).last();
      await message.waitFor({state:"visible",timeout:5000});
      expect(await message.textContent()).toContain("Pepa");
      return message;
    }
    const ping=await signal(0,"Señalar","ping");
    const position=await ping.evaluate(el=>["x","y","z"].map(key=>Number((el as HTMLElement).dataset[key])));
    expect(position.every(Number.isFinite)).toBe(true);
    expect(Math.hypot(position[0],position[2]-6.5)).toBeLessThan(0.8);
    await sender.waitForTimeout(1200);
    const cry=await signal(4,"Grito","cry");
    expect(await cry.textContent()).toContain("¡Mis ruleros!");
    await sender.waitForTimeout(1200);
    const laugh=await signal(5,"Risa","laugh");
    expect(await laugh.textContent()).toContain("Venite que te explico.");
    console.log("G8 sin micrófono", {ping:position,receivedPhrases:["¡Mis ruleros!","Venite que te explico."]});
  }finally{await browser.close();game.stop();}
},45000);


