import { dockSpacing } from "../../packages/shared/src/content/docks";
import { describe, expect, it } from "vitest";
import { NeighborhoodPhysics, strandedSeconds } from "../../packages/shared/src/physics";
import { itemInfo } from "../../packages/shared/src/content/item-info";
import { stations } from "../../packages/shared/src/content/shop";
import { createPropMotion, grabSeconds } from "../../apps/client/src/prop-motion";
import type { InputIntent } from "../../packages/shared/src/protocol";

const input: InputIntent = { sequence: 1, forward: 0, strafe: 0, yaw: 0, jump: false, sprint: false,
  action: "none", face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 } };

async function withActor(position: { x: number; y: number; z: number }, run: (
  step: (changes?: Partial<InputIntent>) => { x: number; y: number; z: number }) => void) {
  const physics = await NeighborhoodPhysics.create();
  try {
    physics.addActor("A", position);
    const step = (changes: Partial<InputIntent> = {}) => {
      physics.setIntent("A", { ...input, ...changes }); physics.step();
      return physics.actor("A")!.position;
    };
    for (let i = 0; i < 15; i++) step();
    run(step);
  } finally { physics.dispose(); }
}

describe("jump", () => {
  it("rises about 1.4 m and cannot be repeated in the air", async () => {
    await withActor({ x: 0, y: 0, z: 12 }, step => {
      // Con la tecla apretada durante la subida; los toques sueltos en el aire no vuelven a saltar.
      let peak = step({ jump: true }).y;
      for (let i = 0; i < 40; i++) peak = Math.max(peak, step({ jump: i < 12 || i % 2 === 0 }).y);
      expect(peak).toBeGreaterThan(1.2);
      expect(peak).toBeLessThan(1.6);
    });
  });
  it("still jumps just after walking off a ledge, but not later", async () => {
    // Se mide en el mismo tic en que se aprieta: un salto apretado justo antes de aterrizar
    // queda en espera y sale al tocar el piso, que es un salto normal y no uno en el aire.
    for (const [wait, jumps] of [[2, true], [4, false]] as const) {
      // El primer pallet de la ruta del patio mide 0,6 m y termina en x = 20,5.
      await withActor({ x: 20.9, y: .65, z: 3 }, step => {
        let guard = 0, previous = step().y;
        while (guard++ < 40) { const now = step({ strafe: -1 }).y; if (previous - now > .004) break; previous = now; }
        expect(guard).toBeLessThan(40);
        let before = 0;
        for (let i = 0; i < wait; i++) before = step().y;
        const after = step({ jump: true }).y;
        if (jumps) expect(after).toBeGreaterThan(before);
        else expect(after).toBeLessThanOrEqual(before + .001);
      });
    }
  });
});

describe("stranded materials", () => {
  it("brings an abandoned parcel back to its dock, but not before time", async () => {
    const physics = await NeighborhoodPhysics.create();
    try {
      physics.stockMaterials();
      let held = "";
      const parcel = () => physics.props().find(p => p.id === held)!;
      const dock = physics.layout.dock(0);
      const away = () => Math.hypot(parcel().position.x - dock.x, parcel().position.z - dock.z);
      // Un perro lo deja tirado lejos de todos los corralones.
      physics.addActor("A", { x: dock.x, y: 0, z: dock.z });
      physics.setIntent("A", { ...input, action: "grab" }); physics.step();
      held = physics.props().find(p => p.holder === "A")!.id;
      for (let i = 1; i < 60; i++) { physics.setIntent("A", { ...input, sequence: i + 1, forward: 1, yaw: -Math.PI / 2 }); physics.step(); physics.recoverMaterials(); }
      physics.drop("A");
      for (let i = 0; i < strandedSeconds * 30 - 30; i++) { physics.step(); physics.recoverMaterials(); }
      expect(away()).toBeGreaterThan(3.5);
      for (let i = 0; i < 90; i++) { physics.step(); physics.recoverMaterials(); }
      // Vuelve a su lugar de la tarima, que puede ser el de la fila de atrás.
      expect(away()).toBeLessThan(dockSpacing.z + .2);
    } finally { physics.dispose(); }
  });
});

describe("shop signs", () => {
  it("has a price and a purpose for every shelf and bet", () => {
    const sold = stations.filter(s => s.kind !== "cash");
    expect(sold.length).toBeGreaterThan(25);
    for (const station of sold) {
      const info = itemInfo(station.sku)!;
      expect(info.price).toBeGreaterThan(0);
      expect(info.use.length).toBeGreaterThan(20);
    }
  });
  it("no longer sells the tools that had no effect", () => {
    expect(stations.some(s => s.sku === "cart" || s.sku === "sneakers")).toBe(false);
  });
});

describe("object motion", () => {
  const rest = { target: { x: 1, y: .4, z: 1 }, holder: null, floats: true, focused: false, holderSpeed: 0 };
  it("travels to the hand instead of teleporting, then arrives", () => {
    const motion = createPropMotion();
    motion.pose("p", rest, 0, false);
    const held = { ...rest, target: { x: 3, y: 1.1, z: 1 }, holder: "A" };
    expect(motion.pose("p", held, .05, false).x).toBeLessThan(2);
    let pose = motion.pose("p", held, .1, false);
    for (let t = .15; t < .1 + grabSeconds * 2; t += .05) pose = motion.pose("p", held, t, false);
    expect(pose.x).toBeCloseTo(3, 5);
  });
  it("stays on the physics position when animations are reduced", () => {
    const motion = createPropMotion();
    for (let t = 0; t < 3; t += .1) expect(motion.pose("p", { ...rest, focused: true }, t, true))
      .toEqual({ ...rest.target, sx: 1, sy: 1, sz: 1, tilt: 0 });
  });
});
