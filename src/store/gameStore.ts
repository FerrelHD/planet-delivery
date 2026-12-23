import { create } from 'zustand';

export type Phase = 'loading' | 'title' | 'playing' | 'dialogue' | 'results' | 'missions' | 'paused' | 'error';

interface GameState {
  phase: Phase;
  error: string | null;
  /** What E does right now, or null when nothing is in reach. */
  prompt: string | null;
  setPhase: (phase: Phase) => void;
  fail: (message: string) => void;
}

/** Things the interface reacts to. Per-frame data like positions never goes in here. */
export const useGameStore = create<GameState>((set) => ({
  phase: 'loading',
  error: null,
  prompt: null,
  setPhase: (phase) => set({ phase }),
  fail: (error) => set({ phase: 'error', error }),
}));
