import * as T from "three";
import type {SocialEvent} from "../../../packages/shared/src/social";

export function createSocialCues(scene:T.Scene,volume=()=>1){
  const feed=document.getElementById("social-feed")!;
  const flags=new Map<string,{mesh:T.Group;expires:number}>();
  const ring=new T.TorusGeometry(.43,.055,6,28), arrow=new T.ConeGeometry(.15,.36,5);
  const materials=[0x31b4ab,0xff8767,0xad93d6,0xffc55d].map(color=>new T.MeshBasicMaterial({color}));
  let audio:AudioContext|undefined;
  function unlock(){audio??=new AudioContext();if(audio.state==="suspended")void audio.resume().catch(()=>{});}
  function vocal(event:SocialEvent){
    if(volume()<=0||!audio||audio.state!=="running"||!["cry","laugh","gesture"].includes(event.kind))return;
    const ctx=audio,n=event.character,cry=event.kind==="cry",laugh=event.kind==="laugh";
    const count=cry?2:laugh?3+(n%2):2;
    const base=[129,217,184,247,156,112,211,167][n]??150;
    for(let i=0;i<count;i++){
      const osc=ctx.createOscillator(),gain=ctx.createGain(),formant=ctx.createBiquadFilter();
      const start=ctx.currentTime+i*(cry?.18:laugh?.12:.15),length=cry?.22:laugh?.095:.13;
      osc.type=n%3===0?"sawtooth":"triangle";formant.type="lowpass";formant.frequency.value=720+n*95;
      osc.frequency.setValueAtTime(base*(cry?1.5:laugh?1.05:.82)*(1+.15*(i%2)),start);
      osc.frequency.exponentialRampToValueAtTime(base*(cry?.72:laugh?.84:1.12),start+length);
      gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.07*volume(),start+.016);
      gain.gain.exponentialRampToValueAtTime(.0001,start+length);
      osc.connect(formant);formant.connect(gain);gain.connect(ctx.destination);
      osc.start(start);osc.stop(start+length+.015);osc.onended=()=>{osc.disconnect();formant.disconnect();gain.disconnect();};
    }
  }
  function receive(event:SocialEvent){
    const now=performance.now(),row=document.createElement("div");
    row.textContent=event.name+" · "+event.text;
    Object.assign(row.dataset,{kind:event.kind,x:String(event.position.x),y:String(event.position.y),z:String(event.position.z),expires:String(now+4700)});
    feed.prepend(row);while(feed.children.length>5)feed.lastElementChild!.remove();feed.hidden=false;
    if(event.kind==="ping"||event.kind==="help"||event.kind==="material"){
      flags.get(event.actorId)?.mesh.removeFromParent();
      const g=new T.Group(),material=materials[event.team%4];
      const halo=new T.Mesh(ring,material),tip=new T.Mesh(arrow,material);halo.rotation.x=Math.PI/2;tip.rotation.z=Math.PI;
      tip.position.y=.55;g.add(halo,tip);g.position.copy(event.position);g.position.y+=.47;scene.add(g);
      flags.set(event.actorId,{mesh:g,expires:now+4700});
    }
    vocal(event);
  }
  function update(now:number){
    for(const [id,flag] of flags){
      if(now>flag.expires){flag.mesh.removeFromParent();flags.delete(id);continue;}
      flag.mesh.children[1].position.y=.54+.17*Math.sin(now*.008);
    }
    for(const child of Array.from(feed.children) as HTMLElement[])if(now>Number(child.dataset.expires))child.remove();
    feed.hidden=!feed.children.length;
  }
  function dispose(){if(audio){void audio.close();audio=undefined;}for(const f of flags.values())f.mesh.removeFromParent();flags.clear();}
  return {receive,update,unlock,dispose};
}
