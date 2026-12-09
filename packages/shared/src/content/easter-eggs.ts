import type { Vec3 } from "../protocol";

export type EggReward = { money: number } | { freeSpin: true } | { boostSeconds: number };
export interface EasterEgg {
  id: string; name: string; position: Vec3; reward: EggReward; message: string;
}

/**
 * Sorpresas escondidas por el barrio oficial. Cada vecino puede encontrar cada una una vez por ronda.
 * Están lejos de las calles x = ±7 por donde caminan los bots.
 */
export const EASTER_EGGS: readonly EasterEgg[] = [
  { id: "ovni", name: "Platito volador", position: { x: 46, y: 1.35, z: -46 }, reward: { money: 8 },
    message: "Un plato volador del tamaño de un plato. Dejó $8 de propina intergaláctica." },
  { id: "fantasma", name: "Fantasma de la casa abandonada", position: { x: -42, y: 0, z: -23.6 }, reward: { money: 6 },
    message: "El fantasma de la casa abandonada te devolvió un vuelto de 1998: $6." },
  { id: "tesoro", name: "Cofre enterrado", position: { x: -47, y: 0, z: 46 }, reward: { money: 12 },
    message: "¡La cruz marcaba un cofre! Adentro: $12 y un caramelo de miel." },
  { id: "gato", name: "Gato del kiosco", position: { x: -32, y: 0, z: -2.5 }, reward: { freeSpin: true },
    message: "El gato del kiosco te guiñó un ojo: tu próxima tirada de la Ruleta del barrio es gratis." },
  { id: "enano", name: "Enanito dorado", position: { x: 48.4, y: 0, z: 48.4 }, reward: { money: 10 },
    message: "Un enanito de oro (bah, pintado). Lo empeñaste en $10." },
  { id: "mate", name: "Mate cebado", position: { x: -15.9, y: 0, z: -21.5 }, reward: { boostSeconds: 30 },
    message: "Un mate recién cebado al lado del banco. ¡Saltás más alto por 30 segundos!" },
  { id: "grafiti", name: "Grafiti misterioso", position: { x: -51.45, y: 1.4, z: 6 }, reward: { money: 2 },
    message: "El grafiti dice: «el poste más lejano de la fila guarda algo». Alguien pegó $2 con cinta." },
  { id: "moneda", name: "Moneda de colección", position: { x: -5.6, y: 0, z: -38.6 }, reward: { money: 15 },
    message: "Una moneda de un peso de 1992 al pie del poste. Un coleccionista te la compra en $15." },
];

/** El huevo de pascua más cercano al alcance de la mano. */
export function nearestEgg(position: Vec3, reach = 1.8) {
  let best: EasterEgg | undefined, distance = reach;
  for (const egg of EASTER_EGGS) {
    const d = Math.hypot(egg.position.x - position.x, egg.position.z - position.z);
    if (d < distance) { distance = d; best = egg; }
  }
  return best;
}
