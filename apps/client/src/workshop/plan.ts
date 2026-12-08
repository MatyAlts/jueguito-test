import type {BarrioMap,MapPiece} from "../../../../packages/shared/src/workshop";
import {symbols} from "./markup";
import {mapHalf} from "../../../../packages/shared/src/content/bounds";
const colors={plot:"#c89472",shop:"#528a70",depot:"#bb7957",spawn:"#54859b",resident:"#aa784d",secret:"#975877",wall:"#715f50",bench:"#8d724c",tree:"#678555",kiosk:"#b27552",lamp:"#bb8f3f"};
export function createPlan(canvas:HTMLCanvasElement){
  const g=canvas.getContext("2d")!;let radius=mapHalf+1,scale=canvas.width/(2*radius);
  const pixel=(n:number)=>canvas.width/2+n*scale;
  function draw(map:BarrioMap,selected:string){
    radius=Math.min(mapHalf+1,Math.max(22,...map.pieces.map(p=>Math.max(Math.abs(p.x),Math.abs(p.z))+5)));scale=canvas.width/(2*radius);
    const width=canvas.width;g.fillStyle="#f2e8cc";g.fillRect(0,0,width,width);
    for(let i=-50;i<=50;i+=5){
      g.strokeStyle=i===0?"#9baf99":"#c6c5ab";g.lineWidth=i===0?2:1;g.beginPath();g.moveTo(pixel(i),0);g.lineTo(pixel(i),width);g.moveTo(0,pixel(i));g.lineTo(width,pixel(i));g.stroke();
      if(i%10===0 && i!==0 && Math.abs(i)<radius-4){g.font="14px system-ui";g.fillStyle="#667262";g.textAlign="center";g.fillText(String(i),pixel(i),18);g.fillText(String(i),17,pixel(i));}
    }
    const pieces=[...map.pieces].sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
    for(const p of pieces){
      const x=pixel(p.x),z=pixel(p.z),s=p.scale*scale,focus=p.id===selected;
      g.save();g.translate(x,z);g.rotate(-p.rotation*Math.PI/2);
      const [w,h]=p.kind==="plot"?[9,6]:p.kind==="shop"?[10,7]:p.kind==="wall"?[4,.7]:[2.25,2.25];
      g.strokeStyle=focus?"#aa432c":"#fffae6";g.fillStyle=colors[p.kind];g.lineWidth=focus?4:1.6;
      g.beginPath();g.roundRect(-w*s/2,-h*s/2,w*s,h*s,Math.min(5,h*s/3));g.fill();g.stroke();
      g.fillStyle="#fff8dd";g.textAlign="center";g.textBaseline="middle";g.font="bold "+Math.max(13,Math.min(23,s*1.7))+"px system-ui";
      if(p.kind!=="wall")g.fillText(symbols[p.kind]+(p.team===undefined?"":p.team+1),0,0);
      g.restore();
      if(focus){g.font="bold 15px system-ui";const len=g.measureText(p.id).width+14;g.fillStyle="#284b3f";g.fillRect(x-len/2,z+15,len,22);g.fillStyle="#fff5d8";g.textAlign="center";g.fillText(p.id,x,z+31);}
    }
    g.fillStyle="#315645";g.textAlign="right";g.font="bold 16px system-ui";g.fillText("N ↑",width-13,22);
  }
  function point(event:PointerEvent){
    const rect=canvas.getBoundingClientRect();
    return {x:Math.round(((event.clientX-rect.left)/rect.width*2*radius-radius)*2)/2,z:Math.round(((event.clientY-rect.top)/rect.height*2*radius-radius)*2)/2};
  }
  function hit(pieces:MapPiece[],at:{x:number;z:number}){
    return pieces.map(p=>({p,d:Math.hypot(p.x-at.x,p.z-at.z)})).filter(({p,d})=>d<Math.max(2,p.kind==="plot"||p.kind==="shop"?4*p.scale:1.6*p.scale)).sort((a,b)=>a.d-b.d)[0]?.p;
  }
  return {draw,point,hit};
}

