export const MAX_LEVEL = 8;

const TITLES = [
  'Trainee', 'Letter Carrier', 'Parcel Runner', 'Route Regular',
  'Express Courier', 'Long Haul Courier', 'Planet Hopper', 'Postmaster General',
];

export const courierTitle = (level: number) => TITLES[level - 1];

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000, 1500, 2100, 2800. */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFor(totalXp: number): { level: number; intoLevel: number; levelSize: number } {
  let level = 1;
  while (level < MAX_LEVEL && totalXp >= xpForLevel(level + 1)) level++;
  const start = xpForLevel(level);
  return { level, intoLevel: totalXp - start, levelSize: xpForLevel(level + 1) - start };
}
