import RAPIER from "@dimforge/rapier3d-compat";
import type { PropState,Vec3 } from "./protocol.js";
import { neighborhoodItems,type NeighborhoodItem } from "./content/props.js";
import { neighborhoodSolids } from "./content/movement.js";

export interface PropBody {
  item?: NeighborhoodItem;
  partner?:string;
  battery?:number;
  body: RAPIER.RigidBody;
  kind: PropState["kind"];
  holder: string | null;
  thrownBy: string | null;
  activeUntil: number;
  material?: string;
  depot?: Vec3;
}

export function createPhysicsFixtures(world:RAPIER.World,objects:Map<string,PropBody>) {
    const wall = (x: number, y: number, z: number, w: number, h: number, d: number) =>
      world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
    for (const s of neighborhoodSolids) wall(s.x,s.y,s.z,s.width,s.height,s.depth);
    for (const x of [-15,15]) for (const z of [-14,14]) wall(x-1,.5,z-5.6,10.4,1,.24);
    for (let i=0;i<32;i++) {
      const angle=i*2.4, r=25+(i%7)*2;
      world.createCollider(RAPIER.ColliderDesc.cylinder(1.6,0.32)
        .setTranslation(Math.sin(angle)*r,1.6,Math.cos(angle)*r));
    }
    for(const [id,item] of Object.entries(neighborhoodItems)){
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(item.x,item.h/2+.02,item.z).setCcdEnabled(true));
      world.createCollider(RAPIER.ColliderDesc.cuboid(item.w/2,item.h/2,item.d/2)
        .setMass(item.heavy?12:7).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),body);
      objects.set(id,{item:id as NeighborhoodItem,battery:id==="walkie"?1:undefined,kind:"brick",body,holder:null,thrownBy:null,activeUntil:0});
    }
    const kinds = ["brick","bucket","ball"] as const;
    for (let i=0;i<8;i++) {
      const kind=kinds[i%kinds.length], x=[0,3,-3,6][i%4], z=i<4?6.5:12.5;
      const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x,0.4,z).setCcdEnabled(true));
      const collider=kind==="brick"?RAPIER.ColliderDesc.cuboid(.34,.16,.2):
        kind==="bucket"?RAPIER.ColliderDesc.cylinder(.25,.24):RAPIER.ColliderDesc.ball(.29);
      world.createCollider(collider.setMass(1.5).setRestitution(kind==="ball"?.65:.15)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),body);
      objects.set(kind+"-"+i,{body,kind,holder:null,thrownBy:null,activeUntil:0});
    }
}

