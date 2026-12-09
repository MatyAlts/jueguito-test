import type {ActorState,InputIntent,Phase,Snapshot,Vec3} from "../../../../packages/shared/src/protocol";
import type {NeighborhoodLayout} from "../../../../packages/shared/src/layout";
import type {GameSettings} from "./settings";

const scores:Record<Phase,{bass:number;notes:number[];beat:number}>={
 lobby:{bass:131,notes:[0,4,7,9,7,4,2,4],beat:.48},morning:{bass:147,notes:[0,4,7,9,7,4,2,0],beat:.43},
 afternoon:{bass:165,notes:[0,3,7,10,7,5,3,7],beat:.36},night:{bass:110,notes:[0,3,7,6,3,10,7,1],beat:.31},
 appraisal:{bass:131,notes:[7,5,4,2,0,4,7,0],beat:.61}
};
interface Cue{label:string;hz:number[];type:OscillatorType;step:number;}
const cues:Record<string,Cue>={
 step:{label:"Pasos",hz:[118,83],type:"triangle",step:.04},grab:{label:"Manotazo",hz:[440,285],type:"triangle",step:.045},
 throw:{label:"Objeto revoleado",hz:[420,130],type:"sine",step:.08},jump:{label:"Salto",hz:[140,220],type:"sine",step:.07},
 build:{label:"Pieza encastrada",hz:[164,247,330],type:"triangle",step:.08},fall:{label:"Chanclazo y porrazo",hz:[175,82,58],type:"sawtooth",step:.07},
 bell:{label:"Campana de la casa",hz:[660,990,660],type:"sine",step:.14},goose:{label:"Graznido de ganso",hz:[246,294,220],type:"sawtooth",step:.09},
 duck:{label:"Pato de goma",hz:[520,390,290],type:"square",step:.045},horn:{label:"Bocina",hz:[196,247,196],type:"sawtooth",step:.12},
 fuse:{label:"Mecha encendida",hz:[820,710,930],type:"triangle",step:.065},notice:{label:"Aviso del barrio",hz:[620,465],type:"sine",step:.08},
 sad:{label:"Trombón de la tasación",hz:[247,233,208,165],type:"sawtooth",step:.17}
};
export function createSoundscape(settings:GameSettings){
 const caption=document.getElementById("directional-caption")!;
 let audio:AudioContext|undefined,music:GainNode|undefined,effects:GainNode|undefined,meter:AnalyserNode|undefined;
 let previousMusic=-1,previousEffects=-1;
 let nextBeat=0,beat=0,nextBird=0,nextFoot=0,captionEnd=0,listener:ActorState|undefined,phase:Phase="lobby",duck=1;
 let buildings:number[]=[],party:number|undefined,incidents=new Set<string>(),round=-1;
 const down=new Map<string,boolean>();
 const energy=new Float32Array(256);
 function unlock(){
   try{if(!audio){audio=new AudioContext();music=audio.createGain();effects=audio.createGain();meter=audio.createAnalyser();meter.fftSize=512;
     music.gain.value=0;effects.gain.value=settings.value.master*settings.value.effects;music.connect(meter);effects.connect(meter);meter.connect(audio.destination);}
     void audio.resume().catch(()=>{});}catch{/* The caption track independently describes sounds. */}
 }
 function tone(bus:GainNode|undefined,hz:number,time:number,len:number,amp:number,type:OscillatorType,pan=0,end=hz){
   const ctx=audio;if(!ctx||!bus||ctx.state!=="running"||amp<=0)return;
   const osc=ctx.createOscillator(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();osc.type=type;
   osc.frequency.setValueAtTime(hz,time);osc.frequency.exponentialRampToValueAtTime(Math.max(20,end),time+len);
   gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),time+.012);gain.gain.exponentialRampToValueAtTime(.0001,time+len);
   stereo.pan.value=Math.max(-1,Math.min(1,pan));osc.connect(gain).connect(stereo).connect(bus);osc.onended=()=>{osc.disconnect();gain.disconnect();stereo.disconnect();};osc.start(time);osc.stop(time+len+.01);
 }
 function announce(label:string,pos?:Vec3){
   if(!settings.value.captions)return;let suffix="acá";
   if(pos&&listener){const dx=pos.x-listener.position.x,dz=pos.z-listener.position.z;if(Math.hypot(dx,dz)>1){
     const angle=Math.atan2(dx,-dz)+listener.yaw;suffix=["↑ adelante","→ derecha","↓ atrás","← izquierda"][(Math.round(angle/(Math.PI/2))%4+4)%4];}}
   caption.textContent=label+" · "+suffix;caption.hidden=false;captionEnd=performance.now()+1800;
 }
 function cue(name:string,pos?:Vec3,display=true){
   const sound=cues[name];if(!sound)return;
   const dx=pos&&listener?pos.x-listener.position.x:0,dz=pos&&listener?pos.z-listener.position.z:0;
   const dist=Math.hypot(dx,dz);if(dist>34)return;
   if(display)announce(sound.label,pos);
   if(!audio||!settings.value.effects)return;
   const side=listener?Math.sin(Math.atan2(dx,-dz)+listener.yaw):0,color=.96+Math.random()*.08;
   sound.hz.forEach((n,i)=>tone(effects,n*color,audio!.currentTime+i*sound.step,sound.step*1.6,.11/(1+dist*.15),sound.type,side,n*.86));
 }
 function update(s:Snapshot,own:ActorState,layout:NeighborhoodLayout){
   listener=own;const m=s.match;if(!m)return;
   if(round!==m.round){round=m.round;buildings=m.houses.map(h=>h.built);incidents.clear();down.clear();party=undefined;}
   for(const h of m.houses){if(h.built>(buildings[h.team]??0))cue("build",layout.site(h.team));buildings[h.team]=h.built;}
   if(m.party&&m.party.team!==party)cue("bell",layout.site(m.party.team));party=m.party?.team;
   const active=new Set<string>();for(const t of s.shop?.troubles??[]){const id=t.id+"/"+t.target+"/"+t.warnedAt;active.add(id);
     if(!incidents.has(id))cue(({goose:"goose",bang:"fuse",banana:"duck",report:"horn"} as Record<string,string>)[t.id]??"notice",t.position??layout.trouble(t.id,t.target));}incidents=active;
   for(const a of s.actors){const fallen=a.downUntil>s.tick;if(fallen && !down.get(a.id))cue("fall",a.position);down.set(a.id,fallen);}
   if(phase!==s.phase){phase=s.phase;beat=0;nextBeat=0;if(phase==="appraisal")cue("sad");}
 }
 function frame(own:ActorState,hasVoice:boolean){
   listener=own;const ctx=audio,now=performance.now();if(!settings.value.captions||now>captionEnd)caption.hidden=true;
   if(!ctx||ctx.state!=="running"||!music||!effects)return;
   duck=hasVoice?.28:1;
   const m=settings.value.master*settings.value.music*duck,e=settings.value.master*settings.value.effects*duck;
   function level(param:AudioParam,target:number,fade:number){
     param.cancelScheduledValues(ctx!.currentTime);
     if(target===0){param.value=0;param.setValueAtTime(0,ctx!.currentTime);}
     else param.setTargetAtTime(target,ctx!.currentTime,fade);
   }
   if(m!==previousMusic){level(music.gain,m,.15);previousMusic=m;}
   if(e!==previousEffects){level(effects.gain,e,.1);previousEffects=e;}
   if(now>=nextBeat){const score=scores[phase],note=score.notes[beat%score.notes.length],time=ctx.currentTime;
     if(settings.value.music){tone(music,score.bass*2*2**(note/12),time,.24,.105,"triangle",beat%2?.17:-.17);
       if(beat%2===0)tone(music,score.bass*(beat%4===0?1:1.5),time,.32,.12,"sine");
       if(phase==="night"||phase==="afternoon")tone(music,phase==="night"?75:107,time+.09,.07,.06,"triangle",-.25);}
     beat++;nextBeat=now+score.beat*1000;}
   if(now>nextBird){const night=phase==="night",h=night?1800:1240;if(settings.value.effects){
     tone(effects,h,ctx.currentTime,.10,.022,"sine",.65,h*1.22);tone(effects,h*1.2,ctx.currentTime+.13,.10,.022,"sine",.65,h);}
     nextBird=now+(night?3900:6200);}
   if(now>nextFoot&&Math.hypot(own.velocity.x,own.velocity.z)>1.4&&Math.abs(own.velocity.y)<1){cue("step",own.position,false);nextFoot=now+385;}
 }
 let jumpHeld=false;
 function action(input:InputIntent){if(input.action==="grab"||input.action==="throw")cue(input.action,listener?.position);if(input.jump&&!jumpHeld)cue("jump",listener?.position);jumpHeld=input.jump;}
 return {unlock,update,frame,action,announce,stats(){meter?.getFloatTimeDomainData(energy);return {phase,beat,duck,music:music?.gain.value??0,effects:effects?.gain.value??0,rms:Math.sqrt(energy.reduce((s,v)=>s+v*v,0)/energy.length)};},dispose(){if(audio&&audio.state!=="closed")void audio.close();audio=undefined;}};
}


