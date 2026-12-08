import { abandonedHouse } from "./street.js";

/** Centro de la parcela de cada pareja. */
export function plotCenter(team: number) {
  return { x: team % 2 ? 24 : -24, z: team < 2 ? -23 : 23 };
}
/** Frente de la obra: donde se entregan materiales y trabajan los vecinos. */
export function plotFront(team: number) {
  const { x, z } = plotCenter(team);
  return { x, y: 0, z: z + 4 };
}
/** Árboles del borde, por fuera de las parcelas. */
export const treeSpots = Array.from({ length: 40 }, (_, i) => {
  const angle = i * 2.4, r = 46 + i % 5;
  return { x: Math.sin(angle) * r, z: Math.cos(angle) * r };
}).filter(p => Math.hypot(p.x - abandonedHouse.x, p.z - abandonedHouse.z) > 5);
