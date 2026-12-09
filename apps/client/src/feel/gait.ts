import type { Vec3 } from "../../../../packages/shared/src/protocol";

/**
 * Balanceo de cámara al caminar y amortiguación al caer. Solo cambia lo que se ve:
 * la posición del vecino sigue saliendo de la física.
 */
export function createGait() {
  let last: Vec3 | undefined, amount = 0, phase = 0, falling = 0, dip = 0;
  return {
    frame(view: Vec3, dt: number, still: boolean) {
      if (!last || dt <= 0) { last = { ...view }; return { lift: 0, side: 0, nod: 0, roll: 0 }; }
      const speed = Math.hypot(view.x - last.x, view.z - last.z) / dt;
      const drop = last.y - view.y;
      // Contar la caída permite que un salto largo aterrice más fuerte que un escalón.
      if (drop > .002) falling += drop;
      else if (falling > .25) { dip = Math.min(.17, falling * .085); falling = 0; }
      else if (drop <= 0) falling = 0;
      last = { ...view };
      const grounded = falling < .05;
      amount += ((still || !grounded ? 0 : Math.min(1, speed / 6.3)) - amount) * (1 - Math.exp(-dt * 9));
      phase += dt * (5.5 + speed * .9);
      dip *= Math.exp(-dt * 9);
      if (still) return { lift: 0, side: 0, nod: 0, roll: 0 };
      return {
        lift: Math.abs(Math.sin(phase)) * .045 * amount - .02 * amount - dip,
        side: Math.cos(phase) * .028 * amount,
        nod: -dip * .35,
        roll: Math.cos(phase) * .006 * amount,
      };
    },
  };
}
