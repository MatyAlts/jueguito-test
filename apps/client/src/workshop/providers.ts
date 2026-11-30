import type {BarrioMap,GalleryEntry,WorkshopProvider} from "../../../../packages/shared/src/workshop";
import {mapLimits} from "../../../../packages/shared/src/workshop";
import {validateMap} from "../../../../packages/shared/src/map-validation";

export class LocalWorkshopProvider implements WorkshopProvider {
  private readonly maps=new Map<string,BarrioMap>();
  async publish(map:BarrioMap):Promise<GalleryEntry>{
    const valid=validateMap(map),code=crypto.randomUUID();
    this.maps.set(code,valid);return {code,name:valid.name,preview:"",rating:0,votes:0};
  }
  async list(query:string){
    return [...this.maps].filter(([,m])=>m.name.toLowerCase().includes(query.toLowerCase()))
      .map(([code,m])=>({code,name:m.name,preview:"",rating:0,votes:0}));
  }
  async load(code:string){
    const map=this.maps.get(code);if(!map)throw Error("Ese archivo no está abierto.");
    return structuredClone(map);
  }
  async importFile(file:File){
    if(file.size>mapLimits.bytes)throw Error("El archivo supera el límite del barrio.");
    return validateMap(await file.text());
  }
  exportFile(map:BarrioMap){
    const data=validateMap(map),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download=data.name.replace(/[^\p{L}\p{N}_-]/gu,"-")+".barrio.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
}
export class GalleryWorkshopProvider implements WorkshopProvider {
  constructor(private readonly baseHttpUrl:string){}
  private async request<T>(path:string,body?:unknown):Promise<T>{
    const res=await fetch(this.baseHttpUrl.replace(/\/$/,"")+"/gallery"+path,body===undefined?{}:{
      method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
    const result=await res.json();
    if(!res.ok)throw Error(typeof result?.error==="string"?result.error:"La galería no respondió.");
    return result;
  }
  list(q=""){return this.request<GalleryEntry[]>("?q="+encodeURIComponent(q));}
  async load(code:string){return validateMap(await this.request("/"+encodeURIComponent(code)));}
  publish(map:BarrioMap){return this.request<GalleryEntry>("",validateMap(map));}
  rate(code:string,rating:number){return this.request<GalleryEntry>("/"+encodeURIComponent(code)+"/rate",{rating});}
  report(code:string,reason:string){return this.request<GalleryEntry>("/"+encodeURIComponent(code)+"/report",{reason});}
}
