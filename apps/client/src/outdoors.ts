import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/** Agrega una pieza de color a la escena que después se funde con el barrio. */
export type Place = (geometry: T.BufferGeometry, color: number, x: number, y: number, z: number) => T.Mesh;
type Block = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) => T.Mesh;

const iron = 0x3e4f4a, bark = 0x7d5a3f;
const leaves = [[0x5f8a48, 0x719c52, 0x82aa5c], [0x4d7d57, 0x5d9065, 0x70a072]];
const rounded = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * .3);

export function addTree(place: Place, x: number, z: number, index: number, scale = 1) {
  const tones = leaves[index % 2], size = scale * (1 + index % 3 * .1);
  place(new T.CylinderGeometry(.2 * scale, .36 * scale, 2.9 * scale, 12), bark, x, 1.45 * scale, z);
  for (const turn of [0, 2.1, 4.2]) {
    const branch = place(new T.CylinderGeometry(.06 * scale, .12 * scale, 1.3 * scale, 8), bark,
      x + Math.sin(turn + index) * .4 * scale, 2.75 * scale, z + Math.cos(turn + index) * .4 * scale);
    branch.rotation.set(Math.cos(turn + index) * .7, 0, -Math.sin(turn + index) * .7);
  }
  // Copa de varios grupos de hojas en vez de una sola bola.
  const clumps = [[0, 4.35, 0, 1.35], [1.05, 3.55, .2, 1.05], [-.95, 3.6, -.35, 1.1], [.1, 3.4, 1, .95], [-.2, 3.7, -1.05, .9], [.35, 4.9, .25, .8]];
  for (const [i, [dx, y, dz, radius]] of clumps.entries()) {
    const clump = place(new T.IcosahedronGeometry(radius * size, 1), tones[(i + index) % 3], x + dx * size, y * scale, z + dz * size);
    clump.scale.y = .82; clump.rotation.set(i, index + i * 1.7, 0);
  }
}

export function addStreetLamp(place: Place, x: number, z: number, scale = 1) {
  const part = (geometry: T.BufferGeometry, color: number, y: number) => place(geometry, color, x, y * scale, z).scale.setScalar(scale);
  part(new T.CylinderGeometry(.22, .27, .22, 16), iron, .11);
  part(new T.CylinderGeometry(.07, .11, 3.3, 14), iron, 1.85);
  for (const y of [.4, 3.2]) part(new T.TorusGeometry(.11, .025, 8, 18).rotateX(Math.PI / 2), iron, y);
  part(new T.CylinderGeometry(.23, .13, .09, 12), iron, 3.52);
  part(new T.CylinderGeometry(.24, .18, .36, 8), 0xffe9b0, 3.74);
  part(new T.ConeGeometry(.38, .25, 12), iron, 4.04);
  part(new T.SphereGeometry(.055, 10, 8), iron, 4.2);
}

export function addBench(place: Place, x: number, z: number) {
  for (let i = 0; i < 4; i++) place(rounded(2.2, .07, .13), i % 2 ? 0xa9713f : 0xb87f4a, x, .6, z - .23 + i * .155);
  for (let i = 0; i < 3; i++)
    place(rounded(2.2, .13, .055), i % 2 ? 0xa9713f : 0xb87f4a, x, .83 + i * .17, z + .34 + i * .025).rotation.x = .14;
  for (const side of [-1, 1]) {
    const px = x + side * .9;
    for (const dz of [-.22, .22]) place(rounded(.09, .58, .08), iron, px, .29, z + dz);
    place(rounded(.09, .07, .6), iron, px, .54, z);
    place(rounded(.08, .8, .07), iron, px, .85, z + .42).rotation.x = .14;
    place(rounded(.11, .06, .52), iron, px, .86, z);
    place(rounded(.08, .3, .07), iron, px, .7, z - .21);
  }
}

/** Piso del color de la pareja, tarimas bajas, arena y cartel alto; se entra por cualquier lado. */
export function addDockYard(place: Place, block: Block, color: number, x: number, z: number, half: number, backZ: number) {
  const front = z + 1.2, depth = front - backZ, middle = (front + backZ) / 2;
  block(half * 2, .05, depth, color, x, .0, middle);
  block(half * 2 - .24, .06, depth - .24, 0xc7b699, x, .002, middle);
  for (const dx of [-.85, .85]) for (const dz of [0, -1.2]) {
    for (let j = -2; j <= 2; j++) block(.16, .022, .86, j % 2 ? 0xb38a58 : 0xa57c4c, x + dx + j * .2, .043, z + dz);
  }
  for (const side of [-1, 1]) {
    block(.18, 3.4, .18, 0x7c5c3c, x + side * half, 1.7, backZ);
    block(.26, .1, .26, 0x4c3a27, x + side * half, 3.44, backZ);
    const sand = place(new T.ConeGeometry(.55, .42, 18), 0xd9bd7e, x + side * (half + .1), .2, backZ - .55);
    sand.scale.z = .8;
  }
  block(half * 2 - .45, .92, .12, color, x, 3.05, backZ);
}

/** Medianera visible donde termina el terreno. */
export function addPerimeter(block: Block, half: number) {
  const span = half * 2, face = half - .35;
  for (const side of [-1, 1]) {
    block(.35, 1.5, span, 0xc49a7c, side * face, .75, 0);
    block(span, 1.5, .35, 0xc49a7c, 0, .75, side * face);
    block(.5, .14, span, 0xe0c6a4, side * face, 1.56, 0);
    block(span, .14, .5, 0xe0c6a4, 0, 1.56, side * face);
    for (let at = -half + 4; at < half; at += 6) {
      block(.55, 1.8, .55, 0xb4876a, side * face, .9, at);
      block(.55, 1.8, .55, 0xb4876a, at, .9, side * face);
    }
  }
}
