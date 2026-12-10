import { PROTOCOL_VERSION } from "../../packages/shared/src/protocol";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Client } from "@colyseus/sdk";
import { setTimeout as delay } from "node:timers/promises";
import type { Snapshot } from "../../packages/shared/src/protocol";
import { MatchEngine } from "../../packages/shared/src/match";
import { checkAvatarRegression } from "../helpers/avatar-regression";
import { launchBrowser, startGame } from "../helpers/runtime";

let game:Awaited<ReturnType<typeof startGame>>;
beforeAll(async()=>{ game=await startGame(); },30000);
afterAll(()=>game?.stop());

function finishedBase() {
  const match=new MatchEngine(534,false,1);
  for(let i=0;i<12;i++) expect(match.contribute(0)).toBe(true);
  expect(match.state.houses[0].door).toBe(true);
  return match;
}
it("prevents victory before ten minutes despite an immediately finished house",()=>{
  const match=finishedBase();
  for(let second=0;second<600;second++) {
    match.ring(0);
    expect(match.state.winner).toBeNull();
    match.advance(1);
  }
});
it("checks electricity at the end of the inauguration",()=>{
  const match=finishedBase();
  match.advance(540);
  expect(match.ring(0)).toBe(true);
  match.advance(89);
  const h=match.state.houses[0];
  expect(h.guests).toBeGreaterThan(0);
  h.power=false;
  match.advance(1);
  expect(match.state.winner).toBeNull();
  expect(match.state.party).toBeNull();
});
it("renders readable names on both sides and actor-relative gaze",async()=>{
  const browser=await launchBrowser();
  try { console.log(await checkAvatarRegression(await browser.newPage(),game.origin)); }
  finally { await browser.close(); }
},45000);
it("server ignores positional fields while continuing to honor valid input",async()=>{
  const room=await new Client(game.ws).create("barrio",{name:"Prueba",protocol:PROTOCOL_VERSION});
  let snapshot:Snapshot|undefined;
  room.onMessage<Snapshot>("snapshot", data=>{snapshot=data;});
  try {
    await expect.poll(()=>snapshot?.actors.length).toBe(1);
    const original=snapshot!.actors[0], tick=snapshot!.tick;
    const valid={sequence:4,strafe:0,forward:0,jump:false,sprint:false,action:"none",yaw:0,face:original.face};
    room.send("input",{...valid,sequence:5,position:{x:15,y:0,z:-20}});
    await expect.poll(()=>snapshot!.tick).toBeGreaterThan(tick+6);
    expect(snapshot!.actors[0].acknowledged).toBe(original.acknowledged);
    expect(snapshot!.actors[0].position.x).toBeCloseTo(original.position.x,2);
    expect(snapshot!.actors[0].position.z).toBeCloseTo(original.position.z,2);
    room.send("input",valid);
    await expect.poll(()=>snapshot!.actors[0].acknowledged).toBe(4);
  } finally { await room.leave(); await delay(20); }
});
