export const movement = {
  walk: 5, sprint: 8, jump: 6, gravity: -18, capsuleHalfSegment: 0.5, radius: 0.35,
} as const;

export const neighborhoodSolids = [
  { x: 0, y: -0.5, z: 0, width: 90, height: 1, depth: 90 },
  { x: 0, y: 2, z: -1, width: 8, height: 4, depth: 5 },
  ...[-15, 15].flatMap(x => [-14, 14].map(z => ({
    x, y: 1.6, z, width: 8, height: 3.2, depth: 5,
  }))),
  ...[-1, 1].flatMap(sign => [
    { x: sign * 43, y: 3, z: 0, width: 1, height: 6, depth: 88 },
    { x: 0, y: 3, z: sign * 43, width: 88, height: 6, depth: 1 },
  ]),
];
