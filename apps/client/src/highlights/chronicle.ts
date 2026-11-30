import type {Snapshot} from "../../../../packages/shared/src/protocol";

export interface Sample { at:number; state:Snapshot }
export interface Moment { id:string; title:string; actor:string; at:number; rank:number; team?:number }
export interface RecordCard {name:string;team:number;distance:number;falls:number;carries:number}
export class Chronicle {
  private readonly slots:Array<Sample|undefined>=Array(402);
  private start=0;
  private count=0;
  private last?:Sample;
  private round=-1;
  readonly cards=new Map<string,RecordCard>();
  moment?:Moment;
  ingest(state:Snapshot,at:number) {
    const round=state.match?.round??0;
    if(round!==this.round) {this.clear();this.round=round;}
    if(this.last && (this.last.state.tick>=state.tick || at-this.last.at<48)) return;
    while(this.count && at-this.slots[this.start]!.at>20000) {
      this.slots[this.start]=undefined;this.start=(this.start+1)%this.slots.length;this.count--;
    }
    if(this.count===this.slots.length){this.start=(this.start+1)%this.slots.length;this.count--;}
    const sample={at,state};
    this.slots[(this.start+this.count++)%this.slots.length]=sample;
    const prev=this.last?.state;this.last=sample;
    let candidate:Moment|undefined;
    const offer=(actor:string,title:string,rank:number,team?:number)=>{
      if(!candidate || rank>candidate.rank)candidate={actor,title,rank,team,at,id:round+"-"+state.tick+"-"+actor};
    };
    for(const a of state.actors){
      const old=prev?.actors.find(p=>p.id===a.id);
      let card=this.cards.get(a.id);
      if(!card){card={name:a.name,team:a.team,distance:0,falls:0,carries:0};this.cards.set(a.id,card);}
      if(old) card.distance+=Math.min(2,Math.hypot(a.position.x-old.position.x,a.position.z-old.position.z));
      if(a.downUntil>state.tick && (!old || old.downUntil<=prev!.tick)) {
        card.falls++;offer(a.id,a.name+" probó la resistencia de la vereda",5);
      }
      const held=state.props.find(p=>p.holder===a.id);
      if(held && !prev?.props.some(p=>p.id===held.id && p.holder===a.id)){
        card.carries++;offer(a.id,a.name+" se hizo cargo del flete",3);
      }
      const h=state.match?.houses[a.team], before=prev?.match?.houses[a.team];
      if(h && before && h.built>before.built) {
        const carrier=prev?.props.find(p=>p.holder && !state.props.find(now=>now.id===p.id)?.holder
          && state.actors.some(who=>who.team===a.team && who.id===p.holder))?.holder;
        offer(carrier??a.id,"La parcela "+(a.team+1)+" ya se ve desde la rotonda",4,a.team);
      }
    }
    const a=state.actors.find(a=>!a.bot)??state.actors[0];
    if(a && !prev)offer(a.id,a.name+" llegó antes que el inspector",1);
    if(a && state.district?.event && prev?.district?.event?.id!==state.district.event.id)
      offer(a.id,state.district.event.label+" en plena obra",2);
    if(candidate && (candidate.rank>(this.moment?.rank??0)||at-(this.moment?.at??0)>2800)){
      this.moment=candidate;return candidate;
    }
  }
  clip():Sample[] {return Array.from({length:this.count},(_,i)=>this.slots[(this.start+i)%this.slots.length]!);}
  get latest(){return this.last;}
  clear(){this.slots.fill(undefined);this.start=0;this.count=0;this.last=undefined;this.moment=undefined;this.cards.clear();}
}

