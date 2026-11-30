import { describe,expect,it } from "vitest";
import { DIALOGUE,DialogueDeck,type DialogueTopic } from "../../packages/shared/src/content/dialogue";

const topics=Object.keys(DIALOGUE) as DialogueTopic[];
const normalize=(s:string)=>s.normalize("NFKD").toLocaleLowerCase("es-AR").replace(/\p{M}/gu,"").replace(/[^a-z0-9]+/g," ").trim();
const all=Object.values(DIALOGUE).flat();

describe("neighborhood dialogue",()=>{
  it("contains eight populated contexts and more than 300 unique written lines",()=>{
    expect(new Set(topics)).toEqual(new Set(["porota","inspector","tito","rulo","chorizo","chat","street","event"]));
    expect(all.length).toBeGreaterThan(300);
    expect(new Set(all.map(normalize)).size).toBe(all.length);
    for(const pile of Object.values(DIALOGUE))expect(pile.length).toBeGreaterThanOrEqual(35);
    expect(all.every(line=>normalize(line).split(" ").length>=5)).toBe(true);
  });
  it("contains no pairs differing only by a name, number or a small replacement",()=>{
    const words=all.map(s=>new Set(normalize(s).split(" ")));
    for(let i=0;i<words.length;i++)for(let j=0;j<i;j++){
      const intersection=[...words[i]].filter(w=>words[j].has(w)).length;
      const union=words[i].size+words[j].size-intersection;
      if(intersection/union>.75) throw Error(`Near-duplicate dialogue: ${all[i]} / ${all[j]}`);
    }
  });
  it("is repeatable across processes, changes ordering with the seed, and exhausts independently",()=>{
    const a=new DialogueDeck(89),b=new DialogueDeck(89),c=new DialogueDeck(90);
    const returned=new Set<string>();
    for(const topic of topics) {
      const read=(deck:DialogueDeck)=>Array.from({length:DIALOGUE[topic].length},()=>deck.take(topic));
      const aa=read(a);
      expect(aa).toEqual(read(b));expect(aa).not.toEqual(read(c));
      expect(new Set(aa)).toEqual(new Set(DIALOGUE[topic]));
      for(const line of aa){expect(line && !returned.has(line)).toBe(true);returned.add(line!);}
      expect(a.take(topic)).toBeUndefined();expect(a.take(topic)).toBeUndefined();
    }
    expect(returned.size).toBe(all.length);
  });
});
