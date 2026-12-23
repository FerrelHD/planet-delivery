/**
 * The music. A note is `name:beats`, a rest is `-:beats`, and a | only marks a bar.
 * The same little tune (up a fourth, then a climb) returns on every planet in a different mood.
 */
const THEME = `
  G4:1 C5:.5 D5:.5 E5:1 G5:1 | E5:1.5 D5:.5 C5:2 | A4:1 C5:.5 D5:.5 F5:1 E5:1 | D5:3 -:1 |
  G4:1 C5:.5 D5:.5 E5:1 G5:1 | B5:1.5 A5:.5 G5:2 | A5:1 G5:.5 F5:.5 E5:1 C5:1 | D5:3 -:1 |
  A5:1 G5:.5 E5:.5 A5:1 C6:1 | A5:1.5 G5:.5 F5:2 | G5:1 E5:.5 C5:.5 E5:1 G5:1 | D5:3 -:1 |
  F5:1 E5:.5 F5:.5 A5:1 G5:1 | G5:1 F5:.5 D5:.5 B4:1 D5:1 | C5:3 -:1 | -:4`;
const THEME_CHORDS = 'C Am F G C Em F G Am F C G F G C C';

export const SONGS = {
  title: {
    bpm: 100, beats: 4, chords: THEME_CHORDS, room: 0.5,
    parts: [
      { play: 'box', gain: 0.55, notes: THEME },
      { play: 'pluck', gain: 0.3, arp: '0 2 3 2 1 2 3 2', octave: 3 },
      { play: 'pad', gain: 0.13, arp: 'all', octave: 3 },
      { play: 'bass', gain: 0.4, arp: '0 - - - 2 - 0 -', octave: 2 },
    ],
    drums: [{ play: 'shaker', gain: 0.22, hits: '..x...x...x...x.' }],
  },
  verdant: {
    bpm: 112, beats: 4, chords: 'G D Em C G D C D Em Bm C G Am D G G', room: 0.3,
    parts: [
      { play: 'flute', gain: 0.34, notes: `
        D5:.5 G5:.5 A5:.5 B5:1 A5:.5 G5:1 | A5:1.5 F#5:.5 D5:2 | E5:.5 G5:.5 A5:.5 B5:1 G5:.5 E5:1 | E5:3 -:1 |
        D5:.5 G5:.5 A5:.5 B5:1 D6:.5 B5:1 | A5:1.5 B5:.5 A5:2 | G5:.5 E5:.5 C5:1 E5:.5 G5:.5 A5:1 | F#5:3 -:1 |
        B5:1 G5:.5 E5:.5 G5:1 B5:1 | A5:1 F#5:.5 D5:.5 F#5:2 | E5:.5 G5:.5 C6:1 B5:.5 A5:.5 G5:1 | B5:2 D5:2 |
        C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1 | D5:.5 F#5:.5 A5:1 C6:1 A5:1 | B5:1 G5:1 D5:1 B4:1 | G4:2 -:2` },
      { play: 'pluck', gain: 0.3, arp: '0 2 1 3 2 1 3 1', octave: 4 },
      { play: 'bass', gain: 0.42, arp: '0 - - 0 2 - - -', octave: 2 },
    ],
    drums: [
      { play: 'shaker', gain: 0.32, hits: 'x.x.x.x.x.x.x.x.' },
      { play: 'wood', gain: 0.16, hits: '....x.......x..x' },
    ],
  },
  dusty: {
    bpm: 96, beats: 4, chords: 'Am Am G G F F E E Am C G Dm F Am E Am', room: 0.45,
    parts: [
      { play: 'twang', gain: 0.4, notes: `
        A4:1 C5:.5 E5:.5 D5:.5 C5:.5 A4:1 | E5:3 -:1 | G4:1 B4:.5 D5:.5 C5:.5 B4:.5 G4:1 | D5:3 -:1 |
        F4:1 A4:.5 C5:.5 B4:.5 A4:.5 F4:1 | C5:2 A4:2 | E4:1 G#4:.5 B4:.5 D5:.5 C5:.5 B4:1 | G#4:3 -:1 |
        A5:1.5 G5:.5 E5:1 C5:1 | E5:1 G5:1 E5:2 | D5:1.5 C5:.5 B4:1 G4:1 | F5:1 E5:.5 D5:.5 A4:2 |
        A4:.5 C5:.5 F5:1 E5:.5 D5:.5 C5:1 | E5:1.5 C5:.5 A4:2 | B4:1 G#4:.5 B4:.5 D5:1 C5:.5 B4:.5 | A4:3 -:1` },
      { play: 'pluck', gain: 0.2, arp: '- 1 2 1 - 1 2 3', octave: 3 },
      { play: 'bass', gain: 0.45, arp: '0 - - 0 2 - 0 -', octave: 2 },
    ],
    drums: [
      { play: 'wood', gain: 0.2, hits: 'x..xx..xx..xx.xx' },
      { play: 'tom', gain: 0.32, hits: 'x.......x.....x.' },
      { play: 'shaker', gain: 0.18, hits: '..x...x...x...x.' },
    ],
  },
  glacia: {
    bpm: 80, beats: 3, chords: 'D E D A Bm F#m G A D E C#m F#m G D A D', room: 0.9,
    parts: [
      { play: 'bell', gain: 0.36, notes: `
        F#5:1 A5:1 C#6:1 | B5:2 G#5:1 | A5:1 F#5:1 D5:1 | E5:3 | D5:1 F#5:1 B5:1 | A5:2 F#5:1 | G5:1 B5:1 D6:1 | C#6:3 |
        A5:1 C#6:1 F#6:1 | E6:2 B5:1 | C#6:1 G#5:1 E5:1 | F#5:2 A5:1 | B5:1 G5:1 D5:1 | F#5:2 D5:1 | E5:1 G5:1 C#5:1 | D5:3` },
      { play: 'box', gain: 0.2, arp: '0 1 2 3 2 1', octave: 4 },
      { play: 'pad', gain: 0.24, arp: 'all', octave: 3 },
      { play: 'bass', gain: 0.24, arp: '0 - - - - -', octave: 2 },
    ],
    drums: [{ play: 'shaker', gain: 0.12, hits: '....x...x...' }],
  },
  vortex: {
    bpm: 92, beats: 5, chords: 'Fm Db E Fm Abm E Db C Fm Db E C', room: 0.6,
    parts: [
      { play: 'wobble', gain: 0.27, notes: `
        F4:1 Ab4:1 C5:1 B4:.5 C5:.5 Ab4:1 | Db5:2 F5:1 Ab4:2 | E5:1 B4:1 G#4:1 F#4:1 G#4:1 | F4:4 -:1 |
        Ab4:1 B4:1 Eb5:1 D5:.5 Eb5:.5 B4:1 | E5:2 G#5:1 B4:2 | F5:1 Db5:1 Ab4:1 Bb4:1 C5:1 | G4:4 -:1 |
        C5:1 F5:1 Ab5:1 G5:.5 F5:.5 C5:1 | Db5:2 Ab4:1 F4:2 | G#4:1 B4:1 E5:1 D#5:1 B4:1 | E4:2 G4:1 C5:1 -:1` },
      { play: 'pluck', gain: 0.24, arp: '0 3 1 2 3 0 2 1 3 2', octave: 4 },
      { play: 'pad', gain: 0.13, arp: 'all', octave: 3 },
      { play: 'bass', gain: 0.38, arp: '0 - - 0 - - 2 - 0 -', octave: 2 },
    ],
    drums: [
      { play: 'tom', gain: 0.28, hits: 'x.....x.....x.......' },
      { play: 'wood', gain: 0.13, hits: '...x....x..x....x.x.' },
    ],
  },
  eclipse: {
    bpm: 66, beats: 4, chords: 'Cm Cm Ab Ab Fm Cm Db G Cm Ab Fm G', room: 1,
    parts: [
      { play: 'box', gain: 0.4, notes: `
        -:1 G4:1 C5:.5 D5:.5 Eb5:1 | G5:2 -:2 | -:1 Eb5:1 C5:.5 D5:.5 C5:1 | Ab4:3 -:1 | -:1 Ab4:1 C5:.5 Eb5:.5 F5:1 | Eb5:2 C5:1 -:1 |
        F5:1.5 Eb5:.5 Db5:2 | D5:3 -:1 | -:1 G4:1 C5:.5 D5:.5 Eb5:1 | C6:2 Bb5:1 Ab5:1 | Ab5:1 G5:.5 F5:.5 C5:2 | B4:3 -:1` },
      { play: 'pad', gain: 0.32, arp: 'all', octave: 3 },
      { play: 'bass', gain: 0.32, arp: '0 - - - - - - -', octave: 2 },
    ],
    drums: [{ play: 'tom', gain: 0.16, hits: 'x.x.............' }],
  },
  ending: {
    bpm: 108, beats: 4, chords: THEME_CHORDS, room: 0.45,
    parts: [
      { play: 'flute', gain: 0.34, notes: THEME },
      { play: 'bell', gain: 0.16, notes: THEME },
      { play: 'pluck', gain: 0.27, arp: '0 2 1 3 2 1 3 2', octave: 4 },
      { play: 'pad', gain: 0.16, arp: 'all', octave: 3 },
      { play: 'bass', gain: 0.42, arp: '0 - 0 - 2 - 1 -', octave: 2 },
    ],
    drums: [
      { play: 'kick', gain: 0.4, hits: 'x.......x.x.....' },
      { play: 'snare', gain: 0.14, hits: '....x.......x...' },
      { play: 'shaker', gain: 0.24, hits: 'x.x.x.x.x.x.x.x.' },
    ],
  },
};
