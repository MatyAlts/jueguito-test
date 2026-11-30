import {defaultLayout} from "../mapped-layer";
import type {Room} from "@colyseus/sdk";
import type {IceServer,Signal,VoiceTransport} from "../../../../packages/shared/src/media";
import type {ActorState,Snapshot} from "../../../../packages/shared/src/protocol";
import {voicePath} from "./acoustics";

export interface PeerMeter {
  connection:string; input:number;output:number; distance:number;occluded:boolean;mouth:number;mode:string;
}
interface Channel {
  pc:RTCPeerConnection; sender?:RTCRtpSender; remote?:MediaStreamAudioSourceNode; audio?:HTMLAudioElement;
  input?:AnalyserNode; output?:AnalyserNode; panner?:PannerNode; gain?:GainNode; filter?:BiquadFilterNode;
  pitch?:AudioWorkletNode; candidates:RTCIceCandidateInit[]; sendTrack:MediaStreamTrack|null; volume:number;
}
type Relay=Omit<Signal,"to">&{from:string};
function meter(context:AudioContext) {
  const node=context.createAnalyser();node.fftSize=512;return node;
}
const samples=new Float32Array(512);
function rms(node?:AnalyserNode) {
  if(!node)return 0;node.getFloatTimeDomainData(samples);let sum=0;
  for(const value of samples)sum+=value*value;
  return Math.sqrt(sum/samples.length);
}
export class MeshVoice implements VoiceTransport {
  private context?:AudioContext;
  private source?:MediaStreamAudioSourceNode;
  private stream?:MediaStream;
  private localMeter?:AnalyserNode;
  private ice?:IceServer[];
  private muted=false;
  private epoch=0;
  private readonly peers=new Map<string,Channel>();
  private readonly pending:Relay[]=[];
  private readonly queue=new Map<string,Promise<void>>();
  private readonly volumes=new Map<string,number>();
  private pitchReady=false;
  private enabled=false;
  private suspended=false;
  private generation=0;
  readonly stats:{input:number;mouth:number;peers:Record<string,PeerMeter>}={input:0,mouth:0,peers:{}};

