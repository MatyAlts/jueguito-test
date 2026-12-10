import {defaultLayout} from "./mapped-layer";
﻿import { BASE_COMPLETE, building, nextBaseStage } from "../../../packages/shared/src/content/building";
import type { Assessment, MatchHouse } from "../../../packages/shared/src/match";
import type { ActorState, PropState, Snapshot } from "../../../packages/shared/src/protocol";
import { houseNames } from "./plots";
import { cleanMatchOptions, defaultMatchOptions, describeMatchOptions, type MatchOptions } from "../../../packages/shared/src/content/match-options";

const botHints = { calm:"Tranquilos: no corren, sabotean poco y se distraen más.", normal:"Normales: compran, sabotean y arreglan como hasta ahora.",
  spicy:"Picantes: corren seguido, le apuntan al que va primero y se defienden." } as const;
const optionNames = { minutes:"opt-minutes", bots:"opt-bots", difficulty:"opt-difficulty", sky:"opt-sky", dusk:"opt-dusk" } as const;

const labels: Record<keyof Assessment,string> = {
  construction:"Obra", rooms:"Ambientes", furniture:"Muebles", style:"Combinación", expansions:"Ampliaciones",
  secrets:"Secretos", damage:"Daños", fines:"Multas", inauguration:"Inauguración", decor:"Adornos",
};
const remarks: Record<keyof Assessment,[string,string]> = {
  construction:["Hay paredes. Ya puedo apoyar el sello.","Acá la única pared es la medianera ajena."],
  rooms:["Se puede dormir sin compartir pieza con el inodoro.","Un solo ambiente, y es el de afuera."],
  furniture:["Hay dónde sentar al inspector. Suma.","Ni una silla para esperar el trámite."],
  style:["Los muebles combinan. ¿Quién los asesoró?","La decoración fue por sorteo."],
  expansions:["Se agrandaron. Por suerte trajimos otra planilla.","Esta escritura entra en media carilla."],
  secrets:["Ese hallazgo merece un expediente aparte.","En el cuaderno sólo quedó la tapa."],
  damage:["La reparación quedó a cuenta del próximo dueño.","La casa zafó del fondo de reparaciones."],
  fines:["La infracción sale de este total.","El talonario de multas quedó cerrado."],
  inauguration:["Hubo inauguración con servicios e invitado. Sello doble.","Sin fiesta homologada, sin bono."],
  decor:["Ese flamenco le da categoría a la cuadra.","Ni un enanito en el jardín. Austero."],
};
const phases = { lobby:"La rotonda",morning:"Mañana",afternoon:"Tarde",night:"Noche",appraisal:"Tasación" };
function clock(seconds:number) {
  const s=Math.max(0,Math.ceil(seconds));
  return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
}
function ui<E extends HTMLElement>(id:string) {return document.getElementById(id) as E;}

