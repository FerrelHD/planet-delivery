import { RATE, createNoise, frequency, INSTRUMENTS } from './synth.mjs';

const TAU = Math.PI * 2;
const { sin, exp, min, max } = Math;

/** Fills `seconds` with a function of time. */
function make(seconds, value) {
  const noise = createNoise(911);
  const out = new Float32Array(Math.round(seconds * RATE));
  let low = 0;
  /** Noise with everything above `cut` (0 to 1) softened. */
  const soft = (cut) => (low += (noise() - low) * cut);
  for (let i = 0; i < out.length; i++) out[i] = value(i / RATE, noise, soft);
  return out;
}

/** Notes one after another: [note, start, length]. */
function tune(instrument, notes, gain = 0.4) {
  const { tail, play } = INSTRUMENTS[instrument];
  const end = max(...notes.map(([, start, length]) => start + length + min(tail, 0.7)));
  const noise = createNoise(5);
  const out = new Float32Array(Math.round(end * RATE));
  for (const [note, start, length] of notes) {
    const f = frequency(note);
    for (let i = Math.round(start * RATE); i < out.length; i++) {
      const t = i / RATE - start;
      if (t > length + tail) break;
      out[i] += play(f, t, length, noise) * gain * min(1, (out.length - i) / 800);
    }
  }
  return out;
}

const sweep = (from, to, seconds, t) => TAU * (from * t + ((to - from) * t * t) / (2 * seconds));
const step = (cut, decay, gain, thump = 0) =>
  make(0.13, (t, _, soft) => (soft(cut) * gain * exp(-t * decay) + thump * sin(TAU * 95 * t) * exp(-t * 45)) * min(1, t / 0.004));

/** Loudness is balanced here: things that happen often are quiet. */
export const SOUNDS = {
  click: make(0.06, (t) => (sin(TAU * 620 * t) + 0.4 * sin(TAU * 1240 * t)) * exp(-t * 70) * 0.35),
  open: make(0.16, (t, _, soft) => soft(0.5) * 0.5 * sin((Math.PI * t) / 0.16) + sin(TAU * 420 * t) * exp(-t * 45) * 0.2),
  close: make(0.13, (t, _, soft) => soft(0.35) * 0.5 * (1 - t / 0.13) + sin(TAU * 300 * t) * exp(-t * 50) * 0.22),
  blip: make(0.05, (t) => (sin(TAU * 440 * t) + sin(TAU * 1320 * t) / 4) * 0.22 * sin((Math.PI * t) / 0.05)),

  'step-grass': step(0.35, 40, 0.42),
  'step-sand': step(0.6, 30, 0.3),
  'step-snow': make(0.15, (t, _, soft) => soft(0.45) * 0.5 * exp(-t * 26) * (0.55 + 0.45 * sin(TAU * 60 * t))),
  'step-ice': make(0.1, (t, _, soft) => soft(0.8) * 0.12 * exp(-t * 40) + sin(TAU * 1900 * t) * exp(-t * 90) * 0.1),
  'step-stone': step(0.5, 65, 0.42, 0.12),
  'step-wood': step(0.25, 55, 0.3, 0.45),
  jump: make(0.2, (t) => sin(sweep(260, 620, 0.2, t)) * 0.28 * min(1, t / 0.01) * (1 - t / 0.2)),
  land: make(0.2, (t, _, soft) => sin(TAU * (60 * t + 1.6 * (1 - exp(-t * 30)))) * exp(-t * 20) * 0.6 + soft(0.3) * 0.35 * exp(-t * 28)),

  coin: tune('box', [['B5', 0, 0.06], ['E6', 0.07, 0.2]], 0.3),
  find: tune('bell', [['C5', 0, 0.1], ['E5', 0.1, 0.1], ['G5', 0.2, 0.1], ['C6', 0.3, 0.4]], 0.28),
  catch: tune('pluck', [['G5', 0, 0.08], ['D6', 0.07, 0.15]], 0.32),
  pickup: tune('pluck', [['C4', 0, 0.1], ['G4', 0.08, 0.2]], 0.4),
  accept: tune('pluck', [['C5', 0, 0.1], ['F5', 0.1, 0.1], ['A5', 0.2, 0.25]], 0.3),
  deliver: tune('bell', [['G5', 0, 0.1], ['C6', 0.12, 0.3]], 0.3),
  complete: tune('flute', [['G4', 0, 0.12], ['C5', 0.14, 0.12], ['D5', 0.28, 0.12], ['E5', 0.42, 0.2], ['G5', 0.66, 0.6], ['C5', 0.66, 0.6], ['E4', 0.66, 0.6]], 0.26),
  star: tune('bell', [['G5', 0, 0.25], ['D6', 0, 0.25]], 0.22),
  levelup: tune('box', [['C5', 0, 0.1], ['E5', 0.09, 0.1], ['G5', 0.18, 0.1], ['B5', 0.27, 0.1], ['D6', 0.36, 0.4]], 0.32),
  unlock: tune('bell', [['F4', 0, 0.2], ['C5', 0.18, 0.2], ['F5', 0.36, 0.2], ['A5', 0.54, 0.2], ['C6', 0.72, 0.6], ['F5', 0.72, 0.6]], 0.26),
  buy: tune('pluck', [['E5', 0, 0.08], ['G5', 0.07, 0.08], ['C6', 0.14, 0.08], ['E6', 0.21, 0.3]], 0.3),
  damage: make(0.35, (t, noise) => (noise() * 0.4 * exp(-t * 26) + sin(TAU * 1500 * t) * exp(-t * 60) * 0.3 + (t > 0.09 ? noise() * 0.25 * exp(-(t - 0.09) * 40) : 0))),
  fail: tune('twang', [['E4', 0, 0.2], ['D4', 0.22, 0.2], ['Bb3', 0.44, 0.5]], 0.3),
  right: tune('box', [['E5', 0, 0.12], ['B5', 0.1, 0.3]], 0.36),
  wrong: make(0.35, (t) => (sin(TAU * 155 * t) + sin(TAU * 163 * t) + sin(TAU * 465 * t) / 4) * 0.2 * min(1, t / 0.01) * (1 - t / 0.35)),
  gate: make(1.5, (t, _, soft) => (soft(0.12) * 1.3 + sin(TAU * 52 * t) * 0.35 + sin(TAU * 78 * t) * 0.15) * min(1, t * 4) * (1 - t / 1.5)),
  rocket: make(1.7, (t, _, soft) => (soft(0.08 + 0.3 * (t / 1.7)) * 1.4 + sin(sweep(48, 130, 1.7, t)) * 0.2) * min(1, t * 5) * min(1, (1.7 - t) * 2)),
  printer: make(0.5, (t, _, soft) => (t % 0.09 < 0.055 ? soft(0.7) * 0.3 + sin(TAU * 190 * t) * 0.09 : 0) * min(1, (0.5 - t) * 12)),
};

