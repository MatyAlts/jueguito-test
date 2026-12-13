import type { Synth } from "./synth";

/**
 * Efectos del barrio (ODD-11), sintetizados con capas de ruido y tonos para que suenen a cosas
 * reales: pasos, golpes, martillazos, la caja de Tito, el taser. Cada receta recibe la salida ya
 * ubicada en el espacio y una intensidad de 0 a 1.
 */
type Recipe = (s: Synth, out: AudioNode, t: number, k: number) => number;
const r = (min: number, max: number) => min + Math.random() * (max - min);

export const recipes: Record<string, Recipe> = {
  /** Paso en tierra o vereda: golpe sordo y roce de suela. */
  step: (s, out, t, k) => {
    s.noise(out, t, { kind: "brown", filter: "lowpass", freq: r(380, 520), gain: .5 * k, attack: .004, decay: .07 });
    s.noise(out, t + .01, { filter: "bandpass", freq: r(1800, 2600), q: 1.4, gain: .05 * k, decay: .05 });
    return .1;
  },
  /** Paso en el piso de madera del súper. */
  stepWood: (s, out, t, k) => {
    s.tone(out, t, { type: "sine", freq: r(150, 175), freqEnd: 90, gain: .22 * k, attack: .002, decay: .08 });
    s.noise(out, t, { filter: "bandpass", freq: r(900, 1300), q: 2, gain: .12 * k, decay: .05 });
    return .1;
  },
  jump: (s, out, t, k) => {
    s.noise(out, t, { filter: "bandpass", freq: 500, freqEnd: 1600, q: 1.2, gain: .12 * k, attack: .02, decay: .14 });
    return .2;
  },
  land: (s, out, t, k) => {
    s.noise(out, t, { kind: "brown", filter: "lowpass", freq: 300, gain: .8 * k, attack: .003, decay: .14 });
    s.noise(out, t + .02, { kind: "pink", filter: "bandpass", freq: 700, q: .8, gain: .12 * k, decay: .18 });
    return .25;
  },
  /** Manotazo: roce de ropa y un toque. */
  grab: (s, out, t, k) => {
    s.noise(out, t, { kind: "pink", filter: "bandpass", freq: 1400, q: 1, gain: .18 * k, attack: .01, decay: .08 });
    s.tone(out, t + .03, { type: "sine", freq: 210, freqEnd: 150, gain: .12 * k, decay: .06 });
    return .15;
  },
  throw: (s, out, t, k) => {
    s.noise(out, t, { filter: "bandpass", freq: 1800, freqEnd: 500, q: 1.5, gain: .18 * k, attack: .015, decay: .22 });
    return .3;
  },
  /** Ruedita: un clic de trinquete que sube de tono a medida que avanza (k = avance). */
  tick: (s, out, t, k) => {
    s.noise(out, t, { filter: "highpass", freq: 2800, gain: .12, decay: .02 });
    s.tone(out, t, { type: "triangle", freq: 520 + k * 420, gain: .05, decay: .05 });
    return .06;
  },
  /** Material colocado: tres martillazos y un ding. */
  build: (s, out, t, k) => {
    for (let i = 0; i < 3; i++) {
      const at = t + i * .13;
      s.tone(out, at, { type: "sine", freq: 130, freqEnd: 70, gain: .45 * k, attack: .002, decay: .12 });
      s.noise(out, at, { filter: "bandpass", freq: 2400, q: 2.5, gain: .2 * k, decay: .06 });
    }
    s.bell(out, t + .42, 880, .12 * k, .7, 2.76, 1.4);
    return 1.2;
  },
  /** Se cortó la ruedita: zumbido que cae. */
  cut: (s, out, t) => {
    s.tone(out, t, { type: "sawtooth", freq: 320, freqEnd: 120, gain: .08, decay: .3, lowpass: 1200 });
    return .4;
  },
  /** Porrazo: golpe grave, polvo y un silbido que cae (de dibujo animado). */
  fall: (s, out, t, k) => {
    s.noise(out, t, { kind: "brown", filter: "lowpass", freq: 260, gain: 1 * k, attack: .002, decay: .25 });
    s.noise(out, t + .03, { kind: "pink", filter: "bandpass", freq: 900, q: .7, gain: .2 * k, decay: .35 });
    s.tone(out, t + .05, { type: "sine", freq: 1400, freqEnd: 300, gain: .07 * k, attack: .02, decay: .5, vibrato: 25 });
    return .7;
  },
  /** Taser: zumbido eléctrico con chispas. */
  zap: (s, out, t, k) => {
    s.tone(out, t, { type: "sawtooth", freq: 95, gain: .14 * k, attack: .005, decay: .55, lowpass: 2400, vibrato: 400 });
    for (let i = 0; i < 9; i++) s.noise(out, t + r(0, .5), { filter: "highpass", freq: 3500, gain: r(.08, .2) * k, decay: .015 });
    return .7;
  },
  /** Caja de Tito: campanita y el cajón que se abre. */
  cash: (s, out, t, k) => {
    s.noise(out, t, { filter: "bandpass", freq: 1200, q: 3, gain: .15 * k, decay: .05 });
    s.noise(out, t + .07, { kind: "pink", filter: "lowpass", freq: 900, gain: .2 * k, attack: .01, decay: .15 });
    s.bell(out, t + .12, 1568, .1 * k, 1.1, 3.01, 1.8);
    s.bell(out, t + .12, 2093, .06 * k, 1, 3.01, 1.2);
    return 1.3;
  },
  coin: (s, out, t, k) => {
    s.bell(out, t, 1975, .07 * k, .35, 2.5, 1.3);
    s.bell(out, t + .07, 2637, .06 * k, .45, 2.5, 1.3);
    return .5;
  },
  /** Ruleta: clics que se van frenando. */
  spin: (s, out, t, k) => {
    let at = t;
    for (let i = 0; i < 26; i++) { s.noise(out, at, { filter: "highpass", freq: 3200, gain: .12 * k, decay: .015 }); at += .04 + i * i * .0009; }
    return at - t;
  },
  win: (s, out, t, k) => {
    [523, 659, 784, 1047].forEach((f, i) => s.bell(out, t + i * .09, f, .09 * k, .5, 2, 1));
    return .9;
  },
  lose: (s, out, t, k) => {
    s.tone(out, t, { type: "triangle", freq: 330, freqEnd: 220, gain: .08 * k, decay: .4 });
    return .45;
  },
  /** Logro desbloqueado: arpegio brillante. */
  achievement: (s, out, t, k) => {
    [784, 988, 1175, 1568].forEach((f, i) => s.bell(out, t + i * .07, f, .08 * k, .7, 2.01, 1.1));
    s.tone(out, t + .28, { type: "triangle", freq: 1568, gain: .05 * k, attack: .01, decay: .6, vibrato: 12 });
    return 1;
  },
  /** Campana de la casa: inauguración. */
  bell: (s, out, t, k) => {
    for (let i = 0; i < 3; i++) s.bell(out, t + i * .32, 660, .14 * k, 1.4, 1.41, 3);
    return 1.8;
  },
  goose: (s, out, t, k) => {
    for (let i = 0; i < 2; i++)
      s.tone(out, t + i * .2, { type: "sawtooth", freq: r(330, 380), freqEnd: 260, gain: .1 * k, attack: .01, decay: .14, lowpass: 1600, vibrato: 60 });
    return .5;
  },
  duck: (s, out, t, k) => {
    s.tone(out, t, { type: "square", freq: 900, freqEnd: 500, gain: .05 * k, decay: .16, lowpass: 2200 });
    return .2;
  },
  horn: (s, out, t, k) => {
    for (const [i, f] of [392, 494].entries()) s.tone(out, t + i * .22, { type: "sawtooth", freq: f, gain: .07 * k, attack: .01, decay: .2, lowpass: 1400 });
    return .5;
  },
  fuse: (s, out, t, k) => {
    for (let i = 0; i < 14; i++) s.noise(out, t + r(0, .7), { filter: "highpass", freq: 2500, gain: r(.04, .12) * k, decay: .01 });
    return .8;
  },
  notice: (s, out, t, k) => {
    s.tone(out, t, { type: "sine", freq: 784, gain: .07 * k, decay: .25 });
    s.tone(out, t + .1, { type: "sine", freq: 1047, gain: .06 * k, decay: .3 });
    return .45;
  },
  /** Trombón triste de la tasación. */
  sad: (s, out, t, k) => {
    [294, 277, 262].forEach((f, i) => s.tone(out, t + i * .4, { type: "sawtooth", freq: f, gain: .08 * k, attack: .03, decay: .35, lowpass: 900 }));
    s.tone(out, t + 1.2, { type: "sawtooth", freq: 247, freqEnd: 233, gain: .08 * k, attack: .03, decay: 1, lowpass: 900, vibrato: 30 });
    return 2.4;
  },
  /** Fanfarria cuando gana tu pareja. */
  fanfare: (s, out, t, k) => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      s.tone(out, t + i * .14, { type: "sawtooth", freq: f, gain: .07 * k, attack: .01, decay: i === 5 ? .8 : .16, lowpass: 2600 }));
    return 1.8;
  },
};