export function createMatchView(send:(kind:string,data:object)=>void,layout=defaultLayout) {
  const team=ui<HTMLSelectElement>("team");
  houseNames.forEach((name,i)=>{
    const option=document.createElement("option");option.value=String(i);option.textContent=name;team.append(option);
  });
  team.onchange=()=>send("team",{team:Number(team.value)});
  // Opciones de la partida (ODD-10): el anfitrión elige y todos ven el resumen.
  let chosen:MatchOptions={...defaultMatchOptions}, edited=false;
  const radios=(key:keyof MatchOptions)=>[...document.querySelectorAll<HTMLInputElement>("input[name="+optionNames[key]+"]")];
  function paint(options:MatchOptions) {
    for(const key of Object.keys(optionNames) as (keyof MatchOptions)[])
      for(const radio of radios(key)) radio.checked=radio.value===String(options[key]);
    ui("bot-hint").textContent=options.bots===0?"Sin bots: juegan solo los vecinos de la sala.":botHints[options.difficulty];
    const dusk=radios("dusk"), cycle=options.sky==="cycle";
    dusk.forEach(r=>r.disabled=!cycle);dusk[0].closest(".seg")!.setAttribute("aria-disabled",String(!cycle));
    radios("difficulty").forEach(r=>r.disabled=options.bots===0);
    radios("difficulty")[0].closest(".seg")!.setAttribute("aria-disabled",String(options.bots===0));
  }
  function read():MatchOptions {
    const raw:Record<string,unknown>={};
    for(const key of Object.keys(optionNames) as (keyof MatchOptions)[]){
      const value=radios(key).find(r=>r.checked)?.value;
      raw[key]=key==="minutes"||key==="bots"?Number(value):value;
    }
    return cleanMatchOptions(raw,chosen);
  }
  for(const key of Object.keys(optionNames) as (keyof MatchOptions)[])
    for(const radio of radios(key)) radio.onchange=()=>{chosen=read();edited=true;paint(chosen);send("options",chosen);};
  paint(chosen);
  ui("start").onclick=()=>send("start",{options:chosen});
  ui("rematch").onclick=()=>{
    send("rematch",{});ui("rematch-status").textContent="¡Revancha pedida!";
  };
  let previous="lobby", resultRound=-1;
  function update(snapshot:Snapshot,local:ActorState,onResult:()=>void,onNewRound:()=>void) {
    const match=snapshot.match, phase=match?.phase??snapshot.phase;
    const lobby=phase==="lobby", appraisal=phase==="appraisal";
    document.body.dataset.phase=phase;
    document.body.dataset.round=String(match?.round??0);
    ui("lobby").hidden=!lobby || Boolean(document.pointerLockElement);
    const humans=snapshot.actors.filter(a=>!a.bot);
    for (let i=0;i<team.options.length;i++) {
      const names=humans.filter(a=>a.team===i).map(a=>a.name);
      const label=houseNames[i]+(names.length?" · "+names.join(" y "):"");
      const option=team.options[i];
      if(option.textContent!==label) option.textContent=label;
      option.disabled=i!==local.team && names.length>=2;
    }
    team.value=String(local.team);
    const host=local.id===(snapshot.hostId??humans[0]?.id);
    ui("host-start").hidden=!host;ui("waiting").hidden=host;
    if(lobby && snapshot.lobby){
      // El anfitrión arranca con lo que guarda la sala; los demás ven el resumen.
      if(host && !edited && JSON.stringify(snapshot.lobby)!==JSON.stringify(chosen)){chosen=snapshot.lobby;paint(chosen);}
      const summary=ui("lobby-summary");summary.hidden=host;
      if(!host){
        const text=describeMatchOptions(snapshot.lobby);
        const html="<span>Duración: <b>"+text.minutes+"</b></span><span>Bots: <b>"+text.bots+"</b></span><span>Cielo: <b>"+text.sky+"</b></span>";
        if(summary.innerHTML!==html)summary.innerHTML=html;
      }
    }
    ui("match-hud").hidden=lobby || appraisal;ui("appraisal").hidden=!appraisal;
    if(previous==="appraisal" && !appraisal) {ui("rematch-status").textContent="";onNewRound();}
    if(appraisal && previous!=="appraisal") onResult();
    previous=phase;
    if(!match) return;
    const house=match.houses.find(h=>h.team===local.team);
    if(!house) return;
    const stage=nextBaseStage(house.built);
    ui("clock").textContent=phases[phase]+" · "+clock(match.duration-match.elapsed);
    ui("house").textContent=houseNames[local.team]+" · $"+house.money+" · Obra "+Math.min(house.built,BASE_COMPLETE)+"/"+BASE_COMPLETE;
    ui("objective").textContent=stage?stage.name+" · Buscá "+stage.material+" en tu corralón":"Casa lista · Sumá ambientes o tocá la campana";
    ui("party").textContent=match.party?"¡Inaugura "+houseNames[match.party.team]+"! "+clock(match.party.ends-match.elapsed):"";
    if(appraisal && resultRound!==match.round) {
      resultRound=match.round;
      ui("headline").textContent=match.headline;
      const scores=ui("scores");scores.replaceChildren();
      const sorted=[...match.houses].sort((a,b)=>Number(b.team===match.winner)-Number(a.team===match.winner)||b.score-a.score);
      for(const h of sorted) {
        const row=document.createElement("li"), name=document.createElement("strong"), details=document.createElement("small");
        name.textContent=(h.team===match.winner?"Ganó ":"")+houseNames[h.team]+" · "+h.score+" puntos";
        const values=(h as MatchHouse).appraisal;
        details.textContent=Object.entries(labels).map(([key,label])=>label+" "+values[key as keyof Assessment]).join(" · ");
        const breakdown=document.createElement("details"), summary=document.createElement("summary");
        summary.textContent="Leer el acta del inspector";
        const lines=document.createElement("dl");
        for(const key of Object.keys(labels) as Array<keyof Assessment>){
          const title=document.createElement("dt"),reason=document.createElement("dd");
          title.textContent=labels[key]+" · "+values[key];
          reason.textContent=remarks[key][values[key]!==0?0:1];
          lines.append(title,reason);
        }
        breakdown.append(summary,lines);row.append(name,details,breakdown);scores.append(row);
      }
    }
  }
  function objective(snapshot:Snapshot, local:ActorState, carried?:PropState) {
    const match=snapshot.match;
    if (!match || match.phase==="lobby" || match.phase==="appraisal") return "";
    const house=match.houses.find(h=>h.team===local.team);
    if (!house) return "";
    const point=layout().site(local.team);
    const distance=Math.hypot(local.position.x-point.x,local.position.z-point.z);
    if(carried?.item) return carried.partner?"Carga compartida · Avancen juntos":"Clic para soltar · Con tu pareja pesa menos";
    if (carried?.kind==="brick") return distance<=2.5?"Clic para encajar el material":"Llevá el material al cartel "+houseNames[local.team]+" · "+Math.ceil(distance)+" m";
    if(!carried && distance<=2.5 && house.built>=BASE_COMPLETE) {
      const unlock=match.clock?.bell??building.earliestBell*match.duration/building.standardSeconds;
      return match.elapsed>=unlock?"Clic para tocar la campana":"Campana disponible en "+clock(unlock-match.elapsed);
    }
    return "";
  }
  return {update,objective};
}



