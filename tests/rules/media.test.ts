import {describe,it,expect} from "vitest";
import {iceConfiguration,parseSignal,VoiceSignaling} from "../../apps/server/src/voice";
import {quantizeFace} from "../../packages/shared/src/media";

describe("opt-in audio signaling",()=>{
  const offer={type:"offer",sdp:"v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n"};
  it("only relays between opted-in participants and replaces sender identity",()=>{
    const events:Array<[string,string,object]>=[];
    const hub=new VoiceSignaling((id,kind,p)=>events.push([id,kind,p]),[]);
    hub.join("a");hub.relay("a",{to:"b",description:offer});
    expect(events).toHaveLength(1);
    hub.join("b");hub.relay("a",{to:"b",description:offer});
    expect(events.at(-1)).toEqual(["b","voice-signal",{from:"a",description:offer}]);
    hub.leave("a");const count=events.length;
    hub.relay("b",{to:"a",description:offer});
    expect(events).toHaveLength(count);
  });
  it("rejects video, arbitrary channels and invalid signaling",()=>{
    for(const fragment of ["m=video 9 RTP/AVP 96","m=application 9 UDP/DTLS/SCTP webrtc-datachannel"])
      expect(parseSignal({to:"b",description:{type:"offer",sdp:offer.sdp+fragment}})).toBeUndefined();
    expect(parseSignal({to:"b",candidate:{candidate:42}})).toBeUndefined();
  });
  it("keeps TURN optional and never invents credentials",()=>{
    expect(iceConfiguration({})).toEqual([]);
    expect(iceConfiguration({STUN_URLS:"stun:localhost",TURN_URLS:"turn:localhost"})).toEqual([{urls:["stun:localhost"]}]);
  });
  it("quantizes the face without discarding webcam eyebrow movement",()=>{
    const result=quantizeFace({gazeX:.47,gazeY:-.19,mouth:.71,emotion:2,brow:.21});
    expect(result.brow).toBeCloseTo(.21,1);
    expect(result.gazeX*63).toBeCloseTo(Math.round(.47*63),7);
  });
});
