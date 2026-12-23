import { Vector3 } from 'three';
import { tangent } from '../math';
import type { PlanetSurface } from '../planet/PlanetSurface';

export interface CritterSpot {
  dir: Vector3;
  /** Metres above the ground. */
  height: number;
}

export type CritterStyle = 'bee' | 'bundle' | 'part';

/** Things to collect. Bees circle their spot, everything else only bobs up and down. */
export class Critters {
  readonly caught: boolean[];
  private readonly side = new Vector3();
  private readonly other = new Vector3();

  constructor(
    private readonly surface: PlanetSurface,
    readonly spots: readonly CritterSpot[],
    readonly style: CritterStyle = 'bee',
  ) {
    this.caught = spots.map(() => false);
  }

  release(): void {
    this.caught.fill(false);
  }

  positionAt(index: number, time: number, out: Vector3): Vector3 {
    const { dir, height } = this.spots[index];
    const angle = time * 1.3 + index * 2;
    tangent(this.side.set(0.3, 1, 0.2), dir);
    this.other.crossVectors(dir, this.side);
    const radius = this.surface.radiusAt(dir) + height + Math.sin(time * 3 + index) * 0.12;
    out.copy(dir).multiplyScalar(radius);
    if (this.style !== 'bee') return out;
    return out
      .addScaledVector(this.side, Math.cos(angle) * 0.7)
      .addScaledVector(this.other, Math.sin(angle) * 0.7);
  }
}
