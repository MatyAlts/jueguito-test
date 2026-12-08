import * as T from "three";
import { createKit, type Kit } from "./kit";

const wood = 0xb98a55, dark = 0x3b3b39, steel = 0xb8c0c2;
const side = [-1, 1] as const;
const floor = -.23;

/** Tarima baja que comparten los materiales apilados. */
function pallet(kit: Kit) {
  for (const z of [-.2, 0, .2]) kit.box(.7, .035, .07, 0x8d6840, 0, floor + .018, z, .006);
  for (const x of [-.27, -.09, .09, .27]) kit.box(.13, .028, .52, wood, x, floor + .05, 0, .006);
}

/** Un bulto distinto por material, dentro de la caja de colisión (.72 × .46 × .56). */
const stacks: Record<string, (kit: Kit) => void> = {
  cemento(kit) {
    pallet(kit);
    for (const [y, turn, x] of [[-.095, .03, 0], [.045, -.07, .01], [.175, .05, -.01]]) {
      const bag = kit.box(.62, .135, .44, 0xc9c2ae, x, y, 0, .06); bag.rotation.y = turn;
      kit.box(.2, .139, .445, 0x4f7a8c, x, y, 0, .01).rotation.y = turn;
    }
    kit.box(.3, .005, .2, 0xe9e2cb, 0, .244, 0, .002).rotation.y = .05;
  },
  ladrillos(kit) {
    pallet(kit);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++)
      kit.box(.205, .092, .235, (row + i + j) % 3 ? 0xbd5b3c : 0xa94c31, (i - 1) * .215, -.115 + row * .1, (j - .5) * .246, .012);
    for (const x of [-.11, .11]) kit.box(.025, .005, .5, dark, x, .136, 0, .002);
  },
  madera(kit) {
    for (const z of [-.18, .18]) kit.box(.09, .05, .1, 0x6f5232, z, floor + .025, 0, .008);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const x = (i % 2) * .008, z = (i - 1.5) * .128, y = -.135 + row * .095;
      kit.box(.7, .085, .12, [0xc4935c, 0xb5814c, 0xd0a46b][(row + i) % 3], x, y, z, .01);
      kit.box(.006, .05, .07, 0x8b6038, x + .351, y, z, .002);
    }
    for (const x of side) kit.box(.035, .295, .53, dark, x * .22, -.04, 0, .006);
  },
  tejas(kit) {
    pallet(kit);
    for (let i = 0; i < 6; i++) for (const z of side) {
      const tile = kit.cylinder(.095, .095, .23, i % 2 ? 0xc8663f : 0xb75634, -.25 + i * .1, -.045, z * .125, 14);
      tile.rotation.x = Math.PI / 2; tile.scale.set(.45, 1, 1.25);
    }
    for (const z of side) kit.box(.62, .025, .03, dark, 0, .08, z * .125, .006);
  },
  caños(kit) {
    for (const [row, count] of [[0, 4], [1, 3], [2, 2]]) for (let i = 0; i < count; i++) {
      const y = -.158 + row * .125, z = (i - (count - 1) / 2) * .14;
      kit.cylinder(.068, .068, .72, 0x5f8f9e, 0, y, z).rotation.z = Math.PI / 2;
      for (const x of side) {
        kit.ring(.056, .014, 0x86b4c0, x * .355, y, z).rotation.y = Math.PI / 2;
        kit.cylinder(.044, .044, .006, 0x24363c, x * .362, y, z).rotation.z = Math.PI / 2;
      }
    }
    for (const x of side) kit.box(.04, .02, .6, dark, x * .22, floor + .01, 0, .005);
  },
  cables(kit) {
    for (const x of side) {
      kit.cylinder(.23, .23, .05, wood, x * .24, 0, 0, 28).rotation.z = Math.PI / 2;
      kit.cylinder(.05, .05, .014, dark, x * .27, 0, 0).rotation.z = Math.PI / 2;
    }
    kit.cylinder(.13, .13, .44, 0x33373a, 0, 0, 0).rotation.z = Math.PI / 2;
    for (let i = 0; i < 8; i++)
      kit.ring(.145, .028, i % 3 ? 0x2f3335 : 0xd9a13b, -.185 + i * .053, 0, 0).rotation.y = Math.PI / 2;
    kit.rod([.1, .14, .1], [.3, -.21, .23], .02, 0x2f3335);
  },
  pintura(kit) {
    const labels = [0xd0574a, 0x3f7fa8, 0xe0ac3c, 0x5b9a6c];
    for (const [i, [x, y, z]] of [[-.18, -.09, -.12], [.18, -.09, -.12], [-.18, -.09, .14], [.18, -.09, .14]].entries()) {
      kit.cylinder(.13, .12, .27, steel, x, y, z, 22);
      kit.cylinder(.132, .126, .13, labels[i], x, y - .01, z, 22);
      kit.ring(.128, .01, 0x8b9497, x, y + .137, z).rotation.x = Math.PI / 2;
      kit.ring(.12, .006, dark, x, y + .12, z).rotation.x = .35;
    }
    kit.cylinder(.1, .095, .13, steel, 0, .11, 0, 22);
    kit.cylinder(.103, .103, .06, 0xc689a3, 0, .11, 0, 22);
    kit.ring(.098, .008, 0x8b9497, 0, .176, 0).rotation.x = Math.PI / 2;
  },
};

