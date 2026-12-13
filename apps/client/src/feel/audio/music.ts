import type { Synth } from "./synth";

/**
 * Cumbia de barrio compuesta por código (ODD-11). Un secuenciador de semicorcheas programa güiro,
 * bajo, tumbadora, bombo, cencerro, rasguido de guitarra y acordeón con unos 0,2 s de anticipación.
 * Cada momento del día tiene su tema; el cambio entra en el próximo compás.
 */
export type Mood = "lobby" | "morning" | "afternoon" | "night" | "appraisal" | "party";

interface Style {
  bpm: number; root: number; minor: boolean;
  /** Grado del acorde de cada compás (0 = I, 3 = IV, 4 = V). */
  chords: number[];
  /** [semicorchea, grado, duración en semicorcheas] a lo largo de los compases. */
  melody: [number, number, number][];
  bright: number; cowbell: boolean; drive: number;
}

const major = [0, 2, 4, 5, 7, 9, 11], minor = [0, 2, 3, 5, 7, 8, 11];
const morningTune: [number, number, number][] = [
  [0, 4, 2], [2, 4, 2], [4, 5, 2], [6, 4, 2], [8, 2, 4], [12, 0, 4],
  [16, 1, 2], [18, 2, 2], [20, 3, 2], [22, 4, 2], [24, 4, 6], [30, 3, 2],
  [32, 4, 2], [34, 5, 2], [36, 6, 2], [38, 5, 2], [40, 4, 4], [44, 2, 4],
  [48, 1, 2], [50, 2, 2], [52, 1, 2], [54, -1, 2], [56, 0, 8],
];
const styles: Record<Mood, Style> = {
  lobby: { bpm: 90, root: 48, minor: false, chords: [0, 4, 0, 4], melody: [[8, 4, 4], [24, 3, 6], [40, 2, 4], [56, 0, 6]], bright: 1400, cowbell: false, drive: .6 },
  morning: { bpm: 96, root: 50, minor: false, chords: [0, 4, 4, 0], melody: morningTune, bright: 2200, cowbell: false, drive: .85 },
  afternoon: {
    bpm: 102, root: 52, minor: false, chords: [0, 3, 4, 0], bright: 2600, cowbell: true, drive: 1,
    melody: [[0, 7, 1], [2, 6, 1], [3, 7, 3], [6, 4, 2], [10, 4, 1], [11, 5, 1], [12, 4, 4],
      [16, 5, 2], [18, 5, 1], [19, 6, 3], [22, 5, 2], [24, 3, 4], [28, 1, 4],
      [32, 4, 1], [33, 5, 1], [34, 6, 2], [36, 7, 2], [38, 6, 2], [40, 4, 6], [46, 2, 2],
      [48, 1, 2], [50, 2, 2], [52, 4, 2], [54, 2, 2], [56, 0, 8]],
  },
  night: {
    bpm: 88, root: 45, minor: true, chords: [0, 3, 4, 0], bright: 1100, cowbell: false, drive: .7,
    melody: [[0, 4, 6], [6, 3, 2], [8, 2, 8], [20, 2, 2], [22, 3, 2], [24, 4, 8],
      [32, 6, 4], [36, 5, 4], [40, 4, 8], [52, 3, 2], [54, 2, 2], [56, 0, 8]],
  },
  appraisal: { bpm: 76, root: 48, minor: false, chords: [0, 3, 4, 0], melody: [[0, 4, 8], [8, 5, 8], [16, 3, 8], [24, 5, 8], [32, 4, 8], [40, 6, 8], [48, 7, 16]], bright: 1800, cowbell: false, drive: .5 },
  party: { bpm: 108, root: 55, minor: false, chords: [0, 4, 4, 0], melody: morningTune, bright: 3000, cowbell: true, drive: 1.1 },
};

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);
function pitch(style: Style, degree: number, octave = 0) {
  const scale = style.minor ? minor : major, i = ((degree % 7) + 7) % 7;
  return midi(style.root + scale[i] + 12 * (Math.floor(degree / 7) + octave));
}

