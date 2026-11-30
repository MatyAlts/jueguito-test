export function neighborName(input:unknown):string {
  if(typeof input!=="string")return "Vecino";
  const name=input.normalize("NFC").replace(/[^\p{L}\p{N} ._-]/gu,"").trim().slice(0,24);
  const plain=name.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
  return !name || /\b(put[oa]s?|pelotud[oa]s?|forr[oa]s?|bolud[oa]s?|mierda|conchud[oa]s?)\b/.test(plain)?"Vecino":name;
}
export class RemovalVotes {
  private readonly votes=new Map<string,Map<string,number>>();
  cast(from:string,target:string,humans:readonly string[],now:number){
    if(from===target || !humans.includes(from) || !humans.includes(target))return;
    const votes=this.votes.get(target)??new Map<string,number>();this.votes.set(target,votes);
    for(const [id,at] of votes)if(now-at>60 || !humans.includes(id))votes.delete(id);
    if(votes.has(from))return;
    votes.set(from,now);
    const needed=Math.floor(humans.length/2)+1;
    return {count:votes.size,needed,passed:votes.size>=needed};
  }
  leave(id:string){this.votes.delete(id);for(const voters of this.votes.values())voters.delete(id);}
}
