import type { Synth } from "./synth";

/** Ambiente del barrio (ODD-11): pájaros de día, grillos y algún perro de noche, tránsito lejano y lluvia. */
export function createAmbience(synth: Synth, out: AudioNode) {
  const ctx = synth.ctx;
  const traffic = synth.loop(out, "brown", "lowpass", 170);
  const rain = synth.loop(out, "pink", "highpass", 1100);
  const pan = (side: number) => { const p = ctx.createStereoPanner(); p.pan.value = side; p.connect(out); setTimeout(() => p.disconnect(), 3000); return p; };
  let nextBird = 0, nextCricket = 0, nextDog = 0, nextDrop = 0;

  function bird(t: number) {
    const out = pan(Math.random() * 1.6 - .8), base = 2400 + Math.random() * 1400, notes = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < notes; i++)
      synth.tone(out, t + i * (.07 + Math.random() * .05), { freq: base * (1 + Math.random() * .2), freqEnd: base * 1.35, gain: .018, attack: .01, decay: .05 });
  }
  function cricket(t: number) {
    const out = pan(Math.random() * 1.8 - .9);
    for (let i = 0; i < 3; i++) synth.tone(out, t + i * .05, { freq: 4500 + Math.random() * 300, gain: .012, attack: .004, decay: .025 });
  }
  function dog(t: number) {
    const out = pan(Math.random() * 1.4 - .7);
    for (let i = 0; i < 2; i++) {
      synth.tone(out, t + i * .22, { type: "sawtooth", freq: 330, freqEnd: 240, gain: .025, attack: .01, decay: .11, lowpass: 900 });
      synth.noise(out, t + i * .22, { filter: "bandpass", freq: 750, q: 2, gain: .03, attack: .01, decay: .1 });
    }
  }

  return {
    /** night: grillos y perro; raining: lluvia; indoors: menos calle. */
    frame(now: number, o: { night: boolean; raining: boolean; indoors: boolean; enabled: boolean }) {
      const t = ctx.currentTime;
      traffic.gain.setTargetAtTime(o.enabled ? (o.indoors ? .05 : .12) * (o.night ? .5 : 1) : 0, t, .8);
      rain.gain.setTargetAtTime(o.enabled && o.raining ? (o.indoors ? .05 : .14) : 0, t, .6);
      if (!o.enabled) return;
      if (o.raining && now > nextDrop) { synth.noise(pan(Math.random() * 2 - 1), t, { filter: "highpass", freq: 3000, gain: .05, decay: .02 }); nextDrop = now + 60 + Math.random() * 140; }
      if (!o.night && !o.raining && now > nextBird) { bird(t); nextBird = now + 2200 + Math.random() * 5200; }
      if (o.night && now > nextCricket) { cricket(t); nextCricket = now + 500 + Math.random() * 900; }
      if (o.night && now > nextDog) { if (nextDog) dog(t); nextDog = now + 20000 + Math.random() * 30000; }
    },
    stop() { traffic.stop(); rain.stop(); },
  };
}
