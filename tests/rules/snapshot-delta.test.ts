import { describe, expect, it } from "vitest";
import { pack } from "msgpackr";
import { NeighborhoodDistrict } from "../../apps/server/src/district";
import { NeighborhoodShop } from "../../apps/server/src/shop";
import { advanceNeighborhood } from "../../apps/server/src/simulation";
import { ConstructionBots } from "../../apps/server/src/construction";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { MatchEngine } from "../../packages/shared/src/match";
import { SnapshotAssembler, SnapshotEncoder } from "../../packages/shared/src/snapshot-delta";
import type { ActorState, Snapshot } from "../../packages/shared/src/protocol";

describe("lighter room snapshots (ODD-07)", () => {
  it("rebuilds every snapshot exactly while sending far fewer bytes", async () => {
    const seed = 11, engine = new MatchEngine(seed, false, 1), world = await NeighborhoodPhysics.create();
    const bots = new ConstructionBots(seed), shop = new NeighborhoodShop(engine, world, seed), district = new NeighborhoodDistrict(engine, world, seed, shop);
    const actors: ActorState[] = Array.from({ length: 8 }, (_, i) => ({ id: "bot-" + i, name: "Vecino " + i, team: i % 4, bot: true, acknowledged: 0, downUntil: 0,
      position: { x: [0, 3, -3, 6][i % 4], y: 0, z: 8 + Math.floor(i / 4) * 3 }, yaw: 0, velocity: { x: 0, y: 0, z: 0 }, face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 } }));
    world.stockMaterials(); for (const a of actors) world.addActor(a.id, a.position);
    const encoder = new SnapshotEncoder(), assembler = new SnapshotAssembler(), late = new SnapshotAssembler();
    let full = 0, sent = 0, lateFirst = -1;
    try {
      for (let i = 0; i < 30 * 40; i++) {
        advanceNeighborhood(actors, world, engine, bots, 1 / 30, shop, district);
        if (i % 2) continue;
        const truth: Snapshot = JSON.parse(JSON.stringify({ tick: world.tick, phase: engine.state.phase, match: engine.state, shop: shop.state,
          district: district.state, actors: actors.map(a => ({ ...a, ...world.actor(a.id) })), props: world.props() }));
        const wire = encoder.encode(truth);
        full += pack(truth).length; sent += pack(wire).length;
        expect(assembler.accept(JSON.parse(JSON.stringify(wire)))).toEqual(truth);
        // Alguien que entra tarde espera la siguiente foto completa (a lo sumo un segundo) y desde ahí está al día.
        if (i >= 300) { const got = late.accept(JSON.parse(JSON.stringify(wire))); if (got && lateFirst < 0) lateFirst = i; if (lateFirst >= 0) expect(got).toEqual(truth); }
      }
    } finally { world.dispose(); }
    expect(lateFirst - 300).toBeLessThanOrEqual(40);
    console.log("Fotos: " + Math.round(full / 1024) + " KB completas → " + Math.round(sent / 1024) + " KB enviadas (" + Math.round(100 * sent / full) + " %)");
    expect(sent).toBeLessThan(full * .6);
  }, 60000);
});
