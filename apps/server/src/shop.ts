import { SabotageSystem } from "../../../packages/shared/src/sabotage.js";
import { SABOTAGES, DEFENSES, type SabotageId } from "../../../packages/shared/src/content/sabotages.js";
import { TOOLS,BETS,maxBetsPerRound,stake,shopPrice } from "../../../packages/shared/src/content/shop.js";
import { BASE_COMPLETE,nextBaseStage } from "../../../packages/shared/src/content/building.js";
import type { ActorState, ShopState, Trouble, Vec3 } from "../../../packages/shared/src/protocol.js";
import type { NeighborhoodPhysics } from "../../../packages/shared/src/physics.js";
import type { MatchEngine } from "../../../packages/shared/src/match.js";


export class NeighborhoodShop {
  readonly sabotage:SabotageSystem;
  readonly state:ShopState;
  private readonly creditOffer=new Set<string>();
  private readonly bets=[0,0,0,0];
  private readonly predictions=new Map<number,number>();
  private readonly placements=new WeakMap<Trouble,{id:string;name:string;position:Vec3}>();
  placement(t:Trouble) {return this.placements.get(t);}
  private readonly names=new Map<string,string>();
  private readonly owners=new Map<string,number>();
  private readonly outsideSince=new Map<string,number>();
  private readonly triggered=new Set<string>();
  private readonly diverted=new Map<number,string>();
  private readonly hiddenTools=new Map<number,string>();
  private seed:number;
  constructor(private readonly match:MatchEngine, private readonly physics:NeighborhoodPhysics,seed:number,gambling=true) {
    this.seed=seed>>>0;
    this.sabotage=new SabotageSystem(match,{effect:(id,target,source,active)=>this.effect(id,target,source,active)});
    this.state={cargo:{},troubles:[],notices:[],defenses:this.sabotage.state.defenses,tools:[[],[],[],[]],gambling,debts:[0,0,0,0]};
  }
  get layout(){return this.physics.layout;}
  private say(message:string) {
    this.state.notices.push(message);
    if(this.state.notices.length>8) this.state.notices.shift();
  }
  private random() {
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  private effect(id:SabotageId,target:number,source:number,active:boolean) {
    const item=SABOTAGES.find(s=>s.id===id)!;
    this.say(active?"Parcela "+(target+1)+" · "+item.warning:"Parcela "+(target+1)+" · Volvió la calma.");
    const key=id+"-"+target;
    if(id==="pizza" || id==="barricade") this.physics.barrier(key,this.layout.site(target),active,id==="pizza"?.55:1.05);
    if(!active) {
      if(id==="theft" && this.diverted.has(target)){
        this.physics.returnMaterial(this.diverted.get(target)!);this.diverted.delete(target);
      }
      for(const tag of this.triggered) if(tag.startsWith(key+":")) this.triggered.delete(tag);
      if(id==="tool" && this.hiddenTools.has(target)){
        this.state.tools[target].push(this.hiddenTools.get(target)!);this.hiddenTools.delete(target);
      }
      return;
    }
    const point=this.layout.site(target);
    if(id==="theft"){const stock=this.physics.divertMaterial(target,source);if(stock)this.diverted.set(target,stock);}
    if(id==="bang") this.physics.burst(point,7,15);
    if(id==="tool"){const lost=this.state.tools[target].pop();if(lost)this.hiddenTools.set(target,lost);}
    const fall=["banana","cement","goose","bang","sprinkler"];
    if(!fall.includes(id)) return;
    for(const [actor,team] of this.owners) {
      const pose=this.physics.actor(actor);
      if(team===target && pose && pose.position.y<.48 && Math.hypot(pose.position.x-point.x,pose.position.z-point.z)<(id==="bang"?6:id==="letter"?.65:1.5))
        this.physics.stumble(actor,id==="cement"?65:32);
    }

  }
  observe(actor:ActorState) {this.owners.set(actor.id,actor.team);this.names.set(actor.id,actor.name);}
  private teamAt(p:Vec3) {
    return this.match.state.houses.find(h=>{
      const a=this.layout.site(h.team);
      return Math.hypot(p.x-a.x,p.z-a.z)<3.4 && Math.abs(p.y)<2;
    })?.team;
  }
  private gamble(actor:ActorState,sku:string) {
    const bet=BETS.find(b=>b.id===sku)!;
    const house=this.match.state.houses[actor.team];
    if(!this.state.gambling){this.say("Tito guardó la timba.");return;}
    if(this.match.state.phase!=="night"){this.say("El pasillo Dudosos abre de noche.");return;}
    if(house.money<stake || this.bets[actor.team]>=maxBetsPerRound){this.say("Tito: por hoy, basta de timba.");return;}
    this.bets[actor.team]++;house.money-=stake;
    if(bet.id==="neighbor"){
      if(this.match.state.houses.some(h=>h.built>=BASE_COMPLETE)){
        this.bets[actor.team]--;house.money+=stake;this.say("Ya hay casa lista. Se cerró la apuesta.");return;
      }
      this.predictions.set(actor.team,(this.predictions.get(actor.team)??0)+1);
      this.say(actor.name+" puso $5 a que su pareja termina primero.");return;
    }
    const won=this.random()<bet.chance;
    this.state.betResult={seq:(this.state.betResult?.seq??0)+1,id:bet.id,team:actor.team,won};
    if(won) house.money+=bet.prize;
    this.say(actor.name+" · "+bet.name+(won?" pagó $"+bet.prize+".":" se quedó con los cinco."));
  }
  interact(actor:ActorState,kind:"grab"|"throw"):boolean {
    this.observe(actor);
    const pose=this.physics.actor(actor.id);
    if(!pose || pose.downUntil>this.physics.tick || this.match.state.phase==="appraisal") return false;
    const cargo=this.state.cargo[actor.id], house=this.match.state.houses[actor.team];
    if(kind==="throw"){
      if(!cargo) return false;
      delete this.state.cargo[actor.id];this.say(actor.name+" dejó un paquete para devolución.");return true;
    }
    const station=this.layout.station(pose.position,actor.yaw);
    if(station){
      if(station.kind==="bet"){this.gamble(actor,station.sku);return true;}
      if(station.kind==="cash"){
        if(!cargo){
          const payment=Math.min(house.money,this.state.debts[actor.team]);
          if(payment>0){
            house.money-=payment;this.state.debts[actor.team]-=payment;
            this.say("Don Tito: anoté los $"+payment+". ¡Así da gusto fiar!");
          } else this.say("Don Tito: agarrá algo de la góndola, vecino.");
          return true;
        }
        if(cargo.paid){this.say("Ya está pago. Guardá el ticket.");return true;}
        const price=shopPrice(cargo.sku,actor.team,this.match.state.houses);
        if(house.money<price){
          const missing=price-house.money;
          if(this.state.debts[actor.team]+missing>20){this.say("Don Tito: primero saldame la libreta.");return true;}
          if(!this.creditOffer.has(actor.id)){
            this.creditOffer.add(actor.id);this.say("Don Tito: te fío $"+missing+". Otro clic y va a la libreta.");return true;
          }
          this.creditOffer.delete(actor.id);this.state.debts[actor.team]+=missing;
          house.money=0;cargo.paid=true;this.say("Don Tito: te espero después de la changa.");return true;
        }
        house.money-=price;cargo.paid=true;
        this.say(actor.name+" pagó $"+price+" en la caja.");return true;
      }
      if(cargo || this.physics.held(actor.id)){this.say("Primero soltá lo que tenés en la mano.");return true;}
      this.state.cargo[actor.id]={sku:station.sku,paid:false};
      this.say(actor.name+" agarró "+station.label+". Pasá por caja.");return true;
    }
    const target=this.teamAt(pose.position);
    const goose=this.sabotage.state.troubles.find(t=>t.id==="goose" && t.target===actor.team && t.position &&
      Math.hypot(t.position.x-pose.position.x,t.position.z-pose.position.z)<1.75);
    if(goose && !cargo){this.sabotage.repair("goose",actor.team,actor.id);return true;}
    if(target===undefined) return Boolean(cargo);
    if(!cargo && target===actor.team) {
      const held=this.physics.held(actor.id), h=this.match.state.houses[target];
      if(held?.material==="cemento" && this.sabotage.isActive("sprinkler",target)){
        this.say("Se mojó la mezcla. Cerrá la canilla del regador.");this.sabotage.repair("sprinkler",target,actor.id);return true;
      }
      if(held && this.sabotage.isActive("water",target) && held.material==="cemento"){
        this.say("Está cerrada la llave. Primero abrí el paso de agua.");
        this.sabotage.repair("water",target,actor.id);return true;
      }
      const tool=held?.material==="cemento"?"pail":held?.material==="ladrillos"?"trowel":held?.material==="tejas"?"drill":undefined;
      if(tool && held && this.state.tools[target].includes(tool) && (tool!=="drill" || h.power)) {
        const stage=nextBaseStage(h.built);
        if(stage && held.material===stage.material && this.match.contribute(target) && nextBaseStage(h.built)?.material!==held.material) {
          this.physics.deliver(actor.id);return true;
        }
      }
    }
    if(cargo && cargo.paid){
      const s=SABOTAGES.find(item=>item.id===cargo.sku),d=DEFENSES.find(item=>item.id===cargo.sku);
      let used=false;
      if(s && target!==actor.team) {
        used=this.sabotage.install(s.id,actor.team,target,true);
        const incident=this.sabotage.state.troubles.find(t=>t.id===s.id && t.target===target);
        if(used && incident){
          this.placements.set(incident,{id:actor.id,name:actor.name,position:{...pose.position}});
          const witness=[...this.names].find(([id])=>{
            if(id===actor.id)return false;
            const p=this.physics.actor(id)?.position;
            return p && Math.hypot(p.x-pose.position.x,p.z-pose.position.z)<5;
          });
          if(witness){incident.sourceName=actor.name;incident.witnessName=witness[1];}
        }
      }
      if(d && target===actor.team) used=this.sabotage.addDefense(target,d.id,true);
      if(TOOLS.some(t=>t.id===cargo.sku) && target===actor.team){
        this.state.tools[target].push(cargo.sku);used=true;
      }
      if(used){delete this.state.cargo[actor.id];this.say(s ? "Apareció un paquete en la parcela "+(target+1)+"." : actor.name+" dejó un paquete en la parcela "+(target+1)+".");}
      else this.say("Acá no se puede usar ahora. Conservás el paquete.");
      return true;
    }
    const trouble=this.sabotage.state.troubles.filter(t=>t.target===target).map(t=>{
      const pt=t.position??this.layout.trouble(t.id,target);
      return {t,d:Math.hypot(pt.x-pose.position.x,pt.z-pose.position.z)};
    }).filter(v=>v.d<1.75).sort((a,b)=>a.d-b.d)[0]?.t;
    if(target===actor.team && trouble){
      const key="letter-"+target+":"+actor.id;
      const box=this.layout.trouble("letter",target);
      if(trouble.id==="letter" && this.sabotage.isActive("letter",target)
        && pose.position.z>=box.z-.6 && !this.triggered.has(key)){
        this.triggered.add(key);this.physics.stumble(actor.id,32);
        this.say("¡Saltó el resorte! Trabalo por atrás del buzón.");return true;
      }
      this.sabotage.repair(trouble.id as SabotageId,target,actor.id);return true;
    }
    return false;
  }
  step(dt:number) {
    for(const t of this.sabotage.state.troubles) {
      for(const helper of [...t.helpers]) {
        const p=this.physics.actor(helper)?.position;
        const spot=t.position??this.layout.trouble(t.id,t.target);
        if(!p || Math.hypot(spot.x-p.x,spot.z-p.z)>2) this.sabotage.stopRepair(helper);
      }
      if(!this.sabotage.isActive(t.id,t.target)) continue;
      const front=this.layout.site(t.target);
      const point=t.position??=this.layout.trouble(t.id,t.target);
      if(t.id==="goose"){
        let prey:Vec3|undefined,nearest=11;
        for(const [id,team] of this.owners){
          const pose=this.physics.actor(id);
          if(team!==t.target || !pose) continue;
          const d=Math.hypot(point.x-pose.position.x,point.z-pose.position.z);
          if(d<nearest){nearest=d;prey=pose.position;}
        }
        const goal=prey??front,dx=goal.x-point.x,dz=goal.z-point.z;
        const length=Math.hypot(dx,dz),step=Math.min(length,dt*2.4);
        if(length>.03){point.x+=dx/length*step;point.z+=dz/length*step;t.yaw=Math.atan2(-dx,-dz);}
      }
      for(const [id,team] of this.owners) {
        if(team!==t.target) continue;
        const p=this.physics.actor(id)?.position;
        if(!p) continue;
        const distance=Math.hypot(p.x-point.x,p.z-point.z);
        if(distance>(t.id==="goose"?1.1:t.id==="letter"?.65:2.4) || p.y>.48) continue;
        const tag=t.id+"-"+team+":"+id;
        if(t.id==="sprinkler") this.physics.push(id,{x:1.2,y:.5,z:1});
        if(this.triggered.has(tag)) continue;
        if(["banana","cement","goose"].includes(t.id)) {
          this.physics.stumble(id,t.id==="cement"?65:32);this.triggered.add(tag);
        }
      }
    }
    this.sabotage.step(dt);
    this.state.troubles=this.sabotage.state.troubles;
    const first=this.match.state.houses.find(h=>h.built>=BASE_COMPLETE);
    if(first && this.predictions.size) {
      for(const [team,number] of this.predictions) if(team===first.team) first.money+=number*16;
      this.predictions.clear();this.say("Tito cerró las apuestas: llegó primero la parcela "+(first.team+1)+".");
    }
    for(const [id,cargo] of Object.entries(this.state.cargo)){
      if(cargo.paid) continue;
      const p=this.physics.actor(id)?.position,team=this.owners.get(id);
      if(!p || team===undefined) continue;
      const local=this.layout.localShop(p);
      if(local.z<3 && Math.abs(local.x)<5.7){this.outsideSince.delete(id);continue;}
      const time=(this.outsideSince.get(id)??0)+dt;
      if(time<1){this.outsideSince.set(id,time);continue;}
      this.outsideSince.delete(id);cargo.paid=true;
      const cost=shopPrice(cargo.sku,team,this.match.state.houses);
      this.state.debts[team]+=cost;this.match.state.houses[team].fines+=cost+4;
      this.say("Don Tito: ¡te vi salir sin pagar! Queda anotado en la libreta.");
    }
  }
}












