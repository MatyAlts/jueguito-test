import * as T from "three";
import {characters,characterIndex} from "../../../packages/shared/src/content/characters";
import type {ActorState} from "../../../packages/shared/src/protocol";
import {createAvatar} from "./avatar";

export function createCasting(camera:T.PerspectiveCamera) {
  const picker=document.querySelector<HTMLSelectElement>("#character")!;
  const nick=document.querySelector<HTMLInputElement>("#nickname")!;
  characters.forEach((c,i)=>picker.add(new Option(c.name+" · "+c.role,String(i))));
  let avatar:ReturnType<typeof createAvatar>;
  let selected=0, outfit=0, played=0, last="";
  try{played=Math.max(0,Number(localStorage.getItem("vecinos-partidas"))||0);}catch{/* Storage is optional. */}
  const clothes=document.querySelector<HTMLSelectElement>("#outfit")!;
  function wardrobe(){
    clothes.replaceChildren(...["Ropa de obra","Vincha colorada","Anteojos de lectura","Pijama a rayas"].map((label,i)=>{
      const o=new Option(label+(played<i?" · jugá "+i+" partida"+(i===1?"":"s"):""),String(i));
      o.disabled=played<i;return o;
    }));
    clothes.value=String(outfit);
  }
  wardrobe();
  clothes.onchange=()=>{outfit=Number(clothes.value);choose(selected);};
  function choose(index:number){
    const previous=characters[selected].name;
    selected=characterIndex(index);picker.value=String(selected);
    if(nick.value===previous)nick.value=characters[selected].name;
    avatar?.dispose();
    avatar=createAvatar(characters[selected].name,0,selected,outfit);
    camera.add(avatar.root);
    avatar.root.rotation.y=Math.PI;
  }
  picker.onchange=()=>choose(Number(picker.value));
  choose(0);
  const idle:ActorState={id:"preview",team:0,name:"",yaw:0,velocity:{x:0,y:0,z:0},position:{x:0,y:0,z:0},
    acknowledged:0,downUntil:0,face:{mouth:0,gazeX:0,gazeY:0,emotion:0}};
  return { get value(){return selected;}, get outfit(){return outfit;}, reward(key:string){
    if(key===last)return;last=key;played++;wardrobe();
    try{localStorage.setItem("vecinos-partidas",String(played));}catch{/* Private browsing. */}
  }, frame(visible:boolean,now:number) {
    avatar.root.visible=visible;
    if(!visible)return;
    const t=now/1000;
    idle.face={mouth:.12+.14*Math.abs(Math.sin(t*2)),gazeX:Math.sin(t*.85)*.52,gazeY:.12,emotion:0};
    avatar.root.position.set(camera.aspect*.60,-1.01,-3.45);
    avatar.update(idle,0,t);
  }};
}

