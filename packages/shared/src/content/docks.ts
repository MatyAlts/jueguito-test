/** Paquetes por corralón: de sobra para que tu pareja no lo deje vacío. */
export const parcelsPerDock = 4;
/** Separación entre paquetes de un corralón. */
export const dockSpacing = { x: 1.5, z: 1.2 };
export function supplyDock(team: number, slot = 0) {
  return { x: (team % 2 ? 1 : -1) * (15.5 + slot * dockSpacing.x), y: .4, z: team < 2 ? -8.5 : 8.5 };
}
