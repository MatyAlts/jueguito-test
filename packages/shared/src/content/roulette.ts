/** Premios de la Ruleta del barrio, el puesto de al lado del súper de Don Tito. */
export const DECOR = [
  { id: "flamenco", name: "Flamenco rosa" },
  { id: "enano", name: "Enanito de jardín" },
  { id: "guirnalda", name: "Guirnalda de lucecitas" },
  { id: "farol", name: "Farolito colonial" },
  { id: "bebedero", name: "Bebedero de pájaros" },
] as const;
export type DecorId = typeof DECOR[number]["id"];

export const COSMETICS = [
  { id: "galera", name: "Galera de mago" },
  { id: "gorra", name: "Gorra con visera" },
  { id: "lentes", name: "Lentes de sol" },
  { id: "corona", name: "Corona de cartón" },
  { id: "antenitas", name: "Vincha con antenitas" },
] as const;
export type CosmeticId = typeof COSMETICS[number]["id"];

/** La pistola taser: el premio más fuerte del juego. */
export const TASER = {
  name: "Pistola taser",
  uses: 2,
  knockoutSeconds: 16,
  rechargeSeconds: 90,
  range: 9,
  /** Coseno del ángulo máximo entre la mira y el objetivo (unos 17°). */
  aim: .955,
} as const;

/** Cada decoración suma esto en la tasación. */
export const decorValue = 15;

export type PrizeKind = "nothing" | "small" | "big" | "item" | "decor" | "cosmetic" | "taser";
/** Pesos sobre 100. */
export const PRIZES: ReadonlyArray<{ kind: PrizeKind; weight: number; money?: number }> = [
  { kind: "nothing", weight: 33 },
  { kind: "small", weight: 20, money: 10 },
  { kind: "big", weight: 8, money: 25 },
  { kind: "item", weight: 17 },
  { kind: "decor", weight: 10 },
  { kind: "cosmetic", weight: 7 },
  { kind: "taser", weight: 5 },
];

export function rollPrize(random: number): PrizeKind {
  const total = PRIZES.reduce((sum, prize) => sum + prize.weight, 0);
  let at = random * total;
  for (const prize of PRIZES) {
    if (at < prize.weight) return prize.kind;
    at -= prize.weight;
  }
  return "nothing";
}

/**
 * Medidas de un puesto de ruleta, relativas a su centro con el frente hacia +z.
 * El mostrador queda a ~2,7 m de la rueda: con la cámara de 54° se ve la rueda entera y la aguja.
 */
export const ROULETTE_STAND = { radius: .9, axle: 1.7, width: 2.8, height: 3.2, counter: 1.9 } as const;
/** Pares de parcelas que comparten ruleta: una entre las casas 1 y 2, otra entre las 3 y 4. */
export const ROULETTE_PAIRS = [[0, 1], [2, 3]] as const;

export interface RouletteSpot { x: number; z: number; /** Giro del frente: el +z local apunta a (sin, cos). */ rotation: number }
/** Pasa un punto local del puesto al mundo. */
export function standPoint(spot: RouletteSpot, local: { x: number; y?: number; z: number }) {
  const c = Math.cos(spot.rotation), s = Math.sin(spot.rotation);
  return { x: spot.x + local.x * c + local.z * s, y: local.y ?? 0, z: spot.z - local.x * s + local.z * c };
}
/** Donde se para el vecino para tirar: frente del mostrador. */
export const counterFront = (spot: RouletteSpot) => standPoint(spot, { x: 0, z: ROULETTE_STAND.counter + .15 });
