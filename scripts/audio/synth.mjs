/** A very small synthesizer. Everything is mono, at a rate that suits the look of the game. */
export const RATE = 22050;

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function frequency(note) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(note) ?? [];
  if (!letter) throw new Error(`Not a note: ${note}`);
  const semitone = SEMITONES[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + (Number(octave) + 1) * 12;
  return 440 * 2 ** ((semitone - 69) / 12);
}

/** Repeatable noise, so building the audio twice gives the same files. */
export function createNoise(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 2 ** 32) * 2 - 1;
  };
}

const TAU = Math.PI * 2;
const { sin, exp, min, max } = Math;
/** Rises over `attack` seconds, holds, and fades over `release` seconds after `length`. */
const held = (t, length, attack, release) => min(1, t / attack) * (t < length ? 1 : max(0, 1 - (t - length) / release));

/** Each instrument: how long a note rings after its length, and its value at a time. */
export const INSTRUMENTS = {
  pluck: { tail: 0.9, play: (f, t) => {
    let sum = 0;
    for (let h = 1; h <= 6 && f * h < 9000; h++) sum += (sin(TAU * f * h * t) / h) * exp(-t * (3 + h * 1.9));
    return sum * min(1, t / 0.004);
  } },
  twang: { tail: 1.1, play: (f, t) => {
    const bend = f * (1 + 0.012 * exp(-t * 24));
    let sum = 0;
    for (let h = 1; h <= 9 && f * h < 9500; h++) sum += (sin(TAU * bend * h * t) / h ** 0.8) * exp(-t * (2.2 + h * 1.1)) * (h % 3 ? 1 : 0.4);
    return sum * 0.7 * min(1, t / 0.003);
  } },
  flute: { tail: 0.16, play: (f, t, length, noise) => {
    const vibrato = 0.012 * min(1, t * 2.5) * sin(TAU * 5.2 * t);
    const phase = TAU * f * t + vibrato * 14;
    return (sin(phase) + 0.24 * sin(phase * 2) + 0.09 * sin(phase * 3) + noise() * 0.035) * held(t, length, 0.045, 0.16) * 0.8;
  } },
  bell: { tail: 2.2, play: (f, t) => sin(TAU * f * t + 1.5 * exp(-t * 7) * sin(TAU * f * 3.5 * t)) * exp(-t * 2.3) * min(1, t / 0.003) },
  box: { tail: 1.8, play: (f, t) => (sin(TAU * f * t) * exp(-t * 2.6) + 0.35 * sin(TAU * f * 4.02 * t) * exp(-t * 11)) * min(1, t / 0.002) },
  pad: { tail: 0.9, play: (f, t, length) => {
    let sum = 0;
    for (const detune of [0.9965, 1.0035]) for (let h = 1; h <= 5; h++) sum += sin(TAU * f * detune * h * t + h) / h ** 1.6;
    return sum * 0.4 * held(t, length, 0.5, 0.9);
  } },
  bass: { tail: 0.12, play: (f, t, length) => (sin(TAU * f * t) + 0.32 * sin(TAU * f * 2 * t) + 0.14 * sin(TAU * f * 3 * t)) * held(t, length, 0.012, 0.12) * (0.55 + 0.45 * exp(-t * 4)) },
  wobble: { tail: 0.25, play: (f, t, length) => {
    const phase = TAU * f * t + 0.5 * sin(TAU * 3.1 * t) * min(1, t * 2);
    return (sin(phase) + sin(phase * 3) / 3.4 + sin(phase * 5) / 7) * held(t, length, 0.03, 0.25) * 0.75;
  } },
};

export const DRUMS = {
  shaker: { length: 0.07, play: (t, noise, memory) => { const n = noise(); const high = n - (memory.last ?? 0); memory.last = n; return high * 0.35 * exp(-t * 55); } },
  wood: { length: 0.12, play: (t) => sin(TAU * 870 * t) * exp(-t * 60) + 0.5 * sin(TAU * 1310 * t) * exp(-t * 90) },
  tom: { length: 0.35, play: (t) => sin(TAU * (75 * t + 2.6 * (1 - exp(-t * 26)))) * exp(-t * 11) },
  kick: { length: 0.3, play: (t) => sin(TAU * (48 * t + 3 * (1 - exp(-t * 34)))) * exp(-t * 13) * 1.2 },
  snare: { length: 0.2, play: (t, noise) => (noise() * 0.55 + 0.5 * sin(TAU * 185 * t)) * exp(-t * 24) },
};

/** A room made of four echoes. Runs around the loop twice, so its tail continues over the seam. */
export function addRoom(buffer, amount, seconds = 1.4) {
  const combs = [1557, 1277, 1422, 1116].map((size) => ({ line: new Float32Array(size), at: 0, low: 0, feedback: 10 ** ((-3 * size) / RATE / seconds) }));
  const dry = Float32Array.from(buffer);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < buffer.length; i++) {
      let wet = 0;
      for (const comb of combs) {
        const out = comb.line[comb.at];
        comb.low += (out - comb.low) * 0.45;
        comb.line[comb.at] = dry[i] + comb.low * comb.feedback;
        comb.at = (comb.at + 1) % comb.line.length;
        wet += out;
      }
      buffer[i] = dry[i] + wet * 0.25 * amount;
    }
  }
}

/** Scales to an average loudness, and rounds off whatever would still be too loud. */
export function level(buffer, loudness, peak = 0.9) {
  let energy = 0;
  for (const value of buffer) energy += value * value;
  const gain = loudness / Math.sqrt(energy / buffer.length);
  for (let i = 0; i < buffer.length; i++) buffer[i] = peak * Math.tanh((buffer[i] * gain) / peak);
}
