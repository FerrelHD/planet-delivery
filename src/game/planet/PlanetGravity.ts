import { Vector3 } from 'three';
import type { PlanetSurface } from './PlanetSurface';

/** A bubble where gravity is weak and Pip is hard to steer. */
export interface GravityZone {
  centre: Vector3;
  radius: number;
  /** Multiplier for gravity. */
  pull: number;
  /** Multiplier for how well Pip can steer. */
  control: number;
}

/** The body Pip is on keeps its hold a little longer, so nobody flickers between two at the midpoint. */
const HOLD = 0.1;

/**
 * Decides which way is up. Every system asks this instead of assuming world up.
 * The first body is the planet. Others are floating rocks that pull on whoever comes close.
 */
export class PlanetGravity {
  constructor(
    readonly strength: number,
    readonly bodies: readonly PlanetSurface[],
    readonly zones: readonly GravityZone[] = [],
  ) {}

  /** The body whose ground is closest. */
  bodyAt(point: Vector3, current: PlanetSurface = this.bodies[0]): PlanetSurface {
    if (this.bodies.length === 1) return this.bodies[0];
    let best = current;
    let bestAltitude = current.altitude(point) - HOLD;
    for (const body of this.bodies) {
      if (body === current) continue;
      const altitude = body.altitude(point);
      if (altitude < bestAltitude) {
        best = body;
        bestAltitude = altitude;
      }
    }
    return best;
  }

  upAt(position: Vector3, out: Vector3, body: PlanetSurface = this.bodyAt(position)): Vector3 {
    return out.copy(position).sub(body.centre).normalize();
  }

  zoneAt(point: Vector3): GravityZone | null {
    return this.zones.find((zone) => zone.centre.distanceTo(point) < zone.radius) ?? null;
  }
}