/** Ladrillo suelto, balde y pelota de la entrada. */
const toys: Record<"brick" | "bucket" | "ball", (kit: Kit) => void> = {
  brick(kit) {
    kit.box(.66, .31, .39, 0xb4553a, 0, 0, 0, .018);
    for (const x of side) kit.box(.2, .008, .2, 0x7d3524, x * .15, .156, 0, .003);
    for (const z of side) kit.box(.6, .025, .008, 0x93432d, 0, 0, z * .196, .003);
  },
  bucket(kit) {
    const tin = 0x3f9794;
    kit.cylinder(.28, .22, .48, tin, 0, -.01, 0, 26);
    kit.ring(.28, .018, steel, 0, .23, 0).rotation.x = Math.PI / 2;
    kit.cylinder(.255, .255, .008, 0x24504f, 0, .232, 0, 26);
    for (const y of [-.13, .1]) kit.ring(.25 + y * .12, .008, 0x2f7573, 0, y, 0).rotation.x = Math.PI / 2;
    const handle = kit.add(new T.TorusGeometry(.28, .01, 8, 24, Math.PI), steel, 0, .2, 0);
    handle.rotation.x = -1.15;
  },
  ball(kit) {
    kit.ball(.29, 0xf2efe6);
    for (let i = 0; i < 12; i++) {
      // Doce parches repartidos como en una pelota de cuero.
      const y = 1 - (i + .5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4;
      const patch = kit.cylinder(.075, .075, .012, dark, 0, 0, 0, 5);
      const normal = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      patch.position.copy(normal).multiplyScalar(.286);
      patch.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), normal);
    }
  },
};

function bake(build: (kit: Kit) => void) {
  const kit = createKit();
  build(kit);
  const mesh = kit.bake();
  return { geometry: mesh.geometry, material: mesh.material };
}

/** Mallas compartidas por todos los paquetes y objetos chicos. */
export function createParcelModels() {
  const cache = new Map<string, ReturnType<typeof bake>>();
  function cached(key: string, build: (kit: Kit) => void) {
    let model = cache.get(key);
    if (!model) cache.set(key, model = bake(build));
    return model;
  }
  return {
    toy: (kind: keyof typeof toys) => cached(kind, toys[kind]),
    material(name: string) {
      const key = name.toLowerCase();
      return cached("material-" + key, stacks[key] ?? stacks.ladrillos);
    },
    dispose() {
      for (const { geometry, material } of cache.values()) { geometry.dispose(); material.dispose(); }
      cache.clear();
    },
  };
}
