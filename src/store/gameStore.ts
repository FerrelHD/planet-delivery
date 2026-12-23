import { create } from 'zustand';
import type { PlanetId } from '../data/ids';
import { useMissionStore } from './missionStore';
import { newProgress, usePlayerStore } from './playerStore';

export type Phase =
  | 'loading' | 'title' | 'playing' | 'dialogue' | 'results' | 'missions' | 'planets' | 'journal' | 'shop' | 'travelling' | 'paused' | 'error';

interface GameState {
  phase: Phase;
  error: string | null;
  /** Where Pip is, or is flying to. */
  planet: PlanetId;
  /** What E does right now, or null when nothing is in reach. */
  prompt: string | null;
  /** Counts new games, because starting over needs a fresh planet even when it is the same one. */
  session: number;
  hasSave: boolean;
  /** Something the player should know about saving. */
  saveNote: string | null;
  setPhase: (phase: Phase) => void;
  /** Leaves for another planet. A delivery that is still running stays behind. */
  travel: (planet: PlanetId) => void;
  /** Erases all progress and starts on the first planet. */
  startOver: () => void;
  fail: (message: string) => void;
}

/** Things the interface reacts to. Per-frame data like positions never goes in here. */
export const useGameStore = create<GameState>((set) => ({
  phase: 'loading',
  error: null,
  planet: 'verdant',
  prompt: null,
  session: 0,
  hasSave: false,
  saveNote: null,
  setPhase: (phase) => set({ phase }),
  travel: (planet) =>
    set((state) => {
      if (planet === state.planet) return { phase: 'playing' };
      useMissionStore.setState({ active: null, result: null, distance: null });
      return { planet, phase: 'travelling', prompt: null };
    }),
  startOver: () => {
    usePlayerStore.getState().restore(newProgress());
    useMissionStore.setState({ active: null, result: null, distance: null });
    set((state) => ({ planet: 'verdant', phase: 'loading', prompt: null, session: state.session + 1 }));
  },
  fail: (error) => set({ phase: 'error', error }),
}));
