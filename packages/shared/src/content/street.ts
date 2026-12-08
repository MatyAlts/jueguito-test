/** Mobiliario fijo del barrio: el dibujo y las colisiones salen de las mismas posiciones. */
const box = (x: number, y: number, z: number, width: number, height: number, depth: number) =>
  ({ x, y, z, width, height, depth });

export const lampSpots = [-1, 1].flatMap(side => [-22, 22].map(z => ({ x: side * 4.6, z })));
/** Lejos de las calles laterales (x = ±7) por donde caminan los vecinos. */
export const benchSpots = lampSpots.map(({ x, z }) => ({ x: Math.sign(x) * 14, z }));
export const poleSpots = [-38, -16, 6, 28].map(z => ({ x: -5, z }));
export const standSpots = {
  kiosk: { x: -32, z: 1 },
  club: { x: 0, z: 33 },
};
export const abandonedHouse = { x: -42, z: -23 };

const stand = ({ x, z }: { x: number; z: number }) => [
  box(x, 1.4, z - 2, 5.8, 2.4, .24),
  ...[-1, 1].map(side => box(x + side * 2.75, 1.4, z, .21, 2.5, 4)),
  box(x + .95, .62, z + 1.82, 2.35, .85, .5),
];

export const streetSolids = [
  ...lampSpots.map(({ x, z }) => box(x, 1.85, z, .3, 3.7, .3)),
  ...benchSpots.map(({ x, z }) => box(x, .65, z + .1, 2.2, 1.3, .75)),
  ...poleSpots.map(({ x, z }) => box(x, 3, z, .28, 6, .28)),
  ...Object.values(standSpots).flatMap(stand),
  ...[-1, 1].flatMap(side => [
    box(abandonedHouse.x + side * 2.3, 1.5, abandonedHouse.z + 1, 1.42, 2.7, .33),
    box(abandonedHouse.x + side * 2.9, 1.5, abandonedHouse.z - 1, .28, 2.65, 4.6),
  ]),
];

/** Relativo al centro de cada parcela: cerco, tanque, macetas, buzón y tendedero. */
export const plotSolids = [
  box(-1, .5, -5.6, 10.4, 1, .24),
  ...[-.6, .6].map(dx => box(5.1 + dx, 1.1, -4.1, .12, 2.2, .12)),
  box(5.7, .4, 1.6, 1.85, .8, .46),
  box(-6.6, .75, 5.9, .56, 1.5, .4),
  ...[-2.6, 2.6].map(x => box(x, 1.25, -5.3, .16, 2.5, .16)),
];

/** Medidas del corralón relativas a su primer paquete. */
export function dockYard(team: number) {
  return { middle: team % 2 ? .85 : -.85, half: 2.6, back: -2.2 };
}
export function dockSolids(team: number) {
  const { middle, half, back } = dockYard(team);
  return [-1, 1].map(side => box(middle + side * half, 1.7, back, .2, 3.4, .2));
}
