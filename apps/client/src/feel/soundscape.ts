import type {ActorState,InputIntent,Phase,Snapshot,Vec3} from "../../../../packages/shared/src/protocol";
import type {NeighborhoodLayout} from "../../../../packages/shared/src/layout";
import type {GameSettings} from "./settings";
import {createSynth,type Synth} from "./audio/synth";
import {recipes} from "./audio/effects";
import {createMusic,type Mood} from "./audio/music";
import {createAmbience} from "./audio/ambience";

/**
 * Sonido del juego (ODD-11): efectos ubicados en el espacio, música de cumbia por momento del día y
 * ambiente del barrio, todo sintetizado. Los subtítulos con dirección describen cada sonido.
 */
const labels:Record<string,string>={
 step:"Pasos",stepWood:"Pasos",grab:"Manotazo",throw:"Objeto revoleado",jump:"Salto",land:"Aterrizaje",build:"Pieza encastrada",
 fall:"Chanclazo y porrazo",bell:"Campana de la casa",goose:"Graznido de ganso",duck:"Pato de goma",horn:"Bocina",fuse:"Mecha encendida",
 notice:"Aviso del barrio",sad:"Trombón de la tasación",fanfare:"Fanfarria de la tasación",zap:"Taser",cash:"Caja de Tito",coin:"Monedas",
 spin:"Ruleta girando",win:"Premio",lose:"Sin premio",achievement:"Logro",cut:"Se cortó",tick:"Colocando",
};
/** Sonidos propios que no hace falta subtitular. */
const quiet=new Set(["step","stepWood","tick","land","coin"]);

