import { expect, it } from "vitest";
import { PROTOCOL_VERSION } from "../../packages/shared/src/protocol";
import { Client, type Room } from "@colyseus/sdk";
import { setTimeout as delay } from "node:timers/promises";
import type { Page } from "@playwright/test";
import type { Snapshot, Vec3 } from "../../packages/shared/src/protocol";
import { impairedLink } from "../helpers/impaired-link";
import { launchBrowser, startGame } from "../helpers/runtime";

interface Diagnostics { selfId:string; rendered:Vec3; players:Record<string,Vec3>; tick:number; acknowledged:number }
const read = (page:Page) => page.evaluate(() => (window as unknown as { vecinosNetwork:Diagnostics }).vecinosNetwork);
const distance = (a:Vec3,b:Vec3) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

it("reconciles two real clients over an impaired link and resumes the same seat after a TCP cut", async()=>{
  const game=await startGame(), browser=await launchBrowser();
  const hostLink=await impairedLink(game.ws,345), observerLink=await impairedLink(game.ws,879);
  let oracle:Room|undefined, truth:Snapshot|undefined;
  const occupants:Room[]=[];
  try {
    const host=await browser.newPage({viewport:{width:640,height:420}});
    const observer=await browser.newPage({viewport:{width:640,height:420}});
    await Promise.all([hostLink.route(host),observerLink.route(observer)]);
    async function enter(page:Page,url:string,name:string) {
      page.on("pageerror",error=>console.error(name,error.message));
      page.on("console",m=>{ if(m.type()==="error" || m.text().includes("reconnection")) console.log(name,m.text()); });
      await page.goto(url);
      await page.locator("#nickname").fill(name);
      await page.locator("#enter:enabled").click();
      await page.waitForFunction(()=>"vecinosNetwork" in window);
    }
    await enter(host,game.origin+"?debug=red","Anfitrión");
    await enter(observer,host.url(),"Testigo");
    const code=new URL(host.url()).searchParams.get("sala")!;
    oracle=await new Client(game.ws).joinById(code,{protocol:PROTOCOL_VERSION,name:"Municipio"});
    oracle.onMessage<Snapshot>("snapshot",data=>{truth=data;});
    for(let i=0;i<5;i++) {
      const participant=await new Client(game.ws).joinById(code,{protocol:PROTOCOL_VERSION,name:"Vecino "+(i+4)});
      participant.onMessage("snapshot",()=>{});
      occupants.push(participant);
    }
    const id=(await read(host)).selfId;
    const authority=()=>truth?.actors.find(a=>a.id===id);
    await host.locator("#start").click();
    await expect.poll(()=>truth?.actors.length).toBe(8);
    const start={...authority()!.position};
    await host.keyboard.down("KeyD");
    try { await expect.poll(()=>distance(start,authority()!.position),{timeout:12000}).toBeGreaterThan(1); }
    finally { await host.keyboard.up("KeyD"); }
    async function divergence() {
      const [self,other]=await Promise.all([read(host),read(observer)]);
      const target=authority()!.position, remote=other.players[id];
      return remote ? Math.max(distance(self.rendered,target),distance(remote,target)) : Infinity;
    }
    async function stableError() {
      let worst=0;
      for(let sample=0;sample<5;sample++) {
        worst=Math.max(worst,await divergence());
        await delay(50);
      }
      return worst;
    }
    async function assertConverged() {
      try { await expect.poll(stableError,{timeout:12000}).toBeLessThan(0.1); }
      catch (error) {
        const a=await read(host), b=await read(observer);
        console.error("Convergencia", { local:a.rendered, observer:b.players[id], authority:authority()?.position,
          ticks:[a.tick,b.tick,truth!.tick], observedPlayers:truth!.actors.map(actor=>actor.id) });
        throw error;
      }
    }
    await assertConverged();

    const t=performance.now(), bytes=hostLink.stats().bytes, observerBytes=observerLink.stats().bytes;
    const drive={sequence:1,forward:1,strafe:0,yaw:0,sprint:false,jump:false,action:"none",
      face:{gazeX:0,gazeY:0,mouth:0,emotion:0}};
    await Promise.all([host.keyboard.down("KeyS"),observer.keyboard.down("KeyS")]);

    let moving=0;
    for(let sample=0;sample<50;sample++) {
      oracle.send("input",{...drive,sequence:sample+1});
      for(const [i,participant] of occupants.entries()) {
        participant.send("input",{...drive,sequence:sample+1,yaw:Math.PI+i*0.13});
      }
      if(sample===15) console.log("Velocidades",truth!.actors.map(a=>[a.name,a.velocity.x,a.velocity.z,a.acknowledged]));
      moving=Math.max(moving,truth!.actors.filter(a=>Math.hypot(a.velocity.x,a.velocity.z)>0.2).length);
      await delay(100);
    }
    await Promise.all([host.keyboard.up("KeyS"),observer.keyboard.up("KeyS")]);
    for(const participant of [oracle,...occupants]) participant.send("input",{...drive,sequence:51,forward:0});
    const elapsed=performance.now()-t;
    const throughput=(hostLink.stats().bytes-bytes)*1000/elapsed;
    const observerThroughput=(observerLink.stats().bytes-observerBytes)*1000/elapsed;
    console.log("Tráfico TCP en partida", { bytesPerSecond:[Math.round(throughput),Math.round(observerThroughput)],
      seconds:elapsed/1000, peakMovingActors:moving, negotiatedDeflate:hostLink.stats().compressed });
    const before=authority()!;
    hostLink.cut();
    await expect.poll(()=>authority()?.bot,{timeout:5000,interval:35}).toBe(true);
    await expect.poll(()=>hostLink.stats().resumed,{timeout:15000}).toBe(true);
    await expect.poll(()=>authority()?.bot,{timeout:10000}).toBe(false);
    await expect.poll(async()=>(await read(host)).acknowledged,{timeout:10000}).toBeGreaterThan(before.acknowledged);
    expect((await read(host)).selfId).toBe(id);
    expect(authority()!.team).toBe(before.team);
    expect(hostLink.stats().connections).toBeGreaterThanOrEqual(2);
    await assertConverged();
    const stats=hostLink.stats();
    console.log("G5", { actor:id, RTTms:Math.round(stats.upMs+stats.downMs), upMs:stats.upMs,downMs:stats.downMs,
      rangeUp:[stats.minUp,stats.maxUp], bytesPerSecond:[Math.round(throughput),Math.round(observerThroughput)], finalErrorMeters:await divergence(),
      connections:stats.connections, negotiatedDeflate:stats.compressed, peakMovingActors:moving, reconnectionTokenObserved:stats.resumed });
    expect(stats.upMs+stats.downMs).toBeGreaterThan(125);
    expect(stats.maxUp-stats.minUp).toBeGreaterThan(35);
    expect(moving).toBe(8);
    expect(Math.max(throughput,observerThroughput)).toBeLessThan(40000);
  } finally {
    await Promise.all(occupants.map(room=>room.leave()));
    if(oracle) await oracle.leave();
    hostLink.stop();observerLink.stop();await browser.close();game.stop();
  }
},90000);










