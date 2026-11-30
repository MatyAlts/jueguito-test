import { neighbors } from "./dialogue-neighbors";
import { neighborhood } from "./dialogue-neighborhood";

export const dialogue = { ...neighbors, ...neighborhood };
export type DialogueTopic = keyof typeof dialogue;
export const DIALOGUE = dialogue;

function shuffle(lines:readonly string[], next:()=>number) {
  const deck=[...lines];
  for(let i=deck.length-1;i>0;i--) {
    const slot=Math.floor(next()*(i+1));
    [deck[i],deck[slot]]=[deck[slot],deck[i]];
  }
  return deck;
}

export class DialogueDeck {
  private readonly piles=new Map<DialogueTopic,string[]>();

  constructor(seed:number) {
    let state=seed>>>0;
    const next=()=>{
      state=(state+0x6d2b79f5)>>>0;
      let bits=Math.imul(state^(state>>>15),1|state);
      bits^=bits+Math.imul(bits^(bits>>>7),61|bits);
      return ((bits^(bits>>>14))>>>0)/4294967296;
    };
    for(const topic of Object.keys(dialogue) as DialogueTopic[]) this.piles.set(topic,shuffle(dialogue[topic],next));
  }

  take(topic:DialogueTopic):string|undefined {return this.piles.get(topic)?.pop();}
}
