import type {ActorState} from "../../../../packages/shared/src/protocol";
import {decorateBulletin} from "./bulletin-media";
import type {Bulletin,Clue,DistrictState} from "../../../../packages/shared/src/district";
const key="vecinos.cuaderno.v1";
const names:Record<string,string>={gnomes:"La ronda de los enanos",ernesto:"La quinta parcela",phone:"El teléfono chismoso",tunnel:"El túnel de la rotonda","tito-light":"La luz del depósito"};
interface Note { id:string;mystery:string;label:string;hint:string; }
interface Book { notes:Note[]; solved:string[]; }
function read():Book {
  try{
    const data=JSON.parse(localStorage.getItem(key)??"null");
    if(data && Array.isArray(data.notes)&&Array.isArray(data.solved))
      return {notes:data.notes.filter((n:Note)=>n&&typeof n.id==="string"&&typeof n.hint==="string").slice(-100),solved:data.solved.filter((n:unknown)=>typeof n==="string").slice(-50)};
  }catch{/* Browsers with private storage can still keep the notebook in memory. */}
  return {notes:[],solved:[]};
}
function panel(id:string){return document.getElementById(id)!;}
export function createDistrictPanel(volume=()=>1){
  const shell=panel("district-phone"),box=panel("phone-body"),feed=panel("district-feed"),journal=panel("district-journal");
  const bearing=panel("district-bearing");let followed:Pick<Clue,"id"|"mystery">|undefined;
  const book=read();let current="chat",feedKey="",lastRound:number|undefined;
  function showTab(tab:string){
    current=tab;feed.hidden=tab!=="chat";journal.hidden=tab!=="journal";
    panel("phone-chat").setAttribute("aria-pressed",String(tab==="chat"));
    panel("phone-journal").setAttribute("aria-pressed",String(tab==="journal"));
  }
  panel("phone-toggle").onclick=()=>{
    box.hidden=!box.hidden;panel("phone-toggle").setAttribute("aria-expanded",String(!box.hidden));
    if(!box.hidden)showTab(current);
  };
  panel("phone-chat").onclick=()=>showTab("chat");
  panel("phone-journal").onclick=()=>showTab("journal");
  function renderBook(){
    journal.replaceChildren();const seen=new Set([...book.notes.map(n=>n.mystery),...book.solved]);
    if(!seen.size){journal.textContent="Todavía no anotaste pistas. Atendé el teléfono de la rotonda.";return;}
    for(const mystery of seen){
      const card=document.createElement("article"),title=document.createElement("strong");card.dataset.mystery=mystery;
      title.textContent=(book.solved.includes(mystery)?"✓ ":"")+(names[mystery]??mystery);card.append(title);
      for(const note of book.notes.filter(n=>n.mystery===mystery)){
        const line=document.createElement("p");line.dataset.clue=note.id;line.textContent=note.label+" · "+note.hint;card.append(line);
      }
      journal.append(card);
    }
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(book));}catch{/* An in-memory note remains available. */}renderBook();}
  function note(clue:Pick<Clue,"id"|"mystery"|"label"|"hint">){
    followed={id:clue.id,mystery:clue.mystery};
    const previous=book.notes.find(n=>n.id===clue.id);
    if(previous){if(previous.hint!==clue.hint){previous.hint=clue.hint;save();}return;}
    book.notes.push({id:clue.id,mystery:clue.mystery,label:clue.label,hint:clue.hint});save();
  }
  function line(message:Bulletin){
    const card=document.createElement("article"),name=document.createElement("strong"),text=document.createElement("span");
    card.dataset.style=message.style;card.dataset.author=message.author;
    name.textContent=message.author;text.textContent=(message.style==="audio"?"◖)) ":message.style==="chain"?"↪ ":message.style==="sticker"?"✦ ":"")+message.text;
    card.append(name,text);card.dataset.seq=String(message.seq);decorateBulletin(card,message,volume);return card;
  }
  function update(state:DistrictState|undefined,self:string,round?:number,actor?:Pick<ActorState,"position"|"yaw">){
    shell.hidden=!state;if(!state)return;
    if(round!==lastRound){lastRound=round;followed=undefined;bearing.hidden=true;feedKey="";feed.replaceChildren();}
    if(followed && state.discoveries[self]?.includes(followed.mystery)){followed=undefined;bearing.hidden=true;}
    if(actor&&followed){
      const steps=state.clues.filter(c=>c.mystery===followed!.mystery);
      const index=steps.findIndex(c=>c.id===followed!.id),next=index>=0?steps[index+1]:undefined;
      if(next){
        const dx=next.position.x-actor.position.x,dz=next.position.z-actor.position.z;
        const distance=Math.hypot(dx,dz);
        const relative=Math.atan2(dx,-dz)+actor.yaw;
        const sector=(Math.round(relative/(Math.PI/4))%8+8)%8;
        const directions=["↑ adelante","↗ adelante a la derecha","→ a la derecha","↘ atrás a la derecha","↓ atrás","↙ atrás a la izquierda","← a la izquierda","↖ adelante a la izquierda"];
        const hint=next.label+" · "+directions[sector]+" · "+Math.round(distance)+" m";
        if(bearing.textContent!==hint)bearing.textContent=hint;
        bearing.hidden=false;
      }else{followed=undefined;bearing.hidden=true;}
    }
    const heat=panel("district-heat");heat.dataset.heat=String(state.heat);heat.textContent="Quilombo "+state.heat+"/5"+(state.heat?" "+"🩴".repeat(state.heat):"");
    const evt=panel("district-event");evt.dataset.event=state.event?.id??"";evt.textContent=state.event?.label??"";evt.hidden=!state.event;
    const saved=state.discoveries[self]??[];const fresh=saved.filter(id=>!book.solved.includes(id));
    if(fresh.length){book.solved.push(...fresh);save();}
    const last=state.feed.at(-1),stamp=last?.seq+"-"+last?.text+"-"+state.feed.length;
    if(stamp!==feedKey){
      feedKey=stamp;const recent=state.feed.slice(-15),ids=new Set(recent.map(m=>String(m.seq)));
      for(const card of Array.from(feed.children))if(!ids.has((card as HTMLElement).dataset.seq??""))card.remove();
      for(const message of recent)if(!feed.querySelector('[data-seq="'+message.seq+'"]'))feed.prepend(line(message));
      panel("phone-preview").textContent=last?last.author+" · "+last.text:"";
    }
  }
  renderBook();return {note,update};
}



