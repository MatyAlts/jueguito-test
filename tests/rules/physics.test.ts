import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import type { InputIntent } from "../../packages/shared/src/protocol";

let world: NeighborhoodPhysics;
const input: InputIntent = { sequence: 1, forward: 0, strafe: 0, yaw: 0, jump: false,
  sprint: false, action: "none", face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 } };
const step = (n: number) => { for (let i = 0; i < n; i++) world.step(); };
function command(id: string, changes: Partial<InputIntent>) {
  world.setIntent(id, { ...input, ...changes });
  world.step();
}

beforeEach(async () => {
  world = await NeighborhoodPhysics.create();
  world.addActor("A", { x: 0, y: 0, z: 8 });
  step(12);
});
afterEach(() => world.dispose());

describe("authoritative neighborhood physics", () => {
  it("walks into Tito through the open door and stops at the counter instead of crossing it", () => {
    // ODD-09: la caja, la isla y las góndolas frenan; antes se las atravesaba hasta la pared del fondo.
    // Empuja hasta la caja el ladrillo suelto de la entrada: queda entre los dos.
    for (let i = 0; i < 220; i++) command("A", {forward: 1});
    expect(world.actor("A")!.position.z).toBeGreaterThan(.4);
    expect(world.actor("A")!.position.z).toBeLessThan(1);
  });
  it("walks the side aisle to the back and stops at the joke shelves, short of the back wall", () => {
    world.correctActor("A", {x: -3.9, y: 0, z: 1}, {x: 0, y: 0, z: 0}, 0);
    for (let i = 0; i < 220; i++) command("A", {forward: 1});
    expect(world.actor("A")!.position.z).toBeLessThan(-6.8);
    expect(world.actor("A")!.position.z).toBeGreaterThan(-7.3);
  });
  it("jumps from the ground and lands under gravity", () => {
    command("A", {jump: true});
    step(8);
    expect(world.actor("A")!.position.y).toBeGreaterThan(.55);
    step(45);
    expect(Math.abs(world.actor("A")!.position.y)).toBeLessThan(.06);
  });
  it("grants a single holder and releases held objects on exit", () => {
    world.addActor("B", {x:.9, y:0, z:8});
    command("A", {action:"grab"});
    command("B", {action:"grab"});
    expect(world.props().find(p=>p.id==="brick-0")!.holder).toBe("A");
    world.removeActor("A");
    expect(world.props().find(p=>p.id==="brick-0")!.holder).toBeNull();
  });
  it("throws the held body, knocks a neighbor over and restores control", () => {
    world.addActor("B", {x:0, y:0, z:4.5});
    command("A", {action:"grab"});
    expect(world.props().some(p=>p.holder==="A")).toBe(true);
    command("A", {action:"throw"});
    step(10);
    const recovery=world.actor("B")!.downUntil;
    expect(recovery).toBeGreaterThan(world.tick);
    expect(recovery-world.tick).toBeLessThan(75);
    step(70);
    const x=world.actor("B")!.position.x;
    for (let i=0;i<15;i++) command("B",{strafe:1});
    expect(world.actor("B")!.position.x-x).toBeGreaterThan(1.5);
  });
});
it("uses server ticks to charge a throw and transmits the spinning body orientation", async () => {
  async function throwDistance(chargeTicks: number) {
    const simulation = await NeighborhoodPhysics.create();
    try {
      simulation.addActor("thrower", { x: 0, y: 0, z: 8 });
      for (let i = 0; i < 12; i++) simulation.step();
      function act(action: InputIntent["action"], yaw: number) {
        simulation.setIntent("thrower", { ...input, action, yaw });
        simulation.step();
      }
      act("grab", 0);
      // Throw toward open ground, away from the shop.
      for (let i = 0; i < chargeTicks; i++) act("charge", Math.PI / 2);
      const brick = () => simulation.props().find(prop => prop.id === "brick-0")!;
      const start = brick();
      expect(start.holder).toBe("thrower");
      act("throw", Math.PI / 2);
      for (let i = 0; i < 7; i++) simulation.step();
      const end = brick();
      expect(end.holder).toBeNull();
      const { x, y, z, w } = end.rotation;
      expect(Math.hypot(x, y, z, w)).toBeCloseTo(1, 4);
      const initial = start.rotation;
      expect(Math.abs(x*initial.x + y*initial.y + z*initial.z + w*initial.w)).toBeLessThan(0.95);
      return start.position.x - end.position.x;
    } finally {
      simulation.dispose();
    }
  }
  const immediate = await throwDistance(0);
  const tap = await throwDistance(1);
  const held = await throwDistance(30);
  expect(immediate).toBeGreaterThan(0);
  expect(immediate).toBeLessThanOrEqual(tap);
  expect(tap).toBeGreaterThan(1.5);
  expect(held).toBeGreaterThan(tap * 1.8);
});
