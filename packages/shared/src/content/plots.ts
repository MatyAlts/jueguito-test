/** Centro de la parcela de cada pareja. */
export function plotCenter(team: number) {
  return { x: team % 2 ? 19 : -19, z: team < 2 ? -18 : 18 };
}
/** Frente de la obra: donde se entregan materiales y trabajan los vecinos. */
export function plotFront(team: number) {
  const { x, z } = plotCenter(team);
  return { x, y: 0, z: z + 4 };
}
/** Árboles del borde, por fuera de las parcelas. */
export const treeSpots = Array.from({ length: 32 }, (_, i) => {
  const angle = i * 2.4, r = 37 + i % 5;
  return { x: Math.sin(angle) * r, z: Math.cos(angle) * r };
});
