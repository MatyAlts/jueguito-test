import type * as T from "three";
import type { Equipment } from "../../../packages/shared/src/content/wardrobe";

/** Agrega una pieza (elipsoide) al muñeco: padre, color, posición y radios. */
type Shape = (parent: T.Object3D, color: string, x: number, y: number, z: number, width: number, height: number, depth: number) => T.Object3D;
/** Articulaciones del muñeco: cabeza, cadera (torso), brazo derecho (la mano está en ~0,08 −0,36) y piernas (pie en 0 −0,385). */
export interface Body { shape: Shape; head: T.Object3D; hip: T.Object3D; hand: T.Object3D; legs: readonly T.Object3D[] }

const both = (fn: (side: number) => void) => { for (const side of [-1, 1]) fn(side); };

/**
 * Cómo se arma cada prenda del guardarropa. La cabeza mira hacia −z; arriba del casco está a y ≈ 0,5;
 * el pecho del torso a z ≈ −0,22 y la espalda a z ≈ +0,22 (relativos a la cadera).
 */
const PARTS: Record<string, (b: Body) => void> = {
  // Cabeza
  vincha: ({ shape, head }) => { shape(head, "#c44242", 0, .258, -.035, .39, .045, .32); },
  galera: ({ shape, head }) => { shape(head, "#26222a", 0, .49, 0, .42, .03, .36); shape(head, "#26222a", 0, .66, 0, .25, .2, .22); shape(head, "#c44242", 0, .53, 0, .26, .04, .23); },
  gorra: ({ shape, head }) => { shape(head, "#2f6fb0", 0, .5, 0, .31, .1, .27); shape(head, "#24538a", 0, .47, -.29, .22, .025, .17); },
  corona: ({ shape, head }) => {
    shape(head, "#f2c230", 0, .5, 0, .31, .05, .27);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; shape(head, "#f7d65a", Math.sin(a) * .25, .57, Math.cos(a) * .21, .05, .08, .05); }
  },
  antenitas: ({ shape, head }) => both(side => { shape(head, "#2b2b2b", side * .11, .6, 0, .018, .14, .018); shape(head, "#e8457a", side * .12, .76, 0, .06, .06, .06); }),
  boina: ({ shape, head }) => { shape(head, "#4a3b33", .04, .46, 0, .38, .08, .32); shape(head, "#4a3b33", .04, .55, 0, .035, .035, .035); },
  pompon: ({ shape, head }) => { shape(head, "#d9534f", 0, .46, 0, .38, .16, .31); shape(head, "#f3e9dc", 0, .36, 0, .4, .05, .32); shape(head, "#fff4e0", 0, .66, 0, .09, .09, .09); },
  paja: ({ shape, head }) => { shape(head, "#e3c46b", 0, .47, 0, .62, .03, .52); shape(head, "#e3c46b", 0, .57, 0, .27, .12, .24); shape(head, "#8b3a2b", 0, .52, 0, .28, .03, .25); },
  bombero: ({ shape, head }) => { shape(head, "#c0392b", 0, .45, 0, .4, .2, .33); shape(head, "#c0392b", 0, .38, .16, .42, .04, .3); shape(head, "#f5b843", 0, .5, -.31, .08, .08, .02); },
  chef: ({ shape, head }) => { shape(head, "#f4f1ea", 0, .44, 0, .36, .07, .3); shape(head, "#f4f1ea", 0, .64, 0, .32, .2, .27); },
  vikingo: ({ shape, head }) => {
    shape(head, "#9aa3a8", 0, .44, 0, .38, .18, .31);
    both(side => { shape(head, "#f3ead2", side * .38, .58, 0, .06, .16, .06).rotation.z = side * -.5; });
  },
  rulero: ({ shape, head }) => { for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; shape(head, i % 2 ? "#e7a6c1" : "#9ad0e6", Math.sin(a) * .22, .46, Math.cos(a) * .17, .08, .07, .08); } },
  copadorada: ({ shape, head }) => { shape(head, "#d4a017", 0, .49, 0, .42, .03, .36); shape(head, "#d4a017", 0, .66, 0, .25, .2, .22); shape(head, "#26222a", 0, .53, 0, .26, .04, .23); },
  // Cara
  // El frente de los ojos queda en z ≈ −0,36: los anteojos van delante.
  lectura: ({ shape, head }) => { both(side => { shape(head, "#8c5a4a", side * .157, .17, -.37, .13, .02, .02); shape(head, "#8c5a4a", side * .157, .0, -.37, .11, .014, .014); }); shape(head, "#8c5a4a", 0, .1, -.38, .05, .012, .012); },
  lentes: ({ shape, head }) => { both(side => shape(head, "#1d1f26", side * .157, .08, -.37, .135, .095, .02)); shape(head, "#1d1f26", 0, .1, -.38, .06, .016, .016); },
  manubrio: ({ shape, head }) => both(side => {
    shape(head, "#3b2a22", side * .1, -.09, -.3, .12, .03, .05).rotation.z = side * .25;
    shape(head, "#3b2a22", side * .21, -.05, -.28, .035, .035, .035);
  }),
  candado: ({ shape, head }) => { shape(head, "#4a3426", 0, -.21, -.24, .14, .1, .08); shape(head, "#4a3426", 0, -.1, -.3, .14, .025, .04); },
  parche: ({ shape, head }) => { shape(head, "#1b1b1b", .157, .08, -.37, .12, .11, .02); shape(head, "#1b1b1b", 0, .17, -.02, .4, .02, .31).rotation.z = -.35; },
  antifaz: ({ shape, head }) => { shape(head, "#222222", 0, .08, -.29, .36, .09, .03); },
  payaso: ({ shape, head }) => { shape(head, "#e53935", 0, -.016, -.34, .12, .11, .11); },
  // Cuello y pecho
  bufanda: ({ shape, hip }) => { shape(hip, "#1f5fa8", 0, .6, 0, .25, .07, .19); shape(hip, "#1f5fa8", .1, .42, -.2, .06, .17, .03); },
  mono: ({ shape, hip }) => { both(side => shape(hip, "#b71c1c", side * .05, .58, -.2, .06, .04, .03)); shape(hip, "#8e1414", 0, .58, -.215, .025, .025, .025); },
  tiradores: ({ shape, hip }) => both(side => { shape(hip, "#6d4c41", side * .12, .3, -.205, .03, .3, .02); shape(hip, "#6d4c41", side * .12, .3, .205, .03, .3, .02); }),
  pijama: ({ shape, hip }) => { for (let i = 0; i < 4; i++) shape(hip, "#f2d594", 0, .14 + i * .087, -.153, .24, .02, .08); },
  chaleco: ({ shape, hip }) => { shape(hip, "#c6e03b", 0, .3, 0, .335, .3, .232); for (const y of [.22, .36]) shape(hip, "#e8e8e8", 0, y, 0, .338, .025, .235); },
  delantal: ({ shape, hip }) => { shape(hip, "#7b3f2a", 0, .2, -.2, .24, .3, .04); shape(hip, "#7b3f2a", 0, .55, -.12, .15, .02, .1); },
  medalla: ({ shape, hip }) => { shape(hip, "#1f5fa8", 0, .48, -.2, .04, .1, .02); shape(hip, "#f5b843", 0, .38, -.225, .06, .06, .02); },
  // Espalda
  mochila: ({ shape, hip }) => { shape(hip, "#5d7a4a", 0, .33, .29, .24, .28, .12); shape(hip, "#4a6339", 0, .22, .39, .16, .1, .04); },
  tanque: ({ shape, hip }) => { shape(hip, "#2a2a2a", 0, .36, .32, .16, .32, .16); shape(hip, "#444444", 0, .68, .32, .12, .04, .12); },
  capa: ({ shape, hip }) => { shape(hip, "#c62828", 0, .2, .27, .3, .45, .04); shape(hip, "#c62828", 0, .6, .2, .26, .05, .08); },
  alas: ({ shape, hip }) => both(side => { shape(hip, "#d7b98e", side * .32, .45, .3, .3, .16, .03).rotation.z = side * .35; }),
  tortuga: ({ shape, hip }) => { shape(hip, "#4e7d3a", 0, .3, .27, .33, .36, .14); shape(hip, "#6b9e52", 0, .36, .4, .12, .12, .03); },
  guitarra: ({ shape, hip }) => { shape(hip, "#a8642c", .08, .18, .3, .16, .2, .06).rotation.z = .5; shape(hip, "#5b3a1e", -.12, .55, .3, .03, .25, .03).rotation.z = .5; },
  // En la mano (brazo derecho)
  llave: ({ shape, hand }) => { shape(hand, "#8a9399", .08, -.42, -.12, .025, .025, .14); shape(hand, "#8a9399", .08, -.42, -.27, .06, .03, .04); },
  matamoscas: ({ shape, hand }) => { shape(hand, "#2e7d32", .08, -.36, -.2, .02, .02, .22); shape(hand, "#2e7d32", .08, -.36, -.46, .1, .012, .1); },
  plumero: ({ shape, hand }) => { shape(hand, "#6d4c41", .08, -.25, -.05, .02, .2, .02); shape(hand, "#e9a3c0", .08, -.04, -.05, .09, .12, .09); },
  mate: ({ shape, hand }) => { shape(hand, "#6b8e23", .08, -.3, -.1, .06, .07, .06); shape(hand, "#c0c0c0", .1, -.2, -.1, .008, .06, .008); },
  paraguas: ({ shape, hand }) => { shape(hand, "#555555", .08, -.1, -.02, .015, .3, .015); shape(hand, "#283593", .08, .22, -.02, .45, .08, .45); },
  globo: ({ shape, hand }) => { shape(hand, "#dddddd", .08, 0, -.02, .004, .38, .004); shape(hand, "#ec407a", .08, .48, -.02, .14, .17, .14); },
  trofeo: ({ shape, hand }) => { shape(hand, "#5b3a1e", .08, -.38, -.12, .06, .03, .06); shape(hand, "#f5b843", .08, -.3, -.12, .04, .07, .04); shape(hand, "#f5b843", .08, -.2, -.12, .1, .08, .1); },
  burbujas: ({ shape, hand }) => { shape(hand, "#4fc3f7", .08, -.37, -.12, .04, .05, .12); shape(hand, "#81d4fa", .08, -.3, -.08, .04, .04, .04); },
  olla: ({ shape, hand }) => { shape(hand, "#b0bec5", .15, -.33, -.05, .03, .22, .22); shape(hand, "#555555", .19, -.33, -.05, .02, .05, .02); },
  lupa: ({ shape, hand }) => { shape(hand, "#8d6e63", .08, -.4, -.1, .02, .02, .1); shape(hand, "#cfd8dc", .08, -.4, -.26, .08, .08, .015); },
  // Calzado (las dos piernas)
  rojas: ({ shape, legs }) => legs.forEach(leg => { shape(leg, "#d32f2f", 0, -.385, -.044, .15, .12, .2); shape(leg, "#f5f5f5", 0, -.45, -.044, .152, .03, .202); }),
  ojotas: ({ shape, legs }) => legs.forEach(leg => { shape(leg, "#f2f2f2", 0, -.33, -.03, .128, .1, .14); shape(leg, "#3b6db3", 0, -.46, -.044, .15, .03, .2); }),
  goma: ({ shape, legs }) => legs.forEach(leg => { shape(leg, "#f9a825", 0, -.34, -.03, .15, .18, .2); }),
  patines: ({ shape, legs }) => legs.forEach(leg => { shape(leg, "#7e57c2", 0, -.37, -.044, .15, .13, .2); for (const z of [-.14, .06]) shape(leg, "#333333", 0, -.52, z, .04, .05, .05); }),
  dorados: ({ shape, legs }) => legs.forEach(leg => { shape(leg, "#ffd54f", 0, -.385, -.044, .15, .12, .2); }),
};

/** ¿Hay piezas para esta prenda? (Las pruebas lo controlan para todo el catálogo.) */
export const hasParts = (id: string) => id in PARTS;

/** Viste al muñeco con lo que tiene puesto; el accesorio de la ruleta de esa partida manda sobre su lugar. */
export function dress(body: Body, equipment: Equipment = {}) {
  for (const id of Object.values(equipment)) if (id) PARTS[id]?.(body);
}