export function createMusic(synth: Synth, out: AudioNode) {
  let mood: Mood = "lobby", pending: Mood | undefined, step = 0, next = 0, beats = 0;

  function play(style: Style, s: number, t: number) {
    const sixteenth = 60 / style.bpm / 4, bar = Math.floor(s / 16) % style.chords.length, inBar = s % 16;
    const chord = style.chords[bar], d = style.drive;
    // Güiro: «chá-chiki» en cada tiempo.
    if (inBar % 4 === 0) synth.noise(out, t, { filter: "bandpass", freq: 3200, freqEnd: 5200, q: 1.6, gain: .05 * d, attack: .01, decay: .11 });
    else if (inBar % 4 >= 2) synth.noise(out, t, { filter: "bandpass", freq: 4800, q: 1.8, gain: .035 * d, decay: .03 });
    // Bombo suave en 1 y 3.
    if (inBar === 0 || inBar === 8) synth.tone(out, t, { freq: 105, freqEnd: 48, gain: .28 * d, attack: .002, decay: .16 });
    // Bajo: tónica y quinta con la anticipación de la cumbia.
    const bassNotes: Record<number, number> = { 0: 0, 6: 4, 8: 4, 12: 0, 14: 2 };
    if (inBar in bassNotes) {
      const f = pitch(style, chord + bassNotes[inBar], -2);
      synth.tone(out, t, { type: "triangle", freq: f, gain: .16, attack: .006, decay: inBar === 6 || inBar === 14 ? .12 : .22, lowpass: 700 });
      synth.tone(out, t, { type: "sine", freq: f / 2, gain: .1, attack: .006, decay: .2 });
    }
    // Tumbadora: abierta en el «y» del 2 y del 4, golpe chico en los contratiempos.
    if (inBar === 6 || inBar === 14) synth.tone(out, t, { freq: 190, freqEnd: 150, gain: .16 * d, attack: .002, decay: .22 });
    if (inBar === 3 || inBar === 11) synth.tone(out, t, { freq: 290, freqEnd: 250, gain: .07 * d, attack: .002, decay: .08 });
    // Cencerro en la tarde y en la fiesta.
    if (style.cowbell && inBar % 4 === 0) {
      const high = inBar % 8 === 0;
      for (const f of high ? [800, 540] : [600, 405]) synth.tone(out, t, { type: "square", freq: f, gain: .018, decay: .1, lowpass: 3000 });
    }
    // Rasguido corto de guitarra en los contratiempos.
    if (inBar % 4 === 2) for (const k of [0, 2, 4]) synth.pluck(out, t + k * .006, pitch(style, chord + k), .09, .14, .985);
    // Acordeón: dos sierras desafinadas y una cuadrada una octava abajo, con vibrato.
    const phrase = s % (16 * style.chords.length);
    for (const [at, degree, length] of style.melody) {
      if (at !== phrase) continue;
      const f = pitch(style, degree), dur = length * sixteenth * .95;
      for (const detune of [-7, 7]) synth.tone(out, t, { type: "sawtooth", freq: f, gain: .028, attack: .025, decay: dur, detune, lowpass: style.bright, vibrato: 9 });
      synth.tone(out, t, { type: "square", freq: f / 2, gain: .014, attack: .03, decay: dur, lowpass: style.bright * .7 });
    }
  }

  return {
    get mood() { return mood; },
    get beats() { return beats; },
    /** Cambia de tema en el próximo compás. */
    set(next: Mood) { if (next !== mood) pending = next; },
    /** Programa lo que va a sonar en los próximos 0,2 s. */
    schedule(now: number) {
      if (next < now) next = now + .05;
      while (next < now + .2) {
        if (pending && step % 16 === 0) { mood = pending; pending = undefined; step = 0; }
        const style = styles[mood];
        play(style, step, next);
        if (step % 4 === 0) beats++;
        step++;
        next += 60 / style.bpm / 4;
      }
    },
  };
}
