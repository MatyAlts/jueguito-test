import type { Trouble as WireTrouble } from "./protocol";
import { BASE_COMPLETE, type MatchEngine } from "./match";
import {
  DEFENSES, SABOTAGES, inspectorFine, laggingDiscount, protectionSeconds, theftAmount,
  type DefenseId, type SabotageDefinition, type SabotageId,
} from "./content/sabotages";

export interface Trouble extends WireTrouble {
  id:SabotageId; source:number; target:number; remaining:number; repairRemaining:number;
  helpers:string[]; warning:string; counter:string;
}
interface Recovery {
  active:boolean;
  amount:number;
  wasEnabled:boolean;
  previousBuilderCount:number;
}
interface Hooks {
  effect?:(id:SabotageId,target:number,source:number,active:boolean)=>void;
  /** Un problema se arregló a tiempo: quiénes lo arreglaron (para los logros). */
  repaired?:(id:SabotageId,target:number,helpers:readonly string[])=>void;
}

export class SabotageSystem {
  readonly state: { troubles:Trouble[]; defenses:DefenseId[][] } = { troubles:[], defenses:[[],[],[],[]] };
  readonly #cooldowns = new Map<string,number>();
  readonly #immunity = new Map<string,number>();
  readonly #recovery = new Map<Trouble,Recovery>();
  #now=0;

  constructor(private readonly match:MatchEngine,private readonly hooks:Hooks={}) {}

