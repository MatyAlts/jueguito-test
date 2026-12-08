import { expect, it } from "vitest";
import { standSpots } from "../../packages/shared/src/content/street";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import type { InputIntent } from "../../packages/shared/src/protocol";

const input: InputIntent = { sequence: 1, forward: 0, strafe: 0, yaw: 0, jump: false, sprint: false, action: "none",
  face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 } };

it("stops the player at the kiosk wall instead of walking through it", async () => {
  const physics = await NeighborhoodPhysics.create();
  try {
    const { x, z } = standSpots.kiosk;
    physics.addActor("A", { x, y: 0, z: z - 4 });
    for (let i = 0; i < 45; i++) { physics.setIntent("A", { ...input, sequence: i, forward: 1, yaw: Math.PI }); physics.step(); }
    expect(physics.actor("A")!.position.z).toBeLessThan(z - 2);
  } finally { physics.dispose(); }
});

it("keeps a dropped object on the player's side of a wall", async () => {
  const physics = await NeighborhoodPhysics.create();
  try {
    const { x, z } = standSpots.kiosk, wall = z - 2;
    physics.addActor("A", { x, y: 0, z: wall - 3 });
    // El inodoro empieza frente al jugador, que lo lleva hasta apoyarse en la pared.
    const toilet = () => physics.props().find(p => p.item === "toilet")!;
    for (let i = 0; i < 10; i++) physics.step();
    physics.correctActor("A", { x: toilet().position.x, y: 0, z: toilet().position.z + 1.1 }, { x: 0, y: 0, z: 0 }, 0);
    physics.step();
    physics.setIntent("A", { ...input, action: "grab" }); physics.step();
    expect(toilet().holder).toBe("A");
    physics.correctActor("A", { x, y: 0, z: wall - .5 }, { x: 0, y: 0, z: 0 }, 0);
    physics.setIntent("A", { ...input, yaw: Math.PI }); physics.step(); physics.step();
    physics.drop("A");
    for (let i = 0; i < 30; i++) physics.step();
    expect(toilet().position.z).toBeLessThan(wall);
  } finally { physics.dispose(); }
});
