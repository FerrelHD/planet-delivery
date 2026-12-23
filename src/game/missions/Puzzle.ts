import type { PlaceId } from '../../data/ids';

/** An antenna has four positions, and position 0 faces the tower. */
export const DIAL_POSITIONS = 4;

/** Antennas that can be turned and crystals that can be lit. The scene draws whatever is in here. */
export class Puzzle {
  readonly turns = new Map<PlaceId, number>();
  readonly lit = new Set<PlaceId>();

  constructor(places: readonly PlaceId[]) {
    places.filter((id) => id.startsWith('antenna')).forEach((id, i) => this.turns.set(id, 1 + (i % 3)));
  }

  isAligned(dial: PlaceId): boolean {
    return this.turns.get(dial) === 0;
  }

  turn(dial: PlaceId): void {
    this.turns.set(dial, ((this.turns.get(dial) ?? 0) + 1) % DIAL_POSITIONS);
  }

  /** Puts the antennas back to where nobody has touched them. */
  scramble(): void {
    [...this.turns.keys()].forEach((id, i) => this.turns.set(id, 1 + (i % 3)));
  }

  /** Lights a crystal if it is next in line. Otherwise all of them go out and this returns false. */
  light(crystal: PlaceId, order: readonly PlaceId[]): boolean {
    if (order[this.lit.size] !== crystal) {
      this.lit.clear();
      return false;
    }
    this.lit.add(crystal);
    return true;
  }
}
