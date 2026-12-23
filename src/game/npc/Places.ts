import { Vector3 } from 'three';
import type { PlaceId } from '../../data/ids';
import type { PlanetSurface } from '../planet/PlanetSurface';

export interface Place {
  id: PlaceId;
  dir: Vector3;
  facing: Vector3;
  /** How close Pip must be to press E. */
  reach: number;
  /** Raised floors: metres above the ground. */
  lift?: number;
  /** 0 or nothing is the planet itself, 1 and up are its floating rocks. */
  on?: number;
}

/** Everyone and everything on the planet that Pip can do business with. */
export class Places {
  private readonly positions = new Map<PlaceId, Vector3>();

  constructor(
    bodies: readonly PlanetSurface[],
    readonly list: readonly Place[],
  ) {
    for (const place of list) {
      this.positions.set(place.id, bodies[place.on ?? 0].pointAt(place.dir, place.lift ?? 0, new Vector3()));
    }
  }

  position(id: PlaceId): Vector3 {
    const position = this.positions.get(id);
    if (!position) throw new Error(`Place "${id}" is not on this planet`);
    return position;
  }

  /** The closest place in reach for which `accepts` is true. */
  nearest(from: Vector3, accepts: (id: PlaceId) => boolean): PlaceId | null {
    let best: PlaceId | null = null;
    let bestDistance = Infinity;
    for (const place of this.list) {
      const distance = this.position(place.id).distanceTo(from);
      if (distance <= place.reach && distance < bestDistance && accepts(place.id)) {
        best = place.id;
        bestDistance = distance;
      }
    }
    return best;
  }
}
