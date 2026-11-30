import type {Bulletin} from "../../../../packages/shared/src/district";

function sticker(index:number) {
  const canvas=document.createElement("canvas");
  canvas.width=84;canvas.height=64;canvas.style.width="52px";
  const ctx=canvas.getContext("2d")!;
  ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#382a26";ctx.lineWidth=4;
  const kind=index%3;
  canvas.role="img";canvas.ariaLabel=["Ojota voladora","Mate con cara de susto","Ladrillo con moño"][kind];
  ctx.fillStyle=["#ef945d","#6eb492","#d88660"][kind];
  if(kind===0) {
    ctx.translate(39,32);ctx.rotate(-.58);
    ctx.beginPath();ctx.ellipse(0,0,17,28,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-13,4);ctx.lineTo(0,-14);ctx.lineTo(13,4);ctx.stroke();
  }else if(kind===1){
    ctx.beginPath();ctx.moveTo(44,24);ctx.lineTo(58,6);ctx.stroke();
    ctx.beginPath();ctx.ellipse(40,39,22,20,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    for(const x of [32,48]){ctx.fillStyle="#fff3d2";ctx.beginPath();ctx.arc(x,33,7,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#382a26";ctx.beginPath();ctx.arc(x+2,34,2,0,Math.PI*2);ctx.fill();}
    ctx.beginPath();ctx.ellipse(40,48,4,6,0,0,Math.PI*2);ctx.fill();
  }else {
    ctx.fillRect(9,25,63,27);ctx.strokeRect(9,25,63,27);
    ctx.fillStyle="#b7cf71";ctx.beginPath();ctx.moveTo(23,8);ctx.lineTo(52,27);ctx.lineTo(61,8);ctx.lineTo(28,25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(42,26);ctx.lineTo(42,51);ctx.stroke();
  }
  return canvas;
}

export function decorateBulletin(card:HTMLElement,message:Bulletin,volume=()=>1) {
  if(message.style==="sticker"){card.append(sticker(message.seq));return;}
  if(message.style!=="audio")return;
  const play=document.createElement("button");play.type="button";
  const seconds=8+message.seq%7;let playing:AudioContext|undefined,monitor:MutationObserver|undefined;
  const idle="▶ Escuchar · 0:"+String(seconds).padStart(2,"0");play.textContent=idle;
  play.onclick=async()=>{
    if(playing){const ctx=playing;playing=undefined;monitor?.disconnect();play.textContent=idle;await ctx.close();return;}
    const ctx=new AudioContext();playing=ctx;await ctx.resume();
    if(playing!==ctx)return;
    const voice=ctx.createOscillator(),tone=ctx.createBiquadFilter(),gain=ctx.createGain();
    voice.type="sawtooth";tone.type="bandpass";tone.Q.value=3;
    voice.connect(tone);tone.connect(gain);const output=ctx.createGain();output.gain.value=volume();gain.connect(output).connect(ctx.destination);
    const refresh=window.setInterval(()=>{if(ctx.state==="closed"){clearInterval(refresh);return;}output.gain.setTargetAtTime(volume(),ctx.currentTime,.07);},100);
    const start=ctx.currentTime+.025,end=start+seconds;gain.gain.value=0;
    for(let i=0,t=start;t<end-.22;i++,t+=i%9===0?.42:.18){
      voice.frequency.setValueAtTime(126+26*Math.sin(i*.84+message.seq),t);
      tone.frequency.setValueAtTime(690+340*Math.sin(i*2.1),t);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.07,t+.04);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.15);
    }
    const feed=card.parentElement;
    monitor=new MutationObserver(()=>{if(!card.isConnected && playing===ctx){playing=undefined;void ctx.close();monitor?.disconnect();}});
    if(feed)monitor.observe(feed,{childList:true});
    play.textContent="■ Detener audio";voice.start(start);voice.stop(end);
    voice.onended=()=>{monitor?.disconnect();if(playing===ctx){playing=undefined;play.textContent=idle;void ctx.close();}};
  };
  card.append(play);
}
