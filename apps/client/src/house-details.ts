import * as T from "three";
import { createKit, type Kit } from "./kit";

const frame = 0xf3e9d2, glass = 0x8fbfc9, wood = 0x7a5236, brass = 0xe0b04a;

/** Ventana con marco, vidrio, travesaños y antepecho, mirando hacia ±z. */
function window3d(kit: Kit, x: number, y: number, z: number) {
  kit.box(1.24, 1.04, .22, frame, x, y, z);
  kit.box(1.04, .84, .24, glass, x, y, z);
  kit.box(.05, .84, .26, frame, x, y, z);
  kit.box(1.04, .05, .26, frame, x, y, z);
  kit.box(1.4, .09, .34, 0xcbb894, x, y - .56, z);
}

function wall(kit: Kit, color: number, windows: number[]) {
  const mortar = new T.Color(color).multiplyScalar(.82).getHex();
  kit.box(8, 2.7, .18, color);
  for (let i = 0; i < 10; i++) kit.add(new T.BoxGeometry(7.96, .022, .2), mortar, 0, -1.08 + i * .26);
  kit.box(8.04, .22, .24, 0x8f8578, 0, -1.25, 0);
  kit.box(8.04, .12, .26, 0xe6d6b4, 0, 1.31, 0);
  for (const x of windows) window3d(kit, x, .15, 0);
}

/**
 * Reemplaza las formas lisas de las doce etapas por piezas con detalle.
 * Cada etapa sigue siendo una sola malla, centrada donde ya estaba.
 */
export function detailHouse(parts: T.Mesh[], color: number) {
  function swap(index: number, build: (kit: Kit) => void) {
    const kit = createKit();
    build(kit);
    const baked = kit.bake(), part = parts[index];
    part.geometry.dispose();
    (part.material as T.Material).dispose();
    part.geometry = baked.geometry; part.material = baked.material;
  }
  for (let i = 0; i < 3; i++) swap(i, kit => {
    kit.box(2.64, .08, 5, 0x9d9488);
    for (let x = 0; x < 3; x++) for (let z = 0; z < 6; z++)
      kit.add(new T.BoxGeometry(.84, .02, .8), (x + z + i) % 2 ? 0xc6bcab : 0xbbb09f, (x - 1) * .86, .04, -2.06 + z * .824);
  });
  swap(3, kit => wall(kit, color, [-2.2, 2.2]));
  // Las paredes laterales se arman de frente y se giran un cuarto de vuelta.
  for (const index of [4, 5]) {
    swap(index, kit => wall(kit, color, [0]));
    parts[index].geometry.scale(5 / 8, 1, 1).rotateY(Math.PI / 2);
  }
  const slope = Math.atan2(2.1, 4.35), length = Math.hypot(4.35, 2.1);
  const outline = new T.Shape([new T.Vector2(-4.2, 0), new T.Vector2(0, 2.02), new T.Vector2(4.2, 0)]);
  for (let i = 6; i < 9; i++) swap(i, kit => {
    kit.add(new T.ExtrudeGeometry(outline, { depth: 1.92, bevelEnabled: false }), 0xd9c3a0);
    for (const side of [-1, 1]) for (let row = 0; row < 8; row++) {
      const t = (row + .5) / 8, step = length / 8 + .07;
      for (let column = 0; column < 4; column++) {
        const tile = kit.add(new T.BoxGeometry(step, .085, .45), (row + column) % 3 ? 0xb05f41 : 0x9c5036,
          side * 4.35 * (1 - t), 2.1 * t + .06, .24 + column * .48);
        tile.rotation.z = -side * (slope - .07);
      }
    }
    kit.cylinder(.11, .11, 1.94, 0x84422f, 0, 2.16, .96).rotation.x = Math.PI / 2;
  });
  swap(9, kit => {
    kit.cylinder(.1, .1, 2.25, 0x93a9a0);
    for (const y of [-.9, 0, .9]) kit.ring(.11, .025, 0x6f857d, 0, y, 0).rotation.x = Math.PI / 2;
    kit.rod([0, -1.1, 0], [0, -1.2, .24], .1, 0x93a9a0);
  });
  swap(10, kit => {
    kit.box(.24, .24, .06, 0x4a5a55, 0, 0, -.14);
    kit.ball(.17, 0xffe08a);
    kit.cylinder(.1, .22, .13, 0x4a5a55, 0, .19, 0);
    kit.rod([0, .2, -.14], [0, .24, 0], .02, 0x4a5a55);
  });
  swap(11, kit => {
    kit.box(1.62, 2.22, .1, frame, 0, .02);
    kit.box(1.38, 2.08, .16, wood, 0, -.02);
    for (const y of [-.52, .45]) for (const x of [-.31, .31]) kit.box(.46, .74, .19, 0x69452d, x, y, 0, .03);
    for (const z of [-.12, .12]) kit.ball(.06, brass, .5, -.05, z);
    kit.box(1.8, .09, .5, 0xcbb894, 0, -1.11, .1);
  });
}
