export function supplyDock(team: number, slot = 0) {
  return { x: (team % 2 ? 1 : -1) * (9 + slot * 1.3), y: .4, z: team < 2 ? 2 : 6 };
}
