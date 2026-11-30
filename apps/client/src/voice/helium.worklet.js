class HeliumPitch extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name:"ratio",defaultValue:1,minValue:1,maxValue:2,automationRate:"k-rate" }]; }
  constructor() { super();this.ring=new Float32Array(8192);this.write=0;this.phase=0; }
  read(delay) {
    const pos=this.write-delay,base=Math.floor(pos),frac=pos-base;
    return this.ring[base&8191]*(1-frac)+this.ring[(base+1)&8191]*frac;
  }
  process(inputs,outputs,params) {
    const input=inputs[0]?.[0],output=outputs[0]?.[0];if(!output)return true;
    const ratio=params.ratio[0],span=sampleRate*.04;
    for(let i=0;i<output.length;i++){
      const s=input?.[i]??0;this.ring[this.write]=s;
      if(ratio<1.005)output[i]=s;
      else{
        const other=(this.phase+.5)%1,weight=Math.sin(this.phase*Math.PI)**2;
        output[i]=this.read(2+(1-this.phase)*span)*weight+this.read(2+(1-other)*span)*(1-weight);
        this.phase=(this.phase+(ratio-1)/span)%1;
      }
      this.write=(this.write+1)&8191;
    }
    return true;
  }
}
registerProcessor("vecinos-helium",HeliumPitch);
