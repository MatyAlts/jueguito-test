import type { IceServer,Signal } from "../../../packages/shared/src/media.js";

export function iceConfiguration(env:NodeJS.ProcessEnv):IceServer[] {
  const result:IceServer[]=[];
  const urls=(value?:string)=>value?.split(",").map(s=>s.trim()).filter(Boolean)??[];
  const stun=urls(env.STUN_URLS).filter(url=>/^stuns?:/i.test(url));
  if(stun.length) result.push({urls:stun});
  const turn=urls(env.TURN_URLS).filter(url=>/^turns?:/i.test(url));
  if(turn.length && env.TURN_USERNAME && env.TURN_CREDENTIAL)
    result.push({urls:turn,username:env.TURN_USERNAME,credential:env.TURN_CREDENTIAL});
  return result;
}
export function parseSignal(raw:unknown):Signal|undefined {
  if(!raw || typeof raw!=="object" || Array.isArray(raw)) return;
  const v=raw as Record<string,unknown>;
  if(Object.keys(v).length!==2 || typeof v.to!=="string" || v.to.length>64) return;
  if(v.description && typeof v.description==="object") {
    const {type,sdp}=v.description as Record<string,unknown>;
    if((type!=="offer" && type!=="answer") || typeof sdp!=="string" || sdp.length>7600
      || !/^m=audio /m.test(sdp) || /^m=(video|application) /m.test(sdp))return;
    return {to:v.to,description:{type,sdp}};
  }
  if(v.candidate && typeof v.candidate==="object"){
    const c=v.candidate as Record<string,unknown>;
    if(typeof c.candidate!=="string" || c.candidate.length>1536 || !/^candidate:/.test(c.candidate))return;
    if(c.sdpMid!=null && (typeof c.sdpMid!=="string" || c.sdpMid.length>32))return;
    if(c.sdpMLineIndex!=null && (!Number.isInteger(c.sdpMLineIndex) || Number(c.sdpMLineIndex)<0))return;
    return {to:v.to,candidate:{candidate:c.candidate,sdpMid:c.sdpMid as string|undefined,sdpMLineIndex:c.sdpMLineIndex as number|undefined}};
  }
}

export class VoiceSignaling {
  private readonly participants=new Set<string>();
  constructor(private readonly send:(id:string,kind:string,payload:object)=>void,
    private readonly config:IceServer[]) {}
  join(id:string){
    if(this.participants.has(id))return;
    this.send(id,"voice-peers",{peers:[...this.participants],iceServers:this.config});
    for(const other of this.participants)this.send(other,"voice-peer",{id,active:true});
    this.participants.add(id);
  }
  leave(id:string){
    if(!this.participants.delete(id))return;
    for(const other of this.participants)this.send(other,"voice-peer",{id,active:false});
  }
  relay(from:string,raw:unknown){
    const signal=parseSignal(raw);
    if(!signal || signal.to===from || !this.participants.has(from) || !this.participants.has(signal.to))return;
    const {to,...body}=signal;
    this.send(to,"voice-signal",{from,...body});
  }
}
