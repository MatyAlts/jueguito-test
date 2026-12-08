import * as T from "three";
import { deliveryOffsets, deliveryReach, inDeliveryZone, requestedMaterial } from "../../../packages/shared/src/content/delivery";
import type { NeighborhoodLayout } from "../../../packages/shared/src/layout";
import type { ActorState, Snapshot } from "../../../packages/shared/src/protocol";
import { houseColors } from "./plots";

/** Marca en el piso de tu parcela dónde se coloca; se enciende cuando llevás el material que pide. */
export function createDeliveryZone(scene: T.Scene) {
  const half = deliveryOffsets[deliveryOffsets.length - 1];
  const shape = new T.Shape();
  shape.absarc(half, 0, deliveryReach, -Math.PI / 2, Math.PI / 2);
  shape.absarc(-half, 0, deliveryReach, Math.PI / 2, Math.PI * 1.5);
  const geometry = new T.ShapeGeometry(shape, 24).rotateX(-Math.PI / 2);
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const zone = new T.Mesh(geometry, material);
  const edgeGeometry = new T.BufferGeometry().setFromPoints(shape.getPoints(24).map(p => new T.Vector3(p.x, .01, -p.y)));
  const edgeMaterial = new T.LineBasicMaterial();
  zone.add(new T.LineLoop(edgeGeometry, edgeMaterial));
  zone.visible = false; scene.add(zone);

  function frame(snapshot: Snapshot, local: ActorState, layout: NeighborhoodLayout, seconds: number, calm: boolean) {
    const house = snapshot.match && snapshot.match.phase !== "lobby" && snapshot.match.phase !== "appraisal"
      ? snapshot.match.houses.find(h => h.team === local.team) : undefined;
    zone.visible = Boolean(house);
    if (!house) return;
    const at = layout.site(local.team);
    zone.position.set(at.x, .07, at.z);
    zone.rotation.y = layout.plot(local.team).rotation * Math.PI / 2;
    const ready = snapshot.props.some(p => p.holder === local.id && p.material === requestedMaterial(house.built));
    const pulse = calm || !ready ? 0 : Math.sin(seconds * 5) * .12;
    material.color.setHex(ready ? 0xffd15a : houseColors[local.team]);
    material.opacity = ready ? (inDeliveryZone(layout, local.team, local.position) ? .75 : .5) + pulse : .22;
    edgeMaterial.color.setHex(ready ? 0xfff3c4 : houseColors[local.team]);
  }
  return { frame, dispose() { scene.remove(zone); geometry.dispose(); material.dispose(); edgeGeometry.dispose(); edgeMaterial.dispose(); } };
}
