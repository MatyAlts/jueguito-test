/** Paquetes por corralón: de sobra para que tu pareja no lo deje vacío. */
export const parcelsPerDock = 4;
export function supplyDock(team: number, slot = 0) {
  return { x: (team % 2 ? 1 : -1) * (12 + slot * 1.3), y: .4, z: team < 2 ? -6.5 : 6.5 };
}
