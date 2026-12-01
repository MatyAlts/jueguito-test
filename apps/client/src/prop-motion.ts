import type { Vec3 } from "../../../packages/shared/src/protocol";

export const grabSeconds = .22;
const landSeconds = .28;

export interface MotionInput {
  target: Vec3;
  holder: string | null;
  /** Solo los paquetes y objetos livianos flotan cuando están quietos. */
  floats: boolean;
  focused: boolean;
  /** Velocidad horizontal de quien lo lleva, en m/s. */
  holderSpeed: number;
}
export interface Pose { x: number; y: number; z: number; sx: number; sy: number; sz: number; tilt: number }
interface Track {
  at: number; holder: string | null; shown: Vec3; target: Vec3;
  grabAt: number; from: Vec3; landAt: number; fall: number; still: number; focus: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Movimiento decorativo de objetos: solo cambia lo que se dibuja, nunca la física. */
export function createPropMotion() {
  const tracks = new Map<string, Track>();
  function pose(id: string, input: MotionInput, seconds: number, calm: boolean): Pose {
    const { target, holder } = input;
    const result: Pose = { x: target.x, y: target.y, z: target.z, sx: 1, sy: 1, sz: 1, tilt: 0 };
    let track = tracks.get(id);
    const dt = track ? seconds - track.at : 0;
    // Una repetición o una pausa saltan en el tiempo: se empieza de nuevo sin arcos.
    if (!track || dt < 0 || dt > .5 || calm) {
      track = { at: seconds, holder, shown: { ...target }, target: { ...target },
        grabAt: -9, from: { ...target }, landAt: -9, fall: 0, still: 0, focus: 0 };
      tracks.set(id, track);
      if (calm) return result;
    }
    if (holder && holder !== track.holder) {
      track.grabAt = seconds;
      track.from = { ...track.shown };
    }
    if (dt > 0) {
      const moved = Math.hypot(target.x - track.target.x, target.y - track.target.y, target.z - track.target.z);
      const speedY = (target.y - track.target.y) / dt;
      if (!holder && track.fall < -2.5 && speedY > -.6) track.landAt = seconds;
      track.fall = holder ? 0 : speedY;
      track.still = !holder && moved < .004 ? track.still + dt : 0;
      track.focus = mix(track.focus, input.focused && !holder ? 1 : 0, 1 - Math.exp(-dt * 14));
    }
    track.at = seconds; track.holder = holder; track.target = { ...target };

    const phase = id.length + id.charCodeAt(id.length - 1);
    if (input.floats && track.still > .6) {
      const ease = Math.min(1, (track.still - .6) * 2);
      result.y += ease * (.05 + .05 * Math.sin(seconds * 2.6 + phase));
      result.tilt = ease * .035 * Math.sin(seconds * 1.7 + phase);
    }
    if (track.focus > .01) {
      result.y += .12 * track.focus;
      result.sx = result.sy = result.sz = 1 + .16 * track.focus;
    }
    const grab = (seconds - track.grabAt) / grabSeconds;
    if (holder && grab >= 0 && grab < 1) {
      const t = 1 - (1 - grab) ** 3;
      result.x = mix(track.from.x, result.x, t);
      result.z = mix(track.from.z, result.z, t);
      result.y = mix(track.from.y, result.y, t) + .35 * Math.sin(Math.PI * t);
      const squash = Math.sin(Math.PI * Math.min(1, grab * 2.5)) * .18;
      result.sx *= 1 + squash; result.sz *= 1 + squash; result.sy *= 1 - squash;
    } else if (holder) {
      const stride = Math.min(1, input.holderSpeed / 5);
      result.y += stride * .07 * Math.abs(Math.sin(seconds * 8.4));
      result.tilt = stride * .06 * Math.sin(seconds * 8.4);
    }
    const land = (seconds - track.landAt) / landSeconds;
    if (!holder && land >= 0 && land < 1) {
      const squash = .3 * Math.sin(land * Math.PI * 2) * (1 - land);
      result.sx *= 1 + squash; result.sz *= 1 + squash; result.sy *= 1 - squash;
    }
    track.shown = { x: result.x, y: result.y, z: result.z };
    return result;
  }
  function forget(id: string) { tracks.delete(id); }
  return { pose, forget };
}
