const bindings={
  KeyW:"Avanzar",KeyS:"Retroceder",KeyA:"Izquierda",KeyD:"Derecha",Space:"Saltar",
  KeyQ:"Gestos",KeyE:"Mirada",KeyV:"Voz",KeyF:"Taser",KeyB:"Emotes",ShiftLeft:"Correr (Ctrl en pantalla completa)",Escape:"Pausa",
};
export type Canonical=keyof typeof bindings;
export interface Preferences{
  sensitivity:number;invert:boolean;fov:number;quality:"auto"|"low"|"medium"|"high";
  master:number;music:number;effects:number;voice:number;text:number;calm:boolean;captions:boolean;colors:boolean;
  keys:Record<Canonical,string>;
}
const defaults:Preferences={sensitivity:1,invert:false,fov:54,quality:"auto",master:1,music:.35,effects:.70,voice:1,text:1,calm:false,captions:true,colors:false,
  keys:Object.fromEntries(Object.keys(bindings).map(k=>[k,k])) as Record<Canonical,string>};
const path="vecinos.opciones.v1";
const ranges={sensitivity:[.35,2.5,.05],fov:[45,95,1],master:[0,1,.05],music:[0,1,.05],effects:[0,1,.05],voice:[0,1,.05],text:[.85,1.35,.05]} as const;
const titles={sensitivity:"Sensibilidad del mouse",fov:"Campo de visión",master:"Volumen general",music:"Música",effects:"Efectos y ambiente",voice:"Voces de vecinos",text:"Tamaño de texto",invert:"Invertir mirada vertical",quality:"Calidad gráfica",calm:"Reducir sacudidas, destellos y animaciones",captions:"Subtítulos con dirección",colors:"Colores distinguibles"};
function initial():Preferences{
  const value=structuredClone(defaults);value.calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  try{const data=JSON.parse(localStorage.getItem(path)??"null");if(!data)return value;
    for(const key of Object.keys(ranges) as Array<keyof typeof ranges>){const n=data[key];if(typeof n==="number"&&Number.isFinite(n))value[key]=Math.min(ranges[key][1],Math.max(ranges[key][0],n));}
    for(const key of ["invert","captions","calm","colors"] as const)if(typeof data[key]==="boolean")value[key]=data[key];
    if(["auto","low","medium","high"].includes(data.quality))value.quality=data.quality;
    // Una acción nueva (como el taser) toma su tecla de fábrica sin borrar las que el jugador ya cambió.
    const saved=Object.keys(bindings).map(k=>(data.keys?.[k]??k) as unknown);
    // Se leen solo las teclas vigentes; «Correr» volvió en ODD-09 con Shift.
    if(saved.every(code=>typeof code==="string"&&code.length<24)&&new Set(saved).size===saved.length)value.keys=Object.fromEntries(Object.keys(bindings).map((k,i)=>[k,saved[i]])) as Preferences["keys"];
  }catch{/* A browser without storage still applies the options during play. */}return value;
}
const panels={sound:["master","music","effects","voice","captions"],mouse:["sensitivity","invert"],screen:["fov","text","quality","calm","colors"],keys:[]} as const;
const hints:Partial<Record<keyof typeof titles,string>>={master:"Sube o baja todo junto.",sensitivity:"De 0,35× (lento) a 2,50× (rápido). Se aplica al instante."};
export function keyText(code:string){return ({Space:"Espacio",ShiftLeft:"Shift",ShiftRight:"Shift der.",Escape:"Esc",ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→"} as Record<string,string>)[code]??code.replace(/^Key|^Digit/,"");}
export function createSettings(){
  const value=initial(),dialog=document.getElementById("options-dialog") as HTMLDialogElement;
  const root=document.documentElement, listeners=new Set<()=>void>();
  let waiting:Canonical|undefined;
  const tabs=Object.keys(panels) as Array<keyof typeof panels>;
  function open(tab:keyof typeof panels){
    for(const id of tabs){
      document.getElementById("tab-"+id)!.setAttribute("aria-selected",String(id===tab));
      document.getElementById("panel-"+id)!.hidden=id!==tab;
    }
  }
  for(const id of tabs)document.getElementById("tab-"+id)!.onclick=()=>open(id);
  const keyButtons=new Map<Canonical,HTMLButtonElement>();
  const fields=new Map<string,HTMLInputElement|HTMLSelectElement>();
  function refresh(){
    for(const [key,field] of fields){
      const v=value[key as keyof Omit<Preferences,"keys">];
      if(field instanceof HTMLInputElement && field.type==="checkbox")field.checked=Boolean(v);else field.value=String(v);
      const readout=document.getElementById("pref-value-"+key);if(readout)readout.textContent=key==="fov"?v+"°":key==="sensitivity"?Number(v).toFixed(2)+"×":Math.round(Number(v)*100)+" %";
    }
    for(const [action,btn] of keyButtons)btn.textContent=action===waiting?"Pulsá una tecla…":keyText(value.keys[action]);
    root.style.setProperty("--hud-scale",String(value.text));root.classList.toggle("distinct-colors",value.colors);root.classList.toggle("calm-motion",value.calm);
    for(const listener of listeners)listener();
  }
  function changed(){try{localStorage.setItem(path,JSON.stringify(value));}catch{/* Keep live settings. */}refresh();}
  for(const tab of tabs)for(const key of panels[tab]){
    const host=document.getElementById("panel-"+tab)!;
    const row=document.createElement("label"),caption=document.createElement("span");caption.textContent=titles[key];row.append(caption);
    const f=key==="quality"?document.createElement("select"):document.createElement("input");f.id="pref-"+key;row.htmlFor=f.id;
    // Automática baja la resolución sola si la PC no llega; Baja además saca el suavizado (al recargar) y las luces extra de la noche.
    if(f instanceof HTMLSelectElement){f.add(new Option("Automática","auto"));f.add(new Option("Baja (más liviana; el suavizado cambia al recargar)","low"));f.add(new Option("Media","medium"));f.add(new Option("Alta con sombras","high"));
      f.onchange=()=>{value.quality=f.value as Preferences["quality"];changed();};
    }else if(key in ranges){
      const r=key as keyof typeof ranges;f.type="range";[f.min,f.max,f.step]=ranges[r].map(String);
      const out=document.createElement("output");out.id="pref-value-"+key;caption.append(" ",out);f.oninput=()=>{value[r]=Number(f.value);changed();};
    }else{
      const bool=key as "invert"|"captions"|"calm"|"colors";f.type="checkbox";f.onchange=()=>{value[bool]=f.checked;changed();};
    }
    fields.set(key,f);row.append(f);
    const hint=hints[key];if(hint){const note=document.createElement("small");note.textContent=hint;row.append(note);}
    host.append(row);
  }
  for(const key of Object.keys(bindings) as Canonical[]){
    const row=document.createElement("label"),btn=document.createElement("button");btn.type="button";btn.id="bind-"+key;btn.ariaLabel="Cambiar tecla para "+bindings[key];row.append(bindings[key],btn);
    document.getElementById("options-keys")!.append(row);keyButtons.set(key,btn);btn.onclick=()=>{waiting=key;refresh();};
  }
  dialog.addEventListener("keydown",e=>{
    if(!waiting || e.repeat || ["Tab","MetaLeft","MetaRight"].includes(e.code))return;
    e.preventDefault();e.stopImmediatePropagation();const other=(Object.keys(bindings) as Canonical[]).find(k=>value.keys[k]===e.code);
    if(other)value.keys[other]=value.keys[waiting];value.keys[waiting]=e.code;waiting=undefined;changed();
  },true);
  for(const id of ["welcome-settings","pause-settings"])document.getElementById(id)!.onclick=()=>dialog.showModal();
  document.getElementById("options-close")!.onclick=()=>dialog.close();
  dialog.onclose=()=>{waiting=undefined;refresh();};
  document.getElementById("options-default")!.onclick=()=>{Object.assign(value,structuredClone(defaults));waiting=undefined;changed();};
  refresh();
  return {value,subscribe(fn:()=>void){listeners.add(fn);fn();},key(code:string){
    return (Object.keys(bindings) as Canonical[]).find(k=>value.keys[k]===code)??"";
  }};
}
export type GameSettings=ReturnType<typeof createSettings>;
