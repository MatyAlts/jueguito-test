import { building as b } from "./building.js";

/**
 * Opciones de la partida que elige el anfitrión en la sala previa (ODD-10). Sabotajes y eventos
 * del barrio quedan siempre prendidos (pedido del usuario).
 */
export interface MatchOptions {
  minutes: 7 | 10 | 15;
  /** Hasta cuántos vecinos por pareja completan los bots. */
  bots: 0 | 1 | 2;
  difficulty: "calm" | "normal" | "spicy";
  /** Solo cambia la luz: el reloj de la partida sigue igual. */
  sky: "cycle" | "day" | "night";
  /** Temprano: la noche llega a la mitad de la partida. */
  dusk: "normal" | "early";
}

export const defaultMatchOptions: MatchOptions = { minutes: 10, bots: 2, difficulty: "normal", sky: "cycle", dusk: "normal" };

const pick = <T>(value: unknown, allowed: readonly T[], fallback: T) => allowed.includes(value as T) ? value as T : fallback;

/** Lo que llega de la red se acepta solo si es una opción válida; lo demás queda como estaba. */
export function cleanMatchOptions(raw: unknown, base: MatchOptions = defaultMatchOptions): MatchOptions {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    minutes: pick(v.minutes, [7, 10, 15] as const, base.minutes),
    bots: pick(v.bots, [0, 1, 2] as const, base.bots),
    difficulty: pick(v.difficulty, ["calm", "normal", "spicy"] as const, base.difficulty),
    sky: pick(v.sky, ["cycle", "day", "night"] as const, base.sky),
    dusk: pick(v.dusk, ["normal", "early"] as const, base.dusk),
  };
}

export interface MatchClock { duration: number; afternoon: number; night: number; bell: number; victory: number }

/**
 * Momentos de la partida en segundos. Normal: los de siempre, escalados a la duración (la noche al 69 %).
 * Temprano: la tarde al 25 % y la noche a la mitad; la campana y la victoria se corren con ella.
 */
export function matchClock(duration: number, dusk: MatchOptions["dusk"] = "normal"): MatchClock {
  const scale = duration / b.standardSeconds;
  const night = dusk === "early" ? duration * .5 : b.nightAt * scale;
  const shift = night - b.nightAt * scale;
  return {
    duration,
    afternoon: dusk === "early" ? duration * .25 : b.afternoonAt * scale,
    night,
    bell: b.earliestBell * scale + shift,
    victory: b.earliestVictory * scale + shift,
  };
}

export function describeMatchOptions(o: MatchOptions) {
  const bots = o.bots === 0 ? "sin bots" : o.bots + " por pareja · " + { calm: "tranquilos", normal: "normales", spicy: "picantes" }[o.difficulty];
  const sky = o.sky === "day" ? "siempre de día" : o.sky === "night" ? "siempre de noche" : "día y noche" + (o.dusk === "early" ? " · anochece temprano" : "");
  return { minutes: o.minutes + " min", bots, sky };
}
