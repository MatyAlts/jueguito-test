import {expect,it} from "vitest";
import {NeighborhoodPhysics} from "../../packages/shared/src/physics";

it("reaches the corrugated roof from the street across three pallet stacks",async()=>{
  const physics=await NeighborhoodPhysics.create();
  try{
    physics.addActor("roofer",{x:19.65,y:0,z:3});
    let sequence=0;
    const step=(strafe:number,jump=false)=>{
      physics.setIntent("roofer",{sequence:sequence++,forward:0,strafe,yaw:0,sprint:false,jump,action:"none",
        face:{gazeX:0,gazeY:0,mouth:0,emotion:0}});
      physics.step();
    };
    for(let i=0;i<15;i++)step(0);
    for(const [landing,top] of [[21.7,.60],[23.7,1.26],[25.7,1.9],[27.7,2.49]]){
      // Como un jugador: mantiene el salto apretado durante la subida.
      step(1,true);
      for(let i=0;i<22 && physics.actor("roofer")!.position.x<landing;i++)step(1,i<8);
      for(let i=0;i<20;i++)step(0);
      const position=physics.actor("roofer")!.position;
      expect(position.x).toBeGreaterThan(landing-.3);
      expect(position.y).toBeCloseTo(top,1);
    }
  }finally{physics.dispose();}
});
