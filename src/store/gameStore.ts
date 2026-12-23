import { create } from 'zustand';
import type { PlanetId } from '../data/ids';
import { useMissionStore } from './missionStore';

export type Phase =
  | 'loading' | 'title' | 'playing' | 'dialogue' | 'results' | 'missions' | 'planets' | 'travelling' | 'paused' | 'error';

interface GameState {
  phase: Phase;
  error: string | null;
  /** Where Pip is, or is flying to. */
  planet: PlanetId;
  /** What E does right now, or null when nothing is in reach. */
  prompt: string | null;
  setPhase: (phase: Phase) => void;
  /** Leaves for another planet. A delivery that is still running stays behind. */
  travel: (planet: PlanetId) => void;
  fail: (message: string) => void;
}

/** Things the interface reacts to. Per-frame data like positions never goes in here. */
export const useGameStore = create<GameState>((set) => ({
  phase: 'loading',
  error: null,
  planet: 'verdant',
  prompt: null,
  setPhase: (phase) => set({ phase }),
  travel: (planet) =>
    set((state) => {
      if (planet === state.planet) return { phase: 'playing' };
      useMissionStore.setState({ active: null, result: null, distance: null });
      return { planet, phase: 'travelling', prompt: null };
    }),
  fail: (error) => set({ phase: 'error', error }),
}));
