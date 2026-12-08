import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyAction } from "../../apps/server/src/construction";
import { describeHand } from "../../apps/client/src/hand";
import { inDeliveryZone } from "../../packages/shared/src/content/delivery";
import { NeighborhoodLayout } from "../../packages/shared/src/layout";
import { MatchEngine } from "../../packages/shared/src/match";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import type { ActorState, InputIntent, Snapshot, Vec3 } from "../../packages/shared/src/protocol";

const layout = new NeighborhoodLayout();
const site = layout.site(0);

describe("delivery zone", () => {
  it("covers the three spots in front of the plot and nothing else", () => {
    for (const offset of [-2, 0, 2]) expect(inDeliveryZone(layout, 0, layout.site(0, offset))).toBe(true);
    expect(inDeliveryZone(layout, 0, { ...site, x: site.x + 5 })).toBe(false);
    expect(inDeliveryZone(layout, 0, { ...site, z: site.z + 3 })).toBe(false);
    expect(inDeliveryZone(layout, 0, { ...site, y: 3 })).toBe(false);
  });
});

describe("hand at the site", () => {
  const view = (position: Vec3, material = "cemento") => describeHand({
    props: [{ id: "material-0-0", kind: "brick", material, holder: "A" }], shop: { cargo: {} },
    match: { phase: "morning", houses: [{ team: 0, built: 0, rooms: [], money: 0 }] },
  } as unknown as Snapshot, { id: "A", team: 0, position } as ActorState, "Espacio", false, layout);

  it("offers to place only inside the zone, naming the style of that spot", () => {
    expect(view(site).keys[0]).toEqual(["Clic", "colocar"]);
    expect(view(site).detail).toBe("Colocar acá · Casa chorizo");
    expect(view(layout.site(0, 2)).detail).toBe("Colocar acá · Chalet de balneario");
    expect(view({ x: 0, y: 0, z: 0 }).keys[0]).toEqual(["Clic", "soltar"]);
  });
  it("says what the site needs when the material is wrong", () => {
    expect(view(site, "tejas").detail).toBe("Acá hace falta cemento");
    expect(view(site, "tejas").keys[0]).toEqual(["Clic", "soltar"]);
  });
});

describe("delivery notice", () => {
  let physics: NeighborhoodPhysics;
  beforeEach(async () => { physics = await NeighborhoodPhysics.create(); physics.stockMaterials(); });
  afterEach(() => physics.dispose());

  it("reports the stage progress after each parcel", () => {
    const match = new MatchEngine(42, true, 1);
    const face = { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 };
    const input: InputIntent = { sequence: 1, forward: 0, strafe: 0, yaw: 0, jump: false, sprint: false, action: "grab", face };
    const dock = physics.layout.dock(0);
    const actor = { id: "A", team: 0, face } as ActorState;
    physics.addActor("A", { x: dock.x, y: 0, z: dock.z + 1.2 });
    const notices: (string | undefined)[] = [];
    for (let i = 0; i < 3; i++) {
      physics.correctActor("A", { x: dock.x, y: 0, z: dock.z + 1.2 }, { x: 0, y: 0, z: 0 }, 0);
      for (let t = 0; t < 15; t++) physics.step();
      applyAction(actor, input, physics, match); physics.step();
      physics.setIntent("A", { ...input, action: "none" }); physics.step();
      physics.correctActor("A", physics.layout.site(0), { x: 0, y: 0, z: 0 }, 0); physics.step();
      notices.push(applyAction(actor, input, physics, match)); physics.step();
      physics.setIntent("A", { ...input, action: "none" }); physics.step();
    }
    expect(notices).toEqual(["✓ Cimientos 1/3", "✓ Cimientos 2/3", "✓ Cimientos listos · Ahora buscá ladrillos"]);
  });
});
