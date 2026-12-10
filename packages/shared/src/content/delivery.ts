import type { NeighborhoodLayout } from "../layout.js";
import type { Vec3 } from "../protocol.js";
import { BASE_COMPLETE, nextBaseStage, workPlan } from "./building.js";

/** Dónde se puede colocar un paquete: alrededor de tres puntos al frente de la parcela. */
export const deliveryOffsets = [-2, 0, 2] as const;
export const deliveryReach = 2.5;

export function inDeliveryZone(layout: NeighborhoodLayout, team: number, position: Vec3) {
  return Math.abs(position.y - layout.site(team).y) < 2 && deliveryOffsets.some(offset => {
    const spot = layout.site(team, offset);
    return Math.hypot(position.x - spot.x, position.z - spot.z) < deliveryReach;
  });
}

/** Colocar tarda (ODD-08): 3 s con la base en 0 %, sube parejo hasta 5 s con la base completa y las mejoras. */
export function placeSeconds(built: number) {
  return 3 + 2 * Math.min(1, Math.max(0, built) / BASE_COMPLETE);
}
export const placeTicks = (built: number) => Math.round(placeSeconds(built) * 30);

export const requestedMaterial = (built: number) => nextBaseStage(built)?.material ?? "pintura";

/** Aviso tras colocar un paquete; `built` ya incluye ese paquete. */
export function progressNotice(built: number) {
  if (built > BASE_COMPLETE) return "✓ Mejora instalada";
  let before = 0;
  for (const stage of workPlan) {
    const done = built - before;
    before += stage.total;
    if (built > before) continue;
    if (done < stage.total) return "✓ " + stage.name + " " + done + "/" + stage.total;
    const next = nextBaseStage(built);
    return next ? "✓ " + stage.name + " listos · Ahora buscá " + next.material : "✓ Casa lista";
  }
  return "✓ Mejora instalada";
}
