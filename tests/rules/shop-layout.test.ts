import { describe, expect, it } from "vitest";
import { SHOP_SECTIONS, checkout, nearestStation, skuPrice, stations, TOOLS } from "../../packages/shared/src/content/shop";
import { DEFENSES, SABOTAGES } from "../../packages/shared/src/content/sabotages";
import { neighborhoodSolids } from "../../packages/shared/src/content/movement";

// Maqueta aprobada ODD-05: knowledge-base/entrega/ODD-05-mockups/tienda.html
const yaws = { "+x": Math.PI / 2, "-x": -Math.PI / 2, "+z": 0, "-z": Math.PI } as const;
const normal = { "+x": [1, 0], "-x": [-1, 0], "+z": [0, 1], "-z": [0, -1] } as const;

describe("Tito's shop, sorted by section", () => {
  it("sells every product exactly once, each in its section and from cheapest to most expensive", () => {
    const shelves = stations.filter(s => s.kind === "shelf");
    expect(shelves.map(s => s.sku).sort()).toEqual([...SABOTAGES, ...DEFENSES, ...TOOLS].map(g => g.id).sort());
    expect(shelves.filter(s => DEFENSES.some(d => d.id === s.sku)).every(s => s.section === "casa")).toBe(true);
    expect(shelves.filter(s => TOOLS.some(t => t.id === s.sku)).every(s => s.section === "herr")).toBe(true);
    for (const section of SHOP_SECTIONS.filter(s => s.items)) {
      const prices = section.items!.map(item => skuPrice(item.id));
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    }
    expect(stations.filter(s => s.kind === "bet").every(s => s.section === "timba")).toBe(true);
  });

  it("reaches every product standing in its aisle and facing it", () => {
    for (const station of stations.filter(s => s.kind !== "cash")) {
      const [nx, nz] = normal[station.facing!];
      const spot = { x: station.x + nx * .82, y: 0, z: station.z + nz * .82 };
      expect(Math.abs(spot.x)).toBeLessThan(5.4);
      expect(nearestStation(spot, yaws[station.facing!])?.id, station.id).toBe(station.id);
    }
  });

  it("keeps aisles of at least 1.7 m, products apart and the entrance free", () => {
    // ODD-06: el súper creció; ningún producto queda a menos de 1,1 m del vecino de góndola.
    for (const section of SHOP_SECTIONS) {
      const spots = stations.filter(s => s.section === section.id);
      for (let i = 1; i < spots.length; i++) expect(Math.hypot(spots[i].x - spots[i - 1].x, spots[i].z - spots[i - 1].z), section.id).toBeGreaterThanOrEqual(1.099);
    }
    const at = (id: string) => stations.filter(s => s.section === id);
    const island = [...at("obra"), ...at("mugre")];
    // Fondo ↔ isla, isla ↔ paredes laterales (bordes de las góndolas de .48 m).
    expect(Math.min(...island.map(s => s.z)) - .24 - (Math.max(...at("bromas").map(s => s.z)) + .24)).toBeGreaterThanOrEqual(1.699);
    expect(Math.min(...island.map(s => s.x)) - .35 - (Math.max(...at("casa").map(s => s.x)) + .24)).toBeGreaterThanOrEqual(1.699);
    expect(Math.min(...at("timba").map(s => s.x)) - .3 - (Math.max(...island.map(s => s.x)) + .35)).toBeGreaterThanOrEqual(1.699);
    // Sin poste en la puerta: nada sólido entre la entrada y la isla.
    expect(neighborhoodSolids.some(s => s.y > 0 && Math.abs(s.x) < 1.3 && s.z > -1 && s.z < 2.4 && s.height < 3)).toBe(false);
    // ODD-06: la caja va al centro, entre la puerta (z = 2,5) y la isla, con lugar para pasar de los dos lados.
    expect(checkout.x).toBe(0);
    const islandFront = Math.max(...island.map(s => s.z)) + .24;
    expect(2.5 - (checkout.z + .3)).toBeGreaterThanOrEqual(2);
    expect(checkout.z - .3 - islandFront).toBeGreaterThanOrEqual(2);
  });
});

describe("reading order", () => {
  it("reads every shelf from cheapest to most expensive, left to right, standing in front of it", () => {
    for (const section of SHOP_SECTIONS.filter(s => s.items)) {
      const facing = section.facing, [nx, nz] = normal[facing];
      // Mirando la góndola (hacia −n), la derecha de la pantalla es (nz, −nx).
      const right = (i: number) => { const p = section.slot(i); return p.x * nz - p.z * nx; };
      const order = section.items!.map((_, i) => right(i));
      expect(order, section.id).toEqual([...order].sort((a, b) => a - b));
    }
  });
});
