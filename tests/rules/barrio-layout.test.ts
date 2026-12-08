import { describe, expect, it } from "vitest";
import official from "../../packages/shared/maps/rotonda.barrio.json";
import { parcelsPerDock } from "../../packages/shared/src/content/docks";
import { plotCenter, treeSpots } from "../../packages/shared/src/content/plots";
import { neighborhoodItems } from "../../packages/shared/src/content/props";
import { NeighborhoodPhysics } from "../../packages/shared/src/physics";
import { NeighborhoodLayout } from "../../packages/shared/src/layout";
import type { BarrioMap } from "../../packages/shared/src/workshop";

const teams = [0, 1, 2, 3];
const inPlot = (p: { x: number; z: number }) => teams.some(team => {
  const c = plotCenter(team);
  return Math.abs(p.x - c.x) < 7.5 && Math.abs(p.z - c.z) < 6.5;
});

describe("barrio", () => {
  const layout = new NeighborhoodLayout(official as BarrioMap);

  it("keeps the official map equal to the default layout", () => {
    for (const team of teams) {
      expect(layout.plot(team)).toMatchObject(plotCenter(team));
      expect(layout.dock(team)).toEqual(new NeighborhoodLayout().dock(team));
    }
  });
  it("leaves corralones and trees outside the plots", () => {
    for (const team of teams) for (let slot = 0; slot < parcelsPerDock; slot++) expect(inPlot(layout.dock(team, slot))).toBe(false);
    expect(treeSpots.filter(inPlot)).toEqual([]);
  });
  it("keeps street furniture off the plots", () => {
    for (const piece of layout.map!.pieces.filter(p => ["bench", "lamp", "tree", "wall", "kiosk"].includes(p.kind)))
      expect(inPlot(piece), piece.id).toBe(false);
  });
  it("still has parcels in the corralón after both partners take one", async () => {
    const physics = await NeighborhoodPhysics.create();
    try {
      physics.stockMaterials();
      for (let i = 0; i < 30; i++) physics.step();
      const resting = physics.props().filter(p => p.id.startsWith("material-0-")
        && Math.hypot(p.position.x - physics.layout.dock(0).x, p.position.z - physics.layout.dock(0).z) < 2);
      expect(resting.length - 2).toBeGreaterThanOrEqual(2);
    } finally { physics.dispose(); }
  });
  it("starts no loose object on top of a corralón", () => {
    for (const team of teams) for (const item of Object.values(neighborhoodItems)) {
      const dock = layout.dock(team);
      expect(Math.hypot(item.x - dock.x, item.z - dock.z)).toBeGreaterThan(2);
    }
  });
});
