import { furnishItem } from "./furniture";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { ActorState, PropState, Snapshot } from "../../../packages/shared/src/protocol";
import type {SocialEvent} from "../../../packages/shared/src/social";
import { createAvatar } from "./avatar";
import { createPropMotion } from "./prop-motion";
import { nextBaseStage } from "../../../packages/shared/src/content/building";

export const propNames = { brick: "ladrillo", bucket: "balde", ball: "pelota" };

export function createPopulation(scene: T.Scene, calm: () => boolean = () => false) {
  const motion = createPropMotion();
  const tilt = new T.Quaternion(), forward = new T.Vector3(0,0,1);
  const halo = new T.Mesh(new T.TorusGeometry(.55,.04,6,24), new T.MeshBasicMaterial({color:0xffd15a}));
  halo.rotation.x = Math.PI/2; halo.visible = false; scene.add(halo);
  // Aros bajo los materiales propios que pide la etapa actual.
  const wantedShape = new T.TorusGeometry(.5,.035,6,32);
  const wanted = Array.from({length:4},() => {
    const ring = new T.Mesh(wantedShape, halo.material);
    ring.rotation.x = Math.PI/2; ring.visible = false; scene.add(ring); return ring;
  });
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
        scene.remove(mesh); loose.delete(id); motion.forget(id);
      }
    }
    const empty = !state.props.some(prop => prop.holder === local.id) && !state.shop?.cargo[local.id];
    const near = empty ? closest(local,state.props) : undefined;
    const focus = near && near.distance < 1.7 ? near.prop.id : undefined;
    halo.visible = false;
    for (const ring of wanted) ring.visible = false;
    const house = state.match?.houses.find(h => h.team === local.team);
    const need = empty && house ? nextBaseStage(house.built)?.material : undefined;
    let marked = 0;
    for (const prop of state.props) {
      if (need && prop.material === need && !prop.holder && prop.id !== focus && marked < wanted.length
        && prop.id.startsWith("material-" + local.team + "-")) {
        const ring = wanted[marked++];
        ring.visible = true; ring.position.set(prop.position.x,Math.max(.18,prop.position.y-.2),prop.position.z);
      }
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
      const target = prop.holder === local.id && !prop.item ? {
        x: local.position.x-Math.sin(local.yaw)*.85+.3*Math.cos(local.yaw),
        y: local.position.y+1.1, z: local.position.z-Math.cos(local.yaw)*.85-.3*Math.sin(local.yaw),
      } : prop.position;
      const carrier = prop.holder === local.id ? local : state.actors.find(actor => actor.id === prop.holder);
      const pose = motion.pose(prop.id, {target, holder: prop.holder, floats: Boolean(prop.material), focused: prop.id === focus,
        holderSpeed: carrier ? Math.hypot(carrier.velocity.x,carrier.velocity.z) : 0}, seconds, calm());
      // Los paquetes sueltos se agrandan para verlos de lejos (solo la imagen, no la física).
      const size = prop.material && !prop.holder ? 1.7 : 1;
      mesh.position.set(pose.x,pose.y+(size-1)*.19,pose.z);
      mesh.scale.set(pose.sx*size,pose.sy*size,pose.sz*size);
      mesh.quaternion.copy(prop.rotation);
      if (pose.tilt) mesh.quaternion.multiply(tilt.setFromAxisAngle(forward,pose.tilt));
      if (prop.id === focus) { halo.visible = true; halo.position.set(target.x,Math.max(.18,target.y-.2),target.z); }
    }
  }
  function closest(local: ActorState, props: PropState[]) {
    const hand = { x:local.position.x-1.1*Math.sin(local.yaw), y:local.position.y+1.17, z:local.position.z-1.1*Math.cos(local.yaw) };
    return props.filter(prop => !prop.holder || (prop.item && !prop.partner && prop.holder!==local.id)).map(prop => ({
      prop, distance: Math.hypot(prop.position.x-hand.x,prop.position.y-hand.y,prop.position.z-hand.z)
    })).sort((a,b) => a.distance-b.distance)[0];
  }
  function dispose() {
    scene.remove(halo,...wanted); halo.geometry.dispose(); wantedShape.dispose(); halo.material.dispose();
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








