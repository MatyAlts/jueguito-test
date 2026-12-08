import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batchNeighborhood } from "./batch-neighborhood";

type Point = readonly [number, number, number];
const up = new T.Vector3(0, 1, 0);

/** Piezas de color que al final se funden en una sola malla (una llamada de dibujo). */
export function createKit() {
  const group = new T.Group();
  const materials = new Map<number, T.MeshStandardMaterial>();
  function add(geometry: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    let material = materials.get(color);
    if (!material) materials.set(color, material = new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z); group.add(mesh); return mesh;
  }
  /** Caja con los cantos suavizados. */
  const box = (w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, round = .02) =>
    // Los cantos finos no necesitan curva doble: ahorra la mayoría de los triángulos.
    add(new RoundedBoxGeometry(w, h, d, round > .03 ? 2 : 1, Math.min(round, w / 2.1, h / 2.1, d / 2.1)), color, x, y, z);
  const cylinder = (top: number, bottom: number, height: number, color: number, x = 0, y = 0, z = 0, sides = 18) =>
    add(new T.CylinderGeometry(top, bottom, height, sides), color, x, y, z);
  const ring = (radius: number, thick: number, color: number, x = 0, y = 0, z = 0) =>
    add(new T.TorusGeometry(radius, thick, 8, 28), color, x, y, z);
  const ball = (radius: number, color: number, x = 0, y = 0, z = 0) =>
    add(new T.SphereGeometry(radius, 16, 12), color, x, y, z);
  /** Caño recto entre dos puntos. */
  function rod(from: Point, to: Point, radius: number, color: number) {
    const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a);
    const mesh = cylinder(radius, radius, along.length(), color, 0, 0, 0, 10);
    mesh.position.copy(a).addScaledVector(along, .5);
    mesh.quaternion.setFromUnitVectors(up, along.normalize());
    return mesh;
  }
  function bake() {
    batchNeighborhood(group);
    return group.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  }
  return { box, cylinder, ring, ball, rod, add, bake };
}
export type Kit = ReturnType<typeof createKit>;
