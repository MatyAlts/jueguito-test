import type {Room} from "@colyseus/sdk";
import type {Snapshot} from "../../../packages/shared/src/protocol";

export function createRoomPanel(room:Room,debug:boolean){
  const panel=document.createElement("details"),heading=document.createElement("summary"),list=document.createElement("div");
  panel.className="room-panel";heading.textContent="Vecinos de la sala";panel.append(heading,list);document.querySelector("#pause-extras")!.append(panel);
  let membership="",host=false,delay=0,lastInbound=0,lastOutbound=0,active=true,age=performance.now(),bytes=0,rtt=0,rate=0;
  const timers=new Set<number>();
  const stats=document.createElement("output");
  const info=document.createElement("p");info.setAttribute("role","status");panel.append(info);
  room.onMessage<string>("vote-status",message=>{info.textContent=message;});
  room.onMessage<number>("pong",stamp=>{rtt=Math.round(performance.now()-stamp);});
  const interval=debug?window.setInterval(()=>{if(active)room.send("ping",{stamp:performance.now()});},1500):0;
  const controls=document.createElement("div");
  if(debug){
    const latency=document.createElement("button");latency.textContent="Simular 150 ms con variación";
    latency.onclick=()=>{delay=delay?0:75;latency.textContent=delay?"Quitar latencia simulada":"Simular 150 ms con variación";};
    const next=document.createElement("button");next.textContent="Adelantar fase";next.onclick=()=>room.send("debug-phase",{});
    controls.append(next);panel.append(stats,latency,controls);
  }
  function schedule(fn:()=>void,inbound:boolean){
    if(!active)return;
    if(!delay){fn();return;}
    const now=performance.now(),due=Math.max(now+delay+(Math.random()-.5)*50,inbound?lastInbound:lastOutbound);
    if(inbound)lastInbound=due;else lastOutbound=due;
    const id=window.setTimeout(()=>{timers.delete(id);if(active)fn();},due-now);timers.add(id);
  }
  function suspend(){active=false;timers.forEach(id=>clearTimeout(id));timers.clear();lastInbound=lastOutbound=0;}
  return {schedule,suspend,resume(){active=true;},dispose(){suspend();clearInterval(interval);panel.remove();},
    update(s:Snapshot){
      host=s.hostId===room.sessionId;controls.hidden=!host;
      const humans=s.actors.filter(a=>!a.bot),key=humans.map(a=>a.id+a.name).join()+s.hostId;
      if(key!==membership){membership=key;list.replaceChildren();for(const a of humans){
        const row=document.createElement("div");row.textContent=a.name+(a.id===s.hostId?" · anfitrión":"");
        if(a.id!==room.sessionId){const b=document.createElement("button");b.textContent="Votar expulsión";b.onclick=()=>room.send("vote-remove",{target:a.id});row.append(" ",b);}
        list.append(row);
      }}
      if(debug){bytes+=new TextEncoder().encode(JSON.stringify(s)).length;const now=performance.now();
        if(now-age>=1000){rate=Math.round(bytes/(now-age));bytes=0;age=now;}
        stats.textContent="Tick "+s.tick+" · ida y vuelta "+rtt+" ms · estado antes de compresión "+rate+" KB/s";
      }
    }};
}
