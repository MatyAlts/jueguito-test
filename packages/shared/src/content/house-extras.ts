/**
 * Ambientes y muebles comprados en cada casa (ODD-09). El cliente los dibuja y la física les pone
 * colisión con estas mismas posiciones, relativas al centro de la parcela: antes se los atravesaba.
 */
export interface HouseExtras { rooms?: readonly string[]; furniture?: readonly { id: string }[] }

/** Ambientes: tres por fila detrás de la casa. */
export const roomSpot = (i: number) => ({ x: (i % 3 - 1) * 2.5, z: -4.2 - Math.floor(i / 3) * 2 });
/** Muebles: columnas de seis al costado de la casa. */
export const furnitureSpot = (i: number) => ({ x: -5.4 + Math.floor(i / 6) * .95, z: -2.4 + (i % 6) * .95 });
/** Muebles con respaldo: el respaldo sube hasta 1 m. */
export const hasBackrest = (id: string) => id === "sillón" || id === "reposera";

export function houseExtraSolids(house: HouseExtras) {
  return [
    ...(house.rooms ?? []).map((_, i) => ({ ...roomSpot(i), y: .45, width: 2.2, height: .9, depth: 1.8 })),
    ...(house.furniture ?? []).map((f, i) => hasBackrest(f.id)
      ? { ...furnitureSpot(i), y: .5, width: .82, height: 1, depth: .72 }
      : { ...furnitureSpot(i), y: .31, width: .82, height: .62, depth: .72 }),
  ];
}

/** Clave que cambia cuando hay que rehacer las colisiones de una casa. */
export const extrasKey = (house: HouseExtras) =>
  (house.rooms?.length ?? 0) + "/" + (house.furniture ?? []).map(f => f.id).join(",");
