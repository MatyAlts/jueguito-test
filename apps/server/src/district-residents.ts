import type {Resident,ResidentId} from "../../../packages/shared/src/district.js";
import type {ActorState,Vec3} from "../../../packages/shared/src/protocol.js";
import type {NeighborhoodPhysics} from "../../../packages/shared/src/physics.js";
import type {MatchEngine} from "../../../packages/shared/src/match.js";
import type {NeighborhoodShop} from "./shop.js";
import { distance } from "./district-mysteries.js";
import { supplyDock } from "../../../packages/shared/src/content/docks.js";
import type { DistrictEventId } from "../../../packages/shared/src/content/district-events.js";

const routes={
  porota:[[8,7],[16,18],[7,18],[7,-10],[15,-10],[7,-10],[7,7]],
  inspector:[[-7,7],[-7,-10],[-15,-10],[-7,-10],[-7,18],[-15,18],[-7,18]],
  rulo:[[-8,23],[8,23],[8,-22],[-8,-22]],
  chorizo:[[2,5],[7,7],[15,9],[7,15],[-7,15],[-16,7],[-7,5]],
  patrol:[[0,25],[8,25],[8,-21],[-7,-21],[-7,25]],
} as const;
const activities={porota:"espía desde la vereda",inspector:"revisa permisos",rulo:"reparte materiales",chorizo:"olfatea la calle",patrol:"vigila la cuadra"};
type Say=(author:string,text:string,style?:"chat"|"audio"|"sticker"|"chain")=>void;
function point(pair:readonly number[]):Vec3 {return {x:pair[0],y:0,z:pair[1]};}
export class DistrictResidents {
  readonly list:Resident[]=[];
  heat=0;
  private place=new Map<ResidentId,number>();
  private known=new Set<string>();
  private debts=[0,0,0,0];
  private offender?:string;
  private offenderName?:string;
  private dogFriend?:string;
  private truckTeam?:number;
  private nextFine=0;
  private nextSteal=0;
  private stolen?:{id:string;until:number};
  private fines=[0,0,0,0];
  private lastOffense=0;
  private claimed=new Map<string,number>();
  constructor(private match:MatchEngine,private physics:NeighborhoodPhysics,private say:Say) {
    for(const id of ["porota","inspector","rulo","chorizo"] as const) this.spawn(id);
  }
  private spawn(id:ResidentId){
    this.list.push({id,position:point(routes[id][0]),yaw:0,activity:activities[id]});
    this.place.set(id,1);
  }
  find(id:ResidentId){return this.list.find(r=>r.id===id);}
  report(actor:ActorState|undefined,reason:string,witness=false) {
    this.heat=Math.min(5,this.heat+1);
    this.lastOffense=this.match.state.elapsed;
    if(actor){this.offender=actor.id;this.offenderName=actor.name;}
    this.say(witness?"Doña Porota":"Vecinos Unidos",reason,witness?"audio":"chain");
    if(this.heat===5 && !this.find("patrol")){
      this.spawn("patrol");this.say("Patrulla municipal","Cinco ojotas. Salimos para la cuadra.","audio");
    }
  }
  calm(){this.heat=Math.max(0,this.heat-1);}
  witness(actors:ActorState[],shop?:NeighborhoodShop){
    if(!shop)return;
    const now=this.match.state.elapsed;
    for(const t of shop.state.troubles){
      const key=[t.id,t.source,t.target,t.warnedAt].join("/");
      if(this.known.has(key))continue;
      this.known.add(key);
      const origin=shop.placement(t);
      const actor=origin && actors.find(a=>a.id===origin.id);
      if(origin && distance(this.find("porota")!.position,origin.position)<13){
        t.witnessName="Doña Porota";t.sourceName=origin.name;
        this.report(actor,"¡Vi a "+origin.name+" en la parcela "+(t.target+1)+"!",true);
      }else if(t.witnessName || t.id==="report")this.report(actor,"Llegó una denuncia por la parcela "+(t.target+1)+".");
    }
    for(const [team,debt] of shop.state.debts.entries()){
      if(debt>this.debts[team] && this.match.state.houses[team].fines-this.fines[team]>=debt-this.debts[team]+4)
        this.report(undefined,"Tito anotó mercadería que salió sin pagar de la parcela "+(team+1)+".");
      this.debts[team]=debt;this.fines[team]=this.match.state.houses[team].fines;
    }
    if(this.heat && now-this.lastOffense>=70){this.calm();this.lastOffense=now;}
  }
  step(dt:number,actors:ActorState[],event:DistrictEventId|undefined){
    const now=this.match.state.elapsed, wanted=this.offender && this.physics.actor(this.offender)?.position;
    for(const r of this.list){
      const guest=this.match.state.guest;
      if(r.id==="porota" && guest && this.match.state.party){
        r.position={...guest.position};r.yaw=guest.yaw;r.activity=guest.inside?"visita la inauguración":"camina a la inauguración";continue;
      }
      const route=routes[r.id], index=this.place.get(r.id)!;
      let goal=point(route[index]),speed=r.id==="rulo"?3.1:1.6,action=activities[r.id];
      if(r.id==="porota" && ["assembly","raffle","street-party"].includes(event??"")){goal={x:9,y:0,z:7};action="espera en la plaza";}
      if(r.id==="chorizo"){
        const friend=this.dogFriend && this.physics.actor(this.dogFriend)?.position;
        if(friend && distance(friend,r.position)<17){goal=friend;action="sigue a quien le dio pan";}
        if(this.stolen){
          this.physics.dogCarry(this.stolen.id,r.position,now>=this.stolen.until);
          if(now>=this.stolen.until)this.stolen=undefined;
          else action="se escapa con un paquete";
        }
        if(!this.stolen && event==="dog" && now>=this.nextSteal){
          const carrier=actors.find(a=>a.id!==this.dogFriend && this.physics.held(a.id) && distance(this.physics.actor(a.id)!.position,r.position)<9);
          if(carrier){
            goal=this.physics.actor(carrier.id)!.position;action="corre detrás del paquete";speed=3.8;
            if(distance(goal,r.position)<1.6){const id=this.physics.snatch(carrier.id);if(id)this.stolen={id,until:now+4};this.nextSteal=now+8;this.say("Chorizo",carrier.name+" perdió el paquete por un olfateo.","sticker");}
          }
        }
      }
      if(r.id==="rulo" && this.truckTeam!==undefined){goal=supplyDock(this.truckTeam);action="desvió la entrega";}
      if((r.id==="inspector" && this.heat>=3 || r.id==="patrol") && wanted){
        goal=wanted;speed=r.id==="patrol"?3.5:2.4;action="sigue la última denuncia";
        if(distance(goal,r.position)<2 && now>=this.nextFine){
          const actor=actors.find(a=>a.id===this.offender);
          if(actor){this.match.state.houses[actor.team].fines+=5;this.match.reassess(actor.team);
            this.say("Inspector Gutiérrez",actor.name+", son cinco de multa por el despelote.");}
          this.nextFine=now+45;this.calm();
        }
      }
      const d=distance(goal,r.position);
      if(d>.35){
        r.yaw=Math.atan2(r.position.x-goal.x,r.position.z-goal.z);
        const t=Math.min(1,speed*dt/d);r.position.x+=(goal.x-r.position.x)*t;r.position.z+=(goal.z-r.position.z)*t;
      }else{
        this.place.set(r.id,(index+1)%route.length);
        if(r.id==="rulo" && this.truckTeam!==undefined){
          this.physics.delivery(this.truckTeam,"cemento",{...goal,z:goal.z+1});this.truckTeam=undefined;
        }
      }
      r.activity=action;
    }
  }
  dispose(){if(this.stolen)this.physics.dogCarry(this.stolen.id,this.find("chorizo")!.position,true);}
  visit(actor:ActorState,id:ResidentId,event:DistrictEventId|undefined,shop?:NeighborhoodShop):string{
    const h=this.match.state.houses[actor.team],now=this.match.state.elapsed;
    const stamp=actor.id+"/"+id, last=this.claimed.get(stamp)??-100;
    if(now-last<5)return "Dale un cachito, ya te escuchó.";
    this.claimed.set(stamp,now);
    if(id==="chorizo"){
      if(h.money<1)return "Para darle pan a Chorizo hace falta una moneda.";
      h.money--;this.dogFriend=actor.id;
      if(this.stolen){this.physics.dogCarry(this.stolen.id,this.find(id)!.position,true);this.stolen=undefined;}
      const hidden=shop?.state.troubles.find(t=>t.id==="tool" && t.target===actor.team)?.position;
      if(hidden)return "Chorizo te sigue por el pancito. Olfateó la herramienta escondida en ("+Math.round(hidden.x)+", "+Math.round(hidden.z)+").";
      const pkg=this.physics.props().filter(p=>p.material && !p.holder).sort((a,b)=>distance(a.position,this.find(id)!.position)-distance(b.position,this.find(id)!.position))[0];
      return "Chorizo te sigue por el pancito."+ (pkg?" Olfateó "+pkg.material+" cerca de ("+Math.round(pkg.position.x)+", "+Math.round(pkg.position.z)+").":"");
    }
    if(id==="inspector" || id==="patrol"){
      if(h.fines>0 && h.money>=3){h.money-=3;h.fines=Math.max(0,h.fines-5);this.match.reassess(actor.team);this.calm();return "El inspector aceptó tres pesos de colaboración y archivó una multa.";}
      return "Gutiérrez revisó tu libreta. Multas pendientes: $"+h.fines+".";
    }
    const bonus=event==="raffle"?8:event==="assembly"||event==="street-party"?3:event==="icecream"||event==="gas"?4:0;
    if(id==="rulo"){
      this.truckTeam=actor.team;
      if(event==="sharpener"){h.money+=2;return "El afilador pagó la changa y Rulo desvió el reparto a tu parcela.";}
    }
    if(bonus && (id==="rulo" && ["icecream","gas"].includes(event!) || id==="porota" && ["raffle","assembly","street-party"].includes(event!))){
      const key=actor.id+"/"+event;
      if(now-(this.claimed.get(key)??-100)>20){this.claimed.set(key,now);h.money+=bonus;return "Cobraste $"+bonus+" por pasar por el barrio.";}
    }
    return id==="rulo"?"¡Anotado! El próximo paquete va para tu corralón.":this.offenderName?"Porota se acuerda: fue "+this.offenderName+" quien pasó por la última denuncia.":"Porota te guarda lugar en la próxima asamblea.";
  }
}




