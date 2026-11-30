import type {Snapshot} from "../../../../packages/shared/src/protocol";
import type {Moment,RecordCard} from "./chronicle";
export interface Shot { moment:Moment; image:HTMLCanvasElement }
export function newspaper(state:Snapshot,shots:Shot[],cards:RecordCard[]) {
  const canvas=document.createElement("canvas");canvas.width=1120;canvas.height=1160;
  const c=canvas.getContext("2d")!;
  const ink="#233b34",red="#9c4532";
  c.fillStyle="#f5eed9";c.fillRect(0,0,canvas.width,canvas.height);
  const line=(y:number,thick:number)=>{c.fillStyle=ink;c.fillRect(52,y,1016,thick);};
  const text=(s:string,x:number,y:number,font:string,color=ink,max=1016)=>{
    c.font=font;c.fillStyle=color;c.fillText(s,x,y,max);
  };
  line(50,7);
  text("LA GACETA DE LAS CUATRO PARCELAS",52,85,"bold 19px system-ui",red);
  text("EDICIÓN "+(state.match?.round??1),912,85,"bold 19px system-ui");
  text("El Chisme del Barrio",52,168,"bold 98px Georgia");
  line(189,3);
  const winning=state.actors.filter(a=>a.team===state.match?.winner);
  const winners=winning.map(a=>a.name).join(" y ")||"Los vecinos";
  text(winners,52,258,"bold 65px Georgia");
  text("se quedaron con la tasación",52,319,"bold 57px Georgia");
  const photos=[...shots].sort((a,b)=>b.moment.rank-a.moment.rank||b.moment.at-a.moment.at);
  function photo(shot:Shot,x:number,y:number,w:number,h:number) {
    const frame=shot.image, ratio=Math.max(w/frame.width,h/frame.height);
    const sw=w/ratio,sh=h/ratio;
    c.drawImage(frame,(frame.width-sw)/2,(frame.height-sh)/2,sw,sh,x,y,w,h);
    text(shot.moment.title,x,y+h+29,"italic 22px Georgia",ink,w);
  }
  if(photos[0])photo(photos[0],52,350,1016,360);
  line(760,2);
  text("Los premios de la cuadra",52,812,"bold 41px Georgia");
  const honors=[
    {key:"distance",title:"Gastó más suela",unit:"m recorridos"},
    {key:"carries",title:"Flete de confianza",unit:"cargas levantadas"},
    {key:"falls",title:"Cató la vereda",unit:"porrazos"},
  ] as const;
  let y=864;
  for(const award of honors){
    const lead=[...cards].sort((a,b)=>b[award.key]-a[award.key]||a.name.localeCompare(b.name))[0];
    if(!lead || lead[award.key]<=0)continue;
    text(award.title,52,y,"bold 23px system-ui",red,480);
    text(lead.name+" · "+Math.round(lead[award.key])+" "+award.unit,52,y+31,"24px Georgia",ink,490);
    y+=78;
  }
  if(photos[1])photo(photos[1],584,806,484,200);
  line(1107,3);
  text("SÚPER TITO  •  Resultado oficial del inspector municipal",52,1138,"bold 18px system-ui");
  return canvas;
}
