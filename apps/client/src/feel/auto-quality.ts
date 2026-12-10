import type * as T from "three";
import type { GameSettings } from "./settings";

/**
 * Calidad automática: mira cuánto tardan los cuadros y, si la PC no llega, baja la resolución de a poco
 * (hasta 0,6). Cuando sobra margen por un rato, la vuelve a subir hasta la de calidad Media.
 * Solo actúa con la calidad en «Automática».
 */
export function createAutoQuality(renderer: T.WebGLRenderer, settings: GameSettings, window = 90) {
  let sum = 0, count = 0, calm = 0;
  const floor = .6, ceiling = () => Math.min(globalThis.devicePixelRatio || 1, 1.5);
  return {
    /** interval: milisegundos desde el cuadro anterior; target: los que debería tardar (16,7 a 60 FPS). */
    frame(interval: number, target: number) {
      if (settings.value.quality !== "auto" || interval > 250) return;
      sum += interval; count++;
      if (count < window) return;
      const average = sum / count, ratio = renderer.getPixelRatio();
      sum = 0; count = 0;
      if (average > target * 1.2 && ratio > floor) { renderer.setPixelRatio(Math.max(floor, +(ratio * .85).toFixed(2))); calm = 0; }
      else if (average < target * 1.05) {
        if (++calm >= 4 && ratio < ceiling()) { renderer.setPixelRatio(Math.min(ceiling(), +(ratio + .1).toFixed(2))); calm = 0; }
      } else calm = 0;
    },
    get ratio() { return renderer.getPixelRatio(); },
  };
}
