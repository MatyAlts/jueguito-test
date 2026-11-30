import * as T from "three";
import {model,truck,dog} from "./models";

const tones:Record<string,number[]>={icecream:[659,784,988,784,659],sharpener:[420,600,790,1120,940],gas:[185,185,247],raffle:[523,659,784],"street-party":[330,392,494,392]};
function eventModel(id:string){
  if(id==="dog")return dog();
  if(id==="truck"||id==="delivery"){const v=truck(false);if(id==="truck"){v.rotation.z=1.06;v.position.y=.7;}return v;}
  return model(({box,tube,cone,ball})=>{
    const cream=0xf3dca7, teal=0x4f9882, red=0xd16e56,ink=0x49524d;
    if(["rain","pigeons","zonda"].includes(id)){
      for(let i=0;i<52;i++){
        const x=Math.sin(i*75.2)*17,z=Math.cos(i*33.4)*16,y=2+i%8*.8;
        if(id==="rain")box(.022,.42,.022,0x7ba3b6,x,y,z).rotation.z=-.25;
        else if(id==="zonda")ball(.19,.035,.09,0xb99850,x,y*.54,z);
        else{ball(.12,.085,.19,0x747e85,x,y,z);for(const s of [-1,1])box(.23,.04,.14,0x939797,x+s*.14,y+.07,z).rotation.z=s*.45;}
      }
    }else if(id==="blackout"){
      for(let i=0;i<3;i++){tube(.13,2.7,ink,i*.7,1.35,0);box(.5,.68,.32,0x5c6a67,i*.7,1.5,0);box(.25,.1,.04,red,i*.7,1.58,.18);}
    }else if(id==="icecream"||id==="sharpener"||id==="gas"){
      box(1.6,.78,.88,id==="icecream"?0xe49a9b:id==="gas"?teal:0xb88a57,0,.84,0);
      for(const x of [-.65,.65])tube(.31,.14,ink,x,.35,.4).rotation.x=Math.PI/2;
      if(id==="icecream"){tube(.06,1.75,cream,0,1.7,0);cone(1.18,.46,teal,0,2.52,0);for(let j=0;j<3;j++)ball(.15,.18,.15,[cream,red,teal][j],-.45+j*.42,1.33,.15);}
      if(id==="sharpener"){tube(.43,.18,0x889594,0,1.53,0).rotation.z=Math.PI/2;box(.75,.08,.12,cream,.45,1.75,0).rotation.z=.28;}
      if(id==="gas")for(let j=0;j<3;j++){tube(.2,.66,0xdf964c,-.45+j*.45,1.55,0);tube(.10,.13,ink,-.45+j*.45,1.95,0);}
    }else if(id==="assembly"||id==="siesta"){
      for(let j=0;j<5;j++){const x=j*.65-1.3;box(.50,.11,.54,teal,x,.50,0);box(.50,.50,.08,teal,x,.77,-.23);for(const s of [-1,1])box(.05,.47,.05,ink,x+s*.18,.24,0);}
      if(id==="assembly"){box(.75,1,.46,0x997043,0,.52,1.65);ball(.09,.09,.09,ink,.17,1.20,1.65);}
      else {for(let j=0;j<5;j++)box(3,.18,.13,j%2?cream:red,0,1.15+j*.18,-.4);}
    }else if(id==="sale"||id==="raffle"){
      box(1.55,.83,.82,teal,0,.50,0);tube(.09,1.5,ink,0,1.2,0);
      const wheel=tube(.59,.14,id==="sale"?red:cream,0,1.75,0);wheel.rotation.x=Math.PI/2;
      for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(.06,.06,.05,id==="sale"?cream:red,Math.cos(a)*.4,1.75+Math.sin(a)*.4,.1);}
    }else{
      for(const x of [-2,2])tube(.09,2.8,ink,x,1.4,0);
      box(4,.04,.04,ink,0,2.7,0);
      for(let j=0;j<9;j++){const f=cone(.2,.4,j%2?red:cream,-1.8+j*.45,2.49,0);f.rotation.z=Math.PI;}
    }
  });
}
export function createDistrictEvents(scene:T.Scene,volumeGain=()=>1,caption?:(name:string,pos:T.Vector3)=>void){
  const group=new T.Group();scene.add(group);const cache=new Map<string,T.Object3D>();
  let active="",audio:AudioContext|undefined,nextSound=0;
  return {
    unlock(){try{audio??=new AudioContext();void audio.resume();}catch{/* Silent play remains available. */}},
    dispose(){if(audio)void audio.close();},
    update(id:string,now:number,position:T.Vector3){
      if(id!==active){group.clear();active=id;nextSound=0;if(id){let m=cache.get(id);if(!m){m=eventModel(id);cache.set(id,m);}group.add(m);}}
      if(!id)return;
      const t=now/1000;
      if(["rain","pigeons","zonda"].includes(id)){group.position.set(Math.sin(t)*2,id==="rain"?1-(t*4%1):Math.sin(t*1.6)*.35,5+Math.cos(t*.5));}
      else group.position.set(8+Math.sin(t*.6)*(id==="dog"?2:.11),id==="dog"?Math.abs(Math.sin(t*8))*.12:0,5.5);
      if(tones[id]&&audio?.state==="running"&&now>nextSound){
        nextSound=now+6200;caption?.(({icecream:"Campana del heladero",sharpener:"Silbato del afilador",gas:"Bocina de las garrafas",raffle:"Sorteo en la plaza","street-party":"Música en la esquina"} as Record<string,string>)[id]??"Vendedor",group.position);
        if(volumeGain()<=0)return;const volume=.12*volumeGain()/(1+group.position.distanceTo(position)*.16);
        for(const [i,tone] of tones[id].entries()){
          const start=audio.currentTime+i*.17,osc=audio.createOscillator(),gain=audio.createGain();osc.type=id==="gas"?"sawtooth":id==="sharpener"?"sine":"triangle";
          osc.frequency.setValueAtTime(tone,start);if(id==="sharpener")osc.frequency.exponentialRampToValueAtTime(tone*1.16,start+.14);
          gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.02);gain.gain.exponentialRampToValueAtTime(.0001,start+.23);
          osc.connect(gain).connect(audio.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(start+.25);
        }
      }
    }
  };
}
