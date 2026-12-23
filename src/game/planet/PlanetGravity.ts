import type { Vector3 } from 'three';

/** Decides which way is up. Every system asks this instead of assuming world up. */
export class PlanetGravity {
  constructor(readonly strength: number) {}

  /** The planet's centre is the origin, so up is simply the direction away from it. */
  upAt(position: Vector3, out: Vector3): Vector3 {
    return out.copy(position).normalize();
  }
}
