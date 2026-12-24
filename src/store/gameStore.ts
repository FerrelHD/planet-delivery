import { create } from 'zustand';
import type { PlanetId } from '../data/ids';
import { useMissionStore } from './missionStore';
import { newProgress, usePlayerStore } from './playerStore';

export type Phase =
  | 'loading' | 'title' | 'playing' | 'dialogue' | 'results' | 'missions' | 'planets' | 'journal' | 'shop' | 'travelling' | 'paused' | 'error'
  | 'settings' | 'credits' | 'intro' | 'ending' | 'letters';

/** What to tell the player about turning the camera: click to capture the mouse, drag with it, or swipe with a finger. */
export type MouseHint = 'click' | 'drag' | 'swipe' | null;

const PAGES: Phase[] = ['missions', 'planets', 'journal', 'shop'];
const MENUS: Phase[] = ['settings', 'credits'];

/** Where closing a page leads. Pages opened from the main menu go back there. */
function wayBack(now: Phase, next: Phase, back: Phase): Phase {
  if (MENUS.includes(next)) return now === 'title' || now === 'paused' ? now : 'playing';
  if (PAGES.includes(next)) return now === 'title' ? 'title' : PAGES.includes(now) ? back : 'playing';
  return 'playing';
}

/** True while the little solar system is on screen instead of a planet. */
export const inSpace = ({ phase, back }: { phase: Phase; back: Phase }) =>
  phase === 'title' || phase === 'intro' || phase === 'ending' || phase === 'letters' || back === 'title';

interface GameState {
  phase: Phase;
  /** The phase that closing the open page returns to. */
  back: Phase;
  error: string | null;
  /** Where Pip is, or is flying to. */
  planet: PlanetId;
  /** What E does right now, or null when nothing is in reach. */
  prompt: string | null;
  /** Counts new games, because starting over needs a fresh planet even when it is the same one. */
  session: number;
  hasSave: boolean;
  /** Pip has walked around since the page was opened, so there is something to continue even without a save. */
  started: boolean;
  mouseHint: MouseHint;
  /** Played with fingers, so there are buttons on the screen and no key names in the texts. */
  touch: boolean;
  /** The graphics card took the picture away for a moment. */
  pictureLost: boolean;
  /** The planet Pip just landed on, until the greeting has been shown. */
  arrival: { planet: PlanetId; first: boolean } | null;
  /** Something the player should know about saving. */
  saveNote: string | null;
  setPhase: (phase: Phase) => void;
  goBack: () => void;
  /** Greets the player on the planet they are on now. */
  arrive: () => void;
  /** Starts from the beginning. Anything there was to continue is erased. */
  newGame: () => void;
  /** Leaves for another planet. A delivery that is still running stays behind. */
  travel: (planet: PlanetId) => void;
  /** Erases all progress and starts on the first planet. */
  startOver: () => void;
  fail: (message: string) => void;
}

/** Things the interface reacts to. Per-frame data like positions never goes in here. */
export const useGameStore = create<GameState>((set, get) => ({
  phase: 'loading',
  back: 'playing',
  error: null,
  planet: 'verdant',
  prompt: null,
  session: 0,
  hasSave: false,
  saveNote: null,
  started: false,
  mouseHint: null,
  touch: false,
  pictureLost: false,
  arrival: null,
  setPhase: (phase) =>
    set((state) => ({ phase, back: wayBack(state.phase, phase, state.back), started: state.started || phase === 'playing' })),
  goBack: () => get().setPhase(get().back),
  arrive: () => {
    const { planet } = get();
    const { story, tell } = usePlayerStore.getState();
    set({ arrival: { planet, first: !story.includes(planet) } });
    tell(planet);
  },
  newGame: () => {
    const { hasSave, started, startOver, setPhase } = get();
    if (hasSave || started) startOver();
    else setPhase('intro');
  },
  travel: (planet) =>
    set((state) => {
      if (planet === state.planet) return { phase: 'playing', back: 'playing', started: true };
      useMissionStore.setState({ active: null, result: null, distance: null });
      return { planet, phase: 'travelling', back: 'playing', prompt: null, arrival: null };
    }),
  startOver: () => {
    usePlayerStore.getState().restore(newProgress());
    useMissionStore.setState({ active: null, result: null, distance: null });
    set((state) => ({ planet: 'verdant', phase: 'loading', back: 'playing', prompt: null, arrival: null, session: state.session + 1 }));
  },
  fail: (error) => set({ phase: 'error', error }),
}));
