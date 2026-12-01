import { describe, expect, it } from "vitest";
import { describeHand } from "../../apps/client/src/hand";
import { planMarkers } from "../../apps/client/src/material-markers";
import { NeighborhoodLayout } from "../../packages/shared/src/layout";
import type { ActorState, Snapshot } from "../../packages/shared/src/protocol";

const layout = new NeighborhoodLayout();
const local = { id: "A", team: 0, position: { x: 0, y: 0, z: 0 } } as unknown as ActorState;
const parcel = (holder: string | null) => ({ id: "material-0-0", kind: "brick", material: "cemento", holder,
  position: layout.dock(0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } });
function snapshot(options: { props?: unknown[]; built?: number; phase?: string; cargo?: unknown } = {}) {
  return {
    props: options.props ?? [],
    shop: options.cargo ? { cargo: { A: options.cargo } } : { cargo: {} },
    match: { phase: options.phase ?? "morning", houses: [0, 1, 2, 3].map(team => ({ team, built: options.built ?? 0, score: 0 })) },
  } as unknown as Snapshot;
}

describe("hand", () => {
  it("says plainly when nothing is selected", () => {
    expect(describeHand(snapshot(), local, "Espacio")).toMatchObject({
      state: "empty", name: "Nada", detail: "No tenés ningún objeto seleccionado",
    });
  });
  it("names the carried material, its use and the throw charge", () => {
    const held = snapshot({ props: [parcel("A")] });
    expect(describeHand(held, local, "Espacio")).toMatchObject({
      state: "held", name: "Cemento", detail: "Material de obra · para tus cimientos",
    });
    expect(describeHand(held, local, "Espacio", true).detail).toBe("Fuerza del lanzamiento");
  });
  it("warns about an unpaid shop item with its price", () => {
    const view = describeHand(snapshot({ cargo: { sku: "pail", paid: false } }), local, "Espacio");
    expect(view.state).toBe("unpaid");
    expect(view.name).toMatch(/· \$\d+$/);
    expect(view.detail).toContain("Sin pagar");
  });
});

describe("material markers", () => {
  it("points at the own dock when its material is needed", () => {
    const markers = planMarkers(snapshot({ props: [parcel(null)] }), local, layout);
    const dock = markers.find(m => m.id === "dock-0")!;
    expect(dock).toMatchObject({ title: "Cemento", wanted: true });
    expect(dock.detail).toContain("Lo necesitás");
    expect(markers.find(m => m.id === "label-0")!.title).toContain("Tu corralón");
  });
  it("points at the own site while carrying, with progress inside the stage", () => {
    const own = (built: number) => planMarkers(snapshot({ props: [parcel("A")], built }), local, layout).find(m => m.id === "site");
    // Con 4 piezas ya se está en paredes: el cemento ya no corresponde.
    expect(own(4)).toBeUndefined();
    const site = own(1)!;
    expect(site.title).toBe("Dejalo acá");
    expect(site.detail).toContain("Cimientos 1 / 3");
  });
  it("keeps the own dock signposted when it is empty or the match has not started", () => {
    for (const phase of ["morning", "lobby"]) {
      const dock = planMarkers(snapshot({ phase }), local, layout).find(m => m.id === "dock-0")!;
      expect(dock).toMatchObject({ title: "Tu corralón", wanted: true });
    }
  });
  it("shows nothing during the appraisal", () => {
    expect(planMarkers(snapshot({ props: [parcel(null)], phase: "appraisal" }), local, layout)).toEqual([]);
  });
});