  isActive(id:SabotageId,target:number) {
    return this.state.troubles.some(t=>t.id===id && t.target===target && this.#recovery.get(t)?.active);
  }

  price(id:SabotageId,source:number):number {
    const item=SABOTAGES.find(s=>s.id===id);
    const houses=this.match.state.houses, house=houses[source];
    if (!item || !house) return Infinity;
    const lower=houses.some(h=>h.score>house.score) && houses.every(h=>h.score>=house.score);
    return Math.ceil(item.cost*(lower?laggingDiscount:1));
  }

  addDefense(team:number,id:DefenseId,prepaid=false):boolean {
    const item=DEFENSES.find(d=>d.id===id), h=this.match.state.houses[team];
    if (!item || !h || this.match.state.phase==="appraisal" || (!prepaid && h.money<item.cost) || this.state.defenses[team].includes(id)) return false;
    if(!prepaid) h.money-=item.cost;
    this.state.defenses[team].push(id);
    return true;
  }

  install(id:SabotageId,source:number,target:number,prepaid=false):boolean {
    const def=SABOTAGES.find(s=>s.id===id);
    const h=this.match.state.houses[target], buyer=this.match.state.houses[source];
    const price=this.price(id,source);
    if (!def || !h || !buyer || target===source || this.match.state.phase==="appraisal" || (!prepaid && buyer.money<price)
      || this.state.troubles.some(t=>t.id===id && t.target===target) || (this.#immunity.get(target+id)??0)>this.#now
      || (this.#cooldowns.get(source+id)??0)>this.#now) return false;
    const defense=DEFENSES.find(d=>this.state.defenses[target].includes(d.id) && (d.blocks as readonly string[]).includes(id));
    if(defense) {
      this.match.state.headline=`${defense.name}: zafó la parcela ${target+1}. ${defense.weakness}`;
      return false;
    }
    const warning=def.warningSeconds;
    const t:Trouble={id,source,target,remaining:def.duration+warning,repairRemaining:def.repairSeconds,
      warnedAt:this.#now, activeAt:this.#now+warning, ends:this.#now+warning+def.duration, repair:0,
      helpers:[],warning:def.warning,counter:def.counter};
    if(!prepaid) buyer.money-=price;
    this.#recovery.set(t,{active:false,amount:0,wasEnabled:false,previousBuilderCount:h.built});
    this.state.troubles.push(t);
    this.#cooldowns.set(source+id,this.#now+def.cooldown);
    this.match.state.headline=`Parcela ${target+1}: ${def.warning} ${def.counter}.`;
    return true;
  }

  #activate(t:Trouble,def:SabotageDefinition) {
    const {id,source,target}=t, h=this.match.state.houses[target], buyer=this.match.state.houses[source];
    const recovery=this.#recovery.get(t)!;
    recovery.active=true;
    if(id==="power" || id==="water" || id==="pizza") {
      const field=id==="pizza"?"door":id;
      recovery.wasEnabled=h[field];
      recovery.previousBuilderCount=h.built;
      h[field]=false;
    }
    if(id==="report") {
      h.fines+=inspectorFine;
      recovery.amount=inspectorFine;
    }
    if(id==="theft") {
      recovery.amount=Math.min(h.money,theftAmount);
      h.money-=recovery.amount;
      buyer.money+=recovery.amount;
    }
    h.damage+=def.penalty;
    this.match.reassess(target);
    this.hooks.effect?.(id,target,source,true);
  }

  repair(id:SabotageId,target:number,actorId:string):boolean {
    const t=this.state.troubles.find(entry=>entry.id===id && entry.target===target);
    if(!t || !actorId || this.match.state.phase==="appraisal" || t.helpers.includes(actorId) || t.helpers.length>=2) return false;
    t.helpers.push(actorId);
    return true;
  }

  stopRepair(actorId:string) {
    for(const t of this.state.troubles) t.helpers=t.helpers.filter(name=>name!==actorId);
  }

  step(dt:number) {
    if (!Number.isFinite(dt) || dt<=0 || this.match.state.phase==="appraisal") return;
    this.#now+=dt;
    for(const t of [...this.state.troubles]) {
      const def=SABOTAGES.find(s=>s.id===t.id)!;
      const rate=t.helpers.length===2 ? def.repairSeconds/Math.max(3,def.repairSeconds/2) : t.helpers.length;
      const repairTime=rate>0?t.repairRemaining/rate:Infinity;
      const done=Math.min(repairTime,t.remaining);
      const live=this.#recovery.get(t)!;
      const activation=t.activeAt-(this.#now-dt);
      if(!live.active && activation<=dt+1e-9 && activation<done-1e-9) this.#activate(t,def);
      if(dt+1e-9>=done) {
        this.#resolve(t,def,repairTime<=t.remaining,this.#now-dt+done);
      } else {
        t.remaining-=dt;
        t.repairRemaining-=rate*dt;
        t.repair=1-t.repairRemaining/def.repairSeconds;
        if(!live.active) continue;
        const h=this.match.state.houses[t.target];
        if(t.id==="power" || t.id==="water") h[t.id]=false;
        if(t.id==="pizza") h.door=false;
      }
    }
  }

  #resolve(t:Trouble,def:SabotageDefinition,repaired:boolean,at:number) {
    const h=this.match.state.houses[t.target], buyer=this.match.state.houses[t.source];
    const recovery=this.#recovery.get(t)!;
    if(recovery.active && (t.id==="power" || t.id==="water" || t.id==="pizza")) {
      const field=t.id==="pizza"?"door":t.id;
      const threshold={power:BASE_COMPLETE-1,water:BASE_COMPLETE-2,door:BASE_COMPLETE}[field];
      h[field]=recovery.wasEnabled || (recovery.previousBuilderCount<threshold && h.built>=threshold);
    }
    if(t.id==="report" && repaired) h.fines=Math.max(0,h.fines-recovery.amount);
    if(t.id==="theft" && repaired) {
      // The stolen cash can already have been spent. The recoverable remainder stays finite.
      const returned=Math.min(buyer.money,recovery.amount);
      buyer.money-=returned; h.money+=returned;
    }
    if(recovery.active) h.damage=Math.max(0,h.damage-def.penalty);
    this.match.reassess(t.target);
    if(repaired) this.#immunity.set(t.target+t.id,at+protectionSeconds);
    if(repaired) this.hooks.repaired?.(t.id,t.target,[...t.helpers]);
    this.state.troubles.splice(this.state.troubles.indexOf(t),1);
    this.#recovery.delete(t);
    this.match.state.headline=repaired?`Parcela ${t.target+1}: ${def.counter}. ¡Asunto arreglado!`:def.phrase;
    if(recovery.active) this.hooks.effect?.(t.id,t.target,t.source,false);
  }
}


