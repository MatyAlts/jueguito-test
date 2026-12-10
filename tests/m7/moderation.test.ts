import {expect,it} from "vitest";
import { PROTOCOL_VERSION } from "../../packages/shared/src/protocol";
import {Client} from "@colyseus/sdk";
import type {Snapshot} from "../../packages/shared/src/protocol";
import {startGame} from "../helpers/runtime";

it("removes the voted neighbor while the other clients retain the room",async()=>{
  const game=await startGame();
  try{
    const a=await new Client(game.ws).create("barrio",{protocol:PROTOCOL_VERSION,name:"Rosa"});
    const b=await new Client(game.ws).joinById(a.roomId,{protocol:PROTOCOL_VERSION,name:"Delia"});
    const c=await new Client(game.ws).joinById(a.roomId,{protocol:PROTOCOL_VERSION,name:"Forro"});
    let state:Snapshot|undefined;
    for(const r of [a,b,c]){r.onMessage("vote-status",()=>{});r.onMessage<Snapshot>("snapshot",s=>{if(r===a)state=s;});}
    await expect.poll(()=>state?.actors.find(p=>p.id===c.sessionId)?.name).toBe("Vecino");
    let code=0;c.onLeave(n=>{code=n;});
    a.send("vote-remove",{target:c.sessionId});
    b.send("vote-remove",{target:c.sessionId});
    await expect.poll(()=>code).toBe(4004);
    await expect.poll(()=>state?.actors.filter(p=>!p.bot).length).toBe(2);
    await a.leave();await b.leave();
  }finally{game.stop();}
},20000);
