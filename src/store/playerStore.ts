import { create } from 'zustand';
import type { MissionId } from '../data/ids';

interface PlayerProgress {
  coins: number;
  totalXp: number;
  /** Best star result of every finished mission. */
  stars: Partial<Record<MissionId, number>>;
  /** Pays out a mission and remembers its best result. Returns what was really earned. */
  finishMission: (id: MissionId, stars: number, reward: { coins: number; xp: number }) => { coins: number; xp: number };
}

/** Each star above the first adds a quarter of the base reward. */
export const coinsForStars = (base: number, stars: number) =>
  stars === 0 ? 0 : Math.round(base * (1 + 0.25 * (stars - 1)));

export const usePlayerStore = create<PlayerProgress>((set, get) => ({
  coins: 0,
  totalXp: 0,
  stars: {},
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
}));
