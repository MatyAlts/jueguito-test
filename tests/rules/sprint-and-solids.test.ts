import { afterEach, beforeEach, expect, it } from "vitest";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { movement } from "../../packages/shared/src/content/movement";
import { furnitureSpot, roomSpot } from "../../packages/shared/src/content/house-extras";
import type { InputIntent } from "../../packages/shared/src/protocol";

// ODD-09: correr con aguante y muebles que ya no se atraviesan.
let world: NeighborhoodPhysics;
const input: InputIntent = { sequence: 1, forward: 1, strafe: 0, yaw: Math.PI / 2, jump: false, sprint: true, action: "none",
  face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 } };
const speed = () => { const v = world.actor("A")!.velocity; return Math.hypot(v.x, v.z); };
function run(ticks: number, changes: Partial<InputIntent> = {}) {
  for (let i = 0; i < ticks; i++) { world.setIntent("A", { ...input, ...changes, sequence: i }); world.step(); }
}
beforeEach(async () => { world = await NeighborhoodPhysics.create(); world.addActor("A", { x: 40, y: 0, z: 40 }); run(10, { forward: 0, sprint: false }); });
afterEach(() => world.dispose());

it("runs at 10 m/s while the stamina lasts, then walks until it is back to 30 %", () => {
  // Hacia −x, por la vereda de afuera: nada en el camino.
  world.correctActor("A", { x: 45, y: 0, z: 40 }, { x: 0, y: 0, z: 0 }, 0);
  run(20);
  expect(speed()).toBeCloseTo(movement.sprint, 0);
  run(30 * 5);
  expect(world.actor("A")!.winded).toBe(true);
  expect(speed()).toBeCloseTo(movement.walk, 0);
  // Quieto se recupera: pasado el respiro, a 0,7 por segundo.
  run(30 * 3, { forward: 0 });
  expect(world.actor("A")!.stamina).toBeGreaterThan(1.4);
  expect(world.actor("A")!.winded).toBe(false);
});

it("does not run backwards", () => {
  run(30, { forward: -1 });
  expect(speed()).toBeCloseTo(movement.walk, 0);
  expect(world.actor("A")!.stamina).toBe(movement.stamina);
});

it("walks while carrying a parcel even with the run key held", () => {
  world.stockMaterials();
  const dock = world.layout.dock(0);
  world.correctActor("A", { x: dock.x, y: 0, z: dock.z + 1.2 }, { x: 0, y: 0, z: 0 }, 0);
  run(15, { forward: 0, sprint: false, yaw: 0 });
  run(1, { forward: 0, sprint: false, yaw: 0, action: "grab" });
  run(5, { forward: 0, sprint: false, yaw: 0 });
  expect(world.held("A")).toBeDefined();
  run(20, { yaw: 0 });
  expect(speed()).toBeLessThan(movement.walk + .2);
});

it("stops a neighbour at the rooms and furniture bought for a house", () => {
  const plot = world.layout.plot(0), room = roomSpot(0), chair = furnitureSpot(0);
  world.syncConstruction([{ team: 0, built: 12, rooms: ["cocina"], furniture: [{ id: "sillón" }] }]);
  const local = (p: { x: number; z: number }) => world.layout.piecePoint(plot, { x: p.x, y: 0, z: p.z });
  for (const [target, from] of [[room, { x: room.x, z: room.z + 2.5 }], [chair, { x: chair.x + 2, z: chair.z }]] as const) {
    const start = local(from), end = local(target);
    world.correctActor("A", start, { x: 0, y: 0, z: 0 }, 0);
    run(60, { sprint: false, yaw: Math.atan2(-(end.x - start.x), -(end.z - start.z)) });
    const at = world.actor("A")!.position;
    // Queda pegado al borde, sin meterse adentro.
    expect(Math.hypot(at.x - end.x, at.z - end.z)).toBeGreaterThan(.7);
  }
});