/** Slow swells that fit a whole number of times into the loop, so it has no seam. */
const swell = (t, seconds, cycles, phase = 0) => 0.5 + 0.5 * sin((TAU * cycles * t) / seconds + phase);

const LOOP = 12;
/** `wind` is filtered noise. `drops` are single quiet notes spread over the loop. */
const PLACES = {
  verdant: { cut: 0.05, wind: 0.5, calm: 0.55, drops: { count: 16, value: (t, f) => sin(TAU * (2100 + f * 1300) * t + 5 * sin(TAU * (14 + f * 12) * t)) * exp(-t * 18) * 0.07 * min(1, t * 200) } },
  dusty: { cut: 0.12, wind: 0.75, calm: 0.35, drops: { count: 5, value: (t, f) => sin(TAU * (95 + f * 30) * t) * exp(-t * 3) * 0.06 } },
  glacia: { cut: 0.07, wind: 0.8, calm: 0.3, whistle: 540, drops: { count: 7, value: (t, f) => sin(TAU * (2600 + f * 1800) * t) * exp(-t * 7) * 0.035 } },
  vortex: { cut: 0.03, wind: 0.5, calm: 0.5, whistle: 210, drops: { count: 9, value: (t, f) => sin(TAU * (320 + f * 500) * t + 9 * exp(-t * 3)) * exp(-t * 4) * 0.06 } },
  eclipse: { cut: 0.02, wind: 0.9, calm: 0.6, whistle: 98, drops: { count: 6, value: (t, f) => sin(TAU * (880 + Math.round(f * 3) * 220) * t) * exp(-t * 2.2) * 0.035 } },
};

export function ambience(planet) {
  const { cut, wind, calm, whistle, drops } = PLACES[planet];
  const size = LOOP * RATE;
  const fade = RATE;
  const random = createNoise(planet.length * 97 + planet.charCodeAt(0));
  const raw = new Float32Array(size + fade);
  let low = 0;
  let lower = 0;
  for (let i = 0; i < raw.length; i++) {
    low += (random() - low) * cut;
    lower += (low - lower) * cut * 2;
    raw[i] = (lower / Math.sqrt(cut)) * wind;
  }
  const out = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const t = i / RATE;
    // The start is blended with what comes after the end, which hides the seam in the noise.
    const blend = min(1, i / fade);
    out[i] = (raw[i] * Math.sqrt(blend) + (i < fade ? raw[size + i] * Math.sqrt(1 - blend) : 0))
      * (calm + (1 - calm) * swell(t, LOOP, 2) * swell(t, LOOP, 3, 1));
    // Both tones complete whole waves within the loop.
    if (whistle) out[i] += (sin(TAU * whistle * t) * 0.02 + sin(TAU * (whistle + 0.25) * t) * 0.02) * swell(t, LOOP, 1, 2);
  }
  for (let n = 0; n < drops.count; n++) {
    const start = Math.floor(((n + 0.5 + random() * 0.45) / drops.count) * size);
    const f = (random() + 1) / 2;
    for (let i = 0; i < 2 * RATE; i++) out[(start + i) % size] += drops.value(i / RATE, f);
  }
  return out;
}
