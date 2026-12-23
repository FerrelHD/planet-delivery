import { Vector3 } from 'three';
import { treasureId, type TreasureId, type TreasureKind } from '../../data/treasures';
import { usePlayerStore } from '../../store/playerStore';
import { events } from '../events';
import type { PlanetSurface } from '../planet/PlanetSurface';

export interface TreasureSpot {
  kind: TreasureKind;
  dir: Vector3;
  /** Metres above the ground. */
  height: number;
  /** 0 or nothing is the planet itself, 1 and up are its floating rocks. */
  on?: number;
}

export interface Treasure {
  readonly id: TreasureId;
  readonly kind: TreasureKind;
  readonly up: Vector3;
  readonly position: Vector3;
  taken: boolean;
  /** Metres per second towards Pip once it was in reach, otherwise 0. */
  pull: number;
}

const PULL_START = 5;
const PULL_GAIN = 40;
/** Close enough to count as being in the backpack. */
const POCKET = 0.45;

/** Coins, letters, stamps and tokens on one planet. Whatever comes in reach flies to Pip. */
export class Collectibles {
  readonly treasures: Treasure[];

  constructor(planet: Parameters<typeof treasureId>[0], bodies: readonly PlanetSurface[], spots: readonly TreasureSpot[]) {
    const { found } = usePlayerStore.getState();
    const numbers = { coin: 0, letter: 0, stamp: 0, token: 0 };
    this.treasures = spots.map(({ kind, dir, height, on = 0 }) => {
      const id = treasureId(planet, kind, ++numbers[kind]);
      return {
        id, kind, up: dir.clone(), position: bodies[on].pointAt(dir, height, new Vector3()), taken: found.includes(id), pull: 0,
      };
    });
  }

  /** `chest` is the middle of Pip, and `reach` how far the backpack can pull. */
  update(dt: number, chest: Vector3, reach: number): void {
    for (const treasure of this.treasures) {
      if (treasure.taken) continue;
      const distance = treasure.position.distanceTo(chest);
      if (treasure.pull === 0) {
        if (distance > reach) continue;
        treasure.pull = PULL_START;
      }
      treasure.pull += PULL_GAIN * dt;
      const step = treasure.pull * dt;
      if (distance > step + POCKET) {
        treasure.position.lerp(chest, step / distance);
        continue;
      }
      treasure.taken = true;
      usePlayerStore.getState().find(treasure.id);
      events.emit('treasure:found', { id: treasure.id, position: chest.clone() });
    }
  }
}
