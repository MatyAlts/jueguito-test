import {builtinMaps} from "../../../../packages/shared/src/maps";
import {validateMap} from "../../../../packages/shared/src/map-validation";
import {mapLimits,type BarrioMap,type MapPiece,type MapTrigger,type PieceKind} from "../../../../packages/shared/src/workshop";
import {LocalWorkshopProvider,GalleryWorkshopProvider} from "./providers";
import {editorMarkup,labels} from "./markup";
import {createPlan} from "./plan";
import {mapHalf} from "../../../../packages/shared/src/content/bounds";
import "./style.css";

const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E;
const field=(id:string)=>el<HTMLInputElement|HTMLSelectElement>(id);
const select=(id:string)=>el<HTMLSelectElement>(id);
const option=(name:string,value:string)=>new Option(name,value);
const teamed=(kind:PieceKind)=>["plot","depot","spawn"].includes(kind);
export function createEditor(endpoint:string,play:(map:BarrioMap,code:string)=>void){
  const root=el("municipio-editor");root.innerHTML=editorMarkup();
  const local=new LocalWorkshopProvider(),gallery=new GalleryWorkshopProvider(endpoint);
  const canvas=el<HTMLCanvasElement>("map-canvas"),plan=createPlan(canvas),dialog=el<HTMLDialogElement>("map-gallery");
  let draft=structuredClone(builtinMaps[0]),selected=draft.pieces[0].id,code="",editing=-1;
  let revision=0,publishing=0;
  let past:BarrioMap[]=[],future:BarrioMap[]=[];
  const piece=()=>draft.pieces.find(p=>p.id===selected);
  function status(text:string){el("map-status").textContent=text;}
  function report(error:unknown){if(error instanceof SyntaxError)return "El archivo está incompleto o el JSON tiene un error. Revisá las llaves y las comas.";if(error instanceof TypeError)return "No pudimos contactar la galería. Revisá la conexión.";return error instanceof Error?error.message:"No se pudo completar la operación.";}
  function act(id:string,fn:()=>void|Promise<void>){el(id).onclick=()=>{Promise.resolve().then(fn).catch(e=>status(report(e)));};}
  function checkpoint(){past.push(structuredClone(draft));if(past.length>60)past.shift();future=[];setCode("");}
  function setCode(value:string){revision++;code=value;el("map-code").textContent=value?"Código "+value:"";el("map-code").dataset.code=value;
    const link=el<HTMLAnchorElement>("map-link");link.hidden=!value;
    const url=new URL(location.href);url.search="";url.searchParams.set("mapa",value);link.href=url.href;
  }
  function change(fn:()=>void){checkpoint();fn();render();status("");}
  function load(map:BarrioMap,id=""){draft=structuredClone(map);selected=draft.pieces[0].id;past=[];future=[];editing=-1;setCode(id);render();status("Plano abierto.");}
  function setRule(index:number){editing=index;const t=draft.triggers[index];if(t){
    for(const key of ["piece","when","condition","action","text"] as const)field("trigger-"+key).value=t[key];
  }el("trigger-add").textContent=t?"Guardar regla":"Agregar regla";el("trigger-cancel").hidden=!t;}
  function render(){
    field("map-name").value=draft.name;
    const options=draft.pieces.map(p=>option(labels[p.kind]+" · "+p.id,p.id));
    select("piece-select").replaceChildren(...options);field("piece-select").value=selected;
    const target=field("trigger-piece").value;select("trigger-piece").replaceChildren(...options.map(o=>o.cloneNode(true)));field("trigger-piece").value=draft.pieces.some(p=>p.id===target)?target:selected;
    const p=piece();for(const key of ["x","z","rotation","scale","team"] as const){field("piece-"+key).value=String(p?.[key]??0);field("piece-"+key).disabled=!p;}
    el("team-line").hidden=!p||!teamed(p.kind);
    const list=el("trigger-list");list.replaceChildren();
    draft.triggers.forEach((t,i)=>{const row=document.createElement("div"),edit=document.createElement("button"),remove=document.createElement("button");
      edit.type="button";edit.textContent=t.piece+" · "+t.text;edit.title="Editar regla";edit.onclick=()=>setRule(i);
      remove.type="button";remove.textContent="×";remove.ariaLabel="Quitar regla "+(i+1);remove.onclick=()=>change(()=>{draft.triggers.splice(i,1);setRule(-1);});
      row.append(edit,remove);list.append(row);});
    el<HTMLButtonElement>("map-undo").disabled=!past.length;el<HTMLButtonElement>("map-redo").disabled=!future.length;
    plan.draw(draft,selected);
  }
  function add(copy?:MapPiece){
    const kind=copy?.kind??field("map-kind").value as PieceKind;let n=1;
    while(draft.pieces.some(p=>p.id===kind+"-"+n))n++;
    const p:MapPiece=copy?{...copy,id:kind+"-"+n,x:Math.min(mapHalf-3,copy.x+2),z:Math.min(mapHalf-3,copy.z+2)}:{id:kind+"-"+n,kind,x:2,z:12,rotation:0,scale:1};
    if(teamed(kind))p.team??=0;
    if(draft.pieces.length>=mapLimits.pieces)throw Error("Llegaste al límite de piezas.");
    change(()=>{draft.pieces.push(p);selected=p.id;});
  }
  select("map-builtin").replaceChildren(...builtinMaps.map((m,i)=>option(m.name,String(i))));
  select("map-builtin").onchange=e=>load(builtinMaps[Number((e.target as HTMLSelectElement).value)]);
  field("map-name").onchange=()=>change(()=>{draft.name=field("map-name").value;});
  select("piece-select").onchange=()=>{selected=field("piece-select").value;field("trigger-piece").value=selected;render();};
  for(const key of ["x","z","rotation","scale","team"] as const)field("piece-"+key).onchange=()=>{const p=piece();if(p)change(()=>{p[key]=Number(field("piece-"+key).value);});};
  let drag:{x:number;z:number;startX:number;startZ:number;changed:boolean}|undefined;
  canvas.onpointerdown=e=>{const pt=plan.point(e),p=plan.hit(draft.pieces,pt);if(!p)return;selected=p.id;drag={...pt,startX:p.x,startZ:p.z,changed:false};
    canvas.setPointerCapture(e.pointerId);field("trigger-piece").value=selected;render();};
  canvas.onpointermove=e=>{const p=piece();if(!drag||!p)return;const pt=plan.point(e),x=Math.min(40,Math.max(-40,drag.startX+pt.x-drag.x)),z=Math.min(40,Math.max(-40,drag.startZ+pt.z-drag.z));
    if(x===p.x&&z===p.z)return;if(!drag.changed){checkpoint();drag.changed=true;}p.x=x;p.z=z;plan.draw(draft,selected);};
  canvas.onpointercancel=canvas.onpointerup=()=>{drag=undefined;render();};
  act("piece-add",()=>add());act("piece-copy",()=>{if(piece())add(piece());});
  act("piece-delete",()=>change(()=>{draft.pieces=draft.pieces.filter(p=>p.id!==selected);draft.triggers=draft.triggers.filter(t=>t.piece!==selected);selected=draft.pieces[0]?.id??"";setRule(-1);}));
  act("map-undo",()=>{if(past.length){future.push(draft);draft=past.pop()!;selected=piece()?.id??draft.pieces[0]?.id??"";setCode("");render();}});
  act("map-redo",()=>{if(future.length){past.push(draft);draft=future.pop()!;selected=piece()?.id??draft.pieces[0]?.id??"";setCode("");render();}});
  act("trigger-add",()=>{
    const rule=Object.fromEntries(["when","piece","condition","action","text"].map(k=>[k,field("trigger-"+k).value.trim()])) as unknown as MapTrigger;
    if(!rule.text||!rule.piece)throw Error("Elegí una pieza y escribí el mensaje del disparador.");
    change(()=>{if(editing<0)draft.triggers.push(rule);else draft.triggers[editing]=rule;setRule(-1);});
  });act("trigger-cancel",()=>setRule(-1));
  function open(){root.hidden=false;el("welcome").hidden=true;render();}
  el("municipio").onclick=open;
  act("editor-close",()=>{root.hidden=true;el("welcome").hidden=false;});
  act("map-play",()=>{const data=validateMap(draft);root.hidden=true;el("welcome").hidden=false;play(data,code);});
  act("map-export",()=>{local.exportFile(draft);status("Plano exportado.");});
  act("map-import",()=>el("map-file").click());el<HTMLInputElement>("map-file").onchange=async e=>{
    const picker=e.target as HTMLInputElement,file=picker.files?.[0];if(!file)return;
    try{load(await local.importFile(file));}catch(error){status(report(error));}picker.value="";
  };
  act("map-publish",async()=>{const snapshot=revision,request=++publishing;const entry=await gallery.publish(validateMap(draft));if(snapshot!==revision || request!==publishing){status("Se publicó la versión anterior. Tu borrador conserva los cambios.");return;}setCode(entry.code);status("Barrio publicado. Compartí el link para jugar.");});
  async function search(){
    const host=el("gallery-entries");host.replaceChildren();const entries=await gallery.list(field("gallery-query").value);
    el("gallery-status").textContent=entries.length?"":"Todavía no hay barrios con ese nombre.";
    for(const entry of entries){const card=document.createElement("article"),heading=document.createElement("h3"),meta=document.createElement("p"),preview=new Image();
      heading.textContent=entry.name;meta.textContent=entry.code+" · "+entry.rating.toFixed(1)+" ★ · "+entry.votes+(entry.votes===1?" voto":" votos");preview.alt="Plano de "+entry.name;
      if(entry.preview.startsWith("data:image/"))preview.src=entry.preview;else if(entry.preview.startsWith("/"))preview.src=new URL(entry.preview,endpoint).href;
      const open=document.createElement("button");open.dataset.load=entry.code;open.textContent="Abrir plano";open.onclick=async()=>{try{load(await gallery.load(entry.code),entry.code);dialog.close();}catch(e){el("gallery-status").textContent=report(e);}};
      const ratings=document.createElement("select");ratings.ariaLabel="Puntaje para "+entry.name;for(let n=1;n<=5;n++)ratings.add(option(n+" ★",String(n)));ratings.value="5";
      const vote=document.createElement("button");vote.textContent="Valorar";vote.onclick=async()=>{try{await gallery.rate(entry.code,Number(ratings.value));await search();}catch(e){el("gallery-status").textContent=report(e);}};
      const reason=document.createElement("input");reason.placeholder="Motivo del reporte";reason.ariaLabel="Motivo del reporte";reason.maxLength=120;
      const flag=document.createElement("button");flag.textContent="Reportar";flag.onclick=async()=>{try{if(!reason.value.trim())throw Error("Contá el motivo del reporte.");await gallery.report(entry.code,reason.value.trim());el("gallery-status").textContent="Reporte enviado.";}catch(e){el("gallery-status").textContent=report(e);}};
      card.append(preview,heading,meta,open,ratings,vote,reason,flag);host.append(card);
    }
  }
  act("gallery-show",async()=>{dialog.showModal();try{await search();}catch(e){el("gallery-status").textContent=report(e);}});
  act("gallery-search",async()=>{try{await search();}catch(e){el("gallery-status").textContent=report(e);}});act("gallery-close",()=>dialog.close());
  render();
  return {resume(map:BarrioMap,id:string){load(validateMap(map),id);open();},openCode:async(id:string)=>{const map=await gallery.load(id);load(map,id);return map;}};
}
