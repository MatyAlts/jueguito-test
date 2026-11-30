import {randomBytes} from "node:crypto";
import {link,mkdir,readFile,readdir,rename,unlink,writeFile} from "node:fs/promises";
import path from "node:path";
import {createEndpoint} from "@colyseus/core";
import type {BarrioMap,GalleryEntry} from "../../../packages/shared/src/workshop.js";
import {validateMap} from "../../../packages/shared/src/map-validation.js";

interface Stored {map:BarrioMap;ratings:number[];reports:string[]}
const directory=()=>path.resolve(process.env.VECINOS_GALLERY_DIR??"data/gallery");
function filename(code:string) {
  if(!/^[A-F0-9]{8}$/.test(code))throw Error("Código de mapa inválido.");
  return path.join(directory(),code+".json");
}
async function get(code:string):Promise<Stored>{
  return JSON.parse(await readFile(filename(code),"utf8"));
}
export async function getPublishedMap(code:string){return validateMap((await get(code)).map);}
function entry(code:string,data:Stored):GalleryEntry{
  const colors={plot:"#b95e42",shop:"#28685d",depot:"#dcb266",spawn:"#ffffff",secret:"#c77f9a",resident:"#41425e",wall:"#85675a",lamp:"#efcb62",bench:"#82694e",tree:"#56784f",kiosk:"#57a49b"};
  const shapes=data.map.pieces.map(p=>'<circle cx="'+(p.x+45)+'" cy="'+(p.z+45)+'" r="'+(p.kind==="plot"?4:2)*p.scale+'" fill="'+colors[p.kind]+'"/>').join("");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><rect width="90" height="90" fill="#d6d6a8"/>'+shapes+'</svg>';
  return {code,name:data.map.name,preview:"data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64"),votes:data.ratings.length,
    rating:data.ratings.length?data.ratings.reduce((a,b)=>a+b,0)/data.ratings.length:0};
}
async function publish(raw:unknown) {
  const map=validateMap(raw);await mkdir(directory(),{recursive:true});
  const data:Stored={map,ratings:[],reports:[]};
  const temporary=path.join(directory(),randomBytes(12).toString("hex")+".tmp");
  await writeFile(temporary,JSON.stringify(data),{flag:"wx"});
  try{
    for(;;){
      const code=randomBytes(4).toString("hex").toUpperCase();
      try{await link(temporary,filename(code));return entry(code,data);}
      catch(error){if((error as NodeJS.ErrnoException).code!=="EEXIST")throw error;}
    }
  }finally{await unlink(temporary);}
}
const locks=new Map<string,Promise<unknown>>();
async function edit(code:string,fn:(value:Stored)=>void){
  const job=(locks.get(code)??Promise.resolve()).catch(()=>{}).then(async()=>{
    const data=await get(code);fn(data);
    const target=filename(code),temporary=target+"."+randomBytes(5).toString("hex")+".tmp";
    await writeFile(temporary,JSON.stringify(data));await rename(temporary,target);
    return entry(code,data);
  });
  locks.set(code,job);
  try{return await job;}finally{if(locks.get(code)===job)locks.delete(code);}
}
async function respond(fn:()=>Promise<unknown>){
  try{return Response.json(await fn());}catch(error){
    const missing=(error as NodeJS.ErrnoException).code==="ENOENT";
    const message=missing?"Ese barrio no está en la galería.":error instanceof Error?error.message:"No se pudo abrir el barrio.";
    return Response.json({error:message},{status:missing?404:400});
  }
}
export const galleryRoutes={
  browse:createEndpoint("/gallery",{method:"GET"},ctx=>respond(async()=>{
    const q=(new URL(ctx.request?.url??'http://localhost/gallery').searchParams.get("q")??"").trim().toLowerCase();
    await mkdir(directory(),{recursive:true});
    const names=await readdir(directory());
    const entries=await Promise.all(names.filter(n=>/^[A-F0-9]{8}\.json$/.test(n)).map(async n=>entry(n.slice(0,8),await get(n.slice(0,8)))));
    return entries.filter(e=>e.name.toLowerCase().includes(q)||e.code.toLowerCase().includes(q)).slice(-100).reverse();
  })),
  publish:createEndpoint("/gallery",{method:"POST"},ctx=>respond(()=>publish(ctx.body))),
  download:createEndpoint("/gallery/:code",{method:"GET"},ctx=>respond(()=>getPublishedMap(ctx.params.code))),
  rate:createEndpoint("/gallery/:code/rate",{method:"POST"},ctx=>respond(()=>edit(ctx.params.code,data=>{
    const n=ctx.body?.rating;
    if(!Number.isInteger(n)||n<1||n>5)throw Error("Elegí entre una y cinco estrellas.");
    data.ratings.push(n);
  }))),
  report:createEndpoint("/gallery/:code/report",{method:"POST"},ctx=>respond(()=>edit(ctx.params.code,data=>{
    const reason=ctx.body?.reason;
    if(typeof reason!=="string" || !reason.trim() || reason.length>300)throw Error("Explicá el motivo en hasta 300 caracteres.");
    data.reports.push(reason.trim());
  }))),
};
