import * as T from "three";
import {characters,characterIndex} from "../../../packages/shared/src/content/characters";
import type {ActorState} from "../../../packages/shared/src/protocol";
import type {Profile} from "../../../packages/shared/src/profile";
import {createAvatar} from "./avatar";

/**
 * Vecino del menú de inicio: el que elegís, vestido con lo que tenés puesto en el guardarropa.
 * Con el guardarropa abierto se corre a la izquierda, donde la maqueta pone la vista previa.
 */
export function createCasting(camera:T.PerspectiveCamera,profile:Profile) {
  const picker=document.querySelector<HTMLSelectElement>("#character")!;
  const nick=document.querySelector<HTMLInputElement>("#nickname")!;
  characters.forEach((c,i)=>picker.add(new Option(c.name+" · "+c.role,String(i))));
  let avatar:ReturnType<typeof createAvatar>;
  let selected=0;
  const listeners=new Set<()=>void>();
  function choose(index:number){
    const previous=characters[selected].name;
    selected=characterIndex(index);picker.value=String(selected);
    if(nick.value===previous)nick.value=characters[selected].name;
    dressUp();
    for(const listener of listeners)listener();
  }
  function dressUp(){
    avatar?.dispose();
    avatar=createAvatar(characters[selected].name,0,selected,0,undefined,profile.equipped);
    camera.add(avatar.root);
    avatar.root.rotation.y=Math.PI;
  }
  picker.onchange=()=>choose(Number(picker.value));
  choose(0);
  const idle:ActorState={id:"preview",team:0,name:"",yaw:0,velocity:{x:0,y:0,z:0},position:{x:0,y:0,z:0},
    acknowledged:0,downUntil:0,face:{mouth:0,gazeX:0,gazeY:0,emotion:0}};
  let previewAt=0;
  return {
    get value(){return selected;},
    /** El guardarropa cambió lo que tiene puesto. */
    refresh:dressUp,
    /** Muestra un emote en el vecino del menú (al elegirlo en el guardarropa). */
    preview(id:string){idle.emote={id,at:0};previewAt=performance.now();},
    onChange(listener:()=>void){listeners.add(listener);},
    choose,
    /** stage: marco de la vista previa del guardarropa en pantalla; el vecino se ubica y escala para entrar ahí. */
    frame(visible:boolean,now:number,stage?:DOMRect) {
      avatar.root.visible=visible;
      if(!visible)return;
      const t=now/1000;
      idle.face={mouth:.12+.14*Math.abs(Math.sin(t*2)),gazeX:Math.sin(t*.85)*.52,gazeY:.12,emotion:0};
      if(stage && stage.height>0){
        // Distancia para que el vecino (≈2,35 m con el cartel) ocupe el 90 % del alto del marco.
        const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2)), depth=2.35*innerHeight/(2*tan*.9*stage.height);
        const x=((stage.left+stage.width/2)/innerWidth*2-1)*depth*tan*camera.aspect;
        const y=(1-(stage.top+stage.height/2)/innerHeight*2)*depth*tan;
        avatar.root.position.set(x,y-1.12,-depth);
      } else avatar.root.position.set(camera.aspect*.60,-1.01,-3.45);
      // El emote de muestra corre con un reloj propio: tic 0 = cuando se eligió.
      const tick=idle.emote?Math.floor((now-previewAt)/1000*30):0;
      avatar.update(idle,tick,t);
    },
  };
}
