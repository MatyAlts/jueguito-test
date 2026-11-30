import { furnishItem } from "./furniture";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { ActorState, PropState, Snapshot } from "../../../packages/shared/src/protocol";
import type {SocialEvent} from "../../../packages/shared/src/social";
import { createAvatar } from "./avatar";

export const propNames = { brick: "ladrillo", bucket: "balde", ball: "pelota" };

export function createPopulation(scene: T.Scene) {
  const avatars = new Map<string, ReturnType<typeof createAvatar>>();
  const loose = new Map<string,T.Mesh>();
  const furniture=new Map<string,T.Mesh>();
  const materials = {
    brick: new T.MeshStandardMaterial({color:0xb45135}),
    bucket: new T.MeshStandardMaterial({color:0x439f9b,metalness:.28}),
    ball: new T.MeshStandardMaterial({color:0xf3b63e,flatShading:true}),
  };
  const shapes = {
    brick: new RoundedBoxGeometry(.65,.38,.4,1,.06),
    bucket: new T.CylinderGeometry(.34,.24,.58,12),
    ball: new T.IcosahedronGeometry(.36,1),
  };
  const parcelColors:Record<string,number>={cemento:0x9c9e97,ladrillos:0xb45135,madera:0xa8794b,tejas:0xc87847,caños:0x78a298,cables:0x5c6467,pintura:0xc689a3};
  const parcels = Object.fromEntries(Object.entries(parcelColors).map(([key,color])=>[key,new T.MeshStandardMaterial({color})]));
  function update(state: Snapshot, local: ActorState, selfie: boolean, seconds: number) {
    for (const [id,avatar] of avatars) {
      if (!state.actors.some(actor => actor.id === id)) {
        scene.remove(avatar.root); avatar.dispose(); avatars.delete(id);
      }
    }
    for (const remote of state.actors) {
      const actor = remote.id === local.id ? local : remote;
      let avatar = avatars.get(actor.id);
      if (!avatar) {
        avatar = createAvatar(actor.name,actor.team,actor.character,actor.outfit);
        scene.add(avatar.root); avatars.set(actor.id,avatar);
      }
      avatar.root.position.copy(actor.position);
      avatar.root.rotation.y = actor.yaw;
      avatar.root.visible = actor.id !== local.id || selfie;
      avatar.update(actor,state.tick,seconds);
    }
    for (const [id,mesh] of loose) {
      if (!state.props.some(prop => prop.id === id)) {
        scene.remove(mesh); loose.delete(id);
      }
    }
    for (const prop of state.props) {
      let mesh = loose.get(prop.id);
      if (!mesh) {
        mesh = new T.Mesh(shapes[prop.kind],materials[prop.kind]);
        if(prop.item){
          const template=furniture.get(prop.item);
          if(template)mesh=template.clone();
          else{furnishItem(mesh,prop.item);furniture.set(prop.item,new T.Mesh(mesh.geometry,mesh.material));}
        }
        scene.add(mesh); loose.set(prop.id,mesh);
      }
      if(prop.material) mesh.material=parcels[prop.material.toLowerCase()]??materials.brick;
      mesh.position.copy(prop.position);
      mesh.quaternion.copy(prop.rotation);
      if (prop.holder === local.id && !prop.item) {
        mesh.position.set(local.position.x-Math.sin(local.yaw)*.85+.3*Math.cos(local.yaw),
          local.position.y+1.1, local.position.z-Math.cos(local.yaw)*.85-.3*Math.sin(local.yaw));
      }
    }
  }
  function closest(local: ActorState, props: PropState[]) {
    const hand = { x:local.position.x-1.1*Math.sin(local.yaw), y:local.position.y+1.17, z:local.position.z-1.1*Math.cos(local.yaw) };
    return props.filter(prop => !prop.holder || (prop.item && !prop.partner && prop.holder!==local.id)).map(prop => ({
      prop, distance: Math.hypot(prop.position.x-hand.x,prop.position.y-hand.y,prop.position.z-hand.z)
    })).sort((a,b) => a.distance-b.distance)[0];
  }
  function dispose() {
    for (const avatar of avatars.values()) { scene.remove(avatar.root); avatar.dispose(); }
    for (const prop of loose.values()) scene.remove(prop);
    for (const material of Object.values(materials)) material.dispose();
    for (const shape of Object.values(shapes)) shape.dispose();
    for (const material of Object.values(parcels)) material.dispose();
    for(const template of furniture.values()){
      template.geometry.dispose();
      for(const material of Array.isArray(template.material)?template.material:[template.material])material.dispose();
    }
  }
  function signal(event:SocialEvent){avatars.get(event.actorId)?.signal(event.kind,performance.now()/1000);}
  return { update, closest, dispose, signal };
}








