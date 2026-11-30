import { writeFileSync } from "node:fs";

// An original, voiced synthetic vowel sequence, supplied to Chromium as a microphone device.
export function writeVoiceFixture(file:string) {
  const sampleRate=48000, length=sampleRate*4;
  const data=Buffer.alloc(44+length*2);
  data.write("RIFF");data.writeUInt32LE(36+length*2,4);data.write("WAVE",8);
  data.write("fmt ",12);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
  data.writeUInt32LE(sampleRate,24);data.writeUInt32LE(sampleRate*2,28);data.writeUInt16LE(2,32);
  data.writeUInt16LE(16,34);data.write("data",36);data.writeUInt32LE(length*2,40);
  let phase=0;
  for(let i=0;i<length;i++) {
    const t=i/sampleRate;
    phase+=2*Math.PI*(130+18*Math.sin(2*Math.PI*t))/sampleRate;
    const envelope=.55+.25*Math.sin(4*Math.PI*t)**2;
    const sample=envelope*(.42*Math.sin(phase)+.21*Math.sin(phase*5)+.18*Math.sin(phase*12)+.08*Math.sin(phase*19));
    data.writeInt16LE(Math.round(sample*32767),44+i*2);
  }
  writeFileSync(file,data);
}
