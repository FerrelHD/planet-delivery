export type UpgradeId = 'boots' | 'magnet' | 'stabilizer' | 'speed';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
  /** What each level does, starting with no upgrade at all. */
  values: readonly number[];
  /** Turns a value into words for the shop. */
  effect: (value: number) => string;
}

/** Coins for level 1, 2 and 3 of any upgrade. */
export const UPGRADE_PRICES = [100, 220, 400] as const;
export const MAX_UPGRADE = UPGRADE_PRICES.length;

const percent = (value: number) => `${Math.round(value * 100)}%`;

export const UPGRADES: readonly UpgradeDefinition[] = [
  {
    id: 'boots',
    name: 'Rocket Boots',
    description: 'Higher jumps. Fragile parcels do not share your enthusiasm.',
    values: [2, 2.5, 3, 3.6],
    effect: (value) => `Jump ${value} m high`,
  },
  {
    id: 'magnet',
    name: 'Magnet Backpack',
    description: 'Pulls in coins, letters and stamps. Does not work on bees.',
    values: [1.5, 3, 5, 8],
    effect: (value) => `Reach ${value} m`,
  },
  {
    id: 'stabilizer',
    name: 'Gravity Stabilizer',
    description: 'Lets you steer inside the gravity bubbles on Vortex.',
    values: [0.3, 0.5, 0.7, 0.9],
    effect: (value) => `${percent(value)} control in bubbles`,
  },
  {
    id: 'speed',
    name: 'Speed Module',
    description: 'Faster walking and sprinting. Brake a little earlier.',
    values: [1, 1.08, 1.16, 1.25],
    effect: (value) => (value === 1 ? 'Normal speed' : `${percent(value - 1)} faster`),
  },
];

export type UpgradeLevels = Record<UpgradeId, number>;

export const NO_UPGRADES: UpgradeLevels = { boots: 0, magnet: 0, stabilizer: 0, speed: 0 };

/** Price of the next level, or null when there is none. */
export const nextPrice = (level: number): number | null => UPGRADE_PRICES[level] ?? null;

export function upgradeValue(id: UpgradeId, levels: UpgradeLevels): number {
  return UPGRADES.find((upgrade) => upgrade.id === id)!.values[levels[id]];
}
