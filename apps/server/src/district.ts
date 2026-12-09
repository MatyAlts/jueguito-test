import { CommunityActions } from "./community-actions.js";
import { districtTarget } from "../../../packages/shared/src/district-target.js";
import type { ActorState,InputIntent,Vec3 } from "../../../packages/shared/src/protocol.js";
import type { DistrictState,Bulletin } from "../../../packages/shared/src/district.js";
import { districtEvents,eventInterval,type DistrictEventId } from "../../../packages/shared/src/content/district-events.js";
import { DialogueDeck } from "../../../packages/shared/src/content/dialogue.js";
import { BASE_COMPLETE,nextBaseStage } from "../../../packages/shared/src/content/building.js";
import { seededChoice } from "../../../packages/shared/src/content/mysteries.js";
import { SABOTAGES } from "../../../packages/shared/src/content/sabotages.js";
import { checkout } from "../../../packages/shared/src/content/shop.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { NeighborhoodShop } from "./shop.js";
import { DistrictMysteries,distance,type ClueNote } from "./district-mysteries.js";
import { DistrictResidents } from "./district-residents.js";

export class NeighborhoodDistrict {
  readonly state:DistrictState;
  readonly mysteries:DistrictMysteries;
  readonly residents:DistrictResidents;
  private readonly community:CommunityActions;
  private readonly rng:{seed:number};
  private readonly dialogue:DialogueDeck;
  private readonly deck:typeof districtEvents[number][]=[];
  private readonly credits=new Set<string>();
  private readonly invitations=new Map<string,{until:number;goal:Vec3}>();
  private readonly tosses=new Map<string,{name:string;team:number;at:number}>();
  private readonly seenFalls=new Map<string,number>();
  private readonly forecasts=new Map<string,string>();
  private ages=0;
  private nextEvent=12;
  private nextChat=3;
  private nextMovement=0;
  private seq=0;
  private lastEvent?:DistrictEventId;
  private elapsed=0;
  private power:boolean[]=[];
  private readonly deferredPower=new Set<number>();
  constructor(private match:MatchEngine,private physics:NeighborhoodPhysics,seed:number,private shop?:NeighborhoodShop,notify:(id:string,text:string)=>void=()=>{}) {
    this.rng={seed};this.dialogue=new DialogueDeck(seed);
    this.mysteries=new DistrictMysteries(match,physics,seed);
    this.residents=new DistrictResidents(match,physics,(a,t,s)=>this.say(a,t,s));
    this.community=new CommunityActions(physics.layout.map,match,physics,this.mysteries.discoveries,text=>this.say("Municipio",text),notify);
    this.state={community:this.community.targets,heat:0,residents:this.residents.list,clues:this.mysteries.clues,feed:[],event:null,discoveries:this.mysteries.discoveries};
  }
  private say(author:string,text:string,style:Bulletin["style"]="chat"){
    this.state.feed.push({seq:++this.seq,at:this.elapsed,author,text,style});
    if(this.state.feed.length>12)this.state.feed.shift();
  }
  private startEvent(actors:ActorState[]){
    if(!this.deck.length){
      this.deck.push(...districtEvents);
      for(let i=this.deck.length-1;i>0;i--){
        const j=seededChoice(this.rng,i+1);[this.deck[i],this.deck[j]]=[this.deck[j],this.deck[i]];
      }
      if(this.deck.at(-1)!.id===this.lastEvent) [this.deck[0],this.deck[this.deck.length-1]]=[this.deck[this.deck.length-1],this.deck[0]];
    }
    const def=this.deck.pop()!,id=def.id;
    this.lastEvent=id;
    this.state.event={id,label:def.label,until:this.elapsed+def.seconds};
    this.credits.clear();
    this.say(def.author,def.message,["gas","icecream","sharpener"].includes(id)?"audio":"chat");
    if(id==="blackout"){this.power=this.match.state.houses.map(h=>h.power);for(const h of this.match.state.houses)h.power=false;}
    if(id==="truck" || id==="delivery"){
      const truck=this.residents.find("rulo")!.position;
      const team=seededChoice(this.rng,4);
      this.physics.delivery(team,nextBaseStage(this.match.state.houses[team].built)?.material??"pintura",{...truck,z:truck.z+1.1});
      if(id==="truck")this.physics.burst(truck,4,5);
    }
    if(id==="zonda" || id==="pigeons"){
      const origin={x:0,y:0,z:5};
      this.physics.burst(origin,id==="zonda"?23:9,id==="zonda"?15:6);
      for(const actor of actors){
        const p=this.physics.actor(actor.id)?.position;
        if(p && distance(p,origin)<(id==="zonda"?23:9))this.physics.push(actor.id,{x:5,y:7,z:-4});
      }
    }
    if(id==="siesta")this.residents.calm();
  }
  private endEvent(){
    if(this.state.event?.id==="blackout") for(const h of this.match.state.houses){
      const installed=this.power[h.team] || h.built>=BASE_COMPLETE-1;
      h.power=installed && !this.shop?.sabotage.isActive("power",h.team);
      if(installed && !h.power)this.deferredPower.add(h.team);
    }
    this.state.event=null;
  }
  private assist(actors:ActorState[]){
    for(const [id,request] of this.invitations){
      const actor=actors.find(a=>a.id===id),pos=this.physics.actor(id)?.position;
      if(!actor?.bot || !pos || this.elapsed>=request.until){this.invitations.delete(id);continue;}
      const end=request.goal, close=distance(pos,end)<2.1;
      let target=end;
      if(Math.sign(pos.x)!==Math.sign(end.x) && Math.abs(pos.z)<4)target={x:pos.x,y:0,z:5};
      else if(Math.abs(pos.x)<7 && Math.abs(end.z-pos.z)>5)target={x:Math.sign(end.x)*7.5,y:0,z:pos.z};
      const yaw=Math.atan2(pos.x-target.x,pos.z-target.z);
      actor.yaw=yaw;
      this.physics.setIntent(id,{sequence:this.physics.tick,forward:close?0:1,strafe:0,sprint:true,jump:false,yaw,action:"none",face:actor.face});
    }
  }
  step(dt:number,actors:ActorState[]){
    if(this.match.state.phase==="appraisal")return;
    this.elapsed+=dt;this.ages+=dt;
    if(this.state.event && this.elapsed>=this.state.event.until)this.endEvent();
    if(this.elapsed>=this.nextEvent){this.startEvent(actors);this.nextEvent+=eventInterval;}
    if(this.elapsed>=this.nextChat){
      const speakers=[["porota","Doña Porota"],["inspector","Inspector Gutiérrez"],["rulo","Rulo"],["chorizo","Chorizo"],["tito","Don Tito"],["chat","Vecinos Unidos"],["event","Vecinos Unidos"],["street","Cartel de la esquina"]] as const;
      const [topic,name]=speakers[seededChoice(this.rng,speakers.length)];
      const line=this.dialogue.take(topic);
      if(line)this.say(name,line,topic==="chorizo"?"sticker":topic==="rulo"?"audio":topic==="chat"?"chain":"chat");
      this.nextChat=this.elapsed+7;
    }
    if(this.elapsed>=this.nextMovement){
      const event=this.state.event?.id as DistrictEventId|undefined;
      this.community.approach(actors);
      this.mysteries.step(this.ages,actors);
      this.residents.witness(actors,this.shop);
      this.residents.step(this.ages,actors,event);
      for(const actor of actors){
        const p=this.physics.actor(actor.id);
        if(!p || p.downUntil<=(this.seenFalls.get(actor.id)??0))continue;
        this.seenFalls.set(actor.id,p.downUntil);
        const thrown=[...this.tosses].find(([id,t])=>id!==actor.id && this.elapsed-t.at<2);
        if(thrown && distance(p.position,this.residents.find("porota")!.position)<12){
          this.residents.report(actors.find(a=>a.id===thrown[0]),"Porota vio un cascotazo cerca de "+actor.name+".");
        }
      }
      this.state.heat=this.residents.heat;
      this.nextMovement=this.elapsed+.20;this.ages=0;
    }
    if(this.state.event?.id==="blackout")for(const h of this.match.state.houses)h.power=false;
    if(this.state.event?.id!=="blackout") for(const team of this.deferredPower){
      if(!this.shop?.sabotage.isActive("power",team)){this.match.state.houses[team].power=true;this.deferredPower.delete(team);}
    }
    if(this.invitations.size)this.assist(actors);
  }
  dispose(){this.residents.dispose();}
  interact(actor:ActorState,input:InputIntent,actors:ActorState[],note?:(n:ClueNote)=>void):string|undefined{
    if(this.match.state.phase==="appraisal")return;
    if(input.action!=="grab" && input.action!=="throw")return;
    const pose=this.physics.actor(actor.id);
    if(!pose || pose.downUntil>this.physics.tick)return;
    const held=this.physics.held(actor.id),p=pose.position,event=this.state.event?.id as DistrictEventId|undefined;
    if(input.action==="throw" && held)this.tosses.set(actor.id,{name:actor.name,team:actor.team,at:this.elapsed});
    if(input.action!=="grab")return;
    const house=this.match.state.houses[actor.team];
    if(event==="rain" && held?.material==="cemento" && !this.credits.has(actor.id)){
      const dest=this.physics.layout.site(actor.team);
      if(distance(p,dest)<3){this.physics.drop(actor.id);this.credits.add(actor.id);return "¡Se mojó la mezcla! Levantala y arrimala bajo techo.";}
    }
    if(event==="sale" && this.shop?.state.cargo[actor.id] && !this.credits.has(actor.id) && distance(p,this.physics.layout.shopPoint({...checkout,y:0}))<1.6){
      if(this.shop.interact(actor,"grab")){
        if(this.shop.state.cargo[actor.id]?.paid){house.money+=3;this.credits.add(actor.id);return "Tito te devolvió tres pesos por la oferta.";}
        return "Tito anotó tu paso por la caja.";
      }
    }
    const target=districtTarget({yaw:actor.yaw,position:p},this.state,this.match.state.phase,Boolean(held || this.shop?.state.cargo[actor.id]));
    if(target?.kind==="clue"){
      const clue=target.clue;
      if(clue.id.startsWith("map:")){
        const msg=this.community.inspect(actor,clue,actors);
        note?.({id:clue.id,mystery:clue.mystery,label:clue.label,hint:msg});
        return msg;
      }
      if(clue.id==="phone-0" && !this.forecasts.has(actor.id))this.forecasts.set(actor.id,SABOTAGES[seededChoice(this.rng,SABOTAGES.length)].id);
      let msg=this.mysteries.inspect(actor,clue.id,actors,n=>{
        if(n.id==="phone-0")n.hint+=" La voz anunció «"+SABOTAGES.find(s=>s.id===this.forecasts.get(actor.id))!.name+"».";
        note?.(n);
      });
      if(msg.includes("otro vecino")){
        const bot=actors.find(a=>a.bot && a.team===actor.team && a.id!==actor.id);
        if(bot){this.invitations.set(bot.id,{until:this.elapsed+40,goal:clue.position});msg+=" Tu pareja viene en camino.";}
      }
      if(clue.id==="phone-1" && msg.startsWith("¡Resolvieron") && this.shop && this.forecasts.has(actor.id)){
        this.shop.state.cargo[actor.id]={sku:this.forecasts.get(actor.id)!,paid:true};
        msg+=" Tito te mandó el paquete anunciado.";
      }
      if(msg.startsWith("¡Resolvieron"))this.say("Cuaderno del Barrio",actor.name+": "+msg,"sticker");
      return msg;
    }
    if(target?.kind==="resident")return this.residents.visit(actor,target.resident.id,event,this.shop);
  }
}





