import type { Face } from "./protocol";
export interface Signal {
  to:string;
  description?:{type:"offer"|"answer";sdp:string};
  candidate?:{candidate:string;sdpMid?:string|null;sdpMLineIndex?:number|null;usernameFragment?:string|null};
}
export interface IceServer { urls:string|string[];username?:string;credential?:string }
export interface VoiceTransport {
  start(deviceId?:string):Promise<void>;
  setMuted(value:boolean):void;
  close():void;
}
export function quantizeFace(face:Face):Face {
  const q=(n:number)=>Math.round(n*63)/63;
  return {...(face.cross===undefined?{}:{cross:q(face.cross)}),...(face.brow===undefined?{}:{brow:q(face.brow)}),gazeX:q(face.gazeX),gazeY:q(face.gazeY),mouth:q(face.mouth),emotion:face.emotion};
}