export function createSoundscape(settings:GameSettings){
 const caption=document.getElementById("directional-caption")!;
 let audio:AudioContext|undefined,music:GainNode|undefined,effects:GainNode|undefined,meter:AnalyserNode|undefined,synth:Synth|undefined;
 let song:ReturnType<typeof createMusic>|undefined,ambience:ReturnType<typeof createAmbience>|undefined;
 let previousMusic=-1,previousEffects=-1,nextFoot=0,captionEnd=0,listener:ActorState|undefined,phase:Phase="lobby",duck=1;
 let buildings:number[]=[],party:number|undefined,incidents=new Set<string>(),round=-1,money=-1,betSeq=-1,airborne=false,lastVy=0;
 let placing:{at:number;ticks:number}|undefined,placingSince=0,nextTick=0,paid=false,winner:number|null=null,raining=false,indoors=false,team=-1;
 const down=new Map<string,boolean>();
 const energy=new Float32Array(256);
 function unlock(){
   try{if(!audio){audio=new AudioContext();music=audio.createGain();effects=audio.createGain();meter=audio.createAnalyser();meter.fftSize=512;
     // Un compresor suave junta todo y evita que se sature con muchos sonidos a la vez.
     const glue=audio.createDynamicsCompressor();glue.threshold.value=-14;glue.ratio.value=3;glue.attack.value=.005;glue.release.value=.2;
     music.gain.value=0;effects.gain.value=settings.value.master*settings.value.effects;music.connect(glue);effects.connect(glue);glue.connect(meter);meter.connect(audio.destination);
     synth=createSynth(audio);song=createMusic(synth,music);ambience=createAmbience(synth,effects);}
     void audio.resume().catch(()=>{});}catch{/* The caption track independently describes sounds. */}
 }
 function announce(label:string,pos?:Vec3){
   if(!settings.value.captions)return;let suffix="acá";
   if(pos&&listener){const dx=pos.x-listener.position.x,dz=pos.z-listener.position.z;if(Math.hypot(dx,dz)>1){
     const angle=Math.atan2(dx,-dz)+listener.yaw;suffix=["↑ adelante","→ derecha","↓ atrás","← izquierda"][(Math.round(angle/(Math.PI/2))%4+4)%4];}}
   caption.textContent=label+" · "+suffix;caption.hidden=false;captionEnd=performance.now()+1800;
 }
 /** Toca un efecto ubicado: a la izquierda o derecha, más bajo y más apagado cuanto más lejos. */
 function cue(name:string,pos?:Vec3,display=true,intensity=1){
   const recipe=recipes[name];if(!recipe)return;
   const dx=pos&&listener?pos.x-listener.position.x:0,dz=pos&&listener?pos.z-listener.position.z:0;
   const dist=Math.hypot(dx,dz);if(dist>40)return;
   if(display&&!quiet.has(name))announce(labels[name]??name,pos);
   const ctx=audio;if(!ctx||!synth||!effects||ctx.state!=="running"||!settings.value.effects)return;
   const side=listener&&dist>.5?Math.sin(Math.atan2(dx,-dz)+listener.yaw)*.85:0;
   const stereo=ctx.createStereoPanner(),near=ctx.createGain(),muffle=ctx.createBiquadFilter();
   stereo.pan.value=side;near.gain.value=1/(1+dist*.12);muffle.type="lowpass";muffle.frequency.value=16000/(1+dist*.18);
   muffle.connect(near).connect(stereo).connect(effects);
   const length=recipe(synth,muffle,ctx.currentTime+.005,intensity);
   setTimeout(()=>{muffle.disconnect();near.disconnect();stereo.disconnect();},(length+1.5)*1000);
 }
 function update(s:Snapshot,own:ActorState,layout:NeighborhoodLayout){
   listener=own;const m=s.match;
   raining=s.district?.event?.id==="rain";
   const local=layout.localShop(own.position);indoors=Math.abs(local.x)<5.4&&local.z<2.6&&local.z>-8;
   if(!m){phase=s.phase;return;}
   if(round!==m.round){round=m.round;buildings=m.houses.map(h=>h.built);incidents.clear();down.clear();party=undefined;money=-1;winner=null;}
   team=own.team;
   for(const h of m.houses){if(h.built>(buildings[h.team]??0))cue("build",layout.site(h.team),true,h.team===own.team?1:.7);buildings[h.team]=h.built;}
   if(m.party&&m.party.team!==party)cue("bell",layout.site(m.party.team));party=m.party?.team;
   const active=new Set<string>();for(const t of s.shop?.troubles??[]){const id=t.id+"/"+t.target+"/"+t.warnedAt;active.add(id);
     if(!incidents.has(id))cue(({goose:"goose",bang:"fuse",banana:"duck",report:"horn"} as Record<string,string>)[t.id]??"notice",t.position??layout.trouble(t.id,t.target));}incidents=active;
   for(const a of s.actors){const fallen=a.downUntil>s.tick;if(fallen && !down.get(a.id))cue("fall",a.position);down.set(a.id,fallen);}
   // La ruedita: si se va sin que suba la obra, se cortó.
   const mine=s.actors.find(a=>a.id===own.id)?.placing;
   if(placing&&!mine&&(m.houses[own.team]?.built??0)<=(buildings[own.team]??0)&&s.phase!=="appraisal")cue("cut",own.position,false);
   if(mine&&!placing)placingSince=performance.now();
   placing=mine;
   // Plata: monedas al cobrar; la caja de Tito al pagar lo que llevás.
   const cash=m.houses[own.team]?.money??0;if(money>=0&&cash>money)cue("coin",own.position,false);money=cash;
   const cargo=s.shop?.cargo[own.id];if(cargo?.paid&&!paid)cue("cash",layout.shopPoint({x:0,y:0,z:-.2}));paid=Boolean(cargo?.paid);
   const bet=s.shop?.betResult;if(bet&&bet.seq!==betSeq){if(betSeq>=0&&bet.team===own.team)cue(bet.won?"win":"lose",own.position);betSeq=bet.seq;}
   if(phase!==s.phase){phase=s.phase;if(phase==="appraisal"&&m.winner!==null){winner=m.winner;cue(winner===own.team?"fanfare":"sad");}}
 }
 function mood():Mood{
   const m=listener&&party!==undefined?"party":phase;
   return m==="lobby"||m==="morning"||m==="afternoon"||m==="night"||m==="appraisal"||m==="party"?m:"lobby";
 }
 function frame(own:ActorState,hasVoice:boolean){
   listener=own;const ctx=audio,now=performance.now();if(!settings.value.captions||now>captionEnd)caption.hidden=true;
   if(!ctx||ctx.state!=="running"||!music||!effects||!song||!ambience)return;
   duck=hasVoice?.28:1;
   const m=settings.value.master*settings.value.music*duck,e=settings.value.master*settings.value.effects*duck;
   function level(param:AudioParam,target:number,fade:number){
     param.cancelScheduledValues(ctx!.currentTime);
     if(target===0){param.value=0;param.setValueAtTime(0,ctx!.currentTime);}
     else param.setTargetAtTime(target,ctx!.currentTime,fade);
   }
   if(m!==previousMusic){level(music.gain,m,.15);previousMusic=m;}
   if(e!==previousEffects){level(effects.gain,e,.1);previousEffects=e;}
   song.set(mood());
   if(settings.value.music)song.schedule(ctx.currentTime);
   ambience.frame(now,{night:phase==="night",raining,indoors,enabled:settings.value.effects>0});
   // Pasos al ritmo de la velocidad; al correr, más seguidos.
   const speed=Math.hypot(own.velocity.x,own.velocity.z),vy=own.velocity.y;
   if(now>nextFoot&&speed>1.4&&Math.abs(vy)<1&&!airborne){cue(indoors?"stepWood":"step",own.position,false,Math.min(1,.55+speed/14));nextFoot=now+(speed>8?230:330);}
   if(Math.abs(vy)>1.5)airborne=true;
   else if(airborne&&lastVy<-2){airborne=false;cue("land",own.position,false,Math.min(1,-lastVy/9));}
   else if(airborne&&Math.abs(vy)<.3)airborne=false;
   lastVy=vy;
   // Ruedita: clics cada vez más agudos hasta completar.
   if(placing&&now>nextTick){cue("tick",own.position,false,Math.min(1,(now-placingSince)/(placing.ticks*1000/30)));nextTick=now+250;}
   if(!placing)nextTick=0;
 }
 let jumpHeld=false;
 function action(input:InputIntent){if(input.action==="grab"||input.action==="throw")cue(input.action,listener?.position);if(input.jump&&!jumpHeld)cue("jump",listener?.position);jumpHeld=input.jump;}
 return {unlock,update,frame,action,announce,
   /** Efectos que llegan de afuera: el taser y los logros. */
   play(name:string,pos?:Vec3){cue(name,pos);},
   stats(){meter?.getFloatTimeDomainData(energy);return {phase,beat:song?.beats??0,mood:song?.mood??"lobby",duck,music:music?.gain.value??0,effects:effects?.gain.value??0,team,winner,rms:Math.sqrt(energy.reduce((s,v)=>s+v*v,0)/energy.length)};},
   dispose(){ambience?.stop();if(audio&&audio.state!=="closed")void audio.close();audio=undefined;synth=undefined;song=undefined;ambience=undefined;}};
}
