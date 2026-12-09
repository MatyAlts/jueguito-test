import { expect,it } from "vitest";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import type { InputIntent } from "../../packages/shared/src/protocol";
const input:InputIntent={sequence:1,action:"none",strafe:0,forward:0,sprint:false,jump:false,yaw:0,
  face:{emotion:0,mouth:0,gazeX:0,gazeY:0}};
it("two carriers share a beam and travel faster than a solo carrier",async()=>{
  const world=await NeighborhoodPhysics.create();
  try {
    world.addActor("a",{x:-15,y:0,z:15});
    for(let i=0;i<12;i++)world.step();
    world.setIntent("a",{...input,action:"grab"});world.step();
    expect(world.props().find(p=>p.item==="beam")?.holder).toBe("a");
    // Se mide ya lanzado: el vecino acelera en unos pocos tics.
    for(let i=0;i<8;i++){world.setIntent("a",{...input,strafe:1});world.step();}
    const alone=world.actor("a")!.velocity.x;
    const beam=world.props().find(p=>p.item==="beam")!;
    world.addActor("b",{x:beam.position.x+.73,y:0,z:beam.position.z+1});
    world.setIntent("b",{...input,action:"grab"});world.step();
    expect(world.props().find(p=>p.item==="beam")?.partner).toBe("b");
    for(let i=0;i<8;i++){world.setIntent("b",{...input,strafe:1});world.setIntent("a",{...input,strafe:1});world.step();}
    expect(world.actor("a")!.velocity.x).toBeGreaterThan(alone*2);
    world.removeActor("a");
    expect(world.props().find(p=>p.item==="beam")?.holder).toBe("b");
  } finally {world.dispose();}
});

