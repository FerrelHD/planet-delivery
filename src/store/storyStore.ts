import { create } from 'zustand';
import { SCENES, type SceneId } from '../data/story';
import { useGameStore } from './gameStore';
import { usePlayerStore } from './playerStore';

interface StoryState {
  page: number;
  /** Next page, or the end of the scene. */
  next: () => void;
  /** Leaves the scene from any page. */
  finish: () => void;
}

export const sceneNow = (): SceneId | null => {
  const { phase } = useGameStore.getState();
  return phase in SCENES ? (phase as SceneId) : null;
};

export const useStoryStore = create<StoryState>((set, get) => ({
  page: 0,
  next: () => {
    const scene = sceneNow();
    if (!scene) return;
    if (get().page < SCENES[scene].pages.length - 1) set({ page: get().page + 1 });
    else get().finish();
  },
  finish: () => {
    const scene = sceneNow();
    const { setPhase, arrive } = useGameStore.getState();
    if (scene === 'intro') arrive();
    if (scene === 'ending' || scene === 'letters') usePlayerStore.getState().tell(scene);
    setPhase(scene === 'ending' ? 'credits' : 'playing');
    set({ page: 0 });
  },
}));
