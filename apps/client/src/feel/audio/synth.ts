/**
 * Piezas para sintetizar sonido sin archivos (ODD-11): ruido filtrado, tonos con envolvente,
 * campanas FM y cuerdas pulsadas (Karplus-Strong). Todo se programa sobre el reloj del AudioContext.
 */
export type NoiseKind = "white" | "pink" | "brown";
export interface Out { node: AudioNode }

export function createSynth(ctx: AudioContext) {
  const noises = new Map<NoiseKind, AudioBuffer>();
  function noiseBuffer(kind: NoiseKind) {
    let buffer = noises.get(kind);
    if (buffer) return buffer;
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === "white") data[i] = white;
      else if (kind === "pink") {
        b0 = .99765 * b0 + white * .099; b1 = .963 * b1 + white * .2965; b2 = .57 * b2 + white * 1.0526;
        data[i] = (b0 + b1 + b2 + white * .1848) * .2;
      } else { last = (last + .02 * white) / 1.02; data[i] = last * 3.5; }
    }
    noises.set(kind, buffer);
    return buffer;
  }

  /** Envolvente con ataque y caída exponencial; devuelve el final. */
  function envelope(param: AudioParam, time: number, peak: number, attack: number, decay: number) {
    param.setValueAtTime(.0001, time);
    param.exponentialRampToValueAtTime(Math.max(.0002, peak), time + Math.max(.001, attack));
    param.exponentialRampToValueAtTime(.0001, time + attack + decay);
    return time + attack + decay;
  }

  function cleanup(nodes: AudioNode[], source: AudioScheduledSourceNode) {
    source.onended = () => { for (const n of nodes) n.disconnect(); };
  }

  interface NoiseOptions {
    kind?: NoiseKind; filter?: BiquadFilterType; freq?: number; freqEnd?: number; q?: number;
    gain: number; attack?: number; decay: number; offset?: number;
  }
  /** Ráfaga de ruido filtrado: pasos, golpes, roces, viento, lluvia. */
  function noise(out: AudioNode, time: number, o: NoiseOptions) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer(o.kind ?? "white");
    filter.type = o.filter ?? "bandpass";
    filter.frequency.setValueAtTime(o.freq ?? 1000, time);
    if (o.freqEnd) filter.frequency.exponentialRampToValueAtTime(o.freqEnd, time + (o.attack ?? .002) + o.decay);
    filter.Q.value = o.q ?? 1;
    const end = envelope(gain.gain, time, o.gain, o.attack ?? .002, o.decay);
    src.connect(filter).connect(gain).connect(out);
    src.start(time, o.offset ?? Math.random() * 1.5);
    src.stop(end + .02);
    cleanup([src, filter, gain], src);
  }

  interface ToneOptions {
    type?: OscillatorType; freq: number; freqEnd?: number; gain: number; attack?: number; decay: number;
    detune?: number; lowpass?: number; vibrato?: number;
  }
  /** Tono con envolvente y, si se pide, filtro y vibrato. */
  function tone(out: AudioNode, time: number, o: ToneOptions) {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), nodes: AudioNode[] = [osc, gain];
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(o.freq, time);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), time + (o.attack ?? .005) + o.decay);
    if (o.detune) osc.detune.value = o.detune;
    let tail: AudioNode = osc;
    if (o.lowpass) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lowpass; tail.connect(f); tail = f; nodes.push(f); }
    if (o.vibrato) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 5.5; depth.gain.value = o.vibrato;
      lfo.connect(depth).connect(osc.detune); lfo.start(time); lfo.stop(time + (o.attack ?? .005) + o.decay + .05);
      nodes.push(lfo, depth);
    }
    const end = envelope(gain.gain, time, o.gain, o.attack ?? .005, o.decay);
    tail.connect(gain).connect(out);
    osc.start(time); osc.stop(end + .02);
    cleanup(nodes, osc);
  }

  /** Campana FM: caja registradora, campana de la casa, monedas, logros. */
  function bell(out: AudioNode, time: number, freq: number, gain: number, decay = .9, ratio = 3.5, index = 2.2) {
    const carrier = ctx.createOscillator(), mod = ctx.createOscillator(), depth = ctx.createGain(), amp = ctx.createGain();
    carrier.frequency.value = freq; mod.frequency.value = freq * ratio;
    depth.gain.setValueAtTime(freq * index, time);
    depth.gain.exponentialRampToValueAtTime(freq * .05, time + decay);
    mod.connect(depth).connect(carrier.frequency);
    const end = envelope(amp.gain, time, gain, .002, decay);
    carrier.connect(amp).connect(out);
    carrier.start(time); mod.start(time); carrier.stop(end + .02); mod.stop(end + .02);
    cleanup([carrier, mod, depth, amp], carrier);
  }

  const plucks = new Map<number, AudioBuffer>();
  /** Cuerda pulsada (Karplus-Strong), guardada por nota: guitarra de la cumbia. */
  function pluck(out: AudioNode, time: number, freq: number, gain: number, length = .6, damp = .996) {
    const key = Math.round(freq * 10) / 10 + damp;
    let buffer = plucks.get(key);
    if (!buffer) {
      const samples = Math.floor(ctx.sampleRate * 1.2), period = Math.max(2, Math.round(ctx.sampleRate / freq));
      buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
      const data = buffer.getChannelData(0), line = new Float32Array(period);
      for (let i = 0; i < period; i++) line[i] = Math.random() * 2 - 1;
      for (let i = 0; i < samples; i++) {
        const k = i % period, next = (k + 1) % period;
        data[i] = line[k];
        line[k] = damp * .5 * (line[k] + line[next]);
      }
      plucks.set(key, buffer);
    }
    const src = ctx.createBufferSource(), amp = ctx.createGain();
    src.buffer = buffer;
    amp.gain.setValueAtTime(gain, time);
    amp.gain.exponentialRampToValueAtTime(.0001, time + length);
    src.connect(amp).connect(out);
    src.start(time); src.stop(time + length + .02);
    cleanup([src, amp], src);
  }

  /** Lazo de ruido continuo (ambiente: tránsito lejano, lluvia); se controla con su ganancia. */
  function loop(out: AudioNode, kind: NoiseKind, filter: BiquadFilterType, freq: number, q = .7) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer(kind); src.loop = true;
    f.type = filter; f.frequency.value = freq; f.Q.value = q; gain.gain.value = 0;
    src.connect(f).connect(gain).connect(out); src.start();
    return { gain: gain.gain, stop() { src.stop(); src.disconnect(); f.disconnect(); gain.disconnect(); } };
  }

  return { ctx, noise, tone, bell, pluck, loop, envelope };
}
export type Synth = ReturnType<typeof createSynth>;
