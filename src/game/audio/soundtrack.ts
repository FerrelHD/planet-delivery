import type { NpcId, PlanetId } from '../../data/ids';
import { inSpace, type Phase } from '../../store/gameStore';
import type tracks from './tracks.json';

export type SongName = keyof typeof tracks.music;
export type SoundName = keyof typeof tracks.sounds;

export interface Soundtrack {
  music: SongName | null;
  ambient: PlanetId | null;
  /** Everything steps back while the player reads a menu. */
  quiet: boolean;
}

const QUIET: Phase[] = ['paused', 'missions', 'journal', 'shop', 'planets'];

/** What should be playing right now. */
export function soundtrackFor(state: { phase: Phase; back: Phase; planet: PlanetId }): Soundtrack {
  const { phase, planet } = state;
  if (phase === 'loading' || phase === 'travelling' || phase === 'error') return { music: null, ambient: null, quiet: false };
  // The credits after the ending keep its song.
  if (phase === 'ending' || phase === 'letters' || (phase === 'credits' && state.back === 'playing')) return { music: 'ending', ambient: null, quiet: false };
  if (inSpace(state)) return { music: 'title', ambient: null, quiet: false };
  return { music: planet, ambient: planet, quiet: QUIET.includes(phase) };
}

/** Pitch of each voice. Everybody speaks in the same bleep, higher or lower. */
export const VOICES: Record<NpcId | 'pip', number> = {
  pip: 1.45,
  bram: 0.72, momo: 1.1, tilda: 1.25,
  carl: 0.85, nana: 1.18, rusty: 0.62,
  brrt: 0.95, ollie: 1.05,
  zib: 1.6, zob: 1.5, orbit: 0.9,
  umbra: 0.68, echo: 1.32, sorter: 0.5,
};

/** Time between two stars on the results card, for the picture and the sound. */
export const STAR_MS = 260;
