import * as T from "three";
import { stations } from "../../../packages/shared/src/content/shop";
import type { ShopState } from "../../../packages/shared/src/protocol";

export function createBetGames(scene:T.Scene,model:(sku:string)=>T.Mesh){
  const games=new Map<string,T.Object3D[]>();
  for(const s of stations.filter(s=>s.kind==="bet")){
    const pieces:T.Object3D[]=[];
    if(s.sku==="chickens"){
      for(let i=0;i<2;i++){const bird=model("goose");bird.scale.setScalar(.35);bird.position.set(s.x+.12*i,.94,s.z);pieces.push(bird);}
    } else if(s.sku==="sausage"){
      const wheel=model("pizza");wheel.scale.setScalar(.96);wheel.position.set(s.x,.95,s.z);pieces.push(wheel);
      const marker=new T.Mesh(new T.ConeGeometry(.035,.1,4),new T.MeshStandardMaterial({color:0xeff3ce}));
      marker.position.set(s.x,.99,s.z+.23);scene.add(marker);
    } else if(s.sku==="chori"){
      for(let i=0;i<3;i++){
        const reel=new T.Mesh(new T.CylinderGeometry(.11,.11,.14,8),new T.MeshStandardMaterial({color:[0xeeb657,0xb86341,0xe7d5b7][i],flatShading:true}));
        reel.position.set(s.x-.18+i*.18,1,s.z);reel.rotation.z=Math.PI/2;pieces.push(reel);
      }
    } else {
      const flag=model("sign");flag.position.set(s.x,.92,s.z);flag.scale.setScalar(.63);pieces.push(flag);
    }
    games.set(s.sku,pieces);scene.add(...pieces);
  }
  let sequence=-1,start=-1;
  return (result:ShopState["betResult"],now:number)=>{
    if(!result)return;
    if(result.seq!==sequence){sequence=result.seq;start=now;}
    const t=Math.min((now-start)/2100,1), pieces=games.get(result.id);
    if(!pieces)return;
    const station=stations.find(s=>s.kind==="bet"&&s.sku===result.id)!;
    pieces.forEach((piece,i)=>{
      const w=result.won?1:-1, anim=Math.sin(t*Math.PI);
      if(result.id==="chickens"){
        piece.position.z=station.z-.22+t*(i===Number(result.won)?.43:.29);
        piece.position.y=.94+Math.abs(Math.sin(t*26+i))*.07*anim;
      }
      if(result.id==="sausage")piece.rotation.y=w*Math.PI*(1-(1-t)**3)*7.4;
      if(result.id==="chori")piece.rotation.x=(1-(1-t)**2)*Math.PI*(12+i*.45+w*.65);
    });
  };
}