  constructor(private readonly room:Room,private readonly warning:(text:string)=>void,private readonly layout=defaultLayout) {
    room.onMessage<{peers:string[];iceServers:IceServer[]}>("voice-peers",message=>{
      if(!this.enabled||this.suspended)return;
      this.ice=message.iceServers;
      for(const id of message.peers)this.add(id);
      for(const signal of this.pending.splice(0))this.receive(signal);
    });
    room.onMessage<{id:string;active:boolean}>("voice-peer",msg=>{
      if(!this.enabled||this.suspended)return;
      if(msg.active && this.ice)this.add(msg.id);else if(!msg.active)this.remove(msg.id);
    });
    room.onMessage<Relay>("voice-signal",msg=>{
      if(!this.enabled||this.suspended)return;
      if(this.ice)this.receive(msg);else this.pending.push(msg);
    });
  }
  get active(){return this.enabled;}
  get isMuted(){return this.muted;}
  async start(deviceId?:string) {
    if(!navigator.mediaDevices?.getUserMedia)throw Error("El micrófono necesita HTTPS o localhost.");
    const request=++this.epoch;
    const ctx=this.context??new AudioContext();
    this.context=ctx;
    const resumed=ctx.resume();
    let stream:MediaStream|undefined;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{
        deviceId:deviceId?{exact:deviceId}:undefined,echoCancellation:true,noiseSuppression:true,autoGainControl:false
      },video:false});
      await resumed;
      if(request!==this.epoch){stream.getTracks().forEach(t=>t.stop());return;}
      if(!this.pitchReady&&ctx.audioWorklet){
        try{await ctx.audioWorklet.addModule(new URL("./helium.worklet.js",import.meta.url));this.pitchReady=true;}
        catch{this.warning("Tu navegador no pudo cargar el efecto de helio.");}
      }
      if(request!==this.epoch){stream.getTracks().forEach(t=>t.stop());return;}
      this.stream?.getTracks().forEach(t=>t.stop());this.source?.disconnect();this.localMeter?.disconnect();
      this.stream=stream;this.localMeter=meter(ctx);this.source=ctx.createMediaStreamSource(stream);this.source.connect(this.localMeter);
      this.setMuted(this.muted);
      if(!this.enabled){this.enabled=true;if(!this.suspended)this.room.send("voice-join",{});}
    }catch(error){
      stream?.getTracks().forEach(t=>t.stop());
      if(!this.enabled&&this.context===ctx){this.context=undefined;void ctx.close();}
      throw error;
    }
  }
  setMuted(value:boolean){this.muted=value;for(const track of this.stream?.getAudioTracks()??[])track.enabled=!value&&!this.suspended;}
  setVolume(id:string,value:number){this.volumes.set(id,value);const channel=this.peers.get(id);if(channel)channel.volume=value;}
  private add(id:string) {
    if(id===this.room.sessionId||!this.ice||!this.enabled||this.suspended)return;
    const existing=this.peers.get(id);if(existing)return existing;
    const pc=new RTCPeerConnection({iceServers:this.ice});
    const initiator=this.room.sessionId<id;
    const channel:Channel={pc,sender:initiator?pc.addTransceiver("audio",{direction:"sendrecv"}).sender:undefined,candidates:[],
      sendTrack:null,volume:this.volumes.get(id)??1};
    this.peers.set(id,channel);
    pc.onicecandidate=({candidate})=>{if(candidate&&this.enabled)this.room.send("voice-signal",{to:id,candidate:candidate.toJSON()});};
    pc.ontrack=({track})=>{if(track.kind==="audio")this.wire(channel,track);};
    if(initiator){
      void (async()=>{
        const offer=await pc.createOffer();await pc.setLocalDescription(offer);
        if(this.peers.get(id)===channel)this.room.send("voice-signal",{to:id,description:pc.localDescription!.toJSON()});
      })().catch(()=>this.warning("Falló el enlace de voz con un vecino."));
    }
    return channel;
  }
  private receive(message:Relay){
    const id=message.from,generation=this.generation;
    const job=(this.queue.get(id)??Promise.resolve()).then(async()=>{
      if(generation!==this.generation)return;
      const peer=this.add(id);if(!peer)return;
      if(message.description){
        await peer.pc.setRemoteDescription(message.description);
        for(const ice of peer.candidates.splice(0))await peer.pc.addIceCandidate(ice);
        if(message.description.type==="offer"){
          const audio=peer.pc.getTransceivers().find(t=>t.receiver.track.kind==="audio");
          if(!audio)throw Error("Missing audio transceiver");
          audio.direction="sendrecv";peer.sender=audio.sender;
          const answer=await peer.pc.createAnswer();await peer.pc.setLocalDescription(answer);
          if(this.peers.get(id)===peer)this.room.send("voice-signal",{to:id,description:peer.pc.localDescription!.toJSON()});
        }
      }else if(message.candidate){
        if(peer.pc.remoteDescription)await peer.pc.addIceCandidate(message.candidate);
        else peer.candidates.push(message.candidate);
      }
    }).catch(()=>{if(this.enabled)this.warning("Se interrumpió una conexión de voz.");});
    this.queue.set(id,job);
  }
  private wire(peer:Channel,track:MediaStreamTrack) {
    const ctx=this.context;if(!ctx)return;
    const stream=new MediaStream([track]),audio=new Audio();
    audio.autoplay=true;audio.muted=true;audio.srcObject=stream;void audio.play().catch(()=>{});
    const source=ctx.createMediaStreamSource(stream),input=meter(ctx),output=meter(ctx);
    const filter=ctx.createBiquadFilter();filter.type="lowpass";
    const pan=ctx.createPanner();pan.panningModel="HRTF";pan.distanceModel="inverse";pan.maxDistance=60;pan.refDistance=2;
    const gain=ctx.createGain();gain.gain.value=0;
    const pitch=this.pitchReady?new AudioWorkletNode(ctx,"vecinos-helium",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]}):undefined;
    source.connect(input);if(pitch){input.connect(pitch);pitch.connect(filter);}else input.connect(filter);
    filter.connect(pan);pan.connect(gain);gain.connect(output);output.connect(ctx.destination);
    Object.assign(peer,{remote:source,audio,input,output,panner:pan,gain,filter,pitch});
  }
  frame(state:Snapshot,local:ActorState,volume=1){
    const ctx=this.context;if(!this.enabled||this.suspended||!ctx)return;
    const a=local.position,yaw=local.yaw,listener=ctx.listener;
    if(listener.positionX){
      listener.positionX.value=a.x;listener.positionY.value=a.y+1.5;listener.positionZ.value=a.z;
      listener.forwardX.value=-Math.sin(yaw);listener.forwardY.value=0;listener.forwardZ.value=-Math.cos(yaw);
    }else{listener.setPosition(a.x,a.y+1.5,a.z);listener.setOrientation(-Math.sin(yaw),0,-Math.cos(yaw),0,1,0);}
    const level=this.muted?0:rms(this.localMeter);
    this.stats.input=level;this.stats.mouth=Math.min(1,Math.max(0,(level-.003)*8));
    for(const [id,peer] of this.peers){
      const other=state.actors.find(p=>p.id===id);if(!other)continue;
      const charge=(who:string)=>state.props.find(p=>p.holder===who && (p.item as string)==="walkie")?.battery??0;
      const incoming=voicePath(state,other,local,charge(id),this.layout()),outgoing=voicePath(state,local,other,charge(local.id),this.layout());
      const track=outgoing.audible&&!this.muted?this.stream?.getAudioTracks()[0]??null:null;
      if(peer.sender&&peer.sendTrack!==track){
        peer.sendTrack=track;
        void peer.sender.replaceTrack(track).catch(()=>{if(peer.sendTrack===track)peer.sendTrack=null;});
      }
      if(peer.gain&&peer.filter&&peer.panner){
        peer.gain.gain.setTargetAtTime(incoming.gain*peer.volume*volume,ctx.currentTime,.025);
        peer.filter.frequency.setTargetAtTime(incoming.cutoff,ctx.currentTime,.03);
        const p=peer.panner;p.positionX.value=other.position.x;p.positionY.value=other.position.y+1.5;p.positionZ.value=other.position.z;
        p.refDistance=incoming.refDistance;
        const ratio=peer.pitch?.parameters.get("ratio");if(ratio)ratio.value=incoming.pitch;
      }
      this.stats.peers[id]={connection:peer.pc.connectionState,input:rms(peer.input),output:rms(peer.output),
        distance:incoming.distance,occluded:incoming.occluded,mouth:other.face.mouth,mode:incoming.mode};
    }
  }
  private remove(id:string){
    const p=this.peers.get(id);if(!p)return;
    p.pc.ontrack=null;p.pc.onicecandidate=null;p.pc.close();
    for(const node of [p.remote,p.input,p.output,p.panner,p.gain,p.filter,p.pitch])node?.disconnect();
    if(p.audio){p.audio.pause();p.audio.srcObject=null;}
    this.peers.delete(id);this.queue.delete(id);delete this.stats.peers[id];
  }
  suspend(){
    this.generation++;
    this.suspended=true;this.ice=undefined;this.pending.length=0;
    for(const track of this.stream?.getTracks()??[])track.enabled=false;
    for(const id of [...this.peers.keys()])this.remove(id);
    this.stats.mouth=0;this.stats.input=0;
  }
  reconnect(){
    if(!this.suspended)return;
    this.suspended=false;
    if(this.enabled){this.setMuted(this.muted);this.room.send("voice-join",{});}
  }
  close(){
    this.epoch++;this.generation++;
    if(this.enabled&&!this.suspended)this.room.send("voice-leave",{});
    this.enabled=false;this.ice=undefined;this.pitchReady=false;this.pending.length=0;
    for(const id of [...this.peers.keys()])this.remove(id);
    this.stream?.getTracks().forEach(t=>t.stop());this.stream=undefined;
    this.source?.disconnect();this.localMeter?.disconnect();this.localMeter=undefined;this.source=undefined;
    if(this.context){void this.context.close();this.context=undefined;}
    this.stats.input=0;this.stats.mouth=0;
  }
}



