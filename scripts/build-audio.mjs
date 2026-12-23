/**
 * Writes all music and sound of the game to public/assets/audio, from the scores in scripts/audio.
 * Run with `npm run audio` after changing them. The results are part of the repository.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Mp3Encoder } from '@breezystack/lamejs';
import { ambience, SOUNDS } from './audio/sounds.mjs';
import { SONGS } from './audio/songs.mjs';
import { addRoom, createNoise, DRUMS, frequency, INSTRUMENTS, level, RATE } from './audio/synth.mjs';

const OUT = new URL('../public/assets/audio/', import.meta.url);
/** Seconds of the loop repeated before and after it. MP3 shifts and blurs both ends, and this keeps that out of the loop. */
const MARGIN = 0.25;

const QUALITIES = { '': [0, 4, 7], m: [0, 3, 7] };

/** Four rising tones of a chord such as F#m, the last one an octave above the first. */
function chordTones(chord, octave) {
  const [, root, quality] = /^([A-G][#b]?)(m?)$/.exec(chord);
  const base = frequency(`${root}${octave}`);
  return [...QUALITIES[quality], 12].map((semitones) => base * 2 ** (semitones / 12));
}

function parseNotes(text, beats, name) {
  let at = 0;
  const notes = [];
  for (const [i, bar] of text.split('|').entries()) {
    for (const token of bar.trim().split(/\s+/)) {
      const [note, length] = token.split(':');
      if (note !== '-') notes.push({ f: frequency(note), at, length: Number(length) });
      at += Number(length);
    }
    if (at !== (i + 1) * beats) throw new Error(`${name}: bar ${i + 1} has the wrong length`);
  }
  return { notes, end: at };
}

function renderSong(name, { bpm, beats, chords: chordText, parts, drums, room }) {
  const chords = chordText.split(' ');
  const beat = 60 / bpm;
  const size = Math.round(chords.length * beats * beat * RATE);
  const mix = new Float32Array(size);
  const noise = createNoise(name.length * 131 + 7);

  for (const { play, gain, notes: score, arp, octave } of parts) {
    let notes = [];
    if (score) {
      const parsed = parseNotes(score, beats, name);
      if (parsed.end !== chords.length * beats) throw new Error(`${name}: the melody and the chords differ in length`);
      notes = parsed.notes;
    } else {
      chords.forEach((chord, bar) => {
        const tones = chordTones(chord, octave);
        if (arp === 'all') return notes.push(...tones.slice(0, 3).map((f) => ({ f, at: bar * beats, length: beats })));
        const steps = arp.split(' ');
        if (steps.length !== beats * 2) throw new Error(`${name}: an arpeggio needs ${beats * 2} steps`);
        steps.forEach((step, i) => step !== '-' && notes.push({ f: tones[step], at: bar * beats + i / 2, length: play === 'bass' ? 0.9 : 0.5 }));
      });
    }
    const { tail, play: voice } = INSTRUMENTS[play];
    for (const { f, at, length } of notes) {
      const start = Math.round(at * beat * RATE);
      const seconds = length * beat * 0.94;
      // Notes that ring past the end continue at the start, which makes the loop seamless.
      for (let i = 0; i < (seconds + tail) * RATE; i++) mix[(start + i) % size] += voice(f, i / RATE, seconds, noise) * gain;
    }
  }
  for (const { play, gain, hits } of drums) {
    if (hits.length !== beats * 4) throw new Error(`${name}: ${play} needs ${beats * 4} steps`);
    const { length, play: voice } = DRUMS[play];
    for (let n = 0; n < chords.length * hits.length; n++) {
      if (hits[n % hits.length] !== 'x') continue;
      const start = Math.round((n / 4) * beat * RATE);
      const accent = n % 4 === 0 ? 1 : 0.7;
      const memory = {};
      for (let i = 0; i < length * RATE; i++) mix[(start + i) % size] += voice(i / RATE, noise, memory) * gain * accent;
    }
  }
  addRoom(mix, room);
  level(mix, 0.13);
  return mix;
}

const toPcm = (buffer) => Int16Array.from(buffer, (value) => Math.max(-1, Math.min(1, value)) * 32767);

/** An endless loop as MP3. Returns where the loop lies in the file, in milliseconds. */
function writeLoop(file, loop, kbps) {
  const margin = Math.round(MARGIN * RATE);
  const padded = Float32Array.from({ length: loop.length + margin * 2 }, (_, i) => loop[(i - margin + loop.length) % loop.length]);
  const encoder = new Mp3Encoder(1, RATE, kbps);
  writeFileSync(new URL(file, OUT), Buffer.concat([encoder.encodeBuffer(toPcm(padded)), encoder.flush()].map((part) => Buffer.from(part))));
  return [MARGIN * 1000, (loop.length / RATE) * 1000];
}

function writeWav(file, buffer) {
  const data = Buffer.from(toPcm(buffer).buffer);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(new URL(file, OUT), Buffer.concat([header, data]));
}

function report(name, buffer) {
  let peak = 0;
  let energy = 0;
  let jump = 0;
  for (let i = 0; i < buffer.length; i++) {
    if (!Number.isFinite(buffer[i])) throw new Error(`${name} contains a value that is not a number`);
    peak = Math.max(peak, Math.abs(buffer[i]));
    energy += buffer[i] ** 2;
    if (i) jump = Math.max(jump, Math.abs(buffer[i] - buffer[i - 1]));
  }
  const seam = Math.abs(buffer[0] - buffer.at(-1));
  return (`${name.padEnd(18)} ${(buffer.length / RATE).toFixed(1).padStart(5)} s  peak ${peak.toFixed(2)}  loudness ${Math.sqrt(energy / buffer.length).toFixed(3)}  seam ${seam.toFixed(3)} of ${jump.toFixed(3)}`);
}

function buildSong(name) {
  const mix = renderSong(name, SONGS[name]);
  return { report: report(name, mix), times: writeLoop(`music-${name}.mp3`, mix, 48) };
}

function buildAmbience(planet) {
  const loop = ambience(planet);
  level(loop, 0.07);
  return { report: report(`ambient ${planet}`, loop), times: writeLoop(`ambient-${planet}.mp3`, loop, 40) };
}

const BUILDERS = { music: buildSong, ambient: buildAmbience };

/** All short sounds share one file, with silence in between. */
function buildSounds() {
  const gap = Math.round(0.05 * RATE);
  const sheet = new Float32Array(Object.values(SOUNDS).reduce((sum, sound) => sum + sound.length + gap, 0));
  const times = {};
  let at = 0;
  for (const [name, sound] of Object.entries(SOUNDS)) {
    const peak = sound.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    if (peak > 0.85) sound.forEach((value, i) => (sound[i] = (value * 0.85) / peak));
    console.log(report(name, sound));
    sheet.set(sound, at);
    times[name] = [(at / RATE) * 1000, (sound.length / RATE) * 1000];
    at += sound.length + gap;
  }
  writeWav('sounds.wav', sheet);
  return times;
}

/** Every loop is rendered in a thread of its own, four at a time. */
async function buildLoops() {
  const jobs = [
    ...Object.keys(SONGS).map((name) => ['music', name]),
    ...['verdant', 'dusty', 'glacia', 'vortex', 'eclipse'].map((name) => ['ambient', name]),
  ];
  const times = { music: {}, ambient: {} };
  const waiting = [...jobs];
  const work = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      const [kind, name] = job;
      times[kind][name] = await new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { kind, name } });
        worker.once('message', (result) => {
          console.log(result.report);
          resolve(result.times);
        });
        worker.once('error', reject);
      });
    }
  };
  await Promise.all(Array.from({ length: 4 }, work));
  // In the order of the scores, so the file does not change with the timing of the threads.
  const ordered = { music: {}, ambient: {} };
  for (const [kind, name] of jobs) ordered[kind][name] = times[kind][name];
  return ordered;
}

const round = (map) => Object.fromEntries(Object.entries(map).map(([key, times]) => [key, times.map((ms) => Math.round(ms * 1000) / 1000)]));

if (isMainThread) {
  mkdirSync(OUT, { recursive: true });
  const sounds = buildSounds();
  const { music, ambient } = await buildLoops();
  writeFileSync(
    new URL('../src/game/audio/tracks.json', import.meta.url),
    `${JSON.stringify({ music: round(music), ambient: round(ambient), sounds: round(sounds) }, null, 2)}\n`,
  );
} else {
  parentPort.postMessage(BUILDERS[workerData.kind](workerData.name));
}
