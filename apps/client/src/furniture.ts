import * as T from "three";
import { createKit, type Kit } from "./kit";
import type { NeighborhoodItem } from "../../../packages/shared/src/content/props";

const steel = 0xaab5b6, dark = 0x2f3436, rubber = 0x232527, cream = 0xf1ede2, chrome = 0xd5dcdd;
const side = [-1, 1] as const;

/** Rueda de costado: cubierta, llanta y maza. */
function wheel(kit: Kit, x: number, y: number, z: number, radius: number, hub = chrome) {
  kit.ring(radius * .8, radius * .2, rubber, x, y, z).rotation.y = Math.PI / 2;
  kit.cylinder(radius * .6, radius * .6, .035, hub, x, y, z).rotation.z = Math.PI / 2;
  kit.cylinder(radius * .18, radius * .18, .075, dark, x, y, z).rotation.z = Math.PI / 2;
}

/** Cada modelo ocupa la misma caja que su colisión (content/props.ts). */
const models: Record<NeighborhoodItem, (kit: Kit) => void> = {
  megaphone(kit) {
    const orange = 0xe08a2e;
    kit.cylinder(.07, .09, .17, cream, 0, .02, .17).rotation.x = Math.PI / 2;
    kit.cylinder(.075, .16, .3, orange, 0, .02, -.06).rotation.x = Math.PI / 2;
    kit.ring(.155, .014, cream, 0, .02, -.215);
    kit.cylinder(.04, .04, .04, dark, 0, .02, -.2).rotation.x = Math.PI / 2;
    kit.box(.06, .17, .08, dark, 0, -.09, .1);
    kit.box(.035, .05, .03, 0xc4413a, 0, -.04, .04);
  },
  walkie(kit) {
    kit.box(.2, .3, .12, 0x34393c, 0, -.05, 0, .035);
    kit.rod([.06, .09, 0], [.06, .2, 0], .016, rubber);
    kit.cylinder(.03, .03, .05, rubber, -.05, .12, 0);
    kit.box(.13, .07, .012, 0x9ccf9a, 0, .035, -.064, .008);
    for (let i = 0; i < 4; i++) kit.box(.12, .008, .01, steel, 0, -.06 - i * .028, -.064, .003);
    kit.box(.02, .09, .05, 0xe0a63a, -.108, 0, 0, .006);
  },
  beam(kit) {
    const iron = 0x8b4a37;
    for (const y of side) kit.box(2.4, .055, .33, iron, 0, y * .112, 0, .01);
    kit.box(2.4, .19, .07, 0x76402f, 0, 0, 0, .005);
    for (let i = -3; i <= 3; i++) for (const z of side)
      kit.cylinder(.025, .025, .014, steel, i * .34, .143, z * .1, 8);
    for (const x of side) kit.box(.16, .19, .02, steel, x * .9, 0, .045, .004);
  },
  fridge(kit) {
    const enamel = 0xcfe3dc;
    kit.box(.86, 1.57, .72, enamel, 0, .04, -.03, .09);
    kit.box(.83, .5, .06, enamel, 0, .545, .35, .028);
    kit.box(.83, .99, .06, enamel, 0, -.225, .35, .028);
    for (const [y, h] of [[.44, .24], [.02, .42]]) {
      kit.box(.035, h, .035, chrome, -.3, y, .41, .016);
      for (const end of side) kit.box(.035, .035, .04, chrome, -.3, y + end * (h / 2 - .03), .385, .008);
    }
    kit.box(.17, .055, .008, steel, .17, .66, .383, .004);
    kit.box(.11, .14, .006, 0xf6e29a, .18, .1, .383, .003).rotation.z = -.08;
    kit.ball(.032, 0xd0574a, .18, .17, .39);
    for (let i = 0; i < 4; i++) kit.box(.62, .014, .01, dark, 0, -.74 - i * .001, .33 - i * .02, .003);
    for (const x of side) for (const z of side) kit.cylinder(.035, .045, .08, dark, x * .34, -.785, z * .27);
  },
  toilet(kit) {
    const porcelain = 0xf6f5ef;
    kit.box(.62, .34, .22, porcelain, 0, .17, -.3, .05);
    kit.box(.66, .05, .25, porcelain, 0, .355, -.3, .02);
    kit.cylinder(.04, .04, .025, chrome, 0, .39, -.3);
    kit.cylinder(.19, .23, .24, porcelain, 0, -.26, .04, 28);
    const bowl = kit.cylinder(.28, .17, .22, porcelain, 0, -.04, .1, 28); bowl.scale.z = 1.15;
    const water = kit.cylinder(.19, .19, .012, 0x9ecbd2, 0, .072, .11, 28); water.scale.z = 1.18;
    const seat = kit.ring(.23, .038, 0xe7e2d4, 0, .09, .11); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.16;
    kit.box(.34, .09, .16, porcelain, 0, .02, -.19, .035);
  },
  sofa(kit) {
    const fabric = 0xc8765a, shade = 0xb4654c, cushion = 0xd88b6c;
    kit.box(1.62, .2, .76, shade, 0, -.2, 0, .06);
    kit.box(1.62, .5, .2, fabric, 0, .13, -.29, .09).rotation.x = -.08;
    for (const x of side) {
      kit.box(.2, .38, .8, fabric, x * .75, -.07, 0, .085);
      kit.box(.64, .15, .58, cushion, x * .325, -.04, .08, .065);
      kit.box(.62, .32, .16, cushion, x * .325, .19, -.17, .075).rotation.x = -.14;
      for (const z of side) kit.cylinder(.04, .025, .12, 0x5b3f2c, x * .73, -.36, z * .31, 10);
    }
    kit.box(.34, .27, .1, 0x4f8579, .44, .1, -.04, .05).rotation.set(-.2, -.25, .16);
  },
  trolley(kit) {
    const wire = chrome;
    for (const x of side) {
      kit.rod([x * .36, .24, -.52], [x * .36, .24, .42], .018, wire);
      kit.rod([x * .27, -.1, -.4], [x * .27, -.1, .34], .015, wire);
      for (let i = 0; i <= 6; i++) kit.rod([x * .27, -.1, -.4 + i * .12], [x * .36, .24, -.52 + i * .157], .008, wire);
      kit.rod([x * .27, -.1, .34], [x * .33, .36, .52], .018, wire);
      kit.rod([x * .27, -.1, .3], [x * .29, -.31, .36], .016, steel);
      kit.rod([x * .27, -.1, -.34], [x * .29, -.31, -.42], .016, steel);
      for (const z of [-.42, .36]) wheel(kit, x * .29, -.34, z, .085);
    }
    for (const [z, y, half] of [[-.52, .24, .36], [-.4, -.1, .27], [.34, -.1, .27], [.42, .24, .36]])
      kit.rod([-half, y, z], [half, y, z], .016, wire);
    for (let i = -2; i <= 2; i++) {
      kit.rod([i * .1, -.1, -.4], [i * .1, -.1, .34], .007, wire);
      kit.rod([i * .1, -.1, -.4], [i * .13, .24, -.52], .007, wire);
    }
    kit.rod([-.37, .37, .52], [.37, .37, .52], .03, 0xc4413a);
  },
  wheelbarrow(kit) {
    const paint = 0x3f8a74;
    kit.box(.5, .05, .62, paint, 0, -.08, -.08);
    for (const x of side) kit.box(.045, .3, .76, paint, x * .31, .06, -.08).rotation.z = -x * .38;
    kit.box(.66, .29, .045, paint, 0, .05, -.45).rotation.x = -.42;
    kit.box(.64, .27, .045, paint, 0, .06, .26).rotation.x = .2;
    for (const x of side) {
      kit.rod([x * .1, -.22, -.45], [x * .27, -.1, .2], .022, dark);
      kit.rod([x * .27, -.1, .2], [x * .31, .06, .58], .022, dark);
      kit.rod([x * .31, .05, .52], [x * .325, .08, .63], .03, rubber);
      kit.rod([x * .26, -.1, .2], [x * .28, -.34, .3], .022, dark);
      kit.rod([x * .07, -.21, -.45], [x * .21, -.11, -.25], .014, dark);
    }
    wheel(kit, 0, -.19, -.45, .15, 0xd8a13c);
    for (const [x, z, r] of [[-.1, -.15, .14], [.11, .03, .12], [.02, -.27, .1]]) {
      const heap = kit.ball(r, 0xcaa86f, x, -.05, z); heap.scale.y = .55;
    }
  },
  bicycle(kit) {
    const frame = 0xd4572f;
    for (const z of [-.46, .46]) {
      kit.ring(.26, .028, rubber, 0, -.16, z).rotation.y = Math.PI / 2;
      kit.ring(.23, .01, chrome, 0, -.16, z).rotation.y = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 6, y = Math.sin(a) * .23, dz = Math.cos(a) * .23;
        kit.rod([0, -.16 - y, z - dz], [0, -.16 + y, z + dz], .004, steel);
      }
      kit.cylinder(.035, .035, .09, dark, 0, -.16, z).rotation.z = Math.PI / 2;
    }
    const rear = [0, -.16, .46] as const, crank = [0, -.18, .07] as const, seat = [0, .2, .16] as const;
    const head = [0, .18, -.32] as const, fork = [0, -.16, -.46] as const;
    for (const [from, to] of [[rear, crank], [rear, seat], [crank, seat], [crank, head], [seat, head], [head, fork]])
      kit.rod(from, to, .022, frame);
    kit.rod(head, [0, .33, -.29], .018, steel);
    kit.rod([-.19, .34, -.28], [.19, .34, -.28], .017, steel);
    for (const x of side) kit.rod([x * .12, .34, -.28], [x * .2, .34, -.27], .027, rubber);
    kit.rod(seat, [0, .27, .18], .015, steel);
    kit.box(.1, .045, .24, dark, 0, .29, .18, .022);
    kit.ring(.08, .012, dark, 0, -.18, .07).rotation.y = Math.PI / 2;
    for (const x of side) {
      kit.rod([x * .04, -.18, .07], [x * .08, -.18 - x * .09, .07], .012, steel);
      kit.box(.08, .025, .06, dark, x * .13, -.18 - x * .09, .07, .006);
    }
  },
  mower(kit) {
    const paint = 0x6f9440;
    kit.box(.66, .13, .74, paint, 0, -.11, -.12, .06);
    kit.box(.52, .05, .6, 0x5c7d33, 0, -.035, -.12, .02);
    kit.cylinder(.17, .19, .16, dark, 0, .06, -.14);
    kit.cylinder(.12, .15, .07, 0xc4413a, 0, .17, -.14);
    kit.cylinder(.035, .035, .03, chrome, .08, .22, -.14);
    kit.rod([.17, .06, -.14], [.25, .02, .06], .025, steel);
    for (const x of side) {
      for (const z of [-.4, .18]) wheel(kit, x * .33, -.18, z, .095, 0xd8a13c);
      kit.rod([x * .22, -.06, .22], [x * .26, .24, .5], .018, steel);
    }
    kit.rod([-.28, .24, .5], [.28, .24, .5], .026, rubber);
    kit.rod([-.24, .1, .36], [.24, .1, .36], .012, steel);
  },
};

export function furnishItem(mesh: T.Mesh, id: NeighborhoodItem) {
  const kit = createKit();
  models[id](kit);
  const baked = kit.bake();
  mesh.geometry = baked.geometry; mesh.material = baked.material;
}
