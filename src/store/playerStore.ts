import { create } from 'zustand';
import type { MissionId, PlanetId } from '../data/ids';
import { kindOf, TREASURES, type TreasureId } from '../data/treasures';
import { nextPrice, NO_UPGRADES, type UpgradeId, type UpgradeLevels } from '../data/upgrades';

/** Story moments that happen once: the first landing on each planet, and both endings. */
export type StoryId = PlanetId | 'ending' | 'letters';

/** Everything a courier has earned. This is what gets saved. */
export interface Progress {
  coins: number;
  totalXp: number;
  /** Best star result of every finished mission. */
  stars: Partial<Record<MissionId, number>>;
  upgrades: UpgradeLevels;
  /** Treasures that were picked up, in the order they were found. */
  found: TreasureId[];
  /** Story moments that were already shown. */
  story: StoryId[];
}

interface PlayerStore extends Progress {
  /** Pays out a mission and remembers its best result. Returns what was really earned. */
  finishMission: (id: MissionId, stars: number, reward: { coins: number; xp: number }) => { coins: number; xp: number };
  /** Pays for a treasure, once. */
  find: (id: TreasureId) => void;
  /** Buys the next level. Returns false when there is none or it costs too much. */
  buyUpgrade: (id: UpgradeId) => boolean;
  /** Remembers a story moment, so it is not shown again. */
  tell: (id: StoryId) => void;
  /** Replaces all progress, for a loaded or a new game. */
  restore: (progress: Progress) => void;
}

export const newProgress = (): Progress => ({ coins: 0, totalXp: 0, stars: {}, upgrades: { ...NO_UPGRADES }, found: [], story: [] });

/** Each star above the first adds a quarter of the base reward. */
export const coinsForStars = (base: number, stars: number) =>
  stars === 0 ? 0 : Math.round(base * (1 + 0.25 * (stars - 1)));

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  ...newProgress(),
  finishMission: (id, stars, reward) => {
    const state = get();
    const best = state.stars[id] ?? 0;
    // Repeating a mission only pays for stars that are new, so it cannot be farmed.
    const earned = {
      coins: Math.max(0, coinsForStars(reward.coins, stars) - coinsForStars(reward.coins, best)),
      xp: best === 0 ? reward.xp : 0,
    };
    set({
      coins: state.coins + earned.coins,
      totalXp: state.totalXp + earned.xp,
      stars: { ...state.stars, [id]: Math.max(best, stars) },
    });
    return earned;
  },
  find: (id) =>
    set((state) => {
      if (state.found.includes(id)) return state;
      const { coins, xp } = TREASURES[kindOf(id)];
      return { coins: state.coins + coins, totalXp: state.totalXp + xp, found: [...state.found, id] };
    }),
  buyUpgrade: (id) => {
    const { coins, upgrades } = get();
    const price = nextPrice(upgrades[id]);
    if (price === null || price > coins) return false;
    set({ coins: coins - price, upgrades: { ...upgrades, [id]: upgrades[id] + 1 } });
    return true;
  },
  tell: (id) => set((state) => (state.story.includes(id) ? state : { story: [...state.story, id] })),
  restore: ({ coins, totalXp, stars, upgrades, found, story }) => set({ coins, totalXp, stars, upgrades, found, story }),
}));
